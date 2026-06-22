import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import path from 'path';
import fs from 'fs/promises';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const educationIdStr = searchParams.get('educationId');

    if (!educationIdStr) {
      return NextResponse.json({ error: '교육 ID가 필요합니다.' }, { status: 400 });
    }

    const educationId = parseInt(educationIdStr, 10);
    const db = await getDb();

    // 1. 교육 정보 조회
    const education = await db.get<{ title: string; dueDate: string }>(
      'SELECT title, dueDate FROM educations WHERE id = ?',
      educationId
    );

    if (!education) {
      return NextResponse.json({ error: '존재하지 않는 교육 일정입니다.' }, { status: 404 });
    }

    // 2. 제출 내역 조회
    const submissions = await db.all(`
      SELECT s.* 
      FROM submissions s
      WHERE s.education_id = ?
      ORDER BY s.submitted_at ASC
    `, educationId);

    // 3. 엑셀 데이터 생성 (성동구청 공문 제출용 공식 서식 반영)
    const excelRows: any[][] = [];
    
    // 1행: 교육 이수현황 대형 제목 (A1:F2 병합 예정)
    excelRows.push([`${education.title} 이수현황`]);
    // 2행: 빈 행 (제목 높이 확보용)
    excelRows.push([]);
    // 3행: 테이블 헤더
    excelRows.push(['번호', '부서명', '직급', '성명', '수료 교육 과정명', '비고']);
    
    // 4행부터: 제출 직원 정보 기입
    submissions.forEach((sub, index) => {
      excelRows.push([
        index + 1,
        sub.department,
        '', // 직급 (공란 유지)
        sub.name,
        sub.selected_course || '', // 선택한 세부 교육 과정명
        ''  // 비고 (공란 유지)
      ]);
    });

    // SheetJS를 이용해 이중 배열을 워크시트로 변환
    const worksheet = XLSX.utils.aoa_to_sheet(excelRows);
    
    // A1:F2 셀 병합 (A1부터 F2까지)
    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 1, c: 5 } }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '제출서식'); // 시트 이름 '제출서식'로 설정

    // 열 넓이 설정
    worksheet['!cols'] = [
      { wch: 8 },  // 번호
      { wch: 20 }, // 부서명
      { wch: 15 }, // 직급
      { wch: 15 }, // 성명
      { wch: 45 }, // 수료 교육 과정명
      { wch: 15 }  // 비고
    ];

    // 엑셀 파일을 바이너리 버퍼로 작성
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // 4. ZIP 압축 파일 생성
    const zip = new JSZip();
    
    // 이수자 명단 엑셀 파일 추가
    const sanitizedTitleForFile = education.title.replace(/[\/\\:\*\?\"<>\|]/g, '_');
    zip.file(`[이수자명단]_${sanitizedTitleForFile}.xlsx`, excelBuffer);

    // 수료증 파일들을 ZIP에 하나씩 추가
    const uploadDir = path.join(process.cwd(), 'uploads');
    
    for (const sub of submissions) {
      const filePath = path.join(uploadDir, sub.stored_filename);
      try {
        const fileBuffer = await fs.readFile(filePath);
        const ext = sub.original_filename.substring(sub.original_filename.lastIndexOf('.'));
        
        // 다운로드용 친근한 파일명 구성: "이름_교육일정명_전화번호.확장자"
        const friendlyFilename = `수료증/${sub.name}_${sanitizedTitleForFile}_${sub.phone_suffix}${ext}`;
        zip.file(friendlyFilename, fileBuffer);
      } catch (err) {
        console.error(`Failed to read file ${sub.stored_filename} for ZIP:`, err);
        // 디스크에 파일이 없더라도 에러로 멈추지 않고 계속 진행
      }
    }

    // 압축 파일 바이너리 생성
    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

    // 파일 전송 응답 구성
    const downloadFilename = encodeURIComponent(`[수합완료]_${sanitizedTitleForFile}.zip`);

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename*=UTF-8''${downloadFilename}`,
        'Cache-Control': 'no-store'
      }
    });

  } catch (error) {
    console.error('Download handler error:', error);
    return NextResponse.json({ error: '압축 파일 생성 중 서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
