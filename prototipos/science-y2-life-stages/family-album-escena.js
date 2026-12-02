// titulo: Family Album (paper engine)
// usa: destinos-escena
/* ============================================================
   FAMILY ALBUM SOBRE EL MOTOR DE PAPEL — Science Year 2, Stages of human life (boceto de papel)
   Es family-album.js con tres cambios: la linea «// usa:» (destinos-escena en vez de destinos), el id y el rotulo, para que
   las dos versiones convivan y se comparen. Todo lo demas (rondas, pistas, voz, soluciones) es la misma configuracion.
   Ficha: docs/temas/science-y2-life-stages.md (seccion 3). Motor: prototipos/comun/destinos-escena.js.
   Verbo: ordenar y ubicar. La voz dice una pista («I drink milk. I sleep a lot.») y el niño pone la foto (una silueta de papel,
   sin cara y de colores, no color piel) en la pagina de su etapa de un album que va de la mas joven a la mas vieja.
   Ronda 1 «Who am I?»: tres etapas, con la palabra en la pagina. Ronda 2 «Next page»: cinco etapas, paginas sin palabra, solo numeradas
   (se identifican por su lugar en la fila). Ronda 3 «Label the album»: seis etapas; se lleva la palabra al dibujo.
   Ronda 4 jefe «Family day»: tres pistas seguidas. Sin derrota. Voz solo en ingles y con voces locales (P.vozEn). Todo escrito a mano.
   Las pistas son propias: el material del colegio es temario (regla 8).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;

  var ETAPAS = ['baby', 'toddler', 'child', 'teenager', 'adult', 'elder'];
  var VALOR = { baby: 'bebe', toddler: 'toddler', child: 'nino', teenager: 'teenager', adult: 'adulto', elder: 'adultoMayor' };
  var PISTA = {
    baby: 'I drink milk. I sleep a lot.', toddler: 'I crawl. I am learning to walk.', child: 'I go to school. I like to play.',
    teenager: 'I am growing fast. I like sports and music.', adult: 'I go to work. I take care of my family.', elder: 'I have gray hair. I tell old stories.'
  };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function etapa(k) { return function () { return C.etapa({ valor: VALOR[k] }); }; }

  /* Ronda 1: la palabra y la pista; hay tres paginas con su palabra. */
  function quien(k, cartas, extra) {
    var it = { t: 'poner', carta: k, destino: k, cartas: cartas, destinos: ['baby', 'child', 'adult'], rotulos: true, arteDestino: false,
      texto: cap(k) + '. ' + PISTA[k], voz: cap(k) + '. ' + PISTA[k], bien: 'This is the ' + k + '. Good!' };
    for (var x in (extra || {})) it[x] = extra[x];
    return it;
  }
  /* Ronda 2: solo la pista; cinco paginas sin palabra, con su numero. */
  var CINCO = ['baby', 'toddler', 'child', 'adult', 'elder'];
  function pagina(k, cartas) {
    return { t: 'poner', carta: k, destino: k, cartas: cartas, destinos: CINCO, rotulos: false, arteDestino: false, numeros: true,
      texto: PISTA[k], voz: PISTA[k], bien: (/^[aeiou]/.test(k) ? 'An ' : 'A ') + k + ' goes on page ' + (CINCO.indexOf(k) + 1) + '.', pregunta: 'Which page is it?' };
  }
  /* Ronda 3: seis dibujos sin palabra; se lleva la palabra. */
  function palabra(k, cartas) {
    return { t: 'rotular', palabra: k, destino: k, cartas: cartas, destinos: ETAPAS, rotulos: false, arteDestino: true,
      texto: 'Find the word for the glowing picture.', voz: 'Which word is it? Tap a word to hear it.', bien: 'This is the ' + k + '.' };
  }
  /* Ronda 4: tres pistas seguidas. */
  function dia(pasos, cartas) {
    var ps = pasos.map(function (k) { return { voz: PISTA[k].split('. ')[0].replace(/\.?$/, '.'), carta: k, destino: k }; });
    return { t: 'jefe', pasos: ps, cartas: cartas, destinos: CINCO, rotulos: false, arteDestino: false, numeros: true,
      texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: 'The album is ready!' };
  }

  var RONDAS = [
    { nombre: 'Who am I?', texto: 'Listen. Put the photo on the right page.', items: [
      quien('baby', ['baby'], { medio: true }),
      quien('child', ['child', 'baby']),
      quien('adult', ['adult', 'child', 'baby']),
      quien('baby', ['adult', 'baby', 'child']),
      quien('child', ['baby', 'adult', 'child']),
      quien('adult', ['child', 'adult', 'baby']),
      quien('baby', ['child', 'baby', 'adult']),
      quien('child', ['adult', 'child', 'baby'])
    ] },
    { nombre: 'Next page', texto: 'The pages go from the youngest to the oldest. Find the page.', items: [
      pagina('toddler', ['toddler', 'baby', 'child']),
      pagina('elder', ['adult', 'elder', 'baby']),
      pagina('child', ['child', 'toddler', 'adult']),
      pagina('baby', ['elder', 'baby', 'toddler']),
      pagina('adult', ['child', 'adult', 'elder']),
      pagina('toddler', ['baby', 'toddler', 'elder']),
      pagina('elder', ['elder', 'child', 'toddler']),
      pagina('child', ['adult', 'baby', 'child'])
    ] },
    { nombre: 'Label the album', texto: 'One picture is glowing. Find its word.', items: [
      palabra('toddler', ['baby', 'toddler', 'child']),
      palabra('teenager', ['adult', 'child', 'teenager']),
      palabra('elder', ['elder', 'adult', 'baby']),
      palabra('baby', ['toddler', 'baby', 'elder']),
      palabra('child', ['teenager', 'child', 'toddler']),
      palabra('adult', ['adult', 'teenager', 'elder']),
      palabra('teenager', ['teenager', 'toddler', 'adult']),
      palabra('elder', ['child', 'elder', 'teenager'])
    ] },
    { nombre: 'Family day', texto: 'Listen to three clues. Put each photo on its page.', items: [
      dia(['baby', 'child', 'elder'], ['elder', 'baby', 'adult', 'child']),
      dia(['toddler', 'adult', 'child'], ['child', 'toddler', 'baby', 'adult']),
      dia(['elder', 'baby', 'toddler'], ['toddler', 'adult', 'baby', 'elder'])
    ] }
  ];
  /* Las pistas del jefe son la primera frase de cada pista de la ronda 1 y 2. */
  RONDAS[3].items.forEach(function (it) { it.pasos.forEach(function (p) { p.voz = PISTA[p.carta].split('. ')[0] + (/\.$/.test(PISTA[p.carta].split('. ')[0]) ? '' : '.'); }); it.texto = it.pasos[0].voz; it.voz = it.pasos.map(function (p) { return p.voz; }).join(' '); });
  /* Ronda 3: la pieza de cada destino es la silueta; sin la palabra (rotulos:false). */
  var cartas = {}, destinos = {};
  ETAPAS.forEach(function (k) { cartas[k] = { n: k, pieza: etapa(k) }; destinos[k] = { n: k, pieza: etapa(k) }; });

  P.destinos({
    id: 'science-y2-life-stages-escena', rotulo: 'Science · Year 2 · paper', titulo: 'Family Album', texto: 'Fill the album. Learn the stages of life.',
    finTitulo: 'The album is full!', finTexto: 'You know the stages of life.',
    cartas: cartas, destinos: destinos, rondas: RONDAS,
    arte: function (host) {
      host.style.cssText += ';width:200px;height:130px';
      [['baby', 22], ['child', 62], ['adult', 104], ['elder', 150]].forEach(function (p) {
        var s = document.createElement('span'); s.style.cssText = 'position:absolute;left:' + p[1] + 'px;top:0;width:48px;height:120px';
        s.appendChild(P.pintarPieza(etapa(p[0])(), 48, 120)); host.appendChild(s);
      });
    }
  });
})();
