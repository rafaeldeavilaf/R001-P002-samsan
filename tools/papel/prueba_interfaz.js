/* Pruebas de assets/papel/interfaz.js (PP.ui): cada componente con un caso bueno y uno que debe fallar o degradar.
   Lo que jsdom no ve (tamaños reales, contraste pintado, desborde) lo mide tools/papel/captura.py --auditar sobre la página de banco.
   Al final, dos herramientas que van con la interfaz: tools/humo_prototipos.js y tools/papel/medida_motor.js (el espía del verificador).

   USO: node tools/verify_papel.js interfaz               las pruebas y, después, el control negativo
        node tools/papel/prueba_interfaz.js --control     solo el control negativo (copias rotas que deben fallar)
        node tools/papel/prueba_interfaz.js --sin-control solo las pruebas */
'use strict';
const fs = require('fs');
const path = require('path');
const banco = require('./banco');
const t = banco.informe('interfaz');
/* Control negativo: PAPEL_INTERFAZ, PAPEL_HUMO y PAPEL_MEDIDA_MOTOR = <ruta de una copia rota o vieja> corren estas mismas
   pruebas contra ella, y deben fallar. */
const ARCHIVO = process.env.PAPEL_INTERFAZ ? path.resolve(process.env.PAPEL_INTERFAZ) : path.join(banco.PAPEL, 'interfaz.js');
const HUMO = process.env.PAPEL_HUMO ? path.resolve(process.env.PAPEL_HUMO) : path.join(banco.ROOT, 'tools', 'humo_prototipos.js');
const MEDIDA_MOTOR = process.env.PAPEL_MEDIDA_MOTOR ? path.resolve(process.env.PAPEL_MEDIDA_MOTOR) : path.join(__dirname, 'medida_motor.js');
const FUENTE = fs.readFileSync(ARCHIVO, 'utf8');
const MODS = ['papel.js', 'reloj.js', ARCHIVO];

/* Cuenta lo que el motor no debe usar: relojes propios. */
function espias(w) {
  w.__relojes = 0;
  ['setTimeout', 'setInterval', 'requestAnimationFrame'].forEach(n => { const v = w[n]; w[n] = function () { w.__relojes++; return v ? v.apply(w, arguments) : 0; }; });
}
/* jsdom no maqueta: un globo mide lo que diga w.__globo = { w, h } (su hoja), más los 13 px del pico del lado que mira al nodo.
   Si se le pone un ancho tope menor, se angosta y crece a lo alto lo que le toca, como el texto al partirse en más renglones. */
function medidas(w) {
  w.__globo = { w: 200, h: 80 };
  const lado = el => ['arriba', 'abajo', 'izquierda', 'derecha'].find(l => el.classList.contains('pp-ui-globo--' + l));
  const caja = el => {
    if (!el.classList || !el.classList.contains('pp-ui-globo') || !el.classList.contains('pp-ui-globo--anclado')) return null;
    const v = /^(arriba|abajo)$/.test(lado(el)), g = w.__globo;
    let an = g.w + (v ? 0 : 13), al = g.h + (v ? 13 : 0);
    const tope = parseFloat(el.style.maxWidth);
    if (tope > 0 && tope < an) { al = Math.ceil(an * al / tope); an = tope; }
    return { an, al };
  };
  Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { const c = caja(this); return c ? c.an : 0; } });
  Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { const c = caja(this); return c ? c.al : 0; } });
}

const b = banco.cargar(MODS, { antes: espias });
const { w, doc, PP } = b;
const UI = PP.ui;
t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
t.ok(!!UI, 'PP.ui existe');
['boton', 'panel', 'barra', 'globo', 'gemas', 'pasos', 'tarjeta', 'rotulo', 'icono', 'textura', 'tablero', 'estilos', 'contraste', 'limpiar'].forEach(n =>
  t.ok(typeof UI[n] === 'function', 'PP.ui.' + n + ' es una función'));
t.ok(!doc.getElementById('pp-ui-css'), 'al cargar no inyecta nada: la hoja llega con el primer componente');
t.igual(Object.keys(w).filter(k => /^(UI|PP|ui)$/.test(k)).length, 0, 'no deja globales nuevos');

/* ---------- La fuente: ES5 y sin relojes, guardado ni red ---------- */
const sinComentarios = FUENTE.replace(/\/\*[\s\S]*?\*\//g, '');
t.ok(!/=>|\blet\s|\bconst\s|\bclass\s|\bimport\s|`/.test(sinComentarios), 'la fuente es ES5 (sin flechas, let, const, class, import ni plantillas)');
t.ok(!/requestAnimationFrame|setTimeout|setInterval|localStorage|sessionStorage|document\.cookie|fetch\(|XMLHttpRequest/.test(sinComentarios), 'sin relojes propios, sin guardar y sin red');
t.ok(/^\s*\(function \(\) \{\s*'use strict';\s*var PP = window\.SAMSAN_PAPEL;\s*if \(!PP\) return;/.test(sinComentarios), 'empieza como pide el contrato');
t.ok(!/emoji|[\u{1F300}-\u{1FAFF}☀-➿]/u.test(sinComentarios), 'sin emoji del sistema');

/* ---------- Hoja de estilos ---------- */
const b1 = UI.boton({ texto: 'Play', primario: true });
const hoja = doc.querySelectorAll('style#pp-ui-css');
t.igual(hoja.length, 1, 'el primer componente inyecta un <style id="pp-ui-css">');
UI.boton({ texto: 'a' }); UI.panel({}); UI.gemas({}); UI.rotulo('x'); UI.estilos();
t.igual(doc.querySelectorAll('style').length, 1, 'y no se repite con más componentes');
t.ok(b.errores.length === 0, 'jsdom lee la hoja sin errores', b.errores);
const CSS = hoja[0].textContent;
/* Foco: el anillo va en :focus::after y se quita con :not(:focus-visible) en una regla aparte. Si un navegador no conoce
   :focus-visible descarta esa regla sola y el foco queda a la vista (antes se quedaba sin ninguno). */
const REGLAS = [...CSS.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), cuerpo: m[2] }));
const enLista = (r, s) => r.sel.split(',').map(x => x.trim()).indexOf(s) >= 0;
['.pp-ui-boton', '.pp-ui-tarjeta--boton'].forEach(c => {
  const aro = REGLAS.find(r => enLista(r, c + ':focus::after'));
  t.ok(!!aro && aro.sel.indexOf(':focus-visible') < 0 && /content:""/.test(aro.cuerpo) && /position:absolute/.test(aro.cuerpo),
    'anillo de foco en ' + c + ':focus::after, en una regla sin :focus-visible', aro && aro.sel);
  t.ok(!!aro && aro.cuerpo.indexOf('border:3px solid ' + UI.colores.foco) >= 0 && aro.cuerpo.indexOf('box-shadow:0 0 0 3px ' + UI.colores.focoClaro) >= 0,
    'el anillo de ' + c + ' es de dos tonos: banda oscura de 3 px y, por fuera, una clara', aro && aro.cuerpo);
  t.ok(!!aro && /left:-6px;top:-6px;right:-6px;bottom:-6px/.test(aro.cuerpo), 'la banda oscura de ' + c + ' queda a 3 px del borde, fuera del control', aro && aro.cuerpo);
  t.ok(REGLAS.some(r => r.sel === c + ':focus:not(:focus-visible):not(.is-foco)::after' && /display:none/.test(r.cuerpo)), 'y solo se quita con ' + c + ':focus:not(:focus-visible)');
  /* En Chrome, un outline en el control (aunque sea transparente) pasa su texto a suavizado en grises: al enfocar
     la tarjeta «Títeres» de la sala cambiaban 6460 px, letras incluidas, y no solo el anillo. El foco solo quita el
     contorno del navegador. */
  const pone = REGLAS.find(r => enLista(r, c + ':focus'));
  t.ok(!!pone && /^outline:none$/.test(pone.cuerpo.trim()), c + ':focus solo quita el contorno del navegador (el anillo es el ::after)', pone && pone.cuerpo);
});
t.ok(!REGLAS.some(r => /:focus/.test(r.sel) && /outline:(?!none)/.test(r.cuerpo)), 'ninguna regla de foco pinta un outline (cambia el suavizado del texto en Chrome)',
  REGLAS.filter(r => /:focus/.test(r.sel) && /outline:(?!none)/.test(r.cuerpo)).map(r => r.sel));
t.ok(REGLAS.filter(r => r.sel.indexOf(':focus-visible') >= 0).every(r => r.sel.indexOf(',') < 0), 'ninguna lista de selectores mezcla :focus-visible con otros (se perdería la regla entera)');
t.ok(!REGLAS.some(r => /:focus$/.test(r.sel) && /outline:none/.test(r.cuerpo) && !REGLAS.some(q => enLista(q, r.sel.split(',')[0].trim() + '::after') && /border:3px solid/.test(q.cuerpo))),
  'ningún :focus quita el contorno sin poner el anillo');
/* La viñeta del tablero y las sombras de contacto oscurecen el cartón: el texto y el foco también deben verse ahí. */
const vineta = (REGLAS.find(r => r.sel === '.pp-ui-tablero') || { cuerpo: '' }).cuerpo.match(/rgba\(42,30,20,(\.\d+)\) 100%/);
const mezcla = (hex, a) => { const n = parseInt(hex.slice(1), 16), s = [42, 30, 20]; return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map((v, i) => Math.round(v * (1 - a) + s[i] * a).toString(16).padStart(2, '0')).join(''); };
/* La banda oscura del anillo va de 3 a 6 px fuera del control: abajo cae sobre la sombra de contacto del control
   (3px Ypx 3px, la más densa). En la sala, el azul de antes daba ahí 2:1 contra el kraft sombreado y la tarjeta
   «Títeres» quedaba con 1365 px de anillo fuerte donde hacían falta 1398. Se pide 3:1 sola, sin ayuda del tono claro. */
const contacto = Math.max(...[...CSS.matchAll(/3px \d+px 3px rgba\(42,30,20,(\.\d+)\)/g)].map(m => +m[1]));
['crema', 'kraft', 'kraftOscuro', 'tarjeta', 'globo', 'carton', 'primario'].forEach(f => {
  const a = UI.contraste(UI.colores.foco, UI.colores[f]);
  t.ok(a >= 3, 'la banda oscura del foco llega a 3:1 sola sobre ' + f, +a.toFixed(2));
});
['kraft', 'crema'].forEach(f => {
  const a = UI.contraste(UI.colores.foco, mezcla(UI.colores[f], contacto));
  t.ok(contacto > 0.3 && a >= 3, 'y sobre el ' + f + ' bajo la sombra de contacto más densa de un control (' + contacto + ')', +a.toFixed(2));
});
t.ok(UI.contraste(UI.colores.focoClaro, UI.colores.kraftOscuro) >= 3, 'la banda clara se ve sobre la barra (kraftOscuro)');
t.ok(UI.pares.some(p => p[0] === 'foco' && p[1] === 'kraftOscuro') && UI.pares.some(p => p[0] === 'foco' && p[1] === 'tarjeta'), 'las parejas de foco con la barra y con la tarjeta están declaradas');
t.ok(!!vineta && UI.contraste(UI.colores.tinta, mezcla(UI.colores.kraft, +vineta[1])) >= 4.5, 'tinta sobre la esquina más oscura del tablero sigue en AA',
  vineta && +UI.contraste(UI.colores.tinta, mezcla(UI.colores.kraft, +vineta[1])).toFixed(2));
/* Un globo solo informa: nada de él recibe toques (antes la hoja le robaba el toque a la pieza de abajo). */
t.ok(REGLAS.filter(r => r.sel.indexOf('pp-ui-globo') >= 0).every(r => !/pointer-events:auto/.test(r.cuerpo)) && /\.pp-ui-globo\{[^}]*pointer-events:none/.test(CSS),
  'ninguna regla del globo pone pointer-events:auto');
const anclado = (REGLAS.find(r => r.sel === '.pp-ui-globo.pp-ui-globo--anclado') || { cuerpo: '' }).cuerpo;
t.ok(/max-width:min\(260px,70%\)/.test(anclado) && !/vw/.test(anclado), 'el ancho tope del globo anclado sale de la escena, no de la ventana', anclado);
t.ok(!/background-image/.test((REGLAS.find(r => r.sel === '.pp-ui-globo__pico') || { cuerpo: 'background-image' }).cuerpo), 'el pico no lleva una segunda capa de fibra (se veía más oscuro que la hoja)');
/* Tarjeta elegida y apagada: la regla que le conserva el marco va después de la de apagado y pesa más. */
const iApagada = CSS.indexOf('.pp-ui-tarjeta--boton:disabled,'), iElegidaApagada = CSS.indexOf('.pp-ui-tarjeta--boton.is-elegida:disabled');
const elegidaApagada = (REGLAS.find(r => r.sel.split(',').indexOf('.pp-ui-tarjeta--boton.is-elegida:disabled') >= 0) || { cuerpo: '' }).cuerpo;
t.ok(iApagada > 0 && iElegidaApagada > iApagada && elegidaApagada.indexOf('box-shadow:0 0 0 4px ' + UI.colores.primario) >= 0 && /border-style:solid/.test(elegidaApagada),
  'una tarjeta elegida y apagada conserva su marco de 4 px', elegidaApagada);
t.ok(/@media \(prefers-reduced-motion:reduce\)\{[^}]*animation:none!important;transition:none!important/.test(CSS), 'con movimiento reducido no hay animaciones ni transiciones');
t.ok(/@media \(prefers-reduced-motion:no-preference\)\{[^@]*transition:/.test(CSS) && !/^\.pp-ui-boton\{[^}]*transition:/m.test(CSS), 'las transiciones solo existen si el sistema no pide menos movimiento');
t.ok(/\.pp-ui-barra\{[^}]*position:fixed[^}]*bottom:0[^}]*env\(safe-area-inset-bottom/.test(CSS), 'la barra es fija abajo y respeta el área segura');
t.ok(/\.pp-ui-barra\{[^}]*max-width:100vw/.test(CSS), 'la barra no se estira más allá de la pantalla aunque algo desborde la página');
t.ok(/\.pp-ui-boton\{[^}]*min-width:64px;min-height:64px/.test(CSS), 'botón de 64 px de alto o más');
t.ok(/\.pp-ui-boton--chico\{[^}]*min-width:48px;min-height:48px/.test(CSS), 'botón chico de 48 px (nunca menos de 44)');
t.ok(/\.pp-ui-tarjeta\{[^}]*min-width:64px;min-height:64px/.test(CSS) && /\.pp-ui-gemas\{[^}]*min-height:44px/.test(CSS), 'tarjeta y contador con su mínimo');
const minimos = (CSS.match(/min-(?:width|height):(\d+)px/g) || []).map(x => +x.match(/\d+/)[0]);
const tocables = (CSS.match(/\.pp-ui-(?:boton|tarjeta)[^{]*\{[^}]*min-(?:width|height):(\d+)px/g) || []).map(x => +x.match(/min-(?:width|height):(\d+)px/)[1]);
t.ok(tocables.length >= 3 && tocables.every(x => x >= 44), 'ningún mínimo de botón o tarjeta baja de 44 px', tocables);
t.ok(minimos.length > 0, 'hay mínimos declarados');
const letras = [...CSS.matchAll(/font:\d+ (\d+)px/g), ...CSS.matchAll(/font-size:(\d+)px/g)].map(m => +m[1]);
t.ok(letras.length >= 8 && Math.min(...letras) >= 16, 'todo tamaño de letra es de 16 px o más', letras);
t.ok(CSS.split("'Nunito',system-ui").length - 1 >= 8 && !/font:[^;}]*(Arial|Helvetica|Times)/.test(CSS), "la fuente es 'Nunito', system-ui");
t.ok(!/border[^;}]*#000|outline[^;}]*#000|border[^;}]*black/.test(CSS), 'sin contornos negros duros');
t.ok(/box-shadow:[^;}]*rgba\(42,30,20/.test(CSS), 'las sombras son cálidas (el tono de sombra del núcleo)');
t.ok(/\.pp-ui-boton:active:not\(:disabled\)[^{]*\{transform:translateY\(2px\);box-shadow:inset[^;}]*0 1px 1px/.test(CSS), 'pulsado: baja 2 px y pierde la sombra');
t.ok(/\.pp-ui-boton:disabled/.test(CSS) && /@media \(hover:hover\)\{\.pp-ui-boton:hover/.test(CSS), 'estados deshabilitado y hover');
/* En Chrome real el hover le ganaba al pulsado (pesaba más): pulsado va después y con el mismo peso. */
t.ok(CSS.indexOf('.pp-ui-boton:active:not(:disabled):not(.is-apagado)') > CSS.indexOf('.pp-ui-boton--primario:hover:not(:disabled):not(.is-apagado)') && CSS.indexOf('.pp-ui-boton--primario:hover') > 0,
  'pulsado le gana al hover: va después y pesa lo mismo');
t.ok(CSS.indexOf('.pp-ui-tarjeta--boton.is-elegida:hover:not(:disabled)') > 0 && CSS.indexOf('.pp-ui-tarjeta--boton.is-elegida:active:not(:disabled)') > CSS.indexOf('.pp-ui-tarjeta--boton.is-elegida:hover:not(:disabled)'),
  'una tarjeta elegida conserva su marco con el puntero encima y al pulsarla');
t.ok(!/%\s*(?:done|hecho)|porcentaje/i.test(CSS + sinComentarios.replace(/100%|50%|\d+(\.\d+)?%/g, '')), 'nada de porcentajes de avance');
t.ok(/--pp-fibra:url\("data:image\/png/.test(CSS) && typeof w.URL.createObjectURL !== 'function', 'sin URL.createObjectURL (jsdom), la fibra del papel va como dataURL en la variable');

/* ---------- Contraste AA con los colores declarados ---------- */
t.cerca(UI.contraste('#000000', '#FFFFFF'), 21, 'contraste de negro sobre blanco = 21', 0.01);
t.cerca(UI.contraste('#FFFFFF', '#FFFFFF'), 1, 'contraste de un color consigo mismo = 1', 0.001);
t.igual(UI.contraste('rojo', '#FFFFFF'), 0, 'contraste con un color mal escrito devuelve 0');
t.ok(Array.isArray(UI.pares) && UI.pares.length >= 8, 'hay parejas texto/fondo declaradas');
UI.pares.forEach(p => {
  const [texto, fondo, minimo] = p, r = UI.contraste(UI.colores[texto], UI.colores[fondo]);
  t.ok(r >= minimo, 'contraste ' + texto + ' sobre ' + fondo + ' >= ' + minimo, +r.toFixed(2));
  t.ok(CSS.indexOf(UI.colores[texto]) >= 0 && CSS.indexOf(UI.colores[fondo]) >= 0, 'la hoja usa ' + texto + ' y ' + fondo);
});
/* Cada regla con letra propia declara un color de texto y un fondo que están en las parejas. */
const porHex = {}; Object.keys(UI.colores).forEach(k => { porHex[UI.colores[k]] = k; });
const reglas = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /(^|;)color:#/.test(m[2]) && /background-color:#/.test(m[2]));
t.ok(reglas.length >= 7, 'hay reglas con color de texto y de fondo', reglas.length);
reglas.forEach(m => {
  const c = m[2].match(/(?:^|;)color:(#[0-9A-Fa-f]{6})/)[1], f = m[2].match(/background-color:(#[0-9A-Fa-f]{6})/)[1];
  t.ok(UI.pares.some(p => p[0] === porHex[c] && p[1] === porHex[f]) && UI.contraste(c, f) >= 4.5, 'pareja declarada y AA en ' + m[1].trim().slice(0, 40), c + ' sobre ' + f);
});
t.ok(UI.contraste(UI.colores.tinta, UI.colores.crema) < UI.contraste('#000000', UI.colores.crema) && UI.contraste('#B9A98F', UI.colores.crema) < 4.5, 'la prueba de contraste sí rechaza un gris claro sobre crema');

/* ---------- Botón ---------- */
t.ok(b1.tagName === 'BUTTON' && b1.type === 'button', 'boton devuelve un <button type="button">');
t.ok(b1.classList.contains('pp-ui-boton') && b1.classList.contains('pp-ui-boton--primario') && !b1.classList.contains('pp-ui-boton--chico'), 'clases del botón principal');
t.igual(b1.textContent, 'Play', 'el texto llega por parámetro');
let pulsos = 0, ultimo = null;
const b2 = UI.boton({ texto: 'Check', chico: true, icono: 'bien', alPulsar: (e, el) => { pulsos++; ultimo = el; } });
t.ok(b2.classList.contains('pp-ui-boton--chico') && b2.firstChild.classList.contains('pp-ui-icono') && b2.lastChild.textContent === 'Check', 'botón chico con ícono delante del texto');
b2.click();
t.ok(pulsos === 1 && ultimo === b2, 'alPulsar corre al pulsar y recibe el botón');
b2.apagar(); b2.click();
t.ok(b2.disabled === true && pulsos === 1, 'apagado no llama a alPulsar');
b2.apagar(false); b2.click();
t.ok(b2.disabled === false && pulsos === 2, 'apagar(false) lo vuelve a encender');
const b3 = UI.boton({ texto: 'Next', icono: 'flecha', iconoAlFinal: true });
t.ok(b3.lastChild.classList.contains('pp-ui-icono') && b3.firstChild.textContent === 'Next', 'iconoAlFinal pone el ícono después del texto');
const b4 = UI.boton({ icono: 'menu', nombre: 'Menu' });
t.ok(b4.getAttribute('aria-label') === 'Menu' && b4.classList.contains('pp-ui-boton--icono') && b4.textContent === '', 'botón solo de ícono con nombre accesible');
t.ok(b4.querySelector('.pp-ui-icono').getAttribute('aria-hidden') === 'true', 'el ícono es decorativo');
/* Un botón sin texto ni nombre no tiene nombre accesible: el motor avisa con console.warn (no inventa uno). */
const avisos = [], warnReal = w.console.warn;
w.console.warn = m => avisos.push(String(m));
const b5 = UI.boton();
t.ok(b5.tagName === 'BUTTON' && b5.textContent === '' && !b5.hasAttribute('aria-label') && !b5.disabled, 'sin opciones: un botón vacío, sin texto inventado');
t.ok(avisos.length === 1 && /nombre/.test(avisos[0]), 'y avisa con console.warn que le falta el nombre', avisos);
const bCasa = UI.boton({ icono: 'casa' });
t.ok(avisos.length === 2 && !bCasa.hasAttribute('aria-label'), 'un botón solo de ícono sin nombre también avisa', avisos.length);
UI.boton({ icono: 'casa', nombre: 'Home' }); UI.boton({ texto: 'Go' }); UI.boton({ texto: 0 });
t.igual(avisos.length, 2, 'con nombre o con texto (también 0) no avisa');
w.console.warn = warnReal;
b5.click();
t.ok(true, 'un botón sin alPulsar se pulsa sin error');
t.igual(UI.boton({ texto: 'Off', apagado: true }).disabled, true, 'apagado: true nace deshabilitado');
t.igual(b4.pon('Menu').textContent, 'Menu', 'pon(texto) agrega el texto a un botón de solo ícono');
t.ok(!b4.classList.contains('pp-ui-boton--icono'), 'y deja de ser cuadrado');
t.igual(b1.pon('Go').textContent, 'Go', 'pon(texto) cambia el texto');
const nodoIcono = doc.createElement('em');
t.ok(UI.boton({ icono: nodoIcono, texto: 'x' }).firstChild === nodoIcono, 'el ícono también puede ser un nodo');
t.igual(UI.boton({ texto: '<b>x</b>' }).querySelectorAll('b').length, 0, 'el texto nunca se lee como HTML');
/* pon(undefined) y pon(null) escribían «undefined» y «null» en el botón. */
const b6 = UI.boton({ texto: 'A', icono: 'bien' });
t.ok(b6.pon(undefined).textContent === '' && b6.pon(null).textContent === '', 'pon(undefined) y pon(null) dejan el botón sin texto, no con «undefined»', b6.textContent);
t.ok(b6.classList.contains('pp-ui-boton--icono') && !b6.querySelector('.pp-ui-boton__texto'), 'y vuelve a ser un botón cuadrado de solo ícono');
t.ok(b6.pon('B').textContent === 'B' && !b6.classList.contains('pp-ui-boton--icono') && b6.lastChild.textContent === 'B', 'pon(texto) después le devuelve el texto, tras el ícono');
t.ok(b3.pon(null).pon('Go on').firstChild.textContent === 'Go on' && b3.lastChild.classList.contains('pp-ui-icono'), 'con iconoAlFinal el texto vuelve antes del ícono');
t.igual(UI.boton({ texto: 'A' }).pon(0).textContent, '0', 'pon(0) sí escribe el cero');
/* La clase is-apagado (la de la hoja de estados) se veía apagada pero respondía. */
let pulsosClase = 0;
const b7 = UI.boton({ texto: 'x', alPulsar: () => { pulsosClase++; } });
b7.classList.add('is-apagado'); b7.click();
t.igual(pulsosClase, 0, 'un botón con la clase is-apagado no llama a alPulsar');
b7.classList.remove('is-apagado'); b7.click();
t.igual(pulsosClase, 1, 'y sin la clase vuelve a responder');

/* ---------- Panel ---------- */
const hijo = doc.createElement('p'); hijo.textContent = 'cuerpo';
const p1 = UI.panel({ titulo: 'Sort', contenido: hijo });
t.ok(p1.tagName === 'SECTION' && p1.classList.contains('pp-ui-panel'), 'panel devuelve una <section>');
t.ok(p1.querySelector('h2.pp-ui-panel__titulo').textContent === 'Sort' && p1.cuerpo.firstChild === hijo, 'panel con título y contenido');
t.igual(p1.querySelectorAll('.pp-ui-cinta').length, 2, 'por defecto, cinta en las dos esquinas');
t.igual(UI.panel({ cinta: 'arriba' }).querySelectorAll('.pp-ui-cinta--arriba').length, 1, "cinta: 'arriba' pone una");
t.igual(UI.panel({ cinta: false }).querySelectorAll('.pp-ui-cinta').length, 0, 'cinta: false no pone ninguna');
t.ok([...p1.querySelectorAll('.pp-ui-cinta')].every(c => c.getAttribute('aria-hidden') === 'true'), 'la cinta es decorativa');
const p2 = UI.panel({ contenido: ['uno', doc.createElement('i'), '<b>dos</b>', null] });
t.ok(!p2.querySelector('h2') && p2.cuerpo.childNodes.length === 3 && p2.querySelectorAll('b').length === 0, 'sin título no hay <h2>; una lista mezcla textos y nodos, y el texto no es HTML');
t.igual(p2.pon('otro').cuerpo.textContent, 'otro', 'pon(contenido) reemplaza el cuerpo');
t.igual(UI.panel().cuerpo.childNodes.length, 0, 'sin opciones: una hoja vacía');

/* ---------- Barra ---------- */
const barra = UI.barra({ nombre: 'Actions', botones: [{ texto: 'Hint', chico: true }, b1, null, 'x'] });
t.ok(barra.getAttribute('role') === 'group' && barra.getAttribute('aria-label') === 'Actions', 'barra con rol de grupo y nombre');
t.ok(barra.children.length === 2 && barra.children[0].tagName === 'BUTTON' && barra.children[1] === b1, 'acepta opciones de botón y elementos, e ignora lo demás');
t.ok(!barra.classList.contains('pp-ui-barra--suelta') && UI.barra({ fija: false }).classList.contains('pp-ui-barra--suelta'), 'fija por defecto; fija: false la deja en el flujo');
t.igual(UI.barra().children.length, 0, 'sin botones no revienta');
t.igual(barra.pon([b2]).children.length, 1, 'pon(botones) los cambia');

/* ---------- Globo ---------- */
const llamadas = [];
let soltado = 0, pedidos = 0;
const caja = doc.createElement('div'); doc.body.appendChild(caja);
const Efalsa = { ancla(n, el, o) { llamadas.push([n, el, o]); caja.appendChild(el); return () => { soltado++; if (el.parentNode === caja) caja.removeChild(el); }; }, pedir() { pedidos++; } };
const nodo = { id: 'casa', x: 10, y: 20 };
const g1 = UI.globo(Efalsa, nodo, { texto: 'Hello', lado: 'derecha', dx: 4 });
t.ok(llamadas.length === 1 && llamadas[0][0] === nodo && llamadas[0][1] === g1, 'globo llama a E.ancla(nodo, el, o)');
t.ok(llamadas[0][2].lado === 'derecha' && llamadas[0][2].dx === 4 && llamadas[0][2].dy === 0, 'y le pasa el lado y el desplazamiento', llamadas[0][2]);
t.ok(g1.anclado === true && g1.classList.contains('pp-ui-globo--anclado') && g1.classList.contains('pp-ui-globo--derecha') && g1.parentNode === caja, 'queda anclado en la escena, con la clase de su lado');
const hojaG = g1.querySelector('.pp-ui-globo__hoja');
t.ok(hojaG.getAttribute('aria-live') === 'polite' && g1.querySelector('.pp-ui-globo__texto').textContent === 'Hello', 'aria-live="polite" y el texto en HTML');
t.ok(g1.querySelector('.pp-ui-globo__pico').getAttribute('aria-hidden') === 'true', 'el pico es decorativo');
t.ok(g1.pon('Bye') === g1 && g1.textContent === 'Bye' && pedidos === 1, 'pon(texto) cambia el texto y pide un cuadro a la escena');
g1.quitar();
t.ok(soltado === 1 && g1.parentNode === null, 'quitar() suelta el ancla y saca el elemento');
g1.quitar();
t.igual(soltado, 1, 'quitar() dos veces no suelta dos veces');
let quitadoObj = 0;
const g2 = UI.globo({ ancla(n, el) { caja.appendChild(el); return { quitar() { quitadoObj++; } }; } }, nodo, { texto: 'a', lado: 'no existe' });
t.ok(g2.lado === 'arriba' && g2.classList.contains('pp-ui-globo--arriba'), 'un lado que no existe cae en arriba');
g2.quitar();
t.ok(quitadoObj === 1 && g2.parentNode === null, 'si E.ancla devuelve un objeto con quitar(), también lo usa');
const g3 = UI.globo(null, null, { texto: 'Loose' });
t.ok(g3.anclado === false && !g3.classList.contains('pp-ui-globo--anclado') && g3.parentNode === null && g3.textContent === 'Loose', 'sin escena devuelve el globo suelto');
t.ok(UI.globo({}, nodo, { texto: 'x' }).anclado === false && UI.globo(Efalsa, null, { texto: 'x' }).anclado === false, 'escena sin ancla, o sin nodo: suelto');
const g4 = UI.globo({ ancla() { throw new Error('a propósito'); } }, nodo, { texto: 'x' });
t.ok(g4.anclado === false && !g4.classList.contains('pp-ui-globo--anclado'), 'si E.ancla falla, degrada a suelto sin lanzar error');
g4.quitar(); g3.pon(null);
t.igual(g3.textContent, '', 'pon(null) lo deja vacío');
t.igual(UI.globo().textContent, '', 'sin argumentos: un globo vacío y suelto');
/* Una escena ya destruida devuelve una función vacía y no pone el globo en la página: antes decía anclado igual. */
const g5 = UI.globo({ ancla() { return function () {}; } }, nodo, { texto: 'x' });
t.ok(g5.anclado === false && !g5.classList.contains('pp-ui-globo--anclado') && g5.parentNode === null, 'si la escena no lo pone en la página, el globo queda suelto y lo dice');
/* Dos globos sobre el mismo nodo se encimaban: el nuevo quita al anterior. */
const nodoB = { x: 1, y: 2 };
const ga = UI.globo(Efalsa, nodoB, { texto: 'one' }), gb = UI.globo(Efalsa, nodoB, { texto: 'two' });
t.ok(ga.parentNode === null && ga.anclado === false && gb.parentNode === caja && gb.anclado === true && nodoB.ppGlobo === gb, 'un globo nuevo sobre el mismo nodo quita al anterior');
gb.quitar();
t.ok(nodoB.ppGlobo === null && gb.anclado === false && gb.parentNode === null, 'quitar() deja anclado en false y libera el nodo');
const gf = UI.globo(Efalsa, Object.freeze({ x: 1, y: 1 }), { texto: 'x' });
t.ok(gf.anclado === true && gf.parentNode === caja, 'un punto de solo lectura también sirve de ancla');
gf.quitar();
t.ok(typeof g1.acomodar === 'function' && g3.acomodar() === g3 && g1.acomodar() === g1, 'acomodar() en un globo suelto o ya quitado no hace nada ni lanza error');

/* ---------- Gemas ---------- */
const gm = UI.gemas({ n: 3, nombre: 'Gems' });
t.ok(gm.getAttribute('role') === 'img' && gm.getAttribute('aria-label') === 'Gems 3' && gm.querySelector('.pp-ui-gemas__n').textContent === '3', 'gemas con su cuenta y su nombre accesible');
t.ok(!!gm.querySelector('.pp-ui-icono[data-icono="gema"]'), 'lleva la gema de papel');
gm.pon(5);
t.ok(gm.n === 5 && gm.querySelector('.pp-ui-gemas__n').textContent === '5' && gm.getAttribute('aria-label') === 'Gems 5', 'pon(n) cambia la cuenta y el nombre');
t.ok(gm.querySelector('.pp-ui-gemas__n').classList.contains('pp-ui-salta'), 'al cambiar, el número salta');
gm.pon('muchas');
t.igual(gm.n, 5, 'pon con algo que no es un número no cambia nada');
/* Un dato que falta no borra las gemas a la vista del niño: null, '' y compañía valían 0. */
[null, '', '  ', [], {}, true, false, undefined, NaN].forEach(x => { gm.pon(x); t.igual(gm.n, 5, 'gemas.pon(' + JSON.stringify(x) + ') no cambia la cuenta'); });
t.ok(UI.gemas({ n: null }).n === 0 && UI.gemas({ n: '' }).n === 0 && UI.gemas({ n: '7' }).n === 7, 'al nacer, un dato que falta es cero y un número escrito como texto sí cuenta');
gm.pon(-4);
t.igual(gm.n, 0, 'nunca baja de cero');
t.ok(UI.gemas().n === 0 && UI.gemas().getAttribute('aria-label') === '0', 'sin opciones: cero y sin nombre inventado');
t.ok(!/%/.test(gm.textContent + gm.getAttribute('aria-label')), 'sin porcentajes');

/* ---------- Pasos ---------- */
const ps = UI.pasos({ total: 5, hecho: 2, nombre: 'Step' });
const puntos = () => [...ps.querySelectorAll('.pp-ui-pasos__p')];
t.igual(puntos().length, 5, 'un punto por paso');
t.igual(puntos().map(x => x.classList.contains('is-hecho') ? 'h' : x.classList.contains('is-actual') ? 'a' : '-').join(''), 'hha--', 'hechos, el que toca y los que faltan');
t.ok(ps.getAttribute('role') === 'img' && ps.getAttribute('aria-label') === 'Step 2 / 5' && ps.textContent === '', 'nombre accesible por pasos, sin texto visible');
ps.pon(5);
t.ok(ps.hecho === 5 && puntos().every(x => x.classList.contains('is-hecho')), 'pon(total) los marca todos');
ps.pon(9);
t.igual(ps.hecho, 5, 'no pasa del total');
ps.pon('x');
t.igual(ps.hecho, 5, 'pon con algo que no es un número no cambia nada');
[null, '', [], true].forEach(x => { ps.pon(x); t.igual(ps.hecho, 5, 'pasos.pon(' + JSON.stringify(x) + ') no cambia el avance'); });
const muchos = UI.pasos({ total: 20000 });
t.ok(muchos.total === 60 && muchos.querySelectorAll('.pp-ui-pasos__p').length === 60, 'un total disparatado se queda en 60 puntos', muchos.total);
t.igual(UI.pasos({ total: 3, hecho: 1, nombre: 'Paso', separador: ' de ' }).getAttribute('aria-label'), 'Paso 1 de 3', 'el separador del nombre accesible llega por parámetro');
t.igual(UI.pasos({ total: 3, hecho: 1, separador: null }).getAttribute('aria-label'), '1 / 3', 'sin separador usa « / »');
ps.pon(0);
t.igual(puntos().map(x => x.classList.contains('is-actual') ? 'a' : '-').join(''), 'a----', 'en cero, toca el primero');
t.ok(UI.pasos().total === 1 && UI.pasos({ total: -3 }).total === 1 && UI.pasos({ total: 'x' }).total === 1, 'un total que no sirve deja un paso');
t.ok(!/%/.test(ps.getAttribute('aria-label')) && !/percent|score|correct|acierto/i.test(sinComentarios.replace(/nunca porcentajes ni aciertos/g, '')), 'nunca porcentajes ni aciertos');

/* ---------- Tarjeta ---------- */
const tj = UI.tarjeta({ contenido: 'Plain' });
t.ok(tj.tagName === 'DIV' && tj.textContent === 'Plain' && !tj.classList.contains('pp-ui-tarjeta--boton'), 'tarjeta sin alPulsar es un <div>');
let toques = 0;
const tb = UI.tarjeta({ contenido: [UI.icono('estrella', 40), 'Star'], alPulsar: (e, el) => { toques++; el.elegir(!el.elegida); }, nombre: 'Star card' });
t.ok(tb.tagName === 'BUTTON' && tb.type === 'button' && tb.getAttribute('aria-label') === 'Star card', 'con alPulsar es un <button type="button">');
tb.click();
t.ok(toques === 1 && tb.elegida === true && tb.classList.contains('is-elegida') && tb.getAttribute('aria-pressed') === 'true', 'elegir() la marca también para el lector de pantalla');
tb.click();
t.ok(tb.elegida === false && tb.getAttribute('aria-pressed') === 'false' && !tb.classList.contains('is-elegida'), 'y la desmarca');
const tOff = UI.tarjeta({ contenido: 'Off', alPulsar: () => { toques += 100; }, apagado: true });
tOff.click();
t.ok(tOff.disabled && toques === 2, 'una tarjeta apagada no responde');
t.ok(UI.tarjeta({ elegida: true }).classList.contains('is-elegida') && !UI.tarjeta({ elegida: true }).hasAttribute('aria-pressed'), 'elegida: true la marca; un <div> no lleva aria-pressed');
t.igual(UI.tarjeta().childNodes.length, 0, 'sin opciones: una tarjeta vacía');
/* La tarjeta no tenía apagar(), y `apagado` en una tarjeta sin alPulsar se ignoraba en silencio. */
let toquesAp = 0;
const tAp = UI.tarjeta({ contenido: 'x', alPulsar: () => { toquesAp++; }, elegida: true });
t.ok(typeof tAp.apagar === 'function' && tAp.apagar() === tAp && tAp.disabled === true && tAp.apagada === true && tAp.classList.contains('is-apagado'), 'tarjeta.apagar() la apaga, como el botón');
tAp.click();
t.ok(toquesAp === 0 && tAp.elegida === true && tAp.classList.contains('is-elegida') && tAp.getAttribute('aria-pressed') === 'true', 'apagada no responde y sigue marcada como elegida');
if (tAp.apagar) tAp.apagar(false);
tAp.click();
t.ok(toquesAp === 1 && tAp.disabled === false && !tAp.classList.contains('is-apagado'), 'apagar(false) la vuelve a encender');
const tDiv = UI.tarjeta({ contenido: 'x', apagado: true });
t.ok(tDiv.tagName === 'DIV' && tDiv.apagada === true && tDiv.classList.contains('is-apagado'), 'una tarjeta sin alPulsar con apagado: true también se ve apagada');
t.ok(/\.pp-ui-tarjeta\.is-apagado/.test(CSS) && tOff.classList.contains('is-apagado'), 'y la hoja tiene el estilo de esa clase');

/* ---------- Rótulo y tablero ---------- */
const ro = UI.rotulo('LEVEL 2');
t.ok(ro.tagName === 'P' && ro.classList.contains('pp-ui-rotulo') && ro.textContent === 'LEVEL 2', 'rotulo devuelve un <p> con su texto');
t.igual(UI.rotulo().textContent, '', 'sin texto queda vacío, no "undefined"');
const tab = UI.tablero({ contenido: [p1, ro] });
t.ok(tab.classList.contains('pp-ui-tablero') && tab.children.length === 2 && UI.tablero().children.length === 0, 'tablero con contenido, y vacío sin opciones');

/* ---------- Íconos ---------- */
let piezas = 0; const piezaReal = PP.pieza;
PP.pieza = function (o) { piezas++; return piezaReal.call(PP, o); };
UI.limpiar();
const i1 = UI.icono('gema', 24);
t.ok(i1.tagName === 'SPAN' && i1.style.width === '24px' && i1.style.height === '24px' && i1.getAttribute('aria-hidden') === 'true', 'icono devuelve un <span> decorativo del tamaño pedido');
const img1 = i1.querySelector('img');
t.ok(!!img1 && /^data:image\/png/.test(img1.getAttribute('src')) && img1.getAttribute('alt') === '', 'con la pieza de papel como imagen');
t.ok(parseFloat(img1.style.width) > 24 && parseFloat(img1.style.left) < 0, 'la imagen sobresale del span: ahí van las sombras', [img1.style.width, img1.style.left]);
const i2 = UI.icono('gema', 24);
t.ok(piezas === 1 && i2 !== i1 && i2.querySelector('img').getAttribute('src') === img1.getAttribute('src'), 'el segundo ícono igual sale de la caché (una sola pieza dibujada)', piezas);
UI.icono('gema', 48);
t.igual(piezas, 2, 'otro tamaño es otra pieza');
const todos = UI.iconos.concat(['flecha-der']).map(n => UI.icono(n, 32));
t.ok(UI.iconos.length >= 11 && todos.every(x => !!x.querySelector('img')), 'todos los íconos de la lista se dibujan', UI.iconos);
['gema', 'estrella', 'flecha', 'flecha-izq', 'sonido', 'repetir', 'pista', 'menu', 'cerrar', 'bien', 'casa'].forEach(n => t.ok(UI.iconos.indexOf(n) >= 0, 'está el ícono ' + n));
const raro = UI.icono('no-existe', 30);
t.ok(raro.tagName === 'SPAN' && raro.childNodes.length === 0 && raro.style.width === '30px', 'un ícono que no existe: span vacío del mismo tamaño');
t.ok(UI.icono('constructor', 20).childNodes.length === 0 && UI.icono('toString', 20).childNodes.length === 0, 'nombres heredados de Object no cuentan como íconos');
t.ok(UI.icono('gema').style.width === '32px' && UI.icono('gema', -5).style.width === '32px' && UI.icono('gema', 'x').style.width === '32px', 'sin tamaño, o con uno que no sirve, mide 32 px');
t.ok(UI.icono('gema', 0.4).style.width === '32px' && UI.icono('gema', Infinity).style.width === '32px' && UI.icono('gema', NaN).style.height === '32px',
  'un tamaño de menos de 1 px o infinito también cae en 32 px (antes daba un ícono de 0 px)', [UI.icono('gema', 0.4).style.width, UI.icono('gema', Infinity).style.width]);
t.igual(UI.icono('gema', 1.4).style.width, '1px', 'y de 1 px para arriba se respeta, redondeado');
t.ok(!!UI.icono('flecha', 32, { color: '#123456' }).querySelector('img'), 'acepta otro color');
PP.pieza = function () { throw new Error('a propósito'); };
UI.limpiar();
t.igual(UI.icono('gema', 26).childNodes.length, 0, 'si la pieza falla, el ícono queda vacío y no lanza error');
PP.pieza = piezaReal; UI.limpiar();

/* ---------- Texturas ---------- */
let urls = 0; const tdu = w.HTMLCanvasElement.prototype.toDataURL;
w.HTMLCanvasElement.prototype.toDataURL = function () { urls++; return tdu.apply(this, arguments); };
const k1 = UI.textura('kraft'), c1 = UI.textura('crema'), f1 = UI.textura('fibra');
t.ok([k1, c1, f1].every(u => /^data:image\//.test(u)), 'textura kraft, crema y fibra devuelven un dataURL');
t.ok(UI.textura('kraft') === k1 && urls === 3, 'cada textura se genera una sola vez', urls);
t.igual(UI.textura('mármol'), '', 'una textura que no existe devuelve ""');
t.igual(UI.textura(), '', 'sin nombre devuelve ""');
w.HTMLCanvasElement.prototype.toDataURL = function () { throw new Error('a propósito'); };
UI.limpiar();
t.igual(UI.textura('crema'), '', 'si el lienzo no se deja exportar, devuelve "" sin lanzar error');
w.HTMLCanvasElement.prototype.toDataURL = tdu; UI.limpiar();

t.igual(w.__relojes, 0, 'ningún componente usa setTimeout, setInterval ni requestAnimationFrame');
t.igual(PP.reloj.suscritos(), 0, 'y ninguno se suscribe al reloj (solo lo hace un globo sobre un nodo de escena.js, mientras exista: ver más abajo)');
t.ok(b.errores.length === 0, 'sin errores al final', b.errores);

/* ---------- Movimiento reducido y fibra apagada ---------- */
const q = banco.cargar(MODS, { reducido: true });
q.PP.ajustes.movimiento = false; q.PP.ajustes.fibra = false;
const qb = q.PP.ui.boton({ texto: 'x' }), qg = q.PP.ui.gemas({ n: 1 }), qt = q.PP.ui.tarjeta({}), qgl = q.PP.ui.globo(null, null, { texto: 'x' });
t.ok([qb, qg, qt, qgl].every(e => e.classList.contains('pp-ui--quieto')), 'con PP.ajustes.movimiento en false los componentes nacen quietos');
qg.pon(2);
t.ok(qg.n === 2 && !qg.querySelector('.pp-ui-gemas__n').classList.contains('pp-ui-salta'), 'y el número cambia sin saltar');
t.ok(/--pp-fibra:none/.test(q.doc.getElementById('pp-ui-css').textContent), 'con PP.ajustes.fibra en false la hoja no lleva textura');
t.ok(!b1.classList.contains('pp-ui--quieto'), 'con movimiento normal no llevan esa clase');
t.ok(q.errores.length === 0, 'sin errores', q.errores);

/* ---------- Sin Canvas ---------- */
const s = banco.cargar(MODS, { sinCanvas: true });
const SU = s.PP.ui;
const si = SU.icono('estrella', 28);
t.ok(si.tagName === 'SPAN' && si.childNodes.length === 0 && si.style.width === '28px' && si.style.height === '28px', 'sin Canvas, el ícono es un span vacío del tamaño correcto');
t.ok(SU.textura('kraft') === '' && SU.textura('fibra') === '', 'sin Canvas, las texturas devuelven ""');
const sb = SU.boton({ texto: 'Play', icono: 'flecha', primario: true }), sg = SU.gemas({ n: 2, nombre: 'Gems' });
t.ok(sb.textContent === 'Play' && sg.getAttribute('aria-label') === 'Gems 2' && !!SU.panel({ titulo: 'a' }) && !!SU.pasos({ total: 3 }) && !!SU.globo(null, null, { texto: 'a' }), 'sin Canvas, los componentes siguen funcionando');
t.ok(/--pp-fibra:none/.test(s.doc.getElementById('pp-ui-css').textContent), 'y la hoja queda con colores lisos');
t.ok(s.errores.length === 0, 'sin Canvas no hay errores', s.errores);

/* ---------- La fibra de la hoja va como dirección blob: ----------
   En Chrome, cada elemento que resuelve var(--pp-fibra) vuelve a leer el valor entero: con el dataURL de 87 KB, un
   recálculo de estilos de la página de banco costaba ~400 ms con la CPU x6 y con una dirección corta ~10 ms. */
const blobs = [];
const fb = banco.cargar(MODS, { antes: w2 => { w2.URL.createObjectURL = bl => { blobs.push(bl); return 'blob:https://example.test/fibra-' + blobs.length; }; } });
fb.PP.ui.boton({ texto: 'x' }); fb.PP.ui.panel({});
const cssB = fb.doc.getElementById('pp-ui-css').textContent, valorFibra = (cssB.match(/--pp-fibra:([^;]*);/) || [])[1] || '';
t.ok(/^url\("blob:/.test(valorFibra) && valorFibra.length < 200 && !/data:image/.test(cssB), 'con URL.createObjectURL, la variable de la fibra es una dirección blob: corta y la hoja no lleva el dataURL', valorFibra.slice(0, 60));
t.ok(blobs.length === 1 && blobs[0] instanceof fb.w.Blob && blobs[0].type === 'image/png' && blobs[0].size === 3, 'el blob son los bytes del PNG de la fibra, hecho una vez',
  blobs.map(x => [x.type, x.size]));
t.ok(/^data:image\/png/.test(fb.PP.ui.textura('fibra')), 'PP.ui.textura(«fibra») sigue devolviendo el dataURL');
t.ok(fb.errores.length === 0, 'sin errores con la fibra en blob:', fb.errores);
fb.cerrar();
const fbMal = banco.cargar(MODS, { antes: w2 => { w2.URL.createObjectURL = () => { throw new Error('a propósito'); }; } });
fbMal.PP.ui.boton({ texto: 'x' });
t.ok(/--pp-fibra:url\("data:image\/png/.test(fbMal.doc.getElementById('pp-ui-css').textContent) && fbMal.errores.length === 0, 'si crear el blob falla, queda el dataURL sin lanzar error', fbMal.errores);
fbMal.cerrar();

/* ---------- La letra carga tarde: los íconos que se pidan después se vuelven a dibujar ---------- */
{
  const f = { cargada: false, oyentes: {} };
  const lb = banco.cargar(MODS, { antes: w2 => { w2.document.fonts = {
    check() { return f.cargada; }, load() { return new w2.Promise(() => {}); },
    addEventListener(tipo, fn) { (f.oyentes[tipo] = f.oyentes[tipo] || []).push(fn); } }; } });
  const LP = lb.PP;
  let dibujadas = 0; const pz = LP.pieza;
  LP.pieza = function (o) { dibujadas++; return pz.call(LP, o); };
  LP.ui.icono('gema', 24); LP.ui.icono('gema', 24);
  const antes = dibujadas;
  LP.pieza = pz;
  LP.pieza({ forma: LP.formas.rect(40, 30), color: '#FFF6DC', letra: true, encima: g => { g.fillText('x', 0, 0); } });   /* una pieza con texto que espera */
  LP.pieza = function (o) { dibujadas++; return pz.call(LP, o); };
  dibujadas = antes;
  f.cargada = true; (f.oyentes.loadingdone || []).forEach(fn => fn({ type: 'loadingdone' }));
  LP.ui.icono('gema', 24);
  t.ok(antes === 1 && dibujadas === 2, 'al cargar la letra, el ícono pedido después se vuelve a dibujar (la caché se suelta)', [antes, dibujadas]);
  LP.pieza = pz;
  t.ok(lb.errores.length === 0, 'sin errores con la letra', lb.errores);
  lb.cerrar();
}

/* ---------- Barra fija: la raíz reserva su alto para que el foco no quede debajo ----------
   En la página de banco, con Tab, «Next» y «Say more» quedaban con el foco debajo de la barra. */
t.ok(typeof w.ResizeObserver !== 'function' && doc.documentElement.style.scrollPaddingBottom === '', 'sin ResizeObserver (jsdom) la barra no reserva nada y no revienta');
const vigias = [];
const rb = banco.cargar(MODS, { antes: w2 => {
  w2.ResizeObserver = function (fn) { const v = { fn, vistos: [], observe(el) { v.vistos.push(el); }, unobserve() {}, disconnect() {} }; vigias.push(v); return v; };
} });
const RU = rb.PP.ui, raiz = rb.doc.documentElement, avisar = () => vigias.forEach(v => v.fn([], v));
const altoDe = (el, h) => Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => h });
raiz.style.scrollPaddingBottom = '5px';                               /* el que trae la página */
const bf = RU.barra({ nombre: 'Actions', botones: [{ texto: 'Next' }] });
altoDe(bf, 90);
t.ok(vigias.length === 1 && vigias[0].vistos[0] === bf, 'una barra fija se vigila con un ResizeObserver');
avisar();
t.igual(raiz.style.scrollPaddingBottom, '5px', 'fuera de la página no reserva nada');
rb.doc.body.appendChild(bf); avisar();
t.igual(raiz.style.scrollPaddingBottom, '102px', 'en la página, la raíz reserva el alto de la barra más 12 px (el aro de foco)');
const bf2 = RU.barra({ botones: [{ texto: 'Check' }] });
altoDe(bf2, 120); rb.doc.body.appendChild(bf2); avisar();
t.ok(raiz.style.scrollPaddingBottom === '132px' && vigias.length === 1, 'con dos barras vale la más alta, y hay un solo vigía', [raiz.style.scrollPaddingBottom, vigias.length]);
altoDe(bf, 140); avisar();
t.igual(raiz.style.scrollPaddingBottom, '152px', 'si la barra crece (sus botones pasan a dos renglones), la reserva crece');
bf2.remove(); bf.remove(); avisar();
t.igual(raiz.style.scrollPaddingBottom, '5px', 'al quitar las barras vuelve el que tenía la página');
const bs = RU.barra({ fija: false, botones: [{ texto: 'x' }] });
altoDe(bs, 80); rb.doc.body.appendChild(bs); avisar();
t.ok(vigias[0].vistos.indexOf(bs) < 0 && raiz.style.scrollPaddingBottom === '5px', 'una barra suelta (fija: false) no reserva nada');
t.ok(rb.errores.length === 0, 'sin errores con la barra vigilada', rb.errores);
rb.cerrar();

/* ---------- Herramientas de este encargo (tools/humo_prototipos.js y tools/papel/medida_motor.js) ---------- */
{
  const { spawnSync } = require('child_process'), local = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(local, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(local, 'interfaz_humo_'));
  const humo = guiones => {
    const lista = path.join(tmp, 'lista.json');
    fs.writeFileSync(lista, JSON.stringify(guiones.map((g, i) => {
      const r = path.join(tmp, 'p' + i + '.html');
      fs.writeFileSync(r, '<!doctype html><html><body><button id="play" type="button">Play</button><script>' + g + '</script></body></html>');
      return r;
    })));
    return spawnSync(process.execPath, [HUMO], { env: Object.assign({}, process.env, { HUMO_LISTA: lista }), encoding: 'utf8' });
  };
  const sano = humo(['document.getElementById("play").onclick = function () { document.body.appendChild(document.createElement("p")); };']);
  t.ok(sano.status === 0, 'humo: un boceto sin errores pasa', (sano.stdout || '') + (sano.stderr || ''));
  const alCargar = humo(['console.error("falta el nivel 3");']);
  t.ok(alCargar.status === 1 && /falta el nivel 3/.test(alCargar.stdout), 'humo: un console.error al cargar cuenta como error, con su mensaje', alCargar.stdout);
  const alJugar = humo(['document.getElementById("play").onclick = function () { console.error(new Error("sin escena")); };']);
  t.ok(alJugar.status === 1 && /sin escena/.test(alJugar.stdout), 'humo: un console.error al pulsar PLAY también', alJugar.stdout);
  fs.rmSync(tmp, { recursive: true, force: true });

  /* El espía del verificador anota alTomar y alCancelar aunque la página no los declare (antes la prueba de entrada
     exigía que el juego los declarara, y una página que no lo hacía fallaba con la entrada funcionando). */
  const ESPIA = fs.readFileSync(MEDIDA_MOTOR, 'utf8');
  const me = banco.cargar(['papel.js', 'reloj.js', 'anim.js', 'escena.js', 'entrada.js'], { antes: w2 => w2.eval(ESPIA) });
  const V = me.w.__verifPapel, MP = me.PP;
  const escena = id => { const c = me.doc.createElement('div'); me.doc.body.appendChild(c); banco.rect(c, 0, 0, 800, 450); const E = MP.escena(c, {}); if (E) banco.rect(E.el, 0, 0, 800, 450); return E; };
  const E1 = MP.escena ? escena() : null;
  if (V && V.enganchado && E1 && typeof MP.entrada === 'function') {
    const pz = MP.pieza({ forma: MP.formas.rect(60, 40), color: '#E07A3F' });
    const en1 = MP.entrada(E1);
    const a = E1.nodo({ id: 'a', pieza: pz, x: 100, y: 100, nombre: 'A' });
    en1.tomable(a, {});
    en1.tomar(a); en1.soltarTodo(); MP.reloj.avanzar(500);
    const bit = V.bitacora(0);
    t.ok(bit.some(x => x.aviso === 'alTomar' && x.pieza === 'a'), 'medida_motor: sin avisos declarados, alTomar se anota igual', bit);
    t.ok(bit.some(x => x.aviso === 'alCancelar' && x.pieza === 'a' && x.como === 'soltarTodo'), 'medida_motor: y alCancelar, con su motivo', bit);
    /* Con los del juego: el del nodo y el de las opciones se llaman una vez cada uno y se anotan una sola vez. */
    const E2 = escena(), llamadasJuego = [];
    const en2 = MP.entrada(E2, { alCancelar: (n, m) => llamadasJuego.push('defecto-cancelar:' + m) });
    const b2n = E2.nodo({ id: 'b', pieza: pz, x: 100, y: 100, nombre: 'B' });
    en2.tomable(b2n, { alTomar: (n, como) => llamadasJuego.push('nodo-tomar:' + como) });
    const desde = V.bitacora(0).length;
    en2.tomar(b2n); en2.soltarTodo(); MP.reloj.avanzar(500);
    const bit2 = V.bitacora(desde);
    t.igual(llamadasJuego, ['nodo-tomar:toque', 'defecto-cancelar:soltarTodo'], 'medida_motor: los avisos del juego (del nodo y por defecto) se siguen llamando, una vez');
    t.ok(bit2.filter(x => x.aviso === 'alTomar').length === 1 && bit2.filter(x => x.aviso === 'alCancelar').length === 1, 'medida_motor: y cada uno se anota una sola vez', bit2);
    t.ok(me.errores.length === 0, 'medida_motor: sin errores', me.errores);
  } else t.ok(false, 'medida_motor: el espía no se enganchó a PP.escena y PP.entrada en jsdom', { enganchado: V && V.enganchado, escena: !!E1 });
  me.cerrar();
}

/* ---------- Sin el núcleo ---------- */
const n0 = banco.cargar([ARCHIVO]);
t.ok(n0.errores.length === 0 && n0.w.SAMSAN_PAPEL === undefined, 'sin papel.js no hace nada y no revienta', n0.errores);

/* ---------- Con la escena de verdad, si ya está (la construye otro módulo) ----------
   Escena de 800 × 450 a escala 1 y un globo cuya hoja mide 200 × 80 (ver medidas() arriba). El sitio del globo se saca
   de su transform: translate(X, Y) translate(-ax%, -ay%). */
if (fs.existsSync(path.join(banco.PAPEL, 'escena.js'))) {
  const e = banco.cargar(['papel.js', 'reloj.js', 'escena.js', ARCHIVO], { antes: medidas });
  let E = null, cont = null;
  try {
    cont = e.doc.getElementById('banco'); banco.rect(cont, 0, 0, 800, 450);
    E = e.PP.escena ? e.PP.escena(cont, {}) : null;
  } catch (err) { E = null; }
  if (E && typeof E.ancla === 'function' && typeof E.nodo === 'function' && typeof E.aPantalla === 'function' && E.el) {
    banco.rect(E.el, 0, 0, 800, 450);
    const G = e.PP.ui.globo, R = e.PP.reloj, base = R.suscritos();
    const pz = e.PP.pieza({ forma: e.PP.formas.rect(60, 40), color: '#E07A3F' });
    const sitio = g => {
      const m = String(g.style.transform).match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\) translate\((-?[\d.]+)%,\s*(-?[\d.]+)%\)/);
      if (!m) return null;
      const an = g.offsetWidth, al = g.offsetHeight, x = +m[1] + (+m[3]) / 100 * an, y = +m[2] + (+m[4]) / 100 * al;
      return { x0: x, y0: y, x1: x + an, y1: y + al };
    };
    const dentro = r => !!r && r.x0 >= -0.5 && r.y0 >= -0.5 && r.x1 <= 800.5 && r.y1 <= 450.5;
    const cruza = (r, c) => !!r && r.x0 < c.x + c.w - 0.5 && r.x1 > c.x + 0.5 && r.y0 < c.y + c.h - 0.5 && r.y1 > c.y + 0.5;
    const redondo = r => r && [r.x0, r.y0, r.x1, r.y1].map(Math.round);

    const n = E.nodo({ pieza: pz, x: 400, y: 225 });
    const gl = G(E, n, { texto: 'Hi', lado: 'arriba' });
    R.avanzar(34);
    t.ok(gl.anclado === true && cont.contains(gl), 'con escena.js: el globo queda dentro de la escena');
    t.ok(/translate\(/.test(gl.style.transform) && /-50%,\s*-100%/.test(gl.style.transform), 'con escena.js: arriba deja el borde de abajo del globo en el nodo', gl.style.transform);
    t.ok(gl.querySelector('.pp-ui-globo__pico').style.left === '' && gl.style.maxWidth === '', 'con escena.js: en el centro el pico se queda en medio y el globo no se angosta');
    t.igual(R.suscritos(), base + 1, 'con escena.js: mientras hay un globo sobre un nodo, la interfaz vigila con una sola suscripción al reloj');
    const der = G(E, n, { texto: 'Hi', lado: 'derecha' });
    t.ok(/translate\(-?0%,\s*-50%\)/.test(der.style.transform), 'con escena.js: derecha deja el borde izquierdo en el nodo', der.style.transform);
    t.ok(!cont.contains(gl) && gl.anclado === false && n.ppGlobo === der, 'con escena.js: el segundo globo del mismo nodo quita al primero');
    der.pon('Bye'); der.quitar();
    R.avanzar(34);
    t.ok(!cont.contains(gl) && !cont.contains(der), 'con escena.js: quitar() lo saca de la escena');
    t.igual(R.suscritos(), base, 'con escena.js: sin globos no queda ninguna suscripción al reloj');
    n.quitar();

    /* Nodos pegados a los bordes y en las esquinas: el globo cambia de lado o se corre, cabe en la escena y no tapa su nodo.
       Antes se salía de la escena (y desbordaba la página) o, con dentro: true, caía encima de su pieza. */
    [[400, 225, 'arriba', 'arriba'], [760, 225, 'derecha', 'izquierda'], [40, 225, 'izquierda', 'derecha'], [400, 30, 'arriba', 'abajo'], [400, 420, 'abajo', 'arriba'],
     [40, 225, 'arriba', 'arriba'], [760, 225, 'abajo', 'abajo'], [780, 30, 'arriba', 'abajo'], [20, 430, 'abajo', 'arriba'], [400, 30, 'izquierda', 'izquierda'],
     [780, 430, 'derecha', 'izquierda'], [20, 20, 'izquierda', 'derecha'], [400, 225, 'abajo', 'abajo'], [400, 225, 'izquierda', 'izquierda']].forEach(c => {
      const nb = E.nodo({ pieza: pz, x: c[0], y: c[1] }), g = G(E, nb, { texto: 'Hi', lado: c[2] }), r = sitio(g), cj = nb.caja();
      const donde = 'con escena.js: nodo en (' + c[0] + ', ' + c[1] + ') y globo pedido ' + c[2];
      t.ok(g.lado === c[3] && g.classList.contains('pp-ui-globo--' + c[3]) && (c[2] === c[3] || !g.classList.contains('pp-ui-globo--' + c[2])), donde + ': queda ' + c[3], g.lado);
      t.ok(dentro(r), donde + ': cabe en la escena', redondo(r));
      t.ok(!cruza(r, cj), donde + ': no tapa su nodo', redondo(r));
      g.quitar(); nb.quitar();
    });
    /* Corrido por el eje libre, el pico sigue señalando al nodo. */
    const nIzq = E.nodo({ pieza: pz, x: 40, y: 225 }), gIzq = G(E, nIzq, { texto: 'Hi', lado: 'arriba' });
    const pct = g => { const m = String(g.style.transform).match(/translate\((-?[\d.]+)%,\s*(-?[\d.]+)%\)/); return m ? [+m[1], +m[2]] : [NaN, NaN]; };
    t.ok(Math.abs(pct(gIzq)[0] + 18) < 0.5 && pct(gIzq)[1] === -100 && /^3[56]px$/.test(gIzq.querySelector('.pp-ui-globo__pico').style.left) && String(pct(gIzq)[0]).length <= 7,
      'con escena.js: junto al borde izquierdo el globo se corre a la derecha y el pico se queda sobre el nodo', [gIzq.style.transform, gIzq.querySelector('.pp-ui-globo__pico').style.left]);
    const nArr = E.nodo({ pieza: pz, x: 400, y: 30 }), gArr = G(E, nArr, { texto: 'Hi', lado: 'izquierda' });
    t.ok(gArr.querySelector('.pp-ui-globo__pico').style.top === '26px' && gArr.querySelector('.pp-ui-globo__pico').style.left === '', 'con escena.js: junto al borde de arriba un globo de costado baja y su pico sube',
      [gArr.style.transform, gArr.querySelector('.pp-ui-globo__pico').style.top]);
    gIzq.quitar(); gArr.quitar(); nIzq.quitar(); nArr.quitar();
    /* Un punto suelto { x, y } también se acomoda, y no necesita vigilancia. */
    const gp = G(E, { x: 790, y: 225 }, { texto: 'Hi', lado: 'derecha' });
    t.ok(gp.lado === 'izquierda' && dentro(sitio(gp)) && R.suscritos() === base, 'con escena.js: un globo sobre un punto del borde también cambia de lado', [gp.lado, redondo(sitio(gp))]);
    gp.quitar();
    /* dentro: false lo deja donde se pidió, quepa o no. */
    const nDer = E.nodo({ pieza: pz, x: 760, y: 225 }), gFuera = G(E, nDer, { texto: 'Hi', lado: 'derecha', dentro: false });
    t.ok(gFuera.lado === 'derecha' && !dentro(sitio(gFuera)), 'con escena.js: dentro: false no lo acomoda', redondo(sitio(gFuera)));
    gFuera.quitar(); nDer.quitar();

    /* Un globo que no cabe por ningún lado: primero se angosta para caber al costado... */
    const nC = E.nodo({ pieza: pz, x: 400, y: 225 }), cjC = nC.caja();
    e.w.__globo = { w: 500, h: 300 };
    const gAng = G(E, nC, { texto: 'Hi', lado: 'arriba' });
    t.ok(/^(izquierda|derecha)$/.test(gAng.lado) && parseFloat(gAng.style.maxWidth) === Math.floor(gAng.lado === 'izquierda' ? cjC.x : 800 - cjC.x - cjC.w) && dentro(sitio(gAng)) && !cruza(sitio(gAng), cjC),
      'con escena.js: un globo que no cabe por ningún lado se angosta y va al costado, sin tapar su nodo', [gAng.lado, gAng.style.maxWidth, redondo(sitio(gAng))]);
    /* ...y si ni así, queda dentro de la escena (la escena lo mete) aunque tape parte de la pieza: nunca desborda. */
    const pedidas = [], anclaReal = E.ancla;
    E.ancla = function (a, b, op) { pedidas.push(op); return anclaReal.call(E, a, b, op); };
    e.w.__globo = { w: 700, h: 400 };
    const gGrande = G(E, nC, { texto: 'Hi', lado: 'arriba' });
    t.ok(pedidas.length >= 2 && pedidas[0].dentro === false && pedidas[pedidas.length - 1].dentro === true && gGrande.style.maxWidth === '' && dentro(sitio(gGrande)),
      'con escena.js: un globo más grande que todos los huecos queda dentro de la escena', [pedidas.map(p => p.dentro), redondo(sitio(gGrande))]);
    E.ancla = anclaReal;
    /* pon(texto) lo vuelve a acomodar: un texto más largo ya no cabe arriba. */
    e.w.__globo = { w: 200, h: 80 };
    const gPon = G(E, nC, { texto: 'Hi', lado: 'arriba' });
    e.w.__globo = { w: 200, h: 210 };
    gPon.pon('A much longer text');
    t.ok(gPon.lado === 'derecha' && gPon.classList.contains('pp-ui-globo--derecha') && !gPon.classList.contains('pp-ui-globo--arriba') && dentro(sitio(gPon)) && !cruza(sitio(gPon), cjC),
      'con escena.js: pon(texto) vuelve a elegir el lado', [gPon.lado, redondo(sitio(gPon))]);
    e.w.__globo = { w: 200, h: 80 };
    t.ok(typeof gPon.acomodar === 'function' && gPon.acomodar() === gPon && gPon.lado === 'arriba','con escena.js: acomodar() vuelve al lado pedido cuando otra vez cabe', gPon.lado);
    gPon.quitar(); nC.quitar();
    /* Al cambiar el tamaño de la escena se acomoda solo. */
    const nT = E.nodo({ pieza: pz, x: 200, y: 225 }), gT = G(E, nT, { texto: 'Hi', lado: 'arriba' });
    t.ok(/translate\(-50%,\s*-100%\)/.test(gT.style.transform), 'con escena.js: a 800 px de ancho cabe centrado', gT.style.transform);
    banco.rect(cont, 0, 0, 400, 225); banco.rect(E.el, 0, 0, 400, 225); E.reajustar(); R.avanzar(34);
    t.ok(Math.abs(pct(gT)[0] + 48) < 0.5 && pct(gT)[1] === -100 && dentro({ x0: sitio(gT).x0 * 2, y0: 0, x1: sitio(gT).x1 * 2, y1: 0 }), 'con escena.js: con la escena a la mitad se corre para no salirse', gT.style.transform);
    banco.rect(cont, 0, 0, 800, 450); banco.rect(E.el, 0, 0, 800, 450); E.reajustar(); R.avanzar(34);

    /* Si se quita el nodo, su globo se va con él (antes quedaba huérfano en pantalla y decía anclado). */
    nT.quitar(); E.pedir(); R.avanzar(34);
    t.ok(!cont.contains(gT) && gT.parentNode === null && gT.anclado === false && nT.ppGlobo === null, 'con escena.js: al quitar el nodo se va su globo');
    const nV = E.nodo({ pieza: pz, x: 300, y: 225 }), nW = E.nodo({ pieza: pz, x: 500, y: 225 }), gV = G(E, nV, { texto: 'a' }), gW = G(E, nW, { texto: 'b' });
    t.igual(R.suscritos(), base + 1, 'con escena.js: dos globos comparten la misma suscripción');
    E.quitar(nV); R.avanzar(34);
    t.ok(!cont.contains(gV) && gV.anclado === false && cont.contains(gW) && gW.anclado === true, 'con escena.js: E.quitar(nodo) se lleva solo el globo de ese nodo');
    E.vaciar(); R.avanzar(34);
    t.ok(!cont.contains(gW) && gW.anclado === false && R.suscritos() === base, 'con escena.js: E.vaciar() se lleva los globos y la interfaz deja de vigilar');
    /* Un nodo ya quitado no sirve de ancla viva: acomodar o pon lo sueltan sin esperar al reloj. */
    const nQ = E.nodo({ pieza: pz, x: 300, y: 225 }), gQ = G(E, nQ, { texto: 'a' });
    nQ.quitar(); gQ.pon('b');
    t.ok(!cont.contains(gQ) && gQ.anclado === false && R.suscritos() === base, 'con escena.js: pon() sobre un globo cuyo nodo ya no está lo quita');
    t.ok(e.errores.length === 0, 'con escena.js: sin errores', e.errores);
    /* Escena destruida: el globo queda suelto y lo dice. */
    E.destruir();
    const gD = G(E, { x: 10, y: 10 }, { texto: 'x' });
    t.ok(gD.anclado === false && !gD.classList.contains('pp-ui-globo--anclado') && gD.parentNode === null && R.suscritos() <= base, 'con escena.js: sobre una escena destruida el globo queda suelto');
    t.ok(e.errores.length === 0, 'con escena.js: sin errores al final', e.errores);
  } else console.log('  (escena.js todavía no expone PP.escena con ancla, nodo y aPantalla: se salta la integración)');
  e.cerrar();
} else console.log('  (sin escena.js: se salta la integración con la escena de verdad)');

b.cerrar(); q.cerrar(); s.cerrar(); n0.cerrar();

/* ---------- Control negativo: copias rotas que estas pruebas deben rechazar ----------
   [nombre, archivo, texto que se cambia, por qué]. Cada copia va a _local/papel/ y se corre con --sin-control. */
const COPIAS = [
  ['el foco vuelve al outline (el texto cambia al enfocar)', 'interfaz', "var FOCO = 'outline:none';", "var FOCO = 'outline:3px solid ' + C.foco + ';outline-offset:3px';"],
  ['el foco con el azul de antes (2:1 en la sombra)', 'interfaz', "foco: '#0F2240',", "foco: '#1F4E8C',"],
  ['el anillo pegado al control', 'interfaz', "'content:\"\";position:absolute;left:-6px;top:-6px;right:-6px;bottom:-6px;border:3px solid '", "'content:\"\";position:absolute;left:-3px;top:-3px;right:-3px;bottom:-3px;border:3px solid '"],
  ['sin banda clara en el anillo', 'interfaz', "'px;box-shadow:0 0 0 3px ' + C.focoClaro + ';pointer-events:none'", "'px;pointer-events:none'"],
  ['la barra no reserva su alto', 'interfaz', 'if (o.fija !== false) vigilarBarra(b);', ''],
  ['la reserva no se quita con la barra', 'interfaz', 'raiz.style.scrollPaddingBottom = reservaPrevia;', ''],
  ['la reserva no cuenta el aro', 'interfaz', 'Math.ceil(alto + RESERVA)', 'Math.ceil(alto)'],
  ['la fibra vuelve al dataURL en la variable', 'interfaz', 'if (tex) tex = fibraCss(tex);', ''],
  ['un botón sin texto ni nombre no avisa', 'interfaz', "if (!hayTexto && !o.nombre && window.console && typeof console.warn === 'function') console.warn(", 'if (0) console.warn('],
  ['los íconos no se olvidan al cargar la letra', 'interfaz', 'try { PP.alLetra(function () { UI.limpiar(); }); }', 'try { PP.alLetra(function () {}); }'],
  ['el humo no oye console.error', 'humo', "  vc.on('error', ", "  if (0) vc.on('error', "],
  ['el espía exige los avisos del juego', 'medida', 'const en = f.call(this, E, conAvisosEntrada(o));', 'const en = f.call(this, E, conAvisos(o));'],
  ['el espía tapa los avisos por defecto del juego', 'medida', "      if (typeof o2[k] === 'function') return;\n", '']
];
const ORIGEN = { interfaz: [path.join(banco.PAPEL, 'interfaz.js'), 'PAPEL_INTERFAZ'], humo: [path.join(banco.ROOT, 'tools', 'humo_prototipos.js'), 'PAPEL_HUMO'],
  medida: [path.join(__dirname, 'medida_motor.js'), 'PAPEL_MEDIDA_MOTOR'] };
function control() {
  const { spawn } = require('child_process'), dir = path.join(banco.ROOT, '_local', 'papel');
  fs.mkdirSync(dir, { recursive: true });
  let mal = 0, i = 0, vivos = 0;
  return new Promise(listo => {
    const sigue = () => {
      while (vivos < 6 && i < COPIAS.length) {
        const k = i++, [nombre, cual, de, a] = COPIAS[k], [origen, variable] = ORIGEN[cual], fuente = fs.readFileSync(origen, 'utf8'), veces = fuente.split(de).length - 1;
        if (veces !== 1) { mal++; console.log('  FALLA control «' + nombre + '»: el texto a cambiar aparece ' + veces + ' veces en ' + path.basename(origen) + ' (tiene que ser una)'); continue; }
        const ruta = path.join(dir, 'interfaz_control_' + process.pid + '_' + k + '.js');
        fs.writeFileSync(ruta, fuente.replace(de, a));
        vivos++;
        let salida = '';
        const env = Object.assign({}, process.env);
        env[variable] = ruta;
        const h = spawn(process.execPath, [__filename, '--sin-control'], { env });
        h.stdout.on('data', d => { salida += d; });
        h.stderr.on('data', d => { salida += d; });
        h.on('close', codigo => {
          fs.unlinkSync(ruta);
          if (codigo === 0) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota pasó en verde'); }
          else if (!/FALLA /.test(salida)) { mal++; console.log('  FALLA control «' + nombre + '»: la copia rota no falló por una comprobación sino por otra cosa\n' + salida.slice(-400)); }
          vivos--;
          sigue();
        });
      }
      if (!vivos && i >= COPIAS.length) {
        console.log((mal ? 'FALLAS ' + mal + ' · ' : 'TODO OK · ') + 'control negativo de la interfaz: ' + (COPIAS.length - mal) + ' de ' + COPIAS.length + ' copias rotas rechazadas');
        if (mal) process.exitCode = 1;
        listo();
      }
    };
    sigue();
  });
}

(async () => {
  const soloControl = process.argv.includes('--control');
  const sinControl = process.argv.includes('--sin-control') || !!(process.env.PAPEL_INTERFAZ || process.env.PAPEL_HUMO || process.env.PAPEL_MEDIDA_MOTOR);
  if (soloControl) { await control(); return; }
  t.fin();
  if (!sinControl && !process.exitCode) await control();
})();
