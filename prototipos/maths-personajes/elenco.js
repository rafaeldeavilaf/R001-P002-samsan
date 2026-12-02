// titulo: Paper cast
// usa: motor-papel
// personajes: pompon chispa rebote terron canelo tuerca gomi
/* ============================================================
   ELENCO DE PAPEL (solo _local/, no se publica)
   Los personajes guardados en assets/papel/personajes/, vivos: miran al
   puntero, parpadean, hacen poses y cambian de expresión. Para ver otro,
   agrega su id a la línea «personajes».
     python tools/build.py --boceto maths-personajes/elenco
   Con «#hoja» en la dirección muestra las hojas de revisión: cada rasgo
   del catálogo, y cada personaje con las ocho expresiones.
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP || !PP.ui || !PP.personajes) return;
  var UI = PP.ui;
  var EXPR = [['neutra', 'Neutra'], ['feliz', 'Feliz'], ['sorprendido', 'Sorpresa'], ['curioso', 'Curioso'], ['pensando', 'Pensando'], ['concentrado', 'Concentrado'], ['orgulloso', 'Orgulloso'], ['casi', 'Casi']];
  var css = document.createElement('style');
  css.textContent = '.el-raiz{display:flex;flex-direction:column;gap:8px;padding:10px}.el-escena{width:100%;max-width:calc((100vh - 300px) * 16 / 9);min-width:280px;margin:0 auto}' +
    '.el-fila{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}@media (orientation:portrait){.el-escena{max-width:none}}#el-hoja{display:block;width:100%;height:auto}';
  document.head.appendChild(css);
  function div(c) { var d = document.createElement('div'); d.className = c; return d; }
  function raiz() { return document.querySelector('#proto'); }
  var E = null, en = null, todos = [], caminan = false;

  function jugar() {
    var host = div('el-escena'), f1 = div('el-fila'), f2 = div('el-fila'), tab, ids = PP.personajes.lista();
    raiz().textContent = '';
    tab = UI.tablero({ contenido: [host, f1, f2] }); tab.classList.add('el-raiz');
    raiz().appendChild(tab);
    /* Una fila en ancho, de a dos en el teléfono: cada uno cabe en su sitio. */
    var v = window.innerWidth < 640, col = v ? 2 : ids.length, W = v ? 400 : 1120, alto = v ? 200 : 400, H = v ? Math.ceil(ids.length / 2) * alto + 10 : 420;
    E = PP.escena(host, { ancho: W, alto: H, nombre: 'Elenco de papel' });
    if (!E) return;
    en = PP.entrada(E);
    ids.forEach(function (id, i) {
      var t = PP.personajes.crear(id), n, abajo, ancho = W / col, fila = Math.floor(i / col), k;
      if (!t) return;
      k = Math.min(v ? 0.5 : 0.8, (ancho - 12) / t.reposo.w, (alto - 30) / t.reposo.h);
      n = t.nodo(E, { id: id, x: ancho * (i % col + 0.5) - t.reposo.cx * k, y: 0, escala: k, toque: true, nombre: id });
      if (!n) return;
      abajo = t.reposo.cy + t.reposo.h / 2;
      n.pon({ y: (v ? (fila + 1) * alto - 8 : H - 22) - abajo * k });
      todos.push({ t: t, n: n });
      if (t.ciclos.respira) t.ciclo('respira');
      if (t.ciclos.cola) t.ciclo('cola');
      if (t.cara) t.cara.vida(true);
      en.tocable(n, function () { t.pose(t.poses.saluda ? 'saluda' : 'rueda'); if (t.cara) t.cara.expresion('feliz'); });
    });
    E.el.addEventListener('pointermove', function (ev) { var q = E.aLienzo(ev.clientX, ev.clientY); todos.forEach(function (x) { if (x.t.cara) x.t.cara.mirarA(q.x, q.y, { ms: 90 }); }); });
    E.el.addEventListener('pointerleave', function () { todos.forEach(function (x) { if (x.t.cara) x.t.cara.mirar(null); }); });
    function boton(f, texto, fn) { var b = UI.boton({ texto: texto, chico: true, alPulsar: fn }); f.appendChild(b); return b; }
    EXPR.forEach(function (e) { boton(f1, e[1], function () { todos.forEach(function (x) { if (x.t.cara) x.t.cara.expresion(e[0]); }); }); });
    function pose(a, b) { return function () { caminan = false; todos.forEach(function (x) { x.t.pose(x.t.poses[a] ? a : b); }); }; }
    boton(f2, 'Saludar', pose('saluda', 'asiente')); boton(f2, 'Celebrar', pose('celebra', 'salta')); boton(f2, 'Pensar', pose('piensa', 'niega'));
    boton(f2, 'Señalar', pose('senalaDer', 'late')); boton(f2, 'Quieto', pose('quieto', 'quieto'));
    boton(f2, 'Caminar', function () { caminan = !caminan; todos.forEach(function (x) { if (!x.t.ciclos.camina) { x.t.pose('rueda'); return; } if (caminan) x.t.ciclo('camina'); else { x.t.parar('camina'); x.t.pose('quieto'); } }); });
    if (PP.calidad) PP.calidad.vigilar();
    window.__elenco = { E: E, todos: todos };
  }

  /* ---------- Hojas de revisión ---------- */
  function hoja() {
    var ids = Object.keys(PP.rasgos.lista), COLS = 8, C = 150, filas = Math.ceil(ids.length / COLS), W = COLS * C + 100, H, c, ctx, dpr = 2, y0;
    var PEI = Object.keys(PP.rasgos.peinados), TON = PP.rasgos.tonos, filasP = Math.ceil(PEI.length / COLS), yP;
    H = filas * C + PP.personajes.lista().length * 250 + filasP * 250 + 2 * 250 + 40;
    raiz().innerHTML = '<canvas id="el-hoja" role="img" aria-label="Review sheet"></canvas>';
    c = document.querySelector('#el-hoja'); ctx = c.getContext ? c.getContext('2d') : null;
    if (!ctx) return;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(PP.tablero(W, H).lienzo, 0, 0, W, H);
    function rotulo(t, x, y) { ctx.font = '800 13px Nunito, sans-serif'; var w = ctx.measureText(t).width + 12; ctx.fillStyle = '#FFF6DC'; ctx.fillRect(x - w / 2, y - 10, w, 20); ctx.fillStyle = '#1E1426'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 1); }
    ids.forEach(function (id, i) {
      var d = PP.rasgos.lista[id], pz = PP.rasgos.hacer({ id: id }), m = PP.medida(pz), k = d.cabeza ? 0.5 : Math.min(1.6, 96 / Math.max(m.w, m.h)), x = (i % COLS) * C + C / 2 + 50, y = Math.floor(i / COLS) * C + 64;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
      /* Pelos y gorros, sobre una cabeza, para ver cómo quedan. */
      if (d.cabeza) { ctx.translate(0, 14); if (d.z < 10) PP.dibujar(ctx, pz, 0, 0); PP.dibujar(ctx, PP.rasgos.hacer({ id: 'cabezaOvalo' }), 0, 0); if (d.z >= 10) PP.dibujar(ctx, pz, 0, 0); } else PP.dibujar(ctx, pz, -m.cx, -m.cy);
      ctx.restore();
      rotulo((i + 1) + ' ' + id, x, y + 70);
    });
    y0 = filas * C + 10;
    var caja = document.createElement('div'); caja.style.cssText = 'position:absolute;left:-9999px;width:150px';
    document.body.appendChild(caja);
    PP.personajes.lista().forEach(function (id, f) {
      EXPR.forEach(function (e, i) {
        var t = PP.personajes.crear(id), E2 = PP.escena(caja, { ancho: 150, alto: 230, nombre: 'x' }), alto = t.reposo.h, k = Math.min(205 / alto, 140 / t.reposo.w), n;
        n = t.nodo(E2, { x: 75 - t.reposo.cx * k, y: 115 - t.reposo.cy * k, escala: k });
        t.cara.expresion(e[0], { ms: 0 });
        ctx.save(); ctx.translate(i * C + 50 + n.x, y0 + f * 250 + n.y); ctx.scale(k, k); n.dibujar(ctx, n); ctx.restore();
        rotulo(id + ' ' + e[0], i * C + C / 2 + 50, y0 + f * 250 + 234);
        t.destruir(); E2.destruir();
      });
    });
    /* Cada peinado, en tonos de piel distintos; y los doce tonos con la misma cara (abierta, cerrada y con la boca en o). */
    function cabezaSola(json, expr, x, y, nombre) {
      var t = PP.personaje(json), E2 = PP.escena(caja, { ancho: 150, alto: 230, nombre: 'x' }), k = 0.5, n;
      n = t.nodo(E2, { x: 0, y: 0, escala: k }); t.cara.expresion(expr, { ms: 0 });
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); n.dibujar(ctx, n); ctx.restore();
      rotulo(nombre, x, y + 116); t.destruir(); E2.destruir();
    }
    var PELOS = ['#2e211b', '#6a4630', '#b5582a', '#e0b050', '#8a8f98', '#1e1a24'];
    yP = y0 + PP.personajes.lista().length * 250 + 10;
    PEI.forEach(function (q, i) { cabezaSola({ version: 1, id: 'muestra', esqueleto: 'persona', piel: TON[(i * 5) % 12], colorPelo: PELOS[i % 6], peinado: q }, 'feliz', (i % COLS) * C + C / 2 + 50, yP + Math.floor(i / COLS) * 250 + 124, q); });
    yP += filasP * 250;
    TON.forEach(function (q, i) { ['neutra', 'orgulloso', 'sorprendido'].forEach(function (e, f) {
      if (f === 0 || true) { ctx.save(); ctx.beginPath(); ctx.rect(0, yP + f * 165, W, 165); ctx.clip(); cabezaSola({ version: 1, id: 'muestra', esqueleto: 'persona', piel: q, colorPelo: '#2e211b', peinado: 'corto' }, e, i * 105 + 70, yP + f * 165 + 124, ''); ctx.restore(); }
      rotulo(String(i + 1), i * 105 + 70, yP + f * 165 + 150);
    }); });
    window.__hoja = { rasgos: ids.length, peinados: PEI.length };
  }

  var b = UI.boton({ texto: 'VER ELENCO', primario: true, alPulsar: function () { P.sonido('paso'); if (window.location.hash === '#hoja') hoja(); else jugar(); } });
  b.id = 'play';
  raiz().appendChild(UI.tablero({ contenido: UI.panel({ titulo: 'Elenco de papel', contenido: b }) }));
})();
