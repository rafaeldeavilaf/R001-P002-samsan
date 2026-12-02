// usa: motor-papel
// titulo: Sala del motor de papel
/* ============================================================
   SALA DE DEMOSTRACIÓN DEL MOTOR DE PAPEL (prototipos/maths-papel/sala.js)
   Para que Rafael juzgue en 5 minutos, en el computador y en el celular,
   si el motor «se siente como papel». Es también el ejemplo vivo de cómo
   se usa cada módulo de assets/papel/ (contrato en docs/motor-papel.md).

   Una portada con una prueba corta (dos figuras y sus sombras) y una
   tarjeta por sala:
     tomar      PP.entrada: levantar, arrastrar, imán, «no» sin castigo, teclado
     titeres    PP.titeres.muneco y PP.titeres.simple: poses, ciclos y gestos
     diorama    PP.dioramas.aldea: profundidad, paseo y mirada con el ratón
     particulas PP.particulas: confeti, brillo, recortes y lluvia
     interfaz   PP.ui: botón, hoja, globo, gemas, pasos y tarjeta
     calidad    PP.calidad: el nivel, fijarlo a mano y el movimiento reducido
     junto      todo a la vez: un picnic de 30 a 60 segundos que no cuenta errores
   Cada sala libera lo suyo al salir (escena, entrada, títeres, diorama,
   partículas, globos, suscripciones): ver limpiar() de cada una.

   Se arma como boceto (python tools/build.py --boceto maths-papel/sala, que
   escribe _local/proto-maths-papel-sala.html) y también como página de banco
   (tools/papel/banco.js): se monta en #proto, en #banco o en el body.
   Sin requestAnimationFrame, setTimeout ni setInterval: todo con PP.reloj y PP.anim.

   GANCHO para los verificadores: window.__demoSala
     ir(sala)        -> monta esa sala ('portada', 'tomar', ...) y devuelve su ficha
     secciones       -> los nombres de las salas
     estado()        -> sala actual, fase del picnic, gemas, memoria, suscritos del reloj
     medir(o)        -> Promise de { fallas: [...], ... }: entra y sale 10 veces de cada sala
                        (memoria de piezas, suscritos de PP.reloj, losas de diorama y animaciones
                        no deben crecer) y juega el picnic entero solo con teclado (o.fase: 'reducido'
                        exige además que PP.ajustes.movimiento sea false). Vuelve a la portada.
     fps(ms)         -> Promise de { fpsP5, cuadros, ... }: arrastra una comida en círculos en «Todo junto»
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  var raiz = document.getElementById('proto') || document.getElementById('banco') || document.body;
  if (!PP || !PP.ui || !PP.anim) {
    var falta = document.createElement('p');
    falta.textContent = 'Esta página necesita el motor de papel.';
    raiz.appendChild(falta);
    return;
  }
  var UI = PP.ui, C = PP.catalogo, A = PP.anim;
  document.documentElement.lang = 'es';

  /* ================= Estilos propios (texto siempre en tinta sobre kraft o sobre hoja clara) ================= */
  var css = document.createElement('style');
  css.id = 'sala-css';
  css.textContent = [
    '.sala{max-width:1180px;margin:0 auto;color:#3A2A1C}',
    '.sala .pp-ui-tablero{padding:12px 14px 14px}',
    '.sala-cab{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:0 0 6px}',
    '.sala-cab h2{margin:0;font-size:1.3rem;line-height:1.2;font-weight:900;color:#3A2A1C;flex:1 1 auto;min-width:0;outline:none}',
    '.sala-cab .pp-ui-gemas{flex:0 0 auto}',
    '.sala-frase{margin:0 0 8px;font-size:1rem;line-height:1.35;font-weight:700;color:#3A2A1C;min-height:1.35em}',
    '.sala-lienzo{margin:0 auto;width:100%;max-width:100%}',
    '.sala-ctrl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}',
    '.sala-ctrl .pp-ui-boton--chico{padding-left:14px;padding-right:14px}',
    /* El hueco entre tarjetas deja sitio al anillo de foco del motor (contorno a 3 px y aro a 9 px por fuera). */
    '.sala-menu{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px 18px;margin-top:12px}',
    '.sala-menu .pp-ui-tarjeta{width:100%;text-align:left}',
    '.sala-t{display:flex;align-items:center;gap:12px;width:100%}',
    '.sala-t canvas,.sala-t .sala-t-hueco{flex:0 0 52px;width:52px;height:52px}',
    '.sala-t b{display:block;font-size:1.05rem;font-weight:900;color:#3A2A1C}',
    '.sala-t span{display:block;font-size:.92rem;font-weight:700;color:#3A2A1C;line-height:1.25}',
    '.sala-ui{display:grid;grid-template-columns:1fr 1fr;gap:14px 10px;margin-top:16px}',
    '.sala-ui .sala-ancho{grid-column:1 / -1}',
    '.sala-ui .pp-ui-panel{padding:18px 14px 14px}',
    '.sala-globo{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}',
    '.sala-globo > div:first-child{flex:0 0 auto;display:flex;flex-direction:column;gap:8px}',
    '.sala-globo > div:last-child{flex:1 1 300px;min-width:0;max-width:460px}',
    '.sala-calidad{margin:12px 0 0}',
    '.sala-calidad .pp-ui-panel{padding:14px 14px 10px}',
    '.sala-ctrl b.sala-et{align-self:center;font-size:1rem;font-weight:900}',
    '.sala-ui .pp-ui-panel__titulo{font-size:1.05rem;margin:0 0 8px}',
    '.sala-fila{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 8px}',
    '.sala-fila:last-child{margin-bottom:0}',
    '.sala-datos{margin:0;padding:0;list-style:none;font-size:.95rem;font-weight:700;line-height:1.5;color:#3A2A1C}',
    '.sala-ver-toque .pp-espejo__b{background:rgba(30,20,38,.14);outline:2px dashed #1E1426;outline-offset:-2px}',
    '@media (max-width:620px){',
    /* En el teléfono la cabecera de la página se come un cuarto de la pantalla: la sala trae su propio título. */
    '  .k-pagina > header{display:none}',
    '  .sala .pp-ui-tablero{padding:10px 8px 10px}',
    '  .sala-globo > div:first-child{flex-direction:row}',
    '  .sala-datos{font-size:.88rem;line-height:1.4}',
    '  .sala-cab h2{font-size:1.1rem}',
    '  .sala-frase{font-size:.95rem;margin-bottom:6px}',
    '  .sala-menu{grid-template-columns:1fr 1fr;gap:8px}',
    '  .sala-menu .pp-ui-tarjeta{padding:8px 8px}',
    '  .sala-t{gap:8px}',
    '  .sala-t canvas,.sala-t .sala-t-hueco{flex-basis:40px;width:40px;height:40px}',
    '  .sala-t b{font-size:.95rem}',
    '  .sala-t span{display:none}',
    '  .sala-ui{grid-template-columns:1fr;gap:8px}',
    '  .sala-ui .pp-ui-panel{padding:14px 10px 10px}',
    '  .sala-ctrl{gap:6px;margin-top:8px}',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, clase, padre, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }
  function angosto() { return (raiz.clientWidth || window.innerWidth || 1000) < 620; }
  /* Una espera del motor (corre con PP.reloj y respeta las pruebas), como promesa. */
  function esperar(ms) { return new Promise(function (r) { A.espera(ms).luego(function () { r(); }); }); }
  /* Un toque del lado de cada sala: lo que llega después de salir no hace nada. */
  function guardia(S) { return function (fn) { return function () { if (S.vivo) return fn.apply(this, arguments); }; }; }

  var hoja = el('div', 'sala', raiz);
  var tablero = UI.tablero();
  hoja.appendChild(tablero);
  var actual = null;

  /* ================= Piezas propias, hechas una vez con el núcleo ================= */
  function elipse(rx, ry, n) {
    var p = [], k;
    for (k = 0; k < (n || 36); k++) p.push([rx * Math.cos(k * Math.PI * 2 / (n || 36)), ry * Math.sin(k * Math.PI * 2 / (n || 36))]);
    return p;
  }
  /* Plato de papel: una elipse crema con su borde marcado. */
  function plato(r) {
    return PP.pieza({ forma: elipse(r, r * 0.78), color: '#FFFDF4', altura: 1, grosor: 2, semilla: 41, clave: 'sala-plato-' + r,
      encima: function (g) { g.strokeStyle = 'rgba(150,120,80,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, r * 0.7, r * 0.55, 0, 0, Math.PI * 2); g.stroke(); } });
  }
  /* Mantel de cuadros (el patrón va pintado en la cara: se dibuja una vez). */
  function mantel(w, h) {
    return PP.pieza({ forma: PP.formas.rect(w, h), color: '#F6ECD2', altura: 1, grosor: 2, semilla: 43, clave: 'sala-mantel-' + w + 'x' + h,
      encima: function (g) {
        var x, y, t = 30;
        g.fillStyle = 'rgba(214,88,72,.55)';
        for (x = -w / 2; x < w / 2; x += t * 2) g.fillRect(x, -h / 2, t, h);
        for (y = -h / 2; y < h / 2; y += t * 2) g.fillRect(-w / 2, y, w, t);
      } });
  }
  /* Canasta: un trapecio de mimbre con sus tiras. */
  function canasta(w, h) {
    return PP.pieza({ forma: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2 - 14, h / 2], [-w / 2 + 14, h / 2]], color: '#C98B4A', altura: 2, grosor: 3, semilla: 47,
      clave: 'sala-canasta-' + w + 'x' + h,
      encima: function (g) {
        var y;
        g.strokeStyle = 'rgba(90,55,25,.45)'; g.lineWidth = 3;
        for (y = -h / 2 + 12; y < h / 2; y += 14) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
      } });
  }
  /* Lo que se dibuja en un destino: la sombra de la pieza que va ahí (sale de PP.capas), centrada en el origen del nodo.
     La forma dice dónde va cada cosa, no el color. Sin capas (sin Canvas, pieza de texto) queda un marco de trazos. */
  function sombraDe(pz, esc) {
    var cap = PP.capas ? PP.capas(pz) : null, m = PP.medida(pz) || { w: 60, h: 60, cx: 0, cy: 0 };
    var src = cap && cap.sombra, g = cap && typeof cap.ancho === 'number' ? cap : pz;
    return {
      m: m,
      tam: { w: m.w * esc + 18, h: m.h * esc + 18, cx: 0, cy: 0 },
      dibujar: function (ctx) {
        ctx.save();
        ctx.scale(esc, esc);
        if (src && g) {
          ctx.drawImage(src, -g.ox - m.cx, -g.oy - m.cy, g.ancho, g.alto);
        } else {
          ctx.strokeStyle = '#3A2A1C'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
          ctx.strokeRect(-m.w / 2, -m.h / 2, m.w, m.h);
        }
        ctx.restore();
      }
    };
  }
  /* Un dibujo chico de una pieza del catálogo para las tarjetas del menú (se hace una vez por tarjeta). */
  function miniatura(hacer, px) {
    var c = document.createElement('canvas'), g = c.getContext ? c.getContext('2d') : null, d = Math.min(2, window.devicePixelRatio || 1), pz, m, s;
    if (!g) { c = el('span', 'sala-t-hueco'); return c; }
    c.width = c.height = Math.round(px * d);
    c.setAttribute('aria-hidden', 'true');
    pz = hacer();
    m = pz ? PP.medida(pz) : null;
    if (!m) return c;
    s = Math.min((px - 8) / m.w, (px - 8) / m.h);
    g.setTransform(d, 0, 0, d, 0, 0);
    PP.dibujarElevada(g, pz, px / 2 - m.cx * s, px / 2 - m.cy * s, { escala: s });
    return c;
  }
  /* Los nombres con su artículo, para que las frases se lean bien. */
  var CON_ARTICULO = { hexagono: 'el hexágono', estrella: 'la estrella', circulo: 'el círculo', triangulo: 'el triángulo', cuadrado: 'el cuadrado',
    manzana: 'la manzana', banano: 'el banano', uvas: 'las uvas', pan: 'el pan' };
  function elDe(n) { return CON_ARTICULO[n.datos && n.datos.clave] || n.nombre; }
  function ElDe(n) { var t = elDe(n); return t.charAt(0).toUpperCase() + t.slice(1); }
  function volvio(n) { return ElDe(n) + (n.datos && n.datos.clave === 'uvas' ? ' volvieron' : ' volvió') + ' a su sitio.'; }
  /* Escala para que la pieza mida `lado` unidades por su lado mayor. */
  function escalaPara(pz, lado) { var m = PP.medida(pz); return m ? lado / Math.max(m.w, m.h) : 1; }

  /* ================= El juego de sombras (portada, «Tomar y soltar» y el picnic) =================
     items: [{ clave, hacer() -> pieza, nombre, nombreSombra, casa: {x,y}, sitio: {x,y}, lado, plato }]
     o: { alSi(n, d), alNo(n, d), alFin(), alTomar(n), capa } */
  function juegoSombras(E, en, items, o) {
    var J = { piezas: [], sombras: [], ocupa: {} };
    items.forEach(function (it, i) {
      var pz = it.hacer(), esc = escalaPara(pz, it.lado), s = sombraDe(pz, esc), d, n, pl = null;
      if (it.plato) pl = plato(it.plato);
      d = E.nodo({ id: 'sombra-' + it.clave, pieza: pl || undefined, dibujar: s.dibujar, tam: pl ? undefined : s.tam, x: it.sitio.x, y: it.sitio.y,
        toque: true, nombre: it.nombreSombra, orden: 30 + i, z: 1, datos: { clave: it.clave } });
      n = E.nodo({ id: it.clave, pieza: pz, escala: esc, x: it.casa.x - s.m.cx * esc, y: it.casa.y - s.m.cy * esc, toque: true, nombre: it.nombre,
        orden: 10 + i, z: 3, datos: { clave: it.clave, casa0: { x: it.casa.x - s.m.cx * esc, y: it.casa.y - s.m.cy * esc } } });
      J.sombras.push(d); J.piezas.push(n);
    });
    function todas() {
      for (var i = 0; i < J.sombras.length; i++) if (!J.ocupa[J.sombras[i].id] || J.ocupa[J.sombras[i].id].datos.clave !== J.sombras[i].datos.clave) return false;
      return true;
    }
    function alSoltar(n, d) {
      var k;
      if (!d || d.datos.clave !== n.datos.clave) { if (o.alNo) o.alNo(n, d); return false; }
      for (k in J.ocupa) if (J.ocupa[k] === n) delete J.ocupa[k];
      J.ocupa[d.id] = n;
      if (o.alSi) o.alSi(n, d);
      if (todas() && o.alFin) o.alFin();
      return true;
    }
    var op = { alSoltar: alSoltar, alTomar: o.alTomar };
    J.piezas.forEach(function (n) { en.tomable(n, op); });
    J.sombras.forEach(function (d) { en.destino(d, { acepta: function (n, dd) { return !J.ocupa[dd.id] || J.ocupa[dd.id] === n; }, casa: true }); });
    J.puestas = function () { var c = 0, k; for (k in J.ocupa) if (J.ocupa[k]) c++; return c; };
    J.todas = todas;
    /* Todo a su casa de partida (quitar y volver a registrar olvida en qué destino estaba). */
    J.reiniciar = function (sinVuelo) {
      en.soltarTodo();
      J.ocupa = {};
      J.piezas.forEach(function (n) {
        var c = n.datos.casa0;
        n.casa = { x: c.x, y: c.y };
        en.quitar(n);
        en.tomable(n, op);
        if (sinVuelo) { A.pararTodo(n); n.pon({ x: c.x, y: c.y, elev: 0 }); } else A.posar(n, c.x, c.y);
      });
    };
    return J;
  }

  /* ================= El marco de cada sala ================= */
  function marco(o) {
    var M = {};
    M.sec = el('section', 'sala-sec', tablero);
    M.cab = el('div', 'sala-cab', M.sec);
    M.h = el('h2', '', M.cab, o.titulo);
    M.h.tabIndex = -1;
    if (o.conGemas) { M.gemas = UI.gemas({ n: 0, nombre: 'Gemas' }); M.cab.appendChild(M.gemas); }
    if (!o.portada) M.cab.appendChild(UI.boton({ texto: angosto() ? 'Volver' : 'Volver a la sala', nombre: 'Volver a la sala', icono: 'flecha-izq', chico: true, alPulsar: function () { ir('portada'); } }));
    M.frase = el('p', 'sala-frase', M.sec, o.frase || '');
    M.frase.setAttribute('aria-live', 'polite');
    if (o.ancho) {
      M.caja = el('div', 'sala-lienzo', M.sec);
      M.asp = o.ancho / o.alto;
      M.E = PP.escena(M.caja, { ancho: o.ancho, alto: o.alto, nombre: o.nombreEscena, fondo: o.fondo });
      if (!M.E) M.frase.textContent = (o.frase ? o.frase + ' ' : '') + 'Este navegador no deja dibujar la escena.';
    }
    M.ctrl = el('div', 'sala-ctrl', M.sec);
    M.boton = function (texto, alPulsar, extra) {
      var op = { texto: texto, chico: true, alPulsar: alPulsar }, k;
      for (k in (extra || {})) op[k] = extra[k];
      var b = UI.boton(op);
      M.ctrl.appendChild(b);
      return b;
    };
    /* Un botón que cambia entre dos estados: el texto dice el estado, no el color. */
    M.conmuta = function (rotulo, si, alCambiar) {
      var b = M.boton(rotulo, function () { si = !si; pintar(); alCambiar(si); });   /* nace con texto: sin él, PP.ui.boton avisa */
      function pintar() { b.pon(rotulo + ': ' + (si ? 'sí' : 'no')); b.setAttribute('aria-pressed', si ? 'true' : 'false'); }
      pintar();
      return b;
    };
    return M;
  }
  /* El lienzo crece hasta donde quepa sin scroll, con todo lo demás de la sala a la vista. */
  function ajustarAlto() {
    var M = actual && actual.M, vh = window.innerHeight || 0, i, r, abajo, arriba, ancho, max;
    if (!M || !M.caja || !vh) return;
    max = M.caja.parentNode ? M.caja.parentNode.clientWidth : 0;
    if (!max) return;
    for (i = 0; i < 2; i++) {
      r = M.caja.getBoundingClientRect();
      abajo = M.sec.getBoundingClientRect().bottom - r.bottom;
      arriba = r.top + (window.pageYOffset || 0);
      ancho = Math.floor((vh - arriba - abajo - 26) * M.asp);
      ancho = Math.max(Math.min(260, max), Math.min(max, ancho));
      M.caja.style.width = ancho + 'px';
    }
  }

  /* ================= PORTADA ================= */
  var SALAS = [
    { id: 'tomar', titulo: 'Tomar y soltar', texto: 'Levanta piezas, arrástralas y suéltalas en su sitio.', hacer: function () { return C.figura({ valor: 'estrella' }); } },
    { id: 'titeres', titulo: 'Títeres', texto: 'Un muñeco de cartón que respira y hace gestos.', hacer: function () { return C.muneco(); } },
    { id: 'diorama', titulo: 'Diorama', texto: 'Un mundo de papel con profundidad para pasear.', hacer: function () { return C.casa(); } },
    { id: 'particulas', titulo: 'Partículas', texto: 'Confeti, brillo, recortes y lluvia de papel.', hacer: function () { return C.estrella({ r: 26 }); } },     /* de tamaño normal: la de r 7 ampliada se veía borrosa */
    { id: 'interfaz', titulo: 'Interfaz', texto: 'Botones, hojas, globos, gemas, pasos y tarjetas.', hacer: function () { return C.gema(); } },
    { id: 'calidad', titulo: 'Calidad', texto: 'Cambia la calidad y el movimiento para ver la diferencia.', hacer: function () { return C.engranaje(); } },
    { id: 'junto', titulo: 'Todo junto', texto: 'Un picnic para jugar de principio a fin.', hacer: function () { return C.fruta({ valor: 'manzana' }); } }
  ];
  function portada(vieneDe) {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 230 : 200;
    var M = marco({ portada: true, titulo: 'Sala del motor de papel', frase: 'Para empezar, lleva cada figura a su sombra. Después elige una sala.',
      ancho: W, alto: H, nombreEscena: 'Mesa de prueba' });
    var E = M.E, en = null, J = null, t = null, nM = null;
    if (E) {
      en = PP.entrada(E, {
        alTomar: si(function (n) { M.frase.textContent = 'Llévala a la sombra que tiene su misma forma.'; }),
        alCancelar: si(function (n, motivo) { if (motivo !== 'soltarTodo' && motivo !== 'destruir') M.frase.textContent = volvio(n); })
      });
      J = juegoSombras(E, en, [
        { clave: 'hexagono', hacer: function () { return C.figura({ valor: 'hexagono' }); }, nombre: 'Hexágono', nombreSombra: 'Sombra del hexágono',
          casa: ang ? { x: 150, y: 70 } : { x: 290, y: 100 }, sitio: ang ? { x: 270, y: 170 } : { x: 650, y: 100 }, lado: ang ? 74 : 84 },
        { clave: 'estrella', hacer: function () { return C.figura({ valor: 'estrella' }); }, nombre: 'Estrella', nombreSombra: 'Sombra de la estrella',
          casa: ang ? { x: 270, y: 70 } : { x: 420, y: 100 }, sitio: ang ? { x: 150, y: 170 } : { x: 530, y: 100 }, lado: ang ? 74 : 84 }
      ], {
        alSi: si(function (n) { M.frase.textContent = '¡Eso es! ' + ElDe(n) + ' está en su sombra.'; }),
        alNo: si(function (n) { M.frase.textContent = 'Esa sombra tiene otra forma. Prueba otra.'; }),
        alFin: si(function () {
          M.frase.textContent = '¡Muy bien! Así se toma y se suelta el papel. Ahora elige una sala.';
          if (t) t.pose('celebra');
        })
      });
      /* El muñeco saluda al llegar (una vez; después queda quieto y la escena no dibuja). */
      if (PP.titeres && !ang) {
        t = PP.titeres.muneco();
        nM = t ? t.nodo(E, { id: 'anfitrion', x: 90, y: 0, escala: 1 }) : null;
        if (nM) colocarMuneco(nM, 90, H - 6, H * 0.92);
        if (nM) A.espera(350).luego(si(function () { t.pose('saluda'); }));
      }
    }
    var menu = el('div', 'sala-menu', M.sec), tarjetas = {};
    SALAS.forEach(function (s) {
      var cont = el('div', 'sala-t'), txt;
      cont.appendChild(miniatura(s.hacer, ang ? 40 : 52));
      txt = el('div', '', cont);
      el('b', '', txt, s.titulo);
      el('span', '', txt, s.texto);
      var tj = UI.tarjeta({ contenido: cont, alPulsar: function () { ir(s.id); } });
      if (s.id === 'junto') tj.id = 'play';
      tarjetas[s.id] = tj;
      menu.appendChild(tj);
    });
    var F = {
      M: M, S: S, E: E, en: en, J: J, tarjetas: tarjetas,
      foco: function () { (tarjetas[vieneDe] || M.h).focus(); },
      limpiar: function () {
        S.vivo = false;
        if (t) t.destruir();
        if (en) en.destruir();
        if (E) E.destruir();
      }
    };
    return F;
  }
  /* Pone un muñeco de pie: su caja (n.tam) mide `alto` unidades y sus pies tocan `suelo`. */
  function colocarMuneco(n, x, suelo, alto) {
    var tam = n.tam || { h: 400, cy: 0 }, e = alto / tam.h;
    n.pon({ x: x, y: suelo - (tam.cy + tam.h / 2) * e, escala: e });
  }

  /* ================= 1. TOMAR Y SOLTAR ================= */
  function salaTomar() {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 470 : 450;
    var M = marco({ titulo: 'Tomar y soltar', frase: 'Arrastra cada figura a su sombra, o tócala y toca la sombra. También con Tab, Enter y las flechas.',
      ancho: W, alto: H, nombreEscena: 'Mesa de figuras' });
    var E = M.E, en = null, J = null;
    var FIG = [['circulo', 'Círculo'], ['triangulo', 'Triángulo'], ['cuadrado', 'Cuadrado'], ['estrella', 'Estrella']];
    var casas = ang ? [[110, 68], [290, 68], [110, 192], [290, 192]] : [[150, 120], [310, 120], [490, 120], [650, 120]];
    var sitios = ang ? [[290, 412], [110, 300], [110, 412], [290, 300]] : [[490, 330], [150, 330], [650, 330], [310, 330]];
    if (E) {
      en = PP.entrada(E, {
        alTomar: si(function (n, como) { M.frase.textContent = 'Tienes ' + elDe(n) + ' en la mano' + (como === 'teclado' ? ': las flechas pasan por las sombras y Enter la suelta.' : '. Suéltala sobre su sombra.'); }),
        alCancelar: si(function (n, motivo) { if (motivo !== 'soltarTodo' && motivo !== 'destruir') M.frase.textContent = volvio(n); })
      });
      J = juegoSombras(E, en, FIG.map(function (f, i) {
        return { clave: f[0], hacer: function () { return C.figura({ valor: f[0] }); }, nombre: f[1], nombreSombra: 'Sombra del ' + f[1].toLowerCase(),
          casa: { x: casas[i][0], y: casas[i][1] }, sitio: { x: sitios[i][0], y: sitios[i][1] }, lado: ang ? 96 : 104 };
      }).map(function (it) { if (it.clave === 'estrella') it.nombreSombra = 'Sombra de la estrella'; return it; }), {
        alSi: si(function (n) { M.frase.textContent = '¡Eso es! ' + ElDe(n) + ' quedó en su sombra.'; }),
        alNo: si(function () { M.frase.textContent = 'Esa sombra tiene otra forma: la figura vuelve sola. Prueba otra.'; }),
        alFin: si(function () {
          M.frase.textContent = '¡Todas en su sitio! Pulsa «Otra vez» para repetir.';
          A.sec(J.piezas.map(function (n, i) { return function () { return A.onda(n, { y: -14 }, { ms: 420, forma: 'salto', retraso: i * 90 }); }; }), { de: [] });
        })
      });
    }
    M.boton('Otra vez', si(function () { if (J) { J.reiniciar(); M.frase.textContent = 'Las figuras volvieron a su sitio.'; } }), { icono: 'repetir' });
    M.conmuta('Ver zonas de toque', false, function (v) { hoja.classList.toggle('sala-ver-toque', v); });
    return {
      M: M, S: S, E: E, en: en, J: J,
      limpiar: function () { S.vivo = false; hoja.classList.remove('sala-ver-toque'); if (en) en.destruir(); if (E) E.destruir(); }
    };
  }

  /* ================= 2. TÍTERES ================= */
  function salaTiteres() {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 380 : 450;
    var M = marco({ titulo: 'Títeres', frase: 'El muñeco y la pelota parpadean y te siguen con los ojos. Pulsa un gesto o una expresión, o tócalos.',
      ancho: W, alto: H, nombreEscena: 'Teatro de títeres' });
    var E = M.E, en = null, t = null, nM = null, animales = [], caminando = false, bola = null, nB = null;
    if (E && PP.titeres) {
      t = PP.titeres.muneco({ cara: { semilla: 5 } });
      nM = t ? t.nodo(E, { id: 'muneco', x: 0, y: 0, escala: 1, toque: true, nombre: 'Muñeco de cartón' }) : null;
      if (nM) { colocarMuneco(nM, ang ? 110 : 220, H - 20, H * (ang ? 0.8 : 0.86)); t.ciclo('respira'); t.cara.vida(true); }
      bola = PP.titeres.objeto({
        pieza: function () {
          return PP.pieza({ clave: 'sala:pelota', forma: PP.formas.circulo(86), recto: true, color: '#E58A3C', altura: 3, grosor: 2, encima: function (g) {
            g.fillStyle = '#F6C95B'; g.beginPath(); g.ellipse(0, -96, 92, 38, 0, 0, Math.PI * 2); g.fill();
          } });
        },
        cara: { y: -8, nariz: false, boca: { y: 46 }, ceja: { color: '#6B3413' }, semilla: 9, caracter: { exagera: 1.2, miradas: 0.8 } }
      });
      nB = bola ? bola.nodo(E, { id: 'pelota', x: ang ? 310 : 420, y: ang ? 310 : 340, escala: ang ? 0.6 : 0.95, toque: true, nombre: 'Pelota' }) : null;
      if (nB) bola.cara.vida(true);
      [['dog', 'Perro'], ['duck', 'Pato']].forEach(function (a, i) {
        var tt = PP.titeres.simple(function () { return C.animal({ valor: a[0] }); });
        var n = tt ? tt.nodo(E, { id: a[0], x: ang ? 250 + i * 100 : 600 + i * 120, y: ang ? 130 : 300, escala: ang ? 0.9 : 1.6, toque: true, nombre: a[1] }) : null;
        if (n) { tt.mirar('izq', { ms: 0 }); animales.push({ t: tt, n: n, nombre: a[1] }); }    /* miran al muñeco */
      });
      en = PP.entrada(E, {});
      if (nM) en.tocable(nM, si(function () { t.pose('saluda'); t.cara.expresion('feliz'); M.frase.textContent = 'El muñeco saluda.'; }));
      if (nB) en.tocable(nB, si(function () { bola.pose('rueda'); bola.cara.expresion('feliz'); M.frase.textContent = 'La pelota da una vuelta.'; }));
      /* Los ojos siguen al puntero; al salir de la escena miran al frente. */
      E.el.addEventListener('pointermove', si(function (ev) {
        var q = E.aLienzo(ev.clientX, ev.clientY);
        if (nM) t.cara.mirarA(q.x, q.y, { ms: 90 });
        if (nB) bola.cara.mirarA(q.x, q.y, { ms: 90 });
      }));
      E.el.addEventListener('pointerleave', si(function () { if (nM) t.cara.mirar(null); if (nB) bola.cara.mirar(null); }));
      animales.forEach(function (a) { en.tocable(a.n, si(function () { a.t.pose('salta'); M.frase.textContent = 'El ' + a.nombre.toLowerCase() + ' salta.'; })); });
    }
    function gesto(nombre, frase, o) {
      return si(function () {
        if (!t) return;
        if (caminando) { caminando = false; bCamina.pon('Caminar'); }
        t.pose(nombre, o);
        if (t.cara) t.cara.expresion({ saluda: 'feliz', celebra: 'orgulloso', piensa: 'pensando', senala: 'curioso' }[nombre] || 'neutra');
        M.frase.textContent = frase;
      });
    }
    M.boton('Saludar', gesto('saluda', 'El muñeco saluda.'));
    M.boton('Celebrar', gesto('celebra', 'El muñeco celebra con un saltito.'));
    M.boton('Señalar', gesto('senala', 'El muñeco señala hacia los animales.', { lado: 'der' }));
    M.boton('Pensar', gesto('piensa', 'El muñeco se pone a pensar.'));
    M.boton('Quieto', gesto('quieto', 'El muñeco vuelve a estar quieto.'));
    var bCamina = M.boton('Caminar', si(function () {
      if (!t) return;
      caminando = !caminando;
      if (caminando) {
        if (!t.ciclo('camina')) { caminando = false; M.frase.textContent = 'Con el movimiento reducido el muñeco no camina.'; return; }
        M.frase.textContent = 'El muñeco camina en su sitio.';
      } else { t.parar('camina'); t.pose('quieto', { ms: 200 }); t.ciclo('respira'); M.frase.textContent = 'El muñeco se detiene.'; }
      bCamina.pon(caminando ? 'Detener' : 'Caminar');
    }));
    M.boton('Mirar al otro lado', si(function () { if (t) { t.mirar(t.espejado() ? 'der' : 'izq'); M.frase.textContent = 'El muñeco se da la vuelta como una carta.'; } }));
    if (PP.cara) {
      [['neutra', 'Neutra'], ['feliz', 'Feliz'], ['sorprendido', 'Sorpresa'], ['curioso', 'Curioso'], ['pensando', 'Pensando'], ['concentrado', 'Concentrado'], ['orgulloso', 'Orgulloso'], ['casi', 'Casi']].forEach(function (q) {
        M.boton('Cara: ' + q[1], si(function () { if (t && t.cara) t.cara.expresion(q[0]); if (bola) bola.cara.expresion(q[0]); M.frase.textContent = 'Expresión: ' + q[1].toLowerCase() + '.'; }));
      });
    }
    function todos(g, frase) {
      return si(function () {
        animales.forEach(function (a, i) { A.espera(i * 110).luego(si(function () { a.t.pose(g); })); });
        M.frase.textContent = frase;
      });
    }
    M.boton('Animales: saltar', todos('salta', 'Los animales saltan.'));
    M.boton('Animales: sí', todos('asiente', 'Los animales dicen que sí.'));
    M.boton('Animales: no', todos('niega', 'Los animales dicen que no, sin enojo.'));
    M.boton('Animales: rebotar', todos('late', 'Los animales rebotan.'));
    return {
      M: M, S: S, E: E, en: en, t: t,
      limpiar: function () {
        S.vivo = false;
        if (t) t.destruir();
        if (bola) bola.destruir();
        animales.forEach(function (a) { a.t.destruir(); });
        if (en) en.destruir();
        if (E) E.destruir();
      }
    };
  }

  /* ================= 3. DIORAMA ================= */
  function salaDiorama() {
    var S = { vivo: true }, si = guardia(S);
    var M = marco({ titulo: 'Diorama', frase: 'Pasea con las flechas. Con el ratón, el mundo sigue un poco al puntero. Toca una casa.',
      ancho: 800, alto: 450, nombreEscena: 'Aldea de papel' });
    var E = M.E, d = null, en = null, quitarPuntero = null, ambiente = true;
    if (E && PP.diorama && PP.dioramas) {
      d = PP.diorama(E, PP.dioramas.aldea({ nombres: { casaAmarilla: 'Casa amarilla', casaAzul: 'Casa azul', casaMorada: 'Casa de techo morado' } }));
      quitarPuntero = d.seguirPuntero();
      en = PP.entrada(E, {});
      ['casaAmarilla', 'casaAzul', 'casaMorada'].forEach(function (id) {
        var n = d.nodo(id);
        if (n) en.tocable(n, si(function () { A.onda(n, { y: -16 }, { ms: 420, forma: 'salto' }); M.frase.textContent = 'La ' + n.nombre.toLowerCase() + ' da un saltito.'; }));
      });
    }
    function paso(signo) {
      return si(function () {
        if (!d) return;
        var l = d.limites();
        d.irA(Math.max(l.min, Math.min(l.max, d.x() + signo * (l.max - l.min) / 2)), { ms: 1100 });
        M.frase.textContent = signo < 0 ? 'Vamos a la izquierda: el cielo casi no se mueve, el pasto de adelante sí.' : 'Vamos a la derecha: lo de lejos se mueve menos que lo de cerca.';
      });
    }
    var izq = paso(-1), der = paso(1);
    M.boton('Izquierda', izq, { icono: 'flecha-izq' });
    M.boton('Derecha', der, { icono: 'flecha', iconoAlFinal: true });
    M.conmuta('Nubes que pasan', true, si(function (v) { ambiente = v; if (d) { if (v) d.seguir(); else d.pausar(); } }));
    /* Las flechas del teclado pasean (con el foco en la escena, en la sala o en ningún sitio; no en un campo). */
    function alTecla(ev) {
      var k = ev.key, a = document.activeElement, tag = a && a.tagName;
      if ((k !== 'ArrowLeft' && k !== 'ArrowRight') || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.repeat) return;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
      ev.preventDefault();
      if (k === 'ArrowLeft') izq(); else der();
    }
    document.addEventListener('keydown', alTecla);
    return {
      M: M, S: S, E: E, d: d, en: en,
      limpiar: function () {
        S.vivo = false;
        document.removeEventListener('keydown', alTecla);
        if (quitarPuntero) quitarPuntero();
        if (d) d.destruir();
        if (en) en.destruir();
        if (E) E.destruir();
      }
    };
  }

  /* ================= 4. PARTÍCULAS ================= */
  function salaParticulas() {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 440 : 450;
    var M = marco({ titulo: 'Partículas', frase: 'Pulsa un botón, o toca la escena para soltar confeti ahí.',
      ancho: W, alto: H, nombreEscena: 'Jardín de papel', fondo: '#BFE2EC' });
    var E = M.E, pa = null, lluvia = null, estrella = null;
    if (E) {
      E.nodo({ pieza: PP.pieza({ forma: PP.formas.rect(W + 60, 150), color: '#86BC64', altura: 3, grosor: 3, semilla: 51, clave: 'sala-pasto-' + W }), x: W / 2, y: H - 40, z: -1 });
      E.nodo({ pieza: C.sol(), x: W - 90, y: 80, escala: 0.9 });
      E.nodo({ pieza: C.nube(), x: ang ? 90 : 170, y: 70, escala: 1.1 });
      E.nodo({ pieza: C.arbol(), x: ang ? 80 : 140, y: H - 150, escala: 1.4 });
      E.nodo({ pieza: C.casa(), x: ang ? 285 : 590, y: H - 148, escala: 1.4 });
      E.nodo({ pieza: C.arbusto(), x: ang ? 190 : 340, y: H - 95, escala: 1.2 });
      estrella = E.nodo({ id: 'estrella', pieza: C.figura({ valor: 'estrella' }), x: W / 2, y: ang ? 160 : 150, escala: 1.2 });
      pa = PP.particulas ? PP.particulas(E, { max: 120 }) : null;
      E.el.addEventListener('click', si(function (ev) {
        if (!pa || ev.target !== E.lienzo) return;
        var p = E.aLienzo(ev.clientX, ev.clientY);
        if (!pa.confeti(p.x, p.y)) M.frase.textContent = PP.ajustes.movimiento === false ? 'Con el movimiento reducido no sale confeti.' : 'Con la calidad baja sale poquito.';
      }));
    }
    function quePasa(salieron, que) {
      M.frase.textContent = salieron ? que : (PP.ajustes.movimiento === false ? 'Con el movimiento reducido los papelitos no salen.' : 'No salió nada.');
    }
    M.boton('Confeti', si(function () { if (pa) quePasa(pa.confeti(W / 2, H * 0.45), '¡Confeti de papel!'); }));
    M.boton('Brillo', si(function () { if (pa && estrella) quePasa(pa.brillo(estrella.x, estrella.y), 'La estrella brilla.'); }));
    M.boton('Recortes', si(function () { if (pa) quePasa(pa.recortes(W / 2, H - 110), 'Saltan recortes, como al cortar papel.'); }));
    M.conmuta('Lluvia de papel', false, si(function (v) {
      if (!pa) return;
      if (v) { lluvia = pa.lluvia({ formas: ['circulo', 'hoja'], colores: ['#FFFDF4', '#BFE2EC', '#F6ECD2'] }); M.frase.textContent = PP.ajustes.movimiento === false ? 'Con el movimiento reducido la lluvia espera a que vuelva el movimiento.' : 'Llueven papelitos.'; }
      else if (lluvia) { lluvia.parar(); lluvia = null; M.frase.textContent = 'Paró la lluvia.'; }
    }));
    return {
      M: M, S: S, E: E, pa: pa,
      limpiar: function () { S.vivo = false; if (pa) pa.destruir(); if (E) E.destruir(); }
    };
  }

  /* ================= 5. INTERFAZ ================= */
  function salaInterfaz() {
    var S = { vivo: true }, si = guardia(S), ang = angosto();
    var M = marco({ titulo: 'Interfaz', frase: 'Todo es HTML sobre papel claro: se lee nítido y sirve con dedo, ratón y teclado.' });
    var rejilla = el('div', 'sala-ui');
    M.sec.insertBefore(rejilla, M.ctrl);
    function dijo(t) { return si(function () { M.frase.textContent = 'Pulsaste «' + t + '».'; }); }
    /* Botones */
    var fb = el('div', 'sala-fila');
    fb.appendChild(UI.boton({ texto: 'Seguir', icono: 'flecha', iconoAlFinal: true, primario: true, chico: ang, alPulsar: dijo('Seguir') }));
    fb.appendChild(UI.boton({ texto: 'Pista', icono: 'pista', chico: ang, alPulsar: dijo('Pista') }));
    fb.appendChild(UI.boton({ texto: 'Otra vez', icono: 'repetir', chico: true, alPulsar: dijo('Otra vez') }));
    fb.appendChild(UI.boton({ icono: 'casa', nombre: 'Inicio', chico: true, alPulsar: dijo('Inicio') }));
    fb.appendChild(UI.boton({ texto: 'Apagado', chico: true, apagado: true }));
    rejilla.appendChild(UI.panel({ titulo: 'Botones', contenido: fb, cinta: 'arriba' }));
    /* Gemas y pasos */
    var gemas = UI.gemas({ n: 2, nombre: 'Gemas' }), pasos = UI.pasos({ total: 5, hecho: 2, nombre: 'Paso' });
    var f1 = el('div', 'sala-fila'), f2 = el('div', 'sala-fila'), cuerpo = el('div');
    f1.appendChild(gemas);
    f1.appendChild(UI.boton({ texto: 'Sumar una gema', chico: true, alPulsar: si(function () { gemas.pon(gemas.n + 1); M.frase.textContent = 'Una gema más: se gana una por tramo terminado.'; }) }));
    f2.appendChild(pasos);
    f2.appendChild(UI.boton({ texto: 'Siguiente paso', chico: true, alPulsar: si(function () { pasos.pon(pasos.hecho >= pasos.total ? 0 : pasos.hecho + 1); M.frase.textContent = 'Los pasos son puntos: nunca un puntaje.'; }) }));
    cuerpo.appendChild(f1); cuerpo.appendChild(f2);
    rejilla.appendChild(UI.panel({ titulo: 'Gemas y pasos', contenido: cuerpo, cinta: 'arriba' }));
    /* Tarjetas y un globo sobre una escena: elegir una tarjeta cambia lo que dice el globo. */
    var cg = el('div', 'sala-globo'), ft = el('div', '', cg), cajaE = el('div', '', cg), tarjetas = [];
    var E = PP.escena(cajaE, { ancho: 400, alto: ang ? 140 : 160, nombre: 'Escena del globo' }), g = null, perro = null;
    var FRUTAS = [['manzana', 'Manzana', 'La manzana es redonda y tiene un palito.', 'derecha'], ['banano', 'Banano', 'Si de un lado no cabe, el globo se pasa al otro.', 'izquierda']];
    if (E) {
      perro = E.nodo({ id: 'perro', pieza: C.animal({ valor: 'dog' }), x: 120, y: ang ? 88 : 98, escala: 1.15 });
      g = UI.globo(E, perro, { texto: '¡Hola! Soy un globo de papel. Elige una tarjeta.', lado: 'derecha' });
    }
    FRUTAS.forEach(function (f) {
      var cont = el('div', 'sala-t');
      cont.appendChild(miniatura(function () { return C.fruta({ valor: f[0] }); }, 40));
      el('b', '', cont, f[1]);
      var tj = UI.tarjeta({ contenido: cont, alPulsar: si(function () {
        tarjetas.forEach(function (x) { x.elegir(x === tj); });
        if (E) g = UI.globo(E, perro, { texto: f[2], lado: f[3] });
        M.frase.textContent = 'Elegiste «' + f[1] + '»: la tarjeta queda con un marco y el globo cambia.';
      }) });
      tj.style.width = 'auto';
      tarjetas.push(tj);
      ft.appendChild(tj);
    });
    var pG = UI.panel({ titulo: 'Tarjetas y globo', contenido: cg, cinta: 'arriba' });
    pG.classList.add('sala-ancho');
    rejilla.appendChild(pG);
    M.ctrl.parentNode.removeChild(M.ctrl);
    return {
      M: M, S: S, E: E,
      limpiar: function () { S.vivo = false; if (g) g.quitar(); if (E) E.destruir(); }
    };
  }

  /* ================= 6. CALIDAD ================= */
  var NOMBRES_NIVEL = ['Baja', 'Media', 'Alta'];
  var MOTIVOS = { partida: 'lo que el aparato dice de sí mismo', medida: 'la medida de este aparato', vigilancia: 'el juego, que vio cuadros lentos', sala: 'tú, en esta sala', fijado: 'a mano' };
  function salaCalidad(enfocar) {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 300 : 340;
    var Q = PP.calidad;
    var M = marco({ titulo: 'Calidad', frase: 'Elige una calidad y mira la tarjeta que flota: su sombra y su nitidez cambian.',
      ancho: W, alto: H, nombreEscena: 'Muestra de calidad' });
    var E = M.E, pa = null, flota = null, bucle = null, quitarAviso = null;
    if (Q) Q.dejarDeVigilar();          /* elegida a mano, que no se mueva sola */
    if (E) {
      E.nodo({ pieza: C.arbol(), x: ang ? 70 : 120, y: H - 95, escala: 1.25 });
      E.nodo({ pieza: C.casa(), x: ang ? 300 : 620, y: H - 90, escala: 1.25 });
      E.nodo({ pieza: C.nube(), x: ang ? 300 : 560, y: 70, escala: 1.1 });
      flota = E.nodo({ id: 'flota', pieza: C.tarjeta({ texto: '7' }), x: W / 2, y: H * 0.5, escala: 1.3, elev: 0.85, angulo: -0.06 });
      bucle = A.flotar(flota);
      pa = PP.particulas ? PP.particulas(E, { max: 120 }) : null;
    }
    var datos = el('ul', 'sala-datos'), envoltura = el('div', 'sala-calidad');
    envoltura.appendChild(UI.panel({ contenido: datos, cinta: false }));
    M.sec.insertBefore(envoltura, M.ctrl);
    el('b', 'sala-et', M.ctrl, 'Calidad:');
    function pintarDatos() {
      var e = Q ? Q.estado() : { nivel: 2, motivo: '' }, a = PP.ajustes;
      datos.textContent = '';
      el('li', '', datos, 'Calidad: ' + NOMBRES_NIVEL[e.nivel] + '. La eligió ' + (MOTIVOS[e.motivo] || e.motivo || 'el motor') + '.');
      el('li', '', datos, 'Nitidez de las piezas: hasta ' + String(a.dprMax).replace('.', ',') + ' puntos por píxel. Sombras que se mueven: ' + (a.sombrasVivas ? 'sí' : 'no') + '.');
      el('li', '', datos, 'Profundidad al pasear: ' + (a.parallax ? 'sí' : 'no') + '. Papelitos: ' + (a.particulas >= 1 ? 'todos' : a.particulas >= 0.5 ? 'algunos' : a.particulas > 0 ? 'pocos' : 'ninguno') + '. Movimiento: ' + (a.movimiento === false ? 'reducido' : 'normal') + '.');
    }
    pintarDatos();
    var niveles = [];
    NOMBRES_NIVEL.forEach(function (nombre, i) {
      var tj = UI.tarjeta({ contenido: el('b', '', null, nombre), nombre: 'Calidad ' + nombre.toLowerCase(), alPulsar: si(function () {
        if (!Q) return;
        Q.fijar(i, 'sala');
        ir('calidad', 'nivel-' + i);       /* se vuelve a montar: las piezas salen a la resolución nueva */
      }) });
      tj.id = 'sala-nivel-' + i;
      tj.style.width = 'auto';
      tj.style.minHeight = '48px';
      tj.style.padding = '6px 16px';
      tj.elegir(Q ? Q.nivel() === i : i === 2);
      niveles.push(tj);
      M.ctrl.appendChild(tj);
    });
    M.boton('Medir este aparato', si(function () {
      if (!Q) return;
      M.frase.textContent = 'Midiendo… (menos de un segundo)';
      Q.medir({}, si(function (r) { ir('calidad', 'medir'); }));
    }), { icono: 'lupa' }).id = 'sala-medir';
    M.boton('Papelitos', si(function () { if (pa) M.frase.textContent = pa.confeti(W / 2, H * 0.4) ? 'Con menos calidad salen menos papelitos.' : 'Con el movimiento reducido no salen papelitos.'; }));
    var bMov = M.conmuta('Movimiento reducido', PP.ajustes.movimiento === false, si(function (v) {
      PP.ajustes.movimiento = !v;
      ir('calidad', 'movimiento');
    }));
    bMov.id = 'sala-movimiento';
    if (Q) quitarAviso = Q.alCambiar(si(function () { pintarDatos(); niveles.forEach(function (tj, i) { tj.elegir(Q.nivel() === i); }); }));
    return {
      M: M, S: S, E: E, pa: pa,
      foco: function () {
        var id = enfocar === 'medir' ? 'sala-medir' : enfocar === 'movimiento' ? 'sala-movimiento' : /^nivel-/.test(enfocar || '') ? 'sala-' + enfocar : null;
        var e = id ? document.getElementById(id) : null;
        (e || M.h).focus();
        if (enfocar === 'medir' && Q) M.frase.textContent = 'Medido: este aparato dio para calidad ' + NOMBRES_NIVEL[Q.nivel()].toLowerCase() + '.';
      },
      limpiar: function () {
        S.vivo = false;
        if (quitarAviso) quitarAviso();
        if (bucle) bucle.parar();
        if (pa) pa.destruir();
        if (E) E.destruir();
      }
    };
  }

  /* ================= 7. TODO JUNTO: el picnic ================= */
  function defPicnic(W, H) {
    function p(n, op) { return function () { return C[n](op); }; }
    var suelo = Math.round(H * 0.56);
    return {
      ancho: Math.round(W * 1.7), marco: true, semilla: 9,
      capas: [
        { nombre: 'cielo', profundidad: 0.06, hoja: { color: '#BFE2EC', borde: 'recto', y: 0, luz: 0.45 }, piezas: [{ pieza: p('sol'), u: 0.82, y: 70, escala: 1 }] },
        { nombre: 'nubes', profundidad: 0.14 },
        { nombre: 'montes', profundidad: 0.3, hoja: { color: '#A5B7D4', borde: 'montes', y: Math.round(H * 0.24), relieve: 70, altura: 3 } },
        { nombre: 'colinas', profundidad: 0.55, hoja: { color: '#A9D089', borde: 'colinas', y: Math.round(H * 0.4), relieve: 40, altura: 4 },
          piezas: [{ pieza: p('pino'), u: 0.12, escala: 0.8 }, { pieza: p('pino'), u: 0.3, escala: 0.65, hundir: 5 }, { pieza: p('ceiba'), u: 0.7, escala: 0.7, hundir: 5 }, { pieza: p('pino'), u: 0.88, escala: 0.75 }] },
        { nombre: 'suelo', profundidad: 1, aplanar: true, hoja: { color: '#86BC64', borde: 'colinas', y: suelo, relieve: 18, altura: 4, cinta: true },
          piezas: [{ pieza: p('arbol'), u: 0.06, escala: 1.3, hundir: 10 }, { pieza: p('casa'), u: 0.22, escala: 1.3, hundir: 12 }, { pieza: p('arbol', { color: '#7FA86B' }), u: 0.36, escala: 1.15, hundir: 10 },
            { pieza: p('arbol'), u: 0.97, escala: 1.4, hundir: 10 }] },
        { nombre: 'frente', profundidad: 1.3, hoja: { color: '#5F9C4F', borde: 'rasgado', y: H - 18, relieve: 7, altura: 5 },
          piezas: [{ pieza: p('arbusto'), u: 0.03, escala: 1.2, hundir: 30 }, { pieza: p('flor', { valor: 'margarita' }), u: 0.5, escala: 0.7, hundir: 34 }, { pieza: p('arbusto', { color: '#4A7F45' }), u: 0.98, escala: 1.3, hundir: 30 }] }
      ],
      ambiente: [{ tipo: 'nubes', capa: 'nubes', cuantas: 3, y: [40, 110], escala: [0.9, 1.3], velocidad: 6, semilla: 5 }]
    };
  }
  var COMIDAS = [
    { clave: 'manzana', nombre: 'Manzana', sombra: 'Sombra de la manzana', hacer: function () { return C.fruta({ valor: 'manzana' }); } },
    { clave: 'banano', nombre: 'Banano', sombra: 'Sombra del banano', hacer: function () { return C.fruta({ valor: 'banano' }); } },
    { clave: 'uvas', nombre: 'Uvas', sombra: 'Sombra de las uvas', hacer: function () { return C.fruta({ valor: 'uvas' }); } },
    { clave: 'pan', nombre: 'Pan', sombra: 'Sombra del pan', hacer: function () { return C.alimento({ valor: 'pan' }); } }
  ];
  var BIEN = ['¡Eso es!', '¡Qué rico!', '¡Muy bien!', '¡Perfecto!'];
  var gemasJunto = 0;           /* las gemas que se llevan de la sala mientras la página esté abierta (nada se guarda) */
  function salaJunto() {
    var S = { vivo: true }, si = guardia(S);
    var ang = angosto(), W = ang ? 400 : 800, H = ang ? 520 : 450;
    var M = marco({ titulo: 'Todo junto: el picnic', frase: 'Mira: el muñeco te invita a un picnic.', conGemas: true,
      ancho: W, alto: H, nombreEscena: 'Picnic en el campo' });
    M.gemas.pon(gemasJunto);
    var E = M.E, d = null, en = null, t = null, nM = null, pa = null, J = null, globo = null, gema = null, intro = null, aciertos = 0;
    var F = { M: M, S: S, E: E, fase: 'intro' };
    var camFin = Math.round(W * 0.7);
    /* El picnic, en unidades de la vista (se le suma la cámara: la capa del juego se mueve con ella). */
    var L = ang
      ? { muneco: [64, H * 0.7, H * 0.36], canasta: [258, H * 0.63, 236, 92], comidas: [[182, H * 0.61], [236, H * 0.61], [290, H * 0.61], [344, H * 0.61]],
          mantel: [200, H * 0.85, 380, 110], platos: [[62, H * 0.85], [154, H * 0.85], [246, H * 0.85], [338, H * 0.85]], lado: 62, plato: 40, globo: 'derecha' }
      : { muneco: [86, H * 0.9, H * 0.5], canasta: [262, H * 0.77, 200, 120], comidas: [[222, H * 0.7], [302, H * 0.7], [222, H * 0.84], [302, H * 0.84]],
          mantel: [575, H * 0.78, 390, 150], platos: [[425, H * 0.78], [525, H * 0.78], [625, H * 0.78], [725, H * 0.78]], lado: 66, plato: 44, globo: 'arriba' };
    var orden = [2, 0, 3, 1];      /* las sombras no van en el mismo orden que la canasta */
    function vx(x) { return camFin + x; }
    if (E) {
      if (PP.diorama) { d = PP.diorama(E, defPicnic(W, H)); }
      E.nodo({ id: 'mantel', pieza: mantel(L.mantel[2], L.mantel[3]), x: vx(L.mantel[0]), y: L.mantel[1], z: -2 });
      E.nodo({ id: 'canasta', pieza: canasta(L.canasta[2], L.canasta[3]), x: vx(L.canasta[0]), y: L.canasta[1], z: -1 });
      pa = PP.particulas ? PP.particulas(E, { max: 120 }) : null;
      en = PP.entrada(E, {
        alTomar: si(function (n) { if (globo) globo.pon('¿Dónde ' + (n.datos.clave === 'uvas' ? 'van ' : 'va ') + elDe(n) + '? Busca su sombra.'); }),
        alCancelar: si(function (n, motivo) { if (motivo === 'fuera' || motivo === 'sin-destino' || motivo === 'escape') M.frase.textContent = 'Volvió a la canasta. Busca la sombra con la misma forma.'; })
      });
      J = juegoSombras(E, en, COMIDAS.map(function (c, i) {
        var pl = L.platos[orden[i]];
        return { clave: c.clave, hacer: c.hacer, nombre: c.nombre, nombreSombra: c.sombra, lado: L.lado, plato: L.plato,
          casa: { x: vx(L.comidas[i][0]), y: L.comidas[i][1] }, sitio: { x: vx(pl[0]), y: pl[1] } };
      }), {
        alSi: si(function (n, dd) {
          aciertos++;
          if (pa) pa.recortes(dd.x, dd.y - 10, { n: 6 });
          if (t && aciertos < COMIDAS.length) t.pose('celebra');
          var b = BIEN[(aciertos - 1) % BIEN.length];
          if (globo) globo.pon(b);
          M.frase.textContent = b + ' ' + ElDe(n) + (n.datos.clave === 'uvas' ? ' están' : ' está') + ' en su plato.';
        }),
        alNo: si(function () {
          if (globo) globo.pon('Esa sombra es de otra comida. Mira su forma.');
          M.frase.textContent = 'No pasa nada: vuelve a la canasta. Busca la sombra con la misma forma.';
        }),
        alFin: si(terminar)
      });
      if (PP.titeres) {
        t = PP.titeres.muneco();
        nM = t ? t.nodo(E, { id: 'anfitrion', x: 0, y: 0, escala: 1, z: 2 }) : null;
        if (nM) { colocarMuneco(nM, vx(L.muneco[0]), L.muneco[1], L.muneco[2]); t.ciclo('respira'); }
      }
    }
    /* La escena se duerme mientras el niño piensa: en la fase de juego no respira el muñeco ni pasan nubes
       (dibujaría sin parar por un vaivén de px y medio). Se encienden en la presentación. */
    function ambiente(encender) {
      if (t) { if (encender) t.ciclo('respira'); else t.parar('respira'); }
      if (d) { if (encender) d.seguir(); else d.pausar(); }
    }
    function empezar() {
      if (!S.vivo) return;
      F.fase = 'intro';
      ambiente(true);
      if (en) en.bloquear(true);
      if (J) J.piezas.forEach(function (n) { A.pararTodo(n); n.pon({ alfa: 0 }); });
      var cam = d ? d.irA(camFin, { ms: 1500 }) : null;
      if (!d && E) { E.camara.x = camFin; E.pedir(); }
      function seguir() {
        if (!S.vivo) return;
        if (t) t.pose('saluda');
        if (E && nM) globo = UI.globo(E, nM, { texto: '¡Hola! ¿Me ayudas a servir el picnic?', lado: L.globo });
        M.frase.textContent = 'Lleva cada comida de la canasta a su sombra en el mantel.';
        var pasos = [700];
        if (J) J.piezas.forEach(function (n) { pasos.push(function () { return A.pop(n); }); pasos.push(140); });
        pasos.push(600);
        intro = A.sec(pasos, { de: [] });
        intro.luego(si(function () {
          F.fase = 'jugar';
          ambiente(false);
          if (en) en.bloquear(false);
          if (globo) globo.pon('Lleva cada comida a su sombra.');
        }));
      }
      if (cam && cam.luego) cam.luego(si(seguir)); else seguir();
    }
    function terminar() {
      F.fase = 'fin';
      if (t) { t.pose('celebra'); }
      if (globo) globo.pon('¡Gracias! El picnic está listo.');
      M.frase.textContent = '¡El picnic está listo!';
      var fin = si(function () {
        gemasJunto++;
        M.gemas.pon(gemasJunto);
        if (E) {
          gema = E.nodo({ id: 'gema', pieza: C.gema(), x: vx(W / 2), y: H * 0.3, escala: 1.8, alfa: 0, z: 6 });
          A.pop(gema);
          if (pa) pa.brillo(gema.x, gema.y);
        }
        M.frase.textContent = '¡El picnic está listo! Ganaste una gema.';
        F.fase = 'gema';
        bOtra.apagar(false);
      });
      if (pa) pa.confeti(vx(L.mantel[0]), L.mantel[1] - 60, { alTerminar: fin }); else fin();
    }
    var bOtra = M.boton('Jugar otra vez', si(function () {
      if (!J) return;
      bOtra.apagar(true);
      aciertos = 0;
      if (gema) { E.quitar(gema); gema = null; }
      J.reiniciar(true);
      if (t) t.pose('quieto');
      if (globo) { globo.quitar(); globo = null; }
      if (d) d.poner(0);
      empezar();
    }), { icono: 'repetir', primario: true, apagado: true });
    F.d = d; F.en = en; F.J = J; F.t = t; F.pa = pa;
    F.limpiar = function () {
      S.vivo = false;
      if (intro) intro.parar();
      if (globo) globo.quitar();
      if (pa) pa.destruir();
      if (t) t.destruir();
      if (d) d.destruir();
      if (en) en.destruir();
      if (E) E.destruir();
    };
    if (d) d.alListo(si(empezar)); else empezar();
    return F;
  }

  /* ================= Navegación ================= */
  var SECCIONES = { portada: portada, tomar: salaTomar, titeres: salaTiteres, diorama: salaDiorama, particulas: salaParticulas, interfaz: salaInterfaz, calidad: salaCalidad, junto: salaJunto };
  function ir(nombre, dato) {
    if (!SECCIONES[nombre]) nombre = 'portada';
    var de = actual ? actual.nombre : null;
    if (actual) actual.limpiar();
    tablero.textContent = '';
    actual = SECCIONES[nombre](nombre === 'portada' ? de : dato);
    actual.nombre = nombre;
    actual.angosto = angosto();
    ajustarAlto();
    if (actual.foco) actual.foco(); else if (de !== null && actual.M && actual.M.h) actual.M.h.focus();
    return actual;
  }
  window.addEventListener('resize', function () {
    if (!actual) return;
    if (actual.angosto !== angosto()) ir(actual.nombre);      /* otra distribución (girar el teléfono) */
    else ajustarAlto();
  });

  /* Arranque: la portada, y la medida del aparato con la página ya cargada (docs/motor-papel.md, 3.3). */
  ir('portada');
  if (PP.calidad) {
    PP.calidad.medir({ esperar: true }, function () {
      if (actual && actual.nombre !== 'calidad') PP.calidad.vigilar();
      if (actual && actual.nombre === 'calidad') ir('calidad');
    });
  }

  /* ================= Gancho para los verificadores ================= */
  function tecla(key) {
    var a = document.activeElement || document.body;
    a.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
    a.dispatchEvent(new KeyboardEvent('keyup', { key: key, bubbles: true, cancelable: true }));
  }
  function memoria() {
    var m = PP.memoria ? PP.memoria() : {}, dm = PP.diorama && PP.diorama.memoria ? PP.diorama.memoria() : {};
    return { piezas: m.piezas, bytes: m.bytes, grupos: m.grupos, losas: dm.losas || 0, bytesLosas: dm.bytes || 0,
      suscritos: PP.reloj && PP.reloj.suscritos ? PP.reloj.suscritos() : null, animando: A.activas ? A.activas() : null,
      variantes: PP.particulas && PP.particulas.variantes ? PP.particulas.variantes() : null };
  }
  function hasta(cond, tope) {
    var t0 = Date.now();
    function vuelta() { if (cond() || Date.now() - t0 > tope) return Promise.resolve(cond()); return esperar(80).then(vuelta); }
    return vuelta();
  }
  var LISTA = ['tomar', 'titeres', 'diorama', 'particulas', 'interfaz', 'calidad', 'junto'];
  function medir(o) {
    o = o || {};
    var fallas = [], dato = { fase: o.fase || 'comprobar', salas: {} };
    function exigir(c, que, det) { if (!c) fallas.push(que + (det !== undefined ? ' -> ' + JSON.stringify(det) : '')); }
    if (o.fase === 'reducido') exigir(PP.ajustes.movimiento === false, 'la fase reducido pide PP.ajustes.movimiento en false', PP.ajustes.movimiento);
    var p = Promise.resolve();
    /* 1. Cada sala se monta, dibuja y tiene su escena. */
    LISTA.concat(['portada']).forEach(function (s) {
      p = p.then(function () { ir(s); return esperar(s === 'diorama' || s === 'junto' ? 700 : 300); }).then(function () {
        var E = actual.E || (actual.M && actual.M.E), est = E ? E.estado() : null;
        dato.salas[s] = est ? { nodos: est.nodos, cuadros: est.cuadros, botones: est.botones } : null;
        exigir(!!E, s + ': no tiene escena');
        exigir(!est || est.cuadros >= 1, s + ': la escena no dibujó', est);
        exigir(!est || est.botones >= 1 || s === 'particulas' || s === 'calidad' || s === 'interfaz', s + ': la escena no tiene botones en el espejo', est);
      });
    });
    /* 2. Entrar y salir 10 veces de cada sala no hace crecer nada. Antes, una vuelta para llenar las cachés. */
    /* En la portada el muñeco saluda al llegar (menos de 2 s): se mide con todo quieto. */
    p = p.then(function () { return esperar(2200); }).then(function () {
      dato.antes = memoria();
      var q = Promise.resolve();
      LISTA.forEach(function (s) {
        var k;
        for (k = 0; k < 10; k++) q = q.then(function () { ir(s); return esperar(60); }).then(function () { ir('portada'); return esperar(30); });
      });
      return q;
    }).then(function () { return esperar(2200); }).then(function () {
      var a = dato.antes, b = dato.despues = memoria();
      exigir(b.piezas <= a.piezas, 'la memoria de piezas creció al entrar y salir 10 veces', [a.piezas, b.piezas]);
      exigir(b.bytes <= a.bytes * 1.01 + 65536, 'los bytes de piezas crecieron al entrar y salir 10 veces', [a.bytes, b.bytes]);
      exigir(b.suscritos === null || b.suscritos <= a.suscritos, 'quedaron suscritos en PP.reloj', [a.suscritos, b.suscritos]);
      exigir(b.losas === 0 && b.bytesLosas === 0, 'quedaron losas de diorama vivas en la portada', b);
      exigir(b.animando === null || b.animando === 0, 'quedaron animaciones vivas en la portada', b.animando);
      exigir(b.variantes === null || a.variantes === null || b.variantes <= a.variantes, 'las variantes de partículas crecieron', [a.variantes, b.variantes]);
    });
    /* 3. El picnic entero solo con teclado: un «no» primero (vuelve a la canasta) y después las cuatro. */
    var gemas0 = 0;
    p = p.then(function () { gemas0 = gemasJunto; ir('junto'); return hasta(function () { return actual.fase === 'jugar'; }, 15000); }).then(function (ok) {
      var F = actual, J = F.J;
      exigir(ok, 'el picnic no llegó a la fase de juego', F.fase);
      if (!ok || !J) return null;
      var n0 = J.piezas[0], mala = J.sombras.filter(function (d) { return d.datos.clave !== n0.datos.clave; })[0], casa = { x: n0.x, y: n0.y };
      n0.el.focus(); tecla('Enter');
      return esperar(250).then(function () {
        mala.el.focus(); tecla('Enter');
        return esperar(1000);
      }).then(function () {
        exigir(F.en.donde(n0) === null && Math.abs(n0.x - casa.x) < 2 && Math.abs(n0.y - casa.y) < 2 && n0.elev === 0, 'la comida rechazada no volvió a la canasta', { x: n0.x, y: n0.y, casa: casa, elev: n0.elev });
        exigir(F.fase === 'jugar' && F.M.gemas.n === gemasJunto, 'un «no» cambió algo más que la frase', F.fase);
        var q = Promise.resolve();
        J.piezas.forEach(function (n) {
          q = q.then(function () {
            var d = J.sombras.filter(function (x) { return x.datos.clave === n.datos.clave; })[0];
            n.el.focus(); tecla('Enter');
            return esperar(200).then(function () { d.el.focus(); tecla('Enter'); return esperar(700); });
          });
        });
        return q;
      }).then(function () {
        return hasta(function () { return F.fase === 'gema'; }, 6000).then(function (ok2) {
          exigir(ok2, 'el picnic no terminó con su gema (¿no llegó el alTerminar del confeti?)', F.fase);
          exigir(J.todas(), 'no quedaron todas las comidas en su plato', J.puestas());
          exigir(F.M.gemas.n === gemas0 + 1, 'el contador de gemas no subió una', [gemas0, F.M.gemas.n]);
          dato.picnic = { fase: F.fase, gemas: F.M.gemas.n, puestas: J.puestas() };
        });
      });
    });
    return p.then(function () { return esperar(400); }).then(function () {
      ir('portada');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      return esperar(300);
    }).then(function () { dato.fallas = fallas; return dato; }, function (e) {
      fallas.push('la medida se cortó: ' + (e && e.message ? e.message : e));
      ir('portada');
      dato.fallas = fallas;
      return dato;
    });
  }
  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  /* FPS en «Todo junto»: una comida arrastrada en círculos sobre el diorama (en la fase de juego el muñeco no respira
     ni pasan nubes: la escena solo dibuja lo que mueve el niño). */
  function fps(ms) {
    ms = ms || 3000;
    ir('junto');
    return hasta(function () { return actual.fase === 'jugar'; }, 20000).then(function () {
      var F = actual, E = F.E;
      if (!E || !F.J) return { fpsP5: null, fallas: ['sin escena'] };
      return new Promise(function (listo) {
        var n = F.J.piezas[0], c = n.caja(), p0 = E.aPantalla(c.x + c.w / 2, c.y + c.h / 2), r = E.lienzo.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height * 0.55, rx = r.width * 0.3, ry = r.height * 0.18;
        var tiempos = [], ini = 0, ult = 0, k = 0, c0 = E.estado().cuadros;
        function pe(tipo, x, y) { E.el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 91, pointerType: 'mouse', isPrimary: true, button: 0, buttons: tipo === 'pointerup' ? 0 : 1 })); }
        pe('pointerdown', p0.x, p0.y);
        pe('pointermove', p0.x + 20, p0.y - 20);
        var quitar = PP.reloj.alCuadro(function () {
          var a = performance.now(), s;
          if (!ini) { ini = ult = a; }
          if (k > 5) tiempos.push(a - ult);
          ult = a; k++;
          s = (a - ini) / 1000;
          pe('pointermove', cx + Math.cos(s * 2.2) * rx, cy + Math.sin(s * 2.2) * ry);
          if (a - ini < ms) return true;
          quitar();
          var tomada = F.en.estado().tomada;
          pe('pointerup', cx, cy);
          var p95 = percentil(tiempos, 0.95);
          listo({ fpsP5: +(1000 / p95).toFixed(1), cuadros: E.estado().cuadros - c0, medidos: tiempos.length, nodos: E.estado().nodos,
            tomada: tomada ? tomada.id : null, calidad: PP.calidad ? PP.calidad.estado().nombre : null, dpr: PP.dpr(), lienzo: E.lienzo.width + 'x' + E.lienzo.height });
          return false;
        }, PP.reloj.ORDEN.logica);
      });
    });
  }
  window.__demoSala = {
    ir: ir, secciones: ['portada'].concat(LISTA), medir: medir, fps: fps, memoria: memoria,
    actual: function () { return actual; },
    estado: function () { return { sala: actual && actual.nombre, fase: actual && actual.fase, gemas: gemasJunto, memoria: memoria(), calidad: PP.calidad ? PP.calidad.estado() : null }; }
  };
})();
