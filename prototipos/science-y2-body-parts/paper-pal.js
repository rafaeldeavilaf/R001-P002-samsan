// titulo: Paper Pal
// usa: repaso
/* ============================================================
   BOCETO GRIS — Paper Pal (Science Year 2, Body parts)
   Ficha: docs/temas/science-y2-body-parts.md (secciones 3 y 4).
   Verbo: dar y usar (place, modo destinos). Un muñeco de papel gris, de cabeza lisa;
   cada parte del cuerpo es una caja. Sin arte: cajas y colores planos, emoji del
   sistema como objetos. Nueve partes: head, eyes, ears, mouth, nose, arm, hand,
   leg, feet.
   Ronda 1 «Give it to Paper Pal»: la voz dice el objeto y la parte («Hat. Head.») y el
   niño lleva el objeto de un tendedero a esa parte. Arrastrar (raton o dedo) o tocar el
   objeto y luego la parte. El primer reto es medio resuelto: un solo objeto y la parte
   brilla.
   Ronda 2 «What do I use?»: la voz dice una funcion («See!») y el niño toca la parte que
   la hace; el muñeco la hace. Con la parte equivocada no pasa nada y se ve por qué.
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
  /* Cada objeto va con una sola parte. */
  var OBJ = {
    hat:        { e: '🧢', n: 'hat',        parte: 'head' },
    glasses:    { e: '👓', n: 'glasses',    parte: 'eyes' },
    headphones: { e: '🎧', n: 'headphones', parte: 'ears' },
    apple:      { e: '🍎', n: 'apple',      parte: 'mouth' },
    flower:     { e: '🌸', n: 'flower',     parte: 'nose' },
    pencil:     { e: '✏️', n: 'pencil',     parte: 'hand' },
    trousers:   { e: '👖', n: 'trousers',   parte: 'leg' },
    shoes:      { e: '👟', n: 'shoes',      parte: 'feet' }
  };
  var PARTES = ['head', 'eyes', 'ears', 'mouth', 'nose', 'arm', 'hand', 'leg', 'feet'];

  /* Zonas del muñeco: caja de 200 × 300 px. Una parte puede tener dos cajas (ears, eyes, arm, hand, leg, feet). */
  var ZONAS = [
    { p: 'head',  x: 56,  y: 6,   w: 88, h: 88, r: '50%' },
    { p: 'ears',  x: 36,  y: 34,  w: 22, h: 30, r: '50%' }, { p: 'ears', x: 142, y: 34, w: 22, h: 30, r: '50%' },
    { p: 'eyes',  x: 68,  y: 32,  w: 28, h: 20, r: '50%' }, { p: 'eyes', x: 104, y: 32, w: 28, h: 20, r: '50%' },
    { p: 'nose',  x: 91,  y: 55,  w: 18, h: 18, r: '40%' },
    { p: 'mouth', x: 82,  y: 76,  w: 36, h: 13, r: '999px' },
    { p: 'arm',   x: 34,  y: 104, w: 28, h: 62, r: '14px' }, { p: 'arm', x: 138, y: 104, w: 28, h: 62, r: '14px' },
    { p: 'hand',  x: 32,  y: 170, w: 32, h: 28, r: '50%' },  { p: 'hand', x: 136, y: 170, w: 32, h: 28, r: '50%' },
    { p: 'leg',   x: 72,  y: 192, w: 28, h: 66, r: '12px' }, { p: 'leg', x: 100, y: 192, w: 28, h: 66, r: '12px' },
    { p: 'feet',  x: 60,  y: 262, w: 42, h: 24, r: '50%' },  { p: 'feet', x: 98, y: 262, w: 42, h: 24, r: '50%' }
  ];

  /* Ronda 1: el objeto y la parte. «linea» es lo que cuelga del tendedero. */
  function dar(obj, linea, extra) {
    var o = OBJ[obj], it = { t: 'dar', objeto: obj, parte: o.parte, linea: linea,
      texto: cap(o.n) + '. ' + cap(o.parte) + '.', voz: o.n + '. ' + o.parte + '.',
      bien: 'The ' + o.n + (o.n.slice(-1) === 's' ? ' go' : ' goes') + ' on the ' + o.parte + '.' };
    for (var k in (extra || {})) it[k] = extra[k];
    return it;
  }
  /* Ronda 2: la funcion y la parte (o partes) que la hacen. */
  function usar(voz, ok, donde, bien, emoji) {
    return { t: 'usar', texto: voz, voz: voz, ok: ok, parte: ok[0], donde: donde, bien: bien, emoji: emoji };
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
      usar('See!',  ['eyes'],  'the face', 'We see with our eyes.',   '👀'),
      usar('Hear!', ['ears'],  'the face', 'We hear with our ears.',  '🔊'),
      usar('Smell!', ['nose'], 'the face', 'We smell with our nose.', '🌸'),
      usar('Eat!',  ['mouth'], 'the face', 'We eat with our mouth.',  '🍎'),
      usar('Hold!', ['hand'],  'the arm',  'We hold with our hand.',   '✏️'),
      usar('Reach up!', ['arm'], 'the arm', 'We reach up with our arm.', '🙌'),
      usar('Kick!', ['leg', 'feet'], 'the legs', 'We kick with our leg and foot.', '⚽'),
      usar('Step in the puddle!', ['feet'], 'the legs', 'We step with our feet.', '💦')
    ] }
  ];
  /* Para las pruebas: la solucion declarada de cada reto. */
  window.SAMSAN_PAPERPAL = { rondas: RONDAS, objetos: OBJ, partes: PARTES, zonas: ZONAS };

  /* ====================== ESTILOS ====================== */
  var css = document.createElement('style');
  css.textContent = [
    '.pp-linea{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;min-height:96px;margin:8px 0 6px;padding:10px 8px 6px;border-top:6px solid #8A6A1E;border-radius:4px}',
    '.pp-obj{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-width:84px;min-height:84px;padding:4px 8px;border:3px solid #1E1426;border-radius:12px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:grab;touch-action:none;box-shadow:0 4px 0 #1E1426;user-select:none}',
    '.pp-obj span{font-size:2.4rem;line-height:1.1;pointer-events:none}',
    '.pp-obj small{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.pp-obj.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 8px 0 #1E1426,0 0 0 4px #F2B53A}',
    '.pp-obj.is-arrastra{opacity:.35}',
    '.pp-obj.is-brilla{animation:pp-pulso .9s ease-in-out infinite}',
    '.pp-obj:focus-visible{outline:4px solid #2F9BB8;outline-offset:3px}',
    '.pp-fantasma{position:fixed;z-index:60;transform:translate(-50%,-50%);font-size:3rem;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))}',
    '.pp-escena{display:flex;flex-direction:column;align-items:center}',
    /* Pantalla ancha: el tendedero al lado del muñeco, para que los pies queden a la vista. Telefono: arriba. */
    '.pp-juego{display:flex;flex-direction:column;align-items:center;width:100%}',
    '@media (min-width:700px){.pp-juego{flex-direction:row;align-items:flex-start;justify-content:center;gap:28px}.pp-linea{flex-direction:column;flex-wrap:nowrap;min-height:0;margin:6px 0;padding:6px 10px;border-top:0;border-left:6px solid #8A6A1E}}',
    '@media (max-height:500px) and (orientation:landscape){.pp-muneco{zoom:.7}.pp-obj{min-height:64px}}',
    '.pp-burbuja{min-height:52px;margin:0;font-size:2.4rem;text-align:center}',
    '.pp-muneco{position:relative;width:200px;height:296px;margin:6px auto 4px}',
    '.pp-muneco.is-mal{animation:pp-tambalea .5s ease-in-out}',
    '.pp-muneco.is-bien{animation:pp-brinca .5s ease-out}',
    '.pp-torso{position:absolute;left:66px;top:98px;width:68px;height:96px;border:3px solid #1E1426;border-radius:16px;background:#9A97AB}',
    '.pp-zona{position:absolute;padding:0;border:3px solid #1E1426;background:#C9C6D6;cursor:pointer;touch-action:manipulation}',
    '.pp-zona:hover,.pp-zona.is-sobre{background:#E8E4F2}',
    '.pp-zona.is-brilla{animation:pp-pulso .9s ease-in-out infinite;background:#FFF3C4}',
    '.pp-zona.is-no{animation:pp-no .35s ease-in-out}',
    '.pp-zona.is-bien{background:#D8F0C8}',
    '.pp-zona:focus-visible{outline:4px solid #2F9BB8;outline-offset:2px;z-index:5}',
    '.pp-puesto{position:absolute;z-index:6;transform:translate(-50%,-50%);font-size:2.2rem;line-height:1;pointer-events:none;filter:drop-shadow(0 0 1px #1E1426) drop-shadow(0 0 1px #1E1426);animation:pp-aparece .25s ease-out}',
    '@keyframes pp-pulso{0%,100%{box-shadow:0 0 0 0 rgba(242,181,58,.9)}50%{box-shadow:0 0 0 9px rgba(242,181,58,0)}}',
    '@keyframes pp-tambalea{0%,100%{transform:rotate(0)}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}',
    '@keyframes pp-brinca{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}}',
    '@keyframes pp-no{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '@keyframes pp-aparece{from{transform:translate(-50%,-50%) scale(.3)}to{transform:translate(-50%,-50%) scale(1)}}',
    '@media (prefers-reduced-motion:reduce){.pp-muneco.is-mal,.pp-muneco.is-bien,.pp-zona.is-no,.pp-puesto,.pp-obj.is-brilla,.pp-zona.is-brilla{animation:none}}',
    '@media (max-width:420px){.pp-obj{min-width:72px;min-height:76px}.pp-obj span{font-size:2rem}}'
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
      return '<button type="button" class="pp-obj" data-obj="' + id + '" aria-label="' + OBJ[id].n + '"><span>' + OBJ[id].e + '</span><small>' + OBJ[id].n + '</small></button>';
    }).join('') + '</div>' : '';
    host.innerHTML =
      '<div class="pp-escena" id="pp-escena">' +
        '<p class="rp-consigna" id="pp-consigna">' + esc(item.texto) + '</p>' +
        (esDar ? '' : '<div class="pp-burbuja" id="pp-burb" aria-live="polite">&nbsp;</div>') +
        '<div class="pp-juego">' + linea + '<div class="pp-muneco" id="pp-muneco">' + zonasHTML + '</div></div>' +
      '</div>';
    var mun = $('#pp-muneco');

    function zonasDe(parte) { return Array.prototype.filter.call(mun.querySelectorAll('.pp-zona'), function (z) { return z.getAttribute('data-parte') === parte; }); }
    function limpiarBrillos() { brillos.forEach(function (e) { e.classList.remove('is-brilla'); }); brillos = []; }
    function brillar(els) { els.forEach(function (e) { e.classList.add('is-brilla'); brillos.push(e); }); }
    function centro(parte) {
      var zs = ZONAS.filter(function (z) { return z.p === parte; }), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      zs.forEach(function (z) { x0 = Math.min(x0, z.x); y0 = Math.min(y0, z.y); x1 = Math.max(x1, z.x + z.w); y1 = Math.max(y1, z.y + z.h); });
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    }
    /* Donde se posa el objeto: el sombrero arriba de la cabeza, los audífonos a la altura de las orejas, el lápiz en una sola mano,
       un zapato en cada pie; el resto, en el centro de la parte. */
    function anclas(parte) {
      var zs = ZONAS.filter(function (q) { return q.p === parte; });
      function c(z) { return { x: z.x + z.w / 2, y: z.y + z.h / 2 }; }
      if (parte === 'head') return [{ x: 100, y: 8 }];
      if (parte === 'ears') return [{ x: 100, y: 44 }];
      if (parte === 'hand' || parte === 'arm') return [c(zs[0])];
      if (parte === 'feet') return zs.map(c);
      return [centro(parte)];
    }
    var TAM = { hat: '3.2rem', glasses: '3.2rem', headphones: '5.2rem', apple: '1.7rem', flower: '1.8rem', pencil: '2.6rem', trousers: '4rem', shoes: '2.2rem' };
    function poner(id, parte) {
      anclas(parte).forEach(function (c) {
        var d = document.createElement('i');
        d.className = 'pp-puesto'; d.textContent = OBJ[id].e; d.style.left = c.x + 'px'; d.style.top = c.y + 'px'; d.style.fontSize = TAM[id] || '2.2rem';
        d.setAttribute('data-puesto', parte);
        mun.appendChild(d);
      });
    }
    function marcar(clase, parte, ms) {
      var zs = zonasDe(parte);
      zs.forEach(function (z) { z.classList.remove(clase); void z.offsetWidth; z.classList.add(clase); });
      setTimeout(function () { zs.forEach(function (z) { z.classList.remove(clase); }); }, ms || 450);
    }
    function sacudir(clase) { mun.classList.remove('is-mal', 'is-bien'); void mun.offsetWidth; mun.classList.add(clase); setTimeout(function () { mun.classList.remove(clase); }, 600); }
    function nombreDe(parte) { return parte; }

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
      if (id === item.objeto && parte === item.parte) {
        hecho = true;
        poner(id, parte); marcar('is-bien', parte, 1200); sacudir('is-bien');
        var b = $('.pp-obj[data-obj="' + id + '"]', host); if (b) b.style.visibility = 'hidden';
        Array.prototype.forEach.call(host.querySelectorAll('.pp-obj'), function (x) { x.disabled = true; });
        ctx.listo(item.bien);
        return;
      }
      marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
      if (o.parte === parte) ctx.mensaje('That fits! But listen: ' + item.voz, 'mal');           /* una pareja buena, pero no la pedida */
      else ctx.fallo('Oops! The ' + o.n + (o.n.slice(-1) === 's' ? ' do not' : ' does not') + ' go on the ' + nombreDe(parte) + '. Try again.');
      deseleccionar();
      P.vozEn(item.voz);
    }

    /* ----- tocar una parte (ronda 2) ----- */
    function tocar(parte) {
      if (hecho || esDar) return;
      ctx.accion();
      limpiarBrillos();
      if (item.ok.indexOf(parte) >= 0) {
        hecho = true;
        marcar('is-bien', parte, 1200); sacudir('is-bien');
        var b = $('#pp-burb'); if (b) b.textContent = item.emoji;
        ctx.listo(item.bien);
      } else {
        marcar('is-no', parte, 400); sacudir('is-mal'); P.sonido('mal');
        ctx.fallo('Oops! Not the ' + nombreDe(parte) + '. Try again.');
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
            fan = document.createElement('div'); fan.className = 'pp-fantasma'; fan.textContent = OBJ[id].e; document.body.appendChild(fan);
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
          if (z) soltar(id, z.getAttribute('data-parte'));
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

    return { destruir: function () { limpiarSobre(); host.innerHTML = ''; } };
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
