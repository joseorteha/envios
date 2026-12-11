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

El proyecto de iPhone está en `ios/`. GitHub Actions lo compila en una Mac de GitHub (gratis por ser
repositorio público) y publica un **IPA sin firmar** en la versión
[`app-ios`](https://github.com/joseorteha/envios/releases/tag/app-ios):

https://github.com/joseorteha/envios/releases/download/app-ios/toma-y-va.ipa

Dentro de la app de iPhone la interfaz sigue a iOS 26 (Liquid Glass): barra de pestañas flotante de
vidrio, botones de vidrio arriba, título grande que pasa a la barra al desplazar, listas agrupadas
como Ajustes y la animación de "empujar" al abrir una pantalla. El gesto de deslizar desde el borde
izquierdo para regresar es el nativo de iOS (`VistaTomaYVa` en `ios/App/App/CapacitorView.swift`).
Los estilos están en `frontend/src/app/globals.css` (busca `data-app][data-plataforma="ios"`).

### Instalarla sin App Store (Apple ID gratuito)

Apple no deja instalar un IPA sin firmar, así que se firma al instalarlo con la cuenta de Apple de
quien lo instala, usando [Sideloadly](https://sideloadly.io) desde Windows o Mac:

1. En Windows instala **iTunes** e **iCloud** desde el sitio de Apple (no los de Microsoft Store),
   luego Sideloadly.
2. Conecta el iPhone por cable y toca **Confiar** en el teléfono.
3. En Sideloadly arrastra `toma-y-va.ipa`, escribe tu Apple ID y pulsa **Start**. Sideloadly pide la
   contraseña y el código de verificación de Apple.
4. En el iPhone: Ajustes → Privacidad y seguridad → **Modo de desarrollador** → activar (se reinicia).
5. Ajustes → General → **VPN y gestión de dispositivos** → tu Apple ID → **Confiar**.

Límites de la cuenta gratuita: la firma dura **7 días** (después la app no abre y hay que volver a
instalarla con Sideloadly; los datos se conservan) y caben 3 apps así por iPhone. Con una cuenta de
[Apple Developer](https://developer.apple.com/programs/) (99 USD al año) la firma dura un año y se
puede distribuir por TestFlight.

## Entrar con Google en la app

Google no deja usar su botón web dentro de una app, así que la app usa la ventana de cuentas
nativa del sistema (`@capgo/capacitor-social-login`). En Google Cloud Console, en el mismo proyecto
del ID de cliente web (`GOOGLE_CLIENT_ID`), se crean dos credenciales **ID de cliente de OAuth**:

| Tipo | Datos | Variable del servidor |
| --- | --- | --- |
| Android | Paquete `mx.tomayva.app` y la huella **SHA-1** de la llave de firma (`keytool -list -v -keystore toma-y-va.jks`) | `GOOGLE_ANDROID_CLIENT_ID` |
| iOS | ID del paquete `mx.tomayva.app` | `GOOGLE_IOS_CLIENT_ID` |

Las dos van en el `.env` del servidor. El botón aparece en cada app solo cuando su variable tiene
valor. En iPhone, además, el ID de cliente invertido (`com.googleusercontent.apps.…`) va como
esquema de URL en `ios/App/App/Info.plist` (`CFBundleURLTypes`), porque Google regresa a la app por ahí.

## Avisos push en Android (Firebase)

Sin Firebase la app ya avisa en la barra del teléfono mientras el sistema la mantiene viva. Con
Firebase los avisos llegan también con la app cerrada. Todo está programado; falta crear el
proyecto de Firebase (gratis) y poner dos llaves:

1. Entra a [console.firebase.google.com](https://console.firebase.google.com) y crea un proyecto
   (Analytics no hace falta).
2. **App:** agrega una app de Android con el paquete `mx.tomayva.app` y descarga
   `google-services.json`. En GitHub, *Settings → Secrets and variables → Actions*, crea el secreto
   `GOOGLE_SERVICES_JSON` y pega el contenido del archivo.
3. **Servidor:** en Firebase, *Configuración del proyecto → Cuentas de servicio → Generar nueva clave
   privada*. En el VPS, agrega a `/opt/envios/.env` la línea
   `FCM_CREDENCIALES=` seguida del archivo en base64 (`base64 -w0 llave.json`) y reinicia el backend.
4. Compila la app de nuevo (*Actions → App móvil → Run workflow*) e instala el APK nuevo.

`scripts/firebase.mjs` escribe `google-services.json` solo durante la compilación y marca la app
para que la web sepa que trae Firebase; sin el secreto la app se compila igual, sin push. Si el
servidor aún no tiene `FCM_CREDENCIALES`, la app sigue con sus avisos de siempre. En iPhone no hay
push: la firma gratuita de Apple no lo permite.

## Pruebas automáticas (QA)

**Web en iPhone, Android y computadora: [Playwright](https://playwright.dev).** Las pruebas están
en `frontend/e2e/` y GitHub las corre en cada cambio (trabajo "E2E · Playwright"). El reporte, con
capturas de cada plataforma, queda como artefacto `reporte-e2e`. En tu computadora, con el
backend y el frontend levantados:

```powershell
cd frontend
npx playwright test
```

**Apps instaladas: [Maestro](https://maestro.dev).** Los flujos están en `maestro/`. Tocan la app
como una persona: bienvenida, iniciar sesión, pestañas y el botón "atrás". Después de cada
compilación del APK en `main`, GitHub los corre en un emulador de Android; el resultado y las
capturas quedan en el artefacto `maestro-android`. Para correrlos en tu teléfono conectado por
cable, instala Maestro y ejecuta:

```powershell
maestro test movil/maestro
```

El flujo con sesión necesita una cuenta de repartidor de prueba:
`maestro test -e EMAIL=... -e CLAVE=... --include-tags con-sesion movil/maestro`.

## Íconos y pantalla de inicio

Salen de `recursos/` (isotipo sobre crema; la pantalla de inicio oscura usa el isotipo en negativo).
Para regenerarlos:

```powershell
npx capacitor-assets generate --assetPath recursos --android --ios --iconBackgroundColor "#fbf7f1" --splashBackgroundColor "#fbf7f1" --splashBackgroundColorDark "#211735"
```
