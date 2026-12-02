/* ============================================================
   SAMSAN — CARAS DEL MOTOR DE PAPEL (assets/papel/cara.js)
   Una cara viva de papel: cejas, ojos con pupila, párpados y boca. Sirve
   sobre la cabeza de un muñeco o sobre un objeto (una pelota). No es un
   grupo de huesos: es UN hueso que se dibuja solo (dibuja, en titere.js),
   con estado propio; así el títere camina y cambia de expresión a la vez.
   Contrato en docs/motor-papel.md, sección 3.12.

     var t = PP.titeres.objeto({ pieza: function () { return ...; }, cara: { estilo: 'redondo' } });
     t.nodo(E, { x: 200, y: 200 });
     t.cara.expresion('feliz');                 // -> manejador de PP.anim
     t.cara.mirarA(300, 80);  t.cara.seguir(nodo);  t.cara.seguir(null);
     t.cara.parpadear();      t.cara.vida(true);

   DEFINICIÓN (todo opcional)
     estilo    'redondo' (por defecto), 'boton' o 'medialuna': los valores de partida de ojos y cejas
     ojo       { rx, ry, sep, blanco: '#rrggbb' | null, pupila, iris: '#rrggbb' | null, viaje: [x, y], caido }
     ceja      { ancho, grosor, color, y }     y: distancia sobre el borde del ojo
     boca      { y, escala, color }            y: desde la línea de los ojos
     nariz     { y, rx, ry, color } | false
     tinta     color de pupilas y bordes
     escala    tamaño de toda la cara (1)
     halo, haloOjo  '#rrggbb': un borde de este color detrás de las cejas, o de los ojos cerrados, para que se lean sobre una piel oscura
     labios    true: un borde del color de la boca detrás de las bocas abiertas (misma razón)
     caracter  { exagera: 1, ritmo: 1, parpadeo: 1, miradas: 0.5 }   ver abajo
     expresion la de partida ('neutra')        semilla  para que el parpadeo sea repetible
   El origen es el punto medio entre los ojos. PP.cara.estilos, PP.cara.expresiones y PP.cara.bocas son públicos.

   LO QUE DEVUELVE PP.cara
     c.expresion(nombre | { ...números, boca }, { ms, curva })   por defecto 220 ms. Una que no existe: manejador parado
     c.mirar(dx, dy, o)     hacia dónde mira, de -1 a 1, en los ejes de la cara. c.mirar(null): vuelve a la expresión
     c.mirarA(x, y, o)      a un punto de la escena. Cuenta el giro, el volteo y la escala del títere
     c.seguir(nodo | función que devuelve {x, y} | null)   lo sigue mientras haya cuadros; no mantiene despierto el reloj.
                            Necesita el nodo puesto, igual que vida y mirarA. Una mirada con mirar o mirarA lo corta
     c.parpadear()          un parpadeo (unos 10 cuadros)
     c.vida(true | false)   parpadeos y miradas cortas a ritmo irregular. Mantiene despierto el reloj, pero solo se
                            redibuja cuando algo se mueve. Con movimiento reducido no arranca
     c.unir(titere, hueso)  lo llama titere.js. c.estado() { expresion, vida, mirando }. c.dibujar(ctx, n, h). c.caja

   CARÁCTER: exagera agranda o suaviza lo que cada expresión se aparta de la neutra (0,4 tímido, 1,4 teatral);
   ritmo acelera los cambios; parpadeo cuántos por minuto (1 = cada 3 a 6 s); miradas cuánto se le van los ojos.

   CONTENIDO INFANTIL: ninguna expresión de enojo, llanto o susto; «casi» es el ánimo tras un error. Las
   expresiones se distinguen por forma, no por color. En cada cuadro no se crea memoria.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var DOS_PI = Math.PI * 2, tiene = Object.prototype.hasOwnProperty;
  var LEJOS = 130;                 /* a esta distancia (unidades de la cara) la pupila llega a su tope */
  var vivas = [], suscrito = false;

  function esNum(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }
  function reducido() { return !!PP.ajustes && PP.ajustes.movimiento === false; }
  function tope(v, a, b) { return v < a ? a : v > b ? b : v; }
  function muerto() { return PP.anim ? PP.anim.a(null) : { activa: false, completa: false, parar: function () { return this; }, luego: function (fn) { fn(false); return this; } }; }
  function juntar(a, b) { var r = {}, k; for (k in a) if (tiene.call(a, k)) r[k] = a[k]; if (b) for (k in b) if (tiene.call(b, k) && b[k] !== undefined) r[k] = b[k]; return r; }

  /* ---------- Datos: estilos, expresiones y bocas ---------- */
  var ESTILOS = {
    redondo: { ojo: { rx: 19, ry: 20, sep: 34, blanco: '#FFFDF6', pupila: 10.5, iris: null, viaje: [7, 7], caido: 0 }, ceja: { ancho: 32, grosor: 8.5, color: '#5A3A26', y: 13 } },
    boton: { ojo: { rx: 13, ry: 17, sep: 33, blanco: null, pupila: 0, iris: null, viaje: [5, 4], caido: 0 }, ceja: { ancho: 28, grosor: 8, color: '#5A3A26', y: 13 } },
    medialuna: { ojo: { rx: 21, ry: 17, sep: 34, blanco: '#FFFDF6', pupila: 11.5, iris: '#6B4A2E', viaje: [8, 5], caido: 0.06 }, ceja: { ancho: 34, grosor: 8.5, color: '#5A3A26', y: 13 } }
  };
  /* i = izquierda de la pantalla, d = derecha. cy sube (negativo) la ceja; ca la gira (positivo baja la punta de afuera);
     arriba y abajo son los párpados (0 abierto, 1 cerrado); cierre es el ojo cerrado y contento. */
  var NEUTRA = { cyi: 0, cyd: 0, cai: 0.08, cad: 0.08, arriba: 0, abajo: 0, cierre: 0, mx: 0, my: 0, pupila: 1, ojo: 1, boca: 'calma' };
  var EXPR = {
    neutra: {},
    feliz: { cyi: -6, cyd: -6, cai: 0.16, cad: 0.16, arriba: 0, abajo: 0.3, my: -0.1, pupila: 1.08, boca: 'risa' },
    sorprendido: { cyi: -13, cyd: -13, cai: 0.2, cad: 0.2, arriba: 0, pupila: 0.86, ojo: 1.12, boca: 'o' },
    curioso: { cyi: 1, cyd: -12, cai: 0.02, cad: 0.2, arriba: 0, mx: 0.65, my: -0.15, pupila: 1.1, boca: 'lado' },
    pensando: { cyi: -10, cyd: -1, cai: 0.2, cad: 0.04, arriba: 0, mx: 0.6, my: -0.75, boca: 'chica' },
    concentrado: { cyi: 3, cyd: 3, cai: -0.02, cad: -0.02, arriba: 0.14, abajo: 0.1, my: 0.45, boca: 'firme' },
    orgulloso: { cyi: -8, cyd: -8, cai: 0.14, cad: 0.14, arriba: 0, cierre: 1, boca: 'ancha' },
    casi: { cyi: -6, cyd: -6, cai: 0.3, cad: 0.3, arriba: 0, abajo: 0.1, pupila: 1.1, boca: 'animo' }
  };
  var NUM = ['cyi', 'cyd', 'cai', 'cad', 'arriba', 'abajo', 'cierre', 'mx', 'my', 'pupila', 'ojo'];

  function elipse(rx, ry, n) { var p = [], k, a; n = n || 32; for (k = 0; k < n; k++) { a = k * DOS_PI / n; p.push([rx * Math.cos(a), ry * Math.sin(a)]); } return p; }
  /* Tira de puntas redondas a lo largo de y(t), con t de -1 a 1. */
  function tira(x0, x1, y, grosor) {
    var arr = [], aba = [], n = 18, k, t, x, g;
    for (k = 0; k <= n; k++) {
      t = k / n; x = x0 + (x1 - x0) * t;
      g = grosor * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 5))) / 2;
      arr.push([x, y(2 * t - 1) - g]); aba.unshift([x, y(2 * t - 1) + g]);
    }
    return arr.concat(aba);
  }
  var OSCURO = '#7E2B2B', LENGUA = '#E0796B';
  var BOCAS = {
    calma: function () { return { forma: tira(-20, 20, function (t) { return 3 - 7 * t * t; }, 8) }; },
    animo: function () { return { forma: tira(-20, 20, function (t) { return 3 - 7 * t * t + 1.5 * t; }, 8) }; },
    ancha: function () { return { forma: tira(-28, 28, function (t) { return 7 - 13 * t * t; }, 9) }; },
    firme: function () { return { forma: tira(-16, 16, function (t) { return 2 - 4 * t * t; }, 8) }; },
    lado: function () { return { forma: tira(-14, 20, function (t) { return 3 - 6 * Math.pow((t + 1) / 2, 2); }, 8) }; },
    chica: function () { return { forma: tira(-4, 18, function (t) { return 1.5 * t; }, 8) }; },
    o: function () { return { forma: elipse(9, 11), color: OSCURO, encima: function (g) { g.fillStyle = LENGUA; g.beginPath(); g.ellipse(0, 9, 7, 5, 0, 0, DOS_PI); g.fill(); } }; },
    risa: function () {
      var p = [], k, t;
      for (k = 0; k <= 16; k++) { t = k / 16 * 2 - 1; p.push([26 * t, -7 + 3 * (1 - t * t)]); }
      for (k = 16; k >= 0; k--) { t = k / 16 * 2 - 1; p.push([26 * t, -7 + 23 * Math.sqrt(Math.max(0, 1 - t * t))]); }
      return { forma: p, color: OSCURO, encima: function (g) {
        g.fillStyle = '#FFFDF6'; g.fillRect(-19, -8, 38, 7);
        g.fillStyle = LENGUA; g.beginPath(); g.ellipse(0, 17, 14, 8, 0, 0, DOS_PI); g.fill();
      } };
    }
  };

  /* ---------- Un solo reloj para todas las caras con vida o que siguen algo ---------- */
  function tic(dt) {
    var i, sigue = false;
    for (i = vivas.length - 1; i >= 0; i--) if (vivas[i]._paso(dt)) sigue = true;
    for (i = vivas.length - 1; i >= 0; i--) if (!vivas[i]._quiere()) vivas.splice(i, 1);
    return sigue;
  }
  function despertar(c) {
    if (vivas.indexOf(c) < 0) vivas.push(c);
    if (!PP.reloj || typeof PP.reloj.alCuadro !== 'function') return;
    if (!suscrito) { suscrito = true; PP.reloj.alCuadro(tic, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : 20); } else PP.reloj.pedir();
  }

  /* ============================================================ */
  PP.cara = function (def) {
    def = def && typeof def === 'object' ? def : {};
    var base = tiene.call(ESTILOS, def.estilo) ? ESTILOS[def.estilo] : ESTILOS.redondo;
    var O = juntar(base.ojo, def.ojo), J = juntar(base.ceja, def.ceja);
    var B = juntar({ y: 64, escala: 1.25, color: '#B8453A' }, def.boca), N = def.nariz === false ? null : juntar({ y: 33, rx: 12, ry: 10, color: '#D29A6C' }, def.nariz);
    var G = juntar({ exagera: 1, ritmo: 1, parpadeo: 1, miradas: 0.5 }, def.caracter), tinta = def.tinta || '#2B2230', esc = esNum(def.escala) && def.escala > 0 ? def.escala : 1;
    var t = null, hueso = null, hObj = null, nombreExpr = 'neutra', viva = false, sigue = null, conMira = false;
    var pzs = null, dprPz = 0, fibraPz = null, sitio = { x: 0, y: 0, a: 1, b: 0, c: 0, d: 1 };
    var azar = (def.semilla | 0) || 11, faltaParpadeo = 0, faltaMirada = 0;
    var K = {}, S = { parpado: 0, gx: 0, gy: 0, ga: 0, sx: 0, sy: 0, bocaF: 1 }, bocaDe = 'calma', bocaA = 'calma', i;
    for (i = 0; i < NUM.length; i++) S[NUM[i]] = NEUTRA[NUM[i]];
    /* La escena es la del hueso: así PP.anim pide el redibujo y salta al final si el títere pierde su nodo. */
    Object.defineProperty(S, 'escena', { get: function () { return hObj ? hObj.escena : null; } });

    function dado() { azar = (azar * 16807) % 2147483647; return azar / 2147483647; }
    for (i = 0; i < 6; i++) dado();                      /* semillas vecinas empiezan con números parecidos: se separan */
    function pedir() { var E = S.escena; if (E && E.destruida !== true && typeof E.pedir === 'function') E.pedir(); }
    function enPie() { var E = S.escena; return !!E && E.destruida !== true && (!t || t.estado().nodo); }

    /* ---------- Piezas: se hacen una vez y se rehacen si cambia la resolución ---------- */
    function pieza(clave, forma, color, encima) {
      return PP.pieza({ clave: 'cara:' + clave, forma: forma, recto: true, color: color, altura: 1, grosor: 1, semilla: 5, encima: encima });
    }
    function piezas() {
      var k, q;
      if (pzs && dprPz === PP.dpr() && fibraPz === PP.ajustes.fibra) return pzs;
      dprPz = PP.dpr(); fibraPz = PP.ajustes.fibra;
      pzs = { bocas: {} };
      pzs.ojo = pieza('ojo:' + [O.rx, O.ry, O.blanco || tinta], elipse(O.rx, O.ry), O.blanco || tinta);
      pzs.ceja = pieza('ceja:' + [J.ancho, J.grosor, J.color], tira(-J.ancho / 2, J.ancho / 2, function (x) { return 3 * x * x - 1.5; }, J.grosor), J.color);
      pzs.contento = pieza('contento:' + [O.rx, tinta], tira(-O.rx - 2, O.rx + 2, function (x) { return 9 * x * x - 5; }, 6.5), tinta);
      pzs.cerrado = pieza('cerrado:' + [O.rx, tinta], tira(-O.rx - 1, O.rx + 1, function (x) { return 5 - 8 * x * x; }, 6.5), tinta);
      if (N) pzs.nariz = pieza('nariz:' + [N.rx, N.ry, N.color], elipse(N.rx, N.ry, 24), N.color, function (g) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-N.rx * 0.25, -N.ry * 0.3, N.rx * 0.38, N.ry * 0.3, -0.7, 0, DOS_PI); g.fill(); });
      if (def.halo) {
        pzs.hCeja = pieza('hceja:' + [J.ancho, J.grosor, def.halo], tira(-J.ancho / 2 - 3, J.ancho / 2 + 3, function (x) { return 3 * x * x - 1.5; }, J.grosor + 6), def.halo);
      }
      if (def.haloOjo) {
        pzs.hContento = pieza('hcontento:' + [O.rx, def.haloOjo], tira(-O.rx - 5, O.rx + 5, function (x) { return 9 * x * x - 5; }, 12), def.haloOjo);
        pzs.hCerrado = pieza('hcerrado:' + [O.rx, def.haloOjo], tira(-O.rx - 4, O.rx + 4, function (x) { return 5 - 8 * x * x; }, 12), def.haloOjo);
      }
      pzs.labios = {};
      for (k in BOCAS) {
        q = BOCAS[k]();
        if (def.labios === true && q.color) pzs.labios[k] = pieza('labios:' + k + B.color, labio(q.forma), B.color);
      }
      for (k in BOCAS) { q = BOCAS[k](); pzs.bocas[k] = pieza('boca:' + k + ':' + (q.color || B.color), q.forma, q.color || B.color, q.encima); }
      return pzs;
    }

    /* La misma forma, 4 px más grande por cada lado. */
    function labio(pts) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, j, cx, cy;
      for (j = 0; j < pts.length; j++) { x0 = Math.min(x0, pts[j][0]); x1 = Math.max(x1, pts[j][0]); y0 = Math.min(y0, pts[j][1]); y1 = Math.max(y1, pts[j][1]); }
      cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
      return pts.map(function (q) { return [cx + (q[0] - cx) * (1 + 8 / (x1 - x0)), cy + (q[1] - cy) * (1 + 8 / (y1 - y0))]; });
    }

    /* ---------- Dibujo ---------- */
    function pon(ctx, p, x, y) { if (p) ctx.drawImage(p.lienzo, x - p.ox, y - p.oy, p.ancho, p.alto); }
    function ojo(ctx, P, x) {
      var rx = O.rx, ry = O.ry, e = S.ojo, w = S.ga, px, py, up, ab = S.abajo, yA, yB, r, hayA, hayB;
      px = tope((S.mx + S.sx) * (1 - w) + S.gx * w, -1, 1) * O.viaje[0]; py = tope((S.my + S.sy) * (1 - w) + S.gy * w, -1, 1) * O.viaje[1];
      up = Math.max(S.arriba + (S.ojo > 1.05 ? 0 : O.caido), S.cierre, S.parpado);
      ctx.save(); ctx.translate(x, 0);
      if (e !== 1) ctx.scale(e, e);
      if (up >= 0.86 && def.haloOjo) pon(ctx, S.cierre > 0.5 ? P.hContento : P.hCerrado, 0, S.cierre > 0.5 ? 0 : ry * 0.3);
      if (up >= 0.86) { pon(ctx, S.cierre > 0.5 ? P.contento : P.cerrado, 0, S.cierre > 0.5 ? 0 : ry * 0.3); ctx.restore(); return; }
      hayA = up > 0.04; hayB = ab > 0.04;
      yA = -ry + 2 * ry * up; yB = ry - 2 * ry * ab;
      /* El ojo se corta entre los dos párpados, no se tapa: así no quedan bordes por fuera. */
      if (hayA || hayB) {
        ctx.beginPath(); ctx.moveTo(-60, hayA ? yA + 2 : -60); ctx.lineTo(-rx - 1, hayA ? yA + 2 : -60);
        if (hayA) ctx.quadraticCurveTo(0, yA - 2, rx + 1, yA + 2);
        ctx.lineTo(60, hayA ? yA + 2 : -60); ctx.lineTo(60, hayB ? yB + 5 : 60); ctx.lineTo(rx + 1, hayB ? yB + 5 : 60);
        if (hayB) ctx.quadraticCurveTo(0, yB - 6, -rx - 1, yB + 5);
        ctx.lineTo(-60, hayB ? yB + 5 : 60); ctx.closePath(); ctx.clip();
      }
      if (!O.blanco) {                                   /* ojo de botón: se mueve entero */
        pon(ctx, P.ojo, px, py);
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px - rx * 0.31, py - ry * 0.35, rx * 0.31, 0, DOS_PI); ctx.fill();
      } else {
        pon(ctx, P.ojo, 0, 0);
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, DOS_PI); ctx.clip();
        r = O.pupila * S.pupila;
        ctx.fillStyle = O.iris || tinta; ctx.beginPath(); ctx.arc(px, py, r, 0, DOS_PI); ctx.fill();
        if (O.iris) { ctx.fillStyle = tinta; ctx.beginPath(); ctx.arc(px, py, r * 0.62, 0, DOS_PI); ctx.fill(); }
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px - r * 0.34, py - r * 0.38, r * 0.3, 0, DOS_PI); ctx.fill();
        if (hayA) { ctx.lineWidth = 4; ctx.strokeStyle = tinta; ctx.beginPath(); ctx.moveTo(-rx - 1, yA + 2); ctx.quadraticCurveTo(0, yA - 2, rx + 1, yA + 2); ctx.stroke(); }
      }
      ctx.restore();
    }
    function ceja(ctx, P, lado, cy, ca) {
      ctx.save(); ctx.translate(lado * O.sep, -O.ry - J.y + cy); ctx.rotate(lado * ca);
      if (def.halo) pon(ctx, P.hCeja, 0, 0);
      pon(ctx, P.ceja, 0, 0);
      ctx.restore();
    }
    K.dibujar = function (ctx) {
      var P = piezas(), f = S.bocaF, ab;
      if (esc !== 1) ctx.scale(esc, esc);                /* titere.js guarda y restaura el contexto alrededor */
      ojo(ctx, P, -O.sep); ojo(ctx, P, O.sep);
      ceja(ctx, P, -1, S.cyi, S.cai); ceja(ctx, P, 1, S.cyd, S.cad);
      if (N) pon(ctx, P.nariz, 0, N.y);
      /* El cambio de boca: la vieja se aplana y la nueva se abre, como dos recortes que se cambian. */
      ab = f < 0.5 ? 1 - 1.4 * f : 0.3 + 1.4 * (f - 0.5);
      ctx.save(); ctx.translate(0, B.y); ctx.scale(B.escala, B.escala * ab);
      if (def.labios === true) pon(ctx, P.labios[f < 0.5 ? bocaDe : bocaA], 0, 0);
      pon(ctx, P.bocas[f < 0.5 ? bocaDe : bocaA], 0, 0);
      ctx.restore();
    };
    (function () {
      var x = O.sep + O.rx * 1.2 + 4, y0 = -O.ry - J.y - 26, y1 = B.y + 24 * B.escala;
      K.caja = { w: 2 * x * esc, h: (y1 - y0) * esc, cx: 0, cy: (y0 + y1) / 2 * esc };
    })();

    /* ---------- Expresión ---------- */
    function ms(v) { return v / (G.ritmo > 0 ? G.ritmo : 1); }
    K.expresion = function (nombre, o) {
      var q = typeof nombre === 'string' ? (tiene.call(EXPR, nombre) ? EXPR[nombre] : null) : nombre, meta = {}, k, v, b, d, m;
      o = o || {};
      if (!q || typeof q !== 'object') return muerto();
      for (i = 0; i < NUM.length; i++) {
        k = NUM[i];
        v = esNum(q[k]) ? NEUTRA[k] + (q[k] - NEUTRA[k]) * (k === 'cierre' ? 1 : G.exagera) : NEUTRA[k];
        if (k === 'arriba' || k === 'abajo') v = tope(v, 0, 0.6);
        else if (k === 'cierre') v = tope(v, 0, 1);
        else if (k === 'mx' || k === 'my') v = tope(v, -1, 1);
        else if (k === 'pupila' || k === 'ojo') v = tope(v, 0.7, 1.3);
        meta[k] = v;
      }
      b = typeof q.boca === 'string' && tiene.call(BOCAS, q.boca) ? q.boca : 'calma';
      nombreExpr = typeof nombre === 'string' ? nombre : 'propia';
      if (b !== bocaA) { bocaDe = S.bocaF < 0.5 ? bocaDe : bocaA; bocaA = b; S.bocaF = 0; meta.bocaF = 1; }
      else if (S.bocaF < 1) meta.bocaF = 1;
      d = esNum(o.ms) ? Math.max(0, o.ms) : ms(220);
      if (!PP.anim || d === 0) {
        if (PP.anim) PP.anim.pararTodo(S);
        S.parpado = 0;
        for (k in meta) S[k] = meta[k];
        pedir();
        return PP.anim ? PP.anim.junto([]) : muerto();
      }
      m = PP.anim.a(S, meta, { ms: d, curva: o.curva || 'sale' });
      pedir();
      return m;
    };

    /* ---------- Mirada ---------- */
    function haciaPunto(x, y) {                          /* deja en px, py la dirección en los ejes de la cara */
      var r = t ? t.donde(hueso, sitio) : null, det, dx, dy, k;
      if (!r) return false;
      det = r.a * r.d - r.b * r.c;
      if (!det) return false;
      dx = x - r.x; dy = y - r.y;
      K._px = (r.d * dx - r.c * dy) / det; K._py = (r.a * dy - r.b * dx) / det;
      k = Math.sqrt(K._px * K._px + K._py * K._py);
      if (k > 0) { k = Math.min(1, k / LEJOS) / k; K._px *= k; K._py *= k; }
      return true;
    }
    K._px = 0; K._py = 0;
    K.mirar = function (dx, dy, o) {
      var d = o && esNum(o.ms) ? Math.max(0, o.ms) : ms(140), meta;
      sigue = null;
      if (dx === null) { conMira = false; meta = { ga: 0 }; }
      else if (esNum(dx) && esNum(dy)) { conMira = true; meta = { gx: tope(dx, -1, 1), gy: tope(dy, -1, 1), ga: 1 }; }
      else return muerto();
      if (!PP.anim) { for (var k in meta) S[k] = meta[k]; pedir(); return muerto(); }
      return PP.anim.a(S, meta, { ms: d, curva: 'sale' });
    };
    K.mirarA = function (x, y, o) {
      if (!esNum(x) || !esNum(y) || !haciaPunto(x, y)) return muerto();
      return K.mirar(K._px, K._py, o);
    };
    K.seguir = function (q) {
      q = typeof q === 'function' || (q && typeof q === 'object') ? q : null;
      if (!q || !enPie()) return K.mirar(null);
      if (PP.anim) PP.anim.a(S, { gx: S.gx, gy: S.gy, ga: S.ga }, { ms: 0 });      /* quita una mirada a medio camino */
      sigue = q; conMira = true;
      despertar(K);
      return K;
    };
    /* Un paso de lo que sigue: se acerca a la meta y devuelve true mientras le falte. */
    function pasoSigue(dt) {
      var q = sigue, k, dx, dy;
      if (typeof q === 'function') { try { q = q(); } catch (e) { sigue = null; if (window.console && console.error) console.error(e); return false; } }
      else if (q.quitado === true || (tiene.call(q, 'escena') && !q.escena)) { sigue = null; K.mirar(null); return true; }
      if (!q || !esNum(q.x) || !esNum(q.y) || !haciaPunto(q.x, q.y)) return false;
      k = reducido() ? 1 : 1 - Math.exp(-dt / 70);
      dx = K._px - S.gx; dy = K._py - S.gy;
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01 && S.ga >= 0.99) { S.gx = K._px; S.gy = K._py; S.ga = 1; return false; }
      S.gx += dx * k; S.gy += dy * k; S.ga += (1 - S.ga) * k;
      pedir();
      return true;
    }

    /* ---------- Vida: parpadeos y miradas cortas ---------- */
    function sube(p) { return p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6; }
    K.parpadear = function () {
      if (!PP.anim) return muerto();
      return PP.anim.onda(S, { parpado: 1 }, { ms: 170, forma: sube });
    };
    function sorteaParpadeo() { faltaParpadeo = (3000 + 3000 * dado()) / tope(G.parpadeo, 0.2, 4); }
    function sorteaMirada() { faltaMirada = 1800 + 3400 * dado(); }
    K.vida = function (si) {
      if (!si) { viva = false; return true; }
      if (reducido() || !PP.reloj || !enPie()) return false;
      if (!viva) { viva = true; sorteaParpadeo(); sorteaMirada(); }
      despertar(K);
      return true;
    };
    K._quiere = function () { return viva || !!sigue; };
    K._paso = function (dt) {
      var mas = false, a, r;
      if (!enPie()) { viva = false; sigue = null; return false; }      /* le quitaron el nodo o la escena: se apaga sola */
      if (sigue && pasoSigue(dt)) mas = true;
      if (viva) {
        if (reducido()) { viva = false; S.sx = S.sy = 0; pedir(); return mas; }
        faltaParpadeo -= dt; faltaMirada -= dt;
        if (faltaParpadeo <= 0) { K.parpadear(); sorteaParpadeo(); }
        if (faltaMirada <= 0) {
          sorteaMirada();
          if (G.miradas > 0 && !conMira) {
            a = dado() * DOS_PI; r = dado() < 0.45 ? 0 : tope(G.miradas, 0, 1) * 0.8;
            PP.anim.a(S, { sx: r * Math.cos(a), sy: 0.6 * r * Math.sin(a) }, { ms: ms(130), curva: 'sale' });
          }
        }
        mas = true;
      }
      return mas;
    };

    K.unir = function (titere, nombre) {
      t = titere; hueso = nombre; hObj = titere ? titere.hueso(nombre) : null;
      if (titere) titere.cara = K;
      return K;
    };
    K.estado = function () { return { expresion: nombreExpr, vida: viva, mirando: conMira, siguiendo: !!sigue }; };
    K._def = def;
    K._s = S;                                            /* para las pruebas */
    if (def.expresion && def.expresion !== 'neutra') K.expresion(def.expresion, { ms: 0 });
    return K;
  };
  PP.cara.estilos = ESTILOS; PP.cara.expresiones = EXPR; PP.cara.neutra = NEUTRA; PP.cara.bocas = Object.keys(BOCAS);
})();
