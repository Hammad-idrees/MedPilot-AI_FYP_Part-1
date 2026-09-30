FROM node:22-slim

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY prisma ./prisma
RUN npx prisma generate
COPY . .
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
EXPOSE 5000

# Apply pending migrations, then start. Reference ranges and the system admin are seeded by server.js.
CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]
