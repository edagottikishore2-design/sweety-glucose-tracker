FROM node:24-alpine AS build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
COPY shared/ /app/shared/
RUN npm run build

FROM node:24-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY shared/ /app/shared/
COPY --from=build /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 3000
CMD ["npm", "start"]
