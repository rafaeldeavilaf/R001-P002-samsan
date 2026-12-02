/* Página de banco de assets/papel/entrada.js (se arma con banco.pagina y se mira con captura.py).
   Cinco tarjetas y cinco huecos: van de menor a mayor. Cada hueco recibe una sola tarjeta (acepta) y solo
   la que le toca (alSoltar): la equivocada se sacude y vuelve, sin castigo. Se juega entera con ratón, con
   dedo o solo con teclado (Tab, Enter o espacio, flechas, Escape).
     window.__demoEntrada.medir()        -> Promise de { fallas: [...], ... }: se juega a sí misma con eventos
                                            de puntero y de teclado hechos por código y comprueba el resultado
     window.__demoEntrada.estado()       -> dónde está cada tarjeta y cada hueco, en px de la ventana
     window.__demoEntrada.reiniciar()    -> todo a la bandeja
     window.__demoEntrada.fpsPreparar()  -> monta abajo una escena de 150 nodos con una pieza para arrastrar
     window.__demoEntrada.fpsMedir(ms, solo) -> Promise de { fpsP5, ... } mientras se arrastra (solo: la arrastra la página)
   El ratón, el dedo y el teclado de verdad los pone _local/papel/entrada_chrome.py (Playwright). */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL, C = PP.catalogo;
  var banco = document.getElementById('banco');
  var css = document.createElement('style');
  css.textContent = '.de-t{font-size:15px;font-weight:800;margin:4px 0}.de-s{font-size:14px;margin:4px 0;min-height:20px}' +
    '.de-c{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}' +
    '.de-b{min-height:44px;min-width:44px;padding:6px 14px;font:800 14px system-ui,sans-serif;color:#1E1426;background:#FFF6DC;border:2px solid #1E1426;border-radius:8px;cursor:pointer}' +
    '.de-b[aria-pressed="true"]{background:#1E1426;color:#FFF6DC}' +
    '.de-b:focus-visible{outline:3px solid #1E1426;outline-offset:2px}' +   /* anillo oscuro y separado: contrasta 3:1 con el fondo */
    '.ver-espejo .pp-espejo__b{background:rgba(30,20,38,.14);outline:2px dashed #1E1426;outline-offset:-2px}';
  document.head.appendChild(css);
  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; }

  banco.appendChild(el('p', 'de-t', 'Put the cards in the slots, smallest first. Drag, tap and tap, or use the keyboard.'));
  var marco = el('div');
  banco.appendChild(marco);
  var linea = el('p', 'de-s');
  linea.setAttribute('aria-live', 'polite');
  banco.appendChild(linea);
  var controles = el('div', 'de-c');
  banco.appendChild(controles);

  /* ================= La escena: dos distribuciones, horizontal y vertical ================= */
  var E = PP.escena(marco, { ancho: 800, alto: 450, nombre: 'Card table' });
  var VALORES = [38, 12, 61, 25, 47];                       /* como salen en la bandeja */
  var ORDEN = VALORES.slice().sort(function (a, b) { return a - b; });
  var HW = 76, HH = 92;                                     /* hueco, en unidades lógicas */
  var huecos = [], tarjetas = [], marcos = [], ocupa = {}, ultimo = '', eventos = [];

  /* El hueco se dibuja una vez en un lienzo aparte (PP.hueco usa sombras) y por cuadro solo se copia. */
  function mapaHueco(w, h, o) {
    var d = PP.dpr(), c = document.createElement('canvas'), g;
    c.width = Math.ceil((w + 8) * d); c.height = Math.ceil((h + 8) * d);
    g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    PP.hueco(g, 4, 4, w, h, o);
    return c;
  }
  var mapa = mapaHueco(HW, HH), mapaVivo = mapaHueco(HW, HH, { fondo: '#8E6C42', borde: '#1E1426' });
  function dibujarHueco(ctx, n) { ctx.drawImage(n.datos.vivo ? mapaVivo : mapa, -HW / 2 - 4, -HH / 2 - 4, HW + 8, HH + 8); }
  /* Resalte propio del juego, que no es solo color: un marco grueso de trazos alrededor del hueco candidato. */
  function dibujarMarco(ctx) {
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = '#1E1426'; ctx.setLineDash([10, 7]);
    ctx.strokeRect(-HW / 2 - 6, -HH / 2 - 6, HW + 12, HH + 12); ctx.restore();
  }

  var k;
  for (k = 0; k < 5; k++) {
    huecos.push(E.nodo({ id: 'hueco-' + (k + 1), dibujar: dibujarHueco, tam: { w: HW, h: HH, cx: 0, cy: 0 }, toque: true, nombre: 'Slot ' + (k + 1), orden: 10 + k, datos: { k: k, vivo: false } }));
    marcos.push(E.nodo({ dibujar: dibujarMarco, tam: { w: HW + 12, h: HH + 12, cx: 0, cy: 0 }, visible: false, z: 1 }));
  }
  for (k = 0; k < 5; k++) {
    tarjetas.push(E.nodo({ id: 'tarjeta-' + VALORES[k], pieza: C.tarjeta({ texto: String(VALORES[k]) }), toque: true, nombre: 'Card ' + VALORES[k], orden: 1 + k, z: 2, datos: { v: VALORES[k], i: k } }));
  }
  /* «Otra vez»: un disco de cartón con una flecha en círculo, dibujado por código (se lee sin texto ni color). */
  function dibujarOtra(ctx) {
    var R = 24;
    ctx.save();
    ctx.fillStyle = 'rgba(30,20,38,.28)'; ctx.beginPath(); ctx.arc(2, 3, R, 0, Math.PI * 2); ctx.fill();   /* sombra abajo a la derecha */
    ctx.fillStyle = '#F4E9D3'; ctx.strokeStyle = '#1E1426'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 12, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
    /* Punta de la flecha al final del arco, en sentido horario. */
    var a = -Math.PI * 0.35, px = Math.cos(a) * 12, py = Math.sin(a) * 12;
    ctx.fillStyle = '#1E1426'; ctx.beginPath();
    ctx.moveTo(px + 8, py - 1); ctx.lineTo(px - 4, py - 7); ctx.lineTo(px - 2, py + 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  var otra = E.nodo({ id: 'otra-vez', dibujar: dibujarOtra, tam: { w: 54, h: 54, cx: 0, cy: 0 }, toque: true, nombre: 'Start again', orden: 20 });

  /* Dónde va cada cosa según la forma del contenedor. */
  function sitio(i, fila) {
    if (E.ancho > E.alto) return { x: 160 + i * 120, y: fila === 0 ? 150 : 330 };
    return { x: 44 + i * 78, y: fila === 0 ? 150 : 400 };
  }
  var distribuyendo = false;
  function distribuir() {
    var i, p, n, d, vertical;
    if (distribuyendo) return;
    distribuyendo = true;
    vertical = !!E.vertical;
    if (vertical !== (E.ancho < E.alto)) {
      if (en) en.soltarTodo();
      E.reajustar(vertical ? { ancho: 400, alto: 540 } : { ancho: 800, alto: 450 });
    }
    for (i = 0; i < 5; i++) {
      p = sitio(i, 0);
      PP.anim.pararTodo(huecos[i]);
      /* En vertical los huecos van más juntos: un poco más chicos, para que quede aire entre ellos. */
      huecos[i].pon({ x: p.x, y: p.y, escala: vertical ? 0.92 : 1 }); marcos[i].pon({ x: p.x, y: p.y, escala: vertical ? 0.92 : 1 });
    }
    for (i = 0; i < 5; i++) {
      n = tarjetas[i]; d = en ? en.donde(n) : null;
      p = d ? { x: d.x, y: d.y } : sitio(n.datos.i, 1);
      if (en && en.estado().tomada === n) en.soltarTodo();
      PP.anim.pararTodo(n);
      n.pon({ x: p.x, y: p.y, elev: 0 });
      n.casa = { x: p.x, y: p.y };                       /* la casa es del juego: se mueve con la distribución */
    }
    otra.pon(E.ancho > E.alto ? { x: 752, y: 48 } : { x: 356, y: 44 });
    distribuyendo = false;
  }

  function contar() { var c = 0, i; for (i = 0; i < 5; i++) if (ocupa[huecos[i].id]) c++; return c; }
  function decir() {
    var e = en.estado(), c = contar();
    linea.textContent = (c === 5 ? 'All five cards are in order.' : c + ' of 5 cards placed.') + (ultimo ? ' ' + ultimo : '') +
      (e.tomada ? ' Holding ' + e.tomada.nombre + ' (' + ({ arrastre: 'drag', toque: 'tap', teclado: 'keyboard' }[e.modo] || e.modo) + ').' : '') + (e.candidato ? ' Over ' + e.candidato.nombre + '.' : '');
  }
  function anotar(que, a, b) { eventos.push(que + ':' + (a ? a.id : '-') + (b ? '>' + (b.id || b) : '')); if (eventos.length > 60) eventos.shift(); }

  /* ================= La entrada ================= */
  var en = PP.entrada(E, {
    alTomar: function (n, como) { ultimo = ''; anotar('tomar', n, como); decir(); },
    alCancelar: function (n, motivo) { ultimo = n.nombre + ' went back.'; anotar('cancelar', n, motivo); decir(); },
    alPosar: function (n, d) { anotar('posar', n, d); decir(); },
    alVolver: function (n) { anotar('volver', n); decir(); },
    alEntrar: function (d, n) { d.datos.vivo = true; marcos[d.datos.k].visible = true; E.pedir(); anotar('entrar', d, n); decir(); },
    alSalir: function (d, n) { d.datos.vivo = false; marcos[d.datos.k].visible = false; E.pedir(); anotar('salir', d, n); decir(); }
  });
  function alSoltar(n, d, como) {
    var i;
    anotar('soltar', n, d);
    if (ORDEN[d.datos.k] !== n.datos.v) { ultimo = n.nombre + ' does not go in ' + d.nombre + '. Try another slot.'; decir(); return false; }
    for (i = 0; i < 5; i++) if (ocupa[huecos[i].id] === n) ocupa[huecos[i].id] = null;
    ocupa[d.id] = n;
    ultimo = n.nombre + ' is in ' + d.nombre + '.';
    decir();
    return true;
  }
  tarjetas.forEach(function (n) { en.tomable(n, { alSoltar: alSoltar }); });
  huecos.forEach(function (d) { en.destino(d, { acepta: function (n, dd) { return !ocupa[dd.id] || ocupa[dd.id] === n; }, casa: true }); });
  function reiniciar() {
    var i, p, n;
    en.soltarTodo();
    ocupa = {}; ultimo = '';
    for (i = 0; i < 5; i++) {
      n = tarjetas[i]; p = sitio(n.datos.i, 1);
      n.casa = { x: p.x, y: p.y };
      en.quitar(n); en.tomable(n, { alSoltar: alSoltar });   /* quitar y volver a registrar olvida en qué hueco estaba */
      PP.anim.posar(n, p.x, p.y);
    }
    decir();
  }
  en.tocable(otra, function () { anotar('tocar', otra); reiniciar(); });

  distribuir();
  E.alCambiarTamano(distribuir);
  decir();

  /* ================= Controles de la página (HTML) ================= */
  function boton(texto, alPulsar, conmuta) {
    var b = el('button', 'de-b', texto);
    b.type = 'button';
    if (conmuta) b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var v;
      if (conmuta) { v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v ? 'true' : 'false'); alPulsar(v); }
      else alPulsar();
    });
    controles.appendChild(b);
    return b;
  }
  boton('Start again', reiniciar);
  boton('Flat shadows', function (v) { PP.ajustes.sombrasVivas = !v; E.pedir(); }, true);
  boton('Less motion', function (v) { PP.ajustes.movimiento = !v; }, true);
  boton('Lock', function (v) { en.bloquear(v); decir(); }, true);
  boton('Show touch areas', function (v) { document.body.classList.toggle('ver-espejo', v); }, true);

  /* Para comprobar que mantener el dedo no abre el menú ni selecciona texto. */
  var menus = 0;
  document.addEventListener('contextmenu', function (ev) { if (!ev.defaultPrevented) menus++; });

  /* ================= Lo que mide el verificador ================= */
  function caja(n) {
    var c = n.caja(), a, b;
    if (!c) return null;
    a = E.aPantalla(c.x, c.y, n.capa); b = E.aPantalla(c.x + c.w, c.y + c.h, n.capa);
    return { x: +a.x.toFixed(1), y: +a.y.toFixed(1), w: +(b.x - a.x).toFixed(1), h: +(b.y - a.y).toFixed(1), cx: +((a.x + b.x) / 2).toFixed(1), cy: +((a.y + b.y) / 2).toFixed(1) };
  }
  function estado() {
    var e = en.estado(), r = E.lienzo.getBoundingClientRect(), act = document.activeElement;
    return {
      tomada: e.tomada ? e.tomada.id : null, modo: e.modo, candidato: e.candidato ? e.candidato.id : null, arrastrando: e.arrastrando, bloqueada: e.bloqueada,
      colocadas: contar(), ultimo: ultimo, eventos: eventos.slice(), menus: menus, seleccion: String(window.getSelection ? window.getSelection() : ''),
      foco: act && act.getAttribute ? act.getAttribute('data-nodo') : null, vertical: E.vertical, escalaCss: +E.escalaCss.toFixed(4),
      lienzo: { x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) },
      tarjetas: tarjetas.map(function (n) {
        var c = caja(n), d = en.donde(n);
        return { id: n.id, v: n.datos.v, cx: c.cx, cy: c.cy, w: c.w, h: c.h, elev: +n.elev.toFixed(3), escala: +n.escala.toFixed(3), en: d ? d.id : null,
          casa: E.aPantalla(n.casa.x, n.casa.y), toque: n.el ? getComputedStyle(n.el).touchAction : null };
      }),
      huecos: huecos.map(function (n) { var c = caja(n); return { id: n.id, k: n.datos.k, cx: c.cx, cy: c.cy, w: c.w, h: c.h, elev: +n.elev.toFixed(3), escala: +n.escala.toFixed(3), ocupado: ocupa[n.id] ? ocupa[n.id].id : null, vivo: n.datos.vivo }; }),
      otra: caja(otra), cuadros: E.estado().cuadros
    };
  }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function quieta() { return espera(900); }                 /* lo que tarda en asentarse el vuelo más largo */
  /* Eventos hechos por código: prueban el camino de entrada.js, no el del navegador (ese lo pone Playwright). */
  var serieP = 40;
  function ev(tipo, x, y, extra) {
    var o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: tipo === 'pointerup' ? 0 : 1, pointerId: serieP, pointerType: 'mouse', isPrimary: true }, k2;
    for (k2 in (extra || {})) o[k2] = extra[k2];
    (document.elementFromPoint(x, y) || E.el).dispatchEvent(new PointerEvent(tipo, o));
  }
  function arrastrar(x0, y0, x1, y1, extra, pasos) {
    var i, n = pasos || 8;
    serieP++;
    ev('pointerdown', x0, y0, extra);
    return espera(30).then(function () {
      var p = Promise.resolve();
      for (i = 1; i <= n; i++) (function (t) { p = p.then(function () { ev('pointermove', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, extra); return espera(20); }); })(i / n);
      return p;
    });
  }
  function tocar(x, y, extra) { serieP++; ev('pointerdown', x, y, extra); ev('pointerup', x, y, extra); }
  function tecla(key) {
    var a = document.activeElement || document.body;
    a.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
    a.dispatchEvent(new KeyboardEvent('keyup', { key: key, bubbles: true, cancelable: true }));
  }
  function T(e, v) { var i; for (i = 0; i < e.tarjetas.length; i++) if (e.tarjetas[i].v === v) return e.tarjetas[i]; return null; }

  async function medir() {
    var fallas = [], dato = {}, e, t, h, a, b, c0;
    function exigir(cond, que, det) { if (!cond) fallas.push(que + (det !== undefined ? ' -> ' + JSON.stringify(det) : '')); }
    function cerca(x, y, m) { return Math.abs(x - y) <= (m === undefined ? 1.5 : m); }
    PP.ajustes.movimiento = true; PP.ajustes.sombrasVivas = true; en.bloquear(false);
    reiniciar(); await quieta();

    /* 1. Zonas de toque y touch-action del espejo. */
    e = estado();
    dato.botones = Array.prototype.map.call(E.espejo.children, function (bt) {
      var r = bt.getBoundingClientRect();
      return { nodo: bt.getAttribute('data-nodo'), w: +r.width.toFixed(1), h: +r.height.toFixed(1), toque: getComputedStyle(bt).touchAction };
    });
    exigir(dato.botones.length === 11, 'el espejo no tiene los 11 botones (5 tarjetas, 5 huecos y «otra vez»)', dato.botones.length);
    dato.botones.forEach(function (bt) {
      exigir(bt.w >= 43.9 && bt.h >= 43.9, 'botón de menos de 44 px', bt);
      exigir(bt.toque === (/^tarjeta/.test(bt.nodo) ? 'none' : 'manipulation'), 'touch-action del botón', bt);
    });
    exigir(getComputedStyle(E.el).userSelect === 'none', 'la escena deja seleccionar texto', getComputedStyle(E.el).userSelect);

    /* 2. Arrastre: menos de 8 px no levanta; después sigue al puntero sin perder el punto de agarre. */
    t = T(e, 38); h = e.huecos[0];
    serieP++; ev('pointerdown', t.cx + 5, t.cy + 7); ev('pointermove', t.cx + 9, t.cy + 10); await espera(60);
    a = estado();
    exigir(a.tomada === null && cerca(T(a, 38).cx, t.cx, 0.5), 'un movimiento de 5 px ya tomó la pieza', a.tomada);
    ev('pointermove', t.cx + 65, t.cy - 43); await espera(260);
    a = estado();
    exigir(a.tomada === 'tarjeta-38' && a.modo === 'arrastre' && T(a, 38).elev > 0.9, 'al pasar de 8 px la pieza no quedó tomada y levantada', [a.tomada, a.modo, T(a, 38).elev]);
    /* Levantada, la cara sube un poco (hasta 6 unidades): por eso el margen. */
    exigir(cerca(T(a, 38).cx - t.cx, 60, 2) && cerca(T(a, 38).cy - t.cy, -50, 10 * E.escalaCss + 2), 'la pieza no siguió al puntero conservando el agarre', [T(a, 38).cx - t.cx, T(a, 38).cy - t.cy]);
    /* 3. La tarjeta equivocada sobre el hueco 1: candidato, rechazo y vuelta a casa. */
    ev('pointermove', h.cx + 5, h.cy + 7); await espera(200);
    a = estado();
    exigir(a.candidato === 'hueco-1' && a.huecos[0].vivo && a.huecos[0].escala > h.escala * 1.04, 'el hueco bajo la pieza no quedó de candidato y resaltado', [a.candidato, a.huecos[0]]);
    ev('pointerup', h.cx + 5, h.cy + 7); await espera(120);
    a = estado();
    exigir(a.tomada === null && a.candidato === null && !a.huecos[0].vivo, 'tras soltar quedó algo tomado o resaltado', [a.tomada, a.candidato]);
    await quieta();
    a = estado();
    exigir(cerca(T(a, 38).cx, t.cx) && cerca(T(a, 38).cy, t.cy) && T(a, 38).elev === 0 && a.colocadas === 0, 'la tarjeta equivocada no volvió a su casa', T(a, 38));
    exigir(a.huecos[0].escala === h.escala && a.huecos[0].elev === 0, 'el hueco no volvió a su tamaño', a.huecos[0]);
    dato.rechazo = a.eventos.slice(-6);

    /* 4. La correcta, soltada cerca (no encima): el imán la lleva y queda centrada. */
    t = T(a, 12);
    await arrastrar(t.cx - 6, t.cy + 4, h.cx - 6, h.cy + 4 + h.h * 0.5 + 20);       /* el centro queda 20 px por debajo del borde del hueco */
    b = estado();
    exigir(b.candidato === 'hueco-1', 'soltar cerca del hueco no lo dejó de candidato (imán)', b.candidato);
    ev('pointerup', h.cx - 6, h.cy + 4 + h.h * 0.5 + 20); await quieta();
    a = estado();
    exigir(T(a, 12).en === 'hueco-1' && cerca(T(a, 12).cx, h.cx) && cerca(T(a, 12).cy, h.cy) && T(a, 12).elev === 0, 'la tarjeta no quedó centrada en el hueco', [T(a, 12), h]);
    exigir(cerca(T(a, 12).casa.x, h.cx, 3), 'la casa de la tarjeta no pasó a ser el hueco', T(a, 12).casa);

    /* 5. Soltar lejos de todo: vuelve a casa sin sacudir. */
    t = T(a, 61);
    await arrastrar(t.cx, t.cy, a.lienzo.x + a.lienzo.w * 0.5, a.lienzo.y + a.lienzo.h * 0.62);
    ev('pointerup', a.lienzo.x + a.lienzo.w * 0.5, a.lienzo.y + a.lienzo.h * 0.62); await quieta();
    a = estado();
    exigir(cerca(T(a, 61).cx, t.cx) && cerca(T(a, 61).cy, t.cy) && /cancelar:tarjeta-61>sin-destino/.test(a.eventos.join(' ')), 'soltar lejos no devolvió la pieza a casa', T(a, 61));

    /* 6. Con dedo: sube 40 px de pantalla sobre el dedo, de a poco. */
    t = T(a, 25); h = a.huecos[1];
    serieP++; ev('pointerdown', t.cx, t.cy, { pointerType: 'touch' }); ev('pointermove', t.cx + 30, t.cy - 30, { pointerType: 'touch' });
    await espera(30);
    b = estado();
    await espera(400);
    c0 = estado();
    exigir(T(b, 25).cy > T(c0, 25).cy + 5, 'la subida sobre el dedo fue un salto, no una transición', [T(b, 25).cy, T(c0, 25).cy]);
    exigir(cerca(T(c0, 25).cy, t.cy - 30 - 40, 10 * E.escalaCss + 2) && cerca(T(c0, 25).cx, t.cx + 30, 2), 'con dedo la pieza no quedó 40 px arriba', [T(c0, 25).cx - t.cx, T(c0, 25).cy - t.cy]);
    /* Otro dedo no cuenta. */
    ev('pointerdown', T(c0, 47).cx, T(c0, 47).cy, { pointerType: 'touch', pointerId: 999, isPrimary: false });
    ev('pointerup', T(c0, 47).cx, T(c0, 47).cy, { pointerType: 'touch', pointerId: 999, isPrimary: false });
    exigir(estado().tomada === 'tarjeta-25', 'un segundo dedo cambió la pieza tomada', estado().tomada);
    /* pointercancel: a casa sin sacudir. */
    E.el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: serieP, pointerType: 'touch' }));
    await quieta();
    a = estado();
    exigir(a.tomada === null && cerca(T(a, 25).cx, t.cx) && cerca(T(a, 25).cy, t.cy), 'pointercancel no devolvió la pieza a casa', T(a, 25));

    /* 7. Tocar y tocar: pieza, otra pieza, hueco. Y tocar fuera. */
    tocar(T(a, 38).cx, T(a, 38).cy); await espera(250);
    exigir(estado().tomada === 'tarjeta-38' && estado().modo === 'toque', 'un toque no dejó la pieza tomada', estado().tomada);
    tocar(T(a, 25).cx, T(a, 25).cy); await espera(250);
    exigir(estado().tomada === 'tarjeta-25', 'tocar otra pieza no cambió la tomada', estado().tomada);
    tocar(h.cx, h.cy); await quieta();
    a = estado();
    exigir(T(a, 25).en === 'hueco-2' && cerca(T(a, 25).cx, h.cx) && cerca(T(a, 25).cy, h.cy), 'tocar el hueco no llevó la pieza', T(a, 25));
    tocar(T(a, 47).cx, T(a, 47).cy); await espera(200);
    tocar(a.lienzo.x + 6, a.lienzo.y + a.lienzo.h - 6); await quieta();
    exigir(estado().tomada === null && /cancelar:tarjeta-47>fuera/.test(estado().eventos.join(' ')), 'tocar fuera no devolvió la pieza', estado().eventos.slice(-4));

    /* 8. Teclado: Enter toma, flechas van al hueco, Enter suelta, el foco pasa a la siguiente pieza. */
    a = estado();
    tarjetas[0].el.focus(); tecla('Enter'); await espera(250);                    /* tarjeta 38 → hueco 3 */
    exigir(estado().tomada === 'tarjeta-38' && estado().modo === 'teclado', 'Enter no tomó la pieza', estado().tomada);
    tecla('ArrowUp'); b = estado();
    exigir(/^hueco-/.test(b.foco || '') && b.candidato === b.foco, 'la flecha no llevó el foco a un hueco libre (y candidato)', [b.foco, b.candidato]);
    tecla('ArrowRight'); tecla('ArrowRight'); tecla('ArrowLeft');
    tecla('ArrowRight'); tecla('ArrowRight'); tecla('ArrowRight');               /* con vuelta: 3, 4, 5, 3... (1 y 2 ocupados no cuentan) */
    b = estado(); dato.focoFlechas = b.foco;
    exigir(/^hueco-[345]$/.test(b.foco || ''), 'las flechas pasaron por un hueco ocupado', b.foco);
    huecos[2].el.focus(); tecla(' '); await quieta();
    a = estado();
    exigir(T(a, 38).en === 'hueco-3' && cerca(T(a, 38).cx, a.huecos[2].cx), 'espacio no soltó la pieza en el hueco enfocado', T(a, 38));
    exigir(/^tarjeta-(61|47)$/.test(a.foco || ''), 'tras soltar, el foco no pasó a la siguiente pieza libre', a.foco);
    /* Equivocada con teclado: se queda y el foco vuelve a ella. Escape devuelve. */
    tarjetas[2].el.focus(); tecla('Enter'); huecos[3].el.focus(); tecla('Enter'); await quieta();   /* 61 en el hueco 4: no */
    a = estado();
    exigir(T(a, 61).en === null && a.foco === 'tarjeta-61', 'tras el rechazo el foco no volvió a la pieza', [T(a, 61).en, a.foco]);
    tecla('Enter'); await espera(200); tecla('Escape'); await quieta();
    exigir(estado().tomada === null && estado().foco === 'tarjeta-61', 'Escape no devolvió la pieza con el foco en ella', [estado().tomada, estado().foco]);

    /* 9. El tocable: Enter sobre «otra vez» reinicia. Y una escena quieta no dibuja. */
    otra.el.focus(); tecla('Enter'); await quieta();
    a = estado();
    exigir(a.colocadas === 0 && a.tarjetas.every(function (q) { return q.en === null && q.elev === 0; }), 'el tocable no reinició el juego', a.colocadas);
    c0 = E.estado().cuadros; await espera(500);
    dato.cuadrosQuieta = E.estado().cuadros - c0;
    exigir(dato.cuadrosQuieta === 0, 'la escena quieta siguió dibujando', dato.cuadrosQuieta);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    dato.fallas = fallas; dato.vertical = E.vertical; dato.escalaCss = E.escalaCss;
    return dato;
  }

  /* ================= Rendimiento: arrastrar sobre una escena de 150 nodos ================= */
  var F = null;
  function fpsPreparar() {
    if (F) return F.info();
    var d = el('div'), E2, e2, s = 11, i, hacer, pieza, suelta, dest = [];
    d.style.cssText = 'margin-top:10px';
    banco.appendChild(d);
    E2 = PP.escena(d, { ancho: 800, alto: 450, nombre: 'Performance table' });
    hacer = [function () { return C.arbol(); }, function () { return C.casa(); }, function () { return C.arbusto(); }, function () { return C.nube(); },
      function () { return C.tarjeta({ texto: '5' }); }, function () { return C.gema(); }, function () { return C.casa({ color: '#8FB8D9', techo: '#3E5C8A' }); }];
    function azar() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (i = 0; i < 145; i++) E2.nodo({ pieza: hacer[i % hacer.length](), x: 30 + azar() * 740, y: 30 + azar() * 390, escala: 0.55 + azar() * 0.25 });
    for (i = 0; i < 3; i++) dest.push(E2.nodo({ id: 'meta-' + i, dibujar: dibujarHueco, tam: { w: HW, h: HH, cx: 0, cy: 0 }, x: 200 + i * 200, y: 120, toque: true, nombre: 'Goal ' + (i + 1), datos: { vivo: false }, z: 4 }));
    pieza = E2.nodo({ id: 'movil', pieza: C.tarjeta({ texto: '9' }), x: 400, y: 330, toque: true, nombre: 'Moving card', z: 5 });
    /* Una pieza sin nombre: no tiene botón en el espejo y su toque cae en el lienzo. */
    suelta = E2.nodo({ id: 'suelta', pieza: C.tarjeta({ texto: '4' }), x: 110, y: 330, toque: true, z: 5 });
    e2 = PP.entrada(E2, {});
    e2.tomable(pieza, { alSoltar: function () { return false; } });
    e2.tomable(suelta, {});
    dest.forEach(function (q) { e2.destino(q, {}); });
    F = {
      E: E2, en: e2, pieza: pieza, suelta: suelta,
      info: function () {
        var r = E2.lienzo.getBoundingClientRect(), p = E2.aPantalla(pieza.casa.x, pieza.casa.y), q = E2.aPantalla(suelta.x, suelta.y), e = e2.estado(), dd = e2.donde(suelta);
        return {
          nodos: E2.estado().nodos, pieza: { x: p.x, y: p.y }, lienzo: { x: r.left, y: r.top, w: r.width, h: r.height }, dpr: PP.dpr(),
          suelta: { x: q.x, y: q.y, elev: suelta.elev, boton: !!suelta.el, en: dd ? dd.id : null },
          metas: dest.map(function (m) { var c = E2.aPantalla(m.x, m.y); return { id: m.id, x: c.x, y: c.y }; }),
          tomada: e.tomada ? e.tomada.id : null, candidato: e.candidato ? e.candidato.id : null, modo: e.modo, arrastrando: e.arrastrando, scrollY: window.scrollY
        };
      }
    };
    d.scrollIntoView();
    return new Promise(function (r) { setTimeout(function () { r(F.info()); }, 400); });
  }
  function percentil(lista, q) {
    var o = lista.slice().sort(function (a, b) { return a - b; });
    return o.length ? o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)] : 0;
  }
  /* Mide el tiempo entre cuadros durante ms. Con solo, la página misma arrastra la pieza en círculos (un pointermove
     por cuadro); sin solo, la arrastra el ratón de verdad desde fuera. FPS percentil 5 = 1000 / percentil 95 del cuadro. */
  function fpsMedir(ms, solo) {
    ms = ms || 4000;
    return new Promise(function (listo) {
      var E2 = F.E, tiempos = [], ini = performance.now(), ult = ini, n = 0, c0 = E2.estado().cuadros, dib = 0, movs = 0;
      var info = F.info(), cx = info.lienzo.x + info.lienzo.w / 2, cy = info.lienzo.y + info.lienzo.h * 0.5, rx = info.lienzo.w * 0.36, ry = info.lienzo.h * 0.3;
      function pe(tipo, x, y) { E2.el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 })); }
      function cuenta() { movs++; }
      E2.el.addEventListener('pointermove', cuenta);
      if (solo) { pe('pointerdown', info.pieza.x, info.pieza.y); pe('pointermove', info.pieza.x + 20, info.pieza.y - 20); }
      var quitar = PP.reloj.alCuadro(function () {
        var a = performance.now(), t = (a - ini) / 1000, p95, medio, e;
        if (n > 5) { tiempos.push(a - ult); dib += E2.estado().msUltimo; }
        ult = a; n++;
        if (solo) pe('pointermove', cx + Math.cos(t * 2.2) * rx, cy + Math.sin(t * 2.2) * ry);
        if (a - ini < ms) return true;
        quitar();
        E2.el.removeEventListener('pointermove', cuenta);
        e = F.en.estado();
        if (solo) pe('pointerup', cx, cy);
        p95 = percentil(tiempos, 0.95); medio = tiempos.reduce(function (x, y) { return x + y; }, 0) / (tiempos.length || 1);
        listo({
          fpsP5: +(1000 / p95).toFixed(1), fpsMedio: +(1000 / medio).toFixed(1), msCuadroP95: +p95.toFixed(2), msDibujoMedio: +(dib / (tiempos.length || 1)).toFixed(2),
          cuadros: E2.estado().cuadros - c0, medidos: tiempos.length, movimientos: movs, nodos: E2.estado().nodos, arrastrando: e.arrastrando, tomada: e.tomada ? e.tomada.id : null,
          lienzo: E2.lienzo.width + 'x' + E2.lienzo.height, dpr: PP.dpr(), sombrasVivas: PP.ajustes.sombrasVivas, solo: !!solo
        });
        return false;
      }, PP.reloj.ORDEN.logica);
    });
  }

  window.__demoEntrada = {
    E: E, en: en, tarjetas: tarjetas, huecos: huecos, otra: otra, medir: medir, estado: estado, reiniciar: reiniciar,
    fpsPreparar: fpsPreparar, fpsMedir: fpsMedir, fpsInfo: function () { return F ? F.info() : null; }
  };
})();
