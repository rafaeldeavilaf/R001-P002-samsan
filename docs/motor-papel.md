---
estado: vigente
actualizado: 2026-12-02
descripcion: Contrato del motor de papel de SAMSAN (assets/papel/). Qué expone cada módulo, quién lo puede tocar, el presupuesto de rendimiento y cómo se prueba.
---

# Motor de papel — contrato

El estilo de papel y cartón recortado (elegido por Rafael el 24 nov 2026) pasa de ser un dibujante de piezas a un motor gráfico. Vive en `assets/papel/` desde el 1 dic 2026 por decisión de Rafael, que adelanta la compuerta HT01 de `docs/decisiones-vigentes.md`.

Un boceto lo incluye con `// usa: motor-papel` en la cabecera. `// usa: papel` sigue trayendo solo el núcleo y el catálogo, y los bocetos que ya existen no cambian.

## 1. Reglas que valen para todos los módulos

1. **Un archivo por módulo**, en `assets/papel/<modulo>.js`, como función que se llama sola, con `'use strict'`. JavaScript ES5 como el resto del repo: `var` y `function`, sin flechas, sin `let` ni `const`, sin clases, sin `import`. Empieza con `var PP = window.SAMSAN_PAPEL; if (!PP) return;`.
2. **Todo cuelga de `window.SAMSAN_PAPEL` (`PP`).** Ningún otro global.
3. **Orden de carga:** `papel.js`, `piezas.js`, `reloj.js`, `calidad.js`, `anim.js`, `escena.js`, `entrada.js`, `particulas.js`, `titere.js`, `cara.js`, `rasgos.js`, `personaje.js`, `diorama.js`, `interfaz.js`. Al cargar, un módulo solo puede usar los anteriores. Al ejecutar una función puede usar cualquiera, y si el otro falta degrada sin lanzar error.
4. **Ningún texto visible vive en el motor** (regla 6 de `CLAUDE.md`). Todo rótulo, nombre accesible o mensaje llega por parámetro.
5. **Nada por cuadro que pese.** En el camino de cada cuadro solo se copia con `drawImage` y se aplican transformaciones y `globalAlpha`. `shadowBlur`, `ctx.filter`, degradados nuevos, `createPattern`, `getImageData` y crear lienzos van solo al dibujar una pieza por primera vez. Ningún `new`, arreglo ni objeto nuevo por cuadro en los bucles calientes.
6. **Un solo reloj.** Nadie llama a `requestAnimationFrame` ni a `setInterval`: se suscribe a `PP.reloj`. Para esperas se usa `PP.anim.espera` o el reloj, no `setTimeout`, para que las pruebas avancen el tiempo a mano. Única excepción: el respaldo de `reloj.js` cuando el navegador no tiene `requestAnimationFrame` y el de `PP.precalentar` cuando el núcleo se carga solo, sin reloj (`// usa: papel`).
7. **Sin Canvas no revienta.** Si `getContext` devuelve `null`, cada función devuelve `null` o no hace nada.
8. **Movimiento reducido.** Si `PP.ajustes.movimiento` es `false` (o el sistema pide menos movimiento), las animaciones saltan al final, las partículas no salen y el parallax se apaga. Los avisos de «terminé» se disparan igual y en el mismo orden. Una pausa de `PP.anim.espera` dura lo mismo, porque el juego la usa para dar tiempo de mirar un resultado; solo se salta con `{ salta: true }`. La escena no apaga el parallax por su cuenta: lo apaga quien mueve la cámara por adorno (`diorama.js`).
9. **Nada sale del navegador y nada se guarda.** Sin peticiones, sin `localStorage`, sin cookies.
10. **Zonas de toque de 44 px o más** en pantalla, medidas en píxeles CSS, también cuando la pieza es más chica.
11. **Contenido infantil.** Luz siempre de arriba a la izquierda. Caras: solo con el repertorio revisado de `cara.js` y `rasgos.js` (decisión de Rafael, 2 dic 2026); una expresión o un rasgo nuevo pasa por la revisión infantil y por Rafael. Sin herramientas largas con punta, nada que cuelgue de una cuerda, nada con marca, escudo o nombre.
12. **Lo que ya existe no cambia.** `PP.pieza`, `PP.dibujar`, `PP.tablero`, `PP.hoja`, `PP.cinta`, `PP.hueco`, `PP.limpiar`, `PP.formas`, `PP.temblar`, `PP.oscurecer`, `PP.dpr` y el catálogo (`piezas.js`) dan el mismo resultado que antes. Los cambios son solo agregados.

## 2. Presupuesto de rendimiento

El piso es un teléfono de entrada. Se mide en Chrome real con la CPU frenada ×6 (`tools/papel/captura.py --cpu 6`), que es una gama baja simulada, no un teléfono viejo real.

| Qué | Límite |
|---|---|
| Escena de 150 nodos, 20 en movimiento | percentil 5 de 30 FPS o más con CPU ×6 |
| Escena quieta | 0 cuadros dibujados (el reloj se duerme) |
| Primer cuadro jugable | menos de 1,5 s con CPU ×6; el resto de piezas se precalienta por tandas de 8 ms |
| Memoria de piezas ya dibujadas | 96 MB como tope, estimada como ancho × alto × 4 por lienzo |
| Respuesta a un toque | la pieza se levanta en el cuadro siguiente |

## 3. Módulos

Aquí va lo que cada módulo promete. Lo fino (opciones menores, valores por defecto, casos de borde) está en la cabecera de su archivo, que manda si este mapa se queda atrás. Todos están hechos: 3.1 a 3.5 y 3.10 en la tanda 1, 3.6 a 3.9 en la tanda 2.

### 3.1 `reloj.js` — hecho

- `PP.reloj.alCuadro(fn, orden)` suscribe `fn(dt, ahora)` en milisegundos y devuelve la función que la quita. Si `fn` devuelve `true`, pide otro cuadro. Sin `orden` vale `ORDEN.logica`.
- `PP.reloj.ORDEN = { anim: 10, logica: 20, particulas: 30, escena: 90 }`.
- `PP.reloj.pedir()` despierta el reloj; dentro de un cuadro, vale para el siguiente. `PP.reloj.quitar(fn)`.
- Un cuadro nunca cuenta más de 50 ms (pestaña dormida, tirón). Si un suscrito lanza error, se avisa en la consola y los demás corren.
- Pruebas: `PP.reloj.manual(true)` y `PP.reloj.avanzar(ms)`, que corre cuadros de 16,67 ms y devuelve cuántos. `PP.reloj.ahora()` y `PP.reloj.suscritos()`.

### 3.2 `papel.js` — núcleo

Ya trae `PP.ajustes = { dprMax, fibra, sombrasVivas, particulas, parallax, movimiento, memoriaMax }` y `PP.dpr()` lo respeta. Se agrega:

- **Receta.** Cada pieza de `PP.pieza` guarda `p.receta` (sus puntos ya temblados, sus opciones y su caja) para poder sacar sus capas después. Las piezas de texto del catálogo (números y signos de letra) no tienen receta.
- **`PP.capas(pz, o)`** devuelve `{ cara, sombra }`. `cara` es el canto, la cara, la fibra y el bisel, sin sombras. `sombra` es la silueta difuminada en el color de sombra.
  - De una pieza: dos lienzos del mismo tamaño y origen que `p.lienzo`. Se hacen la primera vez que se piden y se guardan en la pieza.
  - De un grupo con `.partes`: lo mismo para el grupo entero, con `{ ox, oy, ancho, alto }` de su caja: las partes ya juntas (con las sombras de unas sobre otras) y una sola sombra. Se guardan por contenido (qué piezas y dónde), así que los grupos iguales las comparten. Si las partes cambian, se nota solo y se rehacen; `{ rehacer: true }` lo fuerza. Tope de 2048 × 2048 píxeles: un grupo más grande baja su resolución.
  - Sin receta o sin Canvas devuelve `null`.
- **`PP.dibujarElevada(ctx, pz, x, y, o)`** con `o = { angulo, escala, escalaX, escalaY, alfa, elev }` (sirve el nodo mismo de la escena). `pz` es una pieza o un grupo.
  - Con `elev` en 0 dibuja lo mismo que `PP.dibujar` (más escala y alfa). Hasta 1, la sombra se aleja abajo a la derecha, se agranda y se aclara, y la cara sube un poco y crece hasta 5 %.
  - Entre `elev` 0 y 0,25 la pieza posada se funde con la levantada, para que despegar no dé un salto.
  - Un grupo se levanta entero: una sombra y, encima, sus partes. Un grupo cuyas partes cambian más de dos veces se está animando: va parte por parte, sin capas, hasta que pase 30 cuadros quieto.
  - Una pieza sin receta se levanta con una sombra sacada de su silueta.
  - Si `PP.ajustes.sombrasVivas` es `false`, o no hay capas, copia la pieza ya dibujada (con su sombra horneada), subida y agrandada igual.
  - `alfa` mayor que 1 vale 1. Con alfa o escala en 0 no dibuja.
- **Grupos aplanados.** Un grupo posado de tres partes o más se copia con un solo `drawImage` cuando conviene: no copia más píxeles que sus partes sueltas, cabe a su resolución y la memoria va por debajo de la mitad del tope. `PP.ajustes.aplanar = false` lo apaga (no viene puesto en `PP.ajustes`: sin tocarlo, aplana).
- **`PP.medida(pz)`** devuelve `{ w, h, cx, cy }`: la caja del dibujo de una pieza o grupo, sin las sombras, con el centro respecto al origen. Si el objeto trae `.tam`, manda `.tam`.
- **`PP.precalentar(lista, o)`**: `lista` es un arreglo de funciones que crean piezas o sus capas (`PP.capas` de un grupo deja listo también su aplanado). Corre las que quepan en `o.presupuestoMs` (8 por defecto) por cuadro, al menos una, y nunca antes de devolver. Avisa con `o.alAvance(hechas, total)`, `o.alTerminar()` y `o.alError(error, i)`: si una función o un aviso falla, lo demás sigue. Devuelve `{ cancelar }`.
- **`PP.memoria()`** devuelve `{ piezas, bytes, grupos }`. Cuenta las piezas con clave, las capas, las sombras de piezas sin receta y los grupos aplanados. Con `PP.ajustes.memoriaMax` (96 MB por defecto), al pasarse baja hasta el 90 %: suelta primero los grupos aplanados y después lo que hace más que no se usa. Una pieza suelta de la caché sigue sirviendo a quien ya la tiene, y las capas de un grupo se rehacen solas si se vuelven a pedir.
- **Letra.** `PP.letra` es la del catálogo (`'Nunito', system-ui, sans-serif`) y `PP.letraLista(fuente)` dice si ya cargó (`document.fonts.check`, por defecto `'900 20px ' + PP.letra`; sin `document.fonts`, o si `check` lanza, es `true`). Una pieza con texto pedida antes sale con la letra del sistema: el catálogo la apunta solo, y una propia con `PP.pieza({ ..., letra: true })` o `PP.conLetra(p, rehacer)` (`true` si quedó esperando). El núcleo pide la letra una vez (`document.fonts.load`) y, cuando carga (esa promesa o `loadingdone`), repinta cada pieza en su mismo lienzo y su capa cara; las sin receta (los números) se rehacen con `rehacer`, en otro lienzo, y pueden cambiar un poco de ancho. Suelta las capas y aplanados de los grupos y la sombra de silueta de las sin receta. `PP.alLetra(fn)` avisa `fn(cuantas)` después y devuelve la función que la quita: así se enteran la escena, el diorama y la interfaz. Nada por cuadro ni `setTimeout`.
- **Catálogo: `C.palabra({ texto, ancho, alto, color, fondo, altura })`** imprime cualquier palabra en la cartulina de `C.tarjeta` (160 × 64 por defecto), en una línea y tan grande como quepa a lo ancho (hasta el 55 % del alto, nunca menos de 6 px). `color` es la tinta y `fondo` la cartulina. Sin texto, cartulina en blanco. En inglés, `C.en.wordCard({ text, width, height, color, background })`.

### 3.3 `calidad.js` — calidad adaptable

- `PP.calidad.niveles`: 0 `bajo` (`dprMax` 1, partículas 0,3, sin sombras vivas ni parallax), 1 `medio` (`dprMax` 1,5, partículas 0,6) y 2 `alto` (`dprMax` 3, todo). La fibra no se toca: se dibuja una vez por pieza.
- **Partida.** Al cargarse, el módulo ya aplica `PP.calidad.partida()`, lo que el aparato dice de sí mismo: 1 GB de `deviceMemory` o menos es bajo; 2 GB o menos, o 4 núcleos o menos, es medio; sin datos, alto. Así un teléfono flojo no llega a dibujar nada a la resolución de alto. También pone `PP.ajustes.movimiento` en `false` si el sistema pide menos movimiento, y lo sigue si ese pedido cambia.
- `PP.calidad.nivel()` y `PP.calidad.fijar(i, motivo)`, con índice o nombre: escribe en `PP.ajustes`, llama a `PP.limpiar()` solo si cambió la resolución real de las piezas (`PP.dpr()`) y avisa. Devuelve `true` si el nivel cambió.
- `PP.calidad.alCambiar(fn)` suscribe `fn(nivel, anterior, motivo)` y devuelve la función que la quita. Motivos: `partida`, `medida`, `vigilancia`, `movimiento` (el nivel no cambia; cambió el pedido del sistema) o el que se pase a `fijar` (`fijado` si no se da). Quien guarde mapas de bits propios los bota aquí y no en `PP.limpiar()`, que en una pantalla de `dpr` 1 no corre.
- `PP.calidad.medir(o, alTerminar)`: prueba de arranque de menos de 1 s. Copia la escena del presupuesto (150 piezas, 20 girando) en un lienzo casi invisible que entra a la página y sale al terminar, y decide con dos medidas; vale el nivel más bajo. Una es el percentil 5 de FPS: 50 o más es alto, 30 o más es medio, menos es bajo (con 1 FPS de holgura, porque el vsync no es exacto). La otra es el percentil 95 del tiempo de CPU de la propia prueba por cuadro, sin la espera del vsync, en todos los cuadros medidos (`trabajoP95`): 1,5 ms o menos es alto, 6 ms o menos es medio, más es bajo (`PP.calidad.umbralesTrabajo`). Los FPS solos no ven una CPU lenta: copiar es trabajo de la tarjeta gráfica, y con CPU ×6 la prueba daba 55 FPS y elegía alto. En Chrome de escritorio, CPU ×1 da 0,4 a 0,6 ms y CPU ×6, 2,5 a 5 ms.
  - Mide en dos tandas seguidas y vale la mejor: un tirón del arranque daña una tanda, no las dos, y `vigilar()` después no sube.
  - `alTerminar(r)` recibe `{ nivel, nombre, fpsP5, cuadros, medido, motivo, trabajoP95 }`. Si no pudo medir (motivos `oculta`, `sin-canvas`, `sin-reloj`, `sin-muestras`), `medido` es `false` y el nivel nunca sube. `trabajoP95` es `null` si no se midió.
  - `o.esperar: true` aguarda a que la página pase a la vista. `o.aplicar: false` solo informa. `o.piezas` mide con piezas propias. `o.muestras` (con `o.trabajos`, el trabajo en ms de cada cuadro) decide sin dibujar. Devuelve `{ cancelar }`.
- `PP.calidad.vigilar()` y `PP.calidad.dejarDeVigilar()`: mira los cuadros en juego; si el percentil 5 pasa 2 s seguidos por debajo de 30 FPS, baja un nivel. Nunca sube solo, para no oscilar: solo suben `medir()` y `fijar()`.
- `PP.calidad.estado()` devuelve `{ nivel, nombre, fpsP5, cuadros, motivo, vigilando }`.
- **Orden de un arranque:** la partida (sola, al cargar), `medir()` con la página ya cargada, `PP.precalentar` y al final `vigilar()`. En una carga larga (cambio de tema), `dejarDeVigilar()` antes y `vigilar()` al terminar. Lo pesado (armar un diorama, precalentar) va después del `alTerminar` de `medir()`: a la vez, alarga los cuadros de la prueba y baja los FPS medidos.

### 3.4 `anim.js` — animación

- `PP.anim.a(obj, hasta, o)` anima propiedades numéricas. `o = { ms, curva, retraso, alCambiar, alTerminar }`; por defecto, 240 ms y curva `sale`. Devuelve un manejador `{ activa, completa, parar(alFinal), luego(fn) }`:
  - `parar()` la deja donde va y no dispara `alTerminar`; `parar(true)` salta al final y sí lo dispara.
  - `luego(fn)` llama a `fn(completa)` cuando deja de estar activa por lo que sea: llegó (`true`), o la pararon o reemplazaron (`false`).
- Una animación nueva sobre la misma propiedad del mismo objeto le quita esa propiedad a la anterior. Tras cada cambio llama a `obj.escena.pedir()` si existe. Un objeto que pierde su escena, o cuya escena trae `destruida`, salta al final.
- `PP.anim.sec(pasos, { de })`, `PP.anim.junto(pasos, { de })`, `PP.anim.espera(ms, { salta })` y `PP.anim.pararTodo(obj, alFinal)`. Todo devuelve el mismo manejador.
  - Un paso es una función que arranca algo y devuelve su manejador, una función que no devuelve nada, un número (espera), un manejador ya creado o un arreglo.
  - Si un paso de una `sec` se corta, la `sec` se corta ahí: una pieza que el niño vuelve a tomar no sale volando por un paso viejo.
  - Una `sec` que solo ha movido un objeto es de ese objeto: `pararTodo(obj)` y `levantar(obj)` la cortan aunque esté en una espera. `{ de: nodo }`, `{ de: [a, b] }` o `{ de: [] }` (de nadie) lo dicen a mano; `junto` acepta lo mismo.
- `PP.anim.curvas`: `lineal`, `suave`, `entra`, `sale`, `rebote`, `elastico`, `papel`.
- `PP.anim.onda(obj, amplitud, o)`: un vaivén montado encima del valor base, con una de `PP.anim.formas` (`temblor`, `asienta`, `salto`, `entrada`, `ida`, `pliegue`, `latidos`, `pulso`, `seno`). `o = { ms, forma, por, bucle, retraso, vueltas, fase, cede, alMedio, alCambiar, alTerminar }`; con `por: true` la amplitud multiplica (base · (1 + amplitud · forma)) en vez de sumarse. Al acabar o al pararla, la propiedad queda exactamente en su base. Una onda nueva sobre la misma propiedad reemplaza a la onda anterior; ondas y animaciones de `a` se suman. Con `cede: true` una onda no reemplaza a un bucle, a un `latir` con vueltas ni a una onda de más amplitud.
- `PP.anim.base(obj, 'x')` da el valor de la propiedad sin la onda que tenga encima. Así se lee dónde está una pieza que se sacude o flota.
- Gestos sobre un nodo de la escena (todos devuelven un manejador y aceptan un último `{ ms, alTerminar }`):
  - `levantar(n)` es «el niño tomó la pieza»: corta las secuencias de `n`, lo que la llevaba volando y las sacudidas. No para `latir` ni `flotar`;
  - `posar(n, x, y)` vuela, baja `elev` a 0 y asienta con un rebote corto; si no estaba levantada y el viaje es largo, hace un arco (`salto: false` lo quita);
  - `volver(n)`, a `n.casa`;
  - `sacudir(n)`, el «no» sin castigo: tiembla a los lados y queda donde estaba;
  - `pop(n)` y `salir(n)`, aparecer y desaparecer;
  - `latir(n)` y `flotar(n, o)`, bucles que se paran con su `parar()` y dejan el nodo en su base. `latir(n, { vueltas: k })` late k veces (redondeado, 1 o más; `o.ms` es cada latido, 900 por defecto), termina con `alTerminar` y deja dormir al reloj: es el de un brillo de pista. Como el bucle, no lo pisan los adornos de otros gestos y `salir` lo corta;
  - `voltear(n, alMedio)`, que cierra `escalaX` a 0, llama a `alMedio(n)` para cambiar la pieza y vuelve a abrir.
- El resultado de un gesto lo decide su parte principal (en `posar`: `x`, `y` y `elev`). El respingo, el asiento y el arco son adornos: si otro gesto los pisa, el gesto termina bien igual.
- **Movimiento reducido:** todo salta al final en el cuadro siguiente, con los avisos en el orden en que habrían llegado, y los bucles no arrancan. `espera` no se salta, porque no es movimiento; `espera(ms, { salta: true })` sí.
- Una sola suscripción a `PP.reloj` con `ORDEN.anim`, que duerme cuando no hay nada animándose. No crea memoria por cuadro. Para las pruebas: `PP.anim.activas(obj)` y `PP.anim.estado()`.

### 3.5 `escena.js` — escena

`var E = PP.escena(contenedor, o)` con `o = { ancho, alto, fondo, nombre, espejo, ajuste }`. `ancho` y `alto` son unidades lógicas (800 × 450 por defecto). Sin Canvas o sin reloj devuelve `null` y no toca la página.

Crea dentro del contenedor un envoltorio `<div class="pp-escena">` (`E.el`) con el `<canvas>` (`E.lienzo`) y, encima, un `<div class="pp-espejo">` (`E.espejo`). Los eventos se escuchan en `E.el`: llegan los del lienzo y los de los botones.

- `o.ajuste`: `'ancho'` (por defecto: ocupa el ancho del contenedor con esa proporción) o `'contener'` (cabe también en el alto; el contenedor debe tener alto propio).
- `o.fondo`: sin dar, el tablero de cartón; `false`, transparente; un color; `{ color }` para el tablero; o un objeto con `.lienzo`.
- `o.nombre` es el nombre accesible del lienzo, y `E.nombrar(texto)` lo cambia. `o.espejo: false` no crea botones.

**Nodos.** `E.nodo(o)` devuelve un objeto simple con estas propiedades, que se pueden cambiar directamente (y después `E.pedir()`) o con `n.pon({...})`:

| Propiedad | Qué es |
|---|---|
| `id`, `datos` | identificador y datos libres del juego |
| `pieza` o `dibujar(ctx, n)` | una pieza o grupo del catálogo, o un dibujo propio; con las dos, se pinta la pieza y encima el dibujo |
| `tam` | `{ w, h, cx, cy }`: la caja de un nodo con dibujo propio; sin ella no tiene caja ni se recorta por la vista |
| `x`, `y`, `angulo`, `escala`, `escalaX`, `escalaY`, `alfa` | transformación; el origen es el de la pieza. Con escala 0 no se dibuja ni se toca |
| `elev` | 0 a 1: cuánto se levanta del tablero |
| `z`, `capa`, `visible` | orden de dibujo: capa, después `z`, después orden de creación |
| `toque` | `false`, `true` (la caja de la pieza) o `{ w, h, dx, dy }` en unidades lógicas, centrada en (`x + dx`, `y + dy`) |
| `nombre`, `orden`, `arrastra` | nombre accesible, orden de tabulación y si se puede arrastrar |
| `casa` | `{ x, y }` a donde vuelve; si no se da, donde nació |
| `escena`, `el` | la escena y su botón del espejo (los pone la escena) |

Métodos del nodo: `n.pon(props)`, `n.quitar()`, `n.caja()`, `n.alFrente()` (cambia solo el orden de dibujo, no la tabulación) y `n.medir()`. La medida de una pieza se guarda: se vuelve a tomar sola al asignar otro objeto a `n.pieza` o a `n.tam`; si se cambió el mismo objeto en sitio (mover las partes de un grupo), hay que llamar a `n.medir()`.

En la escena: `E.porId(id)`, `E.quitar(n)`, `E.vaciar()` y `E.nodos` (en orden de dibujo, solo para leer). Un nodo quitado queda con `n.escena` vacío.

**Capas y cámara.** `E.capa(nombre, { profundidad, z, visible })`: profundidad 1 se mueve con la cámara, 0 queda fija. `E.camara = { x, y, zoom }` se anima con `PP.anim`; el zoom crece desde el centro de la vista. La capa por defecto se llama `escena`. `E.vista(capa)` devuelve lo que se ve de una capa, `{ x, y, w, h }` en sus unidades. La escena no apaga el parallax: quien mueva la cámara por adorno mira `PP.ajustes.parallax` y `PP.ajustes.movimiento`.

**Dibujo.** Se suscribe a `PP.reloj` con `ORDEN.escena` y dibuja solo si algo cambió (`E.pedir()`). `E.dibujarYa()` dibuja en el acto, sin esperar al reloj. Usa `PP.dibujarElevada`. No dibuja lo que queda fuera de la vista. Si el `dibujar` de un nodo lanza error, se avisa una vez y la escena sigue con los demás. El lienzo no pasa de 8 millones de píxeles. `E.estado()` devuelve `{ cuadros, dibujados, nodos, msUltimo, botones, escrituras }`.

**Coordenadas.** `E.aLienzo(clientX, clientY, capa)` y `E.aPantalla(x, y, capa)`. `E.escalaCss` es cuántos píxeles de maquetado mide una unidad lógica. Si un ancestro está escalado (`transform` o `zoom`), `E.escalaAncestro` dice cuántos píxeles de pantalla mide uno de maquetado (1 si no hay escala). Se reajusta sola si cambia el tamaño del contenedor, el `dpr` o la calidad; `E.alCambiarTamano(fn)` avisa. `E.vertical` dice si el contenedor es más alto que ancho, y `E.reajustar({ ancho, alto })` cambia el tamaño lógico o, sin argumentos, solo vuelve a medir.

**Toque.** `E.cajaToque(n)` es la caja lógica que se puede tocar, agrandada alrededor del centro hasta que mida 44 px o más por lado en pantalla (cuenta `E.escalaAncestro`). La caja de toque no gira: es la caja recta que envuelve a la pieza girada. Un toque `{ w, h, dx, dy }` no se escala ni se gira. `E.enPunto(x, y, filtro)` devuelve el nodo tocable de más arriba en ese punto, dado en unidades de la capa por defecto.

**Espejo.** Por cada nodo con `toque` y `nombre` hay un `<button type="button" class="pp-espejo__b" data-nodo="id" aria-label="nombre">` transparente, puesto sobre su caja de toque. Da el foco del teclado (con un contorno visible), el nombre para lectores de pantalla y lo que mide el verificador de Chrome. El orden de tabulación es `n.orden` y después el de creación. `E.nodoDe(boton)` da el nodo de un botón. La escena solo lo crea y lo mantiene en su lugar, como mucho una vez por cuadro; quien interpreta toques y teclas es `entrada.js`.

**Anclas.** `E.ancla(n, el, o)` pone un elemento HTML sobre un nodo o un punto `{ x, y }` y lo mantiene ahí al cambiar el tamaño o la cámara. `o = { lado, dx, dy, ax, ay, capa, dentro }`. Devuelve la función que lo suelta.

**Letra.** La escena escucha `PP.alLetra`: cuando la letra carga tarde, vuelve a medir sus nodos con pieza (un número pudo cambiar de ancho) y se redibuja sola.

**Destruir.** `E.destruir()` quita todo y deja `E.destruida` en `true`: `anim.js` lo mira para llevar a su final lo que animaba a esa escena.

### 3.6 `entrada.js` — entrada

`var en = PP.entrada(E, o)`. Una escena tiene una sola entrada: pedirla otra vez devuelve la misma. Sin escena viva devuelve `null`.

- `o` (los de fábrica en `PP.entrada.defecto`): `umbral` 8 (px de pantalla que hay que moverse para arrastrar), `dedoArriba` 40 (px que sube la pieza bajo el dedo; 0 lo apaga), `iman` 56, `crecer` 0,08. Además, valores por defecto de `acepta`, `casa`, `resalte` y de cada aviso para los nodos que no traigan el suyo.
- `en.tomable(n, { alTomar(n, como), alSoltar(n, destino, como), alCancelar(n, motivo), alPosar(n, destino), alVolver(n), casa })`. Pone `n.arrastra` y, si no lo tenía, `n.toque`. `alSoltar` decide: `false` es el «no» sin castigo (se sacude y vuelve a `n.casa`); cualquier otra cosa la deja posada. Si `alSoltar` lanza un error no cuenta como sí: vuelve sin sacudir. `alPosar` y `alVolver` llegan con la pieza ya quieta. `como` es `'arrastre'`, `'toque'` o `'teclado'`.
- `en.destino(n, { acepta(n, d), alEntrar(d, n), alSalir(d, n), dx, dy, casa, iman, resalte })`. Un destino que no acepta no existe para esa pieza. La pieza se posa con su centro en el del destino (más `dx`, `dy`); con `casa: true` ese sitio pasa a ser su casa. El candidato se resalta sin color: sube (`elev` 0,15) y crece 6 %, sumado a lo que el juego le anime; `resalte: false` lo apaga.
- **Imán:** al soltar gana el destino que contiene el centro de la pieza; si ninguno, el más cercano cuyo borde quede a `iman` px o menos. Los niños sueltan cerca, no encima.
- `en.tocable(n, fn(n, como))`: un toque, un clic o Enter. No suelta la pieza tomada.
- Tres formas, siempre activas:
  - **arrastrar:** más de 8 px levanta la pieza, que sigue al puntero sin perder el punto de agarre; con el dedo sube 40 px para que no la tape;
  - **tocar y tocar:** tocar la pieza la toma, tocar un destino la lleva, tocar otra pieza cambia de pieza; tocarla otra vez, tocar fuera o Escape la devuelve. Un segundo toque a menos de 350 ms es un doble toque y la deja tomada;
  - **teclado:** Tab recorre el espejo, Enter o espacio toma, las flechas pasan entre los destinos que la aceptan, Enter suelta y Escape cancela. Tras soltar, el foco va a la siguiente pieza libre.
- `alCancelar` dice por qué volvió: `sin-destino`, `fuera`, `otra-vez`, `escape`, `cambio`, `puntero`, `bloqueo`, `soltarTodo`, `quitada`, `destruir` o `error`.
- `en.estado()`, `en.bloquear(si)` (devuelve lo tomado y no atiende nada), `en.soltarTodo()`, `en.donde(n)` (el destino donde quedó posada, o `null`) y `en.destruir()`, que se llama sola si la escena se destruye.
- `en.quitar(n, rol, { toque: false })` deja de atender un nodo (`rol`: `'tomable'`, `'destino'` o `'tocable'`; sin rol, todos). Sin roles, se quita el `n.toque` que puso la entrada; con `{ toque: false }` también el del juego, para que una carta ya puesta no deje en el espejo un botón que no hace nada. Vale dentro de `alSoltar`: la pieza se posa igual.
- `en.tomar(n, como)` deja una pieza tomada y levantada desde el juego (el paso de una pista), como un toque (`'toque'`) o con el foco (`'teclado'`). Devuelve `n`, o `null` si la entrada está bloqueada o destruida, la pieza no es tomable o el niño tiene el puntero abajo.
- Usa `E.enPunto`, no `elementFromPoint`, y solo el primer dedo. `pointercancel`, perder la captura, el foco de la ventana o la vista: lo arrastrado vuelve a casa sin sacudir. Un nodo quitado estando tomado se suelta solo (`quitada`).
- **Calidad y movimiento:** con `sombrasVivas` en `false` la pieza tomada crece `crecer`, porque levantada casi no se nota; si no, la entrada precalienta las capas de las tomables. Con movimiento reducido el resalte salta a su sitio y los gestos de `anim.js` saltan al final.

### 3.7 `particulas.js` — partículas de papel

`var pa = PP.particulas(E, { capa, max, semilla, precalentar })`. Sin escena viva o sin reloj devuelve `null`. Trocitos de papel (rect, tira, triángulo, círculo, hoja, estrellita roma) dibujados una vez por forma y color, que giran, aletean y se desvanecen.

- `pa.confeti(x, y, o)` (40, menos de 1,5 s), `pa.recortes(x, y, o)` (8 que saltan cerca) y `pa.brillo(x, y, o)` (5 estrellitas doradas alrededor) devuelven cuántas salieron. `o = { n, colores, formas, fuerza, alTerminar }`; `fuerza` de 0,2 a 3.
- `pa.lluvia({ n, colores, formas, fuerza, viento })` devuelve `{ parar(ya), activa }`: 14 hojas a la vez, ambiente lento. Mantiene el reloj despierto (la escena se redibuja en cada cuadro): no es para dejarla siempre.
- `alTerminar` se llama una vez, cuando muere la última de esa emisión. Si no salió ninguna, en el cuadro siguiente, nunca antes de devolver.
- (x, y) van en unidades de la capa. Sin `o.capa` usa una propia (`pp-particulas`) encima de todo y que se mueve con la cámara: sirven las coordenadas de los nodos.
- **Reserva fija:** `max` (120, tope 600) partículas creadas al empezar. Si no caben, se reciclan las más viejas; la lluvia nunca recicla y ocupa como mucho media reserva.
- Un solo nodo sin toque; dos `drawImage` por partícula (sombra corrida en la pantalla y cara). Con `sombrasVivas` en `false`, solo la cara. El reloj solo se despierta mientras hay algo vivo.
- **Calidad:** las cantidades se multiplican por `PP.ajustes.particulas` (0,3 en bajo; con 0 no sale nada). **Movimiento reducido:** confeti, recortes y lluvia no salen; el brillo sale quieto 0,6 s; los `alTerminar` llegan igual y en orden.
- `pa.parar()` (los `alTerminar` pendientes llegan en el cuadro siguiente), `pa.destruir()` (no llama a nadie), `pa.estado()` y `pa.precalentar({ colores, formas })`; al crearlas ya se precalientan las de por defecto. `PP.particulas.paleta`, `.formas` y `.variantes()`. Es adorno: ningún color significa nada.

### 3.8 `titere.js` — títeres

Personajes de cartón con broches: partes rígidas que giran en sus pivotes. Nada se deforma.

- `var t = PP.titere(def)` con `def = { huesos, poses, ciclos, mira, escala }`. Devuelve `null` si la definición no sirve (un padre que no existe, padres en círculo).
  - Hueso: `{ padre, x, y, pieza, px, py, z, angulo, suelo }`. `x`, `y` es su pivote respecto al del padre; `px`, `py`, el punto de la pieza que cae ahí. `pieza` puede ser una función que la devuelve, y así se rehace si cambia la calidad. `suelo: false` para lo que va pegado encima (ojos): no da sombra al tablero. En vez de `pieza`, un hueso puede llevar `dibuja(ctx, n, h)` y `caja: { w, h, cx, cy }`: se dibuja solo (así va la cara, 3.12).
  - Pose: `{ hueso: angulo | { angulo, x, y, escala, z }, ondas: [...] }` o una función `(o, t)`. Los huesos que no nombra vuelven al reposo; una pose que solo trae ondas es un gesto y no mueve los demás.
  - Ciclo: `{ ms, cuadros: [pose, ...] | función(fase, t), ambiente }`. Hay uno principal a la vez; los de `ambiente: true` se suman encima de la pose. Con solo ambiente andando, el títere pide cuadro cuando lo que suma, redondeado a px del lienzo, cambia: respirar quieto da unos pocos cuadros por segundo, no 60. Un ciclo acepta `funcion: función(fase, t)` como otro nombre de `cuadros` con una función. `def.escala` es la escala del nodo cuando `t.nodo` no trae `escala`.
- `t.nodo(E, o)` crea su nodo (las opciones de `E.nodo`), con dibujo propio y `n.tam`, la caja de todas sus poses y ciclos. Un títere tiene un solo nodo. Con `toque: true` la zona es `n.tam` (generosa); `t.reposo` sirve para una más justa.
- `t.pose(nombre | pose, { ms, curva, solo })` (280 ms y curva `papel`) devuelve un manejador de `PP.anim` y corta el ciclo principal. `t.ciclo(nombre, { fase, ms })` devuelve `true` si arrancó; `t.parar(nombre)` corta uno o, sin nombre, todo. `t.mirar('izq' | 'der', { ms })` lo voltea como una carta (160 ms) y `t.espejado()` lo dice.
- También `t.donde(hueso, salida)` (su pivote y sus ejes en la escena, con giro, volteo y escala), `t.hueso(nombre)`, `t.tareas()` (para `PP.precalentar`), `t.refrescar()`, `t.medir()`, `t.estado()` y `t.destruir()`.
- `PP.titeres.muneco({ escala })`: el niño de cartón del catálogo, idéntico a `C.muneco()` en `quieto`. Poses `quieto`, `saluda`, `celebra`, `piensa`, `senala` (con `{ lado }`; también `senalaIzq`, `senalaDer` y `señala`); ciclos `camina` y `respira` (de ambiente).
- `PP.titeres.simple(pieza, { mira, escala })`: un hueso con pivote en la base, para cualquier pieza; gestos `salta`, `asiente`, `niega` (el «no» amable) y `late`.
- `PP.titeres.objeto({ pieza, cara, mira, escala })`: un objeto con cara (una pelota); los gestos de `simple` y `rueda`. `PP.titeres.muneco({ cara })`: el muñeco con cara viva en `t.cara` y las manos 12 px más cerca del brazo.
- **Luz:** con sombras vivas, un hueso girado más de 4 grados en la pantalla copia su sombra corrida abajo a la derecha (no gira con él) y encima su cara; hasta 4 grados va su pieza horneada, y entre 4 y 16 se funden. Volteado o levantado, todo va con sombra viva. Con `sombrasVivas` en `false` va la pieza tal cual: más barato, pero la sombra gira con el hueso.
- **Movimiento reducido:** las poses saltan al final, los gestos no se ven y los ciclos no arrancan; si se reduce a medio ciclo, se corta y vuelve al reposo. Sin Canvas, `t.nodo` devuelve `null`.

### 3.9 `diorama.js` — diorama

`var d = PP.diorama(E, def)`: el «mundo», una caja de cartón con hojas de papel recortado una detrás de otra y piezas del catálogo paradas encima. Sin Canvas devuelve `null`. Uno solo por escena, porque es dueño de `E.camara`: pedir otro sobre una escena que ya tiene uno vivo devuelve ese mismo e ignora `def` (para cambiarlo, `d.destruir()` antes).

- `def = { ancho, marco, capas, ambiente, ambienteActivo, armado, presupuestoMs, semilla, losa }`. `ancho` es el del mundo a profundidad 1 y puede pasar del de la escena.
- **Capas:** `{ nombre, profundidad, z, aplanar, hoja, piezas }`, cada una es una capa de la escena con ese nombre. Profundidad 0 no se mueve, 1 va con la cámara, más de 1 es primer plano. Mide `E.ancho + (ancho − E.ancho) · profundidad` (`d.anchoCapa(nombre)`).
- **Hoja:** `{ color, borde, y, alto, relieve, altura, luz, cinta }`. `borde`: `'recto'`, `'rasgado'`, `'colinas'`, `'montes'`, `'nubes'` o una función. Sale siempre igual (semilla fija) y su sombra cae abajo a la derecha.
- **Piezas:** `{ pieza, x | u, y, pie, hundir, escala, angulo, detras, id, nombre, toque, arrastra, flota, suelta, z, orden, datos }`. Sin `y` se para sobre el borde de la hoja (`d.bordeY(capa, x)`). Las que traen `toque`, `arrastra`, `flota` o `suelta` quedan como nodos de la escena (`d.nodo(id)`), listos para `entrada.js` y `titere.js`; las demás se aplanan. A una tocable no le pongas `detras` ni mucho `hundir`: su zona de toque es su caja entera.
- **Aplanar:** la hoja y las piezas quietas de cada capa se dibujan una vez en losas de 1024 px lógicos como mucho, a la resolución que de verdad se ve (`PP.dpr() × E.escalaCss`, en pasos de 0,25). Si el diorama pasara de la mitad de `PP.ajustes.memoriaMax`, baja la resolución. Se rehacen solas al cambiar la calidad o el tamaño, o cuando carga la letra (`PP.alLetra`), y las viejas siguen a la vista mientras tanto. `def.losa` baja el ancho máximo de una losa (px lógicos, entre 64 y 1024). `d.memoria()` y `PP.diorama.memoria()`.
- **Armado:** `'ya'`, `'tandas'` (8 ms por cuadro) o, por defecto, mixto: 600 ms de corrido y el resto por tandas, de la capa más cercana a la más lejana. `d.listo` y `d.alListo(fn)`.
- **Cámara:** `d.irA(x, { ms, curva, alTerminar })`, `d.poner(x)`, `d.x()`, `d.limites()`, `d.mirar(dx, dy)` (como mucho ±14 y ±8) y `d.seguirPuntero()`, solo con ratón, que devuelve la función que lo quita.
- **Ambiente:** `{ tipo: 'nubes', capa, cuantas, velocidad, en, z, id, ... }`, `{ tipo: 'flota', de }` o una función. `en: [[u, y], ...]` fija dónde empieza cada nube (u de 0 a 1 a lo ancho de la capa); las que no traen su par se reparten con la semilla, y `d.nodo(id + k)` da la nube k. Arranca cuando el mundo está armado; `d.pausar()` y `d.seguir()`. Sin ambiente, quieto dibuja 0 cuadros: para un fondo en el que el niño piensa, `ambienteActivo: false` o `d.pausar()` en la fase de juego (así lo hace el picnic de la sala).
- **Calidad y movimiento:** con `parallax` en `false` o movimiento reducido, `mirar` y `seguirPuntero` no hacen nada, `irA` salta y el ambiente no arranca.
- `d.capa(nombre)` (`{ nombre, profundidad, z, ancho, losas, aplanar, bordeY(x) }`), `d.sueltas()`, `d.rehacer()`, `d.estado()` y `d.destruir()`. Si la escena muere sin `d.destruir()`, el diorama se destruye solo en cuanto algo lo toca.
- `PP.dioramas.aldea(o)` y `PP.dioramas.estacion(o)` devuelven dos definiciones de ejemplo, solo con el catálogo, para una escena de 800 × 450. `o = { ancho, nombres, tocables, marco, ambiente, armado, semilla }`; los nombres de las tocables llegan en `o.nombres` (aldea: `casaAmarilla`, `casaAzul`, `casaMorada`; estación: `cohete`, `nave`, `panelIzquierdo`, `panelDerecho`).

### 3.10 `interfaz.js` — interfaz de papel

Componentes HTML con clases `pp-ui-*`, que devuelven su elemento y reciben todos los textos y nombres accesibles. Un solo `<style id="pp-ui-css">`, que se inyecta al pedir el primer componente. Su fibra va como dirección `blob:` (una por página, que no se suelta), no como dataURL: cada elemento que resuelve `var(--pp-fibra)` vuelve a leer el valor entero, y con los 87 KB del dataURL un recálculo de estilos de la página de banco costaba unos 400 ms con CPU ×6, contra unos 10 ms. Sin `URL.createObjectURL` queda el dataURL; `PP.ui.textura()` sigue devolviendo dataURL. El texto va siempre en HTML sobre papel claro, nunca en canvas.

- `PP.ui.tablero({ contenido })`, el cartón kraft donde se pega lo demás; `PP.ui.panel({ titulo, contenido, cinta })`, una hoja crema con cinta (`'esquinas'`, `'arriba'` o `false`), con `p.cuerpo` y `p.pon(contenido)`; `PP.ui.rotulo(texto)`, una tira de cinta con un texto corto.
- `PP.ui.boton({ texto, icono, iconoAlFinal, primario, chico, apagado, nombre, alPulsar })`, con `b.pon(texto)` y `b.apagar(si)`. Sin texto queda cuadrado y necesita `nombre`; sin los dos, `console.warn`.
- `PP.ui.barra({ botones, nombre, fija })`: tira fija abajo que respeta el área segura del teléfono; `fija: false` la deja en el flujo. Mientras una barra fija está en la página, la raíz lleva `scroll-padding-bottom` igual a su alto más 12 px (el aro de foco), y al quitarla vuelve el que había: con Tab, lo enfocado no queda debajo. La vigila un `ResizeObserver`; sin él no se reserva nada.
- `PP.ui.tarjeta({ contenido, alPulsar, nombre, elegida, apagado })`, con `t.elegir(si)` y `t.apagar(si)`. Con `alPulsar` es un `<button>`.
- `PP.ui.gemas({ n, nombre })`, con `g.pon(n)`, y `PP.ui.pasos({ total, hecho, nombre, separador })`, con `p.pon(hecho)`: un punto por paso (60 como mucho), nunca porcentajes ni aciertos.
- `PP.ui.globo(E, nodo, { texto, lado, dx, dy, dentro, capa })`: globo anclado con `E.ancla` a un nodo o a un punto. Si del lado pedido no cabe en la escena, pasa a otro, se corre o se angosta: nunca desborda la página. Solo informa: no recibe toques. Trae `g.pon(texto)`, `g.quitar()`, `g.acomodar()` (si el juego movió el nodo) y `g.lado`. Sin escena devuelve el globo suelto.
- `PP.ui.icono(nombre, px, { color })`, con los nombres de `PP.ui.iconos`: piezas de papel pasadas a imagen una sola vez. `PP.ui.textura('kraft' | 'crema' | 'fibra')` da un fondo para repetir.
- `PP.ui.colores`, `PP.ui.pares` y `PP.ui.contraste(a, b)`: los colores declarados, las parejas de texto y fondo que usa la hoja de estilos y el cálculo con que la prueba comprueba el contraste AA.
- `PP.ui.estilos()` inyecta la hoja y `PP.ui.limpiar()` olvida íconos y texturas ya hechos (también solo, cuando cambia la calidad o carga la letra).

Estados por clase: `is-apagado`, `is-elegida`, `is-hecho`, `is-actual`. Foco visible de dos tonos, entero en un `::after` y sin `outline` (en Chrome, un outline, aunque sea transparente, pasa el texto del control a suavizado en grises): una banda azul muy oscura (`#0F2240`) de 3 a 6 px por fuera del borde, que llega sola a 3:1 sobre el kraft, también bajo la sombra de contacto, y una blanca de 6 a 9 px para los fondos oscuros que ponga un juego. Botones y tarjetas de 64 px de alto o más (48 el botón `chico`). Sus movimientos son transiciones de CSS, no del reloj, y se apagan con movimiento reducido. La fuente la pone la página: el motor no carga ninguna.

### 3.11 Límites conocidos

Lo que los módulos declaran como límite. El detalle está en cada cabecera.

- **No se ha medido en un teléfono de verdad.** Todo FPS y todo primer cuadro salen de Chrome de escritorio con la CPU frenada ×6: frena la CPU, no el procesador gráfico, la memoria ni el calor. La memoria es una cuenta (ancho × alto × 4 por lienzo), no una medida del navegador.
- **`PP.memoria()` no lo cuenta todo.** Fuera de su cuenta quedan las losas del diorama (`PP.diorama.memoria()`), los recortes de las partículas (hasta 160 variantes por resolución, `PP.particulas.variantes()`) y los mapas de bits propios de un juego. El tope de 96 MB vale para la caché del núcleo, no para la página.
- **El diorama pesa en `dpr` alto.** Con la escena a 800 px CSS, la aldea son 7,5 / 30 / 47 MB en `dpr` 1 / 2 / 3 (en 3 baja la resolución por el tope de la mitad de `memoriaMax`). En un teléfono de 390 px con `dpr` 3, unos 17 MB. Con nubes andando dibuja de 12 a 24 cuadros por segundo; las capas que crea no se pueden quitar de la escena.
- **Partículas y escena muerta.** La escena no avisa al destruirse: si el reloj dormía, las partículas guardan la escena hasta el próximo cuadro. Llama a `pa.destruir()` antes de `E.destruir()`.
- **Sombra viva del títere solo en huesos girados más de 4 grados.** Hasta ahí va la pieza horneada. Con `sombrasVivas` en `false` (calidad baja) la sombra gira con el hueso. El brazo no tiene codo.
- **Entrada:** una pieza sin `nombre` no tiene botón en el espejo y no se juega con teclado. `n.casa` es del juego: si mueves la pieza a mano (otra distribución al girar el teléfono), cámbiala también.
- **Giro grande y espejo.** Posada, una pieza lleva su sombra y su canto horneados y giran con ella. Con giros chicos (`sacudir`) no se nota; con media vuelta o una `escalaX` negativa fija, la luz deja de venir de arriba a la izquierda. Un personaje que mira al otro lado necesita su pieza espejada hecha aparte, o un títere (3.8), que compone la sombra aparte.
- **Piezas de texto del catálogo.** No tienen receta: `PP.capas` devuelve `null` para ellas, y `PP.medida` les quita el margen de sombra según su `.altura`, que `piezas.js` ya les pone. Una pieza sin receta que no traiga `.altura` se mide como de altura 2: si se hizo con otra, mide de más. Si la letra carga después de pedirlas, el núcleo las repinta y la escena, el diorama y la interfaz se enteran (3.2), pero los mapas de bits propios de un juego que copiaron una pieza con texto no se rehacen solos.
- **El trabajo de CPU de `medir()` es solo el de su prueba** (150 copias por cuadro), no el del juego. Sus umbrales (1,5 y 6 ms) salen de Chrome de escritorio con la CPU frenada, que frena parejo solo las tareas largas: con CPU ×6 el p95 va de 1,7 a 5 ms, y con CPU ×3 queda en el borde entre alto y medio. `vigilar()` sigue mirando solo los FPS.
- **La reserva de la barra necesita `ResizeObserver`** y guarda las barras fijas que vio, aunque se quiten. Los íconos siguen pasando por `toDataURL` (unos 230 ms con CPU ×6 en la página de banco, que tiene 38).
- **`vigilar()` nunca sube el nivel.** Si vigila durante una carga larga, los cuadros lentos lo bajan y no vuelve: `dejarDeVigilar()` antes de cargar. Si el juego deja elegir la calidad a mano, también.
- **`medir()` con la página oculta no mide** (motivo `oculta`) y nadie vuelve a medir solo, salvo con `o.esperar`.
- **Mientras una pieza se sacude o flota**, `n.x` trae el vaivén puesto: se lee con `PP.anim.base`. No van bucles dentro de una `sec`.
- **La caja de toque no gira** ni sigue un `toque` `{ w, h, dx, dy }` al escalar. Si la escala de un ancestro cambia sin que cambie la ventana ni el contenedor, hay que llamar a `E.reajustar()`.
- **Un ancla cuyo nodo se quita** deja de seguirlo y su elemento se queda a la vista: quien la puso llama a la función que lo suelta.
- **Un nodo lleva un solo globo:** el nuevo quita al anterior, y si el nodo se quita, su globo se va con él.
- **La interfaz mira el movimiento reducido al crear cada componente:** si `PP.ajustes.movimiento` cambia después, los que ya existen se quedan como nacieron. Los íconos y texturas se hacen una vez: tras un cambio de calidad o de letra se olvidan, pero los ya puestos en la página se quedan como nacieron.

### 3.12 `cara.js` — caras vivas

`PP.cara(def)`: cejas, ojos con pupila, párpados y boca, en un solo hueso que se dibuja solo y con estado propio. Por eso el títere camina y cambia de expresión a la vez, y la misma cara va en una cabeza o en un objeto. Normalmente la crea `titere.js` (`muneco({ cara })`, `objeto({ cara })`) y queda en `t.cara`.

- `def = { estilo, ojo, ceja, boca, nariz, tinta, caracter, expresion, semilla, escala }`, todo opcional. `estilo`: `redondo` (el elegido por Rafael), `boton` o `medialuna`. El origen es el punto medio entre los ojos.
- `c.expresion(nombre | números, { ms, curva })`: `neutra`, `feliz`, `sorprendido`, `curioso`, `pensando`, `concentrado`, `orgulloso` y `casi` (ánimo tras un error). Son números con tope, no imágenes: nunca enojo, llanto ni susto, y se distinguen por forma.
- `c.mirar(dx, dy)`, `c.mirarA(x, y)` (punto de la escena), `c.seguir(nodo | función | null)`, `c.parpadear()` y `c.vida(true)`: parpadeos y miradas cortas a ritmo irregular, que se redibujan solo mientras algo se mueve. Con movimiento reducido no hay vida. Con vida el reloj queda despierto; apágala en un fondo en el que el niño piensa.
- `caracter = { exagera, ritmo, parpadeo, miradas }`. Dos caras con la misma `semilla` parpadean a la vez: dales distinta.
- Excepción a la regla 5: por cuadro recorta (`clip`) cada ojo y pinta la pupila con `arc`. 10 personajes con cara, cambiando y parpadeando, dan p5 de 53 FPS con CPU ×6.

### 3.13 `rasgos.js` — catálogo de partes

`PP.rasgos.hacer({ id, color, color2, ancho, alto, sinClave })` devuelve la pieza, o `null` si el id no existe. `PP.rasgos.lista` dice de cada uno su grupo, el hueso donde va y sus valores por defecto; `PP.rasgos.deGrupo(g)` los lista. Grupos del cuerpo: `cabeza`, `oreja`, `torso`, `brazo`, `mano`, `pierna`, `pie` y `objeto`; de animal, `tronco`, `cuello`, `pata`, `orejas`, `hocico` y `cola`; de criatura, `bulto`, `brazoC`, `manoC`, `piernaC` y `pieC`. Extras: `pelo`, `gorro`, `cara` (lentes), `antena` y `adorno`. La clave de caché lleva tamaño y colores; `sinClave: true` no la guarda. Sin marcas ni puntas; torso y piernas siempre con ropa. Un rasgo nuevo pasa por la revisión infantil y por Rafael. `PP.rasgos.tonos` son los 12 tonos de piel de `assets/ui.js` y `PP.rasgos.peinados`, 19 combinaciones de pelos de adelante y de atrás. Para la hoja con todos: `_local/proto-maths-personajes-elenco.html#hoja`.

### 3.14 `personaje.js` — personajes en datos

Un personaje es un JSON en `assets/papel/personajes/<id>.json` (20 KB como mucho): esqueleto (`persona`, `cuadrupedo`, `criatura` u `objeto`), proporciones, rasgos, cara y carácter. El formato está en la cabecera del módulo.

- **Usarlo en un boceto:** `// usa: motor-papel` y `// personajes: pompon chispa`; después, `var t = PP.personajes.crear('pompon')`, que es un títere con `t.cara` y `t.datos`. El build mete solo los pedidos y falla si falta uno, si no es JSON, si pesa de más o si su id no es su nombre.
- `PP.personaje(json, { escala, sinClave })` arma uno suelto; con datos malos da `null` y un `console.error`. `PP.personaje.validar(json)` devuelve `{ ok, errores: [{ donde, codigo, valor }], datos }`: recorta los números y rechaza claves, rasgos y colores que no conoce. `prueba_personaje.js` valida todos los de la carpeta.
- **Persona:** con todo en 1 torso y pies caen donde los del muñeco con cara; crece hacia arriba y los pies no se mueven. A diferencia del muñeco, no tiene huecos: cada pieza se monta sobre su vecina en todas las poses y con cualquier proporción (brazos y piernas detrás del torso, orejas detrás de la cabeza), y `prueba_personaje.js` lo mide. La bufanda (`cuello: true`) sigue el cuello con `dy: -44`. `PP.esqueletos.proporciones` da los rangos. Mismas poses y ciclos que el muñeco, ajustados a su cuerpo.
- **Piel y pelo:** `piel`, `colorPelo` y `peinado` pintan de una vez. La cara se ajusta para leerse en cualquier tono (2,2:1 o más en boca, cejas y ojos cerrados): boca y nariz según la piel, la ceja rubia más oscura en piel clara, la cobriza más clara en piel oscura y, si no basta, un borde más claro detrás de la ceja o del ojo cerrado. Un color puesto en `cuerpo` o en `cara` manda.
- **Editor:** `_local/proto-maths-personajes-editor.html` (`prototipos/maths-personajes/editor.js`) los arma, los prueba y exporta el JSON. Guarda en `localStorage` (`samsan:editor-personajes`).
- **Cuatro patas (`cuadrupedo`):** cuerpo de lado mirando a la derecha, cabeza de frente, mismo suelo. `piel` y `piel2` (segundo color: hocico, barriga, patas, punta de la cola) pintan de una vez. Con hocico no lleva nariz y la boca va sobre él. Las poses de la persona más `asiente` y `niega`; hacia atrás señala con la cabeza y la cola; ciclos `camina`, `respira` y `cola` (de ambiente).
- **Criatura o robot (`criatura`):** un cuerpo de una pieza con la cara encima; brazos y piernas opcionales. Sin piernas se apoya en el suelo y camina a saltitos. Al pensar se rasca la cabeza por fuera, para no taparse la cara.
- `PP.esqueletos.proporcionesDe`, `cuerpoDe` y `sitios` dicen de cada esqueleto sus rangos, sus rasgos por defecto y lo que puede faltar (`null`). La prueba mide las uniones con el contorno real de cada pieza, en todas las poses, con todos los rasgos y en los extremos.
- **Objeto:** cuerpo del grupo `objeto` con cara y extras; gestos de `PP.titeres.objeto`.
- 10 personajes caminando y parpadeando dan p5 de 48 FPS con CPU ×6.

## 4. Receta: un boceto con el motor

El punto de partida es `prototipos/maths-plantilla/papel.js`: una escena, tres tarjetas, una caja, tomar y soltar con ratón, dedo y teclado, gesto de acierto, gema y limpieza, en unas 200 líneas comentadas. El ejemplo grande, con todos los módulos, es la sala (`prototipos/maths-papel/sala.js`).

1. Copia la plantilla a `prototipos/<materia>-<tema>/<nombre>.js` (la carpeta debe empezar por una materia con bioma). La cabecera lleva `// titulo: ...`, `// usa: motor-papel` y `// usa: cascaron`.
2. Cambia `NIVEL` y `TXT`, las posiciones de `colocar()` (una distribución horizontal y otra vertical) y la regla de `alSoltar()`.
3. `python tools/build.py --boceto <carpeta>/<nombre>` escribe `_local/proto-<carpeta>-<nombre>.html` y no toca nada más.
4. Míralo con `tools/papel/captura.py` en `pc` y `celular` (con `--auditar` y un `--guion` que pulse `#play` y juegue), mide que quieta no dibuja y corre el humo.

Errores típicos que la plantilla ya evita:

- `P.inicio`, `P.final` y `P.gemaCentro` de `proto-comun.js` son del mundo heredado de pixel art y usan `setTimeout`: en papel, las pantallas van con `PP.ui` y la espera es un número dentro de `PP.anim.sec`. La gema de acierto ya hecha es `P.gemaPapel(E, x, y, alTerminar, { particulas, alAparecer })` de `prototipos/comun/cascaron-papel.js` (con `// usa: cascaron`). El botón de empezar debe tener `id="play"`: lo pulsa el humo.
- Una palabra impresa en papel es `C.palabra({ texto, ancho, alto })`, no un `fillText` a mano: la letra se ajusta al ancho y se repinta sola si Nunito carga después.
- Un brillo de pista que late sin parar mantiene el reloj despierto: `PP.anim.latir(n, { vueltas: 3 })` late y termina. Igual con el ambiente: mientras el niño piensa, la escena se duerme (sin `respira` ni nubes, como el picnic).
- Un botón solo de ícono lleva `nombre`; si no, `PP.ui.boton` avisa en la consola.
- Sin Canvas (jsdom) `PP.escena` devuelve `null`: hay que dejar la página viva y salir, no seguir con `E.nodo`.
- Una pieza sin `nombre` no tiene botón y no se juega con teclado; `orden` da el orden de Tab.
- `n.casa` es del juego: al cambiar de distribución hay que moverla junto con la pieza, o vuelve al sitio viejo.
- En el teléfono `E.vertical` es `true`: un tamaño lógico más angosto (360 × 540) da piezas más grandes. En 1366 × 768 la escena se limita por el alto de la ventana, o no cabe sin scroll.
- Un mapa de bits propio (la caja) se bota en `PP.calidad.alCambiar`, no en `PP.limpiar`.
- Al salir: `pa.destruir()` antes que `E.destruir()`, y también `en.destruir()`, `PP.calidad.dejarDeVigilar()` y las funciones que quitan las suscripciones.

## 5. Quién toca qué

El motor ya está construido. De aquí en adelante lo puede cambiar quien lo necesite para un tema o un boceto, con cuatro condiciones:

1. **Solo cambios aditivos** (regla 12 de la sección 1 y regla 6 de `CLAUDE.md`): una opción, una función o una pieza nueva. Lo que ya existe da el mismo resultado; si hay que cambiar un comportamiento, lo decide Rafael.
2. **Con su prueba:** cada cambio en `assets/papel/<modulo>.js` lleva su caso en `tools/papel/prueba_<modulo>.js` (uno bueno y uno que debe fallar) y, si se ve, su fila en `verify_papel_motor.py` y su página de banco (`demo_<modulo>.js`).
3. **Con su copia rota:** la mutación que deshace el cambio entra al control negativo de la prueba (o a `tools/control_negativo_papel_motor.py`) y tiene que salir rechazada.
4. **Con el contrato al día en el mismo cambio:** la cabecera del módulo y este documento.

Un módulo que necesita algo de otro lo pide por su función pública (`PP.alLetra`, `PP.calidad.alCambiar`, `E.alCambiarTamano`), no leyendo sus internos.

## 6. Cómo se prueba

1. **Lógica, en jsdom:** `node tools/verify_papel.js <modulo>`. Usa `tools/papel/banco.js`: un Canvas falso que anota cada `drawImage` con su matriz y su alfa, y el reloj en manual. Cada función pública tiene prueba con un caso bueno y uno que debe fallar. Corre en Actions.
   - `banco.cargar(modulos, { dpr, reducido, sinCanvas, nucleos, visible })`. `nucleos` finge los núcleos del aparato (8 si no se da), porque la partida de `calidad.js` depende de ellos y jsdom da los de la máquina. `visible` pone la página a la vista, que `PP.calidad.medir` necesita.
   - Como el Canvas real, el falso ignora un `globalAlpha` fuera de 0 a 1.
   - La prueba del núcleo cubre también la letra, `C.palabra` y `P.gemaPapel` del cascarón; su control negativo rompe copias de `papel.js`, `piezas.js` y `prototipos/comun/cascaron-papel.js` (`NUCLEO_ARCHIVO`, `PIEZAS_ARCHIVO`, `CASCARON_ARCHIVO`). `prueba_interfaz.js` prueba además `tools/humo_prototipos.js` y `tools/papel/medida_motor.js`, con su control negativo (`--control`, `--sin-control`; `PAPEL_INTERFAZ`, `PAPEL_HUMO`, `PAPEL_MEDIDA_MOTOR`).
2. **En Chrome real:** `banco.pagina()` escribe `_local/papel/<modulo>.html` y `python3 tools/papel/captura.py` la abre en 1366 × 768 y en 390 × 844, corre un guion, toma la captura y audita las zonas de toque. Las capturas se miran.
3. **Rendimiento:** la misma herramienta con `--cpu 6`.
4. **El conjunto, en Chrome real:** `python tools/verify_papel_motor.py [paginas] [--rapido] [--estricto]`. Rearma cada página de banco con su `demo_<pagina>.js` en `_local/papel/verificacion/` (nucleo, calidad, anim, escena, interfaz, entrada, particulas, titere, diorama y la sala, que se salta con aviso mientras no exista su demo) y la mira en 1366 × 768 y 390 × 844. Comprueba, según la fila de su tabla: que carga sin errores de JS, la auditoría de `boceto_verif` (contraste AA, toques de 44 px, sin desborde), todo a la vista, escena quieta sin dibujar y con el reloj dormido, espejo sobre su nodo, percentil 5 de 30 FPS con CPU ×6 (guiones `medida_<pagina>.js`), medido con la página ya asentada (espera hasta 6 s a que `medir()` termine o a que el reloj se duerma, y dice cuánto esperó; junto a los FPS da el trabajo del reloj por cuadro y la CPU del hilo, y avisa si la máquina pudo estar ocupada, pero la falla sigue siendo falla), primer cuadro en menos de 1,5 s, movimiento reducido sin nada a medias, anillo de foco que contrasta, encima y pulsado con el ratón, y arrastre con ratón y dedo, tocar y tocar y partida solo con teclado. El espía (`tools/papel/medida_motor.js`) anota `alTomar` y `alCancelar` aunque la página no los declare. Deja hojas de contacto en `_local/papel/verificacion/` (`hoja.png`, `hoja-pc.png`, `hoja-estados*.png`) para mirarlas enteras. Sale con 1 si algo falla. No va en Actions.
5. **Su control negativo:** `python tools/control_negativo_papel_motor.py [--rapido] [--solo a,b] [--lista]`. Corre primero la copia sana (debe pasar) y después 25 copias rotas a propósito del motor o de las demos, en `_local/papel/negativo/`, y exige que el verificador rechace cada una por su motivo y con el dato que lo prueba. Nunca toca `assets/papel/` ni `tools/papel/`: el verificador las lee con `--papel` y `--demos`.
6. **Un boceto con el motor:** `python tools/papel/captura.py _local/proto-<carpeta>-<nombre>.html --perfil pc --auditar` (y `celular`, `--guion`, `--cpu 6`) y `node tools/humo_prototipos.js`, que lo carga en jsdom sin Canvas, pulsa `#play` y falla con un error de JS o con un `console.error` (un `console.warn` no cuenta).
