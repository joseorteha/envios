# Toma y Va

Propuesta de identidad y componentes para los envíos de la cabecera de Zongolica.

## Contenido

- `index.html` · guía, laboratorio de componentes y 11 bocetos navegables.
- `recursos/identidad-toma-y-va.json` · cinco nombres, 27 fuentes, componentes, contraste y descripción de los assets.
- `recursos/marca/` · firmas verticales y horizontales, logotipo e isotipo, en SVG y PNG. Incluye sello, ilustración e iconos en 16, 32, 180 y 512 px.
- `recursos/fotos/` · fotografía generada y optimizada en WebP.
- `originales/` · los tres PNG de origen generados para la propuesta.
- `recursos/contrastes.csv` y `recursos/justificacion-proyecto.md` · tabla y texto escolar.

## Tailwind

En Tailwind 4, integra `recursos/tailwind-v4.css` en el CSS global. Si ese CSS ya importa Tailwind, agrega solo el bloque `@theme`. En Tailwind 3, incorpora el bloque `theme.extend` de `recursos/tailwind.config.cjs` a tu configuración e importa `recursos/tokens.css`. El kit incluye Bricolage Grotesque en WOFF2 para servirla localmente, con las licencias de la tipografía y de Lucide.

Los bocetos se ejecutan en el navegador con datos de muestra. El laboratorio permite probar los estados de un recibo, el historial y la firma animada.
