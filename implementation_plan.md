# [기능 고도화] 교육 활성/비활성화, 부서 선택, 직원 목록 관리 및 제출/미제출 탭 분리 설계안

본 문서는 대민 제출 페이지의 필수교육 활성화 제어, 서무 대시보드 내 부서 선택 및 직원 데이터 관리(CRUD) 기능, 교육 일정 선택 시 연동되는 하단 제출/미제출 목록 조회 기능 개발을 위한 설계안입니다.

---

## Proposed Changes

### 1. 데이터베이스 스키마 및 초기 세팅

#### [MODIFY] [db.ts (src/lib/db.ts)](file:///c:/project/goodbyeedu/src/lib/db.ts)
- **`educations` 테이블**:
  - `active` INTEGER 컬럼 추가 (기본값 1: 활성, 0: 비활성).
  - 기존 데이터베이스에도 컬럼이 추가되도록 `ALTER TABLE educations ADD COLUMN active INTEGER DEFAULT 1;` 구문을 실행하는 예외 처리 구동 로직을 추가합니다.

---

### 2. 백엔드 API 기능 신설 및 수정

#### [MODIFY] [educations API (api/educations/route.ts)](file:///c:/project/goodbyeedu/src/app/api/educations/route.ts)
- `GET`: `activeOnly=true` 쿼리 파라미터 수신 시 `active = 1`인 교육들만 필터링하여 응답합니다. (직원 제출 페이지에서 사용)
- `POST`/`PUT`: `active` 플래그 값을 추가적으로 바인딩하여 데이터베이스에 저장합니다.

#### [MODIFY] [admin submissions API (api/admin/submissions/route.ts)](file:///c:/project/goodbyeedu/src/app/api/admin/submissions/route.ts)
- `GET`: 교육 요약 목록인 `stats` 쿼리에 `e.active` 컬럼을 포함시켜 반환하도록 갱신합니다.

#### [NEW] [admin employees API (api/admin/employees/route.ts)](file:///c:/project/goodbyeedu/src/app/api/admin/employees/route.ts)
- 서무가 선택한 과(부서)의 임직원 목록을 조회 및 관리(CRUD)할 수 있는 API를 신설합니다.
  - `GET`: 특정 `department`에 속한 직원 목록 조회 (`SELECT * FROM employees WHERE department = ? ORDER BY name ASC`)
  - `POST`: 신규 직원 등록 (성명, 전화번호 뒷자리 4자리 중복 검사)
  - `PUT`: 기존 직원 정보 수정 (성명, 전화번호 뒷자리)
  - `DELETE`: 직원 삭제

---

### 3. 프론트엔드 제출 페이지 수정 ([page.tsx](file:///c:/project/goodbyeedu/src/app/page.tsx)) [MODIFY]
- 교육 일정을 불러올 때 `/api/educations?activeOnly=true`를 호출하여 **활성화된 교육 일정만 노출**합니다.

---

### 4. 프론트엔드 관리자 대시보드 고도화 ([admin/page.tsx](file:///c:/project/goodbyeedu/src/app/admin/page.tsx)) [MODIFY]

#### 활성화/비활성화 기능 적용
- 각 교육 일정 카드에 활성/비활성 스위치(또는 토글 버튼)를 추가합니다.
- 비활성화(`active = 0`)된 카드는 **투명도 조절(`opacity-60`), 채도 감쇄(`saturate-50`), 테두리 점선 표시 및 "비활성" 배지** 등을 적용하여 직관적으로 구별되도록 스타일링합니다.

#### 부서 선택Dropdown 및 직원 목록 관리 Modal
- 대시보드 상단에 서무가 자신의 "과"를 선택할 수 있는 드롭다운 메뉴를 추가합니다 (기본값: **정보통신과**).
- 부서 선택기 옆에 **"부서 직원 목록 관리"** 버튼을 배치합니다.
- 버튼 클릭 시 현재 선택된 과의 임직원 명단(CRUD 가능) 모달창을 오픈합니다:
  - **추가 폼**: 성명, 전화번호 뒷자리 4자리 입력 후 등록.
  - **목록 테이블**: 부서 내 직원 정보 표기 및 수정/삭제 아이콘 배치.
  - **수정/삭제 액션**: 인라인 또는 하위 모달 형태로 직원의 이름/전화번호를 편집 및 삭제하고 실시간 동기화합니다.

#### 교육 일정 선택 및 제출/미제출 탭 분리
- **교육 선택 기능**:
  - 교육 카드를 클릭하면 `selectedEdId` 상태에 해당 교육 ID가 설정되며, 카드 외곽선에 `border-2 border-brand-primary` 하이라이트와 "선택됨" 표시를 띄웁니다.
- **하단 상세 제출 목록 영역 변경**:
  - 선택된 교육 일정의 정보와 두 개의 탭 버튼(**"제출 완료 직원"** / **"미제출 직원"**)을 노출합니다.
  - **제출 완료 직원 탭**: 선택된 교육 ID와 선택된 부서명으로 필터링된 제출 내역 목록을 보여줍니다. (수동 제출을 허용하므로 DB 명단 이외의 사람도 포함됩니다.)
  - **미제출 직원 탭**: 해당 부서의 DB 직원 명단 중, 선택된 교육에 대해 수료증을 제출하지 않은 직원의 명단(이름 및 전화번호 뒷자리)만 필터링하여 보여줍니다.

---

## Verification Plan

### Automated Tests
- **TypeScript & Build Check**: 변경 후 `npm run build`를 통해 빌드 에러가 없는지 체크합니다.

### Manual Verification
- **활성화/비활성화 테스트**: 임의의 교육을 비활성화한 후 대민 페이지에서 해당 교육이 사라지는지 확인하고, 어드민 카드에서 회색 점선 스타일링이 적용되는지 검증합니다.
- **직원 목록 CRUD 테스트**: "정보통신과" 직원 모달을 열어 신규 직원을 추가하고, 기존 직원 정보를 수정한 후 제출 페이지에서 해당 정보 입력 시 자동 완성이 동작하는지 검증합니다.
- **제출/미제출 탭 테스트**: 
  - 특정 교육을 선택하여 테두리가 강조되는지 확인합니다.
  - "제출 완료"와 "미제출" 탭을 토글하며, 명단 불일치 없이 정확한 통계가 노출되는지 검증합니다.
