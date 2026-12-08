# App móvil de Toma y Va

App para **Android** e **iPhone** hecha con [Capacitor](https://capacitorjs.com). La app abre la versión
web publicada (`https://zongolica-envios.vercel.app`), así que cualquier cambio de pantallas que llega a
`main` aparece en la app sin volver a instalarla. Lo que agrega la app sobre la web:

| Función | Web | App |
|---|---|---|
| Ubicación del repartidor con el teléfono bloqueado o con otra app abierta | ✗ | ✓ (aviso fijo "Entrega en curso" en Android) |
| Envío de la ubicación aunque Android frene la vista web en segundo plano | ✗ | ✓ (conexión nativa) |
| Ícono, pantalla de inicio y pantalla "Sin conexión" propios | PWA | ✓ |
| Entrar con Google | ✓ | Por ahora no: Google bloquea su inicio de sesión dentro de vistas web; se entra con correo |

El código que solo funciona dentro de la app está en `frontend/src/lib/nativo.ts`
(`useEsApp()`, `UbicacionFondo`, `enviarNativo()`).

## Descargar la app de Android

Cada push a `main` que cambie `movil/` compila el APK firmado y lo publica en la versión
[`app-android`](https://github.com/joseorteha/envios/releases/tag/app-android):

```
https://github.com/joseorteha/envios/releases/download/app-android/toma-y-va.apk
```

Ábrelo desde el teléfono, permite "instalar apps de esta fuente" y listo. Las actualizaciones se
instalan encima porque siempre se firman con la misma llave.

## Compilar en tu computadora

Requisitos: Node 24, Android Studio (trae Java 21 y el SDK de Android).

```powershell
cd movil
npm install
npx cap sync
npx cap open android   # abre Android Studio; ▶ para instalar en un teléfono o emulador
```

Para el APK firmado de publicación (la llave está en `C:\Users\<tú>\.toma-y-va\`, nunca en el repo):

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:TYV_LLAVE = "$HOME\.toma-y-va\toma-y-va.jks"
$env:TYV_LLAVE_ALIAS = "toma-y-va"
$env:TYV_LLAVE_CLAVE = "<la de llave.txt>"
cd android; .\gradlew assembleRelease
```

> **No pierdas la llave** (`toma-y-va.jks` y `llave.txt`). Sin ella no se pueden publicar
> actualizaciones de la app en Play Store. También está guardada en los secretos de GitHub
> (`TYV_LLAVE_BASE64`, `TYV_LLAVE_CLAVE`, `TYV_LLAVE_ALIAS`).

## iPhone

El proyecto de iPhone está en `ios/` y GitHub Actions comprueba que compile en el simulador (en una
Mac de GitHub, gratis por ser repositorio público). Para instalarla en iPhones de verdad hace falta:

1. Una cuenta de [Apple Developer](https://developer.apple.com/programs/) (99 USD al año).
2. Con ella se agregan al repositorio el certificado y el perfil de distribución, y el flujo sube la
   app a **TestFlight**, desde donde se instala en cualquier iPhone invitado.

Mientras tanto, en iPhone se puede usar la web instalada en la pantalla de inicio (Compartir →
"Agregar a inicio"), con la limitación de que la ubicación se detiene al bloquear el teléfono.

## Íconos y pantalla de inicio

Salen de `recursos/` (isotipo sobre crema; la pantalla de inicio oscura usa el isotipo en negativo).
Para regenerarlos:

```powershell
npx capacitor-assets generate --assetPath recursos --android --ios --iconBackgroundColor "#fbf7f1" --splashBackgroundColor "#fbf7f1" --splashBackgroundColorDark "#211735"
```
