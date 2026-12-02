// titulo: Character face sheet
// usa: papel
/* ============================================================
   LÁMINA DE DISEÑO DE CARAS (solo _local/, no se publica)
   Etapa 1 del editor de personajes: tres estilos de cara y ocho
   expresiones, quietas y numeradas, sobre la cabeza del muñeco y sobre
   una pelota; y las propuestas para la pose «piensa» y para las manos.
   Sirve para que Rafael elija y como hoja de la revisión de contenido
   infantil. La cara se dibuja con números (EXPRESIONES) y no con una
   imagen por expresión: es la misma idea que llevará assets/papel/cara.js.
     python tools/build.py --boceto maths-personajes/lamina
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  var W = 1400, IZQ = 130, COL = 157, TINTA = '#1E1426', CREMA = '#FFF6DC';
  var DOS_PI = Math.PI * 2;

  /* ---------- Las ocho expresiones, en números ----------
     cejaY   cuánto sube (negativo) cada ceja, en px          cejaA  giro: positivo baja la punta de afuera
     arriba  párpado de arriba (0 abierto, 1 cerrado)         abajo  párpado de abajo (el que sube al sonreír)
     mira    hacia dónde va la pupila (-1 a 1)                pupila tamaño   ojo tamaño del ojo
     Donde hay dos números, son [izquierdo, derecho] de la pantalla. */
  var EXPRESIONES = [
    { id: 'neutra', cejaY: [0, 0], cejaA: [0.08, 0.08], arriba: 0.08, abajo: 0, mira: [0, 0], pupila: 1, ojo: 1, boca: 'calma' },
    { id: 'feliz', cejaY: [-6, -6], cejaA: [0.16, 0.16], arriba: 0, abajo: 0.3, mira: [0, -0.1], pupila: 1.08, ojo: 1, boca: 'risa' },
    { id: 'sorprendido', cejaY: [-13, -13], cejaA: [0.2, 0.2], arriba: 0, abajo: 0, mira: [0, 0], pupila: 0.86, ojo: 1.12, boca: 'o' },
    { id: 'curioso', cejaY: [1, -12], cejaA: [0.02, 0.2], arriba: 0.04, abajo: 0, mira: [0.65, -0.15], pupila: 1.1, ojo: 1, boca: 'lado' },
    { id: 'pensando', cejaY: [-10, -1], cejaA: [0.2, 0.04], arriba: 0, abajo: 0, mira: [0.6, -0.75], pupila: 1, ojo: 1, boca: 'chica' },
    { id: 'concentrado', cejaY: [6, 6], cejaA: [-0.12, -0.12], arriba: 0.14, abajo: 0.1, mira: [0, 0.45], pupila: 1, ojo: 1, boca: 'recta' },
    { id: 'orgulloso', cejaY: [-8, -8], cejaA: [0.14, 0.14], cierre: true, arriba: 0, abajo: 0, mira: [0, 0], pupila: 1, ojo: 1, boca: 'ancha' },
    { id: 'casi', cejaY: [-6, -6], cejaA: [0.3, 0.3], arriba: 0.02, abajo: 0.1, mira: [0, 0], pupila: 1.1, ojo: 1, boca: 'animo' }
  ];
  /* ---------- Los tres estilos ---------- */
  var ESTILOS = [
    { id: 'A', nombre: 'Botón oscuro', rx: 13, ry: 17, sep: 33, blanco: null, pupila: 0, ceja: [28, 8], tinta: '#2B2230', viaje: [5, 4] },
    { id: 'B', nombre: 'Recorte redondo', rx: 19, ry: 20, sep: 34, blanco: '#FFFDF6', pupila: 10.5, ceja: [32, 8.5], tinta: '#2B2230', viaje: [7, 7] },
    { id: 'C', nombre: 'Medialuna', rx: 21, ry: 17, sep: 34, blanco: '#FFFDF6', pupila: 11.5, iris: '#6B4A2E', ceja: [36, 11], tinta: '#2B2230', viaje: [8, 5], parpadoFijo: 0.06 }
  ];

  /* ---------- Formas ---------- */
  function elipse(rx, ry, n) { var p = []; n = n || 32; for (var k = 0; k < n; k++) { var a = k * DOS_PI / n; p.push([rx * Math.cos(a), ry * Math.sin(a)]); } return p; }
  /* Tira de puntas redondas a lo largo de una curva y(x), con grosor que puede cambiar. */
  function tira(x0, x1, y, grosor) {
    var arriba = [], abajo = [], n = 18, k, t, x, g;
    for (k = 0; k <= n; k++) {
      t = k / n; x = x0 + (x1 - x0) * t;
      g = grosor * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 5))) / 2;
      arriba.push([x, y(2 * t - 1) - g]); abajo.unshift([x, y(2 * t - 1) + g]);
    }
    return arriba.concat(abajo);
  }
  function corte(clave, forma, color, encima, altura) {
    return PP.pieza({ clave: 'lamina:' + clave, forma: forma, recto: true, color: color, altura: altura || 1, grosor: 1, semilla: 5, encima: encima });
  }
  function bocaDe(tipo) {
    var R = '#B8453A', n = 'boca:' + tipo;
    if (tipo === 'risa') return corte(n, (function () {
      var p = [], k, t;
      for (k = 0; k <= 16; k++) { t = k / 16 * 2 - 1; p.push([26 * t, -7 + 3 * (1 - t * t)]); }
      for (k = 16; k >= 0; k--) { t = k / 16 * 2 - 1; p.push([26 * t, -7 + 23 * Math.sqrt(Math.max(0, 1 - t * t))]); }
      return p;
    })(), '#7E2B2B', function (g) {
      g.fillStyle = '#FFFDF6'; g.fillRect(-19, -8, 38, 7);
      g.fillStyle = '#E0796B'; g.beginPath(); g.ellipse(0, 17, 14, 8, 0, 0, DOS_PI); g.fill();
    });
    if (tipo === 'o') return corte(n, elipse(9, 11), '#7E2B2B', function (g) { g.fillStyle = '#E0796B'; g.beginPath(); g.ellipse(0, 9, 7, 5, 0, 0, DOS_PI); g.fill(); });
    if (tipo === 'lado') return corte(n, tira(-14, 20, function (t) { return 3 - 6 * Math.pow((t + 1) / 2, 2); }, 8), R);
    if (tipo === 'chica') return corte(n, tira(-4, 18, function (t) { return 1.5 * t; }, 8), R);
    if (tipo === 'recta') return corte(n, tira(-15, 15, function (t) { return 1 - 2 * t * t; }, 8), R);
    if (tipo === 'ancha') return corte(n, tira(-28, 28, function (t) { return 7 - 13 * t * t; }, 9), R);
    if (tipo === 'animo') return corte(n, tira(-20, 20, function (t) { return 3 - 7 * t * t + 1.5 * t; }, 8), R);
    return corte(n, tira(-20, 20, function (t) { return 3 - 7 * t * t; }, 8), R);
  }

  /* ---------- Un ojo: forma, pupila recortada dentro y párpados ---------- */
  function ojo(ctx, es, ex, x, y, piel) {
    var rx = es.rx * ex.ojo, ry = es.ry * ex.ojo, px = ex.mira[0] * es.viaje[0], py = ex.mira[1] * es.viaje[1];
    var arriba = Math.min(1, ex.arriba + (es.parpadoFijo && ex.arriba < 0.3 ? (ex.id === 'sorprendido' ? 0 : es.parpadoFijo) : 0)), yA, yB, r;
    ctx.save(); ctx.translate(x, y); ctx.scale(ex.ojo, ex.ojo);
    /* Cerrado y contento: solo un arco. */
    if (ex.cierre) {
      PP.dibujar(ctx, corte('cierre:' + es.id, tira(-es.rx - 2, es.rx + 2, function (t) { return 9 * t * t - 5; }, 6.5), es.tinta), 0, 0);
      ctx.restore(); return;
    }
    yA = -es.ry + 2 * es.ry * arriba; yB = es.ry - 2 * es.ry * ex.abajo;
    function arco(y, sube) { ctx.moveTo(-es.rx - 1, y + sube); ctx.quadraticCurveTo(0, y - sube, es.rx + 1, y + sube); }
    /* Lo que queda entre los dos párpados (el ojo se corta, no se tapa: así no quedan bordes por fuera). */
    if (arriba > 0.05 || ex.abajo > 0.05) {
      ctx.beginPath();
      ctx.moveTo(-60, arriba > 0.05 ? yA + 2 : -60); ctx.lineTo(-es.rx - 1, arriba > 0.05 ? yA + 2 : -60);
      if (arriba > 0.05) ctx.quadraticCurveTo(0, yA - 2, es.rx + 1, yA + 2);
      ctx.lineTo(60, arriba > 0.05 ? yA + 2 : -60); ctx.lineTo(60, ex.abajo > 0.05 ? yB + 5 : 60); ctx.lineTo(es.rx + 1, ex.abajo > 0.05 ? yB + 5 : 60);
      if (ex.abajo > 0.05) ctx.quadraticCurveTo(0, yB - 6, -es.rx - 1, yB + 5);
      ctx.lineTo(-60, ex.abajo > 0.05 ? yB + 5 : 60); ctx.closePath(); ctx.clip();
    }
    ctx.save();
    /* El ojo de botón se mueve entero dentro de un margen chico; los otros llevan la pupila por dentro. */
    if (!es.blanco) ctx.translate(px, py);
    PP.dibujar(ctx, corte('ojo:' + es.id, elipse(es.rx, es.ry), es.blanco || es.tinta), 0, 0);
    ctx.beginPath(); ctx.ellipse(0, 0, es.rx, es.ry, 0, 0, DOS_PI); ctx.clip();
    if (es.blanco) {
      r = es.pupila * ex.pupila;
      ctx.fillStyle = es.iris || es.tinta; ctx.beginPath(); ctx.arc(px, py, r, 0, DOS_PI); ctx.fill();
      if (es.iris) { ctx.fillStyle = es.tinta; ctx.beginPath(); ctx.arc(px, py, r * 0.62, 0, DOS_PI); ctx.fill(); }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px - r * 0.34, py - r * 0.38, r * 0.3, 0, DOS_PI); ctx.fill();
    } else {
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-4, -6, 4, 0, DOS_PI); ctx.fill();
    }
    /* El borde del párpado de arriba, una línea de tinta; el de abajo no lleva línea. */
    if (es.blanco && arriba > 0.05) { ctx.lineWidth = 4; ctx.strokeStyle = es.tinta; ctx.beginPath(); arco(yA, 2); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
  }
  /* La cara entera, con los ojos en (0, 0). o = { piel, pelo, nariz } */
  function cara(ctx, es, ex, o) {
    var i, lado, p;
    ojo(ctx, es, ex, -es.sep, 0, o.piel); ojo(ctx, es, ex, es.sep, 0, o.piel);
    p = corte('ceja:' + es.id + o.pelo, tira(-es.ceja[0] / 2, es.ceja[0] / 2, function (t) { return 3 * t * t - 1.5; }, es.ceja[1]), o.pelo);
    for (i = 0; i < 2; i++) {
      lado = i ? 1 : -1;
      ctx.save(); ctx.translate(lado * es.sep, -es.ry - 13 + ex.cejaY[i]); ctx.rotate(lado * ex.cejaA[i]);
      PP.dibujar(ctx, p, 0, 0); ctx.restore();
    }
    if (o.nariz) pon(ctx, C.parteCuerpo({ valor: 'nariz' }), 0, 33);
    ctx.save(); ctx.translate(0, o.bocaY || 64); ctx.scale(1.25, 1.25); PP.dibujar(ctx, bocaDe(ex.boca), 0, 0); ctx.restore();
  }
  function pon(ctx, pz, x, y) { if (pz.dibujar) pz.dibujar(ctx, x, y); else PP.dibujar(ctx, pz, x, y); }

  function cabeza(ctx, es, ex) {
    pon(ctx, C.parteCuerpo({ valor: 'cabeza' }), 0, 0);
    pon(ctx, C.parteCuerpo({ valor: 'oreja', lado: 'izq' }), -106, -4); pon(ctx, C.parteCuerpo({ valor: 'oreja', lado: 'der' }), 102, -4);
    ctx.save(); ctx.translate(0, -8); cara(ctx, es, ex, { piel: '#E8CFA6', pelo: '#5A3A26', nariz: true }); ctx.restore();
  }
  function pelota(ctx, es, ex) {
    PP.dibujar(ctx, corte('pelota', PP.formas.circulo(86), '#E58A3C', function (g) {
      g.fillStyle = '#F6C95B'; g.beginPath(); g.ellipse(0, -96, 92, 38, 0, 0, DOS_PI); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(-36, -46, 24, 12, -0.6, 0, DOS_PI); g.fill();
    }, 3), 0, 0);
    ctx.save(); ctx.translate(0, -8); cara(ctx, es, ex, { piel: '#E58A3C', pelo: '#6B3413', bocaY: 46 }); ctx.restore();
  }

  /* ---------- Cuerpo quieto: cada hueso en su pivote (los números de titere.js), con ángulos dados ---------- */
  function cuerpo(ctx, es, ex, pose, o) {
    var subeMano = o.mano || 0, brazo = function (lado) {
      var s = lado === 'izq' ? -1 : 1, a = (lado === 'izq' ? pose.brazoIzq : pose.brazoDer) || 0, m = (lado === 'izq' ? pose.manoIzq : pose.manoDer) || 0;
      ctx.save(); ctx.translate(s * 72, 6); ctx.rotate(a);
      pon(ctx, C.parteCuerpo({ valor: 'brazo', lado: lado }), 0, 30);
      ctx.translate(s * 4, 80 - subeMano); ctx.rotate(m);
      pon(ctx, C.parteCuerpo({ valor: 'mano', lado: lado }), 0, 18);
      if (o.broche) PP.dibujar(ctx, corte('broche', elipse(6.5, 6.5, 20), '#C99A3A', function (g) { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-2, -2, 2, 0, DOS_PI); g.fill(); }), 0, 4);
      ctx.restore();
    };
    ['izq', 'der'].forEach(function (l) { var s = l === 'izq' ? -1 : 1; pon(ctx, C.parteCuerpo({ valor: 'pierna', lado: l }), s * 24, 118); });
    ['izq', 'der'].forEach(function (l) { var s = l === 'izq' ? -1 : 1; pon(ctx, C.parteCuerpo({ valor: 'pie', lado: l }), s * 32, 178); });
    pon(ctx, C.parteCuerpo({ valor: 'torso' }), 0, 36);
    if (!pose.delante) brazo('izq');
    brazo('der');
    ctx.save(); ctx.translate(2, -12); ctx.rotate(pose.cabeza || 0); ctx.translate(0, -102); cabeza(ctx, es, ex); ctx.restore();
    if (pose.delante) brazo('izq');
  }

  /* ---------- La hoja ---------- */
  var n = 0;
  function rotulo(ctx, t, x, y) {
    ctx.save(); ctx.font = '800 14px Nunito, system-ui, sans-serif';
    var w = (ctx.measureText ? ctx.measureText(t).width : 100) + 14;
    ctx.fillStyle = CREMA; ctx.fillRect(x - w / 2, y - 11, w, 22);
    ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 1); ctx.restore();
  }
  function banda(ctx, t, y) {
    ctx.save(); ctx.fillStyle = 'rgba(30,20,38,.86)'; ctx.fillRect(0, y, W, 38);
    ctx.fillStyle = CREMA; ctx.font = '900 20px Nunito, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(t, 18, y + 20); ctx.restore();
  }
  function en(ctx, x, y, e, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(e, e); fn(); ctx.restore(); }

  function dibujarHoja() {
    var H = 3 * 372 + 10 + 470 + 10, dpr = Math.max(1.5, PP.dpr()), c, ctx, y = 0;
    P.$('#proto').innerHTML = '<canvas id="lam-lienzo" role="img" aria-label="Character face sheet"></canvas>';
    c = P.$('#lam-lienzo'); ctx = c.getContext ? c.getContext('2d') : null;
    if (!ctx || !C) return;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(PP.tablero(W, H).lienzo, 0, 0, W, H);
    n = 0;
    ESTILOS.forEach(function (es) {
      banda(ctx, 'Estilo ' + es.id + ' · ' + es.nombre, y);
      rotulo(ctx, 'muñeco', 62, y + 142); rotulo(ctx, 'pelota', 62, y + 290);
      EXPRESIONES.forEach(function (ex, i) {
        var x = IZQ + COL * i + COL / 2 - 8;
        en(ctx, x, y + 124, 0.62, function () { cabeza(ctx, es, ex); });
        rotulo(ctx, (++n) + '  ' + ex.id, x, y + 212);
      });
      EXPRESIONES.forEach(function (ex, i) {
        var x = IZQ + COL * i + COL / 2 - 8;
        en(ctx, x, y + 286, 0.62, function () { pelota(ctx, es, ex); });
        rotulo(ctx, (++n) + '  ' + ex.id, x, y + 354);
      });
      y += 372;
    });
    y += 10;
    banda(ctx, 'Pose «piensa» y manos (con la cara B)', y);
    var B = ESTILOS[1], pen = EXPRESIONES[4], fel = EXPRESIONES[1];
    [
      ['piensa hoy', pen, { cabeza: -0.1, brazoIzq: 3.17, manoIzq: 0.12, delante: true }, {}],
      ['piensa: a la barbilla', pen, { cabeza: 0.07, brazoIzq: -1.8, manoIzq: -0.2, delante: true }, { mano: 12 }],
      ['manos hoy', fel, { brazoDer: -2.3, manoDer: -0.15, cabeza: 0.05 }, {}],
      ['manos más cerca', fel, { brazoDer: -2.3, manoDer: -0.15, cabeza: 0.05 }, { mano: 12 }],
      ['más cerca y con broche', fel, { brazoDer: -2.3, manoDer: -0.15, cabeza: 0.05 }, { mano: 12, broche: true }]
    ].forEach(function (q, i) {
      var x = 150 + i * 275;
      en(ctx, x, y + 258, 0.84, function () { cuerpo(ctx, B, q[1], q[2], q[3]); });
      rotulo(ctx, (++n) + '  ' + q[0], x, y + 448);
    });
    window.LAMINA_CARAS = { dibujos: n };
  }
  function mostrar() {
    var listo = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    listo.then(dibujarHoja, dibujarHoja);
  }

  var css = document.createElement('style');
  css.textContent = '#lam-lienzo{display:block;width:100%;height:auto;border:3px solid #1E1426;border-radius:12px}.k-pagina{max-width:1420px}';
  document.head.appendChild(css);
  P.$('#proto').innerHTML = '<section class="k-panel"><p class="k-rotulo">Design sheet</p><h2>Character faces</h2>' +
    '<div class="k-botones"><button type="button" class="k-boton k-boton--primario" id="play">SEE FACES</button></div></section>';
  P.$('#play').addEventListener('click', function () { P.sonido('paso'); mostrar(); });
})();
