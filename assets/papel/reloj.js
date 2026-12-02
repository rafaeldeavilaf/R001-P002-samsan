/* ============================================================
   SAMSAN — RELOJ DEL MOTOR DE PAPEL (assets/papel/reloj.js)
   Un solo requestAnimationFrame para todo el motor. Cada módulo se
   suscribe con un orden y en cada cuadro corren en ese orden:
   primero la animación, después la lógica y las partículas, y al
   final la escena, que dibuja lo que quedó.

     var quitar = PP.reloj.alCuadro(function (dt, ahora) { ...; return sigo; }, PP.reloj.ORDEN.anim);

   dt y ahora van en milisegundos. Si la función devuelve true, pide
   otro cuadro. Cuando nadie lo pide, el reloj se duerme (no gasta
   batería) y PP.reloj.pedir() lo despierta.

   Para las pruebas: PP.reloj.manual(true) apaga el rAF y
   PP.reloj.avanzar(ms) corre los cuadros a mano, de 16,67 en 16,67.
   Contrato completo en docs/motor-papel.md.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var R = PP.reloj = {};
  R.ORDEN = { anim: 10, logica: 20, particulas: 30, escena: 90 };
  var PASO = 1000 / 60, TOPE = 50;      /* un cuadro nunca cuenta más de 50 ms (pestaña dormida, tirón) */
  var subs = [], serie = 0, pendiente = null, antes = null, esManual = false, ahora = 0, corriendo = false, otra = false;

  var pedirCuadro = window.requestAnimationFrame ? function (f) { return window.requestAnimationFrame(f); } : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var soltarCuadro = window.cancelAnimationFrame ? function (id) { window.cancelAnimationFrame(id); } : function (id) { clearTimeout(id); };

  /* Suscribe fn(dt, ahora). Devuelve la función que la quita. */
  R.alCuadro = function (fn, orden) {
    var s = { fn: fn, orden: orden === undefined ? R.ORDEN.logica : orden, n: serie++ };
    subs = subs.concat([s]);              /* lista nueva en cada cambio: el cuadro en curso recorre la suya sin copiarla */
    subs.sort(function (a, b) { return a.orden - b.orden || a.n - b.n; });
    R.pedir();
    return function () { R.quitar(fn); };
  };
  R.quitar = function (fn) { subs = subs.filter(function (s) { return s.fn !== fn; }); };

  /* Corre un cuadro: todos los suscritos, en orden. Devuelve true si alguno pide otro. */
  function cuadro(dt) {
    ahora += dt;
    var lista = subs, sigue = false;
    corriendo = true; otra = false;
    for (var i = 0; i < lista.length; i++) {
      var r = false;
      try { r = lista[i].fn(dt, ahora); } catch (e) { if (window.console && console.error) console.error(e); }
      if (r === true) sigue = true;
    }
    corriendo = false;
    return sigue || otra;
  }
  function tic(t) {
    pendiente = null;
    var dt = antes === null ? PASO : Math.max(0, Math.min(TOPE, t - antes));
    antes = t;
    if (cuadro(dt)) pendiente = pedirCuadro(tic); else antes = null;
  }
  /* Pide un cuadro. Si se llama dentro de un cuadro, vale para el siguiente. */
  R.pedir = function () {
    if (corriendo) { otra = true; return; }
    if (esManual || pendiente !== null || !subs.length) return;
    pendiente = pedirCuadro(tic);
  };

  /* ----- Para las pruebas ----- */
  R.manual = function (si) {
    esManual = si !== false;
    if (esManual && pendiente !== null) { soltarCuadro(pendiente); pendiente = null; antes = null; }
    if (!esManual) R.pedir();
  };
  /* Corre ms milisegundos a mano. Devuelve cuántos cuadros corrió. */
  R.avanzar = function (ms, paso) {
    var n = Math.max(1, Math.round(ms / (paso || PASO))), dt = ms / n;
    for (var i = 0; i < n; i++) cuadro(dt);
    return n;
  };
  R.ahora = function () { return ahora; };
  R.suscritos = function () { return subs.length; };
})();
