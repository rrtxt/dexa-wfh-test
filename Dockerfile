FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
ARG APP
COPY . .
RUN npx nest build ${APP}

FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine
ARG APP
ENV NODE_ENV=production
WORKDIR /app

# package.json carries "type": "module", which the ESM bundle needs.
COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist/apps/${APP} ./dist
# Writable upload dir for the gateway's photo storage (mounted as a volume).
RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
CMD ["node", "dist/main.js"]
