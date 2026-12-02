/* ============================================================
   BANCO DE PRUEBAS DEL MOTOR DE PAPEL (tools/papel/banco.js)
   Lo común de las pruebas de assets/papel/. Contrato en docs/motor-papel.md.

   1. banco.cargar(['papel.js', 'reloj.js', 'anim.js'], { dpr: 2, reducido: false })
        Abre una ventana de jsdom con esos módulos de assets/papel/ ya cargados y
        un Canvas 2D falso que anota lo que se dibuja. Devuelve { w, PP, doc, errores }.
        El reloj queda en manual: se avanza con PP.reloj.avanzar(ms).
   2. banco.informe('escena') -> t.ok(condición, 'qué se comprueba', detalle), t.fin()
        t.fin() imprime el total y sale con código 1 si hubo fallas.
   3. banco.rect(el, x, y, w, h)        jsdom no calcula posiciones: fija la caja de un elemento.
      banco.puntero(w, el, 'pointerdown', x, y, { pointerType: 'touch' })
      banco.tecla(w, el, 'Enter')
   4. banco.dibujos(canvas)             lo que se copió con drawImage en ese lienzo, con su matriz.
      banco.llamadas(canvas)            todas las llamadas al contexto: [nombre, argumentos].
      banco.borrar(canvas)              olvida lo anotado.
   5. banco.pagina('escena', { modulos: [...], guion: 'tools/papel/demo_escena.js', titulo })
        Escribe _local/papel/escena.html, una página suelta para abrirla en Chrome real
        (tools/papel/captura.py). No usa tools/build.py.

   Las pruebas de cada módulo van en tools/papel/prueba_<modulo>.js y las corre
   tools/verify_papel.js (que Actions corre con los demás verify_*.js).
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.dirname(path.dirname(__dirname));
const PAPEL = path.join(ROOT, 'assets', 'papel');
/* El orden de carga del motor (el mismo de MOTOR_PAPEL en tools/build.py). */
const ORDEN = ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js', 'anim.js', 'escena.js', 'entrada.js', 'particulas.js', 'titere.js', 'cara.js', 'rasgos.js', 'personaje.js', 'diorama.js', 'interfaz.js'];

/* ---------- Canvas 2D falso: anota las llamadas y lleva la matriz ---------- */
function mult(m, n) {   /* m · n, matrices [a, b, c, d, e, f] */
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
          m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
}
function contextoFalso(canvas, w) {
  const estado = { m: [1, 0, 0, 1, 0, 0], alfa: 1 }, pila = [];
  const llamadas = [], dibujos = [];
  const degradado = () => ({ addColorStop() {} });
  const ctx = {
    canvas,
    __llamadas: llamadas, __dibujos: dibujos,
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', font: '10px sans-serif',
    textAlign: 'start', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over',
    shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', imageSmoothingEnabled: true,
    get globalAlpha() { return estado.alfa; },
    set globalAlpha(v) { if (typeof v === 'number' && v >= 0 && v <= 1) estado.alfa = v; },   /* como el Canvas real: fuera de 0 a 1 se ignora */
    save() { pila.push({ m: estado.m.slice(), alfa: estado.alfa }); llamadas.push(['save', []]); },
    restore() { const e = pila.pop(); if (e) { estado.m = e.m; estado.alfa = e.alfa; } llamadas.push(['restore', []]); },
    translate(x, y) { estado.m = mult(estado.m, [1, 0, 0, 1, x, y]); llamadas.push(['translate', [x, y]]); },
    scale(x, y) { estado.m = mult(estado.m, [x, 0, 0, y, 0, 0]); llamadas.push(['scale', [x, y]]); },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); estado.m = mult(estado.m, [c, s, -s, c, 0, 0]); llamadas.push(['rotate', [a]]); },
    transform(a, b, c, d, e, f) { estado.m = mult(estado.m, [a, b, c, d, e, f]); llamadas.push(['transform', [a, b, c, d, e, f]]); },
    setTransform(a, b, c, d, e, f) {
      if (a && typeof a === 'object') estado.m = [a.a, a.b, a.c, a.d, a.e, a.f];
      else estado.m = a === undefined ? [1, 0, 0, 1, 0, 0] : [a, b, c, d, e, f];
      llamadas.push(['setTransform', estado.m.slice()]);
    },
    resetTransform() { estado.m = [1, 0, 0, 1, 0, 0]; llamadas.push(['resetTransform', []]); },
    getTransform() { const m = estado.m; return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }; },
    /* drawImage(img, dx, dy) | (img, dx, dy, dw, dh) | (img, sx, sy, sw, sh, dx, dy, dw, dh) */
    drawImage(img, a, b, c, d, e, f, g, h) {
      let x = a, y = b, an = c, al = d;
      if (g !== undefined) { x = e; y = f; an = g; al = h; }
      if (an === undefined) { an = img && img.width; al = img && img.height; }
      dibujos.push({ img, x, y, w: an, h: al, m: estado.m.slice(), alfa: estado.alfa });
      llamadas.push(['drawImage', [img, a, b, c, d, e, f, g, h]]);
    },
    createLinearGradient: degradado, createRadialGradient: degradado, createConicGradient: degradado,
    createPattern() { return { setTransform() {} }; },
    createImageData(an, al) { return { width: an, height: al, data: new Uint8ClampedArray(Math.max(1, an * al * 4)) }; },
    getImageData(x, y, an, al) { return { width: an, height: al, data: new Uint8ClampedArray(Math.max(1, an * al * 4)) }; },
    putImageData() { llamadas.push(['putImageData', []]); },
    measureText(t) { return { width: String(t).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; },
    setLineDash() {}, getLineDash() { return []; },
    isPointInPath() { return false; }, isPointInStroke() { return false; }
  };
  ['beginPath', 'closePath', 'moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect',
   'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText'].forEach(n => {
    ctx[n] = function () { llamadas.push([n, Array.prototype.slice.call(arguments)]); };
  });
  return ctx;
}

/* ---------- Una ventana con los módulos cargados ---------- */
function cargar(modulos, opciones) {
  const o = opciones || {};
  const errores = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errores.push(String(e && (e.detail && e.detail.stack || e.stack || e.message))));
  vc.on('error', m => errores.push(String(m)));
  const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body>' + (o.html || '<main id="banco"></main>') + '</body></html>', {
    url: 'https://example.test/banco.html', runScripts: 'outside-only', pretendToBeVisual: false, virtualConsole: vc
  });
  const w = dom.window;
  w.devicePixelRatio = o.dpr || 2;
  w.matchMedia = q => ({ matches: /prefers-reduced-motion/.test(q) ? !!o.reducido : false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  /* Sin rAF propio: el reloj va en manual y los cuadros se corren con PP.reloj.avanzar(). */
  w.requestAnimationFrame = () => 0;
  w.cancelAnimationFrame = () => {};
  if (o.sinCanvas) w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  else {
    w.HTMLCanvasElement.prototype.getContext = function (tipo) {
      if (tipo !== '2d') return null;
      return this.__ctx || (this.__ctx = contextoFalso(this, w));
    };
    w.HTMLCanvasElement.prototype.toDataURL = function () { return 'data:image/png;base64,AAAA'; };
  }
  /* Núcleos fijos: calidad.js elige el nivel de partida por navigator.hardwareConcurrency, y jsdom da los de la
     máquina (10 aquí, 4 en Actions). Con o.nucleos se finge otro aparato; o.visible pone la página a la vista. */
  try { Object.defineProperty(w.navigator, 'hardwareConcurrency', { configurable: true, get: () => o.nucleos || 8 }); } catch (e) { /* nada */ }
  if (o.visible) {
    Object.defineProperty(w.document, 'hidden', { configurable: true, get: () => false });
    Object.defineProperty(w.document, 'visibilityState', { configurable: true, get: () => 'visible' });
  }
  if (o.antes) o.antes(w);
  const lista = modulos === 'todo' ? ORDEN.filter(m => fs.existsSync(path.join(PAPEL, m))) : modulos;
  lista.forEach(m => {
    const ruta = path.isAbsolute(m) ? m : fs.existsSync(path.join(PAPEL, m)) ? path.join(PAPEL, m) : path.join(ROOT, m);
    try { w.eval(fs.readFileSync(ruta, 'utf8') + '\n//# sourceURL=' + path.basename(ruta)); }
    catch (e) { errores.push(path.basename(ruta) + ': ' + (e && e.stack || e)); }
  });
  const PP = w.SAMSAN_PAPEL;
  if (PP && PP.reloj) PP.reloj.manual(true);
  return { w, doc: w.document, PP, errores, cerrar() { w.close(); } };
}

/* ---------- Ayudas ---------- */
function rect(el, x, y, an, al) {
  el.getBoundingClientRect = () => ({ x, y, left: x, top: y, width: an, height: al, right: x + an, bottom: y + al });
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => an });
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => al });
  Object.defineProperty(el, 'offsetWidth', { configurable: true, get: () => an });
  Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => al });
  return el;
}
function puntero(w, el, tipo, x, y, extra) {
  const e = new w.MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: tipo === 'pointerup' ? 0 : 1 });
  const x0 = Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true }, extra || {});
  Object.keys(x0).forEach(k => Object.defineProperty(e, k, { value: x0[k] }));
  el.dispatchEvent(e);
  return e;
}
function tecla(w, el, key, extra) {
  const e = new w.KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, extra || {}));
  el.dispatchEvent(e);
  return e;
}
function ctxDe(canvas) { return canvas.getContext('2d'); }
function dibujos(canvas) { const c = ctxDe(canvas); return c ? c.__dibujos : []; }
function llamadas(canvas) { const c = ctxDe(canvas); return c ? c.__llamadas : []; }
function borrar(canvas) { const c = ctxDe(canvas); if (c) { c.__dibujos.length = 0; c.__llamadas.length = 0; } }
/* Dónde cae en el lienzo el punto (x, y) de un dibujo, según la matriz que tenía. */
function punto(d, x, y) { const m = d.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

function informe(nombre) {
  let ok = 0; const fallas = [];
  return {
    ok(cond, que, detalle) {
      if (cond) { ok++; return true; }
      fallas.push(que + (detalle !== undefined ? ' -> ' + (typeof detalle === 'string' ? detalle : JSON.stringify(detalle)) : ''));
      console.log('  FALLA ' + fallas[fallas.length - 1]);
      return false;
    },
    igual(a, b, que) { return this.ok(JSON.stringify(a) === JSON.stringify(b), que, 'obtenido ' + JSON.stringify(a) + ', esperado ' + JSON.stringify(b)); },
    cerca(a, b, que, margen) { return this.ok(Math.abs(a - b) <= (margen === undefined ? 0.01 : margen), que, 'obtenido ' + a + ', esperado ' + b); },
    fin() {
      console.log((fallas.length ? 'FALLAS ' + fallas.length + ' · ' : 'TODO OK · ') + nombre + ': ' + ok + ' comprobaciones bien' + (fallas.length ? ', ' + fallas.length + ' mal' : ''));
      if (fallas.length) process.exitCode = 1;
      return fallas.length === 0;
    }
  };
}

/* ---------- Página suelta para Chrome real ---------- */
function pagina(nombre, o) {
  const lista = (o.modulos === 'todo' || !o.modulos) ? ORDEN.filter(m => fs.existsSync(path.join(PAPEL, m))) : o.modulos;
  const guion = o.guion ? fs.readFileSync(path.isAbsolute(o.guion) ? o.guion : path.join(ROOT, o.guion), 'utf8') : (o.codigo || '');
  const fuente = path.join(ROOT, 'assets', 'fonts');
  let html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + (o.titulo || nombre) + '</title>\n<style>\n' +
    'html,body{margin:0;padding:0;background:#EFE6D2;color:#1E1426;font-family:\'Nunito\',system-ui,sans-serif}\n' +
    '#banco{box-sizing:border-box;max-width:1000px;margin:0 auto;padding:8px}\n' + (o.css || '') + '\n</style>\n</head>\n<body>\n<main id="banco"></main>\n';
  lista.forEach(m => { html += '<script>\n' + fs.readFileSync(path.join(PAPEL, m), 'utf8') + '\n</script>\n'; });
  html += '<script>\n' + guion + '\n</script>\n</body>\n</html>\n';
  const dir = path.join(ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  const salida = path.join(dir, nombre + '.html');
  fs.writeFileSync(salida, html);
  void fuente;
  return salida;
}

module.exports = { ROOT, PAPEL, ORDEN, cargar, rect, puntero, tecla, ctxDe, dibujos, llamadas, borrar, punto, informe, pagina };
