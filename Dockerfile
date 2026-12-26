FROM node:26-slim AS base
RUN npm install --global pnpm@12.18.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches patches
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
COPY packages/contracts/package.json packages/contracts/

FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter api...
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @ie307/contracts build && pnpm --filter api build

FROM base AS dependencies
RUN pnpm install --frozen-lockfile --ignore-scripts --prod --filter api... --config.public-hoist-pattern=zod \
  && cd node_modules/.pnpm \
  && rm -rf expo* @expo* react-native* @react-native* hermes* metro* @babel* \
  && rm -rf onnxruntime-node@*/node_modules/onnxruntime-node/bin/napi-v*/win32 \
    onnxruntime-node@*/node_modules/onnxruntime-node/bin/napi-v*/darwin

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /repo/apps/api
COPY --from=dependencies /repo /repo
COPY --from=build /repo/packages/contracts/dist /repo/packages/contracts/dist
COPY --from=build /repo/apps/api/dist dist
COPY apps/api/drizzle drizzle
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
