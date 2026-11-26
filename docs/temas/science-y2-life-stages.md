---
estado: vigente
actualizado: 2026-11-25
descripcion: Ficha del tema Science Y2 (Stages of human life) y de su juego "Family Album". Compuerta 1 aprobada; boceto de papel hecho, a la espera de la prueba de Rafael.
materia: science
tema: y2-life-stages
jugador: menor (Year 2, 6 a 7 años)
---

# Ficha de tema — Science Y2 · Stages of human life

Regla 8: solo salen objetivos. La guía total de Year 2 (leída el 24 nov 2026) dice únicamente «Stages of human life (baby, toddlers, child, teenager, adult, elder)». Ninguna frase, ejercicio ni contexto del colegio entra al repo; las pistas y los ejemplos de abajo son propios.

## Decisiones abiertas para Rafael

1. **Seis etapas.** La guía lista seis: baby, toddler, child, teenager, adult, elder. La biblioteca de papel ya tiene cuatro pictogramas (`etapa:bebe`, `nino`, `adulto`, `adultoMayor`, sin cara y de color, no color piel). Faltan toddler y teenager. ¿Hago los seis, o dejo las cuatro de la biblioteca y los otros dos como palabra y objeto (gateador, mochila grande)?
2. **Ropa y objetos, no edades en años.** Para no fijar números que el colegio no dio, cada etapa se distingue por lo que hace y lleva (biberón, mochila, bastón, maletín). ¿De acuerdo?
3. **Familia.** El jefe usa una familia de papel de cuatro generaciones. No se nombra a nadie ni se parece a la familia de ningún niño: siluetas de colores. ¿De acuerdo?

## 1. Objetivos de aprendizaje

1. Nombrar en inglés las seis etapas de la vida: baby, toddler, child, teenager, adult, elder.
2. Ordenarlas de la más joven a la más vieja, y saber qué viene después de cada una.
3. Decir qué hace o necesita una persona en cada etapa (un baby toma leche y duerme mucho; un toddler empieza a caminar; un elder tiene pelo gris y cuenta historias).
4. Decir y escribir la palabra de cada etapa (rotular).

## 2. Errores típicos

| Id | Error | Ejemplo | Dónde se trabaja |
|---|---|---|---|
| E1, eje | Cambiar dos etapas vecinas | toddler y baby, child y teenager | Rondas 1 a 3 |
| E2 | Ordenar al revés (de vieja a joven) | elder en el primer lugar | Rondas 2 y 4 |
| E3 | Juzgar la etapa por un solo rasgo | «pelo gris» = elder, aunque lleva maletín | Ronda 2 |
| E4 | Escribir la palabra mal | «toddler» con una sola «d», «teenager» sin la segunda «e» | Ronda 3 |

## 3. Ficha de juego: «Family Album»

| Campo | Contenido |
|---|---|
| Verbo | Ordenar y ubicar. El niño pone cada foto en la página de su etapa de un álbum de papel. Es `place` modo `secuencia` (el orden de las páginas) y `destinos` (qué foto va en qué página). Una acción: arrastrar la foto a la página. |
| Qué pasa | El álbum tiene las páginas en blanco, en fila, de izquierda a derecha. Las fotos de papel (siluetas sin cara) caen de una cuerda. La voz dice una pista («I drink milk and I sleep a lot») y el niño pone la foto en la página que le toca. Al llenarse la fila, el álbum se «hojea» de la primera a la última página. |
| La regla es la mecánica | Hay que saber qué etapa es cada foto y en qué lugar de la fila va. Una foto en una página que no es suya vuelve a la cuerda: no hay página libre «para cualquiera». |
| Qué lo hace difícil | Desde la ronda 2 las páginas no traen rótulo; solo el orden las identifica. Dos etapas vecinas se parecen (child y teenager), y la pista dice lo que hace, no cómo se ve. |
| Si te equivocas | Sin derrota, sin nota. La foto vuelve a la cuerda, la voz repite la pista y la página correcta parpadea una vez. |
| Primeros 30 segundos | 1. Medio resuelto: tres páginas (baby, child, adult), una sola foto, la página baby brilla; la voz dice «Baby». 2. Con dos fotos. 3. Con tres, sin brillo. La regla se nombra después: «A baby is the youngest.» |
| Por qué se repite | Cada página llena cambia la portada del álbum (una hoja más). Gema por ronda terminada. Sin puntaje, sin intentos, sin comparar partidas (regla 4). |
| Referencia | Álbumes de fotos y los juegos de ordenar por edad. Nada copiado de un juego existente. |

Year 2: voz en inglés solo con voces locales; objetos de 64 px o más; la única lectura que se pide es la de la propia palabra.

### Progresión

1. **Who am I?** Tres etapas (baby, child, adult), pista por voz y por imagen. 8 retos.
2. **Next page.** Cinco etapas (baby, toddler, child, adult, elder); la voz da la pista y las páginas no traen rótulo. 8 retos.
3. **Label the album.** Las seis etapas: se arrastra la tarjeta con la palabra a la página (rotular). 8 retos.
4. **Jefe: «Family day».** Una familia de siluetas entra en la foto; la voz da tres pistas seguidas y el niño las pone en su página, de la más joven a la más vieja. 3 retos de 3 pasos.

Sello: concreto (arrastrar la foto), pictórico (ve la fila con una página iluminada y elige la tarjeta) y abstracto (rotular).

## 4. Banco de contenido propio

| Etapa | Pista que dice la voz (original) | Objeto que lleva |
|---|---|---|
| baby | I drink milk. I sleep a lot. | biberón |
| toddler | I crawl. I am learning to walk. | osito de peluche |
| child | I go to school. I like to play. | mochila |
| teenager | I am growing fast. I am in high school. | mochila grande |
| adult | I go to work. I take care of my family. | maletín |
| elder | I have gray hair. I tell old stories. | bastón corto |

## 5. Contratos con la base

| Pieza | Qué hace falta | Horas |
|---|---|---|
| Escena | Ninguna: el boceto hace `place` dentro del minijuego, como Paper Pal. Si se migra, usa `place` modo `secuencia`. | incluido |
| Voz en inglés | Ya existe `P.vozEn`. | 0 |
| Cascarón de papel | Ya existe en `paper-pal.js`; pasarlo a `prototipos/comun/` para no copiarlo. | 0,5 |
| Verificación en Chrome real | `tools/boceto_verif.py` y un `verify_science_y2_life_stages.py` con control negativo, igual que Paper Pal. | 2,5 |

## 6. Arte

Todo por código, cero generaciones de PixelLab. Existen `etapa:bebe`, `nino`, `adulto` y `adultoMayor`. Nuevas: `etapa:toddler`, `etapa:teenager`, el álbum (páginas, portada), y los seis objetos. Revisión infantil y de exactitud obligatorias al terminar (siluetas sin cara, sin color piel, sin partes íntimas).

## 7. Horas

| Paso | Horas | Tope |
|---|---|---|
| Ficha (esta) | 1 | 1,5 |
| Boceto gris de las rondas 1 y 2 | 1,5 | 2 |
| Rondas 3 y jefe | 2 | 3 |
| Arte de papel y cascarón común | 2,5 | 3,5 |
| Verificación, control negativo y capturas | 2,5 | 3 |
| Generador y entrada en `materias.js` | 2 | 2,5 |
| Total | 11,5 | 15,5 |

## 8. Estado

**Compuerta 1 aprobada (25 nov 2026, «dale con todas»).** Rafael no contestó las tres decisiones una por una; se tomó lo recomendado: las seis etapas dibujadas (se sumaron `etapa:toddler` y `etapa:teenager` a la biblioteca de papel), etapas por lo que hacen y llevan (no por años) y una fila de siluetas sin cara para el jefe.

**Boceto de papel hecho (25 nov 2026):** `prototipos/science-y2-life-stages/family-album.js` sobre `prototipos/comun/destinos.js`, se construye en `_local/proto-science-y2-life-stages-family-album.html`. Cuatro rondas de 8, 8, 8 y 3 retos con jefe de 3 pasos. Se verifica con `python3 tools/verify_science_y2_ciencias.py life-stages` en Chrome real (ver la sección de verificación de la ficha de Body parts: mismos perfiles y reglas). **Pendiente:** la prueba de Rafael (3 minutos: ¿se entiende sin leer instrucciones?, ¿pide otra ronda?). Sin generador, sin publicar.
