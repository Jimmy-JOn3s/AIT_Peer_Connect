# Multi-stage Dockerfile
# Stage 1: build Angular frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /frontend
COPY aitpeerconnect-frontend/package*.json ./
COPY aitpeerconnect-frontend/ .
RUN npm install --legacy-peer-deps --silent
RUN npm run build

# Stage 2: final image with Python + nginx serving both frontend and backend
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    STATIC_ROOT=/app/staticfiles \
    DJANGO_SETTINGS_MODULE=AITPeerConnect.settings

WORKDIR /app

# Install system dependencies including nginx
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential gcc libpq-dev nginx ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# Copy project files
COPY . /app

# Install Python dependencies (uses pyproject.toml to install deps)
RUN pip install --upgrade pip setuptools wheel \
    && pip install .

# Copy frontend build from frontend-builder stage
COPY --from=frontend-builder /frontend/dist/aitpeerconnect-frontend /app/frontend_dist

# Ensure STATIC_ROOT exists and collect static files from Django apps
ENV PATH="/root/.local/bin:$PATH"
RUN mkdir -p ${STATIC_ROOT} \
    && python manage.py collectstatic --noinput || true

# nginx configuration and start script
COPY docker/nginx.conf /etc/nginx/sites-enabled/default
COPY docker/start.sh /start.sh
RUN chmod +x /start.sh

EXPOSE 80

CMD ["/start.sh"]
