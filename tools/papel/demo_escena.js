/* Página de banco de assets/papel/escena.js (se arma con banco.pagina y se mira con captura.py).
   Arriba, una aldea con capas en parallax, piezas tocables con nombre y un rótulo HTML anclado.
   Abajo, la escena de rendimiento: 150 nodos, 20 de ellos en movimiento cuando se mide.
     window.demoEscena.medir(ms)   -> { fpsP5, fpsMedio, cuadros, msDibujoMedio, ... }
     window.demoEscena.quieta(ms)  -> cuántos cuadros dibujó una escena quieta en ese tiempo (debe ser 0)
     window.demoEscena.espejo()    -> las cajas de los botones del espejo, en px CSS
     window.demoEscena.comprobar() -> { ok, fallas, ... }: scroll al medir, ancestro escalado y alFrente con foco,
                                      que solo se ven en un navegador de verdad. Se corre con
                                      captura.py --guion <archivo con: async () => window.demoEscena.comprobar()> */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo;
  var banco = document.getElementById('banco');
  /* En pantalla ancha, las dos escenas lado a lado; en el celular, una sobre otra. */
  banco.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:8px;max-width:1340px;align-items:start';
  /* body.ver-espejo deja ver las cajas de los botones (para la captura). */
  var css = document.createElement('style');
  css.textContent = '.ver-espejo .pp-espejo__b{background:rgba(30,20,38,.14);outline:2px dashed #1E1426;outline-offset:-2px}';
  document.head.appendChild(css);

  function bloque(titulo) {
    var caja = document.createElement('section'), h = document.createElement('h2'), d = document.createElement('div');
    h.textContent = titulo;
    h.style.cssText = 'font-size:15px;margin:6px 0 4px;font-weight:800';
    caja.appendChild(h); caja.appendChild(d);
    banco.appendChild(caja);
    return d;
  }

  /* ================= 1. Aldea: capas, cámara, toque, espejo y ancla ================= */
  var E = PP.escena(bloque('Aldea: capas en parallax, piezas tocables y un rótulo anclado'), { ancho: 800, alto: 450, nombre: 'Aldea de papel' });
  E.capa('cielo', { profundidad: 0.15, z: -3 });
  E.capa('lejos', { profundidad: 0.45, z: -2 });
  E.capa('fija', { profundidad: 0, z: 10 });

  E.nodo({ pieza: C.sol(), x: 700, y: 70, capa: 'cielo' });
  [[90, 60, 1], [330, 95, 0.8], [560, 50, 1.1], [860, 90, 0.9]].forEach(function (q) { E.nodo({ pieza: C.nube(), x: q[0], y: q[1], escala: q[2], capa: 'cielo' }); });
  [[140, 250, 1.5], [420, 262, 1.2], [700, 248, 1.6], [960, 258, 1.3]].forEach(function (q) { E.nodo({ pieza: C.montana(), x: q[0], y: q[1], escala: q[2], capa: 'lejos' }); });
  [[60, 300], [250, 306], [540, 302], [830, 304]].forEach(function (q) { E.nodo({ pieza: C.arbol({ color: '#7FA86B' }), x: q[0], y: q[1], escala: 0.7, capa: 'lejos' }); });

  var orden = 1;
  var casa = E.nodo({ id: 'casa', pieza: C.casa(), x: 240, y: 300, escala: 1.5, toque: true, nombre: 'Yellow house', orden: orden++ });
  E.nodo({ id: 'casa-azul', pieza: C.casa({ color: '#8FB8D9', techo: '#3E5C8A' }), x: 660, y: 318, escala: 1.2, toque: true, nombre: 'Blue house', orden: orden++ });
  [[110, 330], [370, 336], [520, 330], [800, 336], [930, 330]].forEach(function (q, i) {
    E.nodo({ id: 'arbol-' + i, pieza: C.arbol(), x: q[0], y: q[1], toque: true, nombre: 'Tree ' + (i + 1), orden: orden++ });
  });
  E.nodo({ pieza: C.arbusto(), x: 455, y: 362 });
  /* Tarjetas que se arrastrarían: una posada, una girada, una levantada y una grande. */
  E.nodo({ id: 't47', pieza: C.tarjeta({ texto: '47' }), x: 150, y: 405, arrastra: true, toque: true, nombre: 'Card 47', orden: orden++ });
  E.nodo({ id: 't12', pieza: C.tarjeta({ texto: '12' }), x: 250, y: 405, angulo: 0.18, arrastra: true, toque: true, nombre: 'Card 12', orden: orden++ });
  E.nodo({ id: 't34', pieza: C.tarjeta({ texto: '3/4' }), x: 350, y: 398, elev: 0.9, z: 5, arrastra: true, toque: true, nombre: 'Card three quarters', orden: orden++ });
  E.nodo({ id: 't8', pieza: C.tarjeta({ texto: '8' }), x: 470, y: 392, escala: 1.3, arrastra: true, toque: true, nombre: 'Card 8', orden: orden++ });
  /* Piezas chicas: su zona de toque crece hasta 44 px CSS. */
  [[560, 410], [660, 410], [760, 410]].forEach(function (q, i) {
    E.nodo({ id: 'gema-' + i, pieza: C.gema({ color: ['#3FA7C9', '#E07A3F', '#7A5CA8'][i] }), x: q[0], y: q[1], escala: 0.5, toque: true, nombre: 'Gem ' + (i + 1), orden: orden++ });
  });
  /* Marcador fijo: no se mueve con la cámara. */
  [0, 1, 2].forEach(function (i) { E.nodo({ pieza: C.estrella({ r: 15 }), x: 36 + i * 40, y: 34, capa: 'fija' }); });
  E.nodo({ id: 'ayuda', pieza: C.gema({ color: '#C2453A' }), x: 766, y: 36, escala: 0.8, capa: 'fija', toque: true, nombre: 'Help', orden: 0 });

  E.camara.x = 70;                       /* la cámara corrida: cada capa se desplaza según su profundidad */

  var rotulo = document.createElement('div');
  rotulo.textContent = 'HTML label';
  rotulo.style.cssText = 'background:#FFF6DC;color:#1E1426;font:800 13px system-ui,sans-serif;padding:3px 8px;border-radius:6px;border:2px solid #1E1426;white-space:nowrap;pointer-events:none';
  E.ancla(casa, rotulo, { lado: 'arriba', dy: -4, dentro: true });

  /* Tocar una pieza la levanta o la posa (lo de verdad lo hará entrada.js). */
  var dato = document.createElement('p');
  dato.style.cssText = 'margin:4px 0;font-size:13px;min-height:18px';
  E.el.parentNode.parentNode.appendChild(dato);
  function contar() {
    var e = E.estado();
    dato.textContent = 'cuadros ' + e.cuadros + ' · dibujados ' + e.dibujados + ' de ' + e.nodos + ' · botones ' + e.botones + ' · escala CSS ' + E.escalaCss.toFixed(3) + (E.vertical ? ' · vertical' : ' · horizontal');
  }
  E.el.addEventListener('pointerdown', function (ev) {
    var p = E.aLienzo(ev.clientX, ev.clientY), n = E.enPunto(p.x, p.y);
    if (n) { n.elev = n.elev > 0 ? 0 : 0.9; if (n.elev) n.alFrente(); E.pedir(); }
    setTimeout(contar, 60);
  });
  E.alCambiarTamano(function () { setTimeout(contar, 60); });
  setTimeout(contar, 120);

  /* ================= 2. Rendimiento: 150 nodos, 20 en movimiento ================= */
  var E2 = PP.escena(bloque('Rendimiento: 150 nodos, 20 se mueven al medir'), { ancho: 800, alto: 450, nombre: 'Banco de rendimiento' });
  E2.capa('atras', { profundidad: 0.5, z: -1 });
  var hacer = [
    function () { return C.arbol(); }, function () { return C.casa(); }, function () { return C.arbusto(); }, function () { return C.nube(); },
    function () { return C.tarjeta({ texto: '5' }); }, function () { return C.gema(); }, function () { return C.casa({ color: '#8FB8D9', techo: '#3E5C8A' }); }
  ];
  var s = 11;
  function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  var moviles = [], k, nodo;
  for (k = 0; k < 150; k++) {
    nodo = E2.nodo({ pieza: hacer[k % hacer.length](), x: 30 + azar() * 740, y: 30 + azar() * 390, escala: 0.55 + azar() * 0.25, capa: k % 5 === 0 ? 'atras' : 'escena' });
    if (k % 7 === 3 && moviles.length < 20) {
      /* De los 20 que se mueven, 8 llevan nombre y toque: sus botones del espejo también se mueven. */
      if (moviles.length < 8) { nodo.toque = true; nodo.nombre = 'Moving piece ' + (moviles.length + 1); nodo.arrastra = true; }
      nodo.z = 3; nodo.datos = { x: nodo.x, y: nodo.y, f: azar() * 6.28 };
      moviles.push(nodo);
    }
  }

  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  window.demoEscena = {
    E: E, E2: E2,
    /* Mueve los 20 durante ms y mide el tiempo entre cuadros. FPS percentil 5 = 1000 / (percentil 95 de la duración). */
    medir: function (ms, conCamara) {
      ms = ms || 4000;
      return new Promise(function (listo) {
        var tiempos = [], dibujo = 0, ini = performance.now(), ult = ini, c0 = E2.estado().cuadros, w0 = E2.estado().escrituras, n = 0;
        var quitar = PP.reloj.alCuadro(function () {
          var a = performance.now(), i, m, t = (a - ini) / 1000;
          if (n > 5) { tiempos.push(a - ult); dibujo += E2.estado().msUltimo; }   /* los primeros cuadros calientan */
          ult = a; n++;
          for (i = 0; i < moviles.length; i++) {
            m = moviles[i];
            m.x = m.datos.x + Math.sin(t * 2 + m.datos.f) * 60; m.y = m.datos.y + Math.cos(t * 1.6 + m.datos.f) * 30;
            m.angulo = Math.sin(t * 3 + m.datos.f) * 0.2; m.elev = i % 4 === 0 ? 0.5 + 0.5 * Math.sin(t * 2.5) : 0;
          }
          if (conCamara) E2.camara.x = Math.sin(t) * 40;
          E2.pedir();
          if (a - ini < ms) return true;
          quitar();
          var e = E2.estado(), p95 = percentil(tiempos, 0.95), medio = tiempos.reduce(function (x, y) { return x + y; }, 0) / (tiempos.length || 1);
          listo({
            fpsP5: +(1000 / p95).toFixed(1), fpsMedio: +(1000 / medio).toFixed(1), msCuadroP95: +p95.toFixed(2), msDibujoMedio: +(dibujo / (tiempos.length || 1)).toFixed(2),
            cuadros: e.cuadros - c0, medidos: tiempos.length, dibujados: e.dibujados, nodos: e.nodos, moviles: moviles.length, botones: e.botones, escriturasEspejo: e.escrituras - w0,
            lienzo: E2.lienzo.width + 'x' + E2.lienzo.height, dpr: PP.dpr(), camara: !!conCamara, elevada: typeof PP.dibujarElevada === 'function'
          });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    },
    /* Una escena quieta no dibuja: se espera ms y se cuenta. */
    quieta: function (ms) {
      return new Promise(function (listo) {
        setTimeout(function () {
          var a = E.estado().cuadros, b = E2.estado().cuadros;
          setTimeout(function () { listo({ cuadrosAldea: E.estado().cuadros - a, cuadrosRendimiento: E2.estado().cuadros - b, ms: ms || 1500 }); }, ms || 1500);
        }, 300);
      });
    },
    /* Comprobaciones que solo se pueden hacer en un navegador de verdad (jsdom no maqueta). Devuelve { ok, ... }:
       1. medir la escena no hace saltar el scroll de una página desplazada hasta el fondo;
       2. con un ancestro escalado (transform o zoom) el lienzo guarda su proporción, el botón queda sobre
          la pieza y mide 44 px en pantalla;
       3. n.alFrente() no cambia el orden de tabulación ni quita el foco. */
    comprobar: async function () {
      /* Tras cada espera, cada escena procesa lo pendiente (medir y dibujar) aunque el cuadro venga tarde: con la
         máquina cargada un cuadro puede tardar más que la espera, y la comprobación pasaría sin haber medido. */
      var vivas = [E, E2];
      var espera = function (ms) { return new Promise(function (r) { setTimeout(function () { vivas.forEach(function (x) { x.dibujarYa(); }); r(); }, ms); }); };
      var out = { ok: true }, fallas = [];
      function exigir(cond, que, dato) { if (!cond) { out.ok = false; fallas.push(que + ' -> ' + JSON.stringify(dato)); } }
      var cerca = function (a, b, m) { return Math.abs(a - b) <= (m === undefined ? 1 : m); };

      /* 1. Scroll: relleno arriba, página al fondo, y se mide de las tres formas. */
      document.body.style.paddingTop = '1200px';
      await espera(150);
      window.scrollTo(0, 1e6); await espera(80);
      var s0 = window.scrollY;
      E.reajustar(); E2.reajustar();
      var s1 = window.scrollY;
      window.dispatchEvent(new Event('resize')); await espera(150);
      var s2 = window.scrollY;
      if (PP.calidad && PP.calidad.fijar && PP.calidad.nivel) { var niv = PP.calidad.nivel(); PP.calidad.fijar(niv === 0 ? 1 : 0, 'demo'); await espera(120); PP.calidad.fijar(niv, 'demo'); await espera(120); }
      var s3 = window.scrollY;
      /* 'contener' con alto propio (el caso previsto) y sin él (el truco de medir acorta la página un instante). */
      var dc = document.createElement('div'), dn = document.createElement('div');
      dc.style.cssText = 'height:160px;grid-column:1/-1'; dn.style.cssText = 'grid-column:1/-1';
      banco.appendChild(dc); banco.appendChild(dn);
      var Ec = PP.escena(dc, { ajuste: 'contener', nombre: 'Contener' }), En = PP.escena(dn, { ajuste: 'contener', nombre: 'Contener sin alto' });
      vivas.push(Ec, En);
      await espera(150);
      window.scrollTo(0, 1e6); await espera(80);
      var s4 = window.scrollY;
      Ec.reajustar(); var s5 = window.scrollY;
      En.reajustar(); var s6 = window.scrollY;
      window.dispatchEvent(new Event('resize')); await espera(150);
      var s7 = window.scrollY;
      out.scroll = { fondo: s0, trasReajustar: s1, trasResize: s2, trasCalidad: s3, fondoConContener: s4, contenerConAlto: s5, contenerSinAlto: s6, contenerResize: s7,
        contener: Ec.lienzo.getBoundingClientRect().width.toFixed(1) + 'x' + Ec.lienzo.getBoundingClientRect().height.toFixed(1) };
      exigir(s0 > 100, 'la página no llegó a desplazarse', s0);
      exigir(s1 === s0 && s2 === s0 && s3 === s0, 'medir en modo ancho movió el scroll', [s0, s1, s2, s3]);
      exigir(s5 === s4 && s6 === s4 && s7 === s4, 'medir en modo contener movió el scroll', [s4, s5, s6, s7]);
      exigir(cerca(Ec.lienzo.getBoundingClientRect().height, 160), 'contener no cabe en el alto del contenedor', out.scroll.contener);
      Ec.destruir(); En.destruir(); dc.remove(); dn.remove();
      document.body.style.paddingTop = ''; window.scrollTo(0, 0);
      await espera(100);

      /* 2. Ancestro escalado: contenedor de 400 px, escena 800 × 450, pieza de 100 × 60 en el centro. */
      var pz = PP.pieza({ forma: PP.formas.rect(100, 60), recto: true, color: '#E07A3F', altura: 2 });
      async function caso(nombre, estilo, factor) {
        var fuera = document.createElement('div'), d = document.createElement('div');
        fuera.style.cssText = estilo + ';grid-column:1/-1;width:400px'; d.style.cssText = 'width:400px';
        fuera.appendChild(d); banco.appendChild(fuera);
        var Ee = PP.escena(d, { ancho: 800, alto: 450, nombre: 'Escalada' });
        vivas.push(Ee);
        var n = Ee.nodo({ pieza: pz, x: 400, y: 225, toque: true, nombre: 'Pieza ' + nombre });
        await espera(150);
        var r = Ee.lienzo.getBoundingClientRect(), b = n.el.getBoundingClientRect(), c = Ee.cajaToque(n);
        var p0 = Ee.aPantalla(c.x, c.y), p1 = Ee.aPantalla(c.x + c.w, c.y + c.h), cen = Ee.aPantalla(400, 225);
        var bajo = document.elementFromPoint(cen.x, cen.y), q = Ee.aLienzo(cen.x, cen.y), tocado = Ee.enPunto(q.x, q.y);
        var res = {
          lienzo: +r.width.toFixed(1) + 'x' + +r.height.toFixed(1), proporcion: +(r.width / r.height).toFixed(3), escalaCss: Ee.escalaCss, escalaAncestro: +Ee.escalaAncestro.toFixed(3),
          boton: [+(b.left - r.left).toFixed(1), +(b.top - r.top).toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)],
          caja: [+(p0.x - r.left).toFixed(1), +(p0.y - r.top).toFixed(1), +(p1.x - p0.x).toFixed(1), +(p1.y - p0.y).toFixed(1)],
          memoria: Ee.lienzo.width + 'x' + Ee.lienzo.height, bajoElCentro: bajo && bajo.getAttribute('data-nodo'), enPunto: tocado && tocado.id
        };
        exigir(cerca(r.width, 400 * factor) && cerca(r.width / r.height, 800 / 450, 0.01), nombre + ': el lienzo no guarda su tamaño o su proporción', res.lienzo);
        exigir(cerca(Ee.escalaCss, 0.5, 0.001) && cerca(Ee.escalaAncestro, factor, 0.011), nombre + ': escalas', [Ee.escalaCss, Ee.escalaAncestro]);
        exigir(cerca(res.boton[0], res.caja[0]) && cerca(res.boton[1], res.caja[1]) && cerca(res.boton[2], res.caja[2]) && cerca(res.boton[3], res.caja[3]), nombre + ': el botón no coincide con la caja de toque', [res.boton, res.caja]);
        exigir(b.width >= 43.9 && b.height >= 43.9, nombre + ': el botón mide menos de 44 px en pantalla', res.boton);
        exigir(bajo === n.el && tocado === n, nombre + ': el centro de la pieza no da su botón o su nodo', [res.bajoElCentro, res.enPunto]);
        Ee.destruir(); fuera.remove();
        return res;
      }
      out.sinEscala = await caso('sin escala', '', 1);
      out.transform = await caso('transform 0.5', 'transform:scale(0.5);transform-origin:0 0', 0.5);
      out.zoom = await caso('zoom 0.5', 'zoom:0.5', 0.5);
      out.transformDoble = await caso('transform 1.5', 'transform:scale(1.5);transform-origin:0 0;margin-bottom:120px', 1.5);

      /* 3. alFrente y tabulación: tres piezas con el mismo orden; la primera pasa al frente con el foco puesto. */
      var d3 = document.createElement('div'); d3.style.cssText = 'grid-column:1/-1;max-width:400px'; banco.appendChild(d3);
      var E3 = PP.escena(d3, { nombre: 'Tabulación' }), tres = ['a', 'b', 'c'].map(function (id, i) { return E3.nodo({ id: id, pieza: pz, x: 200 + i * 200, y: 225, toque: true, nombre: 'Piece ' + id }); });
      vivas.push(E3);
      await espera(120);
      var dom = function () { return Array.prototype.map.call(E3.espejo.children, function (b) { return b.getAttribute('data-nodo'); }).join(''); };
      var antes = dom(), eventos = 0, cuenta = function () { eventos++; };
      tres[0].el.focus(); tres[0].el.addEventListener('blur', cuenta); tres[0].el.addEventListener('focus', cuenta);
      tres[0].alFrente(); await espera(120);
      out.alFrente = { antes: antes, despues: dom(), foco: document.activeElement === tres[0].el, eventosDeFoco: eventos, encima: E3.nodos[E3.nodos.length - 1].id };
      exigir(antes === 'abc' && dom() === 'abc', 'alFrente cambió el orden de tabulación', out.alFrente);
      exigir(out.alFrente.foco && eventos === 0 && out.alFrente.encima === 'a', 'alFrente perdió el foco o no pasó la pieza al frente', out.alFrente);
      tres[0].el.blur(); E3.destruir(); d3.remove();

      out.fallas = fallas;
      return out;
    },
    espejo: function () {
      return Array.prototype.map.call(document.querySelectorAll('.pp-espejo__b'), function (b) {
        var r = b.getBoundingClientRect();
        return { nodo: b.getAttribute('data-nodo'), nombre: b.getAttribute('aria-label'), oculto: b.hidden, x: Math.round(r.left), y: Math.round(r.top), w: +r.width.toFixed(1), h: +r.height.toFixed(1), toque: getComputedStyle(b).touchAction };
      });
    }
  };
})();
