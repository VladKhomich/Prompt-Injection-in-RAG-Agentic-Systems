FROM node:20-alpine

RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY src/ ./src/
COPY knowledge-base/ ./knowledge-base/

CMD ["node", "src/index.js"]
