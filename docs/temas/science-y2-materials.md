---
estado: vigente
actualizado: 2026-11-25
descripcion: Ficha del tema Science Y2 (Materials: characteristics and properties) y de su juego "Test Bench". Compuerta 1 aprobada; boceto de papel hecho, a la espera de la prueba de Rafael.
materia: science
tema: y2-materials
jugador: menor (Year 2, 6 a 7 años)
---

# Ficha de tema — Science Y2 · Materials: characteristics and properties

Regla 8: solo salen objetivos. La guía total de Year 2 (leída el 24 nov 2026) dice únicamente «Materials: characteristics and properties». Las propiedades de abajo son las que un niño de 6 a 7 años puede probar con las manos; no vienen del colegio y se confirman con Rafael.

## Decisiones abiertas para Rafael

1. **Seis propiedades.** hard / soft, rough / smooth, float / sink, see-through / not see-through, bendy / stiff, magnetic / not magnetic. ¿Faltan o sobran? La guía no las precisa.
2. **Siete materiales.** wood, metal, glass, plastic, paper, cloth, rubber. ¿Los siete, o quito dos para que no sea una lista de memoria?
3. **Probar de verdad.** Cada propiedad se prueba con una herramienta del banco de pruebas (apretar, agua, luz, imán). El resultado lo calcula el juego, no es una tarjeta que diga la respuesta. ¿De acuerdo?

## 1. Objetivos de aprendizaje

1. Nombrar en inglés siete materiales: wood, metal, glass, plastic, paper, cloth, rubber.
2. Describir un objeto con una propiedad: «The ball is soft and bendy.»
3. Probar una propiedad con la herramienta correcta (apretar para hard/soft, agua para float/sink, luz para see-through, imán para magnetic).
4. Elegir el material que sirve para algo según su propiedad (a rain hat: waterproof; a window: see-through).
5. Decir y escribir la palabra de cada material y propiedad (rotular).

## 2. Errores típicos

| Id | Error | Ejemplo | Dónde se trabaja |
|---|---|---|---|
| E1, eje | Decidir por el tamaño o el color, no por probar | «la piedra flota porque es chica» | Rondas 1 a 3 |
| E2 | Creer que todo el metal es magnético | la moneda de cobre no se pega | Ronda 3 |
| E3 | Confundir hard y rough, soft y smooth | una roca lisa es hard y smooth | Ronda 1 |
| E4 | Escribir la palabra mal | «metal» como «metel», «plastic» sin la «s» | Ronda 4 |

## 3. Ficha de juego: «Test Bench»

| Campo | Contenido |
|---|---|
| Verbo | Probar y clasificar. En un banco de laboratorio de papel hay cuatro herramientas. El niño elige una, lleva un objeto a ella y mira qué pasa; luego pone el objeto en la cesta de la propiedad. Es `place` modo `destinos` con una prueba antes de clasificar. |
| Qué pasa | El objeto está en la mesa. El niño lo lleva al **dedo** (se aprieta: unos se hunden, otros no), a la **pecera** (flota o se hunde), a la **ventana** (se ve a través o no) o al **imán** (se pega o no). Después lo lleva a la cesta correcta («soft», «sink»…). |
| La regla es la mecánica | No hay tarjeta que diga la respuesta: la propiedad se descubre al probar. Un objeto puede ir a dos cestas (la pelota es soft y bendy). La pista dice la propiedad, no el material. |
| Qué lo hace difícil | Hay objetos engañosos (una piedra chica se hunde y un bloque grande de madera flota; una moneda es de metal y no se pega al imán, un clip sí), y hay que elegir la herramienta antes de poder responder. En el jefe hay un trabajo que resolver. |
| Si te equivocas | Sin derrota, sin nota. Si la herramienta no sirve para esa propiedad, el objeto no cambia (el imán no dice nada sobre soft); la voz repite la propiedad y la herramienta correcta parpadea una vez. |
| Primeros 30 segundos | 1. Medio resuelto: un objeto (la pelota), solo la herramienta «dedo» brilla; la pelota se aprieta y se hunde: la voz dice «Soft.» 2. Dos objetos, una cesta. 3. Tres objetos, sin brillo. La regla se nombra después: «We squeeze it to see if it is soft.» |
| Por qué se repite | Cada objeto probado llena una hoja del cuaderno de laboratorio. Gema por ronda terminada. Sin puntaje, sin intentos, sin comparar partidas (regla 4). |
| Referencia | Las bandejas de «float and sink» de los museos de niños. Nada copiado de un juego existente. |

Year 2: voz en inglés con voces locales; objetos de 64 px o más; la única lectura que se pide es la de la propia palabra.

### Progresión

1. **Squeeze it.** hard / soft y rough / smooth, con la herramienta dedo. 8 retos.
2. **Float or sink?** El agua. 8 retos.
3. **Light and magnet.** see-through y magnetic. 8 retos.
4. **Jefe: «The right material».** Tres trabajos (un sombrero para la lluvia, una ventana, un cojín blando); el niño prueba y elige el material. 3 retos de 3 pasos.

Sello: concreto (probar), pictórico (ve el resultado y elige la cesta) y abstracto (rotular materiales).

## 4. Banco de contenido propio

| Objeto | Material | Propiedades que se descubren al probar |
|---|---|---|
| block | wood | hard, rough, float |
| ball | rubber | soft, bendy, float |
| jar | glass | hard, smooth, see-through, sink |
| bottle | plastic | smooth, bendy, see-through, float |
| paper sheet | paper | soft, bendy, float |
| paper clip | metal (acero) | hard, smooth, magnetic, sink |
| coin | metal (de monedas: no se pega al imán) | hard, smooth, not magnetic, sink |
| scarf | cloth | soft, bendy (se prueba solo con apretar; no con agua, porque la tela mojada se hunde y confunde) |
| stone | rock (no es material de la lista; sirve de contraste) | hard, rough, sink |

Cada resultado se confirma con una fuente y con un agente independiente antes de entrar al banco.

## 5. Contratos con la base

| Pieza | Qué hace falta | Horas |
|---|---|---|
| Escena | Ninguna: `place` con una prueba dentro del minijuego. | incluido |
| Voz y cascarón de papel | Ya existen. | 0 |
| Verificación en Chrome real | `verify_science_y2_materials.py` con control negativo. Mide que cada prueba dé el resultado declarado y que ningún objeto dé dos resultados opuestos. | 2,5 |

## 6. Arte

Todo por código, cero PixelLab. Existen `iman`, `lupa`, `tuboEnsayo` y `vasoAgua`. Nuevas: 8 objetos, el banco, la pecera, el dedo y la ventana. Revisión de exactitud con un agente independiente (qué flota, qué se pega al imán) al terminar.

## 7. Horas

| Paso | Horas | Tope |
|---|---|---|
| Ficha (esta) | 1 | 1,5 |
| Boceto gris de las rondas 1 y 2 | 2 | 2,5 |
| Rondas 3 y jefe | 2,5 | 3,5 |
| Arte de papel (8 objetos y 4 herramientas) | 3 | 4 |
| Verificación, control negativo y capturas | 2,5 | 3 |
| Generador y entrada en `materias.js` | 2 | 2,5 |
| Total | 13 | 17 |

## 8. Estado

**Compuerta 1 aprobada (25 nov 2026, «dale con todas»).** Se tomó lo recomendado: seis propiedades (hard/soft, float/sink, see-through, magnetic; rough/smooth y bendy/stiff quedan para una segunda vuelta porque no se prueban con las herramientas de hoy) y las propiedades se descubren probando.

**Boceto de papel hecho (25 nov 2026):** `prototipos/science-y2-materials/test-bench.js`, con su propio banco de pruebas (cuatro herramientas dibujadas por código: apretar, agua, luz, imán) y una **tabla de propiedades** de la que sale cada resultado (no una tarjeta con la respuesta). Objetos: block, ball, stone, sponge, scarf, jar, nut y coin (`C.material`, `C.habito`, `C.tuerca`, `C.moneda`). Diferencia con la ficha: el jefe «The right material» son tres trabajos de un objeto cada uno (la ventana, la balsa, la almohada), no tres pasos; en cada trabajo se prueba con las cuatro herramientas y se lleva el objeto que sirve. La moneda no se prueba con el imán (depende de la moneda). Se verifica con `python3 tools/verify_science_y2_ciencias.py materials`. **Pendiente:** la prueba de Rafael y la confirmación de exactitud por un agente independiente (qué flota, qué se pega al imán). Sin generador, sin publicar.
