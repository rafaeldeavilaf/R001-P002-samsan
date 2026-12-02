/* Página de banco de assets/papel/interfaz.js: una hoja con todos los componentes y sus estados sobre un tablero kraft.
   Se arma con banco.pagina('interfaz', { modulos: ['papel.js', 'piezas.js', 'reloj.js', 'escena.js', 'interfaz.js'], guion: 'tools/papel/demo_interfaz.js' })
   y se mira con tools/papel/captura.py en pc y celular, con --auditar. Con escena.js los globos van sobre la escena de verdad,
   y un guion de una línea, `() => window.__demoInterfaz.medir()`, devuelve si caben, si tapan su pieza y si roban el toque.
   Los textos de aquí son de ejemplo: el motor no trae ninguno. */
(function () {
  var PP = window.SAMSAN_PAPEL, UI = PP.ui, Cat = PP.catalogo, banco = document.getElementById('banco');
  banco.style.maxWidth = '1340px';

  var st = document.createElement('style');
  st.textContent = [
    'body{background:#7D6040}',
    '.d-cabeza{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin:0 0 22px}',
    '.d-rejilla{display:grid;grid-template-columns:minmax(0,1fr);gap:30px 30px;align-items:start}',
    '@media (min-width:900px){.d-rejilla{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr)}}',
    '.d-col{display:grid;grid-template-columns:minmax(0,1fr);gap:30px;min-width:0}',
    '.d-fila{display:flex;flex-wrap:wrap;align-items:center;gap:14px 16px;margin:0 0 16px}',
    '.d-fila:last-child{margin-bottom:0}',
    '.d-nota{margin:0 0 8px;font-size:16px;font-weight:800;color:#5E4E3E}',
    '.d-iconos{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:14px 6px;margin:0;padding:0;list-style:none}',
    '.d-iconos li{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:16px;font-weight:700;text-align:center}',
    '.d-escena{position:relative;width:100%;max-width:420px;margin:0 auto}',
    '.d-escena canvas{display:block;width:100%;height:auto;border-radius:3px}'
  ].join('\n');
  document.head.appendChild(st);

  function el(etq, clase, padre, texto) {
    var e = document.createElement(etq);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }
  function fila(padre, nota, cosas) {
    if (nota) el('p', 'd-nota', padre, nota);
    var f = el('div', 'd-fila', padre);
    cosas.forEach(function (c) { f.appendChild(c); });
    return f;
  }
  /* Los cinco estados de un botón, fijados con sus clases para verlos todos a la vez. */
  function estados(o) {
    function uno(texto, clase, apagado) {
      var b = UI.boton({ texto: texto, primario: o.primario, chico: o.chico, icono: o.icono, apagado: apagado });
      if (clase) b.classList.add(clase);
      return b;
    }
    return [uno('Rest'), uno('Hover', 'is-encima'), uno('Pressed', 'is-pulsado'), uno('Focus', 'is-foco'), uno('Off', '', true)];
  }

  var tablero = UI.tablero();
  banco.appendChild(tablero);

  /* ----- Cabecera sobre el cartón: rótulo, gemas y pasos ----- */
  var cabeza = el('div', 'd-cabeza', tablero);
  cabeza.appendChild(UI.rotulo('PAPER UI KIT'));
  var gemas = UI.gemas({ n: 3, nombre: 'Gems' });
  cabeza.appendChild(gemas);
  var pasos = UI.pasos({ total: 6, hecho: 2, nombre: 'Step' });
  cabeza.appendChild(pasos);

  var rejilla = el('div', 'd-rejilla', tablero);

  /* ----- Columna 1: botones y sus estados ----- */
  var cuerpoB = el('div');
  fila(cuerpoB, 'Main button', estados({ primario: true }));
  fila(cuerpoB, 'Button', estados({}));
  fila(cuerpoB, 'Small button', estados({ chico: true }));
  fila(cuerpoB, 'With paper icons', [
    UI.boton({ texto: 'Next', icono: 'flecha', iconoAlFinal: true, primario: true }),
    UI.boton({ texto: 'Listen', icono: 'sonido' }),
    UI.boton({ texto: 'Hint', icono: 'pista' }),
    UI.boton({ texto: 'Again', icono: 'repetir', chico: true }),
    UI.boton({ texto: 'Back', icono: 'flecha-izq', chico: true, apagado: true })
  ]);
  fila(cuerpoB, 'Icon only (with an accessible name)', [
    UI.boton({ icono: 'menu', nombre: 'Menu' }),
    UI.boton({ icono: 'casa', nombre: 'Home' }),
    UI.boton({ icono: 'sonido', nombre: 'Listen again', primario: true }),
    UI.boton({ icono: 'cerrar', nombre: 'Close', chico: true }),
    UI.boton({ icono: 'lupa', nombre: 'Look closer', chico: true })
  ]);
  rejilla.appendChild(UI.panel({ titulo: 'Buttons', contenido: cuerpoB }));

  /* ----- Columna 2: íconos, y contadores ----- */
  var col2 = el('div', 'd-col', rejilla);
  var lista = el('ul', 'd-iconos');
  UI.iconos.forEach(function (n) {
    var li = el('li', '', lista);
    li.appendChild(UI.icono(n, 44));
    el('span', '', li, n);
  });
  var tamanos = el('div', 'd-fila');
  [20, 28, 44, 72].forEach(function (px) { tamanos.appendChild(UI.icono('gema', px)); tamanos.appendChild(UI.icono('estrella', px)); });
  var cuerpoI = el('div');
  cuerpoI.appendChild(lista);
  el('p', 'd-nota', cuerpoI, 'Sizes 20, 28, 44 and 72').style.marginTop = '16px';
  cuerpoI.appendChild(tamanos);
  col2.appendChild(UI.panel({ titulo: 'Paper icons', contenido: cuerpoI, cinta: 'arriba' }));

  var cuerpoC = el('div');
  var gemas2 = UI.gemas({ n: 12, nombre: 'Gems' });
  fila(cuerpoC, 'Gems (one per finished stretch)', [gemas2, UI.boton({ texto: 'Add one', chico: true, alPulsar: function () { gemas2.pon(gemas2.n + 1); gemas.pon(gemas.n + 1); } })]);
  var pasos2 = UI.pasos({ total: 5, hecho: 3, nombre: 'Step' });
  fila(cuerpoC, 'Steps (dots, never a score)', [pasos2, UI.boton({ texto: 'Next step', chico: true, alPulsar: function () { pasos2.pon(pasos2.hecho >= pasos2.total ? 0 : pasos2.hecho + 1); } })]);
  fila(cuerpoC, 'Labels', [UI.rotulo('LEVEL 2'), UI.rotulo('Sort by size')]);
  col2.appendChild(UI.panel({ titulo: 'Counters', contenido: cuerpoC, cinta: false }));

  /* ----- Columna 3: tarjetas y globos sobre una escena ----- */
  var col3 = el('div', 'd-col', rejilla);
  function carta(icono, texto, extra) {
    var o = { contenido: [UI.icono(icono, 40), el('span', '', null, texto)] }, k;
    for (k in extra) o[k] = extra[k];
    return UI.tarjeta(o);
  }
  function alternar(e, t) { t.elegir(!t.elegida); }
  var cuerpoT = el('div');
  var cartaFija = carta('bien', 'Chosen, off', { alPulsar: alternar, elegida: true, apagado: true });
  fila(cuerpoT, 'Cards: plain, tappable, chosen, off', [
    carta('estrella', 'Plain'),
    carta('casa', 'Tap me', { alPulsar: alternar }),
    carta('bien', 'Chosen', { alPulsar: alternar, elegida: true }),
    carta('lupa', 'Off', { alPulsar: alternar, apagado: true }),
    cartaFija
  ]);
  col3.appendChild(UI.panel({ titulo: 'Cards', contenido: cuerpoT }));

  /* ----- Globos: sobre la escena de verdad si escena.js está en la página; si no, sobre una de mentira ----- */
  var caja = el('div', 'd-escena'), cuerpoG = el('div'), hola = null, medirGlobos = null;
  cuerpoG.appendChild(caja);
  col3.appendChild(UI.panel({ titulo: 'Speech bubbles', contenido: cuerpoG, cinta: 'arriba' }));
  var E = typeof PP.escena === 'function' ? PP.escena(caja, { ancho: 800, alto: 450, fondo: { color: '#BFD9E6' }, nombre: 'Village' }) : null;
  if (E && Cat) {
    /* Piezas pegadas a los cuatro bordes: ahí es donde un globo puede salirse de la escena. */
    var puestos = {};
    var pon = function (id, pieza, x, y, nombre, escala) {
      if (!Cat[pieza]) return null;
      return (puestos[id] = E.nodo({ id: id, pieza: Cat[pieza](), x: x, y: y, escala: escala || 1, toque: true, nombre: nombre }));
    };
    E.nodo({ id: 'pasto', pieza: PP.pieza({ forma: PP.formas.rect(900, 150), color: '#8FBF6A', altura: 1, semilla: 5 }), x: 400, y: 425, z: -1 });
    pon('casa', 'casa', 80, 340, 'House', 1.4); pon('arbol', 'arbol', 735, 330, 'Tree', 1.4); pon('nube', 'nube', 570, 56, 'Cloud', 1.3);
    pon('arbusto', 'arbusto', 400, 404, 'Bush', 1.3); pon('flor', 'flor', 400, 262, 'Flower', 1.3); pon('sol', 'sol', 60, 60, 'Sun');
    E.dibujarYa();
    if (puestos.casa) hola = UI.globo(E, puestos.casa, { texto: 'Hello!', lado: 'arriba' });    /* cabe arriba, corrido a la derecha: el pico sigue sobre la casa */
    if (puestos.arbol) UI.globo(E, puestos.arbol, { texto: 'A tree', lado: 'derecha' });        /* no cabe a la derecha: pasa al otro lado */
    if (puestos.nube) UI.globo(E, puestos.nube, { texto: 'A cloud', lado: 'arriba' });         /* no cabe arriba: baja */

    /* Lo que mide el verificador: un globo de frase larga en cada pieza y por cada lado. Debe caber en la escena,
       no cruzar la caja de su pieza y no hacer que la página se desborde. Y un globo nunca le quita el toque a lo de abajo. */
    medirGlobos = function () {
      var larga = 'Look at this one, it is very far away from here', media = 'Tap the one that is bigger', fallas = [], casos = 0, raiz = document.documentElement;
      var marco = E.el.getBoundingClientRect(), ids = Object.keys(puestos), lados = ['arriba', 'abajo', 'izquierda', 'derecha'];
      function cajaDe(n) {
        var c = n.caja(), a = E.aPantalla(c.x, c.y, n.capa), b = E.aPantalla(c.x + c.w, c.y + c.h, n.capa);
        return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
      }
      ids.forEach(function (id) {
        lados.forEach(function (lado) {
          /* La frase larga no cabe junto a una pieza del centro en la escena de un teléfono sin taparla: ahí se mide con la mediana. */
          (id === 'flor' ? [media, 'Hi'] : [larga, media, 'Hi']).forEach(function (texto) {
            var gl = UI.globo(E, puestos[id], { texto: texto, lado: lado }), r = gl.querySelector('.pp-ui-globo__hoja').getBoundingClientRect(), c = cajaDe(puestos[id]);
            var pico = gl.querySelector('.pp-ui-globo__pico').getBoundingClientRect(), px = (pico.left + pico.right) / 2, py = (pico.top + pico.bottom) / 2;
            var donde = id + ' ' + lado + (texto === larga ? ' larga' : texto === media ? ' mediana' : ' corta') + ' -> ' + gl.lado;
            casos++;
            if (r.left < marco.left - 0.5 || r.right > marco.right + 0.5 || r.top < marco.top - 0.5 || r.bottom > marco.bottom + 0.5)
              fallas.push(donde + ': se sale de la escena ' + [r.left - marco.left, r.top - marco.top, r.right - marco.left, r.bottom - marco.top].map(Math.round).join(','));
            if (r.left < c.x1 - 1 && r.right > c.x0 + 1 && r.top < c.y1 - 1 && r.bottom > c.y0 + 1) fallas.push(donde + ': tapa su pieza');
            if (raiz.scrollWidth > raiz.clientWidth) fallas.push(donde + ': la página se desborda ' + (raiz.scrollWidth - raiz.clientWidth) + ' px');
            /* El pico apunta a la pieza: su centro queda frente a la caja de la pieza, con 12 px de holgura. */
            if ((gl.lado === 'arriba' || gl.lado === 'abajo') ? (px < c.x0 - 12 || px > c.x1 + 12) : (py < c.y0 - 12 || py > c.y1 + 12)) fallas.push(donde + ': el pico no apunta a la pieza');
            gl.quitar();
          });
        });
      });
      /* Toque bajo un globo: el del arbusto cae sobre la flor; en el centro de la flor manda su botón del espejo. */
      var bajo = null, tapa = false;
      if (puestos.arbusto && puestos.flor) {
        var g2 = UI.globo(E, puestos.arbusto, { texto: larga, lado: 'arriba' });
        E.dibujarYa();
        caja.scrollIntoView({ block: 'center' });
        var rb = puestos.flor.el.getBoundingClientRect(), rg = g2.querySelector('.pp-ui-globo__hoja').getBoundingClientRect();
        var cx = (rb.left + rb.right) / 2, cy = (rb.top + rb.bottom) / 2, quien = document.elementFromPoint(cx, cy);
        tapa = cx > rg.left && cx < rg.right && cy > rg.top && cy < rg.bottom;
        bajo = quien ? quien.tagName + '.' + quien.className + (quien.getAttribute('data-nodo') ? '#' + quien.getAttribute('data-nodo') : '') : null;
        if (!tapa) fallas.push('toque: el globo no llegó a tapar la flor, la prueba no prueba nada');
        if (!quien || quien !== puestos.flor.el) fallas.push('toque: bajo el globo responde ' + bajo + ' y no el botón de la flor');
        g2.quitar();
      }
      var sombra = window.getComputedStyle(cartaFija).boxShadow;
      if (!sombra || sombra === 'none') fallas.push('tarjeta elegida y apagada: perdió su marco');
      /* Una pieza que se quita se lleva su globo, en el cuadro siguiente del reloj: por eso el resultado llega después de dos cuadros. */
      var temp = E.nodo({ pieza: Cat.flor(), x: 200, y: 200 }), g3 = UI.globo(E, temp, { texto: 'Bye' });
      temp.quitar();
      return new Promise(function (listo) {
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          if (g3.parentNode || g3.anclado) fallas.push('huérfano: el globo sigue en la escena tras quitar su pieza');
          listo({ casos: casos, fallas: fallas, bajoElGlobo: bajo, globoTapaFlor: tapa, marcoElegidaApagada: sombra, desborde: raiz.scrollWidth - raiz.clientWidth, anchoEscena: Math.round(marco.width) });
        }); });
      });
    };
  } else {
    /* Una escena de mentira: un lienzo con piezas del catálogo y un ancla que pone el globo en su punto. */
    var AN = 360, AL = 300, dpr = PP.dpr();
    var lz = el('canvas', '', caja);
    lz.width = AN * dpr; lz.height = AL * dpr;
    var g = lz.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var fondo = PP.tablero(AN, AL, { color: '#BFD9E6' });
    if (fondo) g.drawImage(fondo.lienzo, 0, 0, AN, AL);
    var pasto = PP.pieza({ forma: PP.formas.rect(AN + 60, 120), color: '#8FBF6A', altura: 1, semilla: 5 });
    PP.dibujar(g, pasto, AN / 2, AL - 8);
    var pieza = function (nombre, x, y, escala) {
      if (!Cat || !Cat[nombre]) return;
      g.save(); g.translate(x, y); g.scale(escala, escala); Cat[nombre]().dibujar(g, 0, 0); g.restore();
    };
    pieza('nube', 70, 52, 0.9); pieza('casa', 104, 200, 1); pieza('arbol', 300, 186, 1); pieza('arbusto', 204, 224, 1);
    /* Hace lo mismo que E.ancla de escena.js: deja en el punto el borde del elemento que mira al nodo, con transform. */
    var Ef = { ancla: function (n, e, op) {
      var ax = op.lado === 'izquierda' ? 1 : op.lado === 'derecha' ? 0 : 0.5, ay = op.lado === 'arriba' ? 1 : op.lado === 'abajo' ? 0 : 0.5;
      caja.appendChild(e);
      e.style.left = (n.x / AN * 100) + '%'; e.style.top = (n.y / AL * 100) + '%';
      e.style.transform = 'translate(' + (-ax * 100) + '%,' + (-ay * 100) + '%)';
      return function () { if (e.parentNode === caja) caja.removeChild(e); };
    } };
    hola = UI.globo(Ef, { x: 104, y: 152 }, { texto: 'Welcome home!', lado: 'arriba' });
    UI.globo(Ef, { x: 110, y: 50 }, { texto: 'A cloud', lado: 'derecha' });
    UI.globo(Ef, { x: 272, y: 178 }, { texto: 'A tree', lado: 'izquierda' });
    UI.globo(Ef, { x: 204, y: 242 }, { texto: 'A bush', lado: 'abajo' });
  }
  var frases = ['Hello!', 'Tap a card to choose it and then press the big button', 'Well done'], cual = 0;
  var suelto = UI.globo(null, null, { texto: 'A loose bubble, with no scene', lado: 'derecha' });
  var filaG = fila(cuerpoG, '', [UI.boton({ texto: 'Say more', chico: true, icono: 'sonido', alPulsar: function () { cual = (cual + 1) % frases.length; if (hola) hola.pon(frases[cual]); } }), suelto]);
  filaG.style.marginTop = '26px';
  /* Para tools/papel/captura.py --guion: `() => window.__demoInterfaz.medir()` devuelve las medidas de los globos. */
  window.__demoInterfaz = { medir: function () { return medirGlobos ? medirGlobos() : { sinEscena: true }; }, escena: E };

  /* ----- Barra fija abajo ----- */
  var barra = UI.barra({ nombre: 'Actions', botones: [
    { icono: 'menu', nombre: 'Menu', chico: true },
    { texto: 'Hint', icono: 'pista', chico: true },
    { texto: 'Check', icono: 'bien', primario: true }
  ] });
  document.body.appendChild(barra);
  banco.style.paddingBottom = (barra.offsetHeight + 20) + 'px';
})();
