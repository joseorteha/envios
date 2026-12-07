#!/bin/sh
# Arranque del backend en Docker: migraciones, administrador inicial y servidor.
set -e

python manage.py migrate --noinput
python manage.py crear_admin

exec gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers "${GUNICORN_WORKERS:-3}" \
  --access-logfile - \
  --forwarded-allow-ips "*"
