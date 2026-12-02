/* Pruebas de assets/papel/reloj.js y del banco (tools/papel/banco.js). */
'use strict';
const banco = require('./banco');
const t = banco.informe('reloj');

const b = banco.cargar(['papel.js', 'reloj.js']);
const PP = b.PP, R = PP.reloj;
t.ok(b.errores.length === 0, 'carga sin errores', b.errores);
t.ok(!!R && typeof R.alCuadro === 'function', 'PP.reloj existe');
t.igual(PP.ajustes.dprMax, 3, 'PP.ajustes trae dprMax 3');
t.igual(PP.dpr(), 2, 'PP.dpr() usa el del aparato');
PP.ajustes.dprMax = 1; t.igual(PP.dpr(), 1, 'PP.dpr() respeta dprMax'); PP.ajustes.dprMax = 3;

/* Orden: anim antes que lógica antes que escena, aunque se suscriban al revés. */
const orden = [];
R.alCuadro(() => { orden.push('escena'); }, R.ORDEN.escena);
R.alCuadro(() => { orden.push('logica'); });
const quitarAnim = R.alCuadro(() => { orden.push('anim'); }, R.ORDEN.anim);
t.igual(R.avanzar(16.67), 1, 'avanzar un cuadro corre un cuadro');
t.igual(orden, ['anim', 'logica', 'escena'], 'los suscritos corren por orden');

/* dt y ahora en milisegundos; avanzar reparte en cuadros de 16,67. */
let suma = 0, cuadros = 0, ultimo = 0;
const medir = (dt, ahora) => { suma += dt; cuadros++; ultimo = ahora; };
R.alCuadro(medir);
const a0 = R.ahora();
t.igual(R.avanzar(100), 6, '100 ms son 6 cuadros');
t.cerca(suma, 100, 'la suma de dt es el tiempo avanzado', 0.01);
t.cerca(ultimo - a0, 100, 'ahora avanza lo mismo', 0.01);
R.quitar(medir);
const antes = cuadros; R.avanzar(50);
t.igual(cuadros, antes, 'quitar deja de llamar');
quitarAnim(); orden.length = 0; R.avanzar(16.67);
t.igual(orden, ['logica', 'escena'], 'la función que devuelve alCuadro la quita');

/* Un error en un suscrito no tumba a los demás. */
let vivo = 0;
const ruido = b.w.console.error; b.w.console.error = () => {};
R.alCuadro(() => { throw new Error('a propósito'); }, 1);
R.alCuadro(() => { vivo++; });
R.avanzar(16.67);
b.w.console.error = ruido;
t.igual(vivo, 1, 'un suscrito que falla no corta el cuadro');

/* El Canvas falso anota los dibujos con su matriz. */
const c = b.doc.createElement('canvas'); c.width = 200; c.height = 100;
const g = c.getContext('2d');
const pieza = PP.pieza({ forma: PP.formas.rect(40, 20), color: '#E07A3F', altura: 2 });
t.ok(!!pieza && !!pieza.lienzo, 'PP.pieza dibuja con el Canvas falso');
g.save(); g.translate(50, 30); g.scale(2, 2); PP.dibujar(g, pieza, 10, 5); g.restore();
const d = banco.dibujos(c);
t.igual(d.length, 1, 'se anota un drawImage');
const p0 = banco.punto(d[0], d[0].x + pieza.ox, d[0].y + pieza.oy);
t.cerca(p0[0], 70, 'el origen de la pieza cae en x = 50 + 2·10'); t.cerca(p0[1], 40, 'y en y = 30 + 2·5');
banco.borrar(c); t.igual(banco.dibujos(c).length, 0, 'borrar olvida lo anotado');

/* Sin Canvas, nada revienta. */
const s = banco.cargar(['papel.js', 'reloj.js'], { sinCanvas: true });
t.ok(s.errores.length === 0 && s.PP.pieza({ forma: s.PP.formas.rect(10, 10), color: '#fff' }) === null, 'sin Canvas, pieza() devuelve null y no hay errores', s.errores);

b.cerrar(); s.cerrar();
t.fin();
