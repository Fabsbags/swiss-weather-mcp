FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* ./
COPY tsconfig.json tsconfig.build.json ./
COPY src/ ./src/

RUN npm install
RUN npx tsc -p tsconfig.build.json

EXPOSE 3002

CMD ["node", "dist/http.js"]
