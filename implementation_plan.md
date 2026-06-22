# 성동구청 필수교육 수료증 수합 자동화 시스템 구현 설계 이력 (누적 기록)

본 문서는 성동구청 필수교육 수료증 수합 시스템의 모든 단계별 기능 설계 이력을 누적하여 기록한 설계안 문서입니다. 이를 통해 개발 환경이 변경되거나 다른 PC에서 개발을 이어 나갈 때 전체 시스템 사양과 히스토리를 완벽하게 보존합니다.

---

## 📅 단계별 설계 내역 목록
1. [1️⃣ 1차 기본 시스템 개발 설계](#1️⃣-1차-기본-시스템-개발-설계안)
2. [2️⃣ 2차 고도화 설계](#2️⃣-2차-고도화-교육-활성화-제어-부서-선택-및-직원-crud-제출미제출-탭-분리-설계안)
3. [3️⃣ 3차 고도화 설계](#3️⃣-3차-고도화-직원-테이블-스키마-고도화-직급-이메일-추가-및-전화번호-nullable-설계안)
4. [4️⃣ 4차 보안 점검 및 GitHub 배포 세팅](#4️⃣-4차-보안-점검-및-github-배포-세팅-설계안)

---

## 1️⃣ 1차 기본 시스템 개발 설계안

본 설계안은 성동구청 필수교육 수료증 수합 자동화 시스템의 기본 기능인 직원 수료증 제출 및 서무 담당자의 기본 수합 관리 웹 시스템 개발을 위한 초기 설계안입니다.

### Proposed Changes

#### 1. 데이터베이스 스키마 및 초기 세팅
- **`educations` 테이블**: 교육 일정(제목, 마감일, 설명, 세부 과정)을 정의하는 테이블.
- **`submissions` 테이블**: 직원이 제출한 수료증 기록(성명, 전화번호 뒷자리, 부서, 파일명, 파일 크기, 제출 일시)을 관리하고 외래 키로 `educations`에 연동.

#### 2. 백엔드 API 기능 설계
- **submissions API (`api/submissions/route.ts`)**: 직원이 수료증 정보와 파일을 제출하는 API.
- **admin submissions API (`api/admin/submissions/route.ts`)**: 서무 담당자가 전체 제출 내역 및 교육별 통계를 조회하는 API.
- **admin download API (`api/admin/download/route.ts`)**: 교육별 제출된 수료증 파일들을 압축(ZIP)하여 다운로드하는 API.

#### 3. 보안 모듈 설계 ([security.ts (src/lib/security.ts)](file:///c:/project/goodbyeedu/src/lib/security.ts))
- **파일 위변조 검증**: 확장자뿐만 아니라 파일 버퍼의 매직 바이트(Magic Bytes)를 확인하여 유효한 PDF/이미지 파일인지 검증 (`verifyFileSignature`).
- **Path Traversal 방지**: 저장 시 파일명을 UUID 형태의 고유값으로 난독화하여 디렉토리 탐색 공격을 차단 (`generateSecureFilename`).
- **XSS 방지**: 사용자 입력을 HTML 엔티티로 치환하여 인젝션 공격 정제 (`sanitizeInput`).

#### 4. 프론트엔드 설계
- **직원 제출 페이지 ([page.tsx](file:///c:/project/goodbyeedu/src/app/page.tsx))**:
  - 교육 및 과정 선택, 인적 사항(부서, 이름, 전화번호) 입력 폼 제공.
  - 드래그 앤 드롭 파일 업로드 지원 및 10MB 용량 제한 검증.
- **기본 관리자 페이지 ([admin/page.tsx](file:///c:/project/goodbyeedu/src/app/admin/page.tsx))**:
  - 등록된 교육 리스트 및 교육별 수합 통계(제출자 수) 확인.
  - 개별 제출 내역 조회, 수료증 파일 개별 다운로드 및 일괄 다운로드(ZIP) 지원.
  - 새 교육 일정 등록 및 기존 일정 삭제 관리자 액션 제공.

---

## 2️⃣ 2차 고도화: 교육 활성화 제어, 부서 선택 및 직원 CRUD, 제출/미제출 탭 분리 설계안

본 설계안은 직원 제출 페이지의 필수교육 활성화 제어, 서무 대시보드 내 부서 선택 및 직원 데이터 관리(CRUD) 기능, 교육 일정 선택 시 연동되는 하단 제출/미제출 목록 조회 기능 개발을 위한 문서입니다.

### Proposed Changes

#### 1. 데이터베이스 스키마 및 초기 세팅
- **`educations` 테이블**:
  - `active` INTEGER 컬럼 추가 (기본값 1: 활성, 0: 비활성).
  - 기존 데이터베이스에도 컬럼이 추가되도록 `ALTER TABLE educations ADD COLUMN active INTEGER DEFAULT 1;` 구문을 실행하는 예외 처리 구동 로직을 추가합니다.

#### 2. 백엔드 API 기능 신설 및 수정
- **educations API (`api/educations/route.ts`)**:
  - `GET`: `activeOnly=true` 쿼리 파라미터 수신 시 `active = 1`인 교육들만 필터링하여 응답합니다. (직원 제출 페이지에서 사용)
  - `POST`/`PUT`: `active` 플래그 값을 추가적으로 바인딩하여 데이터베이스에 저장합니다.
- **admin submissions API (`api/admin/submissions/route.ts`)**:
  - `GET`: 교육 요약 목록인 `stats` 쿼리에 `e.active` 컬럼을 포함시켜 반환하도록 갱신합니다.
- **admin employees API (`api/admin/employees/route.ts`)**:
  - 서무가 선택한 과(부서)의 임직원 목록을 조회 및 관리(CRUD)할 수 있는 API를 신설합니다.
    - `GET`: 특정 `department`에 속한 직원 목록 조회 (`SELECT * FROM employees WHERE department = ? ORDER BY name ASC`)
    - `POST`: 신규 직원 등록 (성명, 전화번호 뒷자리 4자리 중복 검사)
    - `PUT`: 기존 직원 정보 수정 (성명, 전화번호 뒷자리)
    - `DELETE`: 직원 삭제

#### 3. 프론트엔드 제출 페이지 수정 ([page.tsx](file:///c:/project/goodbyeedu/src/app/page.tsx))
- 교육 일정을 불러올 때 `/api/educations?activeOnly=true`를 호출하여 **활성화된 교육 일정만 노출**합니다.

#### 4. 프론트엔드 관리자 대시보드 고도화 ([admin/page.tsx](file:///c:/project/goodbyeedu/src/app/admin/page.tsx))
- **활성화/비활성화 기능 적용**:
  - 각 교육 일정 카드에 활성/비활성 스위치(또는 토글 버튼)를 추가합니다.
  - 비활성화(`active = 0`)된 카드는 **투명도 조절(`opacity-60`), 채도 감쇄(`saturate-50`), 테두리 점선 표시 및 "비활성" 배지** 등을 적용하여 직관적으로 구별되도록 스타일링합니다.
- **부서 선택Dropdown 및 직원 목록 관리 Modal**:
  - 대시보드 상단에 서무가 자신의 "과"를 선택할 수 있는 드롭다운 메뉴를 추가합니다 (기본값: **정보통신과**).
  - 부서 선택기 옆에 **"부서 직원 목록 관리"** 버튼을 배치합니다.
  - 버튼 클릭 시 현재 선택된 과의 임직원 명단(CRUD 가능) 모달창을 오픈합니다:
    - **추가 폼**: 성명, 전화번호 뒷자리 4자리 입력 후 등록.
    - **목록 테이블**: 부서 내 직원 정보 표기 및 수정/삭제 아이콘 배치.
    - **수정/삭제 액션**: 인라인 또는 하위 모달 형태로 직원의 이름/전화번호를 편집 및 삭제하고 실시간 동기화합니다.
- **교육 일정 선택 및 제출/미제출 탭 분리**:
  - **교육 선택 기능**: 교육 카드를 클릭하면 `selectedEdId` 상태에 해당 교육 ID가 설정되며, 카드 외곽선에 `border-2 border-brand-primary` 하이라이트와 "선택됨" 표시를 띄웁니다.
  - **하단 상세 제출 목록 영역 변경**: 선택된 교육 일정의 정보와 두 개의 탭 버튼(**"제출 완료 직원"** / **"미제출 직원"**)을 노출합니다.
    - **제출 완료 직원 탭**: 선택된 교육 ID와 선택된 부서명으로 필터링된 제출 내역 목록을 보여줍니다. (수동 제출을 허용하므로 DB 명단 이외의 사람도 포함됩니다.)
    - **미제출 직원 탭**: 해당 부서의 DB 직원 명단 중, 선택된 교육에 대해 수료증을 제출하지 않은 직원의 명단(이름 및 전화번호 뒷자리)만 필터링하여 보여줍니다.

---

## 3️⃣ 3차 고도화: 직원 테이블 스키마 고도화 (직급, 이메일 추가 및 전화번호 Nullable) 설계안

본 설계안은 직원(`employees`) 테이블에 `직급(rank)` 및 `이메일(email)` 컬럼을 추가하고, `전화번호 뒷자리(phone_suffix)`의 `NOT NULL` 제약조건을 제거하여 관리자 페이지에서 전화번호를 공백으로 저장 시 `NULL`로 처리할 수 있도록 개발하기 위한 설계안입니다.

### User Review Required

> [!IMPORTANT]
> **SQLite 컬럼 속성 변경 (NOT NULL 제거)**:
> SQLite는 기존 컬럼의 제약조건(예: `NOT NULL` 제거)을 `ALTER TABLE`만으로 직접 변경할 수 없습니다. 따라서 안전하게 데이터를 마이그레이션하기 위해 **기존 테이블 임시 백업 -> 새 구조 테이블 생성 -> 데이터 복사 및 이전 테이블 삭제** 프로세스를 데이터베이스 초기화 시점에 안전하게 자동으로 수행하도록 설계했습니다. 기존 데이터는 완벽히 보존됩니다.

### Proposed Changes

#### 1. 데이터베이스 스키마 및 마이그레이션
- **`employees` 테이블 스키마 변경**:
  - `phone_suffix TEXT UNIQUE` (기존 `NOT NULL UNIQUE`에서 `NOT NULL` 제거)
  - `rank TEXT` (직급 컬럼 추가)
  - `email TEXT` (이메일 컬럼 추가)
- **자동 마이그레이션 로직 추가 ([db.ts](file:///c:/project/goodbyeedu/src/lib/db.ts))**:
  - 데이터베이스 초기화 시점에 `PRAGMA table_info(employees)`를 사용하여 `employees` 테이블에 `rank` 또는 `email` 컬럼이 없거나 `phone_suffix`에 `notnull` 제약조건이 걸려있는지 확인합니다.
  - 마이그레이션이 필요한 경우:
    1. 기존 테이블을 `employees_old`로 이름 변경.
    2. 새로운 스키마 규격으로 `employees` 테이블 생성.
    3. 기존 데이터를 복사 (`INSERT INTO employees ... SELECT ...`).
    4. `employees_old` 임시 테이블 삭제.

#### 2. 백엔드 API 기능 수정 ([api/admin/employees/route.ts](file:///c:/project/goodbyeedu/src/app/api/admin/employees/route.ts))
- **`POST` (직원 추가)**:
  - 바디에서 `rank`와 `email`을 추가로 받아 들입니다.
  - `phoneSuffix`가 비어있거나 공백 문자열인 경우, 유효성 검사(숫자 4자리)를 생략하고 데이터베이스에 `null`을 삽입하도록 처리합니다.
  - `phoneSuffix`가 입력된 경우에만 중복 체크 및 유효성 검사를 실행합니다.
  - `INSERT INTO employees (name, phone_suffix, department, rank, email) VALUES (?, ?, ?, ?, ?)` 구문으로 실행합니다.
- **`PUT` (직원 수정)**:
  - 바디에서 `rank`와 `email`을 추가로 받아 들입니다.
  - `phoneSuffix`가 비어있거나 공백 문자열인 경우, 데이터베이스에 `null`로 업데이트하도록 처리합니다.
  - `phoneSuffix`가 입력된 경우에만 유효성 검사 및 타인 중복 체크를 수행합니다.
  - `UPDATE employees SET name = ?, phone_suffix = ?, department = ?, rank = ?, email = ? WHERE id = ?` 구문으로 실행합니다.

#### 3. 프론트엔드 관리자 대시보드 수정 ([admin/page.tsx](file:///c:/project/goodbyeedu/src/app/admin/page.tsx))
- **`Employee` 인터페이스 확장**: `rank?: string;` 및 `email?: string;` 속성 추가.
- **폼 상태값 신설**: 등록용(`newEmpRank`, `newEmpEmail`), 수정용(`editEmpRank`, `editEmpEmail`).
- **모달 UI 내 입력 필드 추가 및 속성 제어**:
  - 직원 정보 등록/수정 폼 내에 **"직급(선택)"** 및 **"이메일(선택)"** 입력 인풋 추가.
  - **"전화번호 뒷자리"** 인풋에서 `required` 속성 제거. (설명 텍스트에 "선택" 문구 추가)
  - 정보 수정 모달 오픈 시 기존 직원의 `rank`와 `email` 값을 상태값에 바인딩.
- **직원 등록/수정 API 전송 데이터 변경**: `handleAddEmployee` 및 `handleEditEmployee` 함수에서 API 호출 시 `rank`, `email`을 함께 전송하도록 변경.
- **직원 목록 테이블 표시 필드 추가**: 테이블 헤더에 "직급", "이메일" 컬럼 추가 및 직원 정보 행에 `emp.rank` 및 `emp.email` 정보를 표시 (비어있는 경우 `-` 또는 공백 표시).

---

## 4️⃣ 4차: 보안 점검 및 GitHub 배포 세팅 설계안

본 설계안은 프로젝트를 GitHub 원격 저장소에 배포하기 전, 민감 정보(API 키, 개인정보 등) 및 로컬 파일의 유출을 방지하기 위한 보안 조치와 배포 세팅을 진행하기 위한 설계안입니다.

### Proposed Changes

#### 1. 환경 변수 및 임직원 개인정보 파일 분리
- **`employees.json` [NEW] [GIT-IGNORED]**:
  - 기존 `src/lib/db.ts` 내에 하드코딩되어 있던 실제 직원 41명의 성명 및 전화번호 뒷자리 리스트를 분리하여 저장하는 로컬 JSON 파일.
  - 해당 파일은 민감 정보가 포함되므로 `.gitignore`를 통해 Git 추적 대상에서 철저히 제외합니다.
- **`employees.example.json` [NEW]**:
  - 타 PC 이전 및 배포 시 프로젝트 정상 동작 여부를 확인하기 위해 가상의 샘플 데이터(예: 홍길동, 성춘향 등)가 포함된 템플릿용 JSON 파일.
- **`.env.example` [NEW]**:
  - 프로젝트 구동에 필요한 환경 변수의 예시 템플릿 제공 (`PORT`, `NODE_ENV`, `DATABASE_PATH`).
- **`src/lib/db.ts` 수정**:
  - 데이터베이스 파일 경로 설정 시 `process.env.DATABASE_PATH || 'database.db'`를 참조하도록 변경.
  - 초기 시드 데이터 삽입 시 하드코딩된 리스트 대신 로컬 `employees.json` 파일을 우선 로드하여 데이터베이스에 삽입하며, 해당 파일이 없을 경우 `employees.example.json`을 대체 참조하여 작동하도록 수정합니다.

#### 2. `.gitignore` 보안 강화 ([.gitignore](file:///c:/project/goodbyeedu/.gitignore)) [MODIFY]
- 로컬 데이터, 백업, 수합 파일 및 개인정보 목록이 실수로 Git에 올라가지 않도록 예외 처리를 확장합니다.
  - 제외 대상 추가: `/uploads/`, `*.db`, `/backup/`, `/result/`, `*.xlsx`, `*.csv`, `*.pdf`, `*.hwpx`, `/employees.json`, `.env`
  - `.env.example` 및 `employees.example.json` 파일은 Git에서 추적될 수 있도록 `.gitignore`에 예외 처리(`!.env.example`, `!employees.example.json`)를 명시적으로 기입합니다.

#### 3. 설명서 최적화 ([README.md](file:///c:/project/goodbyeedu/README.md)) [MODIFY]
- 불필요한 Next.js 기본 보일러플레이트 설명을 제거하고, 다음 항목들만 명확히 정리합니다:
  - **설치 및 실행 방법** (의존성 설치, 로컬 서버 구동)
  - **필요한 환경 변수 설명 및 포트 설정**
  - **데이터베이스 및 마이그레이션 메커니즘**
  - **보안 수칙 및 로컬 환경 주의 사항**

#### 4. 배포 및 최종 무결성 검증
- 모든 수정 코드가 TypeScript/Next.js 빌드를 성공적으로 마쳤는지 CLI 단에서 `npm run build`로 최종 빌드 테스트를 검증합니다.
- GitHub 원격 저장소 설정 확인 후 커밋 및 푸시를 실행하고, Git 추적 파일 목록(`git ls-files`)을 직접 덤프하여 민감한 엑셀, PDF, DB 파일 등이 업로드 목록에 절대 누락되지 않았는지 2차 검증을 마칩니다.

