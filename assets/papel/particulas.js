/* ============================================================
   SAMSAN — PARTÍCULAS DE PAPEL (assets/papel/particulas.js)
   Trocitos de papel de colores para celebrar, señalar y dar ambiente:
   rectangulitos, triángulos, tiras, círculos, hojas y estrellitas de punta
   roma. Cada variante (forma y color) se dibuja UNA vez con PP.pieza, se
   recorta a su tamaño justo y de ahí en adelante solo se copia con
   drawImage. Giran, «aletean» (se angostan y muestran el dorso, como un
   papelito que da vueltas), caen despacio con un vaivén y se desvanecen.

     var pa = PP.particulas(E, { capa: 'frente', max: 120 });
     pa.confeti(400, 200, { alTerminar: function () { ... } });   // celebración de menos de 1,5 s
     pa.recortes(n.x, n.y);                                       // 8 trocitos que saltan al posar o cortar
     pa.brillo(n.x, n.y);                                         // 5 estrellitas doradas que crecen y se van
     var ll = pa.lluvia({ formas: ['circulo'], colores: ['#FFFDF4'] });   ll.parar();
     pa.parar();  pa.destruir();  pa.estado();

   (x, y) van en unidades de la capa de las partículas. Sin o.capa se usa una capa propia,
   'pp-particulas', encima de todo y que se mueve con la cámara igual que la capa por defecto:
   sirven las mismas coordenadas de los nodos. Con o.capa se usa esa capa (sin cambiarla).

   o de cada efecto = { n, colores, formas, fuerza, alTerminar }
     n          cuántas, antes de multiplicar por PP.ajustes.particulas (confeti 40, recortes 8, brillo 5,
                lluvia 14 a la vez). Con el factor en 0 no sale nada.
     colores    ['#RRGGBB', ...]; por defecto, una paleta cálida de papel. Es adorno: ningún color significa nada.
     formas     nombres de PP.particulas.formas: 'rect', 'tira', 'triangulo', 'circulo', 'hoja', 'estrella'
     fuerza     0.2 a 3 (1 por defecto): qué tan lejos saltan; en la lluvia, qué tan rápido cae
     alTerminar se llama una vez, cuando murió la última de ESA emisión. Si no salió ninguna (factor 0,
                movimiento reducido, sin sitio), se llama en el cuadro siguiente, nunca antes de devolver.
   La lluvia acepta además o.viento (unidades por segundo, hacia la derecha). No tiene alTerminar.
   confeti, recortes y brillo devuelven cuántas salieron. lluvia devuelve { parar(ya), activa }:
   parar() las deja desvanecerse medio segundo; parar(true) las quita ya.

   RESERVA FIJA. max (120) objetos que se crean al empezar y se reutilizan: en cada cuadro no nace
   nada. Si un efecto pide más de lo que cabe, se reciclan las más viejas (su alTerminar cuenta igual).
   Se recicla de a una, justo antes de que nazca cada nueva: si una variante no se puede hacer (sin Canvas),
   no se suelta a nadie. La lluvia nunca recicla: usa solo los sitios libres, y todas las lluvias juntas
   ocupan como mucho media reserva (las de cada una, en ese tope, según su densidad pedida).

   DIBUJO Y RELOJ. Un solo nodo de la escena con dibujar propio, sin toque y sin tam (no se recorta por
   la vista ni bloquea nada). Cada partícula son dos drawImage: su sombra, corrida abajo a la derecha
   (la luz no gira con el papel), y su cara; con PP.ajustes.sombrasVivas en false, solo la cara.
   Una suscripción a PP.reloj (ORDEN.particulas) que devuelve true solo mientras haya algo vivo: al
   morir la última pide un cuadro limpio y se duerme. Una lluvia encendida mantiene despierto el reloj
   (la escena se redibuja en cada cuadro): es un adorno de densidad baja, no para dejarlo siempre.

   MOVIMIENTO REDUCIDO (PP.ajustes.movimiento === false). confeti, recortes y lluvia no salen; las que
   iban volando se quitan en el cuadro siguiente. brillo deja las estrellitas quietas 0,6 s. alTerminar
   se llama igual y en el mismo orden. La lluvia vuelve sola si el movimiento vuelve.

   pa.parar() quita todo ya y apaga las lluvias; los alTerminar pendientes se llaman en el cuadro
   siguiente (un juego que espera el final de la celebración no se queda colgado). pa.destruir() quita
   el nodo y la suscripción y NO llama a nadie; después, todo devuelve 0 y no hace nada. Si la escena
   se destruye primero, las partículas se destruyen solas en el cuadro siguiente. LÍMITE CONOCIDO: la
   escena no avisa al destruirse ni pide un cuadro; si el reloj estaba dormido, la suscripción y el oyente
   de calidad siguen guardando la escena hasta el próximo cuadro que pida otro (no crece). Quien destruye
   la escena puede llamar antes a pa.destruir(). Un alTerminar que vuelve a emitir y sale vacío se llama
   una vez por cuadro, nunca en bucle dentro del mismo cuadro.

   Los recortes de las piezas se guardan aquí (por forma, color y resolución), no en la caché del
   núcleo: la pieza de PP.pieza se hace sin clave, se le saca la cara con PP.capas, se recorta (queda
   unas 4 veces más chica que su lienzo, que lleva margen para sombras) y se suelta. Si cambia PP.dpr()
   se vuelven a hacer solos. PP.particulas.variantes() dice cuántos hay.
   pa.precalentar({ colores, formas }) los deja hechos por tandas (PP.precalentar); al crear las
   partículas ya se precalientan los de por defecto (o.precalentar: false lo evita).
   Además del contrato: o.semilla (azar repetible, para pruebas), pa.nodo, pa.escena, pa.max,
   PP.particulas.paleta y PP.particulas.formas. En pantallas chicas (la escena a menos de 0,6 px por
   unidad) los trocitos crecen hasta 1,5 veces para que se sigan viendo.
   Los tiempos (menos de 1,5 s) son del reloj del motor, que no cuenta más de 50 ms por cuadro: si el
   aparato se atasca, en el reloj de la pared duran ese atasco de más.
   Contrato en docs/motor-papel.md (3.7).
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;

  var MAX = 120, MAX_TOPE = 600;       /* reserva por defecto y lo más que se deja pedir */
  var PAPEL = 0, LLUVIA = 1, BRILLO = 2, QUIETO = 3;
  var CAPA = 'pp-particulas', Z_CAPA = 1000000;
  var SOMBRA = '42,30,20';             /* el mismo tono de sombra del núcleo */
  var LEJOS = 10000;                   /* se copia lejos y solo cae la sombra en el lienzo */
  var DOS_PI = Math.PI * 2;
  var CANTO = 0.09;                    /* lo más angosto que se ve un papel de canto */
  var ALFA_SOMBRA = 0.3, SOMBRA_DX = 3, SOMBRA_DY = 5;
  var N_CONFETI = 40, N_RECORTES = 8, N_BRILLO = 5, N_LLUVIA = 14;
  var VARIANTES_MAX = 160;             /* tope de recortes guardados (colores propios de los juegos) */
  var HEX = /^#[0-9a-f]{6}$/i;
  var tiene = Object.prototype.hasOwnProperty;

  /* Paleta cálida de papel. Es adorno: ningún color significa bien ni mal. */
  var PALETA = ['#E07A3F', '#E8B93B', '#F6ECD2', '#3F8FA6', '#E58E86', '#8DB17A', '#9A84C2'];
  var DORADO = ['#F5C83D', '#EDB52F'];
  var OTONO = ['#E07A3F', '#E8B93B', '#8DB17A'];
  var F_CONFETI = ['rect', 'rect', 'tira', 'triangulo', 'circulo'];
  var F_RECORTES = ['triangulo', 'tira', 'rect'];
  var F_BRILLO = ['estrella'];
  var F_LLUVIA = ['hoja'];

  /* ---------- Formas (puntos locales, centrados) ---------- */
  /* Estrellita de cuatro puntas romas: una estrella de cuatro puntas con el centro ancho, a la que se le
     recortan las esquinas tres veces (cada punta queda redonda). Un destello, no una cruz: junto a unas
     tarjetas de números no debe leerse como un signo más. */
  function estrellaRoma(R) {
    var p = [], q, k, v, a, b, n;
    for (k = 0; k < 8; k++) { a = k * Math.PI / 4; b = k % 2 ? R * 0.42 : R * 1.12; p.push([b * Math.sin(a), -b * Math.cos(a)]); }
    for (v = 0; v < 3; v++) {
      q = []; n = p.length;
      for (k = 0; k < n; k++) {
        a = p[k]; b = p[(k + 1) % n];
        q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
        q.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
      }
      p = q;
    }
    return p;
  }
  /* Hoja: un óvalo más angosto hacia un lado, con las dos puntas redondeadas. */
  function hoja(L, W) {
    var p = [], n = 22, k, a;
    for (k = 0; k < n; k++) { a = k * DOS_PI / n; p.push([L * Math.cos(a), W * Math.sin(a) * (1 - 0.32 * Math.cos(a))]); }
    return p;
  }
  function nervio(g) {
    g.beginPath(); g.moveTo(-7.5 * G, 0); g.lineTo(7.5 * G, 0);
    g.lineWidth = 0.9 * G; g.strokeStyle = 'rgba(' + SOMBRA + ',.3)'; g.stroke();
  }
  /* Las piezas se hacen G veces más grandes, a 1/G de la resolución, y se copian a 1/G: mismos píxeles, pero el
     bisel y el canto de PP.pieza (pensados para piezas grandes) quedan finos, como en un papelito y no un bloque. */
  var G = 2;
  var FORMAS = {
    rect: { pts: function () { return PP.formas.rect(14 * G, 10 * G); }, semilla: 5 },
    tira: { pts: function () { return PP.formas.rect(22 * G, 5.5 * G); }, semilla: 9 },
    triangulo: { pts: function () { return PP.formas.poligono(3, 8.5 * G, -Math.PI / 2); }, semilla: 13 },
    circulo: { pts: function () { return PP.formas.poligono(14, 6 * G, 0); }, semilla: 17 },
    hoja: { pts: function () { return hoja(10 * G, 5.2 * G); }, recto: true, encima: nervio },
    estrella: { pts: function () { return estrellaRoma(15 * G); }, recto: true }
  };

  function ahora() { return window.performance && window.performance.now ? window.performance.now() : Date.now(); }
  function finito(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }
  function entero(v, defecto, min, max) {
    if (!finito(v)) return defecto;
    v = Math.floor(v);
    return v < min ? min : v > max ? max : v;
  }
  function esColor(v) { return typeof v === 'string' && HEX.test(v); }
  function esForma(v) { return typeof v === 'string' && tiene.call(FORMAS, v); }
  /* Azar propio con semilla (de 0 a 1, sin llegar a 1): las pruebas repiten la misma tirada. */
  function azarCon(semilla) {
    var s = Math.floor(semilla) % 2147483647;
    if (!(s > 0)) s = 7;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  /* El factor de PP.ajustes.particulas: 1 si no está, 0 si no es un número mayor que 0. */
  function factor() {
    var f = PP.ajustes ? PP.ajustes.particulas : 1;
    if (f === undefined || f === null || f === true) return 1;
    if (typeof f !== 'number' || !(f > 0)) return 0;
    return f > 2 ? 2 : f;
  }
  function quieto() { return !!PP.ajustes && PP.ajustes.movimiento === false; }
  function fuerzaDe(v) { return finito(v) && v > 0 ? (v < 0.2 ? 0.2 : v > 3 ? 3 : v) : 1; }

  /* ---------- Recortes: cada variante se dibuja una vez ---------- */
  var tabla = { dpr: 0, n: 0, s: {} };
  function lienzo(w, h) {
    var c = document.createElement('canvas'), g;
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    g = c.getContext ? c.getContext('2d') : null;
    return g ? { c: c, g: g } : null;
  }
  /* La sombra de una forma: su silueta difuminada, con 3 px de margen. Una por forma, para todos los colores. */
  function hacerSombra(img, d) {
    var m = Math.ceil(3 * d), l = lienzo(img.width + 2 * m, img.height + 2 * m);
    if (!l) return null;
    l.g.shadowColor = 'rgba(' + SOMBRA + ',1)'; l.g.shadowBlur = 1.5 * d; l.g.shadowOffsetX = LEJOS; l.g.shadowOffsetY = 0;
    l.g.drawImage(img, m - LEJOS, m);
    l.c.ppParticula = 'sombra';
    return { img: l.c, m: m / d };
  }
  /* Una variante: la cara de la pieza (sin sus sombras) recortada a su tamaño, su dorso (más oscuro) y la
     sombra de su forma. Devuelve { cara, dorso, sombra, dx, dy, w, h, sdx, sdy, sw, sh } o null sin Canvas. */
  function hacer(nombre, color) {
    var def = FORMAS[nombre], p = null, capas = null, cara, r, d, x0, y0, x1, y1, sx, sy, sw, sh, a, b, so, S;
    if (!def || typeof PP.pieza !== 'function') return null;
    try {
      p = PP.pieza({ forma: def.pts(), recto: !!def.recto, color: color, altura: 1, grosor: 2, fibra: 0.5, semilla: def.semilla, encima: def.encima, dpr: (PP.dpr ? PP.dpr() : 1) / G });
      if (p && p.lienzo && typeof PP.capas === 'function') capas = PP.capas(p);
    } catch (e) { p = null; }
    if (!p || !p.lienzo || !(p.ancho > 0)) return null;
    r = p.receta;
    d = r && r.dpr > 0 ? r.dpr : p.lienzo.width / p.ancho;      /* px del recorte por unidad de la pieza (que es G veces la de la escena) */
    if (capas && capas.cara && r && r.maxX >= r.minX) {
      cara = capas.cara;
      x0 = r.minX - 2; y0 = r.minY - 2; x1 = r.maxX + 4.5; y1 = r.maxY + 4.5;      /* la cara, su canto y un respiro */
    } else {
      cara = p.lienzo; capas = null;                                               /* núcleo sin capas: la pieza entera, con sus sombras */
      x0 = -p.ox; y0 = -p.oy; x1 = p.ancho - p.ox; y1 = p.alto - p.oy;
    }
    sx = Math.max(0, Math.floor((p.ox + x0) * d)); sy = Math.max(0, Math.floor((p.oy + y0) * d));
    sw = Math.max(1, Math.min(cara.width - sx, Math.ceil((x1 - x0) * d))); sh = Math.max(1, Math.min(cara.height - sy, Math.ceil((y1 - y0) * d)));
    a = lienzo(sw, sh);
    if (!a) return null;
    a.g.drawImage(cara, sx, sy, sw, sh, 0, 0, sw, sh);
    a.c.ppParticula = 'cara';
    b = lienzo(sw, sh);
    if (b) {
      b.g.drawImage(a.c, 0, 0);
      b.g.globalCompositeOperation = 'source-atop';
      b.g.fillStyle = 'rgba(110,70,30,.24)'; b.g.fillRect(0, 0, sw, sh);      /* el dorso: el mismo papel, un poco más tostado */
      b.g.globalCompositeOperation = 'source-over';
      b.c.ppParticula = 'dorso';
    }
    /* Medidas en unidades de la escena: las de la pieza, entre G. */
    S = { cara: a.c, dorso: b ? b.c : a.c, sombra: null, dx: (sx / d - p.ox) / G, dy: (sy / d - p.oy) / G, w: sw / d / G, h: sh / d / G, sdx: 0, sdy: 0, sw: 0, sh: 0, forma: nombre, color: color };
    if (capas) {
      so = tabla.s['sombra:' + nombre];
      if (so === undefined) so = tabla.s['sombra:' + nombre] = hacerSombra(a.c, d * G);
      if (so) { S.sombra = so.img; S.sdx = S.dx - so.m; S.sdy = S.dy - so.m; S.sw = S.w + 2 * so.m; S.sh = S.h + 2 * so.m; }
    }
    return S;
  }
  /* La variante de una forma y un color, hecha la primera vez que se pide. */
  function variante(nombre, color) {
    var d = PP.dpr ? PP.dpr() : 1, k, S;
    if (tabla.dpr !== d || tabla.n >= VARIANTES_MAX) tabla = { dpr: d, n: 0, s: {} };   /* otra resolución (o demasiadas): se hacen de nuevo */
    k = nombre + color.toUpperCase();
    S = tabla.s[k];
    if (S !== undefined) return S;
    S = hacer(nombre, color);
    tabla.s[k] = S; tabla.n++;
    return S;
  }

  PP.particulas = function (E, o) {
    o = o || {};
    if (!E || typeof E.nodo !== 'function' || typeof E.pedir !== 'function' || E.destruida) return null;
    if (!PP.reloj || typeof PP.reloj.alCuadro !== 'function') return null;

    var pa = {};
    var max = entero(o.max, MAX, 0, MAX_TOPE);
    var azar = azarCon(finito(o.semilla) ? o.semilla : 1 + Math.random() * 2147483000);
    var ps = [], vivas = 0, destruido = false;
    var lotes = [], lotesLibres = [], lluvias = [];
    var vista = { x: 0, y: 0, w: E.ancho || 800, h: E.alto || 450 };
    var emitidas = 0, recicladas = 0, cuadros = 0, msSim = 0, msDibujo = 0;
    var calienta = null, quitarReloj = null, quitarCalidad = null, i;

    function nueva() {
      return { tipo: 0, s: null, x: 0, y: 0, vx: 0, vy: 0, g: 0, roz: 0, ang: 0, a0: 0, vang: 0, fase: 0, vfase: 0, bal: 0, fb: 0, vb: 0,
        esc: 1, edad: 0, vida: 0, retraso: 0, ent: 0, fin: 0, alt: 1, lote: null, ll: null,
        px: 0, py: 0, ca: 1, sa: 0, ex: 0, ey: 0, al: 0, rev: false };
    }
    for (i = 0; i < max; i++) ps.push(nueva());

    /* ---------- Capa y nodo ---------- */
    var capa = o.capa;
    if (capa && typeof capa === 'object') capa = capa.nombre;
    if (capa === undefined || capa === null || capa === '') {
      capa = CAPA;
      if (typeof E.capa === 'function') E.capa(CAPA, { profundidad: 1, z: Z_CAPA });
    }
    var nodo = E.nodo({ dibujar: dibujar, capa: capa, z: Z_CAPA, visible: false, toque: false });
    if (!nodo) return null;

    /* ---------- Reserva ---------- */
    /* Devuelve una partícula a la reserva: descuenta de su emisión y de su lluvia. */
    function soltar(p) {
      if (p.lote) { p.lote.vivas--; p.lote = null; }
      if (p.ll) { p.ll.vivas--; p.ll = null; }
      p.s = null; p.al = 0;
    }
    /* Deja sitio para k partículas reciclando las más viejas (van primero en la lista). Devuelve cuántas caben. */
    function hueco(k) {
      var d, j, q;
      if (k > max) k = max;
      d = k - (max - vivas);
      if (d > 0) {
        for (j = 0; j < d; j++) soltar(ps[j]);
        for (j = d; j < vivas; j++) { q = ps[j - d]; ps[j - d] = ps[j]; ps[j] = q; }
        vivas -= d; recicladas += d;
      }
      return k;
    }
    function nace(tipo, S, x, y, L, Ll) {
      var p = ps[vivas++];
      p.tipo = tipo; p.s = S; p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.g = 0; p.roz = 0;
      p.ang = 0; p.a0 = 0; p.vang = 0; p.fase = 0; p.vfase = 0; p.bal = 0; p.fb = 0; p.vb = 0;
      p.esc = 1; p.edad = 0; p.vida = 0; p.retraso = 0; p.ent = 0; p.fin = 0; p.alt = 1;
      p.lote = L; if (L) L.vivas++;
      p.ll = Ll; if (Ll) Ll.vivas++;
      p.px = x; p.py = y; p.ca = 1; p.sa = 0; p.ex = 0; p.ey = 0; p.al = 0; p.rev = false;
      emitidas++;
      return p;
    }
    /* La cuenta de una emisión con alTerminar: se avisa cuando no le queda ninguna viva. */
    function lote(fn) {
      var L;
      if (typeof fn !== 'function') return null;
      L = lotesLibres.length ? lotesLibres.pop() : { fn: null, vivas: 0 };
      L.fn = fn; L.vivas = 0;
      lotes.push(L);
      return L;
    }
    /* Avisa, en el orden en que se emitieron, a las emisiones que ya no tienen partículas. Solo mira las que
       había al entrar: una emisión nueva hecha dentro de un alTerminar espera al cuadro siguiente (si salió
       vacía y su alTerminar vuelve a emitir, no se queda dando vueltas en este cuadro). */
    function avisar() {
      var k = 0, n0 = lotes.length, j, L, fn;
      while (k < n0 && !destruido) {
        L = lotes[k];
        if (L.vivas > 0) { k++; continue; }
        for (j = k; j < lotes.length - 1; j++) lotes[j] = lotes[j + 1];
        lotes.length--; n0--;
        fn = L.fn; L.fn = null;
        lotesLibres.push(L);
        try { fn(); } catch (e) { if (window.console && console.error) console.error(e); }
      }
    }
    function elegir(lista, defecto, vale) {
      var v;
      if (lista && lista.length) { v = lista[Math.floor(azar() * lista.length)]; if (vale(v)) return v; }
      return defecto[Math.floor(azar() * defecto.length)];
    }
    function cantidad(n, defecto) {
      var f = factor();
      if (!finito(n)) n = defecto;
      if (!(f > 0) || !(n > 0)) return 0;
      n = Math.round(n * f);
      if (n < 1) n = 1;
      return n > max ? max : n;
    }
    /* En un teléfono la escena se ve a la mitad: los trocitos crecen un poco para que se sigan viendo. */
    function talla() {
      var k = E.escalaCss > 0 ? 0.6 / E.escalaCss : 1;
      return k < 1 ? 1 : k > 1.5 ? 1.5 : k;
    }
    function despertar() {
      if (vivas > 0) nodo.visible = true;
      PP.reloj.pedir();
    }

    /* ---------- Efectos ---------- */
    /* Celebración corta: desde un punto, hacia arriba y a los lados; caen aleteando y se van en menos de 1,5 s. */
    pa.confeti = function (x, y, op) {
      var n = 0, k, j, p, S, a, v, f, t, L;
      if (destruido) return 0;
      op = op || {};
      L = lote(op.alTerminar);
      if (finito(x) && finito(y) && !quieto()) {
        f = fuerzaDe(op.fuerza); t = talla();
        k = cantidad(op.n, N_CONFETI);
        for (j = 0; j < k; j++) {
          S = variante(elegir(op.formas, F_CONFETI, esForma), elegir(op.colores, PALETA, esColor));
          if (!S) continue;
          if (!hueco(1)) break;
          p = nace(PAPEL, S, x, y, L, null);
          a = -Math.PI / 2 + (azar() - 0.5) * 2.3; v = (280 + azar() * 400) * f;
          p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.g = 420; p.roz = 2.6;
          p.ang = azar() * DOS_PI; p.vang = (azar() - 0.5) * 7;
          p.fase = azar() * DOS_PI; p.vfase = (7 + azar() * 9) * (azar() < 0.5 ? -1 : 1);
          p.bal = 4 + azar() * 7; p.fb = azar() * DOS_PI; p.vb = 5 + azar() * 5;
          p.esc = (0.75 + azar() * 0.5) * t;
          p.vida = 950 + azar() * 450; p.fin = 320;
          n++;
        }
      }
      despertar();
      return n;
    };
    /* Unos pocos trocitos que saltan cerca cuando algo se corta o se posa. */
    pa.recortes = function (x, y, op) {
      var n = 0, k, j, p, S, a, v, f, t, L;
      if (destruido) return 0;
      op = op || {};
      L = lote(op.alTerminar);
      if (finito(x) && finito(y) && !quieto()) {
        f = fuerzaDe(op.fuerza); t = talla();
        k = cantidad(op.n, N_RECORTES);
        for (j = 0; j < k; j++) {
          S = variante(elegir(op.formas, F_RECORTES, esForma), elegir(op.colores, PALETA, esColor));
          if (!S) continue;
          if (!hueco(1)) break;
          p = nace(PAPEL, S, x, y, L, null);
          a = -Math.PI / 2 + (azar() - 0.5) * 4.2; v = (90 + azar() * 150) * f;
          p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.g = 520; p.roz = 3;
          p.ang = azar() * DOS_PI; p.vang = (azar() - 0.5) * 10;
          p.fase = azar() * DOS_PI; p.vfase = (8 + azar() * 8) * (azar() < 0.5 ? -1 : 1);
          p.bal = 1 + azar() * 3; p.fb = azar() * DOS_PI; p.vb = 6 + azar() * 4;
          p.esc = (0.5 + azar() * 0.35) * t;
          p.vida = 420 + azar() * 280; p.fin = 200;
          n++;
        }
      }
      despertar();
      return n;
    };
    /* Estrellitas de papel dorado alrededor de un punto: crecen, se quedan un instante y se van.
       Con movimiento reducido salen quietas y a su tamaño, y se quitan a los 0,6 s. */
    pa.brillo = function (x, y, op) {
      var n = 0, k, j, p, S, a, r, f, t, L, q;
      if (destruido) return 0;
      op = op || {};
      L = lote(op.alTerminar);
      if (finito(x) && finito(y)) {
        f = fuerzaDe(op.fuerza); t = talla(); q = quieto();
        k = cantidad(op.n, N_BRILLO);
        for (j = 0; j < k; j++) {
          S = variante(elegir(op.formas, F_BRILLO, esForma), elegir(op.colores, DORADO, esColor));
          if (!S) continue;
          if (!hueco(1)) break;
          p = nace(q ? QUIETO : BRILLO, S, x, y, L, null);
          a = j * DOS_PI / k + (azar() - 0.5) * 0.9; r = (24 + azar() * 16) * f;      /* alrededor, no encima: fuerza lo abre más */
          p.x = x + Math.cos(a) * r; p.y = y + Math.sin(a) * r * 0.85;
          p.esc = (0.6 + azar() * 0.4) * t; p.alt = 0.4;
          p.ang = (azar() - 0.5) * 0.7;
          if (q) p.vida = 600;
          else {
            p.vx = Math.cos(a) * 10; p.vy = Math.sin(a) * 10 - 6;
            p.vang = (azar() - 0.5) * 1.6;
            p.retraso = j * 55 + azar() * 40; p.vida = 520 + azar() * 160;
          }
          n++;
        }
      }
      despertar();
      return n;
    };

    /* ---------- Lluvia: ambiente continuo y lento ---------- */
    function apagar(Ll, ms) {
      var j, p;
      for (j = 0; j < vivas; j++) {
        p = ps[j];
        if (p.ll === Ll && p.vida - p.edad > ms) { p.vida = p.edad + ms; p.fin = ms; }
      }
    }
    /* Una hoja nueva de esa lluvia: arriba de la vista o, al empezar, repartida por toda ella. */
    function gota(Ll, repartida) {
      var S = variante(elegir(Ll.formas, F_LLUVIA, esForma), elegir(Ll.colores, OTONO, esColor)), p;
      if (!S) return false;
      p = nace(LLUVIA, S, vista.x + azar() * vista.w, repartida ? vista.y + azar() * vista.h : vista.y - 12, null, Ll);
      p.vx = Ll.viento; p.vy = (28 + azar() * 22) * Ll.fuerza;
      p.a0 = azar() * DOS_PI; p.fase = azar() * DOS_PI; p.vfase = (0.8 + azar() * 1.6) * (azar() < 0.5 ? -1 : 1);
      p.bal = 10 + azar() * 16; p.fb = azar() * DOS_PI; p.vb = 0.8 + azar() * 0.8;
      p.esc = (0.8 + azar() * 0.5) * talla();
      p.vida = 1e12; p.ent = 500; p.fin = 500; p.alt = 0.8;
      return true;
    }
    /* Mantiene cada lluvia en su densidad. Devuelve true si alguna está encendida y con algo que soltar. */
    function llover(dt) {
      var k, j, Ll, obj, cupo, antes, f = factor(), q = quieto(), hay = false, tope = max > 1 ? max >> 1 : max;      /* todas las lluvias juntas ocupan como mucho media reserva */
      var suma = 0;
      if (typeof E.vista === 'function') E.vista(nodo.capa, vista);
      for (k = 0; k < lluvias.length; k++) suma += lluvias[k].vivas;
      for (k = lluvias.length - 1; k >= 0; k--) {
        Ll = lluvias[k];
        if (!Ll.activa) {
          if (Ll.vivas <= 0) { for (j = k; j < lluvias.length - 1; j++) lluvias[j] = lluvias[j + 1]; lluvias.length--; }
          continue;
        }
        obj = q || !(f > 0) ? 0 : Math.round(Ll.n * f);
        if (!q && f > 0 && obj < 1) obj = 1;
        if (obj <= 0) {
          /* Sin partículas o sin movimiento: se apaga sola y espera; vuelve cuando el ajuste vuelve. */
          if (!Ll.dormida) { Ll.dormida = true; Ll.llena = false; apagar(Ll, 500); }
          continue;
        }
        Ll.dormida = false; hay = true;
        cupo = tope - suma + Ll.vivas;                /* lo que le dejan las otras lluvias */
        if (obj > cupo) obj = cupo;
        if (obj <= 0) continue;
        antes = Ll.vivas;
        if (!Ll.llena) {
          while (Ll.vivas < obj && vivas < max) { if (!gota(Ll, true)) break; }
          Ll.llena = true; Ll.espera = 0;
        } else {
          if (Ll.espera > 0) Ll.espera -= dt;
          if (Ll.espera <= 0 && Ll.vivas < obj && vivas < max) {
            gota(Ll, false);
            Ll.espera = 250 * vista.h / (39 * Ll.fuerza * obj);      /* espaciadas: tras ceder sitio a un efecto no vuelven en fila */
          }
        }
        suma += Ll.vivas - antes;
      }
      return hay;
    }
    function pararLluvia(Ll, ya) {
      var j;
      if (!Ll.activa) return;
      Ll.activa = false; Ll.mango.activa = false;
      if (ya) { for (j = 0; j < vivas; j++) if (ps[j].ll === Ll) ps[j].vida = 0; }
      else apagar(Ll, 500);
      if (!destruido) PP.reloj.pedir();
    }
    pa.lluvia = function (op) {
      var Ll, mango = { parar: function (ya) { if (Ll) pararLluvia(Ll, ya); }, activa: false };
      if (destruido) return mango;
      op = op || {};
      Ll = { activa: true, n: finito(op.n) && op.n > 0 ? op.n : N_LLUVIA, colores: op.colores, formas: op.formas, fuerza: fuerzaDe(op.fuerza),
        viento: finito(op.viento) ? op.viento : 0, vivas: 0, llena: false, dormida: false, espera: 0, mango: mango };
      mango.activa = true;
      lluvias.push(Ll);
      PP.reloj.pedir();
      return mango;
    };

    /* ---------- Cada cuadro: mover (aquí no nace nada) ---------- */
    function paso(p, s) {
      var t = p.tipo, c, r, u, k;
      if (t === PAPEL) {
        p.vy += p.g * s;
        k = 1 - p.roz * s; if (k < 0) k = 0;
        p.vx *= k; p.vy *= k;
        p.x += p.vx * s; p.y += p.vy * s;
        p.ang += p.vang * s; p.fase += p.vfase * s; p.fb += p.vb * s;
        u = p.edad < 400 ? p.edad / 400 : 1;
        p.px = p.x + p.bal * u * Math.sin(p.fb); p.py = p.y;
        r = p.vida - p.edad;
        p.al = r < p.fin ? r / p.fin : 1;
        c = Math.cos(p.fase);                                   /* aleteo: de frente, de canto, el dorso... */
        p.rev = c < 0; if (c < 0) c = -c;
        p.ex = p.esc * (c < CANTO ? CANTO : c); p.ey = p.esc;
      } else if (t === LLUVIA) {
        p.x += p.vx * s; p.y += p.vy * s;
        p.fb += p.vb * s; p.fase += p.vfase * s;
        p.px = p.x + p.bal * Math.sin(p.fb); p.py = p.y;
        p.ang = p.a0 + 0.55 * Math.sin(p.fb + 1);               /* se mece con el vaivén */
        u = p.edad < p.ent ? p.edad / p.ent : 1;
        r = p.vida - p.edad;
        p.al = r < p.fin ? u * r / p.fin : u;
        c = Math.cos(p.fase);
        p.rev = c < 0; if (c < 0) c = -c;
        p.ex = p.esc * (c < CANTO ? CANTO : c); p.ey = p.esc;
      } else if (t === BRILLO) {
        p.x += p.vx * s; p.y += p.vy * s; p.ang += p.vang * s;
        p.px = p.x; p.py = p.y;
        u = p.edad / p.vida;
        if (u < 0.3) { r = u / 0.3 - 1; k = 1 + 2.2 * r * r * r + 1.2 * r * r; p.al = 1; }      /* crece con un respingo */
        else if (u < 0.6) { k = 1; p.al = 1; }
        else { r = (u - 0.6) / 0.4; k = 1 - 0.45 * r; p.al = 1 - r; }
        if (k < 0.02) k = 0.02;
        p.ex = p.ey = p.esc * k; p.rev = false;
      } else {
        p.px = p.x; p.py = p.y; p.ex = p.ey = p.esc; p.al = 1; p.rev = false;
      }
      p.ca = Math.cos(p.ang); p.sa = Math.sin(p.ang);
    }
    function alCuadro(dt) {
      var t0, s, j, k, p, q, antes, mov, hay, muere, fondo, izq, anchoV;
      if (destruido) return false;
      if (E.destruida) { pa.destruir(); return false; }
      t0 = ahora();
      if (!(dt > 0)) dt = 0;
      s = dt / 1000; antes = vivas; mov = !quieto();
      hay = lluvias.length ? llover(dt) : false;
      fondo = vista.y + vista.h + 16; izq = vista.x - 24; anchoV = vista.w + 48;
      k = 0;
      for (j = 0; j < vivas; j++) {
        p = ps[j];
        muere = !mov && p.tipo !== QUIETO;
        if (!muere) {
          if (p.retraso > 0) p.retraso -= dt;
          else {
            p.edad += dt;
            if (p.edad >= p.vida) muere = true;
            else {
              paso(p, s);
              if (p.tipo === LLUVIA) {
                if (p.y > fondo) muere = true;
                else if (p.px < izq) p.x += anchoV;
                else if (p.px > izq + anchoV) p.x -= anchoV;
              }
            }
          }
        }
        if (muere) { soltar(p); continue; }
        if (k !== j) { q = ps[k]; ps[k] = p; ps[j] = q; }      /* las vivas quedan juntas y en su orden */
        k++;
      }
      vivas = k;
      /* Mientras haya algo, la escena se redibuja; al morir la última, un cuadro limpio y a dormir. */
      if (antes > 0 || vivas > 0) { nodo.visible = vivas > 0; E.pedir(); }
      cuadros++;
      msSim = ahora() - t0;
      if (lotes.length) avisar();
      return !destruido && (vivas > 0 || lotes.length > 0 || hay);
    }

    /* ---------- Cada cuadro: dibujar (solo setTransform, globalAlpha y drawImage) ---------- */
    function dibujar(ctx, n) {
      var t0, a0, A, D, X, Y, j, p, S, sombras;
      if (!vivas) return;
      t0 = ahora();
      a0 = n.alfa;
      if (!(a0 > 0)) return;
      if (a0 > 1) a0 = 1;
      /* La transformación de la capa, sacada de la vista: px del lienzo por unidad, y dónde cae el (0, 0). */
      E.vista(n.capa, vista);
      A = E.lienzo.width / vista.w; D = E.lienzo.height / vista.h;
      X = (n.x - vista.x) * A; Y = (n.y - vista.y) * D;
      sombras = PP.ajustes.sombrasVivas !== false;
      if (sombras) {
        for (j = 0; j < vivas; j++) {
          p = ps[j]; S = p.s;
          if (!(p.al > 0) || !(p.ex > 0) || !S.sombra) continue;
          ctx.globalAlpha = a0 * p.al * ALFA_SOMBRA;
          ctx.setTransform(A * p.ca * p.ex, D * p.sa * p.ex, -A * p.sa * p.ey, D * p.ca * p.ey, A * (p.px + SOMBRA_DX * p.alt) + X, D * (p.py + SOMBRA_DY * p.alt) + Y);
          ctx.drawImage(S.sombra, S.sdx, S.sdy, S.sw, S.sh);
        }
      }
      for (j = 0; j < vivas; j++) {
        p = ps[j]; S = p.s;
        if (!(p.al > 0) || !(p.ex > 0)) continue;
        ctx.globalAlpha = a0 * p.al;
        ctx.setTransform(A * p.ca * p.ex, D * p.sa * p.ex, -A * p.sa * p.ey, D * p.ca * p.ey, A * p.px + X, D * p.py + Y);
        ctx.drawImage(p.rev ? S.dorso : S.cara, S.dx, S.dy, S.w, S.h);
      }
      msDibujo = ahora() - t0;
    }

    /* ---------- Parar, destruir, estado ---------- */
    /* Quita todo ya y apaga las lluvias. Los alTerminar pendientes se llaman en el cuadro siguiente. */
    pa.parar = function () {
      var j, habia = vivas > 0;
      if (destruido) return;
      for (j = 0; j < vivas; j++) soltar(ps[j]);
      vivas = 0;
      for (j = 0; j < lluvias.length; j++) { lluvias[j].activa = false; lluvias[j].mango.activa = false; lluvias[j].vivas = 0; }
      lluvias.length = 0;
      nodo.visible = false;
      if (habia) E.pedir();                    /* un cuadro limpio; sin nada que quitar, la escena no se redibuja */
      else if (lotes.length) PP.reloj.pedir();
    };
    /* Quita el nodo y la suscripción. No llama a ningún alTerminar. */
    pa.destruir = function () {
      var j;
      if (destruido) return;
      destruido = true;
      for (j = 0; j < vivas; j++) soltar(ps[j]);
      vivas = 0;
      for (j = 0; j < lluvias.length; j++) { lluvias[j].activa = false; lluvias[j].mango.activa = false; }
      lluvias.length = 0; lotes.length = 0;
      if (calienta) { try { calienta.cancelar(); } catch (e) { /* nada */ } calienta = null; }
      if (typeof quitarReloj === 'function') quitarReloj();
      PP.reloj.quitar(alCuadro);
      if (typeof quitarCalidad === 'function') { try { quitarCalidad(); } catch (e2) { /* nada */ } quitarCalidad = null; }
      if (nodo.escena === E && typeof nodo.quitar === 'function') nodo.quitar();
    };
    pa.estado = function () {
      var n = 0, j;
      for (j = 0; j < lluvias.length; j++) if (lluvias[j].activa) n++;
      return { vivas: vivas, max: max, lluvias: n, pendientes: lotes.length, emitidas: emitidas, recicladas: recicladas, cuadros: cuadros,
        msSim: msSim, msDibujo: msDibujo, variantes: tabla.n, destruido: destruido };
    };
    /* Deja hechas por tandas las variantes de esos colores y formas (por defecto, las de confeti, recortes y brillo). */
    pa.precalentar = function (op) {
      var lista = [], cs, fs, a, b;
      if (destruido || typeof PP.precalentar !== 'function') return null;
      op = op || {};
      function tarea(f, c) { return function () { variante(f, c); }; }
      function agregar(formas, colores) {
        for (a = 0; a < formas.length; a++) for (b = 0; b < colores.length; b++) if (esForma(formas[a]) && esColor(colores[b])) lista.push(tarea(formas[a], colores[b]));
      }
      cs = op.colores && op.colores.length ? op.colores : null; fs = op.formas && op.formas.length ? op.formas : null;
      if (cs || fs) agregar(fs || ['rect', 'tira', 'triangulo', 'circulo'], cs || PALETA);
      else { agregar(F_BRILLO, DORADO); if (!quieto()) agregar(['rect', 'tira', 'triangulo', 'circulo'], PALETA); }
      return PP.precalentar(lista, { alTerminar: op.alTerminar });
    };

    quitarReloj = PP.reloj.alCuadro(alCuadro, PP.reloj.ORDEN ? PP.reloj.ORDEN.particulas : 30);
    /* Si cambia la calidad, una lluvia dormida tiene que volver a mirar los ajustes. */
    if (PP.calidad && typeof PP.calidad.alCambiar === 'function') {
      try { quitarCalidad = PP.calidad.alCambiar(function () { if (!destruido && lluvias.length) PP.reloj.pedir(); }); } catch (e) { quitarCalidad = null; }
    }
    if (o.precalentar !== false && factor() > 0) calienta = pa.precalentar();
    pa.nodo = nodo; pa.escena = E; pa.max = max;
    return pa;
  };

  PP.particulas.paleta = PALETA.slice();
  PP.particulas.formas = ['rect', 'tira', 'triangulo', 'circulo', 'hoja', 'estrella'];
  /* Cuántas variantes (forma y color) hay hechas a la resolución en curso. */
  PP.particulas.variantes = function () { return tabla.n; };
})();
