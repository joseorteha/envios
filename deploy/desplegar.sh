#!/bin/sh
# Despliega una versión del backend en el VPS. Lo llama GitHub Actions en cada cambio a main.
#
#   ./desplegar.sh <etiqueta>      # etiqueta = commit (SHA) de la imagen; por defecto "latest"
#
# Para regresar a una versión anterior basta con volver a correrlo con la etiqueta de ese commit.
set -eu
cd "$(dirname "$0")"

ETIQUETA="${1:-latest}"
export ETIQUETA
COMPOSE="docker compose -f docker-compose.prod.yml"

# 1. Respaldo de la base antes de cambiar nada (se conservan los últimos 10).
mkdir -p respaldos
if $COMPOSE ps --status running --services 2>/dev/null | grep -qx db; then
  archivo="respaldos/envios_$(date +%Y%m%d_%H%M%S).sql.gz"
  $COMPOSE exec -T db pg_dump -U envios envios | gzip > "$archivo"
  echo "Respaldo: $archivo"
  ls -1t respaldos/*.sql.gz | tail -n +11 | xargs -r rm --
fi

# 2. Descarga la imagen nueva y reinicia solo lo que cambió.
$COMPOSE pull backend
$COMPOSE up -d --remove-orphans

# 3. Espera a que el backend responda (aplica migraciones al arrancar).
i=0
until $COMPOSE exec -T backend python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/configuracion/')" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then
    echo "El backend no respondió a tiempo. Registros:" >&2
    $COMPOSE logs --tail 80 backend >&2
    exit 1
  fi
  sleep 3
done

echo "$ETIQUETA" > version-actual
docker image prune -f >/dev/null
echo "Versión $ETIQUETA desplegada."
