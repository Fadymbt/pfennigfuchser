# Development toolbox: Node.js and pnpm, so neither is needed on the host.
FROM node:26-trixie-slim

RUN npm install --global pnpm@12.31.0

USER node
WORKDIR /app
