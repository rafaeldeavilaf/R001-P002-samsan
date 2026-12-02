/* Medida de la página de banco del núcleo (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.DEMO_NUCLEO.
   o.fase:
     'comprobar'  píxeles de verdad: alfa mayor que 1, translúcida al despegar sin salto, sombra de un número
                  levantado, grupo aplanado frente a por partes, y el tope de memoria.
     'fps'        camino por cuadro: 150 piezas, 20 levantadas y moviéndose (exige 30), y lo mismo con grupos
                  aplanados (exige 30) y por partes (solo se anota: es el camino de antes).
   Devuelve { fallas: [...], ...datos }. Viene de los guiones sueltos nucleo-revision.js y nucleo-fps.js. */
async (o) => {
  o = o || {};
  const D = window.DEMO_NUCLEO, PP = window.SAMSAN_PAPEL;
  const fallas = [], out = { fallas };
  if (!D) { fallas.push('la demo no dejó window.DEMO_NUCLEO'); return out; }
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };

  if (o.fase === 'fps') {
    const ms = o.ms || 3000;
    out.piezas = await D.fps(ms);
    out.gruposAplanado = await D.fpsGrupos(ms, true);
    if (!o.corto) out.gruposPorPartes = await D.fpsGrupos(ms, false);
    out.fps = [out.piezas.fpsP5, out.gruposAplanado.fpsP5];
    exigir(out.piezas.nodos === 150 && out.piezas.levantados === 20, 'la carga no es la del presupuesto (150 piezas, 20 levantadas)', [out.piezas.nodos, out.piezas.levantados]);
    exigir(out.piezas.cuadros > 20, 'casi no hubo cuadros: la medida no dice nada', out.piezas.cuadros);
    exigir(out.piezas.fpsP5 >= 30, '150 piezas, 20 levantadas: percentil 5 de ' + out.piezas.fpsP5 + ' FPS, menos de 30');
    exigir(out.gruposAplanado.fpsP5 >= 30, '150 grupos aplanados, 20 levantados: percentil 5 de ' + out.gruposAplanado.fpsP5 + ' FPS, menos de 30');
    exigir(out.piezas.memoria.bytes <= 96 * 1024 * 1024, 'la memoria de piezas pasa de 96 MB', out.piezas.memoria);
    return out;
  }

  const p = D.pixeles();
  out.pixeles = p;
  const igual = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  const dif = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  exigir(igual(p.alfa1, p.alfa13) && igual(p.alfa1e1, p.alfa102e1), 'alfa mayor que 1 no se ve igual que alfa 1', [p.alfa1, p.alfa13, p.alfa1e1, p.alfa102e1]);
  /* La cara es azul oscuro (#204080) sobre blanco: si el centro sale blanco, no se dibujó nada. */
  exigir(p.alfa1[0] < 120 && p.alfa1[2] > p.alfa1[0], 'la pieza de prueba no se dibujó', p.alfa1);
  /* Translúcida: entre posada y apenas levantada el color del centro no salta (pasos de menos de 12 niveles). */
  let salto = 0;
  for (let i = 1; i < p.trans.length; i++) salto = Math.max(salto, dif(p.trans[i].slice(1), p.trans[i - 1].slice(1)));
  out.saltoTranslucida = salto;
  exigir(salto <= 12, 'una pieza translúcida salta de color al despegar', p.trans);
  exigir(p.sombraNumero >= 20, 'un número suelto levantado no tiene sombra viva', p.sombraNumero);
  /* Aplanado: algún borde puede cambiar, pero la imagen es la misma (media de menos de 1 nivel por canal). */
  exigir(p.aplanado.media < 1 && p.aplanadoGirado.media < 1, 'el grupo aplanado no se ve como el grupo por partes', [p.aplanado, p.aplanadoGirado]);
  const mem = PP.memoria();
  out.memoria = mem;
  exigir(mem.piezas > 0 && mem.bytes > 0, 'PP.memoria() no cuenta las piezas', mem);
  exigir(mem.bytes <= 96 * 1024 * 1024, 'la memoria de piezas pasa de 96 MB', mem);
  out.tiempos = D.tiempos;
  return out;
}
