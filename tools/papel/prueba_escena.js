/* Pruebas de assets/papel/escena.js (contrato: docs/motor-papel.md, 3.5).
   Todo se corre dos veces: con el camino propio de la escena (sin PP.dibujarElevada ni PP.medida)
   y con los del núcleo (los reales si ya están en papel.js; si no, unos de imitación). */
'use strict';
const banco = require('./banco');
const t = banco.informe('escena');
/* SAMSAN_PAPEL_ESCENA deja probar otra copia de escena.js (ruta completa): sirve para comprobar que cada
   prueba de regresión falla contra una copia con el arreglo deshecho. */
const ESCENA = process.env.SAMSAN_PAPEL_ESCENA || 'escena.js';
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', ESCENA];

/* Un ResizeObserver de mentira: guarda a quién avisar. */
function observadorFalso() {
  const vivos = [];
  class RO {
    constructor(fn) { this.fn = fn; this.el = null; this.vivo = true; vivos.push(this); }
    observe(el) { this.el = el; }
    disconnect() { this.vivo = false; }
  }
  return { RO, vivos, avisar() { vivos.filter(o => o.vivo).forEach(o => o.fn([], o)); } };
}
const pos = el => { const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform || ''); return m ? [+m[1], +m[2]] : null; };
const tam = el => [parseFloat(el.style.width), parseFloat(el.style.height)];

function suite(modo) {
  const R = m => '[' + modo + '] ' + m;
  const obs = observadorFalso();
  const b = banco.cargar(MODULOS, { dpr: 2, antes: w => { w.ResizeObserver = obs.RO; } });
  const PP = b.PP, w = b.w, doc = b.doc, C = PP.catalogo;
  t.ok(b.errores.length === 0, R('carga sin errores'), b.errores);
  t.ok(typeof PP.escena === 'function', R('PP.escena existe'));

  /* Los dos caminos de dibujo y de medida. */
  const real = typeof PP.dibujarElevada === 'function' && typeof PP.medida === 'function';
  const elevadas = [];
  if (modo === 'propio') { PP.dibujarElevada = undefined; PP.medida = undefined; }
  else if (!real) {
    PP.medida = pz => {
      const una = p => { const m = 8 + 9 * (p.altura || 2) + 2; return [-p.ox + m, -p.oy + m, -p.ox + p.ancho - m, -p.oy + p.alto - m]; };
      const cajas = pz.partes ? pz.partes.map(q => { const c = una(q[0]); return [c[0] + q[1], c[1] + q[2], c[2] + q[1], c[3] + q[2]]; }) : [una(pz)];
      const a = Math.min(...cajas.map(c => c[0])), bb = Math.min(...cajas.map(c => c[1])), c2 = Math.max(...cajas.map(c => c[2])), d = Math.max(...cajas.map(c => c[3]));
      return { w: c2 - a, h: d - bb, cx: (a + c2) / 2, cy: (bb + d) / 2 };
    };
    PP.dibujarElevada = (ctx, pz, x, y, o) => {
      elevadas.push(Object.assign({ pz }, o));
      ctx.save(); ctx.translate(x, y); if (o.angulo) ctx.rotate(o.angulo); ctx.scale(o.escala * o.escalaX, o.escala * o.escalaY);
      ctx.globalAlpha = ctx.globalAlpha * o.alfa;
      (pz.partes || [[pz, 0, 0]]).forEach(q => PP.dibujar(ctx, q[0], q[1], q[2]));
      ctx.restore();
    };
  }
  const exacto = modo === 'propio' || !real;       /* con el núcleo real, la medida puede variar en el canto */
  const TOL = exacto ? 0.01 : 6;

  const pieza = (an, al, color) => PP.pieza({ forma: PP.formas.rect(an, al), recto: true, color: color || '#E07A3F', altura: 2 });
  const P100 = pieza(100, 60), P20 = pieza(20, 20, '#3E8E7E'), PA = pieza(50, 50, '#111111'), PB = pieza(50, 50, '#222222'), PC = pieza(50, 50, '#333333');
  const origen = (canvas, pz) => banco.dibujos(canvas).filter(d => d.img === pz.lienzo).map(d => banco.punto(d, d.x + pz.ox, d.y + pz.oy));
  const cuadro = () => PP.reloj.avanzar(16.67);

  /* ---------- 1. Crear ---------- */
  t.ok(PP.escena(null) === null, R('sin contenedor devuelve null'));
  const cont = doc.getElementById('banco');
  banco.rect(cont, 10, 20, 800, 600);
  let fnEscena = null, ordenEscena = null;
  const alCuadro = PP.reloj.alCuadro, tablero = PP.tablero;
  let tableros = 0;
  PP.reloj.alCuadro = (fn, orden) => { fnEscena = fn; ordenEscena = orden; return alCuadro(fn, orden); };
  PP.tablero = function () { tableros++; return tablero.apply(PP, arguments); };
  const E = PP.escena(cont, { nombre: 'Tablero de prueba' });
  PP.reloj.alCuadro = alCuadro;
  t.ok(!!E, R('PP.escena devuelve la escena'));
  t.igual(ordenEscena, PP.reloj.ORDEN.escena, R('se suscribe al reloj con ORDEN.escena'));
  const canvas = cont.querySelector('canvas');
  t.ok(!!canvas && canvas === E.lienzo, R('crea un canvas dentro del contenedor'));
  t.ok(!!cont.querySelector('div.pp-espejo') && E.espejo.previousSibling === canvas, R('y encima un div.pp-espejo'));
  t.igual([canvas.getAttribute('role'), canvas.getAttribute('aria-label')], ['img', 'Tablero de prueba'], R('el canvas lleva role=img y el nombre'));
  t.igual(doc.querySelectorAll('style#pp-escena-css').length, 1, R('inyecta su CSS'));
  t.ok(/\.pp-espejo__b\[hidden\]\{display:none\}/.test(doc.getElementById('pp-escena-css').textContent) && /:focus\{outline:4px solid/.test(doc.getElementById('pp-escena-css').textContent), R('el CSS trae el foco de 4 px y el oculto'));
  t.igual([E.ancho, E.alto], [800, 450], R('tamaño lógico por defecto 800 × 450'));
  t.igual([canvas.width, canvas.height], [1600, 900], R('la memoria del canvas es CSS × dpr'));
  t.cerca(E.escalaCss, 1, R('escalaCss 1 con 800 px de ancho'));
  t.igual(canvas.style.height, '450px', R('el alto CSS guarda la proporción'));
  t.igual(E.vertical, false, R('contenedor 800 × 600 no es vertical'));
  t.ok(E.camara.x === 0 && E.camara.zoom === 1 && E.camara.escena === E, R('E.camara = { x, y, zoom, escena }'));

  /* ---------- 2. Dibuja solo cuando algo cambia ---------- */
  cuadro();
  t.igual(E.estado().cuadros, 1, R('dibuja el primer cuadro'));
  PP.reloj.avanzar(200);
  t.igual(E.estado().cuadros, 1, R('quieta, no dibuja más cuadros'));
  t.ok(fnEscena() !== true, R('sin nada sucio no pide otro cuadro'));
  const ll = banco.llamadas(canvas).map(x => x[0]);
  t.ok(ll.indexOf('clearRect') >= 0 && ll.indexOf('clearRect') < ll.indexOf('drawImage'), R('borra antes de pintar'));
  const fondo = banco.dibujos(canvas)[0];
  t.ok(fondo && fondo.w === 1600 && fondo.h === 900 && fondo.img.width === 1600, R('el fondo es un mapa de bits del tamaño del lienzo'), fondo && [fondo.w, fondo.h, fondo.img.width]);
  E.pedir(); cuadro(); E.pedir(); cuadro();
  t.igual(E.estado().cuadros, 3, R('E.pedir() dibuja un cuadro cada vez'));
  t.igual(tableros, 1, R('el tablero se hace una sola vez'));
  const e0 = E.estado();
  t.ok('cuadros' in e0 && 'dibujados' in e0 && 'nodos' in e0 && 'msUltimo' in e0 && e0.nodos === 0 && e0.dibujados === 0, R('E.estado() trae cuadros, dibujados, nodos y msUltimo'), e0);

  /* ---------- 3. Nodos y transformación ---------- */
  const n = E.nodo({ pieza: P100, x: 100, y: 50, datos: { v: 7 } });
  t.ok(n.escena === E && n.el === null && n.escala === 1 && n.alfa === 1 && n.visible === true && n.capa === 'escena' && n.toque === false, R('un nodo nace con sus valores por defecto'));
  t.igual([n.casa, n.datos, typeof n.id], [{ x: 100, y: 50 }, { v: 7 }, 'string'], R('casa es donde nació; datos e id'));
  banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, P100), [[200, 100]], R('el origen de la pieza cae en x·dpr, y·dpr'));
  t.igual(E.estado().dibujados, 1, R('dibujados cuenta el nodo'));
  n.x = 300; n.escena.pedir(); banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, P100), [[600, 100]], R('cambiar n.x y pedir() lo mueve'));
  t.ok(n.pon({ x: 100, escala: 2, alfa: 0.5 }) === n, R('pon() devuelve el nodo'));
  banco.borrar(canvas); cuadro();
  let d = banco.dibujos(canvas).filter(q => q.img === P100.lienzo)[0];
  t.ok(d && Math.abs(d.w * d.m[0] - 4 * P100.ancho) < 1e-6 && Math.abs(d.h * d.m[3] - 4 * P100.alto) < 1e-6, R('escala 2 dobla el dibujo'), d && [d.w, d.h, d.m]);
  t.cerca(d ? d.alfa : -1, 0.5, R('alfa llega al dibujo'));
  n.pon({ escala: 1, alfa: 1, angulo: Math.PI / 2 }); banco.borrar(canvas); cuadro();
  d = banco.dibujos(canvas).filter(q => q.img === P100.lienzo)[0];
  t.ok(d && Math.abs(d.m[0]) < 1e-9 && Math.abs(d.m[1] - 2) < 1e-9, R('angulo gira la matriz'), d && d.m);
  n.pon({ angulo: 0, alfa: 0 }); banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, P100).length, 0, R('alfa 0 no se dibuja'));
  n.pon({ alfa: 1, escalaX: 0 }); banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, P100).length, 0, R('escalaX 0 no se dibuja'));
  n.pon({ escalaX: 1, visible: false }); banco.borrar(canvas); cuadro();
  t.igual([origen(canvas, P100).length, E.estado().dibujados], [0, 0], R('visible false no se dibuja'));
  n.pon({ visible: true, elev: 1 }); banco.borrar(canvas); elevadas.length = 0; cuadro();
  d = banco.dibujos(canvas).filter(q => q.img === P100.lienzo)[0];
  if (modo === 'propio') {
    t.ok(d && Math.abs(d.m[0] - 2.1) < 1e-9, R('levantada crece 5 % (camino propio)'), d && d.m);
    t.cerca(origen(canvas, P100)[0][1], (50 - 6) * 2, R('y sube un poco (camino propio)'));
  } else if (!real) t.ok(elevadas.length === 1 && elevadas[0].elev === 1 && elevadas[0].pz === P100, R('usa PP.dibujarElevada con elev'), elevadas);
  else t.ok(banco.dibujos(canvas).length >= 2, R('con el núcleo real, la pieza levantada se dibuja'));
  n.pon({ elev: 0 });

  /* Un grupo del catálogo y un dibujo propio. */
  const arbol = C.arbol();
  const g = E.nodo({ pieza: arbol, x: 400, y: 200 });
  banco.borrar(canvas); cuadro();
  const partes = banco.dibujos(canvas).filter(q => arbol.partes.some(p => p[0].lienzo === q.img));
  t.igual(partes.length, 2, R('un grupo dibuja todas sus partes'));
  t.igual(origen(canvas, arbol.partes[1][0]), [[800, 396]], R('cada parte en su sitio (copa en dy = -2)'));
  g.quitar();
  t.ok(g.escena === null && E.estado().nodos === 1, R('quitar() saca el nodo'));
  let visto = null;
  const propio = E.nodo({ x: 100, y: 50, escala: 2, dibujar: (ctx, nodo) => { visto = [ctx.getTransform(), nodo]; } });
  cuadro();
  t.ok(visto && visto[1] === propio && visto[0].a === 4 && visto[0].e === 200 && visto[0].f === 100, R('dibujar(ctx, n) recibe el contexto ya transformado'), visto && visto[0]);
  E.quitar(propio);
  const vacio = E.nodo({ x: 10, y: 10 });
  cuadro();
  t.ok(b.errores.length === 0 && vacio.caja() === null, R('un nodo sin pieza no revienta y su caja es null'), b.errores);
  vacio.quitar();

  /* ---------- 4. Orden: capa, z, creación ---------- */
  const na = E.nodo({ id: 'a', pieza: PA, x: 300, y: 300 }), nb = E.nodo({ id: 'b', pieza: PB, x: 310, y: 300 }), nc = E.nodo({ id: 'c', pieza: PC, x: 320, y: 300 });
  const ordenDibujo = () => { banco.borrar(canvas); E.pedir(); cuadro(); return banco.dibujos(canvas).map(q => q.img === PA.lienzo ? 'a' : q.img === PB.lienzo ? 'b' : q.img === PC.lienzo ? 'c' : '').join(''); };
  t.igual(ordenDibujo(), 'abc', R('mismo z: orden de creación'));
  na.z = 5;
  t.igual(ordenDibujo(), 'bca', R('z más alto se dibuja después'));
  E.capa('fondo', { z: -1 }); nc.capa = 'fondo'; nc.z = 99;
  t.igual(ordenDibujo(), 'cba', R('la capa manda sobre z'));
  nb.alFrente();
  t.igual(ordenDibujo(), 'cab', R('alFrente() lo deja encima de su capa'));
  t.igual(nb.z, 5, R('alFrente() toma el z más alto, sin pasarse'));
  nc.capa = 'no-existe'; nc.z = 0;
  t.igual(ordenDibujo(), 'cab', R('una capa que no existe cae en la de por defecto'));
  E.capa('no-existe', { z: 7 });
  t.igual(ordenDibujo(), 'abc', R('y pasa a la suya cuando se crea'));
  t.ok(E.porId('b') === nb && E.porId('nadie') === null, R('porId encuentra o devuelve null'));
  na.quitar(); nb.quitar(); nc.quitar();

  /* ---------- 5. Fuera de la vista ---------- */
  const lejos = E.nodo({ pieza: PA, x: 5000, y: 100 });
  banco.borrar(canvas); cuadro();
  t.igual([origen(canvas, PA).length, E.estado().dibujados, E.estado().nodos], [0, 1, 2], R('lo que queda fuera de la vista no se dibuja'));
  lejos.pon({ x: 795 }); banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, PA).length, 1, R('y vuelve cuando entra'));
  lejos.pon({ x: 870 }); banco.borrar(canvas); cuadro();
  t.igual(origen(canvas, PA).length, 1, R('una pieza cuya sombra aún asoma sí se dibuja'));
  lejos.quitar();

  /* ---------- 6. Cámara, capas y coordenadas ---------- */
  E.capa('lejos', { profundidad: 0.5, z: -2 }); E.capa('fija', { profundidad: 0, z: 9 });
  const nl = E.nodo({ pieza: PA, x: 300, y: 200, capa: 'lejos' }), nf = E.nodo({ pieza: PB, x: 300, y: 200, capa: 'fija' });
  n.pon({ x: 300, y: 200 });
  E.camara.x = 100; E.pedir(); banco.borrar(canvas); cuadro();
  t.igual([origen(canvas, P100)[0], origen(canvas, PA)[0], origen(canvas, PB)[0]], [[400, 400], [500, 400], [600, 400]], R('cada capa se desplaza -cámara · profundidad'));
  let p = E.aPantalla(300, 200, 'lejos');
  t.igual([p.x, p.y], [10 + 250, 20 + 200], R('aPantalla coincide con lo dibujado'));
  E.camara.x = 0; E.camara.zoom = 2; E.pedir(); banco.borrar(canvas); cuadro();
  t.igual([origen(canvas, P100)[0], origen(canvas, PA)[0], origen(canvas, PB)[0]], [[400, 350], [500, 375], [600, 400]], R('el zoom crece desde el centro y pesa por profundidad'));
  E.camara.x = 37; E.camara.y = -12; E.camara.zoom = 1.7;
  let peor = 0;
  ['escena', 'lejos', 'fija', undefined].forEach(capa => {
    for (let i = 0; i < 25; i++) {
      const x = Math.random() * 1600 - 400, y = Math.random() * 900 - 200;
      const q = E.aPantalla(x, y, capa), r = E.aLienzo(q.x, q.y, capa);
      peor = Math.max(peor, Math.abs(r.x - x), Math.abs(r.y - y));
    }
  });
  t.ok(peor < 1e-9, R('aLienzo y aPantalla son inversas con cámara, zoom y capas'), peor);
  p = E.aLienzo(10 + 400, 20 + 225, 'escena');
  t.cerca(p.x, 400 + 37, R('el centro de la vista es cámara + medio ancho')); t.cerca(p.y, 225 - 12, R('y cámara + medio alto'));
  p = E.aLienzo(123, 77, 'no-hay-tal');
  const p2 = E.aLienzo(123, 77);
  t.igual([p.x, p.y], [p2.x, p2.y], R('una capa desconocida se trata como la de por defecto'));
  const v = E.vista('fija');
  t.igual([v.x, v.y, v.w, v.h], [0, 0, 800, 450], R('vista() de una capa fija es todo el lienzo'));
  E.camara.x = 0; E.camara.y = 0; E.camara.zoom = 1;
  nl.quitar(); nf.quitar();

  /* ---------- 7. Cajas y toque ---------- */
  n.pon({ x: 200, y: 100 });
  let c = n.caja();
  t.ok(c && Math.abs(c.w - 100) <= TOL && Math.abs(c.h - 60) <= TOL && Math.abs(c.x - 150) <= TOL && Math.abs(c.y - 70) <= TOL, R('caja() es la del dibujo, sin sombras'), c);
  t.ok(E.cajaToque(n) === null, R('sin toque, cajaToque es null'));
  n.toque = true;
  c = E.cajaToque(n);
  t.ok(c && Math.abs(c.w - 100) <= TOL && Math.abs(c.h - 60) <= TOL, R('toque true: la caja de la pieza'), c);
  const chico = E.nodo({ pieza: P20, x: 400, y: 300, toque: true });
  c = E.cajaToque(chico);
  t.igual([c.x, c.y, c.w, c.h], [378, 278, 44, 44], R('una pieza chica crece desde su centro hasta 44 px CSS'));
  chico.toque = { w: 120, h: 50, dx: 10, dy: -5 };
  c = E.cajaToque(chico);
  t.igual([c.x, c.y, c.w, c.h], [350, 270, 120, 50], R('toque { w, h, dx, dy } en unidades lógicas'));
  chico.toque = true;
  n.escala = 2; c = n.caja();
  t.ok(Math.abs(c.w - 200) <= 2 * TOL && Math.abs(c.h - 120) <= 2 * TOL, R('la caja respeta la escala'), c);
  n.escala = 1; n.angulo = Math.PI / 2; c = n.caja();
  t.ok(Math.abs(c.w - 60) <= TOL && Math.abs(c.h - 100) <= TOL, R('girada, la caja recta que la envuelve'), c);
  n.angulo = 0;
  const conTam = E.nodo({ pieza: Object.assign({}, P100, { tam: { w: 30, h: 40 } }), x: 600, y: 300 });
  c = conTam.caja();
  t.igual([c.x, c.y, c.w, c.h], [585, 280, 30, 40], R('respeta pz.tam'));
  conTam.quitar();
  c = E.nodo({ pieza: C.arbol(), x: 0, y: 0 });
  const ca = c.caja();
  t.ok(ca && ca.w > 60 && ca.w < 90 && ca.h > 55 && ca.h < 90 && ca.y < -20 && ca.y + ca.h > 30, R('la caja de un grupo es la unión de sus partes'), ca);
  c.quitar();

  /* enPunto */
  const arr = E.nodo({ pieza: PA, x: 220, y: 100, toque: true, z: 3 });
  t.ok(E.enPunto(220, 100) === arr, R('enPunto da el nodo de más arriba'));
  t.ok(E.enPunto(220, 100, m => m !== arr) === n, R('el filtro deja pasar al de abajo'));
  t.ok(E.enPunto(220, 100, () => false) === null, R('si el filtro no deja a nadie, null'));
  t.ok(E.enPunto(700, 400) === null, R('en un punto vacío, null'));
  arr.visible = false;
  t.ok(E.enPunto(220, 100) === n, R('un nodo invisible no se toca'));
  arr.visible = true; arr.toque = false;
  t.ok(E.enPunto(220, 100) === n, R('un nodo sin toque no se toca'));
  arr.toque = true; arr.escala = 3;
  t.ok(E.enPunto(220 + 70, 100 + 70) === arr && E.enPunto(220 + 80, 100) !== arr, R('enPunto respeta la escala'));
  arr.escala = 1;
  t.ok(E.enPunto(410, 310) === chico && E.enPunto(421, 321) === chico && E.enPunto(424, 300) === null, R('la zona crecida a 44 px también se toca'));
  arr.pon({ capa: 'lejos', x: 300, y: 200 }); E.camara.x = 100;
  t.ok(E.enPunto(350, 200) === arr && E.enPunto(450, 200) === null, R('enPunto respeta la capa y la cámara'));
  E.camara.x = 0; arr.quitar();
  /* Valores raros: un nodo que no se ve no se toca (n es la pieza de 100 × 60 en 200, 100). */
  t.ok(E.enPunto(180, 90) === n, R('(antes de los valores raros, la pieza se toca)'));
  n.escala = NaN;
  t.ok(E.enPunto(700, 400) === null && E.enPunto(180, 90) === null, R('con escala NaN no se toca en ningún punto'));
  n.escala = 1; n.x = NaN;
  t.ok(E.enPunto(700, 90) === null && E.enPunto(180, 90) === null, R('con x NaN no se toca en toda su franja'));
  n.x = 200; n.y = NaN;
  t.ok(E.enPunto(180, 400) === null, R('ni con y NaN'));
  n.y = 100;
  t.ok(E.enPunto(NaN, 90) === null && E.enPunto(180, NaN) === null, R('un punto NaN no toca nada'));
  n.escala = 0;
  t.ok(E.enPunto(200, 100) === null && E.enPunto(180, 90) === null, R('con escala 0 no se toca'));
  n.escala = 1; n.escalaX = 0;
  t.ok(E.enPunto(200, 100) === null, R('ni con escalaX 0'));
  n.escalaX = 1; n.escalaY = 0;
  t.ok(E.enPunto(200, 100) === null, R('ni con escalaY 0'));
  n.escalaY = 1;
  t.ok(E.enPunto(180, 90) === n, R('y al volver a valores buenos se toca otra vez'));

  /* La medida se guarda: cambiar el mismo objeto en sitio pide n.medir(). */
  const grupo = { partes: [[PA, 0, 0], [PB, 50, 0]] };
  const ng = E.nodo({ pieza: grupo, x: 100, y: 300 });
  const w0 = ng.caja().w;
  grupo.partes[1][1] = 300; E.pedir(); cuadro();
  t.cerca(ng.caja().w, w0, R('mover una parte en sitio no cambia la caja guardada'), 0.001);
  t.ok(typeof ng.medir === 'function' && ng.medir() === ng, R('n.medir() existe y devuelve el nodo'));
  t.cerca(ng.caja().w, w0 + 250, R('y tras n.medir() la caja es la nueva'), 0.001);
  grupo.partes = [[PA, 0, 0], [PB, 100, 0]]; ng.pieza = { partes: grupo.partes };
  t.cerca(ng.caja().w, w0 + 50, R('asignar otro objeto a n.pieza vuelve a medir solo'), 0.001);
  ng.quitar();
  const tamFijo = { w: 10, h: 10 };
  const nt = E.nodo({ x: 100, y: 300, tam: tamFijo, dibujar: () => {} });
  t.igual(nt.caja().w, 10, R('(un nodo con tam)'));
  tamFijo.w = 200;
  t.igual(nt.caja().w, 10, R('cambiar tam.w en sitio no cambia la caja guardada'));
  if (typeof nt.medir === 'function') nt.medir();
  t.igual(nt.caja().w, 200, R('y tras n.medir() sí'));
  nt.quitar();

  /* ---------- 8. Espejo ---------- */
  cuadro();
  t.igual(E.espejo.querySelectorAll('button').length, 0, R('un nodo sin nombre no tiene botón'));
  n.pon({ nombre: 'Casa', id: 'casa' }); chico.pon({ nombre: 'Gema', id: 'gema', arrastra: true }); cuadro();
  const bs = () => Array.prototype.slice.call(E.espejo.querySelectorAll('button.pp-espejo__b'));
  t.igual(bs().length, 2, R('un botón por nodo con toque y nombre'));
  t.ok(n.el && n.el.parentNode === E.espejo && chico.el, R('n.el es su botón'));
  t.igual([n.el.getAttribute('type'), n.el.getAttribute('data-nodo'), n.el.getAttribute('aria-label')], ['button', 'casa', 'Casa'], R('type, data-nodo y aria-label'));
  t.ok(pos(n.el) && Math.abs(pos(n.el)[0] - 150) <= TOL && Math.abs(pos(n.el)[1] - 70) <= TOL && Math.abs(tam(n.el)[0] - 100) <= TOL + 0.5 && Math.abs(tam(n.el)[1] - 60) <= TOL + 0.5, R('el botón está sobre la caja de toque, en px CSS'), [pos(n.el), tam(n.el)]);
  t.igual([pos(chico.el), tam(chico.el)], [[378, 278], [44, 44]], R('el botón de una pieza chica mide 44 × 44'));
  t.igual([chico.el.style.touchAction, n.el.style.touchAction], ['none', 'manipulation'], R('touch-action none si arrastra, manipulation si no'));
  t.ok(E.nodoDe(n.el) === n && E.nodoDe(doc.body) === null, R('nodoDe devuelve el nodo del botón, o null'));
  const antes = E.estado().escrituras, tr = chico.el.style.transform;
  E.pedir(); cuadro();
  t.igual(E.estado().escrituras, antes, R('si nada se movió, el espejo no escribe en la página'));
  n.x = 260; E.pedir(); cuadro();
  t.ok(Math.abs(pos(n.el)[0] - 210) <= TOL && chico.el.style.transform === tr && E.estado().escrituras === antes + 1, R('mueve solo el botón del nodo que se movió'), [pos(n.el), E.estado().escrituras - antes]);
  n.x = 200; n.nombre = 'Casa roja'; E.pedir(); cuadro();
  t.igual(n.el.getAttribute('aria-label'), 'Casa roja', R('el nombre accesible sigue al nodo'));
  n.visible = false; E.pedir(); cuadro();
  t.ok(n.el.hidden === true && chico.el.hidden === false, R('un nodo invisible oculta su botón'));
  n.visible = true; n.x = -400; E.pedir(); cuadro();
  t.ok(n.el.hidden === true, R('fuera del lienzo, el botón se oculta'));
  n.x = 5; E.pedir(); cuadro();
  t.ok(n.el.hidden === false && pos(n.el)[0] === 0 && Math.abs(tam(n.el)[0] - 55) <= TOL + 0.5, R('a medias fuera, el botón se recorta al lienzo'), [pos(n.el), tam(n.el)]);
  n.x = -40; E.pedir(); cuadro();
  t.igual([pos(n.el)[0], tam(n.el)[0]], [0, 44], R('y nunca queda de menos de 44 px'));
  n.x = 200; n.toque = false; E.pedir(); cuadro();
  t.ok(n.el === null && bs().length === 1, R('sin toque, el botón se quita'));
  n.toque = true; chico.nombre = ''; E.pedir(); cuadro();
  t.ok(chico.el === null && n.el && bs().length === 1, R('sin nombre, el botón se quita'));
  chico.nombre = 'Gema';

  /* Orden de tabulación: por n.orden y después por creación. */
  const t1 = E.nodo({ id: 't1', pieza: PA, x: 100, y: 350, toque: true, nombre: 'uno', orden: 2 });
  const t2 = E.nodo({ id: 't2', pieza: PA, x: 200, y: 350, toque: true, nombre: 'dos', orden: 1 });
  const t3 = E.nodo({ id: 't3', pieza: PA, x: 300, y: 350, toque: true, nombre: 'tres', orden: 1 });
  cuadro();
  t.igual(bs().map(x => x.getAttribute('data-nodo')), ['casa', 'gema', 't2', 't3', 't1'], R('el DOM va por orden y después por creación'));
  t.ok(bs().every(x => !x.hasAttribute('tabindex')), R('sin tabindex positivos'));
  t1.orden = -1; E.pedir(); cuadro();
  t.igual(bs().map(x => x.getAttribute('data-nodo')), ['t1', 'casa', 'gema', 't2', 't3'], R('cambiar n.orden reordena el DOM'));
  /* El botón de la pieza de más arriba queda encima. */
  t3.z = 50; E.pedir(); cuadro();
  t.ok(+t3.el.style.zIndex > +t2.el.style.zIndex && +t3.el.style.zIndex > +n.el.style.zIndex, R('el z-index de los botones sigue el orden de dibujo'));
  t1.quitar(); t2.quitar(); t3.quitar(); cuadro();
  t.igual(bs().length, 2, R('quitar un nodo quita su botón'));

  /* alFrente() cambia el dibujo, no la tabulación: tres nodos con el mismo orden. */
  const fa = E.nodo({ id: 'fa', pieza: PA, x: 500, y: 100, toque: true, nombre: 'fa' });
  const fb = E.nodo({ id: 'fb', pieza: PB, x: 560, y: 100, toque: true, nombre: 'fb' });
  const fc = E.nodo({ id: 'fc', pieza: PC, x: 620, y: 100, toque: true, nombre: 'fc' });
  const dom3 = () => bs().map(x => x.getAttribute('data-nodo')).filter(x => /^f[abc]$/.test(x)).join(' ');
  const dib3 = () => { banco.borrar(canvas); E.pedir(); cuadro(); return banco.dibujos(canvas).map(q => q.img === PA.lienzo ? 'a' : q.img === PB.lienzo ? 'b' : q.img === PC.lienzo ? 'c' : '').join(''); };
  cuadro();
  t.igual([dom3(), dib3()], ['fa fb fc', 'abc'], R('(tres nodos con el mismo orden: DOM y dibujo en orden de creación)'));
  fa.el.focus();
  fa.alFrente();
  t.igual(dib3(), 'bca', R('alFrente() lo dibuja encima'));
  t.igual(dom3(), 'fa fb fc', R('y no cambia el orden de tabulación del espejo'));
  t.ok(doc.activeElement === fa.el, R('ni le quita el foco'));
  fb.alFrente(); fa.alFrente(); E.pedir(); cuadro();
  t.igual(dom3(), 'fa fb fc', R('varios alFrente() seguidos tampoco'));
  fc.orden = -5; E.pedir(); cuadro();
  t.igual(dom3(), 'fc fa fb', R('n.orden sigue mandando después de alFrente()'));
  /* Escala 0: el botón se oculta, salvo que tenga el foco (una carta que pasa por 0 al voltearse). */
  fb.escalaX = 0; fa.escala = 0; E.pedir(); cuadro();
  t.ok(fb.el.hidden === true, R('con escalaX 0 el botón se oculta'));
  t.ok(fa.el.hidden === false && doc.activeElement === fa.el, R('pero si tiene el foco se queda y no lo pierde'));
  fb.escalaX = 1; fa.escala = 1; E.pedir(); cuadro();
  t.ok(fb.el.hidden === false && tam(fb.el)[0] >= 44, R('y vuelve al recuperar la escala'));
  fc.escala = NaN; E.pedir(); cuadro();
  t.ok(fc.el.hidden === true && b.errores.length === 0, R('con escala NaN el botón se oculta y nada revienta'), b.errores);
  fa.el.blur();
  fa.quitar(); fb.quitar(); fc.quitar(); cuadro();

  /* Un dibujar(ctx, n) que lanza no deja el cuadro a medias ni el espejo sin colocar. */
  const cuMalo = E.estado().cuadros;
  let buenos = 0;
  const malo = E.nodo({ x: 30, y: 30, dibujar: () => { throw new Error('a propósito'); } });
  const tras = E.nodo({ id: 'tras', pieza: PA, x: 600, y: 300, toque: true, nombre: 'tras', dibujar: () => { buenos++; } });
  banco.borrar(canvas); cuadro();
  const lls = banco.llamadas(canvas).map(x => x[0]);
  t.igual(E.estado().cuadros, cuMalo + 1, R('con un dibujar que lanza, el cuadro se completa'));
  t.ok(!!tras.el && buenos === 1 && origen(canvas, PA).length === 1, R('los nodos de después se dibujan y tienen su botón'));
  t.igual(lls.filter(x => x === 'save').length, lls.filter(x => x === 'restore').length, R('y no queda un save sin restore'));
  t.igual(b.errores.length, 1, R('el error se avisa en la consola'));
  E.pedir(); cuadro(); E.pedir(); cuadro();
  t.igual([b.errores.length, E.estado().cuadros, buenos], [1, cuMalo + 3, 3], R('una sola vez por nodo, y la escena sigue dibujando'));
  b.errores.length = 0;
  malo.quitar(); tras.quitar(); cuadro();

  /* ---------- 9. Anclas ---------- */
  const globo = doc.createElement('div');
  const soltar = E.ancla(n, globo, { lado: 'arriba' });
  t.ok(globo.parentNode === E.el && /pp-ancla/.test(globo.className), R('ancla() mete el elemento en la escena'));
  t.ok(pos(globo) && Math.abs(pos(globo)[0] - 200) <= TOL && Math.abs(pos(globo)[1] - 70) <= TOL && /translate\(-50%,\s*-100%\)/.test(globo.style.transform), R('queda pegado arriba del nodo'), globo.style.transform);
  n.y = 200; E.pedir(); cuadro();
  t.ok(Math.abs(pos(globo)[1] - 170) <= TOL, R('y lo sigue cuando el nodo se mueve'), globo.style.transform);
  E.camara.x = 50; E.pedir(); cuadro();
  t.ok(Math.abs(pos(globo)[0] - 150) <= TOL, R('y cuando se mueve la cámara'), globo.style.transform);
  E.camara.x = 0;
  soltar();
  t.ok(globo.parentNode === null, R('soltar la quita'));
  n.y = 100; E.pedir(); cuadro();
  t.ok(Math.abs(pos(globo)[1] - 170) <= TOL, R('y deja de seguir al nodo'));
  const marca = doc.createElement('span'), soltar2 = E.ancla({ x: 40, y: 30 }, marca);
  t.igual(pos(marca), [40, 30], R('ancla sobre un punto'));
  soltar2(true);
  t.ok(marca.parentNode === E.el, R('soltar(true) deja el elemento'));
  t.ok(typeof E.ancla(null, marca) === 'function' && typeof E.ancla(n, null) === 'function', R('ancla sin nodo o sin elemento no revienta'));
  const pasajero = E.nodo({ pieza: PA, x: 500, y: 300 }), aviso = doc.createElement('i');
  const soltar3 = E.ancla(pasajero, aviso, { lado: 'derecha' });
  const trAviso = aviso.style.transform;
  pasajero.quitar(); E.camara.x = 30; E.pedir(); cuadro(); E.camara.x = 0;
  t.ok(aviso.style.transform === trAviso && b.errores.length === 0, R('si el nodo se quita, su ancla se suelta sola'), b.errores);
  t.ok(aviso.parentNode === E.el, R('y su elemento se queda donde estaba'));
  soltar3();
  t.ok(aviso.parentNode === null, R('soltar() lo saca aunque el ancla ya se hubiera soltado sola'));
  E.el.appendChild(aviso); soltar3();
  t.ok(aviso.parentNode === E.el && b.errores.length === 0, R('una segunda llamada a soltar() ya no hace nada'), b.errores);
  E.el.removeChild(aviso);
  const pasajero2 = E.nodo({ pieza: PA, x: 500, y: 300 }), aviso2 = doc.createElement('i'), soltar4 = E.ancla(pasajero2, aviso2);
  pasajero2.quitar(); E.pedir(); cuadro(); soltar4(true);
  t.ok(aviso2.parentNode === E.el, R('soltar(true) tras quitar el nodo deja el elemento'));
  E.el.removeChild(aviso2);

  /* dibujarYa y nombrar */
  const cy = E.estado().cuadros;
  n.x = 210; E.pedir(); E.dibujarYa();
  t.igual(E.estado().cuadros, cy + 1, R('dibujarYa() dibuja sin esperar al reloj'));
  E.dibujarYa();
  t.igual(E.estado().cuadros, cy + 1, R('y no dibuja si no hay nada pendiente'));
  n.x = 200; E.pedir(); cuadro();
  E.nombrar('Otro nombre');
  t.igual(canvas.getAttribute('aria-label'), 'Otro nombre', R('nombrar() cambia el nombre del lienzo'));
  E.nombrar('');
  t.igual([canvas.getAttribute('role'), canvas.hasAttribute('aria-label')], ['presentation', false], R('nombrar() sin texto deja de anunciarlo'));

  /* ---------- 10. Tamaño ---------- */
  let avisos = 0;
  const noAvisar = E.alCambiarTamano(() => { avisos++; });
  banco.rect(cont, 10, 20, 400, 700);
  obs.avisar();
  t.igual(canvas.width, 1600, R('el cambio de tamaño espera al cuadro siguiente'));
  cuadro();
  t.igual([canvas.width, canvas.height, E.escalaCss, avisos], [800, 450, 0.5, 1], R('ResizeObserver reajusta el lienzo y avisa'));
  t.igual(E.vertical, true, R('contenedor 400 × 700 es vertical'));
  t.igual(tableros, 2, R('el fondo se rehace al cambiar de tamaño'));
  t.igual([pos(chico.el), tam(chico.el)], [[178, 128], [44, 44]], R('en un lienzo a la mitad, el botón chico sigue en 44 px'));
  c = E.cajaToque(chico);
  t.igual([c.w, c.h], [88, 88], R('y su caja lógica crece al doble'));
  t.ok(Math.abs(tam(n.el)[0] - 50) <= TOL && tam(n.el)[1] === 44, R('la pieza de 100 × 60 queda en 50 × 44 px'), tam(n.el));
  p = E.aLienzo(10 + 200, 20 + 112.5);
  t.igual([p.x, p.y], [400, 225], R('aLienzo usa la escala nueva'));
  w.devicePixelRatio = 1; E.pedir(); cuadro();
  t.igual([canvas.width, avisos], [400, 2], R('si cambia devicePixelRatio, se reajusta al dibujar'));
  w.devicePixelRatio = 2; PP.ajustes.dprMax = 1; E.pedir(); cuadro();
  t.igual(canvas.width, 400, R('respeta PP.ajustes.dprMax'));
  PP.ajustes.dprMax = 3; E.pedir(); cuadro();
  t.igual(canvas.width, 800, R('y vuelve'));
  const a0 = avisos;
  t.ok(E.reajustar({ ancho: 450, alto: 800 }) === E, R('reajustar() devuelve la escena'));
  t.igual([E.ancho, E.alto, canvas.width, canvas.height, avisos - a0], [450, 800, 800, 1422, 1], R('reajustar cambia el tamaño lógico y avisa'));
  t.cerca(E.escalaCss, 400 / 450, R('con su escala nueva'), 1e-9);
  E.reajustar({ ancho: -5, alto: 0 });
  t.igual([E.ancho, E.alto], [450, 800], R('un tamaño lógico inválido se ignora'));
  noAvisar(); E.reajustar({ ancho: 800, alto: 450 });
  t.igual(avisos - a0, 1, R('la función que devuelve alCambiarTamano deja de avisar'));
  banco.rect(cont, 10, 20, 800, 600); w.dispatchEvent(new w.Event('resize')); cuadro();
  t.igual(canvas.width, 1600, R('también atiende el resize de la ventana'));

  /* ---------- 11. Dos escenas y destruir ---------- */
  const cont2 = doc.createElement('div'); doc.body.appendChild(cont2); banco.rect(cont2, 0, 700, 300, 300);
  const E2 = PP.escena(cont2, { ancho: 300, alto: 300, fondo: false, espejo: false });
  const m2 = E2.nodo({ pieza: PA, x: 150, y: 150, toque: true, nombre: 'otra' });
  cuadro();
  t.igual(doc.querySelectorAll('style#pp-escena-css').length, 1, R('dos escenas comparten un solo CSS'));
  t.ok(E2.espejo === null && m2.el === null && !cont2.querySelector('.pp-espejo'), R('espejo: false no crea botones'));
  t.igual(E2.lienzo.getAttribute('role'), 'presentation', R('sin nombre, el canvas no se anuncia'));
  t.igual(banco.dibujos(E2.lienzo).length, 1, R('fondo: false no pinta fondo'));
  const c1 = E.estado().cuadros, c2 = E2.estado().cuadros;
  E2.pedir(); cuadro();
  t.igual([E.estado().cuadros - c1, E2.estado().cuadros - c2], [0, 1], R('cada escena dibuja solo lo suyo'));
  t.ok(E2.enPunto(150, 150) === m2 && E.enPunto(150, 150) !== m2, R('y cada una toca solo sus nodos'));
  const sus = PP.reloj.suscritos(), vivos = obs.vivos.filter(o => o.vivo).length;
  E2.destruir();
  t.ok(!cont2.querySelector('canvas') && m2.escena === null, R('destruir() quita el lienzo y suelta los nodos'));
  t.igual([PP.reloj.suscritos(), obs.vivos.filter(o => o.vivo).length], [sus - 1, vivos - 1], R('y quita su suscripción y su observador'));
  t.ok(E2.nodo({ pieza: PA }) === null && E2.enPunto(150, 150) === null, R('una escena destruida no acepta nodos'));
  E2.pedir(); E2.reajustar(); E2.destruir(); cuadro();
  t.ok(b.errores.length === 0 && E2.estado().cuadros === c2 + 1, R('y sus funciones ya no hacen nada'), b.errores);
  E.vaciar();
  t.igual([E.estado().nodos, E.espejo.querySelectorAll('button').length], [0, 0], R('vaciar() quita todos los nodos y botones'));
  E.destruir();
  t.ok(cont.children.length === 0 && b.errores.length === 0, R('la primera escena también se va entera'), b.errores);
  PP.tablero = tablero;

  /* ---------- 12. Fondo de color, ajuste «contener» y calidad ---------- */
  const calidad = { subs: [], quitados: 0 };
  PP.calidad = { alCambiar(fn) { calidad.subs.push(fn); return () => { calidad.quitados++; }; } };
  banco.rect(cont, 0, 0, 800, 300);
  const E3 = PP.escena(cont, { fondo: '#123456', ajuste: 'contener', nombre: 'x' });
  cuadro();
  t.ok(banco.llamadas(E3.lienzo).some(x => x[0] === 'fillRect' && x[1][2] === E3.lienzo.width && x[1][3] === E3.lienzo.height) && banco.dibujos(E3.lienzo).length === 0, R('fondo de color: un fillRect y ningún mapa de bits'));
  t.cerca(E3.escalaCss, 300 / 450, R('ajuste contener cabe también en el alto'), 1e-9);
  t.igual(calidad.subs.length, 1, R('se suscribe a PP.calidad.alCambiar si existe'));
  const an0 = E3.lienzo.width, cu0 = E3.estado().cuadros;
  PP.ajustes.dprMax = 1; calidad.subs.forEach(f => f()); cuadro();
  t.ok(an0 === 1067 && E3.lienzo.width === 533 && E3.estado().cuadros === cu0 + 1, R('un cambio de calidad reajusta y redibuja'), [an0, E3.lienzo.width]);
  PP.ajustes.dprMax = 3;
  E3.destruir();
  t.igual(calidad.quitados, 1, R('al destruir se da de baja de la calidad'));
  b.cerrar();
}

suite('propio');
suite('nucleo');

/* Sin ResizeObserver ni matchMedia: se apoya en el resize de la ventana. */
(function () {
  const b = banco.cargar(MODULOS, { dpr: 1, antes: w => { w.matchMedia = undefined; } });
  const cont = b.doc.getElementById('banco'); banco.rect(cont, 0, 0, 600, 400);
  const E = b.PP.escena(cont, {});
  b.PP.reloj.avanzar(16.67);
  t.igual(E.lienzo.width, 600, 'sin ResizeObserver ni matchMedia, la escena se crea igual');
  banco.rect(cont, 0, 0, 300, 400); b.w.dispatchEvent(new b.w.Event('resize')); b.PP.reloj.avanzar(16.67);
  t.igual([E.lienzo.width, b.errores.length], [300, 0], 'y se reajusta con el resize de la ventana');
  /* Contenedor sin tamaño (oculto): escala 1 y sin errores. */
  const oculto = b.doc.createElement('div'); b.doc.body.appendChild(oculto);
  const E0 = b.PP.escena(oculto, {});
  b.PP.reloj.avanzar(16.67);
  t.igual([E0.escalaCss, E0.lienzo.width, b.errores.length], [1, 800, 0], 'un contenedor sin tamaño no revienta');
  b.cerrar();
})();

/* Medir no saca la escena del flujo en 'ancho' (si lo hiciera, una página desplazada saltaría), y E.vertical
   sale de comparar el alto del contenedor con el de la escena. */
(function () {
  const b = banco.cargar(MODULOS, { dpr: 1 });
  const PP = b.PP, w = b.w, cont = b.doc.getElementById('banco'); banco.rect(cont, 0, 0, 800, 600);
  const E = PP.escena(cont, {});
  PP.reloj.avanzar(16.67);
  const escritos = [];
  Object.defineProperty(E.el.style, 'position', { configurable: true, get: () => '', set: v => { escritos.push(v); } });
  E.reajustar();
  banco.rect(cont, 0, 0, 400, 600); w.dispatchEvent(new w.Event('resize')); PP.reloj.avanzar(16.67);
  t.igual(escritos, [], "en 'ancho', medir no cambia position (no saca la escena del flujo)");
  t.igual([E.lienzo.width, E.escalaCss, E.vertical], [400, 0.5, true], 'y aun así se reajusta y sabe que el contenedor es vertical');
  /* El alto del contenedor es el de la escena (se lo da ella): manda la ventana. */
  Object.defineProperty(E.el, 'offsetHeight', { configurable: true, get: () => 225 });
  banco.rect(cont, 0, 0, 400, 225); w.innerWidth = 1024; w.innerHeight = 768; E.reajustar();
  t.igual(E.vertical, false, 'si el alto del contenedor es el de la escena, manda la ventana (horizontal)');
  w.innerWidth = 390; w.innerHeight = 844; E.reajustar();
  t.igual(E.vertical, true, 'y con la ventana vertical, vertical');
  banco.rect(cont, 0, 0, 400, 300); E.reajustar();
  t.igual(E.vertical, false, 'un contenedor con alto propio menor que su ancho no es vertical, diga lo que diga la ventana');
  banco.rect(cont, 0, 0, 400, 700); w.innerWidth = 1024; w.innerHeight = 768; E.reajustar();
  t.igual(E.vertical, true, 'y uno más alto que ancho sí lo es');
  /* 'contener' sí necesita el alto propio: ahí se conserva el truco, y deja position como estaba. */
  const cont2 = b.doc.createElement('div'); b.doc.body.appendChild(cont2); banco.rect(cont2, 0, 0, 800, 300);
  const E2 = PP.escena(cont2, { ajuste: 'contener' });
  t.ok(Math.abs(E2.escalaCss - 300 / 450) < 1e-9 && E2.el.style.position === '' && b.errores.length === 0, "'contener' sigue cabiendo en el alto y no deja position puesta", [E2.escalaCss, E2.el.style.position, b.errores]);
  b.cerrar();
})();

/* Ancestro escalado (transform: scale(0.5) o zoom: 0.5): el maquetado mide 400 px y la pantalla 200. */
(function () {
  const b = banco.cargar(MODULOS, { dpr: 1 });
  const PP = b.PP, cont = b.doc.getElementById('banco');
  const caja = (x, y, an, al) => ({ x, y, left: x, top: y, width: an, height: al, right: x + an, bottom: y + al });
  banco.rect(cont, 0, 0, 400, 225);                                  /* clientWidth y clientHeight: maquetado */
  cont.getBoundingClientRect = () => caja(20, 10, 200, 112.5);       /* lo que se ve en pantalla */
  const E = PP.escena(cont, { fondo: false });
  E.lienzo.getBoundingClientRect = () => caja(20, 10, 200, 112.5);
  t.igual([E.escalaCss, E.lienzo.style.height, E.lienzo.width, E.lienzo.height], [0.5, '225px', 400, 225], 'con un ancestro escalado, el lienzo se mide en px de maquetado y guarda su proporción');
  E.reajustar();
  t.igual([E.escalaCss, E.escalaAncestro], [0.5, 0.5], 'E.escalaAncestro es px de pantalla por px de maquetado');
  const pz = PP.pieza({ forma: PP.formas.rect(100, 60), recto: true, color: '#E07A3F', altura: 2 });
  const n = E.nodo({ pieza: pz, x: 400, y: 225, toque: true, nombre: 'pieza', tam: { w: 100, h: 60 } });
  PP.reloj.avanzar(16.67);
  const c = E.cajaToque(n);
  t.igual([c.x, c.y, c.w, c.h], [312, 137, 176, 176], 'la caja de toque crece hasta 44 px de pantalla (176 unidades con escala 0,25)');
  t.igual([pos(n.el), tam(n.el)], [[156, 68.5], [88, 88]], 'el botón va en px de maquetado, sobre la pieza: 88 px que en pantalla son 44');
  const p0 = E.aPantalla(c.x, c.y), p1 = E.aPantalla(c.x + c.w, c.y + c.h);
  t.igual([p0.x, p0.y, p1.x - p0.x, p1.y - p0.y], [20 + 78, 10 + 34.25, 44, 44], 'y aPantalla de esa caja da 44 × 44 px en pantalla');
  const q = E.aLienzo(20 + 100, 10 + 56.25);
  t.igual([q.x, q.y], [400, 225], 'aLienzo sigue usando la medida de pantalla');
  t.ok(E.enPunto(400 + 80, 225) === n && E.enPunto(400 + 95, 225) === null, 'enPunto usa la caja crecida');
  /* Sin escala (o con una diferencia de redondeo), el factor es 1 exacto. */
  cont.getBoundingClientRect = () => caja(20, 10, 400, 225);
  E.lienzo.getBoundingClientRect = () => caja(20, 10, 399.98, 224.99);
  E.reajustar(); PP.reloj.avanzar(16.67);
  t.igual([E.escalaAncestro, tam(n.el)], [1, [50, 44]], 'sin ancestro escalado el factor es 1 y el mínimo vuelve a 44 px');
  t.igual(b.errores.length, 0, 'sin errores con el ancestro escalado');
  b.cerrar();
})();

/* Opciones con tipo raro: tamaño lógico como cadena y fondo ''. */
(function () {
  const b = banco.cargar(MODULOS, { dpr: 1 });
  const PP = b.PP, doc = b.doc;
  const nuevo = (o, an, al) => { const d = doc.createElement('div'); doc.body.appendChild(d); banco.rect(d, 0, 0, an || 900, al || 300); return PP.escena(d, o); };
  const E = nuevo({ ancho: '900', alto: '300' });
  t.igual([E.ancho, E.alto, typeof E.ancho, E.ancho + 10], [900, 300, 'number', 910], 'ancho y alto como cadena se convierten a número');
  E.reajustar({ ancho: '450', alto: '150' });
  t.igual([E.ancho, E.alto, typeof E.alto, E.escalaCss], [450, 150, 'number', 2], 'también en reajustar()');
  E.reajustar({ ancho: 'ancho', alto: Infinity });
  t.igual([E.ancho, E.alto], [450, 150], 'y lo que no es un número mayor que 0 se ignora');
  const E1 = nuevo({ ancho: true, alto: {} }), E2 = nuevo({ ancho: NaN, alto: '-3' });
  t.igual([E1.ancho, E1.alto, E2.ancho, E2.alto], [800, 450, 800, 450], 'un tamaño que no es número ni cadena deja el de por defecto');
  const E3 = nuevo({ fondo: '' });
  PP.reloj.avanzar(16.67);
  t.ok(banco.llamadas(E3.lienzo).filter(x => x[0] === 'fillRect').length === 0 && banco.dibujos(E3.lienzo).length === 1, "fondo '' es «sin fondo dado»: tablero, no un color inválido", banco.llamadas(E3.lienzo).map(x => x[0]));
  t.igual(b.errores.length, 0, 'sin errores con opciones raras');
  b.cerrar();
})();

/* Sin Canvas: PP.escena devuelve null y no toca la página. */
(function () {
  const s = banco.cargar(MODULOS, { sinCanvas: true });
  const cont = s.doc.getElementById('banco');
  t.ok(s.PP.escena(cont, {}) === null && cont.children.length === 0 && s.errores.length === 0, 'sin Canvas, escena() devuelve null y no deja nada en la página', s.errores);
  s.cerrar();
})();

/* Con la animación del motor (si anim.js ya está y carga bien): animar un nodo dibuja mientras dura y después la escena duerme. */
(function () {
  const fs = require('fs'), path = require('path');
  if (!fs.existsSync(path.join(banco.PAPEL, 'anim.js'))) { console.log('  (sin anim.js: se salta la prueba con animación)'); return; }
  const b = banco.cargar(['papel.js', 'piezas.js', 'reloj.js', 'anim.js', 'escena.js']);
  const PP = b.PP;
  if (b.errores.length || !PP.anim || typeof PP.anim.a !== 'function') { console.log('  (anim.js no cargó bien: se salta la prueba con animación)'); b.cerrar(); return; }
  const cont = b.doc.getElementById('banco'); banco.rect(cont, 0, 0, 800, 450);
  const E = PP.escena(cont, {}), pz = PP.pieza({ forma: PP.formas.rect(60, 60), recto: true, color: '#E07A3F' });
  const n = E.nodo({ pieza: pz, x: 100, y: 100, toque: true, nombre: 'pieza' });
  PP.reloj.avanzar(16.67);
  const c0 = E.estado().cuadros;
  PP.anim.a(n, { x: 300 }, { ms: 200 });
  PP.reloj.avanzar(100);
  const medio = n.x, cMedio = E.estado().cuadros;
  PP.reloj.avanzar(300);
  const cFin = E.estado().cuadros;
  banco.borrar(E.lienzo); PP.reloj.avanzar(300);
  t.ok(medio > 100 && medio < 300 && cMedio > c0 + 2, 'con PP.anim, la escena dibuja cada cuadro de la animación', [medio, cMedio - c0]);
  t.ok(n.x === 300 && E.estado().cuadros === cFin && banco.dibujos(E.lienzo).length === 0, 'y al terminar se duerme', [n.x, E.estado().cuadros - cFin]);
  const m = /translate\(([-\d.]+)px/.exec(n.el.style.transform);
  t.ok(m && Math.abs(+m[1] - 270) < 0.6, 'el botón del espejo termina donde terminó la pieza', n.el.style.transform);
  b.cerrar();
})();

/* La letra carga tarde: el núcleo repinta las piezas con texto y la escena vuelve a medir y se redibuja sola (PP.alLetra). */
(function () {
  const f = { cargada: false, oyentes: {} };
  const b = banco.cargar(MODULOS, { dpr: 1, antes: w => {
    w.document.fonts = {
      check() { return f.cargada; },
      load() { return new w.Promise(() => {}); },
      addEventListener(tipo, fn) { (f.oyentes[tipo] = f.oyentes[tipo] || []).push(fn); }
    };
  } });
  const PP = b.PP, C = PP.catalogo;
  if (typeof PP.alLetra !== 'function') { t.ok(false, 'letra: el núcleo trae PP.alLetra'); b.cerrar(); return; }
  /* Se espía alLetra para ver que la escena se suscribe y que al destruirse se da de baja. */
  const alLetraReal = PP.alLetra; let subs = 0, bajas = 0;
  PP.alLetra = fn => { subs++; const q = alLetraReal(fn); return () => { bajas++; q(); }; };
  const cont = b.doc.getElementById('banco'); banco.rect(cont, 0, 0, 800, 450);
  const E = PP.escena(cont, {});
  PP.alLetra = alLetraReal;
  t.igual(subs, 1, 'letra: la escena escucha PP.alLetra');
  const num = C.numero({ valor: 8 }), lien0 = num.lienzo;
  const n = E.nodo({ pieza: num, x: 200, y: 200 }), sinPieza = E.nodo({ x: 10, y: 10, dibujar: () => {} });
  PP.reloj.avanzar(16.67); PP.reloj.avanzar(200);
  const c0 = E.estado().cuadros;
  let medidos = 0, medidosSin = 0;
  const medirReal = n.medir; n.medir = function () { medidos++; return medirReal.apply(this, arguments); };
  sinPieza.medir = function () { medidosSin++; return medirReal.apply(this, arguments); };
  f.cargada = true; (f.oyentes.loadingdone || []).forEach(fn => fn({ type: 'loadingdone' }));
  t.ok(num.lienzo !== lien0, 'letra: (el núcleo rehízo el número)');
  PP.reloj.avanzar(16.67);
  t.ok(medidos === 1 && medidosSin === 0, 'al cargar la letra, la escena vuelve a medir los nodos con pieza', [medidos, medidosSin]);
  t.igual(E.estado().cuadros, c0 + 1, 'y dibuja un cuadro sin que nadie lo pida');
  const d = banco.dibujos(E.lienzo).filter(q => q.img === num.lienzo);
  t.igual(d.length, 1, 'con el lienzo nuevo del número');
  PP.reloj.avanzar(200);
  t.igual(E.estado().cuadros, c0 + 1, 'y después se vuelve a dormir');
  E.destruir();
  t.ok(bajas === 1 && b.errores.length === 0, 'al destruir, la escena deja de escuchar la letra', [bajas, b.errores]);
  b.cerrar();
})();

/* Sin reloj cargado, tampoco revienta. */
(function () {
  const s = banco.cargar(['papel.js', 'escena.js']);
  t.ok(s.errores.length === 0 && s.PP.escena(s.doc.getElementById('banco'), {}) === null, 'sin reloj, escena() devuelve null', s.errores);
  s.cerrar();
})();

t.fin();
