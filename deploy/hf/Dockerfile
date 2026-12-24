# Alternative zero-card host: Hugging Face Docker Space (port 7860).
# Build context = repository root:
#   docker build -f deploy/hf/Dockerfile -t blastline .
FROM node:20-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src/ ./src/
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=7860
EXPOSE 7860
CMD ["node", "src/server.js"]
