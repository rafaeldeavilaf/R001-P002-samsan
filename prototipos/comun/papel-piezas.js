/* ============================================================
   SAMSAN — CATÁLOGO DE PIEZAS DE PAPEL (sobre papel.js)
   Piezas con nombre, listas para cualquier pantalla. Cada llamada con
   las mismas opciones devuelve la misma pieza ya dibujada (caché).
   Todas devuelven un objeto con .dibujar(ctx, x, y, angulo).
     var C = window.SAMSAN_PAPEL.catalogo;
     C.tarjeta({ texto: '47' }).dibujar(ctx, 120, 80);
   Grupos: A instrumentos de Maths, B aldea (Y2), D construcción, E vehículos, C estación (Y6), F naturaleza.
   C.categorias lista los nombres por categoría.
   Sin personajes ni caras. Los números son de ejemplo.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var F = PP.formas;
  var C = PP.catalogo = {};
  var TINTA = '#1E1426';
  var FUENTE = "'Nunito', system-ui, sans-serif";

  function clave(nombre, o) { return 'cat:' + nombre + ':' + JSON.stringify(o || {}); }
  /* Una pieza suelta que también sabe dibujarse. */
  function suelta(nombre, o, opciones) {
    opciones.clave = clave(nombre, o);
    var p = PP.pieza(opciones);
    if (p && !p.dibujar) p.dibujar = function (ctx, x, y, a) { PP.dibujar(ctx, p, x, y, a); };
    return p || { dibujar: function () {} };
  }
  /* Varias piezas juntas: [[pieza, dx, dy], ...]. */
  function grupo(partes) {
    return {
      partes: partes,
      dibujar: function (ctx, x, y, a) {
        if (!ctx) return;
        ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a);
        partes.forEach(function (q) { PP.dibujar(ctx, q[0], q[1], q[2]); });
        ctx.restore();
      }
    };
  }
  function texto(g, t, x, y, tam, color) {
    if (!g.fillText) return;
    g.save(); g.fillStyle = color || TINTA; g.font = '900 ' + tam + 'px ' + FUENTE;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.restore();
  }
  /* Contorno de varios círculos unidos (copas, nubes, arbustos): rayos desde el centro. */
  function union(circulos, n) {
    var cx = 0, cy = 0;
    circulos.forEach(function (c) { cx += c[0]; cy += c[1]; });
    cx /= circulos.length; cy /= circulos.length;
    var pts = [];
    for (var k = 0; k < (n || 64); k++) {
      var a = k * 2 * Math.PI / (n || 64), dx = Math.cos(a), dy = Math.sin(a), lejos = 0;
      circulos.forEach(function (c) {
        var ox = cx - c[0], oy = cy - c[1], b = ox * dx + oy * dy, d = b * b - (ox * ox + oy * oy - c[2] * c[2]);
        if (d >= 0) lejos = Math.max(lejos, -b + Math.sqrt(d));
      });
      pts.push([cx + dx * lejos, cy + dy * lejos]);
    }
    return pts;
  }
  C.union = union;
  function celdas(ancho, alto, n, m) {
    return function (g) {
      var cw = ancho / n, ch = alto / n;
      g.save();
      g.fillStyle = '#5DB09C';
      g.shadowColor = 'rgba(42,30,20,.4)'; g.shadowBlur = 2; g.shadowOffsetX = 1; g.shadowOffsetY = 1.4;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) g.fillRect(-ancho / 2 + i * cw + m, -alto / 2 + j * ch + m, cw - 2 * m, ch - 2 * m);
      g.restore();
    };
  }

  /* ================= A. Instrumentos de Maths ================= */

  /* 1. Tarjeta de número: entero, decimal o fracción («3/4»). */
  C.tarjeta = function (o) {
    o = o || {};
    var t = String(o.texto === undefined ? '0' : o.texto), w = o.ancho || 64, h = o.alto || 80;
    var fr = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
    return suelta('tarjeta', o, {
      forma: F.rect(w, h), color: o.color || '#FFF6DC', altura: o.altura || 2, semilla: 31,
      encima: function (g) {
        if (fr) {
          texto(g, fr[1], 0, -17, 26);
          g.fillStyle = TINTA; g.fillRect(-w * 0.28, -2, w * 0.56, 3.5);
          texto(g, fr[2], 0, 20, 26);
        } else texto(g, t, 0, 2, t.length <= 2 ? 36 : t.length === 3 ? 28 : 21);
      }
    });
  };

  /* 2. Recta numérica de cartón. p.xDe(v) da la x local de un valor. */
  C.recta = function (o) {
    o = o || {};
    var ini = o.inicio === undefined ? 0 : o.inicio, fin = o.fin === undefined ? 10 : o.fin, paso = o.paso || 1;
    var L = o.largo || 600, grandes = o.grandes || Math.max(paso, (fin - ini) / 10), conNumeros = o.numeros !== false;
    function xDe(v) { return -L / 2 + (v - ini) / (fin - ini) * L; }
    function fmt(v) { return String(+v.toFixed(3)); }
    var p = suelta('recta', o, {
      forma: F.rect(L + 44, 50), color: o.color || '#E2C495', altura: o.altura || 1, grosor: 3, carton: true, semilla: 33,
      encima: function (g) {
        g.save(); g.strokeStyle = TINTA; g.lineCap = 'round';
        g.lineWidth = 3; g.beginPath(); g.moveTo(-L / 2, -8); g.lineTo(L / 2, -8); g.stroke();
        var n = Math.round((fin - ini) / paso);
        for (var k = 0; k <= n; k++) {
          var v = ini + k * paso, x = xDe(v), grande = Math.abs(((v - ini) / grandes) - Math.round((v - ini) / grandes)) < 1e-6;
          g.lineWidth = grande ? 3 : 1.6;
          g.beginPath(); g.moveTo(x, grande ? -18 : -14); g.lineTo(x, grande ? 2 : -2); g.stroke();
          if (grande && conNumeros) texto(g, fmt(v), x, 14, 13);
        }
        g.restore();
      }
    });
    p.xDe = xDe;
    return p;
  };

  /* 3. Marcador: flecha que señala hacia abajo, con pie ancho. La punta queda en y = +20. */
  C.marcador = function (o) {
    o = o || {};
    var p = suelta('marcador', o, {
      forma: [[-12, -26], [12, -26], [12, -4], [22, -4], [0, 20], [-22, -4], [-12, -4]],
      color: o.color || '#C2453A', altura: o.altura || 3, semilla: 35
    });
    p.punta = 20;
    return p;
  };

  /* 4. Cuenta de ábaco: u (unidad), d (decena), c (centena). */
  var CUENTA = { u: '#E07A3F', d: '#3E8E7E', c: '#7A5CA8' };
  C.cuenta = function (o) {
    o = o || {};
    var r = o.r || 14;
    return suelta('cuenta', o, {
      forma: F.circulo(r), color: CUENTA[o.valor || 'u'] || o.valor, altura: o.altura || 2, semilla: 37,
      encima: function (g) { g.fillStyle = 'rgba(30,20,38,.55)'; g.beginPath(); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fill(); }
    });
  };

  /* 5. Varilla del ábaco (vertical). */
  C.varilla = function (o) {
    o = o || {};
    return suelta('varilla', o, { forma: F.rect(10, o.largo || 160), color: '#B88A4E', altura: 1, grosor: 2, semilla: 39 });
  };

  /* 6. Marco de 10 con «llenos» puntos (fila de arriba primero). */
  C.marco10 = function (o) {
    o = o || {};
    var llenos = Math.max(0, Math.min(10, o.llenos || 0));
    return suelta('marco10', o, {
      forma: F.rect(160, 72), color: '#FFF6DC', altura: 2, semilla: 41,
      encima: function (g) {
        g.save(); g.strokeStyle = TINTA; g.lineWidth = 2;
        for (var i = 0; i < 10; i++) {
          var x = -72 + (i % 5) * 29, y = -31 + Math.floor(i / 5) * 32;
          g.strokeRect(x, y, 28, 30);
          if (i < llenos) {
            g.save(); g.shadowColor = 'rgba(42,30,20,.45)'; g.shadowBlur = 2; g.shadowOffsetX = 1; g.shadowOffsetY = 1.5;
            g.fillStyle = '#C2453A'; g.beginPath(); g.arc(x + 14, y + 15, 9, 0, Math.PI * 2); g.fill(); g.restore();
          }
        }
        g.restore();
      }
    });
  };

  /* 7. Gema de papel: rombo con facetas en dos tonos. */
  C.gema = function (o) {
    o = o || {};
    var col = o.color || '#3FA7C9';
    return suelta('gema', o, {
      forma: [[0, -24], [20, -6], [0, 26], [-20, -6]], color: col, altura: o.altura || 3, semilla: 43, recto: true,
      encima: function (g) {
        g.fillStyle = 'rgba(255,255,255,.28)';
        g.beginPath(); g.moveTo(0, -24); g.lineTo(-20, -6); g.lineTo(0, 26); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.22)';
        g.beginPath(); g.moveTo(-20, -6); g.lineTo(0, -24); g.lineTo(20, -6); g.lineTo(0, -1); g.closePath(); g.fill();
      }
    });
  };

  /* ================= A2. Set matemático ================= */
  var cacheTexto = {};
  var nada = { dibujar: function () {} };
  /* Números y signos recortados en papel a partir de la letra (Nunito). Misma receta que
     PP.pieza: tres sombras, canto abajo a la derecha y brillo arriba a la izquierda.
     Conviene dibujarlos después de document.fonts.ready para que salga la letra correcta. */
  function piezaTexto(nombre, o, t, color, tam) {
    var k = clave(nombre, o);
    if (cacheTexto[k]) return cacheTexto[k];
    var dpr = PP.dpr(), h = o.altura || 2, font = '900 ' + tam + 'px ' + FUENTE;
    var med = document.createElement('canvas'), mg = med.getContext ? med.getContext('2d') : null;
    if (!mg) return nada;
    mg.font = font;
    var ancho = mg.measureText ? mg.measureText(t).width : tam * 0.6 * t.length;
    var margen = 8 + h * 9 + 3, w = ancho + margen * 2, alto = tam * 1.2 + margen * 2;
    var c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(alto * dpr);
    var g = c.getContext('2d');
    if (!g) return nada;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    var cx = w / 2, cy = alto / 2, LEJOS = 100000;
    function letra(col, dx, dy) { g.fillStyle = col; g.fillText(t, cx + dx, cy + dy); }
    [[3 * h, 5 * h, 6.4 * h, 0.2], [1.8 * h, 2.6 * h, 2.6 * h, 0.44], [0.5 * h, 0.7 * h, 1.2, 0.55]].forEach(function (s) {
      g.save(); g.shadowColor = 'rgba(42,30,20,' + s[3] + ')'; g.shadowBlur = s[2] * dpr;
      g.shadowOffsetX = (s[0] + LEJOS) * dpr; g.shadowOffsetY = s[1] * dpr; letra('#000', -LEJOS, 0); g.restore();
    });
    for (var j = 3; j >= 1; j--) letra(PP.oscurecer(color, 0.66), j * 0.8, j * 0.95);
    letra(PP.oscurecer(color, 1.35), -1.1, -1.1);
    letra(color, 0, 0);
    g.save(); g.globalCompositeOperation = 'source-atop';
    var gr = g.createLinearGradient ? g.createLinearGradient(cx - ancho / 2, cy - tam / 2, cx + ancho / 2, cy + tam / 2) : null;
    if (gr && gr.addColorStop) { gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = gr; g.fillRect(0, 0, w, alto); }
    g.restore();
    var p = { lienzo: c, ox: cx, oy: cy, ancho: w, alto: alto };
    p.dibujar = function (ctx, x, y, a) { PP.dibujar(ctx, p, x, y, a); };
    return (cacheTexto[k] = p);
  }
  var COLORES_NUM = ['#E05A3A', '#F08A3C', '#E9B44C', '#8DB84A', '#3E8E7E', '#3F7CC2', '#7A5CA8', '#D9638A', '#B5553C', '#2F9BB8'];

  /* Número recortado: cada dígito de su color, o todo de o.color. */
  C.numero = function (o) {
    o = o || {};
    var t = String(o.valor === undefined ? o.texto || '0' : o.valor);
    var color = o.color || (/^\d$/.test(t) ? COLORES_NUM[+t] : '#3F7CC2');
    return piezaTexto('numero', o, t, color, o.tam || 64);
  };
  /* Signos: los de siempre como formas recortadas; el resto con la letra. */
  function cruz(l, a) { return [[-a, -l], [a, -l], [a, -a], [l, -a], [l, a], [a, a], [a, l], [-a, l], [-a, a], [-l, a], [-l, -a], [-a, -a]]; }
  function girar(pts, ang) { var c = Math.cos(ang), s = Math.sin(ang); return pts.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; }); }
  var SIGNO = { mas: '#3E8E7E', menos: '#C2453A', por: '#3F7CC2', entre: '#7A5CA8', igual: '#E9B44C', menor: '#F08A3C', mayor: '#F08A3C' };
  C.simbolo = function (o) {
    o = o || {};
    var v = o.valor || 'mas', col = o.color || SIGNO[v] || '#3B3542', base = { color: col, altura: 2, recto: true };
    function una(f, s) { return suelta('simbolo-' + v, o, Object.assign({ forma: f, semilla: s }, base)); }
    if (v === 'mas') return una(cruz(24, 7), 211);
    if (v === 'menos') return una(F.rect(48, 14), 213);
    if (v === 'por') return una(girar(cruz(24, 7), Math.PI / 4), 215);
    if (v === 'menor') return una([[16, -26], [26, -18], [0, 0], [26, 18], [16, 26], [-14, 0]], 217);
    if (v === 'mayor') return una([[-16, -26], [-26, -18], [0, 0], [-26, 18], [-16, 26], [14, 0]], 219);
    if (v === 'igual') {
      var barra = PP.pieza(Object.assign({ forma: F.rect(48, 12), semilla: 221, clave: clave('igual', o) }, base));
      return grupo([[barra, 0, -10], [barra, 0, 10]]);
    }
    if (v === 'entre') {
      var linea = PP.pieza(Object.assign({ forma: F.rect(48, 11), semilla: 223, clave: clave('entre-l', o) }, base));
      var punto = PP.pieza(Object.assign({ forma: F.circulo(7), semilla: 225, clave: clave('entre-p', o) }, base));
      return grupo([[linea, 0, 0], [punto, 0, -18], [punto, 0, 18]]);
    }
    return piezaTexto('simbolo', o, v, col, o.tam || 60);
  };

  /* Calculadora con pantalla y teclas en relieve. */
  C.calculadora = function (o) {
    o = o || {};
    var pantalla = String(o.pantalla === undefined ? '123' : o.pantalla);
    var teclas = [['C', '(', ')', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['0', '.', '%', '=']];
    return suelta('calculadora', o, {
      forma: F.rect(124, 184), color: o.color || '#3B3542', altura: 2, grosor: 3, semilla: 227,
      encima: function (g) {
        g.save(); g.fillStyle = '#B7D4A8'; g.fillRect(-52, -80, 104, 36);
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-52, -80, 104, 3);
        texto(g, pantalla.slice(-8), 0, -61, 24, '#1E2A1E');
        teclas.forEach(function (fila, j) {
          fila.forEach(function (t, i) {
            var x = -52 + i * 26.5, y = -36 + j * 23.5, op = /[÷×−+=%()C]/.test(t);
            g.save(); sombraChica(g);
            g.fillStyle = t === '=' ? '#8DB84A' : t === 'C' ? '#E05A3A' : op ? '#F08A3C' : '#EFE8D8';
            g.beginPath(); redondeado(g, x, y, 22, 19, 4); g.fill(); g.restore();
            texto(g, t, x + 11, y + 10, 13, op ? '#FFFFFF' : TINTA);
          });
        });
        g.restore();
      }
    });
  };
  /* Regla de 15 cm con marcas de medio centímetro. */
  C.regla = function (o) {
    o = o || {};
    var cm = o.cm || 15, paso = 12, L = cm * paso;
    return suelta('regla', o, {
      forma: F.rect(L + 20, 34), color: o.color || '#F2C14E', altura: 2, semilla: 229,
      encima: function (g) {
        g.save(); g.strokeStyle = TINTA; g.lineWidth = 1.2;
        for (var k = 0; k <= cm * 2; k++) {
          var x = -L / 2 + k * paso / 2, largo = k % 2 ? 6 : 10;
          g.beginPath(); g.moveTo(x, -17); g.lineTo(x, -17 + largo); g.stroke();
          if (k % 2 === 0 && (k / 2) % (cm > 10 ? 1 : 1) === 0) texto(g, String(k / 2), x, 4, 9);
        }
        g.restore();
      }
    });
  };
  /* Transportador: medio anillo con marcas cada 10°. */
  C.transportador = function (o) {
    o = o || {};
    var R = 70, r = 24, pts = [];
    for (var k = 0; k <= 30; k++) { var a = Math.PI + k * Math.PI / 30; pts.push([R * Math.cos(a), R * Math.sin(a)]); }
    for (var k2 = 30; k2 >= 0; k2--) { var a2 = Math.PI + k2 * Math.PI / 30; pts.push([r * Math.cos(a2), r * Math.sin(a2)]); }
    return suelta('transportador', o, {
      forma: pts.map(function (q) { return [q[0], q[1] + 30]; }), recto: true, color: o.color || '#BFE0EA', altura: 2, semilla: 231,
      encima: function (g) {
        g.save(); g.strokeStyle = TINTA; g.lineWidth = 1;
        for (var d = 0; d <= 180; d += 10) {
          var a = Math.PI + d * Math.PI / 180, l = d % 90 === 0 ? 14 : d % 30 === 0 ? 10 : 6;
          g.beginPath(); g.moveTo(R * Math.cos(a), 30 + R * Math.sin(a)); g.lineTo((R - l) * Math.cos(a), 30 + (R - l) * Math.sin(a)); g.stroke();
        }
        [[0, -62, 26], [180, 62, 26], [90, 0, -16]].forEach(function (q) { texto(g, String(q[0]), q[1], q[2] + 0, 10); });
        g.restore();
      }
    });
  };
  /* Escuadra de 90°. */
  C.escuadra = function (o) {
    o = o || {};
    return suelta('escuadra', o, {
      forma: [[-46, 42], [50, 42], [-46, -52]], recto: true, color: o.color || '#8DCBD9', altura: 2, semilla: 233,
      encima: function (g) {
        g.save(); g.fillStyle = 'rgba(255,255,255,.35)'; poli(g, [[-32, 30], [14, 30], [-32, -14]]); g.fill();
        g.strokeStyle = TINTA; g.lineWidth = 1;
        for (var x = -42; x < 46; x += 6) { g.beginPath(); g.moveTo(x, 42); g.lineTo(x, (x + 42) % 30 === 0 ? 34 : 38); g.stroke(); }
        g.strokeRect(-46, 32, 10, 10);
        g.restore();
      }
    });
  };
  /* Reloj de agujas: o.hora y o.minuto. */
  C.reloj = function (o) {
    o = o || {};
    var hora = o.hora === undefined ? 3 : o.hora, min = o.minuto || 0;
    return suelta('reloj', o, {
      forma: F.circulo(46), color: o.color || '#E07A3F', altura: 2, grosor: 3, semilla: 235,
      encima: function (g) {
        g.save();
        g.fillStyle = '#FFF6DC'; g.beginPath(); g.arc(0, 0, 38, 0, Math.PI * 2); g.fill();
        for (var k = 1; k <= 12; k++) { var a = k * Math.PI / 6 - Math.PI / 2; texto(g, String(k), Math.cos(a) * 29, Math.sin(a) * 29 + 1, k % 3 ? 9 : 11); }
        sombraChica(g); g.strokeStyle = TINTA; g.lineCap = 'round';
        var am = min * Math.PI / 30 - Math.PI / 2, ah = ((hora % 12) + min / 60) * Math.PI / 6 - Math.PI / 2;
        g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ah) * 16, Math.sin(ah) * 16); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(am) * 26, Math.sin(am) * 26); g.stroke();
        g.fillStyle = '#C2453A'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    });
  };
  /* Balanza de dos platillos (para igualdades y el valor que falta). */
  C.balanza = function (o) {
    o = o || {};
    var col = o.color || '#B8935A';
    var base = PP.pieza({ forma: [[-34, 52], [34, 52], [22, 38], [-22, 38]], recto: true, color: col, altura: 2, semilla: 237, clave: clave('balanza-base', o) });
    var poste = PP.pieza({ forma: F.rect(18, 66), color: col, altura: 2, semilla: 239, clave: clave('balanza-poste', o) });
    var brazo = PP.pieza({ forma: F.rect(170, 10), color: PP.oscurecer(col, 0.85), altura: 3, semilla: 241, clave: clave('balanza-brazo', o) });
    var plato = PP.pieza({ forma: [[-30, 0], [30, 0], [22, 12], [-22, 12]], recto: true, color: '#C9CDD8', altura: 3, semilla: 243, clave: clave('balanza-plato', o) });
    var g = grupo([[base, 0, 0], [poste, 0, 6], [brazo, 0, -28], [plato, -72, 12], [plato, 72, 12]]);
    var dib = g.dibujar;
    g.dibujar = function (ctx, x, y, a) {
      if (ctx) {
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#5E5A66'; ctx.lineWidth = 1.5;
        [-72, 72].forEach(function (cx) { ctx.beginPath(); ctx.moveTo(cx, -26); ctx.lineTo(cx - 26, 12); ctx.moveTo(cx, -26); ctx.lineTo(cx + 26, 12); ctx.stroke(); });
        ctx.restore();
      }
      dib(ctx, x, y, a);
    };
    return g;
  };
  /* Pizarra con texto en tiza. */
  C.pizarra = function (o) {
    o = o || {};
    return suelta('pizarra', o, {
      forma: F.rect(160, 104), color: '#A8743F', altura: 2, grosor: 3, semilla: 245,
      encima: function (g) {
        g.fillStyle = '#2F5D4E'; g.fillRect(-72, -44, 144, 88);
        g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(-60, -30, 70, 12);
        texto(g, String(o.texto === undefined ? '2 + 3 = 5' : o.texto), 0, 2, 22, 'rgba(255,255,255,.92)');
      }
    });
  };

  /* Conteo y valor posicional */
  C.ficha = function (o) {
    o = o || {};
    return suelta('ficha', o, { forma: F.circulo(15), color: o.color || (o.valor === 'amarilla' ? '#F2C14E' : '#E05A3A'), altura: 2, semilla: 247 });
  };
  C.dado = function (o) {
    o = o || {};
    var n = Math.max(1, Math.min(6, +(o.valor || 5)));
    var PUNTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    return suelta('dado', o, {
      forma: F.rect(48, 48), color: o.color || '#FBF7EE', altura: 2, grosor: 3, semilla: 249,
      encima: function (g) {
        g.save(); g.fillStyle = TINTA;
        PUNTOS[n].forEach(function (q) { g.beginPath(); g.arc(q[0] * 13, q[1] * 13, 4.6, 0, Math.PI * 2); g.fill(); });
        g.restore();
      }
    });
  };
  C.moneda = function (o) {
    o = o || {};
    var v = String(o.valor === undefined ? 100 : o.valor);
    return suelta('moneda', o, {
      forma: F.circulo(24), color: o.color || '#E9B44C', altura: 2, semilla: 251,
      encima: function (g) {
        g.strokeStyle = 'rgba(120,80,20,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 19, 0, Math.PI * 2); g.stroke();
        texto(g, v, 0, 1, v.length > 3 ? 11 : 14, '#6E4A14');
      }
    });
  };
  /* Bloques de base 10: unidad, decena (barra de 10) y centena (placa de 10 × 10). */
  C.base10 = function (o) {
    o = o || {};
    var v = o.valor || 'unidad', col = o.color || '#7EC8A8', l = 13;
    var tam = v === 'centena' ? [l * 10, l * 10] : v === 'decena' ? [l * 10, l] : [l, l];
    return suelta('base10-' + v, o, {
      forma: F.rect(tam[0], tam[1]), color: col, altura: 2, grosor: 3, recto: true, semilla: 253,
      encima: function (g) {
        g.save(); g.strokeStyle = 'rgba(20,60,40,.35)'; g.lineWidth = 1;
        for (var x = -tam[0] / 2 + l; x < tam[0] / 2 - 1; x += l) { g.beginPath(); g.moveTo(x, -tam[1] / 2); g.lineTo(x, tam[1] / 2); g.stroke(); }
        for (var y = -tam[1] / 2 + l; y < tam[1] / 2 - 1; y += l) { g.beginPath(); g.moveTo(-tam[0] / 2, y); g.lineTo(tam[0] / 2, y); g.stroke(); }
        g.restore();
      }
    });
  };

  /* Figuras 2D */
  var FIGURA = {
    circulo: ['#E05A3A', function () { return F.circulo(30); }],
    cuadrado: ['#3F7CC2', function () { return F.rect(56, 56); }],
    rectangulo: ['#8DB84A', function () { return F.rect(78, 44); }],
    triangulo: ['#F2C14E', function () { return [[-34, 28], [34, 28], [0, -32]]; }],
    pentagono: ['#7A5CA8', function () { return F.poligono(5, 34, -Math.PI / 2); }],
    hexagono: ['#3E8E7E', function () { return F.poligono(6, 32, 0); }],
    rombo: ['#F08A3C', function () { return [[0, -36], [26, 0], [0, 36], [-26, 0]]; }],
    ovalo: ['#D9638A', function () { var p = []; for (var k = 0; k < 40; k++) { var a = k * Math.PI / 20; p.push([40 * Math.cos(a), 26 * Math.sin(a)]); } return p; }],
    estrella: ['#E9B44C', function () { return F.estrella(36); }]
  };
  C.formas2D = Object.keys(FIGURA);
  C.figura = function (o) {
    o = o || {};
    var f = FIGURA[o.valor] || FIGURA.circulo;
    return suelta('figura', o, { forma: f[1](), color: o.color || f[0], altura: 2, grosor: 3, recto: o.valor !== 'circulo', semilla: 255 });
  };

  /* Fracciones y datos */
  C.fraccion = function (o) {
    o = o || {};
    var m = /^(\d+)\/(\d+)$/.exec(String(o.valor || '3/4')), k = m ? +m[1] : 3, n = m ? Math.max(1, +m[2]) : 4;
    return suelta('fraccion', o, {
      forma: F.circulo(40), color: o.fondo || '#FFF6DC', altura: 2, grosor: 3, semilla: 257,
      encima: function (g) {
        g.save();
        for (var i = 0; i < n; i++) {
          var a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
          if (i < k) { g.fillStyle = o.color || '#F08A3C'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 41, a0, a1); g.closePath(); g.fill(); }
          g.strokeStyle = TINTA; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(41 * Math.cos(a0), 41 * Math.sin(a0)); g.stroke();
        }
        g.restore();
      }
    });
  };
  C.grafica = function (o) {
    o = o || {};
    var datos = o.valores || [3, 5, 2, 4], cols = ['#E05A3A', '#3F7CC2', '#8DB84A', '#F2C14E', '#7A5CA8'], max = o.max || 6;
    return suelta('grafica', o, {
      forma: F.rect(160, 116), color: '#FFF6DC', altura: 2, semilla: 259,
      encima: function (g) {
        g.save();
        g.strokeStyle = 'rgba(30,20,38,.15)'; g.lineWidth = 1;
        for (var v = 1; v <= max; v++) { var y = 44 - v * 13; g.beginPath(); g.moveTo(-60, y); g.lineTo(70, y); g.stroke(); texto(g, String(v), -68, y, 9); }
        var bw = 120 / datos.length;
        datos.forEach(function (d, i) {
          g.save(); sombraChica(g); g.fillStyle = cols[i % cols.length];
          g.fillRect(-56 + i * bw + 4, 44 - d * 13, bw - 10, d * 13); g.restore();
        });
        g.strokeStyle = TINTA; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-60, -40); g.lineTo(-60, 44); g.lineTo(72, 44); g.stroke();
        g.restore();
      }
    });
  };

  /* ================= A3. Sólidos 3D y sus desarrollos =================
     Sólidos de papel en vista isométrica: cada cara visible en su tono según la luz
     (arriba a la izquierda): arriba la más clara, izquierda media, derecha la más oscura.
     Los curvos (cilindro, cono, esfera) van con degradado y tapa recortada.
     o.aristasOcultas dibuja punteadas las aristas de atrás. */
  var VISTA = [1, 1, 1], LUZ3 = (function () { var v = [-0.2, 0.5, 0.85], n = Math.hypot(v[0], v[1], v[2]); return v.map(function (c) { return c / n; }); })();
  function iso(p) { return [(p[0] - p[1]) * 0.866, (p[0] + p[1]) * 0.5 - p[2]]; }
  function resta(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cruzar(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function punto(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function envolvente(pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), lo = [], hi = [];
    function giro(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    p.forEach(function (q) { while (lo.length >= 2 && giro(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (var i = p.length - 1; i >= 0; i--) { var q = p[i]; while (hi.length >= 2 && giro(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    hi.pop(); lo.pop(); return lo.concat(hi);
  }
  function centrar(lista) {
    /* Centra en (0, 0) los puntos 2D de varias listas. */
    var todos = [].concat.apply([], lista), bb = caja(todos), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    return lista.map(function (l) { return l.map(function (q) { return [q[0] - cx, q[1] - cy]; }); });
  }
  var POLIEDRO = {
    cubo: function () { var s = 40; return caja3([0, 0, 0], [s, s, s]); },
    prismaRect: function () { return caja3([0, 0, 0], [62, 34, 30]); },
    prismaTri: function () {
      var L = 62, W = 36, H = 32;
      return { v: [[0, 0, 0], [0, W, 0], [0, W / 2, H], [L, 0, 0], [L, W, 0], [L, W / 2, H]], f: [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [0, 2, 5, 3]] };
    },
    piramide: function () { var s = 50, h = 48; return { v: [[0, 0, 0], [s, 0, 0], [s, s, 0], [0, s, 0], [s / 2, s / 2, h]], f: [[0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] }; },
    /* Girado para que un vértice de la base mire al frente y se vean dos caras. */
    tetraedro: function () {
      var R = 34, v = [20, 140, 260].map(function (d) { var a = d * Math.PI / 180; return [R * Math.cos(a), R * Math.sin(a), 0]; });
      v.push([0, 0, R * 1.45]);
      return { v: v, f: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]] };
    }
  };
  function caja3(a, b) {
    var v = [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
    return { v: v, f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
  }
  function poliedro(nombre, o, def) {
    var col = o.color || COLORES_SOL[nombre] || '#3F7CC2', cen = [0, 0, 0];
    def.v.forEach(function (p) { cen = [cen[0] + p[0] / def.v.length, cen[1] + p[1] / def.v.length, cen[2] + p[2] / def.v.length]; });
    var caras = def.f.map(function (f) {
      var p = f.map(function (i) { return def.v[i]; }), n = cruzar(resta(p[1], p[0]), resta(p[2], p[0])), m = [0, 0, 0];
      p.forEach(function (q) { m = [m[0] + q[0] / p.length, m[1] + q[1] / p.length, m[2] + q[2] / p.length]; });
      if (punto(n, resta(m, cen)) < 0) n = [-n[0], -n[1], -n[2]];
      var l = Math.hypot(n[0], n[1], n[2]); n = n.map(function (c) { return c / l; });
      return { idx: f, n: n, visible: punto(n, VISTA) > 1e-6 };
    });
    var proy = centrar([def.v.map(iso)])[0];
    var silueta = envolvente(proy);
    var aristas = {};
    caras.forEach(function (c) { c.idx.forEach(function (i, k) { var j = c.idx[(k + 1) % c.idx.length], key = Math.min(i, j) + '-' + Math.max(i, j); (aristas[key] = aristas[key] || []).push(c.visible); }); });
    return suelta('solido-' + nombre, o, {
      forma: silueta, recto: true, color: col, altura: o.altura || 3, grosor: 1, fibra: 0.35, semilla: 271,
      encima: function (g) {
        caras.forEach(function (c) {
          if (!c.visible) return;
          g.fillStyle = PP.oscurecer(col, 0.72 + 0.4 * punto(c.n, LUZ3));
          poli(g, c.idx.map(function (i) { return proy[i]; })); g.fill();
        });
        Object.keys(aristas).forEach(function (key) {
          var vis = aristas[key].some(function (x) { return x; }), ij = key.split('-').map(Number), a = proy[ij[0]], b = proy[ij[1]];
          if (!vis && !o.aristasOcultas) return;
          g.save();
          if (vis) { g.strokeStyle = 'rgba(30,20,38,.45)'; g.lineWidth = 1.4; }
          else { g.strokeStyle = 'rgba(30,20,38,.6)'; g.lineWidth = 1.2; if (g.setLineDash) g.setLineDash([4, 4]); }
          g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
        });
      }
    });
  }
  var COLORES_SOL = { cubo: '#3F7CC2', prismaRect: '#8DB84A', prismaTri: '#F2C14E', piramide: '#E07A3F', tetraedro: '#7A5CA8', cilindro: '#3E8E7E', cono: '#E05A3A', esfera: '#D9638A' };
  function elipse(r, z, n, t0, t1) { var p = []; for (var k = 0; k <= n; k++) { var t = t0 + (t1 - t0) * k / n; p.push(iso([r * Math.cos(t), r * Math.sin(t), z])); } return p; }
  function curvo(nombre, o) {
    var col = o.color || COLORES_SOL[nombre], r = nombre === 'esfera' ? 34 : 26, h = nombre === 'cilindro' ? 56 : 62;
    if (nombre === 'esfera') {
      return suelta('solido-esfera', o, {
        forma: F.circulo(r), color: col, altura: o.altura || 3, grosor: 1, fibra: 0.35, semilla: 273,
        encima: function (g) {
          var gr = g.createRadialGradient ? g.createRadialGradient(-12, -13, 3, 0, 0, r * 1.05) : null;
          if (gr && gr.addColorStop) { gr.addColorStop(0, PP.oscurecer(col, 1.35)); gr.addColorStop(0.55, col); gr.addColorStop(1, PP.oscurecer(col, 0.6)); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); }
          g.save(); g.strokeStyle = 'rgba(30,20,38,.35)'; g.lineWidth = 1.2;
          var ec = []; for (var k = 0; k <= 40; k++) { var t = k * Math.PI / 20; ec.push([r * Math.cos(t), r * 0.35 * Math.sin(t)]); }
          g.beginPath(); ec.slice(0, 21).forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke();
          if (o.aristasOcultas && g.setLineDash) { g.setLineDash([4, 4]); g.beginPath(); ec.slice(20).forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
          g.restore();
        }
      });
    }
    /* Base, tope y las dos mitades de la base (adelante visible, atrás oculta), centrados juntos. */
    var c = centrar([elipse(r, 0, 40, 0, 2 * Math.PI), nombre === 'cilindro' ? elipse(r, h, 40, 0, 2 * Math.PI) : [iso([0, 0, h])],
      elipse(r, 0, 20, -Math.PI / 4, 3 * Math.PI / 4), elipse(r, 0, 20, 3 * Math.PI / 4, 7 * Math.PI / 4)]);
    var base = c[0], tope = c[1], delante = c[2], atras = c[3];
    var sil = envolvente(base.concat(tope)), bb = caja(sil);
    return suelta('solido-' + nombre, o, {
      forma: sil, recto: true, color: col, altura: o.altura || 3, grosor: 1, fibra: 0.35, semilla: 275,
      encima: function (g) {
        var gr = g.createLinearGradient ? g.createLinearGradient(bb[0], 0, bb[2], 0) : null;
        if (gr && gr.addColorStop) { gr.addColorStop(0, PP.oscurecer(col, 1.2)); gr.addColorStop(0.35, col); gr.addColorStop(1, PP.oscurecer(col, 0.6)); g.fillStyle = gr; g.fillRect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]); }
        g.save(); g.strokeStyle = 'rgba(30,20,38,.45)'; g.lineWidth = 1.4;
        g.beginPath(); delante.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke();
        if (o.aristasOcultas && g.setLineDash) { g.setLineDash([4, 4]); g.beginPath(); atras.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
        g.restore();
        if (nombre === 'cilindro') {
          g.save(); sombraChica(g); g.fillStyle = PP.oscurecer(col, 1.25); poli(g, tope); g.fill(); g.restore();
          g.strokeStyle = 'rgba(30,20,38,.45)'; g.lineWidth = 1.4; poli(g, tope); g.stroke();
        }
      }
    });
  }
  C.solidos = ['cubo', 'prismaRect', 'prismaTri', 'piramide', 'tetraedro', 'cilindro', 'cono', 'esfera'];
  C.solido = function (o) {
    o = o || {};
    var v = o.valor || 'cubo';
    return POLIEDRO[v] ? poliedro(v, o, POLIEDRO[v]()) : curvo(v, o);
  };

  /* Desarrollos: el sólido abierto en plano. Las caras van unidas en una sola pieza;
     los pliegues (aristas compartidas) van punteados y las caras alternan dos tonos. */
  function rectP(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function triP(a, b, c) { return [a, b, c]; }
  function circP(cx, cy, r, n) { var p = []; for (var k = 0; k < (n || 32); k++) { var t = k * 2 * Math.PI / (n || 32); p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return p; }
  var DESARROLLO = {
    cubo: function () { var s = 30, p = []; [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]].forEach(function (q) { p.push(rectP(q[0] * s, q[1] * s, s, s)); }); return p; },
    prismaRect: function () {
      var a = 50, b = 26, c = 18;
      return [rectP(c, 0, a, c), rectP(c, c, a, b), rectP(c, c + b, a, c), rectP(c, 2 * c + b, a, b), rectP(0, c, c, b), rectP(c + a, c, c, b)];
    },
    prismaTri: function () {
      var L = 60, w = 30, h = w * 0.866;
      return [rectP(0, h, L, w), rectP(0, h + w, L, w), rectP(0, h + 2 * w, L, w), triP([0, h], [0, h + w], [-h, h + w / 2]), triP([L, h], [L + h, h + w / 2], [L, h + w])];
    },
    piramide: function () {
      var s = 40, t = 36;
      return [rectP(0, 0, s, s), triP([0, 0], [s, 0], [s / 2, -t]), triP([s, 0], [s + t, s / 2], [s, s]), triP([s, s], [s / 2, s + t], [0, s]), triP([0, s], [-t, s / 2], [0, 0])];
    },
    tetraedro: function () {
      var s = 46, h = s * 0.866, A = [0, 2 * h], B = [2 * s, 2 * h], Cc = [s, 0], m1 = [s, 2 * h], m2 = [s / 2, h], m3 = [1.5 * s, h];
      return [triP(A, m1, m2), triP(m1, B, m3), triP(m2, m3, Cc), triP(m2, m1, m3)];
    },
    cilindro: function () { var r = 16, w = 2 * Math.PI * r * 0.9, h = 50; return [rectP(0, 0, w, h), circP(w / 2, -r, r), circP(w / 2, h + r, r)]; },
    cono: function () {
      var R = 54, r = 16, ang = 2 * Math.PI * r / R, sector = [[0, 0]];
      for (var k = 0; k <= 24; k++) { var t = Math.PI / 2 - ang / 2 + ang * k / 24; sector.push([R * Math.cos(t), R * Math.sin(t)]); }
      return [sector, circP(0, R + r, r)];
    },
    esfera: function () {
      /* Ocho gajos unidos por el ecuador, como una cáscara de naranja abierta. */
      var p = [], w = 17, h = 46;
      for (var i = 0; i < 8; i++) {
        var cx = i * w, g = [];
        for (var k = 0; k <= 12; k++) { var t = -Math.PI / 2 + Math.PI * k / 12; g.push([cx + (w / 2) * Math.cos(t), h * Math.sin(t)]); }
        for (var k2 = 12; k2 >= 0; k2--) { var t2 = -Math.PI / 2 + Math.PI * k2 / 12; g.push([cx - (w / 2) * Math.cos(t2), h * Math.sin(t2)]); }
        p.push(g);
      }
      return p;
    }
  };
  C.desarrollo = function (o) {
    o = o || {};
    var v = o.valor || 'cubo', caras = centrar((DESARROLLO[v] || DESARROLLO.cubo)()), col = o.color || COLORES_SOL[v] || '#3F7CC2';
    /* Aristas que comparten dos caras = pliegues. */
    var cuenta = {};
    function clv(a, b) { var A = a.map(Math.round).join(','), B = b.map(Math.round).join(','); return A < B ? A + '|' + B : B + '|' + A; }
    caras.forEach(function (c) { c.forEach(function (q, k) { var key = clv(q, c[(k + 1) % c.length]); cuenta[key] = (cuenta[key] || 0) + 1; }); });
    return suelta('desarrollo-' + v, o, {
      forma: caras, recto: true, color: col, altura: 1, grosor: 1, fibra: 0.45, semilla: 281,
      encima: function (g) {
        caras.forEach(function (c, i) { if (i % 2) { g.fillStyle = 'rgba(255,255,255,.16)'; poli(g, c); g.fill(); } });
        g.save(); g.strokeStyle = 'rgba(30,20,38,.6)'; g.lineWidth = 1.3; if (g.setLineDash) g.setLineDash([4, 3]);
        caras.forEach(function (c) { c.forEach(function (q, k) { var b = c[(k + 1) % c.length]; if (cuenta[clv(q, b)] >= 2) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(b[0], b[1]); g.stroke(); } }); });
        g.restore();
      }
    });
  };

  /* ================= B. Aldea (Y2) ================= */

  /* 8. Casa: muro con techo, puerta y ventana pegadas. */
  C.casa = function (o) {
    o = o || {};
    var techo = o.techo || '#C2453A';
    return suelta('casa', o, {
      forma: [[-34, -6], [0, -42], [34, -6], [34, 40], [-34, 40]], color: o.color || '#F2C14E', altura: 2, semilla: 45,
      encima: function (g) {
        g.fillStyle = techo; g.beginPath(); g.moveTo(-40, -2); g.lineTo(0, -46); g.lineTo(40, -2); g.closePath(); g.fill();
        g.save(); g.shadowColor = 'rgba(42,30,20,.45)'; g.shadowBlur = 2; g.shadowOffsetX = 1; g.shadowOffsetY = 1.5;
        g.fillStyle = '#7E4A2A'; g.fillRect(-20, 12, 16, 28);
        g.fillStyle = '#FFF3C4'; g.fillRect(6, 6, 16, 16);
        g.restore();
      }
    });
  };
  /* 9. Árbol: copa de tres círculos sobre tronco corto y ancho (forma aprobada). */
  C.arbol = function (o) {
    o = o || {};
    var tronco = PP.pieza({ forma: F.rect(20, 26), color: '#8A5A32', altura: 2, semilla: 47, clave: clave('tronco', o) });
    var copa = PP.pieza({ forma: union([[-17, 0, 19], [17, 0, 19], [0, -16, 22]]), recto: true, color: o.color || '#5E9E55', altura: 3, semilla: 49, clave: clave('copa', o) });
    return grupo([[tronco, 0, 26], [copa, 0, -2]]);
  };
  /* 10. Arbusto. */
  C.arbusto = function (o) {
    o = o || {};
    return suelta('arbusto', o, { forma: union([[-16, 4, 13], [0, -3, 15], [16, 4, 13]]), recto: true, color: o.color || '#4F8A4A', altura: 2, semilla: 51 });
  };
  /* 11. Nube (flota alto). */
  C.nube = function (o) {
    o = o || {};
    return suelta('nube', o, { forma: union([[-26, 6, 15], [-8, -6, 19], [12, -4, 17], [28, 7, 13]]), recto: true, color: '#FBF7EE', altura: 4, semilla: 53 });
  };
  /* 12. Tabla del puente. */
  C.tabla = function (o) {
    o = o || {};
    return suelta('tabla', o, {
      forma: F.rect(o.largo || 80, 18), color: '#A8743F', altura: 2, grosor: 3, semilla: 55,
      encima: function (g) {
        g.strokeStyle = 'rgba(70,40,20,.35)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-30, -3); g.lineTo(30, -4); g.moveTo(-34, 4); g.lineTo(26, 3); g.stroke();
      }
    });
  };
  /* 13. Carro: carrocería con cabina y dos ventanas, y dos ruedas. */
  C.carrito = function (o) {
    o = o || {};
    var cuerpo = PP.pieza({
      forma: [[-38, -2], [-24, -26], [20, -26], [34, -2], [38, -2], [38, 20], [-38, 20]],
      color: o.color || '#5B7DB1', altura: 2, semilla: 57, clave: clave('carro', o),
      encima: function (g) {
        g.save();
        g.shadowColor = 'rgba(42,30,20,.45)'; g.shadowBlur = 2; g.shadowOffsetX = 1; g.shadowOffsetY = 1.5;
        g.fillStyle = '#CFE8F2';
        g.beginPath(); g.moveTo(-20, -21); g.lineTo(-3, -21); g.lineTo(-3, -5); g.lineTo(-29, -5); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(3, -21); g.lineTo(17, -21); g.lineTo(27, -5); g.lineTo(3, -5); g.closePath(); g.fill();
        g.fillStyle = '#FFF3C4'; g.fillRect(30, 3, 6, 6);
        g.restore();
      }
    });
    var rueda = PP.pieza({
      forma: F.circulo(12), color: '#3B2F25', altura: 3, semilla: 59, clave: clave('rueda', o),
      encima: function (g) { g.fillStyle = '#B8BCCF'; g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill(); }
    });
    return grupo([[cuerpo, 0, 0], [rueda, -22, 20], [rueda, 22, 20]]);
  };
  /* 14. Cerca: tres listones y un travesaño. */
  C.cerca = function (o) {
    o = o || {};
    var liston = PP.pieza({ forma: [[-6, -24], [0, -30], [6, -24], [6, 28], [-6, 28]], color: '#E9D3A8', altura: 2, semilla: 61, clave: clave('liston', o) });
    var trav = PP.pieza({ forma: F.rect(92, 10), color: '#D9BE8C', altura: 3, semilla: 63, clave: clave('travesano', o) });
    return grupo([[liston, -32, 0], [liston, 0, 0], [liston, 32, 0], [trav, 0, -4]]);
  };
  /* 15. Hojas grandes: pasto (borde rasgado arriba) y río (orillas onduladas). */
  C.hojaPasto = function (o) {
    o = o || {};
    var w = o.ancho || 800, h = o.alto || 450, y0 = o.borde || 330, s = 71;
    function azar() { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; }
    var pts = [[w + 20, h + 20], [-20, h + 20]];
    for (var x = -20; x <= w + 20; x += 14) pts.push([x, y0 + Math.sin(x / 53) * 7 + azar() * 5]);
    return suelta('hojaPasto', o, { forma: pts, recto: true, color: o.color || '#8DBA6A', altura: 1, grosor: 2, semilla: 65 });
  };
  C.hojaRio = function (o) {
    o = o || {};
    var w = o.ancho || 800, y = o.y || 0, a = o.anchoRio || 46, pts = [];
    for (var x = -20; x <= w + 20; x += 16) pts.push([x, y - a / 2 + Math.sin(x / 61) * 8]);
    for (var x2 = w + 20; x2 >= -20; x2 -= 16) pts.push([x2, y + a / 2 + Math.sin(x2 / 61 + 1) * 8]);
    return suelta('hojaRio', o, { forma: pts, recto: true, color: o.color || '#5DA9C9', altura: 1, grosor: 1, semilla: 67 });
  };

  /* ================= D. Construcción (piezas para que la base crezca) ================= */
  function sombraChica(g) { g.shadowColor = 'rgba(42,30,20,.45)'; g.shadowBlur = 2; g.shadowOffsetX = 1; g.shadowOffsetY = 1.4; }

  /* ---------- Materiales con textura ----------
     Cada material sabe pintar un rectángulo (x0, y0, x1, y1) dentro de una pieza ya
     recortada a su forma. Las piezas sueltas (ladrillos, piedras, tejas) llevan su
     propia sombrita, como papelitos pegados. Todo es determinista (semilla fija). */
  function variar(hex, rnd, cuanto) { return PP.oscurecer(hex, 1 + (rnd() * 2) * (cuanto || 0.08)); }
  function poli(g, pts) { g.beginPath(); pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
  function hiladas(g, x0, y0, x1, y1, o) {
    /* Bloques trabados (ladrillo, adobe, sillar, tablillas): o.alto, o.largo, o.junta, o.colores. */
    var rnd = azar(o.semilla || 1), j = 0;
    g.save(); sombraChica(g);
    for (var y = y0 + o.junta; y < y1; y += o.alto, j++) {
      for (var x = x0 - (j % 2 ? o.largo / 2 : 0); x < x1; x += o.largo) {
        g.fillStyle = variar(o.colores[Math.floor((rnd() + 0.5) * o.colores.length) % o.colores.length], rnd, o.var);
        var bx = Math.max(x, x0 + o.junta), bw = Math.min(x + o.largo - o.junta, x1 - o.junta) - bx;
        if (bw > 3) { if (o.redondo) { g.beginPath(); redondeado(g, bx, y, bw, o.alto - o.junta, o.redondo); g.fill(); } else g.fillRect(bx, y, bw, o.alto - o.junta); }
        if (o.grieta && rnd() > 0.55) {
          g.save(); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(60,35,20,.45)'; g.lineWidth = 1;
          var cx = bx + bw * (0.3 + (rnd() + 0.5) * 0.4); g.beginPath(); g.moveTo(cx, y + 1); g.lineTo(cx + 3, y + (o.alto - o.junta) * 0.5); g.lineTo(cx - 1, y + o.alto - o.junta - 1); g.stroke(); g.restore();
        }
      }
    }
    g.restore();
  }
  function redondeado(g, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, 0); g.lineTo(x + w, y + h - r);
    g.arc(x + w - r, y + h - r, r, 0, Math.PI / 2); g.lineTo(x + r, y + h); g.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); g.closePath();
  }
  function azar(semilla) { var s = semilla || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; }; }
  function vetas(g, x0, x1, y, alto, rnd, color) {
    g.save(); g.strokeStyle = color; g.lineWidth = 0.8;
    for (var k = 0; k < 2; k++) {
      var yy = y + alto * (0.3 + k * 0.35) + rnd() * 2;
      g.beginPath(); g.moveTo(x0, yy);
      for (var x = x0; x <= x1; x += 12) g.lineTo(x, yy + Math.sin(x / 9 + k * 2) * 1.2 + rnd() * 0.8);
      g.stroke();
    }
    g.restore();
  }
  function ondas(g, x0, y0, x1, y1, color, paso) {
    /* Lámina corrugada: bandas verticales con luz y sombra. */
    for (var x = x0; x < x1; x += paso) {
      var gr = g.createLinearGradient ? g.createLinearGradient(x, 0, x + paso, 0) : null;
      if (gr && gr.addColorStop) {
        gr.addColorStop(0, PP.oscurecer(color, 1.18)); gr.addColorStop(0.5, color); gr.addColorStop(1, PP.oscurecer(color, 0.72));
        g.fillStyle = gr;
      } else g.fillStyle = color;
      g.fillRect(x, y0, paso, y1 - y0);
    }
  }
  function escamas(g, x0, y0, x1, y1, o) {
    /* Tejas, pizarra y tablillas de techo: filas que se montan, la de arriba proyecta sombra. */
    var rnd = azar(o.semilla || 3), j = 0;
    for (var y = y0 - 4; y < y1; y += o.alto, j++) {
      g.save(); g.shadowColor = 'rgba(42,30,20,.5)'; g.shadowBlur = 2.5; g.shadowOffsetY = 2;
      for (var x = x0 - o.ancho - (j % 2 ? o.ancho / 2 : 0); x < x1 + o.ancho; x += o.ancho) {
        g.fillStyle = variar(o.color, rnd, o.var || 0.07);
        g.beginPath();
        if (o.tipo === 'curva') { g.moveTo(x, y); g.lineTo(x + o.ancho, y); g.lineTo(x + o.ancho, y + o.alto * 0.55); g.arc(x + o.ancho / 2, y + o.alto * 0.55, o.ancho / 2, 0, Math.PI); g.closePath(); }
        else if (o.tipo === 'escama') { g.moveTo(x, y); g.lineTo(x + o.ancho, y); g.lineTo(x + o.ancho, y + o.alto * 0.5); g.arc(x + o.ancho / 2, y + o.alto * 0.5, o.ancho / 2, 0, Math.PI); g.closePath(); }
        else { g.rect(x + 0.5, y, o.ancho - 1, o.alto + 3); }
        g.fill();
        if (o.tipo === 'curva') {
          g.save(); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,255,255,.22)';
          g.fillRect(x + o.ancho * 0.18, y, o.ancho * 0.16, o.alto * 0.7); g.restore();
        }
      }
      g.restore();
    }
  }
  var MAT = {
    ladrillo: { base: '#D9C4A0', pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 14, largo: 30, junta: 3, colores: ['#B5553C', '#A84C35', '#C0603F'], semilla: 11 }); } },
    ladrilloClaro: { base: '#7A5C40', pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 14, largo: 30, junta: 3, colores: ['#E2C27A', '#D6B062', '#EACF8F'], semilla: 12 }); } },
    adobe: { base: '#9C6A40', pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 22, largo: 46, junta: 3, colores: ['#C89060', '#BD8455', '#D29A6A'], semilla: 13, grieta: true, var: 0.06 }); } },
    piedra: { base: '#5E5A66', pintar: function (g, a, b, c, d) {
      var rnd = azar(14);
      g.save(); sombraChica(g);
      for (var y = b + 2; y < d; y += 20 + rnd() * 6) {
        for (var x = a - 10 * (rnd() + 0.5); x < c;) {
          var w = 22 + (rnd() + 0.5) * 20, h = 17 + rnd() * 5;
          g.fillStyle = variar(['#A2A3AD', '#8E8F98', '#B4B4BC', '#9A9488'][Math.floor((rnd() + 0.5) * 4) % 4], rnd, 0.06);
          poli(g, [[x + 3 + rnd() * 3, y + rnd() * 3], [x + w - 2 + rnd() * 3, y + 1 + rnd() * 3], [x + w + rnd() * 2, y + h * 0.5], [x + w - 3 + rnd() * 3, y + h + rnd() * 2], [x + 4 + rnd() * 3, y + h + rnd() * 2], [x + rnd() * 2, y + h * 0.5]]);
          g.fill(); x += w + 3;
        }
      }
      g.restore();
    } },
    sillar: { base: '#8A8272', pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 22, largo: 44, junta: 2, colores: ['#CFC7B4', '#C4BBA6', '#D8D0BE'], semilla: 15, var: 0.05 }); } },
    madera: { base: '#6E4A2A', pintar: function (g, a, b, c, d) {
      var rnd = azar(16);
      g.save(); sombraChica(g);
      for (var y = b + 1; y < d; y += 14) {
        g.fillStyle = variar('#A8743F', rnd, 0.08); g.fillRect(a, y, c - a, 12);
        g.save(); g.shadowColor = 'transparent'; vetas(g, a, c, y, 12, rnd, 'rgba(70,40,20,.35)');
        g.fillStyle = 'rgba(60,40,25,.7)'; g.fillRect(a + 6, y + 5, 2, 2); g.fillRect(c - 8, y + 5, 2, 2); g.restore();
      }
      g.restore();
    } },
    troncos: { base: '#5A3A20', pintar: function (g, a, b, c, d) {
      var rnd = azar(17);
      g.save(); sombraChica(g);
      for (var y = b + 1; y < d; y += 18) {
        var col = variar('#9C6B3C', rnd, 0.07);
        var gr = g.createLinearGradient ? g.createLinearGradient(0, y, 0, y + 16) : null;
        if (gr && gr.addColorStop) { gr.addColorStop(0, PP.oscurecer(col, 1.2)); gr.addColorStop(0.45, col); gr.addColorStop(1, PP.oscurecer(col, 0.7)); g.fillStyle = gr; } else g.fillStyle = col;
        g.beginPath(); redondeado(g, a - 4, y, c - a + 8, 16, 8); g.fill();
        g.save(); g.shadowColor = 'transparent'; vetas(g, a, c, y, 16, rnd, 'rgba(60,35,20,.3)'); g.restore();
      }
      g.restore();
    } },
    guadua: { base: '#6E6A3A', pintar: function (g, a, b, c, d) {
      var rnd = azar(18);
      g.save(); sombraChica(g);
      for (var x = a + 1; x < c; x += 15) {
        var col = variar('#BBA75C', rnd, 0.06);
        var gr = g.createLinearGradient ? g.createLinearGradient(x, 0, x + 13, 0) : null;
        if (gr && gr.addColorStop) { gr.addColorStop(0, PP.oscurecer(col, 1.15)); gr.addColorStop(0.4, col); gr.addColorStop(1, PP.oscurecer(col, 0.75)); g.fillStyle = gr; } else g.fillStyle = col;
        g.fillRect(x, b, 13, d - b);
        g.save(); g.shadowColor = 'transparent';
        for (var y = b + 18 + rnd() * 20; y < d; y += 38 + rnd() * 8) {
          g.fillStyle = 'rgba(80,70,30,.6)'; g.fillRect(x, y, 13, 3);
          g.fillStyle = 'rgba(255,250,220,.45)'; g.fillRect(x, y + 3, 13, 1.2);
        }
        g.restore();
      }
      g.restore();
    } },
    bahareque: { base: '#EFE8D8', pintar: function (g, a, b, c, d) {
      var rnd = azar(19);
      g.save();
      for (var k = 0; k < 140; k++) { g.fillStyle = 'rgba(120,100,70,' + (0.05 + (rnd() + 0.5) * 0.08) + ')'; g.fillRect(a + (rnd() + 0.5) * (c - a), b + (rnd() + 0.5) * (d - b), 2, 2); }
      /* Un desconchado: se ve la caña del bahareque. */
      var cx = a + (c - a) * 0.62, cy = b + (d - b) * 0.6, rx = Math.min(40, (c - a) * 0.3), ry = Math.min(26, (d - b) * 0.28);
      var hueco = []; for (var t = 0; t < 18; t++) { var ang = t * Math.PI / 9; var f = 0.6 + (rnd() + 0.5) * 0.6; hueco.push([cx + Math.cos(ang) * rx * f, cy + Math.sin(ang) * ry * f]); }
      g.fillStyle = '#B89A6A'; poli(g, hueco); g.fill();
      g.save(); poli(g, hueco); g.clip();
      g.strokeStyle = '#7E5A30'; g.lineWidth = 3;
      for (var x = cx - rx - 10; x < cx + rx + 10; x += 8) { g.beginPath(); g.moveTo(x, cy - ry - 4); g.lineTo(x, cy + ry + 4); g.stroke(); }
      g.strokeStyle = '#94703F'; g.lineWidth = 2;
      for (var y = cy - ry; y < cy + ry; y += 9) { g.beginPath(); g.moveTo(cx - rx - 4, y); g.lineTo(cx + rx + 4, y + 2); g.stroke(); }
      g.restore();
      g.shadowColor = 'rgba(42,30,20,.35)'; g.shadowBlur = 2; g.shadowOffsetX = -1; g.shadowOffsetY = -1;
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; poli(g, hueco); g.stroke();
      g.restore();
    } },
    concreto: { base: '#A9A9A6', pintar: function (g, a, b, c, d) {
      var rnd = azar(20);
      g.save();
      g.strokeStyle = 'rgba(60,60,60,.25)'; g.lineWidth = 1;
      for (var y = b + 28; y < d; y += 28) { g.beginPath(); g.moveTo(a, y); g.lineTo(c, y); g.stroke(); }
      for (var y2 = b + 14; y2 < d; y2 += 28) for (var x = a + 20; x < c; x += 40) { g.fillStyle = 'rgba(50,50,50,.4)'; g.beginPath(); g.arc(x, y2, 1.8, 0, Math.PI * 2); g.fill(); }
      for (var k = 0; k < 90; k++) { g.fillStyle = 'rgba(70,70,70,' + (0.12 + (rnd() + 0.5) * 0.15) + ')'; g.beginPath(); g.arc(a + (rnd() + 0.5) * (c - a), b + (rnd() + 0.5) * (d - b), 0.6 + (rnd() + 0.5), 0, Math.PI * 2); g.fill(); }
      g.restore();
    } },
    corrugado: { base: '#9EA7B3', pintar: function (g, a, b, c, d) { ondas(g, a, b, c, d, '#9EA7B3', 8); } },
    vidrio: { base: '#5E6B78', pintar: function (g, a, b, c, d) {
      g.save();
      for (var y = b + 3; y < d; y += 46) for (var x = a + 3; x < c; x += 38) {
        var w = Math.min(34, c - x - 3), h = Math.min(42, d - y - 3);
        if (w < 6 || h < 6) continue;
        var gr = g.createLinearGradient ? g.createLinearGradient(x, y, x + w, y + h) : null;
        if (gr && gr.addColorStop) { gr.addColorStop(0, '#DDF0F5'); gr.addColorStop(0.5, '#AFD6E2'); gr.addColorStop(1, '#8EC0D2'); g.fillStyle = gr; } else g.fillStyle = '#BFE0EA';
        g.fillRect(x, y, w, h);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.beginPath(); g.moveTo(x + w * 0.2, y); g.lineTo(x + w * 0.42, y); g.lineTo(x, y + h * 0.5); g.lineTo(x, y + h * 0.28); g.closePath(); g.fill();
        g.restore();
      }
      g.restore();
    } },
    /* Solo techos */
    tejas: { base: '#7A2E22', techo: true, pintar: function (g, a, b, c, d) { escamas(g, a, b, c, d, { tipo: 'curva', ancho: 14, alto: 12, color: '#B5553C', semilla: 21 }); } },
    pizarra: { base: '#3E4250', techo: true, pintar: function (g, a, b, c, d) { escamas(g, a, b, c, d, { tipo: 'escama', ancho: 13, alto: 10, color: '#6E7280', semilla: 22 }); } },
    paja: { base: '#A9853E', techo: true, pintar: function (g, a, b, c, d) {
      var rnd = azar(23);
      g.save(); g.lineWidth = 1.3;
      for (var y = b - 6; y < d; y += 9) {
        g.save(); g.shadowColor = 'rgba(60,40,10,.45)'; g.shadowBlur = 2; g.shadowOffsetY = 2;
        g.fillStyle = variar('#D9B56A', rnd, 0.05); g.fillRect(a, y, c - a, 10); g.restore();
        for (var x = a; x < c; x += 2.2) {
          g.strokeStyle = ['#C49A45', '#E6C77E', '#B88C3C'][Math.floor((rnd() + 0.5) * 3) % 3];
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 1.5, y + 9 + rnd() * 3); g.stroke();
        }
      }
      g.restore();
    } },
    zinc: { base: '#8C96A3', techo: true, pintar: function (g, a, b, c, d) { ondas(g, a, b, c, d, '#A6AFBA', 7); } },
    tablillas: { base: '#6E4A2A', techo: true, pintar: function (g, a, b, c, d) { escamas(g, a, b, c, d, { tipo: 'tabla', ancho: 16, alto: 11, color: '#A8743F', semilla: 24, var: 0.1 }); } },
    tejaVerde: { base: '#1F4E45', techo: true, pintar: function (g, a, b, c, d) { escamas(g, a, b, c, d, { tipo: 'curva', ancho: 14, alto: 12, color: '#3E8E7E', semilla: 25 }); } }
  };
  C.materialesMuro = ['ladrillo', 'ladrilloClaro', 'adobe', 'piedra', 'sillar', 'madera', 'troncos', 'guadua', 'bahareque', 'concreto', 'corrugado', 'vidrio'];
  C.materialesTecho = ['tejas', 'pizarra', 'paja', 'zinc', 'tablillas', 'tejaVerde'];
  function caja(pts) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
  }
  /* Una pieza de cualquier forma, rellena con un material. */
  function conMaterial(nombre, o, forma, material, extra) {
    var m = MAT[material] || MAT.ladrillo, bb = caja(forma);
    return suelta(nombre, o, Object.assign({
      forma: forma, recto: true, color: m.base, altura: o.altura || 2, grosor: o.grosor || 3, semilla: 83,
      encima: function (g) { m.pintar(g, bb[0], bb[1], bb[2], bb[3]); }
    }, extra || {}));
  }
  C.material = function (nombre) { return MAT[nombre] || null; };

  /* Ladrillo (o bloque) suelto de un material. */
  var BLOQUE = { ladrillo: '#B5553C', ladrilloClaro: '#E2C27A', adobe: '#C89060', sillar: '#CFC7B4', concreto: '#A9A9A6', piedra: '#9A9AA4' };
  C.ladrillo = function (o) {
    o = o || {};
    var m = o.material || 'ladrillo', tam = m === 'adobe' || m === 'sillar' ? [56, 28] : [48, 22];
    return suelta('ladrillo', o, { forma: F.rect(tam[0], tam[1]), color: o.color || BLOQUE[m] || BLOQUE.ladrillo, altura: o.altura || 2, semilla: 81 });
  };
  /* Muro de cualquier material (por defecto ladrillo). */
  C.muro = function (o) {
    o = o || {};
    var w = o.ancho || 150, h = o.alto || 84;
    return conMaterial('muro', o, F.rect(w, h), o.material || 'ladrillo');
  };
  /* Bloque de juguete: cuadrado con un recuadro en relieve. */
  C.bloque = function (o) {
    o = o || {};
    var t = o.lado || 50;
    return suelta('bloque', o, {
      forma: F.rect(t, t), color: o.color || '#E07A3F', altura: o.altura || 2, grosor: 3, semilla: 85,
      encima: function (g) {
        g.save(); g.lineWidth = 3;
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.strokeRect(-t / 2 + 7, -t / 2 + 7, t - 14, t - 14);
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.strokeRect(-t / 2 + 9, -t / 2 + 9, t - 14, t - 14);
        g.restore();
      }
    });
  };
  /* Viga de cartón con agujeros (horizontal). */
  C.viga = function (o) {
    o = o || {};
    var L = o.largo || 160;
    return suelta('viga', o, {
      forma: F.rect(L, 22), color: '#C89B62', altura: o.altura || 2, carton: true, semilla: 87,
      encima: function (g) {
        g.fillStyle = 'rgba(42,30,20,.6)';
        for (var x = -L / 2 + 14; x <= L / 2 - 14; x += 22) { g.beginPath(); g.arc(x, 0, 4.5, 0, Math.PI * 2); g.fill(); }
      }
    });
  };
  /* Columna corta con capitel y base anchos. */
  C.columna = function (o) {
    o = o || {};
    return suelta('columna', o, {
      forma: [[-27, -46], [27, -46], [27, -36], [17, -36], [17, 36], [27, 36], [27, 46], [-27, 46], [-27, 36], [-17, 36], [-17, -36], [-27, -36]],
      color: o.color || '#E9DCC0', altura: 2, grosor: 3, recto: true, semilla: 89,
      encima: function (g) {
        g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2;
        [-8, 0, 8].forEach(function (x) { g.beginPath(); g.moveTo(x, -32); g.lineTo(x, 32); g.stroke(); });
      }
    });
  };
  /* Columna de piedra gris: más corta y ancha, con estrías marcadas (variante de la columna). */
  C.columnaPiedra = function (o) {
    o = o || {};
    return suelta('columnaPiedra', o, {
      forma: [[-34, -36], [34, -36], [34, -26], [24, -26], [24, 26], [34, 26], [34, 36], [-34, 36], [-34, 26], [-24, 26], [-24, -26], [-34, -26]],
      color: o.color || '#9A9CA8', altura: 2, grosor: 3, recto: true, semilla: 90,
      encima: function (g) {
        g.save(); g.lineWidth = 3;
        [-14, -5, 4, 13].forEach(function (x) {
          g.strokeStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(x, -24); g.lineTo(x, 24); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(x + 2, -24); g.lineTo(x + 2, 24); g.stroke();
        });
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-34, -36, 68, 4);
        g.restore();
      }
    });
  };
  /* Arco de puente: medio anillo con patas. */
  C.arco = function (o) {
    o = o || {};
    var R = 56, r = 30, pts = [];
    for (var k = 0; k <= 18; k++) { var a = Math.PI + k * Math.PI / 18; pts.push([R * Math.cos(a), R * Math.sin(a) + 14]); }
    pts.push([R, 34]); pts.push([r, 34]);
    for (var k2 = 18; k2 >= 0; k2--) { var a2 = Math.PI + k2 * Math.PI / 18; pts.push([r * Math.cos(a2), r * Math.sin(a2) + 14]); }
    pts.push([-r, 34]); pts.push([-R, 34]);
    return suelta('arco', o, { forma: pts, recto: true, color: o.color || '#C9A570', altura: 2, grosor: 3, carton: !!o.carton, semilla: 91 });
  };
  /* Rampa (cuña). */
  C.rampa = function (o) {
    o = o || {};
    return suelta('rampa', o, { forma: [[-52, 24], [52, 24], [52, -24]], color: o.color || '#3E8E7E', altura: 2, grosor: 3, semilla: 93 });
  };
  /* Escalera de tres escalones. */
  C.escalera = function (o) {
    o = o || {};
    return suelta('escalera', o, {
      forma: [[-45, 30], [45, 30], [45, -30], [15, -30], [15, -10], [-15, -10], [-15, 10], [-45, 10]],
      color: o.color || '#D9A441', altura: 2, grosor: 3, recto: true, semilla: 95
    });
  };
  /* Techos: 6 formas × cualquier material. Sin material, el triángulo liso de siempre. */
  var FORMA_TECHO = {
    dosAguas: [[-50, 20], [0, -26], [50, 20]],
    dosAguasLado: [[-62, 20], [-38, -22], [38, -22], [62, 20]],
    unaAgua: [[-50, 20], [-50, -4], [50, -24], [50, 20]],
    plano: [[-56, 10], [-56, -4], [-50, -10], [50, -10], [56, -4], [56, 10]],
    conico: [[-28, 30], [0, -46], [28, 30]],
    cupula: (function () { var p = [[-46, 22]]; for (var k = 0; k <= 20; k++) { var a = Math.PI + k * Math.PI / 20; p.push([46 * Math.cos(a), 22 + 44 * Math.sin(a)]); } p.push([46, 22]); return p; })()
  };
  C.formasTecho = Object.keys(FORMA_TECHO);
  C.techo = function (o) {
    o = o || {};
    var forma = FORMA_TECHO[o.forma] || FORMA_TECHO.dosAguas;
    if (!o.material) return suelta('techo', o, { forma: forma.map(function (p) { return [p[0] * 0.92, p[1] * 0.92]; }), color: o.color || '#C2453A', altura: 3, semilla: 97 });
    return conMaterial('techo', o, forma, o.material, { altura: o.altura || 3 });
  };
  /* Puerta suelta con picaporte. */
  C.puerta = function (o) {
    o = o || {};
    return suelta('puerta', o, {
      forma: [[-16, 28], [-16, -18], [-10, -26], [10, -26], [16, -18], [16, 28]], color: o.color || '#7E4A2A', altura: 2, semilla: 99,
      encima: function (g) { g.fillStyle = '#E9B44C'; g.beginPath(); g.arc(9, 4, 3, 0, Math.PI * 2); g.fill(); }
    });
  };
  /* Ventana suelta con marco y cruz. */
  C.ventanaCasa = function (o) {
    o = o || {};
    return suelta('ventanaCasa', o, {
      forma: F.rect(36, 36), color: o.color || '#F1E4C6', altura: 2, semilla: 101,
      encima: function (g) {
        g.fillStyle = '#CFE8F2'; g.fillRect(-13, -13, 26, 26);
        g.fillStyle = o.color || '#F1E4C6'; g.fillRect(-2, -13, 4, 26); g.fillRect(-13, -2, 26, 4);
      }
    });
  };
  /* Engranaje de 10 dientes con agujero. */
  C.engranaje = function (o) {
    o = o || {};
    var R = o.r || 30, d = 10, pts = [];
    for (var k = 0; k < d * 4; k++) {
      var a = k * Math.PI * 2 / (d * 4), rr = (k % 4 === 0 || k % 4 === 1) ? R : R * 0.78;
      pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
    return suelta('engranaje', o, {
      forma: pts, recto: true, color: o.color || '#8C8FA8', altura: 2, grosor: 3, semilla: 103,
      encima: function (g) { g.fillStyle = 'rgba(42,30,20,.65)'; g.beginPath(); g.arc(0, 0, R * 0.28, 0, Math.PI * 2); g.fill(); }
    });
  };
  /* Tuerca: hexágono con agujero. */
  C.tuerca = function (o) {
    o = o || {};
    return suelta('tuerca', o, {
      forma: F.poligono(6, o.r || 18, 0), recto: true, color: '#B8BCCF', altura: 2, semilla: 105,
      encima: function (g) { g.fillStyle = 'rgba(42,30,20,.65)'; g.beginPath(); g.arc(0, 0, (o.r || 18) * 0.42, 0, Math.PI * 2); g.fill(); }
    });
  };
  /* Cono de obra: naranja con franja blanca, sobre base cuadrada. */
  C.cono = function (o) {
    o = o || {};
    var base = PP.pieza({ forma: F.rect(48, 10), color: '#E07A3F', altura: 2, semilla: 107, clave: clave('cono-base', o) });
    var cuerpo = PP.pieza({
      forma: [[-20, 18], [-6, -26], [6, -26], [20, 18]], color: '#F08A3C', altura: 3, semilla: 109, clave: clave('cono', o),
      encima: function (g) { g.fillStyle = '#FFF6DC'; g.beginPath(); g.moveTo(-13, -4); g.lineTo(13, -4); g.lineTo(16, 6); g.lineTo(-16, 6); g.closePath(); g.fill(); }
    });
    return grupo([[base, 0, 22], [cuerpo, 0, 0]]);
  };
  /* Andamio: tres parantes y tres travesaños de cartón. */
  C.andamio = function (o) {
    o = o || {};
    var parante = PP.pieza({ forma: F.rect(10, 110), color: '#C89B62', altura: 2, semilla: 111, clave: clave('andamio-p', o) });
    var trav = PP.pieza({ forma: F.rect(110, 10), color: '#B48853', altura: 3, semilla: 113, clave: clave('andamio-t', o) });
    return grupo([[parante, -50, 0], [parante, 0, 0], [parante, 50, 0], [trav, 0, -40], [trav, 0, 0], [trav, 0, 40]]);
  };
  /* Grúa: torre, pluma, contrapeso y gancho. */
  C.grua = function (o) {
    o = o || {};
    var col = o.color || '#F2C14E';
    var torre = PP.pieza({
      forma: F.rect(20, 120), color: col, altura: 2, semilla: 115, clave: clave('grua-torre', o),
      encima: function (g) {
        g.strokeStyle = 'rgba(42,30,20,.45)'; g.lineWidth = 2;
        for (var y = -56; y < 56; y += 16) { g.beginPath(); g.moveTo(-8, y); g.lineTo(8, y + 16); g.stroke(); }
      }
    });
    var pluma = PP.pieza({ forma: F.rect(140, 14), color: col, altura: 3, semilla: 117, clave: clave('grua-pluma', o) });
    var peso = PP.pieza({ forma: F.rect(24, 20), color: '#8C8FA8', altura: 3, semilla: 119, clave: clave('grua-peso', o) });
    var gancho = PP.pieza({ forma: [[-8, -6], [8, -6], [8, 6], [0, 12], [-8, 6]], color: '#3B2F25', altura: 3, recto: true, semilla: 121, clave: clave('grua-gancho', o) });
    var g = grupo([[torre, 0, 0], [pluma, 40, -62], [peso, -18, -50], [gancho, 92, -10]]);
    var dib = g.dibujar;
    g.dibujar = function (ctx, x, y, a) {
      if (!ctx) return;
      ctx.save(); ctx.strokeStyle = '#3B2F25'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + 92, y - 56); ctx.lineTo(x + 92, y - 16); ctx.stroke(); ctx.restore();
      dib(ctx, x, y, a);
    };
    return g;
  };

  /* Portal de castillo de ladrillo: dos torres con chapiteles, muro almenado con arco y reja.
     Genérico: sin escudos, sin letrero y sin nombres. Mide unos 300 × 300 (base en y = 130). */
  function ladrillos(x0, y0, x1, y1) {
    return function (g) {
      g.save(); g.strokeStyle = 'rgba(233,220,192,.55)'; g.lineWidth = 1.2;
      for (var y = y0, j = 0; y < y1; y += 11, j++) {
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
        for (var x = x0 + (j % 2 ? 11 : 0); x < x1; x += 22) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 11); g.stroke(); }
      }
      g.restore();
    };
  }
  function almenas(x0, x1, y, alto, paso) {
    var pts = [], arriba = false;
    for (var x = x0; x < x1; x += paso) {
      var x2 = Math.min(x + paso, x1);
      pts.push([x, arriba ? y - alto : y]); pts.push([x2, arriba ? y - alto : y]);
      arriba = !arriba;
    }
    return pts;
  }
  C.portal = function (o) {
    o = o || {};
    var LAD = o.color || '#B5553C', TEJA = o.techo || '#9E3B2E', CORNISA = '#E9DCC0';
    function arcoPts(cx, cy, r, desde, hasta, n) { var p = []; for (var k = 0; k <= n; k++) { var a = desde + (hasta - desde) * k / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
    /* Reja dentro del arco, con el jardín detrás. */
    var hueco = [[-58, 130], [-58, 40]].concat(arcoPts(0, 40, 58, Math.PI, 2 * Math.PI, 20)).concat([[58, 40], [58, 130]]);
    var reja = PP.pieza({
      forma: hueco, recto: true, color: '#9DBF8A', altura: 1, grosor: 1, clave: clave('portal-reja', o),
      encima: function (g) {
        g.fillStyle = '#2E2A36';
        for (var x = -54; x <= 54; x += 9) g.fillRect(x - 1.5, -20, 3, 150);
        g.fillRect(-58, 62, 116, 4); g.fillRect(-58, 110, 116, 4);
      }
    });
    /* Muro con arco y almenas arriba. */
    var muro = [[-87, 130], [-87, -45]].concat(almenas(-87, 87, -45, 12, 14)).concat([[87, -45], [87, 130], [58, 130], [58, 40]])
      .concat(arcoPts(0, 40, 58, 2 * Math.PI, Math.PI, 20)).concat([[-58, 40], [-58, 130]]);
    var pared = PP.pieza({ forma: muro, recto: true, color: LAD, altura: 2, grosor: 3, semilla: 131, clave: clave('portal-muro', o), encima: ladrillos(-87, -45, 87, 130) });
    /* Torre: cuerpo de ladrillo con dos ventanas angostas y una cornisa. */
    var torre = PP.pieza({
      forma: [[-28, 130], [-28, -70], [28, -70], [28, 130]], recto: true, color: LAD, altura: 3, grosor: 3, semilla: 133, clave: clave('portal-torre', o),
      encima: function (g) {
        ladrillos(-28, -70, 28, 130)(g);
        g.fillStyle = '#2E2A36'; g.fillRect(-6, -40, 12, 22); g.fillRect(-6, 60, 12, 26);
        g.fillStyle = CORNISA; g.fillRect(-28, -70, 56, 6);
      }
    });
    var capitel = PP.pieza({
      forma: [[-36, -68], [-36, -86]].concat(almenas(-36, 36, -86, 8, 12)).concat([[36, -86], [36, -68]]),
      recto: true, color: LAD, altura: 4, grosor: 2, semilla: 135, clave: clave('portal-capitel', o),
      encima: function (g) { g.fillStyle = CORNISA; g.fillRect(-36, -72, 72, 4); }
    });
    var chapitel = PP.pieza({ forma: [[-26, -88], [0, -160], [26, -88]], recto: true, color: TEJA, altura: 4, semilla: 137, clave: clave('portal-chapitel', o) });
    var torrecilla = PP.pieza({ forma: [[-9, -86], [-9, -98], [0, -116], [9, -98], [9, -86]], recto: true, color: TEJA, altura: 5, grosor: 1, semilla: 139, clave: clave('portal-torrecilla', o) });
    var partes = [[reja, 0, 0], [pared, 0, 0]];
    [-115, 115].forEach(function (x) {
      partes.push([torre, x, 0], [capitel, x, 0], [chapitel, x, 0], [torrecilla, x - 30, 0], [torrecilla, x + 30, 0]);
    });
    return grupo(partes);
  };

  /* ================= D2. Aberturas: puertas y ventanas ================= */
  var MARCO = '#F1E4C6', VIDRIO = '#CFE8F2';
  function arcoArriba(w, h, n) {
    /* Rectángulo con arco de medio punto arriba; base en y = h/2. */
    var r = w / 2, p = [[-r, h / 2], [-r, -h / 2 + r]];
    for (var k = 0; k <= (n || 16); k++) { var a = Math.PI + k * Math.PI / (n || 16); p.push([r * Math.cos(a), -h / 2 + r + r * Math.sin(a)]); }
    p.push([r, -h / 2 + r]); p.push([r, h / 2]);
    return p;
  }
  C.ventanaArco = function (o) {
    o = o || {};
    return suelta('ventanaArco', o, {
      forma: arcoArriba(40, 60), recto: true, color: o.color || MARCO, altura: 2, semilla: 161,
      encima: function (g) {
        g.fillStyle = VIDRIO; poli(g, arcoArriba(28, 48)); g.fill();
        g.fillStyle = o.color || MARCO; g.fillRect(-2, -24, 4, 48); g.fillRect(-14, 2, 28, 4);
      }
    });
  };
  C.ventanaRedonda = function (o) {
    o = o || {};
    return suelta('ventanaRedonda', o, {
      forma: F.circulo(22), color: o.color || MARCO, altura: 2, semilla: 163,
      encima: function (g) {
        g.fillStyle = VIDRIO; g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill();
        g.fillStyle = o.color || MARCO; g.fillRect(-2, -15, 4, 30); g.fillRect(-15, -2, 30, 4);
      }
    });
  };
  C.ventanaPostigos = function (o) {
    o = o || {};
    var col = o.postigo || '#3E8E7E';
    var postigo = PP.pieza({
      forma: F.rect(18, 40), color: col, altura: 3, semilla: 165, clave: clave('postigo', o),
      encima: function (g) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; for (var y = -16; y <= 16; y += 5) { g.beginPath(); g.moveTo(-6, y); g.lineTo(6, y + 2); g.stroke(); } }
    });
    return grupo([[C.ventanaCasa(), 0, 0], [postigo, -29, 0], [postigo, 29, 0]]);
  };
  C.puertaDoble = function (o) {
    o = o || {};
    return suelta('puertaDoble', o, {
      forma: arcoArriba(56, 76), recto: true, color: o.color || '#8A5A32', altura: 2, semilla: 167,
      encima: function (g) {
        var rnd = azar(168);
        for (var x = -26; x < 26; x += 8.6) { g.fillStyle = variar(o.color || '#8A5A32', rnd, 0.06); g.fillRect(x, -40, 8, 80); }
        g.fillStyle = 'rgba(40,25,15,.6)'; g.fillRect(-1, -40, 2, 80);
        g.fillStyle = '#E9B44C'; g.beginPath(); g.arc(-6, 8, 2.6, 0, Math.PI * 2); g.arc(6, 8, 2.6, 0, Math.PI * 2); g.fill();
      }
    });
  };
  C.porton = function (o) {
    o = o || {};
    return suelta('porton', o, {
      forma: F.rect(92, 64), color: o.color || '#C9CDD8', altura: 2, grosor: 3, semilla: 169,
      encima: function (g) {
        for (var y = -32; y < 32; y += 13) {
          g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-46, y, 92, 2);
          g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-46, y + 11, 92, 2);
        }
        g.fillStyle = '#6E6A78'; g.fillRect(-10, 22, 20, 3);
      }
    });
  };
  C.reja = function (o) {
    o = o || {};
    var col = o.color || '#2E2A36';
    var barra = PP.pieza({ forma: [[-2.5, 30], [-2.5, -26], [0, -32], [2.5, -26], [2.5, 30]], recto: true, color: col, altura: 2, grosor: 1, semilla: 171, clave: clave('reja-barra', o) });
    var riel = PP.pieza({ forma: F.rect(84, 5), color: col, altura: 3, grosor: 1, semilla: 173, clave: clave('reja-riel', o) });
    var partes = [];
    for (var x = -36; x <= 36; x += 12) partes.push([barra, x, 0]);
    partes.push([riel, 0, -14], [riel, 0, 18]);
    return grupo(partes);
  };
  C.vitral = function (o) {
    o = o || {};
    return suelta('vitral', o, {
      forma: arcoArriba(46, 70), recto: true, color: '#3B3542', altura: 2, semilla: 175,
      encima: function (g) {
        var cols = ['#E05A3A', '#F2C14E', '#3F7CC2', '#3E8E7E', '#7A5CA8', '#EFA0B0'], rnd = azar(176), k = 0;
        g.save(); poli(g, arcoArriba(38, 62)); g.clip();
        for (var y = -31; y < 31; y += 12) for (var x = -19; x < 19; x += 12.7) {
          g.fillStyle = cols[(k++ + Math.floor((rnd() + 0.5) * 3)) % cols.length];
          poli(g, [[x + 1, y + 1], [x + 12, y + 1 + rnd() * 3], [x + 11.5, y + 11], [x + 1 + rnd() * 2, y + 11]]); g.fill();
        }
        g.restore();
        g.fillStyle = 'rgba(255,255,255,.18)'; poli(g, [[-19, 10], [-19, -6], [4, -31], [16, -31]]); g.fill();
      }
    });
  };

  /* ================= D3. Detalles de fachada ================= */
  C.chimenea = function (o) {
    o = o || {};
    return conMaterial('chimenea', o, [[-14, 30], [-14, -22], [-18, -22], [-18, -32], [18, -32], [18, -22], [14, -22], [14, 30]], o.material || 'ladrillo');
  };
  C.balcon = function (o) {
    o = o || {};
    var col = o.color || '#E9DCC0';
    var losa = PP.pieza({ forma: F.rect(104, 10), color: col, altura: 2, grosor: 3, semilla: 177, clave: clave('balcon-losa', o) });
    var pasamanos = PP.pieza({ forma: F.rect(104, 6), color: col, altura: 3, grosor: 2, semilla: 179, clave: clave('balcon-pasa', o) });
    var poste = PP.pieza({ forma: F.rect(6, 26), color: PP.oscurecer(col, 0.85), altura: 2, grosor: 1, semilla: 181, clave: clave('balcon-poste', o) });
    var partes = [];
    for (var x = -46; x <= 46; x += 11.5) partes.push([poste, x, -4]);
    partes.push([losa, 0, 12], [pasamanos, 0, -18]);
    return grupo(partes);
  };
  C.toldo = function (o) {
    o = o || {};
    var pts = [[-50, -16], [50, -16], [58, 10]];
    for (var k = 0; k <= 8; k++) { var x = 58 - k * 14.5; pts.push([x, 10]); pts.push([x - 7.25, 17]); }
    pts.pop(); pts.push([-58, 10]);
    var a = o.color || '#C2453A';
    return suelta('toldo', o, {
      forma: pts, recto: true, color: '#FFF6DC', altura: 3, semilla: 183,
      encima: function (g) {
        g.fillStyle = a;
        for (var i = 0; i < 8; i += 2) { var x0 = -58 + i * 14.5, x1 = x0 + 14.5; poli(g, [[x0 + 8 - i * 1.0, -16], [x1 + 8 - (i + 1) * 1.0, -16], [x1, 20], [x0, 20]]); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-58, 6, 116, 4);
      }
    });
  };
  C.escaleraExterior = function (o) {
    o = o || {};
    var escalones = conMaterial('escaleraExterior', o, [[-50, 34], [50, 34], [50, -34], [26, -34], [26, -17], [0, -17], [0, 0], [-25, 0], [-25, 17], [-50, 17]], o.material || 'sillar');
    var baranda = PP.pieza({ forma: [[-52, 4], [44, -58], [48, -52], [-48, 10]], recto: true, color: '#3B3542', altura: 4, grosor: 1, semilla: 185, clave: clave('escalera-baranda', o) });
    var poste = PP.pieza({ forma: F.rect(5, 26), color: '#3B3542', altura: 3, grosor: 1, semilla: 187, clave: clave('escalera-poste', o) });
    return grupo([[escalones, 0, 0], [poste, -37, 6], [poste, -12, -11], [poste, 13, -28], [poste, 38, -45], [baranda, 0, 0]]);
  };
  C.torre = function (o) {
    o = o || {};
    var cuerpo = conMaterial('torre', o, F.rect(56, 120), o.material || 'piedra', { altura: 3 });
    var corona = conMaterial('torre-corona', o, [[-34, 8], [-34, -6]].concat(almenas(-34, 34, -6, 10, 11)).concat([[34, -6], [34, 8]]), o.material || 'piedra', { altura: 4 });
    var punta = C.techo({ forma: 'conico', material: o.techo || 'pizarra', altura: 4 });
    return grupo([[cuerpo, 0, 30], [corona, 0, -36], [punta, 0, -80]]);
  };
  C.almenas = function (o) {
    o = o || {};
    return conMaterial('almenas', o, [[-62, 14], [-62, -6]].concat(almenas(-62, 62, -6, 12, 13)).concat([[62, -6], [62, 14]]), o.material || 'piedra');
  };
  C.puente = function (o) {
    o = o || {};
    var tablero = conMaterial('puente-tablero', o, F.rect(170, 14), 'madera', { altura: 2 });
    var poste = PP.pieza({ forma: F.rect(12, 44), color: '#8A5A32', altura: 3, grosor: 2, semilla: 189, clave: clave('puente-poste', o) });
    var g = grupo([[tablero, 0, 0], [poste, -80, -14], [poste, 80, -14], [poste, 0, -14]]);
    var dib = g.dibujar;
    g.dibujar = function (ctx, x, y, a) {
      dib(ctx, x, y, a);
      if (!ctx) return;
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#B8935A'; ctx.lineWidth = 2.5;
      [-28, -18].forEach(function (yy) { ctx.beginPath(); ctx.moveTo(-80, yy); ctx.quadraticCurveTo(-40, yy + 8, 0, yy); ctx.quadraticCurveTo(40, yy + 8, 80, yy); ctx.stroke(); });
      ctx.restore();
    };
    return g;
  };
  /* Farol de pared (no de poste): soporte corto y farol con luz cálida. */
  C.farol = function (o) {
    o = o || {};
    var soporte = PP.pieza({ forma: [[-22, -16], [-4, -16], [-4, -12], [-18, -12], [-18, 4], [-22, 4]], recto: true, color: '#3B3542', altura: 2, grosor: 1, semilla: 191, clave: clave('farol-soporte', o) });
    var farol = PP.pieza({
      forma: [[-10, 18], [-12, -6], [-6, -16], [6, -16], [12, -6], [10, 18]], recto: true, color: '#3B3542', altura: 3, semilla: 193, clave: clave('farol', o),
      encima: function (g) { g.fillStyle = '#FFD86B'; g.fillRect(-7, -6, 14, 20); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-5, -4, 3, 15); }
    });
    return grupo([[soporte, 0, 0], [farol, 6, 0]]);
  };

  /* ================= D4. Suelos y caminos (con material) ================= */
  Object.assign(MAT, {
    baldosa: { base: '#9A8F80', suelo: true, pintar: function (g, a, b, c, d) {
      for (var y = b, j = 0; y < d; y += 16, j++) for (var x = a, i = 0; x < c; x += 16, i++) { g.fillStyle = (i + j) % 2 ? '#3B3542' : '#EFE8D8'; g.fillRect(x + 1, y + 1, 14, 14); }
    } },
    adoquin: { base: '#5E5246', suelo: true, pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 13, largo: 19, junta: 2.5, colores: ['#8E7F70', '#9C8C7A', '#7E7062'], semilla: 31, redondo: 4 }); } },
    tablones: { base: '#6E4A2A', suelo: true, pintar: function (g, a, b, c, d) { hiladas(g, a, b, c, d, { alto: 13, largo: 70, junta: 1.5, colores: ['#C8955A', '#B98549', '#D3A066'], semilla: 32, var: 0.05 }); } },
    grava: { base: '#B8A88E', suelo: true, pintar: function (g, a, b, c, d) {
      var rnd = azar(33);
      g.save(); g.shadowColor = 'rgba(42,30,20,.4)'; g.shadowBlur = 1; g.shadowOffsetX = 0.6; g.shadowOffsetY = 0.8;
      for (var k = 0; k < (c - a) * (d - b) / 14; k++) {
        g.fillStyle = ['#8E8F98', '#A79A86', '#C9BFAE', '#7E7268'][Math.floor((rnd() + 0.5) * 4) % 4];
        g.beginPath(); g.ellipse ? g.ellipse(a + (rnd() + 0.5) * (c - a), b + (rnd() + 0.5) * (d - b), 2 + (rnd() + 0.5) * 2, 1.5 + (rnd() + 0.5) * 1.5, rnd() * 3, 0, Math.PI * 2) : g.rect(a, b, 2, 2); g.fill();
      }
      g.restore();
    } },
    caminoPiedras: { base: '#8DBA6A', suelo: true, pintar: function (g, a, b, c, d) {
      var rnd = azar(34), cy = (b + d) / 2;
      g.save(); sombraChica(g);
      for (var x = a + 14; x < c - 6; x += 30) {
        var y = cy + Math.sin(x / 25) * 8, r = 11 + (rnd() + 0.5) * 3, p = [];
        for (var t = 0; t < 9; t++) { var an = t * Math.PI * 2 / 9; p.push([x + Math.cos(an) * r * (0.8 + (rnd() + 0.5) * 0.3), y + Math.sin(an) * r * 0.7 * (0.8 + (rnd() + 0.5) * 0.3)]); }
        g.fillStyle = variar('#B4B4BC', rnd, 0.06); poli(g, p); g.fill();
      }
      g.restore();
    } },
    asfalto: { base: '#4A4A52', suelo: true, pintar: function (g, a, b, c, d) {
      var rnd = azar(35);
      for (var k = 0; k < (c - a) * (d - b) / 18; k++) { g.fillStyle = 'rgba(' + (rnd() > 0 ? '255,255,255,.12' : '0,0,0,.2') + ')'; g.fillRect(a + (rnd() + 0.5) * (c - a), b + (rnd() + 0.5) * (d - b), 1.5, 1.5); }
      g.fillStyle = '#F2C14E'; for (var x = a + 6; x < c; x += 30) g.fillRect(x, (b + d) / 2 - 2, 16, 4);
    } }
  });
  C.materialesSuelo = ['baldosa', 'adoquin', 'tablones', 'grava', 'caminoPiedras', 'asfalto'];
  C.suelo = function (o) {
    o = o || {};
    return conMaterial('suelo', o, F.rect(o.ancho || 130, o.alto || 70), o.material || 'baldosa', { altura: 1, grosor: 2 });
  };

  /* ================= D5. Obra ================= */
  C.pilaLadrillos = function (o) {
    o = o || {};
    var l = C.ladrillo({ material: o.material || 'ladrillo' }), partes = [];
    [[-50, 18], [0, 18], [50, 18], [-25, -6], [25, -6], [0, -30]].forEach(function (p) { partes.push([l, p[0] * 0.98, p[1]]); });
    return grupo(partes);
  };
  C.tablonesApilados = function (o) {
    o = o || {};
    var t = C.tabla({ largo: 110 });
    return grupo([[t, -4, 18], [t, 6, 0], [t, -2, -18]]);
  };
  C.saco = function (o) {
    o = o || {};
    return suelta('saco', o, {
      forma: [[-26, 30], [-30, 0], [-26, -26], [-18, -32], [18, -32], [26, -26], [30, 0], [26, 30]], recto: true, color: o.color || '#E6D8B8', altura: 2, semilla: 195,
      encima: function (g) {
        g.fillStyle = '#8C8FA8'; g.fillRect(-30, -6, 60, 16);
        g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-18, -32); g.lineTo(-14, -22); g.lineTo(18, -22); g.lineTo(18, -32); g.stroke();
      }
    });
  };
  C.balde = function (o) {
    o = o || {};
    var cuerpo = PP.pieza({
      forma: [[-18, 22], [-22, -18], [22, -18], [18, 22]], recto: true, color: o.color || '#8C96A3', altura: 2, semilla: 197, clave: clave('balde', o),
      encima: function (g) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-22, -18, 44, 4); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-21, 4, 42, 3); }
    });
    var g = grupo([[cuerpo, 0, 0]]);
    var dib = g.dibujar;
    g.dibujar = function (ctx, x, y, a) {
      if (ctx) { ctx.save(); ctx.strokeStyle = '#3B3542'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 16, 20, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.restore(); }
      dib(ctx, x, y, a);
    };
    return g;
  };
  C.carretilla = function (o) {
    o = o || {};
    var col = o.color || '#3F7CC2';
    var bandeja = PP.pieza({ forma: [[-34, -16], [30, -16], [20, 10], [-26, 10]], recto: true, color: col, altura: 3, semilla: 199, clave: clave('carretilla', o) });
    var mango = PP.pieza({ forma: [[24, -6], [52, 2], [50, 9], [20, 2]], recto: true, color: '#8A5A32', altura: 2, grosor: 2, semilla: 201, clave: clave('carretilla-mango', o) });
    var pata = PP.pieza({ forma: F.rect(6, 18), color: '#3B3542', altura: 2, grosor: 1, semilla: 203, clave: clave('carretilla-pata', o) });
    var rueda = PP.pieza({
      forma: F.circulo(13), color: '#2B2530', altura: 3, semilla: 59, clave: clave('auto-rueda', { r: 13 }),
      encima: function (g) { g.fillStyle = '#B8BCCF'; g.beginPath(); g.arc(0, 0, 6.8, 0, Math.PI * 2); g.fill(); }
    });
    return grupo([[mango, 0, 0], [pata, 18, 18], [bandeja, 0, 0], [rueda, -30, 18]]);
  };

  /* ================= E. Vehículos (vista de lado, el frente a la izquierda) =================
     Autos genéricos, sin marcas. Cada uno: carrocería con ventanas, puertas y luces,
     y dos ruedas con su rin. El suelo queda en y ≈ 31. */
  function auto(nombre, o, d) {
    var r = d.r || 13;
    var cuerpo = PP.pieza({
      forma: d.cuerpo, color: o.color || d.color, altura: 2, grosor: 3, semilla: d.semilla, clave: clave(nombre, o),
      encima: function (g) {
        g.save(); sombraChica(g); g.fillStyle = '#CFE8F2';
        d.ventanas.forEach(function (v) { g.beginPath(); v.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); g.fill(); });
        g.restore();
        g.strokeStyle = 'rgba(30,20,38,.35)'; g.lineWidth = 1.5;
        (d.puertas || []).forEach(function (x) { g.beginPath(); g.moveTo(x, d.altoPuerta || -14); g.lineTo(x, 12); g.stroke(); });
        g.fillStyle = '#FFF3C4'; g.fillRect(d.faro[0], d.faro[1], 6, 5);
        g.fillStyle = '#C2453A'; g.fillRect(d.cola[0], d.cola[1], 4, 6);
        if (d.extra) d.extra(g);
      }
    });
    var rueda = PP.pieza({
      forma: F.circulo(r), color: '#2B2530', altura: 3, semilla: 59, clave: clave('auto-rueda', { r: r }),
      encima: function (g) {
        g.fillStyle = '#B8BCCF'; g.beginPath(); g.arc(0, 0, r * 0.52, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#6E6A78'; g.beginPath(); g.arc(0, 0, r * 0.18, 0, Math.PI * 2); g.fill();
      }
    });
    return grupo([[cuerpo, 0, 0]].concat(d.ruedas.map(function (x) { return [rueda, x, 18]; })));
  }
  /* Furgoneta alta de pasajeros. */
  C.furgoneta = function (o) {
    o = o || {};
    return auto('furgoneta', o, {
      color: '#F2C14E', semilla: 141, ruedas: [-40, 40],
      cuerpo: [[-64, 16], [-64, 0], [-60, -10], [-50, -46], [-44, -50], [58, -50], [63, -45], [64, 16]],
      ventanas: [[[-48, -42], [-36, -44], [-36, -24], [-54, -24]], [[-30, -44], [-6, -44], [-6, -24], [-30, -24]], [[0, -44], [24, -44], [24, -24], [0, -24]], [[30, -44], [56, -44], [56, -24], [30, -24]]],
      puertas: [-33, 27], altoPuerta: -22, faro: [-63, -6], cola: [60, -18]
    });
  };
  /* Cupé descapotable, pequeño y bajo. */
  C.cupe = function (o) {
    o = o || {};
    return auto('cupe', o, {
      color: '#D9453A', semilla: 143, ruedas: [-34, 34],
      cuerpo: [[-55, 16], [-55, -2], [-48, -10], [-26, -14], [-12, -28], [14, -30], [30, -14], [53, -11], [55, 16]],
      ventanas: [[[-9, -25], [12, -27], [24, -15], [-20, -14]]],
      puertas: [-12, 24], faro: [-54, -4], cola: [50, -8]
    });
  };
  /* Sedán largo y elegante. */
  C.sedanLargo = function (o) {
    o = o || {};
    return auto('sedanLargo', o, {
      color: '#2E2A36', semilla: 145, ruedas: [-46, 46],
      cuerpo: [[-70, 16], [-70, -4], [-62, -10], [-36, -14], [-20, -32], [30, -33], [42, -15], [68, -12], [70, 16]],
      ventanas: [[[-17, -29], [4, -30], [4, -17], [-30, -16]], [[9, -30], [27, -30], [37, -17], [9, -17]]],
      puertas: [-20, 6, 38], faro: [-69, -6], cola: [66, -9],
      extra: function (g) { g.fillStyle = 'rgba(233,236,242,.7)'; g.fillRect(-66, 2, 132, 2.5); }
    });
  };
  /* Auto pequeño de ciudad, alto y corto. */
  C.mini = function (o) {
    o = o || {};
    return auto('mini', o, {
      color: '#8DB84A', semilla: 147, ruedas: [-30, 30], r: 12,
      cuerpo: [[-50, 16], [-50, -4], [-44, -14], [-30, -20], [-14, -44], [34, -46], [44, -40], [50, -10], [50, 16]],
      ventanas: [[[-12, -40], [14, -41], [14, -20], [-27, -19]], [[19, -41], [33, -42], [40, -22], [19, -21]]],
      puertas: [16], altoPuerta: -18, faro: [-49, -9], cola: [46, -16]
    });
  };
  /* Sedán familiar de cuatro puertas. */
  C.sedan = function (o) {
    o = o || {};
    return auto('sedan', o, {
      color: '#E05A3A', semilla: 149, ruedas: [-40, 40],
      cuerpo: [[-65, 16], [-65, -2], [-56, -10], [-32, -14], [-14, -33], [26, -34], [42, -16], [63, -12], [65, 16]],
      ventanas: [[[-11, -30], [4, -31], [4, -17], [-26, -16]], [[9, -31], [24, -31], [35, -17], [9, -17]]],
      puertas: [-14, 6, 34], faro: [-64, -5], cola: [61, -8]
    });
  };
  /* Camioneta compacta, techo alto y recto. */
  C.camioneta = function (o) {
    o = o || {};
    return auto('camioneta', o, {
      color: '#3F7CC2', semilla: 151, ruedas: [-36, 36],
      cuerpo: [[-60, 16], [-60, -4], [-54, -14], [-38, -18], [-26, -42], [50, -44], [58, -40], [60, 16]],
      ventanas: [[[-23, -38], [-2, -39], [-2, -20], [-34, -19]], [[3, -39], [26, -39], [26, -20], [3, -20]], [[31, -39], [52, -40], [54, -22], [31, -21]]],
      puertas: [0, 29], altoPuerta: -18, faro: [-59, -10], cola: [56, -14],
      extra: function (g) { g.fillStyle = 'rgba(30,20,38,.28)'; g.fillRect(-56, 0, 114, 3); }
    });
  };
  /* Compacto de cinco puertas (hatchback). */
  C.compacto = function (o) {
    o = o || {};
    return auto('compacto', o, {
      color: '#C9CDD8', semilla: 153, ruedas: [-36, 36],
      cuerpo: [[-59, 16], [-59, -2], [-52, -10], [-34, -16], [-12, -38], [34, -40], [50, -26], [57, -14], [59, 16]],
      ventanas: [[[-9, -34], [9, -36], [9, -19], [-28, -18]], [[14, -36], [32, -36], [45, -22], [14, -20]]],
      puertas: [-12, 11], altoPuerta: -18, faro: [-58, -6], cola: [54, -12]
    });
  };
  /* Deportivo bajo con alerón. */
  C.deportivo = function (o) {
    o = o || {};
    return auto('deportivo', o, {
      color: '#F08A3C', semilla: 155, ruedas: [-40, 40],
      cuerpo: [[-65, 16], [-66, 4], [-54, -4], [-22, -10], [-8, -24], [18, -25], [32, -12], [54, -10], [56, -22], [68, -24], [67, -17], [62, -8], [66, 16]],
      ventanas: [[[-5, -21], [16, -22], [26, -12], [-16, -10]]],
      puertas: [-14, 26], altoPuerta: -9, faro: [-64, -1], cola: [62, -4]
    });
  };

  /* ================= C. Estación (Y6) ================= */
  C.panel = function (o) {
    o = o || {};
    return suelta('panel', o, { forma: F.rect(120, 140), color: '#3E8E7E', altura: o.altura || 3, semilla: o.semilla || 6, encima: celdas(112, 132, 4, 4) });
  };
  C.brazo = function (o) {
    o = o || {};
    return suelta('brazo', o, { forma: F.rect(o.largo || 120, 30), color: '#C89B62', altura: 2, carton: true, semilla: 4 });
  };
  C.modulo = function (o) {
    o = o || {};
    return suelta('modulo', o, { forma: F.poligono(8, o.r || 78), color: o.color || '#E07A3F', altura: 4, grosor: 3, semilla: 12 });
  };
  C.ventana = function (o) {
    o = o || {};
    return suelta('ventana', o, { forma: F.circulo(o.r || 26), color: '#FFF3C4', altura: 5, semilla: 13 });
  };
  /* Antena: cuenco mirando al cielo sobre un pie corto y ancho (forma ya revisada). */
  C.antena = function (o) {
    o = o || {};
    var pie = PP.pieza({ forma: [[-24, 11], [24, 11], [10, -11], [-10, -11]], color: '#C2453A', altura: 3, semilla: 8, clave: clave('antena-pie', o) });
    var cuenco = PP.pieza({ forma: F.cuenco(36), color: '#C2453A', altura: 3, semilla: 10, clave: clave('antena-cuenco', o) });
    return grupo([[pie, 0, 25], [cuenco, 0, 0]]);
  };
  C.nave = function (o) {
    o = o || {};
    return suelta('nave', o, { forma: [[-42, -18], [43, 0], [-42, 18], [-24, 0]], color: '#F2C14E', altura: 3, semilla: 14 });
  };
  C.estrella = function (o) {
    o = o || {};
    return suelta('estrella', o, { forma: F.estrella(o.r || 7), color: '#E9B44C', altura: 1, grosor: 1, recto: true });
  };
  C.planeta = function (o) {
    o = o || {};
    return suelta('planeta', o, { forma: F.circulo(o.r || 230), color: o.color || '#7FB069', altura: 1, grosor: 3, semilla: 11 });
  };

  /* ================= F. Naturaleza =================
     Árboles, flores, hojas, rocas y cielo. Todo con la receta de papel; las texturas (vetas,
     nervios, nieve, manchas) van dentro de la pieza con `encima`. Sin caras ni personajes. */

  /* Surco o nervio en relieve: sombra a un lado y luz al otro (luz arriba a la izquierda). */
  function surco(g, pts, ancho, color) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = ancho || 1.4;
    [[-0.6, -0.6, color || 'rgba(0,0,0,.28)'], [0.8, 0.8, 'rgba(255,255,255,.32)']].forEach(function (c) {
      g.strokeStyle = c[2]; g.beginPath();
      pts.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0] + c[0], q[1] + c[1]); });
      g.stroke();
    });
    g.restore();
  }
  /* Hoja alargada (lente) de largo L y medio ancho w, girada ang; caida baja la punta; dientes = borde aserrado. */
  function lente(L, w, ang, caida, dientes) {
    var n = 12, c = Math.cos(ang), s = Math.sin(ang), arriba = [], abajo = [], eje = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, hw = w * Math.pow(Math.sin(Math.PI * t), 0.8) * (dientes && i % 2 ? 0.72 : 1), x = t * L, d = (caida || 0) * t * t;
      arriba.push([x * c + hw * s, x * s - hw * c + d]);
      abajo.push([x * c - hw * s, x * s + hw * c + d]);
      eje.push([x * c, x * s + d]);
    }
    return { forma: arriba.concat(abajo.reverse()), eje: eje };
  }
  /* Pétalos redondeados con valles marcados: n pétalos de radio R (hondo = qué tan profundos los valles). */
  function petalos(n, R, hondo) {
    var p = [];
    for (var k = 0; k < 96; k++) {
      var a = k * 2 * Math.PI / 96, r = R * (1 - hondo + hondo * Math.abs(Math.cos(n / 2 * a)));
      p.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return p;
  }
  function motas(g, rnd, n, x0, y0, x1, y1, color, r) {
    g.save(); g.fillStyle = color;
    for (var i = 0; i < n; i++) { g.beginPath(); g.arc(x0 + (rnd() + 0.5) * (x1 - x0), y0 + (rnd() + 0.5) * (y1 - y0), r * (0.6 + (rnd() + 0.5) * 0.9), 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  /* --- Árboles --- */
  /* Pino: tres pisos de cartulina doblada (la mitad izquierda clara, la derecha oscura) sobre un tronco corto. */
  C.pino = function (o) {
    o = o || {};
    var tono = o.color || '#3F7F5A';
    function piso(w, h, f, k) {
      return PP.pieza({
        forma: [[0, -h / 2], [w / 2, h / 2], [0, h / 2 - 7], [-w / 2, h / 2]], color: PP.oscurecer(tono, f), altura: 2, semilla: 301 + k, clave: clave('pino-piso' + k, o),
        encima: function (g) {
          g.fillStyle = 'rgba(255,255,255,.16)'; poli(g, [[0, -h / 2], [0, h / 2 - 7], [-w / 2, h / 2]]); g.fill();
          g.fillStyle = 'rgba(0,0,0,.14)'; poli(g, [[0, -h / 2], [w / 2, h / 2], [0, h / 2 - 7]]); g.fill();
          surco(g, [[0, -h / 2 + 4], [0, h / 2 - 9]], 1.2);
        }
      });
    }
    var tronco = PP.pieza({ forma: F.rect(13, 22), color: '#8A5A32', altura: 2, semilla: 305, clave: clave('pino-tronco', o) });
    return grupo([[tronco, 0, 40], [piso(62, 36, 0.88, 1), 0, 10], [piso(50, 32, 1, 2), 0, -8], [piso(36, 28, 1.12, 3), 0, -25]]);
  };

  /* Palma: tronco inclinado con anillos y siete hojas largas que caen, más dos cocos. */
  C.palma = function (o) {
    o = o || {};
    var alto = 78, inclina = 9;
    function cx(t) { return inclina * t * t; }
    var izq = [], der = [];
    for (var i = 0; i <= 8; i++) { var t = i / 8, y = 39 - t * alto, w = 9.5 - t * 3; izq.push([cx(t) - w, y]); der.push([cx(t) + w, y]); }
    var cima = cx(1);
    var tronco = PP.pieza({
      forma: izq.concat(der.reverse()), recto: true, color: '#A8743F', altura: 2, grosor: 3, semilla: 311, clave: clave('palma-tronco', o),
      encima: function (g) {
        for (var y = 33; y > -36; y -= 8) {
          var tt = (39 - y) / alto, xx = cx(tt), ww = 10.5 - tt * 3.1;
          surco(g, [[xx - ww, y + 1.5], [xx, y + 3.5], [xx + ww, y + 1.5]], 1.3);
        }
      }
    });
    var coco = PP.pieza({ forma: F.circulo(5.5), color: '#7A4B2A', altura: 2, semilla: 313, clave: clave('palma-coco', o) });
    var partes = [[tronco, 0, 0], [coco, cima - 5, -36], [coco, cima + 5, -35]];
    var ANG = [-176, -150, -122, -90, -58, -30, -4], LAR = [40, 44, 42, 34, 42, 44, 40], CAI = [16, 16, 10, 0, 10, 16, 16];
    [0, 6, 1, 5, 2, 4, 3].forEach(function (i) {
      var f = lente(LAR[i], 8.5, ANG[i] * Math.PI / 180, CAI[i], true);
      var fronda = PP.pieza({
        forma: f.forma, recto: true, color: i % 2 ? '#4E9A48' : '#5DAA55', altura: 2, grosor: 2, semilla: 320 + i, clave: clave('palma-fronda' + i, o),
        encima: function (g) { surco(g, f.eje, 1.3); }
      });
      partes.push([fronda, cima, -40]);
    });
    return grupo(partes);
  };

  /* Ceiba: copa muy ancha de varios círculos sobre un tronco con raíces en aletas. */
  C.ceiba = function (o) {
    o = o || {};
    var tronco = PP.pieza({
      forma: [[-9, -22], [9, -22], [11, 0], [24, 26], [-24, 26], [-11, 0]], color: '#8B6B4B', altura: 2, grosor: 3, semilla: 331, clave: clave('ceiba-tronco', o),
      encima: function (g) {
        surco(g, [[-3, -22], [-4, 4], [-7, 26]], 1.4); surco(g, [[4, -22], [5, 4], [9, 26]], 1.4);
        surco(g, [[-11, 2], [-14, 14], [-17, 26]], 1.2); surco(g, [[11, 2], [14, 14], [17, 26]], 1.2);
      }
    });
    var copa = PP.pieza({
      forma: union([[-38, 6, 18], [-20, -10, 22], [8, -14, 25], [36, 2, 20], [0, 8, 22], [20, 10, 19], [-18, 12, 18]]), recto: true,
      color: o.color || '#4E8F4B', altura: 3, semilla: 333, clave: clave('ceiba-copa', o),
      encima: function (g) {
        var rnd = azar(337);
        g.save(); sombraChica(g);
        for (var k = 0; k < 18; k++) {
          g.fillStyle = k % 3 ? '#5FA458' : '#3F7A41';
          g.beginPath(); g.arc(rnd() * 100, rnd() * 50 - 4, 4 + (rnd() + 0.5) * 5, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
    });
    return grupo([[tronco, 0, 38], [copa, 0, -4]]);
  };

  /* --- Flores: cabeza grande, tallo corto y dos hojas anchas --- */
  function conTallo(nombre, o, R) {
    var tallo = PP.pieza({ forma: F.rect(5, 24), color: '#4F8A4A', altura: 1, grosor: 2, semilla: 361, clave: clave(nombre + '-tallo', o) });
    var hojas = [-146, -34].map(function (a, i) {
      var f = lente(32, 8, a * Math.PI / 180, 0, false);
      return PP.pieza({ forma: f.forma, recto: true, color: '#5E9E55', altura: 1, grosor: 2, semilla: 363 + i, clave: clave(nombre + '-hoja' + i, o), encima: function (g) { surco(g, f.eje, 1.2); } });
    });
    return [[tallo, 0, R + 8], [hojas[0], 0, R + 14], [hojas[1], 0, R + 14]];
  }
  /* valor: 'margarita' (blanca), 'amapola' (roja, vista desde arriba) o 'tulipan'. */
  C.flor = function (o) {
    o = o || {};
    var v = o.valor || 'margarita', cab;
    if (v === 'amapola') {
      var grande = PP.pieza({
        forma: union([[-11, -11, 17], [11, -11, 17], [-11, 11, 17], [11, 11, 17]]), recto: true, color: '#D9503F', altura: 2, semilla: 381, clave: clave('amapola-grande', o),
        encima: function (g) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { surco(g, [[d[0] * 5, d[1] * 5], [d[0] * 20, d[1] * 20]], 1.1); }); }
      });
      var chica = PP.pieza({
        forma: union([[-7, 0, 12], [7, 0, 12], [0, -7, 12], [0, 7, 12]]), recto: true, color: '#E8705A', altura: 2, semilla: 383, clave: clave('amapola-chica', o),
        encima: function (g) {
          g.save(); sombraChica(g); g.fillStyle = '#3B2F25'; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#F2C14E';
          for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; g.beginPath(); g.arc(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 1.5, 0, Math.PI * 2); g.fill(); }
          g.restore();
        }
      });
      return grupo([[grande, 0, 0], [chica, 0, 0]]);
    }
    if (v === 'tulipan') {
      cab = PP.pieza({
        forma: [[-19, -12], [-10, -4], [0, -24], [10, -4], [19, -12], [18, 8], [10, 20], [0, 24], [-10, 20], [-18, 8]], color: '#DC4C64', altura: 2, semilla: 385, clave: clave('tulipan-cabeza', o),
        encima: function (g) {
          g.fillStyle = 'rgba(255,255,255,.18)'; poli(g, [[-10, -4], [0, -24], [10, -4], [7, 18], [-7, 18]]); g.fill();
          surco(g, [[-10, -4], [-8, 8], [-6, 20]], 1.3); surco(g, [[10, -4], [8, 8], [6, 20]], 1.3);
        }
      });
      return grupo(conTallo('tulipan', o, 20).concat([[cab, 0, 0]]));
    }
    cab = PP.pieza({
      forma: petalos(10, 27, 0.36), recto: true, color: '#FBF7EE', altura: 2, semilla: 371, clave: clave('margarita-cabeza', o),
      encima: function (g) {
        for (var k = 0; k < 10; k++) { var a = k * Math.PI / 5; surco(g, [[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 24, Math.sin(a) * 24]], 1); }
        g.save(); sombraChica(g); g.fillStyle = '#F2B531'; g.beginPath(); g.arc(0, 0, 9.5, 0, Math.PI * 2); g.fill(); g.restore();
        g.strokeStyle = 'rgba(150,90,0,.4)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(150,90,0,.35)';
        [[-3, -2], [2, -3], [3, 3], [-2, 3], [0, 0]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 1.1, 0, Math.PI * 2); g.fill(); });
      }
    });
    return grupo(conTallo('margarita', o, 27).concat([[cab, 0, 0]]));
  };

  /* --- Hojas sueltas, con nervios --- */
  /* Contorno de hoja con rabito: ancho(t) para t de 0 (punta) a 1 (base). */
  function perfilHoja(ancho, ang) {
    var m = 40, der = [], izq = [];
    for (var i = 0; i <= m; i++) { var t = i / m, y = -32 + t * 58, hw = ancho(t); der.push([hw, y]); izq.push([-hw, y]); }
    var p = der.concat([[2, 26], [2, 34], [-2, 34], [-2, 26]], izq.reverse());
    return girar(p, ang);
  }
  /* valor: 'simple' (verde), 'roble' (lobulada, naranja) o 'arce' (puntas, roja). */
  C.hoja = function (o) {
    o = o || {};
    var v = o.valor || 'simple', ang = 0.4;
    function nervios(g, lados) {
      g.save(); g.rotate(ang);
      surco(g, [[0, 36], [0, -26]], 1.8);
      lados.forEach(function (q) { surco(g, [[0, q[0]], [q[1], q[0] - 8]], 1.2); surco(g, [[0, q[0]], [-q[1], q[0] - 8]], 1.2); });
      g.restore();
    }
    if (v === 'arce') {
      var pts = [];
      for (var k = 0; k < 96; k++) {
        var f = k * 2 * Math.PI / 96, r = 30 * (0.4 + 0.6 * Math.pow(Math.abs(Math.cos(2.5 * (f + Math.PI / 2))), 1.6)) * (1 + 0.05 * Math.cos(17 * f));
        pts.push([r * Math.cos(f), -4 + r * Math.sin(f)]);
      }
      return suelta('hoja', o, {
        forma: [girar(pts, 0.1), girar([[-2.2, 12], [2.2, 12], [2.2, 32], [-2.2, 32]], 0.1)], recto: true, color: '#C2453A', altura: 2, semilla: 391,
        encima: function (g) {
          g.save(); g.rotate(0.1);
          for (var j = 0; j < 5; j++) { var a = -Math.PI / 2 + j * 2 * Math.PI / 5; surco(g, [[0, -4], [Math.cos(a) * 24, -4 + Math.sin(a) * 24]], 1.3); }
          surco(g, [[0, -4], [0, 36]], 1.6);
          g.restore();
        }
      });
    }
    if (v === 'roble') {
      return suelta('hoja', o, {
        forma: perfilHoja(function (t) { return 17 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8) * (0.62 + 0.38 * Math.abs(Math.cos(Math.PI * 4 * t + 0.4))); }, ang),
        recto: true, color: '#C9772E', altura: 2, semilla: 393, encima: function (g) { nervios(g, [[16, 10], [5, 10], [-6, 8], [-17, 6]]); }
      });
    }
    return suelta('hoja', o, {
      forma: perfilHoja(function (t) { return 20 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9); }, ang),
      recto: true, color: '#6DAE57', altura: 2, semilla: 395, encima: function (g) { nervios(g, [[16, 14], [5, 15], [-5, 13], [-15, 9]]); }
    });
  };

  /* --- Rocas: 'grande' (con caras), 'musgo' (con musgo encima) y 'canto' (tres cantos rodados) --- */
  C.roca = function (o) {
    o = o || {};
    var v = o.valor || 'grande';
    if (v === 'canto') {
      var colores = ['#B9AFA0', '#8F9AA5', '#C9BCA4'];
      var cantos = [[24, 17, 0], [17, 13, 1], [13, 10, 2]].map(function (d, i) {
        return PP.pieza({
          forma: F.poligono(20, 1, 0).map(function (q) { return [q[0] * d[0], q[1] * d[1]]; }), color: colores[i], altura: 2, semilla: 401 + i, clave: clave('canto' + i, o),
          encima: function (g) {
            var rnd = azar(410 + i);
            motas(g, rnd, 12, -d[0], -d[1], d[0], d[1], 'rgba(0,0,0,.18)', 1.1);
            motas(g, rnd, 6, -d[0], -d[1], d[0], d[1], 'rgba(255,255,255,.4)', 1);
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, d[1] * 0.7, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
          }
        });
      });
      return grupo([[cantos[0], -8, 4], [cantos[1], 22, 12], [cantos[2], -2, -16]]);
    }
    if (v === 'musgo') {
      return suelta('roca', o, {
        forma: [[-34, 14], [-30, -8], [-10, -22], [16, -22], [34, -6], [36, 14], [0, 22]], color: '#8D8A84', altura: 2, grosor: 3, semilla: 405,
        encima: function (g) {
          var rnd = azar(406);
          g.fillStyle = 'rgba(0,0,0,.14)'; poli(g, [[16, -22], [34, -6], [36, 14], [0, 22], [0, -2]]); g.fill();
          surco(g, [[0, -2], [-30, -8]], 1.3); surco(g, [[0, -2], [0, 22]], 1.3);
          motas(g, rnd, 14, -36, -22, 36, 22, 'rgba(0,0,0,.16)', 1.1);
          g.save(); sombraChica(g); g.fillStyle = '#6B9A4F';
          g.beginPath(); g.moveTo(-34, -24); g.lineTo(40, -24); g.lineTo(40, -6);
          for (var x = 40; x >= -34; x -= 9) g.lineTo(x, -8 + Math.sin(x * 0.4) * 3 + (x % 18 ? 4 : -1));
          g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(-16, -16, 5, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      });
    }
    return suelta('roca', o, {
      forma: [[-40, 16], [-34, -6], [-18, -24], [6, -28], [28, -16], [42, 6], [38, 20], [0, 26]], color: '#9A9AA4', altura: 3, grosor: 3, semilla: 407,
      encima: function (g) {
        var rnd = azar(408);
        g.fillStyle = 'rgba(255,255,255,.17)'; poli(g, [[-34, -6], [-18, -24], [6, -28], [0, -4]]); g.fill();
        g.fillStyle = 'rgba(0,0,0,.14)'; poli(g, [[28, -16], [42, 6], [38, 20], [0, 26], [0, -4], [6, -28]]); g.fill();
        [[-40, 16], [-34, -6], [6, -28], [28, -16], [42, 6], [0, 26]].forEach(function (q) { surco(g, [[0, -4], q], 1.3); });
        motas(g, rnd, 16, -40, -28, 42, 26, 'rgba(0,0,0,.18)', 1.1);
        motas(g, rnd, 8, -40, -28, 42, 26, 'rgba(255,255,255,.35)', 1);
      }
    });
  };

  /* --- Montaña con nieve: dos picos, cara derecha en sombra y nieve con borde en zigzag --- */
  C.montana = function (o) {
    o = o || {};
    return suelta('montana', o, {
      forma: [[-78, 38], [-34, -30], [-14, -12], [12, -54], [78, 38]], color: '#7C7F9A', altura: 3, grosor: 3, semilla: 411,
      encima: function (g) {
        g.fillStyle = 'rgba(255,255,255,.1)'; poli(g, [[-90, 50], [-34, -30], [-34, 50]]); g.fill();
        g.fillStyle = 'rgba(255,255,255,.1)'; poli(g, [[-14, 50], [12, -54], [12, 50]]); g.fill();
        g.save(); sombraChica(g); g.fillStyle = '#F7F9FC';
        poli(g, [[-100, -80], [100, -80], [100, -6], [48, -4], [40, -14], [30, -6], [22, -16], [12, -4], [2, -14], [-6, -2], [-12, -10], [-20, -6], [-30, -12], [-40, -4], [-100, -4]]); g.fill();
        g.restore();
        g.fillStyle = 'rgba(40,50,100,.15)'; poli(g, [[-34, -30], [-10, -8], [-34, 50]]); g.fill();
        g.fillStyle = 'rgba(40,50,100,.17)'; poli(g, [[12, -54], [90, 50], [10, 50]]); g.fill();
        surco(g, [[12, -54], [2, -18], [-6, 10], [-12, 40]], 1.4);
        surco(g, [[-34, -30], [-40, -2], [-46, 24]], 1.2);
        surco(g, [[26, -20], [30, 6], [40, 30]], 1.2);
      }
    });
  };

  /* --- Colina: mitad de elipse con franjas, matitas de pasto y florecitas --- */
  C.colina = function (o) {
    o = o || {};
    var pts = [];
    for (var k = 0; k <= 40; k++) { var a = Math.PI + k * Math.PI / 40; pts.push([78 * Math.cos(a), 26 + 56 * Math.sin(a)]); }
    return suelta('colina', o, {
      forma: pts, recto: true, color: o.color || '#76AE5E', altura: 2, grosor: 3, semilla: 421,
      encima: function (g) {
        var rnd = azar(423);
        g.save(); g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 6;
        [[22, -16], [24, -2]].forEach(function (c, i) { g.beginPath(); g.moveTo(-70 + i * 6, c[0] + 8); g.quadraticCurveTo(0, c[1] - 44 + i * 18, 70 - i * 6, c[0] + 8); g.stroke(); });
        g.strokeStyle = 'rgba(40,90,40,.35)'; g.lineWidth = 1.4;
        for (var i = 0; i < 9; i++) {
          var x = -50 + (rnd() + 0.5) * 100, y = -2 + (rnd() + 0.5) * 22;
          g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 1.5, y - 6); g.moveTo(x, y); g.lineTo(x, y - 7); g.moveTo(x + 3, y); g.lineTo(x + 1.5, y - 6); g.stroke();
        }
        sombraChica(g);
        [['#FBF7EE', -34, 10], ['#F2C14E', 20, 14], ['#FBF7EE', 42, 4], ['#F2C14E', -8, -6], ['#FBF7EE', 6, 18]].forEach(function (f) { g.fillStyle = f[0]; g.beginPath(); g.arc(f[1], f[2], 2.6, 0, Math.PI * 2); g.fill(); });
        g.restore();
      }
    });
  };

  /* --- Cielo --- */
  /* Sol sin cara: rayos de cartulina y disco con anillos. */
  C.sol = function (o) {
    o = o || {};
    var rayos = PP.pieza({ forma: F.estrella(46, 12), color: '#F2A93B', altura: 2, grosor: 2, semilla: 431, clave: clave('sol-rayos', o) });
    var disco = PP.pieza({
      forma: F.circulo(25), color: '#F8CF4A', altura: 3, semilla: 433, clave: clave('sol-disco', o),
      encima: function (g) {
        g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(190,110,10,.28)'; g.beginPath(); g.arc(1, 1, 19.5, 0, Math.PI * 2); g.stroke();
      }
    });
    return grupo([[rayos, 0, 0], [disco, 0, 0]]);
  };

  /* Luna: 'llena' (con cráteres sin orden) o 'creciente'. */
  C.luna = function (o) {
    o = o || {};
    var v = o.valor || 'llena', col = '#F1EBCB';
    if (v === 'creciente') {
      var R = 34, r = 28, dx = 15, xi = (R * R - r * r + dx * dx) / (2 * dx), yi = Math.sqrt(R * R - xi * xi), pts = [], k;
      var a0 = Math.atan2(-yi, xi), a1 = Math.atan2(yi, xi) - 2 * Math.PI;
      for (k = 0; k <= 40; k++) { var a = a0 + (a1 - a0) * k / 40; pts.push([R * Math.cos(a), R * Math.sin(a)]); }
      var b1 = Math.atan2(yi, xi - dx), b0 = Math.atan2(-yi, xi - dx) + 2 * Math.PI;
      for (k = 0; k <= 40; k++) { var b = b1 + (b0 - b1) * k / 40; pts.push([dx + r * Math.cos(b), r * Math.sin(b)]); }
      return suelta('luna', o, {
        forma: pts.map(function (q) { return [q[0] - 8, q[1]]; }), recto: true, color: col, altura: 3, semilla: 435,
        encima: function (g) {
          g.save(); g.translate(-8, 0);
          [[-24, -6, 3.5], [-20, 10, 5], [-8, -20, 3]].forEach(function (c) {
            g.fillStyle = 'rgba(120,100,60,.2)'; g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c[0], c[1], c[2], 0.1, Math.PI * 0.6); g.stroke();
          });
          g.restore();
        }
      });
    }
    return suelta('luna', o, {
      forma: F.circulo(30), color: col, altura: 3, semilla: 437,
      encima: function (g) {
        [[-12, -10, 8], [8, -15, 4], [14, 6, 7], [-6, 13, 5], [-17, 8, 3]].forEach(function (c) {
          g.fillStyle = 'rgba(120,100,60,.22)'; g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c[0], c[1], c[2], Math.PI * 0.9, Math.PI * 1.6); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(c[0], c[1], c[2], -0.1, Math.PI * 0.55); g.stroke();
        });
      }
    });
  };

  /* Nube de lluvia: nube gris con seis gotas rechonchas debajo. */
  C.nubeLluvia = function (o) {
    o = o || {};
    var nube = PP.pieza({
      forma: union([[-30, 0, 17], [-10, -12, 22], [14, -8, 20], [32, 3, 15], [0, 6, 19]]), recto: true, color: '#9BA8BA', altura: 4, semilla: 441, clave: clave('lluvia-nube', o),
      encima: function (g) {
        g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(-60, 8, 120, 40);
        g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(-12, -16, 14, 0, Math.PI * 2); g.fill();
      }
    });
    var gota = [[0, -10]];
    for (var k = 0; k <= 24; k++) { var a = (-50 + k * 280 / 24) * Math.PI / 180; gota.push([6.5 * Math.cos(a), 3 + 6.5 * Math.sin(a)]); }
    var gt = PP.pieza({ forma: gota, recto: true, color: '#4FA3D1', altura: 1, grosor: 1, semilla: 443, clave: clave('lluvia-gota', o), encima: function (g) { g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(-2, 3, 1.8, 0, Math.PI * 2); g.fill(); } });
    return grupo([[gt, -26, 40], [gt, -4, 52], [gt, 18, 40], [gt, 36, 54], [gt, -16, 68], [gt, 10, 70], [nube, 0, 0]]);
  };

  /* Arcoíris en cinco bandas de papel (la de afuera encima de las de adentro) con una nube en cada pie. */
  C.arcoiris = function (o) {
    o = o || {};
    var COL = ['#D9503F', '#EE8B3A', '#F2C14E', '#6DAE57', '#4A8FD0'], partes = [], k;
    function banda(i) {
      var R = 86 - 11 * i, r = R - 13, p = [];
      for (var s = 0; s <= 36; s++) { var a = Math.PI + s * Math.PI / 36; p.push([R * Math.cos(a), R * Math.sin(a)]); }
      for (var t = 36; t >= 0; t--) { var b = Math.PI + t * Math.PI / 36; p.push([r * Math.cos(b), r * Math.sin(b)]); }
      return PP.pieza({ forma: p, recto: true, color: COL[i], altura: 1, grosor: 2, semilla: 451 + i, clave: clave('arcoiris-banda' + i, o) });
    }
    for (k = COL.length - 1; k >= 0; k--) partes.push([banda(k), 0, 0]);
    var nubita = PP.pieza({ forma: union([[-14, 2, 10], [0, -6, 13], [14, 2, 10]]), recto: true, color: '#FBF7EE', altura: 3, semilla: 459, clave: clave('arcoiris-nube', o) });
    partes.push([nubita, -58, -2], [nubita, 58, -2]);
    return grupo(partes);
  };

  /* --- Agua --- */
  function charquito(rx, ry, fase) {
    var p = [];
    for (var k = 0; k < 56; k++) { var a = k * 2 * Math.PI / 56, r = 1 + 0.07 * Math.cos(3 * a + fase) + 0.05 * Math.cos(5 * a + 2 * fase); p.push([rx * r * Math.cos(a), ry * r * Math.sin(a)]); }
    return p;
  }
  function ondasAgua(g, cx, cy, rx) {
    g.save(); g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,255,255,.5)'; g.translate(cx, cy); g.scale(1, 0.5);
    g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(0, 0, rx * 1.8, Math.PI * 0.1, Math.PI * 1.1); g.stroke();
    g.restore();
  }
  /* Estanque: orilla de arena, agua con ondas, dos hojas de loto y una flor blanca. */
  C.estanque = function (o) {
    o = o || {};
    var orilla = PP.pieza({
      forma: charquito(74, 46, 0.5), recto: true, color: '#C9AE7C', altura: 1, grosor: 2, semilla: 461, clave: clave('estanque-orilla', o),
      encima: function (g) { motas(g, azar(462), 40, -74, -46, 74, 46, 'rgba(90,60,30,.25)', 1.2); }
    });
    var agua = PP.pieza({
      forma: charquito(62, 36, 0.5), recto: true, color: '#5DA9C9', altura: 1, grosor: 1, semilla: 463, clave: clave('estanque-agua', o),
      encima: function (g) {
        g.fillStyle = 'rgba(255,255,255,.12)'; poli(g, [[-80, -50], [10, -50], [-80, 10]]); g.fill();
        ondasAgua(g, -14, -6, 18); ondasAgua(g, 26, 16, 9);
      }
    });
    function hojaLoto(r, ang, k) {
      var p = [[0, 0]];
      for (var s = 0; s <= 30; s++) { var a = 0.32 + s * (2 * Math.PI - 0.64) / 30; p.push([r * Math.cos(a), r * Math.sin(a)]); }
      return PP.pieza({
        forma: girar(p, ang), recto: true, color: '#5E9E55', altura: 1, grosor: 1, semilla: 465 + k, clave: clave('estanque-loto' + k, o),
        encima: function (g) { g.save(); g.rotate(ang); [0.9, 2.2, 3.5, 4.8].forEach(function (a) { surco(g, [[0, 0], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9]], 1); }); g.restore(); }
      });
    }
    var flor = PP.pieza({
      forma: petalos(8, 9, 0.4), recto: true, color: '#FBF7EE', altura: 2, grosor: 1, semilla: 469, clave: clave('estanque-flor', o),
      encima: function (g) { g.fillStyle = '#F2C14E'; g.beginPath(); g.arc(0, 0, 2.8, 0, Math.PI * 2); g.fill(); }
    });
    return grupo([[orilla, 0, 0], [agua, 0, 0], [hojaLoto(13, 0.6, 1), 26, 5], [hojaLoto(9, 3.4, 2), -32, 12], [flor, 28, 3]]);
  };
  /* Charco: barro alrededor, agua clara con ondas y dos piedritas. */
  C.charco = function (o) {
    o = o || {};
    var barro = PP.pieza({
      forma: charquito(52, 28, 1.3), recto: true, color: '#9B7B55', altura: 1, grosor: 2, semilla: 471, clave: clave('charco-barro', o),
      encima: function (g) { motas(g, azar(472), 24, -52, -28, 52, 28, 'rgba(60,35,20,.25)', 1.2); }
    });
    var agua = PP.pieza({
      forma: charquito(42, 20, 1.3), recto: true, color: '#78B7D4', altura: 1, grosor: 1, semilla: 473, clave: clave('charco-agua', o),
      encima: function (g) {
        g.fillStyle = 'rgba(255,255,255,.14)'; poli(g, [[-60, -34], [4, -34], [-60, 6]]); g.fill();
        ondasAgua(g, 4, -1, 11);
      }
    });
    var piedra = PP.pieza({
      forma: F.poligono(9, 1, 0).map(function (q) { return [q[0] * 7, q[1] * 5]; }), color: '#9A9AA4', altura: 2, semilla: 475, clave: clave('charco-piedra', o),
      encima: function (g) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 3.5, Math.PI * 1.05, Math.PI * 1.6); g.stroke(); }
    });
    return grupo([[barro, 0, 0], [agua, 0, 0], [piedra, -46, 12], [piedra, 44, -12]]);
  };

  /* Índice por categoría: la hoja del catálogo y quien busque piezas lo usan. */
  C.categorias = {
    mateNumeros: ['tarjeta', 'numero:42', 'numero:3.5', 'simbolo:mas', 'simbolo:menos', 'simbolo:por', 'simbolo:entre', 'simbolo:igual', 'simbolo:menor', 'simbolo:mayor', 'simbolo:%', 'digitos'],
    mateInstrumentos: ['calculadora', 'regla', 'transportador', 'escuadra', 'reloj', 'balanza', 'pizarra', 'marcador', 'recta'],
    mateConteo: ['cuenta', 'varilla', 'marco10', 'ficha', 'dado:5', 'moneda:100', 'base10:unidad', 'base10:decena', 'base10:centena', 'gema'],
    mateFiguras: ['figura:circulo', 'figura:cuadrado', 'figura:rectangulo', 'figura:triangulo', 'figura:pentagono', 'figura:hexagono', 'figura:rombo', 'figura:ovalo', 'figura:estrella'],
    mateSolidos: ['solido:cubo', 'solido:prismaRect', 'solido:prismaTri', 'solido:piramide', 'solido:tetraedro', 'solido:cilindro', 'solido:cono', 'solido:esfera', 'solidosOcultas'],
    mateDesarrollos: ['desarrollo:cubo', 'desarrollo:prismaRect', 'desarrollo:prismaTri', 'desarrollo:piramide', 'desarrollo:tetraedro', 'desarrollo:cilindro', 'desarrollo:cono', 'desarrollo:esfera'],
    mateDatos: ['fraccion:1/2', 'fraccion:3/4', 'fraccion:2/3', 'fraccion:5/8', 'grafica'],
    construccion: ['ladrillo', 'muro', 'bloque', 'viga', 'columna', 'columnaPiedra', 'arco', 'rampa', 'escalera', 'techo', 'puerta', 'ventanaCasa', 'engranaje', 'tuerca', 'cono', 'andamio', 'grua', 'portal'],
    /* Variantes «pieza:opción» (muro de cada material, techo forma:material). */
    materiales: ['muro:ladrillo', 'muro:ladrilloClaro', 'muro:adobe', 'muro:piedra', 'muro:sillar', 'muro:madera', 'muro:troncos', 'muro:guadua', 'muro:bahareque', 'muro:concreto', 'muro:corrugado', 'muro:vidrio'],
    techos: ['techo:dosAguas:tejas', 'techo:dosAguas:paja', 'techo:dosAguasLado:pizarra', 'techo:dosAguasLado:tejaVerde', 'techo:unaAgua:zinc', 'techo:unaAgua:tablillas',
      'techo:plano:concreto', 'techo:plano:madera', 'techo:conico:pizarra', 'techo:conico:tejas', 'techo:cupula:tejaVerde', 'techo:cupula:zinc'],
    aberturas: ['ventanaArco', 'ventanaRedonda', 'ventanaPostigos', 'puertaDoble', 'porton', 'reja', 'vitral'],
    detalles: ['chimenea', 'balcon', 'toldo', 'escaleraExterior', 'torre', 'almenas', 'puente', 'farol'],
    suelos: ['suelo:baldosa', 'suelo:adoquin', 'suelo:tablones', 'suelo:grava', 'suelo:caminoPiedras', 'suelo:asfalto'],
    obra: ['pilaLadrillos', 'tablonesApilados', 'saco', 'balde', 'carretilla'],
    vehiculos: ['furgoneta', 'cupe', 'sedanLargo', 'mini', 'sedan', 'camioneta', 'compacto', 'deportivo'],
    aldea: ['casa', 'arbol', 'arbusto', 'nube', 'tabla', 'carrito', 'cerca', 'hojaPasto', 'hojaRio'],
    estacion: ['panel', 'brazo', 'modulo', 'ventana', 'antena', 'nave', 'estrella', 'planeta'],
    naturaleza: ['pino', 'palma', 'ceiba', 'flor:margarita', 'flor:amapola', 'flor:tulipan', 'hoja:simple', 'hoja:roble', 'hoja:arce', 'roca:grande', 'roca:musgo', 'roca:canto',
      'montana', 'colina', 'sol', 'luna:creciente', 'luna:llena', 'nubeLluvia', 'arcoiris', 'estanque', 'charco']
  };

  /* ================= Nombres en inglés =================
     C.ingles: pieza → nombre en inglés (para mostrarlo y para el juego en inglés).
     C.inglesValores: valores de opciones (materiales, formas, figuras, sólidos, signos) en inglés.
     C.en: las mismas piezas con nombre de función en inglés y opciones en inglés:
       C.en.shape({ value: 'triangle' })  ≡  C.figura({ valor: 'triangulo' })
       C.en.wall({ material: 'logs' })    ≡  C.muro({ material: 'troncos' }) */
  C.ingles = {
    tarjeta: 'number card', recta: 'number line', marcador: 'pointer', cuenta: 'bead', varilla: 'rod', marco10: 'ten frame', gema: 'gem',
    numero: 'number', simbolo: 'symbol', digitos: 'digits 0-9', calculadora: 'calculator', regla: 'ruler', transportador: 'protractor',
    escuadra: 'set square', reloj: 'clock', balanza: 'balance scale', pizarra: 'chalkboard', ficha: 'counters', dado: 'dice', moneda: 'coin',
    base10: 'base-ten block', figura: 'shape', fraccion: 'fraction', grafica: 'bar chart', solido: 'solid', desarrollo: 'net', solidosOcultas: 'hidden edges',
    casa: 'house', arbol: 'tree', arbusto: 'bush', nube: 'cloud', tabla: 'plank', carrito: 'car', cerca: 'fence', hojaPasto: 'grass sheet', hojaRio: 'river',
    ladrillo: 'brick', muro: 'wall', bloque: 'block', viga: 'beam', columna: 'column', columnaPiedra: 'stone column', arco: 'arch', rampa: 'ramp',
    escalera: 'stairs', techo: 'roof', puerta: 'door', ventanaCasa: 'window', engranaje: 'gear', tuerca: 'nut', cono: 'traffic cone', andamio: 'scaffold',
    grua: 'crane', portal: 'castle gate', suelo: 'floor',
    ventanaArco: 'arched window', ventanaRedonda: 'round window', ventanaPostigos: 'shuttered window', puertaDoble: 'double door', porton: 'garage door',
    reja: 'railing', vitral: 'stained glass', chimenea: 'chimney', balcon: 'balcony', toldo: 'awning', escaleraExterior: 'outdoor stairs', torre: 'tower',
    almenas: 'battlements', puente: 'bridge', farol: 'wall lantern', pilaLadrillos: 'brick pile', tablonesApilados: 'plank stack', saco: 'cement bag',
    balde: 'bucket', carretilla: 'wheelbarrow', furgoneta: 'van', cupe: 'coupe', sedanLargo: 'limousine', mini: 'city car', sedan: 'sedan',
    camioneta: 'SUV', compacto: 'hatchback', deportivo: 'sports car', panel: 'solar panel', brazo: 'truss arm', modulo: 'module', ventana: 'porthole',
    antena: 'dish antenna', nave: 'spaceship', estrella: 'star', planeta: 'planet',
    pino: 'pine tree', palma: 'palm tree', ceiba: 'ceiba tree', flor: 'flower', hoja: 'leaf', roca: 'rock', montana: 'snowy mountain', colina: 'hill',
    sol: 'sun', luna: 'moon', nubeLluvia: 'rain cloud', arcoiris: 'rainbow', estanque: 'pond', charco: 'puddle'
  };
  C.inglesValores = {
    /* materiales */
    ladrillo: 'brick', ladrilloClaro: 'light brick', adobe: 'adobe', piedra: 'stone', sillar: 'ashlar', madera: 'wood', troncos: 'logs', guadua: 'bamboo',
    bahareque: 'wattle and daub', concreto: 'concrete', corrugado: 'corrugated metal', vidrio: 'glass', tejas: 'clay tiles', pizarra: 'slate', paja: 'thatch',
    zinc: 'tin', tablillas: 'shingles', tejaVerde: 'green tiles', baldosa: 'tiles', adoquin: 'cobblestones', tablones: 'floorboards', grava: 'gravel',
    caminoPiedras: 'stepping stones', asfalto: 'asphalt',
    /* formas de techo */
    dosAguas: 'gable', dosAguasLado: 'gable side', unaAgua: 'lean-to', plano: 'flat', conico: 'conical', cupula: 'dome',
    /* figuras 2D */
    circulo: 'circle', cuadrado: 'square', rectangulo: 'rectangle', triangulo: 'triangle', pentagono: 'pentagon', hexagono: 'hexagon', rombo: 'rhombus',
    ovalo: 'oval', estrella: 'star',
    /* sólidos */
    cubo: 'cube', prismaRect: 'rectangular prism', prismaTri: 'triangular prism', piramide: 'square pyramid', tetraedro: 'tetrahedron', cilindro: 'cylinder',
    cono: 'cone', esfera: 'sphere',
    /* signos, base 10, cuentas y fichas */
    mas: 'plus', menos: 'minus', por: 'times', entre: 'divided by', igual: 'equals', menor: 'less than', mayor: 'greater than',
    unidad: 'one', decena: 'ten', centena: 'hundred', u: 'ones', d: 'tens', c: 'hundreds', roja: 'red', amarilla: 'yellow',
    /* naturaleza */
    margarita: 'daisy', amapola: 'poppy', tulipan: 'tulip', simple: 'plain', roble: 'oak', arce: 'maple', grande: 'big', musgo: 'mossy', canto: 'pebbles',
    creciente: 'crescent', llena: 'full'
  };
  /* Nombre en inglés de una entrada del catálogo: «muro:adobe» → «wall · adobe». */
  C.nombreIngles = function (entrada) {
    var p = String(entrada).split(':');
    return [C.ingles[p[0]] || p[0]].concat(p.slice(1).map(function (v) { return C.inglesValores[v] || v; })).join(' · ');
  };
  (function () {
    var deValor = {};
    Object.keys(C.inglesValores).forEach(function (k) { deValor[C.inglesValores[k]] = k; });
    function camello(s) { return s.replace(/[^a-zA-Z0-9]+(.)?/g, function (m, c) { return c ? c.toUpperCase() : ''; }).replace(/^./, function (c) { return c.toLowerCase(); }); }
    var CLAVES = { value: 'valor', text: 'texto', shape: 'forma', roof: 'techo', hiddenEdges: 'aristasOcultas', start: 'inicio', end: 'fin', step: 'paso',
      length: 'largo', width: 'ancho', height: 'alto', hour: 'hora', minute: 'minuto', screen: 'pantalla', values: 'valores', filled: 'llenos', side: 'lado' };
    function traducir(o) {
      var r = {};
      Object.keys(o || {}).forEach(function (k) {
        var v = o[k], kk = CLAVES[k] || k;
        r[kk] = typeof v === 'string' && deValor[v] ? deValor[v] : v;
      });
      return r;
    }
    C.en = {};
    Object.keys(C.ingles).forEach(function (es) {
      if (typeof C[es] !== 'function') return;
      C.en[camello(C.ingles[es])] = function (o) { return C[es](traducir(o)); };
    });
  })();
})();
