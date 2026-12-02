/* ============================================================
   SAMSAN — TÍTERES DEL MOTOR DE PAPEL (assets/papel/titere.js)
   Personajes de cartón articulados con broches, como los títeres de papel
   de verdad: partes rígidas que giran en sus pivotes. Nada se deforma.
   Contrato en docs/motor-papel.md, sección 3.8.

     var t = PP.titeres.muneco();                        // el niño de cartón del catálogo ({ escala } si se quiere)
     var n = t.nodo(E, { x: 400, y: 230, escala: 0.6, nombre: 'Paper pal', toque: true });
     t.pose('saluda');                                   // quieto, saluda, celebra, piensa, senala (o señala)
     t.pose('senala', { lado: 'izq', ms: 200 });         // también senalaIzq y senalaDer
     t.ciclo('respira'); t.ciclo('camina'); t.parar();   // respira es de ambiente: sigue debajo de las poses
     var a = PP.titeres.simple(C.animal({ valor: 'dog' }), { mira: 'der' });   // o una función que devuelve la pieza
     a.nodo(E, { x: 120, y: 300 }); a.pose('salta');     // gestos: salta, asiente, niega, late
     var b = PP.titeres.objeto({ pieza: ..., cara: {} }); // un objeto con cara (cara.js): b.cara.expresion('feliz'); b.pose('rueda')
     var m = PP.titeres.muneco({ cara: {} });             // el muñeco con cara viva: m.cara.expresion('curioso')

   UN TÍTERE PROPIO
     var t = PP.titere({
       huesos: { nombre: { padre, x, y, pieza, px, py, z, angulo, suelo } },
       poses:  { nombre: { hueso: angulo | { angulo, x, y, escala, z }, ondas: [...] } | función(o, t) },
       ciclos: { nombre: { ms, cuadros: [pose, pose, ...] | función(fase, t), funcion, ambiente } },
               (funcion: función(fase, t) es lo mismo que cuadros con una función)
       mira:   'der' (por defecto) o 'izq': hacia dónde mira el dibujo en reposo,
       escala: la de su nodo si t.nodo no trae escala (t.escala; sin ella, la de E.nodo)
     });
   - x, y: el pivote respecto al pivote del padre, en reposo (el de un hueso raíz, respecto al origen del nodo).
     pieza: una pieza o un grupo del catálogo, o una función que la devuelve (así se rehace si cambia la calidad).
     px, py: el punto de la pieza que cae en el pivote. z: orden de dibujo. angulo: el de reposo.
     suelo: false para lo que va pegado encima de otro hueso (ojos, nariz): no da sombra al tablero al levantarse.
     dibuja: función(ctx, n, h) en vez de pieza: el hueso se dibuja solo (la cara de cara.js), con el origen en su pivote;
     caja: { w, h, cx, cy } dice cuánto ocupa. No da sombra propia ni se levanta de su padre.
   - Una pose dice a dónde va cada hueso; los que no nombra vuelven a su reposo. El ángulo es el total; x e y son
     un desplazamiento respecto al reposo; z vale mientras dura la pose (si sube, cambia al empezar; si baja, al llegar).
     ondas: vaivenes que salen con la pose y dejan todo donde estaba (PP.anim.onda):
       { hueso, angulo | x | y | escala, ms, forma, vueltas, por, retraso, tras }   tras: true la arranca al llegar la pose
       { nodo: true, elev, ms, forma }                                              sobre el nodo (un saltito lo levanta)
     Una pose que solo trae ondas es un gesto: no mueve los demás huesos. Claves reservadas: ondas, ms, curva.
   - Un ciclo repite hasta t.parar(). Con cuadros pasa de pose en pose; con una función, esta escribe en cada
     cuadro en t.hueso(nombre) (angulo, x, y, escala), que antes vuelven solos al reposo. Hay un ciclo principal
     a la vez. Con ambiente: true el ciclo se suma encima de la pose que haya: su función escribe en da, dx, dy
     (lo que se añade al ángulo y al desplazamiento) y pueden andar varios. Solo con ambiente, el títere pide
     cuadro cuando lo que suma, redondeado a px del lienzo, cambió: respirar quieto no redibuja a 60 por segundo.

   LO QUE DEVUELVE PP.titere
     t.nodo(E, o)        crea su nodo en la escena (o = lo de E.nodo: x, y, escala, capa, nombre, toque, z...).
                         Trae dibujar(ctx, n) propio y n.tam, la caja que cubre todas sus poses y ciclos, y se
                         porta como cualquier nodo: x, y, escala, alfa, elev, escalaX. Un títere tiene un solo
                         nodo: pedir otro quita el anterior. n.titere es el títere. Con toque: true la zona de
                         toque es n.tam (generosa); para una más justa, toque: { w, h, dx, dy } con t.reposo.
                         Al crear el nodo se hacen las capas de sus piezas (si hay sombras vivas).
     t.pose(nombre | pose, { ms, curva, solo, ...lo que lea una pose-función })   -> manejador de PP.anim
                         Por defecto 280 ms y curva 'papel'. solo: true mueve solo los huesos que nombra.
                         Corta el ciclo principal. Una pose que no existe devuelve un manejador ya parado.
     t.ciclo(nombre, { fase, ms })   -> true si arrancó. No arranca sin nodo ni con movimiento reducido.
     t.parar(nombre)     corta ese ciclo; sin nombre, todos los ciclos y lo que se esté animando. Los huesos
                         quedan donde iban (después, t.pose('quieto')).
     t.mirar('izq' | 'der', { ms })  voltea el nodo como una carta (escalaX). Se puede llamar seguido: la meta
                         conserva la magnitud de escalaX que tenía el nodo antes del volteo (no la de a mitad).
     t.espejado()        true si mira volteado; a mitad de un volteo, el lado al que va.
     t.hueso(nombre)     el objeto del hueso, para animarlo a mano con PP.anim (lleva .escena).
     t.donde(nombre, salida)  dónde cae ese hueso en la escena y sus ejes: { x, y, a, b, c, d }; null sin nodo.
     t.tareas()          funciones para PP.precalentar (piezas y capas).   t.refrescar()   t.medir()
     t.estado()          { pose, ciclo, ambiente, nodo }                    t.reposo  t.tam  t.huesos
     t.destruir()        corta todo y quita su nodo. Si la escena se destruye o el nodo se quita sin llamarlo,
                         el títere se suelta solo (en su siguiente cuadro de ciclo o en el siguiente cambio de
                         calidad) y deja de rehacerse; puede volver a ponerse con t.nodo.

   LUZ. La luz viene siempre de arriba a la izquierda aunque un brazo gire media vuelta: con
   PP.ajustes.sombrasVivas, por cada hueso girado (en orden z) se copia su capa de sombra unos px abajo a la
   derecha EN LA PANTALLA (no gira con el hueso) y encima su cara (PP.capas), con el color, el alfa y el
   desplazamiento de PP.dibujarElevada. Así el brazo sigue dando sombra sobre el torso.
   Un hueso que en la pantalla está derecho (hasta 4 grados) se copia con su pieza horneada, que ya trae la luz
   bien puesta: por eso en 'quieto' el muñeco sale idéntico al del catálogo, y cuesta una copia en vez de dos.
   Entre 4 y 16 grados las dos se funden, como hace PP.dibujarElevada al despegar una pieza. Volteado
   (escalaX negativa) o levantado, todo va con sombra viva.
   Con sombrasVivas en false se copia siempre la pieza tal cual: más barato, pero la sombra gira con el hueso.
   El canto del cartón va pintado en la cara y gira con ella en todos los casos.
   Levantado (n.elev), el títere sube y crece como cualquier pieza, y su sombra del tablero se aleja.

   MOVIMIENTO REDUCIDO: las poses saltan al final (PP.anim), los gestos no se ven y los ciclos no arrancan;
   si se reduce a medio ciclo, el ciclo se corta y los huesos vuelven al reposo.
   Sin Canvas no hay piezas ni escena: PP.titere devuelve un títere que no dibuja y t.nodo devuelve null.
   En cada cuadro no se crea memoria: las matrices van en los huesos y el orden se guarda.
   Los lados (izq, der) son los de la pantalla, como en el catálogo.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;

  var ALFA_SOMBRA = 0.46;      /* el alfa de la sombra de PP.dibujarElevada cuando empieza a levantar */
  var SX = 3, SY = 5;          /* su desplazamiento (px por unidad de escala), para una pieza de altura 3 */
  var EL_FUNDE = 0.25;         /* hasta esta altura entra la sombra del tablero */
  var GIRO_0 = 0.07, GIRO_1 = 0.28;   /* seno del giro de un hueso en la pantalla: hasta 4 grados va su pieza horneada; desde 16, la sombra viva */
  var ENTRA = 220;             /* ms en que un ciclo principal toma el mando desde la pose que había */
  var MUESTRAS = 12;           /* fases de cada ciclo que se miran para sacar la caja */
  var MARGEN = 4;
  var DOS_PI = Math.PI * 2;
  var tiene = Object.prototype.hasOwnProperty;
  var conCiclo = [];           /* títeres con algún ciclo andando */
  var conNodo = [];            /* títeres con nodo: se rehacen si cambia la calidad */
  var suscrito = false, oyeCalidad = false;
  var bx0 = 0, by0 = 0, bx1 = 0, by1 = 0;          /* caja en curso (salida de extender) */
  var va = 0, vx = 0, vy = 0, ve = 1, vz = 0;      /* meta de un hueso (salida de valores) */

  function esNum(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }
  function reducido() { return !!PP.ajustes && PP.ajustes.movimiento === false; }
  function avisar(e) { if (window.console && console.error) console.error(e); }
  function suave(f) { return f * f * (3 - 2 * f); }
  /* Un manejador ya parado, con la forma de los de PP.anim. */
  function muerto(completa) {
    if (PP.anim && !completa) return PP.anim.a(null);
    if (PP.anim) return PP.anim.junto([]);
    return { activa: false, completa: !!completa, parar: function () { return this; }, luego: function (fn) { if (typeof fn === 'function') fn(!!completa); return this; } };
  }
  /* ¿Se puede copiar? Una pieza con lienzo o un grupo con alguna parte que lo tenga. */
  function dibujable(pz) {
    var i, q;
    if (!pz) return false;
    if (pz.lienzo) return pz.ancho > 0 && pz.alto > 0;
    if (pz.partes) for (i = 0; i < pz.partes.length; i++) { q = pz.partes[i]; if (q && q[0] && q[0].lienzo) return true; }
    return false;
  }
  function alturaDe(pz) {
    var a = 0, i, q;
    if (!pz.partes) return pz.altura || 2;
    for (i = 0; i < pz.partes.length; i++) { q = pz.partes[i]; if (q && q[0] && (q[0].altura || 2) > a) a = q[0].altura || 2; }
    return a || 2;
  }

  /* ---------- El reloj de los ciclos: una sola suscripción, que duerme cuando no hay ninguno ---------- */
  function tic(dt) {
    var i, hay = false;
    for (i = conCiclo.length - 1; i >= 0; i--) {
      if (conCiclo[i]._paso(dt)) hay = true;
      else conCiclo.splice(i, 1);
    }
    return hay;
  }
  function despertar(T) {
    var R = PP.reloj;
    if (conCiclo.indexOf(T) < 0) conCiclo.push(T);
    if (!suscrito) { suscrito = true; R.alCuadro(tic, R.ORDEN ? R.ORDEN.logica : 20); }
    else R.pedir();
  }
  /* Al cambiar la calidad se rehacen los títeres con nodo; los que perdieron su escena o su nodo
     sin t.destruir solo se sueltan (sin redibujar nada), para no retenerlos ni pagar su costo. */
  function alCalidad() {
    var lista = conNodo.slice(), i;
    for (i = 0; i < lista.length; i++) if (!lista[i]._olvidar()) lista[i].refrescar();
  }
  function conNodoPon(T) {
    if (conNodo.indexOf(T) < 0) conNodo.push(T);
    if (!oyeCalidad && PP.calidad && typeof PP.calidad.alCambiar === 'function') {
      oyeCalidad = true;
      try { PP.calidad.alCambiar(alCalidad); } catch (e) { oyeCalidad = false; }
    }
  }
  function conNodoQuita(T) { var i = conNodo.indexOf(T); if (i >= 0) conNodo.splice(i, 1); }

  /* ============================================================
     PP.titere(def)
     ============================================================ */
  PP.titere = function (def) {
    if (!def || typeof def !== 'object' || !def.huesos || typeof def.huesos !== 'object') return null;
    var T = {}, H = [], porNombre = Object.create(null), poses = Object.create(null), ciclos = Object.create(null);
    var topo, porZ, nodo = null, E = null, destruido = false;
    var cic = null, amb = [];              /* el ciclo principal y los de ambiente que andan: { c, t } */
    var ondasVivas = [];                   /* los vaivenes de la última pose, para cortarlos con la siguiente */
    var zSerie = 0;                        /* cada pose trae la suya: una z pendiente de una pose vieja no se aplica */
    var tam = { w: 1, h: 1, cx: 0, cy: 0 }, reposo = { w: 1, h: 1, cx: 0, cy: 0 };
    var natural = def.mira === 'izq' ? -1 : 1, lado = 1, poseAct = null;
    var magX = 1, giro = null;             /* |escalaX| del nodo (la meta de t.mirar, nunca el valor a mitad del volteo) y el volteo en curso */
    var k, d, h, p, i, c;

    /* ---------- Huesos ---------- */
    for (k in def.huesos) {
      if (!tiene.call(def.huesos, k)) continue;
      d = def.huesos[k];
      if (!d || typeof d !== 'object') return null;
      h = {
        nombre: k, angulo: esNum(d.angulo) ? d.angulo : 0, x: 0, y: 0, escala: 1,
        da: 0, dx: 0, dy: 0,               /* lo que suma un ciclo de ambiente */
        _qx: 0, _qy: 0, _qa: 0,            /* lo mismo en px del lienzo, redondeado, en el último cuadro pedido */
        z: esNum(d.z) ? d.z : 0, escena: null,
        /* Internos: padre, reposo, pieza y su punto de pivote, capas, matriz respecto al nodo y lo guardado al muestrear. */
        _p: null, _n: H.length, _prof: 0, _x0: esNum(d.x) ? d.x : 0, _y0: esNum(d.y) ? d.y : 0, _a0: esNum(d.angulo) ? d.angulo : 0, _z0: esNum(d.z) ? d.z : 0,
        _def: d.pieza, _dib: typeof d.dibuja === 'function' ? d.dibuja : null, _caja: d.caja || null, _pz: null, _px: esNum(d.px) ? d.px : 0, _py: esNum(d.py) ? d.py : 0, _suelo: d.suelo !== false,
        _c: null, _nc: false, _k: 1, _lx: 0, _ly: 0, _lw: 0, _lh: 0, _w: 0, _hh: 0, _cx: 0, _cy: 0,
        _ma: 1, _mb: 0, _mc: 0, _md: 1, _me: 0, _mf: 0,
        _ga: 0, _gx: 0, _gy: 0, _ge: 1,        /* lo guardado mientras se saca la caja */
        _sa: 0, _sx: 0, _sy: 0, _se: 1         /* de dónde salió al arrancar el ciclo principal */
      };
      H.push(h); porNombre[k] = h;
    }
    if (!H.length) return null;
    for (i = 0; i < H.length; i++) {
      h = H[i]; d = def.huesos[h.nombre];
      if (d.padre === undefined || d.padre === null) continue;
      p = porNombre[d.padre];
      if (!p || p === h) return null;                  /* un padre que no existe, o él mismo */
      h._p = p;
    }
    for (i = 0; i < H.length; i++) {
      h = H[i]; p = h._p; c = 0;
      while (p) { if (++c > H.length) return null; p = p._p; }   /* padres en círculo */
      h._prof = c;
    }
    topo = H.slice().sort(function (a, b) { return a._prof - b._prof || a._n - b._n; });   /* los padres primero */
    porZ = H.slice();

    /* ---------- Piezas y capas ---------- */
    function resolver(h) {
      var f = h._def, pz = null, m;
      if (h._dib) {                                      /* se dibuja solo: de su caja solo se usa el tamaño */
        m = h._caja || {};
        h._pz = null; h._c = null; h._nc = true;
        h._w = esNum(m.w) ? m.w : 0; h._hh = esNum(m.h) ? m.h : 0; h._cx = esNum(m.cx) ? m.cx : 0; h._cy = esNum(m.cy) ? m.cy : 0;
        return;
      }
      try { pz = typeof f === 'function' ? f() : f; } catch (e) { avisar(e); pz = null; }
      if (!dibujable(pz)) pz = null;
      h._pz = pz; h._c = null; h._nc = false;
      if (!pz) { h._w = h._hh = 0; return; }
      m = PP.medida(pz);
      h._w = m.w; h._hh = m.h; h._cx = m.cx; h._cy = m.cy;
      h._k = alturaDe(pz) / 3;
    }
    /* Las capas de la pieza de un hueso (cara y sombra). Sin receta no hay: ese hueso va con su pieza tal cual. */
    function capasDe(h) {
      var c = null;
      try { c = typeof PP.capas === 'function' ? PP.capas(h._pz) : null; } catch (e) { c = null; }
      if (!c || !c.cara || !c.sombra) { h._nc = true; return null; }
      h._c = c; h._lx = -h._px - c.ox; h._ly = -h._py - c.oy; h._lw = c.ancho; h._lh = c.alto;
      return c;
    }
    function calentar() {
      var i, h;
      if (PP.ajustes.sombrasVivas === false) return;
      for (i = 0; i < H.length; i++) { h = H[i]; if (h._pz && !h._c && !h._nc) capasDe(h); }
    }

    /* ---------- Matrices y orden (camino de cada cuadro: sin memoria nueva) ---------- */
    /* La matriz de cada hueso respecto al origen del nodo: la del padre por (traslación al pivote, giro, escala). */
    function matrices() {
      var n = topo.length, i, h, p, tx, ty, a, co, si;
      for (i = 0; i < n; i++) {
        h = topo[i]; p = h._p;
        tx = h._x0 + h.x + h.dx; ty = h._y0 + h.y + h.dy; a = h.angulo + h.da;
        if (a) { co = Math.cos(a) * h.escala; si = Math.sin(a) * h.escala; } else { co = h.escala; si = 0; }
        if (p) {
          h._me = p._ma * tx + p._mc * ty + p._me; h._mf = p._mb * tx + p._md * ty + p._mf;
          h._ma = p._ma * co + p._mc * si; h._mb = p._mb * co + p._md * si;
          h._mc = p._mc * co - p._ma * si; h._md = p._md * co - p._mb * si;
        } else { h._me = tx; h._mf = ty; h._ma = co; h._mb = si; h._mc = -si; h._md = co; }
      }
    }
    /* Por z y después por orden de definición. Solo mueve algo si una pose cambió una z. */
    function ordenar() {
      var n = porZ.length, i, j, h;
      for (i = 1; i < n; i++) {
        h = porZ[i]; j = i - 1;
        while (j >= 0 && (porZ[j].z > h.z || (porZ[j].z === h.z && porZ[j]._n > h._n))) { porZ[j + 1] = porZ[j]; j--; }
        porZ[j + 1] = h;
      }
    }
    /* La pieza tal cual, con su sombra horneada. Un grupo va por el núcleo, que lo copia aplanado si ya lo tiene. */
    function copiar(ctx, h) {
      var pz = h._pz, partes = pz.partes, i, q, p;
      if (!partes) { ctx.drawImage(pz.lienzo, -h._px - pz.ox, -h._py - pz.oy, pz.ancho, pz.alto); return; }
      if (typeof PP.dibujarElevada === 'function') { PP.dibujarElevada(ctx, pz, -h._px, -h._py); return; }
      for (i = 0; i < partes.length; i++) {
        q = partes[i]; p = q && q[0];
        if (p && p.lienzo) ctx.drawImage(p.lienzo, q[1] - h._px - p.ox, q[2] - h._py - p.oy, p.ancho, p.alto);
      }
    }

    /* ---------- Dibujo: lo llama la escena con el origen, el giro y la escala del nodo ya puestos ---------- */
    function dibujar(ctx, n) {
      var vivas = PP.ajustes.sombrasVivas !== false, A = ctx.globalAlpha, nz = porZ.length;
      var m = 1, ex = 1, ey = 1, co = 1, si = 0, e = 0, kc = 1, t = 0, cerca = 1, i, h, c, det, ox, oy, ux, uy, gx, gy, wx, wy, v, r;
      if (n) {
        m = n.escala < 0 ? -n.escala : n.escala; ex = n.escala * n.escalaX; ey = n.escala * n.escalaY;
        if (n.angulo) { co = Math.cos(n.angulo); si = Math.sin(n.angulo); }
        e = n.elev > 0 ? (n.elev > 1 ? 1 : n.elev) : 0;
      }
      if (!ex || !ey) return;
      matrices();
      ordenar();
      if (e > 0) {
        /* Levantado: todo el títere sube un poco (en la pantalla) y crece hasta 5 % desde su centro. */
        kc = 1 + 0.05 * e; t = e < EL_FUNDE ? e / EL_FUNDE : 1; cerca = 1 - 0.5 * t;
        wx = -2 * e * m; wy = -6 * e * m;
        ctx.save();
        ctx.translate((wx * co + wy * si) / ex + tam.cx * (1 - kc), (wy * co - wx * si) / ey + tam.cy * (1 - kc));
        ctx.scale(kc, kc);
      }
      if (vivas) {
        /* Un desplazamiento de la pantalla (abajo a la derecha), pasado a las unidades del nodo. */
        ux = (SX * co + SY * si) * m / (ex * kc); uy = (SY * co - SX * si) * m / (ey * kc);
        if (e > 0) {
          /* La sombra del tablero, lejos: una pasada por debajo de todo, con la silueta de cada hueso. */
          wx = (SX + 17 * e) * m; wy = (SY + 31 * e) * m;
          gx = (wx * co + wy * si) / (ex * kc); gy = (wy * co - wx * si) / (ey * kc);
          for (i = 0; i < nz; i++) {
            h = porZ[i];
            if (!h._pz || !h._suelo) continue;
            c = h._c || (h._nc ? null : capasDe(h));
            det = h._ma * h._md - h._mb * h._mc;
            if (!c || !det) continue;
            ctx.save();
            ctx.transform(h._ma, h._mb, h._mc, h._md, h._me, h._mf);
            ctx.globalAlpha = A * t * (ALFA_SOMBRA - 0.2 * e);
            ctx.drawImage(c.sombra, h._lx + (h._md * gx - h._mc * gy) / det, h._ly + (h._ma * gy - h._mb * gx) / det, h._lw, h._lh);
            ctx.restore();
          }
        }
      }
      for (i = 0; i < nz; i++) {
        h = porZ[i];
        if (h._dib) {
          ctx.save();
          ctx.transform(h._ma, h._mb, h._mc, h._md, h._me, h._mf);
          h._dib(ctx, n, h);
          ctx.restore();
          continue;
        }
        if (!h._pz) continue;
        c = vivas ? (h._c || (h._nc ? null : capasDe(h))) : null;
        ctx.save();
        ctx.transform(h._ma, h._mb, h._mc, h._md, h._me, h._mf);
        if (c) {
          /* Cuánto manda la sombra viva (0 a 1): todo si el títere va levantado o volteado; si no, según lo
             girado que esté el hueso en la pantalla. Derecho, su pieza horneada ya trae la luz bien puesta. */
          v = t;
          if (v < 1) {
            if (ex < 0 || ey < 0) v = 1;
            else {
              wx = co * ex * h._ma - si * ey * h._mb; wy = si * ex * h._ma + co * ey * h._mb;
              if (wx <= 0) v = 1;
              else {
                r = (wy < 0 ? -wy : wy) / Math.sqrt(wx * wx + wy * wy);
                r = r <= GIRO_0 ? 0 : r >= GIRO_1 ? 1 : (r - GIRO_0) / (GIRO_1 - GIRO_0);
                if (r > v) v = r;
              }
            }
          }
          if (v < 1) { ctx.globalAlpha = A * (1 - v); copiar(ctx, h); }
          if (v > 0) {
            /* La sombra va con la silueta girada del hueso, pero corrida en la pantalla: el corrimiento se pasa
               a las unidades del hueso con la inversa de su matriz. Encima, la cara. */
            det = h._ma * h._md - h._mb * h._mc;
            if (det) {
              ox = ux * h._k; oy = uy * h._k;
              ctx.globalAlpha = A * v * ALFA_SOMBRA * cerca;
              ctx.drawImage(c.sombra, h._lx + (h._md * ox - h._mc * oy) / det, h._ly + (h._ma * oy - h._mb * ox) / det, h._lw, h._lh);
            }
            ctx.globalAlpha = A;
            ctx.drawImage(c.cara, h._lx, h._ly, h._lw, h._lh);
          }
        } else copiar(ctx, h);
        ctx.restore();
      }
      if (e > 0) ctx.restore();
    }

    /* ---------- Poses ---------- */
    /* Deja en va, vx, vy, ve y vz a dónde va un hueso según lo que diga la pose; lo que no diga, su reposo. */
    function valores(v, h, ambiente) {
      va = ambiente ? 0 : h._a0; vx = 0; vy = 0; ve = 1; vz = h._z0;
      if (typeof v === 'number') { if (esNum(v)) va = v; }
      else if (v && typeof v === 'object') {
        if (esNum(v.angulo)) va = v.angulo;
        if (esNum(v.x)) vx = v.x;
        if (esNum(v.y)) vy = v.y;
        if (esNum(v.escala)) ve = v.escala;
        if (esNum(v.z)) vz = v.z;
      }
    }
    /* La pose por nombre o dada: un objeto, o null. Una pose-función recibe (o, t). */
    function resolverPose(q, o) {
      var r = typeof q === 'string' ? (tiene.call(poses, q) ? poses[q] : null) : q;
      if (typeof r === 'function') { try { r = r(o || {}, T); } catch (e) { avisar(e); r = null; } }
      return r && typeof r === 'object' && !Array.isArray(r) ? r : null;
    }
    function nombraHuesos(q) {
      var k;
      for (k in q) if (tiene.call(q, k) && porNombre[k]) return true;
      return false;
    }
    function aReposo() {
      var i, h;
      for (i = 0; i < H.length; i++) { h = H[i]; h.angulo = h._a0; h.x = 0; h.y = 0; h.escala = 1; }
    }
    function sinAmbiente() {
      var i, h;
      for (i = 0; i < H.length; i++) { h = H[i]; h.da = 0; h.dx = 0; h.dy = 0; }
    }
    function ponerPose(q) {
      var i, h;
      for (i = 0; i < H.length; i++) {
        h = H[i];
        valores(tiene.call(q, h.nombre) ? q[h.nombre] : undefined, h, false);
        h.angulo = va; h.x = vx; h.y = vy; h.escala = ve;
      }
    }
    function pedir() { if (E && typeof E.pedir === 'function' && !E.destruida) E.pedir(); }
    function vivo() { return !destruido && !!nodo && !!E && nodo.escena === E && E.destruida !== true; }
    function cortarOndas() {
      var i;
      for (i = 0; i < ondasVivas.length; i++) if (ondasVivas[i].activa) ondasVivas[i].parar();
      ondasVivas.length = 0;
    }
    /* Saca de la lista los vaivenes que ya acabaron (los gestos sueltos no la vacían). */
    function podarOndas() {
      var i, j = 0;
      for (i = 0; i < ondasVivas.length; i++) if (ondasVivas[i].activa) ondasVivas[j++] = ondasVivas[i];
      ondasVivas.length = j;
    }
    function cortarAnims() {
      var i;
      cortarOndas();
      if (PP.anim) for (i = 0; i < H.length; i++) PP.anim.pararTodo(H[i]);
    }

    T.pose = function (nombre, o) {
      var A = PP.anim, q, ms, curva, solo, lista = [], bajan = null, i, h, od, w, amp, hay, m, serie;
      o = o || {};
      if (destruido) return muerto(false);
      q = resolverPose(nombre, o);
      if (!q) return muerto(false);
      ms = esNum(o.ms) ? Math.max(0, o.ms) : esNum(q.ms) ? Math.max(0, q.ms) : 280;
      curva = o.curva || q.curva || 'papel';
      solo = o.solo === true || (Array.isArray(q.ondas) && !nombraHuesos(q));   /* un gesto (solo ondas) no mueve los demás huesos */
      if (cic) cic = null;                               /* la pose manda sobre el ciclo principal */
      if (!solo) cortarOndas(); else podarOndas();
      serie = ++zSerie;
      for (i = 0; i < H.length; i++) {
        h = H[i];
        if (solo && !tiene.call(q, h.nombre)) continue;
        valores(tiene.call(q, h.nombre) ? q[h.nombre] : undefined, h, false);
        /* La z que sube cambia ya (el brazo pasa por delante desde el principio); la que baja, al llegar. */
        if (vz >= h.z) h.z = vz; else (bajan || (bajan = [])).push(h, vz);
        if (A) lista.push(A.a(h, { angulo: va, x: vx, y: vy, escala: ve }, { ms: ms, curva: curva }));
        else { h.angulo = va; h.x = vx; h.y = vy; h.escala = ve; }
      }
      if (A && Array.isArray(q.ondas)) {
        for (i = 0; i < q.ondas.length; i++) {
          od = q.ondas[i];
          if (!od || typeof od !== 'object') continue;
          w = od.nodo === true ? (vivo() ? nodo : null) : porNombre[od.hueso];
          if (!w) continue;
          amp = {}; hay = false;
          if (od.nodo === true) { if (esNum(od.elev)) { amp.elev = od.elev; hay = true; } }
          else {
            if (esNum(od.angulo)) { amp.angulo = od.angulo; hay = true; }
            if (esNum(od.x)) { amp.x = od.x; hay = true; }
            if (esNum(od.y)) { amp.y = od.y; hay = true; }
            if (esNum(od.escala)) { amp.escala = od.escala; hay = true; }
          }
          if (!hay) continue;
          m = A.onda(w, amp, { ms: od.ms, forma: od.forma, vueltas: od.vueltas, por: od.por === true, fase: od.fase,
            retraso: (esNum(od.retraso) ? od.retraso : 0) + (od.tras === true ? ms : 0), cede: od.nodo === true });
          lista.push(m); ondasVivas.push(m);
        }
      }
      if (typeof nombre === 'string') poseAct = nombre; else if (!solo) poseAct = null;
      pedir();
      m = A ? A.junto(lista) : muerto(true);
      if (bajan) {
        m.luego(function () {
          var j;
          if (serie !== zSerie || destruido) return;     /* ya hay otra pose: sus z mandan */
          for (j = 0; j < bajan.length; j += 2) bajan[j].z = bajan[j + 1];
          pedir();
        });
      }
      return m;
    };

    /* ---------- Ciclos ---------- */
    /* Los cuadros de un ciclo, ya resueltos: por cuadro, cuatro números por hueso (ángulo, x, y, escala). */
    function compilar(c) {
      var out = [], i, j, q, f, h;
      for (i = 0; i < c.cuadros.length; i++) {
        q = resolverPose(c.cuadros[i], {}) || {};
        f = [];
        for (j = 0; j < H.length; j++) {
          h = H[j];
          valores(tiene.call(q, h.nombre) ? q[h.nombre] : undefined, h, c.ambiente);
          f.push(va, vx, vy, ve);
        }
        out.push(f);
      }
      return out;
    }
    /* Un instante de un ciclo: deja los huesos como van en esa fase (0 a 1). Devuelve false si su función falló. */
    function correr(c, fase) {
      var F, n, pos, i, j, f, a, b, h;
      if (c.fn) {
        try { c.fn(fase, T); } catch (e) { avisar(e); return false; }
        return true;
      }
      F = c.comp || (c.comp = compilar(c)); n = F.length;
      pos = fase * n; i = Math.floor(pos); if (i >= n) i = n - 1;
      f = suave(pos - i); a = F[i]; b = F[(i + 1) % n];
      for (j = 0; j < H.length; j++) {
        h = H[j];
        if (c.ambiente) {
          h.da += a[4 * j] + (b[4 * j] - a[4 * j]) * f; h.dx += a[4 * j + 1] + (b[4 * j + 1] - a[4 * j + 1]) * f; h.dy += a[4 * j + 2] + (b[4 * j + 2] - a[4 * j + 2]) * f;
        } else {
          h.angulo = a[4 * j] + (b[4 * j] - a[4 * j]) * f; h.x = a[4 * j + 1] + (b[4 * j + 1] - a[4 * j + 1]) * f;
          h.y = a[4 * j + 2] + (b[4 * j + 2] - a[4 * j + 2]) * f; h.escala = a[4 * j + 3] + (b[4 * j + 3] - a[4 * j + 3]) * f;
        }
      }
      return true;
    }
    function fase(r) { var f = r.t / r.ms + r.f0; return f - Math.floor(f); }
    /* px del lienzo por unidad del títere: lo que mide el lienzo por unidad lógica, por la escala del nodo y el zoom. */
    function pxPorUnidad() {
      var k = E && E.lienzo && E.ancho > 0 ? E.lienzo.width / E.ancho : 1;
      if (nodo && esNum(nodo.escala)) k *= nodo.escala < 0 ? -nodo.escala : nodo.escala;
      if (E && E.camara && esNum(E.camara.zoom) && E.camara.zoom > 0) k *= E.camara.zoom;
      return k;
    }
    /* Un ciclo de ambiente mueve poco (respira: px y medio): pide cuadro solo si lo que suma, redondeado a px del
       lienzo, cambió. El giro cuenta como lo que se corre la punta de la pieza. Sin memoria nueva por cuadro. */
    function ambienteMovio() {
      var k = pxPorUnidad(), i, h, r, qx, qy, qa, movio = false;
      for (i = 0; i < H.length; i++) {
        h = H[i]; r = h._w > h._hh ? h._w : h._hh;
        qx = Math.round(h.dx * k); qy = Math.round(h.dy * k); qa = Math.round(h.da * r * k);
        if (qx !== h._qx || qy !== h._qy || qa !== h._qa) { h._qx = qx; h._qy = qy; h._qa = qa; movio = true; }
      }
      return movio;
    }
    /* Un cuadro de los ciclos de este títere. Devuelve false cuando ya no le queda ninguno. */
    T._paso = function (dt) {
      var i, h, w, r;
      if (!cic && !amb.length) return false;
      if (!vivo()) {                                     /* le quitaron el nodo o la escena: se apaga solo */
        T._olvidar();
        return false;
      }
      if (reducido()) {                                  /* piden menos movimiento a medio ciclo: todo al reposo */
        if (cic) aReposo();
        cic = null; amb.length = 0; sinAmbiente(); pedir();
        return false;
      }
      if (cic) {
        r = cic; r.t += dt;
        aReposo();
        if (!correr(r.c, fase(r))) cic = null;
        else if (r.t < ENTRA) {
          w = suave(r.t / ENTRA);
          for (i = 0; i < H.length; i++) {
            h = H[i];
            h.angulo = h._sa + (h.angulo - h._sa) * w; h.x = h._sx + (h.x - h._sx) * w;
            h.y = h._sy + (h.y - h._sy) * w; h.escala = h._se + (h.escala - h._se) * w;
          }
        }
      }
      if (amb.length) {
        sinAmbiente();
        for (i = amb.length - 1; i >= 0; i--) {
          r = amb[i]; r.t += dt;
          if (!correr(r.c, fase(r))) { amb.splice(i, 1); sinAmbiente(); }
        }
      }
      if (cic || ambienteMovio()) pedir();               /* el ambiente solo, cuando se nota en pantalla */
      return !!(cic || amb.length);
    };
    T.ciclo = function (nombre, o) {
      var c = typeof nombre === 'string' && tiene.call(ciclos, nombre) ? ciclos[nombre] : null, i, h, r;
      o = o || {};
      if (!c || !vivo() || reducido() || !PP.reloj || typeof PP.reloj.alCuadro !== 'function') return false;
      r = { c: c, t: 0, ms: esNum(o.ms) && o.ms > 0 ? o.ms : c.ms, f0: esNum(o.fase) ? o.fase : 0 };
      if (c.ambiente) {
        for (i = 0; i < amb.length; i++) if (amb[i].c === c) return true;      /* ya anda: no se reinicia */
        amb.push(r);
      } else {
        cortarAnims();
        zSerie++;
        for (i = 0; i < H.length; i++) { h = H[i]; h.z = h._z0; h._sa = h.angulo; h._sx = h.x; h._sy = h.y; h._se = h.escala; }
        cic = r; poseAct = null;
      }
      despertar(T);
      return true;
    };
    T.parar = function (nombre) {
      var i;
      if (nombre === undefined) { cic = null; amb.length = 0; sinAmbiente(); cortarAnims(); }
      else {
        if (cic && cic.c.nombre === nombre) cic = null;
        for (i = amb.length - 1; i >= 0; i--) if (amb[i].c.nombre === nombre) amb.splice(i, 1);
        if (!amb.length) sinAmbiente();
      }
      pedir();
      return T;
    };

    /* ---------- Caja: lo que ocupa en el reposo y en todas sus poses y ciclos ---------- */
    function extender() {
      var i, j, h, x, y, X, Y;
      matrices();
      for (i = 0; i < H.length; i++) {
        h = H[i];
        if (!h._pz && !h._dib) continue;
        for (j = 0; j < 4; j++) {
          x = h._cx - h._px + (j & 1 ? h._w / 2 : -h._w / 2); y = h._cy - h._py + (j & 2 ? h._hh / 2 : -h._hh / 2);
          X = h._ma * x + h._mc * y + h._me; Y = h._mb * x + h._md * y + h._mf;
          if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y;
        }
      }
    }
    /* Suma (signo 1) o resta (signo -1) a los huesos lo más lejos que los llevan los vaivenes de una pose. */
    function ponerOndas(q, signo) {
      var i, od, h;
      for (i = 0; i < q.ondas.length; i++) {
        od = q.ondas[i]; h = od && od.nodo !== true ? porNombre[od.hueso] : null;
        if (!h) continue;
        if (esNum(od.angulo)) h.angulo += signo * od.angulo;
        if (esNum(od.x)) h.x += signo * od.x;
        if (esNum(od.y)) h.y += signo * od.y;
        if (esNum(od.escala)) h.escala = od.por === true ? h.escala * (1 + signo * od.escala) : h.escala + signo * od.escala;
      }
    }
    function medir() {
      var i, h, k, q, c, j, hay = false;
      for (i = 0; i < H.length; i++) {
        h = H[i]; if (h._pz || h._dib) hay = true;
        h._ga = h.angulo; h._gx = h.x; h._gy = h.y; h._ge = h.escala;
      }
      /* Lo de ambiente queda en cero: si hay un ciclo de ambiente andando, lo vuelve a poner en el cuadro siguiente. */
      sinAmbiente(); aReposo();
      bx0 = by0 = 1e9; bx1 = by1 = -1e9;
      extender();
      if (hay) { reposo.w = bx1 - bx0; reposo.h = by1 - by0; reposo.cx = (bx0 + bx1) / 2; reposo.cy = (by0 + by1) / 2; }
      else { reposo.w = 1; reposo.h = 1; reposo.cx = 0; reposo.cy = 0; }
      for (k in poses) {
        q = resolverPose(k, {});
        if (!q) continue;
        ponerPose(q); extender();
        if (Array.isArray(q.ondas)) { ponerOndas(q, 1); extender(); ponerPose(q); ponerOndas(q, -1); extender(); }
      }
      for (k in ciclos) {
        c = ciclos[k];
        for (j = 0; j < MUESTRAS; j++) { aReposo(); sinAmbiente(); if (!correr(c, j / MUESTRAS)) break; extender(); }
      }
      sinAmbiente();
      for (i = 0; i < H.length; i++) { h = H[i]; h.angulo = h._ga; h.x = h._gx; h.y = h._gy; h.escala = h._ge; }
      if (hay) {
        tam.w = Math.ceil(bx1 - bx0) + 2 * MARGEN; tam.h = Math.ceil(by1 - by0) + 2 * MARGEN;
        tam.cx = (bx0 + bx1) / 2; tam.cy = (by0 + by1) / 2;
      } else { tam.w = 1; tam.h = 1; tam.cx = 0; tam.cy = 0; }
    }
    /* Vuelve a sacar la caja (si se cambiaron poses o piezas a mano) y avisa a la escena. */
    T.medir = function () {
      medir();
      if (vivo() && typeof nodo.medir === 'function') nodo.medir();
      return T;
    };

    /* ---------- Nodo ---------- */
    function soltarNodo() {
      var n = nodo, i;
      cic = null; amb.length = 0; sinAmbiente(); cortarAnims();
      nodo = null; E = null;
      for (i = 0; i < H.length; i++) H[i].escena = null;
      conNodoQuita(T);
      if (n) { n.titere = null; if (n.escena && typeof n.quitar === 'function') n.quitar(); }
    }
    /* Si su nodo o su escena ya no existen (se quitaron sin t.destruir), suelta todo sin tocar la escena
       muerta y sale de la lista de calidad. Devuelve true si lo soltó. Lo usan el reloj y alCalidad. */
    T._olvidar = function () {
      var i;
      if (vivo()) return false;
      cic = null; amb.length = 0; sinAmbiente(); cortarAnims();
      if (nodo) nodo.titere = null;
      nodo = null; E = null;
      for (i = 0; i < H.length; i++) H[i].escena = null;
      conNodoQuita(T);
      return true;
    };
    T._ondas = function () { return ondasVivas.length; };      /* para las pruebas */
    T.nodo = function (escena, o) {
      var op = {}, k, i, n;
      if (destruido || !escena || typeof escena.nodo !== 'function') return null;
      if (nodo) soltarNodo();
      if (o) for (k in o) if (tiene.call(o, k)) op[k] = o[k];
      op.dibujar = dibujar;
      if (!op.tam) op.tam = tam;
      if (op.escala === undefined && esNum(T.escala)) op.escala = T.escala;
      if (op.escalaX === undefined) op.escalaX = lado;
      else if (esNum(op.escalaX) && op.escalaX) lado = op.escalaX < 0 ? -1 : 1;
      giro = null;                                       /* la magnitud la toma t.mirar del nodo nuevo */
      n = escena.nodo(op);
      if (!n) return null;
      n.titere = T;
      nodo = n; E = escena;
      for (i = 0; i < H.length; i++) H[i].escena = escena;
      calentar();                                        /* las capas, antes del primer cuadro */
      conNodoPon(T);
      return n;
    };
    /* Voltea el nodo como una carta para que mire al otro lado. */
    T.mirar = function (hacia, o) {
      var s = hacia === 'izq' || hacia === -1 ? -1 : 1, ms = o && esNum(o.ms) ? o.ms : 160, v;
      s *= natural; lado = s;
      if (!vivo()) return muerto(false);
      /* Sin volteo en curso, lo que tenga el nodo es la magnitud (alguien pudo cambiarla a mano);
         a mitad de un volteo vale la guardada: el valor que se ve es una fracción. */
      if (!(giro && giro.activa) && esNum(nodo.escalaX) && nodo.escalaX) magX = nodo.escalaX < 0 ? -nodo.escalaX : nodo.escalaX;
      v = magX;
      if (!PP.anim) { nodo.escalaX = s * v; pedir(); return muerto(true); }
      if (!(ms > 0)) { nodo.escalaX = s * v; pedir(); }
      giro = PP.anim.a(nodo, { escalaX: s * v }, { ms: ms > 0 ? ms : 0, curva: 'suave' });
      return giro;
    };
    /* A mitad de un volteo, el lado pedido (su destino); si no, el que tiene el nodo (también si lo cambiaron a mano). */
    T.espejado = function () {
      if (!vivo() || (giro && giro.activa) || !esNum(nodo.escalaX) || !nodo.escalaX) return lado < 0;
      return nodo.escalaX < 0;
    };
    T.hueso = function (nombre) { return porNombre[nombre] || null; };
    /* El pivote del hueso en la escena y la matriz que pasa de sus unidades a las de la escena. Con salida no crea memoria. */
    T.donde = function (nombre, salida) {
      var h = porNombre[nombre], r = salida || {}, ex, ey, co, si;
      if (!h || !vivo()) return null;
      matrices();
      ex = nodo.escala * nodo.escalaX; ey = nodo.escala * nodo.escalaY;
      co = nodo.angulo ? Math.cos(nodo.angulo) : 1; si = nodo.angulo ? Math.sin(nodo.angulo) : 0;
      r.a = co * ex * h._ma - si * ey * h._mb; r.b = si * ex * h._ma + co * ey * h._mb;
      r.c = co * ex * h._mc - si * ey * h._md; r.d = si * ex * h._mc + co * ey * h._md;
      r.x = nodo.x + co * ex * h._me - si * ey * h._mf; r.y = nodo.y + si * ex * h._me + co * ey * h._mf;
      return r;
    };
    /* Funciones para PP.precalentar: dibujan las piezas y sus capas por tandas, antes de crear el nodo. */
    T.tareas = function () {
      var out = [], i;
      function una(h) { return function () { if (!h._pz) resolver(h); if (h._pz && PP.ajustes.sombrasVivas !== false && !h._c && !h._nc) capasDe(h); }; }
      for (i = 0; i < H.length; i++) out.push(una(H[i]));
      return out;
    };
    /* Vuelve a pedir las piezas dadas como función (tras un cambio de calidad cambian de resolución) y sus capas. */
    T.refrescar = function () {
      var i;
      if (destruido) return T;
      for (i = 0; i < H.length; i++) {
        if (typeof H[i]._def === 'function' || H[i]._dib || !H[i]._pz) resolver(H[i]);
        else { H[i]._c = null; H[i]._nc = false; }
      }
      medir();
      if (vivo()) { calentar(); if (typeof nodo.medir === 'function') nodo.medir(); }
      pedir();
      return T;
    };
    T.estado = function () {
      var a = [], i;
      for (i = 0; i < amb.length; i++) a.push(amb[i].c.nombre);
      return { pose: poseAct, ciclo: cic ? cic.c.nombre : null, ambiente: a, nodo: vivo(), huesos: H.length };
    };
    T.destruir = function () {
      var j;
      if (destruido) return;
      soltarNodo();
      destruido = true;
      j = conCiclo.indexOf(T);
      if (j >= 0) conCiclo.splice(j, 1);
    };

    /* ---------- Poses y ciclos de la definición ---------- */
    if (def.poses && typeof def.poses === 'object') for (k in def.poses) if (tiene.call(def.poses, k)) poses[k] = def.poses[k];
    if (!poses.quieto) poses.quieto = {};
    if (def.ciclos && typeof def.ciclos === 'object') {
      for (k in def.ciclos) {
        if (!tiene.call(def.ciclos, k)) continue;
        c = def.ciclos[k];
        if (!c || typeof c !== 'object') continue;
        p = typeof c.cuadros === 'function' ? c.cuadros : typeof c.funcion === 'function' ? c.funcion : null;
        d = !p && Array.isArray(c.cuadros) && c.cuadros.length ? c.cuadros : null;
        if (!p && !d) continue;
        ciclos[k] = { nombre: k, ms: esNum(c.ms) && c.ms > 0 ? c.ms : 1000, fn: p, cuadros: d, comp: null, ambiente: c.ambiente === true };
      }
    }
    T.huesos = porNombre; T.tam = tam; T.reposo = reposo; T.poses = poses; T.ciclos = ciclos;
    T.escala = esNum(def.escala) ? def.escala : undefined;
    for (i = 0; i < H.length; i++) resolver(H[i]);
    ordenar();
    medir();
    return T;
  };

  /* ============================================================
     PP.titeres: los que ya vienen armados
     ============================================================ */
  var TT = PP.titeres = {};

  /* ---------- El niño de cartón del catálogo (C.parteCuerpo), articulado ----------
     En 'quieto' cada pieza cae exactamente donde la pone C.muneco(): el origen del nodo es el del muñeco.
     Pivotes: el torso es la raíz (gira en la cintura); la cabeza, en el cuello, lleva orejas, ojos, nariz y
     boca; los brazos giran en el hombro y llevan la mano, que gira en la muñeca; las piernas giran en la
     cadera y llevan el pie. Las piezas son rígidas: el brazo no tiene codo. */
  function senala(o, t) {
    var izq = o && (o.lado === 'izq' || o.lado === -1);
    if (t && t.espejado()) izq = !izq;                  /* el lado es el de la pantalla, también con el nodo volteado */
    return izq ? { brazoIzq: 1.72, cabeza: -0.05 } : { brazoDer: -1.72, cabeza: 0.05 };
  }
  /* Marcha en el sitio: un pie y después el otro, el brazo contrario se abre y el cuerpo sube y se mece un poco. */
  function camina(f, t) {
    var s = Math.sin(DOS_PI * f), izq = s > 0 ? s : 0, der = s < 0 ? -s : 0, H = t.huesos, h;
    h = H.torso; h.y = -6 * (izq + der); h.angulo = 0.035 * s;
    h = H.cabeza; h.angulo = -0.03 * s;
    h = H.piernaIzq; h.angulo = 0.26 * izq; h.y = -7 * izq;
    H.pieIzq.angulo = -0.26 * izq;                      /* el pie sigue plano */
    h = H.piernaDer; h.angulo = -0.26 * der; h.y = -7 * der;
    H.pieDer.angulo = 0.26 * der;
    H.brazoDer.angulo = -0.3 * izq; H.manoDer.angulo = -0.18 * izq;
    H.brazoIzq.angulo = 0.3 * der; H.manoIzq.angulo = 0.18 * der;
  }
  /* Respira: casi no se ve. El pecho sube un poco más de un px, los pies no se despegan del suelo. */
  function respira(f, t) {
    var s = (1 - Math.cos(DOS_PI * f)) / 2, H = t.huesos;
    H.torso.dy += -1.6 * s; H.cabeza.dy += -0.8 * s;
    H.piernaIzq.dy += 1.6 * s; H.piernaDer.dy += 1.6 * s;
    H.brazoIzq.da += 0.012 * s; H.brazoDer.da += -0.012 * s;
  }
  TT.muneco = function (o) {
    var C = PP.catalogo;
    o = o || {};
    if (!C || typeof C.parteCuerpo !== 'function') return null;
    function parte(valor, lado) { return function () { return C.parteCuerpo({ valor: valor, lado: lado }); }; }
    var poses = {
      quieto: {},
      /* Un brazo arriba y afuera; al llegar, el brazo y la mano se mecen. */
      saluda: { brazoDer: -2.3, manoDer: -0.15, cabeza: 0.05, ondas: [
        { hueso: 'brazoDer', angulo: 0.2, ms: 1100, vueltas: 3, tras: true },
        { hueso: 'manoDer', angulo: 0.4, ms: 1100, vueltas: 3, tras: true }] },
      /* Los dos brazos arriba y un saltito, que lo despega del tablero. */
      celebra: { brazoIzq: 2.35, brazoDer: -2.35, ondas: [
        { hueso: 'torso', y: -34, ms: 440, forma: 'salto' },
        { nodo: true, elev: 0.4, ms: 440, forma: 'salto' }] },
      /* La cabeza ladeada y una mano en la barbilla, sin tapar la boca (decisión de Rafael, 2 dic 2026). El brazo es
         rígido: cruza por delante del cuello. */
      piensa: { cabeza: 0.07, brazoIzq: { angulo: -1.8, z: 16 }, manoIzq: { angulo: -0.2, z: 17 } },
      senalaIzq: { brazoIzq: 1.72, cabeza: -0.05 },
      senalaDer: { brazoDer: -1.72, cabeza: 0.05 },
      senala: senala
    };
    poses['señala'] = senala;
    var cara = o.cara && typeof PP.cara === 'function' ? PP.cara(o.cara === true ? {} : o.cara) : null;
    var huesos = {
        torso:     { x: 0, y: 70, pieza: parte('torso', 'izq'), px: 0, py: 34, z: 5 },
        piernaIzq: { padre: 'torso', x: -24, y: 18, pieza: parte('pierna', 'izq'), px: 0, py: -30, z: 1 },
        piernaDer: { padre: 'torso', x: 24, y: 18, pieza: parte('pierna', 'der'), px: 0, py: -30, z: 2 },
        pieIzq:    { padre: 'piernaIzq', x: -4, y: 72, pieza: parte('pie', 'izq'), px: 4, py: -18, z: 3 },
        pieDer:    { padre: 'piernaDer', x: 4, y: 72, pieza: parte('pie', 'der'), px: -4, py: -18, z: 4 },
        brazoIzq:  { padre: 'torso', x: -72, y: -64, pieza: parte('brazo', 'izq'), px: 0, py: -30, z: 6 },
        brazoDer:  { padre: 'torso', x: 72, y: -64, pieza: parte('brazo', 'der'), px: 0, py: -30, z: 7 },
        manoIzq:   { padre: 'brazoIzq', x: -4, y: 80, pieza: parte('mano', 'izq'), px: 0, py: -18, z: 8 },
        manoDer:   { padre: 'brazoDer', x: 4, y: 80, pieza: parte('mano', 'der'), px: 0, py: -18, z: 9 },
        cabeza:    { padre: 'torso', x: 2, y: -82, pieza: parte('cabeza', 'izq'), px: 0, py: 102, z: 10 },
        orejaIzq:  { padre: 'cabeza', x: -106, y: -106, pieza: parte('oreja', 'izq'), z: 11 },
        orejaDer:  { padre: 'cabeza', x: 102, y: -106, pieza: parte('oreja', 'der'), z: 12 },
        ojos:      { padre: 'cabeza', x: -2, y: -154, pieza: parte('ojos', 'izq'), z: 13, suelo: false },
        nariz:     { padre: 'cabeza', x: -2, y: -90, pieza: parte('nariz', 'izq'), z: 14, suelo: false },
        boca:      { padre: 'cabeza', x: -2, y: -26, pieza: parte('boca', 'izq'), z: 15, suelo: false }
    };
    if (cara) {
      /* Con cara viva: ojos, nariz y boca son de cara.js, y las manos van 12 px más cerca del brazo (lámina 52). */
      delete huesos.ojos; delete huesos.nariz; delete huesos.boca;
      huesos.cara = { padre: 'cabeza', x: 0, y: -110, dibuja: cara.dibujar, caja: cara.caja, z: 13, suelo: false };
      huesos.manoIzq.y = huesos.manoDer.y = 68;
    }
    var t = PP.titere({
      escala: o.escala,
      huesos: huesos,
      poses: poses,
      ciclos: {
        camina: { ms: 760, cuadros: camina },
        respira: { ms: 3600, cuadros: respira, ambiente: true }
      }
    });
    if (t && cara) cara.unir(t, 'cara');
    return t;
  };

  /* ---------- Un títere de un solo hueso para cualquier pieza o grupo del catálogo ----------
     El pivote va en el centro de la base: la pieza queda donde quedaría como nodo suelto y gira sobre sus pies.
     Gestos (t.pose): salta, asiente, niega (el «no, prueba otra vez»: corto y amable, sin castigo) y late.
     Para un latido o un flotar sin fin sirven PP.anim.latir(nodo) y PP.anim.flotar(nodo), como en cualquier nodo. */
  function dosVeces(p) { return (1 - Math.cos(2 * DOS_PI * p)) / 2; }     /* va y vuelve dos veces */
  TT.simple = function (pieza, o) {
    var pz = null, m, alto;
    o = o || {};
    try { pz = typeof pieza === 'function' ? pieza() : pieza; } catch (e) { avisar(e); pz = null; }
    if (!pz || typeof pz !== 'object') return null;
    m = dibujable(pz) ? PP.medida(pz) : { w: 1, h: 1, cx: 0, cy: 0 };
    alto = Math.max(12, Math.min(34, m.h * 0.4));
    return PP.titere({
      escala: o.escala, mira: o.mira,
      huesos: { cuerpo: { x: m.cx, y: m.cy + m.h / 2, pieza: pieza, px: m.cx, py: m.cy + m.h / 2, z: 0 } },
      poses: {
        quieto: {},
        salta: { ondas: [{ hueso: 'cuerpo', y: -alto, ms: 380, forma: 'salto' }, { nodo: true, elev: 0.45, ms: 380, forma: 'salto' }] },
        asiente: { ondas: [{ hueso: 'cuerpo', angulo: 0.14, ms: 620, forma: dosVeces }] },
        niega: { ondas: [{ hueso: 'cuerpo', x: 7, ms: 300, forma: 'temblor', vueltas: 2 }] },
        late: { ondas: [{ hueso: 'cuerpo', escala: 0.08, ms: 700, forma: dosVeces, por: true }] }
      }
    });
  };

  /* ---------- Un objeto con cara: una pelota, una roca, una nube ----------
     o.pieza: pieza o grupo, o función que la devuelve. o.cara: la definición de PP.cara, con x, y (dónde van los ojos,
     desde el centro de la pieza). La base lleva el pivote de los pies y el cuerpo el del centro, para que pueda rodar.
     Gestos: los de PP.titeres.simple y rueda (una vuelta entera; queda exacto donde estaba). */
  TT.objeto = function (o) {
    var pz = null, m, alto, def, cara = null, huesos, t;
    o = o || {};
    try { pz = typeof o.pieza === 'function' ? o.pieza() : o.pieza; } catch (e) { avisar(e); pz = null; }
    if (!pz || typeof pz !== 'object') return null;
    m = dibujable(pz) ? PP.medida(pz) : { w: 1, h: 1, cx: 0, cy: 0 };
    alto = Math.max(12, Math.min(34, m.h * 0.4));
    huesos = {
      base: { x: m.cx, y: m.cy + m.h / 2 },
      cuerpo: { padre: 'base', x: 0, y: -m.h / 2, pieza: o.pieza, px: m.cx, py: m.cy, z: 0 }
    };
    if (o.cara && typeof PP.cara === 'function') {
      def = o.cara === true ? {} : o.cara;
      cara = PP.cara(def);
      huesos.cara = { padre: 'cuerpo', x: esNum(def.x) ? def.x : 0, y: esNum(def.y) ? def.y : 0, dibuja: cara.dibujar, caja: cara.caja, z: 1, suelo: false };
    }
    /* o.huesos: huesos de más (un sombrero, un adorno), con padre 'cuerpo', 'cara' o uno propio. */
    if (o.huesos) for (def in o.huesos) if (tiene.call(o.huesos, def) && !tiene.call(huesos, def)) huesos[def] = o.huesos[def];
    t = PP.titere({
      escala: o.escala, mira: o.mira, huesos: huesos,
      poses: {
        quieto: {},
        salta: { ondas: [{ hueso: 'base', y: -alto, ms: 380, forma: 'salto' }, { nodo: true, elev: 0.45, ms: 380, forma: 'salto' }] },
        asiente: { ondas: [{ hueso: 'base', angulo: 0.14, ms: 620, forma: dosVeces }] },
        niega: { ondas: [{ hueso: 'base', x: 7, ms: 300, forma: 'temblor', vueltas: 2 }] },
        late: { ondas: [{ hueso: 'base', escala: 0.08, ms: 700, forma: dosVeces, por: true }] },
        rueda: { ondas: [{ hueso: 'cuerpo', angulo: DOS_PI, ms: 900, forma: suave }] }
      }
    });
    if (t && cara) cara.unir(t, 'cara');
    return t;
  };
})();
