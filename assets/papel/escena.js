/* ============================================================
   SAMSAN — ESCENA DEL MOTOR DE PAPEL (assets/papel/escena.js)
   Un lienzo único con nodos, capas y cámara. Dibuja solo cuando algo
   cambia, trabaja en unidades lógicas (800 × 450 por defecto) y lleva
   encima un espejo de botones HTML: uno por nodo tocable con nombre,
   para el toque, el teclado, los lectores de pantalla y el verificador.

     var E = PP.escena(contenedor, { ancho: 800, alto: 450, nombre: 'Aldea' });
     var n = E.nodo({ pieza: C.casa(), x: 200, y: 300, toque: true, nombre: 'Casa' });
     n.x = 240; E.pedir();                 // o n.pon({ x: 240 })
     E.capa('lejos', { profundidad: 0.3, z: -1 });
     E.camara.x = 120; E.pedir();

   o.fondo   sin dar: tablero de cartón · false: transparente · '#color' ·
             { color } para el tablero · un objeto con .lienzo (mapa de bits propio)
   o.espejo  false para no crear botones
   o.ajuste  'ancho' (por defecto: ocupa el ancho del contenedor) o 'contener'
             (cabe también en el alto; el contenedor debe tener alto propio)

   Los eventos se escuchan en E.el (el envoltorio): llegan los del lienzo
   y los de los botones. La escena solo crea y coloca los botones; quien
   interpreta toques y teclas es entrada.js. E.nodoDe(boton) da su nodo.
   La rotación no gira la caja de toque: se usa la caja recta que envuelve
   a la pieza girada. Un toque { w, h, dx, dy } no se escala ni se gira.
   Un nodo con escala 0 (o con un valor que no es número) no se dibuja ni se toca.
   Un nodo con dibujar(ctx, n) propio puede traer n.tam = { w, h, cx, cy }
   para tener caja; sin ella no se recorta por la vista. Si trae pieza y
   dibujar, se pinta la pieza y encima el dibujo propio. Si dibujar lanza,
   se avisa una vez en la consola y la escena sigue con los demás nodos.
   La medida de una pieza se guarda: se vuelve a tomar al asignar otro objeto
   a n.pieza o a n.tam. Si se cambió el mismo objeto en sitio (mover las partes
   de un grupo, cambiar tam.w), hay que llamar a n.medir().
   n.alFrente() cambia solo el orden de dibujo; la tabulación sigue por n.orden
   y después por creación.
   La escena no apaga el parallax: quien mueva la cámara por adorno mira
   PP.ajustes.parallax y PP.ajustes.movimiento.
   E.escalaCss son px de maquetado por unidad lógica. Si un ancestro está
   escalado (transform o zoom), E.escalaAncestro dice cuántos px de pantalla
   mide un px de maquetado (1 si no hay escala) y las zonas de toque crecen
   para medir 44 px en pantalla. Ese factor se toma al medir: si la escala del
   ancestro cambia sin que cambie la ventana ni el contenedor, E.reajustar().
   E.vertical: en 'ancho', si el alto del contenedor coincide con el de la escena
   (se lo da ella), manda la orientación de la ventana.
   Un ancla cuyo nodo se quita deja de seguirlo y su elemento se queda donde
   estaba, a la vista: quien la puso llama a soltar() para sacarlo.
   Además del contrato: E.vista(capa), E.dibujarYa(), E.nombrar(texto),
   E.porId(id), E.quitar(n), E.vaciar(), E.el, E.lienzo, E.espejo, E.nodos,
   E.escalaAncestro y n.medir().
   Contrato completo en docs/motor-papel.md (3.5).
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;

  var TOQUE = 44;              /* px CSS mínimos por lado de una zona de toque */
  var CAPA = 'escena';         /* nombre de la capa por defecto */
  var MARGEN = 60;             /* lo más que sobresale una sombra de su pieza (8 + 9·5 + canto) */
  var PIXELES_MAX = 8e6;       /* tope de memoria del lienzo: 8 millones de píxeles (32 MB) */
  var CSS_ID = 'pp-escena-css';
  var CSS = '.pp-escena{position:relative;width:100%;isolation:isolate}' +
    '.pp-escena__lienzo{display:block;width:100%}' +
    '.pp-espejo{position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none}' +
    '.pp-espejo__b{position:absolute;left:0;top:0;display:block;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:8px;' +
      'background:transparent;color:transparent;font:inherit;-webkit-appearance:none;appearance:none;cursor:pointer;pointer-events:auto;' +
      'touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}' +
    '.pp-espejo__b[hidden]{display:none}' +
    /* Foco: anillo oscuro de 4 px entre dos blancos, que se ve sobre papel claro y sobre papel oscuro. */
    '.pp-espejo__b:focus{outline:4px solid #1E1426;outline-offset:3px;box-shadow:0 0 0 3px #FFFFFF,0 0 0 10px #FFFFFF}' +
    '.pp-espejo__b:focus:not(:focus-visible){outline:none;box-shadow:none}' +
    '.pp-ancla{position:absolute;left:0;top:0}';

  /* Lo que se reutiliza en cada cuadro, para no crear objetos. */
  var oDib = { angulo: 0, escala: 1, escalaX: 1, escalaY: 1, alfa: 1, elev: 0 };
  var u0, v0, u1, v1;          /* caja de una pieza suelta (salida de cajaSuelta) */

  function ms() { return window.performance && window.performance.now ? window.performance.now() : Date.now(); }
  function px(t) { var v = parseFloat(t); return v === v ? v : 0; }
  function medio(v) { return Math.round(v * 2) / 2; }
  function arriba(v) { return Math.ceil(v * 2 - 0.001) / 2; }
  /* Un tamaño lógico válido (número o cadena con un número mayor que 0), o 0. */
  function positivo(v) {
    if (typeof v !== 'number' && typeof v !== 'string') return 0;
    v = +v;
    return v > 0 && v < Infinity ? v : 0;
  }
  function enPx(t) { return typeof t === 'string' && /px$/.test(t) ? parseFloat(t) : NaN; }
  /* Ancho (o alto, con vert) de maquetado del contenido de un elemento, sin relleno ni borde. No sale de
     getBoundingClientRect, que mide en pantalla: con un ancestro escalado no sirve para escribir estilos. */
  function interior(el, cs, vert) {
    var v = cs ? enPx(vert ? cs.height : cs.width) : NaN, r;
    var rell = cs ? (vert ? px(cs.paddingTop) + px(cs.paddingBottom) : px(cs.paddingLeft) + px(cs.paddingRight)) : 0;
    var bor = cs ? (vert ? px(cs.borderTopWidth) + px(cs.borderBottomWidth) : px(cs.borderLeftWidth) + px(cs.borderRightWidth)) : 0;
    if (v > 0) return cs.boxSizing === 'border-box' ? v - rell - bor : v;
    v = vert ? el.clientHeight : el.clientWidth;
    if (v > 0) return v - rell;
    r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;   /* sin maquetado (jsdom) o elemento en línea */
    return r ? (vert ? r.height : r.width) - rell - bor : 0;
  }

  /* Caja del dibujo de una pieza suelta, sin el margen de sus sombras (8 + 9·altura + 2). */
  function cajaSuelta(p) {
    var m = 8 + 9 * (p.altura || 2) + 2;
    if (p.ancho <= 2 * m || p.alto <= 2 * m) m = 0;
    u0 = -p.ox + m; v0 = -p.oy + m; u1 = -p.ox + p.ancho - m; v1 = -p.oy + p.alto - m;
  }
  /* Escribe en m = { w, h, cx, cy } la caja de una pieza o grupo. Devuelve false si no se puede medir. */
  function medirPieza(pz, m) {
    var t = pz.tam, r = null, k, q, a, b, c, d, hay = false;
    if (t && t.w > 0 && t.h > 0) { m.w = t.w; m.h = t.h; m.cx = t.cx || 0; m.cy = t.cy || 0; return true; }
    if (!pz.partes && !pz.lienzo) return false;          /* nada que medir (por ejemplo, una pieza hecha sin Canvas) */
    if (typeof PP.medida === 'function') {
      try { r = PP.medida(pz); } catch (e) { r = null; }
      if (r && r.w > 0 && r.h > 0) { m.w = r.w; m.h = r.h; m.cx = r.cx || 0; m.cy = r.cy || 0; return true; }
    }
    if (pz.partes) {
      for (k = 0; k < pz.partes.length; k++) {
        q = pz.partes[k];
        if (!q || !q[0] || !q[0].lienzo) continue;
        cajaSuelta(q[0]);
        u0 += q[1] || 0; u1 += q[1] || 0; v0 += q[2] || 0; v1 += q[2] || 0;
        if (!hay) { a = u0; b = v0; c = u1; d = v1; hay = true; }
        else { if (u0 < a) a = u0; if (v0 < b) b = v0; if (u1 > c) c = u1; if (v1 > d) d = v1; }
      }
      if (!hay) return false;
    } else if (pz.lienzo && pz.ancho > 0 && pz.alto > 0) {
      cajaSuelta(pz); a = u0; b = v0; c = u1; d = v1;
    } else return false;
    m.w = c - a; m.h = d - b; m.cx = (a + c) / 2; m.cy = (b + d) / 2;
    return true;
  }

  function ponerCss(doc) {
    if (doc.getElementById(CSS_ID)) return;
    var s = doc.createElement('style');
    s.id = CSS_ID;
    s.appendChild(doc.createTextNode(CSS));
    (doc.head || doc.documentElement).appendChild(s);
  }

  PP.escena = function (contenedor, o) {
    o = o || {};
    if (!contenedor || !contenedor.appendChild || !PP.reloj) return null;
    var doc = contenedor.ownerDocument || document;
    var lienzo = doc.createElement('canvas');
    var ctx = lienzo.getContext ? lienzo.getContext('2d') : null;
    if (!ctx) return null;                     /* sin Canvas no hay escena, y no se toca la página */

    var E = {};
    var ancho = positivo(o.ancho) || 800, alto = positivo(o.alto) || 450;
    var modo = o.ajuste === 'contener' ? 'contener' : 'ancho';
    var nodos = [], botones = [], anclas = [], oyentes = [];
    var capas = Object.create(null), serie = 0, serieCapa = 0;
    var sucio = true, medirPend = false, destruida = false;
    var cssW = 0, cssH = 0, W = 1, H = 1, kx = 1, ky = 1, escalaCss = 1, dprUsado = 0;
    var escalaAnc = 1, tq = TOQUE;             /* px de pantalla por px de maquetado, y los 44 px de pantalla en px de maquetado */
    var cuadros = 0, dibujados = 0, msUltimo = 0, escrituras = 0;
    var tz = 1, tox = 0, toy = 0;              /* transformación de la capa en curso (salida de transCapa) */
    var cjx = 0, cjy = 0, cjw = 0, cjh = 0;    /* caja en curso: centro y tamaño (salida de cajaDibujo y cajaToqueEn) */
    var rl = 0, rt = 0, rw = 1, rh = 1;        /* caja del lienzo en la ventana (salida de rectLienzo) */
    var CAM0 = { x: 0, y: 0, zoom: 1 };

    /* Fondo: 0 nada, 1 tablero (se hace una vez por tamaño), 2 color, 3 mapa de bits propio. */
    var fondoTipo = 1, fondoColor = null, fondoMapa = null, fondoHecho = false, fondoOp = { dpr: 1, color: undefined };
    if (o.fondo === false) fondoTipo = 0;
    else if (typeof o.fondo === 'string' && o.fondo) { fondoTipo = 2; fondoColor = o.fondo; }   /* '' es «sin fondo dado» */
    else if (o.fondo && o.fondo.lienzo) { fondoTipo = 3; fondoMapa = o.fondo; }
    else if (o.fondo && o.fondo.color) fondoOp.color = o.fondo.color;

    /* ---------- Página: envoltorio, lienzo y espejo ---------- */
    ponerCss(doc);
    var caja = doc.createElement('div');
    caja.className = 'pp-escena';
    lienzo.className = 'pp-escena__lienzo';
    caja.appendChild(lienzo);
    var espejo = null;
    if (o.espejo !== false) {
      espejo = doc.createElement('div');
      espejo.className = 'pp-espejo';
      caja.appendChild(espejo);
    }
    contenedor.appendChild(caja);
    function nombrar(t) {
      if (t) { lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', String(t)); }
      else { lienzo.setAttribute('role', 'presentation'); lienzo.removeAttribute('aria-label'); }
    }
    nombrar(o.nombre);

    /* ---------- Capas y cámara ---------- */
    function nuevaCapa(nombre) {
      var c = { nombre: nombre, profundidad: 1, z: 0, visible: true, escena: E, _s: serieCapa++ };
      capas[nombre] = c;
      return c;
    }
    var capa0 = nuevaCapa(CAPA);
    /* Crea la capa o la cambia. profundidad 1 se mueve con la cámara, 0 queda fija. */
    E.capa = function (nombre, op) {
      nombre = nombre === undefined || nombre === null ? CAPA : String(nombre);
      var c = capas[nombre] || nuevaCapa(nombre);
      if (op) {
        if (op.profundidad !== undefined) c.profundidad = op.profundidad;
        if (op.z !== undefined) c.z = op.z;
        if (op.visible !== undefined) c.visible = op.visible;
      }
      pedir();
      return c;
    };
    function capaDada(c) {
      if (c === undefined || c === null) return capas[CAPA] || capa0;
      if (typeof c === 'object') return typeof c.profundidad === 'number' ? c : capas[c.nombre] || capas[CAPA] || capa0;
      return capas[c] || capas[CAPA] || capa0;
    }
    /* La capa de un nodo. Un nombre que no existe cae en la capa por defecto hasta que la capa se cree. */
    function resolver(n) {
      var nom = n.capa;
      if (nom && typeof nom === 'object') { nom = nom.nombre; n.capa = nom; }
      return (n._c = capas[nom] || capas[CAPA] || capa0);
    }
    function capaDe(n) { var c = n._c; return c && c.nombre === n.capa ? c : resolver(n); }
    /* Pantalla lógica = mundo · tz + (tox, toy). El zoom crece desde el centro de la vista. */
    function transCapa(c) {
      var cam = E.camara || CAM0, p = c.profundidad, z = cam.zoom;
      if (typeof p !== 'number' || p !== p) p = 1;
      if (!(z > 0)) z = 1;
      tz = 1 + (z - 1) * p;
      if (!(tz > 0.001)) tz = 0.001;
      tox = ancho / 2 - ((cam.x || 0) * p + ancho / 2) * tz;
      toy = alto / 2 - ((cam.y || 0) * p + alto / 2) * tz;
    }

    /* ---------- Medidas y cajas ---------- */
    function medidaDe(n) {
      var pz = n.pieza || null, t = n.tam || null, m;
      if (pz !== n._pz || t !== n._tam) {
        n._pz = pz; n._tam = t; m = n._m;
        if (t && t.w > 0 && t.h > 0) { m.w = t.w; m.h = t.h; m.cx = t.cx || 0; m.cy = t.cy || 0; n._hay = true; }
        else n._hay = pz ? medirPieza(pz, m) : false;
        n._r = n._hay ? Math.sqrt(Math.pow(Math.abs(m.cx) + m.w / 2, 2) + Math.pow(Math.abs(m.cy) + m.h / 2, 2)) : 0;
      }
      return n._hay;
    }
    /* Caja del dibujo en unidades de su capa, con escala; girada, la caja recta que la envuelve. */
    function cajaDibujo(n) {
      var m, ex, ey, ox, oy, w, h, ang, co, se;
      if (!medidaDe(n)) return false;
      m = n._m; ex = n.escala * n.escalaX; ey = n.escala * n.escalaY;
      ox = m.cx * ex; oy = m.cy * ey; w = m.w * (ex < 0 ? -ex : ex); h = m.h * (ey < 0 ? -ey : ey);
      ang = n.angulo;
      if (ang) {
        co = Math.cos(ang); se = Math.sin(ang);
        cjx = n.x + ox * co - oy * se; cjy = n.y + ox * se + oy * co;
        if (co < 0) co = -co; if (se < 0) se = -se;
        cjw = w * co + h * se; cjh = w * se + h * co;
      } else { cjx = n.x + ox; cjy = n.y + oy; cjw = w; cjh = h; }
      return true;
    }
    /* Caja de toque: la del dibujo (o la que da n.toque), crecida desde su centro hasta 44 px CSS. z es el zoom de su capa. */
    function cajaToqueEn(n, z) {
      var t = n.toque, min;
      if (!t) return false;
      if (typeof t === 'object' && t.w > 0 && t.h > 0) { cjx = n.x + (t.dx || 0); cjy = n.y + (t.dy || 0); cjw = t.w; cjh = t.h; }
      else if (!cajaDibujo(n)) { cjx = n.x; cjy = n.y; cjw = 0; cjh = 0; }
      min = tq / (escalaCss * z);
      if (!(cjw >= min)) cjw = min;
      if (!(cjh >= min)) cjh = min;
      return true;
    }
    E.cajaToque = function (n, en) {
      if (!n || n.escena !== E) return null;
      transCapa(capaDe(n));
      if (!cajaToqueEn(n, tz)) return null;
      en = en || {};
      en.x = cjx - cjw / 2; en.y = cjy - cjh / 2; en.w = cjw; en.h = cjh;
      return en;
    };

    /* ---------- Nodos ---------- */
    function Nodo(op) {
      var k;
      this.id = 'n' + serie; this.datos = null;
      this.pieza = null; this.dibujar = null;
      this.x = 0; this.y = 0; this.angulo = 0; this.escala = 1; this.escalaX = 1; this.escalaY = 1; this.alfa = 1;
      this.elev = 0;
      this.z = 0; this.capa = CAPA; this.visible = true;
      this.toque = false; this.nombre = ''; this.orden = 0; this.arrastra = false;
      this.casa = null; this.tam = null;
      this.escena = E; this.el = null;
      /* Internos de la escena: serie de dibujo (_s, la cambia alFrente) y de creación (_n, fija: la usa la
         tabulación), capa resuelta, medida de la pieza y estado de su botón. */
      this._s = this._n = serie++; this._c = null; this._err = false;
      this._pz = undefined; this._tam = undefined; this._m = { w: 0, h: 0, cx: 0, cy: 0 }; this._hay = false; this._r = 0;
      this._bx = NaN; this._by = NaN; this._bw = NaN; this._bh = NaN; this._oc = false; this._zi = -1;
      this._nom = undefined; this._idb = undefined; this._arr = null;
      if (op) for (k in op) if (Object.prototype.hasOwnProperty.call(op, k) && k.charAt(0) !== '_' && k !== 'escena' && k !== 'el') this[k] = op[k];
      if (!this.casa) this.casa = { x: this.x, y: this.y };
    }
    Nodo.prototype.pon = function (props) {
      var k;
      if (props) for (k in props) if (Object.prototype.hasOwnProperty.call(props, k)) this[k] = props[k];
      if (this.escena) this.escena.pedir();
      return this;
    };
    Nodo.prototype.quitar = function () { if (this.escena === E) quitarNodo(this); return this; };
    /* La caja del dibujo, { x, y, w, h } en unidades de su capa, o null si la pieza no se puede medir. */
    Nodo.prototype.caja = function (en) {
      if (!cajaDibujo(this)) return null;
      en = en || {};
      en.x = cjx - cjw / 2; en.y = cjy - cjh / 2; en.w = cjw; en.h = cjh;
      return en;
    };
    /* Vuelve a medir la pieza: hace falta si se cambió en sitio el mismo objeto (las partes de un grupo, o n.tam). */
    Nodo.prototype.medir = function () {
      this._pz = undefined; this._tam = undefined;
      if (this.escena === E) pedir();
      return this;
    };
    /* Encima de todo lo de su capa: toma el z más alto que haya en ella y pasa a ser el último de ese z.
       Solo cambia el orden de dibujo: la tabulación del espejo no se mueve. */
    Nodo.prototype.alFrente = function () {
      var i, m, c, z = this.z || 0;
      if (this.escena !== E) return this;
      c = capaDe(this);
      for (i = 0; i < nodos.length; i++) { m = nodos[i]; if (m !== this && capaDe(m) === c && (m.z || 0) > z) z = m.z; }
      this.z = z; this._s = serie++;
      pedir();
      return this;
    };

    E.nodo = function (op) {
      if (destruida) return null;
      var n = new Nodo(op);
      resolver(n);
      nodos.push(n);
      pedir();
      return n;
    };
    function quitarBoton(n) {
      var el = n.el, i;
      if (!el) return;
      i = botones.indexOf(n);
      if (i >= 0) botones.splice(i, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
      el.ppNodo = null; n.el = null;
      escrituras++;
    }
    function quitarNodo(n) {
      var i = nodos.indexOf(n);
      if (i >= 0) nodos.splice(i, 1);
      quitarBoton(n);
      n.escena = null;
      pedir();
    }
    E.quitar = function (n) { if (n && n.escena === E) quitarNodo(n); };
    E.vaciar = function () { while (nodos.length) quitarNodo(nodos[nodos.length - 1]); };
    E.porId = function (id) {
      for (var i = 0; i < nodos.length; i++) if (nodos[i].id === id || String(nodos[i].id) === String(id)) return nodos[i];
      return null;
    };
    /* El nodo de un botón del espejo (o de algo dentro de él). */
    E.nodoDe = function (el) {
      while (el && el !== caja) {
        if (el.ppNodo && el.ppNodo.escena === E) return el.ppNodo;
        el = el.parentNode;
      }
      return null;
    };

    /* ---------- Orden de dibujo: capa, después z, después creación ---------- */
    function cmp(a, b) {
      var ca = a._c, cb = b._c;
      return (ca.z || 0) - (cb.z || 0) || ca._s - cb._s || (a.z || 0) - (b.z || 0) || a._s - b._s;
    }
    /* Resuelve capas y comprueba que la lista siga en orden; solo la reordena si algo lo rompió. */
    function ordenar() {
      var i, n, c, ant = null, mal = false;
      for (i = 0; i < nodos.length; i++) {
        n = nodos[i]; c = n._c;
        if (!c || c.nombre !== n.capa) resolver(n);
        if (ant && !mal && cmp(ant, n) > 0) mal = true;
        ant = n;
      }
      if (mal) nodos.sort(cmp);
    }

    /* ---------- Tamaño ---------- */
    function avisar() {
      for (var i = 0; i < oyentes.length; i++) {
        try { oyentes[i](E); } catch (e) { if (window.console && console.error) console.error(e); }
      }
    }
    function estilo(el) { return window.getComputedStyle ? window.getComputedStyle(el) : null; }
    /* Todo se mide en px de maquetado (los que se escriben en los estilos), no en pantalla: así un ancestro
       con transform: scale o zoom no deforma el lienzo ni corre los botones. */
    function medir() {
      medirPend = false;
      if (destruida) return;
      var cs = estilo(contenedor);
      var wc = interior(contenedor, cs, false), hc = 0, he, w, d, f, nw, nh, r, sx, sy, vertical, cambio;
      if (modo === 'contener') {
        /* El alto propio del contenedor es el que tiene sin la escena dentro: se saca del flujo un instante
           (no se oculta, para no quitarle el foco a un botón). Si no tiene alto propio, da 0. Solo en este modo,
           donde el contenedor debe tener alto propio y por eso no se encoge; si no lo tiene, la página se acorta
           un instante y el navegador puede recortar el scroll: se devuelve a donde estaba. */
        sx = window.pageXOffset || 0; sy = window.pageYOffset || 0;
        caja.style.position = 'absolute';
        hc = interior(contenedor, cs, true);
        caja.style.position = '';
        if (((window.pageXOffset || 0) !== sx || (window.pageYOffset || 0) !== sy) && window.scrollTo) window.scrollTo(sx, sy);
        w = wc;
        if (hc > 0 && hc * ancho / alto < w) w = hc * ancho / alto;
      } else {
        /* La escena ocupa el ancho: basta el ancho del envoltorio, y nada se saca del flujo (la página no salta). */
        w = interior(caja, estilo(caja), false);
        if (!(w > 0)) w = wc;
      }
      if (!(w > 0)) w = ancho;                 /* contenedor oculto: escala 1 hasta que se vea */
      d = PP.dpr();
      nw = w * d; nh = w * alto / ancho * d;
      if (nw * nh > PIXELES_MAX) { f = Math.sqrt(PIXELES_MAX / (nw * nh)); nw *= f; nh *= f; }
      nw = Math.max(1, Math.round(nw)); nh = Math.max(1, Math.round(nh));
      cambio = nw !== W || nh !== H || w !== cssW || d !== dprUsado || ancho !== E.ancho || alto !== E.alto;
      cssW = w; cssH = w * alto / ancho; dprUsado = d;
      if (lienzo.width !== nw) lienzo.width = nw;
      if (lienzo.height !== nh) lienzo.height = nh;
      W = nw; H = nh; kx = W / ancho; ky = H / alto; escalaCss = cssW / ancho;
      lienzo.style.height = cssH + 'px';
      if (modo === 'contener') { caja.style.width = cssW + 'px'; caja.style.margin = '0 auto'; }
      /* Vertical: el contenedor es más alto que ancho. En 'ancho' se mira ya con la escena en su tamaño nuevo:
         si el alto del contenedor es el de la escena (se lo da ella), no dice nada y manda la ventana. */
      if (modo !== 'contener') {
        hc = interior(contenedor, cs, true); he = caja.offsetHeight || 0;
        if (hc - he <= 2 && he - hc <= 2) hc = 0;
      }
      vertical = hc > 0 ? hc > wc : (window.innerHeight || 0) > (window.innerWidth || 0);
      /* Px de pantalla por px de maquetado: 1, salvo que un ancestro esté escalado. Los 44 px de toque son de pantalla. */
      r = lienzo.getBoundingClientRect ? lienzo.getBoundingClientRect() : null;
      f = r && r.width > 0 ? r.width / cssW : 1;
      if (!(f > 0) || (f > 0.99 && f < 1.01)) f = 1;
      if (vertical !== E.vertical || f !== escalaAnc) cambio = true;
      escalaAnc = f; tq = TOQUE / f;
      E.ancho = ancho; E.alto = alto; E.escalaCss = escalaCss; E.escalaAncestro = escalaAnc; E.vertical = !!vertical;
      if (cambio) {
        if (fondoTipo === 1) { fondoMapa = null; fondoHecho = false; }
        sucio = true;
        avisar();
      }
    }
    function pendiente() { if (destruida) return; medirPend = true; PP.reloj.pedir(); }
    /* Cambia el tamaño lógico (una distribución para vertical y otra para horizontal) o solo vuelve a medir. */
    E.reajustar = function (op) {
      if (destruida) return E;
      if (op) {
        ancho = positivo(op.ancho) || ancho;
        alto = positivo(op.alto) || alto;
      }
      medir();
      pedir();
      return E;
    };
    E.alCambiarTamano = function (fn) {
      if (typeof fn !== 'function') return function () {};
      oyentes.push(fn);
      return function () { var i = oyentes.indexOf(fn); if (i >= 0) oyentes.splice(i, 1); };
    };

    /* ---------- Coordenadas ---------- */
    function rectLienzo() {
      var r = lienzo.getBoundingClientRect ? lienzo.getBoundingClientRect() : null;
      if (r && r.width > 0 && r.height > 0) { rl = r.left; rt = r.top; rw = r.width; rh = r.height; return; }
      r = contenedor.getBoundingClientRect ? contenedor.getBoundingClientRect() : null;   /* sin maquetado (jsdom) */
      rl = r ? r.left : 0; rt = r ? r.top : 0; rw = cssW || 1; rh = cssH || 1;
    }
    /* De la ventana (clientX, clientY) a unidades lógicas de una capa (la de por defecto si no se da). */
    E.aLienzo = function (clientX, clientY, capa, en) {
      rectLienzo();
      transCapa(capaDada(capa));
      en = en || {};
      en.x = ((clientX - rl) * ancho / rw - tox) / tz;
      en.y = ((clientY - rt) * alto / rh - toy) / tz;
      return en;
    };
    /* La inversa: de unidades lógicas de una capa a la ventana. */
    E.aPantalla = function (x, y, capa, en) {
      rectLienzo();
      transCapa(capaDada(capa));
      en = en || {};
      en.x = rl + (x * tz + tox) * rw / ancho;
      en.y = rt + (y * tz + toy) * rh / alto;
      return en;
    };
    /* Lo que se ve de una capa, en sus unidades: { x, y, w, h }. */
    E.vista = function (capa, en) {
      transCapa(capaDada(capa));
      en = en || {};
      en.x = -tox / tz; en.y = -toy / tz; en.w = ancho / tz; en.h = alto / tz;
      return en;
    };

    /* ---------- Toque ---------- */
    /* El nodo tocable y visible de más arriba en (x, y), dadas en unidades de la capa por defecto
       (lo que devuelve E.aLienzo sin capa). filtro(n) deja pasar solo los que devuelva true. */
    E.enPunto = function (x, y, filtro) {
      var i, n, c, ultima = null, sx, sy, lx = 0, ly = 0;
      if (destruida) return null;
      ordenar();
      transCapa(capaDada(null));
      sx = x * tz + tox; sy = y * tz + toy;
      for (i = nodos.length - 1; i >= 0; i--) {
        n = nodos[i];
        if (!n.toque || n.visible === false || !(n.alfa > 0)) continue;
        if (!(n.escala * n.escalaX) || !(n.escala * n.escalaY)) continue;   /* escala 0 o NaN: no se dibuja, no se toca */
        c = n._c;
        if (c.visible === false) continue;
        if (c !== ultima) { ultima = c; transCapa(c); lx = (sx - tox) / tz; ly = (sy - toy) / tz; }
        if (!cajaToqueEn(n, tz)) continue;
        /* Comparaciones en positivo: con un NaN en la caja o en el punto, ninguna acierta. */
        if (!(lx >= cjx - cjw / 2 && lx <= cjx + cjw / 2 && ly >= cjy - cjh / 2 && ly <= cjy + cjh / 2)) continue;
        if (!filtro || filtro(n) === true) return n;
      }
      return null;
    };

    /* ---------- Dibujo ---------- */
    function dibujarPieza(pz, n, a, ex, ey) {
      var x = n.x, y = n.y, ang = n.angulo, el = n.elev, partes, i, q;
      if (typeof PP.dibujarElevada === 'function') {
        oDib.angulo = ang || 0; oDib.escala = n.escala; oDib.escalaX = n.escalaX; oDib.escalaY = n.escalaY; oDib.alfa = a; oDib.elev = el > 0 ? (el > 1 ? 1 : el) : 0;
        PP.dibujarElevada(ctx, pz, x, y, oDib);
        return;
      }
      /* Camino propio, mínimo: levantada, la pieza sube un poco y crece hasta 5 %. */
      if (el > 0) { if (el > 1) el = 1; y -= 6 * el; ex *= 1 + 0.05 * el; ey *= 1 + 0.05 * el; }
      partes = pz.partes;
      if (a !== 1) ctx.globalAlpha = a;
      if (!ang && ex === 1 && ey === 1) {
        if (partes) for (i = 0; i < partes.length; i++) { q = partes[i]; PP.dibujar(ctx, q[0], x + q[1], y + q[2]); }
        else if (pz.lienzo) ctx.drawImage(pz.lienzo, x - pz.ox, y - pz.oy, pz.ancho, pz.alto);
        else if (typeof pz.dibujar === 'function') pz.dibujar(ctx, x, y);
      } else {
        ctx.save(); ctx.translate(x, y);
        if (ang) ctx.rotate(ang);
        ctx.scale(ex, ey);
        if (partes) for (i = 0; i < partes.length; i++) { q = partes[i]; PP.dibujar(ctx, q[0], q[1], q[2]); }
        else if (pz.lienzo) ctx.drawImage(pz.lienzo, -pz.ox, -pz.oy, pz.ancho, pz.alto);
        else if (typeof pz.dibujar === 'function') pz.dibujar(ctx, 0, 0);
        ctx.restore();
      }
      if (a !== 1) ctx.globalAlpha = 1;
    }
    /* El dibujo propio de un nodo. Si lanza, se avisa una vez por nodo y la escena sigue: un nodo malo no
       deja el cuadro a medias ni el espejo sin colocar. */
    function dibujarPropio(fn, n, a, ex, ey) {
      ctx.save();
      try {
        ctx.translate(n.x, n.y);
        if (n.angulo) ctx.rotate(n.angulo);
        if (ex !== 1 || ey !== 1) ctx.scale(ex, ey);
        if (a !== 1) ctx.globalAlpha = a;
        fn(ctx, n);
      } catch (e) {
        if (!n._err) { n._err = true; if (window.console && console.error) console.error(e); }
      }
      ctx.restore();
    }
    function hacerFondo() {
      fondoHecho = true;
      fondoOp.dpr = W / cssW;
      fondoMapa = typeof PP.tablero === 'function' ? PP.tablero(cssW, cssH, fondoOp) : null;
    }
    function dibujar() {
      var t0 = ms(), i, n, c, capaAct = null, a, ex, ey, s, r, sx, sy, pz, fn, hechos = 0;
      if (PP.dpr() !== dprUsado) medir();
      ordenar();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      if (fondoTipo === 1) {
        if (!fondoHecho) hacerFondo();
        if (fondoMapa) ctx.drawImage(fondoMapa.lienzo, 0, 0, W, H);
      } else if (fondoTipo === 2) { ctx.fillStyle = fondoColor; ctx.fillRect(0, 0, W, H); }
      else if (fondoTipo === 3) ctx.drawImage(fondoMapa.lienzo, 0, 0, W, H);
      for (i = 0; i < nodos.length; i++) {
        n = nodos[i];
        if (n.visible === false) continue;
        a = n.alfa;
        if (!(a > 0)) continue;
        if (a > 1) a = 1;
        c = n._c;
        if (c.visible === false) continue;
        ex = n.escala * n.escalaX; ey = n.escala * n.escalaY;
        if (!ex || !ey) continue;
        if (c !== capaAct) { capaAct = c; transCapa(c); ctx.setTransform(kx * tz, 0, 0, ky * tz, kx * tox, ky * toy); }
        /* Fuera de la vista no se dibuja: círculo que envuelve a la pieza, su sombra y su giro. */
        if (medidaDe(n)) {
          s = ex < 0 ? -ex : ex; r = ey < 0 ? -ey : ey;
          if (r > s) s = r;
          r = ((n._r + MARGEN) * s + (n.elev > 0 ? 40 * n.elev * s : 0)) * tz;
          sx = n.x * tz + tox; sy = n.y * tz + toy;
          if (sx + r < 0 || sx - r > ancho || sy + r < 0 || sy - r > alto) continue;
        }
        pz = n.pieza;
        if (pz) dibujarPieza(pz, n, a, ex, ey);
        fn = n.dibujar;
        if (typeof fn === 'function') dibujarPropio(fn, n, a, ex, ey);
        hechos++;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      cuadros++; dibujados = hechos; msUltimo = ms() - t0;
    }

    /* ---------- Espejo de botones ---------- */
    function crearBoton(n) {
      var el = doc.createElement('button');
      el.setAttribute('type', 'button');
      el.className = 'pp-espejo__b';
      el.ppNodo = n;
      espejo.appendChild(el);
      botones.push(n);
      n.el = el;
      n._bx = n._by = n._bw = n._bh = NaN; n._oc = false; n._zi = -1; n._nom = undefined; n._idb = undefined; n._arr = null;
      escrituras++;
      return el;
    }
    function cmpTab(a, b) { return (a.orden || 0) - (b.orden || 0) || a._n - b._n; }   /* _n no cambia con alFrente */
    /* El orden de tabulación es el del DOM: por n.orden y después por creación. Solo mueve lo que está fuera de sitio. */
    function ordenarEspejo() {
      var i, el, mal = false, act, hijos;
      for (i = 1; i < botones.length; i++) if (cmpTab(botones[i - 1], botones[i]) > 0) { mal = true; break; }
      if (!mal) return;
      botones.sort(cmpTab);
      act = doc.activeElement; hijos = espejo.childNodes;
      for (i = 0; i < botones.length; i++) {
        el = botones[i].el;
        if (hijos[i] !== el) { espejo.insertBefore(el, hijos[i] || null); escrituras++; }
      }
      if (act && act !== doc.activeElement && act.parentNode === espejo && act.focus) act.focus();
    }
    /* Pone cada botón sobre su caja de toque. Solo escribe en la página lo que cambió. */
    function sincronizar() {
      var i, n, el, j = 0, se, x0, y0, x1, y1, w, h, m, arr, a;
      if (espejo) {
        for (i = 0; i < nodos.length; i++) {
          n = nodos[i];
          if (!n.toque || !n.nombre) { if (n.el) quitarBoton(n); continue; }
          el = n.el || crearBoton(n);
          /* El botón de la pieza de más arriba queda encima: así el toque toma el touch-action correcto. */
          if (n._zi !== j) { el.style.zIndex = j; n._zi = j; }
          j++;
          if (n._nom !== n.nombre) { el.setAttribute('aria-label', String(n.nombre)); n._nom = n.nombre; escrituras++; }
          if (n._idb !== n.id) { el.setAttribute('data-nodo', String(n.id)); n._idb = n.id; escrituras++; }
          arr = !!n.arrastra;
          if (n._arr !== arr) { el.style.touchAction = arr ? 'none' : 'manipulation'; n._arr = arr; escrituras++; }
          se = n.visible !== false && n._c.visible !== false && n.alfa > 0;
          /* Escala 0 o NaN: no se dibuja ni se toca, y su botón se oculta. Si el botón tiene el foco se queda,
             para que una carta que pasa por 0 al voltearse no lo pierda. */
          if (se && (!(n.escala * n.escalaX) || !(n.escala * n.escalaY)) && doc.activeElement !== el) se = false;
          if (se) {
            transCapa(n._c);
            cajaToqueEn(n, tz);
            x0 = ((cjx - cjw / 2) * tz + tox) * escalaCss; x1 = ((cjx + cjw / 2) * tz + tox) * escalaCss;
            y0 = ((cjy - cjh / 2) * tz + toy) * escalaCss; y1 = ((cjy + cjh / 2) * tz + toy) * escalaCss;
            /* Lo que sale del lienzo se recorta; si queda de menos de 44 px, se corre hacia dentro. */
            if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > cssW) x1 = cssW; if (y1 > cssH) y1 = cssH;
            w = x1 - x0; h = y1 - y0;
            if (!(w > 0) || !(h > 0)) se = false;
            else {
              if (w < tq) { m = (x0 + x1) / 2 - tq / 2; if (m > cssW - tq) m = cssW - tq; if (m < 0) m = 0; x0 = m; w = tq; }
              if (h < tq) { m = (y0 + y1) / 2 - tq / 2; if (m > cssH - tq) m = cssH - tq; if (m < 0) m = 0; y0 = m; h = tq; }
            }
          }
          if (!se) { if (!n._oc) { el.hidden = true; n._oc = true; escrituras++; } continue; }
          if (n._oc) { el.hidden = false; n._oc = false; escrituras++; }
          x0 = medio(x0); y0 = medio(y0); w = arriba(w); h = arriba(h);
          if (x0 !== n._bx || y0 !== n._by) { el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)'; n._bx = x0; n._by = y0; escrituras++; }
          if (w !== n._bw || h !== n._bh) { el.style.width = w + 'px'; el.style.height = h + 'px'; n._bw = w; n._bh = h; escrituras++; }
        }
        ordenarEspejo();
      }
      for (i = anclas.length - 1; i >= 0; i--) {
        a = anclas[i];
        if (a.n && a.n.escena !== E) { anclas.splice(i, 1); a.viva = false; continue; }   /* su nodo se fue: se suelta sola */
        colocar(a);
      }
    }

    /* ---------- Anclas: un elemento HTML sobre un nodo o un punto ---------- */
    function colocar(a) {
      var n = a.n, x, y, X, Y, w, h, lado = a.lado;
      transCapa(n ? capaDe(n) : capaDada(a.capa));
      if (n && lado !== 'origen' && cajaDibujo(n)) {
        x = lado === 'izquierda' ? cjx - cjw / 2 : lado === 'derecha' ? cjx + cjw / 2 : cjx;
        y = lado === 'arriba' ? cjy - cjh / 2 : lado === 'abajo' ? cjy + cjh / 2 : cjy;
      } else { x = a.p.x || 0; y = a.p.y || 0; }
      X = ((x + a.dx) * tz + tox) * escalaCss; Y = ((y + a.dy) * tz + toy) * escalaCss;
      if (a.dentro) {
        w = a.el.offsetWidth || 0; h = a.el.offsetHeight || 0;
        if (w > 0 && w <= cssW) { if (X - a.ax * w < 0) X = a.ax * w; else if (X + (1 - a.ax) * w > cssW) X = cssW - (1 - a.ax) * w; }
        if (h > 0 && h <= cssH) { if (Y - a.ay * h < 0) Y = a.ay * h; else if (Y + (1 - a.ay) * h > cssH) Y = cssH - (1 - a.ay) * h; }
      }
      X = medio(X); Y = medio(Y);
      if (X !== a.px || Y !== a.py) {
        a.el.style.transform = 'translate(' + X + 'px,' + Y + 'px) translate(' + (-a.ax * 100) + '%,' + (-a.ay * 100) + '%)';
        a.px = X; a.py = Y; escrituras++;
      }
    }
    /* Pone el elemento sobre un nodo o un punto { x, y } y lo mantiene ahí. Devuelve la función que lo suelta.
       op = { lado: 'centro' | 'arriba' | 'abajo' | 'izquierda' | 'derecha' | 'origen', dx, dy, ax, ay, capa, dentro }
       ax y ay (0 a 1) dicen qué punto del elemento cae en el ancla; por defecto, el que lo deja pegado por fuera del lado. */
    E.ancla = function (obj, el, op) {
      if (destruida || !obj || !el || !el.style) return function () {};
      op = op || {};
      var lado = op.lado || 'centro';
      var a = {
        n: obj.escena === E ? obj : null, p: obj, el: el, lado: lado, dx: op.dx || 0, dy: op.dy || 0, capa: op.capa, dentro: !!op.dentro,
        ax: op.ax !== undefined ? op.ax : lado === 'izquierda' ? 1 : lado === 'derecha' ? 0 : 0.5,
        ay: op.ay !== undefined ? op.ay : lado === 'arriba' ? 1 : lado === 'abajo' ? 0 : 0.5,
        px: NaN, py: NaN, viva: true, suelta: false
      };
      if (el.classList) el.classList.add('pp-ancla'); else el.className += ' pp-ancla';
      if (el.parentNode !== caja) caja.appendChild(el);
      anclas.push(a);
      colocar(a);
      /* soltar(true) deja el elemento donde quedó; sin argumento lo saca de la escena, también si el ancla
         ya se había soltado sola porque su nodo se quitó (viva dice si sigue al nodo; suelta, si ya se llamó). */
      return function (dejar) {
        var i = anclas.indexOf(a);
        if (i >= 0) anclas.splice(i, 1);
        a.viva = false;
        if (a.suelta) return;
        a.suelta = true;
        if (!dejar && el.parentNode === caja) caja.removeChild(el);
      };
    };

    /* ---------- Reloj: un cuadro solo si algo cambió ---------- */
    function pedir() {
      if (destruida) return;
      sucio = true;
      PP.reloj.pedir();
    }
    function alCuadro() {
      if (destruida) return false;
      if (medirPend) medir();
      if (!sucio) return false;
      sucio = false;
      dibujar();
      sincronizar();
      return sucio;                            /* solo si alguien pidió otro mientras se dibujaba */
    }
    E.pedir = pedir;
    /* Dibuja ahora mismo, sin esperar al reloj, si hay algo pendiente. */
    E.dibujarYa = function () { alCuadro(); return E; };
    E.estado = function () {
      return { cuadros: cuadros, dibujados: dibujados, nodos: nodos.length, msUltimo: msUltimo, botones: botones.length, escrituras: escrituras };
    };
    E.nombrar = nombrar;

    /* ---------- Avisos de tamaño, dpr y calidad ---------- */
    var observador = null, mq = null, quitarCalidad = null;
    function alMq() { vigilarDpr(); pendiente(); }
    function soltarMq() {
      if (!mq) return;
      if (mq.removeEventListener) mq.removeEventListener('change', alMq); else if (mq.removeListener) mq.removeListener(alMq);
      mq = null;
    }
    /* devicePixelRatio cambia al pasar la ventana a otra pantalla o al hacer zoom. */
    function vigilarDpr() {
      soltarMq();
      if (!window.matchMedia) return;
      try { mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)'); } catch (e) { mq = null; }
      if (!mq) return;
      if (mq.addEventListener) mq.addEventListener('change', alMq); else if (mq.addListener) mq.addListener(alMq); else mq = null;
    }
    function alCalidad() {
      if (destruida) return;
      if (fondoTipo === 1) { fondoMapa = null; fondoHecho = false; }
      medirPend = true;
      pedir();
    }
    if (typeof window.ResizeObserver === 'function') {
      try { observador = new window.ResizeObserver(pendiente); observador.observe(contenedor); } catch (e) { observador = null; }
    }
    if (window.addEventListener) window.addEventListener('resize', pendiente);
    vigilarDpr();
    if (PP.calidad && typeof PP.calidad.alCambiar === 'function') {
      try { quitarCalidad = PP.calidad.alCambiar(alCalidad); } catch (e) { quitarCalidad = null; }
    }
    /* La letra cargó y el núcleo repintó piezas con texto: volver a medir (un número pudo cambiar de ancho) y redibujar. */
    var quitarLetra = null;
    if (typeof PP.alLetra === 'function') {
      try { quitarLetra = PP.alLetra(function () { var i; if (destruida) return; for (i = 0; i < nodos.length; i++) if (nodos[i].pieza) nodos[i].medir(); pedir(); }); } catch (e) { quitarLetra = null; }
    }

    /* Quita todo: lienzo, espejo, anclas, suscripciones y observadores. */
    E.destruir = function () {
      var i;
      if (destruida) return;
      for (i = 0; i < nodos.length; i++) { if (nodos[i].el) nodos[i].el.ppNodo = null; nodos[i].el = null; nodos[i].escena = null; }
      nodos.length = 0; botones.length = 0; anclas.length = 0; oyentes.length = 0;
      destruida = true;
      E.destruida = true;                      /* anim.js lo mira: lo que animaba a esta escena o a su cámara salta al final y se suelta */
      if (E.camara) E.camara.escena = null;
      PP.reloj.quitar(alCuadro);
      if (observador) { try { observador.disconnect(); } catch (e) { /* nada */ } observador = null; }
      if (window.removeEventListener) window.removeEventListener('resize', pendiente);
      soltarMq();
      if (typeof quitarCalidad === 'function') { try { quitarCalidad(); } catch (e2) { /* nada */ } }
      quitarCalidad = null;
      if (typeof quitarLetra === 'function') { try { quitarLetra(); } catch (e3) { /* nada */ } }
      quitarLetra = null;
      if (caja.parentNode) caja.parentNode.removeChild(caja);
      fondoMapa = null;
      /* un cuadro más aunque el reloj duerma: los módulos que miran E.destruida en su cuadro (partículas, títeres, diorama) sueltan lo suyo ya */
      if (typeof PP.reloj.pedir === 'function') PP.reloj.pedir();
    };

    E.el = caja; E.lienzo = lienzo; E.ctx = ctx; E.espejo = espejo; E.contenedor = contenedor;
    E.nodos = nodos;                           /* en orden de dibujo; solo para leer */
    E.camara = { x: 0, y: 0, zoom: 1, escena: E };
    E.ancho = ancho; E.alto = alto; E.escalaCss = 1; E.escalaAncestro = 1; E.vertical = false; E.destruida = false;

    medir();
    sucio = true;
    PP.reloj.alCuadro(alCuadro, PP.reloj.ORDEN ? PP.reloj.ORDEN.escena : 90);
    return E;
  };
})();
