# MarketForge dashboard image (M11, M11c). Stage 1 builds the static site with Vite from
# dashboard/ alone (since M11c no page reads the results files). Stage 2 is nginx: it
# serves the site and proxies /api and /ws to the gateway
# (deploy/nginx.conf), overwriting X-Forwarded-For with the address it saw.
FROM node:22-alpine AS build
WORKDIR /src/dashboard
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY dashboard ./
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dashboard/dist /usr/share/nginx/html
EXPOSE 80
