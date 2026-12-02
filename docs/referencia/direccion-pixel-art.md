---
estado: reemplazado
actualizado: 2026-10-28
descripcion: Heredado. Dirección gráfica anterior de SAMSAN (pixel art moderno), reemplazada por docs/direccion-grafica.md (papel). Capas de render, luz, movimiento, paletas, pipeline, reglas de legibilidad y lista de generaciones de PixelLab con sus prompts.
---

# Dirección gráfica heredada (pixel art) — SAMSAN

**Reemplazada por `docs/direccion-grafica.md`.** Solo vale para lo que sigue publicado con el mundo anterior: la portada y «Year 2 Maths games».

## 1. La idea

Pixel art moderno, no retro. Un explorador pequeño y cabezón construye su base y sale por portales a un mundo de biomas, uno por materia. Cada tema del colegio es una zona nueva dentro de su bioma; cada bioma aporta un compañero que se muda a la base (Caverna: un topo minero). Lo moderno no sale de quitar los pixeles sino de seis cosas: más resolución, color con cambio de tono, luz dinámica, movimiento fluido, partículas y profundidad. No se copia ningún personaje, tile ni pantalla de ningún juego existente, y el nombre de ningún juego aparece en los prompts de generación.

**Referencia aprobada.** `docs/referencia/muestra-estilo.html`, aprobada por Rafael el 27 de septiembre de 2026. Es el piso de calidad: la versión con arte definitivo debe igualarla o superarla. Su código de luz, partículas, parallax, cámara y regla de profundidad es el punto de partida de la etapa 1.

## 2. Tres reglas que ganan sobre la estética

1. **Legibilidad primero.** Todo panel con texto, pregunta o respuesta tiene fondo claro y texto oscuro con contraste AA o mejor, en todos los biomas. La oscuridad y la luz de antorcha son del paisaje, nunca del panel.
2. **Los instrumentos pedagógicos se dibujan con código.** Regla de profundidad del montacargas, recta numérica, balanza con pesas, modelo de barra, cajón de diez, taller de ecuaciones (en `assets/mundo/instrumentos.js` y en el escenario de cada bioma). Deben ser exactos al píxel y cambiar con los datos; un generador de imágenes no garantiza que la marca del −7 esté donde va.
3. **Ningún significado depende solo del color.** Acierto y error se distinguen también por forma, ícono y movimiento.

## 3. Especificación técnica

| Elemento | Valor |
|---|---|
| Lienzo lógico | 640 × 360 px, escalado con vecino más cercano (`image-rendering: pixelated`). ×2 es 1280 × 720 y ×3 es 1920 × 1080 |
| Tile | 32 × 32 px |
| Mascota | 62 px de alto en el mundo (generada en 64 × 64 por PixelLab; reducirla empasta el pixel art), cabeza grande. Sombreros a escala 3/4 por `tools/arte/procesar.py --escala 3/4` |
| Contorno | 1 px `#1E1426` alrededor de personajes y props; en el terreno, borde superior claro y bordes laterales e inferior oscuros, aplicados por código |
| Luz | por código, nunca pedida al generador (ver sección 6) |
| Tipografía | Nunito en alta resolución para todo texto, local, licencia OFL. Sin fuentes pixeladas en textos que el niño debe leer |
| Cuadros por segundo | 60, con cámara en subpíxel |
| Tamaño mínimo tocable | 64 × 64 px en pantalla |
| Movimiento reducido | con `prefers-reduced-motion`, sin parallax, sin rebotes ni cámara suave; partículas apagadas |

## 4. Paletas

Rampas con cambio de tono: las sombras tiran a morado o azul y las luces a amarillo, en vez de solo oscurecer. Nada de negro puro. Estas son las de la muestra aprobada; cada bioma nuevo agrega las suyas aquí.

| Rampa | Tonos, de oscuro a claro |
|---|---|
| Roca de Caverna (primer plano) | `#2A1024` `#5B1F2A` `#9A3B2C` `#D0652F` `#F0A04B` `#FFD27A` |
| Pared de fondo, pizarra | `#0E0F20` `#1A1C36` `#262B4C` `#34406A` `#4E5F92` |
| Oro | `#7A4A10` `#C98A1C` `#FFD34D` `#FFF3B0` |
| Cristal cian | `#1D4E6B` `#2F9BB8` `#7FE3F0` `#E8FEFF` |
| Cristal magenta | `#4A1B52` `#9C3FA8` `#F08BEA` `#FFE3FB` |
| Pasto | `#1F3D2A` `#2F6B3A` `#58A64A` `#A6E06A` |
| Madera | `#3B2215` `#6B3D22` `#A0643A` `#D19A5E` |
| Cuerda | `#5A3E24` `#A8814F` `#D8B680` |
| Llama | `#C2410C` `#F59E0B` `#FCD34D` `#FFF7D6` |
| Interfaz, papel | `#2A211A` `#5C4A3B` `#B9A58A` `#EADCC0` `#F7EFDD` |
| Contorno | `#1E1426` |

Tonos de piel del avatar, por intercambio de paleta en código: los 12 tonos que ya existen (`assets/ui.js`, `armoury.skins`), cada uno convertido en una rampa de piel, con sus rasgos de ojo y boca medidos. Ninguno se bloquea nunca.

**Regla de dos planos.** El terreno que se pisa es cálido y saturado; la pared del fondo es el mismo tipo de patrón, oscuro y frío. El niño siempre distingue dónde se puede estar.

**Prueba de grises.** En cada bioma, una captura en escala de grises debe distinguir fondo, suelo, objetos interactivos y panel. Si dos capas se confunden, se ajusta la luminancia de la rampa, no el color.

## 5. Qué hace el código y qué hace PixelLab

| Pieza | Quién la hace | Por qué |
|---|---|---|
| Instrumentos pedagógicos | Código, en alta resolución sobre la escena | Exactitud y datos variables |
| Tiles de suelo, pared y bordes redondeados | Código a partir de una textura gris de 64 × 64 | Un generador no hace coincidir bordes al píxel |
| Contorno, borde de luz y cuantización a la paleta | Código, sobre todo lo generado | Unidad de estilo entre generaciones distintas |
| Luz, resplandor, tono de color, viñeta | Código | Es lo que más moderniza y no gasta generaciones |
| Partículas, cámara, parallax, estirar y aplastar, parpadeo, rebote | Código | Movimiento fluido sin cuadros de animación |
| Kit de interfaz (paneles, botones, sello, contador de gemas, perfiles) | Código (CSS y SVG) | Debe escalar y ser accesible |
| Mascota, sombreros, props decorativos, texturas base | PixelLab, siempre en poses quietas | Es lo que el código no dibuja bien. Las herramientas de animación de PixelLab exigen plan pago; el movimiento se hace por código |

## 6. Capas de render

El mundo se dibuja en Canvas; los paneles, textos y botones siguen en HTML encima. Sin librerías externas.

1. **Escena en resolución de pixel** (640 × 362, cámara entera): caverna lejana (parallax 0,45 y 0,7, con brillos), cielo con nubes (0,15), montañas (0,35) y colinas (0,62), pared del fondo con huecos, cuerda y props, terreno, llamas y faroles animados, mascota, primer plano oscuro en los bordes (1,25).
2. **Escalado** a la pantalla con vecino más cercano y desplazamiento de la fracción de cámara, para que el movimiento sea suave.
3. **Mapa de luz** a media resolución, suavizado: luz ambiente oscura en la caverna, luz de día en la superficie y en la boca del pozo, fuentes radiales (antorchas con titileo, cristales que laten, faroles, lámpara del casco, brillos del oro). Se multiplica sobre la escena.
4. **Resplandor** aditivo en cada fuente, rayos de luz desde la boca del pozo y halo del sol.
5. **Partículas** en subpíxel: polvo en la luz, chispas de antorchas, esporas en la caverna profunda, destellos al acertar, polvo al frenar.
6. **Tono de color** (luz suave: cálido arriba, frío abajo) y viñeta.
7. **Instrumentos y guías** nítidos encima de todo: regla de profundidad, bandera de inicio, bandera de estimación, anillo de destino, contorno punteado y corchete del error, tarjeta "?" y franja en sombra del pictórico, gema que vuela al contador. Bajo tierra, una sombra suave en la pared detrás del explorador lo despega del cono de luz del pozo (prueba de grises).

**Rendimiento.** Objetivo de 60 cuadros por segundo con resolución de pantalla limitada a ×2. Si durante dos segundos un cuadro tarda más de 20 ms, el juego apaga primero el resplandor y después las partículas, sin avisar al niño.

## 7. Pipeline de arte

Todo PNG generado pasa por `tools/arte/` antes de entrar al juego. Nadie mete un PNG crudo.

0. **Origen.** El original vive en la biblioteca privada R001-P003 (`../R001-P003-biblioteca-arte`), con su exportación de PixelLab y su ficha en `catalogo.json`. `procesar.py` y `tiles.py` leen desde ahí (o desde `--biblioteca` o la variable `SAMSAN_BIBLIOTECA`), rechazan un PNG sin entrada en el catálogo y anotan cada destino en `usado_en`. Actions no ve la biblioteca: el procesado se hace en el equipo de Rafael y SAMSAN solo versiona la copia procesada.

1. `procesar.py` — quita fondo, recorta, cuantiza a la paleta del bioma, aplica contorno y bisel, y guarda en `assets/img/` (compartido) o `temas/<materia>/img/` (del bioma).
2. `tiles.py` — convierte una textura gris de 64 × 64 en tiles de 32 × 32 con variantes, les aplica la rampa del bioma, redondea las esquinas expuestas y agrega el borde de luz arriba y el oscuro en los otros lados.
3. `prueba_grises.py` — toma capturas de cada bioma con Playwright, las pasa a grises y comprueba contraste AA de los paneles. Actions lo corre.
4. `build.py` inlina las imágenes como data URI. Presupuesto: cada `.html` bajo 1,5 MB.

`docs/licencias.md` registra cada fuente, generación y dependencia con su licencia y su obligación (RC-09).

## 8. Generaciones de PixelLab

Plan de prueba, 40 generaciones. Se planean 30 (las 24 originales, 3 compañeros por la temática de constructor y 3 piezas de base) y quedan 10 de reserva para reintentos. El costo en generaciones cambia según el tamaño: después de la primera (la mascota), revisar cuánto bajó el contador y ajustar esta lista antes de seguir. Se generan a mano en la web de PixelLab, nunca por API, y nunca se sube una foto de una persona. Cada generación se descarga apenas sale como exportación completa (zip con `metadata.json`) y se importa a la biblioteca R001-P003 con `herramientas/importar.py`; nada crudo se guarda en SAMSAN. Antes de generar, la lista de arte de la ficha del tema (skill `nuevo-tema`, paso 7) busca en el catálogo qué se puede reutilizar.

**Prompt base**, se agrega a todos y se copia literal en cada fila nueva de la lista de arte: `modern hi-bit pixel art, side view, clean readable silhouette, 1px dark outline, hue-shifted palette with purple shadows and warm highlights, flat even lighting, transparent background, no text`.

La primera generación (la mascota base, hoy `pl-003` vista south) es la referencia de estilo; en las demás se usa como imagen de referencia si la herramienta lo permite.

En la tabla, **Archivo** es el nombre de la copia procesada en SAMSAN (el `--nombre` de `procesar.py`) y **Pieza** es el id del original en `catalogo.json` de la biblioteca.

El 28 oct 2026 los originales pasaron de `arte/crudo/` (archivado fuera del repo) a la biblioteca R001-P003, verificados por MD5. Estado al 27 sep 2026: hechos la mascota (Character Creator v3, 8 direcciones: se usan frente, espalda y perfil) y 16 objetos en un solo lote de Create Object (20 generaciones, estilo parejo). PixelLab no cambia la pose de un personaje sin sus herramientas de animación pagas: las filas 2 y 3 (feliz, piensa) se descartan y esas poses se hacen por código. El ladrillo del lote salió vacío y se dibuja por código. El 28 sep se regeneraron el explorador (neutro y sonriente, pelo a media longitud, sin sombrero; se usa la vista "south" como `mascota-base.png`) y el cofre (Create Object Pro de perfil estricto, con la mascota como referencia de estilo), 2 generaciones más.

| # | Etapa | Herramienta | Archivo | Prompt específico | Pieza |
|---|---|---|---|---|---|
| 1 | 1 | Character Creator, 64 × 64 | `mascota-base.png` | small cheerful cave explorer kid, big round head, teal vest over cream shirt, backpack, boots, no hat, standing idle, gender neutral | `pl-003` (vista south) |
| 2 | 1 | Character Creator | `mascota-feliz.png` | same explorer jumping with arms up, happy | descartada |
| 3 | 1 | Character Creator | `mascota-piensa.png` | same explorer, hand on chin, thinking | descartada |
| 4 | 1 | Object Creator | `sombrero-minero.png` | miner helmet with small head lamp, fits a small round head | `pl-008` |
| 5 | 1 | Object Creator | `textura-roca.png` | seamless cave rock texture of rounded stone chunks with cracks, grayscale, 64x64 | no se generó; roca por código |
| 6 | 1 | Object Creator | `antorcha.png` | wall torch with wooden handle, flame | `pl-004` |
| 7 | 1 | Object Creator | `cofre.png` | small wooden treasure chest, closed | `pl-020` (reemplaza a `pl-009`) |
| 8 | 1 | Object Creator | `gema.png` | faceted gem, single object | `pl-012` |
| 9 | 1 | Object Creator | `carretilla.png` | small mine cart on rails | `pl-005` |
| 10 | 1 | Object Creator | `farol.png` | hanging oil lantern | `pl-011` |
| 10b | 1 | Character Creator, 64 × 64 | `companero-topo.png` | small friendly mole miner with tiny helmet and head lamp, standing idle, side view | `pl-002` (vista south-east) |
| 11 | 3 | Object Creator | `textura-jungla.png` | seamless jungle soil and moss texture, grayscale, 64x64 | pendiente |
| 12 | 3 | Object Creator | `sombrero-constructor.png` | builder hard hat, fits a small round head | `pl-007` |
| 13 | 3 | Object Creator | `casa-arbol.png` | small wooden treehouse with ladder, daytime | `pl-006` |
| 14 | 3 | Object Creator | `ladrillo.png` | single clay brick, front view | `pl-013`, descartada (vacía) |
| 15 | 3 | Object Creator | `textura-biblioteca.png` | seamless old stone library wall texture, grayscale, 64x64 | pendiente |
| 16 | 3 | Object Creator | `sombrero-archivista.png` | hooded cloak hood, fits a small round head | `pl-015` |
| 17 | 3 | Object Creator | `estante.png` | tall bookshelf with old books | `pl-010` |
| 18 | 3 | Object Creator | `vela.png` | candle on brass holder | `pl-019` |
| 18b | 3 | Character Creator | `companero-jungla.png` | compañero de la Jungla; se define con la ficha del tema de Year 2 | pendiente |
| 18c | 3 | Character Creator | `companero-biblioteca.png` | compañero de la Biblioteca; se define al migrar Español | pendiente |
| 19 | Inglés | Object Creator | `textura-escenario.png` | seamless wooden stage floor texture, grayscale, 64x64 | pendiente |
| 20 | Inglés | Object Creator | `sombrero-teatro.png` | feathered theatre hat, fits a small round head | pendiente |
| 21 | 4 | Object Creator | `sombrero-premio-1.png` | explorer wide brim hat | `pl-016` |
| 22 | 4 | Object Creator | `sombrero-premio-2.png` | crown made of crystals | `pl-017` |
| 23 | 4 | Object Creator | `sombrero-premio-3.png` | pirate tricorn hat | `pl-018` |
| 24 | 4 | Object Creator | `portal-bioma.png` | stone archway portal with glowing runes | `pl-014` |
| 25–27 | 4 | Object Creator | `base-*.png` | piezas de la base propia (casa, taller, jardín); se definen al planear la etapa 4 | pendiente |

Las filas marcadas "Inglés" se generan cuando el colegio ponga el primer tema de Inglés. Science recibe su textura, sombrero (gafas de laboratorio) y props cuando llegue su primer tema, con la reserva.

## 9. Entregables gráficos por etapa

| Etapa | Qué queda hecho |
|---|---|
| 1 | Capa de render en Canvas con cámara, luz, resplandor, partículas, parallax y tono de color; pipeline de arte a 32 px; kit de interfaz; mascota con poses y tonos de piel; bioma Caverna completo. Iguala o supera `docs/referencia/muestra-estilo.html` |
| 2 | Arte de los instrumentos de La Mina, por código: regla del montacargas, compuertas con cristal, saco, balanza con pesas de 100, 10 y 1, modelo de barra, fichas del taller (sin termómetro ni cuerda, decisiones del 27 y 28 sep) |
| 3 | Biomas Jungla de día (Year 2) y Biblioteca (Español); instrumentos de Colocar |
| 4 | Base propia con piezas instaladas y compañeros, portales a los biomas, sombreros de premio |
