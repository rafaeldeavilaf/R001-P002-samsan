/* Página de banco de assets/papel/titere.js (se arma con banco.pagina y se mira con captura.py).
   Arriba: el muñeco articulado (PP.titeres.muneco) al lado de C.muneco() del catálogo, para comparar, y tres
   animales con títeres simples. Un botón HTML por pose, ciclo y gesto; tocar el muñeco lo hace saludar y tocar
   un animal lo hace saltar. Abajo: la escena de rendimiento (100 nodos y, al medir, 6 muñecos caminando).
     window.__demoTitere.medir()          -> { fallas: [...], ...datos }   (síncrono; fallas vacía = bien)
     window.__demoTitere.fps(ms, cuantos) -> promesa con { fpsP5, fpsMedio, msPorMuneco, ... }
     window.__demoTitere.pose(nombre, o)  -> pone una pose ya terminada (para las capturas)
     window.__demoTitere.instante(nombre, ms, o) -> la pose, ms después de pedirla (un salto a medio camino)
     window.__demoTitere.ciclo(nombre, ms)       -> el ciclo, ms después de arrancar (reloj a mano: queda quieto ahí)
     window.__demoTitere.suelta()         -> devuelve el reloj a la página */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo;
  var banco = document.getElementById('banco');
  banco.style.maxWidth = '1100px';
  var css = document.createElement('style');
  css.textContent =
    '.dt-fila{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;align-items:center}' +
    '.dt-fila b{font-size:13px;min-width:64px}' +
    '.dt-b{min-height:48px;min-width:64px;padding:6px 12px;border-radius:12px;border:2px solid #1E1426;background:#FFF6DC;color:#1E1426;font:800 15px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}' +
    '.dt-b:focus-visible{outline:4px solid #1E1426;outline-offset:2px}' +
    '.dt-b[aria-pressed="true"]{background:#1E1426;color:#FFF6DC}' +
    '.dt-rotulo{background:#FFF6DC;color:#1E1426;font:800 12px system-ui,sans-serif;padding:2px 7px;border-radius:6px;border:2px solid #1E1426;white-space:nowrap;pointer-events:none}' +
    '.dt-dato{margin:4px 0;font-size:13px;min-height:18px}' +
    'h2.dt{font-size:15px;margin:8px 0 4px;font-weight:800}';
  document.head.appendChild(css);

  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; }
  function titulo(t) { banco.appendChild(el('h2', 'dt', t)); }
  function fila(nombre) { var f = el('div', 'dt-fila'); f.appendChild(el('b', '', nombre)); banco.appendChild(f); return f; }
  function boton(f, texto, fn) {
    var b = el('button', 'dt-b', texto);
    b.type = 'button';
    b.addEventListener('click', function () { fn(b); });
    f.appendChild(b);
    return b;
  }

  /* ================= 1. El muñeco, su referencia del catálogo y tres animales ================= */
  titulo('Títeres: el muñeco articulado, C.muneco() del catálogo y tres animales');
  var angosto = window.innerWidth < 640;
  var L = angosto
    ? { ancho: 400, alto: 480, pal: [116, 196, 0.58], ref: [306, 196, 0.58], ani: [[70, 424], [200, 424], [330, 424]], ea: 1.25 }
    : { ancho: 800, alto: 450, pal: [205, 236, 0.8], ref: [525, 236, 0.8], ani: [[712, 110], [712, 236], [712, 362]], ea: 1.5 };
  var caja = el('div');
  banco.appendChild(caja);
  var E = PP.escena(caja, { ancho: L.ancho, alto: L.alto, nombre: 'Paper puppets' });
  var dato = el('p', 'dt-dato');

  var t = PP.titeres.muneco();
  var pal = t.nodo(E, { id: 'pal', x: L.pal[0], y: L.pal[1], escala: L.pal[2], toque: true, nombre: 'Paper pal' });
  var ref = E.nodo({ id: 'ref', pieza: C.muneco(), x: L.ref[0], y: L.ref[1], escala: L.ref[2] });
  function rotulo(nodo, texto) { E.ancla(nodo, el('div', 'dt-rotulo', texto), { lado: 'abajo', dy: 2, dentro: true }); }
  rotulo(pal, 'PP.titeres.muneco()');
  rotulo(ref, 'C.muneco()');

  var animales = ['dog', 'cat', 'duck'].map(function (v, i) {
    var a = PP.titeres.simple(function () { return C.animal({ valor: v }); });
    var n = a.nodo(E, { id: v, x: L.ani[i][0], y: L.ani[i][1], escala: L.ea, toque: true, nombre: v.charAt(0).toUpperCase() + v.slice(1) });
    return { t: a, n: n, valor: v };
  });

  function contar() {
    var e = E.estado(), s = t.estado();
    dato.textContent = 'pose ' + (s.pose || '-') + ' · ciclo ' + (s.ciclo || '-') + ' · ambiente ' + (s.ambiente.join(', ') || '-') +
      ' · cuadros ' + e.cuadros + ' · sombras vivas ' + (PP.ajustes.sombrasVivas !== false ? 'sí' : 'no') + ' · movimiento ' + (PP.ajustes.movimiento !== false ? 'sí' : 'reducido');
  }
  function luego() { setTimeout(contar, 80); }

  var f1 = fila('Poses');
  ['quieto', 'saluda', 'celebra', 'piensa'].forEach(function (p) { boton(f1, p, function () { t.pose(p); luego(); }); });
  boton(f1, 'señala izq', function () { t.pose('senala', { lado: 'izq' }); luego(); });
  boton(f1, 'señala der', function () { t.pose('senala', { lado: 'der' }); luego(); });
  var f2 = fila('Ciclos');
  boton(f2, 'camina', function () { t.ciclo('camina'); luego(); });
  boton(f2, 'respira', function () { t.ciclo('respira'); luego(); });
  boton(f2, 'parar', function () { t.parar(); t.pose('quieto', { ms: 200 }); luego(); });
  boton(f2, 'mira izq', function () { t.mirar('izq'); animales.forEach(function (a) { a.t.mirar('izq'); }); luego(); });
  boton(f2, 'mira der', function () { t.mirar('der'); animales.forEach(function (a) { a.t.mirar('der'); }); luego(); });
  var f3 = fila('Animales');
  ['salta', 'asiente', 'niega', 'late'].forEach(function (g) {
    boton(f3, g, function () { animales.forEach(function (a, i) { PP.anim.espera(i * 90).luego(function () { a.t.pose(g); }); }); luego(); });
  });
  var f4 = fila('Ajustes');
  boton(f4, 'sombras vivas', function (b) {
    PP.ajustes.sombrasVivas = PP.ajustes.sombrasVivas === false;
    b.setAttribute('aria-pressed', String(PP.ajustes.sombrasVivas !== false)); E.pedir(); luego();
  }).setAttribute('aria-pressed', String(PP.ajustes.sombrasVivas !== false));
  boton(f4, 'menos movimiento', function (b) {
    PP.ajustes.movimiento = PP.ajustes.movimiento === false;
    b.setAttribute('aria-pressed', String(PP.ajustes.movimiento === false)); luego();
  }).setAttribute('aria-pressed', String(PP.ajustes.movimiento === false));
  boton(f4, 'levantar', function (b) {
    var arriba = !(pal.elev > 0.5);
    PP.anim.a(pal, { elev: arriba ? 1 : 0 }, { ms: 180 });
    b.setAttribute('aria-pressed', String(arriba));
  }).setAttribute('aria-pressed', 'false');
  banco.appendChild(dato);

  /* Con el ratón, el dedo o el teclado (el botón del espejo): el muñeco saluda y los animales saltan. */
  function tocar(n) {
    if (!n || !n.titere) return;
    if (n === pal) t.pose('saluda'); else n.titere.pose('salta');
    luego();
  }
  E.el.addEventListener('click', function (ev) {
    var n = E.nodoDe(ev.target), p;
    if (!n) { p = E.aLienzo(ev.clientX, ev.clientY); n = E.enPunto(p.x, p.y); }
    tocar(n);
  });
  luego();

  /* ================= 2. Rendimiento: 100 nodos y 6 muñecos caminando ================= */
  titulo('Rendimiento: 100 nodos y, al medir, 6 muñecos caminando');
  var caja2 = el('div');
  banco.appendChild(caja2);
  var E2 = PP.escena(caja2, { ancho: 800, alto: 450, nombre: 'Puppet benchmark' });
  var hacer = [
    function () { return C.arbol(); }, function () { return C.casa(); }, function () { return C.arbusto(); }, function () { return C.nube(); },
    function () { return C.tarjeta({ texto: '5' }); }, function () { return C.gema(); }, function () { return C.casa({ color: '#8FB8D9', techo: '#3E5C8A' }); }
  ];
  var s = 11;
  function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  var k;
  for (k = 0; k < 100; k++) E2.nodo({ pieza: hacer[k % hacer.length](), x: 30 + azar() * 740, y: 30 + azar() * 250, escala: 0.55 + azar() * 0.25 });
  var caminantes = [];
  function ponerCaminantes(cuantos) {
    var i, w;
    while (caminantes.length > cuantos) caminantes.pop().destruir();
    for (i = caminantes.length; i < cuantos; i++) {
      w = PP.titeres.muneco();
      w.nodo(E2, { x: 80 + i * 128, y: 330, escala: 0.42, z: 5 });
      caminantes.push(w);
    }
  }
  var dato2 = el('p', 'dt-dato');
  var f5 = fila('Medir');
  boton(f5, '6 caminando', function () { ponerCaminantes(6); caminantes.forEach(function (w, i) { w.ciclo('camina', { fase: i / 6 }); }); });
  boton(f5, 'medir 4 s', function () { demo.fps(4000, 6).then(function (r) { dato2.textContent = JSON.stringify(r); }); });
  boton(f5, 'quitar', function () { ponerCaminantes(0); });
  banco.appendChild(dato2);

  /* ================= 3. Ganchos para captura.py y para el verificador de conjunto ================= */
  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  var UNO = { escala: 1, escalaX: 1, escalaY: 1, angulo: 0, elev: 0 };
  var LADO = 560, MEDIO = LADO / 2;
  /* Dibuja algo en un lienzo transparente con el origen en el centro y devuelve sus píxeles. */
  function pixeles(fn) {
    var c = document.createElement('canvas'), g;
    c.width = LADO; c.height = LADO;
    g = c.getContext('2d', { willReadFrequently: true });
    g.translate(MEDIO, MEDIO);
    fn(g);
    return g.getImageData(0, 0, LADO, LADO).data;
  }
  function delTitere(tt) { return pixeles(function (g) { tt.estado(); tt.nodoDemo.dibujar(g, UNO); }); }
  /* Caja de los píxeles con alfa mayor que el umbral, en unidades del muñeco (origen en el centro). */
  function cajaDe(d, umbral) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, x, y;
    for (y = 0; y < LADO; y++) for (x = 0; x < LADO; x++) {
      if (d[(y * LADO + x) * 4 + 3] > umbral) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return { x0: x0 - MEDIO, y0: y0 - MEDIO, x1: x1 + 1 - MEDIO, y1: y1 + 1 - MEDIO };
  }
  /* En una ventana (unidades del muñeco): hacia dónde cae la sombra (píxeles a medias) respecto a lo opaco. */
  function luz(d, vx0, vy0, vx1, vy1) {
    var sx = 0, sy = 0, sn = 0, ox = 0, oy = 0, on = 0, x, y, a;
    for (y = Math.round(vy0 + MEDIO); y < vy1 + MEDIO; y++) for (x = Math.round(vx0 + MEDIO); x < vx1 + MEDIO; x++) {
      a = d[(y * LADO + x) * 4 + 3];
      if (a > 250) { ox += x; oy += y; on++; } else if (a > 12) { sx += x * a; sy += y * a; sn += a; }
    }
    return on && sn ? { dx: +(sx / sn - ox / on).toFixed(2), dy: +(sy / sn - oy / on).toFixed(2) } : null;
  }
  function correr(ms) { PP.reloj.avanzar(ms); }

  var demo = window.__demoTitere = {
    E: E, E2: E2, t: t, pal: pal, ref: ref, animales: animales, caminantes: caminantes,
    /* Pone una pose y la lleva a su final con el reloj a mano: la captura la ve terminada. */
    pose: function (nombre, o) {
      PP.reloj.manual(true);
      t.parar(); t.pose('quieto', { ms: 0 }); correr(40);
      t.pose(nombre, o); correr(3000);
      E.dibujarYa(); contar();
      return t.estado();
    },
    /* La pose, ms después de pedirla (el saltito de «celebra» a medio camino, el brazo a media subida). */
    instante: function (nombre, ms, o) {
      PP.reloj.manual(true);
      t.parar(); t.pose('quieto', { ms: 0 }); correr(40);
      t.pose(nombre, o); correr(ms);
      E.dibujarYa(); contar();
      return t.estado();
    },
    ciclo: function (nombre, ms) {
      PP.reloj.manual(true);
      t.parar(); t.pose('quieto', { ms: 0 }); correr(40);
      var ok = t.ciclo(nombre); correr(ms);
      E.dibujarYa(); contar();
      return { arranco: ok, estado: t.estado() };
    },
    /* Un gesto de los animales, ms después de pedirlo. */
    gesto: function (nombre, ms) {
      PP.reloj.manual(true);
      animales.forEach(function (a) { a.t.parar(); a.t.pose(nombre); });
      correr(ms);
      E.dibujarYa();
      return animales.map(function (a) { var h = a.t.hueso('cuerpo'); return { valor: a.valor, x: +h.x.toFixed(2), y: +h.y.toFixed(2), angulo: +h.angulo.toFixed(3), escala: +h.escala.toFixed(3) }; });
    },
    suelta: function () { t.parar(); t.pose('quieto', { ms: 0 }); PP.reloj.manual(false); E.pedir(); return true; },

    /* Lo que solo se ve en un navegador de verdad, de una vez y sin esperas (el reloj va a mano mientras dura):
       1. en «quieto», el títere copia las mismas piezas en los mismos sitios que C.muneco();
       2. cada pose, ciclo y gesto cabe en n.tam;
       3. con sombras vivas, la sombra de un brazo girado cae abajo a la derecha;
       4. quieto no gasta cuadros; un ciclo sí, y al pararlo deja de gastarlos;
       5. el botón del espejo mide 44 px o más. */
    medir: function () {
      var fallas = [], out = { fallas: fallas };
      var vivas0 = PP.ajustes.sombrasVivas, mov0 = PP.ajustes.movimiento;
      function exigir(cond, que, dato) { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return !!cond; }
      try {
        PP.reloj.manual(true);
        PP.ajustes.movimiento = true;
        var tt = PP.titeres.muneco(), nn = tt.nodo(E, { x: -4000, y: -4000, visible: false });
        tt.nodoDemo = nn;
        var cat = pixeles(function (g) { C.muneco().dibujar(g, 0, 0); });

        /* 1. Quieto contra el catálogo. Con la pieza tal cual (sin sombras vivas) tiene que salir idéntico. */
        PP.ajustes.sombrasVivas = false;
        var hor = delTitere(tt), i, dif = 0, max = 0, v;
        for (i = 0; i < cat.length; i++) { v = Math.abs(cat[i] - hor[i]); if (v > max) max = v; if (v > 2) dif++; }
        out.quietoHorneado = { pixelesDistintos: dif, diferenciaMax: max };
        exigir(dif === 0, 'quieto con la pieza tal cual no es idéntico a C.muneco()', out.quietoHorneado);
        /* Con sombras vivas cambian las sombras, no las caras: la caja de lo opaco es la misma y la diferencia media es chica. */
        PP.ajustes.sombrasVivas = true;
        var viv = delTitere(tt), suma = 0, n = 0, c1 = cajaDe(cat, 250), c2 = cajaDe(viv, 250);
        for (i = 0; i < cat.length; i += 4) {
          if (cat[i + 3] > 250 && viv[i + 3] > 250) { suma += Math.abs(cat[i] - viv[i]) + Math.abs(cat[i + 1] - viv[i + 1]) + Math.abs(cat[i + 2] - viv[i + 2]); n += 3; }
        }
        out.quietoVivo = { cajaCatalogo: c1, cajaTitere: c2, diferenciaMediaOpaco: +(suma / (n || 1)).toFixed(2) };
        exigir(Math.abs(c1.x0 - c2.x0) <= 1 && Math.abs(c1.y0 - c2.y0) <= 1 && Math.abs(c1.x1 - c2.x1) <= 1 && Math.abs(c1.y1 - c2.y1) <= 1, 'quieto con sombras vivas no ocupa la misma caja que C.muneco()', out.quietoVivo);
        exigir(suma / (n || 1) < 6, 'quieto con sombras vivas se ve distinto de C.muneco() en lo opaco', out.quietoVivo.diferenciaMediaOpaco);

        /* 2. Cada pose y cada ciclo, dentro de n.tam (con 12 px de holgura para la sombra). */
        var tam = tt.tam, cajas = {}, HOLG = 12;
        function dentro(nombre) {
          var b = cajaDe(delTitere(tt), 60);
          cajas[nombre] = [Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1)];
          exigir(b.x0 >= tam.cx - tam.w / 2 - HOLG && b.x1 <= tam.cx + tam.w / 2 + HOLG && b.y0 >= tam.cy - tam.h / 2 - HOLG && b.y1 <= tam.cy + tam.h / 2 + HOLG,
            nombre + ' se sale de n.tam', { caja: cajas[nombre], tam: tam });
        }
        ['quieto', 'saluda', 'celebra', 'piensa', 'senalaIzq', 'senalaDer'].forEach(function (p) {
          tt.pose(p, { ms: 0 }); correr(p === 'celebra' ? 220 : 400);       /* celebra: en lo alto del salto */
          exigir(tt.estado().pose === p, 'la pose ' + p + ' no quedó puesta', tt.estado());
          dentro(p);
          correr(3000);
        });
        tt.pose('quieto', { ms: 0 }); correr(40);
        exigir(tt.ciclo('camina') === true, 'camina no arrancó');
        [190, 380].forEach(function (ms, j) { correr(j ? ms - 190 : ms); dentro('camina@' + ms); });
        tt.parar(); tt.pose('quieto', { ms: 0 }); correr(40);
        out.tam = { w: tam.w, h: tam.h, cx: +tam.cx.toFixed(1), cy: +tam.cy.toFixed(1) }; out.cajas = cajas;

        /* 3. La luz: en «saluda» la mano queda sola arriba a la derecha. Con sombras vivas su sombra cae abajo
              a la derecha; con la pieza tal cual (horneada y girada 130 grados) cae hacia otro lado. */
        tt.pose('saluda', { ms: 0 }); correr(3000);
        PP.ajustes.sombrasVivas = true;
        var lv = luz(delTitere(tt), 128, -110, 200, -20);
        PP.ajustes.sombrasVivas = false;
        var lh = luz(delTitere(tt), 128, -110, 200, -20);
        PP.ajustes.sombrasVivas = true;
        out.luz = { vivas: lv, horneada: lh };
        exigir(lv && lv.dx > 0.4 && lv.dy > 0.4, 'con sombras vivas, la sombra del brazo levantado no cae abajo a la derecha', lv);
        exigir(lh && !(lh.dx > 0.4 && lh.dy > 0.4), 'el control de la luz no distingue: la sombra horneada y girada también cae abajo a la derecha', lh);
        tt.destruir();

        /* 4. Cuadros: quieto no dibuja; un ciclo principal pide uno tras otro; respira (de ambiente) pide solo cuando
           se nota en px, unos pocos por vuelta y no 216; al parar, otra vez no. */
        t.parar(); t.pose('quieto', { ms: 0 }); correr(400);
        animales.forEach(function (a) { a.t.parar(); });
        correr(100);
        var q0 = E.estado().cuadros; correr(300);
        var q1 = E.estado().cuadros;
        var arranco = t.ciclo('camina'); correr(300);
        var q2 = E.estado().cuadros;
        t.parar(); t.pose('quieto', { ms: 0 }); correr(400);
        var qr0 = E.estado().cuadros;
        var arrancoR = t.ciclo('respira'); correr(3600);
        var qr1 = E.estado().cuadros;
        t.parar(); correr(60);
        var q3 = E.estado().cuadros; correr(300);
        var q4 = E.estado().cuadros;
        out.cuadros = { quieto: q1 - q0, caminando: q2 - q1, respirando: qr1 - qr0, trasParar: q4 - q3, arranco: arranco, arrancoRespira: arrancoR };
        exigir(q1 - q0 === 0, 'el títere quieto gasta cuadros', q1 - q0);
        exigir(arranco === true && q2 - q1 >= 15, 'el ciclo camina no pide cuadros', out.cuadros);
        exigir(arrancoR === true && qr1 - qr0 >= 2, 'el ciclo respira no pide cuadros', out.cuadros);
        exigir(qr1 - qr0 <= 72, 'el ciclo respira redibuja casi a cada cuadro (más de 20 por segundo)', out.cuadros);
        exigir(q4 - q3 === 0, 'tras parar el ciclo siguen saliendo cuadros', q4 - q3);
        /* Con menos movimiento, los ciclos no arrancan y la pose llega de una vez. */
        PP.ajustes.movimiento = false;
        var noArranca = t.ciclo('camina');
        t.pose('saluda'); correr(34);
        out.reducido = { ciclo: noArranca, brazo: +t.hueso('brazoDer').angulo.toFixed(3) };
        exigir(noArranca === false, 'con menos movimiento arrancó un ciclo');
        exigir(Math.abs(t.hueso('brazoDer').angulo + 2.3) < 0.001, 'con menos movimiento la pose no saltó al final', out.reducido);
        PP.ajustes.movimiento = true;
        t.pose('quieto', { ms: 0 }); correr(40);

        /* 5. El botón del espejo del muñeco y de los animales: 44 px o más, y encima de su figura. */
        E.dibujarYa();
        out.botones = [pal].concat(animales.map(function (a) { return a.n; })).map(function (nodo) {
          var r = nodo.el ? nodo.el.getBoundingClientRect() : null, cj = nodo.caja(), p0 = E.aPantalla(cj.x, cj.y), p1 = E.aPantalla(cj.x + cj.w, cj.y + cj.h);
          var b = r ? { id: nodo.id, w: +r.width.toFixed(1), h: +r.height.toFixed(1) } : { id: nodo.id, sinBoton: true };
          exigir(r && r.width >= 43.9 && r.height >= 43.9, 'el botón de ' + nodo.id + ' mide menos de 44 px', b);
          exigir(r && r.left <= p0.x + 1.5 && r.top <= p0.y + 1.5 && r.right >= Math.min(p1.x, E.lienzo.getBoundingClientRect().right) - 1.5, 'el botón de ' + nodo.id + ' no cubre su figura', b);
          return b;
        });
      } catch (e) {
        fallas.push('medir() lanzó: ' + (e && e.stack || e));
      }
      PP.ajustes.sombrasVivas = vivas0; PP.ajustes.movimiento = mov0;
      PP.reloj.manual(false);
      E.pedir(); E2.pedir();
      return out;
    },

    /* 100 nodos y `cuantos` muñecos caminando durante ms. Primero un tramo sin muñecos (la escena se redibuja
       igual en cada cuadro) para restar su costo. FPS percentil 5 = 1000 / (percentil 95 de la duración). */
    fps: function (ms, cuantos) {
      ms = ms || 4000; cuantos = cuantos === undefined ? 6 : cuantos;
      PP.reloj.manual(false);
      if (E2.el.scrollIntoView) E2.el.scrollIntoView({ block: 'center' });      /* a la vista: lo que no se ve no se pinta */
      return new Promise(function (listo) {
        var BASE = 1200, ini = performance.now(), ult = ini, n = 0, fase = 0, tb = [], tm = [], db = 0, dm = 0, c0 = 0;
        ponerCaminantes(0);
        var quitar = PP.reloj.alCuadro(function () {
          var a = performance.now();
          if (n > 5) { if (fase === 0) { tb.push(a - ult); db += E2.estado().msUltimo; } else if (n > c0 + 5) { tm.push(a - ult); dm += E2.estado().msUltimo; } }
          ult = a; n++;
          E2.pedir();
          if (fase === 0 && a - ini >= BASE) {
            fase = 1; c0 = n;
            ponerCaminantes(cuantos);
            caminantes.forEach(function (w, i) { w.ciclo('camina', { fase: i / cuantos }); });
          }
          if (a - ini < BASE + ms) return true;
          quitar();
          var p95 = percentil(tm, 0.95), medio = tm.reduce(function (x, y) { return x + y; }, 0) / (tm.length || 1), e = E2.estado();
          var caminando = caminantes.filter(function (w) { return w.estado().ciclo === 'camina'; }).length;
          listo({
            fpsP5: +(1000 / p95).toFixed(1), fpsMedio: +(1000 / medio).toFixed(1), msCuadroP95: +p95.toFixed(2),
            fpsP5SinMunecos: +(1000 / percentil(tb, 0.95)).toFixed(1),
            msDibujoSin: +(db / (tb.length || 1)).toFixed(3), msDibujoCon: +(dm / (tm.length || 1)).toFixed(3),
            msPorMuneco: +((dm / (tm.length || 1) - db / (tb.length || 1)) / (cuantos || 1)).toFixed(3),
            medidos: tm.length, nodos: e.nodos, dibujados: e.dibujados, munecos: cuantos, caminando: caminando,
            sombrasVivas: PP.ajustes.sombrasVivas !== false, dpr: PP.dpr(), lienzo: E2.lienzo.width + 'x' + E2.lienzo.height,
            nivel: PP.calidad && PP.calidad.nivel ? PP.calidad.nivel() : null
          });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    }
  };
})();
