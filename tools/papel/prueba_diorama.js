/* Pruebas de assets/papel/diorama.js (contrato: docs/motor-papel.md, 3.9): capas y losas aplanadas, piezas
   sueltas, bordes con semilla fija, sombra de hoja, memoria y resolución, calidad, cámara (irA, poner, mirar,
   seguirPuntero), ambiente, armado por tandas, destruir y los dos dioramas de ejemplo.
   USO: node tools/verify_papel.js diorama                 las pruebas y, después, el control negativo
        node tools/papel/prueba_diorama.js --control       solo el control negativo
        DIORAMA_SIN_CONTROL=1 node tools/papel/prueba_diorama.js   solo las pruebas

   Control negativo: MUTACIONES es una lista de copias de diorama.js rotas a propósito, un cambio cada una.
   Cada copia se prueba con este mismo archivo (SAMSAN_PAPEL_DIORAMA=<copia>) y TIENE que salir con fallas.
   Lo que jsdom no ve (juntas entre losas en píxeles, FPS, tiempo de armado) lo mide en Chrome real la
   página de banco (tools/papel/demo_diorama.js, window.__demoDiorama.medir()). */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('diorama');
const DIORAMA = process.env.SAMSAN_PAPEL_DIORAMA || 'diorama.js';
const RUTA = path.isAbsolute(DIORAMA) ? DIORAMA : path.join(banco.PAPEL, DIORAMA);
const MODULOS = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', DIORAMA];
const CUADRO = 1000 / 60;

/* [nombre, texto de diorama.js (tiene que aparecer una sola vez), texto que lo reemplaza] */
const MUTACIONES = [
  ['las capas quietas no se aplanan', 'L.aplanar = c.aplanar === undefined ? L.sueltas === 0 : c.aplanar !== false;', 'L.aplanar = false;'],
  ['las losas pasan de 1024 px lógicos', 'function losaAncho() { return Math.max(64, Math.min(losaMax, piso4(LOSA_PX / res))); }', 'function losaAncho() { return 4096; }'],
  ['las losas no se pisan en la junta', 'solI = i > 0 ? SOLAPE_PX / res : 0;', 'solI = 0;'],
  ['la franja de la junta no se limpia', 'if (solD) limpiarSolape(l, l.c.width - SOLAPE_PX);', ''],
  ['la máscara no elimina lo translúcido', 'for (k = 0; k < 12; k++) g.drawImage', 'for (k = 0; k < 2; k++) g.drawImage'],
  ['la máscara borra la losa entera (sin recorte)', 'l.g.beginPath(); l.g.rect(x, 0, SOLAPE_PX, h); l.g.clip();', ''],
  ['el borde no tiene semilla fija', 'L.sem = semilla * 31 + i * 17 + 3;', 'L.sem = Math.floor(Math.random() * 1e6);'],
  ['la hoja sin altura (sin la sombra del núcleo)', 'p = PP.pieza({ forma: forma, recto: true, color: H.color, altura: h,', 'p = PP.pieza({ forma: forma, recto: true, color: H.color, altura: 0,'],
  ['la resolución no mira PP.dpr()', 'var d0 = PP.dpr(), k = d0 *', 'var d0 = 3, k = d0 *'],
  ['no baja la resolución por memoria', 'while (r > PASO_RES && est * factorEst * r * r > tope) r -= PASO_RES;', ''],
  ['no corrige la cuenta con lo que pesó', 'if (!destruido && gen === miGen && bytes > topeMem() && res > RES_MIN && corregida !== firma) { corregida = firma; rehacerYa(); }', ''],
  ['no se rehace al cambiar la resolución', 'return r > res || r <= res * 0.6;', 'return false;'],
  ['al cambiar la calidad se rehace de inmediato', 'esperaRehacer = PP.anim.espera(ESPERA_REHACER);', 'esperaRehacer = PP.anim.espera(0);'],
  ['irA no se queda en los límites', 'dest = entre(num(+x, paseo.x), 0, limMax());', 'dest = num(+x, paseo.x);'],
  ['irA no salta con movimiento reducido', 'salta = !parallaxOk();', 'salta = false;'],
  ['mirar no se limita', 'cur.x = obj.x = entre(num(+dx, 0), -MIRA_X, MIRA_X);', 'cur.x = obj.x = num(+dx, 0);'],
  ['mirar funciona sin parallax', "d.mirar = function (dx, dy) {\n      if (muerta() || !parallaxOk()) return d;", "d.mirar = function (dx, dy) {\n      if (muerta()) return d;"],
  ['seguirPuntero no deja de pedir cuadros', 'return false;                                     /* llegó: no pide más cuadros */', 'return true;'],
  ['seguirPuntero sigue al dedo', "if (!siguiendo || muerta() || ev.pointerType === 'touch' ||", 'if (!siguiendo || muerta() ||'],
  ['seguirPuntero se suscribe dos veces', 'if (siguiendo) return dejarDeSeguir;                /* ya estaba: no se suscribe dos veces */', ''],
  ['el ambiente arranca con movimiento reducido', 'if (amb.anda || muerta() || !movOk()) return;', 'if (amb.anda || muerta()) return;'],
  ['no se entera de que la escena murió', 'if (!destruido && !muriendo && E.destruida) d.destruir();', ''],
  ['PP.diorama.memoria no barre las escenas muertas', 'd.memoria = function () { muerta(); return', 'd.memoria = function () { return'],
  ['la calidad arranca el ambiente a medio armado', 'else if (amb.quiere && listo) arrancar();', 'else if (amb.quiere) arrancar();'],
  ['adopta la cámara sin limitar', 'if (puestaX === puestaX && cam.x !== puestaX) paseo.x = entre(num(cam.x - miraPuesta, 0), 0, limMax());', 'if (puestaX === puestaX && cam.x !== puestaX) paseo.x = cam.x - miraPuesta;'],
  ['alListo avisa tras destruir', "if (typeof fn !== 'function' || muerta()) return d;", "if (typeof fn !== 'function') return d; if (destruido) { fn(d); return d; }"],
  ['la capa escena pisa la del juego', "pedido === 'escena' || pedido === marcoCapa ? id + '-' + pedido : pedido;", 'pedido;'],
  ['las nubes redibujan cada cuadro', 'if (it.pos - n.x >= umbral || n.x - it.pos >= umbral) { n.x = it.pos; cambio = true; }', 'n.x = it.pos; cambio = true;'],
  ['la nave es la punta de flecha', "tocable(o, 'nave', { pieza: p('cohete')", "tocable(o, 'nave', { pieza: p('nave')"],
  ['la antena derecha, como copa', "{ pieza: p('antena'), x: cx + 74, y: cy - 72, angulo: 0.785 },", "{ pieza: p('antena'), x: cx, y: cy - 100 },"],
  ['el cohete tocable detrás del suelo', "tocable(o, 'cohete', { pieza: p('cohete'), u: 0.4, escala: 1.3, hundir: 12 }),", "tocable(o, 'cohete', { pieza: p('cohete'), u: 0.4, escala: 1.45, hundir: 34, detras: true }),"],
  ['el id casaRoja nombra una casa morada', "tocable(o, 'casaMorada',", "tocable(o, 'casaRoja',"],
  ['pausar no detiene el ambiente', 'd.pausar = function () { amb.quiere = false; detener(); return d; };', 'd.pausar = function () { amb.quiere = false; return d; };'],
  ['más de 6 nubes', 'cuantas = entre(Math.round(num(a.cuantas, 3)), 0, NUBES_MAX);', 'cuantas = Math.round(num(a.cuantas, 3));'],
  ['las tandas empiezan por lo lejano', 'orden.sort(function (a, b) { return b.p - a.p; });', 'orden.sort(function (a, b) { return a.p - b.p; });'],
  ['destruir deja las losas', 'for (k = 0; k < L.losas.length; k++) quitarLosa(L.losas[k]);', ''],
  ['destruir deja las sueltas', 'for (i = 0; i < sueltas.length; i++) if (sueltas[i].escena === E) sueltas[i].quitar();', ''],
  ['destruir deja la suscripción a la calidad', "if (typeof quitarCalidad === 'function') quitarCalidad();", ''],
  ['destruir a medio armado sigue armando', 'if (proceso) { proceso.cancelar(); proceso = null; }\n      if (esperaRehacer)', 'if (esperaRehacer)'],
  ['las tocables quedan aplanadas', 'suelta: !!(q.toque || q.arrastra || q.flota || q.suelta === true),', 'suelta: q.suelta === true,'],
  ['la memoria no cuenta las losas', 'bytes += b; nLosas++;', 'nLosas++;'],
  ['memoria nueva en cada cuadro de seguirPuntero', 'k = 1 - Math.exp(-(dt > 0 ? dt : 16) / SUAVE_MS);', 'k = 1 - Math.exp(-(dt > 0 ? dt : 16) / SUAVE_MS); var tmp = [ex, ey];'],
  ['dos dioramas en la misma escena', 'for (var v = 0; v < vivos.length; v++) if (vivos[v].escena === E && !vivos[v].destruido) return vivos[v];', ''],
  ['no rehace las losas cuando carga la letra', 'quitarLetra = PP.alLetra(function () { if (!muerta()) d.rehacer(); });', 'quitarLetra = PP.alLetra(function () {});'],
  ['destruir no deja de escuchar la letra', "if (typeof quitarLetra === 'function') quitarLetra();", ''],
  ['un setTimeout','function programar() {', 'function programar() { setTimeout(function () {}, 0);'],
  ['un texto visible en los ejemplos', "if (o.nombres && o.nombres[id]) q.nombre = o.nombres[id];", "q.nombre = o.nombres && o.nombres[id] ? o.nombres[id] : 'House';"]
];

/* ---------- Un mundo de prueba: escena de 800 × 450 a escala 1 ---------- */
function mundo(cargar) {
  const b = banco.cargar(MODULOS, Object.assign({ dpr: 2 }, cargar || {}));
  const PP = b.PP, doc = b.doc;
  const cont = doc.getElementById('banco');
  banco.rect(cont, 0, 0, 800, 450);
  const E = PP && PP.escena ? PP.escena(cont, { nombre: 'Prueba' }) : null;
  const m = { b, PP, w: b.w, doc, cont, E };
  m.cuadro = n => { for (let i = 0; i < (n || 1); i++) PP.reloj.avanzar(CUADRO); };
  m.ms = ms => m.cuadro(Math.max(1, Math.round(ms / CUADRO)));
  m.losas = d => E.nodos.filter(n => n.datos && n.datos.diorama === d.id && n.datos.losa !== undefined);
  m.listo = d => { for (let i = 0; i < 600 && !d.listo; i++) m.cuadro(); return d.listo; };
  return m;
}
/* Una definición chica, con una capa de cada clase. */
function defChica(extra) {
  return Object.assign({
    ancho: 1400, marco: true, semilla: 3, armado: 'ya',
    capas: [
      { nombre: 'cielo', profundidad: 0.1, hoja: { color: '#BFE2EC', borde: 'recto', y: 0 } },
      { nombre: 'montes', profundidad: 0.3, hoja: { color: '#A5B7D4', borde: 'montes', y: 150, relieve: 70 } },
      { nombre: 'suelo', profundidad: 1, hoja: { color: '#86BC64', borde: 'colinas', y: 320, relieve: 26 },
        piezas: [{ pieza: () => window_.SAMSAN_PAPEL.catalogo.arbol(), x: 300, escala: 1.2 },
          { id: 'casa', nombre: 'Casa', toque: true, pieza: () => window_.SAMSAN_PAPEL.catalogo.casa(), x: 600, escala: 1.4 }] },
      { nombre: 'frente', profundidad: 1.3, hoja: { color: '#5F9C4F', borde: 'rasgado', y: 420, relieve: 9 } }
    ]
  }, extra || {});
}
let window_ = null;   /* la ventana de jsdom en uso, para las piezas perezosas de defChica */

function main() {
  /* ================= 1. Carga y casos sin escena ================= */
  {
    const m = mundo(), PP = m.PP; window_ = m.w;
    t.ok(m.b.errores.length === 0, 'carga sin errores', m.b.errores);
    t.igual(Object.keys(m.w).filter(k => /SAMSAN/.test(k)), ['SAMSAN_PAPEL'], 'ningún global nuevo');
    t.ok(typeof PP.diorama === 'function' && typeof PP.diorama.memoria === 'function', 'PP.diorama y PP.diorama.memoria existen');
    t.ok(PP.diorama(null, defChica()) === null && PP.diorama({}, defChica()) === null, 'sin escena devuelve null');
    const d0 = PP.diorama(m.E, {});
    t.ok(!!d0 && d0.listo && d0.memoria().losas === 0, 'una definición vacía no revienta ni crea losas', d0 && d0.estado());
    d0.destruir();
    const sin = mundo({ sinCanvas: true });
    t.ok(sin.E === null || sin.PP.diorama(sin.E, defChica()) === null, 'sin Canvas no hay diorama');
    t.ok(sin.b.errores.length === 0, 'sin Canvas no revienta', sin.b.errores);
  }

  /* ================= 2. Capas, losas y piezas sueltas ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    const n0 = E.estado().nodos;
    const d = PP.diorama(E, defChica());
    t.ok(d.listo && !d.estado().armando, 'con armado ya, sale listo');
    t.igual(['cielo', 'montes', 'suelo', 'frente'].map(n => d.capa(n) && d.capa(n).profundidad), [0.1, 0.3, 1, 1.3], 'cada capa tiene su profundidad');
    t.ok(['cielo', 'montes', 'suelo', 'frente'].every(n => E.capa(n) && E.capa(n).profundidad === d.capa(n).profundidad), 'y es una capa de la escena (E.capa)');
    t.ok(d.capa('cielo').z < d.capa('montes').z && d.capa('montes').z < d.capa('suelo').z && d.capa('suelo').z < 0 && d.capa('frente').z > 0,
      'las de fondo van por debajo de la capa del juego y el primer plano encima', ['cielo', 'montes', 'suelo', 'frente'].map(n => d.capa(n).z));
    t.cerca(d.anchoCapa('suelo'), 1400, 'la capa de profundidad 1 mide el ancho del mundo');
    t.cerca(d.anchoCapa('cielo'), 800 + 600 * 0.1, 'la de 0,1 mide E.ancho + (ancho − E.ancho) · 0,1');
    const losas = m.losas(d);
    t.ok(losas.length >= 6, 'las capas quietas son losas', losas.length);
    t.ok(losas.every(n => n.pieza && n.pieza.lienzo && n.pieza.ancho > 0 && n.tam && n.tam.w === n.pieza.ancho && n.tam.h === n.pieza.alto && n.toque !== true),
      'cada losa es un nodo con { lienzo, ox, oy, ancho, alto } y tam, que no se toca');
    t.ok(losas.every(n => n.pieza.ancho <= 1024 + 4 && n.pieza.lienzo.width <= 2048 + 4), 'ninguna losa pasa de 1024 px lógicos ni de 2048 px reales',
      losas.map(n => [n.pieza.ancho, n.pieza.lienzo.width]));
    /* Las losas de una capa con hoja la cubren entera y se pisan en las juntas. */
    ['cielo', 'montes', 'suelo', 'frente'].forEach(nombre => {
      const ls = losas.filter(n => n.datos.capa === nombre).sort((a, b) => a.x - b.x);
      const izq = ls.map(n => n.x - n.pieza.ancho / 2), der = ls.map(n => n.x + n.pieza.ancho / 2);
      t.ok(izq[0] <= -14 && der[der.length - 1] >= d.anchoCapa(nombre) + 14, nombre + ': las losas cubren la capa de punta a punta, con la mirada', [izq[0], der[der.length - 1], d.anchoCapa(nombre)]);
      for (let i = 1; i < ls.length; i++) {
        const solape = der[i - 1] - izq[i];
        t.cerca(solape, 4 / d.memoria().res, nombre + ': la losa ' + i + ' y la anterior se pisan 2 px reales cada una', 0.05);
      }
    });
    t.ok(losas.filter(n => n.datos.capa === 'suelo').length >= 2, 'un mundo ancho se parte en varias losas', losas.filter(n => n.datos.capa === 'suelo').length);
    /* En la franja que pisa a la vecina solo queda lo opaco: una máscara de 2 px, hecha sin leer píxeles. */
    const conVecina = losas.filter(n => !/marco/.test(n.datos.capa) && (n.datos.losa > 0 || losas.some(o => o.datos.capa === n.datos.capa && o.datos.losa === n.datos.losa + 1)));
    /* Una franja: rect de 2 px de ancho en un costado, clip y, enseguida, la máscara (un lienzo de 2 px de ancho). */
    const mascaras = [];
    const franjas = conVecina.map(n => {
      const ll = banco.llamadas(n.pieza.lienzo), W = n.pieza.lienzo.width;
      let k = 0;
      for (let i = 0; i + 2 < ll.length; i++) {
        if (ll[i][0] === 'rect' && ll[i][1][2] === 2 && (ll[i][1][0] === 0 || ll[i][1][0] === W - 2) && ll[i + 1][0] === 'clip' && ll[i + 2][0] === 'drawImage') { k++; mascaras.push(ll[i + 2][1][0]); }
      }
      return k;
    });
    const esperadas = conVecina.map(n => (n.datos.losa > 0 ? 1 : 0) + (losas.some(o => o.datos.capa === n.datos.capa && o.datos.losa === n.datos.losa + 1) ? 1 : 0));
    t.ok(conVecina.length >= 4 && franjas.every((k, i) => k === esperadas[i]), 'cada losa recorta con la máscara la franja de 2 px reales de cada lado que tiene vecina', [franjas, esperadas]);
    const masc = mascaras[mascaras.length - 1];
    const vueltas = masc ? banco.dibujos(masc).filter(x => x.img === masc).length : 0;
    t.ok(vueltas >= 12, 'la máscara se compone consigo misma 12 veces', vueltas);
    t.ok(losas.every(n => !banco.llamadas(n.pieza.lienzo).some(l => l[0] === 'getImageData' || l[0] === 'putImageData')), 'sin leer ni escribir píxeles en las losas');
    const casa = d.nodo('casa');
    t.ok(!!casa && casa === d.nodo('Casa') && casa.toque && casa.nombre === 'Casa' && casa.capa === 'suelo', 'una pieza tocable queda de nodo suelto, en su capa, por id y por nombre');
    t.ok(!!casa && Math.abs(casa.x - 600) < 0.01 && casa.y < 340, 'y parada sobre el borde de la hoja en su x', casa && [casa.x, casa.y]);
    t.ok(d.capa('suelo').aplanar === false && d.sueltas().length === 2, 'con una pieza suelta, la capa no aplana sus piezas: las dos son nodos', d.sueltas().length);
    t.ok(d.capa('cielo').aplanar === true && d.capa('montes').aplanar === true, 'las capas sin nada suelto se aplanan');
    t.ok(d.nodo('nada') === null, 'd.nodo de algo que no existe da null');
    const marco = E.nodos.filter(n => n.datos && n.datos.diorama === d.id && /marco/.test(n.datos.capa));
    t.ok(marco.length === 4 && E.capa(marco[0].capa).profundidad === 0 && E.capa(marco[0].capa).z >= 1000, 'el marco: cuatro tiras fijas encima de todo', marco.length);
    t.ok(E.estado().nodos - n0 === losas.length + 2, 'los nodos son las losas más las sueltas', [E.estado().nodos - n0, losas.length]);
    /* Uno solo por escena: otro pedido sobre la misma escena viva devuelve el mismo; destruido, ya se puede otro. */
    const otro = PP.diorama(E, defChica({ semilla: 9 }));
    t.ok(otro === d && E.estado().nodos - n0 === losas.length + 2, 'otro diorama sobre la misma escena viva devuelve el mismo y no crea nada', E.estado().nodos - n0);
    d.destruir();
    /* Aplanar a la fuerza con una pieza suelta: las quietas van a la losa y la suelta sigue de nodo. */
    const d2 = PP.diorama(E, defChica({ capas: [{ nombre: 'x', profundidad: 1, aplanar: true, hoja: { color: '#86BC64', borde: 'colinas', y: 320 },
      piezas: [{ pieza: () => PP.catalogo.arbol(), x: 300 }, { id: 'c2', toque: true, pieza: () => PP.catalogo.casa(), x: 600 }] }], marco: false }));
    t.ok(d2.sueltas().length === 1 && !!d2.nodo('c2'), 'aplanar: true con una tocable: solo la tocable queda suelta', d2.sueltas().length);
    d2.destruir();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 3. Bordes con semilla fija y sombra de hoja ================= */
  {
    const formas = s => {
      const m = mundo(), PP = m.PP; window_ = m.w;
      const pieza = PP.pieza, hojas = [];
      PP.pieza = function (o) { if (o && o.forma && o.recto) hojas.push({ forma: JSON.stringify(o.forma), altura: o.altura, color: o.color }); return pieza.apply(this, arguments); };
      const d = PP.diorama(m.E, defChica({ semilla: s, marco: false }));
      const ys = ['montes', 'suelo', 'frente'].map(n => [0, 137, 410, 777, 1100].map(x => +d.bordeY(n, x).toFixed(3)));
      PP.pieza = pieza;
      return { hojas, ys, m, d };
    };
    const a = formas(3), b = formas(3), c = formas(4);
    t.ok(a.hojas.length >= 6 && a.hojas.length === b.hojas.length && a.hojas.every((h, i) => h.forma === b.hojas[i].forma), 'el mismo mundo sale igual siempre (mismas formas de hoja)', [a.hojas.length, b.hojas.length]);
    t.igual(a.ys, b.ys, 'y los mismos bordes');
    t.ok(JSON.stringify(a.ys) !== JSON.stringify(c.ys), 'otra semilla da otros bordes');
    t.ok(a.hojas.every(h => h.altura >= 1), 'cada hoja se hace con PP.pieza con altura (su sombra y su canto son los del núcleo)', a.hojas.map(h => h.altura));
    /* Los bordes caen entre y (los picos) y y + relieve (los valles). */
    const m = a.m, PP = m.PP; window_ = m.w;
    a.d.destruir();                                  /* uno solo por escena */
    const tipos = ['recto', 'rasgado', 'colinas', 'montes', 'nubes', x => (x % 200) / 200];
    tipos.forEach((tipo, i) => {
      const d = PP.diorama(m.E, { ancho: 1200, armado: 'ya', capas: [{ nombre: 'b' + i, profundidad: 1, hoja: { color: '#888888', borde: tipo, y: 200, relieve: 40 } }] });
      const ys = []; for (let x = 0; x <= 1200; x += 7) ys.push(d.bordeY('b' + i, x));
      const min = Math.min(...ys), max = Math.max(...ys);
      if (tipo === 'recto') t.ok(min === 200 && max === 200, 'borde recto: plano', [min, max]);
      else t.ok(min >= 199.9 && max <= 240.1 && max - min > 15, 'borde ' + (typeof tipo === 'function' ? 'función' : tipo) + ': entre y y y + relieve, con relieve', [min, max]);
      t.ok(d.memoria().losas >= 1, 'y se aplana en losas');
      d.destruir();
    });
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 4. Memoria y resolución ================= */
  {
    const datos = {};
    [1, 2, 3].forEach(dpr => ['aldea', 'estacion'].forEach(clave => {
      const m = mundo({ dpr }), PP = m.PP, E = m.E; window_ = m.w;
      const d = PP.diorama(E, PP.dioramas[clave]({ armado: 'ya' }));
      const losas = E.nodos.filter(n => n.datos && n.datos.diorama === d.id && n.datos.losa !== undefined);
      const suma = losas.reduce((s, n) => s + n.pieza.lienzo.width * n.pieza.lienzo.height * 4, 0);
      const mem = d.memoria();
      const q = clave + ' dpr ' + dpr;
      (datos[clave] = datos[clave] || {})[dpr] = { res: mem.res, MB: +(mem.bytes / 1048576).toFixed(1), losas: mem.losas, rehechos: d.estado().rehechos };
      t.ok(mem.bytes === suma && mem.losas === losas.length, q + ': d.memoria() cuenta los bytes de todas las losas', [mem.bytes, suma, mem.losas, losas.length]);
      t.ok(mem.res <= PP.dpr() + 1e-9 && mem.res >= 0.5, q + ': la resolución no pasa de PP.dpr()', [mem.res, PP.dpr()]);
      t.ok(mem.bytes <= PP.ajustes.memoriaMax * 0.5, q + ': las losas no pasan de la mitad de PP.ajustes.memoriaMax', mem.bytes);
      t.ok(losas.every(n => Math.abs(n.pieza.lienzo.width - n.pieza.ancho * mem.res) < 1.01), q + ': el lienzo de cada losa va a esa resolución');
      t.igual(PP.diorama.memoria().bytes, mem.bytes, q + ': PP.diorama.memoria() suma los dioramas vivos');
      d.destruir();
      t.igual(PP.diorama.memoria(), { dioramas: 0, losas: 0, bytes: 0 }, q + ': al destruirlo no queda nada contado');
    }));
    t.ok(datos.aldea[1].res === 1 && datos.aldea[2].res === 2 && datos.aldea[2].MB > datos.aldea[1].MB * 3, 'a más dpr, más resolución y más memoria', datos.aldea);
    console.log('  (memoria de las losas por dpr, escena a 800 px: ' + JSON.stringify(datos) + ')');
    /* Con un tope chico baja la resolución hasta que cabe. */
    const m = mundo({ dpr: 2 }), PP = m.PP; window_ = m.w;
    PP.ajustes.memoriaMax = 8 * 1048576;
    const d = PP.diorama(m.E, PP.dioramas.aldea({ armado: 'ya' }));
    t.ok(d.memoria().res < 2 && d.memoria().bytes <= 8 * 1048576 * 0.75, 'con poca memoria, la resolución baja', d.memoria());
    d.destruir();
  }

  /* ================= 5. Calidad: las losas se rehacen ================= */
  {
    const m = mundo({ dpr: 2 }), PP = m.PP, E = m.E; window_ = m.w;
    PP.calidad.fijar('alto', 'prueba');
    const alCambiar = PP.calidad.alCambiar; let quitadas = 0;
    PP.calidad.alCambiar = fn => { const q = alCambiar(fn); return () => { quitadas++; return q(); }; };
    const d = PP.diorama(E, defChica());
    PP.calidad.alCambiar = alCambiar;
    const antes = m.losas(d).map(n => n.pieza.lienzo), res0 = d.memoria().res;
    PP.calidad.fijar('bajo', 'prueba');
    m.ms(50);
    t.ok(d.memoria().res === res0 && m.losas(d).length > 0, 'las losas viejas siguen a la vista mientras se espera');
    m.ms(600);
    t.ok(d.estado().rehechos === 1 && d.memoria().res === 1, 'al bajar la calidad se rehacen a la resolución nueva', [d.estado().rehechos, d.memoria().res]);
    t.ok(antes.every(c => c.width === 0), 'y los mapas de bits viejos se sueltan');
    t.ok(E.camara.y === 0, 'sin parallax la mirada vuelve a 0');
    PP.calidad.fijar('alto', 'prueba');
    m.ms(600);
    t.ok(d.estado().rehechos === 2 && d.memoria().res === 2, 'al subir, se rehacen otra vez', [d.estado().rehechos, d.memoria().res]);
    d.destruir();
    PP.calidad.fijar('bajo', 'prueba');
    m.ms(600);
    t.ok(d.estado().rehechos === 2 && quitadas === 1, 'destruido, suelta su suscripción a la calidad', [d.estado().rehechos, quitadas]);
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 6. Cámara ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, defChica({ ambienteActivo: false }));
    t.igual(d.limites(), { min: 0, max: 600 }, 'd.limites(): de 0 a ancho − E.ancho');
    const h = d.irA(400, { ms: 500 });
    m.cuadro(10);
    const medio = E.camara.x;
    t.ok(medio > 0 && medio < 400 && h.activa, 'irA anima la cámara con PP.anim', medio);
    m.ms(600);
    t.ok(d.x() === 400 && E.camara.x === 400, 'y llega', [d.x(), E.camara.x]);
    let fin = 0;
    d.irA(99999, { ms: 200, alTerminar: () => fin++ }); m.ms(400);
    t.ok(E.camara.x === 600 && fin === 1, 'irA se queda en el límite derecho y avisa al terminar', [E.camara.x, fin]);
    d.irA(-500, { ms: 200 }); m.ms(400);
    t.ok(E.camara.x === 0, 'y en el izquierdo', E.camara.x);
    d.poner(250);
    t.ok(E.camara.x === 250, 'd.poner va de una vez');
    d.mirar(500, -500);
    t.ok(E.camara.x === 250 + PP.diorama.MIRA.x && E.camara.y === -PP.diorama.MIRA.y && PP.diorama.MIRA.x <= 20 && PP.diorama.MIRA.y <= 12, 'mirar se limita a unos pocos px', [E.camara.x, E.camara.y]);
    d.mirar(0, 0);
    t.ok(E.camara.x === 250 && E.camara.y === 0, 'mirar(0, 0) la devuelve');
    /* Si alguien mueve la cámara por fuera, el paseo lo adopta. */
    E.camara.x = 300; d.irA(320, { ms: 100 }); m.ms(200);
    t.ok(E.camara.x === 320, 'adopta una cámara movida por fuera', E.camara.x);
    /* seguirPuntero: con ratón, suavizado; con el dedo, nada. */
    d.poner(200);
    const subs0 = PP.reloj.suscritos();
    /* Se envuelve la suscripción de seguirPuntero para ver si sigue pidiendo cuadros. */
    const alCuadro = PP.reloj.alCuadro, pide = { ultimo: null };
    PP.reloj.alCuadro = (fn, orden) => alCuadro(function (dt, ahora) { return (pide.ultimo = fn(dt, ahora)); }, orden);
    const quitar = d.seguirPuntero(), quitar2 = d.seguirPuntero();
    PP.reloj.alCuadro = alCuadro;
    t.ok(PP.reloj.suscritos() === subs0 + 1 && quitar === quitar2, 'seguirPuntero se suscribe una vez aunque se llame dos', [subs0, PP.reloj.suscritos()]);
    banco.puntero(m.w, E.el, 'pointermove', 800, 450, { pointerType: 'touch' });
    m.cuadro(20);
    t.ok(E.camara.x === 200 && E.camara.y === 0, 'con el dedo no se mueve', [E.camara.x, E.camara.y]);
    banco.puntero(m.w, E.el, 'pointermove', 800, 450);
    m.cuadro(2);
    const x1 = E.camara.x;
    t.ok(x1 > 200 && x1 < 200 + PP.diorama.MIRA.x, 'con ratón se mueve poco a poco (suavizado)', x1);
    m.cuadro(60);
    t.ok(Math.abs(E.camara.x - 200 - PP.diorama.MIRA.x) < 1e-9 && Math.abs(E.camara.y - PP.diorama.MIRA.y) < 1e-9, 'y llega a la mirada máxima en la esquina', [E.camara.x, E.camara.y]);
    const c0 = E.estado().cuadros; m.cuadro(30);
    t.ok(E.estado().cuadros === c0 && pide.ultimo === false, 'quieto el puntero, no dibuja ni pide más cuadros al reloj', [E.estado().cuadros - c0, pide.ultimo]);
    /* Sin memoria nueva por cuadro: ni lienzos ni objetos al seguir. */
    const crear = m.doc.createElement; let creados = 0;
    m.doc.createElement = function () { creados++; return crear.apply(this, arguments); };
    banco.puntero(m.w, E.el, 'pointermove', 0, 0); m.cuadro(30);
    d.irA(500, { ms: 300 }); m.ms(400);
    m.doc.createElement = crear;
    t.ok(creados === 0, 'pasear y seguir el puntero no crea elementos ni lienzos', creados);
    banco.puntero(m.w, E.el, 'pointerleave', 0, 0); m.cuadro(80);
    t.ok(Math.abs(E.camara.x - 500) < 1e-9 && E.camara.y === 0, 'al salir el puntero, la mirada vuelve al centro', [E.camara.x, E.camara.y]);
    quitar();
    t.ok(PP.reloj.suscritos() === subs0, 'quitar() suelta la suscripción', PP.reloj.suscritos());
    banco.puntero(m.w, E.el, 'pointermove', 800, 450); m.cuadro(20);
    t.ok(E.camara.x === 500, 'y deja de escuchar al puntero', E.camara.x);
    quitar();
    t.ok(m.b.errores.length === 0, 'quitar dos veces no revienta', m.b.errores);
    /* Parallax apagado: mirar y seguir no hacen nada; irA salta. */
    PP.ajustes.parallax = false;
    d.mirar(10, 5);
    t.ok(E.camara.x === 500 && E.camara.y === 0, 'sin parallax, mirar no hace nada', [E.camara.x, E.camara.y]);
    const q = d.seguirPuntero(); banco.puntero(m.w, E.el, 'pointermove', 800, 450); m.cuadro(20);
    t.ok(E.camara.x === 500, 'ni seguirPuntero', E.camara.x);
    q();
    let fin2 = 0;
    d.irA(100, { ms: 900, alTerminar: () => fin2++ });
    t.ok(E.camara.x === 100, 'e irA salta de una vez', E.camara.x);
    m.cuadro(2);
    t.ok(fin2 === 1, 'y avisa igual', fin2);
    PP.ajustes.parallax = true;
    d.destruir();
    t.ok(d.irA(300).completa === true && d.mirar(1, 1) === d && typeof d.seguirPuntero() === 'function', 'destruido, la cámara no hace nada y no revienta');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 7. Movimiento reducido ================= */
  {
    const m = mundo({ reducido: true }), PP = m.PP, E = m.E; window_ = m.w;
    t.ok(PP.ajustes.movimiento === false, 'el banco con movimiento reducido apaga PP.ajustes.movimiento');
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'ya' }));
    t.ok(d.estado().ambiente === false, 'el ambiente no arranca');
    d.irA(500, { ms: 800 });
    t.ok(E.camara.x === 500, 'irA salta');
    d.mirar(10, 5);
    t.ok(E.camara.x === 500 && E.camara.y === 0, 'mirar no hace nada');
    const c0 = E.estado().cuadros; m.cuadro(60);
    t.ok(E.estado().cuadros - c0 <= 1, 'y quieta no dibuja', E.estado().cuadros - c0);
    d.seguir();
    t.ok(d.estado().ambiente === false, 'd.seguir() tampoco lo arranca');
    d.destruir();
  }

  /* ================= 8. Ambiente ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'ya' }));
    const nubes = () => d.sueltas().filter(n => n.datos && n.datos.ambiente === 'nube');
    t.ok(d.estado().ambiente && nubes().length === 3, 'la aldea arranca con tres nubes', nubes().length);
    const x0 = nubes().map(n => n.x);
    let c0 = E.estado().cuadros; m.ms(2000);
    const x1 = nubes().map(n => n.x), dx = x1.map((x, i) => x - x0[i]);
    t.ok(dx.every(v => v > 4 && v < 30), 'las nubes cruzan despacio (unos px por segundo)', dx);
    /* 6 px/s a dpr 2 son 12 px reales por segundo: con un cuadro por medio píxel real, unos 24 por segundo, no 60. */
    t.ok(E.estado().cuadros - c0 > 20 && E.estado().cuadros - c0 < 80, 'con ambiente la escena dibuja solo cuando una nube avanzó medio píxel real', E.estado().cuadros - c0);
    d.pausar();
    const xp = nubes().map(n => n.x);
    m.cuadro(3); c0 = E.estado().cuadros; m.ms(1000);
    t.ok(E.estado().cuadros === c0 && nubes().every((n, i) => n.x === xp[i]), 'pausar las deja donde iban y la escena quieta no dibuja', [E.estado().cuadros - c0]);
    d.seguir(); m.ms(1000);
    t.ok(nubes().every((n, i) => n.x > xp[i] && n.x - xp[i] < 20), 'seguir las retoma desde ahí, sin salto', nubes().map((n, i) => n.x - xp[i]));
    d.pausar(); d.pausar(); d.seguir(); d.seguir();
    t.ok(d.estado().ambiente && m.b.errores.length === 0, 'pausar y seguir dos veces no revienta');
    d.destruir();
    /* Una estación: la nave flota. */
    const s = PP.diorama(E, PP.dioramas.estacion({ armado: 'ya', nombres: { nave: 'Nave' } }));
    const nave = s.nodo('nave'), y0 = nave.y, ys = [];
    for (let i = 0; i < 20; i++) { m.ms(100); ys.push(nave.y); }
    t.ok(Math.max(...ys) - Math.min(...ys) > 2 && Math.max(...ys.map(y => Math.abs(y - y0))) < 12, 'en la estación la nave flota, poquito', [Math.min(...ys) - y0, Math.max(...ys) - y0]);
    t.ok(s.nodo('Nave') === nave && nave.nombre === 'Nave', 'con su nombre llegado por parámetro');
    s.pausar(); m.ms(400);
    t.cerca(nave.y, y0, 'al pausar, lo que flota vuelve a su sitio', 0.01);
    s.destruir();
    /* Un ambiente propio: función que devuelve cómo pararlo. Y como mucho 6 nubes. */
    let anda = 0;
    const d3 = PP.diorama(E, { armado: 'ya', capas: [{ nombre: 'c', profundidad: 0.2, hoja: { color: '#BFE2EC', borde: 'recto', y: 0 } }],
      ambiente: [{ tipo: () => { anda++; return () => { anda--; }; } }, { tipo: 'nubes', capa: 'c', cuantas: 40 }] });
    t.ok(anda === 1 && d3.sueltas().length === 6, 'ambiente propio arranca; las nubes se quedan en 6', [anda, d3.sueltas().length]);
    d3.pausar();
    t.ok(anda === 0, 'y pausar lo para');
    d3.destruir();
    /* Sin ambiente, quieta dibuja 0. */
    const d4 = PP.diorama(E, defChica());
    m.cuadro(3); c0 = E.estado().cuadros; m.ms(1000);
    t.ok(E.estado().cuadros === c0, 'sin ambiente, quieta dibuja 0 cuadros', E.estado().cuadros - c0);
    d4.destruir();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 9. Armado por tandas ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    let avisos = 0;
    const orden = [], nodo = E.nodo;
    E.nodo = function (o) { if (o && o.datos && o.datos.losa !== undefined && !/marco/.test(o.capa) && orden.indexOf(o.capa) < 0) orden.push(o.capa); return nodo.apply(this, arguments); };
    const d = PP.diorama(E, defChica({ armado: 'tandas' }));
    d.alListo(() => avisos++);
    t.ok(!d.listo && d.estado().armando && m.losas(d).length === 0, 'por tandas no bloquea: sale sin losas', d.estado());
    t.ok(!!d.nodo('casa'), 'las piezas sueltas existen desde el principio');
    m.listo(d);
    E.nodo = nodo;
    t.ok(d.listo && avisos === 1, 'termina y avisa una vez', [d.listo, avisos]);
    t.igual(orden, ['frente', 'suelo', 'montes', 'cielo'], 'de la capa más cercana a la más lejana');
    let tarde = 0; d.alListo(() => tarde++);
    t.ok(tarde === 1, 'alListo después de listo avisa de una vez');
    d.destruir();
    /* Destruir a medio armado: no aparece nada después. */
    const n0 = E.estado().nodos;
    const precalentar = PP.precalentar; let corridas = 0;
    PP.precalentar = (lista, o) => precalentar(lista.map(f => function () { corridas++; return f.apply(this, arguments); }), Object.assign({}, o, { presupuestoMs: 0 }));
    const d2 = PP.diorama(E, defChica({ armado: 'tandas' }));
    PP.precalentar = precalentar;
    m.cuadro(2);
    d2.destruir();
    const c2 = corridas;
    m.ms(3000);
    t.ok(E.estado().nodos === n0 && m.losas(d2).length === 0 && !d2.listo, 'destruido a medio armado, no aparece nada después', E.estado().nodos - n0);
    t.ok(c2 > 0 && corridas === c2, 'y el armado por tandas se cancela', [c2, corridas]);
    /* Mixto con presupuesto 0: todo por tandas. */
    const d3 = PP.diorama(E, defChica({ armado: undefined, presupuestoMs: 0 }));
    t.ok(!d3.listo, 'mixto con presupuesto 0 sigue por tandas');
    t.ok(m.listo(d3), 'y termina');
    d3.destruir();
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }

  /* ================= 10. Destruir ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    PP.anim.a({ x: 0 }, { x: 1 }, { ms: 10 }); m.cuadro(2);       /* anim se suscribe una vez y para siempre: no es del diorama */
    const n0 = E.estado().nodos, s0 = PP.reloj.suscritos();
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'ya' }));
    d.seguirPuntero(); m.cuadro(3);
    const lienzos = m.losas(d).map(n => n.pieza.lienzo);
    d.destruir();
    m.cuadro(5);
    t.ok(E.estado().nodos === n0, 'quita todos sus nodos', E.estado().nodos - n0);
    t.ok(lienzos.length > 5 && lienzos.every(c => c.width === 0 && c.height === 0), 'y suelta los mapas de bits', lienzos.length);
    t.ok(PP.reloj.suscritos() === s0, 'y las suscripciones al reloj', [s0, PP.reloj.suscritos()]);
    t.ok(d.destruido && d.memoria().bytes === 0 && d.sueltas().length === 0 && d.nodo('casaAzul') === null, 'y queda vacío');
    d.destruir(); d.pausar(); d.seguir(); d.rehacer(); d.poner(10);
    t.ok(m.b.errores.length === 0, 'destruir dos veces y llamarlo después no revienta', m.b.errores);
    /* Si la escena se destruye antes. */
    const d2 = PP.diorama(E, defChica());
    E.destruir();
    d2.destruir();
    t.ok(m.b.errores.length === 0, 'destruir con la escena ya destruida no revienta', m.b.errores);
  }

  /* ================= 11. Los dioramas de ejemplo ================= */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    ['aldea', 'estacion'].forEach(clave => {
      const def = PP.dioramas[clave]();
      const piezas = [], nombres = [];
      (def.capas || []).forEach(c => (c.piezas || []).forEach(q => { piezas.push(q); if (q.nombre) nombres.push(q.nombre); }));
      t.ok(def.capas.length >= 4 && def.ancho > 800, clave + ': varias capas y un mundo para pasear', [def.capas.length, def.ancho]);
      t.ok(piezas.length >= 6 && piezas.length <= 40, clave + ': pocos elementos (ni vacío ni amontonado)', piezas.length);
      t.ok(nombres.length === 0, clave + ': sin nombres, ningún texto visible', nombres);
      let malas = 0;
      piezas.forEach(q => { const p = typeof q.pieza === 'function' ? q.pieza() : q.pieza; if (!p || !(p.lienzo || p.partes)) malas++; });
      t.ok(malas === 0, clave + ': todas las piezas salen del catálogo', malas);
      const d = PP.diorama(E, PP.dioramas[clave]({ armado: 'ya', nombres: { casaAzul: 'A', cohete: 'B' } }));
      t.ok(d.listo && d.memoria().losas >= 5 && d.sueltas().length >= 3, clave + ': se arma', d.estado());
      t.ok(m.b.errores.length === 0, clave + ': sin errores', m.b.errores);
      d.destruir();
    });
    const a = PP.dioramas.aldea({ tocables: false });
    t.ok(a.capas.every(c => (c.piezas || []).every(q => !q.toque)), 'tocables: false deja todo quieto');
  }

  /* ================= 13. Arreglos de la revisión (regresión) ================= */
  const contarLienzos = m => { let n = 0; const c = m.doc.createElement; m.doc.createElement = function (tag) { if (String(tag).toLowerCase() === 'canvas') n++; return c.apply(this, arguments); }; return () => n; };
  /* 13a. La escena muere a medio armado, sin d.destruir(): el diorama deja de armar y no avisa. */
  {
    const m = mundo({ dpr: 3 }), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'tandas' }));
    let avisos = 0; d.alListo(() => avisos++);
    E.destruir();
    const lienzos = contarLienzos(m);
    m.cuadro(400);
    t.ok(lienzos() === 0, 'escena destruida a medio armado: no crea más lienzos', lienzos());
    t.ok(!d.listo && avisos === 0, 'ni queda listo ni avisa sobre una escena muerta', [d.listo, avisos]);
    t.ok(d.destruido === true, 'y se destruye solo', d.destruido);
    t.igual(PP.diorama.memoria(), { dioramas: 0, losas: 0, bytes: 0 }, 'y no queda contado');
    t.ok(m.b.errores.length === 0, 'sin errores', m.b.errores);
  }
  /* 13b. La escena muere con el diorama listo y siguiendo al puntero: un cambio de calidad no rehace nada y el reloj queda libre. */
  {
    const m = mundo({ dpr: 3 }), PP = m.PP, E = m.E; window_ = m.w;
    PP.anim.a({ x: 0 }, { x: 1 }, { ms: 10 }); m.cuadro(2);
    const s0 = PP.reloj.suscritos();
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'ya' }));
    d.seguirPuntero(); m.cuadro(2);
    const losas = m.losas(d).map(n => n.pieza.lienzo);
    E.destruir();
    const lienzos = contarLienzos(m);
    PP.calidad.fijar('bajo', 'prueba'); m.ms(600);
    PP.calidad.fijar('alto', 'prueba'); m.ms(600);
    t.ok(lienzos() === 0, 'escena destruida y diorama listo: los cambios de calidad no crean lienzos', lienzos());
    t.ok(losas.length > 5 && losas.every(c => c.width === 0), 'y sus losas se sueltan', losas.length);
    t.ok(PP.reloj.suscritos() === s0 - 1, 'y suelta el reloj de seguirPuntero (la escena soltó el suyo)', [s0, PP.reloj.suscritos()]);
    t.ok(d.estado().siguiendo === false && d.estado().rehechos === 0 && d.destruido, 'y queda destruido sin haber rehecho nada', d.estado());
  }
  /* 13c. Sin ningún aviso, PP.diorama.memoria() barre los dioramas de escenas muertas. */
  {
    const m = mundo({ dpr: 2 }), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, defChica({ marco: false }));
    const losas = m.losas(d).map(n => n.pieza.lienzo);
    E.destruir();
    t.igual(PP.diorama.memoria(), { dioramas: 0, losas: 0, bytes: 0 }, 'PP.diorama.memoria() no cuenta un diorama de una escena muerta');
    t.ok(losas.every(c => c.width === 0) && d.destruido, 'y lo suelta', d.destruido);
  }
  /* 13d. Un cambio de calidad a medio armado no arranca el ambiente antes de tiempo. */
  {
    const m = mundo({ dpr: 2 }), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'tandas' }));
    PP.calidad.fijar('medio', 'prueba');
    t.ok(!d.listo && d.estado().ambiente === false, 'calidad a medio armado: el ambiente sigue esperando', d.estado());
    m.listo(d);
    t.ok(d.listo && d.estado().ambiente === true, 'y arranca cuando el mundo está listo', d.estado().ambiente);
    d.destruir();
  }
  /* 13e. Una cámara movida por fuera se adopta dentro de los límites. */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, defChica({ ambienteActivo: false }));
    E.camara.x = 9999; d.mirar(0, 0);
    t.ok(d.x() === d.limites().max && E.camara.x === d.limites().max, 'mirar adopta una cámara movida por fuera, limitada', [d.x(), E.camara.x]);
    E.camara.x = -500; d.irA(100, { ms: 200 });
    t.ok(d.x() >= 0, 'irA también la limita al adoptarla', d.x());
    m.ms(400);
    d.destruir();
  }
  /* 13f. Estados después de destruir y nombres de capa reservados. */
  {
    const m = mundo(), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, defChica());
    d.destruir();
    let f = 0; d.alListo(() => f++);
    t.ok(f === 0, 'alListo después de destruir no avisa', f);
    const prof = E.capa('escena').profundidad;
    const d2 = PP.diorama(E, { armado: 'ya', capas: [{ nombre: 'escena', profundidad: 0.2, hoja: { color: '#BFE2EC', borde: 'recto', y: 0 } }] });
    t.ok(E.capa('escena').profundidad === prof, 'una capa llamada escena no cambia la capa del juego', E.capa('escena').profundidad);
    t.ok(!!d2.capa('escena') && d2.capa('escena').nombre !== 'escena' && d2.capa('escena').profundidad === 0.2 && E.capa(d2.capa('escena').nombre).profundidad === 0.2,
      'se prefija y d.capa(nombre) dice el nombre real', d2.capa('escena'));
    d2.destruir();
  }
  /* 13g. Los ejemplos: la nave se lee como nave, las tocables no van detrás de su hoja, el id de la casa dice su color. */
  {
    const m = mundo(), PP = m.PP; window_ = m.w;
    let naves = 0, esAntena = false; const nave = PP.catalogo.nave, antena = PP.catalogo.antena;
    PP.catalogo.nave = function () { naves++; return nave.apply(this, arguments); };
    PP.catalogo.antena = function () { esAntena = true; return antena.apply(this, arguments); };
    const def = PP.dioramas.estacion();
    const tocables = [], antenas = [];
    def.capas.forEach(c => (c.piezas || []).forEach(q => { esAntena = false; if (typeof q.pieza === 'function') q.pieza(); if (q.toque) tocables.push(q); if (esAntena) antenas.push(q.angulo || 0); }));
    PP.catalogo.nave = nave; PP.catalogo.antena = antena;
    t.ok(antenas.length >= 1 && antenas.every(a => Math.abs(a) >= 0.3), 'la antena va inclinada como un plato que mira al cielo, no derecha como una copa', antenas);
    t.ok(naves === 0 && tocables.some(q => q.id === 'nave'), 'la «nave» de la estación no es la punta de flecha del catálogo', naves);
    t.ok(tocables.every(q => q.detras !== true && (q.hundir === undefined || q.hundir <= 16)), 'ninguna tocable va detrás de la hoja (su zona de toque es lo que se ve)', tocables.map(q => [q.id, q.detras, q.hundir]));
    const ids = []; PP.dioramas.aldea().capas.forEach(c => (c.piezas || []).forEach(q => { if (q.id) ids.push(q.id); }));
    t.igual(ids, ['casaAmarilla', 'casaAzul', 'casaMorada'], 'los ids de la aldea dicen lo que se ve');
    const E = m.E, s = PP.diorama(E, PP.dioramas.estacion({ armado: 'ya' }));
    const coh = s.nodo('cohete'), borde = s.bordeY('suelo', coh.x), med = PP.medida(coh.pieza);
    const fondo = coh.y + (med.cy + med.h / 2) * coh.escala;
    t.ok(fondo - borde <= 16, 'el cohete tocable apenas se hunde en el suelo', [fondo, borde]);
    s.destruir();
  }
  /* 13h. Con el ambiente prendido, la escena no se redibuja a 60 FPS: a dpr 1 la nube avanza medio píxel cada ~5 cuadros. */
  {
    const m = mundo({ dpr: 1 }), PP = m.PP, E = m.E; window_ = m.w;
    const d = PP.diorama(E, PP.dioramas.aldea({ armado: 'ya' }));
    m.cuadro(5); const c0 = E.estado().cuadros; m.cuadro(60);
    const c = E.estado().cuadros - c0;
    t.ok(c >= 8 && c <= 20, 'aldea con ambiente a dpr 1: unos 12 cuadros por segundo, no 60', c);
    d.destruir();
  }
  /* 13i. La letra carga tarde: las losas pudieron hornear una pieza con texto vieja y se rehacen; destruido, ya no escucha. */
  {
    const f = { cargada: false, oyentes: {} };
    const m = mundo({ antes: w => { w.document.fonts = {
      check() { return f.cargada; }, load() { return new w.Promise(() => {}); },
      addEventListener(tipo, fn) { (f.oyentes[tipo] = f.oyentes[tipo] || []).push(fn); } }; } });
    const PP = m.PP, E = m.E; window_ = m.w;
    const conTexto = { nombre: 'carteles', profundidad: 0.5, hoja: { color: '#A5B7D4', borde: 'recto', y: 200 },
      piezas: [{ pieza: () => PP.catalogo.tarjeta({ texto: '47' }), x: 400 }] };
    const d = PP.diorama(E, { ancho: 1200, armado: 'ya', marco: false, ambienteActivo: false, capas: [conTexto] });
    const r0 = d.estado().rehechos, lien0 = m.losas(d).map(n => n.pieza.lienzo);
    f.cargada = true; (f.oyentes.loadingdone || []).forEach(fn => fn({ type: 'loadingdone' }));
    m.listo(d);
    t.ok(d.estado().rehechos === r0 + 1 && m.losas(d).length >= 1 && m.losas(d).every(n => lien0.indexOf(n.pieza.lienzo) < 0), 'al cargar la letra, el diorama rehace sus losas', [r0, d.estado().rehechos]);
    d.destruir();
    const alLetra = PP.alLetra; let bajas = 0;
    PP.alLetra = fn => { const q = alLetra(fn); return () => { bajas++; q(); }; };
    const d2 = PP.diorama(E, { ancho: 1200, armado: 'ya', marco: false, ambienteActivo: false, capas: [conTexto] });
    PP.alLetra = alLetra;
    d2.destruir();
    f.cargada = false; PP.catalogo.tarjeta({ texto: '6' }); f.cargada = true;
    (f.oyentes.loadingdone || []).forEach(fn => fn({ type: 'loadingdone' }));
    t.ok(bajas === 1 && m.b.errores.length === 0, 'al destruirse deja de escuchar la letra, y una letra que carga después no revienta', [bajas, m.b.errores]);
  }

  /* ================= 12. El código: ES5, sin relojes propios, sin textos, sin memoria nueva por cuadro ================= */
  {
    const fuente = fs.readFileSync(RUTA, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    t.ok(!/=>|`|\b(let|const|class|import|export)\s/.test(fuente), 'ES5: sin flechas, let, const, clases, plantillas ni import');
    t.ok(!/requestAnimationFrame|setTimeout|setInterval|localStorage|sessionStorage|XMLHttpRequest|\bfetch\s*\(|document\.cookie/.test(fuente), 'sin relojes propios, sin almacenamiento y sin peticiones');
    t.ok(!/textContent|innerHTML|fillText|strokeText|aria-label|\.filter\s*=/.test(fuente), 'sin textos y sin filtros');
    t.ok(!/getImageData/.test(fuente), 'sin leer píxeles (obliga a esperar a la tarjeta gráfica)');
    const cuerpo = nombre => {
      const i = fuente.indexOf('function ' + nombre + '(');
      if (i < 0) return null;
      let j = fuente.indexOf('{', i), n = 0;
      for (let k = j; k < fuente.length; k++) { if (fuente[k] === '{') n++; else if (fuente[k] === '}' && --n === 0) return fuente.slice(j, k + 1); }
      return null;
    };
    ['tic', 'aplicar', 'alMover', 'alSalir', 'ticNubes', 'muerta'].forEach(nombre => {
      const c = cuerpo(nombre);
      t.ok(!!c, 'existe la función ' + nombre);
      if (!c) return;
      const mal = c.match(/\bnew\b|=\s*\[|\(\s*\[|=\s*\{|\(\s*\{|function\s*\(|\.(slice|concat|map|filter|splice|forEach|bind|join|split|keys)\s*\(|shadowBlur|createPattern|createElement|\.save\(|\.restore\(/);
      t.ok(!mal, nombre + '() (camino por cuadro) no crea memoria ni usa nada caro', mal && mal[0]);
    });
  }

  t.fin();
}

/* ---------- Control negativo: cada copia rota tiene que hacer fallar las pruebas ---------- */
async function control() {
  const fuente = fs.readFileSync(path.join(banco.PAPEL, 'diorama.js'), 'utf8').replace(/\r\n/g, '\n');
  const dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0;
  const una = (m, i) => new Promise(listo => {
    const [nombre, buscar, poner] = m, veces = fuente.split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en diorama.js (tiene que ser una)'); return listo(); }
    const ruta = path.join(dir, 'diorama_control_' + i + '.js');
    fs.writeFileSync(ruta, fuente.replace(buscar, () => poner));
    const env = Object.assign({}, process.env, { SAMSAN_PAPEL_DIORAMA: ruta, DIORAMA_SIN_CONTROL: '1' });
    execFile(process.execPath, [__filename], { env, maxBuffer: 1 << 24, timeout: 180000 }, (err, salida) => {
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
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de diorama: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}

(async () => {
  const soloControl = process.argv.includes('--control');
  if (!soloControl) main();
  /* El control no corre sobre otra copia ni si las pruebas ya fallaron con el módulo de verdad. */
  if (soloControl || (!process.env.DIORAMA_SIN_CONTROL && !process.env.SAMSAN_PAPEL_DIORAMA && !process.exitCode)) await control();
})().catch(e => { console.error(e); process.exit(1); });
