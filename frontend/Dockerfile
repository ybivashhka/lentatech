FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build \
    && js_file="$(find dist/assets -maxdepth 1 -type f -name 'index-*.js' | head -n 1)" \
    && css_file="$(find dist/assets -maxdepth 1 -type f -name 'index-*.css' | head -n 1)" \
    && cp "${js_file}" dist/assets/app.js \
    && cp "${css_file}" dist/assets/app.css

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
