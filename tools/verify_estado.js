#!/usr/bin/env node
/* ============================================================
   NADA VIVO OFRECE LO YA DECIDIDO
   El 2 dic 2026 se propuso elegir un estilo que llevaba días escogido, porque
   la ficha lo seguía pidiendo. Esta prueba mira lo que se lee para decidir:
   - docs/decisiones-vigentes.md abre con «## 0. Hoy», de 30 líneas o menos;
   - ningún término viejo de su tabla «Cerrado» aparece en los documentos
     vigentes de docs/, CLAUDE.md, la skill nuevo-tema, ni en las historias
     sin cerrar de lylo/proyecto.yml;
   - la rebanada abierta de la ficha está nombrada en §0.
   Se salta: una línea que diga «heredad» (heredado, heredada), y una historia
   nombrada en «Por corregir en la ficha» (la contradicción está declarada).
   Solo busca términos, no ideas: la regla de CLAUDE.md sigue haciendo falta.

   USO:  node tools/verify_estado.js                 con su control negativo
         ESTADO_RAIZ=<carpeta> node tools/verify_estado.js   otra copia del repo, sin control
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);

function leerDe(raiz) { return (...p) => { try { return fs.readFileSync(path.join(raiz, ...p), 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } }; }

/* Devuelve la lista de fallas. leer(...ruta) da el texto o null; docs, los nombres de docs/*.md. */
function revisar(leer, docs) {
  const fallas = [], mal = x => fallas.push(x);
  const dv = leer('docs', 'decisiones-vigentes.md') || '';
  const m = dv.match(/^## 0\. Hoy\n([\s\S]*?)(?=^## )/m);
  if (!m) { mal('docs/decisiones-vigentes.md no tiene «## 0. Hoy»'); return fallas; }
  const hoy = m[1], n = hoy.replace(/\s+$/, '').split('\n').length;
  if (n > 30) mal('§0 Hoy pasa de 30 líneas (' + n + ')');
  ['**Abierto.**', '**Sigue.**', '**Por corregir en la ficha.**', '**En pausa.**'].forEach(q => { if (!hoy.includes(q)) mal('§0 Hoy no tiene ' + q); });
  const terminos = [];
  hoy.split('\n').filter(x => /^\|/.test(x)).forEach(x => { const c = x.split('|').slice(1, -1); if (c.length === 3) (c[2].match(/`[^`]+`/g) || []).forEach(t => terminos.push(t.slice(1, -1).toLowerCase())); });
  if (terminos.length < 5) mal('§0 Hoy: la tabla «Cerrado» no declara términos viejos');
  const mirar = (texto, donde) => texto.split('\n').forEach((x, i) => {
    const b = x.toLowerCase();
    if (b.includes('heredad')) return;
    terminos.forEach(t => { if (b.includes(t)) mal(donde + ':' + (i + 1) + ' ofrece algo cerrado («' + t + '»)'); });
  });
  docs.forEach(f => {
    const t = leer('docs', f);
    /* licencias.md nombra las herramientas de lo publicado: es su trabajo. */
    if (t === null || f === 'licencias.md' || !/^estado:\s*vigente/m.test(t.split('\n').slice(0, 5).join('\n'))) return;
    mirar(f === 'decisiones-vigentes.md' ? dv.replace(hoy, hoy.replace(/[^\n]/g, '')) : t, 'docs/' + f);
  });
  [['CLAUDE.md'], ['.claude', 'skills', 'nuevo-tema', 'SKILL.md']].forEach(p => { const t = leer(...p); if (t === null) mal('falta ' + p.join('/')); else mirar(t, p.join('/')); });

  const ficha = leer('lylo', 'proyecto.yml');
  if (ficha !== null) {
    const bloque = (clave) => { const r = ficha.match(new RegExp('^' + clave + ':\\n([\\s\\S]*?)(?=^[a-z_]+:|(?![\\s\\S]))', 'm')); return r ? r[1] : ''; };
    const partir = t => t.split(/^(?=- )/m).filter(x => x.trim());
    const cerradas = {};
    partir(bloque('rebanadas')).forEach(r => {
      const id = (r.match(/id: (RB\d+)/) || [])[1], cerrada = /^ {2}etapa: cerrada/m.test(r);
      if (!id) return;
      if (cerrada) (r.match(/^ {2}- (H\d+)/gm) || []).forEach(h => { cerradas[h.trim().slice(2)] = true; });
      else if (!hoy.includes(id)) mal('lylo/proyecto.yml: la rebanada abierta ' + id + ' no está en §0 Hoy');
    });
    const declaradas = (hoy.match(/\*\*Por corregir en la ficha\.\*\*.*/) || [''])[0];
    partir(bloque('historias')).forEach(h => {
      const id = (h.match(/id: (H\d+)/) || [])[1];
      if (!id || cerradas[id] || declaradas.includes('`' + id + '`')) return;
      mirar(h, 'lylo/proyecto.yml ' + id);
    });
  }
  return fallas;
}

const raiz = process.env.ESTADO_RAIZ ? path.resolve(process.env.ESTADO_RAIZ) : ROOT;
const leer = leerDe(raiz), docs = fs.readdirSync(path.join(raiz, 'docs')).filter(f => f.endsWith('.md'));
const fallas = revisar(leer, docs);
fallas.forEach(f => console.log('  FALLA ' + f));
let mal = fallas.length;

if (!mal && raiz === ROOT) {
  /* Control negativo: cada copia rota debe ser rechazada. */
  const con = (ruta, fn) => (...p) => { const t = leer(...p); return p.join('/') === ruta ? fn(t) : t; };
  const DV = 'docs/decisiones-vigentes.md', FI = 'lylo/proyecto.yml';
  const ROTAS = [
    ['sin §0', con(DV, t => t.replace('## 0. Hoy', '## 0. Ayer'))],
    ['§0 muy largo', con(DV, t => t.replace('**Sigue.**', 'x\n'.repeat(30) + '**Sigue.**'))],
    ['sin términos', con(DV, t => t.replace(/^(\|[^|]*\|[^|]*\|)[^|]*\|$/gm, '$1 — |'))],
    ['sin «Sigue»', con(DV, t => t.replace('**Sigue.**', 'Sigue.'))],
    ['un documento vuelve al estilo viejo', con('docs/direccion-grafica.md', t => t + '\nPixel art moderno, no retro.\n')],
    ['decisiones vuelve a la etapa vieja', con(DV, t => t + '\nEtapa en curso: 2.\n')],
    ['CLAUDE.md vuelve a ofrecer fotogramas', con('CLAUDE.md', t => t + '\nMostrar los tres fotogramas.\n')],
    ['la skill vuelve a PixelLab', con('.claude/skills/nuevo-tema/SKILL.md', t => t + '\nGenera la pieza en PixelLab.\n')],
    ['una historia abierta pide elegir', con(FI, t => t.replace(/^historias:\n/m, "historias:\n- id: H99\n  historia: Como jugador, quiero elegir estilo entre tres fotogramas.\n"))],
    ['la contradicción deja de declararse', con(DV, t => t.replace(/\*\*Por corregir en la ficha\.\*\*.*/, '**Por corregir en la ficha.** Nada.')), () => /^- id: H04/m.test(leer('lylo', 'proyecto.yml') || '') && !/etapa: cerrada/.test(leer('lylo', 'proyecto.yml'))],
    ['una rebanada abierta que §0 no nombra', con(FI, t => t.replace(/^rebanadas:\n/m, 'rebanadas:\n- id: RB77\n  nombre: Otra\n  etapa: construccion\n'))]
  ].filter(r => !r[2] || r[2]());
  let rech = 0;
  ROTAS.forEach(([q, l]) => { const f = revisar(l, docs); if (f.length) { rech++; console.log('  rechazada «' + q + '»: ' + f[0]); } else { mal++; console.log('  FALLA control «' + q + '»: la copia rota pasó'); } });
  console.log('control negativo: ' + rech + ' de ' + ROTAS.length + ' copias rotas rechazadas');
}
console.log(mal ? 'FALLAS ' + mal + ' · estado' : 'TODO OK · nada vivo ofrece lo ya decidido');
process.exit(mal ? 1 : 0);
