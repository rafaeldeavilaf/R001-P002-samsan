/* Pruebas de assets/papel/calidad.js: niveles, fijar, medir, vigilar y menos movimiento.

     node tools/verify_papel.js calidad              la prueba (la que corre Actions)
     node tools/papel/prueba_calidad.js --control    control negativo: copias de calidad.js rotas a
                                                     propósito, que esta misma prueba debe rechazar (cerca de 1 min)

   El control rompe la fuente con reemplazos de texto: si calidad.js cambia y uno ya no se aplica,
   avisa «NO SE APLICÓ» y hay que ponerlo al día. No corre en Actions. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const banco = require('./banco');
if (process.argv.includes('--control')) { controlNegativo(); return; }
const t = banco.informe('calidad');
/* PRUEBA_CALIDAD_JS=<ruta de una copia de calidad.js> prueba esa copia en vez de la del repo (lo usa el control). */
const CALIDAD = process.env.PRUEBA_CALIDAD_JS ? path.resolve(process.env.PRUEBA_CALIDAD_JS) : path.join(banco.PAPEL, 'calidad.js');
const MODS = ['papel.js', 'reloj.js', CALIDAD];
const C60 = 1000 / 60;

function controlNegativo() {
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'calidad.js'), 'utf8').replace(/\r\n/g, '\n');
  const cambia = (de, a) => s => s.replace(de, a);
  const ROTAS = [
    ['vigilar mantiene despierto el reloj', cambia('    } else malo = 0;\n  }', '    } else malo = 0;\n    return true;\n  }')],
    ['umbral de alto en 40', cambia('Q.umbrales = { alto: 50, medio: 30 }', 'Q.umbrales = { alto: 40, medio: 30 }')],
    ['fijar no limpia las piezas', cambia('&& PP.limpiar) PP.limpiar();', '&& PP.limpiar) { /* roto */ }')],
    ['fijar limpia siempre', cambia('if (dprAhora !== dprAntes && PP.limpiar)', 'if (PP.limpiar)')],
    ['no pone la partida al cargar', cambia("nivel = Q.partida(); poner(nivel); motivo = 'partida';", "motivo = 'partida';")],
    ['medir baja a la partida antes de medir', cambia('    /* Todo lo que usa el cuadro se reserva aquí', "    if (aplicar) Q.fijar(inicio, 'partida');\n    /* Todo lo que usa el cuadro se reserva aquí")],
    ['medir sin medida sube el nivel', cambia('else n = nivel < inicio ? nivel : inicio;', 'else n = inicio;')],
    ['una medida que confirma el nivel no deja su motivo', cambia("if (medido && nivel === n) motivo = 'medida';", '')],
    ['fijar repone ajustes sin avisar', cambia('if (n === anterior && !repuesto) return false;', 'if (n === anterior) return false;')],
    ['fijar con lo mismo cambia el motivo', cambia("if (n === anterior && !repuesto) return false;\n    motivo = porque === undefined ? 'fijado' : String(porque);", "motivo = porque === undefined ? 'fijado' : String(porque);\n    if (n === anterior && !repuesto) return false;")],
    ['medir no acota cuadros ni descartar', cambia('var N = entero(o.cuadros || 40, 40, 2, 600), descartar = entero(o.descartar, 5, 0, 120);', 'var N = Math.max(2, o.cuadros || 40), descartar = o.descartar === undefined ? 5 : Math.max(0, o.descartar);')],
    ['medir no acota msMax', cambia('var msMax = entero(o.msMax || 900, 900, 1, 5000),', 'var msMax = o.msMax || 900,')],
    ['copias sin tope', cambia('copias = entero(o.copias || 150, 150, 1, 5000)', 'copias = entero(o.copias || 150, 150, 1, 9000)')],
    ['o.esperar no espera', cambia('if (o.esperar && document.addEventListener) return esperarVista(o, alTerminar);', '')],
    ['o.esperar se rinde si se oculta a mitad', cambia('if (o.esperar) {      /* se ocultó a mitad', 'if (false) {      /* se ocultó a mitad')],
    ['el mango de la espera no cancela la medida que siguió', cambia('if (sigue) { sigue.cancelar(); return; }', 'if (sigue) return;')],
    ['quitar se lleva todas las suscripciones de la función', cambia('if (oyentes[k] === ficha) oyentes.splice(k, 1);', 'if (oyentes[k].fn === fn) oyentes.splice(k, 1);')],
    ['los avisos no hacen cola', cambia('    if (avisando) return;\n', '')],
    ['las pausas cuentan', cambia('if (primero || regreso || (hueco - dt > PAUSA && dt <= LENTO)) { regreso = false; saltar = Math.max(saltar, 2); }', 'regreso = false;')],
    ['un cuadro larguísimo pasa por pausa', cambia('(hueco - dt > PAUSA && dt <= LENTO)', '(hueco - dt > PAUSA)')],
    ['medir deja su lienzo en la página', cambia('if (c.parentNode) c.parentNode.removeChild(c);', '')],
    ['medir no se quita del reloj', cambia('PP.reloj.quitar(cuadro);', '')],
    ['medir mide con la pestaña oculta', cambia('if (oculta()) {\n      if (o.esperar', 'if (false) {\n      if (o.esperar')],
    ['una sola tanda', cambia('if (corte >= 0 && (cerrada || n - corte >= TANDA_MIN)) b = Q._decidir(dts.slice(corte, n));', 'a = Q._decidir(dts.slice(0, n));')],
    ['la primera tanda corta antes de tiempo', cambia('cerrada = enTanda >= tope || (corte >= 0 && lentos > perdon);', 'cerrada = enTanda >= tope || lentos > perdon;')],
    ['los atascos sueltos no se perdonan', cambia('if (hueco > ATASCO && atascos < 2) {', 'if (hueco > ATASCO && atascos < 0) {')],
    ['todos los atascos se perdonan', cambia('if (hueco > ATASCO && atascos < 2) {', 'if (hueco > ATASCO) {')],
    ['el tope de medir no es de tiempo real', cambia('        tiempo += hueco > dt ? hueco : dt;\n        trs[n] = trabajo; dts[n++] = dt;', '        tiempo += dt;\n        trs[n] = trabajo; dts[n++] = dt;')],
    ['los 2 s de vigilar no son de tiempo real', cambia('malo += hueco > dt ? (hueco < 250 ? hueco : 250) : dt;', 'malo += dt;')],
    ['vigilar sube solo', cambia('        else malo = SOSTENIDO;\n      }\n    } else malo = 0;', "        else malo = SOSTENIDO;\n      }\n    } else { malo = 0; if (vn === VENTANA && vLentos === 0 && nivel < 2) Q.fijar(nivel + 1, 'sube'); }")],
    ['baja con 1 s en vez de 2', cambia('var SOSTENIDO = 2000;', 'var SOSTENIDO = 1000;')],
    ['no atiende menos movimiento al cargar', cambia('aplicar(!!mq.matches);', '')],
    ['no escucha el cambio de movimiento', cambia("if (mq.addEventListener) mq.addEventListener('change', alCambio);", 'if (false) {}')],
    ['el sistema prende lo que apagó el juego', cambia('if (!pide && apagado)', 'if (!pide)')],
    ['guarda en localStorage', cambia('    nivel = n;\n', "    try { localStorage.setItem('q', n); } catch (e) {} nivel = n;\n")],
    ['bajo con dprMax 2', cambia("{ nombre: 'bajo', dprMax: 1,", "{ nombre: 'bajo', dprMax: 2,")],
    ['partida ignora la memoria', cambia("if ((typeof mem === 'number' && mem <= 2) ||", 'if (')],
    ['el oyente quitado sigue oyendo', cambia('if (oyentes[k] === ficha) oyentes.splice(k, 1);', '')],
    ['un nivel que no existe pasa', cambia('if (n < 0) return false;', 'if (n < 0) n = 0;')],
    /* El trabajo de CPU de cada cuadro (encargo calidad-fps). */
    ['_decidir ignora el trabajo', cambia('      if (nt < r.nivel) r.nivel = nt;\n', '')],
    ['medir decide solo con los FPS', cambia('nivel: m.nivel === null || m.nivel <= nivelT ? m.nivel : nivelT,', 'nivel: m.nivel,')],
    ['el trabajo es el de la mejor tanda', cambia('var t = Q._decidir(dts.slice(0, n), trs.slice(0, n)).trabajoP95', 'var t = Q._decidir(dts.slice(corte < 0 ? 0 : corte, n), trs.slice(corte < 0 ? 0 : corte, n)).trabajoP95')],
    ['umbral de trabajo alto en 4 ms', cambia('Q.umbralesTrabajo = { alto: 1.5, medio: 6 }', 'Q.umbralesTrabajo = { alto: 4, medio: 6 }')],
    ['el trabajo cuenta la espera del vsync', cambia('trabajo = tIni >= 0 && real >= tIni ? real - tIni : 0', 'trabajo = hueco')],
    ['el trabajo cuenta a los otros suscritos', cambia('trabajo = tIni >= 0 && real >= tIni ? real - tIni : 0', 'trabajo = hueco > dt ? hueco - dt : 0')],
    ['el trabajo no perdona ningún cuadro', cambia('function trabajoDe(ordenados, n) { return Math.round(ordenados[n - Math.floor(n / 20) - 1]', 'function trabajoDe(ordenados, n) { return Math.round(ordenados[n - 1]')]
  ];
  const correr = ruta => spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, ruta ? { PRUEBA_CALIDAD_JS: ruta } : {}), encoding: 'utf8', timeout: 60000 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calidad-control-'));
  let mal = 0;
  ROTAS.forEach(([nombre, romper], i) => {
    const rota = romper(fuente);
    if (rota === fuente) { console.log('  NO SE APLICÓ «' + nombre + '»'); mal++; return; }
    const ruta = path.join(dir, 'calidad_rota_' + i + '.js');
    fs.writeFileSync(ruta, rota);
    const r = correr(ruta);
    fs.unlinkSync(ruta);
    const fallas = ((r.stdout || '').match(/FALLA /g) || []).length;
    if (r.status === 0) { console.log('  SE ESCAPÓ «' + nombre + '»'); mal++; } else console.log('  rechazada «' + nombre + '»: ' + (fallas ? fallas + ' falla(s)' : 'no terminó'));
  });
  fs.rmdirSync(dir);
  const sana = correr(null);
  if (sana.status !== 0) { console.log('  La fuente sana NO pasa la prueba'); mal++; }
  console.log(mal ? 'FALLAS · control negativo de calidad: ' + mal + ' de ' + ROTAS.length + ' mal' : 'TODO OK · control negativo de calidad: ' + ROTAS.length + ' de ' + ROTAS.length + ' copias rotas rechazadas');
  process.exitCode = mal ? 1 : 0;
}

/* Pone un dato del aparato en el navigator de la ventana de prueba. */
function aparato(w, mem, nucleos) {
  Object.defineProperty(w.navigator, 'deviceMemory', { configurable: true, value: mem });
  Object.defineProperty(w.navigator, 'hardwareConcurrency', { configurable: true, value: nucleos });
}
function ocultar(w, si) {
  Object.defineProperty(w.document, 'hidden', { configurable: true, value: !!si });
  Object.defineProperty(w.document, 'visibilityState', { configurable: true, value: si ? 'hidden' : 'visible' });
  w.document.dispatchEvent(new w.Event('visibilitychange'));
}
/* jsdom nace con la página oculta (document.hidden es true): para medir hay que ponerla a la vista. */
function aLaVista(w) {
  Object.defineProperty(w.document, 'hidden', { configurable: true, value: false });
  Object.defineProperty(w.document, 'visibilityState', { configurable: true, value: 'visible' });
}
function lista(n, dt) { return Array.from({ length: n }, () => dt); }
function lienzosEnPagina(b) { return b.doc.body.querySelectorAll('canvas').length; }
/* Toda ventana de prueba nace como un aparato de 8 GB y 8 núcleos, salvo que la prueba diga otra cosa.
   jsdom copia en navigator.hardwareConcurrency los núcleos de la máquina que corre la prueba, y calidad.js
   pone el punto de partida al cargar: sin esto, el resultado dependería de la máquina (Actions tiene 4). */
function cargar(mods, o) {
  o = o || {};
  return banco.cargar(mods, Object.assign({}, o, { antes: w => { aparato(w, 8, 8); if (o.antes) o.antes(w); } }));
}
/* Cuenta las veces que corre PP.limpiar(). */
function espiarLimpiar(PP) {
  const cuenta = { n: 0 }, limpiar0 = PP.limpiar;
  PP.limpiar = function () { cuenta.n++; return limpiar0.apply(this, arguments); };
  return cuenta;
}

/* ================= 1. Niveles y fijar ================= */
{
  const b = cargar(MODS, { dpr: 2, antes: w => aparato(w, 8, 8) });
  const PP = b.PP, Q = PP.calidad;
  t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
  t.ok(!!Q, 'PP.calidad existe');
  t.igual(Q.niveles.map(n => n.nombre), ['bajo', 'medio', 'alto'], 'tres niveles: bajo, medio, alto');
  t.igual([Q.niveles[0].dprMax, Q.niveles[0].particulas, Q.niveles[0].sombrasVivas, Q.niveles[0].parallax], [1, 0.3, false, false], 'bajo: dprMax 1, partículas 0,3, sin sombras vivas ni parallax');
  t.igual([Q.niveles[1].dprMax, Q.niveles[1].particulas, Q.niveles[1].sombrasVivas, Q.niveles[1].parallax], [1.5, 0.6, true, true], 'medio: dprMax 1,5, partículas 0,6');
  t.igual([Q.niveles[2].dprMax, Q.niveles[2].particulas, Q.niveles[2].sombrasVivas, Q.niveles[2].parallax], [3, 1, true, true], 'alto: dprMax 3, todo');
  t.ok(Q.niveles.bajo === Q.niveles[0] && Q.niveles.alto === Q.niveles[2], 'los niveles también se alcanzan por nombre');
  t.igual(Q.nivel(), 2, 'con 8 GB y 8 núcleos nace en alto, como PP.ajustes');
  t.igual(Q.estado(), { nivel: 2, nombre: 'alto', fpsP5: null, cuadros: 0, motivo: 'partida', vigilando: false }, 'estado inicial: el punto de partida');
  t.igual(PP.ajustes.movimiento, true, 'sin pedido del sistema, el movimiento queda prendido');

  let limpiezas = 0; const limpiar0 = PP.limpiar;
  PP.limpiar = function () { limpiezas++; return limpiar0.apply(this, arguments); };
  const avisos = [];
  const quitar = Q.alCambiar((n, antes, motivo) => avisos.push([n, antes, motivo]));
  t.ok(typeof quitar === 'function', 'alCambiar devuelve la función que quita');

  const vieja = PP.pieza({ forma: PP.formas.rect(40, 20), color: '#E07A3F', clave: 'prueba-calidad' });
  t.igual(Q.fijar(0, 'prueba'), true, 'fijar(0) cambia el nivel');
  t.igual(Q.nivel(), 0, 'nivel() da 0');
  t.igual([PP.ajustes.dprMax, PP.ajustes.particulas, PP.ajustes.sombrasVivas, PP.ajustes.parallax], [1, 0.3, false, false], 'fijar aplica el nivel a PP.ajustes');
  t.igual([PP.ajustes.fibra, PP.ajustes.movimiento], [true, true], 'fijar no toca fibra ni movimiento');
  t.igual(PP.dpr(), 1, 'PP.dpr() baja a 1');
  t.igual(limpiezas, 1, 'cambió dprMax: PP.limpiar() una vez');
  t.igual(avisos, [[0, 2, 'prueba']], 'avisa con (nivel, anterior, motivo)');
  const nueva = PP.pieza({ forma: PP.formas.rect(40, 20), color: '#E07A3F', clave: 'prueba-calidad' });
  t.ok(nueva !== vieja && nueva.lienzo.width < vieja.lienzo.width, 'la pieza con clave se vuelve a dibujar más chica', [vieja.lienzo.width, nueva.lienzo.width]);
  t.igual(Q.estado().motivo, 'prueba', 'estado() guarda el motivo');

  t.igual(Q.fijar(0, 'otra vez'), false, 'fijar el mismo nivel devuelve false');
  t.igual([limpiezas, avisos.length], [1, 1], 'y ni limpia ni avisa');
  t.igual(Q.fijar('alto', 'por nombre'), true, 'fijar acepta el nombre del nivel');
  t.igual([Q.nivel(), PP.ajustes.dprMax, limpiezas], [2, 3, 2], 'vuelve a alto y limpia otra vez');
  t.igual(Q.fijar(1), true, 'fijar(1) sin motivo');
  t.igual([PP.dpr(), limpiezas, Q.estado().motivo], [1.5, 3, 'fijado'], 'medio en un aparato de dpr 2: 1,5 y limpia');

  /* Lo que debe fallar: niveles que no existen no cambian nada. */
  const antes = JSON.stringify(PP.ajustes);
  [7, -1, 1.5, 'otro', null, undefined, {}, NaN].forEach(malo => t.igual(Q.fijar(malo, 'malo'), false, 'fijar(' + String(malo) + ') devuelve false'));
  t.igual([Q.nivel(), JSON.stringify(PP.ajustes) === antes, limpiezas, avisos.length], [1, true, 3, 3], 'un nivel que no existe no cambia nada');

  /* Un oyente que falla no corta a los demás; el que se quita no vuelve a oír. */
  const ruido = b.w.console.error; b.w.console.error = () => {};
  let oyo = 0;
  Q.alCambiar(() => { throw new Error('a propósito'); });
  Q.alCambiar(() => { oyo++; });
  quitar();
  Q.fijar(2, 'x');
  b.w.console.error = ruido;
  t.igual([oyo, avisos.length], [1, 3], 'un oyente que falla no corta a los demás y el quitado ya no oye');
  let lanzo = false, noFn = null;
  try { noFn = Q.alCambiar('no soy función'); noFn(); } catch (e) { lanzo = true; }
  t.ok(!lanzo && typeof noFn === 'function', 'alCambiar con algo que no es función no revienta');
  b.cerrar();
}

/* PP.limpiar() solo corre si cambió la resolución real: con dpr 1, alto y medio dibujan igual. */
{
  const b = cargar(MODS, { dpr: 1 });
  const PP = b.PP, Q = PP.calidad;
  let limpiezas = 0; const limpiar0 = PP.limpiar;
  PP.limpiar = function () { limpiezas++; return limpiar0.apply(this, arguments); };
  Q.fijar(1); Q.fijar(0); Q.fijar(2);
  t.igual([limpiezas, PP.dpr(), PP.ajustes.dprMax], [0, 1, 3], 'en un aparato de dpr 1 cambiar de nivel no bota las piezas');
  b.cerrar();
}

/* fijar() con el nivel que ya rige: si nada cambió no hace nada; si alguien tocó PP.ajustes por fuera,
   los repone y los oyentes se enteran (la escena reajusta su lienzo con ese aviso). */
{
  const b = cargar(MODS, { dpr: 2 });
  const PP = b.PP, Q = PP.calidad, limpio = espiarLimpiar(PP), avisos = [];
  Q.alCambiar((n, antes, motivo) => avisos.push([n, antes, motivo]));
  t.igual([Q.fijar(2, 'nada'), Q.estado().motivo, limpio.n, avisos.length], [false, 'partida', 0, 0], 'fijar el nivel que ya rige, con los ajustes intactos: ni limpia, ni avisa, ni cambia el motivo');
  PP.ajustes.dprMax = 1;                       /* alguien lo tocó por fuera */
  t.igual(Q.fijar(2, 'reponer'), false, 'fijar el mismo nivel con un ajuste tocado por fuera devuelve false (el nivel no cambió)');
  t.igual([PP.ajustes.dprMax, PP.dpr(), limpio.n], [3, 2, 1], 'pero repone el ajuste y, como cambió la resolución, limpia');
  t.igual([avisos, Q.estado().motivo], [[[2, 2, 'reponer']], 'reponer'], 'y avisa a los oyentes, con nivel igual al anterior');
  PP.ajustes.particulas = 0;
  Q.fijar(2, 'otra');
  t.igual([PP.ajustes.particulas, limpio.n, avisos.length], [1, 1, 2], 'un ajuste que no es de resolución también se repone y se avisa, sin limpiar');
  b.cerrar();
}

/* ================= 1b. El punto de partida se pone al cargar ================= */
{
  /* El aparato más flojo no dibuja nada a la resolución de alto. */
  const b = cargar(MODS, { dpr: 3, antes: w => aparato(w, 1, 4) });
  const PP = b.PP, Q = PP.calidad;
  t.igual([Q.nivel(), Q.estado().motivo, PP.ajustes.dprMax, PP.dpr()], [0, 'partida', 1, 1], '1 GB en una pantalla de dpr 3: recién cargado ya está en bajo y PP.dpr() da 1');
  t.igual([PP.ajustes.particulas, PP.ajustes.sombrasVivas, PP.ajustes.parallax, PP.ajustes.fibra], [0.3, false, false, true], 'con todos los ajustes de bajo');
  const suya = PP.pieza({ forma: PP.formas.rect(90, 60), color: '#E07A3F' });
  const alta = PP.pieza({ forma: PP.formas.rect(90, 60), color: '#E07A3F', dpr: 3 });
  t.ok(suya.lienzo.width * 2 < alta.lienzo.width, 'y su primera pieza sale a resolución 1, no a 3', [suya.lienzo.width, alta.lienzo.width]);
  t.ok(b.errores.length === 0, 'poner la partida al cargar no da errores', b.errores);
  b.cerrar();
  [[2, 8, 1, 1.5, '2 GB'], [8, 4, 1, 1.5, '4 núcleos'], [undefined, undefined, 2, 3, 'sin datos del aparato'], [8, 8, 2, 3, '8 GB y 8 núcleos']].forEach(([mem, nuc, nivel, dpr, que]) => {
    const c = cargar(MODS, { dpr: 3, antes: w => aparato(w, mem, nuc) });
    t.igual([c.PP.calidad.nivel(), c.PP.dpr(), c.PP.calidad.estado().motivo], [nivel, dpr, 'partida'], que + ': al cargar queda en ' + ['bajo', 'medio', 'alto'][nivel]);
    c.cerrar();
  });
}
/* medir() corrige la partida con una sola limpieza: no baja antes de medir para volver a subir después. */
{
  const b = cargar(MODS, { dpr: 3, antes: w => { aparato(w, undefined, 4); aLaVista(w); } });
  const PP = b.PP, Q = PP.calidad, R = PP.reloj, limpio = espiarLimpiar(PP), avisos = [];
  Q._ahora = () => R.ahora();
  Q.alCambiar((n, antes, motivo) => avisos.push([n, antes, motivo]));
  const ancho = () => PP.pieza({ forma: PP.formas.rect(90, 60), color: '#E07A3F', clave: 'regresion-partida' }).lienzo.width;
  const w0 = ancho();
  let r = null; Q.medir(null, x => { r = x; });
  t.igual([Q.nivel(), limpio.n, avisos.length, ancho() === w0], [1, 0, 0, true], '4 núcleos, dpr 3: al empezar a medir no cambia el nivel, no bota piezas y no avisa');
  R.avanzar(1000);
  t.igual([r && r.nivel, limpio.n, avisos], [2, 1, [[2, 1, 'medida']]], 'a 60 FPS sube a alto con UNA limpieza y UN aviso');
  t.ok(ancho() > w0, 'y la pieza con clave se vuelve a dibujar una sola vez, más grande', [w0, ancho()]);
  /* Medir otra vez con el nivel ya por encima de la partida: tampoco baja a la partida para volver a subir. */
  const w1 = ancho();
  r = null; Q.medir(null, x => { r = x; });
  t.igual([Q.nivel(), limpio.n, avisos.length, ancho() === w1], [2, 1, 1, true], 'medir otra vez estando en alto: mientras mide sigue en alto, sin botar piezas');
  R.avanzar(1000);
  t.igual([r && r.nivel, limpio.n, avisos.length, ancho() === w1], [2, 1, 1, true], 'y si vuelve a dar alto: ni una limpieza ni un aviso más');
  b.cerrar();
}
{
  const b = cargar(MODS, { dpr: 3, antes: w => { aparato(w, undefined, 4); aLaVista(w); } });
  const PP = b.PP, Q = PP.calidad, R = PP.reloj, limpio = espiarLimpiar(PP), avisos = [];
  Q._ahora = () => R.ahora();
  Q.alCambiar((n, antes, motivo) => avisos.push([n, antes, motivo]));
  let r = null; Q.medir(null, x => { r = x; });
  R.avanzar(1000, 25);
  t.igual([r && r.nivel, r && r.medido, limpio.n, avisos.length, Q.estado().motivo], [1, true, 0, 0, 'medida'], 'si la medida confirma la partida (40 FPS: medio): cero limpiezas, cero avisos y el motivo pasa a «medida»');
  b.cerrar();
}

/* Sin medida, medir() nunca sube el nivel: no pisa uno elegido a mano ni uno que bajó la vigilancia. */
{
  const b = cargar(MODS, { dpr: 2 });      /* 8 GB y 8 núcleos: la partida es alto; en jsdom la página nace oculta */
  const PP = b.PP, Q = PP.calidad;
  /* Si medir() no avisa enseguida (una copia rota que mide con la página oculta), r queda en «nada». */
  const nada = { medido: null, motivo: null, nivel: null };
  let r = nada;
  Q.fijar('bajo', 'ajustes');
  Q.medir(null, x => { r = x; });
  t.igual([r.medido, r.motivo, r.nivel, Q.nivel(), Q.estado().motivo], [false, 'oculta', 0, 0, 'ajustes'], 'elegido bajo a mano y medir() no puede medir: sigue en bajo, con su motivo');
  r = nada; Q.medir({ muestras: ['x'] }, x => { r = x; });
  t.igual([r.motivo, r.nivel, Q.nivel()], ['sin-muestras', 0, 0], 'lo mismo con muestras inservibles');
  r = nada; Q.medir({ aplicar: false }, x => { r = x; });
  t.igual([r.nivel, Q.nivel()], [0, 0], 'y con aplicar: false informa el nivel que queda, no la partida');
  Q.fijar(2, 'x'); Q.fijar(1, 'vigilancia');
  r = nada; Q.medir(null, x => { r = x; });
  t.igual([r.nivel, Q.nivel(), Q.estado().motivo], [1, 1, 'vigilancia'], 'bajado a medio por la vigilancia: una medida que no mide no lo sube');
  aparato(b.w, 1, 8);
  r = nada; Q.medir(null, x => { r = x; });
  t.igual([r.nivel, Q.nivel(), Q.estado().motivo], [0, 0, 'partida'], 'pero si la partida es más baja que el nivel que hay, sí baja a la partida');
  Q.medir({ muestras: [1] });
  b.cerrar();
}

/* Avisos: una ficha por suscripción y en orden. */
{
  const b = cargar(MODS);
  const Q = b.PP.calidad;
  let veces = 0; const f = () => { veces++; };
  const quitarA = Q.alCambiar(f), quitarB = Q.alCambiar(f);
  Q.fijar(0);
  t.igual(veces, 2, 'la misma función suscrita dos veces oye dos veces');
  quitarA(); Q.fijar(1);
  t.igual(veces, 3, 'quitar una suscripción deja la otra');
  quitarA(); Q.fijar(0);
  t.igual(veces, 4, 'quitar dos veces la misma suscripción no se lleva la otra');
  quitarB(); Q.fijar(2);
  t.igual(veces, 4, 'y al quitar la segunda ya no oye');
  b.cerrar();
}
{
  const b = cargar(MODS);
  const Q = b.PP.calidad, oidos = [];
  Q.alCambiar(n => { if (n === 0) Q.fijar(1, 'rebote'); });
  Q.alCambiar((n, antes, motivo) => oidos.push([n, antes, motivo]));
  Q.fijar(0, 'baja');
  t.igual(oidos, [[0, 2, 'baja'], [1, 0, 'rebote']], 'un fijar() dentro de un aviso se entrega después y en orden, con su nivel y su anterior');
  t.igual([Q.nivel(), Q.estado().motivo], [1, 'rebote'], 'y queda el último nivel fijado');
  b.cerrar();
}
{
  /* Dos oyentes que se contestan sin fin no cuelgan la página. */
  const b = cargar(MODS);
  const Q = b.PP.calidad;
  let vueltas = 0;
  Q.alCambiar(n => { vueltas++; Q.fijar(n === 0 ? 1 : 0, 'eco'); });
  Q.fijar(0, 'x');
  t.ok(vueltas > 1 && vueltas <= 40, 'un oyente que siempre fija otro nivel se corta solo', vueltas);
  t.igual(Q.fijar(2, 'y'), true, 'y después fijar sigue sirviendo');
  b.cerrar();
}

/* ================= 2. Decidir con tiempos ================= */
{
  const b = cargar(MODS, { antes: w => aparato(w, 8, 8) });
  const PP = b.PP, Q = PP.calidad;
  t.igual(Q._decidir(lista(40, C60)), { nivel: 2, fpsP5: 60, cuadros: 40 }, '_decidir: 60 FPS parejos es alto');
  t.igual(Q._decidir(lista(40, 25)), { nivel: 1, fpsP5: 40, cuadros: 40 }, '_decidir: 40 FPS es medio');
  t.igual(Q._decidir(lista(40, 40)), { nivel: 0, fpsP5: 25, cuadros: 40 }, '_decidir: 25 FPS es bajo');
  t.igual(Q._decidir(lista(38, C60).concat([40, 40])).nivel, 2, '_decidir: de 40 cuadros perdona los 2 peores (percentil 5)');
  t.igual(Q._decidir(lista(37, C60).concat([40, 40, 40])), { nivel: 0, fpsP5: 25, cuadros: 40 }, '_decidir: con 3 lentos de 40 el percentil 5 ya es bajo');
  t.igual(Q._decidir(lista(10, C60).concat([40])).nivel, 0, '_decidir: con menos de 20 muestras manda el peor cuadro');
  t.igual(Q._decidir(lista(30, 33.4)).nivel, 1, '_decidir: 29,9 FPS cuenta como 30 (el vsync no es exacto)');
  t.igual(Q._decidir(lista(30, 20.2)).nivel, 2, '_decidir: 49,5 FPS cuenta como 50');
  t.igual(Q._decidir(lista(30, 21)).nivel, 1, '_decidir: 47,6 FPS no llega a alto');
  t.igual(Q._decidir(lista(30, 36)).nivel, 0, '_decidir: 27,8 FPS no llega a medio');
  t.igual(Q._decidir([]), { nivel: null, fpsP5: null, cuadros: 0 }, '_decidir: lista vacía no decide');
  t.igual(Q._decidir(['a', -1, NaN, 0, Infinity, null]), { nivel: null, fpsP5: null, cuadros: 0 }, '_decidir: sin números válidos no decide');
  t.igual(Q._decidir(), { nivel: null, fpsP5: null, cuadros: 0 }, '_decidir: sin lista no decide ni revienta');
  t.igual([Q.umbrales.alto, Q.umbrales.medio], [50, 30], 'umbrales 50 y 30');

  /* Punto de partida: solo lo que el aparato dice de sí mismo. */
  t.igual(Q.partida(), 2, 'partida: 8 GB y 8 núcleos empieza en alto');
  aparato(b.w, 2, 8); t.igual(Q.partida(), 1, 'partida: 2 GB empieza en medio');
  aparato(b.w, 8, 4); t.igual(Q.partida(), 1, 'partida: 4 núcleos empieza en medio');
  aparato(b.w, 1, 8); t.igual(Q.partida(), 0, 'partida: 1 GB empieza en bajo');
  aparato(b.w, undefined, undefined); t.igual(Q.partida(), 2, 'partida: sin datos empieza en alto');
  t.igual(Q.nivel(), 2, 'partida() solo informa: no cambia el nivel');

  /* medir con tiempos inyectados: decide enseguida. */
  aparato(b.w, 8, 8);
  let r = null;
  const m = Q.medir({ muestras: lista(40, 25) }, x => { r = x; });
  t.igual(r, { nivel: 1, nombre: 'medio', fpsP5: 40, cuadros: 40, medido: true, motivo: 'medida', trabajoP95: null }, 'medir con o.muestras decide sin esperar cuadros (sin o.trabajos, trabajoP95 es null)');
  t.igual([Q.nivel(), Q.estado().motivo, Q.estado().fpsP5, Q.estado().cuadros], [1, 'medida', 40, 40], 'y aplica el nivel y deja la medida en estado()');
  t.ok(m && typeof m.cancelar === 'function', 'medir devuelve { cancelar }');
  r = null; Q.medir({ muestras: lista(40, C60), aplicar: false }, x => { r = x; });
  t.igual([r.nivel, Q.nivel()], [2, 1], 'con aplicar: false informa y no cambia el nivel');
  r = null; Q.medir({ muestras: lista(40, C60) }, x => { r = x; });
  t.igual(Q.nivel(), 2, 'medir sí puede subir el nivel');
  aparato(b.w, 2, 8);
  r = null; Q.medir({ muestras: ['x'] }, x => { r = x; });
  t.igual([r.medido, r.motivo, r.nivel, Q.nivel(), r.fpsP5], [false, 'sin-muestras', 1, 1, null], 'muestras inservibles: no mide y deja el nivel de partida');
  t.igual(lienzosEnPagina(b), 0, 'con muestras no se crea ningún lienzo en la página');
  b.cerrar();
}

/* ================= 2b. El trabajo de CPU de cada cuadro ================= */
/* Con la CPU frenada ×6 la prueba seguía dando 60 FPS (copiar es de la tarjeta gráfica y el vsync manda) y
   elegía alto. Ahora también decide el percentil 95 del trabajo de la prueba en cada cuadro: vale el menor. */
{
  const b = cargar(MODS);
  const Q = b.PP.calidad;
  t.igual([Q.umbralesTrabajo.alto, Q.umbralesTrabajo.medio], [1.5, 6], 'umbrales de trabajo: 1,5 ms alto, 6 ms medio');
  t.igual(Q._decidir(lista(40, C60), lista(40, 0.5)), { nivel: 2, fpsP5: 60, cuadros: 40, trabajoP95: 0.5 }, '_decidir con trabajos: 60 FPS y 0,5 ms es alto');
  t.igual(Q._decidir(lista(40, C60), lista(40, 3)), { nivel: 1, fpsP5: 60, cuadros: 40, trabajoP95: 3 }, '_decidir: 60 FPS pero 3 ms de CPU por cuadro es medio');
  t.igual(Q._decidir(lista(40, C60), lista(40, 8)).nivel, 0, '_decidir: 60 FPS pero 8 ms de CPU es bajo');
  t.igual([1.5, 1.6, 6, 6.1].map(ms => Q._decidir(lista(40, C60), lista(40, ms)).nivel), [2, 1, 1, 0], '_decidir: los bordes (1,5 alto; 1,6 medio; 6 medio; 6,1 bajo)');
  t.igual(Q._decidir(lista(40, C60), lista(38, 0.5).concat([10, 10])).nivel, 2, '_decidir: de 40 cuadros perdona los 2 de más trabajo');
  t.igual(Q._decidir(lista(40, C60), lista(37, 0.5).concat([10, 10, 10])), { nivel: 0, fpsP5: 60, cuadros: 40, trabajoP95: 10 }, '_decidir: con 3 de 10 ms ya es bajo');
  t.igual(Q._decidir(lista(40, 25), lista(40, 0.5)).nivel, 1, '_decidir: con poco trabajo mandan los FPS (40 FPS es medio)');
  t.igual(Q._decidir(lista(40, C60), ['x', -1, NaN, Infinity]), { nivel: 2, fpsP5: 60, cuadros: 40, trabajoP95: null }, '_decidir: trabajos inservibles no deciden');
  t.igual(Q._decidir([], lista(40, 0.5)), { nivel: null, fpsP5: null, cuadros: 0, trabajoP95: null }, '_decidir: sin FPS no decide aunque haya trabajos');
  t.igual(Q._decidir(lista(40, C60), lista(40, 0)).trabajoP95, 0, '_decidir: 0 ms de trabajo vale');
  let r = null;
  Q.medir({ muestras: lista(40, C60), trabajos: lista(40, 3) }, x => { r = x; });
  t.igual([r.nivel, r.fpsP5, r.trabajoP95, Q.nivel()], [1, 60, 3, 1], 'medir con o.muestras y o.trabajos: 60 FPS y 3 ms es medio');
  b.cerrar();
}
/* medir() cronometra el trabajo de su propia prueba en cada cuadro: aquí cada copia cuesta tiempo de CPU. */
function conCosto(costo, o) {
  const b = cargar(MODS, Object.assign({ dpr: 2, antes: w => { aparato(w, 8, 8); aLaVista(w); } }, o || {}));
  const PP = b.PP, Q = PP.calidad, R = PP.reloj, v = { b, PP, Q, R, extra: 0, costo, r: null };
  Q._ahora = () => R.ahora() + v.extra;
  v.medir = op => {
    v.r = null;
    Q.medir(op || null, x => { v.r = x; });
    const lz = b.doc.body.querySelector('canvas');
    if (lz) { const c = lz.getContext('2d'), d0 = c.drawImage; c.drawImage = function () { v.extra += typeof v.costo === 'function' ? v.costo() : v.costo; return d0.apply(this, arguments); }; }
  };
  return v;
}
{
  /* 150 copias por cuadro: 0,004 ms por copia son 0,6 ms; 0,02 son 3 ms; 0,05 son 7,5 ms. */
  [[0.004, 2, 0.6, 'CPU rápida (0,6 ms por cuadro): alto'], [0.02, 1, 3, 'CPU lenta (3 ms por cuadro) con 60 FPS: medio, no alto'], [0.05, 0, 7.5, 'CPU muy lenta (7,5 ms por cuadro): bajo']].forEach(([costo, nivel, ms, que]) => {
    const v = conCosto(costo);
    v.medir();
    v.R.avanzar(1500);
    t.igual([v.r && v.r.medido, v.r && v.r.nivel, v.r && v.r.trabajoP95, v.r && v.r.fpsP5, v.Q.nivel()], [true, nivel, ms, 60, nivel], 'medir: ' + que);
    v.b.cerrar();
  });
  /* Una tanda con suerte (la CPU frenada a ratos no frena) no sube: el trabajo es de todos los cuadros. */
  const v = conCosto(0.02);
  let copias = 0;
  v.costo = () => (copias++ < 150 * 25 ? 0.02 : 0);      /* 3 ms los primeros 25 cuadros (5 de calentamiento y la primera tanda), 0 después */
  v.medir();
  v.R.avanzar(1500);
  t.igual([v.r && v.r.nivel, v.r && v.r.trabajoP95], [1, 3], 'la primera tanda con 3 ms y la segunda sin trabajo: medio (no vale la tanda con suerte)');
  v.b.cerrar();
  /* El trabajo de otros suscritos no es de la prueba: no cuenta como trabajo (sí alargaría los cuadros). */
  const o = conCosto(0.004);
  o.R.alCuadro(() => { o.extra += 5; return false; }, o.R.ORDEN.anim);
  o.medir();
  o.R.avanzar(1500);
  t.igual([o.r && o.r.nivel, o.r && o.r.trabajoP95], [2, 0.6], 'lo que trabajan otros suscritos del reloj no entra en trabajoP95');
  o.b.cerrar();
  /* Sin medida no hay trabajo. */
  const s = conCosto(0.02, { sinCanvas: true });
  s.medir();
  t.igual([s.r && s.r.medido, s.r && s.r.trabajoP95], [false, null], 'sin Canvas: trabajoP95 null');
  s.b.cerrar();
}

/* ================= 3. Medir con el reloj ================= */
{
  const b = cargar(MODS, { dpr: 2, antes: w => aparato(w, 2, 8) });
  const PP = b.PP, Q = PP.calidad, R = PP.reloj;
  const base = R.suscritos();
  Q._ahora = () => R.ahora();      /* el tiempo real de la prueba es el del reloj a mano */
  let r = null, veces = 0;
  Q.medir(null, x => { r = x; veces++; });
  t.igual([r && r.motivo, veces], ['oculta', 1], 'en jsdom la página nace oculta: medir no mide');
  aLaVista(b.w); r = null; veces = 0;
  Q.medir(null, x => { r = x; veces++; });
  t.igual([Q.nivel(), Q.estado().motivo], [1, 'partida'], 'mientras mide sigue el nivel que había (la partida que se puso al cargar; 2 GB: medio)');
  t.igual(lienzosEnPagina(b), 1, 'el lienzo de la prueba entra a la página');
  const lz = b.doc.body.querySelector('canvas');
  t.ok(lz.getAttribute('aria-hidden') === 'true' && /pointer-events:\s*none/.test(lz.style.cssText) && /opacity:\s*0\.01/.test(lz.style.cssText), 'oculto a la vista, al toque y al lector de pantalla', lz.style.cssText);
  t.igual([lz.width, lz.height], [1600, 900], 'mide a la resolución de alto (800 × 450 por dpr 2), no a la de partida');
  R.avanzar(C60);
  const d = banco.dibujos(lz);
  t.igual(d.length, 150, 'cada cuadro copia 150 piezas');
  t.igual(d.filter(x => x.m[1] !== 0).length, 20, 'y 20 de ellas van girando');
  const prohibidas = banco.llamadas(lz).map(x => x[0]).filter(n => /Gradient|createPattern|ImageData|fill|stroke/.test(n));
  t.igual(prohibidas, [], 'en el cuadro solo hay drawImage y transformaciones');
  t.ok(r === null, 'con un cuadro todavía no termina');
  const corridos = R.avanzar(1000);
  t.igual(veces, 1, 'alTerminar corre una sola vez', corridos);
  t.igual(r, { nivel: 2, nombre: 'alto', fpsP5: 60, cuadros: 40, medido: true, motivo: 'medida', trabajoP95: 0 }, 'a 60 FPS elige alto con 40 cuadros medidos (dos tandas de 20); el reloj a mano no trabaja: trabajoP95 0');
  t.igual([Q.nivel(), Q.estado().motivo, Q.estado().fpsP5], [2, 'medida', 60], 'la medida corrige el punto de partida');
  t.igual([lienzosEnPagina(b), R.suscritos()], [0, base], 'al terminar saca su lienzo y se quita del reloj');

  /* Aparato lento: la primera tanda no corta antes de tiempo (la segunda caería en el mismo mal rato). */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(40 * 22, 40);
  t.ok(r === null, 'a 25 FPS, a los 880 ms sigue en la primera tanda aunque ya va mal');
  R.avanzar(40, 40);
  t.igual([r && r.nivel, r && r.fpsP5, r && r.cuadros], [0, 25, 18], 'a 25 FPS el tope corta la primera tanda con 18 cuadros y elige bajo');
  t.igual([Q.nivel(), PP.ajustes.dprMax, lienzosEnPagina(b)], [0, 1, 0], 'bajo aplicado');

  /* Aparato medio: no llega a los 40 cuadros, corta por tiempo antes de 1 s. */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(25 * 35, 25); t.ok(r === null, 'a 40 FPS, a los 875 ms sigue midiendo');
  R.avanzar(25, 25);
  t.igual([r && r.nivel, r && r.fpsP5, r && r.cuadros], [1, 40, 31], 'a los 900 ms corta por tiempo con 31 cuadros y elige medio');

  /* Un tirón suelto en la prueba no cambia el resultado. */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(C60 * 20); R.avanzar(50, 50); R.avanzar(C60 * 40);
  t.igual([r && r.nivel, r && r.cuadros], [2, 40], 'un solo cuadro de 50 ms no baja de alto');
  /* Tirones del arranque: dañan la primera tanda, la segunda sale limpia y vale la mejor. */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(C60 * 5); R.avanzar(400, 50); R.avanzar(C60 * 40);
  t.ok(r && r.nivel === 2 && r.fpsP5 === 60 && r.cuadros >= 32 && r.cuadros < 36, 'ocho cuadros de 50 ms al arrancar y después limpio: alto, por la segunda tanda (el tope la corta con unos 13 cuadros)', r);
  t.igual(Q._decidir([50, 50, 50, 50, 50, 50, 50, 50].concat(lista(32, C60))).nivel, 0, 'los mismos cuadros en una sola lista darían bajo: la diferencia la hacen las dos tandas');
  /* Al revés: primera limpia, segunda con tirones. */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(C60 * 25); R.avanzar(100, 50);
  t.igual([r && r.nivel, r && r.fpsP5, r && r.cuadros], [2, 60, 22], 'primera tanda limpia y segunda sin remedio: sigue en alto');
  /* Tirones en las dos tandas: eso ya no es el arranque, es el aparato. */
  r = null; Q.medir(null, x => { r = x; });
  R.avanzar(C60 * 5);
  for (let i = 0; i < 2; i++) { R.avanzar(50, 25); R.avanzar(C60 * 18); }
  t.igual([r && r.nivel, r && r.fpsP5, r && r.cuadros], [1, 40, 40], 'dos cuadros de 25 ms en cada tanda: medio');

  /* Atascos del navegador (tiempo real que el reloj recorta a 50 ms): los dos primeros se perdonan. */
  let atasco = 0; Q._ahora = () => R.ahora() + atasco;
  r = null; Q.medir(null, x => { r = x; });
  atasco += 5000; R.avanzar(C60);
  t.ok(r === null, 'lo que tarde en llegar el primer cuadro no gasta el tope');
  atasco += 950; R.avanzar(50, 50); R.avanzar(C60 * 8); atasco += 600; R.avanzar(50, 50);
  t.ok(r === null, 'dos atascos sueltos (950 y 600 ms) no cortan la medida');
  R.avanzar(C60 * 45);
  t.igual([r && r.nivel, r && r.fpsP5, r && r.cuadros], [2, 60, 40], 'y tampoco la ensucian: sigue hasta sus 40 cuadros y elige alto');
  /* El tercero ya cuenta, y su tiempo real gasta el tope. */
  r = null; Q.fijar(2, 'x'); Q.medir(null, x => { r = x; });
  R.avanzar(C60);
  for (let i = 0; i < 3 && r === null; i++) { atasco += 950; R.avanzar(50, 50); }
  t.igual([r && r.medido, r && r.motivo, r && r.nivel, lienzosEnPagina(b)], [false, 'sin-muestras', 1, 0], 'tres atascos de 1 s calentando se comen el tope: no decide y deja el nivel de partida');
  /* Aparato que da 3 cuadros por segundo: no son atascos sueltos, es el aparato, y la prueba no se alarga. */
  r = null; Q.fijar(2, 'x'); Q.medir(null, x => { r = x; });
  R.avanzar(C60);
  let lentisimos = 0;
  while (r === null && lentisimos < 30) { atasco += 250; R.avanzar(50, 50); lentisimos++; }
  t.igual([r && r.medido, r && r.nivel, r && r.fpsP5, lentisimos, Q.nivel()], [true, 0, 20, 5, 0], 'cuadros de 300 ms: corta a los 5 (el tope es de tiempo real) y elige bajo');
  /* Lo mismo con cuadros de 200 ms, que no llegan a atasco. */
  r = null; Q.fijar(2, 'x'); Q.medir(null, x => { r = x; });
  R.avanzar(C60); lentisimos = 0;
  while (r === null && lentisimos < 30) { atasco += 150; R.avanzar(50, 50); lentisimos++; }
  t.igual([r && r.nivel, r && r.fpsP5, lentisimos], [0, 20, 5], 'cuadros de 200 ms: corta a los 5 y elige bajo');

  /* Piezas propias y grupos del catálogo. */
  const mia = PP.pieza({ forma: PP.formas.rect(30, 30), color: '#3F8FA6' });
  r = null; Q.medir({ piezas: [mia, { partes: [[mia, 0, 0], [null, 0, 0]] }, null, {}], copias: 12, moviles: 2, cuadros: 6, descartar: 1 }, x => { r = x; });
  R.avanzar(C60);
  const dm = banco.dibujos(b.doc.body.querySelector('canvas'));
  t.ok(dm.length === 12 && dm.every(x => x.img === mia.lienzo), 'o.piezas: copia las piezas dadas (sueltas y de grupos) y salta lo que no es pieza', dm.length);
  R.avanzar(C60 * 6);
  t.igual([r && r.cuadros, r && r.nivel], [6, 2], 'o.cuadros y o.descartar mandan');
  r = null; Q.medir({ piezas: [null, {}] }, x => { r = x; });
  t.igual([r && r.medido, r && r.motivo, lienzosEnPagina(b)], [false, 'sin-canvas', 0], 'o.piezas sin ninguna pieza: no mide');

  /* Lienzo suelto. */
  r = null; Q.medir({ suelto: true }, x => { r = x; });
  t.igual(lienzosEnPagina(b), 0, 'o.suelto: el lienzo no entra a la página');
  R.avanzar(1000); t.igual(r && r.nivel, 2, 'y mide igual');

  /* Cancelar y volver a medir. */
  let c1 = 0, c2 = 0;
  const m1 = Q.medir(null, () => { c1++; });
  R.avanzar(100); m1.cancelar(); R.avanzar(1000);
  t.igual([c1, lienzosEnPagina(b), R.suscritos()], [0, 0, base], 'cancelar: no avisa, saca el lienzo y se quita del reloj');
  m1.cancelar(); t.ok(true, 'cancelar dos veces no revienta');
  Q.medir(null, () => { c1++; }); R.avanzar(100);
  Q.medir(null, () => { c2++; }); R.avanzar(1000);
  t.igual([c1, c2, lienzosEnPagina(b), R.suscritos()], [0, 1, 0, base], 'una medida nueva cancela la que estaba en curso');

  /* Pestaña oculta: no mide. */
  Q.fijar(2, 'x');
  ocultar(b.w, true);
  r = null; Q.medir(null, x => { r = x; });
  t.igual(r, { nivel: 1, nombre: 'medio', fpsP5: null, cuadros: 0, medido: false, motivo: 'oculta', trabajoP95: null }, 'pestaña oculta: no mide, avisa enseguida y deja el nivel de partida');
  t.igual([Q.nivel(), Q.estado().motivo, lienzosEnPagina(b), R.suscritos()], [1, 'partida', 0, base], 'sin lienzo ni suscripción');
  ocultar(b.w, false);
  /* Se oculta a mitad de la medida. */
  Q.fijar(2, 'x'); r = null; veces = 0;
  Q.medir(null, x => { r = x; veces++; });
  R.avanzar(100); ocultar(b.w, true);
  t.igual([r && r.motivo, r && r.medido, r && r.nivel, lienzosEnPagina(b), R.suscritos()], ['oculta', false, 1, 0, base], 'si la pestaña se oculta a mitad de la medida, termina con el nivel de partida');
  ocultar(b.w, false); R.avanzar(1000);
  t.igual(veces, 1, 'y no vuelve a avisar');
  t.ok(b.errores.length === 0, 'sin errores de JS en las medidas', b.errores);
  b.cerrar();
}

/* o.esperar: con la página oculta no se rinde; mide cuando pasa a la vista. */
{
  const b = cargar(MODS, { dpr: 2 });      /* nace oculta */
  const PP = b.PP, Q = PP.calidad, R = PP.reloj, base = R.suscritos();
  Q._ahora = () => R.ahora();
  let r = null, veces = 0;
  const alFin = x => { r = x; veces++; };
  const m = Q.medir({ esperar: true }, alFin);
  R.avanzar(500);
  t.igual([veces, lienzosEnPagina(b), R.suscritos(), typeof (m && m.cancelar)], [0, 0, base, 'function'], 'oculta con o.esperar: no avisa, no mide y devuelve { cancelar }');
  ocultar(b.w, false);
  t.igual([veces, lienzosEnPagina(b), R.suscritos()], [0, 1, base + 1], 'al pasar a la vista empieza a medir');
  R.avanzar(1000);
  t.igual([veces, r && r.medido, r && r.nivel, r && r.motivo, lienzosEnPagina(b), R.suscritos()], [1, true, 2, 'medida', 0, base], 'y alTerminar corre una sola vez, con la medida');
  ocultar(b.w, true); ocultar(b.w, false); R.avanzar(1000);
  t.igual([veces, lienzosEnPagina(b)], [1, 0], 'después ya no escucha la visibilidad: no vuelve a medir');

  /* Se oculta a mitad de la medida: vuelve a esperar y mide de nuevo. */
  r = null; veces = 0;
  Q.medir({ esperar: true }, alFin);
  R.avanzar(100); ocultar(b.w, true);
  t.igual([veces, lienzosEnPagina(b), R.suscritos()], [0, 0, base], 'con o.esperar, si se oculta a mitad suelta el lienzo y no avisa');
  ocultar(b.w, false); R.avanzar(1000);
  t.igual([veces, r && r.medido, r && r.cuadros], [1, true, 40], 'y al volver mide de nuevo, entera');

  /* Cancelar: la espera, la medida que le siguió, y la espera que siguió a una medida. */
  veces = 0; ocultar(b.w, true);
  const m1 = Q.medir({ esperar: true }, alFin);
  m1.cancelar(); ocultar(b.w, false); R.avanzar(1000);
  t.igual([veces, lienzosEnPagina(b), R.suscritos()], [0, 0, base], 'cancelar durante la espera: al volver no mide');
  m1.cancelar(); t.ok(true, 'cancelar la espera dos veces no revienta');
  ocultar(b.w, true);
  const m2 = Q.medir({ esperar: true }, alFin);
  ocultar(b.w, false); R.avanzar(100);
  t.igual(lienzosEnPagina(b), 1, 'tras la espera, la medida está en curso');
  m2.cancelar(); R.avanzar(1000);
  t.igual([veces, lienzosEnPagina(b), R.suscritos()], [0, 0, base], 'el mismo { cancelar } de la espera cancela la medida que le siguió');
  const m3 = Q.medir({ esperar: true }, alFin);
  R.avanzar(100); ocultar(b.w, true);
  m3.cancelar(); ocultar(b.w, false); R.avanzar(1000);
  t.igual([veces, lienzosEnPagina(b), R.suscritos()], [0, 0, base], 'y el { cancelar } de una medida cancela la espera en que quedó al ocultarse');
  /* Una medida nueva cancela la espera de la anterior. */
  let otra = 0; ocultar(b.w, true);
  Q.medir({ esperar: true }, alFin);
  Q.medir({ muestras: lista(40, C60) }, () => { otra++; });
  ocultar(b.w, false); R.avanzar(1000);
  t.igual([veces, otra, lienzosEnPagina(b), R.suscritos()], [0, 1, 0, base], 'una medida nueva cancela la espera de la anterior');
  t.ok(b.errores.length === 0, 'o.esperar sin errores de JS', b.errores);
  b.cerrar();
}

/* Opciones numéricas disparatadas: se acotan; ni revienta, ni se cuelga, ni deja su lienzo en la página. */
{
  const raros = [Infinity, -Infinity, NaN, 'x', -3, 1e9, 2.5, null, {}];
  ['cuadros', 'descartar', 'copias', 'moviles', 'msMax'].forEach(clave => raros.forEach(valor => {
    const b = cargar(MODS, { antes: aLaVista });
    const Q = b.PP.calidad, R = b.PP.reloj, base = R.suscritos();
    Q._ahora = () => R.ahora();
    let veces = 0, lanzo = null, enPagina = -1;
    try { Q.medir({ [clave]: valor }, () => { veces++; }); enPagina = lienzosEnPagina(b); R.avanzar(1500); } catch (e) { lanzo = String(e); }
    t.igual([lanzo, veces, lienzosEnPagina(b), R.suscritos(), b.errores.length], [null, 1, 0, base, 0], 'medir({ ' + clave + ': ' + String(valor) + ' }) termina una vez, sin errores ni restos (lienzos mientras medía: ' + enPagina + ')');
    b.cerrar();
  }));
  const b = cargar(MODS, { antes: aLaVista });
  const Q = b.PP.calidad, R = b.PP.reloj;
  Q._ahora = () => R.ahora();
  ['cuadros', 'descartar', 'copias', 'moviles', 'msMax'].forEach(clave => {
    let r = null; Q.medir({ [clave]: Infinity }, x => { r = x; }); R.avanzar(1500);
    t.igual([r && r.medido, r && r.nivel, r && r.cuadros], [true, 2, 40], 'medir({ ' + clave + ': Infinity }) mide con el valor de siempre');
  });
  let r = null; Q.medir({ descartar: NaN }, x => { r = x; }); R.avanzar(1500);
  t.igual([r && r.medido, r && r.cuadros], [true, 40], 'descartar: NaN ya no deja la medida sin muestras');
  r = null; Q.medir({ cuadros: 1e9, msMax: 1e9 }, x => { r = x; });
  let n = 0; while (r === null && n < 2000) { R.avanzar(C60); n++; }
  t.ok(r && r.medido && r.cuadros >= 290 && r.cuadros <= 300 && n <= 302, 'cuadros y msMax tienen tope (600 cuadros, 5 s): la medida más larga posible corta a los 5 s', [r, n]);
  r = null; Q.medir({ copias: 1e9 }, x => { r = x; }); R.avanzar(C60);
  t.igual(banco.dibujos(b.doc.body.querySelector('canvas')).length, 5000, 'copias tiene tope: 5000 por cuadro');
  Q.medir({ muestras: [1] });
  b.cerrar();
}

/* Sin Canvas y sin reloj: no revienta. */
{
  const s = cargar(MODS, { sinCanvas: true, antes: w => { aparato(w, 8, 4); aLaVista(w); } });
  let r = null, lanzo = null;
  try { s.PP.calidad.medir(null, x => { r = x; }); s.PP.reloj.avanzar(500); } catch (e) { lanzo = String(e); }
  t.igual([lanzo, r && r.medido, r && r.motivo, r && r.nivel, s.PP.calidad.nivel()], [null, false, 'sin-canvas', 1, 1], 'sin Canvas no mide y deja el nivel de partida');
  t.igual([s.doc.body.querySelectorAll('canvas').length, s.errores.length], [0, 0], 'sin Canvas: nada en la página y sin errores', s.errores);
  t.igual(s.PP.calidad.fijar(0), true, 'sin Canvas, fijar sigue sirviendo');
  s.cerrar();

  const n = cargar(['papel.js', CALIDAD], { antes: w => { aparato(w, 8, 8); aLaVista(w); } });
  r = null; lanzo = null;
  try { n.PP.calidad.medir(null, x => { r = x; }); } catch (e) { lanzo = String(e); }
  t.igual([lanzo, r && r.motivo, r && r.nivel], [null, 'sin-reloj', 2], 'sin reloj.js medir no revienta y deja el nivel de partida');
  t.igual(n.PP.calidad.vigilar(), false, 'sin reloj.js vigilar devuelve false');
  try { n.PP.calidad.dejarDeVigilar(); n.PP.calidad.estado(); } catch (e) { lanzo = String(e); }
  t.igual([lanzo, n.errores.length], [null, 0], 'sin reloj.js nada revienta', n.errores);
  n.cerrar();

  const v = cargar(['reloj.js', CALIDAD]);
  t.ok(v.errores.length === 0 && !v.w.SAMSAN_PAPEL, 'sin papel.js el módulo no hace nada ni crea globales', v.errores);
  v.cerrar();
}

/* ================= 4. Vigilar ================= */
function conVigia(opciones) {
  const b = cargar(MODS, Object.assign({ dpr: 2, antes: w => { aparato(w, 8, 8); aLaVista(w); } }, opciones || {}));
  const PP = b.PP, v = { b, PP, Q: PP.calidad, R: PP.reloj, extra: 0, avisos: [] };
  v.Q.alCambiar((n, antes, motivo) => v.avisos.push([n, antes, motivo]));
  /* El «tiempo real» de la prueba es el del reloj más lo que se le sume: sumar es tiempo que el reloj no contó. */
  v.Q._ahora = () => v.R.ahora() + v.extra;
  v.pausa = ms => { v.extra += ms; };
  /* Lo que hace el reloj de verdad al despertar: un primer cuadro con un dt inventado de 16,67 ms. */
  v.despertar = ms => { v.extra += ms; v.R.avanzar(C60); };
  return v;
}
{
  const v = conVigia(), Q = v.Q, R = v.R;
  const base = R.suscritos();
  t.igual(Q.vigilar(), true, 'vigilar() empieza');
  t.igual([R.suscritos(), Q.estado().vigilando], [base + 1, true], 'se suscribe al reloj');
  Q.vigilar();
  t.igual(R.suscritos(), base + 1, 'vigilar dos veces no se suscribe dos veces');

  const n = R.avanzar(5000);
  t.igual([Q.nivel(), v.avisos.length], [2, 0], '5 s a 60 FPS: no baja');
  t.igual([Q.estado().fpsP5, Q.estado().cuadros], [60, n - 2], 'estado(): percentil 5 de la ventana y cuadros contados (los 2 primeros no cuentan)');

  /* Un tirón suelto no es motivo. */
  R.avanzar(50, 50); R.avanzar(3000);
  t.igual(Q.nivel(), 2, 'un cuadro suelto de 50 ms no baja');
  /* Mal un rato, pero no 2 s seguidos. */
  R.avanzar(1600, 40); t.ok(Q.estado().fpsP5 === 25, 'con cuadros de 40 ms el percentil 5 de la ventana cae a 25', Q.estado().fpsP5);
  R.avanzar(2000); R.avanzar(1600, 40); R.avanzar(2000);
  t.igual([Q.nivel(), v.avisos.length], [2, 0], 'mal 1,6 s, bien 2 s, mal 1,6 s: no son 2 s seguidos y no baja');
  /* Un cuadro lento cada 25 (4 %): el percentil 5 sigue arriba de 30. */
  for (let i = 0; i < 40; i++) { R.avanzar(C60 * 24); R.avanzar(40, 40); }
  t.igual([Q.nivel(), Q.estado().fpsP5], [2, 60], 'un cuadro lento de cada 25 no baja: el percentil 5 sigue en 60');
  R.avanzar(2000);

  /* 2 s seguidos por debajo de 30 FPS: baja uno. La ventana perdona 3 cuadros lentos y desde el cuarto cuenta. */
  R.avanzar(2080, 40);
  t.igual(Q.nivel(), 2, 'a 25 FPS, con 1,96 s de percentil 5 bajo todavía no baja');
  R.avanzar(40, 40);
  t.igual([Q.nivel(), v.avisos], [1, [[1, 2, 'vigilancia']]], 'a los 2 s seguidos baja un nivel, con motivo «vigilancia»');
  t.igual([v.PP.ajustes.dprMax, Q.estado().motivo], [1.5, 'vigilancia'], 'y lo aplica a PP.ajustes');
  /* Baja de a uno: para el siguiente hace falta otra tanda entera. */
  R.avanzar(2000, 40);
  t.igual(Q.nivel(), 1, 'tras bajar hay 30 cuadros de gracia y la cuenta empieza de cero: a los 2 s sigue en medio');
  R.avanzar(2400, 40);
  t.igual([Q.nivel(), v.avisos.length], [0, 2], 'si sigue mal, baja otro');
  let lanzo = null;
  try { R.avanzar(8000, 40); } catch (e) { lanzo = String(e); }
  t.igual([lanzo, Q.nivel(), v.avisos.length], [null, 0, 2], 'en bajo no hay más abajo: sigue mirando sin reventar');
  /* Nunca sube solo. */
  R.avanzar(10000);
  t.igual([Q.nivel(), Q.estado().fpsP5], [0, 60], '10 s a 60 FPS: no sube solo');

  Q.dejarDeVigilar();
  t.igual([R.suscritos(), Q.estado().vigilando], [base, false], 'dejarDeVigilar se quita del reloj');
  Q.fijar(2, 'x'); R.avanzar(6000, 40);
  t.igual(Q.nivel(), 2, 'sin vigilar, los cuadros lentos no bajan el nivel');
  Q.dejarDeVigilar(); t.ok(true, 'dejarDeVigilar dos veces no revienta');
  t.ok(v.b.errores.length === 0, 'vigilar sin errores de JS', v.b.errores);
  v.b.cerrar();
}

/* Pausas: el cuadro que sigue a un reloj dormido o a una pestaña oculta no es un tirón. */
{
  const v = conVigia(), Q = v.Q, R = v.R;
  Q.vigilar();
  R.avanzar(1000);
  const c0 = Q.estado().cuadros;
  /* 150 veces: el reloj duerme 5 s, despierta, y el cuadro siguiente tarda 50 ms (el trabajo de despertar). */
  for (let i = 0; i < 150; i++) { v.despertar(5000); R.avanzar(50, 50); }
  t.igual([Q.nivel(), Q.estado().cuadros - c0], [2, 0], 'los dos cuadros que siguen a un reloj dormido no cuentan');
  /* Con tres cuadros por despertar, el tercero sí cuenta: si es lento siempre, termina bajando. */
  for (let i = 0; i < 80 && Q.nivel() === 2; i++) { v.despertar(5000); R.avanzar(100, 50); }
  t.igual([Q.nivel(), Q.estado().cuadros - c0], [1, 43], 'el tercer cuadro tras despertar ya cuenta, y si siempre es lento baja el nivel (3 perdonados y 40 de 50 ms)');

  /* Cuadros larguísimos de verdad (400 ms reales, que el reloj recorta a 50) no son pausas: cuentan. */
  Q.fijar(2, 'x'); R.avanzar(3000);
  const c2 = Q.estado().cuadros;
  let largos = 0;
  while (Q.nivel() === 2 && largos < 200) { v.pausa(350); R.avanzar(50, 50); largos++; }
  t.igual([Q.nivel(), largos, Q.estado().cuadros - c2], [1, 11, 11], 'un aparato a 2,5 FPS no pasa por dormido: sus cuadros cuentan, y los 2 s son de tiempo real (3 perdonados y 8 cuadros, no 40)');

  /* Tirones repartidos: un cuadro lento de cada 15 (6,7 %) deja el percentil 5 por debajo de 30 sin tregua. */
  Q.fijar(2, 'x'); R.avanzar(3000);
  for (let i = 0; i < 10; i++) { R.avanzar(C60 * 14); R.avanzar(40, 40); }
  t.igual(Q.nivel(), 2, 'un cuadro lento de cada 15: a los 2,5 s todavía no baja (1 s para que el percentil caiga y 2 s seguidos)');
  for (let i = 0; i < 20 && Q.nivel() === 2; i++) { R.avanzar(C60 * 14); R.avanzar(40, 40); }
  t.igual(Q.nivel(), 1, 'pero sostenido sí baja: es percentil 5 por debajo de 30 FPS');

  /* Ráfagas cortas y lentas de verdad (animaciones de 400 ms a 25 FPS entre pausas): suman y bajan. */
  Q.fijar(2, 'x'); R.avanzar(3000);
  let rafagas = 0;
  while (Q.nivel() === 2 && rafagas < 60) { v.despertar(3000); R.avanzar(400, 40); rafagas++; }
  t.ok(Q.nivel() === 1 && rafagas > 5 && rafagas < 20, 'ráfagas lentas entre pausas terminan bajando un nivel', rafagas);
  v.b.cerrar();
}
/* Cargas largas (precalentar, cambio de tema): la vigilancia se pausa con dejarDeVigilar() y vigilar().
   Es el uso que documenta calidad.js; vigilar() prendido durante la carga sí baja, y nunca vuelve a subir. */
{
  const v = conVigia({ dpr: 3 }), Q = v.Q, R = v.R;
  Q.vigilar(); R.avanzar(1000);
  Q.dejarDeVigilar();
  R.avanzar(3000, 40);                    /* 3 s a 25 FPS: las piezas dibujándose por primera vez */
  Q.vigilar();
  R.avanzar(1900, 40);                    /* y todavía 1,9 s más de carga con la vigilancia ya prendida */
  R.avanzar(20000);
  t.igual([Q.nivel(), v.avisos.length], [2, 0], 'carga lenta con la vigilancia en pausa: no baja, y al volver a vigilar la ventana empieza de cero');
  R.avanzar(3000, 40);
  t.igual([Q.nivel(), v.avisos], [1, [[1, 2, 'vigilancia']]], 'con la vigilancia prendida, esos mismos 3 s lentos sí bajan un nivel (es el contrato)');
  v.b.cerrar();
}
/* Volver de una pestaña oculta. */
{
  const v = conVigia(), Q = v.Q, R = v.R;
  Q.vigilar();
  R.avanzar(1000);
  const c0 = Q.estado().cuadros;
  ocultar(v.b.w, true); ocultar(v.b.w, false); v.pausa(60000);
  R.avanzar(100, 50);
  t.igual(Q.estado().cuadros - c0, 0, 'al volver de una pestaña oculta, los dos primeros cuadros no cuentan');
  R.avanzar(C60);
  t.igual(Q.estado().cuadros - c0, 1, 'y el tercero ya cuenta');

  /* La carga de medir() no es el juego: esos cuadros no se vigilan. */
  const c1 = Q.estado().cuadros;
  let r = null; Q.medir(null, x => { r = x; });
  R.avanzar(40 * 23, 40);
  t.igual([r && r.nivel, Q.estado().cuadros - c1], [0, 0], 'mientras medir() corre, vigilar no cuenta esos cuadros');
  v.b.cerrar();
}

/* vigilar no mantiene despierto el reloj; medir sí. Aquí el reloj va de verdad, con un rAF de mentira. */
{
  const b = cargar(MODS, { antes: w => { aparato(w, 8, 8); aLaVista(w); } });
  const PP = b.PP, Q = PP.calidad, R = PP.reloj;
  const cola = []; let ahora = 0;
  b.w.requestAnimationFrame = f => { cola.push(f); return cola.length; };
  const tic = ms => { const f = cola.shift(); ahora += ms; f(ahora); };
  R.manual(false);
  Q.vigilar();
  t.igual(cola.length, 1, 'al suscribirse el reloj pide un cuadro');
  tic(16);
  t.igual(cola.length, 0, 'vigilar no pide más cuadros: el reloj se duerme');
  /* Otro pide cuadros: vigilar los ve pasar sin pedir ninguno. */
  let quedan = 30;
  R.alCuadro(() => --quedan > 0);
  for (let i = 0; cola.length && i < 500; i++) tic(16);      /* con tope: una copia rota no debe colgar la prueba */
  t.igual([quedan, cola.length], [0, 0], 'cuando el otro deja de pedir, el reloj se duerme aunque vigilar siga suscrito');
  t.ok(Q.estado().cuadros >= 25, 'y vigilar contó los cuadros que el otro pidió', Q.estado().cuadros);
  /* medir sí mantiene despierto el reloj hasta terminar. */
  let r = null; Q.medir(null, x => { r = x; });
  let vueltas = 0;
  while (cola.length && vueltas < 200) { tic(16); vueltas++; }
  t.ok(r && r.medido && r.nivel === 2 && vueltas >= 45 && vueltas < 50, 'medir mantiene despierto el reloj hasta terminar y después lo deja dormir', [vueltas, r]);
  t.ok(b.errores.length === 0, 'sin errores con el reloj de verdad', b.errores);
  b.cerrar();
}

/* ================= 5. Menos movimiento ================= */
{
  const r = cargar(MODS, { reducido: true });
  t.igual(r.PP.ajustes.movimiento, false, 'si el sistema pide menos movimiento, PP.ajustes.movimiento nace en false');
  r.PP.calidad.fijar(0); r.PP.calidad.fijar(2);
  t.igual(r.PP.ajustes.movimiento, false, 'y cambiar de nivel no lo vuelve a prender');
  r.cerrar();

  /* Un matchMedia que deja disparar el cambio. */
  function medios(inicial, viejo) {
    const m = { oyentes: [], pedidas: [] };
    m.matchMedia = q => {
      m.pedidas.push(q);
      const mq = { matches: inicial, media: q };
      if (viejo) mq.addListener = f => m.oyentes.push(f);
      else mq.addEventListener = (tipo, f) => { if (tipo === 'change') m.oyentes.push(f); };
      return mq;
    };
    m.cambiar = si => m.oyentes.forEach(f => f({ matches: si }));
    return m;
  }
  const m = medios(false);
  const b = cargar(MODS, { antes: w => { w.matchMedia = m.matchMedia; } });
  const avisos = [];
  b.PP.calidad.alCambiar((n, antes, motivo) => avisos.push([n, antes, motivo]));
  t.igual(m.pedidas, ['(prefers-reduced-motion: reduce)'], 'pregunta por prefers-reduced-motion al cargar');
  t.igual([b.PP.ajustes.movimiento, m.oyentes.length], [true, 1], 'sin pedido queda prendido y escucha el cambio');
  m.cambiar(true);
  t.igual([b.PP.ajustes.movimiento, avisos], [false, [[2, 2, 'movimiento']]], 'si el sistema pasa a pedir menos movimiento, lo apaga y avisa');
  m.cambiar(true);
  t.igual(avisos.length, 1, 'un cambio repetido no avisa otra vez');
  m.cambiar(false);
  t.igual([b.PP.ajustes.movimiento, avisos.length], [true, 2], 'si el sistema deja de pedirlo, lo vuelve a prender');
  /* Si lo apagó el juego, no es de este módulo prenderlo. */
  b.PP.ajustes.movimiento = false;
  m.cambiar(true); m.cambiar(false);
  t.igual([b.PP.ajustes.movimiento, avisos.length], [false, 2], 'si lo apagó el juego, el sistema no lo vuelve a prender');
  b.cerrar();

  const mv = medios(true, true);
  const bv = cargar(MODS, { antes: w => { w.matchMedia = mv.matchMedia; } });
  t.igual([bv.PP.ajustes.movimiento, mv.oyentes.length], [false, 1], 'navegador viejo (addListener): también escucha');
  mv.cambiar(false);
  t.igual(bv.PP.ajustes.movimiento, true, 'y atiende el cambio');
  bv.cerrar();

  const sin = cargar(MODS, { antes: w => { w.matchMedia = undefined; } });
  t.ok(sin.errores.length === 0 && sin.PP.calidad && sin.PP.ajustes.movimiento === true, 'sin matchMedia carga igual', sin.errores);
  sin.cerrar();
  const rota = cargar(MODS, { antes: w => { w.matchMedia = () => { throw new Error('no'); }; } });
  t.ok(rota.errores.length === 0 && rota.PP.calidad && rota.PP.ajustes.movimiento === true, 'con un matchMedia que falla carga igual', rota.errores);
  rota.cerrar();
  const muda = cargar(MODS, { antes: w => { w.matchMedia = () => ({ matches: true }); } });
  t.ok(muda.errores.length === 0 && muda.PP.ajustes.movimiento === false, 'con un matchMedia que no deja escuchar aplica el valor y no revienta', muda.errores);
  muda.cerrar();
}

/* ================= 6. Reglas del contrato, mirando la fuente ================= */
{
  const fuente = fs.readFileSync(CALIDAD, 'utf8');
  const codigo = fuente.replace(/\/\*[\s\S]*?\*\//g, '');
  t.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon/.test(codigo), 'nada se guarda y nada sale del navegador');
  t.ok(!/requestAnimationFrame|setInterval|setTimeout/.test(codigo), 'un solo reloj: ni rAF ni temporizadores propios');
  t.ok(!/=>|\blet\s|\bconst\s|\bclass\s|\bimport\s|`/.test(codigo), 'JavaScript ES5');
  t.ok(!/window\.[A-Za-z_$]+\s*=[^=]/.test(codigo), 'ningún global nuevo');
  t.ok(/^\s*\(function \(\) \{\s*'use strict';\s*var PP = window\.SAMSAN_PAPEL;\s*if \(!PP\) return;/.test(codigo), 'empieza como manda el contrato');
  t.ok(!/shadowBlur|\.filter\b|createPattern|getImageData|Gradient/.test(codigo), 'nada de lo prohibido por cuadro');
}

t.fin();
