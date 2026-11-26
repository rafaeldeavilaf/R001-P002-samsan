// titulo: Test Bench
// usa: repaso
// usa: cascaron
/* ============================================================
   TEST BENCH — Science Year 2, Materials: characteristics and properties (boceto de papel)
   Ficha: docs/temas/science-y2-materials.md (seccion 3). Arte: C.material, C.habito (pelota), C.tuerca y C.moneda de la biblioteca de papel.
   Verbo: probar y clasificar. El objeto esta en el banco. El niño lo prueba con una herramienta (apretar, agua, luz o iman), mira que pasa
   y lo pone en la cesta de la propiedad. El resultado sale de una TABLA de propiedades (OBJETOS), no de una tarjeta con la respuesta.
   Ronda 1 «Squeeze it» (hard / soft). Ronda 2 «Float or sink?» (agua). Ronda 3 «Light and magnet» (see-through y magnetic, dos herramientas).
   Ronda 4 jefe «The right material»: tres trabajos; se elige el objeto que sirve (se puede probar con las cuatro herramientas).
   Sin derrota; voz solo en ingles y local. Las pistas y las propiedades son propias (regla 8).
   Exactitud: moneda y tuerca dependen del metal; la tuerca es de acero y la moneda no se prueba con el iman (ficha, seccion 4).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  var $ = P.$, esc = P.esc;
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Herramienta → las dos propiedades que distingue. */
  var HERR = {
    squeeze: { n: 'squeeze', par: ['hard', 'soft'], pista: 'Squeeze it!' },
    water:   { n: 'water',   par: ['float', 'sink'], pista: 'Put it in the water!' },
    light:   { n: 'light',   par: ['see-through', 'not see-through'], pista: 'Hold it up to the light!' },
    magnet:  { n: 'magnet',  par: ['magnetic', 'not magnetic'], pista: 'Try the magnet!' }
  };
  /* La tabla de propiedades: lo que pasa al probar cada objeto con cada herramienta (null = no se prueba así). */
  var OBJETOS = {
    block:  { n: 'block',  pieza: function () { return C.material({ valor: 'block' }); },  squeeze: 'hard', water: 'float', light: 'not see-through', magnet: 'not magnetic' },
    ball:   { n: 'ball',   pieza: function () { return C.habito({ valor: 'pelota' }); },   squeeze: 'soft', water: 'float', light: 'not see-through', magnet: 'not magnetic' },
    stone:  { n: 'stone',  pieza: function () { return C.material({ valor: 'stone' }); },  squeeze: 'hard', water: 'sink',  light: 'not see-through', magnet: 'not magnetic' },
    sponge: { n: 'sponge', pieza: function () { return C.material({ valor: 'sponge' }); }, squeeze: 'soft', water: 'float', light: 'not see-through', magnet: 'not magnetic' },
    scarf:  { n: 'scarf',  pieza: function () { return C.material({ valor: 'scarf' }); },  squeeze: 'soft', water: null,    light: 'not see-through', magnet: 'not magnetic' },
    coin:   { n: 'coin',   pieza: function () { return C.moneda({ valor: 100 }); },        squeeze: 'hard', water: 'sink',  light: 'not see-through', magnet: null },
    nut:    { n: 'nut',    pieza: function () { return C.tuerca({}); },                    squeeze: 'hard', water: 'sink',  light: 'not see-through', magnet: 'magnetic' },
    jar:    { n: 'jar',    pieza: function () { return C.material({ valor: 'jar' }); },    squeeze: 'hard', water: null,    light: 'see-through',     magnet: 'not magnetic' }
  };
  function resultado(o, t) {
    var v = OBJETOS[o][t], n = OBJETOS[o].n;
    if (t === 'squeeze') return 'The ' + n + ' is ' + v + '.';
    if (t === 'water') return 'The ' + n + ' ' + (v === 'float' ? 'floats.' : 'sinks.');
    if (t === 'light') return v === 'see-through' ? 'We can see through the ' + n + '.' : 'We cannot see through the ' + n + '.';
    return v === 'magnetic' ? 'The ' + n + ' sticks to the magnet.' : 'The ' + n + ' does not stick to the magnet.';
  }
  function pregunta(o, t) {
    var n = OBJETOS[o].n;
    return t === 'squeeze' ? 'Is the ' + n + ' hard or soft?' : t === 'water' ? 'Does the ' + n + ' float or sink?' : t === 'light' ? 'Can we see through the ' + n + '?' : 'Is the ' + n + ' magnetic?';
  }
  /* Un reto de probar y clasificar. */
  function probar(o, t, extra) {
    var it = { t: 'probar', objeto: o, herramienta: t, herramientas: [t === 'light' || t === 'magnet' ? 'light' : t].concat(t === 'light' || t === 'magnet' ? ['magnet'] : []),
      propiedad: OBJETOS[o][t], cestas: HERR[t].par, pregunta: pregunta(o, t),
      texto: HERR[t].pista, voz: pregunta(o, t) + ' ' + HERR[t].pista, bien: resultado(o, t) };
    for (var x in (extra || {})) it[x] = extra[x];
    return it;
  }
  /* Un trabajo (jefe): el objeto que sirve. */
  function trabajo(texto, t, prop, candidatos) {
    var ok = candidatos.filter(function (c) { return OBJETOS[c][t] === prop; });
    if (ok.length !== 1) throw new Error('El trabajo «' + texto + '» debe tener un solo objeto que sirva: ' + ok.join(','));
    return { t: 'trabajo', herramienta: t, herramientas: ['squeeze', 'water', 'light', 'magnet'], propiedad: prop, objeto: ok[0], candidatos: candidatos,
      texto: texto, voz: texto + ' Which one? Test them!', pregunta: 'Which one is right? Test them!', bien: 'The ' + ok[0] + ' is ' + prop + '. It is the right one!' };
  }

  var RONDAS = [
    { nombre: 'Squeeze it', texto: 'Squeeze the thing. Is it hard or soft?', items: [
      probar('block', 'squeeze', { medio: true }), probar('ball', 'squeeze'), probar('stone', 'squeeze'), probar('sponge', 'squeeze'),
      probar('scarf', 'squeeze'), probar('coin', 'squeeze'), probar('nut', 'squeeze'), probar('jar', 'squeeze')
    ] },
    { nombre: 'Float or sink?', texto: 'Put the thing in the water. Does it float or sink?', items: [
      probar('block', 'water'), probar('stone', 'water'), probar('ball', 'water'), probar('coin', 'water'),
      probar('sponge', 'water'), probar('nut', 'water'), probar('ball', 'water'), probar('stone', 'water')
    ] },
    { nombre: 'Light and magnet', texto: 'Pick a tool. Test the thing.', items: [
      probar('jar', 'light'), probar('nut', 'magnet'), probar('block', 'light'), probar('stone', 'magnet'),
      probar('scarf', 'light'), probar('jar', 'magnet'), probar('nut', 'light'), probar('block', 'magnet')
    ] },
    { nombre: 'The right material', texto: 'Find the right thing for each job. Test them!', items: [
      trabajo('I need a window. I want to see through it.', 'light', 'see-through', ['block', 'jar', 'scarf']),
      trabajo('I need a raft for the river. It must float.', 'water', 'float', ['stone', 'block', 'nut']),
      trabajo('I need a pillow. It must be soft.', 'squeeze', 'soft', ['stone', 'coin', 'scarf'])
    ] }
  ];
  /* Las herramientas visibles: ronda 1 solo apretar, ronda 2 solo agua, ronda 3 luz e iman, ronda 4 las cuatro. */
  RONDAS[0].items.forEach(function (it) { it.herramientas = ['squeeze']; });
  RONDAS[1].items.forEach(function (it) { it.herramientas = ['water']; });
  RONDAS[2].items.forEach(function (it) { it.herramientas = ['light', 'magnet']; });
  window.SAMSAN_BANCO = { rondas: RONDAS, objetos: Object.keys(OBJETOS).reduce(function (o, k) { var r = {}; ['squeeze', 'water', 'light', 'magnet'].forEach(function (t) { r[t] = OBJETOS[k][t]; }); o[k] = r; return o; }, {}), herramientas: HERR };

  var css = document.createElement('style');
  css.textContent = [
    '.tb-escena{display:flex;flex-direction:column;align-items:center;width:100%}',
    '.tb-escena .rp-caja{order:-1;align-self:stretch;margin:0 0 6px;min-height:76px;box-sizing:border-box}',
    '.tb-escena .rp-caja[hidden]{display:block;visibility:hidden}',
    '.tb-banco{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}',
    '.tb-fila{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;width:100%}',
    '.tb-herr,.tb-cesta,.tb-trabajo{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:96px;min-height:80px;padding:6px 10px;border:1px solid rgba(110,80,40,.3);border-radius:8px;background:#FFFDF6;color:#1E1426;font:inherit;font-weight:900;cursor:pointer;touch-action:manipulation;box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22)}',
    '.tb-herr{background:#E3F1F6}.tb-cesta{background:#FFF3DA}',
    '.tb-herr small,.tb-cesta small{font-size:1rem;font-weight:900;pointer-events:none}',
    '.tb-ico{position:relative;display:block;width:60px;height:40px;pointer-events:none}',
    '.tb-meta:hover,.tb-meta.is-sobre{outline:3px dashed rgba(30,20,38,.5);outline-offset:-3px}',
    '.tb-meta.is-brilla{animation:tb-pulso .9s ease-in-out infinite;outline:4px solid #F2B53A;outline-offset:-2px}',
    '.tb-meta.is-no{animation:tb-no .35s ease-in-out;background:#F6D9D2}',
    '.tb-meta.is-bien{background:#E4F4DA;outline:3px solid rgba(60,160,60,.7);outline-offset:-2px}',
    '.tb-meta:focus-visible,.tb-obj:focus-visible{outline:4px solid #2F9BB8;outline-offset:3px}',
    '.tb-mesa{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;min-height:128px;padding:8px 6px;border-top:6px solid #8A6A1E;border-radius:4px}',
    '.tb-objetos{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}',
    '.tb-obj{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:92px;min-height:84px;padding:4px 8px;border:1px solid rgba(110,80,40,.3);border-radius:8px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:grab;touch-action:none;user-select:none;box-shadow:0 1px 1px rgba(42,30,20,.5),0 5px 9px rgba(42,30,20,.26);transition:transform .35s ease,opacity .35s ease}',
    '.tb-obj small{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.tb-obj .tb-ico{width:64px;height:46px}',
    '.tb-obj.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 1px 1px rgba(42,30,20,.5),0 11px 14px rgba(42,30,20,.28),0 0 0 4px #F2B53A}',
    '.tb-obj.is-arrastra{opacity:.35}',
    '.tb-obj.is-brilla{animation:tb-pulso .9s ease-in-out infinite}',
    '.tb-obj.r-soft{transform:scale(1.12,.6)}.tb-obj.r-hard{animation:tb-no .35s ease-in-out}',
    '.tb-obj.r-float{transform:translateY(-8px)}.tb-obj.r-sink{transform:translateY(12px);opacity:.7}',
    '.tb-obj.r-through{opacity:.45}.tb-obj.r-solid{animation:tb-no .35s ease-in-out}',
    '.tb-obj.r-stick{transform:translateX(10px)}.tb-obj.r-nostick{animation:tb-no .35s ease-in-out}',
    '.tb-res{min-height:1.5em;margin:2px 0 0;text-align:center;font-weight:900;font-size:1.1rem;color:#1E1426}',
    '.tb-fantasma{position:fixed;z-index:60;transform:translate(-50%,-50%);width:84px;height:64px;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))}',
    '@keyframes tb-pulso{0%,100%{box-shadow:0 0 0 0 rgba(242,181,58,.9)}50%{box-shadow:0 0 0 9px rgba(242,181,58,0)}}',
    '@keyframes tb-no{0%,100%{translate:0}25%{translate:-4px}75%{translate:4px}}',
    '@media (max-width:480px){.tb-herr,.tb-cesta,.tb-trabajo{min-width:0;flex:1 1 0;min-height:76px;padding:4px}.tb-herr small,.tb-cesta small{font-size:.85rem}.tb-fila{gap:6px}.tb-obj{min-width:0;flex:1 1 0}.tb-mesa{min-height:116px}}',
    '@media (prefers-reduced-motion:reduce){.tb-meta.is-no,.tb-meta.is-brilla,.tb-obj.is-brilla{animation:none}.tb-obj{transition:none}}'
  ].join('');
  document.head.appendChild(css);

  var memo = {};
  function pieza(k) { if (memo[k] === undefined) memo[k] = OBJETOS[k].pieza(); return memo[k]; }
  function arte(host, k, w, h) { var pz = pieza(k); if (pz && C) host.appendChild(P.pintarPieza(pz, w, h)); }
  function montar(item, ctx) {
    var host = ctx.host, probado = false, elegido = null, hecho = false, suprimir = false, brillos = [];
    var esJob = item.t === 'trabajo';
    var objetos = esJob ? item.candidatos : [item.objeto];
    var herrHTML = item.herramientas.map(function (t) {
      return '<button type="button" class="tb-herr tb-meta" data-meta="herr" data-herr="' + t + '" aria-label="' + HERR[t].n + '"><span class="tb-ico" data-tool="' + t + '"></span><small>' + HERR[t].n + '</small></button>';
    }).join('');
    var objHTML = objetos.map(function (o) {
      return '<button type="button" class="tb-obj" data-obj="' + o + '" aria-label="' + OBJETOS[o].n + '"><span class="tb-ico" data-arte="' + o + '"></span><small>' + OBJETOS[o].n + '</small></button>';
    }).join('');
    var metaHTML = esJob
      ? '<button type="button" class="tb-trabajo tb-meta" data-meta="job" aria-label="the job"><small>The job</small></button>'
      : item.cestas.map(function (c) { return '<button type="button" class="tb-cesta tb-meta" data-meta="cesta" data-cesta="' + esc(c) + '" aria-label="' + esc(c) + '"><small>' + esc(c) + '</small></button>'; }).join('');
    host.innerHTML =
      '<div class="tb-escena" id="tb-escena">' +
        '<p class="rp-consigna" id="tb-consigna">' + esc(item.texto) + '</p>' +
        '<p class="pp-pregunta" id="tb-pregunta">' + esc(item.pregunta) + '</p>' +
        '<div class="tb-banco">' +
          '<div class="tb-fila" id="tb-herr">' + herrHTML + '</div>' +
          '<div class="tb-mesa"><div class="tb-objetos" id="tb-objetos">' + objHTML + '</div><p class="tb-res" id="tb-res" aria-live="polite">&nbsp;</p></div>' +
          '<div class="tb-fila" id="tb-metas">' + metaHTML + '</div>' +
        '</div>' +
      '</div>';
    var caja = document.querySelector('#rp-caja'), e0 = host.querySelector('.tb-escena');
    if (caja && e0) e0.appendChild(caja);
    Array.prototype.forEach.call(host.querySelectorAll('[data-arte]'), function (e) { arte(e, e.getAttribute('data-arte'), 64, 46); });
    /* Iconos de las herramientas: dibujados por codigo, sin emoji. */
    Array.prototype.forEach.call(host.querySelectorAll('[data-tool]'), function (e) { e.appendChild(P.lienzo(60, 40, dibujarHerr(e.getAttribute('data-tool')))); });

    function dibujarHerr(t) {
      return function (g) {
        g.save(); g.translate(30, 20);
        if (t === 'squeeze') {   /* una mano que aprieta: dos palmas redondas y un resorte */
          PP.dibujar(g, PP.pieza({ forma: PP.formas.circulo(12), color: '#E8CFA6', altura: 2, grosor: 2, semilla: 91, clave: 'tb-mano1' }), -14, 0);
          PP.dibujar(g, PP.pieza({ forma: PP.formas.circulo(12), color: '#E8CFA6', altura: 2, grosor: 2, semilla: 92, clave: 'tb-mano2' }), 14, 0);
          g.strokeStyle = '#1E1426'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4, -6); g.lineTo(-1, -1); g.lineTo(-4, 4); g.moveTo(4, -6); g.lineTo(1, -1); g.lineTo(4, 4); g.stroke();
        } else if (t === 'water') {
          var vaso = C.vasoAgua({}); g.scale(0.55, 0.55); vaso.dibujar(g, 0, 0);
        } else if (t === 'light') {   /* un rayo de luz que pasa por una ventana */
          PP.dibujar(g, PP.pieza({ forma: PP.formas.rect(26, 30), color: '#BFE4F2', altura: 2, grosor: 2, semilla: 93, clave: 'tb-vent', encima: function (h) { h.fillStyle = 'rgba(255,255,255,.7)'; h.fillRect(-10, -12, 5, 24); h.fillStyle = '#7A5A32'; h.fillRect(-1, -15, 2.4, 30); h.fillRect(-13, -1, 26, 2.4); } }), -8, 0);
          g.strokeStyle = '#F2B53A'; g.lineWidth = 3; g.lineCap = 'round'; [[-26, -8, -20, -4], [-26, 0, -19, 2], [-26, 8, -20, 8]].forEach(function (q) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); });
        } else {
          var im = C.iman({}); g.scale(0.7, 0.7); im.dibujar(g, 0, 4);
        }
        g.restore();
      };
    }

    function metaEl(sel) { return host.querySelector(sel); }
    function limpiarBrillos() { brillos.forEach(function (e) { e.classList.remove('is-brilla'); }); brillos = []; }
    function brillar(el) { if (el) { el.classList.add('is-brilla'); brillos.push(el); } }
    function marcar(clase, el, ms) { if (!el) return; el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); setTimeout(function () { el.classList.remove(clase); }, ms || 450); }
    function objEl(o) { return host.querySelector('.tb-obj[data-obj="' + o + '"]'); }
    function herrEl(t) { return host.querySelector('.tb-herr[data-herr="' + t + '"]'); }
    function terminar(texto) {
      hecho = true;
      if (caja) caja.hidden = true;
      var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
      Array.prototype.forEach.call(host.querySelectorAll('.tb-obj'), function (x) { x.disabled = true; });
      ctx.listo(texto);
    }

    /* ----- pistas en tres peldaños ----- */
    ctx.peldanos(esJob ? [
      { texto: 'Which one can we ' + (item.herramienta === 'light' ? 'see through' : item.herramienta === 'water' ? 'float' : 'squeeze') + '? Test them.', visual: function () { brillar(herrEl(item.herramienta)); } },
      { texto: 'Use the ' + HERR[item.herramienta].n + '.', visual: function () { limpiarBrillos(); brillar(herrEl(item.herramienta)); } },
      { texto: 'The ' + item.objeto + ' is the right one.', visual: function () { limpiarBrillos(); var e = objEl(item.objeto); if (e) e.classList.add('is-brilla'); brillar(metaEl('.tb-trabajo')); } }
    ] : [
      { texto: 'First, test it. ' + HERR[item.herramienta].pista, visual: function () { brillar(herrEl(item.herramienta)); } },
      { texto: 'Use the ' + HERR[item.herramienta].n + '.', visual: function () { limpiarBrillos(); brillar(herrEl(item.herramienta)); var e = objEl(item.objeto); if (e) e.classList.add('is-elegido'); } },
      { texto: probado ? 'Put it in the "' + item.propiedad + '" basket.' : 'Drag the ' + item.objeto + ' to the ' + HERR[item.herramienta].n + '.', visual: function () {
        limpiarBrillos(); var e = objEl(item.objeto); if (e) e.classList.add('is-elegido');
        brillar(probado ? metaEl('.tb-cesta[data-cesta="' + item.propiedad + '"]') : herrEl(item.herramienta)); } }
    ]);
    if (item.medio) brillar(herrEl(item.herramienta));

    /* ----- probar y soltar ----- */
    function animar(o, t) {
      var e = objEl(o), v = OBJETOS[o][t]; if (!e) return;
      ['r-soft', 'r-hard', 'r-float', 'r-sink', 'r-through', 'r-solid', 'r-stick', 'r-nostick'].forEach(function (c) { e.classList.remove(c); });
      var c = v === 'soft' ? 'r-soft' : v === 'hard' ? 'r-hard' : v === 'float' ? 'r-float' : v === 'sink' ? 'r-sink' : v === 'see-through' ? 'r-through' : v === 'not see-through' ? 'r-solid' : v === 'magnetic' ? 'r-stick' : 'r-nostick';
      void e.offsetWidth; e.classList.add(c);
      setTimeout(function () { e.classList.remove(c); }, 1400);
    }
    function soltar(o, meta) {
      if (hecho) return;
      ctx.accion(); limpiarBrillos();
      var tipo = meta.getAttribute('data-meta');
      if (tipo === 'herr') {
        var t = meta.getAttribute('data-herr');
        if (OBJETOS[o][t] === null) { marcar('is-no', meta, 400); P.sonido('mal'); ctx.mensaje('That tool does not work for this thing.', 'mal'); return; }
        if (!esJob && t !== item.herramienta) { marcar('is-no', meta, 400); P.sonido('mal'); ctx.mensaje('Not that tool. ' + HERR[item.herramienta].pista, 'mal'); brillar(herrEl(item.herramienta)); P.vozEn(item.voz); return; }
        probado = true; P.sonido('paso');
        $('#tb-res').textContent = resultado(o, t); animar(o, t); P.vozEn(resultado(o, t));
        marcar('is-bien', meta, 900);
        if (!esJob) { ctx.mensaje('Now put it in its basket.', 'bien'); brillar(metaEl('.tb-cesta[data-cesta="' + item.propiedad + '"]')); }
        return;
      }
      if (tipo === 'cesta') {
        var c = meta.getAttribute('data-cesta');
        if (!probado) { marcar('is-no', meta, 400); P.sonido('mal'); ctx.mensaje('Test it first. ' + HERR[item.herramienta].pista, 'mal'); brillar(herrEl(item.herramienta)); P.vozEn(HERR[item.herramienta].pista); return; }
        if (c === item.propiedad) { marcar('is-bien', meta, 1200); P.sonido('paso'); terminar(item.bien); return; }
        marcar('is-no', meta, 400); P.sonido('mal'); ctx.fallo('Oops! It is not ' + c + '. Try again.'); P.vozEn(resultado(o, item.herramienta));
        return;
      }
      /* job */
      if (o === item.objeto) { marcar('is-bien', meta, 1200); P.sonido('paso'); terminar(item.bien); return; }
      marcar('is-no', meta, 400); P.sonido('mal'); ctx.fallo('Oops! The ' + o + ' is not right. Test it and try again.'); P.vozEn(item.voz);
    }

    /* ----- elegir, arrastrar, tocar ----- */
    function deseleccionar() { elegido = null; Array.prototype.forEach.call(host.querySelectorAll('.tb-obj'), function (x) { x.classList.remove('is-elegido'); }); }
    function elegir(o) {
      if (hecho) return;
      if (elegido === o) return;   /* ya elegido (por ejemplo tras un error): tocarlo otra vez no lo suelta */
      deseleccionar();
      elegido = o; var b = objEl(o); if (b) b.classList.add('is-elegido'); P.sonido('paso'); ctx.accion();
      ctx.mensaje('Now tap a tool.', '');
    }
    function metaEn(x, y) {
      var el = document.elementFromPoint(x, y);
      while (el && el !== host) { if (el.classList && el.classList.contains('tb-meta')) return el; el = el.parentNode; }
      return null;
    }
    function limpiarSobre() { Array.prototype.forEach.call(host.querySelectorAll('.tb-meta.is-sobre'), function (z) { z.classList.remove('is-sobre'); }); }
    Array.prototype.forEach.call(host.querySelectorAll('.tb-obj'), function (btn) {
      var id = btn.getAttribute('data-obj');
      btn.addEventListener('pointerdown', function (ev) {
        if (hecho || (ev.button !== undefined && ev.button > 0)) return;
        var x0 = ev.clientX, y0 = ev.clientY, arrastra = false, fan = null;
        function mover(e) {
          if (!arrastra && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
            arrastra = true; deseleccionar(); btn.classList.add('is-arrastra');
            fan = document.createElement('div'); fan.className = 'tb-fantasma'; fan.appendChild(P.pintarPieza(pieza(id), 72, 52)); document.body.appendChild(fan);
          }
          if (arrastra) { fan.style.left = e.clientX + 'px'; fan.style.top = e.clientY + 'px'; limpiarSobre(); var z = metaEn(e.clientX, e.clientY); if (z) z.classList.add('is-sobre'); }
        }
        function fin(e) {
          document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', fin); document.removeEventListener('pointercancel', fin);
          if (!arrastra) return;
          if (fan && fan.parentNode) fan.parentNode.removeChild(fan);
          btn.classList.remove('is-arrastra'); limpiarSobre();
          suprimir = true; setTimeout(function () { suprimir = false; }, 0);
          var z = e.type === 'pointerup' ? metaEn(e.clientX, e.clientY) : null;
          if (z) soltar(id, z); else ctx.mensaje('Drop it on a tool or a basket.', '');
        }
        document.addEventListener('pointermove', mover); document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
      });
      btn.addEventListener('click', function () { if (suprimir) return; elegir(id); });
    });
    Array.prototype.forEach.call(host.querySelectorAll('.tb-meta'), function (z) {
      z.addEventListener('click', function () {
        if (elegido) soltar(elegido, z);
        else if (!esJob && objetos.length === 1) { elegido = objetos[0]; soltar(elegido, z); }   /* un solo objeto: tocar la herramienta o la cesta basta */
        else ctx.mensaje('Pick a thing first.', '');
      });
    });
    return { destruir: function () { limpiarSobre(); host.innerHTML = ''; } };
  }

  P.inicioArte = function (host) {
    host.style.cssText += ';width:200px;height:130px';
    [['block', 0, 10, 70], ['ball', 100, 0, 60], ['jar', 110, 66, 60], ['stone', 10, 74, 60]].forEach(function (a) {
      var pz = OBJETOS[a[0]].pieza(), s = document.createElement('span');
      s.style.cssText = 'position:absolute;left:' + a[1] + 'px;top:' + a[2] + 'px;width:' + a[3] + 'px;height:' + a[3] * 0.75 + 'px';
      s.appendChild(P.pintarPieza(pz, a[3], a[3] * 0.75)); host.appendChild(s);
    });
  };

  P.repaso({
    id: 'science-y2-materials', rotulo: 'Science · Year 2', titulo: 'Test Bench', texto: 'Test things in the lab. Is it hard or soft? Does it float?',
    finTitulo: 'The lab is done!', finTexto: 'You know how to test materials.',
    rondas: RONDAS, montar: montar
  });
})();
