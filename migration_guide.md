# 💻 다른 PC로 개발 환경 이전 및 컨텍스트 연동 가이드

본 문서는 현재 PC에서 진행 중이던 성동구청 필수교육 수료증 수합 시스템의 개발 환경과 AI 에이전트(Antigravity)의 컨텍스트를 다른 PC로 안전하게 이전하여 개발을 이어가기 위한 가이드입니다.

---

## 🧠 AI 에이전트 컨텍스트 연동 원리
Antigravity 에이전트는 대화 시작 시 프로젝트 루트에 위치한 아래의 마크다운 산출물들을 최우선으로 검토합니다:
- [implementation_plan.md](file:///c:/project/goodbyeedu/implementation_plan.md): 개발 설계안 및 구현 세부사항
- [walkthrough.md](file:///c:/project/goodbyeedu/walkthrough.md): 현재까지의 구현 결과 및 검증 이력

따라서 이 파일들을 소스코드와 함께 Git 저장소에 커밋하여 업로드해 두면, **다른 PC에서 동일한 구글 계정으로 로그인하여 IDE를 실행했을 때 에이전트가 프로젝트 내의 이 파일들을 읽어 이전 개발 컨텍스트를 그대로 기억하고 개발을 이어서 진행**할 수 있습니다.

---

## 🛠️ 이동 후 PC에서 개발 환경 세팅 순서

### 1. 프로젝트 복제 (Clone)
새로운 PC의 작업 디렉토리에서 Git 저장소를 클론합니다.
```bash
git clone https://github.com/sehunna/goodbyeedu.git
cd goodbyeedu
```

### 2. 패키지 의존성 설치
```bash
npm install
```

### 3. 데이터베이스 및 업로드 파일 상태
- **데이터베이스 (`database.db`)**: 
  - 로컬 테스트 데이터베이스 파일은 `.gitignore`에 등록되어 Git 저장소에 포함되지 않습니다.
  - 하지만 프로젝트의 `src/lib/db.ts` 내 `getDb()` 로직에 의해, **로컬 서버 최초 구동 시 SQLite 데이터베이스가 자동으로 생성되며 임직원 시드 데이터(41명) 및 기본 필수교육 일정이 자동으로 삽입**됩니다.
- **수동 제출 테스트 파일 (`uploads/` 폴더)**:
  - 기존에 테스트 업로드했던 실제 PDF 파일들도 `.gitignore`로 제외되어 있습니다.
  - 새로운 PC에서 추가로 제출 테스트를 진행하면 `uploads/` 폴더가 자동으로 생성되며 파일이 저장되므로 별도의 수동 복사는 필요하지 않습니다.

### 4. 로컬 개발 서버 실행
```bash
npm run dev
```

### 5. AI 에이전트와 작업 재개
IDE 환경에서 Antigravity 에이전트를 활성화한 후 아래와 같이 입력하여 개발을 이어갑니다:
> *"프로젝트 내 implementation_plan.md와 walkthrough.md를 확인하고 이전 개발 컨텍스트를 기반으로 작업을 이어서 진행해줘."*

---

## 📝 현재 PC에서 작업 내용 Git 커밋 및 푸시
새로운 PC로 이동하기 전에 현재 PC의 모든 변경 사항을 저장소에 올립니다.

```bash
# 1. 변경된 모든 소스코드 및 문서 스테이징
git add .

# 2. 커밋 메시지 작성 및 커밋
git commit -m "feat: 필수교육 활성 제어, 부서 선택, 직원 CRUD 및 제출/미제출 탭 분리 구현 완료"

# 3. GitHub 원격 저장소로 푸시
git push origin main
```
