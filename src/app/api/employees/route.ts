import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sanitizeInput } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phoneSuffix = searchParams.get('phoneSuffix');

    if (!phoneSuffix) {
      return NextResponse.json({ error: '전화번호 뒷자리가 필요합니다.' }, { status: 400 });
    }

    const sanitizedPhone = sanitizeInput(phoneSuffix);
    
    // 유효성 체크: 4자리 숫자
    if (!/^\d{4}$/.test(sanitizedPhone)) {
      return NextResponse.json({ error: '올바른 전화번호 형식이 아닙니다.' }, { status: 400 });
    }

    const db = await getDb();
    
    // 직원 정보 조회
    const employee = await db.get<{ name: string; department: string }>(
      'SELECT name, department FROM employees WHERE phone_suffix = ?',
      sanitizedPhone
    );

    if (employee) {
      return NextResponse.json({
        found: true,
        name: employee.name,
        department: employee.department
      });
    } else {
      return NextResponse.json({ found: false });
    }
  } catch (error) {
    console.error('Employee search API error:', error);
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
