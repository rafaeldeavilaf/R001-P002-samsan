// titulo: Paper Science
// usa: motor-papel
// usa: repaso
// personajes: tuerca
/* ============================================================
   PAPER SCIENCE — Science Year 2, los seis temas de la guía, sobre el motor de papel (boceto, 2 dic 2026)
   Rehace en un solo juego los seis bocetos hechos antes del motor (Paper Pal, Family Album, Night Barn, My Healthy Day,
   Test Bench y Home for Everyone). Fichas: docs/temas/science-y2-*.md. Los retos y las soluciones son los de esos bocetos;
   lo nuevo es la escena: un mapa con seis lugares, escenografía de papel, personajes vivos (assets/papel/personaje.js) y
   un guía robot que mira lo que el niño lleva y reacciona.
   De repaso.js solo se usa la voz (P.vozEn: en inglés y solo con voces locales). Rondas, pistas y progreso son de aquí.
   Sin derrota ni puntaje: una gema por ronda terminada. Se guarda qué rondas se terminaron (samsan:proto-paper-science).
   Para probar: #<tema>-r<ronda>i<reto>, por ejemplo #animals-r2i3. Verificador: tools/verify_science_y2_mundo.py.
     python tools/build.py --boceto science-y2-mundo/paper-science
   ============================================================ */
(function () {
  'use strict';
  var P = window.PROTO_COMUN, PP = window.SAMSAN_PAPEL;
  if (!P || !PP || !PP.ui || !PP.personajes) return;
  var UI = PP.ui, C = PP.catalogo, A = PP.anim, RAIZ = document.querySelector('#proto'), LLAVE = 'samsan:proto-paper-science';
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function mas(o, x) { var q = {}, k; for (k in o) q[k] = o[k]; for (k in x || {}) q[k] = x[k]; return q; }

  /* ====================== 1. CONTENIDO (a mano; el de los bocetos revisados) ====================== */
  var T = {};
  function llevar(carta, destino, cartas, destinos, texto, voz, bien, extra) { return mas({ t: 'llevar', carta: carta, destino: destino, cartas: cartas, destinos: destinos, texto: texto, voz: voz || texto, bien: bien }, extra); }
  function rotular(p, cartas, destinos, extra) { return mas({ t: 'rotular', palabra: p, destino: p, cartas: cartas, destinos: destinos, texto: 'Find the word for the glowing one.', voz: 'Which word is it? Tap a word to hear it.', bien: 'This is the ' + p + '.' }, extra); }
  function jefe(pasos, cartas, destinos, bien, extra) {
    var ps = pasos.map(function (p) { return { voz: p[0], carta: p[1], destino: p[2] }; });
    return mas({ t: 'jefe', pasos: ps, cartas: cartas, destinos: destinos, texto: ps[0].voz, voz: ps.map(function (p) { return p.voz; }).join(' '), bien: bien }, extra);
  }
  function L(s) { return s.split(' '); }   /* lista corta de claves */

  /* ---------- 1. Body parts ---------- */
  (function () {
    var O = { hat: ['head', 'gorra', 'What do we wear a hat on?'], glasses: ['eyes', 'lentes', 'What do we see with?'], headphones: ['ears', 'audifonos', 'What do we hear with?'], apple: ['mouth', 'manzana', 'What do we eat an apple with?'],
      flower: ['nose', 'flor', 'What do we smell a flower with?'], pencil: ['hand', 'lapiz', 'What do we hold a pencil with?'], trousers: ['leg', 'pantalon', 'What do we wear trousers on?'], shoes: ['feet', 'zapatos', 'What do we wear shoes on?'] };
    var PARTES = L('head eyes ears nose mouth arm hand leg feet'), PL = { eyes: 1, ears: 1, feet: 1 }, cosas = {};
    function dar(o, linea, x) { var p = O[o][0]; return llevar(o, p, L(linea), PARTES, cap(o) + '. ' + cap(p) + '.', O[o][2] + ' ' + cap(o) + '. ' + cap(p) + '.', 'The ' + o + (/s$/.test(o) ? ' go' : ' goes') + ' on the ' + p + '.', mas({ pregunta: O[o][2] }, x)); }
    function usar(v, ok, bien) { ok = L(ok); return { t: 'tocar', ok: ok, destino: ok[0], destinos: PARTES, cartas: [], texto: v, voz: v, bien: bien }; }
    function rot(p, cs) { return rotular(p, L(cs), PARTES, { texto: 'Label the glowing part.', bien: (PL[p] ? 'These are the ' : 'This is the ') + p + '.' }); }
    function tres(ps, linea) { return jefe(ps.map(function (q) { return [q[0], q[1], O[q[1]][0]]; }), L(linea), PARTES, 'Paper Pal is ready!'); }
    Object.keys(O).forEach(function (k) { cosas[k] = { n: k, pieza: function () { return C.objetoCuerpo({ valor: O[k][1] }); } }; });
    T.body = { titulo: 'Paper Pal', tema: 'Body parts', texto: 'Dress Paper Pal. Learn the body parts.', cuerpo: true, cosas: cosas, lugares: {}, cielo: '#C9E3EA', loma: '#B7CF9A', suelo: '#8FBF72', fin: 'You know the body parts.',
      rondas: [
        { nombre: 'Give it to Paper Pal', texto: 'Put each thing on the right part of Paper Pal.', items: [dar('hat', 'hat', { medio: true }), dar('glasses', 'glasses hat'), dar('headphones', 'hat headphones glasses'), dar('apple', 'shoes apple headphones'), dar('flower', 'glasses flower apple'), dar('pencil', 'hat pencil flower'), dar('trousers', 'shoes trousers pencil'), dar('shoes', 'trousers shoes glasses')] },
        { nombre: 'What do I use?', texto: 'Listen. Tap the part of Paper Pal that does it.', items: [usar('See!', 'eyes', 'We see with our eyes.'), usar('Hear!', 'ears', 'We hear with our ears.'), usar('Smell!', 'nose', 'We smell with our nose.'), usar('Eat!', 'mouth', 'We eat with our mouth.'), usar('Hold!', 'hand', 'We hold with our hand.'), usar('Reach up!', 'arm hand', 'We reach up with our arm and hand.'), usar('Kick!', 'leg feet', 'We kick with our leg and foot.'), usar('Step in the puddle!', 'feet leg', 'We step with our feet and legs.')] },
        { nombre: 'Label it', texto: 'One part is glowing. Find its word.', items: [rot('ears', 'eyes ears mouth'), rot('nose', 'mouth nose eyes'), rot('eyes', 'ears nose eyes'), rot('mouth', 'nose head mouth'), rot('hand', 'arm hand leg'), rot('arm', 'hand leg arm'), rot('feet', 'leg hand feet'), rot('leg', 'feet leg arm')] },
        { nombre: 'Get ready!', texto: 'Listen to three things. Give Paper Pal what it needs, in order.', items: [tres([['See!', 'glasses'], ['Hear!', 'headphones'], ['Smell!', 'flower']], 'flower glasses apple headphones'), tres([['Eat!', 'apple'], ['Hold!', 'pencil'], ['Walk!', 'shoes']], 'shoes hat apple pencil'), tres([['Smell!', 'flower'], ['Walk!', 'shoes'], ['See!', 'glasses']], 'glasses trousers flower shoes')] }
      ] };
  })();

  /* ---------- 2. Stages of human life: la misma persona, creciendo ---------- */
  (function () {
    var E6 = L('baby toddler child teenager adult elder'), CINCO = L('baby toddler child adult elder'), cosas = {}, lug = {};
    var PISTA = { baby: 'I cannot walk yet. I sleep a lot.', toddler: 'I am learning to walk. I say a few words.', child: 'I lose my baby teeth. I go to school.', teenager: 'I am growing fast. I like sports and music.', adult: 'I go to work. I take care of my family.', elder: 'I have gray hair. I tell old stories.' };
    var PR = {
      baby: { h: 0.46 },
      toddler: { p: { cabeza: 1.2, torsoAlto: 0.75, piernaLargo: 0.55, brazoLargo: 0.75, mano: 0.85, pie: 0.9 }, pelo: 'puntas', tela: '#e58a3c', h: 0.62 },
      child: { p: { cabeza: 1 }, pelo: 'corto', tela: '#4fa38a', h: 0.76 },
      teenager: { p: { cabeza: 0.86, torsoAlto: 1.15, piernaLargo: 1.4, brazoLargo: 1.2 }, pelo: 'tupe', tela: '#3e6fa8', h: 0.92 },
      adult: { p: { cabeza: 0.82, torsoAncho: 1.35, torsoAlto: 1.35, piernaLargo: 1.5, brazoLargo: 1.3, brazoAncho: 1.1 }, pelo: 'deLado', tela: '#7a5ba6', h: 1 },
      elder: { p: { cabeza: 0.84, torsoAncho: 1.3, torsoAlto: 1.2, piernaLargo: 1.15, brazoLargo: 1.2 }, pelo: 'lados', gris: true, tela: '#5b6c8f', h: 0.9 }
    };
    function json(k) {
      if (k === 'baby') return { version: 1, id: 'etapa-baby', esqueleto: 'criatura', piel: '#f2c14e', piel2: '#b87a4a', cuerpo: { cuerpo: { rasgo: 'bultoManta' }, brazo: null, pierna: null }, partes: [{ rasgo: 'cuna', dy: 62 }], cara: { escala: 0.72, nariz: { color: '#a1683c' }, boca: { y: 56 }, semilla: 40 } };
      var q = PR[k], j = { version: 1, id: 'etapa-' + k, esqueleto: 'persona', piel: '#b87a4a', colorPelo: q.gris ? '#c9ccd2' : '#2e211b', peinado: q.pelo, proporciones: q.p, cara: { semilla: 40 },
        cuerpo: { torso: { rasgo: k === 'adult' || k === 'elder' ? 'torsoCamisa' : 'torsoRayas', color: q.tela, color2: '#f7efdd' }, brazo: { rasgo: 'brazoLargo', color2: q.tela }, pierna: { rasgo: 'piernaLarga', color2: '#5b6c8f' }, pie: { rasgo: 'zapato' } } };
      if (k === 'elder') j.partes = [{ rasgo: 'lentesRedondos' }];
      return j;
    }
    E6.forEach(function (k) { var po = k === 'toddler' ? { brazoIzq: 2.1, brazoDer: -2.1, torso: 0.06, cabeza: -0.05 } : null; cosas[k] = { n: k, json: json(k), alto: 0.4 + 0.6 * PR[k].h, sinNombre: true, pose: po }; lug[k] = { n: k, json: json(k), alto: PR[k].h, pose: po }; });
    function quien(k, cs, x) { return llevar(k, k, L(cs), L('baby child adult'), cap(k) + '. ' + PISTA[k], null, 'This is the ' + k + '. Good!', mas({ arte: false, rotulos: true }, x)); }
    function pag(k, cs) { return llevar(k, k, L(cs), CINCO, PISTA[k], null, (/^[aeiou]/.test(k) ? 'An ' : 'A ') + k + ' goes in place ' + (CINCO.indexOf(k) + 1) + '.', { arte: false, numeros: true, pregunta: 'From the youngest to the oldest: which place is it?' }); }
    function pal(k, cs) { return rotular(k, L(cs), E6, { texto: 'Find the word for the glowing person.' }); }
    function dia(ks, cs) { return jefe(L(ks).map(function (k) { return [PISTA[k].split('. ')[0] + '.', k, k]; }), L(cs), CINCO, 'The family is ready!', { arte: false, numeros: true }); }
    T.stages = { titulo: 'Growing Up', tema: 'Stages of life', texto: 'One person, six stages. Put them in order.', cosas: cosas, lugares: lug, cielo: '#DCE7F0', loma: '#C9B78F', suelo: '#A9C08A', fin: 'You know the stages of life.',
      rondas: [
        { nombre: 'Who am I?', texto: 'Listen. Put the person in the right place.', items: [quien('baby', 'baby', { medio: true }), quien('child', 'child baby'), quien('adult', 'adult child baby'), quien('baby', 'adult baby child'), quien('child', 'baby adult child'), quien('adult', 'child adult baby'), quien('baby', 'child baby adult'), quien('child', 'adult child baby')] },
        { nombre: 'Next in line', texto: 'From the youngest to the oldest. Find the place.', items: [pag('toddler', 'toddler baby child'), pag('elder', 'adult elder baby'), pag('child', 'child toddler adult'), pag('baby', 'elder baby toddler'), pag('adult', 'child adult elder'), pag('toddler', 'baby toddler elder'), pag('elder', 'elder child toddler'), pag('child', 'adult baby child')] },
        { nombre: 'Name the stage', texto: 'One person is glowing. Find the word.', items: [pal('toddler', 'baby toddler child'), pal('teenager', 'adult child teenager'), pal('elder', 'elder adult baby'), pal('baby', 'toddler baby elder'), pal('child', 'teenager child toddler'), pal('adult', 'adult teenager elder'), pal('teenager', 'teenager toddler adult'), pal('elder', 'child elder teenager')] },
        { nombre: 'Family day', texto: 'Listen to three clues. Put each person in place.', items: [dia('baby child elder', 'elder baby adult child'), dia('toddler adult child', 'child toddler baby adult'), dia('elder baby toddler', 'toddler adult baby elder')] }
      ] };
  })();

  /* ---------- 3. Animals and their babies: mamás y crías vivas ---------- */
  (function () {
    var PAR = { cow: 'calf', hen: 'chick', dog: 'puppy', cat: 'kitten', sheep: 'lamb', horse: 'foal', duck: 'duckling', pig: 'piglet' }, MAMA = {}, cosas = {}, lug = {};
    var PISTA = { calf: 'The calf wants milk.', chick: 'The chick is cold.', puppy: 'The puppy is lost.', kitten: 'The kitten is sleepy.', lamb: 'The lamb is cold.', foal: 'The foal is hungry.', duckling: 'The duckling wants its mom.', piglet: 'The piglet is in the mud.' };
    var B = {
      cow: { piel: '#f2ece0', piel2: '#3b3240', cuerpo: { orejas: { rasgo: 'orejaCaida', color: '#3b3240' }, hocico: { rasgo: 'hocicoLargo', color: '#eeb0a8', color2: '#8a4a50' }, cuerpo: { rasgo: 'troncoManchas' }, pata: { rasgo: 'pataPezuna' } } },
      dog: { piel: '#c98c58', piel2: '#f7efdd', cuerpo: { orejas: { rasgo: 'orejaCaida' }, cuerpo: { rasgo: 'troncoManchas' } } },
      cat: { piel: '#e58a3a', piel2: '#f7e2c4', cuerpo: { hocico: { rasgo: 'hocicoGato', color2: '#b8505f' }, cuerpo: { rasgo: 'troncoRayas' } } },
      sheep: { piel: '#f2ece0', piel2: '#f7efdd', partes: [{ rasgo: 'peloRizos', color: '#f7f3e8' }], proporciones: { oreja: 0.65 }, cuerpo: { cabeza: { color: '#8f7a70' }, orejas: { rasgo: 'orejaCaida', color: '#7a665d' }, hocico: null, cuerpo: { rasgo: 'troncoLana' }, cola: { rasgo: 'colaCorta' }, pata: { rasgo: 'pataSuave', color: '#6a5850' } } },
      horse: { piel: '#a5622f', piel2: '#e8cfa6', cuerpo: { hocico: { rasgo: 'hocicoLargo' }, cola: { rasgo: 'colaCrin', color: '#3a2418' }, pata: { rasgo: 'pataPezuna' } }, proporciones: { cuello: 2.4, pataLargo: 1.4 }, partes: [{ rasgo: 'peloCresta', color: '#3a2418' }] },
      pig: { piel: '#f2a7b3', piel2: '#ee8ea0', cuerpo: { hocico: { rasgo: 'hocicoCerdo', color2: '#8a4a50' }, cola: { rasgo: 'colaRizo' }, pata: { rasgo: 'pataPezuna' } }, proporciones: { pataLargo: 0.65, cuerpoAlto: 1.15 } }
    };
    var AVE = { hen: ['#f1ece0', '#d9cfb6', '#e8a23a', 'pico', 'crestaRoja'], chick: ['#f7d54a', '#fbeaa0', '#e8a23a', 'pico'], duck: ['#f6f3ea', '#dcd6c6', '#f29b38', 'picoPato'], duckling: ['#f7e08a', '#fbeaa0', '#f29b38', 'picoPato'] };
    function ave(k) {
      var q = AVE[k], cria = k === 'chick' || k === 'duckling', pt = [{ rasgo: 'alas', color: PP.oscurecer(q[0], 0.88) }, { rasgo: q[3], color: q[2], dy: 44 }];
      if (q[4]) pt.push({ rasgo: q[4] });
      return { version: 1, id: 'ave-' + k, esqueleto: 'criatura', piel: q[0], piel2: q[1], proporciones: cria ? { cuerpoAlto: 0.75, cuerpoAncho: 0.75, piernaLargo: 0.4, pie: 0.7, piernaAncho: 0.6 } : { cuerpoAlto: 1.05, piernaLargo: 0.7, piernaAncho: 0.6 },
        cuerpo: { cuerpo: { rasgo: 'bultoHuevo' }, brazo: null, pierna: { color: q[2] }, pie: { color: q[2], color2: q[2] } }, partes: pt, cara: { nariz: false, boca: { y: 48, escala: 0.7, color: '#8a3b1e' } } };
    }
    function cuad(m, cria) {
      var b = B[m], pr = mas(b.proporciones || {}), j;
      if (cria) pr = mas(pr, { cabeza: 1.25, cuerpoLargo: 0.75, cuerpoAlto: 0.8, pataLargo: Math.max(0.4, (pr.pataLargo || 1) * 0.65), cuello: Math.max(0.6, (pr.cuello || 1) * 0.6), cola: 0.7, oreja: 1.1 });
      j = { version: 1, id: 'animal-' + m, esqueleto: 'cuadrupedo', piel: b.piel, piel2: b.piel2, cuerpo: b.cuerpo, proporciones: pr };
      if (b.partes && (!cria || m === 'sheep')) j.partes = b.partes;
      return j;
    }
    Object.keys(PAR).forEach(function (m) {
      var b = PAR[m]; MAMA[b] = m;
      cosas[b] = { n: b, json: AVE[b] ? ave(b) : cuad(m, true) };
      lug[b] = { n: b, json: cosas[b].json, alto: 0.85 }; lug[m] = { n: m, json: AVE[m] ? ave(m) : cuad(m) };
    });
    function casa(b, ms, cs, x) { return llevar(b, MAMA[b], L(cs), L(ms), PISTA[b], PISTA[b] + ' Take it to its mom.', 'The ' + b + ' is home with its mom!', mas({ rotulos: true, pregunta: 'Who is its mom?' }, x)); }
    function nom(b, ms, cs) { return llevar(b, MAMA[b], L(cs), L(ms), cap(b) + '!', cap(b) + '! Take it to its mom.', 'A ' + b + ' is a baby ' + MAMA[b] + '.', { rotulos: true, pregunta: 'Who is its mom?' }); }
    function tor(bs, ms, cs) { return jefe(L(bs).map(function (b) { return [PISTA[b], b, MAMA[b]]; }), L(cs), L(ms), 'All the babies are home!', { rotulos: true }); }
    function pal(b, bs, cs) { return rotular(b, L(cs), L(bs), { texto: 'Find the word for the glowing baby.', bien: 'This is a ' + b + '.' }); }
    T.animals = { titulo: 'The Barn', tema: 'Animals and babies', texto: 'The babies are lost. Take them to their moms!', cosas: cosas, lugares: lug, cielo: '#CBE2EE', loma: '#B5CC8E', suelo: '#93BD6B', fin: 'You know the baby animals.',
      rondas: [
        { nombre: 'Take it home', texto: 'Listen. Take the baby to its mom.', items: [casa('puppy', 'dog cow hen', 'puppy', { medio: true }), casa('calf', 'hen cow dog', 'calf puppy'), casa('chick', 'hen sheep cow', 'chick calf puppy'), casa('kitten', 'sheep cat dog', 'puppy kitten chick'), casa('lamb', 'sheep horse cat', 'lamb kitten calf'), casa('foal', 'pig horse duck', 'duckling foal lamb'), casa('duckling', 'duck hen pig', 'foal duckling chick'), casa('piglet', 'cow pig horse', 'piglet calf foal')] },
        { nombre: 'Whose baby?', texto: 'Listen to the name of the baby. Find its mom.', items: [nom('lamb', 'sheep cow dog cat', 'lamb kitten puppy'), nom('piglet', 'pig horse hen duck', 'piglet foal chick'), nom('calf', 'dog cow pig sheep', 'calf lamb piglet'), nom('duckling', 'hen duck cat cow', 'duckling chick kitten'), nom('foal', 'sheep dog horse pig', 'foal calf puppy'), nom('kitten', 'cat dog duck horse', 'kitten duckling lamb'), nom('chick', 'duck hen sheep cat', 'chick piglet foal'), nom('puppy', 'cow pig dog hen', 'puppy duckling calf')] },
        { nombre: 'Label the babies', texto: 'One baby is glowing. Find its word.', items: [pal('calf', 'calf lamb foal', 'lamb calf foal'), pal('chick', 'chick duckling kitten', 'kitten chick duckling'), pal('puppy', 'kitten puppy piglet', 'piglet kitten puppy'), pal('lamb', 'lamb calf chick', 'chick lamb calf'), pal('foal', 'foal puppy duckling', 'puppy foal duckling'), pal('piglet', 'piglet lamb kitten', 'lamb piglet kitten'), pal('duckling', 'duckling chick foal', 'foal chick duckling'), pal('kitten', 'kitten piglet calf', 'kitten calf piglet')] },
        { nombre: 'The big storm', texto: 'Listen to three babies. Take each one home, in order.', items: [tor('lamb chick kitten', 'sheep hen cat cow', 'kitten calf lamb chick'), tor('piglet foal duckling', 'horse pig duck dog', 'duckling puppy piglet foal'), tor('calf puppy lamb', 'dog cow sheep pig', 'lamb piglet calf puppy')] }
      ] };
  })();

  /* ---------- 4. Healthy habits ---------- */
  (function () {
    function pz(f, o) { return function () { return C[f](o || {}); }; }
    var cosas = { apple: pz('fruta', { valor: 'manzana' }), banana: pz('fruta', { valor: 'banano' }), carrot: pz('verdura', { valor: 'zanahoria' }), broccoli: pz('verdura', { valor: 'brocoli' }), bread: pz('alimento', { valor: 'pan' }), cake: pz('alimento', { valor: 'pastel' }), cookie: pz('alimento', { valor: 'galleta' }), water: pz('vasoAgua'), soap: pz('jabon'), tooth: pz('habito', { valor: 'diente' }), toothpaste: pz('habito', { valor: 'pasta' }), bed: pz('cama'), ball: pz('habito', { valor: 'pelota' }) };
    Object.keys(cosas).forEach(function (k) { cosas[k] = { n: k, pieza: cosas[k] }; });
    var lug = { everyday: { n: 'every day', color: '#CFE6BE', cesta: true }, sometimes: { n: 'sometimes', color: '#F3DDBE', cesta: true }, morning: { n: 'morning', color: '#FBE7B0', decor: [[pz('sol'), 0, 0.16, 0.66], [pz('colina', { color: '#9CC27A' }), -0.1, 0, 0.9], [pz('colina', { color: '#86B267' }), 0.2, 0, 0.6]] }, lunch: { n: 'lunch', color: '#D7ECF4', pieza: pz('reloj', { hora: 12 }) }, afternoon: { n: 'afternoon', color: '#BFDDF2', decor: [[pz('sol'), 0.22, 0.6, 0.36], [pz('nube'), -0.18, 0.62, 0.46], [pz('casa'), 0.14, 0.02, 0.42], [pz('arbol'), -0.26, 0, 0.36]] }, night: { n: 'night', color: '#8F97C6', decor: [[pz('luna', { valor: 'creciente' }), 0.16, 0.44, 0.4], [pz('estrellas'), -0.22, 0.5, 0.4], [pz('casa'), -0.04, 0, 0.42]] } };
    var PLU = { apple: 'apples', banana: 'bananas', carrot: 'carrots', cookie: 'cookies' }, MO = L('morning lunch afternoon night'), DI = { apple: 1, banana: 1, carrot: 1, broccoli: 1, bread: 1, water: 1 };
    function plato(c, cs, x) { return llevar(c, DI[c] ? 'everyday' : 'sometimes', L(cs), ['everyday', 'sometimes'], cap(c) + '.', cap(c) + '. Is it an every day food, or a sometimes food?', DI[c] ? (c === 'water' ? 'We drink water every day.' : 'We can eat ' + (PLU[c] || c) + ' every day.') : 'We eat ' + (PLU[c] || c) + ' sometimes.', mas({ rotulos: true, pregunta: 'Is it for every day, or sometimes?' }, x)); }
    function cuando(c, m, clue, cs, pal, x) { return llevar(c, m, L(cs), MO, clue, null, 'Yes! That is for ' + (m === 'lunch' ? 'lunch time' : 'the ' + m) + '.', mas({ rotulos: pal, pregunta: pal ? 'When is it?' : 'Which picture is it?' }, x)); }
    function dia(ps, cs) { return jefe(ps, L(cs), MO, 'What a healthy day!', { rotulos: true }); }
    T.habits = { titulo: 'Healthy Day', tema: 'Healthy habits', texto: 'Plan a healthy day, from morning to night.', cosas: cosas, lugares: lug, cielo: '#F3E3C6', loma: '#E4C99A', suelo: '#CBAA78', fin: 'You know how to take care of your body.',
      rondas: [
        { nombre: 'My plate', texto: 'Is it for every day, or for sometimes?', items: [plato('apple', 'apple', { medio: true }), plato('cake', 'cake apple'), plato('carrot', 'cookie carrot bread'), plato('cookie', 'banana cookie water'), plato('banana', 'cake banana broccoli'), plato('bread', 'bread cookie carrot'), plato('water', 'cake water apple'), plato('broccoli', 'broccoli cookie banana')] },
        { nombre: 'When?', texto: 'Listen to the story. When do we do it?', items: [cuando('soap', 'lunch', 'I am going to eat lunch. My hands are dirty.', 'soap', true, { medio: true }), cuando('tooth', 'morning', 'I woke up. I brush my teeth.', 'tooth soap', true), cuando('bed', 'night', 'It is dark. I am tired.', 'ball bed tooth', true), cuando('ball', 'afternoon', 'School is over. Let us play!', 'bed ball carrot', true), cuando('carrot', 'lunch', 'It is lunch time. I need a vegetable.', 'carrot ball toothpaste', true), cuando('soap', 'afternoon', 'School is over. I played in the mud.', 'toothpaste soap bed', true), cuando('toothpaste', 'night', 'It is dark. Time to brush.', 'apple toothpaste soap', true), cuando('apple', 'afternoon', 'School is over. I want a fruit.', 'apple bed carrot', true)] },
        { nombre: 'Find the time', texto: 'Listen. Find the picture of the time.', items: [cuando('bed', 'night', 'I am sleepy. The moon is out.', 'bed ball carrot', false), cuando('tooth', 'morning', 'The sun comes up. I wake up and brush my teeth.', 'soap tooth apple', false), cuando('ball', 'afternoon', 'I run and play after school.', 'ball toothpaste bed', false), cuando('soap', 'lunch', 'Before I eat lunch, I wash my hands.', 'carrot soap ball', false), cuando('apple', 'afternoon', 'I eat a fruit after school.', 'bed apple tooth', false), cuando('toothpaste', 'night', 'I brush my teeth before bed.', 'toothpaste ball apple', false), cuando('carrot', 'lunch', 'I eat a vegetable at lunch.', 'soap carrot bed', false), cuando('tooth', 'morning', 'I brush my teeth after breakfast.', 'apple ball tooth', false)] },
        { nombre: 'A full day', texto: 'Listen to three moments. Give each one what we need.', items: [dia([['I woke up. I brush my teeth.', 'tooth', 'morning'], ['It is lunch time. My hands are dirty.', 'soap', 'lunch'], ['It is dark. I am tired.', 'bed', 'night']], 'bed tooth ball soap'), dia([['School is over. Let us play!', 'ball', 'afternoon'], ['It is lunch time. I need a vegetable.', 'carrot', 'lunch'], ['It is dark. Time to brush.', 'toothpaste', 'night']], 'carrot bed toothpaste ball'), dia([['School is over. I want a fruit.', 'apple', 'afternoon'], ['It is dark. I am tired.', 'bed', 'night'], ['I woke up. I brush my teeth.', 'tooth', 'morning']], 'tooth apple soap bed')] }
      ] };
  })();

  /* ---------- 5. Materials: probar y después clasificar; el resultado sale de una tabla ---------- */
  (function () {
    var H = { squeeze: [['hard', 'soft'], 'Squeeze it!'], water: [['float', 'sink'], 'Put it in the water!'], light: [['see-through', 'not see-through'], 'Hold it up to the light!'], magnet: [['magnetic', 'not magnetic'], 'Try the magnet!'] };
    var NS = 'not see-through', NM = 'not magnetic', cosas = {}, lug = {};
    var O = { block: ['hard', 'float', NS, NM], ball: ['soft', 'float', NS, NM], stone: ['hard', 'sink', NS, NM], sponge: ['soft', 'float', NS, NM], scarf: ['soft', null, NS, NM], coin: ['hard', 'sink', NS, null], nut: ['hard', 'sink', NS, 'magnetic'], jar: ['hard', null, 'see-through', NM] };
    Object.keys(O).forEach(function (k) {
      var v = O[k]; O[k] = { squeeze: v[0], water: v[1], light: v[2], magnet: v[3] };
      cosas[k] = { n: k, pieza: function () { return k === 'ball' ? C.habito({ valor: 'pelota' }) : k === 'coin' ? C.moneda({ valor: 100 }) : k === 'nut' ? C.tuerca({}) : C.material({ valor: k }); } };
    });
    function res(o, t) { var v = O[o][t]; return t === 'squeeze' ? 'The ' + o + ' is ' + v + '.' : t === 'water' ? 'The ' + o + (v === 'float' ? ' floats.' : ' sinks.') : t === 'light' ? (v === 'see-through' ? 'We can see through the ' : 'We cannot see through the ') + o + '.' : 'The ' + o + (v === 'magnetic' ? ' sticks to the magnet.' : ' does not stick to the magnet.'); }
    function preg(o, t) { return t === 'squeeze' ? 'Is the ' + o + ' hard or soft?' : t === 'water' ? 'Does the ' + o + ' float or sink?' : t === 'light' ? 'Can we see through the ' + o + '?' : 'Is the ' + o + ' magnetic?'; }
    function probar(o, t, hs, x) { hs = L(hs); return mas({ t: 'probar', carta: o, herramienta: t, destino: O[o][t], cartas: [o], herramientas: hs, destinos: hs.concat(H[t][0]), rotulos: true, pregunta: preg(o, t), texto: H[t][1], voz: preg(o, t) + ' ' + H[t][1], bien: res(o, t) }, x); }
    function trab(texto, t, prop, cs) {
      cs = L(cs); var hs = L('squeeze water light magnet'), ok = cs.filter(function (c) { return O[c][t] === prop; });
      if (ok.length !== 1) throw new Error('trabajo: ' + texto);
      return { t: 'trabajo', carta: ok[0], herramienta: t, destino: 'job', cartas: cs, herramientas: hs, destinos: hs.concat(['job']), rotulos: true, pregunta: 'Which one is right? Test them!', texto: texto, voz: texto + ' Which one? Test them!', bien: 'The ' + ok[0] + ' is right for the job!' };
    }
    lug.squeeze = { n: 'squeeze', color: '#F6DCC4', pieza: pinza }; lug.water = { n: 'water', color: '#BFE0EE', pieza: function () { return C.vasoAgua({}); } };
    lug.light = { n: 'light', color: '#FBEFB8', pieza: function () { return C.sol({}); } }; lug.magnet = { n: 'magnet', color: '#E6DDF2', pieza: function () { return C.iman({}); } };
    L('hard soft float sink see-through magnetic').concat([NS, NM]).forEach(function (k) { lug[k] = { n: k, color: '#F7E7CB', cesta: true }; });
    lug.job = { n: 'the job', color: '#CFE6BE', cesta: true };
    /* Apretar: dos bloques que se juntan (sin manos sueltas). */
    function pinza() {
      var b = function (x, s) { return [PP.pieza({ forma: PP.formas.rect(18, 46), color: '#B98A55', altura: 2, grosor: 3, carton: true, semilla: s, clave: 'ps-pinza' + s }), x, 0]; };
      var f = function (x, d) { return [PP.pieza({ forma: [[x, -7], [x + 13 * d, 0], [x, 7]], recto: true, color: '#D9534A', altura: 1, grosor: 1, clave: 'ps-fle' + x }), 0, 0]; };
      return grupo([b(-30, 1), b(30, 2), f(-18, 1), f(18, -1)]);
    }
    T.materials = { titulo: 'Test Bench', tema: 'Materials', texto: 'Test the things. What are they like?', cosas: cosas, lugares: lug, O: O, res: res, H: H, cielo: '#E7DCC8', loma: '#D3BE97', suelo: '#B08B5A', fin: 'You can test materials.',
      rondas: [
        { nombre: 'Squeeze it', texto: 'Squeeze the thing. Is it hard or soft?', items: L('block ball stone sponge scarf coin nut jar').map(function (o, i) { return probar(o, 'squeeze', 'squeeze', i ? null : { medio: true }); }) },
        { nombre: 'Float or sink?', texto: 'Put the thing in the water.', items: L('block stone ball coin sponge nut').map(function (o) { return probar(o, 'water', 'water'); }) },
        { nombre: 'Light and magnet', texto: 'Pick a tool. Test the thing.', items: [['jar', 'light'], ['nut', 'magnet'], ['block', 'light'], ['stone', 'magnet'], ['scarf', 'light'], ['jar', 'magnet'], ['nut', 'light'], ['block', 'magnet']].map(function (q) { return probar(q[0], q[1], 'light magnet'); }) },
        { nombre: 'The right material', texto: 'Find the right thing for each job. Test them!', items: [trab('I need a window. I want to see through it.', 'light', 'see-through', 'block jar scarf'), trab('I need a raft for the river. It must float.', 'water', 'float', 'stone block nut'), trab('I need a pillow. It must be soft.', 'squeeze', 'soft', 'stone coin scarf')] }
      ] };
  })();

  /* ---------- 6. Habitats ---------- */
  (function () {
    function an(v) { return function () { return C.animal({ valor: v }); }; }
    var V = { camel: ['desert', 'camel', 'I keep fat in my hump.', an('camel')], cactus: ['desert', 'cactus', 'I keep water inside.', function () { return C.cactus({}); }], fish: ['ocean', 'fish', 'I have fins.', an('fish')], turtle: ['ocean', 'sea turtle', 'I have flippers.', an('turtle')], monkey: ['jungle', 'monkey', 'I climb trees.', an('monkey')], parrot: ['jungle', 'parrot', 'I have bright feathers.', an('parrot')], lion: ['grassland', 'lion', 'I run fast on the grass.', an('lion')], bear: ['ice', 'polar bear', 'I have thick fur.', an('bear')] };
    var HA = L('desert ocean jungle grassland ice'), cosas = {};
    Object.keys(V).forEach(function (k) { cosas[k] = { n: V[k][1], pieza: V[k][3] }; });
    function pz(f, o) { return function () { return C[f](o || {}); }; }
    var lug = { desert: { n: 'desert', color: '#F3DDA6', decor: [[pz('sol'), 0.24, 0.66, 0.36], [pz('duna'), -0.14, 0.1, 0.7], [pz('duna', { semilla: 8 }), 0.16, 0, 0.66]] }, ocean: { n: 'ocean', color: '#BFE2F2', decor: [[pz('nube'), -0.2, 0.74, 0.4], [pz('olaMar'), -0.1, 0.14, 0.74], [pz('olaMar'), 0.12, 0, 0.74]] },
      jungle: { n: 'jungle', color: '#B5D69E', decor: [[pz('ceiba'), 0.2, 0.16, 0.6], [pz('palma'), -0.22, 0.1, 0.5], [pz('hojaSelva'), -0.22, 0, 0.42], [pz('hojaSelva'), 0.2, 0, 0.46]] }, grassland: { n: 'grassland', color: '#CDE4EE', decor: [[pz('sol'), -0.24, 0.68, 0.34], [pz('colina', { color: '#C9C36A' }), 0.08, 0, 0.94], [pz('arbol'), 0.22, 0.2, 0.36], [pz('arbusto', { color: '#B0AC52' }), -0.24, 0, 0.46]] },
      ice: { n: 'ice', color: '#D6EAF5', decor: [[pz('montana'), 0.16, 0.16, 0.66], [pz('tempano'), -0.16, 0, 0.62]] } };
    function casa(k, hs, cs, x) { var v = V[k]; return llevar(k, v[0], L(cs), L(hs), 'I am a ' + v[1] + '. ' + v[2], 'I am a ' + v[1] + '. ' + v[2] + ' Where do I live?', 'A ' + v[1] + ' lives in the ' + v[0] + '.', mas({ rotulos: true, pregunta: 'Where do I live?' }, x)); }
    function quien(k, cs) { var v = V[k]; return llevar(k, v[0], L(cs), HA, v[2], v[2] + ' Where do I live?', 'A ' + v[1] + ' lives in the ' + v[0] + '.', { rotulos: true, pregunta: 'Who am I? Where do I live?' }); }
    function pal(h, cs) { return rotular(h, L(cs), HA, { texto: 'Find the word for the glowing home.' }); }
    function arr(ks, cs) { return jefe(L(ks).map(function (k) { return [V[k][2], k, V[k][0]]; }), L(cs), HA, 'Everyone is home!', { rotulos: true }); }
    T.habitats = { titulo: 'Home for Everyone', tema: 'Habitats', texto: 'Every living thing needs a home.', cosas: cosas, lugares: lug, cielo: '#CFE7F0', loma: '#BFD6A6', suelo: '#A5C07F', fin: 'You know where animals and plants live.',
      rondas: [
        { nombre: 'Where do I live?', texto: 'Listen. Take me to my home.', items: [casa('fish', 'ocean desert', 'fish', { medio: true }), casa('camel', 'desert ocean', 'camel fish'), casa('bear', 'ice jungle desert', 'bear camel fish'), casa('monkey', 'jungle ice ocean', 'fish monkey bear'), casa('lion', 'grassland ice desert', 'monkey lion camel'), casa('turtle', 'ocean grassland jungle', 'turtle lion bear'), casa('parrot', 'jungle grassland ice', 'camel parrot turtle'), casa('cactus', 'desert jungle ocean', 'cactus monkey fish')] },
        { nombre: 'Who am I?', texto: 'Listen to how I live. Take me home.', items: [quien('camel', 'camel parrot bear'), quien('turtle', 'lion turtle cactus'), quien('bear', 'monkey bear fish'), quien('parrot', 'parrot camel lion'), quien('lion', 'turtle lion bear'), quien('cactus', 'cactus fish parrot'), quien('fish', 'monkey fish cactus'), quien('monkey', 'camel bear monkey')] },
        { nombre: 'Label the homes', texto: 'One home is glowing. Find its word.', items: [pal('desert', 'ocean desert ice'), pal('ocean', 'ocean jungle grassland'), pal('jungle', 'desert jungle ice'), pal('grassland', 'grassland ocean desert'), pal('ice', 'jungle ice grassland'), pal('ocean', 'desert ice ocean'), pal('jungle', 'jungle grassland ocean'), pal('ice', 'ice desert jungle')] },
        { nombre: 'Fix the picture', texto: 'Listen to three clues. Take each one to its home.', items: [arr('fish lion bear', 'bear camel fish lion'), arr('monkey camel turtle', 'turtle parrot monkey camel'), arr('parrot cactus bear', 'cactus bear lion parrot')] }
      ] };
  })();
  var ORDEN = L('body stages animals habits materials habitats');

  /* ====================== 2. PIEZAS Y PROGRESO ====================== */
  function grupo(partes) { return { partes: partes, dibujar: function (ctx, x, y) { partes.forEach(function (q) { PP.dibujar(ctx, q[0], x + q[1], y + q[2]); }); } }; }
  function redondo(w, h, r) { var p = [], c = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]; c.forEach(function (q) { for (var k = 0; k <= 5; k++) { var a = (q[2] + k * 18) * Math.PI / 180; p.push([q[0] * (w / 2 - r) + r * Math.cos(a), q[1] * (h / 2 - r) + r * Math.sin(a)]); } }); return p; }
  function hoja(w, h, color, altura, r) { return PP.pieza({ forma: redondo(w, h, r || 12), recto: true, color: color, altura: altura || 2, grosor: 3, semilla: 19, fibra: 0.4, clave: ['ps-hoja', w, h, color, altura, r].join('|') }); }
  function marco(w, h) {
    var a = redondo(w + 16, h + 16, 16), b = redondo(w + 2, h + 2, 11).reverse();
    return PP.pieza({ forma: [a, b], recto: true, color: '#F2B53A', altura: 1, grosor: 2, clave: 'ps-marco|' + Math.round(w) + '|' + Math.round(h) });
  }
  function hechas() { var d = {}; try { d = JSON.parse(window.localStorage.getItem(LLAVE) || '{}') || {}; } catch (e) { d = {}; } return d && typeof d === 'object' ? d : {}; }
  function listaDe(t) { var v = hechas()[t]; return Array.isArray(v) ? v.filter(function (n) { return n >= 0 && n < T[t].rondas.length; }) : []; }
  function marcar(t, r) { var d = hechas(), l = listaDe(t); if (l.indexOf(r) < 0) l.push(r); d[t] = l; try { window.localStorage.setItem(LLAVE, JSON.stringify(d)); } catch (e) { /* sin guardar se juega igual */ } }
  function gemas() { var n = 0; ORDEN.forEach(function (t) { n += listaDe(t).length; }); return n; }

  var css = document.createElement('style');
  css.textContent = '.k-pagina{max-width:1240px;padding-top:6px;padding-bottom:6px}.k-pagina > header{display:none}.ps{display:flex;flex-direction:column;gap:9px;padding:10px 12px}' +
    '.ps-cab{display:flex;align-items:center;gap:8px}.ps-cab h2{margin:0;font-size:1.2rem;line-height:1.1;font-weight:900;color:#3A2A1C;flex:1 1 auto;min-width:0}.ps-cab h2 small{display:block;font-size:.85rem;font-weight:800}' +
    '.ps-pista{display:flex;align-items:center;gap:10px;background:#FFFDF6;border-radius:8px;padding:6px 10px;box-shadow:0 1px 2px rgba(42,30,20,.4),0 4px 9px rgba(42,30,20,.2);min-height:60px;box-sizing:border-box}' +
    '.ps-pista div{flex:1 1 auto;min-width:0}.ps-texto{margin:0;font-size:1.35rem;line-height:1.15;font-weight:900;color:#1E1426;text-wrap:balance}.ps-preg{margin:2px 0 0;font-size:1rem;line-height:1.15;font-weight:800;color:#5C4A3B}' +
    '.ps-pasos{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 0}.ps-pasos span{padding:2px 10px;border-radius:999px;background:#EFE6D2;font-weight:800;color:#1E1426;font-size:.95rem}.ps-pasos .is-ahora{background:#FFF3C4;box-shadow:0 0 0 3px #F2B53A}.ps-pasos .is-hecho{background:#D8F0C8;text-decoration:line-through}' +
    '.ps-esc{width:100%;max-width:calc((100vh - 270px) * 980 / 480);min-width:300px;margin:0 auto}.ps-esc--mapa{max-width:calc((100vh - 150px) * 980 / 520)}' +
    '.ps-pie{display:flex;align-items:center;gap:8px;min-height:56px}.ps-pie .pp-ui-boton{flex:0 0 auto;white-space:nowrap}.ps-msg{flex:1 1 auto;min-width:0;margin:0;font-size:1.1rem;line-height:1.15;font-weight:900;color:#1E1426}.ps-msg.is-mal{color:#7A1F16}.ps-msg.is-bien{color:#174A20}' +
    '.ps-rondas{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:6px 0 0;padding:0;list-style:none}.ps-ronda{display:flex;align-items:center;gap:12px;width:100%;min-height:76px;text-align:left}.ps-ronda b{display:grid;place-items:center;flex:0 0 44px;height:44px;border-radius:50%;background:#F2B53A;color:#1E1426;font-size:1.2rem}.ps-ronda span{flex:1 1 auto;font-weight:800;color:#3A2A1C;line-height:1.2}.ps-ronda strong{display:block;font-size:1.1rem;font-weight:900}' +
    '.ps-fin{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:10px}.ps-fin p{margin:0;font-size:1.2rem;font-weight:800;color:#3A2A1C}.ps-bot{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}' +
    '@media (orientation:portrait){.ps-esc,.ps-esc--mapa{max-width:calc((100vh - 270px) * 380 / 570);min-width:0}}' +
    '@media (max-width:520px){.k-pagina{padding-left:4px;padding-right:4px}.ps{padding:6px}.ps-esc,.ps-esc--mapa{max-width:none}.ps-texto{font-size:1.1rem}.ps-preg{font-size:.9rem}.ps-cab{justify-content:space-between}.ps-cab--juego .pp-ui-gemas{display:none}.ps-cab--juego h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.ps-cab h2{font-size:1rem}.ps-cab .pp-ui-pasos{flex-wrap:nowrap;gap:3px}.ps-cab .pp-ui-pasos__p{flex:0 1 auto}.ps-msg{font-size:.98rem}.ps-cab .pp-ui-boton{padding-left:10px;padding-right:10px}.ps-pasos span:not(.is-ahora){font-size:0;width:16px;height:16px;padding:0}}';
  document.head.appendChild(css);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function angosto() { return window.innerWidth < 640 && window.innerHeight > window.innerWidth; }

  /* ====================== 3. ESCENA COMÚN ====================== */
  var viva = null;                 /* la pantalla en curso: { limpiar() } */
  function limpiar() { if (viva) { var v = viva; viva = null; v.limpiar(); } try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* nada */ } RAIZ.textContent = ''; }
  function fondo(E, t, W, H) {
    if (!PP.diorama) return null;
    function p(f, o) { return function () { return C[f](o || {}); }; }
    var campo = t.suelo !== '#B08B5A' && t.suelo !== '#CBAA78';
    return PP.diorama(E, { ancho: W, marco: false, semilla: 11, capas: [
      { nombre: 'cielo', profundidad: 0, hoja: { color: t.cielo, borde: 'recto', y: 0, luz: 0.4 } },
      { nombre: 'loma', profundidad: 0, hoja: { color: t.loma, borde: campo ? 'colinas' : 'recto', y: Math.round(H * 0.5), relieve: 34, altura: 3 }, piezas: campo ? [{ pieza: p('arbol'), u: 0.03, escala: 0.9, hundir: 8 }, { pieza: p('pino'), u: 0.97, escala: 0.8, hundir: 8 }] : [] },
      { nombre: 'suelo', profundidad: 0, hoja: { color: t.suelo, borde: 'rasgado', y: Math.round(H * 0.7), relieve: 8, altura: 3 } }
    ] });
  }
  /* Un dibujo (pieza o personaje) que cabe en w × h con su base en (x, y). Devuelve { n, t, k }. */
  function dibujo(E, def, x, y, w, h, z, id) {
    var t = null, m, k, pz, n;
    h *= def.alto || 1;
    if (def.json) {
      t = PP.personaje(def.json); if (!t) return null;
      m = t.reposo; k = Math.min(w / m.w, h / m.h);
      n = t.nodo(E, { id: id, x: x - m.cx * k, y: y - (m.cy + m.h / 2) * k, escala: k, z: z });
      if (def.pose && n) t.pose(def.pose, { ms: 0 });      /* cómo está parado: el que aprende a caminar lleva los brazos arriba */
    } else if (def.pieza) {
      pz = def.pieza(); if (!pz) return null;
      m = PP.medida(pz); k = Math.min(w / m.w, h / m.h, 1.7);
      n = E.nodo({ id: id, pieza: pz, x: x - m.cx * k, y: y - (m.cy + m.h / 2) * k, escala: k, z: z });
    }
    return n ? { n: n, t: t, k: k, x: n.x - x, y: n.y - y, e: k } : null;
  }
  function soltar(d) { if (!d) return; if (d.t) d.t.destruir(); else if (d.n && d.n.escena) d.n.escena.quitar(d.n); }
  function gesto(d, nombre) { if (!d) return; if (d.t) { if (d.t.poses[nombre]) d.t.pose(nombre); if (d.t.cara) d.t.cara.expresion(nombre === 'celebra' || nombre === 'saluda' ? 'feliz' : 'casi'); } else A.onda(d.n, { y: -12 }, { ms: 420, forma: 'salto' }); }

  /* ====================== 4. MAPA ====================== */
  function mapa(aviso) {
    limpiar();
    var ang = angosto(), W = ang ? 380 : 980, H = ang ? 640 : 520, S = { vivo: true }, cab = el('div', 'ps-cab'), host = el('div', 'ps-esc ps-esc--mapa'), tb, E, en, d, g, lug = [];
    var h2 = el('h2', '', 'Paper Science'); h2.appendChild(el('small', '', aviso || 'Pick a place.')); h2.tabIndex = -1;
    cab.appendChild(h2); cab.appendChild(UI.gemas({ n: gemas(), nombre: 'Gems' })); cab.appendChild(botonVoz());
    tb = UI.tablero({ contenido: [cab, host] }); tb.classList.add('ps'); RAIZ.appendChild(tb);
    E = PP.escena(host, { ancho: W, alto: H, nombre: 'Map' });
    viva = { pantalla: 'mapa', lugares: lug, E: E, limpiar: function () { S.vivo = false; quitar(); lug.forEach(function (q) { soltar(q.d); }); soltar(g); if (d) d.destruir(); if (en) en.destruir(); if (E) E.destruir(); } };
    var quitar = alGirar(function () { mapa(aviso); }, ang);
    if (!E) return;
    d = fondo(E, { cielo: '#CBE4EE', loma: '#B9D39A', suelo: '#93BD6B' }, W, H);
    en = PP.entrada(E, {});
    var cols = ang ? 2 : 3, pw = ang ? 170 : 236, ph = ang ? 148 : 196, x0 = ang ? 102 : 270, dx = ang ? 178 : 258, y0 = ang ? 86 : 112, dy = ang ? 160 : 212;
    var MUESTRA = { body: { json: { version: 1, id: 'pal', esqueleto: 'persona', piel: '#c98c58', colorPelo: '#2e211b', peinado: 'corto', proporciones: { cabeza: 1.1, piernaLargo: 0.9 }, cuerpo: { pierna: { rasgo: 'piernaBermuda' } } } }, stages: T.stages.lugares.elder, animals: T.animals.lugares.cow, habits: T.habits.cosas.apple, materials: T.materials.lugares.magnet, habitats: T.habitats.cosas.camel };
    ORDEN.forEach(function (id, i) {
      var t = T[id], x = x0 + (i % cols) * dx, y = y0 + Math.floor(i / cols) * dy, n, l = listaDe(id).length;
      n = E.nodo({ id: 'lugar-' + id, pieza: grupo([[hoja(pw, ph, '#FBF1DA', 2, 16), 0, 0], [hoja(pw - 20, ph - 66, t.cielo, 1, 12), 0, -22], [C.palabra({ texto: t.tema, ancho: pw - 16, alto: ang ? 34 : 40 }), 0, ph / 2 - (ang ? 26 : 30)]]), x: x, y: y, toque: true, nombre: t.titulo + '. ' + t.tema + '. ' + l + ' of ' + t.rondas.length + ' gems', orden: i + 1, alfa: 0 });
      var q = { id: id, n: n, d: dibujo(E, mas(MUESTRA[id], { alto: 1 }), x, y + ph / 2 - 62, pw - 40, ph - 84, 2) };
      if (q.d) q.d.n.alfa = 0;
      for (var k = 0; k < l; k++) { var gm = C.gema(); E.nodo({ pieza: gm, x: x - pw / 2 + 18 + k * 22, y: y - ph / 2 + 8, escala: 0.55, z: 4 }); }
      lug.push(q);
      /* Se cambia de pantalla un momento después: el clic que sigue al toque no debe caer en lo que aparece debajo. */
      en.tocable(n, function () { P.sonido('paso'); en.bloquear(true); A.espera(90).luego(function () { if (S.vivo) rondas(id); }); });
      A.sec([60 + i * 60, function () { return A.pop(n); }, function () { if (q.d && S.vivo) { q.d.n.alfa = 1; E.pedir(); if (q.d.t && q.d.t.cara) q.d.t.cara.vida(true); } }], { de: n });
    });
    g = { t: PP.personajes.crear('tuerca') };
    if (g.t) {
      var m = g.t.reposo, gk = (ang ? 120 : 190) / m.h;
      g.n = g.t.nodo(E, { id: 'guia', x: (ang ? 190 : 78) - m.cx * gk, y: (ang ? H - 14 : H - 40) - (m.cy + m.h / 2) * gk, escala: gk, z: 3 });
      if (g.n) { g.t.cara.vida(true); g.t.pose('saluda'); g.t.cara.expresion('feliz'); }
      E.el.addEventListener('pointermove', function (ev) { if (!S.vivo) return; var q = E.aLienzo(ev.clientX, ev.clientY); g.t.cara.mirarA(q.x, q.y, { ms: 120 }); lug.forEach(function (c) { if (c.d && c.d.t && c.d.t.cara) c.d.t.cara.mirarA(q.x, q.y, { ms: 120 }); }); });
    }
    h2.focus({ preventScroll: true });
    P.vozEn(aviso || 'Pick a place.');
  }
  function botonVoz() {
    var b = UI.boton({ icono: 'sonido', chico: true, nombre: 'Voice on or off', alPulsar: function () { var on = P.vozAlterna(); b.setAttribute('aria-pressed', String(on)); b.style.opacity = on ? 1 : 0.55; } });
    b.setAttribute('aria-pressed', String(P.vozActiva())); b.style.opacity = P.vozActiva() ? 1 : 0.55;
    return b;
  }
  /* Al girar el teléfono o cruzar el ancho, se rehace la pantalla. */
  function alGirar(fn, ang) { function f() { if (angosto() !== ang) fn(); } window.addEventListener('resize', f); return function () { window.removeEventListener('resize', f); }; }

  /* ---------- Las rondas de un lugar ---------- */
  function rondas(id) {
    limpiar();
    var t = T[id], l = listaDe(id), sig = -1, ul = el('ol', 'ps-rondas'), cab = el('div', 'ps-cab'), tb, h2;
    t.rondas.forEach(function (r, i) { if (sig < 0 && l.indexOf(i) < 0) sig = i; });
    cab.appendChild(UI.boton({ texto: 'MAP', icono: 'casa', chico: true, alPulsar: function () { P.sonido('paso'); mapa(); } }));
    h2 = el('h2', '', t.titulo); h2.appendChild(el('small', '', t.texto)); h2.tabIndex = -1; cab.appendChild(h2); cab.appendChild(UI.gemas({ n: l.length, nombre: 'Gems' }));
    t.rondas.forEach(function (r, i) {
      var li = el('li'), c = el('span'), n = el('b', '', String(i + 1)), fila = [n, c];
      c.appendChild(el('strong', '', r.nombre)); c.appendChild(document.createTextNode(r.texto));
      if (l.indexOf(i) >= 0) fila.push(UI.icono('gema', 34)); else if (i === sig) fila.push(UI.icono('flecha', 30));
      var b = UI.tarjeta({ contenido: fila, nombre: 'Round ' + (i + 1) + ': ' + r.nombre + (l.indexOf(i) >= 0 ? ', done' : ''), elegida: i === sig, alPulsar: function () { P.sonido('paso'); jugar(id, i, 0); } });
      b.classList.add('ps-ronda'); b.setAttribute('data-ronda', i); li.appendChild(b); ul.appendChild(li);
    });
    tb = UI.tablero({ contenido: [cab, ul] }); tb.classList.add('ps'); RAIZ.appendChild(tb);
    viva = { pantalla: 'rondas', tema: id, limpiar: function () {} };
    h2.focus({ preventScroll: true }); P.vozEn(t.titulo + '. ' + t.texto);
  }

  /* ====================== 5. JUGAR ====================== */
  function jugar(id, ri, ii) {
    limpiar();
    var t = T[id], ang = angosto(), W = ang ? 380 : 980, H = ang ? 570 : 480, S = { vivo: true }, r = t.rondas[ri], R = null;
    var cab = el('div', 'ps-cab'), pista = el('div', 'ps-pista'), caja = el('div'), host = el('div', 'ps-esc'), pie = el('div', 'ps-pie'), msg = el('p', 'ps-msg');
    var texto = el('p', 'ps-texto'), preg = el('p', 'ps-preg'), pasosEl = el('div', 'ps-pasos'), pasos = UI.pasos({ total: r.items.length, hecho: ii, nombre: 'Puzzle' }), bHint, bSig, h2, tb, E, d, pa, guia, quitar, nP = 0, ocio = null;
    cab.appendChild(UI.boton({ texto: ang ? undefined : 'ROUNDS', icono: 'menu', chico: true, nombre: 'Back to the rounds', alPulsar: function () { P.sonido('paso'); rondas(id); } }));
    cab.className += ' ps-cab--juego'; h2 = el('h2', '', r.nombre); cab.appendChild(h2); cab.appendChild(pasos); cab.appendChild(UI.gemas({ n: gemas(), nombre: 'Gems' })); cab.appendChild(botonVoz());
    caja.appendChild(texto); caja.appendChild(preg); caja.appendChild(pasosEl); caja.setAttribute('aria-live', 'polite');
    pista.appendChild(caja); pista.appendChild(UI.boton({ icono: 'repetir', chico: true, nombre: 'Say it again', alPulsar: function () { decir(); } }));
    msg.setAttribute('aria-live', 'polite');
    bHint = UI.boton({ texto: 'HINT', icono: 'pista', chico: true, alPulsar: function () { if (R && !R.hecho) darPista(); } });
    bSig = UI.boton({ texto: 'NEXT', icono: 'flecha', iconoAlFinal: true, primario: true, alPulsar: function () { siguiente(); } });
    bSig.id = 'ps-next';
    pie.appendChild(msg); pie.appendChild(bHint); pie.appendChild(bSig);
    tb = UI.tablero({ contenido: [cab, pista, host, pie] }); tb.classList.add('ps'); RAIZ.appendChild(tb);
    E = PP.escena(host, { ancho: W, alto: H, nombre: t.titulo });
    quitar = alGirar(function () { jugar(id, ri, ii); }, ang);
    viva = { pantalla: 'jugar', tema: id, E: E, estado: estado, limpiar: function () { S.vivo = false; quitar(); if (ocio) ocio.parar(); if (R) R.limpiar(); if (guia && guia.t) guia.t.destruir(); if (pa) pa.destruir(); if (d) d.destruir(); if (E) E.destruir(); } };
    if (!E) { msg.textContent = 'This game needs a browser that can draw.'; return; }
    d = fondo(E, t, W, H);
    pa = PP.particulas ? PP.particulas(E, { max: 110 }) : null;
    (function () {
      var g = PP.personajes.crear('tuerca'), m, k;
      if (!g) return;
      m = g.reposo; k = (ang ? 92 : 170) / m.h;
      guia = { t: g, n: g.nodo(E, { id: 'guia', x: (ang ? 46 : 84) - m.cx * k, y: (ang ? 436 : 344) - (m.cy + m.h / 2) * k, escala: k, z: 3 }) };
      if (guia.n) g.cara.vida(true); else guia = null;
    })();
    function cara(x) { if (guia) guia.t.cara.expresion(x); }
    function pose(x) { if (guia) guia.t.pose(x); }
    function decir() { if (R) P.vozEn(R.voz()); }
    function aviso(x, tipo) { msg.className = 'ps-msg' + (tipo ? ' is-' + tipo : ''); msg.textContent = x || ''; }
    /* 20 s sin acción: la siguiente pista. */
    function velar() { if (ocio) ocio.parar(); ocio = A.espera(20000); ocio.luego(function (bien) { if (bien && S.vivo && R && !R.hecho) { darPista(); velar(); } }); }
    function darPista() { if (!R || R.hecho) return; nP = Math.min(3, nP + 1); var q = R.pista(nP); aviso('Hint ' + nP + '. ' + q); P.vozEn(q); cara('pensando'); velar(); }
    function siguiente() {
      if (!R || !R.hecho) return;
      P.sonido('paso'); ii++;
      if (ii >= r.items.length) { marcar(id, ri); finRonda(id, ri); return; }
      pasos.pon(ii); montar();
    }
    function montar() {
      if (R) R.limpiar();
      nP = 0; bSig.style.display = 'none'; bHint.style.display = ''; aviso('');
      R = reto(r.items[ii]); cara('curioso'); pose('quieto'); decir(); velar();
    }
    function estado() { return R ? mas(R.estado(), { tema: id, ronda: ri, item: ii, hecho: R.hecho, pista: nP, mensaje: msg.textContent }) : null; }

    /* ---------- Un reto ---------- */
    function reto(item) {
      var esRot = item.t === 'rotular', esJefe = item.t === 'jefe', esToque = item.t === 'tocar', esBanco = item.t === 'probar' || item.t === 'trabajo', paso = 0, q = { hecho: false }, cartas = {}, lug = {}, sueltos = [], seg = [], probado = {}, marcoN = [], pal = null, puestos = {};
      var en, dejar, sitioCartas;
      function s() { return esJefe ? item.pasos[paso] : item; }
      function cartaBuena() { return esRot ? item.palabra : s().carta; }
      function nombreC(k) { return t.cosas[k] ? t.cosas[k].n : k; }
      function nombreL(k) { return t.lugares[k] ? t.lugares[k].n : k; }
      function add(n) { sueltos.push(n); return n; }
      texto.textContent = item.texto; preg.textContent = item.pregunta || ''; preg.style.display = item.pregunta ? '' : 'none';
      pasosEl.textContent = ''; pasosEl.style.display = esJefe ? '' : 'none';
      if (esJefe) item.pasos.forEach(function (p, i) { pasosEl.appendChild(el('span', i ? '' : 'is-ahora', p.voz)); });
      q.voz = function () { return esJefe ? (paso ? s().voz : item.voz) : item.voz; };

      /* --- Lugares: hojas con su escenografía, o el cuerpo de Paper Pal --- */
      if (t.cuerpo) cuerpo(); else plantarLugares();
      function plantarLugares() {
        var nL = item.destinos.length, cols = ang ? (nL === 4 || nL === 2 ? 2 : Math.min(3, nL)) : nL, filas = Math.ceil(nL / cols), sep = ang ? 8 : 12;
        var ax = ang ? 8 : 172, aw = ang ? 364 : 800, ay = ang ? 8 : 12, ah = ang ? 330 : 322;
        var pw = Math.min(ang ? 178 : 190, (aw - sep * (cols - 1)) / cols), ph = Math.min(ang ? 210 : 286, (ah - sep * (filas - 1)) / filas), pie2 = item.rotulos || item.numeros || esRot ? (ang ? 34 : 42) : 0;
        item.destinos.forEach(function (k, i) {
          var D = t.lugares[k], f = Math.floor(i / cols), enFila = Math.min(cols, nL - f * cols), x = ax + aw / 2 + (i % cols - (enFila - 1) / 2) * (pw + sep), y = ay + (ah - (filas * ph + (filas - 1) * sep)) / 2 + ph / 2 + f * (ph + sep), partes, letrero = item.rotulos ? D.n : item.numeros ? String(i + 1) : '';
          partes = [[hoja(Math.round(pw), Math.round(ph), '#FBF1DA', 2, 14), 0, 0], [hoja(Math.round(pw - 14), Math.round(ph - pie2 - 14), D.color || t.cielo, 1, 10), 0, -pie2 / 2]];
          if (letrero) partes.push([C.palabra({ texto: letrero, ancho: Math.round(Math.min(pw - 12, item.numeros ? 60 : 170)), alto: ang ? 30 : 36 }), 0, ph / 2 - pie2 / 2 - 4]);
          else if (esRot) partes.push([hoja(Math.round(pw - 22), pie2 - 8, '#E9DCBF', 1, 6), 0, ph / 2 - pie2 / 2 - 4]);
          lug[k] = { k: k, w: pw, h: ph, n: add(E.nodo({ id: 'l-' + k, pieza: grupo(partes), x: x, y: y, toque: true, nombre: esRot || item.numeros ? 'Place ' + (i + 1) : 'Place: ' + D.n, orden: 20 + i, z: 0 })), arte: null, dy: esRot ? ph / 2 - pie2 / 2 - 4 : -pie2 / 2 + (ph - pie2) * 0.16, pie: pie2 };
          if (item.arte !== false && !D.cesta && !D.decor) lug[k].arte = dibujo(E, D, x, y + ph / 2 - pie2 - 14, pw - 26, (ph - pie2 - 30) * (esBanco ? 0.62 : 0.94), 1);
          if (lug[k].arte && lug[k].arte.t && lug[k].arte.t.cara) lug[k].arte.t.cara.vida(true);
          lug[k].decor = (D.decor || []).map(function (q2, j) { var pd = q2[0](), md = pd && PP.medida(pd), e, aw2 = pw - 22, ah2 = ph - pie2 - 22; if (!md) return null; e = Math.min(q2[3] * aw2 / md.w, 0.62 * ah2 / md.h); return add(E.nodo({ pieza: pd, escala: e, x: x + q2[1] * aw2 - md.cx * e, y: y + ph / 2 - pie2 - 11 - q2[2] * ah2 - (md.cy + md.h / 2) * e, z: 0.5 + j * 0.01 })); });
          if (D.cesta) { var ca = add(E.nodo({ pieza: grupo([[PP.pieza({ forma: [[-34, -18], [34, -18], [26, 24], [-26, 24]], recto: true, color: '#C99A63', altura: 2, grosor: 4, carton: true, clave: 'ps-cesta' }), 0, 0]]), x: x, y: y + ph / 2 - pie2 - 44, z: 1 })); ca.escala = ang ? 0.9 : 1.15; }
        });
        sitioCartas = { x0: ang ? 8 : 10, x1: W - (ang ? 8 : 10), y: ang ? 506 : 412, h: ang ? 118 : 122 };
      }
      function cuerpo() {
        var J = { version: 1, id: 'pal', esqueleto: 'persona', piel: '#c98c58', colorPelo: '#2e211b', peinado: 'corto', proporciones: { cabeza: 1.3, brazoLargo: 1.25, brazoAncho: 1.05, mano: 1.2, pie: 1.15, piernaLargo: 1.5, piernaAncho: 1.1 }, cara: { y: -54, nariz: { y: 55 }, boca: { y: 110 }, ojo: { sep: 30 }, semilla: 3 }, cuerpo: { torso: { rasgo: 'torsoRayas', color: '#4fa38a', color2: '#f7efdd' }, pierna: { rasgo: 'piernaBermuda', color2: '#3e6fa8' } } };
        var p = PP.personaje(J), m = p.reposo, hP = ang ? 424 : 462, k = hP / m.h, x0 = ang ? 214 : 420, base = ang ? 436 : 472, n;
        n = p.nodo(E, { id: 'pal', x: x0 - m.cx * k, y: base - (m.cy + m.h / 2) * k, escala: k, z: 1 });
        pal = { t: p, n: n, k: k }; p.cara.vida(true);
        function centro(b) { var o = p.donde(b), hh = p.hueso(b); return { x: o.x - o.a * hh._px - o.c * hh._py, y: o.y - o.b * hh._px - o.d * hh._py }; }
        var med = PP.esqueletos.persona(J.proporciones).medidas, c = p.donde('cara'), hk = med.hk * k, cz = centro('cabeza');
        var Z = [['head', cz.x, cz.y, med.hw * k, med.hh * k, 2], ['eyes', c.x, c.y, 108 * hk, 46 * hk, 4], ['nose', c.x, c.y + 55 * hk, 44 * hk, 40 * hk, 4], ['mouth', c.x, c.y + 110 * hk, 84 * hk, 42 * hk, 4]], min = 45 / (E.escalaCss || 1);
        ['Izq', 'Der'].forEach(function (l) { [['ears', 'oreja', 40 * med.hk, 58 * med.hk], ['arm', 'brazo', med.aw, med.al * 0.8], ['hand', 'mano', med.hr * 2, med.hr * 2], ['leg', 'pierna', med.lw, med.ll * 0.9], ['feet', 'pie', med.fw, med.fh]].forEach(function (b) { var o = centro(b[1] + l); Z.push([b[0], o.x, o.y + (b[0] === 'leg' ? 4 : 0), b[2] * k, b[3] * k, 3]); }); });
        Z.forEach(function (z, i) {
          var w = Math.max(z[3], min), h = Math.max(z[4], min), nz = add(E.nodo({ id: 'z-' + z[0] + i, tam: { w: w, h: h, cx: 0, cy: 0 }, dibujar: function () {}, x: z[1], y: z[2], toque: { w: w, h: h, dx: 0, dy: 0 }, nombre: esRot ? 'Part ' + (i + 1) : z[0], orden: 20 + i, z: z[5] }));
          if (!lug[z[0]]) lug[z[0]] = { k: z[0], w: w, h: h, n: nz, dy: 0, zonas: [] };
          lug[z[0]].zonas.push({ n: nz, w: w, h: h });
        });
        sitioCartas = ang ? { x0: 8, x1: W - 8, y: 506, h: 118 } : { x0: 610, x1: 970, y: 250, h: 400, columnas: 2 };
      }
      function zonas(k) { return lug[k].zonas || [{ n: lug[k].n, w: lug[k].w, h: lug[k].h }]; }

      /* --- La repisa y las cartas --- */
      if (item.cartas.length) {
        var nC = item.cartas.length, sc = sitioCartas, cw = esRot ? (ang ? 108 : 150) : (ang ? 84 : 112), ch = esRot ? (ang ? 60 : 64) : (ang ? 104 : 108), sepC = ang ? 8 : 22;
        add(E.nodo({ pieza: hoja(sc.x1 - sc.x0, sc.h, '#B48853', 2, 10), x: (sc.x0 + sc.x1) / 2, y: sc.y, z: -1 }));
        item.cartas.forEach(function (k, j) {
          var x, y = sc.y, n, dn = null, D = t.cosas[k];
          if (sc.columnas && !(esRot)) { var fil = Math.ceil(nC / 2); x = (sc.x0 + sc.x1) / 2 + (nC === 1 ? 0 : (j % 2 ? 1 : -1) * (cw / 2 + 16)); y = sc.y + (Math.floor(j / 2) - (fil - 1) / 2) * (ch + 22); } else if (sc.columnas) { x = (sc.x0 + sc.x1) / 2; y = sc.y + (j - (nC - 1) / 2) * (ch + 26); } else x = (sc.x0 + sc.x1) / 2 + (j - (nC - 1) / 2) * (cw + sepC);
          if (esRot) n = E.nodo({ id: 'c-' + k, pieza: C.palabra({ texto: k, ancho: cw, alto: ch, fondo: '#FFF4CC' }), x: x, y: y, toque: true, nombre: k, orden: 1 + j, z: 8, alfa: 0 });
          else {
            var nom = !D.sinNombre, partes = [[hoja(cw, ch, '#FFFDF6', 2, 12), 0, 0]];
            if (nom) partes.push([C.palabra({ texto: D.n, ancho: cw - 12, alto: ang ? 24 : 28, altura: 1 }), 0, ch / 2 - (ang ? 17 : 19)]);
            n = E.nodo({ id: 'c-' + k, pieza: grupo(partes), x: x, y: y, toque: true, nombre: D.n, orden: 1 + j, z: 8, alfa: 0 });
            dn = dibujo(E, D, x, y + ch / 2 - (nom ? (ang ? 32 : 36) : 8), cw - 14, ch - (nom ? (ang ? 42 : 48) : 18), 9);
            if (dn) { dn.x = dn.n.x - x; dn.y = dn.n.y - y; dn.n.alfa = 0; seg.push({ de: n, d: dn }); if (dn.t && dn.t.cara) dn.t.cara.vida(true); }
          }
          cartas[k] = { k: k, n: n, d: dn, w: cw, h: ch, x: x, y: y };
          A.sec([j * 80, function () { return A.pop(n); }, function () { n.alfa = 1; E.pedir(); }], { de: n });
        });
      }
      /* El dibujo de cada carta la sigue: posición, tamaño, altura y transparencia. */
      function seguir() { seg.forEach(function (f) { var a = f.de, b = f.d.n; if (!b.escena) return; b.x = a.x + f.d.x * a.escala; b.y = a.y + f.d.y * a.escala; b.escala = f.d.e * a.escala * (f.aplasta || 1); b.alfa = f.fijo ? 1 : a.alfa * (f.alfa === undefined ? 1 : f.alfa); b.elev = a.elev; b.angulo = a.angulo; }); return false; }
      dejar = PP.reloj.alCuadro(seguir, PP.reloj.ORDEN.logica);
      function alFrente(c) { c.n.alFrente(); if (c.d) c.d.n.alFrente(); }

      /* --- Brillo de pista: un marco dorado con latidos --- */
      function brillar(k, carta, siempre) {
        (carta ? [{ n: cartas[k].n, w: cartas[k].w, h: cartas[k].h }] : zonas(k)).forEach(function (z) {
          var m = E.nodo({ pieza: marco(z.w, z.h), x: z.n.x, y: z.n.y, z: 7 });
          m.psSigue = carta ? z.n : null; m.psFijo = !!siempre; marcoN.push(m); sueltos.push(m);
          A.onda(m, { escala: 0.07 }, { ms: 2400, por: true, forma: function (p) { var v = Math.sin(Math.PI * 3 * p); return v * v; } });
        });
      }
      function apagar(todo) { marcoN = marcoN.filter(function (m) { if (m.psFijo && !todo) return true; if (m.escena) E.quitar(m); return false; }); }

      /* --- Entrada --- */
      en = PP.entrada(E, {
        iman: ang ? 46 : 56,
        alTomar: function (n, como) { if (q.hecho) return; velar(); apagar(); var c = cartas[n.id.slice(2)]; if (c) alFrente(c); if (guia) guia.t.cara.seguir(n); cara('curioso'); if (pal) pal.t.cara.seguir(n); if (como !== 'arrastre') { P.sonido('paso'); aviso(esBanco ? 'Now tap a tool or a basket.' : 'Now tap the place.'); if (esRot) P.vozEn(n.id.slice(2)); } },
        alCancelar: function (n, motivo) { suelta(); if (!q.hecho && (motivo === 'sin-destino' || motivo === 'fuera')) aviso('Drop it on a place.'); }
      });
      function suelta() { if (guia) { guia.t.cara.seguir(null); guia.t.cara.mirar(null); } if (pal) { pal.t.cara.seguir(null); pal.t.cara.mirar(null); } }
      Object.keys(lug).forEach(function (k) {
        zonas(k).forEach(function (z) {
          if (esToque) { en.tocable(z.n, function () { tocar(k); }); return; }
          en.destino(z.n, { dx: 0, dy: lug[k].dy || 0, casa: false, resalte: !t.cuerpo });
          en.tocable(z.n, function () { if (!q.hecho) aviso(esRot ? 'Pick a word first.' : 'Pick a card first.'); });
        });
      });
      Object.keys(cartas).forEach(function (k) {
        var c = cartas[k];
        en.tomable(c.n, {
          casa: true, alSoltar: function (n, dest) { suelta(); return soltarEn(k, afinar(claveDe(dest), n)); },
          alPosar: function () { if (c.alPosar) { var f = c.alPosar; c.alPosar = null; f(); } }
        });
        c.n.casa = { x: c.x, y: c.y };
      });
      function claveDe(n) { var r0 = null; Object.keys(lug).forEach(function (k) { zonas(k).forEach(function (z) { if (z.n === n) r0 = k; }); }); return r0; }
      function afinar(k, n) {
        if (!t.cuerpo || k !== 'head') return k;
        ['eyes', 'nose', 'mouth'].forEach(function (p) { zonas(p).forEach(function (z) { if (Math.abs(n.x - z.n.x) <= z.w / 2 && Math.abs(n.y - z.n.y) <= z.h / 2) k = p; }); });
        return k;
      }
      function vale(sol, ped) { return sol === ped || (t.cuerpo && ped === 'head' && (sol === 'eyes' || sol === 'nose' || sol === 'mouth')); }

      function mal(k, x) {
        P.sonido('mal'); cara('casi'); pose('niega'); aviso(x, 'mal'); velar();
        if (lug[k] && lug[k].n) zonas(k).forEach(function (z) { if (!t.cuerpo) A.sacudir(z.n, { fuerza: 5 }); });
        if (lug[k] && lug[k].arte && lug[k].arte.t && lug[k].arte.t.cara) lug[k].arte.t.cara.expresion('casi');
        if (pal) pal.t.cara.expresion('casi');
        q.fallos = (q.fallos || 0) + 1;
        if (q.fallos >= 2) { nP = Math.min(3, nP + 1); q.pista(nP); }
        P.vozEn(esRot ? x : q.voz());
        return false;
      }
      function bien(k) {
        P.sonido('paso');
        if (lug[k] && lug[k].arte) gesto(lug[k].arte, 'celebra');
        if (pal) pal.t.cara.expresion('feliz');
        var z = zonas(k)[0]; if (pa) pa.recortes(z.n.x, z.n.y, { n: 12 });
      }
      function ganar(x) {
        q.hecho = true; apagar(true); if (ocio) ocio.parar();
        cara('feliz'); pose('celebra'); aviso(x, 'bien'); P.sonido('veta'); P.vozEn(x);
        if (pa) pa.confeti(W / 2, H * 0.3, { n: 50 });
        bHint.style.display = 'none'; bSig.style.display = ''; bSig.focus({ preventScroll: true });
        A.espera(0, { salta: true }).luego(function () { if (S.vivo && q.hecho) en.bloquear(true); });
      }
      function tocar(k) {
        if (q.hecho) return;
        velar(); apagar();
        if (item.ok.indexOf(k) >= 0) { zonas(k).forEach(function (z) { if (pa) pa.brillo(z.n.x, z.n.y); }); brillar(k, false, true); bien(k); pal.t.pose(k === 'hand' || k === 'arm' ? 'saluda' : 'celebra'); ganar(item.bien); } else mal(k, 'That is the ' + k + '. Try again.');
      }
      /* Dónde queda una carta puesta. En el cuerpo, la carta se va y queda solo el objeto, sobre la parte. */
      function fijar(k, d) {
        var c = cartas[k], L2 = lug[d];
        puestos[k] = d; en.quitar(c.n, { toque: false });
        if (t.cuerpo && !esRot) {
          A.espera(340, { salta: true }).luego(function () { if (S.vivo && c.n.escena) vestir(k, d); });
        } else if (!esRot) plantar(c, L2, !!(t.lugares[d] && t.lugares[d].cesta));
        else A.a(c.n, { escala: Math.min(1, (L2.w - 10) / c.w, Math.max(0.5, (L2.pie || 40) / c.h)) }, { ms: 200, curva: 'sale' });
      }
      function plantar(c, L2, cesta) {
        var sg = seg.filter(function (f) { return f.de === c.n; })[0], solo = !L2.arte, e = Math.min(solo ? (ang ? 1.05 : 1.5) : ang ? 0.72 : 0.9, (L2.w - 16) / c.w, (L2.h - L2.pie - 22) / c.h), abajo = t.cosas[c.k].sinNombre ? 8 : ang ? 32 : 36;
        if (cesta) e = Math.min(e, 0.8);
        A.espera(330, { salta: true }).luego(function () {
          if (!S.vivo || !c.n.escena) return;
          if (sg) { sg.fijo = true; c.n.alfa = 0; }
          A.a(c.n, { escala: e, x: L2.n.x + (solo ? 0 : L2.w * 0.2), y: L2.n.y + L2.h / 2 - L2.pie - (cesta ? 54 : 14) - (c.h / 2 - abajo) * e }, { ms: 280, curva: 'sale' });
          if (sg && sg.d.t && sg.d.t.poses.celebra) { sg.d.t.pose('celebra'); if (sg.d.t.cara) sg.d.t.cara.expresion('feliz'); }
        });
      }
      var VESTIR = { hat: [1.0, -0.46], glasses: [0.64, 0], headphones: [1.34, -0.2], apple: [0.27, 0], flower: [0.3, 0], pencil: [0.4, 0], trousers: [0.62, 0], shoes: [0.45, 0] };
      function vestir(k, d) {
        var c = cartas[k], med = PP.esqueletos.persona({ cabeza: 1.3 }).medidas, ancho = VESTIR[k][0] * med.hw * pal.k, zs = zonas(d), donde = k === 'hat' || k === 'headphones' ? zonas('head') : k === 'shoes' ? zs : k === 'trousers' ? [{ n: { x: (zs[0].n.x + zs[1].n.x) / 2, y: zs[0].n.y } }] : [zs[zs.length - 1]];
        if (c.d) { c.d.n.alfa = 0; seg = seg.filter(function (f) { return f.de !== c.n; }); }
        c.n.alfa = 0; E.pedir();
        donde.forEach(function (z) {
          var pz = t.cosas[k].pieza(), m = PP.medida(pz), e = ancho / m.w, n = add(E.nodo({ pieza: pz, x: z.n.x - m.cx * e, y: z.n.y + VESTIR[k][1] * med.hh * pal.k - m.cy * e, escala: e, z: 6 }));
          A.onda(n, { escala: 0.12 }, { ms: 420, por: true, forma: 'salto' });
        });
      }
      function soltarEn(k, d) {
        if (q.hecho || !d) return false;
        velar(); apagar(); cartas[k].alPosar = null;
        if (esBanco) return banco(k, d);
        var buena = k === cartaBuena(), lugarBien = vale(d, s().destino);
        if (buena && lugarBien) {
          fijar(k, t.cuerpo ? s().destino : d); bien(d);
          if (esJefe) {
            pasosEl.children[paso].className = 'is-hecho'; paso++;
            if (paso >= item.pasos.length) { ganar(item.bien); return true; }
            pasosEl.children[paso].className = 'is-ahora'; texto.textContent = s().voz; nP = 0; q.fallos = 0;
            cara('feliz'); aviso('Good! Next: ' + s().voz, 'bien'); P.vozEn(s().voz);
            return true;
          }
          ganar(item.bien); return true;
        }
        if (esRot) return mal(d, buena ? 'Not that one. Look for the glowing frame.' : 'That says "' + k + '". Try again.');
        return mal(d, lugarBien ? 'The place is right. Try another card.' : 'Not the ' + (item.numeros ? 'place ' + (item.destinos.indexOf(d) + 1) : nombreL(d)) + '. Try again.');
      }
      /* Materiales: en una herramienta se ve qué pasa y el objeto vuelve; en una cesta se decide. */
      function banco(k, d) {
        var c = cartas[k], esHerr = item.herramientas.indexOf(d) >= 0, v = esHerr ? t.O[k][d] : null;
        if (esHerr) {
          if (v === null) return mal(d, 'That tool does not work for this thing.');
          probado[k] = probado[k] || {}; probado[k][d] = true;
          c.alPosar = function () { probar(c, k, d, v); };
          return true;
        }
        if (item.t === 'probar') {
          if (!probado[k] || !probado[k][item.herramienta]) return mal(d, 'Test it first. ' + t.H[item.herramienta][1]);
          if (d !== item.destino) return mal(d, 'Look again: ' + t.res(k, item.herramienta));
          fijar(k, d); bien(d); ganar(item.bien); return true;
        }
        if (k !== item.carta) return mal(d, probado[k] && probado[k][item.herramienta] ? 'Not this one. ' + t.res(k, item.herramienta) : 'Test it first!');
        fijar(k, d); bien(d); ganar(item.bien); return true;
      }
      function probar(c, k, d, v) {
        var f = seg.filter(function (z) { return z.de === c.n; })[0] || {}, pasosA = [], x = t.res(k, d);
        en.bloquear(true); aviso(x, 'bien'); P.vozEn(x); cara('sorprendido');
        function a(h, ms) { return function () { return A.a(c.n, h, { ms: ms || 260 }); }; }
        if (d === 'squeeze') pasosA = v === 'soft' ? [a({ escala: 0.68 }), 160, a({ escala: 1.06 }), a({ escala: 1 })] : [function () { return A.sacudir(c.n, { fuerza: 4 }); }];
        else if (d === 'water') pasosA = v === 'float' ? [a({ y: c.n.y - 22 }), a({ y: c.n.y - 10 }), a({ y: c.n.y - 22 }), a({ y: c.n.y - 14 }), 200] : [a({ y: c.n.y + 52, alfa: 0.72 }, 700), 400];
        else if (d === 'light') pasosA = v === 'see-through' ? [function () { return A.a(f, { alfa: 0.3 }, { ms: 400, alCambiar: function () { E.pedir(); } }); }, 500, function () { return A.a(f, { alfa: 1 }, { ms: 300, alCambiar: function () { E.pedir(); } }); }] : [function () { return A.sacudir(c.n, { fuerza: 3 }); }, 200];
        else pasosA = v === 'magnetic' ? [a({ y: c.n.y - 46 }, 180), function () { return A.sacudir(c.n, { fuerza: 3 }); }, 300] : [a({ y: c.n.y + 16 }), 250];
        if (f.alfa === undefined) f.alfa = 1;
        A.sec(pasosA.concat([350, function () { return A.junto([function () { return A.posar(c.n, c.x, c.y); }, function () { return A.a(c.n, { alfa: 1, escala: 1 }, { ms: 260 }); }]); }]), { de: [] }).luego(function () {
          if (!S.vivo || q.hecho || !c.n.escena) return;
          c.n.x = c.x; c.n.y = c.y; c.n.alfa = 1; c.n.escala = 1; c.n.casa = { x: c.x, y: c.y }; E.pedir();
          en.bloquear(false); cara('curioso'); q.libre = true;
        });
      }
      /* --- Pistas: oír otra vez, qué carta, a dónde --- */
      q.pista = function (n) {
        apagar();
        if (esToque) { if (n >= 3) brillar(item.destino); return n === 1 ? 'Listen again: ' + item.texto : n === 2 ? (/eyes|ears|nose|mouth/.test(item.destino) ? 'Look at the head.' : 'Look at the arms and legs.') : 'Tap the ' + item.destino + '.'; }
        if (esBanco) {
          var sin = !(probado[item.carta] && probado[item.carta][item.herramienta]);
          if (n >= 2) { brillar(item.carta, true); brillar(sin ? item.herramienta : item.destino); }
          return sin ? (n === 1 ? 'First, test it.' : 'Use the ' + item.herramienta + ' with the ' + item.carta + '.') : n === 1 ? t.res(item.carta, item.herramienta) : 'Put it in "' + nombreL(item.destino) + '".';
        }
        var b = cartaBuena();
        if (n >= 2) brillar(b, true);
        if (n >= 3 && !esRot) brillar(s().destino);
        return n === 1 ? 'Listen again: ' + (esRot ? 'look at the glowing frame.' : s().voz || item.texto) : n === 2 ? 'Find ' + (esRot ? 'the word "' + b + '".' : 'the ' + nombreC(b) + '.') : 'Take it to the ' + (esRot ? 'glowing frame.' : item.numeros ? 'place ' + (item.destinos.indexOf(s().destino) + 1) + '.' : nombreL(s().destino) + '.');
      };
      if (esRot) brillar(item.destino, false, true);
      if (item.medio) brillar(esBanco ? item.herramienta : s().destino);

      q.limpiar = function () {
        suelta(); dejar && dejar.call ? dejar() : 0; try { en.destruir(); } catch (e) { /* nada */ }
        Object.keys(cartas).forEach(function (k) { soltar(cartas[k].d); if (cartas[k].n.escena) E.quitar(cartas[k].n); });
        Object.keys(lug).forEach(function (k) { soltar(lug[k].arte); });
        if (pal) pal.t.destruir();
        sueltos.forEach(function (n) { if (n && n.escena) E.quitar(n); });
      };
      q.estado = function () {
        function cj(n) { var c = n.caja(), a = E.aPantalla(c.x, c.y, n.capa), b = E.aPantalla(c.x + c.w, c.y + c.h, n.capa); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }
        return { tipo: item.t, sol: item, paso: paso, probado: probado, puestos: puestos, anim: A.estado(), bloqueada: en.estado().bloqueada, tomada: en.estado().tomada ? en.estado().tomada.id : null,
          cartas: Object.keys(cartas).map(function (k) { return mas(cj(cartas[k].n), { k: k, alfa: cartas[k].n.alfa }); }),
          lugares: Object.keys(lug).map(function (k) { var zs = zonas(k).map(function (z) { return cj(z.n); }); return { k: k, zonas: zs, cx: zs[zs.length - 1].cx, cy: zs[zs.length - 1].cy, w: zs[0].w, h: zs[0].h }; }), brillos: marcoN.length };
      };
      return q;
    }
    montar();
  }

  function finRonda(id, ri) {
    limpiar();
    var t = T[id], ult = ri + 1 >= t.rondas.length, c = el('div', 'ps-fin'), bot = el('div', 'ps-bot'), tb, b;
    c.appendChild(UI.icono('gema', 110));
    c.appendChild(el('p', '', ult ? t.fin : 'You have a new gem!'));
    b = UI.boton({ texto: ult ? 'MAP' : 'NEXT ROUND', icono: ult ? 'casa' : 'flecha', iconoAlFinal: !ult, primario: true, alPulsar: function () { P.sonido('paso'); if (ult) mapa(); else jugar(id, ri + 1, 0); } });
    bot.appendChild(b); if (!ult) bot.appendChild(UI.boton({ texto: 'MAP', icono: 'casa', alPulsar: function () { P.sonido('paso'); mapa(); } }));
    c.appendChild(bot);
    tb = UI.tablero({ contenido: UI.panel({ titulo: 'Round done!', contenido: c }) }); tb.classList.add('ps'); RAIZ.appendChild(tb);
    viva = { pantalla: 'fin', tema: id, limpiar: function () {} };
    P.sonido('gema'); P.vozEn('Round done! ' + (ult ? t.fin : 'You have a new gem!')); b.focus({ preventScroll: true });
  }

  /* ====================== 6. ARRANQUE ====================== */
  window.SAMSAN_CIENCIA = { temas: T, orden: ORDEN, abrir: jugar, mapa: mapa, rondas: rondas, pantalla: function () { return viva ? viva.pantalla : null; },
    estado: function () { return viva && viva.estado ? viva.estado() : null; },
    lugaresMapa: function () { if (!viva || !viva.lugares) return null; return viva.lugares.map(function (q) { var c = q.n.caja(), a = viva.E.aPantalla(c.x, c.y, q.n.capa), b = viva.E.aPantalla(c.x + c.w, c.y + c.h, q.n.capa); return { k: q.id, x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }); } };
  function empezar() {
    P.sonido('paso');
    if (PP.calidad && PP.calidad.vigilar) PP.calidad.vigilar();
    var m = /^#([a-z]+)-r(\d)(?:i(\d+))?$/.exec(window.location.hash || '');
    if (m && T[m[1]] && T[m[1]].rondas[m[2] - 1]) { var n = +(m[3] || 0); jugar(m[1], m[2] - 1, n < T[m[1]].rondas[m[2] - 1].items.length ? n : 0); } else mapa();
  }
  (function inicio() {
    var c = el('div', 'ps-fin'), b = UI.boton({ texto: 'PLAY', icono: 'flecha', iconoAlFinal: true, primario: true, alPulsar: empezar }), tb;
    b.id = 'play';
    c.appendChild(el('p', '', 'Six places to visit. Listen, try and learn.')); c.appendChild(b);
    tb = UI.tablero({ contenido: UI.panel({ titulo: 'Paper Science', contenido: c }) }); tb.classList.add('ps'); RAIZ.appendChild(tb);
  })();
})();
