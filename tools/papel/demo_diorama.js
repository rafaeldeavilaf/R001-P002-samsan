/* Página de banco de assets/papel/diorama.js (se arma con banco.pagina y se mira con captura.py).
   Los dos dioramas de ejemplo, cada uno con botones para pasear a la izquierda y a la derecha y para
   prender o apagar el ambiente. Con ratón, el mundo sigue un poco al puntero; tocar una pieza la hace saltar.
     window.__demoDiorama.medir()            -> { fallas: [...], ... }   lo que solo se ve en un navegador de verdad
     window.__demoDiorama.ir(f)              -> lleva las dos cámaras a la fracción f (0 a 1) de su recorrido
     window.__demoDiorama.pasear(ms)         -> FPS paseando la aldea de lado a lado con 20 piezas sueltas encima
     window.__demoDiorama.armado(modo)       -> ms de armar la aldea en frío hasta su primer cuadro completo
     window.__demoDiorama.memoria()          -> bytes de cada diorama a su resolución y a dpr 1, 2 y 3 */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo, UI = PP.ui || null;
  var banco = document.getElementById('banco');
  var t0Pagina = performance.now();
  banco.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:10px;max-width:1340px;align-items:start';
  var css = document.createElement('style');
  css.textContent = '.dd-titulo{font-size:15px;margin:4px 0;font-weight:800}.dd-fila{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0 2px}' +
    '.dd-dato{margin:2px 0;font-size:12px;min-height:16px;color:#3A2A1C}.dd-b{min-width:44px;min-height:44px;font:800 15px system-ui,sans-serif;padding:0 14px;border-radius:10px;border:2px solid #3A2A1C;background:#EAD6A8;color:#3A2A1C}';
  document.head.appendChild(css);

  /* Los nombres de las piezas tocables viven aquí, no en el motor. */
  var NOMBRES = {
    aldea: { casaAmarilla: 'Yellow house', casaAzul: 'Blue house', casaMorada: 'Purple roof house' },
    estacion: { panelIzquierdo: 'Left solar panel', panelDerecho: 'Right solar panel', cohete: 'Rocket', nave: 'Spaceship' }
  };
  function boton(o) {
    var b;
    if (UI && UI.boton) return UI.boton(o);
    b = document.createElement('button'); b.type = 'button'; b.className = 'dd-b'; b.textContent = o.texto;
    b.addEventListener('click', o.alPulsar);
    b.pon = function (t) { b.textContent = t; return b; };
    return b;
  }

  function bloque(clave, titulo, nombreEscena) {
    var caja = document.createElement('section'), h = document.createElement('h2'), cont = document.createElement('div'), fila = document.createElement('div'), dato = document.createElement('p');
    h.className = 'dd-titulo'; h.textContent = titulo; fila.className = 'dd-fila'; dato.className = 'dd-dato';
    caja.appendChild(h); caja.appendChild(cont); caja.appendChild(fila); caja.appendChild(dato);
    banco.appendChild(caja);
    var B = { clave: clave, E: PP.escena(cont, { ancho: 800, alto: 450, nombre: nombreEscena }), d: null, dato: dato, t0: performance.now(), primerCuadro: 0 };
    function crear(extra) {
      /* La página admite #ya o #tandas para probar los modos de armado al cargar. */
      var def = PP.dioramas[clave]({ nombres: NOMBRES[clave], armado: /^#(ya|tandas)$/.test(location.hash) ? location.hash.slice(1) : undefined }), k;
      if (extra) for (k in extra) def[k] = extra[k];
      B.d = PP.diorama(B.E, def);
      B.quitarPuntero = B.d.seguirPuntero();
      return B.d;
    }
    B.crear = crear;
    crear();
    B.d.alListo(function () { requestAnimationFrame(function () { B.primerCuadro = performance.now() - B.t0; contar(); }); });

    var paso = function (signo) { var l = B.d.limites(); B.d.irA(B.d.x() + signo * (l.max - l.min) / 2, { ms: 900 }); };
    fila.appendChild(boton({ texto: 'Left', icono: 'flecha-izq', chico: true, alPulsar: function () { paso(-1); } }));
    fila.appendChild(boton({ texto: 'Right', icono: 'flecha', iconoAlFinal: true, chico: true, alPulsar: function () { paso(1); } }));
    var bAmb = boton({ texto: 'Ambient: on', chico: true, alPulsar: function () {
      if (B.d.estado().ambiente) B.d.pausar(); else B.d.seguir();
      bAmb.pon(B.d.estado().ambiente ? 'Ambient: on' : 'Ambient: off');
    } });
    fila.appendChild(bAmb);
    B.botonAmbiente = bAmb;

    function contar() {
      var e = B.d.estado(), s = B.E.estado();
      dato.textContent = 'slabs ' + e.losas + ' · ' + (e.bytes / 1048576).toFixed(1) + ' MB · res ' + e.res + ' · built in ' + Math.round(e.armadoMs) + ' ms · first frame ' + Math.round(B.primerCuadro) +
        ' ms · nodes ' + s.nodos + ' · frames ' + s.cuadros;
    }
    B.contar = contar;
    /* Tocar una pieza suelta la hace dar un saltito (lo de verdad lo hará entrada.js). */
    B.E.el.addEventListener('click', function (ev) {
      var p = B.E.aLienzo(ev.clientX, ev.clientY), n = B.E.nodoDe(ev.target) || B.E.enPunto(p.x, p.y);
      if (n && PP.anim) PP.anim.onda(n, { y: -16 }, { ms: 420, forma: 'salto' });
      setTimeout(contar, 500);
    });
    B.E.alCambiarTamano(function () { setTimeout(contar, 400); });
    return B;
  }

  var A = bloque('aldea', 'Village: paper sheets in a cardboard box', 'Paper village diorama');
  var S = bloque('estacion', 'Station: the catalogue space station on the moon', 'Paper space station diorama');
  var TODOS = [A, S];

  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function cuadro() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
  function listos() {
    return Promise.all(TODOS.map(function (B) { return new Promise(function (r) { B.d.alListo(r); }); }));
  }
  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  /* Juntas entre losas, contra una referencia: el mismo diorama armado aparte con losas de otro ancho
     (sus juntas caen en otros sitios), al mismo tamaño y con la misma cámara. Solo se comparan las losas
     (lo suelto y las nubes se esconden en las dos). Una raya es una fila en la que, junto a la junta, la
     escena se aparta de la referencia bastante más que unos px más allá. Así el dibujo que cruza la junta
     (un tronco, el pliegue de un monte) no cuenta: está igual en las dos. */
  function bordesLosas(B) {
    var E = B.E, k = E.lienzo.width / E.ancho, out = [];
    E.nodos.forEach(function (n) {
      var q = n.datos;
      if (!q || q.diorama !== B.d.id || !(q.losa > 0) || /marco/.test(q.capa)) return;
      out.push({ capa: q.capa, losa: q.losa, x: (n.x - n.pieza.ancho / 2 - E.camara.x * B.d.capa(q.capa).profundidad) * k });
    });
    return out;
  }
  function soloLosas(B, si) {
    B.E.nodos.forEach(function (n) {
      var esLosa = n.datos && n.datos.diorama === B.d.id && n.datos.losa !== undefined;
      if (si) { n.__vis = n.visible; if (!esLosa) n.visible = false; } else if (n.__vis !== undefined) { n.visible = n.__vis; delete n.__vis; }
    });
    B.E.pedir();
  }
  function referencia(B) {
    var cont = document.createElement('div'), r = B.E.lienzo.getBoundingClientRect(), def = PP.dioramas[B.clave]({ armado: 'ya', ambiente: false }), E2, d2;
    cont.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + r.width + 'px';
    document.body.appendChild(cont);
    E2 = PP.escena(cont, { ancho: 800, alto: 450, espejo: false });
    def.losa = 600; def.ambienteActivo = false;
    d2 = PP.diorama(E2, def);
    return { B: { clave: B.clave, E: E2, d: d2 }, quitar: function () { d2.destruir(); E2.destruir(); cont.remove(); } };
  }
  function juntas(B, R) {
    var E = B.E, c = E.lienzo, W = c.width, H = c.height, out = [], bR;
    R.B.d.poner(B.d.x()); R.B.d.mirar(0, 0); B.d.mirar(0, 0);
    soloLosas(B, true); soloLosas(R.B, true);
    E.dibujarYa(); R.B.E.dibujarYa();
    if (R.B.E.lienzo.width !== W || R.B.E.lienzo.height !== H) { soloLosas(B, false); soloLosas(R.B, false); return [{ capa: '?', losa: 0, x: 0, filas: 0, rayas: 999, motivo: 'la referencia no mide lo mismo: ' + R.B.E.lienzo.width + 'x' + R.B.E.lienzo.height }]; }
    bR = bordesLosas(R.B).map(function (j) { return j.x; });
    var dA = c.getContext('2d').getImageData(0, 0, W, H).data, dB = R.B.E.lienzo.getContext('2d').getImageData(0, 0, W, H).data;
    function dif(x, y) { var i = (y * W + x) * 4; return Math.abs(dA[i] - dB[i]) + Math.abs(dA[i + 1] - dB[i + 1]) + Math.abs(dA[i + 2] - dB[i + 2]); }
    bordesLosas(B).forEach(function (j) {
      var X = Math.round(j.x), y, i, dj, db, rayas = 0, peor = 0;
      if (X < 10 || X > W - 11 || bR.some(function (x) { return Math.abs(x - j.x) < 10; })) return;
      for (y = 0; y < H; y++) {
        dj = 0; db = 0;
        for (i = -2; i <= 2; i++) dj = Math.max(dj, dif(X + i, y));
        for (i = 5; i <= 8; i++) db = Math.max(db, dif(X - i, y), dif(X + i, y));
        if (dj > 45 && dj > db + 30) rayas++;
        if (dj - db > peor) peor = dj - db;
      }
      out.push({ capa: j.capa, losa: j.losa, x: +j.x.toFixed(2), filas: H, rayas: rayas, peor: peor });
    });
    soloLosas(B, false); soloLosas(R.B, false);
    return out;
  }

  var sueltas20 = null;
  function ponerSueltas() {
    var hacer, i, s = 17, l;
    if (sueltas20) return sueltas20;
    hacer = [function () { return C.gema(); }, function () { return C.animal({ valor: 'hen' }); }, function () { return C.estrella({ r: 15 }); }, function () { return C.animal({ valor: 'duck' }); },
      function () { return C.flor({ valor: 'tulipan' }); }, function () { return C.animal({ valor: 'sheep' }); }, function () { return C.gema({ color: '#E07A3F' }); }];
    function az() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    sueltas20 = []; l = A.d.limites();
    for (i = 0; i < 20; i++) {
      sueltas20.push(A.E.nodo({ pieza: hacer[i % hacer.length](), x: 40 + (i + az() * 0.6) * (800 + l.max - 80) / 20, y: 372 + az() * 34, escala: 0.6 + az() * 0.2, z: 5,
        toque: true, nombre: 'Loose piece ' + (i + 1), arrastra: true }));
    }
    return sueltas20;
  }

  window.__demoDiorama = {
    aldea: A, estacion: S,
    listos: listos,
    ir: async function (f, animado) {
      await listos();
      TODOS.forEach(function (B) { var l = B.d.limites(); if (animado) B.d.irA(l.min + (l.max - l.min) * f, { ms: 600 }); else B.d.poner(l.min + (l.max - l.min) * f); });
      await espera(animado ? 900 : 120);
      TODOS.forEach(function (B) { B.contar(); });
      return TODOS.map(function (B) { return { x: B.d.x(), camara: B.E.camara.x }; });
    },
    ambiente: function (si) { TODOS.forEach(function (B) { if (si) B.d.seguir(); else B.d.pausar(); B.botonAmbiente.pon(B.d.estado().ambiente ? 'Ambient: on' : 'Ambient: off'); }); },
    /* Comprobaciones de navegador. Devuelve { fallas: [...], ...datos }; fallas vacía = bien. */
    medir: async function () {
      var fallas = [], out = { fallas: fallas }, estados = {};
      function exigir(c, que, dato) { if (!c) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); }
      await listos();
      await cuadro();
      TODOS.forEach(function (B) {
        var e = B.d.estado(), m = B.d.memoria();
        estados[B.clave] = { listo: e.listo, losas: e.losas, MB: +(m.bytes / 1048576).toFixed(2), res: m.res, armadoMs: Math.round(e.armadoMs), primerCuadroMs: Math.round(B.primerCuadro), sueltas: e.sueltas };
        exigir(e.listo && !e.armando, B.clave + ': no terminó de armarse', e);
        exigir(e.losas >= 5, B.clave + ': menos losas de las esperadas', e.losas);
        exigir(m.bytes > 0 && m.bytes <= PP.ajustes.memoriaMax * 0.5, B.clave + ': las losas pasan de la mitad del tope de memoria', m);
        exigir(m.res <= PP.dpr() + 0.001, B.clave + ': la resolución de las losas pasa de PP.dpr()', [m.res, PP.dpr()]);
      });
      out.estados = estados;
      out.memoriaTotal = PP.diorama.memoria();

      /* 1. Quieta y sin ambiente no dibuja; con ambiente sí. */
      var mov = PP.ajustes.movimiento !== false;
      TODOS.forEach(function (B) { B.d.pausar(); B.d.mirar(0, 0); });
      await espera(500);
      var c0 = TODOS.map(function (B) { return B.E.estado().cuadros; });
      await espera(600);
      out.cuadrosQuieta = TODOS.map(function (B, i) { return B.E.estado().cuadros - c0[i]; });
      exigir(out.cuadrosQuieta[0] === 0 && out.cuadrosQuieta[1] === 0, 'una escena quieta y sin ambiente dibujó cuadros', out.cuadrosQuieta);
      TODOS.forEach(function (B) { B.d.seguir(); });
      await espera(120);
      c0 = TODOS.map(function (B) { return B.E.estado().cuadros; });
      var nubeX = A.d.sueltas().filter(function (n) { return n.datos && n.datos.ambiente === 'nube'; }).map(function (n) { return n.x; });
      await espera(700);
      out.cuadrosAmbiente = TODOS.map(function (B, i) { return B.E.estado().cuadros - c0[i]; });
      var nubeX2 = A.d.sueltas().filter(function (n) { return n.datos && n.datos.ambiente === 'nube'; }).map(function (n) { return n.x; });
      out.nubes = { antes: nubeX.map(Math.round), despues: nubeX2.map(Math.round) };
      if (mov) {
        /* La aldea solo tiene nubes: dibuja cuando una avanzó medio píxel real (unos 10 por segundo a resolución 1).
           La estación tiene la nave que flota (PP.anim.flotar): esa sí dibuja cada cuadro. */
        exigir(out.cuadrosAmbiente[0] >= 2 && out.cuadrosAmbiente[0] < 40 && out.cuadrosAmbiente[1] > 5, 'con ambiente no se dibujaron cuadros, o las nubes dibujaron cada cuadro', out.cuadrosAmbiente);
        exigir(nubeX.length === 3 && nubeX2.every(function (x, i) { return x !== nubeX[i]; }), 'las nubes no se movieron', out.nubes);
      } else exigir(out.cuadrosAmbiente[0] === 0, 'con movimiento reducido el ambiente arrancó', out.cuadrosAmbiente);
      TODOS.forEach(function (B) { B.d.pausar(); });
      await espera(350);

      /* 2. Cámara: irA llega y se queda en los límites; mirar se limita a unos pocos px. */
      for (var i = 0; i < TODOS.length; i++) {
        var B = TODOS[i], l = B.d.limites(), M = PP.diorama.MIRA;
        B.d.irA(99999, { ms: 250 }); await espera(450);
        exigir(Math.abs(B.d.x() - l.max) < 0.01 && Math.abs(B.E.camara.x - l.max) < 0.01, B.clave + ': irA no llegó al límite derecho', [B.d.x(), B.E.camara.x, l]);
        B.d.mirar(500, 500);
        if (PP.ajustes.parallax !== false && mov) exigir(Math.abs(B.E.camara.x - l.max - M.x) < 0.01 && Math.abs(B.E.camara.y - M.y) < 0.01, B.clave + ': mirar no se limitó', [B.E.camara.x, B.E.camara.y]);
        else exigir(B.E.camara.x === l.max && B.E.camara.y === 0, B.clave + ': mirar movió la cámara con el parallax apagado', [B.E.camara.x, B.E.camara.y]);
        B.d.mirar(0, 0);
      }

      /* 3. Juntas entre losas, en varias posiciones de cámara (enteras y con decimales). */
      out.juntas = [];
      var POS = [0, 0.137, 0.31, 0.5, 0.683, 0.86, 1], REF = TODOS.map(referencia);
      for (var k = 0; k < POS.length; k++) {
        TODOS.forEach(function (B, b) {
          var l = B.d.limites();
          B.d.poner(l.max * POS[k] + (k % 2 ? 0.37 : 0));
          juntas(B, REF[b]).forEach(function (j) { j.de = B.clave; j.pos = POS[k]; out.juntas.push(j); if (j.rayas > 2) fallas.push(B.clave + ': raya en la junta de ' + j.capa + ' (losa ' + j.losa + ') con la cámara en ' + POS[k] + ' -> ' + j.rayas + ' de ' + j.filas + ' filas' + (j.motivo ? ' (' + j.motivo + ')' : '')); });
        });
      }
      REF.forEach(function (R) { R.quitar(); });
      TODOS.forEach(function (B) { B.E.pedir(); B.E.dibujarYa(); });
      exigir(out.juntas.length >= 4, 'no se revisó ninguna junta entre losas', out.juntas.length);
      out.juntasRevisadas = out.juntas.length;
      out.juntasPeor = out.juntas.reduce(function (m, j) { return Math.max(m, j.rayas); }, 0);
      out.juntasPeorDif = out.juntas.reduce(function (m, j) { return Math.max(m, j.peor || 0); }, 0);
      out.juntas = out.juntas.filter(function (j) { return j.rayas > 0; });

      /* 4. Piezas tocables: existen, tienen su botón y mide 44 px o más. */
      out.botones = [];
      TODOS.forEach(function (B) {
        B.d.poner(0); B.E.dibujarYa();
        Object.keys(NOMBRES[B.clave]).forEach(function (idn) {
          var n = B.d.nodo(idn), r = n && n.el ? n.el.getBoundingClientRect() : null;
          exigir(!!n && n.toque && n.nombre === NOMBRES[B.clave][idn], B.clave + ': falta la pieza tocable ' + idn);
          if (r && !n.el.hidden) { out.botones.push([idn, Math.round(r.width), Math.round(r.height)]); exigir(r.width >= 43.9 && r.height >= 43.9, B.clave + ': el botón de ' + idn + ' mide menos de 44 px', [r.width, r.height]); }
        });
      });
      exigir(out.botones.length >= 3, 'casi ninguna pieza tocable tiene su botón a la vista', out.botones);
      TODOS.forEach(function (B) { B.d.seguir(); B.contar(); B.botonAmbiente.pon(B.d.estado().ambiente ? 'Ambient: on' : 'Ambient: off'); });
      return out;
    },
    /* Pasea la aldea de lado a lado con 20 piezas sueltas encima y mide el tiempo entre cuadros. */
    pasear: async function (ms, sinAmbiente) {
      ms = ms || 5000;
      await listos();
      ponerSueltas();
      if (sinAmbiente) A.d.pausar(); else A.d.seguir();
      S.d.pausar();                                   /* la otra escena, quieta: se mide una sola */
      await espera(300);
      return new Promise(function (hecho) {
        var tiempos = [], dibujo = 0, ini = performance.now(), ult = ini, n = 0, c0 = A.E.estado().cuadros, l = A.d.limites(), ida = true, vueltas = 0;
        function vuelta() { vueltas++; A.d.irA(ida ? l.max : l.min, { ms: 2200, curva: 'suave', alTerminar: function () { ida = !ida; if (performance.now() - ini < ms) vuelta(); } }); }
        vuelta();
        var quitar = PP.reloj.alCuadro(function () {
          var a = performance.now();
          if (n > 5) { tiempos.push(a - ult); dibujo += A.E.estado().msUltimo; }
          ult = a; n++;
          if (a - ini < ms) return true;
          quitar();
          var e = A.E.estado(), p95 = percentil(tiempos, 0.95), medio = tiempos.reduce(function (x, y) { return x + y; }, 0) / (tiempos.length || 1);
          hecho({ fpsP5: +(1000 / p95).toFixed(1), fpsMedio: +(1000 / medio).toFixed(1), msCuadroP95: +p95.toFixed(2), msDibujoMedio: +(dibujo / (tiempos.length || 1)).toFixed(2),
            cuadros: e.cuadros - c0, medidos: tiempos.length, nodos: e.nodos, dibujados: e.dibujados, sueltas: sueltas20.length, vueltas: vueltas, ambiente: A.d.estado().ambiente,
            lienzo: A.E.lienzo.width + 'x' + A.E.lienzo.height, dpr: PP.dpr(), res: A.d.memoria().res, losas: A.d.memoria().losas });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    },
    /* Arma la aldea otra vez, en frío (sin piezas en la caché), y mide hasta su primer cuadro completo. */
    armado: async function (modo) {
      var r = {};
      await listos();
      async function uno(clave, B, modoArmado) {
        if (B.quitarPuntero) B.quitarPuntero();
        B.d.destruir();
        PP.limpiar();
        await espera(200);
        var t0 = performance.now(), dev, d = B.crear(modoArmado ? { armado: modoArmado } : null);
        dev = performance.now() - t0;                  /* lo que tardó PP.diorama en devolver (bloquea) */
        await new Promise(function (ok) { d.alListo(function () { requestAnimationFrame(function () { ok(); }); }); });
        r[clave] = { msHastaPrimerCuadroCompleto: Math.round(performance.now() - t0), msBloqueoAlCrear: Math.round(dev), armadoMs: Math.round(d.estado().armadoMs), losas: d.estado().losas, res: d.estado().res };
        B.contar();
      }
      await uno('aldea', A, modo);
      await uno('estacion', S, modo);
      r.paginaMsHastaListos = Math.round(Math.max(A.primerCuadro, S.primerCuadro));
      r.dpr = PP.dpr();
      return r;
    },
    /* Memoria de las losas de cada diorama: la de ahora y la que daría con la escena a 800 px CSS en dpr 1, 2 y 3. */
    memoria: async function () {
      var r = { ahora: {}, aResolucionPlena: {} }, max0 = PP.ajustes.dprMax, d0 = window.devicePixelRatio;
      await listos();
      TODOS.forEach(function (B) { var m = B.d.memoria(); r.ahora[B.clave] = { MB: +(m.bytes / 1048576).toFixed(2), res: m.res, losas: m.losas, escalaCss: +B.E.escalaCss.toFixed(3), dpr: PP.dpr() }; });
      [1, 2, 3].forEach(function (res) {
        TODOS.forEach(function (B) {
          var E2, cont = document.createElement('div'), d, m, def = PP.dioramas[B.clave]({});
          cont.style.cssText = 'position:absolute;left:-9999px;top:0;width:800px';
          document.body.appendChild(cont);
          E2 = PP.escena(cont, { ancho: 800, alto: 450 });
          def.armado = 'ya'; def.resMax = res; def.ambienteActivo = false;
          /* resMax limita por arriba; para forzar la resolución se sube un momento el tope de dpr. */
          PP.ajustes.dprMax = res; try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: res }); } catch (e) { /* nada */ }
          d = PP.diorama(E2, def); m = d.memoria();
          (r.aResolucionPlena['dpr' + res] = r.aResolucionPlena['dpr' + res] || {})[B.clave] = { MB: +(m.bytes / 1048576).toFixed(2), res: m.res, losas: m.losas };
          d.destruir(); E2.destruir(); cont.remove();
        });
      });
      PP.ajustes.dprMax = max0; try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: d0 }); } catch (e) { /* nada */ }
      return r;
    }
  };
  listos().then(function () { setTimeout(function () { TODOS.forEach(function (B) { B.contar(); }); }, 200); });
  void t0Pagina;
})();
