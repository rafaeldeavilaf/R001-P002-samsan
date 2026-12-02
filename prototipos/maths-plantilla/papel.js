// titulo: Paper sketch template
// usa: motor-papel
// usa: cascaron
/* ============================================================
   PLANTILLA DE BOCETO CON EL MOTOR DE PAPEL (1 dic 2026)
   El punto de partida para un boceto de papel. Copia este archivo a
   prototipos/<materia>-<tema>/<nombre>.js, cambia NIVEL y TXT, y cambia
   el reto en colocar() y alSoltar(). Lo demás (arranque, entrada, gesto
   de acierto, gema (P.gemaPapel del cascarón) y limpieza) ya funciona.
     python tools/build.py --boceto maths-plantilla/papel
     -> _local/proto-maths-plantilla-papel.html
   Contrato del motor: docs/motor-papel.md (y la cabecera de cada módulo
   en assets/papel/, que manda). Ejemplo grande: prototipos/maths-papel/sala.js.

   Este reto: tres tarjetas y una caja. Lleva el número más grande a la
   caja: arrastrando, tocando la tarjeta y luego la caja, o con el teclado
   (Tab, Enter, flechas, Enter). La equivocada se sacude y vuelve (sin
   castigo ni cuenta de errores); la buena se posa, salen confeti y una
   gema, y aparece la pantalla final.

   REGLAS QUE ESTE ARCHIVO YA CUMPLE (no las rompas al copiarlo):
   - Nada de requestAnimationFrame, setTimeout ni setInterval: las esperas
     son PP.anim.espera o un número dentro de PP.anim.sec.
   - Ningún texto en el lienzo: los textos van en HTML (PP.ui) y viven en TXT.
     Los números de las tarjetas son piezas del catálogo.
   - Cada pieza tocable lleva `nombre`: sin él no hay botón en el espejo y
     no se puede jugar con teclado.
   - Sin Canvas (jsdom, tools/humo_prototipos.js) PP.escena devuelve null:
     la página sigue viva y no lanza error.
   - Al salir se destruye todo: partículas, entrada, escena y vigilancia.
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP || !PP.ui) return;
  var UI = PP.ui, C = PP.catalogo;

  /* ---------- 1. El nivel, a mano: es un boceto ---------- */
  var NIVEL = { cartas: [3, 7, 5], meta: 7 };
  /* Todo texto visible vive aquí (el motor no trae ninguno). */
  var TXT = {
    rotulo: 'Sketch', titulo: 'Paper sketch template', intro: 'Put the biggest number in the box.',
    pregunta: 'Put the biggest number in the box.', otra: 'Not that one. Try another card.', bien: 'Yes! That is the biggest.',
    mesa: 'Number table', caja: 'Box', carta: 'Card ', gemas: 'Gems',
    hecho: 'Done', textoFinal: 'You found the biggest number.', jugar: 'PLAY', otraVez: 'PLAY AGAIN',
    sinLienzo: 'This sketch needs a browser that can draw (canvas).'
  };

  /* ---------- 2. Estilos del boceto (el motor trae los de PP.ui) ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.k-pagina > header{display:none}.k-pagina{padding-top:8px;padding-bottom:8px}' +
    '.pt-raiz{display:flex;flex-direction:column;gap:8px;padding:10px}' +
    '.pt-cabeza{display:flex;align-items:center;justify-content:space-between;gap:8px}.pt-cabeza .pp-ui-rotulo{margin:0}' +
    '.pt-linea{margin:0;font-weight:800;font-size:1.1rem;text-align:center;min-height:1.5em}' +
    /* La escena no pasa del alto de la ventana: en 1366 × 768 todo queda a la vista sin scroll. */
    '.pt-escena{width:100%;max-width:calc((100vh - 210px) * 16 / 9);margin:0 auto}' +
    '@media (orientation:portrait){.pt-escena{max-width:none}}' +
    /* En el teléfono cada píxel de ancho cuenta: menos margen, piezas más grandes. */
    '@media (max-width:520px){.k-pagina{padding-left:6px;padding-right:6px}.pt-raiz.pp-ui-tablero{padding:8px}.pt-linea{font-size:1rem}}' +
    '.pt-centro{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}';
  document.head.appendChild(css);

  /* ---------- 3. Estado de una partida ---------- */
  var E = null, en = null, pa = null, quitarCalidad = null, quitarTamano = null;
  var caja = null, cartas = [], linea = null, contador = null, gemas = 0;
  var mapaCaja = null;              /* la caja se dibuja una vez en un lienzo y por cuadro solo se copia */
  var CW = 130, CH = 150;           /* tamaño de la caja, en unidades lógicas */

  /* La calidad: la partida ya la puso calidad.js al cargar; medir() la ajusta con la página a la vista. */
  if (PP.calidad) PP.calidad.medir({ esperar: true });

  function $(s) { return document.querySelector(s); }
  function div(clase) { var d = document.createElement('div'); if (clase) d.className = clase; return d; }

  /* ---------- 4. Limpieza al salir: siempre, antes de cambiar de pantalla ---------- */
  function limpiar() {
    if (pa) pa.destruir();                      /* antes que la escena: la escena no avisa al destruirse */
    if (en) en.destruir();
    if (E) E.destruir();
    if (quitarCalidad) quitarCalidad();
    if (quitarTamano) quitarTamano();
    if (PP.calidad) PP.calidad.dejarDeVigilar();
    E = en = pa = quitarCalidad = quitarTamano = caja = mapaCaja = null;
    cartas = [];
  }

  /* ---------- 5. Pantallas en HTML con PP.ui (texto nítido sobre papel claro) ---------- */
  function pantalla(titulo, texto, extra, boton, id) {
    var b = UI.boton({ texto: boton, primario: true, alPulsar: function () { P.sonido('paso'); jugar(); } });
    b.id = id;                                   /* #play: lo pulsa tools/humo_prototipos.js */
    var cuerpo = div('pt-centro'), h = document.createElement('h2'), p = document.createElement('p');
    h.textContent = titulo; p.textContent = texto;
    cuerpo.appendChild(UI.rotulo(TXT.rotulo)); cuerpo.appendChild(h);
    if (extra) cuerpo.appendChild(extra);
    cuerpo.appendChild(p); cuerpo.appendChild(b);
    $('#proto').textContent = '';
    $('#proto').appendChild(UI.tablero({ contenido: UI.panel({ contenido: cuerpo }) }));
  }
  function inicio() { pantalla(TXT.titulo, TXT.intro, null, TXT.jugar, 'play'); }
  function fin() {
    limpiar();
    pantalla(TXT.hecho, TXT.textoFinal, UI.gemas({ n: gemas, nombre: TXT.gemas }), TXT.otraVez, 'otra');
  }

  /* ---------- 6. La caja: un hueco del núcleo dibujado una vez ---------- */
  function dibujarCaja(ctx) {
    var d, g;
    if (!mapaCaja) {                             /* primera vez (o tras un cambio de calidad) */
      d = PP.dpr(); mapaCaja = document.createElement('canvas');
      mapaCaja.width = Math.ceil((CW + 8) * d); mapaCaja.height = Math.ceil((CH + 8) * d);
      g = mapaCaja.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
      PP.hueco(g, 4, 4, CW, CH);
    }
    ctx.drawImage(mapaCaja, -CW / 2 - 4, -CH / 2 - 4, CW + 8, CH + 8);
  }

  /* ---------- 7. Dónde va cada cosa: una distribución horizontal y otra vertical (teléfono) ---------- */
  var HORIZONTAL = { ancho: 800, alto: 450 }, VERTICAL = { ancho: 360, alto: 540 };   /* unidades lógicas */
  function colocar() {
    var v = E.ancho < E.alto, i, n, x, y;
    caja.pon({ x: E.ancho / 2, y: v ? 150 : 130 });
    for (i = 0; i < cartas.length; i++) {
      n = cartas[i];
      if (en && en.donde(n)) { x = caja.x; y = caja.y; }                     /* ya está en la caja */
      else { x = v ? 68 + i * 112 : 220 + i * 180; y = v ? 420 : 345; }
      PP.anim.pararTodo(n);
      n.pon({ x: x, y: y, elev: 0 });
      n.casa = { x: x, y: y };                   /* la casa es del juego: se mueve con la distribución */
    }
  }
  /* Al girar el teléfono cambia la forma del contenedor: otra distribución. */
  function alCambiarTamano() {
    var v = !!E.vertical;
    if (v === (E.ancho < E.alto)) return;
    en.soltarTodo();
    E.reajustar(v ? VERTICAL : HORIZONTAL);
    colocar();
  }

  /* ---------- 8. La regla del reto ---------- */
  function alSoltar(n) {
    if (n.datos.v !== NIVEL.meta) {
      linea.textContent = TXT.otra;
      P.sonido('mal');
      return false;                              /* «no» sin castigo: la entrada la sacude y la devuelve */
    }
    linea.textContent = TXT.bien;
    return true;                                 /* se posa en la caja; alPosar llega cuando ya está quieta */
  }
  /* El gesto de acierto: confeti, la gema que aparece con brillo y una pausa para mirar. */
  function acierto() {
    en.bloquear(true);                           /* ya no se toma nada más */
    gemas++;
    pa.confeti(caja.x, caja.y - 20);
    /* La gema del cascarón: suena, aparece con pop y brillo, pausa de 1,3 s para mirarla (igual con movimiento reducido) y fin. */
    P.gemaPapel(E, caja.x + (E.ancho < E.alto ? 110 : 150), caja.y, fin, { particulas: pa, alAparecer: function () { contador.pon(gemas); } });
  }

  /* ---------- 9. Una partida ---------- */
  function jugar() {
    var raiz = $('#proto'), host = div('pt-escena'), cabeza = div('pt-cabeza'), i, v;
    limpiar();
    linea = document.createElement('p'); linea.className = 'pt-linea'; linea.setAttribute('aria-live', 'polite');
    linea.textContent = TXT.pregunta;
    contador = UI.gemas({ n: gemas, nombre: TXT.gemas });
    cabeza.appendChild(UI.rotulo(TXT.rotulo)); cabeza.appendChild(contador);
    raiz.textContent = '';
    raiz.appendChild(UI.tablero({ contenido: [cabeza, UI.panel({ contenido: linea, cinta: 'arriba' }), host] }));
    raiz.firstChild.classList.add('pt-raiz');

    E = PP.escena(host, { ancho: HORIZONTAL.ancho, alto: HORIZONTAL.alto, nombre: TXT.mesa });
    if (!E) { linea.textContent = TXT.sinLienzo; return; }               /* sin Canvas: no revienta */
    if (E.vertical) E.reajustar(VERTICAL);

    caja = E.nodo({ id: 'caja', dibujar: dibujarCaja, tam: { w: CW, h: CH, cx: 0, cy: 0 }, toque: true, nombre: TXT.caja, orden: 10 });
    for (i = 0; i < NIVEL.cartas.length; i++) {
      v = NIVEL.cartas[i];
      cartas.push(E.nodo({ id: 'carta-' + v, pieza: C.tarjeta({ texto: String(v), ancho: 84, alto: 104 }), toque: true,
        nombre: TXT.carta + v, orden: i + 1, z: 2, datos: { v: v } }));
    }

    en = PP.entrada(E);
    cartas.forEach(function (n) { en.tomable(n, { alSoltar: alSoltar, alPosar: acierto }); });
    en.destino(caja);
    pa = PP.particulas(E);
    colocar();

    /* Mapas de bits propios se botan al cambiar la calidad (PP.limpiar no corre con dpr 1). */
    if (PP.calidad) {
      quitarCalidad = PP.calidad.alCambiar(function () { mapaCaja = null; if (E) E.pedir(); });
      PP.calidad.vigilar();
    }
    quitarTamano = E.alCambiarTamano(alCambiarTamano);
  }

  inicio();
})();
