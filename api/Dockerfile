# ---------- Etapa 1: compilar ----------
FROM node:22.23.3-alpine3.24 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# ---------- Etapa 2: imagen final que se ejecuta ----------
FROM node:22.23.3-alpine3.24
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000
COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# No correr como root dentro del contenedor.
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]