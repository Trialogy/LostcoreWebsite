FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    LOSTCORE_DATA_DIR=/var/lib/lostcore/data

COPY server.mjs package.json ./
COPY public ./public

EXPOSE 4173
CMD ["node", "server.mjs"]
