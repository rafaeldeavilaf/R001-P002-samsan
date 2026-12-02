/* ============================================================
   SAMSAN — PERSONAJES DEL MOTOR DE PAPEL (assets/papel/personaje.js)
   Un personaje es un archivo de datos (JSON): un esqueleto con proporciones,
   rasgos del catálogo (rasgos.js) y una cara con carácter (cara.js). Aquí se
   valida y se convierte en un títere (titere.js).
   Contrato en docs/motor-papel.md, sección 3.14.

     var t = PP.personaje(json);                 // títere, o null si no sirve
     t.nodo(E, { x: 300, y: 250, escala: 0.6 }); t.cara.expresion('feliz'); t.ciclo('camina');
     PP.personajes.crear('pompon')               // de los que el build metió con «// personajes: pompon»
     PP.personaje.validar(json)                  // -> { ok, errores: [{ donde, codigo, valor }], datos }

   EL JSON (version 1)
     { "version": 1, "id": "pompon", "esqueleto": "persona" | "objeto",
       "piel": "#82502e", "colorPelo": "#2e211b", "peinado": "afro",        (solo persona)
       "proporciones": { cabeza, cabezaAncho, torsoAncho, torsoAlto, brazoLargo, brazoAncho, piernaLargo, piernaAncho, mano, pie },
       "cuerpo": { cabeza|oreja|torso|brazo|mano|pierna|pie|objeto: { "rasgo", "color", "color2", "ancho", "alto" } },
       "partes": [ { "rasgo", "hueso", "color", "color2", "escala", "dx", "dy", "giro", "z", "espejo" } ],
       "cara": { estilo, escala, x, y, ojo, ceja, boca, nariz, tinta, expresion, semilla },
       "caracter": { exagera, ritmo, parpadeo, miradas } }
   piel pinta de una vez cabeza, orejas, brazos, manos, piernas y pies descalzos, y ajusta nariz, boca y bordes para que
   la cara se lea en cualquier tono; un color puesto en cuerpo o en cara manda sobre ella. colorPelo pinta el peinado,
   los pelos sin color y las cejas. peinado es uno de PP.rasgos.peinados.
   Todo salvo version, id y esqueleto es opcional. Los números fuera de rango se recortan; una clave o un rasgo que
   no existe, un color mal escrito o un tipo equivocado son error. Solo datos: ni funciones ni HTML.
   ancho y alto de cuerpo solo valen en el objeto; en la persona mandan las proporciones.

   ESQUELETO PERSONA: con todas las proporciones en 1 torso y pies caen donde los del muñeco con cara, pero sin huecos: cada
   pieza se monta un poco sobre la vecina (los brazos y las piernas, detrás del torso; las orejas, detrás de la cabeza).
   Crece hacia arriba: los pies no se mueven. Lo que va al cuello (cuello: true en rasgos.js) sube y se ensancha con el torso. Poses quieto, saluda, celebra, piensa, senala, senalaIzq y senalaDer; ciclos
   camina y respira. ESQUELETO OBJETO: los gestos de PP.titeres.objeto.
   El motor no trae textos: los errores son códigos y el juego (o el editor) los dice en palabras.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var tiene = Object.prototype.hasOwnProperty, DOS_PI = Math.PI * 2, VERSION = 1, TOPE_PARTES = 24;
  function esNum(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }
  function esObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function tope(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- Rangos ---------- */
  var PROP = {
    cabeza: [0.6, 1.5], cabezaAncho: [0.75, 1.3], torsoAncho: [0.6, 1.6], torsoAlto: [0.6, 1.6], brazoLargo: [0.7, 1.3], brazoAncho: [0.6, 1.4],
    piernaLargo: [0.5, 1.6], piernaAncho: [0.6, 1.4], mano: [0.7, 1.4], pie: [0.7, 1.4]
  };
  var SLOTS = { cabeza: 'cabezaOvalo', oreja: 'orejaRedonda', torso: 'torsoCamisa', brazo: 'brazoCorto', mano: 'manoRedonda', pierna: 'piernaCorta', pie: 'pieDescalzo' };
  var HUESOS = {
    persona: ['cabeza', 'cara', 'torso', 'brazoIzq', 'brazoDer', 'manoIzq', 'manoDer', 'piernaIzq', 'piernaDer', 'pieIzq', 'pieDer'],
    objeto: ['cuerpo', 'cara']
  };
  var CARACTER = { exagera: [0.2, 1.6], ritmo: [0.3, 2.5], parpadeo: [0.2, 3], miradas: [0, 1] };
  var CARA = { escala: [0.4, 2], x: [-120, 120], y: [-160, 160], semilla: [1, 9999] };
  var OJO = { rx: [8, 30], ry: [8, 30], sep: [20, 60], pupila: [5, 20], caido: [0, 0.3] };
  var CEJA = { ancho: [12, 56], grosor: [4, 16], y: [4, 30] };
  var BOCA = { y: [24, 110], escala: [0.6, 2] };
  var NARIZ = { y: [12, 70], rx: [4, 26], ry: [4, 26] };

  /* ============================================================
     Validar
     ============================================================ */
  function validar(j) {
    var errores = [], d = {}, k, i, q, r, s;
    function mal(donde, codigo, valor) { errores.push({ donde: donde, codigo: codigo, valor: valor === undefined ? null : valor }); }
    function num(o, k2, rango, donde, sal) {
      if (o[k2] === undefined) return;
      if (!esNum(o[k2])) mal(donde + '.' + k2, 'numero', o[k2]); else sal[k2] = tope(o[k2], rango[0], rango[1]);
    }
    function color(o, k2, donde, sal, nulo) {
      if (o[k2] === undefined) return;
      if (nulo && o[k2] === null) { sal[k2] = null; return; }
      if (typeof o[k2] !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(o[k2])) mal((donde ? donde + '.' : '') + k2, 'color', o[k2]); else sal[k2] = o[k2].toLowerCase();
    }
    function claves(o, buenas, donde) { for (var c in o) if (tiene.call(o, c) && buenas.indexOf(c) < 0) mal(donde + '.' + c, 'clave', c); }
    function grupoNum(o, nombre, rangos, donde, sal, otras) {
      var v = o[nombre], x;
      if (v === undefined) return null;
      if (!esObj(v)) { mal(donde + nombre, 'objeto', v); return null; }
      claves(v, Object.keys(rangos).concat(otras || []), donde + nombre);
      sal[nombre] = {};
      for (x in rangos) num(v, x, rangos[x], donde + nombre, sal[nombre]);
      return v;
    }
    if (!esObj(j)) { mal('', 'objeto', j); return { ok: false, errores: errores, datos: null }; }
    claves(j, ['version', 'id', 'esqueleto', 'piel', 'colorPelo', 'peinado', 'proporciones', 'cuerpo', 'partes', 'cara', 'caracter'], '');
    if (j.version !== VERSION) mal('version', 'version', j.version);
    d.version = VERSION;
    if (typeof j.id !== 'string' || !/^[a-z][a-z0-9-]{1,23}$/.test(j.id)) mal('id', 'id', j.id); else d.id = j.id;
    if (!tiene.call(HUESOS, j.esqueleto)) { mal('esqueleto', 'no-existe', j.esqueleto); return { ok: false, errores: errores, datos: null }; }
    d.esqueleto = j.esqueleto;
    if (d.esqueleto === 'persona') {
      d.proporciones = {}; grupoNum(j, 'proporciones', PROP, '', d);
      color(j, 'piel', '', d); color(j, 'colorPelo', '', d);
      if (j.peinado !== undefined) { if (!PP.rasgos || typeof j.peinado !== 'string' || !tiene.call(PP.rasgos.peinados, j.peinado)) mal('peinado', 'no-existe', j.peinado); else d.peinado = j.peinado; }
    } else ['proporciones', 'piel', 'colorPelo', 'peinado'].forEach(function (n) { if (j[n] !== undefined) mal(n, 'no-aplica'); });

    d.cuerpo = {};
    if (j.cuerpo !== undefined && !esObj(j.cuerpo)) mal('cuerpo', 'objeto', j.cuerpo);
    else for (k in j.cuerpo || {}) {
      if (!tiene.call(j.cuerpo, k)) continue;
      q = j.cuerpo[k]; s = 'cuerpo.' + k;
      if (d.esqueleto === 'persona' ? !tiene.call(SLOTS, k) : k !== 'objeto') { mal(s, 'clave', k); continue; }
      if (q === null && k === 'oreja') { d.cuerpo.oreja = null; continue; }
      if (!esObj(q)) { mal(s, 'objeto', q); continue; }
      claves(q, k === 'objeto' ? ['rasgo', 'color', 'color2', 'ancho', 'alto'] : ['rasgo', 'color', 'color2'], s);
      r = {};
      if (q.rasgo !== undefined) {
        if (!PP.rasgos || !tiene.call(PP.rasgos.lista, q.rasgo) || PP.rasgos.lista[q.rasgo].grupo !== k) mal(s + '.rasgo', 'no-existe', q.rasgo); else r.rasgo = q.rasgo;
      }
      color(q, 'color', s, r); color(q, 'color2', s, r);
      num(q, 'ancho', [80, 300], s, r); num(q, 'alto', [80, 300], s, r);
      d.cuerpo[k] = r;
    }

    d.partes = [];
    if (j.partes !== undefined && !Array.isArray(j.partes)) mal('partes', 'lista', j.partes);
    else if (j.partes) {
      if (j.partes.length > TOPE_PARTES) mal('partes', 'demasiadas', j.partes.length);
      for (i = 0; i < j.partes.length && i < TOPE_PARTES; i++) {
        q = j.partes[i]; s = 'partes[' + i + ']';
        if (!esObj(q)) { mal(s, 'objeto', q); continue; }
        claves(q, ['rasgo', 'hueso', 'color', 'color2', 'escala', 'dx', 'dy', 'giro', 'z', 'espejo'], s);
        r = {};
        if (!PP.rasgos || !tiene.call(PP.rasgos.lista, q.rasgo) || ['pelo', 'gorro', 'cara', 'adorno'].indexOf(PP.rasgos.lista[q.rasgo].grupo) < 0) { mal(s + '.rasgo', 'no-existe', q.rasgo); continue; }
        r.rasgo = q.rasgo;
        if (q.hueso !== undefined) { if (HUESOS[d.esqueleto].indexOf(q.hueso) < 0) { mal(s + '.hueso', 'no-existe', q.hueso); continue; } r.hueso = q.hueso; }
        color(q, 'color', s, r); color(q, 'color2', s, r);
        num(q, 'escala', [0.3, 2.5], s, r); num(q, 'dx', [-200, 200], s, r); num(q, 'dy', [-200, 200], s, r); num(q, 'giro', [-Math.PI, Math.PI], s, r); num(q, 'z', [0, 20], s, r);
        if (q.espejo !== undefined) { if (typeof q.espejo !== 'boolean') mal(s + '.espejo', 'logico', q.espejo); else r.espejo = q.espejo; }
        d.partes.push(r);
      }
    }

    if (j.cara === false) d.cara = false;
    else {
      d.cara = {};
      q = j.cara;
      if (q !== undefined && !esObj(q)) mal('cara', 'objeto', q);
      else if (q) {
        claves(q, Object.keys(CARA).concat(['estilo', 'ojo', 'ceja', 'boca', 'nariz', 'tinta', 'expresion']), 'cara');
        for (k in CARA) num(q, k, CARA[k], 'cara', d.cara);
        if (q.estilo !== undefined) { if (!PP.cara || !tiene.call(PP.cara.estilos, q.estilo)) mal('cara.estilo', 'no-existe', q.estilo); else d.cara.estilo = q.estilo; }
        if (q.expresion !== undefined) { if (!PP.cara || !tiene.call(PP.cara.expresiones, q.expresion)) mal('cara.expresion', 'no-existe', q.expresion); else d.cara.expresion = q.expresion; }
        color(q, 'tinta', 'cara', d.cara);
        r = grupoNum(q, 'ojo', OJO, 'cara.', d.cara, ['blanco', 'iris']); if (r) { color(r, 'blanco', 'cara.ojo', d.cara.ojo, true); color(r, 'iris', 'cara.ojo', d.cara.ojo, true); }
        r = grupoNum(q, 'ceja', CEJA, 'cara.', d.cara, ['color']); if (r) color(r, 'color', 'cara.ceja', d.cara.ceja);
        r = grupoNum(q, 'boca', BOCA, 'cara.', d.cara, ['color']); if (r) color(r, 'color', 'cara.boca', d.cara.boca);
        if (q.nariz === false) d.cara.nariz = false;
        else { r = grupoNum(q, 'nariz', NARIZ, 'cara.', d.cara, ['color']); if (r) color(r, 'color', 'cara.nariz', d.cara.nariz); }
      }
    }
    d.caracter = {};
    grupoNum(j, 'caracter', CARACTER, '', d);
    if (!d.caracter) d.caracter = {};
    return { ok: errores.length === 0, errores: errores, datos: errores.length ? null : d };
  }

  /* ============================================================
     Esqueletos
     ============================================================ */
  /* Medidas de una persona. Los números son los del muñeco (titere.js) cuando todo vale 1; el suelo está en y = 198. */
  function medidas(p) {
    var v = {}, k, m = {};
    for (k in PROP) v[k] = p && esNum(p[k]) ? tope(p[k], PROP[k][0], PROP[k][1]) : 1;
    m.hw = 168 * v.cabeza * v.cabezaAncho; m.hh = 208 * v.cabeza; m.hk = v.cabeza * Math.min(1, v.cabezaAncho);
    m.tw = 88 * v.torsoAncho; m.th = 84 * v.torsoAlto; m.aw = 44 * v.brazoAncho; m.al = 80 * v.brazoLargo;
    m.lw = 44 * v.piernaAncho; m.ll = 72 * v.piernaLargo; m.hr = 22 * v.mano; m.fw = 64 * v.pie; m.fh = 40 * v.pie;
    m.pieY = 198 - m.fh / 2; m.piernaAbajo = m.pieY - 18 * v.pie - 6; m.piernaArriba = m.piernaAbajo - m.ll;
    m.torsoAbajo = m.piernaArriba - 4; m.torsoArriba = m.torsoAbajo - m.th; m.torsoY = m.torsoAbajo - m.th / 2;
    m.cinturaY = m.torsoY + 34 * v.torsoAlto; m.cuelloY = m.torsoArriba + Math.min(8, m.th * 0.1); m.hombroY = m.torsoArriba + 12; m.hombroX = m.tw / 2 + m.aw / 2 - Math.min(m.aw * 0.3, m.tw * 0.22);
    m.piernaX = Math.min(m.lw / 2 + 2, Math.max(m.tw / 2 - m.lw * 0.45, m.lw * 0.3)); if (m.piernaX < m.lw / 2) m.piernaX = m.lw / 2 + 1;
    m.piernaX = Math.max(m.piernaX, Math.min(m.tw * 0.23, m.tw / 2 - m.lw / 2));      /* bajo un torso ancho se abren */
    /* La pierna entra por arriba en el torso y por abajo en el pie. */
    m.lt = m.piernaArriba - 4 - Math.min(16, m.th * 0.2); m.lp = 198 - m.fh + Math.min(8, m.fh * 0.22) - m.lt;
    m.cuello = v.torsoAncho < 1 ? v.torsoAncho : 1 + (v.torsoAncho - 1) * 0.45;
    m.f = v.piernaLargo;
    return m;
  }
  function persona(m) {
    var f = m.f, pies = (m.al - 12) + (m.hr - 4), ang, corre, arriba, mete, hombro = m.hombroY - m.cinturaY, pelvis = m.piernaArriba + 6, pp = pelvis - m.lt - m.lp / 2;
    /* La mano a la barbilla: el ángulo con que el brazo rígido llega a esa altura. */
    ang = -Math.acos(tope((m.cuelloY - m.hombroY + 2) / pies, -0.9, 0.9));
    /* Con el hombro metido en el torso la mano se pasaría de la barbilla: el brazo, que ahí va por delante, se corre. */
    corre = -tope(-Math.sin(ang) * pies - m.hombroX - 8, 0, m.aw * 0.5);
    /* Con una cabeza ancha los brazos en alto se abren, para que las manos no queden sobre la cara. */
    arriba = Math.PI - Math.asin(tope((m.hw / 2 + m.hr * 0.6 - m.tw / 2) / pies, 0.71, 0.9));
    /* Un brazo levantado gira por la punta: se mete hasta el hombro para no quedar en el aire. */
    mete = m.hombroX - m.tw / 2 + 2;
    function izq(a) { return { angulo: a, x: mete }; }
    function der(a) { return { angulo: -a, x: -mete }; }
    function senala(o, t) {
      var lado = o && (o.lado === 'izq' || o.lado === -1);
      if (t && t.espejado()) lado = !lado;
      return lado ? { brazoIzq: izq(1.72), cabeza: -0.05 } : { brazoDer: der(1.72), cabeza: 0.05 };
    }
    return {
      huesos: {
        torso: { x: 0, y: m.cinturaY, px: 0, py: m.cinturaY - m.torsoY, z: 5 },
        piernaIzq: { padre: 'torso', x: -m.piernaX, y: pelvis - m.cinturaY, px: 0, py: pp, z: 1 },
        piernaDer: { padre: 'torso', x: m.piernaX, y: pelvis - m.cinturaY, px: 0, py: pp, z: 2 },
        pieIzq: { padre: 'piernaIzq', x: -4, y: m.ll, px: 4, py: -(m.pieY - m.piernaAbajo - 6), z: 3 },
        pieDer: { padre: 'piernaDer', x: 4, y: m.ll, px: -4, py: -(m.pieY - m.piernaAbajo - 6), z: 4 },
        brazoIzq: { padre: 'torso', x: -m.hombroX, y: hombro, px: 0, py: -m.al / 2 + 10, z: 4.8 },
        brazoDer: { padre: 'torso', x: m.hombroX, y: hombro, px: 0, py: -m.al / 2 + 10, z: 4.9 },
        manoIzq: { padre: 'brazoIzq', x: -4, y: m.al - 12, px: 0, py: -m.hr + 4, z: 8 },
        manoDer: { padre: 'brazoDer', x: 4, y: m.al - 12, px: 0, py: -m.hr + 4, z: 9 },
        cabeza: { padre: 'torso', x: 0, y: m.cuelloY - m.cinturaY, px: 0, py: m.hh / 2 - 2, z: 10 }
      },
      poses: {
        quieto: {},
        saluda: { brazoDer: der(Math.min(2.3, arriba)), manoDer: { angulo: -0.15, z: 17 }, cabeza: 0.05, ondas: [
          { hueso: 'brazoDer', angulo: 0.2, ms: 1100, vueltas: 3, tras: true }, { hueso: 'manoDer', angulo: 0.4, ms: 1100, vueltas: 3, tras: true }] },
        celebra: { brazoIzq: izq(arriba), brazoDer: der(arriba), manoIzq: { z: 16 }, manoDer: { z: 17 }, ondas: [{ hueso: 'torso', y: -34 * Math.max(0.7, f), ms: 440, forma: 'salto' }, { nodo: true, elev: 0.4, ms: 440, forma: 'salto' }] },
        piensa: { cabeza: 0.07, brazoIzq: { angulo: ang, x: corre, z: 16 }, manoIzq: { angulo: -0.2, z: 17 } },
        senalaIzq: { brazoIzq: izq(1.72), cabeza: -0.05 }, senalaDer: { brazoDer: der(1.72), cabeza: 0.05 }, senala: senala
      },
      ciclos: {
        camina: { ms: 760, cuadros: function (p, t) {
          var s = Math.sin(DOS_PI * p), izq = s > 0 ? s : 0, der = s < 0 ? -s : 0, H = t.huesos, h;
          h = H.torso; h.y = -6 * f * (izq + der); h.angulo = 0.035 * s; H.cabeza.angulo = -0.03 * s;
          h = H.piernaIzq; h.angulo = 0.26 * izq; h.y = -7 * f * izq; H.pieIzq.angulo = -0.26 * izq;
          h = H.piernaDer; h.angulo = -0.26 * der; h.y = -7 * f * der; H.pieDer.angulo = 0.26 * der;
          H.brazoDer.angulo = -0.3 * izq; H.manoDer.angulo = -0.18 * izq; H.brazoIzq.angulo = 0.3 * der; H.manoIzq.angulo = 0.18 * der;
        } },
        respira: { ms: 3600, ambiente: true, cuadros: function (p, t) {
          var s = (1 - Math.cos(DOS_PI * p)) / 2, H = t.huesos;
          H.torso.dy += -1.6 * s; H.cabeza.dy += -0.8 * s; H.piernaIzq.dy += 1.6 * s; H.piernaDer.dy += 1.6 * s;
          H.brazoIzq.da += 0.012 * s; H.brazoDer.da += -0.012 * s;
        } }
      }
    };
  }
  PP.esqueletos = {
    nombres: Object.keys(HUESOS), huesos: HUESOS, proporciones: PROP, cuerpo: SLOTS,
    persona: function (p) { var m = medidas(p), r = persona(m); r.medidas = m; return r; }
  };

  /* ============================================================
     Armar
     ============================================================ */
  /* ---------- Que la cara se lea en cualquier piel ---------- */
  function luz(hex) {
    var n = parseInt(hex.slice(1), 16), r = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2];
  }
  function contraste(a, b) { var x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mezcla(a, b, f) {
    var m = parseInt(a.slice(1), 16), n = parseInt(b.slice(1), 16), s = '#', i, v;
    for (i = 16; i >= 0; i -= 8) { v = Math.round((m >> i & 255) * (1 - f) + (n >> i & 255) * f); s += (v < 16 ? '0' : '') + v.toString(16); }
    return s;
  }
  var BOCAS_PIEL = ['#b8453a', '#9c3330', '#7e2b2b', '#651f22', '#e58a7a', '#f0a394'], TINTA = '#2b2230';
  /* El primero de la lista que separa lo que se pide del fondo; si ninguno llega, el que más. */
  function elige(lista, fondo, min) {
    var i, mejor = lista[0];
    for (i = 0; i < lista.length; i++) { if (contraste(lista[i], fondo) >= min) return lista[i]; if (contraste(lista[i], fondo) > contraste(mejor, fondo)) mejor = lista[i]; }
    return mejor;
  }
  function rasgosDePiel(piel, ceja) {
    var r = { ceja: ceja, boca: elige(BOCAS_PIEL, piel, 2.2), nariz: luz(piel) < 0.12 ? mezcla(piel, '#ffffff', 0.16) : PP.oscurecer(piel, 0.86), halo: null, haloOjo: null, labios: contraste('#7e2b2b', piel) < 2.2 }, f;
    /* Una ceja clara sobre piel clara (pelo rubio): la misma ceja, más oscura. Una algo más clara que una piel oscura: más clara todavía. */
    if (luz(ceja) > luz(piel)) for (f = 0.05; f < 0.8 && contraste(r.ceja, piel) < 2.2 && luz(piel) < 0.2; f += 0.05) r.ceja = mezcla(ceja, '#fff2df', f);
    if (contraste(TINTA, piel) >= 2.2) for (f = 0.95; f > 0.2 && contraste(r.ceja, piel) < 2.2; f -= 0.05) r.ceja = PP.oscurecer(ceja, f);
    ceja = r.ceja;
    /* Con poca diferencia entre la ceja (o la línea del ojo cerrado) y la piel, un borde de papel más claro detrás. */
    function borde(de) { var h = null; if (contraste(de, piel) < 2.2) for (f = 0.1; f < 0.95; f += 0.05) { h = mezcla(piel, '#fff2df', f); if (contraste(h, de) >= 2.2) break; } return h; }
    r.halo = borde(ceja); r.haloOjo = borde(TINTA);
    return r;
  }
  function caraDe(d, k) {
    var c = {}, x, piel, rp;
    for (x in d.cara) if (tiene.call(d.cara, x)) c[x] = d.cara[x];
    function con(nombre, clave, valor) { var q = {}, y; for (y in c[nombre] || {}) q[y] = c[nombre][y]; if (q[clave] === undefined) q[clave] = valor; c[nombre] = q; }
    if (d.colorPelo) con('ceja', 'color', d.colorPelo);
    piel = d.piel || (d.cuerpo.cabeza && d.cuerpo.cabeza.color);
    if (d.esqueleto === 'persona' && piel) {
      rp = rasgosDePiel(piel, (c.ceja && c.ceja.color) || '#5a3a26');
      con('ceja', 'color', rp.ceja); if (!(d.cara && d.cara.ceja && d.cara.ceja.color)) c.ceja.color = rp.ceja;
      con('boca', 'color', rp.boca);
      if (c.nariz !== false) con('nariz', 'color', rp.nariz);
      if (rp.halo) c.halo = rp.halo;
      if (rp.haloOjo) c.haloOjo = rp.haloOjo;
      if (rp.labios) c.labios = true;
    }
    c.escala = (esNum(c.escala) ? c.escala : 1) * k;
    c.caracter = d.caracter;
    return c;
  }
  PP.personaje = function (json, o) {
    var v = validar(json), d = v.datos, t, sk, m, H, cara = null, k, i, q, r, sinClave;
    o = o || {};
    if (!v.ok) {
      if (window.console && console.error) console.error('personaje ' + (json && json.id) + ': ' + v.errores.map(function (e) { return e.donde + ' (' + e.codigo + ')'; }).join(', '));
      return null;
    }
    if (!PP.rasgos || !PP.titere) return null;
    sinClave = o.sinClave === true;
    function pieza(id, c, w, h) {
      return function () { return PP.rasgos.hacer({ id: id, color: c.color, color2: c.color2, ancho: w, alto: h, sinClave: sinClave }); };
    }
    function slot(n) {
      var c = d.cuerpo[n] || {}, id = c.rasgo || SLOTS[n], f = PP.rasgos.lista[id].piel;
      if (d.piel && f && !c.color) c = { color: f === 1 ? d.piel : PP.oscurecer(d.piel, f), color2: c.color2 };
      return { id: id, c: c };
    }
    function peloDe(p) {
      if (!d.colorPelo || p.color || PP.rasgos.lista[p.rasgo].grupo !== 'pelo') return p;
      var q = {}, x; for (x in p) q[x] = p[x];
      q.color = d.colorPelo;
      return q;
    }
    /* Un extra: w, h y centro de la cabeza para los que la visten; el pivote va donde se pide y la pieza gira ahí. */
    function extra(H2, n, p, sitio, espejo) {
      var R = PP.rasgos.lista[p.rasgo], e = esNum(p.escala) ? p.escala : 1, s = espejo ? -1 : 1, hueso = p.hueso || R.hueso;
      if (espejo && /(Izq|Der)$/.test(hueso)) hueso = hueso.replace(/Izq$|Der$/, function (x) { return x === 'Izq' ? 'Der' : 'Izq'; });
      var at = sitio(hueso);
      if (!at) return;
      if (R.cuello && hueso === 'torso' && at.cuello) at = { x: at.x, y: at.y - at.h / 2 + 56, k: at.cuello };
      H2[n] = { padre: hueso, x: at.x + s * (p.dx || 0), y: at.y + (p.dy || 0), angulo: s * (p.giro || 0), z: esNum(p.z) ? p.z : esNum(R.z) ? R.z : 12, suelo: false,
        pieza: R.cabeza && at.w ? pieza(p.rasgo, p, at.w * e, at.h * e) : pieza(p.rasgo, p, R.ancho * e * (at.k || 1), R.alto * e * (at.k || 1)) };
    }
    function extras(H2, sitio) {
      for (i = 0; i < d.partes.length; i++) { extra(H2, 'p' + i, d.partes[i], sitio, false); if (d.partes[i].espejo) extra(H2, 'p' + i + 'b', d.partes[i], sitio, true); }
    }

    if (d.esqueleto === 'objeto') {
      q = d.cuerpo.objeto || {}; r = q.rasgo || 'pelota';
      k = PP.rasgos.lista[r];
      m = { w: q.ancho || k.ancho, h: q.alto || k.alto };
      H = {};
      extras(H, function (h) {
        if (h === 'cuerpo') return { x: 0, y: 0, w: m.w, h: m.h, k: 1 };
        if (h === 'cabeza') return null;
        return d.cara === false ? null : { x: 0, y: 0, k: esNum(d.cara.escala) ? d.cara.escala : 1 };
      });
      /* En un objeto, lo que iría en la cabeza o el torso va en el cuerpo. */
      for (i = 0; i < d.partes.length; i++) {
        k = PP.rasgos.lista[d.partes[i].rasgo];
        if (d.partes[i].hueso || k.hueso === 'cara') continue;
        q = {}; for (r in d.partes[i]) q[r] = d.partes[i][r];
        q.hueso = 'cuerpo'; delete H['p' + i]; delete H['p' + i + 'b'];
        extra(H, 'p' + i, q, function () { return { x: 0, y: 0, w: m.w, h: m.h, k: 1 }; }, false);
        if (q.espejo) extra(H, 'p' + i + 'b', q, function () { return { x: 0, y: 0, w: m.w, h: m.h, k: 1 }; }, true);
      }
      q = d.cuerpo.objeto || {}; r = q.rasgo || 'pelota';
      t = PP.titeres.objeto({ pieza: pieza(r, q, m.w, m.h), cara: d.cara === false ? null : caraDe(d, 1), escala: o.escala, huesos: H });
    } else {
      sk = PP.esqueletos.persona(d.proporciones); m = sk.medidas; H = sk.huesos;
      var TAM = { cabeza: [m.hw, m.hh], torso: [m.tw, m.th], brazo: [m.aw, m.al], mano: [m.hr * 2, m.hr * 2], pierna: [m.lw, m.lp], pie: [m.fw, m.fh] };
      for (k in H) { r = k.replace(/Izq$|Der$/, ''); q = slot(r); H[k].pieza = pieza(q.id, q.c, TAM[r][0], TAM[r][1]); }
      var cabY = -(m.hh / 2 - 2);
      if (d.cuerpo.oreja !== null) {
        q = slot('oreja');
        H.orejaIzq = { padre: 'cabeza', x: -(m.hw / 2 + 9 * m.hk), y: cabY - 4, pieza: pieza(q.id, q.c, 40 * m.hk, 58 * m.hk), z: 9.8 };
        H.orejaDer = { padre: 'cabeza', x: m.hw / 2 + 9 * m.hk, y: cabY - 4, pieza: pieza(q.id, q.c, 40 * m.hk, 58 * m.hk), z: 9.9 };
      }
      if (d.cara !== false) {
        q = caraDe(d, m.hk);
        cara = PP.cara(q);
        H.cara = { padre: 'cabeza', x: q.x || 0, y: cabY - 8 * m.hk + (q.y || 0), dibuja: cara.dibujar, caja: cara.caja, z: 13, suelo: false };
      }
      function sitioPersona(h) {
        if (h === 'cabeza') return { x: 0, y: cabY, w: m.hw, h: m.hh, k: m.hk };
        if (h === 'cara') return d.cara === false ? null : { x: 0, y: 0, k: q0(d) * m.hk };
        if (h === 'torso') return { x: 0, y: m.torsoY - m.cinturaY, k: 1, w: m.tw, h: m.th, cuello: m.cuello };
        return tiene.call(H, h) ? { x: 0, y: 0, k: 1 } : null;
      }
      (d.peinado ? PP.rasgos.peinados[d.peinado] : []).forEach(function (id, n) { extra(H, 'pelo' + n, peloDe({ rasgo: id }), sitioPersona, false); });
      d.partes = d.partes.map(peloDe);
      extras(H, sitioPersona);
      t = PP.titere({ escala: o.escala, huesos: H, poses: sk.poses, ciclos: sk.ciclos });
      if (t && cara) cara.unir(t, 'cara');
    }
    if (t) t.datos = validar(json).datos;                /* los de entrada, sin los colores que se calcularon aquí */
    return t;
  };
  function q0(d) { return d.cara && esNum(d.cara.escala) ? d.cara.escala : 1; }
  PP.personaje.validar = validar;
  PP.personaje.VERSION = VERSION;
  PP.personaje.contraste = contraste;
  PP.personaje.rasgosDePiel = rasgosDePiel;
  PP.personaje.rangos = { proporciones: PROP, cara: CARA, ojo: OJO, ceja: CEJA, boca: BOCA, nariz: NARIZ, caracter: CARACTER };

  /* ---------- Los que el build incluye en la página ---------- */
  var guardados = Object.create(null);
  PP.personajes = {
    registrar: function (id, json) { guardados[id] = json; },
    lista: function () { return Object.keys(guardados); },
    datos: function (id) { return guardados[id] ? JSON.parse(JSON.stringify(guardados[id])) : null; },
    crear: function (id, o) { return guardados[id] ? PP.personaje(guardados[id], o) : null; }
  };
})();
