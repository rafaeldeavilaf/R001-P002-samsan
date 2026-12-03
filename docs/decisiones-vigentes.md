---
estado: vigente
actualizado: 2026-12-02
descripcion: Qué está decidido en SAMSAN, qué está abierto y qué sigue. Gana sobre cualquier otro documento. Lo leen el proyecto de Claude (integración de GitHub) y Claude Code.
---

# Decisiones vigentes — SAMSAN

Si otro documento contradice este, gana este. Si este contradice el código, gana el código y este se corrige en el mismo commit.

Este archivo es público. Nunca lleva nombres reales; los jugadores son "jugador mayor" (Year 6, 10 a 12 años) y "jugador menor" (Year 2, 6 a 7 años).

## 0. Hoy

Se lee antes de proponer qué sigue. Si la ficha (`lylo/proyecto.yml`), la ruta o una prueba piden algo de «Cerrado», gana esta sección: se corrige lo otro y no se ofrece. `node tools/verify_estado.js` busca los términos de la última columna en lo que se lee para decidir.

| Cerrado (no se vuelve a ofrecer) | Desde | Términos viejos |
|---|---|---|
| Todo lo nuevo se hace con el motor de papel (`assets/papel/`, contrato en `docs/motor-papel.md`) | 24 nov y 1 dic 2026 | `pixel art`, `pixellab`, `fotograma`, `elegir estilo`, `estilo nuevo`, `detrás de esa compuerta` |
| El papel se dibuja una vez por pieza y se copia en Canvas | 24 nov 2026 | `css 3d` |
| El plan por etapas 0 a 4 y La Mina ya no mandan: son código heredado | 2 dic 2026 | `etapa en curso`, `plan por etapas` |
| RB01 cerrada en la ficha, **sin evidencia de uso de los niños**; sus páginas, imprimibles y pruebas se borraron (quedan en git) | 2 dic 2026 | `prueba de papel`, `hoja de observación` |
| RB02 va por Science Year 2, en papel | 2 dic 2026 | `empezando por maths`, `year 2 english, en papel` |
| Los bocetos de Science hechos antes del motor no se ofrecen: los reemplaza «Paper Science» | 2 dic 2026 | `seis bocetos de science` |
| El motor de papel pasa a un repo privado aparte; este repo recibe una copia | 3 dic 2026 | `tres proyectos activos` |
| El editor de personajes queda como está; se mejora en otra versión | 2 dic 2026 | — |

**Abierto.** Nadie ha medido si los niños vuelven solos (hito HT01). El jugador menor ya usa «Paper Science» (Rafael, 3 dic 2026); faltan sus resultados y medir el motor en un teléfono de entrada real.

**Sigue.** Mudar el motor y seguir por la base (definición en `privado/`, fuera de git). En SAMSAN, observar al jugador menor. Además, Rafael trae la guía de refuerzo de Science Year 2; con ella se compara lo que cubre «Paper Science» y se planea RB02 (`/lylo-dev:e5-plan`). Por definir con él: con qué tema se empieza, si es el bucle «Hoy» o un juego corto, qué pasa con el jugador mayor y cuál es el tema de control.

**Por corregir en la ficha.** Al planear RB02: `H05`, `H06` y `H08` dicen Maths 1 y Maths 2, y las dos primeras, armarse sobre `repaso.js`; va Science Year 2 en papel, y de ahí solo se reutiliza la lógica (pistas, voz, teclado). El objetivo medible también nombra Maths.

**En pausa.** La Mina, «Atrapa la canasta», «La Pista de la R» y el parque de minijuegos. Sus bocetos y su código no se borran.

## 1. Qué es SAMSAN

Un juego educativo para niños de 6 a 12 años que es una base, no un juego por examen. Los temas salen de las guías totales del año. El orden lo decide Rafael: Science Year 2 se adelantó el 24 nov 2026 y RB02 va por ahí (2 dic 2026). Del material del colegio solo se toman temas y objetivos.

## 2. Qué está publicado

- Portada e información legal (`index.html`, `legal.html`).
- Guías de estudio de los exámenes: English, Español y Social Studies (`guia-*.html`), sobre `guias/comun/`. Vector plano; no usan el motor de papel ni el mundo heredado.
- «Year 2 Maths games» (`maths-y2-repaso-juegos.html`).
- La portada y los juegos de repaso usan todavía el mundo heredado (`assets/mundo/`, `assets/kit.css`, bioma Caverna). No se toca mientras estén publicados; pasarlos a papel sería otro trabajo.
- En GitHub Pages y en https://samsan.pages.dev. Ningún juego de papel está publicado.

El estado y las decisiones de cada guía, de los bocetos y de los juegos heredados están en `docs/referencia/historial-decisiones.md`.

## 3. Decisiones de diseño que siguen

- **Método (28 sep 2026).** Ficha de juego sin código → boceto → prueba de Rafael → solo si pasa, niveles, generador, pruebas completas y publicación. Nada se pule antes. Un boceto parte de `prototipos/maths-plantilla/papel.js`.
- **Validar antes de construir (20 nov 2026).** Se lleva con el marco lylo-dev (perfil Base, Rafael como cliente; ficha en `lylo/proyecto.yml`). Hito HT01: cada niño vuelve solo dos veces en siete días, y una hoja de retención en papel a los 21 días sale mejor en el tema jugado que en el de control. El motor y el editor se adelantaron a esa compuerta por decisión de Rafael; qué juegos se construyen lo sigue decidiendo ella.
- **Control de la retención.** El tema de control no se juega con los niños antes de la hoja de 21 días. Se define de nuevo con RB02; el anterior era Maths 2 (reconocer cantidades hasta 10, en Year 2; sumar positivos y negativos, en Year 6), y mientras no se cambie siguen sin usarse el marco de 10 y el dado.
- **Reglas aprendidas.** Arriba es + y abajo es −; un tipo de botón hace una sola acción; la matemática está en el reto, no escondida en los controles; sin derrota; ningún panel simulado decide la diversión.
- **Agentes.** Sin agentes múltiples, salvo que Rafael lo pida o lo exija un control del marco.

**Pistas.** Escalera de tres peldaños que avanza con cada fallo o con 20 segundos sin acción: acción mínima, figura, ejemplo resuelto parecido.

**Recompensa.** Gemas por tramo completado, sin importar intentos. Sin rachas, sin porcentajes, sin comparar partidas. Cada jugador tiene una base propia que crece con lo que aprende (27 sep 2026): aldea en Year 2, estación espacial en Year 6.

**Dos jugadores, un computador.** Selector de perfil con avatar y tono de piel, sin nombres. Al elegir perfil, una pantalla de asentimiento en lenguaje para niños explica que lo que hacen se queda en ese computador, con opción de no continuar (RC-07). Regalo de una gema al bioma del otro jugador. Exportar e importar progreso a un archivo.

**Créditos y notas legales.** El juego muestra "Diseñado por Rafael De Avila Fadul" en la pantalla de créditos y en el pie del sitio, con aviso de derechos de autor y una página de notas legales: uso educativo gratuito, sin afiliación con ningún colegio, privacidad y licencias de terceros. Es la única excepción al control de anonimato, declarada en `.anonimato.permitidos`.

**Entrada y voz.** Tocar para tomar y tocar para soltar; arrastre opcional. Flechas y Enter en todo. Objetivos de 64 px o más. `SpeechSynthesis` solo con voces locales; sin voz local, texto con ícono.

## 4. Dirección gráfica

Papel y cartón recortado: `docs/direccion-grafica.md` (reglas) y `docs/motor-papel.md` (contrato). La dirección anterior, heredada, está en `docs/referencia/direccion-pixel-art.md`.

## 5. Infraestructura

- SAMSAN es el proyecto R001-P002 de la línea R001 (juegos educativos). Un juego nuevo para los niños entra primero como materia o tema dentro de SAMSAN; solo se abre un R001-P003 si no cabe en la base, y en ese caso copia lo que necesite de SAMSAN. El motor de papel se comparte como copia desde su propio repo (3 dic 2026); lo demás no se comparte.

- Repo público `rafaeldeavilaf/R001-P002-samsan`, con carpeta local del mismo nombre, separado de R001-P001 (Underworks, privado, que nombra a los niños), con historial limpio desde el primer commit (27 sep 2026). Sitio en https://rafaeldeavilaf.github.io/R001-P002-samsan/. El sitio anterior (`Cycle_test`) está apagado. Los commits de este repo usan como autor el crédito y el correo noreply de GitHub. Publicación por GitHub Actions: cada push regenera datos, construye, corre pruebas, anonimato y prueba de grises, y solo publica si todo pasa.
- Lista de nombres a vigilar fuera del repo: `.anonimato.local` (ignorado) y secreto `ANONIMATO_NOMBRES`. Solo nombres completos y apodos exactos; nunca fragmentos cortos que choquen con "SAMSAN".
- **Publicar un boceto (4 nov 2026).** Un boceto de `prototipos/` se publica solo si su cabecera declara `// publicar: true`; `tools/build.py` escribe `<carpeta>-<nombre>.html` en la raíz y `tools/harness.js` espera exactamente portada, `legal.html`, las guías y esos bocetos.
- **Cloudflare Pages (4 nov 2026).** Además de GitHub Pages, el sitio se publica en https://samsan.pages.dev (proyecto `samsan`, rama `main`), una dirección sin el nombre de Rafael. Cloudflare no reconstruye: copia los `.html` de la raíz (ya construidos y verificados) a `public/` con `mkdir -p public && cp ./*.html public/` y publica esa carpeta. La app Cloudflare Workers and Pages de GitHub solo tiene acceso a este repo y a R001-P004. El juego de repaso queda en https://samsan.pages.dev/maths-y2-repaso-juegos.
- USD 0 al mes.
- Los resultados con los niños van en `privado/`, que git ignora. Aquí solo queda la decisión que salga de ellos.

## 6. Motor de papel

**Motor de papel (1 dic 2026, decisión de Rafael).** Rafael decidió construir el motor de papel completo antes de la compuerta HT01, que lo dejaba para después. La validación con los niños sigue pendiente y sigue siendo lo que decide qué juegos se construyen; el motor solo deja lista la herramienta.
- **Dónde vive.** El papel deja de ser boceto y pasa a motor: `assets/papel/`. `papel.js` (núcleo) y `piezas.js` (catálogo) se movieron allí desde `prototipos/comun/`; ninguna página publicada cambió.
- **Contrato.** `docs/motor-papel.md`: reglas comunes, presupuesto de rendimiento y la API de cada módulo. Lo fino queda en la cabecera de cada archivo.
- **Módulos.** Todo cuelga de `window.SAMSAN_PAPEL`:
  - `reloj.js`: un solo bucle de cuadros para todo el motor; se duerme cuando nadie lo pide.
  - `papel.js`: además de las piezas, sombras que se separan al levantar una pieza, precalentado por tandas y tope de memoria.
  - `calidad.js`: tres niveles (bajo, medio, alto), prueba de arranque de menos de un segundo y vigilancia que solo baja.
  - `anim.js`: interpolación, secuencias y los gestos del papel (levantar, posar, volver, sacudir, voltear, latir, flotar).
  - `escena.js`: un lienzo con nodos, capas y cámara, que dibuja solo cuando algo cambia y lleva un espejo de botones HTML para toque, teclado y lectores de pantalla.
  - `entrada.js`: arrastrar, tocar y tocar, y teclado, siempre las tres; soltar mal sacude y devuelve, sin castigo.
  - `particulas.js`: confeti, recortes, destellos y lluvia de papel, con reserva fija.
  - `titere.js`: personajes articulados; trae el muñeco de cartón aprobado y títeres simples para los animales del catálogo.
  - `diorama.js`: mundo por capas con parallax; trae una aldea y una estación hechas solo con el catálogo.
  - `interfaz.js`: botones, paneles, barra, globos, gemas y pasos con aspecto de papel, en HTML con contraste AA.
- **Cómo se usa.** Un boceto pide el motor entero con `// usa: motor-papel`; `// usa: papel` sigue trayendo solo núcleo y catálogo. `python3 tools/build.py --boceto <carpeta>/<nombre>` construye un solo boceto en `_local/`.
- **Cómo se prueba.**
  - `node tools/verify_papel.js` corre en Actions: una prueba por módulo en jsdom, con un Canvas falso que anota cada dibujo (`tools/papel/banco.js`).
  - `python3 tools/verify_papel_motor.py` corre a mano en Chrome real: zonas de toque, contraste, FPS con la CPU frenada ×6 y hoja de contacto, con su control negativo.
- **Cómo se construyó.** Con varios agentes en paralelo, un módulo cada uno, y un revisor independiente por módulo. Es una excepción, pedida por Rafael para este día, a la regla del 28 sep de no usar agentes múltiples.
- **Primeros usos (bocetos, solo en `_local/`).**
  - Sala de demostración: `prototipos/maths-papel/sala.js`, siete secciones y un picnic que junta todo.
  - Plantilla de arranque: `prototipos/maths-plantilla/papel.js`; la receta está en el contrato.
  - Family Album portado a la escena (`prototipos/comun/destinos-escena.js` y `family-album-escena.js`), con su verificador en Chrome real y control negativo. Portar un boceto de destinos es cambiar su línea `// usa:`. El original no cambia, salvo el «An» corregido en su mensaje de acierto.
- **Lo que falta medir.** Todo el rendimiento se midió en Chrome con la CPU frenada, que no frena el procesador gráfico. Los umbrales de `calidad.js` (que ahora mira también el tiempo de CPU por cuadro) no se han probado en un teléfono de entrada real.
- **Decisiones de Rafael pendientes.** `C.nave`, que se lee como una flecha; las sombras del picnic, nítidas o difusas. Y si el arrastre en papel se siente mejor que la versión DOM del álbum.
- **Estado.** En `main` desde el commit `051a53f` (2 dic 2026), con Actions en verde. Los bocetos del motor se construyen solo en `_local/` y no se publican.

## 7. Editor de personajes

**Editor de personajes (2 dic 2026, decisión de Rafael).** Un editor local, solo para él, que arma personajes sobre un esqueleto (persona, cuatro patas, criatura y objeto con cara), con piezas de catálogo ajustables, y los exporta como JSON a los juegos que usan el motor de papel. Se adelanta a la compuerta HT01, como el motor. Tope: 20 h. Sin agentes múltiples. Levanta «sin caras nuevas», solo para el repertorio revisado de `cara.js` y `rasgos.js`.
- **Etapas, con parada en cada una:** 1 lámina de caras; 2 cara viva y objeto; 3 persona y JSON (`rasgos.js`, `personaje.js`, directiva `// personajes:` del build); 4 editor; 5 cuatro patas y criatura.
- **Decidido en la lámina** (`prototipos/maths-personajes/lamina.js`): estilo de ojos «recorte redondo» por defecto; «piensa» con la mano en la barbilla; manos más cerca del brazo, sin broche; «concentrado» con cejas menos bajas y sonrisa leve. El repertorio de expresiones se revisa más adelante.
- **Avance:** etapas 1 a 4 cerradas (la 4, el 2 dic 2026, con un personaje exportado del editor y visto en el elenco); la 5 construida; Rafael la deja así el 2 dic 2026 y el editor se mejora en otra versión. Etapa 5: esqueletos `cuadrupedo` y `criatura` en `personaje.js`, sus rasgos en `rasgos.js`, los cuatro cuerpos en el editor y tres personajes más (`canelo`, `tuerca`, `gomi`). Etapa 4: `prototipos/maths-personajes/editor.js`, con seis pestañas, vista viva, deshacer, azar, exportar e importar; lo prueba `tools/verify_maths_personajes_editor.py`. Etapa 3: catálogo de 54 rasgos, 19 peinados, los 12 tonos de piel del juego, esqueletos persona y objeto con proporciones, personajes en JSON y tres de ejemplo (`pompon`, `chispa`, `rebote`) y uno exportado del editor (`terron`, al azar, 2 dic 2026) vivos en `prototipos/maths-personajes/elenco.js`. `cara.js` en el motor; el muñeco y una pelota vivos en la sala. Las manos más cerca van solo en el muñeco con cara: `C.muneco` y el de Paper Pal no cambian.
- **Uniones (2 dic 2026, aprobado por Rafael):** al armar el primer personaje se vieron piezas sueltas. Las personas quedan unidas en todas las poses y proporciones, el bolsillo del peto lleva costura, la bufanda sigue el cuello y las piernas se abren bajo un torso ancho. El muñeco de `titere.js` no cambió.
- **Para otra versión (2 dic 2026, Rafael):** manchas de la roca del color de la roca y lejos de la boca; gorros más arriba en los objetos, para que las cejas no los toquen; que el azar elija colores que contrasten; codos (hoy «piensa» cruza el cuello); el vestido, más vestido.

## 8. Paper Science (2 dic 2026)

Rafael pidió rehacer Science Year 2 sobre el motor, con todos los temas. Es un boceto local: `prototipos/science-y2-mundo/paper-science.js`.

- **Un mapa con seis lugares**, uno por tema de la guía: Body parts, Stages of life, Animals and babies, Healthy habits, Materials y Habitats. Cuatro rondas en cada uno y una gema por ronda.
- **Con el motor:** escenografía por capas, personajes vivos (Paper Pal, la misma persona en seis edades, mamás y crías), un guía robot que reacciona, y tres formas de jugar: arrastrar, tocar y tocar, y teclado. Los materiales se prueban y el objeto muestra lo que pasa.
- **Contenido:** los retos de los bocetos anteriores. Cambios: el camello guarda grasa, no agua, en la joroba; las pistas de la tarde dicen «School is over»; la ronda de flotar tiene seis retos sin repetir. Tras la primera prueba de Rafael (2 dic): el bebé va envuelto en su cuna, el toddler lleva los brazos arriba, gatear deja de ser pista del toddler y las pistas de hábitos tienen una sola carta posible.
- **Catálogo:** seis rasgos nuevos (`pico`, `picoPato`, `crestaRoja`, `piernaBermuda`, `bultoManta`, `cuna`).
- **Verificación:** `python3 tools/verify_science_y2_mundo.py` juega cada reto mal y bien, en computador y celular, con las respuestas escritas aparte y copias rotas.
- **Prueba de Rafael (3 dic 2026):** aprobado como prototipo; el jugador menor lo está usando.
- **Falta:** sus resultados, la guía de refuerzo, una revisión independiente de exactitud y un teléfono real. Sin generador ni publicación.

## 9. Preguntas abiertas

- `C.nave` se lee como una flecha; las sombras del picnic, nítidas o difusas; y si el arrastre en papel se siente mejor que la versión DOM de Family Album.

## 10. Historial

`docs/referencia/historial-decisiones.md` guarda completo lo anterior: defectos resueltos, etapas 0 a 4, La Mina y sus prototipos, parque, serie de repaso, Science Year 2, guías, RB01 y catálogo de papel.
