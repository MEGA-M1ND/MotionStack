FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core && apt-get clean
WORKDIR /app
COPY package*.json ./
RUN npm ci && mkdir /data && chown node:node /data
COPY . .
RUN npm run build
ENV SHARE_DB=/data/shares.sqlite
USER node
EXPOSE 5173
CMD ["npm","start"]
