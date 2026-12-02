/* ============================================================
   SAMSAN — ENTRADA DEL MOTOR DE PAPEL (assets/papel/entrada.js)
   Lo que el niño siente en los dedos: tomar un papel, llevarlo y soltarlo.
   Tres formas de jugar, siempre activas las tres a la vez:

   ARRASTRAR (ratón, dedo o lápiz). Bajar sobre una pieza no hace nada hasta moverse más de
     8 px de pantalla; ahí la pieza se levanta y sigue al puntero sin perder el punto de agarre.
     Con el dedo sube además 40 px de pantalla, de a poco, para que el dedo no la tape.
   TOCAR Y TOCAR. Un toque sin arrastre deja la pieza tomada y levantada; tocar un destino la
     lleva allí; tocar otra pieza cambia la tomada; tocarla otra vez, tocar fuera o Escape la devuelve.
     Un segundo toque a menos de 350 ms del que la tomó es un doble toque y la deja tomada.
   TECLADO. Tab recorre los botones del espejo. Enter o espacio toma la pieza; con una tomada, las
     flechas pasan el foco entre los destinos que la aceptan (por posición, con vuelta), Enter o
     espacio la suelta en el destino enfocado y Escape cancela.

     var en = PP.entrada(E, { alTomar: fn, iman: 56 });
     en.tomable(tarjeta, { alSoltar: function (n, destino, como) { return destino.datos === n.datos; } });
     en.destino(hueco, { acepta: function (n, d) { return !ocupado[d.id]; }, casa: true });
     en.tocable(boton, function (n, como) { ... });

   en.tomable(n, { alTomar(n, como), alSoltar(n, destino, como), alCancelar(n, motivo), alPosar(n, destino), alVolver(n), casa })
     Pone n.arrastra = true (el botón del espejo pasa a touch-action: none) y n.toque si no lo tenía.
     alSoltar decide: si devuelve false es un «no» sin castigo (la pieza se sacude y vuelve a n.casa);
     si no, queda posada en el destino. Si alSoltar lanza un error, no cuenta como sí: vuelve a casa sin
     sacudir. alCancelar llega cuando vuelve a casa sin haber llegado a un destino; motivo es
     'sin-destino' (también al tocar un destino que no la acepta), 'fuera', 'otra-vez', 'escape',
     'cambio', 'puntero', 'bloqueo', 'soltarTodo', 'quitada', 'destruir' o 'error' (alSoltar falló).
     alPosar y alVolver avisan cuando la pieza ya se asentó.
     como es 'arrastre', 'toque' o 'teclado'.
   en.destino(n, { acepta(n, d), alEntrar(d, n), alSalir(d, n), dx, dy, casa, iman, resalte })
     acepta filtra (sin acepta, recibe todo): un destino que no acepta es como si no estuviera.
     La pieza se posa con su centro en el centro del destino más (dx, dy). Con casa: true ese sitio
     pasa a ser n.casa (también vale ponerlo en el tomable o en PP.entrada). alEntrar y alSalir
     llegan cuando el destino pasa a ser, o deja de ser, donde caería la pieza: al arrastrar, al
     pasar el ratón con una pieza tomada y al enfocarlo con el teclado. Además hay un resalte por
     defecto, que no es color: el destino sube un poco (elev 0,15) y crece un 6 %, sumado encima de lo
     que el juego le esté animando (un pop o un latido siguen su curso y acaban donde debían). Con
     menos movimiento, el resalte salta a su sitio sin animarse. resalte: false lo apaga.
   en.tocable(n, fn)      fn(n, como) con un toque, un clic o Enter/espacio. No suelta la pieza tomada.
   en.estado()            { viva, bloqueada, tomada, modo, candidato, arrastrando, puntero, tomables, destinos, tocables }
   en.bloquear(si)        true: devuelve lo tomado a casa y no atiende nada hasta bloquear(false)
   en.soltarTodo()        devuelve lo tomado a casa (sin sacudir) y olvida el puntero en curso
   en.destruir()          quita los oyentes; lo tomado vuelve a casa; los tomables dejan de ser arrastrables y el
                          n.toque que puso la entrada se quita. Se llama sola si la escena se destruye.
   en.quitar(n, rol, { toque: false })
                          deja de atender un nodo (rol: 'tomable', 'destino' o 'tocable'; sin rol, todos). Si queda
                          sin ningún rol, se quita el n.toque que puso la entrada; con { toque: false } se quita
                          también el que puso el juego (una carta creada con toque: true que ya quedó puesta no
                          deja en el espejo un botón enfocable que no hace nada). Vale en.quitar(n, { toque: false })
                          para todos los roles, y también sobre un nodo de la escena que ya no tenía ninguno.
                          Se puede llamar dentro de alSoltar (por ejemplo, para fijar la carta que entró): la pieza
                          se posa igual en el destino y ya no se puede tomar.
   en.tomar(n, como)      el juego deja la pieza n tomada y levantada, como si el niño la hubiera tocado (por ejemplo,
                          el paso de una pista). como: 'toque' (por defecto) o 'teclado' (además le pone el foco).
                          Llama a alTomar(n, como) y suelta la que hubiera tomada (alCancelar con 'cambio'). Devuelve n,
                          o null si no la tomó: entrada bloqueada o destruida, escena destruida, nodo que no es tomable
                          (o se quitó), invisible, o el niño con el puntero abajo (manda el niño). Si ya estaba tomada
                          devuelve n sin avisar otra vez.
   en.donde(n)            en qué destino quedó posada una pieza (o null).
   Escape: si otro ya lo atendió (ev.defaultPrevented, un diálogo), no se toca la pieza; y solo se le
   quita al navegador si el foco está en la escena o en ninguna parte.

   Opciones de PP.entrada(E, o) (PP.entrada.defecto trae los valores de fábrica):
     umbral      8   px de pantalla que hay que moverse para que empiece el arrastre
     dedoArriba  40  px de pantalla que sube la pieza bajo un dedo (0 lo apaga)
     iman        56  px de pantalla. Al soltar, gana el destino cuya caja contiene el CENTRO de la pieza;
                     si ninguno, el más cercano cuyo borde quede a iman px o menos de ese centro. Los
                     niños sueltan cerca, no encima. Cada destino puede traer su propio iman. Un iman
                     negativo cuenta como 0 y uno que no es número, como el de PP.entrada.
     crecer      0.08  cuánto crece la pieza tomada cuando PP.ajustes.sombrasVivas es false (ahí la
                     levantada casi no se ve y hace falta otra señal de «tomada»)
     resalte, casa, acepta, alEntrar, alSalir, alTomar, alSoltar, alCancelar, alPosar, alVolver
                     valores por defecto para los nodos que no traigan el suyo
   Una escena tiene una sola entrada: PP.entrada(E) dos veces devuelve la misma.

   COSAS QUE HAY QUE SABER
   - n.casa es del juego: si mueves una pieza a mano (otra distribución al girar el teléfono), cambia también n.casa.
   - Una pieza sin nombre no tiene botón: se arrastra y se toca igual (el toque cae en el lienzo), pero no con teclado.
   - Con piezas apiladas se toma la de arriba (E.enPunto). Solo cuenta el primer dedo.
   - pointercancel, perder la captura, que la ventana pierda el foco o se oculte: la pieza arrastrada vuelve a casa sin sacudir.
   - Un nodo que se quita estando tomado se suelta solo (alCancelar con 'quitada') en el cuadro siguiente.
   - Mientras está viva, la escena no deja seleccionar texto ni abre el menú contextual al mantener el dedo.
   - Nada por cuadro crea memoria: mover la pieza y buscar el destino candidato reutilizan sus objetos.
   Contrato en docs/motor-papel.md (3.6).
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;

  var DEFECTO = { umbral: 8, dedoArriba: 40, iman: 56, crecer: 0.08 };
  var RES_ELEV = 0.15, RES_ESCALA = 0.06;   /* resalte por defecto del destino candidato */
  var COME = 700;                           /* ms en que un click que sigue a un toque o a una tecla ya atendidos no cuenta */
  var MS_DEDO = 140;                        /* lo que tarda la pieza en subir de debajo del dedo */
  var DOBLE = 350;                          /* ms: un segundo toque tan seguido sobre la pieza recién tomada es un doble toque y no la suelta */
  var escapeAtendido = null;                /* el último keydown de Escape que canceló una entrada (para no confundirlo con el de un diálogo) */

  function num(v, d) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity ? v : d; }
  function noNeg(v) { return v > 0 ? v : 0; }
  function fun(f) { return typeof f === 'function' ? f : null; }
  /* Un aviso del juego que falla no deja la entrada a medias. */
  function llamar(f, a, b, c) {
    try { return f(a, b, c); } catch (e) { if (window.console && console.error) console.error(e); }
    return undefined;
  }
  var falla = {};                           /* marca de «el aviso lanzó un error» */
  function relojReal() { return window.performance && window.performance.now ? window.performance.now() : Date.now(); }
  function sacar(lista, n) { var i = lista.indexOf(n); if (i >= 0) lista.splice(i, 1); }

  PP.entrada = function (E, o) {
    o = o || {};
    if (!E || E.destruida || !E.el || !E.el.addEventListener || typeof E.enPunto !== 'function' ||
        typeof E.aLienzo !== 'function' || typeof E.vista !== 'function') return null;
    if (E._entrada && E._entrada.estado().viva) return E._entrada;

    var en = {};
    var caja = E.el, doc = caja.ownerDocument || document, win = doc.defaultView || window;
    var umbral = num(o.umbral, DEFECTO.umbral), dedoArriba = num(o.dedoArriba, DEFECTO.dedoArriba);
    var iman = noNeg(num(o.iman, DEFECTO.iman)), crece = num(o.crecer, DEFECTO.crecer);
    var ahora = fun(o.ahora) || relojReal;
    var tomables = [], destinos = [], tocables = [], oyentes = [];
    var viva = true, bloqueada = false;
    var tomada = null, modo = null, cand = null, entro = false;
    /* Puntero en curso: su id, el nodo sobre el que bajó, dónde bajó y dónde va (px de la ventana). */
    var pid = null, pn = null, pTipo = '', px0 = 0, py0 = 0, pux = 0, puy = 0, arrastrando = false, capt = false;
    var pSordo = null;                       /* puntero que se dejó de atender a medio camino: su click final no cuenta */
    var agX = 0, agY = 0;                    /* punto de agarre: posición de la pieza menos la del puntero */
    var offX = 0, offY = 0;                  /* del origen de la pieza tomada al centro de su dibujo */
    var dedo = { v: 0 }, mDedo = null;       /* 0 a 1: cuánto ha subido la pieza de debajo del dedo */
    var tPuntero = -1e9, tTecla = -1e9;      /* cuándo se atendió el último toque y la última tecla */
    var tTomo = -1e9;                        /* cuándo se tomó la pieza tomada */
    var cola = [], calent = null, quitarVigia = null, estilo0 = null;
    /* Lo que se reutiliza en cada movimiento, para no crear objetos. */
    var tP = { x: 0, y: 0 }, tV = { x: 0, y: 0, w: 1, h: 1 }, tC = { x: 0, y: 0, w: 0, h: 0 }, tQ = { x: 0, y: 0 };

    /* ---------- Registro: qué es cada nodo para esta entrada ---------- */
    function rec(n) { var r = n ? n._ent : null; return r && r.de === en ? r : null; }
    function crear(n) {
      var r = rec(n);
      if (!r) r = n._ent = { de: en, tom: null, des: null, toc: null, en: null, casaEn: null, s0: 1, crecio: false, mEsc: null, res: false, e0: 0, d0: 1, puso: false };
      return r;
    }
    function valido(n) { return !!n && typeof n === 'object' && n.escena === E; }
    function mio(n) { var r = n._ent; return !!r && r.de === en; }                    /* filtros de E.enPunto: sin memoria */
    function mioTomable(n) { var r = n._ent; return !!r && r.de === en && !!r.tom; }
    function nodoMio(el) { var n = typeof E.nodoDe === 'function' ? E.nodoDe(el) : null; return rec(n) ? n : null; }
    /* ¿El evento cayó en algo de la escena (el lienzo o un botón del espejo) y no en un HTML anclado encima? */
    function propio(el) {
      return el === E.lienzo || el === caja || el === E.espejo || (typeof E.nodoDe === 'function' && !!E.nodoDe(el));
    }
    function purgar(lista) {
      var i, j = 0, n;
      for (i = 0; i < lista.length; i++) {
        n = lista[i];
        if (n.escena === E && rec(n)) lista[j++] = n;
        else if (n._ent && n._ent.de === en) n._ent = null;
      }
      lista.length = j;
      return j;
    }

    /* ---------- Animación: con anim.js; sin él, todo salta a su sitio ---------- */
    function base(n, k) { return PP.anim && PP.anim.base ? PP.anim.base(n, k) : n[k]; }
    function animar(obj, hasta, ms, curva) {
      var k;
      if (PP.anim && PP.anim.a) return PP.anim.a(obj, hasta, { ms: ms, curva: curva });
      for (k in hasta) if (Object.prototype.hasOwnProperty.call(hasta, k)) obj[k] = hasta[k];
      E.pedir();
      return null;
    }
    function levantar(n) {
      if (PP.anim && PP.anim.levantar) PP.anim.levantar(n);
      else { n.elev = 1; E.pedir(); }
    }
    /* Vuela a (x, y) y se asienta; fin(n) al quedar quieta. */
    function posar(n, x, y, fin) {
      if (PP.anim && PP.anim.posar) { PP.anim.posar(n, x, y, fin ? { alTerminar: fin } : null); return; }
      n.x = x; n.y = y; n.elev = 0; E.pedir();
      if (fin) fin(n);
    }

    /* ---------- Precalentar: las capas de las piezas tomables, para que la primera levantada no dé un tirón ---------- */
    function tarea(pz) { return function () { PP.capas(pz); }; }
    function lanzar() {
      /* Corre en el cuadro siguiente al primer tomable(): para entonces el juego ya registró todas sus piezas. */
      var lista = [], i;
      for (i = 0; i < cola.length; i++) lista.push(tarea(cola[i]));
      cola.length = 0;
      calent = null;
      if (viva && lista.length) calent = PP.precalentar(lista, { alTerminar: function () { calent = null; if (viva && cola.length) calent = PP.precalentar([lanzar]); } });
    }
    function calentar(n) {
      /* Sin sombras vivas las capas no se usan: no se gasta esa memoria en un teléfono de entrada. */
      if (!n.pieza || typeof PP.precalentar !== 'function' || typeof PP.capas !== 'function') return;
      if (PP.ajustes && PP.ajustes.sombrasVivas === false) return;
      if (cola.indexOf(n.pieza) < 0) cola.push(n.pieza);
      if (!calent) calent = PP.precalentar([lanzar]);
    }

    /* ---------- Geometría ---------- */
    /* Px de pantalla que mide una unidad de pantalla lógica (el ancho lógico de la escena entero mide E.ancho). */
    function pxLogica() { var k = (E.escalaCss || 1) * (E.escalaAncestro || 1); return k > 0 ? k : 1; }
    /* Centro del dibujo de un nodo (o de su zona de toque) en pantalla lógica: vale entre capas y con zoom. */
    function centroDe(n, en2) {
      var c = (typeof n.caja === 'function' && n.caja(tC)) || (typeof E.cajaToque === 'function' && E.cajaToque(n, tC)) || null, v;
      if (!c) { tC.x = n.x; tC.y = n.y; tC.w = 0; tC.h = 0; c = tC; }
      v = E.vista(n.capa, tV);
      en2.x = (c.x + c.w / 2 - v.x) * E.ancho / v.w;
      en2.y = (c.y + c.h / 2 - v.y) * E.alto / v.h;
      return en2;
    }
    function acepta(d, n) {
      var r = rec(d), f;
      if (!r || !r.des || !n || d === n || d.escena !== E || d.visible === false || !(d.alfa > 0)) return false;
      f = fun(r.des.acepta) || fun(o.acepta);
      return f ? !!llamar(f, n, d) : true;
    }
    /* El destino donde caería la pieza n si se soltara ahora: el que contiene su centro o, si no, el más
       cercano dentro de su imán. Camino de cada movimiento: sin memoria nueva. */
    function buscar(n) {
      var v = E.vista(n.capa, tV), u = pxLogica();
      var cx = (n.x + offX - v.x) * E.ancho / v.w, cy = (n.y + offY - v.y) * E.alto / v.h;
      var mejor = null, md = Infinity, mc = Infinity, i, d, r, c, kx, ky, x0, y0, x1, y1, dx, dy, dist, dc, radio;
      for (i = 0; i < destinos.length; i++) {
        d = destinos[i]; r = d._ent;
        if (d === n || d.escena !== E || !r || !r.des || d.visible === false || !(d.alfa > 0)) continue;
        c = (d.caja(tC)) || (typeof E.cajaToque === 'function' ? E.cajaToque(d, tC) : null);
        if (!c) continue;
        v = E.vista(d.capa, tV);
        kx = E.ancho / v.w; ky = E.alto / v.h;
        x0 = (c.x - v.x) * kx; y0 = (c.y - v.y) * ky; x1 = x0 + c.w * kx; y1 = y0 + c.h * ky;
        dx = cx < x0 ? x0 - cx : cx > x1 ? cx - x1 : 0;
        dy = cy < y0 ? y0 - cy : cy > y1 ? cy - y1 : 0;
        dist = Math.sqrt(dx * dx + dy * dy) * u;           /* del centro de la pieza al borde del destino, en px de pantalla */
        radio = noNeg(num(r.des.iman, iman));             /* 0 o más: el centro dentro siempre gana */
        if (!(dist <= radio)) continue;
        dx = cx - (x0 + x1) / 2; dy = cy - (y0 + y1) / 2; dc = dx * dx + dy * dy;
        if (dist > md + 0.01 || (dist > md - 0.01 && dc >= mc)) continue;
        if (!acepta(d, n)) continue;
        mejor = d; md = dist; mc = dc;
      }
      return mejor;
    }

    /* ---------- Destino candidato: avisos y resalte ---------- */
    /* El resalte va SUMADO encima de lo que el juego haga con el destino (un pop, un latido): son dos ondas en bucle
       (elev + 0,15·k y escala · (1 + 0,06·k)) y k sube o baja de 0 a 1 en 140 ms. Una onda no le quita la propiedad
       a una animación del juego ni al revés, y al pararla deja el destino en su base. Con cede no pisa un latido.
       Sin anim.js o con menos movimiento (los bucles no arrancan) se escribe directo, y al apagarlo solo se
       deshace lo que siga siendo nuestro: si el juego cambió el valor mientras tanto, manda el juego. */
    function resaltar(d, r, si) {
      var A = PP.anim;
      if (si) {
        if (o.resalte === false || (r.des && r.des.resalte === false) || d.escena !== E) return;
        r.res = true;
        if (A && A.onda && A.a && !(PP.ajustes && PP.ajustes.movimiento === false)) {
          if (!r.rk) {
            r.rk = { k: 0 };
            r.rf = function () { return r.rk.k; };
            r.rfin = function () { if (r.roE && r.roE.activa) r.roE.parar(); if (r.roD && r.roD.activa) r.roD.parar(); };
          }
          if (!(r.roE && r.roE.activa) && !(r.roD && r.roD.activa)) {
            r.rk.k = 0;
            r.roE = A.onda(d, { elev: RES_ELEV }, { ms: 1000, bucle: true, cede: true, forma: r.rf });
            r.roD = A.onda(d, { escala: RES_ESCALA }, { ms: 1000, bucle: true, cede: true, por: true, forma: r.rf });
          }
          if (r.roE.activa || r.roD.activa) { A.a(r.rk, { k: 1 }, { ms: 140, curva: 'sale' }); return; }
        }
        /* Directo: salta a su sitio. */
        r.fijo = true;
        r.e0 = num(base(d, 'elev'), 0); r.d0 = num(base(d, 'escala'), 1);
        d.elev = r.uE = r.e0 > RES_ELEV ? r.e0 : RES_ELEV;
        d.escala = r.uD = r.d0 * (1 + RES_ESCALA);
        E.pedir();
      } else if (r.res) {
        r.res = false;
        if (r.fijo) {
          r.fijo = false;
          if (d.elev === r.uE) d.elev = r.e0;
          if (d.escala === r.uD) d.escala = r.d0;
          if (d.escena === E) E.pedir();
        }
        if (r.rk && ((r.roE && r.roE.activa) || (r.roD && r.roD.activa))) {
          if (A && A.a && !(PP.ajustes && PP.ajustes.movimiento === false)) A.a(r.rk, { k: 0 }, { ms: 140, curva: 'sale', alTerminar: r.rfin });
          else r.rfin();
        }
      }
    }
    function candidato(c) {
      var a = cand, r, f;
      if (c === a) return;
      cand = c;
      if (a) {
        r = rec(a);
        if (r && r.des) {
          resaltar(a, r, false);
          f = fun(r.des.alSalir) || fun(o.alSalir);
          if (f) llamar(f, a, tomada);
        }
      }
      if (c && cand === c) {
        r = rec(c);
        if (r && r.des) {
          resaltar(c, r, true);
          f = fun(r.des.alEntrar) || fun(o.alEntrar);
          if (f) llamar(f, c, tomada);
        }
      }
    }

    /* ---------- Tomar y dejar ---------- */
    function tomar(n, como) {
      var r = rec(n), c, f;
      if (!r || !r.tom || !valido(n) || n.visible === false) return;
      if (tomada && tomada !== n) cancelar('cambio');
      purgar(tomables); purgar(destinos); purgar(tocables);
      c = typeof n.caja === 'function' ? n.caja(tC) : null;       /* antes de levantarla: sin el respingo */
      offX = c ? c.x + c.w / 2 - n.x : 0; offY = c ? c.y + c.h / 2 - n.y : 0;
      tomada = n; modo = como; tTomo = ahora();
      levantar(n);
      if (typeof n.alFrente === 'function') n.alFrente();
      if (crece > 0 && PP.ajustes && PP.ajustes.sombrasVivas === false) {
        /* Sin sombras vivas, levantada casi no se nota: crece para que se vea tomada. */
        if (!(r.mEsc && r.mEsc.activa)) r.s0 = num(base(n, 'escala'), 1);
        r.crecio = true;
        r.mEsc = animar(n, { escala: r.s0 * (1 + crece) }, 120, 'sale');
      }
      if (n.el && n.el.setAttribute) n.el.setAttribute('aria-pressed', 'true');
      E.pedir();
      f = fun(r.tom.alTomar) || fun(o.alTomar);
      if (f) llamar(f, n, como);
    }
    /* Deja de haber pieza tomada (sin moverla): cierra el candidato y deshace la señal de «tomada». */
    function dejar() {
      var n = tomada, r;
      if (!n) return;
      candidato(null);
      tomada = null; modo = null;
      r = rec(n);
      if (n.el && n.el.removeAttribute) n.el.removeAttribute('aria-pressed');
      if (r && r.crecio) {
        r.crecio = false;
        if (n.escena === E) r.mEsc = animar(n, { escala: r.s0 }, 120, 'sale');
      }
    }
    function aviso(r, nombre) { return (r && r.tom && fun(r.tom[nombre])) || fun(o[nombre]); }
    /* A casa, sin sacudir. */
    function volver(n, r, motivo) {
      var c = n.casa, f = aviso(r, 'alVolver'), g = aviso(r, 'alCancelar');
      r.en = r.casaEn;
      posar(n, c ? c.x : base(n, 'x'), c ? c.y : base(n, 'y'), f);
      if (g) llamar(g, n, motivo);
    }
    /* El «no» sin castigo: se sacude donde está y vuelve a casa. */
    function rechazar(n, r) {
      var f = aviso(r, 'alVolver'), A = PP.anim, m;
      r.en = r.casaEn;
      if (A && A.sec && A.sacudir && A.volver) {
        m = A.sec([function () { return A.sacudir(n); }, function () { return A.volver(n); }], { de: n });
        if (f) m.luego(function (ok) { if (ok) f(n); });
      } else posar(n, n.casa ? n.casa.x : n.x, n.casa ? n.casa.y : n.y, f);
    }
    /* Posada en el destino: su centro en el centro del destino más (dx, dy). */
    function posarEn(n, r, d) {
      var rd = rec(d), od = (rd && rd.des) || {}, f = aviso(r, 'alPosar'), p = centroDe(d, tQ), v = E.vista(n.capa, tV);
      var x = p.x * v.w / E.ancho + v.x + num(od.dx, 0) - offX, y = p.y * v.h / E.alto + v.y + num(od.dy, 0) - offY;
      /* r.tom puede ser null: el juego puede llamar en.quitar(n, 'tomable') dentro de alSoltar */
      var fija = od.casa !== undefined ? od.casa : (r.tom && r.tom.casa !== undefined) ? r.tom.casa : o.casa;
      r.en = d; entro = true;
      if (fija) { n.casa = { x: x, y: y }; r.casaEn = d; }
      posar(n, x, y, f ? function () { f(n, d); } : null);
    }
    /* Suelta la pieza tomada en el destino d (o en ninguno). */
    function soltar(d, como) {
      var n = tomada, r = rec(n), f, res;
      entro = false;
      if (!n) return;
      dejar();
      if (!r || !r.tom || n.escena !== E) return;
      if (d && !acepta(d, n)) d = null;
      if (!d) { volver(n, r, 'sin-destino'); return; }
      f = aviso(r, 'alSoltar');
      if (f) {
        /* Si la regla del juego falla, no se da por buena: la pieza vuelve a casa sin sacudir (alCancelar con 'error'). */
        try { res = f(n, d, como); } catch (e) { res = falla; if (window.console && console.error) console.error(e); }
      }
      if (n.escena !== E || tomada === n) return;         /* el juego la quitó o la volvió a tomar dentro del aviso */
      if (res === falla) volver(n, r, 'error');
      else if (res === false) rechazar(n, r);
      else posarEn(n, r, d);
    }
    function cancelar(motivo) {
      var n = tomada, r = rec(n), g;
      if (!n) return;
      dejar();
      if (r && r.tom && n.escena === E) { volver(n, r, motivo); return; }
      g = aviso(r, 'alCancelar');
      if (g) llamar(g, n, motivo);
    }

    /* ---------- Foco ---------- */
    function foco(n) {
      var el = n ? n.el : null;
      if (!el || el.hidden || typeof el.focus !== 'function') return false;
      try { el.focus(); } catch (e) { return false; }
      return true;
    }
    /* La siguiente pieza tomable (en orden de tabulación, con vuelta) que no está posada en un destino. */
    function siguienteLibre(n) {
      var hijos = E.espejo ? E.espejo.children : null, i, k, ini, m, r;
      if (!hijos || !hijos.length) return null;
      ini = n.el ? Array.prototype.indexOf.call(hijos, n.el) : -1;
      for (i = 1; i <= hijos.length; i++) {
        k = (ini + i) % hijos.length;
        m = hijos[k].ppNodo; r = rec(m);
        if (m && m !== n && r && r.tom && !r.en && !hijos[k].hidden && m.escena === E) return m;
      }
      return null;
    }
    /* Tras soltar con el teclado: si entró, a la siguiente pieza libre (o al destino); si no, a la pieza. */
    function focoTras(n, d, antes) {
      if (doc.activeElement !== antes) return;            /* el juego ya puso el foco donde quiso */
      if (entro) { if (!foco(siguienteLibre(n))) foco(d); }
      else foco(n);
    }
    /* Flechas: de un destino a otro de los que aceptan la pieza tomada. dir: 0 izquierda, 1 derecha, 2 arriba, 3 abajo. */
    function irA(dir, desde) {
      var lista = [], horiz = dir < 2, signo = dir === 1 || dir === 3 ? 1 : -1;
      var i, d, p, q, al, cr, s, ms, mejor = null, x0, y0, esDestino = false;
      for (i = 0; i < destinos.length; i++) {
        d = destinos[i];
        if (!d.el || d.el.hidden || !acepta(d, tomada)) continue;
        p = centroDe(d, { x: 0, y: 0 });
        lista.push({ n: d, x: p.x, y: p.y });
        if (d === desde) esDestino = true;
      }
      if (!lista.length) return;
      q = centroDe(valido(desde) ? desde : tomada, { x: 0, y: 0 });
      x0 = q.x; y0 = q.y;
      /* 1. El más a mano en esa dirección (lo que queda a los lados pesa el doble). */
      ms = Infinity;
      for (i = 0; i < lista.length; i++) {
        p = lista[i];
        if (p.n === desde) continue;
        al = (horiz ? p.x - x0 : p.y - y0) * signo; cr = Math.abs(horiz ? p.y - y0 : p.x - x0);
        if (al > 1 && cr <= al * 2) { s = al + cr * 2; if (s < ms) { ms = s; mejor = p.n; } }
      }
      if (!mejor && esDestino) {
        /* 2. Con vuelta: el más lejano del otro lado. */
        for (i = 0; i < lista.length; i++) {
          p = lista[i];
          if (p.n === desde) continue;
          al = (horiz ? p.x - x0 : p.y - y0) * signo; cr = Math.abs(horiz ? p.y - y0 : p.x - x0);
          if (al < -1 && cr <= -al * 2) { s = al + cr * 2; if (s < ms) { ms = s; mejor = p.n; } }
        }
      }
      if (!mejor && esDestino && lista.length > 1) {
        /* 3. Nada en ese eje (una sola fila y flecha abajo): sigue en orden de lectura. */
        lista.sort(function (a, b) { return Math.abs(a.y - b.y) > 8 ? a.y - b.y : a.x - b.x; });
        for (i = 0; i < lista.length; i++) if (lista[i].n === desde) break;
        mejor = lista[(i + signo + lista.length) % lista.length].n;
      }
      if (!mejor && !esDestino) {
        /* 4. Desde la pieza, sin nada en esa dirección: el destino más cercano. */
        for (i = 0; i < lista.length; i++) {
          p = lista[i]; s = (p.x - x0) * (p.x - x0) + (p.y - y0) * (p.y - y0);
          if (s < ms) { ms = s; mejor = p.n; }
        }
      }
      if (mejor) foco(mejor);
    }

    /* ---------- Un toque, un clic o Enter sobre el nodo n (null: fuera de todo) ---------- */
    function tocar(n, como) {
      var r, t = tomada, antes;
      if (n && n.escena !== E) n = null;
      r = rec(n);
      if (t) {
        if (n === t) {
          /* Un doble toque (los más pequeños tocan dos veces seguidas) deja la pieza tomada. */
          if (como === 'toque' && modo === 'toque' && ahora() - tTomo < DOBLE) return;
          cancelar('otra-vez'); return;
        }
        if (r && r.des && acepta(n, t)) {
          antes = doc.activeElement;
          soltar(n, como);
          if (como === 'teclado') focoTras(t, n, antes);
          return;
        }
        if (r && r.tom) { tomar(n, como); return; }               /* otra pieza: cambia la tomada */
        if (r && r.toc) { llamar(r.toc, n, como); return; }       /* un tocable no suelta la pieza */
        cancelar(r && r.des ? 'sin-destino' : 'fuera');           /* un destino que no la acepta no es «fuera» */
        if (como === 'teclado') foco(t);
        return;
      }
      if (r && r.tom) { tomar(n, como); return; }
      if (r && r.toc) llamar(r.toc, n, como);
    }

    /* ---------- Puntero ---------- */
    function capturar() {
      capt = false;
      if (typeof caja.setPointerCapture !== 'function') return;
      try { caja.setPointerCapture(pid); capt = true; } catch (e) { capt = false; }
    }
    function idDe(ev) { return ev.pointerId === undefined ? 1 : ev.pointerId; }
    /* Deja de seguir al puntero. Con sordo, el dedo sigue abajo (se cortó a medio camino): lo que le falte no cuenta. */
    function finPuntero(sordo) {
      var id = pid;
      pid = null; pn = null; arrastrando = false;
      pSordo = sordo ? id : null;
      if (mDedo && mDedo.activa) mDedo.parar();
      mDedo = null; dedo.v = 0;
      /* Sordo no suelta la captura: así su pointerup llega aquí y se sabe que el click que le sigue es suyo. */
      if (!sordo && capt && id !== null && typeof caja.releasePointerCapture === 'function') { try { caja.releasePointerCapture(id); } catch (e) { /* ya no la tenía */ } }
      capt = false;
    }
    /* El puntero se perdió (pointercancel, sin captura, ventana sin foco): lo arrastrado vuelve a casa sin sacudir.
       sordo: el dedo o el botón siguen abajo (la ventana perdió el foco) y lo que les falte por llegar no cuenta. */
    function perderPuntero(sordo) {
      var arr = arrastrando;
      if (pid === null) return;
      finPuntero(sordo === true);
      if (arr) cancelar('puntero');
    }
    /* Lleva la pieza arrastrada a donde va el puntero. Camino de cada movimiento: sin memoria nueva. */
    function mover() {
      var n = tomada, L, v, x, y, c;
      if (!n || n.escena !== E || !arrastrando) return;
      L = E.aLienzo(pux, puy, n.capa, tP);
      v = E.vista(n.capa, tV);
      x = L.x + agX; y = L.y + agY;
      if (dedo.v > 0) y -= dedo.v * dedoArriba * v.h / (pxLogica() * E.alto);
      /* El centro de la pieza no sale de la vista: el niño no la pierde. */
      c = x + offX;
      if (c < v.x) x += v.x - c; else if (c > v.x + v.w) x -= c - (v.x + v.w);
      c = y + offY;
      if (c < v.y) y += v.y - c; else if (c > v.y + v.h) y -= c - (v.y + v.h);
      if (x === x && y === y) { n.x = x; n.y = y; }
      E.pedir();
      c = buscar(n);
      if (c !== cand) candidato(c);
    }
    function empezar(n) {
      var L;
      if (!valido(n)) { pn = null; return; }
      if (tomada !== n) { tomar(n, 'arrastre'); if (tomada !== n) return; }
      else { modo = 'arrastre'; levantar(n); }
      L = E.aLienzo(px0, py0, n.capa, tP);
      agX = num(base(n, 'x'), 0) - L.x; agY = num(base(n, 'y'), 0) - L.y;
      arrastrando = true;
      dedo.v = 0; mDedo = null;
      if (pTipo === 'touch' && dedoArriba > 0) {
        if (PP.anim && PP.anim.a) mDedo = PP.anim.a(dedo, { v: 1 }, { ms: MS_DEDO, curva: 'sale', alCambiar: mover });
        else dedo.v = 1;
      }
    }
    function alBajar(ev) {
      var p, n;
      if (!vivo() || bloqueada) return;
      if (pid !== null) {
        if (idDe(ev) !== pid) return;                     /* otro dedo: solo cuenta el primero */
        perderPuntero();                                  /* el mismo puntero vuelve a bajar: el anterior se había perdido */
      }
      if (idDe(ev) === pSordo) pSordo = null;
      if (ev.isPrimary === false || ev.button > 0) return;
      if (!propio(ev.target)) {                           /* un HTML anclado encima de la escena: es «fuera» */
        if (tomada && modo !== 'arrastre') cancelar('fuera');
        return;
      }
      p = E.aLienzo(ev.clientX, ev.clientY, null, tP);
      n = E.enPunto(p.x, p.y, mio) || nodoMio(ev.target);
      pid = idDe(ev);
      pn = n; pTipo = ev.pointerType || 'mouse';
      px0 = pux = ev.clientX; py0 = puy = ev.clientY;
      arrastrando = false;
      capturar();
    }
    function alMover(ev) {
      var dx, dy, n, p;
      if (!vivo()) return;
      if (pid === null) {
        /* Con una pieza tomada, el ratón que pasa sobre un destino lo deja de candidato. */
        if (tomada && modo !== 'arrastre' && !bloqueada && ev.pointerType === 'mouse' && propio(ev.target)) {
          p = E.aLienzo(ev.clientX, ev.clientY, null, tP);
          n = E.enPunto(p.x, p.y, mio);
          candidato(n && n !== tomada && acepta(n, tomada) ? n : null);
        }
        return;
      }
      if (idDe(ev) !== pid) return;
      pux = ev.clientX; puy = ev.clientY;
      if (!arrastrando) {
        n = pn;
        if (!n || !mioTomable(n)) return;
        dx = pux - px0; dy = puy - py0;
        if (dx * dx + dy * dy <= umbral * umbral) return;
        empezar(n);
        if (!arrastrando) return;
      }
      mover();
    }
    function alSubir(ev) {
      var n, p, m, dx, dy;
      if (!vivo()) return;
      if (pid === null) {
        if (pSordo !== null && idDe(ev) === pSordo) { pSordo = null; tPuntero = ahora(); }
        return;
      }
      if (idDe(ev) !== pid) return;
      pux = ev.clientX; puy = ev.clientY;
      tPuntero = ahora();
      if (arrastrando) {
        mover();
        m = cand;
        finPuntero(false);
        soltar(m, 'arrastre');
        return;
      }
      n = pn;
      finPuntero(false);
      if (bloqueada) return;
      /* Es un toque si sube sobre lo mismo que bajó (o casi sin moverse). */
      p = E.aLienzo(pux, puy, null, tP);
      m = E.enPunto(p.x, p.y, mio);
      dx = pux - px0; dy = puy - py0;
      if (m !== n && dx * dx + dy * dy > umbral * umbral) return;
      tocar(n, 'toque');
    }
    function alCancelarPuntero(ev) {
      if (!vivo()) return;
      if (pid === null) {
        if (ev.type === 'pointercancel' && pSordo !== null && idDe(ev) === pSordo) pSordo = null;
        return;
      }
      if (idDe(ev) !== pid) return;
      if (ev.type === 'lostpointercapture' && ev.target !== caja) return;
      tPuntero = ahora();
      perderPuntero();
    }
    function alSalirPuntero() {
      if (!viva || !tomada || modo === 'arrastre' || pid !== null || !cand) return;
      if (cand.el && doc.activeElement === cand.el) return;       /* sigue de candidato por el foco */
      candidato(null);
    }
    /* Un toque fuera de la escena devuelve la pieza tomada. */
    function alBajarFuera(ev) {
      if (!vivo() || !tomada || modo === 'arrastre') return;
      if (ev.target && caja.contains(ev.target)) return;
      cancelar('fuera');
    }
    /* El dedo sobre una pieza tomable no desplaza la página (hace falta para las piezas sin botón, que caen en el lienzo). */
    function alDedo(ev) {
      var t, p, n;
      if (!viva || bloqueada || ev.cancelable === false) return;
      if (pid !== null && arrastrando) { ev.preventDefault(); return; }
      t = ev.changedTouches && ev.changedTouches[0];
      if (!t || !propio(ev.target)) return;
      p = E.aLienzo(t.clientX, t.clientY, null, tP);
      n = nodoMio(ev.target);
      if (E.enPunto(p.x, p.y, mioTomable) || (n && mioTomable(n))) ev.preventDefault();
    }
    /* Un click llega también después de un toque o de una tecla que ya se atendieron: ese no cuenta. Sí cuenta
       el que llega solo (un lector de pantalla, un navegador sin Pointer Events). */
    function alClick(ev) {
      var n, t, p, conPuntero = ev.detail > 0;
      if (!vivo() || bloqueada || pid !== null) return;
      t = ahora();
      if (conPuntero ? t - tPuntero < COME : t - tTecla < COME) return;
      n = nodoMio(ev.target);
      if (!n && conPuntero && (ev.target === E.lienzo || ev.target === caja)) {
        p = E.aLienzo(ev.clientX, ev.clientY, null, tP);
        n = E.enPunto(p.x, p.y, mio);
        if (!n && !tomada) return;
      } else if (!n) return;
      tocar(n, conPuntero ? 'toque' : 'teclado');
    }
    function alMenu(ev) { if (viva && propio(ev.target)) ev.preventDefault(); }
    function alSeleccion(ev) { if (viva) ev.preventDefault(); }

    /* ---------- Teclado ---------- */
    function alTecla(ev) {
      var k = ev.key, n, t, dir, dentro;
      if (!vivo() || bloqueada) return;
      if (k === 'Escape' || k === 'Esc') {
        /* Si otro ya atendió este Escape (un diálogo que se cierra), es suyo: no se toca la pieza. */
        if (!tomada || (ev.defaultPrevented && ev !== escapeAtendido)) return;
        t = tomada; dentro = caja.contains(doc.activeElement);
        if (pid !== null) finPuntero(true);
        cancelar('escape');
        if (dentro) foco(t);
        /* Solo se le quita al navegador si el foco estaba en la escena o en ningún sitio (no en un campo de afuera). */
        if (dentro || !doc.activeElement || doc.activeElement === doc.body || doc.activeElement === doc.documentElement) {
          ev.preventDefault(); escapeAtendido = ev;
        }
        return;
      }
      if (!ev.target || !caja.contains(ev.target)) return;
      n = nodoMio(ev.target);
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (!n) return;
        ev.preventDefault();                              /* sin el click (ni el desplazamiento) que traería la tecla */
        tTecla = ahora();
        if (ev.repeat || pid !== null) return;
        tocar(n, 'teclado');
        return;
      }
      dir = k === 'ArrowLeft' || k === 'Left' ? 0 : k === 'ArrowRight' || k === 'Right' ? 1 : k === 'ArrowUp' || k === 'Up' ? 2 : k === 'ArrowDown' || k === 'Down' ? 3 : -1;
      if (dir < 0 || !tomada || modo === 'arrastre' || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      ev.preventDefault();
      irA(dir, typeof E.nodoDe === 'function' ? E.nodoDe(ev.target) : null);
    }
    /* El espacio activa un botón al soltar la tecla: ya se atendió al bajarla. */
    function alTeclaArriba(ev) {
      var k = ev.key;
      if (!viva || bloqueada || (k !== ' ' && k !== 'Spacebar' && k !== 'Enter')) return;
      if (ev.target && caja.contains(ev.target) && nodoMio(ev.target)) { ev.preventDefault(); tTecla = ahora(); }
    }
    /* Con una pieza tomada, el destino que recibe el foco queda de candidato (se resalta). */
    function alFoco(ev) {
      var n;
      if (!viva || !tomada || modo === 'arrastre' || pid !== null) return;
      n = typeof E.nodoDe === 'function' ? E.nodoDe(ev.target) : null;
      candidato(n && n !== tomada && acepta(n, tomada) ? n : null);
    }
    /* El foco sale de la escena con una pieza tomada por teclado: vuelve a casa. */
    function alDesenfoque(ev) {
      var a = ev.relatedTarget;
      if (!viva || !tomada || modo !== 'teclado') return;
      if (a && a.nodeType === 1 && !caja.contains(a)) cancelar('fuera');
    }
    function alPerderVentana() { if (vivo()) perderPuntero(true); }
    function alOcultar() { if (vivo() && doc.hidden) perderPuntero(true); }

    /* ---------- Vigía: una vez por cuadro, sin memoria ---------- */
    function vigia() {
      var n, r, g;
      if (!viva) return false;
      if (E.destruida) { destruir(); return false; }
      if (cand && cand.escena !== E) candidato(null);
      n = tomada;
      if (n && n.escena !== E) {
        /* Quitaron el nodo tomado: se suelta solo. */
        r = rec(n);
        if (pid !== null) finPuntero(true);
        dejar();
        g = aviso(r, 'alCancelar');
        if (g) llamar(g, n, 'quitada');
      }
      return false;
    }
    function vivo() {
      if (!viva) return false;
      if (E.destruida) { destruir(); return false; }
      return true;
    }

    /* ---------- Lo público ---------- */
    en.tomable = function (n, op) {
      var r;
      if (!viva || !valido(n)) return null;
      r = crear(n);
      if (!r.tom) tomables.push(n);
      r.tom = op && typeof op === 'object' ? op : {};
      n.arrastra = true;                                  /* la escena pone touch-action: none en su botón */
      if (!n.toque) { n.toque = true; r.puso = true; }    /* se deshace al quitarlo o al destruir la entrada */
      E.pedir();
      calentar(n);
      return n;
    };
    en.destino = function (n, op) {
      var r;
      if (!viva || !valido(n)) return null;
      r = crear(n);
      if (!r.des) destinos.push(n);
      r.des = op && typeof op === 'object' ? op : {};
      if (!n.toque) { n.toque = true; r.puso = true; }    /* se deshace al quitarlo o al destruir la entrada */
      E.pedir();
      return n;
    };
    en.tocable = function (n, f) {
      var r;
      if (!viva || !valido(n) || !fun(f)) return null;
      r = crear(n);
      if (!r.toc) tocables.push(n);
      r.toc = f;
      if (!n.toque) { n.toque = true; r.puso = true; }    /* se deshace al quitarlo o al destruir la entrada */
      E.pedir();
      return n;
    };
    en.quitar = function (n, rol, op) {
      var r, apaga;
      if (rol && typeof rol === 'object') { op = rol; rol = undefined; }
      apaga = !!op && typeof op === 'object' && op.toque === false;     /* también el n.toque que puso el juego */
      r = rec(n);
      if (!r) {
        if (apaga && viva && valido(n) && n.toque) { n.toque = false; E.pedir(); }
        return en;
      }
      if (n === tomada && (!rol || rol === 'tomable')) { if (pid !== null) finPuntero(true); cancelar('quitada'); }
      if (n === cand && (!rol || rol === 'destino')) candidato(null);
      if ((!rol || rol === 'tomable') && r.tom) { r.tom = null; sacar(tomables, n); n.arrastra = false; if (n.escena === E) E.pedir(); }
      if ((!rol || rol === 'destino') && r.des) { r.des = null; sacar(destinos, n); }
      if ((!rol || rol === 'tocable') && r.toc) { r.toc = null; sacar(tocables, n); }
      if (!r.tom && !r.des && !r.toc) {
        n._ent = null;
        if (r.puso && n.toque === true) { n.toque = false; if (n.escena === E) E.pedir(); }
        if (apaga && n.toque) { n.toque = false; if (n.escena === E) E.pedir(); }          /* el que puso el juego */
      }
      return en;
    };
    /* El juego deja una pieza tomada (una pista). Respeta lo mismo que un toque: bloqueo, piezas quitadas y escena destruida. */
    en.tomar = function (n, como) {
      var r = rec(n);
      if (!vivo() || bloqueada || pid !== null || !r || !r.tom || !valido(n)) return null;
      if (tomada === n) return n;
      como = como === 'teclado' ? 'teclado' : 'toque';
      tomar(n, como);
      if (tomada !== n) return null;
      if (como === 'teclado') foco(n);
      return n;
    };
    en.donde = function (n) { var r = rec(n); return r && r.en && r.en.escena === E ? r.en : null; };
    en.estado = function () {
      return {
        viva: viva, bloqueada: bloqueada, tomada: tomada, modo: modo, candidato: cand, arrastrando: arrastrando, puntero: pid !== null,
        tomables: viva ? purgar(tomables) : 0, destinos: viva ? purgar(destinos) : 0, tocables: viva ? purgar(tocables) : 0
      };
    };
    en.bloquear = function (si) {
      si = si !== false;
      if (!viva) return en;
      if (si && !bloqueada) { if (pid !== null) finPuntero(true); cancelar('bloqueo'); }
      bloqueada = si;
      return en;
    };
    en.soltarTodo = function () {
      if (!viva) return en;
      if (pid !== null) finPuntero(true);
      cancelar('soltarTodo');
      return en;
    };
    function destruir() {
      var i, q, n, k;
      if (!viva) return;
      if (pid !== null) finPuntero(true);
      cancelar('destruir');
      viva = false;
      for (i = 0; i < oyentes.length; i++) { q = oyentes[i]; try { q[0].removeEventListener(q[1], q[2], q[3]); } catch (e) { /* nada */ } }
      oyentes.length = 0;
      if (calent && calent.cancelar) calent.cancelar();
      calent = null; cola.length = 0;
      if (quitarVigia) quitarVigia();
      quitarVigia = null;
      for (q = [tomables, destinos, tocables], i = 0; i < q.length; i++) {
        for (k = 0; k < q[i].length; k++) {
          n = q[i][k];
          if (!n._ent || n._ent.de !== en) continue;
          /* Lo que la entrada puso en el nodo se deshace: su botón vuelve a dejar desplazar la página. */
          if (n._ent.tom) n.arrastra = false;
          if (n._ent.puso && n.toque === true) n.toque = false;
          n._ent = null;
        }
        q[i].length = 0;
      }
      if (!E.destruida && typeof E.pedir === 'function') E.pedir();
      if (estilo0 && caja.style) {
        caja.style.userSelect = estilo0[0]; caja.style.webkitUserSelect = estilo0[1]; caja.style.webkitTouchCallout = estilo0[2];
      }
      if (E._entrada === en) E._entrada = null;
    }
    en.destruir = destruir;

    /* ---------- Oyentes ---------- */
    function oir(el, tipo, f, op) {
      if (!el || !el.addEventListener) return;
      op = op || false;
      el.addEventListener(tipo, f, op);
      oyentes.push([el, tipo, f, op]);
    }
    oir(caja, 'pointerdown', alBajar);
    oir(caja, 'pointermove', alMover);
    oir(caja, 'pointerup', alSubir);
    oir(caja, 'pointercancel', alCancelarPuntero);
    oir(caja, 'lostpointercapture', alCancelarPuntero);
    oir(caja, 'pointerleave', alSalirPuntero);
    oir(caja, 'touchstart', alDedo, { passive: false });
    oir(caja, 'click', alClick);
    oir(caja, 'contextmenu', alMenu);
    oir(caja, 'selectstart', alSeleccion);
    oir(caja, 'dragstart', alSeleccion);
    oir(caja, 'focus', alFoco, true);                     /* focus y blur no suben: se oyen bajando */
    oir(caja, 'blur', alDesenfoque, true);
    oir(doc, 'keydown', alTecla);
    oir(doc, 'keyup', alTeclaArriba);
    oir(doc, 'pointerdown', alBajarFuera, true);
    oir(doc, 'visibilitychange', alOcultar);
    oir(win, 'blur', alPerderVentana);
    if (caja.style) {
      estilo0 = [caja.style.userSelect || '', caja.style.webkitUserSelect || '', caja.style.webkitTouchCallout || ''];
      caja.style.userSelect = 'none'; caja.style.webkitUserSelect = 'none'; caja.style.webkitTouchCallout = 'none';
    }
    if (PP.reloj && typeof PP.reloj.alCuadro === 'function') quitarVigia = PP.reloj.alCuadro(vigia, PP.reloj.ORDEN ? PP.reloj.ORDEN.logica : undefined);

    E._entrada = en;
    return en;
  };
  PP.entrada.defecto = DEFECTO;
})();
