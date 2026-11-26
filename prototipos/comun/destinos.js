/* ============================================================
   DESTINOS (25 nov 2026) — «llevar cada carta a su lugar», para los bocetos de papel de Science Y2.
   Es el verbo `place` modo `destinos` (y `secuencia` cuando los destinos van en orden) hecho dentro del boceto, como Paper Pal:
   la voz dice una pista en ingles, el niño lleva una carta (arrastrando con raton o dedo, o tocando la carta y luego el lugar)
   a su destino. Sin derrota: una carta mal puesta vuelve a la linea. Pistas en tres peldaños (repaso.js). Gema por ronda.
   Uso: `// usa: destinos` en la cabecera del boceto y, al final del boceto, P.destinos({ ... }) con:
     id, rotulo, titulo, texto, finTitulo, finTexto   (los de P.repaso)
     cartas:   { clave: { n: 'baby', pieza: function () { return C.etapa({ valor: 'bebe' }); } } }   lo que se arrastra
     destinos: { clave: { n: 'baby', pieza: function () { ... } } }                                   a donde se lleva (pieza es opcional)
     arte:     function (host) { ... }  dibuja la ilustracion de la pantalla inicial
     rondas:   [{ nombre, texto, items: [ item, ... ] }]
   Un item (todo texto en ingles, escrito a mano o por el ayudante de cada boceto):
     { t: 'poner', carta, destino, validos?: [claves], cartas: [claves de la linea], destinos?: [claves visibles],
       rotulos?: true|false, numeros?: true|false, arteDestino?: true|false, texto, voz, bien, pregunta?, medio?: true }
     { t: 'rotular', palabra, destino, cartas: [palabras], ... }      la carta es una palabra: se lleva al dibujo que nombra
     { t: 'jefe', pasos: [{ voz, carta, destino }], cartas, destinos?, texto, voz, bien }   varias cartas en orden
   El boceto queda en window.SAMSAN_DESTINOS (sin funciones) para las pruebas en Chrome real.
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  if (!P || !PP) return;
  var $ = P.$, esc = P.esc;

  var css = document.createElement('style');
  css.textContent = [
    '.dz-escena{display:flex;flex-direction:column;align-items:center;width:100%}',
    '.dz-escena .rp-caja{order:-1;align-self:stretch;margin:0 0 6px;min-height:76px;box-sizing:border-box}',
    '.dz-escena .rp-caja[hidden]{display:block;visibility:hidden}',
    '.dz-juego{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%}',
    '.dz-destinos{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,max-content));justify-content:center;gap:10px;width:100%}',
    '.dz-destino{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:88px;min-height:100px;padding:6px 8px;border:1px solid rgba(110,80,40,.3);border-radius:8px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:pointer;touch-action:manipulation;box-shadow:0 1px 1px rgba(42,30,20,.5),0 4px 9px rgba(42,30,20,.22)}',
    '.dz-destino:hover,.dz-destino.is-sobre{background:#FFF3C4;outline:3px dashed rgba(30,20,38,.5);outline-offset:-3px}',
    '.dz-destino.is-brilla{animation:dz-pulso .9s ease-in-out infinite;outline:4px solid #F2B53A;outline-offset:-2px;background:#FFF9E2}',
    '.dz-destino.is-no{animation:dz-no .35s ease-in-out;background:#F6D9D2}',
    '.dz-destino.is-bien{background:#E4F4DA;outline:3px solid rgba(60,160,60,.7);outline-offset:-2px}',
    '.dz-destino:focus-visible,.dz-carta:focus-visible{outline:4px solid #2F9BB8;outline-offset:3px}',
    '.dz-arte{position:relative;display:block;width:64px;height:56px;pointer-events:none}',
    '.dz-rotulo{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.dz-num{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#F2B53A;font-weight:900;font-size:1rem;pointer-events:none;box-shadow:0 1px 2px rgba(42,30,20,.4)}',
    '.dz-puestos{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;min-height:0;pointer-events:none}',
    '.dz-puestos .dz-mini{position:relative;display:block;width:44px;height:36px}',
    '.dz-puestos .dz-chip{padding:0 8px;border-radius:6px;background:#FFF3C4;font-weight:900;font-size:.95rem;box-shadow:0 1px 2px rgba(42,30,20,.4)}',
    '.dz-linea{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;min-height:96px;width:100%;padding:8px 8px 4px;border-top:6px solid #8A6A1E;border-radius:4px}',
    '.dz-carta{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:84px;min-height:84px;padding:4px 8px;border:1px solid rgba(110,80,40,.3);border-radius:8px;background:#FFFDF6;color:#1E1426;font:inherit;cursor:grab;touch-action:none;user-select:none;box-shadow:0 1px 1px rgba(42,30,20,.5),0 5px 9px rgba(42,30,20,.26)}',
    '.dz-carta small{font-size:.95rem;font-weight:900;pointer-events:none}',
    '.dz-carta .dz-arte{width:60px;height:44px}',
    '.dz-palabra{min-width:96px;min-height:70px;font-size:1.35rem;font-weight:900;letter-spacing:.02em}',
    '.dz-carta.is-elegido{background:#FFF3C4;transform:translateY(-4px);box-shadow:0 1px 1px rgba(42,30,20,.5),0 11px 14px rgba(42,30,20,.28),0 0 0 4px #F2B53A}',
    '.dz-carta.is-arrastra{opacity:.35}',
    '.dz-carta.is-brilla{animation:dz-pulso .9s ease-in-out infinite}',
    '.dz-fantasma{position:fixed;z-index:60;transform:translate(-50%,-50%);width:84px;height:64px;pointer-events:none;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))}',
    '.dz-fpalabra{display:flex;align-items:center;justify-content:center;border-radius:8px;background:#FFFDF6;font-weight:900;font-size:1.3rem;color:#1E1426;width:auto;min-width:96px;padding:0 10px}',
    '.dz-pasos{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:4px 0}',
    '.dz-paso{padding:4px 12px;border-radius:999px;background:#FFFDF6;color:#1E1426;font-weight:900;font-size:1.1rem;box-shadow:0 1px 1px rgba(42,30,20,.5),0 2px 5px rgba(42,30,20,.2)}',
    '.dz-paso.is-ahora{background:#FFF3C4;box-shadow:0 0 0 3px #F2B53A}',
    '.dz-paso.is-hecho{background:#D8F0C8}',
    '@keyframes dz-pulso{0%,100%{box-shadow:0 0 0 0 rgba(242,181,58,.9)}50%{box-shadow:0 0 0 9px rgba(242,181,58,0)}}',
    '@keyframes dz-no{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '@media (max-width:480px){.dz-destinos{grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:6px}.dz-destino{min-width:0;min-height:92px;padding:4px}.dz-linea{gap:6px;padding:6px 2px 2px}.dz-carta{min-width:0;min-height:80px;padding:4px 4px;flex:1 1 0}.dz-carta small{font-size:.8rem}.dz-palabra{font-size:1.1rem}.dz-escena .rp-consigna{margin:2px 0}}',
    '@media (min-width:700px){.dz-juego{gap:14px}.dz-linea{max-width:720px}}',
    /* Jefe en telefono: los pasos ya dicen lo que hay que hacer; sin la consigna repetida las cartas quedan sobre la barra aunque crezca con el mensaje. */
    '@media (max-width:480px){.dz-jefe .rp-consigna{display:none}.dz-jefe .dz-pasos{gap:6px;margin:2px 0}.dz-jefe .dz-paso:not(.is-ahora){font-size:0;width:18px;height:18px;padding:0}.dz-jefe .dz-paso.is-ahora{font-size:1rem;line-height:1.2}}',
    '@media (prefers-reduced-motion:reduce){.dz-destino.is-no,.dz-destino.is-brilla,.dz-carta.is-brilla{animation:none}}'
  ].join('');
  document.head.appendChild(css);

  P.destinos = function (cfg) {
    var CLAVES_DEST = Object.keys(cfg.destinos);
    var memo = {};
    function pieza(tabla, clave) {
      var k = tabla + ':' + clave;
      if (memo[k] === undefined) { var d = (tabla === 'c' ? cfg.cartas : cfg.destinos)[clave]; memo[k] = d && d.pieza ? d.pieza() : null; }
      return memo[k];
    }
    function nombreC(k) { return (cfg.cartas[k] && cfg.cartas[k].n) || k; }
    function nombreD(k) { return (cfg.destinos[k] && cfg.destinos[k].n) || k; }
    function arteEn(host, tabla, clave, w, h) {
      var pz = pieza(tabla, clave);
      if (pz && C) host.appendChild(P.pintarPieza(pz, w, h));
    }

    /* Para las pruebas: la solucion declarada de cada reto, sin funciones. */
    window.SAMSAN_DESTINOS = {
      id: cfg.id, rondas: cfg.rondas,
      cartas: Object.keys(cfg.cartas).reduce(function (o, k) { o[k] = { n: nombreC(k) }; return o; }, {}),
      destinos: CLAVES_DEST.reduce(function (o, k) { o[k] = { n: nombreD(k) }; return o; }, {})
    };
    if (cfg.arte) P.inicioArte = cfg.arte;

    function montar(item, ctx) {
      var host = ctx.host, elegido = null, hecho = false, suprimir = false, brillos = [], paso = 0;
      var esRot = item.t === 'rotular', esJefe = item.t === 'jefe';
      var verDest = item.destinos || CLAVES_DEST;
      var rotulos = item.rotulos !== false, conArte = item.arteDestino !== false;

      var destHTML = verDest.map(function (d, i) {
        return '<button type="button" class="dz-destino" data-destino="' + d + '" aria-label="' + esc(nombreD(d)) + '">' +
          (conArte ? '<span class="dz-arte" data-arte="' + d + '"></span>' : '') +
          (item.numeros ? '<span class="dz-num">' + (i + 1) + '</span>' : '') +
          (rotulos ? '<span class="dz-rotulo">' + esc(nombreD(d)) + '</span>' : '') +
          '<span class="dz-puestos"></span></button>';
      }).join('');
      var lineaHTML = '<div class="dz-linea" id="dz-linea" role="group" aria-label="' + (esRot ? 'Word cards' : 'Things to place') + '">' + item.cartas.map(function (c) {
        return esRot
          ? '<button type="button" class="dz-carta dz-palabra" data-carta="' + esc(c) + '" aria-label="' + esc(c) + '">' + esc(c) + '</button>'
          : '<button type="button" class="dz-carta" data-carta="' + c + '" aria-label="' + esc(nombreC(c)) + '"><span class="dz-arte" data-arte-c="' + c + '"></span><small>' + esc(nombreC(c)) + '</small></button>';
      }).join('') + '</div>';
      var arriba = esJefe ? '<div class="dz-pasos" id="dz-pasos" aria-live="polite">' + item.pasos.map(function (p, i) {
        return '<span class="dz-paso' + (i === 0 ? ' is-ahora' : '') + '" data-paso="' + i + '">' + esc(p.voz) + '</span>'; }).join('') + '</div>' : '';
      host.innerHTML =
        '<div class="dz-escena' + (esJefe ? ' dz-jefe' : '') + '" id="dz-escena">' +
          '<p class="rp-consigna" id="dz-consigna">' + esc(item.texto) + '</p>' +
          (item.pregunta ? '<p class="pp-pregunta" id="dz-pregunta">' + esc(item.pregunta) + '</p>' : '') + arriba +
          '<div class="dz-juego"><div class="dz-destinos" id="dz-destinos">' + destHTML + '</div>' + lineaHTML + '</div>' +
        '</div>';
      /* La caja de pista de repaso.js queda despues del juego y la barra fija la tapa tras un error: se sube al principio. */
      var caja = document.querySelector('#rp-caja'), esc0 = host.querySelector('.dz-escena');
      if (caja && esc0) esc0.appendChild(caja);
      Array.prototype.forEach.call(host.querySelectorAll('[data-arte]'), function (e) { arteEn(e, 'd', e.getAttribute('data-arte'), 64, 56); });
      Array.prototype.forEach.call(host.querySelectorAll('[data-arte-c]'), function (e) { arteEn(e, 'c', e.getAttribute('data-arte-c'), 60, 44); });

      function destEl(d) { return host.querySelector('.dz-destino[data-destino="' + d + '"]'); }
      function cartaEl(c) { return host.querySelector('.dz-carta[data-carta="' + c + '"]'); }
      function limpiarBrillos() { brillos.forEach(function (e) { e.classList.remove('is-brilla'); }); brillos = []; }
      function brillar(el) { if (el) { el.classList.add('is-brilla'); brillos.push(el); } }
      function marcar(clase, el, ms) {
        if (!el) return;
        el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase);
        setTimeout(function () { el.classList.remove(clase); }, ms || 450);
      }
      /* La carta llega: su dibujo (o su palabra) queda dentro del destino. */
      function poner(carta, destino) {
        var el = destEl(destino), cont = el && el.querySelector('.dz-puestos');
        if (!cont) return;
        if (esRot) { var s = document.createElement('span'); s.className = 'dz-chip'; s.setAttribute('data-puesto', carta); s.textContent = carta; cont.appendChild(s); }
        else {
          var m = document.createElement('span'); m.className = 'dz-mini'; m.setAttribute('data-puesto', carta);
          arteEn(m, 'c', carta, 44, 36); if (!m.firstChild) { m.className = 'dz-chip'; m.textContent = nombreC(carta); }
          cont.appendChild(m);
        }
        var b = cartaEl(carta); if (b) b.style.visibility = 'hidden';
      }
      function terminar(texto) {
        hecho = true;
        if (caja) caja.hidden = true;
        var bh = document.querySelector('#rp-hint'); if (bh) bh.disabled = true;
        Array.prototype.forEach.call(host.querySelectorAll('.dz-carta'), function (x) { x.disabled = true; });
        ctx.listo(texto);
      }
      function validos(it) { return it.validos || [it.destino]; }

      /* ----- pistas en tres peldaños ----- */
      function pistasDe(p0) {
        var s = esJefe ? item.pasos[p0] : item;
        var carta = esRot ? s.palabra : s.carta, cEl = function () { return cartaEl(carta); };
        var cN = esRot ? 'the word "' + carta + '"' : 'the ' + nombreC(carta);
        ctx.peldanos(item.pistas || [
          { texto: esJefe ? 'Listen: ' + s.voz + ' What do we need?' : 'Listen again. Think about ' + cN + '.', visual: function () { limpiarBrillos(); } },
          { texto: 'Find ' + cN + '.', visual: function () { var e = cEl(); if (e) e.classList.add('is-brilla'); } },
          { texto: 'Take it to the ' + nombreD(s.destino) + '.', visual: function () { var e = cEl(); if (e) e.classList.add('is-elegido'); brillar(destEl(s.destino)); } }
        ]);
        if (item.medio) brillar(destEl(esJefe ? item.pasos[0].destino : item.destino));
      }
      pistasDe(0);

      /* ----- soltar una carta en un destino ----- */
      function soltar(carta, destino) {
        if (hecho) return;
        ctx.accion();
        limpiarBrillos();
        var s = esJefe ? item.pasos[paso] : item;
        var bien = esRot ? (carta === s.palabra) : (carta === s.carta);
        var lugar = validos(s).indexOf(destino) >= 0;
        if (bien && lugar) {
          poner(carta, destino); marcar('is-bien', destEl(destino), 1200); P.sonido('paso');
          if (esJefe) {
            var chip = host.querySelector('.dz-paso[data-paso="' + paso + '"]'); if (chip) { chip.classList.remove('is-ahora'); chip.classList.add('is-hecho'); }
            deseleccionar(); paso++;
            if (paso >= item.pasos.length) { terminar(item.bien); return; }
            var sig = host.querySelector('.dz-paso[data-paso="' + paso + '"]'); if (sig) sig.classList.add('is-ahora');
            var cn = $('#dz-consigna'); if (cn) cn.textContent = item.pasos[paso].voz;
            ctx.mensaje('Good! Next: ' + item.pasos[paso].voz, 'bien');
            pistasDe(paso); P.vozEn(item.pasos[paso].voz);
            return;
          }
          terminar(item.bien);
          return;
        }
        marcar('is-no', destEl(destino), 400); P.sonido('mal');
        if (esRot) {
          if (carta !== s.palabra) ctx.fallo('Oops! That says "' + carta + '". Try again.');
          else ctx.fallo('Oops! That is not the picture. Try again.');
          brillar(destEl(s.destino));
          P.vozEn(carta);
          return;
        }
        if (lugar) ctx.mensaje('Not this one. Listen: ' + (esJefe ? s.voz : item.texto), 'mal');   /* el lugar es bueno, la carta no */
        else ctx.fallo('Oops! Not the ' + nombreD(destino) + '. Try again.');
        P.vozEn(esJefe ? s.voz : item.voz);
      }

      /* ----- elegir, arrastrar, tocar ----- */
      function deseleccionar() {
        elegido = null;
        Array.prototype.forEach.call(host.querySelectorAll('.dz-carta'), function (x) { x.classList.remove('is-elegido'); });
      }
      function elegir(c) {
        if (hecho) return;
        if (elegido === c) return;   /* ya elegida (por ejemplo tras un error): tocarla otra vez no la suelta, sigue lista para el lugar */
        deseleccionar();
        elegido = c; var b = cartaEl(c); if (b) b.classList.add('is-elegido'); P.sonido('paso'); ctx.accion();
        ctx.mensaje('Now tap the place.', '');
        if (esRot) P.vozEn(c);   /* tocar una palabra la lee en voz alta */
      }
      function destinoEn(x, y) {
        var el = document.elementFromPoint(x, y);
        while (el && el !== host) { if (el.classList && el.classList.contains('dz-destino')) return el; el = el.parentNode; }
        return null;
      }
      function marcarSobre(x, y) {
        Array.prototype.forEach.call(host.querySelectorAll('.dz-destino.is-sobre'), function (z) { z.classList.remove('is-sobre'); });
        var z = destinoEn(x, y); if (z) z.classList.add('is-sobre');
      }
      function limpiarSobre() { Array.prototype.forEach.call(host.querySelectorAll('.dz-destino.is-sobre'), function (z) { z.classList.remove('is-sobre'); }); }
      function fantasma(c) {
        var f = document.createElement('div');
        if (esRot) { f.className = 'dz-fantasma dz-fpalabra'; f.textContent = c; }
        else { f.className = 'dz-fantasma'; var pz = pieza('c', c); if (pz) f.appendChild(P.pintarPieza(pz, 72, 52)); else { f.className += ' dz-fpalabra'; f.textContent = nombreC(c); } }
        return f;
      }
      Array.prototype.forEach.call(host.querySelectorAll('.dz-carta'), function (btn) {
        var id = btn.getAttribute('data-carta');
        btn.addEventListener('pointerdown', function (ev) {
          if (hecho || (ev.button !== undefined && ev.button > 0)) return;
          var x0 = ev.clientX, y0 = ev.clientY, arrastra = false, fan = null;
          function mover(e) {
            if (!arrastra && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
              arrastra = true; deseleccionar(); btn.classList.add('is-arrastra');
              fan = fantasma(id); document.body.appendChild(fan);
            }
            if (arrastra) { fan.style.left = e.clientX + 'px'; fan.style.top = e.clientY + 'px'; marcarSobre(e.clientX, e.clientY); }
          }
          function soltarPuntero(e) {
            document.removeEventListener('pointermove', mover);
            document.removeEventListener('pointerup', soltarPuntero);
            document.removeEventListener('pointercancel', soltarPuntero);
            if (!arrastra) return;
            if (fan && fan.parentNode) fan.parentNode.removeChild(fan);
            btn.classList.remove('is-arrastra'); limpiarSobre();
            suprimir = true; setTimeout(function () { suprimir = false; }, 0);
            var z = e.type === 'pointerup' ? destinoEn(e.clientX, e.clientY) : null;
            if (z) soltar(id, z.getAttribute('data-destino')); else ctx.mensaje('Drop it on a place.', '');
          }
          document.addEventListener('pointermove', mover);
          document.addEventListener('pointerup', soltarPuntero);
          document.addEventListener('pointercancel', soltarPuntero);
        });
        btn.addEventListener('click', function () { if (suprimir) return; elegir(id); });
      });
      Array.prototype.forEach.call(host.querySelectorAll('.dz-destino'), function (z) {
        z.addEventListener('click', function () {
          if (elegido) soltar(elegido, z.getAttribute('data-destino'));
          else ctx.mensaje(esRot ? 'Pick a word first.' : 'Pick a card from the line first.', '');
        });
      });

      return { destruir: function () { limpiarSobre(); host.innerHTML = ''; } };
    }

    P.repaso({
      id: cfg.id, rotulo: cfg.rotulo, titulo: cfg.titulo, texto: cfg.texto, finTitulo: cfg.finTitulo, finTexto: cfg.finTexto,
      rondas: cfg.rondas, montar: montar
    });
  };
})();
