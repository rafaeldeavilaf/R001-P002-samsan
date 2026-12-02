/* Medida de la página de banco de la animación (la evalúa tools/verify_papel_motor.py con page.evaluate).
   Usa lo que deja la demo en window.__demo.
   o.fase:
     'comprobar'  con el reloj de verdad: quieta no dibuja; una carta tomada a mitad de su rechazo se queda donde
                  el niño la sostiene; un latido sobre un nodo quitado no despierta el reloj.
     'fps'        150 cartas, 20 con bucles (flotar y latir): percentil 5 de 30 o más.
     'reducido'   con PP.ajustes.movimiento en false, cada gesto de la demo salta a su final y no deja nada vivo.
   Devuelve { fallas: [...], ...datos }. */
async (o) => {
  o = o || {};
  const D = window.__demo, PP = window.SAMSAN_PAPEL;
  const fallas = [], out = { fallas };
  if (!D || !D.nodos) { fallas.push('la demo no dejó window.__demo'); return out; }
  const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); return cond; };
  const espera = ms => new Promise(r => setTimeout(r, ms));

  if (o.fase === 'fps') {
    out.carga = await D.medir({ nodos: 150, moviendo: 20, ms: o.ms || 3000 });
    out.fps = [out.carga.fpsP5];
    exigir(out.carga.cuadros > 20, 'casi no hubo cuadros: la medida no dice nada', out.carga.cuadros);
    exigir(out.carga.fpsP5 >= 30, '150 cartas, 20 con bucles: percentil 5 de ' + out.carga.fpsP5 + ' FPS, menos de 30');
    exigir(out.carga.msAnimPorCuadroCon600Activas < 4, 'la animación sola cuesta más de 4 ms por cuadro con 600 activas', out.carga.msAnimPorCuadroCon600Activas);
    return out;
  }

  if (o.fase === 'reducido') {
    exigir(PP.ajustes.movimiento === false, 'PP.ajustes.movimiento no está en false: la prueba no dice nada');
    const n = D.nodos, casaX = n.map(q => q.casa.x);
    const foto = () => n.map(q => ({ x: q.x, y: q.y, elev: q.elev, alfa: q.alfa, escala: q.escala, escalaX: q.escalaX, boca: q.boca }));
    const todos = (f) => n.every(f);
    const pasos = [
      ['levantar', () => todos(q => q.elev === 1)],
      ['posar', () => todos((q, i) => q.y === 330 && q.x === casaX[i] && q.elev === 0 && q.escala === 1)],
      ['volver', () => todos((q, i) => q.y === 120 && q.x === casaX[i] && q.elev === 0)],
      ['sacudir', () => todos((q, i) => q.x === casaX[i] && q.y === 120)],
      ['salir', () => todos(q => q.alfa === 0 && q.escala === 1)],
      ['pop', () => todos(q => q.alfa === 1 && q.escala === 1)],
      ['voltear', () => todos(q => q.escalaX === 1 && q.boca === true)],
      ['repartir', () => todos((q, i) => q.y === 330 && q.x === casaX[i] && q.elev === 0 && q.escalaX === 1 && q.boca === false)],
      ['secuencia', () => todos((q, i) => q.y === 120 && q.x === casaX[i] && q.elev === 0)],
      ['latir', () => true], ['flotar', () => true]
    ];
    out.gestos = [];
    /* Con movimiento reducido todo llega en el cuadro siguiente. No se espera un tiempo fijo: un Chrome sin
       ventana a veces tarda más de 150 ms en entregar un cuadro pedido. Se dan hasta 2 s, pidiendo cuadros. */
    const asentar = async (llego) => {
      for (let i = 0; i < 100; i++) {
        await new Promise(r => requestAnimationFrame(() => r()));
        const e = D.estado();
        if (e.vivas === 0 && e.secs === 0 && llego()) return i + 1;
        await espera(20);
      }
      return -1;
    };
    for (const [nombre, llego] of pasos) {
      D.gesto(nombre);
      const cuadros = await asentar(llego);
      const e = D.estado();
      out.gestos.push(nombre + ':' + cuadros);
      exigir(e.vivas === 0 && e.secs === 0, nombre + ': dejó algo vivo', { vivas: e.vivas, secs: e.secs });
      exigir(llego(), nombre + ': no llegó a su final', foto());
    }
    return out;
  }

  out.quieta = await D.quieta(1000);
  exigir(out.quieta.dibujadosEnReposo === 0 && out.quieta.vivas === 0, 'con todo quieto se siguió dibujando', out.quieta);
  const r = await D.retomar(100);
  out.retomar = r;
  exigir(r.pieza.x === 500 && r.pieza.y === 300 && r.pieza.elev === 1, 'la carta tomada a mitad del rechazo no se quedó donde la sostienen', r.pieza);
  exigir(r.sec.activa === false && r.sec.completa === false, 'la secuencia vieja siguió viva tras tomar la carta', r.sec);
  exigir(r.vivasDeLaPieza === 0, 'quedaron animaciones de la carta tomada', r.vivasDeLaPieza);
  exigir(r.enCasa.elev === 0 && r.enCasa.y === 120, 'la carta no volvió a su casa', r.enCasa);
  exigir(r.latirEnNodoQuitado === false, 'un latido arrancó sobre un nodo ya quitado');
  exigir(r.dibujadosEnReposo === 0 && r.vivas === 0 && r.secs === 0, 'en reposo quedó algo vivo o se siguió dibujando', { dibujados: r.dibujadosEnReposo, vivas: r.vivas, secs: r.secs });
  return out;
}
