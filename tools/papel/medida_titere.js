/* Medida de la página de banco de los títeres (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demoTitere.
   o.fase:
     'comprobar' y 'reducido'   lo que mide la demo con su medir(): quieto igual al catálogo, poses dentro de n.tam,
                                la luz, cuadros (quieto no dibuja) y los botones del espejo. Sin { fallas: [...] } es falla.
     'fps'                      la carga del presupuesto: 150 nodos, 20 de ellos muñecos caminando. La demo trae 100
                                nodos y fps(ms, cuantos): aquí se suman 30 piezas quietas y se piden 20 caminantes, que
                                se reparten dentro del lienzo (la demo los pone en fila y casi todos quedarían fuera,
                                donde no se pintan). Exige la carga, que caminen de verdad y más de 20 cuadros medidos.
   Devuelve { fallas: [...], ...datos }. */
async (o) => {
  o = o || {};
  const D = window.__demoTitere, PP = window.SAMSAN_PAPEL;
  const fallas = [], out = { fallas };
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  if (!exigir(D && typeof D.medir === 'function', 'la demo no dejó window.__demoTitere.medir()')) return out;

  if (o.fase === 'fps') {
    if (!exigir(typeof D.fps === 'function' && D.E2, 'la demo no trae fps() ni su escena de rendimiento (E2)')) return out;
    const E2 = D.E2, C = PP.catalogo, CAMINAN = 20, NODOS = 150;
    /* 30 piezas quietas más, en el suelo de la escena (no tapan a los caminantes, que van delante con z 5). */
    const hacer = [() => C.arbol(), () => C.casa(), () => C.arbusto(), () => C.nube(), () => C.gema()];
    let s = 23;
    const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const extra = [];
    const faltan = NODOS - CAMINAN - E2.estado().nodos;
    for (let i = 0; i < faltan; i++) extra.push(E2.nodo({ pieza: hacer[i % hacer.length](), x: 30 + azar() * 740, y: 40 + azar() * 260, escala: 0.5 + azar() * 0.2 }));
    /* Los caminantes aparecen dentro de fps() (tras su tramo base): en cuanto están, se reparten en dos filas a la vista. */
    let repartidos = 0;
    const quitar = PP.reloj.alCuadro(() => {
      const muns = E2.nodos.filter(n => n.titere);
      if (muns.length >= CAMINAN && repartidos < muns.length) {
        muns.forEach((n, i) => { n.x = 60 + (i % 10) * 76; n.y = 330 + Math.floor(i / 10) * 70; });
        repartidos = muns.length;
        E2.pedir();
      }
      return true;
    }, PP.reloj.ORDEN.logica + 1);
    let m;
    try { m = await D.fps(Math.max(o.ms || 3000, 3000), CAMINAN); } finally { quitar(); }
    out.carga = { fpsP5: m.fpsP5, fpsMedio: m.fpsMedio, fpsP5SinMunecos: m.fpsP5SinMunecos, medidos: m.medidos, nodos: m.nodos, dibujados: m.dibujados,
      munecos: m.munecos, caminando: m.caminando, repartidos, msPorMuneco: m.msPorMuneco, msDibujoCon: m.msDibujoCon, sombrasVivas: m.sombrasVivas, nivel: m.nivel, dpr: m.dpr };
    out.fps = [m.fpsP5];
    exigir(m.nodos >= NODOS && m.munecos === CAMINAN && m.caminando === CAMINAN && repartidos >= CAMINAN,
      'la carga no es la del presupuesto (150 nodos, 20 muñecos caminando a la vista)', { nodos: m.nodos, munecos: m.munecos, caminando: m.caminando, repartidos });
    exigir(m.dibujados >= NODOS * 0.9, 'casi nada de la carga se dibujó: la medida no dice nada', m.dibujados);
    exigir(m.medidos > 20, 'casi no hubo cuadros: la medida no dice nada', m.medidos);
    exigir(typeof m.fpsP5 === 'number' && m.fpsP5 >= 30, '150 nodos y 20 muñecos caminando: percentil 5 de ' + m.fpsP5 + ' FPS, menos de 30');
    extra.forEach(n => E2.quitar(n));
    E2.pedir();
    return out;
  }

  let r = await D.medir(o);
  try { r = JSON.parse(JSON.stringify(r === undefined ? null : r)); } catch (e) { r = { fallas: r && Array.isArray(r.fallas) ? r.fallas.map(String) : ['medir() devolvió algo que no se puede leer'] }; }
  if (!exigir(r && Array.isArray(r.fallas), 'medir() no devolvió { fallas: [...] }', r)) return out;
  r.fallas.forEach(f => fallas.push(String(f)));
  Object.keys(r).forEach(k => { if (k !== 'fallas') out[k] = r[k]; });
  return out;
}
