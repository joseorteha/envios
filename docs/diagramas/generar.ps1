# Genera los PNG de los diagramas UML a partir de fuentes/*.puml con PlantUML.
# La primera vez descarga PlantUML (MIT) de Maven Central y verifica su SHA-1.
# Requiere Java 11 o superior.  Uso:  .\generar.ps1
$ErrorActionPreference = "Stop"
$version = "1.2026.10"
$jar = Join-Path $PSScriptRoot ".herramientas\plantuml.jar"

if (-not (Test-Path $jar)) {
    New-Item -ItemType Directory -Force (Split-Path $jar) | Out-Null
    $url = "https://repo1.maven.org/maven2/net/sourceforge/plantuml/plantuml-mit/$version/plantuml-mit-$version.jar"
    Invoke-WebRequest $url -OutFile $jar
    $esperado = (Invoke-WebRequest "$url.sha1").Content.Trim()
    $real = (Get-FileHash $jar -Algorithm SHA1).Hash.ToLower()
    if ($real -ne $esperado) { Remove-Item $jar; throw "El SHA-1 de PlantUML no coincide." }
}

Push-Location (Join-Path $PSScriptRoot "fuentes")
try {
    java -jar $jar -tpng -o ..\png (Get-ChildItem *.puml | Where-Object Name -notlike "_*").Name
    if ($LASTEXITCODE -ne 0) { throw "PlantUML reportó un error." }
    Write-Output "Diagramas generados en docs\diagramas\png"
}
finally { Pop-Location }
