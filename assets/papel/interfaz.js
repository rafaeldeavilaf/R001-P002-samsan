/* ============================================================
   SAMSAN — INTERFAZ DE PAPEL (assets/papel/interfaz.js)
   Botones, paneles, globos y contadores en HTML y CSS que se ven del
   mismo material que la escena: cartón recortado, hojas crema pegadas
   con cinta y sombras cálidas en vez de contornos negros. El texto va
   siempre en HTML nítido sobre papel claro (contraste AA), nunca en canvas.

     var UI = window.SAMSAN_PAPEL.ui;
     var b = UI.boton({ texto: 'Check', icono: 'bien', primario: true, alPulsar: fn });
     var p = UI.panel({ titulo: 'Sort the animals', contenido: [nodo, b], cinta: 'esquinas' });
     var g = UI.globo(E, nodo, { texto: 'Try this one', lado: 'arriba' });  g.pon('Great'); g.quitar();

   Ningún texto visible vive aquí: todo rótulo y todo nombre accesible
   llega por parámetro. Los íconos son piezas de papel (PP.pieza) pasadas
   a imagen una sola vez; sin Canvas quedan como un hueco del mismo tamaño.
   Un solo <style id="pp-ui-css">, que se inyecta la primera vez que se
   pide un componente; su fibra va como dirección blob: (una por página),
   porque un var() con un dataURL largo encarece cada recálculo de estilos.
   No depende de assets/kit.css ni de ningún otro módulo.
   Foco: un anillo de dos tonos en un ::after (azul muy oscuro de 3 a 6 px
   por fuera y blanco de 6 a 9 px), sin outline. Una barra fija en la página
   pone scroll-padding-bottom en la raíz (su alto + 12 px) y lo quita al
   salir; la vigila un ResizeObserver, que guarda las barras que vio.
   Contrato en docs/motor-papel.md (3.10).
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var UI = PP.ui = {};
  var doc = document;
  var S = '42,30,20';                                   /* el mismo tono de sombra del núcleo */
  var FUENTE = "'Nunito',system-ui,sans-serif";

  /* ---------- Colores declarados (la prueba calcula el contraste con estos) ---------- */
  var C = UI.colores = {
    tinta: '#3A2A1C',            /* texto */
    tintaSuave: '#5E4E3E',     /* texto de lo apagado */
    crema: '#F6ECD2',            /* hoja */
    kraft: '#C9A570',            /* tablero */
    kraftOscuro: '#B48853',      /* barra de abajo (no lleva texto encima) */
    carton: '#EAD6A8',           /* botón */
    cartonCanto: '#B99A63',
    primario: '#F2B53A',         /* botón principal */
    primarioCanto: '#B9821F',
    apagado: '#E3D8C0',
    tarjeta: '#FFF9EA',
    tarjetaCanto: '#D9C9A3',
    globo: '#FFFDF4',
    cinta: '#EDE0B4',
    hecho: '#4E9F6A',            /* paso cumplido (además lleva un chulo: no depende del color) */
    hechoCanto: '#35754B',
    foco: '#0F2240',             /* anillo de foco: azul muy oscuro por dentro (3:1 también sobre el kraft en la sombra de una tarjeta)... */
    focoClaro: '#FFFFFF'         /* ...y blanco por fuera, para fondos oscuros que ponga un juego */
  };
  /* Cada pareja [texto, fondo, mínimo] que usa el CSS de abajo. La banda oscura del foco llega a 3:1 sola
     sobre todo fondo del motor y sobre lo que rodea al control; la clara suma sobre fondos oscuros. */
  UI.pares = [
    ['tinta', 'crema', 4.5], ['tinta', 'kraft', 4.5], ['tinta', 'carton', 4.5], ['tinta', 'primario', 4.5],
    ['tintaSuave', 'apagado', 4.5], ['tinta', 'tarjeta', 4.5], ['tinta', 'globo', 4.5], ['tinta', 'cinta', 4.5],
    ['foco', 'kraft', 3], ['foco', 'crema', 3], ['foco', 'kraftOscuro', 3], ['foco', 'tarjeta', 3], ['foco', 'carton', 3], ['foco', 'primario', 3],
    ['focoClaro', 'kraftOscuro', 3]
  ];
  function lum(hex) {
    var n = parseInt(String(hex).slice(1), 16), v = [n >> 16 & 255, n >> 8 & 255, n & 255], k, x;
    for (k = 0; k < 3; k++) { x = v[k] / 255; v[k] = x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  /* Contraste WCAG entre dos colores '#RRGGBB'. Con un color mal escrito devuelve 0. */
  UI.contraste = function (a, b) {
    if (!/^#[0-9a-f]{6}$/i.test(String(a)) || !/^#[0-9a-f]{6}$/i.test(String(b))) return 0;
    var l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  /* ---------- Ayudas ---------- */
  function crear(etq, clase, padre) {
    var e = doc.createElement(etq);
    if (clase) e.className = clase;
    if (padre) padre.appendChild(e);
    return e;
  }
  function esNodo(x) { return !!x && typeof x === 'object' && typeof x.nodeType === 'number'; }
  /* Mete contenido en un elemento: un nodo, una lista de nodos o un texto (siempre como texto, nunca como HTML). */
  function poner(el, contenido) {
    if (contenido === undefined || contenido === null || contenido === false) return el;
    if (esNodo(contenido)) el.appendChild(contenido);
    else if (Array.isArray(contenido)) contenido.forEach(function (c) { poner(el, c); });
    else el.appendChild(doc.createTextNode(String(contenido)));
    return el;
  }
  function vaciar(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  /* Con movimiento reducido el componente nace sin transiciones (además del @media del CSS).
     Se mira al crearlo: si PP.ajustes.movimiento cambia después, los que ya existen se quedan como nacieron. */
  function quieto() { return PP.ajustes && PP.ajustes.movimiento === false ? ' pp-ui--quieto' : ''; }
  function lienzo(w, h) {
    var c = doc.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext ? c.getContext('2d') : null;
    return g ? { c: c, g: g } : null;
  }
  /* Repite una animación corta de CSS (el número que salta). Sin relojes: quita la clase, fuerza el cálculo y la vuelve a poner. */
  function saltar(el) {
    if (quieto()) return;
    el.classList.remove('pp-ui-salta');
    void el.offsetWidth;
    el.classList.add('pp-ui-salta');
  }

  /* ---------- Texturas: se hacen una vez, chicas, y se repiten ---------- */
  var TEX = {}, fibraLista;
  /* Fibra de papel: motas claras y oscuras casi transparentes, estiradas a lo ancho. Sirve sobre cualquier color. */
  function fibra() {
    if (fibraLista !== undefined) return fibraLista;
    fibraLista = null;
    var n = lienzo(48, 96);
    if (!n || !n.g.createImageData) return null;
    var img = n.g.createImageData(48, 96);
    if (!img || !img.data) return null;
    var d = img.data, s = 11, v, i;
    for (i = 0; i < d.length; i += 4) {
      s = (s * 16807) % 2147483647; v = s / 2147483647 - 0.5;
      if (v > 0) { d[i] = d[i + 1] = d[i + 2] = 255; } else { d[i] = 42; d[i + 1] = 30; d[i + 2] = 20; }
      d[i + 3] = Math.round(Math.abs(v) * 2 * 36);
    }
    n.g.putImageData(img, 0, 0);
    var f = lienzo(192, 96);
    if (!f) return null;
    f.g.drawImage(n.c, 0, 0, 192, 96);
    return (fibraLista = f.c);
  }
  /* PP.ui.textura('kraft' | 'crema' | 'fibra') devuelve un dataURL para repetir de fondo; '' si no hay Canvas o el nombre no existe. */
  UI.textura = function (nombre) {
    if (nombre !== 'kraft' && nombre !== 'crema' && nombre !== 'fibra') return '';
    if (TEX[nombre] !== undefined) return TEX[nombre];
    var url = '';
    try {
      var f = fibra(), l;
      if (f && nombre === 'fibra') url = f.toDataURL('image/png');
      else if (f) {
        l = lienzo(192, 96);
        if (l) {
          l.g.fillStyle = nombre === 'kraft' ? C.kraft : C.crema; l.g.fillRect(0, 0, 192, 96);
          l.g.drawImage(f, 0, 0);
          if (nombre === 'kraft') l.g.drawImage(f, 0, 0);     /* el cartón tiene más fibra que la hoja */
          url = l.c.toDataURL('image/jpeg', 0.8);
        }
      }
    } catch (e) { url = ''; }
    return (TEX[nombre] = url || '');
  };

  /* ---------- Íconos de papel ---------- */
  function arco(cx, cy, r, a0, a1, n) {
    var p = [], k, a;
    for (k = 0; k <= n; k++) { a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return p;
  }
  function banda(cx, cy, r0, r1, a0, a1, n) { return arco(cx, cy, r1, a0, a1, n).concat(arco(cx, cy, r0, a1, a0, n)); }
  function redondo(cx, cy, r) { return arco(cx, cy, r, 0, 342, 19); }
  function mover(p, dx, dy) { return p.map(function (q) { return [q[0] + dx, q[1] + dy]; }); }
  function girar(p, grados) {
    var a = grados * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return p.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; });
  }
  function espejo(p) { return p.map(function (q) { return [-q[0], q[1]]; }).reverse(); }
  function camino(g, pts) {
    g.beginPath();
    for (var i = 0; i < pts.length; i++) g[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1]);
    g.closePath();
  }
  var MARRON = '#5C4433';      /* cartulina oscura de los íconos de acción */
  var FLECHA = [[-14, -5.5], [1, -5.5], [1, -13], [15, 0], [1, 13], [1, 5.5], [-14, 5.5]];
  var CRUZ = (function () { var a = 3.3, L = 15.5; return girar([[-a, -L], [a, -L], [a, -a], [L, -a], [L, a], [a, a], [a, L], [-a, L], [-a, a], [-L, a], [-L, -a], [-a, -a]], 45); })();
  /* Cada ícono es una forma en una caja de 32 × 32 centrada en (0, 0), su color y, si hace falta, detalles pintados encima. */
  var ICO = {
    gema: { color: '#46B9D6', forma: [[-14, -5], [-8, -13], [8, -13], [14, -5], [0, 13]], encima: function (g) {
      g.fillStyle = 'rgba(255,255,255,.38)'; camino(g, [[-8, -13], [8, -13], [5, -5], [-5, -5]]); g.fill();
      g.strokeStyle = 'rgba(20,70,100,.35)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, -5); g.moveTo(-5, -5); g.lineTo(0, 13); g.moveTo(5, -5); g.lineTo(0, 13); g.stroke();
    } },
    estrella: { color: '#F2C14E', forma: PP.formas.estrella(15, 5), encima: function (g) {
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-3, -3, 3.6, 0, Math.PI * 2); g.fill();
    } },
    flecha: { color: MARRON, forma: FLECHA },
    'flecha-izq': { color: MARRON, forma: espejo(FLECHA) },
    sonido: { color: MARRON, forma: [
      [[-15, -5], [-9, -5], [0, -12], [0, 12], [-9, 5], [-15, 5]],
      banda(0, 0, 4.6, 8.4, -48, 48, 8), banda(0, 0, 11.2, 15, -48, 48, 10)] },
    /* Flecha que da la vuelta: un anillo abierto con la cabeza al final. */
    repetir: { color: MARRON, forma: arco(0, 0, 13, 40, 310, 18).concat(arco(0, 0, 17, 310, 311, 1), arco(0, 0, 10.2, 353, 355, 1), arco(0, 0, 3.4, 311, 310, 1), arco(0, 0, 7.4, 310, 40, 18)) },
    /* Signo de pregunta recortado: gancho y punto, sin nada con punta. */
    pista: { color: '#D9603B', forma: [
      mover(arco(0, -4.5, 9, 185, 405, 16).concat([[2.7, 5.4], [2.7, 8.6], [-2.7, 8.6], [-2.7, 3.4]], arco(0, -4.5, 4, 405, 185, 12)), 0, -1.4),
      redondo(0, 11.9, 3.2)] },
    lupa: { color: MARRON, forma: [redondo(-3.5, -3.5, 9.6), mover(girar([[8, -3], [19, -3], [19, 3], [8, 3]], 45), -3.5, -3.5)], encima: function (g) {
      g.fillStyle = '#D3ECF3'; g.beginPath(); g.arc(-3.5, -3.5, 6.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.arc(-3.5, -3.5, 4, Math.PI * 1.05, Math.PI * 1.5); g.stroke();
    } },
    menu: { color: MARRON, forma: [mover(PP.formas.rect(26, 5.8), 0, -9.4), PP.formas.rect(26, 5.8), mover(PP.formas.rect(26, 5.8), 0, 9.4)] },
    cerrar: { color: MARRON, forma: CRUZ },
    bien: { color: '#4E9F6A', forma: [[-14, 1.5], [-9.5, -3], [-4.5, 2], [9, -11.5], [13.5, -7], [-4.5, 11]] },
    casa: { color: '#F3E7CB', forma: [[-15.5, -1], [0, -14.5], [15.5, -1], [11.5, -1], [11.5, 13.5], [-11.5, 13.5], [-11.5, -1]], encima: function (g) {
      g.fillStyle = '#D8573C'; camino(g, [[-18, -1], [0, -17], [18, -1]]); g.fill();
      g.fillStyle = '#8A5A3A'; g.fillRect(-3.4, 4, 6.8, 10);
    } }
  };
  ICO['flecha-der'] = ICO.flecha;
  UI.iconos = ['gema', 'estrella', 'flecha', 'flecha-izq', 'sonido', 'repetir', 'pista', 'lupa', 'menu', 'cerrar', 'bien', 'casa'];

  var hechos = {};
  /* Dibuja el ícono una vez (al doble si es chico, para que el bisel no pese) y guarda solo su imagen. */
  function pintar(nombre, px, color) {
    var dpr = PP.dpr(), clave = nombre + ':' + px + ':' + (color || '') + ':' + dpr;
    if (hechos[clave] !== undefined) return hechos[clave];
    var d = ICO[nombre], k = px < 60 ? 2 : 1, s = px * k / 32, f = 1 / k, url = '';
    function tijera(p, i) { return PP.temblar(p.map(function (q) { return [q[0] * s, q[1] * s]; }), 70 + i, 0.5); }
    var p = null;
    try {
      p = PP.pieza({
        forma: Array.isArray(d.forma[0][0]) ? d.forma.map(tijera) : tijera(d.forma, 0), recto: true,
        color: color || d.color, altura: 1, grosor: 2, fibra: 0.4, dpr: Math.max(1, dpr / k),
        encima: d.encima ? function (g) { g.save(); g.scale(s, s); d.encima(g); g.restore(); } : null
      });
      if (p) url = p.lienzo.toDataURL('image/png');
    } catch (e) { url = ''; }
    if (!p || !url) return (hechos[clave] = null);
    return (hechos[clave] = { url: url, izq: px / 2 - p.ox * f, arriba: px / 2 - p.oy * f, ancho: p.ancho * f, alto: p.alto * f });
  }
  /* PP.ui.icono(nombre, px, { color }) devuelve un <span> decorativo de px × px con la imagen del ícono.
     Sin Canvas o con un nombre que no existe, el span queda vacío pero del mismo tamaño. */
  UI.icono = function (nombre, px, o) {
    estilos();
    px = px >= 1 && isFinite(px) ? Math.round(px) : 32;
    var sp = crear('span', 'pp-ui-icono');
    sp.setAttribute('aria-hidden', 'true');
    sp.setAttribute('data-icono', String(nombre));
    sp.style.width = px + 'px'; sp.style.height = px + 'px';
    if (!ICO.hasOwnProperty(nombre)) return sp;
    var c = pintar(nombre, px, o && o.color);
    if (!c) return sp;
    var img = crear('img', '', sp);
    img.alt = ''; img.draggable = false; img.src = c.url;
    img.style.left = c.izq.toFixed(1) + 'px'; img.style.top = c.arriba.toFixed(1) + 'px';
    img.style.width = c.ancho.toFixed(1) + 'px'; img.style.height = c.alto.toFixed(1) + 'px';
    return sp;
  };
  /* Olvida íconos y texturas ya hechos (por ejemplo, tras cambiar la calidad). */
  UI.limpiar = function () { hechos = {}; TEX = {}; fibraLista = undefined; };

  /* La fibra de la hoja de estilos va como dirección blob: (corta) y no como dataURL. En Chrome, cada elemento que
     resuelve var(--pp-fibra) vuelve a leer el valor entero: con los 87 KB del dataURL, recalcular los estilos de la
     página de banco costaba unos 400 ms con la CPU x6, y unos 10 ms con la dirección corta. Se hace una vez por página
     y no se suelta (la hoja la sigue usando). Sin Blob o sin URL.createObjectURL queda el dataURL. */
  function fibraCss(d) {
    var m = /^data:([^;,]+);base64,(.+)$/.exec(String(d)), bin, bytes, i;
    if (!m || typeof window.Blob !== 'function' || !window.URL || typeof window.URL.createObjectURL !== 'function' || typeof window.atob !== 'function') return d;
    try {
      bin = window.atob(m[2]); bytes = new window.Uint8Array(bin.length);
      for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return window.URL.createObjectURL(new window.Blob([bytes], { type: m[1] })) || d;
    } catch (e) { return d; }
  }

  /* ---------- La hoja de estilos (una sola, una vez) ---------- */
  function css() {
    var tex = PP.ajustes && PP.ajustes.fibra === false ? '' : UI.textura('fibra');
    var LUZ = 'linear-gradient(135deg,rgba(255,255,255,.2),rgba(255,255,255,0) 55%,rgba(0,0,0,.06))';
    /* Foco de dos tonos, entero en un ::after (no toca las sombras del relieve): una banda azul muy oscura de 3 a 6 px
       por fuera del borde y otra clara de 6 a 9 px. Sin outline: en Chrome, un outline (aunque sea transparente) pasa
       el texto del control a suavizado en grises, y enfocar cambiaba más que el anillo. */
    var FOCO = 'outline:none';
    function aro(radio) {
      return 'content:"";position:absolute;left:-6px;top:-6px;right:-6px;bottom:-6px;border:3px solid ' + C.foco + ';border-radius:' + radio +
        'px;box-shadow:0 0 0 3px ' + C.focoClaro + ';pointer-events:none';
    }
    var ARO = aro(17), ARO_TARJETA = aro(15);
    if (tex) tex = fibraCss(tex);
    /* Las tres sombras del papel: canto abajo a la derecha, contacto y ambiente (la luz viene de arriba a la izquierda). */
    function relieve(canto, alto) {
      return 'box-shadow:inset 1px 1px 0 rgba(255,255,255,.55),inset -1px -1px 0 rgba(' + S + ',.12),1px 1px 0 ' + canto + ',2px 3px 0 ' + canto +
        ',3px ' + (alto + 1) + 'px 3px rgba(' + S + ',.45),6px ' + (alto * 2 + 3) + 'px 16px rgba(' + S + ',.24)';
    }
    function alzado(canto) {
      return 'box-shadow:inset 1px 1px 0 rgba(255,255,255,.6),inset -1px -1px 0 rgba(' + S + ',.12),1px 1px 0 ' + canto + ',2px 3px 0 ' + canto +
        ',4px 7px 5px rgba(' + S + ',.36),9px 16px 22px rgba(' + S + ',.24)';
    }
    var HUNDIDO = 'transform:translateY(2px);box-shadow:inset 1px 1px 0 rgba(255,255,255,.4),0 1px 1px rgba(' + S + ',.5)';
    var CORTE = 'border-radius:11px 13px 10px 14px/13px 10px 14px 11px';     /* esquinas desiguales: cortado a tijera */
    return [
      '.pp-ui{--pp-fibra:' + (tex ? 'url("' + tex + '")' : 'none') + ';box-sizing:border-box;font-family:' + FUENTE + ';color:' + C.tinta + ';-webkit-tap-highlight-color:transparent}',
      '[class^="pp-ui-"],[class*=" pp-ui-"]{box-sizing:border-box}',

      /* ----- Ícono ----- */
      '.pp-ui-icono{position:relative;display:inline-block;flex:0 0 auto;vertical-align:middle;pointer-events:none}',
      '.pp-ui-icono img{position:absolute;display:block;max-width:none;pointer-events:none;-webkit-user-select:none;user-select:none}',

      /* ----- Tablero de cartón kraft ----- */
      '.pp-ui-tablero{position:relative;display:block;max-width:100%;padding:22px;border-radius:6px;background-color:' + C.kraft +
        ';background-image:radial-gradient(ellipse at 50% 45%,rgba(' + S + ',0) 45%,rgba(' + S + ',.12) 100%),var(--pp-fibra);box-shadow:0 1px 2px rgba(' + S + ',.45),0 12px 26px rgba(' + S + ',.28)}',

      /* ----- Botón: cartón recortado que se hunde al pulsar ----- */
      '.pp-ui-boton{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:64px;min-height:64px;max-width:100%;margin:0;padding:8px 24px;border:0;' + CORTE +
        ';background-color:' + C.carton + ';background-image:' + LUZ + ',var(--pp-fibra);color:' + C.tinta + ';font:800 20px/1.15 ' + FUENTE +
        ';text-align:center;text-decoration:none;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-appearance:none;appearance:none;' + relieve(C.cartonCanto, 4) + '}',
      '.pp-ui-boton__texto{display:block;min-width:0;overflow-wrap:anywhere}',
      '.pp-ui-boton--primario{min-width:120px;padding:8px 30px;background-color:' + C.primario + ';font-size:22px;font-weight:900;' + relieve(C.primarioCanto, 5) + '}',
      '.pp-ui-boton--chico{min-width:48px;min-height:48px;padding:6px 16px;gap:8px;font-size:17px;border-radius:9px 10px 8px 11px/10px 8px 11px 9px}',
      '.pp-ui-boton--icono{padding:6px}',
      '@media (hover:hover){.pp-ui-boton:hover:not(:disabled):not(.is-apagado),.pp-ui-tarjeta--boton:hover:not(:disabled){transform:translate(-1px,-2px)}' +
        '.pp-ui-boton:hover:not(:disabled):not(.is-apagado){' + alzado(C.cartonCanto) + '}' +
        '.pp-ui-boton--primario:hover:not(:disabled):not(.is-apagado){' + alzado(C.primarioCanto) + '}' +
        '.pp-ui-tarjeta--boton:hover:not(:disabled){' + alzado(C.tarjetaCanto) + '}}',
      '.pp-ui-boton.is-encima,.pp-ui-tarjeta--boton.is-encima{transform:translate(-1px,-2px)}',
      '.pp-ui-boton.is-encima{' + alzado(C.cartonCanto) + '}.pp-ui-boton--primario.is-encima{' + alzado(C.primarioCanto) + '}.pp-ui-tarjeta--boton.is-encima{' + alzado(C.tarjetaCanto) + '}',
      /* Pulsado va después del hover y con el mismo peso, para ganarle mientras el puntero sigue encima. */
      '.pp-ui-boton:active:not(:disabled):not(.is-apagado),.pp-ui-boton.is-pulsado,.pp-ui-tarjeta--boton:active:not(:disabled),.pp-ui-tarjeta--boton.is-pulsado{' + HUNDIDO + '}',
      /* El anillo va en :focus::after y se quita con :not(:focus-visible), cada cosa en su regla: un navegador que no
         conozca :focus-visible descarta solo esa regla y se queda con el foco a la vista. */
      '.pp-ui-boton:focus,.pp-ui-boton.is-foco{' + FOCO + '}',
      '.pp-ui-boton:focus::after,.pp-ui-boton.is-foco::after{' + ARO + '}',
      '.pp-ui-boton:focus:not(:focus-visible):not(.is-foco)::after{display:none}',
      '.pp-ui-boton:disabled,.pp-ui-boton.is-apagado{background-color:' + C.apagado + ';background-image:var(--pp-fibra);color:' + C.tintaSuave +
        ';border:2px dashed rgba(94,78,62,.5);box-shadow:none;transform:none;cursor:default}',
      '.pp-ui-boton:disabled .pp-ui-icono,.pp-ui-boton.is-apagado .pp-ui-icono{filter:grayscale(1);opacity:.55}',

      /* ----- Panel: hoja crema pegada con cinta ----- */
      '.pp-ui-panel{position:relative;display:block;max-width:100%;margin:0;padding:26px 22px 22px;border-radius:3px 4px 3px 5px;background-color:' + C.crema +
        ';background-image:var(--pp-fibra);color:' + C.tinta + ';font:400 18px/1.4 ' + FUENTE + ';box-shadow:inset 1px 1px 0 rgba(255,255,255,.6),0 1px 1px rgba(' + S + ',.5),3px 7px 14px rgba(' + S + ',.26)}',
      '.pp-ui-panel__titulo{margin:0 0 12px;font:900 24px/1.15 ' + FUENTE + ';color:' + C.tinta + ';text-wrap:balance;overflow-wrap:anywhere}',
      '.pp-ui-panel__cuerpo{display:block;min-width:0}',
      '.pp-ui-panel__cuerpo>:first-child{margin-top:0}.pp-ui-panel__cuerpo>:last-child{margin-bottom:0}',
      '.pp-ui-cinta{position:absolute;z-index:2;display:block;width:78px;height:23px;border-radius:1px;background-color:rgba(237,224,180,.9);background-image:var(--pp-fibra);box-shadow:1px 1.5px 2px rgba(' + S + ',.3);pointer-events:none}',
      '.pp-ui-cinta--izq{top:-7px;left:-20px;transform:rotate(-37deg)}.pp-ui-cinta--der{top:-7px;right:-20px;transform:rotate(37deg)}',
      '.pp-ui-cinta--arriba{top:-12px;left:50%;margin-left:-39px;transform:rotate(-2.5deg)}',

      /* ----- Barra de acciones: una tira de cartón abajo, con su canto corrugado ----- */
      /* max-width:100vw: si algo desborda la página en un teléfono, la barra no se estira con ella y sus botones no se van de la pantalla. */
      '.pp-ui-barra{position:fixed;left:0;right:0;bottom:0;z-index:20;max-width:100vw;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 14px;' +
        'padding:16px 14px 10px;padding-left:calc(14px + env(safe-area-inset-left,0px));padding-right:calc(14px + env(safe-area-inset-right,0px));padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));' +
        'background-color:' + C.kraftOscuro + ';background-image:var(--pp-fibra);box-shadow:0 -2px 3px rgba(' + S + ',.35),0 -8px 18px rgba(' + S + ',.2)}',
      '.pp-ui-barra::before{content:"";position:absolute;left:0;right:0;top:0;height:6px;background-image:repeating-linear-gradient(90deg,#7A5630 0,#7A5630 1.3px,#C29A62 1.3px,#C29A62 3.2px);box-shadow:0 1px 0 rgba(' + S + ',.25)}',
      '.pp-ui-barra--suelta{position:relative;z-index:auto;border-radius:4px}',

      /* ----- Globo de diálogo ----- */
      '.pp-ui-globo{position:relative;display:inline-block;max-width:min(260px,100%);vertical-align:middle;pointer-events:none}',
      /* Anclado a la escena: E.ancla lo mueve con transform y deja el borde de ese lado pegado al nodo.
         Su ancho tope es parte del de la escena (el % se mide contra ella), no de la ventana. */
      '.pp-ui-globo.pp-ui-globo--anclado{position:absolute;left:0;top:0;z-index:5;width:max-content;max-width:260px;max-width:min(260px,70%)}',
      '.pp-ui-globo--arriba{padding-bottom:13px}.pp-ui-globo--abajo{padding-top:13px}.pp-ui-globo--derecha{padding-left:13px}.pp-ui-globo--izquierda{padding-right:13px}',
      '.pp-ui-globo__hoja{position:relative;display:block;padding:10px 16px;border-radius:16px 18px 15px 19px/18px 15px 19px 16px;background-color:' + C.globo +
        ';background-image:var(--pp-fibra);color:' + C.tinta + ';font:700 18px/1.25 ' + FUENTE + ';text-align:center;box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),0 1px 1px rgba(' + S + ',.5),3px 6px 12px rgba(' + S + ',.26)}',
      /* El globo solo informa: ni él ni nada de dentro recibe toques, que pasan a la pieza de abajo. */
      '.pp-ui-globo__texto{position:relative;z-index:1;display:block;overflow-wrap:anywhere}',
      '.pp-ui-globo__pico{position:absolute;display:block;width:16px;height:16px;border-radius:2px;background-color:' + C.globo + ';transform:rotate(45deg)}',
      '.pp-ui-globo--arriba .pp-ui-globo__pico{left:50%;bottom:-7px;margin-left:-8px;box-shadow:2px 2px 2px rgba(' + S + ',.32)}',
      '.pp-ui-globo--abajo .pp-ui-globo__pico{left:50%;top:-7px;margin-left:-8px;box-shadow:-1px -1px 1px rgba(' + S + ',.22)}',
      '.pp-ui-globo--derecha .pp-ui-globo__pico{left:-7px;top:50%;margin-top:-8px;box-shadow:-1px 1px 1px rgba(' + S + ',.25)}',
      '.pp-ui-globo--izquierda .pp-ui-globo__pico{right:-7px;top:50%;margin-top:-8px;box-shadow:2px -1px 2px rgba(' + S + ',.3)}',

      /* ----- Contador de gemas ----- */
      '.pp-ui-gemas{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:4px 16px 4px 10px;border-radius:22px 24px 21px 23px/23px 21px 24px 22px;background-color:' + C.tarjeta +
        ';background-image:var(--pp-fibra);color:' + C.tinta + ';font:900 20px/1 ' + FUENTE + ';box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),0 1px 1px rgba(' + S + ',.5),2px 4px 8px rgba(' + S + ',.22)}',
      '.pp-ui-gemas__n{display:inline-block;min-width:1ch;text-align:center;font-variant-numeric:tabular-nums}',

      /* ----- Pasos: fichas pegadas (hecho, con chulo), la que toca (más grande) y huecos (por hacer) ----- */
      '.pp-ui-pasos{display:inline-flex;flex-wrap:wrap;align-items:center;gap:9px;min-height:28px;padding:2px;vertical-align:middle}',
      '.pp-ui-pasos__p{position:relative;display:block;flex:0 0 auto;width:20px;height:20px;border-radius:50%;background-color:rgba(' + S + ',.2);box-shadow:inset 2px 2px 3px rgba(' + S + ',.5),inset -1px -1px 0 rgba(255,255,255,.4)}',
      '.pp-ui-pasos__p.is-hecho{background-color:' + C.hecho + ';background-image:' + LUZ + ';box-shadow:inset 1px 1px 0 rgba(255,255,255,.5),1px 1px 0 ' + C.hechoCanto + ',1px 2px 0 ' + C.hechoCanto + ',2px 3px 3px rgba(' + S + ',.45)}',
      '.pp-ui-pasos__p.is-hecho::after{content:"";position:absolute;left:7px;top:3.5px;width:6px;height:10px;border:solid #FFFDF4;border-width:0 2.6px 2.6px 0;transform:rotate(42deg)}',
      '.pp-ui-pasos__p.is-actual{width:26px;height:26px;background-color:' + C.tarjeta + ';background-image:var(--pp-fibra);box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),inset 0 0 0 4px ' + C.primario +
        ',1px 1px 0 ' + C.tarjetaCanto + ',2px 3px 3px rgba(' + S + ',.45)}',

      /* ----- Tarjeta ----- */
      '.pp-ui-tarjeta{position:relative;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:64px;min-height:64px;max-width:100%;margin:0;padding:12px 14px;border:0;' +
        'border-radius:7px 9px 6px 10px/9px 6px 10px 7px;background-color:' + C.tarjeta + ';background-image:var(--pp-fibra);color:' + C.tinta + ';font:700 18px/1.25 ' + FUENTE + ';text-align:center;' +
        'box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),1px 1px 0 ' + C.tarjetaCanto + ',2px 2px 0 ' + C.tarjetaCanto + ',3px 4px 3px rgba(' + S + ',.4),5px 9px 14px rgba(' + S + ',.2)}',
      '.pp-ui-tarjeta--boton{cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-appearance:none;appearance:none}',
      '.pp-ui-tarjeta--boton:focus,.pp-ui-tarjeta--boton.is-foco{' + FOCO + '}',
      '.pp-ui-tarjeta--boton:focus::after,.pp-ui-tarjeta--boton.is-foco::after{' + ARO_TARJETA + '}',
      '.pp-ui-tarjeta--boton:focus:not(:focus-visible):not(.is-foco)::after{display:none}',
      /* Elegida: levantada y con un marco de cartulina. El marco se queda al pasar el puntero y al pulsar. */
      '.pp-ui-tarjeta.is-elegida,.pp-ui-tarjeta--boton.is-elegida:hover:not(:disabled){transform:translateY(-3px);box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),0 0 0 4px ' + C.primario + ',2px 3px 0 4px ' + C.primarioCanto +
        ',5px 9px 6px 3px rgba(' + S + ',.34),9px 16px 22px rgba(' + S + ',.24)}',
      '.pp-ui-tarjeta--boton.is-elegida:active:not(:disabled),.pp-ui-tarjeta--boton.is-elegida.is-pulsado{transform:translateY(2px);box-shadow:inset 1px 1px 0 rgba(255,255,255,.4),0 0 0 4px ' + C.primario + ',0 1px 1px 4px rgba(' + S + ',.5)}',
      '.pp-ui-tarjeta--boton:disabled,.pp-ui-tarjeta.is-apagado{background-color:' + C.apagado + ';color:' + C.tintaSuave + ';box-shadow:none;border:2px dashed rgba(94,78,62,.5);transform:none;cursor:default}',
      /* Elegida y apagada (el reto ya se bloqueó): conserva el marco de cartulina, sin levantarse. Va después de la regla de apagado y pesa más. */
      '.pp-ui-tarjeta--boton.is-elegida:disabled,.pp-ui-tarjeta.is-elegida.is-apagado{transform:none;border-style:solid;box-shadow:0 0 0 4px ' + C.primario + ',2px 3px 0 4px ' + C.primarioCanto + '}',

      /* ----- Rótulo: una tira de cinta de papel cortada en zigzag ----- */
      '.pp-ui-rotulo{display:inline-block;max-width:100%;margin:0;padding:5px 18px;background-color:' + C.cinta + ';background-image:var(--pp-fibra);color:' + C.tinta + ';font:800 16px/1.3 ' + FUENTE +
        ';letter-spacing:.04em;overflow-wrap:anywhere;clip-path:polygon(0 0,100% 0,calc(100% - 5px) 12.5%,100% 25%,calc(100% - 5px) 37.5%,100% 50%,calc(100% - 5px) 62.5%,100% 75%,calc(100% - 5px) 87.5%,100% 100%,' +
        '0 100%,5px 87.5%,0 75%,5px 62.5%,0 50%,5px 37.5%,0 25%,5px 12.5%)}',

      /* ----- La fibra se repite a la mitad de su tamaño: grano fino también en pantallas densas ----- */
      '.pp-ui-panel,.pp-ui-cinta,.pp-ui-barra,.pp-ui-globo__hoja,.pp-ui-gemas,.pp-ui-pasos__p.is-actual,.pp-ui-tarjeta,.pp-ui-rotulo,.pp-ui-boton:disabled,.pp-ui-boton.is-apagado{background-size:96px 48px}',
      '.pp-ui-tablero,.pp-ui-boton{background-size:auto,96px 48px}',

      /* ----- Movimiento: solo si el sistema no pide menos ----- */
      '@keyframes pp-ui-sale{from{opacity:0;scale:.86}to{opacity:1;scale:1}}',
      '@keyframes pp-ui-salta{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}',
      '@media (prefers-reduced-motion:no-preference){' +
        '.pp-ui-boton:not(.pp-ui--quieto),.pp-ui-tarjeta:not(.pp-ui--quieto){transition:transform .09s ease-out,box-shadow .09s ease-out}' +
        '.pp-ui-globo:not(.pp-ui--quieto) .pp-ui-globo__hoja{animation:pp-ui-sale .16s ease-out both}' +
        '.pp-ui-salta{animation:pp-ui-salta .22s ease-out}}',
      '@media (prefers-reduced-motion:reduce){.pp-ui,.pp-ui *{animation:none!important;transition:none!important}}'
    ].join('\n');
  }
  /* Inyecta la hoja la primera vez. Devuelve el <style>. */
  function estilos() {
    var s = doc.getElementById('pp-ui-css');
    if (s) return s;
    s = doc.createElement('style');
    s.id = 'pp-ui-css';
    s.textContent = css();
    (doc.head || doc.documentElement).appendChild(s);
    return s;
  }
  UI.estilos = estilos;

  /* ---------- Componentes ---------- */

  /* PP.ui.tablero({ contenido }): el cartón kraft sobre el que se pega todo lo demás. */
  UI.tablero = function (o) {
    o = o || {};
    estilos();
    return poner(crear('div', 'pp-ui pp-ui-tablero'), o.contenido);
  };

  /* PP.ui.boton({ texto, icono, iconoAlFinal, primario, chico, apagado, nombre, alPulsar })
     icono es un nombre de PP.ui.iconos o un nodo. Sin texto queda cuadrado y necesita `nombre` (su nombre accesible):
     sin los dos, console.warn.
     El elemento trae b.pon(texto) (sin texto, null incluido, vuelve a quedar de solo ícono) y b.apagar(si). */
  UI.boton = function (o) {
    o = o || {};
    estilos();
    var hayTexto = o.texto !== undefined && o.texto !== null && String(o.texto) !== '';
    var b = crear('button', 'pp-ui pp-ui-boton' + (o.primario ? ' pp-ui-boton--primario' : '') + (o.chico ? ' pp-ui-boton--chico' : '') + (hayTexto ? '' : ' pp-ui-boton--icono') + quieto());
    b.type = 'button';
    var ico = null, t = null;
    if (o.icono) ico = esNodo(o.icono) ? o.icono : UI.icono(o.icono, o.chico ? 26 : o.primario ? 34 : 30);
    if (ico && !o.iconoAlFinal) b.appendChild(ico);
    if (hayTexto) { t = crear('span', 'pp-ui-boton__texto', b); t.textContent = String(o.texto); }
    if (ico && o.iconoAlFinal) b.appendChild(ico);
    if (o.nombre) b.setAttribute('aria-label', String(o.nombre));
    /* Sin texto ni nombre el lector de pantalla no tiene qué decir: se avisa al que arma el juego. */
    if (!hayTexto && !o.nombre && window.console && typeof console.warn === 'function') console.warn('PP.ui.boton: un botón sin texto necesita nombre (su nombre accesible).');
    if (o.apagado) b.disabled = true;
    /* Apagado es `disabled`; la clase is-apagado (la de la hoja de estados) tampoco deja pulsar. */
    if (typeof o.alPulsar === 'function') b.addEventListener('click', function (e) { if (!b.disabled && !b.classList.contains('is-apagado')) o.alPulsar(e, b); });
    b.pon = function (texto) {
      var s = texto === undefined || texto === null ? '' : String(texto);
      if (s === '') {                                     /* sin texto vuelve a ser un botón cuadrado de solo ícono */
        if (t) { t.textContent = ''; if (t.parentNode === b) b.removeChild(t); }
        b.classList.add('pp-ui-boton--icono');
        return b;
      }
      if (!t) t = crear('span', 'pp-ui-boton__texto');
      if (t.parentNode !== b) { if (ico && o.iconoAlFinal && ico.parentNode === b) b.insertBefore(t, ico); else b.appendChild(t); }
      b.classList.remove('pp-ui-boton--icono');
      t.textContent = s;
      return b;
    };
    b.apagar = function (si) { b.disabled = si !== false; return b; };
    return b;
  };

  /* PP.ui.panel({ titulo, contenido, cinta }): cinta 'esquinas' (por defecto), 'arriba' o false. Trae p.cuerpo y p.pon(contenido). */
  UI.panel = function (o) {
    o = o || {};
    estilos();
    var p = crear('section', 'pp-ui pp-ui-panel'), cinta = o.cinta === undefined || o.cinta === true ? 'esquinas' : o.cinta;
    if (cinta === 'esquinas') { crear('span', 'pp-ui-cinta pp-ui-cinta--izq', p).setAttribute('aria-hidden', 'true'); crear('span', 'pp-ui-cinta pp-ui-cinta--der', p).setAttribute('aria-hidden', 'true'); }
    else if (cinta === 'arriba') crear('span', 'pp-ui-cinta pp-ui-cinta--arriba', p).setAttribute('aria-hidden', 'true');
    if (o.titulo !== undefined && o.titulo !== null && o.titulo !== '') crear('h2', 'pp-ui-panel__titulo', p).textContent = String(o.titulo);
    p.cuerpo = poner(crear('div', 'pp-ui-panel__cuerpo', p), o.contenido);
    p.pon = function (contenido) { vaciar(p.cuerpo); poner(p.cuerpo, contenido); return p; };
    return p;
  };

  /* Mientras una barra fija está en la página, la raíz lleva scroll-padding-bottom igual a su alto (más el aro de foco):
     así, al recorrer con Tab, el navegador sube lo enfocado por encima de la barra en vez de dejarlo debajo.
     La mira un ResizeObserver, que avisa al ponerla, al quitarla y al cambiar de alto; sin él no se reserva nada. */
  var RESERVA = 12;                     /* px de más: el aro de foco sale 9 px del control */
  var fijas = [], vigiaBarras = null, reservaPrevia = null;
  function reservar() {
    var raiz = doc.documentElement, alto = 0, i, b;
    if (!raiz || !raiz.style) return;
    for (i = 0; i < fijas.length; i++) {
      b = fijas[i];
      if (raiz.contains(b) && b.offsetHeight > alto) alto = b.offsetHeight;
    }
    if (alto > 0) {
      if (reservaPrevia === null) reservaPrevia = raiz.style.scrollPaddingBottom || '';
      raiz.style.scrollPaddingBottom = Math.ceil(alto + RESERVA) + 'px';
    } else if (reservaPrevia !== null) {
      raiz.style.scrollPaddingBottom = reservaPrevia;      /* lo que tuviera la página antes de la primera barra */
      reservaPrevia = null;
    }
  }
  function vigilarBarra(b) {
    if (typeof window.ResizeObserver !== 'function') return;
    try {
      if (!vigiaBarras) vigiaBarras = new window.ResizeObserver(function () { reservar(); });
      vigiaBarras.observe(b);
      fijas.push(b);
    } catch (e) { /* sin vigía: la barra funciona igual, sin reserva */ }
  }

  /* PP.ui.barra({ botones, nombre, fija }): tira fija abajo que respeta el área segura del teléfono.
     botones son elementos o las opciones de PP.ui.boton. Con fija: false queda en el flujo de la página.
     La página deja abajo el espacio de la barra (su alto es barra.offsetHeight). Mientras una barra fija está en la
     página, la raíz lleva scroll-padding-bottom de su alto más 12 px, y al quitarla vuelve el que había: con Tab, lo
     enfocado no queda debajo de la barra (necesita ResizeObserver). */
  UI.barra = function (o) {
    o = o || {};
    estilos();
    var b = crear('div', 'pp-ui pp-ui-barra' + (o.fija === false ? ' pp-ui-barra--suelta' : ''));
    b.setAttribute('role', 'group');
    if (o.nombre) b.setAttribute('aria-label', String(o.nombre));
    b.pon = function (botones) {
      vaciar(b);
      (Array.isArray(botones) ? botones : botones ? [botones] : []).forEach(function (x) {
        if (esNodo(x)) b.appendChild(x); else if (x && typeof x === 'object') b.appendChild(UI.boton(x));
      });
      return b;
    };
    if (o.fija !== false) vigilarBarra(b);
    return b.pon(o.botones);
  };

  var LADOS = { arriba: 1, abajo: 1, izquierda: 1, derecha: 1 };
  var OTRO = { arriba: 'abajo', abajo: 'arriba', izquierda: 'derecha', derecha: 'izquierda' };
  var AIRE = 4;             /* px que se dejan, si caben, entre el globo y el borde de la escena */
  var PICO_MIN = 22;        /* lo más cerca de una esquina de la hoja que llega el pico */
  var ANGOSTO = 110;        /* un globo que se angosta para caber al lado no baja de este ancho */

  /* Globos anclados a un nodo de la escena: si el nodo se va, su globo se va con él. Mira una propiedad por globo
     en los cuadros que ya corren por otra cosa (quitar un nodo pide uno) y no pide cuadros. Sin globos no hay suscripción. */
  var vigilados = [], dejarDeVigilar = null;
  function revisar() {
    for (var i = vigilados.length - 1; i >= 0; i--) if (vigilados[i].nodo.escena !== vigilados[i].E) vigilados[i].g.quitar();
    return false;
  }
  function vigilar(ficha) {
    vigilados.push(ficha);
    if (dejarDeVigilar || !PP.reloj || typeof PP.reloj.alCuadro !== 'function') return;
    try { dejarDeVigilar = PP.reloj.alCuadro(revisar, ((PP.reloj.ORDEN && PP.reloj.ORDEN.escena) || 90) + 5); } catch (e) { dejarDeVigilar = null; }
  }
  function olvidar(ficha) {
    var i = vigilados.indexOf(ficha);
    if (i >= 0) vigilados.splice(i, 1);
    if (vigilados.length || !dejarDeVigilar) return;
    try { dejarDeVigilar(); } catch (e) { /* el reloj ya no está */ }
    dejarDeVigilar = null;
  }
  /* Qué punto del globo (0 a 1) cae en el ancla para que quepa entre 0 y total: 0.5 si ya cabe centrado. */
  function alinear(c, tam, total) {
    var aire = total - tam >= 2 * AIRE ? AIRE : 0, a = 0.5;
    if (!(tam > 0) || tam > total) return 0.5;
    if (c - tam / 2 < aire) a = (c - aire) / tam;
    else if (c + tam / 2 > total - aire) a = 1 - (total - aire - c) / tam;
    return a < 0 ? 0 : a > 1 ? 1 : Math.round(a * 1000) / 1000;
  }

  /* PP.ui.globo(E, nodo, { texto, lado, dx, dy, dentro, capa }): globo de papel anclado a un nodo (o a un punto { x, y }) de la escena
     con E.ancla(nodo, el, { lado, dx, dy, ax, ay, dentro, capa }), que lo deja pegado por fuera de ese lado y lo sigue.
     lado es dónde se pide el globo respecto al nodo: 'arriba' (por defecto), 'abajo', 'izquierda' o 'derecha'; el pico apunta al nodo.
     Si de ese lado no cabe en la escena pasa al contrario y, si tampoco, a los otros dos; después se corre a lo largo del borde
     del nodo (nunca hacia él) hasta quedar dentro, y el pico se queda señalando al nodo. Como último recurso se angosta para
     caber al lado y, si ni así, queda dentro de la escena aunque tape parte de la pieza: nunca desborda la página.
     Se vuelve a acomodar con cada pon(texto), cuando la escena cambia de tamaño y con g.acomodar() (si el juego movió el nodo).
     Con dentro: false se queda del lado pedido y centrado, quepa o no.
     Un nodo lleva un solo globo: el nuevo quita al anterior (queda en nodo.ppGlobo). Si el nodo se quita, su globo se va con él.
     El globo solo informa: no recibe toques, que pasan a lo que tenga debajo.
     Sin escena, sin E.ancla, sin nodo o con una escena ya destruida devuelve el globo suelto, para ponerlo donde se quiera.
     Trae g.pon(texto), g.quitar(), g.acomodar(), g.lado (el lado en que quedó) y g.anclado. */
  UI.globo = function (E, nodo, o) {
    o = o || {};
    estilos();
    var pedido = LADOS.hasOwnProperty(o.lado) ? o.lado : 'arriba', lado = pedido;
    var g = crear('div', 'pp-ui pp-ui-globo pp-ui-globo--' + lado + quieto());
    var hoja = crear('div', 'pp-ui-globo__hoja', g);
    hoja.setAttribute('aria-live', 'polite');
    var pico = crear('i', 'pp-ui-globo__pico', hoja);
    pico.setAttribute('aria-hidden', 'true');
    var t = crear('span', 'pp-ui-globo__texto', hoja);
    var suelta = null;                    /* lo que devuelve E.ancla para soltarlo */
    var vivo = false, ficha = null, dejarTamano = null;
    var puesto = null, ax, ay, forzado = false;     /* cómo está anclado ahora: lado, punto del globo que cae en el ancla y si la escena lo mete a la fuerza */
    t.textContent = o.texto === undefined || o.texto === null ? '' : String(o.texto);

    function soltar(dejar) {
      try { if (typeof suelta === 'function') suelta(dejar); else if (suelta && typeof suelta.quitar === 'function') suelta.quitar(dejar); } catch (e) { /* la escena ya no está */ }
      suelta = null;
    }
    function anclar() {
      puesto = lado;
      suelta = E.ancla(nodo, g, { lado: lado, dx: o.dx || 0, dy: o.dy || 0, ax: ax, ay: ay, dentro: forzado, capa: o.capa });
    }
    function ponLado(l) {
      if (l === lado) return;
      g.classList.remove('pp-ui-globo--' + lado);
      g.classList.add('pp-ui-globo--' + l);
      lado = l;
    }
    /* La caja del nodo (o el punto) y el tamaño de la escena, en px CSS desde la esquina de la escena.
       null si no se puede medir: página sin maquetar, escena oculta o una escena que no sabe pasar a pantalla. */
    function sitio() {
      var marco = g.parentNode, r, c = null, a, b, dx = o.dx || 0, dy = o.dy || 0, real = nodo.escena === E;
      if (!marco || typeof E.aPantalla !== 'function' || !marco.getBoundingClientRect) return null;
      if (!(marco.clientWidth > 0) || !(marco.clientHeight > 0)) return null;
      try {
        r = marco.getBoundingClientRect();
        if (real && typeof nodo.caja === 'function') c = nodo.caja();
        if (c) { a = E.aPantalla(c.x + dx, c.y + dy, nodo.capa); b = E.aPantalla(c.x + c.w + dx, c.y + c.h + dy, nodo.capa); }
        else { a = E.aPantalla((nodo.x || 0) + dx, (nodo.y || 0) + dy, real ? nodo.capa : o.capa); b = a; }
      } catch (e) { return null; }
      if (!r || !a || !b || !isFinite(a.x + a.y + b.x + b.y)) return null;
      return { W: marco.clientWidth, H: marco.clientHeight, x0: a.x - r.left, y0: a.y - r.top, x1: b.x - r.left, y1: b.y - r.top };
    }
    /* Elige el lado en que cabe, lo corre por el eje libre y deja el pico señalando al nodo. Solo lee medidas aquí, nunca por cuadro. */
    function acomodar() {
      if (!vivo) return g;
      if (ficha && nodo.escena !== E) { g.quitar(); return g; }
      if (o.dentro === false) return g;
      /* Mientras se mide, el globo va a la esquina de la escena: uno a medio acomodar no se asoma fuera de la página ni un
         instante (Chrome sigue contando en scrollWidth el desborde de un transform hasta el cuadro siguiente). */
      var tr = g.style.transform, anclo = false;
      g.style.transform = 'none';
      try { anclo = elegir(); } catch (e) { anclo = false; }
      if (!anclo) g.style.transform = tr;
      return g;
    }
    /* Devuelve true si volvió a anclar (y entonces la escena ya escribió el sitio nuevo). */
    function elegir() {
      var s = sitio(), orden, i, l, w = 0, h = 0, vertical, hueco, sobra, elegido = null, mejor = null, mejorSobra = 0, nAx, nAy, nF = false, antes = lado, p;
      if (!s) return false;
      g.style.maxWidth = '';
      orden = [pedido, OTRO[pedido]].concat(pedido === 'arriba' || pedido === 'abajo' ? ['derecha', 'izquierda'] : ['arriba', 'abajo']);
      for (i = 0; i < orden.length; i++) {
        l = orden[i];
        ponLado(l);
        w = g.offsetWidth; h = g.offsetHeight;
        if (!(w > 0) || !(h > 0)) { ponLado(antes); return false; }
        vertical = l === 'arriba' || l === 'abajo';
        hueco = l === 'arriba' ? s.y0 : l === 'abajo' ? s.H - s.y1 : l === 'izquierda' ? s.x0 : s.W - s.x1;
        sobra = hueco - (vertical ? h : w);
        if (sobra >= 0 && (vertical ? w <= s.W : h <= s.H)) { elegido = l; break; }
        if (mejor === null || sobra > mejorSobra) { mejor = l; mejorSobra = sobra; }
      }
      if (!elegido) {
        /* No cabe por ningún lado: se angosta para caber en el costado más ancho... */
        l = s.x0 >= s.W - s.x1 ? 'izquierda' : 'derecha';
        hueco = Math.floor(l === 'izquierda' ? s.x0 : s.W - s.x1);
        if (hueco >= ANGOSTO) {
          ponLado(l);
          g.style.maxWidth = hueco + 'px';
          w = g.offsetWidth; h = g.offsetHeight;
          if (w <= hueco && h <= s.H) elegido = l; else g.style.maxWidth = '';
        }
      }
      if (!elegido) {
        /* ...y si ni así, va del lado donde menos le falta y la escena lo mete dentro, aunque tape parte de la pieza. */
        elegido = mejor || pedido; nF = true;
        ponLado(elegido);
        w = g.offsetWidth; h = g.offsetHeight;
      }
      vertical = elegido === 'arriba' || elegido === 'abajo';
      pico.style.left = ''; pico.style.top = '';
      if (vertical) {
        nAx = alinear((s.x0 + s.x1) / 2, w, s.W); nAy = elegido === 'arriba' ? 1 : 0;
        if (nAx !== 0.5 && w >= 2 * PICO_MIN) { p = nAx * w; pico.style.left = Math.round(p < PICO_MIN ? PICO_MIN : p > w - PICO_MIN ? w - PICO_MIN : p) + 'px'; }
      } else {
        nAy = alinear((s.y0 + s.y1) / 2, h, s.H); nAx = elegido === 'izquierda' ? 1 : 0;
        if (nAy !== 0.5 && h >= 2 * PICO_MIN) { p = nAy * h; pico.style.top = Math.round(p < PICO_MIN ? PICO_MIN : p > h - PICO_MIN ? h - PICO_MIN : p) + 'px'; }
      }
      g.lado = elegido;
      /* Si nada cambió, el ancla que ya tiene sirve. Metido a la fuerza se vuelve a anclar siempre: su sitio depende de su tamaño. */
      if (elegido === puesto && nAx === ax && nAy === ay && nF === forzado && !nF) return false;
      ax = nAx; ay = nAy; forzado = nF;
      soltar(true);                         /* true: la escena deja el elemento en la página mientras se vuelve a anclar */
      anclar();
      return true;
    }

    if (E && typeof E.ancla === 'function' && nodo) {
      try { if (nodo.ppGlobo && nodo.ppGlobo !== g && typeof nodo.ppGlobo.quitar === 'function') nodo.ppGlobo.quitar(); } catch (e) { /* no era un globo */ }
      g.classList.add('pp-ui-globo--anclado');
      try { anclar(); vivo = !!g.parentNode; } catch (e) { vivo = false; }   /* una escena destruida no lo pone en la página: queda suelto */
      if (!vivo) { soltar(); g.classList.remove('pp-ui-globo--anclado'); }
    }
    g.lado = lado;
    g.anclado = vivo;
    g.acomodar = acomodar;
    g.pon = function (texto) {
      t.textContent = texto === undefined || texto === null ? '' : String(texto);
      if (!vivo) return g;
      acomodar();
      if (vivo && typeof E.pedir === 'function') { try { E.pedir(); } catch (e) { /* la escena ya no está */ } }
      return g;
    };
    g.quitar = function () {
      vivo = false; g.anclado = false;
      if (ficha) { olvidar(ficha); ficha = null; }
      if (typeof dejarTamano === 'function') { try { dejarTamano(); } catch (e) { /* la escena ya no está */ } }
      dejarTamano = null;
      soltar();
      try { if (nodo && nodo.ppGlobo === g) nodo.ppGlobo = null; } catch (e2) { /* nodo de solo lectura */ }
      if (g.parentNode) g.parentNode.removeChild(g);
    };
    if (vivo) {
      try { nodo.ppGlobo = g; } catch (e3) { /* nodo de solo lectura: no se recuerda */ }
      if (nodo.escena === E) { ficha = { g: g, E: E, nodo: nodo }; vigilar(ficha); }
      if (typeof E.alCambiarTamano === 'function') { try { dejarTamano = E.alCambiarTamano(acomodar); } catch (e4) { dejarTamano = null; } }
      acomodar();
    }
    return g;
  };

  /* Un entero de cero para arriba. Lo que no es un número (nada, '', true, un objeto) da el valor por defecto en vez de 0. */
  function entero(n, porDefecto) {
    if (n === null || typeof n === 'boolean' || typeof n === 'object' || (typeof n === 'string' && n.replace(/\s+/g, '') === '')) return porDefecto;
    n = Math.round(Number(n));
    return isFinite(n) ? Math.max(0, n) : porDefecto;
  }
  /* PP.ui.gemas({ n, nombre }): una gema de papel y la cuenta. `nombre` es lo que oye el lector de pantalla antes del número. Trae g.pon(n) y g.n. */
  UI.gemas = function (o) {
    o = o || {};
    estilos();
    var g = crear('span', 'pp-ui pp-ui-gemas' + quieto());
    g.setAttribute('role', 'img');
    g.appendChild(UI.icono('gema', 26));
    var b = crear('b', 'pp-ui-gemas__n', g);
    b.setAttribute('aria-hidden', 'true');
    function pinta(n) { g.n = n; b.textContent = String(n); g.setAttribute('aria-label', (o.nombre ? String(o.nombre) + ' ' : '') + n); }
    pinta(entero(o.n, 0));
    g.pon = function (n) { var antes = g.n; pinta(entero(n, g.n)); if (g.n !== antes) saltar(b); return g; };
    return g;
  };

  var PASOS_MAX = 60;       /* más puntos que estos no se distinguen, y un total disparatado no debe llenar la página */
  /* PP.ui.pasos({ total, hecho, nombre, separador }): un punto por paso (60 como mucho); nunca porcentajes ni aciertos.
     Hecho es una ficha pegada con chulo, el que toca es más grande y lo que falta es un hueco. Trae p.pon(hecho) y p.hecho.
     El lector de pantalla oye `nombre hecho separador total`; el separador (' / ' si no se da) llega por parámetro como todo texto. */
  UI.pasos = function (o) {
    o = o || {};
    estilos();
    var total = Math.min(PASOS_MAX, Math.max(1, entero(o.total, 1)));
    var separador = o.separador === undefined || o.separador === null ? ' / ' : String(o.separador);
    var p = crear('span', 'pp-ui pp-ui-pasos'), puntos = [], k;
    p.setAttribute('role', 'img');
    for (k = 0; k < total; k++) { puntos.push(crear('i', 'pp-ui-pasos__p', p)); puntos[k].setAttribute('aria-hidden', 'true'); }
    p.total = total;
    p.pon = function (hecho) {
      var h = Math.min(total, entero(hecho, p.hecho || 0));
      p.hecho = h;
      for (var i = 0; i < total; i++) puntos[i].className = 'pp-ui-pasos__p' + (i < h ? ' is-hecho' : i === h ? ' is-actual' : '');
      p.setAttribute('aria-label', (o.nombre ? String(o.nombre) + ' ' : '') + h + separador + total);
      return p;
    };
    return p.pon(o.hecho);
  };

  /* PP.ui.tarjeta({ contenido, alPulsar, nombre, elegida, apagado }): cartulina clara. Con alPulsar es un <button>; sin él, un <div>.
     Trae t.elegir(si), que además la marca con aria-pressed si es botón, y t.apagar(si), como el botón: apagada no responde
     y se ve apagada (un <div> solo cambia de aspecto). Elegida y apagada conserva su marco. */
  UI.tarjeta = function (o) {
    o = o || {};
    estilos();
    var pulsable = typeof o.alPulsar === 'function';
    var t = crear(pulsable ? 'button' : 'div', 'pp-ui pp-ui-tarjeta' + (pulsable ? ' pp-ui-tarjeta--boton' : '') + quieto());
    if (pulsable) {
      t.type = 'button';
      t.addEventListener('click', function (e) { if (!t.disabled && !t.classList.contains('is-apagado')) o.alPulsar(e, t); });
    }
    t.apagar = function (si) {
      t.apagada = si !== false;
      if (pulsable) t.disabled = t.apagada;
      t.classList[t.apagada ? 'add' : 'remove']('is-apagado');
      return t;
    };
    t.apagada = false;
    if (o.apagado) t.apagar();
    if (o.nombre) t.setAttribute('aria-label', String(o.nombre));
    poner(t, o.contenido);
    t.elegir = function (si) {
      t.elegida = si !== false;
      t.classList[t.elegida ? 'add' : 'remove']('is-elegida');
      if (pulsable) t.setAttribute('aria-pressed', t.elegida ? 'true' : 'false');
      return t;
    };
    t.elegida = false;
    if (o.elegida !== undefined) t.elegir(!!o.elegida);
    return t;
  };

  /* PP.ui.rotulo(texto): una tira de cinta de papel con un texto corto. */
  UI.rotulo = function (texto) {
    estilos();
    var r = crear('p', 'pp-ui pp-ui-rotulo');
    r.textContent = texto === undefined || texto === null ? '' : String(texto);
    return r;
  };

  /* Al cambiar la calidad, los íconos y las texturas que se pidan después salen a la resolución nueva
     (los que ya están puestos se quedan como están). */
  if (PP.calidad && typeof PP.calidad.alCambiar === 'function') {
    try { PP.calidad.alCambiar(function (nivel, anterior, motivo) { if (motivo !== 'movimiento') UI.limpiar(); }); } catch (e) { /* nada */ }
  }
  /* Si la letra carga tarde, los íconos que se pidan después se vuelven a dibujar (hoy ninguno lleva texto). */
  if (typeof PP.alLetra === 'function') {
    try { PP.alLetra(function () { UI.limpiar(); }); } catch (e2) { /* nada */ }
  }
})();
