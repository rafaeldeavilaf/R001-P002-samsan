/* Pruebas de assets/papel/titere.js (contrato: docs/motor-papel.md, 3.8).
   USO: node tools/verify_papel.js titere                 las pruebas y, después, el control negativo
        node tools/papel/prueba_titere.js --control       solo el control negativo
        TITERE_SIN_CONTROL=1 node tools/papel/prueba_titere.js   solo las pruebas

   Control negativo: MUTACIONES es una lista de copias de titere.js rotas a propósito, un cambio cada una.
   Cada copia se prueba con este mismo archivo (TITERE_ARCHIVO=<copia>) y TIENE que salir con fallas.
   Si una copia rota pasa en verde, a las pruebas les falta cubrir ese camino y el control falla.
   Las copias se escriben en _local/papel/ con el prefijo titere_control_ y se borran al terminar. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('titere');
const TITERE = process.env.TITERE_ARCHIVO ? path.resolve(process.env.TITERE_ARCHIVO) : 'titere.js';
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', TITERE];

/* [nombre, texto de titere.js (tiene que aparecer una sola vez), texto que lo reemplaza] */
const MUTACIONES = [
  ['la sombra gira con el hueso (sin pasar el corrimiento por la inversa)', 'h._lx + (h._md * ox - h._mc * oy) / det, h._ly + (h._ma * oy - h._mb * ox) / det', 'h._lx + ox, h._ly + oy'],
  ['el hijo no gira con su padre', 'h._me = p._ma * tx + p._mc * ty + p._me; h._mf = p._mb * tx + p._md * ty + p._mf;', 'h._me = tx + p._me; h._mf = ty + p._mf;'],
  ['el orden z al revés', 'porZ[j].z > h.z || ', 'porZ[j].z < h.z || '],
  ['los ciclos arrancan con movimiento reducido', 'if (!c || !vivo() || reducido() || !PP.reloj', 'if (!c || !vivo() || !PP.reloj'],
  ['el ciclo sigue cuando le quitan el nodo', 'if (!vivo()) {                                     /* le quitaron el nodo o la escena: se apaga solo */', 'if (false) {'],
  ['sombrasVivas en false no se respeta', 'var vivas = PP.ajustes.sombrasVivas !== false, A = ctx.globalAlpha', 'var vivas = true, A = ctx.globalAlpha'],
  ['la cabeza del muñeco corrida 2 px', "cabeza:    { padre: 'torso', x: 2, y: -82,", "cabeza:    { padre: 'torso', x: 2, y: -80,"],
  ['la pose no corta el ciclo principal', 'if (cic) cic = null;                               /* la pose manda sobre el ciclo principal */', ''],
  ['la caja no mira las poses', 'ponerPose(q); extender();\n', 'ponerPose(q);\n'],
  ['volteado usa la sombra horneada', 'if (ex < 0 || ey < 0) v = 1;', 'if (false) v = 1;'],
  ['las capas no se precalientan al crear el nodo', 'calentar();                                        /* las capas, antes del primer cuadro */', ''],
  ['destruir deja el nodo en la escena', "if (n.escena && typeof n.quitar === 'function') n.quitar();", ''],
  ['el «no» dura 3 segundos', "niega: { ondas: [{ hueso: 'cuerpo', x: 7, ms: 300,", "niega: { ondas: [{ hueso: 'cuerpo', x: 7, ms: 3000,"],
  ['otro alfa de sombra', 'var ALFA_SOMBRA = 0.46;', 'var ALFA_SOMBRA = 0.8;'],
  ['un gesto mueve los demás huesos', 'solo = o.solo === true || (Array.isArray(q.ondas) && !nombraHuesos(q));', 'solo = o.solo === true;'],
  ['la z de una pose baja antes de llegar', 'if (vz >= h.z) h.z = vz; else (bajan || (bajan = [])).push(h, vz);', 'h.z = vz;'],
  ['señala no mira si el nodo está volteado', 'if (t && t.espejado()) izq = !izq;', ''],
  ['respira despega los pies', 'H.piernaIzq.dy += 1.6 * s; H.piernaDer.dy += 1.6 * s;', ''],
  /* Regresiones de la revisión */
  ['mirar toma la magnitud del valor a mitad del volteo', 'v = magX;\n', 'v = nodo.escalaX < 0 ? -nodo.escalaX : nodo.escalaX; if (!v) v = 1;\n'],
  ['espejado lee el escalaX que se ve a mitad del volteo', 'if (!vivo() || (giro && giro.activa) || !esNum(nodo.escalaX)', 'if (!vivo() || !esNum(nodo.escalaX)'],
  ['mirar no toma la magnitud del nodo cuando está quieto', 'if (!(giro && giro.activa) && esNum(nodo.escalaX) && nodo.escalaX) magX =', 'if (false) magX ='],
  ['el nodo nuevo no toma el lado de su escalaX', 'else if (esNum(op.escalaX) && op.escalaX) lado = op.escalaX < 0 ? -1 : 1;', ''],
  ['alCalidad rehace también los títeres muertos', 'if (!lista[i]._olvidar()) lista[i].refrescar();', 'lista[i].refrescar();'],
  ['_olvidar no saca de la lista de calidad', '      conNodoQuita(T);\n      return true;', '      return true;'],
  ['el ambiente pide un cuadro en cada vuelta del reloj', 'if (cic || ambienteMovio()) pedir();', 'pedir();'],
  ['el ambiente no pide cuadros', 'if (cic || ambienteMovio()) pedir();', 'if (cic) pedir();'],
  ['el ambiente no mira la escala del nodo', 'if (nodo && esNum(nodo.escala)) k *=', 'if (false) k *='],
  ['los gestos sueltos no podan sus vaivenes','if (!solo) cortarOndas(); else podarOndas();', 'if (!solo) cortarOndas();']
];

const cerca = (a, b, m) => Math.abs(a - b) <= (m === undefined ? 0.01 : m);
const par = (p, x, y, m) => !!p && cerca(p[0], x, m) && cerca(p[1], y, m);

function main() {
  const b = banco.cargar(MODULOS, { dpr: 2 });
  const PP = b.PP, doc = b.doc, C = PP.catalogo, A = PP.anim;
  t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
  t.ok(typeof PP.titere === 'function' && PP.titeres && typeof PP.titeres.muneco === 'function' && typeof PP.titeres.simple === 'function', 'PP.titere, PP.titeres.muneco y PP.titeres.simple existen');
  if (typeof PP.titere !== 'function') return;
  PP.ajustes.aplanar = false;
  const cont = doc.getElementById('banco');
  banco.rect(cont, 0, 0, 800, 600);
  const E = PP.escena(cont, { ancho: 800, alto: 450, nombre: 'Banco' });
  const K = 2;                                   /* px del lienzo por unidad lógica: 800 px de ancho, dpr 2 */
  const cuadro = () => PP.reloj.avanzar(16.67);
  const correr = ms => PP.reloj.avanzar(ms);
  const fresco = () => { banco.borrar(E.lienzo); E.pedir(); cuadro(); return banco.dibujos(E.lienzo); };
  const pieza = (an, al, color, altura) => PP.pieza({ forma: PP.formas.rect(an, al), recto: true, color, altura: altura || 3 });
  /* Dónde cae en el lienzo el origen de una pieza (o de sus capas, que comparten origen) en un dibujo. */
  const origen = (d, pz) => d ? banco.punto(d, d.x + pz.ox, d.y + pz.oy) : null;
  const de = (lista, img) => lista.filter(d => d.img === img);

  /* ===== 1. Definiciones malas y buenas ===== */
  const PA = pieza(60, 40, '#AA3333'), PB = pieza(30, 50, '#33AA33'), PC2 = pieza(20, 20, '#3333AA', 1);
  t.ok(PP.titere() === null && PP.titere({}) === null && PP.titere({ huesos: {} }) === null, 'sin definición, sin huesos o con huesos vacíos devuelve null');
  t.ok(PP.titere({ huesos: { a: { padre: 'nadie' } } }) === null, 'un padre que no existe devuelve null');
  t.ok(PP.titere({ huesos: { a: { padre: 'a' } } }) === null, 'un hueso que es su propio padre devuelve null');
  t.ok(PP.titere({ huesos: { a: { padre: 'b' }, b: { padre: 'a' } } }) === null, 'padres en círculo devuelven null');
  t.ok(PP.titere({ huesos: { a: 7 } }) === null, 'un hueso que no es un objeto devuelve null');
  const def2 = () => ({
    huesos: {
      a: { x: 10, y: 20, pieza: PA, z: 1 },
      b: { padre: 'a', x: 30, y: 0, pieza: PB, px: 5, py: -10, z: 2 },
      c: { padre: 'b', x: 0, y: 40, pieza: PC2, z: 3, suelo: false }
    },
    poses: { arriba: { a: 1.2, b: { angulo: -0.4, x: 3, y: -6, escala: 1.1 } }, alta: { b: { angulo: 0.2, z: 0 } } },
    ciclos: { vaiven: { ms: 400, cuadros: [{ a: 0.5 }, { a: -0.5 }] }, falla: { ms: 100, cuadros: function () { throw new Error('ciclo roto a propósito'); } },
      mece: { ms: 200, ambiente: true, cuadros: [{ a: 0.1 }, { a: { angulo: -0.1, y: 4 } }] } }
  });
  const T2 = PP.titere(def2());
  t.ok(T2 && ['nodo', 'pose', 'ciclo', 'parar', 'mirar', 'hueso', 'destruir', 'tareas', 'refrescar', 'estado', 'espejado', 'medir'].every(k => typeof T2[k] === 'function'), 'PP.titere devuelve un títere con sus métodos');
  t.ok(T2.hueso('a') && T2.hueso('a').angulo === 0 && T2.hueso('a').escala === 1 && T2.hueso('nadie') === null, 't.hueso da el objeto del hueso, o null si no existe');
  t.ok(T2.nodo(null) === null && T2.nodo({}) === null, 't.nodo sin escena devuelve null');
  t.ok(T2.ciclo('vaiven') === false, 'un ciclo no arranca sin nodo');
  /* Sin nodo todavía, una pose se anima igual (no hay escena que redibujar). */
  let m0 = T2.pose('arriba', { ms: 100 });
  PP.reloj.avanzar(50);
  const aMedias = T2.hueso('a').angulo;
  PP.reloj.avanzar(100);
  t.ok(aMedias > 0 && aMedias < 1.3 && cerca(T2.hueso('a').angulo, 1.2, 1e-9) && m0.completa === true, 'sin nodo, una pose se anima y llega', [aMedias, T2.hueso('a').angulo]);
  T2.pose('quieto', { ms: 0 }); PP.reloj.avanzar(40);

  /* ===== 2. Geometría: cadena de transformaciones, con la pieza tal cual (sombrasVivas en false) ===== */
  PP.ajustes.sombrasVivas = false;
  const n2 = T2.nodo(E, { x: 100, y: 100, toque: true, nombre: 'Puppet' });
  t.ok(n2 && typeof n2.dibujar === 'function' && n2.titere === T2 && n2.tam === T2.tam, 't.nodo devuelve un nodo con dibujar propio, n.titere y n.tam');
  t.ok(T2.hueso('a').escena === E, 'los huesos llevan .escena para que PP.anim pida el redibujo');
  t.ok(!PA._capas && !PB._capas, 'sin sombras vivas no se hacen capas al crear el nodo');
  let d = fresco();
  t.ok(de(d, PA.lienzo).length === 1 && de(d, PB.lienzo).length === 1 && de(d, PC2.lienzo).length === 1, 'sin sombras vivas: una copia por hueso, de la pieza tal cual', d.length);
  t.ok(par(origen(de(d, PA.lienzo)[0], PA), 110 * K, 120 * K), 'el hueso raíz cae en el origen del nodo más su pivote', origen(de(d, PA.lienzo)[0], PA));
  t.ok(par(origen(de(d, PB.lienzo)[0], PB), 135 * K, 130 * K), 'el hijo cae en el pivote del padre más el suyo, menos (px, py)', origen(de(d, PB.lienzo)[0], PB));
  t.ok(par(origen(de(d, PC2.lienzo)[0], PC2), 140 * K, 160 * K), 'el nieto encadena los dos pivotes', origen(de(d, PC2.lienzo)[0], PC2));
  let orden = d.filter(x => [PA.lienzo, PB.lienzo, PC2.lienzo].includes(x.img)).map(x => x.img === PA.lienzo ? 'a' : x.img === PB.lienzo ? 'b' : 'c').join('');
  t.igual(orden, 'abc', 'se dibuja en orden z');
  T2.hueso('a').z = 9;
  d = fresco();
  orden = d.filter(x => [PA.lienzo, PB.lienzo, PC2.lienzo].includes(x.img)).map(x => x.img === PA.lienzo ? 'a' : x.img === PB.lienzo ? 'b' : 'c').join('');
  t.igual(orden, 'bca', 'cambiar la z de un hueso cambia el orden de dibujo');
  T2.hueso('a').z = 1;
  /* El padre gira 90 grados: el hijo gira con él alrededor del pivote del padre. */
  T2.hueso('a').angulo = Math.PI / 2;
  d = fresco();
  t.ok(par(origen(de(d, PA.lienzo)[0], PA), 110 * K, 120 * K), 'girar un hueso no mueve su pivote');
  t.ok(par(origen(de(d, PB.lienzo)[0], PB), 100 * K, 145 * K), 'el hijo gira con el padre: su pieza cae donde toca', origen(de(d, PB.lienzo)[0], PB));
  let mB = (de(d, PB.lienzo)[0] || { m: [] }).m;
  t.ok(cerca(mB[0], 0, 1e-6) && cerca(mB[1], K) && cerca(mB[2], -K) && cerca(mB[3], 0, 1e-6), 'la matriz del hijo lleva el giro del padre', mB);
  /* Desplazamiento y escala del hueso. */
  T2.hueso('a').angulo = 0; T2.hueso('b').x = 7; T2.hueso('b').y = -3; T2.hueso('b').escala = 2;
  d = fresco();
  t.ok(par(origen(de(d, PB.lienzo)[0], PB), (147 - 10) * K, (117 + 20) * K), 'x, y y escala del hueso: el pivote se corre y la pieza crece desde él', origen(de(d, PB.lienzo)[0], PB));
  t.ok(par(origen(de(d, PC2.lienzo)[0], PC2), 147 * K, (117 + 80) * K), 'la escala de un hueso arrastra a sus hijos', origen(de(d, PC2.lienzo)[0], PC2));
  T2.hueso('b').x = 0; T2.hueso('b').y = 0; T2.hueso('b').escala = 1;
  /* El nodo escalado y girado: lo aplica la escena. */
  n2.escala = 2; n2.angulo = Math.PI / 2;
  d = fresco();
  t.ok(par(origen(de(d, PA.lienzo)[0], PA), (100 - 40) * K, (100 + 20) * K), 'la escala y el giro del nodo valen para todo el títere', origen(de(d, PA.lienzo)[0], PA));
  n2.escala = 1; n2.angulo = 0;
  let nombres = banco.llamadas(E.lienzo).map(x => x[0]);
  t.ok(nombres.filter(x => x === 'save').length === nombres.filter(x => x === 'restore').length, 'cada save tiene su restore');
  const PERMITIDAS = ['save', 'restore', 'transform', 'translate', 'rotate', 'scale', 'setTransform', 'drawImage', 'clearRect', 'fillRect'];
  t.ok(nombres.every(x => PERMITIDAS.includes(x)), 'en el cuadro solo se copia y se transforma', nombres.filter(x => !PERMITIDAS.includes(x)));

  /* ===== 3. Sombras vivas: derecho va la pieza horneada; girado, sombra en la pantalla y cara ===== */
  PP.ajustes.sombrasVivas = true;
  d = fresco();
  const cA = PP.capas(PA), cB = PP.capas(PB), cC = PP.capas(PC2);
  t.ok(cA && cA.cara && cA.sombra && cA.cara !== PA.lienzo, 'PP.capas da la cara y la sombra de una pieza');
  t.ok(de(d, PA.lienzo).length === 1 && de(d, cA.cara).length === 0 && de(d, cA.sombra).length === 0, 'un hueso derecho se copia con su pieza horneada (una copia)');
  T2.hueso('a').angulo = 2.6;                    /* 150 grados */
  d = fresco();
  let sA = de(d, cA.sombra)[0], fA = de(d, cA.cara)[0], sB = de(d, cB.sombra)[0], fB = de(d, cB.cara)[0], sC = de(d, cC.sombra)[0], fC = de(d, cC.cara)[0];
  t.ok(sA && fA && de(d, PA.lienzo).length === 0, 'un hueso girado 150 grados va con su capa de sombra y su cara, no con la pieza horneada');
  if (sA && fA && sB && fB && sC && fC) {
    const oA = origen(sA, cA), cAo = origen(fA, cA), oB = origen(sB, cB), cBo = origen(fB, cB), oC = origen(sC, cC), cCo = origen(fC, cC);
    t.ok(par([oA[0] - cAo[0], oA[1] - cAo[1]], 3 * K, 5 * K, 0.02), 'la sombra de un hueso girado cae 3 y 5 px abajo a la derecha EN LA PANTALLA', [oA[0] - cAo[0], oA[1] - cAo[1]]);
    t.ok(par([oB[0] - cBo[0], oB[1] - cBo[1]], 3 * K, 5 * K, 0.02), 'la del hijo, girado por su padre, también', [oB[0] - cBo[0], oB[1] - cBo[1]]);
    t.ok(par([oC[0] - cCo[0], oC[1] - cCo[1]], 1 * K, 5 / 3 * K, 0.02), 'una pieza de altura 1 da una sombra más corta (un tercio)', [oC[0] - cCo[0], oC[1] - cCo[1]]);
    t.ok(cerca(sA.m[0], fA.m[0]) && cerca(sA.m[1], fA.m[1]) && cerca(sA.m[2], fA.m[2]) && cerca(sA.m[3], fA.m[3]), 'la sombra lleva el mismo giro que la cara (su silueta coincide)');
    t.ok(cerca(sA.alfa, 0.46, 0.001) && cerca(fA.alfa, 1, 0.001), 'la sombra va con alfa 0,46 y la cara con 1', [sA.alfa, fA.alfa]);
    const idx = x => d.indexOf(x);
    t.ok(idx(sA) < idx(fA) && idx(fA) < idx(sB) && idx(sB) < idx(fB) && idx(fB) < idx(sC), 'por hueso y en orden z: su sombra, su cara, y después el hueso de encima (así da sombra sobre el de abajo)');
  }
  /* El nodo escalado y girado: el corrimiento sigue siendo de pantalla y crece con la escala. */
  n2.escala = 2; n2.angulo = 0.7;
  d = fresco();
  sA = de(d, cA.sombra)[0]; fA = de(d, cA.cara)[0];
  t.ok(sA && fA && par([origen(sA, cA)[0] - origen(fA, cA)[0], origen(sA, cA)[1] - origen(fA, cA)[1]], 6 * K, 10 * K, 0.02), 'con el nodo girado y al doble, la sombra cae 6 y 10 px abajo a la derecha en la pantalla');
  n2.escala = 1; n2.angulo = 0;
  /* Volteado (escalaX -1): todo va con sombra viva, y la sombra sigue cayendo a la derecha. */
  T2.hueso('a').angulo = 0; n2.escalaX = -1;
  d = fresco();
  sA = de(d, cA.sombra)[0]; fA = de(d, cA.cara)[0];
  t.ok(sA && fA && de(d, PA.lienzo).length === 0, 'volteado, un hueso derecho ya no usa la pieza horneada (su sombra caería a la izquierda)');
  t.ok(sA && fA && par([origen(sA, cA)[0] - origen(fA, cA)[0], origen(sA, cA)[1] - origen(fA, cA)[1]], 3 * K, 5 * K, 0.02), 'volteado, la sombra sigue cayendo abajo a la DERECHA', sA && fA && [origen(sA, cA)[0] - origen(fA, cA)[0], origen(sA, cA)[1] - origen(fA, cA)[1]]);
  t.ok(fA && par(origen(fA, cA), (100 - 10) * K, 120 * K), 'volteado, el títere queda espejado alrededor del origen del nodo', fA && origen(fA, cA));
  n2.escalaX = 1;
  /* Cabeza abajo (escalaY -1): tampoco sirve la pieza horneada. */
  n2.escalaY = -1;
  d = fresco();
  sA = de(d, cA.sombra)[0]; fA = de(d, cA.cara)[0];
  t.ok(sA && fA && de(d, PA.lienzo).length === 0 && par([origen(sA, cA)[0] - origen(fA, cA)[0], origen(sA, cA)[1] - origen(fA, cA)[1]], 3 * K, 5 * K, 0.02), 'con escalaY -1 va con sombra viva y la sombra sigue cayendo abajo a la derecha');
  n2.escalaY = 1;
  /* Entre 4 y 16 grados, las dos se funden. */
  T2.hueso('a').angulo = Math.asin(0.175);
  d = fresco();
  let hA = de(d, PA.lienzo)[0]; sA = de(d, cA.sombra)[0]; fA = de(d, cA.cara)[0];
  t.ok(hA && sA && fA && cerca(hA.alfa, 0.5, 0.01) && cerca(sA.alfa, 0.23, 0.01) && cerca(fA.alfa, 1, 0.001), 'a 10 grados se funden: horneada a medias, sombra viva a medias y la cara encima', hA && sA && fA && [hA.alfa, sA.alfa, fA.alfa]);
  T2.hueso('a').angulo = 0.03;
  d = fresco();
  t.ok(de(d, PA.lienzo).length === 1 && de(d, cA.cara).length === 0, 'a menos de 4 grados sigue con la pieza horneada');
  /* El alfa del nodo vale para todo. */
  T2.hueso('a').angulo = 2; n2.alfa = 0.5;
  d = fresco();
  sA = de(d, cA.sombra)[0]; fA = de(d, cA.cara)[0];
  t.ok(sA && fA && cerca(sA.alfa, 0.23, 0.001) && cerca(fA.alfa, 0.5, 0.001), 'el alfa del nodo multiplica a la sombra y a la cara', sA && fA && [sA.alfa, fA.alfa]);
  n2.alfa = 1; T2.hueso('a').angulo = 0;

  /* ===== 4. Levantado: sube, crece y su sombra del tablero se aleja ===== */
  n2.elev = 1;
  d = fresco();
  let sombras = d.filter(x => [cA.sombra, cB.sombra, cC.sombra].includes(x.img)), caras = d.filter(x => [cA.cara, cB.cara, cC.cara].includes(x.img));
  t.ok(caras.length === 3 && de(d, PA.lienzo).length === 0, 'levantado, todos los huesos van con su cara');
  t.ok(sombras.length === 5 && de(d, cC.sombra).length === 1, 'levantado: una sombra de tablero por hueso (menos los de suelo: false) y una cercana por hueso', sombras.length);
  let lejos = de(d, cA.sombra)[0], junto = de(d, cA.sombra)[1]; fA = de(d, cA.cara)[0];
  t.ok(lejos && junto && cerca(lejos.alfa, 0.26, 0.001) && cerca(junto.alfa, 0.23, 0.001), 'la sombra del tablero va más clara y la cercana a la mitad', lejos && junto && [lejos.alfa, junto.alfa]);
  t.ok(lejos && fA && par([origen(lejos, cA)[0] - origen(fA, cA)[0], origen(lejos, cA)[1] - origen(fA, cA)[1]], 20 * K, 36 * K, 0.05), 'la sombra del tablero queda lejos, abajo a la derecha', lejos && fA && [origen(lejos, cA)[0] - origen(fA, cA)[0], origen(lejos, cA)[1] - origen(fA, cA)[1]]);
  t.ok(d.indexOf(de(d, cB.sombra)[0]) < d.indexOf(fA), 'las sombras del tablero van por debajo de todas las caras');
  t.ok(fA && cerca(fA.m[0], K * 1.05, 0.001), 'levantado crece 5 %', fA && fA.m[0]);
  PP.ajustes.sombrasVivas = false;
  d = fresco();
  t.ok(de(d, PA.lienzo).length === 1 && cerca(de(d, PA.lienzo)[0].m[0], K * 1.05, 0.001) && d.filter(x => x.img === cA.sombra).length === 0, 'levantado sin sombras vivas: la pieza tal cual, corrida y un poco más grande');
  PP.ajustes.sombrasVivas = true;
  n2.elev = 0;

  /* ===== 5. La caja (n.tam) y el reposo ===== */
  t.ok(T2.reposo.w > 60 && T2.reposo.h > 60 && T2.tam.w > T2.reposo.w && T2.tam.h >= T2.reposo.h, 'n.tam cubre más que el reposo cuando hay poses que se abren', [T2.reposo, T2.tam]);
  const cajaN = n2.caja();
  t.ok(cajaN && cerca(cajaN.w, T2.tam.w) && cerca(cajaN.x, 100 + T2.tam.cx - T2.tam.w / 2), 'la escena usa n.tam como caja del nodo', cajaN);
  t.ok(n2.el && n2.el.getAttribute('aria-label') === 'Puppet', 'con toque y nombre tiene su botón en el espejo');
  /* Cada pose cae dentro de la caja: se mira dónde quedan las esquinas de cada pieza dibujada. */
  const dentro = (T, n, que) => {
    const dd = fresco(), tam = T.tam, sx = Math.abs(n.escala), x0 = (n.x + (tam.cx - tam.w / 2) * sx) * K, x1 = (n.x + (tam.cx + tam.w / 2) * sx) * K, y0 = (n.y + (tam.cy - tam.h / 2) * sx) * K, y1 = (n.y + (tam.cy + tam.h / 2) * sx) * K;
    /* Levantado, el títere sube unos px y crece hasta 5 % desde su centro: esa holgura la da la escena al recortar. */
    const tol = 1 + (n.elev > 0 ? (8 * n.elev + 0.05 * n.elev * Math.max(tam.w, tam.h) / 2) * sx * K : 0);
    let mal = null;
    dd.forEach(x => {
      if (x.w > 1500) return;                      /* el fondo */
      /* El dibujo trae el margen de sombra de la pieza: se mira su centro y media caja sin ese margen. */
      const m = 8 + 9 * 3 + 3, c = banco.punto(x, x.x + x.w / 2, x.y + x.h / 2);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => {
        const p = banco.punto(x, x.x + x.w / 2 + q[0] * Math.max(0, x.w / 2 - m), x.y + x.h / 2 + q[1] * Math.max(0, x.h / 2 - m));
        if (p[0] < x0 - tol || p[0] > x1 + tol || p[1] < y0 - tol || p[1] > y1 + tol) mal = [p, [x0, y0, x1, y1], c];
      });
    });
    t.ok(!mal, que + ' cabe en n.tam', mal);
  };

  /* ===== 6. Poses ===== */
  let m = T2.pose('arriba');
  t.ok(m && m.activa === true && typeof m.luego === 'function' && typeof m.parar === 'function', 't.pose devuelve un manejador de PP.anim activo');
  t.ok(T2.estado().pose === 'arriba', 't.estado dice la pose');
  correr(100);
  const medio = T2.hueso('a').angulo;
  t.ok(medio > 0.05 && medio < 1.2 * 1.07 && medio !== 1.2, 'a medio camino el ángulo va entre el reposo y la pose', medio);
  const c0 = E.estado().cuadros;
  correr(300);
  t.ok(E.estado().cuadros > c0, 'mientras la pose se mueve, la escena se redibuja');
  t.ok(cerca(T2.hueso('a').angulo, 1.2, 1e-9) && cerca(T2.hueso('b').angulo, -0.4, 1e-9) && cerca(T2.hueso('b').x, 3, 1e-9) && cerca(T2.hueso('b').y, -6, 1e-9) && cerca(T2.hueso('b').escala, 1.1, 1e-9), 'la pose llega exacta: ángulo, x, y y escala');
  t.ok(m.activa === false && m.completa === true, 'el manejador termina completo');
  dentro(T2, n2, 'la pose «arriba»');
  const c1 = E.estado().cuadros;
  correr(300);
  t.ok(E.estado().cuadros === c1, 'con la pose ya puesta, la escena no gasta cuadros');
  /* Una pose nueva deja en reposo lo que no nombra. */
  T2.pose('alta'); correr(400);
  t.ok(cerca(T2.hueso('a').angulo, 0, 1e-9) && cerca(T2.hueso('b').angulo, 0.2, 1e-9) && cerca(T2.hueso('b').x, 0, 1e-9) && cerca(T2.hueso('b').escala, 1, 1e-9), 'lo que la pose no nombra vuelve al reposo');
  /* solo: true no toca lo demás. */
  T2.pose({ a: 0.7 }, { solo: true, ms: 50 }); correr(120);
  t.ok(cerca(T2.hueso('a').angulo, 0.7, 1e-9) && cerca(T2.hueso('b').angulo, 0.2, 1e-9), 'con solo: true, una pose dada como objeto mueve solo lo que nombra');
  /* Una pose que no existe. */
  m = T2.pose('nada');
  t.ok(m && m.activa === false && m.completa === false && cerca(T2.hueso('a').angulo, 0.7, 1e-9), 'una pose que no existe devuelve un manejador parado y no mueve nada');
  /* Pedir dos poses seguidas: la segunda manda y la primera avisa que no llegó. */
  let llegoPrimera = null, llegoSegunda = null;
  T2.pose('arriba').luego(ok => { llegoPrimera = ok; });
  correr(60);
  T2.pose('quieto').luego(ok => { llegoSegunda = ok; });
  correr(500);
  t.ok(llegoPrimera === false && llegoSegunda === true && cerca(T2.hueso('a').angulo, 0, 1e-9) && cerca(T2.hueso('b').angulo, 0, 1e-9), 'pedir otra pose a medio camino: la primera avisa false, la segunda llega', [llegoPrimera, llegoSegunda]);
  /* z de una pose: si baja, espera a llegar. */
  T2.pose('alta', { ms: 100 });
  t.ok(T2.hueso('b').z === 2, 'una z que baja no cambia hasta que la pose llega');
  correr(200);
  t.ok(T2.hueso('b').z === 0, 'al llegar, la z de la pose queda puesta');
  T2.pose('quieto', { ms: 100 });
  t.ok(T2.hueso('b').z === 2, 'una z que sube cambia al empezar');
  correr(200);

  /* ===== 7. Ciclos ===== */
  t.ok(T2.ciclo('nada') === false, 'un ciclo que no existe no arranca');
  t.ok(T2.ciclo('vaiven') === true && T2.estado().ciclo === 'vaiven', 't.ciclo arranca y t.estado lo dice');
  correr(400);
  t.ok(cerca(T2.hueso('a').angulo, 0.5, 0.02), 'ciclo de cuadros: en la fase 0 está en el primer cuadro', T2.hueso('a').angulo);
  correr(100);
  t.ok(cerca(T2.hueso('a').angulo, 0, 0.03), 'a un cuarto de vuelta va a medio camino entre los dos cuadros', T2.hueso('a').angulo);
  correr(100);
  t.ok(cerca(T2.hueso('a').angulo, -0.5, 0.02), 'a media vuelta está en el segundo cuadro', T2.hueso('a').angulo);
  const c2 = E.estado().cuadros;
  correr(200);
  t.ok(E.estado().cuadros - c2 >= 10, 'un ciclo pide un cuadro tras otro');
  /* La pose corta el ciclo principal. */
  T2.pose('arriba', { ms: 50 }); correr(100);
  t.ok(T2.estado().ciclo === null && cerca(T2.hueso('a').angulo, 1.2, 1e-9), 'una pose corta el ciclo principal y llega');
  correr(300);
  t.ok(cerca(T2.hueso('a').angulo, 1.2, 1e-9), 'y el ciclo cortado no la vuelve a mover');
  /* parar deja los huesos donde iban y la escena quieta. */
  T2.ciclo('vaiven'); correr(430);
  T2.parar();
  const donde = T2.hueso('a').angulo;
  const c3 = (correr(50), E.estado().cuadros);
  correr(300);
  t.ok(T2.estado().ciclo === null && T2.hueso('a').angulo === donde && E.estado().cuadros === c3, 't.parar corta el ciclo, deja los huesos donde iban y la escena deja de dibujar');
  /* Entrada suave: al arrancar no salta desde la pose que había. */
  T2.pose('quieto', { ms: 0 }); correr(40);
  T2.ciclo('vaiven'); cuadro();
  t.ok(Math.abs(T2.hueso('a').angulo) < 0.05, 'el ciclo toma el mando de a poco: en el primer cuadro no salta al primer cuadro del ciclo', T2.hueso('a').angulo);
  T2.parar();
  /* Fase de arranque. */
  T2.pose('quieto', { ms: 0 }); correr(40);
  T2.ciclo('vaiven', { fase: 0.5 }); correr(400);
  t.ok(cerca(T2.hueso('a').angulo, -0.5, 0.02), 'con fase 0,5 arranca media vuelta adelante', T2.hueso('a').angulo);
  T2.parar();
  /* Un ciclo cuya función falla se corta sin tumbar nada. */
  const errorDeConsola = b.w.console.error; let avisos = 0;
  b.w.console.error = () => { avisos++; };
  t.ok(T2.ciclo('falla') === true, 'un ciclo con función arranca');
  correr(60);
  b.w.console.error = errorDeConsola;
  t.ok(T2.estado().ciclo === null && avisos >= 1, 'si la función del ciclo falla, el ciclo se corta y avisa', avisos);
  /* Ambiente: se suma encima de la pose y no se reinicia al pedirlo dos veces. */
  T2.pose('quieto', { ms: 0 }); correr(40);
  t.ok(T2.ciclo('mece') === true && T2.ciclo('mece') === true && T2.estado().ambiente.length === 1, 'un ciclo de ambiente pedido dos veces anda una sola vez');
  correr(200);
  t.ok(cerca(T2.hueso('a').da, 0.1, 0.01) && T2.hueso('a').angulo === 0, 'el ambiente escribe en da, no en el ángulo de la pose', [T2.hueso('a').da, T2.hueso('a').angulo]);
  T2.pose('arriba', { ms: 50 }); correr(100);
  t.ok(T2.estado().ambiente.length === 1 && cerca(T2.hueso('a').angulo, 1.2, 1e-9), 'una pose no corta el ambiente');
  d = fresco();
  T2.parar('mece');
  t.ok(T2.estado().ambiente.length === 0 && T2.hueso('a').da === 0 && T2.hueso('a').dy === 0, 't.parar(nombre) corta ese ciclo y deja el ambiente en cero');
  T2.pose('quieto', { ms: 0 }); correr(40);

  /* ===== 8. Quitar a medio camino ===== */
  T2.ciclo('vaiven'); T2.ciclo('mece'); correr(100);
  n2.quitar();
  let lanzo = null;
  try { correr(100); } catch (e) { lanzo = e; }
  t.ok(!lanzo && T2.estado().ciclo === null && T2.estado().ambiente.length === 0 && T2.estado().nodo === false, 'si le quitan el nodo a medio ciclo, el ciclo se apaga solo', lanzo && String(lanzo));
  t.ok(T2.hueso('a').escena === null && T2.hueso('a').da === 0, 'y los huesos sueltan la escena');
  const c4 = E.estado().cuadros;
  correr(200);
  t.ok(E.estado().cuadros - c4 <= 1, 'sin nodo ya no pide cuadros');
  /* Pedir el nodo dos veces: el segundo reemplaza al primero. */
  const nA = T2.nodo(E, { x: 50, y: 50 }), antes = E.nodos.length, nB = T2.nodo(E, { x: 300, y: 200 });
  t.ok(nA && nB && nA !== nB && nA.escena === null && nB.escena === E && E.nodos.length === antes, 'pedir el nodo dos veces quita el primero');
  /* Pose a medio camino y destruir. */
  T2.pose('arriba'); correr(60); T2.ciclo('mece');
  T2.destruir();
  lanzo = null;
  try { correr(300); T2.destruir(); } catch (e) { lanzo = e; }
  t.ok(!lanzo && nB.escena === null && E.nodos.indexOf(nB) < 0, 't.destruir a medio camino quita el nodo y no lanza (dos veces tampoco)', lanzo && String(lanzo));
  m = T2.pose('arriba');
  t.ok(T2.nodo(E, {}) === null && T2.ciclo('vaiven') === false && m.activa === false, 'destruido, no crea nodos, no arranca ciclos ni poses');
  /* La escena destruida a medio ciclo. */
  const cont2 = doc.createElement('div'); doc.body.appendChild(cont2); banco.rect(cont2, 0, 0, 400, 300);
  const Eb = PP.escena(cont2, {}), Tb = PP.titere(def2());
  Tb.nodo(Eb, { x: 100, y: 100 }); Tb.ciclo('vaiven'); Tb.pose('arriba'); Tb.ciclo('mece'); correr(60);
  lanzo = null;
  try { Eb.destruir(); correr(200); } catch (e) { lanzo = e; }
  t.ok(!lanzo && Tb.estado().ambiente.length === 0 && Tb.estado().nodo === false, 'destruir la escena a medio ciclo no lanza y apaga el ciclo', lanzo && String(lanzo));

  /* ===== 9. Movimiento reducido ===== */
  const Tr = PP.titere(def2()), nr = Tr.nodo(E, { x: 500, y: 300 });
  PP.ajustes.movimiento = false;
  let fin = null;
  m = Tr.pose('arriba'); m.luego(ok => { fin = ok; });
  cuadro();
  t.ok(cerca(Tr.hueso('a').angulo, 1.2, 1e-9) && fin === true, 'con movimiento reducido la pose salta al final y avisa', [Tr.hueso('a').angulo, fin]);
  t.ok(Tr.ciclo('vaiven') === false && Tr.ciclo('mece') === false && Tr.estado().ciclo === null, 'con movimiento reducido los ciclos no arrancan');
  PP.ajustes.movimiento = true;
  Tr.pose('quieto', { ms: 0 }); correr(40);
  Tr.ciclo('vaiven'); Tr.ciclo('mece'); correr(450);
  PP.ajustes.movimiento = false;
  cuadro();
  t.ok(Tr.estado().ciclo === null && Tr.estado().ambiente.length === 0 && Tr.hueso('a').angulo === 0 && Tr.hueso('a').da === 0, 'si se reduce a medio ciclo, se corta y los huesos vuelven al reposo', Tr.hueso('a').angulo);
  PP.ajustes.movimiento = true;

  /* ===== 10. Mirar al otro lado ===== */
  m = Tr.mirar('izq');
  correr(250);
  t.ok(nr.escalaX === -1 && Tr.espejado() === true, 't.mirar(«izq») voltea el nodo (escalaX -1)', nr.escalaX);
  Tr.mirar('der', { ms: 0 });
  t.ok(nr.escalaX === 1 && Tr.espejado() === false, 't.mirar(«der», { ms: 0 }) lo devuelve de una vez');
  const Tm = PP.titere(def2());
  t.ok(Tm.mirar('izq').activa === false && Tm.espejado() === true, 'sin nodo, mirar se recuerda');
  const nm = Tm.nodo(E, { x: 600, y: 100 });
  t.ok(nm.escalaX === -1, 'y el nodo nace mirando a ese lado');
  const Tn = PP.titere(Object.assign(def2(), { mira: 'izq' })), nn = Tn.nodo(E, { x: 650, y: 100 });
  Tn.mirar('der', { ms: 0 });
  t.ok(nn.escalaX === -1, 'un dibujo que mira a la izquierda (mira: «izq») se voltea para mirar a la derecha');
  Tm.destruir(); Tn.destruir(); Tr.destruir();

  /* ===== 11. Precalentado, piezas como función y cambio de calidad ===== */
  let hechas = 0;
  const hacer = () => { hechas++; return pieza(40, 40, '#55' + (10 + hechas) + '77'); };
  const Tf = PP.titere({ huesos: { a: { pieza: hacer } } });
  t.ok(hechas === 1 && Tf.reposo.w > 30, 'una pieza dada como función se pide al crear el títere');
  const pz1 = Tf.hueso('a')._pz;
  t.ok(Array.isArray(Tf.tareas()) && Tf.tareas().length === 1 && Tf.tareas().every(f => typeof f === 'function'), 't.tareas da una función por hueso para PP.precalentar');
  Tf.tareas().forEach(f => f());
  t.ok(!!pz1._capas, 'las tareas dejan hechas las capas');
  const Tg = PP.titere({ huesos: { a: { pieza: pieza(44, 44, '#775511') } } }), pzg = Tg.hueso('a')._pz;
  t.ok(!pzg._capas, 'antes de crear el nodo no hay capas');
  Tg.nodo(E, { x: 700, y: 300 });
  t.ok(!!pzg._capas, 'al crear el nodo se precalientan las capas (con sombras vivas)');
  const nf = Tf.nodo(E, { x: 700, y: 200 });
  Tf.refrescar();
  t.ok(hechas === 2 && Tf.hueso('a')._pz !== pz1, 't.refrescar vuelve a pedir las piezas dadas como función');
  if (PP.calidad && typeof PP.calidad.fijar === 'function') {
    const antesN = hechas;
    PP.calidad.fijar(PP.calidad.nivel() === 0 ? 1 : 0, 'prueba');
    t.ok(hechas === antesN + 1, 'al cambiar la calidad, el títere con nodo vuelve a pedir sus piezas', [antesN, hechas]);
    PP.calidad.fijar(2, 'prueba');
    PP.ajustes.sombrasVivas = true;
  }
  Tf.destruir();
  const antesD = hechas;
  if (PP.calidad && typeof PP.calidad.fijar === 'function') { PP.calidad.fijar(1, 'prueba'); PP.calidad.fijar(2, 'prueba'); PP.ajustes.sombrasVivas = true; }
  t.ok(hechas === antesD && nf.escena === null, 'destruido, ya no oye los cambios de calidad');
  Tg.destruir();
  /* Una pieza sin receta (PP.capas da null) va tal cual, sin fallar. */
  const sinReceta = { lienzo: PA.lienzo, ox: PA.ox, oy: PA.oy, ancho: PA.ancho, alto: PA.alto, altura: 3 };
  const Ts = PP.titere({ huesos: { a: { pieza: sinReceta, angulo: 2 } } }), ns = Ts.nodo(E, { x: 400, y: 100 });
  d = fresco();
  t.ok(ns && de(d, PA.lienzo).length === 1, 'una pieza sin receta se copia tal cual aunque esté girada');
  Ts.destruir();
  /* Un hueso sin pieza es solo una articulación. */
  const Tj = PP.titere({ huesos: { eje: { x: 5, y: 5 }, a: { padre: 'eje', x: 10, y: 0, pieza: PA } } }), nj = Tj.nodo(E, { x: 200, y: 300 });
  Tj.hueso('eje').angulo = Math.PI / 2;
  PP.ajustes.sombrasVivas = false;
  d = fresco();
  t.ok(par(origen(de(d, PA.lienzo)[0], PA), 205 * K, 315 * K), 'un hueso sin pieza no se dibuja, pero mueve a sus hijos', de(d, PA.lienzo)[0] && origen(de(d, PA.lienzo)[0], PA));
  PP.ajustes.sombrasVivas = true;
  Tj.destruir();

  /* ===== 12. El muñeco: las mismas piezas en los mismos sitios que C.muneco() ===== */
  const M = PP.titeres.muneco();
  t.ok(M && M.estado().huesos === 15, 'PP.titeres.muneco arma 15 huesos', M && M.estado().huesos);
  const nM = M.nodo(E, { x: 300, y: 230, escala: 0.5 });
  const esperado = C.muneco().partes.map(q => [q[0].lienzo, (300 + q[1] * 0.5) * K, (230 + q[2] * 0.5) * K]);
  const comparar = que => {
    const dd = fresco().filter(x => x.w < 1500);
    const obtenido = dd.map(x => { const q = C.muneco().partes.find(r => r[0].lienzo === x.img); return q ? [x.img, ...origen(x, q[0])] : [x.img, NaN, NaN]; });
    const igual = obtenido.length === esperado.length && obtenido.every((o, i) => o[0] === esperado[i][0] && cerca(o[1], esperado[i][1], 0.02) && cerca(o[2], esperado[i][2], 0.02));
    t.ok(igual, que, { copias: obtenido.length, esperadas: esperado.length, primeraDistinta: obtenido.findIndex((o, i) => !esperado[i] || o[0] !== esperado[i][0] || !cerca(o[1], esperado[i][1], 0.02) || !cerca(o[2], esperado[i][2], 0.02)) });
  };
  comparar('quieto, con sombras vivas: las 16 piezas de C.muneco(), en su orden y en sus sitios exactos');
  PP.ajustes.sombrasVivas = false;
  comparar('quieto, sin sombras vivas: lo mismo');
  PP.ajustes.sombrasVivas = true;
  t.ok(cerca(M.reposo.w, 250, 6) && cerca(M.reposo.h, 416, 6), 'el reposo mide lo que el muñeco del catálogo (250 × 416)', M.reposo);
  t.ok(M.tam.w >= 380 && M.tam.h >= 440, 'n.tam alcanza para el brazo extendido y el saltito', M.tam);
  /* Jerarquía: girar la cabeza se lleva orejas, ojos, nariz y boca; el brazo, la mano; la pierna, el pie. */
  const sitio = (T, nombre) => { T.pose('quieto', { ms: 0, solo: true }); const h = T.hueso(nombre); return [h._me, h._mf]; };
  const mueve = (padre, hijos, quietos) => {
    fresco();
    const antesH = {}; hijos.concat(quietos).forEach(k => { antesH[k] = [M.hueso(k)._me, M.hueso(k)._mf]; });
    M.hueso(padre).angulo += 0.5; fresco();
    const ok = hijos.every(k => !par([M.hueso(k)._me, M.hueso(k)._mf], antesH[k][0], antesH[k][1], 0.5)) && quietos.every(k => par([M.hueso(k)._me, M.hueso(k)._mf], antesH[k][0], antesH[k][1], 1e-6));
    M.hueso(padre).angulo -= 0.5;
    return ok;
  };
  void sitio;
  t.ok(mueve('cabeza', ['orejaIzq', 'orejaDer', 'ojos', 'nariz', 'boca'], ['brazoIzq', 'manoDer', 'pieIzq']), 'la cabeza gira en el cuello y se lleva orejas, ojos, nariz y boca');
  t.ok(mueve('brazoDer', ['manoDer'], ['manoIzq', 'cabeza', 'pieDer']), 'el brazo gira en el hombro y se lleva su mano');
  t.ok(mueve('piernaIzq', ['pieIzq'], ['pieDer', 'manoIzq']), 'la pierna gira en la cadera y se lleva su pie');
  t.ok(mueve('torso', ['cabeza', 'brazoIzq', 'brazoDer', 'piernaIzq', 'piernaDer', 'manoIzq', 'pieDer', 'boca'], []), 'el torso es la raíz: se lleva todo');
  /* Poses del muñeco. */
  const H = k => M.hueso(k);
  const resto = menos => Object.keys(M.huesos).filter(k => !menos.includes(k)).every(k => cerca(H(k).angulo, 0, 1e-9) && cerca(H(k).x, 0, 1e-9) && cerca(H(k).y, 0, 1e-9));
  m = M.pose('saluda'); correr(300);
  t.ok(H('brazoDer').angulo < -1.9 && H('brazoDer').angulo > -2.7 && resto(['brazoDer', 'manoDer', 'cabeza']), 'saluda: un brazo arriba y lo demás en su sitio', H('brazoDer').angulo);
  const a1 = H('manoDer').angulo; correr(150); const a2 = H('manoDer').angulo; correr(150); const a3 = H('manoDer').angulo;
  t.ok(m.activa === true && (Math.abs(a1 - a2) > 0.02 || Math.abs(a2 - a3) > 0.02), 'saluda: al llegar, la mano se mueve', [a1, a2, a3]);
  dentro(M, nM, 'saluda');
  correr(1200);
  t.ok(m.activa === false && m.completa === true && cerca(H('brazoDer').angulo, -2.3, 1e-9) && cerca(H('manoDer').angulo, -0.15, 1e-9), 'saluda: al acabar el vaivén queda exactamente en la pose', [H('brazoDer').angulo, H('manoDer').angulo]);
  M.pose('celebra'); correr(220);
  t.ok(H('torso').y < -20 && nM.elev > 0.2, 'celebra: a medio saltito el cuerpo va arriba y el nodo se despega del tablero', [H('torso').y, nM.elev]);
  dentro(M, nM, 'celebra en lo alto del salto');
  correr(600);
  t.ok(cerca(H('brazoIzq').angulo, 2.35, 1e-9) && cerca(H('brazoDer').angulo, -2.35, 1e-9) && H('torso').y === 0 && nM.elev === 0, 'celebra: los dos brazos arriba y, tras el salto, el cuerpo y el nodo exactamente donde estaban', [H('torso').y, nM.elev]);
  M.pose('piensa');
  t.ok(H('brazoIzq').z > H('boca').z && H('manoIzq').z > H('brazoIzq').z, 'piensa: el brazo y la mano pasan por delante de la cara desde el principio');
  correr(400);
  t.ok(Math.abs(H('cabeza').angulo) > 0.05 && H('brazoIzq').angulo < -1.6 && H('brazoIzq').angulo > -2 && resto(['cabeza', 'brazoIzq', 'manoIzq']), 'piensa: la cabeza ladeada y un brazo hacia la barbilla');
  /* La mano queda en la barbilla: cerca del centro, por debajo de la boca y sin taparla. */
  fresco();
  const mano = [H('manoIzq')._ma * 0 + H('manoIzq')._mc * 18 + H('manoIzq')._me, H('manoIzq')._mb * 0 + H('manoIzq')._md * 18 + H('manoIzq')._mf];
  const boca = [H('boca')._me, H('boca')._mf], ojos = [H('ojos')._me, H('ojos')._mf];
  t.ok(mano[1] > ojos[1] + 100 && mano[1] - 22 > boca[1] - 1 && mano[1] < 20 && Math.abs(mano[0]) < 50, 'piensa: la mano queda en la barbilla, debajo de la boca', { mano, boca, ojos });
  /* Con cara viva la boca sube: la mano queda bien por debajo. */
  dentro(M, nM, 'piensa');
  M.pose('quieto');
  t.ok(H('brazoIzq').z === 16, 'al dejar «piensa», el brazo sigue por delante hasta que baja');
  correr(400);
  t.ok(H('brazoIzq').z === 6 && H('manoIzq').z === 8 && resto([]), 'quieto: todo en reposo y cada z en su sitio');
  M.pose('senala', { lado: 'izq' }); correr(400);
  t.ok(cerca(H('brazoIzq').angulo, 1.72, 1e-9) && cerca(H('brazoDer').angulo, 0, 1e-9), 'señala a la izquierda: el brazo izquierdo extendido');
  fresco();
  t.ok(H('manoIzq')._me < -150 && Math.abs(H('manoIzq')._mf - H('brazoIzq')._mf) < 30, 'señala: la mano queda lejos, a la altura del hombro', [H('manoIzq')._me, H('manoIzq')._mf]);
  dentro(M, nM, 'señala a la izquierda');
  M.pose('senala', { lado: 'der' }); correr(400);
  t.ok(cerca(H('brazoDer').angulo, -1.72, 1e-9) && cerca(H('brazoIzq').angulo, 0, 1e-9), 'señala a la derecha: el otro brazo');
  dentro(M, nM, 'señala a la derecha');
  M.pose('señala', { lado: 'izq' }); correr(400);
  t.ok(cerca(H('brazoIzq').angulo, 1.72, 1e-9), 'la pose también responde al nombre con eñe');
  nM.escalaX = -1;
  M.pose('senala', { lado: 'izq' }); correr(400);
  t.ok(cerca(H('brazoDer').angulo, -1.72, 1e-9) && cerca(H('brazoIzq').angulo, 0, 1e-9), 'con el nodo volteado, señalar a la izquierda de la pantalla usa el otro brazo');
  nM.escalaX = 1;
  /* Un gesto (solo ondas) no mueve los demás huesos. */
  M.pose('saluda', { ms: 0 }); correr(1300);
  m = M.pose({ ondas: [{ hueso: 'torso', y: -10, ms: 100, forma: 'salto' }] });
  correr(50);
  t.ok(H('torso').y < -5 && cerca(H('brazoDer').angulo, -2.3, 1e-9), 'un gesto (una pose de solo ondas) no mueve los demás huesos', [H('torso').y, H('brazoDer').angulo]);
  correr(120);
  t.ok(H('torso').y === 0 && m.completa === true, 'y al acabar deja el hueso exactamente donde estaba');
  M.pose('quieto', { ms: 0 }); correr(40);
  /* Ciclos del muñeco. */
  t.ok(M.ciclo('camina') === true, 'camina arranca');
  correr(190);
  t.ok(H('piernaIzq').angulo > 0.15 && H('piernaDer').angulo === 0 && H('brazoDer').angulo < -0.15 && H('brazoIzq').angulo === 0 && H('torso').y < -3, 'camina: una pierna y el brazo contrario, y el cuerpo sube un poco', [H('piernaIzq').angulo, H('brazoDer').angulo, H('torso').y]);
  t.ok(cerca(H('pieIzq').angulo, -H('piernaIzq').angulo, 1e-9), 'camina: el pie sigue plano');
  dentro(M, nM, 'camina, primer paso');
  correr(380);
  t.ok(H('piernaDer').angulo < -0.2 && H('piernaIzq').angulo === 0 && H('brazoIzq').angulo > 0.2, 'camina: después la otra pierna y el otro brazo', [H('piernaDer').angulo, H('brazoIzq').angulo]);
  dentro(M, nM, 'camina, segundo paso');
  M.parar(); M.pose('quieto', { ms: 0 }); correr(40);
  t.ok(M.ciclo('respira') === true && M.estado().ambiente[0] === 'respira', 'respira arranca como ciclo de ambiente');
  correr(1800);
  t.ok(H('torso').dy < -1 && H('torso').dy > -2.5 && H('torso').y === 0 && Math.abs(H('brazoIzq').da) < 0.03, 'respira: el pecho sube menos de 3 px y casi nada gira', [H('torso').dy, H('brazoIzq').da]);
  /* Respirar quieto no redibuja a 60 por segundo: solo cuando lo que suma, en px del lienzo, cambió. */
  const cR = E.estado().cuadros; correr(3600);
  const cuadrosR = E.estado().cuadros - cR;
  t.ok(cuadrosR >= 4 && cuadrosR <= 60, 'respira solo: en una vuelta (3,6 s) pide pocos cuadros, no 216, y alguno sí', cuadrosR);
  const escR = nM.escala; nM.escala = escR / 8;
  const cR2 = E.estado().cuadros; correr(3600);
  t.ok(E.estado().cuadros - cR2 < cuadrosR, 'más chico en pantalla, menos cuadros', [cuadrosR, E.estado().cuadros - cR2]);
  nM.escala = escR;
  fresco();
  t.ok(cerca(H('pieIzq')._mf, 160, 0.01) && cerca(H('pieDer')._mf, 160, 0.01), 'respira: los pies no se despegan del suelo', [H('pieIzq')._mf, H('pieDer')._mf]);
  M.pose('saluda', { ms: 50 }); correr(100);
  t.ok(M.estado().ambiente.length === 1 && H('brazoDer').angulo < -1.9, 'se puede saludar mientras respira');
  M.parar();
  t.ok(H('torso').dy === 0 && M.estado().ambiente.length === 0, 't.parar sin nombre corta también el ambiente');
  M.destruir();
  /* Seis muñecos comparten las piezas (y sus capas). */
  const seis = [0, 1, 2, 3, 4, 5].map(() => PP.titeres.muneco());
  t.ok(seis.every(x => x.hueso('torso')._pz === seis[0].hueso('torso')._pz), 'varios muñecos comparten las mismas piezas del catálogo');
  seis.forEach(x => x.destruir());
  const Mch = PP.titeres.muneco({ escala: 0.4 }), nch = Mch.nodo(E, { x: 50, y: 50 }), nch2 = Mch.nodo(E, { x: 50, y: 50, escala: 0.7 });
  t.ok(nch.escala === 0.4 && nch2.escala === 0.7, 'muneco({ escala }) da la escala del nodo si el nodo no trae la suya', [nch.escala, nch2.escala]);
  Mch.destruir();

  /* ===== 13. Títere simple ===== */
  t.ok(PP.titeres.simple(null) === null && PP.titeres.simple() === null && PP.titeres.simple(7) === null, 'PP.titeres.simple sin pieza devuelve null');
  const perro = C.animal({ valor: 'dog' });
  const S = PP.titeres.simple(function () { return C.animal({ valor: 'dog' }); }), nS = S.nodo(E, { x: 600, y: 300, escala: 2 });
  t.ok(S && S.estado().huesos === 1 && nS, 'un títere simple tiene un solo hueso y su nodo');
  PP.ajustes.sombrasVivas = false;
  d = fresco().filter(x => x.w < 1500);
  const espS = perro.partes.map(q => [q[0].lienzo, (600 + q[1] * 2) * K, (300 + q[2] * 2) * K]);
  t.ok(d.length === espS.length && d.every((x, i) => x.img === espS[i][0] && par(origen(x, perro.partes[i][0]), espS[i][1], espS[i][2], 0.02)), 'quieto, un animal cae donde caería como nodo suelto (un grupo: parte por parte)', d.length + ' de ' + espS.length);
  PP.ajustes.sombrasVivas = true;
  const hS = S.hueso('cuerpo');
  m = S.pose('salta'); correr(190);
  t.ok(hS.y < -8 && nS.elev > 0.2, 'salta: sube y se despega del tablero', [hS.y, nS.elev]);
  dentro(S, nS, 'el animal saltando');
  correr(300);
  t.ok(hS.y === 0 && nS.elev === 0 && m.completa === true, 'salta: vuelve exactamente a su sitio');
  m = S.pose('asiente'); correr(155);
  t.ok(hS.angulo > 0.1, 'asiente: se inclina hacia adelante', hS.angulo);
  correr(155);
  const vuelve = hS.angulo; correr(155);
  t.ok(vuelve < 0.02 && hS.angulo > 0.1, 'asiente: dos veces', [vuelve, hS.angulo]);
  correr(300);
  t.ok(hS.angulo === 0 && m.completa === true, 'asiente: termina derecho');
  m = S.pose('niega'); correr(38);
  const lado1 = hS.x; correr(75);
  t.ok(lado1 > 3 && hS.x < -1 && Math.abs(lado1) <= 8, 'niega: un vaivén corto a los lados (menos de 8 px)', [lado1, hS.x]);
  correr(220);
  t.ok(hS.x === 0 && m.activa === false && m.completa === true, 'niega: en un tercio de segundo ya acabó y quedó exactamente donde estaba', [hS.x, m.activa]);
  m = S.pose('late'); correr(175);
  t.ok(hS.escala > 1.04 && hS.escala < 1.1, 'late: crece un poco (menos de 10 %)', hS.escala);
  correr(700);
  t.ok(hS.escala === 1 && m.completa === true, 'late: vuelve a su tamaño');
  PP.ajustes.movimiento = false;
  m = S.pose('salta'); cuadro();
  t.ok(hS.y === 0 && nS.elev === 0 && m.activa === false, 'con movimiento reducido el gesto no se ve y avisa que acabó', [hS.y, m.activa]);
  PP.ajustes.movimiento = true;
  S.mirar('izq', { ms: 0 });
  t.ok(nS.escalaX === -1, 'un animal mira al otro lado');
  S.destruir();
  const S1 = PP.titeres.simple(PA), n1 = S1.nodo(E, { x: 100, y: 300 });
  PP.ajustes.sombrasVivas = false;
  d = fresco();
  t.ok(par(origen(de(d, PA.lienzo)[0], PA), 100 * K, 300 * K), 'un títere simple de una pieza suelta la deja en el origen del nodo', de(d, PA.lienzo)[0] && origen(de(d, PA.lienzo)[0], PA));
  PP.ajustes.sombrasVivas = true;
  S1.hueso('cuerpo').angulo = Math.PI / 2;
  fresco();
  t.ok(cerca(S1.hueso('cuerpo')._me, 0, 0.5) && cerca(S1.hueso('cuerpo')._mf, 20, 1.5), 'gira sobre el centro de su base', [S1.hueso('cuerpo')._me, S1.hueso('cuerpo')._mf]);
  S1.destruir();
  void n1;

  /* ===== 14. El reloj se duerme ===== */
  correr(400);
  const c9 = E.estado().cuadros;
  correr(500);
  t.ok(E.estado().cuadros === c9 && A.activas() === 0, 'al final no queda nada pidiendo cuadros', [E.estado().cuadros - c9, A.activas()]);
  b.cerrar();

  /* ===== 15. Sin Canvas ===== */
  const s = banco.cargar(MODULOS, { sinCanvas: true });
  t.ok(s.errores.length === 0, 'sin Canvas carga sin errores', s.errores);
  let sinC = null, Ms = null, Ss = null;
  try {
    Ms = s.PP.titeres.muneco();
    Ss = s.PP.titeres.simple(s.PP.catalogo.animal({ valor: 'cat' }));
    const Es = s.PP.escena(s.doc.getElementById('banco'), {});
    const nodoS = Ms ? Ms.nodo(Es, { x: 1, y: 1 }) : null;
    if (Ms) { Ms.pose('saluda'); Ms.ciclo('camina'); Ms.mirar('izq'); Ms.parar(); Ms.tareas().forEach(f => f()); Ms.refrescar(); }
    if (Ss) { Ss.pose('salta'); Ss.destruir(); }
    s.PP.reloj.avanzar(400);
    t.ok(Es === null && nodoS === null, 'sin Canvas no hay escena y t.nodo devuelve null');
    t.ok(!!Ms && Ms.tam.w === 1 && Ms.estado().nodo === false, 'sin Canvas el muñeco existe, no mide nada y no tiene nodo', Ms && Ms.tam);
    if (Ms) Ms.destruir();
  } catch (e) { sinC = e; }
  t.ok(!sinC, 'sin Canvas nada lanza', sinC && String(sinC.stack || sinC));
  s.cerrar();

  /* ===== 16. Sin el catálogo ===== */
  const q = banco.cargar(['papel.js', 'reloj.js', 'anim.js', 'escena.js', TITERE], {});
  t.ok(q.errores.length === 0 && q.PP.titeres.muneco() === null, 'sin el catálogo, PP.titeres.muneco devuelve null y nada lanza', q.errores);
  q.cerrar();

  /* ===== 17. Con entrada.js: el títere se toma y se lleva como cualquier pieza =====
     entrada.js es de otro módulo de esta tanda: si todavía no está, esta parte se salta y lo dice. */
  if (fs.existsSync(path.join(banco.PAPEL, 'entrada.js'))) {
    const e = banco.cargar(['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', 'entrada.js', TITERE], { dpr: 2 });
    const P2 = e.PP, c2 = e.doc.getElementById('banco');
    banco.rect(c2, 0, 0, 800, 450);
    const E2 = P2.escena(c2, { nombre: 'Mesa' });
    E2.el.setPointerCapture = () => {}; E2.el.releasePointerCapture = () => {};
    const en = typeof P2.entrada === 'function' ? P2.entrada(E2) : null;
    t.ok(e.errores.length === 0 && !!en, 'con entrada.js carga sin errores y hay entrada', e.errores);
    if (en) {
      const Mt = P2.titeres.muneco({ escala: 0.4 }), nt = Mt.nodo(E2, { x: 300, y: 250, nombre: 'Pal', toque: true });
      const ev = [];
      en.tomable(nt, { alTomar: () => ev.push('tomar'), alCancelar: (n, motivo) => ev.push('cancelar:' + motivo) });
      P2.reloj.avanzar(50);
      t.ok(nt.arrastra === true && !!nt.el, 'el nodo del títere queda tomable y con su botón del espejo');
      t.ok(Mt.ciclo('respira') === true, 'respira arranca antes de tomarlo');
      const P = (tipo, x, y, sobre) => banco.puntero(e.w, sobre || E2.lienzo, tipo, x, y);
      P('pointerdown', 300, 250, nt.el);
      [[330, 250], [380, 230], [420, 200]].forEach(q => P('pointermove', q[0], q[1], nt.el));
      P2.reloj.avanzar(300);
      const st = en.estado(), bx = P2.anim.base(nt, 'x'), by = P2.anim.base(nt, 'y');
      t.ok(st.tomada === nt || st.tomada === nt.id, 'arrastrado con el puntero, el títere queda tomado', String(st.tomada && (st.tomada.id || st.tomada)));
      t.ok(nt.elev > 0.5 && cerca(bx, 420, 2) && cerca(by, 200, 2), 'se levanta y sigue al puntero', [nt.elev, bx, by]);
      banco.borrar(E2.lienzo); E2.pedir(); P2.reloj.avanzar(16.67);
      const cT = P2.capas(Mt.hueso('torso')._pz), dT = banco.dibujos(E2.lienzo);
      t.ok(dT.filter(x => x.img === cT.sombra).length === 2 && dT.filter(x => x.img === cT.cara).length === 1,
        'tomado va con sombra viva: la del tablero, la suya y la cara', dT.filter(x => x.img === cT.sombra).length);
      t.ok(Mt.estado().ambiente.indexOf('respira') >= 0, 'y sigue respirando mientras lo llevan', Mt.estado());
      P('pointerup', 420, 200);
      P2.reloj.avanzar(1200);
      t.ok(nt.x === 300 && nt.y === 250 && nt.elev === 0, 'soltado sin destino vuelve a su casa y se posa', [nt.x, nt.y, nt.elev]);
      t.igual(ev, ['tomar', 'cancelar:sin-destino'], 'avisa tomar y cancelar, una vez cada uno');
      Mt.destruir();
      P2.reloj.avanzar(100);
      t.ok(en.estado().tomables === 0 || en.estado().tomada === null, 'al destruir el títere la entrada no se queda con él', en.estado());
    }
    e.cerrar();
  } else console.log('  (sin assets/papel/entrada.js: no se prueba tomar el títere)');

  /* ===== 19. Regresiones de la revisión ===== */
  { const g = banco.cargar(MODULOS, { dpr: 2 });
  const G = g.PP, cg = g.doc.getElementById('banco');
  G.ajustes.aplanar = false;
  banco.rect(cg, 0, 0, 800, 450);
  const Eg = G.escena(cg, { nombre: 'Regresiones' });
  /* t.mirar seguido, a mitad del volteo: la magnitud no se pierde. */
  const Mm = G.titeres.muneco({ escala: 0.5 }), nm = Mm.nodo(Eg, { x: 200, y: 300 });
  Mm.mirar('izq'); G.reloj.avanzar(70);
  Mm.mirar('der'); G.reloj.avanzar(75);
  t.ok(Mm.espejado() === false, 'espejado da el lado pedido aunque el volteo vaya a la mitad', nm.escalaX);
  Mm.mirar('izq'); G.reloj.avanzar(500);
  t.ok(nm.escalaX === -1 && Mm.espejado() === true, 'tres mirar seguidos dejan el títere entero (escalaX -1, no aplastado)', nm.escalaX);
  Mm.mirar('der'); Mm.mirar('izq'); Mm.mirar('der'); G.reloj.avanzar(500);
  t.ok(nm.escalaX === 1, 'y de vuelta queda en 1', nm.escalaX);
  const nm2 = Mm.nodo(Eg, { x: 200, y: 300, escalaX: -0.5 });
  t.ok(Mm.espejado() === true, 'un nodo nacido con escalaX negativa cuenta como espejado');
  const Ml = G.titeres.muneco({ escala: 0.3 }), nl = Ml.nodo(Eg, { x: 50, y: 50, escalaX: -1 });
  nl.quitar();
  t.ok(Ml.espejado() === true, 'y lo recuerda aunque le quiten el nodo');
  Ml.destruir();
  Mm.mirar('der'); G.reloj.avanzar(70); Mm.mirar('izq'); G.reloj.avanzar(500);
  t.ok(nm2.escalaX === -0.5, 'la magnitud de escalaX con que nació el nodo se conserva', nm2.escalaX);
  /* Una pose pedida a mitad del volteo usa el brazo del lado al que va. */
  Mm.mirar('der', { ms: 0 }); Mm.pose('quieto', { ms: 0 }); G.reloj.avanzar(20);
  Mm.mirar('izq', { ms: 200 }); G.reloj.avanzar(40);
  const aMitad = nm2.escalaX;
  Mm.pose('senala', { lado: 'izq', ms: 0 }); G.reloj.avanzar(20);
  t.ok(aMitad > 0 && Mm.espejado() === true && cerca(Mm.hueso('brazoDer').angulo, -1.72, 1e-9),
    'señalar a mitad del volteo usa el brazo del lado al que va', [aMitad, Mm.hueso('brazoDer').angulo]);
  G.reloj.avanzar(400);
  Mm.destruir();
  /* Títeres cuya escena se destruye sin t.destruir: salen de la lista de calidad y no se rehacen. */
  const muertos = [];
  for (let i = 0; i < 5; i++) {
    const Ex = G.escena(cg, { nombre: 'Efímera' });
    const Mx = G.titeres.muneco({ escala: 0.3 });
    Mx.nodo(Ex, { x: 100, y: 100 });
    let veces = 0; const r0 = Mx.refrescar; Mx.refrescar = function () { veces++; return r0.apply(this, arguments); };
    let mira = 0; const o0 = Mx._olvidar; Mx._olvidar = function () { mira++; return o0.apply(this, arguments); };
    muertos.push({ M: Mx, veces: () => veces, mira: () => mira });
    Ex.destruir();
  }
  const Mv = G.titeres.muneco({ escala: 0.3 }); Mv.nodo(Eg, { x: 300, y: 200 });
  let vivas = 0; const rv = Mv.refrescar; Mv.refrescar = function () { vivas++; return rv.apply(this, arguments); };
  const nivel0 = G.calidad.nivel();
  G.calidad.fijar(nivel0 === 0 ? 1 : 0, 'prueba'); G.reloj.avanzar(50);
  t.ok(vivas === 1, 'el títere vivo se rehace al cambiar la calidad', vivas);
  t.ok(muertos.every(x => x.veces() === 0), 'los títeres de escenas destruidas no se rehacen', muertos.map(x => x.veces()));
  t.ok(muertos.every(x => x.M.estado().nodo === false && x.M.hueso('torso').escena === null), 'y sueltan su escena', muertos.map(x => x.M.estado().nodo));
  G.calidad.fijar(nivel0, 'prueba'); G.reloj.avanzar(50);
  t.ok(vivas === 2 && muertos.every(x => x.veces() === 0), 'tampoco en el cambio siguiente', vivas);
  t.ok(muertos.every(x => x.mira() === 1), 'y salieron de la lista de calidad: en el segundo cambio ya no se miran', muertos.map(x => x.mira()));
  /* El ciclo también suelta al títere cuando le quitan el nodo. */
  const Mc = G.titeres.muneco({ escala: 0.3 }), Ec = G.escena(cg, { nombre: 'Ciclo' });
  Mc.nodo(Ec, { x: 100, y: 100 }); Mc.ciclo('respira');
  let vc = 0; const rc = Mc.refrescar; Mc.refrescar = function () { vc++; return rc.apply(this, arguments); };
  Ec.destruir(); G.reloj.avanzar(50);
  t.ok(Mc.hueso('torso').escena === null, 'el ciclo de un títere sin escena lo suelta', Mc.estado());
  G.calidad.fijar(G.calidad.nivel() === 0 ? 1 : 0, 'prueba'); G.reloj.avanzar(50);
  t.ok(vc === 0, 'y ese títere no se rehace al cambiar la calidad', vc);
  /* Los gestos de un títere simple no acumulan manejadores. */
  const Sg = G.titeres.simple(G.catalogo.animal({ valor: 'cat' }));
  Sg.nodo(Eg, { x: 500, y: 300 });
  for (let i = 0; i < 30; i++) { Sg.pose(i % 2 ? 'salta' : 'asiente'); G.reloj.avanzar(900); }
  t.ok(Sg._ondas() <= 2, 'treinta gestos seguidos no dejan manejadores viejos guardados', Sg._ondas());
  Sg.destruir(); Mv.destruir(); Mc.destruir();
  g.cerrar(); }

  /* ===== 18. El archivo: ES5 y sin relojes propios ===== */
  const fuente = fs.readFileSync(path.isAbsolute(TITERE) ? TITERE : path.join(banco.PAPEL, TITERE), 'utf8');
  const codigo = fuente.replace(/\/\*[\s\S]*?\*\//g, '');
  t.ok(!/\b(let|const|class|import)\s/.test(codigo) && !/=>/.test(codigo) && !/`/.test(codigo), 'titere.js es ES5: sin let, const, class, import, flechas ni plantillas');
  t.ok(!/requestAnimationFrame|setTimeout|setInterval|localStorage|XMLHttpRequest|fetch\(/.test(codigo), 'sin relojes propios, sin almacenamiento y sin peticiones');
  t.ok(!/shadowBlur|\.filter\b|createPattern|getImageData|createElement/.test(codigo), 'sin sombras por cuadro, filtros, patrones ni lienzos nuevos');
}

/* ---------- Control negativo: cada copia rota tiene que hacer fallar las pruebas ---------- */
async function control() {
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'titere.js'), 'utf8');
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0;
  const rutas = [];
  const una = (mu, i) => new Promise(listo => {
    const [nombre, buscar, poner] = mu, veces = fuente.split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en titere.js (tiene que ser una)'); return listo(); }
    const ruta = path.join(dir, 'titere_control_' + i + '.js');
    rutas.push(ruta);
    fs.writeFileSync(ruta, fuente.replace(buscar, () => poner));
    const env = Object.assign({}, process.env, { TITERE_ARCHIVO: ruta, TITERE_SIN_CONTROL: '1' });
    execFile(process.execPath, [__filename], { env, maxBuffer: 1 << 24 }, (err, salida) => {
      const fallas = String(salida).match(/^ {2}FALLA .*$/gm) || [];
      if (!err) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
      else console.log('  rechazada «' + nombre + '»: ' + (fallas.length ? fallas.length + ' falla(s), p. ej. ' + fallas[0].trim().slice(6, 110) : 'se cayó: ' + String(err.message).split('\n').slice(-2)[0]));
      listo();
    });
  });
  let sig = 0;
  const hilo = async () => { while (sig < MUTACIONES.length) { const i = sig++; await una(MUTACIONES[i], i); } };
  await Promise.all([hilo(), hilo(), hilo(), hilo()]);
  rutas.forEach(r => { try { fs.rmSync(r, { force: true }); } catch (e) { /* queda en _local/papel/ */ } });
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de los títeres: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}

(async () => {
  const soloControl = process.argv.includes('--control');
  if (!soloControl) { main(); t.fin(); }
  if (soloControl || (!process.env.TITERE_SIN_CONTROL && !process.env.TITERE_ARCHIVO && !process.exitCode)) await control();
})().catch(e => { console.error(e); process.exit(1); });
