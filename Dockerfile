FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.mjs incidents.mjs ./
COPY --chown=node:node public ./public
USER node
ENV PORT=10000
EXPOSE 10000
CMD ["node","server.mjs"]
