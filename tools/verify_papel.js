#!/usr/bin/env node
/* ============================================================
   VERIFICACION — MOTOR DE PAPEL (assets/papel/)
   Corre cada tools/papel/prueba_<modulo>.js (lógica en jsdom con un
   Canvas falso que anota lo dibujado) y falla si alguna falla.
   Lo que jsdom no ve (posiciones, zonas de toque, FPS) lo mide en
   Chrome real tools/verify_papel_motor.py. Contrato: docs/motor-papel.md.

   USO:  node tools/verify_papel.js            todas, con sus controles negativos
         PAPEL_SIN_CONTROL=1 node tools/verify_papel.js   todas, sin ellos (Actions, si el push no toca el motor)
         node tools/verify_papel.js escena     solo tools/papel/prueba_escena.js
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const DIR = path.join(__dirname, 'papel');

const pedido = process.argv[2], SIN = !!process.env.PAPEL_SIN_CONTROL;
const env = Object.assign({}, process.env);
if (SIN) ['CARA', 'DIORAMA', 'NUCLEO', 'PARTICULAS', 'PERSONAJE', 'TITERE'].forEach(m => { env[m + '_SIN_CONTROL'] = '1'; });
const pruebas = fs.readdirSync(DIR).filter(f => /^prueba_.+\.js$/.test(f) && (!pedido || f === 'prueba_' + pedido + '.js')).sort();
if (!pruebas.length) { console.error('No hay pruebas' + (pedido ? ' para ' + pedido : '') + ' en tools/papel/.'); process.exit(1); }

let mal = 0;
pruebas.forEach(f => {
  console.log('== ' + f);
  const r = spawnSync(process.execPath, [path.join(DIR, f)].concat(SIN ? ['--sin-control'] : []), { stdio: 'inherit', env });
  if (r.status !== 0) { mal++; console.log('   (salió con código ' + r.status + ')'); }
});
console.log(mal ? '\nMOTOR DE PAPEL: ' + mal + ' de ' + pruebas.length + ' pruebas con fallas.' : '\nMOTOR DE PAPEL: TODO OK — ' + pruebas.length + ' pruebas' + (SIN ? ' (sin controles negativos)' : '') + '.');
process.exit(mal ? 1 : 0);
