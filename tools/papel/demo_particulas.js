/* Página de banco de assets/papel/particulas.js (se arma con banco.pagina y se mira con captura.py).
   Una aldea de papel y un botón por efecto; tocar la escena suelta recortes en ese punto.
     node -e "require('./tools/papel/banco').pagina('particulas', { modulos: ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', 'particulas.js', 'interfaz.js'], guion: 'tools/papel/demo_particulas.js' })"
   window.__demoParticulas:
     medir()                    -> { fallas: [...], ...datos }: lo que solo se ve en un navegador de verdad (píxeles que cambian
                                   y vuelven a quedar iguales, sueño del reloj, duración real). fallas vacía = bien.
     congelar(efecto, ms, o)    -> pone el reloj en manual, dispara 'confeti' | 'recortes' | 'brillo' | 'lluvia' | 'todo' y deja
                                   el cuadro de los ms pedidos, para la captura. reanudar() devuelve el reloj.
     fps(ms, { moviles, vivas }) -> FPS (percentil 5) y costo propio por cuadro con la reserva llena sobre 150 nodos.
                                   vivas: 0 mide la misma escena sin partículas (para comparar). */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo || {}, UI = PP.ui;
  var banco = document.getElementById('banco');

  var css = document.createElement('style');
  css.textContent =
    '.d-botones{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:12px}' +
    '.d-b{min-height:48px;padding:6px 10px;font:800 16px/1.15 system-ui,sans-serif;color:#1E1426;background:#FFF6DF;border:2px solid #5A4630;border-radius:10px;cursor:pointer}' +
    '.d-b:focus-visible{outline:3px solid #1E1426;outline-offset:2px}' +
    '.d-estado{margin:10px 2px 0;font:600 15px/1.3 system-ui,sans-serif;color:#1E1426;min-height:20px}' +
    '.d-escena{touch-action:manipulation;cursor:pointer;border-radius:10px;overflow:hidden}';
  document.head.appendChild(css);

  var caja = document.createElement('div');
  caja.className = 'd-escena';
  banco.appendChild(caja);
  var E = PP.escena(caja, { ancho: 800, alto: 450, nombre: 'Paper village' });
  if (!E) { banco.textContent = 'No Canvas here.'; window.__demoParticulas = { medir: function () { return { fallas: ['sin Canvas'] }; } }; return; }

  /* ----- La aldea: lo de siempre del catálogo, por capas ----- */
  function pz(nombre, o) { return typeof C[nombre] === 'function' ? C[nombre](o) : null; }
  function pon(nombre, o, props) { var p = pz(nombre, o); if (!p) return null; props.pieza = p; return E.nodo(props); }
  E.capa('cielo', { profundidad: 0.2, z: -3 });
  E.capa('lejos', { profundidad: 0.5, z: -2 });
  pon('sol', null, { x: 690, y: 76, capa: 'cielo' });
  [[110, 70, 1], [360, 104, 0.8], [560, 56, 1.05]].forEach(function (q) { pon('nube', null, { x: q[0], y: q[1], escala: q[2], capa: 'cielo' }); });
  [[150, 262, 1.5], [450, 270, 1.2], [720, 258, 1.6]].forEach(function (q) { pon('montana', null, { x: q[0], y: q[1], escala: q[2], capa: 'lejos' }); });
  pon('casa', null, { x: 230, y: 304, escala: 1.4 });
  pon('casa', { color: '#8FB8D9', techo: '#3E5C8A' }, { x: 610, y: 318, escala: 1.15 });
  [[90, 334], [370, 338], [480, 330], [740, 336]].forEach(function (q) { pon('arbol', null, { x: q[0], y: q[1] }); });
  pon('arbusto', null, { x: 430, y: 366 });
  var carta = pon('tarjeta', { texto: '12' }, { x: 300, y: 404, toque: true, nombre: 'Card 12' });
  pon('tarjeta', { texto: '47' }, { x: 400, y: 404, angulo: 0.1, toque: true, nombre: 'Card 47' });
  var gema = pon('gema', null, { x: 520, y: 402, toque: true, nombre: 'Gem' });
  [0, 1, 2].forEach(function (i) { pon('estrella', { r: 15 }, { x: 40 + i * 40, y: 36 }); });

  var pa = PP.particulas(E, { semilla: 7 });

  /* ----- Botones (textos de la página de banco, no del motor) ----- */
  var fila = document.createElement('div'); fila.className = 'd-botones'; banco.appendChild(fila);
  var estado = document.createElement('p'); estado.className = 'd-estado'; estado.setAttribute('aria-live', 'off'); banco.appendChild(estado);
  var hojas = null, nieve = null, terminados = 0;
  function boton(texto, fn) {
    var b;
    if (UI && typeof UI.boton === 'function') b = UI.boton({ texto: texto, alPulsar: fn });
    else { b = document.createElement('button'); b.type = 'button'; b.className = 'd-b'; b.textContent = texto; b.addEventListener('click', fn); }
    fila.appendChild(b);
    return b;
  }
  function centro(n, dy) { return n ? { x: n.x, y: n.y + (dy || 0) } : { x: 400, y: 300 }; }
  var acciones = {
    confeti: function (o) { o = o || {}; o.alTerminar = function () { terminados++; pintar(); }; return pa.confeti(400, 250, o); },
    recortes: function (o) { var p = centro(carta, -20); return pa.recortes(p.x, p.y, o); },
    brillo: function (o) { var p = centro(gema, -6); return pa.brillo(p.x, p.y, o); },
    hojas: function () { if (hojas && hojas.activa) { hojas.parar(); hojas = null; } else hojas = pa.lluvia(); },
    nieve: function () { if (nieve && nieve.activa) { nieve.parar(); nieve = null; } else nieve = pa.lluvia({ formas: ['circulo'], colores: ['#FFFDF4', '#F6ECD2'], n: 18 }); },
    parar: function () { pa.parar(); hojas = nieve = null; }
  };
  boton('Confetti', function () { acciones.confeti(); });
  boton('Snips', function () { acciones.recortes(); });
  boton('Sparkle', function () { acciones.brillo(); });
  boton('Leaves on / off', function () { acciones.hojas(); pintar(); });
  boton('Snow on / off', function () { acciones.nieve(); pintar(); });
  boton('Stop all', function () { acciones.parar(); pintar(); });
  /* Tocar la escena: recortes en ese punto (ratón o dedo). */
  E.el.addEventListener('pointerdown', function (ev) {
    var p = E.aLienzo(ev.clientX, ev.clientY, pa.nodo.capa);
    pa.recortes(p.x, p.y);
  });

  var texto = '';
  function pintar() {
    var e = pa.estado(), t = 'alive ' + e.vivas + ' of ' + e.max + ' · rains ' + e.lluvias + ' · confetti finished ' + terminados +
      ' · own cost ' + (e.msSim + e.msDibujo).toFixed(1) + ' ms · scene frames ' + E.estado().cuadros;
    if (t !== texto) { texto = t; estado.textContent = t; }
  }
  PP.reloj.alCuadro(function () { pintar(); return false; }, PP.reloj.ORDEN.escena + 1);
  pintar();

  /* ----- Ayudas para medir ----- */
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* Espera a que se cumpla la condición (o a que pase el tope), mirando cada 40 ms. */
  function hasta(cond, tope) {
    var t0 = performance.now();
    return new Promise(function (r) { (function mira() { if (cond() || performance.now() - t0 > tope) r(); else setTimeout(mira, 40); })(); });
  }
  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  /* Los píxeles del lienzo de la escena, reducidos a 400 de ancho (basta para saber si algo cambió). */
  var chico = document.createElement('canvas'), gch = null;
  function foto() {
    chico.width = 400; chico.height = 225;
    gch = gch || chico.getContext('2d', { willReadFrequently: true });
    gch.clearRect(0, 0, 400, 225);
    gch.drawImage(E.lienzo, 0, 0, 400, 225);
    return gch.getImageData(0, 0, 400, 225).data;
  }
  function distintos(a, b) {
    var n = 0, i;
    for (i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++;
    return n;
  }

  window.__demoParticulas = {
    E: E, pa: pa, acciones: acciones,

    congelar: function (efecto, ms, o) {
      PP.reloj.manual(true);
      PP.reloj.avanzar(400);                       /* que el precalentado y el primer cuadro ya estén */
      if (efecto === 'todo') { acciones.confeti(o); acciones.recortes(); acciones.brillo(); if (!hojas) acciones.hojas(); }
      else if (efecto === 'lluvia') { if (!hojas) acciones.hojas(); if (o && o.nieve && !nieve) acciones.nieve(); }
      else if (acciones[efecto]) acciones[efecto](o);
      PP.reloj.avanzar(ms || 400);
      pintar();
      return pa.estado();
    },
    reanudar: function () { PP.reloj.manual(false); PP.reloj.pedir(); },

    medir: async function () {
      var fallas = [], out = { fallas: fallas };
      function exigir(cond, que, dato) { if (!cond) fallas.push(que + ' -> ' + JSON.stringify(dato)); }
      var f = PP.ajustes.particulas, mov = PP.ajustes.movimiento !== false;
      PP.reloj.manual(false);
      pa.parar(); hojas = nieve = null;
      await espera(700);                           /* precalentado y escena en reposo */
      var hijos = E.el.children.length, botones = E.espejo ? E.espejo.children.length : 0;
      var base = foto(), c0 = E.estado().cuadros;
      await espera(400);
      out.cuadrosEnReposo = E.estado().cuadros - c0;
      exigir(out.cuadrosEnReposo === 0, 'la escena quieta dibujó cuadros', out.cuadrosEnReposo);

      /* Confeti: cambia píxeles, dura menos de 1,5 s y deja la escena exactamente como estaba. */
      /* Las duraciones se miden con el reloj del motor (el tiempo que ven las partículas): leer los píxeles
         del lienzo atasca la página un momento, más con la CPU frenada, y el reloj no cuenta más de 50 ms
         por cuadro. El tiempo real se anota al lado. */
      var fin = 0, tFin = 0, rFin = 0, t0 = performance.now(), r0 = PP.reloj.ahora();
      var n = pa.confeti(400, 250, { alTerminar: function () { fin++; tFin = performance.now() - t0; rFin = PP.reloj.ahora() - r0; } });
      out.confeti = { emitidas: n, esperadas: mov && f > 0 ? Math.max(1, Math.round(40 * f)) : 0 };
      exigir(n === out.confeti.esperadas, 'confeti no emitió lo esperado', out.confeti);
      await espera(380);
      out.confeti.vivasAMitad = pa.estado().vivas;
      out.confeti.pixelesAMitad = distintos(base, foto());
      if (n) exigir(out.confeti.vivasAMitad === n && out.confeti.pixelesAMitad > 150, 'a mitad del confeti no se ve papel volando', out.confeti);
      var bajo = document.elementFromPoint(E.lienzo.getBoundingClientRect().left + 20, E.lienzo.getBoundingClientRect().top + 120);
      exigir(bajo === E.lienzo, 'algo tapa el lienzo mientras vuela el confeti', bajo && bajo.className);
      await hasta(function () { return fin > 0; }, 5000);
      await espera(150);
      out.confeti.msFinMotor = Math.round(rFin); out.confeti.msFinReal = Math.round(tFin); out.confeti.avisos = fin; out.confeti.vivasAlFinal = pa.estado().vivas;
      out.confeti.pixelesAlFinal = distintos(base, foto());
      exigir(fin === 1 && pa.estado().vivas === 0, 'el confeti no terminó o avisó mal', out.confeti);
      exigir(!n || (rFin > 900 && rFin < 1500), 'el confeti no duró entre 0,9 y 1,5 s del reloj del motor', out.confeti.msFinMotor);
      exigir(out.confeti.pixelesAlFinal === 0, 'tras el confeti la escena no quedó limpia', out.confeti.pixelesAlFinal);
      c0 = E.estado().cuadros;
      await espera(400);
      exigir(E.estado().cuadros === c0, 'tras el confeti la escena siguió dibujando', E.estado().cuadros - c0);

      /* Recortes y brillo. */
      r0 = PP.reloj.ahora();
      var nr = pa.recortes(300, 380), nb = pa.brillo(520, 396);
      await espera(200);
      out.cortos = { recortes: nr, brillo: nb, pixeles: distintos(base, foto()) };
      if (f > 0) exigir(nb >= 1 && out.cortos.pixeles > 20, 'recortes y brillo no se ven', out.cortos);
      await hasta(function () { return pa.estado().vivas === 0; }, 5000);
      out.cortos.msFinMotor = Math.round(PP.reloj.ahora() - r0);
      await espera(150);
      out.cortos.vivasAlFinal = pa.estado().vivas; out.cortos.pixelesAlFinal = distintos(base, foto());
      exigir(pa.estado().vivas === 0 && out.cortos.pixelesAlFinal === 0 && out.cortos.msFinMotor < 1100, 'recortes o brillo no terminaron limpios en 1 s del reloj del motor', out.cortos);

      /* Lluvia: se sostiene, mantiene el reloj despierto, y al pararla queda limpio y dormido. */
      var ll = pa.lluvia(), objetivo = mov && f > 0 ? Math.max(1, Math.round(14 * f)) : 0;
      await espera(700);
      c0 = E.estado().cuadros;
      await espera(500);
      out.lluvia = { vivas: pa.estado().vivas, objetivo: objetivo, cuadrosEnMedioSegundo: E.estado().cuadros - c0, pixeles: distintos(base, foto()) };
      exigir(pa.estado().vivas >= objetivo - 3 && pa.estado().vivas <= objetivo, 'la lluvia no sostiene su densidad', out.lluvia);
      if (objetivo) exigir(out.lluvia.cuadrosEnMedioSegundo >= 8 && out.lluvia.pixeles > 20, 'la lluvia no se ve o no se mueve', out.lluvia);
      ll.parar();
      await hasta(function () { return pa.estado().vivas === 0; }, 5000);
      await espera(200);
      c0 = E.estado().cuadros;
      await espera(400);
      out.lluvia.vivasAlParar = pa.estado().vivas; out.lluvia.pixelesAlParar = distintos(base, foto()); out.lluvia.cuadrosDormida = E.estado().cuadros - c0;
      exigir(pa.estado().vivas === 0 && out.lluvia.pixelesAlParar === 0 && out.lluvia.cuadrosDormida === 0, 'al parar la lluvia no quedó limpio y dormido', out.lluvia);

      /* Movimiento reducido, puesto a mano: nada sale, y el aviso llega igual. */
      var red = 0;
      PP.ajustes.movimiento = false;
      out.reducido = { confeti: pa.confeti(400, 250, { alTerminar: function () { red++; } }), recortes: pa.recortes(1, 1) };
      await espera(150);
      out.reducido.avisos = red; out.reducido.vivas = pa.estado().vivas;
      PP.ajustes.movimiento = mov;
      exigir(out.reducido.confeti === 0 && out.reducido.recortes === 0 && red === 1 && out.reducido.vivas === 0, 'movimiento reducido', out.reducido);

      /* No agrega nada a la página: ni elementos sobre la escena ni botones al espejo. */
      out.pagina = { hijos: E.el.children.length - hijos, botones: (E.espejo ? E.espejo.children.length : 0) - botones, nodoTocable: !!pa.nodo.toque };
      exigir(out.pagina.hijos === 0 && out.pagina.botones === 0 && !out.pagina.nodoTocable, 'las partículas agregaron algo a la página', out.pagina);
      out.estado = pa.estado();
      out.nivel = PP.calidad && PP.calidad.estado ? PP.calidad.estado().nombre : null;
      out.dpr = PP.dpr(); out.lienzo = E.lienzo.width + 'x' + E.lienzo.height;
      pintar();
      return out;
    },

    /* Reserva llena sobre una escena de 150 nodos. Se mide el tiempo entre cuadros y el costo propio. */
    fps: function (ms, o) {
      o = o || {};
      ms = ms || 4000;
      var quiere = o.vivas === undefined ? 120 : o.vivas, moviles = o.moviles || 0;
      PP.reloj.manual(false);
      pa.parar();
      caja.style.display = 'none'; fila.style.display = 'none';
      var d = document.createElement('div');
      banco.insertBefore(d, banco.firstChild);
      var E2 = PP.escena(d, { ancho: 800, alto: 450, nombre: 'Bench' });
      var hacer = ['arbol', 'casa', 'arbusto', 'nube', 'tarjeta', 'gema', 'casa'], s = 11, k, nodo, mov = [];
      function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      for (k = 0; k < 150; k++) {
        nodo = E2.nodo({ pieza: pz(hacer[k % hacer.length], hacer[k % hacer.length] === 'tarjeta' ? { texto: '5' } : null), x: 30 + azar() * 740, y: 30 + azar() * 390, escala: 0.55 + azar() * 0.25 });
        if (k % 7 === 3 && mov.length < moviles) { nodo.z = 3; nodo.datos = { x: nodo.x, y: nodo.y, f: azar() * 6.28 }; mov.push(nodo); }
      }
      var p2 = PP.particulas(E2, { semilla: 3, max: 120 });
      var factor = PP.ajustes.particulas > 0 ? PP.ajustes.particulas : 1;
      return new Promise(function (listo) {
        var tiempos = [], propios = [], vivas = [], dibujo = [], ini = 0, ult = 0, n = 0, quitar;
        function arrancar() {
          ini = performance.now(); ult = ini;
          quitar = PP.reloj.alCuadro(function () {
            var a = performance.now(), i, m, t = (a - ini) / 1000, e = p2.estado(), falta = quiere - e.vivas;
            if (n > 20) { tiempos.push(a - ult); propios.push(e.msSim + e.msDibujo); vivas.push(e.vivas); dibujo.push(E2.estado().msUltimo); }
            ult = a; n++;
            /* La reserva sigue llena todo el rato: se llena y, cada 4 cuadros, entran 14 que reciclan a las 14 más
               viejas antes de que mueran solas (así hay 120 vivas en casi todos los cuadros, no 120 de promedio). */
            if (quiere > 0 && falta > 0) p2.confeti(120 + azar() * 560, 200 + azar() * 180, { n: Math.ceil(falta / factor) });
            else if (quiere > 0 && n % 4 === 0) p2.confeti(120 + azar() * 560, 200 + azar() * 180, { n: Math.ceil(14 / factor) });
            for (i = 0; i < mov.length; i++) {
              m = mov[i];
              m.x = m.datos.x + Math.sin(t * 2 + m.datos.f) * 60; m.y = m.datos.y + Math.cos(t * 1.6 + m.datos.f) * 30; m.angulo = Math.sin(t * 3 + m.datos.f) * 0.2;
            }
            E2.pedir();
            if (a - ini < ms) return true;
            quitar();
            var p95 = percentil(tiempos, 0.95), medio = tiempos.reduce(function (x, y) { return x + y; }, 0) / (tiempos.length || 1);
            var r = {
              fpsP5: +(1000 / p95).toFixed(1), fpsMedio: +(1000 / medio).toFixed(1), msCuadroP95: +p95.toFixed(2),
              msPropioMedio: +(propios.reduce(function (x, y) { return x + y; }, 0) / (propios.length || 1)).toFixed(3), msPropioP95: +percentil(propios, 0.95).toFixed(3), msPropioMax: +Math.max.apply(null, propios.concat([0])).toFixed(3),
              msEscenaMedio: +(dibujo.reduce(function (x, y) { return x + y; }, 0) / (dibujo.length || 1)).toFixed(3),
              vivasMedia: +(vivas.reduce(function (x, y) { return x + y; }, 0) / (vivas.length || 1)).toFixed(1), vivasMin: Math.min.apply(null, vivas.concat([999])),
              cuadros: tiempos.length, nodos: E2.estado().nodos, moviles: mov.length, sombras: PP.ajustes.sombrasVivas !== false,
              nivel: PP.calidad && PP.calidad.estado ? PP.calidad.estado().nombre : null, dpr: PP.dpr(), lienzo: E2.lienzo.width + 'x' + E2.lienzo.height, recicladas: p2.estado().recicladas
            };
            if (!o.dejar) { p2.destruir(); E2.destruir(); d.parentNode.removeChild(d); caja.style.display = ''; fila.style.display = ''; E.reajustar(); }
            listo(r);
            return false;
          }, PP.reloj.ORDEN.logica);
        }
        setTimeout(arrancar, 600);                 /* el precalentado y el primer cuadro no cuentan */
      });
    }
  };
})();
