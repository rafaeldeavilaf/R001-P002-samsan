#!/usr/bin/env node
/* ============================================================
   REVISION DE CIERRE — RB01 (solo local, fuera de Actions)
   Lo que tools/verify_rb01.js no puede comprobar en Actions:
   - H03.1: las páginas publicadas antes de RB01 siguen idénticas.
     Huellas sha256 tomadas de 609c96c, el último commit de main antes de
     RB01 (otra sesión cambió guías y legal.html encima del inicio 9fe2df2).
     Si otra sesión vuelve a cambiar una página publicada, se actualiza
     su huella aquí con el commit de esa sesión, nunca con el de RB01.
     El 29 nov 2026 la guía Y2 Social Studies (otra línea, no RB01) cambió el
     motor compartido de las guías y legal.html: sus huellas son las de ese commit.
     Vale solo mientras dure RB01: en RB02 esas páginas pueden cambiar
     con razón, por eso este archivo no se llama verify_*.js.
   - H03.4 y H04.3: privado/rb01-resultados.md (ignorado por git) tiene
     los resultados del teléfono del padre y de la gama baja simulada,
     y la elección del mayor.

   USO:  python3 tools/build.py && node tools/revisar_rb01.js
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.dirname(__dirname);

let ok = 0; const fallas = [];
function check(n, c, d) { if (c) { ok++; console.log('  ok   ' + n); } else { fallas.push(n); console.log('  FAIL ' + n + (d ? ' -> ' + d : '')); } }

const HUELLAS = {
  'index.html': '568671dc1eeaf621e19c0085023b760aa535d1cb0f068a21802c280e7ade1729',
  'legal.html': '1e8419f146d9626e7aafbae0300e06ee55ec21e723a8391a761bea5351352894',
  'guia-y2-english.html': 'ab65579cd59f012ff8e0e24b290e1ca9f52e7c9a1e0361b8372e04bc6baa17e9',
  'guia-y2-english-v2.html': '3d68381dd55ae461669012040a0fecd3b7d3b61debba212e695a62d962d06cc3',
  'guia-y2-english-v3.html': '5ba335e652843972c4d04d1261bf1b09c971bb299a87048b65e454cd806cbe91',
  'guia-y2-english-aprende.html': 'eaba30efc4968433c10f08a9fae965766da1269204d0f166f83752032b31b65f',
  'guia-y6-english.html': '1d404db27c67cae0bb04ee0edc8441bbdac3f40a5a94c94a2df6e714889f1b6b',
  'guia-y6-english-v2.html': 'b132991b7568af19c3c78ee581058aa4ab26997cb042f3aad129d5e82775a631',
  'maths-y2-repaso-juegos.html': '19d529c80ba4d492b72ab182889bfe69ff50fcbf45ef2f738628c46e49de6c08'
};

console.log('H03.1 · páginas publicadas de antes');
Object.keys(HUELLAS).forEach(f => {
  const ruta = path.join(ROOT, f);
  const h = fs.existsSync(ruta) ? crypto.createHash('sha256').update(fs.readFileSync(ruta)).digest('hex') : 'no existe';
  check(f + ' sin cambios', h === HUELLAS[f], h.slice(0, 12));
});
/* Páginas nuevas que publicó otra sesión durante RB01. No cuentan como
   páginas de RB01. Cada una va con el commit que la trajo; nunca se agrega
   aquí una página hecha por RB01. */
const AJENAS = {
  'guia-y6-espanol.html': '6ffd8e1, Year 6 Español (PR #1, fusionado en origin/main)',
  'guia-y2-social.html': 'Y2 Social Studies (29 nov 2026, guía para el examen)',
  'guia-y6-social.html': 'Y6 Estudios Sociales (29 nov 2026, guía para el examen)'
};
const raiz = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
const nuevas = raiz.filter(f => !HUELLAS[f] && !AJENAS[f]);
check('la única página nueva de la raíz es maths-estilos-rendimiento.html', nuevas.join(',') === 'maths-estilos-rendimiento.html', nuevas.join(', '));

console.log('H03.4 y H04.3 · resultados anotados');
const res = path.join(ROOT, 'privado', 'rb01-resultados.md');
if (!fs.existsSync(res)) {
  check('privado/rb01-resultados.md existe', false, 'falta: llénalo con lo que dicte Rafael');
} else {
  const t = fs.readFileSync(res, 'utf8');
  const valor = etiqueta => { const m = t.match(new RegExp('^-\\s*' + etiqueta + ':[ \\t]*(.*)$', 'mi')); return m ? m[1].trim() : ''; };
  const lleno = v => v && !/_{3,}|pendiente/i.test(v);
  /* H03.4 cambió el 24 nov 2026: se compartirá con otras familias, así que se mide contra
     el teléfono del padre (techo) y una gama baja simulada (piso). Un equipo viejo real es opcional. */
  ['Padre · teléfono', 'Padre · Canvas', 'Padre · CSS 3D',
    'Gama baja simulada · Canvas', 'Gama baja simulada · CSS 3D'].forEach(e => check('H03.4 ' + e, lleno(valor(e)), valor(e) || 'vacío'));
  check('H04.3 elección del jugador mayor', lleno(valor('Elección del jugador mayor')), valor('Elección del jugador mayor') || 'vacío');
  check('H04.3 comentario del jugador mayor', lleno(valor('Comentario del jugador mayor')), valor('Comentario del jugador mayor') || 'vacío');
  check('privado/ está ignorado por git', /^privado\/\s*$/m.test(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8')));
}

console.log(fallas.length ? '\nFALTAN ' + fallas.length + ' (ok ' + ok + ').' : '\nTODO OK — RB01 lista para cerrar (' + ok + ').');
process.exit(fallas.length ? 1 : 0);
