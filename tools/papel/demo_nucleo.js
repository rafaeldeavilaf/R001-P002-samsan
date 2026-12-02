/* Guion de la página de banco del núcleo (assets/papel/papel.js). La arma banco.pagina('nucleo', ...)
   y la mira tools/papel/captura.py. Los rótulos son de esta página de prueba, no del motor.

   Vista «base» (la que sale al cargar): piezas sueltas y grupos posados y levantados (elev 0, 0,5 y 1),
   con sombras vivas y sin ellas, y una fila que sube de a poco.
   Vista «revision» (window.DEMO_NUCLEO.vista('revision')): lo que corrigió la revisión del 1 dic 2026:
   números sueltos levantados, alfa mayor que 1, translúcida al despegar, grupo aplanado frente a por partes,
   y el límite conocido del giro grande y el espejo.

   window.DEMO_NUCLEO.fps()        mide el camino por cuadro: 150 piezas, 20 levantadas y moviéndose.
   window.DEMO_NUCLEO.fpsGrupos()  lo mismo con 150 nodos hechos de grupos (50 muñecos, 50 árboles, 50 casas).
   window.DEMO_NUCLEO.pixeles()    lee píxeles de verdad para comprobar lo que el Canvas falso no ve. */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo, F = PP.formas;
  var banco = document.getElementById('banco');
  var W = Math.max(320, Math.round(banco.clientWidth - 16)), movil = W < 600;
  var H = movil ? Math.min(820, window.innerHeight - 20) : Math.min(720, window.innerHeight - 20);
  var dpr = PP.dpr();
  var lz = document.createElement('canvas');
  lz.width = Math.round(W * dpr); lz.height = Math.round(H * dpr);
  lz.style.width = W + 'px'; lz.style.height = H + 'px'; lz.style.display = 'block';
  banco.appendChild(lz);
  var g = lz.getContext('2d');
  var fondo = PP.tablero(W, H);
  var ahora = function () { return window.performance.now(); };

  /* Lo que se muestra: una pieza suelta de cartón, una ficha con detalles, y dos grupos del catálogo. */
  var t0 = ahora();
  var estrella = PP.pieza({ forma: F.estrella(40), color: '#E9B44C', altura: 2, carton: true, semilla: 5 });
  var casa = C.casa(), arbol = C.arbol(), muneco = C.muneco(), tarjeta = C.tarjeta({ texto: '47' });
  var msPiezas = ahora() - t0;
  var filas = [['pieza suelta', [estrella, tarjeta]], ['casa (pieza) y árbol (grupo)', [casa, arbol]], ['muñeco (grupo)', [muneco]]];

  function rotulo(txt, x, y, tam, alinear, color) {
    g.save(); g.font = '700 ' + tam + 'px system-ui, sans-serif'; g.textAlign = alinear || 'center'; g.textBaseline = 'middle';
    g.fillStyle = color || '#3A2A1C'; g.fillText(txt, x, y); g.restore();
  }
  /* Dibuja la cosa centrada en (cx, cy), ajustada a una caja de w × h. */
  function enCaja(pz, cx, cy, w, h, elev, extra) {
    var m = PP.medida(pz), esc = Math.min(1.15, w / m.w, h / m.h), o = { escala: esc, elev: elev };
    if (extra) { for (var k in extra) o[k] = extra[k]; }
    PP.dibujarElevada(g, pz, cx - m.cx * esc, cy - m.cy * esc, o);
  }
  function bloque(x, y, w, h, vivas) {
    PP.ajustes.sombrasVivas = vivas;
    var cab = 44, cw = w / 3, hSube = Math.min(96, h * 0.2), hf = (h - cab - hSube) / filas.length, elevs = [0, 0.5, 1];
    rotulo(vivas ? 'sombrasVivas: sí' : 'sombrasVivas: no', x + w / 2, y + 12, 15);
    elevs.forEach(function (e, i) { rotulo('elev ' + String(e).replace('.', ','), x + cw * (i + 0.5), y + 32, 12, 'center', '#5B4630'); });
    filas.forEach(function (f, j) {
      var cy = y + cab + hf * (j + 0.5), n = f[1].length;
      elevs.forEach(function (e, i) {
        f[1].forEach(function (pz, k) {
          var an = (cw - 14) / n;
          enCaja(pz, x + cw * i + 7 + an * (k + 0.5), cy, an - 22, hf - 34, e);
        });
      });
    });
    /* Sube de a poco, girada: no debe haber salto entre posada y levantada. */
    var pasos = [0, 0.05, 0.1, 0.2, 0.4, 0.7, 1], py = y + h - hSube / 2 - 4, pw = w / pasos.length;
    pasos.forEach(function (e, i) {
      enCaja(arbol, x + pw * (i + 0.5), py - 4, pw - 20, hSube - 34, e, { angulo: 0.18 });
      rotulo(String(e).replace('.', ','), x + pw * (i + 0.5), y + h - 8, 11, 'center', '#5B4630');
    });
    PP.ajustes.sombrasVivas = true;
  }
  function pintarBase() {
    if (movil) { bloque(4, 6, W - 8, H / 2 - 10, true); bloque(4, H / 2 + 4, W - 8, H / 2 - 10, false); }
    else { bloque(8, 8, W / 2 - 16, H - 16, true); bloque(W / 2 + 8, 8, W / 2 - 16, H - 16, false); }
  }

  /* ---------- Vista de la revisión ---------- */
  var siete = C.numero({ valor: 7 }), mas = C.simbolo({ valor: 'mas' }), ocho = C.numero({ valor: 8, tam: 44 });
  var azul = PP.pieza({ forma: F.rect(64, 44), color: '#204080', altura: 2, semilla: 9 });
  /* Una fila: [rótulo, pieza, opciones] por celda, repartidas a lo ancho. */
  function fila(y, alto, titulo, celdas) {
    rotulo(titulo, 10, y + 9, movil ? 11 : 13, 'left');
    var cw = (W - 12) / celdas.length;
    celdas.forEach(function (c, i) {
      var cx = 6 + cw * (i + 0.5), o = c[2] || {}, extra = {}, k;
      for (k in o) if (k !== 'elev' && k !== 'aplanar') extra[k] = o[k];
      if (o.aplanar === false) PP.ajustes.aplanar = false;
      enCaja(c[1], cx, y + 18 + (alto - 34) / 2, cw - 26, alto - 58, o.elev || 0, extra);
      delete PP.ajustes.aplanar;
      rotulo(c[0], cx, y + alto - 9, movil ? 9.5 : 11, 'center', '#5B4630');
    });
  }
  function pintarRevision() {
    var n = 5, alto = (H - 8) / n, y = 4;
    fila(y, alto, 'Número y signo sueltos: ahora con sombra viva', [
      ['7 · e0', siete, { elev: 0 }], ['e0,1', siete, { elev: 0.1 }], ['e0,5', siete, { elev: 0.5 }], ['e1', siete, { elev: 1 }],
      ['+ · e0', mas, { elev: 0 }], ['+ · e1', mas, { elev: 1 }], ['8 · e1', ocho, { elev: 1 }]
    ]); y += alto;
    fila(y, alto, 'alfa mayor que 1 (igual que alfa 1) y translúcida al despegar (sin salto)', [
      ['a1 · e0,5', azul, { elev: 0.5, alfa: 1 }], ['a1,3 · e0,5', azul, { elev: 0.5, alfa: 1.3 }],
      ['a0,5 · e0', azul, { elev: 0, alfa: 0.5 }], ['e0,01', azul, { elev: 0.01, alfa: 0.5 }], ['e0,12', azul, { elev: 0.12, alfa: 0.5 }], ['e0,3', azul, { elev: 0.3, alfa: 0.5 }]
    ]); y += alto;
    fila(y, alto, 'Muñeco posado: por partes (16 copias) frente a aplanado (1 copia)', [
      ['por partes', muneco, { aplanar: false }], ['aplanado', muneco, {}], ['girado', muneco, { angulo: 0.18 }],
      ['partes a0,5', muneco, { aplanar: false, alfa: 0.5 }], ['aplan. a0,5', muneco, { alfa: 0.5 }], ['e0,3 a0,5', muneco, { elev: 0.3, alfa: 0.5 }]
    ]); y += alto;
    fila(y, alto, 'Muñeco al despegar y levantado', [
      ['e0', muneco, { elev: 0 }], ['e0,05', muneco, { elev: 0.05 }], ['e0,12', muneco, { elev: 0.12 }], ['e0,25', muneco, { elev: 0.25 }], ['e0,6', muneco, { elev: 0.6 }], ['e1', muneco, { elev: 1 }]
    ]); y += alto;
    fila(y, alto, 'Límite conocido: posada, la sombra gira con la pieza (levantada no)', [
      ['0°', casa, {}], ['10°', casa, { angulo: 0.18 }], ['180°', casa, { angulo: Math.PI }], ['espejo', casa, { escalaX: -1 }],
      ['180° · e0,6', casa, { angulo: Math.PI, elev: 0.6 }], ['espejo · e0,6', casa, { escalaX: -1, elev: 0.6 }]
    ]);
  }

  /* Vista «aplanado»: el muñeco grande, por partes y aplanado, lado a lado, para mirar los bordes. */
  function pintarAplanado() {
    var m = PP.medida(muneco), cw = W / (movil ? 2 : 4), esc = Math.min((cw - 20) / m.w, (H - 60) / m.h, 2.2);
    var casos = movil ? [['por partes', { aplanar: false }], ['aplanado', {}]] :
      [['por partes', { aplanar: false }], ['aplanado', {}], ['por partes · girado', { aplanar: false, angulo: 0.25 }], ['aplanado · girado', { angulo: 0.25 }]];
    casos.forEach(function (c, i) {
      if (c[1].aplanar === false) PP.ajustes.aplanar = false;
      PP.dibujarElevada(g, muneco, cw * (i + 0.5) - m.cx * esc, H / 2 - 10 - m.cy * esc, { escala: esc, angulo: c[1].angulo || 0 });
      delete PP.ajustes.aplanar;
      rotulo(c[0], cw * (i + 0.5), H - 14, 13);
    });
  }
  var vistaActual = 'base';
  function pintar() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(fondo.lienzo, 0, 0, W, H);
    if (vistaActual === 'revision') pintarRevision(); else if (vistaActual === 'aplanado') pintarAplanado(); else pintarBase();
  }
  /* Cuánto cuesta la primera vez que algo se levanta (hacer sus capas). */
  var memAntes = PP.memoria().bytes;
  var t1 = ahora(); PP.capas(estrella); var msCapasPieza = ahora() - t1;
  t1 = ahora(); PP.capas(muneco); var msCapasMuneco = ahora() - t1;
  var memMuneco = PP.memoria().bytes - memAntes;
  pintar();

  var D = window.DEMO_NUCLEO = {
    ancho: W, alto: H, dpr: dpr,
    tiempos: { piezas: msPiezas, capasPieza: msCapasPieza, capasMuneco: msCapasMuneco, partesMuneco: muneco.partes.length },
    memoria: PP.memoria(),
    bytesCapasMuneco: memMuneco,
    pintar: pintar,
    vista: function (nombre) { vistaActual = nombre; pintar(); return nombre; }
  };

  /* ---------- Píxeles de verdad: lo que el Canvas falso del banco no puede ver ---------- */
  D.pixeles = function () {
    var c = document.createElement('canvas'); c.width = 400; c.height = 300;
    var x = c.getContext('2d', { willReadFrequently: true });
    function limpio() { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 300); }
    function px(u, v) { var d = x.getImageData(u, v, 1, 1).data; return [d[0], d[1], d[2]]; }
    function cara(o) { limpio(); PP.dibujarElevada(x, azul, 150, 150, o); return px(150 - Math.round(2 * (o.elev || 0)), 150 - Math.round(6 * (o.elev || 0))); }
    var out = {};
    /* 1. alfa mayor que 1: el centro de la cara, igual que con alfa 1. */
    out.alfa1 = cara({ elev: 0.5, alfa: 1 }); out.alfa13 = cara({ elev: 0.5, alfa: 1.3 }); out.alfa102e1 = cara({ elev: 1, alfa: 1.02 }); out.alfa1e1 = cara({ elev: 1, alfa: 1 });
    /* 2. translúcida al despegar: el centro de la cara no salta entre posada y apenas levantada. */
    out.trans = [0, 0.001, 0.05, 0.12, 0.2, 0.25, 0.4].map(function (e) { return [e].concat(cara({ elev: e, alfa: 0.5 })); });
    /* 3. número suelto: levantado tiene sombra abajo a la derecha, lejos de su dibujo, que posado no tiene. */
    function mirar(e) { limpio(); PP.dibujarElevada(x, siete, 150, 130, { elev: e }); return x.getImageData(150, 130, 120, 120).data; }
    var posado = mirar(0), arriba = mirar(1), nSombra = 0, i;
    /* píxeles a más de 22 px a la derecha y 40 abajo del centro que quedaron más oscuros al levantar */
    for (i = 0; i < arriba.length; i += 4) { if ((i / 4) % 120 > 22 && Math.floor(i / 4 / 120) > 40 && posado[i] - arriba[i] > 12) nSombra++; }
    out.sombraNumero = nSombra;
    /* 4. grupo aplanado frente a por partes: la mayor diferencia de color, píxel a píxel. */
    function figura(aplanar, o) {
      limpio(); x.setTransform(1, 0, 0, 1, 0, 0);
      if (!aplanar) PP.ajustes.aplanar = false;
      var m = PP.medida(muneco), esc = Math.min(380 / m.w, 280 / m.h);
      o.escala = esc;
      PP.dibujarElevada(x, muneco, 200 - m.cx * esc, 150 - m.cy * esc, o);
      delete PP.ajustes.aplanar;
      return x.getImageData(0, 0, 400, 300).data;
    }
    function difMax(a, b) { var m = 0, s = 0, i, d; for (i = 0; i < a.length; i++) { d = Math.abs(a[i] - b[i]); if (d > m) m = d; s += d; } return { max: m, media: Math.round(s / a.length * 1000) / 1000 }; }
    out.aplanado = difMax(figura(false, {}), figura(true, {}));
    out.aplanadoGirado = difMax(figura(false, { angulo: 0.4 }), figura(true, { angulo: 0.4 }));
    out.memoria = PP.memoria();
    return out;
  };

  /* ---------- Camino por cuadro ---------- */
  function medir(nodos, ms, datos) {
    var dts = [], dib = [], total = 0, tiempo = 0, levantados = 0, i;
    for (i = 0; i < nodos.length; i++) if (nodos[i].se_mueve) levantados++;
    return new Promise(function (listo) {
      var quitar = PP.reloj.alCuadro(function (dt) {
        total += dt; tiempo += dt / 1000;
        var a = ahora(), k, q;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.drawImage(fondo.lienzo, 0, 0, W, H);
        for (k = 0; k < nodos.length; k++) {
          q = nodos[k];
          if (q.se_mueve) {
            q.x = W / 2 + Math.cos(tiempo * 1.3 + q.fase) * (W * 0.4);
            q.y = H / 2 + Math.sin(tiempo * 1.7 + q.fase * 2) * (H * 0.38);
            q.angulo = Math.sin(tiempo * 2 + q.fase) * 0.3;
            q.elev = 0.5 + 0.5 * Math.sin(tiempo * 3 + q.fase);
          }
          PP.dibujarElevada(g, q.pieza, q.x, q.y, q);
        }
        dib.push(ahora() - a);
        if (dts.length || total > 300) dts.push(dt);       /* los primeros 300 ms no cuentan */
        if (total < (ms || 3000) + 300) return true;
        quitar();
        var ord = dts.slice().sort(function (x, y) { return x - y; }), od = dib.slice().sort(function (x, y) { return x - y; });
        var suma = 0; dts.forEach(function (v) { suma += v; });
        var r = { cuadros: dts.length, fpsMedio: Math.round(10000 / (suma / dts.length)) / 10, fpsP5: Math.round(10000 / ord[Math.floor(ord.length * 0.95)]) / 10,
          msDibujoMediana: Math.round(od[Math.floor(od.length / 2)] * 100) / 100, msDibujoP95: Math.round(od[Math.floor(od.length * 0.95)] * 100) / 100,
          nodos: nodos.length, levantados: levantados, lienzo: lz.width + 'x' + lz.height, memoria: PP.memoria() };
        for (var c in datos) r[c] = datos[c];
        vistaActual = 'base'; pintar();
        listo(r);
        return false;
      }, PP.reloj.ORDEN.escena);
    });
  }
  /* 150 piezas del catálogo, 20 de ellas levantadas, girando y moviéndose. Cada cuadro copia el fondo y dibuja
     las 150, como hará la escena. Devuelve los FPS. */
  D.fps = function (ms) {
    var nombres = [casa, arbol, estrella, tarjeta, C.arbusto(), C.nube(), C.gema(), C.ficha({ valor: 'roja' })];
    var nodos = [], i, n;
    for (i = 0; i < 150; i++) {
      n = { pieza: nombres[i % nombres.length], x: 30 + (i * 53) % (W - 60), y: 30 + (i * 97) % (H - 60), angulo: 0, escala: 0.7, alfa: 1, elev: 0, fase: i };
      n.se_mueve = i >= 130;
      if (n.se_mueve) { n.pieza = i % 2 ? arbol : casa; n.escala = 0.9; }
      nodos.push(n);
    }
    nodos.forEach(function (q) { PP.capas(q.pieza); });   /* precalentado: las capas no se hacen a mitad de la medida */
    return medir(nodos, ms, { tiempos: D.tiempos });
  };
  /* El caso exigente de la revisión: 150 nodos hechos de grupos, cada nodo con su propio grupo recién armado
     (50 muñecos de 16 partes, 50 árboles, 50 casas), 20 levantados y moviéndose. aplanar = false mide el camino
     de antes (parte por parte). */
  D.fpsGrupos = function (ms, aplanar) {
    var nodos = [], i, n, tipo;
    if (aplanar === false) PP.ajustes.aplanar = false; else delete PP.ajustes.aplanar;
    for (i = 0; i < 150; i++) {
      tipo = i % 3;
      n = { pieza: tipo === 0 ? C.muneco() : tipo === 1 ? C.arbol() : C.casa(), x: 30 + (i * 53) % (W - 60), y: 30 + (i * 97) % (H - 60), angulo: 0, escala: tipo === 0 ? 0.3 : 0.7, alfa: 1, elev: 0, fase: i };
      n.se_mueve = i >= 130;
      nodos.push(n);
    }
    nodos.forEach(function (q) { PP.capas(q.pieza); });
    return medir(nodos, ms, { aplanar: aplanar !== false }).then(function (r) { delete PP.ajustes.aplanar; return r; });
  };
})();
