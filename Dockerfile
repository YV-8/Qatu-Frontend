# check=skip=SecretsUsedInArgOrEnv
FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_APP_ENV=production
ARG VITE_API_BASE_URL=http://localhost:5217/api/v1
ARG VITE_SUPABASE_URL=https://your-project.supabase.co
ARG VITE_SUPABASE_ANON_KEY=your-public-anon-key
ARG VITE_SUPABASE_STORAGE_BUCKET=qatu-images
ARG VITE_GOOGLE_CLIENT_ID=""
ARG VITE_ENABLE_DEBUG_LOGS=false
ENV VITE_APP_ENV=$VITE_APP_ENV \
    VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_SUPABASE_STORAGE_BUCKET=$VITE_SUPABASE_STORAGE_BUCKET \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_ENABLE_DEBUG_LOGS=$VITE_ENABLE_DEBUG_LOGS

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime Stage
FROM nginx:alpine AS runtime
RUN printf 'server {\n\
    listen 80;\n\
    server_name _;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
    location / {\n\
    try_files $uri $uri/ /index.html;\n\
    }\n\
    }\n' > /etc/nginx/conf.d/default.conf

RUN rm -rf /usr/share/nginx/html/*
COPY --from=build /app/dist /usr/share/nginx/html

# EHTTP
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
