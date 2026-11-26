---
estado: vigente
actualizado: 2026-11-25
descripcion: Ficha del tema Science Y2 (Habitats and environments) y de su juego "Home for Everyone". Compuerta 1 aprobada; boceto de papel hecho, a la espera de la prueba de Rafael.
materia: science
tema: y2-habitats
jugador: menor (Year 2, 6 a 7 años)
---

# Ficha de tema — Science Y2 · Habitats and environments

Regla 8: solo salen objetivos. La guía total de Year 2 (leída el 24 nov 2026) dice «Habitats and environments: animal adaption, types of habitat, plants and animals». Los hábitats y las parejas de abajo son propios.

## Decisiones abiertas para Rafael

1. **Cinco hábitats.** desert, ocean, jungle, grassland y ice. La biblioteca de papel ya tiene una pieza de cada uno (`cactus`, `olaMar`, `hojaSelva`, `duna`, `tempano`; falta el pasto). ¿Cinco o cuatro?
2. **Adaptación en una frase.** Cada animal trae una sola pista («I have thick fur», «I have fins», «I store water»), no una explicación. ¿De acuerdo?
3. **Animales.** Comparte los 16 animales dibujados del tema Animals and their babies, más siete nuevos (camel, fish, turtle, polar bear, monkey, parrot, lion). Sin serpientes ni arañas (formas alargadas, miedo). ¿De acuerdo?
4. **Orden.** Conviene hacer este tema justo después de Animals and their babies, para reutilizar el arte.

## 1. Objetivos de aprendizaje

1. Nombrar en inglés cinco hábitats: desert, ocean, jungle, grassland, ice.
2. Decir en qué hábitat vive un animal o una planta (a cactus lives in the desert).
3. Reconocer una adaptación como la razón: «A fish has fins, so it lives in the water.»
4. Distinguir hábitat (el lugar) de animal y de planta (lo que vive ahí).
5. Decir y escribir la palabra de cada hábitat (rotular).

## 2. Errores típicos

| Id | Error | Ejemplo | Dónde se trabaja |
|---|---|---|---|
| E1, eje | Elegir el hábitat por el color del animal | el oso blanco en el desierto por la arena clara | Rondas 1 y 2 |
| E2 | Confundir jungle con grassland | el mono en el pasto | Ronda 2 |
| E3 | Creer que el hábitat es el animal | «the camel is a desert» | Rondas 2 y 3 |
| E4 | Escribir la palabra mal | «desert» como «dessert» | Ronda 3 |

## 3. Ficha de juego: «Home for Everyone»

| Campo | Contenido |
|---|---|
| Verbo | Dar casa. Cinco escenas de papel están en una repisa. Animales y plantas esperan sin casa. El niño lleva cada uno a la escena donde puede vivir. Es `place` modo `destinos`: el destino es el hábitat. Una acción: arrastrar al hábitat. |
| Qué pasa | La voz dice «I am a camel. I store water.» y el niño lleva al camel a la escena desert; el camel se acuesta en la arena y la escena se ilumina. |
| La regla es la mecánica | La pista nombra al animal y su adaptación, no el hábitat: hay que saber dónde puede vivir y por qué. Un animal en un hábitat donde no puede vivir vuelve a su sitio. |
| Qué lo hace difícil | Desde la ronda 2 la pista solo dice la adaptación («I have thick fur»), sin nombrar al animal. Hay animales que podrían parecer de dos hábitats (el mono y el loro: jungle). En el jefe hay un intruso. |
| Si te equivocas | Sin derrota, sin nota. El animal no se queda en un hábitat que no es el suyo, vuelve a su sitio, la voz repite la pista y la escena correcta parpadea una vez. |
| Primeros 30 segundos | 1. Medio resuelto: dos escenas (desert y ocean), un animal (fish), el agua brilla; la voz dice «Fish. Fins.» 2. Dos animales. 3. Tres, sin brillo. La regla se nombra después: «A fish has fins, so it lives in the ocean.» |
| Por qué se repite | Cada animal que llega a casa se queda en su escena; la repisa se llena de vida. Gema por ronda terminada. Sin puntaje, sin intentos, sin comparar partidas (regla 4). |
| Referencia | Los dioramas de zapatos y los juegos de «¿dónde vive?» de los libros de cartón. Nada copiado de un juego existente. |

Year 2: voz en inglés con voces locales; objetos de 64 px o más; la única lectura que se pide es la de la propia palabra.

### Progresión

1. **Where do I live?** Dos hábitats, animal nombrado y pista de adaptación. 8 retos.
2. **Who am I?** Cinco hábitats, la voz dice solo la adaptación. 8 retos.
3. **Label the homes.** Se arrastra la tarjeta con la palabra a la escena. 8 retos.
4. **Jefe: «Fix the picture».** Una escena trae un intruso; la voz dice tres adaptaciones y el niño saca al intruso y pone a cada animal en su casa. 3 retos de 3 pasos.

Sello: concreto (llevar al animal), pictórico (ve la escena iluminada y elige la tarjeta) y abstracto (rotular).

## 4. Banco de contenido propio

| Hábitat | Animal o planta | Adaptación que dice la voz (original) |
|---|---|---|
| desert | camel, cactus | I store water. |
| ocean | fish, turtle | I swim. |
| jungle | monkey, parrot | I climb trees. |
| grassland | lion, horse | I run fast. |
| ice | polar bear | I have thick fur. |

## 5. Contratos con la base

| Pieza | Qué hace falta | Horas |
|---|---|---|
| Escena | Ninguna: `place` dentro del minijuego, como Paper Pal. | incluido |
| Voz y cascarón de papel | Ya existen. | 0 |
| Verificación en Chrome real | `verify_science_y2_habitats.py` con control negativo. | 2,5 |

## 6. Arte

Todo por código, cero PixelLab. Existen `cactus`, `olaMar`, `hojaSelva`, `duna` y `tempano`, y los 16 animales de Animals and their babies. Nuevas: 7 animales, el pasto, y las cinco escenas de repisa. Revisión de exactitud con un agente independiente (qué animal vive en qué hábitat; no mezclar el polo norte y el sur) y revisión infantil al terminar.

## 7. Horas

| Paso | Horas | Tope |
|---|---|---|
| Ficha (esta) | 1 | 1,5 |
| Boceto gris de las rondas 1 y 2 | 1,5 | 2 |
| Rondas 3 y jefe | 2 | 3 |
| Arte de papel (7 animales y 5 escenas) | 3,5 | 5 |
| Verificación, control negativo y capturas | 2,5 | 3 |
| Generador y entrada en `materias.js` | 2 | 2,5 |
| Total | 12,5 | 17 |

## 8. Estado

**Compuerta 1 aprobada (25 nov 2026, «dale con todas»).** Se tomó lo recomendado: cinco hábitats (desert, ocean, jungle, grassland, ice), una adaptación por animal en una frase, los animales de Animal babies reutilizados más siete nuevos (camel, fish, turtle, monkey, parrot, lion, bear; la tortuga es de mar y el oso es polar), sin serpientes ni arañas.

**Boceto de papel hecho (25 nov 2026):** `prototipos/science-y2-habitats/home-for-everyone.js` sobre `prototipos/comun/destinos.js`. Hábitats con las piezas de la biblioteca (`duna`, `olaMar`, `hojaSelva`, `hojaPasto`, `tempano`) y `cactus` como planta. Se verifica con `python3 tools/verify_science_y2_ciencias.py habitats`. **Pendiente:** la prueba de Rafael y la revisión de exactitud por un agente independiente (qué animal vive en qué hábitat). Sin generador, sin publicar.
