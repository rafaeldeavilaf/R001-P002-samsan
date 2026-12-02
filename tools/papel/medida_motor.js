/* ============================================================
   MEDIDA DEL MOTOR DE PAPEL DESDE FUERA (tools/papel/medida_motor.js)
   Lo inyecta tools/verify_papel_motor.py en cada página ANTES de que corra
   su guion (add_init_script). No toca las demos ni los módulos: mira.

   1. Espía: anota cada escena que crea PP.escena (envuelve la función con un
      setter en window.SAMSAN_PAPEL) y cuándo dibujó su primer cuadro.
      Si el espía no pudo engancharse, las escenas se sacan igual de los
      botones del espejo (boton.ppNodo.escena).
   2. window.__verifPapel, que el verificador llama con page.evaluate:
        resumen()          qué hay en la página: PP, módulos, escenas, botones
        tiempos()          carga, primer pintado y primer cuadro de cada escena (ms desde la navegación)
        quieta(ms)         cuántos cuadros dibujó cada escena en ms sin tocar nada (debe ser 0) y cuánto corrió PP.reloj
        espejo()           cada botón del espejo contra la caja de toque de su nodo (y el de un nodo invisible, oculto)
        aLaVista()         cada control: dentro del ancho, alcanzable con scroll y sin nada encima
        animReducida()     con movimiento reducido: todo salta al final, los avisos llegan y en orden
        activo()           el elemento con el foco: caja, clase, si es :focus-visible y si algo lo tapa
        entrada(k, ver)    piezas tomables y destinos de PP.entrada, con sus centros en la ventana
        aceptan(k, id)     los destinos que hoy aceptan a una pieza
        bitacora(desde)    los avisos de entrada.js que han salido (alTomar, alSoltar, alCancelar...). alTomar y
                           alCancelar se anotan aunque la página no los declare: el espía los pone en las opciones
                           de PP.entrada, que valen para los nodos sin aviso propio.
        gancho(nombre, o)  llama a window[nombre].medir(o) si existe -> { fallas: [...] }; en la fase 'fps', a su fps().
                           Sin { fallas: [...] } o sin fpsP5 numérico es falla: no midió nada.
   Todo devuelve datos simples (JSON). Las fallas van en español, con el dato.
   ============================================================ */
(() => {
  'use strict';
  if (window.__verifPapel) return;
  const V = window.__verifPapel = { registros: [], enganchado: false };
  const TOQUE = 44;

  /* ---------- 1. Espía de escenas ---------- */
  let sondeando = false, limite = 0;
  function sondear() {
    const t = performance.now();
    let faltan = false;
    for (const r of V.registros) {
      if (r.primerCuadro !== null) continue;
      let c = 0;
      try { c = r.E.estado().cuadros; } catch (e) { c = 0; }
      if (c >= 1) r.primerCuadro = t; else if (!r.E.destruida) faltan = true;
    }
    if (faltan && t < limite) requestAnimationFrame(sondear); else sondeando = false;
  }
  function registrar(E) {
    V.registros.push({ E, creada: performance.now(), primerCuadro: null });
    limite = performance.now() + 15000;
    if (!sondeando) { sondeando = true; requestAnimationFrame(sondear); }
  }
  /* Espía de PP.entrada: anota qué piezas se pueden tomar, qué destinos hay y cada aviso que sale
     (alTomar, alSoltar con su destino y lo que devolvió, alCancelar). Los avisos pasan tal cual. */
  V.entradas = [];
  V.bitacoraEntrada = [];
  const AVISOS = ['alTomar', 'alSoltar', 'alCancelar', 'alPosar', 'alVolver', 'alEntrar', 'alSalir'];
  function idDe(n) { return n && typeof n === 'object' && n.id !== undefined ? String(n.id) : null; }
  /* Cambia op[clave] por una función que hace lo mismo y además lo anota. alEntrar y alSalir reciben (destino, pieza);
     los demás (pieza, destino o motivo, como). */
  function conAviso(op, clave) {
    const fn = op[clave];
    if (typeof fn !== 'function' || fn.__verif) return;
    const alReves = clave === 'alEntrar' || clave === 'alSalir';
    const nueva = function (a, b, c) {
      const r = fn.apply(this, arguments);
      V.bitacoraEntrada.push({
        aviso: clave, pieza: idDe(alReves ? b : a), destino: idDe(alReves ? a : b),
        como: typeof c === 'string' ? c : typeof b === 'string' ? b : null, devolvio: r === false ? false : r === undefined ? null : true
      });
      return r;
    };
    nueva.__verif = true;
    op[clave] = nueva;
  }
  function conAvisos(op) {
    if (!op || typeof op !== 'object') return op;
    const o2 = Object.assign({}, op);
    AVISOS.forEach(k => conAviso(o2, k));
    return o2;
  }
  /* Los avisos que la verificación necesita aunque el juego no los declare. entrada.js usa el del nodo o, si el nodo
     no trae, el de las opciones de PP.entrada: por eso se ponen solo en estas, que no tapan al del nodo, y así cada
     aviso se anota una sola vez. Solo avisos que no deciden nada (alSoltar decide y no se inventa). */
  const PROPIOS = ['alTomar', 'alCancelar'];
  function conAvisosEntrada(op) {
    const o2 = conAvisos(op && typeof op === 'object' ? op : {});
    PROPIOS.forEach(k => {
      if (typeof o2[k] === 'function') return;
      o2[k] = function () {};
      conAviso(o2, k);
    });
    return o2;
  }
  function registrarEntrada(en, E) {
    if (V.entradas.some(r => r.en === en)) return;      /* una escena tiene una sola entrada: PP.entrada(E) otra vez da la misma */
    const reg = { en, E, tomables: [], destinos: [] };
    V.entradas.push(reg);
    const envolver = (metodo, lista) => {
      const real = en[metodo];
      if (typeof real !== 'function') return;
      en[metodo] = function (n, op) {
        const o2 = conAvisos(op), ya = lista.findIndex(q => q.n === n);
        if (ya >= 0) lista.splice(ya, 1);                /* registrar otra vez el mismo nodo reemplaza lo anotado */
        lista.push({ n, o: o2 });
        return real.call(this, n, o2);
      };
    };
    envolver('tomable', reg.tomables);
    envolver('destino', reg.destinos);
  }
  function enganchar(PP) {
    if (!PP || typeof PP !== 'object') return;
    let fn = PP.escena, fnEntrada = PP.entrada;
    try {
      Object.defineProperty(PP, 'escena', {
        configurable: true, enumerable: true,
        get() { return fn; },
        set(f) {
          if (typeof f !== 'function') { fn = f; return; }
          fn = function () { const E = f.apply(this, arguments); if (E) { try { registrar(E); } catch (e) { /* nada */ } } return E; };
          Object.assign(fn, f);
        }
      });
      Object.defineProperty(PP, 'entrada', {
        configurable: true, enumerable: true,
        get() { return fnEntrada; },
        set(f) {
          if (typeof f !== 'function') { fnEntrada = f; return; }
          /* Los avisos por defecto que llegan en las opciones también se anotan, y alTomar y alCancelar se anotan
             aunque el juego no los declare (la entrada funciona igual sin ellos). */
          fnEntrada = function (E, o) { const en = f.call(this, E, conAvisosEntrada(o)); if (en) { try { registrarEntrada(en, E); } catch (e) { /* nada */ } } return en; };
          Object.assign(fnEntrada, f);
        }
      });
      V.enganchado = true;
    } catch (e) { V.enganchado = false; }
  }
  try {
    let real = window.SAMSAN_PAPEL;
    Object.defineProperty(window, 'SAMSAN_PAPEL', {
      configurable: true, enumerable: true,
      get() { return real; },
      set(v) { real = v; enganchar(v); }
    });
  } catch (e) { /* sin espía: quedan los botones del espejo */ }

  /* Las escenas vivas: las anotadas y las que se ven por sus botones. */
  V.escenas = function () {
    const lista = [];
    for (const r of V.registros) if (r.E && !r.E.destruida && lista.indexOf(r.E) < 0) lista.push(r.E);
    document.querySelectorAll('.pp-espejo__b').forEach(b => {
      const E = b.ppNodo && b.ppNodo.escena;
      if (E && !E.destruida && lista.indexOf(E) < 0) lista.push(E);
    });
    return lista;
  };
  function nombreEscena(E, i) {
    const t = E.lienzo && E.lienzo.getAttribute && E.lienzo.getAttribute('aria-label');
    return t ? '«' + t + '»' : 'escena ' + (i + 1);
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const cuadro = () => new Promise(r => requestAnimationFrame(() => r()));

  V.resumen = function () {
    const PP = window.SAMSAN_PAPEL, banco = document.getElementById('banco');
    const escenas = V.escenas();
    return {
      pp: !!PP, enganchado: V.enganchado,
      modulos: PP ? ['pieza', 'catalogo', 'reloj', 'calidad', 'anim', 'escena', 'entrada', 'particulas', 'titere', 'diorama', 'ui'].filter(k => PP[k]) : [],
      hijosBanco: banco ? banco.children.length : 0,
      altoPagina: document.documentElement.scrollHeight,
      lienzos: document.querySelectorAll('canvas').length,
      escenas: escenas.map((E, i) => ({ nombre: nombreEscena(E, i), nodos: E.estado().nodos, botones: E.estado().botones, cuadros: E.estado().cuadros })),
      botonesEspejo: document.querySelectorAll('.pp-espejo__b:not([hidden])').length,
      movimiento: PP && PP.ajustes ? PP.ajustes.movimiento : null,
      reducidoSistema: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    };
  };

  /* ---------- Tiempos de arranque ---------- */
  V.listo = function () {
    if (document.readyState !== 'complete') return false;
    for (const r of V.registros) if (r.primerCuadro === null && !r.E.destruida) return false;
    return true;
  };
  V.tiempos = function () {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const fcp = performance.getEntriesByType('paint').filter(p => p.name === 'first-contentful-paint')[0];
    const escenas = V.registros.filter(r => r.primerCuadro !== null).map(r => Math.round(r.primerCuadro));
    const guion = Math.round(nav.domContentLoadedEventEnd || 0);
    const pintado = fcp ? Math.round(fcp.startTime) : null;
    return {
      guion, carga: Math.round(nav.loadEventEnd || 0), pintado, escenas,
      sinPrimerCuadro: V.registros.filter(r => r.primerCuadro === null && !r.E.destruida).length,
      /* Jugable: el guion ya corrió, la página se pintó y cada escena dibujó (y colocó su espejo en ese mismo cuadro). */
      jugable: Math.max(guion, pintado || 0, escenas.length ? Math.max.apply(null, escenas) : 0)
    };
  };

  /* ---------- (a) Una escena quieta no dibuja ---------- */
  /* Además de lo que dibuja cada escena, mira si PP.reloj se durmió: su ahora() solo avanza cuando corre un cuadro.
     Un suscriptor que pide cuadros sin dibujar nada (una animación que no suelta, un ciclo olvidado) gasta batería
     igual y la escena no lo ve. reloj = ms que avanzó el reloj en el reposo (null si la página no tiene reloj). */
  V.quieta = async function (ms) {
    const escenas = V.escenas(), R = window.SAMSAN_PAPEL && window.SAMSAN_PAPEL.reloj;
    const antes = escenas.map(E => E.estado().cuadros);
    const conReloj = !!(R && typeof R.ahora === 'function');
    const r0 = conReloj ? R.ahora() : null, sus = conReloj && typeof R.suscritos === 'function' ? R.suscritos() : null;
    /* Se cuentan también los cuadros del navegador: si la página no corre (pestaña dormida), la prueba no dice nada. */
    let vivos = 0, sigue = true;
    (function contar() { if (!sigue) return; vivos++; requestAnimationFrame(contar); })();
    await espera(ms || 1000);
    sigue = false;
    return {
      ms: ms || 1000, cuadrosNavegador: vivos,
      reloj: conReloj ? +(R.ahora() - r0).toFixed(1) : null, suscritos: sus,
      escenas: escenas.map((E, i) => ({ nombre: nombreEscena(E, i), dibujo: E.estado().cuadros - antes[i], nodos: E.estado().nodos }))
    };
  };

  /* ---------- (b) El espejo coincide con la caja de toque ---------- */
  V.espejo = function (o) {
    o = o || {};
    const fallas = [], escenas = V.escenas(), vistos = [];
    const corridos = [];
    let visibles = 0, minimo = Infinity, desvio = 0, ocultos = 0, ocultosVisibles = 0;
    escenas.forEach((E, k) => {
      const quien = nombreEscena(E, k);
      if (!E.espejo) return;
      if (E.el && E.el.scrollIntoView && !o.sinScroll) E.el.scrollIntoView({ block: 'center' });
      const lz = E.lienzo.getBoundingClientRect();
      E.espejo.querySelectorAll('.pp-espejo__b').forEach(b => {
        const n = b.ppNodo, nombre = quien + ' · ' + (b.getAttribute('aria-label') || b.getAttribute('data-nodo') || '?');
        if (!n || n.escena !== E) { fallas.push(nombre + ': el botón no tiene nodo'); return; }
        if (!b.getAttribute('aria-label')) fallas.push(nombre + ': el botón no tiene nombre accesible');
        const r = b.getBoundingClientRect();
        /* Un nodo que no se ve (visible: false, su capa oculta o alfa 0) no se toca: su botón tiene que estar oculto. */
        const invisible = n.visible === false || (n._c && n._c.visible === false) || (typeof n.alfa === 'number' && !(n.alfa > 0));
        if (invisible && !b.hidden && r.width > 0 && r.height > 0) {
          ocultosVisibles++;
          fallas.push(nombre + ': su nodo no se ve (visible ' + n.visible + ', alfa ' + n.alfa + ') y su botón sigue a la vista');
          return;
        }
        if (b.hidden || !(r.width > 0 && r.height > 0)) { ocultos++; return; }
        visibles++;
        const c = E.cajaToque(n);
        if (!c) { fallas.push(nombre + ': su nodo no tiene caja de toque'); return; }
        const a = E.aPantalla(c.x, c.y, n.capa), ax = a.x, ay = a.y;
        const z = E.aPantalla(c.x + c.w, c.y + c.h, n.capa);
        /* Lo que sale del lienzo se recorta, y si queda de menos de 44 px se corre hacia dentro (como dice el contrato). */
        let x0 = Math.max(ax, lz.left), x1 = Math.min(z.x, lz.right), y0 = Math.max(ay, lz.top), y1 = Math.min(z.y, lz.bottom), m, corrido = false;
        if (x1 - x0 < TOQUE) { m = Math.max(lz.left, Math.min(lz.right - TOQUE, (x0 + x1) / 2 - TOQUE / 2)); x0 = m; x1 = m + TOQUE; corrido = true; }
        if (y1 - y0 < TOQUE) { m = Math.max(lz.top, Math.min(lz.bottom - TOQUE, (y0 + y1) / 2 - TOQUE / 2)); y0 = m; y1 = m + TOQUE; corrido = true; }
        const dx = (r.left + r.right) / 2 - (x0 + x1) / 2, dy = (r.top + r.bottom) / 2 - (y0 + y1) / 2;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (d > desvio) desvio = d;
        if (Math.min(r.width, r.height) < minimo) minimo = Math.min(r.width, r.height);
        if (d > 2) fallas.push(nombre + ': el centro del botón está a ' + dx.toFixed(1) + ', ' + dy.toFixed(1) + ' px del centro de su caja de toque');
        if (Math.abs(r.width - (x1 - x0)) > 2 || Math.abs(r.height - (y1 - y0)) > 2)
          fallas.push(nombre + ': el botón mide ' + r.width.toFixed(1) + '×' + r.height.toFixed(1) + ' y su caja de toque ' + (x1 - x0).toFixed(1) + '×' + (y1 - y0).toFixed(1));
        if (r.width < TOQUE - 0.1 || r.height < TOQUE - 0.1) fallas.push(nombre + ': el botón mide ' + r.width.toFixed(1) + '×' + r.height.toFixed(1) + ' px, menos de 44');
        /* Por otro camino: el punto del centro del botón, preguntado al motor, cae en la zona de toque de ese nodo. */
        const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        if (!corrido) {
          const p = E.aLienzo(cx, cy);
          if (E.enPunto(p.x, p.y, q => q === n) !== n) fallas.push(nombre + ': el motor no encuentra el nodo en el centro de su botón');
        } else {
          /* Una pieza casi fuera de la vista: su botón se corrió hacia dentro para medir 44 px y ya no queda centrado
             en la zona que reconoce E.enPunto. Se anota cuánto del botón sigue sobre esa zona (no es falla: es el contrato). */
          const ix = Math.min(r.right, z.x) - Math.max(r.left, ax), iy = Math.min(r.bottom, z.y) - Math.max(r.top, ay);
          corridos.push({ nombre: nombre, sobreSuZona: ix > 0 && iy > 0 ? Math.round(100 * ix * iy / (r.width * r.height)) : 0 });
        }
        /* Y en la página: lo que recibe el toque ahí es un botón de este espejo (el suyo, o el de una pieza de más arriba). */
        if (cx >= 0 && cy >= 0 && cx <= window.innerWidth && cy <= window.innerHeight) {
          const t = document.elementFromPoint(cx, cy);
          if (!t || !t.classList || !t.classList.contains('pp-espejo__b') || t.parentNode !== E.espejo)
            fallas.push(nombre + ': en el centro de su botón el toque lo recibe ' + (t ? t.tagName + '.' + String(t.className).slice(0, 30) : 'nadie'));
          else vistos.push(1);
        }
      });
    });
    if (!o.sinScroll) window.scrollTo(0, 0);
    return { escenas: escenas.length, botones: visibles, ocultos, ocultosVisibles, comprobadosEnPagina: vistos.length, minimo: minimo === Infinity ? null : +minimo.toFixed(1), desvioMax: +desvio.toFixed(2), corridos, fallas };
  };

  /* ---------- Todo lo interactivo a la vista ---------- */
  V.aLaVista = function () {
    const fallas = [], ancho = document.documentElement.clientWidth;
    let n = 0;
    const lista = document.querySelectorAll('button,a[href],select,input,textarea,summary,[role=button],[tabindex]:not([tabindex="-1"])');
    lista.forEach(el => {
      const s = getComputedStyle(el);
      let r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0) || s.visibility === 'hidden' || s.display === 'none' || !(+s.opacity > 0)) return;
      n++;
      const nombre = el.tagName.toLowerCase() + ' «' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 28) + '»';
      if (r.left < -0.5 || r.right > ancho + 0.5) { fallas.push(nombre + ': se sale del ancho de la pantalla (' + Math.round(r.left) + ' a ' + Math.round(r.right) + ' de ' + ancho + ')'); return; }
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      r = el.getBoundingClientRect();
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      if (cy < 0 || cy > window.innerHeight || cx < 0 || cx > window.innerWidth) { fallas.push(nombre + ': no se alcanza ni con scroll'); return; }
      const t = document.elementFromPoint(cx, cy);
      const esEspejo = el.classList.contains('pp-espejo__b');
      const bien = t && (t === el || el.contains(t) || (esEspejo && t.classList && t.classList.contains('pp-espejo__b') && t.parentNode === el.parentNode));
      if (!bien) fallas.push(nombre + ': lo tapa ' + (t ? t.tagName.toLowerCase() + '.' + String(t.className).slice(0, 30) : 'algo fuera de la página'));
    });
    window.scrollTo(0, 0);
    return { controles: n, fallas };
  };

  /* ---------- (e) Movimiento reducido: nada a medias y los avisos llegan ---------- */
  V.animReducida = async function () {
    const PP = window.SAMSAN_PAPEL, A = PP && PP.anim, fallas = [];
    if (!A) return { sinAnim: true, fallas };
    if (PP.ajustes.movimiento !== false) return { fallas: ['PP.ajustes.movimiento no está en false: la prueba no dice nada'] };
    const bitacora = [];
    const nodo = () => ({ x: 0, y: 0, angulo: 0, escala: 1, escalaX: 1, escalaY: 1, alfa: 1, elev: 0, casa: { x: 5, y: 6 }, escena: { pedir() {} } });
    const exigir = (cond, que, dato) => { if (!cond) fallas.push(que + (dato !== undefined ? ' -> ' + JSON.stringify(dato) : '')); };
    const aviso = t => () => { bitacora.push(t); };
    /* Interpolar: salta al final en el cuadro siguiente y avisa. */
    const o1 = { x: 0 }, m1 = A.a(o1, { x: 100 }, { ms: 500, alTerminar: aviso('a') });
    /* Secuencia: los avisos llegan en el orden en que habrían llegado con movimiento. */
    const o2 = { x: 0 }, o3 = { x: 0 };
    const sec = A.sec([
      function () { return A.a(o2, { x: 10 }, { ms: 300, alTerminar: aviso('sec1') }); },
      function () { return A.a(o3, { x: 20 }, { ms: 300, alTerminar: aviso('sec2') }); }
    ]);
    if (sec && sec.luego) sec.luego(c => { bitacora.push('secFin:' + c); });
    /* Gestos, cada uno sobre su nodo. */
    const g = {};
    const con = (nombre, fn) => { const n = nodo(); g[nombre] = { n, m: fn(n, { alTerminar: aviso(nombre) }) }; };
    con('levantar', (n, o) => A.levantar(n, o));
    con('posar', (n, o) => { n.elev = 1; return A.posar(n, 50, 60, o); });
    con('volver', (n, o) => { n.x = 80; n.y = 90; n.elev = 1; return A.volver(n, o); });
    con('sacudir', (n, o) => { n.x = 33; return A.sacudir(n, o); });
    con('pop', (n, o) => { n.alfa = 0; return A.pop(n, o); });
    con('salir', (n, o) => A.salir(n, o));
    let alMedio = 0;
    con('voltear', (n, o) => A.voltear(n, () => { alMedio++; }, o));
    const bucleLatir = A.latir(nodo()), bucleFlotar = A.flotar(nodo());
    for (let i = 0; i < 12; i++) await cuadro();      /* «en el cuadro siguiente»: se dan doce, de sobra */
    await espera(60);
    exigir(o1.x === 100 && m1 && m1.activa === false && m1.completa === true, 'a(): no saltó al final', { x: o1.x, activa: m1 && m1.activa, completa: m1 && m1.completa });
    exigir(o2.x === 10 && o3.x === 20, 'sec(): no llevó sus pasos al final', [o2.x, o3.x]);
    const orden = bitacora.filter(t => /^sec/.test(t)).join(' ');
    exigir(orden === 'sec1 sec2 secFin:true', 'sec(): los avisos no llegaron en orden', orden);
    ['a', 'levantar', 'posar', 'volver', 'sacudir', 'pop', 'salir', 'voltear'].forEach(t => exigir(bitacora.indexOf(t) >= 0, t + ': no llegó su alTerminar'));
    const v = k => g[k].n;
    exigir(v('levantar').elev === 1, 'levantar: no quedó arriba', v('levantar').elev);
    exigir(v('posar').x === 50 && v('posar').y === 60 && v('posar').elev === 0 && v('posar').escala === 1, 'posar: no quedó posada en su sitio', v('posar'));
    exigir(v('volver').x === 5 && v('volver').y === 6 && v('volver').elev === 0, 'volver: no quedó en su casa', v('volver'));
    exigir(v('sacudir').x === 33, 'sacudir: no quedó donde estaba', v('sacudir').x);
    exigir(v('pop').alfa === 1 && v('pop').escala === 1, 'pop: no quedó a la vista y a su tamaño', v('pop'));
    exigir(v('salir').alfa === 0 && v('salir').escala === 1, 'salir: no desapareció del todo', v('salir'));
    exigir(v('voltear').escalaX === 1 && alMedio === 1, 'voltear: quedó a medio voltear o no cambió de cara', { escalaX: v('voltear').escalaX, alMedio });
    exigir(bucleLatir && bucleLatir.activa === false && bucleFlotar && bucleFlotar.activa === false, 'latir o flotar arrancaron con movimiento reducido');
    Object.keys(g).forEach(k => exigir(g[k].m && g[k].m.activa === false, k + ': su manejador sigue activo'));
    const vivas = typeof A.activas === 'function' ? A.activas() : null;
    exigir(vivas === 0 || vivas === null, 'quedaron animaciones vivas', vivas);
    return { avisos: bitacora.length, vivas, fallas };
  };

  /* ---------- Foco ---------- */
  V.activo = function () {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return null;
    const r = el.getBoundingClientRect();
    let visible = null;
    try { visible = el.matches(':focus-visible'); } catch (e) { visible = null; }
    /* ¿Algo lo tapa? Lo que hay en su centro debe ser él (o, en el espejo, el botón de una pieza de más arriba). */
    const t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    const espejo = el.classList.contains('pp-espejo__b');
    const libre = !!t && (t === el || el.contains(t) || (espejo && t.classList && t.classList.contains('pp-espejo__b') && t.parentNode === el.parentNode));
    return {
      tapadoPor: libre ? null : (t ? t.tagName.toLowerCase() + '.' + String(t.className || '').slice(0, 30) : 'el borde de la ventana'),
      delMotor: /(^|\s)pp-/.test(String(el.className || '')),
      etiqueta: el.tagName.toLowerCase(), clase: String(el.className || ''), nombre: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 28),
      x: r.left, y: r.top, w: r.width, h: r.height, focusVisible: visible, apagado: !!el.disabled,
      firma: el.tagName.toLowerCase() + '.' + String(el.className || '').split(/\s+/).filter(Boolean).sort().join('.')
    };
  };

  /* ---------- Entrada: parejas pieza -> destino para un arrastre de verdad ---------- */
  /* Devuelve, por cada pieza tomable a la vista, un destino que la acepta, con sus centros en la ventana. */
  /* Cómo está la primera entrada de la página (o la k): cada pieza tomable y cada destino con su centro en la
     ventana, qué hay tomado y qué botón tiene el foco. Con ver, pone la escena a la vista antes de medir. */
  V.entrada = function (k, ver) {
    const reg = V.entradas[k || 0];
    if (!reg || !reg.E || reg.E.destruida) return { entradas: V.entradas.length, piezas: [], destinos: [], bitacora: V.bitacoraEntrada.length };
    const E = reg.E, en = reg.en;
    if (ver && E.el && E.el.scrollIntoView) E.el.scrollIntoView({ block: 'center' });
    const centro = n => {
      const c = n.caja() || E.cajaToque(n);
      if (!c) return { x: 0, y: 0 };
      const p = E.aPantalla(c.x + c.w / 2, c.y + c.h / 2, n.capa);
      return { x: +p.x.toFixed(1), y: +p.y.toFixed(1) };
    };
    const vivo = n => n && n.escena === E && n.visible !== false;
    const donde = n => { try { const d = typeof en.donde === 'function' ? en.donde(n) : null; return d ? idDe(d) : null; } catch (e) { return null; } };
    let est = {};
    try { est = en.estado() || {}; } catch (e) { est = {}; }
    const act = document.activeElement;
    return {
      entradas: V.entradas.length, bitacora: V.bitacoraEntrada.length,
      tomada: idDe(est.tomada), modo: est.modo || null, candidato: idDe(est.candidato), bloqueada: !!est.bloqueada,
      foco: act && act.getAttribute ? act.getAttribute('data-nodo') : null,
      piezas: reg.tomables.filter(t => vivo(t.n)).map(t => Object.assign(centro(t.n), {
        id: idDe(t.n), nombre: t.n.nombre || '', elev: +(+t.n.elev || 0).toFixed(3), en: donde(t.n), boton: !!(t.n.el && !t.n.el.hidden)
      })),
      destinos: reg.destinos.filter(q => vivo(q.n)).map(q => Object.assign(centro(q.n), { id: idDe(q.n), nombre: q.n.nombre || '' }))
    };
  };
  /* Los destinos que hoy aceptan a una pieza (sin acepta, todos). */
  V.aceptan = function (k, id) {
    const reg = V.entradas[k || 0], E = reg && reg.E, n = E && E.porId(id);
    if (!n) return [];
    return reg.destinos.filter(q => q.n && q.n !== n && q.n.escena === E && q.n.visible !== false).filter(q => {
      try { return !q.o || typeof q.o.acepta !== 'function' || q.o.acepta(n, q.n) !== false; } catch (e) { return false; }
    }).map(q => idDe(q.n));
  };
  V.bitacora = function (desde) { return V.bitacoraEntrada.slice(desde || 0); };

  /* ---------- Gancho de la página: window.__demo<Modulo>.medir(o) -> { fallas: [...] } ---------- */
  /* En la fase 'fps' se usa, si la demo lo trae, su fps(ms) o su fpsPreparar() + fpsMedir(ms, true): devuelven { fpsP5 }. */
  /* Lo que devuelve la demo se exige con su forma: un medir() sin { fallas: [...] } o un fps() sin fpsP5 numérico
     no miden nada, y eso es falla (antes pasaban como «sin fallas»). Por esta vía la carga es la que elija la demo:
     el verificador lo rotula así (la del presupuesto la piden los guiones medida_<pagina>.js). */
  V.gancho = async function (nombre, o) {
    const h = window[nombre];
    o = o || {};
    if (!h || typeof h.medir !== 'function') return { sinGancho: true, fallas: [] };
    if (o.fase === 'fps') {
      let m = null;
      if (typeof h.fps === 'function') m = await h.fps(o.ms || 3000);
      else if (typeof h.fpsMedir === 'function') { if (typeof h.fpsPreparar === 'function') await h.fpsPreparar(); m = await h.fpsMedir(o.ms || 3000, true); }
      else return { sinFps: true, fallas: [] };
      let dato = null;
      try { dato = JSON.parse(JSON.stringify(m === undefined ? null : m)); } catch (e) { dato = { fpsP5: m && m.fpsP5 }; }
      const fallas = m && Array.isArray(m.fallas) ? m.fallas.map(String) : [];
      const num = m && typeof m.fpsP5 === 'number' && isFinite(m.fpsP5);
      if (!num) fallas.push('fps() no devolvió { fpsP5: número }: no midió nada -> ' + JSON.stringify(dato).slice(0, 160));
      if (num && typeof m.cuadros === 'number' && m.cuadros <= 20) fallas.push('casi no hubo cuadros (' + m.cuadros + '): la medida no dice nada');
      return { fallas, fps: num ? [m.fpsP5] : null, medida: dato, cargaPropia: true };
    }
    let r = await h.medir(o);
    /* Solo datos simples: lo que no se pueda pasar a JSON (nodos, escenas) se deja fuera. */
    try { r = JSON.parse(JSON.stringify(r === undefined ? null : r)); } catch (e) { r = { fallas: r && Array.isArray(r.fallas) ? r.fallas.map(String) : ['medir() devolvió algo que no se puede leer'], sinDatos: true }; }
    if (!r || !Array.isArray(r.fallas)) return { fallas: ['medir() no devolvió { fallas: [...] } -> ' + JSON.stringify(r).slice(0, 160)], dato: r };
    return r;
  };
})();
