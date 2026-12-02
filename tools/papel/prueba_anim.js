/* Pruebas de assets/papel/anim.js: interpolación, ondas, secuencias, gestos, movimiento reducido y sueño del reloj.
   USO: node tools/verify_papel.js anim               las pruebas y, después, el control negativo
        node tools/papel/prueba_anim.js --control     solo el control negativo
        node tools/papel/prueba_anim.js --sin-control solo las pruebas */
'use strict';
const banco = require('./banco');
const t = banco.informe('anim');
/* Control negativo: SAMSAN_PAPEL_ANIM=<ruta de una copia rota> corre estas mismas pruebas contra esa copia, y deben fallar. */
const ANIM = process.env.SAMSAN_PAPEL_ANIM || 'anim.js';
const SOLO_CONTROL = process.argv.includes('--control');
const SIN_CONTROL = process.argv.includes('--sin-control') || !!process.env.SAMSAN_PAPEL_ANIM;
if (SOLO_CONTROL) { controlAnim(); return; }

const b = banco.cargar(['papel.js', 'reloj.js', ANIM]);
const PP = b.PP, R = PP.reloj, A = PP.anim;
const CUADRO = 1000 / 60;
t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
t.ok(!!A && typeof A.a === 'function', 'PP.anim existe');
t.igual(Object.keys(b.w).filter(k => /SAMSAN/.test(k)), ['SAMSAN_PAPEL'], 'ningún global nuevo');

let pedidos = 0;
const escena = { pedir() { pedidos++; } };
const nodo = extra => Object.assign({ x: 100, y: 100, angulo: 0, escala: 1, escalaX: 1, escalaY: 1, alfa: 1, elev: 0, casa: { x: 100, y: 100 }, escena }, extra || {});
const quieto = () => { A.pararTodo(); R.avanzar(CUADRO); return A.activas(); };

/* ---------- Suscripción única y perezosa ---------- */
t.igual(R.suscritos(), 0, 'no se suscribe al reloj hasta que hay algo que animar');
{
  const o = { x: 0, escena };
  let cambios = 0, fin = 0, ultimoP = -1;
  pedidos = 0;
  const m = A.a(o, { x: 100 }, { ms: 240, curva: 'lineal', alCambiar: (obj, p) => { cambios++; ultimoP = p; }, alTerminar: obj => { fin++; t.ok(obj === o, 'alTerminar recibe el objeto'); } });
  t.igual(R.suscritos(), 1, 'una suscripción al reloj');
  t.ok(m.activa === true && typeof m.parar === 'function' && typeof m.luego === 'function', 'a() devuelve { parar, activa, luego }');
  t.igual(o.x, 0, 'nada cambia antes del primer cuadro');
  R.avanzar(120);
  t.cerca(o.x, 50, 'lineal: a mitad de tiempo va por la mitad', 0.5);
  t.ok(cambios >= 6 && pedidos === cambios, 'alCambiar y escena.pedir() en cada cuadro', { cambios, pedidos });
  t.igual(fin, 0, 'alTerminar no se adelanta');
  R.avanzar(130);
  t.igual(o.x, 100, 'termina exactamente en el valor pedido');
  t.igual(fin, 1, 'alTerminar se dispara una vez');
  t.igual(ultimoP, 1, 'el último alCambiar llega con p = 1');
  t.ok(m.activa === false && m.completa === true, 'el manejador queda inactivo y completo');
  let tarde = null; m.luego(ok => { tarde = ok; });
  t.igual(tarde, true, 'luego() sobre una animación ya terminada corre de una vez con true');
  R.avanzar(100);
  t.igual(fin, 1, 'no se dispara dos veces');
  A.a({ x: 0 }, { x: 1 }); A.a({ y: 0 }, { y: 1 }); A.espera(10);
  t.igual(R.suscritos(), 1, 'sigue habiendo una sola suscripción con muchas animaciones');
  t.igual(quieto(), 0, 'pararTodo() sin objeto deja todo quieto');
}

/* ---------- Valores por defecto, retraso, ms 0 ---------- */
{
  const o = { x: 0 };
  A.a(o, { x: 100 });
  R.avanzar(120);
  t.cerca(o.x, 87.5, 'por defecto: 240 ms y curva «sale» (a la mitad va en 87,5)', 0.6);
  R.avanzar(125); t.igual(o.x, 100, 'y termina a los 240 ms');

  const r = { x: 0 }; let finR = 0;
  A.a(r, { x: 10 }, { ms: 100, retraso: 200, curva: 'lineal', alTerminar: () => finR++ });
  R.avanzar(190); t.igual(r.x, 0, 'durante el retraso no se mueve');
  R.avanzar(60); t.ok(r.x > 0 && r.x < 10, 'después del retraso arranca', r.x);
  R.avanzar(70); t.ok(r.x === 10 && finR === 1, 'y termina');

  const z = { x: 0 }; let finZ = 0;
  const mz = A.a(z, { x: 5 }, { ms: 0, alTerminar: () => finZ++ });
  t.ok(z.x === 0 && finZ === 0 && mz.activa, 'ms 0 no termina dentro de la llamada');
  R.avanzar(CUADRO);
  t.ok(z.x === 5 && finZ === 1 && !mz.activa, 'ms 0 termina en el cuadro siguiente');
  const neg = { x: 0 }; A.a(neg, { x: 5 }, { ms: -50 }); R.avanzar(CUADRO);
  t.igual(neg.x, 5, 'ms negativo se trata como 0');
  const raro = { x: 0 }; A.a(raro, { x: 5 }, { ms: 'pronto' }); R.avanzar(250);
  t.igual(raro.x, 5, 'ms que no es número usa el valor por defecto');
}

/* ---------- Reemplazo sobre la misma propiedad ---------- */
{
  const o = { x: 0, y: 0 };
  const log = [];
  const vieja = A.a(o, { x: 100 }, { ms: 200, curva: 'lineal', alTerminar: () => log.push('vieja') });
  vieja.luego(ok => log.push('luego vieja ' + ok));
  R.avanzar(100);
  const nueva = A.a(o, { x: 0 }, { ms: 100, curva: 'lineal', alTerminar: () => log.push('nueva') });
  t.ok(vieja.activa === false && vieja.completa === false, 'la animación reemplazada queda inactiva y no completa');
  t.igual(log, ['luego vieja false'], 'la reemplazada no dispara alTerminar y su luego recibe false');
  R.avanzar(120);
  t.ok(o.x === 0 && nueva.completa, 'la nueva termina en su valor');
  t.igual(log, ['luego vieja false', 'nueva'], 'solo termina la nueva');

  /* Reemplazo parcial: a la vieja le queda y, sigue con y y sí termina. */
  const p = { x: 0, y: 0 }; let finXY = 0;
  const xy = A.a(p, { x: 100, y: 100 }, { ms: 200, curva: 'lineal', alTerminar: () => finXY++ });
  R.avanzar(100);
  A.a(p, { x: -50 }, { ms: 50, curva: 'lineal' });
  t.ok(xy.activa, 'si le quedan otras propiedades, la vieja sigue');
  R.avanzar(120);
  t.ok(p.x === -50 && p.y === 100 && finXY === 1, 'x va con la nueva, y con la vieja, y la vieja termina', p);
  /* Objetos distintos no se pisan. */
  const q1 = { x: 0 }, q2 = { x: 0 }; let f1 = 0;
  A.a(q1, { x: 1 }, { ms: 50, alTerminar: () => f1++ }); A.a(q2, { x: 1 }, { ms: 50 });
  R.avanzar(70); t.ok(f1 === 1 && q1.x === 1 && q2.x === 1, 'la misma propiedad en otro objeto no reemplaza');
}

/* ---------- parar ---------- */
{
  const o = { x: 0 }; let fin = 0, lu = null;
  const m = A.a(o, { x: 100 }, { ms: 200, curva: 'lineal', alTerminar: () => fin++ });
  m.luego(ok => { lu = ok; });
  R.avanzar(100);
  const donde = o.x;
  m.parar();
  t.ok(o.x === donde && donde > 30 && donde < 70, 'parar() la deja donde va', donde);
  t.ok(fin === 0 && lu === false && m.activa === false, 'parar() no dispara alTerminar y luego recibe false');
  let error = null; try { m.parar(); m.parar(true); } catch (e) { error = e; }
  t.ok(!error && o.x === donde && fin === 0, 'parar dos veces no hace nada ni falla');
  R.avanzar(200); t.igual(o.x, donde, 'después de parar ya no la mueve');

  const o2 = { x: 0 }; const log = [];
  const m2 = A.a(o2, { x: 100 }, { ms: 200, alCambiar: (x, p) => { if (p === 1) log.push('cambia'); }, alTerminar: () => log.push('termina') });
  m2.luego(ok => log.push('luego ' + ok));
  R.avanzar(50); m2.parar(true);
  t.igual(o2.x, 100, 'parar(true) salta al final');
  t.igual(log, ['cambia', 'termina', 'luego true'], 'parar(true) dispara alCambiar, alTerminar y luego, en ese orden');
  const o3 = { x: 0 }; const m3 = A.a(o3, { x: 9 }, { ms: 100, retraso: 500 }); m3.parar(true);
  t.igual(o3.x, 9, 'parar(true) durante el retraso también llega al final');
}

/* ---------- Propiedades que no existen o no son números; objetos inválidos ---------- */
{
  const o = {}; A.a(o, { zeta: 10, escala: 2, alfa: 0 }, { ms: 100, curva: 'lineal' });
  t.igual([o.zeta, o.escala, o.alfa], [0, 1, 1], 'una propiedad que no existe nace con su valor neutro (0, o 1 para escala y alfa)');
  R.avanzar(50); t.ok(o.zeta > 3 && o.zeta < 7 && o.escala > 1.3 && o.escala < 1.7, 'y se anima desde ahí', o);
  R.avanzar(60); t.igual([o.zeta, o.escala, o.alfa], [10, 2, 0], 'hasta el final');

  const s = { nombre: 'carta', x: 0 }; let fin = 0;
  A.a(s, { nombre: 5, x: NaN, y: 'lejos', alfa: Infinity }, { ms: 50, alTerminar: () => fin++ });
  R.avanzar(70);
  t.ok(s.nombre === 'carta' && s.x === 0 && s.y === undefined && s.alfa === undefined && fin === 1, 'lo que no es número se ignora, y la animación igual termina', s);

  let error = null, m = null;
  try { m = A.a(null, { x: 1 }); A.a(undefined, { x: 1 }); A.a(5, { x: 1 }); A.a({ x: 0 }, null); A.a({ x: 0 }); A.onda(null, { x: 1 }); A.pararTodo(null); } catch (e) { error = e; }
  t.ok(!error, 'objetos o destinos inválidos no lanzan error', error && error.message);
  t.ok(m && m.activa === false && typeof m.luego === 'function', 'animar null devuelve un manejador ya parado');
  ['levantar', 'posar', 'volver', 'sacudir', 'pop', 'salir', 'latir', 'flotar', 'voltear'].forEach(g => {
    let e = null, r = null; try { r = A[g](null); } catch (x) { e = x; }
    t.ok(!e && r && r.activa === false, g + '(null) no falla y devuelve un manejador parado', e && e.message);
  });
  quieto();
}

/* ---------- Encadenar dentro de alTerminar; avisos que fallan ---------- */
{
  const o = { x: 0 }; const log = [];
  A.a(o, { x: 10 }, { ms: 50, alTerminar: () => { log.push('a'); A.a(o, { x: 20 }, { ms: 50, alTerminar: () => { log.push('b'); A.a(o, { x: 0 }, { ms: 0, alTerminar: () => log.push('c') }); } }); } });
  R.avanzar(60); t.igual(log, ['a'], 'la primera termina');
  R.avanzar(60); t.igual(log, ['a', 'b', 'c'], 'encadenar dentro de alTerminar funciona (y un ms 0 nacido dentro del cuadro se resuelve en ese cuadro)');
  t.igual(o.x, 0, 'y queda en el valor de la última');

  /* Una cadena sin fin de ms 0 no cuelga el cuadro. */
  let vueltas = 0; const inf = { x: 0 };
  const sinFin = () => { vueltas++; A.a(inf, { x: vueltas }, { ms: 0, alTerminar: sinFin }); };
  sinFin(); R.avanzar(CUADRO);
  t.ok(vueltas > 4 && vueltas <= 20, 'una cadena infinita de ms 0 avanza unas pocas por cuadro y no se cuelga', vueltas);
  quieto(); vueltas = 1e9;

  const ruido = b.w.console.error; let gritos = 0; b.w.console.error = () => { gritos++; };
  const m1 = { x: 0 }, m2 = { x: 0 }; let fin2 = 0;
  A.a(m1, { x: 1 }, { ms: 30, alCambiar: () => { throw new Error('a propósito'); }, alTerminar: () => { throw new Error('a propósito'); } });
  A.a(m2, { x: 1 }, { ms: 30, alTerminar: () => fin2++ });
  R.avanzar(50);
  b.w.console.error = ruido;
  t.ok(m1.x === 1 && m2.x === 1 && fin2 === 1 && gritos >= 2, 'un aviso que lanza error no corta el cuadro ni a las demás', { m1: m1.x, fin2, gritos });
  t.igual(quieto(), 0, 'y no queda nada colgado');
}

/* ---------- Curvas ---------- */
{
  const nombres = ['lineal', 'suave', 'entra', 'sale', 'rebote', 'elastico', 'papel'];
  t.igual(nombres.filter(n => typeof A.curvas[n] === 'function'), nombres, 'están las siete curvas');
  nombres.forEach(n => {
    const f = A.curvas[n];
    t.ok(Math.abs(f(0)) < 1e-9 && Math.abs(f(1) - 1) < 1e-9, n + ': f(0) = 0 y f(1) = 1', [f(0), f(1)]);
  });
  const muestras = n => { const v = []; for (let i = 0; i <= 100; i++) v.push(A.curvas[n](i / 100)); return v; };
  const maxPapel = Math.max(...muestras('papel'));
  t.ok(maxPapel > 1.03 && maxPapel < 1.09, 'papel se pasa poco (entre 3 y 9 %) y asienta', maxPapel);
  t.ok(Math.max(...muestras('elastico')) > 1.1, 'elástico se pasa más');
  t.ok(muestras('rebote').every(v => v >= 0 && v <= 1.0001), 'rebote no se sale de 0 a 1');
  t.ok(['lineal', 'suave', 'entra', 'sale'].every(n => muestras(n).every((v, i, a) => i === 0 || v >= a[i - 1] - 1e-12)), 'lineal, suave, entra y sale no retroceden');
  const o = { x: 0 }, p = { x: 0 }, q = { x: 0 };
  A.a(o, { x: 100 }, { ms: 100, curva: u => u * u }); A.a(p, { x: 100 }, { ms: 100, curva: 'no existe' }); A.a(q, { x: 100 }, { ms: 100, curva: 'entra' });
  R.avanzar(50);
  t.cerca(o.x, 25, 'curva como función', 1);
  t.cerca(p.x, 87.5, 'un nombre de curva que no existe usa la curva por defecto', 1);
  t.cerca(q.x, 12.5, 'curva por nombre', 1);
  R.avanzar(60);
}

/* ---------- Esperas, secuencias y grupos ---------- */
{
  let fin = 0; const e = A.espera(100, { alTerminar: () => fin++ });
  R.avanzar(80); t.ok(e.activa && fin === 0, 'espera(100) no termina a los 80 ms');
  R.avanzar(30); t.ok(!e.activa && e.completa && fin === 1, 'y sí a los 110');
  const e2 = A.espera(500); let lu = null; e2.luego(ok => { lu = ok; }); e2.parar();
  R.avanzar(600); t.igual(lu, false, 'una espera parada avisa con false y no termina');

  const o = { x: 0, y: 0 }; const log = [];
  const s = A.sec([
    () => A.a(o, { x: 10 }, { ms: 50, alTerminar: () => log.push('x') }),
    () => { log.push('instantáneo'); },
    100,
    [() => A.a(o, { y: 5 }, { ms: 50, alTerminar: () => log.push('y') }), () => A.a(o, { x: 20 }, { ms: 80, alTerminar: () => log.push('x2') })],
    () => A.a(o, { x: 0 }, { ms: 50, alTerminar: () => log.push('x3') })
  ]);
  s.luego(ok => log.push('fin ' + ok));
  R.avanzar(40); t.igual(log, [], 'sec: el primer paso corre solo');
  t.igual(o.y, 0, 'sec: los pasos siguientes no arrancan antes');
  R.avanzar(30); t.igual(log, ['x', 'instantáneo'], 'sec: al terminar el primero sigue, y una función sin manejador es un paso instantáneo');
  R.avanzar(80); t.igual(o.y, 0, 'sec: un número es una espera');
  R.avanzar(90); t.igual(log, ['x', 'instantáneo', 'y'], 'sec: un arreglo dentro corre junto');
  R.avanzar(150); t.igual(log, ['x', 'instantáneo', 'y', 'x2', 'x3', 'fin true'], 'sec: termina en orden y avisa con true');
  t.ok(!s.activa && s.completa && o.x === 0 && o.y === 5, 'sec: manejador completo y valores finales');

  /* Un paso cortado corta la sec. */
  const c = { x: 0, y: 0 }; const logC = [];
  const sc = A.sec([() => A.a(c, { x: 10 }, { ms: 100 }), () => { logC.push('no debería'); return A.a(c, { y: 10 }, { ms: 100 }); }]);
  sc.luego(ok => logC.push('fin ' + ok));
  R.avanzar(50); A.pararTodo(c); R.avanzar(300);
  t.igual(logC, ['fin false'], 'sec: si un paso se corta, la sec se corta y no sigue');
  t.igual(c.y, 0, 'sec cortada: el paso siguiente no corrió');

  /* parar() y parar(true) de una sec. */
  const d = { x: 0, y: 0 }; const logD = [];
  const sd = A.sec([() => A.a(d, { x: 10 }, { ms: 100, alTerminar: () => logD.push('x') }), () => A.a(d, { y: 10 }, { ms: 100, alTerminar: () => logD.push('y') })]);
  R.avanzar(50); sd.parar(); R.avanzar(300);
  t.ok(!sd.activa && !sd.completa && logD.length === 0 && d.x > 0 && d.x < 10 && d.y === 0, 'sec.parar() corta el paso en curso y no corre los demás', d);
  const f = { x: 0, y: 0 }; const logF = [];
  const sf = A.sec([() => A.a(f, { x: 10 }, { ms: 100, alTerminar: () => logF.push('x') }), 200, () => A.a(f, { y: 10 }, { ms: 100, alTerminar: () => logF.push('y') }), () => { logF.push('z'); }]);
  sf.luego(ok => logF.push('fin ' + ok));
  R.avanzar(50); sf.parar(true);
  t.igual([f.x, f.y], [10, 10], 'sec.parar(true) lleva todo a su final');
  t.igual(logF, ['x', 'y', 'z', 'fin true'], 'sec.parar(true) dispara los avisos en orden');

  /* junto */
  const j = { x: 0, y: 0 }; let finJ = null;
  const mj = A.junto([() => A.a(j, { x: 10 }, { ms: 50 }), A.a(j, { y: 10 }, { ms: 150 }), [30, () => A.a(j, { alfa: 0 }, { ms: 20 })]]);
  mj.luego(ok => { finJ = ok; });
  R.avanzar(70); t.ok(j.x === 10 && j.alfa === 0 && mj.activa && finJ === null, 'junto: sigue activo hasta que acaban todos; un arreglo dentro es una sec', j);
  R.avanzar(100); t.ok(!mj.activa && finJ === true && j.y === 10, 'junto: acaba con el último');
  const k = { x: 0, y: 0 }; let finK = null;
  const mk = A.junto([() => A.a(k, { x: 10 }, { ms: 100 }), () => A.a(k, { y: 10 }, { ms: 100 })]); mk.luego(ok => { finK = ok; });
  R.avanzar(50); mk.parar(); R.avanzar(100);
  t.ok(finK === false && k.x < 10 && k.y < 10, 'junto.parar() corta a todos y avisa con false', k);
  const vacio = A.junto([]); const vacia = A.sec([]);
  t.ok(!vacio.activa && vacio.completa && !vacia.activa && vacia.completa, 'junto y sec vacíos terminan de una vez');
  let error = null; try { A.sec(); A.junto(); A.sec([null, 'x', {}]); A.espera(); A.espera('x'); } catch (x) { error = x; }
  t.ok(!error, 'sec, junto y espera con datos raros no fallan', error && error.message);
  R.avanzar(50);

  /* pararTodo(obj) */
  const a1 = { x: 0, y: 0 }, a2 = { x: 0 }; let fa = 0;
  A.a(a1, { x: 10 }, { ms: 100, alTerminar: () => fa++ }); A.a(a1, { y: 10 }, { ms: 100, alTerminar: () => fa++ }); A.a(a2, { x: 10 }, { ms: 100 });
  R.avanzar(50);
  t.igual(A.pararTodo(a1), 2, 'pararTodo(obj) devuelve cuántas cortó');
  R.avanzar(100);
  t.ok(a1.x < 10 && a1.y < 10 && fa === 0 && a2.x === 10, 'pararTodo(obj) corta solo las de ese objeto', { a1, a2 });
  t.igual(A.pararTodo({}), 0, 'pararTodo de un objeto sin animaciones no hace nada');
  const a3 = { x: 0 }; let f3 = 0; A.a(a3, { x: 7 }, { ms: 100, alTerminar: () => f3++ }); A.pararTodo(a3, true);
  t.ok(a3.x === 7 && f3 === 1, 'pararTodo(obj, true) lleva al final y avisa');
}

/* ---------- Ondas ---------- */
{
  const o = { x: 50 };
  const m = A.onda(o, { x: 10 }, { ms: 200, forma: p => Math.sin(Math.PI * p) });
  R.avanzar(100); t.cerca(o.x, 60, 'onda: base + amplitud · forma(p)', 0.3);
  R.avanzar(110); t.ok(o.x === 50 && m.completa, 'onda: acaba exactamente en la base');
  const p = { escala: 2 }; A.onda(p, { escala: 0.5 }, { ms: 200, forma: 'salto', por: true });
  R.avanzar(100); t.cerca(p.escala, 3, 'onda con por: base · (1 + amplitud · forma)', 0.05);
  R.avanzar(110); t.igual(p.escala, 2, 'y vuelve a la base');
  /* Otro mueve la propiedad a mitad de la onda: esa es la base nueva. */
  const q = { x: 0 }; A.onda(q, { x: 10 }, { ms: 200, forma: 'salto' });
  R.avanzar(100); q.x = 300; R.avanzar(CUADRO);
  t.ok(q.x > 300 && q.x <= 310, 'onda: si otro cambia la propiedad, sigue encima del valor nuevo', q.x);
  R.avanzar(120); t.igual(q.x, 300, 'y acaba en ese valor nuevo');
  /* Onda encima de una animación de la misma propiedad: se suman y no acumulan. */
  const w = { x: 0 };
  A.a(w, { x: 100 }, { ms: 200, curva: 'lineal' }); A.onda(w, { x: 10 }, { ms: 300, forma: 'salto' });
  R.avanzar(100); t.ok(w.x > 54 && w.x < 62, 'onda sobre una animación: se suman', w.x);
  R.avanzar(250); t.igual(w.x, 100, 'y al final queda el valor de la animación');
  /* Animación que arranca con una onda encima: parte de la base, no del valor movido. */
  const v = { escala: 1 }; const lat = A.onda(v, { escala: 0.5 }, { ms: 400, forma: 'pulso', por: true, bucle: true });
  R.avanzar(200); t.cerca(v.escala, 1.5, 'bucle en su punto alto', 0.02);
  A.a(v, { escala: 2 }, { ms: 100, curva: 'lineal' }); R.avanzar(100 + 300);
  lat.parar();
  t.igual(v.escala, 2, 'una animación con un bucle encima termina en su valor exacto al parar el bucle');
  /* Una onda nueva reemplaza a la vieja sobre la misma propiedad. */
  const z = { x: 5 }; let lz = null;
  const z1 = A.onda(z, { x: 10 }, { ms: 200, forma: 'salto' }); z1.luego(ok => { lz = ok; });
  R.avanzar(100); A.onda(z, { x: -10 }, { ms: 200, forma: 'salto' });
  t.ok(lz === false && z.x === 5, 'una onda nueva corta a la anterior, que devuelve su base');
  R.avanzar(100); t.cerca(z.x, -5, 'y la nueva parte de la base', 0.3);
  R.avanzar(110); t.igual(z.x, 5, 'y vuelve a la base');
  const sinForma = { x: 0 }; A.onda(sinForma, { x: 4 }, { forma: 'no existe' }); R.avanzar(400);
  t.igual(sinForma.x, 0, 'una forma que no existe usa la de por defecto y acaba en la base');
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- Gestos ---------- */
{
  /* levantar */
  const n = nodo(); pedidos = 0;
  const m = A.levantar(n);
  R.avanzar(80); t.ok(n.elev > 0.4 && n.elev < 1 && n.escala > 1, 'levantar: a mitad sube y da un respingo', { elev: n.elev, escala: n.escala });
  R.avanzar(170);
  t.ok(n.elev === 1 && n.escala === 1 && !m.activa && m.completa, 'levantar: queda en elev 1 y la escala vuelve exacta', n);
  t.ok(pedidos > 5, 'los gestos piden cuadro a la escena');
  t.ok(n.x === 100 && n.y === 100, 'levantar no mueve la pieza');
  const lev = nodo(); A.levantar(lev, { elev: 0.5, ms: 100 }); R.avanzar(260);
  t.igual(lev.elev, 0.5, 'levantar acepta { elev, ms }');

  /* posar: desde levantada, vuela y asienta */
  let finPosar = 0; const mp = A.posar(n, 400, 250, { alTerminar: () => finPosar++ });
  R.avanzar(100);
  t.ok(n.x > 200 && n.x < 400 && n.elev > 0.6, 'posar: a mitad va volando y sigue arriba', { x: n.x, elev: n.elev });
  let minEscala = 1, cuadros = 0;
  while (mp.activa && cuadros < 60) { R.avanzar(CUADRO); cuadros++; if (n.escala < minEscala) minEscala = n.escala; }
  t.ok(n.x === 400 && n.y === 250 && n.elev === 0 && n.escala === 1, 'posar: llega exacto, baja a elev 0 y la escala vuelve exacta', n);
  t.ok(minEscala < 0.975 && minEscala > 0.9, 'posar: asienta con un rebote corto (se aplasta entre 2,5 y 10 %)', minEscala);
  t.ok(100 + cuadros * CUADRO < 620, 'posar: todo el gesto dura menos de 620 ms', 100 + cuadros * CUADRO);
  t.igual(finPosar, 1, 'posar: alTerminar se dispara una vez');
  /* posar sin estar levantada y lejos: hace un arco */
  const arco = nodo(); A.posar(arco, 500, 100); R.avanzar(130);
  t.ok(arco.elev > 0.3, 'posar sin levantar y lejos: va en arco', arco.elev);
  R.avanzar(500); t.ok(arco.elev === 0 && arco.x === 500, 'y acaba en el tablero');
  const plano = nodo(); A.posar(plano, 500, 100, { salto: false }); R.avanzar(130);
  t.igual(plano.elev, 0, 'posar con salto: false va a ras');
  R.avanzar(500);
  /* posar sin coordenadas: posa donde está */
  const aqui = nodo({ elev: 1 }); const ma = A.posar(aqui); R.avanzar(400);
  t.ok(aqui.x === 100 && aqui.y === 100 && aqui.elev === 0 && aqui.escala === 1 && !ma.activa, 'posar sin x ni y posa donde está');

  /* volver */
  const vv = nodo({ x: 300, y: 40, elev: 1 }); const mv = A.volver(vv); R.avanzar(700);
  t.ok(vv.x === 100 && vv.y === 100 && vv.elev === 0 && mv.completa, 'volver: regresa a casa');
  const sinCasa = nodo({ x: 300, casa: undefined }); let e = null; try { A.volver(sinCasa); } catch (x) { e = x; } R.avanzar(500);
  t.ok(!e && sinCasa.x === 300, 'volver sin casa no falla y se queda donde está');
  /* levantar corta un vuelo */
  const vuela = nodo(); const mvu = A.posar(vuela, 600, 300); R.avanzar(80);
  const xCorte = vuela.x; A.levantar(vuela); R.avanzar(400);
  t.ok(vuela.x === xCorte && vuela.elev === 1 && !mvu.completa, 'levantar a mitad de un vuelo deja la pieza donde iba y arriba', { x: vuela.x, elev: vuela.elev });

  /* sacudir: queda EXACTAMENTE donde estaba */
  const s = nodo({ x: 123.456, y: 77.7 });
  let maxDx = 0; const ms1 = A.sacudir(s);
  for (let i = 0; i < 30; i++) { R.avanzar(CUADRO); maxDx = Math.max(maxDx, Math.abs(s.x - 123.456)); }
  t.ok(maxDx > 4 && maxDx <= 9, 'sacudir: tiembla a los lados sin pasarse de su fuerza', maxDx);
  t.ok(s.x === 123.456 && s.y === 77.7 && ms1.completa, 'sacudir: queda exactamente donde estaba', s.x);
  A.sacudir(s); A.sacudir(s); R.avanzar(400);
  t.igual(s.x, 123.456, 'sacudir dos veces seguidas: no acumula');
  A.sacudir(s); R.avanzar(70); t.ok(s.x !== 123.456, 'a mitad de una sacudida está corrida');
  A.sacudir(s); R.avanzar(45); A.sacudir(s); R.avanzar(110); A.sacudir(s, { fuerza: 20 }); R.avanzar(33); A.sacudir(s); R.avanzar(400);
  t.igual(s.x, 123.456, 'sacudir a mitad de otra sacudida, varias veces: queda exacto');
  A.sacudir(s); R.avanzar(70); A.pararTodo(s);
  t.igual(s.x, 123.456, 'sacudir cortada con pararTodo: vuelve exacto');
  const ms2 = A.sacudir(s); R.avanzar(70); ms2.parar();
  t.igual(s.x, 123.456, 'sacudir.parar(): vuelve exacto');
  /* sacudir y después volver, como hace la entrada cuando el destino no acepta */
  const rech = nodo({ x: 350, y: 220, elev: 1 }); const logR = [];
  A.sec([() => A.sacudir(rech), () => A.volver(rech)]).luego(ok => logR.push(ok));
  R.avanzar(1000);
  t.ok(rech.x === 100 && rech.y === 100 && rech.elev === 0 && logR[0] === true, 'sec de sacudir y volver: termina en casa');
  /* sacudir durante un vuelo: acaba exacto en el destino del vuelo */
  const sv = nodo(); A.a(sv, { x: 400 }, { ms: 200 }); A.sacudir(sv); R.avanzar(500);
  t.igual(sv.x, 400, 'sacudir durante un vuelo: queda exacto en el destino');

  /* pop */
  const p = nodo({ alfa: 0, escala: 1.5 });
  const mpo = A.pop(p); R.avanzar(CUADRO);
  t.ok(p.escala < 1.5 * 0.75 && p.alfa > 0 && p.alfa < 1, 'pop: empieza chica y apareciendo', { escala: p.escala, alfa: p.alfa });
  let maxE = 0; for (let i = 0; i < 20; i++) { R.avanzar(CUADRO); maxE = Math.max(maxE, p.escala); }
  t.ok(maxE > 1.5 * 1.03 && maxE < 1.5 * 1.12, 'pop: se pasa un poco', maxE);
  t.ok(p.escala === 1.5 && p.alfa === 1 && mpo.completa, 'pop: queda en su escala exacta y alfa 1');
  A.pop(p); R.avanzar(60); A.pop(p); R.avanzar(60); A.pop(p); R.avanzar(400);
  t.igual(p.escala, 1.5, 'pop repetido a mitad de otro: la escala no se desvía');

  /* salir */
  const sa = nodo({ escala: 0.8 }); const lat0 = A.latir(sa); R.avanzar(100);
  const msa = A.salir(sa);
  t.igual(lat0.activa, false, 'salir corta los bucles del nodo');
  R.avanzar(90); t.ok(sa.alfa < 1 && sa.alfa > 0 && sa.escala < 0.8, 'salir: se va y se encoge', { alfa: sa.alfa, escala: sa.escala });
  R.avanzar(120);
  t.ok(sa.alfa === 0 && sa.escala === 0.8 && msa.completa, 'salir: queda en alfa 0 y con su escala intacta para volver a aparecer', sa);
  A.salir(sa); R.avanzar(60); A.pop(sa); R.avanzar(400);
  t.ok(sa.alfa === 1 && sa.escala === 0.8, 'salir cortado por pop: vuelve a su escala y alfa 1', sa);
  t.igual(quieto(), 0, 'después de los gestos no queda nada vivo');

  /* latir */
  const l = nodo({ escala: 1.2 }); const ml = A.latir(l);
  let lo = 9, hi = 0; for (let i = 0; i < 120; i++) { R.avanzar(CUADRO); lo = Math.min(lo, l.escala); hi = Math.max(hi, l.escala); }
  t.ok(ml.activa && lo >= 1.2 - 1e-9 && hi > 1.2 * 1.05 && hi <= 1.2 * 1.06 + 1e-9, 'latir: late entre su escala y 6 % más, sin parar', { lo, hi });
  R.avanzar(133); ml.parar();
  t.ok(l.escala === 1.2 && !ml.activa, 'latir.parar(): deja la escala base exacta');
  R.avanzar(CUADRO); t.igual(A.activas(), 0, 'y no queda nada animándose');
  ml.parar(); t.igual(l.escala, 1.2, 'parar un bucle dos veces no cambia nada');

  /* flotar */
  const f = nodo({ y: 200, angulo: 0.1 }); const mf = A.flotar(f, { alto: 6, giro: 0.05, ms: 1000, fase: 0 });
  let yLo = 999, yHi = 0, gLo = 9, gHi = -9;
  for (let i = 0; i < 150; i++) { R.avanzar(CUADRO); yLo = Math.min(yLo, f.y); yHi = Math.max(yHi, f.y); gLo = Math.min(gLo, f.angulo); gHi = Math.max(gHi, f.angulo); }
  t.ok(yLo < 195 && yLo >= 194 && yHi > 205 && yHi <= 206, 'flotar: sube y baja o.alto', { yLo, yHi });
  t.ok(gLo < 0.06 && gLo >= 0.05 - 1e-9 && gHi > 0.14 && gHi <= 0.15 + 1e-9,'flotar: se mece o.giro', { gLo, gHi });
  R.avanzar(217); mf.parar();
  t.ok(f.y === 200 && f.angulo === 0.1 && !mf.activa, 'flotar.parar(): deja y y ángulo en su base exacta', f);
  const f2 = nodo(), f3 = nodo(); const m2 = A.flotar(f2), m3 = A.flotar(f3); R.avanzar(900);
  t.ok(Math.abs(f2.y - f3.y) > 0.3, 'dos flotar seguidos salen con fases distintas', [f2.y, f3.y]);
  /* arrastrar una pieza que flota: flotar sigue encima de donde la pongan */
  f2.y = 300; R.avanzar(CUADRO); t.ok(Math.abs(f2.y - 300) <= 4, 'flotar sigue encima del valor que le ponga otro', f2.y);
  m2.parar(); m3.parar(); t.ok(f2.y === 300 && f3.y === 100, 'y al parar queda exacto donde la pusieron');

  /* voltear */
  const c = nodo(); const logV = []; let minX = 1, maxElev = 0, cuadroMedio = -1;
  const mvo = A.voltear(c, x => { logV.push('medio'); t.ok(x === c, 'alMedio recibe el nodo'); }, { alTerminar: () => logV.push('fin') });
  for (let i = 0; i < 24; i++) {
    R.avanzar(CUADRO);
    if (logV.length === 1 && cuadroMedio < 0) cuadroMedio = i;
    minX = Math.min(minX, c.escalaX); maxElev = Math.max(maxElev, c.elev);
  }
  t.ok(minX < 0.15 && minX >= 0, 'voltear: escalaX se cierra casi a 0', minX);
  t.ok(cuadroMedio >= 7 && cuadroMedio <= 9, 'voltear: alMedio llega a la mitad del gesto (280 ms)', cuadroMedio);
  t.igual(logV, ['medio', 'fin'], 'voltear: alMedio una vez y antes de terminar');
  t.ok(c.escalaX === 1 && c.elev === 0 && mvo.completa, 'voltear: vuelve a abrir exacto y baja', c);
  t.ok(maxElev > 0.3, 'voltear: se levanta un poco al girar', maxElev);
  /* voltear cortado antes de la mitad no cambia la pieza; parar(true) sí */
  let medios = 0; const c2 = nodo(); const mc2 = A.voltear(c2, () => medios++); R.avanzar(60); mc2.parar();
  t.ok(medios === 0 && c2.escalaX === 1, 'voltear.parar() antes de la mitad: no llama a alMedio y queda abierto');
  const mc3 = A.voltear(c2, () => medios++); R.avanzar(60); mc3.parar(true);
  t.ok(medios === 1 && c2.escalaX === 1 && mc3.completa, 'voltear.parar(true): llama a alMedio y termina');
  let e2 = null; try { A.voltear(nodo()); R.avanzar(400); } catch (x) { e2 = x; }
  t.ok(!e2, 'voltear sin alMedio no falla');
  /* Un nodo simple sin escalaX ni elev */
  const simple = { x: 0, y: 0 }; let e3 = null;
  try { A.voltear(simple); A.levantar(simple); A.pop(simple); R.avanzar(500); A.posar(simple, 10, 10); A.sacudir(simple); R.avanzar(700); } catch (x) { e3 = x; }
  t.ok(!e3 && simple.escalaX === 1 && simple.escala === 1 && simple.elev === 0 && simple.x === 10, 'los gestos sirven en un objeto sin todas las propiedades', simple);
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- Un nodo que se quita a mitad ---------- */
{
  const n = nodo({ escena: { pedir() {} } }); let fin = 0;
  A.a(n, { x: 500 }, { ms: 300, alTerminar: () => fin++ }); const lat = A.latir(n);
  R.avanzar(50); n.escena = null; let e = null;
  try { R.avanzar(CUADRO); } catch (x) { e = x; }
  t.ok(!e && n.x === 500 && fin === 1, 'un nodo que pierde su escena salta al final y avisa', { x: n.x, fin });
  t.ok(!lat.activa && n.escala === 1, 'y sus bucles se paran');
  R.avanzar(CUADRO); t.igual(A.activas(), 0, 'no queda nada vivo por un nodo quitado');
  const q = nodo(); A.a(q, { x: 500 }, { ms: 300 }); R.avanzar(50); q.quitado = true; R.avanzar(CUADRO);
  t.igual(q.x, 500, 'un nodo con quitado === true también salta al final');
  let e2 = null; try { A.sacudir(n); A.posar(n, 1, 1); A.flotar(n); R.avanzar(600); A.pararTodo(n); } catch (x) { e2 = x; }
  t.ok(!e2, 'animar un nodo ya quitado no falla', e2 && e2.message);
  quieto();
}

/* ---------- Movimiento reducido ---------- */
{
  /* El mismo guion, con movimiento y sin él: mismos avisos, mismo orden. */
  const guion = () => {
    const n = nodo({ x: 300, y: 200, elev: 1 }); const log = [];
    const s = A.sec([
      () => A.sacudir(n, { alTerminar: () => log.push('sacudir') }),
      () => A.volver(n, { alTerminar: () => log.push('volver') }),
      () => A.voltear(n, () => log.push('medio'), { alTerminar: () => log.push('voltear') }),
      () => A.a(n, { alfa: 0.5 }, { ms: 200, retraso: 100, alCambiar: (o, p) => { if (p === 1) log.push('cambia'); }, alTerminar: () => log.push('a') }),
      () => A.salir(n, { alTerminar: () => log.push('salir') }),
      () => A.pop(n, { alTerminar: () => log.push('pop') })
    ]);
    s.luego(ok => log.push('fin ' + ok));
    return { n, log, s };
  };
  const normal = guion(); R.avanzar(3000);
  t.igual(normal.log, ['sacudir', 'volver', 'medio', 'voltear', 'cambia', 'a', 'salir', 'pop', 'fin true'], 'con movimiento: avisos en orden');
  PP.ajustes.movimiento = false;
  const red = guion();
  t.igual(red.log, [], 'movimiento reducido: nada se dispara dentro de la llamada');
  t.igual(R.avanzar(CUADRO), 1, 'un cuadro');
  t.igual(red.log, normal.log, 'movimiento reducido: los mismos avisos, en el mismo orden, en el cuadro siguiente');
  t.ok(red.n.x === 100 && red.n.y === 100 && red.n.elev === 0 && red.n.alfa === 1 && red.n.escala === 1 && red.n.escalaX === 1, 'movimiento reducido: los valores finales son los mismos', red.n);
  t.igual(JSON.stringify(Object.assign({}, red.n, { escena: 0 })), JSON.stringify(Object.assign({}, normal.n, { escena: 0 })), 'y el nodo queda igual que con movimiento');
  t.igual(A.activas(), 0, 'movimiento reducido: no queda nada vivo');

  const o = { x: 0 }; let cambios = 0;
  A.a(o, { x: 100 }, { ms: 500, retraso: 300, alCambiar: () => cambios++ });
  R.avanzar(CUADRO); t.ok(o.x === 100 && cambios === 1, 'movimiento reducido: a() salta al final en un cuadro, con un solo alCambiar', { x: o.x, cambios });
  const l = nodo(); const ml = A.latir(l), mf = A.flotar(l), mo = A.onda(l, { x: 5 }, { bucle: true });
  t.ok(!ml.activa && !mf.activa && !mo.activa, 'movimiento reducido: los bucles devuelven un manejador ya parado');
  let lu = 'nada'; ml.luego(ok => { lu = ok; });
  t.igual(lu, false, 'y su luego corre de una vez con false');
  R.avanzar(200); t.ok(l.escala === 1 && l.y === 100 && l.x === 100 && A.activas() === 0, 'movimiento reducido: un bucle no mueve nada');
  const sh = nodo({ x: 55.5 }); A.sacudir(sh); R.avanzar(CUADRO); t.igual(sh.x, 55.5, 'movimiento reducido: sacudir no mueve');
  const e = A.espera(100); R.avanzar(50);
  t.ok(e.activa, 'movimiento reducido: una espera dura lo mismo (no es movimiento)');
  R.avanzar(60); t.ok(!e.activa && e.completa, 'y termina a su tiempo');
  const es = A.espera(1000, { salta: true }); R.avanzar(CUADRO);
  t.ok(!es.activa && es.completa, 'movimiento reducido: espera con salta: true se salta');
  PP.ajustes.movimiento = true;
  /* Apagar el movimiento a mitad: lo que corría salta al final y los bucles se paran. */
  const mid = nodo(); let finMid = 0; A.a(mid, { x: 900 }, { ms: 400, alTerminar: () => finMid++ }); const lm = A.latir(mid);
  R.avanzar(100); PP.ajustes.movimiento = false; R.avanzar(CUADRO);
  t.ok(mid.x === 900 && finMid === 1 && !lm.activa && mid.escala === 1, 'apagar el movimiento a mitad: salta al final y para los bucles', mid);
  PP.ajustes.movimiento = true;
  const es2 = A.espera(200, { salta: true }); R.avanzar(100); t.ok(es2.activa, 'con movimiento, espera con salta dura lo suyo'); R.avanzar(120);
}

/* ==========================================================================================
   REGRESIONES de la revisión del 1 dic 2026. Cada bloque falla con el anim.js de antes del arreglo.
   ========================================================================================== */

/* ---------- Retomar la pieza corta su secuencia (levantar, pararTodo y el dueño de una sec) ---------- */
{
  /* El rechazo «sacudir y volver»: el niño retoma la pieza a mitad y la arrastra. No se va a casa sola. */
  const n = nodo({ x: 350, y: 220, elev: 1 });
  const s = A.sec([() => A.sacudir(n), () => A.volver(n)]);
  R.avanzar(100); A.levantar(n);
  for (let i = 0; i < 9; i++) { n.x = 500; n.y = 300; R.avanzar(CUADRO); }
  R.avanzar(1000);
  t.ok(n.x === 500 && n.y === 300 && n.elev === 1, 'levantar a mitad del rechazo: la pieza se queda bajo el dedo y arriba', { x: n.x, y: n.y, elev: n.elev });
  t.ok(!s.activa && !s.completa && A.activas(n) === 0, 'y la sec quedó cortada, sin nada vivo de la pieza');

  /* Con una espera en medio: pararTodo(n) la ve aunque la espera no tenga objeto. */
  const w = nodo({ x: 350, y: 220, elev: 1 });
  const sw = A.sec([() => A.sacudir(w), 200, () => A.volver(w)]);
  R.avanzar(400);
  t.ok(sw.activa && A.activas(w) === 0, 'la sec está en su espera (nada de la pieza se mueve)');
  t.ok(A.pararTodo(w) >= 1, 'pararTodo(n) corta la sec de n aunque esté en una espera');
  t.igual(A.activas(), 0, 'y también para la espera');
  R.avanzar(1000);
  t.ok(w.x === 350 && w.y === 220 && !sw.activa && !sw.completa, 'la pieza no vuelve a casa por un paso viejo', { x: w.x, y: w.y });
  /* Lo mismo con levantar. */
  const w2 = nodo({ x: 350, y: 220, elev: 1 });
  const sw2 = A.sec([() => A.sacudir(w2), 200, () => A.volver(w2)]);
  R.avanzar(400); A.levantar(w2); R.avanzar(1000);
  t.ok(w2.x === 350 && w2.y === 220 && w2.elev === 1 && !sw2.completa, 'levantar(n) corta la sec de n aunque esté en una espera', { x: w2.x, y: w2.y, elev: w2.elev });

  /* Dueño dicho a mano: una sec que todavía no ha tocado a la pieza. */
  const d = nodo({ x: 350, y: 220, elev: 1 });
  const sd = A.sec([200, () => A.volver(d)], { de: d });
  R.avanzar(100); A.pararTodo(d); R.avanzar(1000);
  t.ok(d.x === 350 && !sd.completa, 'sec(pasos, { de: n }): pararTodo(n) la corta aunque aún no haya movido a n', d.x);
  const d2 = nodo({ x: 350, y: 220, elev: 1 });
  const sd2 = A.sec([200, () => A.volver(d2)]);
  R.avanzar(100); A.pararTodo(d2); R.avanzar(1000);
  t.ok(d2.x === 100 && sd2.completa, 'sin dueño y sin haberla tocado, la sec no es de nadie y sigue (para eso está { de })', d2.x);
  const dj = nodo({ x: 350, y: 220, elev: 1 });
  const sj = A.junto([[200, () => A.volver(dj)]], { de: [dj] });
  R.avanzar(100); A.pararTodo(dj); R.avanzar(1000);
  t.ok(dj.x === 350 && !sj.activa && !sj.completa, 'junto(lista, { de }): vale para las sec que tiene dentro', dj.x);

  /* Una coreografía de varios objetos no es de ninguno: quitar uno no deja a los demás sin aparecer. */
  const a1 = nodo({ alfa: 0 }), a2 = nodo({ alfa: 0 }), a3 = nodo({ alfa: 0 });
  const co = A.sec([[() => A.pop(a1), () => A.pop(a2)], 300, () => A.pop(a3)]);
  R.avanzar(400); A.pararTodo(a1); R.avanzar(1000);
  t.ok(a3.alfa === 1 && co.completa, 'una sec que ha movido a varios objetos no se corta por parar uno que ya acabó', a3.alfa);
  const b1 = nodo({ alfa: 0 }), b2 = nodo({ alfa: 0 });
  const cb = A.sec([() => A.pop(b1), 300, () => A.pop(b2)], { de: [] });
  R.avanzar(400); A.levantar(b1); A.pararTodo(b1); R.avanzar(1000);
  t.ok(b2.alfa === 1 && cb.completa, 'sec(pasos, { de: [] }) no es de nadie: sigue aunque paren a su primer objeto', b2.alfa);
  /* Y cortar la sec de una pieza no para lo que otro objeto hacía en ese paso. */
  const c1 = nodo(), otro = { x: 0 };
  const sc = A.sec([() => A.sacudir(c1), () => A.a(otro, { x: 10 }, { ms: 200 }), () => A.volver(c1)], { de: c1 });
  R.avanzar(400); A.pararTodo(c1); R.avanzar(400);
  t.ok(otro.x === 10 && !sc.completa && c1.x === 100, 'al cortar la sec de n, lo que mueve a otro objeto acaba por su cuenta', otro.x);

  /* Una sec no se corta a sí misma: sus pasos pueden llamar a levantar y a pararTodo. */
  const p = nodo(); const log = [];
  const sp = A.sec([
    () => A.levantar(p), () => A.posar(p, 300, 200), () => { A.pararTodo(p); log.push('paro'); },
    () => A.sacudir(p), () => A.levantar(p), () => A.volver(p)
  ]);
  sp.luego(ok => log.push('fin ' + ok));
  R.avanzar(2500);
  t.igual(log, ['paro', 'fin true'], 'una sec cuyos pasos llaman a levantar(n) y pararTodo(n) no se corta a sí misma');
  t.ok(p.x === 100 && p.y === 100 && p.elev === 0, 'y termina en casa', p);
  /* Pero otra sec de la misma pieza sí corta a la anterior. */
  const q = nodo({ x: 350, y: 220, elev: 1 });
  const vieja = A.sec([() => A.sacudir(q), 200, () => A.volver(q)]);
  R.avanzar(400);
  const nueva = A.sec([() => A.levantar(q), () => A.posar(q, 600, 300)]);
  R.avanzar(1500);
  t.ok(!vieja.completa && nueva.completa && q.x === 600 && q.y === 300, 'una sec nueva que levanta la pieza corta la sec vieja de esa pieza', { x: q.x, y: q.y });

  /* Aunque la sec no sea de la pieza ({ de: [] }), levantar corta la sacudida y con ella la sec: no vuelve sola. */
  const z = nodo({ x: 350, y: 220, elev: 1 });
  const sz = A.sec([() => A.sacudir(z), () => A.volver(z)], { de: [] });
  R.avanzar(70);
  t.ok(z.x !== 350, 'a mitad de la sacudida la pieza está corrida');
  A.levantar(z);
  t.ok(z.x === 350 && !sz.activa && !sz.completa, 'levantar corta la sacudida (la pieza vuelve a su sitio exacto) y la sec que la contenía');
  R.avanzar(1000);
  t.ok(z.x === 350 && z.y === 220 && z.elev === 1, 'y la pieza no se va a casa', { x: z.x, y: z.y });
  /* posar sin coordenadas durante una sacudida: posa en la posición de verdad, no en la corrida. */
  const zs = nodo({ x: 123.456, elev: 1 }); A.sacudir(zs); R.avanzar(40);
  t.ok(zs.x !== 123.456, 'la sacudida la tiene corrida');
  A.posar(zs); R.avanzar(600);
  t.igual(zs.x, 123.456, 'posar sin x ni y durante una sacudida posa en la posición de verdad');

  /* levantar no para los bucles; sí lo que llevaba volando, con el asiento que venía detrás. */
  const f = nodo({ y: 200 }); const mf = A.flotar(f, { fase: 0 }), ml = A.latir(f);
  R.avanzar(300); A.levantar(f); R.avanzar(400);
  t.ok(mf.activa && ml.activa, 'levantar no para flotar ni latir');
  mf.parar(); ml.parar();
  t.ok(f.y === 200 && f.escala === 1, 'y al pararlos la pieza queda en su base', f);
  const v = nodo(); const mv = A.posar(v, 600, 300); let minV = 9;
  R.avanzar(80); A.levantar(v);
  for (let i = 0; i < 40; i++) { R.avanzar(CUADRO); minV = Math.min(minV, v.escala); }
  t.ok(!mv.activa && !mv.completa && minV >= 1 && v.escala === 1 && A.activas(v) === 0, 'levantar a mitad de un vuelo se lleva también el asiento que venía (no se aplasta en la mano)', minV);
  t.igual(quieto(), 0, 'nada queda vivo');
  R.avanzar(CUADRO); t.igual(A.estado().secs, 0, 'ni ninguna sec guardada');
}

/* ---------- Dos gestos a la vez sobre el mismo nodo: mandan sus partes principales, no los adornos ---------- */
{
  /* pop y posar juntos dentro de una sec */
  const n = nodo({ alfa: 0 }); let sig = 0, minE = 9, mp = null;
  const s = A.sec([[() => (mp = A.pop(n)), () => A.posar(n, 400, 200)], () => { sig++; }]);
  for (let i = 0; i < 60; i++) { R.avanzar(CUADRO); minE = Math.min(minE, n.escala); }
  t.ok(sig === 1 && s.completa && mp.completa, 'pop y posar juntos: los dos terminan bien y la sec sigue', { sig, pop: mp.completa });
  t.ok(minE < 0.75, 'pop conserva su entrada desde chico aunque posar venga con su asiento', minE);
  t.ok(n.x === 400 && n.y === 200 && n.alfa === 1 && n.escala === 1 && n.elev === 0, 'y el nodo queda exacto', n);

  /* posar y voltear: repartir una carta volteándola */
  const c = nodo(); let fp = 0, fv = 0, medio = 0, maxElev = 0;
  const p = A.posar(c, 500, 100, { alTerminar: () => fp++ }), v = A.voltear(c, () => medio++, { alTerminar: () => fv++ });
  const j = A.junto([p, v]);
  for (let i = 0; i < 60; i++) { R.avanzar(CUADRO); maxElev = Math.max(maxElev, c.elev); }
  t.ok(j.completa && p.completa && v.completa && fp === 1 && fv === 1 && medio === 1, 'posar y voltear a la vez: los dos completos, con su alTerminar', { posar: p.completa, voltear: v.completa, fp, fv });
  t.ok(maxElev > 0.7 && maxElev <= 1, 'y se ve el arco de posar (gana el arco más alto)', maxElev);
  t.ok(c.x === 500 && c.elev === 0 && c.escalaX === 1 && c.escala === 1, 'la carta queda exacta', c);
  /* En el otro orden */
  const c2 = nodo(); let max2 = 0;
  const v2 = A.voltear(c2), p2 = A.posar(c2, 500, 100);
  for (let i = 0; i < 60; i++) { R.avanzar(CUADRO); max2 = Math.max(max2, c2.elev); }
  t.ok(v2.completa && p2.completa && max2 > 0.7 && max2 <= 1 && c2.elev === 0, 'voltear y después posar: igual', { voltear: v2.completa, posar: p2.completa, max2 });

  /* pop y levantar */
  const l = nodo({ alfa: 0 }); let sigL = 0, minL = 9, mpl = null, mll = null;
  const sl = A.sec([[() => (mpl = A.pop(l)), () => (mll = A.levantar(l))], () => { sigL++; }]);
  for (let i = 0; i < 40; i++) { R.avanzar(CUADRO); minL = Math.min(minL, l.escala); }
  t.ok(sigL === 1 && sl.completa && mpl.completa && mll.completa && minL < 0.75, 'pop y levantar juntos: completos y la entrada se ve', { sigL, pop: mpl.completa, minL });
  t.ok(l.elev === 1 && l.escala === 1 && l.alfa === 1, 'y queda levantada y exacta', l);

  /* Un adorno no le quita la escala a un bucle. */
  const b = nodo({ escala: 1.2 }); const lat = A.latir(b);
  R.avanzar(200); const ml = A.levantar(b); R.avanzar(300); const mpo = A.posar(b); R.avanzar(500);
  t.ok(lat.activa && ml.completa && mpo.completa, 'latir sigue vivo tras levantar y posar, y los gestos terminan bien', { latir: lat.activa, levantar: ml.completa, posar: mpo.completa });
  lat.parar(); t.igual(b.escala, 1.2, 'y al parar el latido la escala queda exacta');

  /* Una onda con retraso no reemplaza a la anterior hasta que arranca. */
  const o = { x: 0 }; let fin1 = null;
  const w1 = A.onda(o, { x: 10 }, { ms: 300, forma: 'salto' }); w1.luego(ok => { fin1 = ok; });
  const w2 = A.onda(o, { x: -6 }, { ms: 120, retraso: 200, forma: 'salto' });
  R.avanzar(100);
  t.ok(w1.activa && o.x > 8 && o.x < 9, 'una onda con retraso deja correr a la anterior mientras espera', o.x);
  R.avanzar(160);
  t.ok(fin1 === false && w2.activa && o.x < 0, 'y la reemplaza cuando arranca', { fin1, x: o.x });
  R.avanzar(100); t.ok(o.x === 0 && w2.completa, 'y todo acaba en la base');
  /* Una onda con cede no desplaza a una mayor; una onda normal sí reemplaza. */
  const g = { x: 0 };
  const grande = A.onda(g, { x: 10 }, { ms: 200, forma: 'salto' }), chica = A.onda(g, { x: 2 }, { ms: 200, forma: 'salto', cede: true });
  t.ok(grande.activa && !chica.activa && !chica.completa, 'onda con cede: true no desplaza a una de más amplitud');
  const igual = A.onda(g, { x: 10 }, { ms: 200, forma: 'salto', cede: true });
  t.ok(!grande.activa && igual.activa, 'con la misma amplitud, la nueva sí toma el lugar');
  R.avanzar(250); t.igual(g.x, 0, 'y acaba en la base');

  /* Si a un gesto le cortan lo principal, acaba ahí con false y se lleva sus adornos. */
  const k = nodo(); let finK = 0, minK = 9;
  const mk = A.posar(k, 600, 300, { alTerminar: () => finK++ });
  R.avanzar(60); A.a(k, { x: 200, y: 200 }, { ms: 100 });
  t.ok(!mk.activa && !mk.completa, 'posar con su vuelo reemplazado por otra animación acaba con false en el acto');
  for (let i = 0; i < 40; i++) { R.avanzar(CUADRO); minK = Math.min(minK, k.escala); }
  t.ok(finK === 0 && minK === 1 && k.x === 200 && A.activas(k) === 0, 'y no deja un asiento pendiente ni dispara alTerminar', { finK, minK });
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- pararTodo(obj, true) no deja nada vivo ---------- */
{
  const n = nodo({ x: 350, y: 220, elev: 1 }); const log = [];
  const s = A.sec([() => A.sacudir(n, { alTerminar: () => log.push('sacudir') }), 150, () => A.volver(n, { alTerminar: () => log.push('volver') })]);
  R.avanzar(100); A.pararTodo(n, true);
  t.igual(A.activas(n), 0, 'pararTodo(n, true) con una sec: no queda nada vivo de n');
  t.ok(n.x === 100 && n.y === 100 && n.elev === 0 && n.escala === 1, 'y la pieza ya está en su final', n);
  t.igual(log, ['sacudir', 'volver'], 'con los avisos de cada paso, en orden');
  t.ok(!s.activa && s.completa, 'la sec llevada al final queda completa');
  const m = nodo({ x: 350, y: 220, elev: 1 }); let otra = 0;
  A.sec([() => A.sacudir(m), () => A.volver(m)]); A.a({ z: 0 }, { z: 5 }, { ms: 300, alTerminar: () => { otra++; } });
  R.avanzar(100); A.pararTodo(undefined, true);
  t.ok(A.activas() === 0 && m.x === 100 && m.elev === 0 && otra === 1, 'pararTodo(undefined, true): todo en su final y nada vivo', { vivas: A.activas(), x: m.x, otra });
  /* Un alTerminar que arranca otra animación del mismo objeto. */
  const e = { x: 0 };
  A.a(e, { x: 10 }, { ms: 200, alTerminar: () => A.a(e, { x: 20 }, { ms: 200, alTerminar: () => A.a(e, { x: 30 }, { ms: 200 }) }) });
  R.avanzar(50); A.pararTodo(e, true);
  t.ok(A.activas(e) === 0 && e.x === 30, 'pararTodo(obj, true) sigue la cadena de alTerminar hasta el final', e.x);
  /* Una cadena sin fin no cuelga. */
  let vueltas = 0; const inf = { x: 0 };
  const sinFin = () => { if (vueltas++ < 1000) A.a(inf, { x: vueltas }, { ms: 50, alTerminar: sinFin }); };
  sinFin(); A.pararTodo(inf, true);
  t.ok(vueltas > 2 && vueltas < 40, 'y con una cadena sin fin da unas pocas vueltas y devuelve', vueltas);
  vueltas = 1e9; quieto();
}

/* ---------- elev se queda entre 0 y 1 y no da saltos ---------- */
{
  const seguir = (n, cuadros) => { let max = -9, min = 9, salto = 0, ant = n.elev; for (let i = 0; i < cuadros; i++) { R.avanzar(CUADRO); max = Math.max(max, n.elev); min = Math.min(min, n.elev); salto = Math.max(salto, Math.abs(n.elev - ant)); ant = n.elev; } return { max, min, salto }; };
  const a = nodo(); A.posar(a, 600, 300); R.avanzar(80); const antesA = a.elev; A.levantar(a);
  const ra = seguir(a, 40);
  t.ok(antesA > 0.3 && ra.max <= 1 && ra.min >= antesA - 1e-9 && a.elev === 1, 'posar en arco y levantar a mitad: elev sube desde donde se veía, sin pasar de 1', { antesA, ra });
  const v = nodo(); A.voltear(v); R.avanzar(30); A.levantar(v);
  const rv = seguir(v, 40);
  t.ok(rv.max <= 1 && v.elev === 1, 'voltear y levantar a mitad: elev no pasa de 1', rv);
  const l2 = nodo(); A.levantar(l2); R.avanzar(30); A.voltear(l2);
  const rl = seguir(l2, 40);
  t.ok(rl.max <= 1 && l2.elev === 1 && l2.escalaX === 1, 'levantar y voltear a mitad: elev no pasa de 1', rl);
  const p = nodo(); A.posar(p, 500, 100); R.avanzar(60); const antesP = p.elev; A.posar(p, 500, 300);
  R.avanzar(CUADRO); const primerCuadro = Math.abs(p.elev - antesP);
  const rp = seguir(p, 60);
  /* Antes caía de 0,44 a 0,06 en un cuadro. Lo más rápido que queda es el aterrizaje normal (menos de 0,2 por cuadro). */
  t.ok(antesP > 0.3 && primerCuadro < 0.08 && rp.salto < 0.2 && rp.max <= 1 && p.elev === 0 && p.y === 300, 'posar a mitad de otro posar: la sombra no da un salto', { antesP, primerCuadro, rp });
  const alto = nodo(), bajo = nodo({ elev: 1 }); A.levantar(alto, { elev: 7 }); A.levantar(bajo, { elev: -3 }); R.avanzar(400);
  t.igual([alto.elev, bajo.elev], [1, 0], 'levantar limita o.elev a 0..1');
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- Sin hipo: una animación que nace dentro del cuadro no borra la onda que tiene encima ---------- */
{
  const n = nodo(); const desvio = [];
  A.onda(n, { x: 20 }, { ms: 400, forma: 'salto' });
  A.a({ z: 0 }, { z: 1 }, { ms: 30, alTerminar: () => A.a(n, { x: 100 }, { ms: 200 }) });
  for (let i = 0; i < 6; i++) { R.avanzar(CUADRO); desvio.push(n.x - 100); }
  t.ok(desvio.every((d, i) => d > 2 && (i === 0 || d > desvio[i - 1])), 'una a() nacida en un alTerminar no deja un cuadro sin la onda', desvio.map(d => +d.toFixed(1)));
  R.avanzar(500); t.igual(n.x, 100, 'y todo acaba exacto');
  /* Una pieza que flota y una sec cuyo paso la mueve: el vaivén no se corta en el cuadro en que arranca el paso. */
  const f = nodo({ y: 100 }); const ys = [];
  const mf = A.flotar(f, { alto: 6, giro: 0, ms: 1000, fase: 0 });
  R.avanzar(200);
  A.sec([30, () => A.a(f, { y: 100 }, { ms: 200 })]);
  for (let i = 0; i < 6; i++) { R.avanzar(CUADRO); ys.push(f.y - 100); }
  t.ok(ys.every(d => Math.abs(d) > 3), 'flotar no pierde un cuadro cuando un paso de sec arranca una a() sobre y', ys.map(d => +d.toFixed(1)));
  /* Un ms 0 nacido dentro del cuadro: llega a su destino con la onda encima. */
  const z = nodo(); A.onda(z, { x: 20 }, { ms: 400, forma: 'salto' });
  A.a({ k: 0 }, { k: 1 }, { ms: 100, alTerminar: () => A.a(z, { x: 300 }, { ms: 0 }) });
  R.avanzar(110);
  t.ok(z.x > 310 && z.x <= 320 && A.base(z, 'x') === 300, 'un ms 0 nacido en el cuadro llega a su destino sin perder la onda', z.x);
  mf.parar(); t.igual(f.y, 100, 'flotar deja la base exacta');
  quieto();
}

/* ---------- Curvas y formas propias que fallan ---------- */
{
  const ruido = b.w.console.error; let gritos = 0; b.w.console.error = () => { gritos++; };
  const o1 = { x: 0 }, o2 = { x: 0 }, o3 = { x: 0 }; let lu2 = null;
  A.a(o1, { x: 10 }, { ms: 100, curva: 'lineal' });
  const rota = A.a(o2, { x: 10 }, { ms: 100, curva: () => { throw new Error('a propósito'); } }); rota.luego(ok => { lu2 = ok; });
  A.a(o3, { x: 10 }, { ms: 100, curva: 'lineal' });
  R.avanzar(50);
  t.ok(Math.abs(o1.x - 5) < 0.01 && Math.abs(o3.x - 5) < 0.01, 'una curva que lanza error no congela a las que van después', [o1.x, o2.x, o3.x]);
  t.ok(gritos === 1 && !rota.activa && lu2 === false && o2.x === 0, 'solo se corta esa animación, con un solo error en consola', { gritos, lu2 });
  R.avanzar(60);
  /* Un bucle cuya forma lanza: se corta él, vuelve a su base y lo demás sigue. */
  gritos = 0;
  const lf = { x: 3 }, tras = { x: 0 };
  const bucle = A.onda(lf, { x: 10 }, { ms: 100, bucle: true, forma: () => { throw new Error('a propósito'); } });
  const despues = A.onda(tras, { x: 10 }, { ms: 200, forma: 'salto' });
  R.avanzar(100);
  t.ok(!bucle.activa && lf.x === 3 && gritos === 1 && Math.abs(tras.x - 10) < 0.1, 'un bucle con una forma rota se corta solo y no congela a las ondas siguientes', { x: tras.x, gritos });
  R.avanzar(150);
  b.w.console.error = ruido;
  /* Lo que no es un número finito */
  const nan = { x: 0 }; let peor = 0;
  A.a(nan, { x: 10 }, { ms: 100, curva: () => NaN, alCambiar: obj => { if (!(obj.x === obj.x)) peor++; } });
  R.avanzar(50); t.ok(peor === 0 && Math.abs(nan.x - 5) < 0.01, 'una curva que devuelve NaN va como lineal (el objeto nunca queda en NaN)', nan.x);
  R.avanzar(60); t.igual(nan.x, 10, 'y termina en su valor');
  const inf = { x: 1 }; A.onda(inf, { x: 10 }, { ms: 100, forma: () => Infinity }); R.avanzar(50);
  t.igual(inf.x, 1, 'una forma que devuelve Infinity no mueve la propiedad'); R.avanzar(60);
  /* Nombres heredados de Object.prototype no son curvas ni formas */
  const h1 = { x: 0 }, h2 = { x: 0 }, h3 = { x: 0 };
  A.a(h1, { x: 100 }, { ms: 100, curva: 'toString' }); A.a(h2, { x: 100 }, { ms: 100, curva: 'constructor' }); A.onda(h3, { x: 9 }, { ms: 300, forma: 'constructor' });
  R.avanzar(25);
  t.ok(h3.x === h3.x && h3.x > 7 && h3.x <= 9, 'forma: "constructor" usa la forma por defecto (el temblor)', h3.x);
  R.avanzar(25);
  t.ok(Math.abs(h1.x - 87.5) < 1 && Math.abs(h2.x - 87.5) < 1, 'curva: "toString" o "constructor" usan la curva por defecto', [h1.x, h2.x]);
  R.avanzar(300); t.ok(h1.x === 100 && h3.x === 0, 'y terminan exactas');
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- Bucles y animaciones sin nada que mover; nodos ya quitados ---------- */
{
  let ped = 0; const n = nodo({ escena: { pedir() { ped++; } } });
  const m1 = A.onda(n, { x: NaN }, { bucle: true }), m2 = A.onda(n, {}, { bucle: true }), m3 = A.onda(n, { x: 'a', y: Infinity }, { bucle: true });
  t.ok(!m1.activa && !m2.activa && !m3.activa && A.activas() === 0, 'un bucle sin ninguna propiedad válida devuelve un manejador ya parado');
  let lu = 'nada'; m1.luego(ok => { lu = ok; }); t.igual(lu, false, 'y su luego corre de una vez con false');
  ped = 0; let fin = 0;
  A.a(n, { x: NaN }, { ms: 200, alTerminar: () => fin++ }); A.onda(n, {}, { ms: 200, alTerminar: () => fin++ });
  R.avanzar(300);
  t.ok(ped === 0 && fin === 2, 'una animación sin propiedades válidas no pide redibujar la escena (y termina igual)', { ped, fin });

  /* Bucles sobre un nodo que ya no está en ninguna escena */
  const sinEscena = nodo({ escena: null }), quitado = nodo({ quitado: true }), suelto = { x: 0, y: 0, escala: 1 };
  const b1 = A.latir(sinEscena), b2 = A.flotar(sinEscena), b3 = A.onda(sinEscena, { x: 5 }, { bucle: true }), b4 = A.latir(quitado), b5 = A.flotar(quitado);
  t.ok(!b1.activa && !b2.activa && !b3.activa && !b4.activa && !b5.activa, 'latir, flotar y onda en bucle sobre un nodo ya quitado devuelven un manejador parado');
  R.avanzar(100);
  t.ok(A.activas() === 0 && sinEscena.escala === 1 && sinEscena.y === 100, 'y no dejan nada vivo ni mueven el nodo');
  const b6 = A.latir(suelto); R.avanzar(50);
  t.ok(b6.activa, 'un objeto simple sin la propiedad escena sí puede latir'); b6.parar();
  /* Un aviso retrasado que llega cuando la pieza ya se quitó */
  const pista = nodo(); let tarde = null;
  A.espera(100).luego(() => { tarde = A.latir(pista); });
  R.avanzar(50); pista.escena = null; R.avanzar(200);
  t.ok(tarde && !tarde.activa && A.activas() === 0, 'espera().luego(latir) sobre una pieza que se quitó mientras tanto no deja un bucle inmortal');
  /* Una escena destruida (si escena.js lo marca con destruida === true) cuenta como quitada */
  const E = { pedir() {}, destruida: false }, cam = { x: 0, zoom: 1, escena: E };
  const mc = A.onda(cam, { x: 6 }, { ms: 2000, forma: 'seno', bucle: true }), mz = A.a(cam, { zoom: 2 }, { ms: 5000 });
  R.avanzar(100); E.destruida = true; R.avanzar(50);
  t.ok(!mc.activa && !mz.activa && cam.zoom === 2 && cam.x === 0 && A.activas() === 0, 'un objeto cuya escena trae destruida === true salta al final y suelta sus bucles', cam);
  const mc2 = A.latir({ escala: 1, escena: E });
  t.ok(!mc2.activa, 'y sobre él no arranca un bucle nuevo');
}

/* ---------- PP.anim.base: el valor sin la onda encima ---------- */
{
  const n = nodo(); A.sacudir(n); R.avanzar(40);
  t.ok(n.x !== 100 && A.base(n, 'x') === 100, 'base(n, "x") da la posición sin el vaivén de la sacudida', { x: n.x, base: A.base(n, 'x') });
  A.a(n, { x: A.base(n, 'x') + 100 }, { ms: 100 }); R.avanzar(400);
  t.igual(n.x, 200, 'y sirve para animar desde la posición de verdad');
  const f = nodo({ y: 50 }); const mf = A.flotar(f, { fase: 0 }); R.avanzar(700);
  t.ok(f.y !== 50 && A.base(f, 'y') === 50, 'también con flotar', f.y);
  mf.parar();
  t.igual(A.base(n, 'y'), 100, 'sin onda, base es el valor mismo');
  t.ok(A.base(null, 'x') === undefined && A.base(n, 'no existe') === undefined, 'base de algo inválido no falla');
  quieto();
}

/* ---------- Movimiento reducido: mismo orden también con cosas en paralelo ---------- */
{
  const guiones = {
    'dos a() de distinta duración': log => { A.a({ x: 0 }, { x: 1 }, { ms: 300, alTerminar: () => log.push('larga') }); A.a({ x: 0 }, { x: 1 }, { ms: 100, alTerminar: () => log.push('corta') }); },
    'un gesto de onda contra una a()': log => { A.sacudir(nodo(), { alTerminar: () => log.push('sacudir') }); A.a({ alfa: 1 }, { alfa: 0 }, { ms: 400, alTerminar: () => log.push('a') }); },
    'cuatro cosas lanzadas juntas': log => {
      A.posar(nodo(), 400, 250, { alTerminar: () => log.push('posar') }); A.espera(600, { salta: true, alTerminar: () => log.push('espera') });
      A.voltear(nodo(), () => log.push('medio'), { alTerminar: () => log.push('voltear') }); A.levantar(nodo(), { alTerminar: () => log.push('levantar') });
    },
    'una cadena corta contra una larga': log => {
      A.a({ x: 0 }, { x: 1 }, { ms: 300, alTerminar: () => log.push('larga') });
      A.a({ x: 0 }, { x: 1 }, { ms: 100, alTerminar: () => { log.push('b'); A.a({ x: 0 }, { x: 1 }, { ms: 100, alTerminar: () => log.push('c') }); } });
    },
    /* Lo que nace al acabar otra cuenta desde ese momento: b (100), larga (300), c (100 + 250). */
    'una cadena que acaba después de la larga': log => {
      A.a({ x: 0 }, { x: 1 }, { ms: 300, alTerminar: () => log.push('larga') });
      A.a({ x: 0 }, { x: 1 }, { ms: 100, alTerminar: () => { log.push('b'); A.a({ x: 0 }, { x: 1 }, { ms: 250, alTerminar: () => log.push('c') }); } });
    },
    /* Empate exacto: con movimiento la animación avisa antes que la onda, aunque la onda se haya creado primero. */
    'un empate entre una onda y una a()': log => { A.onda({ x: 0 }, { x: 1 }, { ms: 200, alTerminar: () => log.push('onda') }); A.a({ x: 0 }, { x: 1 }, { ms: 200, alTerminar: () => log.push('a') }); },
    'con retraso': log => { A.a({ x: 0 }, { x: 1 }, { ms: 50, retraso: 300, alTerminar: () => log.push('tarde') }); A.onda({ x: 0 }, { x: 1 }, { ms: 200, alTerminar: () => log.push('onda') }); },
    'dos secuencias en paralelo': log => {
      const n1 = nodo({ elev: 1 }), n2 = nodo({ x: 300, elev: 1 });
      A.sec([() => A.sacudir(n1, { alTerminar: () => log.push('1 sacudir') }), () => A.volver(n1, { alTerminar: () => log.push('1 volver') })]);
      A.sec([() => A.pop(n2, { alTerminar: () => log.push('2 pop') }), () => A.volver(n2, { alTerminar: () => log.push('2 volver') }), () => A.salir(n2, { alTerminar: () => log.push('2 salir') })]);
    }
  };
  Object.keys(guiones).forEach(nombre => {
    const con = [], sin = [];
    guiones[nombre](con); R.avanzar(2500);
    PP.ajustes.movimiento = false;
    guiones[nombre](sin); R.avanzar(CUADRO);
    PP.ajustes.movimiento = true;
    t.ok(con.length >= 2, nombre + ': el guion avisa', con);
    t.igual(sin, con, 'movimiento reducido, ' + nombre + ': los mismos avisos en el mismo orden');
  });
  t.igual(quieto(), 0, 'nada queda vivo');
}

/* ---------- Gestos al azar (semilla fija): nada en NaN, elev entre 0 y 1, y todo vuelve exacto a su base ---------- */
{
  let semilla = 20261201;
  const azar = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
  const de = l => l[Math.floor(azar() * l.length)];
  const problemas = []; let maxElev = 0, minElev = 0;
  for (let vuelta = 0; vuelta < 80; vuelta++) {
    PP.ajustes.movimiento = azar() > 0.15;
    const nodos = [0, 1, 2].map(i => nodo({ x: 100 * i, y: 50, casa: { x: 100 * i, y: 50 } }));
    const bucles = [], historia = []; let corte = false;
    const gestos = {
      levantar: n => A.levantar(n), posar: n => A.posar(n, azar() * 600, azar() * 300), posarAqui: n => A.posar(n), volver: n => A.volver(n),
      sacudir: n => A.sacudir(n), pop: n => A.pop(n), salir: n => A.salir(n), voltear: n => A.voltear(n, () => {}),
      latir: n => { bucles.push(A.latir(n)); }, flotar: n => { bucles.push(A.flotar(n)); },
      pararTodo: n => { corte = true; A.pararTodo(n); }, pararFinal: n => { A.pararTodo(n, true); },
      rechazo: n => A.sec([() => A.sacudir(n), 100, () => A.volver(n)]),
      secLarga: n => A.sec([() => A.levantar(n), () => A.posar(n, 300, 200), 80, () => A.sacudir(n), () => A.levantar(n), () => A.volver(n)], { de: n }),
      juntos: n => A.junto([A.pop(n), A.posar(n, 200, 200), A.voltear(n)]),
      pararUno: () => { const m = historia.length ? de(historia) : null; if (m) { const alFinal = azar() > 0.5; if (!alFinal && m.activa) corte = true; m.parar(alFinal); } },
      arrastra: n => { n.x = azar() * 600; n.y = azar() * 300; }
    };
    const nombres = Object.keys(gestos);
    for (let paso = 0; paso < 25; paso++) {
      const g = de(nombres), n = de(nodos);
      try { const m = gestos[g](n); if (m) historia.push(m); } catch (e) { problemas.push('excepción en ' + g + ': ' + e.message); }
      for (let c = Math.floor(azar() * 12); c > 0; c--) {
        R.avanzar(CUADRO);
        nodos.forEach(q => {
          ['x', 'y', 'angulo', 'escala', 'escalaX', 'alfa', 'elev'].forEach(k => { if (!Number.isFinite(q[k])) problemas.push(k + ' no es finito tras ' + g); });
          maxElev = Math.max(maxElev, q.elev); minElev = Math.min(minElev, q.elev);
        });
      }
    }
    bucles.forEach(m => m.parar());
    PP.ajustes.movimiento = true;
    R.avanzar(3000);
    nodos.forEach(q => {
      if (q.escala !== 1 || q.escalaX !== 1 || q.angulo !== 0) problemas.push('vuelta ' + vuelta + ': no volvió a su base ' + [q.escala, q.escalaX, q.angulo]);
      /* Solo un parar() a mano deja algo a medias; los gestos que se pisan entre sí, no. */
      if (!corte && ((q.elev !== 0 && q.elev !== 1) || (q.alfa !== 0 && q.alfa !== 1))) problemas.push('vuelta ' + vuelta + ': quedó a medias ' + [q.elev, q.alfa]);
    });
    if (A.activas() !== 0 || A.estado().secs !== 0) { problemas.push('vuelta ' + vuelta + ': quedó algo vivo'); A.pararTodo(); R.avanzar(CUADRO); }
    if (historia.some(m => m.activa)) problemas.push('vuelta ' + vuelta + ': un manejador sigue activo sin nada vivo');
  }
  t.igual(problemas.slice(0, 5), [], '2000 gestos al azar que se pisan entre sí: nada en NaN, nada a medias, todo vuelve a su base y nada queda vivo');
  t.ok(maxElev <= 1 + 1e-9 && minElev >= -1e-9, 'y elev nunca sale de 0 a 1', { maxElev, minElev });
  t.ok(b.errores.length === 0, 'sin errores en todo el recorrido', b.errores.slice(0, 3));
}

/* ---------- La reserva: los registros se reutilizan ---------- */
{
  quieto(); R.avanzar(CUADRO);
  const antes = A.estado();
  for (let i = 0; i < 200; i++) { const o = nodo(); A.a(o, { x: 1 }, { ms: 30 }); A.sacudir(o, { ms: 30 }); R.avanzar(40); }
  const despues = A.estado();
  t.ok(despues.vivas === 0 && despues.reserva <= Math.max(antes.reserva, 8), 'los registros vuelven a la reserva y se reutilizan (no crece con el uso)', { antes, despues });
  t.ok(despues.reserva > 0, 'la reserva guarda registros');
}

/* ---------- latir con vueltas: finito, avisa y deja dormir al reloj ---------- */
{
  quieto();
  const n = nodo({ escala: 1.2 }); let fin = 0, finObj = null, luego = null;
  const m = A.latir(n, { vueltas: 2, ms: 400, alTerminar: o => { fin++; finObj = o; } });
  m.luego(ok => { luego = ok; });
  /* Cuenta los latidos: veces que la escala sube por encima de la mitad del latido. */
  let latidos = 0, arriba = false, hi = 0, lo = 9;
  for (let i = 0; i < 52; i++) {
    R.avanzar(CUADRO); hi = Math.max(hi, n.escala); lo = Math.min(lo, n.escala);
    const sube = n.escala > 1.2 * 1.03;
    if (sube && !arriba) latidos++;
    arriba = sube;
  }
  t.ok(latidos === 2 && hi > 1.2 * 1.05 && hi <= 1.2 * 1.06 + 1e-9 && lo >= 1.2 - 1e-9, 'latir con vueltas 2: late dos veces entre su escala y 6 % más', { latidos, hi, lo });
  t.ok(!m.activa && m.completa && fin === 1 && finObj === n && luego === true, 'y termina solo: alTerminar(n) una vez y luego(true)', { activa: m.activa, fin, luego });
  t.ok(n.escala === 1.2 && A.activas(n) === 0, 'deja la escala base exacta y nada vivo', n.escala);
  R.avanzar(500); t.igual(fin, 1, 'alTerminar no se repite');
  /* Sin vueltas (o con algo que no sirve) sigue siendo un bucle. */
  const malos = [undefined, 0, -2, NaN, 'x', Infinity];
  const bs = malos.map(v => A.latir(nodo(), { vueltas: v, ms: 200 }));
  R.avanzar(3000);
  t.ok(bs.every(x => x.activa), 'latir sin vueltas, o con vueltas 0, negativas, NaN, texto o infinitas, sigue en bucle', bs.map(x => x.activa));
  bs.forEach(x => x.parar());
  /* vueltas se redondea, y 0,3 cuenta como 1. */
  const r1 = nodo(); const m1 = A.latir(r1, { vueltas: 0.3, ms: 200 }); R.avanzar(200 + 2 * CUADRO);
  t.ok(!m1.activa && m1.completa, 'vueltas 0,3 late una vez y termina');
  const r2 = nodo(); const m2 = A.latir(r2, { vueltas: 2.6, ms: 100 }); R.avanzar(17 * CUADRO);
  t.ok(m2.activa, 'vueltas 2,6 se redondea a 3 (a los 283 ms sigue)'); R.avanzar(2 * CUADRO);
  t.ok(!m2.activa && m2.completa && r2.escala === 1, 'y a los 300 ms ya terminó');
  /* Como el bucle: los adornos con cede (el resalte de la entrada, el salto de levantar) no lo cortan; salir sí. */
  const c = nodo(); const mc = A.latir(c, { vueltas: 3, ms: 300 }); R.avanzar(100);
  const ad = A.onda(c, { escala: 0.06 }, { ms: 600, forma: 'pulso', bucle: true, cede: true, por: true }); A.levantar(c); R.avanzar(100);
  t.ok(mc.activa && !ad.activa, 'una onda con cede no le quita la escala a un latir con vueltas', { latir: mc.activa, adorno: ad.activa });
  R.avanzar(900);
  t.ok(!mc.activa && mc.completa && c.escala === 1, 'que termina bien y deja la escala base', c.escala);
  const s = nodo(); let finS = 0; const ms = A.latir(s, { vueltas: 4, alTerminar: () => finS++ }); R.avanzar(100);
  A.salir(s);
  t.ok(!ms.activa && !ms.completa && finS === 0, 'salir corta un latir con vueltas (sin su alTerminar)', { activa: ms.activa, finS });
  R.avanzar(400); t.igual(s.escala, 1, 'y la escala queda en su base');
  /* Movimiento reducido: no se ve y avisa en el cuadro siguiente. */
  PP.ajustes.movimiento = false;
  const rd = nodo(); let finR = 0; const mr = A.latir(rd, { vueltas: 3, alTerminar: () => finR++ });
  t.ok(mr.activa && finR === 0, 'con menos movimiento el aviso no llega antes de devolver');
  R.avanzar(CUADRO);
  t.ok(!mr.activa && mr.completa && finR === 1 && rd.escala === 1, 'y llega en el cuadro siguiente, con la escala en su base', { finR, escala: rd.escala });
  t.ok(!A.latir(nodo(), { ms: 200 }).activa, '(sin vueltas, con menos movimiento el bucle no arranca, como siempre)');
  PP.ajustes.movimiento = true;
  t.igual(quieto(), 0, 'nada queda vivo');
}

b.cerrar();

/* ---------- El reloj duerme cuando no hay nada animándose (con un rAF de mentira) ---------- */
{
  const d = banco.cargar(['papel.js', 'reloj.js', ANIM], { antes(w) { w.__cola = []; w.requestAnimationFrame = f => { w.__cola.push(f); return w.__cola.length; }; } });
  const P = d.PP, cola = d.w.__cola; let ahora = 0;
  const bombear = tope => { let c = 0; while (cola.length && c < tope) { ahora += CUADRO; cola.shift()(ahora); c++; } return c; };
  P.reloj.manual(false);
  t.igual(bombear(10), 0, 'sin animaciones el reloj no pide cuadros');
  const o = { x: 0 }; P.anim.a(o, { x: 10 }, { ms: 100 });
  t.igual(cola.length, 1, 'animar despierta el reloj');
  const cuadros = bombear(100);
  t.ok(o.x === 10 && cuadros >= 6 && cuadros <= 9, 'corre los cuadros de la animación y se duerme', cuadros);
  t.igual(cola.length, 0, 'al terminar no pide más cuadros');
  const n = { escala: 1 }; const lat = P.anim.latir(n);
  t.igual(bombear(50), 50, 'un bucle mantiene despierto el reloj');
  lat.parar();
  const resto = bombear(50);
  t.ok(resto <= 1 && cola.length === 0, 'al parar el bucle, el reloj se duerme', resto);
  P.anim.espera(50); t.ok(bombear(50) >= 3 && cola.length === 0, 'una espera despierta el reloj y después duerme');
  /* Regresión: un bucle sobre un nodo ya quitado, o sin nada que mover, no deja el reloj despierto para siempre. */
  const ido = P.anim.latir({ x: 0, y: 0, escala: 1, escena: null }); P.anim.flotar({ x: 0, y: 0, angulo: 0, quitado: true });
  P.anim.onda({ x: 0 }, { x: NaN }, { bucle: true }); P.anim.onda({ x: 0 }, {}, { bucle: true });
  const tras = bombear(300);
  t.ok(!ido.activa && tras <= 1 && cola.length === 0 && P.anim.activas() === 0, 'bucles sobre un nodo quitado o sin propiedades: el reloj sigue dormido', { cuadros: tras, cola: cola.length });
  /* Regresión: una sec cortada en su espera no deja el reloj corriendo hasta que venza la espera. */
  const pz = { x: 0, y: 0, escala: 1, elev: 0, casa: { x: 5, y: 5 } };
  P.anim.sec([() => P.anim.sacudir(pz, { ms: 50 }), 5000, () => P.anim.volver(pz)]);
  bombear(10); P.anim.pararTodo(pz);
  t.ok(bombear(300) <= 1 && cola.length === 0 && pz.x === 0, 'pararTodo sobre una sec en espera: el reloj se duerme en el acto');
  t.ok(d.errores.length === 0, 'sin errores con el reloj automático', d.errores);
  d.cerrar();
}

/* ---------- Sin reloj: todo salta al final y nada revienta ---------- */
{
  const s = banco.cargar(['papel.js', ANIM]);
  const P = s.PP; let fin = 0, error = null, m = null, lat = null; const o = { x: 0 }, n = { x: 0, y: 0 };
  try {
    m = P.anim.a(o, { x: 10 }, { ms: 200, alTerminar: () => fin++ });
    lat = P.anim.latir(n); P.anim.flotar(n);
    P.anim.sec([() => P.anim.posar(n, 50, 60), 100, () => P.anim.sacudir(n)]).luego(() => fin++);
  } catch (e) { error = e; }
  t.ok(!error && s.errores.length === 0, 'sin reloj.js no hay errores', error && error.message);
  t.ok(o.x === 10 && fin === 2 && m && !m.activa && m.completa, 'sin reloj: salta al final y avisa', { x: o.x, fin });
  t.ok(lat && !lat.activa && n.x === 50 && n.y === 60, 'sin reloj: los bucles no arrancan y las secuencias terminan', n);
  s.cerrar();
}
/* ---------- Sin el núcleo: no carga ni rompe ---------- */
{
  const s = banco.cargar([ANIM]);
  t.ok(s.errores.length === 0 && s.w.SAMSAN_PAPEL === undefined, 'sin papel.js, anim.js no hace nada y no falla', s.errores);
  s.cerrar();
}

t.fin();
if (!SIN_CONTROL && !process.exitCode) controlAnim();

/* ---------- Control negativo: cada copia de anim.js con una cosa deshecha tiene que hacer fallar estas pruebas ---------- */
function copiasAnim() {
  return [
    ['latir con vueltas sigue en bucle', 'k = esNum(o.vueltas) && o.vueltas > 0 ? Math.max(1, Math.round(o.vueltas)) : 0;', 'k = 0;'],
    ['latir con vueltas no avisa al terminar', 'return cerrar(m, n, o);\n  };', 'return m;\n  };'],
    ['latir con vueltas no redondea', 'Math.max(1, Math.round(o.vueltas))', 'o.vueltas'],
    ['un adorno con cede pisa el latido finito', 'if (r.bucle || r.firme || a > amp) return true;', 'if (r.bucle || a > amp) return true;'],
    ['salir no corta el latido finito', 'if (r.viva && (r.bucle || r.firme) && r.obj === n) cortar(r, false);', 'if (r.viva && r.bucle && r.obj === n) cortar(r, false);']
  ];
}
function controlAnim() {
  const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
  const copias = copiasAnim();
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'anim.js'), 'utf8');
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0;
  copias.forEach((c, k) => {
    const [nombre, de, a] = c, veces = fuente.split(de).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en anim.js (tiene que ser una)'); return; }
    const ruta = path.join(dir, 'anim_control_' + process.pid + '_' + k + '.js');
    fs.writeFileSync(ruta, fuente.replace(de, a));
    const h = spawnSync(process.execPath, [__filename, '--sin-control'], { env: Object.assign({}, process.env, { SAMSAN_PAPEL_ANIM: ruta }), encoding: 'utf8' });
    fs.unlinkSync(ruta);
    const salida = (h.stdout || '') + (h.stderr || '');
    if (h.status === 0) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
    else if (!/FALLA /.test(salida)) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota no falló por una comprobación sino por otra cosa\n' + salida.slice(-400)); }
  });
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de la animación: ' + (copias.length - mal) + ' de ' + copias.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}
