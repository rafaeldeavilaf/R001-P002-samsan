// titulo: Editor de personajes
// usa: motor-papel
// personajes: pompon chispa rebote terron canelo tuerca gomi
/* ============================================================
   EDITOR DE PERSONAJES (herramienta de Rafael; solo _local/, no se publica)
   Arma un personaje sobre un esqueleto con el catálogo de rasgos, lo prueba
   vivo y lo exporta como JSON (docs/motor-papel.md, 3.14).
     python tools/build.py --boceto maths-personajes/editor
   Para llevarlo a un juego: el .json va en assets/papel/personajes/ y el
   boceto lo pide con «// personajes: <id>».
   Todo se guarda en este navegador (samsan:editor-personajes); nada sale de él.
   Pruebas: tools/verify_maths_personajes_editor.py
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP || !PP.ui || !PP.personaje || !PP.rasgos) return;
  var UI = PP.ui, R = PP.rasgos, RG = PP.personaje.rangos, LLAVE = 'samsan:editor-personajes', TOPE_H = 120;
  var raiz = document.querySelector('#proto');

  /* ---------- Textos ---------- */
  var NOM = {
    cabezaOvalo: 'Óvalo', cabezaRedonda: 'Redonda', cabezaCuadrada: 'Cuadrada', cabezaPera: 'Pera', orejaRedonda: 'Redonda',
    torsoCamisa: 'Camisa', torsoRayas: 'Rayas', torsoPeto: 'Peto', torsoEstrella: 'Estrella', torsoVestido: 'Vestido', brazoCorto: 'Manga corta', brazoLargo: 'Manga larga',
    piernaCorta: 'Corto', piernaLarga: 'Largo', piernaBermuda: 'Bermuda', piernaMedias: 'Medias', manoRedonda: 'Redonda', pieDescalzo: 'Descalzo', zapato: 'Zapato', bota: 'Bota',
    gorra: 'Gorra', gorroLana: 'Gorro', corona: 'Corona', lazo: 'Lazo', lentesRedondos: 'Lentes redondos', lentesCuadrados: 'Lentes cuadrados', bufanda: 'Bufanda', flor: 'Flor', estrella: 'Estrella', boton: 'Botón',
    pelota: 'Pelota', roca: 'Roca', nube: 'Nube', caja: 'Caja', estrellon: 'Estrella',
    corto: 'Corto', deLado: 'De lado', fleco: 'Fleco', rapado: 'Rapado', puntas: 'Puntas', tupe: 'Tupé', cresta: 'Cresta', rizos: 'Rizos', afro: 'Afro', pompones: 'Pompones', bob: 'Bob', largo: 'Largo',
    ondas: 'Ondas', trenzas: 'Trenzas', cola: 'Cola', monos: 'Moños', mono: 'Moño alto', lados: 'A los lados', ninguno: 'Sin pelo',
    redondo: 'Redondo', medialuna: 'Medialuna',
    troncoLiso: 'Liso', troncoManchas: 'Manchas', troncoRayas: 'Rayas', troncoLana: 'Lana', pataSuave: 'Lisa', pataCalcetin: 'Calcetín', pataPezuna: 'Pezuña',
    orejaPunta: 'De punta', orejaOso: 'De oso', orejaLarga: 'Largas', orejaCaida: 'Caídas', hocicoRedondo: 'Redondo', hocicoGato: 'De gato', hocicoCerdo: 'De cerdo', hocicoLargo: 'Largo',
    colaLarga: 'Larga', colaEsponja: 'Esponjosa', colaCorta: 'Corta', colaRizo: 'Rizada', colaCrin: 'De crin',
    bultoHuevo: 'Huevo', bultoCojin: 'Cojín', bultoPeludo: 'Peludo', bultoFantasma: 'Ondas', bultoRobot: 'Robot', bultoLata: 'Lata', bultoManta: 'Bebé en manta', cuna: 'Cuna', brazoLiso: 'Liso', brazoResorte: 'Resorte', brazoAnillos: 'Anillos',
    manoBola: 'Bola', manoTres: 'Tres dedos', manoPinza: 'Pinza', piernaLisa: 'Lisa', piernaResorte: 'Resorte', pieTres: 'Tres dedos', piePlaca: 'Placa', pieRueda: 'Rueda',
    antenas: 'Antenas', antenaRobot: 'Antena', cuernitos: 'Cuernitos', crestaPicos: 'Cresta', crestaRoja: 'Cresta roja', pico: 'Pico', picoPato: 'Pico de pato', alas: 'Alas', tablero: 'Tablero', engranaje: 'Engranaje',
    peloCasquete: 'Corto', peloDeLado: 'De lado', peloPuntas: 'Puntas', peloRizos: 'Rizos', peloFleco: 'Fleco', peloRaya: 'Con raya', peloRapado: 'Rapado', peloTupe: 'Tupé', peloCresta: 'Copete', peloLados: 'A los lados', peloNacimiento: 'Rizado'
  };
  var HUESO = { cabeza: 'Cabeza', cara: 'Cara (ojos)', torso: 'Torso', brazoIzq: 'Brazo izquierdo', brazoDer: 'Brazo derecho', manoIzq: 'Mano izquierda', manoDer: 'Mano derecha', piernaIzq: 'Pierna izquierda', piernaDer: 'Pierna derecha', pieIzq: 'Pie izquierdo', pieDer: 'Pie derecho', cuerpo: 'Cuerpo', cuello: 'Cuello', cola: 'Cola', pataDel: 'Pata de adelante', pataTras: 'Pata de atrás', pataDelLejos: 'Otra pata de adelante', pataTrasLejos: 'Otra pata de atrás' };
  var PROP = [['cabeza', 'Tamaño de la cabeza'], ['cabezaAncho', 'Ancho de la cabeza'], ['torsoAncho', 'Ancho del torso'], ['torsoAlto', 'Alto del torso'], ['brazoLargo', 'Largo de los brazos'], ['brazoAncho', 'Ancho de los brazos'],
    ['piernaLargo', 'Largo de las piernas'], ['piernaAncho', 'Ancho de las piernas'], ['mano', 'Manos'], ['pie', 'Pies']];
  var PROPS = { persona: PROP,
    cuadrupedo: [['cabeza', 'Tamaño de la cabeza'], ['cabezaAncho', 'Ancho de la cabeza'], ['cuello', 'Largo del cuello'], ['cuerpoLargo', 'Largo del cuerpo'], ['cuerpoAlto', 'Alto del cuerpo'], ['pataLargo', 'Largo de las patas'], ['pataAncho', 'Ancho de las patas'], ['oreja', 'Orejas'], ['cola', 'Cola']],
    criatura: [['cuerpoAncho', 'Ancho del cuerpo'], ['cuerpoAlto', 'Alto del cuerpo'], ['brazoLargo', 'Largo de los brazos'], ['brazoAncho', 'Ancho de los brazos'], ['piernaLargo', 'Largo de las piernas'], ['piernaAncho', 'Ancho de las piernas'], ['mano', 'Manos'], ['pie', 'Pies']] };
  var PELAJES = ['#d1a25e', '#c98c58', '#7a5630', '#d8703a', '#8a8f98', '#e8e2d8', '#eeb0b0', '#3a3034', '#f2c14e', '#7a8fd0'], CLAROS = ['#f7efdd', '#f3e2c0', '#f2e7b8', '#dce9ef', '#fff3e0'], VIVOS = ['#5fb49c', '#7a8fd0', '#b06aa8', '#d08a4e', '#8fa3b5', '#c2453a', '#f2c14e', '#8fbf5a', '#edebf6'];
  var EXPR = [['neutra', 'Neutra'], ['feliz', 'Feliz'], ['sorprendido', 'Sorpresa'], ['curioso', 'Curioso'], ['pensando', 'Pensando'], ['concentrado', 'Concentrado'], ['orgulloso', 'Orgulloso'], ['casi', 'Casi']];
  var POSES = { persona: [['quieto', 'Quieto'], ['saluda', 'Saluda'], ['celebra', 'Celebra'], ['piensa', 'Piensa'], ['senalaDer', 'Señala']], cuadrupedo: null, criatura: null, objeto: [['quieto', 'Quieto'], ['salta', 'Salta'], ['asiente', 'Asiente'], ['niega', 'Niega'], ['rueda', 'Rueda']] };
  POSES.cuadrupedo = POSES.criatura = POSES.persona.concat([['asiente', 'Asiente'], ['niega', 'Niega']]);
  var CARACTER = [['exagera', 'Tímido', 'Teatral', 1], ['ritmo', 'Lento', 'Rápido', 1], ['parpadeo', 'Parpadea poco', 'Parpadea mucho', 1], ['miradas', 'Atento', 'Se distrae', 0.5]];
  var ERR = { numero: 'no es un número', objeto: 'no tiene la forma esperada', color: 'no es un color #rrggbb', clave: 'no se reconoce', version: 'no es la versión 1', id: 'no es un nombre válido', 'no-existe': 'no existe en el catálogo', 'no-aplica': 'no va en este cuerpo', lista: 'no es una lista', demasiadas: 'son demasiadas piezas (24 como mucho)', logico: 'debe ser verdadero o falso' };
  var PALETA = ['#c2453a', '#e58a3c', '#f2c14e', '#4fa38a', '#3e8e7e', '#3e6fa8', '#5b6c8f', '#7a5ba6', '#d9658a', '#7a5630', '#f7efdd', '#2f4858'];
  var PELOS = ['#1e1a24', '#2e211b', '#6a4630', '#8a4020', '#b5582a', '#e0b050', '#8a8f98', '#f2eee6', '#7a5ba6', '#3e8e7e'];

  /* ---------- Estilos ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.k-pagina{max-width:1500px;padding-top:6px;padding-bottom:6px}.k-pagina > header{display:none}' +
    '.ep{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,500px);gap:8px;padding:0}.ep-barra{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px;align-items:center}.k-pagina .pp-ui-tablero{padding:10px;margin:0}' +
    '.ep-izq{display:flex;flex-direction:column;gap:8px;min-width:0}.ep-escena{width:100%;max-width:calc(100vh - 250px);min-width:260px;margin:0 auto;touch-action:none}' +
    '.ep-fila{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.ep-panel{background:#FFFDF6;color:#1E1426;border:2px solid #1E1426;border-radius:14px;padding:10px;display:flex;flex-direction:column;min-width:0;height:calc(100vh - 100px);box-sizing:border-box}' +
    '.ep-tabs{display:flex;flex-wrap:wrap;gap:4px;padding-bottom:8px;border-bottom:2px solid #1E1426}.ep-cuerpo{overflow:auto;padding:8px 4px 4px;flex:1}' +
    '.ep button.b,.ep .tab,.ep select,.ep input[type=text]{min-height:44px;font:800 16px Nunito,system-ui,sans-serif;border:2px solid #1E1426;border-radius:10px;background:#FFF6DC;color:#1E1426;padding:4px 10px;cursor:pointer}' +
    '.ep .tab{padding:4px 7px}.ep select{max-width:170px}.ep input[type=text]{cursor:text;width:150px}.ep .tab[aria-selected=true],.ep button.b[aria-pressed=true],.ep .mini[aria-pressed=true]{background:#1E1426;color:#FFF6DC}.ep button:disabled{opacity:.45;cursor:default}' +
    '.ep button:focus-visible,.ep input:focus-visible,.ep select:focus-visible{outline:4px solid #0F2240;outline-offset:2px}' +
    '.ep h3{margin:12px 0 4px;font-size:17px}.ep label.c{display:grid;grid-template-columns:170px 1fr 52px;gap:8px;align-items:center;min-height:44px;font-weight:700}.ep label.c input[type=range]{width:100%;height:44px;accent-color:#3E6FA8}' +
    '.ep .col{display:flex;flex-wrap:wrap;gap:5px;align-items:center;min-height:44px}.ep .col > span{width:120px;font-weight:700}.ep .col input[type=color]{width:52px;height:44px;border:2px solid #1E1426;border-radius:10px;padding:2px;background:#FFF6DC;cursor:pointer}' +
    '.ep .mu{width:44px;height:44px;border-radius:10px;border:2px solid #1E1426;padding:0;cursor:pointer}.ep .mu[aria-pressed=true]{box-shadow:0 0 0 3px #FFFDF6,0 0 0 6px #1E1426}' +
    '.ep .minis{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}.ep .mini{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border:2px solid #1E1426;border-radius:12px;background:#FFF6DC;color:#1E1426;font:700 14px Nunito,system-ui,sans-serif;cursor:pointer}' +
    '.ep .mini canvas{width:72px;height:72px;background:#D9BC8C;border-radius:8px}.ep-nota{margin:0;font-weight:700;min-height:1.4em}.ep-sub{font-size:14px;margin:2px 0}' +
    '@media (max-width:900px){.ep{grid-template-columns:minmax(0,1fr);padding:6px}.ep-panel{height:auto}.ep label.c{grid-template-columns:130px 1fr 46px}.ep-escena{max-width:420px}}';
  document.head.appendChild(css);

  /* ---------- Ayudas ---------- */
  function clon(o) { return JSON.parse(JSON.stringify(o)); }
  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; }
  function leer(o, ruta) { var p = ruta.split('.'), i; for (i = 0; i < p.length && o !== undefined && o !== null; i++) o = o[p[i]]; return o; }
  /* Pone un valor; con undefined lo quita y limpia los objetos que queden vacíos. */
  function poner(o, ruta, v) {
    var p = ruta.split('.'), i, pila = [o];
    for (i = 0; i < p.length - 1; i++) { if (!o[p[i]] || typeof o[p[i]] !== 'object') { if (v === undefined) return; o[p[i]] = {}; } o = o[p[i]]; pila.push(o); }
    if (v !== undefined) { o[p[p.length - 1]] = v; return; }
    delete o[p[p.length - 1]];
    for (i = pila.length - 1; i > 0; i--) if (!Array.isArray(pila[i]) && !Object.keys(pila[i]).length && !Array.isArray(pila[i - 1])) delete pila[i - 1][p[i - 1]];
  }
  function idLimpio(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+|-+$/g, '').slice(0, 24); }
  function unoDe(a) { return a[Math.floor(Math.random() * a.length)]; }
  function entre(a, b) { return Math.round((a + (b - a) * Math.random()) * 100) / 100; }

  /* ---------- Estado ---------- */
  var J = null, hist = [], iH = -1, guardados = {}, raros = {}, tab = 'cuerpo', parte = -1, expr = 'neutra', camina = false, pose = 'quieto';
  var E = null, t = null, n = null, sucio = 0, nota = null, panel = null, cuerpoP = null, barra = {}, pruebas = null, mirada = null, arrastre = null;

  function cargarLista() {
    var d = null, k, v;
    try { d = JSON.parse(window.localStorage.getItem(LLAVE) || 'null'); } catch (e) { d = null; }
    guardados = {}; raros = {};
    /* Los que no pasan la validación (de otra versión del catálogo) no se muestran, pero se conservan. */
    if (d && d.guardados && typeof d.guardados === 'object') for (k in d.guardados) { v = PP.personaje.validar(d.guardados[k]); if (v.ok) guardados[v.datos.id] = v.datos; else raros[k] = d.guardados[k]; }
    if (d && d.raros && typeof d.raros === 'object') for (k in d.raros) if (!guardados[k]) raros[k] = d.raros[k];
    return d && typeof d.actual === 'string' && guardados[d.actual] ? d.actual : null;
  }
  function guardar() {
    guardados[J.id] = clon(J);
    try { window.localStorage.setItem(LLAVE, JSON.stringify({ actual: J.id, guardados: guardados, raros: raros })); } catch (e) { decir('Este navegador no deja guardar: exporta antes de cerrar.'); }
  }
  function decir(x) { if (nota) nota.textContent = x; }
  function libre(id) { var k = id, i = 2; while (guardados[k] || PP.personajes.lista().indexOf(k) >= 0) { k = id.slice(0, 20) + '-' + i; i++; } return k; }
  function explicar(errores) { return errores.slice(0, 3).map(function (e) { return (e.donde || 'El archivo') + ' ' + (ERR[e.codigo] || e.codigo); }).join('; ') + (errores.length > 3 ? '…' : ''); }

  /* Cambia el personaje. continuo: se está arrastrando un control (no entra al historial todavía). */
  function cambiar(fn, continuo) {
    var x = clon(J), v;
    fn(x);
    v = PP.personaje.validar(x);
    if (!v.ok) { decir('No se puede: ' + explicar(v.errores)); return false; }
    J = x;
    if (continuo) sucio = Math.max(sucio, 1); else { anotar(); sucio = 2; }
    PP.reloj.pedir();
    return true;
  }
  function anotar() {
    var s = JSON.stringify(J);
    if (hist[iH] === s) return;
    hist = hist.slice(Math.max(0, iH + 1 - TOPE_H + 1), iH + 1); hist.push(s); iH = hist.length - 1;
    guardar(); pintarBarra();
  }
  function irA(i) {
    var antes = J.id;
    if (i < 0 || i >= hist.length) return;
    iH = i; J = JSON.parse(hist[i]);
    if (antes !== J.id && !leerGuardadoDistinto(antes)) delete guardados[antes];
    parte = Math.min(parte, (J.partes || []).length - 1);
    guardar(); sucio = 2; pintarBarra(); pintarPanel(); pintarPruebas(); PP.reloj.pedir();
  }
  /* Al deshacer un cambio de nombre, la copia con el otro nombre sobra; al deshacer «abrir otro», no. */
  function leerGuardadoDistinto(id) { var a = clon(guardados[id] || {}), b = clon(J); delete a.id; delete b.id; return JSON.stringify(a) !== JSON.stringify(b); }
  function abrir(json, aviso) { J = clon(json); parte = -1; pose = 'quieto'; camina = false; anotar(); sucio = 2; pintarPanel(); pintarPruebas(); decir(aviso); PP.reloj.pedir(); }

  /* ---------- Vista previa ---------- */
  function ambiente() { ['respira', 'cola'].forEach(function (c) { if (t.ciclos[c]) t.ciclo(c); }); }
  function rehacer(sinClave) {
    var m, k, W = E.ancho, H = E.alto;
    if (t) t.destruir();
    t = PP.personaje(J, { sinClave: sinClave });
    n = null;
    if (!t) return;
    m = t.reposo; k = Math.min(1.5, (W - 150) / m.w, (H - 90) / m.h);
    n = t.nodo(E, { id: 'personaje', x: W / 2 - m.cx * k, y: H - 34 - (m.cy + m.h / 2) * k, escala: k });
    if (!n) return;
    if (t.cara) { t.cara.expresion(expr, { ms: 0 }); t.cara.vida(true); if (mirada) t.cara.mirarA(mirada.x, mirada.y, { ms: 0 }); }
    if (camina && t.ciclos.camina) t.ciclo('camina');
    else { if (t.poses[pose] && pose !== 'quieto' && J.esqueleto !== 'objeto') t.pose(pose, { ms: 0 }); ambiente(); }
  }
  function cuadro() { if (sucio) { var s = sucio; sucio = 0; rehacer(s === 1); } return false; }

  /* ---------- Piezas de la interfaz ---------- */
  function boton(texto, fn, clave) { var b = el('button', 'b', texto); b.type = 'button'; if (clave) b.dataset.k = clave; b.addEventListener('click', fn); return b; }
  function titulo(x) { cuerpoP.appendChild(el('h3', '', x)); }
  function deslizador(texto, ruta, rango, omision, paso) {
    var l = el('label', 'c'), i = el('input'), o = el('output'), v = leer(J, ruta);
    l.appendChild(el('span', '', texto));
    i.type = 'range'; i.min = rango[0]; i.max = rango[1]; i.step = paso || 0.01; i.value = v === undefined || v === null ? omision : v; i.dataset.k = ruta;
    o.textContent = String(+(+i.value).toFixed(2));
    function va(continuo) { var x = +i.value; o.textContent = String(+x.toFixed(2)); cambiar(function (j) { poner(j, ruta, x); }, continuo); }
    i.addEventListener('input', function () { va(true); });
    i.addEventListener('change', function () { va(false); });
    l.appendChild(i); l.appendChild(o); cuerpoP.appendChild(l);
  }
  /* Color: muestras, selector libre y, si se puede, «Auto» (quita el color y vuelve el del catálogo o el de la piel). */
  function color(texto, ruta, omision, muestras, auto) {
    var d = el('div', 'col'), v = leer(J, ruta), i = el('input');
    d.appendChild(el('span', '', texto));
    i.type = 'color'; i.value = v || omision || '#888888'; i.dataset.k = ruta; i.setAttribute('aria-label', texto + ': color libre');
    i.addEventListener('input', function () { cambiar(function (j) { poner(j, ruta, i.value); }, true); });
    i.addEventListener('change', function () { cambiar(function (j) { poner(j, ruta, i.value); }); pintarPanel(); });
    d.appendChild(i);
    if (auto) { var a = boton('Auto', function () { cambiar(function (j) { poner(j, ruta, undefined); }); pintarPanel(); }, ruta + ':auto'); a.setAttribute('aria-pressed', String(!v)); a.setAttribute('aria-label', texto + ': automático'); d.appendChild(a); }
    (muestras || []).forEach(function (c, q) {
      var b = el('button', 'mu'); b.type = 'button'; b.style.background = c; b.dataset.k = ruta + ':' + c; b.setAttribute('aria-label', texto + ' ' + (q + 1)); b.setAttribute('aria-pressed', String(v === c));
      b.addEventListener('click', function () { cambiar(function (j) { poner(j, ruta, c); }); pintarPanel(); });
      d.appendChild(b);
    });
    cuerpoP.appendChild(d);
  }
  function minis(lista, elegida, clave, dibujar, alElegir) {
    var g = el('div', 'minis');
    lista.forEach(function (id) {
      var b = el('button', 'mini'), c = el('canvas'), x;
      b.type = 'button'; b.dataset.k = clave + ':' + id; b.setAttribute('aria-pressed', String(id === elegida));
      c.width = c.height = 144; b.appendChild(c); b.appendChild(el('span', '', NOM[id] || id));
      x = c.getContext ? c.getContext('2d') : null;
      if (x) { x.setTransform(2, 0, 0, 2, 72, 72); try { dibujar(x, id); } catch (e) { if (window.console) console.error(e); } }
      b.addEventListener('click', function () { alElegir(id); pintarPanel(); });
      g.appendChild(b);
    });
    cuerpoP.appendChild(g);
  }
  function piel() { return J.piel || leer(J, 'cuerpo.cabeza.color') || R.lista.cabezaOvalo.color; }
  function pinta(x, o, dx, dy) { var p = R.hacer(o); if (p) PP.dibujar(x, p, dx || 0, dy || 0); }
  function encajar(x, o) { var p = R.hacer(o), m, k; if (!p) return; m = PP.medida(p); k = Math.min(1.3, 54 / Math.max(m.w, m.h)); x.save(); x.scale(k, k); PP.dibujar(x, p, -m.cx, -m.cy); x.restore(); }
  function cabezaMini(x, cabeza, pelos, gorro, conCara) {
    var d = R.lista;
    x.save(); x.translate(0, 8); x.scale(0.27, 0.27);
    pelos.forEach(function (q) { if (d[q].z < 10) pinta(x, { id: q, color: J.colorPelo }); });
    pinta(x, { id: cabeza, color: piel() });
    pelos.forEach(function (q) { if (d[q].z >= 10) pinta(x, { id: q, color: J.colorPelo }); });
    if (conCara) { x.save(); x.translate(0, -8); PP.cara({ estilo: leer(J, 'cara.estilo') }).dibujar(x); x.restore(); }
    if (gorro) pinta(x, gorro);
    x.restore();
  }
  function rasgoDe(slot) { return leer(J, 'cuerpo.' + slot + '.rasgo') || PP.esqueletos.cuerpoDe[J.esqueleto][slot]; }
  function colorDe(slot, c) { return leer(J, 'cuerpo.' + slot + '.' + c); }
  /* Cambia el rasgo de un sitio del cuerpo. */
  function ponerRasgo(slot) { return function (id) { cambiar(function (j) { poner(j, 'cuerpo.' + slot + '.rasgo', id); }); }; }
  /* En pantalla la pieza color piel nunca va sola: el brazo con su mano, la pierna con su pie, la cabeza con cara (revisión infantil). */
  function brazoMini(x, id) { x.save(); x.translate(0, -6); x.scale(0.5, 0.5); pinta(x, { id: id, color: piel(), color2: colorDe('brazo', 'color2') }); pinta(x, { id: 'manoRedonda', color: piel() }, 0, 52); x.restore(); }
  function piernaMini(x, id, pie) { x.save(); x.translate(0, -8); x.scale(0.5, 0.5); pinta(x, { id: id, color: R.lista[id].piel ? piel() : colorDe('pierna', 'color'), color2: colorDe('pierna', 'color2') }); pinta(x, { id: pie, color: R.lista[pie].piel ? piel() : colorDe('pie', 'color'), color2: colorDe('pie', 'color2') }, 0, 48); x.restore(); }

  /* Un sitio del cuerpo con el rasgo que se está mirando (cambios: { slot: id }) y los colores del personaje. */
  function sitio(slot, cambios, w, h) {
    var id = cambios && cambios[slot] || rasgoDe(slot), d = R.lista[id], c = leer(J, 'cuerpo.' + slot) || {}, p1 = J.piel || leer(J, 'cuerpo.cuerpo.color') || R.lista[rasgoDe('cuerpo')].color;
    return { id: id, ancho: w || d.ancho, alto: h || d.alto, color: c.color || (d.piel2 === 'color' ? J.piel2 : d.piel ? (d.piel === 1 ? p1 : PP.oscurecer(p1, d.piel)) : undefined), color2: c.color2 || (d.piel2 === 1 ? J.piel2 : undefined) };
  }
  function quita(slot) { return leer(J, 'cuerpo.' + slot) === null; }
  function girada(x, o, px, py, giro, dx, dy) { var p = R.hacer(o); x.save(); x.translate(px, py); x.rotate(giro); PP.dibujar(x, p, dx, dy); x.restore(); }
  /* Las miniaturas muestran el animal o la criatura entera: ninguna pieza suelta (revisión infantil). */
  function animalMini(x, cambios) {
    var m = PP.esqueletos.cuadrupedo().medidas, q, d, py = 198 - m.lp / 2, caY = m.cabY - m.hh * 0.1, k = m.hk;
    x.save(); x.scale(0.21, 0.21); x.translate(6, -30);
    if (!quita('cola') || cambios.cola) { q = sitio('cola', cambios); d = R.lista[q.id]; pinta(x, q, m.colaX - q.ancho * d.raiz[0], m.colaY - q.alto * d.raiz[1]); }
    pinta(x, sitio('cuerpo', cambios, m.bw, m.bh), 0, m.y); pinta(x, sitio('cuello', cambios, m.nw, m.nh), m.cx, m.base - m.nh / 2 + 10);
    q = sitio('pata', cambios, m.lw, m.lp); pinta(x, q, m.trasX, py); pinta(x, q, m.delX, py);
    function orejas(delante) { var o = sitio('orejas', cambios), e = R.lista[o.id]; if ((quita('orejas') && !cambios.orejas) || !!e.delante !== delante) return; [-1, 1].forEach(function (l) { girada(x, o, m.cabX + l * m.hw * e.sitio[0], m.cabY + m.hh * e.sitio[1], l * e.giro, 0, -e.base * (o.alto / 2 - o.alto * 0.14)); }); }
    orejas(false);
    q = sitio('cabeza', cambios, m.hw, m.hh); q.color2 = q.color; pinta(x, q, m.cabX, m.cabY); orejas(true);
    if (!quita('hocico') || cambios.hocico) { q = sitio('hocico', cambios); d = R.lista[q.id]; q.ancho *= k; q.alto *= k; pinta(x, q, m.cabX, caY + d.y * k); }
    x.translate(m.cabX, caY); PP.cara({ estilo: leer(J, 'cara.estilo'), escala: k, nariz: false, boca: { y: d && d.boca || 60 } }).dibujar(x);
    x.restore();
  }
  function criaturaMini(x, cambios) {
    var d = R.lista[cambios.cuerpo || rasgoDe('cuerpo')], pies = !quita('pierna') || cambios.pierna || cambios.pie, brazos = !quita('brazo') || cambios.brazo || cambios.mano, pe = sitio('pie', cambios), m = PP.esqueletos.criatura({}, { hombro: d.hombro, cara: d.cara, piernas: !!pies, pieAlto: pe.alto, pieAncho: pe.ancho }).medidas, q;
    x.save(); x.scale(0.24, 0.24); x.translate(0, -82);
    if (pies) [-1, 1].forEach(function (s) { pinta(x, sitio('pierna', cambios, m.lw, m.lp), s * m.piernaX, m.lt + m.lp / 2); pinta(x, pe, s * (m.piernaX + 4), 198 - m.fh / 2); });
    if (brazos) [-1, 1].forEach(function (s) { girada(x, sitio('brazo', cambios, m.aw, m.al), s * m.hombroX, m.hombroY, s * -0.5, 0, m.al / 2 - 10); });
    q = sitio('cuerpo', cambios, m.bw, m.bh); if (cambios.cuerpo && !J.piel) { q.color = undefined; } pinta(x, q, 0, m.y);
    if (brazos) [-1, 1].forEach(function (s) { girada(x, sitio('mano', cambios), s * m.hombroX, m.hombroY, s * -0.5, 0, m.al - 14 + m.hr - 5); });
    x.translate(0, m.caraY); PP.cara({ estilo: leer(J, 'cara.estilo'), escala: m.k, nariz: false }).dibujar(x);
    x.restore();
  }
  /* Un sitio del cuerpo: si puede faltar, su interruptor; sus rasgos en miniatura y sus colores. */
  function sitioPanel(titul, slot, mini, colores, falta) {
    var S = PP.esqueletos.sitios[J.esqueleto].sitios[slot], d, f, b;
    titulo(titul);
    if (falta) {
      f = el('div', 'ep-fila'); b = boton(falta, function () { cambiar(function (j) { if (leer(j, 'cuerpo.' + slot) === null) poner(j, 'cuerpo.' + slot, undefined); else poner(j, 'cuerpo.' + slot, null); }); pintarPanel(); }, 'con:' + slot);
      b.setAttribute('aria-pressed', String(!quita(slot))); f.appendChild(b); cuerpoP.appendChild(f);
      if (quita(slot)) return;
    }
    if (R.deGrupo(S[0]).length > 1) minis(R.deGrupo(S[0]), rasgoDe(slot), slot, function (x, id) { var c = {}; c[slot] = id; mini(x, c); }, ponerRasgo(slot));
    d = R.lista[rasgoDe(slot)];
    if (colores[0]) color(colores[0], 'cuerpo.' + slot + '.color', d.color, PALETA, true);
    if (colores[1] && d.color2) color(colores[1], 'cuerpo.' + slot + '.color2', d.color2, PALETA, true);
  }
  function proporciones() {
    titulo('Proporciones'); PROPS[J.esqueleto].forEach(function (q) { deslizador(q[1], 'proporciones.' + q[0], RG.proporcionesDe[J.esqueleto][q[0]], 1); });
    cuerpoP.appendChild(boton('Volver a las proporciones normales', function () { cambiar(function (j) { delete j.proporciones; }); pintarPanel(); }, 'prop0'));
  }

  /* ---------- Pestañas ---------- */
  var TABS = { cuerpo: 'Cuerpo', pelo: 'Cabello', cara: 'Cara', ropa: 'Ropa', extras: 'Accesorios', caracter: 'Carácter' };
  var PINTA = {
    cuerpo: function () {
      var f = el('div', 'ep-fila');
      [['persona', 'Persona'], ['cuadrupedo', 'Cuatro patas'], ['criatura', 'Criatura o robot'], ['objeto', 'Objeto con cara']].forEach(function (q) { var b = boton(q[1], function () { esqueleto(q[0]); }, 'esq:' + q[0]); b.setAttribute('aria-pressed', String(J.esqueleto === q[0])); f.appendChild(b); });
      cuerpoP.appendChild(f);
      if (J.esqueleto === 'objeto') {
        titulo('Forma'); minis(R.deGrupo('objeto'), rasgoDe('objeto'), 'objeto', function (x, id) { encajar(x, { id: id, color: rasgoDe('objeto') === id ? colorDe('objeto', 'color') : undefined }); },
          function (id) { cambiar(function (j) { j.cuerpo = j.cuerpo || {}; j.cuerpo.objeto = { rasgo: id }; }); });
        var d = R.lista[rasgoDe('objeto')];
        color('Color', 'cuerpo.objeto.color', d.color, PALETA, true); color('Detalle', 'cuerpo.objeto.color2', d.color2, PALETA, true);
        deslizador('Ancho', 'cuerpo.objeto.ancho', [80, 300], d.ancho, 1); deslizador('Alto', 'cuerpo.objeto.alto', [80, 300], d.alto, 1);
        return;
      }
      if (J.esqueleto === 'cuadrupedo') {
        titulo('Colores'); color('Principal', 'piel', R.lista.troncoLiso.color, PELAJES, true); color('Segundo', 'piel2', R.lista.troncoLiso.color2, CLAROS.concat(PALETA.slice(0, 4)), true);
        sitioPanel('Cuerpo', 'cuerpo', animalMini, [null, 'Detalle']); sitioPanel('Forma de la cabeza', 'cabeza', animalMini, ['Color']);
        sitioPanel('Orejas', 'orejas', animalMini, ['Color', 'Por dentro'], 'Con orejas'); sitioPanel('Hocico', 'hocico', animalMini, ['Color', 'Nariz'], 'Con hocico');
        sitioPanel('Patas', 'pata', animalMini, ['Color', 'Detalle']); sitioPanel('Cola', 'cola', animalMini, ['Color', 'Punta'], 'Con cola');
        proporciones(); return;
      }
      if (J.esqueleto === 'criatura') {
        titulo('Colores'); color('Principal', 'piel', R.lista[rasgoDe('cuerpo')].color, VIVOS, true); color('Segundo', 'piel2', R.lista[rasgoDe('cuerpo')].color2, CLAROS.concat(PALETA.slice(0, 4)), true);
        sitioPanel('Cuerpo', 'cuerpo', criaturaMini, [null, 'Detalle']); sitioPanel('Brazos', 'brazo', criaturaMini, ['Color'], 'Con brazos');
        if (!quita('brazo')) sitioPanel('Manos', 'mano', criaturaMini, ['Color', 'Detalle']);
        sitioPanel('Piernas', 'pierna', criaturaMini, ['Color'], 'Con piernas');
        if (!quita('pierna')) sitioPanel('Pies', 'pie', criaturaMini, ['Color', 'Detalle']);
        proporciones(); return;
      }
      titulo('Piel'); color('Piel', 'piel', R.lista.cabezaOvalo.color, R.tonos, true);
      titulo('Forma de la cabeza'); minis(R.deGrupo('cabeza'), rasgoDe('cabeza'), 'cabeza', function (x, id) { cabezaMini(x, id, [], null, true); }, ponerRasgo('cabeza'));
      f = el('div', 'ep-fila');
      var or = boton('Con orejas', function () { cambiar(function (j) { if (leer(j, 'cuerpo.oreja') === null) { delete j.cuerpo.oreja; if (!Object.keys(j.cuerpo).length) delete j.cuerpo; } else { j.cuerpo = j.cuerpo || {}; j.cuerpo.oreja = null; } }); pintarPanel(); }, 'orejas');
      or.setAttribute('aria-pressed', String(leer(J, 'cuerpo.oreja') !== null)); f.appendChild(or); cuerpoP.appendChild(f);
      proporciones();
    },
    pelo: function () {
      if (J.esqueleto === 'objeto') { cuerpoP.appendChild(el('p', '', 'Un objeto no lleva peinado. En Accesorios puedes ponerle gorros.')); return; }
      if (J.esqueleto !== 'persona') {
        cuerpoP.appendChild(el('p', 'ep-sub', 'Aquí el pelo va como accesorio: se agrega, y en Accesorios se colorea, se mueve o se quita.'));
        minis(R.deGrupo('pelo').filter(function (id) { return R.lista[id].z >= 10; }), '', 'mas', function (x, id) { cabezaMini(x, J.esqueleto === 'cuadrupedo' ? rasgoDe('cabeza') : 'cabezaRedonda', [id], null, true); }, function (id) { if (cambiar(function (j) { j.partes = j.partes || []; j.partes.push({ rasgo: id }); })) { parte = J.partes.length - 1; tab = 'extras'; } });
        return;
      }
      color('Color', 'colorPelo', '#6a4630', PELOS, true);
      titulo('Peinado'); minis(Object.keys(R.peinados), J.peinado || 'ninguno', 'peinado', function (x, id) { cabezaMini(x, rasgoDe('cabeza'), R.peinados[id], null, true); }, function (id) { cambiar(function (j) { poner(j, 'peinado', id === 'ninguno' ? undefined : id); }); });
    },
    cara: function () {
      var f, es = leer(J, 'cara.estilo') || 'redondo', D = PP.cara.estilos[es], b;
      f = el('div', 'ep-fila');
      b = boton('Con cara', function () { cambiar(function (j) { if (j.cara === false) delete j.cara; else j.cara = false; }); pintarPanel(); pintarPruebas(); }, 'concara'); b.setAttribute('aria-pressed', String(J.cara !== false)); f.appendChild(b); cuerpoP.appendChild(f);
      if (J.cara === false) return;
      titulo('Ojos');
      minis(Object.keys(PP.cara.estilos), es, 'estilo', function (x, id) { x.save(); x.scale(0.42, 0.42); x.translate(0, 4); PP.cara({ estilo: id, nariz: false, boca: { y: 48 } }).dibujar(x); x.restore(); }, function (id) { cambiar(function (j) { poner(j, 'cara.estilo', id); if (j.cara) delete j.cara.ojo; }); });
      deslizador('Ancho', 'cara.ojo.rx', RG.ojo.rx, D.ojo.rx, 0.5); deslizador('Alto', 'cara.ojo.ry', RG.ojo.ry, D.ojo.ry, 0.5); deslizador('Separación', 'cara.ojo.sep', RG.ojo.sep, D.ojo.sep, 0.5);
      if (D.ojo.blanco) { deslizador('Pupila', 'cara.ojo.pupila', RG.ojo.pupila, D.ojo.pupila, 0.5); deslizador('Párpado caído', 'cara.ojo.caido', RG.ojo.caido, D.ojo.caido); color('Iris', 'cara.ojo.iris', '#6b4a2e', ['#6b4a2e', '#3e6fa8', '#3e8e7e', '#7a5ba6', '#8a8f98'], true); }
      titulo('Cejas'); deslizador('Ancho', 'cara.ceja.ancho', RG.ceja.ancho, D.ceja.ancho, 0.5); deslizador('Grosor', 'cara.ceja.grosor', RG.ceja.grosor, D.ceja.grosor, 0.5); deslizador('Altura', 'cara.ceja.y', RG.ceja.y, D.ceja.y, 0.5); color('Color', 'cara.ceja.color', '#5a3a26', PELOS, true);
      var sinNariz = J.esqueleto === 'cuadrupedo' && !quita('hocico');
      if (!sinNariz) {
      titulo('Nariz');
      f = el('div', 'ep-fila'); b = boton('Con nariz', function () { cambiar(function (j) { if (leer(j, 'cara.nariz') === false) poner(j, 'cara.nariz', undefined); else poner(j, 'cara.nariz', false); }); pintarPanel(); }, 'connariz'); b.setAttribute('aria-pressed', String(leer(J, 'cara.nariz') !== false)); f.appendChild(b); cuerpoP.appendChild(f);
      if (leer(J, 'cara.nariz') !== false) { deslizador('Ancho', 'cara.nariz.rx', RG.nariz.rx, 12, 0.5); deslizador('Alto', 'cara.nariz.ry', RG.nariz.ry, 10, 0.5); deslizador('Altura', 'cara.nariz.y', RG.nariz.y, 33, 0.5); color('Color', 'cara.nariz.color', '#d29a6c', [], true); }
      }
      titulo('Boca'); deslizador('Altura', 'cara.boca.y', RG.boca.y, J.esqueleto !== 'cuadrupedo' ? 64 : sinNariz ? R.lista[rasgoDe('hocico')].boca : 60, 0.5); deslizador('Tamaño', 'cara.boca.escala', RG.boca.escala, 1.25); color('Color', 'cara.boca.color', '#b8453a', ['#b8453a', '#7e2b2b', '#e58a7a', '#d9658a'], true);
      titulo('Toda la cara'); deslizador('Tamaño', 'cara.escala', RG.cara.escala, 1); deslizador('A los lados', 'cara.x', [-60, 60], 0, 1); deslizador('Arriba y abajo', 'cara.y', [-80, 80], 0, 1);
      cuerpoP.appendChild(boton('Volver a la cara normal', function () { cambiar(function (j) { delete j.cara; }); pintarPanel(); }, 'cara0'));
    },
    ropa: function () {
      if (J.esqueleto !== 'persona') { cuerpoP.appendChild(el('p', '', 'Este cuerpo no lleva ropa. En Accesorios puedes ponerle gorros, lentes y adornos.')); return; }
      function dos(slot, a, b) { var d = R.lista[rasgoDe(slot)]; if (a) color(a, 'cuerpo.' + slot + '.color', d.piel && J.piel ? J.piel : d.color, PALETA, true); if (b && d.color2) color(b, 'cuerpo.' + slot + '.color2', d.color2, PALETA, true); }
      titulo('Torso'); minis(R.deGrupo('torso'), rasgoDe('torso'), 'torso', function (x, id) { encajar(x, { id: id, color: colorDe('torso', 'color'), color2: colorDe('torso', 'color2') }); }, ponerRasgo('torso')); dos('torso', 'Tela', 'Detalle');
      titulo('Mangas'); minis(R.deGrupo('brazo'), rasgoDe('brazo'), 'brazo', brazoMini, ponerRasgo('brazo')); dos('brazo', null, 'Tela');
      titulo('Pantalón'); minis(R.deGrupo('pierna'), rasgoDe('pierna'), 'pierna', function (x, id) { piernaMini(x, id, rasgoDe('pie')); }, ponerRasgo('pierna')); dos('pierna', rasgoDe('pierna') === 'piernaMedias' ? 'Medias' : null, 'Tela');
      titulo('Pies'); minis(R.deGrupo('pie'), rasgoDe('pie'), 'pie', function (x, id) { piernaMini(x, rasgoDe('pierna'), id); }, ponerRasgo('pie')); dos('pie', rasgoDe('pie') === 'pieDescalzo' ? null : 'Color', 'Suela');
    },
    extras: function () {
      var L = J.partes || [], f;
      titulo('Puestos');
      if (!L.length) cuerpoP.appendChild(el('p', 'ep-sub', 'Todavía no lleva accesorios. Elige uno abajo.'));
      f = el('div', 'ep-fila');
      L.forEach(function (p, i) { var b = boton((i + 1) + '. ' + (NOM[p.rasgo] || p.rasgo), function () { parte = parte === i ? -1 : i; pintarPanel(); }, 'parte:' + i); b.setAttribute('aria-pressed', String(parte === i)); f.appendChild(b); });
      cuerpoP.appendChild(f);
      if (parte >= 0 && L[parte]) {
        var p = L[parte], r = 'partes.' + parte, d = R.lista[p.rasgo], s, l;
        cuerpoP.appendChild(el('p', 'ep-sub', 'Arrástralo sobre el personaje, o usa los controles.'));
        color('Color', r + '.color', d.color, PALETA, true); if (d.color2) color('Detalle', r + '.color2', d.color2, PALETA, true);
        deslizador('Tamaño', r + '.escala', [0.3, 2.5], 1); deslizador('A los lados', r + '.dx', [-200, 200], 0, 1); deslizador('Arriba y abajo', r + '.dy', [-200, 200], 0, 1); deslizador('Giro', r + '.giro', [-3.14, 3.14], 0); deslizador('Más adelante', r + '.z', [0, 20], d.z || 12, 0.1);
        l = el('label', 'c'); l.appendChild(el('span', '', 'Va pegado a')); s = el('select'); s.dataset.k = r + '.hueso';
        PP.esqueletos.huesos[J.esqueleto].forEach(function (h) { var o = el('option', '', HUESO[h] || h); o.value = h; s.appendChild(o); });
        s.value = huesoDe(p);
        s.addEventListener('change', function () { cambiar(function (j) { poner(j, r + '.hueso', s.value); delete j.partes[parte].dx; delete j.partes[parte].dy; }); pintarPanel(); });
        l.appendChild(s); cuerpoP.appendChild(l);
        f = el('div', 'ep-fila');
        var b = boton('También al otro lado', function () { cambiar(function (j) { poner(j, r + '.espejo', p.espejo ? undefined : true); }); pintarPanel(); }, 'espejo'); b.setAttribute('aria-pressed', String(!!p.espejo)); f.appendChild(b);
        f.appendChild(boton('Quitar', function () { cambiar(function (j) { j.partes.splice(parte, 1); if (!j.partes.length) delete j.partes; }); parte = -1; pintarPanel(); }, 'quitar'));
        cuerpoP.appendChild(f);
      }
      [['gorro', 'Agregar gorro'], ['cara', 'Agregar lentes o pico'], ['antena', 'Agregar antenas o cuernitos'], ['adorno', 'Agregar adorno']].forEach(function (g) {
        titulo(g[1]); minis(R.deGrupo(g[0]), '', 'mas', function (x, id) { if (g[0] === 'antena' || R.lista[id].alas) { x.save(); x.translate(0, g[0] === 'antena' ? 10 : 0); x.scale(g[0] === 'antena' ? 0.46 : 0.42, g[0] === 'antena' ? 0.46 : 0.42); pinta(x, g[0] === 'antena' ? { id: id, ancho: 100, alto: 100, color: R.lista[id].piel ? J.piel : undefined } : { id: id, ancho: 150, alto: 70 }); pinta(x, { id: 'bultoCojin', ancho: 100, alto: 100, color: J.piel }); x.translate(0, -8); PP.cara({ escala: 0.5, nariz: false }).dibujar(x); x.restore(); } else if (R.lista[id].cabeza) cabezaMini(x, J.esqueleto === 'persona' || J.esqueleto === 'cuadrupedo' ? rasgoDe('cabeza') : 'cabezaOvalo', [], { id: id }, true); else encajar(x, { id: id }); },
          function (id) { if (cambiar(function (j) { var q = { rasgo: id }; cae(q, j.esqueleto); j.partes = j.partes || []; j.partes.push(q); })) parte = J.partes.length - 1; });
      });
    },
    caracter: function () {
      cuerpoP.appendChild(el('p', 'ep-sub', 'Cambia cómo hace las expresiones. Pruébalas con los botones de la izquierda.'));
      CARACTER.forEach(function (q) { deslizador(q[1] + ' → ' + q[2], 'caracter.' + q[0], RG.caracter[q[0]], q[3]); });
      cuerpoP.appendChild(boton('Volver al carácter normal', function () { cambiar(function (j) { delete j.caracter; }); pintarPanel(); }, 'car0'));
    }
  };
  function pintarPanel() {
    var ant, k, tabs, donde;
    if (!panel) return;
    ant = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    donde = cuerpoP ? cuerpoP.scrollTop : 0;
    if (panel.dataset.tab !== tab) donde = 0;
    panel.dataset.tab = tab; panel.textContent = '';
    tabs = el('div', 'ep-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Partes del personaje');
    Object.keys(TABS).forEach(function (id) {
      var b = el('button', 'tab', TABS[id]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tab === id)); b.dataset.k = 'tab:' + id;
      b.addEventListener('click', function () { tab = id; if (id !== 'extras') parte = -1; pintarPanel(); });
      tabs.appendChild(b);
    });
    cuerpoP = el('div', 'ep-cuerpo'); cuerpoP.setAttribute('role', 'tabpanel');
    panel.appendChild(tabs); panel.appendChild(cuerpoP);
    PINTA[tab]();
    cuerpoP.scrollTop = donde;
    if (ant) { k = panel.querySelectorAll('[data-k]'); for (var i = 0; i < k.length; i++) if (k[i].dataset.k === ant) { k[i].focus({ preventScroll: true }); break; } }
  }
  function pintarPruebas() {
    if (!pruebas) return;
    pruebas.textContent = '';
    var f = el('div', 'ep-fila');
    if (J.cara !== false) EXPR.forEach(function (e) { var b = boton(e[1], function () { expr = e[0]; if (t && t.cara) t.cara.expresion(expr); pintarPruebas(); }, 'expr:' + e[0]); b.setAttribute('aria-pressed', String(expr === e[0])); f.appendChild(b); });
    pruebas.appendChild(f);
    f = el('div', 'ep-fila');
    POSES[J.esqueleto].forEach(function (q) { f.appendChild(boton(q[1], function () { camina = false; pose = q[0]; if (t) { t.pose(pose); ambiente(); } }, 'pose:' + q[0])); });
    if (J.esqueleto !== 'objeto') f.appendChild(boton('Camina', function () { camina = !camina; pose = 'quieto'; if (t) { if (camina) t.ciclo('camina'); else { t.parar('camina'); t.pose('quieto'); } } }, 'camina'));
    pruebas.appendChild(f);
  }
  function pintarBarra() {
    var ids, k;
    if (!barra.des) return;
    barra.des.disabled = iH <= 0; barra.re.disabled = iH >= hist.length - 1;
    if (document.activeElement !== barra.id) barra.id.value = J.id;
    barra.abrir.textContent = '';
    k = el('option', '', 'Abrir…'); k.value = ''; barra.abrir.appendChild(k);
    ids = Object.keys(guardados).sort();
    ids.forEach(function (id) { var o = el('option', '', id); o.value = 'g:' + id; barra.abrir.appendChild(o); });
    PP.personajes.lista().forEach(function (id) { var o = el('option', '', id + ' (del juego)'); o.value = 'j:' + id; barra.abrir.appendChild(o); });
    barra.abrir.value = '';
  }

  /* ---------- Acciones ---------- */
  /* Dónde cae un adorno nuevo: en un objeto o una criatura, bajo la cara; la bufanda, en el cuello. */
  function cae(p, esq) {
    var d = R.lista[p.rasgo];
    if (d.grupo !== 'adorno' || d.alas) return;
    if (esq === 'objeto') p.dy = 72; else if (d.cuello) p.dy = -44; else if (esq === 'criatura' && d.hueso === 'torso') p.dy = 72;
  }
  function esqueleto(cual) {
    if (J.esqueleto === cual) return;
    cambiar(function (j) {
      j.esqueleto = cual;
      delete j.cuerpo; delete j.proporciones; delete j.piel; delete j.piel2; delete j.colorPelo; delete j.peinado;
      /* Un adorno en un objeto va abajo, para no tapar la cara. */
      (j.partes || []).forEach(function (p) { delete p.hueso; delete p.dx; delete p.dy; cae(p, cual); });
      if (cual === 'cuadrupedo') { j.piel = PELAJES[0]; j.piel2 = CLAROS[1]; }
      if (cual === 'criatura') { j.piel = VIVOS[0]; j.piel2 = CLAROS[2]; }
      if (cual === 'objeto') { if (j.cara !== false) { j.cara = j.cara || {}; j.cara.nariz = false; j.cara.boca = { y: 46 }; } } else if (j.cara) { delete j.cara.nariz; delete j.cara.boca; if (!Object.keys(j.cara).length) delete j.cara; }
    });
    parte = -1; camina = false; pose = 'quieto'; pintarPanel(); pintarPruebas(); decir('Cambiaste de esqueleto. Con Deshacer vuelve el anterior.');
  }
  function nuevo() { return { version: 1, id: libre('personaje'), esqueleto: 'persona', piel: R.tonos[4], colorPelo: '#2e211b', peinado: 'corto' }; }
  function azar() {
    var j = { version: 1, id: J.id, esqueleto: J.esqueleto, cara: { semilla: 1 + Math.floor(Math.random() * 9000) } }, k;
    function r(g) { return unoDe(R.deGrupo(g)); }
    if (j.esqueleto === 'persona') {
      j.piel = unoDe(R.tonos); j.colorPelo = unoDe(PELOS); j.peinado = unoDe(Object.keys(R.peinados));
      j.proporciones = {}; PROP.forEach(function (q) { var g = RG.proporciones[q[0]]; j.proporciones[q[0]] = entre(1 - (1 - g[0]) * 0.6, 1 + (g[1] - 1) * 0.6); });
      var tela = unoDe(PALETA), pan = unoDe(PALETA);
      j.cuerpo = { cabeza: { rasgo: r('cabeza') }, torso: { rasgo: r('torso'), color: tela, color2: unoDe(PALETA) }, brazo: { rasgo: r('brazo'), color2: tela }, pierna: { rasgo: r('pierna'), color2: pan }, pie: { rasgo: unoDe(['zapato', 'bota', 'zapato']) } };
      if (j.cuerpo.pie.rasgo === 'zapato') j.cuerpo.pie.color = unoDe(PALETA);
      if (j.cuerpo.pierna.rasgo === 'piernaMedias') j.cuerpo.pierna.color = unoDe(PALETA);
    } else if (j.esqueleto !== 'objeto') {
      var animal = j.esqueleto === 'cuadrupedo', S = PP.esqueletos.sitios[j.esqueleto].sitios, RP = RG.proporcionesDe[j.esqueleto];
      j.piel = unoDe(animal ? PELAJES : VIVOS); do { j.piel2 = unoDe(CLAROS); } while (PP.personaje.contraste(j.piel, j.piel2) < 1.25 && j.piel !== '#e8e2d8' && j.piel !== '#edebf6');
      j.proporciones = {}; for (k in RP) j.proporciones[k] = entre(1 - (1 - RP[k][0]) * 0.55, 1 + (RP[k][1] - 1) * (k === 'cuello' ? 0.35 : 0.5));
      j.cuerpo = {}; for (k in S) if (R.deGrupo(S[k][0]).length > 1) j.cuerpo[k] = { rasgo: r(S[k][0]) };
      if (!animal && Math.random() < 0.2) { j.cuerpo.pierna = null; delete j.cuerpo.pie; }
      if (!animal && Math.random() < 0.5) j.cara.nariz = false;
    } else { j.cuerpo = { objeto: { rasgo: r('objeto'), color: unoDe(PALETA) } }; j.cara.nariz = false; j.cara.boca = { y: 46 }; }
    if (Math.random() < 0.25) j.cara.estilo = unoDe(Object.keys(PP.cara.estilos));
    j.cara.ceja = { grosor: entre(6, 11) };
    j.partes = [];
    if (j.esqueleto === 'criatura' && Math.random() < 0.6) j.partes.push({ rasgo: r('antena') });
    else if (Math.random() < 0.4) j.partes.push({ rasgo: r('gorro'), color: unoDe(PALETA) });
    if (Math.random() < 0.35) j.partes.push({ rasgo: r('cara'), color: unoDe(['#2f4858', '#8a3b2e', '#1e1a24']) });
    if (j.esqueleto === 'persona' && Math.random() < 0.3) j.partes.push({ rasgo: unoDe(['bufanda', 'estrella']), color: unoDe(PALETA), dy: -18 });
    j.partes.forEach(function (p) { if (p.rasgo === 'bufanda') p.dy = -44; });
    if (!j.partes.length) delete j.partes;
    j.caracter = {}; for (k in RG.caracter) j.caracter[k] = entre(Math.max(0.3, RG.caracter[k][0]), RG.caracter[k][1] * 0.9);
    cambiar(function (x) { for (k in x) delete x[k]; for (k in j) x[k] = j[k]; });
    parte = -1; pintarPanel(); pintarPruebas(); decir('Personaje al azar. Si no te gusta, Deshacer o prueba otro.');
  }
  function renombrar() {
    var id = idLimpio(barra.id.value), antes = J.id;
    if (!/^[a-z][a-z0-9-]{1,23}$/.test(id)) { barra.id.value = J.id; decir('El nombre necesita al menos dos letras o números, y empezar por letra.'); return; }
    if (id === antes) { barra.id.value = id; return; }
    if (guardados[id]) { barra.id.value = J.id; decir('Ya hay un personaje llamado ' + id + '.'); return; }
    delete guardados[antes];
    cambiar(function (j) { j.id = id; });
    barra.id.value = id; decir('Ahora se llama ' + id + '.');
  }
  function texto() { return JSON.stringify(PP.personaje.validar(J).datos, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) && k && !Object.keys(v).length ? undefined : Array.isArray(v) && !v.length ? undefined : v; }, 2) + '\n'; }
  function exportar() {
    var b, a, u;
    try {
      b = new Blob([texto()], { type: 'application/json' }); u = URL.createObjectURL(b);
      a = el('a'); a.href = u; a.download = J.id + '.json'; document.body.appendChild(a); a.click(); a.remove();
      PP.anim.espera(4000).luego(function () { URL.revokeObjectURL(u); });
      decir('Descargado ' + J.id + '.json. Para usarlo en un juego va en assets/papel/personajes/.');
    } catch (e) { decir('No se pudo descargar. Usa Copiar.'); }
  }
  function copiar() {
    function no() { decir('Este navegador no deja copiar. Usa Exportar.'); }
    if (!navigator.clipboard || !navigator.clipboard.writeText) { no(); return; }
    navigator.clipboard.writeText(texto()).then(function () { decir('Copiado.'); }, no);
  }
  function importar(archivo) {
    var fr;
    if (!archivo) return;
    if (archivo.size > 20480) { decir('Ese archivo es muy grande para ser un personaje (20 KB como mucho).'); return; }
    fr = new FileReader();
    fr.onerror = function () { decir('No se pudo leer el archivo.'); };
    fr.onload = function () {
      var j, v;
      try { j = JSON.parse(String(fr.result).replace(/^﻿/, '')); } catch (e) { decir('Ese archivo no es un personaje: no es JSON válido.'); return; }
      v = PP.personaje.validar(j);
      if (!v.ok) { decir('No se importó: ' + explicar(v.errores)); return; }
      /* Si ya hay otro distinto con ese nombre, entra con uno nuevo: importar nunca pisa lo guardado. */
      if (guardados[j.id] && JSON.stringify(PP.personaje.validar(guardados[j.id]).datos) !== JSON.stringify(v.datos)) j.id = libre(j.id);
      abrir(j, 'Importado ' + j.id + '.');
    };
    fr.readAsText(archivo);
  }
  function borrar() {
    var ids = Object.keys(guardados);
    if (barra.borrar.dataset.seguro !== '1') { barra.borrar.dataset.seguro = '1'; barra.borrar.textContent = '¿Seguro? Borrar'; PP.anim.espera(4000).luego(soltarBorrar); return; }
    soltarBorrar();
    var fuera = J.id; delete guardados[fuera];
    ids = Object.keys(guardados);
    hist = []; iH = -1;
    abrir(ids.length ? guardados[ids[0]] : nuevo(), 'Borrado ' + fuera + ' de este navegador.');
  }
  function soltarBorrar() { if (barra.borrar) { barra.borrar.dataset.seguro = ''; barra.borrar.textContent = 'Borrar'; } }

  /* ---------- Arrastrar un accesorio sobre el personaje ---------- */
  function huesoDe(p) { var d = R.lista[p.rasgo]; return p.hueso || PP.esqueletos.sitios[J.esqueleto].va[d.hueso] || d.hueso; }
  function alBajar(ev) {
    var p = J.partes && J.partes[parte], q, m;
    if (!p || tab !== 'extras' || !t) return;
    m = t.donde(huesoDe(p));
    if (!m) return;
    q = E.aLienzo(ev.clientX, ev.clientY);
    arrastre = { x: q.x, y: q.y, dx: p.dx || 0, dy: p.dy || 0, m: { a: m.a, b: m.b, c: m.c, d: m.d }, id: ev.pointerId };
    try { E.el.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura también sirve */ }
    ev.preventDefault();
  }
  function alMover(ev) {
    var q = E.aLienzo(ev.clientX, ev.clientY), m, det, x, y;
    mirada = q;
    if (arrastre && arrastre.id === ev.pointerId) {
      m = arrastre.m; det = m.a * m.d - m.b * m.c; x = q.x - arrastre.x; y = q.y - arrastre.y;
      cambiar(function (j) {
        j.partes[parte].dx = Math.round(Math.max(-200, Math.min(200, arrastre.dx + (m.d * x - m.c * y) / det)));
        j.partes[parte].dy = Math.round(Math.max(-200, Math.min(200, arrastre.dy + (m.a * y - m.b * x) / det)));
      }, true);
    } else if (t && t.cara) t.cara.mirarA(q.x, q.y, { ms: 90 });
  }
  function alSoltar(ev) { if (!arrastre || arrastre.id !== ev.pointerId) return; arrastre = null; anotar(); sucio = 2; PP.reloj.pedir(); pintarPanel(); }

  /* ---------- Arranque ---------- */
  function armar() {
    var cont = el('div', 'ep'), b = el('div', 'ep-barra'), izq = el('div', 'ep-izq'), host = el('div', 'ep-escena'), l, archivo, ult, tab0;
    raiz.textContent = '';
    l = el('label', ''); l.appendChild(el('span', '', 'Nombre ')); barra.id = el('input'); barra.id.type = 'text'; barra.id.title = 'Un nombre de fantasía: el repo es público'; barra.id.maxLength = 24; barra.id.autocomplete = 'off'; barra.id.spellcheck = false; barra.id.dataset.k = 'id'; l.appendChild(barra.id); b.appendChild(l);
    barra.id.addEventListener('change', renombrar);
    barra.abrir = el('select'); barra.abrir.setAttribute('aria-label', 'Abrir un personaje');
    barra.abrir.addEventListener('change', function () { var v = barra.abrir.value, id = v.slice(2); if (v.charAt(0) === 'g' && guardados[id]) abrir(guardados[id], 'Abierto ' + id + '.'); else if (v.charAt(0) === 'j') { var j = PP.personajes.datos(id); if (guardados[id]) j.id = libre(id); abrir(j, 'Copia de ' + id + ' abierta. El del juego no cambia hasta que reemplaces su archivo.'); } });
    b.appendChild(barra.abrir);
    b.appendChild(boton('Nuevo', function () { abrir(nuevo(), 'Personaje nuevo.'); }, 'nuevo'));
    b.appendChild(boton('Al azar', azar, 'azar'));
    b.appendChild(boton('Duplicar', function () { var j = clon(J); j.id = libre(J.id); abrir(j, 'Duplicado como ' + j.id + '.'); }, 'duplicar'));
    barra.des = boton('Deshacer', function () { irA(iH - 1); }, 'deshacer'); b.appendChild(barra.des);
    barra.re = boton('Rehacer', function () { irA(iH + 1); }, 'rehacer'); b.appendChild(barra.re);
    archivo = el('input'); archivo.type = 'file'; archivo.accept = '.json,application/json'; archivo.id = 'ep-archivo'; archivo.hidden = true;
    archivo.addEventListener('change', function () { importar(archivo.files && archivo.files[0]); archivo.value = ''; });
    b.appendChild(archivo); b.appendChild(boton('Importar', function () { archivo.click(); }, 'importar'));
    b.appendChild(boton('Exportar', exportar, 'exportar')); b.appendChild(boton('Copiar', copiar, 'copiar'));
    barra.borrar = boton('Borrar', borrar, 'borrar'); b.appendChild(barra.borrar);
    nota = el('p', 'ep-nota'); nota.setAttribute('aria-live', 'polite');
    pruebas = el('div', ''); pruebas.style.cssText = 'display:flex;flex-direction:column;gap:6px';
    panel = el('div', 'ep-panel');
    izq.appendChild(host); izq.appendChild(pruebas); izq.appendChild(nota);
    cont.appendChild(b); cont.appendChild(izq); cont.appendChild(panel);
    tab0 = UI.tablero({ contenido: cont }); raiz.appendChild(tab0);

    E = PP.escena(host, { ancho: 560, alto: 560, nombre: 'Vista del personaje' });
    ult = cargarLista();
    J = ult ? clon(guardados[ult]) : nuevo();
    hist = [JSON.stringify(J)]; iH = 0;
    guardar(); pintarBarra(); pintarPanel(); pintarPruebas();
    decir(ult ? 'Seguiste donde ibas: ' + ult + '.' : 'Empieza por el cuerpo, o prueba Al azar.');
    if (!E) { decir('Este navegador no puede dibujar el personaje.'); return; }
    PP.reloj.alCuadro(cuadro, PP.reloj.ORDEN.logica);
    sucio = 2; PP.reloj.pedir();
    E.el.addEventListener('pointerdown', alBajar); E.el.addEventListener('pointermove', alMover); E.el.addEventListener('pointerup', alSoltar); E.el.addEventListener('pointercancel', alSoltar);
    E.el.addEventListener('pointerleave', function () { mirada = null; if (!arrastre && t && t.cara) t.cara.mirar(null); });
    document.addEventListener('keydown', function (ev) {
      var k = ev.key.toLowerCase(), q = ev.target;
      if (!(ev.ctrlKey || ev.metaKey) || (q && q.type === 'text')) return;
      if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); irA(iH - 1); }
      else if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); irA(iH + 1); }
    });
    window.__editor = { json: function () { return clon(J); }, texto: texto, titere: function () { return t; }, guardados: function () { return Object.keys(guardados); }, E: E };
  }
  var ini = UI.boton({ texto: 'ABRIR EDITOR', primario: true, alPulsar: function () { P.sonido('paso'); armar(); } });
  ini.id = 'play';
  raiz.appendChild(UI.tablero({ contenido: UI.panel({ titulo: 'Editor de personajes', contenido: ini }) }));
})();
