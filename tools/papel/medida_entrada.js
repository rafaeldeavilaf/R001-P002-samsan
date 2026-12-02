/* Medida de la página de banco de la entrada (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demoEntrada.
   o.fase:
     'comprobar' y 'reducido'   lo que mide la demo con su medir() (se juega a sí misma con eventos). Sin { fallas: [...] }
                                es falla.
     'fps'                      la carga del presupuesto mientras se arrastra: la escena de 150 nodos de fpsPreparar(),
                                la pieza «movil» arrastrada por la página (fpsMedir(ms, true)) y 19 piezas más que se
                                mueven en cada cuadro: 20 en movimiento. Exige que la pieza estuviera tomada y
                                arrastrándose de verdad al medir, que llegaran movimientos del puntero y más de 20 cuadros
                                (si el arrastre no ocurre, el reloj corre sin dibujar y daría FPS altos sin medir nada).
   Devuelve { fallas: [...], ...datos }. */
async (o) => {
  o = o || {};
  const D = window.__demoEntrada, PP = window.SAMSAN_PAPEL, V = window.__verifPapel;
  const fallas = [], out = { fallas };
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  if (!exigir(D && typeof D.medir === 'function', 'la demo no dejó window.__demoEntrada.medir()')) return out;

  if (o.fase === 'fps') {
    if (!exigir(typeof D.fpsPreparar === 'function' && typeof D.fpsMedir === 'function', 'la demo no trae fpsPreparar() y fpsMedir()')) return out;
    const NODOS = 150, MOVILES = 20;
    const info = await D.fpsPreparar();
    /* La escena de rendimiento: la que tiene la pieza «movil». */
    const E2 = V.escenas().find(E => { try { return !!E.porId('movil'); } catch (e) { return false; } });
    if (!exigir(E2, 'no se encontró la escena de rendimiento (la de la pieza «movil»)')) return out;
    const libres = E2.nodos.filter(n => !n.toque && !n.el && n.id !== 'movil').slice(0, MOVILES - 1);
    const casas = libres.map(n => ({ x: n.x, y: n.y }));
    let t = 0;
    const quitar = PP.reloj.alCuadro((dt) => {
      t += dt / 1000;
      libres.forEach((n, i) => { n.x = casas[i].x + Math.cos(t * 2 + i) * 18; n.y = casas[i].y + Math.sin(t * 2 + i) * 12; });
      E2.pedir();
      return true;
    }, PP.reloj.ORDEN.anim);
    let m;
    try { m = await D.fpsMedir(Math.max(o.ms || 3000, 3000), true); } finally { quitar(); }
    libres.forEach((n, i) => { n.x = casas[i].x; n.y = casas[i].y; });
    E2.pedir();
    out.carga = { fpsP5: m.fpsP5, fpsMedio: m.fpsMedio, cuadros: m.cuadros, medidos: m.medidos, movimientos: m.movimientos, nodos: m.nodos,
      moviles: libres.length + 1, arrastrando: m.arrastrando, tomada: m.tomada, msDibujoMedio: m.msDibujoMedio, dpr: m.dpr, sombrasVivas: m.sombrasVivas };
    out.fps = [m.fpsP5];
    exigir(m.nodos >= NODOS && libres.length + 1 === MOVILES, 'la carga no es la del presupuesto (150 nodos, 20 moviéndose)', [m.nodos, libres.length + 1, info && info.nodos]);
    exigir(m.arrastrando === true && m.tomada === 'movil', 'al medir la pieza no estaba tomada y arrastrándose: la medida no dice nada', [m.tomada, m.arrastrando]);
    exigir(m.movimientos > 20, 'casi no llegaron movimientos del puntero', m.movimientos);
    exigir(m.cuadros > 20 && m.medidos > 20, 'casi no hubo cuadros dibujados: la medida no dice nada', [m.cuadros, m.medidos]);
    exigir(typeof m.fpsP5 === 'number' && m.fpsP5 >= 30, 'arrastrando sobre 150 nodos con 20 moviéndose: percentil 5 de ' + m.fpsP5 + ' FPS, menos de 30');
    return out;
  }

  let r = await D.medir(o);
  try { r = JSON.parse(JSON.stringify(r === undefined ? null : r)); } catch (e) { r = { fallas: r && Array.isArray(r.fallas) ? r.fallas.map(String) : ['medir() devolvió algo que no se puede leer'] }; }
  if (!exigir(r && Array.isArray(r.fallas), 'medir() no devolvió { fallas: [...] }', r)) return out;
  r.fallas.forEach(f => fallas.push(String(f)));
  Object.keys(r).forEach(k => { if (k !== 'fallas') out[k] = r[k]; });
  return out;
}
