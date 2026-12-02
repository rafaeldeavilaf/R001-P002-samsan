---
name: nuevo-tema
description: Construye un tema del colegio sobre la base de SAMSAN, desde la ficha del tema hasta el enlace publicado, en cualquier materia (Maths, Science, English, Español u otra). Úsala siempre que Rafael traiga una guía, un correo del colegio, fotos de tareas o una ficha en docs/temas/, pida niveles para un tema nuevo, o pida migrar un juego viejo a la base, aunque no diga "tema" ni "skill".
---

# Nuevo tema

Un tema es una ficha en `docs/temas/`, un boceto en `prototipos/` sobre el **motor de papel** y, solo si el boceto pasa la prueba de Rafael, un generador en `tools/gen/` con sus pruebas. El motor se cambia solo de forma aditiva (`docs/motor-papel.md`, sección 5).

Antes de empezar lee `docs/decisiones-vigentes.md`, §0 Hoy. Si algo de esta skill lo contradice, gana §0.

Sigue los pasos en orden. No saltes los pasos 4 y 5: sin ellos se vuelve a construir un examen con dibujitos. Cinco núcleos de La Mina se rechazaron por construir primero y probar después.

## 1. Partir de la ficha

Si existe `docs/temas/<materia>-<tema>.md`, léela completa y úsala como contrato. Si no existe, escríbela primero con el formato de `docs/temas/maths-y6-la-mina.md` y pídele a Rafael que la apruebe antes de escribir código. La ficha termina con la lista de piezas del paso 7, que se llena cuando el boceto pasa la prueba.

Del material del colegio solo salen objetivos de aprendizaje. No copies enunciados, ejercicios, contextos, nombres ni respuestas. Las fotos de tareas nunca entran al repo; si traen respuestas de un niño, pueden estar mal y nunca se usan como correctas.

## 2. Errores típicos

Uno o dos por objetivo, propios del tema. Marca uno como eje. De ellos salen los distractores del ítem pictórico y el error visible.

## 3. Jugador

Year 1 a 3: 8 ítems por nivel, instrucciones con voz, respuesta sin depender de leer. Year 4 a 6: 12 ítems por nivel.

## 4. Reto de juego y boceto (con compuertas de Rafael)

Antes de escenas, generador o arte:

1. **Ficha de juego, sin código.** Una sección al principio de la ficha del tema:
   - el verbo;
   - qué hace difícil el reto además de la cuenta (tiempo, espacio, elegir bajo presión);
   - cómo son los primeros 30 segundos;
   - por qué se repite;
   - dónde la matemática es la mecánica y no un control escondido;
   - un juego de referencia del jugador (el mayor juega Minecraft, Fortnite y Rocket League).

   **Compuerta:** Rafael la aprueba o la corta.
2. **Un boceto de papel.** Copia `prototipos/maths-plantilla/papel.js` a `prototipos/<materia>-<tema>/<nombre>.js`:
   - piezas del catálogo, sin dibujar piezas nuevas ni generador;
   - el nivel escrito a mano;
   - tope de 1 h.

   La plantilla usa el motor de papel (`// usa: motor-papel`): escena, piezas del catálogo, tomar y soltar con ratón, dedo y teclado, gesto de acierto, gema y limpieza. Antes lee `docs/motor-papel.md` (reglas, presupuesto y la «Receta: un boceto con el motor»). Se construye solo con `python tools/build.py --boceto <carpeta>/<nombre>`.

   Pruebas: `python3 tools/build.py && node tools/humo_prototipos.js` (el humo corre en jsdom: solo prueba que el JS carga, no el diseño) **y** la verificación en Chrome real, `python3 tools/verify_<materia>_<tema>.py`, escrita sobre `tools/boceto_verif.py` (ver `tools/verify_science_y2_body_parts.py`):
   - zonas de toque de 44 px o más (para un niño de 6 a 7 años, lo ideal es ~76 px);
   - todas las zonas y el tendedero a la vista sin scroll en 1366×768 y 390×844;
   - cada objeto o respuesta donde debe quedar, con relaciones espaciales escritas **aparte** de los datos del boceto (si se comparan contra los mismos datos, un error de posición pasa);
   - un error y un acierto de cada reto, con ratón, dedo (toque y arrastre) y teclado;
   - una hoja de contacto por perfil que se MIRA ENTERA antes de dársela a Rafael;
   - un control negativo: una copia rota a propósito que la prueba debe rechazar. Si no la rechaza, la prueba no mira.
   Los objetos del boceto no son emoji del sistema (cambian entre aparatos): se dibujan por código (SVG) o con Twemoji.
3. **Prueba de Rafael.** Él (y si puede, el jugador) lo juega 3 minutos:
   - ¿se entiende sin leer instrucciones?
   - ¿pide otra ronda?

   **Compuerta:** si no pasa, una corrección o se descarta. Nada se pule antes.

Reglas de diseño aprendidas:
- Arriba es + y abajo es − (también la profundidad).
- Un tipo de botón hace una sola acción.
- Sin derrota: chocar o fallar detiene, no castiga.
- Nunca un panel simulado decide si algo es divertido.

## 5. Verbo de cada nivel

| El niño debe | Verbo | Ejemplos |
|---|---|---|
| completar una cantidad o igualarla | llenar | cajón, recipiente hasta una medida, balanza |
| ubicar o mover un valor en una escala | mover en la recta | recta numérica, regla |
| poner cosas en orden | ordenar | ciclo del agua, pasos de un relato, orden de una oración |
| emparejar, clasificar o rotular | asignar | seres vivos por grupo, partes de una planta |
| producir bajo una regla | construir | ecuación, circuito, diálogo |

Se arman con `escena.js` y `entrada.js` del motor de papel; para llevar cosas a su lugar, `prototipos/comun/destinos-escena.js`.

Prueba: si el nivel se puede jugar igual con cuatro botones, el verbo está mal.

Si ningún verbo sirve, no inventes uno en silencio: detente y explícale a Rafael qué falta, con horas estimadas.

## 6. Estructura del nivel

- Cada reto lleva una consecuencia visible: predecir, observar y explicar.
- Primer ítem medio resuelto con una sola acción posible; la regla se nombra después.
- De lo concreto (se manipula) a lo abstracto (formato del cuaderno, con teclado numérico cuando aplica).
- Repaso de lo anterior y un reto de producción al final.
- La pista gráfica desaparece al final. Un jefe, si lo hay, combina verbos ya vistos y no se gana adivinando.
- Error visible definido para cada verbo usado; sin derrota ni puntaje.

## 7. Piezas y personajes

Solo cuando el boceto pasó la prueba de Rafael. Contextos, personajes y textos originales, escritos en el generador, nunca en el motor.

Agrega a la ficha una sección «Lista de piezas», con una fila por pieza: dónde se usa, si ya existe en el catálogo (`C.categorias` de `assets/papel/piezas.js`) o en `assets/papel/personajes/`, o si es nueva.

1. **Reutiliza primero.** Hay unas 250 piezas con nombre en inglés y personajes en JSON.
2. **Una pieza nueva** se dibuja por código en el catálogo, con su prueba. No se generan imágenes.
3. **Un personaje nuevo** se arma en el editor local y entra como `.json`.
4. Todo lo nuevo pasa por la skill `revision-contenido-infantil`.
5. **Compuerta:** Rafael aprueba la lista, con horas, antes de dibujar.

## 8. Generador

Escribe `tools/gen/<materia>_<tema>.py` sobre `tools/gen/samsan_gen.py`. Valida con `assert`:

- ids y enunciados únicos;
- cada variante declara su solución y esa solución satisface la regla de su escena;
- una sola respuesta correcta donde aplica;
- los distractores incluyen el error eje donde aplica;
- ningún valor sale del rango del instrumento;
- ningún texto coincide con la lista de anonimato.

## 9. Construir y verificar

Corre la definición de terminado de `CLAUDE.md`. Escribe `tools/verify_<materia>_<tema>.js`: juega cada nivel con la solución declarada y con una incorrecta, con ratón, táctil simulado y teclado, y toma capturas en 1366×768 y 390×844.

## 10. Entregar

Resume a Rafael en español, sin tecnicismos innecesarios:

- niveles construidos y verbo de cada uno;
- piezas del catálogo usadas y piezas nuevas;
- horas usadas contra la estimación de la ficha;
- lo que no se pudo hacer y por qué;
- las tres señales para observar al niño: vuelve solo dos veces en siete días, dónde deja de jugar, y si puede inventar un reto parecido y resolverlo.

Actualiza `docs/decisiones-vigentes.md` en el mismo commit. Publica solo si Rafael lo confirma.
