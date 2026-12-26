FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY openapi.yaml ./
USER node
EXPOSE 3003
# /live só diz se o processo está vivo. Uma falha da base de dados não reinicia o contentor.
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=3 CMD wget -qO- http://127.0.0.1:3003/live || exit 1
CMD ["node", "src/server.js"]
