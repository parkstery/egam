# 앱 개발 관리 사이트

개발 중인 앱들의 기획, 보고서, 프롬프트 히스토리, 메모, 트러블슈팅, 스크린샷 등을 체계적으로 관리하여 지속적인 버전 업데이트에 활용할 수 있는 웹 애플리케이션입니다.

## 기능

- **앱 관리**: 앱 목록 조회, 추가, 수정, 삭제
- **기획 문서**: 마크다운 에디터를 사용한 기획 문서 작성
- **보고서**: 중간보고서 및 완료보고서 작성 및 관리
- **프롬프트 히스토리**: 사용한 프롬프트와 응답 기록, 태그 기능
- **메모**: 빠른 메모 추가 및 관리
- **트러블슈팅**: 이슈 추적 및 해결 방법 기록
- **스크린샷**: 이미지 업로드 및 갤러리 뷰

## 기술 스택

- **프론트엔드**: React 18 + Vite + TypeScript
- **스타일링**: Tailwind CSS
- **데이터베이스**: Firebase Firestore
- **파일 저장소**: Firebase Storage
- **에디터**: SimpleMDE (마크다운 에디터)

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. Firebase 설정

`.env` 파일을 생성하고 Firebase 설정 값을 입력하세요:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 3. Firebase 보안 규칙 설정

Firebase Console에서 Firestore 보안 규칙을 설정하세요:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /apps/{document=**} {
      allow read, write: if true; // 개발용 - 프로덕션에서는 적절한 인증 규칙을 설정하세요
    }
  }
}
```

Storage 보안 규칙:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true; // 개발용 - 프로덕션에서는 적절한 인증 규칙을 설정하세요
    }
  }
}
```

### 4. 개발 서버 실행

```bash
npm run dev
```

### 5. 빌드

```bash
npm run build
```

## Vercel 배포

### 1. Vercel CLI 설치 (선택사항)

```bash
npm i -g vercel
```

### 2. Vercel에 배포

#### 방법 1: Vercel 웹 대시보드 사용 (권장)

1. [Vercel](https://vercel.com)에 가입/로그인
2. "New Project" 클릭
3. GitHub/GitLab/Bitbucket에서 저장소 연결 또는 코드 업로드
4. 프로젝트 설정:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (기본값)
   - **Build Command**: `npm run build` (자동 감지됨)
   - **Output Directory**: `dist` (자동 감지됨)
   - **Install Command**: `npm install` (자동 감지됨)
5. **Environment Variables** 섹션에서 Firebase 환경 변수 추가:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
6. "Deploy" 클릭

#### 방법 2: Vercel CLI 사용

```bash
# 프로젝트 루트에서 실행
vercel

# 프로덕션 배포
vercel --prod
```

### 3. 환경 변수 설정

Vercel 대시보드에서:
1. 프로젝트 선택 → Settings → Environment Variables
2. 다음 환경 변수들을 추가:
   ```
   VITE_FIREBASE_API_KEY=your_api_key_here
   VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```
3. 각 환경 변수에 대해 적용할 환경 선택 (Production, Preview, Development)
4. 저장 후 재배포

### 4. 자동 배포 설정

GitHub 저장소와 연결하면:
- `main` 브랜치에 푸시할 때마다 자동으로 프로덕션 배포
- 다른 브랜치에 푸시할 때마다 프리뷰 배포
- Pull Request 생성 시 프리뷰 배포

### 5. 커스텀 도메인 설정 (선택사항)

1. Vercel 대시보드 → 프로젝트 → Settings → Domains
2. 도메인 추가 및 DNS 설정

## 프로젝트 구조

```
src/
├── components/          # 재사용 가능한 컴포넌트
│   ├── sections/       # 섹션 컴포넌트
│   ├── AppCard.tsx    # 앱 목록 카드
│   └── MarkdownEditor.tsx
├── pages/              # 페이지 컴포넌트
│   ├── AppListPage.tsx
│   └── AppDetailPage.tsx
├── services/          # Firebase 서비스
│   ├── firebase.ts
│   ├── appService.ts
│   └── imageService.ts
├── types/             # TypeScript 타입 정의
│   └── index.ts
└── App.tsx
```

## 사용 방법

1. **앱 추가**: 메인 페이지에서 "앱 추가" 버튼을 클릭하여 새 앱을 추가합니다.
2. **앱 상세**: 앱 카드를 클릭하여 상세 페이지로 이동합니다.
3. **정보 관리**: 각 탭에서 해당 정보를 작성하고 관리합니다.
4. **스크린샷 업로드**: 스크린샷 탭에서 이미지를 업로드하고 관리합니다.

## 라이선스

MIT
