// titulo: My Healthy Day
// usa: destinos
/* ============================================================
   MY HEALTHY DAY — Science Year 2, Healthy habits (boceto de papel)
   Ficha: docs/temas/science-y2-healthy-habits.md (seccion 3). Motor: prototipos/comun/destinos.js. Arte: biblioteca de papel.
   Verbo: armar el dia. Ronda 1 «My plate»: cada comida va a la cesta «every day» o «sometimes» (sin «buena» ni «mala»).
   Ronda 2 «When?»: la voz cuenta un momento del dia y el niño pone el habito en morning, lunch, afternoon o night.
   Ronda 3 «Find the time»: lo mismo, con los momentos dibujados y sin palabras. Ronda 4 jefe «A full day»: tres pistas seguidas.
   Sin derrota; voz solo en ingles y local. Las pistas son propias: el material del colegio es temario (regla 8).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var CARTAS = {
    apple: function () { return C.fruta({ valor: 'manzana' }); }, banana: function () { return C.fruta({ valor: 'banano' }); },
    carrot: function () { return C.verdura({ valor: 'zanahoria' }); }, broccoli: function () { return C.verdura({ valor: 'brocoli' }); },
    bread: function () { return C.alimento({ valor: 'pan' }); }, cake: function () { return C.alimento({ valor: 'pastel' }); },
    cookie: function () { return C.alimento({ valor: 'galleta' }); }, water: function () { return C.vasoAgua({}); },
    soap: function () { return C.jabon({}); }, tooth: function () { return C.habito({ valor: 'diente' }); },
    toothpaste: function () { return C.habito({ valor: 'pasta' }); }, bed: function () { return C.cama({}); }, ball: function () { return C.habito({ valor: 'pelota' }); }
  };
  var DESTINOS = {
    everyday: { n: 'every day' }, sometimes: { n: 'sometimes' },
    morning: { n: 'morning', pieza: function () { return C.sol({}); } }, lunch: { n: 'lunch', pieza: function () { return C.reloj({ hora: 12 }); } },
    afternoon: { n: 'afternoon', pieza: function () { return C.nube({}); } }, night: { n: 'night', pieza: function () { return C.luna({ valor: 'creciente' }); } }
  };
  var MOMENTOS = ['morning', 'lunch', 'afternoon', 'night'];

  /* Ronda 1: la comida y su cesta. */
  var DIARIA = { apple: 1, banana: 1, carrot: 1, broccoli: 1, bread: 1, water: 1 };
  function plato(c, cartas) {
    var d = DIARIA[c] ? 'everyday' : 'sometimes';
    return { t: 'poner', carta: c, destino: d, cartas: cartas, destinos: ['everyday', 'sometimes'], rotulos: true, arteDestino: false,
      texto: cap(c) + '.', voz: cap(c) + '. Is it an every day food, or a sometimes food?', pregunta: 'Is it for every day, or sometimes?',
      bien: DIARIA[c] ? 'We can eat ' + c + ' every day.' : 'We eat ' + c + ' sometimes.' };
  }
  /* Rondas 2 y 3: el habito y su momento. */
  function cuando(c, momento, clue, cartas, conPalabras, extra) {
    var it = { t: 'poner', carta: c, destino: momento, cartas: cartas, destinos: MOMENTOS, rotulos: conPalabras, arteDestino: true, numeros: false,
      texto: clue, voz: clue, bien: 'Good! ' + cap(c) + ' goes with ' + momento + '.', pregunta: conPalabras ? 'When is it?' : 'Which picture is it?' };
    for (var x in (extra || {})) it[x] = extra[x];
    return it;
  }
  function dia(pasos, cartas) {
    var ps = pasos.map(function (p) { return { voz: p[0], carta: p[1], destino: p[2] }; });
    return { t: 'jefe', pasos: ps, cartas: cartas, destinos: MOMENTOS, rotulos: true, arteDestino: true,
      texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: 'What a healthy day!' };
  }

  var RONDAS = [
    { nombre: 'My plate', texto: 'Is it for every day, or for sometimes? Take it to its basket.', items: [
      plato('apple', ['apple'], null),
      plato('cake', ['cake', 'apple']),
      plato('carrot', ['cookie', 'carrot', 'bread']),
      plato('cookie', ['banana', 'cookie', 'water']),
      plato('banana', ['cake', 'banana', 'broccoli']),
      plato('bread', ['bread', 'cookie', 'carrot']),
      plato('water', ['cake', 'water', 'apple']),
      plato('broccoli', ['broccoli', 'cookie', 'banana'])
    ] },
    { nombre: 'When?', texto: 'Listen to the story. When do we do it?', items: [
      cuando('soap', 'lunch', 'I am going to eat lunch. My hands are dirty.', ['soap'], true, { medio: true }),
      cuando('tooth', 'morning', 'The sun is up. I woke up!', ['tooth', 'soap'], true),
      cuando('bed', 'night', 'It is dark. I am tired.', ['ball', 'bed', 'tooth'], true),
      cuando('ball', 'afternoon', 'School is over. Let us play!', ['bed', 'ball', 'carrot'], true),
      cuando('carrot', 'lunch', 'It is lunch time. I need a vegetable.', ['carrot', 'ball', 'toothpaste'], true),
      cuando('soap', 'afternoon', 'I played in the mud.', ['toothpaste', 'soap', 'bed'], true),
      cuando('toothpaste', 'night', 'It is dark. Time to brush.', ['apple', 'toothpaste', 'soap'], true),
      cuando('apple', 'afternoon', 'I am hungry at snack time.', ['apple', 'bed', 'carrot'], true)
    ] },
    { nombre: 'Find the time', texto: 'Listen. Find the picture of the time.', items: [
      cuando('bed', 'night', 'I am sleepy. The moon is out.', ['bed', 'ball', 'carrot'], false),
      cuando('tooth', 'morning', 'I wake up. The sun is out.', ['soap', 'tooth', 'apple'], false),
      cuando('ball', 'afternoon', 'I run and play after school.', ['ball', 'toothpaste', 'bed'], false),
      cuando('soap', 'lunch', 'Before I eat, I wash my hands.', ['carrot', 'soap', 'ball'], false),
      cuando('apple', 'afternoon', 'I eat a fruit for my snack.', ['bed', 'apple', 'tooth'], false),
      cuando('toothpaste', 'night', 'I brush my teeth before bed.', ['toothpaste', 'ball', 'apple'], false),
      cuando('carrot', 'lunch', 'I eat vegetables at lunch.', ['soap', 'carrot', 'bed'], false),
      cuando('tooth', 'morning', 'I brush my teeth after breakfast.', ['apple', 'ball', 'tooth'], false)
    ] },
    { nombre: 'A full day', texto: 'Listen to three moments. Give each one what we need.', items: [
      dia([['The sun is up!', 'tooth', 'morning'], ['It is lunch time. My hands are dirty.', 'soap', 'lunch'], ['It is dark. I am tired.', 'bed', 'night']], ['bed', 'tooth', 'ball', 'soap']),
      dia([['School is over. Let us play!', 'ball', 'afternoon'], ['It is lunch time. I need a vegetable.', 'carrot', 'lunch'], ['It is dark. Time to brush.', 'toothpaste', 'night']], ['carrot', 'bed', 'toothpaste', 'ball']),
      dia([['I am hungry at snack time.', 'apple', 'afternoon'], ['It is dark. Time to brush.', 'toothpaste', 'night'], ['I woke up. The sun is up!', 'tooth', 'morning']], ['tooth', 'apple', 'soap', 'toothpaste'])
    ] }
  ];
  RONDAS[0].items[0].medio = true;

  var cartas = {}, destinos = {};
  Object.keys(CARTAS).forEach(function (k) { cartas[k] = { n: k, pieza: CARTAS[k] }; });
  Object.keys(DESTINOS).forEach(function (k) { destinos[k] = DESTINOS[k]; });

  P.destinos({
    id: 'science-y2-healthy-habits', rotulo: 'Science · Year 2', titulo: 'My Healthy Day', texto: 'Plan a healthy day, from morning to night.',
    finTitulo: 'What a healthy day!', finTexto: 'You know how to take care of your body.',
    cartas: cartas, destinos: destinos, rondas: RONDAS,
    arte: function (host) {
      host.style.cssText += ';width:190px;height:130px';
      [['sol', 0, 0, 80], ['diente', 100, 6, 60], ['manzana', 40, 66, 60], ['cama', 110, 76, 70]].forEach(function (a) {
        var pz = a[0] === 'sol' ? C.sol({}) : a[0] === 'diente' ? C.habito({ valor: 'diente' }) : a[0] === 'manzana' ? C.fruta({ valor: 'manzana' }) : C.cama({});
        var s = document.createElement('span'); s.style.cssText = 'position:absolute;left:' + a[1] + 'px;top:' + a[2] + 'px;width:' + a[3] + 'px;height:' + a[3] * 0.8 + 'px';
        s.appendChild(P.pintarPieza(pz, a[3], a[3] * 0.8)); host.appendChild(s);
      });
    }
  });
})();
