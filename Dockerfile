# Pilates CRM Dockerfile
FROM node:22-alpine

# 작업 디렉토리 설정
WORKDIR /app

# pnpm 설치
RUN npm install -g pnpm

# package.json과 pnpm-lock.yaml 복사
COPY package.json pnpm-lock.yaml ./

# 의존성 설치
RUN pnpm install --frozen-lockfile

# 전체 소스 코드 복사
COPY . .

# 클라이언트 빌드
RUN pnpm build

# 포트 노출
EXPOSE 3000

# 서버 시작
CMD ["node", "server/_core/index.ts"]
