#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA Family Album sobre el motor de papel (prototipos/science-y2-life-stages/family-album-escena.js, que usa
prototipos/comun/destinos-escena.js) en un Chrome real. Es el mismo rigor que tools/verify_science_y2_ciencias.py para la version DOM,
adaptado a una mesa que se dibuja en un lienzo: lo que se toca son los botones del espejo de la escena (.pp-espejo__b) y donde esta
dibujada cada carta y cada pagina lo dice window.SAMSAN_DESTINOS_ESCENA() (en px de la ventana).

    python3 tools/build.py --boceto science-y2-life-stages/family-album-escena
    python3 tools/verify_science_y2_life_stages_escena.py                 # todo
    python3 tools/verify_science_y2_life_stages_escena.py ruta.html       # una copia rota a proposito (control negativo)
    --rapido      solo pc y celular, retos 1, 3 y el ultimo de cada ronda, sin partida completa ni FPS
    --sin-hojas   sin hojas de contacto
    --sin-fps     sin la medida de cuadros con la CPU frenada

Que comprueba, en 1366x768 (raton y teclado) y 390x844 (toque), y como aviso en 360x640 y 844x390:
  - los datos: cada reto declara una solucion que esta entre sus cartas y sus lugares, sin repetidos, todo en ingles;
  - la mesa es la escena del motor (no el modo sin Canvas) y cada carta y cada pagina tiene su boton del espejo, que cubre su dibujo;
  - zonas de toque de 44 px o mas, todo a la vista sin scroll (el dibujo y su boton), nada se pisa, contraste AA, sin desborde, nada de pixel art;
  - lo impreso: con rotulos:false las paginas no traen la palabra; con numeros, su numero; en rotular brilla la pagina pedida (y solo ella);
  - un error por reto: mensaje, sin NEXT, nada puesto, la carta vuelve a su sitio y ninguna pagina se mueve;
  - soltar en ningun sitio («Drop it on a place.») y Escape devuelven la carta;
  - un acierto por reto con el metodo que toca (arrastre con raton, con el dedo, tocar y tocar, teclado con Enter, teclado con flechas):
    la carta queda DIBUJADA DENTRO de su pagina, ya no se puede tomar, y solo queda puesto lo que se llevo;
  - el jefe de tres pasos marca cada paso hecho y el siguiente;
  - la escena quieta no dibuja cuadros (el reloj se duerme) y, con la CPU frenada x6, arrastrar va a 30 FPS o mas (percentil 5);
  - una partida completa hasta la pantalla final con una gema de papel por ronda; cero errores de JS.
Deja en _local/verif/science-y2-life-stages-escena/ una hoja de contacto por perfil y ronda para MIRARLAS TODAS. Sale con codigo 1 si algo falla.
"""
import os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as V
from playwright.sync_api import sync_playwright

CARPETA, NOMBRE, TITULO = "science-y2-life-stages", "family-album-escena", "The album is full"
_ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SIN_HOJAS = "--sin-hojas" in sys.argv
RAPIDO = "--rapido" in sys.argv
SIN_FPS = "--sin-fps" in sys.argv or RAPIDO
RUTA_ROTA = next((a for a in _ARGS if a.endswith(".html")), None)

caja = V.Caja()
errores_js = []

PIXELES_JS = """() => { const mal = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (/pixelated|crisp-edges/.test(cs.imageRendering) || cs.shapeRendering === 'crispEdges' || el.id === 'mundo')
      mal.push(el.tagName + '.' + String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className));
  }
  return mal.slice(0, 5); }"""

GEO_JS = """() => {
  const r = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  const pie = document.querySelector('.rp-pie'), c = document.querySelector('#dz-consigna'), q = document.querySelector('#dz-pregunta');
  const cajaP = document.querySelector('#rp-caja'), lz = document.querySelector('.dz-mesa canvas');
  const bot = p => [...document.querySelectorAll('.pp-espejo__b')].filter(b => !b.hidden && (b.dataset.nodo || '').startsWith(p))
    .map(b => Object.assign({ id: b.dataset.nodo.slice(2), nombre: b.getAttribute('aria-label') }, r(b)));
  const vivo = window.SAMSAN_DESTINOS_ESCENA ? window.SAMSAN_DESTINOS_ESCENA() : null;
  return { w: innerWidth, h: innerHeight, sy: scrollY, pie: pie ? r(pie) : null, consigna: c ? parseFloat(getComputedStyle(c).fontSize) : 0,
    pregunta: q ? { t: q.textContent, fs: parseFloat(getComputedStyle(q).fontSize), h: q.getBoundingClientRect().height } : null,
    caja: cajaP && !cajaP.hidden ? r(cajaP) : null, lienzo: lz ? r(lz) : null,
    bd: bot('d-'), bc: bot('c-'), pasos: [...document.querySelectorAll('.dz-paso')].map(o => o.className), vivo: vivo }; }"""


def centro(b):
    return b["x"] + b["w"] / 2, b["y"] + b["h"] / 2


def a_la_vista(b, g, tope):
    return b["x"] >= -0.5 and b["x"] + b["w"] <= g["w"] + 0.5 and b["y"] >= -0.5 and b["y"] + b["h"] <= tope + 0.5


def se_pisan(a, b, margen=1):
    return min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]) > margen and min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]) > margen


def dentro(p, b, holgura=1):
    return b["x"] - holgura <= p[0] <= b["x"] + b["w"] + holgura and b["y"] - holgura <= p[1] <= b["y"] + b["h"] + holgura


def foto(pg, ruta):
    try:
        pg.locator("#rp").screenshot(path=ruta)
    except Exception:
        pg.screenshot(path=ruta)
    return ruta


def por_id(lista, k):
    return next((x for x in lista if x["id"] == k), None)


def asentar(pg, ms=3500, cuadros=True):
    """Espera a que no haya gestos en curso (anim.vivas 0) y, si cuadros, a que la escena deje de dibujar. Devuelve True si se aquieto."""
    t0 = time.time()
    while (time.time() - t0) * 1000 < ms:
        v = pg.evaluate("() => window.SAMSAN_DESTINOS_ESCENA ? window.SAMSAN_DESTINOS_ESCENA() : null")
        if v and v.get("anim", {}).get("vivas", 0) == 0 and not v.get("tomada") and v.get("entrando", 0) == 0:
            if not cuadros:
                return True
            a = v["cuadros"]
            pg.wait_for_timeout(450)
            b = pg.evaluate("() => window.SAMSAN_DESTINOS_ESCENA().cuadros")
            if a == b:
                return True
        pg.wait_for_timeout(120)
    return False


def sel_c(c):
    return ".pp-espejo__b[data-nodo=\"c-%s\"]" % c


def sel_d(d):
    return ".pp-espejo__b[data-nodo=\"d-%s\"]" % d


def caja_de(pg, sel):
    b = pg.locator(sel).first.bounding_box()
    return {"x": b["x"], "y": b["y"], "w": b["width"], "h": b["height"]}


def mover(pg, perfil, ctx, src, dst, metodo):
    """Lleva la carta src (selector de su boton) al destino dst con el metodo pedido."""
    bs, bd = caja_de(pg, src), caja_de(pg, dst)
    sx, sy = centro(bs)
    dx, dy = centro(bd)
    if metodo == "arrastre-raton":
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move((sx + dx) / 2, (sy + dy) / 2, steps=6); pg.mouse.move(dx, dy, steps=6); pg.mouse.up()
    elif metodo == "arrastre-dedo":
        cdp = ctx.new_cdp_session(pg)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": sx, "y": sy}]})
        for k in range(1, 11):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": sx + (dx - sx) * k / 10, "y": sy + (dy - sy) * k / 10}]})
        pg.wait_for_timeout(200)      # el dedo se queda un momento: la carta termina de subir de debajo del dedo
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        cdp.detach()
    elif metodo == "tocar":
        if perfil == "pc":
            pg.locator(src).first.click(); pg.wait_for_timeout(120); pg.locator(dst).first.click()
        else:
            pg.touchscreen.tap(sx, sy); pg.wait_for_timeout(450)          # mas de 350 ms: el segundo toque no es un doble toque
            pg.touchscreen.tap(*centro(caja_de(pg, dst)))
    elif metodo == "flechas":
        pg.locator(src).first.focus(); pg.keyboard.press("Enter")
        objetivo = pg.locator(dst).first.get_attribute("data-nodo")
        for tecla in ["ArrowUp"] + ["ArrowRight"] * 8:
            pg.keyboard.press(tecla)
            if pg.evaluate("() => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.nodo : null") == objetivo:
                break
        pg.keyboard.press("Enter")
    else:   # teclado: Tab hasta el lugar equivale a darle el foco
        pg.locator(src).first.focus(); pg.keyboard.press("Enter")
        pg.locator(dst).first.focus(); pg.keyboard.press("Enter")
    pg.wait_for_timeout(200)


def esperar_sig(pg):
    try:
        pg.wait_for_selector("#rp-sig:not([hidden])", timeout=3000)
        return True
    except Exception:
        return False


def pasos_de(it):
    if it["t"] == "jefe":
        return [(p["carta"], p["destino"]) for p in it["pasos"]]
    return [(it["palabra"] if it["t"] == "rotular" else it["carta"], it["destino"])]


# ----------------------------------------------------------------------------------------------------------------------
def revisar_datos(datos):
    d = "datos"
    rondas = datos["rondas"]
    caja.comprobar(len(rondas) == 4, d, "tiene 4 rondas", len(rondas))
    caja.comprobar(datos.get("motor") == "escena", d, "la pagina usa destinos-escena (no la version DOM)", datos.get("motor"))
    for r, ronda in enumerate(rondas, 1):
        caja.comprobar(len(ronda["items"]) in (3, 8), "%s R%d" % (d, r), "8 retos (3 en el jefe)", len(ronda["items"]))
        for i, it in enumerate(ronda["items"], 1):
            dd = "%s R%d·%d" % (d, r, i)
            for campo in ("texto", "voz", "bien"):
                caja.comprobar(bool(it.get(campo)) and re.match(r"^[\x20-\x7e¿?!']+$", it[campo]) is not None, dd, "«%s» esta escrito y es solo ingles" % campo, it.get(campo))
            cartas, dest = it["cartas"], it.get("destinos") or list(datos["destinos"].keys())
            caja.comprobar(len(set(cartas)) == len(cartas) and 1 <= len(cartas) <= 4, dd, "la linea trae de 1 a 4 cartas sin repetir", cartas)
            caja.comprobar(len(dest) >= 2 and len(set(dest)) == len(dest), dd, "hay al menos 2 lugares, sin repetir", dest)
            pasos = it["pasos"] if it["t"] == "jefe" else [it]
            caja.comprobar(len(pasos) == (3 if it["t"] == "jefe" else 1), dd, "el jefe tiene 3 pasos y los demas uno", len(pasos))
            usadas = []
            for p in pasos:
                carta = p["palabra"] if it["t"] == "rotular" else p["carta"]
                caja.comprobar(carta in cartas, dd, "la carta de la solucion esta en la linea", carta)
                caja.comprobar(p["destino"] in dest, dd, "el lugar de la solucion esta a la vista", p["destino"])
                if it["t"] != "rotular":
                    caja.comprobar(carta in datos["cartas"], dd, "la carta existe", carta)
                usadas.append(carta)
            caja.comprobar(len(set(usadas)) == len(usadas), dd, "ninguna carta se usa dos veces en el jefe", usadas)
            caja.comprobar(any(x not in [p["destino"] for p in pasos] + (it.get("validos") or []) for x in dest), dd, "hay un lugar equivocado para probar el error")


# ----------------------------------------------------------------------------------------------------------------------
def abrir(ctx, url, perfil, ronda, i):
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errores_js.append("[%s R%d·%d] %s" % (perfil, ronda, i + 1, e)))
    pg.on("console", lambda m: errores_js.append("[%s R%d·%d] consola: %s" % (perfil, ronda, i + 1, m.text)) if m.type == "error" else None)
    pg.set_default_timeout(4000)
    pg.goto("%s#r%di%d" % (url, ronda, i))
    pg.click("#play")
    pg.wait_for_selector(".dz-mesa", timeout=8000)
    pg.wait_for_timeout(250)
    asentar(pg, 2500, cuadros=False)
    return pg


def geo_basica(g, donde, it, datos, ob, tope, momento):
    """Botones del espejo y dibujos: a la vista, de 44 px o mas, sin pisarse, y cada boton sobre su dibujo."""
    v = g["vivo"] or {"cartas": [], "destinos": []}
    libres = [x for x in v["cartas"] if not x.get("puesta")]
    botones = g["bd"] + g["bc"]
    chicas = [x["id"] for x in botones if x["w"] < V.TOQUE_MIN - 0.5 or x["h"] < V.TOQUE_MIN - 0.5]
    caja.comprobar(not chicas, donde, "%s: lugares y cartas miden 44 px o mas" % momento, chicas, ob)
    fuera = [x["id"] for x in botones + v["destinos"] + libres if not a_la_vista(x, g, tope)]
    caja.comprobar(not fuera, donde, "%s: lugares y cartas (dibujo y boton) se ven enteros sin scroll, sobre la barra" % momento, fuera[:4], ob)
    pisados = [(a["id"], b["id"]) for k, a in enumerate(botones) for b in botones[k + 1:] if se_pisan(a, b)]
    caja.comprobar(not pisados, donde, "%s: ningun lugar ni carta se pisa" % momento, pisados[:3], ob)
    mal = []
    for x in v["destinos"] + libres:
        b = por_id(g["bd"] if x in v["destinos"] else g["bc"], x["id"])
        if not b or not x.get("w") or not dentro((x["cx"], x["cy"]), b, 2) or not dentro(centro(b), {"x": x["x"], "y": x["y"], "w": x["w"], "h": x["h"]}, 2):
            mal.append(x["id"])
    caja.comprobar(not mal, donde, "%s: cada boton del espejo esta sobre el dibujo de su carta o pagina" % momento, mal[:4], ob)
    if g["lienzo"]:
        caja.comprobar(a_la_vista(g["lienzo"], g, tope), donde, "%s: la mesa (el lienzo) se ve entera sobre la barra" % momento, g["lienzo"], ob)


def reto(ctx, url, perfil, datos, ronda, i, it, carpeta, tiles):
    ob = perfil in V.OBLIGATORIOS
    donde = "%s R%d·%d (%s)" % (perfil, ronda, i + 1, it["texto"][:40])
    pg = abrir(ctx, url, perfil, ronda, i)
    g = pg.evaluate(GEO_JS)
    v = g["vivo"]
    tope = g["pie"]["y"] if g["pie"] else g["h"]

    # ----- A. al empezar -----
    caja.comprobar(bool(v) and v.get("modo") == "escena", donde, "la mesa es la escena del motor de papel", (v or {}).get("modo"))
    if not v or v.get("modo") != "escena":
        pg.close(); return
    visibles = it.get("destinos") or list(datos["destinos"].keys())
    caja.comprobar(sorted(x["id"] for x in v["destinos"]) == sorted(visibles), donde, "las paginas son las del reto", [x["id"] for x in v["destinos"]])
    caja.comprobar(sorted(x["id"] for x in v["cartas"]) == sorted(it["cartas"]), donde, "la tira trae las cartas del reto", [x["id"] for x in v["cartas"]])
    caja.comprobar(sorted(x["id"] for x in g["bd"]) == sorted(visibles) and sorted(x["id"] for x in g["bc"]) == sorted(it["cartas"]), donde,
                   "cada pagina y cada carta tiene su boton (teclado y lector de pantalla)", [x["id"] for x in g["bd"] + g["bc"]], ob)
    caja.comprobar(all(x["nombre"] for x in g["bd"] + g["bc"]), donde, "cada boton tiene nombre accesible", obligatorio=ob)
    caja.comprobar(g["consigna"] >= 18, donde, "consigna de 18 px o mas", g["consigna"], ob)
    geo_basica(g, donde, it, datos, ob, tope, "al empezar")
    if it.get("pregunta"):
        q = g["pregunta"]
        caja.comprobar(bool(q) and q["t"] == it["pregunta"] and q["h"] > 0 and q["fs"] >= 15, donde, "la pregunta de guia se ve (15 px o mas)", q, ob)
    if it["t"] == "jefe":
        caja.comprobar(len(g["pasos"]) == 3 and "is-ahora" in g["pasos"][0], donde, "el jefe muestra sus 3 pasos y marca el primero", g["pasos"])
    rot = it.get("rotulos") is not False
    caja.comprobar(all((x["pie"] == (datos["destinos"][x["id"]]["n"] if rot else "")) for x in v["destinos"]), donde,
                   "las paginas traen su palabra solo si rotulos (si no, la palabra es la respuesta)", [x["pie"] for x in v["destinos"]], ob)
    if it.get("numeros"):
        caja.comprobar([x["numero"] for x in sorted(v["destinos"], key=lambda z: visibles.index(z["id"]))] == list(range(1, len(visibles) + 1)), donde,
                       "las paginas van numeradas en orden", [x["numero"] for x in v["destinos"]], ob)
    brillan = sorted(x["id"] for x in v["destinos"] if x["brilla"])
    if it["t"] == "rotular":
        caja.comprobar(brillan == [it["destino"]], donde, "brilla la pagina pedida (the glowing picture) y solo ella", brillan, ob)
    elif it.get("medio"):
        caja.comprobar(brillan == [it["destino"]], donde, "reto de ayuda: brilla la pagina pedida", brillan, ob)
    else:
        caja.comprobar(not brillan, donde, "nada brilla al empezar (la pista no se regala)", brillan, ob)
    caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "ninguna parte de la pantalla es pixel art", pg.evaluate(PIXELES_JS), ob)
    a = V.auditar(pg, perfil)
    caja.comprobar(not a["contraste"], donde, "contraste AA", a["contraste"][:2], ob)
    caja.comprobar(not a["toque"], donde, "ninguna zona tocable de menos de 44 px", ["%s %s %dx%d" % (x["elemento"].split(".")[-1], x["etiqueta"], x["ancho"], x["alto"]) for x in a["toque"][:3]], ob)
    caja.comprobar(a["desborde"] == 0, donde, "sin desborde horizontal", a["desborde"], ob)
    caja.comprobar(g["sy"] == 0, donde, "la pagina no se desplazo para mostrar el reto", g["sy"], ob)
    if it["t"] != "rotular" and not it.get("medio"):
        caja.comprobar(asentar(pg, 3000), donde, "la escena quieta deja de dibujar (0 cuadros: el reloj se duerme)", pg.evaluate("() => window.SAMSAN_DESTINOS_ESCENA().anim"), ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_A.png" % (perfil, ronda, i + 1))))
    casas = {x["id"]: (x["lx"], x["ly"]) for x in v["cartas"]}   # respecto al lienzo: no cambian si la pagina se desplaza
    paginas0 = {x["id"]: (x["lx"], x["ly"]) for x in v["destinos"]}

    def volvio(vv):
        return all(abs(x["lx"] - casas[x["id"]][0]) <= 2 and abs(x["ly"] - casas[x["id"]][1]) <= 2 for x in vv["cartas"])

    # ----- B. soltar en ningun sitio y Escape (solo en el segundo reto de cada ronda) -----
    carta0, dest0 = pasos_de(it)[0]
    if i == 1 and ob:
        bs = caja_de(pg, sel_c(carta0)); sx, sy = centro(bs)
        lz = g["lienzo"]
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move(lz["x"] + 8, lz["y"] + lz["h"] - 6, steps=10); pg.mouse.up()
        pg.wait_for_timeout(200); asentar(pg, 2500, cuadros=False)
        vv = pg.evaluate(GEO_JS)["vivo"]
        caja.comprobar("Drop it on a place" in pg.inner_text("#rp-msg"), donde, "soltar fuera de las paginas dice «Drop it on a place.»", pg.inner_text("#rp-msg"), ob)
        caja.comprobar(volvio(vv) and not any(x["puesta"] for x in vv["cartas"]), donde, "soltar fuera devuelve la carta a su sitio", [(x["id"], round(x["lx"]), round(x["ly"])) for x in vv["cartas"]], ob)
        pg.locator(sel_c(carta0)).first.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
        tomada = pg.evaluate("() => window.SAMSAN_DESTINOS_ESCENA().tomada")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200); asentar(pg, 2500, cuadros=False)
        vv = pg.evaluate(GEO_JS)["vivo"]
        caja.comprobar(tomada == carta0 and vv["tomada"] is None and volvio(vv), donde, "Enter toma la carta y Escape la devuelve", (tomada, vv["tomada"]), ob)

    # ----- C. un error -----
    if it["t"] == "rotular":
        mala = next(c for c in it["cartas"] if c != carta0)
        pg.locator(sel_c(mala)).first.click(); pg.wait_for_timeout(120); pg.locator(sel_d(dest0)).first.click()
    else:
        malo = next(x for x in visibles if x != dest0 and x not in (it.get("validos") or []))
        pg.locator(sel_c(carta0)).first.click(); pg.wait_for_timeout(120); pg.locator(sel_d(malo)).first.click()
    pg.wait_for_timeout(250)
    asentar(pg, 3000, cuadros=False)
    msg = pg.inner_text("#rp-msg")
    caja.comprobar("Oops" in msg or "listen" in msg.lower(), donde, "un error muestra un mensaje", msg, ob)
    caja.comprobar(pg.is_hidden("#rp-sig"), donde, "tras un error no aparece NEXT", obligatorio=ob)
    g2 = pg.evaluate(GEO_JS)
    v2 = g2["vivo"]
    caja.comprobar(not any(x["puesta"] for x in v2["cartas"]), donde, "tras un error no queda nada puesto en ninguna pagina", [x["puesta"] for x in v2["cartas"]], ob)
    caja.comprobar(volvio(v2) and all(x["tomable"] and x["boton"] for x in v2["cartas"]), donde, "tras un error la carta vuelve a su sitio y todas se pueden tomar",
                   [(x["id"], round(x["lx"] - casas[x["id"]][0]), round(x["ly"] - casas[x["id"]][1]), x["tomable"]) for x in v2["cartas"]], ob)
    movidas = [x["id"] for x in v2["destinos"] if abs(x["lx"] - paginas0[x["id"]][0]) > 2 or abs(x["ly"] - paginas0[x["id"]][1]) > 2]
    caja.comprobar(not movidas, donde, "tras un error ninguna pagina se mueve de su sitio", movidas, ob)
    tope2 = g2["pie"]["y"] if g2["pie"] else g2["h"]
    geo_basica(g2, donde, it, datos, ob, tope2, "tras un error")
    caja.comprobar(g2["caja"] is not None and g2["caja"]["y"] >= -0.5 and g2["caja"]["y"] + g2["caja"]["h"] <= tope2 + 0.5, donde, "la caja de pista se lee entera sobre la barra fija", "caja %s barra en %.0f" % (g2["caja"], tope2), ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_B.png" % (perfil, ronda, i + 1))))

    # ----- D. el acierto, con el metodo que toca -----
    # Artefacto de la herramienta (no del juego): un toque simulado justo despues de un arrastre simulado por CDP no genera el clic;
    # por eso en el celular el orden es dedo → teclado → toque.
    metodos = ["arrastre-raton", "tocar", "teclado", "flechas"] if perfil == "pc" else ["arrastre-dedo", "teclado", "tocar"]
    metodo = metodos[i % len(metodos)] if ob else "tocar"
    pasos = pasos_de(it)
    for k, (carta, dest) in enumerate(pasos):
        mover(pg, perfil, ctx, sel_c(carta), sel_d(dest), metodo)
        if it["t"] == "jefe" and k < len(pasos) - 1:
            asentar(pg, 2500, cuadros=False)
            g3 = pg.evaluate(GEO_JS)
            caja.comprobar("is-hecho" in g3["pasos"][k] and "is-ahora" in g3["pasos"][k + 1], donde + " paso %d" % (k + 1), "el paso queda hecho y el siguiente se marca", g3["pasos"][k:k + 2], ob)
            tope3 = g3["pie"]["y"] if g3["pie"] else g3["h"]
            libres = [x for x in g3["vivo"]["cartas"] if not x["puesta"]]
            tapadas = [x["id"] for x in g3["bd"] + g3["bc"] + libres if not a_la_vista(x, g3, tope3)]
            caja.comprobar(not tapadas, donde + " paso %d" % (k + 1), "tras el paso todo sigue a la vista sobre la barra ya crecida", tapadas, ob)
    llego = esperar_sig(pg)
    caja.comprobar(llego, donde, "el acierto con «%s» termina el reto" % metodo, pg.inner_text("#rp-msg"), ob)
    quieta = asentar(pg, 4000)
    g4 = pg.evaluate(GEO_JS)
    v4 = g4["vivo"]
    if llego:
        for carta, dest in pasos:
            c = por_id(v4["cartas"], carta); d = por_id(v4["destinos"], dest)
            caja.comprobar(c["puesta"] == dest, donde, "la carta «%s» quedo puesta en «%s»" % (carta, dest), c["puesta"], ob)
            caja.comprobar(dentro((c["cx"], c["cy"]), d, 1) and c["w"] <= d["w"] + 2, donde, "la carta «%s» quedo dibujada dentro de su pagina" % carta,
                           "centro %.0f,%.0f pagina %.0f,%.0f %.0fx%.0f" % (c["cx"], c["cy"], d["x"], d["y"], d["w"], d["h"]), ob)
            caja.comprobar(not c["tomable"] and not c["boton"], donde, "la carta puesta ya no se puede tomar", (c["tomable"], c["boton"]), ob)
        caja.comprobar(sum(1 for x in v4["cartas"] if x["puesta"]) == len(pasos), donde, "solo queda puesto lo que se llevo", [x["puesta"] for x in v4["cartas"]], ob)
        resto = [x for x in v4["cartas"] if not x["puesta"]]
        caja.comprobar(volvio({"cartas": resto}), donde, "las demas cartas siguen en la tira", [(x["id"], round(x["lx"] - casas[x["id"]][0]), round(x["ly"] - casas[x["id"]][1])) for x in resto], ob)
        caja.comprobar(v4["bloqueada"], donde, "el reto hecho ya no deja tomar cartas", obligatorio=ob)
        caja.comprobar(quieta, donde, "tras la celebracion la escena se duerme (0 cuadros)", v4["anim"], ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_C.png" % (perfil, ronda, i + 1))))
    pg.close()


# ----------------------------------------------------------------------------------------------------------------------
FPS_JS = """() => new Promise(res => { const t = []; let a = performance.now(), fin = a + 2200;
  function f(n) { t.push(n - a); a = n; if (n < fin) requestAnimationFrame(f); else res(t); } requestAnimationFrame(f); })"""


def medir_fps(nav, url, perfil):
    """Arrastra una carta de ida y vuelta con la CPU frenada x6 mientras se cuentan los cuadros (percentil 5 de FPS)."""
    ob = perfil in V.OBLIGATORIOS
    ctx = nav.new_context(**V.PERFILES[perfil])
    pg = abrir(ctx, url, perfil, 2, 0)
    asentar(pg, 2500)
    cdp = ctx.new_cdp_session(pg)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 6})
    it_c = pg.evaluate("() => window.SAMSAN_DESTINOS.rondas[1].items[0].cartas[1]")
    bs = caja_de(pg, sel_c(it_c)); sx, sy = centro(bs)
    lz = pg.evaluate("() => { const b = document.querySelector('.dz-mesa canvas').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }")
    promesa = pg.evaluate_handle(FPS_JS)
    pg.mouse.move(sx, sy); pg.mouse.down()
    for k in range(1, 61):
        f = k / 60.0
        pg.mouse.move(lz["x"] + lz["w"] * (0.15 + 0.7 * f), lz["y"] + lz["h"] * (0.35 + 0.25 * (1 - abs(2 * f - 1))))
    t = promesa.json_value()
    pg.mouse.move(sx, sy); pg.mouse.up()
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
    t = sorted(x for x in t[2:] if x > 0)
    p5 = 1000.0 / t[int(len(t) * 0.95) - 1] if t else 0
    caja.comprobar(p5 >= 30, "%s FPS" % perfil, "arrastrar con la CPU frenada x6 va a 30 FPS o mas (percentil 5)", "p5 %.1f FPS en %d cuadros" % (p5, len(t)), ob)
    print("FPS %s: percentil 5 = %.1f (%d cuadros, mediana %.1f ms)" % (perfil, p5, len(t), t[len(t) // 2] if t else 0))
    ctx.close()


def partida_completa(nav, url, perfil, datos):
    ob = perfil in V.OBLIGATORIOS
    ctx, pg = V.pagina(nav, perfil, url, errores_js)
    donde = "%s partida completa" % perfil
    pg.click("#play")
    pg.click(".rp-nivel[data-ronda='0']"); pg.click("#rp-go")
    n = len(datos["rondas"])
    try:
        for r, ronda in enumerate(datos["rondas"], 1):
            for i, it in enumerate(ronda["items"]):
                dd = "%s R%d·%d" % (donde, r, i + 1)
                pg.wait_for_selector(".pp-espejo__b[data-nodo^='c-']", timeout=4000)
                for carta, dest in pasos_de(it):
                    pg.locator(sel_c(carta)).first.click(); pg.wait_for_timeout(60); pg.locator(sel_d(dest)).first.click(); pg.wait_for_timeout(120)
                if not caja.comprobar(esperar_sig(pg), dd, "el acierto avanza", pg.inner_text("#rp-msg"), ob):
                    return ctx.close()
                pg.click("#rp-sig")
            pg.wait_for_selector("#rp-seguir", timeout=4000)
            if r < n:
                caja.comprobar("%d of %d" % (r, n) in pg.inner_text(".rp-consigna"), donde, "tras la ronda %d hay %d gema/s de %d" % (r, r, n), pg.inner_text(".rp-consigna"), ob)
                pg.click("#rp-seguir"); pg.click("#rp-go")
            else:
                pg.click("#rp-seguir")
        pg.wait_for_selector(".proto-final", timeout=5000)
        caja.comprobar(TITULO in pg.inner_text(".proto-final h2"), donde, "pantalla final", pg.inner_text(".proto-final h2"), ob)
        caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "la pantalla final no es pixel art", pg.evaluate(PIXELES_JS), ob)
        caja.comprobar(pg.locator(".proto-final .pp-icono img").count() == n, donde, "la pantalla final muestra una gema de papel por ronda (%d)" % n, pg.locator(".proto-final .pp-icono img").count(), ob)
        caja.comprobar(pg.locator(".pp-escena").count() == 0, donde, "al salir de los retos no queda ninguna escena viva", pg.locator(".pp-escena").count(), ob)
    except Exception as e:
        caja.comprobar(False, donde, "la partida llega hasta el final", str(e).splitlines()[0], ob)
    ctx.close()


def main():
    t0 = time.time()
    url = ("file:///" + os.path.abspath(RUTA_ROTA).replace("\\", "/")) if RUTA_ROTA else V.url_de(CARPETA, NOMBRE)
    carpeta = V.carpeta(CARPETA + "-escena")
    with sync_playwright() as p:
        nav = V.lanzar(p)
        ctx0, pg0 = V.pagina(nav, "pc", url, errores_js)
        pg0.wait_for_selector("#play", timeout=8000)
        datos = pg0.evaluate("window.SAMSAN_DESTINOS")
        caja.comprobar(bool(datos) and len(datos["rondas"]) == 4, "carga", "el boceto trae sus 4 rondas")
        caja.comprobar(not pg0.evaluate(PIXELES_JS), "carga", "la pantalla inicial no es pixel art", pg0.evaluate(PIXELES_JS))
        caja.comprobar(pg0.locator(".pp-inicio__muneco canvas").count() >= 1, "carga", "la pantalla inicial muestra su ilustracion de papel")
        pg0.click("#play"); pg0.wait_for_selector(".rp-nivel", timeout=4000)
        caja.comprobar(pg0.locator(".rp-nivel").count() == 4, "carga", "el menu trae 4 rondas")
        ctx0.close()
        if not datos:
            nav.close()
            sys.exit(caja.cerrar("Family Album (escena): no cargo"))
        revisar_datos(datos)
        hojas = {}
        for perfil in V.PERFILES:
            obligatorio = perfil in V.OBLIGATORIOS
            if RAPIDO and not obligatorio:
                continue
            ctx = nav.new_context(**V.PERFILES[perfil])
            for r, ronda in enumerate(datos["rondas"], 1):
                n_items = len(ronda["items"])
                muestra = set(range(n_items)) if obligatorio and not RAPIDO else ({0, min(2, n_items - 1), n_items - 1} if RAPIDO else {0, n_items - 1})
                for i, it in enumerate(ronda["items"]):
                    if i not in muestra:
                        continue
                    tiles = hojas.setdefault((perfil, r), [])
                    try:
                        reto(ctx, url, perfil, datos, r, i, it, carpeta, tiles)
                    except Exception as e:
                        caja.comprobar(False, "%s R%d·%d" % (perfil, r, i + 1), "el reto se puede jugar hasta el final", str(e).strip().splitlines()[0][:110], obligatorio)
                        for pagina in list(ctx.pages):
                            try:
                                pagina.close()
                            except Exception:
                                pass
            ctx.close()
        if not SIN_HOJAS:
            for (perfil, r), tiles in hojas.items():
                rotulos = [os.path.basename(t)[:-4] for t in tiles]
                print("hoja de contacto:", V.hoja_contacto(tiles, rotulos, os.path.join(carpeta, "hoja-%s-r%d.png" % (perfil, r))))
        if not SIN_FPS:
            for perfil in V.OBLIGATORIOS:
                medir_fps(nav, url, perfil)
        if not RAPIDO:
            for perfil in V.OBLIGATORIOS:
                partida_completa(nav, url, perfil, datos)
        nav.close()
    caja.comprobar(not errores_js, "consola", "cero errores de JS", errores_js[:3])
    print("tiempo: %d s" % (time.time() - t0))
    sys.exit(caja.cerrar("Family Album sobre el motor de papel · verificacion en Chrome real"))


if __name__ == "__main__":
    main()
