# Stage 1: build
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json ./
RUN npm install

COPY tsconfig.json ./
COPY src/ ./src/
COPY scripts/ ./scripts/

RUN npm run build

# Stage 2: runtime
FROM node:22-alpine AS runner

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY --from=builder /app/build ./build
COPY docker-entrypoint.sh ./

RUN chmod +x docker-entrypoint.sh

# HTTP transport env vars
ENV HTTP_HOST=0.0.0.0
ENV HTTP_PORT=3001
ENV HTTP_PATH=/mcp
# HTTP_API_KEY — set at runtime, do not hardcode
# SSH_CONFIG_FILE — path inside container to mounted JSON config

EXPOSE 3001

ENTRYPOINT ["./docker-entrypoint.sh"]
