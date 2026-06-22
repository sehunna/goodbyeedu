import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import path from 'path';
import fs from 'fs/promises';

export async function GET() {
  try {
    const db = await getDb();
    
    // 전체 제출 내역 조회
    const submissions = await db.all(`
      SELECT s.*, e.title as education_title, e.dueDate as education_due_date
      FROM submissions s
      JOIN educations e ON s.education_id = e.id
      ORDER BY s.submitted_at DESC
    `);

    // 간단한 통계용 데이터 요약
    const stats = await db.all(`
      SELECT 
        e.id as education_id,
        e.title,
        e.dueDate,
        e.description,
        e.courses,
        e.active,
        COUNT(s.id) as submission_count
      FROM educations e
      LEFT JOIN submissions s ON e.id = s.education_id
      GROUP BY e.id
    `);

    return NextResponse.json({ submissions, stats });
  } catch (error) {
    console.error('Admin fetch error:', error);
    return NextResponse.json({ error: '제출 내역을 불러오는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idStr = searchParams.get('id');

    if (!idStr) {
      return NextResponse.json({ error: '삭제할 제출 ID가 필요합니다.' }, { status: 400 });
    }

    const id = parseInt(idStr, 10);
    const db = await getDb();

    // 먼저 저장된 파일 경로 조회
    const submission = await db.get<{ stored_filename: string }>(
      'SELECT stored_filename FROM submissions WHERE id = ?',
      id
    );

    if (!submission) {
      return NextResponse.json({ error: '해당 제출 내역이 존재하지 않습니다.' }, { status: 404 });
    }

    // 디스크에서 파일 삭제
    const filePath = path.join(process.cwd(), 'uploads', submission.stored_filename);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      console.warn('File deletion failed or file already deleted from disk:', filePath);
    }

    // DB에서 내역 삭제
    await db.run('DELETE FROM submissions WHERE id = ?', id);

    return NextResponse.json({ success: true, message: '제출 내역 및 수료증 파일이 삭제되었습니다.' });
  } catch (error) {
    console.error('Admin delete error:', error);
    return NextResponse.json({ error: '내역을 삭제하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
