/* ============================================================
   SAMSAN — PAPEL Y CARTÓN EN CANVAS (biblioteca reutilizable)
   Estilo elegido por Rafael el 24 nov 2026. Cada pieza se dibuja UNA vez
   en su propio lienzo (fibra, bisel, canto y tres sombras) y en el juego
   solo se copia con drawImage: en un teléfono real eso aguantó 300 piezas
   a casi 60 FPS (RB01). Nada de filtros SVG ni sombras por cuadro.

   Uso:
     var PP = window.SAMSAN_PAPEL;
     var pieza = PP.pieza({ forma: PP.formas.poligono(8, 60), color: '#E07A3F', altura: 4 });
     PP.dibujar(ctx, pieza, x, y, angulo);
     var fondo = PP.tablero(ancho, alto);  ctx.drawImage(fondo.lienzo, 0, 0, ancho, alto);

   Luz siempre de arriba a la izquierda. Altura 1 (pegado) a 5 (lo más alto).
   Si el navegador no tiene Canvas, pieza() devuelve null y dibujar() no hace nada.

   Núcleo del motor (contrato en docs/motor-papel.md, sección 3.2):
     PP.dibujarElevada(ctx, pieza o grupo, x, y, { angulo, escala, escalaX, escalaY, alfa, elev })
     PP.capas(pieza o grupo) -> { cara, sombra }     PP.medida(pieza o grupo) -> { w, h, cx, cy }
     PP.precalentar([función, ...], { presupuestoMs, alAvance, alTerminar }) -> { cancelar }
     PP.memoria() -> { piezas, bytes, grupos }             PP.ajustes.memoriaMax (96 MB)
   Los grupos iguales comparten sus capas, y un grupo posado de tres partes o más se copia aplanado
   (un drawImage); PP.ajustes.aplanar = false lo apaga.
   Letra: PP.letra (la del catálogo) y PP.letraLista(). Una pieza con texto dibujada antes de que cargue la
   letra (PP.pieza({ ..., letra: true }) o PP.conLetra(p, rehacer)) se repinta sola cuando carga, en su mismo
   lienzo; PP.alLetra(fn) avisa después, para que la escena se redibuje.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL = {};
  var SOMBRA = '42,30,20';
  var LEJOS = 100000;          /* truco: se dibuja la forma lejos y solo cae su sombra en el lienzo */
  var cache = {};
  /* Cuenta de memoria: una entrada por cada cosa guardada (clave -> { k, obj, uso, bytes, tipo, ck }).
     tipo 0: pieza con clave · 1: capas de un grupo · 2: sombra de una pieza sin receta · 3: grupo aplanado. */
  var reg = {}, bytesReg = 0, serie = 0, epoca = 0, nId = 0, nSombra = 0;
  var capasG = {}, planoG = {};      /* capas y aplanados de los grupos, por contenido: grupos iguales los comparten */
  var MEM_MAX = 96 * 1024 * 1024;

  function lienzo(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    var g = c.getContext ? c.getContext('2d') : null;
    return g ? { c: c, g: g } : null;
  }
  /* Ajustes de calidad que lee todo el motor (los cambia assets/papel/calidad.js; contrato en docs/motor-papel.md).
     Tras cambiar dprMax hay que llamar a PP.limpiar(): las piezas ya dibujadas no cambian de resolución solas. */
  PP.ajustes = { dprMax: 3, fibra: true, sombrasVivas: true, particulas: 1, parallax: true, movimiento: true, memoriaMax: MEM_MAX };
  PP.dpr = function () { return Math.min(PP.ajustes.dprMax, window.devicePixelRatio || 1); };

  /* ---------- Color ---------- */
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  PP.oscurecer = function (hex, f) {
    var c = rgb(hex).map(function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); });
    return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  };

  /* ---------- Formas (puntos locales, centrados en 0,0) ---------- */
  function azarCon(semilla) { var s = semilla || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; }; }
  PP.formas = {
    rect: function (w, h) { return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; },
    poligono: function (n, r, giro) {
      var p = [];
      for (var k = 0; k < n; k++) { var a = (giro === undefined ? Math.PI / n : giro) + k * 2 * Math.PI / n; p.push([r * Math.cos(a), r * Math.sin(a)]); }
      return p;
    },
    circulo: function (r) { return PP.formas.poligono(Math.max(24, Math.round(r)), r, 0); },
    estrella: function (r, puntas) {
      var p = [], n = (puntas || 5) * 2;
      for (var k = 0; k < n; k++) { var a = -Math.PI / 2 + k * Math.PI / (n / 2), rr = k % 2 ? r * 0.45 : r; p.push([rr * Math.cos(a), rr * Math.sin(a)]); }
      return p;
    },
    /* Cuenco mirando al cielo (la antena de la estación). */
    cuenco: function (r) {
      var p = [];
      for (var k = 0; k <= 16; k++) { var a = k * Math.PI / 16; p.push([r * Math.cos(a), r * Math.sin(a) * 0.9 - r * 0.35]); }
      return p;
    }
  };
  /* Borde de tijera: tiembla menos en lados cortos (curvas). */
  PP.temblar = function (pts, semilla, fuerza) {
    var azar = azarCon(semilla), out = [], f0 = fuerza === undefined ? 1 : fuerza;
    for (var k = 0; k < pts.length; k++) {
      var a = pts[k], b = pts[(k + 1) % pts.length];
      var f = f0 * Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 30);
      out.push([a[0] + azar() * 2.4 * f, a[1] + azar() * 2.4 * f]);
      out.push([(a[0] + b[0]) / 2 + azar() * 3.2 * f, (a[1] + b[1]) / 2 + azar() * 3.2 * f]);
    }
    return out;
  };

  /* ---------- Texturas compartidas (se hacen una vez) ---------- */
  function ruido(tam, fuerza, semilla) {
    var clave = 'ruido:' + tam + ':' + fuerza + ':' + semilla;
    if (cache[clave] !== undefined) return cache[clave];
    var l = lienzo(tam, tam);
    if (!l || !l.g.createImageData) return (cache[clave] = null);
    var img = l.g.createImageData(tam, tam);
    if (!img || !img.data) return (cache[clave] = null);
    var azar = azarCon(semilla), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 128 + azar() * fuerza * 2;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    l.g.putImageData(img, 0, 0);
    return (cache[clave] = l.c);
  }
  function corrugado(dpr) {
    var clave = 'corrugado:' + dpr;
    if (cache[clave] !== undefined) return cache[clave];
    var l = lienzo(3.2 * dpr, 6 * dpr);
    if (!l) return (cache[clave] = null);
    l.g.fillStyle = '#B48853'; l.g.fillRect(0, 0, l.c.width, l.c.height);
    l.g.fillStyle = '#7A5630'; l.g.fillRect(0, 0, 1.3 * dpr, l.c.height);
    return (cache[clave] = l.c);
  }

  /* pts es un polígono [[x, y], ...] o varios [[[x, y], ...], ...] (una pieza de varias caras unidas). */
  function esVarias(pts) { return pts.length && Array.isArray(pts[0][0]); }
  function trazar(g, pts, dx, dy) {
    g.beginPath();
    (esVarias(pts) ? pts : [pts]).forEach(function (p) {
      for (var i = 0; i < p.length; i++) g[i ? 'lineTo' : 'moveTo'](p[i][0] + dx, p[i][1] + dy);
      g.closePath();
    });
  }
  function sombra(g, pts, dx, dy, blur, alfa, dpr) {
    g.save();
    g.shadowColor = 'rgba(' + SOMBRA + ',' + alfa + ')';
    g.shadowBlur = blur * dpr;
    g.shadowOffsetX = (dx + LEJOS) * dpr; g.shadowOffsetY = dy * dpr;
    trazar(g, pts, -LEJOS, 0);
    g.fillStyle = '#000'; g.fill();
    g.restore();
  }

  /* ---------- Una pieza de papel o cartón, dibujada una vez ----------
     o.forma     puntos locales (PP.formas.*); se le pasa la tijera salvo o.recto
     o.color     color de la cara
     o.altura    1 a 5 (largo de las sombras)
     o.grosor    px del canto (2 cartulina, 4 cartón)
     o.carton    canto corrugado
     o.fibra     0 a 1 (por defecto .5)
     o.semilla   para que el temblor sea siempre el mismo
     o.encima    función(g) para dibujar detalles sobre la cara (en coordenadas locales)
     o.clave     si se da, la pieza se guarda y se reutiliza
     o.letra     true si o.encima escribe texto: si la letra aún no cargó, se repinta sola cuando cargue (PP.conLetra) */
  PP.pieza = function (o) {
    var k = o.clave ? 'pieza:' + o.clave : null, ya = k ? cache[k] : null;
    if (ya) { if (reg[k]) reg[k].uso = ++serie; return ya; }
    var dpr = o.dpr || PP.dpr(), h = o.altura || 2, grosor = o.grosor || (o.carton ? 4 : 2);
    var pts = o.recto ? o.forma : esVarias(o.forma) ? o.forma.map(function (p, i) { return PP.temblar(p, (o.semilla || 3) + i); }) : PP.temblar(o.forma, o.semilla || 3);
    var todos = esVarias(pts) ? [].concat.apply([], pts) : pts;
    var xs = todos.map(function (p) { return p[0]; }), ys = todos.map(function (p) { return p[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var margen = 8 + h * 9 + grosor;
    var ox = -minX + margen, oy = -minY + margen;
    var w = maxX - minX + margen * 2, alto = maxY - minY + margen * 2;
    var l = lienzo(w * dpr, alto * dpr);
    if (!l) return null;
    var g = l.g;
    g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);

    /* 1. Tres sombras: lejana, ambiental y de contacto. */
    tresSombras(g, pts, h, dpr);

    /* 2 a 4. Canto, cara y bisel. La receta guarda lo necesario para volver a pintarlos en PP.capas. */
    var r = { pts: pts, dpr: dpr, altura: h, grosor: grosor, color: o.color, canto: o.canto, carton: o.carton, fibra: o.fibra, encima: o.encima,
      minX: minX, minY: minY, maxX: maxX, maxY: maxY, clave: o.clave };
    pintarCara(g, r);

    var p = { lienzo: l.c, ox: ox, oy: oy, ancho: w, alto: alto, altura: h, receta: r };
    if (k) { cache[k] = p; registrar(k, p, pesa(l.c), 0); }
    if (o.letra) PP.conLetra(p);        /* lleva texto: si la letra no ha cargado, se rehace cuando cargue */
    return p;
  };
  function tresSombras(g, pts, h, dpr) {
    sombra(g, pts, 3 * h, 5 * h, 6.4 * h, 0.2, dpr);
    sombra(g, pts, 1.8 * h, 2.6 * h, 2.6 * h, 0.44, dpr);
    sombra(g, pts, 0.5 * h, 0.7 * h, 1.2, 0.55, dpr);
  }

  /* Lo que no es sombra de una pieza: canto, cara, luz, fibra, detalles y bisel. g ya viene con el origen de la forma en (0, 0). */
  function pintarCara(g, r) {
    var pts = r.pts, dpr = r.dpr, minX = r.minX, minY = r.minY, maxX = r.maxX, maxY = r.maxY;
    /* 2. Canto: el grosor del papel abajo a la derecha. */
    var canto = r.canto || PP.oscurecer(r.color, 0.66);
    var onda = r.carton ? corrugado(dpr) : null;
    var patron = onda && g.createPattern ? g.createPattern(onda, 'repeat') : null;
    if (patron && patron.setTransform && window.DOMMatrix) patron.setTransform(new DOMMatrix().scale(1 / dpr));
    for (var k = r.grosor; k >= 1; k--) { trazar(g, pts, k * 0.8, k * 0.95); g.fillStyle = patron || canto; g.fill(); }

    /* 3. Cara, luz y fibra, recortadas a la forma. */
    trazar(g, pts, 0, 0); g.fillStyle = r.color; g.fill();
    g.save();
    trazar(g, pts, 0, 0); g.clip();
    var grad = g.createLinearGradient ? g.createLinearGradient(minX, minY, maxX, maxY) : null;
    if (grad && grad.addColorStop) {
      grad.addColorStop(0, 'rgba(255,255,255,.16)'); grad.addColorStop(0.55, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(0,0,0,.10)');
      g.fillStyle = grad; g.fillRect(minX, minY, maxX - minX, maxY - minY);
    }
    var tex = ruido(96, 22, 5);
    var pt = tex && g.createPattern ? g.createPattern(tex, 'repeat') : null;
    if (pt) {
      g.globalAlpha = r.fibra === undefined ? 0.5 : r.fibra;
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = pt; g.fillRect(minX, minY, maxX - minX, maxY - minY);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    if (r.encima) r.encima(g);
    /* 4. Bisel: claro arriba a la izquierda, oscuro abajo a la derecha. */
    g.lineWidth = 2.6; g.lineJoin = 'round';
    trazar(g, pts, -1.1, -1.1); g.strokeStyle = 'rgba(0,0,0,.20)'; g.stroke();
    trazar(g, pts, 1.1, 1.1); g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke();
    g.restore();
  }

  /* Copia una pieza ya dibujada. (x, y) es el origen de su forma. */
  PP.dibujar = function (ctx, p, x, y, angulo) {
    if (!ctx || !p) return;
    if (angulo) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(angulo);
      ctx.drawImage(p.lienzo, -p.ox, -p.oy, p.ancho, p.alto);
      ctx.restore();
    } else ctx.drawImage(p.lienzo, x - p.ox, y - p.oy, p.ancho, p.alto);
  };

  /* ---------- Fondo: tablero de cartón kraft con viñeta ---------- */
  PP.tablero = function (w, h, o) {
    o = o || {};
    var dpr = o.dpr || PP.dpr(), l = lienzo(w * dpr, h * dpr);
    if (!l) return null;
    var g = l.g;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = o.color || '#C9A570'; g.fillRect(0, 0, w, h);
    var tex = ruido(128, 30, 9);
    if (tex) {
      /* Fibra alargada: el ruido estirado a lo ancho. */
      g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.55;
      for (var y = 0; y < h; y += 64) for (var x = 0; x < w; x += 256) g.drawImage(tex, x, y, 256, 64);
      g.restore();
    }
    var vin = g.createRadialGradient ? g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.max(w, h) * 0.75) : null;
    if (vin && vin.addColorStop) {
      vin.addColorStop(0, 'rgba(' + SOMBRA + ',0)'); vin.addColorStop(1, 'rgba(' + SOMBRA + ',.28)');
      g.fillStyle = vin; g.fillRect(0, 0, w, h);
    }
    return { lienzo: l.c, ancho: w, alto: h };
  };

  /* Hoja grande con borde rasgado abajo (cielo, mar, pasto...). Devuelve una pieza. */
  PP.hoja = function (w, yBorde, o) {
    o = o || {};
    var azar = azarCon(o.semilla || 21), pts = [[-20, -20], [w + 20, -20]];
    for (var x = w + 20; x >= -20; x -= 14) pts.push([x, yBorde + Math.sin(x / 47) * 6 + azar() * 5]);
    return PP.pieza({ forma: pts, recto: true, color: o.color || '#F1E4C6', altura: o.altura || 1, grosor: 1, fibra: 0.45, clave: o.clave });
  };

  /* Cinta de papel (masking) para pegar hojas. */
  PP.cinta = function (ctx, x, y, angulo) {
    if (!ctx) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angulo || 0);
    ctx.shadowColor = 'rgba(' + SOMBRA + ',.25)'; ctx.shadowBlur = 2; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = 'rgba(237,224,180,.85)'; ctx.fillRect(-32, -9, 64, 18);
    ctx.restore();
  };

  /* Hueco cortado: sombra interior arriba a la izquierda. Se dibuja directo (es plano). */
  PP.hueco = function (ctx, x, y, w, h, o) {
    if (!ctx) return;
    o = o || {};
    ctx.save();
    ctx.fillStyle = o.fondo || '#A88355'; ctx.fillRect(x, y, w, h);
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.shadowColor = 'rgba(' + SOMBRA + ',.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 6;
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
    ctx.restore();
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 1.5; ctx.strokeStyle = o.borde || '#6E5233';
    ctx.strokeRect(x, y, w, h); ctx.restore();
  };

  /* ============================================================
     MOTOR — memoria, capas, piezas levantadas, medida y precalentado
     (contrato en docs/motor-papel.md, sección 3.2)
     ============================================================ */

  /* ---------- Memoria: la caché suelta primero lo que hace más que no se pide ---------- */
  function pesa(c) { return c.width * c.height * 4; }
  function memMax() { return PP.ajustes.memoriaMax === undefined ? MEM_MAX : PP.ajustes.memoriaMax; }
  /* Primero se van los grupos aplanados (solo ahorran copias) y después lo que hace más que no se usa. */
  function porUso(a, b) { return (a.tipo === 3) !== (b.tipo === 3) ? (a.tipo === 3 ? -1 : 1) : a.uso - b.uso; }
  function quitarReg(e) {
    bytesReg -= e.bytes; delete reg[e.k]; epoca++;
    if (e.tipo === 1) delete capasG[e.ck];            /* las capas de un grupo se rehacen solas si se vuelven a pedir */
    else if (e.tipo === 3) delete planoG[e.ck];
    else if (e.tipo === 2) { if (e.obj) e.obj._sv = null; }
    else if (cache[e.k] === e.obj) delete cache[e.k]; /* la pieza sigue sirviendo a quien ya la tiene */
  }
  function soltar() {
    var max = memMax();
    if (!(bytesReg > max)) return;
    var lista = [], k;
    for (k in reg) lista.push(reg[k]);
    lista.sort(porUso);
    /* Baja hasta el 90 % para no ordenar en cada pieza nueva. La última (la que se acaba de pedir) se queda. */
    for (var i = 0; i < lista.length - 1 && bytesReg > max * 0.9; i++) quitarReg(lista[i]);
  }
  function registrar(k, obj, bytes, tipo, ck) {
    if (reg[k]) bytesReg -= reg[k].bytes;
    var e = reg[k] = { k: k, obj: obj, uso: ++serie, bytes: bytes, tipo: tipo, ck: ck };
    bytesReg += bytes;
    soltar();
    return e;
  }
  /* Cuántas piezas con clave guarda la caché, cuántos grupos distintos tienen capas y cuánto pesan todos los
     lienzos guardados (ancho × alto × 4): piezas, capas, sombras de piezas sin receta y grupos aplanados. */
  PP.memoria = function () {
    var n = 0, g = 0, k;
    for (k in reg) { if (reg[k].tipo === 1) g++; else if (!reg[k].tipo) n++; }
    return { piezas: n, bytes: bytesReg, grupos: g };
  };

  /* ---------- Capas: la cara sin sombras y la sombra sola ----------
     PP.capas(pieza)  -> { cara, sombra }: dos lienzos del mismo tamaño y origen que pieza.lienzo.
                         Se hacen la primera vez que se piden y quedan guardadas en la pieza.
     PP.capas(grupo)  -> lo mismo para el grupo entero, con { ox, oy, ancho, alto } de esa caja:
                         las partes ya aplanadas (con las sombras de unas sobre otras) y una sola sombra.
                         Se guardan por contenido (qué piezas y dónde): los grupos iguales comparten las mismas
                         capas, un grupo que ya nadie usa no deja nada apuntándole y sus partes no guardan nada.
     Sin receta (una pieza que no salió de PP.pieza) o sin Canvas devuelve null.
     Si las partes de un grupo cambian (otra pieza, otro sitio), se nota sola y se hacen capas nuevas.
     PP.capas(grupo, { rehacer: true }) las rehace aunque el contenido sea el mismo. */
  var AREA_MAX = 2048 * 2048;      /* tope de píxeles de las capas de un grupo; si es más grande, baja su resolución */
  var CAMBIOS_MAX = 2;             /* un grupo que cambia más veces que esto en 30 cuadros se está animando: va parte por parte */
  /* La cara de una pieza (sin sombras) en un lienzo nuevo, del tamaño y origen del suyo. No guarda nada. */
  function hacerCara(p) {
    var r = p.receta, c = p.lienzo, a = lienzo(c.width, c.height);
    if (!a) return null;
    a.g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);
    pintarCara(a.g, r);
    return a.c;
  }
  function capasPieza(p) {
    var r = p.receta, c = p.lienzo;
    if (!r || !c) return null;
    var a = hacerCara(p), b = a ? lienzo(c.width, c.height) : null;
    if (!b) return null;
    b.g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);
    sombra(b.g, r.pts, 0, 0, 3 + 2.4 * r.altura, 1, r.dpr);
    p._capas = { cara: a, sombra: b.c, ox: p.ox, oy: p.oy, ancho: p.ancho, alto: p.alto, k: null, n: 0 };
    var e = r.clave ? reg['pieza:' + r.clave] : null;
    if (e && e.obj === p) { var mas = pesa(a) + pesa(b.c); e.bytes += mas; bytesReg += mas; e.uso = ++serie; soltar(); }
    return p._capas;
  }
  /* Sombra de una pieza sin receta (los números y signos de letra del catálogo): sale de la silueta de su lienzo.
     Se guarda en la pieza (p._sv) y entra a la cuenta de memoria. PP.capas sigue devolviendo null para estas piezas. */
  function sombraSuelta(p) {
    var c = p.lienzo;
    if (!c || !c.width || !p.ancho) return null;
    var b = lienzo(c.width, c.height);
    if (!b) return null;
    b.g.shadowColor = 'rgba(' + SOMBRA + ',1)'; b.g.shadowBlur = 4 * c.width / p.ancho; b.g.shadowOffsetX = LEJOS; b.g.shadowOffsetY = 0;
    b.g.drawImage(c, -LEJOS, 0);
    var sv = p._sv = { cara: c, sombra: b.c, ox: p.ox, oy: p.oy, ancho: p.ancho, alto: p.alto };
    registrar('sombra:' + (++nSombra), p, pesa(b.c), 2);
    return sv;
  }

  /* ----- Grupos: una firma barata por cuadro dice si sus partes cambiaron; la clave de contenido se arma solo entonces ----- */
  var gX0 = 0, gY0 = 0, gX1 = 0, gY1 = 0, gDpr = 0, gSuma = 0, gN = 0;      /* lo que deja cajaG */
  function alDia(pz) {
    var partes = pz.partes, n = partes.length, f = n, i, q, p;
    for (i = 0; i < n; i++) {
      q = partes[i]; p = q && q[0];
      if (p && p.lienzo && p.ancho) f = (f * 31 + q[1] * 7.13 + q[2] * 13.7 + (p._id || (p._id = ++nId))) % 2147483647;
    }
    if (pz._f !== f) {
      /* Cambió (o es la primera vez): clave, centro y aplanado se vuelven a sacar. */
      pz._fc = pz._f === undefined ? 0 : (pz._fc || 0) + 1;
      pz._f = f; pz._ck = null; pz._cn = -1; pz._fq = 0; pz._pe = -1;
    } else if (pz._fc && ++pz._fq > 30) { pz._fc = 0; pz._pe = -1; }      /* lleva rato quieto: vuelve a tener capas */
  }
  function claveG(pz) {
    if (pz._ck) return pz._ck;
    var partes = pz.partes, s = '', i, q, p;
    for (i = 0; i < partes.length; i++) {
      q = partes[i]; p = q && q[0];
      if (p && p.lienzo && p.ancho) s += (p._id || (p._id = ++nId)) + ',' + q[1] + ',' + q[2] + ';';
    }
    return (pz._ck = s || '-');
  }
  /* Caja de las partes con sus sombras, la mayor resolución, la suma de sus áreas y cuántas valen. */
  function cajaG(pz) {
    var partes = pz.partes, i, q, p;
    gX0 = 1e9; gY0 = 1e9; gX1 = -1e9; gY1 = -1e9; gDpr = 0; gSuma = 0; gN = 0;
    for (i = 0; i < partes.length; i++) {
      q = partes[i]; p = q && q[0];
      if (!p || !p.lienzo || !p.ancho) continue;
      gX0 = Math.min(gX0, q[1] - p.ox); gY0 = Math.min(gY0, q[2] - p.oy);
      gX1 = Math.max(gX1, q[1] - p.ox + p.ancho); gY1 = Math.max(gY1, q[2] - p.oy + p.alto);
      gDpr = Math.max(gDpr, p.lienzo.width / p.ancho);
      gSuma += p.ancho * p.alto; gN++;
    }
    return gN > 0;
  }
  function capasGrupo(pz) {
    if (!cajaG(pz)) return null;
    var partes = pz.partes, n = partes.length, x0 = gX0, y0 = gY0, w = gX1 - gX0, h = gY1 - gY0, i, q, p, cara, lx, ly;
    var dpr = Math.min(gDpr, Math.sqrt(AREA_MAX / (w * h)));
    var a = lienzo(w * dpr, h * dpr), b = a ? lienzo(w * dpr, h * dpr) : null;
    if (!b) return null;
    a.g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    var hay = false;
    for (i = 0; i < n; i++) {
      q = partes[i]; p = q && q[0];
      if (!p || !p.lienzo || !p.ancho) continue;
      lx = q[1] - p.ox; ly = q[2] - p.oy;
      /* La cara de la parte: la que ya tenga o una de paso, que no se guarda (levantar un grupo no engorda sus partes). */
      cara = p._capas ? p._capas.cara : p.receta ? hacerCara(p) : null;
      if (cara) {
        /* La pieza con sus sombras solo donde ya hay partes debajo (la sombra del techo sobre el muro, no sobre el tablero)... */
        if (hay) { a.g.globalCompositeOperation = 'source-atop'; a.g.drawImage(p.lienzo, lx, ly, p.ancho, p.alto); a.g.globalCompositeOperation = 'source-over'; }
        /* ...y encima su cara entera. Su silueta va directo a la sombra del grupo. */
        a.g.drawImage(cara, lx, ly, p.ancho, p.alto);
        b.g.setTransform(dpr, 0, 0, dpr, (q[1] - x0) * dpr, (q[2] - y0) * dpr);
        sombra(b.g, p.receta.pts, 0, 0, 3 + 2.4 * p.receta.altura, 1, dpr);
      } else {
        /* Sin receta (las letras y números del catálogo): va como está y su sombra sale de su propia silueta. */
        a.g.drawImage(p.lienzo, lx, ly, p.ancho, p.alto);
        b.g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
        b.g.save();
        b.g.shadowColor = 'rgba(' + SOMBRA + ',1)'; b.g.shadowBlur = 4 * dpr; b.g.shadowOffsetX = LEJOS * dpr; b.g.shadowOffsetY = 0;
        b.g.drawImage(p.lienzo, lx - LEJOS, ly, p.ancho, p.alto);
        b.g.restore();
      }
      hay = true;
    }
    /* La cuenta no apunta al grupo: se guarda por contenido y cualquier grupo igual la encuentra. */
    var ck = claveG(pz), k = 'grupo:' + ck;
    if (reg[k]) quitarReg(reg[k]);
    var c = capasG[ck] = { cara: a.c, sombra: b.c, ox: -x0, oy: -y0, ancho: a.c.width / dpr, alto: a.c.height / dpr, k: k, n: n, e: null };
    c.e = registrar(k, null, pesa(a.c) + pesa(b.c), 1, ck);
    return c;
  }
  /* Un grupo posado de tres partes o más, aplanado en un solo lienzo (las partes con sus sombras, en orden):
     se copia con un drawImage en vez de uno por parte. Solo si no copia más píxeles que las partes sueltas,
     si cabe a su resolución y si la memoria va por debajo de la mitad del tope: es un ahorro, no una necesidad.
     PP.ajustes.aplanar = false lo apaga. Devuelve { img, ox, oy, ancho, alto } o null. */
  function planoDe(pz) {
    if (PP.ajustes.aplanar === false) return null;
    var ck = pz._ck || claveG(pz), P = planoG[ck];
    if (P) { P.e.uso = ++serie; return P; }
    if (pz._pe === epoca) return null;            /* ya se miró y no conviene; se vuelve a mirar si cambia algo */
    pz._pe = epoca;
    if (pz._fc > CAMBIOS_MAX || !cajaG(pz) || gN < 3) return null;
    var partes = pz.partes, x0 = gX0, y0 = gY0, w = gX1 - gX0, h = gY1 - gY0, dpr = gDpr, i, q, p;
    if (w * h > gSuma || w * h * dpr * dpr > AREA_MAX) return null;
    if (bytesReg + Math.ceil(w * dpr) * Math.ceil(h * dpr) * 4 > memMax() * 0.5) return null;
    var l = lienzo(w * dpr, h * dpr);
    if (!l) return null;
    l.g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    for (i = 0; i < partes.length; i++) {
      q = partes[i]; p = q && q[0];
      if (p && p.lienzo && p.ancho) l.g.drawImage(p.lienzo, q[1] - p.ox, q[2] - p.oy, p.ancho, p.alto);
    }
    P = planoG[ck] = { img: l.c, ox: -x0, oy: -y0, ancho: l.c.width / dpr, alto: l.c.height / dpr, e: null };
    P.e = registrar('plano:' + ck, null, pesa(l.c), 3, ck);
    return P;
  }
  PP.capas = function (pz, o) {
    if (!pz) return null;
    if (!pz.partes) return pz._capas || capasPieza(pz);
    alDia(pz);
    var ck = claveG(pz), c = capasG[ck], e;
    if (o && o.rehacer) { e = reg['plano:' + ck]; if (e) quitarReg(e); pz._pe = -1; pz._cn = -1; c = null; }
    if (c) c.e.uso = ++serie; else c = capasGrupo(pz);
    if (c) planoDe(pz);             /* de paso deja listo el aplanado, si conviene: PP.precalentar con PP.capas lo cubre todo */
    return c;
  };

  /* ---------- Dibujar una pieza o un grupo, levantado o no ----------
     o = { angulo, escala, escalaX, escalaY, alfa, elev } (puede ser el nodo mismo de la escena).
     elev 0: lo mismo que PP.dibujar. elev hasta 1: la sombra se va abajo a la derecha, crece y se aclara;
     la cara sube un poco y crece hasta 5 %. Un grupo se levanta entero: una sombra y, encima, sus partes.
     Va en el camino de cada cuadro: solo drawImage, transformaciones y globalAlpha, y ningún objeto nuevo
     (las capas se hacen la primera vez que algo se levanta; para que no se note, PP.precalentar con PP.capas).
     Con PP.ajustes.sombrasVivas en false, o sin capas, se copia la pieza ya dibujada, solo desplazada.
     alfa mayor que 1 vale 1. Una pieza sin receta (un número de letra) se levanta con una sombra sacada de su silueta.
     Límite conocido: posada, la sombra y el canto van dibujados en la pieza y giran con ella. Con giros chicos
     (sacudir) no se nota; con media vuelta o escalaX negativa fija, la luz deja de venir de arriba a la izquierda:
     un personaje que mira al otro lado necesita su pieza espejada hecha aparte. */
  var EL_FUNDE = 0.25;             /* hasta aquí la sombra pegada se funde con la sombra levantada */
  var cX = 0, cY = 0;              /* centro del dibujo: desde ahí crecen la cara y la sombra */
  function centro(pz) {
    var partes = pz.partes;
    if (!partes) { cX = pz.ancho / 2 - pz.ox; cY = pz.alto / 2 - pz.oy; return; }
    if (pz._cn !== partes.length) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, q, p;
      for (i = 0; i < partes.length; i++) {
        q = partes[i]; p = q && q[0];
        if (!p || !p.ancho) continue;
        x0 = Math.min(x0, q[1] - p.ox); y0 = Math.min(y0, q[2] - p.oy);
        x1 = Math.max(x1, q[1] - p.ox + p.ancho); y1 = Math.max(y1, q[2] - p.oy + p.alto);
      }
      pz._cx = x1 < x0 ? 0 : (x0 + x1) / 2; pz._cy = x1 < x0 ? 0 : (y0 + y1) / 2; pz._cn = partes.length;
    }
    cX = pz._cx; cY = pz._cy;
  }
  /* Copia la pieza ya dibujada (o las partes de un grupo, en orden) con el origen en (x, y). (px, py) corre el dibujo antes de escalar. */
  function copiar(ctx, pz, x, y, ang, sx, sy, px, py) {
    var partes = pz.partes, n = partes ? partes.length : 1, recto = !ang && sx > 0 && sy > 0, i, q, p, lx, ly;
    if (n > 2 && partes) { p = planoDe(pz); if (p) { copiarCapa(ctx, p.img, p, x, y, ang, sx, sy, px, py); return; } }
    if (!recto) { ctx.save(); ctx.translate(x, y); if (ang) ctx.rotate(ang); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy); }
    for (i = 0; i < n; i++) {
      if (partes) { q = partes[i]; p = q && q[0]; if (!p || !p.lienzo) continue; lx = px + q[1] - p.ox; ly = py + q[2] - p.oy; }
      else { p = pz; lx = px - p.ox; ly = py - p.oy; }
      if (recto) ctx.drawImage(p.lienzo, x + lx * sx, y + ly * sy, p.ancho * sx, p.alto * sy);
      else ctx.drawImage(p.lienzo, lx, ly, p.ancho, p.alto);
    }
    if (!recto) ctx.restore();
  }
  function copiarCapa(ctx, img, c, x, y, ang, sx, sy, px, py) {
    var lx = px - c.ox, ly = py - c.oy;
    if (!ang && sx > 0 && sy > 0) ctx.drawImage(img, x + lx * sx, y + ly * sy, c.ancho * sx, c.alto * sy);
    else { ctx.save(); ctx.translate(x, y); if (ang) ctx.rotate(ang); ctx.scale(sx, sy); ctx.drawImage(img, lx, ly, c.ancho, c.alto); ctx.restore(); }
  }
  PP.dibujarElevada = function (ctx, pz, x, y, o) {
    if (!ctx || !pz || !(pz.partes || pz.lienzo)) return;
    var ang = 0, esc = 1, sx = 1, sy = 1, alfa = 1, e = 0, a0;
    if (o) {
      ang = o.angulo || 0;
      if (o.escala !== undefined) esc = o.escala;
      sx = o.escalaX === undefined ? esc : esc * o.escalaX;
      sy = o.escalaY === undefined ? esc : esc * o.escalaY;
      if (o.alfa !== undefined) alfa = o.alfa;
      e = o.elev || 0;
    }
    if (!(alfa > 0) || !sx || !sy) return;
    if (alfa > 1) alfa = 1;          /* el Canvas ignora un globalAlpha mayor que 1 y se quedaría con el que hubiera */
    if (pz.partes) alDia(pz);
    if (!(e > 0)) {
      /* Posada: la pieza ya dibujada, con sus tres sombras. */
      if (alfa !== 1) { a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * alfa; }
      copiar(ctx, pz, x, y, ang, sx, sy, 0, 0);
      if (alfa !== 1) ctx.globalAlpha = a0;
      return;
    }
    if (e > 1) e = 1;
    var m = esc < 0 ? -esc : esc, kc = 1 + 0.05 * e, c = null;
    if (PP.ajustes.sombrasVivas !== false) {
      if (!pz.partes) c = pz._capas || (pz.receta ? capasPieza(pz) : pz._sv || sombraSuelta(pz));
      else if (!(pz._fc > CAMBIOS_MAX)) {
        c = capasG[pz._ck || claveG(pz)];
        if (c) c.e.uso = ++serie;    /* usada ahora: que no sea la primera en soltarse */
        else c = capasGrupo(pz);
      }
    }
    a0 = ctx.globalAlpha;
    centro(pz);
    if (c) {
      var t = e < EL_FUNDE ? e / EL_FUNDE : 1, ks = 1 + 0.08 * e, A = a0 * alfa, ac = A;
      /* Al despegar, la pieza posada (con su sombra de contacto) se va mientras entra la sombra levantada.
         Si va translúcida, la cara de encima pone solo lo que falta para que las dos juntas den su alfa (sin salto). */
      if (t < 1 && c.cara !== pz.lienzo) {
        ctx.globalAlpha = A * (1 - t);
        copiar(ctx, pz, x, y, ang, sx, sy, 0, 0);
        if (A < 1) ac = 1 - (1 - A) / (1 - A * (1 - t));
      }
      ctx.globalAlpha = A * t * (0.46 - 0.2 * e);
      copiarCapa(ctx, c.sombra, c, x + (3 + 15 * e) * m, y + (5 + 25 * e) * m, ang, sx * ks, sy * ks, cX * (1 / ks - 1), cY * (1 / ks - 1));
      ctx.globalAlpha = ac;
      copiarCapa(ctx, c.cara, c, x - 2 * e * m, y - 6 * e * m, ang, sx * kc, sy * kc, cX * (1 / kc - 1), cY * (1 / kc - 1));
    } else {
      ctx.globalAlpha = a0 * alfa;
      copiar(ctx, pz, x - 2 * e * m, y - 6 * e * m, ang, sx * kc, sy * kc, cX * (1 / kc - 1), cY * (1 / kc - 1));
    }
    ctx.globalAlpha = a0;
  };

  /* ---------- Medida: la caja del dibujo de una pieza o un grupo, sin las sombras ----------
     { w, h, cx, cy }, con (cx, cy) el centro respecto al origen. Si el objeto trae .tam, manda .tam.
     Con receta es la caja exacta de la cara (sin el canto). Sin receta (un número de letra) se quita el margen
     de sombra de una pieza de altura 2 o de su .altura: si se hizo con otra altura y no la trae, mide de más. */
  PP.medida = function (pz) {
    if (pz && pz.tam) return { w: pz.tam.w, h: pz.tam.h, cx: pz.tam.cx || 0, cy: pz.tam.cy || 0 };
    var partes = pz ? pz.partes : null, n = partes ? partes.length : pz ? 1 : 0;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, q, p, dx, dy, m, r;
    for (i = 0; i < n; i++) {
      if (partes) { q = partes[i]; p = q && q[0]; dx = q ? q[1] : 0; dy = q ? q[2] : 0; } else { p = pz; dx = 0; dy = 0; }
      if (!p || !p.ancho) continue;
      r = p.receta;
      if (r && r.maxX >= r.minX) {
        x0 = Math.min(x0, dx + r.minX); y0 = Math.min(y0, dy + r.minY);
        x1 = Math.max(x1, dx + r.maxX); y1 = Math.max(y1, dy + r.maxY);
        continue;
      }
      m = 8 + (p.altura || 2) * 9 + 2;   /* el margen de sombra que PP.pieza guarda a cada lado (8 + 9 por nivel de altura + canto) */
      x0 = Math.min(x0, dx - p.ox + m); y0 = Math.min(y0, dy - p.oy + m);
      x1 = Math.max(x1, dx - p.ox + p.ancho - m); y1 = Math.max(y1, dy - p.oy + p.alto - m);
    }
    if (x1 < x0) return { w: 1, h: 1, cx: 0, cy: 0 };   /* sin Canvas no hay piezas: nada que medir */
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };

  /* ---------- Precalentar: dibujar piezas por tandas, sin trabar los cuadros ----------
     lista: funciones que crean piezas (o sus capas). Corre las que quepan en o.presupuestoMs (8) por cuadro,
     al menos una. o.alAvance(hechas, total) tras cada tanda, o.alTerminar() al final, o.alError(error, i)
     si una función o un aviso falla (lo demás sigue). Nunca corre nada antes de devolver. Devuelve { cancelar },
     que corta también si se llama desde una de las funciones o desde alAvance: no corre más ni llama a alTerminar. */
  PP.precalentar = function (lista, o) {
    o = o || {};
    var total = lista ? lista.length : 0, i = 0, vivo = true, quitar = null, espera = null;
    var tope = o.presupuestoMs === undefined ? 8 : o.presupuestoMs;
    function ahora() { return window.performance && window.performance.now ? window.performance.now() : Date.now(); }
    function avisar(err, k) {
      try { if (o.alError) o.alError(err, k); else if (window.console && console.error) console.error(err); } catch (e2) { /* un alError que falla no tumba la tanda */ }
    }
    function tanda() {
      if (!vivo) return false;
      var t0 = ahora();
      while (vivo && i < total) {
        try { if (typeof lista[i] === 'function') lista[i](); } catch (err) { avisar(err, i); }
        i++;
        if (ahora() - t0 >= tope) break;
      }
      if (!vivo) return false;        /* cancelado desde una tarea */
      var fin = i >= total;
      if (o.alAvance) { try { o.alAvance(i, total); } catch (err2) { avisar(err2, i); } }
      if (!vivo) return false;        /* cancelado desde alAvance */
      if (fin) {
        vivo = false; if (quitar) quitar();
        if (o.alTerminar) { try { o.alTerminar(); } catch (err3) { avisar(err3, i); } }
      }
      return !fin;
    }
    function ciclo() { espera = setTimeout(function () { espera = null; if (tanda()) ciclo(); }, 0); }
    if (PP.reloj && PP.reloj.alCuadro) quitar = PP.reloj.alCuadro(tanda, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : undefined);
    else ciclo();     /* el núcleo solo, sin reloj.js */
    return { cancelar: function () { vivo = false; if (quitar) quitar(); if (espera !== null) { clearTimeout(espera); espera = null; } } };
  };

  /* ---------- Letra: las piezas con texto que se dibujaron antes de que cargara se repintan ----------
     PP.letra                la letra del catálogo (las familias, sin peso ni tamaño).
     PP.letraLista(fuente)   true si ya cargó: document.fonts.check(fuente), por defecto '900 20px ' + PP.letra.
                             Sin document.fonts (o si check falla) es true: no hay cómo saberlo ni cómo esperarla.
     PP.conLetra(p, rehacer) apunta una pieza ya dibujada que lleva texto. Si la letra no está lista, la guarda y pide
                             la letra (document.fonts.load); cuando cargue (esa promesa o el evento loadingdone) la
                             repinta en su mismo lienzo con su receta, o con rehacer(p) si no tiene (los números del
                             catálogo, que pueden cambiar de lienzo y de medida). Devuelve true si quedó esperando.
                             PP.pieza({ ..., letra: true }) la apunta sola. Al repintar se sueltan las capas y los
                             aplanados de los grupos (se rehacen al volver a pedirlos) y la sombra de las sin receta.
     PP.alLetra(fn)          fn(cuantas) tras repintar; devuelve la función que la quita. El núcleo no conoce las
                             escenas: quien tenga una llama aquí a E.pedir() (y a n.medir() si cambió una medida).
     Nada por cuadro ni setTimeout: solo la promesa y el evento de document.fonts. */
  PP.letra = "'Nunito', system-ui, sans-serif";
  var LETRA_MAX = 2000;            /* tope de piezas esperando (si la letra nunca carga, no crece sin fin) */
  var pendLetra = [], oyenLetra = [], oyendoLetra = false, pidioLetra = false;
  function fuentes() {
    var f = window.document && window.document.fonts;
    return f && typeof f.check === 'function' ? f : null;
  }
  function muestraLetra() { return '900 20px ' + PP.letra; }
  PP.letraLista = function (fuente) {
    var f = fuentes();
    if (!f) return true;
    try { return !!f.check(fuente || muestraLetra()); } catch (e) { return true; }
  };
  function oirLetra() {
    var f = fuentes(), pr;
    if (!f) return;
    if (!oyendoLetra) {
      oyendoLetra = true;
      try { if (typeof f.addEventListener === 'function') f.addEventListener('loadingdone', revisarLetra); } catch (e) { /* sin evento: queda la promesa */ }
    }
    if (pidioLetra) return;          /* una petición basta mientras haya piezas esperando */
    pidioLetra = true;
    try { pr = typeof f.load === 'function' ? f.load(muestraLetra()) : null; if (pr && typeof pr.then === 'function') pr.then(llegoLetra, llegoLetra); } catch (e2) { pidioLetra = false; }
  }
  /* La promesa de load llegó (o falló): la próxima pieza que espere puede volver a pedirla. */
  function llegoLetra() { pidioLetra = false; revisarLetra(); }
  /* Repinta una pieza en su sitio: mismo lienzo y mismas capas si tiene receta; si no, su rehacer. */
  function repintar(p) {
    var r = p.receta, c = p.lienzo, g, k;
    if (r && c) {
      g = c.getContext ? c.getContext('2d') : null;
      if (!g) return false;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);
      tresSombras(g, r.pts, r.altura, r.dpr);
      pintarCara(g, r);
      c = p._capas && p._capas.cara;
      g = c && c.getContext ? c.getContext('2d') : null;
      if (g) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
        g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);
        pintarCara(g, r);
      }
      return true;
    }
    if (typeof p._rehacer !== 'function') return false;
    p._rehacer(p);
    if (p._sv) { for (k in reg) if (reg[k].tipo === 2 && reg[k].obj === p) quitarReg(reg[k]); p._sv = null; }
    return true;
  }
  function revisarLetra() {
    if (!pendLetra.length || !PP.letraLista()) return;
    var lista = pendLetra, n = 0, i, k, p, fns;
    pendLetra = []; pidioLetra = false;
    for (i = 0; i < lista.length; i++) {
      p = lista[i]; p._letra = false;
      try { if (repintar(p)) n++; } catch (e) { if (window.console && console.error) console.error(e); }
    }
    if (!n) return;
    /* Las capas y aplanados de los grupos llevan copias de las caras viejas: se sueltan y se rehacen al pedirlos. */
    for (k in reg) if (reg[k].tipo === 1 || reg[k].tipo === 3) quitarReg(reg[k]);
    fns = oyenLetra.slice();
    for (i = 0; i < fns.length; i++) { try { fns[i](n); } catch (e2) { if (window.console && console.error) console.error(e2); } }
    if (PP.reloj && typeof PP.reloj.pedir === 'function') PP.reloj.pedir();
  }
  PP.conLetra = function (p, rehacer) {
    if (!p || !p.lienzo || PP.letraLista()) return false;
    if (typeof rehacer === 'function') p._rehacer = rehacer;
    if (!p.receta && typeof p._rehacer !== 'function') return false;
    if (!p._letra) {
      p._letra = true; pendLetra.push(p);
      if (pendLetra.length > LETRA_MAX) pendLetra.shift()._letra = false;
    }
    oirLetra();
    return true;
  };
  PP.alLetra = function (fn) {
    if (typeof fn !== 'function') return function () {};
    oyenLetra.push(fn);
    return function () { var i = oyenLetra.indexOf(fn); if (i >= 0) oyenLetra.splice(i, 1); };
  };

  PP.limpiar = function () {
    for (var k in reg) if (reg[k].tipo === 2 && reg[k].obj) reg[k].obj._sv = null;
    cache = {}; reg = {}; capasG = {}; planoG = {}; bytesReg = 0; epoca++;
  };
})();
