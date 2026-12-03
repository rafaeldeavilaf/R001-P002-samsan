/* ============================================================
   SAMSAN — RASGOS DEL MOTOR DE PAPEL (assets/papel/rasgos.js)
   El catálogo de partes con que se arma un personaje (personaje.js): cabezas,
   pelos, orejas, torsos, extremidades, accesorios y cuerpos de objeto.
   Todas aceptan tamaño y colores, así que un rasgo sirve para muchos personajes.
   Contrato en docs/motor-papel.md, sección 3.13.

     var pz = PP.rasgos.hacer({ id: 'torsoRayas', color: '#4FA38A', color2: '#F2C14E', ancho: 88, alto: 84 });
     PP.rasgos.lista            { id: { grupo, hueso, z, ancho, alto, color, color2 } }  (cuello: sigue el cuello del torso)
     PP.rasgos.deGrupo('pelo')  -> ['peloCasquete', ...]
     PP.rasgos.tonos            los 12 tonos de piel del juego (los de assets/ui.js), del más claro al más oscuro
     PP.rasgos.peinados         { corto: ['peloCasquete'], trenzas: ['peloTrenzas', 'peloRaya'], ... }: piezas que van juntas
     El campo piel de un rasgo dice que va del color de la piel y con qué factor (la oreja, un poco más oscura).

   - id que no existe: null. Color que no es #rrggbb: el suyo por defecto. ancho y alto: entre 6 y 400.
   - Cada pieza va centrada en (0, 0). Los pelos y los gorros se centran en la cabeza y reciben SU ancho y alto.
   - sinClave: true no la guarda en la caché (el editor, mientras se arrastra un control).
   - Un grupo es el sitio donde va: cabeza, oreja, torso, brazo, mano, pierna y pie son del cuerpo de una persona;
     tronco, cuello, pata, orejas, hocico y cola, de un animal de cuatro patas; bulto, brazoC, manoC, piernaC y pieC, de una
     criatura o robot; objeto es el cuerpo de un objeto; pelo, gorro, cara, antena y adorno son extras que se cuelgan de un hueso.

   CONTENIDO INFANTIL: sin marcas, sin armas, nada que cuelgue del cuello como cuerda, nada largo con punta. El torso
   y las piernas van siempre con ropa pintada. Un rasgo nuevo pasa por la revisión infantil y por Rafael.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP || !PP.catalogo || !PP.catalogo.util) return;
  var U = PP.catalogo.util, DOS_PI = Math.PI * 2, tiene = Object.prototype.hasOwnProperty;
  var L = {}, HACER = {};
  var rr = U.rr, elipse = U.elipsePlana, mancha = U.mancha, surco = U.surco, poli = U.poli;

  function def(id, grupo, datos, fn) {
    datos.grupo = grupo;
    L[id] = datos; HACER[id] = fn;
  }
  function claro(g, w, h) { mancha(g, -w * 0.2, -h * 0.22, w * 0.24, h * 0.1, -0.6, 'rgba(255,255,255,.28)'); }
  function oscuro(g, x, y, w, h) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, y, w, h); }
  function luzLado(g, w, h) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-w / 2, -h / 2, w * 0.2, h); }
  function circulo(x, y, r) { return elipse(r, r, x, y, 28); }
  function alReves(p) { return p.slice().reverse(); }
  /* Superelipse: 2 es una elipse; más alto, más cuadrada. abajo ensancha la mitad de abajo. */
  function superelipse(w, h, n, abajo) {
    var p = [], k, a, c, s, x, y;
    for (k = 0; k < 64; k++) {
      a = k * DOS_PI / 64; c = Math.cos(a); s = Math.sin(a);
      x = (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), 2 / n) * w / 2; y = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), 2 / n) * h / 2;
      p.push([abajo ? x * (1 + abajo * (y / h)) : x, y]);
    }
    return p;
  }

  /* ================= Cabezas (color: piel; color2: mejillas) ================= */
  function cabeza(forma) {
    return function (p) {
      var w = p.w, h = p.h;
      return { forma: forma(w, h), recto: true, altura: 3, grosor: 3, encima: function (g) {
        mancha(g, -w * 0.2, -h * 0.215, w * 0.26, h * 0.1, -0.6, 'rgba(255,255,255,.28)');
        g.fillStyle = 'rgba(60,35,15,.07)'; poli(g, [[w * 0.14, -h], [w, -h], [w, h], [w * 0.07, h]]); g.fill();
        g.globalAlpha = 0.38;
        mancha(g, -w * 0.3, h * 0.165, w * 0.077, h * 0.043, 0, p.color2); mancha(g, w * 0.3, h * 0.165, w * 0.077, h * 0.043, 0, p.color2);
        g.globalAlpha = 1;
      } };
    };
  }
  var CAB = { hueso: 'cabeza', ancho: 168, alto: 208, color: '#E8CFA6', color2: '#D6645A', piel: 1 };
  function cab() { var r = {}, k; for (k in CAB) r[k] = CAB[k]; return r; }
  def('cabezaOvalo', 'cabeza', cab(), cabeza(function (w, h) { return elipse(w / 2, h / 2, 0, 0, 64); }));
  def('cabezaRedonda', 'cabeza', cab(), cabeza(function (w, h) { return superelipse(w, h, 2.5); }));
  def('cabezaCuadrada', 'cabeza', cab(), cabeza(function (w, h) { return superelipse(w, h, 4.2); }));
  def('cabezaPera', 'cabeza', cab(), cabeza(function (w, h) { return superelipse(w * 0.96, h, 2.3, 0.26); }));

  /* ================= Orejas ================= */
  def('orejaRedonda', 'oreja', { hueso: 'cabeza', ancho: 40, alto: 58, color: '#D9B88A', piel: 0.93 }, function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 32), recto: true, altura: 3, grosor: 3, encima: function (g) { g.globalAlpha = 0.16; mancha(g, 0, 0, p.w * 0.24, p.h * 0.3, 0, '#3A1E08'); g.globalAlpha = 1; } };
  });

  /* ================= Pelos (ancho y alto: los de la cabeza) ================= */
  /* Un casquete que sigue el contorno de arriba de la cabeza, con el borde de abajo dado por fleco(t), t de -1 a 1. */
  function casquete(w, h, sube, fleco) {
    /* Las sienes caen justo sobre el contorno, a la altura del borde de cada lado. */
    var p = [], k, t, a, rx = w / 2 + 3, ry = h / 2 + sube, ai = Math.asin(Math.max(-0.99, Math.min(0.6, fleco(-1) / ry))), ad = Math.asin(Math.max(-0.99, Math.min(0.6, fleco(1) / ry)));
    for (k = 0; k <= 30; k++) { a = Math.PI - ai + (Math.PI + ai + ad) * k / 30; p.push([rx * Math.cos(a), ry * Math.sin(a)]); }
    var x0 = -rx * Math.cos(ai), x1 = rx * Math.cos(ad);
    for (k = 1; k < 40; k++) { t = 1 - 2 * k / 40; p.push([x0 + (x1 - x0) * (t + 1) / 2, fleco(t)]); }
    return p;
  }
  function pelo() { return { hueso: 'cabeza', z: 12, ancho: 168, alto: 208, color: '#6A4630', cabeza: true }; }
  function mechones(g, w, h) {
    [-0.3, -0.14, 0.02, 0.18, 0.32].forEach(function (x, i) { surco(g, [[w * x, -h * 0.49], [w * x * 1.1, -h * (0.38 + 0.02 * (i % 2))]], 1.3); });
    mancha(g, -w * 0.2, -h * 0.44, w * 0.2, h * 0.035, -0.35, 'rgba(255,255,255,.22)');
  }
  def('peloCasquete', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w, p.h, 5, function (t) { return -p.h * 0.34 + p.h * 0.03 * Math.abs(Math.sin(t * Math.PI * 3)); }), recto: true, altura: 1, grosor: 2, encima: function (g) { mechones(g, p.w, p.h); } };
  });
  def('peloDeLado', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w, p.h, 8, function (t) { return -p.h * (0.36 - 0.075 * Math.pow((t + 1) / 2, 2) * 1.2) + p.h * 0.02 * Math.sin((t + 1) * 4); }), recto: true, altura: 1, grosor: 2, encima: function (g) { mechones(g, p.w, p.h); } };
  });
  def('peloPuntas', 'pelo', pelo(), function (p) {
    var f = [], k, n = 7, a, b, rx = p.w / 2, ry = p.h / 2;
    for (k = 0; k <= n; k++) {
      a = Math.PI * 1.13 + (Math.PI * 0.74) * k / n; b = a + Math.PI * 0.74 / n / 2;
      f.push([(rx + 3) * Math.cos(a), (ry + 4) * Math.sin(a)]);
      if (k < n) { f.push([(rx + 17) * Math.cos(b - 0.03), (ry + 24) * Math.sin(b - 0.03)]); f.push([(rx + 17) * Math.cos(b + 0.05), (ry + 24) * Math.sin(b + 0.05)]); }
    }
    for (k = 1; k < 24; k++) { a = 1 - 2 * k / 24; f.push([rx * 0.86 * a, -p.h * 0.34 + p.h * 0.025 * Math.cos(a * 14)]); }
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) { mechones(g, p.w, p.h); } };
  });
  def('peloRizos', 'pelo', pelo(), function (p) {
    /* Una media luna de bultos: el borde de afuera sobre la cabeza y el de adentro, el fleco. */
    var f = [], k, a, b, n = 90, rx = p.w / 2 + 6, ry = p.h / 2 + 8;
    for (k = 0; k <= n; k++) { a = Math.PI * 1.02 + Math.PI * 0.96 * k / n; b = 1 + 0.085 * Math.abs(Math.sin(k / n * Math.PI * 9)); f.push([rx * b * Math.cos(a), ry * b * Math.sin(a)]); }
    for (k = n; k >= 0; k--) { a = Math.PI * 1.02 + Math.PI * 0.96 * k / n; b = 0.82 - 0.06 * Math.abs(Math.sin(k / n * Math.PI * 7)); f.push([rx * b * Math.cos(a), Math.max(-p.h * 0.38, ry * b * Math.sin(a) * 0.8) ]); }
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) {
      for (k = 0; k < 9; k++) {
        a = Math.PI * (1.02 + 0.96 * (k + 0.5) / 9); var x = rx * 0.95 * Math.cos(a), y = ry * 0.95 * Math.sin(a), r = p.w * 0.06, c = [], q;
        for (q = 0; q <= 14; q++) { b = q / 14; c.push([x + r * (1 - 0.6 * b) * Math.cos(b * 7), y + r * (1 - 0.6 * b) * Math.sin(b * 7)]); }
        surco(g, c, 1.6);
      }
    } };
  });
  def('peloLargo', 'pelo', { hueso: 'cabeza', z: 4.5, ancho: 168, alto: 208, color: '#6A4630', cabeza: true }, function (p) {
    var f = casquete(p.w + 8, p.h, 10, function () { return 0; }).slice(0, 31), x = f[30][0] + 4, b = p.h * 0.56;
    f.push([x, 0], [x + 4, b * 0.7]);
    for (var k = 0; k <= 12; k++) f.push([x * (1 - 2 * k / 12), b + p.h * 0.035 * Math.cos(k * Math.PI)]);
    f.push([-x - 4, b * 0.7], [-x, 0]);
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { [-0.5, -0.4, 0.4, 0.5].forEach(function (q) { surco(g, [[p.w * q, 0], [p.w * q * 1.04, b * 0.9]], 1.4); }); } };
  });
  def('peloMonos', 'pelo', { hueso: 'cabeza', z: 4.6, ancho: 168, alto: 208, color: '#6A4630', cabeza: true }, function (p) {
    var R = p.w * 0.2, f = [circulo(-p.w * 0.44, -p.h * 0.4, R), circulo(p.w * 0.44, -p.h * 0.4, R)];
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { [-1, 1].forEach(function (s) { mancha(g, s * p.w * 0.44 - R * 0.3, -p.h * 0.4 - R * 0.35, R * 0.35, R * 0.2, -0.6, 'rgba(255,255,255,.25)'); }); } };
  });

  /* --- Más pelos (2 dic 2026). Los de z bajo van detrás de la cabeza y se combinan con uno de adelante: PP.rasgos.peinados. --- */
  function atras(z) { var r = pelo(); r.z = z || 4.5; return r; }
  function hebras(g, w, h, xs, y0, y1) { xs.forEach(function (x) { surco(g, [[w * x, h * y0], [w * x * 1.04, h * y1]], 1.4); }); }
  def('peloFleco', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w, p.h, 6, function (t) { return -p.h * (0.31 - 0.13 * Math.pow(Math.abs(t), 6)) + p.h * 0.008 * Math.cos(t * 26); }), recto: true, altura: 1, grosor: 2, encima: function (g) {
      hebras(g, p.w, p.h, [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3], -0.44, -0.33); mancha(g, -p.w * 0.16, -p.h * 0.43, p.w * 0.2, p.h * 0.03, -0.2, 'rgba(255,255,255,.22)');
    } };
  });
  def('peloRaya', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w, p.h, 6, function (t) { return -p.h * (0.43 - 0.24 * Math.pow(Math.abs(t), 1.3)); }), recto: true, altura: 1, grosor: 2, encima: function (g) {
      surco(g, [[0, -p.h * 0.53], [0, -p.h * 0.43]], 1.6);
      [-1, 1].forEach(function (s) { [0.12, 0.22, 0.32].forEach(function (x) { surco(g, [[s * p.w * x * 0.5, -p.h * 0.49], [s * p.w * x * 1.25, -p.h * (0.43 - x * 0.45)]], 1.3); }); });
    } };
  });
  def('peloRapado', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w - 4, p.h, 2, function (t) { return -p.h * (0.37 - 0.1 * Math.pow(Math.abs(t), 8)); }), recto: true, altura: 1, grosor: 1, encima: function (g) {
      var i, j; g.fillStyle = 'rgba(255,255,255,.14)';
      for (i = -7; i <= 7; i++) for (j = 0; j < 4; j++) { g.beginPath(); g.arc(p.w * (i + (j % 2) * 0.5) * 0.065, -p.h * (0.385 + j * 0.032), 1.5, 0, DOS_PI); g.fill(); }
    } };
  });
  def('peloTupe', 'pelo', pelo(), function (p) {
    var f = casquete(p.w, p.h, 6, function (t) { return -p.h * (0.35 - 0.1 * Math.pow(Math.abs(t), 6)); }).map(function (q) {
      if (q[1] > -p.h * 0.4) return q;
      var u = (q[0] / (p.w / 2) + 1) / 2; return [q[0] + p.w * 0.06 * u, q[1] - p.h * 0.13 * Math.sin(Math.PI * Math.pow(u, 1.5))];
    });
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) {
      [0, 1, 2].forEach(function (k) { surco(g, U.curva(function (t) { return [p.w * (-0.28 + 0.6 * t), -p.h * (0.42 + 0.05 * k + 0.07 * Math.sin(Math.PI * t))]; }, 12), 1.5); });
    } };
  });
  def('peloCresta', 'pelo', pelo(), function (p) {
    var f = [], k, t, n = 60;
    for (k = 0; k <= n; k++) { t = k / n * 2 - 1; f.push([p.w * 0.2 * t, -p.h * (0.43 + 0.2 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.018 * Math.abs(Math.sin(t * 8)))]); }
    for (k = n; k >= 0; k--) { t = k / n * 2 - 1; f.push([p.w * 0.2 * t, -p.h * 0.37 + p.h * 0.015 * Math.cos(t * 10)]); }
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) { hebras(g, p.w, p.h, [-0.12, -0.04, 0.04, 0.12], -0.58, -0.42); } };
  });
  def('peloLados', 'pelo', pelo(), function (p) {
    var f = [-1, 1].map(function (s) { var q = elipse(p.w * 0.09, p.h * 0.14, s * p.w * 0.46, -p.h * 0.18, 26, s * 0.16); return q; });
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) { [-1, 1].forEach(function (s) { surco(g, [[s * p.w * 0.45, -p.h * 0.27], [s * p.w * 0.47, -p.h * 0.1]], 1.4); }); } };
  });
  /* Un contorno de bultos alrededor de una elipse: afro y pompones. */
  function bultos(cx, cy, rx, ry, n, fuerza) {
    var f = [], k, a, b;
    for (k = 0; k < n * 12; k++) { a = k * DOS_PI / (n * 12); b = 1 + fuerza * Math.abs(Math.sin(a * n / 2)); f.push([cx + rx * b * Math.cos(a), cy + ry * b * Math.sin(a)]); }
    return f;
  }
  function rizitos(g, cx, cy, rx, ry, n, r) {
    for (var k = 0; k < n; k++) {
      var a = k * 2.4, d = Math.sqrt((k + 0.5) / n) * 0.88, c = [], q;
      for (q = 0; q <= 10; q++) c.push([cx + rx * d * Math.cos(a) + r * (1 - q / 16) * Math.cos(q * 0.6), cy + ry * d * Math.sin(a) + r * (1 - q / 16) * Math.sin(q * 0.6)]);
      surco(g, c, 1.4);
    }
  }
  def('peloNacimiento', 'pelo', pelo(), function (p) {
    return { forma: casquete(p.w, p.h, 7, function (t) { return -p.h * (0.37 - 0.17 * Math.pow(Math.abs(t), 5)) - p.h * 0.016 * Math.abs(Math.sin(t * 15)); }), recto: true, altura: 1, grosor: 1, encima: function (g) { rizitos(g, 0, -p.h * 0.45, p.w * 0.4, p.h * 0.07, 12, 5); } };
  });
  def('peloAfro', 'pelo', atras(4.6), function (p) {
    return { forma: bultos(0, -p.h * 0.18, p.w * 0.68, p.h * 0.5, 22, 0.06), recto: true, altura: 2, grosor: 2, encima: function (g) { rizitos(g, 0, -p.h * 0.18, p.w * 0.68, p.h * 0.5, 60, 7); } };
  });
  def('peloPompones', 'pelo', atras(4.6), function (p) {
    var f = [-1, 1].map(function (s) { return bultos(s * p.w * 0.46, -p.h * 0.4, p.w * 0.25, p.w * 0.25, 12, 0.08); });
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { [-1, 1].forEach(function (s) { rizitos(g, s * p.w * 0.46, -p.h * 0.4, p.w * 0.25, p.w * 0.25, 14, 5); }); } };
  });
  def('peloMono', 'pelo', atras(4.6), function (p) {
    return { forma: elipse(p.w * 0.24, p.w * 0.21, 0, -p.h * 0.56, 36), recto: true, altura: 2, grosor: 2, encima: function (g) { [-0.5, 0, 0.5].forEach(function (k) { surco(g, U.curva(function (t) { return [p.w * 0.2 * (2 * t - 1), -p.h * 0.56 + p.w * 0.12 * k - p.w * 0.06 * Math.sin(Math.PI * t)]; }, 10), 1.5); }); } };
  });
  def('peloCola', 'pelo', atras(4.6), function (p) {
    var eje = U.curva(function (t) { return [p.w * (0.1 + 0.62 * Math.sin(t * 1.75)), p.h * (-0.46 + 0.1 * Math.sin(t * 9) * 0.3 + 0.72 * t * t)]; }, 22);
    return { forma: U.cinta(eje, function (t) { return p.w * (0.14 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.9 - 0.06 * t); }), recto: true, altura: 2, grosor: 2, encima: function (g) { surco(g, eje.slice(5, 21), 1.6); } };
  });
  def('peloTrenzas', 'pelo', atras(9.8), function (p) {
    function trenza(s) {
      var izq = [], der = [], k, n = 60, t, x, r;
      for (k = 0; k <= n; k++) {
        t = k / n; x = s * p.w * (0.5 + 0.04 * Math.sin(t * 3)); r = p.w * 0.075 * (0.82 + 0.26 * Math.abs(Math.sin(t * Math.PI * 5))) * (t > 0.96 ? 0.75 : 1);
        der.push([x + r, p.h * (-0.2 + 0.86 * t)]); izq.unshift([x - r, p.h * (-0.2 + 0.86 * t)]);
      }
      return der.concat(izq);
    }
    return { forma: [trenza(-1), alReves(alReves(trenza(1)))], recto: true, altura: 2, grosor: 2, encima: function (g) {
      [-1, 1].forEach(function (s) { for (var k = 0; k < 5; k++) { var y = p.h * (-0.2 + 0.86 * (k + 0.5) / 5); surco(g, [[s * p.w * 0.46, y - 7], [s * p.w * 0.52, y], [s * p.w * 0.57, y - 7]], 1.5); } });
    } };
  });
  function melena(p, largo, onda, ancho) {
    var f = casquete(p.w + 8, p.h, 10, function () { return 0; }).slice(0, 31), x = f[30][0] + 4, k, t, n = 30, der = [], izq = [], y1 = p.h * largo;
    for (k = 1; k <= n; k++) { t = k / n; der.push([x * (1 + ancho * t) + p.w * onda * Math.sin(t * 10), y1 * t]); izq.unshift([-x * (1 + ancho * t) - p.w * onda * Math.sin(t * 10), y1 * t]); }
    var pie = []; for (k = 1; k < 24; k++) { t = k / 24; pie.push([der[n - 1][0] * (1 - 2 * t), y1 + p.h * 0.03 * Math.sin(t * Math.PI)]); }
    return f.concat(der, pie, izq);
  }
  def('peloBob', 'pelo', atras(4.5), function (p) {
    return { forma: melena(p, 0.36, 0, 0.06), recto: true, altura: 2, grosor: 2, encima: function (g) { hebras(g, p.w, p.h, [-0.54, -0.49, 0.49, 0.54], -0.1, 0.34); } };
  });
  def('peloOndas', 'pelo', atras(4.5), function (p) {
    return { forma: melena(p, 0.64, 0.035, 0.1), recto: true, altura: 2, grosor: 2, encima: function (g) {
      [-1, 1].forEach(function (s) { [0.49, 0.56].forEach(function (x) { surco(g, U.curva(function (t) { return [s * p.w * (x + 0.02 * Math.sin(t * 10)), p.h * (0.62 * t)]; }, 18), 1.5); }); });
    } };
  });

  /* ================= Torsos (color: tela; color2: detalle) ================= */
  function torso(forma, detalle) {
    return function (p) {
      return { forma: forma(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) {
        detalle(g, p.w, p.h, p);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-p.w * 0.6, -p.h * 0.6, p.w * 0.24, p.h * 1.2);
        g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(-p.w, p.h * 0.4, p.w * 2, p.h * 0.2);
      } };
    };
  }
  function cuadro(w, h) { return rr(w, h, Math.min(18, w * 0.3, h * 0.3)); }
  function campana(w, h) { var p = cuadro(w, h); return p.map(function (q) { return [q[0] * (1 + 0.34 * (q[1] / h + 0.5)), q[1]]; }); }
  function tor(c, c2) { return { hueso: 'torso', ancho: 88, alto: 84, color: c, color2: c2 }; }
  def('torsoCamisa', 'torso', tor('#4FA38A', '#F7EFDD'), torso(cuadro, function (g, w, h, p) {
    g.fillStyle = p.color2; poli(g, [[-w * 0.16, -h / 2], [w * 0.16, -h / 2], [0, -h * 0.26]]); g.fill();
    g.fillStyle = PP.oscurecer(p.color, 0.6); [-0.05, 0.19].forEach(function (y) { g.beginPath(); g.arc(0, h * y, 3.2, 0, DOS_PI); g.fill(); });
  }));
  def('torsoRayas', 'torso', tor('#F2C14E', '#C2453A'), torso(cuadro, function (g, w, h, p) {
    g.fillStyle = p.color2; for (var k = 0; k < 4; k++) g.fillRect(-w, -h / 2 + h * (0.1 + 0.25 * k), w * 2, h * 0.115);
  }));
  def('torsoPeto', 'torso', tor('#5B6C8F', '#F7EFDD'), torso(cuadro, function (g, w, h, p) {
    g.fillStyle = p.color2; g.fillRect(-w, -h, w * 2, h * 0.72);
    g.fillStyle = p.color; g.fillRect(-w * 0.28, -h * 0.24, w * 0.56, h); g.fillRect(-w * 0.26, -h * 0.5, w * 0.11, h * 0.4); g.fillRect(w * 0.15, -h * 0.5, w * 0.11, h * 0.4);
    /* El bolsillo: esquinas redondas abajo, una franja arriba y su costura. Crece poco con el torso. */
    var a = Math.min(w * 0.4, 46), b = Math.min(h * 0.3, 34), y = h * 0.02, r = Math.min(a, b) * 0.28, k, n = 5;
    g.fillStyle = PP.oscurecer(p.color, 0.86);
    poli(g, [[-a / 2, y], [a / 2, y], [a / 2, y + b - r], [a / 2 - r * 0.3, y + b - r * 0.3], [a / 2 - r, y + b], [-a / 2 + r, y + b], [-a / 2 + r * 0.3, y + b - r * 0.3], [-a / 2, y + b - r]]); g.fill();
    g.fillStyle = PP.oscurecer(p.color, 0.66); g.fillRect(-a / 2, y, a, b * 0.16);
    g.fillStyle = p.color2;
    for (k = 0; k < n; k++) g.fillRect(-a / 2 + a * (k + 0.5) / n - a * 0.05, y + b * 0.25, a * 0.1, 1.6);
  }));
  def('torsoEstrella', 'torso', tor('#7A5BA6', '#F2C14E'), torso(cuadro, function (g, w, h, p) {
    var e = PP.formas.estrella(Math.min(w, h) * 0.26, 5); g.fillStyle = p.color2; poli(g, e); g.fill();
  }));
  def('torsoVestido', 'torso', tor('#D9658A', '#F7EFDD'), torso(campana, function (g, w, h, p) {
    g.fillStyle = p.color2; g.fillRect(-w, h * 0.26, w * 2, h * 0.09);
    g.beginPath(); g.arc(0, -h * 0.5, w * 0.17, 0, DOS_PI); g.fill();
  }));

  /* ================= Brazos y piernas (color: piel; color2: tela) ================= */
  function tubo(w, h) { return rr(w, h, Math.min(18, w * 0.42, h * 0.3)); }
  function miembro(largoTela, banda) {
    return function (p) {
      return { forma: tubo(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) {
        g.fillStyle = p.color2; g.fillRect(-p.w, -p.h / 2 - 4, p.w * 2, p.h * largoTela + 4);
        if (largoTela < 1) oscuro(g, -p.w, -p.h / 2 + p.h * largoTela - 1, p.w * 2, 3);
        if (banda) { g.fillStyle = '#F7EFDD'; g.fillRect(-p.w, p.h * 0.28, p.w * 2, p.h * 0.1); g.fillRect(-p.w, p.h * 0.42, p.w * 2, p.h * 0.1); }
        luzLado(g, p.w, p.h + 8);
      } };
    };
  }
  def('brazoCorto', 'brazo', { hueso: 'brazo', ancho: 44, alto: 80, color: '#E3C79A', color2: '#4FA38A', piel: 1 }, miembro(0.38));
  def('brazoLargo', 'brazo', { hueso: 'brazo', ancho: 44, alto: 80, color: '#E3C79A', color2: '#4FA38A', piel: 1 }, miembro(0.94));
  def('piernaCorta', 'pierna', { hueso: 'pierna', ancho: 44, alto: 72, color: '#E3C79A', color2: '#5B6C8F', piel: 1 }, miembro(0.37));
  def('piernaLarga', 'pierna', { hueso: 'pierna', ancho: 44, alto: 72, color: '#E3C79A', color2: '#5B6C8F', piel: 1 }, miembro(1));
  def('piernaBermuda', 'pierna', { hueso: 'pierna', ancho: 44, alto: 72, color: '#E3C79A', color2: '#5B6C8F', piel: 1 }, miembro(0.6));
  def('piernaMedias', 'pierna', { hueso: 'pierna', ancho: 44, alto: 72, color: '#C2453A', color2: '#5B6C8F' }, miembro(0.37, true));

  /* ================= Manos y pies ================= */
  def('manoRedonda', 'mano', { hueso: 'mano', ancho: 44, alto: 44, color: '#EBD3AB', piel: 1 }, function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 28), recto: true, altura: 3, grosor: 3, encima: function (g) { mancha(g, -p.w * 0.16, -p.h * 0.2, p.w * 0.18, p.h * 0.09, -0.6, 'rgba(255,255,255,.55)'); } };
  });
  def('pieDescalzo', 'pie', { hueso: 'pie', ancho: 64, alto: 40, color: '#EBD3AB', piel: 1 }, function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 30), recto: true, altura: 3, grosor: 3, encima: function (g) {
      [-0.22, -0.08, 0.08, 0.22].forEach(function (x) { surco(g, [[p.w * x, p.h * 0.08], [p.w * x, p.h * 0.3]], 1.1); });
      mancha(g, -p.w * 0.16, -p.h * 0.2, p.w * 0.14, p.h * 0.1, -0.3, 'rgba(255,255,255,.5)');
    } };
  });
  def('zapato', 'pie', { hueso: 'pie', ancho: 64, alto: 40, color: '#C2453A', color2: '#F7EFDD' }, function (p) {
    return { forma: superelipse(p.w, p.h, 2.6), recto: true, altura: 3, grosor: 3, encima: function (g) {
      g.fillStyle = p.color2; g.fillRect(-p.w, p.h * 0.22, p.w * 2, p.h);
      [-0.16, 0, 0.16].forEach(function (x) { g.fillRect(p.w * x - 4, -p.h * 0.2, 8, 3.4); });
      mancha(g, -p.w * 0.2, -p.h * 0.26, p.w * 0.14, p.h * 0.08, -0.3, 'rgba(255,255,255,.45)');
    } };
  });
  def('bota', 'pie', { hueso: 'pie', ancho: 64, alto: 40, color: '#7A5630', color2: '#4A3118' }, function (p) {
    return { forma: rr(p.w, p.h, p.h * 0.42), recto: true, altura: 3, grosor: 3, encima: function (g) {
      g.fillStyle = p.color2; g.fillRect(-p.w, p.h * 0.28, p.w * 2, p.h);
      mancha(g, -p.w * 0.2, -p.h * 0.24, p.w * 0.16, p.h * 0.09, -0.3, 'rgba(255,255,255,.35)');
    } };
  });

  /* ================= Gorros (ancho y alto: los de la cabeza) ================= */
  function gorro(c, c2) { return { hueso: 'cabeza', z: 14, ancho: 168, alto: 208, color: c, color2: c2, cabeza: true }; }
  def('gorra', 'gorro', gorro('#3E6FA8', '#F2C14E'), function (p) {
    /* La copa y la visera, que asoma hacia la derecha con la punta redonda. */
    var f = casquete(p.w, p.h, 12, function () { return -p.h * 0.31; }), v = rr(p.w * 0.72, p.h * 0.072, p.h * 0.034).map(function (q) { return [q[0] + p.w * 0.24, q[1] - p.h * 0.32 + p.h * 0.02 * Math.pow((q[0] + p.w * 0.1) / (p.w * 0.36), 2)]; });
    return { forma: [f, v], recto: true, altura: 2, grosor: 2, encima: function (g) {
      g.fillStyle = p.color2; g.beginPath(); g.arc(0, -p.h * 0.46, p.w * 0.06, 0, DOS_PI); g.fill();
      mancha(g, -p.w * 0.22, -p.h * 0.45, p.w * 0.12, p.h * 0.03, -0.5, 'rgba(255,255,255,.3)');
    } };
  });
  def('gorroLana', 'gorro', gorro('#C2453A', '#F7EFDD'), function (p) {
    var f = casquete(p.w, p.h, 16, function () { return -p.h * 0.3; }), R = p.w * 0.12;
    return { forma: [f, circulo(0, -p.h / 2 - 16 - R * 0.75, R), rr(p.w * 0.97, p.h * 0.1, p.h * 0.045).map(function (q) { return [q[0], q[1] - p.h * 0.33]; })], recto: true, altura: 2, grosor: 2, encima: function (g) {
      g.fillStyle = p.color2; g.fillRect(-p.w, -p.h * 0.38, p.w * 2, p.h * 0.1);
      g.beginPath(); g.arc(0, -p.h / 2 - 16 - R * 0.75, R + 1, 0, DOS_PI); g.fill();
      for (var k = -6; k <= 6; k++) surco(g, [[k * p.w * 0.075, -p.h * 0.375], [k * p.w * 0.075, -p.h * 0.285]], 1.2);
    } };
  });
  def('corona', 'gorro', gorro('#F2C14E', '#C2453A'), function (p) {
    var w = p.w * 0.62, y1 = -p.h * 0.4, h = p.h * 0.17, f = [[-w / 2, y1], [-w / 2 - 4, y1 - h * 0.86], [-w / 4, y1 - h * 0.45], [-4, y1 - h], [4, y1 - h], [w / 4, y1 - h * 0.45], [w / 2 + 4, y1 - h * 0.86], [w / 2, y1]];
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; [-0.3, 0, 0.3].forEach(function (x) { g.beginPath(); g.arc(w * x, y1 - h * 0.2, 5, 0, DOS_PI); g.fill(); }); } };
  });
  def('lazo', 'gorro', gorro('#D9658A', '#F7EFDD'), function (p) {
    var R = p.w * 0.13, y = -p.h * 0.47, x = p.w * 0.2;
    return { forma: [elipse(R, R * 0.72, x - R * 0.95, y, 26, 0.3), elipse(R, R * 0.72, x + R * 0.95, y, 26, -0.3), circulo(x, y, R * 0.42)], recto: true, altura: 2, grosor: 2, encima: function (g) {
      g.fillStyle = 'rgba(255,255,255,.35)'; [-1, 1].forEach(function (s) { g.beginPath(); g.arc(x + s * R * 1.1, y - R * 0.2, R * 0.18, 0, DOS_PI); g.fill(); });
      g.fillStyle = p.color2; g.beginPath(); g.arc(x, y, R * 0.36, 0, DOS_PI); g.fill();
    } };
  });

  /* ================= Cara: van sobre los ojos (origen: el punto medio entre los ojos) ================= */
  def('lentesRedondos', 'cara', { hueso: 'cara', z: 13.5, ancho: 132, alto: 56, color: '#2F4858' }, function (p) {
    var R = p.h / 2, s = p.w / 2 - R, gr = Math.max(4, R * 0.2), f = [];
    [-1, 1].forEach(function (q) { f.push(circulo(q * s, 0, R)); f.push(alReves(circulo(q * s, 0, R - gr))); });
    f.push(rr(Math.max(8, 2 * (s - R) + 8), gr, gr * 0.45));
    return { forma: f, recto: true, altura: 1, grosor: 1 };
  });
  def('lentesCuadrados', 'cara', { hueso: 'cara', z: 13.5, ancho: 132, alto: 50, color: '#8A3B2E' }, function (p) {
    var h = p.h, w = p.w * 0.44, s = p.w / 2 - w / 2, gr = 6, f = [];
    [-1, 1].forEach(function (q) {
      function corre(pts) { return pts.map(function (v) { return [v[0] + q * s, v[1]]; }); }
      f.push(corre(rr(w, h, 12))); f.push(alReves(corre(rr(w - gr * 2, h - gr * 2, 8))));
    });
    f.push(rr(Math.max(8, 2 * (s - w / 2) + 8), gr, 2.6));
    return { forma: f, recto: true, altura: 1, grosor: 1 };
  });

  /* Picos de ave (2 dic 2026, para las gallinas y los patos de Science Y2): van bajo los ojos, con la boca encima (z menor que la cara). */
  def('pico', 'cara', { hueso: 'cara', z: 12.5, ancho: 58, alto: 44, color: '#F2A93B' }, function (p) {
    return { forma: U.curva(function (t) { var a = t * DOS_PI; return [p.w / 2 * Math.cos(a), p.h / 2 * Math.sin(a) * (Math.sin(a) > 0 ? 1 : 0.8)]; }, 48), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = 'rgba(90,45,0,.55)'; [-1, 1].forEach(function (q) { g.beginPath(); g.arc(q * p.w * 0.1, -p.h * 0.22, 2, 0, DOS_PI); g.fill(); }); } };
  });
  def('picoPato', 'cara', { hueso: 'cara', z: 12.5, ancho: 88, alto: 42, color: '#F29B38' }, function (p) {
    return { forma: superelipse(p.w, p.h, 2.6), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = 'rgba(90,45,0,.55)'; [-1, 1].forEach(function (q) { g.beginPath(); g.arc(q * p.w * 0.1, -p.h * 0.22, 2.2, 0, DOS_PI); g.fill(); }); } };
  });

  /* ================= Adornos (se cuelgan de cualquier hueso) ================= */
  def('bufanda', 'adorno', { hueso: 'torso', z: 9.6, ancho: 92, alto: 24, color: '#C2453A', color2: '#F7EFDD', cuello: true }, function (p) {
    var w = p.w / 2, h = p.h / 2, r = h * 0.7;
    return { forma: [[-w, -h + r], [-w + r * 0.3, -h + r * 0.3], [-w + r, -h], [w - r, -h], [w - r * 0.3, -h + r * 0.3], [w, -h + r], [w, h - r], [w - r * 0.3, h - r * 0.3], [w * 0.74, h], [w * 0.74, h * 3.1], [w * 0.68, h * 3.3],
      [w * 0.3, h * 3.3], [w * 0.24, h * 3.1], [w * 0.24, h], [-w + r, h], [-w + r * 0.3, h - r * 0.3], [-w, h - r]], recto: true, altura: 2, grosor: 2, encima: function (g) {
      g.fillStyle = p.color2; [-0.36, -0.12, 0.12].forEach(function (x) { g.fillRect(p.w * x, -p.h, 6, p.h * 1.55); }); g.fillRect(p.w * 0.1, p.h * 1.2, p.w * 0.3, 6);
    } };
  });
  def('flor', 'adorno', { hueso: 'cabeza', z: 14.5, ancho: 46, alto: 46, color: '#D9658A', color2: '#F2C14E' }, function (p) {
    var f = [], k, R = p.w * 0.27;
    for (k = 0; k < 5; k++) f.push([R * Math.cos(k * DOS_PI / 5 - 1.57), R * Math.sin(k * DOS_PI / 5 - 1.57), p.w * 0.22]);
    return { forma: U.union(f, 80), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; g.beginPath(); g.arc(0, 0, p.w * 0.17, 0, DOS_PI); g.fill(); } };
  });
  def('estrella', 'adorno', { hueso: 'torso', z: 5.5, ancho: 36, alto: 36, color: '#F2C14E' }, function (p) {
    return { forma: PP.formas.estrella(p.w / 2, 5), recto: true, altura: 1, grosor: 2 };
  });
  def('boton', 'adorno', { hueso: 'torso', z: 5.5, ancho: 18, alto: 18, color: '#C99A3A' }, function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 24), recto: true, altura: 1, grosor: 1, encima: function (g) { g.fillStyle = 'rgba(0,0,0,.35)'; [-1, 1].forEach(function (s) { g.beginPath(); g.arc(s * p.w * 0.14, 0, p.w * 0.08, 0, DOS_PI); g.fill(); }); } };
  });

  /* ================= Cuerpos de objeto (color y color2) ================= */
  function obj(w, h, c, c2) { return { hueso: 'cuerpo', ancho: w, alto: h, color: c, color2: c2 }; }
  def('pelota', 'objeto', obj(172, 172, '#E58A3C', '#F6C95B'), function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 72), recto: true, altura: 3, grosor: 2, encima: function (g) {
      mancha(g, 0, -p.h * 0.56, p.w * 0.54, p.h * 0.22, 0, p.color2); claro(g, p.w, p.h);
    } };
  });
  def('roca', 'objeto', obj(190, 150, '#9A9086', '#7C746C'), function (p) {
    var f = superelipse(p.w, p.h, 2.5).map(function (q, i) { var k = 1 + 0.035 * Math.sin(i * DOS_PI * 5 / 64) + 0.022 * Math.sin(i * DOS_PI * 3 / 64 + 1); return [q[0] * k, q[1] * k]; });
    return { forma: f, recto: true, altura: 3, grosor: 3, encima: function (g) {
      [[0.3, 0.3, 0.12], [-0.34, 0.26, 0.09], [0.36, -0.26, 0.08]].forEach(function (q) { mancha(g, p.w * q[0], p.h * q[1], p.w * q[2], p.h * q[2] * 0.7, 0, p.color2); });
      claro(g, p.w, p.h);
    } };
  });
  def('nube', 'objeto', obj(230, 150, '#F4F7FA', '#C9D8E6'), function (p) {
    var f = U.union([[-64, 18, 48], [64, 18, 48], [-26, -22, 52], [30, -16, 50], [0, 24, 50]], 96).map(function (q) { return [q[0] * p.w / 230, q[1] * p.h / 150]; });
    return { forma: f, recto: true, altura: 3, grosor: 2, encima: function (g) { mancha(g, 0, p.h * 0.5, p.w * 0.5, p.h * 0.1, 0, p.color2); } };
  });
  def('caja', 'objeto', obj(170, 160, '#C99A63', '#E8CFA6'), function (p) {
    return { forma: rr(p.w, p.h, 12), recto: true, altura: 3, grosor: 4, carton: true, encima: function (g) {
      g.fillStyle = p.color2; g.fillRect(-p.w * 0.1, -p.h, p.w * 0.2, p.h * 0.7);
    } };
  });
  def('estrellon', 'objeto', obj(230, 220, '#F2C14E', '#E0A030'), function (p) {
    var f = [], k, a, r, n = 80;
    for (k = 0; k < n; k++) { a = k * DOS_PI / n - Math.PI / 2; r = 0.82 + 0.18 * Math.cos(5 * (a + Math.PI / 2)); f.push([p.w / 2 * r * Math.cos(a), p.h / 2 * r * Math.sin(a)]); }
    return { forma: f, recto: true, altura: 3, grosor: 2, encima: function (g) { claro(g, p.w, p.h); } };
  });

  /* ================= ETAPA 5 (2 dic 2026): animal de cuatro patas =================
     piel: va del color principal del animal (d.piel). piel2: su color2 va del segundo color (d.piel2);
     piel2: 'color' lo pone como color principal (el hocico). */
  function bezier(a, b, c, n) { return U.curva(function (t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; }, n || 24); }
  function escalar(pts, w, h) { return pts.map(function (q) { return [q[0] * w, q[1] * h]; }); }
  function tronco(forma, detalle) {
    return function (p) {
      return { forma: forma(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) {
        mancha(g, 0, p.h * 0.52, p.w * 0.4, p.h * 0.17, 0, p.color2);
        if (detalle) detalle(g, p.w, p.h, p);
        mancha(g, -p.w * 0.16, -p.h * 0.32, p.w * 0.24, p.h * 0.07, -0.08, 'rgba(255,255,255,.28)');
      } };
    };
  }
  function tro() { return { hueso: 'cuerpo', ancho: 190, alto: 98, color: '#D1A25E', color2: '#F3E2C0', piel: 1, piel2: 1 }; }
  function lomo(w, h) { return superelipse(w, h, 3.2); }
  def('troncoLiso', 'tronco', tro(), tronco(lomo));
  def('troncoManchas', 'tronco', tro(), tronco(lomo, function (g, w, h, p) {
    [[-0.32, -0.16, 0.12, 0.2], [-0.04, -0.3, 0.1, 0.14], [-0.14, 0.14, 0.08, 0.13], [0.24, -0.1, 0.09, 0.15]].forEach(function (q) { mancha(g, w * q[0], h * q[1], w * q[2], h * q[3], 0.2, p.color2); });
  }));
  def('troncoRayas', 'tronco', tro(), tronco(lomo, function (g, w, h, p) {
    g.fillStyle = PP.oscurecer(p.color, 0.62);
    [-0.36, -0.2, -0.04, 0.12].forEach(function (x) { poli(g, [[w * (x - 0.035), -h], [w * (x + 0.035), -h], [w * (x + 0.02), -h * 0.12], [w * x, -h * 0.02], [w * (x - 0.02), -h * 0.12]]); g.fill(); });
  }));
  def('troncoLana', 'tronco', tro(), tronco(function (w, h) { return bultos(0, 0, w * 0.47, h * 0.46, 16, 0.07); }, function (g, w, h) { rizitos(g, 0, -h * 0.06, w * 0.42, h * 0.36, 20, Math.min(w, h) * 0.06); }));
  def('cuelloLiso', 'cuello', { hueso: 'cuello', ancho: 62, alto: 70, color: '#D1A25E', piel: 1 }, function (p) {
    return { forma: rr(p.w, p.h, Math.min(18, p.w * 0.3, p.h * 0.3)), recto: true, altura: 2, grosor: 2, encima: function (g) { luzLado(g, p.w, p.h); } };
  });

  function pata(pie) {
    return function (p) {
      /* La pierna y, abajo, el pie un poco más ancho que asoma hacia delante (la derecha). */
      var w = p.w, h = p.h, a = w * 0.42, f = [], k, t, y = h / 2 - w * 0.5;
      for (k = 0; k <= 16; k++) { t = Math.PI + Math.PI * k / 16; f.push([a * Math.cos(t), -h / 2 + a + a * Math.sin(t)]); }
      f.push([a, y]);
      for (k = 0; k <= 12; k++) { t = -Math.PI / 2 + Math.PI * k / 12; f.push([a * 0.75 + w * 0.28 * Math.cos(t) * 1.1, h / 2 - w * 0.25 + w * 0.25 * Math.sin(t)]); }
      for (k = 0; k <= 8; k++) { t = Math.PI / 2 + Math.PI / 2 * k / 8; f.push([-a * 0.6 + a * 0.4 * Math.cos(t), h / 2 - w * 0.2 + w * 0.2 * Math.sin(t)]); }
      return { forma: f, recto: true, altura: 3, grosor: 3, encima: function (g) { pie(g, w, h, p); luzLado(g, w * 0.84, h + 8); } };
    };
  }
  function pat() { return { hueso: 'pataDel', ancho: 34, alto: 106, color: '#D1A25E', color2: '#F3E2C0', piel: 1, piel2: 1 }; }
  def('pataSuave', 'pata', pat(), pata(function (g, w, h, p) { g.fillStyle = PP.oscurecer(p.color, 0.8); g.fillRect(-w, h / 2 - w * 0.56, w * 2, w); [0.12, 0.34].forEach(function (x) { surco(g, [[w * x, h / 2 - w * 0.3], [w * x, h / 2 - w * 0.06]], 1.3); }); }));
  def('pataCalcetin', 'pata', pat(), pata(function (g, w, h, p) { g.fillStyle = p.color2; g.fillRect(-w, h / 2 - w * 0.95, w * 2, w * 1.2); [0.12, 0.34].forEach(function (x) { surco(g, [[w * x, h / 2 - w * 0.3], [w * x, h / 2 - w * 0.06]], 1.3); }); }));
  def('pataPezuna', 'pata', pat(), pata(function (g, w, h) { g.fillStyle = '#4A3426'; g.fillRect(-w, h / 2 - w * 0.48, w * 2, w); surco(g, [[w * 0.22, h / 2 - w * 0.4], [w * 0.22, h / 2]], 1.6); }));

  /* Orejas: centradas; base 1 = se pegan por abajo, -1 = por arriba (cuelgan). sitio: dónde, en fracciones de la cabeza. */
  function ore(w, h, base, sitio, giro, delante) { return { hueso: 'cabeza', ancho: w, alto: h, color: '#D1A25E', color2: '#E9A79A', piel: base < 0 ? 0.8 : 0.96, base: base, sitio: sitio, giro: giro, delante: !!delante }; }
  function punta(w, h, n) { return U.curva(function (t) { var k = 2 * t - 1; return [k * w / 2, h / 2 - h * (1 - Math.pow(Math.abs(k), n || 1.45))]; }, 40); }
  def('orejaPunta', 'orejas', ore(50, 56, 1, [0.3, -0.3], 0.3), function (p) {
    return { forma: punta(p.w, p.h), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; poli(g, punta(p.w * 0.56, p.h * 0.66)); g.fill(); } };
  });
  def('orejaOso', 'orejas', ore(50, 50, 1, [0.3, -0.28], 0.5), function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 32), recto: true, altura: 2, grosor: 2, encima: function (g) { mancha(g, 0, p.h * 0.04, p.w * 0.28, p.h * 0.28, 0, p.color2); } };
  });
  def('orejaLarga', 'orejas', ore(38, 100, 1, [0.2, -0.36], 0.16), function (p) {
    /* Punta redonda arriba y base recta; el color de adentro llega hasta la base. */
    return { forma: punta(p.w, p.h, 2.8), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; poli(g, punta(p.w * 0.5, p.h * 0.74, 2.8).map(function (q) { return [q[0], q[1] + p.h * 0.14]; })); g.fill(); } };
  });
  def('orejaCaida', 'orejas', ore(46, 84, -1, [0.4, -0.3], -0.22, true), function (p) {
    return { forma: superelipse(p.w * 0.84, p.h, 2.4, 0.3), recto: true, altura: 2, grosor: 2, encima: function (g) { mancha(g, -p.w * 0.1, -p.h * 0.2, p.w * 0.12, p.h * 0.14, 0, 'rgba(255,255,255,.18)'); } };
  });

  /* Hocicos: y, dónde va su centro desde la línea de los ojos; boca, a qué altura va la boca (medidas de la cara). */
  function hoc(w, h, y, boca) { return { hueso: 'cabeza', ancho: w, alto: h, color: '#F3E2C0', color2: '#3A2A22', piel2: 'color', y: y, boca: boca }; }
  function narizota(g, x, y, rx, ry, c) { mancha(g, x, y, rx, ry, 0, c); mancha(g, x - rx * 0.3, y - ry * 0.4, rx * 0.3, ry * 0.22, -0.3, 'rgba(255,255,255,.5)'); }
  def('hocicoRedondo', 'hocico', hoc(92, 72, 56, 67), function (p) {
    return { forma: superelipse(p.w, p.h, 2.3), recto: true, altura: 2, grosor: 2, encima: function (g) { narizota(g, 0, -p.h * 0.26, p.w * 0.16, p.h * 0.14, p.color2); } };
  });
  def('hocicoGato', 'hocico', hoc(88, 56, 56, 68), function (p) {
    return { forma: U.union([[-p.w * 0.2, p.h * 0.02, p.h * 0.42], [p.w * 0.2, p.h * 0.02, p.h * 0.42], [0, p.h * 0.08, p.h * 0.4]], 80), recto: true, altura: 2, grosor: 2, encima: function (g) {
      narizota(g, 0, -p.h * 0.24, p.w * 0.1, p.h * 0.13, p.color2);
      g.fillStyle = 'rgba(60,40,30,.5)'; [-1, 1].forEach(function (s) { [[0.28, 0], [0.34, 0.12], [0.27, 0.2]].forEach(function (q) { g.beginPath(); g.arc(s * p.w * q[0], p.h * q[1], 1.7, 0, DOS_PI); g.fill(); }); });
    } };
  });
  def('hocicoCerdo', 'hocico', hoc(72, 50, 38, 74), function (p) {
    return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 40), recto: true, altura: 3, grosor: 3, encima: function (g) { [-1, 1].forEach(function (s) { mancha(g, s * p.w * 0.18, 0, p.w * 0.075, p.h * 0.17, 0, p.color2); }); } };
  });
  def('hocicoLargo', 'hocico', hoc(116, 84, 60, 72), function (p) {
    return { forma: superelipse(p.w, p.h, 2.8), recto: true, altura: 2, grosor: 2, encima: function (g) { [-1, 1].forEach(function (s) { mancha(g, s * p.w * 0.24, -p.h * 0.18, p.w * 0.055, p.h * 0.1, s * 0.3, p.color2); }); } };
  });

  /* Colas: raiz, el punto de la pieza (en fracciones) que se mete en el cuerpo. Van hacia la izquierda: el animal mira a la derecha. */
  function col(w, h, raiz) { return { hueso: 'cuerpo', ancho: w, alto: h, color: '#D1A25E', color2: '#F3E2C0', piel: 0.95, piel2: 1, raiz: raiz }; }
  def('colaLarga', 'cola', col(96, 112, [0.4, 0.36]), function (p) {
    var eje = bezier([p.w * 0.43, p.h * 0.36], [-p.w * 0.62, p.h * 0.5], [-p.w * 0.28, -p.h * 0.4]), q = Math.min(p.w, p.h);
    return { forma: U.cinta(eje, function (t) { return q * (0.22 - 0.04 * t); }), recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; g.fillRect(-p.w, -p.h, p.w * 2, p.h * 0.72); } };
  });
  def('colaEsponja', 'cola', col(120, 116, [0.38, 0.34]), function (p) {
    var eje = bezier([p.w * 0.42, p.h * 0.34], [-p.w * 0.42, p.h * 0.5], [-p.w * 0.16, -p.h * 0.4]), q = Math.min(p.w, p.h);
    return { forma: U.cinta(eje, function (t) { return q * (0.16 + 0.34 * Math.sin(Math.PI * Math.pow(t, 0.85))); }), recto: true, altura: 2, grosor: 2, encima: function (g) {
      mancha(g, -p.w * 0.17, -p.h * 0.38, p.w * 0.24, p.h * 0.2, 0.2, p.color2);
      surco(g, eje.slice(6, 18), 1.5);
    } };
  });
  def('colaCorta', 'cola', col(50, 50, [0.26, 0.1]), function (p) {
    return { forma: bultos(0, 0, p.w * 0.44, p.h * 0.44, 9, 0.12), recto: true, altura: 2, grosor: 2, encima: function (g) { rizitos(g, 0, 0, p.w * 0.36, p.h * 0.36, 6, p.w * 0.1); } };
  });
  def('colaRizo', 'cola', col(56, 48, [0.4, 0.2]), function (p) {
    var R = p.h * 0.42, x = -p.w * 0.12;
    return { forma: [circulo(x, -p.h * 0.06, R), alReves(circulo(x, -p.h * 0.06, R * 0.5)), rr(p.w * 0.44, p.h * 0.22, p.h * 0.1).map(function (q) { return [q[0] + p.w * 0.26, q[1] + p.h * 0.2]; })], recto: true, altura: 2, grosor: 2 };
  });
  def('colaCrin', 'cola', col(92, 112, [0.36, -0.34]), function (p) {
    var eje = bezier([p.w * 0.42, -p.h * 0.36], [-p.w * 0.36, -p.h * 0.46], [-p.w * 0.16, p.h * 0.42]), q = Math.min(p.w, p.h);
    return { forma: U.cinta(eje, function (t) { return q * (0.2 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.06 * t); }), recto: true, altura: 2, grosor: 2, encima: function (g) { surco(g, eje.slice(5, 22), 1.6); surco(g, eje.slice(8, 23).map(function (v) { return [v[0] + q * 0.09, v[1]]; }), 1.3); } };
  });

  /* ================= ETAPA 5: criatura o robot =================
     hombro y cadera: por dónde salen brazos y piernas, en fracciones del cuerpo. cara: a qué altura van los ojos. */
  function bul(d) { d.hueso = 'cuerpo'; d.ancho = 176; d.alto = 176; d.piel = 1; d.piel2 = 1; d.hombro = d.hombro || [0.47, 0.12]; d.cara = d.cara === undefined ? -0.12 : d.cara; return d; }
  def('bultoHuevo', 'bulto', bul({ color: '#5FB49C', color2: '#F2E7B8' }), function (p) {
    return { forma: superelipse(p.w * 0.94, p.h, 2.2, 0.14), recto: true, altura: 3, grosor: 3, encima: function (g) { mancha(g, 0, p.h * 0.4, p.w * 0.3, p.h * 0.17, 0, p.color2); claro(g, p.w, p.h); } };
  });
  def('bultoCojin', 'bulto', bul({ color: '#7A8FD0', color2: '#F2E7B8' }), function (p) {
    return { forma: superelipse(p.w, p.h, 3.4), recto: true, altura: 3, grosor: 3, encima: function (g) {
      [[-0.36, -0.36, 0.05], [0.38, -0.3, 0.04], [0.36, 0.38, 0.06], [-0.38, 0.36, 0.045]].forEach(function (q) { mancha(g, p.w * q[0], p.h * q[1], p.w * q[2], p.h * q[2], 0, p.color2); }); claro(g, p.w, p.h);
    } };
  });
  def('bultoPeludo', 'bulto', bul({ color: '#B06AA8', color2: '#F2C14E' }), function (p) {
    return { forma: bultos(0, 0, p.w * 0.46, p.h * 0.46, 18, 0.09), recto: true, altura: 3, grosor: 3, encima: function (g) {
      [[-0.3, -0.34], [0, -0.4], [0.3, -0.34], [-0.36, 0.2], [0.36, 0.2], [-0.2, 0.38], [0.2, 0.38]].forEach(function (q) { surco(g, U.curva(function (t) { return [p.w * q[0] + p.w * 0.05 * (2 * t - 1), p.h * q[1] + p.h * 0.03 * Math.sin(Math.PI * t)]; }, 8), 1.8); });
    } };
  });
  def('bultoFantasma', 'bulto', bul({ color: '#EDEBF6', color2: '#C9C4E6', hombro: [0.46, 0.14] }), function (p) {
    var f = [], k, t, n = 80;
    for (k = 0; k <= n; k++) { t = Math.PI + Math.PI * k / n; f.push([p.w / 2 * Math.cos(t), -p.h * 0.5 + p.h * 0.45 + p.h * 0.45 * Math.sin(t)]); }
    for (k = 0; k <= n; k++) { t = k / n; f.push([p.w / 2 * (1 - 2 * t), p.h * 0.45 - p.h * 0.05 * Math.cos(t * DOS_PI * 4)]); }
    return { forma: f, recto: true, altura: 3, grosor: 3, encima: function (g) { mancha(g, 0, p.h * 0.5, p.w * 0.6, p.h * 0.08, 0, p.color2); claro(g, p.w, p.h); } };
  });
  def('bultoRobot', 'bulto', bul({ color: '#8FA3B5', color2: '#DCE9EF', cara: -0.1, pantalla: true }), function (p) {
    var w = p.w, h = p.h;
    return { forma: rr(w, h, Math.min(w, h) * 0.14), recto: true, altura: 3, grosor: 3, carton: true, encima: function (g) {
      g.fillStyle = p.color2; poli(g, rr(w * 0.84, h * 0.78, Math.min(w, h) * 0.1).map(function (q) { return [q[0], q[1] - h * 0.03]; })); g.fill();
      g.fillStyle = PP.oscurecer(p.color, 0.62);
      [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]].forEach(function (q) { g.beginPath(); g.arc(w * q[0], h * q[1], Math.min(w, h) * 0.022, 0, DOS_PI); g.fill(); });
      [-0.12, 0, 0.12].forEach(function (x) { g.fillRect(w * x - w * 0.03, h * 0.385, w * 0.06, h * 0.035); });
    } };
  });
  /* Bebé envuelto (2 dic 2026, Science Y2): color, la manta; color2, la piel. La cara va sobre la piel (pantalla). */
  def('bultoManta', 'bulto', bul({ color: '#F2C14E', color2: '#B87A4A', cara: -0.2, pantalla: true, hombro: [0.4, 0.1] }), function (p) {
    var w = p.w, h = p.h;
    return { forma: U.curva(function (t) { var a = t * DOS_PI, y = Math.sin(a); return [w / 2 * Math.cos(a) * (y > 0 ? 1 - 0.3 * y * y : 1), h / 2 * y]; }, 72), recto: true, altura: 3, grosor: 3, encima: function (g) {
      mancha(g, 0, -h * 0.17, w * 0.37, h * 0.27, 0, p.color2);
      mancha(g, -w * 0.1, -h * 0.3, w * 0.12, h * 0.04, -0.5, 'rgba(255,255,255,.25)');
      g.fillStyle = PP.oscurecer(p.color2, 0.34); g.beginPath(); g.arc(-w * 0.03, -h * 0.41, w * 0.035, 0, DOS_PI); g.arc(w * 0.03, -h * 0.425, w * 0.04, 0, DOS_PI); g.fill();
      surco(g, [[-w * 0.46, h * 0.02], [-w * 0.1, h * 0.2], [w * 0.28, h * 0.4]], 2); surco(g, [[w * 0.46, h * 0.02], [w * 0.16, h * 0.16], [0, h * 0.24]], 2);
    } };
  });
  def('bultoLata', 'bulto', bul({ color: '#D08A4E', color2: '#F0D9A8', hombro: [0.46, 0.12] }), function (p) {
    var w = p.w, h = p.h;
    return { forma: superelipse(w, h, 5.5), recto: true, altura: 3, grosor: 3, encima: function (g) {
      g.fillStyle = PP.oscurecer(p.color, 0.8); g.fillRect(-w, -h * 0.44, w * 2, h * 0.04); g.fillRect(-w, h * 0.4, w * 2, h * 0.04);
      g.fillStyle = p.color2; for (var k = -4; k <= 4; k++) { g.beginPath(); g.arc(w * k * 0.1, h * 0.46, Math.min(w, h) * 0.014, 0, DOS_PI); g.fill(); }
      luzLado(g, w * 0.86, h);
    } };
  });
  function ext(hueso, w, h, c, c2) { return { hueso: hueso, ancho: w, alto: h, color: c, color2: c2, piel: 0.94, piel2: 1 }; }
  function tubos(g, w, h, n, c) { g.fillStyle = c; for (var k = 0; k < n; k++) g.fillRect(-w, -h / 2 + h * (k + 0.62) / n, w * 2, h * 0.3 / n); }
  def('brazoLiso', 'brazoC', ext('brazoIzq', 38, 84, '#5FB49C', '#F2E7B8'), function (p) { return { forma: tubo(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) { luzLado(g, p.w, p.h + 8); } }; });
  def('brazoResorte', 'brazoC', ext('brazoIzq', 38, 84, '#8FA3B5', '#DCE9EF'), function (p) { return { forma: rr(p.w * 0.86, p.h, p.w * 0.3), recto: true, altura: 3, grosor: 3, encima: function (g) { tubos(g, p.w, p.h, 6, PP.oscurecer(p.color, 0.7)); luzLado(g, p.w, p.h + 8); } }; });
  def('brazoAnillos', 'brazoC', ext('brazoIzq', 38, 84, '#B06AA8', '#F2C14E'), function (p) { return { forma: tubo(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) { tubos(g, p.w, p.h, 3, p.color2); luzLado(g, p.w, p.h + 8); } }; });
  def('manoBola', 'manoC', ext('manoIzq', 44, 44, '#5FB49C', '#F2E7B8'), function (p) { return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 30), recto: true, altura: 3, grosor: 3, encima: function (g) { mancha(g, 0, p.h * 0.1, p.w * 0.24, p.h * 0.22, 0, p.color2); claro(g, p.w, p.h); } }; });
  def('manoTres', 'manoC', ext('manoIzq', 52, 50, '#5FB49C', '#F2E7B8'), function (p) {
    return { forma: U.union([[0, -p.h * 0.08, p.w * 0.36], [-p.w * 0.28, p.h * 0.26, p.w * 0.17], [0, p.h * 0.34, p.w * 0.17], [p.w * 0.28, p.h * 0.26, p.w * 0.17]], 90), recto: true, altura: 3, grosor: 3, encima: function (g) { [[-0.29, 0.31], [0, 0.39], [0.29, 0.31]].forEach(function (q) { mancha(g, p.w * q[0], p.h * q[1], p.w * 0.07, p.h * 0.06, 0, p.color2); }); } };
  });
  def('manoPinza', 'manoC', ext('manoIzq', 50, 50, '#8FA3B5', '#DCE9EF'), function (p) {
    /* Una C gruesa abierta hacia abajo, de puntas redondas. */
    var f = [], k, a, R = p.w * 0.48, r = p.w * 0.22, n = 30, a0 = Math.PI * 0.68, a1 = Math.PI * 2.32, m = (R + r) / 2, q = (R - r) / 2;
    for (k = 0; k <= n; k++) { a = a0 + (a1 - a0) * k / n; f.push([R * Math.cos(a), R * Math.sin(a)]); }
    for (k = 1; k < 8; k++) { a = a1 + Math.PI * k / 8; f.push([m * Math.cos(a1) + q * Math.cos(a), m * Math.sin(a1) + q * Math.sin(a)]); }
    for (k = n; k >= 0; k--) { a = a0 + (a1 - a0) * k / n; f.push([r * Math.cos(a), r * Math.sin(a)]); }
    for (k = 1; k < 8; k++) { a = a0 + Math.PI + Math.PI * k / 8; f.push([m * Math.cos(a0) + q * Math.cos(a), m * Math.sin(a0) + q * Math.sin(a)]); }
    return { forma: f, recto: true, altura: 3, grosor: 3 };
  });
  def('piernaLisa', 'piernaC', ext('piernaIzq', 42, 80, '#5FB49C', '#F2E7B8'), function (p) { return { forma: tubo(p.w, p.h), recto: true, altura: 3, grosor: 3, encima: function (g) { luzLado(g, p.w, p.h + 8); } }; });
  def('piernaResorte', 'piernaC', ext('piernaIzq', 42, 80, '#8FA3B5', '#DCE9EF'), function (p) { return { forma: rr(p.w * 0.84, p.h, p.w * 0.3), recto: true, altura: 3, grosor: 3, encima: function (g) { tubos(g, p.w, p.h, 6, PP.oscurecer(p.color, 0.7)); luzLado(g, p.w, p.h + 8); } }; });
  def('pieTres', 'pieC', ext('pieIzq', 66, 38, '#5FB49C', '#F2E7B8'), function (p) {
    return { forma: U.union([[-p.w * 0.27, p.h * 0.1, p.h * 0.36], [0, p.h * 0.08, p.h * 0.4], [p.w * 0.27, p.h * 0.1, p.h * 0.36], [0, -p.h * 0.12, p.h * 0.34]], 90), recto: true, altura: 3, grosor: 3, encima: function (g) { [-0.28, 0, 0.28].forEach(function (x) { mancha(g, p.w * x, p.h * 0.28, p.w * 0.07, p.h * 0.1, 0, p.color2); }); } };
  });
  def('piePlaca', 'pieC', ext('pieIzq', 66, 36, '#8FA3B5', '#DCE9EF'), function (p) { return { forma: rr(p.w, p.h, p.h * 0.34), recto: true, altura: 3, grosor: 3, encima: function (g) { g.fillStyle = PP.oscurecer(p.color, 0.66); g.fillRect(-p.w, p.h * 0.24, p.w * 2, p.h); } }; });
  def('pieRueda', 'pieC', ext('pieIzq', 50, 50, '#4A4F5C', '#DCE9EF'), function (p) { return { forma: elipse(p.w / 2, p.h / 2, 0, 0, 36), recto: true, altura: 3, grosor: 3, encima: function (g) { mancha(g, 0, 0, p.w * 0.26, p.h * 0.26, 0, p.color2); mancha(g, 0, 0, p.w * 0.08, p.h * 0.08, 0, PP.oscurecer(p.color, 0.7)); } }; });

  /* Lo que va arriba de una criatura (o de cualquiera). Todo corto y de punta redonda. */
  function ante(c, c2, piel) { return { hueso: 'cabeza', z: 4.6, piel: piel, ancho: 176, alto: 176, color: c, color2: c2, cabeza: true }; }
  def('antenas', 'antena', ante('#5FB49C', '#F2C14E', 1), function (p) {
    function corre(pts, x, y) { return pts.map(function (q) { return [q[0] + x, q[1] + y]; }); }
    var f = [], s; for (s = -1; s <= 1; s += 2) { f.push(corre(rr(p.w * 0.06, p.h * 0.26, p.w * 0.028), s * p.w * 0.2, -p.h * 0.56)); f.push(circulo(s * p.w * 0.2, -p.h * 0.71, p.w * 0.075)); }
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; [-1, 1].forEach(function (q) { g.beginPath(); g.arc(q * p.w * 0.2, -p.h * 0.71, p.w * 0.08, 0, DOS_PI); g.fill(); }); } };
  });
  def('antenaRobot', 'antena', ante('#8FA3B5', '#D9534A', 1), function (p) {
    var base = rr(p.w * 0.2, p.h * 0.1, p.w * 0.03).map(function (q) { return [q[0], q[1] - p.h * 0.5]; }), palo = rr(p.w * 0.05, p.h * 0.2, p.w * 0.02).map(function (q) { return [q[0], q[1] - p.h * 0.6]; });
    return { forma: [base, palo, circulo(0, -p.h * 0.71, p.w * 0.07)], recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; g.beginPath(); g.arc(0, -p.h * 0.71, p.w * 0.076, 0, DOS_PI); g.fill(); } };
  });
  def('cuernitos', 'antena', ante('#F2E7B8', '#D9C48A'), function (p) {
    var f = [-1, 1].map(function (s) { return punta(p.w * 0.17, p.h * 0.2, 2.2).map(function (q) { return [q[0] + s * p.w * 0.27, q[1] - p.h * 0.48]; }); });
    return { forma: f, recto: true, altura: 2, grosor: 2, encima: function (g) { g.fillStyle = p.color2; g.fillRect(-p.w, -p.h * 0.5, p.w * 2, p.h * 0.03); } };
  });
  def('crestaPicos', 'antena', ante('#F2C14E', '#E0A030'), function (p) {
    var f = [-0.22, 0, 0.22].map(function (x) { return punta(p.w * 0.2, p.h * 0.2, 2.2).map(function (q) { return [q[0] + p.w * x, q[1] - p.h * (0.53 - Math.abs(x) * 0.18)]; }); });
    return { forma: f, recto: true, altura: 2, grosor: 2 };
  });
  def('crestaRoja', 'antena', ante('#D9503F', '#B93A2C'), function (p) {
    return { forma: U.union([[-p.w * 0.12, -p.h * 0.5, p.w * 0.09], [0, -p.h * 0.56, p.w * 0.11], [p.w * 0.12, -p.h * 0.5, p.w * 0.09]], 80), recto: true, altura: 2, grosor: 2 };
  });
  def('cuna', 'adorno', { hueso: 'torso', z: 14, ancho: 236, alto: 96, color: '#C99A63', color2: '#F7EFDD' }, function (p) {
    var w = p.w / 2, h = p.h / 2, f = [[-w, -h], [w, -h], [w * 0.82, h * 0.5]].concat(U.curva(function (t) { return [w * 0.9 * (1 - 2 * t), h * (0.62 + 0.38 * Math.sin(Math.PI * t))]; }, 24), [[-w * 0.82, h * 0.5]]);
    return { forma: f, recto: true, altura: 3, grosor: 4, carton: true, encima: function (g) {
      g.fillStyle = p.color2; g.fillRect(-p.w, -h, p.w * 2, p.h * 0.17);
      g.fillStyle = 'rgba(0,0,0,.1)'; [-0.5, -0.25, 0, 0.25, 0.5].forEach(function (x) { g.fillRect(p.w * x * 0.8 - 3, -h * 0.5, 6, p.h * 0.62); });
    } };
  });
  def('alas', 'adorno', { hueso: 'torso', z: 0.5, alas: true, ancho: 250, alto: 110, color: '#DCE9EF', color2: '#A9C7D6' }, function (p) {
    /* Cada ala, un abanico ancho de tres ondas que sale del cuerpo. */
    function ala(s) { var q = [[s * p.w * 0.12, p.h * 0.16], [s * p.w * 0.12, -p.h * 0.16]], k, t, a, R; for (k = 0; k <= 42; k++) { t = k / 42; a = -1.15 + 2 * t; R = 0.88 + 0.12 * Math.abs(Math.sin(t * Math.PI * 3)); q.push([s * (p.w * 0.14 + p.w * 0.34 * R * Math.cos(a)), p.h * 0.56 * R * Math.sin(a)]); } return s < 0 ? alReves(q) : q; }
    var f = [];
    [-1, 1].forEach(function (s) { f.push(ala(s)); });
    return { forma: f, recto: true, altura: 2, grosor: 1, encima: function (g) { [-1, 1].forEach(function (s) { [[-0.2, 0.41], [0.14, 0.43]].forEach(function (q) { surco(g, [[s * p.w * 0.18, 0], [s * p.w * q[1], p.h * q[0]]], 1.8); }); }); } };
  });
  def('tablero', 'adorno', { hueso: 'torso', z: 5.5, ancho: 62, alto: 34, color: '#3A4656', color2: '#F2C14E' }, function (p) {
    return { forma: rr(p.w, p.h, p.h * 0.2), recto: true, altura: 1, grosor: 2, encima: function (g) { ['#D9534A', p.color2, '#6FBF8B'].forEach(function (c, i) { g.fillStyle = c; g.beginPath(); g.arc(p.w * (-0.28 + 0.28 * i), 0, p.h * 0.17, 0, DOS_PI); g.fill(); }); } };
  });
  def('engranaje', 'adorno', { hueso: 'torso', z: 5.5, ancho: 40, alto: 40, color: '#C99A3A', color2: '#7A5630' }, function (p) {
    var f = [], k, a, n = 96, R = p.w / 2;
    for (k = 0; k < n; k++) { a = k * DOS_PI / n; f.push([R * (Math.sin(a * 8) > 0 ? 1 : 0.8) * Math.cos(a), R * (Math.sin(a * 8) > 0 ? 1 : 0.8) * Math.sin(a)]); }
    return { forma: f, recto: true, altura: 1, grosor: 2, encima: function (g) { mancha(g, 0, 0, R * 0.34, R * 0.34, 0, p.color2); } };
  });

  /* ---------- Hacer una pieza ---------- */
  function color(v, d) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d; }
  function medida(v, d) { return typeof v === 'number' && v === v ? Math.max(6, Math.min(400, Math.round(v * 10) / 10)) : d; }
  PP.rasgos = {
    lista: L,
    tonos: ['#f6dcc8', '#f0cfae', '#e8b088', '#dda06a', '#c98c58', '#b87a4a', '#a86a3e', '#965c34', '#82502e', '#6e4326', '#5c3821', '#4a2d1b'],
    peinados: {
      corto: ['peloCasquete'], deLado: ['peloDeLado'], fleco: ['peloFleco'], rapado: ['peloRapado'], puntas: ['peloPuntas'], tupe: ['peloTupe'], cresta: ['peloRapado', 'peloCresta'],
      rizos: ['peloRizos'], afro: ['peloAfro', 'peloNacimiento'], pompones: ['peloPompones', 'peloNacimiento'], bob: ['peloBob', 'peloFleco'], largo: ['peloLargo', 'peloRaya'], ondas: ['peloOndas', 'peloDeLado'],
      trenzas: ['peloTrenzas', 'peloRaya'], cola: ['peloCola', 'peloDeLado'], monos: ['peloMonos', 'peloRaya'], mono: ['peloMono', 'peloRaya'], lados: ['peloLados'], ninguno: []
    },
    deGrupo: function (g) { var r = [], k; for (k in L) if (L[k].grupo === g) r.push(k); return r; },
    hacer: function (o) {
      var d = o && tiene.call(L, o.id) ? L[o.id] : null, p, q;
      if (!d) return null;
      p = { w: medida(o.ancho, d.ancho), h: medida(o.alto, d.alto), color: color(o.color, d.color), color2: color(o.color2, d.color2 || d.color) };
      q = HACER[o.id](p);
      q.color = p.color; q.semilla = 5;
      if (o.sinClave !== true) q.clave = 'rasgo:' + [o.id, p.w, p.h, p.color, p.color2].join('|');
      return PP.pieza(q);
    }
  };
})();
