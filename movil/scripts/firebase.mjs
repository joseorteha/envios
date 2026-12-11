// Activa los avisos push de Android (Firebase Cloud Messaging) en la compilación.
//
// Lee la variable GOOGLE_SERVICES_JSON (el archivo google-services.json que da la consola de
// Firebase, tal cual o en base64) y:
//   1. lo escribe en android/app/google-services.json (con él, Gradle aplica el plugin de Google);
//   2. agrega "TomaYVaPush" al user agent de la app, para que la web sepa que esta compilación
//      sí trae Firebase. Sin ese archivo, registrar el teléfono cerraría la app.
//
// Sin la variable no hace nada: la app se compila igual, sin push.
// Uso: GOOGLE_SERVICES_JSON="$(cat google-services.json)" node scripts/firebase.mjs && npx cap sync android

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const valor = (process.env.GOOGLE_SERVICES_JSON ?? "").trim();

if (!valor) {
  console.log("Sin GOOGLE_SERVICES_JSON: la app se compila sin avisos push.");
  process.exit(0);
}

const texto = valor.startsWith("{") ? valor : Buffer.from(valor, "base64").toString("utf8");
const datos = JSON.parse(texto);
if (!datos.project_info?.project_id) throw new Error("GOOGLE_SERVICES_JSON no parece un google-services.json.");
writeFileSync(join(raiz, "android/app/google-services.json"), JSON.stringify(datos, null, 2));

const ruta = join(raiz, "capacitor.config.json");
const config = JSON.parse(readFileSync(ruta, "utf8"));
config.android = { ...config.android, appendUserAgent: "TomaYVaPush" };
writeFileSync(ruta, `${JSON.stringify(config, null, 2)}\n`);

console.log(`Avisos push activados (proyecto de Firebase: ${datos.project_info.project_id}).`);
