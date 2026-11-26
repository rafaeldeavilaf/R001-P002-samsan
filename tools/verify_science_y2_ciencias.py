#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA los cinco bocetos de papel de Science Y2 (los de prototipos/comun/destinos.js y el banco de pruebas de Materials) en un Chrome real.

    python3 tools/build.py
    python3 tools/verify_science_y2_ciencias.py                       # los cinco
    python3 tools/verify_science_y2_ciencias.py habitats              # uno: life-stages, animal-babies, healthy-habits, habitats, materials
    python3 tools/verify_science_y2_ciencias.py habitats ruta.html    # una copia rota a proposito (control negativo)

Que comprueba, en 1366×768 (raton y teclado) y 390×844 (toque), y como aviso en 360×640 y 844×390:
  - los datos: cada reto declara una solucion que esta entre sus cartas y sus lugares, sin repetidos, todo en ingles;
  - zonas de toque de 44 px o mas, todo a la vista sin scroll, ningun lugar ni carta se pisa, contraste AA, sin desborde de lado;
  - ninguna pantalla es pixel art (Rafael lo rechazo en Paper Pal);
  - un error por reto: mensaje, sin NEXT, nada puesto, la carta sigue en su sitio y nada se mueve;
  - un acierto por reto con el metodo que toca (arrastrar con raton, con el dedo, teclado o tocar y tocar): la carta queda DENTRO de su lugar;
  - los cuatro tipos de ronda (poner, rotular, jefe de tres pasos; en Materials probar y trabajo) y una partida completa hasta la pantalla final;
  - cero errores de JS.
Deja en _local/verif/<carpeta>/ una hoja de contacto por perfil y ronda (reto × estado) para MIRARLAS TODAS. Sale con codigo 1 si algo falla.
"""
import os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as V
from playwright.sync_api import sync_playwright

BOCETOS = {
    "life-stages": ("science-y2-life-stages", "family-album", "destinos", "Family Album"),
    "animal-babies": ("science-y2-animal-babies", "night-barn", "destinos", "Night Barn"),
    "healthy-habits": ("science-y2-healthy-habits", "my-healthy-day", "destinos", "My Healthy Day"),
    "habitats": ("science-y2-habitats", "home-for-everyone", "destinos", "Home for Everyone"),
    "materials": ("science-y2-materials", "test-bench", "banco", "Test Bench"),
}
_ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SIN_HOJAS = "--sin-hojas" in sys.argv
RAPIDO = "--rapido" in sys.argv      # control negativo: solo los perfiles obligatorios y los retos 1, 3 y el ultimo; sin partida completa
ELEGIDOS = [a for a in _ARGS if a in BOCETOS] or list(BOCETOS)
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
  const pie = document.querySelector('.rp-pie'), c = document.querySelector('#dz-consigna, #tb-consigna'), q = document.querySelector('#dz-pregunta, #tb-pregunta');
  const cajaP = document.querySelector('#rp-caja');
  const sel = (s, f) => [...document.querySelectorAll(s)].map(e => Object.assign(f(e), r(e)));
  return { w: innerWidth, h: innerHeight, pie: pie ? r(pie) : null, consigna: c ? parseFloat(getComputedStyle(c).fontSize) : 0,
    pregunta: q ? { t: q.textContent, fs: parseFloat(getComputedStyle(q).fontSize), h: q.getBoundingClientRect().height } : null,
    caja: cajaP && !cajaP.hidden ? r(cajaP) : null,
    destinos: sel('.dz-destino', e => ({ id: e.dataset.destino, puestos: e.querySelectorAll('[data-puesto]').length, rotulo: (e.querySelector('.dz-rotulo') || {}).textContent || '' })),
    cartas: sel('.dz-carta', e => ({ id: e.dataset.carta, oculto: e.style.visibility === 'hidden' })),
    pasos: [...document.querySelectorAll('.dz-paso')].map(o => o.className),
    herr: sel('.tb-herr', e => ({ id: e.dataset.herr })), objs: sel('.tb-obj', e => ({ id: e.dataset.obj })), cestas: sel('.tb-cesta', e => ({ id: e.dataset.cesta })),
    job: sel('.tb-trabajo', e => ({ id: 'job' })), res: (document.querySelector('#tb-res') || {}).textContent || '' }; }"""


def centro(b):
    w, h = b.get("w", b.get("width")), b.get("h", b.get("height"))
    return b["x"] + w / 2, b["y"] + h / 2


def a_la_vista(b, g, tope):
    return b["x"] >= -0.5 and b["x"] + b["w"] <= g["w"] + 0.5 and b["y"] >= -0.5 and b["y"] + b["h"] <= tope + 0.5


def se_pisan(a, b, margen=1):
    return min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]) > margen and min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]) > margen


def foto(pg, ruta):
    try:
        pg.locator("#rp").screenshot(path=ruta)
    except Exception:
        pg.screenshot(path=ruta)
    return ruta


def estable(pg, sel):
    """La caja de un elemento cuando deja de moverse (la pagina puede estar desplazandose suave para mostrar el mensaje)."""
    ant = None
    for _ in range(12):
        b = pg.locator(sel).first.bounding_box()
        if ant is not None and abs(b["x"] - ant["x"]) < 0.5 and abs(b["y"] - ant["y"]) < 0.5:
            return b
        ant = b
        pg.wait_for_timeout(120)
    return ant


def mover(pg, perfil, ctx, src, dst, metodo):
    """Lleva el elemento src (selector) a dst (selector) con el metodo pedido."""
    bs, bd = estable(pg, src), estable(pg, dst)
    sx, sy = centro(bs)
    dx, dy = centro(bd)
    if metodo == "arrastre-raton":
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move((sx + dx) / 2, (sy + dy) / 2, steps=6); pg.mouse.move(dx, dy, steps=6); pg.mouse.up()
    elif metodo == "arrastre-dedo":
        cdp = ctx.new_cdp_session(pg)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": sx, "y": sy}]})
        for k in range(1, 9):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": sx + (dx - sx) * k / 8, "y": sy + (dy - sy) * k / 8}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    elif metodo == "tocar":
        if perfil == "pc":
            pg.locator(src).first.click(); pg.locator(dst).first.click()
        else:
            pg.touchscreen.tap(sx, sy); pg.wait_for_timeout(120)
            bd = estable(pg, dst)     # al elegir, el mensaje puede mover la pagina: se mide de nuevo
            pg.touchscreen.tap(*centro(bd))
    else:   # teclado
        pg.locator(src).first.focus(); pg.keyboard.press("Enter")
        pg.locator(dst).first.focus(); pg.keyboard.press("Enter")
    pg.wait_for_timeout(250)


def esperar_sig(pg):
    try:
        pg.wait_for_selector("#rp-sig:not([hidden])", timeout=3000)
        return True
    except Exception:
        return False


def sel_carta(c):
    return ".dz-carta[data-carta=\"%s\"]" % c


def sel_dest(d):
    return ".dz-destino[data-destino=\"%s\"]" % d


# ----------------------------------------------------------------------------------------------------------------------
# Los datos (sin navegador)
# ----------------------------------------------------------------------------------------------------------------------
def revisar_datos(nombre, tipo, datos):
    d = "%s datos" % nombre
    rondas = datos["rondas"]
    caja.comprobar(len(rondas) == 4, d, "tiene 4 rondas", len(rondas))
    for r, ronda in enumerate(rondas, 1):
        caja.comprobar(len(ronda["items"]) in (3, 8), "%s R%d" % (d, r), "8 retos (3 en el jefe)", len(ronda["items"]))
        for i, it in enumerate(ronda["items"], 1):
            dd = "%s R%d·%d" % (d, r, i)
            for campo in ("texto", "voz", "bien"):
                caja.comprobar(bool(it.get(campo)) and re.match(r"^[\x20-\x7e¿?!']+$", it[campo]) is not None, dd, "«%s» esta escrito y es solo ingles" % campo, it.get(campo))
            if tipo == "destinos":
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
                # hay donde equivocarse: un lugar que no es el de la solucion
                caja.comprobar(any(x not in [p["destino"] for p in pasos] + (it.get("validos") or []) for x in dest), dd, "hay un lugar equivocado para probar el error")
            else:
                if it["t"] == "probar":
                    caja.comprobar(it["propiedad"] == datos["objetos"][it["objeto"]][it["herramienta"]] and it["propiedad"] in it["cestas"], dd, "la propiedad sale de la tabla y esta en las cestas", it["propiedad"])
                    caja.comprobar(it["herramienta"] in it["herramientas"], dd, "la herramienta del reto esta a la vista", it["herramienta"])
                else:
                    ok = [c for c in it["candidatos"] if datos["objetos"][c][it["herramienta"]] == it["propiedad"]]
                    caja.comprobar(ok == [it["objeto"]], dd, "un solo candidato sirve para el trabajo", ok)


# ----------------------------------------------------------------------------------------------------------------------
# Un reto (destinos)
# ----------------------------------------------------------------------------------------------------------------------
def abrir(ctx, url, ronda, i):
    pg = ctx.new_page()
    pg.set_default_timeout(4000)   # un boton tapado o inexistente debe fallar rapido, no colgar 30 s por clic
    pg.goto("%s#r%di%d" % (url, ronda, i))
    pg.click("#play")
    pg.wait_for_selector(".dz-destino, .tb-obj", timeout=8000)
    pg.wait_for_timeout(300)
    return pg


def pasos_de(it):
    if it["t"] == "jefe":
        return [(p["carta"], p["destino"]) for p in it["pasos"]]
    return [(it["palabra"] if it["t"] == "rotular" else it["carta"], it["destino"])]


def reto_destinos(ctx, url, perfil, datos, ronda, i, it, carpeta, tiles):
    ob = perfil in V.OBLIGATORIOS
    donde = "%s R%d·%d (%s)" % (perfil, ronda, i + 1, it["texto"][:40])
    pg = abrir(ctx, url, ronda, i)
    g = pg.evaluate(GEO_JS)
    tope = g["pie"]["y"] if g["pie"] else g["h"]

    # ----- A. al empezar -----
    caja.comprobar(len(g["destinos"]) >= 2 and len(g["cartas"]) >= 1, donde, "los lugares y las cartas cargaron")
    caja.comprobar(g["consigna"] >= 18, donde, "consigna de 18 px o mas", g["consigna"], ob)
    visibles = it.get("destinos") or list(datos["destinos"].keys())
    caja.comprobar(sorted(x["id"] for x in g["destinos"]) == sorted(visibles), donde, "los lugares son los del reto", [x["id"] for x in g["destinos"]])
    caja.comprobar(sorted(x["id"] for x in g["cartas"]) == sorted(it["cartas"]), donde, "la linea trae las cartas del reto", [x["id"] for x in g["cartas"]])
    chicas = [x["id"] for x in g["destinos"] + g["cartas"] if x["w"] < V.TOQUE_MIN - 0.5 or x["h"] < V.TOQUE_MIN - 0.5]
    caja.comprobar(not chicas, donde, "lugares y cartas miden 44 px o mas", chicas, ob)
    fuera = [x["id"] for x in g["destinos"] + g["cartas"] if not a_la_vista(x, g, tope)]
    caja.comprobar(not fuera, donde, "lugares y cartas se ven enteros sin hacer scroll", fuera, ob)
    todos = g["destinos"] + g["cartas"]
    pisados = [(a["id"], b["id"]) for k, a in enumerate(todos) for b in todos[k + 1:] if se_pisan(a, b)]
    caja.comprobar(not pisados, donde, "ningun lugar ni carta se pisa", pisados[:3], ob)
    if it.get("pregunta"):
        q = g["pregunta"]
        caja.comprobar(bool(q) and q["t"] == it["pregunta"] and q["h"] > 0 and q["fs"] >= 15, donde, "la pregunta de guia se ve (15 px o mas)", q, ob)
    if it["t"] == "jefe":
        caja.comprobar(len(g["pasos"]) == 3 and "is-ahora" in g["pasos"][0], donde, "el jefe muestra sus 3 pasos y marca el primero", g["pasos"])
    if it.get("rotulos") is False:
        caja.comprobar(all(x["rotulo"] == "" for x in g["destinos"]), donde, "los lugares no traen palabra (la palabra es la respuesta)", [x["rotulo"] for x in g["destinos"]])
    caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "ninguna parte de la pantalla es pixel art", pg.evaluate(PIXELES_JS), ob)
    a = V.auditar(pg, perfil)
    caja.comprobar(not a["contraste"], donde, "contraste AA", a["contraste"][:2], ob)
    caja.comprobar(not a["toque"], donde, "ninguna zona tocable de menos de 44 px", ["%s %s %dx%d" % (x["elemento"].split(".")[-1], x["etiqueta"], x["ancho"], x["alto"]) for x in a["toque"][:3]], ob)
    caja.comprobar(a["desborde"] == 0, donde, "sin desborde horizontal", a["desborde"], ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_A.png" % (perfil, ronda, i + 1))))

    # ----- B. un error -----
    paso0 = pasos_de(it)[0]
    carta0, dest0 = paso0
    if it["t"] == "rotular":
        mala = next(c for c in it["cartas"] if c != carta0)
        pg.locator(sel_carta(mala)).first.click(); pg.locator(sel_dest(dest0)).first.click()
    else:
        malo = next(x for x in visibles if x != dest0 and x not in (it.get("validos") or []))
        pg.locator(sel_carta(carta0)).first.click(); pg.locator(sel_dest(malo)).first.click()
    pg.wait_for_timeout(700)
    msg = pg.inner_text("#rp-msg")
    caja.comprobar("Oops" in msg or "listen" in msg.lower(), donde, "un error muestra un mensaje", msg, ob)
    caja.comprobar(pg.is_hidden("#rp-sig"), donde, "tras un error no aparece NEXT", obligatorio=ob)
    g2 = pg.evaluate(GEO_JS)
    caja.comprobar(all(x["puestos"] == 0 for x in g2["destinos"]), donde, "tras un error no queda nada puesto en ningun lugar", obligatorio=ob)
    caja.comprobar(all(not x["oculto"] for x in g2["cartas"]), donde, "tras un error las cartas siguen en la linea", obligatorio=ob)
    moved = [(x["id"], round(x["x"] - y["x"]), round(x["y"] - y["y"])) for x, y in zip(g2["destinos"], g["destinos"]) if abs(x["x"] - y["x"]) > 2 or abs(x["y"] - y["y"]) > 2]
    caja.comprobar(not moved, donde, "tras un error nada se mueve de su sitio", moved[:3], ob)
    tope2 = g2["pie"]["y"] if g2["pie"] else g2["h"]
    caja.comprobar(all(a_la_vista(x, g2, tope2) for x in g2["destinos"] + g2["cartas"]), donde, "tras un error todo sigue a la vista sobre la barra ya crecida", [x["id"] for x in g2["destinos"] + g2["cartas"] if not a_la_vista(x, g2, tope2)][:3], ob)
    caja.comprobar(g2["caja"] is not None and g2["caja"]["y"] >= -0.5 and g2["caja"]["y"] + g2["caja"]["h"] <= tope2 + 0.5, donde, "la caja de pista se lee entera sobre la barra fija", "caja %s barra en %.0f" % (g2["caja"], tope2), ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_B.png" % (perfil, ronda, i + 1))))

    # ----- C. el acierto, con el metodo que toca -----
    # Artefacto de la herramienta (no del juego): un toque simulado justo despues de un arrastre simulado por CDP no genera el clic;
    # por eso el orden es dedo → teclado → toque.
    metodos = ["arrastre-raton", "tocar", "teclado"] if perfil == "pc" else ["arrastre-dedo", "teclado", "tocar"]
    metodo = metodos[i % 3] if ob else "tocar"
    pg.evaluate("document.querySelectorAll('.dz-carta.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
    pasos = pasos_de(it)
    for k, (carta, dest) in enumerate(pasos):
        mover(pg, perfil, ctx, sel_carta(carta), sel_dest(dest), metodo)   # el mismo metodo en todos los pasos (un toque tras un arrastre CDP no hace clic)
        if it["t"] == "jefe" and k < len(pasos) - 1:
            g3 = pg.evaluate(GEO_JS)
            caja.comprobar("is-hecho" in g3["pasos"][k] and "is-ahora" in g3["pasos"][k + 1], donde + " paso %d" % (k + 1), "el paso queda hecho y el siguiente se marca", g3["pasos"][k:k + 2], ob)
            # tras cada paso la barra fija crece con «Good! Next: …»: las cartas que quedan no pueden quedar tapadas (si no, el toque cae en la barra y la pagina se desplaza)
            tope3 = g3["pie"]["y"] if g3["pie"] else g3["h"]
            tapadas = [x["id"] for x in g3["destinos"] + g3["cartas"] if not x.get("oculto") and not a_la_vista(x, g3, tope3)]
            caja.comprobar(not tapadas, donde + " paso %d" % (k + 1), "tras el paso todo sigue a la vista sobre la barra ya crecida", tapadas, ob)
    llego = esperar_sig(pg)
    caja.comprobar(llego, donde, "el acierto con «%s» termina el reto" % metodo, pg.inner_text("#rp-msg"), ob)
    pg.wait_for_timeout(300)
    g4 = pg.evaluate(GEO_JS)
    if llego:
        for carta, dest in pasos:
            d_el = [x for x in g4["destinos"] if x["id"] == dest][0]
            ch = pg.locator("%s [data-puesto=\"%s\"]" % (sel_dest(dest), carta))
            caja.comprobar(ch.count() == 1, donde, "la carta «%s» quedo dentro de su lugar «%s»" % (carta, dest), ch.count(), ob)
            if ch.count() == 1:
                cx, cy = centro(ch.first.bounding_box())
                caja.comprobar(d_el["x"] - 1 <= cx <= d_el["x"] + d_el["w"] + 1 and d_el["y"] - 1 <= cy <= d_el["y"] + d_el["h"] + 1, donde, "lo puesto queda a la vista dentro del lugar", "centro %.0f,%.0f lugar %s" % (cx, cy, d_el), ob)
        caja.comprobar(sum(x["puestos"] for x in g4["destinos"]) == len(pasos), donde, "solo queda puesto lo que se llevo", sum(x["puestos"] for x in g4["destinos"]), ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_C.png" % (perfil, ronda, i + 1))))
    pg.close()


# ----------------------------------------------------------------------------------------------------------------------
# Un reto (Materials)
# ----------------------------------------------------------------------------------------------------------------------
def sel_obj(o):
    return ".tb-obj[data-obj=\"%s\"]" % o


def sel_herr(t):
    return ".tb-herr[data-herr=\"%s\"]" % t


def sel_cesta(c):
    return ".tb-cesta[data-cesta=\"%s\"]" % c


def reto_banco(ctx, url, perfil, datos, ronda, i, it, carpeta, tiles):
    ob = perfil in V.OBLIGATORIOS
    donde = "%s R%d·%d (%s)" % (perfil, ronda, i + 1, it["texto"][:40])
    pg = abrir(ctx, url, ronda, i)
    g = pg.evaluate(GEO_JS)
    tope = g["pie"]["y"] if g["pie"] else g["h"]
    esjob = it["t"] == "trabajo"
    objetos = it["candidatos"] if esjob else [it["objeto"]]
    metas = g["job"] if esjob else g["cestas"]
    caja.comprobar(sorted(x["id"] for x in g["herr"]) == sorted(it["herramientas"]), donde, "las herramientas son las del reto", [x["id"] for x in g["herr"]])
    caja.comprobar(sorted(x["id"] for x in g["objs"]) == sorted(objetos), donde, "los objetos son los del reto", [x["id"] for x in g["objs"]])
    caja.comprobar(g["consigna"] >= 18, donde, "consigna de 18 px o mas", g["consigna"], ob)
    caja.comprobar(bool(g["pregunta"]) and g["pregunta"]["t"] == it["pregunta"] and g["pregunta"]["fs"] >= 15, donde, "la pregunta de guia se ve", g["pregunta"], ob)
    todos = g["herr"] + g["objs"] + metas
    chicas = [x["id"] for x in todos if x["w"] < V.TOQUE_MIN - 0.5 or x["h"] < V.TOQUE_MIN - 0.5]
    caja.comprobar(not chicas, donde, "herramientas, objetos y cestas miden 44 px o mas", chicas, ob)
    fuera = [x["id"] for x in todos if not a_la_vista(x, g, tope)]
    caja.comprobar(not fuera, donde, "todo se ve entero sin hacer scroll", fuera, ob)
    pisados = [(a["id"], b["id"]) for k, a in enumerate(todos) for b in todos[k + 1:] if se_pisan(a, b)]
    caja.comprobar(not pisados, donde, "nada se pisa", pisados[:3], ob)
    caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "ninguna parte de la pantalla es pixel art", pg.evaluate(PIXELES_JS), ob)
    a = V.auditar(pg, perfil)
    caja.comprobar(not a["contraste"], donde, "contraste AA", a["contraste"][:2], ob)
    caja.comprobar(not a["toque"], donde, "ninguna zona tocable de menos de 44 px", ["%s %s %dx%d" % (x["elemento"].split(".")[-1], x["etiqueta"], x["ancho"], x["alto"]) for x in a["toque"][:3]], ob)
    caja.comprobar(a["desborde"] == 0, donde, "sin desborde horizontal", a["desborde"], ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_A.png" % (perfil, ronda, i + 1))))

    # ----- B. errores -----
    metodos = ["arrastre-raton", "tocar", "teclado"] if perfil == "pc" else ["arrastre-dedo", "teclado", "tocar"]
    metodo = metodos[i % 3] if ob else "tocar"
    if esjob:
        malo = next(c for c in it["candidatos"] if c != it["objeto"])
        pg.locator(sel_obj(malo)).first.click(); pg.locator(".tb-trabajo").first.click(); pg.wait_for_timeout(500)
        caja.comprobar("Oops" in pg.inner_text("#rp-msg"), donde, "un candidato equivocado muestra «Oops»", pg.inner_text("#rp-msg"), ob)
        caja.comprobar(pg.is_hidden("#rp-sig"), donde, "tras el error no aparece NEXT", obligatorio=ob)
        # probar con las cuatro herramientas: cada resultado sale de la tabla
        for t in ["squeeze", "water", "light", "magnet"]:
            for o in it["candidatos"]:
                esperado = datos["objetos"][o][t]
                pg.evaluate("document.querySelectorAll('.tb-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
                pg.locator(sel_obj(o)).first.click(); pg.locator(sel_herr(t)).first.click(); pg.wait_for_timeout(120)
                res = pg.evaluate("() => document.querySelector('#tb-res').textContent")
                if esperado is None:
                    caja.comprobar("does not work" in pg.inner_text("#rp-msg"), donde, "«%s» con %s avisa que no sirve" % (o, t), pg.inner_text("#rp-msg"), ob)
                else:
                    palabra = {"squeeze": o, "water": o, "light": o, "magnet": o}[t]
                    esp = {"hard": "is hard", "soft": "is soft", "float": "floats", "sink": "sinks", "see-through": "can see through", "not see-through": "cannot see through",
                           "magnetic": "sticks to", "not magnetic": "does not stick"}[esperado]
                    caja.comprobar(esp in res and palabra in res, donde, "probar «%s» con %s da «%s»" % (o, t, esperado), res, ob)
    else:
        o = it["objeto"]
        mala = next((c for c in it["cestas"] if c != it["propiedad"]), None)
        pg.locator(sel_obj(o)).first.click(); pg.locator(sel_cesta(it["propiedad"])).first.click(); pg.wait_for_timeout(500)
        caja.comprobar("Test it first" in pg.inner_text("#rp-msg"), donde, "una cesta antes de probar pide probar primero", pg.inner_text("#rp-msg"), ob)
        caja.comprobar(pg.is_hidden("#rp-sig"), donde, "sin probar no aparece NEXT", obligatorio=ob)
        if len(it["herramientas"]) > 1:
            mala_h = next(t for t in it["herramientas"] if t != it["herramienta"])
            pg.evaluate("document.querySelectorAll('.tb-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
            pg.locator(sel_obj(o)).first.click(); pg.locator(sel_herr(mala_h)).first.click(); pg.wait_for_timeout(500)
            caja.comprobar("Not that tool" in pg.inner_text("#rp-msg") or "does not work" in pg.inner_text("#rp-msg"), donde, "una herramienta equivocada avisa", pg.inner_text("#rp-msg"), ob)
            caja.comprobar(pg.evaluate("() => document.querySelector('#tb-res').textContent.trim()") == "", donde, "una herramienta equivocada no da resultado", obligatorio=ob)
        tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_B.png" % (perfil, ronda, i + 1))))
        pg.evaluate("document.querySelectorAll('.tb-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
        mover(pg, perfil, ctx, sel_obj(o), sel_herr(it["herramienta"]), metodo)
        res = pg.evaluate("() => document.querySelector('#tb-res').textContent")
        caja.comprobar(res == it["bien"], donde, "probar da el resultado de la tabla", res, ob)
        if mala:
            pg.evaluate("document.querySelectorAll('.tb-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
            pg.locator(sel_obj(o)).first.click(); pg.locator(sel_cesta(mala)).first.click(); pg.wait_for_timeout(500)
            caja.comprobar("Oops" in pg.inner_text("#rp-msg"), donde, "una cesta equivocada, ya probado, muestra «Oops»", pg.inner_text("#rp-msg"), ob)
            caja.comprobar(pg.is_hidden("#rp-sig"), donde, "con la cesta equivocada no aparece NEXT", obligatorio=ob)
    if esjob:
        tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_B.png" % (perfil, ronda, i + 1))))

    # ----- C. el acierto -----
    pg.evaluate("document.querySelectorAll('.tb-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
    if esjob:
        mover(pg, perfil, ctx, sel_obj(it["objeto"]), ".tb-trabajo", metodo)
    else:
        mover(pg, perfil, ctx, sel_obj(it["objeto"]), sel_cesta(it["propiedad"]), metodo)
    llego = esperar_sig(pg)
    caja.comprobar(llego, donde, "el acierto con «%s» termina el reto" % metodo, pg.inner_text("#rp-msg"), ob)
    tiles.append(foto(pg, os.path.join(carpeta, "%s_r%d_%d_C.png" % (perfil, ronda, i + 1))))
    pg.close()


# ----------------------------------------------------------------------------------------------------------------------
def partida_completa(nav, url, perfil, datos, tipo, titulo_fin):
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
                pg.wait_for_selector(".dz-destino, .tb-obj", timeout=4000)
                if tipo == "destinos":
                    for carta, dest in pasos_de(it):
                        pg.locator(sel_carta(carta)).first.click(); pg.locator(sel_dest(dest)).first.click(); pg.wait_for_timeout(150)
                elif it["t"] == "trabajo":
                    pg.locator(sel_obj(it["objeto"])).first.click(); pg.locator(".tb-trabajo").first.click()
                else:
                    pg.locator(sel_obj(it["objeto"])).first.click(); pg.locator(sel_herr(it["herramienta"])).first.click(); pg.wait_for_timeout(150)
                    pg.locator(sel_obj(it["objeto"])).first.click(); pg.locator(sel_cesta(it["propiedad"])).first.click()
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
        caja.comprobar(titulo_fin in pg.inner_text(".proto-final h2") or len(pg.inner_text(".proto-final h2")) > 3, donde, "pantalla final", pg.inner_text(".proto-final h2"), ob)
        caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "la pantalla final no es pixel art", pg.evaluate(PIXELES_JS), ob)
        caja.comprobar(pg.locator(".proto-final .pp-icono img").count() == n, donde, "la pantalla final muestra una gema de papel por ronda (%d)" % n, pg.locator(".proto-final .pp-icono img").count(), ob)
    except Exception as e:
        caja.comprobar(False, donde, "la partida llega hasta el final", str(e).splitlines()[0], ob)
    ctx.close()


def verificar(nav, clave):
    carpeta_proto, nombre, tipo, titulo = BOCETOS[clave]
    url = ("file:///" + os.path.abspath(RUTA_ROTA).replace("\\", "/")) if RUTA_ROTA else V.url_de(carpeta_proto, nombre)
    carpeta = V.carpeta(carpeta_proto)
    ctx0, pg0 = V.pagina(nav, "pc", url, errores_js)
    pg0.wait_for_selector("#play", timeout=8000)
    datos = pg0.evaluate("window.SAMSAN_DESTINOS || window.SAMSAN_BANCO")
    caja.comprobar(bool(datos) and len(datos["rondas"]) == 4, "%s carga" % clave, "el boceto trae sus 4 rondas")
    caja.comprobar(not pg0.evaluate(PIXELES_JS), "%s carga" % clave, "la pantalla inicial no es pixel art", pg0.evaluate(PIXELES_JS))
    caja.comprobar(pg0.locator(".pp-inicio__muneco canvas").count() >= 1, "%s carga" % clave, "la pantalla inicial muestra su ilustracion de papel")
    pg0.click("#play"); pg0.wait_for_selector(".rp-nivel", timeout=4000)
    caja.comprobar(not pg0.evaluate(PIXELES_JS), "%s carga" % clave, "el menu de rondas no es pixel art", pg0.evaluate(PIXELES_JS))
    caja.comprobar(pg0.locator(".rp-nivel").count() == 4, "%s carga" % clave, "el menu trae 4 rondas")
    ctx0.close()
    revisar_datos(clave, tipo, datos)
    hojas = {}
    for perfil in V.PERFILES:
        obligatorio = perfil in V.OBLIGATORIOS
        if RAPIDO and not obligatorio:
            continue
        ctx, _ = V.pagina(nav, perfil, "about:blank", errores_js)
        for r, ronda in enumerate(datos["rondas"], 1):
            n_items = len(ronda["items"])
            muestra = set(range(n_items)) if obligatorio and not RAPIDO else ({0, min(2, n_items - 1), n_items - 1} if RAPIDO else {0, n_items - 1})
            for i, it in enumerate(ronda["items"]):
                if i in muestra:
                    tiles = hojas.setdefault((perfil, r), [])
                    try:
                        (reto_destinos if tipo == "destinos" else reto_banco)(ctx, url, perfil, datos, r, i, it, carpeta, tiles)
                    except Exception as e:   # un reto que no se puede jugar (un boton tapado, un lugar que no existe) es una falla, no un error de la prueba
                        caja.comprobar(False, "%s R%d·%d" % (perfil, r + 0, i + 1), "el reto se puede jugar hasta el final", str(e).strip().splitlines()[0][:90], obligatorio)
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
    if not RAPIDO:
        for perfil in V.OBLIGATORIOS:
            partida_completa(nav, url, perfil, datos, tipo, titulo)


def main():
    t0 = time.time()
    with sync_playwright() as p:
        nav = V.lanzar(p)
        for clave in ELEGIDOS:
            verificar(nav, clave)
        nav.close()
    caja.comprobar(not errores_js, "consola", "cero errores de JS", errores_js[:3])
    print("tiempo: %d s" % (time.time() - t0))
    sys.exit(caja.cerrar("Science Y2 · verificacion en Chrome real: " + ", ".join(ELEGIDOS)))


if __name__ == "__main__":
    main()
