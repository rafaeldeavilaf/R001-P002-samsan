---
estado: vigente
actualizado: 2026-11-26
descripcion: Estado real, decisiones y plan por etapas de SAMSAN. Gana sobre cualquier otro documento. Lo leen el proyecto de Claude (integración de GitHub) y Claude Code.
---

# Decisiones vigentes — SAMSAN

Si otro documento contradice este, gana este. Si este contradice el código, gana el código y este se corrige en el mismo commit.

Este archivo es público. Nunca lleva nombres reales; los jugadores son "jugador mayor" (Year 6, 10 a 12 años) y "jugador menor" (Year 2, 6 a 7 años).

## 1. Qué es SAMSAN

Un juego educativo que es una base, no un juego por examen. Un mundo de biomas, uno por materia (Maths, Science, English, Español y las que vengan). Cada tema que el colegio pone se construye como una zona nueva dentro de su bioma, con una ficha de tema y un generador corto, usando escenas y una capa común que ya existen. El mundo crece a medida que llegan temas. No hay fechas de examen en el plan.

Jerarquía: materia (bioma) → tema (zona) → nivel → tramo → ítem.

## 2. Estado real de lo que existe hoy

| Juego | Estado real | Nota de diseño |
|---|---|---|
| Maths, Counting and Sequences (Year 6) | Despublicado el 27 sep 2026; su código vive en SAMSAN como punto de partida, con `publicar: false` (se construye solo en `_local/`). Sus siete mecánicas pensadas no tienen escena: desde la etapa 0 el generador las mapea a `doors` y las guarda en `mechPlan` para reasignarlas en la etapa 3 | 2 de 10 |
| Español, El Archivo del Laberinto (Year 6) | Despublicado el 27 sep 2026; vive en SAMSAN con `publicar: false` y su contenido se migra en la etapa 3. 58 ítems de puertas y 22 de construcción por piezas | 2 a 5 de 10 |
| Inglés, The Travelling Playhouse (Year 6) | Construido fuera del repo, no publicado. Se rehace como tema cuando el colegio ponga uno de Inglés | 2 de 10 |

Defectos del juego anterior, **resueltos en la etapa 0** (27 sep 2026):

- Nombres reales en sitio, claves, identificadores y documentos: fuera. Marca SAMSAN; claves `samsan:<slug>` y `samsan:hero`, sin migración. Lo vigilan el hook y Actions; solo se permiten el crédito del autor y el usuario de GitHub `rafaeldeavilaf` (`.anonimato.permitidos`).
- Estrellas por porcentaje y victoria que comparaba intentos (RC-02): reemplazadas por gemas, una por tramo completado sin importar intentos (tres tramos por nivel mientras los datos no declaren otros). La victoria, el mapa y el perfil ya no muestran primer intento, fallos, historial ni récords. Los colores de armadura se desbloquean con gemas (uno cada tres).
- Fuentes desde Google Fonts (RC-04): Press Start 2P y Nunito locales en `assets/fonts/` (OFL), incrustadas por `tools/build.py`. Ninguna página pide nada a terceros; el build lo verifica.
- Mecánicas declaradas sin escena que caían a `doors` sin error: ahora `tools/build.py` falla con un mensaje claro (regla 7) y el motor ya no cae en silencio.
- Prototipo y documentos de trabajo publicados en la raíz: la raíz publica solo `index.html` (portada) y `legal.html`; `build.py` decide qué se publica según `publicar` en `subjects.js`.

El sitio anterior (`Cycle_test`) está apagado y su repo quedó privado el 27 de septiembre de 2026. SAMSAN vive en https://rafaeldeavilaf.github.io/R001-P002-samsan/ y publica solo la portada "en construcción" y las notas legales hasta que La Mina esté lista. Desde el cierre de la etapa 1, las dos usan el kit de interfaz nuevo y la portada lleva de fondo la Caverna viva (decorativa).

## 3. Decisiones de diseño de la base

**Cinco verbos pedagógicos, cuatro escenas técnicas.** Cubren Maths, Science, English y Español sin escenas nuevas.

| Verbo | Qué hace el niño | Escena | Error visible |
|---|---|---|---|
| Llenar | Pone unidades hasta completar o equilibrar | `fill` (modos `conteo` y `balanza`) | Lo que sobra cae; la balanza se inclina y muestra la diferencia |
| Mover en la recta | Mueve un instrumento sobre una escala y se detiene | `line` (vertical u horizontal, con elemento faltante y bandera de estimación) | Un salto fantasma marca cuánto faltó o sobró |
| Ordenar | Pone piezas en secuencia; el mundo corre si está bien | `place`, modo secuencia | El mundo corre hasta la pieza equivocada y se detiene |
| Asignar | Suelta una ficha sobre algo que reacciona (incluye clasificar en grupos y rotular partes) | `place`, modo destinos | El objeto reacciona según la ficha y se ve el absurdo |
| Construir | Arma con piezas bajo una regla, incluidas ecuaciones y cadenas de pasos | `forge` (reglas `categorias` y `ecuacion`, modo `pasos`) | La máquina o la historia corre con lo que el niño armó |

**Estructura de nivel.** Year 2 con 8 ítems, Year 6 con 12. Tres tramos y un jefe. Cada tramo es un sello de tres ítems de la misma familia: concreto (se manipula), pictórico (se ve la figura y se toca la respuesta), abstracto (formato del cuaderno del colegio, con teclado numérico en pantalla). Dos verbos por nivel. Dos ítems de repaso del nivel anterior. La pista gráfica desaparece en el tercer tramo. El jefe combina verbos ya vistos. El primer ítem llega medio resuelto y la regla se nombra después de hacerla.

**Pistas.** Escalera de tres peldaños que avanza con cada fallo o con 20 segundos sin acción: acción mínima, figura, ejemplo resuelto parecido.

**Recompensa y meta.** Gemas por tramo completado, sin importar intentos, que se gastan en sombreros y en piezas para la base. Temática: **constructor de mundo** (decidido el 27 sep 2026). Cada jugador tiene una base propia que crece con lo que aprende: cada nivel superado instala una pieza permanente, y cada bioma aporta un compañero que se muda a la base cuando el jugador completa su primera zona (Caverna: un topo minero con casco y lámpara). Los biomas se recorren desde la base por portales. Sala secreta opcional por nivel. Cofre del día con tres ítems de repaso, sin castigo si no se abre. Sin rachas, sin porcentajes, sin comparar partidas.

**Dos jugadores, un computador.** Selector de perfil con avatar y tono de piel, sin nombres. Al elegir perfil, una pantalla de asentimiento en lenguaje para niños explica que lo que hacen se queda en ese computador, con opción de no continuar (RC-07). Regalo de una gema al bioma del otro jugador. Exportar e importar progreso a un archivo.

**Créditos y notas legales.** El juego muestra "Diseñado por Rafael De Avila Fadul" en la pantalla de créditos y en el pie del sitio, con aviso de derechos de autor y una página de notas legales: uso educativo gratuito, sin afiliación con ningún colegio, privacidad y licencias de terceros. Es la única excepción al control de anonimato, declarada en `.anonimato.permitidos`.

**Entrada y voz.** Tocar para tomar y tocar para soltar; arrastre opcional. Flechas y Enter en todo. Objetivos de 64 px o más. `SpeechSynthesis` solo con voces locales; sin voz local, texto con ícono.

**Cómo entra un tema nuevo.** Guía o fotos del colegio → ficha de tema en el proyecto de Claude (`docs/temas/<materia>-<tema>.md`) → Claude Code con la skill `nuevo-tema` → Actions publica si todo pasa. Costo objetivo: 3 a 4 h para un tema de números, 5 a 6 h para uno de lenguaje o ciencias, más unas 4 h de arte si es la primera zona de una materia sin bioma.

## 4. Dirección gráfica

**Estado al cierre de la etapa 1 (28 sep 2026).** La capa del mundo vive en `assets/mundo/` (lienzo, luz, partículas, parallax con niebla, sprites con 12 tonos de piel, gobernador de rendimiento) y el bioma Caverna en `temas/maths/bioma.js`. El kit de interfaz es `assets/kit.css`. El pipeline de arte es `tools/arte/` (`procesar.py`, `tiles.py`, `prueba_pipeline.py`, `prueba_grises.py`), con las paletas en `assets/paletas.json` como fuente única. Arte de PixelLab en uso: el explorador neutro y sonriente (de frente, 61 px de alto), el casco de minero anclado a la cabeza medida, el cofre de perfil y el topo minero. Los personajes se realzan sobre el mapa de luz para leerse en la penumbra. **Decisión del 27 sep: ningún personaje cuelga de una cuerda** (se lee como una horca); el pozo usa un montacargas abierto con barandilla baja, cables a la plataforma y castillete con rueda, y el error se marca con el contorno de la plataforma vacía, nunca con una silueta humana. Por código: roca, pared, antorchas, faroles, llamas, cristales y las poses de alegría y trepar. Pendiente para etapas 3 y 4: corona de cristales y capucha, que no funcionan puestas sobre la cabeza y se regeneran; una carretilla de perfil; el ladrillo, por código.

Pixel art moderno, no retro. Detalle completo en `docs/direccion-grafica.md`. Lienzo de 640 × 360, tiles de 32 px, mascota de unos 48 px. El mundo se dibuja en Canvas con luz dinámica, resplandor, partículas, cinco capas de parallax, cámara suave y tono de color por bioma; los textos y paneles, en HTML nítido encima. Instrumentos pedagógicos, tiles, luz y movimiento por código; mascota, sombreros, props y texturas base por PixelLab en poses quietas (plan de prueba, 24 generaciones planeadas de 40). Paneles de texto siempre claros.

Referencia aprobada el 27 de septiembre de 2026: `docs/referencia/muestra-estilo.html`. Es el piso de calidad de todo lo gráfico.

**Decisión del 28 oct 2026: el arte original vive en la biblioteca R001-P003.** Repositorio privado con cada exportación de PixelLab, su `metadata.json` y su ficha en `catalogo.json`. `tools/arte/` lee desde ahí y anota cada destino en `usado_en`; SAMSAN solo versiona la copia procesada. `arte/crudo/` se verificó por MD5 contra la biblioteca (63 PNG y 5 `metadata.json`) y se archivó fuera del repo. Cada ficha de tema lleva una lista de arte (reutilizar un id del catálogo o pedir una pieza nueva con herramienta, tamaño y prompt) que Rafael aprueba antes de gastar generaciones (skill `nuevo-tema`, paso 7).

## 5. Primer tema

`docs/temas/maths-y6-la-mina.md`: Maths Year 6, sumar positivos y negativos, valores desconocidos en sumas y problemas en palabras. Bioma Caverna, zona La Mina, cinco niveles. Segundo tema: sumas hasta 20 de Year 2, bioma Jungla de día, que reutiliza `fill` y `line`.

## 6. Infraestructura

- SAMSAN es el proyecto R001-P002 de la línea R001 (juegos educativos). Un juego nuevo para los niños entra primero como materia o tema dentro de SAMSAN; solo se abre un R001-P003 si no cabe en la base, y en ese caso copia lo que necesite de SAMSAN. No hay librería compartida entre proyectos hasta que tres proyectos activos usen la misma pieza.

- Repo público `rafaeldeavilaf/R001-P002-samsan`, con carpeta local del mismo nombre, separado de R001-P001 (Underworks, privado, que nombra a los niños), con historial limpio desde el primer commit (27 sep 2026). Sitio en https://rafaeldeavilaf.github.io/R001-P002-samsan/. El sitio anterior (`Cycle_test`) está apagado. Los commits de este repo usan como autor el crédito y el correo noreply de GitHub. Publicación por GitHub Actions: cada push regenera datos, construye, corre pruebas, anonimato y prueba de grises, y solo publica si todo pasa.
- Lista de nombres a vigilar fuera del repo: `.anonimato.local` (ignorado) y secreto `ANONIMATO_NOMBRES`. Solo nombres completos y apodos exactos; nunca fragmentos cortos que choquen con "SAMSAN".
- **Guías de estudio interactivas (18 nov 2026).** Línea aparte de los juegos para los exámenes de mitad de año de Year 2 y Year 6, que se construyen día por día de examen. Cada guía es `guias/<año>-<materia>.js` (datos y textos) sobre el motor `guias/comun/guia.js` y `guias/comun/guia.css`; `tools/build.py` las publica como `guia-<año>-<materia>.html` en la raíz y `tools/harness.js` las espera. Vector plano, sin pixel art ni la capa del mundo, para construir rápido: Year 2 usa a Pip, el búho de la guía de Maths de Year 2; Year 6 usa a Zip, un colibrí explorador con estética de bitácora (azul noche, verde azulado y papel). Fuente Nunito local (no las de Google del canvas). Cada misión tiene una tarjeta Aprende y actividades de acción (`clasificar`, `ordenar`, `emparejar`, `tocar`, `completar`), que se tocan o se arrastran, sin opción múltiple ni puntaje; solo se guarda qué actividades se terminaron (`samsan:guia-<id>`). Voz solo con voces locales. **Ajuste del 18 nov 2026 tras la prueba de Rafael:** Year 6 pasa a estética de consola de juego para 11 años (modo oscuro, cuadrícula, neón, Press Start 2P en etiquetas) con Z1P, un dron cubo dibujado por código y de diseño propio, en lugar del colibrí; quests con XP (50 por actividad terminada, nunca por aciertos), niveles e insignias. Cada actividad trae un banco y saca una `muestra` al azar (en clasificar, repartida por caja) o una de sus `variantes`; al terminar se ofrece «New round», y `jefe` arma una misión final con una actividad al azar de cada misión (Boss round en Y6, repaso de Pip en Y2). Música de fondo por código (WebAudio, sin archivos ni licencias): `alegre` en Y2 y `synth` en Y6, arranca con el primer toque, baja cuando habla la voz y se apaga con su botón. La preferencia de música es de cada guía (`samsan:guia-musica-<id>`). Las historias de usuario y su prueba en Chrome real, una guía a la vez, están en `docs/guias-historias.md` y `tools/historias_guias.py`. `tools/verify_guias.js` valida los datos y termina cada actividad en jsdom. Deuda técnica: no usan `temas/` ni `repaso.js`; si alguna se vuelve zona del mundo, se migra.
- **Guías v2 en modo juego (18 nov 2026).** Las guías de English quedan como v1, con el motor congelado en `guias/comun/v1/` y elegido con la cabecera `// motor: v1`, en sus mismos enlaces. La v2 (`guias/<año>-<materia>-v2.js`, con `modo: 'juego'`) es «solo palabras y ubicarlas». Tiene un mapa de mundos, uno por tema, con 3 etapas que crecen de 2 zonas y 6 palabras a todas las zonas y unas 10. Hay una palabra activa a la vez, que se arrastra o se ubica tocando su zona, y una gema por etapa terminada, nunca por aciertos. Las gemas desbloquean trajes de la mascota, pero los temas no se bloquean nunca: todo mundo, etapa y jefe se abre desde el mapa. El jefe final va por oleadas que mezclan mundos y cada mundo abre con un consejo de un ejemplo por zona. Lo verifican `tools/verify_guias.js` (datos y partida en jsdom) y `tools/historias_juegos.py` (historias J01 a J17 en Chrome real).
- **Guía Y2 English v3, «La aldea de Pip» (18 nov 2026, propuesta aprobada por Rafael).** `guias/y2-english-v3.js` usa `modo: 'aldea'` y la cabecera `// usa: aldea`, con la que `tools/build.py` suma el kit visual `guias/comun/aldea.js` y `aldea.css` y los dibujos `guias/comun/iconos.js`. El kit dibuja por código seis escenarios (calle, estanque, plaza, hábitat, barrio y granja) y sus lugares, con animaciones de acierto (se abre la puerta, se asoma un vecino, confeti) y de error (el lugar tiembla). Pip llega volando con un globo que trae un dibujo grande y la palabra con las letras clave resaltadas; el niño lo arrastra o toca el lugar. Las etapas son de 5 globos con 2, 3 y hasta 4 lugares, sin subtítulos; la primera vez que entra a un mundo, Pip hace una demostración con voz. Cada etapa terminada da una calcomanía para un álbum de 18 (nunca por aciertos) y las calcomanías liberan los trajes; el mapa es un camino con Pip en su etapa y todo queda abierto. No tiene jefe. Los dibujos son Twemoji (CC BY 4.0) incrustados para que no cambien entre teléfonos, más algunos propios por código; el banco sale de `tools/gen/guia_y2_english_v3.py`, que valida zonas, marcas y dibujos, y `tools/gen/iconos_twemoji.py` incrusta solo los íconos que usa. Lo verifican `tools/verify_guias.js` y `tools/historias_aldea.py` (A01 a A20 en Chrome real). Los bocetos de guías van en `guias/bocetos/` y solo se construyen en `_local/`. El panel de 3 agentes con perfil de niño de 6 a 7 años la calificó 8,2 de promedio en su tercera ronda (detalle en `docs/guias-historias.md`). La v2 de Y2 sigue publicada hasta que la v3 pase la prueba con el jugador menor.
- **Guía Y2 English «Learn with Pip», para aprender (23 nov 2026, plan aprobado por Rafael).** El jugador menor no entendía los temas, así que esta guía enseña antes de evaluar. `guias/y2-english-aprende.js` (generado por `tools/gen/guia_y2_english_aprende.py`, que valida cada ejemplo con asserts) usa `modo: 'leccion'` y el kit de la aldea. Cada lección tiene 5 pasos en una pantalla: mira (Pip explica), yo lo hago (Pip resuelve 2 con la mano), juntos (la ayuda brilla), tú solo (sin ayuda; si se equivoca, Pip vuelve a explicar con ese ejemplo y el ejemplo regresa al final) y lo que aprendí (resumen que suena y calcomanía). Nada mide aciertos frente al niño; solo se guarda qué lecciones terminó (`samsan:leccion-<id>`). Pip explica en español con una voz española y lo que se aprende lo dice una voz inglesa; dentro de una frase en español, Who, What, Where, When, Why, because y lo que va entre «» lo dice la voz inglesa. En español, `mejorVoz()` prefiere voces locales latinoamericanas (es-US, es-419, es-MX, es-CO) antes que es-ES, en todas las guías. Código fijo de las preguntas en toda la app: Who azul con persona y ¿Quién?, What naranja con caja y ¿Qué?, Where verde con pin y ¿Dónde?, When morado con reloj y ¿Cuándo?, Why rosa con cara pensativa y ¿Por qué?. Las 6 lecciones de Wh questions usan cuatro mecánicas: casas (1 Who y What, 2 Where y When), parejas (3 Why y because), cuento con partes que se tocan (4 y 6, repaso con lo que le costó repetido en el cuento siguiente) y fichas para armar la pregunta (5). Cada lección pasó una revisión independiente de exactitud y de contenido infantil, con sus correcciones aplicadas; algunos dibujos de Twemoji van retocados (colegio sin reloj, bebé con boca triste, jugo naranja, iguana con cresta) y los relojes de las 6 y las 7 se dibujan por código, todo declarado en `docs/licencias.md`. Lo verifican `tools/verify_guias.js` (jsdom, cada lección con un error a propósito y «Otra vez» en medio) y recorridos en Chrome real en celular y PC. Siguen después, tras la prueba con el jugador menor: Long i, Blends, Non-fiction y ciclos de vida (`claude/plan-y2-english-aprender.md` en el Proyecto).
- **Guía Y6 Español en modo juego, «Word Drop» (26 nov 2026, rama `espanol-y6`).** `guias/y6-espanol.js` (`modo: 'juego'`, `lang: 'es-CO'`) copia la estructura de `y6-english-v2` sin tocar el motor y trae 9 mundos: sustantivos, adjetivos, el verbo, demostrativos y posesivos, cuento/leyenda/mito, elementos de la narración, descripción y diálogo, noticia y afiche, mayúscula y puntuación. Cada ficha va a una sola zona. En sustantivos, individual es un solo ser u objeto y concreto es materia o fenómeno que no se cuenta uno a uno, para que las cuatro zonas no se solapen. En mayúscula y puntuación, `__` marca el signo que falta. La persona del verbo va dentro de cada ficha, porque el motor no cambia las zonas por etapa. Los temas de noticia y afiche y de mayúscula y puntuación salen solo de los objetivos de la guía total. Revisión de exactitud independiente aplicada. `verify_guias` (203 comprobaciones) y `harness` (240) en verde. Pendiente: recorrido en celular en un navegador real y la aprobación de Rafael para publicar en `main`.
- **Excepción de publicación para bocetos (4 nov 2026).** Un boceto de `prototipos/` se publica solo si su cabecera declara `// publicar: true`. `tools/build.py` escribe además `<carpeta>-<nombre>.html` en la raíz (Actions ya copia los `.html` de la raíz a Pages), y `tools/harness.js` espera exactamente portada, `legal.html` y esos bocetos. La cabecera `// usa: repaso` incrusta `prototipos/comun/repaso.js` (voz en inglés con voces locales, escalera de pistas, teclado numérico, secuencia de rondas). Es aditivo: los bocetos sin esas cabeceras siguen construyéndose solo en `_local/`. Se abrió para la serie de repaso Year 2 porque los exámenes no esperan a la etapa 3; deja deuda técnica (niveles escritos a mano).
- **Cloudflare Pages (4 nov 2026).** Además de GitHub Pages, el sitio se publica en https://samsan.pages.dev (proyecto `samsan`, rama `main`), una dirección sin el nombre de Rafael. Cloudflare no reconstruye: copia los `.html` de la raíz (ya construidos y verificados) a `public/` con `mkdir -p public && cp ./*.html public/` y publica esa carpeta. La app Cloudflare Workers and Pages de GitHub solo tiene acceso a este repo y a R001-P004. El juego de repaso queda en https://samsan.pages.dev/maths-y2-repaso-juegos.
- USD 0 al mes.

## 7. Plan por etapas

| Etapa | Qué entrega | Horas | Tope | Compuerta |
|---|---|---|---|---|
| 0 | Repo SAMSAN nuevo y anónimo, hook y Actions, defectos corregidos, portada con créditos y notas legales, documentos y skill instalados. **Cerrada el 27 sep 2026 con 0,6 h reales de trabajo** (2,6 h de reloj contando una pausa); compuerta verificada (run de Actions en verde y portada publicada), confirmada por Rafael | 13 | 15 | Actions en verde y la portada de SAMSAN arriba |
| 1 | Sistema gráfico moderno, partiendo de la muestra aprobada: capa de render en Canvas, cámara y escalado 6 h; luz, resplandor y tono por bioma 6 h; partículas y animación por código 6 h; parallax de cinco capas con niebla 3 h; pipeline de arte a 32 px con cambio de tono y bordes automáticos 8 h; kit de interfaz en alta resolución 6 h; mascota y bioma Caverna con PixelLab y retoque 5 h | 40 | 46 | El bioma Caverna con arte definitivo iguala o supera la muestra aprobada y pasa la prueba de grises. Compuerta aprobada el 27 sep 2026 con 1,9 h de reloj y **reabierta el mismo día** tras un panel de cuatro expertos (arte, UX infantil, psicología infantil, QA): la escena de la cuerda se leía como una horca. Se publicó un parche (portada sin cuerda ni polea, movimiento reducido arreglado, pared sin números) y queda una ronda de corrección: montacargas abierto en lugar de la cuerda, contorno de plataforma en lugar del fantasma, regla legible en móvil, encaje en el alto de un portátil, encuadre vertical en móvil, roca sin costuras, textos del prototipo, y explorador y cofre regenerados. **Cerrada el 28 sep 2026** tras la ronda de corrección, compuerta confirmada por Rafael; unas 4 h de reloj en total según los commits (1,9 h hasta la primera aprobación, 0,7 h la noche del 27 y unas 1,5 h el 28), sin horas propias reportadas aparte |
| 2 | Base y primer tema: jerarquía materia y tema 4 h, capa común 12 h, `line` 10 h, `fill` 7 h, regla `ecuacion` y modo `pasos` en `forge` 5 h, librería de generadores 3 h, arte de instrumentos 4 h, generador de La Mina 5 h, pruebas 4 h | 54 | 60 | El jugador mayor abre La Mina solo dos veces en siete días |
| 3 | Escena `place` 14 h, Maths y Español migrados a la base 6 h, biomas Biblioteca y Jungla 8 h, tema de sumas Year 2 4 h, pruebas 3 h | 35 | 40 | El jugador menor abre su tema solo dos veces en siete días |
| 4 | Mundo: base propia de cada jugador con piezas instaladas, compañeros por bioma, portales a los biomas, sombreros de premio, sala secreta, cofre, regalo | 12 | 14 | Los dos jugadores ven su base con sus piezas y compañeros |

Total 154 h, USD 0 al mes. Etapa en curso: **2** (tope 60 h), iniciada el 28 sep 2026 con la confirmación de Rafael.

**Cierre de la ronda de corrección (28 sep 2026).** Publicado: montacargas abierto (castillete en A con rueda, plataforma con barandilla, contorno punteado para el error), regla legible en móvil, escena que cabe en portátil y encuadre alto en móvil, roca y pared sin costuras, textos de "The Lift", explorador neutro y sonriente (vista "south" de PixelLab, pelo a media longitud, sin sombrero; `CABEZA` medida de nuevo en `{ cx: 17.5, frente: 14 }` y luz del casco calculada desde ella; los 12 tonos de piel solo cambian cara y manos), cofre de perfil y la sección "Solo en desarrollo" de `legal.html` plegada en un `<details>` (la página pasa de 4971 a 2982 px de alto en 390 px). El topo queda aprobado por Rafael tal como está, aunque el panel dijo que parece un ratón. Pendientes menores para etapas siguientes: corona de cristales y capucha, que no sirven puestas sobre la cabeza (regenerarlas en la etapa 3 o 4); carretilla de perfil (la de PixelLab está en tres cuartos y parece flotar); ladrillo por código cuando se necesite; faroles, cristales y postes por código con menos detalle que el arte de PixelLab; el chaleco del explorador sale azul marino tras la cuantización porque la paleta `mascota` no tiene rampa verde azulado oscuro; `mascota-lado.png` y `mascota-espalda.png` son del explorador anterior y el juego no las usa. Horas antes de la primera validación con un niño: 107 (etapas 0 a 2). Desde la etapa 4, modo operación: un tema por cada tema nuevo del colegio.

**Avance de la etapa 2 (28 sep 2026).** Hecho y verificado, sin publicar (La Mina está en `materias.js` con `publicar: false` y se construye solo en `_local/`):

- Jerarquía materia → tema: `materias.js`, `temas/maths/y6-la-mina/data.js` generado por `tools/gen/maths_y6_la_mina.py` sobre la librería `tools/gen/samsan_gen.py` (familias, sello, distractores de los errores típicos, escalera de pistas, validación con `assert`). `tools/build.py` construye cada tema con el motor, la capa del mundo y el bioma de su materia, y aplica la regla 7 también a los temas.
- Escena `line` en `engine.js`, agregada sin tocar `doors`, `forge`, `Runner` ni `answer()`: vertical, piel `montacargas` sobre la Caverna (el bioma da un `escenario`), dato faltante (`final`, `cambio`, `inicio`), bandera de estimación a la decena, primer ítem medio resuelto, `check(estado)` y error visible. Sello dentro de la escena: concreto, pictórico (cuatro opciones con E1 y E2) y abstracto (teclado en pantalla con signo menos). Instrumentos por código en `assets/mundo/instrumentos.js`.
- `RunnerSello`, agregado al lado del `Runner`: orden fijo (entrada o repaso, tres tramos de sello, jefe), reintento inmediato con otra variante y una gema al cerrar cada tramo.
- Capa común visual: `assets/comun.css` viste el shell del motor con `kit.css` en las páginas de tema (`data-capa="comun"`): paneles de papel, Nunito, botones de 64 px, escena que cabe en 1366 × 768, sin XP ni combo a la vista y compañero en tono neutro.
- `tools/verify_maths_y6_la_mina.js` resuelve cada variante con su solución y la falla con una incorrecta, con ratón, táctil simulado y teclado.

**Rediseño tras el panel del 28 sep 2026.** Un panel de expertos y gamers midió en navegador real los niveles 1 y 2 del primer bloque: coherencia 5/10 y diversión 4/10 (el termómetro no movía el mundo, la meta vivía en un contador, dos protagonistas, pictórico que se resolvía leyendo la regla, hasta 22 toques por ítem). Rafael aprobó un plan con meta de diversión ≥ 8 y objetivos académicos ≥ 8, y quitó la temperatura del juego. **Hecho el mismo día (fases A a G del plan), sin publicar:**

- Cada ítem es una misión que el mundo ejecuta: la respuesta llega al motor cuando el montacargas termina el viaje; al acertar se abre una compuerta con un cristal que el explorador guarda en el saco (el saco se vuelve la gema al cerrar el tramo); al fallar, compuerta cerrada, contorno punteado y corchete. Palancas ±10 y ±1 (AvPág/RePág y Mayús + flechas para 10). Pictórico con la punta de la flecha tapada y la franja de la regla en sombra. El topo cava hacia la bandera de estimación y se asoma si redondea bien. La luz baja por tramo. Un solo protagonista: el héroe SVG del motor viejo no aparece en los temas.
- Escalera de pistas de tres peldaños (acción mínima, figura, ejemplo resuelto): sube con cada fallo, con 20 s sin acción o al pulsar HINT con la pista abierta.
- Escena `fill`, modo `balanza` (el saco se aparta, las pesas ocupan su lugar; sin pista gráfica el brazo no avisa hasta confirmar), y regla `ecuacion` de `forge` como envoltorio (cualquier oración equivalente; el mundo ejecuta el valor que implica la oración del niño y se narra el absurdo).
- La Mina completa: 1 The Lift, 2 The Deep Galleries (jefe: el encargo del pozo con fichas), 3 The Merchant's Scales, 4 The Blacksmith's Workshop (12 encargos originales), 5 The Bottom of the Mine (tres cifras; remate: el gran cristal abre todas las compuertas e ilumina la mina). 60 ítems y 360 variantes.
- El resultado y NEXT van en una franja fija abajo: el mundo que ejecuta la respuesta se ve junto a NEXT, sin que la página salte.
- Verificación: `tools/verify_maths_y6_la_mina.js` (2898 comprobaciones: cada variante bien y mal, ratón, táctil simulado y teclado, escalera de pistas con reloj simulado), sección 13 del harness, La Mina en `prueba_grises.py` en su luz más oscura (el explorador queda a 19 de diferencia en 1366 × 768, con 18 de mínimo: margen justo) y `tools/panel_la_mina.py`, que mide lo que evalúa el panel. Medido el 28 sep en 1366 × 768 y 390 × 844: toques por ítem concreto, mediana 14 → 7; NEXT a la vista, 38 → 60 de 60 ítems en PC; el mundo cambia al tocar una palanca en todos los concretos; ocho interacciones distintas; 0 errores de JavaScript.

Tiempo de la etapa 2 hasta aquí: unas 3,3 h de reloj (tope 60 h).

**Prueba de Rafael y prototipos (28 sep 2026).** Rafael jugó La Mina y se aburrió en un minuto: cada pantalla era una sola decisión obvia (calcular y llevar el marcador), se contaban marcas porque la regla solo rotula múltiplos de 5, la recompensa no se entendía y la pantalla inicial mostraba los personajes del motor viejo. El panel simulado había proyectado 8/10 de diversión y se equivocó: midió coherencia y toques, no ganas de seguir jugando. **Regla desde ahora: la diversión la juzga Rafael jugando, nunca una proyección.** Un panel de gamers comparó seis núcleos y Rafael aprobó prototipar dos, solo locales y sin tocar el motor:

- **E. Excavar** (retirado; en 489c87e): pared de bloques con números con signo; se cava un camino y cada bloque suma al contador del pico; la puerta de la gema abre solo con el número exacto del candado. Fichas azules (+) y rojas (−) que se anulan.
- **A. Cartas de salto** (retirado; en 489c87e): el pozo con vetas a distintas profundidades, franjas de roca y una mano de cartas con signo; hay que recoger todas las vetas.
- Los dos: pantalla inicial con el explorador de PixelLab y sus 12 tonos, gema grande en el centro al completar, deshacer siempre. Datos de `tools/gen/maths_y6_prototipos.py` (tres juegos de cuatro puzzles, validados con un buscador); `tools/verify_prototipos.js` los juega todos (179 comprobaciones).
- Pendiente conocido: entre −3 y −8 m la cabeza del explorador queda en la línea del suelo y en grises se confunde con el entorno; en la luz más oscura (−12 a −27 m) la diferencia es 23 a 30. Arreglo propuesto: un borde claro alrededor del explorador, después de elegir el núcleo.

**Veredicto sobre E y A (28 sep 2026): 2/10, aburridos.** Rafael: siguen siendo "bajar desde un punto y encontrar algo"; eso se hace igual en papel. Pide un juego con reto e interacción donde se aprenda jugando. Decisiones: **sin derrota** (no se pierde; chocar solo detiene), y se diseña pensando en los juegos del jugador mayor: Minecraft, Fortnite y Rocket League. Tras una segunda ronda de ideas de dos equipos (gamers y creadores de videojuegos), Rafael eligió prototipar:

- **Globo minero** (retirado; en 990c766): se pilota en tiempo real una canasta por una caverna lateral. La velocidad vertical es la suma con signo de la carga: globos (−) tiran hacia arriba, sacos y gemas recogidas (+) hacia abajo, y las corrientes de aire suman ±. El niño enciende y apaga globos y sacos para subir, bajar o flotar, esquiva techo y piso, recoge todas las gemas y atraca en el muelle con carga exactamente 0. Barra de suma siempre visible ("▲ −2 sube", "▬ 0 flota"). Tres cavernas con datos del mismo generador (valida que el muelle es alcanzable y que el estante puede dejar la carga en 0); `tools/verify_prototipos.js` las completa con un piloto automático con la física real (192 comprobaciones en total).

**Veredicto sobre el Globo (28 sep 2026): confuso.** Rafael se confundió al "explotar globos y poner pesos". Causas:
- el mismo botón servía para dos acciones opuestas;
- el signo iba al revés de la intuición y de la profundidad de La Mina (− subía);
- había demasiadas cosas a la vez (seis botones, movimiento lateral, corrientes y gemas que cambian la carga).

Los tres prototipos rechazados salieron del árbol y siguen en la historia de git: E y A en 489c87e, el Globo en 990c766.

**Decisión: seguir con el motor, cambiar el método de diseño (28 sep 2026).** Rafael mantiene la visión de la base (un bioma por materia, un tema por zona). Los cinco rechazos tuvieron la misma causa: se construía todo (arte, física, generador, cientos de comprobaciones) antes de que él jugara. Método para cada zona, empezando por La Mina:

1. **Ficha de juego en papel, sin código.** Contiene:
   - el verbo;
   - qué hace difícil el reto además de la cuenta;
   - cómo son los primeros 30 segundos;
   - por qué se repite;
   - dónde la matemática es la mecánica;
   - un juego de referencia del jugador mayor.

   Rafael la aprueba o la corta.
2. **Un boceto gris** en `prototipos/<materia>-<tema>/`:
   - sin arte ni generador; nivel a mano;
   - tope de 1 h;
   - solo la prueba de humo `tools/humo_prototipos.js`.
3. **Prueba de Rafael,** y si puede del jugador mayor: 3 minutos. ¿Se entiende sin leer? ¿Pide otra ronda? Si no pasa, una corrección o se descarta.
4. **Solo si pasa:** arte, niveles y generador, escena aditiva del motor, pruebas completas y definición de terminado.

Reglas de diseño aprendidas:
- arriba es + y abajo es −;
- un tipo de botón hace una sola acción;
- la matemática está en el reto, no escondida en los controles;
- sin derrota;
- ningún panel simulado decide la diversión.

Para ahorrar tokens: sin agentes múltiples, y capturas solo cuando Rafael las pida.

**Carpetas según el método.**
- `assets/` es el motor.
- `temas/` guarda solo lo que pasó la prueba de Rafael.
- `prototipos/` guarda los bocetos: `comun/` tiene el inicio con 12 tonos, la gema y el sonido, y `maths-plantilla/gris.js` es el punto de partida. `tools/build.py` los construye solo en `_local/` y nunca se publican.
- `docs/referencia/` reúne los documentos en estado referencia.

**Parque de minijuegos (28 sep 2026).** Rafael cambia a algo más sencillo: un parque donde cada jugador elige su personaje y el minijuego que quiera, cada uno con un tema del colegio. El motor se mantiene. Cada materia es un área del parque y cada tema es un puesto con su minijuego. La visión de biomas en CLAUDE.md y en §1 se actualiza solo cuando un boceto pase la prueba de Rafael.

**Primer minijuego:** para el jugador menor (Year 2), «Atrapa la canasta».
- Completa el 10 atrapando la fruta justa: parejas y luego tríos.
- Ficha en `docs/temas/maths-y2-sumar-restar.md`.
- Boceto gris en `prototipos/maths-y2-canasta/atrapa.js`, con rondas 1 y 2.

La ficha de juego de La Mina queda en espera.

**Segundo puesto (20 oct 2026):** para el jugador menor (Year 2), «La Pista de la R», en el área de Español.
- Carga el motor de un carrito con una o dos piezas R y salta el hueco de la palabra: rr entre vocales, r suave entre vocales y R al inicio con turbo.
- Ficha en `docs/temas/espanol-y2-la-r.md`.
- Boceto gris en `prototipos/espanol-y2-pista-r/pista.js`, con rondas 1 y 2, **pendiente de la prueba de Rafael**. Para armarlo se agregaron un bioma mínimo de Español sin arte (`temas/espanol/bioma.js`), `P.voz` (solo voces locales en español; sin ellas no habla y el juego sigue) y los sonidos `motor-corto` y `motor-largo` en `prototipos/comun/proto-comun.js`.
- Se abrió por decisión de Rafael antes de la prueba de «Atrapa la canasta», que sigue pendiente.

**Arte del parque (28 sep 2026):** el mismo pixel art moderno ya aprobado, con una paleta nueva de parque (pasto, toldos y luces de feria) y su propia prueba de grises. PixelLab hace frutas, canasta, bichos, puestos y fondo; todo pasa por `tools/arte/procesar.py`. Los instrumentos (marco de 10, puntos, números y la operación) siguen dibujados por código. El arte se hace solo si el boceto pasa la prueba de Rafael.

Pendiente en la etapa 2: Rafael (y si puede el jugador menor) juega cada boceto 3 minutos: «Atrapa la canasta» y «La Pista de la R». Si pasa, siguen las rondas 3 y 4, el parque con sus puestos y un minijuego para el jugador mayor. Nada se sube ni se publica hasta que Rafael lo pida. La fase H (dos jugadores) queda para la etapa 3.

**Science Year 2, «Body parts» (24 nov 2026).** Rafael pidió empezar Science por este tema, antes de terminar Maths; es un cambio al orden de las guías, por decisión suya. Ficha en `docs/temas/science-y2-body-parts.md`: juego «Paper Pal» (vestir un muñeco de papel y usar sus partes, `place` modo `destinos`), con voz en inglés. Las nueve partes (head, eyes, ears, mouth, nose, arm, hand, leg, feet) y que se piden por su función salen de una hoja de práctica de Science que Rafael adjuntó; la guía total de Y2 solo dice «Body parts», sin más detalle (se leyó extrayendo el texto del PDF, porque falta `pdftoppm`). Rafael aprobó la ficha de juego (compuerta 1) y las tres decisiones (muñeco de papel con la cara en piezas sueltas, solo nueve partes, voz en inglés). Boceto gris de las rondas 1 y 2 en `prototipos/science-y2-body-parts/paper-pal.js` (bioma mínimo `temas/science/bioma.js`), jugado por Claude con Playwright (ratón, toque, teclado; 1366×768 y 390×844) y **pendiente de la prueba de Rafael**. Hasta entonces no se construyen las rondas 3 y 4, el muñeco de papel ni el generador. **Verificación en Chrome real (24 nov 2026):** las primeras pruebas de Rafael encontraron errores básicos (objetos mal puestos, zonas de toque de 18 px) que el humo de jsdom no puede ver. Se agregó `tools/boceto_verif.py` (perfiles, auditoría de toque y contraste, hoja de contacto) y `tools/verify_science_y2_body_parts.py`, con control negativo; el boceto dejó los emoji del sistema por objetos dibujados por código y ninguna zona mide menos de 44 px. La regla quedó en `CLAUDE.md` (definición de terminado) y en la skill `nuevo-tema`. Un agente independiente jugó el boceto como un niño y encontró otros defectos (el primer reto castigaba al que acertaba, el muñeco se movía tras un error, se perdía el objeto elegido, respuestas ambiguas en la ronda 2); se corrigieron y sus casos pasaron al verificador. **Actualización (24 nov 2026): la prueba de Rafael de las rondas 1 y 2 pasó** y se completó el boceto: ronda 3 (rotular), ronda 4 (jefe de tres pasos), muñeco y objetos de papel por código (categoría `cienciasMuneco` de la biblioteca de papel) y verificación en Chrome real de las cuatro rondas. Un segundo agente independiente encontró que en el teléfono las cajas de toque de la cara se corrían del dibujo (con la cara a 48 px entre rasgos, a escala chica las cajas de 44 px bajaban hasta 23 px); se separó la cara a 64 px y el verificador mide ahora que cada caja esté centrada en su dibujo. Rafael jugó esa versión y no le gustó: el fondo era pixel art (de la plantilla de repaso) y el muñeco violeta parecía un extraterrestre. Se rehízo el muñeco (niño de cartón) y el boceto se viste entero de papel (tablero de cartón, cinta, gema y estrella de papel, pantalla inicial con el muñeco) sin tocar el motor ni la plantilla; queda su segunda prueba. **Plan de Science Y2 completo (25 nov 2026, a pedido de Rafael):** fichas de juego en borrador, sin boceto, para los otros cinco temas de la guía, cada una con su compuerta 1 pendiente: `science-y2-life-stages` («Family Album», 11,5 h), `science-y2-animal-babies` («Night Barn», 14 h), `science-y2-healthy-habits` («My Healthy Day», 11 h), `science-y2-materials` («Test Bench», 13 h) y `science-y2-habitats` («Home for Everyone», 12,5 h); con Body parts son unas 70 h. Los animales dibujados de Animal babies se reutilizan en Habitats, por eso van seguidos. Cada tema sigue el método `nuevo-tema`: ficha, compuerta, boceto gris, prueba de Rafael, y solo entonces generador y publicación. **Compuerta 1 aprobada para los cinco (25 nov 2026, «dale con todas»)** y los cinco bocetos de papel hechos el mismo día, sobre un motor común nuevo `prototipos/comun/destinos.js` («llevar cada carta a su lugar») y un cascarón de papel `prototipos/comun/cascaron-papel.js` (sacado de Paper Pal; cabeceras `// usa: destinos` y `// usa: cascaron`): `prototipos/science-y2-life-stages/family-album.js`, `science-y2-animal-babies/night-barn.js`, `science-y2-healthy-habits/my-healthy-day.js`, `science-y2-habitats/home-for-everyone.js` y `science-y2-materials/test-bench.js` (este con su propio banco de pruebas: la propiedad sale de una tabla, no de una tarjeta). Verificados en Chrome real con `tools/verify_science_y2_ciencias.py` (≈2000 comprobaciones por boceto, cero fallas; el verificador midió que el jefe en teléfono dejaba las cartas bajo la barra y se arregló) y su control negativo `tools/control_negativo_science_y2_ciencias.py` (10 copias rotas, todas rechazadas). Paper Pal sigue en verde tras sacar el cascarón. **Falta la prueba de Rafael de cada boceto**; sin ella no hay generador ni publicación. Sigue sin generador, sin publicar y sin tocar el motor, a la espera de la prueba de Rafael de la versión completa. Detalle en `docs/temas/science-y2-body-parts.md`, sección 8.

**Serie de repaso Year 2 (4 nov 2026).** Dos juegos de repaso para la evaluación de Maths del 5 nov 2026 (suma y resta con la recta numérica; valor posicional con el ábaco), con mecánicas de acción, pistas en tres peldaños y voz en inglés con voces locales. Construidos sobre `prototipos/comun/repaso.js`, publicados por la excepción de §6 y sin arte nuevo de PixelLab (se reutilizan `pl-002`, `pl-003` y `pl-012`, esta última procesada el 4 nov 2026 a `temas/maths/img/gema.png`; su `usado_en` quedó anotado en la biblioteca). Tras la prueba de Rafael del 4 nov 2026 se rehizo la ronda 1 del ábaco (una parte por reto, se toca en el ábaco) y los dos juegos pasaron a pixel art por código: ábaco con cuentas animadas, recta en forma de riel y marco de pizarra de la Caverna con el explorador y el topo:

| Juego | Boceto | Ficha | Estado |
|---|---|---|---|
| Menú «Year 2 Maths games» (lo único publicado) | `prototipos/maths-y2-repaso/juegos.js` → `maths-y2-repaso-juegos.html` | — | Pantalla principal con la Caverna, el explorador y una tarjeta por juego; botón MENU dentro de cada juego |
| «Hop along the number line» | `prototipos/maths-y2-recta/salto.js` | `docs/temas/maths-y2-recta-numerica.md` | Verificado (BFS, jsdom). **Pendiente de la prueba de Rafael** |
| «Abacus workshop» | `prototipos/maths-y2-abaco/taller.js` | `docs/temas/maths-y2-abaco.md` | Verificado (jsdom). Supone 10 varillas de 10 cuentas; **pendiente de confirmar y de la prueba de Rafael** |

Una sola aplicación (decisión de Rafael, 4 nov 2026): el menú incluye los dos juegos con la cabecera `// incluye: carpeta/archivo.js ...`, que `build.py` resuelve marcando la página con `window.SAMSAN_MENU`; cada juego se registra en `P.juegosMenu` en vez de arrancar solo. Los juegos sueltos siguen construyéndose en `_local/` para probarlos, pero ya no se publican. Idioma: inglés para niños que están aprendiendo inglés (frases cortas, presente, siempre las mismas palabras, voz en cada consigna y botón para oírla otra vez). En el ábaco, leer y descomponer se hacen contando con toques (varillas llenas 10, 20, 30 y luego cada unidad), con una demostración animada en el primer reto; cada toque responde con ✓ o ✗ y color, y un DONE equivocado marca con ✗ las varillas que no cuadran.

**Prueba con un agente independiente (4 nov 2026).** Un agente jugó los dos juegos con el perfil de un niño de 6 a 7 años que aprende inglés. Se corrigió lo que encontró: el teclado de «seguir» quedaba fuera de la pantalla (ahora se desplaza a la vista); la bandera fantasma regalaba la respuesta al fallar (ahora se marca el número donde quedó la bandera); en el ábaco, del lado de conteo cada toque devuelve una sola cuenta; mensajes y ejemplos por tipo y sentido de cada reto; "boots" pasó a "hops"; la puerta del diez muestra la suma completa; el progreso por juego se guarda (la ronda, nunca aciertos ni intentos) y la tarjeta del menú dice en qué ronda va; cada ronda cierra con una pantalla de gema y un botón para seguir; el botón de oír otra vez dice AGAIN. Quedan abiertos: cuentas de 20 × 24 px en teléfono (el juego se piensa para portátil o tableta), rótulos que tapan cuentas en la ronda de partes y la pantalla final sencilla.

**Escenas vivas (4 nov 2026, tras la observación de Rafael de que "no parece un juego").** `P.escena` (en `prototipos/comun/repaso.js`) dibuja por código una franja de caverna con linternas y cristales, personajes con animaciones (caminar, saltar, asentir, negar, cavar, celebrar), burbujas de diálogo claras y gemas con chispas. En la recta, la recta es el riel de la mina: en «Gem hunt» el niño lleva al explorador al número y pulsa DIG; si acierta sale la gema, si no sale una roca y se marca dónde está. En los saltos, cada llegada da una gema. En el ábaco, el topo atiende la tienda de cuentas detrás del mostrador y el explorador llega como cliente a pedir; el topo asiente o niega, y al acertar el cliente paga con una gema y se va. La deuda: esta escena vive en el boceto y debe pasar a `assets/mundo/` en la etapa 3. Segunda prueba del agente niño (mismo día): «se siente como juego» 5/10 en cada juego y «puede jugar solo» 4/10. Se corrigió: el botón azul de la pista resolvía el reto (ahora solo en el peldaño 3 y calculado desde donde está el explorador), «How many tens?» acepta 6 o 60, la recompensa por reto es una estrella (la gema es solo de la ronda), la búsqueda exige el número exacto, el total se esconde al abrir el teclado, en la ronda 1 del ábaco cada toque mueve una sola cuenta, la suma final se limpia de saltos que se anulan y el mensaje de respuesta siempre queda a la vista. Quedan abiertos: la escena es una franja pequeña, las páginas de cuaderno no tienen personaje, en 1366 × 768 «Read it» obliga a bajar un poco para ver OK, y en teléfono las burbujas se montan y DONE queda abajo.

**Teléfono (4 nov 2026, a pedido de Rafael: los niños jugarán en el móvil).** Probado en iPhone SE (375 × 667), Android chico (360 × 740), iPhone 14, Pixel 7 e iPad mini con toque real: sin scroll lateral ni errores. Cambios: barra fija abajo con HINT, DONE y NEXT siempre a la vista; en el ábaco, flechas grandes ◀ ▶ en esa barra que mueven una cuenta en la varilla elegida (tocar una varilla la elige y se marca); el ábaco ocupa el ancho de la pantalla (cuentas de 23 × 28 a 26 × 31 px); encabezado, escena y botones compactos; en el menú las tarjetas de juego van arriba y la mina abajo.

**Inicio, búsqueda en dos pasos y horizontal (4 nov 2026, tras la prueba de Rafael en su teléfono).** Al abrir sale una pantalla de bienvenida con el explorador centrado y un botón START ▶ (tocar la escena también arranca); el menú es un panel con las dos tarjetas, sin la mina de fondo que no respondía al toque. «Gem hunt» se juega en dos pasos: primero la recta de 0 a 100 de diez en diez (−10, +10 y DIG en la decena correcta, o en la siguiente si la estrella está justo ahí) y después un acercamiento a esa decena con sus 11 números rotulados, −1 y +1, donde se pide el número exacto. Así el niño sabe en qué número está parado. En todas las rondas de la recta una flecha ▼ bajo los pies del explorador marca su número. En horizontal (alto menor de 500 px) se oculta el encabezado, la escena se achica, el ábaco baja a escala 1,6 a 2 y se pone a la derecha de la escena, la cuenta y el teclado, que pasa a dos filas (1 a 5 y 6 a 0); al abrir cada reto la pantalla se desplaza a la consigna. Probado en 667 × 375 y 915 × 412. El vertical sigue siendo el formato principal.

**Ajuste al material del colegio (4 nov 2026, tarde).** Rafael pidió comparar los juegos con los documentos del colegio. Recta: la ficha del colegio ubica números en una recta de 0 a 100 con solo las decenas escritas, así que en el acercamiento de «Gem hunt» solo se ven las decenas de los extremos y el niño cuenta, con el número del explorador en su globo y la voz contando cada paso. Ábaco: la guía de decenas y unidades y el cuaderno usan un ábaco de dos varillas, T y U, así que la ronda 4 («Tens and units») pasó a ese ábaco con tres retos nuevos: leer (Tens, Units, Number), construir tocando cada varilla y separar (`58 = 50 + 8`). La ronda 5 dejó de cruzar la decena, como los ejemplos del afiche. Con esto se cierra la pregunta abierta sobre el modelo del ábaco del salón.

**Submenú de niveles (4 nov 2026, a pedido de Rafael).** Cada juego abre un submenú con sus cinco rondas en orden, todas abiertas: el niño o el padre eligen cuál estudiar. La siguiente sin terminar dice «Start here» y las terminadas muestran su gema; no se muestran aciertos ni intentos (regla 4). MENU dentro de una ronda vuelve al submenú, «GAMES» vuelve al menú principal y al terminar una ronda salen NEXT ROUND y LEVELS. El progreso guarda solo qué rondas se terminaron, en `localStorage` con la clave `samsan:proto-repaso-<juego>-hechas`; el progreso viejo (la ronda en la que iba) se convierte al abrir.

Verificación: `node tools/verify_repaso_y2.js` (corre también `tools/verify_abaco_y2.js` y prueba el menú). Nada se sube hasta que Rafael lo pida. Horas de la serie: unas 1,3 h de reloj el 4 nov (12:10 a 13:30) entre la primera versión, el pixel art, el conteo tocando, el menú, el inglés simple y la prueba del agente; los estimados aprobados sumaban 27 h de desarrollo (11,5 + 8 + 3,5 + 4) y no incluyen pasar los juegos a la base, que no se hizo.

**Plan revisado: validar con los niños antes de construir (20 nov 2026).** Rafael adoptó el plan que salió de una revisión independiente:
- Primero se prueba con los niños sobre lo que ya existe. Se construye solo con evidencia.
- El proyecto se lleva con el marco lylo-dev: perfil Base, con Rafael como cliente. La ficha está en `lylo/proyecto.yml` y los planes en `lylo/planes/`.
- Los temas salen de las guías totales del año, en su orden, empezando por Maths. Del material del colegio solo se toman temas y objetivos.
- Hay dos rebanadas antes de una compuerta (hito HT01): cada niño vuelve solo dos veces en siete días, y una hoja de retención en papel a los 21 días sale mejor en el tema jugado que en uno de control.
  - RB01: mirar y probar el estilo de papel.
  - RB02: boceto gris de un bucle diario «Hoy» sobre `prototipos/comun/repaso.js` y `guias/comun/guia.js`.
- El motor de papel y un proyecto nuevo quedan detrás de esa compuerta.

**RB01 «Mirar y probar» (construida el 23 nov 2026, plan en `lylo/planes/RB01.md`).** Ninguna página publicada cambia.
- `imprimibles/` (no se publica): una hoja de observación para dos sesiones por niño y la guía de una prueba de papel de una hora, con plantillas de recorte. Las hojas llenas se quedan en papel.
- `maths-estilos-rendimiento.html` (es la única página que se publica): mide FPS con Canvas 2D y con CSS 3D en escalones de 50, 150 y 300 piezas, recargando la página entre una prueba y otra. El umbral se fijó antes de medir: el teléfono aguanta si el percentil 5 es de 30 FPS o más con 150 piezas. La memoria es solo la de JavaScript y aproximada. Nada sale del teléfono.
  - Primera medición, en un teléfono Android de gama alta (24 nov 2026): Canvas aguanta 150 piezas y CSS 3D no. La simulación con la CPU frenada decía lo contrario, porque no frena el procesador gráfico; no sirve para juzgar CSS 3D.
  - Como SAMSAN probablemente se compartirá con otras familias, H03.4 ahora se mide en el teléfono del padre, en una gama baja simulada y en un equipo viejo real si hay uno.
  - Se sumó una tercera prueba, «papel pre-dibujado»: cada pieza se dibuja una vez con todo su relieve y en cada cuadro solo se copia.
  - Resultado en el mismo teléfono: el papel pre-dibujado aguanta las 300 piezas a casi 60 FPS (percentil 5 de 57), mientras Canvas con sombras por cuadro solo llega a 150 y CSS 3D a 50.
  - **Decisión técnica (24 nov 2026):** el estilo de papel se dibuja una vez por pieza y en el juego solo se copia en Canvas, sin sombras ni filtros por cuadro. Falta confirmarlo en un equipo viejo real.
- **Biblioteca de papel (24 nov 2026, decisión de Rafael).** Rafael decidió construirla antes de las pruebas con los niños, porque ese día no podía hacerlas.
  - `prototipos/comun/papel.js` hace en Canvas lo mismo que el fotograma aprobado: piezas con fibra, bisel, canto (corrugado en el cartón) y tres sombras por altura. También trae un tablero de cartón, hojas de borde rasgado, cinta y huecos.
  - Un boceto la incluye con `// usa: papel`.
  - Demo en `prototipos/maths-estilos/papel-demo.js`, solo en `_local/`: la estación completa, la nave que flota y el panel de repuesto que se arrastra al hueco. Las piezas se dibujan una vez en unos 8 ms y la escena corre a 60 FPS en el portátil.
  - Es un boceto fuera de rebanada. RB02 decide si lo adopta en su plan.
  - Catálogo de piezas en `prototipos/comun/papel-piezas.js`, que se incluye solo con `// usa: papel`:
    - instrumentos de Maths: tarjeta de número, decimal o fracción; recta numérica con `xDe(v)`; marcador; cuentas y varilla de ábaco; marco de 10; gema;
    - aldea: casa, árbol, arbusto, nube, tabla, carrito, cerca, hoja de pasto y río;
    - estación: panel, brazo, módulo, ventana, antena, nave, estrella y planeta.
  - La hoja `prototipos/maths-estilos/papel-catalogo.js`, solo en `_local/`, las muestra numeradas. Sirve también para la revisión infantil.
  - Aviso: el marco de 10 es de Maths 2, el tema de control de RB02. Existe, pero no se usa con los niños hasta después de la hoja de 21 días.
  - El 24 nov 2026 el catálogo creció a 99 piezas en 11 categorías (`C.categorias`):
    - **construcción:** materiales de muro, techos, puertas y ventanas, detalles de fachada, suelos y caminos, y obra;
    - **vehículos:** 8 autos genéricos, sin marcas;
    - un portal de castillo genérico, sin escudo, letrero ni nombre.
  - Los materiales tienen textura y sirven para cualquier forma: `C.muro({ material })`, `C.techo({ forma, material })` y `C.suelo({ material })`.
    - Muros: ladrillo, ladrillo claro, adobe, piedra, sillar, madera, troncos, guadua, bahareque, concreto, corrugado y vidrio.
    - Techos: tejas, pizarra, paja, zinc, tablillas y teja verde.
    - Suelos: baldosa, adoquín, tablones, grava, camino de piedras y asfalto.
  - Set matemático en cinco subcategorías:
    - números y signos: números recortados en papel a partir de la letra, y los signos + − × ÷ = < > como formas recortadas;
    - instrumentos: calculadora, regla, transportador, escuadra, reloj de agujas, balanza, pizarra, marcador y recta;
    - conteo: cuentas, varilla, marco de 10, fichas, dado, moneda genérica, bloques de base 10 y gema;
    - figuras 2D: nueve figuras;
    - fracciones y gráfica de barras.
  - Sólidos 3D y sus desarrollos (`C.solido`, `C.desarrollo`): cubo, prisma rectangular, prisma triangular, pirámide, tetraedro, cilindro, cono y esfera.
    - Los de caras planas van en vista isométrica, con cada cara visible en su tono según la luz.
    - Los curvos van con degradado y tapa recortada.
    - Las aristas ocultas, punteadas, son opcionales.
    - Los desarrollos son una sola pieza de varias caras, con los pliegues punteados. La esfera se abre en ocho gajos.
    - `papel.js` acepta ahora piezas de varias caras; el cambio es solo agregado.
    - Ningún tema de las guías totales pide sólidos todavía: quedan listos para cuando llegue uno.
  - Categoría «Naturaleza» (24 nov 2026, 21 piezas, catálogo en 175 piezas y 18 categorías; hecha por Sonnet como prueba de calidad): pino, palma, ceiba, flores (margarita, amapola, tulipán), hojas (simple, roble, arce), rocas (grande, con musgo, cantos), montaña con nieve, colina, sol sin cara, luna creciente y llena, nube de lluvia, arcoíris, estanque y charco. Con nombres en inglés y alias `C.en`. Revisión infantil hecha: sin caras, sin hongos, flores de cabeza grande y tallo corto.
  - Categoría «Ciencias» (24 nov 2026, 51 piezas nuevas en 6 subcategorías, catálogo en 226 piezas y 24 categorías; la hoja cuenta 228 celdas porque `sol` y `luna:llena` aparecen también en Ciencias): espacio (`planetaSolar` ×8 en orden, `luna` nueva, cuarto creciente y cuarto menguante, `estrellas`, `cohete`), cuerpo (corazón, pulmones, cerebro, estómago, intestino), vida (etapas bebé, niño, adulto y adulto mayor como pictogramas sin cara; huevo de ave y huevo de mariposa, semilla, brote, planta; oruga, crisálida, mariposa), salud (frutas, verduras, vaso de agua, jabón, germen, cama, reloj de dormir), hábitat (cactus, ola de mar, témpano, hoja de selva, duna) y laboratorio (lupa, tubo de ensayo, matraz, termómetro de bulbo corto, microscopio, imán). Solo código; nombres en inglés y alias `C.en`.
  - Categoría `cienciasMuneco` (24 nov 2026, 19 entradas, catálogo en 245 y 25 categorías): `parteCuerpo` (cabeza, oreja, ojos, nariz, boca, torso, brazo, mano, pierna, pie), `muneco` (un niño de cartón: pelo castaño, camiseta verde y pantalón corto, con la cara en piezas sueltas; la primera versión, violeta, parecía un extraterrestre y se rehízo) y `objetoCuerpo` (gorra, lentes, audífonos, manzana, flor, lápiz de punta roma, pantalón, zapatos). Es el arte del boceto Paper Pal de Science Y2. Un ayudante repetido (`elipse`) pisaba al anterior sin avisar y deformó cilindro y cono; quedó renombrado `elipsePlana`.
    - Revisión infantil hecha por Claude con la tabla de riesgos; el cohete y la oruga se hicieron más rechonchos por esa revisión.
    - Revisión de exactitud con un agente independiente (con fuentes): se corrigió «capullo» a `crisalida` (queda `C.capullo` como alias), el témpano (casi todo bajo el agua), el estómago (espejado: queda del lado izquierdo del cuerpo), las flores del cactus (blancas), los anillos de Saturno y los tamaños de los gigantes, Urano liso, el pulmón izquierdo más chico con escotadura, la oruga de monarca como la mariposa, un huevo de mariposa y el iluminador del microscopio. La `luna:creciente` de Naturaleza se volteó para quedar iluminada a la derecha (hemisferio norte).
    - Sin esqueleto, calavera ni cuerpos completos con cara; sin cepillo de dientes ni objetos largos con punta.
  - Aviso: el dado y el marco de 10 tocan Maths 2 (reconocer cantidades sin contar), el tema de control de RB02. Tampoco se usan con los niños hasta después de la hoja de 21 días.
  - Por la revisión infantil quedan fuera las herramientas largas con punta (pala, martillo, llave, destornillador) y el farol de poste; el farol es de pared.
- `prototipos/maths-estilos/fotogramas.js` (solo `_local/`): tres fotogramas de la misma estación, dibujados por código y sin contenido del colegio:
  - papercraft técnico, en papel negro con neón;
  - papel de colores;
  - pixel de hoy, imitado.
  - A pedido de Rafael, los dos de papel llevan relieve por capas: sombra según la altura, canto del papel y hueco hundido. La revisión de contenido infantil cambió la antena (ahora un cuenco sobre un pie ancho), quitó un robot y redondeó el árbol de la plantilla.
- **Rafael eligió el papel y cartón recortado (24 nov 2026)** y pidió desarrollar solo ese estilo por ahora. Los fotogramas A y C quedan como están, para que el jugador mayor siga comparando en H04. El de papel ya es un diorama de caja:
  - un tablero de cartón kraft con textura;
  - una hoja de cielo de borde rasgado, pegada con cinta;
  - en cada pieza, fibra y bisel iluminados desde arriba a la izquierda;
  - el canto visible, corrugado en los brazos de cartón;
  - tres sombras por altura: contacto, ambiental y lejana;
  - las celdas de los paneles pegadas como cuadritos;
  - las esquinas más oscuras, como bajo una lámpara.

  Todo es SVG con filtros. Un riesgo a medir antes del juego: los filtros de luz pesan en el teléfono, así que en el juego probablemente se dibujen una vez a un mapa de bits.
- Los resultados con los niños van en `privado/`, que git ignora. Aquí solo queda la decisión que salga de ellos.
- Verificación:
  - `node tools/verify_rb01.js` (corre en Actions);
  - `node tools/revisar_rb01.js` (solo local): comprueba que las páginas publicadas antes sigan idénticas y que los resultados estén anotados.

## 8. Preguntas abiertas

- La temática del mundo se decidió el 27 sep 2026: constructor de mundo con base propia y compañeros por bioma (ver §3).

## 9. Documentos reemplazados

- Del repo anterior: `PROJECT_INSTRUCTIONS.md`, `PROMPT.md`, `PROMPT-FASE.md`, `PROMPT-PLAN-MEJORA.md` y `PRIMEROS-PASOS.md`, reemplazados por `CLAUDE.md` y la skill `nuevo-tema`.
- Del proyecto de Claude: la copia de las instrucciones, el documento técnico del repo, y los planes y bancos de Español e Inglés.
- La evaluación con tres rondas de panel vive en el Doc "Evaluación de niveles — panel de expertos (sept 2026)" del proyecto de Claude.
