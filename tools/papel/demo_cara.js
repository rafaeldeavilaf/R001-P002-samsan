/* Página de banco de assets/papel/cara.js (se arma con banco.pagina y se mira con captura.py).
   Arriba: el muñeco y una pelota con cara viva; un botón por expresión, y los ojos siguen al puntero.
   Abajo: la escena de rendimiento (10 personajes con cara, cambiando de expresión y parpadeando, al medir).
     window.__demoCara.medir()     -> { fallas: [...] }     window.__demoCara.fps(ms) -> { fpsP5, ... }
     window.__demoCara.vida(si)    enciende o apaga el parpadeo de las dos caras de arriba */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  var banco = document.getElementById('banco');
  var css = document.createElement('style');
  css.textContent = '.dc-fila{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}' +
    '.dc-b{min-height:48px;min-width:64px;padding:6px 12px;border-radius:12px;border:2px solid #1E1426;background:#FFF6DC;color:#1E1426;font:800 15px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}' +
    '.dc-b:focus-visible{outline:4px solid #1E1426;outline-offset:2px}h2.dc{font-size:15px;margin:8px 0 4px}';
  document.head.appendChild(css);
  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; banco.appendChild(e); return e; }
  function bola() {
    return PP.pieza({ clave: 'demo:bola', forma: PP.formas.circulo(86), recto: true, color: '#E58A3C', altura: 3, grosor: 2, encima: function (g) {
      g.fillStyle = '#F6C95B'; g.beginPath(); g.ellipse(0, -96, 92, 38, 0, 0, Math.PI * 2); g.fill();
    } });
  }
  var NOMBRES = Object.keys(PP.cara.expresiones), ang = window.innerWidth < 640;

  el('h2', 'dc', 'Caras: el muñeco y una pelota');
  var caja = el('div'), W = ang ? 400 : 800, H = ang ? 420 : 400;
  var E = PP.escena(caja, { ancho: W, alto: H, nombre: 'Paper faces' });
  var m = PP.titeres.muneco({ cara: { semilla: 3 } }), p = PP.titeres.objeto({ pieza: bola, cara: { y: -8, nariz: false, boca: { y: 46 }, ceja: { color: '#6B3413' }, semilla: 8, caracter: { exagera: 1.2 } } });
  var nM = m.nodo(E, { id: 'muneco', x: ang ? 120 : 240, y: ang ? 230 : 220, escala: ang ? 0.68 : 0.8, toque: true, nombre: 'Paper pal' });
  var nP = p.nodo(E, { id: 'pelota', x: ang ? 300 : 570, y: ang ? 250 : 230, escala: ang ? 0.9 : 1.3, toque: true, nombre: 'Ball' });
  function ambas(fn) { fn(m); fn(p); }
  var fila = el('div', 'dc-fila');
  function boton(texto, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'dc-b'; b.textContent = texto; b.addEventListener('click', fn); fila.appendChild(b); }
  NOMBRES.forEach(function (n) { boton(n, function () { ambas(function (t) { t.cara.expresion(n); }); }); });
  boton('parpadear', function () { ambas(function (t) { t.cara.parpadear(); }); });
  boton('rueda', function () { p.pose('rueda'); });
  boton('camina', function () { m.ciclo('camina'); });
  boton('piensa', function () { m.pose('piensa'); m.cara.expresion('pensando'); });
  boton('quieto', function () { m.parar(); m.pose('quieto'); ambas(function (t) { t.cara.expresion('neutra'); t.cara.mirar(null); }); });
  function vida(si) { ambas(function (t) { t.cara.vida(si); }); }
  boton('vida', function () { vida(!m.cara.estado().vida); });
  E.el.addEventListener('pointermove', function (ev) { var q = E.aLienzo(ev.clientX, ev.clientY); ambas(function (t) { t.cara.mirarA(q.x, q.y, { ms: 90 }); }); });
  E.el.addEventListener('pointerleave', function () { ambas(function (t) { t.cara.mirar(null); }); });

  el('h2', 'dc', 'Rendimiento: 10 personajes con cara');
  var E2 = PP.escena(el('div'), { ancho: 800, alto: 300, nombre: 'Face benchmark' }), muchos = [];
  function poblar() {
    for (var i = muchos.length; i < 10; i++) {
      var t = i % 2 ? PP.titeres.objeto({ pieza: bola, cara: { y: -8, nariz: false, boca: { y: 46 }, semilla: i + 1 } }) : PP.titeres.muneco({ cara: { semilla: i + 1 } });
      t.nodo(E2, { x: 60 + i * 76, y: i % 2 ? 200 : 170, escala: i % 2 ? 0.4 : 0.42 });
      muchos.push(t);
    }
  }
  poblar();

  window.__demoCara = {
    E: E, E2: E2, m: m, p: p, vida: vida,
    medir: function () {
      var fallas = [];
      function exigir(c, q, d) { if (!c) fallas.push(q + (d !== undefined ? ' -> ' + JSON.stringify(d) : '')); }
      exigir(nM && nP, 'faltan nodos');
      NOMBRES.forEach(function (n) {
        ambas(function (t) { t.cara.expresion(n, { ms: 0 }); });
        exigir(m.cara.estado().expresion === n, 'no quedó en ' + n);
      });
      /* Las cejas y la boca caben dentro de la cabeza y de la pelota, en todas las expresiones. */
      exigir(p.cara.caja.w < 172, 'la cara no cabe en la pelota', p.cara.caja);
      ambas(function (t) { t.cara.expresion('neutra', { ms: 0 }); });
      m.cara.mirarA(nP.x, nP.y, { ms: 0 });
      m.cara.mirar(null, 0, { ms: 0 });
      return { fallas: fallas };
    },
    fps: function (ms) {
      return new Promise(function (listo) {
        var t0 = null, antes = null, dts = [], i = 0, k = 0;
        muchos.forEach(function (t, j) { t.cara.vida(true); if (j % 2 === 0) t.ciclo('camina'); });
        PP.reloj.alCuadro(function paso() {
          var t = performance.now();
          if (t0 === null) t0 = t;
          if (antes !== null && t - t0 > 300) dts.push(t - antes);
          antes = t;
          if (++k % 12 === 0) { muchos[i % 10].cara.expresion(NOMBRES[i % 8]); i++; }
          E2.pedir();
          if (t - t0 < (ms || 3000)) return true;
          PP.reloj.quitar(paso);
          muchos.forEach(function (q) { q.cara.vida(false); q.parar(); q.pose('quieto', { ms: 0 }); });
          dts.sort(function (a, b) { return a - b; });
          listo({ fpsP5: +(1000 / dts[Math.floor(dts.length * 0.95)]).toFixed(1), medidos: dts.length, personajes: muchos.length, dibujados: E2.estado().dibujados });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    }
  };
})();
