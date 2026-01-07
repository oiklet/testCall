# Pilates CRM - Docker 로컬 실행 가이드

## 📋 목차
1. [사전 요구사항](#사전-요구사항)
2. [빠른 시작](#빠른-시작)
3. [환경 변수 설정](#환경-변수-설정)
4. [데이터베이스 초기 설정](#데이터베이스-초기-설정)
5. [접속 정보](#접속-정보)
6. [문제 해결](#문제-해결)
7. [수동 실행 (Docker 없이)](#수동-실행-docker-없이)

---

## 사전 요구사항

로컬에서 Pilates CRM을 실행하려면 다음이 설치되어 있어야 합니다:

- **Docker Desktop** (Windows/Mac) 또는 **Docker Engine** (Linux)
  - 다운로드: https://www.docker.com/products/docker-desktop
- **Docker Compose** (Docker Desktop에 포함됨)

### Docker 설치 확인:
```bash
docker --version
docker-compose --version
```

---

## 빠른 시작

### 1단계: 프로젝트 압축 해제
```bash
unzip pilates-crm.zip
cd pilates-crm
```

### 2단계: 환경 변수 설정 (선택사항)
`docker-compose.yml` 파일에서 환경 변수를 수정할 수 있습니다.

**필수 변경 항목:**
- `JWT_SECRET`: 강력한 랜덤 문자열로 변경
- `MYSQL_ROOT_PASSWORD`: MySQL root 비밀번호 변경
- `MYSQL_PASSWORD`: MySQL 사용자 비밀번호 변경

**선택 변경 항목:**
- `KAKAO_API_KEY`: 카카오 비즈니스 API 키 (카카오톡 발송 기능 사용 시)

### 3단계: Docker Compose 실행
```bash
docker-compose up -d
```

이 명령어는 다음을 자동으로 수행합니다:
- MySQL 데이터베이스 컨테이너 시작
- 데이터베이스 초기화 대기
- Pilates CRM 애플리케이션 빌드 및 시작
- 데이터베이스 스키마 마이그레이션 (`pnpm db:push`)

### 4단계: 로그 확인
```bash
docker-compose logs -f app
```

"Server running on http://localhost:3000/" 메시지가 표시되면 준비 완료!

### 5단계: 브라우저에서 접속
```
http://localhost:3000
```

---

## 환경 변수 설정

### docker-compose.yml에서 수정 가능한 주요 환경 변수:

#### 데이터베이스 설정:
```yaml
MYSQL_ROOT_PASSWORD: rootpassword          # MySQL root 비밀번호 (변경 권장)
MYSQL_DATABASE: pilates_crm                # 데이터베이스 이름
MYSQL_USER: pilates_user                   # MySQL 사용자 이름
MYSQL_PASSWORD: pilates_password           # MySQL 사용자 비밀번호 (변경 권장)
```

#### 애플리케이션 설정:
```yaml
JWT_SECRET: your-super-secret-jwt-key-change-this-in-production  # JWT 시크릿 (변경 필수)
VITE_APP_TITLE: Pilates CRM                                      # 앱 제목
KAKAO_API_KEY: your-kakao-api-key-here                          # 카카오 API 키 (선택)
```

### 환경 변수 변경 후:
```bash
docker-compose down
docker-compose up -d
```

---

## 데이터베이스 초기 설정

### 자동 설정 (권장):
Docker Compose 실행 시 자동으로 데이터베이스 스키마가 생성됩니다.

### 수동 설정 (필요 시):
```bash
# 애플리케이션 컨테이너 접속
docker-compose exec app sh

# 데이터베이스 마이그레이션
pnpm db:push

# 컨테이너 종료
exit
```

### 초기 관리자 계정 생성:
첫 실행 시 로그인 페이지에서 "회원가입" 버튼을 클릭하여 관리자 계정을 생성하세요.

**기본 관리자 계정 (코드에서 하드코딩된 경우):**
- 아이디: `admin`
- 비밀번호: `qwer1234`

⚠️ **보안 경고**: 프로덕션 환경에서는 반드시 비밀번호를 변경하세요!

---

## 접속 정보

### 웹 애플리케이션:
```
URL: http://localhost:3000
```

### MySQL 데이터베이스:
```
Host: localhost
Port: 3306
Database: pilates_crm
Username: pilates_user
Password: pilates_password (docker-compose.yml에서 설정한 값)
```

### 데이터베이스 접속 도구:
- MySQL Workbench
- DBeaver
- phpMyAdmin
- TablePlus

---

## Docker 명령어 치트시트

### 컨테이너 시작:
```bash
docker-compose up -d
```

### 컨테이너 중지:
```bash
docker-compose down
```

### 컨테이너 재시작:
```bash
docker-compose restart
```

### 로그 확인:
```bash
# 전체 로그
docker-compose logs

# 실시간 로그 (Ctrl+C로 종료)
docker-compose logs -f

# 특정 서비스 로그
docker-compose logs app
docker-compose logs db
```

### 컨테이너 상태 확인:
```bash
docker-compose ps
```

### 컨테이너 내부 접속:
```bash
# 애플리케이션 컨테이너
docker-compose exec app sh

# 데이터베이스 컨테이너
docker-compose exec db mysql -u root -p
```

### 데이터베이스 백업:
```bash
docker-compose exec db mysqldump -u pilates_user -ppilates_password pilates_crm > backup.sql
```

### 데이터베이스 복원:
```bash
docker-compose exec -T db mysql -u pilates_user -ppilates_password pilates_crm < backup.sql
```

### 모든 컨테이너 및 볼륨 삭제 (주의!):
```bash
docker-compose down -v
```

---

## 문제 해결

### 1. 포트 충돌 오류
**증상**: "port is already allocated" 오류

**해결 방법**:
```bash
# 포트 사용 중인 프로세스 확인 (Windows)
netstat -ano | findstr :3000
netstat -ano | findstr :3306

# 포트 사용 중인 프로세스 확인 (Mac/Linux)
lsof -i :3000
lsof -i :3306

# docker-compose.yml에서 포트 변경
ports:
  - "3001:3000"  # 3000 대신 3001 사용
```

### 2. 데이터베이스 연결 실패
**증상**: "Can't connect to MySQL server" 오류

**해결 방법**:
```bash
# 데이터베이스 컨테이너 상태 확인
docker-compose ps

# 데이터베이스 로그 확인
docker-compose logs db

# 데이터베이스 재시작
docker-compose restart db
```

### 3. 빌드 오류
**증상**: "npm ERR!" 또는 "pnpm ERR!" 오류

**해결 방법**:
```bash
# 캐시 삭제 후 재빌드
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### 4. 데이터베이스 스키마 오류
**증상**: "Table doesn't exist" 오류

**해결 방법**:
```bash
# 수동으로 스키마 마이그레이션
docker-compose exec app pnpm db:push
```

### 5. 메모리 부족 오류
**증상**: Docker Desktop에서 메모리 부족 경고

**해결 방법**:
- Docker Desktop → Settings → Resources → Memory 증가 (최소 4GB 권장)

---

## 수동 실행 (Docker 없이)

Docker를 사용하지 않고 로컬에서 직접 실행하는 방법:

### 사전 요구사항:
- Node.js 22 이상
- MySQL 8.0 이상
- pnpm

### 1단계: 의존성 설치
```bash
pnpm install
```

### 2단계: MySQL 데이터베이스 생성
```sql
CREATE DATABASE pilates_crm;
CREATE USER 'pilates_user'@'localhost' IDENTIFIED BY 'pilates_password';
GRANT ALL PRIVILEGES ON pilates_crm.* TO 'pilates_user'@'localhost';
FLUSH PRIVILEGES;
```

### 3단계: 환경 변수 설정
`.env` 파일 생성:
```bash
DATABASE_URL=mysql://pilates_user:pilates_password@localhost:3306/pilates_crm
JWT_SECRET=your-super-secret-jwt-key-change-this
OAUTH_SERVER_URL=http://localhost:3000
VITE_OAUTH_PORTAL_URL=http://localhost:3000
VITE_APP_ID=local-dev
OWNER_OPEN_ID=admin
OWNER_NAME=Admin
BUILT_IN_FORGE_API_URL=http://localhost:3000
BUILT_IN_FORGE_API_KEY=local-dev-key
VITE_FRONTEND_FORGE_API_KEY=local-dev-key
VITE_FRONTEND_FORGE_API_URL=http://localhost:3000
VITE_ANALYTICS_ENDPOINT=http://localhost:3000
VITE_ANALYTICS_WEBSITE_ID=local-dev
VITE_APP_TITLE=Pilates CRM
VITE_APP_LOGO=/logo.png
KAKAO_API_KEY=your-kakao-api-key-here
```

### 4단계: 데이터베이스 마이그레이션
```bash
pnpm db:push
```

### 5단계: 클라이언트 빌드
```bash
pnpm build
```

### 6단계: 서버 시작
```bash
# 개발 모드
pnpm dev

# 프로덕션 모드
node server/_core/index.ts
```

### 7단계: 브라우저에서 접속
```
http://localhost:3000
```

---

## 프로덕션 배포 시 주의사항

### 보안:
1. **JWT_SECRET** 변경 (최소 32자 이상 랜덤 문자열)
2. **데이터베이스 비밀번호** 변경
3. **관리자 계정 비밀번호** 변경
4. **HTTPS** 사용 (SSL 인증서 설정)
5. **방화벽** 설정 (필요한 포트만 개방)

### 성능:
1. **데이터베이스 인덱스** 최적화
2. **로그 로테이션** 설정
3. **자동 백업** 설정
4. **모니터링** 도구 설치 (Prometheus, Grafana 등)

### 고가용성:
1. **로드 밸런서** 설정
2. **데이터베이스 복제** (Master-Slave)
3. **자동 재시작** 설정 (PM2, systemd 등)

---

## 지원

문제가 발생하거나 질문이 있으시면:
1. 로그 확인: `docker-compose logs -f`
2. 컨테이너 상태 확인: `docker-compose ps`
3. GitHub Issues 또는 이메일로 문의

---

## 라이선스

이 프로젝트는 개인 사용 목적으로 제공됩니다.
