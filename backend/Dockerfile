# Backend: Django + DRF servido con gunicorn. Los estáticos (admin, Swagger) los sirve WhiteNoise.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Estáticos compilados en la imagen (los valores de entorno aquí solo sirven para este paso).
RUN SECRET_KEY=solo-para-compilar DATABASE_URL=sqlite:////tmp/compilar.sqlite3 \
    python manage.py collectstatic --noinput \
 && sed -i 's/\r$//' docker-entrypoint.sh \
 && useradd --create-home --uid 1000 app \
 && chown -R app:app /app

USER app
EXPOSE 8000
CMD ["sh", "/app/docker-entrypoint.sh"]
