/* Pruebas de assets/papel/particulas.js (contrato: docs/motor-papel.md, 3.7): reserva fija, confeti, recortes,
   brillo, lluvia, factor de calidad, movimiento reducido, sueño del reloj, parar y destruir.
   USO: node tools/verify_papel.js particulas                 las pruebas y, después, el control negativo
        node tools/papel/prueba_particulas.js --control       solo el control negativo
        PARTICULAS_SIN_CONTROL=1 node tools/papel/prueba_particulas.js   solo las pruebas

   Control negativo: MUTACIONES es una lista de copias de particulas.js rotas a propósito, un cambio cada una.
   Cada copia se prueba con este mismo archivo (SAMSAN_PAPEL_PARTICULAS=<copia>) y TIENE que salir con fallas. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('particulas');
const PARTICULAS = process.env.SAMSAN_PAPEL_PARTICULAS || 'particulas.js';
const RUTA = path.isAbsolute(PARTICULAS) ? PARTICULAS : path.join(banco.PAPEL, PARTICULAS);
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', PARTICULAS];
const CUADRO = 1000 / 60;

/* [nombre, texto de particulas.js (tiene que aparecer una sola vez), texto que lo reemplaza] */
const MUTACIONES = [
  ['el factor de calidad no cuenta', 'n = Math.round(n * f);', 'n = Math.round(n);'],
  ['con el factor en 0 salen igual', 'if (!(f > 0) || !(n > 0)) return 0;', 'if (!(n > 0)) return 0;'],
  ['el movimiento reducido no cuenta', 'function quieto() { return !!PP.ajustes && PP.ajustes.movimiento === false; }', 'function quieto() { return false; }'],
  ['las que iban volando siguen con movimiento reducido', 'muere = !mov && p.tipo !== QUIETO;', 'muere = false;'],
  ['el reloj nunca se duerme', 'return !destruido && (vivas > 0 || lotes.length > 0 || hay);', 'return !destruido;'],
  ['se duerme con partículas vivas', 'return !destruido && (vivas > 0 || lotes.length > 0 || hay);', 'return !destruido && (lotes.length > 0 || hay);'],
  ['sin el último cuadro limpio', 'if (antes > 0 || vivas > 0) { nodo.visible = vivas > 0; E.pedir(); }', 'if (vivas > 0) { nodo.visible = true; E.pedir(); }'],
  ['no pide cuadros a la escena', 'if (antes > 0 || vivas > 0) { nodo.visible = vivas > 0; E.pedir(); }', 'if (antes > 0 || vivas > 0) { nodo.visible = vivas > 0; }'],
  ['sin aleteo', 'p.ex = p.esc * (c < CANTO ? CANTO : c); p.ey = p.esc;\n      } else if (t === LLUVIA)', 'p.ex = p.esc; p.ey = p.esc;\n      } else if (t === LLUVIA)'],
  ['el dorso nunca se ve', "ctx.drawImage(p.rev ? S.dorso : S.cara, S.dx, S.dy, S.w, S.h);", 'ctx.drawImage(S.cara, S.dx, S.dy, S.w, S.h);'],
  ['no se desvanecen', 'p.al = r < p.fin ? r / p.fin : 1;', 'p.al = 1;'],
  ['sin gravedad', 'p.vy += p.g * s;', 'p.vy += 0;'],
  ['sin vaivén', 'p.px = p.x + p.bal * u * Math.sin(p.fb); p.py = p.y;', 'p.px = p.x; p.py = p.y;'],
  ['el confeti dura de más', 'p.vida = 950 + azar() * 450; p.fin = 320;', 'p.vida = 1950 + azar() * 450; p.fin = 320;'],
  ['no recicla las más viejas', 'd = k - (max - vivas);', 'd = 0; if (k > max - vivas) k = max - vivas;'],
  ['recicla sin descontar de su emisión', 'for (j = 0; j < d; j++) soltar(ps[j]);', ''],
  ['el nodo se puede tocar', 'visible: false, toque: false });', "visible: false, toque: true, nombre: 'x', tam: { w: 800, h: 450, cx: 400, cy: 225 } });"],
  ['las sombras salen aunque sombrasVivas esté apagado', 'sombras = PP.ajustes.sombrasVivas !== false;', 'sombras = true;'],
  ['una variante nueva en cada emisión', 'if (S !== undefined) return S;\n    S = hacer(nombre, color);', 'S = hacer(nombre, color);'],
  ['la resolución de los recortes no cambia con PP.dpr()', 'if (tabla.dpr !== d || tabla.n >= VARIANTES_MAX)', 'if (tabla.n >= VARIANTES_MAX)'],
  ['alTerminar se llama antes de devolver', "      despertar();\n      return n;\n    };\n    /* Unos pocos trocitos", "      despertar(); if (!n) avisar();\n      return n;\n    };\n    /* Unos pocos trocitos"],
  ['alTerminar no se llama si no salió ninguna', 'if (L.vivas > 0) { k++; continue; }', 'if (L.vivas > 0 || !emitidas) { k++; continue; }'],
  ['alTerminar se adelanta', 'p.lote = L; if (L) L.vivas++;', 'p.lote = L; if (L && !L.vivas) L.vivas++;'],
  ['parar() no avisa a nadie', 'nodo.visible = false;\n      if (habia) E.pedir();', 'nodo.visible = false; lotes.length = 0;\n      if (habia) E.pedir();'],
  ['parar() no pide el cuadro limpio', 'if (habia) E.pedir();', 'if (habia) PP.reloj.pedir();'],
  ['parar() dos veces redibuja dos veces', 'if (habia) E.pedir();', 'if (true) E.pedir();'],
  ['destruir() deja la suscripción', "if (typeof quitarReloj === 'function') quitarReloj();\n      PP.reloj.quitar(alCuadro);", ''],
  ['destruir() deja el nodo', "if (nodo.escena === E && typeof nodo.quitar === 'function') nodo.quitar();", ''],
  ['la lluvia no se apaga al pararla', 'Ll.activa = false; Ll.mango.activa = false;\n      if (ya)', 'Ll.mango.activa = false;\n      if (ya)'],
  ['la lluvia no repone las que salen', 'if (Ll.espera <= 0 && Ll.vivas < obj && vivas < max) {', 'if (false) {'],
  ['la lluvia vuelve en fila tras ceder sitio', 'Ll.espera = 250 * vista.h / (39 * Ll.fuerza * obj);', 'Ll.espera = 0;'],
  ['la lluvia recicla a las demás al empezar', 'while (Ll.vivas < obj && vivas < max) { if (!gota(Ll, true)) break; }', 'while (Ll.vivas < obj) { hueco(1); if (!gota(Ll, true)) break; }'],
  ['la lluvia recicla a las demás al reponer', 'if (Ll.espera <= 0 && Ll.vivas < obj && vivas < max) {', 'if (Ll.espera <= 0 && Ll.vivas < obj) { hueco(1);'],
  ['la lluvia no llega a toda la vista al empezar', 'while (Ll.vivas < obj && vivas < max) { if (!gota(Ll, true)) break; }', 'while (Ll.vivas < obj && vivas < max) { if (!gota(Ll, false)) break; }'],
  ['la lluvia entra de golpe', 'p.vida = 1e12; p.ent = 500; p.fin = 500; p.alt = 0.8;', 'p.vida = 1e12; p.ent = 0; p.fin = 500; p.alt = 0.8;'],
  ['la lluvia no se apaga con el factor en 0', "if (!Ll.dormida) { Ll.dormida = true; Ll.llena = false; apagar(Ll, 500); }", 'if (!Ll.dormida) { Ll.dormida = true; Ll.llena = false; }'],
  ['una lluvia pasa de media reserva', 'tope = max > 1 ? max >> 1 : max;', 'tope = max;'],
  ['la sombra gira con el papel', 'A * (p.px + SOMBRA_DX * p.alt) + X, D * (p.py + SOMBRA_DY * p.alt) + Y);', 'A * (p.px + SOMBRA_DX * p.ca) + X, D * (p.py + SOMBRA_DY * p.sa) + Y);'],
  ['no respeta el alfa del nodo', 'ctx.globalAlpha = a0 * p.al;', 'ctx.globalAlpha = p.al;'],
  ['la escena destruida deja la suscripción viva', 'if (E.destruida) { pa.destruir(); return false; }', 'if (E.destruida) return false;'],
  ['fuerza no cuenta en el confeti', 'v = (280 + azar() * 400) * f;', 'v = (280 + azar() * 400);'],
  ['los recortes llevan el margen de sombras de PP.pieza', 'x0 = r.minX - 2; y0 = r.minY - 2; x1 = r.maxX + 4.5; y1 = r.maxY + 4.5;', 'x0 = -p.ox; y0 = -p.oy; x1 = p.ancho - p.ox; y1 = p.alto - p.oy;'],
  ['la lluvia no muere al salir de la vista', 'if (p.y > fondo) muere = true;', 'if (false) muere = true;'],
  ['brillo no crece', 'if (u < 0.3) { r = u / 0.3 - 1; k = 1 + 2.2 * r * r * r + 1.2 * r * r; p.al = 1; }', 'if (u < 0.3) { k = 1; p.al = 1; }'],
  ['brillo se mueve con movimiento reducido', 'p = nace(q ? QUIETO : BRILLO, S, x, y, L, null);', 'p = nace(BRILLO, S, x, y, L, null); q = false;'],
  ['la capa no se mueve con la cámara', "E.capa(CAPA, { profundidad: 1, z: Z_CAPA });", "E.capa(CAPA, { profundidad: 0, z: Z_CAPA });"],
  ['no queda encima de todo', "E.capa(CAPA, { profundidad: 1, z: Z_CAPA });", "E.capa(CAPA, { profundidad: 1, z: -5 });"],
  ['memoria nueva en cada cuadro', 'var t = p.tipo, c, r, u, k;', 'var t = p.tipo, c, r, u, k, tmp = [p.x, p.y];'],
  ['un setTimeout', 'function despertar() {', 'function despertar() { setTimeout(function () {}, 0);'],
  ['los colores propios no llegan', 'S = variante(elegir(op.formas, F_CONFETI, esForma), elegir(op.colores, PALETA, esColor));', 'S = variante(elegir(op.formas, F_CONFETI, esForma), elegir(null, PALETA, esColor));'],
  ['un alTerminar que re-emite vacío entra en bucle en el mismo cuadro', 'while (k < n0 && !destruido) {', 'while (k < lotes.length && !destruido) {'],
  ['el tope de media reserva es por lluvia', 'if (obj > cupo) obj = cupo;', ''],
  ['recicla antes de saber si la variante se puede hacer', 'S = variante(elegir(op.formas, F_CONFETI, esForma), elegir(op.colores, PALETA, esColor));\n          if (!S) continue;\n          if (!hueco(1)) break;', 'if (!hueco(1)) break;\n          S = variante(elegir(op.formas, F_CONFETI, esForma), elegir(op.colores, PALETA, esColor));\n          if (!S) continue;'],
  ['un color mal escrito llega a PP.pieza', "function esColor(v) { return typeof v === 'string' && HEX.test(v); }", "function esColor(v) { return typeof v === 'string'; }"]
];

/* ---------- Un mundo de prueba: ventana, escena de 800 × 450 a escala 1 y dpr 2 (2 px de lienzo por unidad) ---------- */
function mundo(cargar) {
  const b = banco.cargar(MODULOS, Object.assign({ dpr: 2 }, cargar || {}));
  const PP = b.PP, doc = b.doc;
  const cont = doc.getElementById('banco');
  banco.rect(cont, 0, 0, 800, 450);
  const E = PP && PP.escena ? PP.escena(cont, { nombre: 'Prueba' }) : null;
  const m = { b, PP, w: b.w, doc, cont, E, canvas: E ? E.lienzo : null, subs: [] };
  /* Crea las partículas y, de paso, envuelve su suscripción al reloj para saber con qué orden entró y qué devuelve. */
  m.crear = o => {
    const orig = PP.reloj.alCuadro;
    PP.reloj.alCuadro = (fn, orden) => {
      if (orden !== PP.reloj.ORDEN.particulas) return orig(fn, orden);
      const info = { orden, ultimo: null, llamadas: 0 };
      m.subs.push(info);
      return orig(function (dt, ahora) { info.llamadas++; return (info.ultimo = fn(dt, ahora)); }, orden);
    };
    let pa;
    try { pa = PP.particulas(E, Object.assign({ semilla: 11 }, o || {})); } finally { PP.reloj.alCuadro = orig; }
    return pa;
  };
  m.partes = () => {
    const todos = banco.dibujos(m.canvas).filter(d => d.img && d.img.ppParticula);
    return { todos, caras: todos.filter(d => d.img.ppParticula !== 'sombra'), sombras: todos.filter(d => d.img.ppParticula === 'sombra'), dorsos: todos.filter(d => d.img.ppParticula === 'dorso') };
  };
  /* Corre n cuadros y devuelve lo que se dibujó de partículas en el último. */
  m.cuadro = n => { for (let i = 0; i < (n || 1); i++) { banco.borrar(m.canvas); PP.reloj.avanzar(CUADRO); } return m.partes(); };
  m.ms = ms => m.cuadro(Math.round(ms / CUADRO));
  return m;
}
const pos = d => [d.m[4] / 2, d.m[5] / 2];
const ex = d => Math.hypot(d.m[0], d.m[1]) / 2;
const ey = d => Math.hypot(d.m[2], d.m[3]) / 2;
const det = d => d.m[0] * d.m[3] - d.m[1] * d.m[2];
const giro = d => Math.atan2(d.m[1], d.m[0]);
const media = v => v.reduce((a, x) => a + x, 0) / (v.length || 1);

function main() {
  /* ================= 1. Carga y creación ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E;
    t.ok(m.b.errores.length === 0, 'carga sin errores', m.b.errores);
    t.igual(Object.keys(m.w).filter(k => /SAMSAN/.test(k)), ['SAMSAN_PAPEL'], 'ningún global nuevo');
    t.ok(typeof PP.particulas === 'function', 'PP.particulas existe');
    t.ok(PP.particulas(null) === null && PP.particulas({}) === null, 'sin escena devuelve null');
    const nodos0 = E.estado().nodos, subs0 = PP.reloj.suscritos();
    const pa = m.crear();
    t.ok(!!pa && ['confeti', 'recortes', 'brillo', 'lluvia', 'parar', 'destruir', 'estado'].every(k => typeof pa[k] === 'function'), 'devuelve confeti, recortes, brillo, lluvia, parar, destruir y estado');
    t.igual(m.subs.map(s => s.orden), [PP.reloj.ORDEN.particulas], 'una suscripción al reloj con ORDEN.particulas');
    t.igual(E.estado().nodos, nodos0 + 1, 'un solo nodo en la escena');
    const n = pa.nodo;
    t.ok(n && n.escena === E && typeof n.dibujar === 'function' && !n.pieza, 'el nodo trae dibujar propio y ninguna pieza');
    t.ok(n.toque === false && !n.nombre && !n.tam && !n.arrastra, 'el nodo no es tocable, no tiene nombre ni tam');
    t.igual(n.visible, false, 'vacío, el nodo no se dibuja');
    t.igual([n.capa, E.capa('pp-particulas').profundidad, E.capa('pp-particulas').z > 1000], ['pp-particulas', 1, true], 'capa propia, que se mueve con la cámara y va encima de todo');
    const e = pa.estado();
    t.igual([e.vivas, e.max, e.lluvias, e.pendientes, e.destruido], [0, 120, 0, 0, false], 'estado inicial: 0 vivas de 120');
    PP.reloj.avanzar(400);
    t.ok(PP.particulas.variantes() >= 30, 'las variantes de por defecto se precalientan por tandas', PP.particulas.variantes());
    const c0 = E.estado().cuadros;
    PP.reloj.avanzar(500);
    t.igual(E.estado().cuadros, c0, 'una escena quieta con partículas creadas dibuja 0 cuadros');
    t.igual(m.subs[0].ultimo, false, 'sin partículas, la suscripción no pide cuadros');
    t.igual(E.espejo.children.length, 0, 'no crea botones en el espejo');
    t.igual(PP.reloj.suscritos(), subs0 + 1, 'el precalentado suelta su suscripción al acabar');
    t.ok(Array.isArray(PP.particulas.paleta) && PP.particulas.paleta.length >= 5 && PP.particulas.paleta.every(c => /^#[0-9A-F]{6}$/i.test(c)), 'PP.particulas.paleta: colores de papel');
    t.igual(PP.particulas.formas, ['rect', 'tira', 'triangulo', 'circulo', 'hoja', 'estrella'], 'PP.particulas.formas');
    const p0 = PP.particulas(E, { max: 0, semilla: 3 });
    t.igual([p0.confeti(100, 100), p0.estado().max], [0, 0], 'max 0: no emite nada');
    p0.destruir();
    const pg = PP.particulas(E, { max: 99999, semilla: 3, precalentar: false });
    t.igual(pg.estado().max, 600, 'max se acota a 600');
    pg.destruir();
    t.ok(m.b.errores.length === 0, 'sin errores al crear', m.b.errores);
  }

  /* ================= 2. Confeti: papel que sube, aletea, cae y se va ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E, pa = m.crear();
    PP.reloj.avanzar(400);
    let lienzos = 0, enCuadro = false, lienzosEnCuadro = 0;
    const crearEl = m.doc.createElement.bind(m.doc);
    m.doc.createElement = function (tag) { if (String(tag).toLowerCase() === 'canvas') { lienzos++; if (enCuadro) lienzosEnCuadro++; } return crearEl(tag); };
    const fin = [];
    const c0 = E.estado().cuadros, l0 = lienzos;
    const n = pa.confeti(400, 300, { alTerminar: () => fin.push(Math.round(PP.reloj.ahora())) });
    t.igual([n, pa.estado().vivas], [40, 40], 'confeti: 40 por defecto con el factor en 1');
    t.igual(lienzos - l0, 0, 'emitir con las variantes ya hechas no crea lienzos');
    t.igual(fin.length, 0, 'alTerminar no se llama al emitir');
    t.igual(pa.nodo.visible, true, 'con partículas, el nodo se dibuja');
    const t0 = PP.reloj.ahora();
    enCuadro = true;
    let f = m.cuadro();
    t.igual([f.caras.length, f.sombras.length], [40, 40], 'primer cuadro: 40 caras y 40 sombras');
    t.igual(m.subs[0].ultimo, true, 'con partículas vivas, la suscripción pide el cuadro siguiente');
    const todas = banco.dibujos(m.canvas);
    t.ok(todas.indexOf(f.sombras[39]) < todas.indexOf(f.caras[0]), 'las sombras van debajo de todas las caras');
    t.ok(todas.indexOf(f.caras[0]) > todas.findIndex(d => !d.img.ppParticula), 'y todo va después del fondo');
    t.ok(f.caras.every(d => d.w <= 30 && d.h <= 30 && d.img.width <= 60 && d.img.height <= 60), 'los recortes son chicos (30 unidades o menos, sin el margen de sombras de PP.pieza)', f.caras.map(d => d.w).sort((a, b) => b - a)[0]);
    t.ok(f.caras.every(d => { const p = pos(d); return Math.abs(p[0] - 400) < 12 && Math.abs(p[1] - 300) < 12; }), 'salen del punto pedido');
    t.ok(f.caras.every((d, i) => { const p = pos(d), q = pos(f.sombras[i]); return Math.abs(q[0] - p[0] - 3) < 0.01 && Math.abs(q[1] - p[1] - 5) < 0.01; }), 'la sombra cae abajo a la derecha, sin girar con el papel');
    t.ok(f.sombras.every(d => d.alfa > 0.1 && d.alfa < 0.45) && f.caras.every(d => d.alfa === 1), 'sombra tenue, cara opaca', [f.sombras[0].alfa, f.caras[0].alfa]);
    const llam = banco.llamadas(m.canvas), i0 = llam.findIndex(c => c[0] === 'drawImage' && c[1][0].ppParticula), i1 = llam.length - 1 - llam.slice().reverse().findIndex(c => c[0] === 'drawImage' && c[1][0].ppParticula);
    t.igual([...new Set(llam.slice(i0 - 1, i1 + 1).map(c => c[0]))].sort(), ['drawImage', 'setTransform'], 'por cuadro solo setTransform y drawImage');
    /* La trayectoria, cuadro a cuadro. */
    const ey0 = f.caras.map(ey), giro0 = f.caras.map(giro);
    let minY = 1e9, minX = 1e9, maxX = -1e9, razonMin = 9, razonMax = 0, dorsos = 0, espejadas = 0, ordenFijo = true, alfaMin = 1, giran = 0;
    const mediasY = [], xAntes = f.caras.map(d => pos(d)[0]), sentido = xAntes.map(() => 0), vueltas = xAntes.map(() => 0);
    let muertas = null, cuadrosEscena = 0, limpio = null, tFin = null, despiertos = true;
    for (let k = 1; k < 100; k++) {
      const antes = E.estado().cuadros;
      f = m.cuadro();
      const ms = PP.reloj.ahora() - t0, vivas = pa.estado().vivas;
      if (vivas > 0 && m.subs[0].ultimo !== true) despiertos = false;
      if (vivas === 40 && f.caras.length === 40) {
        mediasY.push([ms, media(f.caras.map(d => pos(d)[1]))]);
        f.caras.forEach((d, i) => {
          const p = pos(d), r = ex(d) / ey(d);
          /* Vaivén: sin él, cada papelito iría siempre hacia el mismo lado (el roce solo lo frena). */
          const s = Math.sign(p[0] - xAntes[i]);
          if (s && sentido[i] && s !== sentido[i]) vueltas[i]++;
          if (s) sentido[i] = s;
          xAntes[i] = p[0];
          minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]);
          razonMin = Math.min(razonMin, r); razonMax = Math.max(razonMax, r);
          if (det(d) <= 0) espejadas++;
          if (Math.abs(ey(d) - ey0[i]) > 1e-6) ordenFijo = false;
          if (k === 20 && Math.abs(giro(d) - giro0[i]) > 0.05) giran++;
        });
        dorsos += f.dorsos.length;
      }
      f.caras.forEach(d => { alfaMin = Math.min(alfaMin, d.alfa); });
      if (vivas === 0 && muertas === null) { muertas = ms; limpio = f.todos.length; cuadrosEscena = E.estado().cuadros - antes; tFin = fin.slice(); }
      else if (vivas === 0 && E.estado().cuadros !== antes) cuadrosEscena = -99;
    }
    enCuadro = false;
    const yEn = ms => mediasY.reduce((a, q) => Math.abs(q[0] - ms) < Math.abs(a[0] - ms) ? q : a)[1];
    t.ok(yEn(300) < 300 - 30, 'a los 0,3 s van hacia arriba', yEn(300));
    t.ok(minX < 350 && maxX > 450, 'y hacia los dos lados', [minX, maxX]);
    t.ok(yEn(900) > Math.min(...mediasY.map(q => q[1])) + 15, 'después caen (gravedad suave)', [Math.min(...mediasY.map(q => q[1])), yEn(900)]);
    t.ok(minY > 300 - 260, 'no salen disparadas fuera de la escena', minY);
    t.ok(razonMin < 0.2 && razonMax > 0.95, 'aletean: el ancho va de casi nada al ancho entero', [razonMin, razonMax]);
    t.ok(razonMin >= 0.085, 'de canto nunca desaparecen del todo', razonMin);
    t.ok(dorsos > 100, 'al dar la vuelta muestran el dorso', dorsos);
    t.igual(espejadas, 0, 'nunca se dibujan espejadas (la luz sigue viniendo del mismo lado)');
    t.ok(ordenFijo, 'cada partícula guarda su sitio en el orden de dibujo');
    t.ok(giran > 30, 'giran', giran);
    t.ok(vueltas.filter(v => v >= 1).length >= 12, 'caen con un vaivén lateral (cambian de lado mientras vuelan)', vueltas.join(''));
    t.ok(despiertos, 'mientras hay partículas vivas, la suscripción sigue pidiendo cuadros');
    t.ok(alfaMin > 0 && alfaMin < 0.3, 'se desvanecen al final', alfaMin);
    t.ok(muertas !== null && muertas > 900 && muertas < 1500, 'la celebración dura menos de 1,5 s', muertas);
    t.igual([limpio, cuadrosEscena], [0, 1], 'al morir la última: un cuadro limpio, y la escena no dibuja más');
    t.igual([fin.length, tFin && tFin.length], [1, 1], 'alTerminar se llama una sola vez, en el cuadro en que murió la última');
    t.igual(m.subs[0].ultimo, false, 'y la suscripción se duerme');
    t.igual(pa.nodo.visible, false, 'el nodo vuelve a no dibujarse');
    t.igual([lienzos - l0, lienzosEnCuadro], [0, 0], 'en todo el vuelo no se creó ningún lienzo');
    t.igual([m.canvas.getContext('2d').shadowBlur, m.canvas.getContext('2d').filter], [0, 'none'], 'ni shadowBlur ni filter en el lienzo de la escena');
    const c1 = E.estado().cuadros;
    PP.reloj.avanzar(400);
    t.igual(E.estado().cuadros, c1, 'escena quieta otra vez: 0 cuadros');
    t.ok(c1 - c0 < 100, 'un cuadro de escena por cuadro de reloj, no más', c1 - c0);

    /* fuerza: más lejos con más fuerza. */
    const ancho = fz => {
      const p2 = PP.particulas(E, { semilla: 5, precalentar: false });
      p2.confeti(400, 300, { fuerza: fz });
      const g = m.ms(300), xs = g.caras.map(d => pos(d)[0]);
      p2.destruir();
      return Math.max(...xs) - Math.min(...xs);
    };
    const a1 = ancho(0.5), a2 = ancho(2);
    t.ok(a2 > a1 * 2.5, 'fuerza 2 abre mucho más que fuerza 0,5', [a1, a2]);
    /* alTerminar que lanza no tumba nada; alTerminar que emite otra vez funciona. */
    let otra = 0;
    pa.confeti(200, 200, { n: 4, alTerminar: () => { throw new Error('alTerminar roto a propósito'); } });
    pa.confeti(200, 200, { n: 4, alTerminar: () => { otra = pa.recortes(300, 300); } });
    m.ms(1500);
    t.ok(otra > 0 && pa.estado().vivas === otra, 'un alTerminar puede emitir otra vez', [otra, pa.estado().vivas]);
    t.igual(m.b.errores.length, 1, 'un alTerminar que lanza se avisa en la consola y nada más se rompe', m.b.errores);
    m.ms(900);
    t.igual([pa.estado().vivas, pa.estado().pendientes, m.subs[0].ultimo], [0, 0, false], 'y todo termina y se duerme');
    /* Coordenadas que no son números. */
    let nan = 0;
    t.igual([pa.confeti(NaN, 10, { alTerminar: () => nan++ }), pa.recortes(10, undefined), pa.brillo('a', 2), nan], [0, 0, 0, 0], 'con coordenadas que no son números no emite');
    m.cuadro();
    t.igual(nan, 1, 'pero alTerminar se llama en el cuadro siguiente');
  }

  /* ================= 3. Factor de calidad y sombras ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E, pa = m.crear();
    PP.reloj.avanzar(300);
    pa.confeti(400, 300, { formas: ['rect'], n: 3 });
    const wAlto = m.cuadro().caras[0].img.width;
    pa.parar();
    PP.calidad.fijar('medio');
    t.igual(pa.confeti(400, 300), 24, 'medio (0,6): 24 de 40');
    pa.parar();
    t.igual([pa.recortes(400, 300), pa.brillo(400, 300)], [5, 3], 'medio: recortes 5 de 8 y brillo 3 de 5');
    pa.parar();
    PP.calidad.fijar('bajo');
    t.igual(pa.confeti(400, 300, { formas: ['rect'] }), 12, 'bajo (0,3): 12 de 40');
    let f = m.cuadro();
    t.igual([f.caras.length, f.sombras.length], [12, 0], 'bajo: sin sombras vivas, solo las caras');
    t.ok(f.caras[0].img.width < wAlto * 0.7, 'al cambiar PP.dpr() los recortes se rehacen a la resolución nueva', [wAlto, f.caras[0].img.width]);
    pa.parar();
    t.igual([pa.recortes(400, 300), pa.brillo(400, 300)], [2, 2], 'bajo: recortes 2 y brillo 2');
    pa.parar(); m.cuadro();
    PP.ajustes.particulas = 0;
    let fin = 0;
    const c0 = E.estado().cuadros;
    t.igual([pa.confeti(400, 300, { alTerminar: () => fin++ }), pa.recortes(1, 1), pa.brillo(1, 1), pa.estado().vivas, fin], [0, 0, 0, 0, 0], 'con el factor en 0 no se emite nada');
    f = m.cuadro();
    t.igual([fin, f.todos.length, E.estado().cuadros - c0], [1, 0, 0], 'alTerminar se llama en el cuadro siguiente, y la escena no dibuja');
    m.cuadro();
    t.igual([fin, m.subs[0].ultimo], [1, false], 'una sola vez; después duerme');
    PP.ajustes.particulas = 1; PP.ajustes.sombrasVivas = true;
    t.igual(pa.confeti(400, 300, { n: 1000 }), 120, 'nunca más que la reserva');
    t.igual(pa.confeti(400, 300, { n: 0.2 }), 1, 'una cantidad que redondea a 0 emite 1');
    t.igual([pa.confeti(400, 300, { n: -5 }), pa.confeti(400, 300, { n: 0 })], [0, 0], 'n 0 o negativo no emite');
    pa.parar();
    PP.ajustes.particulas = undefined;
    t.igual(pa.confeti(400, 300), 40, 'sin el ajuste vale 1');
    pa.parar();
    PP.ajustes.particulas = 'mucho';
    t.igual(pa.confeti(400, 300), 0, 'un ajuste que no es número vale 0');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 4. Recortes y brillo ================= */
  {
    const m = mundo(), PP = m.PP, pa = m.crear();
    PP.reloj.avanzar(300);
    let fin = 0;
    const n = pa.recortes(300, 200, { alTerminar: () => fin++ });
    t.ok(n >= 6 && n <= 10, 'recortes: de 6 a 10 trocitos', n);
    let f = m.cuadro(), lejos = 0, dur = 0;
    t.igual(f.caras.length, n, 'se dibujan todos');
    const tam = Math.max(...f.caras.map(ey));
    for (let k = 1; k < 80 && pa.estado().vivas; k++) { f = m.cuadro(); dur = (k + 1) * CUADRO; f.caras.forEach(d => { lejos = Math.max(lejos, Math.hypot(pos(d)[0] - 300, pos(d)[1] - 200)); }); }
    t.ok(dur > 380 && dur < 760, 'duran menos de 0,8 s', dur);
    t.ok(lejos > 12 && lejos < 110, 'saltan cerca del punto', lejos);
    t.ok(tam < 0.9, 'son más chicos que el confeti', tam);
    t.igual(fin, 1, 'recortes llama a alTerminar');

    let finB = 0;
    const nb = pa.brillo(500, 220, { alTerminar: () => finB++ });
    t.ok(nb >= 4 && nb <= 6, 'brillo: de 4 a 6 destellos', nb);
    const tamanos = [], lugares = new Set(), anchos = new Set();
    let durB = 0, maxVistas = 0, alfaFin = 1;
    for (let k = 0; k < 80 && pa.estado().vivas; k++) {
      f = m.cuadro(); durB = (k + 1) * CUADRO;
      maxVistas = Math.max(maxVistas, f.caras.length);
      if (f.caras.length) { tamanos.push(ey(f.caras[0])); alfaFin = f.caras[0].alfa; }
      f.caras.forEach(d => { lugares.add(Math.round(pos(d)[0] / 4) + ',' + Math.round(pos(d)[1] / 4)); anchos.add(d.w); });
      if (f.caras.some(d => Math.abs(ex(d) - ey(d)) > 1e-6 || d.img.ppParticula === 'dorso')) anchos.add('aleteo');
    }
    t.igual(maxVistas, nb, 'llegan a verse todos a la vez');
    t.igual([...anchos].length, 1, 'todos son la misma estrellita, de frente (sin aleteo)', [...anchos]);
    t.ok(tamanos[0] < 0.5 * Math.max(...tamanos) && tamanos.indexOf(Math.max(...tamanos)) < tamanos.length / 2, 'crecen desde casi nada', tamanos.slice(0, 6));
    t.ok(tamanos[tamanos.length - 1] < Math.max(...tamanos) * 0.75 && alfaFin < 0.25, 'y se van achicándose y desvaneciéndose', [tamanos[tamanos.length - 1], alfaFin]);
    t.ok(durB < 1000, 'duran menos de 1 s', durB);
    t.ok(lugares.size >= nb, 'alrededor del punto, no uno encima de otro', lugares.size);
    t.igual(finB, 1, 'brillo llama a alTerminar');
    /* Colores y formas propios. */
    const colores = [], pieza = PP.pieza;
    PP.pieza = function (o) { colores.push(o.color); return pieza.apply(PP, arguments); };
    const v0 = PP.particulas.variantes();
    t.igual(pa.confeti(100, 100, { colores: ['#112233'], formas: ['circulo'], n: 10 }), 10, 'colores y formas propios');
    t.igual([colores, PP.particulas.variantes() - v0], [['#112233'], 1], 'la variante nueva se hace una vez, con PP.pieza y ese color');
    f = m.cuadro();
    t.igual(new Set(f.caras.map(d => d.w + 'x' + d.h)).size, 1, 'todas con la forma pedida');
    pa.confeti(100, 100, { colores: ['#112233'], formas: ['circulo'], n: 10 });
    pa.confeti(100, 100, { colores: ['#112233', '#112233'], formas: ['circulo'], n: 10 });
    t.igual([colores.length, PP.particulas.variantes() - v0], [1, 1], 'y no se vuelve a hacer en las emisiones siguientes');
    pa.parar();
    t.igual(pa.confeti(100, 100, { colores: ['rojo', 5, null, '#12'], formas: ['nada', 7] }), 40, 'colores o formas mal escritos caen en los de por defecto');
    t.ok(colores.length === 1, 'y no llegan a PP.pieza', colores);
    PP.pieza = pieza;
    pa.parar();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 5. Movimiento reducido ================= */
  {
    const m = mundo({ reducido: true }), PP = m.PP, E = m.E, pa = m.crear();
    t.igual(PP.ajustes.movimiento, false, 'el sistema pide menos movimiento');
    PP.reloj.avanzar(300);
    const orden = [];
    const c0 = E.estado().cuadros;
    t.igual([pa.confeti(400, 300, { alTerminar: () => orden.push('confeti') }), pa.recortes(400, 300, { alTerminar: () => orden.push('recortes') })], [0, 0], 'reducido: confeti y recortes no salen');
    const ll = pa.lluvia();
    const nb = pa.brillo(400, 300, { alTerminar: () => orden.push('brillo') });
    t.igual([nb, pa.estado().vivas, orden.length], [5, 5, 0], 'reducido: brillo deja sus destellos; nadie avisa antes de devolver');
    let f = m.cuadro();
    t.igual(orden, ['confeti', 'recortes'], 'los avisos llegan en el cuadro siguiente y en orden');
    t.igual(f.caras.length, 5, 'los destellos se ven desde el primer cuadro');
    const m0 = f.caras.map(d => d.m.join(','));
    let iguales = true, dur = 0;
    for (let k = 1; k < 60 && pa.estado().vivas; k++) { f = m.cuadro(); dur = (k + 1) * CUADRO; if (f.caras.length && f.caras.map(d => d.m.join(',')).join() !== m0.join()) iguales = false; if (f.caras.some(d => d.alfa !== 1)) iguales = false; }
    t.ok(iguales, 'reducido: los destellos no se mueven, no crecen ni giran');
    t.ok(dur > 450 && dur < 700, 'y duran un instante (0,6 s)', dur);
    t.igual(orden, ['confeti', 'recortes', 'brillo'], 'alTerminar de brillo llega al quitarse');
    t.igual([pa.estado().vivas, pa.estado().lluvias, ll.activa], [0, 1, true], 'la lluvia queda encendida pero sin soltar nada');
    m.cuadro(3);
    t.igual(m.subs[0].ultimo, false, 'y no mantiene despierto el reloj');
    const c1 = E.estado().cuadros;
    PP.reloj.avanzar(300);
    t.igual(E.estado().cuadros, c1, 'reducido y quieto: 0 cuadros');
    t.ok(c1 - c0 < 45, 'solo se dibujó mientras hubo destellos', c1 - c0);
    PP.ajustes.movimiento = true;
    m.cuadro(2);
    t.ok(pa.estado().vivas >= 10, 'si el movimiento vuelve, la lluvia vuelve sola', pa.estado().vivas);
    /* A mitad de vuelo: lo que iba volando se quita en el cuadro siguiente y avisa. */
    let fin = 0;
    pa.confeti(400, 300, { alTerminar: () => fin++ });
    m.cuadro(5);
    PP.ajustes.movimiento = false;
    f = m.cuadro();
    t.igual([pa.estado().vivas, fin, f.todos.length], [0, 1, 0], 'apagar el movimiento a mitad de vuelo quita todo en el cuadro siguiente, con su aviso');
    m.cuadro(2);
    t.igual(m.subs[0].ultimo, false, 'y se duerme');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 6. Lluvia ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E, pa = m.crear();
    PP.reloj.avanzar(300);
    const ll = pa.lluvia();
    t.ok(ll && typeof ll.parar === 'function' && ll.activa === true, 'lluvia devuelve { parar, activa }');
    t.igual(pa.estado().vivas, 0, 'no suelta nada antes del primer cuadro');
    let f = m.cuadro();
    t.igual([pa.estado().vivas, pa.estado().lluvias], [14, 1], 'densidad baja: 14 a la vez por defecto');
    t.ok(f.caras.every(d => d.alfa < 0.1), 'entran desvaneciéndose, no de golpe', f.caras[0] && f.caras[0].alfa);
    const ys = f.caras.map(d => pos(d)[1]), xs = f.caras.map(d => pos(d)[0]);
    t.ok(Math.max(...ys) - Math.min(...ys) > 200 && Math.max(...xs) - Math.min(...xs) > 300, 'al empezar se reparten por toda la vista', [Math.min(...ys), Math.max(...ys)]);
    /* Velocidad de caída, de un cuadro al siguiente (unidades por segundo), mientras nadie entra ni sale. */
    const caidaDe = () => {
      const e1 = pa.estado().emitidas, a = m.cuadro().caras.map(d => pos(d)[1]), b = m.cuadro().caras.map(d => pos(d)[1]);
      return pa.estado().emitidas === e1 && a.length === b.length ? b.map((y, i) => (y - a[i]) * 60) : caidaDe();
    };
    m.ms(1000);
    const caida = caidaDe(), g2 = m.ms(1000);
    t.ok(caida.length === 14 && caida.every(d => d > 27 && d < 51), 'caen despacio (de 28 a 50 unidades por segundo)', caida.map(d => Math.round(d)));
    t.ok(g2.caras.every(d => d.alfa === 1), 'ya opacas');
    t.igual(m.subs[0].ultimo, true, 'encendida, mantiene despierto el reloj');
    /* Vaivén lateral y balanceo. */
    const x0 = g2.caras.map(d => pos(d)[0]), a0 = g2.caras.map(giro);
    const g3 = m.ms(1200), dx = g3.caras.map((d, i) => Math.abs(pos(d)[0] - x0[i])), da = g3.caras.map((d, i) => Math.abs(giro(d) - a0[i]));
    t.ok(Math.max(...dx) > 8 && Math.max(...da) > 0.1, 'se mecen a los lados', [Math.max(...dx), Math.max(...da)]);
    /* Larga: las que salen por abajo se reponen por arriba. */
    const e0 = pa.estado().emitidas;
    let minV = 99, maxV = 0, arriba = 0, abajo = 0;
    for (let k = 0; k < 150; k++) {
      f = m.ms(200);
      const v = pa.estado().vivas;
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
      f.caras.forEach(d => { const y = pos(d)[1]; if (y < 20) arriba++; if (y > 470) abajo++; });
    }
    t.ok(minV >= 11 && maxV === 14 && pa.estado().vivas >= 13, 'en 30 s la densidad se sostiene (si salen varias juntas, vuelven espaciadas)', [minV, maxV, pa.estado().vivas]);
    t.ok(pa.estado().emitidas - e0 >= 20, 'las que salen de la vista se reponen', pa.estado().emitidas - e0);
    t.ok(arriba > 0 && abajo === 0, 'entran por arriba y no se dibujan muy por debajo de la vista', [arriba, abajo]);
    t.igual(pa.estado().recicladas, 0, 'la lluvia sola no recicla');
    /* Se apaga sola con el factor en 0 y vuelve con él. */
    PP.ajustes.particulas = 0;
    f = m.ms(300);
    t.ok(f.caras.length > 0 && f.caras.every(d => d.alfa < 0.6), 'con el factor en 0 se apaga desvaneciéndose', f.caras.map(d => +d.alfa.toFixed(2)).slice(0, 4));
    m.ms(400);
    t.igual([pa.estado().vivas, ll.activa, m.subs[0].ultimo], [0, true, false], 'y, apagada, deja dormir el reloj');
    const c0 = E.estado().cuadros;
    PP.reloj.avanzar(300);
    t.igual(E.estado().cuadros, c0, 'lluvia apagada por el factor: 0 cuadros');
    let pedidos = 0;
    const pedir = PP.reloj.pedir;
    PP.reloj.pedir = function () { pedidos++; return pedir.apply(PP.reloj, arguments); };
    PP.calidad.fijar('medio');
    PP.reloj.pedir = pedir;
    t.ok(pedidos > 0, 'un cambio de calidad despierta el reloj para que la lluvia mire los ajustes', pedidos);
    m.cuadro(2);
    t.igual(pa.estado().vivas, 8, 'y vuelve con la densidad del nivel (14 × 0,6)');
    PP.calidad.fijar('alto');
    /* parar(): se desvanecen medio segundo. */
    m.ms(600);
    ll.parar();
    t.igual([ll.activa, pa.estado().lluvias], [false, 0], 'parar() apaga la lluvia');
    f = m.ms(250);
    t.ok(f.caras.length > 0 && f.caras.every(d => d.alfa < 0.7), 'las que quedan se desvanecen');
    m.ms(350);
    t.igual([pa.estado().vivas, m.subs[0].ultimo], [0, false], 'en medio segundo no queda ninguna y el reloj duerme');
    ll.parar(); ll.parar(true);
    t.ok(m.b.errores.length === 0, 'parar una lluvia dos veces no hace nada', m.b.errores);
    /* parar(true): ya. Opciones: n, formas, colores, fuerza, viento. */
    const nieve = pa.lluvia({ n: 30, formas: ['circulo'], colores: ['#FFFDF4'], fuerza: 2, viento: 40 });
    f = m.cuadro();
    t.igual(pa.estado().vivas, 30, 'lluvia con n propio');
    t.igual(new Set(f.caras.map(d => d.w)).size, 1, 'con la forma pedida');
    const rapida = caidaDe();
    t.ok(media(rapida) > 60 && Math.max(...rapida) < 101, 'fuerza 2 cae el doble de rápido', media(rapida));
    const xa = media(m.cuadro().caras.map(d => pos(d)[0])), xb = media(m.ms(400).caras.map(d => pos(d)[0]));
    t.ok(xb - xa > 4, 'el viento las lleva hacia la derecha', xb - xa);
    nieve.parar(true);
    f = m.cuadro();
    t.igual([pa.estado().vivas, f.todos.length], [0, 0], 'parar(true) las quita en el cuadro siguiente');
    const dos = [pa.lluvia({ n: 6 }), pa.lluvia({ n: 5, formas: ['circulo'] })];
    m.cuadro();
    t.igual([pa.estado().vivas, pa.estado().lluvias], [11, 2], 'dos lluvias a la vez');
    dos[0].parar(true); m.cuadro();
    t.igual([pa.estado().vivas, pa.estado().lluvias], [5, 1], 'cada una se para por separado');
    t.igual(pa.lluvia({ n: 500 }) && (m.cuadro(), pa.estado().vivas), 60, 'las lluvias juntas nunca pasan de media reserva');
    pa.parar();
    t.igual([pa.estado().vivas, pa.estado().lluvias, dos[1].activa], [0, 0, false], 'pa.parar() apaga también las lluvias');
    m.cuadro(2);
    t.igual(m.subs[0].ultimo, false, 'y el reloj duerme');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 7. Reserva fija: se reciclan las más viejas ================= */
  {
    const m = mundo(), PP = m.PP, pa = m.crear({ max: 30 });
    PP.reloj.avanzar(300);
    const fin = [];
    t.igual(pa.confeti(200, 300, { n: 20, alTerminar: () => fin.push('a') }), 20, 'primera tanda: 20');
    m.cuadro(6);
    t.igual(pa.confeti(600, 300, { n: 20, alTerminar: () => fin.push('b') }), 20, 'segunda tanda: 20, aunque solo quedaban 10 sitios');
    t.igual([pa.estado().vivas, pa.estado().recicladas], [30, 10], 'la reserva no crece: se reciclan 10');
    const f = m.cuadro();
    t.igual(f.caras.length, 30, 'se dibujan 30');
    const quedan = f.caras.slice(0, 10).map(d => pos(d)[0]);
    t.ok(quedan.every(x => x < 400) && f.caras.slice(10).every(d => pos(d)[0] > 400), 'quedan 10 de la primera tanda y las 20 nuevas', quedan.map(Math.round));
    t.igual(fin, [], 'reciclar no adelanta ningún aviso');
    m.ms(1500);
    t.igual(fin, ['a', 'b'], 'cada tanda avisa una vez, en orden');
    t.igual(pa.confeti(400, 300, { n: 100 }), 30, 'pedir más que la reserva emite la reserva');
    let fin2 = 0;
    pa.confeti(400, 300, { n: 30, alTerminar: () => fin2++ });
    t.igual([pa.estado().vivas, pa.estado().recicladas], [30, 40], 'una tanda entera recicla a la anterior');
    pa.confeti(400, 300, { n: 30 });
    m.cuadro();
    t.igual(fin2, 1, 'una tanda reciclada entera avisa en el cuadro siguiente');
    pa.parar();
    /* La lluvia cede: usa solo los sitios libres. */
    const ll = pa.lluvia({ n: 12 });
    m.cuadro();
    t.igual(pa.estado().vivas, 12, 'lluvia de 12 en una reserva de 30');
    const r0 = pa.estado().recicladas;
    pa.confeti(400, 300, { n: 30 });
    t.igual([pa.estado().vivas, pa.estado().recicladas - r0], [30, 12], 'un efecto que necesita sitio recicla a la lluvia');
    const e0 = pa.estado().emitidas;
    m.ms(600);
    t.igual([pa.estado().vivas, pa.estado().emitidas - e0, pa.estado().recicladas - r0], [30, 0, 12], 'con la reserva llena la lluvia espera: no recicla a nadie');
    /* Al quedar sitio vuelve de a una, espaciadas, no las 12 en fila. */
    let tope = 0, salto = 0, antesE = pa.estado().emitidas, ultima = -99, separacion = 999;
    for (let k = 0; k < 720; k++) {
      m.cuadro();
      const e = pa.estado();
      if (e.emitidas > antesE) {
        if (e.emitidas - antesE > salto) salto = e.emitidas - antesE;
        if (ultima >= 0 && k - ultima < separacion) separacion = k - ultima;
        ultima = k;
      }
      if (k > 90 && e.vivas > tope) tope = e.vivas;      /* el confeti ya se fue */
      antesE = e.emitidas;
    }
    t.ok(tope === 12 && pa.estado().vivas >= 10, 'y vuelve cuando hay sitio', [tope, pa.estado().vivas]);
    t.ok(salto === 1 && separacion >= 8, 'de a una y espaciadas: no las 12 en fila', [salto, separacion]);
    ll.parar(true); m.cuadro();
    /* Una lluvia que empieza con la reserva llena tampoco recicla: espera su sitio. */
    pa.confeti(400, 300, { n: 30 });
    const r1 = pa.estado().recicladas, e1 = pa.estado().emitidas;
    const ll2 = pa.lluvia({ n: 12 });
    m.cuadro(3);
    t.igual([pa.estado().vivas, pa.estado().recicladas - r1, pa.estado().emitidas - e1], [30, 0, 0], 'una lluvia que empieza con la reserva llena espera su sitio');
    ll2.parar(true); pa.parar();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 8. Parar, destruir y escena destruida ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E, pa = m.crear();
    PP.reloj.avanzar(300);
    let fin = 0;
    pa.confeti(400, 300, { alTerminar: () => fin++ });
    m.cuadro(10);
    const c0 = E.estado().cuadros;
    pa.parar();
    t.igual([pa.estado().vivas, fin], [0, 0], 'parar() quita todo ya, sin avisar antes de devolver');
    let f = m.cuadro();
    t.igual([f.todos.length, E.estado().cuadros - c0, fin], [0, 1, 1], 'un cuadro limpio y el aviso pendiente, en el cuadro siguiente');
    pa.parar(); pa.parar();
    m.cuadro(3);
    t.igual([fin, E.estado().cuadros - c0, m.subs[0].ultimo], [1, 1, false], 'parar dos veces no repite nada; después duerme');
    t.igual(pa.confeti(400, 300), 40, 'después de parar sigue sirviendo');
    m.cuadro(3);
    t.igual([pa.estado().pendientes, m.subs[0].ultimo], [0, true], 'un confeti sin alTerminar también mantiene despierto el reloj mientras vuela');
    /* destruir a medio vuelo */
    let fin2 = 0;
    pa.confeti(100, 100, { alTerminar: () => fin2++ });
    const ll = pa.lluvia();
    m.cuadro(5);
    const nodos = E.estado().nodos, subs = PP.reloj.suscritos(), c1 = E.estado().cuadros;
    pa.destruir();
    t.igual([E.estado().nodos, PP.reloj.suscritos()], [nodos - 1, subs - 1], 'destruir() quita el nodo y la suscripción');
    t.igual([pa.estado().vivas, pa.estado().destruido, ll.activa, pa.nodo.escena], [0, true, false, null], 'y deja todo vacío');
    f = m.cuadro();
    t.igual([f.todos.length, E.estado().cuadros - c1], [0, 1], 'la escena dibuja un cuadro limpio');
    m.ms(1600);
    t.igual(fin2, 0, 'destruir() no llama a ningún alTerminar');
    t.igual([pa.confeti(1, 1, { alTerminar: () => fin2++ }), pa.recortes(1, 1), pa.brillo(1, 1), pa.lluvia().activa, pa.precalentar()], [0, 0, 0, false, null], 'destruido, todo devuelve 0 y no hace nada');
    pa.parar(); pa.destruir(); pa.lluvia().parar();
    m.cuadro(2);
    t.igual([fin2, E.estado().cuadros - c1], [0, 1], 'ni dibuja ni avisa');
    /* destruir dentro de un alTerminar */
    const pb = m.crear();
    let dentro = 0;
    pb.confeti(1, 1, { n: 2, alTerminar: () => { dentro++; pb.destruir(); } });
    pb.confeti(1, 1, { n: 2, alTerminar: () => { dentro += 10; } });
    m.ms(1500);
    t.igual(dentro, 1, 'destruir dentro de un alTerminar corta los avisos que seguían');
    /* la escena se destruye primero */
    const pc = m.crear();
    pc.confeti(400, 300); pc.lluvia();
    m.cuadro(4);
    E.destruir();
    PP.reloj.avanzar(100);
    t.igual([pc.estado().destruido, pc.estado().vivas], [true, 0], 'si la escena se destruye, las partículas se destruyen solas');
    t.ok(PP.particulas(E) === null, 'sobre una escena destruida devuelve null');
    t.igual(PP.reloj.suscritos(), 0, 'no queda nadie suscrito al reloj');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 9. Cámara, capas, alfa del nodo y toque ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E, pa = m.crear();
    PP.reloj.avanzar(300);
    const pz = PP.pieza({ forma: PP.formas.rect(200, 120), recto: true, color: '#3F8FA6', altura: 2 });
    const carta = E.nodo({ pieza: pz, x: 400, y: 300, z: 999, toque: true, nombre: 'Card' });
    m.cuadro();
    const botones = E.espejo.children.length;
    pa.confeti(400, 300, { n: 20 });
    let f = m.cuadro();
    const todas = banco.dibujos(m.canvas);
    t.ok(todas.findIndex(d => d.img === pz.lienzo) < todas.indexOf(f.sombras[0]), 'las partículas van encima de las piezas, también de las de z alto');
    t.ok(E.enPunto(400, 300) === carta, 'no bloquean el toque: debajo del confeti se sigue tocando la pieza');
    t.igual(E.espejo.children.length, botones, 'ni agregan botones al espejo');
    const escala0 = ey(f.caras[0]);
    E.camara.x = 100; E.pedir();
    f = m.cuadro();
    t.ok(f.caras.every(d => Math.abs(pos(d)[0] - 300) < 25), 'se mueven con la cámara, como la capa por defecto', pos(f.caras[0]));
    E.camara.x = 0; E.camara.zoom = 2; E.pedir();
    f = m.cuadro();
    t.cerca(ey(f.caras[0]), escala0 * 2, 'con zoom 2 se ven al doble', 0.01);
    t.ok(f.caras.every(d => Math.abs(pos(d)[0] - 400) < 60 && Math.abs(pos(d)[1] - 375) < 60), 'y en su sitio (el zoom crece desde el centro)', pos(f.caras[0]));
    E.camara.zoom = 1;
    pa.nodo.alfa = 0.5;
    f = m.cuadro();
    t.ok(f.caras.every(d => Math.abs(d.alfa - 0.5) < 1e-9), 'el alfa del nodo multiplica el de las partículas', f.caras[0].alfa);
    pa.nodo.alfa = 1;
    pa.parar();
    /* Capa pedida: se usa tal cual. */
    E.capa('fija', { profundidad: 0, z: 5 });
    const pf = PP.particulas(E, { capa: 'fija', semilla: 2, precalentar: false });
    t.igual([pf.nodo.capa, E.capa('fija').z, E.capa('fija').profundidad], ['fija', 5, 0], 'con o.capa usa esa capa y no la cambia');
    E.camara.x = 100;
    pf.confeti(400, 300, { n: 6 });
    f = m.cuadro();
    t.ok(f.caras.length === 6 && f.caras.every(d => Math.abs(pos(d)[0] - 400) < 12), 'una capa fija no se mueve con la cámara', f.caras.length && pos(f.caras[0]));
    pf.destruir();
    const po = PP.particulas(E, { capa: E.capa('fija'), semilla: 2, precalentar: false });
    t.igual(po.nodo.capa, 'fija', 'o.capa acepta también el objeto de la capa');
    po.destruir();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 10. Sin Canvas y sin piezas ================= */
  {
    const m = mundo({ sinCanvas: true }), PP = m.PP;
    t.ok(m.E === null && PP.particulas(m.E) === null, 'sin Canvas no hay escena y PP.particulas devuelve null');
    t.ok(m.b.errores.length === 0, 'sin Canvas no revienta', m.b.errores);
    const m2 = mundo(), P2 = m2.PP, pa = m2.crear({ precalentar: false });
    const pieza = P2.pieza;
    P2.pieza = () => null;                       /* el Canvas se pierde después de crear la escena */
    let fin = 0;
    t.igual([pa.confeti(400, 300, { colores: ['#ABCDEF'], alTerminar: () => fin++ }), pa.brillo(1, 1, { colores: ['#ABCDEE'] }), pa.estado().vivas], [0, 0, 0], 'si PP.pieza no da pieza, no emite');
    const ll = pa.lluvia({ colores: ['#ABCDED'] });
    m2.cuadro(3);
    t.igual([fin, pa.estado().vivas, ll.activa], [1, 0, true], 'y alTerminar se llama igual');
    P2.pieza = function () { throw new Error('pieza rota a propósito'); };
    t.igual(pa.confeti(400, 300, { colores: ['#ABCDEC'] }), 0, 'si PP.pieza lanza, tampoco revienta');
    P2.pieza = pieza;
    const capas = P2.capas;
    P2.capas = undefined;                        /* un núcleo sin PP.capas: se usa la pieza entera */
    t.igual(pa.confeti(400, 300, { colores: ['#ABCDEB'], n: 5 }), 5, 'sin PP.capas emite con la pieza entera');
    const f = m2.cuadro();
    t.igual([f.caras.length, f.sombras.length], [5, 0], 'y sin sombra aparte (la pieza ya trae las suyas)');
    P2.capas = capas;
    const pr = P2.precalentar;
    P2.precalentar = undefined;
    const p3 = P2.particulas(m2.E, { semilla: 4 });
    t.ok(!!p3 && p3.precalentar() === null && p3.confeti(1, 1) === 40, 'sin PP.precalentar las variantes se hacen al emitir');
    P2.precalentar = pr;
    const reloj = P2.reloj;
    P2.reloj = undefined;
    t.ok(P2.particulas(m2.E) === null, 'sin reloj devuelve null');
    P2.reloj = reloj;
    t.ok(m2.b.errores.length === 0, 'sin errores', m2.b.errores);
  }

  /* ================= 10b. Regresiones de la revisión ================= */
  {
    /* Un alTerminar que vuelve a emitir y sale vacío: una vez por cuadro, nunca en bucle dentro del cuadro. */
    const bucle = (nombre, preparar, emitir) => {
      const m = mundo(), PP = m.PP, pa = m.crear();
      PP.reloj.avanzar(300);
      preparar(PP);
      let veces = 0;
      const celebrar = () => { veces++; if (veces < 40) emitir(pa, celebrar); };      /* tope: sin el arreglo se cuelga */
      celebrar();
      const porCuadro = [];
      for (let k = 0; k < 4; k++) { const v0 = veces; PP.reloj.avanzar(CUADRO); porCuadro.push(veces - v0); }
      t.igual(porCuadro, [1, 1, 1, 1], 'alTerminar que re-emite vacío (' + nombre + '): una vez por cuadro');
      pa.destruir();
      t.ok(m.b.errores.length === 0, 'sin errores (' + nombre + ')', m.b.errores);
    };
    bucle('movimiento reducido', PP => { PP.ajustes.movimiento = false; }, (pa, fn) => pa.confeti(400, 200, { alTerminar: fn }));
    bucle('factor 0 y brillo', PP => { PP.ajustes.particulas = 0; }, (pa, fn) => pa.brillo(400, 200, { alTerminar: fn }));
    bucle('coordenadas NaN', () => {}, (pa, fn) => pa.recortes(NaN, 200, { alTerminar: fn }));

    /* Varias lluvias a la vez: juntas, como mucho media reserva; un confeti después no recicla a nadie. */
    {
      const m = mundo(), PP = m.PP, pa = m.crear();
      PP.reloj.avanzar(300);
      for (let k = 0; k < 4; k++) pa.lluvia({ n: 60 });
      m.ms(300);
      t.igual(pa.estado().vivas, 60, 'cuatro lluvias de 60 ocupan juntas media reserva (60 de 120)');
      const r0 = pa.estado().recicladas;
      t.igual([pa.confeti(400, 300), pa.estado().recicladas - r0], [40, 0], 'y un confeti posterior cabe sin reciclar');
      m.ms(2000);
      t.ok(pa.estado().vivas <= 60, 'la reposición tampoco pasa el tope', pa.estado().vivas);
      pa.destruir();
    }

    /* Sin variante (PP.pieza no da pieza) no se recicla a nadie. */
    {
      const m = mundo(), PP = m.PP, pa = m.crear({ max: 30 });
      PP.reloj.avanzar(300);
      pa.confeti(400, 300, { n: 30 });
      const pieza = PP.pieza;
      PP.pieza = () => null;
      const e0 = pa.estado();
      const n = [pa.confeti(400, 300, { n: 10, colores: ['#0A0B0C'] }), pa.recortes(400, 300, { colores: ['#0A0B0D'] }), pa.brillo(400, 300, { colores: ['#0A0B0E'] })];
      const e1 = pa.estado();
      t.igual([n, e1.vivas, e1.recicladas - e0.recicladas], [[0, 0, 0], 30, 0], 'si la variante no se puede hacer, no recicla a las vivas');
      PP.pieza = pieza;
      pa.destruir();
      t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
    }
  }

  /* ================= 11. El código: ES5, sin relojes propios y sin memoria nueva por cuadro ================= */
  {
    const fuente = fs.readFileSync(RUTA, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    t.ok(!/=>|`|\b(let|const|class|import|export)\s/.test(fuente), 'ES5: sin flechas, let, const, clases, plantillas ni import');
    t.ok(!/requestAnimationFrame|setTimeout|setInterval|localStorage|sessionStorage|XMLHttpRequest|\bfetch\s*\(|document\.cookie/.test(fuente), 'sin relojes propios, sin almacenamiento y sin peticiones');
    t.ok(!/textContent|innerHTML|fillText|strokeText|aria-label|createPattern|getImageData|\.filter\s*=/.test(fuente), 'sin textos, sin patrones y sin filtros');
    const cuerpo = nombre => {
      const i = fuente.indexOf('function ' + nombre + '(');
      if (i < 0) return null;
      let j = fuente.indexOf('{', i), n = 0;
      for (let k = j; k < fuente.length; k++) { if (fuente[k] === '{') n++; else if (fuente[k] === '}' && --n === 0) return fuente.slice(j, k + 1); }
      return null;
    };
    ['paso', 'alCuadro', 'dibujar', 'llover', 'soltar', 'apagar', 'avisar'].forEach(nombre => {
      const c = cuerpo(nombre);
      t.ok(!!c, 'existe la función ' + nombre);
      if (!c) return;
      const mal = c.match(/\bnew\b|=\s*\[|\(\s*\[|=\s*\{|\(\s*\{|function\s*\(|\.(slice|concat|map|filter|splice|forEach|bind|join|split|keys)\s*\(|shadowBlur|createElement|getTransform|\.save\(|\.restore\(/);
      t.ok(!mal, nombre + '() no crea memoria ni usa nada caro', mal && mal[0]);
    });
    const d = cuerpo('dibujar') || '';
    t.igual([...new Set((d.match(/ctx\.(\w+)/g) || []))].sort(), ['ctx.drawImage', 'ctx.globalAlpha', 'ctx.setTransform'], 'dibujar() solo usa globalAlpha, setTransform y drawImage');
    t.igual((fuente.match(/shadowBlur/g) || []).length, 1, 'shadowBlur solo al hacer la sombra de una forma, una vez');
  }

  t.fin();
}

/* ---------- Control negativo: cada copia rota tiene que hacer fallar las pruebas ---------- */
async function control() {
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'particulas.js'), 'utf8').replace(/\r\n/g, '\n');
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0;
  const una = (m, i) => new Promise(listo => {
    const [nombre, buscar, poner] = m, veces = fuente.split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en particulas.js (tiene que ser una)'); return listo(); }
    const ruta = path.join(dir, 'particulas_control_' + i + '.js');
    fs.writeFileSync(ruta, fuente.replace(buscar, () => poner));
    const env = Object.assign({}, process.env, { SAMSAN_PAPEL_PARTICULAS: ruta, PARTICULAS_SIN_CONTROL: '1' });
    execFile(process.execPath, [__filename], { env, maxBuffer: 1 << 24, timeout: 120000 }, (err, salida) => {
      const fallas = String(salida).match(/^ {2}FALLA .*$/gm) || [];
      if (!err) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
      else console.log('  rechazada «' + nombre + '»: ' + (fallas.length ? fallas.length + ' falla(s), p. ej. ' + fallas[0].trim().slice(6, 110) : 'se cayó: ' + String(err.message).split('\n').slice(-2)[0]));
      try { fs.unlinkSync(ruta); } catch (e) { /* queda en _local/papel */ }
      listo();
    });
  });
  let sig = 0;
  const hilo = async () => { while (sig < MUTACIONES.length) { const i = sig++; await una(MUTACIONES[i], i); } };
  await Promise.all([hilo(), hilo(), hilo(), hilo()]);
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de particulas: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}

(async () => {
  const soloControl = process.argv.includes('--control');
  if (!soloControl) main();
  /* El control no corre sobre otra copia ni si las pruebas ya fallaron con el módulo de verdad. */
  if (soloControl || (!process.env.PARTICULAS_SIN_CONTROL && !process.env.SAMSAN_PAPEL_PARTICULAS && !process.exitCode)) await control();
})().catch(e => { console.error(e); process.exit(1); });
