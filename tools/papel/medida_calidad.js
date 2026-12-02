/* Medida de la página de banco de la calidad adaptable (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demoCalidad.
   o.fase:
     'comprobar'  la medida de arranque terminó y dejó un nivel válido; fijar cada nivel escribe sus ajustes, avisa
                  una vez y vuelve a dibujar las piezas si cambió su resolución.
     'fps'        con la CPU frenada: la medida termina en menos de 3 s y elige un nivel; animar con vigilar()
                  prendido no deja el nivel por encima del medido. Los FPS se anotan (no hay límite en el contrato:
                  aquí lo que se exige es que el nivel se adapte, no que el aparato rinda).
   Devuelve { fallas: [...], ...datos }. */
async (o) => {
  o = o || {};
  const D = window.__demoCalidad, PP = window.SAMSAN_PAPEL, Q = PP && PP.calidad;
  const fallas = [], out = { fallas };
  if (!D || !Q) { fallas.push('la demo no dejó window.__demoCalidad o falta PP.calidad'); return out; }
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const niveles = Q.niveles;

  /* La medida de arranque: se espera hasta 6 s (con la CPU frenada tarda más). */
  for (let i = 0; i < 60 && !D.medida; i++) await espera(100);
  out.alCargar = D.alCargar; out.medida = D.medida;
  if (!exigir(!!D.medida, 'la medida de arranque no terminó en 6 s')) return out;
  exigir(D.medida.nivel >= 0 && D.medida.nivel < niveles.length, 'la medida dejó un nivel que no existe', D.medida);
  exigir(Q.nivel() === D.medida.nivel || o.fase === 'fps', 'el nivel en uso no es el medido', [Q.nivel(), D.medida.nivel]);

  if (o.fase === 'fps') {
    const t0 = performance.now();
    const r = await D.medir();
    out.msMedir = Math.round(performance.now() - t0);
    out.otraMedida = r;
    out.trabajoP95 = r && r.trabajoP95;
    exigir(out.msMedir < 3000, 'medir() tardó ' + out.msMedir + ' ms con la CPU frenada');
    exigir(r && r.nivel >= 0 && r.nivel < niveles.length, 'medir() no eligió un nivel', r);
    exigir(r && typeof r.trabajoP95 === 'number' && r.trabajoP95 >= 0, 'medir() no midió el trabajo de CPU de la prueba', r);
    const a = await D.animar(o.ms || 2000, 0);
    out.animar = { fpsP5: a.fpsP5, cuadros: a.cuadros, nivel: a.estado.nivel };
    out.fps = [a.fpsP5];
    exigir(a.estado.nivel <= r.nivel, 'vigilar() subió el nivel solo', [r.nivel, a.estado.nivel]);
    return out;
  }

  /* Fijar cada nivel: ajustes, un solo aviso, piezas vueltas a dibujar si cambió su resolución. */
  const inicial = Q.nivel();
  Q.dejarDeVigilar && Q.dejarDeVigilar();
  out.fijar = [];
  for (const i of [0, 1, 2, 2, 0, inicial]) {
    const antes = Q.nivel(), dprAntes = PP.dpr(), av = D.avisos.length, lim = D.limpiezas;
    Q.fijar(i, 'verificador');
    await espera(40);
    const def = niveles[i], aj = PP.ajustes;
    const fila = { nivel: i, antes, dpr: PP.dpr(), avisos: D.avisos.length - av, limpiezas: D.limpiezas - lim };
    out.fijar.push(fila);
    exigir(Q.nivel() === i, 'fijar(' + i + ') no dejó ese nivel', Q.nivel());
    exigir(aj.dprMax === def.dprMax && aj.particulas === def.particulas && aj.sombrasVivas === def.sombrasVivas && aj.parallax === def.parallax,
      'fijar(' + i + ') no escribió los ajustes del nivel', { dprMax: aj.dprMax, particulas: aj.particulas, sombrasVivas: aj.sombrasVivas, parallax: aj.parallax });
    exigir(PP.dpr() <= def.dprMax + 1e-9, 'las piezas se dibujan a más resolución que el tope del nivel', [PP.dpr(), def.dprMax]);
    exigir(fila.avisos === (antes === i ? 0 : 1), 'fijar(' + i + ') desde ' + antes + ' avisó ' + fila.avisos + ' veces');
    if (PP.dpr() !== dprAntes) exigir(fila.limpiezas >= 1, 'cambió la resolución de las piezas y no se botaron', fila);
  }
  Q.vigilar && Q.vigilar();
  /* El lienzo de la demo se volvió a dibujar a la resolución en uso. */
  const lz = document.getElementById('dc-lienzo'), r = lz.getBoundingClientRect();
  out.lienzo = { ancho: lz.width, css: Math.round(r.width), dpr: PP.dpr() };
  exigir(Math.abs(lz.width - r.width * PP.dpr()) <= 2, 'el lienzo no quedó a la resolución en uso', out.lienzo);
  return out;
}
