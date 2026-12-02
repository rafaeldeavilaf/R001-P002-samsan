/* Medida de la página de banco de la interfaz de papel (la evalúa tools/verify_papel_motor.py con page.evaluate).
   o.fase 'comprobar' y 'reducido' (lo mismo, con menos movimiento): lo que mide la demo con
   window.__demoInterfaz.medir() (cada globo cabe, no tapa su pieza, apunta a ella y no roba el toque) y además:
   el botón principal mide 64 px de alto o más, ningún control baja de 44, los íconos cargaron y no hay porcentajes.
   Devuelve { fallas: [...], ...datos }. */
async (o) => {
  o = o || {};
  const D = window.__demoInterfaz, PP = window.SAMSAN_PAPEL;
  const fallas = [], out = { fallas };
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  if (!exigir(D && typeof D.medir === 'function', 'la demo no dejó window.__demoInterfaz.medir()')) return out;
  if (o.fase === 'fps') return out;       /* la interfaz es HTML: no tiene camino por cuadro */

  const r = await D.medir();
  out.globos = { casos: r.casos, bajoElGlobo: r.bajoElGlobo, desborde: r.desborde, anchoEscena: r.anchoEscena, sinEscena: !!r.sinEscena };
  (r.fallas || []).forEach(f => fallas.push('globos: ' + f));
  exigir(!r.sinEscena && r.casos >= 40, 'los globos no se midieron sobre una escena de verdad', out.globos);
  window.scrollTo(0, 0);

  /* Tamaños: principal de 64 o más (el chico es otra medida), y ningún botón ni tarjeta que se pulse de menos de 44. */
  const alto = el => el.getBoundingClientRect().height, ancho = el => el.getBoundingClientRect().width;
  const principales = Array.from(document.querySelectorAll('.pp-ui-boton--primario:not(.pp-ui-boton--chico)'));
  out.principales = principales.length;
  exigir(principales.length > 0, 'no hay ningún botón principal en la página');
  principales.forEach(b => exigir(alto(b) >= 63.9, 'un botón principal mide menos de 64 px de alto', [b.textContent.trim(), +alto(b).toFixed(1)]));
  const pulsables = Array.from(document.querySelectorAll('.pp-ui-boton,.pp-ui-tarjeta--boton'));
  out.pulsables = pulsables.length;
  pulsables.forEach(b => exigir(alto(b) >= 43.9 && ancho(b) >= 43.9, 'un control mide menos de 44 px', [(b.getAttribute('aria-label') || b.textContent).trim(), +ancho(b).toFixed(1), +alto(b).toFixed(1)]));

  /* Los íconos son piezas de papel pasadas a imagen: todas cargaron y ninguna quedó en blanco. */
  const imgs = Array.from(document.querySelectorAll('.pp-ui-icono img'));
  out.iconos = imgs.length;
  exigir(imgs.length >= (PP.ui.iconos || []).length, 'faltan íconos en la página', [imgs.length, (PP.ui.iconos || []).length]);
  exigir(imgs.every(i => i.complete && i.naturalWidth > 0), 'hay íconos que no cargaron', imgs.filter(i => !(i.complete && i.naturalWidth > 0)).length);

  /* Nada mide aciertos frente al niño: ni un porcentaje en toda la página. */
  exigir(!/\d\s*%/.test(document.body.innerText), 'hay un porcentaje a la vista');

  /* Con menos movimiento, las transiciones y animaciones de la interfaz quedan apagadas. */
  if (o.fase === 'reducido') {
    const b = document.querySelector('.pp-ui-boton:not(:disabled)'), cs = b ? getComputedStyle(b) : null;
    out.transicion = cs ? cs.transitionDuration : null;
    exigir(cs && /^0s(, 0s)*$/.test(cs.transitionDuration), 'con menos movimiento el botón sigue con transición', out.transicion);
  }
  return out;
}
