# [기능 고도화] 직원 테이블 스키마 고도화 (직급, 이메일 추가 및 전화번호 선택사항 적용)

본 문서는 직원(`employees`) 테이블에 `직급(rank)` 및 `이메일(email)` 컬럼을 추가하고, `전화번호 뒷자리(phone_suffix)`의 `NOT NULL` 제약조건을 제거하여 관리자 페이지에서 전화번호를 공백으로 저장 시 `NULL`로 처리할 수 있도록 개발하기 위한 설계안입니다.

---

## User Review Required

> [!IMPORTANT]
> **SQLite 컬럼 속성 변경 (NOT NULL 제거)**:
> SQLite는 기존 컬럼의 제약조건(예: `NOT NULL` 제거)을 `ALTER TABLE`만으로 직접 변경할 수 없습니다. 따라서 안전하게 데이터를 마이그레이션하기 위해 **기존 테이블 임시 백업 -> 새 구조 테이블 생성 -> 데이터 복사 및 이전 테이블 삭제** 프로세스를 데이터베이스 초기화 시점에 안전하게 자동으로 수행하도록 설계했습니다. 기존 데이터는 완벽히 보존됩니다.

---

## Proposed Changes

### 1. 데이터베이스 스키마 및 마이그레이션

#### [MODIFY] [db.ts (src/lib/db.ts)](file:///c:/project/goodbyeedu/src/lib/db.ts)
- **`employees` 테이블 스키마 변경**:
  - `phone_suffix TEXT UNIQUE` (기존 `NOT NULL UNIQUE`에서 `NOT NULL` 제거)
  - `rank TEXT` (직급 컬럼 추가)
  - `email TEXT` (이메일 컬럼 추가)
- **자동 마이그레이션 로직 추가**:
  - 데이터베이스 초기화 시점에 `PRAGMA table_info(employees)`를 사용하여 `employees` 테이블에 `rank` 또는 `email` 컬럼이 없거나 `phone_suffix`에 `notnull` 제약조건이 걸려있는지 확인합니다.
  - 마이그레이션이 필요한 경우:
    1. 기존 테이블을 `employees_old`로 이름 변경.
    2. 새로운 스키마 규격으로 `employees` 테이블 생성.
    3. 기존 데이터를 복사 (`INSERT INTO employees ... SELECT ...`).
    4. `employees_old` 임시 테이블 삭제.

---

### 2. 백엔드 API 기능 수정

#### [MODIFY] [admin employees API (api/admin/employees/route.ts)](file:///c:/project/goodbyeedu/src/app/api/admin/employees/route.ts)
- **`POST` (직원 추가)**:
  - 바디에서 `rank`와 `email`을 추가로 받아 들입니다.
  - `phoneSuffix`가 비어있거나 공백 문자열인 경우, 유효성 검사(숫자 4자리)를 생략하고 데이터베이스에 `null`을 삽입하도록 처리합니다.
  - `phoneSuffix`가 입력된 경우에만 중복 체크(`SELECT id FROM employees WHERE phone_suffix = ?`) 및 유효성 검사를 실행합니다.
  - `INSERT INTO employees (name, phone_suffix, department, rank, email) VALUES (?, ?, ?, ?, ?)` 구문으로 실행합니다.
- **`PUT` (직원 수정)**:
  - 바디에서 `rank`와 `email`을 추가로 받아 들입니다.
  - `phoneSuffix`가 비어있거나 공백 문자열인 경우, 데이터베이스에 `null`로 업데이트하도록 처리합니다. (기존 전화번호가 있던 유저의 전화번호가 공백이 되면 `null`로 변경됩니다.)
  - `phoneSuffix`가 입력된 경우에만 유효성 검사 및 타인 중복 체크를 수행합니다.
  - `UPDATE employees SET name = ?, phone_suffix = ?, department = ?, rank = ?, email = ? WHERE id = ?` 구문으로 실행합니다.

---

### 3. 프론트엔드 관리자 대시보드 수정 ([admin/page.tsx](file:///c:/project/goodbyeedu/src/app/admin/page.tsx))

- **`Employee` 인터페이스 확장**:
  - `rank?: string;` 및 `email?: string;` 속성 추가.
- **폼 상태값 신설**:
  - 신규 등록용: `newEmpRank`, `newEmpEmail`
  - 정보 수정용: `editEmpRank`, `editEmpEmail`
- **모달 UI 내 입력 필드 추가 및 속성 제어**:
  - 직원 정보 등록/수정 폼 내에 **"직급(선택)"** 및 **"이메일(선택)"** 입력 인풋 추가.
  - **"전화번호 뒷자리"** 인풋에서 `required` 속성 제거. (설명 텍스트에 "선택" 문구 추가)
  - 정보 수정 모달 오픈 시 기존 직원의 `rank`와 `email` 값을 상태값에 바인딩.
- **직원 등록/수정 API 전송 데이터 변경**:
  - `handleAddEmployee` 및 `handleEditEmployee` 함수에서 API 호출 시 `rank`, `email`을 함께 전송하도록 변경.
  - 전화번호 인풋값이 비어있는 경우 빈 문자열(`""`) 혹은 `null`을 API 전송 값으로 설정하여 API단에서 최종 `null`로 파싱 및 삽입되도록 연동.
- **직원 목록 테이블 표시 필드 추가**:
  - 테이블 헤더에 "직급", "이메일" 컬럼 추가.
  - 직원 정보 행에 `emp.rank` 및 `emp.email` 정보를 표시 (비어있는 경우 `-` 또는 공백 표시).

---

## Verification Plan

### Automated Tests
- **TypeScript & 빌드 테스트**: 코드 변경 후 `npm run build`를 수행하여 빌드 오류 및 컴파일 타입 오류가 없는지 검증합니다.

### Manual Verification
- **데이터베이스 자동 마이그레이션 확인**: 서버 구동 후 DB에 `employees` 스키마가 성공적으로 업데이트되고 기존의 시드 데이터(김부수 등)가 깨지지 않고 그대로 보존되는지 확인합니다.
- **신규 직원 등록 테스트**:
  - 이름, 부서만 입력하고 직급, 이메일, 전화번호는 모두 공백으로 남겨둔 채 정상 등록되는지 테스트합니다.
  - 이름, 부서, 직급, 이메일, 전화번호(4자리 숫자)를 모두 기입하여 정상 등록되는지 테스트합니다.
- **직원 정보 수정 테스트**:
  - 기존에 전화번호가 등록되어 있던 직원을 선택하여 전화번호 입력창을 완전히 지우고 "수정완료" 시 DB에 `null`로 적용되는지 검증합니다.
  - 전화번호가 비어있는 두 명 이상의 직원을 등록/수정하여 UNIQUE 제약조건 충돌 에러 없이 정상 저장되는지 확인합니다 (SQLite NULL UNIQUE의 다중 중복 허용 검증).
  - 직급 및 이메일 값을 입력/수정하고 대시보드 테이블에 실시간으로 올바르게 동기화되어 나타나는지 확인합니다.
