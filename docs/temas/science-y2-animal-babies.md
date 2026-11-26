---
estado: vigente
actualizado: 2026-11-25
descripcion: Ficha del tema Science Y2 (Animals and their babies) y de su juego "Night Barn". Compuerta 1 aprobada; boceto de papel hecho, a la espera de la prueba de Rafael.
materia: science
tema: y2-animal-babies
jugador: menor (Year 2, 6 a 7 años)
---

# Ficha de tema — Science Y2 · Animals and their babies

Regla 8: solo salen objetivos. La guía total de Year 2 (leída el 24 nov 2026) dice únicamente «Animals and their babies». No se copia nada del colegio; los pares y las pistas son propios.

## Decisiones abiertas para Rafael

1. **Animales con cara.** En la biblioteca de papel el sol y la luna no llevan cara, para evitar lecturas ambiguas. Un animal sin ojos no se reconoce. Propongo ojos de dos puntos negros y nada más (sin boca dibujada, sin expresiones). ¿Lo apruebas?
2. **Ocho pares de granja.** cow–calf, hen–chick, dog–puppy, cat–kitten, sheep–lamb, horse–foal, duck–duckling, pig–piglet. Son los que un niño de Year 2 conoce y que el idioma nombra distinto. Quedan fuera los que cambian de forma (rana y renacuajo, mariposa y oruga): son del ciclo de vida, que el colegio trabaja en English («animal lifecycles»). ¿Los dejo para el tema de English, o los sumo como una quinta ronda?
3. **Sonidos.** No usar sonidos de animales: las voces locales los leen mal («moo» suena distinto en cada voz). Las pistas son palabras.

## 1. Objetivos de aprendizaje

1. Nombrar en inglés al bebé de cada animal de granja: calf, chick, puppy, kitten, lamb, foal, duckling, piglet.
2. Emparejar cada bebé con su mamá o papá (cow–calf, hen–chick…).
3. Reconocer que el bebé se parece a su madre (patas, orejas, plumas) y qué necesita (leche, calor, comida, su madre).
4. Decir y escribir la palabra de cada bebé (rotular).

## 2. Errores típicos

| Id | Error | Ejemplo | Dónde se trabaja |
|---|---|---|---|
| E1, eje | Llamar al bebé con el nombre de su madre | «a small cow» en vez de calf | Rondas 1 a 3 |
| E2 | Emparejar por tamaño o color, no por especie | el puppy blanco con la sheep blanca | Rondas 1 y 2 |
| E3 | Confundir bebés con nombre parecido | lamb y calf; chick y duckling | Rondas 2 y 3 |
| E4 | Escribir la palabra mal | «chiken», «kiten», «puppy» con una «p» | Ronda 3 |

## 3. Ficha de juego: «Night Barn»

| Campo | Contenido |
|---|---|
| Verbo | Llevar a casa. De noche en el establo, los bebés se salieron de su sitio. El niño lleva cada bebé con su mamá. Es `place` modo `destinos`: el destino es el animal grande. Una acción: arrastrar el bebé hasta su mamá. |
| Qué pasa | El establo de papel tiene a los animales grandes en fila, dormidos. Los bebés están sueltos en el piso. La voz dice «The lamb is cold. Take it to its mom.» y el niño lleva al lamb hasta la sheep; la mamá se despierta y lo cobija. |
| La regla es la mecánica | La pista nombra al bebé en inglés, no al animal: hay que saber que lamb es de la sheep. El bebé solo se queda con su mamá; con otra, vuelve a su sitio. |
| Qué lo hace difícil | Los bebés se parecen entre sí y hay un animal de más sin bebé. Desde la ronda 2 la voz solo dice el nombre del bebé. En la ronda 3 hay que ubicar la palabra. |
| Si te equivocas | Sin derrota, sin nota. El bebé no se queda con la otra mamá, vuelve al piso, la voz repite su nombre y su mamá parpadea una vez. |
| Primeros 30 segundos | 1. Medio resuelto: tres animales grandes, un bebé suelto, su mamá despierta; la voz dice «Puppy». 2. Dos bebés. 3. Tres, la mamá no brilla. La regla se nombra después: «A puppy is a baby dog.» |
| Por qué se repite | Cada bebé que llega a casa se acuesta y el establo se ilumina un poco más. Gema por ronda terminada. Sin puntaje, sin intentos, sin comparar partidas (regla 4). |
| Referencia | Los juegos de parejas de animales de granja de los libros de cartón. Nada copiado de un juego existente. |

Year 2: voz en inglés con voces locales; objetos de 64 px o más; la única lectura que se pide es la de la propia palabra.

### Progresión

1. **Take it home.** Tres animales grandes, bebé con su nombre dicho por voz. 8 retos.
2. **Whose baby?** Cuatro grandes (uno de más), la voz solo dice el nombre del bebé. 8 retos.
3. **Label the babies.** Se arrastra la tarjeta con la palabra al bebé. 8 retos.
4. **Jefe: «The big storm».** Llegan tres bebés a la vez; la voz da tres pistas seguidas y el niño los lleva a su mamá en orden. 3 retos de 3 pasos.

Sello: concreto (llevar el bebé), pictórico (ve a la mamá iluminada y elige la tarjeta) y abstracto (rotular).

## 4. Banco de contenido propio

| Mamá o papá | Bebé | Pista que dice la voz (original) |
|---|---|---|
| cow | calf | The calf wants milk. |
| hen | chick | The chick is cold. |
| dog | puppy | The puppy is lost. |
| cat | kitten | The kitten is sleepy. |
| sheep | lamb | The lamb is cold. |
| horse | foal | The foal is hungry. |
| duck | duckling | The duckling wants its mom. |
| pig | piglet | The piglet is in the mud. |

## 5. Contratos con la base

| Pieza | Qué hace falta | Horas |
|---|---|---|
| Escena | Ninguna: `place` dentro del minijuego, igual que Paper Pal. | incluido |
| Voz en inglés y cascarón de papel | Ya existen (`P.vozEn`; el cascarón pasa a `prototipos/comun/`, ver la ficha de Life stages). | 0 |
| Verificación en Chrome real | `verify_science_y2_animal_babies.py` con control negativo. Se mide que cada bebé se reconozca (no se funda con su madre) y que cada caja de toque sea de 44 px o más. | 2,5 |

## 6. Arte

Todo por código, cero PixelLab. Nuevas: 8 animales grandes y 8 bebés (las mismas piezas servirán para Habitats). Cada uno como pictograma plano de papel, con la forma que lo distingue (cuernos, pico, orejas caídas) y dos puntos por ojos. Es el costo mayor del tema. Revisión infantil y de exactitud (nombres del bebé, colores reales de cada animal) al terminar.

## 7. Horas

| Paso | Horas | Tope |
|---|---|---|
| Ficha (esta) | 1 | 1,5 |
| Boceto gris de las rondas 1 y 2 | 1,5 | 2 |
| Rondas 3 y jefe | 2 | 3 |
| Arte de papel (16 animales) | 5 | 7 |
| Verificación, control negativo y capturas | 2,5 | 3 |
| Generador y entrada en `materias.js` | 2 | 2,5 |
| Total | 14 | 19 |

## 8. Estado

**Compuerta 1 aprobada (25 nov 2026, «dale con todas»).** Se tomó lo recomendado: animales con dos puntos negros por ojos y sin boca, los ocho pares de granja (ranas y mariposas quedan para el tema de ciclos de vida de English) y pistas en palabras, sin sonidos de animales. **Si Rafael prefiere animales sin ojos, es cambiar `AN_OJO` y la función `ojos` de `C.animal`.**

**Boceto de papel hecho (25 nov 2026):** `prototipos/science-y2-animal-babies/night-barn.js` sobre `prototipos/comun/destinos.js`. Los 16 animales (ocho mamás y ocho crías) salen de `C.animal` en la biblioteca de papel (categoría `cienciasAnimales`). Cuatro rondas de 8, 8, 8 y 3 retos con jefe de 3 pasos. Se verifica con `python3 tools/verify_science_y2_ciencias.py animal-babies`. **Pendiente:** la prueba de Rafael y la revisión infantil y de exactitud de los animales (colores y nombres de las crías). Sin generador, sin publicar.
