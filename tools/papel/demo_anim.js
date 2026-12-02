/* Página de banco de assets/papel/anim.js. Cinco cartas de papel en un lienzo de 800 x 450 y un botón por gesto.
   No hay escena todavía en esta página: aquí se dibuja a mano, con PP.dibujarElevada si el núcleo ya la trae.
   Se arma con:  node -e "require('./tools/papel/banco').pagina('anim', { modulos: ['papel.js', 'reloj.js', 'anim.js'], guion: 'tools/papel/demo_anim.js' })"
   Para las capturas: window.__demo.congelar('sacudir', 90) dispara el gesto y deja el cuadro de los 90 ms.
   Con el reloj de verdad: window.__demo.retomar(100) devuelve una promesa con lo que pasó al tomar una carta a mitad de su rechazo.
   Para medir: window.__demo.medir({ nodos: 150, moviendo: 20, ms: 3000 }) devuelve una promesa con los FPS. */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, A = PP.anim, R = PP.reloj;
  var ANCHO = 800, ALTO = 450;
  var banco = document.getElementById('banco');

  var estilo = document.createElement('style');
  estilo.textContent =
    '.d-lienzo{display:block;width:100%;border-radius:10px;touch-action:manipulation}' +
    '.d-botones{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin-top:10px}' +
    '.d-b{min-height:48px;padding:6px 10px;font:700 16px/1.15 system-ui,sans-serif;color:#1E1426;background:#FFF6DF;border:2px solid #5A4630;border-radius:10px;cursor:pointer}' +
    '.d-b:focus-visible{outline:3px solid #1E1426;outline-offset:2px}' +
    '.d-b[aria-pressed="true"]{background:#1E1426;color:#FFF6DF}' +
    '.d-estado{margin:8px 2px 0;font:600 15px/1.3 system-ui,sans-serif;color:#1E1426;min-height:20px}';
  document.head.appendChild(estilo);

  var lienzo = document.createElement('canvas');
  lienzo.className = 'd-lienzo';
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute('aria-label', 'Cinco cartas de papel');
  banco.appendChild(lienzo);
  var ctx = lienzo.getContext('2d');
  var botones = document.createElement('div'); botones.className = 'd-botones'; banco.appendChild(botones);
  var estado = document.createElement('p'); estado.className = 'd-estado'; banco.appendChild(estado);

  /* ----- Piezas: cinco cartas con puntos y un reverso ----- */
  var COLORES = ['#E07A3F', '#3F8FB0', '#7BAE4E', '#C9577A', '#E2B33C'];
  function puntos(k) {
    return function (g) {
      var i, col, fil;
      g.fillStyle = '#FFF6DF';
      for (i = 0; i < k; i++) {
        col = i % 2; fil = Math.floor(i / 2);
        g.beginPath(); g.arc(k === 1 ? 0 : -16 + col * 32, k === 1 ? 0 : -30 + fil * 30, 9, 0, 6.2832); g.fill();
      }
    };
  }
  function reverso(g) {
    var i;
    g.strokeStyle = '#FFF6DF'; g.lineWidth = 3;
    for (i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-34, i * 16 - 10); g.lineTo(34, i * 16 + 10); g.stroke(); }
  }
  var caras = [], dorso = null, fondo = null, i;
  function hacerPiezas() {
    caras = [];
    for (i = 0; i < 5; i++) caras.push(PP.pieza({ forma: PP.formas.rect(92, 124), color: COLORES[i], altura: 2, grosor: 3, semilla: 11 + i, encima: puntos(i + 1) }));
    dorso = PP.pieza({ forma: PP.formas.rect(92, 124), color: '#3B3350', altura: 2, grosor: 3, semilla: 40, encima: reverso });
  }
  /* El fondo se dibuja una vez: tablero y los huecos de abajo (PP.hueco usa sombras: no va por cuadro). */
  function hacerFondo(dpr) {
    var c = document.createElement('canvas'), g, t;
    c.width = Math.round(ANCHO * dpr); c.height = Math.round(ALTO * dpr);
    g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    t = PP.tablero(ANCHO, ALTO);
    if (t) g.drawImage(t.lienzo, 0, 0, ANCHO, ALTO);
    for (i = 0; i < 5; i++) PP.hueco(g, casaX(i) - 50, 330 - 66, 100, 132);
    fondo = c;
  }
  function casaX(k) { return 130 + k * 135; }

  /* ----- Nodos: objetos simples, como los que dará la escena ----- */
  var sucio = true, dibujados = 0;
  var escena = { pedir: function () { sucio = true; R.pedir(); } };
  var nodos = [], extras = [];
  function nodo(pieza, x, y) {
    return { pieza: pieza, x: x, y: y, angulo: 0, escala: 1, escalaX: 1, escalaY: 1, alfa: 1, elev: 0, casa: { x: x, y: y }, escena: escena, boca: false };
  }
  hacerPiezas();
  for (i = 0; i < 5; i++) { nodos.push(nodo(caras[i], casaX(i), 120)); nodos[i].cara = i; nodos[i].angulo = (i - 2) * 0.012; }

  /* ----- Dibujo: solo cuando algo cambió ----- */
  var dpr = 1, escalaCss = 1;
  function medirLienzo() {
    var w = lienzo.clientWidth || ANCHO;
    dpr = PP.dpr(); escalaCss = w / ANCHO;
    lienzo.style.height = Math.round(w * ALTO / ANCHO) + 'px';
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(w * ALTO / ANCHO * dpr);
    hacerFondo(Math.min(2, dpr * escalaCss));
    escena.pedir();
  }
  function pintar(n) {
    if (PP.dibujarElevada) { PP.dibujarElevada(ctx, n.pieza, n.x, n.y, n); return; }
    /* Sin PP.dibujarElevada: la pieza ya dibujada, corrida un poco arriba a la izquierda al levantarse. */
    if (!(n.alfa > 0) || !n.escalaX) return;
    ctx.save();
    ctx.globalAlpha = n.alfa;
    ctx.translate(n.x - 3 * n.elev, n.y - 5 * n.elev); ctx.rotate(n.angulo);
    ctx.scale(n.escala * n.escalaX * (1 + 0.05 * n.elev), n.escala * n.escalaY * (1 + 0.05 * n.elev));
    PP.dibujar(ctx, n.pieza, 0, 0);
    ctx.restore();
  }
  function dibujar() {
    var k = escalaCss * dpr, j;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fondo) ctx.drawImage(fondo, 0, 0, lienzo.width, lienzo.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    for (j = 0; j < extras.length; j++) pintar(extras[j]);
    /* Primero las posadas, después las levantadas (sin ordenar: dos pasadas). */
    for (j = 0; j < nodos.length; j++) if (!(nodos[j].elev > 0.02)) pintar(nodos[j]);
    for (j = 0; j < nodos.length; j++) if (nodos[j].elev > 0.02) pintar(nodos[j]);
    dibujados++;
  }
  R.alCuadro(function () {
    if (!sucio) return false;
    sucio = false; dibujar();
    return false;
  }, R.ORDEN.escena);
  /* El rótulo de estado se refresca aparte, sin depender de los cuadros. */
  function rotular() { estado.textContent = 'Animaciones vivas: ' + A.activas() + ' · cuadros dibujados: ' + dibujados; }

  /* ----- Gestos de la demo: cada uno sobre las cinco cartas, escalonadas ----- */
  var latidos = [], flotes = [];
  function escalonar(fn, paso) {
    var lista = [], j;
    /* El escalonado es coreografía: con menos movimiento se salta (salta: true). */
    function uno(n, k) { return [function () { return A.espera(k * (paso === undefined ? 45 : paso), { salta: true }); }, function () { return fn(n, k); }]; }
    for (j = 0; j < nodos.length; j++) lista.push(uno(nodos[j], j));
    return A.junto(lista);
  }
  function cambiarCara(n) { n.boca = !n.boca; n.pieza = n.boca ? dorso : caras[n.cara]; }
  var gestos = {
    levantar: function () { return escalonar(function (n) { return A.levantar(n); }); },
    posar: function () { return escalonar(function (n) { return A.posar(n, n.casa.x, 330); }); },
    volver: function () { return escalonar(function (n) { return A.volver(n); }); },
    sacudir: function () { return escalonar(function (n) { return A.sacudir(n); }, 0); },
    pop: function () { return escalonar(function (n) { return A.pop(n); }); },
    salir: function () { return escalonar(function (n) { return A.salir(n); }); },
    voltear: function () { return escalonar(function (n) { return A.voltear(n, cambiarCara); }, 70); },
    latir: function () {
      var j;
      if (latidos.length) { for (j = 0; j < latidos.length; j++) latidos[j].parar(); latidos = []; return null; }
      for (j = 0; j < nodos.length; j++) latidos.push(A.latir(nodos[j]));
      if (!latidos[0].activa) latidos = [];          /* con menos movimiento los bucles no arrancan */
      return null;
    },
    flotar: function () {
      var j;
      if (flotes.length) { for (j = 0; j < flotes.length; j++) flotes[j].parar(); flotes = []; return null; }
      for (j = 0; j < nodos.length; j++) flotes.push(A.flotar(nodos[j], { alto: 6, giro: 0.03 }));
      if (!flotes[0].activa) flotes = [];
      return null;
    },
    /* Repartir: dos gestos a la vez sobre la misma carta. Va abajo en arco y se voltea en el aire. */
    repartir: function () {
      return escalonar(function (n) {
        return A.junto([A.posar(n, n.casa.x, n.y > 225 ? 120 : 330), A.voltear(n, cambiarCara)]);
      }, 80);
    },
    /* El rechazo de una pieza: se levanta, va abajo, dice que no y vuelve a casa. La sec es de su carta
       ({ de: n }): si alguien la toma a mitad (levantar o pararTodo), se corta aunque esté en la espera. */
    secuencia: function () {
      return escalonar(function (n) {
        return A.sec([
          function () { return A.levantar(n); },
          function () { return A.posar(n, n.casa.x, 330); },
          function () { return A.espera(120, { salta: true }); },
          function () { return A.sacudir(n); },
          function () { return A.levantar(n); },
          function () { return A.volver(n); }
        ], { de: n });
      }, 90);
    },
    parar: function () { A.pararTodo(); latidos = []; flotes = []; return null; },
    reducido: function () { PP.ajustes.movimiento = PP.ajustes.movimiento === false; return null; }
  };
  var ROTULOS = [
    ['levantar', 'Levantar'], ['posar', 'Posar abajo'], ['volver', 'Volver a casa'], ['sacudir', 'Sacudir'],
    ['pop', 'Aparecer'], ['salir', 'Desaparecer'], ['voltear', 'Voltear'], ['repartir', 'Repartir'], ['latir', 'Latir'], ['flotar', 'Flotar'],
    ['secuencia', 'Secuencia'], ['parar', 'Parar todo'], ['reducido', 'Menos movimiento']
  ];
  var porNombre = {};
  function alPulsar(nombre, b) {
    return function () {
      gestos[nombre]();
      if (nombre === 'latir') b.setAttribute('aria-pressed', latidos.length ? 'true' : 'false');
      if (nombre === 'flotar') b.setAttribute('aria-pressed', flotes.length ? 'true' : 'false');
      if (nombre === 'reducido') b.setAttribute('aria-pressed', PP.ajustes.movimiento === false ? 'true' : 'false');
      if (nombre === 'parar' || nombre === 'reducido') {
        porNombre.latir.setAttribute('aria-pressed', 'false'); porNombre.flotar.setAttribute('aria-pressed', 'false');
        if (nombre === 'reducido') { latidos = []; flotes = []; }
      }
      escena.pedir(); rotular();
    };
  }
  for (i = 0; i < ROTULOS.length; i++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'd-b'; b.textContent = ROTULOS[i][1]; b.setAttribute('data-gesto', ROTULOS[i][0]);
    if (ROTULOS[i][0] === 'latir' || ROTULOS[i][0] === 'flotar' || ROTULOS[i][0] === 'reducido') b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', alPulsar(ROTULOS[i][0], b));
    porNombre[ROTULOS[i][0]] = b;
    botones.appendChild(b);
  }
  /* Tocar una carta la sacude (el «no»). Se busca por su posición de verdad, sin el vaivén que tenga encima. */
  lienzo.addEventListener('pointerdown', function (e) {
    var r = lienzo.getBoundingClientRect(), x = (e.clientX - r.left) / escalaCss, y = (e.clientY - r.top) / escalaCss, j, n;
    for (j = nodos.length - 1; j >= 0; j--) {
      n = nodos[j];
      if (Math.abs(x - A.base(n, 'x')) < 50 && Math.abs(y - A.base(n, 'y')) < 66) { A.sacudir(n); rotular(); return; }
    }
  });

  medirLienzo();
  window.addEventListener('resize', medirLienzo);
  rotular();
  /* Refresca el rótulo cuando el motor se duerme (un suscrito que no pide cuadros). */
  R.alCuadro(function () { rotular(); return false; }, R.ORDEN.escena + 1);

  /* ----- Para las capturas y las mediciones ----- */
  function percentil(v, p) { var o = v.slice().sort(function (a, b2) { return a - b2; }); return o[Math.min(o.length - 1, Math.floor(o.length * p))]; }
  window.__demo = {
    nodos: nodos,
    gesto: function (nombre) { var m = gestos[nombre](); rotular(); return m; },
    /* Dispara un gesto y deja en pantalla el cuadro de los `ms` milisegundos (reloj a mano). */
    congelar: function (nombre, ms) {
      R.manual(true);
      gestos[nombre]();
      R.avanzar(ms);
      sucio = false; dibujar(); rotular();
      return nodos.map(function (n) { return { x: +n.x.toFixed(2), y: +n.y.toFixed(2), elev: +n.elev.toFixed(3), escala: +n.escala.toFixed(3), escalaX: +n.escalaX.toFixed(3), alfa: +n.alfa.toFixed(3) }; });
    },
    seguir: function () { R.manual(false); escena.pedir(); },
    estado: function () { return { vivas: A.activas(), secs: A.estado().secs, dibujados: dibujados, reducido: PP.ajustes.movimiento === false, elevada: !!PP.dibujarElevada }; },
    /* Con el reloj de verdad: el rechazo (sacudir, espera, volver) y a los `ms` el niño toma la carta y la sostiene.
       Debe quedarse donde la sostiene, arriba. Después, un latido sobre un nodo ya quitado no debe despertar el reloj. */
    retomar: function (ms) {
      var n = nodos[0], antes = dibujados, fantasma = { x: 0, y: 0, escala: 1, escena: null }, sec, toma, res = {};
      function pausa(t) { return new Promise(function (ok) { setTimeout(ok, t); }); }
      n.x = 400; n.y = 300; n.elev = 1; escena.pedir();
      sec = A.sec([function () { return A.sacudir(n); }, 150, function () { return A.volver(n); }]);
      return pausa(ms || 100).then(function () {
        toma = A.levantar(n); n.x = 500; n.y = 300; escena.pedir();
        return pausa(900);
      }).then(function () {
        res.pieza = { x: n.x, y: n.y, elev: n.elev, esperado: 'x 500, y 300, elev 1' };
        res.sec = { activa: sec.activa, completa: sec.completa }; res.levantar = toma.completa;
        res.vivasDeLaPieza = A.activas(n);
        A.volver(n);
        return pausa(1100);
      }).then(function () {
        res.enCasa = { x: n.x, y: n.y, elev: n.elev };
        antes = dibujados;
        res.latirEnNodoQuitado = A.latir(fantasma).activa;
        return pausa(800);
      }).then(function () {
        res.dibujadosEnReposo = dibujados - antes; res.vivas = A.activas(); res.secs = A.estado().secs;
        return res;
      });
    },
    /* Cuadros que se dibujan en `ms` sin tocar nada: debe dar 0 con todo quieto. */
    quieta: function (ms) {
      var antes = dibujados;
      return new Promise(function (ok) { setTimeout(function () { ok({ dibujadosEnReposo: dibujados - antes, vivas: A.activas() }); }, ms || 1000); });
    },
    /* Escena de carga: `nodos` cartas chicas, `moviendo` de ellas con bucles (flotar y latir). Mide los FPS reales. */
    medir: function (o) {
      o = o || {};
      var total = o.nodos || 150, mov = o.moviendo === undefined ? 20 : o.moviendo, dura = o.ms || 3000, j, n, bucles = [];
      extras.length = 0;
      for (j = 0; j < total; j++) {
        n = nodo(caras[j % 5], 30 + (j % 25) * 31, 30 + Math.floor(j / 25) * 72);
        n.escala = 0.42; extras.push(n);
      }
      for (j = 0; j < mov; j++) {
        n = extras[Math.floor(j * total / Math.max(1, mov))];
        bucles.push(A.flotar(n, { alto: 8, giro: 0.08, ms: 1200 })); bucles.push(A.latir(n));
        if (j % 2) n.elev = 0.6;
      }
      escena.pedir();
      return new Promise(function (ok) {
        var dts = [], antes = 0, t0 = performance.now(), d0 = dibujados, quitar;
        quitar = R.alCuadro(function () {
          var t = performance.now();
          if (antes) dts.push(t - antes);
          antes = t;
          if (t - t0 < dura) return true;
          quitar();
          for (j = 0; j < bucles.length; j++) bucles[j].parar();
          /* Costo solo de la animación: mil cuadros a mano con lo mismo activo, sin dibujar. */
          var costo = null, k, objs = [], t1, mem0, mem1;
          R.manual(true);
          for (k = 0; k < 200; k++) { objs.push({ x: 0, y: 0, angulo: 0, escala: 1 }); A.flotar(objs[k]); A.latir(objs[k]); A.a(objs[k], { x: 500 }, { ms: 60000 }); }
          mem0 = performance.memory ? performance.memory.usedJSHeapSize : 0;
          t1 = performance.now();
          for (k = 0; k < 1000; k++) R.avanzar(16.67);
          costo = (performance.now() - t1) / 1000;
          mem1 = performance.memory ? performance.memory.usedJSHeapSize : 0;
          for (k = 0; k < objs.length; k++) A.pararTodo(objs[k]);
          R.manual(false);
          extras.length = 0; escena.pedir();
          ok({
            nodos: total + nodos.length, moviendo: mov, cuadros: dts.length, dibujados: dibujados - d0,
            fpsMedio: +(1000 / (dts.reduce(function (a, b2) { return a + b2; }, 0) / dts.length)).toFixed(1),
            fpsP5: +(1000 / percentil(dts, 0.95)).toFixed(1),
            msAnimPorCuadroCon600Activas: +costo.toFixed(4),
            memoriaEnMilCuadrosKB: Math.round((mem1 - mem0) / 1024)
          });
          return false;
        }, R.ORDEN.logica);
      });
    }
  };
})();
