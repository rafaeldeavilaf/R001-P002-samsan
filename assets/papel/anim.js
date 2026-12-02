/* ============================================================
   SAMSAN — ANIMACIÓN DEL MOTOR DE PAPEL (assets/papel/anim.js)
   Lo que hace que el papel se sienta papel: levantar, posar con un
   rebote corto, sacudir el «no» sin castigo, voltear una carta.
   Contrato en docs/motor-papel.md, sección 3.4.

   INTERPOLAR
     var m = PP.anim.a(nodo, { x: 300, y: 120 }, { ms: 240, curva: 'sale', retraso: 0,
                                                    alCambiar: function (obj, p) {}, alTerminar: function (obj) {} });
     m.activa            true mientras corre
     m.completa          al acabar: true si llegó al final, false si la cortaron
     m.parar()           la deja donde va; no dispara alTerminar
     m.parar(true)       salta al final y dispara alCambiar y alTerminar
     m.luego(fn)         fn(completa) cuando deja de estar activa por lo que sea: llegó (true),
                         o la pararon o reemplazaron (false). Si ya acabó, fn corre de una vez.
   - Por defecto: 240 ms, curva 'sale'. ms 0 termina en el cuadro siguiente.
   - Una animación nueva sobre la misma propiedad del mismo objeto le quita esa propiedad a la
     anterior. Si la anterior se queda sin propiedades, se corta: NO dispara alTerminar y sus
     luego reciben false. Si le quedan otras, sigue con esas y sí termina.
   - Una propiedad que el objeto no tiene (undefined) se crea con su valor neutro (1 para escala,
     escalaX, escalaY, alfa y zoom; 0 para las demás). Si tiene algo que no es un número, se ignora.
   - Tras cada cambio se llama a obj.escena.pedir() si existe.
   - Un objeto que pierde su escena (obj.escena queda vacío, o su escena trae destruida === true)
     o trae quitado === true salta al final.
   - Una curva o una forma propia que lanza error corta solo esa animación; si devuelve algo que
     no es un número, ese cuadro va con la curva lineal (o sin vaivén, en una onda).

   JUNTAR Y ENCADENAR (todo devuelve el mismo manejador)
     PP.anim.sec([paso, paso, ...])    uno tras otro
     PP.anim.junto([paso, paso, ...])  todos a la vez; acaba cuando acaban todos
     PP.anim.espera(ms)                una pausa (dura lo mismo con movimiento reducido: no es movimiento;
                                       espera(ms, { salta: true }) sí se salta)
     PP.anim.pararTodo(obj, alFinal)   corta todo lo de ese objeto, también sus secuencias; sin objeto, todo.
                                       Con alFinal lleva cada cosa a su final, en orden, y no deja nada vivo.
   Un paso es: una función que arranca algo y devuelve su manejador (lo más cómodo:
   function () { return PP.anim.posar(n, 100, 80); }), una función que no devuelve nada (paso
   instantáneo), un número (espera de esos ms), un manejador ya creado (ya está corriendo; solo
   se espera) o un arreglo (dentro de sec, un junto; dentro de junto, una sec).
   Si un paso de una sec se corta, la sec se corta ahí y no sigue: así una pieza que el niño
   vuelve a tomar no sale volando por un paso viejo. No pongas bucles dentro de una sec.

   DE QUIÉN ES UNA SEC. Una sec recuerda los objetos que han movido sus pasos. Si hasta ahora solo
   ha movido a uno, es de ese objeto: pararTodo(obj) y levantar(obj) la cortan aunque esté en una
   espera o entre dos pasos. Si ha movido a varios no es de nadie (cortarle un paso la corta igual).
   Para decirlo a mano:  PP.anim.sec(pasos, { de: nodo })   o { de: [a, b] }   o { de: [] } (de nadie).
   junto acepta lo mismo, y vale para las sec que tenga dentro. Una sec nunca se corta a sí misma:
   un paso suyo puede llamar a levantar o a pararTodo.

   ONDAS (lo que usan los gestos)
     PP.anim.onda(obj, { x: 9 }, { ms, forma, por, bucle, retraso, vueltas, fase, cede, alMedio, alCambiar, alTerminar })
   Un vaivén montado encima del valor base: valor = base + amplitud · forma(p), o base · (1 + amplitud ·
   forma(p)) con por: true. Al acabar o al pararla, la propiedad queda EXACTAMENTE en su base. Si
   otro cambia la propiedad mientras tanto (una animación, el arrastre), eso pasa a ser la base.
   Una onda nueva sobre la misma propiedad reemplaza a la onda anterior (un bucle también). Con
   retraso, la reemplaza cuando arranca, no antes. Con cede: true no reemplaza a un bucle, a un latir
   con vueltas ni a una onda de más amplitud: se queda sin esa propiedad (así van los adornos de los gestos).
   Formas: temblor, asienta, salto, entrada, ida, pliegue y latidos (finitas; temblor y latidos usan
   vueltas, 3 si no se da) y pulso y seno (bucles).
   Las ondas no reemplazan a las animaciones de PP.anim.a ni al revés: se suman.
     PP.anim.base(obj, 'x')   el valor de la propiedad sin la onda que tenga encima. Úsalo para leer
                              dónde está una pieza que se sacude o flota (obj.x trae el vaivén puesto).

   GESTOS sobre un nodo (x, y, angulo, escala, escalaX, escalaY, alfa, elev, casa, escena)
     levantar(n)  posar(n, x, y)  volver(n)  sacudir(n)  pop(n)  salir(n)  voltear(n, alMedio)
     latir(n)  flotar(n, o)       bucles: se paran con su parar() y dejan el nodo en su base
     latir(n, { vueltas: k })     late k veces (k redondeado, 1 o más) y termina: avisa con alTerminar y
                                  luego(true) y el reloj se vuelve a dormir. o.ms es lo que dura cada latido
                                  (900). Sin vueltas, o con algo que no es un número mayor que 0, es el bucle
                                  de siempre. Como el bucle, no lo pisan los adornos de otros gestos (las ondas
                                  con cede) y salir() lo corta. Con menos movimiento no se ve y avisa en el
                                  cuadro siguiente.
   Todos aceptan un último { ms, alTerminar } y devuelven un manejador.
   - El resultado de un gesto lo decide su parte principal (levantar: elev; posar: x, y y elev;
     pop y salir: alfa; voltear: escalaX; sacudir: x). El respingo, el asiento y el arco son adornos:
     si otro gesto los pisa, el gesto termina bien igual. Si le cortan la parte principal, el gesto
     acaba ahí con false y se lleva sus adornos.
   - levantar(n) es «el niño tomó la pieza»: corta las secuencias de n, lo que la llevaba volando
     (x, y) y las sacudidas, y sube desde la altura que se ve. No para latir ni flotar.
   - elev se queda entre 0 y 1.

   MOVIMIENTO REDUCIDO (PP.ajustes.movimiento === false): todo salta al final en el cuadro
   siguiente, con alCambiar, alMedio, alTerminar y luego en el orden en que habrían llegado con
   movimiento (primero lo que acababa antes); los bucles no arrancan (devuelven un manejador ya
   parado).

   Una sola suscripción a PP.reloj (ORDEN.anim), que duerme cuando no hay nada. En cada cuadro no
   se crea memoria: las animaciones son registros que se reutilizan.
   ============================================================ */
(function () {
  'use strict';
  var PP = window.SAMSAN_PAPEL;
  if (!PP) return;
  var A = PP.anim = {};
  var INTERP = 0, ONDA = 1, ESPERA = 2;
  var RONDAS = 16;            /* eslabones de una cadena de ms 0 que caben en un mismo cuadro */
  var RESERVA_MAX = 256;
  var FONDO = 32;             /* tope al subir por grupos anidados */
  var NEUTRO = { escala: 1, escalaX: 1, escalaY: 1, alfa: 1, zoom: 1 };
  var DOS_PI = Math.PI * 2;
  var tiene = Object.prototype.hasOwnProperty;
  var vivas = [], reserva = [], secs = [], suscrito = false, enCuadro = false, sinReloj = false, serie = 0;
  var enPaso = null;          /* la sec o el junto que está arrancando un paso ahora mismo */
  var ronda = 0;              /* ronda del cuadro en curso (0: lo que ya existía al empezar) */
  var tvirt = 0, genAct = 0;  /* movimiento reducido: reloj de mentira y eslabón del registro que se resuelve */

  /* ---------- Curvas: de 0 a 1, con f(0) = 0 y f(1) = 1 ---------- */
  var C = A.curvas = {
    lineal: function (t) { return t; },
    suave: function (t) { var u; if (t < 0.5) return 4 * t * t * t; u = -2 * t + 2; return 1 - u * u * u / 2; },
    entra: function (t) { return t * t * t; },
    sale: function (t) { var u = 1 - t; return 1 - u * u * u; },
    /* Cae y rebota tres veces, cada vez menos. */
    rebote: function (t) {
      var n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; }
      if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; }
      t -= 2.625 / d; return n * t * t + 0.984375;
    },
    /* Llega, se pasa y vibra hasta quedarse. */
    elastico: function (t) {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (DOS_PI / 3)) + 1;
    },
    /* Papel: una pasada corta (6 %) y asienta. */
    papel: function (t) { var u = t - 1; return 1 + 2.3 * u * u * u + 1.3 * u * u; }
  };

  /* ---------- Formas de onda: f(p, registro). Las finitas empiezan o acaban en 0; los bucles tienen periodo 1 ---------- */
  var F = A.formas = {
    /* Tiembla a los lados, cada vez menos (el «no»). */
    temblor: function (p, r) { return Math.sin(DOS_PI * (r ? r.vueltas : 3) * p) * (1 - p); },
    /* Se aplasta al caer y asienta con una pasada mínima. */
    asienta: function (p) { var u = 1 - p; return -Math.sin(DOS_PI * p) * u * u; },
    /* Sube y vuelve. */
    salto: function (p) { return Math.sin(Math.PI * p); },
    /* Entra desde -1 hasta 0, pasándose un poco (aparecer). */
    entrada: function (p) { var u = p - 1; return 3.2 * u * u * u + 2.2 * u * u; },
    /* Se va de 0 a 1 acelerando (desaparecer). */
    ida: function (p) { return p * p * p; },
    /* Se cierra hasta -1 a la mitad y vuelve a abrir (voltear). */
    pliegue: function (p) { return Math.abs(Math.cos(Math.PI * p)) - 1; },
    /* Bucle: late de 0 a 1 y vuelve. */
    pulso: function (p) { return (1 - Math.cos(DOS_PI * p)) / 2; },
    /* Finita: late r.vueltas veces de 0 a 1 y acaba en 0 (latir con vueltas). */
    latidos: function (p, r) { return (1 - Math.cos(DOS_PI * (r ? r.vueltas : 3) * p)) / 2; },
    /* Bucle: vaivén, que arranca de a poco para no dar un salto. */
    seno: function (p, r) { return Math.sin(DOS_PI * p + (r ? r.fase : 0)) * (p < 0.25 ? p * 4 : 1); }
  };

  /* ---------- Ayudas ---------- */
  function reducido() { return !!PP.ajustes && PP.ajustes.movimiento === false; }
  function esNum(v) { return typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity; }
  function tiempo(v, defecto) { return esNum(v) ? (v < 0 ? 0 : v) : defecto; }
  function funcion(f) { return typeof f === 'function' ? f : null; }
  function limitar(v, a, b) { return v < a ? a : v > b ? b : v; }
  /* Por nombre solo valen las propias de la tabla (no 'toString' ni 'constructor'). */
  function curvaDe(c) { return typeof c === 'function' ? c : (typeof c === 'string' && tiene.call(C, c) && typeof C[c] === 'function' ? C[c] : C.sale); }
  function formaDe(f) { return typeof f === 'function' ? f : (typeof f === 'string' && tiene.call(F, f) && typeof F[f] === 'function' ? F[f] : F.temblor); }
  /* Las curvas y formas de fábrica no fallan y van directas; las demás pasan por valor(), que las vigila. */
  var FABRICA = [C.lineal, C.suave, C.entra, C.sale, C.rebote, C.elastico, C.papel,
                 F.temblor, F.asienta, F.salto, F.entrada, F.ida, F.pliegue, F.pulso, F.seno, F.latidos];
  function deFabrica(f) { return FABRICA.indexOf(f) >= 0; }
  function avisar(e) { if (window.console && console.error) console.error(e); }
  /* Un aviso que falla no tumba a los demás ni deja el cuadro a medias. */
  function llamar(fn, a, b) {
    try { return fn(a, b); } catch (e) { avisar(e); }
    return undefined;
  }
  function pedirEscena(obj) {
    var e = obj && obj.escena;
    if (e && typeof e.pedir === 'function') e.pedir();
  }
  /* ¿Se puede animar obj[k]? Si no existe, se crea con su valor neutro. */
  function preparar(obj, k) {
    if (obj[k] === undefined) { obj[k] = NEUTRO[k] === undefined ? 0 : NEUTRO[k]; return true; }
    return esNum(obj[k]);
  }
  /* Un nodo que ya no está en ninguna escena (o cuya escena se destruyó). */
  function fuera(obj) {
    var e;
    if (obj.quitado === true) return true;
    if (!('escena' in obj)) return false;
    e = obj.escena;
    return !e || e.destruida === true;
  }

  /* ---------- Manejador: lo que devuelve todo ---------- */
  function Manejador() {
    this.activa = true; this.completa = false;
    this._r = null; this._l = null; this._g = null;
    this._p = null;        /* el grupo que lo contiene */
    this._o = null;        /* grupos: los objetos que han tocado sus pasos */
    this._de = null;       /* grupos: sus dueños dichos a mano */
    this._a = null;        /* sec: el paso en curso */
  }
  Manejador.prototype.parar = function (alFinal) {
    if (!this.activa) return this;
    if (this._r) cortar(this._r, alFinal === true);
    else if (this._g) this._g(this, alFinal === true);
    else acabar(this, alFinal === true);
    return this;
  };
  Manejador.prototype.luego = function (fn) {
    if (typeof fn !== 'function') return this;
    if (!this.activa) { llamar(fn, this.completa); return this; }
    if (!this._l) this._l = fn;
    else if (typeof this._l === 'function') this._l = [this._l, fn];
    else this._l.push(fn);
    return this;
  };
  function acabar(m, completa) {
    var l, i;
    if (!m || !m.activa) return;
    m.activa = false; m.completa = completa; m._r = null; m._a = null;
    l = m._l; m._l = null;
    if (!l) return;
    if (typeof l === 'function') llamar(l, completa);
    else for (i = 0; i < l.length; i++) llamar(l[i], completa);
  }
  function muerto() { var m = new Manejador(); m.activa = false; return m; }

  /* ---------- De quién es cada grupo ---------- */
  /* Un paso de g tocó a obj: lo anota g y los grupos que lo contienen. */
  function anotar(g, obj) {
    var c = 0;
    while (g && c++ < FONDO) {
      if (!g._o) g._o = [obj];
      else if (g._o.indexOf(obj) < 0) g._o.push(obj);
      g = g._p;
    }
  }
  /* h pasa a ser parte de g: g anota lo que h mueve y lo que mueva después. */
  function adoptar(g, h) {
    var o, i;
    if (h === g) return;
    if (h._r) { if (h._r.obj) anotar(g, h._r.obj); return; }
    o = h._o;
    if (o) for (i = 0; i < o.length; i++) anotar(g, o[i]);
    if (!h._p && h.activa) h._p = g;
  }
  function duenos(o) {
    var d = o ? o.de : undefined;
    if (d === undefined || d === null) return null;
    return Object.prototype.toString.call(d) === '[object Array]' ? d.slice() : [d];
  }
  /* ¿La sec g es de n? Manda el dueño dicho a mano más cercano; si no hay, lo es si solo ha movido a n. */
  function esDe(g, n) {
    var p = g, c = 0;
    while (p && c++ < FONDO) { if (p._de) return p._de.indexOf(n) >= 0; p = p._p; }
    return !!g._o && g._o.length === 1 && g._o[0] === n;
  }
  /* ¿g es la sec que está arrancando un paso ahora, o una que la contiene? */
  function enCadena(g) {
    var p = enPaso, c = 0;
    while (p && c++ < FONDO) { if (p === g) return true; p = p._p; }
    return false;
  }
  /* ¿h solo mueve a n (o a nadie, como una espera)? */
  function soloDe(h, n) {
    var o, i;
    if (h._r) return !h._r.obj || h._r.obj === n;
    o = h._o;
    if (o) for (i = 0; i < o.length; i++) if (o[i] !== n) return false;
    return true;
  }
  /* Corta las sec de n (sin n: todas), menos la que está llamando. Devuelve cuántas. */
  function cortarSecs(n, alFinal) {
    var k = secs.length, c = 0, i, g, h;
    for (i = 0; i < k; i++) {
      g = secs[i];
      if (!g.activa || enCadena(g) || (n !== undefined && !esDe(g, n))) continue;
      c++;
      if (alFinal) { g.parar(true); continue; }
      h = g._a; g._a = null;
      acabar(g, false);
      /* Su paso en curso se para si es solo de n; lo de otros objetos acaba por su cuenta. */
      if (h && h.activa && (n === undefined || soloDe(h, n))) h.parar();
    }
    return c;
  }

  /* ---------- Registros: una animación, una onda o una espera. Se reutilizan ---------- */
  function tomar(tipo, obj) {
    var r = reserva.length ? reserva.pop() : { k: [], d: [], h: [], u: [] };
    r.tipo = tipo; r.obj = obj || null; r.n = 0;
    r.t = 0; r.ms = 0; r.retraso = 0;
    r.curva = null; r.forma = null; r.por = false; r.bucle = false; r.salta = false; r.inic = false; r.cede = false; r.segura = true; r.firme = false;
    r.fase = 0; r.vueltas = 3; r.f = 0;
    r.alCambiar = null; r.alTerminar = null; r.alMedio = null;
    r.conEscena = !!(obj && obj.escena);
    r.viva = true; r.pend = enCuadro; r.dtp = 0;       /* si nace dentro de un cuadro, su primer paso es de 0 ms */
    r.nv = enCuadro ? tvirt : 0; r.gen = enCuadro ? genAct : 0;
    r.m = new Manejador(); r.m._r = r;
    if (enPaso && obj) anotar(enPaso, obj);
    vivas.push(r);
    return r;
  }
  function soltar(r) {
    r.obj = null; r.m = null; r.curva = null; r.forma = null;
    r.alCambiar = null; r.alTerminar = null; r.alMedio = null;
    r.n = 0; r.k.length = 0; r.d.length = 0; r.h.length = 0; r.u.length = 0;
    if (reserva.length < RESERVA_MAX) reserva.push(r);
  }
  function quitarClave(r, i) {
    var j = --r.n;
    r.k[i] = r.k[j]; r.d[i] = r.d[j]; r.h[i] = r.h[j]; r.u[i] = r.u[j];
  }
  /* Le quita obj[k] a los registros de ese tipo que lo estén moviendo (menos a `nuevo`).
     Una onda que aún espera su retraso no se toca: todavía no mueve nada. */
  function reemplazar(obj, k, tipo, nuevo) {
    var n = vivas.length, i, j, r;
    for (i = 0; i < n; i++) {
      r = vivas[i];
      if (!r.viva || r === nuevo || r.tipo !== tipo || r.obj !== obj) continue;
      if (tipo === ONDA && !r.inic) continue;
      for (j = 0; j < r.n; j++) {
        if (r.k[j] !== k) continue;
        if (tipo === ONDA && obj[k] === r.u[j]) obj[k] = r.d[j];      /* la onda vieja devuelve su base */
        quitarClave(r, j);
        if (r.n === 0) terminar(r, false);
        break;
      }
    }
  }
  /* Quita obj[k] de las ondas que no son bucle. Con `absorbe`, el valor que se ve pasa a ser la base (sin salto). */
  function quitarOndas(obj, k, absorbe) {
    var n = vivas.length, i, j, r;
    for (i = 0; i < n; i++) {
      r = vivas[i];
      if (!r.viva || r.tipo !== ONDA || r.bucle || r.obj !== obj) continue;
      for (j = 0; j < r.n; j++) {
        if (r.k[j] !== k) continue;
        if (!absorbe && obj[k] === r.u[j]) obj[k] = r.d[j];
        quitarClave(r, j);
        if (r.n === 0) terminar(r, false);
        break;
      }
    }
  }
  /* ¿obj[k] ya tiene encima un bucle, un latido finito (firme) o una onda de más amplitud? (lo que respeta una onda con cede) */
  function ocupada(obj, k, amp, yo) {
    var n = vivas.length, i, j, r, a;
    if (amp < 0) amp = -amp;
    for (i = 0; i < n; i++) {
      r = vivas[i];
      if (!r.viva || r === yo || r.tipo !== ONDA || r.obj !== obj || !r.inic) continue;
      for (j = 0; j < r.n; j++) {
        if (r.k[j] !== k) continue;
        a = r.h[j] < 0 ? -r.h[j] : r.h[j];
        if (r.bucle || r.firme || a > amp) return true;
      }
    }
    return false;
  }
  /* Una onda toma sus propiedades: al crearla o, si tiene retraso, cuando arranca. */
  function ocupar(r) {
    var obj = r.obj, n0 = r.n, i, k;
    r.inic = true;
    for (i = r.n - 1; i >= 0 && r.viva; i--) {
      k = r.k[i];
      if (r.cede && ocupada(obj, k, r.h[i], r)) { quitarClave(r, i); continue; }
      reemplazar(obj, k, ONDA, r);
      r.d[i] = obj[k];
    }
    if (n0 && r.n === 0) terminar(r, false);
  }
  /* El valor de obj[k] sin la onda que tenga encima. */
  function baseDe(obj, k) {
    var n = vivas.length, i, j, r;
    for (i = 0; i < n; i++) {
      r = vivas[i];
      if (!r.viva || r.tipo !== ONDA || r.obj !== obj) continue;
      for (j = 0; j < r.n; j++) if (r.k[j] === k && r.u[j] === obj[k]) return r.d[j];
    }
    return obj[k];
  }
  /* A dónde va obj[k]: el destino de la animación que lo lleve, o su base. */
  function metaDe(obj, k) {
    var n = vivas.length, i, j, r;
    for (i = 0; i < n; i++) {
      r = vivas[i];
      if (!r.viva || r.tipo !== INTERP || r.obj !== obj) continue;
      for (j = 0; j < r.n; j++) if (r.k[j] === k) return r.h[j];
    }
    return baseDe(obj, k);
  }
  /* Una animación escribió su valor cuando las ondas de este cuadro ya habían pasado: se vuelven a montar encima. */
  function reponer(r) {
    var obj = r.obj, n = vivas.length, i, j, a, w, k;
    for (i = 0; i < n; i++) {
      w = vivas[i];
      if (!w.viva || w.tipo !== ONDA || w.obj !== obj || !w.inic || w.pend) continue;
      for (j = 0; j < w.n; j++) {
        k = w.k[j];
        for (a = 0; a < r.n; a++) {
          if (r.k[a] !== k) continue;
          w.d[j] = obj[k];
          obj[k] = w.u[j] = w.por ? w.d[j] * (1 + w.h[j] * w.f) : w.d[j] + w.h[j] * w.f;
          break;
        }
      }
    }
  }
  function terminar(r, completa) {
    var f;
    if (!r.viva) return;
    r.viva = false;
    f = r.alTerminar;
    if (completa && f) llamar(f, r.obj);
    acabar(r.m, completa);
  }
  /* Cortar: parar(), parar(true), pararTodo. Una onda siempre devuelve su base. */
  function cortar(r, alFinal) {
    var obj = r.obj, i, k, f;
    if (!r.viva) return;
    if (r.tipo === ESPERA) { terminar(r, alFinal); return; }
    if (r.tipo === ONDA) {
      if (r.bucle) alFinal = false;
      if (alFinal && r.alMedio) { f = r.alMedio; r.alMedio = null; llamar(f, obj); if (!r.viva) return; }
      for (i = 0; i < r.n; i++) { k = r.k[i]; if (obj[k] === r.u[i]) obj[k] = r.d[i]; r.u[i] = NaN; }
      if (r.n) pedirEscena(obj);
    } else if (alFinal) {
      for (i = 0; i < r.n; i++) obj[r.k[i]] = r.h[i];
      if (enCuadro) reponer(r);
      if (r.n) pedirEscena(obj);
    }
    if (alFinal && r.alCambiar) llamar(r.alCambiar, obj, 1);
    terminar(r, alFinal);
  }
  /* La curva o la forma, a prueba de funciones propias que fallan o no devuelven un número. */
  function valor(r, p) {
    var f;
    try { f = r.tipo === INTERP ? r.curva(p) : r.forma(p, r); }
    catch (e) { avisar(e); cortar(r, false); return 0; }
    if (typeof f === 'number' && f === f && f !== Infinity && f !== -Infinity) return f;
    return r.tipo === INTERP ? p : 0;
  }

  /* ---------- Un paso de un registro (camino de cada cuadro: sin memoria nueva) ---------- */
  function paso(r, dt, red) {
    var obj = r.obj, fin = false, i, k, p, f, v, e;
    if (r.tipo === ESPERA) {
      r.t += dt;
      if (r.t >= r.ms || sinReloj || (red && r.salta)) terminar(r, true);
      return;
    }
    e = obj.escena;
    if (red || obj.quitado === true || (r.conEscena && (!e || e.destruida === true))) {
      if (r.bucle) { cortar(r, false); return; }
      r.t = r.retraso + r.ms; fin = true;
    } else {
      r.t += dt;
      if (r.t < r.retraso) return;
    }
    p = fin || r.ms <= 0 ? 1 : (r.t - r.retraso) / r.ms;
    if (!r.bucle && p >= 1) { p = 1; fin = true; }
    if (r.tipo === INTERP) {
      if (!r.inic) { r.inic = true; for (i = 0; i < r.n; i++) r.d[i] = baseDe(obj, r.k[i]); }
      f = 1;
      if (!fin) {
        if (r.segura) f = r.curva(p);
        else { f = valor(r, p); if (!r.viva) return; }
      }
      for (i = 0; i < r.n; i++) obj[r.k[i]] = fin ? r.h[i] : r.d[i] + (r.h[i] - r.d[i]) * f;
      if (ronda > 0) reponer(r);                       /* nació en este cuadro, con las ondas ya pasadas */
    } else {
      if (!r.inic) { ocupar(r); if (!r.viva) return; }
      if (r.alMedio && p >= 0.5) { f = r.alMedio; r.alMedio = null; llamar(f, obj); if (!r.viva) return; }
      f = 0;
      if (!fin) {
        if (r.segura) f = r.forma(p, r);
        else { f = valor(r, p); if (!r.viva) return; }
      }
      r.f = f;
      for (i = 0; i < r.n; i++) {
        k = r.k[i];
        if (obj[k] !== r.u[i]) r.d[i] = obj[k];        /* otro la movió: esa es la base nueva */
        v = fin ? r.d[i] : (r.por ? r.d[i] * (1 + r.h[i] * f) : r.d[i] + r.h[i] * f);
        obj[k] = r.u[i] = v;
      }
    }
    if (r.n) pedirEscena(obj);
    if (r.alCambiar) llamar(r.alCambiar, obj, p);
    if (fin && r.viva) terminar(r, true);
  }

  /* Movimiento reducido (o sin reloj): todo salta al final, en el orden en que habría acabado con
     movimiento. Cada vez se resuelve el registro al que menos le falta; lo que nace al resolver uno
     cuenta desde ese momento. */
  function resolver() {
    var n, i, r, f, mejor, fm;
    for (;;) {
      mejor = null; fm = 0; n = vivas.length;
      for (i = 0; i < n; i++) {
        r = vivas[i];
        if (!r.pend || r.gen > RONDAS) continue;
        /* Lo próximo que le toca: su final o, si tiene un aviso de la mitad sin dar, esa mitad. */
        f = r.bucle ? r.nv : r.nv + r.retraso + (r.alMedio ? r.ms / 2 : r.ms) - r.t;
        /* Empate: como con movimiento, las animaciones y esperas van antes que las ondas; después, por orden de creación. */
        if (!mejor || f < fm || (f === fm && mejor.tipo === ONDA && r.tipo !== ONDA)) { mejor = r; fm = f; }
      }
      if (!mejor) return;
      if (!mejor.viva) { mejor.pend = false; continue; }
      if (fm > tvirt) tvirt = fm;
      genAct = mejor.gen + 1;
      if (mejor.alMedio && !mejor.bucle) {
        /* Solo el aviso de la mitad; el registro sigue pendiente y su final llega a su hora. */
        if (!mejor.inic) { ocupar(mejor); if (!mejor.viva) continue; }
        f = mejor.alMedio; mejor.alMedio = null;
        llamar(f, mejor.obj);
        continue;
      }
      mejor.pend = false;
      paso(mejor, mejor.dtp, true);
    }
  }

  /* ---------- El cuadro: primero las animaciones, después las ondas, que van encima ---------- */
  function cuadro(dt) {
    var n = vivas.length, antes = enPaso, red, pasada, hechas, i, j, r;
    if (!n) return false;
    red = sinReloj || reducido();
    for (i = 0; i < n; i++) { r = vivas[i]; r.pend = true; r.dtp = dt; r.nv = 0; r.gen = 0; }
    enCuadro = true; enPaso = null; tvirt = 0; genAct = 0;
    if (red) { ronda = 0; resolver(); }
    else {
      /* Lo que nace dentro del cuadro (un alTerminar que arranca otra) corre en la ronda siguiente con 0 ms:
         así una cadena de ms 0 se resuelve en este mismo cuadro. */
      for (ronda = 0; ronda < RONDAS; ronda++) {
        hechas = 0; n = vivas.length;
        for (pasada = 0; pasada < 2; pasada++) {
          for (i = 0; i < n; i++) {
            r = vivas[i];
            if (!r.pend || (r.tipo === ONDA) !== (pasada === 1)) continue;
            r.pend = false; hechas++;
            if (r.viva) paso(r, r.dtp, false);
          }
        }
        if (!hechas) break;
      }
    }
    ronda = 0; enCuadro = false; enPaso = antes;
    /* Compacta: los registros que acabaron vuelven a la reserva. */
    n = vivas.length; j = 0;
    for (i = 0; i < n; i++) { r = vivas[i]; if (r.viva) vivas[j++] = r; else soltar(r); }
    vivas.length = j;
    limpiarSecs();
    return j > 0;
  }
  function limpiarSecs() {
    var n = secs.length, j = 0, i;
    if (!n) return;
    for (i = 0; i < n; i++) if (secs[i].activa) secs[j++] = secs[i];
    secs.length = j;
  }
  function despertar() {
    var R = PP.reloj;
    if (!R || typeof R.alCuadro !== 'function') {
      /* Sin reloj no hay tiempo: todo salta al final de una vez. */
      if (!enCuadro) { sinReloj = true; cuadro(0); sinReloj = false; }
      return;
    }
    if (!suscrito) { suscrito = true; R.alCuadro(cuadro, R.ORDEN ? R.ORDEN.anim : 10); }
    else R.pedir();
  }
  function cargar(r, obj, valores) {
    var k, v;
    for (k in valores) {
      if (!tiene.call(valores, k)) continue;
      v = valores[k];
      if (!esNum(v) || !preparar(obj, k)) continue;
      if (r.tipo === INTERP) reemplazar(obj, k, INTERP, r);
      r.k[r.n] = k; r.h[r.n] = v; r.d[r.n] = obj[k]; r.u[r.n] = NaN; r.n++;
    }
  }

  /* ---------- PP.anim.a: de donde está hasta `hasta` ---------- */
  A.a = function (obj, hasta, o) {
    var r, m;
    o = o || {};
    if (!obj || typeof obj !== 'object') return muerto();
    r = tomar(INTERP, obj);
    r.ms = tiempo(o.ms, 240); r.retraso = tiempo(o.retraso, 0);
    r.curva = curvaDe(o.curva); r.segura = deFabrica(r.curva);
    r.alCambiar = funcion(o.alCambiar); r.alTerminar = funcion(o.alTerminar);
    cargar(r, obj, hasta);
    m = r.m;                       /* sin reloj, el registro puede acabar dentro de despertar() */
    despertar();
    return m;
  };

  /* ---------- PP.anim.onda: un vaivén encima del valor base ---------- */
  A.onda = function (obj, amplitud, o) {
    var r, m;
    o = o || {};
    if (!obj || typeof obj !== 'object') return muerto();
    /* Un bucle no arranca con menos movimiento, sin reloj, ni sobre un nodo que ya se quitó (viviría para siempre). */
    if (o.bucle === true && (reducido() || !PP.reloj || fuera(obj))) return muerto();
    r = tomar(ONDA, obj);
    r.bucle = o.bucle === true; r.por = o.por === true; r.cede = o.cede === true;
    r.ms = tiempo(o.ms, 300); if (r.bucle && r.ms < 1) r.ms = 1;
    r.retraso = tiempo(o.retraso, 0);
    r.forma = formaDe(o.forma); r.segura = deFabrica(r.forma);
    r.fase = esNum(o.fase) ? o.fase : 0; r.vueltas = esNum(o.vueltas) ? o.vueltas : 3;
    r.alCambiar = funcion(o.alCambiar); r.alTerminar = funcion(o.alTerminar); r.alMedio = funcion(o.alMedio);
    cargar(r, obj, amplitud);
    m = r.m;
    if (r.bucle && r.n === 0) { terminar(r, false); return m; }      /* un bucle sin nada que mover no arranca */
    if (r.retraso <= 0) { ocupar(r); if (!r.viva) return m; }
    despertar();
    return m;
  };
  /* El valor de una propiedad sin la onda que tenga encima (lo que hay que leer mientras se sacude o flota). */
  A.base = function (obj, prop) {
    if (!obj || typeof obj !== 'object') return undefined;
    return baseDe(obj, prop);
  };

  /* ---------- Esperas, grupos y secuencias ---------- */
  A.espera = function (ms, o) {
    var r = tomar(ESPERA, null), m = r.m;
    r.ms = tiempo(ms, 0);
    r.salta = !!(o && o.salta); r.alTerminar = funcion(o && o.alTerminar);
    despertar();
    return m;
  };
  function esManejador(p) { return !!p && typeof p.luego === 'function' && typeof p.parar === 'function'; }
  /* Arranca un paso de la sec o el junto g y devuelve su manejador (o null si fue instantáneo). */
  function arrancar(p, g, enJunto) {
    var antes = enPaso, h = null;
    enPaso = g;
    if (typeof p === 'function') p = llamar(p);
    if (typeof p === 'number') h = A.espera(p);
    else if (esManejador(p)) h = p;
    else if (p && Object.prototype.toString.call(p) === '[object Array]') h = enJunto ? A.sec(p) : A.junto(p);
    enPaso = antes;
    if (h) adoptar(g, h);
    return h;
  }
  function pararGrupo(g, alFinal) {
    var h = g._h, i;
    for (i = 0; i < h.length; i++) if (h[i].activa) h[i].parar(alFinal);
    acabar(g, false);
  }
  A.junto = function (lista, o) {
    var g = new Manejador(), h = [], faltan = 1, bien = true, i, m;
    function uno(ok) { if (!ok) bien = false; if (--faltan === 0) acabar(g, bien); }
    lista = lista || [];
    g._p = enPaso; g._de = duenos(o);
    for (i = 0; i < lista.length; i++) { m = arrancar(lista[i], g, true); if (m) h.push(m); }
    g._h = h; g._g = pararGrupo;
    for (i = 0; i < h.length; i++) { faltan++; h[i].luego(uno); }
    uno(true);
    return g;
  };
  A.sec = function (pasos, o) {
    var g = new Manejador(), i = 0, apura = false;
    pasos = pasos ? pasos.slice() : [];
    g._p = enPaso; g._de = duenos(o);
    function alPaso(ok) {
      if (!g.activa) return;
      g._a = null;
      if (ok) sigue(); else acabar(g, false);
    }
    function sigue() {
      var h;
      while (g.activa && i < pasos.length) {
        h = arrancar(pasos[i++], g, false);
        if (!h) continue;
        if (h.activa && apura) { h.parar(true); if (h.activa) h.parar(); }
        if (h.activa) { g._a = h; h.luego(alPaso); return; }
        if (!h.completa) { acabar(g, false); return; }
      }
      acabar(g, true);
    }
    g._g = function (m, alFinal) {
      var h = g._a;
      if (alFinal) {                 /* corre lo que falta, cada paso llevado a su final, en orden */
        apura = true;
        if (h) h.parar(true); else sigue();
        acabar(g, false);
      } else { g._a = null; acabar(g, false); if (h) h.parar(); }
    };
    sigue();
    if (g.activa) secs.push(g);
    return g;
  };
  /* Corta todo lo de un objeto: sus secuencias y lo que lo mueve (las ondas devuelven su base). Sin objeto,
     corta todo. Con alFinal repite hasta que no quede nada vivo. Devuelve cuántas cosas cortó. */
  A.pararTodo = function (obj, alFinal) {
    var c, vuelta, n, i, r, quedan;
    if (obj === null) return 0;
    alFinal = alFinal === true;
    c = cortarSecs(obj, alFinal);
    for (vuelta = 0; vuelta < (alFinal ? RONDAS : 1); vuelta++) {
      n = vivas.length;
      for (i = 0; i < n; i++) {
        r = vivas[i];
        if (r.viva && (obj === undefined || r.obj === obj)) { cortar(r, alFinal); c++; }
      }
      /* Llevar algo a su final puede arrancar lo que seguía (un alTerminar, el paso siguiente de una sec). */
      quedan = false;
      for (i = n; i < vivas.length && !quedan; i++) quedan = vivas[i].viva && (obj === undefined || vivas[i].obj === obj);
      if (!quedan) break;
    }
    return c;
  };
  /* Cuántas animaciones, ondas y esperas siguen vivas (de un objeto, o todas). */
  A.activas = function (obj) {
    var c = 0, i;
    for (i = 0; i < vivas.length; i++) if (vivas[i].viva && (obj === undefined || vivas[i].obj === obj)) c++;
    return c;
  };
  A.estado = function () {
    var s = 0, i;
    for (i = 0; i < secs.length; i++) if (secs[i].activa) s++;
    return { vivas: A.activas(), reserva: reserva.length, suscrito: suscrito, secs: s };
  };

  /* ---------- Gestos ---------- */
  function esNodo(n) { return !!n && typeof n === 'object'; }
  function pararBucles(n) {
    var c = vivas.length, i, r;
    for (i = 0; i < c; i++) { r = vivas[i]; if (r.viva && (r.bucle || r.firme) && r.obj === n) cortar(r, false); }
  }
  function cerrar(g, n, o) {
    var f = o && funcion(o.alTerminar);
    if (f) g.luego(function (ok) { if (ok) f(n); });
    return g;
  }
  /* Un gesto: las `np` primeras partes mandan y el resto son adornos. Acaba cuando acaban todas, y acaba bien
     si las que mandan llegaron. Si a una de las que mandan la cortan, el gesto acaba ahí y para lo demás. */
  function gesto(n, h, np, o) {
    var g = new Manejador(), faltan = 1, cortando = false, i;
    function manda(ok) {
      var j;
      if (!g.activa || cortando) return;
      if (ok) { if (--faltan === 0) acabar(g, true); return; }
      cortando = true;
      for (j = 0; j < h.length; j++) if (h[j].activa) h[j].parar();
      acabar(g, false);
    }
    function adorno() { if (g.activa && !cortando && --faltan === 0) acabar(g, true); }
    g._h = h; g._g = pararGrupo; g._p = enPaso; g._o = [n];
    for (i = 0; i < h.length; i++) { faltan++; h[i].luego(i < np ? manda : adorno); }
    manda(true);
    return cerrar(g, n, o);
  }

  /* Levantar: la pieza sube del tablero (la sombra se aleja) con un respingo corto. Es «el niño la tomó»:
     corta las secuencias de la pieza, lo que la llevaba volando y las sacudidas, y sube desde la altura que se ve. */
  A.levantar = function (n, o) {
    o = o || {};
    if (!esNodo(n)) return muerto();
    quitarOndas(n, 'elev', true);
    cortarSecs(n, false);
    reemplazar(n, 'x', INTERP, null); reemplazar(n, 'y', INTERP, null);
    quitarOndas(n, 'x', false); quitarOndas(n, 'y', false);
    return gesto(n, [
      A.a(n, { elev: esNum(o.elev) ? limitar(o.elev, 0, 1) : 1 }, { ms: tiempo(o.ms, 160), curva: 'sale' }),
      A.onda(n, { escala: 0.05 }, { ms: 220, forma: 'salto', por: true, cede: true })
    ], 1, o);
  };
  /* Posar: vuela a (x, y), baja al llegar y asienta con un rebote corto. Sin x o y, posa donde está.
     Si no estaba levantada y el viaje es largo, hace un arco (o.salto: false lo quita). */
  A.posar = function (n, x, y, o) {
    var x0, y0, x1, y1, dx, dy, dist, vuelo, baja, toca, elev0, arco, lista;
    o = o || {};
    if (!esNodo(n)) return muerto();
    x0 = esNum(n.x) ? baseDe(n, 'x') : NaN; y0 = esNum(n.y) ? baseDe(n, 'y') : NaN;
    x1 = esNum(x) ? x : (esNum(x0) ? x0 : 0); y1 = esNum(y) ? y : (esNum(y0) ? y0 : 0);
    dx = x1 - (esNum(x0) ? x0 : x1); dy = y1 - (esNum(y0) ? y0 : y1);
    dist = Math.sqrt(dx * dx + dy * dy);
    vuelo = dist < 0.5 ? 0 : tiempo(o.ms, limitar(160 + dist * 0.4, 160, 320));
    /* Si venía en el arco de otro gesto, sigue desde la altura que se ve (sin salto en la sombra). */
    quitarOndas(n, 'elev', true);
    elev0 = esNum(n.elev) ? limitar(n.elev, 0, 1) : 0;
    arco = o.salto !== false && elev0 < 0.5 && dist > 24;
    baja = vuelo > 80 ? vuelo - 80 : 0;                       /* empieza a bajar en el último tramo */
    toca = arco && elev0 < 0.05 ? vuelo : baja + 90;          /* cuando toca el tablero */
    lista = [
      /* De la mano llega rápido y frena; en arco va parejo, para que no llegue antes de caer. */
      A.a(n, { x: x1, y: y1 }, { ms: vuelo, curva: arco ? 'suave' : 'sale' }),
      A.a(n, { elev: 0 }, { ms: 110, retraso: baja, curva: 'entra' }),
      A.onda(n, { escala: 0.08 }, { ms: 180, retraso: toca, forma: 'asienta', por: true, cede: true })
    ];
    if (arco) lista.push(A.onda(n, { elev: 0.8 - elev0 }, { ms: vuelo, forma: 'salto', cede: true }));
    return gesto(n, lista, 2, o);
  };
  /* Volver a casa (n.casa). Sin casa, posa donde está. */
  A.volver = function (n, o) {
    var c = esNodo(n) ? n.casa : null;
    return A.posar(n, c ? c.x : undefined, c ? c.y : undefined, o);
  };
  /* El «no» sin castigo: tiembla a los lados y queda exactamente donde estaba. */
  A.sacudir = function (n, o) {
    o = o || {};
    if (!esNodo(n)) return muerto();
    return cerrar(A.onda(n, { x: esNum(o.fuerza) ? o.fuerza : 9 }, { ms: tiempo(o.ms, 300), forma: 'temblor', vueltas: o.vueltas }), n, o);
  };
  /* Aparecer: llega a alfa 1 y crece pasándose un poco. No cambia la escala del nodo. */
  A.pop = function (n, o) {
    o = o || {};
    if (!esNodo(n)) return muerto();
    return gesto(n, [
      A.a(n, { alfa: 1 }, { ms: 120, curva: 'sale' }),
      A.onda(n, { escala: 0.45 }, { ms: tiempo(o.ms, 260), forma: 'entrada', por: true, cede: true })
    ], 1, o);
  };
  /* Desaparecer: se encoge y se va a alfa 0. Corta los bucles del nodo. Al final la escala queda como estaba. */
  A.salir = function (n, o) {
    var ms;
    o = o || {};
    if (!esNodo(n)) return muerto();
    pararBucles(n);
    ms = tiempo(o.ms, 180);
    return gesto(n, [
      A.a(n, { alfa: 0 }, { ms: ms, curva: 'entra' }),
      A.onda(n, { escala: -0.3 }, { ms: ms, forma: 'ida', por: true, cede: true })
    ], 1, o);
  };
  /* Late (crece o.fuerza y vuelve) para llamar la atención. Sin o.vueltas es un bucle; con o.vueltas late
     esas veces y termina, para que un brillo de pista no deje el reloj despierto. */
  A.latir = function (n, o) {
    var amp, ms, k, m;
    o = o || {};
    if (!esNodo(n)) return muerto();
    amp = { escala: esNum(o.fuerza) ? o.fuerza : 0.06 }; ms = tiempo(o.ms, 900);
    k = esNum(o.vueltas) && o.vueltas > 0 ? Math.max(1, Math.round(o.vueltas)) : 0;
    if (!k) return A.onda(n, amp, { ms: ms, forma: 'pulso', por: true, bucle: true });
    m = A.onda(n, amp, { ms: ms * k, forma: 'latidos', vueltas: k, por: true });
    if (m._r) m._r.firme = true;                     /* como el bucle: los adornos con cede no lo pisan */
    return cerrar(m, n, o);
  };
  /* Bucle: flota arriba y abajo (o.alto) y se mece (o.giro). Cada llamada sale con otra fase, salvo que se dé o.fase. */
  A.flotar = function (n, o) {
    var alto, giro, ms, fase, lista;
    o = o || {};
    if (!esNodo(n) || reducido() || !PP.reloj) return muerto();
    alto = esNum(o.alto) ? o.alto : 4; giro = esNum(o.giro) ? o.giro : 0.02;
    ms = tiempo(o.ms, 2400);
    fase = esNum(o.fase) ? o.fase : (serie++ * 1.7) % DOS_PI;
    lista = [];
    if (alto) lista.push(A.onda(n, { y: alto }, { ms: ms, forma: 'seno', bucle: true, fase: fase }));
    if (giro) lista.push(A.onda(n, { angulo: giro }, { ms: ms, forma: 'seno', bucle: true, fase: fase + Math.PI / 2 }));
    return A.junto(lista);
  };
  /* Voltear: cierra escalaX a 0, llama a alMedio(n) para cambiar la pieza y vuelve a abrir. Se levanta un poco al girar. */
  A.voltear = function (n, alMedio, o) {
    var ms, e, meta, lista;
    o = o || {};
    if (!esNodo(n)) return muerto();
    ms = tiempo(o.ms, 280);
    /* La altura de la que parte: la base, o a donde la esté llevando otro gesto si va más arriba. */
    e = esNum(n.elev) ? baseDe(n, 'elev') : 0;
    meta = esNum(n.elev) ? metaDe(n, 'elev') : 0;
    e = limitar(meta > e ? meta : e, 0, 1);
    lista = [A.onda(n, { escalaX: 1 }, { ms: ms, forma: 'pliegue', por: true, alMedio: alMedio })];
    if (e < 0.9) lista.push(A.onda(n, { elev: 0.5 * (1 - e) }, { ms: ms, forma: 'salto', cede: true }));
    return gesto(n, lista, 1, o);
  };
})();
