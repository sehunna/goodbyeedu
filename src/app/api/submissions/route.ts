import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyFileSignature, generateSecureFilename, sanitizeInput } from '@/lib/security';
import path from 'path';
import fs from 'fs/promises';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const educationIdStr = formData.get('educationId') as string;
    const name = formData.get('name') as string;
    const phoneSuffix = formData.get('phoneSuffix') as string;
    const department = formData.get('department') as string;
    const selectedCourse = formData.get('selectedCourse') as string;
    const file = formData.get('file') as File;

    // 필수 항목 검증
    if (!educationIdStr || !name || !phoneSuffix || !department || !file) {
      return NextResponse.json({ error: '모든 제출 항목을 정확히 작성해주세요.' }, { status: 400 });
    }

    const educationId = parseInt(educationIdStr, 10);
    const sanitizedName = sanitizeInput(name);
    const sanitizedPhoneSuffix = sanitizeInput(phoneSuffix);
    const sanitizedDept = sanitizeInput(department);
    const sanitizedSelectedCourse = sanitizeInput(selectedCourse || '');

    // 전화번호 뒷자리 형식 체크 (숫자 4자리)
    if (!/^\d{4}$/.test(sanitizedPhoneSuffix)) {
      return NextResponse.json({ error: '사무실 전화번호 뒷자리는 숫자 4자리여야 합니다.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // 파일 사이즈 체크 (최대 10MB)
    if (buffer.length > 10 * 1024 * 1024) {
      return NextResponse.json({ error: '파일 크기는 10MB를 초과할 수 없습니다.' }, { status: 400 });
    }

    // 파일 매직 바이트 검사 (웹셸 등 방지)
    if (!verifyFileSignature(buffer, file.name)) {
      return NextResponse.json({
        error: '허용되지 않는 파일 포맷이거나 파일이 손상되었습니다. PDF, PNG, JPG, JPEG 형식만 업로드 가능합니다.'
      }, { status: 400 });
    }

    // 데이터베이스 인스턴스 획득 및 교육 정보 조회
    const db = await getDb();
    const education = await db.get<{ title: string }>(
      'SELECT title FROM educations WHERE id = ?',
      educationId
    );
    if (!education) {
      return NextResponse.json({ error: '존재하지 않는 교육 일정입니다.' }, { status: 404 });
    }

    // 파일명에서 유효하지 않은 문자 제거 (이름, 교육명 모두)
    const safeName = name.trim().replace(/[\/\\:\*\?\"<>\|]/g, '_');
    const safeTitle = education.title.replace(/[\/\\:\*\?\"<>\|]/g, '_');
    const ext = path.extname(file.name);
    
    // 이름_교육일정명_전화번호.확장자 형태로 파일명 생성
    const storedFilename = `${safeName}_${safeTitle}_${sanitizedPhoneSuffix}${ext}`;
    // 이미 해당 교육에 동일 전화번호 뒷자리로 제출했는지 확인
    const existingSubmission = await db.get<{ id: number }>(
      'SELECT id FROM submissions WHERE education_id = ? AND phone_suffix = ?',
      educationId,
      sanitizedPhoneSuffix
    );

    let oldStoredFilename: string | null = null;
    if (existingSubmission) {
      const oldSubmission = await db.get<{ stored_filename: string }>(
        'SELECT stored_filename FROM submissions WHERE id = ?',
        existingSubmission.id
      );
      if (oldSubmission) {
        oldStoredFilename = oldSubmission.stored_filename;
      }
    }

    const uploadDir = path.join(process.cwd(), 'uploads');
    
    // 업로드 디렉토리 확보 (실행 권한 제한 권장)
    await fs.mkdir(uploadDir, { recursive: true });
    
    const filePath = path.join(uploadDir, storedFilename);
    await fs.writeFile(filePath, buffer);

    // 기존 파일이 존재하고 새 파일명과 다를 때만 기존 파일 삭제
    if (oldStoredFilename && oldStoredFilename !== storedFilename) {
      try {
        await fs.unlink(path.join(uploadDir, oldStoredFilename));
      } catch (e) {
        console.warn('Old file not found on disk for deletion:', oldStoredFilename);
      }
    }

    if (existingSubmission) {
      await db.run(
        `UPDATE submissions 
         SET name = ?, department = ?, selected_course = ?, original_filename = ?, stored_filename = ?, file_size = ?, submitted_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        sanitizedName,
        sanitizedDept,
        sanitizedSelectedCourse,
        storedFilename,
        storedFilename,
        buffer.length,
        existingSubmission.id
      );
      
      return NextResponse.json({ success: true, message: '이전 제출 내역이 새로운 파일로 업데이트되었습니다.' });
    }

    // 신규 등록
    await db.run(
      `INSERT INTO submissions (education_id, name, phone_suffix, department, selected_course, original_filename, stored_filename, file_size)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      educationId,
      sanitizedName,
      sanitizedPhoneSuffix,
      sanitizedDept,
      sanitizedSelectedCourse,
      storedFilename,
      storedFilename,
      buffer.length
    );

    return NextResponse.json({ success: true, message: '수료증이 성공적으로 제출되었습니다.' });
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: '파일 업로드 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
