/* Medida de la página de banco del diorama (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demoDiorama.
   o.fase:
     'comprobar' y 'reducido'   lo que mide la demo con su medir(): armado, memoria de las losas, quieta sin ambiente,
                                cámara en sus límites, juntas entre losas y botones de las piezas tocables.
     'fps'                      la demo no trae fps(): trae pasear(ms, sinAmbiente), que pasea la cámara de lado a lado
                                con 20 piezas sueltas encima. Se mide con ambiente (lo peor) y sin él: 30 o más.
   Devuelve { fallas: [...], ...datos }. Viene del guion suelto diorama_fps.js. */
async (o) => {
  o = o || {};
  const D = window.__demoDiorama;
  const fallas = [], out = { fallas };
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  if (!exigir(D && typeof D.medir === 'function', 'la demo no dejó window.__demoDiorama.medir()')) return out;

  if (o.fase === 'fps') {
    if (!exigir(typeof D.pasear === 'function', 'la demo no trae pasear()')) return out;
    const ms = Math.max(o.ms || 3000, 4500);          /* una ida y una vuelta de la cámara, por lo menos */
    const corto = m => ({ fpsP5: m.fpsP5, fpsMedio: m.fpsMedio, cuadros: m.cuadros, medidos: m.medidos, nodos: m.nodos, sueltas: m.sueltas, vueltas: m.vueltas, ambiente: m.ambiente, msDibujoMedio: m.msDibujoMedio, res: m.res, losas: m.losas });
    const con = await D.pasear(ms, false), sin = await D.pasear(ms, true);
    out.conAmbiente = corto(con); out.sinAmbiente = corto(sin);
    out.fps = [con.fpsP5, sin.fpsP5];
    exigir(con.sueltas >= 20, 'el paseo no lleva las 20 piezas sueltas del presupuesto', con.sueltas);
    exigir(con.medidos > 20 && con.vueltas >= 2, 'casi no hubo cuadros o la cámara no fue y volvió: la medida no dice nada', [con.medidos, con.vueltas]);
    exigir(con.fpsP5 >= 30, 'paseo con ambiente y 20 piezas sueltas: percentil 5 de ' + con.fpsP5 + ' FPS, menos de 30');
    exigir(sin.fpsP5 >= 30, 'paseo sin ambiente y 20 piezas sueltas: percentil 5 de ' + sin.fpsP5 + ' FPS, menos de 30');
    return out;
  }

  let r = await D.medir(o);
  try { r = JSON.parse(JSON.stringify(r === undefined ? null : r)); } catch (e) { r = { fallas: r && Array.isArray(r.fallas) ? r.fallas.map(String) : ['medir() devolvió algo que no se puede leer'] }; }
  if (!exigir(r && Array.isArray(r.fallas), 'medir() no devolvió { fallas: [...] }', r)) return out;
  r.fallas.forEach(f => fallas.push(String(f)));
  Object.keys(r).forEach(k => { if (k !== 'fallas') out[k] = r[k]; });
  return out;
}
