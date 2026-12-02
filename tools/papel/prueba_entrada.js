/* Pruebas de assets/papel/entrada.js (contrato: docs/motor-papel.md, 3.6).
   USO: node tools/verify_papel.js entrada              las pruebas y, después, el control negativo
        node tools/papel/prueba_entrada.js --control    solo el control negativo
        node tools/papel/prueba_entrada.js --sin-control  solo las pruebas
   Cada mundo es una ventana de jsdom con una escena de 800 × 450 puesta en (10, 20): un punto lógico (x, y)
   cae en la ventana en (10 + x·k, 20 + y·k), con k = E.escalaCss. El reloj va en manual.
   Lo que jsdom no ve (el ratón, el dedo y el teclado de verdad, touch-action, el menú del dedo mantenido,
   los FPS) lo mira en Chrome real _local/papel/entrada_chrome.py sobre tools/papel/demo_entrada.js.

   CONTROL NEGATIVO: cada copia de entrada.js con una cosa importante deshecha tiene que hacer fallar estas
   pruebas. SAMSAN_PAPEL_ENTRADA=<ruta> prueba esa copia en vez de assets/papel/entrada.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const banco = require('./banco');
const t = banco.informe('entrada');
const ENTRADA = process.env.SAMSAN_PAPEL_ENTRADA || 'entrada.js';
const BASE = ['papel.js', 'piezas.js', 'reloj.js', 'anim.js', 'escena.js'];

/* ---------- Un mundo: ventana, escena, entrada y ayudas ---------- */
function mundo(op) {
  op = op || {};
  const b = banco.cargar((op.modulos || BASE).concat([ENTRADA]), { dpr: 2, sinCanvas: op.sinCanvas, html: op.html });
  const { PP, w, doc } = b;
  const m = { b, PP, w, doc, reloj: { t: 5000 }, capturas: [], liberadas: [], ev: [] };
  if (op.sinCanvas) return m;
  const cont = doc.getElementById(op.id || 'banco');
  banco.rect(cont, 10, 20, op.anchoCss || 800, 450);
  const E = m.E = PP.escena(cont, { nombre: 'Mesa' });
  E.el.setPointerCapture = id => m.capturas.push(id);
  E.el.releasePointerCapture = id => m.liberadas.push(id);
  if (op.antesDeEntrada) op.antesDeEntrada(m);
  m.en = op.sinEntrada ? null : PP.entrada(E, Object.assign({ ahora: () => m.reloj.t }, op.entrada || {}));
  m.pieza = (an, al, color) => PP.pieza({ forma: PP.formas.rect(an, al), recto: true, color: color || '#E07A3F', altura: 2 });
  m.cl = (x, y) => [10 + x * E.escalaCss * (m.anc || 1), 20 + y * E.escalaCss * (m.anc || 1)];
  m.cuadros = ms => PP.reloj.avanzar(ms === undefined ? 16.67 : ms);
  /* Un evento de puntero en el punto lógico (x, y), sobre el botón del nodo dado o sobre el lienzo. */
  m.P = (tipo, x, y, extra, sobre) => {
    const c = m.cl(x, y);
    return banco.puntero(w, sobre && sobre.el ? sobre.el : sobre && sobre.dispatchEvent ? sobre : E.lienzo, tipo, c[0], c[1], extra);
  };
  m.toque = (n, x, y, extra) => { m.P('pointerdown', x === undefined ? n.x : x, y === undefined ? n.y : y, extra, n); return m.P('pointerup', x === undefined ? n.x : x, y === undefined ? n.y : y, extra, n); };
  /* Baja sobre el nodo y arrastra hasta (x, y) lógicos, en pasos. No sube. */
  m.arrastra = (n, x, y, extra) => {
    m.P('pointerdown', n.x, n.y, extra, n);
    for (let i = 1; i <= 4; i++) m.P('pointermove', n.x + (x - n.x) * i / 4, n.y + (y - n.y) * i / 4, extra, n);
  };
  m.sube = (x, y, extra) => m.P('pointerup', x, y, extra);
  m.tecla = (el, key, extra) => banco.tecla(w, el, key, extra);
  m.click = (el, detail) => { const e = new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: detail }); el.dispatchEvent(e); return e; };
  m.st = () => m.en.estado();
  m.id = n => (n ? n.id : null);
  return m;
}
/* Dos tarjetas (a, b) abajo y dos destinos (d1, d2) arriba. Las piezas miden 60 × 80; los destinos, 80 × 100:
   d1 ocupa x 260 a 340, y 70 a 170; d2, x 460 a 540. */
function mesa(op) {
  const m = mundo(op), E = m.E, en = m.en, ev = m.ev;
  const pz = m.pieza(60, 80), pd = m.pieza(80, 100, '#A88355');
  m.d1 = E.nodo({ id: 'd1', pieza: pd, x: 300, y: 120, nombre: 'Slot 1', orden: 5 });
  m.d2 = E.nodo({ id: 'd2', pieza: pd, x: 500, y: 120, nombre: 'Slot 2', orden: 6 });
  m.a = E.nodo({ id: 'a', pieza: pz, x: 100, y: 350, nombre: 'Card A', orden: 1 });
  m.b2 = E.nodo({ id: 'b', pieza: pz, x: 200, y: 350, nombre: 'Card B', orden: 2 });
  m.regla = null;
  m.opT = {
    alTomar: (n, c) => ev.push('tomar:' + n.id + ':' + c),
    alSoltar: (n, d, c) => { ev.push('soltar:' + n.id + '>' + d.id + ':' + c); return m.regla ? m.regla(n, d) : undefined; },
    alCancelar: (n, mo) => ev.push('cancelar:' + n.id + ':' + mo),
    alPosar: (n, d) => ev.push('posar:' + n.id + '>' + d.id),
    alVolver: n => ev.push('volver:' + n.id)
  };
  m.opD = { alEntrar: (d, n) => ev.push('entrar:' + d.id + '<' + (n ? n.id : '-')), alSalir: (d, n) => ev.push('salir:' + d.id + '<' + (n ? n.id : '-')) };
  if (en) {
    en.tomable(m.a, m.opT); en.tomable(m.b2, m.opT);
    en.destino(m.d1, Object.assign({}, m.opD, (op && op.d1) || {})); en.destino(m.d2, Object.assign({}, m.opD, (op && op.d2) || {}));
  }
  m.cuadros(100);
  return m;
}
const cerca = (a, b, mg) => Math.abs(a - b) <= (mg === undefined ? 0.01 : mg);

/* ================= 1. Crear ================= */
{
  const m = mesa(), { PP, E, en } = m;
  t.ok(m.b.errores.length === 0, 'carga sin errores', m.b.errores);
  t.ok(typeof PP.entrada === 'function', 'PP.entrada existe');
  t.ok(PP.entrada(null) === null && PP.entrada({}) === null && PP.entrada({ el: {} }) === null, 'sin escena (o con algo que no lo es) devuelve null');
  t.igual(['tomable', 'destino', 'tocable', 'estado', 'bloquear', 'soltarTodo', 'destruir'].filter(k => typeof en[k] !== 'function'), [], 'la entrada trae sus siete funciones');
  t.ok(PP.entrada(E, { umbral: 99 }) === en, 'PP.entrada dos veces sobre la misma escena devuelve la misma');
  t.ok(E.el.style.userSelect === 'none', 'la escena no deja seleccionar texto');
  t.igual([m.st().viva, m.st().bloqueada, m.st().tomada, m.st().modo, m.st().candidato, m.st().tomables, m.st().destinos, m.st().tocables], [true, false, null, null, null, 2, 2, 0], 'estado inicial');
  t.igual(PP.entrada.defecto, { umbral: 8, dedoArriba: 40, iman: 56, crecer: 0.08 }, 'valores de fábrica a la vista');
}
{
  const m = mundo({ sinCanvas: true }), PP = m.PP;
  const E = PP.escena(m.doc.getElementById('banco'), {});
  t.ok(E === null && PP.entrada(E) === null && m.b.errores.length === 0, 'sin Canvas no hay escena ni entrada, y nada revienta', m.b.errores);
}

/* ================= 2. tomable, destino, tocable: registro ================= */
{
  const m = mesa(), { E, en, a, d1 } = m;
  t.ok(a.arrastra === true && a.toque === true, 'tomable pone n.arrastra y n.toque');
  t.ok(a.el && a.el.style.touchAction === 'none', 'el botón de un tomable queda con touch-action: none', a.el && a.el.style.touchAction);
  t.ok(d1.el && d1.el.style.touchAction === 'manipulation' && d1.arrastra === false, 'el de un destino no');
  en.tomable(a, m.opT); en.tomable(a, m.opT);
  t.ok(m.st().tomables === 2, 'llamar tomable dos veces no duplica', m.st().tomables);
  t.ok(en.tomable(null) === null && en.tomable({}) === null && en.destino(undefined) === null && en.tocable(null, () => 0) === null, 'un nodo que no es de la escena no se registra');
  const otro = mundo({ html: '<main id="banco"></main>' });
  t.ok(en.tomable(otro.E.nodo({ pieza: otro.pieza(10, 10) })) === null, 'un nodo de otra escena tampoco');
  const s = E.nodo({ pieza: m.pieza(40, 40), x: 700, y: 400 });
  t.ok(en.tomable(s) === s && s.toque === true && s.arrastra === true, 'tomable devuelve el nodo y lo vuelve tocable');
  t.ok(en.tocable(s, 'no es función') === null, 'tocable sin función no registra');
  en.quitar(s);
  t.ok(s.arrastra === false && m.st().tomables === 2, 'quitar deja de atender el nodo');
  /* Cambiar las opciones al registrar otra vez. */
  let otra = 0;
  en.tomable(a, { alTomar: () => otra++ });
  m.toque(a); m.cuadros(300);
  t.ok(otra === 1 && m.ev.length === 0, 'registrar otra vez cambia las opciones', [otra, m.ev]);
}
{
  /* Precalentar las capas: antes de la primera levantada. */
  const pedidas = [];
  const m = mundo({ antesDeEntrada: mm => { const c = mm.PP.capas; mm.PP.capas = function (pz) { pedidas.push(pz); return c.apply(mm.PP, arguments); }; } });
  const pz = m.pieza(60, 80), n = m.E.nodo({ pieza: pz, x: 100, y: 100, nombre: 'A' });
  m.en.tomable(n, {});
  t.ok(pedidas.length === 0, 'tomable no dibuja capas de una vez (no traba el cuadro en que se registra)');
  m.cuadros(100);
  t.ok(pedidas.indexOf(pz) >= 0 && n.elev === 0, 'las capas de una pieza tomable se precalientan sin levantarla', pedidas.length);
  const m2 = mundo({ antesDeEntrada: mm => { mm.PP.ajustes.sombrasVivas = false; const c = mm.PP.capas; mm.PP.capas = function (pz2) { pedidas.push('x'); return c.apply(mm.PP, arguments); }; } });
  m2.en.tomable(m2.E.nodo({ pieza: m2.pieza(60, 80), x: 100, y: 100, nombre: 'A' }), {});
  m2.cuadros(100);
  t.ok(pedidas.indexOf('x') < 0, 'sin sombras vivas no se gastan capas');
}

/* ================= 3. Arrastrar con ratón ================= */
{
  const m = mesa(), { PP, E, a, d1, d2, ev } = m;
  m.P('pointerdown', 100, 350, null, a);
  t.ok(m.st().puntero && m.st().tomada === null && a.elev === 0 && ev.length === 0, 'bajar el puntero sobre una pieza no hace nada todavía');
  t.igual(m.capturas, [1], 'captura el puntero al bajar');
  m.P('pointermove', 106, 350, null, a); m.cuadros();
  t.ok(m.st().tomada === null && a.x === 100, 'moverse 6 px no la toma');
  m.P('pointermove', 108, 350, null, a); m.cuadros();
  t.ok(m.st().tomada === null && a.x === 100, 'moverse 8 px justos tampoco');
  m.P('pointermove', 109, 350, null, a);
  t.ok(m.st().tomada === a && m.st().modo === 'arrastre' && m.st().arrastrando, 'pasar de 8 px la toma', m.st().modo);
  t.igual(ev, ['tomar:a:arrastre'], 'alTomar llega una vez, con «arrastre»');
  t.ok(a.x === 109 && a.y === 350, 'y la pieza ya va con el puntero', [a.x, a.y]);
  t.ok(a.el.getAttribute('aria-pressed') === 'true', 'el botón dice que está tomada');
  m.cuadros(300);
  t.ok(E.nodos[E.nodos.length - 1] === a, 'la pieza tomada pasa al frente');
  t.ok(a.elev === 1, 'se levanta (PP.anim.levantar)', a.elev);
  m.P('pointermove', 300, 120, null, a);
  t.ok(m.st().candidato === d1 && ev[ev.length - 1] === 'entrar:d1<a', 'sobre un destino: alEntrar y candidato', ev);
  m.cuadros(300);
  t.ok(cerca(d1.elev, 0.15) && cerca(d1.escala, 1.06), 'resalte por defecto: el destino sube 0,15 y crece 6 %', [d1.elev, d1.escala]);
  m.P('pointermove', 500, 120, null, a);
  t.igual(ev.slice(-2), ['salir:d1<a', 'entrar:d2<a'], 'al pasar a otro destino: alSalir y alEntrar, en orden');
  m.cuadros(300);
  t.ok(d1.elev === 0 && d1.escala === 1 && cerca(d2.escala, 1.06), 'el resalte se va del que deja de ser candidato', [d1.elev, d1.escala, d2.escala]);
  m.sube(500, 120);
  t.igual(ev.slice(-2), ['salir:d2<a', 'soltar:a>d2:arrastre'], 'al soltar: alSalir y después alSoltar(n, destino, «arrastre»)');
  t.ok(m.st().tomada === null && m.st().candidato === null && !m.st().puntero && !a.el.hasAttribute('aria-pressed'), 'ya no hay nada tomado');
  m.cuadros(900);
  t.ok(a.x === 500 && a.y === 120 && a.elev === 0, 'queda posada en el centro del destino', [a.x, a.y, a.elev]);
  t.ok(ev[ev.length - 1] === 'posar:a>d2' && ev.indexOf('cancelar:a:sin-destino') < 0, 'alPosar al asentarse', ev);
  t.ok(a.casa.x === 100 && a.casa.y === 350, 'sin pedirlo, la casa no cambia');
  t.ok(m.en.donde(a) === d2 && m.en.donde(m.b2) === null, 'en.donde dice en qué destino quedó');
  t.ok(d2.elev === 0 && d2.escala === 1 && a.escala === 1, 'todo vuelve a su tamaño', [d2.elev, d2.escala, a.escala]);
  t.ok(PP.anim.activas() === 0, 'no queda ninguna animación viva');
}
{
  /* El punto de agarre se conserva: se toma de una esquina y la pieza no salta a centrarse. */
  const m = mesa(), { a } = m;
  m.P('pointerdown', 120, 375, null, a);
  m.P('pointermove', 220, 275, null, a);
  t.ok(a.x === 200 && a.y === 250, 'conserva el punto de agarre', [a.x, a.y]);
  m.P('pointermove', 221, 275, null, a);
  t.ok(a.x === 201 && a.y === 250, 'y sigue al puntero uno a uno');
  /* Fuera de la vista: el centro de la pieza no sale. */
  m.P('pointermove', 2000, -500, null, a);
  t.ok(a.x === 800 && a.y === 0, 'el centro de la pieza no sale de la vista', [a.x, a.y]);
  m.sube(2000, -500); m.cuadros(900);
  t.ok(a.x === 100 && a.y === 350 && m.ev.slice(-2).join() === 'cancelar:a:sin-destino,volver:a', 'soltada lejos de todo vuelve a casa', m.ev);
  /* Botón derecho: no cuenta. */
  m.P('pointerdown', 100, 350, { button: 2 }, a); m.P('pointermove', 200, 300, { button: 2 }, a);
  t.ok(m.st().tomada === null && !m.st().puntero, 'el botón derecho no arrastra');
  /* mover no crea objetos: siempre pasa uno de salida a la escena. */
  const E = m.E, sin = [];
  ['aLienzo', 'vista'].forEach(k => { const f = E[k]; E[k] = function () { if (!arguments[k === 'aLienzo' ? 3 : 1]) sin.push(k); return f.apply(E, arguments); }; });
  const cj = a.caja, cd = m.d1.caja; a.caja = function (o) { if (!o) sin.push('caja'); return cj.call(a, o); }; m.d1.caja = function (o) { if (!o) sin.push('caja'); return cd.call(m.d1, o); };
  m.arrastra(a, 300, 150);
  t.igual(sin, [], 'al arrastrar no se crea memoria: cada llamada a la escena reutiliza su objeto de salida');
  m.sube(300, 150);
}

/* ================= 4. Imán ================= */
{
  const caso = (x, y, op) => { const m = mesa(op); m.arrastra(m.a, x, y); const c = m.st().candidato; m.sube(x, y); m.cuadros(900); return { m, c: m.id(c), x: m.a.x, y: m.a.y, ev: m.ev }; };
  let r = caso(390, 120);
  t.ok(r.c === 'd1' && r.x === 300 && r.y === 120, 'soltada a 50 px del borde: el imán la lleva al destino', r);
  r = caso(400, 120);
  t.ok(r.c === null && r.x === 100 && r.ev.indexOf('soltar:a>d1:arrastre') < 0 && r.ev.indexOf('cancelar:a:sin-destino') >= 0, 'a 60 px de los dos: ninguno, vuelve a casa', [r.c, r.x, r.ev]);
  r = caso(395, 120);
  t.ok(r.c === 'd1', 'entre dos destinos gana el de borde más cercano (izquierda)', r.c);
  r = caso(405, 120);
  t.ok(r.c === 'd2' && r.x === 500, 'entre dos destinos gana el de borde más cercano (derecha)', r.c);
  r = caso(338, 168);
  t.ok(r.c === 'd1', 'el destino que contiene el centro de la pieza gana', r.c);
  r = caso(300, 225);
  t.ok(r.c === 'd1', 'por debajo, a 55 px', r.c);
  r = caso(300, 227);
  t.ok(r.c === null, 'a 57 px ya no', r.c);
  r = caso(390, 120, { entrada: { iman: 10 } });
  t.ok(r.c === null && r.x === 100, 'el radio del imán se configura (10 px: ya no llega)', r.c);
  r = caso(349, 120, { entrada: { iman: 10 } });
  t.ok(r.c === 'd1', 'con 10 px, a 9 sí', r.c);
  r = caso(400, 120, { d1: { iman: 100 } });
  t.ok(r.c === 'd1', 'cada destino puede traer su propio imán', r.c);
  r = caso(390, 120, { entrada: { iman: 0 } });
  t.ok(r.c === null, 'imán 0: solo vale soltar encima', r.c);
  /* Con un imán que alcanza a los dos destinos a la vez (80 px): gana el de borde más cercano, no el primero registrado. */
  r = caso(405, 120, { entrada: { iman: 80 } });
  t.ok(r.c === 'd2' && r.x === 500, 'dentro del imán de dos destinos gana el de borde más cercano (derecha, a 55 px contra 65)', [r.c, r.x]);
  r = caso(395, 120, { entrada: { iman: 80 } });
  t.ok(r.c === 'd1' && r.x === 300, 'y el otro si queda más cerca (izquierda)', [r.c, r.x]);
  /* A igual distancia de borde (los dos contienen el centro: se solapan), gana el de centro más cercano. */
  {
    const m = mesa();
    const d3 = m.E.nodo({ id: 'd3', pieza: m.pieza(80, 100, '#A88355'), x: 340, y: 120, nombre: 'Slot 3', orden: 7 });
    m.en.destino(d3, m.opD); m.cuadros(50);
    m.arrastra(m.a, 330, 120);
    t.ok(m.st().candidato === d3, 'si dos destinos contienen el centro de la pieza, gana el de centro más cercano', m.id(m.st().candidato));
    m.P('pointermove', 305, 120, null, m.a);
    t.ok(m.st().candidato === m.d1, 'y cambia al otro al acercarse a su centro', m.id(m.st().candidato));
    m.sube(305, 120);
  }
  /* El radio son px de pantalla: con la escena a la mitad, 100 unidades lógicas son 50 px. */
  r = caso(300, 270, { anchoCss: 400 });
  t.ok(r.m.E.escalaCss === 0.5 && r.c === 'd1', 'el imán se mide en px de pantalla (escena a la mitad: 100 unidades son 50 px)', [r.m.E.escalaCss, r.c]);
  r = caso(300, 290, { anchoCss: 400 });
  t.ok(r.c === null, 'y a la mitad tampoco llega más lejos de 56 px', r.c);
  /* No se pregunta acepta por los destinos que quedan lejos. */
  let preguntas = 0;
  const m = mesa({ d1: { acepta: () => { preguntas++; return true; } } });
  m.arrastra(m.a, 700, 400);
  t.ok(preguntas === 0, 'acepta no se llama para un destino fuera del imán', preguntas);
  m.P('pointermove', 300, 120, null, m.a);
  t.ok(preguntas > 0 && m.st().candidato === m.d1, 'y sí al acercarse');
}

/* ================= 5. acepta ================= */
{
  const vistos = [];
  const m = mesa({ d1: { acepta: (n, d) => { vistos.push(n.id + '>' + d.id); return false; } } });
  m.arrastra(m.a, 300, 120);
  t.ok(m.st().candidato === null && vistos[0] === 'a>d1', 'un destino que no acepta no es candidato; acepta recibe (pieza, destino)', vistos);
  m.sube(300, 120); m.cuadros(900);
  t.ok(m.a.x === 100 && m.ev.join().indexOf('soltar') < 0 && m.ev.join().indexOf('entrar') < 0 && m.ev.indexOf('cancelar:a:sin-destino') >= 0, 'soltar sobre él es soltar en ningún lado', m.ev);
  /* Si el de encima no acepta, gana el siguiente dentro del imán. */
  const m2 = mesa({ d1: { acepta: () => false } });
  m2.arrastra(m2.a, 405, 120);
  t.ok(m2.st().candidato === m2.d2, 'gana el siguiente destino que sí acepta');
  const m3 = mesa({ d1: { acepta: () => undefined } });
  m3.arrastra(m3.a, 300, 120);
  t.ok(m3.st().candidato === null, 'acepta que no devuelve nada no acepta');
  const m4 = mesa({ entrada: { acepta: (n, d) => d.id === 'd2' } });
  m4.arrastra(m4.a, 300, 120);
  t.ok(m4.st().candidato === null, 'acepta por defecto en PP.entrada');
  m4.P('pointermove', 500, 120, null, m4.a);
  t.ok(m4.st().candidato === m4.d2, 'que deja pasar al otro');
}

/* ================= 6. Rechazo sin castigo ================= */
{
  const m = mesa(), { PP, a } = m;
  m.regla = () => false;
  m.arrastra(a, 310, 130); m.cuadros(200);
  m.sube(310, 130);
  t.ok(m.ev[m.ev.length - 1] === 'soltar:a>d1:arrastre' && m.st().tomada === null, 'alSoltar decide');
  let tiembla = 0, baseFija = true, maxElev = 0;
  for (let i = 0; i < 12; i++) { m.cuadros(); if (Math.abs(a.x - 310) > 1) tiembla++; if (PP.anim.base(a, 'x') !== 310) baseFija = false; maxElev = Math.max(maxElev, a.elev); }
  t.ok(tiembla >= 3 && baseFija, 'si devuelve false la pieza se sacude donde está (PP.anim.base sigue quieta)', [tiembla, baseFija]);
  t.ok(maxElev === 1, 'y sigue levantada mientras se sacude');
  m.cuadros(1200);
  t.ok(a.x === 100 && a.y === 350 && a.elev === 0, 'y después vuelve a casa', [a.x, a.y, a.elev]);
  t.ok(m.ev.indexOf('volver:a') >= 0 && m.ev.join().indexOf('posar') < 0 && m.ev.join().indexOf('cancelar') < 0, 'avisa alVolver; ni alPosar ni alCancelar', m.ev);
  t.ok(m.en.donde(a) === null, 'no quedó en ningún destino');
  /* Tomarla a media sacudida: no sale volando a casa. */
  m.arrastra(a, 310, 130); m.sube(310, 130); m.cuadros(80);
  m.P('pointerdown', a.x, a.y, null, a); m.P('pointermove', 400, 300, null, a); m.cuadros(1500);
  t.ok(m.st().tomada === a && cerca(a.x, 400, 12) && cerca(a.y, 300, 1), 'tomada a media sacudida se queda en la mano', [a.x, a.y]);
  m.sube(400, 300); m.cuadros(900);
  /* Con un valor distinto de false, entra. */
  m.regla = () => 0;
  m.arrastra(a, 300, 120); m.sube(300, 120); m.cuadros(900);
  t.ok(a.x === 300 && m.en.donde(a) === m.d1, 'solo false rechaza: 0 o undefined dejan entrar');
}

/* ================= 7. Con el dedo ================= */
{
  const m = mesa(), { a, b2 } = m, T = { pointerType: 'touch' };
  m.P('pointerdown', 100, 350, T, a);
  m.P('pointermove', 100, 300, T, a);
  t.ok(m.st().tomada === a && a.y === 300, 'con dedo también pasa de 8 px y la toma');
  m.cuadros();
  t.ok(a.y < 300 && a.y > 260, 'sube de debajo del dedo de a poco, no de un salto', a.y);
  m.cuadros(300);
  t.ok(a.y === 260 && a.x === 100, 'queda 40 px de pantalla arriba del dedo', a.y);
  m.P('pointermove', 300, 215, T, a);
  t.ok(a.y === 175 && m.st().candidato === m.d1, 'el candidato se busca bajo la pieza, no bajo el dedo', [a.y, m.id(m.st().candidato)]);
  /* Otro dedo no cuenta. */
  const T2 = { pointerType: 'touch', pointerId: 2, isPrimary: false };
  m.P('pointerdown', 200, 350, T2, b2); m.P('pointermove', 260, 300, T2, b2); m.P('pointerup', 260, 300, T2, b2);
  t.ok(m.st().tomada === a && m.st().arrastrando && b2.x === 200 && b2.elev === 0 && a.y === 175, 'un segundo dedo no toma otra pieza ni corta el arrastre', [m.id(m.st().tomada), b2.x]);
  m.click(b2.el, 1);
  t.ok(m.st().tomada === a && b2.elev === 0, 'ni el click de ese segundo dedo');
  m.sube(300, 215, T); m.cuadros(900);
  t.ok(a.x === 300 && a.y === 120, 'y se suelta donde está la pieza', [a.x, a.y]);
  /* Un dedo que no es el primero, sin nada en curso. */
  m.P('pointerdown', 200, 350, T2, b2); m.P('pointermove', 260, 300, T2, b2);
  t.ok(m.st().tomada === null && !m.st().puntero, 'un dedo que no es el primero no empieza nada');
}
{
  const m = mesa({ entrada: { dedoArriba: 0 } }), T = { pointerType: 'touch' };
  m.arrastra(m.a, 100, 300, T); m.cuadros(300);
  t.ok(m.a.y === 300, 'dedoArriba 0 lo apaga');
  const m2 = mesa();
  m2.arrastra(m2.a, 100, 300, { pointerType: 'pen' }); m2.cuadros(300);
  t.ok(m2.a.y === 300, 'el lápiz no sube la pieza');
  const m3 = mesa({ anchoCss: 400 });
  m3.arrastra(m3.a, 100, 300, T); m3.cuadros(300);
  t.ok(m3.a.y === 220, 'son px de pantalla: con la escena a la mitad sube 80 unidades', m3.a.y);
  /* Con un ancestro escalado al doble, 40 px de pantalla son 20 unidades, y el umbral sigue en 8 px de pantalla. */
  const m4 = mesa();
  banco.rect(m4.E.lienzo, 10, 20, 1600, 900); m4.E.reajustar(); m4.anc = 2; m4.cuadros(50);
  t.ok(m4.E.escalaAncestro === 2, '(ancestro al doble)', m4.E.escalaAncestro);
  m4.P('pointerdown', 100, 350, T, m4.a); m4.P('pointermove', 104, 350, T, m4.a);
  t.ok(m4.st().tomada === null, 'con ancestro escalado, 8 px de pantalla no toman');
  m4.P('pointermove', 104.6, 350, T, m4.a); m4.P('pointermove', 100, 300, T, m4.a); m4.cuadros(300);
  t.ok(m4.st().tomada === m4.a && cerca(m4.a.y, 280) && cerca(m4.a.x, 100), 'con ancestro escalado: 9 px toman y sube 40 px de pantalla', [m4.a.x, m4.a.y]);
}

/* ================= 8. Perder el puntero ================= */
{
  const perder = (nombre, hacer, motivo) => {
    const m = mesa(), { PP, a } = m;
    m.arrastra(a, 400, 250); m.cuadros(200);
    hacer(m);
    t.ok(m.st().tomada === null && !m.st().arrastrando && !m.st().puntero, nombre + ': se suelta', m.id(m.st().tomada));
    let sacude = false;
    for (let i = 0; i < 60; i++) { m.cuadros(); if (PP.anim.base(a, 'x') !== a.x) sacude = true; }
    t.ok(!sacude && a.x === 100 && a.y === 350 && a.elev === 0, nombre + ': vuelve a casa sin sacudir', [sacude, a.x, a.y]);
    t.ok(m.ev.indexOf('cancelar:a:' + motivo) >= 0 && m.ev.join().indexOf('soltar') < 0, nombre + ': alCancelar(«' + motivo + '»)', m.ev);
    return m;
  };
  perder('pointercancel', m => m.P('pointercancel', 400, 250), 'puntero');
  perder('perder la captura', m => m.P('lostpointercapture', 400, 250, null, m.E.el), 'puntero');
  let m = perder('la ventana pierde el foco', mm => mm.w.dispatchEvent(new mm.w.Event('blur')), 'puntero');
  /* El botón seguía abajo: lo que le faltaba por llegar (pointerup y click) no toma nada. */
  m.P('pointermove', 100, 350, null, m.a); m.P('pointerup', 100, 350, null, m.a); m.click(m.a.el, 1); m.cuadros(100);
  t.ok(m.st().tomada === null && m.a.elev === 0, 'tras perder el foco, el pointerup y el click que quedaban no toman la pieza', m.ev);
  m.reloj.t += 2000;
  m.toque(m.a);
  t.ok(m.st().tomada === m.a, 'y el siguiente toque sí cuenta');
  m = perder('la página se oculta', mm => { Object.defineProperty(mm.doc, 'hidden', { configurable: true, get: () => true }); mm.doc.dispatchEvent(new mm.w.Event('visibilitychange')); }, 'puntero');
  /* Lo que no debe cortar. */
  m = mesa();
  m.arrastra(m.a, 400, 250);
  m.P('lostpointercapture', 400, 250, null, m.a);
  t.ok(m.st().tomada === m.a, 'perder la captura de otro elemento (un botón) no corta');
  m.P('pointercancel', 400, 250, { pointerId: 9 });
  t.ok(m.st().tomada === m.a, 'el pointercancel de otro puntero tampoco');
  Object.defineProperty(m.doc, 'hidden', { configurable: true, get: () => false }); m.doc.dispatchEvent(new m.w.Event('visibilitychange'));
  t.ok(m.st().tomada === m.a, 'ni un visibilitychange con la página a la vista');
  m.sube(400, 250);
  /* pointercancel sin arrastre: solo olvida el puntero. */
  m = mesa();
  m.P('pointerdown', 100, 350, null, m.a); m.P('pointercancel', 100, 350);
  t.ok(!m.st().puntero && m.ev.length === 0, 'pointercancel antes de arrastrar: olvida el puntero y no avisa nada');
  /* Una pieza tomada con un toque NO se devuelve por perder el foco (no hay arrastre que perder). */
  m.toque(m.a); m.w.dispatchEvent(new m.w.Event('blur'));
  t.ok(m.st().tomada === m.a, 'una pieza tomada con un toque sigue tomada si la ventana pierde el foco');
  /* El mismo puntero vuelve a bajar sin haber subido: el anterior se da por perdido. */
  m = mesa();
  m.arrastra(m.a, 400, 250);
  m.P('pointerdown', 200, 350, null, m.b2);
  t.ok(m.st().tomada === null && m.st().puntero && m.ev.indexOf('cancelar:a:puntero') >= 0, 'si el mismo puntero baja otra vez, el arrastre anterior se da por perdido');
}

/* ================= 9. Tocar y tocar ================= */
{
  const m = mesa(), { a, b2, d1, d2, ev } = m;
  m.toque(a);
  t.ok(m.st().tomada === a && m.st().modo === 'toque' && ev.join() === 'tomar:a:toque', 'un toque deja la pieza tomada', ev);
  const c = m.click(a.el, 1);
  t.ok(m.st().tomada === a && ev.length === 1 && !c.defaultPrevented, 'el click que sigue al toque no dispara otra vez');
  m.cuadros(300);
  t.ok(a.elev === 1 && a.x === 100, 'y levantada, en su sitio');
  /* El ratón que pasa sobre un destino lo deja de candidato. */
  m.P('pointermove', 300, 120, { buttons: 0 }, d1);
  t.ok(m.st().candidato === d1, 'con una pieza tomada, el ratón sobre un destino lo deja de candidato');
  m.P('pointermove', 400, 300, { buttons: 0 });
  t.ok(m.st().candidato === null, 'y al salir deja de serlo');
  m.P('pointermove', 300, 120, { buttons: 0 }, d1); banco.puntero(m.w, m.E.el, 'pointerleave', 0, 0);
  t.ok(m.st().candidato === null, 'también si el ratón sale de la escena');
  m.reloj.t += 1000;
  m.toque(d1); m.click(d1.el, 1);
  t.ok(ev.filter(e => e === 'soltar:a>d1:toque').length === 1 && m.st().tomada === null, 'tocar un destino la suelta allí, una sola vez', ev);
  m.cuadros(900);
  t.ok(a.x === 300 && a.y === 120 && a.elev === 0 && ev[ev.length - 1] === 'posar:a>d1', 'y vuela hasta él', [a.x, a.y]);
  /* Cambiar de pieza. */
  m.reloj.t += 1000; ev.length = 0;
  m.toque(a); m.reloj.t += 1000; m.toque(b2);
  t.igual(ev, ['tomar:a:toque', 'cancelar:a:cambio', 'tomar:b:toque'], 'tocar otra pieza cambia la tomada');
  m.cuadros(900);
  t.ok(a.x === 100 && a.elev === 0 && b2.elev === 1, 'la primera vuelve a su casa', [a.x, a.elev]);
  /* Tocar fuera, otra vez, Escape, fuera de la escena. */
  const devuelve = (nombre, hacer, motivo) => {
    m.reloj.t += 1000; ev.length = 0;
    if (m.st().tomada !== b2) { m.toque(b2); m.reloj.t += 1000; }
    m.cuadros(300);
    hacer();
    t.ok(m.st().tomada === null && ev[ev.length - 1] === 'cancelar:b:' + motivo, nombre + ' devuelve la pieza', ev);
    m.cuadros(900);
    t.ok(b2.x === 200 && b2.y === 350 && b2.elev === 0, nombre + ': queda en casa', [b2.x, b2.elev]);
  };
  devuelve('tocar fuera de todo', () => m.toque(null, 700, 400), 'fuera');
  devuelve('tocarla otra vez', () => m.toque(b2), 'otra-vez');
  devuelve('Escape', () => m.tecla(m.doc.body, 'Escape'), 'escape');
  devuelve('tocar fuera de la escena', () => banco.puntero(m.w, m.doc.body, 'pointerdown', 5, 5), 'fuera');
  /* Un destino que no la acepta es «fuera». */
  m.en.destino(d2, { acepta: () => false });
  devuelve('tocar un destino que no acepta (motivo sin-destino, no fuera)', () => m.toque(d2), 'sin-destino');
  /* Un toque cuenta aunque el dedo se mueva un poco; no cuenta si sube en otro lado. */
  m.reloj.t += 1000; ev.length = 0;
  m.P('pointerdown', 200, 350, null, b2); m.P('pointermove', 204, 353, null, b2); m.P('pointerup', 204, 353, null, b2);
  t.ok(m.st().tomada === b2, 'un toque que se mueve 5 px sigue siendo un toque');
  m.reloj.t += 1000;
  m.P('pointerdown', 700, 400); m.P('pointermove', 300, 120); m.P('pointerup', 300, 120);
  t.ok(m.st().tomada === b2, 'bajar en vacío y subir sobre otra cosa no es un toque');
  m.en.soltarTodo(); m.cuadros(900);
}
{
  /* Un click que llega solo (lector de pantalla, navegador sin Pointer Events) sí cuenta. */
  const m = mesa(), { a, d1 } = m;
  m.click(a.el, 0);
  t.ok(m.st().tomada === a && m.st().modo === 'teclado', 'un click sin puntero ni tecla (detail 0) toma la pieza');
  m.click(d1.el, 0); m.cuadros(900);
  t.ok(a.x === 300 && m.ev.indexOf('soltar:a>d1:teclado') >= 0, 'y otro la suelta en el destino');
  m.click(m.b2.el, 1);
  t.ok(m.st().tomada === m.b2 && m.st().modo === 'toque', 'un click de puntero que llega solo (detail 1) también');
  const c = m.cl(700, 400), e = new m.w.MouseEvent('click', { bubbles: true, detail: 1, clientX: c[0], clientY: c[1] });
  m.E.lienzo.dispatchEvent(e);
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:b:fuera', 'y uno en el lienzo vacío la devuelve');
}

/* ================= 10. Teclado ================= */
{
  const m = mesa(), { a, b2, d1, d2, ev, doc } = m;
  a.el.focus();
  let e = m.tecla(a.el, 'ArrowRight');
  t.ok(!e.defaultPrevented && doc.activeElement === a.el, 'sin pieza tomada las flechas no hacen nada');
  e = m.tecla(a.el, 'Enter');
  t.ok(m.st().tomada === a && m.st().modo === 'teclado' && e.defaultPrevented && ev.join() === 'tomar:a:teclado', 'Enter sobre una pieza la toma', ev);
  m.tecla(a.el, 'Enter', { repeat: true });
  t.ok(m.st().tomada === a, 'la repetición de la tecla no cuenta');
  m.cuadros(300);
  e = m.tecla(a.el, 'ArrowRight');
  t.ok(doc.activeElement === d1.el && e.defaultPrevented, 'flecha: el foco pasa al destino más a mano', doc.activeElement && doc.activeElement.getAttribute('data-nodo'));
  t.ok(m.st().candidato === d1 && ev[ev.length - 1] === 'entrar:d1<a', 'y queda de candidato (resaltado)');
  m.tecla(d1.el, 'ArrowRight');
  t.ok(doc.activeElement === d2.el && m.st().candidato === d2, 'derecha: al siguiente');
  m.tecla(d2.el, 'ArrowRight');
  t.ok(doc.activeElement === d1.el, 'derecha desde el último: da la vuelta');
  m.tecla(d1.el, 'ArrowLeft');
  t.ok(doc.activeElement === d2.el, 'izquierda desde el primero: da la vuelta');
  m.tecla(d2.el, 'ArrowUp');
  t.ok(doc.activeElement === d1.el, 'arriba en una sola fila: al anterior en orden de lectura');
  m.tecla(d1.el, 'ArrowDown');
  t.ok(doc.activeElement === d2.el, 'abajo en una sola fila: al siguiente');
  e = m.tecla(d2.el, 'ArrowRight', { ctrlKey: true });
  t.ok(doc.activeElement === d2.el && !e.defaultPrevented, 'con Ctrl la flecha es del navegador');
  e = m.tecla(d2.el, 'Enter');
  t.ok(ev.indexOf('soltar:a>d2:teclado') >= 0 && m.st().tomada === null && e.defaultPrevented, 'Enter sobre el destino enfocado la suelta', ev);
  t.ok(doc.activeElement === b2.el, 'el foco pasa a la siguiente pieza libre', doc.activeElement && doc.activeElement.getAttribute('data-nodo'));
  m.cuadros(900);
  t.ok(a.x === 500 && a.y === 120, 'y la pieza llegó');
  /* Espacio, y rechazo: el foco vuelve a la pieza. */
  m.regla = () => false;
  e = m.tecla(b2.el, ' ');
  t.ok(m.st().tomada === b2 && e.defaultPrevented, 'espacio también toma');
  const arriba = new m.w.KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
  b2.el.dispatchEvent(arriba);
  t.ok(arriba.defaultPrevented, 'y al soltar el espacio no deja pasar el click del botón');
  m.click(b2.el, 0);
  t.ok(m.st().tomada === b2, 'ni ese click, si llega, la vuelve a soltar');
  m.tecla(b2.el, 'ArrowUp');
  t.ok(doc.activeElement === d1.el, 'arriba desde la pieza: al destino de arriba');
  m.tecla(d1.el, ' ');
  t.ok(m.st().tomada === null && doc.activeElement === b2.el && ev.indexOf('soltar:b>d1:teclado') >= 0, 'rechazada: el foco vuelve a la pieza', doc.activeElement && doc.activeElement.getAttribute('data-nodo'));
  m.cuadros(1500);
  t.ok(b2.x === 200 && b2.elev === 0, 'que queda en su casa');
  /* Escape con el foco en un destino. */
  m.regla = null; m.reloj.t += 1000;
  m.tecla(b2.el, 'Enter'); m.tecla(b2.el, 'ArrowUp');
  e = m.tecla(doc.activeElement, 'Escape');
  t.ok(m.st().tomada === null && doc.activeElement === b2.el && e.defaultPrevented && ev[ev.length - 1] === 'cancelar:b:escape', 'Escape cancela y el foco vuelve a la pieza', ev.slice(-2));
  e = m.tecla(b2.el, 'Escape');
  t.ok(!e.defaultPrevented, 'Escape sin nada tomado no se toca');
  /* Enter sobre la pieza tomada la deja. */
  m.reloj.t += 1000;
  m.tecla(b2.el, 'Enter'); m.reloj.t += 1000; m.tecla(b2.el, 'Enter');
  t.ok(m.st().tomada === null && ev[ev.length - 1] === 'cancelar:b:otra-vez', 'Enter otra vez sobre la pieza tomada la deja');
  /* Última pieza: el foco se queda en el destino. */
  m.reloj.t += 1000;
  m.tecla(b2.el, 'Enter'); m.tecla(b2.el, 'ArrowUp'); m.tecla(doc.activeElement, 'Enter');
  t.ok(m.en.donde(b2) === d1 && doc.activeElement === d1.el, 'sin más piezas libres, el foco queda en el destino', doc.activeElement && doc.activeElement.getAttribute('data-nodo'));
  m.cuadros(900);
}
{
  /* Las flechas saltan los destinos que no aceptan; el foco que sale de la escena devuelve la pieza. */
  const m = mesa({ html: '<main id="banco"></main><button id="fuera">x</button>', d2: { acepta: () => false } }), { a, d1, d2, doc } = m;
  a.el.focus(); m.tecla(a.el, 'Enter'); m.tecla(a.el, 'ArrowRight'); m.tecla(doc.activeElement, 'ArrowRight'); m.tecla(doc.activeElement, 'ArrowLeft');
  t.ok(doc.activeElement === d1.el, 'las flechas no pasan por un destino que no acepta');
  d2.el.focus();
  t.ok(m.st().candidato === null, 'enfocar (con Tab) un destino que no acepta no lo deja de candidato');
  m.tecla(d2.el, 'Enter');
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:a:sin-destino' && doc.activeElement === a.el, 'Enter sobre un destino que no acepta devuelve la pieza y el foco', m.ev);
  m.reloj.t += 1000;
  m.tecla(a.el, 'Enter');
  doc.getElementById('fuera').focus();
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:a:fuera', 'si el foco sale de la escena, la pieza tomada con teclado vuelve', m.ev.slice(-2));
  /* Teclas sobre algo que no es de la entrada. */
  const e = m.tecla(doc.getElementById('fuera'), 'Enter');
  t.ok(!e.defaultPrevented && m.st().tomada === null, 'Enter fuera de la escena no es asunto de la entrada');
  /* Cuadrícula de 2 × 2: las flechas van por posición. */
  const g = mundo(), pd = g.pieza(60, 60), q = {};
  [['n1', 300, 100], ['n2', 500, 100], ['n3', 300, 250], ['n4', 500, 250]].forEach(c => { q[c[0]] = g.E.nodo({ id: c[0], pieza: pd, x: c[1], y: c[2], nombre: c[0] }); g.en.destino(q[c[0]], {}); });
  const pza = g.E.nodo({ id: 'p', pieza: g.pieza(40, 40), x: 100, y: 400, nombre: 'p' });
  g.en.tomable(pza, {}); g.cuadros(100);
  const ir = k => { g.tecla(g.doc.activeElement, k); return g.doc.activeElement.getAttribute('data-nodo'); };
  pza.el.focus(); g.tecla(pza.el, 'Enter');
  t.igual([ir('ArrowUp'), ir('ArrowRight'), ir('ArrowUp'), ir('ArrowLeft'), ir('ArrowDown'), ir('ArrowDown'), ir('ArrowRight'), ir('ArrowRight')], ['n3', 'n4', 'n2', 'n1', 'n3', 'n1', 'n2', 'n1'], 'en una cuadrícula las flechas van por posición, con vuelta');
}

/* ================= 11. tocable ================= */
{
  const m = mesa(), { a, ev } = m;
  const bt = m.E.nodo({ id: 'bt', pieza: m.pieza(50, 50), x: 700, y: 60, nombre: 'Again' });
  m.en.tocable(bt, (n, como) => ev.push('tocar:' + n.id + ':' + como));
  m.cuadros(50);
  t.ok(bt.arrastra === false && bt.el.style.touchAction === 'manipulation', 'un tocable no se arrastra');
  m.toque(bt); m.click(bt.el, 1);
  t.igual(ev, ['tocar:bt:toque'], 'un toque lo dispara una vez');
  m.P('pointerdown', 700, 60, null, bt); m.P('pointermove', 600, 200, null, bt); m.P('pointerup', 600, 200, null, bt);
  t.ok(ev.length === 1 && bt.x === 700, 'arrastrarlo no lo mueve ni lo dispara');
  m.reloj.t += 1000;
  bt.el.focus(); m.tecla(bt.el, 'Enter'); m.tecla(bt.el, ' ');
  t.igual(ev.slice(1), ['tocar:bt:teclado', 'tocar:bt:teclado'], 'Enter y espacio también');
  m.reloj.t += 1000; ev.length = 0;
  m.toque(a); m.reloj.t += 1000; m.toque(bt);
  t.ok(m.st().tomada === a && ev.join() === 'tomar:a:toque,tocar:bt:toque', 'un tocable no suelta la pieza tomada', ev);
  m.en.quitar(bt, 'tocable'); m.reloj.t += 1000; m.toque(bt);
  t.ok(ev[ev.length - 1] === 'cancelar:a:fuera', 'quitado, deja de ser tocable (y tocarlo es tocar fuera)', ev);
  /* Un aviso del juego que falla no deja la entrada a medias. */
  const errores = [], ce = m.w.console.error; m.w.console.error = x => errores.push(x);
  m.en.tocable(bt, () => { throw new Error('falla del juego'); });
  m.reloj.t += 1000; m.toque(bt); m.reloj.t += 1000; m.toque(a);
  m.w.console.error = ce;
  t.ok(errores.length === 1 && m.st().tomada === a, 'un aviso que lanza error se anota y la entrada sigue', errores.length);
}

/* ================= 12. bloquear y soltarTodo ================= */
{
  const m = mesa(), { a, ev } = m;
  m.arrastra(a, 300, 120); m.cuadros(100);
  t.ok(m.en.bloquear(true) === m.en && m.st().bloqueada && m.st().tomada === null && m.st().candidato === null && !m.st().puntero, 'bloquear a mitad de arrastre suelta la pieza');
  t.igual(ev.slice(-2), ['salir:d1<a', 'cancelar:a:bloqueo'], 'con alSalir y alCancelar(«bloqueo»)');
  m.P('pointermove', 500, 120, null, a); m.sube(500, 120); m.click(a.el, 1); m.cuadros(900);
  t.ok(a.x === 100 && a.y === 350 && a.elev === 0, 'vuelve a casa y lo que le quedaba al puntero no cuenta', [a.x, a.y]);
  const n0 = ev.length;
  m.reloj.t += 1000;
  m.toque(a); m.arrastra(a, 300, 120); m.sube(300, 120); a.el.focus(); const e = m.tecla(a.el, 'Enter'); m.click(a.el, 0);
  t.ok(ev.length === n0 && m.st().tomada === null && !e.defaultPrevented && a.x === 100, 'bloqueada no atiende toques, arrastres, teclas ni clicks');
  m.en.bloquear(true);
  t.ok(m.st().bloqueada, 'bloquear dos veces no cambia nada');
  m.en.bloquear(false);
  m.reloj.t += 1000; m.toque(a);
  t.ok(!m.st().bloqueada && m.st().tomada === a, 'bloquear(false) vuelve a atender');
  t.ok(m.en.soltarTodo() === m.en && m.st().tomada === null && ev[ev.length - 1] === 'cancelar:a:soltarTodo', 'soltarTodo devuelve la pieza tomada con un toque');
  m.cuadros(900);
  m.arrastra(a, 400, 250); m.en.soltarTodo();
  t.ok(m.st().tomada === null && !m.st().puntero && !m.st().arrastrando, 'y a mitad de arrastre');
  m.sube(400, 250); m.click(a.el, 1); m.cuadros(900);
  t.ok(m.st().tomada === null && a.x === 100 && a.elev === 0, 'el pointerup y el click que quedaban no la vuelven a tomar', [m.id(m.st().tomada), a.x]);
  m.en.soltarTodo(); m.en.soltarTodo();
  t.ok(m.b.errores.length === 0, 'soltarTodo sin nada tomado no hace nada', m.b.errores);
  /* bloquear() sin argumento bloquea. */
  m.en.bloquear();
  t.ok(m.st().bloqueada, 'bloquear() sin argumento bloquea');
}

/* ================= 13. Quitar nodos y destruir a mitad de camino ================= */
{
  let m = mesa();
  m.toque(m.a); m.cuadros(100);
  m.a.quitar(); m.cuadros();
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:a:quitada' && m.st().tomables === 1, 'quitar el nodo tomado lo suelta en el cuadro siguiente', m.ev);
  m.reloj.t += 1000; m.toque(m.b2);
  t.ok(m.st().tomada === m.b2 && m.b.errores.length === 0, 'y la entrada sigue sirviendo', m.b.errores);
  m = mesa();
  m.arrastra(m.a, 300, 120);
  m.a.quitar(); m.cuadros();
  t.ok(m.st().tomada === null && m.st().candidato === null && !m.st().puntero && m.ev.slice(-2).join() === 'salir:d1<a,cancelar:a:quitada', 'quitarlo a mitad de arrastre: suelta, cierra el candidato y olvida el puntero', m.ev);
  m.P('pointermove', 400, 200); m.sube(400, 200); m.cuadros(400);
  t.ok(m.b.errores.length === 0 && m.d1.escala === 1 && m.d1.elev === 0, 'sin errores con lo que llega después, y el destino sin resalte', [m.b.errores, m.d1.escala]);
  m = mesa();
  m.arrastra(m.a, 300, 120);
  m.d1.quitar(); m.cuadros();
  t.ok(m.st().candidato === null && m.st().tomada === m.a && m.st().destinos === 1, 'quitar el destino candidato lo deja sin candidato');
  m.sube(300, 120); m.cuadros(900);
  t.ok(m.a.x === 100 && m.ev.join().indexOf('soltar') < 0, 'y soltar ahí ya no entra en él');
  /* en.quitar del nodo tomado. */
  m = mesa();
  m.toque(m.a); m.en.quitar(m.a);
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:a:quitada' && m.a.arrastra === false, 'en.quitar sobre la pieza tomada la devuelve');
  m.cuadros(900); m.reloj.t += 1000; m.toque(m.a);
  t.ok(m.st().tomada === null, 'y ya no se puede tomar');
  m.en.quitar(m.d1, 'destino'); m.arrastra(m.b2, 300, 120);
  t.ok(m.st().candidato === null && m.st().destinos === 1, 'en.quitar(n, «destino») deja de ser destino');
  m.sube(300, 120);
  /* Destruir la escena a mitad de arrastre. */
  m = mesa();
  const subs = m.PP.reloj.suscritos();
  m.arrastra(m.a, 300, 120);
  m.E.destruir();
  m.P('pointermove', 400, 200, null, m.E.el); m.P('pointerup', 400, 200, null, m.E.el); m.tecla(m.doc.body, 'Escape'); m.w.dispatchEvent(new m.w.Event('blur')); m.cuadros(100);
  t.ok(m.b.errores.length === 0 && m.st().viva === false && m.st().tomada === null, 'destruir la escena a mitad de arrastre: sin errores y la entrada se da por terminada', m.b.errores);
  t.ok(m.en.tomable(m.b2, {}) === null && m.en.soltarTodo() === m.en && m.en.bloquear(true) === m.en && m.st().bloqueada === false, 'terminada, sus funciones no hacen nada');
  t.ok(m.PP.reloj.suscritos() < subs, 'y suelta su suscripción al reloj', [subs, m.PP.reloj.suscritos()]);
  /* Destruir la escena sin que llegue ningún evento: se entera en el cuadro siguiente. */
  m = mesa();
  m.E.destruir(); m.cuadros();
  t.ok(m.st().viva === false, 'si la escena se destruye, la entrada se cierra sola en el cuadro siguiente');
}

/* ================= 14. destruir ================= */
{
  const m = mesa(), { E, en, a } = m;
  m.toque(a); m.cuadros(100);
  en.destruir();
  t.ok(m.st().viva === false && m.ev[m.ev.length - 1] === 'cancelar:a:destruir', 'destruir devuelve lo tomado');
  m.cuadros(900);
  t.ok(a.x === 100 && a.elev === 0, 'que vuelve a su casa');
  t.ok(E.el.style.userSelect === '' && E._entrada === null, 'deja la escena como estaba');
  const n0 = m.ev.length;
  m.reloj.t += 1000; m.toque(a); m.arrastra(a, 300, 120); m.sube(300, 120); m.tecla(m.doc.body, 'Escape');
  const menu = new m.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }); E.lienzo.dispatchEvent(menu);
  t.ok(m.ev.length === n0 && a.x === 100 && !menu.defaultPrevented, 'destruida no oye nada');
  en.destruir();
  const en2 = m.PP.entrada(E, { ahora: () => m.reloj.t });
  t.ok(en2 && en2 !== en && en2.estado().viva && en2.estado().tomables === 0, 'y se puede crear otra sobre la misma escena');
  en2.tomable(a, m.opT); m.reloj.t += 1000; m.toque(a);
  t.ok(en2.estado().tomada === a, 'que funciona');
}
{
  /* destruir quita cada oyente que puso (en la escena, el documento y la ventana): no deja nada colgado. */
  const puestos = [], quitados = [];
  const m = mesa({ antesDeEntrada: mm => {
    [['escena', mm.E.el], ['documento', mm.doc], ['ventana', mm.w]].forEach(par => {
      const o = par[1], pon = o.addEventListener, quita = o.removeEventListener;
      o.addEventListener = function (tipo) { puestos.push(par[0] + ':' + tipo); return pon.apply(o, arguments); };
      o.removeEventListener = function (tipo) { quitados.push(par[0] + ':' + tipo); return quita.apply(o, arguments); };
    });
  } });
  const antes = puestos.slice().sort();
  t.ok(antes.length >= 15 && antes.indexOf('escena:pointerdown') >= 0 && antes.indexOf('documento:keydown') >= 0 && antes.indexOf('ventana:blur') >= 0, '(la entrada pone sus oyentes en la escena, el documento y la ventana)', antes);
  const subs = m.PP.reloj.suscritos();
  m.en.destruir();
  t.igual(quitados.slice().sort(), antes, 'destruir quita todos los oyentes que puso');
  t.ok(m.PP.reloj.suscritos() === subs - 1, 'y su suscripción al reloj', [subs, m.PP.reloj.suscritos()]);
  m.en.destruir();
  t.ok(quitados.length === antes.length && m.b.errores.length === 0, 'destruir dos veces no hace nada más', m.b.errores);
}

/* ================= 15. Dos escenas, cada una con su entrada ================= */
{
  const b = banco.cargar(BASE.concat([ENTRADA]), { dpr: 2, html: '<main id="uno"></main><main id="dos"></main>' }), { PP, w, doc } = b;
  const hacer = (id, x0) => {
    const cont = doc.getElementById(id);
    banco.rect(cont, x0, 20, 800, 450);
    const E = PP.escena(cont, { nombre: id }), en = PP.entrada(E, {}), ev = [];
    const pz = PP.pieza({ forma: PP.formas.rect(60, 80), recto: true, color: '#E07A3F', altura: 2 });
    const a = E.nodo({ id: id + '-a', pieza: pz, x: 100, y: 350, nombre: id + ' card' }), d = E.nodo({ id: id + '-d', pieza: pz, x: 300, y: 120, nombre: id + ' slot' });
    en.tomable(a, { alCancelar: (n, mo) => ev.push(mo), alSoltar: () => { ev.push('soltar'); } }); en.destino(d, {});
    const P = (tipo, x, y, n) => banco.puntero(w, n ? n.el : E.lienzo, tipo, x0 + x, 20 + y);
    return { E, en, a, d, ev, P };
  };
  const u = hacer('uno', 10), v = hacer('dos', 1000);
  PP.reloj.avanzar(100);
  t.ok(u.en !== v.en && b.errores.length === 0, 'dos escenas, dos entradas', b.errores);
  u.P('pointerdown', 100, 350, u.a); u.P('pointermove', 300, 120, u.a);
  t.ok(u.en.estado().tomada === u.a && v.en.estado().tomada === null && !v.en.estado().puntero && v.a.x === 100, 'arrastrar en una no toca la otra');
  u.P('pointerup', 300, 120, u.a); PP.reloj.avanzar(900);
  t.ok(u.a.x === 300 && v.a.x === 100 && u.ev.join() === 'soltar' && v.ev.length === 0, 'ni al soltar');
  v.P('pointerdown', 100, 350, v.a); v.P('pointerup', 100, 350, v.a);
  t.ok(v.en.estado().tomada === v.a && u.en.estado().tomada === null, 'un toque en la segunda');
  u.P('pointerdown', 300, 120, u.a); u.P('pointerup', 300, 120, u.a);
  t.ok(u.en.estado().tomada === u.a && v.en.estado().tomada === null && v.ev.join() === 'fuera', 'tocar en la otra escena es tocar fuera de esta');
  banco.tecla(w, doc.body, 'Escape');
  t.ok(u.en.estado().tomada === null && u.ev[u.ev.length - 1] === 'escape', 'Escape devuelve la que esté tomada');
  u.en.destruir();
  v.P('pointerdown', 100, 350, v.a); v.P('pointerup', 100, 350, v.a);
  t.ok(v.en.estado().tomada === v.a && v.en.estado().viva, 'destruir una entrada no afecta a la otra');
}

/* ================= 16. Pieza sin nombre (sin botón) y piezas apiladas ================= */
{
  const m = mesa(), { E, en, d1 } = m;
  const s = E.nodo({ id: 's', pieza: m.pieza(60, 80), x: 600, y: 350 });
  en.tomable(s, m.opT); m.cuadros(50);
  t.ok(s.el === null, '(una pieza sin nombre no tiene botón)');
  m.P('pointerdown', 600, 350); m.P('pointermove', 300, 120); m.P('pointerup', 300, 120); m.cuadros(900);
  t.ok(s.x === 300 && s.y === 120 && en.donde(s) === d1, 'sin botón se arrastra igual con ratón (el toque cae en el lienzo)', [s.x, s.y]);
  const T = { pointerType: 'touch' };
  m.P('pointerdown', 300, 120, T); m.P('pointermove', 600, 300, T); m.cuadros(300);
  t.ok(m.st().tomada === s && s.x === 600 && s.y === 260, 'y con dedo, con su subida', [s.x, s.y]);
  m.P('pointerup', 600, 300, T); m.cuadros(900);
  m.reloj.t += 1000;
  m.P('pointerdown', s.x, s.y); m.P('pointerup', s.x, s.y);
  t.ok(m.st().tomada === s && m.st().modo === 'toque', 'y con tocar y tocar');
  m.reloj.t += 1000; m.toque(m.d2); m.cuadros(900);
  t.ok(s.x === 500 && s.y === 120, 'hasta el destino');
  /* Apiladas: la de arriba. */
  const p1 = E.nodo({ id: 'p1', pieza: m.pieza(60, 80), x: 650, y: 200, nombre: 'Under' }), p2 = E.nodo({ id: 'p2', pieza: m.pieza(60, 80), x: 660, y: 205, nombre: 'Over' });
  en.tomable(p1, m.opT); en.tomable(p2, m.opT); m.cuadros(50);
  m.reloj.t += 1000;
  m.P('pointerdown', 655, 200, null, p1); m.P('pointerup', 655, 200, null, p1);       /* aunque el evento llegue al botón de la de abajo */
  t.ok(m.st().tomada === p2, 'con piezas apiladas se toma la de arriba', m.id(m.st().tomada));
  m.en.soltarTodo(); m.cuadros(900); m.reloj.t += 1000;
  m.P('pointerdown', 625, 200, null, p1); m.P('pointermove', 625, 150, null, p1);
  t.ok(m.st().tomada === p1, 'y la de abajo por donde asoma');
  m.sube(625, 150); m.cuadros(900);
  p1.alFrente(); m.reloj.t += 1000;
  m.P('pointerdown', 655, 200, null, p2); m.P('pointerup', 655, 200, null, p2);
  t.ok(m.st().tomada === p1, 'si la de abajo pasa al frente, ahora es ella');
}

/* ================= 17. Sin sombras vivas: la pieza tomada crece ================= */
{
  const m = mesa(), { PP, a } = m;
  PP.ajustes.sombrasVivas = false;
  m.toque(a); m.cuadros(400);
  t.ok(cerca(a.escala, 1.08, 0.0001), 'sin sombras vivas la pieza tomada crece 8 %', a.escala);
  m.reloj.t += 1000; m.toque(a); m.cuadros(40);
  m.reloj.t += 1000; m.toque(a); m.cuadros(400);
  t.ok(cerca(a.escala, 1.08, 0.0001), 'volver a tomarla enseguida no la deja más grande', a.escala);
  m.tecla(m.doc.body, 'Escape'); m.cuadros(900);
  t.ok(a.escala === 1, 'y al soltarla vuelve a su tamaño exacto', a.escala);
  PP.ajustes.sombrasVivas = true;
  m.reloj.t += 1000; m.toque(a); m.cuadros(400);
  t.ok(a.escala === 1 && a.elev === 1, 'con sombras vivas no crece: basta la levantada', a.escala);
  m.en.soltarTodo();
  const m2 = mesa({ entrada: { crecer: 0 } });
  m2.PP.ajustes.sombrasVivas = false; m2.toque(m2.a); m2.cuadros(400);
  t.ok(m2.a.escala === 1, 'crecer: 0 lo apaga');
}

/* ================= 18. Movimiento reducido ================= */
{
  const m = mesa(), { PP, a, d1, ev } = m, T = { pointerType: 'touch' };
  PP.ajustes.movimiento = false;
  m.P('pointerdown', 100, 350, T, a); m.P('pointermove', 100, 300, T, a); m.cuadros();
  t.ok(a.elev === 1 && a.y === 260, 'con menos movimiento la pieza se levanta y sube sobre el dedo en un cuadro', [a.elev, a.y]);
  m.P('pointermove', 300, 160, T, a); m.cuadros();
  t.ok(cerca(d1.elev, 0.15) && cerca(d1.escala, 1.06), 'el resalte del destino salta a su sitio', [d1.elev, d1.escala]);
  m.P('pointerup', 300, 160, T, a); m.cuadros(); m.cuadros();
  t.ok(a.x === 300 && a.y === 120 && a.elev === 0 && d1.escala === 1, 'y al soltar queda posada sin vuelo', [a.x, a.y, a.elev]);
  t.igual(ev, ['tomar:a:arrastre', 'entrar:d1<a', 'salir:d1<a', 'soltar:a>d1:arrastre', 'posar:a>d1'], 'los avisos llegan igual y en el mismo orden');
  m.regla = () => false; ev.length = 0; m.reloj.t += 1000;
  m.toque(m.b2); m.reloj.t += 1000; m.toque(m.d2); m.cuadros(); m.cuadros(); m.cuadros();
  t.ok(m.b2.x === 200 && m.b2.elev === 0 && ev.join() === 'tomar:b:toque,soltar:b>d2:toque,volver:b', 'el rechazo también, sin sacudida', ev);
}

/* ================= 19. Sin anim.js: degrada sin error ================= */
{
  const m = mesa({ modulos: ['papel.js', 'piezas.js', 'reloj.js', 'escena.js'] }), { a, ev } = m;
  t.ok(m.b.errores.length === 0 && !m.PP.anim && m.en, 'carga sin anim.js', m.b.errores);
  m.arrastra(a, 300, 150, { pointerType: 'touch' });
  t.ok(m.st().tomada === a && a.elev === 1 && a.y === 110, 'sin anim.js la pieza se levanta y sube de una vez', [a.elev, a.y]);
  t.ok(m.d1.elev === 0.15, 'y el resalte se pone directo', m.d1.elev);
  m.sube(300, 150, { pointerType: 'touch' });
  t.ok(a.x === 300 && a.y === 120 && a.elev === 0 && ev[ev.length - 1] === 'posar:a>d1' && m.d1.elev === 0, 'al soltar queda posada y avisa', ev);
  m.regla = () => false;
  m.reloj.t += 1000; m.toque(m.b2); m.reloj.t += 1000; m.toque(m.d2);
  t.ok(m.b2.x === 200 && m.b2.elev === 0 && ev[ev.length - 1] === 'volver:b' && m.b.errores.length === 0, 'el rechazo la devuelve', ev);
}

/* ================= 20. Cámara, zoom y capas ================= */
{
  const m = mesa(), { E, a, d1 } = m;
  E.camara.zoom = 1.25; E.camara.x = -10; E.camara.y = 5; m.cuadros(50);         /* se ve de x 70 a 710 y de y 50 a 410 */
  const pant = (x, y) => { const p = E.aPantalla(x, y); return [p.x - 10, p.y - 20]; };          /* a «lógico de ventana» para m.P con k = 1 */
  let p0 = pant(a.x, a.y), p1 = pant(380, 120);
  m.P('pointerdown', p0[0], p0[1], null, a); m.P('pointermove', p0[0] + 30, p0[1] - 20, null, a);
  t.ok(cerca(a.x, 124) && cerca(a.y, 334), 'con zoom 1,25 la pieza sigue al puntero (30 px son 24 unidades)', [a.x, a.y]);
  m.P('pointermove', p1[0], p1[1], null, a);
  t.ok(cerca(a.x, 380) && m.st().candidato === d1, 'el imán sigue en px de pantalla con zoom (40 unidades son 50 px)', [a.x, m.id(m.st().candidato)]);
  p1 = pant(390, 120);
  m.P('pointermove', p1[0], p1[1], null, a);
  t.ok(m.st().candidato === null, 'y a 62 px ya no');
  p1 = pant(304, 126);
  m.P('pointermove', p1[0], p1[1], null, a); m.sube(p1[0], p1[1]); m.cuadros(900);
  t.ok(cerca(a.x, 300) && cerca(a.y, 120), 'y queda centrada en el destino', [a.x, a.y]);
  /* Pieza y destino en capas con distinta profundidad. */
  E.capa('lejos', { profundidad: 0.5 });
  const dl = E.nodo({ id: 'dl', pieza: m.pieza(80, 100), x: 560, y: 260, capa: 'lejos', nombre: 'Far slot' });
  m.en.destino(dl, {}); m.cuadros(50);
  const c = E.aPantalla(dl.x, dl.y, 'lejos'); p0 = pant(m.b2.x, m.b2.y);
  m.reloj.t += 1000;
  m.P('pointerdown', p0[0], p0[1], null, m.b2); m.P('pointermove', c.x - 10 + 5, c.y - 20 + 5, null, m.b2);
  t.ok(m.st().candidato === dl, 'un destino en otra capa también es candidato', m.id(m.st().candidato));
  m.sube(c.x - 10 + 5, c.y - 20 + 5); m.cuadros(900);
  const q = E.aPantalla(m.b2.x, m.b2.y);
  t.ok(cerca(q.x, c.x, 0.5) && cerca(q.y, c.y, 0.5), 'y la pieza queda sobre él en pantalla, cada uno en su capa', [q, c]);
}

/* ================= 21. casa, dx y dy, origen fuera del centro ================= */
{
  const m = mesa({ d1: { casa: true, dx: 10, dy: -6 } }), { a, d1, d2 } = m;
  m.arrastra(a, 300, 120); m.sube(300, 120); m.cuadros(900);
  t.ok(a.x === 310 && a.y === 114, 'dx y dy corren el sitio donde se posa', [a.x, a.y]);
  t.ok(a.casa.x === 310 && a.casa.y === 114, 'con casa: true el destino pasa a ser su casa', a.casa);
  m.arrastra(a, 700, 400); m.sube(700, 400); m.cuadros(900);
  t.ok(a.x === 310 && a.y === 114 && m.en.donde(a) === d1, 'y soltada en ningún lado vuelve al destino', [a.x, a.y]);
  m.arrastra(a, 500, 120); m.sube(500, 120); m.cuadros(900);
  t.ok(a.x === 500 && a.casa.x === 310 && m.en.donde(a) === d2, 'un destino sin casa no la cambia', [a.x, a.casa]);
  m.reloj.t += 1000; m.toque(a); m.tecla(m.doc.body, 'Escape'); m.cuadros(900);
  t.ok(a.x === 310 && m.en.donde(a) === d1, 'cancelada, vuelve a la casa que tenía (y en.donde lo sabe)', a.x);
  /* casa por defecto en el tomable y en PP.entrada. */
  const m2 = mesa({ entrada: { casa: true }, d2: { casa: false } });
  m2.arrastra(m2.a, 300, 120); m2.sube(300, 120); m2.cuadros(900);
  t.ok(m2.a.casa.x === 300, 'casa por defecto en PP.entrada');
  m2.arrastra(m2.a, 500, 120); m2.sube(500, 120); m2.cuadros(900);
  t.ok(m2.a.casa.x === 300 && m2.a.x === 500, 'el destino manda sobre el valor por defecto');
  /* Una pieza con el origen en una esquina: se centra su dibujo, no su origen. */
  const m3 = mesa(), pz = m3.PP.pieza({ forma: [[0, 0], [60, 0], [60, 80], [0, 80]], recto: true, color: '#3E8E7E', altura: 2 });
  const esq = m3.E.nodo({ id: 'esq', pieza: pz, x: 600, y: 300, nombre: 'Corner' });
  m3.en.tomable(esq, {}); m3.cuadros(50);
  m3.P('pointerdown', 630, 340, null, esq); m3.P('pointermove', 300, 120, null, esq);
  t.ok(m3.st().candidato === m3.d1, '(candidato por el centro del dibujo)');
  m3.sube(300, 120); m3.cuadros(900);
  t.ok(cerca(esq.x, 270, 0.6) && cerca(esq.y, 80, 0.6), 'se centra el dibujo de la pieza, no su origen', [esq.x, esq.y]);
}

/* ================= 22. Menú contextual, selección, dedo y HTML anclado ================= */
{
  const m = mesa(), { E, a, w } = m;
  const ev = (tipo, el, extra) => { const e = new w.MouseEvent(tipo, Object.assign({ bubbles: true, cancelable: true }, extra || {})); el.dispatchEvent(e); return e; };
  t.ok(ev('contextmenu', E.lienzo).defaultPrevented && ev('contextmenu', a.el).defaultPrevented, 'el menú contextual no sale sobre la escena');
  t.ok(ev('selectstart', E.lienzo).defaultPrevented && ev('dragstart', a.el).defaultPrevented, 'ni la selección ni el arrastre nativo');
  const rot = m.doc.createElement('div'); rot.textContent = 'x';
  E.ancla(a, rot, { lado: 'arriba' });
  t.ok(!ev('contextmenu', rot).defaultPrevented, 'sobre un HTML anclado el menú es del navegador');
  /* touchstart: se cancela sobre una pieza tomable (para que la página no se desplace) y no sobre el fondo. */
  const dedo = (el, x, y) => { const e = new w.Event('touchstart', { bubbles: true, cancelable: true }); const c = m.cl(x, y); e.changedTouches = [{ clientX: c[0], clientY: c[1] }]; el.dispatchEvent(e); return e; };
  t.ok(dedo(a.el, 100, 350).defaultPrevented, 'el dedo sobre una pieza tomable no desplaza la página');
  t.ok(dedo(E.lienzo, 100, 350).defaultPrevented, 'tampoco si el toque cae en el lienzo (pieza sin botón)');
  t.ok(!dedo(E.lienzo, 700, 400).defaultPrevented && !dedo(m.d1.el, 300, 120).defaultPrevented, 'sobre el fondo o sobre un destino, sí la deja desplazar');
  m.en.bloquear(true);
  t.ok(!dedo(a.el, 100, 350).defaultPrevented, 'bloqueada tampoco se queda con el gesto');
  m.en.bloquear(false);
  /* Un toque sobre un HTML anclado (un globo) es «fuera»: no toma la pieza de debajo y devuelve la tomada. */
  m.P('pointerdown', 100, 350, null, rot); m.P('pointermove', 300, 120, null, rot); m.P('pointerup', 300, 120, null, rot);
  t.ok(m.st().tomada === null && a.x === 100 && !m.st().puntero, 'un toque sobre un HTML anclado no toma la pieza de debajo');
  m.reloj.t += 1000; m.toque(m.b2);
  m.P('pointerdown', 100, 350, null, rot);
  t.ok(m.st().tomada === null && m.ev[m.ev.length - 1] === 'cancelar:b:fuera', 'y devuelve la que estaba tomada');
}

/* ================= 23. Regresiones de la revisión ================= */
{
  /* El resalte no corta la animación que el juego tenga en curso sobre el destino: va sumado encima. */
  const m = mesa(), { PP, a, d1, d2 } = m;
  d1.escala = 0.3;
  PP.anim.a(d1, { escala: 1 }, { ms: 1000 });
  m.cuadros(200);
  m.arrastra(a, 300, 130); m.cuadros(100);
  t.ok(m.st().candidato === d1, '(el destino con pop en curso es candidato)');
  m.P('pointermove', 700, 420, null, a); m.cuadros(2000);
  t.ok(cerca(d1.escala, 1, 0.001) && cerca(d1.elev, 0, 0.001), 'un pop en curso sobre el destino que pasa a candidato y deja de serlo termina en escala 1', [d1.escala, d1.elev]);
  m.sube(700, 420); m.cuadros(900);
  /* Si el pop acaba mientras sigue de candidato, se ve el pop más el resalte; al salir, solo el pop. */
  d1.escala = 0.3; PP.anim.a(d1, { escala: 1 }, { ms: 600 }); m.cuadros(100);
  m.reloj.t += 1000; m.arrastra(a, 300, 130); m.cuadros(900);
  t.ok(cerca(d1.escala, 1.06, 0.002) && cerca(d1.elev, 0.15, 0.002), 'con el pop terminado y aún de candidato: escala 1,06 y elev 0,15', [d1.escala, d1.elev]);
  m.P('pointermove', 700, 420, null, a); m.cuadros(400);
  t.ok(d1.escala === 1 && d1.elev === 0, 'y al salir vuelve exacto a su base', [d1.escala, d1.elev]);
  m.sube(700, 420); m.cuadros(900);
  /* Lo mismo con elev. */
  PP.anim.a(d2, { elev: 0.5 }, { ms: 1000 }); m.cuadros(200);
  m.reloj.t += 1000; m.arrastra(a, 500, 130); m.cuadros(100);
  m.P('pointermove', 700, 420, null, a); m.cuadros(2000);
  t.ok(cerca(d2.elev, 0.5, 0.001) && cerca(d2.escala, 1, 0.001), 'una subida (elev) en curso también acaba donde el juego la mandó', [d2.elev, d2.escala]);
  m.sube(700, 420); m.cuadros(900);
  /* Un latido del juego no se corta con el resalte. */
  const lat = PP.anim.latir(d2); m.cuadros(100);
  m.reloj.t += 1000; m.arrastra(a, 500, 130); m.cuadros(300);
  t.ok(lat.activa, 'el resalte no corta el latido del destino');
  m.P('pointermove', 700, 420, null, a); m.cuadros(400); lat.parar(); m.cuadros();
  t.ok(d2.escala === 1 && cerca(d2.elev, 0.5, 0.001), 'y parado el latido, el destino queda en su base', [d2.escala, d2.elev]);
  m.sube(700, 420); m.cuadros(900);
  t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
}
{
  /* Con menos movimiento el resalte es directo; si el juego cambia el valor mientras tanto, manda el juego. */
  const m = mesa({ antesDeEntrada: mm => { mm.PP.ajustes.movimiento = false; } }), { a, d1 } = m;
  m.arrastra(a, 300, 130); m.cuadros();
  t.ok(cerca(d1.escala, 1.06), '(resalte directo)', d1.escala);
  d1.escala = 2;
  m.P('pointermove', 700, 420, null, a); m.cuadros();
  t.ok(d1.escala === 2 && d1.elev === 0, 'al apagar el resalte directo no se pisa lo que el juego puso mientras', [d1.escala, d1.elev]);
  m.sube(700, 420); m.cuadros(100);
  m.PP.ajustes.movimiento = true;
}
{
  /* El imán se sanea: con el centro dentro, el destino gana con cualquier iman. */
  for (const malo of [NaN, -1, 'x']) {
    const m = mesa({ d1: { iman: malo } }), { a, ev } = m;
    m.arrastra(a, 300, 130); m.sube(300, 130); m.cuadros(900);
    t.ok(ev.indexOf('posar:a>d1') >= 0, 'con iman ' + String(malo) + ' en el destino, el centro dentro gana', ev);
  }
  const m = mesa({ entrada: { iman: -5 } }), { a, ev } = m;
  m.arrastra(a, 300, 130); m.sube(300, 130); m.cuadros(900);
  t.ok(ev.indexOf('posar:a>d1') >= 0, 'con iman -5 en PP.entrada, también', ev);
  const m2 = mesa({ entrada: { iman: -5 } });
  m2.arrastra(m2.a, 300, 175); m2.sube(300, 175); m2.cuadros(900);
  t.ok(m2.ev.indexOf('posar:a>d1') < 0, 'y un iman negativo cuenta como 0 (fuera del destino no cae)', m2.ev);
}
{
  /* alSoltar que lanza un error: no es un sí. */
  const m = mesa(), { a, ev } = m;
  const ce = m.w.console.error, errs = []; m.w.console.error = x => errs.push(x);
  m.regla = () => { throw new Error('regla rota'); };
  m.arrastra(a, 300, 130); m.sube(300, 130); m.cuadros(900);
  m.w.console.error = ce;
  t.ok(ev.indexOf('posar:a>d1') < 0 && ev.indexOf('cancelar:a:error') >= 0 && a.x === 100 && a.y === 350 && m.en.donde(a) === null,
    'si alSoltar falla, la pieza vuelve a casa con alCancelar(error) y no se posa', ev);
  t.ok(errs.length === 1, 'y el error sale por consola', errs.length);
}
{
  /* destruir y quitar deshacen lo que la entrada puso en los nodos. */
  const m = mesa(), { E, a, d1 } = m;
  const propio = E.nodo({ id: 'p', pieza: m.pieza(40, 40), x: 700, y: 60, nombre: 'Own', toque: true });
  m.en.tocable(propio, () => 0);
  m.en.quitar(d1, 'destino');
  t.ok(d1.toque === false, 'quitar el último rol de un nodo le quita el n.toque que puso la entrada', d1.toque);
  m.en.quitar(propio);
  t.ok(propio.toque === true, 'pero no el n.toque que puso el juego');
  m.en.destino(m.b2, {});
  m.en.quitar(m.b2, 'tomable');
  t.ok(m.b2.toque === true && m.b2.arrastra === false, 'quitar solo el rol de tomable deja el toque si sigue siendo destino');
  m.en.destruir(); m.cuadros(50);
  t.ok(a.arrastra === false && a.toque === false, 'destruir: los tomables dejan de arrastrarse y pierden el toque que puso la entrada', [a.arrastra, a.toque]);
  t.ok(!a.el || a.el.style.touchAction !== 'none', 'y su botón ya no bloquea el desplazamiento con el dedo', a.el && a.el.style.touchAction);
}
{
  /* Escape: no se adueña de un Escape ajeno. */
  const m = mesa({ html: '<main id="banco"></main><input id="campo">' }), { a, doc, w } = m;
  m.toque(a);
  const campo = doc.getElementById('campo'); campo.focus();
  const e1 = m.tecla(campo, 'Escape');
  t.ok(m.st().tomada === null && !e1.defaultPrevented, 'Escape en un campo de afuera cancela pero no le quita la tecla al campo', e1.defaultPrevented);
  m.reloj.t += 1000; m.toque(a); campo.blur();
  const dialogo = ev => { if (ev.key === 'Escape') ev.preventDefault(); };
  w.addEventListener('keydown', dialogo, true);
  m.tecla(doc.body, 'Escape');
  t.ok(m.st().tomada === a, 'un Escape que ya atendió un diálogo no suelta la pieza');
  w.removeEventListener('keydown', dialogo, true);
  const e2 = m.tecla(doc.body, 'Escape');
  t.ok(m.st().tomada === null && e2.defaultPrevented, 'sin diálogo, con el foco en la página, Escape suelta y se queda la tecla');
}
{
  /* Doble toque: no la toma y la devuelve en el acto. */
  const m = mesa(), { a, ev } = m;
  m.toque(a); m.reloj.t += 200; m.toque(a);
  t.ok(m.st().tomada === a && ev.join().indexOf('otra-vez') < 0, 'un doble toque deja la pieza tomada', ev);
  m.reloj.t += 600; m.toque(a);
  t.ok(m.st().tomada === null && ev[ev.length - 1] === 'cancelar:a:otra-vez', 'un toque después, sin prisa, sí la devuelve', ev);
  m.reloj.t += 1000; a.el.focus(); m.tecla(a.el, 'Enter'); m.reloj.t += 100; m.tecla(a.el, 'Enter');
  t.ok(m.st().tomada === null, 'con el teclado, Enter dos veces sí la devuelve (no hay doble toque)');
}

/* ================= 24. Lo que pidieron los primeros bocetos ================= */
{
  /* Regresión: el juego fija la carta que entró llamando a en.quitar(n, 'tomable') dentro de alSoltar (posarEn leía r.tom.casa). */
  const m = mesa(), { a, b2, d1, d2, ev } = m;
  m.regla = n => { m.en.quitar(n, 'tomable'); };
  m.arrastra(a, 300, 130); m.sube(300, 130); m.cuadros(900);
  t.ok(m.b.errores.length === 0 && a.x === 300 && a.y === 120 && ev.indexOf('soltar:a>d1:arrastre') >= 0, 'en.quitar(n, «tomable») dentro de alSoltar: sin errores y la pieza se posa en el destino', [m.b.errores.slice(0, 1), a.x, a.y]);
  t.ok(a.arrastra === false && m.st().tomables === 1 && m.st().tomada === null, 'y queda fuera de los tomables', [a.arrastra, m.st().tomables]);
  m.reloj.t += 1000; m.toque(a); m.arrastra(a, 500, 120); m.sube(500, 120); m.cuadros(900);
  t.ok(m.st().tomada === null && a.x === 300 && a.y === 120, 'ya no se toma ni se arrastra', [a.x, a.y]);
  /* Lo mismo con tocar y tocar y con el teclado. */
  m.reloj.t += 1000; m.toque(b2); m.reloj.t += 1000; m.toque(d2); m.cuadros(900);
  t.ok(m.b.errores.length === 0 && b2.x === 500 && b2.y === 120 && b2.arrastra === false, 'también al soltar con tocar y tocar', [m.b.errores.slice(0, 1), b2.x]);
  const m2 = mesa({ entrada: { casa: true } });
  m2.regla = n => { m2.en.quitar(n, 'tomable'); };
  m2.a.el.focus(); m2.tecla(m2.a.el, 'Enter'); m2.tecla(m2.a.el, 'ArrowUp'); m2.tecla(m2.doc.activeElement, 'Enter'); m2.cuadros(900);
  t.ok(m2.b.errores.length === 0 && m2.a.x === 300 && m2.a.casa.x === 300 && m2.doc.activeElement === m2.b2.el, 'y con el teclado: se posa, la casa por defecto de PP.entrada vale y el foco pasa a la pieza libre', [m2.b.errores.slice(0, 1), m2.a.x, m2.a.casa]);
}
{
  /* en.quitar(n, rol, { toque: false }): también el n.toque que puso el juego. */
  const m = mesa(), { E, ev } = m;
  const c = E.nodo({ id: 'c', pieza: m.pieza(60, 80), x: 600, y: 350, nombre: 'Card C', toque: true });
  m.en.tomable(c, Object.assign({}, m.opT, { alSoltar: n => { m.en.quitar(n, 'tomable', { toque: false }); } }));
  m.cuadros(50);
  t.ok(!!c.el, '(la carta que el juego creó con toque: true tiene botón)');
  m.arrastra(c, 300, 130); m.sube(300, 130); m.cuadros(900);
  t.ok(c.x === 300 && c.y === 120 && c.toque === false && m.b.errores.length === 0, 'en.quitar(n, «tomable», { toque: false }) dentro de alSoltar: se posa y pierde el toque', [c.x, c.toque, m.b.errores.slice(0, 1)]);
  t.ok(c.el === null && !E.espejo.querySelector('[data-nodo="c"]'), 'y su botón sale del espejo (no queda uno enfocable que no hace nada)');
  /* Sin la opción, el toque del juego se respeta. */
  const c2 = E.nodo({ id: 'c2', pieza: m.pieza(60, 80), x: 700, y: 350, nombre: 'Card D', toque: true });
  m.en.tomable(c2, {}); m.en.quitar(c2, 'tomable');
  t.ok(c2.toque === true, 'sin { toque: false } el n.toque que puso el juego se queda');
  /* Si le queda otro rol, el toque se queda aunque se pida quitarlo. */
  const c3 = E.nodo({ id: 'c3', pieza: m.pieza(60, 80), x: 700, y: 200, nombre: 'Card E', toque: { w: 80, h: 80 } });
  m.en.tomable(c3, {}); m.en.destino(c3, {});
  m.en.quitar(c3, 'tomable', { toque: false });
  t.ok(!!c3.toque && m.st().destinos === 3, 'con otro rol vivo (destino) el toque se queda: sigue haciendo falta');
  m.en.quitar(c3, { toque: false });
  t.ok(c3.toque === false && m.st().destinos === 2, 'en.quitar(n, { toque: false }) quita todos los roles y el toque (también uno { w, h })', [c3.toque, m.st().destinos]);
  /* Un nodo de la escena que ya no tenía ningún rol. */
  const c4 = E.nodo({ id: 'c4', pieza: m.pieza(40, 40), x: 760, y: 60, nombre: 'Card F', toque: true });
  t.ok(m.en.quitar(c4, null, { toque: false }) === m.en && c4.toque === false, 'sobre un nodo sin roles de la entrada, { toque: false } también lo apaga');
  const otro = mundo({ html: '<main id="banco"></main>' }), ajeno = otro.E.nodo({ pieza: otro.pieza(10, 10), toque: true });
  m.en.quitar(ajeno, { toque: false });
  t.ok(ajeno.toque === true, 'pero no toca un nodo de otra escena');
  m.cuadros(50);
  t.ok(m.b.errores.length === 0 && ev.join().indexOf('error') < 0, 'sin errores', m.b.errores);
}
{
  /* en.tomar(n, como): el juego deja una pieza tomada. */
  const m = mesa(), { a, b2, d1, ev, doc } = m;
  t.ok(typeof m.en.tomar === 'function', 'en.tomar existe');
  t.ok(m.en.tomar(a) === a && m.st().tomada === a && m.st().modo === 'toque' && ev.join() === 'tomar:a:toque', 'en.tomar deja la pieza tomada, con alTomar(n, «toque»)', ev);
  m.cuadros(300);
  t.ok(a.elev === 1 && a.el.getAttribute('aria-pressed') === 'true', 'levantada y con su botón pulsado', a.elev);
  t.ok(m.en.tomar(a) === a && ev.length === 1, 'tomarla otra vez devuelve la pieza sin avisar de nuevo', ev);
  m.reloj.t += 1000; m.toque(d1); m.cuadros(900);
  t.ok(a.x === 300 && a.y === 120 && m.en.donde(a) === d1, 'el niño la lleva al destino con un toque', [a.x, a.y]);
  ev.length = 0; m.en.tomar(a); m.en.tomar(b2);
  t.igual(ev, ['tomar:a:toque', 'cancelar:a:cambio', 'tomar:b:toque'], 'tomar otra cambia la tomada (alCancelar con «cambio»)');
  m.en.soltarTodo(); m.cuadros(900);
  /* Con el teclado: le pone el foco y las flechas van a los destinos. */
  ev.length = 0;
  t.ok(m.en.tomar(b2, 'teclado') === b2 && m.st().modo === 'teclado' && doc.activeElement === b2.el && ev[0] === 'tomar:b:teclado', 'en.tomar(n, «teclado») le pone el foco', ev);
  m.tecla(b2.el, 'ArrowRight');
  t.ok(doc.activeElement && doc.activeElement !== b2.el && m.st().candidato && m.st().candidato.el === doc.activeElement, 'y las flechas pasan a un destino');
  m.tecla(doc.activeElement, 'Escape'); m.cuadros(900);
  t.ok(m.st().tomada === null && b2.x === 200, '(Escape la devuelve)');
  m.en.tomar(b2, 'arrastre');
  t.ok(m.st().modo === 'toque', 'un como que no es «teclado» cuenta como «toque»', m.st().modo);
  m.en.soltarTodo(); m.cuadros(900);
  /* Lo que no la toma. */
  ev.length = 0;
  m.en.bloquear(true);
  t.ok(m.en.tomar(b2) === null && m.st().tomada === null && ev.length === 0, 'bloqueada no la toma');
  m.en.bloquear(false);
  m.P('pointerdown', 200, 350, null, b2);
  t.ok(m.en.tomar(a) === null && m.st().tomada === null, 'con el niño apretando una pieza, no (manda el niño)');
  m.P('pointermove', 400, 250, null, b2);
  t.ok(m.en.tomar(a) === null && m.st().tomada === b2 && m.st().arrastrando, 'ni a mitad de su arrastre', m.id(m.st().tomada));
  m.sube(400, 250); m.cuadros(900); ev.length = 0;
  t.ok(m.en.tomar(d1) === null && m.en.tomar(null) === null && m.en.tomar({}) === null, 'un destino, null o algo que no es nodo: null');
  const otro = mundo({ html: '<main id="banco"></main>' }), ajeno = otro.E.nodo({ pieza: otro.pieza(10, 10), nombre: 'x' });
  otro.en.tomable(ajeno, {});
  t.ok(m.en.tomar(ajeno) === null, 'una pieza de otra escena: null');
  b2.visible = false;
  t.ok(m.en.tomar(b2) === null && m.st().tomada === null, 'una pieza invisible: null');
  b2.visible = true;
  m.en.quitar(b2, 'tomable');
  t.ok(m.en.tomar(b2) === null && m.st().tomada === null, 'una pieza quitada de los tomables: null');
  a.quitar();
  t.ok(m.en.tomar(a) === null && m.st().tomada === null, 'un nodo quitado de la escena: null');
  t.ok(ev.length === 0 && m.b.errores.length === 0, 'y nada de eso avisa ni falla', [ev, m.b.errores]);
  /* Escena o entrada destruidas. */
  const m2 = mesa(); m2.E.destruir();
  t.ok(m2.en.tomar(m2.a) === null && m2.b.errores.length === 0, 'con la escena destruida: null', m2.b.errores);
  const m3 = mesa(); m3.en.destruir();
  t.ok(m3.en.tomar(m3.a) === null && m3.a.elev === 0, 'con la entrada destruida: null');
  /* Dentro de alSoltar: dejar tomada la pieza siguiente (el paso de una pista). */
  const m4 = mesa();
  m4.regla = n => { if (n === m4.a) m4.en.tomar(m4.b2); };
  m4.arrastra(m4.a, 300, 130); m4.sube(300, 130); m4.cuadros(900);
  t.ok(m4.a.x === 300 && m4.st().tomada === m4.b2 && m4.b2.elev === 1 && m4.b.errores.length === 0, 'en.tomar dentro de alSoltar deja tomada la siguiente y la soltada se posa igual', [m4.a.x, m4.id(m4.st().tomada)]);
}

/* ================= Control negativo ================= */
const COPIAS = [
  ['sin umbral de 8 px', 'if (dx * dx + dy * dy <= umbral * umbral) return;', 'if (dx * dx + dy * dy < 0) return;'],
  ['sin punto de agarre', "agX = num(base(n, 'x'), 0) - L.x; agY = num(base(n, 'y'), 0) - L.y;", 'agX = 0; agY = 0;'],
  ['sin subir sobre el dedo', 'if (dedo.v > 0) y -= ', 'if (false) y -= '],
  ['la subida es un salto', "mDedo = PP.anim.a(dedo, { v: 1 }, { ms: MS_DEDO, curva: 'sale', alCambiar: mover });", 'dedo.v = 1;'],
  ['cuenta el segundo dedo', 'if (idDe(ev) !== pid) return;                     /* otro dedo: solo cuenta el primero */', ''],
  ['el click tras el toque cuenta', 'if (conPuntero ? t - tPuntero < COME : t - tTecla < COME) return;', ''],
  ['sin rechazo', 'if (res === false) rechazar(n, r);\n      else posarEn(n, r, d);', 'posarEn(n, r, d);'],
  ['el rechazo no sacude', 'm = A.sec([function () { return A.sacudir(n); }, function () { return A.volver(n); }], { de: n });', 'm = A.sec([function () { return A.volver(n); }], { de: n });'],
  ['imán sin radio', 'if (!(dist <= radio)) continue;', ''],
  ['el imán no mira el borde más cercano', "if (dist > md + 0.01 || (dist > md - 0.01 && dc >= mc)) continue;", 'if (mejor) continue;'],
  ['acepta no filtra al arrastrar', 'if (!acepta(d, n)) continue;\n        mejor = d;', 'mejor = d;'],
  ['sin pointercancel', "oir(caja, 'pointercancel', alCancelarPuntero);", ''],
  ['la ventana sin foco no suelta', "oir(win, 'blur', alPerderVentana);", ''],
  ['tras perder el foco, el click toma la pieza', 'function alPerderVentana() { if (vivo()) perderPuntero(true); }', 'function alPerderVentana() { if (vivo()) perderPuntero(false); }'],
  ['sin pasar al frente', "if (typeof n.alFrente === 'function') n.alFrente();", ''],
  ['tomable no pone arrastra', 'n.arrastra = true;                                  /* la escena pone touch-action: none en su botón */', ''],
  ['sin Escape', "if (k === 'Escape' || k === 'Esc') {", "if (k === 'EscapeX') {"],
  ['el foco no pasa a la siguiente pieza', 'if (entro) { if (!foco(siguienteLibre(n))) foco(d); }', 'if (entro) foco(d);'],
  ['las flechas no dan la vuelta', 'if (al < -1 && cr <= -al * 2) { s = al + cr * 2; if (s < ms) { ms = s; mejor = p.n; } }', ''],
  ['bloquear no bloquea', 'bloqueada = si;', ''],
  ['sin crecer con sombras planas', "r.mEsc = animar(n, { escala: r.s0 * (1 + crece) }, 120, 'sale');", ''],
  ['el nodo quitado sigue tomado', 'if (n && n.escena !== E) {\n        /* Quitaron el nodo tomado: se suelta solo. */', 'if (false) {'],
  ['sin resalte del candidato', "A.a(r.rk, { k: 1 }, { ms: 140, curva: 'sale' }); return;", 'return;'],
  ['el resalte se escribe encima del pop del juego', 'if (A && A.onda && A.a && !(PP.ajustes && PP.ajustes.movimiento === false)) {', 'if (false) {'],
  ['el resalte directo pisa lo del juego al apagarse', 'if (d.escala === r.uD) d.escala = r.d0;', 'd.escala = r.d0;'],
  ['el imán no se sanea', 'radio = noNeg(num(r.des.iman, iman));', 'radio = r.des.iman === undefined ? iman : r.des.iman;'],
  ['alSoltar que falla cuenta como sí', "if (res === falla) volver(n, r, 'error');\n      else if", 'if'],
  ['destruir deja los tomables arrastrables', 'if (n._ent.tom) n.arrastra = false;', ''],
  ['quitar deja el toque puesto', 'if (r.puso && n.toque === true) { n.toque = false; if (n.escena === E) E.pedir(); }', ''],
  ['Escape ajeno suelta la pieza', 'if (!tomada || (ev.defaultPrevented && ev !== escapeAtendido)) return;', 'if (!tomada) return;'],
  ['Escape se le quita a un campo de afuera', 'if (dentro || !doc.activeElement || doc.activeElement === doc.body || doc.activeElement === doc.documentElement) {', 'if (true) {'],
  ['el doble toque la devuelve', "if (como === 'toque' && modo === 'toque' && ahora() - tTomo < DOBLE) return;", ''],
  ['un destino que no acepta es «fuera»', "cancelar(r && r.des ? 'sin-destino' : 'fuera');", "cancelar('fuera');"],
  ['casa no cambia', 'if (fija) { n.casa = { x: x, y: y }; r.casaEn = d; }', ''],
  ['el dedo desplaza la página', 'if (E.enPunto(p.x, p.y, mioTomable) || (n && mioTomable(n))) ev.preventDefault();', ''],
  ['sin tocar y tocar', "tocar(n, 'toque');", ''],
  ['tocar otra pieza no cambia', "if (r && r.tom) { tomar(n, como); return; }               /* otra pieza: cambia la tomada */", ''],
  ['un toque fuera de la escena no devuelve', "oir(doc, 'pointerdown', alBajarFuera, true);", ''],
  ['destruir deja los oyentes', 'try { q[0].removeEventListener(q[1], q[2], q[3]); } catch (e) { /* nada */ }', ''],
  ['el centro de la pieza se sale de la vista', 'if (c < v.x) x += v.x - c; else if (c > v.x + v.w) x -= c - (v.x + v.w);', ''],
  ['el imán no se mide en px de pantalla', 'dist = Math.sqrt(dx * dx + dy * dy) * u; ', 'dist = Math.sqrt(dx * dx + dy * dy); '],
  ['sin precalentar las capas', 'if (!calent) calent = PP.precalentar([lanzar]);', ''],
  ['quitar dentro de alSoltar revienta', 'var fija = od.casa !== undefined ? od.casa : (r.tom && r.tom.casa !== undefined) ? r.tom.casa : o.casa;', 'var fija = od.casa !== undefined ? od.casa : r.tom.casa !== undefined ? r.tom.casa : o.casa;'],
  ['quitar con toque false deja el toque del juego', 'if (apaga && n.toque) { n.toque = false; if (n.escena === E) E.pedir(); }          /* el que puso el juego */', ''],
  ['quitar con toque false apaga un nodo que aún tiene otro rol', 'if (!r.tom && !r.des && !r.toc) {\n        n._ent = null;', 'if (apaga && n.toque) n.toque = false;\n      if (!r.tom && !r.des && !r.toc) {\n        n._ent = null;'],
  ['en.tomar no respeta bloquear', 'if (!vivo() || bloqueada || pid !== null || !r || !r.tom || !valido(n)) return null;', 'if (!vivo() || pid !== null || !r || !r.tom || !valido(n)) return null;'],
  ['en.tomar le quita la pieza al niño', 'if (!vivo() || bloqueada || pid !== null || !r || !r.tom || !valido(n)) return null;', 'if (!vivo() || bloqueada || !r || !r.tom || !valido(n)) return null;'],
  ['en.tomar avisa dos veces', 'if (tomada === n) return n;', ''],
  ['en.tomar con teclado no enfoca', "if (como === 'teclado') foco(n);\n      return n;", 'return n;']
];
function control() {
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'entrada.js'), 'utf8');
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0, i = 0, vivos = 0;
  return new Promise(listo => {
    const sigue = () => {
      while (vivos < 6 && i < COPIAS.length) {
        const k = i++, [nombre, de, a] = COPIAS[k], veces = fuente.split(de).length - 1;
        if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en entrada.js (tiene que ser una)'); continue; }
        const ruta = path.join(dir, 'entrada_control_' + process.pid + '_' + k + '.js');
        fs.writeFileSync(ruta, fuente.replace(de, a));
        vivos++;
        let salida = '';
        const h = spawn(process.execPath, [__filename, '--sin-control'], { env: Object.assign({}, process.env, { SAMSAN_PAPEL_ENTRADA: ruta }) });
        h.stdout.on('data', d => { salida += d; });
        h.stderr.on('data', d => { salida += d; });
        h.on('close', codigo => {
          fs.unlinkSync(ruta);
          if (codigo === 0) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
          else if (!/FALLA /.test(salida)) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota no falló por una comprobación sino por otra cosa\n' + salida.slice(-400)); }
          vivos--;
          sigue();
        });
      }
      if (!vivos && i >= COPIAS.length) {
        console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de la entrada: ' + (COPIAS.length - mal) + ' de ' + COPIAS.length + ' copias rotas rechazadas');
        if (mal) process.exitCode = 1;
        listo();
      }
    };
    sigue();
  });
}

(async () => {
  const soloControl = process.argv.includes('--control'), sinControl = process.argv.includes('--sin-control') || !!process.env.SAMSAN_PAPEL_ENTRADA;
  if (soloControl) { await control(); return; }
  t.fin();
  if (!sinControl && !process.exitCode) await control();
})();
