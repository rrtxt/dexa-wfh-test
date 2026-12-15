FROM node:22-alpine AS build
WORKDIR /web
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY attendance/package.json attendance/
COPY monitoring/package.json monitoring/
RUN npm ci

ARG APP
ARG VITE_API_URL=/api
ARG VITE_APP_TIMEZONE=Asia/Jakarta
ENV VITE_API_URL=${VITE_API_URL} VITE_APP_TIMEZONE=${VITE_APP_TIMEZONE}
COPY tsconfig.base.json ./
COPY shared shared
COPY ${APP} ${APP}
RUN npm run build -w ${APP}

FROM nginx:1.29-alpine
ARG APP
ENV API_UPSTREAM=api-gateway:3000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /web/${APP}/dist /usr/share/nginx/html
