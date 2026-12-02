/* ============================================================
   SAMSAN — CALIDAD ADAPTABLE DEL MOTOR DE PAPEL (assets/papel/calidad.js)
   El juego se comparte con otras familias y no se sabe en qué teléfono
   va a correr: el piso es un teléfono de entrada. Este módulo elige
   cuánta resolución y cuántos adornos aguanta el aparato.

     PP.calidad.medir({ esperar: true }, function (r) {   // menos de 1 s, con la página ya cargada
       // r = { nivel, nombre, fpsP5, cuadros, medido, motivo, trabajoP95 }
       PP.calidad.vigilar();                 // y en juego baja si hace falta
     });
     var quitar = PP.calidad.alCambiar(function (nivel, anterior, motivo) { ... });
     PP.calidad.fijar('bajo', 'ajustes');    // a mano (índice o nombre)

   Tres niveles (PP.calidad.niveles): 0 bajo, 1 medio, 2 alto. Cambiar de
   nivel escribe en PP.ajustes y, si cambió la resolución de las piezas,
   llama a PP.limpiar() para que se vuelvan a dibujar.

   EL ORDEN DE UN ARRANQUE
   1. Al cargarse, este módulo ya pone el punto de partida (PP.calidad.partida():
      lo que el aparato dice de su memoria y sus núcleos). Así un teléfono de
      1 GB no dibuja nada a la resolución de alto.
   2. medir() corrige ese punto de partida midiendo los FPS y el trabajo de CPU
      de cada cuadro: como mucho bota las piezas una vez. Si no logra medir, nunca
      sube el nivel que haya. Lo que el juego haga mientras mide (armar un diorama,
      precalentar) le alarga los cuadros y le baja los FPS: se llama con la página
      quieta y se espera su alTerminar antes de cargar lo pesado.
   3. vigilar() va después de precalentar. En una carga larga (cambio de tema)
      se llama dejarDeVigilar() antes y vigilar() al terminar: si no, los cuadros
      lentos de la carga bajan el nivel, y vigilar() nunca lo vuelve a subir.

   vigilar() nunca sube solo, para no oscilar: solo medir() y fijar()
   suben. Si el juego deja elegir la calidad a mano, que llame a
   dejarDeVigilar() para que la elección no se le mueva.

   Quien guarde mapas de bits propios (íconos, capas aplanadas) se cuelga de
   alCambiar para botarlos, no de PP.limpiar(): en una pantalla de dpr 1 el
   nivel cambia y PP.limpiar() no corre.

   Nada se guarda y nada sale del navegador: se mide en cada arranque.
   Contrato completo en docs/motor-papel.md.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var Q = PP.calidad = {};

  /* ---------- Niveles ---------- */
  /* Solo lo que cuesta por cuadro o por memoria. La fibra se dibuja una vez por pieza: no se toca. */
  Q.niveles = [
    { nombre: 'bajo', dprMax: 1, particulas: 0.3, sombrasVivas: false, parallax: false },
    { nombre: 'medio', dprMax: 1.5, particulas: 0.6, sombrasVivas: true, parallax: true },
    { nombre: 'alto', dprMax: 3, particulas: 1, sombrasVivas: true, parallax: true }
  ];
  Q.niveles.bajo = Q.niveles[0]; Q.niveles.medio = Q.niveles[1]; Q.niveles.alto = Q.niveles[2];
  var CLAVES = ['dprMax', 'particulas', 'sombrasVivas', 'parallax'];
  /* Percentil 5 de FPS: 50 o más es alto, 30 o más es medio, menos es bajo. */
  Q.umbrales = { alto: 50, medio: 30 };
  /* Percentil 95 del trabajo de CPU de la prueba en cada cuadro (ms, sin la espera del vsync): 1,5 o
     menos es alto, 6 o menos es medio, más es bajo. Los FPS solos no bastan: la carga de la prueba es
     casi toda de la tarjeta gráfica y una CPU lenta da 60 FPS igual. Medidos en Chrome de escritorio:
     CPU ×1 da 0,4 a 0,6 ms; ×3, 0,9 a 1,5; ×6, 2,1 a 5; ×10, 4,3 a 5,5. */
  Q.umbralesTrabajo = { alto: 1.5, medio: 6 };
  /* El vsync nunca da 33,33 ms exactos: un cuadro de 29,x FPS cuenta como de 30. */
  var HOLGURA = 1;
  var LENTO = 1000 / (Q.umbrales.medio - HOLGURA);   /* ms: de aquí para arriba el cuadro va a menos de 30 FPS */

  var nivel = 2, motivo = 'inicio';     /* PP.ajustes nace en alto; más abajo, al cargar, se pone el punto de partida */
  var oyentes = [];                     /* una ficha { fn } por suscripción */
  var ultima = { fpsP5: null, cuadros: 0 };   /* lo que dio la última medida */

  function indice(i) {
    if (typeof i === 'string') { for (var k = 0; k < Q.niveles.length; k++) if (Q.niveles[k].nombre === i) return k; return -1; }
    return (typeof i === 'number' && i === Math.floor(i) && i >= 0 && i < Q.niveles.length) ? i : -1;
  }
  /* Los avisos salen de a uno y en orden: si un oyente fija otro nivel dentro de su aviso, ese cambio
     espera en la cola a que todos hayan oído el anterior. */
  var cola = [], avisando = false, TOPE_AVISOS = 30;
  function avisar(anterior, porque) {
    cola.push(nivel, anterior, porque);
    if (avisando) return;
    avisando = true;
    var vueltas = 0;
    while (cola.length) {
      var n = cola.shift(), antes = cola.shift(), m = cola.shift();
      if (++vueltas > TOPE_AVISOS) { cola.length = 0; break; }      /* dos oyentes que se contestan sin fin */
      var lista = oyentes.slice();
      for (var k = 0; k < lista.length; k++) {
        try { lista[k].fn(n, antes, m); } catch (e) { if (window.console && console.error) console.error(e); }
      }
    }
    avisando = false;
  }

  Q.nivel = function () { return nivel; };

  /* Escribe el nivel n en PP.ajustes. Devuelve true si algún ajuste cambió.
     PP.limpiar() solo corre si cambió la resolución real de las piezas (PP.dpr()): en una pantalla de dpr 1
     pasar de alto a medio no cambia ni un píxel y botar las piezas sería trabajo perdido. */
  function poner(n) {
    var a = PP.ajustes || (PP.ajustes = {}), def = Q.niveles[n], cambio = false;
    var dprAntes = PP.dpr ? PP.dpr() : a.dprMax;
    for (var k = 0; k < CLAVES.length; k++) if (a[CLAVES[k]] !== def[CLAVES[k]]) { a[CLAVES[k]] = def[CLAVES[k]]; cambio = true; }
    var dprAhora = PP.dpr ? PP.dpr() : a.dprMax;
    if (dprAhora !== dprAntes && PP.limpiar) PP.limpiar();
    return cambio;
  }

  /* Pone un nivel (índice o nombre). Devuelve true si el nivel cambió; con un nivel que no existe no hace nada.
     Con el nivel que ya rige y PP.ajustes intactos no hace nada: ni limpia, ni avisa, ni cambia el motivo.
     Si el nivel es el mismo pero alguien tocó PP.ajustes por fuera, los repone, avisa (con nivel igual al
     anterior, para que la escena reajuste su lienzo) y devuelve false. */
  Q.fijar = function (i, porque) {
    var n = indice(i);
    if (n < 0) return false;
    var anterior = nivel, repuesto = poner(n);
    nivel = n;
    if (n === anterior && !repuesto) return false;
    motivo = porque === undefined ? 'fijado' : String(porque);
    reiniciarVentana(GRACIA);
    avisar(anterior, motivo);
    return n !== anterior;
  };

  /* Avisa con fn(nivel, anterior, motivo) cada vez que cambia el nivel. También avisa, con nivel igual al
     anterior, si el sistema cambia su pedido de menos movimiento (motivo 'movimiento') o si fijar() repuso
     ajustes tocados por fuera. Devuelve la función que quita ESA suscripción: la misma función suscrita
     dos veces oye dos veces y se quita de a una. */
  Q.alCambiar = function (fn) {
    if (typeof fn !== 'function') return function () {};
    var ficha = { fn: fn };
    oyentes.push(ficha);
    return function () { for (var k = oyentes.length - 1; k >= 0; k--) if (oyentes[k] === ficha) oyentes.splice(k, 1); };
  };

  /* ---------- Decidir con una lista de tiempos ---------- */
  function porNumero(a, b) { return a - b; }
  /* Percentil 5 de FPS = el cuadro del percentil 95 de duración (rango más cercano). Con menos de 20
     muestras es el peor cuadro; con 20 a 39 se perdona uno; con 40 a 59, dos. */
  function fpsDe(ordenados, desde, n) {
    var dt = ordenados[desde + n - Math.floor(n / 20) - 1];
    return dt > 0 ? Math.round(10000 / dt) / 10 : null;
  }
  function nivelDe(fps) { return fps >= Q.umbrales.alto - HOLGURA ? 2 : fps >= Q.umbrales.medio - HOLGURA ? 1 : 0; }
  /* El trabajo con el mismo rango que los FPS: el percentil 95, perdonando uno de cada 20. */
  function trabajoDe(ordenados, n) { return Math.round(ordenados[n - Math.floor(n / 20) - 1] * 10) / 10; }
  function nivelDeTrabajo(ms) { var u = Q.umbralesTrabajo; return ms <= u.alto ? 2 : ms <= u.medio ? 1 : 0; }

  /* Interna, para probar sin navegador: recibe las duraciones de los cuadros en ms y devuelve
     { nivel, fpsP5, cuadros }. Con una lista vacía o sin números válidos, nivel y fpsP5 son null.
     Con trabajos (ms de trabajo de cada cuadro, 0 vale) agrega trabajoP95 (null si no hay ninguno
     válido) y el nivel es el menor de los dos: el de los FPS y el del trabajo. */
  Q._decidir = function (lista, trabajos) {
    var v = [], w = [], k;
    if (lista && lista.length) for (k = 0; k < lista.length; k++) if (typeof lista[k] === 'number' && lista[k] > 0 && isFinite(lista[k])) v.push(lista[k]);
    if (!v.length) return trabajos === undefined ? { nivel: null, fpsP5: null, cuadros: 0 } : { nivel: null, fpsP5: null, cuadros: 0, trabajoP95: null };
    v.sort(porNumero);
    var fps = fpsDe(v, 0, v.length), r = { nivel: nivelDe(fps), fpsP5: fps, cuadros: v.length };
    if (trabajos === undefined) return r;
    if (trabajos && trabajos.length) for (k = 0; k < trabajos.length; k++) if (typeof trabajos[k] === 'number' && trabajos[k] >= 0 && isFinite(trabajos[k])) w.push(trabajos[k]);
    r.trabajoP95 = null;
    if (w.length) {
      w.sort(porNumero);
      r.trabajoP95 = trabajoDe(w, w.length);
      var nt = nivelDeTrabajo(r.trabajoP95);
      if (nt < r.nivel) r.nivel = nt;
    }
    return r;
  };

  /* ---------- Punto de partida: lo que el aparato dice de sí mismo ---------- */
  /* Solo sirve mientras no se ha medido o si no se puede medir. deviceMemory existe en Chrome y Android;
     donde no hay ningún dato se parte de alto. */
  Q.partida = function () {
    var nav = window.navigator || {}, mem = nav.deviceMemory, nuc = nav.hardwareConcurrency;
    if (typeof mem === 'number' && mem <= 1) return 0;
    if ((typeof mem === 'number' && mem <= 2) || (typeof nuc === 'number' && nuc <= 4)) return 1;
    return 2;
  };
  /* Se pone ya, al cargar el módulo y antes de que nadie dibuje: el aparato más flojo no llega a dibujar
     nada a la resolución de alto, y medir() solo tiene que corregir (como mucho, una limpieza). */
  nivel = Q.partida(); poner(nivel); motivo = 'partida';

  function oculta() { return !!(document.hidden || document.visibilityState === 'hidden'); }
  /* Tiempo real en ms. El reloj del motor no sirve para esto: no cuenta más de 50 ms por cuadro y no ve
     cuánto durmió. Interna, para las pruebas: PP.calidad._ahora = function () { return ms; }. */
  function relojReal() {
    if (typeof Q._ahora === 'function') return Q._ahora();
    return window.performance && performance.now ? performance.now() : Date.now();
  }

  /* ---------- Medida de arranque ---------- */
  var midiendo = null;    /* la medida en curso, para poder cancelarla */

  function piezasDePrueba(dpr) {
    if (!PP.pieza || !PP.formas) return [];
    var F = PP.formas, lista = [
      PP.pieza({ forma: F.rect(90, 60), color: '#E07A3F', altura: 3, dpr: dpr }),
      PP.pieza({ forma: F.poligono(6, 40), color: '#3F8FA6', altura: 3, dpr: dpr }),
      PP.pieza({ forma: F.estrella(42), color: '#E8B93B', altura: 3, dpr: dpr }),
      PP.pieza({ forma: F.circulo(34), color: '#6FA35B', altura: 3, dpr: dpr })
    ], out = [];
    for (var k = 0; k < lista.length; k++) if (lista[k] && lista[k].lienzo) out.push(lista[k]);
    return out;
  }
  /* Acepta piezas sueltas y grupos del catálogo ([[pieza, dx, dy], ...]). */
  function aplanar(lista) {
    var out = [];
    for (var k = 0; lista && k < lista.length; k++) {
      var p = lista[k];
      if (p && p.lienzo) out.push(p);
      else if (p && p.partes) for (var j = 0; j < p.partes.length; j++) if (p.partes[j] && p.partes[j][0] && p.partes[j][0].lienzo) out.push(p.partes[j][0]);
    }
    return out;
  }

  /* La medida va en dos tandas seguidas y vale la mejor: los tirones del arranque (la página todavía
     cargando) dañan una tanda, no las dos, y un aparato flojo sale mal en ambas. Como vigilar() baja pero
     nunca sube, ante la duda la medida no debe quedarse corta. La segunda tanda solo cuenta si se cerró
     (llena o sin remedio) o si el tiempo la cortó con 10 cuadros o más. */
  var TANDA_MIN = 10;
  var ATASCO = 250;      /* ms reales: un cuadro así de largo en plena prueba es el navegador atascado */
  /* El trabajo, en cambio, se toma de todos los cuadros medidos: con la CPU frenada a ratos una tanda
     entera cae en los momentos en que el navegador no frena, y la mejor tanda daría alto por suerte. */
  function deDosTandas(dts, trs, n, corte, cerrada) {
    var a = Q._decidir(dts.slice(0, corte < 0 ? n : corte)), b = null;
    if (corte >= 0 && (cerrada || n - corte >= TANDA_MIN)) b = Q._decidir(dts.slice(corte, n));
    var m = b && b.nivel !== null && (a.nivel === null || b.nivel > a.nivel || (b.nivel === a.nivel && b.fpsP5 > a.fpsP5)) ? b : a;
    var t = Q._decidir(dts.slice(0, n), trs.slice(0, n)).trabajoP95, nivelT = t === null ? 2 : nivelDeTrabajo(t);
    return { nivel: m.nivel === null || m.nivel <= nivelT ? m.nivel : nivelT, fpsP5: m.fpsP5, trabajoP95: t, cuadros: n };
  }

  /* Prueba de arranque, de menos de 1 s. Copia piezas ya dibujadas en un lienzo durante unos cuadros
     (150 copias, 20 girando: la escena del presupuesto) y elige el nivel con el percentil 5 de FPS de la
     mejor de sus dos tandas y con el percentil 95 de lo que tarda la CPU en hacer esas copias en cada
     cuadro (trabajoP95, en ms, de todos los cuadros medidos): vale el menor de los dos niveles. Los FPS
     solos no ven una CPU lenta, porque copiar es trabajo de la tarjeta gráfica y el vsync los deja en 60.
     El trabajo es solo el de la prueba: lo que hagan otros suscritos del reloj no cuenta (sí alarga los
     cuadros y baja los FPS, como antes).
       o.cuadros    cuadros que se miden (40)          o.descartar  cuadros de calentamiento que no cuentan (5)
       o.msMax      tope en ms desde el primer cuadro (900)   o.copias, o.moviles  piezas por cuadro (150, 20)
       o.piezas     piezas o grupos ya dibujados; si falta, cuatro piezas de prueba a la resolución de alto
       o.suelto     true: el lienzo no entra a la página (ver abajo)
       o.muestras   duraciones en ms ya medidas: decide con ellas, sin dibujar ni esperar
       o.trabajos   con o.muestras, el trabajo en ms de cada cuadro (si falta, decide solo con los FPS)
       o.aplicar    false: solo informa, no cambia el nivel
       o.esperar    true: si la página está oculta (pestaña abierta en segundo plano) no se rinde: espera
                    a que pase a la vista y mide entonces; alTerminar corre una sola vez, con la medida
     Los números fuera de rango se acotan (cuadros 2 a 600, descartar 0 a 120, copias 1 a 5000, msMax 1 a
     5000) y lo que no es un número finito vale lo de siempre.
     alTerminar(r) recibe { nivel, nombre, fpsP5, cuadros, medido, motivo, trabajoP95 }: fpsP5 es el de la
     tanda que ganó, cuadros todos los medidos y trabajoP95 el de todos ellos (null si no se midió).
     El nivel no se toca antes de medir: sigue el que haya (al cargar,
     el punto de partida) y la medida lo corrige al final, con como mucho una limpieza de piezas.
     Si no se puede medir (pestaña oculta, sin Canvas, sin reloj), medido es false, alTerminar corre
     enseguida, antes de que medir() devuelva, y el nivel NUNCA sube: queda el que había o, si el punto de
     partida es más bajo, el punto de partida (así no pisa un nivel elegido a mano ni uno que bajó
     vigilar()). Con motivo 'oculta' nadie vuelve a medir solo: o se pide con o.esperar, o quien llama
     vuelve a medir cuando la página pase a la vista. Si el navegador se atasca tanto que el tope se acaba
     sin cuadros que medir, tampoco decide (motivo 'sin-muestras'): vigilar() corrige después si hace
     falta. Devuelve { cancelar }.
     Conviene llamarla cuando la página ya cargó: lo que el juego haga mientras tanto ensucia la medida.
     El lienzo entra a la página casi invisible (opacidad 0,01, sin toque) y sale al terminar: un lienzo
     suelto no pasa por el compositor y un teléfono con la gráfica floja mediría de más. */
  function entero(v, defecto, min, max) {
    if (typeof v !== 'number' || !isFinite(v)) return defecto;
    v = Math.floor(v);
    return v < min ? min : v > max ? max : v;
  }
  /* Con o.esperar y la página oculta: aguarda a que pase a la vista y entonces mide. El mango que se
     entrega cancela la espera o, si ya empezó, la medida que le siguió. */
  function esperarVista(o, alTerminar) {
    var sigue = null, quieta = false;
    var m = { cancelar: function () {
      if (sigue) { sigue.cancelar(); return; }
      quieta = true;
      document.removeEventListener('visibilitychange', alVer);
      if (midiendo === m) midiendo = null;
    } };
    function alVer() {
      if (quieta || sigue || oculta()) return;
      m.cancelar();
      sigue = Q.medir(o, alTerminar);
    }
    document.addEventListener('visibilitychange', alVer);
    midiendo = m;
    return m;
  }

  Q.medir = function (o, alTerminar) {
    if (typeof o === 'function') { alTerminar = o; o = null; }
    o = o || {};
    if (midiendo) midiendo.cancelar();
    var aplicar = o.aplicar !== false, inicio = Q.partida(), nada = { cancelar: function () {} };

    function terminar(n, fps, cuadros, medido, porque, trabajo) {
      if (medido) { ultima.fpsP5 = fps; ultima.cuadros = cuadros; }
      else n = nivel < inicio ? nivel : inicio;      /* sin medida no se sube: como mucho se baja al punto de partida */
      if (aplicar) {
        Q.fijar(n, medido ? 'medida' : 'partida');
        if (medido && nivel === n) motivo = 'medida';      /* la medida confirmó el nivel que ya regía */
      }
      var r = { nivel: n, nombre: Q.niveles[n].nombre, fpsP5: fps, cuadros: cuadros, medido: medido, motivo: porque,
        trabajoP95: medido && typeof trabajo === 'number' ? trabajo : null };
      if (typeof alTerminar === 'function') alTerminar(r);
      return r;
    }
    function conDecision(d) {
      if (d.nivel === null) terminar(inicio, null, 0, false, 'sin-muestras'); else terminar(d.nivel, d.fpsP5, d.cuadros, true, 'medida', d.trabajoP95);
    }

    if (o.muestras) {
      conDecision(Q._decidir(o.muestras, o.trabajos));
      return nada;
    }
    if (!PP.reloj || !PP.reloj.alCuadro) { terminar(inicio, null, 0, false, 'sin-reloj'); return nada; }
    if (oculta()) {
      if (o.esperar && document.addEventListener) return esperarVista(o, alTerminar);
      terminar(inicio, null, 0, false, 'oculta'); return nada;
    }

    /* El lienzo de la prueba: lo que mediría una escena de 800 × 450 que llena el ancho de la pantalla. */
    var dpr = Math.min(Q.niveles[2].dprMax, window.devicePixelRatio || 1);
    var cssW = Math.max(160, Math.min(800, window.innerWidth || 800)), cssH = cssW * 450 / 800, k = cssW / 800 * dpr;
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(cssW * dpr)); c.height = Math.max(1, Math.round(cssH * dpr));
    var g = c.getContext ? c.getContext('2d') : null;
    var piezas = g ? (o.piezas ? aplanar(o.piezas) : piezasDePrueba(dpr)) : [];
    if (!g || !piezas.length) { terminar(inicio, null, 0, false, 'sin-canvas'); return nada; }

    /* Todo lo que usa el cuadro se reserva aquí: en el bucle no nace nada. */
    var N = entero(o.cuadros || 40, 40, 2, 600), descartar = entero(o.descartar, 5, 0, 120);
    var msMax = entero(o.msMax || 900, 900, 1, 5000), copias = entero(o.copias || 150, 150, 1, 5000), moviles = entero(o.moviles, 20, 0, copias);
    var xs = [], ys = [], giros = [], dts = [], trs = [], s = 11, i, tIni = -1;
    function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (i = 0; i < copias; i++) { xs.push(30 + azar() * 740); ys.push(30 + azar() * 390); giros.push(azar() * 6.28); }
    for (i = 0; i < N; i++) { dts.push(0); trs.push(0); }
    /* Dos tandas seguidas: tope y perdon son los de la tanda en curso, corte es donde empieza la segunda. */
    var mitad = Math.ceil(N / 2), tope = mitad, perdon = Math.floor(tope / 20), corte = -1, enTanda = 0, lentos = 0;
    var vistos = 0, n = 0, tiempo = 0, tAnt = 0, atascos = 0, acabada = false, calent = [], nc = 0;
    for (i = 1; i < descartar; i++) calent.push(0);
    /* El lienzo entra a la página al final, cuando ya nada de lo anterior puede fallar. */
    if (!o.suelto && document.body) {
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:fixed;left:0;top:0;width:' + cssW + 'px;height:' + cssH + 'px;opacity:0.01;pointer-events:none;z-index:2147483647';
      document.body.appendChild(c);
    }

    var mango = { cancelar: function () { if (!acabada) soltar(); } };
    function soltar() {
      acabada = true; if (midiendo === mango) midiendo = null;
      PP.reloj.quitar(cuadro);
      if (document.removeEventListener) document.removeEventListener('visibilitychange', alOcultar);
      if (c.parentNode) c.parentNode.removeChild(c);
      c.width = c.height = 1;                 /* devuelve la memoria del lienzo ya */
    }
    function alOcultar() {
      if (acabada || !oculta()) return;
      soltar();
      if (o.esperar) {      /* se ocultó a mitad de la medida: vuelve a esperar y mide de nuevo al volver */
        var espera = esperarVista(o, alTerminar);
        mango.cancelar = function () { espera.cancelar(); };
      } else terminar(inicio, null, 0, false, 'oculta');
    }
    function cuadro(dt) {
      if (acabada) return false;
      /* 1. La carga: 150 copias, las primeras girando. Su trabajo se cronometra: es CPU, sin el vsync. */
      tIni = relojReal();
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, 800, 450);
      for (var j = 0; j < copias; j++) {
        var p = piezas[j % piezas.length];
        if (j < moviles) {
          giros[j] += 0.05;
          g.save(); g.translate(xs[j], ys[j]); g.rotate(giros[j]);
          g.drawImage(p.lienzo, -p.ox, -p.oy, p.ancho, p.alto);
          g.restore();
        } else g.drawImage(p.lienzo, xs[j] - p.ox, ys[j] - p.oy, p.ancho, p.alto);
      }
      /* 2. La cuenta. El dt de este cuadro mide el trabajo del anterior. El tope corre desde el primer
         cuadro (lo que tarde la página en darlo no es de la prueba) y es de tiempo real: el reloj
         recorta cada cuadro a 50 ms y un aparato muy lento alargaría la prueba. */
      var real = relojReal(), hueco = vistos === 0 ? dt : real - tAnt, trabajo = tIni >= 0 && real >= tIni ? real - tIni : 0;
      tAnt = real; tIni = -1;
      vistos++;
      var cerrada = false;
      if (hueco > ATASCO && atascos < 2) {
        /* Atasco suelto del navegador (la página todavía cargando): los dos primeros no son muestra ni
           gastan más tope que un cuadro. Del tercero en adelante ya no es un atasco: es el aparato. */
        atascos++; tiempo += dt;
      } else if (vistos > descartar) {
        tiempo += hueco > dt ? hueco : dt;
        trs[n] = trabajo; dts[n++] = dt; enTanda++;
        if (dt > LENTO) lentos++;
        /* La primera tanda siempre corre entera: si cerrara antes, la segunda caería en el mismo mal
           rato del arranque. La segunda sí corta en cuanto tiene más cuadros lentos de los que el
           percentil perdona: ya es bajo sin remedio y el resultado es el de la primera. */
        cerrada = enTanda >= tope || (corte >= 0 && lentos > perdon);
        if (cerrada && corte < 0 && tiempo < msMax && n < N) {
          corte = n; enTanda = 0; lentos = 0; tope = N - mitad; perdon = Math.floor(tope / 20); cerrada = false;
        }
      } else {
        tiempo += hueco > dt ? hueco : dt;
        if (vistos > 1 && nc < calent.length) calent[nc++] = dt;     /* el primer dt lo inventa el reloj al despertar */
      }
      if (cerrada || tiempo >= msMax) {
        soltar();
        /* Si el tope se acabó calentando, el aparato no dio ni 6 cuadros por segundo: con dos cuadros de
           calentamiento o más se decide con ellos; con menos no hay con qué decidir. */
        conDecision(n > 0 ? deDosTandas(dts, trs, n, corte, cerrada) : nc >= 2 ? Q._decidir(calent.slice(0, nc)) : { nivel: null });
        return false;
      }
      return true;      /* la medida sí mantiene despierto el reloj */
    }
    midiendo = mango;
    if (document.addEventListener) document.addEventListener('visibilitychange', alOcultar);
    PP.reloj.alCuadro(cuadro, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : 20);
    return mango;
  };

  /* ---------- Vigilancia en juego ---------- */
  var VENTANA = 60;      /* cuadros que recuerda: 1 s a 60 FPS, 2 s a 30 */
  var MINIMO = 20;       /* con menos cuadros no se opina */
  var SOSTENIDO = 2000;  /* ms seguidos con el percentil 5 por debajo de 30 FPS para bajar */
  var PAUSA = 100;       /* ms de tiempo real que el reloj no contó: estuvo dormido */
  var GRACIA = 30;       /* cuadros que no cuentan tras cambiar de nivel (las piezas se vuelven a dibujar) */
  var ven = [], orden = [], vi = 0, vn = 0, vLentos = 0, buenos = 0, malo = 0, total = 0, saltar = 0;
  var vigila = false, tAntes = null, regreso = false;
  (function () { for (var k = 0; k < VENTANA; k++) { ven.push(0); orden.push(0); } })();

  function reiniciarVentana(gracia) { vi = 0; vn = 0; vLentos = 0; buenos = 0; malo = 0; saltar = Math.max(saltar, gracia || 0); }
  function alVolver() { if (!oculta()) regreso = true; }

  /* Corre en cada cuadro que OTROS piden: no devuelve true, así que no mantiene despierto el reloj.
     Todo es aritmética sobre un arreglo circular; no nace nada por cuadro. */
  function mirar(dt) {
    var t = relojReal(), primero = tAntes === null, hueco = primero ? 0 : t - tAntes;
    tAntes = t;
    if (midiendo) { saltar = Math.max(saltar, 2); return; }       /* la carga de la prueba no es el juego */
    /* Pausa: la pestaña volvió de estar oculta, o el reloj durmió (pasó tiempo real que no contó y aun
       así trae un dt corto, el que inventa al despertar). Tras una pausa no cuentan dos cuadros: ese, y
       el siguiente, que carga con el trabajo de despertar. Un cuadro larguísimo de verdad llega con el dt
       en su tope y sí cuenta: si no, un aparato a 3 FPS pasaría por dormido. */
    if (primero || regreso || (hueco - dt > PAUSA && dt <= LENTO)) { regreso = false; saltar = Math.max(saltar, 2); }
    if (saltar > 0) { saltar--; return; }
    if (vn === VENTANA) { if (ven[vi] > LENTO) vLentos--; } else vn++;
    ven[vi] = dt;
    if (dt > LENTO) { vLentos++; buenos = 0; } else buenos++;
    vi = (vi + 1) % VENTANA;
    total++;
    /* Percentil 5 por debajo de 30 FPS = más cuadros lentos de los que el percentil perdona.
       20 cuadros buenos seguidos cortan la racha: la ventana tarda 1 s en olvidar un mal rato que ya pasó. */
    if (vn >= MINIMO && vLentos > Math.floor(vn / 20) && buenos < MINIMO) {
      malo += hueco > dt ? (hueco < 250 ? hueco : 250) : dt;     /* los 2 s son de tiempo real: el dt viene recortado a 50 ms */
      if (malo >= SOSTENIDO) {
        if (nivel > 0) Q.fijar(nivel - 1, 'vigilancia');     /* fijar() reinicia la ventana */
        else malo = SOSTENIDO;
      }
    } else malo = 0;
  }

  /* Empieza a mirar los cuadros del juego. Si el percentil 5 pasa 2 s seguidos por debajo de 30 FPS,
     baja un nivel. Nunca sube. Devuelve false si no hay reloj. */
  Q.vigilar = function () {
    if (!PP.reloj || !PP.reloj.alCuadro) return false;
    if (vigila) return true;
    vigila = true; tAntes = null; regreso = false; saltar = 0; total = 0;
    reiniciarVentana(0);
    if (document.addEventListener) document.addEventListener('visibilitychange', alVolver);
    PP.reloj.alCuadro(mirar, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : 20);
    return true;
  };
  Q.dejarDeVigilar = function () {
    if (!vigila) return;
    vigila = false;
    if (PP.reloj && PP.reloj.quitar) PP.reloj.quitar(mirar);
    if (document.removeEventListener) document.removeEventListener('visibilitychange', alVolver);
  };

  /* { nivel, nombre, fpsP5, cuadros, motivo, vigilando }. Mientras vigila, cuadros son los que lleva
     contados y fpsP5 el de su ventana (hasta 60 cuadros); sin vigilar, o con la ventana recién vaciada
     por un cambio de nivel, valen los de la última medida (null y 0 si no hubo). */
  Q.estado = function () {
    var fps = ultima.fpsP5, cuadros = vigila ? total : ultima.cuadros;
    if (vigila && vn > 0) {
      for (var k = 0; k < VENTANA; k++) orden[k] = k < vn ? ven[k] : 0;
      orden.sort(porNumero);
      fps = fpsDe(orden, VENTANA - vn, vn);
    }
    return { nivel: nivel, nombre: Q.niveles[nivel].nombre, fpsP5: fps, cuadros: cuadros, motivo: motivo, vigilando: vigila };
  };

  /* ---------- Menos movimiento, si el sistema lo pide ---------- */
  (function () {
    var mq = null;
    try { mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mq = null; }
    if (!mq) return;
    var apagado = false;     /* lo apagó este módulo: solo entonces lo vuelve a prender */
    function aplicar(pide) {
      var a = PP.ajustes;
      if (!a) return false;
      if (pide && a.movimiento !== false) { a.movimiento = false; apagado = true; return true; }
      if (!pide && apagado) { a.movimiento = true; apagado = false; return true; }
      return false;
    }
    aplicar(!!mq.matches);
    function alCambio(e) { if (aplicar(!!(e && e.matches !== undefined ? e.matches : mq.matches))) avisar(nivel, 'movimiento'); }
    if (mq.addEventListener) mq.addEventListener('change', alCambio);
    else if (mq.addListener) mq.addListener(alCambio);
  })();
})();
