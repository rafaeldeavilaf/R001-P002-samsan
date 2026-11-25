// titulo: Paper Pal
// usa: repaso
// usa: papel
/* ============================================================
   PAPER PAL — Science Year 2, Body parts (boceto con arte de papel)
   Ficha: docs/temas/science-y2-body-parts.md (secciones 3 y 4).
   Verbo: dar y usar (place, modo destinos). Un niño de cartón (piezas de la biblioteca
   de papel: C.parteCuerpo y C.objetoCuerpo, dibujadas por codigo) con la cara en piezas sueltas.
   Todo el juego va en papel: el marco, la gema y la estrella tambien (ver «Cascaron de papel»); nada de pixel art.
   Cada parte del cuerpo es una caja de toque de 44 px o mas (se mide en tools/verify_science_y2_body_parts.py).
   Nueve partes: head, eyes, ears, mouth, nose, arm, hand, leg, feet.
   Ronda 1 «Give it to Paper Pal»: la voz dice el objeto y la parte («Hat. Head.») y el
   niño lleva el objeto de un tendedero a esa parte. Arrastrar (raton o dedo) o tocar el
   objeto y luego la parte. El primer reto es medio resuelto: un solo objeto y la parte brilla.
   Ronda 2 «What do I use?»: la voz dice una funcion («See!») y el niño toca la parte que
   la hace; la parte se ilumina, el muñeco brinca y sale una estrella.
   Ronda 3 «Label it»: una parte brilla y hay tres tarjetas con palabras; se lleva la tarjeta
   que dice el nombre de esa parte (formato de rotular del cuaderno). Tocar una tarjeta la lee en voz alta.
   Ronda 4 «Get ready!» (jefe): la voz dice tres funciones seguidas («See! Hear! Smell!») y el niño
   le da a Paper Pal, en orden, el objeto de cada una en su parte. Sin nombrar el objeto ni la parte.
   Sin derrota: un objeto o una tarjeta equivocados vuelven al tendedero y el muñeco se tambalea.
   Pistas en tres peldaños (repaso.js). Gema por ronda terminada.
   Voz solo en ingles y solo con voces locales (P.vozEn). Niveles escritos a mano.
   Los objetos y las frases son propios: el material del colegio es temario (regla 8).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN;
  var $ = P.$, esc = P.esc;
  var PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  var DPR = PP ? PP.dpr() : 1;

  /* ====================== DATOS (a mano) ====================== */
  /* Cada objeto: su nombre, la parte donde va, el valor de la biblioteca de papel (C.objetoCuerpo) y donde se posa
     en el muñeco (cajas de 260 × 420). */
  var OBJ = {
    hat:        { n: 'hat',        parte: 'head',  valor: 'gorra',     puestos: [{ x: 72, y: -22, w: 120, h: 72 }] },
    glasses:    { n: 'glasses',    parte: 'eyes',  valor: 'lentes',    puestos: [{ x: 80, y: 30, w: 100, h: 44 }] },
    headphones: { n: 'headphones', parte: 'ears',  valor: 'audifonos', puestos: [{ x: 0, y: -18, w: 260, h: 152 }] },
    apple:      { n: 'apple',      parte: 'mouth', valor: 'manzana',   puestos: [{ x: 108, y: 156, w: 44, h: 48 }] },
    flower:     { n: 'flower',     parte: 'nose',  valor: 'flor',      puestos: [{ x: 106, y: 92, w: 48, h: 48 }] },
    pencil:     { n: 'pencil',     parte: 'hand',  valor: 'lapiz',     puestos: [{ x: 24, y: 288, w: 56, h: 64 }] },
    trousers:   { n: 'trousers',   parte: 'leg',   valor: 'pantalon',  puestos: [{ x: 80, y: 284, w: 100, h: 88 }] },
    shoes:      { n: 'shoes',      parte: 'feet',  valor: 'zapatos',   puestos: [{ x: 66, y: 374, w: 64, h: 44 }, { x: 130, y: 374, w: 64, h: 44 }] }
  };
  var PARTES = ['head', 'eyes', 'ears', 'mouth', 'nose', 'arm', 'hand', 'leg', 'feet'];
  var PLURAL = { eyes: 1, ears: 1, feet: 1 };

  /* Zonas del muñeco: caja de 260 × 420 px. Todas miden 44 px o mas por lado (toque de un niño de 6 a 7 años).
     Una parte puede tener dos cajas (ears, arm, hand, leg, feet). */
  var ZONAS = [
    { p: 'head',  x: 48,  y: 0,   w: 168, h: 208, r: '50%' },
    { p: 'ears',  x: 4,   y: 70,  w: 44,  h: 60,  r: '50%' }, { p: 'ears', x: 212, y: 70, w: 44, h: 60, r: '50%' },
    { p: 'eyes',  x: 80,  y: 30,  w: 100, h: 44,  r: '999px' },
    { p: 'nose',  x: 108, y: 94,  w: 44,  h: 44,  r: '40%' },
    { p: 'mouth', x: 88,  y: 158, w: 84,  h: 44,  r: '999px' },
    { p: 'arm',   x: 36,  y: 214, w: 44,  h: 80,  r: '16px' }, { p: 'arm', x: 180, y: 214, w: 44, h: 80, r: '16px' },
    { p: 'hand',  x: 30,  y: 298, w: 48,  h: 48,  r: '50%' },  { p: 'hand', x: 182, y: 298, w: 48, h: 48, r: '50%' },
    { p: 'leg',   x: 84,  y: 300, w: 44,  h: 72,  r: '14px' }, { p: 'leg', x: 132, y: 300, w: 44, h: 72, r: '14px' },
    { p: 'feet',  x: 66,  y: 374, w: 64,  h: 44,  r: '50%' },  { p: 'feet', x: 130, y: 374, w: 64, h: 44, r: '50%' }
  ];
  var MUN = { w: 260, h: 420 };
  /* Centros de las piezas de papel del muñeco, en la caja de 260 × 420 (los de las zonas, mas el torso, que no es zona). */
  /* Ojos, nariz y boca van a 64 px uno de otro: a la escala minima (0,72) quedan a 46 px y las cajas de 44 px caben sin pisarse
     ni correrse del dibujo (con 48 px de separacion, a escala chica las cajas bajaban 12 a 23 px y el aro de la boca caia en la barbilla). */
  var CEN = { cabeza: [132, 104], torso: [130, 254], ojos: [130, 52], nariz: [130, 116], boca: [130, 180], orejaI: [26, 100], orejaD: [234, 100],
    brazoI: [58, 254], brazoD: [202, 254], manoI: [54, 322], manoD: [206, 322], piernaI: [106, 336], piernaD: [154, 336], pieI: [98, 396], pieD: [162, 396] };
  /* La cabeza contiene la cara: un sombrero soltado sobre los ojos, la nariz o la boca esta sobre la cabeza.
     (El centro de la cabeza esta tapado por las cajas de la cara; sin esto, un niño que acierta recibia un error.) */
  var DENTRO = { head: ['eyes', 'nose', 'mouth'] };
  function vale(soltada, pedida) { return soltada === pedida || (DENTRO[pedida] || []).indexOf(soltada) >= 0; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Una pregunta en ingles por objeto, para que el niño piense en la funcion y no solo oiga dos palabras sueltas
     («Flower. Nose.» no dice nada a un niño de 6 años; «What do we smell a flower with?» si). Rafael lo pidio al jugar. */
  var PREGUNTA = {
    hat: 'What do we wear a hat on?', glasses: 'What do we see with?', headphones: 'What do we hear with?',
    apple: 'What do we eat an apple with?', flower: 'What do we smell a flower with?', pencil: 'What do we hold a pencil with?',
    trousers: 'What do we wear trousers on?', shoes: 'What do we wear shoes on?'
  };

  /* Ronda 1: el objeto y la parte. «linea» es lo que cuelga del tendedero. */
  function dar(obj, linea, extra) {
    var o = OBJ[obj], it = { t: 'dar', objeto: obj, parte: o.parte, linea: linea, pregunta: PREGUNTA[obj],
      texto: cap(o.n) + '. ' + cap(o.parte) + '.', voz: PREGUNTA[obj] + ' ' + cap(o.n) + '. ' + cap(o.parte) + '.',
      bien: 'The ' + o.n + (o.n.slice(-1) === 's' ? ' go' : ' goes') + ' on the ' + o.parte + '.' };
    for (var k in (extra || {})) it[k] = extra[k];
    return it;
  }
  /* Ronda 2: la funcion y la parte (o partes) que la hacen. */
  function usar(voz, ok, donde, bien) {
    return { t: 'usar', texto: voz, voz: voz, ok: ok, parte: ok[0], donde: donde, bien: bien };
  }
  /* Ronda 3: una parte brilla; hay que llevarle la tarjeta con su nombre. */
  function rotular(parte, cartas, donde) {
    return { t: 'rotular', parte: parte, palabra: parte, cartas: cartas, donde: donde, texto: 'Label the glowing part.',
      voz: 'Which word is it? Tap a word to hear it.', bien: (PLURAL[parte] ? 'These are the ' : 'This is the ') + parte + '.' };
  }
  /* Ronda 4 (jefe): tres funciones seguidas; cada una pide un objeto en su parte. pasos: [[voz, objeto]], linea: lo que cuelga. */
  function jefe(pasos, linea) {
    var ps = pasos.map(function (p) { return { voz: p[0], objeto: p[1], parte: OBJ[p[1]].parte }; });
    return { t: 'jefe', pasos: ps, linea: linea, texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: 'Paper Pal is ready!' };
  }

  var RONDAS = [
    { nombre: 'Give it to Paper Pal', texto: 'Put each thing on the right part of Paper Pal.', items: [
      dar('hat', ['hat'], { medio: true }),
      dar('glasses', ['glasses', 'hat']),
      dar('headphones', ['hat', 'headphones', 'glasses']),
      dar('apple', ['shoes', 'apple', 'headphones']),
      dar('flower', ['glasses', 'flower', 'apple']),
      dar('pencil', ['hat', 'pencil', 'flower']),
      dar('trousers', ['shoes', 'trousers', 'pencil']),
      dar('shoes', ['trousers', 'shoes', 'glasses'])
    ] },
    { nombre: 'What do I use?', texto: 'Listen. Tap the part of Paper Pal that does it.', items: [
      usar('See!',  ['eyes'],  'the face', 'We see with our eyes.'),
      usar('Hear!', ['ears'],  'the face', 'We hear with our ears.'),
      usar('Smell!', ['nose'], 'the face', 'We smell with our nose.'),
      usar('Eat!',  ['mouth'], 'the face', 'We eat with our mouth.'),
      usar('Hold!', ['hand'],  'the end of the arm',  'We hold with our hand.'),
      usar('Reach up!', ['arm', 'hand'], 'the arm', 'We reach up with our arm and hand.'),
      usar('Kick!', ['leg', 'feet'], 'the legs', 'We kick with our leg and foot.'),
      usar('Step in the puddle!', ['feet', 'leg'], 'the end of the legs', 'We step with our feet and legs.')
    ] },
    { nombre: 'Label it', texto: 'One part is glowing. Find its word.', items: [
      rotular('ears', ['eyes', 'ears', 'mouth'], 'the face'),
      rotular('nose', ['mouth', 'nose', 'eyes'], 'the face'),
      rotular('eyes', ['ears', 'nose', 'eyes'], 'the face'),
      rotular('mouth', ['nose', 'head', 'mouth'], 'the face'),
      rotular('hand', ['arm', 'hand', 'leg'], 'the end of the arm'),
      rotular('arm', ['hand', 'leg', 'arm'], 'the arm'),
      rotular('feet', ['leg', 'hand', 'feet'], 'the end of the legs'),
      rotular('leg', ['feet', 'leg', 'arm'], 'the legs')
    ] },
    { nombre: 'Get ready!', texto: 'Listen to three things. Give Paper Pal what it needs, in order.', items: [
      jefe([['See!', 'glasses'], ['Hear!', 'headphones'], ['Smell!', 'flower']], ['flower', 'glasses', 'apple', 'headphones']),
      jefe([['Eat!', 'apple'], ['Hold!', 'pencil'], ['Walk!', 'shoes']], ['shoes', 'hat', 'apple', 'pencil']),
      jefe([['Smell!', 'flower'], ['Walk!', 'shoes'], ['See!', 'glasses']], ['glasses', 'trousers', 'flower', 'shoes'])
    ] }
  ];
  /* Para las pruebas: la solucion declarada de cada reto. */
  window.SAMSAN_PAPERPAL = { rondas: RONDAS, objetos: OBJ, partes: PARTES, zonas: ZONAS, muneco: MUN, centros: CEN };

  /* ====================== ARTE DE PAPEL ====================== */
  /* Un lienzo de w × h px, con un margen (pad) para las sombras del papel, donde dibujar(g) pinta algo.
     Va absoluto dentro de un contenedor con position:relative; no recibe toques. */
  function lienzo(w, h, pad, dibujar) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil((w + 2 * pad) * DPR)); c.height = Math.max(1, Math.ceil((h + 2 * pad) * DPR));
    c.style.cssText = 'position:absolute;left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + (w + 2 * pad) + 'px;height:' + (h + 2 * pad) + 'px;pointer-events:none';
    var g = c.getContext && c.getContext('2d');
    if (g) { g.setTransform(DPR, 0, 0, DPR, pad * DPR, pad * DPR); dibujar(g); }
    return c;
  }
  /* Un objeto de la biblioteca ajustado a una caja de w × h. */
  function pintarObjeto(id, w, h) {
    var pz = C && C.objetoCuerpo({ valor: OBJ[id].valor }), t = (pz && pz.tam) || { w: w, h: h };
    return lienzo(w, h, 44, function (g) {   /* 44 px de margen: las sombras del papel llegan lejos y con menos se cortaban en seco (un recuadro visible) */
      var sc = Math.min(w / t.w, h / t.h);
      g.translate(w / 2, h / 2); g.scale(sc, sc); pz.dibujar(g, 0, 0);
    });
  }
  /* El muñeco entero, a escala k, con las piezas de C.parteCuerpo en los centros de las zonas. */
  function pintarMuneco(k) {
    return lienzo(MUN.w * k, MUN.h * k, 16, function (g) {
      g.scale(k, k);
      function en(valor, lado, c) {
        var q = C.parteCuerpo({ valor: valor, lado: lado });
        if (q.partes) q.partes.forEach(function (r) { PP.dibujar(g, r[0], c[0] + r[1], c[1] + r[2]); });
        else PP.dibujar(g, q, c[0], c[1]);
      }
      en('pierna', 'izq', CEN.piernaI); en('pierna', 'der', CEN.piernaD); en('pie', 'izq', CEN.pieI); en('pie', 'der', CEN.pieD);
      en('torso', 'izq', CEN.torso); en('brazo', 'izq', CEN.brazoI); en('brazo', 'der', CEN.brazoD); en('mano', 'izq', CEN.manoI); en('mano', 'der', CEN.manoD);
      en('cabeza', 'izq', CEN.cabeza); en('oreja', 'izq', CEN.orejaI); en('oreja', 'der', CEN.orejaD);
      en('ojos', 'izq', CEN.ojos); en('nariz', 'izq', CEN.nariz); en('boca', 'izq', CEN.boca);
    });
  }

  /* ====================== CASCARON DE PAPEL ======================
     La plantilla comun de repaso (repaso.js) viene vestida con el mundo de pixel art de la Caverna: marco de roca con antorchas,
     gema y estrella de pixeles, pantalla inicial con el explorador. Aqui todo eso se cambia por papel y carton, para que el
     juego entero se vea del mismo material que el muñeco (Rafael lo pidio al jugarlo: «el fondo es pixel art y lo demas tiene
     arte de pc»). La plantilla llama a P.texturaRoca, P.gemaSVG, P.estrellaSVG, P.inicio y P.final en cada pantalla, asi que
     basta con reemplazarlas aqui, antes de P.repaso. El CSS de las pantallas va al final de los estilos. */
  var ICONOS = {};
  /* Un icono de papel de px de ancho (la forma son puntos centrados en 0,0); se dibuja al doble y se reduce, para que el bisel no pese. */
  function iconoPapel(id, forma, color, px, encima) {
    if (!PP) return '';
    var xs = forma.map(function (q) { return q[0]; }), ys = forma.map(function (q) { return q[1]; });
    var ancho = Math.max.apply(null, xs) - Math.min.apply(null, xs), alto = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var k2 = px < 60 ? 2 : 1, s = px * k2 / ancho, f = 1 / k2, clave = id + px, c = ICONOS[clave];
    if (!c) {
      var p = PP.pieza({ forma: forma.map(function (q) { return [q[0] * s, q[1] * s]; }), recto: true, color: color, altura: 1, grosor: 2, semilla: 77, clave: 'pp-ico-' + clave,
        encima: function (g) { g.save(); g.scale(s, s); encima(g); g.restore(); } });
      if (!p) return '';
      c = ICONOS[clave] = { p: p, url: p.lienzo.toDataURL() };
    }
    var h = alto * px / ancho, q = c.p;
    return '<span class="pp-icono" aria-hidden="true" style="width:' + px + 'px;height:' + Math.round(h) + 'px"><img alt="" src="' + c.url + '" style="left:' +
      (px / 2 - q.ox * f).toFixed(1) + 'px;top:' + (h / 2 - q.oy * f).toFixed(1) + 'px;width:' + (q.ancho * f).toFixed(1) + 'px;height:' + (q.alto * f).toFixed(1) + 'px"></span>';
  }
  var gemaVieja = P.gemaSVG, estrellaVieja = P.estrellaSVG;
  P.gemaSVG = function (px) {
    return iconoPapel('gema', [[-14, -5], [-8, -13], [8, -13], [14, -5], [0, 13]], '#46B9D6', px, function (g) {
      g.fillStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.moveTo(-8, -13); g.lineTo(8, -13); g.lineTo(5, -5); g.lineTo(-5, -5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,70,100,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, -5); g.lineTo(14, -5); g.moveTo(-5, -5); g.lineTo(0, 13); g.moveTo(5, -5); g.lineTo(0, 13); g.stroke();
    }) || (gemaVieja ? gemaVieja(px) : '');
  };
  P.estrellaSVG = function (px) {
    return iconoPapel('estrella', PP ? PP.formas.estrella(15, 5) : [], '#F2C14E', px, function (g) {
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-3, -3, 3.6, 0, Math.PI * 2); g.fill();
    }) || (estrellaVieja ? estrellaVieja(px) : '');
  };
  /* El marco de las pantallas: un tablero de carton kraft (con fibra y vineta), en vez de la pizarra de la Caverna. */
  var TABLERO = null;
  P.texturaRoca = function () {
    if (TABLERO !== null) return TABLERO;
    TABLERO = '';
    try { var t = PP && PP.tablero(320, 240, { color: '#C9A570', dpr: 1 }); if (t) TABLERO = t.lienzo.toDataURL('image/jpeg', 0.78); } catch (e) { TABLERO = ''; }
    return TABLERO;
  };
  /* Pantalla inicial: Paper Pal de cartón, el titulo y PLAY, sobre el tablero. */
  P.inicio = function (o) {
    var root = $('#proto');
    root.innerHTML = P.marcoMundo(
      '<section class="k-panel pp-inicio">' +
        '<span class="rp-gemas pp-inicio__gemas" aria-label="Gems">' + P.gemaSVG(22) + '<b id="gems">0</b></span>' +
        '<div class="pp-inicio__muneco" id="pp-inicio-m" aria-hidden="true"></div>' +
        '<div class="pp-inicio__texto"><p class="k-rotulo">' + o.rotulo + '</p><h2>' + o.titulo + '</h2><p>' + o.texto + '</p>' +
        '<div class="k-botones"><button type="button" class="k-boton k-boton--primario" id="play">PLAY</button></div></div>' +
      '</section>');
    var m = $('#pp-inicio-m'); if (m && C) m.appendChild(pintarMuneco(0.5));
    $('#play').addEventListener('click', function () { P.sonido('paso'); o.alJugar(); });
  };
  P.final = function (o) {
    var g = '';
    for (var k = 0; k < o.gemas; k++) g += P.gemaSVG(40);
    $('#proto').innerHTML = P.marcoMundo('<section class="k-panel proto-final"><p class="k-rotulo">' + o.rotulo + '</p><h2>' + o.titulo + '</h2>' +
      '<div class="proto-final__gemas">' + g + '</div><p>' + o.texto + '</p>' +
      '<div class="k-botones"><button type="button" class="k-boton k-boton--primario" id="otra">PLAY AGAIN</button></div></section>');
    $('#otra').addEventListener('click', o.otra);
  };

  /* ====================== ESTILOS ====================== */
  var css = document.createElement('style');
  css.textContent = [
    '.pp-linea{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;min-height:96px;margin:8px 0 6px;padding:10px 8px 6px;border-top:6px solid #8A6A1E;border-radius:4px}',
    '.pp-obj{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:84px;min-height:84px;padding:4px 8px;border:3px solid #1E1426;border-radius:12px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:grab;touch-action:none;box-shadow:0 4px 0 #1E1426;user-select:none}',
    '.pp-ico{position:relative;display:block;width:60px;height:44px;pointer-events:none}',
    '.pp-obj small{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.pp-carta{min-width:96px;min-height:70px;font-size:1.35rem;font-weight:900;letter-spacing:.02em}',
    '.pp-obj.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 8px 0 #1E1426,0 0 0 4px #F2B53A}',
    '.pp-obj.is-arrastra{opacity:.35}',
    '.pp-obj.is-brilla{animation:pp-pulso .9s ease-in-out infinite}',
    '.pp-obj:focus-visible{outline:4px solid #2F9BB8;outline-offset:3px}',
    '.pp-fantasma{position:fixed;z-index:60;transform:translate(-50%,-50%);width:84px;height:64px;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))}',
    '.pp-fcarta{display:flex;align-items:center;justify-content:center;border:3px solid #1E1426;border-radius:12px;background:#FFFDF6;font-weight:900;font-size:1.3rem;color:#1E1426;width:auto;min-width:96px;padding:0 10px}',
    '.pp-escena{display:flex;flex-direction:column;align-items:center}',
    '.pp-juego .rp-caja{order:-1;align-self:stretch;margin:0 0 6px;min-height:76px;box-sizing:border-box}',
    '.pp-juego .rp-caja[hidden]{display:block;visibility:hidden}',
    '.rp-pj{display:none}',
    '@media (max-height:560px){.rp-pie{position:static!important}}',
    '@media (min-width:700px){.pp-juego .rp-caja{order:3;align-self:flex-start;flex:0 0 210px;width:210px;min-height:0;box-sizing:border-box;margin:6px 0 0}.pp-juego .rp-caja[hidden]{display:block;visibility:hidden}}',
    /* Pantalla ancha: el tendedero al lado del muñeco, para que los pies queden a la vista. Telefono: arriba. */
    '.pp-juego{display:flex;flex-direction:column;align-items:center;width:100%}',
    '@media (min-width:700px){.pp-juego{flex-direction:row;align-items:flex-start;justify-content:center;gap:28px}.pp-linea{flex-direction:column;flex-wrap:nowrap;min-height:0;margin:6px 0;padding:6px 10px;border-top:0;border-left:6px solid #8A6A1E;width:132px;box-sizing:border-box;flex:0 0 auto}}',
    /* Telefono: el tendedero en una sola fila (hasta 4 objetos), en columnas iguales; sin esto, 4 objetos dan 2 filas y empujan al muñeco fuera de la pantalla. */
    '@media (max-width:480px){.pp-linea{display:grid;width:100%;box-sizing:border-box;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:4px;padding:8px 4px 4px}.pp-obj{min-width:0;min-height:80px;padding:4px 2px}.pp-obj small{font-size:.72rem}.pp-ico{width:56px;height:40px}.pp-carta{min-width:0;font-size:1.2rem}}',
    /* Pantallas bajas (portatiles, telefonos): fuera el titulo de la pagina para que el muñeco entero quede a la vista. */
    '@media (max-height:900px){.k-pagina > header{display:none}.k-pagina{padding-top:8px}.rp-mundo{margin-top:0}}',
    '.pp-pregunta{margin:0 0 2px;text-align:center;font-weight:800;font-size:1.1rem;line-height:1.2;color:#5C4A3B;text-wrap:balance}',
    '@media (max-width:480px){.pp-pregunta{font-size:.95rem}}',
    '.pp-burbuja{min-height:52px;margin:0;text-align:center}',
    '.pp-burbuja svg{display:inline-block}',
    /* Jefe en telefono: los tres pasos ya dicen lo que hay que hacer; sin la consigna repetida el muñeco entero cabe sobre la barra. */
    '@media (max-width:480px){.pp-jefe .rp-consigna{display:none}}',
    '.pp-pasos{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 0}',
    '.pp-paso{padding:4px 12px;border:3px solid #1E1426;border-radius:999px;background:#FFFDF6;color:#1E1426;font-weight:900;font-size:1.1rem}',
    '.pp-paso.is-ahora{background:#FFF3C4;box-shadow:0 0 0 3px #F2B53A}',
    '.pp-paso.is-hecho{background:#D8F0C8}',
    '.pp-muneco{position:relative;width:260px;height:420px;margin:22px auto 4px;flex:0 0 auto}',
    '.pp-muneco.is-mal{animation:pp-tambalea .5s ease-in-out}',
    '.pp-muneco.is-bien{animation:pp-brinca .5s ease-out}',
    '.pp-arte{position:absolute;left:0;top:0;width:0;height:0}',
    /* Las cajas de toque van encima del arte y no se ven; solo se marcan al brillar, pasar el dedo o acertar. */
    '.pp-zona{position:absolute;padding:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;box-sizing:border-box}',
    '.pp-zona:hover,.pp-zona.is-sobre{background:rgba(255,255,255,.28);outline:3px dashed rgba(30,20,38,.5);outline-offset:-3px}',
    '.pp-zona.is-brilla{animation:pp-pulso .9s ease-in-out infinite;background:rgba(255,243,196,.22);outline:4px solid #F2B53A;outline-offset:-2px}',
    '.pp-zona.is-no{animation:pp-no .35s ease-in-out;background:rgba(220,70,60,.3)}',
    '.pp-zona.is-bien{background:rgba(120,210,110,.2);outline:3px solid rgba(60,160,60,.7);outline-offset:-2px}',
    '.pp-zona:focus-visible{outline:4px solid #2F9BB8;outline-offset:2px;z-index:5}',
    '.pp-puesto{position:absolute;z-index:6;pointer-events:none;animation:pp-aparece .25s ease-out}',
    '.pp-guia{position:absolute;z-index:6;height:0;border-top:3px solid #1E1426;pointer-events:none}',
    '.pp-etiqueta{position:absolute;z-index:7;transform:translateY(-50%);padding:2px 10px;border:3px solid #1E1426;border-radius:8px;background:#FFFDF6;color:#1E1426;font-weight:900;font-size:1rem;pointer-events:none;animation:pp-aparece .25s ease-out}',
    '@keyframes pp-pulso{0%,100%{box-shadow:0 0 0 0 rgba(242,181,58,.9)}50%{box-shadow:0 0 0 9px rgba(242,181,58,0)}}',
    '@keyframes pp-tambalea{0%,100%{transform:rotate(0)}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}',
    '@keyframes pp-brinca{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}}',
    '@keyframes pp-no{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '@keyframes pp-aparece{from{transform:scale(.3)}to{transform:scale(1)}}',
    '.pp-etiqueta{animation:none}',
    '@media (prefers-reduced-motion:reduce){.pp-muneco.is-mal,.pp-muneco.is-bien,.pp-zona.is-no,.pp-puesto,.pp-obj.is-brilla,.pp-zona.is-brilla{animation:none}}',
    /* ----- Cascaron de papel: tablero de carton, hoja crema pegada con cinta, sombras de papel en vez de contornos negros ----- */
    '.rp-mundo{background-size:cover!important;background-position:center;image-rendering:auto;border:0;border-radius:6px;padding:22px;box-shadow:0 1px 2px rgba(42,30,20,.45),0 12px 26px rgba(42,30,20,.28)}',
    '.rp-mundo::before,.rp-mundo::after{top:8px;width:78px;height:22px;border:0;border-radius:1px;background:rgba(237,224,180,.92);box-shadow:0 1px 2px rgba(42,30,20,.35);z-index:3}',
    '.rp-mundo::before{left:-18px;transform:rotate(-38deg)}.rp-mundo::after{right:-18px;transform:rotate(38deg)}',
    '.rp-mundo > .k-panel{border:0;border-radius:3px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 5px 12px rgba(42,30,20,.24)}',
    '.rp-mundo .k-boton{border:0;border-radius:8px;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 1px 1px rgba(42,30,20,.5),0 4px 8px rgba(42,30,20,.25)}',
    '.rp-mundo .k-boton:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 1px rgba(42,30,20,.5)}',
    '.rp-nivel{border:1px solid rgba(110,80,40,.3);border-radius:8px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22)}',
    '.rp-nivel:active{transform:translateY(2px);box-shadow:0 1px 1px rgba(42,30,20,.5)}',
    '.rp-nivel.is-sig{border:1px solid rgba(110,80,40,.3);box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22),0 0 0 4px #F2B53A}',
    '.rp-nivel__n{border:0;box-shadow:inset 0 -2px 0 rgba(0,0,0,.12),0 1px 2px rgba(42,30,20,.4)}',
    '.rp-nivel__e em{border:0;border-radius:6px;box-shadow:0 1px 2px rgba(42,30,20,.4)}',
    '.rp-gemas{border:0;box-shadow:0 1px 1px rgba(42,30,20,.5),0 3px 7px rgba(42,30,20,.2)}',
    '.rp-pie{border-top:2px dashed #B48853}',
    '.pp-obj{border:1px solid rgba(110,80,40,.3);border-radius:8px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 5px 9px rgba(42,30,20,.26)}',
    '.pp-obj.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 1px 1px rgba(42,30,20,.5),0 11px 14px rgba(42,30,20,.28),0 0 0 4px #F2B53A}',
    '.pp-fcarta{border:0;border-radius:8px}',
    '.pp-paso{border:0;box-shadow:0 1px 1px rgba(42,30,20,.5),0 2px 5px rgba(42,30,20,.2)}',
    '.pp-etiqueta{border:0;border-radius:4px;box-shadow:0 1px 1px rgba(42,30,20,.5),0 3px 7px rgba(42,30,20,.25)}',
    '.pp-icono{display:inline-block;position:relative;vertical-align:middle;flex:0 0 auto}.pp-icono img{position:absolute;max-width:none;pointer-events:none}',
    '.rp-gema-grande .pp-icono{margin:0 auto}',
    /* Pantalla inicial */
    '.pp-inicio{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:38px 18px 20px;text-align:center}',
    '.pp-inicio__gemas{position:absolute;top:10px;right:10px}',
    '.pp-inicio__muneco{position:relative;flex:0 0 auto;width:130px;height:210px;margin:6px auto}',
    '.pp-inicio__texto{max-width:380px}',
    '@media (min-width:700px){.pp-inicio{flex-direction:row;justify-content:center;gap:40px;padding:34px 48px 30px;text-align:left}}',
    '@media (max-height:520px){.pp-inicio__muneco{display:none}}'
  ].join('');
  document.head.appendChild(css);

  /* ====================== RETO ====================== */
  function montar(item, ctx) {
    var host = ctx.host, elegido = null, hecho = false, suprimir = false, brillos = [], paso = 0;
    var esDar = item.t === 'dar', esUsar = item.t === 'usar', esRot = item.t === 'rotular', esJefe = item.t === 'jefe';
    var llevaLinea = !esUsar;

    var zonasHTML = ZONAS.map(function (z, i) {
      return '<button type="button" class="pp-zona" data-parte="' + z.p + '" data-i="' + i + '" aria-label="' + z.p + '" style="left:' + z.x + 'px;top:' + z.y + 'px;width:' + z.w + 'px;height:' + z.h + 'px;border-radius:' + z.r + '"></button>';
    }).join('');
    var linea = '';
    if (esDar || esJefe) {
      linea = '<div class="pp-linea" id="pp-linea" role="group" aria-label="Things on the line">' + item.linea.map(function (id) {
        return '<button type="button" class="pp-obj" data-obj="' + id + '" aria-label="' + OBJ[id].n + '"><span class="pp-ico" data-ico="' + id + '"></span><small>' + OBJ[id].n + '</small></button>';
      }).join('') + '</div>';
    } else if (esRot) {
      linea = '<div class="pp-linea" id="pp-linea" role="group" aria-label="Word cards">' + item.cartas.map(function (w) {
        return '<button type="button" class="pp-obj pp-carta" data-obj="' + w + '" aria-label="' + w + '">' + w + '</button>';
      }).join('') + '</div>';
    }
    var arriba = esUsar ? '<div class="pp-burbuja" id="pp-burb" aria-live="polite">&nbsp;</div>'
      : esJefe ? '<div class="pp-pasos" id="pp-pasos" aria-live="polite">' + item.pasos.map(function (p, i) { return '<span class="pp-paso' + (i === 0 ? ' is-ahora' : '') + '" data-paso="' + i + '">' + esc(p.voz) + '</span>'; }).join('') + '</div>' : '';
    host.innerHTML =
      '<div class="pp-escena' + (esJefe ? ' pp-jefe' : '') + '" id="pp-escena">' +
        '<p class="rp-consigna" id="pp-consigna">' + esc(item.texto) + '</p>' + (item.pregunta ? '<p class="pp-pregunta" id="pp-pregunta">' + esc(item.pregunta) + '</p>' : '') + arriba +
        '<div class="pp-juego">' + linea + '<div class="pp-muneco" id="pp-muneco"><span class="pp-arte" id="pp-arte"></span>' + zonasHTML + '</div></div>' +
      '</div>';
    /* La caja de pista de repaso.js queda DESPUES del juego y, tras un error, la barra fija (que crece con el mensaje) la tapa.
       Se mueve dentro de la zona de juego: a la derecha del muñeco en pantalla ancha, arriba de todo en el telefono
       (ver el CSS: order). */
    var cajaPista = document.querySelector('#rp-caja'), zonaJuego = host.querySelector('.pp-juego');
    if (cajaPista && zonaJuego) zonaJuego.appendChild(cajaPista);
    var mun = $('#pp-muneco'), arte = $('#pp-arte'), k = 1;
    var zonasEl = Array.prototype.slice.call(mun.querySelectorAll('.pp-zona'));
    Array.prototype.forEach.call(host.querySelectorAll('.pp-ico'), function (ico) { ico.appendChild(pintarObjeto(ico.getAttribute('data-ico'), 56, 40)); });

    function centroDe(parte) {   /* centro (en la caja de 260 × 420) de la zona mas a la derecha de una parte */
      var z = ZONAS.filter(function (q) { return q.p === parte; }).sort(function (a, b) { return b.x - a.x; })[0];
      return { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    }
    /* La palabra va a la derecha del muñeco, con una linea hasta la parte: asi no tapa lo que el niño acaba de aprender. */
    function ponerEtiqueta(e) {
      var c = centroDe(e.getAttribute('data-parte')), borde = (MUN.w + 8) * k;
      e.style.left = borde + 'px'; e.style.top = c.y * k + 'px';
      var gu = e.guia;
      if (gu) { gu.style.left = c.x * k + 'px'; gu.style.top = c.y * k + 'px'; gu.style.width = Math.max(0, borde - c.x * k) + 'px'; }
    }

    /* El muñeco se escala al alto que queda libre sobre la barra fija (nunca menos de 0,72), pero cada caja de toque
       mide 44 px o mas aunque el dibujo sea mas chico. Con k = 1 las medidas son las de ZONAS. */
    function colocar() {
      var pie = document.querySelector('.rp-pie'), hb = pie ? pie.offsetHeight : 0;
      var margen = parseFloat(mun.style.marginTop || 22);
      var arribaY = mun.getBoundingClientRect().top + (window.pageYOffset || 0) - margen;
      var reserva = 46;   /* lo que crece la barra fija con el mensaje (una linea); la caja de pista ya tiene su sitio */
      var libre = (window.innerHeight || 700) - hb - 12 - arribaY - 22 - reserva;
      k = Math.max(0.72, Math.min(1, libre / MUN.h));
      mun.setAttribute('data-k', k.toFixed(3));
      mun.style.width = Math.round(MUN.w * k) + 'px'; mun.style.height = Math.round(MUN.h * k) + 'px'; mun.style.marginTop = Math.round(22 * k) + 'px';
      var cajas = ZONAS.map(function (z) {
        var w = Math.max(44, z.w * k), h = Math.max(44, z.h * k);
        return { l: (z.x + z.w / 2) * k - w / 2, t: (z.y + z.h / 2) * k - h / 2, w: w, h: h };
      });
      /* Ojos, nariz y boca van una debajo de otra: con el muñeco escalado y 44 px de minimo se pisarian; se separan 2 px. */
      var ojos = cajas[ZONAS.findIndex(function (z) { return z.p === 'eyes'; })], nariz = cajas[ZONAS.findIndex(function (z) { return z.p === 'nose'; })], boca = cajas[ZONAS.findIndex(function (z) { return z.p === 'mouth'; })];
      nariz.t = Math.max(nariz.t, ojos.t + ojos.h + 2); boca.t = Math.max(boca.t, nariz.t + nariz.h + 2);
      zonasEl.forEach(function (el, i) {
        var c = cajas[i];
        el.style.left = c.l + 'px'; el.style.top = c.t + 'px'; el.style.width = c.w + 'px'; el.style.height = c.h + 'px';
      });
      arte.innerHTML = ''; arte.appendChild(pintarMuneco(k));
      Array.prototype.forEach.call(mun.querySelectorAll('.pp-puesto'), function (d) {
        var id = d.getAttribute('data-obj'), c = OBJ[id].puestos[+d.getAttribute('data-pi')];
        d.style.left = c.x * k + 'px'; d.style.top = c.y * k + 'px'; d.style.width = c.w * k + 'px'; d.style.height = c.h * k + 'px';
        d.innerHTML = ''; d.appendChild(pintarObjeto(id, c.w * k, c.h * k));
      });
      Array.prototype.forEach.call(mun.querySelectorAll('.pp-etiqueta'), ponerEtiqueta);
    }
    window.addEventListener('resize', colocar);
    colocar(); setTimeout(colocar, 150);

    function zonasDe(parte) { return Array.prototype.filter.call(mun.querySelectorAll('.pp-zona'), function (z) { return z.getAttribute('data-parte') === parte; }); }
    function limpiarBrillos() { brillos.forEach(function (e) { e.classList.remove('is-brilla'); }); brillos = []; }
    function brillar(els) { els.forEach(function (e) { e.classList.add('is-brilla'); brillos.push(e); }); }
    /* El objeto se posa donde dice su ficha (OBJ[id].puestos), dibujado a ese tamaño. */
    function poner(id, parte) {
      OBJ[id].puestos.forEach(function (c, pi) {
        var d = document.createElement('span');
        d.className = 'pp-puesto'; d.setAttribute('data-puesto', parte); d.setAttribute('data-obj', id); d.setAttribute('data-pi', pi);
        d.style.left = c.x * k + 'px'; d.style.top = c.y * k + 'px'; d.style.width = c.w * k + 'px'; d.style.height = c.h * k + 'px';
        d.appendChild(pintarObjeto(id, c.w * k, c.h * k));
        mun.appendChild(d);
      });
    }
    function ponerPalabra(parte) {
      var e = document.createElement('span');
      e.className = 'pp-etiqueta'; e.setAttribute('data-parte', parte); e.setAttribute('data-etiqueta', parte); e.textContent = parte;
      var gu = document.createElement('span'); gu.className = 'pp-guia'; e.guia = gu;
      mun.appendChild(gu); mun.appendChild(e); ponerEtiqueta(e);
    }
    function marcar(clase, parte, ms) {
      var zs = zonasDe(parte);
      zs.forEach(function (z) { z.classList.remove(clase); void z.offsetWidth; z.classList.add(clase); });
      setTimeout(function () { zs.forEach(function (z) { z.classList.remove(clase); }); }, ms || 450);
    }
    function sacudir(clase) { mun.classList.remove('is-mal', 'is-bien'); void mun.offsetWidth; mun.classList.add(clase); setTimeout(function () { mun.classList.remove(clase); }, 600); }
    function boton(id) { return host.querySelector('.pp-obj[data-obj="' + id + '"]'); }
    function terminar(texto) {
      hecho = true;
      if (cajaPista) cajaPista.hidden = true;
      var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
      Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (x) { x.disabled = true; });
      ctx.listo(texto);
    }

    /* ----- peldaños de pista ----- */
    function pistasDe(paso0) {
      if (esDar) {
        var obj = boton(item.objeto);
        ctx.peldanos([
          { texto: 'Find the ' + OBJ[item.objeto].n + '.', visual: function () { obj.classList.add('is-brilla'); } },
          { texto: 'It goes on the ' + item.parte + '.', visual: function () { limpiarBrillos(); brillar(zonasDe(item.parte)); } },
          { texto: 'Drag the ' + OBJ[item.objeto].n + ' to the ' + item.parte + '.', visual: function () { obj.classList.add('is-elegido'); brillar(zonasDe(item.parte)); } }
        ]);
        if (item.medio) brillar(zonasDe(item.parte));
      } else if (esUsar) {
        ctx.peldanos([
          { texto: 'Which part do you use? Think.' },
          { texto: 'Look at ' + item.donde + '.' },
          { texto: 'Tap the glowing part.', visual: function () { limpiarBrillos(); brillar(zonasDe(item.ok[0])); } }
        ]);
      } else if (esRot) {
        var carta = boton(item.palabra);
        ctx.peldanos([
          { texto: 'Tap a word to hear it.' },
          { texto: 'The glowing part is on ' + item.donde + '.' },
          { texto: 'Find the word "' + item.palabra + '".', visual: function () { carta.classList.add('is-brilla'); } }
        ]);
        brillar(zonasDe(item.parte));
      } else {
        var s = item.pasos[paso0], ob = boton(s.objeto);
        ctx.peldanos([
          { texto: 'Listen: ' + s.voz + ' What do we use?' },
          { texto: 'Find the ' + OBJ[s.objeto].n + '.', visual: function () { ob.classList.add('is-brilla'); } },
          { texto: 'Put it on the ' + s.parte + '.', visual: function () { ob.classList.add('is-elegido'); brillar(zonasDe(s.parte)); } }
        ]);
      }
    }
    pistasDe(0);

    /* ----- soltar un objeto o una tarjeta en una parte ----- */
    function soltar(id, parte) {
      if (hecho || esUsar) return;
      ctx.accion();
      limpiarBrillos();
      if (esDar) {
        var o = OBJ[id];
        if (id === item.objeto && vale(parte, item.parte)) {
          poner(id, item.parte); marcar('is-bien', item.parte, 1200); sacudir('is-bien');
          var b = boton(id); if (b) b.style.visibility = 'hidden';
          terminar(item.bien);
          return;
        }
        marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
        if (vale(parte, o.parte)) ctx.mensaje('That fits! But listen: ' + item.texto, 'mal');           /* una pareja buena, pero no la pedida */
        else ctx.fallo('Oops! Not the ' + parte + '. Try again.');
        P.vozEn(item.voz);   /* el objeto elegido sigue elegido: el niño puede tocar enseguida la parte correcta */
      } else if (esRot) {
        if (parte !== item.parte) {   /* la tarjeta se lleva a la parte que brilla */
          marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
          ctx.mensaje('Drop it on the glowing part.', 'mal');
          brillar(zonasDe(item.parte));
          return;
        }
        if (id === item.palabra) {
          ponerPalabra(item.parte); marcar('is-bien', item.parte, 1200); sacudir('is-bien');
          var bc = boton(id); if (bc) bc.style.visibility = 'hidden';
          terminar(item.bien);
          return;
        }
        marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
        ctx.fallo('Oops! That says "' + id + '". Try again.');
        brillar(zonasDe(item.parte));
        P.vozEn(id);
      } else {   /* jefe */
        var st = item.pasos[paso], ob2 = OBJ[id];
        if (id === st.objeto && vale(parte, st.parte)) {
          poner(id, st.parte); marcar('is-bien', st.parte, 900); sacudir('is-bien');
          var bj = boton(id); if (bj) bj.style.visibility = 'hidden';
          var chip = host.querySelector('.pp-paso[data-paso="' + paso + '"]'); if (chip) { chip.classList.remove('is-ahora'); chip.classList.add('is-hecho'); }
          deseleccionar();
          paso++;
          if (paso >= item.pasos.length) { terminar(item.bien); return; }
          var sig = host.querySelector('.pp-paso[data-paso="' + paso + '"]'); if (sig) sig.classList.add('is-ahora');
          var cn = $('#pp-consigna'); if (cn) cn.textContent = item.pasos[paso].voz;
          ctx.mensaje('Good! Next: ' + item.pasos[paso].voz, 'bien');
          pistasDe(paso);
          P.vozEn(item.pasos[paso].voz);
          return;
        }
        marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
        if (vale(parte, ob2.parte)) ctx.mensaje('Not this one. Listen: ' + st.voz, 'mal');
        else ctx.fallo('Oops! Not the ' + parte + '. Try again.');
        P.vozEn(st.voz);
      }
    }

    /* ----- tocar una parte (ronda 2) ----- */
    function tocar(parte) {
      if (hecho || !esUsar) return;
      ctx.accion();
      limpiarBrillos();
      if (item.ok.indexOf(parte) >= 0) {
        marcar('is-bien', parte, 1200); sacudir('is-bien');
        var b = $('#pp-burb'); if (b) b.innerHTML = P.estrellaSVG(44);
        terminar(item.bien);
      } else {
        marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
        ctx.fallo('Oops! Not the ' + parte + '. Try again.');
        P.vozEn(item.voz);
      }
    }

    /* ----- elegir, arrastrar, tocar ----- */
    function deseleccionar() {
      elegido = null;
      Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (x) { x.classList.remove('is-elegido'); });
    }
    function elegir(id) {
      if (hecho) return;
      var ya = elegido === id;
      deseleccionar();
      if (ya) ctx.mensaje('', '');
      if (!ya) {
        elegido = id; var b = boton(id); if (b) b.classList.add('is-elegido'); P.sonido('paso'); ctx.accion();
        ctx.mensaje(esRot ? 'Now tap the glowing part.' : 'Now tap the part.', '');
        if (esRot) P.vozEn(id);   /* tocar una tarjeta la lee en voz alta */
      }
    }
    function zonaEn(x, y) {
      var el = document.elementFromPoint(x, y);
      while (el && el !== host) { if (el.classList && el.classList.contains('pp-zona')) return el; el = el.parentNode; }
      return null;
    }
    function marcarSobre(x, y) {
      Array.prototype.forEach.call(mun.querySelectorAll('.pp-zona.is-sobre'), function (z) { z.classList.remove('is-sobre'); });
      var z = zonaEn(x, y);
      if (z) zonasDe(z.getAttribute('data-parte')).forEach(function (e) { e.classList.add('is-sobre'); });
    }
    function limpiarSobre() { Array.prototype.forEach.call(mun.querySelectorAll('.pp-zona.is-sobre'), function (z) { z.classList.remove('is-sobre'); }); }
    function fantasma(id) {
      var f = document.createElement('div');
      if (esRot) { f.className = 'pp-fantasma pp-fcarta'; f.textContent = id; }
      else { f.className = 'pp-fantasma'; f.appendChild(pintarObjeto(id, 72, 52)); }
      return f;
    }

    Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (btn) {
      var id = btn.getAttribute('data-obj');
      btn.addEventListener('pointerdown', function (ev) {
        if (hecho || (ev.button !== undefined && ev.button > 0)) return;
        var x0 = ev.clientX, y0 = ev.clientY, arrastra = false, fan = null;
        function mover(e) {
          if (!arrastra && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
            arrastra = true; deseleccionar(); btn.classList.add('is-arrastra');
            fan = fantasma(id); document.body.appendChild(fan);
          }
          if (arrastra) { fan.style.left = e.clientX + 'px'; fan.style.top = e.clientY + 'px'; marcarSobre(e.clientX, e.clientY); }
        }
        function soltarPuntero(e) {
          document.removeEventListener('pointermove', mover);
          document.removeEventListener('pointerup', soltarPuntero);
          document.removeEventListener('pointercancel', soltarPuntero);
          if (!arrastra) return;
          if (fan && fan.parentNode) fan.parentNode.removeChild(fan);
          btn.classList.remove('is-arrastra'); limpiarSobre();
          suprimir = true; setTimeout(function () { suprimir = false; }, 0);
          var z = e.type === 'pointerup' ? zonaEn(e.clientX, e.clientY) : null;
          if (z) soltar(id, z.getAttribute('data-parte')); else ctx.mensaje('Drop it on Paper Pal.', '');
        }
        document.addEventListener('pointermove', mover);
        document.addEventListener('pointerup', soltarPuntero);
        document.addEventListener('pointercancel', soltarPuntero);
      });
      btn.addEventListener('click', function () { if (suprimir) return; elegir(id); });
    });
    Array.prototype.forEach.call(mun.querySelectorAll('.pp-zona'), function (z) {
      z.addEventListener('click', function () {
        var parte = z.getAttribute('data-parte');
        if (esUsar) tocar(parte);
        else if (elegido) soltar(elegido, parte);
        else ctx.mensaje(esRot ? 'Pick a word first.' : 'Pick a thing from the line first.', '');
      });
    });

    return { destruir: function () { window.removeEventListener('resize', colocar); limpiarSobre(); host.innerHTML = ''; } };
  }

  P.repaso({
    id: 'science-y2-body-parts',
    rotulo: 'Science · Year 2',
    titulo: 'Paper Pal',
    texto: 'Help Paper Pal get ready. Learn the parts of the body.',
    finTitulo: 'Paper Pal is ready!',
    finTexto: 'You know the parts of the body.',
    rondas: RONDAS,
    montar: montar
  });
})();
