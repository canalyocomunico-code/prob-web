# Web de PROB Medicina Física y Rehabilitación

Web estática generada con `build.mjs` (Node), publicada en Netlify y editable desde el panel Decap CMS en `/admin/`.

## Estructura
- `contenido/` — una ficha por página (cabecera YAML + cuerpo). Carpetas: `servicios`, `dolencias`, `consejos`, `paginas`.
- `datos/` — precios, tarjetas de servicio, vídeos y áreas de atención (compartidos por toda la web).
- `plantilla/layout.html` — cabecera, menú y pie.
- `static/` — CSS, JS, imágenes, tipografías, `_redirects`, `_headers`, `llms.txt`, `robots.txt` y el panel (`admin/`).
- `panel/config.src.yml` — configuración del panel (el build genera `dist/admin/config.yml`).
- `scripts/` — `servir.mjs` (previsualizar), `comparar.mjs` y `migrar.mjs` (migración inicial, no volver a ejecutar).

## Uso
- `npm install` una vez.
- `npm run build` → genera `dist/`.
- `node scripts/servir.mjs` → previsualiza en http://localhost:8080
- `npm run cms` (con el servidor anterior en marcha) → panel en local en http://localhost:8080/admin/

## Marcadores
`{{P:clave}}` «desde 90 €» · `{{PD:clave}}` «Desde 90 €» · `{{N:clave}}` «90» (claves de `datos/precios.yml`) ·
`{{YT:id}}` vídeo · `{{RELATED:a,b}}` · `{{CARDS:a,b}}` · `{{CTA:Título|Texto}}` · `{{AREAS}}` · `{{FAQ}}` · `{{REVIEWED}}` · `{{PRECIO}}`

## Revisión médica
Una ficha solo muestra «Revisado por la Dra. Pacheco» si tiene el campo `revisado: AAAA-MM-DD`.
