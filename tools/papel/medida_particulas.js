/* Medida de la página de banco de las partículas (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demoParticulas.
   o.fase:
     'comprobar' y 'reducido'   lo que mide la demo con su medir() (con menos movimiento: no sale nada y los avisos llegan).
     'fps'                      la carga del presupuesto ENTERA: 150 nodos, 20 moviéndose y la reserva de 120 partículas
                                llena todo el rato (el fps() de la demo, sin opciones, deja los 20 nodos quietos).
   Devuelve { fallas: [...], ...datos }. Viene del guion suelto particulas_guion_fps.js. */
async (o) => {
  o = o || {};
  const D = window.__demoParticulas;
  const fallas = [], out = { fallas };
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  if (!exigir(D && typeof D.medir === 'function', 'la demo no dejó window.__demoParticulas.medir()')) return out;

  if (o.fase === 'fps') {
    if (!exigir(typeof D.fps === 'function', 'la demo no trae fps()')) return out;
    const m = await D.fps(o.ms || 3000, { vivas: 120, moviles: 20 });
    out.carga = { fpsP5: m.fpsP5, fpsMedio: m.fpsMedio, cuadros: m.cuadros, nodos: m.nodos, moviles: m.moviles, vivasMedia: m.vivasMedia, vivasMin: m.vivasMin, msPropioP95: m.msPropioP95, nivel: m.nivel, dpr: m.dpr };
    out.fps = [m.fpsP5];
    exigir(m.nodos >= 150 && m.moviles === 20, 'la carga no es la del presupuesto (150 nodos, 20 moviéndose)', [m.nodos, m.moviles]);
    exigir(m.cuadros > 20, 'casi no hubo cuadros: la medida no dice nada', m.cuadros);
    /* Con la calidad baja salen menos partículas a propósito (PP.ajustes.particulas): se exige la mitad de la reserva. */
    exigir(m.vivasMedia >= 60, 'la reserva de partículas no estuvo llena mientras se medía', [m.vivasMedia, m.vivasMin]);
    exigir(m.fpsP5 >= 30, '150 nodos, 20 moviéndose y 120 partículas: percentil 5 de ' + m.fpsP5 + ' FPS, menos de 30');
    return out;
  }

  let r = await D.medir(o);
  try { r = JSON.parse(JSON.stringify(r === undefined ? null : r)); } catch (e) { r = { fallas: r && Array.isArray(r.fallas) ? r.fallas.map(String) : ['medir() devolvió algo que no se puede leer'] }; }
  if (!exigir(r && Array.isArray(r.fallas), 'medir() no devolvió { fallas: [...] }', r)) return out;
  r.fallas.forEach(f => fallas.push(String(f)));
  Object.keys(r).forEach(k => { if (k !== 'fallas') out[k] = r[k]; });
  return out;
}
