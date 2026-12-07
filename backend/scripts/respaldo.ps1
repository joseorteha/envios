# RNF-12: respaldo de la base de datos (usuarios, pedidos, pagos, etc.).
# Genera backend/respaldos/envios_AAAAMMDD_HHMMSS.sql.gz con pg_dump dentro del contenedor.
# Uso:            .\scripts\respaldo.ps1
# Restaurar:      .\scripts\respaldo.ps1 -Restaurar .\respaldos\envios_20261204_120000.sql.gz
param([string]$Restaurar)

$contenedor = "envios-db"
$carpeta = Join-Path $PSScriptRoot "..\respaldos"
New-Item -ItemType Directory -Force $carpeta | Out-Null

if ($Restaurar) {
    $ruta = (Resolve-Path $Restaurar).Path
    Write-Output "Restaurando $ruta en la base 'envios' (se reemplazan las tablas existentes)..."
    docker cp $ruta "${contenedor}:/tmp/restaurar.sql.gz"
    docker exec $contenedor sh -c "gunzip -c /tmp/restaurar.sql.gz | psql -q -o /dev/null -U envios -d envios && rm /tmp/restaurar.sql.gz"
    if ($LASTEXITCODE -ne 0) { throw "La restauración falló." }
    Write-Output "Restauración terminada."
    return
}

$nombre = "envios_{0:yyyyMMdd_HHmmss}.sql.gz" -f (Get-Date)
docker exec $contenedor sh -c "pg_dump -U envios -d envios --clean --if-exists | gzip > /tmp/$nombre"
if ($LASTEXITCODE -ne 0) { throw "pg_dump falló. ¿Está corriendo el contenedor $contenedor?" }
docker cp "${contenedor}:/tmp/$nombre" (Join-Path $carpeta $nombre)
docker exec $contenedor rm "/tmp/$nombre"
$archivo = Get-Item (Join-Path $carpeta $nombre)
Write-Output ("Respaldo creado: {0} ({1:N0} KB)" -f $archivo.FullName, ($archivo.Length / 1KB))
