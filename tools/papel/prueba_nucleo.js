/* Pruebas del núcleo del motor de papel (assets/papel/papel.js): compatibilidad con la versión
   anterior, receta, capas, piezas levantadas, medida, precalentado y memoria.
   USO: node tools/verify_papel.js nucleo                    las pruebas y, después, el control negativo
        node tools/papel/prueba_nucleo.js --control          solo el control negativo
        NUCLEO_SIN_CONTROL=1 node tools/papel/prueba_nucleo.js   solo las pruebas
        NUCLEO_HUELLAS=1 node tools/papel/prueba_nucleo.js   imprime las huellas de la traza (para regenerar HUELLAS)

   Control negativo: MUTACIONES es una lista de copias de papel.js (o de piezas.js o de prototipos/comun/cascaron-papel.js,
   si la mutación lo dice en su cuarto elemento) rotas a propósito, un cambio cada una. Cada copia se prueba con este
   mismo archivo (NUCLEO_ARCHIVO, PIEZAS_ARCHIVO o CASCARON_ARCHIVO=<copia>) y TIENE que salir con fallas.
   También prueba la letra (sección 11), C.palabra (12) y P.gemaPapel del cascarón de los bocetos (13).
   Si una copia rota pasa en verde, a las pruebas les falta cubrir ese camino y el control falla. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, execFile } = require('child_process');
const banco = require('./banco');
const t = banco.informe('nucleo');
/* NUCLEO_RAPIDO=1 se salta la comparación viva con el núcleo de a1c2180 (quedan las huellas): lo usa el control. */
const RAPIDO = !!process.env.NUCLEO_RAPIDO;

/* [nombre, texto de papel.js (tiene que aparecer una sola vez), texto que lo reemplaza] */
const MUTACIONES = [
  ['compatibilidad: una sombra de PP.pieza con otro alfa', 'sombra(g, pts, 3 * h, 5 * h, 6.4 * h, 0.2, dpr);', 'sombra(g, pts, 3 * h, 5 * h, 6.4 * h, 0.21, dpr);'],
  ['PP.pieza no refresca el uso de una clave ya hecha', 'if (ya) { if (reg[k]) reg[k].uso = ++serie; return ya; }', 'if (ya) { return ya; }'],
  ['PP.limpiar no pone la cuenta en cero', 'planoG = {}; bytesReg = 0; epoca++;', 'planoG = {}; epoca++;'],
  ['PP.limpiar no suelta la sombra de las piezas sin receta', 'if (reg[k].tipo === 2 && reg[k].obj) reg[k].obj._sv = null;', 'if (0) reg[k].obj._sv = null;'],
  ['las sombras entre partes caen también fuera del grupo', "a.g.globalCompositeOperation = 'source-atop'; a.g.drawImage", "a.g.globalCompositeOperation = 'source-over'; a.g.drawImage"],
  ['las capas de un grupo sin tope de 2048 × 2048', 'var AREA_MAX = 2048 * 2048;', 'var AREA_MAX = 8192 * 8192;'],
  ['la medida ignora la receta (vuelve a depender del canto)', 'if (r && r.maxX >= r.minX) {', 'if (0) {'],
  ['la cara levantada crece desde el origen, no desde el centro', 'ang, sx * kc, sy * kc, cX * (1 / kc - 1), cY * (1 / kc - 1));\n    } else {', 'ang, sx * kc, sy * kc, 0, 0);\n    } else {'],
  ['la sombra levantada crece desde el origen', 'cX * (1 / ks - 1), cY * (1 / ks - 1)', '0, 0'],
  ['sin sombras vivas, la pieza levantada crece desde el origen', 'copiar(ctx, pz, x - 2 * e * m, y - 6 * e * m, ang, sx * kc, sy * kc, cX * (1 / kc - 1), cY * (1 / kc - 1));', 'copiar(ctx, pz, x - 2 * e * m, y - 6 * e * m, ang, sx * kc, sy * kc, 0, 0);'],
  ['la cara levantada ignora el alfa', 'ctx.globalAlpha = ac;', 'ctx.globalAlpha = a0;'],
  ['alfa mayor que 1 no se recorta', 'if (alfa > 1) alfa = 1;', 'if (alfa > 9) alfa = 1;'],
  ['una capa girada o en espejo cruza las escalas', 'ctx.scale(sx, sy); ctx.drawImage(img, lx, ly, c.ancho, c.alto);', 'ctx.scale(sy, sx); ctx.drawImage(img, lx, ly, c.ancho, c.alto);'],
  ['una pieza girada o en espejo cruza las escalas', 'if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);', 'if (sx !== 1 || sy !== 1) ctx.scale(sy, sx);'],
  ['la pieza posada no se desvanece al despegar', 'ctx.globalAlpha = A * (1 - t);', 'ctx.globalAlpha = A;'],
  ['translúcida, al despegar la cara se compone dos veces', 'if (A < 1) ac = 1 - (1 - A) / (1 - A * (1 - t));', 'if (A < 0) ac = 1 - (1 - A) / (1 - A * (1 - t));'],
  ['las capas de una pieza se cargan a otra con la misma clave', 'if (e && e.obj === p) { var mas', 'if (e) { var mas'],
  ['dibujar un grupo levantado no refresca su uso', 'if (c) c.e.uso = ++serie;    /* usada ahora', 'if (c) c.e.uso = c.e.uso;    /* usada ahora'],
  ['cada grupo hace sus propias capas (no se comparten por contenido)', "return (pz._ck = s || '-');", "return (pz._ck = (s || '-') + (++nId));"],
  ['las partes de un grupo se quedan con capas', 'cara = p._capas ? p._capas.cara : p.receta ? hacerCara(p) : null;', 'cara = p.receta ? (p._capas || capasPieza(p)).cara : null;'],
  ['mover una parte en su sitio no rehace nada', 'pz._f = f; pz._ck = null;', 'pz._f = f;'],
  ['un grupo animado no deja de fabricar capas', 'pz._fc = pz._f === undefined ? 0 : (pz._fc || 0) + 1;', 'pz._fc = 0;'],
  ['un número suelto se levanta sin sombra viva', ': pz._sv || sombraSuelta(pz));', ': null);'],
  ['el aplanado queda corrido', 'P = planoG[ck] = { img: l.c, ox: -x0, oy: -y0,', 'P = planoG[ck] = { img: l.c, ox: -x0 + 1, oy: -y0,'],
  ['el aplanado se hace aunque no quede memoria', '> memMax() * 0.5) return null;', '> memMax() * 50) return null;'],
  ['se aplanan también los grupos dispersos', 'if (w * h > gSuma || ', 'if ('],
  ['al pasar el tope no se sueltan primero los aplanados', '(a.tipo === 3) !== (b.tipo === 3) ? (a.tipo === 3 ? -1 : 1) : a.uso - b.uso;', 'a.uso - b.uso;'],
  ['cancelar desde una tarea no corta la tanda', 'while (vivo && i < total) {', 'while (i < total) {'],
  ['cancelar desde una tarea avisa avance y fin', 'if (!vivo) return false;        /* cancelado desde una tarea */', ''],
  ['cancelar desde alAvance llama a alTerminar', 'if (!vivo) return false;        /* cancelado desde alAvance */', ''],
  ['un alAvance que lanza deja la tanda a medias', 'try { o.alAvance(i, total); } catch (err2) { avisar(err2, i); }', 'o.alAvance(i, total);'],
  /* Letra (1 dic 2026): las piezas con texto se repintan cuando carga la letra. */
  ['un loadingdone repinta aunque la letra no haya cargado', 'if (!pendLetra.length || !PP.letraLista()) return;', 'if (!pendLetra.length) return;'],
  ['al repintar no se borra el lienzo (la letra nueva cae encima de la vieja)', 'g.clearRect(0, 0, c.width, c.height);\n      g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);\n      tresSombras', 'g.setTransform(r.dpr, 0, 0, r.dpr, p.ox * r.dpr, p.oy * r.dpr);\n      tresSombras'],
  ['la capa cara de una pieza no se repinta', 'c = p._capas && p._capas.cara;', 'c = null;'],
  ['las capas y aplanados de los grupos se quedan con la cara vieja', 'if (reg[k].tipo === 1 || reg[k].tipo === 3) quitarReg(reg[k]);', 'if (0) quitarReg(reg[k]);'],
  ['no escucha el evento loadingdone', "f.addEventListener('loadingdone', revisarLetra)", "f.addEventListener('loading', revisarLetra)"],
  ['no pide la letra (document.fonts.load)', 'pr = typeof f.load === \'function\' ? f.load(muestraLetra()) : null;', 'pr = null;'],
  ['pide la letra una vez por pieza', 'if (pidioLetra) return;          /* una petición basta', '/* una petición basta'],
  ['una promesa que llega antes de tiempo deja de pedir la letra para siempre', 'function llegoLetra() { pidioLetra = false; revisarLetra(); }', 'function llegoLetra() { revisarLetra(); }'],
  ['PP.alLetra no avisa', 'try { fns[i](n); } catch (e2)', 'try { void fns; } catch (e2)'],
  ['un aviso de PP.alLetra que lanza corta a los demás', 'for (i = 0; i < fns.length; i++) { try { fns[i](n); } catch (e2) { if (window.console && console.error) console.error(e2); } }', 'for (i = 0; i < fns.length; i++) { fns[i](n); }'],
  ['al repintar no se pide un cuadro', "if (PP.reloj && typeof PP.reloj.pedir === 'function') PP.reloj.pedir();\n  }\n  PP.conLetra", '\n  }\n  PP.conLetra'],
  ['conLetra deja esperando aunque la letra ya esté', 'if (!p || !p.lienzo || PP.letraLista()) return false;', 'if (!p || !p.lienzo) return false;'],
  ['al rehacer un número no se suelta su sombra vieja', 'if (p._sv) { for (k in reg)', 'if (0) { for (k in reg)'],
  ['PP.pieza ignora letra: true', 'if (o.letra) PP.conLetra(p);', ''],
  ['sin document.fonts la letra no se da por lista', 'if (!f) return true;\n    try { return !!f.check', 'if (!f) return false;\n    try { return !!f.check'],
  ['un check que lanza tumba a quien pregunta', 'try { return !!f.check(fuente || muestraLetra()); } catch (e) { return true; }', 'return !!f.check(fuente || muestraLetra());'],
  /* Las mismas, en el catálogo (piezas.js). */
  ['el catálogo no apunta sus piezas con texto', 'if (p && conTexto && PP.conLetra) PP.conLetra(p);', '', 'piezas.js'],
  ['texto() no marca la pieza que lleva letra', 'conTexto = true;\n    g.save();', 'g.save();', 'piezas.js'],
  ['los números del catálogo no se rehacen', 'if (PP.conLetra) PP.conLetra(p, function (q) { pintarTexto(q, t, color, tam, h); });', '', 'piezas.js'],
  ['C.palabra no ajusta la letra al ancho', 'if (med > maxW && maxW > 0) {', 'if (0) {', 'piezas.js'],
  ['C.palabra se fía de la proporción (sin el ajuste fino)', 'while (tam > 6 && g.measureText(t).width > maxW)', 'while (0)', 'piezas.js'],
  ['C.palabra con la letra más alta que el 55 %', 'w - 2 * borde, h * 0.55,', 'w - 2 * borde, h * 0.7,', 'piezas.js'],
  ['C.palabra pinta la cartulina con el color de la letra', "color: o.fondo || '#FFF6DC', altura: o.altura || 2, semilla: 31,", "color: o.color || '#FFF6DC', altura: o.altura || 2, semilla: 31,", 'piezas.js'],
  ['C.palabra con otra tijera que la tarjeta', "forma: F.rect(w, h), color: o.fondo || '#FFF6DC', altura: o.altura || 2, semilla: 31,", "forma: F.rect(w, h), color: o.fondo || '#FFF6DC', altura: o.altura || 2, semilla: 32,", 'piezas.js'],
  ['C.palabra fuera de C.categorias', "'tarjeta', 'palabra', ", "'tarjeta', ", 'piezas.js'],
  /* P.gemaPapel del cascarón de los bocetos (prototipos/comun/cascaron-papel.js). */
  ['la gema no espera para que la miren', 'o.pausa === undefined ? 1300 : o.pausa,', '0,', 'cascaron-papel.js'],
  ['la gema no brilla', 'if (pa && gema.escena) pa.brillo(gema.x, gema.y);', '', 'cascaron-papel.js'],
  ['la gema aparece sin PP.anim.pop', 'function () { return A.pop(gema); },', 'function () { gema.alfa = 1; },', 'cascaron-papel.js'],
  ['cortada, sus partículas propias quedan colgadas', 'h.luego(function () { if (propias) { pa.destruir(); propias = false; } });', '', 'cascaron-papel.js'],
  ['alTerminar no recibe la gema', 'avisar(alTerminar, gema);', 'avisar(alTerminar);', 'cascaron-papel.js'],
  ['sin escena nunca avisa', '{ avisar(alTerminar, null); return { nodo: null, anim: null }; }\n    op =', '{ return { nodo: null, anim: null }; }\n    op =', 'cascaron-papel.js'],
  ['no usa las partículas del juego', 'pa = o.particulas || null,', 'pa = null,', 'cascaron-papel.js'],
  ['la gema no suena', "if (o.sonido !== false && typeof P.sonido === 'function') P.sonido('gema');", '', 'cascaron-papel.js'],
  ['la secuencia es de la gema (tocarla la corta)', '], { de: [] });\n    /* Si la secuencia', ']);\n    /* Si la secuencia', 'cascaron-papel.js'],
  ['la gema no se pone en la escena con su escala', 'escala: o.escala || 1.6,', 'escala: o.escala || 1,', 'cascaron-papel.js']
];

/* ---------- Traza: todo lo que se le pide al Canvas, en orden y en todos los lienzos ----------
   El Canvas falso del banco anota las llamadas; aquí se envuelve para anotar también cada propiedad
   que se pone (fillStyle, shadowBlur...) y las paradas de los degradados. */
function conTraza(w) {
  const log = []; let serie = 0;
  const num = v => Math.round(v * 1e6) / 1e6;
  const ser = v => {
    if (typeof v === 'number') return String(num(v));
    if (typeof v === 'string') return JSON.stringify(v);
    if (v === undefined || v === null) return '_';
    if (typeof v === 'function') return 'fn';
    if (Array.isArray(v)) return '[' + v.map(ser).join(',') + ']';
    if (v.__id) return 'C' + v.__id + ':' + v.width + 'x' + v.height;
    return 'obj';
  };
  const base = w.HTMLCanvasElement.prototype.getContext;
  w.HTMLCanvasElement.prototype.getContext = function (tipo) {
    const ctx = base.call(this, tipo);
    if (!ctx) return ctx;
    if (!this.__proxy) {
      const id = this.__id = ++serie, yo = 'C' + id;
      this.__proxy = new Proxy(ctx, {
        set(o, k, v) {
          if (typeof k === 'string') log.push(yo + '.' + k + '=' + ser(v));
          /* Como el Canvas de verdad: un globalAlpha fuera de 0..1 se ignora y queda el que había. */
          if (k === 'globalAlpha' && !(v >= 0 && v <= 1)) return true;
          o[k] = v; return true;
        },
        get(o, k) {
          const v = o[k];
          if (typeof v !== 'function' || typeof k !== 'string') return v;
          return function () {
            const a = Array.prototype.slice.call(arguments);
            while (a.length && a[a.length - 1] === undefined) a.pop();
            log.push(yo + '.' + k + '(' + a.map(ser).join(',') + ')');
            const r = v.apply(o, a);
            if (/^create.*Gradient$/.test(k) && r) return { addColorStop(p, c) { log.push(yo + '.parada(' + ser(p) + ',' + ser(c) + ')'); } };
            return r;
          };
        }
      });
    }
    return this.__proxy;
  };
  return log;
}
function cargar(modulos, o) {
  let log = null;
  const b = banco.cargar(modulos, Object.assign({}, o, { antes: w => { if (!(o && o.sinCanvas)) log = conTraza(w); } }));
  b.log = log || [];
  return b;
}
const huella = lineas => crypto.createHash('sha256').update(lineas.join('\n')).digest('hex').slice(0, 16);
const deLienzo = (log, c) => log.filter(l => l.startsWith('C' + c.__id + '.'));

/* Las piezas de muestra, siempre en este orden (las texturas compartidas se hacen con la primera que las pide). */
function muestras(PP) {
  const F = PP.formas;
  return [
    ['rect', () => PP.pieza({ forma: F.rect(80, 50), color: '#E07A3F', altura: 2 })],
    ['poligono', () => PP.pieza({ forma: F.poligono(8, 40), color: '#3F7CC2', altura: 4, semilla: 11 })],
    ['carton', () => PP.pieza({ forma: F.rect(120, 60), color: '#C9A570', carton: true, altura: 3, grosor: 5 })],
    ['variasCaras', () => PP.pieza({ forma: [F.rect(40, 40), F.poligono(3, 30).map(p => [p[0] + 50, p[1]])], color: '#7A5CA8', altura: 1 })],
    ['conEncima', () => PP.pieza({ forma: F.estrella(36), color: '#E9B44C', recto: true, fibra: 0.2, canto: '#806020',
      encima: g => { g.fillStyle = '#fff'; g.fillRect(-5, -5, 10, 10); } })],
    ['conClave', () => PP.pieza({ forma: F.circulo(20), color: '#4FA38A', clave: 'k1', dpr: 1 })],
    ['claveRepetida', () => PP.pieza({ forma: F.circulo(20), color: '#4FA38A', clave: 'k1', dpr: 1 })],
    ['hoja', () => PP.hoja(300, 80, { color: '#9AD0E8' })],
    ['tablero', () => PP.tablero(200, 100)]
  ];
}
function trazaMuestras(b) {
  const out = {};
  muestras(b.PP).forEach(([nombre, hacer]) => {
    const desde = b.log.length, p = hacer();
    out[nombre] = { lineas: b.log.slice(desde), huella: huella(b.log.slice(desde)),
      datos: p ? [p.ox, p.oy, p.ancho, p.alto, p.altura, p.lienzo.width, p.lienzo.height].map(v => v === undefined ? null : Math.round(v * 1e6) / 1e6) : null };
  });
  return out;
}
/* Arma todo el catálogo como lo hace la página del catálogo: una vez cada nombre de C.categorias. */
function armarCatalogo(PP) {
  const C = PP.catalogo, hechos = [], fallos = [], sinFuncion = [];
  Object.keys(C.categorias).forEach(cat => C.categorias[cat].forEach(nombre => {
    const p = nombre.split(':');
    try {
      let pz;
      if (p[0] === 'muro') pz = C.muro({ material: p[1], ancho: 124, alto: 96 });
      else if (p[0] === 'suelo') pz = C.suelo({ material: p[1], ancho: 128, alto: 80 });
      else if (p[0] === 'techo' && p.length > 1) pz = C.techo({ forma: p[1], material: p[2] });
      else if (p.length > 1 && typeof C[p[0]] === 'function') pz = C[p[0]]({ valor: p[1] });
      else if (typeof C[nombre] === 'function') pz = C[nombre]();
      else { sinFuncion.push(nombre); return; }
      hechos.push([nombre, pz]);
    } catch (e) { fallos.push(nombre + ': ' + (e && e.message)); }
  }));
  return { hechos, fallos, sinFuncion };
}

/* Huellas de la traza de PP.pieza con el núcleo de antes del motor (commit a1c2180, prototipos/comun/papel.js).
   Si alguna cambia, PP.pieza ya no le pide al Canvas lo mismo que antes: se rompió la regla 12 del contrato. */
const HUELLAS = {
  rect: '2ffdd82b0be9caac',
  poligono: 'aeaab3defb0db549',
  carton: '59d082665575d5a4',
  variasCaras: '70c6422e112398eb',
  conEncima: '84157f8f998ca3ad',
  conClave: 'ae5c9bea254cd619',
  claveRepetida: 'e3b0c44298fc1c14',
  hoja: 'f2d27ecc84690780',
  tablero: '891cd652fb183c96'
};

function nucleoViejo() {
  /* El archivo de antes de mudarse a assets/papel/. En un clon sin historia no está: la comparación viva se salta. */
  try {
    const txt = execFileSync('git', ['show', 'a1c2180:prototipos/comun/papel.js'], { cwd: banco.ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 });
    if (!/SAMSAN_PAPEL/.test(txt)) return null;
    const ruta = path.join(os.tmpdir(), 'samsan_papel_a1c2180_' + process.pid + '.js');
    fs.writeFileSync(ruta, txt);
    return ruta;
  } catch (e) { return null; }
}

async function main() {
  const viejo = RAPIDO ? null : nucleoViejo();

  /* ===== 1. Compatibilidad: PP.pieza pide al Canvas exactamente lo mismo que antes ===== */
  /* NUCLEO_ARCHIVO=<ruta> prueba otro archivo en vez de assets/papel/papel.js: es el control negativo
     (una copia con un número cambiado tiene que fallar aquí). */
  const NUCLEO = process.env.NUCLEO_ARCHIVO ? path.resolve(process.env.NUCLEO_ARCHIVO) : 'papel.js';
  const bn = cargar([NUCLEO]);
  t.ok(bn.errores.length === 0, 'el núcleo carga sin errores', bn.errores);
  const tn = trazaMuestras(bn);
  if (process.env.NUCLEO_HUELLAS) {
    const ref = viejo ? trazaMuestras(cargar([viejo])) : tn;
    console.log('// huellas ' + (viejo ? 'del núcleo de a1c2180' : 'DEL NÚCLEO ACTUAL (no hay git)'));
    Object.keys(ref).forEach(k => console.log("  " + k + ": '" + ref[k].huella + "',"));
  }
  Object.keys(tn).forEach(k => {
    t.ok(tn[k].huella === HUELLAS[k], 'traza de «' + k + '» igual a la del núcleo anterior (huella)', tn[k].huella + ' en vez de ' + HUELLAS[k]);
  });
  t.ok(tn.rect.lineas.length > 40 && tn.claveRepetida.lineas.length === 0, 'la traza tiene contenido, y una clave repetida no dibuja nada', [tn.rect.lineas.length, tn.claveRepetida.lineas.length]);
  if (viejo) {
    const bv = cargar([viejo]);
    const tv = trazaMuestras(bv);
    Object.keys(tn).forEach(k => {
      let dif = -1;
      for (let i = 0; i < Math.max(tn[k].lineas.length, tv[k].lineas.length); i++) if (tn[k].lineas[i] !== tv[k].lineas[i]) { dif = i; break; }
      t.ok(dif === -1, 'traza de «' + k + '» idéntica línea a línea a la de a1c2180', dif >= 0 ? 'línea ' + dif + ': ' + tn[k].lineas[dif] + ' / antes ' + tv[k].lineas[dif] : '');
      t.igual(tn[k].datos, tv[k].datos, 'medidas de «' + k + '» iguales a las de antes');
    });
    /* El catálogo entero, con el núcleo de antes y con el de ahora. */
    const cv = cargar([viejo, 'piezas.js']), cn = cargar([NUCLEO, 'piezas.js']);
    const av = armarCatalogo(cv.PP), an = armarCatalogo(cn.PP);
    t.ok(cv.log.length > 10000 && cv.log.length === cn.log.length && huella(cv.log) === huella(cn.log),
      'el catálogo entero le pide al Canvas lo mismo que con el núcleo anterior', [cv.log.length, cn.log.length]);
    console.log('  catálogo: ' + an.hechos.length + ' piezas, ' + cn.log.length + ' llamadas al Canvas comparadas con a1c2180');
    t.igual(an.fallos, av.fallos, 'y falla en las mismas piezas (ninguna)');
    cv.cerrar(); cn.cerrar(); bv.cerrar();
    fs.unlinkSync(viejo);
  } else if (!RAPIDO) console.log('  (sin historia de git: se salta la comparación línea a línea; valen las huellas)');

  /* ===== 2. El catálogo se arma entero y todo lo nuevo lo aguanta ===== */
  const b = cargar([NUCLEO, PIEZAS, 'reloj.js']);
  const PP = b.PP, C = PP.catalogo, F = PP.formas, w = b.w;
  t.ok(b.errores.length === 0, 'núcleo, catálogo y reloj cargan sin errores', b.errores);
  ['pieza', 'dibujar', 'tablero', 'hoja', 'cinta', 'hueco', 'limpiar', 'temblar', 'oscurecer', 'dpr', 'capas', 'dibujarElevada', 'medida', 'precalentar', 'memoria']
    .forEach(n => t.ok(typeof PP[n] === 'function', 'PP.' + n + ' existe'));
  t.igual(PP.ajustes.memoriaMax, 96 * 1024 * 1024, 'PP.ajustes.memoriaMax es 96 MB');
  const lienzoP = b.doc.createElement('canvas'); lienzoP.width = 800; lienzoP.height = 450;
  const g = lienzoP.getContext('2d');
  const cat = armarCatalogo(PP);
  t.ok(cat.fallos.length === 0, 'ninguna pieza de C.categorias falla al armarse', cat.fallos);
  t.ok(cat.hechos.length >= 200, 'se arman 200 piezas o más del catálogo', cat.hechos.length);
  let malas = [], grupos = 0, sueltas = 0, sinReceta = 0;
  cat.hechos.forEach(([nombre, pz]) => {
    try {
      const m = PP.medida(pz), c = PP.capas(pz);
      if (!(m.w > 0 && m.h > 0)) malas.push(nombre + ': medida ' + JSON.stringify(m));
      if (pz.partes) { grupos++; if (!c || !c.cara || !c.sombra) malas.push(nombre + ': grupo sin capas'); }
      else if (pz.receta) { sueltas++; if (!c || c.cara.width !== pz.lienzo.width) malas.push(nombre + ': pieza sin capas'); }
      else { sinReceta++; if (c !== null) malas.push(nombre + ': capas sin receta'); }
      banco.borrar(lienzoP);
      PP.dibujarElevada(g, pz, 400, 200, { elev: 0.6, angulo: 0.2, escala: 0.8 });
      if (banco.dibujos(lienzoP).length < 1) malas.push(nombre + ': levantada no dibuja');
    } catch (e) { malas.push(nombre + ': ' + (e && e.stack || e)); }
  });
  t.ok(malas.length === 0, 'todo el catálogo se mide, saca capas y se dibuja levantado (' + grupos + ' grupos, ' + sueltas + ' sueltas, ' + sinReceta + ' sin receta)', malas.slice(0, 5));
  t.ok(grupos > 20 && sueltas > 20, 'el catálogo trae grupos y piezas sueltas', [grupos, sueltas]);
  PP.limpiar();

  /* ===== 3. Receta ===== */
  const forma = F.rect(40, 20);
  const p1 = PP.pieza({ forma, color: '#E07A3F', altura: 2 });
  t.ok(p1.receta && p1.receta.pts.length === 8 && p1.receta.dpr === 2 && p1.receta.grosor === 2 && p1.receta.color === '#E07A3F', 'la pieza guarda su receta con los puntos ya temblados', p1.receta && p1.receta.pts.length);
  const pr = PP.pieza({ forma, color: '#E07A3F', altura: 2, recto: true, grosor: 2 });
  t.ok(pr.receta.pts === forma && pr.receta.minX === -20 && pr.receta.maxY === 10, 'una pieza recta guarda sus puntos tal cual y su caja');
  t.igual([p1.ox, p1.ancho, p1.altura, Object.keys(pr).sort()], [p1.ox, p1.ancho, 2, ['alto', 'altura', 'ancho', 'lienzo', 'ox', 'oy', 'receta']], 'la pieza trae lo de siempre más la receta');
  let tiro = false; try { PP.pieza({ forma, altura: 2 }); } catch (e) { tiro = true; }
  t.ok(tiro, 'una pieza sin color sigue fallando como antes (no se guarda a medias)');

  /* ===== 4. Capas de una pieza ===== */
  const hacerEstrella = () => PP.pieza({ forma: F.estrella(36), color: '#E9B44C', altura: 3, carton: true, encima: gg => { gg.fillStyle = '#fff'; gg.fillRect(-5, -5, 10, 10); } });
  const desde = b.log.length, pe = hacerEstrella(), trazaPieza = deLienzo(b.log.slice(desde), pe.lienzo);
  const ce = PP.capas(pe);
  t.ok(ce && ce.cara && ce.sombra && ce.cara !== ce.sombra, 'PP.capas devuelve cara y sombra');
  t.igual([ce.cara.width, ce.cara.height, ce.sombra.width, ce.sombra.height], [pe.lienzo.width, pe.lienzo.height, pe.lienzo.width, pe.lienzo.height], 'las dos capas miden lo mismo que el lienzo de la pieza');
  t.ok(PP.capas(pe) === ce, 'las capas se hacen una vez y quedan guardadas en la pieza');
  /* La cara es la pieza sin sus tres sombras: lo mismo que pidió PP.pieza después del tercer restore. */
  const sinId = (lineas, c) => lineas.map(l => l.slice(('C' + c.__id).length));
  const tp = sinId(trazaPieza, pe.lienzo), tc = sinId(deLienzo(b.log, ce.cara), ce.cara), ts = sinId(deLienzo(b.log, ce.sombra), ce.sombra);
  let corte = -1, vistos = 0;
  tp.forEach((l, i) => { if (corte < 0 && l === '.restore()' && ++vistos === 3) corte = i; });
  t.igual(tc, [tp[0]].concat(tp.slice(corte + 1)), 'la capa cara repite la pieza sin las sombras, con el mismo origen');
  t.ok(tp[0].startsWith('.setTransform(') && !tc.some(l => /shadow/.test(l)), 'la cara no lleva ninguna sombra');
  t.igual(ts.filter(l => l === '.fill()').length, 1, 'la capa sombra es una sola pasada');
  t.ok(ts.includes('.shadowColor="rgba(42,30,20,1)"') && ts.some(l => /^\.shadowBlur=/.test(l)) && ts[0] === tp[0] && !ts.some(l => /drawImage|stroke/.test(l)), 'la sombra es la silueta difuminada en el color de sombra, con el mismo origen', ts.slice(0, 6));
  t.ok(PP.capas(null) === null && PP.capas({ lienzo: pe.lienzo, ox: 0, oy: 0, ancho: 10, alto: 10 }) === null, 'sin pieza o sin receta, PP.capas devuelve null');
  const numero = C.numero({ valor: 42 });
  t.ok(numero.lienzo && !numero.receta && PP.capas(numero) === null, 'un número del catálogo (sin receta) no tiene capas');

  /* ===== 5. Capas de un grupo ===== */
  const casa = C.muneco();
  t.ok(casa.partes && casa.partes.length > 1, 'C.muneco() es un grupo de varias partes', casa.partes && casa.partes.length);
  const cc = PP.capas(casa);
  t.ok(cc && cc.cara && cc.sombra && cc.ancho > 0 && cc.alto > 0, 'PP.capas de un grupo devuelve cara, sombra y su caja');
  const dc = banco.dibujos(cc.cara), nCasa = casa.partes.length;
  const trazaSombra = deLienzo(b.log, cc.sombra);
  t.igual([trazaSombra.filter(l => /\.fill\(\)$/.test(l)).length, banco.dibujos(cc.sombra).length], [nCasa, 0], 'la sombra del grupo junta una silueta por parte, trazada directo (sin lienzos de paso)');
  t.ok(trazaSombra.some(l => /shadowColor="rgba\(42,30,20,1\)"/.test(l)), 'en el color de sombra');
  t.igual(dc.length, nCasa * 2 - 1, 'la cara del grupo lleva cada cara y, debajo, la pieza con sombras de todas menos la primera');
  const mismaTalla = (img, p) => img !== p.lienzo && img.width === p.lienzo.width && img.height === p.lienzo.height;
  t.ok(mismaTalla(dc[0].img, casa.partes[0][0]) && dc[1].img === casa.partes[1][0].lienzo && mismaTalla(dc[2].img, casa.partes[1][0]), 'en orden: cara, pieza con sombras, cara');
  t.ok(casa.partes.every(q => !q[0]._capas), 'sacar las capas de un grupo no deja capas guardadas en sus partes');
  t.ok(casa._capas === undefined && !Object.keys(casa).some(k => casa[k] === cc), 'ni en el grupo: se guardan por contenido');
  t.ok(PP.capas(C.muneco()) === cc, 'otro grupo igual (las mismas piezas en los mismos sitios) comparte las mismas capas');
  /* Una parte que ya tenía capas presta su cara. */
  const conCapas = PP.pieza({ forma: F.rect(30, 30), color: '#3F7CC2' }), cCon = PP.capas(conCapas);
  const cPresta = PP.capas({ partes: [[conCapas, 0, 0], [p1, 20, 0]] });
  t.ok(banco.dibujos(cPresta.cara)[0].img === cCon.cara && !p1._capas, 'una parte que ya tenía capas presta su cara, y la que no, sigue sin ellas');
  const atop = deLienzo(b.log, cc.cara).filter(l => /globalCompositeOperation="source-atop"/.test(l)).length;
  t.igual(atop, nCasa - 1, 'las sombras entre partes solo caen sobre las partes de abajo (source-atop)');
  /* Cada parte queda en el mismo sitio que al dibujar el grupo. */
  const q1 = casa.partes[1], d1 = dc[2], esq = banco.punto(d1, d1.x, d1.y), dprCasa = cc.cara.width / cc.ancho;
  t.cerca(esq[0] / dprCasa - cc.ox, q1[1] - q1[0].ox, 'una parte cae en su sitio dentro de la capa (x)', 0.01);
  t.cerca(esq[1] / dprCasa - cc.oy, q1[2] - q1[0].oy, 'y en y', 0.01);
  t.ok(PP.capas(casa) === cc, 'las capas del grupo también quedan guardadas');
  const gruposAntes = PP.memoria().grupos, cc2 = PP.capas(casa, { rehacer: true });
  t.ok(cc2 !== cc && cc2.cara !== cc.cara && PP.capas(casa) === cc2 && PP.memoria().grupos === gruposAntes, 'con rehacer se vuelven a hacer (y reemplazan a las de antes en la cuenta)');
  /* (los lienzos del banco sí son circulares por su contexto falso; en un navegador se vuelven {}) */
  const sinLienzos = (k, v) => v && v.getContext ? {} : v;
  let circular = null; try { JSON.stringify(casa, sinLienzos); JSON.stringify(pe, sinLienzos); } catch (e) { circular = e; }
  t.ok(!circular, 'una pieza o un grupo con capas se puede seguir pasando por JSON.stringify (sin referencias circulares)', circular && circular.message);
  t.ok(PP.capas({ partes: [] }) === null && PP.capas({ partes: [[{ dibujar() {} }, 0, 0]] }) === null, 'un grupo vacío o de piezas sin lienzo no tiene capas');
  /* Un grupo enorme baja la resolución de sus capas en vez de pedir un lienzo gigante. */
  const grande = { partes: [[PP.pieza({ forma: F.rect(3000, 1500), color: '#9AD0E8', recto: true }), 0, 0], [p1, 100, 100]] };
  const cg = PP.capas(grande);
  t.ok(cg && cg.cara.width * cg.cara.height <= 2048 * 2048 * 1.01 && Math.abs(cg.ancho - (3000 + 2 * 28)) < 2, 'las capas de un grupo enorme no pasan de 2048 × 2048 píxeles', cg && [cg.cara.width, cg.cara.height, cg.ancho]);
  /* Un grupo con una parte sin receta. */
  const mixto = { partes: [[p1, 0, 0], [numero, 10, 0]] };
  const cm = PP.capas(mixto);
  t.ok(cm && banco.dibujos(cm.cara).some(d => d.img === numero.lienzo) && banco.dibujos(cm.sombra).some(d => d.img === numero.lienzo), 'una parte sin receta entra al grupo como está, y su sombra sale de su silueta');

  /* ===== 6. dibujarElevada ===== */
  const nuevo = () => { banco.borrar(lienzoP); return banco.dibujos(lienzoP); };
  const centroDe = d => banco.punto(d, d.x + d.w / 2, d.y + d.h / 2);
  const anchoDe = d => Math.hypot(d.m[0], d.m[1]) * d.w;
  const pd = PP.pieza({ forma: F.rect(60, 40), color: '#3F7CC2', altura: 2 });
  /* elev 0: lo mismo que PP.dibujar */
  let d = nuevo(); PP.dibujar(g, pd, 100, 80);
  const ref0 = JSON.stringify([d[0].x, d[0].y, d[0].w, d[0].h, d[0].m, d[0].alfa]), llam0 = banco.llamadas(lienzoP).map(l => l[0]).join();
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80);
  t.ok(d.length === 1 && d[0].img === pd.lienzo && JSON.stringify([d[0].x, d[0].y, d[0].w, d[0].h, d[0].m, d[0].alfa]) === ref0 && banco.llamadas(lienzoP).map(l => l[0]).join() === llam0, 'sin opciones dibuja exactamente lo mismo que PP.dibujar');
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80, { elev: 0, escala: 1, alfa: 1, angulo: 0 });
  t.ok(d.length === 1 && JSON.stringify([d[0].x, d[0].y, d[0].w, d[0].h, d[0].m, d[0].alfa]) === ref0, 'con elev 0 también');
  d = nuevo(); PP.dibujar(g, pd, 100, 80, 0.7);
  const refG = [banco.punto(d[0], d[0].x, d[0].y), banco.punto(d[0], d[0].x + d[0].w, d[0].y + d[0].h)], llamG = banco.llamadas(lienzoP).map(l => l[0]).join();
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80, { angulo: 0.7 });
  t.igual([banco.punto(d[0], d[0].x, d[0].y), banco.punto(d[0], d[0].x + d[0].w, d[0].y + d[0].h)], refG, 'girada y posada cae donde la pone PP.dibujar');
  t.igual(banco.llamadas(lienzoP).map(l => l[0]).join(), llamG, 'y con las mismas llamadas');
  /* escala y alfa */
  g.globalAlpha = 0.8;
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80, { escala: 2, alfa: 0.5 });
  t.ok(d.length === 1 && Math.abs(d[0].x - (100 - pd.ox * 2)) < 1e-9 && Math.abs(d[0].w - pd.ancho * 2) < 1e-9 && Math.abs(d[0].alfa - 0.4) < 1e-9, 'escala 2 y alfa 0,5: crece desde su origen y multiplica la transparencia que ya había', d[0]);
  t.cerca(g.globalAlpha, 0.8, 'y deja la transparencia como estaba', 1e-9);
  g.globalAlpha = 1;
  t.ok(!banco.llamadas(lienzoP).some(l => l[0] === 'save'), 'sin giro no guarda ni restaura el contexto');
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80, { escalaX: -1, escalaY: 0.5 });
  let e0 = banco.punto(d[0], d[0].x + pd.ox, d[0].y + pd.oy), e1 = banco.punto(d[0], d[0].x + pd.ox + 10, d[0].y + pd.oy + 10);
  t.igual([e0, e1], [[100, 80], [90, 85]], 'escalaX negativa voltea la pieza alrededor de su origen');
  d = nuevo(); PP.dibujarElevada(g, pd, 100, 80, { alfa: 0 }); PP.dibujarElevada(g, pd, 100, 80, { escalaX: 0 }); PP.dibujarElevada(g, pd, 100, 80, { escala: 0, elev: 1 });
  t.igual(d.length, 0, 'con alfa 0 o escala 0 no dibuja nada');
  /* elev 0,5 y 1 */
  const cpd = PP.capas(pd);
  function levantada(o) {
    const dd = nuevo(); PP.dibujarElevada(g, pd, 100, 80, o);
    return dd.slice();
  }
  const m5 = levantada({ elev: 0.5 }), m10 = levantada({ elev: 1 });
  t.ok(m5.length === 2 && m5[0].img === cpd.sombra && m5[1].img === cpd.cara, 'levantada son dos copias: primero la sombra y después la cara', m5.length);
  t.ok(m10.length === 2 && m10[0].img === cpd.sombra && m10[1].img === cpd.cara, 'también en elev 1');
  const base = [100 + pd.ancho / 2 - pd.ox, 80 + pd.alto / 2 - pd.oy];
  const s5 = centroDe(m5[0]), c5 = centroDe(m5[1]), s10 = centroDe(m10[0]), c10 = centroDe(m10[1]);
  t.ok(s5[0] > base[0] + 5 && s5[1] > base[1] + 10 && s5[1] - base[1] > s5[0] - base[0], 'la sombra cae abajo a la derecha (más abajo que a la derecha)', [s5, base]);
  t.ok(s10[0] > s5[0] + 5 && s10[1] > s5[1] + 8, 'con más elevación la sombra se aleja más', [s5, s10]);
  t.ok(anchoDe(m10[0]) > anchoDe(m5[0]) && anchoDe(m5[0]) > pd.ancho, 'y se agranda', [anchoDe(m5[0]), anchoDe(m10[0])]);
  t.ok(m10[0].alfa < m5[0].alfa && m5[0].alfa < 0.5 && m10[0].alfa > 0.15, 'y se aclara', [m5[0].alfa, m10[0].alfa]);
  t.ok(c5[1] < base[1] && c10[1] < c5[1] && base[1] - c10[1] <= 8, 'la cara sube un poco', [c5, c10]);
  t.cerca(anchoDe(m10[1]) / pd.ancho, 1.05, 'la cara crece 5 % en elev 1', 1e-9);
  t.cerca(anchoDe(m5[1]) / pd.ancho, 1.025, 'y la mitad en elev 0,5', 1e-9);
  t.ok(m5[1].alfa === 1 && m10[1].alfa === 1 && g.globalAlpha === 1, 'la cara va opaca y la transparencia queda como estaba');
  const m20 = levantada({ elev: 2 });
  t.igual([m20[0].x, m20[0].w, m20[1].y], [m10[0].x, m10[0].w, m10[1].y], 'elev mayor que 1 se queda en 1');
  const mNeg = levantada({ elev: -1 });
  t.ok(mNeg.length === 1 && mNeg[0].img === pd.lienzo, 'elev negativa es posada');
  /* Al despegar: la pieza posada se funde con la levantada (sin salto). */
  const m1 = levantada({ elev: 0.05 });
  t.ok(m1.length === 3 && m1[0].img === pd.lienzo && m1[1].img === cpd.sombra && m1[2].img === cpd.cara, 'al despegar van la pieza posada, la sombra y la cara', m1.length);
  t.ok(m1[0].alfa > 0.75 && m1[1].alfa < 0.12 && m1[2].alfa === 1, 'casi posada: la pieza posada casi entera y la sombra levantada apenas', [m1[0].alfa, m1[1].alfa]);
  const m001 = levantada({ elev: 0.0001 });
  t.ok(m001[0].alfa > 0.999 && m001[1].alfa < 0.001 && Math.abs(centroDe(m001[2])[1] - base[1]) < 0.01, 'en el límite coincide con la pieza posada');
  t.igual(levantada({ elev: 0.25 }).length, 2, 'desde 0,25 ya no queda la pieza posada');
  /* Con giro, la sombra sigue cayendo abajo a la derecha de la pantalla. */
  const mg = levantada({ elev: 1, angulo: Math.PI / 2, escala: 2 });
  const sg = centroDe(mg[0]), cgi = centroDe(mg[1]);
  t.ok(mg.length === 2 && sg[0] - cgi[0] > 20 && sg[1] - cgi[1] > 40, 'girada 90°, la sombra sigue abajo a la derecha, y más lejos con escala 2', [sg, cgi]);
  t.cerca((sg[0] - cgi[0]) / (s10[0] - c10[0]), 2, 'el corrimiento de la sombra crece con la escala', 0.2);
  /* Camino por cuadro: nada pesado. */
  const pesadas = banco.llamadas(lienzoP).map(l => l[0]).filter(n => !/^(save|restore|translate|rotate|scale|drawImage)$/.test(n));
  t.igual(pesadas, [], 'levantada solo usa drawImage y transformaciones');
  const antesLog = b.log.length; levantada({ elev: 0.7, angulo: 0.3, alfa: 0.5 });
  const props = b.log.slice(antesLog).filter(l => /=/.test(l) && !/\(/.test(l.split('=')[0])).map(l => l.split('.')[1].split('=')[0]);
  t.ok(props.length > 0 && props.every(n => n === 'globalAlpha'), 'y la única propiedad que toca es globalAlpha', props);
  /* --- Lo que encontró la revisión del 1 dic 2026 (cada bloque falla sin su arreglo) --- */
  const cerca = (a, b2, m) => Math.abs(a - b2) <= (m === undefined ? 1e-9 : m);
  /* alfa mayor que 1 vale 1: el Canvas de verdad ignora un globalAlpha así y la cara saldría con el alfa de la sombra. */
  const mA = levantada({ elev: 0.5, alfa: 1.3 }), mA1 = levantada({ elev: 1, alfa: 1.02 });
  t.ok(mA.length === 2 && mA[1].alfa === 1 && cerca(mA[0].alfa, m5[0].alfa) && mA1[1].alfa === 1, 'levantada con alfa mayor que 1 se ve igual que con alfa 1', [mA.map(x => x.alfa), mA1.map(x => x.alfa)]);
  const mAp = levantada({ alfa: 7 });
  t.ok(mAp.length === 1 && mAp[0].alfa === 1 && g.globalAlpha === 1, 'posada también');
  /* Una pieza con el origen en una esquina: crecer no corre su centro, ni el de la sombra. */
  const esquina = PP.pieza({ forma: [[0, 0], [100, 0], [100, 30], [0, 30]], color: '#3F7CC2', recto: true, altura: 2 });
  const cEsq = PP.capas(esquina);
  d = nuevo(); PP.dibujarElevada(g, esquina, 200, 100, { elev: 1 });
  const ceS = centroDe(d[0]), ceC = centroDe(d[1]);
  t.ok(d.length === 2 && d[1].img === cEsq.cara && cerca(ceC[0], 250 - 2, 1e-6) && cerca(ceC[1], 115 - 6, 1e-6), 'la cara crece desde el centro del dibujo aunque el origen esté en una esquina', ceC);
  t.ok(cerca(ceS[0], 250 + 18, 1e-6) && cerca(ceS[1], 115 + 30, 1e-6), 'y la sombra también', ceS);
  PP.ajustes.sombrasVivas = false;
  d = nuevo(); PP.dibujarElevada(g, esquina, 200, 100, { elev: 1 });
  const ceF = centroDe(d[0]);
  t.ok(d.length === 1 && cerca(ceF[0], 248, 1e-6) && cerca(ceF[1], 109, 1e-6), 'sin sombras vivas, igual', ceF);
  PP.ajustes.sombrasVivas = true;
  /* Levantada y translúcida, sobre una transparencia que ya había. */
  g.globalAlpha = 0.5;
  d = nuevo(); PP.dibujarElevada(g, esquina, 200, 100, { elev: 0.5, alfa: 0.5 });
  t.ok(d.length === 2 && cerca(d[1].alfa, 0.25) && cerca(d[0].alfa, 0.25 * (0.46 - 0.1)) && cerca(g.globalAlpha, 0.5), 'levantada con alfa 0,5 sobre 0,5: la cara al 25 %, la sombra en proporción, y deja la transparencia como estaba', d.map(x => x.alfa));
  g.globalAlpha = 1;
  /* Levantada, girada, en espejo y aplastada: cada eje con su escala. */
  const angE = 0.5, cosE = Math.cos(angE), sinE = Math.sin(angE);
  d = nuevo(); PP.dibujarElevada(g, esquina, 200, 100, { elev: 1, angulo: angE, escalaX: -1, escalaY: 0.5 });
  const pto = (x, dx, dy) => banco.punto(x, x.x + x.w / 2 + dx, x.y + x.h / 2 + dy);
  const cG = pto(d[1], 0, 0), cGx = pto(d[1], 10, 0), cGy = pto(d[1], 0, 10);
  /* el centro (50, 15) pasa por la escala (-1, 0,5) y el giro; después, 10 px del dibujo valen 10,5 a lo ancho (hacia atrás) y 5,25 a lo alto */
  const espC = [200 - 2 + cosE * -50 - sinE * 7.5, 100 - 6 + sinE * -50 + cosE * 7.5];
  t.ok(cerca(cG[0], espC[0], 1e-6) && cerca(cG[1], espC[1], 1e-6), 'levantada con giro, espejo y escalas distintas: el centro cae donde debe', [cG, espC]);
  t.ok(cerca(cGx[0] - cG[0], -10.5 * cosE, 1e-6) && cerca(cGx[1] - cG[1], -10.5 * sinE, 1e-6) && cerca(cGy[0] - cG[0], -5.25 * sinE, 1e-6) && cerca(cGy[1] - cG[1], 5.25 * cosE, 1e-6),
    'y cada eje lleva su escala (x en espejo, y a la mitad)', [cGx, cGy]);
  const sG = pto(d[0], 0, 0), sGx = pto(d[0], 10, 0);
  t.ok(sG[0] > cG[0] + 10 && sG[1] > cG[1] + 20 && cerca(sGx[0] - sG[0], -10.8 * cosE, 1e-6) && cerca(sGx[1] - sG[1], -10.8 * sinE, 1e-6), 'la sombra va con la misma transformación, abajo a la derecha', [sG, sGx]);
  /* El fundido al despegar, en números. */
  const mf = levantada({ elev: 0.12 });
  t.ok(mf.length === 3 && cerca(mf[0].alfa, 0.52) && cerca(mf[1].alfa, 0.48 * (0.46 - 0.024)) && mf[2].alfa === 1, 'en elev 0,12 la pieza posada va al 52 % y la sombra levantada al 48 % de la suya', mf.map(x => x.alfa));
  /* Translúcida al despegar: la posada y la cara juntas dan justo su alfa, sin salto. */
  const junta = dd => 1 - (1 - dd[0].alfa) * (1 - dd[2].alfa);
  const mt0 = levantada({ elev: 0.0001, alfa: 0.5 }), mt1 = levantada({ elev: 0.12, alfa: 0.5 }), mt2 = levantada({ elev: 0.24, alfa: 0.5 });
  t.ok(cerca(junta(mt0), 0.5) && cerca(junta(mt1), 0.5) && cerca(junta(mt2), 0.5), 'con alfa 0,5, al despegar la pieza posada y la cara suman siempre 50 %', [junta(mt0), junta(mt1), junta(mt2)]);
  t.ok(mt0[2].alfa < 0.001 && cerca(mt0[0].alfa, 0.5, 0.001) && mt2[2].alfa > 0.45, 'empieza toda en la posada y termina casi toda en la cara', [mt0.map(x => x.alfa), mt2.map(x => x.alfa)]);
  t.igual(levantada({ elev: 0.3, alfa: 0.5 }).map(x => Math.round(x.alfa * 1000)), [Math.round(0.5 * (0.46 - 0.06) * 1000), 500], 'y pasado el fundido, la cara va a su alfa');

  /* Grupo: aplanado cuando está posado (una copia), y por partes si se apaga.
     (Las capas del grupo enorme de arriba ya ocupan media memoria, y con la memoria a medias no se aplana:
     para estas pruebas se sube el tope; la regla de la memoria se prueba en la sección 9.) */
  PP.ajustes.memoriaMax = 512 * 1024 * 1024;
  const esquinas =x => banco.punto(x, x.x, x.y).concat(banco.punto(x, x.x + x.w, x.y + x.h));
  /* Dónde cae en pantalla cada parte: si lo copiado es un aplanado, se mira dentro. */
  function partesEnPantalla(lista, grupo) {
    const out = [];
    lista.forEach(D => {
      if (grupo.partes.some(q => q[0] && q[0].lienzo === D.img)) { out.push([D.img.__id].concat(esquinas(D))); return; }
      banco.dibujos(D.img).forEach(x => {
        const e4 = esquinas(x), kx = D.w / D.img.width, ky = D.h / D.img.height;
        out.push([x.img.__id].concat(banco.punto(D, D.x + e4[0] * kx, D.y + e4[1] * ky), banco.punto(D, D.x + e4[2] * kx, D.y + e4[3] * ky)));
      });
    });
    return out;
  }
  const igualLista = (a, r) => a.length === r.length && a.every((f, i) => f[0] === r[i][0] && f.slice(1).every((v, j) => Math.abs(v - r[i][j + 1]) < 1e-6));
  const casa2 = C.muneco();
  d = nuevo(); casa2.dibujar(g, 300, 200);
  const refCasa = d.map(x => [x.img.__id].concat(esquinas(x)));
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0 });
  t.ok(d.length === 1 && !casa2.partes.some(q => q[0].lienzo === d[0].img), 'un grupo posado de tres partes o más se copia de una vez (aplanado)', d.length);
  const plano = d[0].img;
  t.ok(igualLista(partesEnPantalla(d, casa2), refCasa), 'y cada parte queda donde la pone su propio dibujar(), en el mismo orden', partesEnPantalla(d, casa2).slice(0, 2));
  d = nuevo(); PP.dibujarElevada(g, C.muneco(), 300, 200); PP.dibujarElevada(g, casa2, 10, 10);
  t.ok(d.length === 2 && d[0].img === plano && d[1].img === plano && banco.dibujos(plano).length === casa2.partes.length, 'el aplanado se hace una vez y lo comparten los grupos iguales');
  PP.ajustes.aplanar = false;
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0 });
  t.igual(d.map(x => [x.img.__id].concat(esquinas(x))), refCasa, 'con PP.ajustes.aplanar en false se dibuja parte por parte, igual que con su propio dibujar()');
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { angulo: 0.7, escalaX: -1, escalaY: 0.5, alfa: 0.5 });
  const refGiro = d.map(x => [x.img.__id].concat(esquinas(x)));
  delete PP.ajustes.aplanar;
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { angulo: 0.7, escalaX: -1, escalaY: 0.5, alfa: 0.5 });
  t.ok(d.length === 1 && d[0].img === plano && d[0].alfa === 0.5 && igualLista(partesEnPantalla(d, casa2), refGiro), 'girado, en espejo y translúcido, el aplanado cae donde caían las partes', d.length);
  const arbol2 = C.arbol();
  d = nuevo(); PP.dibujarElevada(g, arbol2, 300, 200);
  t.ok(arbol2.partes.length === 2 && d.length === 2 && d.every((x, i) => x.img === arbol2.partes[i][0].lienzo), 'un grupo de dos partes no se aplana');
  const chica = () => PP.pieza({ forma: F.rect(20, 20), color: '#4FA38A', recto: true });
  const disperso = { partes: [[chica(), 0, 0], [chica(), 300, 0], [chica(), 600, 0]] };
  d = nuevo(); PP.dibujarElevada(g, disperso, 50, 50); PP.dibujarElevada(g, disperso, 50, 50);
  t.igual(d.length, 6, 'un grupo disperso (su caja copia más píxeles que sus partes) tampoco');
  /* Levantado */
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0.5 });
  const ccasa = PP.capas(casa2);
  t.ok(d.length === 2 && d[0].img === ccasa.sombra && d[1].img === ccasa.cara, 'un grupo levantado son dos copias: una sola sombra y, encima, todas las caras', d.length);
  const cs = centroDe(d[0]), cf = centroDe(d[1]);
  t.ok(cs[0] > cf[0] && cs[1] > cf[1] && d[0].alfa < 0.5, 'con la sombra abajo a la derecha');
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0.1 });
  t.ok(d.length === 3 && d[0].img === plano && d[1].img === ccasa.sombra && d[2].img === ccasa.cara, 'al despegar, lo posado del grupo es su aplanado');
  /* Las partes cambian: se nota sola, sin rehacer. */
  casa2.partes.push([p1, 0, -200]);
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0.5 });
  const ccasa3 = PP.capas(casa2);
  t.ok(ccasa3 !== ccasa && ccasa3.n === casa2.partes.length && d[1].img === ccasa3.cara, 'si al grupo se le suma una parte, sus capas se rehacen solas');
  casa2.partes[casa2.partes.length - 1][1] = 40;
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200, { elev: 0.5 });
  const ccasa4 = PP.capas(casa2);
  t.ok(ccasa4 !== ccasa3 && d[1].img === ccasa4.cara && ccasa4.ancho === ccasa3.ancho, 'y si una parte se mueve en su sitio (misma cantidad de partes), también');
  d = nuevo(); PP.dibujarElevada(g, casa2, 300, 200);
  t.ok(d.length === 1 && d[0].img !== plano && banco.dibujos(d[0].img).length === casa2.partes.length, 'el aplanado también sigue al contenido');
  t.ok(PP.capas(C.muneco()) === ccasa, 'las capas del muñeco sin cambios siguen ahí para los demás');
  /* Un grupo que cambia en cada cuadro se está animando: va parte por parte, sin fabricar lienzos por cuadro. */
  const vivo = { partes: [[chica(), 0, 0], [chica(), 10, 0], [chica(), 20, 0]] };
  const lienzosAntes = b.log.filter(l => /\.setTransform\(/.test(l)).length;
  let porCuadro = [];
  for (let k = 0; k < 12; k++) { vivo.partes[0][1] = k; d = nuevo(); PP.dibujarElevada(g, vivo, 100, 100); PP.dibujarElevada(g, vivo, 100, 200, { elev: 0.5 }); porCuadro.push(d.length); }
  t.igual(porCuadro.slice(3), [6, 6, 6, 6, 6, 6, 6, 6, 6], 'un grupo cuyas partes cambian en cada cuadro se dibuja parte por parte (posado y levantado)', porCuadro);
  for (let k = 0; k < 40; k++) { d = nuevo(); PP.dibujarElevada(g, vivo, 100, 100); PP.dibujarElevada(g, vivo, 100, 200, { elev: 0.5 }); }
  t.igual(d.length, 3, 'y cuando se queda quieto un rato vuelve a aplanarse y a tener capas');
  void lienzosAntes;
  /* sombrasVivas apagado */
  PP.ajustes.sombrasVivas = false;
  const pf = PP.pieza({ forma: F.rect(60, 40), color: '#3F7CC2', altura: 2 });
  d = nuevo(); PP.dibujarElevada(g, pf, 100, 80, { elev: 1 });
  t.ok(d.length === 1 && d[0].img === pf.lienzo && !pf._capas, 'sin sombras vivas se copia la pieza ya dibujada y no se hacen capas');
  const cfv = centroDe(d[0]);
  t.ok(Math.abs(cfv[0] - c10[0]) < 1e-6 && Math.abs(cfv[1] - c10[1]) < 1e-6 && Math.abs(anchoDe(d[0]) / pf.ancho - 1.05) < 1e-9, 'desplazada y crecida igual que la cara', [cfv, c10]);
  const casa3 = C.muneco(), gruposSin = PP.memoria().grupos;
  d = nuevo(); PP.dibujarElevada(g, casa3, 300, 200, { elev: 0.5 });
  t.ok(d.length === 1 && d[0].img === plano && PP.memoria().grupos === gruposSin, 'un grupo sin sombras vivas copia su aplanado, desplazado, y no hace capas', d.length);
  PP.ajustes.aplanar = false;
  d = nuevo(); PP.dibujarElevada(g, casa3, 300, 200, { elev: 0.5 });
  t.ok(d.length === casa3.partes.length && d.every((x, i) => x.img === casa3.partes[i][0].lienzo), 'y sin aplanar, copia sus partes, en orden');
  delete PP.ajustes.aplanar;
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 0.5 });
  t.ok(d.length === 1 && d[0].img === numero.lienzo && !numero._sv, 'una pieza sin receta, sin sombras vivas, se levanta copiando su dibujo');
  PP.ajustes.sombrasVivas = true;
  /* Una pieza sin receta (un número de letra) suelta: sombra viva sacada de su silueta. */
  const memNum = PP.memoria().bytes;
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 1 });
  t.ok(d.length === 2 && d[1].img === numero.lienzo && d[0].img !== numero.lienzo && d[0].img.width === numero.lienzo.width, 'un número suelto se levanta con sombra viva: la sombra y, encima, su dibujo', d.length);
  const sombraNum = d[0].img, cN = centroDe(d[1]), sN = centroDe(d[0]);
  t.ok(sN[0] - cN[0] > 15 && sN[1] - cN[1] > 25 && d[0].alfa < 0.3 && d[1].alfa === 1, 'la sombra del número cae abajo a la derecha y más clara', [sN, cN, d[0].alfa]);
  t.ok(banco.dibujos(sombraNum).length === 1 && banco.dibujos(sombraNum)[0].img === numero.lienzo && deLienzo(b.log, sombraNum).some(l => /shadowColor="rgba\(42,30,20,1\)"/.test(l)), 'esa sombra sale de la silueta de su propio lienzo');
  t.igual(PP.memoria().bytes - memNum, sombraNum.width * sombraNum.height * 4, 'y entra a la cuenta de memoria');
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 0.5 }); PP.dibujarElevada(g, numero, 100, 80, { elev: 1 });
  t.ok(d.length === 4 && d[0].img === sombraNum && d[2].img === sombraNum, 'la sombra del número se hace una sola vez');
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 0.05, alfa: 0.5 });
  t.ok(d.length === 2 && d[1].img === numero.lienzo && d[1].alfa === 0.5, 'al despegar no se copia dos veces su dibujo', d.map(x => x.alfa));
  t.ok(PP.capas(numero) === null, 'y PP.capas sigue devolviendo null para una pieza sin receta');
  let rompio = null;
  try {
    d = nuevo();
    PP.dibujarElevada(null, pd, 0, 0, { elev: 1 }); PP.dibujarElevada(g, null, 0, 0); PP.dibujarElevada(g, { dibujar() {} }, 0, 0, { elev: 1 });
    PP.dibujarElevada(g, { partes: [] }, 0, 0, { elev: 1 }); PP.dibujarElevada(g, { partes: [[{ dibujar() {} }, 0, 0], [null, 0, 0]] }, 0, 0, { elev: 0.5 });
  } catch (e) { rompio = e; }
  t.ok(!rompio && d.length === 0, 'sin contexto, sin pieza o con piezas vacías no dibuja ni lanza error', rompio && rompio.stack);

  PP.ajustes.memoriaMax = 96 * 1024 * 1024;

  /* ===== 7. Medida ===== */
  t.igual(PP.medida(pr), { w: 40, h: 20, cx: 0, cy: 0 }, 'medida de una pieza recta: su caja sin sombras');
  const corrida = PP.pieza({ forma: [[0, 0], [100, 0], [100, 30], [0, 30]], color: '#fff', recto: true, altura: 4 });
  t.igual(PP.medida(corrida), { w: 100, h: 30, cx: 50, cy: 15 }, 'el centro se mide desde el origen de la forma');
  t.igual(PP.medida({ partes: [[pr, -50, 0], [pr, 50, 10]] }), { w: 140, h: 30, cx: 0, cy: 5 }, 'medida de un grupo: la caja de todas sus partes');
  t.igual(PP.medida({ tam: { w: 30, h: 12 }, partes: [[pr, 0, 0]] }), { w: 30, h: 12, cx: 0, cy: 0 }, 'si el objeto trae .tam, manda .tam');
  t.igual([PP.medida(null), PP.medida({ dibujar() {} }), PP.medida({ partes: [] })].map(m => [m.w, m.h, m.cx, m.cy]), [[1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0]], 'sin nada que medir devuelve 1 × 1');
  const mCasa = PP.medida(C.casa());
  t.ok(mCasa.w > 50 && mCasa.h > 50, 'la casa del catálogo mide algo razonable', mCasa);
  /* La caja no depende del canto: cartón (4), hoja (1) o un canto gordo miden lo mismo que la cartulina. */
  const recta = o => PP.medida(PP.pieza(Object.assign({ forma: F.rect(80, 40), color: '#C9A570', recto: true }, o)));
  t.igual([recta({}), recta({ carton: true }), recta({ grosor: 1 }), recta({ grosor: 6, altura: 5 })].map(m => [m.w, m.h, m.cx, m.cy]), [[80, 40, 0, 0], [80, 40, 0, 0], [80, 40, 0, 0], [80, 40, 0, 0]],
    'la medida de una pieza con receta es la caja de su cara, sea cual sea el canto');
  const pCarton = PP.pieza({ forma: F.rect(80, 40), color: '#C9A570', recto: true, carton: true });
  t.igual(PP.medida({ partes: [[pCarton, 0, 0], [pr, 100, 0]] }), { w: 160, h: 40, cx: 40, cy: 0 }, 'también dentro de un grupo');
  const sinRecetaM = PP.medida({ lienzo: pr.lienzo, ox: pr.ox, oy: pr.oy, ancho: pr.ancho, alto: pr.alto });
  t.igual([sinRecetaM.w, sinRecetaM.h], [40, 20], 'sin receta se sigue quitando el margen de sombra de una pieza de altura 2');

  /* ===== 8. Precalentar ===== */
  let reloj = 0;
  Object.defineProperty(w, 'performance', { configurable: true, value: { now: () => reloj } });
  const hechas = [], avances = []; let fin = 0;
  const tarea = (n, ms) => () => { hechas.push(n); reloj += ms; };
  PP.precalentar([tarea(1, 5), tarea(2, 5), tarea(3, 5), tarea(4, 5), tarea(5, 5)], { alAvance: (h, tot) => avances.push([h, tot]), alTerminar: () => fin++ });
  t.igual(hechas.length, 0, 'precalentar no corre nada antes de devolver');
  PP.reloj.avanzar(16.67);
  t.igual(hechas, [1, 2], 'en un cuadro corre las que caben en 8 ms');
  PP.reloj.avanzar(16.67);
  t.igual([hechas.length, fin], [4, 0], 'en el siguiente, otra tanda');
  PP.reloj.avanzar(16.67);
  t.igual([hechas, avances, fin], [[1, 2, 3, 4, 5], [[2, 5], [4, 5], [5, 5]], 1], 'termina, avisa el avance por tanda y llama una vez a alTerminar');
  const sus = PP.reloj.suscritos(); PP.reloj.avanzar(50);
  t.ok(fin === 1 && hechas.length === 5, 'después de terminar no corre más');
  hechas.length = 0;
  PP.precalentar([tarea(1, 1), tarea(2, 1), tarea(3, 30), tarea(4, 1)], { presupuestoMs: 20 });
  PP.reloj.avanzar(16.67);
  t.igual(hechas, [1, 2, 3], 'presupuestoMs cambia el tamaño de la tanda');
  PP.reloj.avanzar(16.67);
  t.igual([hechas.length, PP.reloj.suscritos()], [4, sus], 'al terminar se quita del reloj');
  /* cancelar */
  hechas.length = 0; fin = 0;
  const pc = PP.precalentar([tarea(1, 9), tarea(2, 9), tarea(3, 9)], { alTerminar: () => fin++ });
  PP.reloj.avanzar(16.67); pc.cancelar(); PP.reloj.avanzar(100);
  t.igual([hechas, fin, PP.reloj.suscritos()], [[1], 0, sus], 'cancelar corta, no llama a alTerminar y se quita del reloj');
  /* una función que falla no tumba las demás */
  hechas.length = 0; fin = 0; const fallas = [];
  PP.precalentar([tarea(1, 1), () => { throw new Error('a propósito'); }, 'no soy función', tarea(4, 1)], { alError: (e, i) => fallas.push(i), alAvance: (h, tot) => avances.push([h, tot]), alTerminar: () => fin++ });
  PP.reloj.avanzar(16.67);
  t.igual([hechas, fallas, fin], [[1, 4], [1], 1], 'una función que falla avisa en alError y las demás siguen');
  /* cancelar desde dentro de una tarea, o desde alAvance, corta ahí mismo */
  hechas.length = 0; fin = 0; avances.length = 0;
  const pc2 = PP.precalentar([tarea(1, 1), () => { hechas.push(2); pc2.cancelar(); }, tarea(3, 1), tarea(4, 1)], { alAvance: (h, tot) => avances.push([h, tot]), alTerminar: () => fin++ });
  PP.reloj.avanzar(50);
  t.igual([hechas, avances, fin, PP.reloj.suscritos()], [[1, 2], [], 0, sus], 'cancelar desde dentro de una tarea corta la tanda: no corre más, no avisa avance ni llama a alTerminar');
  hechas.length = 0; fin = 0;
  const pc3 = PP.precalentar([tarea(1, 9), tarea(2, 9)], { alAvance: h => { if (h === 2) pc3.cancelar(); }, alTerminar: () => fin++ });
  PP.reloj.avanzar(50);
  t.igual([hechas, fin, PP.reloj.suscritos()], [[1, 2], 0, sus], 'cancelar desde alAvance, aunque sea en la última tanda, tampoco llama a alTerminar');
  /* un aviso que lanza no deja el precalentado a medias */
  hechas.length = 0; fin = 0; fallas.length = 0;
  PP.precalentar([tarea(1, 9), tarea(2, 9), tarea(3, 9)], { alAvance: h => { if (h === 1) throw new Error('avance a propósito'); }, alError: (e, i) => fallas.push([e.message, i]), alTerminar: () => { fin++; throw new Error('fin a propósito'); } });
  PP.reloj.avanzar(50);
  t.igual([hechas, fallas, fin, PP.reloj.suscritos()], [[1, 2, 3], [['avance a propósito', 1], ['fin a propósito', 3]], 1, sus], 'si alAvance o alTerminar lanzan, se avisa por alError y el precalentado sigue hasta el final');
  fin = 0; PP.precalentar([], { alTerminar: () => fin++ }); const antesFin = fin; PP.reloj.avanzar(16.67);
  t.igual([antesFin, fin], [0, 1], 'una lista vacía termina en el cuadro siguiente');
  fin = 0; PP.precalentar(null, { alTerminar: () => fin++ }); PP.precalentar([tarea(1, 1)]); PP.reloj.avanzar(16.67);
  t.igual(fin, 1, 'sin lista o sin opciones no revienta');
  /* piezas de verdad */
  PP.limpiar();
  PP.precalentar([() => C.casa(), () => C.arbol(), () => PP.capas(C.arbol())]); PP.reloj.avanzar(16.67);
  t.ok(PP.memoria().piezas === 3 && PP.memoria().grupos === 1, 'precalentar deja las piezas y las capas en la caché', PP.memoria());

  /* Sin reloj.js (el núcleo solo): usa setTimeout. */
  const solo = cargar([NUCLEO]);
  const orden = [];
  await new Promise(listo => {
    const guarda = setTimeout(listo, 2000);
    solo.PP.precalentar([() => orden.push('a'), () => orden.push('b')], { alTerminar: () => { orden.push('fin'); clearTimeout(guarda); listo(); } });
    orden.push('devuelve');
  });
  t.igual(orden, ['devuelve', 'a', 'b', 'fin'], 'sin reloj.js precalienta con setTimeout, también después de devolver');
  const cancelado = [];
  await new Promise(listo => {
    solo.PP.precalentar([() => cancelado.push(1)], { alTerminar: () => cancelado.push('fin') }).cancelar();
    setTimeout(listo, 60);
  });
  t.igual(cancelado, [], 'y cancelar también corta el setTimeout');
  /* Aquí nadie atrapa por fuera: si alAvance lanza y tanda no devuelve si sigue, el precalentado se queda colgado. */
  const colgado = []; let relojSolo = 0;
  Object.defineProperty(solo.w, 'performance', { configurable: true, value: { now: () => relojSolo } });
  const lento = n => () => { colgado.push(n); relojSolo += 9; };
  await new Promise(listo => {
    const guarda = setTimeout(listo, 1500);
    solo.PP.precalentar([lento(1), lento(2), lento(3)], { alAvance: h => { if (h === 1) throw new Error('avance a propósito'); }, alError: () => colgado.push('error'),
      alTerminar: () => { colgado.push('fin'); clearTimeout(guarda); listo(); } });
  });
  t.igual(colgado, [1, 'error', 2, 3, 'fin'], 'un alAvance que lanza no deja colgado el precalentado: sigue en la tanda siguiente y termina');
  t.ok(solo.errores.length === 0, 'y no deja errores sueltos en la ventana', solo.errores);
  solo.cerrar();

  /* ===== 9. Memoria ===== */
  PP.limpiar();
  t.igual(PP.memoria(), { piezas: 0, bytes: 0, grupos: 0 }, 'tras limpiar, la memoria está en cero');
  const hacer = (clave, lado) => PP.pieza({ forma: F.rect(lado || 100, lado || 100), color: '#E07A3F', recto: true, clave });
  const A = hacer('A'), uno = A.lienzo.width * A.lienzo.height * 4;
  t.igual(PP.memoria(), { piezas: 1, bytes: uno, grupos: 0 }, 'una pieza con clave cuenta ancho × alto × 4 de su lienzo');
  PP.pieza({ forma: F.rect(100, 100), color: '#E07A3F', recto: true });
  t.igual(PP.memoria().piezas, 1, 'una pieza sin clave no entra a la caché ni a la cuenta');
  PP.capas(A);
  t.igual(PP.memoria().bytes, uno * 3, 'las capas de una pieza guardada suman sus dos lienzos');
  PP.capas(A);
  t.igual(PP.memoria().bytes, uno * 3, 'pedirlas otra vez no suma');
  PP.limpiar();
  /* LRU: tope de 3,5 piezas; A se vuelve a pedir, así que la que sale es B. */
  PP.ajustes.memoriaMax = uno * 3.5;
  const A2 = hacer('A'), B = hacer('B'), Cc = hacer('C');
  t.ok(hacer('A') === A2, 'pedir una clave ya hecha devuelve la misma pieza');
  const D = hacer('D');
  t.igual(PP.memoria(), { piezas: 3, bytes: uno * 3, grupos: 0 }, 'al pasar el tope, la caché suelta hasta quedar por debajo');
  t.ok(hacer('A') === A2 && hacer('C') === Cc && hacer('D') === D, 'las usadas hace poco siguen en la caché');
  const B2 = hacer('B');
  t.ok(B2 !== B, 'la menos usada (B) se soltó: al pedirla se dibuja de nuevo');
  d = nuevo(); PP.dibujar(g, B, 10, 10); PP.dibujarElevada(g, B, 10, 10, { elev: 0.5 });
  t.ok(d.length === 3 && d[0].img === B.lienzo, 'una pieza soltada sigue sirviendo a quien ya la tiene (también levantada)');
  /* Tope más chico que una sola pieza: se queda la última. */
  PP.limpiar(); PP.ajustes.memoriaMax = 10;
  const X = hacer('X'), Y = hacer('Y');
  t.ok(PP.memoria().piezas === 1 && hacer('Y') === Y && X.lienzo, 'con un tope diminuto se queda solo la última pedida');
  /* Las capas de un grupo cuentan y se sueltan (el grupo las rehace si las vuelve a pedir). */
  PP.limpiar(); PP.ajustes.memoriaMax = 96 * 1024 * 1024;
  const grupoM = { partes: [[hacer('m1', 50), 0, 0], [hacer('m2', 50), 30, 30]] };
  const antesG = PP.memoria().bytes, capM = PP.capas(grupoM), conG = PP.memoria();
  t.ok(conG.grupos === 1 && conG.bytes > antesG + capM.cara.width * capM.cara.height * 8 - 1, 'las capas de un grupo entran a la cuenta', conG);
  PP.ajustes.memoriaMax = 1000; hacer('otra', 40);
  t.ok(PP.memoria().grupos === 0 && capM.cara, 'al soltarse, las capas del grupo salen de la cuenta (quien ya las tenía las conserva)');
  PP.ajustes.memoriaMax = 96 * 1024 * 1024;
  const capM2 = PP.capas(grupoM);
  t.ok(capM2 && capM2.cara && capM2 !== capM && PP.memoria().grupos === 1, 'y se rehacen cuando se vuelven a pedir');
  const otroG = { partes: [[hacer('m1', 50), 0, 0]] }, capOtro = PP.capas(otroG);
  PP.limpiar();
  t.ok(PP.memoria().bytes === 0 && PP.memoria().grupos === 0 && PP.capas(otroG) !== capOtro, 'PP.limpiar suelta también las capas de los grupos');

  /* --- Lo que encontró la revisión del 1 dic 2026 --- */
  /* La cuenta de capas es de la pieza que está en la caché, no de otra más vieja con la misma clave. */
  PP.limpiar();
  const vieja = hacer('rep'); PP.limpiar(); const nuevaRep = hacer('rep');
  PP.capas(vieja);
  t.igual(PP.memoria().bytes, uno, 'las capas de una pieza que ya salió de la caché no se le cargan a la nueva con su misma clave');
  PP.capas(nuevaRep);
  t.igual(PP.memoria().bytes, uno * 3, 'las de la nueva, sí');
  /* Grupos iguales comparten capas: levantar 40 muñecos recién armados no llena la memoria. */
  PP.limpiar();
  let tras1 = null, capMun = null;
  const mun0 = C.muneco(), soloPiezas = PP.memoria();
  for (let k = 0; k < 40; k++) {
    const mk = k ? C.muneco() : mun0;
    d = nuevo(); PP.dibujarElevada(g, mk, 100, 100, { elev: 0.5 });
    if (!k) { tras1 = PP.memoria(); capMun = d[1].img; }
  }
  const tras40 = PP.memoria();
  t.igual([tras40.grupos, tras40.bytes, tras40.piezas], [1, tras1.bytes, soloPiezas.piezas], 'levantar 40 muñecos iguales deja un solo juego de capas y la misma memoria que el primero', [tras1, tras40]);
  t.igual(tras1.bytes - soloPiezas.bytes, capMun.width * capMun.height * 8, 'un grupo levantado suma solo sus dos capas, no las de cada parte');
  t.ok(d[1].img === capMun && mun0.partes.every(q => !q[0]._capas), 'todos copian las mismas, y las partes quedan sin capas');
  /* Dibujar un grupo levantado cuenta como usarlo: no es el primero en soltarse. */
  PP.limpiar();
  const sinClave = () => PP.pieza({ forma: F.rect(50, 50), color: '#E07A3F', recto: true });
  const par = dx => ({ partes: [[sinClave(), 0, 0], [sinClave(), dx, 0]] });
  const G1 = par(10), G2 = par(11), G3 = par(12);
  const c1 = PP.capas(G1), c2 = PP.capas(G2), porGrupo = PP.memoria().bytes / 2;
  PP.ajustes.memoriaMax = porGrupo * 2.5;
  d = nuevo(); PP.dibujarElevada(g, G1, 100, 100, { elev: 0.5 });
  t.ok(d[1].img === c1.cara, 'un grupo levantado copia sus capas');
  PP.capas(G3);
  t.igual(PP.memoria().grupos, 2, 'al pasar el tope se suelta un juego de capas');
  d = nuevo(); PP.dibujarElevada(g, G1, 100, 100, { elev: 0.5 }); PP.dibujarElevada(g, G2, 100, 100, { elev: 0.5 });
  t.ok(d[1].img === c1.cara && d[3].img !== c2.cara, 'y es el del grupo que no se dibujó, no el que se acaba de levantar');
  PP.ajustes.memoriaMax = 96 * 1024 * 1024;
  /* El aplanado es un ahorro: solo se hace con la memoria holgada y es lo primero que se suelta. */
  PP.limpiar();
  const mun1 = C.muneco(), nPartes = mun1.partes.length, nPiezas = PP.memoria().piezas, antesPlano = PP.memoria().bytes;
  PP.ajustes.memoriaMax = antesPlano * 1.2;
  d = nuevo(); PP.dibujarElevada(g, mun1, 100, 100); PP.dibujarElevada(g, mun1, 100, 100);
  t.ok(d.length === nPartes * 2 && PP.memoria().bytes === antesPlano, 'con la memoria por encima de la mitad del tope no se aplana: va parte por parte', [d.length, PP.memoria()]);
  PP.ajustes.memoriaMax = 96 * 1024 * 1024;
  const mun2 = C.muneco();
  d = nuevo(); PP.dibujarElevada(g, mun2, 100, 100);
  const conPlano = PP.memoria().bytes;
  t.ok(d.length === 1 && conPlano === antesPlano + d[0].img.width * d[0].img.height * 4 && PP.memoria().grupos === 0, 'con memoria holgada se aplana, y el aplanado entra a la cuenta', [d.length, conPlano - antesPlano]);
  PP.ajustes.memoriaMax = conPlano + 100;
  hacer('colmo', 30);
  t.ok(PP.memoria().piezas === nPiezas + 1 && PP.memoria().bytes < conPlano, 'al pasar el tope, lo primero que se suelta es el aplanado (aunque sea lo más usado), no las piezas', PP.memoria());
  d = nuevo(); PP.dibujarElevada(g, mun2, 100, 100); PP.dibujarElevada(g, mun2, 100, 100);
  t.igual(d.length, nPartes * 2, 'y no se vuelve a hacer mientras la memoria siga justa (no entra y sale en cada cuadro)');
  PP.ajustes.memoriaMax = 96 * 1024 * 1024;
  /* La sombra de un número suelto también se suelta al limpiar. */
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 1 });
  const svAntes = numero._sv;
  PP.limpiar();
  t.ok(svAntes && svAntes.sombra && numero._sv === null && PP.memoria().bytes === 0, 'PP.limpiar suelta también la sombra de las piezas sin receta');
  d = nuevo(); PP.dibujarElevada(g, numero, 100, 80, { elev: 1 });
  t.ok(d.length === 2 && d[0].img !== svAntes.sombra, 'y se rehace al volver a levantarla');
  PP.limpiar();
  delete PP.ajustes.memoriaMax;
  let okSinTope = true; try { hacer('sinTope'); } catch (e) { okSinTope = false; }
  t.ok(okSinTope && PP.memoria().piezas === 1, 'si a los ajustes les falta memoriaMax, vale el tope por defecto');

  /* ===== 10. Sin Canvas, nada revienta ===== */
  const s = banco.cargar([NUCLEO, PIEZAS, 'reloj.js'], { sinCanvas: true });
  const SP = s.PP; let sinError = null, res = null;
  try {
    const nada = SP.catalogo.casa(), pn = SP.pieza({ forma: SP.formas.rect(10, 10), color: '#fff' });
    SP.dibujarElevada(null, nada, 0, 0, { elev: 1 }); SP.dibujarElevada({}, nada, 0, 0, { elev: 1 });
    res = [pn, SP.capas(pn), SP.capas(nada), SP.medida(nada), SP.memoria()];
    let f = 0; SP.precalentar([() => SP.catalogo.arbol()], { alTerminar: () => f++ }); SP.reloj.avanzar(16.67); res.push(f);
  } catch (e) { sinError = e; }
  t.ok(!sinError && s.errores.length === 0, 'sin Canvas ninguna función nueva lanza error', sinError && sinError.stack || s.errores);
  t.igual(res, [null, null, null, { w: 1, h: 1, cx: 0, cy: 0 }, { piezas: 0, bytes: 0, grupos: 0 }, 1], 'y devuelven null, 1 × 1 o cero');

  await pruebaLetra(NUCLEO);
  pruebaPalabra(NUCLEO);
  pruebaGemaPapel(NUCLEO);

  t.ok(b.errores.length === 0, 'ninguna prueba dejó errores en la ventana', b.errores);
  b.cerrar(); bn.cerrar(); s.cerrar();
  return t.fin();
}

/* Una ventana con un document.fonts falso: la letra «carga» cuando la prueba lo dice.
   f.cargada, f.pedidas (lo que se pidió con load), f.avisar() (el evento loadingdone) y f.resolver() (la promesa de load). */
function conFuentes(modulos) {
  const f = { cargada: false, lanza: false, pedidas: [], chequeos: [], oyentes: {}, promesas: [] };
  const b = banco.cargar(modulos, { antes: w => {
    w.document.fonts = {
      check(fuente) { f.chequeos.push(fuente); if (f.lanza) throw new Error('check a propósito'); return f.cargada; },
      load(fuente) { f.pedidas.push(fuente); return new w.Promise(res => f.promesas.push(res)); },
      addEventListener(tipo, fn) { (f.oyentes[tipo] = f.oyentes[tipo] || []).push(fn); }
    };
  } });
  /* Con un núcleo sin la letra (el de antes), las funciones que falten no hacen nada: las pruebas fallan sin caerse. */
  if (b.PP) ['letraLista', 'conLetra', 'alLetra'].forEach(n => { if (typeof b.PP[n] !== 'function') { b.PP[n] = () => (n === 'alLetra' ? () => {} : undefined); b.PP[n].falta = true; } });
  f.avisar = () => (f.oyentes.loadingdone || []).forEach(fn => fn({ type: 'loadingdone' }));
  f.resolver = () => { const l = f.promesas.splice(0); l.forEach(r => r([])); return new Promise(r => setTimeout(r, 0)); };
  b.f = f;
  return b;
}
const PIEZAS = process.env.PIEZAS_ARCHIVO ? path.resolve(process.env.PIEZAS_ARCHIVO) : 'piezas.js';

/* ===== 11. Letra: las piezas con texto dibujadas antes de que cargue se repintan solas ===== */
async function pruebaLetra(NUCLEO) {
  const b = conFuentes([NUCLEO, PIEZAS, 'reloj.js']), PP = b.PP, C = PP.catalogo, f = b.f;
  t.ok(b.errores.length === 0, 'letra: núcleo y catálogo cargan con document.fonts', b.errores);
  t.ok(!PP.letraLista.falta && !PP.conLetra.falta && !PP.alLetra.falta && /Nunito/.test(PP.letra), 'PP.letra, PP.letraLista, PP.conLetra y PP.alLetra existen');
  t.ok(PP.letraLista() === false && /^900 \d+px 'Nunito'/.test(f.chequeos[0]), 'PP.letraLista pregunta a document.fonts.check por la letra del catálogo', f.chequeos);
  t.ok(PP.letraLista('400 10px Otra') === false && f.chequeos[1] === '400 10px Otra', 'y acepta otra fuente');
  f.lanza = true; let lanzo = null, dijo = null;
  try { dijo = PP.letraLista(); } catch (e) { lanzo = e; }
  t.ok(!lanzo && dijo === true, 'si check lanza, la da por lista y no revienta', lanzo && lanzo.message);
  f.lanza = false;
  t.igual(f.pedidas.length, 0, 'mirar la letra no la pide: solo se pide si hay una pieza esperando');

  /* Antes de que cargue: tarjeta (con receta), número (sin receta) y una pieza propia con letra: true. */
  const tj = C.tarjeta({ texto: '47' }), lien = tj.lienzo, primera = banco.llamadas(lien).slice();
  const capasTj = PP.capas(tj), caraTj = capasTj.cara, primeraCara = banco.llamadas(caraTj).slice();
  const num = C.numero({ valor: 8 }), lienNum = num.lienzo;
  const propia = PP.pieza({ forma: PP.formas.rect(40, 30), color: '#FFF6DC', letra: true, encima: g => { g.fillText('x', 0, 0); } });
  const sinLetra = PP.pieza({ forma: PP.formas.rect(40, 30), color: '#FFF6DC' }), llamSin = banco.llamadas(sinLetra.lienzo).length;
  const gema = C.gema(), llamGema = banco.llamadas(gema.lienzo).length;
  t.igual(f.pedidas.length, 1, 'con piezas esperando pide la letra una sola vez (no una por pieza)');
  t.ok(primera.some(l => l[0] === 'fillText') && !primera.some(l => l[0] === 'clearRect'), 'la tarjeta se dibuja de una vez con la letra que haya');
  /* El número levantado ya tiene su sombra sacada de la silueta: al rehacerlo debe soltarse. */
  const lp = b.doc.createElement('canvas'); lp.width = 400; lp.height = 300;
  const g = lp.getContext('2d');
  PP.dibujarElevada(g, num, 100, 100, { elev: 1 });
  const svViejo = num._sv, memConSv = PP.memoria().bytes;
  t.ok(svViejo && svViejo.sombra, 'el número levantado tiene su sombra de silueta');
  /* Un grupo con la tarjeta tiene sus capas y su aplanado hechos con la cara vieja. */
  const grupo = { partes: [[tj, 0, 0], [gema, 50, 0], [gema, 90, 0]] };
  const capasG = PP.capas(grupo);
  banco.borrar(lp); PP.dibujarElevada(g, grupo, 200, 100);
  const planoViejo = banco.dibujos(lp)[0].img;
  t.ok(capasG && PP.memoria().grupos === 1 && planoViejo && !grupo.partes.some(q => q[0].lienzo === planoViejo), 'el grupo con la tarjeta tiene capas y aplanado');
  PP.alLetra(() => { throw new Error('aviso a propósito'); });
  const avisos = []; const quitarAviso = PP.alLetra(n => avisos.push(n)), avisoQuitado = []; PP.alLetra(n => avisoQuitado.push(n))();
  const errAntes = b.w.console.error; const errores = []; b.w.console.error = e => errores.push(String(e && e.message || e));

  /* Llega loadingdone pero la letra todavía no está: no se repinta nada. */
  f.avisar();
  t.ok(banco.llamadas(lien).length === primera.length && avisos.length === 0 && num.lienzo === lienNum, 'un loadingdone con la letra aún sin cargar no repinta nada');

  /* Carga. */
  f.cargada = true;
  let pedidos = 0, cayo = null; const pedirReal = PP.reloj.pedir; PP.reloj.pedir = function () { pedidos++; return pedirReal.apply(this, arguments); };
  try { f.avisar(); } catch (e) { cayo = e; }
  PP.reloj.pedir = pedirReal;
  const despues = banco.llamadas(lien), corte = despues.findIndex((l, i) => i >= primera.length && l[0] === 'clearRect');
  t.ok(tj.lienzo === lien && corte === primera.length + 1 && despues[corte - 1][0] === 'setTransform' && despues[corte - 1][1].join() === '1,0,0,1,0,0', 'al cargar, la tarjeta se borra en su mismo lienzo', despues.slice(primera.length, primera.length + 2).map(l => l[0]));
  t.igual(despues.slice(corte + 1).map(l => l[0] + ':' + JSON.stringify(l[1])), primera.map(l => l[0] + ':' + JSON.stringify(l[1])), 'y se repinta entera (sombras, canto, cara, letra y bisel), con las mismas llamadas que la primera vez');
  const despuesCara = banco.llamadas(caraTj), corteCara = despuesCara.findIndex((l, i) => i >= primeraCara.length && l[0] === 'clearRect');
  t.ok(capasTj.cara === caraTj && PP.capas(tj) === capasTj && corteCara === primeraCara.length + 1 && despuesCara.slice(corteCara + 1).some(l => l[0] === 'fillText'), 'su capa cara también se repinta en su sitio', corteCara);
  t.ok(num.lienzo !== lienNum && num.lienzo && num.lienzo.width > 0 && banco.llamadas(num.lienzo).some(l => l[0] === 'fillText'), 'el número (sin receta) se rehace con su rehacer: lienzo nuevo');
  /* (memConSv se tomó antes de hacer las capas y el aplanado del grupo, que también se sueltan) */
  t.ok(num._sv === null && PP.memoria().bytes === memConSv - svViejo.sombra.width * svViejo.sombra.height * 4,
    'su sombra vieja se suelta (y sale de la cuenta, con las capas y el aplanado del grupo)', [PP.memoria().bytes, memConSv]);
  t.ok(banco.llamadas(propia.lienzo).some(l => l[0] === 'clearRect') && banco.llamadas(sinLetra.lienzo).length === llamSin && banco.llamadas(gema.lienzo).length === llamGema,
    'la pieza propia con letra: true también; las piezas sin texto no se tocan');
  t.ok(PP.memoria().grupos === 0 && PP.capas(grupo) !== capasG, 'las capas del grupo se sueltan y se rehacen al pedirlas');
  banco.borrar(lp); PP.dibujarElevada(g, grupo, 200, 100);
  const planoNuevo = banco.dibujos(lp)[0].img;
  t.ok(planoNuevo !== planoViejo && banco.dibujos(planoNuevo).some(d => d.img === tj.lienzo), 'y el aplanado también, con la tarjeta repintada');
  t.ok(avisos.length === 1 && avisos[0] === 3 && avisoQuitado.length === 0, 'PP.alLetra avisa una vez con cuántas se repintaron, y la que se quitó no', [avisos, avisoQuitado]);
  t.ok(!cayo && errores.some(e => /aviso a propósito/.test(e)), 'un aviso que lanza se reporta en la consola y no corta a los demás', cayo ? String(cayo.message) : errores);
  t.ok(pedidos >= 1, 'y pide un cuadro al reloj', pedidos);
  b.w.console.error = errAntes;

  /* Ya cargada: lo que se pide después no espera nada, y otro aviso no repinta dos veces. */
  const n1 = banco.llamadas(lien).length;
  f.avisar(); await f.resolver();
  t.ok(banco.llamadas(lien).length === n1 && avisos.length === 1, 'otro aviso o la promesa después no repintan otra vez');
  const tj2 = C.tarjeta({ texto: '12' });
  t.ok(PP.conLetra(tj2) === false && f.pedidas.length === 1 && !tj2._letra, 'con la letra cargada, conLetra no deja nada esperando ni la pide');
  t.ok(PP.conLetra(null) === false && PP.conLetra({ lienzo: lien, ox: 0, oy: 0, ancho: 1, alto: 1 }) === false, 'sin pieza, o sin receta ni rehacer, conLetra no hace nada');
  quitarAviso();

  /* La promesa de document.fonts.load también basta (sin evento). */
  const b2 = conFuentes([NUCLEO, PIEZAS, 'reloj.js']), f2 = b2.f, C2 = b2.PP.catalogo;
  const tj3 = C2.tarjeta({ texto: '5' }), antes3 = banco.llamadas(tj3.lienzo).length, avisos2 = [];
  b2.PP.alLetra(n => avisos2.push(n));
  t.igual([f2.pedidas.length, Object.keys(f2.oyentes)], [1, ['loadingdone']], 'pide la letra y escucha loadingdone de document.fonts');
  await f2.resolver();
  t.ok(banco.llamadas(tj3.lienzo).length === antes3 && avisos2.length === 0, 'si la promesa llega y la letra aún no está, espera');
  const tj4 = C2.tarjeta({ texto: '9' }); f2.cargada = true;
  t.igual(f2.pedidas.length, 2, 'tras una promesa que llegó antes de tiempo, una pieza nueva la vuelve a pedir');
  await f2.resolver();
  t.ok(banco.llamadas(tj3.lienzo).some((l, i) => i >= antes3 && l[0] === 'clearRect') && banco.llamadas(tj4.lienzo).some(l => l[0] === 'clearRect') && avisos2[0] === 2, 'con la letra lista, la promesa de load repinta las que esperaban', avisos2);
  t.ok(b2.errores.length === 0 && b.errores.length === 0, 'la letra no deja errores en la ventana', b.errores.concat(b2.errores));
  b2.cerrar();

  /* Sin document.fonts (jsdom, navegadores viejos): la letra se da por lista y nada espera. */
  const b3 = banco.cargar([NUCLEO, PIEZAS]);
  const tj5 = b3.PP.catalogo.tarjeta({ texto: '3' });
  t.ok(typeof b3.PP.letraLista === 'function' && b3.PP.letraLista() === true && b3.PP.conLetra(tj5) === false && !tj5._letra, 'sin document.fonts la letra está lista y conLetra no guarda nada');
  b3.cerrar();
  b.cerrar();
}

/* ===== 12. C.palabra: cualquier palabra en una cartulina, con la letra ajustada al ancho ===== */
function pruebaPalabra(NUCLEO) {
  /* measureText que crece con la letra (el del banco no la mira) y un poco más que en proporción, como una letra de verdad. */
  const textos = [];
  const b = banco.cargar([NUCLEO, PIEZAS], { antes: w => {
    const base = w.HTMLCanvasElement.prototype.getContext;
    w.HTMLCanvasElement.prototype.getContext = function (tipo) {
      const c = base.call(this, tipo);
      if (c && !c.__medida) {
        c.__medida = true;
        const fill = c.fillText;
        c.measureText = function (s) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); return { width: String(s).length * (m ? +m[1] : 10) * 0.6 + 20 }; };
        c.fillText = function (s) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); textos.push({ s: String(s), tam: m ? +m[1] : 0, color: this.fillStyle, ancho: this.measureText(s).width, lienzo: this.canvas }); return fill.apply(this, arguments); };
      }
      return c;
    };
  } });
  const PP = b.PP, C = PP.catalogo;
  t.ok(typeof C.palabra === 'function' && C.categorias.mateNumeros.indexOf('palabra') >= 0 && C.ingles.palabra === 'word card', 'C.palabra existe, está en C.categorias y tiene nombre en inglés');
  if (typeof C.palabra !== 'function') { b.cerrar(); return; }
  const de = p => textos.filter(x => x.lienzo === p.lienzo);
  /* Corta: la letra llega al 55 % del alto. */
  const corta = C.palabra({ texto: 'cat', ancho: 160, alto: 64 });
  const tc = de(corta);
  t.ok(tc.length === 1 && tc[0].s === 'cat' && Math.abs(tc[0].tam - 64 * 0.55) < 1e-9, 'una palabra corta va con la letra al 55 % del alto', tc.map(x => x.tam));
  t.ok(corta.receta && corta.receta.color === '#FFF6DC' && tc[0].color === '#1E1426', 'por defecto, tinta sobre la cartulina crema de C.tarjeta');
  /* Larga: baja la letra hasta que quepa dentro de la cartulina, con su margen. */
  const larga = C.palabra({ texto: 'hippopotamus', ancho: 120, alto: 46 });
  const tl = de(larga), borde = Math.max(6, Math.min(16, 46 * 0.2));
  t.ok(tl.length === 1 && tl[0].tam < 46 * 0.55 && tl[0].ancho <= 120 - 2 * borde && tl[0].ancho > 120 - 2 * borde - 8, 'una palabra larga baja la letra hasta caber a lo ancho (y no mucho más)', tl.map(x => [x.tam, x.ancho]));
  const muyLarga = C.palabra({ texto: 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnop', ancho: 80, alto: 40 });
  t.ok(de(muyLarga)[0].tam === 6, 'no baja de 6 px');
  /* Mismo papel que la tarjeta: cartulina rectangular de altura 2 con la misma tijera. */
  const tarjeta = C.tarjeta({ texto: '47', ancho: 120, alto: 46 }), palabraT = C.palabra({ texto: '47', ancho: 120, alto: 46 });
  t.ok(palabraT.receta.pts.length === tarjeta.receta.pts.length && palabraT.receta.pts.every((q, i) => q[0] === tarjeta.receta.pts[i][0] && q[1] === tarjeta.receta.pts[i][1]) &&
    palabraT.receta.altura === 2 && palabraT.receta.grosor === tarjeta.receta.grosor && palabraT.ancho === tarjeta.ancho, 'la misma cartulina que C.tarjeta (forma, tijera, altura y canto)');
  /* Colores: color es la letra y fondo la cartulina. */
  const col = C.palabra({ texto: 'sun', color: '#3F7CC2', fondo: '#F2C14E' });
  t.ok(col.receta.color === '#F2C14E' && de(col)[0].color === '#3F7CC2', 'color pinta la letra y fondo la cartulina', [col.receta.color, de(col)[0] && de(col)[0].color]);
  t.ok(C.palabra({ texto: 'sun', color: '#3F7CC2', fondo: '#F2C14E' }) === col && C.palabra({ texto: 'moon' }) !== col, 'se guarda por sus opciones, como las demás');
  const vacia = C.palabra(), nV = textos.length;
  t.ok(vacia.lienzo && de(vacia).length === 0 && nV === textos.length, 'sin texto es una cartulina en blanco: el catálogo no trae palabras');
  t.ok(C.en.wordCard({ text: 'sun', color: '#3F7CC2', background: '#F2C14E' }) === col, 'C.en.wordCard es la misma pieza (text, background)');
  t.ok(b.errores.length === 0, 'C.palabra no deja errores', b.errores);
  b.cerrar();
}

/* ===== 13. P.gemaPapel (prototipos/comun/cascaron-papel.js): la gema de acierto de los bocetos con el motor ===== */
const CASCARON = process.env.CASCARON_ARCHIVO ? path.resolve(process.env.CASCARON_ARCHIVO) : path.join(banco.ROOT, 'prototipos', 'comun', 'cascaron-papel.js');
function pruebaGemaPapel(NUCLEO) {
  function mundo(o) {
    const sonidos = [];
    const b = banco.cargar([NUCLEO, PIEZAS, 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', 'particulas.js', CASCARON], Object.assign({ antes: w => {
      /* Lo mínimo de proto-comun.js que usa el cascarón. */
      w.PROTO_COMUN = { $: s => w.document.querySelector(s), sonido: n => sonidos.push(n), gemaSVG: () => '', estrellaSVG: () => '' };
    } }, o || {}));
    const PP = b.PP, P = b.w.PROTO_COMUN, cont = b.doc.getElementById('banco');
    banco.rect(cont, 0, 0, 800, 450);
    const E = PP.escena(cont, { nombre: 'Prueba' });
    return { b, PP, P, E, sonidos };
  }
  const m = mundo(), PP = m.PP, E = m.E, P = m.P;
  t.ok(m.b.errores.length === 0 && E && typeof P.gemaPapel === 'function', 'el cascarón carga sobre el motor y trae P.gemaPapel', m.b.errores);
  if (typeof P.gemaPapel !== 'function') { m.b.cerrar(); return; }
  const pops = [], popReal = PP.anim.pop; PP.anim.pop = function (n) { pops.push(n); return popReal.apply(this, arguments); };
  const nodos0 = E.nodos.length, fin = [], aparece = [];
  const r = P.gemaPapel(E, 300, 200, n => fin.push(n), { alAparecer: n => aparece.push(n) });
  const gema = r.nodo;
  t.ok(gema && gema.pieza === PP.catalogo.gema() && gema.x === 300 && gema.y === 200 && gema.escala === 1.6 && gema.z === 5 && r.anim && r.anim.activa, 'pone la gema del catálogo donde se pide (escala 1,6, z 5) y devuelve su nodo y su animación');
  t.ok(pops.length === 1 && pops[0] === gema && m.sonidos.join() === 'gema', 'aparece con PP.anim.pop y suena la gema', [pops.length, m.sonidos]);
  t.ok(E.nodos.length === nodos0 + 2 && fin.length === 0, 'sin partículas del juego crea las suyas (un nodo más) y no termina antes de devolver', E.nodos.length - nodos0);
  PP.reloj.avanzar(400);
  const brillo = E.nodos.find(n => n !== gema && n.dibujar && !n.pieza);
  t.ok(aparece.length === 1 && aparece[0] === gema && gema.alfa === 1 && fin.length === 0, 'al acabar el pop avisa alAparecer y todavía no termina', [aparece.length, gema.alfa, fin.length]);
  t.ok(!!brillo, 'el brillo sale en un nodo de partículas');
  PP.anim.pararTodo(gema);                       /* la secuencia es de nadie: tocar la gema no la corta */
  PP.reloj.avanzar(1000);
  t.igual(fin.length, 0, 'la pausa para mirarla dura 1,3 s');
  PP.reloj.avanzar(400);
  t.ok(fin.length === 1 && fin[0] === gema && gema.escena === E && E.nodos.indexOf(brillo) < 0, 'después llama a alTerminar con la gema (que queda en la escena) y suelta sus partículas', [fin.length, E.nodos.indexOf(brillo)]);
  PP.anim.pop = popReal;
  /* Con las partículas del juego: las usa y no las destruye. */
  const pa = PP.particulas(E), brillos = [], brilloReal = pa.brillo; pa.brillo = function (x, y) { brillos.push([x, y]); return brilloReal.apply(this, arguments); };
  const n1 = E.nodos.length, fin2 = [];
  P.gemaPapel(E, 100, 120, n => fin2.push(n), { particulas: pa, sonido: false, pausa: 200, escala: 1, z: 9 });
  PP.reloj.avanzar(800);
  t.ok(E.nodos.length === n1 + 1 && brillos.length === 1 && brillos[0].join() === '100,120' && fin2.length === 1 && !pa.estado().destruido && m.sonidos.length === 1,
    'con o.particulas brilla con las del juego, no las destruye; sonido: false calla; pausa cambia la espera', [E.nodos.length - n1, brillos, fin2.length]);
  /* Cortada: sus partículas propias no se quedan colgadas, y alTerminar no llega. */
  const n2 = E.nodos.length, fin3 = [];
  const r3 = P.gemaPapel(E, 500, 200, n => fin3.push(n));
  PP.reloj.avanzar(100); r3.anim.parar(); PP.reloj.avanzar(2000);
  t.ok(fin3.length === 0 && E.nodos.length === n2 + 1, 'si la secuencia se corta, alTerminar no llega y sus partículas propias se destruyen', [fin3.length, E.nodos.length - n2]);
  /* Sin escena: avisa en el acto. */
  const fin4 = []; const r4 = P.gemaPapel(null, 0, 0, n => fin4.push(n));
  t.ok(r4.nodo === null && fin4.length === 1 && fin4[0] === null, 'sin escena llama a alTerminar(null) en el acto');
  t.ok(m.b.errores.length === 0, 'la gema no deja errores', m.b.errores);
  m.b.cerrar();
  /* Movimiento reducido: el pop salta, la pausa dura lo mismo. */
  const mr = mundo({ reducido: true }), finR = [];
  const rr = mr.P.gemaPapel(mr.E, 300, 200, n => finR.push(n));
  mr.PP.reloj.avanzar(50);
  t.ok(rr.nodo.alfa === 1 && finR.length === 0, 'con movimiento reducido la gema aparece de una vez', rr.nodo.alfa);
  mr.PP.reloj.avanzar(1200); const antesFin = finR.length; mr.PP.reloj.avanzar(200);
  t.ok(antesFin === 0 && finR.length === 1, 'y la pausa para mirarla dura lo mismo', [antesFin, finR.length]);
  mr.b.cerrar();
}

/* ---------- Control negativo: cada copia rota tiene que hacer fallar las pruebas ---------- */
async function control() {
  /* Una mutación rompe papel.js, salvo que su cuarto elemento diga 'piezas.js' (el catálogo) o 'cascaron-papel.js'. */
  const fuentes = { 'papel.js': fs.readFileSync(path.join(banco.PAPEL, 'papel.js'), 'utf8'), 'piezas.js': fs.readFileSync(path.join(banco.PAPEL, 'piezas.js'), 'utf8'),
    'cascaron-papel.js': fs.readFileSync(path.join(banco.ROOT, 'prototipos', 'comun', 'cascaron-papel.js'), 'utf8') };
  const VAR = { 'papel.js': 'NUCLEO_ARCHIVO', 'piezas.js': 'PIEZAS_ARCHIVO', 'cascaron-papel.js': 'CASCARON_ARCHIVO' };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'samsan_nucleo_control_'));
  let mal = 0;
  const una = (m, i) => new Promise(listo => {
    const [nombre, buscar, poner] = m, archivo = m[3] || 'papel.js', fuente = fuentes[archivo], veces = fuente.split(buscar).length - 1;
    if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en ' + archivo + ' (tiene que ser una)'); return listo(); }
    const ruta = path.join(dir, 'copia_' + i + '_' + archivo);
    fs.writeFileSync(ruta, fuente.replace(buscar, () => poner));
    const env = Object.assign({}, process.env, { NUCLEO_RAPIDO: '1', NUCLEO_SIN_CONTROL: '1', [VAR[archivo]]: ruta });
    execFile(process.execPath, [__filename], { env, maxBuffer: 1 << 24 }, (err, salida) => {
      const fallas = String(salida).match(/^ {2}FALLA .*$/gm) || [];
      if (!err) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
      else console.log('  rechazada «' + nombre + '»: ' + (fallas.length ? fallas.length + ' falla(s), p. ej. ' + fallas[0].trim().slice(6, 96) : 'se cayó: ' + String(err.message).split('\n').slice(-2)[0]));
      listo();
    });
  });
  /* De a cuatro, para no tardar. */
  let sig = 0;
  const hilo = async () => { while (sig < MUTACIONES.length) { const i = sig++; await una(MUTACIONES[i], i); } };
  await Promise.all([hilo(), hilo(), hilo(), hilo()]);
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* queda en la carpeta temporal del sistema */ }
  console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo del núcleo: ' + (MUTACIONES.length - mal) + ' de ' + MUTACIONES.length + ' copias rotas rechazadas');
  if (mal) process.exitCode = 1;
}

(async () => {
  const soloControl = process.argv.includes('--control');
  if (!soloControl) await main();
  /* El control no corre sobre otra copia (NUCLEO_ARCHIVO) ni si las pruebas ya fallaron con el núcleo de verdad. */
  if (soloControl || (!process.env.NUCLEO_SIN_CONTROL && !process.env.NUCLEO_ARCHIVO && !process.env.PIEZAS_ARCHIVO && !process.env.CASCARON_ARCHIVO && !process.exitCode)) await control();
})().catch(e => { console.error(e); process.exit(1); });
