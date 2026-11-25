// titulo: Paper Pal
// usa: repaso
/* ============================================================
   BOCETO GRIS — Paper Pal (Science Year 2, Body parts)
   Ficha: docs/temas/science-y2-body-parts.md (secciones 3 y 4).
   Verbo: dar y usar (place, modo destinos). Un muñeco de papel gris, de cabeza lisa;
   cada parte del cuerpo es una caja de 44 px o mas (se mide en tools/verify_science_y2_body_parts.py).
   Sin arte final: cajas y colores planos. Los objetos son dibujos planos por codigo (SVG
   incrustado), no emoji del sistema, para que se vean igual en cualquier aparato.
   Nueve partes: head, eyes, ears, mouth, nose, arm, hand, leg, feet.
   Ronda 1 «Give it to Paper Pal»: la voz dice el objeto y la parte («Hat. Head.») y el
   niño lleva el objeto de un tendedero a esa parte. Arrastrar (raton o dedo) o tocar el
   objeto y luego la parte. El primer reto es medio resuelto: un solo objeto y la parte
   brilla.
   Ronda 2 «What do I use?»: la voz dice una funcion («See!») y el niño toca la parte que
   la hace; la parte se ilumina, el muñeco brinca y sale una estrella. Con la parte
   equivocada no pasa nada y se ve por qué.
   Sin derrota: un objeto en la parte equivocada vuelve al tendedero y el muñeco se
   tambalea. Pistas en tres peldaños (repaso.js). Gema por ronda terminada.
   Voz solo en ingles y solo con voces locales (P.vozEn). Niveles escritos a mano.
   Los objetos y las frases son propios: el material del colegio es temario (regla 8).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN;
  var $ = P.$, esc = P.esc;

  /* ====================== DATOS (a mano) ====================== */
  var TRAZO = 'stroke="#1E1426" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  /* Cada objeto: su dibujo (SVG plano), con que parte va y donde se posa en el muñeco (cajas de 260 × 404). */
  var OBJ = {
    hat: { n: 'hat', parte: 'head', vb: [120, 72], puestos: [{ x: 72, y: -22, w: 120, h: 72 }],
      svg: '<path d="M14 52 C14 12 92 12 92 52 Z" fill="#3F7CC2"/><path d="M52 50 H114 Q118 62 106 64 H52 Z" fill="#2E5A92"/><circle cx="53" cy="15" r="5" fill="#E9B44C"/>' },
    glasses: { n: 'glasses', parte: 'eyes', vb: [100, 44], puestos: [{ x: 80, y: 44, w: 100, h: 44 }],
      svg: '<circle cx="26" cy="22" r="18" fill="#CFEAF5"/><circle cx="74" cy="22" r="18" fill="#CFEAF5"/><path d="M44 20 Q50 13 56 20" fill="none"/><path d="M9 18 L1 12 M91 18 L99 12" fill="none"/>' },
    headphones: { n: 'headphones', parte: 'ears', vb: [260, 120], puestos: [{ x: 0, y: 28, w: 260, h: 120 }],
      svg: '<path d="M26 56 C26 -20 234 -20 234 56" fill="none" stroke-width="12"/><rect x="6" y="40" width="40" height="66" rx="16" fill="#E9B44C"/><rect x="214" y="40" width="40" height="66" rx="16" fill="#E9B44C"/>' },
    apple: { n: 'apple', parte: 'mouth', vb: [44, 48], puestos: [{ x: 108, y: 138, w: 44, h: 48 }],
      svg: '<path d="M22 12 C10 6 3 16 4 28 C5 40 14 46 22 44 C30 46 39 40 40 28 C41 16 34 6 22 12Z" fill="#D9503F"/><path d="M22 12 Q22 5 27 2" fill="none"/><ellipse cx="32" cy="7" rx="7" ry="4" fill="#6DAE57" transform="rotate(-25 32 7)"/>' },
    flower: { n: 'flower', parte: 'nose', vb: [48, 48], puestos: [{ x: 106, y: 90, w: 48, h: 48 }],
      svg: '<g fill="#E86A8F"><circle cx="24" cy="11" r="9"/><circle cx="36.4" cy="20" r="9"/><circle cx="31.6" cy="34.5" r="9"/><circle cx="16.4" cy="34.5" r="9"/><circle cx="11.6" cy="20" r="9"/></g><circle cx="24" cy="24" r="7" fill="#F2C14E"/>' },
    pencil: { n: 'pencil', parte: 'hand', vb: [56, 64], puestos: [{ x: 24, y: 272, w: 56, h: 64 }],
      svg: '<g transform="rotate(35 28 32)"><rect x="19" y="4" width="18" height="40" fill="#F2B53A"/><rect x="19" y="4" width="18" height="9" fill="#E8705A"/><path d="M19 44 H37 L28 60 Z" fill="#F3D9B1"/></g>' },
    trousers: { n: 'trousers', parte: 'leg', vb: [100, 96], puestos: [{ x: 80, y: 268, w: 100, h: 96 }],
      svg: '<path d="M16 6 H84 L92 90 H60 L50 38 L40 90 H8 Z" fill="#3F7CC2"/><path d="M16 6 H84 V16 H16Z" fill="#2E5A92"/>' },
    shoes: { n: 'shoes', parte: 'feet', vb: [64, 44], puestos: [{ x: 66, y: 358, w: 64, h: 44 }, { x: 130, y: 358, w: 64, h: 44 }],
      svg: '<path d="M4 30 Q4 12 20 12 L30 16 Q46 18 58 30 Q62 36 60 40 H4Z" fill="#7A5CA8"/><rect x="2" y="36" width="60" height="6" rx="3" fill="#F7EFDD"/>' }
  };
  function svgDe(id, ancho, alto) {
    var o = OBJ[id];
    return '<svg viewBox="0 0 ' + o.vb[0] + ' ' + o.vb[1] + '" width="' + (ancho || '100%') + '" height="' + (alto || '100%') + '" overflow="visible" aria-hidden="true" ' + TRAZO + '>' + o.svg + '</svg>';
  }
  var PARTES = ['head', 'eyes', 'ears', 'mouth', 'nose', 'arm', 'hand', 'leg', 'feet'];

  /* Zonas del muñeco: caja de 260 × 404 px. Todas miden 44 px o mas por lado (toque de un niño de 6 a 7 años).
     Una parte puede tener dos cajas (ears, arm, hand, leg, feet). */
  var ZONAS = [
    { p: 'head',  x: 48,  y: 0,   w: 168, h: 192, r: '50%' },
    { p: 'ears',  x: 4,   y: 60,  w: 44,  h: 60,  r: '50%' }, { p: 'ears', x: 212, y: 60, w: 44, h: 60, r: '50%' },
    { p: 'eyes',  x: 80,  y: 44,  w: 100, h: 44,  r: '999px' },
    { p: 'nose',  x: 108, y: 92,  w: 44,  h: 44,  r: '40%' },
    { p: 'mouth', x: 88,  y: 140, w: 84,  h: 44,  r: '999px' },
    { p: 'arm',   x: 36,  y: 198, w: 44,  h: 80,  r: '16px' }, { p: 'arm', x: 180, y: 198, w: 44, h: 80, r: '16px' },
    { p: 'hand',  x: 30,  y: 282, w: 48,  h: 48,  r: '50%' },  { p: 'hand', x: 182, y: 282, w: 48, h: 48, r: '50%' },
    { p: 'leg',   x: 84,  y: 284, w: 44,  h: 72,  r: '14px' }, { p: 'leg', x: 132, y: 284, w: 44, h: 72, r: '14px' },
    { p: 'feet',  x: 66,  y: 358, w: 64,  h: 44,  r: '50%' },  { p: 'feet', x: 130, y: 358, w: 64, h: 44, r: '50%' }
  ];
  var MUN = { w: 260, h: 404 };
  /* La cabeza contiene la cara: un sombrero soltado sobre los ojos, la nariz o la boca esta sobre la cabeza.
     (El centro de la cabeza esta tapado por las cajas de la cara; sin esto, un niño que acierta recibia un error.) */
  var DENTRO = { head: ['eyes', 'nose', 'mouth'] };
  function vale(soltada, pedida) { return soltada === pedida || (DENTRO[pedida] || []).indexOf(soltada) >= 0; }

  /* Ronda 1: el objeto y la parte. «linea» es lo que cuelga del tendedero. */
  function dar(obj, linea, extra) {
    var o = OBJ[obj], it = { t: 'dar', objeto: obj, parte: o.parte, linea: linea,
      texto: cap(o.n) + '. ' + cap(o.parte) + '.', voz: o.n + '. ' + o.parte + '.',
      bien: 'The ' + o.n + (o.n.slice(-1) === 's' ? ' go' : ' goes') + ' on the ' + o.parte + '.' };
    for (var k in (extra || {})) it[k] = extra[k];
    return it;
  }
  /* Ronda 2: la funcion y la parte (o partes) que la hacen. */
  function usar(voz, ok, donde, bien) {
    return { t: 'usar', texto: voz, voz: voz, ok: ok, parte: ok[0], donde: donde, bien: bien };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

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
    ] }
  ];
  /* Para las pruebas: la solucion declarada de cada reto. */
  window.SAMSAN_PAPERPAL = { rondas: RONDAS, objetos: OBJ, partes: PARTES, zonas: ZONAS, muneco: MUN };

  /* ====================== ESTILOS ====================== */
  var css = document.createElement('style');
  css.textContent = [
    '.pp-linea{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;min-height:96px;margin:8px 0 6px;padding:10px 8px 6px;border-top:6px solid #8A6A1E;border-radius:4px}',
    '.pp-obj{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:84px;min-height:84px;padding:4px 8px;border:3px solid #1E1426;border-radius:12px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:grab;touch-action:none;box-shadow:0 4px 0 #1E1426;user-select:none}',
    '.pp-ico{display:block;width:60px;height:44px;pointer-events:none}',
    '.pp-ico svg{display:block;width:100%;height:100%}',
    '.pp-obj small{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.pp-obj.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 8px 0 #1E1426,0 0 0 4px #F2B53A}',
    '.pp-obj.is-arrastra{opacity:.35}',
    '.pp-obj.is-brilla{animation:pp-pulso .9s ease-in-out infinite}',
    '.pp-obj:focus-visible{outline:4px solid #2F9BB8;outline-offset:3px}',
    '.pp-fantasma{position:fixed;z-index:60;transform:translate(-50%,-50%);width:84px;height:64px;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))}',
    '.pp-escena{display:flex;flex-direction:column;align-items:center}',
    '.pp-juego .rp-caja{order:-1;align-self:stretch;margin:0 0 6px;min-height:76px;box-sizing:border-box}',
    '.pp-juego .rp-caja[hidden]{display:block;visibility:hidden}',
    '.rp-pj{display:none}',
    '@media (max-height:560px){.rp-pie{position:static!important}}',
    '@media (min-width:700px){.pp-juego .rp-caja{order:3;align-self:flex-start;flex:0 0 210px;width:210px;min-height:0;box-sizing:border-box;margin:6px 0 0}.pp-juego .rp-caja[hidden]{display:none}}',
    /* Pantalla ancha: el tendedero al lado del muñeco, para que los pies queden a la vista. Telefono: arriba. */
    '.pp-juego{display:flex;flex-direction:column;align-items:center;width:100%}',
    '@media (min-width:700px){.pp-juego{flex-direction:row;align-items:flex-start;justify-content:center;gap:28px}.pp-linea{flex-direction:column;flex-wrap:nowrap;min-height:0;margin:6px 0;padding:6px 10px;border-top:0;border-left:6px solid #8A6A1E}}',
    /* Pantallas bajas (portatiles, telefonos): fuera el titulo de la pagina para que el muñeco entero quede a la vista. */
    '@media (max-height:900px){.k-pagina > header{display:none}.k-pagina{padding-top:8px}.rp-mundo{margin-top:0}}',
    '.pp-burbuja{min-height:52px;margin:0;text-align:center}',
    '.pp-burbuja svg{display:inline-block}',
    '.pp-muneco{position:relative;width:260px;height:404px;margin:22px auto 4px;flex:0 0 auto}',
    '.pp-muneco.is-mal{animation:pp-tambalea .5s ease-in-out}',
    '.pp-muneco.is-bien{animation:pp-brinca .5s ease-out}',
    '.pp-torso{position:absolute;left:86px;top:196px;width:88px;height:84px;border:3px solid #1E1426;border-radius:18px;background:#9A97AB}',
    '.pp-zona{position:absolute;padding:0;border:3px solid #1E1426;background:#C9C6D6;cursor:pointer;touch-action:manipulation;box-sizing:border-box}',
    '.pp-zona:hover,.pp-zona.is-sobre{background:#E8E4F2}',
    '.pp-zona.is-brilla{animation:pp-pulso .9s ease-in-out infinite;background:#FFF3C4}',
    '.pp-zona.is-no{animation:pp-no .35s ease-in-out}',
    '.pp-zona.is-bien{background:#D8F0C8}',
    '.pp-zona:focus-visible{outline:4px solid #2F9BB8;outline-offset:2px;z-index:5}',
    /* Dos ovalos dentro de la caja de los ojos, y una rayita en la de la boca. Planos, sin pupilas ni sonrisa. */
    '.pp-zona[data-parte=eyes]::before,.pp-zona[data-parte=eyes]::after{content:"";position:absolute;top:18%;width:36%;height:56%;border:3px solid #1E1426;border-radius:50%;background:#F7F4FB;box-sizing:border-box}',
    '.pp-zona[data-parte=eyes]::before{left:9%}.pp-zona[data-parte=eyes]::after{right:9%}',
    '.pp-zona[data-parte=mouth]::before{content:"";position:absolute;left:18px;right:18px;top:15px;height:6px;border-radius:3px;background:#1E1426}',
    '.pp-zona[data-parte=nose]::before{content:"";position:absolute;left:11px;top:11px;width:16px;height:16px;border:3px solid #1E1426;border-radius:50%;box-sizing:border-box}',
    '.pp-puesto{position:absolute;z-index:6;pointer-events:none;animation:pp-aparece .25s ease-out}',
    '@keyframes pp-pulso{0%,100%{box-shadow:0 0 0 0 rgba(242,181,58,.9)}50%{box-shadow:0 0 0 9px rgba(242,181,58,0)}}',
    '@keyframes pp-tambalea{0%,100%{transform:rotate(0)}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}',
    '@keyframes pp-brinca{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}}',
    '@keyframes pp-no{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '@keyframes pp-aparece{from{transform:scale(.3)}to{transform:scale(1)}}',
    '@media (prefers-reduced-motion:reduce){.pp-muneco.is-mal,.pp-muneco.is-bien,.pp-zona.is-no,.pp-puesto,.pp-obj.is-brilla,.pp-zona.is-brilla{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  /* ====================== RETO ====================== */
  function montar(item, ctx) {
    var host = ctx.host, elegido = null, hecho = false, suprimir = false, brillos = [];
    var esDar = item.t === 'dar';

    var zonasHTML = '<div class="pp-torso" aria-hidden="true"></div>' + ZONAS.map(function (z, i) {
      return '<button type="button" class="pp-zona" data-parte="' + z.p + '" data-i="' + i + '" aria-label="' + z.p + '" style="left:' + z.x + 'px;top:' + z.y + 'px;width:' + z.w + 'px;height:' + z.h + 'px;border-radius:' + z.r + '"></button>';
    }).join('');
    var linea = esDar ? '<div class="pp-linea" id="pp-linea" role="group" aria-label="Things on the line">' + item.linea.map(function (id) {
      return '<button type="button" class="pp-obj" data-obj="' + id + '" aria-label="' + OBJ[id].n + '"><span class="pp-ico">' + svgDe(id) + '</span><small>' + OBJ[id].n + '</small></button>';
    }).join('') + '</div>' : '';
    host.innerHTML =
      '<div class="pp-escena" id="pp-escena">' +
        '<p class="rp-consigna" id="pp-consigna">' + esc(item.texto) + '</p>' +
        (esDar ? '' : '<div class="pp-burbuja" id="pp-burb" aria-live="polite">&nbsp;</div>') +
        '<div class="pp-juego">' + linea + '<div class="pp-muneco" id="pp-muneco">' + zonasHTML + '</div></div>' +
      '</div>';
    /* La caja de pista de repaso.js queda DESPUES del juego y, tras un error, la barra fija (que crece con el mensaje) la tapa.
       Se mueve dentro de la zona de juego: a la derecha del muñeco en pantalla ancha, arriba de todo en el telefono
       (ver el CSS: order). colocar() le reserva su espacio en el telefono. */
    var cajaPista = document.querySelector('#rp-caja'), zonaJuego = host.querySelector('.pp-juego');
    if (cajaPista && zonaJuego) zonaJuego.appendChild(cajaPista);
    var mun = $('#pp-muneco'), k = 1;
    var zonasEl = Array.prototype.slice.call(mun.querySelectorAll('.pp-zona')), torso = $('.pp-torso', mun);

    /* El muñeco se escala al alto que queda libre sobre la barra fija (nunca menos de 0,72), pero cada caja de toque
       mide 44 px o mas aunque el dibujo sea mas chico. Con k = 1 las medidas son las de ZONAS. */
    function colocar() {
      var pie = document.querySelector('.rp-pie'), hb = pie ? pie.offsetHeight : 0;
      var margen = parseFloat(mun.style.marginTop || 22);
      var arriba = mun.getBoundingClientRect().top + (window.pageYOffset || 0) - margen;
      var reserva = 46;   /* lo que crece la barra fija con el mensaje (una linea); la caja de pista ya tiene su sitio */
      var libre = (window.innerHeight || 700) - hb - 12 - arriba - 22 - reserva;
      k = Math.max(0.72, Math.min(1, libre / MUN.h));
      mun.setAttribute('data-k', k.toFixed(3));
      mun.style.width = Math.round(MUN.w * k) + 'px'; mun.style.height = Math.round(MUN.h * k) + 'px'; mun.style.marginTop = Math.round(22 * k) + 'px';
      torso.style.cssText = 'left:' + 86 * k + 'px;top:' + 196 * k + 'px;width:' + 88 * k + 'px;height:' + 84 * k + 'px';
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
      Array.prototype.forEach.call(mun.querySelectorAll('.pp-puesto'), function (d) {
        var c = OBJ[d.getAttribute('data-obj')].puestos[+d.getAttribute('data-pi')];
        d.style.left = c.x * k + 'px'; d.style.top = c.y * k + 'px'; d.style.width = c.w * k + 'px'; d.style.height = c.h * k + 'px';
      });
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
        d.innerHTML = svgDe(id);
        mun.appendChild(d);
      });
    }
    function marcar(clase, parte, ms) {
      var zs = zonasDe(parte);
      zs.forEach(function (z) { z.classList.remove(clase); void z.offsetWidth; z.classList.add(clase); });
      setTimeout(function () { zs.forEach(function (z) { z.classList.remove(clase); }); }, ms || 450);
    }
    function sacudir(clase) { mun.classList.remove('is-mal', 'is-bien'); void mun.offsetWidth; mun.classList.add(clase); setTimeout(function () { mun.classList.remove(clase); }, 600); }

    /* ----- peldaños de pista ----- */
    if (esDar) {
      var obj = $('.pp-obj[data-obj="' + item.objeto + '"]', host);
      ctx.peldanos([
        { texto: 'Find the ' + OBJ[item.objeto].n + '.', visual: function () { obj.classList.add('is-brilla'); } },
        { texto: 'It goes on the ' + item.parte + '.', visual: function () { limpiarBrillos(); brillar(zonasDe(item.parte)); } },
        { texto: 'Drag the ' + OBJ[item.objeto].n + ' to the ' + item.parte + '.', visual: function () { obj.classList.add('is-elegido'); brillar(zonasDe(item.parte)); } }
      ]);
      if (item.medio) brillar(zonasDe(item.parte));
    } else {
      ctx.peldanos([
        { texto: 'Which part do you use? Think.' },
        { texto: 'Look at ' + item.donde + '.' },
        { texto: 'Tap the glowing part.', visual: function () { limpiarBrillos(); brillar(zonasDe(item.ok[0])); } }
      ]);
    }

    /* ----- soltar un objeto en una parte (ronda 1) ----- */
    function soltar(id, parte) {
      if (hecho || !esDar) return;
      ctx.accion();
      limpiarBrillos();
      var o = OBJ[id];
      if (id === item.objeto && vale(parte, item.parte)) {
        hecho = true;
        poner(id, item.parte); marcar('is-bien', item.parte, 1200); sacudir('is-bien');
        if (cajaPista) cajaPista.hidden = true;
        var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
        var b = $('.pp-obj[data-obj="' + id + '"]', host); if (b) b.style.visibility = 'hidden';
        Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (x) { x.disabled = true; });
        ctx.listo(item.bien);
        return;
      }
      marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
      if (vale(parte, o.parte)) ctx.mensaje('That fits! But listen: ' + item.voz, 'mal');           /* una pareja buena, pero no la pedida */
      else ctx.fallo('Oops! Not the ' + parte + '. Try again.');
      P.vozEn(item.voz);   /* el objeto elegido sigue elegido: el niño puede tocar enseguida la parte correcta */
    }

    /* ----- tocar una parte (ronda 2) ----- */
    function tocar(parte) {
      if (hecho || esDar) return;
      ctx.accion();
      limpiarBrillos();
      if (item.ok.indexOf(parte) >= 0) {
        hecho = true;
        marcar('is-bien', parte, 1200); sacudir('is-bien');
        var b = $('#pp-burb'); if (b) b.innerHTML = P.estrellaSVG(44);
        if (cajaPista) cajaPista.hidden = true;
        var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
        ctx.listo(item.bien);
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
      if (!ya) { elegido = id; var b = $('.pp-obj[data-obj="' + id + '"]', host); if (b) b.classList.add('is-elegido'); P.sonido('paso'); ctx.accion(); ctx.mensaje('Now tap the part.', ''); }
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

    Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (btn) {
      var id = btn.getAttribute('data-obj');
      btn.addEventListener('pointerdown', function (ev) {
        if (hecho || (ev.button !== undefined && ev.button > 0)) return;
        var x0 = ev.clientX, y0 = ev.clientY, arrastra = false, fan = null;
        function mover(e) {
          if (!arrastra && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
            arrastra = true; btn.classList.add('is-arrastra');
            fan = document.createElement('div'); fan.className = 'pp-fantasma'; fan.innerHTML = svgDe(id); document.body.appendChild(fan);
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
        if (esDar) { if (elegido) soltar(elegido, parte); else ctx.mensaje('Pick a thing from the line first.', ''); }
        else tocar(parte);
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
