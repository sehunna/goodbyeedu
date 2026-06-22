import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sanitizeInput } from '@/lib/security';
import path from 'path';
import fs from 'fs/promises';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('activeOnly') === 'true';
    const db = await getDb();
    const query = activeOnly 
      ? 'SELECT * FROM educations WHERE active = 1 ORDER BY dueDate ASC'
      : 'SELECT * FROM educations ORDER BY dueDate ASC';
    const educations = await db.all(query);
    return NextResponse.json(educations);
  } catch (error) {
    console.error('Database fetch error:', error);
    return NextResponse.json({ error: '교육 목록을 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, dueDate, description, courses, active } = body;

    if (!title || !dueDate) {
      return NextResponse.json({ error: '교육명과 마감기한은 필수 입력 항목입니다.' }, { status: 400 });
    }

    const sanitizedTitle = sanitizeInput(title);
    const sanitizedDueDate = sanitizeInput(dueDate);
    const sanitizedDesc = sanitizeInput(description || '');
    const activeVal = active === undefined ? 1 : (active ? 1 : 0);

    // 날짜 포맷 검증 (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sanitizedDueDate)) {
      return NextResponse.json({ error: '올바른 날짜 형식(YYYY-MM-DD)이 아닙니다. 연도는 4자리여야 합니다.' }, { status: 400 });
    }

    // 가변 세부 교육 코스 목록 직렬화 저장
    let serializedCourses = '[]';
    if (Array.isArray(courses)) {
      const sanitizedCourses = courses
        .map(c => sanitizeInput(String(c || '').trim()))
        .filter(Boolean);
      serializedCourses = JSON.stringify(sanitizedCourses);
    }

    const db = await getDb();
    const result = await db.run(
      `INSERT INTO educations (title, dueDate, description, courses, active) VALUES (?, ?, ?, ?, ?)`,
      sanitizedTitle,
      sanitizedDueDate,
      sanitizedDesc,
      serializedCourses,
      activeVal
    );

    return NextResponse.json({
      success: true,
      id: result.lastID,
      message: '새 교육 일정이 성공적으로 등록되었습니다.'
    });
  } catch (error) {
    console.error('Database insert error:', error);
    return NextResponse.json({ error: '교육 일정을 등록하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, title, dueDate, description, courses, active } = body;

    if (!id || !title || !dueDate) {
      return NextResponse.json({ error: '필수 항목(ID, 교육명, 마감기한)이 누락되었습니다.' }, { status: 400 });
    }

    const sanitizedTitle = sanitizeInput(title);
    const sanitizedDueDate = sanitizeInput(dueDate);
    const sanitizedDesc = sanitizeInput(description || '');
    const activeVal = active === undefined ? 1 : (active ? 1 : 0);

    // 날짜 포맷 검증 (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sanitizedDueDate)) {
      return NextResponse.json({ error: '올바른 날짜 형식(YYYY-MM-DD)이 아닙니다. 연도는 4자리여야 합니다.' }, { status: 400 });
    }

    let serializedCourses = '[]';
    if (Array.isArray(courses)) {
      const sanitizedCourses = courses
        .map(c => sanitizeInput(String(c || '').trim()))
        .filter(Boolean);
      serializedCourses = JSON.stringify(sanitizedCourses);
    }

    const db = await getDb();
    
    // 존재하는 교육인지 확인
    const existing = await db.get('SELECT id FROM educations WHERE id = ?', id);
    if (!existing) {
      return NextResponse.json({ error: '존재하지 않는 교육 일정입니다.' }, { status: 404 });
    }

    await db.run(
      `UPDATE educations 
       SET title = ?, dueDate = ?, description = ?, courses = ?, active = ? 
       WHERE id = ?`,
      sanitizedTitle,
      sanitizedDueDate,
      sanitizedDesc,
      serializedCourses,
      activeVal,
      id
    );

    return NextResponse.json({
      success: true,
      message: '교육 일정이 정상적으로 수정되었습니다.'
    });
  } catch (error) {
    console.error('Database update error:', error);
    return NextResponse.json({ error: '교육 일정을 수정하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idStr = searchParams.get('id');

    if (!idStr) {
      return NextResponse.json({ error: '삭제할 교육 ID가 필요합니다.' }, { status: 400 });
    }

    const id = parseInt(idStr, 10);
    const db = await getDb();

    // 1. 존재하는 교육 일정인지 확인
    const education = await db.get('SELECT id FROM educations WHERE id = ?', id);
    if (!education) {
      return NextResponse.json({ error: '존재하지 않는 교육 일정입니다.' }, { status: 404 });
    }

    // 2. 제출된 수료증 파일들의 실제 디스크 파일 삭제
    const submissions = await db.all<{ stored_filename: string }[]>(
      'SELECT stored_filename FROM submissions WHERE education_id = ?',
      id
    );

    const uploadDir = path.join(process.cwd(), 'uploads');
    for (const sub of submissions) {
      if (sub.stored_filename) {
        const filePath = path.join(uploadDir, sub.stored_filename);
        try {
          await fs.unlink(filePath);
        } catch (err) {
          console.warn(`File unlink failed for submission of education ${id}:`, filePath, err);
        }
      }
    }

    // 3. DB에서 교육 일정 삭제 (ON DELETE CASCADE로 submissions 테이블의 레코드도 연쇄 삭제됨)
    await db.run('DELETE FROM educations WHERE id = ?', id);

    return NextResponse.json({
      success: true,
      message: '교육 일정 및 수합된 파일과 내역이 모두 삭제되었습니다.'
    });
  } catch (error) {
    console.error('Database delete error:', error);
    return NextResponse.json({ error: '교육 일정을 삭제하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
