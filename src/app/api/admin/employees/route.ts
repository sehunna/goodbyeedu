import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sanitizeInput } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get('department');
    if (!department) {
      return NextResponse.json({ error: '부서명이 필요합니다.' }, { status: 400 });
    }
    const db = await getDb();
    const employees = await db.all(
      'SELECT * FROM employees WHERE department = ? ORDER BY name ASC',
      department
    );
    return NextResponse.json(employees);
  } catch (error) {
    console.error('Fetch employees error:', error);
    return NextResponse.json({ error: '직원 목록을 조회하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, phoneSuffix, department } = body;
    if (!name || !phoneSuffix || !department) {
      return NextResponse.json({ error: '필수 정보(이름, 전화번호 뒷자리, 부서)가 누락되었습니다.' }, { status: 400 });
    }
    if (!/^\d{4}$/.test(phoneSuffix)) {
      return NextResponse.json({ error: '전화번호 뒷자리는 숫자 4자리여야 합니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    // 중복 체크
    const existing = await db.get('SELECT id FROM employees WHERE phone_suffix = ?', phoneSuffix);
    if (existing) {
      return NextResponse.json({ error: '이미 해당 전화번호 뒷자리로 등록된 직원이 존재합니다.' }, { status: 400 });
    }

    await db.run(
      'INSERT INTO employees (name, phone_suffix, department) VALUES (?, ?, ?)',
      sanitizeInput(name),
      sanitizeInput(phoneSuffix),
      sanitizeInput(department)
    );
    return NextResponse.json({ success: true, message: '직원이 성공적으로 추가되었습니다.' });
  } catch (error) {
    console.error('Insert employee error:', error);
    return NextResponse.json({ error: '직원을 추가하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, phoneSuffix, department } = body;
    if (!id || !name || !phoneSuffix || !department) {
      return NextResponse.json({ error: '필수 정보가 누락되었습니다.' }, { status: 400 });
    }
    if (!/^\d{4}$/.test(phoneSuffix)) {
      return NextResponse.json({ error: '전화번호 뒷자리는 숫자 4자리여야 합니다.' }, { status: 400 });
    }
    
    const db = await getDb();
    // 본인을 제외하고 중복되는 전화번호가 있는지 확인
    const existing = await db.get('SELECT id FROM employees WHERE phone_suffix = ? AND id != ?', phoneSuffix, id);
    if (existing) {
      return NextResponse.json({ error: '이미 해당 전화번호 뒷자리로 등록된 다른 직원이 존재합니다.' }, { status: 400 });
    }

    await db.run(
      'UPDATE employees SET name = ?, phone_suffix = ?, department = ? WHERE id = ?',
      sanitizeInput(name),
      sanitizeInput(phoneSuffix),
      sanitizeInput(department),
      id
    );
    return NextResponse.json({ success: true, message: '직원 정보가 수정되었습니다.' });
  } catch (error) {
    console.error('Update employee error:', error);
    return NextResponse.json({ error: '직원 정보를 수정하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idStr = searchParams.get('id');
    if (!idStr) {
      return NextResponse.json({ error: '삭제할 직원 ID가 필요합니다.' }, { status: 400 });
    }
    const id = parseInt(idStr, 10);
    const db = await getDb();
    await db.run('DELETE FROM employees WHERE id = ?', id);
    return NextResponse.json({ success: true, message: '직원이 성공적으로 삭제되었습니다.' });
  } catch (error) {
    console.error('Delete employee error:', error);
    return NextResponse.json({ error: '직원을 삭제하는 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
