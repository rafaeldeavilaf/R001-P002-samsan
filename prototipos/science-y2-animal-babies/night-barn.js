// titulo: Night Barn
// usa: destinos
/* ============================================================
   NIGHT BARN — Science Year 2, Animals and their babies (boceto de papel)
   Ficha: docs/temas/science-y2-animal-babies.md (seccion 3). Motor: prototipos/comun/destinos.js. Arte: C.animal (biblioteca de papel).
   Verbo: llevar a casa. De noche en el establo los bebes se salieron de su sitio; la voz dice una pista («The lamb is cold.») y el niño
   lleva al bebe con su mama. Ronda 1: tres mamas con su nombre. Ronda 2: cuatro mamas, la pista solo nombra al bebe.
   Ronda 3: se lleva la palabra al bebe que brilla. Ronda 4 jefe: tres bebes seguidos. Sin derrota; voz solo en ingles y local.
   Las pistas son propias: el material del colegio es temario (regla 8). Los animales llevan dos puntos por ojos (decision pendiente de Rafael).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;

  var PAR = { cow: 'calf', hen: 'chick', dog: 'puppy', cat: 'kitten', sheep: 'lamb', horse: 'foal', duck: 'duckling', pig: 'piglet' };
  var MAMA = {}; Object.keys(PAR).forEach(function (m) { MAMA[PAR[m]] = m; });
  var PISTA = { calf: 'The calf wants milk.', chick: 'The chick is cold.', puppy: 'The puppy is lost.', kitten: 'The kitten is sleepy.',
    lamb: 'The lamb is cold.', foal: 'The foal is hungry.', duckling: 'The duckling wants its mom.', piglet: 'The piglet is in the mud.' };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* cartas = bebes; mamas visibles = la suya y las que se piden. */
  function llevar(bebe, mamas, cartas, extra) {
    var it = { t: 'poner', carta: bebe, destino: MAMA[bebe], cartas: cartas, destinos: mamas, rotulos: true, arteDestino: true,
      texto: PISTA[bebe], voz: PISTA[bebe] + ' Take it to its mom.', bien: 'The ' + bebe + ' is home with its ' + (MAMA[bebe] === 'hen' ? 'mother hen' : 'mom') + '!',
      pregunta: 'Who is its mom?' };
    for (var x in (extra || {})) it[x] = extra[x];
    return it;
  }
  function nombre(bebe, mamas, cartas) {
    return { t: 'poner', carta: bebe, destino: MAMA[bebe], cartas: cartas, destinos: mamas, rotulos: true, arteDestino: true,
      texto: cap(bebe) + '!', voz: cap(bebe) + '! Take it to its mom.', bien: 'A ' + bebe + ' is a baby ' + MAMA[bebe] + '.' };
  }
  function palabra(bebe, bebes, cartas) {
    return { t: 'rotular', palabra: bebe, destino: bebe, cartas: cartas, destinos: bebes, rotulos: false, arteDestino: true,
      texto: 'Find the word for the glowing baby.', voz: 'Which word is it? Tap a word to hear it.', bien: 'This is a ' + bebe + '.' };
  }
  function tormenta(bebes, mamas, cartas) {
    var ps = bebes.map(function (b) { return { voz: PISTA[b], carta: b, destino: MAMA[b] }; });
    return { t: 'jefe', pasos: ps, cartas: cartas, destinos: mamas, rotulos: true, arteDestino: true,
      texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: 'All the babies are home!' };
  }

  var RONDAS = [
    { nombre: 'Take it home', texto: 'Listen. Take the baby to its mom.', items: [
      llevar('puppy', ['dog', 'cow', 'hen'], ['puppy'], { medio: true }),
      llevar('calf', ['hen', 'cow', 'dog'], ['calf', 'puppy']),
      llevar('chick', ['hen', 'sheep', 'cow'], ['chick', 'calf', 'puppy']),
      llevar('kitten', ['sheep', 'cat', 'dog'], ['puppy', 'kitten', 'chick']),
      llevar('lamb', ['sheep', 'horse', 'cat'], ['lamb', 'kitten', 'calf']),
      llevar('foal', ['pig', 'horse', 'duck'], ['duckling', 'foal', 'lamb']),
      llevar('duckling', ['duck', 'hen', 'pig'], ['foal', 'duckling', 'chick']),
      llevar('piglet', ['cow', 'pig', 'horse'], ['piglet', 'calf', 'foal'])
    ] },
    { nombre: 'Whose baby?', texto: 'Listen to the name of the baby. Find its mom.', items: [
      nombre('lamb', ['sheep', 'cow', 'dog', 'cat'], ['lamb', 'kitten', 'puppy']),
      nombre('piglet', ['pig', 'horse', 'hen', 'duck'], ['piglet', 'foal', 'chick']),
      nombre('calf', ['dog', 'cow', 'pig', 'sheep'], ['calf', 'lamb', 'piglet']),
      nombre('duckling', ['hen', 'duck', 'cat', 'cow'], ['duckling', 'chick', 'kitten']),
      nombre('foal', ['sheep', 'dog', 'horse', 'pig'], ['foal', 'calf', 'puppy']),
      nombre('kitten', ['cat', 'dog', 'duck', 'horse'], ['kitten', 'duckling', 'lamb']),
      nombre('chick', ['duck', 'hen', 'sheep', 'cat'], ['chick', 'piglet', 'foal']),
      nombre('puppy', ['cow', 'pig', 'dog', 'hen'], ['puppy', 'duckling', 'calf'])
    ] },
    { nombre: 'Label the babies', texto: 'One baby is glowing. Find its word.', items: [
      palabra('calf', ['calf', 'lamb', 'foal'], ['lamb', 'calf', 'foal']),
      palabra('chick', ['chick', 'duckling', 'kitten'], ['kitten', 'chick', 'duckling']),
      palabra('puppy', ['kitten', 'puppy', 'piglet'], ['piglet', 'kitten', 'puppy']),
      palabra('lamb', ['lamb', 'calf', 'chick'], ['chick', 'lamb', 'calf']),
      palabra('foal', ['foal', 'puppy', 'duckling'], ['puppy', 'foal', 'duckling']),
      palabra('piglet', ['piglet', 'lamb', 'kitten'], ['lamb', 'piglet', 'kitten']),
      palabra('duckling', ['duckling', 'chick', 'foal'], ['foal', 'chick', 'duckling']),
      palabra('kitten', ['kitten', 'piglet', 'calf'], ['kitten', 'calf', 'piglet'])
    ] },
    { nombre: 'The big storm', texto: 'Listen to three babies. Take each one home, in order.', items: [
      tormenta(['lamb', 'chick', 'kitten'], ['sheep', 'hen', 'cat', 'cow'], ['kitten', 'calf', 'lamb', 'chick']),
      tormenta(['piglet', 'foal', 'duckling'], ['horse', 'pig', 'duck', 'dog'], ['duckling', 'puppy', 'piglet', 'foal']),
      tormenta(['calf', 'puppy', 'lamb'], ['dog', 'cow', 'sheep', 'pig'], ['lamb', 'piglet', 'calf', 'puppy'])
    ] }
  ];

  var cartas = {}, destinos = {};
  Object.keys(PAR).forEach(function (m) {
    var b = PAR[m];
    cartas[b] = { n: b, pieza: function () { return C.animal({ valor: b }); } };
    destinos[b] = { n: b, pieza: function () { return C.animal({ valor: b }); } };
    destinos[m] = { n: m, pieza: function () { return C.animal({ valor: m }); } };
  });

  P.destinos({
    id: 'science-y2-animal-babies', rotulo: 'Science · Year 2', titulo: 'Night Barn', texto: 'The babies are lost in the barn. Take them home!',
    finTitulo: 'All the babies are home!', finTexto: 'You know the baby animals.',
    cartas: cartas, destinos: destinos, rondas: RONDAS,
    arte: function (host) {
      host.style.cssText += ';width:210px;height:140px';
      [['cow', 0, 18, 90], ['calf', 100, 66, 60]].forEach(function (a) {
        var s = document.createElement('span'); s.style.cssText = 'position:absolute;left:' + a[1] + 'px;top:' + a[2] + 'px;width:' + a[3] + 'px;height:' + a[3] * 0.8 + 'px';
        s.appendChild(P.pintarPieza(C.animal({ valor: a[0] }), a[3], a[3] * 0.8)); host.appendChild(s);
      });
    }
  });
})();
