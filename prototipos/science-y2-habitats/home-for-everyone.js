// titulo: Home for Everyone
// usa: destinos
/* ============================================================
   HOME FOR EVERYONE — Science Year 2, Habitats and environments (boceto de papel)
   Ficha: docs/temas/science-y2-habitats.md (seccion 3). Motor: prototipos/comun/destinos.js. Arte: C.animal y los hábitats de la biblioteca de papel.
   Verbo: dar casa. La voz dice quien soy y como me adapto («I am a camel. I store water.») y el niño me lleva al habitat donde puedo vivir.
   Ronda 1: dos o tres habitats. Ronda 2: cinco habitats y solo la adaptacion. Ronda 3: se lleva la palabra del habitat a su dibujo.
   Ronda 4 jefe: tres adaptaciones seguidas. Sin derrota; voz solo en ingles y local. Las pistas son propias (regla 8).
   Exactitud: cada pareja animal-habitat se confirma con un agente independiente antes de pasar a la base (ficha, seccion 6).
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL, C = PP && PP.catalogo;
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var VIDA = {   /* animal o planta → habitat, su adaptacion en una frase y su nombre para decir */
    camel: { h: 'desert', n: 'camel', a: 'I store water.' }, cactus: { h: 'desert', n: 'cactus', a: 'I keep water inside.' },
    fish: { h: 'ocean', n: 'fish', a: 'I have fins.' }, turtle: { h: 'ocean', n: 'turtle', a: 'I have flippers.' },
    monkey: { h: 'jungle', n: 'monkey', a: 'I climb trees.' }, parrot: { h: 'jungle', n: 'parrot', a: 'I have bright feathers.' },
    lion: { h: 'grassland', n: 'lion', a: 'I run fast on the grass.' }, bear: { h: 'ice', n: 'polar bear', a: 'I have thick fur.' }
  };
  var PIEZA = {
    camel: function () { return C.animal({ valor: 'camel' }); }, cactus: function () { return C.cactus({}); }, fish: function () { return C.animal({ valor: 'fish' }); },
    turtle: function () { return C.animal({ valor: 'turtle' }); }, monkey: function () { return C.animal({ valor: 'monkey' }); }, parrot: function () { return C.animal({ valor: 'parrot' }); },
    lion: function () { return C.animal({ valor: 'lion' }); }, bear: function () { return C.animal({ valor: 'bear' }); }
  };
  var HABITATS = ['desert', 'ocean', 'jungle', 'grassland', 'ice'];

  function casa(k, habitats, cartas, extra) {
    var v = VIDA[k], it = { t: 'poner', carta: k, destino: v.h, cartas: cartas, destinos: habitats, rotulos: true, arteDestino: true,
      texto: 'I am a ' + v.n + '. ' + v.a, voz: 'I am a ' + v.n + '. ' + v.a + ' Where do I live?', pregunta: 'Where do I live?',
      bien: 'A ' + v.n + ' lives in the ' + v.h + '.' };
    for (var x in (extra || {})) it[x] = extra[x];
    return it;
  }
  function quien(k, cartas) {
    var v = VIDA[k];
    return { t: 'poner', carta: k, destino: v.h, cartas: cartas, destinos: HABITATS, rotulos: true, arteDestino: true,
      texto: v.a, voz: v.a + ' Where do I live?', pregunta: 'Who am I? Where do I live?', bien: 'A ' + v.n + ' lives in the ' + v.h + '.' };
  }
  function palabra(h, cartas) {
    return { t: 'rotular', palabra: h, destino: h, cartas: cartas, destinos: HABITATS, rotulos: false, arteDestino: true,
      texto: 'Find the word for the glowing home.', voz: 'Which word is it? Tap a word to hear it.', bien: 'This is the ' + h + '.' };
  }
  function arreglo(ks, cartas) {
    var ps = ks.map(function (k) { return { voz: VIDA[k].a, carta: k, destino: VIDA[k].h }; });
    return { t: 'jefe', pasos: ps, cartas: cartas, destinos: HABITATS, rotulos: true, arteDestino: true,
      texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: 'Everyone is home!' };
  }

  var RONDAS = [
    { nombre: 'Where do I live?', texto: 'Listen. Take me to my home.', items: [
      casa('fish', ['ocean', 'desert'], ['fish'], { medio: true }),
      casa('camel', ['desert', 'ocean'], ['camel', 'fish']),
      casa('bear', ['ice', 'jungle', 'desert'], ['bear', 'camel', 'fish']),
      casa('monkey', ['jungle', 'ice', 'ocean'], ['fish', 'monkey', 'bear']),
      casa('lion', ['grassland', 'ice', 'desert'], ['monkey', 'lion', 'camel']),
      casa('turtle', ['ocean', 'grassland', 'jungle'], ['turtle', 'lion', 'bear']),
      casa('parrot', ['jungle', 'grassland', 'ice'], ['camel', 'parrot', 'turtle']),
      casa('cactus', ['desert', 'jungle', 'ocean'], ['cactus', 'monkey', 'fish'])
    ] },
    { nombre: 'Who am I?', texto: 'Listen to how I live. Take me home.', items: [
      quien('camel', ['camel', 'parrot', 'bear']),
      quien('turtle', ['lion', 'turtle', 'cactus']),
      quien('bear', ['monkey', 'bear', 'fish']),
      quien('parrot', ['parrot', 'camel', 'lion']),
      quien('lion', ['turtle', 'lion', 'bear']),
      quien('cactus', ['cactus', 'fish', 'parrot']),
      quien('fish', ['monkey', 'fish', 'cactus']),
      quien('monkey', ['camel', 'bear', 'monkey'])
    ] },
    { nombre: 'Label the homes', texto: 'One home is glowing. Find its word.', items: [
      palabra('desert', ['ocean', 'desert', 'ice']),
      palabra('ocean', ['ocean', 'jungle', 'grassland']),
      palabra('jungle', ['desert', 'jungle', 'ice']),
      palabra('grassland', ['grassland', 'ocean', 'desert']),
      palabra('ice', ['jungle', 'ice', 'grassland']),
      palabra('ocean', ['desert', 'ice', 'ocean']),
      palabra('jungle', ['jungle', 'grassland', 'ocean']),
      palabra('ice', ['ice', 'desert', 'jungle'])
    ] },
    { nombre: 'Fix the picture', texto: 'Listen to three animals. Take each one to its home.', items: [
      arreglo(['fish', 'lion', 'bear'], ['bear', 'camel', 'fish', 'lion']),
      arreglo(['monkey', 'camel', 'turtle'], ['turtle', 'parrot', 'monkey', 'camel']),
      arreglo(['parrot', 'cactus', 'bear'], ['cactus', 'bear', 'lion', 'parrot'])
    ] }
  ];

  var cartas = {}, destinos = {};
  Object.keys(VIDA).forEach(function (k) { cartas[k] = { n: VIDA[k].n, pieza: PIEZA[k] }; });
  destinos.desert = { n: 'desert', pieza: function () { return C.duna({}); } };
  destinos.ocean = { n: 'ocean', pieza: function () { return C.olaMar({}); } };
  destinos.jungle = { n: 'jungle', pieza: function () { return C.hojaSelva({}); } };
  destinos.grassland = { n: 'grassland', pieza: function () { return C.hojaPasto({}); } };
  destinos.ice = { n: 'ice', pieza: function () { return C.tempano({}); } };

  P.destinos({
    id: 'science-y2-habitats', rotulo: 'Science · Year 2', titulo: 'Home for Everyone', texto: 'Every animal needs a home. Take them there!',
    finTitulo: 'Everyone is home!', finTexto: 'You know where animals and plants live.',
    cartas: cartas, destinos: destinos, rondas: RONDAS,
    arte: function (host) {
      host.style.cssText += ';width:200px;height:130px';
      [[C.animal({ valor: 'camel' }), 0, 40, 90], [C.cactus({}), 108, 6, 70], [C.animal({ valor: 'fish' }), 100, 78, 70]].forEach(function (a) {
        var s = document.createElement('span'); s.style.cssText = 'position:absolute;left:' + a[1] + 'px;top:' + a[2] + 'px;width:' + a[3] + 'px;height:' + a[3] * 0.8 + 'px';
        s.appendChild(P.pintarPieza(a[0], a[3], a[3] * 0.8)); host.appendChild(s);
      });
    }
  });
})();
