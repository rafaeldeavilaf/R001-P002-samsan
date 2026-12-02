/* ============================================================
   CASCARON DE PAPEL (24 nov 2026, de Paper Pal; comun a los bocetos de papel)
   La plantilla comun de repaso (repaso.js) viene vestida con el mundo de pixel art de la Caverna: marco de roca con antorchas,
   gema y estrella de pixeles, pantalla inicial con el explorador. Rafael lo rechazo al jugar Paper Pal: «el fondo es pixel art
   y lo demas tiene arte de PC». Aqui todo eso se cambia por papel y carton: basta reemplazar P.texturaRoca, P.gemaSVG,
   P.estrellaSVG, P.inicio y P.final, que repaso.js llama en cada pantalla. No se toca el motor ni repaso.js.
   Uso: `// usa: cascaron` en la cabecera del boceto (tambien necesita `// usa: repaso` y `// usa: papel`; `// usa: destinos` los trae todos).
   La pantalla inicial dibuja su ilustracion con P.inicioArte(host), que cada boceto define antes de P.repaso.
   Un boceto con el motor de papel (`// usa: motor-papel` mas `// usa: cascaron`) tiene ademas P.gemaPapel(E, x, y, alTerminar, o):
   la gema de acierto dentro de la escena, con PP.anim y PP.particulas, en vez de P.gemaCentro (pixel art y setTimeout).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP) return;
  var $ = P.$;

  var ICONOS = {};
  /* Un icono de papel de px de ancho (la forma son puntos centrados en 0,0); se dibuja al doble y se reduce, para que el bisel no pese. */
  function iconoPapel(id, forma, color, px, encima) {
    var xs = forma.map(function (q) { return q[0]; }), ys = forma.map(function (q) { return q[1]; });
    var ancho = Math.max.apply(null, xs) - Math.min.apply(null, xs), alto = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var k2 = px < 60 ? 2 : 1, s = px * k2 / ancho, f = 1 / k2, clave = id + px, c = ICONOS[clave];
    if (!c) {
      var p = PP.pieza({ forma: forma.map(function (q) { return [q[0] * s, q[1] * s]; }), recto: true, color: color, altura: 1, grosor: 2, semilla: 77, clave: 'pp-ico-' + clave,
        encima: function (g) { g.save(); g.scale(s, s); encima(g); g.restore(); } });
      if (!p) return '';
      c = ICONOS[clave] = { p: p, url: p.lienzo.toDataURL() };
    }
    var h = alto * px / ancho, q = c.p;
    return '<span class="pp-icono" aria-hidden="true" style="width:' + px + 'px;height:' + Math.round(h) + 'px"><img alt="" src="' + c.url + '" style="left:' +
      (px / 2 - q.ox * f).toFixed(1) + 'px;top:' + (h / 2 - q.oy * f).toFixed(1) + 'px;width:' + (q.ancho * f).toFixed(1) + 'px;height:' + (q.alto * f).toFixed(1) + 'px"></span>';
  }
  var gemaVieja = P.gemaSVG, estrellaVieja = P.estrellaSVG;
  P.gemaSVG = function (px) {
    return iconoPapel('gema', [[-14, -5], [-8, -13], [8, -13], [14, -5], [0, 13]], '#46B9D6', px, function (g) {
      g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.moveTo(-8, -13); g.lineTo(8, -13); g.lineTo(5, -5); g.lineTo(-5, -5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,70,100,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, -5); g.moveTo(-5, -5); g.lineTo(0, 13); g.moveTo(5, -5); g.lineTo(0, 13); g.stroke();
    }) || (gemaVieja ? gemaVieja(px) : '');
  };
  P.estrellaSVG = function (px) {
    return iconoPapel('estrella', PP.formas.estrella(15, 5), '#F2C14E', px, function (g) {
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-3, -3, 3.6, 0, Math.PI * 2); g.fill();
    }) || (estrellaVieja ? estrellaVieja(px) : '');
  };
  /* El marco de las pantallas: un tablero de carton kraft (con fibra y vineta), en vez de la pizarra de la Caverna. */
  var TABLERO = null;
  P.texturaRoca = function () {
    if (TABLERO !== null) return TABLERO;
    TABLERO = '';
    try { var t = PP.tablero(320, 240, { color: '#C9A570', dpr: 1 }); if (t) TABLERO = t.lienzo.toDataURL('image/jpeg', 0.78); } catch (e) { TABLERO = ''; }
    return TABLERO;
  };
  /* Pantalla inicial: la ilustracion del boceto (P.inicioArte), el titulo y PLAY, sobre el tablero. */
  P.inicio = function (o) {
    $('#proto').innerHTML = P.marcoMundo(
      '<section class="k-panel pp-inicio">' +
        '<span class="rp-gemas pp-inicio__gemas" aria-label="Gems">' + P.gemaSVG(22) + '<b id="gems">0</b></span>' +
        '<div class="pp-inicio__muneco" id="pp-inicio-m" aria-hidden="true"></div>' +
        '<div class="pp-inicio__texto"><p class="k-rotulo">' + o.rotulo + '</p><h2>' + o.titulo + '</h2><p>' + o.texto + '</p>' +
        '<div class="k-botones"><button type="button" class="k-boton k-boton--primario" id="play">PLAY</button></div></div>' +
      '</section>');
    var m = $('#pp-inicio-m'); if (m && P.inicioArte) P.inicioArte(m);
    $('#play').addEventListener('click', function () { P.sonido('paso'); o.alJugar(); });
  };
  P.final = function (o) {
    var g = '';
    for (var k = 0; k < o.gemas; k++) g += P.gemaSVG(40);
    $('#proto').innerHTML = P.marcoMundo('<section class="k-panel proto-final"><p class="k-rotulo">' + o.rotulo + '</p><h2>' + o.titulo + '</h2>' +
      '<div class="proto-final__gemas">' + g + '</div><p>' + o.texto + '</p>' +
      '<div class="k-botones"><button type="button" class="k-boton k-boton--primario" id="otra">PLAY AGAIN</button></div></section>');
    $('#otra').addEventListener('click', o.otra);
  };

  /* Un lienzo de w × h px con margen de 44 px para las sombras del papel (con menos se cortaban en seco: un recuadro visible).
     Va absoluto dentro de un contenedor con position:relative y no recibe toques. */
  var DPR = PP.dpr();
  P.lienzo = function (w, h, dibujar) {
    var pad = 44, c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil((w + 2 * pad) * DPR)); c.height = Math.max(1, Math.ceil((h + 2 * pad) * DPR));
    c.style.cssText = 'position:absolute;left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + (w + 2 * pad) + 'px;height:' + (h + 2 * pad) + 'px;pointer-events:none';
    var g = c.getContext && c.getContext('2d');
    if (g) { g.setTransform(DPR, 0, 0, DPR, pad * DPR, pad * DPR); dibujar(g); }
    return c;
  };
  /* Medida natural de una pieza o grupo de la biblioteca: la caja que ocupa su dibujo (sin las sombras de afuera). */
  P.medida = function (pz) {
    if (pz.tam) return pz.tam;
    var cajas = (pz.partes ? pz.partes.map(function (q) { return { p: q[0], dx: q[1], dy: q[2] }; }) : [{ p: pz, dx: 0, dy: 0 }]).filter(function (c) { return c.p && c.p.ancho; });
    if (!cajas.length) return { w: 1, h: 1, cx: 0, cy: 0 };   /* sin Canvas (jsdom, navegador viejo) no hay piezas: nada que medir */
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    cajas.forEach(function (c) {
      var m = 8 + (c.p.altura || 2) * 9 + 2;   /* el margen de sombra que PP.pieza guarda a cada lado (8 + 9 por nivel de altura + canto) */
      x0 = Math.min(x0, c.dx - c.p.ox + m); y0 = Math.min(y0, c.dy - c.p.oy + m);
      x1 = Math.max(x1, c.dx - c.p.ox + c.p.ancho - m); y1 = Math.max(y1, c.dy - c.p.oy + c.p.alto - m);
    });
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  /* Una pieza de la biblioteca ajustada a una caja de w × h. */
  P.pintarPieza = function (pz, w, h) {
    var t = P.medida(pz);
    return P.lienzo(w, h, function (g) {
      var sc = Math.min(w / t.w, h / t.h);
      g.translate(w / 2, h / 2); g.scale(sc, sc); g.translate(-(t.cx || 0), -(t.cy || 0)); pz.dibujar(g, 0, 0);
    });
  };

  /* Gema de acierto para los bocetos con el motor de papel (`// usa: motor-papel`), en vez de P.gemaCentro (pixel art y setTimeout):
       P.gemaPapel(E, x, y, alTerminar, o) -> { nodo, anim }
     La gema del catalogo (C.gema) aparece en la escena con PP.anim.pop, suelta un brillo de PP.particulas y, tras una pausa
     para mirarla, llama a alTerminar(nodo). Todo va en un PP.anim.sec (de nadie): con movimiento reducido el pop salta al
     final, el brillo sale quieto y la pausa dura lo mismo. Sin escena o sin PP.anim llama a alTerminar(null) en el acto.
     o = { escala (1.6), z (5), capa, color, pausa (1300 ms), particulas (las del juego; sin ellas se crean unas y se
           destruyen al terminar), alAparecer(nodo) (cuando acaba el pop: subir el contador), sonido (false: sin P.sonido) }
     La gema queda en la escena: el juego la quita con E.quitar(nodo) o al destruir la escena. */
  P.gemaPapel = function (E, x, y, alTerminar, o) {
    o = o || {};
    var A = PP.anim, C = PP.catalogo, gema = null, pa = o.particulas || null, propias = false, h, op;
    function avisar(fn, arg) { if (typeof fn === 'function') fn(arg); }
    if (!E || E.destruida || typeof E.nodo !== 'function' || !A || !C) { avisar(alTerminar, null); return { nodo: null, anim: null }; }
    op = { pieza: C.gema(o.color ? { color: o.color } : undefined), x: x, y: y, escala: o.escala || 1.6, alfa: 0, z: o.z === undefined ? 5 : o.z };
    if (o.capa) op.capa = o.capa;
    gema = E.nodo(op);
    if (!gema) { avisar(alTerminar, null); return { nodo: null, anim: null }; }
    if (!pa && typeof PP.particulas === 'function') { pa = PP.particulas(E); propias = !!pa; }
    if (o.sonido !== false && typeof P.sonido === 'function') P.sonido('gema');
    h = A.sec([
      function () { return A.pop(gema); },
      function () { if (pa && gema.escena) pa.brillo(gema.x, gema.y); avisar(o.alAparecer, gema); },
      o.pausa === undefined ? 1300 : o.pausa,
      function () { if (propias) { pa.destruir(); propias = false; } avisar(alTerminar, gema); }
    ], { de: [] });
    /* Si la secuencia se corta (pararTodo, escena destruida), las particulas propias no quedan colgadas. */
    h.luego(function () { if (propias) { pa.destruir(); propias = false; } });
    return { nodo: gema, anim: h };
  };

  var css = document.createElement('style');
  css.textContent = [
    '.rp-pj{display:none}',
    '@media (max-height:560px){.rp-pie{position:static!important}}',
    '@media (max-height:900px){.k-pagina > header{display:none}.k-pagina{padding-top:8px}.rp-mundo{margin-top:0}}',
    /* ----- Cascaron de papel: tablero de carton, hoja crema pegada con cinta, sombras de papel en vez de contornos negros ----- */
    '.rp-mundo{background-size:cover!important;background-position:center;image-rendering:auto;border:0;border-radius:6px;padding:22px;box-shadow:0 1px 2px rgba(42,30,20,.45),0 12px 26px rgba(42,30,20,.28)}',
    '.rp-mundo::before,.rp-mundo::after{top:8px;width:78px;height:22px;border:0;border-radius:1px;background:rgba(237,224,180,.92);box-shadow:0 1px 2px rgba(42,30,20,.35);z-index:3}',
    '.rp-mundo::before{left:-18px;transform:rotate(-38deg)}.rp-mundo::after{right:-18px;transform:rotate(38deg)}',
    '.rp-mundo > .k-panel{border:0;border-radius:3px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 5px 12px rgba(42,30,20,.24)}',
    '.rp-mundo .k-boton{border:0;border-radius:8px;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 1px 1px rgba(42,30,20,.5),0 4px 8px rgba(42,30,20,.25)}',
    '.rp-mundo .k-boton:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 1px rgba(42,30,20,.5)}',
    '.rp-nivel{border:1px solid rgba(110,80,40,.3);border-radius:8px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22)}',
    '.rp-nivel:active{transform:translateY(2px);box-shadow:0 1px 1px rgba(42,30,20,.5)}',
    '.rp-nivel.is-sig{border:1px solid rgba(110,80,40,.3);box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22),0 0 0 4px #F2B53A}',
    '.rp-nivel__n{border:0;box-shadow:inset 0 -2px 0 rgba(0,0,0,.12),0 1px 2px rgba(42,30,20,.4)}',
    '.rp-nivel__e em{border:0;border-radius:6px;box-shadow:0 1px 2px rgba(42,30,20,.4)}',
    '.rp-gemas{border:0;box-shadow:0 1px 1px rgba(42,30,20,.5),0 3px 7px rgba(42,30,20,.2)}',
    '.rp-pie{border-top:2px dashed #B48853}',
    '.pp-icono{display:inline-block;position:relative;vertical-align:middle;flex:0 0 auto}.pp-icono img{position:absolute;max-width:none;pointer-events:none}',
    '.rp-gema-grande .pp-icono{margin:0 auto}',
    '.pp-pregunta{margin:0 0 2px;text-align:center;font-weight:800;font-size:1.1rem;line-height:1.2;color:#5C4A3B;text-wrap:balance}',
    '@media (max-width:480px){.pp-pregunta{font-size:.95rem}}',
    /* Pantalla inicial */
    '.pp-inicio{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:38px 18px 20px;text-align:center}',
    '.pp-inicio__gemas{position:absolute;top:10px;right:10px}',
    '.pp-inicio__muneco{position:relative;flex:0 0 auto;width:130px;height:210px;margin:6px auto}',
    '.pp-inicio__texto{max-width:380px}',
    '@media (min-width:700px){.pp-inicio{flex-direction:row;justify-content:center;gap:40px;padding:34px 48px 30px;text-align:left}}',
    '@media (max-height:520px){.pp-inicio__muneco{display:none}}'
  ].join('');
  document.head.appendChild(css);
})();
