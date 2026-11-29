---
estado: vigente
actualizado: 2026-11-29
descripcion: Cada fuente y dependencia de terceros de SAMSAN, su licencia y la obligación que impone. tools/build.py toma las tablas de este archivo para la sección de licencias de legal.html.
---

# Licencias de terceros — SAMSAN

El código, los textos y el arte dibujado por código de SAMSAN son propios: © 2026 Rafael De Avila Fadul. Todos los derechos reservados.

Este archivo lista lo que viene de terceros. `tools/build.py` publica en `legal.html` cada tabla de este archivo (una sección por encabezado `##`), así que una dependencia nueva se declara aquí en el mismo commit que la trae. Solo se admiten tablas de cuatro columnas en el orden de abajo.

## Incluido en el sitio publicado

| Componente | Dónde se usa | Licencia | Obligación |
|---|---|---|---|
| Press Start 2P, de The Press Start 2P Project Authors (CodeMan38). Subconjunto latino en WOFF2 de Google Fonts, distribuido sin cambios por Fontsource 5.3.0 | Títulos, botones y rótulos. Archivo `assets/fonts/press-start-2p-latin-400.woff2`, incrustado en cada página | SIL Open Font License 1.1 | Conservar el aviso de copyright y la licencia (`assets/fonts/OFL-press-start-2p.txt`) y citarlos en `legal.html`. No vender la fuente por sí sola. "Press Start 2P" es nombre reservado: una versión modificada de la fuente no puede llamarse así |
| Nunito, de The Nunito Project Authors. Pesos 400, 700, 800 y 900, subconjunto latino en WOFF2 de Google Fonts, distribuido sin cambios por Fontsource 5.3.0 | Texto de lectura. Archivos `assets/fonts/nunito-latin-*.woff2`, incrustados en cada página | SIL Open Font License 1.1 | Conservar el aviso de copyright y la licencia (`assets/fonts/OFL-nunito.txt`) y citarlos en `legal.html`. No vender la fuente por sí sola |

| Twemoji, de Twitter, Inc. y otros colaboradores (mantenido en github.com/jdecked/twemoji), versión 15 en SVG tomada del paquete npm @twemoji/svg 15.0.0. Se incrustan solo los íconos que usa cada guía | Dibujos de las palabras de «La aldea de Pip» (Y2 English v3), de «Learn with Pip» (Y2 English para aprender) y de «Social Studies with Pip» (Y2 Social Studies). Archivo `guias/comun/iconos.js`, generado por `tools/gen/iconos_twemoji.py` e incrustado en la página | Creative Commons Atribución 4.0 Internacional (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/ | Dar crédito a Twitter, Inc. y otros colaboradores, enlazar la licencia e indicar si hubo cambios. Se quita la etiqueta `<svg>` exterior para incrustarlos y hay cinco cambios declarados en la cabecera de `guias/comun/iconos.js`: el colegio (1f3eb) sin el reloj de la torre, el bebé (1f476) con cejas y lágrimas agregadas y la boca sonriente con diente cambiada por una boca triste el helado (1f366) con chorreones agregados, la iguana (lagarto 1f98e) con una cresta verde claro agregada y el vaso de jugo (1f964) con el líquido pintado de naranja. Mantener el crédito en `legal.html` y en la cabecera de `guias/comun/iconos.js`. Los dibujos de tadpole, froglet, frogspawn, chrysalis, egg on a leaf, egg in a nest, hummingbird, bumblebee, el hospital, el puesto de mercado, los relojes de las 6 y de las 7, el mapa de Colombia con sus regiones naturales (contorno de Natural Earth y límites entre regiones trazados de forma aproximada), las canicas, el trompo, el gorro de lana y el cielo nublado son propios de SAMSAN |
| Natural Earth, «Admin 0 – Countries» a escala 1:50m, versión 5.1.2 (naturalearthdata.com) | Contorno de Colombia del mapa de regiones naturales de «Social Studies with Pip» (Y2 Social Studies), simplificado y guardado en `tools/gen/mapa_colombia.json` por `tools/gen/mapa_colombia.py`; se dibuja por código dentro de `guias/comun/iconos.js` | Dominio público | Ninguna; se da crédito por cortesía |
| Arte generado con PixelLab (mascota, casco de minero, cofre, carretilla y demás PNG de `assets/img/` y `temas/*/img/`), procesado por `tools/arte/` | Personajes y props del mundo, incrustados en cada página | Propiedad del autor según los términos de PixelLab (actualizados el 23 nov 2025): uso comercial y no comercial sin permiso ni atribución | No usar las imágenes para entrenar modelos de IA. El autor responde de que el contenido no infrinja derechos de terceros: en los prompts nunca se nombra un juego, personaje ni marca existente |

## Solo en desarrollo, no se publica

| Componente | Dónde se usa | Licencia | Obligación |
|---|---|---|---|
| jsdom 24 | Pruebas del harness (`tools/harness.js`, `tools/verify_*.js`), instalado con `npm install` | MIT | Ninguna mientras no se redistribuya; si se redistribuye, conservar su aviso de copyright y licencia |
| Dependencias de jsdom (62 paquetes) | Instaladas con jsdom en `node_modules/`, que no se versiona | MIT (55), BSD-2-Clause (2), ISC (2), BSD-3-Clause (1), Apache-2.0 (1), MIT-0 (1) | Ninguna mientras no se redistribuyan. Revisar esta fila si cambia la versión de jsdom |
| Pillow | Pipeline de arte (`tools/arte/`), instalado desde `requirements.txt` | MIT-CMU (HPND) | Ninguna mientras no se redistribuya; si se redistribuye, conservar su aviso |
| Playwright para Python y el Chromium que descarga | Prueba de grises y contraste (`tools/arte/prueba_grises.py`), en local y en Actions | Apache-2.0 (Playwright); Chromium bajo BSD-3-Clause y otras | Ninguna: se ejecutan, no se distribuyen |
| GitHub Actions: `actions/checkout`, `actions/setup-python`, `actions/setup-node`, `actions/upload-pages-artifact`, `actions/deploy-pages` | Verificación y publicación en `.github/workflows/verificar-y-publicar.yml` | MIT | Ninguna: se ejecutan, no se distribuyen |
| Python 3 y Node.js | Generadores, build y pruebas | PSF License 2.0 y MIT | Ninguna: se ejecutan, no se distribuyen |
