/* ============================================================
   SAMSAN — DIORAMA DEL MOTOR DE PAPEL (assets/papel/diorama.js)
   El «mundo»: una caja de cartón vista de frente, con hojas de papel
   recortado puestas una detrás de otra (cielo, montes, colinas, suelo,
   primer plano) y piezas del catálogo paradas sobre ellas. Al mover la
   cámara, las hojas del fondo se mueven menos y se siente la profundidad.

     var d = PP.diorama(E, {
       ancho: 1600,                                   // ancho del mundo a profundidad 1 (puede pasar del de la escena)
       marco: true,                                   // la caja: cuatro tiras de cartón, su sombra hacia dentro y dos cintas
       capas: [
         { nombre: 'cielo', profundidad: 0.1, hoja: { color: '#BFE3EE', borde: 'recto', y: 0 } },
         { nombre: 'suelo', profundidad: 1, hoja: { color: '#84BA63', borde: 'colinas', y: 320, relieve: 26 },
           piezas: [ { pieza: function () { return C.arbol(); }, x: 300, escala: 1.4 },
                     { id: 'casa', pieza: function () { return C.casa(); }, x: 520, escala: 1.6, toque: true, nombre: 'Casa' } ] }
       ],
       ambiente: [ { tipo: 'nubes', capa: 'cielo', cuantas: 3 }, { tipo: 'flota', de: 'casa' } ]
     });
     d.irA(400, { ms: 900 });   d.nodo('casa');   d.pausar();   d.destruir();

   CAPAS. Cada una es una capa de la escena (E.capa) con ese nombre: el juego puede poner ahí sus nodos.
   profundidad 0 es lo más lejano (no se mueve), 1 va con la cámara, más de 1 es primer plano. Una capa de
   profundidad p mide  E.ancho + (ancho − E.ancho) · p  de ancho (d.anchoCapa(nombre)) y sus piezas se
   colocan en esas unidades. Sin z, las capas van en el orden dado: las de fondo por debajo de la capa
   'escena' del juego (z 0) y las de profundidad mayor que 1 por encima.

   HOJA  { color, borde, y, alto, relieve, bordeAbajo, relieveAbajo, altura, luz, cinta, semilla }
     y         borde de arriba de la hoja (sus picos tocan y; los valles bajan hasta y + relieve)
     alto      alto de la hoja; sin él llega hasta el fondo de la caja
     borde     'recto' | 'rasgado' | 'colinas' | 'montes' | 'nubes' | función(x, anchoCapa) -> 0 a 1 (1 = pico)
     altura    1 a 5, la de PP.pieza: el largo de la sombra que la hoja echa sobre lo de atrás (3)
     luz       0 a 1: cuánto se aclara arriba y se oscurece abajo (1)
     cinta     true: un trozo de cinta en cada punta de la hoja
   El borde sale de una semilla fija (el mismo mundo sale igual siempre) y pasa por la tijera del núcleo
   (PP.temblar). La hoja se hace con PP.pieza: su sombra, su canto y su bisel son los del núcleo, se
   dibujan una vez y quedan en la losa. La luz viene de arriba a la izquierda, así que la sombra de una hoja
   cae abajo a la derecha: se ve en las laderas que miran a la derecha.

   PIEZAS  { pieza, x | u, y, pie, hundir, escala, angulo, detras, id, nombre, toque, arrastra, flota, suelta, z, orden, datos }
     pieza     función que la crea (perezosa) o la pieza ya hecha
     x | u     x en unidades de la capa, o u de 0 a 1 a lo ancho de la capa
     y         sin y, la pieza se para sobre el borde de la hoja en ese x (hundida `hundir` px, 3);
               con y, es su origen, o su base si pie es true
     detras    true: va detrás de la hoja de su capa (asoma por encima del borde)
   Las piezas con toque, arrastra, flota o suelta: true quedan como nodos normales de la escena, en su
   capa: d.nodo(id o nombre) las devuelve para usarlas con entrada.js y titere.js. Lo demás se APLANA.
   Su zona de toque es su caja entera: no le pongas detras ni mucho hundir a una tocable, o se toca también la hoja que la tapa.

   APLANAR. La hoja y las piezas quietas de una capa se dibujan una sola vez en losas: mapas de bits de
   1024 px lógicos de ancho como mucho (2048 px reales; def.losa baja ese tope lógico, entre 64 y 1024), que entran a la escena como nodos cuya pieza es
   { lienzo, ox, oy, ancho, alto } con tam. Las losas vecinas se pisan 2 px reales para que no se vea la junta, y en
   esa franja solo queda lo opaco (con una máscara compuesta en la tarjeta gráfica: nunca se leen píxeles).
   capa.aplanar: por defecto true si nada de la capa es suelto; con piezas sueltas es false (todas las piezas
   son nodos y solo la hoja va en losas). Con aplanar: true y piezas sueltas, las quietas quedan debajo.
   La resolución de las losas es la que de verdad se ve: PP.dpr() × E.escalaCss (como mucho PP.dpr()), en
   pasos de 0,25. Si el diorama entero pasara de la mitad de PP.ajustes.memoriaMax, baja la resolución hasta
   que quepa (la cuenta previa no sabe el alto de las piezas: si al terminar pesó más, se rehace una vez más
   chico y la cuenta queda corregida). Escena a 800 px CSS: aldea 7,5 / 30 / 47 MB y estación 6,9 / 27,5 / 43 MB
   en dpr 1 / 2 / 3 (en dpr 3 bajan a 2,5 por el tope). Teléfono de 390 px (escena a unos 374 px CSS): con dpr 2
   la resolución es 1 (aldea 7,5 y estación 6,9 MB); con dpr 3 es 1,5 (aldea 17 y estación 15,5 MB).
   d.memoria() -> { losas, bytes, res }; PP.diorama.memoria() suma todos los dioramas vivos
   (PP.memoria() no cuenta estas losas). Al cambiar la calidad (PP.calidad.alCambiar) o el tamaño de la
   escena, las losas se rehacen solas; las viejas se quedan a la vista hasta que las nuevas están listas.

   ARMADO. def.armado: 'ya' (todo antes de devolver), 'tandas' (por PP.precalentar, 8 ms por cuadro) o, por
   defecto, mixto: arma lo que quepa en def.presupuestoMs (600) y el resto por tandas. Siempre de la capa
   más cercana a la más lejana. d.listo dice si ya está todo; d.alListo(fn) avisa (de una vez si ya está).
   Las piezas sueltas existen desde el principio.

   CÁMARA. El diorama es dueño de E.camara.x y E.camara.y: cámara = paseo + mirada.
     d.irA(x, { ms, curva, alTerminar })  pasea con PP.anim hasta x (se queda dentro de d.limites()); devuelve su manejador
     d.poner(x)                            lo mismo, de una vez            d.x() -> dónde va el paseo
     d.limites() -> { min, max }           0 y ancho − E.ancho
     d.mirar(dx, dy)                       corre la cámara unos pocos px (±14 y ±8) para dar profundidad
     d.seguirPuntero() -> quitar()         con ratón, la mirada sigue al puntero, suavizada; solo pide cuadros mientras cambia
   Con PP.ajustes.parallax en false o con movimiento reducido, mirar y seguirPuntero no hacen nada e irA salta.

   AMBIENTE (def.ambiente). Pocas cosas y lentas, con PP.anim.onda en bucle:
     { tipo: 'nubes', capa, cuantas (3, máximo 6), y: [de, a], escala: [de, a], velocidad (px por segundo, 6), pieza, semilla, en, z, id }
       en: [[u, y], ...] dónde empieza cada nube (u de 0 a 1 a lo ancho de la capa, y en sus unidades); las que no
       traigan su par se reparten con la semilla. z: el de sus nodos (0). id: d.nodo(id + k) da la nube k (0, 1...).
     { tipo: 'flota', de: id o [ids], alto, giro, ms }      (lo mismo que flota: true en la pieza)
     { tipo: función(d, E, item) -> función que lo para }
   Arranca solo cuando el mundo está armado (def.ambienteActivo: false para que no). d.pausar() lo detiene donde
   va y d.seguir() lo retoma. No arranca con movimiento reducido. Las nubes no van con PP.anim: su posición corre
   seguida, pero el nodo solo se mueve (y la escena solo se dibuja) cuando avanzó medio píxel real; a 6 px/s son
   unos 12 cuadros por segundo en dpr 1 y 24 en dpr 2, no 60. Lo que flota sí va con PP.anim.flotar y dibuja
   cada cuadro. Sin ambiente (o en pausa), quieta dibuja 0. Para un fondo de juego en el que el niño piensa
   mucho rato, mejor ambienteActivo: false (o ambiente: false en los ejemplos).

   ADEMÁS: d.capa(nombre) -> { nombre, profundidad, z, ancho, losas (cuántas tiene ahora), aplanar (si sus piezas quietas
   van en losas), bordeY(x) } · d.bordeY(nombre, x) · d.anchoCapa(nombre) ·
   d.sueltas() · d.rehacer() · d.estado() · d.destruir() (quita nodos, losas, suscripciones y suelta los mapas de bits;
   las capas quedan vacías en la escena, que no tiene cómo quitarlas). Destruido, d.alListo no avisa nunca.
   SI LA ESCENA MUERE (E.destruir()) sin d.destruir(), el diorama se destruye solo en cuanto algo lo toca: un paso
   del armado, un cambio de calidad o de tamaño, un cuadro de seguirPuntero o de las nubes, cualquier llamada suya o
   PP.diorama.memoria(). Lo correcto sigue siendo llamar a d.destruir() antes.
   UN SOLO DIORAMA POR ESCENA: los dos serían dueños de E.camara y sus capas se pisarían por nombre. Por eso
   PP.diorama(E, def) sobre una escena que ya tiene uno vivo devuelve ese mismo e ignora def (para otro, d.destruir()).
   Si la letra carga tarde (PP.alLetra), el diorama rehace sus losas: pudieron hornear una pieza con texto vieja.
   Nombres de capa reservados: 'escena' (la del juego) y la del marco; una capa con esos nombres se prefija con el id
   del diorama, y d.capa(nombre).nombre dice el nombre real en la escena.
   PP.dioramas.aldea(o) y PP.dioramas.estacion(o) devuelven dos definiciones de ejemplo hechas solo con el catálogo,
   pensadas para una escena de 800 × 450. o = { ancho, nombres: { id: 'texto' }, tocables, marco, ambiente, semilla }.
   Ningún texto visible vive aquí: los nombres de las piezas tocables llegan en o.nombres.
   Contrato en docs/motor-papel.md (3.9).
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;

  var LOSA = 1024;             /* ancho máximo de una losa, en px lógicos... */
  var LOSA_PX = 2048;          /* ...y en px reales */
  var SOLAPE_PX = 2;           /* px reales que una losa pisa a la siguiente */
  var MIRA_X = 14, MIRA_Y = 8; /* lo más que d.mirar corre la cámara */
  var SUAVE_MS = 110;          /* constante de tiempo del suavizado de seguirPuntero */
  var PASO_RES = 0.25, RES_MIN = 0.5;
  var ESPERA_REHACER = 200;    /* ms quieto antes de rehacer las losas por un cambio de tamaño o de calidad */
  var PRESUPUESTO = 600;       /* ms que el armado mixto trabaja de corrido antes de seguir por tandas */
  var NUBES_MAX = 6, VEL_MAX = 24;
  var Z_LOSA = -1000, Z_DETRAS = -2000;
  var MEM_MAX = 96 * 1024 * 1024;
  var LEJOS = 100000;          /* el truco del núcleo: la forma se dibuja lejos y en el lienzo solo cae su sombra */
  var FIJA = { profundidad: 0 };          /* capa de mentira para E.aLienzo: la pantalla sin cámara */
  var RELIEVE = { recto: 0, rasgado: 8, colinas: 44, montes: 70, nubes: 24 };
  var vivos = [], serie = 0, fibraTile;
  var tiene = Object.prototype.hasOwnProperty;
  var oPz = { angulo: 0, escala: 1, escalaX: 1, escalaY: 1, alfa: 1, elev: 0 };   /* se reutiliza al pintar piezas en una losa */
  var pt = { x: 0, y: 0 };                                                       /* salida de E.aLienzo */

  function ahora() { return window.performance && window.performance.now ? window.performance.now() : Date.now(); }
  function avisar(e) { if (window.console && console.error) console.error(e); }
  function num(v, defecto) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity ? v : defecto; }
  function entre(v, a, b) { return v < a ? a : v > b ? b : v; }
  function piso4(v) { return Math.floor(v / 4) * 4; }
  function techo4(v) { return Math.ceil(v / 4) * 4; }
  function movOk() { return !PP.ajustes || PP.ajustes.movimiento !== false; }
  function parallaxOk() { return movOk() && (!PP.ajustes || PP.ajustes.parallax !== false); }
  /* Azar fijo: de un índice y una semilla sale siempre el mismo número de 0 a 1. */
  function azar(i, s) {
    var h = (i | 0) * 374761 + (s | 0) * 668265 + 1013;
    h = (h ^ (h >>> 13)) * 12741;
    h = (h ^ (h >>> 16)) * 9973;
    h = h ^ (h >>> 11);
    return (h >>> 0) / 4294967296;
  }
  function soltarLienzo(c) { if (c) { c.width = 0; c.height = 0; } }

  /* Fibra del papel: el mismo ruido del núcleo, en una baldosa que se hace una vez. */
  function fibra(doc) {
    var c, g, img, d, i, s = 5;
    if (fibraTile !== undefined) return fibraTile;
    c = doc.createElement('canvas'); c.width = c.height = 96;
    g = c.getContext ? c.getContext('2d') : null;
    img = g && g.createImageData ? g.createImageData(96, 96) : null;
    if (!img || !img.data) return (fibraTile = null);
    d = img.data;
    for (i = 0; i < d.length; i += 4) {
      s = (s * 16807) % 2147483647;
      d[i] = d[i + 1] = d[i + 2] = 128 + (s / 2147483647 - 0.5) * 44; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return (fibraTile = c);
  }

  /* ---------- Bordes de hoja: una línea de puntos que depende solo de x y de la semilla ----------
     Devuelve { y0, rel, nodos(a, b) -> [[x, y], ...] que cubren de a hasta b, y(x) }.
     La línea va entre y0 (los picos) y y0 + rel (los valles). */
  function crearBorde(tipo, y0, rel, sem, ancho) {
    var B = { y0: y0, rel: rel, tipo: typeof tipo === 'function' ? 'funcion' : tipo };
    var f1 = azar(1, sem) * 6.2832, f2 = azar(2, sem) * 6.2832, f3 = azar(3, sem) * 6.2832;
    var L1 = 470 + 170 * azar(4, sem), L2 = 215 + 90 * azar(5, sem), L3 = 105 + 40 * azar(6, sem);
    var paso = 14, sep, alt;

    if (B.tipo === 'montes') {
      /* Picos y valles alternados: los puntos de control son los vértices, para que los picos queden en punta. */
      sep = Math.max(56, rel * 1.05);
      B.ctrl = function (k, en) {
        var pico = ((k % 2) + 2) % 2 === 1;
        en[0] = k * sep + (azar(k, sem) - 0.5) * sep * 0.5;
        en[1] = y0 + rel * (1 - (pico ? 0.5 + 0.5 * azar(k, sem + 7) : 0.28 * azar(k, sem + 13)));
        return en;
      };
      B.nodos = function (a, b) {
        var out = [], k;
        for (k = Math.floor(a / sep) - 1; k <= Math.ceil(b / sep) + 1; k++) out.push(B.ctrl(k, [0, 0]));
        return out;
      };
      B.y = function (x) {
        var k = Math.floor(x / sep) - 1, p = [0, 0], q = [0, 0], n = 0;
        B.ctrl(k, p); B.ctrl(k + 1, q);
        while (q[0] < x && n++ < 4) { k++; p[0] = q[0]; p[1] = q[1]; B.ctrl(k + 1, q); }
        return q[0] === p[0] ? p[1] : p[1] + (q[1] - p[1]) * entre((x - p[0]) / (q[0] - p[0]), 0, 1);
      };
      return B;
    }
    if (B.tipo === 'funcion') { paso = 12; alt = function (x) { var v = +tipo(x, ancho); return v > 0 ? (v > 1 ? 1 : v) : 0; }; }
    else if (B.tipo === 'colinas') {
      alt = function (x) { return 0.5 + 0.5 * (0.62 * Math.sin(x * 6.2832 / L1 + f1) + 0.28 * Math.sin(x * 6.2832 / L2 + f2) + 0.1 * Math.sin(x * 6.2832 / L3 + f3)); };
    } else if (B.tipo === 'nubes') {
      /* Una fila de lomos redondos de tamaños distintos. */
      paso = 5; sep = Math.max(12, rel * 1.4);
      alt = function (x) {
        var k0 = Math.floor(x / sep), k, c, r, v, m = 0;
        for (k = k0 - 2; k <= k0 + 2; k++) {
          c = k * sep + (azar(k, sem) - 0.5) * sep * 0.4; r = rel * (0.8 + 0.5 * azar(k, sem + 5));
          v = r * r - (x - c) * (x - c);
          if (v > 0) { v = Math.sqrt(v) / (rel * 1.3); if (v > m) m = v; }
        }
        return m;
      };
    } else if (B.tipo === 'rasgado') {
      paso = 12;
      alt = function (x, i) { return 0.5 + 0.3 * Math.sin(x / 47 + f1) + (azar(i, sem) - 0.5) * 0.4; };
    } else { B.tipo = 'recto'; paso = 44; alt = function () { return 1; }; }

    B.nodos = function (a, b) {
      var out = [], i;
      for (i = Math.floor(a / paso); i <= Math.ceil(b / paso); i++) out.push([i * paso, y0 + rel * (1 - alt(i * paso, i))]);
      return out;
    };
    B.y = function (x) {
      var i = Math.floor(x / paso), ya = y0 + rel * (1 - alt(i * paso, i)), yb = y0 + rel * (1 - alt((i + 1) * paso, i + 1));
      return ya + (yb - ya) * (x / paso - i);
    };
    return B;
  }
  /* La línea ya cortada a mano: los puntos del borde pasados por PP.temblar una sola vez, de punta a punta,
     para que todas las losas de la capa corten por el mismo sitio. */
  function filo(B, a, b, yLejos, sem) {
    var pts = B.nodos(a, b), n = pts.length, out;
    if (typeof PP.temblar !== 'function') return pts;
    out = PP.temblar(pts.concat([[pts[n - 1][0], yLejos], [pts[0][0], yLejos]]), sem);
    return out.slice(0, 2 * n - 1);
  }
  /* El tramo de una línea entre a y b, con sus dos puntas puestas justo en a y en b. */
  function tramo(pts, a, b) {
    var out = [], n = pts.length, i, p, q;
    function en(x) {
      var k;
      for (k = 1; k < n; k++) if (pts[k][0] >= x) break;
      if (k >= n) k = n - 1;
      p = pts[k - 1]; q = pts[k];
      return q[0] === p[0] ? p[1] : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
    }
    out.push([a, en(a)]);
    for (i = 0; i < n; i++) if (pts[i][0] > a + 0.01 && pts[i][0] < b - 0.01) out.push([pts[i][0], pts[i][1]]);
    out.push([b, en(b)]);
    return out;
  }

  function hecho(alTerminar) {
    var m = { activa: false, completa: true, parar: function () { return m; }, luego: function (fn) { if (typeof fn === 'function') fn(true); return m; } };
    if (typeof alTerminar === 'function') { try { alTerminar(); } catch (e) { avisar(e); } }
    return m;
  }

  /* ============================================================ */
  PP.diorama = function (E, def) {
    if (!E || typeof E.nodo !== 'function' || typeof E.capa !== 'function' || E.destruida) return null;
    /* Uno solo por escena: si ya hay uno vivo, se devuelve ese y def se ignora (para otro, d.destruir() antes). */
    for (var v = 0; v < vivos.length; v++) if (vivos[v].escena === E && !vivos[v].destruido) return vivos[v];
    def = def || {};
    var doc = (E.el && E.el.ownerDocument) || document;
    var prueba = doc.createElement('canvas');
    if (!prueba.getContext || !prueba.getContext('2d')) return null;       /* sin Canvas no hay diorama */

    var d = {}, id = 'dio' + (serie++);
    var capas = [], porNombre = {}, sueltas = [], porClave = {}, oyentes = [];
    var marco = null, marcoCapa = id + '-marco', marcoNodos = [];
    var res = 1, firma = '', gen = 0, proceso = null, esperaRehacer = null;
    var listo = false, destruido = false, total = 0, hechas = 0, armadoMs = 0, t0Armado = 0, rehechos = 0;
    var bytes = 0, nLosas = 0, estUltima = 0, factorEst = 1, corregida = '';
    var anchoMundo = num(def.ancho, 0) > 0 ? def.ancho : E.ancho;
    var semilla = num(def.semilla, 7);
    var losaMax = entre(num(def.losa, LOSA), 64, LOSA);        /* ancho máximo de una losa, en px lógicos */
    /* Cámara: paseo (lo anima PP.anim) + mirada (cur persigue a obj). */
    var paseo = { x: 0, escena: E }, cur = { x: 0, y: 0 }, obj = { x: 0, y: 0 };
    var puestaX = NaN, miraPuesta = 0, siguiendo = false, quitarTic = null, quitarPuntero = null;
    var amb = { quiere: def.ambienteActivo !== false, anda: false, items: [], quitarNubes: null };
    var quitarCalidad = null, quitarTamano = null, quitarLetra = null, dprPiezas = PP.dpr(), muriendo = false;

    /* La escena puede morir sin que nadie llame a d.destruir(): cada entrada (armado, calidad, tamaño, reloj,
       cámara) lo mira y, si murió, el diorama se destruye solo y suelta losas, suscripciones y memoria. */
    function muerta() {
      if (!destruido && !muriendo && E.destruida) d.destruir();
      return destruido || (muriendo && !!E.destruida);
    }

    /* ---------- Capas ---------- */
    function anchoDe(p) { var a = E.ancho + (anchoMundo - E.ancho) * p; return a > E.ancho ? a : E.ancho; }
    function sangreDe(p) { return Math.ceil(MIRA_X * (p > 1 ? p : 1)) + 6; }
    function leerCapas() {
      var lista = def.capas || [], i, c, L, H, h, tipo, rel, k, q, zF = -10 * lista.length, zP = 10, pedido, nombre;
      for (i = 0; i < lista.length; i++) {
        c = lista[i] || {};
        pedido = c.nombre === undefined || c.nombre === null ? null : String(c.nombre);
        /* 'escena' es la capa del juego y la del marco es del diorama: con esos nombres la capa se prefija (d.capa(pedido).nombre dice el real). */
        nombre = pedido === null ? id + '-capa' + i : pedido === 'escena' || pedido === marcoCapa ? id + '-' + pedido : pedido;
        L = { def: c, nombre: nombre, p: num(c.profundidad, 1), piezas: [], losas: [], nuevas: [],
          hoja: null, borde: null, pts: null, ptsAbajo: null, x0: 0, x1: 0, yT: 0, yB: 0, n: 0, w: LOSA, ancho: 0, sangre: 0, sueltas: 0 };
        L.z = num(c.z, L.p > 1 ? (zP += 10) : (zF += 10) - 10);
        L.sem = semilla * 31 + i * 17 + 3;
        h = c.hoja;
        if (h) {
          tipo = typeof h.borde === 'function' ? h.borde : (tiene.call(RELIEVE, h.borde) ? h.borde : 'recto');
          rel = typeof tipo === 'function' ? num(h.relieve, 40) : num(h.relieve, RELIEVE[tipo]);
          if (tipo === 'recto') rel = 0;
          H = L.hoja = { color: typeof h.color === 'string' ? h.color : '#F1E4C6', tipo: tipo, y: num(h.y, 0), alto: num(h.alto, 0) > 0 ? h.alto : null, rel: rel,
            tipoAbajo: h.bordeAbajo || 'recto', relAbajo: 0, altura: entre(num(h.altura, 3), 1, 5), grosor: 2, luz: entre(num(h.luz, 1), 0, 1), cinta: h.cinta || null,
            sombra: entre(num(h.sombra, 1), 0, 1.5), sem: num(h.semilla, L.sem), techo: 0, llena: false, banda: 200 };
          H.relAbajo = H.tipoAbajo === 'recto' ? 0 : num(h.relieveAbajo, typeof H.tipoAbajo === 'function' ? 12 : RELIEVE[H.tipoAbajo] || 8);
          H.margen = 8 + 9 * H.altura + H.grosor;
        }
        for (k = 0; k < (c.piezas ? c.piezas.length : 0); k++) {
          q = c.piezas[k];
          if (!q || !q.pieza) continue;
          L.piezas.push({ def: q, capa: L, pz: null, nodo: null, x: 0, y: 0, escala: num(q.escala, 1), angulo: num(q.angulo, 0), detras: q.detras === true,
            suelta: !!(q.toque || q.arrastra || q.flota || q.suelta === true), x0: 0, y0: 0, x1: 0, y1: 0, flota: q.flota || null });
          if (L.piezas[L.piezas.length - 1].suelta) L.sueltas++;
        }
        /* Sin decirlo: se aplana si nada es suelto; con piezas sueltas, todas quedan de nodos (así conservan su orden). */
        L.aplanar = c.aplanar === undefined ? L.sueltas === 0 : c.aplanar !== false;
        if (!L.aplanar) for (k = 0; k < L.piezas.length; k++) L.piezas[k].suelta = true;
        capas.push(L);
        porNombre[L.nombre] = L;
        if (pedido !== null && pedido !== L.nombre) porNombre[pedido] = L;
      }
    }
    /* Lo que depende del tamaño lógico de la escena: ancho de cada capa y su borde. */
    function medirCapas() {
      var i, k, L, H, s, M, y0, fin, sig;
      for (i = 0; i < capas.length; i++) {
        L = capas[i]; H = L.hoja;
        L.ancho = anchoDe(L.p); L.sangre = s = sangreDe(L.p);
        E.capa(L.nombre, { profundidad: L.p, z: L.z });
        if (!H) { L.borde = null; continue; }
        M = H.margen + 6;
        /* La banda que se ve de la hoja: desde su borde hasta donde empieza la hoja más cercana que la tapa. */
        y0 = H.y > 0 ? H.y : 0; fin = H.alto === null ? E.alto : Math.min(E.alto, H.y + H.alto);
        for (k = 0; k < capas.length; k++) {
          sig = capas[k];
          if (sig === L || !sig.hoja || sig.z < L.z || (sig.z === L.z && k < i)) continue;
          if (sig.hoja.y > y0 + 20 && sig.hoja.y + sig.hoja.rel * 0.5 < fin) fin = sig.hoja.y + sig.hoja.rel * 0.5;
        }
        H.banda = Math.max(50, fin - y0);
        /* Una hoja recta que empieza en el techo de la caja (o más arriba) es un fondo entero: su borde queda fuera. */
        H.llena = H.tipo === 'recto' && H.y <= 0;
        L.borde = crearBorde(H.tipo, H.llena ? -(s + M + 12) : H.y, H.rel, H.sem, L.ancho);
        H.techo = H.llena ? -s : H.y - 8 - (H.sombra > 0 ? 6 + 3 * H.altura : 0);
        L.pts = filo(L.borde, -s - M - 60, L.ancho + s + M + 60, E.alto + 400, H.sem);
        L.ptsAbajo = H.alto === null ? null :
          filo(crearBorde(H.tipoAbajo, H.y + H.alto - H.relAbajo, H.relAbajo, H.sem + 101, L.ancho), -s - M - 60, L.ancho + s + M + 60, -400, H.sem + 101);
      }
    }

    /* ---------- Piezas ---------- */
    function medida(pz) {
      var m = null;
      if (typeof PP.medida === 'function') { try { m = PP.medida(pz); } catch (e) { m = null; } }
      if (!m || !(m.w > 0)) m = { w: pz.ancho || 1, h: pz.alto || 1, cx: 0, cy: 0 };
      return m;
    }
    /* Crea la pieza (si hace falta), la mide y deja en rec dónde va su origen y cuánto ocupa con sus sombras. */
    function resolver(rec, recrear) {
      var q = rec.def, L = rec.capa, pz = rec.pz, m, e = rec.escala, x, y, base, r;
      if (!pz || (recrear && typeof q.pieza === 'function')) {
        try { pz = typeof q.pieza === 'function' ? q.pieza() : q.pieza; } catch (err) { avisar(err); pz = null; }
      }
      if (!pz || !(pz.lienzo || pz.partes)) { rec.pz = null; return false; }
      rec.pz = pz;
      m = medida(pz);
      x = typeof q.u === 'number' ? q.u * L.ancho : num(q.x, 0);
      base = (m.cy + m.h / 2) * e;
      if (typeof q.y === 'number') y = q.pie ? q.y - base : q.y;
      else y = (L.borde && !L.hoja.llena ? L.borde.y(x) : E.alto) + num(q.hundir, 3) - base;
      rec.x = x; rec.y = y;
      if (rec.angulo) {
        r = Math.sqrt(Math.pow(Math.abs(m.cx) + m.w / 2, 2) + Math.pow(Math.abs(m.cy) + m.h / 2, 2)) * e;
        rec.x0 = x - r - 10; rec.y0 = y - r - 10; rec.x1 = x + r + 60 * e; rec.y1 = y + r + 60 * e;
      } else {
        rec.x0 = x + (m.cx - m.w / 2) * e - 10; rec.y0 = y + (m.cy - m.h / 2) * e - 10;
        rec.x1 = x + (m.cx + m.w / 2) * e + 60 * e; rec.y1 = y + (m.cy + m.h / 2) * e + 60 * e;
      }
      return true;
    }
    function nodoSuelto(rec, extra) {
      var q = rec.def, op, n, k;
      if (!resolver(rec, false)) return null;
      op = { pieza: rec.pz, x: rec.x, y: rec.y, escala: rec.escala, angulo: rec.angulo, capa: rec.capa.nombre, z: rec.detras ? Z_DETRAS : num(q.z, 0),
        toque: q.toque || false, arrastra: !!q.arrastra };
      if (q.id !== undefined && q.id !== null) op.id = q.id;
      if (q.nombre) op.nombre = q.nombre;
      if (q.orden !== undefined) op.orden = q.orden;
      if (q.datos !== undefined) op.datos = q.datos;
      if (extra) for (k in extra) if (tiene.call(extra, k)) op[k] = extra[k];
      n = E.nodo(op);
      if (!n) return null;
      rec.nodo = n;
      sueltas.push(n);
      if (q.id !== undefined && q.id !== null && porClave[q.id] === undefined) porClave[q.id] = n;
      if (q.nombre && porClave[q.nombre] === undefined) porClave[q.nombre] = n;
      return n;
    }
    function crearSueltas() {
      var i, k, L, rec, f;
      for (i = 0; i < capas.length; i++) {
        L = capas[i];
        for (k = 0; k < L.piezas.length; k++) {
          rec = L.piezas[k];
          if (!rec.suelta || !nodoSuelto(rec)) continue;
          if (rec.flota) { f = rec.flota === true ? {} : rec.flota; amb.items.push({ tipo: 'flota', n: rec.nodo, h: null, alto: num(f.alto, 4), giro: num(f.giro, 0.02), ms: num(f.ms, 3200) }); }
        }
      }
    }
    /* Tras un cambio de resolución de las piezas (PP.limpiar), las sueltas vuelven a pedir la suya. */
    function refrescarSueltas() {
      var i, k, L, rec, vieja;
      for (i = 0; i < capas.length; i++) {
        L = capas[i];
        for (k = 0; k < L.piezas.length; k++) {
          rec = L.piezas[k];
          if (!rec.nodo || typeof rec.def.pieza !== 'function') continue;
          vieja = rec.pz;
          if (resolver(rec, true) && rec.nodo.pieza === vieja) rec.nodo.pieza = rec.pz;
        }
      }
      for (i = 0; i < amb.items.length; i++) {
        k = amb.items[i];
        if (k.tipo !== 'nube' || typeof k.hacer !== 'function') continue;
        try { rec = k.hacer(); } catch (e) { rec = null; }
        if (rec && (rec.lienzo || rec.partes) && k.n.pieza === k.pz) { k.n.pieza = rec; k.pz = rec; }
      }
      E.pedir();
    }

    /* ---------- Resolución y memoria ---------- */
    function resDeseada() {
      var d0 = PP.dpr(), k = d0 * Math.min(1, E.escalaCss > 0 ? E.escalaCss : 1), r = Math.ceil(k / PASO_RES - 0.001) * PASO_RES;
      var est = 0, tope, i, L, s, alto;
      /* Siempre en pasos de 0,25: con las losas en múltiplos de 4 px lógicos, sus bordes caen en píxeles enteros. */
      if (r > d0) r = Math.floor(d0 / PASO_RES + 0.001) * PASO_RES;
      if (num(def.resMax, 0) > 0 && r > def.resMax) r = Math.floor(def.resMax / PASO_RES + 0.001) * PASO_RES;
      if (r < RES_MIN) r = RES_MIN;
      /* Cuenta gruesa de lo que van a pesar las losas a resolución 1; si pasa del tope, baja la resolución. */
      for (i = 0; i < capas.length; i++) {
        L = capas[i]; s = L.sangre;
        if (L.hoja) alto = L.hoja.alto === null ? E.alto + s - Math.max(L.hoja.y - 40, -s) : L.hoja.alto + 100;
        else alto = L.piezas.length - L.sueltas > 0 ? 180 : 0;
        est += (L.ancho + 2 * s) * alto * 4;
      }
      /* La cuenta no conoce el alto de las piezas (una antena por encima de la hoja agranda la losa): se corrige con
         lo que de verdad pesó el último armado (factorEst, nunca menos de 1). */
      estUltima = est;
      tope = topeMem();
      while (r > PASO_RES && est * factorEst * r * r > tope) r -= PASO_RES;
      return r;
    }
    function topeMem() {
      var max = PP.ajustes && PP.ajustes.memoriaMax !== undefined ? PP.ajustes.memoriaMax : MEM_MAX;
      return num(def.memoriaMax, 0) > 0 ? def.memoriaMax : max * 0.5;
    }
    function firmaDe(r) { return r + '|' + E.ancho + '|' + E.alto; }
    function lienzo(w, h) {
      var c = doc.createElement('canvas'), g;
      c.width = Math.max(1, Math.ceil(w - 0.001)); c.height = Math.max(1, Math.ceil(h - 0.001));
      g = c.getContext ? c.getContext('2d') : null;
      return g ? { c: c, g: g } : null;
    }
    function losaAncho() { return Math.max(64, Math.min(losaMax, piso4(LOSA_PX / res))); }
    function cuantasLosas(L) { return Math.ceil((L.ancho + 2 * L.sangre + 216) / losaAncho()) + 1; }

    /* ---------- Hojas ---------- */
    /* Lo que va sobre la cara de la hoja (dentro del recorte de PP.pieza y antes de su bisel): el color parejo,
       la luz y la fibra, ancladas a la capa y no a la losa, para que dos losas vecinas no se distingan. */
    function pintarCara(g, L, a, b) {
      var H = L.hoja, y0 = H.llena ? 0 : H.y, lejos = L.yB + 200, gr, tile, pat;
      g.fillStyle = H.color; g.fillRect(a - 4, L.yT - 200, b - a + 8, lejos - L.yT + 200);
      if (H.luz > 0 && g.createLinearGradient) {
        /* Clara arriba y más oscura abajo, donde la tapa la hoja de delante: el hueco entre dos hojas recibe menos luz. */
        gr = g.createLinearGradient(0, y0, H.banda * 0.25, y0 + H.banda);
        if (gr && gr.addColorStop) {
          gr.addColorStop(0, 'rgba(255,255,255,' + (0.17 * H.luz).toFixed(3) + ')'); gr.addColorStop(0.45, 'rgba(255,255,255,0)');
          gr.addColorStop(1, 'rgba(20,14,10,' + (0.17 * H.luz).toFixed(3) + ')');
          g.fillStyle = gr; g.fillRect(a - 4, L.yT - 200, b - a + 8, lejos - L.yT + 200);
        }
      }
      tile = PP.ajustes && PP.ajustes.fibra === false ? null : fibra(doc);
      pat = tile && g.createPattern ? g.createPattern(tile, 'repeat') : null;
      if (pat) {
        g.globalAlpha = 0.45; g.globalCompositeOperation = 'overlay';
        g.fillStyle = pat; g.fillRect(a - 4, L.yT - 200, b - a + 8, lejos - L.yT + 200);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      }
    }
    /* La hoja de una losa: un PP.pieza con el tramo del borde que le toca, más ancho que la losa para que sus
       costados (y las sombras de esos costados) caigan fuera. */
    function hojaDe(g, L, x0, x1) {
      var H = L.hoja, M = techo4(2 * H.margen + 6) - H.margen, a = x0 - M, b = x1 + M, lejos = L.yB + M + 20, forma, abajo, p, i, h = H.altura, minY = 1e9;
      forma = tramo(L.pts, a, b);
      if (L.ptsAbajo) { abajo = tramo(L.ptsAbajo, a, b); abajo.reverse(); forma = forma.concat(abajo); }
      else forma.push([b, lejos], [a, lejos]);
      /* PP.pieza pone su lienzo en la esquina de la forma menos su margen. Para que ese lienzo caiga en píxeles enteros
         de la losa (y dos losas vecinas no remuestreen el mismo borde de dos maneras), la esquina se lleva a la cuadrícula:
         en x ya lo está (a y el margen suman un múltiplo de 4), y en y con una espiga sin área por el costado, que queda fuera. */
      for (i = 0; i < forma.length; i++) if (forma[i][1] < minY) minY = forma[i][1];
      forma.push([a, H.margen + Math.floor((minY - H.margen) * res) / res]);
      /* La penumbra del hueco: la silueta de la hoja, difuminada y casi sin correr (un poco a la derecha, por la luz),
         sobre lo que haya detrás. Es lo que separa una hoja de la de atrás. Se hace como las sombras del núcleo:
         la forma se dibuja lejos y en la losa solo cae su sombra. Una vez, al armar. */
      if (H.sombra > 0 && !H.llena) {
        g.save();
        g.shadowColor = 'rgba(42,30,20,' + ((0.36 + 0.04 * h) * H.sombra).toFixed(3) + ')';
        g.shadowBlur = (6 + 3 * h) * res;
        g.shadowOffsetX = (LEJOS + 1.2 * h) * res; g.shadowOffsetY = 0;
        g.beginPath();
        for (i = 0; i < forma.length; i++) g[i ? 'lineTo' : 'moveTo'](forma[i][0] - LEJOS, forma[i][1]);
        g.closePath();
        g.fillStyle = '#000'; g.fill();
        g.restore();
      }
      p = PP.pieza({ forma: forma, recto: true, color: H.color, altura: h, grosor: H.grosor, fibra: 0, dpr: res, semilla: H.sem,
        encima: function (gp) { pintarCara(gp, L, a, b); } });
      if (p && p.lienzo) { g.drawImage(p.lienzo, -p.ox, -p.oy, p.ancho, p.alto); soltarLienzo(p.lienzo); }
    }
    /* En las columnas en que una losa pisa a su vecina (SOLAPE_PX a cada lado de la junta) solo se queda lo opaco.
       Lo translúcido (sombras y penumbras sobre lo de atrás) se corta justo en la junta en las dos losas: al
       copiarlas, una se desvanece en un píxel mientras la otra aparece, y la sombra no se suma dos veces ni deja raya.
       Sin leer píxeles (getImageData obliga a esperar a la tarjeta gráfica y era casi todo el tiempo de armado):
       la franja se copia a un lienzo chico y se compone consigo misma con destination-in, que eleva su alfa al
       cuadrado; tras 12 vueltas, todo alfa menor que 255 cae a 0 y el 255 queda en 255. Esa máscara, con
       destination-in y recortada a la franja, borra de la losa lo translúcido. */
    var mascara = null;
    function limpiarSolape(l, x) {
      var h = l.c.height, m, g, k;
      if (l.c.width <= 2 * SOLAPE_PX) return;
      if (!mascara || mascara.c.height < h) { if (mascara) soltarLienzo(mascara.c); mascara = lienzo(SOLAPE_PX, h); }
      if (!mascara) return;
      m = mascara; g = m.g;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'copy';
      g.drawImage(l.c, x, 0, SOLAPE_PX, h, 0, 0, SOLAPE_PX, h);
      g.globalCompositeOperation = 'destination-in';
      for (k = 0; k < 12; k++) g.drawImage(m.c, 0, 0, SOLAPE_PX, h, 0, 0, SOLAPE_PX, h);
      g.globalCompositeOperation = 'source-over';
      l.g.save();
      l.g.setTransform(1, 0, 0, 1, 0, 0);
      l.g.beginPath(); l.g.rect(x, 0, SOLAPE_PX, h); l.g.clip();
      l.g.globalCompositeOperation = 'destination-in';
      l.g.drawImage(m.c, 0, 0, SOLAPE_PX, h, x, 0, SOLAPE_PX, h);
      l.g.restore();
    }
    function pintarPieza(g, rec) {
      var pz = rec.pz;
      if (typeof PP.dibujarElevada === 'function') {
        oPz.escala = rec.escala; oPz.angulo = rec.angulo;
        PP.dibujarElevada(g, pz, rec.x, rec.y, oPz);
        return;
      }
      g.save(); g.translate(rec.x, rec.y);
      if (rec.angulo) g.rotate(rec.angulo);
      if (rec.escala !== 1) g.scale(rec.escala, rec.escala);
      if (pz.partes) pz.partes.forEach(function (q) { PP.dibujar(g, q[0], q[1], q[2]); }); else PP.dibujar(g, pz, 0, 0);
      g.restore();
    }
    function cintasDe(g, L) {
      var c = L.hoja.cinta, i, q;
      if (!c || typeof PP.cinta !== 'function') return;
      if (c === true) c = [[30, L.borde.y(30) + 5, -0.2 + 0.1 * azar(1, L.sem)], [L.ancho - 30, L.borde.y(L.ancho - 30) + 5, 0.16 + 0.1 * azar(2, L.sem)]];
      for (i = 0; i < c.length; i++) { q = c[i]; if (q) PP.cinta(g, q[0], q[1], q[2] || 0); }
    }

    /* ---------- Armado de una capa: preparar, una tarea por losa y colocar ---------- */
    function prepararCapa(L) {
      var H = L.hoja, s = L.sangre, i, rec, hay = false, izq = 1e9, der = -1e9, top = 1e9, bot = -1e9, w;
      for (i = 0; i < L.nuevas.length; i++) soltarLienzo(L.nuevas[i].c);      /* de un armado que se cortó */
      L.nuevas = []; L.n = 0;
      for (i = 0; i < L.piezas.length; i++) {
        rec = L.piezas[i];
        if (rec.suelta || !resolver(rec, true)) continue;
        hay = true;
        if (rec.x0 < izq) izq = rec.x0; if (rec.x1 > der) der = rec.x1; if (rec.y0 < top) top = rec.y0; if (rec.y1 > bot) bot = rec.y1;
      }
      if (H) {
        izq = -s; der = L.ancho + s;
        if (H.techo < top) top = H.techo;
        w = H.alto === null ? E.alto + s : H.y + H.alto + H.margen;
        if (w > bot) bot = w;
        if (H.alto === null) bot = w;                    /* lo que baja del fondo de la caja no se ve */
      } else if (!hay) return;
      else { if (izq < -s - 100) izq = -s - 100; if (der > L.ancho + s + 100) der = L.ancho + s + 100; }
      if (top < -s - 300) top = -s - 300;
      if (bot > E.alto + s + 100) bot = E.alto + s + 100;
      if (!(der > izq) || !(bot > top)) return;
      L.x0 = piso4(izq); L.yT = piso4(top); L.yB = techo4(bot);
      w = losaAncho();
      L.n = Math.max(1, Math.ceil((der - L.x0) / w));
      L.w = techo4((der - L.x0) / L.n);
      L.x1 = L.x0 + L.n * L.w;
    }
    function hacerLosa(L, i) {
      var H = L.hoja, x0, x1, solI, solD, hT, l, g, k, rec, hay = false;
      if (i >= L.n) return;
      solI = i > 0 ? SOLAPE_PX / res : 0;                 /* lo que esta losa pisa a la de su izquierda... */
      solD = i < L.n - 1 ? SOLAPE_PX / res : 0;           /* ...y a la de su derecha */
      x0 = L.x0 + i * L.w - solI; x1 = L.x0 + (i + 1) * L.w + solD;
      hT = L.yB - L.yT;
      if (!H) {
        for (k = 0; k < L.piezas.length; k++) { rec = L.piezas[k]; if (!rec.suelta && rec.pz && rec.x0 < x1 && rec.x1 > x0) { hay = true; break; } }
        if (!hay) return;                                 /* una losa vacía no se crea */
      }
      l = lienzo((x1 - x0) * res, hT * res);
      if (!l) return;
      g = l.g;
      g.setTransform(res, 0, 0, res, -x0 * res, -L.yT * res);
      for (k = 0; k < L.piezas.length; k++) { rec = L.piezas[k]; if (!rec.suelta && rec.detras && rec.pz && rec.x0 < x1 + 2 && rec.x1 > x0 - 2) pintarPieza(g, rec); }
      if (H) hojaDe(g, L, x0, x1);
      for (k = 0; k < L.piezas.length; k++) { rec = L.piezas[k]; if (!rec.suelta && !rec.detras && rec.pz && rec.x0 < x1 + 2 && rec.x1 > x0 - 2) pintarPieza(g, rec); }
      if (H) cintasDe(g, L);
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (solI) limpiarSolape(l, 0);
      if (solD) limpiarSolape(l, l.c.width - SOLAPE_PX);
      L.nuevas.push({ c: l.c, i: i, x0: x0, y0: L.yT, w: l.c.width / res, h: l.c.height / res });
    }
    function quitarLosa(n) {
      if (!n) return;
      if (n.pieza && n.pieza.lienzo) { bytes -= n.datos && n.datos.bytes ? n.datos.bytes : 0; nLosas--; soltarLienzo(n.pieza.lienzo); n.pieza.lienzo = null; }
      n.pieza = null;
      if (n.escena === E) n.quitar();
    }
    function nodoLosa(q, capa, z, clave) {
      var b = q.c.width * q.c.height * 4, n;
      n = E.nodo({ id: id + ':' + clave, pieza: { lienzo: q.c, ox: q.w / 2, oy: q.h / 2, ancho: q.w, alto: q.h }, tam: { w: q.w, h: q.h, cx: 0, cy: 0 },
        x: q.x0 + q.w / 2, y: q.y0 + q.h / 2, capa: capa, z: z, datos: { diorama: id, losa: q.i, capa: capa, bytes: b, res: res } });
      if (!n) { soltarLienzo(q.c); return null; }
      bytes += b; nLosas++;
      return n;
    }
    /* Cambia las losas viejas de la capa por las nuevas, de una vez: nunca se ve la capa a medias. */
    function colocar(L) {
      var i, n;
      for (i = 0; i < L.losas.length; i++) quitarLosa(L.losas[i]);
      L.losas = [];
      for (i = 0; i < L.nuevas.length; i++) { n = nodoLosa(L.nuevas[i], L.nombre, Z_LOSA, L.nombre + ':' + L.nuevas[i].i); if (n) L.losas.push(n); }
      L.nuevas = [];
      /* Las piezas aplanadas ya no hacen falta: se sueltan para que la caché del núcleo pueda botarlas. */
      for (i = 0; i < L.piezas.length; i++) if (!L.piezas[i].suelta && typeof L.piezas[i].def.pieza === 'function') L.piezas[i].pz = null;
      E.pedir();
    }

    /* ---------- Marco: la caja de cartón ----------
       Cuatro tiras con el cartón del núcleo. La de arriba y la de la izquierda llevan su sombra hacia dentro
       (la caja le da sombra a lo que tiene adentro); donde se cruzan, las dos sombras se suman como en una esquina de verdad. */
    function leerMarco() {
      var m = def.marco;
      if (!m) return;
      if (typeof m !== 'object') m = {};
      marco = { color: typeof m.color === 'string' ? m.color : '#B98D58', grosor: entre(num(m.grosor, 16), 6, 60), altura: entre(num(m.altura, 4), 1, 5), cinta: m.cinta !== false };
    }
    function hacerMarco() {
      var A = E.ancho, H = E.alto, G = marco.grosor, h = marco.altura, S = 8 + 9 * h, nuevos = [], i, n;
      function barra(x0, y0, x1, y1, lado, sem) {
        /* Un rectángulo con el lado de dentro partido en tramos, para que la tijera lo haga temblar. */
        var pts = [], k, nn;
        if (lado === 'abajo') { pts.push([x0, y0], [x1, y0]); nn = Math.max(2, Math.round((x1 - x0) / 110)); for (k = 0; k <= nn; k++) pts.push([x1 - (x1 - x0) * k / nn, y1]); }
        else if (lado === 'arriba') { nn = Math.max(2, Math.round((x1 - x0) / 110)); for (k = 0; k <= nn; k++) pts.push([x0 + (x1 - x0) * k / nn, y0]); pts.push([x1, y1], [x0, y1]); }
        else if (lado === 'derecha') { pts.push([x0, y0]); nn = Math.max(2, Math.round((y1 - y0) / 110)); for (k = 0; k <= nn; k++) pts.push([x1, y0 + (y1 - y0) * k / nn]); pts.push([x0, y1]); }
        else { nn = Math.max(2, Math.round((y1 - y0) / 110)); pts.push([x1, y0], [x1, y1]); for (k = 0; k <= nn; k++) pts.push([x0, y1 - (y1 - y0) * k / nn]); }
        return PP.pieza({ forma: pts, color: marco.color, altura: h, carton: true, grosor: 4, semilla: sem, dpr: res });
      }
      function tira(x0, y0, w, hh, z, p, despues) {
        var l = lienzo(w * res, hh * res);
        if (!l || !p || !p.lienzo) return;
        l.g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
        l.g.drawImage(p.lienzo, -p.ox, -p.oy, p.ancho, p.alto);
        soltarLienzo(p.lienzo);
        if (despues) despues(l.g);
        l.g.setTransform(1, 0, 0, 1, 0, 0);
        nuevos.push({ q: { c: l.c, i: nuevos.length, x0: x0, y0: y0, w: l.c.width / res, h: l.c.height / res }, z: z });
      }
      /* Arriba: la tira y su sombra debajo; encima, las dos cintas que sujetan el fondo. */
      tira(0, 0, A, G + S, 0, barra(-90, -90, A + 90, G, 'abajo', 811), function (g) {
        if (!marco.cinta || typeof PP.cinta !== 'function') return;
        PP.cinta(g, Math.min(70, A * 0.2), G + 3, -0.24); PP.cinta(g, A - Math.min(70, A * 0.2), G + 3, 0.21);
      });
      tira(0, H - G - 8, A, G + 8, 0, barra(-90, H - G, A + 90, H + 90, 'arriba', 813));
      /* Izquierda: tira y sombra a su derecha. Pisa 2 px a las de arriba y abajo; en esas 2 filas se borra su sombra. */
      tira(0, G - 2, G + S, H - 2 * G + 4, 1, barra(-90, -90, G, H + 90, 'derecha', 815), function (g) {
        g.clearRect(G + 3, G - 3, S + 4, 3); g.clearRect(G + 3, H - G, S + 4, 3);
      });
      tira(A - G - 8, G - 2, G + 8, H - 2 * G + 4, 1, barra(A - G, -90, A + 90, H + 90, 'izquierda', 817), function (g) {
        g.clearRect(A - G - 9, G - 3, 6, 3); g.clearRect(A - G - 9, H - G, 6, 3);
      });
      E.capa(marcoCapa, { profundidad: 0, z: num(def.marco && def.marco.z, 1000) });
      for (i = 0; i < marcoNodos.length; i++) quitarLosa(marcoNodos[i]);
      marcoNodos = [];
      for (i = 0; i < nuevos.length; i++) { n = nodoLosa(nuevos[i].q, marcoCapa, nuevos[i].z, 'marco:' + i); if (n) marcoNodos.push(n); }
      E.pedir();
    }

    /* ---------- Armar: de la capa más cercana a la más lejana ---------- */
    function tareas(miGen) {
      var lista = [], orden = capas.slice(), i, k, n;
      function si(fn) { return function () { if (gen === miGen && !muerta()) fn(); }; }
      function deCapa(L) {
        lista.push(si(function () { prepararCapa(L); }));
        n = cuantasLosas(L);
        for (k = 0; k < n; k++) lista.push((function (j) { return si(function () { hacerLosa(L, j); }); })(k));
        lista.push(si(function () { colocar(L); }));
      }
      orden.sort(function (a, b) { return b.p - a.p; });
      if (marco) lista.push(si(hacerMarco));
      for (i = 0; i < orden.length; i++) deCapa(orden[i]);
      return lista;
    }
    function terminado(miGen) {
      var lista, i;
      if (gen !== miGen || muerta()) return;
      proceso = null;
      armadoMs = ahora() - t0Armado;
      E.pedir();
      /* Lo que pesó de verdad corrige la cuenta. Si pasó del tope, se rehace una vez más chico (las losas de ahora
         se quedan a la vista mientras tanto). */
      if (estUltima > 0 && bytes > 0) { i = bytes / (estUltima * res * res); if (i > factorEst) factorEst = i; }
      if (!listo) {
        listo = true; d.listo = true;
        if (amb.quiere) arrancar();                       /* el ambiente espera a que el mundo esté armado: así los cuadros del armado no dibujan de más */
        lista = oyentes; oyentes = [];
        for (i = 0; i < lista.length; i++) { try { lista[i](d); } catch (e) { avisar(e); } }
      }
      if (!destruido && gen === miGen && bytes > topeMem() && res > RES_MIN && corregida !== firma) { corregida = firma; rehacerYa(); }
    }
    function armar(modo) {
      var miGen = ++gen, lista, i = 0, tope, resto;
      if (proceso) { proceso.cancelar(); proceso = null; }
      res = resDeseada(); firma = firmaDe(res); dprPiezas = PP.dpr();
      t0Armado = ahora();
      lista = tareas(miGen);
      total = lista.length; hechas = 0;
      function una(k) { try { lista[k](); } catch (e) { avisar(e); } hechas = k + 1; }
      if (modo !== 'ya' && modo !== 'tandas') modo = 'mixto';
      if (modo === 'ya' || typeof PP.precalentar !== 'function' || !PP.reloj) { for (; i < lista.length; i++) una(i); terminado(miGen); return; }
      if (modo === 'mixto') {
        tope = num(def.presupuestoMs, PRESUPUESTO);
        while (i < lista.length && ahora() - t0Armado < tope) una(i++);
        if (i >= lista.length) { terminado(miGen); return; }
      }
      if (destruido) return;
      resto = [];
      for (; i < lista.length; i++) resto.push((function (k) { return function () { una(k); }; })(i));
      proceso = PP.precalentar(resto, { presupuestoMs: 8, alTerminar: function () { terminado(miGen); }, alError: avisar });
    }
    /* ¿Cambió algo que obligue a rehacer las losas? Más resolución, mucha menos, u otro tamaño lógico. */
    function hayQueRehacer() {
      var r = resDeseada();
      if (firmaDe(r) === firma) return false;
      if (firma.slice(firma.indexOf('|')) !== '|' + E.ancho + '|' + E.alto) return true;
      return r > res || r <= res * 0.6;
    }
    function rehacerYa() {
      if (muerta()) return;
      esperaRehacer = null;
      rehechos++;
      medirCapas();
      reponerSueltas();
      limitar();
      armar(def.armado === 'ya' ? 'ya' : 'tandas');
    }
    function programar() {
      if (muerta()) return;
      if (esperaRehacer) { esperaRehacer.parar(); esperaRehacer = null; }
      if (!PP.anim || typeof PP.anim.espera !== 'function') { rehacerYa(); return; }
      esperaRehacer = PP.anim.espera(ESPERA_REHACER);
      esperaRehacer.luego(function (ok) { if (ok) rehacerYa(); });
    }
    /* Si cambió el tamaño lógico, las sueltas que nadie ha movido vuelven a su sitio en la capa nueva. */
    function reponerSueltas() {
      var i, k, L, rec, x, y;
      for (i = 0; i < capas.length; i++) {
        L = capas[i];
        for (k = 0; k < L.piezas.length; k++) {
          rec = L.piezas[k];
          if (!rec.nodo || rec.nodo.escena !== E) continue;
          x = rec.x; y = rec.y;
          if (!resolver(rec, false) || (rec.x === x && rec.y === y)) continue;
          if (rec.nodo.x === x && rec.nodo.y === y) { rec.nodo.x = rec.x; rec.nodo.y = rec.y; if (rec.nodo.casa) { rec.nodo.casa.x = rec.x; rec.nodo.casa.y = rec.y; } }
        }
      }
    }
    function alCalidad() {
      if (muerta()) return;
      if (!parallaxOk() && (cur.x || cur.y || obj.x || obj.y)) { cur.x = cur.y = obj.x = obj.y = 0; aplicar(); }
      if (!movOk()) detener(); else if (amb.quiere && listo) arrancar();     /* el ambiente espera al mundo armado */
      if (PP.dpr() !== dprPiezas) { dprPiezas = PP.dpr(); refrescarSueltas(); }
      if (hayQueRehacer()) programar();
    }
    function alTamano() {
      if (muerta()) return;
      if (firma.slice(firma.indexOf('|')) !== '|' + E.ancho + '|' + E.alto) { medirCapas(); limitar(); }
      if (hayQueRehacer()) programar();
    }

    /* ---------- Cámara ---------- */
    function limMax() { var m = anchoMundo - E.ancho; return m > 0 ? m : 0; }
    function aplicar() {
      var cam = E.camara;
      if (!cam || muerta()) return;
      if (puestaX === puestaX && cam.x !== puestaX) paseo.x = entre(num(cam.x - miraPuesta, 0), 0, limMax());   /* alguien movió la cámara por fuera: se adopta, dentro de los límites */
      puestaX = cam.x = paseo.x + cur.x; miraPuesta = cur.x;
      cam.y = cur.y;
      E.pedir();
    }
    function limitar() {
      var m = limMax();
      if (paseo.x > m) { paseo.x = m; aplicar(); } else if (paseo.x < 0) { paseo.x = 0; aplicar(); }
    }
    d.limites = function () { return { min: 0, max: limMax() }; };
    d.x = function () { return paseo.x; };
    d.poner = function (x) {
      if (muerta()) return d;
      if (PP.anim && typeof PP.anim.pararTodo === 'function') PP.anim.pararTodo(paseo);
      paseo.x = entre(num(+x, paseo.x), 0, limMax());
      aplicar();
      return d;
    };
    d.irA = function (x, o) {
      var dest, dist, ms, salta;
      o = o || {};
      if (muerta()) return hecho();
      if (E.camara && puestaX === puestaX && E.camara.x !== puestaX) { paseo.x = entre(num(E.camara.x - miraPuesta, 0), 0, limMax()); puestaX = E.camara.x; }
      dest = entre(num(+x, paseo.x), 0, limMax());
      salta = !parallaxOk();
      if (!PP.anim || typeof PP.anim.a !== 'function') { paseo.x = dest; aplicar(); return hecho(o.alTerminar); }
      if (salta) { PP.anim.pararTodo(paseo); paseo.x = dest; aplicar(); return PP.anim.a(paseo, { x: dest }, { ms: 0, alTerminar: o.alTerminar }); }
      dist = dest > paseo.x ? dest - paseo.x : paseo.x - dest;
      ms = num(o.ms, entre(320 + dist * 1.3, 320, 1800));
      return PP.anim.a(paseo, { x: dest }, { ms: ms, curva: o.curva || 'suave', alCambiar: aplicar, alTerminar: o.alTerminar });
    };
    d.mirar = function (dx, dy) {
      if (muerta() || !parallaxOk()) return d;
      cur.x = obj.x = entre(num(+dx, 0), -MIRA_X, MIRA_X);
      cur.y = obj.y = entre(num(+dy, 0), -MIRA_Y, MIRA_Y);
      aplicar();
      return d;
    };
    /* El suavizado: en cada cuadro la mirada recorre una parte de lo que le falta. Sin memoria nueva. */
    function tic(dt) {
      var ex, ey, k;
      if (!siguiendo || muerta()) return false;
      ex = obj.x - cur.x; ey = obj.y - cur.y;
      if (ex > -0.04 && ex < 0.04 && ey > -0.04 && ey < 0.04) {
        if (ex || ey) { cur.x = obj.x; cur.y = obj.y; aplicar(); }
        return false;                                     /* llegó: no pide más cuadros */
      }
      k = 1 - Math.exp(-(dt > 0 ? dt : 16) / SUAVE_MS);
      cur.x += ex * k; cur.y += ey * k;
      aplicar();
      return true;
    }
    function alMover(ev) {
      var nx, ny;
      if (!siguiendo || muerta() || ev.pointerType === 'touch' || ev.isPrimary === false || !parallaxOk()) return;
      E.aLienzo(ev.clientX, ev.clientY, FIJA, pt);
      nx = entre(pt.x / E.ancho * 2 - 1, -1, 1); ny = entre(pt.y / E.alto * 2 - 1, -1, 1);
      if (nx !== nx || ny !== ny) return;
      obj.x = nx * MIRA_X; obj.y = ny * MIRA_Y;
      PP.reloj.pedir();
    }
    function alSalir(ev) {
      if (!siguiendo || muerta() || (ev && ev.pointerType === 'touch')) return;
      obj.x = 0; obj.y = 0;
      PP.reloj.pedir();
    }
    function dejarDeSeguir() {
      if (!siguiendo) return;
      siguiendo = false;
      if (quitarPuntero) { quitarPuntero(); quitarPuntero = null; }
      if (quitarTic) { quitarTic(); quitarTic = null; }
      if (!destruido && (cur.x || cur.y)) { cur.x = cur.y = obj.x = obj.y = 0; aplicar(); }
    }
    d.seguirPuntero = function () {
      var el = E.el;
      if (muerta() || !el || !el.addEventListener || !PP.reloj) return function () {};
      if (siguiendo) return dejarDeSeguir;                /* ya estaba: no se suscribe dos veces */
      siguiendo = true;
      el.addEventListener('pointermove', alMover);
      el.addEventListener('pointerleave', alSalir);
      quitarPuntero = function () { el.removeEventListener('pointermove', alMover); el.removeEventListener('pointerleave', alSalir); };
      quitarTic = PP.reloj.alCuadro(tic, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : undefined);
      return dejarDeSeguir;
    };

    /* ---------- Ambiente ---------- */
    function leerAmbiente() {
      var lista = def.ambiente || [], i, k, a, L, n, cuantas, hacer, pz, m, e, yy, ee, vel, sem, x, W, margen, ids, nodo, dada;
      for (i = 0; i < lista.length; i++) {
        a = lista[i];
        if (!a) continue;
        if (typeof a.tipo === 'function') { amb.items.push({ tipo: 'fn', fn: a.tipo, def: a, parar: null }); continue; }
        if (a.tipo === 'flota') {
          ids = a.de instanceof Array ? a.de : [a.de];
          for (k = 0; k < ids.length; k++) {
            nodo = porClave[ids[k]];
            if (nodo) amb.items.push({ tipo: 'flota', n: nodo, h: null, alto: num(a.alto, 4), giro: num(a.giro, 0.02), ms: num(a.ms, 3200) });
          }
          continue;
        }
        if (a.tipo !== 'nubes') continue;
        L = porNombre[a.capa] || capas[0];
        hacer = typeof a.pieza === 'function' ? a.pieza : (PP.catalogo && typeof PP.catalogo.nube === 'function' ? function () { return PP.catalogo.nube(); } : null);
        if (!L || !hacer) continue;
        cuantas = entre(Math.round(num(a.cuantas, 3)), 0, NUBES_MAX);
        sem = num(a.semilla, L.sem + 41);
        yy = a.y instanceof Array ? a.y : [num(a.y, 50), num(a.y, 110)];
        ee = a.escala instanceof Array ? a.escala : [num(a.escala, 0.9), num(a.escala, 1.3)];
        vel = entre(num(a.velocidad, 6), -VEL_MAX, VEL_MAX);
        W = L.ancho;
        for (k = 0; k < cuantas; k++) {
          try { pz = hacer(); } catch (err) { avisar(err); pz = null; }
          if (!pz || !(pz.lienzo || pz.partes)) break;
          m = medida(pz);
          e = ee[0] + (ee[1] - ee[0]) * azar(k, sem + 3);
          margen = m.w * e / 2 + L.sangre + 30;
          /* Dónde empieza cada nube: en a.en = [[u, y], ...] si se da; si no, repartidas con la semilla. */
          dada = a.en instanceof Array && a.en[k] instanceof Array ? a.en[k] : null;
          x = dada ? num(dada[0], 0.5) * W : (k + 0.25 + 0.5 * azar(k, sem)) * W / cuantas;
          n = E.nodo({ pieza: pz, x: x, y: dada ? num(dada[1], yy[0]) : yy[0] + (yy[1] - yy[0]) * azar(k, sem + 9), escala: e, capa: L.nombre, z: num(a.z, 0), datos: { diorama: id, ambiente: 'nube' } });
          if (!n) break;
          sueltas.push(n);
          if (a.id !== undefined && a.id !== null) porClave[a.id + k] = n;
          amb.items.push({ tipo: 'nube', n: n, h: null, pz: pz, hacer: hacer, L: -margen, R: W + 2 * margen, vel: vel });
        }
      }
    }
    function iniciar(it) {
      var n = it.n, A = PP.anim;
      if (it.tipo === 'fn') {
        try { it.parar = it.fn(d, E, it.def); } catch (e) { avisar(e); it.parar = null; }
        return;
      }
      if (!n || n.escena !== E || it.h) return;
      if (it.tipo === 'nube') {
        /* Las nubes las mueve ticNubes: la posición corre seguida, pero el nodo solo cambia (y la escena
           solo se dibuja) cuando la nube avanzó medio píxel real. */
        if (!it.vel) return;
        it.h = true; it.pos = n.x; it.puesta = n.x;
        return;
      }
      if (!A || typeof A.onda !== 'function') return;
      if (typeof A.flotar === 'function') it.h = A.flotar(n, { alto: it.alto, giro: it.giro, ms: it.ms });
      else it.h = A.onda(n, { y: it.alto }, { ms: it.ms, forma: 'seno', bucle: true });
    }
    function frenar(it) {
      var n = it.n, y, a, yb, ab, p;
      if (it.tipo === 'fn') {
        p = it.parar; it.parar = null;
        try { if (typeof p === 'function') p(); else if (p && typeof p.parar === 'function') p.parar(); } catch (e) { avisar(e); }
        return;
      }
      if (!it.h) return;
      if (it.tipo === 'nube') { it.h = null; return; }       /* se queda donde va */
      if (!n || n.escena !== E) { it.h.parar(); it.h = null; return; }
      /* Lo que flota vuelve a su sitio sin salto. */
      y = n.y; a = n.angulo; it.h.parar(); it.h = null;
      yb = n.y; ab = n.angulo;
      if (movOk() && PP.anim && typeof PP.anim.a === 'function' && (y !== yb || a !== ab)) { n.y = y; n.angulo = a; PP.anim.a(n, { y: yb, angulo: ab }, { ms: 260, curva: 'suave' }); }
    }
    /* Un cuadro de las nubes (camino por cuadro: sin memoria nueva). Pide otro cuadro al reloj siempre, pero
       a la escena solo cuando alguna nube se movió al menos medio píxel real. */
    function ticNubes(dt) {
      var i, it, n, k, umbral, cambio = false, hay = false;
      if (!amb.anda || muerta()) return false;
      k = E.lienzo && E.lienzo.width > 0 && E.ancho > 0 ? E.lienzo.width / E.ancho : PP.dpr();
      umbral = 0.5 / (k > 0 ? k : 1);
      if (!(dt > 0)) dt = 16;
      if (dt > 100) dt = 100;
      for (i = 0; i < amb.items.length; i++) {
        it = amb.items[i];
        if (it.tipo !== 'nube' || !it.h) continue;
        n = it.n;
        if (!n || n.escena !== E) { it.h = null; continue; }
        hay = true;
        if (n.x !== it.puesta) it.pos = n.x;              /* alguien la movió: sigue desde ahí */
        it.pos += it.vel * dt / 1000;
        if (it.pos > it.L + it.R) it.pos -= it.R; else if (it.pos < it.L) it.pos += it.R;
        if (it.pos - n.x >= umbral || n.x - it.pos >= umbral) { n.x = it.pos; cambio = true; }
        it.puesta = n.x;
      }
      if (cambio) E.pedir();
      return hay;                                           /* sin nubes vivas, el reloj puede dormir */
    }
    function arrancar() {
      var i, nubes = false;
      if (amb.anda || muerta() || !movOk()) return;
      amb.anda = true;
      for (i = 0; i < amb.items.length; i++) { iniciar(amb.items[i]); if (amb.items[i].tipo === 'nube' && amb.items[i].h) nubes = true; }
      if (nubes && !amb.quitarNubes && PP.reloj) {
        amb.quitarNubes = PP.reloj.alCuadro(ticNubes, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : undefined);
        PP.reloj.pedir();
      }
    }
    function detener() {
      var i;
      if (!amb.anda) return;
      amb.anda = false;
      if (amb.quitarNubes) { amb.quitarNubes(); amb.quitarNubes = null; }
      for (i = 0; i < amb.items.length; i++) frenar(amb.items[i]);
      if (!destruido) E.pedir();
    }
    d.pausar = function () { amb.quiere = false; detener(); return d; };
    d.seguir = function () { if (muerta()) return d; amb.quiere = true; if (listo) arrancar(); return d; };

    /* ---------- Consultas ---------- */
    d.nodo = function (clave) { var n = porClave[clave]; return n && n.escena === E ? n : null; };
    d.sueltas = function () { return sueltas.filter(function (n) { return n.escena === E; }); };
    d.capa = function (nombre) {
      var L = porNombre[nombre];
      if (!L) return null;
      return { nombre: L.nombre, profundidad: L.p, z: L.z, ancho: L.ancho, losas: L.losas.length, aplanar: L.aplanar, bordeY: function (x) { return d.bordeY(nombre, x); } };
    };
    d.anchoCapa = function (nombre) { var L = porNombre[nombre]; return L ? L.ancho : typeof nombre === 'number' ? anchoDe(nombre) : 0; };
    /* La altura (y) del borde de arriba de la hoja de una capa en x: donde se para una pieza. Sin hoja, el piso de la escena. */
    d.bordeY = function (nombre, x) { var L = porNombre[nombre]; return L && L.borde && !L.hoja.llena ? L.borde.y(+x || 0) : E.alto; };
    d.alListo = function (fn) {
      if (typeof fn !== 'function' || muerta()) return d;   /* destruido no avisa nunca */
      if (listo) { try { fn(d); } catch (e) { avisar(e); } } else oyentes.push(fn);
      return d;
    };
    d.rehacer = function () { if (!muerta()) { if (esperaRehacer) { esperaRehacer.parar(); esperaRehacer = null; } rehacerYa(); } return d; };
    d.memoria = function () { muerta(); return { losas: nLosas, bytes: bytes, res: res }; };
    d.estado = function () {
      muerta();
      return { listo: listo, armando: !!proceso, hechas: hechas, total: total, armadoMs: armadoMs, rehechos: rehechos, losas: nLosas, bytes: bytes, res: res, capas: capas.length,
        sueltas: d.sueltas().length, ambiente: amb.anda, siguiendo: siguiendo, x: paseo.x, miraX: cur.x, miraY: cur.y, destruido: destruido };
    };
    d.destruir = function () {
      var i, k, L;
      if (destruido || muriendo) return;
      muriendo = true;
      gen++;
      if (proceso) { proceso.cancelar(); proceso = null; }
      if (esperaRehacer) { esperaRehacer.parar(); esperaRehacer = null; }
      detener();
      dejarDeSeguir();
      destruido = true;
      if (PP.anim && typeof PP.anim.pararTodo === 'function') PP.anim.pararTodo(paseo);
      paseo.escena = null;
      if (typeof quitarCalidad === 'function') quitarCalidad();
      if (typeof quitarTamano === 'function') quitarTamano();
      if (typeof quitarLetra === 'function') quitarLetra();
      quitarCalidad = quitarTamano = quitarLetra = null;
      for (i = 0; i < capas.length; i++) {
        L = capas[i];
        for (k = 0; k < L.losas.length; k++) quitarLosa(L.losas[k]);
        for (k = 0; k < L.nuevas.length; k++) soltarLienzo(L.nuevas[k].c);
        L.losas = []; L.nuevas = [];
        for (k = 0; k < L.piezas.length; k++) { L.piezas[k].pz = null; L.piezas[k].nodo = null; }
      }
      for (i = 0; i < marcoNodos.length; i++) quitarLosa(marcoNodos[i]);
      marcoNodos = [];
      if (mascara) { soltarLienzo(mascara.c); mascara = null; }
      for (i = 0; i < sueltas.length; i++) if (sueltas[i].escena === E) sueltas[i].quitar();
      sueltas = []; porClave = {}; oyentes = []; amb.items = [];
      /* La escena no tiene cómo quitar una capa; si algún día lo tiene (E.quitarCapa), se usa. */
      if (typeof E.quitarCapa === 'function' && !E.destruida) {
        for (i = 0; i < capas.length; i++) { try { E.quitarCapa(capas[i].nombre); } catch (e) { /* nada */ } }
        if (marco) { try { E.quitarCapa(marcoCapa); } catch (e2) { /* nada */ } }
      }
      bytes = 0; nLosas = 0;
      i = vivos.indexOf(d);
      if (i >= 0) vivos.splice(i, 1);
      listo = false; d.listo = false; d.destruido = true; muriendo = false;
      if (!E.destruida) E.pedir();
    };

    /* ---------- Puesta en marcha ---------- */
    leerCapas();
    leerMarco();
    medirCapas();
    crearSueltas();
    leerAmbiente();
    d.id = id; d.escena = E; d.ancho = anchoMundo; d.listo = false; d.destruido = false;
    vivos.push(d);
    aplicar();
    armar(def.armado);
    if (PP.calidad && typeof PP.calidad.alCambiar === 'function') { try { quitarCalidad = PP.calidad.alCambiar(alCalidad); } catch (e) { quitarCalidad = null; } }
    if (typeof E.alCambiarTamano === 'function') quitarTamano = E.alCambiarTamano(alTamano);
    /* La letra cargó: una losa pudo hornear una pieza con texto vieja; se rehace. */
    if (typeof PP.alLetra === 'function') { try { quitarLetra = PP.alLetra(function () { if (!muerta()) d.rehacer(); }); } catch (e3) { quitarLetra = null; } }
    return d;
  };

  /* Lo que pesan las losas de todos los dioramas vivos (ancho × alto × 4 por lienzo). */
  PP.diorama.memoria = function () {
    var b = 0, n = 0, i, m, lista = vivos.slice();
    /* d.memoria() destruye (y saca de vivos) el diorama cuya escena murió sin d.destruir(): por eso se recorre una copia. */
    for (i = 0; i < lista.length; i++) { m = lista[i].memoria(); b += m.bytes; n += m.losas; }
    return { dioramas: vivos.length, losas: n, bytes: b };
  };
  PP.diorama.MIRA = { x: MIRA_X, y: MIRA_Y };

  /* ============================================================
     DIORAMAS DE EJEMPLO — solo con piezas del catálogo, para una escena de 800 × 450.
     Devuelven la definición; el juego la pasa a PP.diorama(E, def).
     ============================================================ */
  PP.dioramas = {};
  function deCatalogo(nombre, op) {
    return function () { var C = PP.catalogo; return C && typeof C[nombre] === 'function' ? C[nombre](op) : null; };
  }
  /* Una pieza que el juego puede tocar: nodo suelto con su id y, si llegó, su nombre. */
  function tocable(o, id, q) {
    if (o.tocables === false) return q;
    q.id = id; q.toque = true;
    if (o.nombres && o.nombres[id]) q.nombre = o.nombres[id];
    return q;
  }

  /* Aldea: un pueblo pequeño entre colinas. Cielo, montes lejanos, colinas con pinos, el suelo con tres casas
     y un estanque, y arbustos en primer plano. Tocables: casaAmarilla, casaAzul, casaMorada (muro crema, techo morado). */
  PP.dioramas.aldea = function (o) {
    o = o || {};
    var p = deCatalogo;
    return {
      ancho: num(o.ancho, 1600), marco: o.marco !== false, semilla: num(o.semilla, 7), armado: o.armado, ambienteActivo: o.ambiente !== false,
      capas: [
        { nombre: 'cielo', profundidad: 0.06, hoja: { color: '#BFE2EC', borde: 'recto', y: 0, luz: 0.45 },
          piezas: [{ pieza: p('sol'), u: 0.86, y: 86, escala: 1.15 }] },
        { nombre: 'nubes', profundidad: 0.14 },
        { nombre: 'montes', profundidad: 0.26, hoja: { color: '#A5B7D4', borde: 'montes', y: 142, relieve: 86, altura: 3 },
          piezas: [{ pieza: p('montana'), u: 0.2, escala: 1.5, detras: true, hundir: 34 }, { pieza: p('montana'), u: 0.68, escala: 1.2, detras: true, hundir: 30 }] },
        { nombre: 'colinas', profundidad: 0.52, hoja: { color: '#A9D089', borde: 'colinas', y: 226, relieve: 50, altura: 4 },
          piezas: [{ pieza: p('pino'), u: 0.1, escala: 0.95 }, { pieza: p('pino'), u: 0.16, escala: 0.75, hundir: 6 }, { pieza: p('pino'), u: 0.47, escala: 0.9 },
            { pieza: p('ceiba'), u: 0.86, escala: 0.8, hundir: 5 }, { pieza: p('pino'), u: 0.63, escala: 0.7, hundir: 5 }] },
        { nombre: 'suelo', profundidad: 1, aplanar: true, hoja: { color: '#86BC64', borde: 'colinas', y: 312, relieve: 26, altura: 4, cinta: true },
          piezas: [
            { pieza: p('arbol'), u: 0.075, escala: 1.5, hundir: 12 },
            tocable(o, 'casaAmarilla', { pieza: p('casa'), u: 0.2, escala: 1.7, hundir: 16 }),
            { pieza: p('cerca'), u: 0.31, escala: 1.05, hundir: 26 },
            { pieza: p('estanque'), u: 0.44, y: 398, escala: 1.05 },
            tocable(o, 'casaAzul', { pieza: p('casa', { color: '#8FB8D9', techo: '#3E5C8A' }), u: 0.58, escala: 1.55, hundir: 14 }),
            { pieza: p('arbol', { color: '#7FA86B' }), u: 0.685, escala: 1.35, hundir: 12 },
            tocable(o, 'casaMorada', { pieza: p('casa', { color: '#F3E3C0', techo: '#7A5CA8' }), u: 0.83, escala: 1.7, hundir: 16 }),
            { pieza: p('arbol'), u: 0.94, escala: 1.5, hundir: 12 }
          ] },
        { nombre: 'frente', profundidad: 1.35, hoja: { color: '#5F9C4F', borde: 'rasgado', y: 418, relieve: 9, altura: 5 },
          piezas: [{ pieza: p('arbusto'), u: 0.06, escala: 1.5, hundir: 14 }, { pieza: p('flor', { valor: 'margarita' }), u: 0.3, escala: 0.8, hundir: 16 },
            { pieza: p('arbusto', { color: '#4A7F45' }), u: 0.52, escala: 1.7, hundir: 16 }, { pieza: p('flor', { valor: 'tulipan' }), u: 0.74, escala: 0.85, hundir: 14 },
            { pieza: p('arbusto'), u: 0.95, escala: 1.5, hundir: 14 }] }
      ],
      ambiente: [{ tipo: 'nubes', capa: 'nubes', cuantas: 3, en: [[0.12, 76], [0.44, 120], [0.66, 60]], escala: [1.1, 1.5], velocidad: 6, semilla: 5 }]
    };
  };

  /* Estación: la estación espacial del catálogo (módulo, ventana, brazos, paneles y antena) flotando sobre un suelo
     de luna. A la izquierda, el sitio de aterrizaje: un cohete parado en el suelo, otro más chico que vuela
     inclinado (la «nave»: la pieza nave del catálogo es una punta de flecha y se confunde con una pista de
     dirección) y un planeta grande que asoma por el horizonte; a la derecha, la estación, con su antena de plato
     inclinada hacia el cielo (derecha, el cuenco sobre su pie se lee como una copa). Tocables: cohete, nave,
     panelIzquierdo, panelDerecho. Las tocables van delante de la hoja: su zona de toque es lo que se ve. */
  PP.dioramas.estacion = function (o) {
    o = o || {};
    var p = deCatalogo, ancho = num(o.ancho, 1500), cx = Math.round(ancho * 0.727), cy = 208, cielo = [], i;
    var U = [0.04, 0.12, 0.2, 0.29, 0.36, 0.45, 0.58, 0.63, 0.69, 0.86, 0.94], Y = [66, 168, 44, 132, 206, 58, 208, 40, 150, 196, 52];
    for (i = 0; i < U.length; i++) cielo.push({ pieza: p('estrella', { r: i % 3 === 0 ? 13 : 9 }), u: U[i], y: Y[i] });
    cielo.push({ pieza: p('luna', { valor: 'creciente' }), u: 0.78, y: 70, escala: 0.95 });
    return {
      ancho: ancho, marco: o.marco !== false, semilla: num(o.semilla, 11), armado: o.armado, ambienteActivo: o.ambiente !== false,
      capas: [
        { nombre: 'cielo', profundidad: 0.06, hoja: { color: '#2F3A66', borde: 'recto', y: 0, luz: 0.6 }, piezas: cielo },
        { nombre: 'planetas', profundidad: 0.2, aplanar: true,
          piezas: [{ pieza: p('planetaSolar', { valor: 'saturno' }), u: 0.277, y: 84 }, { pieza: p('planetaSolar', { valor: 'jupiter' }), u: 0.926, y: 112, escala: 0.85 }] },
        { nombre: 'horizonte', profundidad: 0.42, hoja: { color: '#8580B4', borde: 'colinas', y: 262, relieve: 40, altura: 4 },
          piezas: [{ pieza: p('planeta'), u: 0.155, y: 470, detras: true }, { pieza: p('roca', { valor: 'grande' }), u: 0.95, escala: 0.8, hundir: 12 }] },
        { nombre: 'suelo', profundidad: 1, aplanar: true, hoja: { color: '#C4BFD9', borde: 'colinas', y: 340, relieve: 22, altura: 4, cinta: true },
          piezas: [
            { pieza: p('roca', { valor: 'canto' }), u: 0.21, escala: 0.8, hundir: 10 },
            { pieza: p('brazo'), x: cx - 125, y: cy + 1 },
            { pieza: p('brazo'), x: cx + 125, y: cy + 1 },
            { pieza: p('modulo'), x: cx, y: cy + 2 },
            { pieza: p('ventana'), x: cx, y: cy + 2 },
            { pieza: p('antena'), x: cx + 74, y: cy - 72, angulo: 0.785 },     /* pie sobre la cara de arriba a la derecha del módulo */
            tocable(o, 'panelIzquierdo', { pieza: p('panel'), x: cx - 245, y: cy }),
            tocable(o, 'panelDerecho', { pieza: p('panel', { semilla: 9 }), x: cx + 245, y: cy }),
            tocable(o, 'cohete', { pieza: p('cohete'), u: 0.4, escala: 1.3, hundir: 12 }),
            tocable(o, 'nave', { pieza: p('cohete'), u: 0.27, y: 140, escala: 0.85, angulo: 0.6, flota: { alto: 6, giro: 0.05, ms: 3600 } })
          ] },
        { nombre: 'frente', profundidad: 1.35, hoja: { color: '#5F5990', borde: 'colinas', y: 416, relieve: 14, altura: 5 },
          piezas: [{ pieza: p('roca', { valor: 'canto' }), u: 0.15, escala: 1.2, hundir: 20 }, { pieza: p('roca', { valor: 'grande' }), u: 0.55, escala: 1.3, hundir: 24 },
            { pieza: p('roca', { valor: 'canto' }), u: 0.88, escala: 1.1, hundir: 18 }] }
      ],
      ambiente: []
    };
  };
})();
