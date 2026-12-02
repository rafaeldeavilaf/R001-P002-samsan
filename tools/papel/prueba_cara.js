/* Pruebas de assets/papel/cara.js y del hueso con dibujo propio de titere.js (contrato: docs/motor-papel.md, 3.12).
   USO: node tools/verify_papel.js cara                 las pruebas y, después, el control negativo
        CARA_SIN_CONTROL=1 node tools/papel/prueba_cara.js   solo las pruebas
   Cada copia rota de MUTACIONES tiene que hacer fallar estas pruebas. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('cara');
const ARCH = { 'cara.js': process.env.CARA_ARCHIVO ? path.resolve(process.env.CARA_ARCHIVO) : 'cara.js', 'titere.js': process.env.TITERE_ARCHIVO ? path.resolve(process.env.TITERE_ARCHIVO) : 'titere.js' };
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', ARCH['titere.js'], ARCH['cara.js']];

/* [archivo, nombre, texto (una sola vez), reemplazo] */
const MUTACIONES = [
  ['cara.js', 'la exageración no cuenta', '* (k === \'cierre\' ? 1 : G.exagera)', '* 1'],
  ['cara.js', 'los párpados no tienen tope', "v = tope(v, 0, 0.6);", 'v = v;'],
  ['cara.js', 'mirarA no cuenta el giro del hueso', 'K._px = (r.d * dx - r.c * dy) / det; K._py = (r.a * dy - r.b * dx) / det;', 'K._px = dx; K._py = dy;'],
  ['cara.js', 'la pupila se sale de su tope', 'k = Math.min(1, k / LEJOS) / k;', 'k = 1 / LEJOS;'],
  ['cara.js', 'la vida arranca con movimiento reducido', 'if (reducido() || !PP.reloj || !enPie()) return false;', 'if (!PP.reloj || !enPie()) return false;'],
  ['cara.js', 'la vida no parpadea', 'if (faltaParpadeo <= 0) { K.parpadear(); sorteaParpadeo(); }', ''],
  ['cara.js', 'la vida pide un cuadro siempre', '        mas = true;\n      }\n      return mas;', '        mas = true; pedir();\n      }\n      return mas;'],
  ['cara.js', 'seguir no se suelta al quitar el nodo', "else if (q.quitado === true || (tiene.call(q, 'escena') && !q.escena)) {", 'else if (false) {'],
  ['cara.js', 'seguir mantiene despierto el reloj', 'S.gx = K._px; S.gy = K._py; S.ga = 1; return false; }', 'S.gx = K._px; S.gy = K._py; S.ga = 1; return true; }'],
  ['cara.js', 'sigue viva sin nodo', 'if (!enPie()) { viva = false; sigue = null; return false; }', ''],
  ['cara.js', 'la boca no cambia', 'bocaA = b; S.bocaF = 0; meta.bocaF = 1; }', 'S.bocaF = 0; meta.bocaF = 1; }'],
  ['cara.js', 'el ojo cerrado no se cierra', 'if (up >= 0.86) {', 'if (false) {'],
  ['cara.js', 'las piezas no se rehacen con otra resolución', 'if (pzs && dprPz === PP.dpr() && fibraPz === PP.ajustes.fibra) return pzs;', 'if (pzs) return pzs;'],
  ['cara.js', 'mirar no corta lo que sigue', '      sigue = null;\n      if (dx === null)', '      if (dx === null)'],
  ['cara.js', 'las semillas vecinas parpadean juntas', 'for (i = 0; i < 6; i++) dado();', ''],
  ['cara.js', 'las dos cejas con el mismo número', 'ceja(ctx, P, 1, S.cyd, S.cad);', 'ceja(ctx, P, 1, S.cyi, S.cai);'],
  ['titere.js', 'el hueso que se dibuja solo no sigue a su padre', 'ctx.transform(h._ma, h._mb, h._mc, h._md, h._me, h._mf);\n          h._dib(ctx, n, h);', 'h._dib(ctx, n, h);'],
  ['titere.js', 'su caja no cuenta', 'if (!h._pz && !h._dib) continue;', 'if (!h._pz) continue;'],
  ['titere.js', 'donde no cuenta el volteo', 'ex = nodo.escala * nodo.escalaX; ey = nodo.escala * nodo.escalaY;\n      co = nodo.angulo', 'ex = nodo.escala; ey = nodo.escala * nodo.escalaY;\n      co = nodo.angulo'],
  ['titere.js', 'rueda no da la vuelta', "angulo: DOS_PI, ms: 900", "angulo: 1, ms: 900"],
  ['titere.js', 'el muñeco con cara conserva los ojos viejos', 'delete huesos.ojos; delete huesos.nariz; delete huesos.boca;', '']
];

function main() {
  const b = banco.cargar(MODULOS, { dpr: 2 }), PP = b.PP, doc = b.doc, C = PP.catalogo;
  t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
  if (!t.ok(typeof PP.cara === 'function' && PP.titeres && typeof PP.titeres.objeto === 'function', 'PP.cara y PP.titeres.objeto existen')) return;
  const cerca = (x, y, m) => Math.abs(x - y) <= (m === undefined ? 0.01 : m);
  const cont = doc.getElementById('banco');
  banco.rect(cont, 0, 0, 800, 450);
  const E = PP.escena(cont, { ancho: 800, alto: 450, nombre: 'Banco' });
  const correr = ms => PP.reloj.avanzar(ms);
  const fresco = () => { banco.borrar(E.lienzo); E.pedir(); correr(17); return banco.dibujos(E.lienzo); };
  const bola = () => PP.pieza({ clave: 'bola', forma: PP.formas.circulo(80), recto: true, color: '#E58A3C', altura: 3 });

  /* ===== 1. Datos ===== */
  const NOMBRES = ['neutra', 'feliz', 'sorprendido', 'curioso', 'pensando', 'concentrado', 'orgulloso', 'casi'];
  t.igual(Object.keys(PP.cara.expresiones), NOMBRES, 'las ocho expresiones');
  t.ok(NOMBRES.every(n => !PP.cara.expresiones[n].boca || PP.cara.bocas.includes(PP.cara.expresiones[n].boca)), 'cada expresión usa una boca que existe');
  const firmas = NOMBRES.map(n => JSON.stringify(PP.cara.expresiones[n]));
  t.ok(new Set(firmas).size === 8, 'no hay dos expresiones iguales');
  t.ok(NOMBRES.every(n => { const q = PP.cara.expresiones[n]; return !(q.cai < -0.05) && !(q.cad < -0.05); }), 'ninguna expresión lleva cejas de enojo');

  /* ===== 2. Objeto con cara: dibujo, caja y donde ===== */
  const T = PP.titeres.objeto({ pieza: bola, cara: { y: -10 } });
  t.ok(T && T.cara && typeof T.cara.expresion === 'function' && T.hueso('cara'), 'el objeto trae su cara');
  t.ok(PP.titeres.objeto({}) === null && PP.titeres.objeto({ pieza: () => null }) === null, 'sin pieza, null');
  t.ok(T.donde('cara') === null, 'sin nodo, donde es null');
  t.ok(T.cara.vida(true) === false, 'sin nodo no hay vida');
  const n = T.nodo(E, { x: 200, y: 200 }), S = T.cara._s;
  let d = fresco();
  const pz0 = d.length;
  t.ok(pz0 >= 8, 'se dibujan cuerpo, ojos, cejas, nariz y boca', pz0);
  const don = T.donde('cara');
  t.ok(cerca(don.x, 200) && cerca(don.y, 190) && cerca(don.a, 1) && cerca(don.d, 1), 'donde: el origen de la cara en la escena', don);
  /* La boca sigue al padre: con la pelota girada un cuarto, la boca queda a un lado. */
  const centro = q => banco.punto(q, q.x + q.w / 2, q.y + q.h / 2);
  T.hueso('cuerpo').angulo = Math.PI / 2;
  d = fresco();
  const boca90 = centro(d[d.length - 1]);
  t.ok(boca90[0] < 2 * 200 - 60 && cerca(boca90[1], 400, 30), 'girada un cuarto, la boca queda a un lado del cuerpo', boca90);
  T.hueso('cuerpo').angulo = 0;
  /* La caja cuenta aunque el cuerpo sea chico. */
  const chico = PP.titeres.objeto({ pieza: () => PP.pieza({ forma: PP.formas.rect(10, 10), recto: true, color: '#333333' }), cara: {} });
  t.ok(chico.tam.w > 100 && chico.reposo.h > 100, 'la caja del títere cuenta la de la cara', [chico.tam.w, chico.reposo.h]);
  t.ok(E.estado && cerca(T.reposo.w, 160, 1), 'el objeto mide lo de su pieza cuando la cara cabe dentro', T.reposo.w);
  T.pose('rueda'); correr(450);
  t.ok(cerca(T.hueso('cuerpo').angulo, Math.PI, 0.5), 'rueda: a la mitad va de cabeza', T.hueso('cuerpo').angulo);
  correr(700);
  t.ok(T.hueso('cuerpo').angulo === 0, 'rueda: termina exacta donde estaba');

  /* ===== 3. Expresiones ===== */
  const K = T.cara;
  let m = K.expresion('feliz');
  correr(60); const medio = S.cyi; correr(400);
  t.ok(medio < 0 && medio > -6 && cerca(S.cyi, -6) && cerca(S.abajo, 0.3) && m.completa, 'feliz llega suave a sus números', [medio, S.cyi, S.abajo]);
  t.ok(K.estado().expresion === 'feliz', 'estado dice la expresión');
  const imgs = () => fresco().map(q => q.img);
  const bocaFeliz = imgs().pop();
  K.expresion('sorprendido', { ms: 0 }); correr(17);
  t.ok(imgs().pop() !== bocaFeliz, 'cambia la boca');
  t.ok(K.expresion('furia').activa === false && K.estado().expresion === 'sorprendido', 'una que no existe no hace nada');
  K.expresion('curioso', { ms: 0 }); d = fresco();
  const cejas = d.slice(-4, -2).map(q => centro(q)[1]);
  t.ok(Math.abs(cejas[0] - cejas[1]) > 15, 'curioso levanta una sola ceja', cejas);
  K.expresion('orgulloso', { ms: 0 });
  const antes = fresco().length;
  t.ok(S.cierre === 1, 'orgulloso cierra los ojos');
  banco.borrar(E.lienzo); E.pedir(); correr(17);
  t.ok(!banco.llamadas(E.lienzo).some(q => q[0] === 'arc'), 'con los ojos cerrados no se dibuja pupila', antes);
  K.expresion({ cyi: -4, boca: 'ancha' }, { ms: 0 });
  t.ok(S.cyi === -4 && K.estado().expresion === 'propia', 'acepta números propios');
  K.expresion({ arriba: 5, ojo: 9, mx: 7 }, { ms: 0 });
  t.ok(S.arriba <= 0.6 && S.ojo <= 1.3 && S.mx === 1, 'los números tienen tope', [S.arriba, S.ojo, S.mx]);
  K.expresion('neutra', { ms: 0 });
  t.ok(S.cyi === 0 && S.arriba === PP.cara.neutra.arriba, 'neutra vuelve a cero');
  const timido = PP.cara({ caracter: { exagera: 0.4 } }), teatral = PP.cara({ caracter: { exagera: 1.4 } });
  timido.expresion('sorprendido', { ms: 0 }); teatral.expresion('sorprendido', { ms: 0 });
  t.ok(cerca(timido._s.cyi, -5.2) && cerca(teatral._s.cyi, -18.2), 'el carácter exagera o suaviza', [timido._s.cyi, teatral._s.cyi]);
  teatral.expresion('concentrado', { ms: 0 });
  t.ok(teatral._s.abajo <= 0.6, 'con exageración los párpados no pasan del tope');
  Object.keys(PP.cara.estilos).forEach(es => {
    const q = PP.titeres.objeto({ pieza: bola, cara: { estilo: es } }), nq = q.nodo(E, { x: 500, y: 200 });
    let bien = true;
    NOMBRES.forEach(nom => { q.cara.expresion(nom, { ms: 0 }); if (fresco().length < 12) bien = false; });
    t.ok(bien && b.errores.length === 0, 'estilo ' + es + ': las ocho expresiones se dibujan sin error', b.errores);
    q.destruir();
  });

  /* ===== 4. Mirada ===== */
  K.mirarA(900, 190, { ms: 0 }); correr(17);
  t.ok(cerca(S.gx, 1, 0.01) && cerca(S.gy, 0, 0.05) && S.ga === 1, 'mirarA a la derecha lejos: al tope', [S.gx, S.gy]);
  K.mirarA(900, 890, { ms: 0 }); correr(17);
  t.ok(cerca(Math.hypot(S.gx, S.gy), 1, 0.02), 'mirarA en diagonal lejos: tampoco pasa del tope', [S.gx, S.gy]);
  K.mirarA(265, 190, { ms: 0 }); correr(17);
  t.ok(S.gx > 0.4 && S.gx < 0.6, 'mirarA cerca: a medias', S.gx);
  T.hueso('cuerpo').angulo = Math.PI / 2; K.mirarA(900, 190, { ms: 0 }); correr(17);
  t.ok(Math.abs(S.gx) < 0.2 && S.gy < -0.9, 'mirarA con la cara girada cuenta el giro', [S.gx, S.gy]);
  T.hueso('cuerpo').angulo = 0;
  T.mirar('izq', { ms: 0 }); correr(40); K.mirarA(900, 190, { ms: 0 }); correr(17);
  t.ok(S.gx < -0.9, 'mirarA volteado cuenta el volteo', S.gx);
  T.mirar('der', { ms: 0 }); correr(40);
  K.mirar(null, 0, { ms: 0 }); correr(17);
  t.ok(S.ga === 0 && K.estado().mirando === false, 'mirar(null) suelta la mirada');
  t.ok(K.mirarA('x', 1).activa === false && K.mirar('x', 2).activa === false, 'mirar con datos malos no hace nada');
  const meta = E.nodo({ pieza: bola(), x: 700, y: 190, escala: 0.2 });
  K.seguir(meta); correr(800);
  t.ok(S.gx > 0.95, 'seguir llega a donde está el nodo', S.gx);
  let pedidos = 0; const orig = E.pedir; E.pedir = function () { pedidos++; return orig.apply(E, arguments); };
  correr(500);
  t.ok(pedidos === 0, 'quieto, seguir no pide cuadros', pedidos);
  t.ok(K._paso(17) === false, 'quieto, seguir no mantiene despierto el reloj');
  E.pedir = orig;
  meta.x = 10; E.pedir(); correr(800);
  t.ok(S.gx < -0.95, 'si el nodo se mueve, los ojos van tras él', S.gx);
  K.mirar(0, 0); t.ok(K.estado().siguiendo === false, 'mirar corta lo que seguía');
  K.seguir(meta); meta.quitar(); E.pedir(); correr(600);
  t.ok(K.estado().siguiendo === false && S.ga < 0.05, 'al quitar el nodo que seguía, suelta la mirada', [K.estado(), S.ga]);

  /* ===== 5. Parpadeo y vida ===== */
  let maxP = 0;
  K.parpadear();
  for (let i = 0; i < 20; i++) { correr(16.67); maxP = Math.max(maxP, S.parpado); }
  t.ok(maxP > 0.86 && S.parpado === 0, 'un parpadeo cierra y vuelve a abrir exacto', [maxP, S.parpado]);
  t.ok(K.vida(true) === true && K.estado().vida, 'vida arranca');
  let cierres = 0, arriba = false, pide = 0, cuadros = 0;
  E.pedir = function () { pide++; return orig.apply(E, arguments); };
  for (let i = 0; i < 60 * 40; i++) { const p0 = pide; correr(16.67); if (pide > p0) cuadros++; const c = S.parpado > 0.5; if (c && !arriba) cierres++; arriba = c; }
  E.pedir = orig;
  t.ok(cierres >= 6 && cierres <= 14, 'en 40 s parpadea entre 6 y 14 veces', cierres);
  t.ok(cuadros < 60 * 40 * 0.2, 'con vida, la mayor parte del tiempo no se redibuja', cuadros);
  K.vida(false); correr(400);
  /* Dos caras con semillas vecinas no parpadean a la vez. */
  const par = [5, 9].map(sem => { const q = PP.titeres.objeto({ pieza: bola, cara: { semilla: sem } }); q.nodo(E, { x: 600, y: 300 }); q.cara.vida(true); return q; });
  const primero = [0, 0];
  for (let i = 1; i < 60 * 8; i++) { correr(16.67); par.forEach((q, j) => { if (!primero[j] && q.cara._s.parpado > 0.5) primero[j] = i; }); }
  t.ok(primero[0] && primero[1] && Math.abs(primero[0] - primero[1]) > 15, 'dos caras con semillas vecinas no parpadean a la vez', primero);
  par.forEach(q => q.destruir());
  t.ok(K._quiere() === false, 'sin vida ni nada que seguir, se apaga');

  /* ===== 6. Camina y cambia de expresión a la vez ===== */
  const M = PP.titeres.muneco({ cara: {} }), P0 = PP.titeres.muneco();
  t.ok(M.hueso('cara') && !M.hueso('ojos') && !M.hueso('boca') && P0.hueso('ojos') && !P0.hueso('cara'), 'el muñeco con cara cambia los ojos, la nariz y la boca; el de siempre no');
  M.nodo(E, { x: 400, y: 250, escala: 0.5 });
  M.ciclo('camina'); correr(300); M.cara.expresion('feliz'); correr(400);
  t.ok(M.estado().ciclo === 'camina' && cerca(M.cara._s.cyi, -6), 'camina y cambia de expresión a la vez', M.estado());
  M.pose('saluda'); correr(400);
  t.ok(cerca(M.cara._s.cyi, -6), 'una pose no borra la expresión');
  M.pose('piensa'); correr(400);
  const man = M.donde('manoIzq'), car = M.donde('cara');
  t.ok(man.y > car.y + 0.5 * 64, 'piensa con cara: la mano queda debajo de la boca', [man.y, car.y]);

  /* ===== 7. Movimiento reducido, calidad, final ===== */
  PP.ajustes.movimiento = false;
  t.ok(K.vida(true) === false, 'con movimiento reducido no hay vida');
  K.expresion('feliz'); correr(34);
  t.ok(cerca(S.cyi, -6), 'con movimiento reducido la expresión salta al final', S.cyi);
  PP.ajustes.movimiento = true;
  M.destruir();
  const viejas = imgs(); PP.ajustes.dprMax = 1; PP.limpiar(); const nuevas = imgs();
  t.ok(viejas[viejas.length - 1] !== nuevas[nuevas.length - 1], 'al cambiar la resolución se rehacen las piezas de la cara');
  PP.ajustes.dprMax = 3;
  K.vida(true); n.quitar(); correr(100);
  t.ok(K.estado().vida === false, 'sin su nodo, la vida se apaga sola');
  t.ok(b.errores.length === 0, 'ningún error en toda la prueba', b.errores);

  const s = banco.cargar(MODULOS, { sinCanvas: true });
  const Ts = s.PP.cara({});
  Ts.expresion('feliz'); Ts.parpadear(); Ts.mirar(1, 0); Ts.mirarA(3, 4); Ts.seguir({ x: 1, y: 1 }); Ts.vida(true); s.PP.reloj.avanzar(500);
  t.ok(s.errores.length === 0, 'sin Canvas ni títere no lanza errores', s.errores);
}

/* ---------- Control negativo ---------- */
async function control() {
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  const fuentes = {}; ['cara.js', 'titere.js'].forEach(f => { fuentes[f] = fs.readFileSync(path.join(banco.PAPEL, f), 'utf8').replace(/\r\n/g, '\n'); });
  let mal = 0, sig = 0;
  const una = (mu, i) => new Promise(listo => {
    const [arch, nombre, buscar, poner] = mu, veces = fuentes[arch].split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto aparece ' + veces + ' veces en ' + arch); return listo(); }
    const ruta = path.join(dir, 'cara_control_' + i + '.js');
    fs.writeFileSync(ruta, fuentes[arch].replace(buscar, () => poner));
    const env = Object.assign({}, process.env, { CARA_SIN_CONTROL: '1' });
    env[arch === 'cara.js' ? 'CARA_ARCHIVO' : 'TITERE_ARCHIVO'] = ruta;
    execFile(process.execPath, [__filename], { env, maxBuffer: 1 << 24, timeout: 120000 }, (err, salida) => {
      const f = String(salida).match(/^ {2}FALLA .*$/gm) || [];
      if (!err) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
      else console.log('  rechazada «' + nombre + '»: ' + (f.length ? f[0].trim().slice(6, 110) : 'se cayó'));
      try { fs.rmSync(ruta, { force: true }); } catch (e) { /* queda en _local/papel/ */ }
      listo();
    });
  });
  const hilo = async () => { while (sig < MUTACIONES.length) { const i = sig++; await una(MUTACIONES[i], i); } };
  await Promise.all([hilo(), hilo(), hilo(), hilo()]);
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de las caras: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}
(async () => {
  main(); t.fin();
  if (!process.env.CARA_SIN_CONTROL && !process.exitCode) await control();
})().catch(e => { console.error(e); process.exit(1); });
