/* Pruebas de assets/papel/rasgos.js y personaje.js, y de todos los assets/papel/personajes/*.json
   (contrato: docs/motor-papel.md, 3.13 y 3.14).
   USO: node tools/verify_papel.js personaje
        PERSONAJE_SIN_CONTROL=1 node tools/papel/prueba_personaje.js   sin el control negativo */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('personaje');
const ARCH = f => process.env['ARCH_' + f] ? path.resolve(process.env['ARCH_' + f]) : f + '.js';
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', ARCH('titere'), ARCH('cara'), ARCH('rasgos'), ARCH('personaje')];
const DIR = path.join(banco.PAPEL, 'personajes');

/* [módulo, nombre, texto (una sola vez), reemplazo] */
const MUTACIONES = [
  ['rasgos', 'la clave no lleva el color', "[o.id, p.w, p.h, p.color, p.color2].join('|')", "[o.id, p.w, p.h].join('|')"],
  ['rasgos', 'un color malo pasa', "/^#[0-9a-fA-F]{6}$/.test(v) ? v : d", 'true ? v : d'],
  ['rasgos', 'sinClave no se respeta', 'if (o.sinClave !== true) q.clave', 'q.clave'],
  ['personaje', 'no se rechazan claves desconocidas', "if (tiene.call(o, c) && buenas.indexOf(c) < 0) mal(", "if (false) mal("],
  ['personaje', 'no se mira la versión', "if (j.version !== VERSION) mal('version', 'version', j.version);", ''],
  ['personaje', 'el id acepta cualquier cosa', "!/^[a-z][a-z0-9-]{1,23}$/.test(j.id)", 'false'],
  ['personaje', 'los números no se recortan', 'else sal[k2] = tope(o[k2], rango[0], rango[1]);', 'else sal[k2] = o[k2];'],
  ['personaje', 'un color con HTML pasa', "if (typeof o[k2] !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(o[k2]))", 'if (false)'],
  ['personaje', 'un rasgo de otro sitio pasa', ' || PP.rasgos.lista[q.rasgo].grupo !== k) mal(', ') mal('],
  ['personaje', 'un hueso que no existe pasa', "if (HUESOS[d.esqueleto].indexOf(q.hueso) < 0) {", 'if (false) {'],
  ['personaje', 'sin tope de partes', "if (j.partes.length > TOPE_PARTES)", 'if (false)'],
  ['personaje', 'los pies se despegan del suelo', 'm.pieY = 198 - m.fh / 2;', 'm.pieY = 198 - m.fh;'],
  ['personaje', 'la cabeza no sube con el torso', 'm.cuelloY = m.torsoArriba + Math.min(8, m.th * 0.1);', 'm.cuelloY = -12;'],
  ['personaje', 'un hueco en el cuello', 'm.cuelloY = m.torsoArriba + Math.min(8, m.th * 0.1);', 'm.cuelloY = m.torsoArriba - 6;'],
  ['personaje', 'un hueco en el hombro', '- Math.min(m.aw * 0.3, m.tw * 0.22);', '+ 6;'],
  ['personaje', 'el hombro apenas toca', '- Math.min(m.aw * 0.3, m.tw * 0.22);', '- 1;'],
  ['personaje', 'el brazo levantado queda en el aire', 'mete = m.hombroX - m.tw / 2 + 2;', 'mete = 0;'],
  ['personaje', 'un hueco en la cadera', 'm.lt = m.piernaArriba - 4 - Math.min(16, m.th * 0.2);', 'm.lt = m.piernaArriba;'],
  ['personaje', 'un hueco en el tobillo', 'm.lp = 198 - m.fh + Math.min(8, m.fh * 0.22) - m.lt;', 'm.lp = m.piernaAbajo - m.lt;'],
  ['personaje', 'las orejas se despegan', 'x: m.hw / 2 + 9 * m.hk,', 'x: m.hw / 2 + 24 * m.hk,'],
  ['personaje', 'los brazos tapan el torso', 'py: -m.al / 2 + 10, z: 4.8 }', 'py: -m.al / 2 + 10, z: 6 }'],
  ['personaje', 'las piernas no se abren con el torso', 'm.piernaX = Math.max(m.piernaX, Math.min(m.tw * 0.23, m.tw / 2 - m.lw / 2));', ''],
  ['personaje', 'la bufanda no sigue el cuello', "if (R.cuello && hueso === 'torso' && at.cuello)", 'if (false)'],
  ['personaje', 'piensa no corre el brazo', 'brazoIzq: { angulo: ang, x: corre, z: 16 }', 'brazoIzq: { angulo: ang, z: 16 }'],
  ['personaje', 'las manos en alto se esconden', 'manoIzq: { z: 16 }, manoDer: { z: 17 }, ondas', 'ondas'],
  ['personaje', 'la mano no llega con el brazo corto', "y: m.al - 12, px: 0, py: -m.hr + 4, z: 8", "y: 68, px: 0, py: -m.hr + 4, z: 8"],
  ['personaje', 'piensa no mira el largo del brazo', 'ang = -Math.acos(tope((m.cuelloY - m.hombroY + 2) / pies, -0.9, 0.9));', 'ang = 3;'],
  ['personaje', 'el espejo no cambia de lado', "x === 'Izq' ? 'Der' : 'Izq'", 'x'],
  ['personaje', 'la cara no crece con la cabeza', 'c.escala = (esNum(c.escala) ? c.escala : 1) * k;', 'c.escala = 1;'],
  ['personaje', 'el carácter no llega a la cara', 'c.caracter = d.caracter;', ''],
  ['personaje', 'la piel no llega a las partes', 'if (d.piel && f && !c.color)', 'if (false)'],
  ['personaje', 'la piel pisa el color puesto a mano', 'if (d.piel && f && !c.color)', 'if (d.piel && f)'],
  ['personaje', 'el color del pelo no llega', 'q.color = d.colorPelo;', ''],
  ['personaje', 'la ceja rubia no se oscurece', 'r.ceja = PP.oscurecer(ceja, f);', ''],
  ['personaje', 'el ojo cerrado sin borde en piel oscura', 'r.haloOjo = borde(TINTA);', 'r.haloOjo = null;'],
  ['personaje', 'sin borde en pieles oscuras', 'if (rp.halo) c.halo = rp.halo;', ''],
  ['personaje', 'la boca no mira la piel', "con('boca', 'color', rp.boca);", ''],
  ['personaje', 'un peinado que no existe pasa', "!tiene.call(PP.rasgos.peinados, j.peinado)", 'false'],
  ['personaje', 'los extras no se cuelgan', 'H2[n] = {', 'var nada = {'],
  ['personaje', 'datos comparte el original', 'return guardados[id] ? JSON.parse(JSON.stringify(guardados[id])) : null;', 'return guardados[id];'],
  ['cara', 'la escala de la cara no cuenta al dibujar', 'if (esc !== 1) ctx.scale(esc, esc);', '']
];

function main() {
  const b = banco.cargar(MODULOS, { dpr: 1 }), PP = b.PP, doc = b.doc;
  t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
  if (!t.ok(PP.rasgos && typeof PP.personaje === 'function' && PP.personajes && PP.esqueletos, 'PP.rasgos, PP.personaje, PP.personajes y PP.esqueletos existen')) return;
  const cerca = (x, y, m) => Math.abs(x - y) <= (m === undefined ? 0.01 : m);
  const cont = doc.getElementById('banco');
  banco.rect(cont, 0, 0, 800, 450);
  const E = PP.escena(cont, { ancho: 800, alto: 450, nombre: 'Banco' });
  const correr = ms => PP.reloj.avanzar(ms);

  /* ===== 1. Rasgos ===== */
  const ids = Object.keys(PP.rasgos.lista);
  t.ok(ids.length >= 35, 'hay catálogo', ids.length);
  ids.forEach(id => {
    const d = PP.rasgos.lista[id], a = PP.rasgos.hacer({ id }), g = PP.rasgos.hacer({ id, ancho: d.ancho * 1.5, alto: d.alto * 1.5, color: '#123456', color2: '#abcdef' });
    t.ok(a && a.lienzo && g && g.lienzo && PP.medida(g).w > PP.medida(a).w * 1.2, id + ' se dibuja y crece');
  });
  Object.keys(PP.esqueletos.cuerpo).forEach(s => t.ok(PP.rasgos.deGrupo(s).includes(PP.esqueletos.cuerpo[s]), 'el rasgo por defecto de ' + s + ' existe en su grupo'));
  t.ok(['pelo', 'gorro', 'cara', 'adorno', 'objeto'].every(g => PP.rasgos.deGrupo(g).length >= 2), 'cada grupo de extras tiene de dónde elegir');
  const h = o => PP.rasgos.hacer(Object.assign({ id: 'torsoRayas' }, o));
  t.ok(h({ color: '#111111' }) !== h({ color: '#222222' }) && h({ color: '#111111' }) === h({ color: '#111111' }), 'cada color es otra pieza, y la misma se reutiliza');
  t.ok(h({ color: 'javascript:x' }).receta.color === PP.rasgos.lista.torsoRayas.color, 'un color malo cae en el de por defecto');
  t.ok(h({ sinClave: true }) !== h({ sinClave: true }), 'sinClave no guarda la pieza');
  t.ok(PP.rasgos.hacer({ id: 'nada' }) === null && PP.rasgos.hacer() === null && PP.rasgos.hacer({ id: 'constructor' }) === null, 'un rasgo que no existe es null');

  /* ===== 2. Validar ===== */
  const base = () => ({ version: 1, id: 'prueba', esqueleto: 'persona' });
  const v = x => PP.personaje.validar(Object.assign(base(), x));
  t.ok(v({}).ok, 'lo mínimo sirve', v({}).errores);
  const MALOS = [
    ['version', { version: 2 }], ['id', { id: 'Con Espacio' }], ['id', { id: '<b>' }], ['id', { id: 7 }], ['esqueleto', { esqueleto: 'pulpo' }], ['esqueleto', { esqueleto: 'constructor' }],
    ['.html', { html: '<b>' }], ['proporciones.alas', { proporciones: { alas: 1 } }], ['proporciones.cabeza', { proporciones: { cabeza: 'grande' } }], ['proporciones', { proporciones: 3 }],
    ['cuerpo.cola', { cuerpo: { cola: {} } }], ['cuerpo.torso.rasgo', { cuerpo: { torso: { rasgo: 'zapato' } } }], ['cuerpo.torso.color', { cuerpo: { torso: { color: 'red' } } }],
    ['cuerpo.torso.color', { cuerpo: { torso: { color: '#12345"><script>' } } }], ['cuerpo.torso.ancho', { cuerpo: { torso: { ancho: 3 } } }],
    ['partes', { partes: {} }], ['partes', { partes: Array(30).fill({ rasgo: 'boton' }) }], ['partes[0].rasgo', { partes: [{ rasgo: 'torsoRayas' }] }], ['partes[0].hueso', { partes: [{ rasgo: 'flor', hueso: 'ala' }] }],
    ['partes[0].espejo', { partes: [{ rasgo: 'flor', espejo: 'si' }] }], ['partes[0].onclick', { partes: [{ rasgo: 'flor', onclick: 'x' }] }],
    ['cara.estilo', { cara: { estilo: 'alien' } }], ['cara.ojo.rayos', { cara: { ojo: { rayos: 1 } } }], ['cara.expresion', { cara: { expresion: 'furia' } }], ['cara', { cara: 'x' }], ['caracter.maldad', { caracter: { maldad: 1 } }]
  ];
  MALOS.forEach(([donde, x]) => { const r = v(x); t.ok(!r.ok && r.datos === null && r.errores.some(e => e.donde === donde && e.codigo), 'se rechaza ' + JSON.stringify(x).slice(0, 70) + ' en ' + donde, r.errores); });
  t.ok([null, 3, [], 'x'].every(x => !PP.personaje.validar(x).ok), 'lo que no es un objeto se rechaza');
  const rec = v({ proporciones: { cabeza: 99, piernaLargo: -4 }, caracter: { exagera: 50 }, partes: [{ rasgo: 'flor', dx: 9999 }] });
  t.ok(rec.ok && rec.datos.proporciones.cabeza === 1.5 && rec.datos.proporciones.piernaLargo === 0.5 && rec.datos.caracter.exagera === 1.6 && rec.datos.partes[0].dx === 200, 'los números fuera de rango se recortan', rec.datos);
  t.ok(!PP.personaje.validar({ version: 1, id: 'obj', esqueleto: 'objeto', proporciones: {} }).ok && !PP.personaje.validar({ version: 1, id: 'obj', esqueleto: 'objeto', cuerpo: { torso: {} } }).ok, 'un objeto no lleva proporciones ni torso');
  const antes = b.errores.length;
  t.ok(PP.personaje({ version: 9 }) === null && b.errores.length === antes + 1, 'PP.personaje con datos malos es null y avisa por consola');
  b.errores.length = 0;

  /* ===== 3. Los personajes guardados ===== */
  const archivos = fs.readdirSync(DIR).filter(f => f.endsWith('.json'));
  t.ok(archivos.length >= 3, 'hay personajes guardados', archivos);
  archivos.forEach(f => {
    const texto = fs.readFileSync(path.join(DIR, f), 'utf8'), j = JSON.parse(texto), r = PP.personaje.validar(j);
    t.ok(r.ok && j.id + '.json' === f && texto.length < 20480, f + ' es válido, pesa poco y su id es su nombre', r.errores);
    const r2 = r.ok ? PP.personaje.validar(JSON.parse(JSON.stringify(r.datos))) : r;
    t.ok(r2.ok && JSON.stringify(r2.datos) === JSON.stringify(r.datos), f + ': exportar, importar y exportar da lo mismo');
    const T = PP.personaje(j), n = T && T.nodo(E, { x: 300, y: 250, escala: 0.5 });
    let bien = !!n;
    if (n) {
      Object.keys(PP.cara.expresiones).forEach(x => { T.cara.expresion(x, { ms: 0 }); E.pedir(); correr(17); });
      Object.keys(T.poses).forEach(x => { T.pose(x, { ms: 50 }); correr(120); });
      Object.keys(T.ciclos).forEach(x => { T.ciclo(x); correr(300); });
      T.destruir();
    }
    t.ok(bien && b.errores.length === 0, f + ': todas sus expresiones, poses y ciclos corren sin error', b.errores);
  });

  /* ===== 4. Esqueleto persona: con todo en 1 tiene el torso y los pies del muñeco con cara ===== */
  const A = PP.titeres.muneco({ cara: {} }), B = PP.personaje(base());
  A.nodo(E, { x: 0, y: 0 }); B.nodo(E, { x: 0, y: 0 });
  ['torso', 'piernaIzq', 'piernaDer', 'pieIzq', 'pieDer'].forEach(k => {
    const a = A.donde(k), c = B.donde(k);
    t.ok(cerca(a.x, c.x, 0.5) && cerca(a.y, c.y, 0.5), 'todo en 1: ' + k + ' cae donde el del muñeco', [a.x, a.y, c.x, c.y]);
  });
  ['brazoIzq', 'brazoDer', 'manoIzq', 'manoDer'].forEach(k => { const a = A.donde(k), c = B.donde(k), q = Math.abs(a.x) - Math.abs(c.x); t.ok(q > 12 && q < 26 && cerca(a.y, c.y, 0.5), 'todo en 1: ' + k + ' está más cerca del torso que en el muñeco', q); });
  const ca = A.donde('cara'), cb = B.donde('cara');
  t.ok(cerca(ca.x, cb.x, 2.5) && cb.y - ca.y > 10 && cb.y - ca.y < 18, 'todo en 1: la cabeza baja hasta el torso', [ca, cb]);
  A.destruir(); B.destruir();

  /* ===== 5. Proporciones extremas: nada se despega ===== */
  const R = PP.esqueletos.proporciones, K = Object.keys(R);
  const casos = [['mínimas', K.reduce((o, k) => (o[k] = R[k][0], o), {})], ['máximas', K.reduce((o, k) => (o[k] = R[k][1], o), {})]];
  K.forEach(k => casos.push([k + ' mín', { [k]: R[k][0] }], [k + ' máx', { [k]: R[k][1] }]));
  casos.push(['ancho y flaco', { torsoAncho: 1.6, torsoAlto: 0.6, brazoAncho: 0.6, piernaAncho: 0.6 }], ['angosto y grueso', { torsoAncho: 0.6, brazoAncho: 1.4, piernaAncho: 1.4, pie: 0.7 }], ['cabezón bajito', { cabeza: 1.5, cabezaAncho: 1.3, torsoAlto: 0.6, piernaLargo: 0.5, brazoLargo: 0.7 }]);
  /* Cuántos puntos de una pieza (recortada por el borde) caen dentro de otra. Elipse: cabeza, oreja, mano y pie;
     rectángulo redondeado: torso, brazo y pierna. Es más estricto que la forma real. */
  const dentro = (k, w, h, x, y) => {
    const q = Math.min(2, w * 0.04, h * 0.04); w = w / 2 - q; h = h / 2 - q;
    if (/^(cabeza|oreja|mano|pie(Izq|Der))/.test(k)) return (x / w) * (x / w) + (y / h) * (y / h) <= 1;
    const r = Math.min(18, w * 0.6, h * 0.6), dx = Math.max(0, Math.abs(x) - (w - r)), dy = Math.max(0, Math.abs(y) - (h - r));
    return Math.abs(x) <= w && Math.abs(y) <= h && dx * dx + dy * dy <= r * r;
  };
  const pegan = (T, TAM, a, b) => {
    const A1 = T.donde(a), B1 = T.donde(b), H1 = T.hueso(a), H2 = T.hueso(b), ta = TAM(a), tb = TAM(b), det = B1.a * B1.d - B1.b * B1.c;
    let n = 0;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
      const x = ((i + 0.5) / 40 - 0.5) * ta[0], y = ((j + 0.5) / 40 - 0.5) * ta[1];
      if (!dentro(a, ta[0], ta[1], x, y)) continue;
      const lx = x - H1._px, ly = y - H1._py, sx = A1.x + A1.a * lx + A1.c * ly - B1.x, sy = A1.y + A1.b * lx + A1.d * ly - B1.y;
      if (dentro(b, tb[0], tb[1], (B1.d * sx - B1.c * sy) / det + H2._px, (B1.a * sy - B1.b * sx) / det + H2._py)) n++;
    }
    return n * ta[0] * ta[1] / 1600 / Math.min(ta[0] * ta[1], tb[0] * tb[1]);
  };
  const UNIONES = [['cabeza', 'torso']].concat(...['Izq', 'Der'].map(l => [['oreja' + l, 'cabeza'], ['brazo' + l, 'torso'], ['mano' + l, 'brazo' + l], ['pierna' + l, 'torso'], ['pie' + l, 'pierna' + l]]));
  casos.forEach(([nombre, p]) => {
    const T = PP.personaje(Object.assign(base(), { proporciones: p })); T.nodo(E, { x: 0, y: 0 });
    const m = PP.esqueletos.persona(p).medidas, d = k => T.donde(k), caja = T.reposo, abajo = caja.cy + caja.h / 2;
    t.ok(cerca(abajo, 198, 1), nombre + ': los pies no se mueven del suelo', abajo);
    t.ok(d('cabeza').y > m.torsoArriba + 3 && d('cabeza').y < m.torsoArriba + 9, nombre + ': la cabeza entra un poco en el torso', [d('cabeza').y, m.torsoArriba]);
    const TAM = k => { const s = { cabeza: [m.hw, m.hh], oreja: [40 * m.hk, 58 * m.hk], torso: [m.tw, m.th], brazo: [m.aw, m.al], mano: [m.hr * 2, m.hr * 2], pierna: [m.lw, m.lp], pie: [m.fw, m.fh] }; return s[k.replace(/Izq$|Der$/, '')]; };
    const une = que => { const f = UNIONES.map(u => [u.join('-'), +pegan(T, TAM, u[0], u[1]).toFixed(4)]).filter(u => u[1] < 0.006); t.ok(!f.length, nombre + ', ' + que + ': ninguna pieza se despega', f); };
    Object.keys(T.poses).forEach(x => { if (typeof T.poses[x] === 'function') return; T.pose(x, { ms: 0 }); correr(40); une(x); });
    T.pose('quieto', { ms: 0 }); correr(40); T.ciclo('camina'); for (let i = 0; i < 4; i++) { correr(190); une('camina ' + i); } T.parar(); T.pose('quieto', { ms: 0 }); correr(40);
    t.ok(T.hueso('brazoIzq').z < T.hueso('torso').z && T.hueso('manoIzq').z > T.hueso('torso').z && T.hueso('orejaIzq').z < T.hueso('cabeza').z, nombre + ': brazos detrás del torso, manos delante, orejas detrás de la cabeza');
    t.ok(cerca(d('manoIzq').y - d('brazoIzq').y, m.al - 12, 0.5), nombre + ': la mano sigue al final del brazo', [d('manoIzq').y - d('brazoIzq').y, m.al]);
    t.ok(m.piernaX >= m.lw / 2 - 0.01, nombre + ': las piernas no se montan', m.piernaX);
    /* piensa: la mano queda por debajo de la boca y por encima de la cintura. */
    T.pose('piensa', { ms: 0 }); correr(40);
    const punta = d('manoIzq').x + d('manoIzq').c * (m.hr - 4); t.ok(punta < m.hw * 0.25 + 6, nombre + ': piensa no pasa la mano de la barbilla', [punta, m.hw]);
    const boca = d('cara').y + (64 + 6) * m.hk, man = d('manoIzq'), centro = man.y + man.d * (m.hr - 4);
    t.ok(centro + 2 > boca - m.hr * 0.35 && centro < m.torsoY + m.th / 2, nombre + ': piensa no tapa la boca ni se cae', [centro, boca]);
    T.destruir();
  });

  const ancho = PP.esqueletos.persona({ torsoAncho: 1.6 }).medidas;
  t.ok(ancho.piernaX > 32 && ancho.piernaX + ancho.lw / 2 <= ancho.tw / 2, 'bajo un torso ancho las piernas se abren sin salirse', ancho.piernaX);
  [[{}, 'normal'], [{ torsoAlto: 1.6, torsoAncho: 1.6 }, 'torso grande'], [{ torsoAlto: 0.6, torsoAncho: 0.6 }, 'torso chico']].forEach(([p, n]) => {
    const T = PP.personaje(Object.assign(base(), { proporciones: p, partes: [{ rasgo: 'bufanda', dy: -44 }] })), m = PP.esqueletos.persona(p).medidas; T.nodo(E, { x: 0, y: 0 });
    const y = T.donde('p0').y - m.torsoArriba, w = T.hueso('p0')._pz.receta.ancho || PP.medida(T.hueso('p0')._pz).w;
    t.ok(y > 6 && y < 18, n + ': la bufanda va en el cuello', y); t.ok(w > m.tw * 0.75 && w < m.tw * 1.35, n + ': la bufanda crece con el torso', [w, m.tw]);
    T.destruir();
  });
  const CE = PP.personaje(base()); CE.nodo(E, { x: 0, y: 0 }); CE.pose('celebra', { ms: 0 }); correr(40);
  t.ok(CE.hueso('manoIzq').z > CE.hueso('cara').z && CE.hueso('manoDer').z > CE.hueso('cara').z, 'al celebrar las manos no se esconden detrás de la cabeza', [CE.hueso('manoIzq').z, CE.hueso('cara').z]);
  CE.destruir();

  /* ===== 6. Extras, espejo, cara y carácter ===== */
  const X = PP.personaje(Object.assign(base(), { partes: [{ rasgo: 'peloRizos' }, { rasgo: 'boton', hueso: 'manoIzq', dx: 5, espejo: true }, { rasgo: 'lentesRedondos' }], proporciones: { cabeza: 1.4 }, caracter: { exagera: 0.5 }, cara: { escala: 1.1 } }));
  t.ok(X.hueso('p0') && X.hueso('p1') && X.hueso('p1b') && X.hueso('p2'), 'los extras son huesos');
  X.nodo(E, { x: 0, y: 0 });
  t.ok(cerca(X.donde('p1').x, -X.donde('p1b').x, 0.5) && X.donde('p1').x < 0, 'el espejo va en la otra mano', [X.donde('p1'), X.donde('p1b')]);
  t.ok(cerca(X.donde('p2').x, X.donde('cara').x) && cerca(X.donde('p2').y, X.donde('cara').y), 'los lentes van sobre los ojos');
  const W1 = PP.personaje(base()).cara.caja.w;
  t.ok(cerca(X.cara.caja.w / W1, 1.4 * 1.1, 0.01), 'la cara crece con la cabeza y con su escala', X.cara.caja.w / W1);
  X.cara.expresion('sorprendido', { ms: 0 });
  t.ok(cerca(X.cara._s.cyi, -6.5), 'el carácter llega a la cara', X.cara._s.cyi);
  banco.borrar(E.lienzo); E.pedir(); correr(17);
  const ceja = banco.dibujos(E.lienzo).filter(q => Math.abs(q.m[0]) > 0).map(q => Math.hypot(q.m[0], q.m[1]));
  t.ok(ceja.some(k => cerca(k, 1.54, 0.02)), 'la cara se dibuja a su escala', ceja.slice(0, 6));
  X.destruir();
  const sinO = PP.personaje(Object.assign(base(), { cuerpo: { oreja: null }, cara: false }));
  t.ok(sinO && !sinO.hueso('orejaIzq') && !sinO.hueso('cara') && !sinO.cara, 'sin orejas y sin cara también sirve');
  const O = PP.personaje({ version: 1, id: 'cosa', esqueleto: 'objeto', cuerpo: { objeto: { rasgo: 'roca', ancho: 120 } }, partes: [{ rasgo: 'gorra' }, { rasgo: 'lentesCuadrados' }] });
  t.ok(O && O.hueso('cara') && O.hueso('p0') && O.hueso('p1') && O.poses.rueda, 'un objeto lleva cara, gorra y lentes');
  t.ok(cerca(PP.personaje({ version: 1, id: 'cosa', esqueleto: 'objeto', cuerpo: { objeto: { rasgo: 'caja', ancho: 120, alto: 100 } }, cara: false }).reposo.w, 120, 1), 'el objeto respeta su ancho');

  /* ===== 6b. Piel y peinados ===== */
  t.ok(PP.rasgos.tonos.length === 12 && PP.rasgos.tonos.every(x => fs.readFileSync(path.join(banco.ROOT, 'assets', 'ui.js'), 'utf8').includes("'" + x + "'")), 'los 12 tonos son los del juego (assets/ui.js)');
  const pei = Object.keys(PP.rasgos.peinados);
  t.ok(pei.length >= 18 && pei.every(x => PP.rasgos.peinados[x].every(r => PP.rasgos.lista[r] && PP.rasgos.lista[r].grupo === 'pelo')), 'cada peinado usa pelos que existen', pei.length);
  pei.forEach(x => { const T = PP.personaje(Object.assign(base(), { peinado: x })); t.ok(T && Object.keys(T.huesos).filter(k => /^pelo\d/.test(k)).length === PP.rasgos.peinados[x].length, 'peinado ' + x); });
  t.ok(!v({ peinado: 'medusa' }).ok && !v({ peinado: 'constructor' }).ok && !v({ piel: 'negra' }).ok && v({ piel: 'x' }).errores[0].donde === 'piel', 'peinado y piel malos se rechazan', v({ piel: 'x' }).errores);
  t.ok(!PP.personaje.validar({ version: 1, id: 'obj', esqueleto: 'objeto', piel: '#82502e' }).ok, 'un objeto no lleva piel');
  const colorDe = (T, k) => T.hueso(k)._pz.receta.color;
  const Pi = PP.personaje(Object.assign(base(), { piel: '#82502e', colorPelo: '#112233', peinado: 'trenzas', cuerpo: { mano: { color: '#ff0000' } }, partes: [{ rasgo: 'peloCresta' }, { rasgo: 'flor' }] }));
  t.ok(['cabeza', 'brazoIzq', 'piernaDer', 'pieIzq'].every(k => colorDe(Pi, k) === '#82502e') && colorDe(Pi, 'orejaIzq') === PP.oscurecer('#82502e', 0.93), 'la piel pinta cabeza, brazos, piernas, pies y orejas');
  t.ok(colorDe(Pi, 'manoIzq') === '#ff0000', 'un color puesto a mano manda sobre la piel');
  t.ok(colorDe(Pi, 'pelo0') === '#112233' && colorDe(Pi, 'p0') === '#112233' && colorDe(Pi, 'p1') === PP.rasgos.lista.flor.color, 'el color del pelo pinta el peinado y los pelos, no los adornos');
  t.ok(Pi.datos.partes[0].color === undefined && JSON.stringify(PP.personaje.validar(Pi.datos).datos) === JSON.stringify(Pi.datos), 't.datos guarda lo que se escribió, sin colores calculados');
  const cr = PP.personaje.rasgosDePiel('#5c3821', '#b5582a');
  t.ok(cr.halo === null && PP.personaje.contraste(cr.ceja, '#5c3821') >= 2.2, 'una ceja cobriza sobre piel oscura se aclara y no lleva borde', cr);
  const ve = (T) => { const n2 = T.nodo(E, { x: 400, y: 200, escala: 0.5 }); T.cara.expresion('neutra', { ms: 0 }); banco.borrar(E.lienzo); E.pedir(); correr(17); const q = banco.dibujos(E.lienzo).length; T.destruir(); return q; };
  t.ok(ve(PP.personaje(Object.assign(base(), { piel: '#4a2d1b', colorPelo: '#1e1a24' }))) >= ve(PP.personaje(Object.assign(base(), { piel: '#f6dcc8', colorPelo: '#1e1a24' }))) + 2, 'en la piel más oscura las cejas llevan su borde');
  PP.rasgos.tonos.forEach(x => ['#2e211b', '#6a4630', '#e0b050', '#8a8f98'].forEach(pl => {
    const r = PP.personaje.rasgosDePiel(x, pl), k = PP.personaje.contraste;
    t.ok(k(r.boca, x) >= 2.2, 'piel ' + x + ': la boca separa 2,2:1 o más', k(r.boca, x));
    t.ok((r.halo ? k(r.halo, r.ceja) : k(r.ceja, x)) >= 2.2 && (r.haloOjo ? k(r.haloOjo, '#2b2230') : k('#2b2230', x)) >= 2.2, 'piel ' + x + ', pelo ' + pl + ': la ceja y el ojo cerrado se leen', r);
    t.ok(r.labios || k('#7e2b2b', x) >= 2.2, 'piel ' + x + ': la boca abierta se lee');
  }));
  const bocaDe = p => { const T = PP.personaje(Object.assign(base(), { piel: p })); T.nodo(E, { x: 0, y: 0 }); E.pedir(); correr(17); const c = T.cara; T.destruir(); return c; };
  t.ok(bocaDe('#4a2d1b')._def.boca.color === PP.personaje.rasgosDePiel('#4a2d1b', '#5a3a26').boca, 'la boca elegida llega a la cara');

  /* ===== 7. Registro ===== */
  PP.personajes.registrar('uno', base());
  const c1 = PP.personajes.datos('uno'); c1.id = 'otro';
  t.ok(PP.personajes.datos('uno').id === 'prueba' && PP.personajes.crear('uno') && PP.personajes.crear('nadie') === null && PP.personajes.lista().includes('uno'), 'registrar, crear, lista y datos (copia)');
  t.ok(b.errores.length === 0, 'ningún error en toda la prueba', b.errores);
  const s = banco.cargar(MODULOS, { sinCanvas: true });
  const q = s.PP.personaje(base());
  t.ok(s.errores.length === 0 && (q === null || q.nodo(null) === null), 'sin Canvas no lanza errores', s.errores);
}

async function control() {
  const dir = path.join(banco.ROOT, '_local', 'papel'), fuentes = {};
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0, sig = 0;
  const una = (mu, i) => new Promise(listo => {
    const [mod, nombre, buscar, poner] = mu;
    const f = fuentes[mod] || (fuentes[mod] = fs.readFileSync(path.join(banco.PAPEL, mod + '.js'), 'utf8').replace(/\r\n/g, '\n'));
    const veces = f.split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto aparece ' + veces + ' veces en ' + mod + '.js'); return listo(); }
    const ruta = path.join(dir, 'personaje_control_' + i + '.js');
    fs.writeFileSync(ruta, f.replace(buscar, () => poner));
    execFile(process.execPath, [__filename], { env: Object.assign({}, process.env, { PERSONAJE_SIN_CONTROL: '1', ['ARCH_' + mod]: ruta }), maxBuffer: 1 << 24, timeout: 120000 }, (err, salida) => {
      const x = String(salida).match(/^ {2}FALLA .*$/gm) || [];
      if (!err) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
      else console.log('  rechazada «' + nombre + '»: ' + (x.length ? x[0].trim().slice(6, 110) : 'se cayó'));
      try { fs.rmSync(ruta, { force: true }); } catch (e) { /* queda en _local/papel/ */ }
      listo();
    });
  });
  const hilo = async () => { while (sig < MUTACIONES.length) { const i = sig++; await una(MUTACIONES[i], i); } };
  await Promise.all([hilo(), hilo(), hilo(), hilo()]);
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de los personajes: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}
(async () => {
  main(); t.fin();
  if (!process.env.PERSONAJE_SIN_CONTROL && !process.exitCode) await control();
})().catch(e => { console.error(e); process.exit(1); });
