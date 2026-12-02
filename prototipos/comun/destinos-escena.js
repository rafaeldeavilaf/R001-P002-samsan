/* ============================================================
   DESTINOS SOBRE EL MOTOR DE PAPEL (1 dic 2026) — el mismo «llevar cada carta a su lugar» de prototipos/comun/destinos.js,
   dibujado y jugado sobre assets/papel/ en vez de botones HTML.
   Uso: cambiar en la cabecera del boceto `// usa: destinos` por `// usa: destinos-escena`. P.destinos(cfg) recibe la MISMA
   configuracion (id, rotulo, titulo, texto, finTitulo, finTexto, cartas, destinos, arte, rondas con items 'poner' | 'rotular' | 'jefe')
   y hace lo mismo: mismas rondas por P.repaso, misma voz, mismos mensajes, misma escalera de pistas, mismas soluciones.
   Lo que cambia es la mesa:
     - una escena (PP.escena) con las paginas del album y la tira de cartas, todo de papel recortado;
     - PP.entrada para tomar y soltar: arrastrar con raton o dedo (con iman), tocar y tocar, o teclado (Tab, Enter, flechas, Escape);
       una carta mal puesta se sacude y vuelve sola a su sitio (sin derrota);
     - PP.anim para los gestos (aparecer, levantar, posar, el «no», el brillo de la pista) y PP.particulas para celebrar;
     - PP.ui.rotulo para la pregunta de guia.
   El texto que va en una carta o en una pagina (la palabra, el nombre bajo la foto, el numero de pagina) va impreso en la misma
   pieza de papel, en tinta oscura sobre papel claro (contraste mayor de 12:1), como las tarjetas de numero del catalogo: se mueve
   con la carta. El texto de la interfaz (consigna, pasos del jefe, pista, mensajes) sigue en HTML.
   Sin Canvas (jsdom, un navegador viejo) se juega con botones HTML simples: tocar la carta y luego el lugar.
   Para las pruebas: window.SAMSAN_DESTINOS (la solucion declarada, sin funciones, igual que destinos.js) y
   window.SAMSAN_DESTINOS_ESCENA() (donde esta dibujada cada carta y cada pagina, en px de la ventana).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP) return;
  var $ = P.$, esc = P.esc, A = PP.anim;

  var TINTA = '#1E1426', BLANCO = '#FFFDF6', PAPEL = '#FBF1DA', ORO = '#F2B53A', TIRA = '#A98252';
  var FUENTE = "'Nunito', system-ui, sans-serif";

  var css = document.createElement('style');
  css.textContent = [
    '.dz-escena{display:flex;flex-direction:column;align-items:center;width:100%}',
    '.dz-escena .rp-caja{order:-1;align-self:stretch;margin:0 0 6px;min-height:76px;box-sizing:border-box}',
    '.dz-escena .rp-caja[hidden]{display:block;visibility:hidden}',
    '.dz-mesa{width:100%;margin:4px 0 0}',
    '.dz-mesa .pp-escena{border-radius:6px;box-shadow:0 1px 2px rgba(42,30,20,.45),0 6px 14px rgba(42,30,20,.22)}',
    '.dz-escena .pp-ui-rotulo{margin:0 0 4px;font-size:17px}',
    '.dz-pasos{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 0}',
    '.dz-paso{padding:4px 12px;border-radius:999px;background:#FFFDF6;color:#1E1426;font-weight:900;font-size:1.1rem;box-shadow:0 1px 1px rgba(42,30,20,.5),0 2px 5px rgba(42,30,20,.2)}',
    '.dz-paso.is-ahora{background:#FFF3C4;box-shadow:0 0 0 3px #F2B53A}',
    '.dz-paso.is-hecho{background:#D8F0C8}',
    '.dz-paso.is-hecho::before{content:"";display:inline-block;width:6px;height:11px;margin:0 8px 2px 2px;border:solid #1E1426;border-width:0 3px 3px 0;transform:rotate(42deg)}',
    /* sin Canvas: botones simples */
    '.dz-sl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0}',
    '.dz-sl button{min-width:88px;min-height:56px;font:inherit;font-weight:900;border:1px solid rgba(110,80,40,.3);border-radius:8px;background:#FFFDF6;color:#1E1426}',
    '.dz-sl button[aria-pressed="true"]{box-shadow:0 0 0 4px #F2B53A}',
    '@media (max-width:480px){.dz-escena .rp-consigna{margin:2px 0}}',
    '@media (max-width:480px){.dz-jefe .rp-consigna{display:none}.dz-jefe .dz-pasos{gap:6px;margin:2px 0}.dz-jefe .dz-paso:not(.is-ahora){font-size:0;width:18px;height:18px;padding:0}.dz-jefe .dz-paso.is-hecho::before{margin:1px 0 0 5px;width:4px;height:9px;border-width:0 2px 2px 0}.dz-jefe .dz-paso.is-ahora{font-size:1rem;line-height:1.2}}'
  ].join('');
  document.head.appendChild(css);

  /* ---------- La letra de lo impreso: Nunito, si ya cargo (si no, la del sistema y otra clave de pieza) ---------- */
  function letraLista() {
    try { return !document.fonts || !document.fonts.check || document.fonts.check('900 20px Nunito'); } catch (e) { return true; }
  }
  try { if (document.fonts && document.fonts.load) document.fonts.load('900 20px Nunito'); } catch (e) { /* sin fuentes */ }

  /* Escribe un texto centrado que quepa en ancho (baja la letra hasta 11 px). */
  function imprimir(g, t, x, y, tam, ancho, color) {
    if (!g.fillText) return;
    g.save();
    var px = tam;
    g.font = '900 ' + px + 'px ' + FUENTE;
    while (px > 11 && g.measureText && g.measureText(t).width > ancho) { px -= 1; g.font = '900 ' + px + 'px ' + FUENTE; }
    g.fillStyle = color || TINTA; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, x, y);
    g.restore();
  }
  function redondo(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function estrella(g, x, y, r) {
    g.beginPath();
    for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.48 : r; g[k ? 'lineTo' : 'moveTo'](x + rr * Math.cos(a), y + rr * Math.sin(a)); }
    g.closePath();
  }

  /* ---------- Piezas (cada una se hace una vez: PP.pieza con clave) ---------- */
  /* Pagina del album: hoja crema cortada a tijera, con un marco de foto (cuatro esquineros) y abajo su pie: la palabra,
     el numero de pagina en un circulo dorado, o nada (ahi se pega la palabra en la ronda de rotular). */
  function pagina(w, h, fotoH, pie, numero) {
    var k = 'dz-pag:' + w + 'x' + h + ':' + fotoH + ':' + (pie || '') + ':' + (numero || '') + ':' + (letraLista() ? 'n' : 's');
    return PP.pieza({ forma: PP.formas.rect(w, h), color: PAPEL, altura: 1, grosor: 2, semilla: 31, fibra: 0.4, clave: k,
      encima: function (g) {
        var x0 = -w / 2 + 7, y0 = -h / 2 + 7, fw = w - 14, fh = fotoH - 4, e = 13;
        g.save();
        g.fillStyle = 'rgba(120,90,50,.10)'; g.fillRect(x0, y0, fw, fh);
        g.fillStyle = '#5A4128';
        [[x0, y0, 1, 1], [x0 + fw, y0, -1, 1], [x0, y0 + fh, 1, -1], [x0 + fw, y0 + fh, -1, -1]].forEach(function (q) {
          g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + e * q[2], q[1]); g.lineTo(q[0], q[1] + e * q[3]); g.closePath(); g.fill();
        });
        var yPie = -h / 2 + fotoH + (h - fotoH) / 2;
        if (pie) imprimir(g, pie, 0, yPie, 19, w - 12);
        if (numero) {
          g.fillStyle = ORO; g.beginPath(); g.arc(0, yPie, 14, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(42,30,20,.35)'; g.lineWidth = 1.5; g.stroke();
          imprimir(g, String(numero), 0, yPie + 1, 17, 24);
        }
        if (!pie && !numero && h - fotoH > 20) {   /* el sitio de la palabra: una raya de puntos */
          g.strokeStyle = 'rgba(90,65,40,.55)'; g.lineWidth = 2; if (g.setLineDash) g.setLineDash([4, 5]);
          g.strokeRect(-w / 2 + 9, -h / 2 + fotoH + 3, w - 18, h - fotoH - 12);
        }
        g.restore();
      } });
  }
  /* Foto (carta de la tira): cartulina blanca con el nombre impreso abajo. */
  function foto(w, h, nombre) {
    var k = 'dz-foto:' + w + 'x' + h + ':' + (nombre || '') + ':' + (letraLista() ? 'n' : 's');
    return PP.pieza({ forma: PP.formas.rect(w, h), color: BLANCO, altura: 2, grosor: 2, semilla: 47, fibra: 0.35, clave: k,
      encima: function (g) { if (nombre) imprimir(g, nombre, 0, h / 2 - 12, 14, w - 8); } });
  }
  /* Carta de palabra: cartulina amarilla clara con la palabra grande. */
  function palabraCarta(w, h, t) {
    var k = 'dz-pal:' + w + 'x' + h + ':' + t + ':' + (letraLista() ? 'n' : 's');
    return PP.pieza({ forma: PP.formas.rect(w, h), color: '#FFF4CC', altura: 2, grosor: 2, semilla: 53, fibra: 0.35, clave: k,
      encima: function (g) { imprimir(g, t, 0, 1, 22, w - 10); } });
  }
  function tira(w, h) {
    return PP.pieza({ forma: PP.formas.rect(w, h), color: TIRA, altura: 1, grosor: 3, carton: true, semilla: 61, fibra: 0.6, clave: 'dz-tira:' + w + 'x' + h });
  }
  /* Junta una pieza de fondo con una silueta (grupo) puesta con los pies en pieY. */
  function conDibujo(fondo, dib, pieY, nombre) {
    var partes = [[fondo, 0, 0]];
    if (dib) {
      var m = PP.medida(dib), dy = pieY - (m.cy + m.h / 2);
      (dib.partes || [[dib, 0, 0]]).forEach(function (q) { partes.push([q[0], (q[1] || 0) - m.cx, (q[2] || 0) + dy]); });
    }
    return { partes: partes, nombre: nombre, dibujar: function (ctx, x, y) { partes.forEach(function (q) { PP.dibujar(ctx, q[0], x + q[1], y + q[2]); }); } };
  }
  /* El brillo de la pista: un marco dorado grueso con una estrella en la esquina (forma, no solo color). Se hace una vez por tamaño. */
  var AROS = {};
  function aro(w, h) {
    var k = Math.round(w) + 'x' + Math.round(h) + '@' + PP.dpr();
    if (AROS[k] !== undefined) return AROS[k];
    var d = PP.dpr(), m = 16, c = document.createElement('canvas'), g;
    c.width = Math.ceil((w + 2 * m) * d); c.height = Math.ceil((h + 2 * m) * d);
    g = c.getContext ? c.getContext('2d') : null;
    if (!g) return (AROS[k] = null);
    g.setTransform(d, 0, 0, d, m * d, m * d);
    g.save(); g.shadowColor = 'rgba(242,181,58,.9)'; g.shadowBlur = 9 * d;
    g.lineWidth = 6; g.strokeStyle = ORO; redondo(g, -3, -3, w + 6, h + 6, 9); g.stroke(); g.restore();
    g.lineWidth = 2; g.strokeStyle = '#8A5A12'; redondo(g, -6, -6, w + 12, h + 12, 11); g.stroke();
    g.fillStyle = ORO; g.strokeStyle = '#8A5A12'; g.lineWidth = 2; estrella(g, w - 2, -2, 11); g.fill(); g.stroke();
    return (AROS[k] = { c: c, m: m });
  }
  function dibAro(ctx, n) {
    var a = n.datos && n.datos.brilla ? n.datos.aro : null;
    if (a) ctx.drawImage(a.c, -n.datos.w / 2 - a.m, -n.datos.h / 2 - a.m, n.datos.w + 2 * a.m, n.datos.h + 2 * a.m);
  }

  /* ---------- Distribucion: ancha (portatil) o angosta (telefono), en unidades logicas ---------- */
  function distribuir(ancha, nD, nC, esRot, conArte, pie) {
    var L = { AN: ancha ? 720 : 320 }, g = ancha ? 14 : 8;
    L.cw = ancha ? 84 : 70; L.ch = ancha ? 104 : 102;                        /* foto: cabe la silueta mas alta (72) y su nombre */
    var cols = ancha ? nD : Math.min(nD, 3), filas = Math.ceil(nD / cols);
    L.pw = Math.min(ancha ? 128 : 100, Math.floor((L.AN - g * (cols + 1)) / cols));
    if (esRot) { L.ww = Math.min(L.pw - 8, ancha ? 120 : 96); L.wh = ancha ? 46 : 44; }   /* carta de palabra */
    L.escPuesta = ancha ? 1 : 0.8;                                           /* en el telefono la foto puesta se achica: la pagina es mas baja */
    L.fotoH = conArte ? (ancha ? 92 : 96) : Math.round(L.ch * L.escPuesta) + 14;
    L.pieH = esRot ? L.wh + 12 : pie ? (ancha ? 34 : 32) : 8;
    L.ph = L.fotoH + L.pieH;
    var y = g + 6;
    L.dest = [];
    for (var f = 0; f < filas; f++) {
      var enFila = Math.min(cols, nD - f * cols), x0 = (L.AN - (enFila * L.pw + (enFila - 1) * g)) / 2;
      for (var i = 0; i < enFila; i++) L.dest.push({ x: x0 + i * (L.pw + g) + L.pw / 2, y: y + L.ph / 2 });
      y += L.ph + g;
    }
    var cw = esRot ? L.ww : L.cw, chh = esRot ? L.wh : L.ch, gc = ancha ? 18 : 8;
    L.tiraY = y + 4; L.tiraH = chh + (ancha ? 22 : 16);
    var xc = (L.AN - (nC * cw + (nC - 1) * gc)) / 2;
    L.cartas = [];
    for (var j = 0; j < nC; j++) L.cartas.push({ x: xc + j * (cw + gc) + cw / 2, y: L.tiraY + L.tiraH / 2 });
    L.AL = Math.ceil(L.tiraY + L.tiraH + g);
    return L;
  }

  P.destinos = function (cfg) {
    var CLAVES_DEST = Object.keys(cfg.destinos);
    var memo = {};
    function dibujo(tabla, clave) {
      var k = tabla + ':' + clave;
      if (memo[k] === undefined) { var d = (tabla === 'c' ? cfg.cartas : cfg.destinos)[clave]; memo[k] = d && d.pieza ? d.pieza() : null; }
      return memo[k];
    }
    function nombreC(k) { return (cfg.cartas[k] && cfg.cartas[k].n) || k; }
    function nombreD(k) { return (cfg.destinos[k] && cfg.destinos[k].n) || k; }

    /* Para las pruebas: la solucion declarada de cada reto, sin funciones (igual que destinos.js). */
    window.SAMSAN_DESTINOS = {
      id: cfg.id, rondas: cfg.rondas, motor: 'escena',
      cartas: Object.keys(cfg.cartas).reduce(function (o, k) { o[k] = { n: nombreC(k) }; return o; }, {}),
      destinos: CLAVES_DEST.reduce(function (o, k) { o[k] = { n: nombreD(k) }; return o; }, {})
    };
    window.SAMSAN_DESTINOS_ESCENA = function () { return vivo ? vivo.estado() : null; };
    var vivo = null;
    if (cfg.arte) P.inicioArte = cfg.arte;

    /* Calidad: la partida ya la puso calidad.js; se mide una vez con la pagina a la vista y despues se vigila. */
    if (PP.calidad && PP.calidad.medir && !P.destinosMedido) {
      P.destinosMedido = true;
      try { PP.calidad.medir({ esperar: true }, function () { if (PP.calidad.vigilar) PP.calidad.vigilar(); }); } catch (e) { /* sin medir */ }
    }
    if (PP.calidad && PP.calidad.alCambiar) PP.calidad.alCambiar(function (n, a, motivo) { if (motivo !== 'movimiento') { memo = {}; AROS = {}; } });

    function montar(item, ctx) {
      var host = ctx.host, hecho = false, paso = 0, vivoYo = true;
      var esRot = item.t === 'rotular', esJefe = item.t === 'jefe';
      var verDest = item.destinos || CLAVES_DEST;
      var rotulos = item.rotulos !== false, conArte = item.arteDestino !== false;
      var puestas = {};               /* carta -> destino donde quedo */
      var fijo = null;                /* el destino que brilla todo el reto (rotular: «the glowing picture») */

      var arriba = esJefe ? '<div class="dz-pasos" id="dz-pasos" aria-live="polite">' + item.pasos.map(function (p, i) {
        return '<span class="dz-paso' + (i === 0 ? ' is-ahora' : '') + '" data-paso="' + i + '">' + esc(p.voz) + '</span>'; }).join('') + '</div>' : '';
      host.innerHTML = '<div class="dz-escena' + (esJefe ? ' dz-jefe' : '') + '" id="dz-escena">' +
        '<p class="rp-consigna" id="dz-consigna">' + esc(item.texto) + '</p>' + arriba + '<div class="dz-mesa" id="dz-mesa"></div></div>';
      var raiz = host.querySelector('.dz-escena'), mesa = host.querySelector('#dz-mesa');
      if (item.pregunta) {
        var q = PP.ui && PP.ui.rotulo ? PP.ui.rotulo(item.pregunta) : document.createElement('p');
        if (!q.textContent) q.textContent = item.pregunta;
        q.id = 'dz-pregunta'; q.classList.add('pp-pregunta');
        raiz.insertBefore(q, raiz.querySelector('#dz-pasos') || mesa);
      }
      /* La caja de pista de repaso.js queda despues del juego y la barra fija la tapa tras un error: se sube al principio. */
      var caja = document.querySelector('#rp-caja');
      if (caja) raiz.appendChild(caja);

      function validos(it) { return it.validos || [it.destino]; }
      function pasoAct() { return esJefe ? item.pasos[paso] : item; }

      /* ================= La mesa: escena, o botones si no hay Canvas ================= */
      var M = null;
      function armar() {
        var w = mesa.clientWidth || host.clientWidth || 0;
        var ancha = w >= 520;
        M = PP.escena && PP.escena(mesa, { ancho: ancha ? 720 : 320, alto: 300, nombre: 'Photo album', fondo: { color: '#C9A570' } });
        M = M ? mesaEscena(M, ancha) : mesaSimple();
      }

      /* ---------- Con escena ---------- */
      function mesaEscena(E, ancha) {
        var L = distribuir(ancha, verDest.length, item.cartas.length, esRot, conArte, rotulos || item.numeros);
        E.reajustar({ ancho: L.AN, alto: L.AL });
        var pa = PP.particulas ? PP.particulas(E, { max: 90 }) : null;
        var dests = {}, cartas = {}, entrando = 0;
        E.nodo({ pieza: tira(L.AN - 16, L.tiraH), x: L.AN / 2, y: L.tiraY + L.tiraH / 2, z: -5 });
        var aroD = aro(L.pw, L.ph), aroC = esRot ? aro(L.ww, L.wh) : aro(L.cw, L.ch);
        verDest.forEach(function (d, i) {
          var pz = pagina(L.pw, L.ph, L.fotoH, rotulos ? nombreD(d) : '', item.numeros ? i + 1 : 0);
          if (conArte) pz = conDibujo(pz, dibujo('d', d), -L.ph / 2 + L.fotoH - 8);
          dests[d] = E.nodo({ id: 'd-' + d, pieza: pz, x: L.dest[i].x, y: L.dest[i].y, toque: true, nombre: nombreD(d), orden: 20 + i, z: 0,
            dibujar: dibAro, datos: { clave: d, w: L.pw, h: L.ph, aro: aroD, brilla: false, pie: rotulos ? nombreD(d) : '', numero: item.numeros ? i + 1 : 0 } });
        });
        item.cartas.forEach(function (c, j) {
          var pz = esRot ? palabraCarta(L.ww, L.wh, c) : conDibujo(foto(L.cw, L.ch, nombreC(c)), dibujo('c', c), L.ch / 2 - 23);
          cartas[c] = E.nodo({ id: 'c-' + c, pieza: pz, x: L.cartas[j].x, y: L.cartas[j].y, toque: true, nombre: esRot ? c : nombreC(c), orden: 1 + j, z: 5,
            dibujar: dibAro, alfa: 0, datos: { clave: c, w: esRot ? L.ww : L.cw, h: esRot ? L.wh : L.ch, aro: aroC, brilla: false } });
        });
        /* Llegan las cartas: una tras otra, sin retrasar el juego (se pueden tomar mientras aparecen). */
        item.cartas.forEach(function (c, j) {
          entrando++;
          A.sec([j * 70, function () { return A.pop(cartas[c]); }], { de: cartas[c] }).luego(function () { cartas[c].alfa = 1; entrando--; E.pedir(); });
        });
        /* Dondequiera que se suelte una foto, cae dentro del marco de la pagina; una palabra, en el pie. */
        var dyDest = esRot ? L.ph / 2 - L.pieH / 2 : -L.ph / 2 + L.fotoH / 2 + 1;
        var en = PP.entrada(E, {
          iman: 56,
          alTomar: function (n, como) {
            if (hecho) return;
            ctx.accion();
            apagar(n);
            if (como !== 'arrastre') {
              P.sonido('paso'); ctx.mensaje('Now tap the place.', '');
              if (esRot) P.vozEn(n.datos.clave);   /* tomar una palabra la lee en voz alta */
            }
          },
          alCancelar: function (n, motivo) { if (!hecho && motivo === 'sin-destino') ctx.mensaje('Drop it on a place.', ''); }
        });
        function apagar(n) { if (n.datos.brilla && n !== fijo) { n.datos.brilla = false; E.pedir(); } }
        Object.keys(cartas).forEach(function (c) {
          en.tomable(cartas[c], {
            alSoltar: function (n, d) {
              var ok = soltar(n.datos.clave, d.datos.clave);
              if (ok) {
                /* Puesta: ya no se toma ni tiene boton (el destino trae casa: false; ver el informe del porte). */
                en.quitar(n, 'tomable'); n.toque = false;
                if (!esRot && L.escPuesta !== 1) A.a(n, { escala: L.escPuesta }, { ms: 220, curva: 'sale' });
                E.pedir();
              }
              return ok;
            },
            alPosar: function (n, d) {
              if (pa) pa.recortes(d.x, d.y + dyDest, { n: 10 });
              if (hecho && pa) pa.confeti(E.ancho / 2, L.dest[0].y, { n: 46 });
            }
          });
        });
        Object.keys(dests).forEach(function (d) {
          en.destino(dests[d], { dx: 0, dy: dyDest, casa: false });
          en.tocable(dests[d], function () { if (!hecho) ctx.mensaje(esRot ? 'Pick a word first.' : 'Pick a card from the line first.', ''); });
        });

        /* Cambio de forma (girar el telefono): se rehace la mesa con lo que ya estaba puesto. */
        var quitarTam = E.alCambiarTamano(function () {
          var w = mesa.clientWidth || 0;
          if (!vivoYo || !(w > 0) || (w >= 520) === ancha) return;
          A.espera(0, { salta: true }).luego(function () { if (vivoYo && M && M.E === E) { M.destruir(); armar(); } });
        });

        return {
          E: E,
          brillar: function (tabla, clave, siempre) {
            var n = tabla === 'c' ? cartas[clave] : dests[clave];
            if (!n || (tabla === 'c' && puestas[clave])) return;
            n.datos.brilla = true;
            if (siempre) fijo = n;
            /* Tres latidos y queda quieto con su marco: la escena se duerme (con menos movimiento, solo el marco). */
            A.onda(n, { escala: 0.07 }, { ms: 2400, por: true, cede: true, forma: function (p) { var s = Math.sin(Math.PI * 3 * p); return s * s; } });
            E.pedir();
          },
          limpiarBrillos: function () {
            [dests, cartas].forEach(function (t) { Object.keys(t).forEach(function (k) { if (t[k] !== fijo) t[k].datos.brilla = false; }); });
            E.pedir();
          },
          sacudir: function (d) { if (dests[d]) A.sacudir(dests[d], { fuerza: 6 }); },
          poner: function () { /* la carta ya va volando a su sitio (entrada.js la posa) */ },
          fin: function () { fijo = null; [dests, cartas].forEach(function (t) { Object.keys(t).forEach(function (k) { t[k].datos.brilla = false; }); }); en.bloquear(true); E.pedir(); },
          estado: function () {
            var rl = E.lienzo.getBoundingClientRect();
            /* En px de la ventana; lx y ly, respecto a la esquina del lienzo (no cambian si la pagina se desplaza). */
            function caja(n) {
              var c = n.caja(), a, b;
              if (!c) return null;
              a = E.aPantalla(c.x, c.y, n.capa); b = E.aPantalla(c.x + c.w, c.y + c.h, n.capa);
              return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, lx: (a.x + b.x) / 2 - rl.left, ly: (a.y + b.y) / 2 - rl.top };
            }
            var e = en.estado();
            return {
              modo: 'escena', ancha: ancha, ancho: E.ancho, alto: E.alto, escalaCss: E.escalaCss, entrando: entrando,
              anim: A.estado(), cuadros: E.estado().cuadros, nodos: E.estado().nodos, tomada: e.tomada ? e.tomada.datos.clave : null, bloqueada: e.bloqueada,
              cartas: Object.keys(cartas).map(function (k) {
                var n = cartas[k], r = caja(n) || {};
                r.id = k; r.puesta = puestas[k] || null; r.tomable = !!(n._ent && n._ent.tom); r.boton = !!(n.el && !n.el.hidden); r.brilla = !!n.datos.brilla;
                r.alfa = n.alfa; r.escala = n.escala; return r;
              }),
              destinos: Object.keys(dests).map(function (k) {
                var n = dests[k], r = caja(n) || {};
                r.id = k; r.brilla = !!n.datos.brilla; r.pie = n.datos.pie; r.numero = n.datos.numero; r.arte = conArte; r.boton = !!(n.el && !n.el.hidden); return r;
              })
            };
          },
          destruir: function () {
            try { quitarTam(); } catch (e) { /* nada */ }
            try { en.destruir(); } catch (e) { /* nada */ }
            try { if (pa) pa.destruir(); } catch (e) { /* nada */ }
            try { E.destruir(); } catch (e) { /* nada */ }
          }
        };
      }

      /* ---------- Sin Canvas: botones simples (tocar la carta y luego el lugar) ---------- */
      function mesaSimple() {
        var elegida = null;
        mesa.innerHTML = '<div class="dz-sl" role="group" aria-label="Places">' + verDest.map(function (d, i) {
          return '<button type="button" data-destino="' + d + '">' + (rotulos ? esc(nombreD(d)) : item.numeros ? String(i + 1) : esc(nombreD(d))) + '</button>'; }).join('') + '</div>' +
          '<div class="dz-sl" role="group" aria-label="Cards">' + item.cartas.map(function (c) {
          return '<button type="button" data-carta="' + esc(c) + '" aria-pressed="false">' + esc(esRot ? c : nombreC(c)) + '</button>'; }).join('') + '</div>';
        function cartaEl(c) { return mesa.querySelector('[data-carta="' + c + '"]'); }
        Array.prototype.forEach.call(mesa.querySelectorAll('[data-carta]'), function (b) {
          b.addEventListener('click', function () {
            if (hecho) return;
            Array.prototype.forEach.call(mesa.querySelectorAll('[data-carta]'), function (x) { x.setAttribute('aria-pressed', 'false'); });
            elegida = b.getAttribute('data-carta'); b.setAttribute('aria-pressed', 'true');
            ctx.accion(); ctx.mensaje('Now tap the place.', '');
          });
        });
        Array.prototype.forEach.call(mesa.querySelectorAll('[data-destino]'), function (b) {
          b.addEventListener('click', function () {
            if (hecho) return;
            if (!elegida) { ctx.mensaje(esRot ? 'Pick a word first.' : 'Pick a card from the line first.', ''); return; }
            var c = elegida;
            if (soltar(c, b.getAttribute('data-destino'))) { var e = cartaEl(c); if (e) e.hidden = true; elegida = null; }
          });
        });
        return {
          brillar: function () {}, limpiarBrillos: function () {}, sacudir: function () {}, poner: function () {}, fin: function () {},
          estado: function () { return { modo: 'sin-lienzo', cartas: [], destinos: [] }; },
          destruir: function () { mesa.innerHTML = ''; }
        };
      }

      /* ================= La regla del juego (la misma de destinos.js) ================= */
      function terminar(texto) {
        hecho = true;
        if (caja) caja.hidden = true;
        var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
        M.fin();
        ctx.listo(texto);
      }
      /* ----- pistas en tres peldaños ----- */
      function pistasDe(p0) {
        var s = esJefe ? item.pasos[p0] : item;
        var carta = esRot ? s.palabra : s.carta;
        var cN = esRot ? 'the word "' + carta + '"' : 'the ' + nombreC(carta);
        ctx.peldanos(item.pistas || [
          { texto: esJefe ? 'Listen: ' + s.voz + ' What do we need?' : 'Listen again. Think about ' + cN + '.', visual: function () { M.limpiarBrillos(); } },
          { texto: 'Find ' + cN + '.', visual: function () { M.brillar('c', carta); } },
          { texto: 'Take it to the ' + nombreD(s.destino) + '.', visual: function () { M.brillar('c', carta); M.brillar('d', s.destino); } }
        ]);
        if (item.medio) M.brillar('d', esJefe ? item.pasos[0].destino : item.destino);
      }

      /* ----- soltar una carta en un destino: true si queda puesta ----- */
      function soltar(carta, destino) {
        if (hecho) return false;
        ctx.accion();
        M.limpiarBrillos();
        var s = pasoAct();
        var bien = esRot ? (carta === s.palabra) : (carta === s.carta);
        var lugar = validos(s).indexOf(destino) >= 0;
        if (bien && lugar) {
          puestas[carta] = destino; M.poner(carta, destino); P.sonido('paso');
          if (esJefe) {
            var chip = host.querySelector('.dz-paso[data-paso="' + paso + '"]'); if (chip) { chip.classList.remove('is-ahora'); chip.classList.add('is-hecho'); }
            paso++;
            if (paso >= item.pasos.length) { terminar(item.bien); return true; }
            var sig = host.querySelector('.dz-paso[data-paso="' + paso + '"]'); if (sig) sig.classList.add('is-ahora');
            var cn = $('#dz-consigna'); if (cn) cn.textContent = item.pasos[paso].voz;
            ctx.mensaje('Good! Next: ' + item.pasos[paso].voz, 'bien');
            pistasDe(paso); P.vozEn(item.pasos[paso].voz);
            return true;
          }
          terminar(item.bien);
          return true;
        }
        M.sacudir(destino); P.sonido('mal');
        if (esRot) {
          if (carta !== s.palabra) ctx.fallo('Oops! That says "' + carta + '". Try again.');
          else ctx.fallo('Oops! That is not the picture. Try again.');
          M.brillar('d', s.destino);
          P.vozEn(carta);
          return false;
        }
        if (lugar) ctx.mensaje('Not this one. Listen: ' + (esJefe ? s.voz : item.texto), 'mal');   /* el lugar es bueno, la carta no */
        else ctx.fallo('Oops! Not the ' + nombreD(destino) + '. Try again.');
        P.vozEn(esJefe ? s.voz : item.voz);
        return false;
      }

      armar();
      vivo = { estado: function () { var r = M.estado(); r.hecho = hecho; r.paso = paso; r.puestas = puestas; return r; } };
      pistasDe(0);
      /* Rotular: «Find the word for the glowing picture»: la pagina brilla desde el principio y hasta acertar. */
      if (esRot) M.brillar('d', item.destino, true);

      return { destruir: function () { vivoYo = false; if (M) M.destruir(); M = null; vivo = null; host.innerHTML = ''; } };
    }

    P.repaso({
      id: cfg.id, rotulo: cfg.rotulo, titulo: cfg.titulo, texto: cfg.texto, finTitulo: cfg.finTitulo, finTexto: cfg.finTexto,
      rondas: cfg.rondas, montar: montar
    });
  };
})();
