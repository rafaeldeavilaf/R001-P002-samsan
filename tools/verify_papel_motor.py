#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA EL MOTOR DE PAPEL (assets/papel/) EN UN CHROME REAL, todo junto.

    python tools/verify_papel_motor.py                  # todas las paginas de la tabla
    python tools/verify_papel_motor.py escena interfaz  # solo esas
    python tools/verify_papel_motor.py --rapido         # sin las medidas de FPS
    python tools/verify_papel_motor.py --estricto       # una pagina sin demo o sin gancho de medida es falla, no aviso

No corre en Actions (alli corren los tools/verify_*.js, en jsdom, que no calcula posiciones ni pinta).
Se corre a mano antes de cada entrega. Su control negativo es tools/control_negativo_papel_motor.py.

Que hace:
  1. Arma de nuevo cada pagina de banco (tools/papel/banco.js -> pagina) con su tools/papel/demo_<pagina>.js,
     en _local/papel/verificacion/ (no pisa las paginas que arman los modulos en _local/papel/).
  2. En 1366x768 (raton y teclado) y 390x844 (toque): la pagina carga y no esta en blanco, cero errores de JS y de
     consola, auditoria de boceto_verif en cero (contraste AA, zonas de toque de 44 px, campos que hacen zoom,
     desborde de lado), todo lo interactivo a la vista, y su captura.
  3. Motor, en las paginas con escena: (a) una escena quieta no dibuja en 1 s y PP.reloj se duerme (su ahora() no
     avanza); (b) cada boton del espejo coincide con la caja de toque de su nodo (centro a 2 px o menos), mide 44 px
     o mas, y el de un nodo invisible esta oculto; (c) con la CPU frenada x6, la carga del presupuesto da un
     percentil 5 de 30 FPS o mas (la piden los guiones medida_<pagina>.js; por el gancho de una demo sin guion la
     carga es la de la demo y la linea lo dice); (d) el primer cuadro jugable llega en menos de 1,5 s con la CPU x6;
     (e) con prefers-reduced-motion nada queda a medias y los avisos llegan, en orden.
     Una medida que no devuelve { fallas: [...] }, o una fila con «fps» cuya medida no trae FPS numericos, es falla.
  4. Estados de verdad con el raton y el teclado de Playwright: encima, pulsado, y el foco con Tab: el anillo se ve
     y contrasta (se comparan los pixeles con foco y sin foco). Y, en las paginas con PP.entrada, un arrastre de
     verdad con el raton y con el dedo (que no desplaza la pagina; el dedo sobre el fondo si), tocar y tocar, y una
     partida entera solo con teclado: toda pieza tomable debe tener boton y quedar puesta.
  5. Cada captura tambien en grises, y hojas de contacto para MIRARLAS ENTERAS: _local/papel/verificacion/hoja.png
     (celular) y hoja-pc.png (pc, a 840 px para que se lea), hoja-estados.png y hoja-estados-pc.png.
  6. Una linea por comprobacion (bien / MAL con el dato), resumen y codigo 1 si algo falla.

Para el control negativo:  --papel <carpeta>   los modulos que haya en esa carpeta reemplazan a los de assets/papel/
                           --demos <carpeta>   lo mismo con los demo_<pagina>.js
                           --salida <carpeta>  donde deja paginas y capturas (por defecto _local/papel/verificacion)
                           --sin-medida        no usa los medida_<pagina>.js: prueba el gancho de las demos
Otros:  --perfiles pc,celular   --intentos N (medidas de tiempo: se queda con la mejor de N)   --sin-hoja

Lo que hay que saber al leer el resultado:
  - Las medidas de tiempo (FPS, primer cuadro) dependen de que la maquina este libre: se repiten hasta --intentos
    veces y vale la mejor. La CPU x6 es una gama baja simulada (solo frena la CPU), no un telefono viejo de verdad.
  - La medida propia de una pagina se repite una vez, en una pagina nueva, si falla: un Chrome sin ventana a veces
    tarda mas de 150 ms en entregar un cuadro, y las medidas con esperas fijas fallan sin que el motor tenga la culpa.
    Si pasa a la segunda queda como aviso, con lo que fallo la primera vez.
  - La captura de pagina entera va en su propia pagina: en el perfil de celular, Playwright deja la emulacion tactil
    en «hay raton» (hover) despues de una captura entera, y lo que se mida despues en esa pagina no vale.
  - El anillo de foco de los controles del motor (clases pp-) que no contraste es falla; el de los controles propios
    de una demo es aviso. Un control que con Tab queda debajo de otra cosa (una barra fija) es aviso.

Necesita: pip install playwright pillow (requirements.txt) y node.
"""
import argparse, io, json, os, subprocess, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as BV  # noqa: E402

ROOT = BV.ROOT
PAPEL = os.path.join(ROOT, "assets", "papel")
HERR = os.path.join(ROOT, "tools", "papel")
LOCAL = os.path.join(ROOT, "_local", "papel")
# El orden de carga del motor: el mismo de ORDEN en tools/papel/banco.js y de docs/motor-papel.md (regla 3).
ORDEN = ["papel.js", "piezas.js", "reloj.js", "calidad.js", "anim.js", "escena.js", "entrada.js", "particulas.js",
         "titere.js", "cara.js", "rasgos.js", "personaje.js", "diorama.js", "interfaz.js"]

# ======================================================================================================
# LA TABLA. Una fila por pagina de banco. Para sumar una pagina se agrega su fila y nada mas.
#   nombre     el de la pagina y el de su demo: tools/papel/demo_<nombre>.js (si aun no existe, se salta con aviso)
#   modulos    los de assets/papel/ que carga, en orden; "todo" = todos los que existan
#   medida     guion de medida propio (por defecto tools/papel/medida_<nombre>.js; si el archivo no existe, no se usa).
#              Es `async (o) => ({ fallas: [...], fps: [..] })` y se llama con o.fase = 'comprobar' | 'fps' | 'reducido'.
#   gancho     nombre del objeto que deja la demo en window (por defecto __demo<Nombre>). Si la pagina no tiene guion
#              de medida se llama a su medir(o) -> { fallas: [...] } y, para los FPS, a su fps(ms) o a su
#              fpsPreparar() + fpsMedir(ms, true), que devuelven { fpsP5 }.
#   comprueba  que comprobaciones le aplican (ver COMPROBACIONES)
#   escenas    cuantas escenas debe tener al cargar, como minimo (para «quieta» y «espejo»)
#   listo      expresion JS que debe dar verdadero antes de mirar la pagina (por ejemplo, que acabo su medida)
#   estados    selectores de los controles a los que se les prueba encima y pulsado con el raton
#   foco_omitir  selector de controles que la demo deja con el foco pintado a proposito (no se comparan)
#   quieto     expresion JS que deja la pagina en reposo antes de «quieta» (por ejemplo, parar el ambiente del diorama)
# ======================================================================================================
COMPROBACIONES = {
    "carga":         "la pagina carga, tiene contenido, la captura no esta en blanco y no hay errores de JS",
    "auditoria":     "contraste AA, zonas de toque de 44 px, campos sin zoom, sin desborde de lado (boceto_verif)",
    "a-la-vista":    "cada control cabe en el ancho, se alcanza con scroll y nada lo tapa",
    "quieta":        "(a) una escena quieta no dibuja en 1 s y PP.reloj se duerme",
    "espejo":        "(b) cada boton del espejo coincide con la caja de toque de su nodo y mide 44 px o mas",
    "fps":           "(c) con CPU x6, percentil 5 de 30 FPS o mas con la carga del presupuesto",
    "primer-cuadro": "(d) primer cuadro jugable en menos de 1,5 s con CPU x6",
    "reducido":      "(e) con prefers-reduced-motion nada queda a medias y los avisos llegan",
    "foco":          "con Tab, el anillo de foco se ve y contrasta (pc)",
    "estados":       "encima y pulsado de verdad con el raton (pc); tras un toque no queda nada pegado (celular)",
    "entrada":       "arrastre con raton y con dedo, tocar y tocar, y partida solo con teclado",
}
BASE = ("carga", "auditoria", "a-la-vista", "primer-cuadro", "reducido", "foco")
CON_ESCENA = BASE + ("quieta", "espejo")
NUCLEO = ["papel.js", "piezas.js", "reloj.js"]
JUEGO = NUCLEO + ["calidad.js", "anim.js", "escena.js"]


def fila(nombre, modulos="todo", comprueba=CON_ESCENA + ("fps",), **mas):
    f = dict(nombre=nombre, modulos=modulos, demo="tools/papel/demo_%s.js" % nombre, medida="tools/papel/medida_%s.js" % nombre,
             gancho="__demo" + nombre.capitalize(), comprueba=comprueba, escenas=0, listo=None, estados=(), foco_omitir=None, quieto=None)
    f.update(mas)
    return f


PAGINAS = [
    fila("nucleo", NUCLEO, BASE + ("fps",), gancho="DEMO_NUCLEO"),
    fila("calidad", NUCLEO + ["calidad.js"], BASE + ("fps",), listo="window.__demoCalidad && window.__demoCalidad.medida"),
    fila("anim", ["papel.js", "reloj.js", "anim.js"], BASE + ("fps",), gancho="__demo"),
    fila("escena", NUCLEO + ["calidad.js", "escena.js"], CON_ESCENA + ("fps",), escenas=2, gancho="demoEscena"),
    fila("interfaz", NUCLEO + ["escena.js", "interfaz.js"], CON_ESCENA + ("estados",), escenas=1,
         estados=(".pp-ui-boton--primario:not(:disabled):not(.is-encima):not(.is-pulsado):not(.is-foco):not(.is-apagado)",
                  ".pp-ui-boton:not(.pp-ui-boton--primario):not(.pp-ui-boton--chico):not(:disabled):not(.is-encima):not(.is-pulsado):not(.is-foco):not(.is-apagado)",
                  ".pp-ui-tarjeta--boton:not(:disabled):not(.is-elegida)"),
         foco_omitir=".is-foco"),
    fila("entrada", JUEGO + ["entrada.js"], CON_ESCENA + ("fps", "entrada"), escenas=1),
    fila("particulas", JUEGO + ["particulas.js", "interfaz.js"], escenas=1),
    fila("titere", JUEGO + ["titere.js"], escenas=1),
    # Las caras con vida (parpadeo) dibujan a ratos: «quieta» se mira con la vida apagada.
    fila("cara", JUEGO + ["titere.js", "cara.js"], escenas=1, quieto="window.__demoCara && window.__demoCara.vida(false)"),
    fila("personaje", JUEGO + ["titere.js", "cara.js", "rasgos.js", "personaje.js"], escenas=1),
    # El diorama tiene ambiente (nubes que pasan): con el ambiente andando la escena si dibuja. Su demo lo deja parar,
    # y «quieta» se mira con el ambiente parado.
    fila("diorama", escenas=1, quieto="window.__demoDiorama && window.__demoDiorama.ambiente(false)"),
    # La sala de demostracion es un boceto (prototipos/maths-papel/sala.js) que tambien se monta en #banco.
    fila("sala", comprueba=BASE + ("espejo", "fps", "estados", "entrada"), escenas=1,
         demo="prototipos/maths-papel/sala.js"),
]

CPU = 6                 # freno de la CPU del presupuesto (docs/motor-papel.md, seccion 2)
FPS_MIN = 30
PRIMER_CUADRO_MS = 1500
TOPE_TAB = 90           # pulsaciones de Tab por pagina, como mucho
POR_CLASE = 2           # controles de cada clase a los que se les compara el anillo de foco

with open(os.path.join(HERR, "medida_motor.js"), encoding="utf-8") as _fh:
    ESPIA = _fh.read()


# ---------------------------------------------------------------------------------------------- informe
def corto(dato, tope=300):
    t = dato if isinstance(dato, str) else json.dumps(dato, ensure_ascii=False)
    return t if len(t) <= tope else t[:tope] + "…"


def primera_linea(e):
    return (str(e).strip().splitlines() or ["error"])[0][:200]


class Informe:
    """Una linea por comprobacion. Las fallas cortan (codigo 1); los avisos no."""
    def __init__(self):
        self.bien, self.fallas, self.avisos = 0, [], []

    def ok(self, cond, donde, que, dato="", bien=""):
        if cond:
            self.bien += 1
            print("  bien  %s · %s%s" % (donde, que, ("  [" + corto(bien, 170) + "]") if bien != "" else ""), flush=True)
        else:
            self.fallas.append("%s · %s" % (donde, que))
            print("  MAL   %s · %s%s" % (donde, que, (" → " + corto(dato, 700)) if dato != "" else ""), flush=True)
        return bool(cond)

    def aviso(self, donde, que, estricto=False):
        if estricto:
            return self.ok(False, donde, que)
        self.avisos.append("%s · %s" % (donde, corto(que, 260)))
        print("  aviso %s · %s" % (donde, corto(que, 700)), flush=True)

    def cerrar(self, titulo):
        print("\n" + "=" * 78)
        print(titulo)
        print("=" * 78)
        print("%d comprobaciones bien · %d mal · %d avisos" % (self.bien, len(self.fallas), len(self.avisos)))
        for f in self.fallas:
            print("  MAL   " + f)
        for a in self.avisos:
            print("  aviso " + a)
        print("\n" + ("TODO OK" if not self.fallas else "HAY FALLAS"))
        return 1 if self.fallas else 0


# ---------------------------------------------------------------------------------------------- paginas
def ruta_demo(f, demos):
    """La demo de la fila: la de --demos si esta ahi, si no la del repo. None si aun no existe."""
    nombre = os.path.basename(f["demo"])
    if demos and os.path.exists(os.path.join(demos, nombre)):
        return os.path.join(demos, nombre)
    ruta = os.path.join(ROOT, f["demo"])
    return ruta if os.path.exists(ruta) else None


def armar(f, demo, salida, papel):
    """Escribe <salida>/<nombre>.html con banco.pagina. Devuelve (ruta, error)."""
    lista = []
    for m in (ORDEN if f["modulos"] == "todo" else f["modulos"]):
        ruta = os.path.join(papel, m) if papel and os.path.exists(os.path.join(papel, m)) else os.path.join(PAPEL, m)
        if not os.path.exists(ruta):
            if f["modulos"] == "todo":
                continue
            return None, "falta el modulo " + m
        # banco.pagina lee path.join(assets/papel, m): una ruta relativa desde ahi le sirve para leer de otra carpeta.
        lista.append(os.path.relpath(ruta, PAPEL).replace("\\", "/"))
    os.makedirs(salida, exist_ok=True)
    nombre = os.path.relpath(os.path.join(salida, f["nombre"]), LOCAL).replace("\\", "/")
    datos = {"nombre": nombre, "o": {"modulos": lista, "guion": demo, "titulo": "Motor de papel · " + f["nombre"]}}
    codigo = "const b=require('./tools/papel/banco');const d=JSON.parse(process.env.VERIF_PAGINA);process.stdout.write(b.pagina(d.nombre,d.o));"
    r = subprocess.run(["node", "-e", codigo], cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                       env=dict(os.environ, VERIF_PAGINA=json.dumps(datos)))
    ruta = os.path.join(salida, f["nombre"] + ".html")
    if r.returncode != 0 or not os.path.exists(ruta):
        return None, primera_linea((r.stderr or r.stdout or "node no escribio la pagina").strip().splitlines()[-1])
    return ruta, None


def url_de(ruta):
    return "file:///" + os.path.abspath(ruta).replace("\\", "/")


def abrir(nav, perfil, url, errores, cpu=0, reducido=False):
    """Contexto y pagina nuevos, con el espia puesto antes de que corra nada. Devuelve (ctx, pg, cdp)."""
    extra = {"reduced_motion": "reduce"} if reducido else {}
    ctx = nav.new_context(**BV.PERFILES[perfil], **extra)
    ctx.add_init_script(ESPIA)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errores.append(primera_linea(e)))
    pg.on("console", lambda m: errores.append("consola: " + m.text[:200]) if m.type == "error" else None)
    cdp = ctx.new_cdp_session(pg)
    if cpu:
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": cpu})
    pg.goto(url, wait_until="load")
    return ctx, pg, cdp


def asentar(pg, f, tope=8000):
    """Espera a que la pagina este lista: su condicion propia, y el primer cuadro de cada escena."""
    try:
        if f.get("listo"):
            pg.wait_for_function(f["listo"], timeout=tope)
        pg.wait_for_function("window.__verifPapel && window.__verifPapel.listo()", timeout=tope)
    except Exception:
        return False
    pg.wait_for_timeout(350)
    return True


SIN_MEDIDA = [False]    # --sin-medida: no usar los guiones medida_<pagina>.js, solo el gancho de la demo (control negativo)


def guion_medida(f):
    if SIN_MEDIDA[0]:
        return None
    ruta = os.path.join(ROOT, f["medida"]) if f.get("medida") else None
    if ruta and os.path.exists(ruta):
        with open(ruta, encoding="utf-8") as fh:
            return fh.read()
    return None


def medir(pg, f, fase, perfil, ms=3000):
    """Corre la medida de la pagina en una fase. Devuelve el dato (con fallas) o None si la pagina no tiene como medirse."""
    o = {"fase": fase, "perfil": perfil, "ms": ms}
    guion = guion_medida(f)
    if guion:
        r = pg.evaluate(guion, o)
        return r if isinstance(r, dict) else {"devolvio": r}     # sin { fallas } -> forma_de() lo da por falla
    r = pg.evaluate("([n, o]) => window.__verifPapel.gancho(n, o)", [f["gancho"], o])
    return None if r.get("sinGancho") or r.get("sinFps") else r


def apagar_movimiento(pg):
    """Con menos movimiento: si la pagina no trae calidad.js nadie lee la preferencia del sistema, y se apaga a mano."""
    return pg.evaluate("() => { const PP = window.SAMSAN_PAPEL; if (!PP || !PP.ajustes) return null; if (!PP.calidad) PP.ajustes.movimiento = false; return PP.ajustes.movimiento; }")


def forma_de(dato):
    """Las fallas de una medida. Una medida que no devuelve { fallas: [...] } no midio nada: eso tambien es falla."""
    if not isinstance(dato, dict) or not isinstance(dato.get("fallas"), list):
        return ["la medida no devolvio { fallas: [...] }: no midio nada -> " + corto(dato, 160)]
    return [str(x) for x in dato["fallas"]]


def medida_con_repeticion(nav, pg, f, fase, perfil, url, donde, que, inf, a, reducido=False):
    """La medida propia de la pagina. Si falla, se repite una vez en una pagina nueva (ver la cabecera)."""
    try:
        dato = medir(pg, f, fase, perfil)
    except Exception as e:
        dato = {"fallas": ["la medida no termino: " + primera_linea(e)]}
    if dato is None:
        if fase == "comprobar":
            inf.aviso(donde, "la pagina no tiene guion de medida ni deja window.%s.medir(): solo se le hicieron las comprobaciones comunes" % f["gancho"], a.estricto)
        return
    primera = forma_de(dato)
    if primera:
        errores = []
        ctx, pg2, _cdp = abrir(nav, perfil, url, errores, reducido=reducido)
        try:
            asentar(pg2, f)
            if reducido:
                apagar_movimiento(pg2)
            dato = medir(pg2, f, fase, perfil)
        except Exception as e:
            dato = {"fallas": ["la medida no termino: " + primera_linea(e)]}
        finally:
            ctx.close()
    fallas = forma_de(dato)
    inf.ok(not fallas, donde, que, {"fallas": fallas[:5], "la primera vez": primera[:3]}, corto({k: v for k, v in dato.items() if k != "fallas"} if isinstance(dato, dict) else dato, 150))
    if primera and not fallas:
        inf.aviso(donde, "la medida propia fallo una vez y paso al repetirla en una pagina nueva (¿maquina ocupada o una espera fija corta?): " + corto(primera[:2], 400))


# ---------------------------------------------------------------------------------------------- pixeles
def _tabla_lum():
    return [(c / 255 / 12.92) if c / 255 <= 0.03928 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in range(256)]


LUM = _tabla_lum()


def comparar(png_a, png_b):
    """Compara dos capturas del mismo recorte. Devuelve cuantos pixeles cambiaron y en cuantos el cambio
    contrasta 3:1 o mas (el antes contra el despues: lo que pide WCAG para un indicador de foco)."""
    from PIL import Image, ImageChops
    a = Image.open(io.BytesIO(png_a)).convert("RGB")
    b = Image.open(io.BytesIO(png_b)).convert("RGB")
    if a.size != b.size:
        w, h = min(a.width, b.width), min(a.height, b.height)
        a, b = a.crop((0, 0, w, h)), b.crop((0, 0, w, h))
    caja = ImageChops.difference(a, b).getbbox()
    if not caja:
        return dict(cambiados=0, fuertes=0)
    cambiados = fuertes = 0
    da, db = a.crop(caja).tobytes(), b.crop(caja).tobytes()
    for i in range(0, len(da), 3):
        r1, g1, b1, r2, g2, b2 = da[i], da[i + 1], da[i + 2], db[i], db[i + 1], db[i + 2]
        if abs(r1 - r2) + abs(g1 - g2) + abs(b1 - b2) <= 24:
            continue
        cambiados += 1
        l1 = 0.2126 * LUM[r1] + 0.7152 * LUM[g1] + 0.0722 * LUM[b1]
        l2 = 0.2126 * LUM[r2] + 0.7152 * LUM[g2] + 0.0722 * LUM[b2]
        if (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05) >= 3:
            fuertes += 1
    return dict(cambiados=cambiados, fuertes=fuertes)


def pegar(pngs, ruta):
    """Varias capturas del mismo recorte, lado a lado, en un solo PNG (para la hoja de estados)."""
    from PIL import Image
    ims = [Image.open(io.BytesIO(p)).convert("RGB") for p in pngs]
    h = max(i.height for i in ims)
    hoja = Image.new("RGB", (sum(i.width for i in ims) + 6 * (len(ims) - 1), h), "#C2453A")
    x = 0
    for i in ims:
        hoja.paste(i, (x, 0))
        x += i.width + 6
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    hoja.save(ruta)
    return ruta


def recorte(pg, caja, margen=16):
    """El recorte de pantalla alrededor de una caja { x, y, w, h }, sin salirse de la ventana."""
    v = pg.viewport_size
    x0, y0 = max(0, caja["x"] - margen), max(0, caja["y"] - margen)
    x1, y1 = min(v["width"], caja["x"] + caja["w"] + margen), min(v["height"], caja["y"] + caja["h"] + margen)
    if x1 - x0 < 4 or y1 - y0 < 4:
        return None
    return {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0}


def a_grises(ruta):
    """Guarda la captura en grises y dice si tiene contenido (una pagina en blanco pasa todos los demas controles)."""
    from PIL import Image, ImageStat
    gris = Image.open(ruta).convert("L")
    salida = ruta[:-4] + "-gris.png"
    gris.save(salida)
    niveles = sum(1 for n in gris.histogram() if n > 0)
    return salida, round(ImageStat.Stat(gris).stddev[0], 1), niveles


# ---------------------------------------------------------------------------------------------- comprobaciones
def revisar_foco(pg, f, donde, inf, carpeta, tiles):
    """Recorre la pagina con Tab. En los primeros controles de cada clase compara los pixeles con foco y sin foco:
    el anillo debe verse (:focus-visible) y contrastar. La vara es la de WCAG 2.4.13: un area como la de un borde
    de 2 px alrededor del control, con contraste 3:1 entre el estado con foco y sin foco."""
    pg.mouse.move(1, 1)
    pg.evaluate("() => { window.scrollTo(0, 0); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }")
    por_clase, probados, recorridos, sin_visible, flojos, flojos_demo, tapados = {}, 0, 0, [], [], [], []
    for _ in range(TOPE_TAB):
        pg.keyboard.press("Tab")
        a = pg.evaluate("() => { const a = window.__verifPapel.activo(); if (!a) return null; const el = document.activeElement; a.repetido = !!el.__verifVisto; el.__verifVisto = true; return a; }")
        if not a or a["repetido"]:
            break
        recorridos += 1
        quien = "%s «%s»" % (a["firma"], a["nombre"])
        if f.get("foco_omitir") and pg.evaluate("s => document.activeElement.matches(s)", f["foco_omitir"]):
            continue
        if a["focusVisible"] is False:
            sin_visible.append(quien)
        if a["tapadoPor"]:
            tapados.append("%s, debajo de %s" % (quien, a["tapadoPor"]))
        if por_clase.get(a["firma"], 0) >= POR_CLASE:
            continue
        por_clase[a["firma"]] = por_clase.get(a["firma"], 0) + 1
        if a["tapadoPor"]:      # se lleva al centro para poder mirarle el anillo
            pg.evaluate("() => document.activeElement.scrollIntoView({ block: 'center' })")
        pg.wait_for_timeout(160)
        a = pg.evaluate("() => window.__verifPapel.activo()")
        clip = recorte(pg, a)
        if not clip or a["tapadoPor"]:
            flojos.append("%s: con el foco puesto no queda a la vista ni llevandolo al centro" % quien)
            continue
        con = pg.screenshot(clip=clip)
        pg.evaluate("() => { window.__verifUltimo = document.activeElement; document.activeElement.blur(); }")
        pg.wait_for_timeout(160)
        sin = pg.screenshot(clip=clip)
        pg.evaluate("() => { window.__verifUltimo.focus({ preventScroll: true }); }")
        d = comparar(sin, con)
        vara = round(0.9 * 4 * (a["w"] + a["h"]))        # un borde de 2 px alrededor del control, con algo de holgura por las esquinas
        probados += 1
        ruta = os.path.join(carpeta, "%s-foco-%02d.png" % (f["nombre"], probados))
        tiles.append((pegar([sin, con], ruta), "%s foco: %s" % (f["nombre"], a["nombre"] or a["firma"])))
        if d["fuertes"] < vara:
            (flojos if a["delMotor"] else flojos_demo).append("%s: %d px de anillo con contraste 3:1, hacen falta %d (cambiaron %d)" % (quien, d["fuertes"], vara, d["cambiados"]))
    pg.evaluate("() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); }")
    if recorridos == 0 and pg.evaluate("() => window.__verifPapel.aLaVista().controles") == 0:
        print("  nota  %s · la pagina no tiene controles: no hay foco que mirar" % donde, flush=True)
        return
    inf.ok(recorridos > 0, donde, "con Tab se llega a los controles", "ningun control tomo el foco", "%d controles" % recorridos)
    inf.ok(not sin_visible, donde, "el foco que llega con Tab es :focus-visible", sin_visible[:4])
    inf.ok(probados > 0 and not flojos, donde, "el anillo de foco de los controles del motor se ve y contrasta (pixeles con foco y sin foco)",
           flojos[:4] or "no se pudo comparar ningun control", "%d controles de %d clases" % (probados, len(por_clase)))
    if flojos_demo:
        inf.aviso(donde, "controles propios de la demo con un anillo de foco flojo: " + "; ".join(flojos_demo[:3]))
    if tapados:
        inf.aviso(donde, "con Tab, %d controles quedan con el foco debajo de otra cosa: %s" % (len(tapados), "; ".join(tapados[:3])))


def revisar_estados_raton(pg, f, donde, inf, carpeta, tiles):
    """Encima y pulsado con el raton de verdad, y pulsado con la barra espaciadora. Al soltar fuera, todo vuelve a reposo."""
    for k, sel in enumerate(f["estados"]):
        loc = pg.locator(sel).first
        if loc.count() == 0:
            inf.ok(False, donde, "hay un control para probar encima y pulsado", sel[:80])
            continue
        pg.mouse.move(1, 1)
        loc.scroll_into_view_if_needed()
        pg.evaluate("() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }")
        pg.wait_for_timeout(250)
        caja = loc.bounding_box()
        nombre = (loc.get_attribute("aria-label") or loc.inner_text() or sel).strip()[:24]
        clip = recorte(pg, {"x": caja["x"], "y": caja["y"], "w": caja["width"], "h": caja["height"]}, 22)
        cx, cy = caja["x"] + caja["width"] / 2, caja["y"] + caja["height"] / 2
        reposo = pg.screenshot(clip=clip)
        pg.mouse.move(cx, cy)
        pg.wait_for_timeout(280)
        encima = pg.screenshot(clip=clip)
        pg.mouse.down()
        pg.wait_for_timeout(280)
        pulsado = pg.screenshot(clip=clip)
        pg.mouse.move(1, 1)          # se suelta fuera: no hay clic, la demo no cambia
        pg.mouse.up()
        pg.evaluate("() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }")
        pg.wait_for_timeout(300)
        vuelta = pg.screenshot(clip=clip)
        # Con el teclado: el foco y la barra espaciadora sostenida (se suelta con el foco ya fuera: no hay clic).
        loc.focus()
        pg.wait_for_timeout(200)
        con_foco = pg.screenshot(clip=clip)
        pg.keyboard.down("Space")
        pg.wait_for_timeout(250)
        con_tecla = pg.screenshot(clip=clip)
        pg.evaluate("() => { document.activeElement.blur(); }")
        pg.keyboard.up("Space")
        pg.wait_for_timeout(250)
        d1, d2, d3, d4 = comparar(reposo, encima), comparar(encima, pulsado), comparar(reposo, vuelta), comparar(con_foco, con_tecla)
        tiles.append((pegar([reposo, encima, pulsado, con_tecla], os.path.join(carpeta, "%s-estados-%d.png" % (f["nombre"], k + 1))),
                      "%s: reposo, encima, pulsado, barra · %s" % (f["nombre"], nombre)))
        inf.ok(d1["cambiados"] >= 40, donde, "«%s» cambia con el raton encima" % nombre, d1, "%d px" % d1["cambiados"])
        inf.ok(d2["cambiados"] >= 40, donde, "«%s» se ve pulsado con el boton del raton abajo" % nombre, d2, "%d px" % d2["cambiados"])
        inf.ok(d4["cambiados"] >= 40, donde, "«%s» se ve pulsado con la barra espaciadora" % nombre, d4, "%d px" % d4["cambiados"])
        inf.ok(d3["cambiados"] <= 4, donde, "«%s» vuelve a reposo al soltar fuera" % nombre, d3)


def revisar_estados_toque(pg, f, donde, inf, carpeta, tiles):
    """En tactil no hay «encima»: tras un toque, el control vuelve a verse como en reposo."""
    medios = pg.evaluate("() => ({ hover: matchMedia('(hover:hover)').matches, dedo: matchMedia('(pointer:coarse)').matches })")
    if not inf.ok(not medios["hover"] and medios["dedo"], donde, "la pagina esta en modo tactil (sin «encima», puntero grueso)", medios):
        return
    for sel in f["estados"][:1]:
        loc = pg.locator(sel).first
        if loc.count() == 0:
            continue
        loc.scroll_into_view_if_needed()
        pg.wait_for_timeout(250)
        caja = loc.bounding_box()
        nombre = (loc.get_attribute("aria-label") or loc.inner_text() or sel).strip()[:24]
        clip = recorte(pg, {"x": caja["x"], "y": caja["y"], "w": caja["width"], "h": caja["height"]}, 22)
        reposo = pg.screenshot(clip=clip)
        pg.touchscreen.tap(caja["x"] + caja["width"] / 2, caja["y"] + caja["height"] / 2)
        pg.wait_for_timeout(450)
        despues = pg.screenshot(clip=clip)
        d = comparar(reposo, despues)
        tiles.append((pegar([reposo, despues], os.path.join(carpeta, "%s-toque.png" % f["nombre"])), "%s celular: antes y despues de un toque · %s" % (f["nombre"], nombre)))
        inf.ok(d["cambiados"] <= 4, donde, "tras un toque «%s» vuelve a reposo (nada queda pegado)" % nombre, d)
        pg.evaluate("() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); }")


RELOJ_TOPE_MS = 50      # lo que puede correr PP.reloj en el reposo (un cuadro suelto que quedaba pendiente)


def dejar_quieta(pg, f):
    """Lo que la fila pida para dejar la pagina en reposo (parar el ambiente) y un respiro para que acabe lo pendiente."""
    if f.get("quieto"):
        pg.evaluate("() => { " + f["quieto"] + "; }")
    pg.wait_for_timeout(300)


def reloj_dormido(inf, donde, q, que):
    """Con todo quieto, el reloj del motor no debe correr: si ahora() avanzo, alguien pide cuadros sin dibujar nada."""
    inf.ok(q.get("reloj") is not None and q["reloj"] <= RELOJ_TOPE_MS, donde, que,
           "PP.reloj corrio %s ms de %s con %s suscritos: no se durmio" % (q.get("reloj"), q.get("ms"), q.get("suscritos")) if q.get("reloj") is not None else "la pagina no tiene PP.reloj",
           "corrio %s ms" % q.get("reloj"))


def revisar_pagina(nav, f, perfil, url, salida, a, inf, tiles):
    """Lo que se mira con la pagina abierta sin frenos: carga, quieta, auditoria, a la vista, espejo, foco, estados y su medida."""
    donde = "%s · %s" % (f["nombre"], perfil)
    errores, hace = [], f["comprueba"]
    ctx, pg, _cdp = abrir(nav, perfil, url, errores)
    try:
        lista = asentar(pg, f)
        r = pg.evaluate("() => window.__verifPapel.resumen()")
        inf.ok(lista and r["pp"] and r["hijosBanco"] > 0 and r["lienzos"] + r["botonesEspejo"] > 0 and r["altoPagina"] > 200, donde,
               "la pagina carga y tiene contenido", r, "%d lienzos, %d escenas, modulos: %s" % (r["lienzos"], len(r["escenas"]), " ".join(r["modulos"])))
        if "quieta" in hace or "espejo" in hace:
            inf.ok(len(r["escenas"]) >= max(1, f["escenas"]), donde, "la pagina tiene sus escenas (%d o mas)" % max(1, f["escenas"]), r["escenas"])
        # (a) antes de tocar nada
        if "quieta" in hace:
            dejar_quieta(pg, f)
            q = pg.evaluate("() => window.__verifPapel.quieta(1000)")
            inf.ok(q["cuadrosNavegador"] >= 20, donde, "la pagina esta viva mientras se mira la escena quieta", q)
            inf.ok(bool(q["escenas"]) and all(e["dibujo"] == 0 for e in q["escenas"]), donde, "(a) una escena quieta no dibuja: 0 cuadros en 1 s",
                   q["escenas"], "%d escenas, el navegador corrio %d cuadros" % (len(q["escenas"]), q["cuadrosNavegador"]))
            reloj_dormido(inf, donde, q, "(a) con la escena quieta PP.reloj se duerme (no corre cuadros sin nada que hacer)")
        if "auditoria" in hace:
            au = BV.auditar(pg, perfil)
            inf.ok(not au["toque"], donde, "ninguna zona de toque de menos de 44 px", au["toque"][:5])
            inf.ok(not au["contraste"], donde, "todo el texto con contraste AA", au["contraste"][:5])
            inf.ok(not au["zoom"], donde, "ningun campo hace zoom en el telefono", au["zoom"][:5])
            inf.ok(au["desborde"] == 0, donde, "sin desborde de lado", "%d px" % au["desborde"])
        if "a-la-vista" in hace:
            v = pg.evaluate("() => window.__verifPapel.aLaVista()")
            inf.ok(not v["fallas"], donde, "todo lo interactivo a la vista y sin nada encima", v["fallas"][:5], "%d controles" % v["controles"])
        if "espejo" in hace:
            m = pg.evaluate("() => window.__verifPapel.espejo()")
            inf.ok(m["botones"] > 0, donde, "el espejo tiene botones a la vista", m)
            inf.ok(m["botones"] > 0 and not m["fallas"], donde, "(b) cada boton del espejo coincide con la caja de toque de su nodo y mide 44 px o mas", m["fallas"][:5],
                   "%d botones, el menor de %s px, desvio maximo %s px" % (m["botones"], m["minimo"], m["desvioMax"]))
        if "foco" in hace and perfil == "pc":
            revisar_foco(pg, f, donde, inf, os.path.join(salida, "estados"), tiles)
        if "estados" in hace and f["estados"]:
            if perfil == "pc":
                revisar_estados_raton(pg, f, donde, inf, os.path.join(salida, "estados"), tiles)
            else:
                revisar_estados_toque(pg, f, donde, inf, os.path.join(salida, "estados"), tiles)
        medida_con_repeticion(nav, pg, f, "comprobar", perfil, url, donde, "la medida propia de la pagina no encuentra fallas", inf, a)
        # (a) otra vez, despues de que la medida jugo con la pagina: lo que se animo debe soltar el reloj al acabar.
        # Al cargar puede que nada se haya animado aun, y un reloj que no se duerme no se ve.
        if "quieta" in hace:
            dejar_quieta(pg, f)
            pg.wait_for_timeout(700)
            q = pg.evaluate("() => window.__verifPapel.quieta(1000)")
            reloj_dormido(inf, donde, q, "(a) tras jugar, la escena vuelve a quedar quieta y PP.reloj se duerme")
            inf.ok(all(e["dibujo"] == 0 for e in q["escenas"]), donde, "(a) tras jugar, ninguna escena sigue dibujando", q["escenas"])
        pg.wait_for_timeout(200)
        inf.ok(not errores, donde, "cero errores de JavaScript y de consola", errores[:4])
    except Exception as e:      # una pagina que no se deja revisar es una falla de la pagina, no de la prueba
        inf.ok(False, donde, "la pagina se deja revisar hasta el final", primera_linea(e))
        if errores:
            inf.ok(False, donde, "cero errores de JavaScript y de consola", errores[:4])
    finally:
        ctx.close()


def capturar(nav, f, perfil, url, salida, inf, capturas):
    """La captura de la pagina entera y su copia en grises, en una pagina propia (ver la cabecera)."""
    donde, errores = "%s · %s" % (f["nombre"], perfil), []
    ctx, pg, _cdp = abrir(nav, perfil, url, errores)
    try:
        asentar(pg, f)
        ruta = os.path.join(salida, "%s-%s.png" % (f["nombre"], perfil))
        pg.screenshot(path=ruta, full_page=True)
        gris, desvio, niveles = a_grises(ruta)
        capturas.append((ruta, "%s %s" % (f["nombre"], perfil)))
        capturas.append((gris, "%s %s en grises" % (f["nombre"], perfil)))
        inf.ok(desvio >= 8 and niveles >= 24, donde, "la captura no esta en blanco (y queda su copia en grises)", {"desvio": desvio, "niveles": niveles}, os.path.basename(ruta))
    except Exception as e:
        inf.ok(False, donde, "la pagina se deja capturar", primera_linea(e))
    finally:
        ctx.close()


def revisar_primer_cuadro(nav, f, perfil, url, a, inf):
    donde, mejor, vistos = "%s · %s" % (f["nombre"], perfil), None, []
    for _ in range(a.intentos):
        errores = []
        ctx, pg, _cdp = abrir(nav, perfil, url, errores, cpu=CPU)
        try:
            try:
                pg.wait_for_function("window.__verifPapel && window.__verifPapel.listo()", timeout=15000)
            except Exception:
                pass
            pg.wait_for_timeout(250)
            t = pg.evaluate("() => window.__verifPapel.tiempos()")
        finally:
            ctx.close()
        vistos.append(t["jugable"])
        if mejor is None or (t["sinPrimerCuadro"], t["jugable"]) < (mejor["sinPrimerCuadro"], mejor["jugable"]):
            mejor = t
        if mejor["jugable"] < PRIMER_CUADRO_MS and not mejor["sinPrimerCuadro"]:
            break
    inf.ok(mejor["jugable"] < PRIMER_CUADRO_MS and not mejor["sinPrimerCuadro"], donde, "(d) primer cuadro jugable en menos de 1,5 s con CPU x%d" % CPU, {"mejor": mejor, "intentos": vistos},
           "%d ms (guion %d, pintado %s, escenas %s)" % (mejor["jugable"], mejor["guion"], mejor["pintado"], mejor["escenas"]))


# Antes de medir los FPS la pagina se asienta: que haya terminado PP.calidad.medir() (su motivo deja de ser
# 'partida') o que PP.reloj se haya dormido. Si no, la medida de la pagina cae encima de la de calidad, que entonces
# elige el nivel con la carga de la prueba encima (con la CPU x6 la de la sala tardaba 1 a 2 s y asentar() solo
# espera 350 ms). La espera no esconde el arranque: el primer cuadro (d) se mide aparte, sin esperar.
ASENTAR_TOPE_MS = 6000
ASENTAR_JS = """() => {
  const PP = window.SAMSAN_PAPEL;
  if (!PP || !PP.reloj || !PP.reloj.ahora) return 'sin reloj';
  const t = performance.now(), a = PP.reloj.ahora(), s = window.__verifAsentar || (window.__verifAsentar = { a: a, quieto: t, t0: t });
  if (a !== s.a) { s.a = a; s.quieto = t; }
  if (t - s.quieto >= 300) return 'reloj dormido';
  const q = PP.calidad && PP.calidad.estado ? PP.calidad.estado() : null;
  if (q && q.motivo !== 'partida') return 'calidad ' + q.nombre + ' (' + q.motivo + ')';
  return false;
}"""
# Sonda del trabajo de PP.reloj en cada cuadro: una marca antes de todos los suscritos y otra despues de todos. Lo que
# queda entre las dos es el JavaScript de la pagina en ese cuadro, sin el vsync: si los FPS caen con poco trabajo, el
# cuadro lento no es de la pagina (la maquina ocupada, la tarjeta grafica). Solo informa: no cambia el veredicto.
SONDA_JS = """() => {
  const PP = window.SAMSAN_PAPEL;
  if (!PP || !PP.reloj || !PP.reloj.alCuadro) return false;
  const s = window.__verifSonda = { ini: -1, cuadros: [] };
  s.quitarA = PP.reloj.alCuadro(() => { s.ini = performance.now(); return false; }, -1e9);
  s.quitarB = PP.reloj.alCuadro(() => { const a = performance.now(); if (s.ini >= 0) s.cuadros.push([a, a - s.ini]); s.ini = -1; return false; }, 1e9);
  return true;
}"""
SONDA_LEER_JS = """(ms) => {
  const s = window.__verifSonda;
  if (!s) return null;
  s.quitarA(); s.quitarB();
  const fin = performance.now(), w = s.cuadros.filter(c => c[0] >= fin - ms - 200).map(c => c[1]).sort((x, y) => x - y);
  if (!w.length) return null;
  return { cuadros: w.length, mediana: +w[Math.floor(w.length / 2)].toFixed(1), p95: +w[w.length - Math.floor(w.length / 20) - 1].toFixed(1), max: +w[w.length - 1].toFixed(1) };
}"""


def asentar_para_medir(pg):
    """Espera a que la pagina se asiente (ver ASENTAR_JS). Devuelve (ms esperados, como se asento o None)."""
    t0 = time.time()
    try:
        h = pg.wait_for_function(ASENTAR_JS, timeout=ASENTAR_TOPE_MS, polling=100)
        como = h.json_value()
    except Exception:
        como = None
    return int((time.time() - t0) * 1000), como


def hilo(cdp):
    m = {x["name"]: x["value"] for x in cdp.send("Performance.getMetrics")["metrics"]}
    return m.get("ThreadTime"), m.get("Timestamp")


def revisar_fps(nav, f, perfil, url, a, inf):
    donde, ultimo, vistos = "%s · %s" % (f["nombre"], perfil), None, []
    for _ in range(a.intentos):
        errores, sonda, cpu_hilo, asento = [], None, None, (0, None)
        ctx, pg, cdp = abrir(nav, perfil, url, errores, cpu=CPU)
        try:
            asentar(pg, f, 20000)
            asento = asentar_para_medir(pg)
            try:
                cdp.send("Performance.enable")
                h0 = hilo(cdp)
                con_sonda = pg.evaluate(SONDA_JS)
            except Exception:
                h0, con_sonda = None, False
            dato = medir(pg, f, "fps", perfil)
            try:
                sonda = pg.evaluate(SONDA_LEER_JS, 3000) if con_sonda else None
                h1 = hilo(cdp)
                if h0 and h1 and None not in h0 + h1:
                    cpu_hilo = "%.1f s de CPU en %.1f s" % (h1[0] - h0[0], h1[1] - h0[1])
            except Exception:
                pass
        except Exception as e:
            dato = {"fallas": ["la medida no termino: " + primera_linea(e)]}
        finally:
            ctx.close()
        if dato is None:
            inf.aviso(donde, "(c) la pagina no tiene guion de medida ni su demo trae fps() o fpsMedir(): no se midieron los FPS", a.estricto)
            return
        fps = dato.get("fps")
        fallas = forma_de(dato) + ["consola: " + e for e in errores[:2]]
        # La fila declara «fps»: una medida que no trae FPS numericos no midio nada (antes era una «nota» y pasaba).
        if not (isinstance(fps, list) and fps and all(isinstance(v, (int, float)) for v in fps)):
            fallas.append("la medida no trajo FPS numericos y la pagina declara camino por cuadro: %s" % corto(fps, 80))
        elif not any("FPS" in x for x in fallas):
            fallas += ["percentil 5 de %s FPS, menos de %d" % (v, FPS_MIN) for v in fps if not v >= FPS_MIN]
        espera = "asentada en %d ms (%s)" % (asento[0], asento[1]) if asento[1] else "no se asento en %d ms (ni PP.calidad.medir() termino ni PP.reloj se durmio): se midio igual" % asento[0]
        diag = {"espera": espera, "trabajo del reloj en los ultimos 3 s (ms)": sonda, "hilo principal": cpu_hilo}
        ultimo = dict(fps=fps, fallas=fallas, diag=diag)
        vistos.append(fps)
        if not fallas:
            break
    if f["nombre"] == "calidad":
        etiqueta = "(c) con CPU x%d, la medida de calidad termina, elige un nivel y vigilar() no lo sube" % CPU
    elif guion_medida(f):
        etiqueta = "(c) con CPU x%d, la carga del presupuesto da un percentil 5 de %d FPS o mas" % (CPU, FPS_MIN)
    else:       # por el gancho la carga la elige la demo: se rotula como es
        etiqueta = "(c) con CPU x%d, la carga propia de la demo (no la del presupuesto) da un percentil 5 de %d FPS o mas" % (CPU, FPS_MIN)
    d = ultimo.get("diag") or {}
    inf.ok(not ultimo["fallas"], donde, etiqueta, {"fallas": ultimo["fallas"][:4], "intentos": vistos, "diagnostico": d},
           "FPS p5: %s%s · %s" % (ultimo["fps"], (", intentos: %s" % vistos) if len(vistos) > 1 else "", d.get("espera", "")))
    # Si fallo con poco trabajo de la pagina por cuadro, se dice: el cuadro lento no lo hizo su JavaScript. Sigue siendo
    # falla (puede ser la tarjeta grafica o el compositor, que tambien son del juego); el aviso solo orienta la busqueda.
    s = d.get("trabajo del reloj en los ultimos 3 s (ms)")
    if ultimo["fallas"] and s and isinstance(ultimo["fps"], list) and ultimo["fps"] and isinstance(ultimo["fps"][0], (int, float)) and ultimo["fps"][0] > 0 \
            and s["p95"] < 0.4 * 1000.0 / ultimo["fps"][0]:
        inf.aviso(donde, "(c) los FPS cayeron con poco trabajo de la pagina (p95 de %s ms por cuadro, el cuadro lento dura %.0f ms; hilo principal: %s): "
                  "mire si la maquina estaba ocupada (otro Chrome, otra prueba) y repita antes de buscar en el motor" % (s["p95"], 1000.0 / ultimo["fps"][0], d.get("hilo principal")))


def revisar_reducido(nav, f, perfil, url, salida, a, inf, tiles):
    donde, errores, hace = "%s · %s · menos movimiento" % (f["nombre"], perfil), [], f["comprueba"]
    ctx, pg, _cdp = abrir(nav, perfil, url, errores, reducido=True)
    try:
        asentar(pg, f)
        r = pg.evaluate("() => window.__verifPapel.resumen()")
        inf.ok(r["reducidoSistema"], donde, "la emulacion de prefers-reduced-motion esta puesta", r)
        if "calidad" in r["modulos"]:
            inf.ok(r["movimiento"] is False, donde, "calidad.js apaga PP.ajustes.movimiento cuando el sistema pide menos movimiento", r["movimiento"])
        apagar_movimiento(pg)
        if "anim" in r["modulos"]:
            x = pg.evaluate("() => window.__verifPapel.animReducida()")
            inf.ok(not x["fallas"], donde, "(e) animaciones y gestos saltan al final y sus avisos llegan, en orden", x["fallas"][:5], "%s avisos, %s vivas" % (x.get("avisos"), x.get("vivas")))
        medida_con_repeticion(nav, pg, f, "reducido", perfil, url, donde, "(e) la medida propia de la pagina, con menos movimiento, no encuentra fallas", inf, a, reducido=True)
        if "quieta" in hace:
            dejar_quieta(pg, f)
            q = pg.evaluate("() => window.__verifPapel.quieta(600)")
            inf.ok(bool(q["escenas"]) and all(e["dibujo"] == 0 for e in q["escenas"]) and q["cuadrosNavegador"] >= 10, donde, "(e) nada queda a medias: las escenas quedan quietas", q)
            reloj_dormido(inf, donde, q, "(e) nada queda a medias: PP.reloj se duerme")
        if "espejo" in hace:
            m = pg.evaluate("() => window.__verifPapel.espejo()")
            inf.ok(m["botones"] > 0 and not m["fallas"], donde, "(e) el espejo sigue en su sitio", m["fallas"][:5], "%d botones" % m["botones"])
        ruta = os.path.join(salida, "estados", "%s-%s-reducido.png" % (f["nombre"], perfil))
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.screenshot(path=ruta)
        tiles.append((ruta, "%s %s con menos movimiento" % (f["nombre"], perfil)))
        inf.ok(not errores, donde, "cero errores de JavaScript y de consola", errores[:4])
    except Exception as e:
        inf.ok(False, donde, "la pagina se deja revisar con menos movimiento", primera_linea(e))
    finally:
        ctx.close()


# ---------------------------------------------------------------------------------------------- entrada
ENTRADA = "() => window.__verifPapel.entrada(0, false)"


def toque_cdp(cdp, tipo, x=None, y=None):
    puntos = [] if tipo == "touchEnd" else [{"x": round(x), "y": round(y), "id": 1, "radiusX": 8, "radiusY": 8, "force": 1}]
    cdp.send("Input.dispatchTouchEvent", {"type": tipo, "touchPoints": puntos})


def de_id(lista, ident):
    return next((x for x in lista if x["id"] == ident), None)


def entrada_quieta(pg, pieza, tope=4000):
    """Espera a que no haya nada tomado y la pieza este posada y quieta. Devuelve el estado."""
    antes, e, t0 = None, None, time.time()
    while (time.time() - t0) * 1000 < tope:
        pg.wait_for_timeout(120)
        e = pg.evaluate(ENTRADA)
        p = de_id(e["piezas"], pieza)
        ahora = (p["x"], p["y"], p["elev"]) if p else None
        if e["tomada"] is None and p and p["elev"] == 0 and ahora == antes:
            return e
        antes = ahora
    return e


def arrastrar(pg, cdp, perfil, de, a, a_mitad=None):
    """Un arrastre de verdad: raton en pc, dedo (CDP Input.dispatchTouchEvent) en celular. a_mitad() corre a medio camino."""
    pasos = 12
    punto = lambda i: (de["x"] + (a["x"] - de["x"]) * i / pasos, de["y"] + (a["y"] - de["y"]) * i / pasos)
    if perfil == "pc":
        pg.mouse.move(de["x"], de["y"])
        pg.mouse.down()
    else:
        toque_cdp(cdp, "touchStart", de["x"], de["y"])
    for i in range(1, pasos + 1):
        x, y = punto(i)
        if perfil == "pc":
            pg.mouse.move(x, y)
        else:
            toque_cdp(cdp, "touchMove", x, y)
        pg.wait_for_timeout(35)
        if i == pasos // 2 and a_mitad:
            pg.wait_for_timeout(260)
            a_mitad(x, y)
    if perfil == "pc":
        pg.mouse.up()
    else:
        toque_cdp(cdp, "touchEnd")


def jugar_pieza(pg, pieza, mover, n_destinos):
    """Lleva una pieza a cada destino que la acepte, con mover(estado, pieza, destino), hasta que alSoltar no la rechace.
    Devuelve { puesta, destino, rechazos, problemas }: lo que paso se lee de los avisos de entrada.js."""
    probados, rechazos, problemas = [], 0, []
    for _ in range(n_destinos + 1):
        e = pg.evaluate(ENTRADA)
        p = de_id(e["piezas"], pieza)
        libres = [d for d in pg.evaluate("id => window.__verifPapel.aceptan(0, id)", pieza) if d not in probados]
        if not p or not libres:
            break
        destino, n0, casa = libres[0], e["bitacora"], (p["x"], p["y"])
        mover(e, p, de_id(e["destinos"], destino))
        e = entrada_quieta(pg, pieza)
        bit = pg.evaluate("n => window.__verifPapel.bitacora(n)", n0)
        sueltas = [b for b in bit if b["aviso"] == "alSoltar" and b["pieza"] == pieza]
        p = de_id(e["piezas"], pieza)
        if not any(b["aviso"] == "alTomar" and b["pieza"] == pieza for b in bit):
            problemas.append("no llego alTomar al llevarla a %s: %s" % (destino, corto(bit[:5], 200)))
        if not sueltas:
            problemas.append("no llego alSoltar al llevarla a %s: %s" % (destino, corto(bit[:5], 200)))
            break
        if sueltas[-1]["destino"] != destino:
            problemas.append("alSoltar llego con el destino %s y se solto sobre %s" % (sueltas[-1]["destino"], destino))
        if e["tomada"] is not None or p["elev"] != 0:
            problemas.append("tras soltar en %s quedo tomada o a medio levantar: %s" % (destino, corto(p, 120)))
        if sueltas[-1]["devolvio"] is False:        # un «no» sin castigo: vuelve a su casa
            rechazos += 1
            probados.append(destino)
            if abs(p["x"] - casa[0]) > 3 or abs(p["y"] - casa[1]) > 3 or p["en"]:
                problemas.append("rechazada en %s, no volvio a su casa: esta en %s, %s y su casa en %s, %s" % (destino, p["x"], p["y"], casa[0], casa[1]))
            continue
        d = de_id(e["destinos"], destino)
        if p["en"] != destino:
            problemas.append("aceptada en %s, pero en.donde() dice %s" % (destino, p["en"]))
        if d and (abs(p["x"] - d["x"]) > 40 or abs(p["y"] - d["y"]) > 40):
            problemas.append("aceptada en %s, pero quedo lejos: %s, %s y el destino en %s, %s" % (destino, p["x"], p["y"], d["x"], d["y"]))
        return dict(puesta=True, destino=destino, rechazos=rechazos, problemas=problemas)
    return dict(puesta=False, destino=None, rechazos=rechazos, problemas=problemas)


FONDO = """() => {
  const V = window.__verifPapel, reg = V.entradas[0], E = reg && reg.E;
  if (!E) return null;
  document.body.style.paddingBottom = '1400px';      /* sitio para desplazarse aunque la pagina sea corta (se quita al final) */
  E.el.scrollIntoView({ block: 'center' });
  const r = E.lienzo.getBoundingClientRect();
  for (let fy = 0.92; fy > 0.05; fy -= 0.07) for (let fx = 0.06; fx < 0.95; fx += 0.08) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy, p = E.aLienzo(x, y);
    const n = E.enPunto(p.x, p.y);
    if (n && (n.el || reg.tomables.some(t => t.n === n) || reg.destinos.some(d => d.n === n))) continue;
    if (document.elementFromPoint(x, y) !== E.lienzo) continue;
    return { x, y, scrollY: window.scrollY, sobra: document.documentElement.scrollHeight - window.innerHeight - window.scrollY };
  }
  return { sinFondo: true };
}"""


def revisar_fondo(pg, cdp, perfil, donde, inf):
    """(de _local/papel/entrada_chrome.py) El dedo sobre el fondo de la escena desplaza la pagina: la escena no se traga
    el gesto. Se busca un punto del lienzo sin ninguna pieza y se arrastra el dedo 200 px."""
    p = pg.evaluate(FONDO)
    if not p or p.get("sinFondo"):
        pg.evaluate("() => { document.body.style.paddingBottom = ''; }")
        print("  nota  %s · la escena no tiene un punto de fondo libre de piezas: no se mira el desplazamiento" % donde, flush=True)
        return
    sube = p["sobra"] >= 120             # el dedo sube -> la pagina baja; si no hay sitio abajo, al reves
    if not sube and p["scrollY"] < 120:
        print("  nota  %s · la pagina no tiene sitio para desplazarse: no se mira el fondo" % donde, flush=True)
        return
    destino = {"x": p["x"], "y": p["y"] - 200 if sube else p["y"] + 200}
    arrastrar(pg, cdp, perfil, {"x": p["x"], "y": p["y"]}, destino)
    pg.wait_for_timeout(400)
    y = pg.evaluate("window.scrollY")
    inf.ok(abs(y - p["scrollY"]) > 50, donde, "el dedo sobre el fondo de la escena desplaza la pagina (la escena no se traga el gesto)",
           {"antes": p["scrollY"], "despues": y, "punto": [round(p["x"]), round(p["y"])]}, "scrollY %s -> %s" % (p["scrollY"], y))
    pg.evaluate("() => { document.body.style.paddingBottom = ''; window.scrollTo(0, 0); }")


def revisar_entrada(nav, f, perfil, url, salida, a, inf, tiles):
    """Juega de verdad en la pagina: arrastre (raton en pc, dedo en celular), tocar y tocar, y en pc una partida entera
    solo con teclado. No conoce la demo: las piezas y los destinos los anota el espia de PP.entrada (medida_motor.js)
    y la respuesta correcta se busca probando, como haria un niño: un «no» devuelve la pieza y se prueba otro destino."""
    donde, carpeta = "%s · %s · jugar" % (f["nombre"], perfil), os.path.join(salida, "estados")
    errores = []
    ctx, pg, cdp = abrir(nav, perfil, url, errores)
    try:
        asentar(pg, f)
        if perfil != "pc":      # sitio para desplazarse: si no, un dedo que desplaza la pagina no se notaria (revisar_fondo lo quita)
            pg.evaluate("() => { document.body.style.paddingBottom = '1400px'; }")
        e = pg.evaluate("() => window.__verifPapel.entrada(0, true)")
        pg.wait_for_timeout(200)
        e = pg.evaluate(ENTRADA)
        con_boton = [p for p in e["piezas"] if p["boton"]]
        if not inf.ok(e["entradas"] > 0 and len(e["piezas"]) >= 2 and e["destinos"], donde, "la pagina usa PP.entrada con piezas tomables y destinos",
                      {"entradas": e["entradas"], "piezas": len(e["piezas"]), "destinos": len(e["destinos"])}, "%d piezas, %d destinos" % (len(e["piezas"]), len(e["destinos"]))):
            return
        n_dest, como = len(e["destinos"]), ("con el raton" if perfil == "pc" else "con el dedo")
        # --- 1. Arrastre de verdad ---
        medio = {}

        def a_mitad(x, y):
            m = pg.evaluate(ENTRADA)
            medio.setdefault("estado", m)
            medio.setdefault("puntero", (x, y))
            medio.setdefault("scrollY", pg.evaluate("window.scrollY"))
            if "foto" not in medio:
                medio["foto"] = True
                ruta = os.path.join(carpeta, "%s-arrastre-%s.png" % (f["nombre"], perfil))
                os.makedirs(carpeta, exist_ok=True)
                pg.screenshot(path=ruta)
                tiles.append((ruta, "%s %s: a mitad de un arrastre %s" % (f["nombre"], perfil, como)))

        pieza1 = e["piezas"][0]["id"]
        y_antes = pg.evaluate("window.scrollY")
        r1 = jugar_pieza(pg, pieza1, lambda est, p, d: arrastrar(pg, cdp, perfil, p, d, a_mitad), n_dest)
        if perfil != "pc":      # (de _local/papel/entrada_chrome.py) el dedo sobre una pieza la arrastra; no desplaza la pagina
            inf.ok(medio.get("scrollY") == y_antes and pg.evaluate("window.scrollY") == y_antes, donde, "arrastrar una pieza con el dedo no desplaza la pagina",
                   {"antes": y_antes, "a mitad": medio.get("scrollY"), "despues": pg.evaluate("window.scrollY")}, "scrollY %s" % y_antes)
        m = medio.get("estado")
        pm = de_id(m["piezas"], pieza1) if m else None
        inf.ok(bool(m) and m["tomada"] == pieza1 and m["modo"] == "arrastre" and pm["elev"] > 0.5, donde, "arrastrar %s levanta la pieza y la lleva tomada" % como,
               {"tomada": m and m["tomada"], "modo": m and m["modo"], "pieza": pm}, "elev %s a mitad del arrastre" % (pm and pm["elev"]))
        if m and pm:
            px, py = medio["puntero"]
            # Con el dedo la pieza va hasta 40 px mas arriba, para que el dedo no la tape; levantada, su cara sube un poco mas.
            inf.ok(abs(pm["x"] - px) <= 12 and -70 <= pm["y"] - py <= 12, donde, "la pieza sigue al puntero (con el dedo, un poco arriba)", {"pieza": [pm["x"], pm["y"]], "puntero": [px, py]},
                   "%+d, %+d px del puntero" % (pm["x"] - px, pm["y"] - py))
        inf.ok(r1["puesta"] and not r1["problemas"], donde, "soltar %s sobre un destino avisa alSoltar con ese destino y la pieza queda posada en el" % como, r1,
               "%s en %s tras %d «no»" % (pieza1, r1["destino"], r1["rechazos"]))
        if r1["rechazos"]:
            print("  nota  %s · %d destinos dijeron que no: la pieza volvio a su casa cada vez, sin castigo" % (donde, r1["rechazos"]), flush=True)
        # --- 2. Tocar y tocar ---
        pieza2 = e["piezas"][1]["id"]

        def tocar_y_tocar(est, p, d):
            if perfil == "pc":
                pg.mouse.click(p["x"], p["y"])
            else:
                pg.touchscreen.tap(p["x"], p["y"])
            pg.wait_for_timeout(350)
            medio.setdefault("toque", pg.evaluate(ENTRADA))
            if perfil == "pc":
                pg.mouse.click(d["x"], d["y"])
            else:
                pg.touchscreen.tap(d["x"], d["y"])

        r2 = jugar_pieza(pg, pieza2, tocar_y_tocar, n_dest)
        t = medio.get("toque")
        inf.ok(bool(t) and t["tomada"] == pieza2 and t["modo"] == "toque", donde, "un toque sin arrastre deja la pieza tomada", t and {"tomada": t["tomada"], "modo": t["modo"]})
        inf.ok(r2["puesta"] and not r2["problemas"], donde, "tocar la pieza y tocar un destino la lleva y la posa", r2, "%s en %s tras %d «no»" % (pieza2, r2["destino"], r2["rechazos"]))
        if perfil != "pc":
            revisar_fondo(pg, cdp, perfil, donde, inf)
        inf.ok(not errores, donde, "cero errores de JavaScript y de consola al jugar", errores[:4])
    except Exception as ex:
        inf.ok(False, donde, "la pagina se deja jugar", primera_linea(ex))
    finally:
        ctx.close()
    if perfil != "pc":
        return
    # --- 3. Una partida entera solo con teclado, en una pagina nueva ---
    donde, errores = "%s · pc · solo teclado" % f["nombre"], []
    ctx, pg, cdp = abrir(nav, perfil, url, errores)
    try:
        asentar(pg, f)
        e = pg.evaluate(ENTRADA)
        todas = [p["id"] for p in e["piezas"]]
        con_boton = [p["id"] for p in e["piezas"] if p["boton"]]
        sin_boton = ["%s («%s»)" % (p["id"], p["nombre"]) for p in e["piezas"] if not p["boton"]]
        ids_dest = [d["id"] for d in e["destinos"]]
        # Toda pieza tomable a la vista se tiene que poder tomar con el teclado, y eso es su boton en el espejo.
        inf.ok(not sin_boton, donde, "cada pieza tomable a la vista tiene boton en el espejo (si no, el teclado no llega)",
               ["la pieza %s no se puede tomar con teclado: no tiene nombre ni boton en el espejo" % s for s in sin_boton[:4]], "%d piezas" % len(todas))
        if not inf.ok(bool(con_boton), donde, "las piezas tienen boton en el espejo (sin el no hay teclado)", e["piezas"][:3]):
            return

        def foco():
            return pg.evaluate("() => { const x = document.activeElement; return x && x.getAttribute ? x.getAttribute('data-nodo') : null; }")

        def ir_a_pieza(pendientes):
            """Tab (de verdad) hasta que el foco quede en una pieza que falte por poner."""
            for _ in range(60):
                if foco() in pendientes:
                    return foco()
                pg.keyboard.press("Tab")
            return None

        # Escape: Enter toma, Escape devuelve y avisa alCancelar.
        primera = ir_a_pieza(con_boton)
        inf.ok(primera is not None, donde, "con Tab se llega a una pieza", foco())
        n0 = pg.evaluate(ENTRADA)["bitacora"]
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(350)
        tomada = pg.evaluate(ENTRADA)
        pg.keyboard.press("Escape")
        e = entrada_quieta(pg, primera) if primera else e
        bit = pg.evaluate("n => window.__verifPapel.bitacora(n)", n0)
        inf.ok(tomada["tomada"] == primera and tomada["modo"] == "teclado", donde, "Enter toma la pieza enfocada", {"tomada": tomada["tomada"], "modo": tomada["modo"]})
        inf.ok(any(b["aviso"] == "alCancelar" and b["como"] == "escape" for b in bit) and not any(b["aviso"] == "alSoltar" for b in bit) and e["tomada"] is None, donde,
               "Escape la devuelve: llega alCancelar y no alSoltar", bit[:5])
        # La partida: cada pieza, con las flechas, a cada destino libre hasta que la acepten.
        pendientes, puestas, problemas, noes, tope, hay_foto = list(con_boton), [], [], 0, time.time() + 150, False
        while pendientes and time.time() < tope:
            pieza = ir_a_pieza(pendientes)
            if not pieza:
                problemas.append("con Tab no se llega a ninguna de las piezas que faltan: " + ", ".join(pendientes))
                break
            probados, puesta = [], False
            for _ in range(len(ids_dest) + 1):
                if foco() != pieza:                    # tras un «no», el foco debe volver a la pieza
                    problemas.append("tras un «no» el foco no volvio a %s (esta en %s)" % (pieza, foco()))
                    break
                n0 = pg.evaluate(ENTRADA)["bitacora"]
                pg.keyboard.press("Enter")
                pg.wait_for_timeout(300)
                destino = None
                for _ in range(len(ids_dest) + 2):     # las flechas pasan entre los destinos que la aceptan
                    pg.keyboard.press("ArrowRight")
                    pg.wait_for_timeout(60)
                    if foco() in ids_dest and foco() not in probados:
                        destino = foco()
                        break
                if not destino:
                    pg.keyboard.press("Escape")
                    entrada_quieta(pg, pieza)
                    problemas.append("%s: las flechas no llevaron a ningun destino sin probar (probados: %s)" % (pieza, ", ".join(probados) or "ninguno"))
                    break
                if not hay_foto:
                    hay_foto = True
                    foto = os.path.join(carpeta, "%s-teclado-pc.png" % f["nombre"])
                    pg.screenshot(path=foto)
                    tiles.append((foto, "%s pc: pieza tomada con Enter y un destino enfocado con las flechas" % f["nombre"]))
                pg.keyboard.press("Enter")
                e = entrada_quieta(pg, pieza)
                bit = pg.evaluate("n => window.__verifPapel.bitacora(n)", n0)
                sueltas = [b for b in bit if b["aviso"] == "alSoltar" and b["pieza"] == pieza]
                if not sueltas or sueltas[-1]["destino"] != destino:
                    problemas.append("%s: Enter sobre %s no aviso alSoltar con ese destino: %s" % (pieza, destino, corto(bit[:5], 200)))
                    break
                if sueltas[-1]["devolvio"] is False:
                    noes += 1
                    probados.append(destino)
                    continue
                p = de_id(e["piezas"], pieza)
                if p["en"] != destino or p["elev"] != 0:
                    problemas.append("%s: aceptada en %s pero no quedo posada alli: %s" % (pieza, destino, corto(p, 120)))
                puesta = True
                break
            pendientes.remove(pieza)
            if puesta:
                puestas.append(pieza)
            elif not problemas:
                problemas.append("%s: ningun destino la acepto" % pieza)
        e = pg.evaluate(ENTRADA)
        # Todas las piezas tomables, no solo las que tienen boton: la que el teclado no alcanza deja la partida a medias.
        inf.ok(len(puestas) == len(todas) and not problemas and all(p["en"] for p in e["piezas"]), donde,
               "partida entera solo con teclado: Tab, Enter, flechas y Enter ponen todas las piezas en un destino",
               {"puestas": puestas, "sin poner": [x for x in todas if x not in puestas], "problemas": problemas[:4], "donde": {p["id"]: p["en"] for p in e["piezas"]}},
               "%d de %d piezas puestas, %d «no» por el camino" % (len(puestas), len(todas), noes))
        foto_fin = os.path.join(carpeta, "%s-teclado-fin-pc.png" % f["nombre"])
        pg.screenshot(path=foto_fin)
        tiles.append((foto_fin, "%s pc: al terminar la partida solo con teclado" % f["nombre"]))
        inf.ok(not errores, donde, "cero errores de JavaScript y de consola", errores[:4])
    except Exception as ex:
        inf.ok(False, donde, "la pagina se deja jugar con el teclado", primera_linea(ex))
    finally:
        ctx.close()


# ---------------------------------------------------------------------------------------------- principal
def hojas(capturas, tiles, salida):
    """Las hojas de contacto. Lo ancho (capturas de 1366 px) va aparte, a 2 columnas de 840 px, para que se pueda
    leer; lo angosto (celular y recortes de estados), a 4 columnas de 420 px."""
    from PIL import Image

    def ancho(ruta):
        with Image.open(ruta) as im:
            return im.width

    for nombre, lista, que in (("hoja", capturas, "paginas, color y grises"), ("hoja-estados", tiles, "estados")):
        anchas = [c for c in lista if ancho(c[0]) > 800]
        angostas = [c for c in lista if ancho(c[0]) <= 800]
        if angostas:
            print("\nhoja de contacto (%s, celular y recortes): %s" % (que, BV.hoja_contacto([c[0] for c in angostas], [c[1] for c in angostas],
                  os.path.join(salida, nombre + ".png"), columnas=4, ancho_celda=420)))
        if anchas:
            print("hoja de contacto (%s, pc): %s" % (que, BV.hoja_contacto([c[0] for c in anchas], [c[1] for c in anchas],
                  os.path.join(salida, nombre + "-pc.png"), columnas=2, ancho_celda=840)))


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    nombres = [f["nombre"] for f in PAGINAS]
    ap = argparse.ArgumentParser(description="Verifica el motor de papel en un Chrome real.")
    ap.add_argument("paginas", nargs="*", help="paginas de la tabla (por defecto todas): " + ", ".join(nombres))
    ap.add_argument("--rapido", action="store_true", help="omite las medidas de FPS")
    ap.add_argument("--estricto", action="store_true", help="pagina sin demo o sin medida = falla")
    ap.add_argument("--papel", help="carpeta con modulos que reemplazan a los de assets/papel/")
    ap.add_argument("--demos", help="carpeta con demo_<pagina>.js que reemplazan a los de tools/papel/")
    ap.add_argument("--salida", default=os.path.join(LOCAL, "verificacion"))
    ap.add_argument("--perfiles", default="pc,celular")
    ap.add_argument("--intentos", type=int, default=3)
    ap.add_argument("--sin-hoja", action="store_true")
    ap.add_argument("--sin-medida", action="store_true", help="no usa los tools/papel/medida_<pagina>.js: solo el gancho de la demo (control negativo)")
    a = ap.parse_args()
    SIN_MEDIDA[0] = a.sin_medida
    malas = [p for p in a.paginas if p not in nombres]
    if malas:
        print("No estan en la tabla: %s. Las que hay: %s" % (", ".join(malas), ", ".join(nombres)))
        return 2
    perfiles = [p for p in a.perfiles.split(",") if p in BV.PERFILES]
    salida = os.path.abspath(a.salida)
    papel = os.path.abspath(a.papel) if a.papel else None
    demos = os.path.abspath(a.demos) if a.demos else None
    elegidas = [f for f in PAGINAS if not a.paginas or f["nombre"] in a.paginas]
    inf, capturas, tiles, t0 = Informe(), [], [], time.time()

    from playwright.sync_api import sync_playwright
    print("Motor de papel · verificacion en Chrome real%s%s" % (" · rapido (sin FPS)" if a.rapido else "", " · modulos de " + papel if papel else ""))
    with sync_playwright() as p:
        nav = BV.lanzar(p)
        for f in elegidas:
            demo = ruta_demo(f, demos)
            if not demo:
                inf.aviso(f["nombre"], "su demo (%s) aun no existe: la pagina se salta" % f["demo"], a.estricto)
                continue
            print("\n--- %s  (%s) ---" % (f["nombre"], ", ".join(c for c in COMPROBACIONES if c in f["comprueba"])), flush=True)
            ruta, error = armar(f, demo, salida, papel)
            if not inf.ok(ruta is not None, f["nombre"], "la pagina de banco se arma", error or "", os.path.relpath(ruta, ROOT).replace("\\", "/") if ruta else ""):
                continue
            url = url_de(ruta)
            for perfil in perfiles:
                revisar_pagina(nav, f, perfil, url, salida, a, inf, tiles)
                capturar(nav, f, perfil, url, salida, inf, capturas)
                if "entrada" in f["comprueba"]:
                    revisar_entrada(nav, f, perfil, url, salida, a, inf, tiles)
                if "primer-cuadro" in f["comprueba"]:
                    revisar_primer_cuadro(nav, f, perfil, url, a, inf)
                if "fps" in f["comprueba"] and not a.rapido:
                    revisar_fps(nav, f, perfil, url, a, inf)
                if "reducido" in f["comprueba"]:
                    revisar_reducido(nav, f, perfil, url, salida, a, inf, tiles)
        nav.close()
    if not a.sin_hoja and capturas:
        hojas(capturas, tiles, salida)
        print("Hay que MIRARLAS ENTERAS: las medidas no ven si algo se ve mal.")
    print("tiempo: %d s" % (time.time() - t0))
    return inf.cerrar("Motor de papel · verificacion en Chrome real: " + ", ".join(f["nombre"] for f in elegidas))


if __name__ == "__main__":
    sys.exit(main())
