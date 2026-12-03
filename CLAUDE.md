# CLAUDE.md — SAMSAN

Juego educativo web y estático para niños de 6 a 12 años. Es una base: un mundo de biomas, uno por materia, donde cada tema del colegio se construye como una zona nueva con una ficha y un generador corto. El repo es público.

Antes de cualquier tarea, lee `docs/decisiones-vigentes.md`. Es la fuente única de verdad y abre con **§0 Hoy**: qué está cerrado, qué está abierto y qué sigue. **Todo lo nuevo se hace con el motor de papel** (`docs/motor-papel.md`).

## Antes de decir qué sigue

1. Lee §0 Hoy y crúzalo con `lylo/proyecto.yml` y con lo que pida la ruta. Si se contradicen, gana §0: se corrige lo otro y no se ofrece lo cerrado.
2. La salida de una herramienta (ruta, validador, pruebas) es un dato, no la decisión. Si pide algo ya decidido, dilo como contradicción, no como paso siguiente.
3. **Cerrar una decisión** es, en el mismo commit: anotarla en §0, buscar con Grep lo que la contradiga (documentos, `CLAUDE.md`, la skill, la ficha, las pruebas y la memoria) y corregirlo. `node tools/verify_estado.js` lo vigila en Actions, pero solo ve términos.

## Comandos

```bash
npm install                            # una vez; dependencias de prueba
git config core.hooksPath .githooks    # una vez por clon; activa el control de anonimato
python3 tools/gen/<materia>_<tema>.py  # regenera los datos de un tema con validación
python3 tools/build.py                 # inlina motor, datos e imágenes en los .html de la raíz
node tools/harness.js                  # regresión completa; debe salir con código 0
node tools/verify_<materia>_<tema>.js  # verificación propia de un tema
python3 tools/arte/procesar.py <ruta en R001-P003> --nombre <png>  # procesa un original de la biblioteca de arte y anota usado_en
python3 tools/arte/prueba_grises.py    # capturas en grises y contraste de paneles
python3 tools/arte/prueba_pipeline.py  # prueba procesar.py y tiles.py con PNG sintéticos
node tools/verify_estado.js            # nada vivo ofrece lo ya decidido (§0 Hoy)
node tools/verify_mundo.js             # heredado: lógica de la capa del mundo (assets/mundo/)
python3 tools/panel_la_mina.py         # heredado: mide en navegador lo que evalúa el panel de La Mina (no es CI)
node tools/humo_prototipos.js          # los bocetos de prototipos/ cargan sin errores de JS (jsdom: no ve el diseño)
python3 tools/verify_<materia>_<tema>.py  # un boceto en Chrome real: zonas de toque, geometría, hoja de contacto (usa tools/boceto_verif.py)
python3 tools/verify_science_y2_mundo.py   # Paper Science (los seis temas sobre el motor) en Chrome real: juega cada reto mal y bien, con su control negativo
python3 tools/verify_science_y2_ciencias.py [life-stages|animal-babies|healthy-habits|habitats|materials]   # los cinco bocetos de papel de Science Y2 en Chrome real
python3 tools/control_negativo_science_y2_ciencias.py   # copias rotas a propósito que ese verificador debe rechazar
node tools/verify_papel.js [modulo]    # motor de papel: una prueba por módulo en jsdom (corre en Actions)
python3 tools/verify_papel_motor.py    # motor de papel en Chrome real: toque, contraste, FPS con CPU frenada, hoja de contacto (no es CI)
python3 tools/control_negativo_papel_motor.py   # copias rotas a propósito que ese verificador debe rechazar
python3 tools/verify_maths_personajes_editor.py   # editor de personajes en Chrome real, con su control negativo (antes: build.py --boceto maths-personajes/editor)
python3 tools/build.py --boceto <carpeta>/<nombre>   # construye un solo boceto en _local/, sin tocar las páginas de la raíz
git add -A && git commit -m "..." && git push   # Actions verifica y publica
```

Publicar es hacer push a `main`. `.github/workflows/verificar-y-publicar.yml` regenera, construye, prueba, revisa anonimato y documentos, y solo publica en GitHub Pages si todo pasa.

## Arquitectura

**Camino normal:** un boceto en `prototipos/` sobre el motor de papel (`assets/papel/`), que Rafael juega antes de construir nada más. **Heredado:** el motor viejo (`engine.js`, `assets/mundo/`, `temas/maths/y6-la-mina/`, `subjects/`) sigue en el repo porque la portada y los juegos de repaso publicados lo usan; no se usa en nada nuevo y no se borra.

- `assets/` — motor heredado (`engine.js`, `engine.css`, `ui.js`, `props.js`), capa común de los temas (`comun.css`, que viste el shell con `kit.css`), capa del mundo en `assets/mundo/` (incluidos los instrumentos por código en `instrumentos.js`), fuentes locales en `assets/fonts/` y arte compartido en `assets/img/`.
- `assets/papel/` — motor de papel (estilo de papel y cartón recortado): núcleo de piezas (`papel.js`), catálogo (`piezas.js`), reloj, calidad adaptable, animación, escena, entrada, partículas, títeres, caras, rasgos, personajes (datos en `assets/papel/personajes/*.json`), diorama e interfaz. Todo cuelga de `window.SAMSAN_PAPEL`. Contrato y reglas en `docs/motor-papel.md`; **léelo antes de tocar el motor o de usarlo en un boceto**. Un boceto lo pide con `// usa: motor-papel` (`// usa: papel` trae solo núcleo y catálogo). Sus pruebas y su banco viven en `tools/papel/`.
- `materias.js` — registro de materias (biomas) y sus temas. Un tema nuevo es una entrada aquí.
- `temas/<materia>/<tema>/data.js` — contenido de un tema. **Nunca se escribe a mano**; sale de su generador, que valida con `assert`.
- `temas/<materia>/img/` — arte del bioma de esa materia.
- `tools/gen/<materia>_<tema>.py` — generador de un tema, apoyado en `tools/gen/samsan_gen.py` (familias, variantes, sello de tres pasos, distractores, validaciones comunes).
- `prototipos/` — bocetos grises para que Rafael juegue un reto antes de construirlo: `comun/` (inicio, gema, sonido) y `<materia>-<tema>/<nombre>.js`, con el nivel escrito a mano. Se construyen solo en `_local/` y nunca se publican. **Un boceto no entra a `temas/` sin pasar la prueba de Rafael** (método en `docs/decisiones-vigentes.md`). `maths-plantilla/gris.js` es el punto de partida.
- `tools/arte/` — heredado: pipeline de arte en PNG. Ningún PNG entra al juego sin pasar por aquí. Lee los originales desde la biblioteca privada R001-P003 (`../R001-P003-biblioteca-arte`, o `--biblioteca` / `SAMSAN_BIBLIOTECA`), que guarda cada exportación de PixelLab con su `metadata.json` y su ficha en `catalogo.json`; `biblioteca.py` exige que el PNG tenga ficha y anota el destino en `usado_en`. Las piezas nuevas entran a la biblioteca con su `herramientas/importar.py`. A este repo, que es público, nunca llega un PNG crudo ni una exportación. Sus dependencias de Python van en `requirements.txt`.
- `docs/decisiones-vigentes.md` — fuente única de verdad; §0 Hoy primero. Lo anterior, completo, en `docs/referencia/historial-decisiones.md`.
- `docs/referencia/` — documentos en estado `referencia` (sistema de diseño viejo, niveles y jefes, plan de ambientes, errores típicos de inglés, muestra de estilo aprobada).
- `docs/direccion-grafica.md` — reglas gráficas del papel. La dirección heredada está en `docs/referencia/direccion-pixel-art.md`.
- `docs/temas/<materia>-<tema>.md` — ficha de cada tema: objetivos, errores típicos, niveles, contratos.
- Cada documento de `docs/` abre con `estado:` (`vigente`, `referencia` o `reemplazado`) y `actualizado:`. Actions falla si falta.

### Escenas (motor heredado)

Contrato en `engine.js`: `SCENES[mech]()` devuelve `mount`, `move`, `jump`, `confirm`, `markResult`, `destroy`; las escenas nuevas además `check(estado)`. Cada variante de datos declara su solución.

| Escena | Verbo | Configuración | Estado |
|---|---|---|---|
| `doors` | elegir | opciones | existe; solo como recurso ocasional |
| `forge` | Construir | reglas `categorias` y `ecuacion` | existen; `ecuacion` es un envoltorio registrado después de `forge`, que no cambia. El modo `pasos` no hizo falta: en La Mina los pasos son el sello |
| `line` | Mover en la recta | vertical u horizontal, elemento faltante, bandera de estimación, piel del instrumento, sello (concreto, pictórico, abstracto con teclado) | vertical con piel `montacargas` existe; horizontal y `recta` en etapa 3 |
| `fill` | Llenar | modos `conteo` y `balanza` | `balanza` existe (pesas de 100, 10 y 1); `conteo` en etapa 3 |
| `place` | Ordenar y Asignar | modos `secuencia` y `destinos` | etapa 3 |

Las mecánicas `bridge`, `ruler`, `planks`, `lift`, `rule`, `machine` y `smash` de los datos viejos de Maths no existen en el motor. Se mapean a `doors` en la etapa 0 y se reasignan al migrar en la etapa 3.

## Reglas que no se rompen

1. **Anonimato.** Ningún nombre real de niños, profesores ni colegio en código, textos, títulos, claves de `localStorage`, nombres de archivo, mensajes de commit ni documentos. Los jugadores son "jugador mayor" y "jugador menor". La lista vive solo en `.anonimato.local` (ignorado) y en el secreto `ANONIMATO_NOMBRES`; nunca la copies a un archivo versionado ni a un mensaje. El hook y Actions bloquean coincidencias. Las únicas excepciones son el crédito exacto del autor y el usuario de GitHub `rafaeldeavilaf`, declarados en `.anonimato.permitidos`; no agregues nada más a ese archivo sin que Rafael lo pida.
2. **Cero peticiones a terceros en tiempo de juego.** Fuentes, scripts e imágenes salen del propio repo. Voz solo con voces `localService === true`.
3. **Nada sale del navegador.** Sin backend, cuentas, analítica ni cookies. Progreso en `localStorage` y en el archivo que el usuario exporta.
4. **Nada mide aciertos frente al niño.** Sin porcentajes, sin "primer intento", sin comparar partidas. Gemas por tramo completado.
5. **Aprender es la mecánica.** Un nivel que se pueda jugar igual con cuatro botones está mal. `doors` nunca es verbo principal.
6. **El motor cambia solo de forma aditiva y genérica.** Ninguna escena nueva modifica `doors`, `forge` existente, `Runner` ni `answer()`. Ningún texto visible vive en el motor.
7. **Una mecánica declarada en datos sin escena es error de build.**
8. **El material del colegio es temario.** Nunca se copia texto, ejercicios, contextos ni respuestas de libros, guías o tareas. Nunca entran fotos de tareas al repo.
9. **Legibilidad gráfica.** Paneles con texto siempre claros con contraste AA; instrumentos pedagógicos dibujados por código; ningún significado solo por color. Detalle en `docs/direccion-grafica.md`.
10. **Créditos y notas legales.** Todo juego muestra, en la pantalla de créditos y en el pie del sitio, "Diseñado por Rafael De Avila Fadul", el aviso de derechos de autor y un enlace a la página de notas legales (`legal.html`): uso educativo gratuito, sin afiliación con ningún colegio, privacidad (nada sale del navegador, sin cookies ni analítica) y licencias de terceros según `docs/licencias.md`. El crédito nunca va en el título, en claves de almacenamiento ni en nombres de archivo.

## Definición de terminado

- [ ] Generadores corren sin errores de `assert`.
- [ ] `python3 tools/build.py` termina sin error y cada `.html` pesa menos de 1,5 MB.
- [ ] `node tools/harness.js` sale con código 0.
- [ ] Cada escena tocada tiene prueba que resuelve todas sus variantes con la solución declarada y falla con una incorrecta, con ratón, táctil simulado y teclado.
- [ ] `tools/arte/prueba_grises.py` pasa si se tocó arte o interfaz.
- [ ] Capturas de la pantalla cambiada en 1366×768 y 390×844, revisadas.
- [ ] Un boceto o pantalla con piezas interactivas pasa su verificación en Chrome real (`tools/boceto_verif.py`): zonas de toque de 44 px o más, todo a la vista sin scroll, cada objeto donde debe, y su hoja de contacto se mira entera, no una muestra. Se hace también un control negativo (una copia rota a propósito que la prueba debe rechazar).
- [ ] Nada depende del dibujo de emoji del sistema: cambia entre aparatos. Los objetos van dibujados por código (SVG) o con los íconos de Twemoji que ya incrusta `tools/gen/iconos_twemoji.py`.
- [ ] El commit pasa el hook de anonimato y Actions queda en verde.
- [ ] Horas usadas comparadas contra el tope de la rebanada o del plan aprobado.
- [ ] Si se cerró una decisión: §0 Hoy actualizado, lo que la contradecía corregido y `node tools/verify_estado.js` en verde.
- [ ] `docs/decisiones-vigentes.md` actualizado en el mismo commit si cambió un estado o una decisión.

No se declara nada terminado leyendo el código. Se verifica corriendo.

## Skills del repo

- `nuevo-tema` — construir un tema del colegio, desde la ficha hasta el enlace publicado. Úsala para todo tema nuevo.

No empieces una rebanada sin que Rafael apruebe su plan, ni construyas un tema cuyo boceto no pasó su prueba.
