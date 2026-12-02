---
estado: vigente
actualizado: 2026-12-02
descripcion: Dirección gráfica de SAMSAN en papel y cartón recortado. Reglas que ganan sobre la estética, cómo se ve, quién dibuja qué y cómo se revisa.
---

# Dirección gráfica — SAMSAN

## 1. La idea

Un diorama de papel y cartón recortado sobre una mesa. Rafael escogió el estilo el 24 nov 2026 y el motor que lo dibuja está construido: **`assets/papel/`, con su contrato en `docs/motor-papel.md`**. Todo lo nuevo se hace con él.

No se copia ningún personaje, escenario ni pantalla de un juego existente, y no hay marcas.

## 2. Reglas que ganan sobre la estética

1. **Legibilidad primero.** Todo panel con texto, pregunta o respuesta tiene fondo claro y texto oscuro, con contraste AA o mejor. Los textos que el niño lee van en Nunito (local, OFL).
2. **Los instrumentos pedagógicos se dibujan por código.** Recta, ábaco, balanza, regla, reloj, fracciones: exactos y cambian con los datos.
3. **Ningún significado depende solo del color.** Acierto y error se distinguen también por forma, ícono y movimiento.
4. **Nada depende del dibujo de emoji del sistema.** Piezas del catálogo o Twemoji incrustado.
5. **Zonas de toque de 44 px o más;** para 6 a 7 años, lo ideal es unos 76 px.
6. **Movimiento reducido** (`prefers-reduced-motion`): las poses saltan al final y no hay ciclos ni parallax.

## 3. Cómo se ve

- Tablero de cartón kraft con textura; hojas de borde rasgado pegadas con cinta; esquinas un poco más oscuras, como bajo una lámpara.
- Cada pieza lleva fibra, bisel iluminado desde arriba a la izquierda y canto visible (corrugado en el cartón).
- Tres sombras por altura: contacto, ambiental y lejana. Al levantar una pieza, su sombra se separa.
- Los personajes son títeres articulados: partes rígidas que giran, unidas y sin huecos. Ojos «recorte redondo».
- Los gestos del papel: levantar, posar, sacudir, voltear, latir. Soltar mal sacude y devuelve, sin castigo.

## 4. Quién dibuja qué

| Pieza | De dónde sale |
|---|---|
| Objetos, animales, instrumentos, materiales | Catálogo `assets/papel/piezas.js` (`docs/motor-papel.md`) |
| Personajes | `assets/papel/personajes/*.json`, armados con el editor local |
| Mundos por capas | `assets/papel/diorama.js` |
| Paneles, botones, gemas y pasos | `assets/papel/interfaz.js` |
| Una pieza nueva | Se dibuja por código en el catálogo, con su nombre en inglés, su prueba y su revisión infantil. No se generan imágenes |

Cada pieza se dibuja una vez y en el juego solo se copia; sin sombras ni filtros por cuadro. La calidad se adapta al equipo (`calidad.js`): se diseña para gama baja.

## 5. Contenido infantil

Toda pieza nueva pasa por la skill `revision-contenido-infantil`, en una hoja numerada, sola y en contexto, y por Rafael. Sin marcas, armas, calaveras, cuerdas al cuello ni herramientas largas con punta. Ningún personaje cuelga de una cuerda. Las miniaturas muestran el personaje entero, nunca una extremidad suelta.

## 6. Cómo se revisa

- Hoja de contacto mirada entera, en 1366 × 768 y 390 × 844.
- `tools/boceto_verif.py` en Chrome real, con su control negativo.
- `python3 tools/verify_papel_motor.py` si se tocó el motor.

## 7. Lo heredado

La portada y «Year 2 Maths games» usan todavía la capa del mundo anterior (`assets/mundo/`, `assets/kit.css`, `assets/paletas.json`, `tools/arte/`). Se mantiene mientras estén publicadas y no se usa en nada nuevo. Sus reglas están en `docs/referencia/direccion-pixel-art.md` (heredado).
