/* Página de banco de assets/papel/personaje.js y rasgos.js: cuerpos de proporciones muy distintas y objetos,
   en reposo y en la pose «piensa». Sirve para ver que nada se despega en los extremos.
     window.__demoPersonaje.medir() -> { fallas: [...] }     window.__demoPersonaje.fps(ms) -> { fpsP5, ... } */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, banco = document.getElementById('banco'), ang = window.innerWidth < 640;
  banco.style.maxWidth = '1200px';
  var R = PP.esqueletos.proporciones, min = {}, max = {}, k;
  for (k in R) { min[k] = R[k][0]; max[k] = R[k][1]; }
  var LISTA = [
    ['todo en 1', {}], ['mínimas', min], ['máximas', max], ['cabezón', { cabeza: 1.5, torsoAlto: 0.6, piernaLargo: 0.5 }], ['zancudo', { cabeza: 0.6, piernaLargo: 1.6, piernaAncho: 0.6, brazoLargo: 1.3 }],
    ['ancho', { torsoAncho: 1.6, brazoAncho: 1.4, piernaAncho: 1.4 }], ['brazos cortos', { brazoLargo: 0.7, torsoAlto: 1.6 }]
  ];
  var css = document.createElement('style');
  css.textContent = '.dp-fila{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.dp-b{min-height:48px;padding:6px 14px;border-radius:12px;border:2px solid #1E1426;background:#FFF6DC;color:#1E1426;font:800 15px system-ui,sans-serif}.dp-b:focus-visible{outline:4px solid #1E1426;outline-offset:2px}';
  document.head.appendChild(css);
  var caja = document.createElement('div'); banco.appendChild(caja);
  var cols = ang ? 3 : 7, filas = Math.ceil((LISTA.length + 3) / cols), W = ang ? 390 : 1050, H = filas * 230;
  var E = PP.escena(caja, { ancho: W, alto: H, nombre: 'Paper bodies' }), todos = [];
  function poner(t, nombre, i) {
    var c = W / cols, e = Math.min(0.5, (c - 8) / t.reposo.w, 200 / t.reposo.h);
    t.nodo(E, { id: nombre, x: c * (i % cols) + c / 2 - t.reposo.cx * e, y: 230 * Math.floor(i / cols) + 212 - (t.reposo.cy + t.reposo.h / 2) * e, escala: e, toque: true, nombre: nombre });
    todos.push(t);
  }
  LISTA.forEach(function (q, i) { poner(PP.personaje({ version: 1, id: 'cuerpo-' + i, esqueleto: 'persona', proporciones: q[1], partes: [{ rasgo: i % 2 ? 'peloDeLado' : 'peloCasquete' }] }), q[0], i); });
  [['roca', 'gorroLana'], ['nube', 'lazo'], ['caja', 'corona']].forEach(function (q, i) { poner(PP.personaje({ version: 1, id: q[0], esqueleto: 'objeto', cuerpo: { objeto: { rasgo: q[0] } }, partes: [{ rasgo: q[1] }], cara: { escala: 0.8, nariz: false, boca: { y: 48 } } }), q[0], LISTA.length + i); });
  var fila = document.createElement('div'); fila.className = 'dp-fila'; banco.appendChild(fila);
  function boton(t, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dp-b'; b.textContent = t; b.addEventListener('click', fn); fila.appendChild(b); }
  ['quieto', 'piensa', 'celebra', 'saluda', 'senalaDer'].forEach(function (p) { boton(p, function () { todos.forEach(function (t) { t.pose(p); }); }); });
  boton('camina', function () { todos.forEach(function (t) { t.ciclo('camina'); }); });
  boton('feliz', function () { todos.forEach(function (t) { t.cara.expresion('feliz'); }); });

  window.__demoPersonaje = {
    E: E, todos: todos,
    medir: function () {
      var fallas = [];
      todos.forEach(function (t) {
        if (!t.cara || !t.estado().nodo) fallas.push('sin cara o sin nodo: ' + t.datos.id);
        var d = t.donde('cara');
        if (!d || d.x < 0 || d.x > W || d.y < 0 || d.y > H) fallas.push('la cara cae fuera de la escena: ' + t.datos.id);
      });
      return { fallas: fallas, personajes: todos.length };
    },
    fps: function (ms) {
      return new Promise(function (listo) {
        var t0 = null, antes = null, dts = [];
        todos.forEach(function (t) { t.ciclo('camina'); t.cara.vida(true); });
        PP.reloj.alCuadro(function paso() {
          var t = performance.now();
          if (t0 === null) t0 = t;
          if (antes !== null && t - t0 > 300) dts.push(t - antes);
          antes = t; E.pedir();
          if (t - t0 < (ms || 3000)) return true;
          PP.reloj.quitar(paso);
          todos.forEach(function (q) { q.cara.vida(false); q.parar(); q.pose('quieto', { ms: 0 }); });
          dts.sort(function (a, b) { return a - b; });
          listo({ fpsP5: +(1000 / dts[Math.floor(dts.length * 0.95)]).toFixed(1), medidos: dts.length, personajes: todos.length });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    }
  };
})();
