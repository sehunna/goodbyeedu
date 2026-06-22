import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

let db: Database | null = null;

export async function getDb() {
  if (db) {
    return db;
  }
  
  // 데이터베이스 파일은 프로젝트 루트의 database.db 에 저장됩니다.
  const dbPath = path.join(process.cwd(), 'database.db');
  
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });
  
  // 외래 키 제약 조건 활성화
  await db.run('PRAGMA foreign_keys = ON');
  
  // 테이블 생성
  await db.exec(`
    CREATE TABLE IF NOT EXISTS educations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      dueDate TEXT NOT NULL,
      description TEXT,
      courses TEXT,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      education_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      phone_suffix TEXT NOT NULL,
      department TEXT NOT NULL,
      selected_course TEXT,
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (education_id) REFERENCES educations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone_suffix TEXT UNIQUE,
      department TEXT DEFAULT '정보통신과',
      rank TEXT,
      email TEXT
    );
  `);

  // 기존 DB 호환성 유지용 ALTER TABLE 실행
  try {
    await db.exec('ALTER TABLE educations ADD COLUMN active INTEGER DEFAULT 1');
  } catch (e) {
    // 컬럼이 이미 존재하면 무시
  }

  // employees 테이블 마이그레이션 (rank 또는 email 컬럼 추가 및 phone_suffix NOT NULL 제약조건 제거)
  try {
    const tableInfo = await db.all<{ name: string; notnull: number }[]>("PRAGMA table_info(employees)");
    const hasRank = tableInfo.some(col => col.name === 'rank');
    const hasEmail = tableInfo.some(col => col.name === 'email');
    const phoneSuffixCol = tableInfo.find(col => col.name === 'phone_suffix');
    const isPhoneSuffixNotNull = phoneSuffixCol ? phoneSuffixCol.notnull === 1 : false;

    if (!hasRank || !hasEmail || isPhoneSuffixNotNull) {
      console.log('Migrating employees table schema...');
      // 1. 임시 테이블로 백업
      await db.exec('ALTER TABLE employees RENAME TO employees_old');
      
      // 2. 새 구조로 테이블 생성
      await db.exec(`
        CREATE TABLE employees (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          phone_suffix TEXT UNIQUE,
          department TEXT DEFAULT '정보통신과',
          rank TEXT,
          email TEXT
        );
      `);
      
      // 3. 기존 데이터 이전 (존재하는 컬럼만 복사)
      await db.exec(`
        INSERT INTO employees (id, name, phone_suffix, department)
        SELECT id, name, phone_suffix, department FROM employees_old;
      `);
      
      // 4. 임시 백업 테이블 삭제
      await db.exec('DROP TABLE employees_old');
      console.log('employees table migration completed successfully.');
    }
  } catch (err) {
    console.error('Migration error for employees table:', err);
  }

  // 임직원 시드 데이터 삽입
  const employeesCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM employees');
  if (employeesCount && employeesCount.count === 0) {
    const employeeData = [
      ['김부수', '6381'],
      ['정두원', '6377'],
      ['김민정', '6378'],
      ['동정견', '6379'],
      ['김현수', '6031'],
      ['김규원', '6029'],
      ['배시훈', '6030'],
      ['박주영', '6380'],
      ['황한규', '5182'],
      ['장인식', '5183'],
      ['임헌철', '5185'],
      ['권상엽', '5187'],
      ['김심완', '5186'],
      ['김세윤', '5184'],
      ['안진호', '5188'],
      ['이금선', '5174'],
      ['오동호', '5177'],
      ['최원길', '5175'],
      ['박구리', '5180'],
      ['강민석', '5178'],
      ['이지영', '5176'],
      ['정광조', '5181'],
      ['박우범', '5877'],
      ['김현숙', '5878'],
      ['정봉석', '5881'],
      ['최종호', '5879'],
      ['권종원', '5885'],
      ['신연화', '5876'],
      ['원진혁', '5884'],
      ['나세훈', '6690'],
      ['지민규', '6691'],
      ['이정훈', '6692'],
      ['허신호', '6256'],
      ['김길식', '6257'],
      ['박지광', '6258'],
      ['지영훈', '5179'],
      ['서지훈', '6255'],
      ['이윤훈', '6254'],
      ['나수영', '6253'],
      ['조원배', '5887'],
      ['유민석', '5883']
    ];

    const stmt = await db.prepare('INSERT OR IGNORE INTO employees (name, phone_suffix) VALUES (?, ?)');
    for (const [empName, empPhone] of employeeData) {
      await stmt.run(empName, empPhone);
    }
    await stmt.finalize();
  }

  // 초기 시드 데이터 삽입 (교육 일정이 없을 때만)
  const educationsCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM educations');
  if (educationsCount && educationsCount.count === 0) {
    await db.run(
      `INSERT INTO educations (title, dueDate, description, courses) VALUES (?, ?, ?, ?)`,
      '2026년 공직자 성희롱 예방교육',
      '2026-06-30',
      '성동구청 전 직원이 의무적으로 이수해야 하는 성희롱 예방 교육입니다.',
      JSON.stringify([
        'e-정보공개 올바르게 처리하기(1기)',
        '성희롱 예방 이러닝 실무코스',
        '직장 내 괴롭힘 및 성희롱 방지 교육'
      ])
    );
    await db.run(
      `INSERT INTO educations (title, dueDate, description, courses) VALUES (?, ?, ?, ?)`,
      '2026년 정보보안 및 개인정보보호 교육',
      '2026-07-15',
      '정보시스템과 주관 정보보안 및 개인정보보호 필수 교육입니다.',
      JSON.stringify([
        '개인정보보호 기본 준수 수칙',
        '행정망 보안 및 사이버 테러 대비 지침 실무'
      ])
    );
  }
  
  return db;
}
