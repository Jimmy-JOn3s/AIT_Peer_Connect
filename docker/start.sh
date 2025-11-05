#!/bin/bash
set -euo pipefail

# If frontend_dist exists, copy into STATIC_ROOT so nginx can serve it
if [ -d /app/frontend_dist ]; then
  echo "Copying frontend build to ${STATIC_ROOT}..."
  mkdir -p "${STATIC_ROOT}"
  cp -r /app/frontend_dist/* "${STATIC_ROOT}/"
fi

# Run Django migrations (safe to attempt)
echo "Running migrations..."
python manage.py migrate --noinput || true

# Start Gunicorn in background
echo "Starting gunicorn..."
# collectstatic so Django-collected static (e.g., admin files) are available
echo "Collecting static files..."
python manage.py collectstatic --noinput || true

gunicorn AITPeerConnect.wsgi:application --bind 127.0.0.1:8000 --workers 3 --threads 4 --log-level info &

echo "Starting nginx..."
nginx -g 'daemon off;'
