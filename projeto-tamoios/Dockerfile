# slim (glibc) em vez de alpine (musl): evita o bug do npm que falha em
# baixar os binários nativos do Rollup/esbuild em musl ao rodar `vite build`
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Base da API embutida no bundle. Vazio = produção na AWS (o ALB roteia os
# paths para o backend). A instalação local builda com "/api" e o nginx dela
# faz o proxy. Variável de ambiente ganha do .env.production no Vite.
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
