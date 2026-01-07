# Pilates CRM - 수정 가이드

## 📋 주요 수정 항목

이 문서는 Pilates CRM을 로컬 환경에서 실행하기 전에 수정해야 할 주요 항목들을 안내합니다.

---

## 1. 필수 수정 항목

### 1.1 환경 변수 (docker-compose.yml)

**파일 위치**: `docker-compose.yml`

**수정 필요 항목**:

```yaml
# JWT 시크릿 키 (필수 변경)
JWT_SECRET: your-super-secret-jwt-key-change-this-in-production
→ 최소 32자 이상의 랜덤 문자열로 변경
→ 예: JWT_SECRET: 8f3a9b2c1d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s

# MySQL 비밀번호 (필수 변경)
MYSQL_ROOT_PASSWORD: rootpassword
→ 강력한 비밀번호로 변경
→ 예: MYSQL_ROOT_PASSWORD: MySecureRootPass2026!

MYSQL_PASSWORD: pilates_password
→ 강력한 비밀번호로 변경
→ 예: MYSQL_PASSWORD: PilatesUserPass2026!

# 카카오 API 키 (카카오톡 발송 기능 사용 시)
KAKAO_API_KEY: your-kakao-api-key-here
→ 실제 카카오 비즈니스 API 키로 변경
→ 발급 방법: https://developers.kakao.com/
```

---

## 2. 선택 수정 항목

### 2.1 앱 제목 및 로고

**파일 위치**: `docker-compose.yml`

```yaml
# 앱 제목
VITE_APP_TITLE: Pilates CRM
→ 원하는 제목으로 변경 (예: "마이 필라테스 스튜디오")

# 앱 로고
VITE_APP_LOGO: /logo.png
→ 로고 파일 경로 변경 (client/public/ 폴더에 로고 파일 추가)
```

### 2.2 포트 변경 (포트 충돌 시)

**파일 위치**: `docker-compose.yml`

```yaml
# 애플리케이션 포트
ports:
  - "3000:3000"
→ 왼쪽 포트 번호 변경 (예: "8080:3000")
→ 접속 URL: http://localhost:8080

# 데이터베이스 포트
ports:
  - "3306:3306"
→ 왼쪽 포트 번호 변경 (예: "3307:3306")
```

### 2.3 데이터베이스 이름 변경

**파일 위치**: `docker-compose.yml`

```yaml
MYSQL_DATABASE: pilates_crm
→ 원하는 데이터베이스 이름으로 변경

# DATABASE_URL도 함께 변경 필요
DATABASE_URL: mysql://pilates_user:pilates_password@db:3306/pilates_crm
→ 마지막 pilates_crm을 변경한 이름으로 수정
```

---

## 3. 코드 수정 항목

### 3.1 초기 관리자 계정 비밀번호 변경

**파일 위치**: `server/routers.ts`

**현재 하드코딩된 관리자 계정**:
```typescript
// 로그인 로직 부분 (약 50번째 줄 근처)
if (input.username === 'admin' && input.password === 'qwer1234') {
  // ...
}
```

**수정 방법**:
1. `qwer1234`를 강력한 비밀번호로 변경
2. 또는 데이터베이스 기반 인증으로 변경 (권장)

**권장 방법 (데이터베이스 기반)**:
```typescript
// bcrypt를 사용한 비밀번호 해싱
import bcrypt from 'bcrypt';

// 로그인 시
const user = await db.query.user.findFirst({
  where: eq(user.username, input.username)
});

if (!user || !await bcrypt.compare(input.password, user.password)) {
  throw new TRPCError({ code: 'UNAUTHORIZED' });
}
```

### 3.2 카카오톡 자동 발송 시간 변경

**파일 위치**: `server/kakao-scheduler.ts`

**현재 설정**: 매일 12:30

```typescript
// 약 10번째 줄
cron.schedule('30 12 * * *', async () => {
  // ...
});
```

**수정 방법**:
- `'30 12 * * *'` → 원하는 시간으로 변경
- 형식: `'분 시 * * *'` (24시간 형식)
- 예시:
  - 오전 9시: `'0 9 * * *'`
  - 오후 6시: `'0 18 * * *'`
  - 오후 3시 30분: `'30 15 * * *'`

### 3.3 임박 회원 기준 변경 (현재: 5일 전)

**파일 위치**: `server/db.ts`

**현재 설정**: 만료 5일 전

```typescript
// getUpcomingExpirations 함수 (약 200번째 줄 근처)
const fiveDaysFromNow = new Date();
fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5);
```

**수정 방법**:
- `+ 5` → 원하는 일수로 변경
- 예시:
  - 3일 전: `+ 3`
  - 7일 전: `+ 7`
  - 10일 전: `+ 10`

### 3.4 글자 크기 기본값 변경

**파일 위치**: `client/src/contexts/FontSizeContext.tsx`

**현재 설정**: 100% (기본 18px)

```typescript
// 약 10번째 줄
const [fontSize, setFontSize] = useState<number>(() => {
  const saved = localStorage.getItem('fontSize');
  return saved ? parseInt(saved) : 100; // 기본값 100%
});
```

**수정 방법**:
- `100` → 원하는 퍼센트로 변경
- 예시:
  - 90%: `90`
  - 110%: `110`
  - 120%: `120`

---

## 4. 디자인 수정 항목

### 4.1 색상 테마 변경

**파일 위치**: `client/src/index.css`

**주요 색상 변수** (약 10번째 줄 근처):
```css
:root {
  --background: 0 0% 100%;        /* 배경색 */
  --foreground: 222.2 84% 4.9%;   /* 전경색 (텍스트) */
  --primary: 222.2 47.4% 11.2%;   /* 주요 색상 */
  --primary-foreground: 210 40% 98%; /* 주요 색상 위 텍스트 */
  /* ... */
}
```

**수정 방법**:
- HSL 색상 값 변경
- 온라인 HSL 색상 선택기 사용: https://hslpicker.com/

### 4.2 폰트 변경

**파일 위치**: `client/index.html`

**현재 폰트**: Pretendard (한글), Inter (영문)

```html
<!-- 약 10번째 줄 -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Pretendard&display=swap" rel="stylesheet">
```

**수정 방법**:
1. Google Fonts에서 원하는 폰트 선택: https://fonts.google.com/
2. `<link>` 태그 교체
3. `client/src/index.css`에서 `font-family` 변경:
```css
body {
  font-family: 'YourFont', sans-serif;
}
```

### 4.3 로고 변경

**파일 위치**: `client/public/`

**수정 방법**:
1. `client/public/` 폴더에 로고 파일 추가 (예: `my-logo.png`)
2. `docker-compose.yml`에서 `VITE_APP_LOGO` 변경:
```yaml
VITE_APP_LOGO: /my-logo.png
```

---

## 5. 데이터베이스 스키마 수정

### 5.1 테이블 구조 변경

**파일 위치**: `drizzle/schema.ts`

**수정 후 마이그레이션 필요**:
```bash
# Docker 환경
docker-compose exec app pnpm db:push

# 로컬 환경
pnpm db:push
```

**예시: 회원 테이블에 필드 추가**:
```typescript
export const member = sqliteTable("member", {
  // ... 기존 필드
  birthDate: integer("birth_date", { mode: "timestamp" }), // 생년월일 추가
  address: text("address"), // 주소 추가
});
```

---

## 6. 기능 추가/수정

### 6.1 새로운 페이지 추가

**1단계**: `client/src/pages/` 폴더에 새 파일 생성
```typescript
// client/src/pages/MyNewPage.tsx
export default function MyNewPage() {
  return <div>새 페이지</div>;
}
```

**2단계**: `client/src/App.tsx`에 라우트 추가
```typescript
import MyNewPage from './pages/MyNewPage';

// Route 추가
<Route path="/my-new-page" component={MyNewPage} />
```

**3단계**: 네비게이션에 링크 추가 (선택)
```typescript
// client/src/pages/Dashboard.tsx 또는 DashboardLayout.tsx
<Link href="/my-new-page">새 페이지</Link>
```

### 6.2 새로운 API 엔드포인트 추가

**1단계**: `server/db.ts`에 데이터베이스 함수 추가
```typescript
export async function getMyData() {
  return await db.query.myTable.findMany();
}
```

**2단계**: `server/routers.ts`에 프로시저 추가
```typescript
myData: protectedProcedure
  .query(async () => {
    return await getMyData();
  }),
```

**3단계**: 프론트엔드에서 호출
```typescript
const { data } = trpc.myData.useQuery();
```

---

## 7. 프로젝트 구조

```
pilates-crm/
├── client/                 # 프론트엔드 (React)
│   ├── public/            # 정적 파일 (로고, 이미지 등)
│   ├── src/
│   │   ├── components/    # 재사용 가능한 컴포넌트
│   │   ├── contexts/      # React Context (테마, 폰트 크기 등)
│   │   ├── hooks/         # 커스텀 훅
│   │   ├── lib/           # 유틸리티 (tRPC 클라이언트 등)
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── App.tsx        # 라우팅 설정
│   │   ├── main.tsx       # 앱 진입점
│   │   └── index.css      # 글로벌 스타일
│   └── index.html         # HTML 템플릿
├── server/                # 백엔드 (Express + tRPC)
│   ├── _core/             # 프레임워크 코어 (수정 금지)
│   ├── db.ts              # 데이터베이스 쿼리 함수
│   ├── routers.ts         # tRPC API 라우터
│   ├── storage.ts         # S3 스토리지 헬퍼
│   └── kakao-scheduler.ts # 카카오톡 자동 발송 스케줄러
├── drizzle/               # 데이터베이스 스키마 및 마이그레이션
│   └── schema.ts          # 테이블 정의
├── shared/                # 프론트엔드-백엔드 공유 코드
├── Dockerfile             # Docker 이미지 빌드 설정
├── docker-compose.yml     # Docker Compose 설정 (환경 변수)
├── DOCKER_README.md       # Docker 실행 가이드
├── MODIFICATION_GUIDE.md  # 이 파일
└── package.json           # 프로젝트 의존성
```

---

## 8. 개발 워크플로우

### 로컬 개발 (Docker 사용):
```bash
# 1. 환경 변수 수정 (docker-compose.yml)
# 2. 컨테이너 시작
docker-compose up -d

# 3. 코드 수정
# 4. 변경사항 확인 (http://localhost:3000)

# 5. 데이터베이스 스키마 변경 시
docker-compose exec app pnpm db:push

# 6. 컨테이너 재시작 (필요 시)
docker-compose restart app
```

### 로컬 개발 (Docker 없이):
```bash
# 1. 환경 변수 설정 (.env 파일)
# 2. 의존성 설치
pnpm install

# 3. 데이터베이스 마이그레이션
pnpm db:push

# 4. 개발 서버 시작
pnpm dev

# 5. 코드 수정 (자동 리로드)
```

---

## 9. 주의사항

### 수정 금지 파일:
- `server/_core/` 폴더 내 모든 파일 (프레임워크 코어)
- `drizzle/meta/` 폴더 (자동 생성된 마이그레이션 메타데이터)
- `pnpm-lock.yaml` (의존성 잠금 파일)

### 수정 시 주의:
- `drizzle/schema.ts` 수정 후 반드시 `pnpm db:push` 실행
- 환경 변수 변경 후 컨테이너 재시작 필요
- 데이터베이스 비밀번호 변경 시 `DATABASE_URL`도 함께 변경

---

## 10. 문제 해결

### 수정 후 오류 발생 시:
```bash
# 1. 로그 확인
docker-compose logs -f app

# 2. 캐시 삭제 후 재빌드
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# 3. 데이터베이스 초기화 (주의: 데이터 삭제됨)
docker-compose down -v
docker-compose up -d
```

---

## 11. 추가 자료

- **tRPC 문서**: https://trpc.io/docs
- **Drizzle ORM 문서**: https://orm.drizzle.team/docs/overview
- **React 문서**: https://react.dev/
- **Tailwind CSS 문서**: https://tailwindcss.com/docs
- **Docker 문서**: https://docs.docker.com/

---

## 12. 지원

수정 중 문제가 발생하거나 질문이 있으시면:
1. `DOCKER_README.md`의 문제 해결 섹션 참고
2. 로그 확인: `docker-compose logs -f`
3. GitHub Issues 또는 이메일로 문의
