/* ============================================================
   DEMO DE assets/papel/calidad.js — página del banco para Chrome real.
   Corre PP.calidad.medir() al abrir, muestra el nivel elegido y los FPS,
   y deja fijar cada nivel con un botón para ver la diferencia en una
   rejilla de piezas y en dos piezas ampliadas.

     node -e "require('./tools/papel/banco').pagina('calidad', { modulos: ['papel.js', 'piezas.js', 'reloj.js', 'calidad.js'], guion: 'tools/papel/demo_calidad.js' })"
     python tools/papel/captura.py _local/papel/calidad.html --perfil celular --salida _local/papel/calidad-celular.png --auditar

   Para los guiones de captura.py deja window.__demoCalidad:
     .alCargar          PP.calidad.estado() y PP.dpr() tal como los dejó calidad.js al cargarse (el punto de partida)
     .limpiezas, .avisos  veces que corrió PP.limpiar() y avisos de alCambiar desde que abrió la página
     .medida            lo que devolvió la medida de arranque (null mientras corre), con su trabajoP95
     .medir(o)          promesa con el resultado de otra medida (con esperar: true si no se dice otra cosa)
     .animar(ms, carga) gira la rejilla ms milisegundos con vigilar() prendido; promesa con
                        { fpsP5, cuadros, estado } medidos por la propia demo. carga repite el dibujo
                        esa cantidad de veces por cuadro, para forzar cuadros lentos y ver bajar el nivel
   Los textos de esta página son de la herramienta, no del motor.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, Q = PP && PP.calidad, banco = document.getElementById('banco');
  if (!PP || !Q) { banco.textContent = 'Falta assets/papel/calidad.js'; return; }
  var C = PP.catalogo || {};
  var demo = window.__demoCalidad = { medida: null, limpiezas: 0, avisos: [] };
  /* Lo que calidad.js dejó puesto al cargarse, antes de que esta página dibuje nada. */
  demo.alCargar = Q.estado(); demo.alCargar.dpr = PP.dpr();
  /* Contadores para los guiones: cuántas veces se botan las piezas y qué avisos salen. */
  var limpiar0 = PP.limpiar;
  PP.limpiar = function () { demo.limpiezas++; return limpiar0.apply(this, arguments); };
  Q.alCambiar(function (n, antes, motivo) { demo.avisos.push([n, antes, motivo]); });

  /* ---------- Página ---------- */
  var estilo = document.createElement('style');
  estilo.textContent =
    '#banco h1{font-size:20px;margin:4px 0 6px}' +
    '#banco p{margin:4px 0;font-size:14px;line-height:1.35}' +
    '.dc-datos{background:#FFF6DC;border:2px solid #6E5233;border-radius:10px;padding:8px 10px;margin:6px 0}' +
    '.dc-datos b{font-weight:800}' +
    '.dc-fila{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}' +
    '.dc-b{min-height:48px;min-width:88px;padding:6px 12px;font:inherit;font-size:16px;font-weight:700;color:#1E1426;background:#FFF6DC;' +
      'border:2px solid #6E5233;border-radius:10px;cursor:pointer}' +
    '.dc-b[aria-pressed="true"]{background:#1E1426;color:#FFF6DC;border-color:#1E1426;text-decoration:underline}' +
    '.dc-b:focus-visible{outline:3px solid #1B5FA8;outline-offset:2px}' +
    '.dc-b[disabled]{opacity:.6;cursor:default}' +
    '#dc-lienzo{display:block;width:100%;border-radius:10px}';
  document.head.appendChild(estilo);

  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; }
  banco.appendChild(el('h1', '', 'Calidad adaptable'));
  var datos = el('div', 'dc-datos'); banco.appendChild(datos);
  var lineas = [el('p'), el('p'), el('p'), el('p')];
  lineas.forEach(function (p) { datos.appendChild(p); });
  var fila = el('div', 'dc-fila'); banco.appendChild(fila);
  var botones = Q.niveles.map(function (def, i) {
    var b = el('button', 'dc-b', def.nombre.charAt(0).toUpperCase() + def.nombre.slice(1));
    b.type = 'button';
    b.addEventListener('click', function () { Q.fijar(i, 'botón'); pintar(); });
    fila.appendChild(b);
    return b;
  });
  var bMedir = el('button', 'dc-b', 'Medir otra vez'); bMedir.type = 'button'; fila.appendChild(bMedir);
  var bAnimar = el('button', 'dc-b', 'Animar 3 s'); bAnimar.type = 'button'; fila.appendChild(bAnimar);
  banco.appendChild(el('p', '', 'La rejilla va a tamaño real. Debajo, dos piezas ampliadas ×3: ahí se ve la resolución de cada nivel.'));
  var lienzo = el('canvas'); lienzo.id = 'dc-lienzo'; banco.appendChild(lienzo);
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute('aria-label', 'Rejilla de piezas de papel y dos piezas ampliadas tres veces');

  /* ---------- Piezas de la rejilla ---------- */
  var RECETAS = [
    function () { return C.tarjeta({ texto: '47' }); }, function () { return C.gema({}); }, function () { return C.dado({}); },
    function () { return C.moneda({}); }, function () { return C.casa({}); }, function () { return C.arbol({}); },
    function () { return C.nube({}); }, function () { return C.engranaje({}); }, function () { return C.reloj({}); },
    function () { return C.ladrillo({}); }, function () { return C.ficha({}); }, function () { return C.tuerca({}); }
  ];
  var COLORES = ['#E07A3F', '#3F8FA6', '#E8B93B', '#6FA35B'];
  function sueltas() {     /* por si el catálogo no está: cuatro formas del núcleo */
    var F = PP.formas;
    return [F.rect(64, 44), F.poligono(6, 30), F.estrella(32), F.circulo(26)].map(function (f, i) {
      var p = PP.pieza({ forma: f, color: COLORES[i], altura: 3, clave: 'demo-calidad:' + i });
      if (p) p.dibujar = function (ctx, x, y, a) { PP.dibujar(ctx, p, x, y, a); };
      return p;
    });
  }
  /* Caja del dibujo de una pieza o de un grupo, respecto a su origen. */
  function caja(pz) {
    var partes = pz.partes || [[pz, 0, 0]], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    partes.forEach(function (q) {
      var p = q[0]; if (!p || !p.lienzo) return;
      x0 = Math.min(x0, q[1] - p.ox); y0 = Math.min(y0, q[2] - p.oy);
      x1 = Math.max(x1, q[1] - p.ox + p.ancho); y1 = Math.max(y1, q[2] - p.oy + p.alto);
    });
    return x1 < x0 ? null : { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
  function piezas() {
    var lista = [];
    RECETAS.forEach(function (f) {
      var p = null;
      try { p = f(); } catch (e) { p = null; }
      if (p && p.dibujar && caja(p)) lista.push(p);
    });
    if (lista.length < 4) sueltas().forEach(function (p) { if (p) lista.push(p); });
    return lista;
  }

  /* ---------- Dibujo ---------- */
  var CELDA = 90, LUPA = 3, ALTO_LUPA = 250;
  var lista = [], fondo = null, W = 0, H = 0, cols = 1, giro = 0;
  function armar() {
    W = Math.max(200, Math.floor(banco.clientWidth - 16));
    CELDA = W < 500 ? 80 : 90; ALTO_LUPA = W < 500 ? 190 : 250;     /* en el celular todo cabe sin scroll */
    lista = piezas();
    cols = Math.max(1, Math.floor(W / CELDA));
    H = Math.ceil(lista.length / cols) * CELDA + ALTO_LUPA;
    var dpr = PP.dpr();
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    lienzo.style.height = H + 'px';
    fondo = PP.tablero(W, H);
  }
  function unaPieza(g, p, x, y, lado, angulo) {
    var c = caja(p), s = Math.min(lado / c.w, lado / c.h);
    g.save(); g.translate(x, y); if (angulo) g.rotate(angulo); g.scale(s, s);
    p.dibujar(g, -c.cx, -c.cy);
    g.restore();
  }
  function dibujar() {
    var g = lienzo.getContext('2d'), dpr = PP.dpr();
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fondo) g.drawImage(fondo.lienzo, 0, 0, W, H); else g.clearRect(0, 0, W, H);
    var margen = (W - cols * CELDA) / 2;
    for (var i = 0; i < lista.length; i++) {
      var x = margen + (i % cols + 0.5) * CELDA, y = (Math.floor(i / cols) + 0.5) * CELDA;
      unaPieza(g, lista[i], x, y, Math.min(CELDA - 8, caja(lista[i]).w), i % 3 === 0 ? giro : 0);
    }
    /* Las dos primeras, ampliadas: el mismo mapa de bits estirado ×3. */
    var y0 = H - ALTO_LUPA / 2;
    for (var k = 0; k < 2 && k < lista.length; k++) {
      var c = caja(lista[k]);
      unaPieza(g, lista[k], W / 2 + (k ? 1 : -1) * Math.min(W / 4, 170), y0, Math.min(ALTO_LUPA - 10, c.w * LUPA, W / 2 - 10), 0);
    }
  }

  /* ---------- Textos ---------- */
  function siNo(v) { return v ? 'sí' : 'no'; }
  function pintar() {
    var e = Q.estado(), a = PP.ajustes, m = demo.medida;
    lineas[0].innerHTML = '';
    lineas[0].appendChild(el('b', '', 'Nivel: ' + e.nombre + ' (' + e.nivel + ')'));
    lineas[0].appendChild(document.createTextNode(' · motivo: ' + e.motivo + ' · punto de partida: ' + Q.niveles[Q.partida()].nombre));
    lineas[1].textContent = 'Al cargar: ' + demo.alCargar.nombre + '. ' + (!m ? 'Midiendo…' : m.medido
      ? 'Medida: percentil 5 de ' + m.fpsP5 + ' FPS en ' + m.cuadros + ' cuadros' +
        (typeof m.trabajoP95 === 'number' ? ', trabajo de CPU ' + m.trabajoP95 + ' ms por cuadro (percentil 95)' : '') + ' → ' + m.nombre
      : 'No se midió (' + m.motivo + '): queda ' + m.nombre) + ' · piezas botadas ' + demo.limpiezas + (demo.limpiezas === 1 ? ' vez' : ' veces');
    lineas[2].textContent = 'Piezas a ×' + PP.dpr() + ' (pantalla ×' + (window.devicePixelRatio || 1) + ', tope ×' + a.dprMax + ') · partículas ' + a.particulas +
      ' · sombras vivas ' + siNo(a.sombrasVivas) + ' · parallax ' + siNo(a.parallax) + ' · movimiento ' + siNo(a.movimiento);
    lineas[3].textContent = e.vigilando ? 'Vigilancia: ' + (e.cuadros ? 'percentil 5 de ' + e.fpsP5 + ' FPS, ' + e.cuadros + ' cuadros vistos' : 'sin cuadros todavía (nadie anima)') : 'Vigilancia apagada';
    botones.forEach(function (b, i) { b.setAttribute('aria-pressed', i === e.nivel ? 'true' : 'false'); });
  }
  function todo() { armar(); dibujar(); pintar(); }
  Q.alCambiar(todo);

  /* ---------- Medir y animar ---------- */
  demo.medir = function (o) {
    return new Promise(function (listo) {
      demo.medida = null; pintar();
      o = o || {};
      if (o.esperar === undefined) o.esperar = true;      /* abierta en segundo plano, mide al pasar a la vista */
      Q.medir(o, function (r) { demo.medida = r; todo(); listo(r); });
    });
  };
  demo.animar = function (ms, carga) {
    return new Promise(function (listo) {
      var dts = [], t = 0;
      bAnimar.disabled = true;
      PP.reloj.alCuadro(function girar(dt) {
        t += dt; giro += dt * 0.004;
        for (var k = 0; k < (carga || 0); k++) dibujar();     /* carga de más, para forzar cuadros lentos */
        dibujar();
        if (dts.length || t > dt) dts.push(dt);       /* el primer dt lo inventa el reloj al despertar */
        if (t < ms) return true;
        PP.reloj.quitar(girar);
        bAnimar.disabled = false; giro = 0; dibujar(); pintar();
        var d = Q._decidir(dts);
        listo({ fpsP5: d.fpsP5, cuadros: d.cuadros, estado: Q.estado() });
        return false;
      }, PP.reloj.ORDEN.escena);
    });
  };
  bMedir.addEventListener('click', function () { demo.medir(); });
  bAnimar.addEventListener('click', function () { demo.animar(3000); });
  window.addEventListener('resize', todo);

  todo();
  demo.medir().then(function () { Q.vigilar(); pintar(); });
})();
