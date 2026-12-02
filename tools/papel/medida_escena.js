/* Medida de la página de banco de la escena (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Mide desde fuera, con lo que deja la demo en window.demoEscena y con window.__verifPapel (medida_motor.js).
   o.fase:
     'comprobar'  lo que solo se ve en un navegador de verdad: scroll al medir, ancestro escalado, alFrente con foco
                  (la demo lo trae en comprobar()), y además: qué recibe el toque en cada punto, contenedor que se
                  estrecha, página desplazada, cámara con zoom, modo «contener» y que destruir no deje restos.
     'fps'        la carga del presupuesto (150 nodos, 20 moviéndose), sin cámara y con cámara: percentil 5 de 30 o más.
   Devuelve { fallas: [...], ...datos }. Viene de los guiones sueltos escena-vivo.js, escena-ajuste.js y escena-medir.js. */
async (o) => {
  o = o || {};
  const D = window.demoEscena, V = window.__verifPapel, PP = window.SAMSAN_PAPEL;
  const fallas = [], out = { fallas };
  if (!D || !D.E || !D.E2) { fallas.push('la demo no dejó window.demoEscena con sus dos escenas'); return out; }
  const E = D.E, banco = document.getElementById('banco');
  const espera = ms => new Promise(r => setTimeout(() => { E.dibujarYa(); D.E2.dibujarYa(); r(); }, ms));
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  const espejoBien = (cuando) => { const r = V.espejo({ sinScroll: true }); r.fallas.forEach(f => fallas.push(cuando + ': ' + f)); return { botones: r.botones, minimo: r.minimo, desvioMax: r.desvioMax, corridos: r.corridos }; };

  if (o.fase === 'fps') {
    const ms = o.ms || 3000;
    out.quietaAntes = await D.quieta(600);
    out.sinCamara = await D.medir(ms, false);
    out.conCamara = await D.medir(ms, true);
    out.quietaDespues = await D.quieta(600);
    out.fps = [out.sinCamara.fpsP5, out.conCamara.fpsP5];
    exigir(out.sinCamara.nodos === 150 && out.sinCamara.moviles === 20, 'la carga no es la del presupuesto (150 nodos, 20 moviéndose)', [out.sinCamara.nodos, out.sinCamara.moviles]);
    exigir(out.sinCamara.cuadros > 20, 'casi no hubo cuadros: la medida no dice nada', out.sinCamara.cuadros);
    exigir(out.sinCamara.fpsP5 >= 30, '150 nodos, 20 moviéndose: percentil 5 de ' + out.sinCamara.fpsP5 + ' FPS, menos de 30');
    exigir(out.conCamara.fpsP5 >= 30, '150 nodos, 20 moviéndose y la cámara: percentil 5 de ' + out.conCamara.fpsP5 + ' FPS, menos de 30');
    exigir(out.quietaDespues.cuadrosAldea === 0 && out.quietaDespues.cuadrosRendimiento === 0, 'después de medir la escena siguió dibujando', out.quietaDespues);
    return out;
  }

  /* ----- 1. Lo que trae la demo ----- */
  const propio = await D.comprobar();
  (propio.fallas || []).forEach(f => fallas.push('demo: ' + f));
  out.demo = { ok: propio.ok, scroll: propio.scroll };
  await espera(120);

  /* ----- 2. Qué recibe el toque ----- */
  const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  E.el.scrollIntoView({ block: 'center' });
  await espera(80);
  ['casa', 't34', 'gema-0', 'ayuda'].forEach(id => {
    const n = E.porId(id);
    if (!exigir(n && n.el, 'falta el nodo ' + id + ' o su botón')) return;
    const c = centro(n.el), bajo = document.elementFromPoint(c[0], c[1]), p = E.aLienzo(c[0], c[1]), m = E.enPunto(p.x, p.y);
    exigir(bajo === n.el, id + ': en el centro de su botón el toque lo recibe otro', bajo && (bajo.getAttribute('data-nodo') || bajo.tagName));
    exigir(m === n, id + ': E.enPunto da otro nodo en el centro de su botón', m && m.id);
  });
  /* En un punto vacío del lienzo, el toque lo recibe el canvas: el espejo no lo tapa. */
  const rl = E.lienzo.getBoundingClientRect(), vacio = document.elementFromPoint(rl.left + rl.width * 0.5, rl.top + rl.height * 0.3);
  exigir(vacio === E.lienzo, 'en un punto vacío de la escena el toque no llega al lienzo', vacio && vacio.tagName + '.' + vacio.className);
  window.scrollTo(0, 0);

  /* ----- 2b. Un nodo que se oculta (visible: false y luego alfa 0) esconde su botón; al volver, el botón vuelve ----- */
  const gema = E.porId('gema-0');
  if (exigir(gema && gema.el, 'falta el nodo gema-0 o su botón')) {
    const vis0 = gema.visible, alfa0 = gema.alfa;
    gema.visible = false; E.pedir();
    await espera(80);
    out.oculto = Object.assign({ boton: gema.el.hidden ? 'oculto' : 'a la vista' }, espejoBien('nodo con visible: false'));
    exigir(gema.el.hidden, 'con visible: false el botón de gema-0 sigue a la vista');
    gema.visible = vis0; gema.alfa = 0; E.pedir();
    await espera(80);
    out.alfaCero = Object.assign({ boton: gema.el.hidden ? 'oculto' : 'a la vista' }, espejoBien('nodo con alfa 0'));
    exigir(gema.el.hidden, 'con alfa 0 el botón de gema-0 sigue a la vista');
    gema.alfa = alfa0; E.pedir();
    await espera(80);
    exigir(!gema.el.hidden, 'gema-0 volvió a verse y su botón no volvió');
    window.scrollTo(0, 0);
  }

  /* ----- 3. Contenedor que se estrecha: la escena se reajusta sola y los botones siguen a sus piezas ----- */
  let avisos = 0;
  const quitar = E.alCambiarTamano(() => { avisos++; });
  const maxAntes = banco.style.maxWidth, escalaAntes = E.escalaCss;
  banco.style.maxWidth = '300px';
  await espera(350);
  out.estrecho = Object.assign({ escala: +E.escalaCss.toFixed(4), avisos }, espejoBien('contenedor de 300 px'));
  exigir(avisos >= 1 && E.escalaCss < escalaAntes, 'al estrechar el contenedor la escena no se reajustó', out.estrecho);
  exigir(out.estrecho.minimo >= 43.9, 'con el contenedor de 300 px un botón mide menos de 44 px', out.estrecho.minimo);

  /* ----- 4. Página desplazada ----- */
  document.body.style.paddingTop = '900px';
  window.scrollTo(0, 500);
  await espera(200);
  out.desplazada = Object.assign({ scrollY: window.scrollY }, espejoBien('página desplazada'));
  exigir(window.scrollY > 100, 'la página no llegó a desplazarse', window.scrollY);
  document.body.style.paddingTop = '';
  window.scrollTo(0, 0);
  banco.style.maxWidth = maxAntes;
  await espera(350);

  /* ----- 5. Cámara y zoom: el botón sigue a la pieza; la capa fija no se mueve ----- */
  const ayuda = E.porId('ayuda'), casa = E.porId('casa');
  const fija0 = centro(ayuda.el), casa0 = centro(casa.el), cam = { x: E.camara.x, y: E.camara.y, zoom: E.camara.zoom };
  E.camara.x = 150; E.camara.zoom = 1.3; E.pedir();
  await espera(200);
  const fija1 = centro(ayuda.el), casa1 = centro(casa.el);
  out.camara = Object.assign({ casaSeMovio: +(Math.abs(casa1[0] - casa0[0]) + Math.abs(casa1[1] - casa0[1])).toFixed(1), fijaSeMovio: +(Math.abs(fija1[0] - fija0[0]) + Math.abs(fija1[1] - fija0[1])).toFixed(1) }, espejoBien('cámara corrida con zoom'));
  exigir(out.camara.casaSeMovio > 10, 'con la cámara corrida el botón de la casa no se movió', out.camara);
  exigir(out.camara.fijaSeMovio < 1, 'con la cámara corrida se movió el botón de la capa fija', out.camara);
  E.camara.x = cam.x; E.camara.y = cam.y; E.camara.zoom = cam.zoom; E.pedir();
  await espera(200);
  quitar();
  out.vuelta = espejoBien('de vuelta');

  /* ----- 6. Modo «contener»: cabe en ancho y alto, centrado, y el foco sobrevive al reajuste ----- */
  const d = document.createElement('div');
  d.style.cssText = 'height:180px;grid-column:1/-1';
  banco.appendChild(d);
  const Ec = PP.escena(d, { ancho: 800, alto: 450, ajuste: 'contener', nombre: 'Contener' });
  const pieza = Ec.nodo({ pieza: PP.catalogo.casa(), x: 400, y: 225, toque: true, nombre: 'Casa' });
  const pausa = ms => new Promise(r => setTimeout(() => { Ec.dibujarYa(); r(); }, ms));
  await pausa(200);
  let r = Ec.lienzo.getBoundingClientRect(), rd = d.getBoundingClientRect();
  out.contener = { lienzo: r.width.toFixed(1) + '×' + r.height.toFixed(1), centrado: +((r.left - rd.left) - (rd.right - r.right)).toFixed(1) };
  exigir(Math.abs(r.height - 180) <= 1 && Math.abs(r.width - 320) <= 1, '«contener» no cabe en el alto de su contenedor', out.contener);
  exigir(Math.abs(out.contener.centrado) <= 1, '«contener» no queda centrado', out.contener);
  pieza.el.focus();
  d.style.height = '120px';
  await pausa(250);
  r = Ec.lienzo.getBoundingClientRect();
  const b = pieza.el.getBoundingClientRect();
  out.contenerBajo = { lienzo: r.width.toFixed(1) + '×' + r.height.toFixed(1), boton: b.width.toFixed(1) + '×' + b.height.toFixed(1), foco: document.activeElement === pieza.el };
  exigir(Math.abs(r.height - 120) <= 1, '«contener» no siguió al alto nuevo', out.contenerBajo);
  exigir(b.width >= 43.9 && b.height >= 43.9, '«contener» bajo: el botón mide menos de 44 px', out.contenerBajo);
  exigir(out.contenerBajo.foco, 'el reajuste le quitó el foco al botón');
  pieza.el.blur();

  /* ----- 7. Destruir no deja restos ----- */
  const sus = PP.reloj.suscritos();
  Ec.destruir();
  await new Promise(r2 => setTimeout(r2, 100));
  out.destruir = { hijos: d.children.length, suscritosDeMenos: sus - PP.reloj.suscritos(), estilos: document.querySelectorAll('#pp-escena-css').length };
  exigir(d.children.length === 0, 'destruir dejó elementos en el contenedor', out.destruir);
  exigir(out.destruir.suscritosDeMenos === 1, 'destruir no soltó su suscripción al reloj', out.destruir);
  exigir(out.destruir.estilos === 1, 'quedó más de una hoja de estilos de la escena', out.destruir);
  d.remove();
  await espera(150);
  return out;
}
