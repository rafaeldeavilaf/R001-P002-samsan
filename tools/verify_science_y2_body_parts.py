#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA «Paper Pal» (Science Y2, Body parts) en un Chrome real.

    python3 tools/build.py
    python3 tools/verify_science_y2_body_parts.py

Que comprueba, en 1366×768 (raton y teclado) y 390×844 (toque), y como aviso en 360×640:
  - cada zona del muñeco mide 44 px o mas por lado y se ve entera, sin hacer scroll;
  - el tendedero entero tambien se ve; el texto de la consigna es grande; contraste AA;
  - un error en cada reto: mensaje «Oops», sin boton NEXT, el objeto sigue en el tendedero;
  - un acierto en cada reto, con el metodo que toca (arrastrar con raton, arrastrar con el dedo,
    tocar objeto y parte, o teclado): el objeto cae donde dice su ficha y dentro del muñeco;
  - las cuatro rondas: dar (1), usar (2), rotular con tarjetas de palabras (3) y el jefe de tres pasos en orden (4);
  - una partida completa de principio a fin (gemas y pantalla final);
  - cero errores de JS.
Deja en _local/verif/science-y2-body-parts/ una hoja de contacto por perfil y ronda
(reto × estado: al empezar, tras un error, tras el acierto) para MIRARLAS TODAS, y el informe.
Sale con codigo 1 si algo falla.
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as V
from playwright.sync_api import sync_playwright

# Un argumento con la ruta de otro .html sirve para el control negativo (una copia rota a proposito);
# --sin-hojas salta las hojas de contacto.
_ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SIN_HOJAS = "--sin-hojas" in sys.argv
# --rapido (control negativo): solo los perfiles obligatorios y los retos 1, 3 y el ultimo de cada ronda; sin partida completa.
RAPIDO = "--rapido" in sys.argv
URL = ("file:///" + os.path.abspath(_ARGS[0]).replace("\\", "/")) if _ARGS else V.url_de("science-y2-body-parts", "paper-pal")
CARPETA = V.carpeta("science-y2-body-parts")
caja = V.Caja()
errores_js = []

GEOMETRIA_JS = """() => {
  const r = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  const m = document.querySelector('#pp-muneco'), pie = document.querySelector('.rp-pie'), c = document.querySelector('#pp-consigna');
  return { w: innerWidth, h: innerHeight, sy: scrollY, k: m ? parseFloat(m.dataset.k || '1') : 1, mun: m ? r(m) : null, pie: pie ? r(pie) : null,
    consigna: c ? parseFloat(getComputedStyle(c).fontSize) : 0, caja: (() => { const e = document.querySelector('#rp-caja'); return e && !e.hidden ? r(e) : null; })(),
    zonas: [...document.querySelectorAll('.pp-zona')].map(z => Object.assign({ p: z.dataset.parte }, r(z))),
    objs: [...document.querySelectorAll('.pp-obj')].map(o => Object.assign({ id: o.dataset.obj, oculto: o.style.visibility === 'hidden' }, r(o))),
    puestos: [...document.querySelectorAll('.pp-puesto')].map(o => Object.assign({ id: o.dataset.obj, p: o.dataset.puesto }, r(o))),
    etiquetas: [...document.querySelectorAll('.pp-etiqueta')].map(o => Object.assign({ texto: o.textContent, p: o.dataset.parte }, r(o))),
    pasos: [...document.querySelectorAll('.pp-paso')].map(o => o.className) }; }"""


def centro(b):
    return b["x"] + b["w"] / 2, b["y"] + b["h"] / 2


def punto(z):
    """Un punto de la zona que no tapa otra caja: la cabeza se toca por arriba (el centro es la cara)."""
    x, y = centro(z)
    return (x, z["y"] + 22) if z["p"] == "head" else (x, y)


def clic_parte(pg, perfil, parte):
    g = pg.evaluate(GEOMETRIA_JS)
    z = [z for z in g["zonas"] if z["p"] == parte][0]
    x, y = punto(z)
    if perfil == "pc":
        pg.mouse.click(x, y)
    else:
        pg.touchscreen.tap(x, y)


def relacion_ok(id_obj, puestos, zonas):
    """Donde DEBE quedar cada objeto, dicho aparte de los datos del boceto (si no, un sombrero en la nariz pasaria).
    Devuelve (cumple, que). puestos y zonas son rectangulos de pagina {x, y, w, h, p}."""
    def z_de(p):
        return [z for z in zonas if z["p"] == p]

    def dentro(pt, z, m=6):
        cx, cy = centro(pt)
        return z["x"] - m <= cx <= z["x"] + z["w"] + m and z["y"] - m <= cy <= z["y"] + z["h"] + m
    pu = sorted(puestos, key=lambda q: q["x"])
    if id_obj == "hat":      # arriba de la cabeza: por encima de los ojos y centrado en la cabeza
        ojos, cab = z_de("eyes")[0], z_de("head")[0]
        cx, cy = centro(pu[0])
        return (cy < ojos["y"] and cab["x"] <= cx <= cab["x"] + cab["w"], "arriba de los ojos y sobre la cabeza")
    if id_obj == "glasses":
        return (dentro(pu[0], z_de("eyes")[0]), "centro en los ojos")
    if id_obj == "headphones":   # de oreja a oreja
        o = sorted(z_de("ears"), key=lambda z: z["x"])
        return (pu[0]["x"] <= o[0]["x"] + o[0]["w"] / 2 and pu[0]["x"] + pu[0]["w"] >= o[1]["x"] + o[1]["w"] / 2, "cubre las dos orejas")
    if id_obj == "apple":
        return (dentro(pu[0], z_de("mouth")[0]), "centro en la boca")
    if id_obj == "flower":
        return (dentro(pu[0], z_de("nose")[0]), "centro en la nariz")
    if id_obj == "pencil":
        return (any(dentro(pu[0], z) for z in z_de("hand")), "centro en una mano")
    if id_obj == "trousers":     # cubre las dos piernas
        l = sorted(z_de("leg"), key=lambda z: z["x"])
        cx, cy = centro(pu[0])
        return (pu[0]["x"] <= l[0]["x"] + 6 and pu[0]["x"] + pu[0]["w"] >= l[1]["x"] + l[1]["w"] - 6 and l[0]["y"] - 40 <= cy <= l[0]["y"] + l[0]["h"], "cubre las dos piernas")
    if id_obj == "shoes":        # un zapato en cada pie
        f = sorted(z_de("feet"), key=lambda z: z["x"])
        return (len(pu) == 2 and dentro(pu[0], f[0]) and dentro(pu[1], f[1]), "un zapato en cada pie")
    return (False, "objeto sin relacion declarada")


CLAVES_CEN = {"head": ["cabeza"], "ears": ["orejaI", "orejaD"], "eyes": ["ojos"], "nose": ["nariz"], "mouth": ["boca"], "arm": ["brazoI", "brazoD"],
              "hand": ["manoI", "manoD"], "leg": ["piernaI", "piernaD"], "feet": ["pieI", "pieD"]}


def zonas_descentradas(g, datos, tol=4):
    """Una caja de toque debe estar centrada en el dibujo de su parte (el centro del dibujo sale de la ficha, no de la caja).
    Con la cara apretada, las cajas de 44 px se corrian hacia abajo y el aro de la boca caia en la barbilla."""
    k, m, malas = g["k"], g["mun"], []
    for p, claves in CLAVES_CEN.items():
        zs = sorted([z for z in g["zonas"] if z["p"] == p], key=lambda z: z["x"])
        for z, clave in zip(zs, claves):
            ex, ey = m["x"] + datos["centros"][clave][0] * k, m["y"] + datos["centros"][clave][1] * k
            cx, cy = centro(z)
            if p == "head":
                cx, cy = cx, cy   # la cabeza es una elipse centrada en su dibujo
            if abs(cx - ex) > tol or abs(cy - ey) > tol:
                malas.append("%s caja %.0f,%.0f dibujo %.0f,%.0f" % (p, cx, cy, ex, ey))
    return malas


# Rafael rechazo la primera version porque la plantilla de repaso traia pixel art (marco de roca, gema y estrella de pixeles):
# ninguna pantalla visible puede tenerlo. Se buscan los rastros: image-rendering pixelado, SVG de pixeles y el lienzo del mundo.
PIXELES_JS = """() => { const mal = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (/pixelated|crisp-edges/.test(cs.imageRendering) || cs.shapeRendering === 'crispEdges' || el.id === 'mundo')
      mal.push(el.tagName + '.' + String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className));
  }
  return mal.slice(0, 5); }"""


# Pixeles opacos del dibujo de un objeto puesto. BORDE_JS: cuantos hay en las 4 orillas de cada lienzo (debe ser 0: si no, la sombra se recorto).
BORDE_JS = """(id) => [...document.querySelectorAll('.pp-puesto[data-obj="' + id + '"] canvas')].map(c => {
  const g = c.getContext('2d'), w = c.width, h = c.height; let n = 0;
  const cuenta = (x, y, ww, hh) => { const d = g.getImageData(x, y, ww, hh).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 6) n++; };
  cuenta(0, 0, w, 1); cuenta(0, h - 1, w, 1); cuenta(0, 0, 1, h); cuenta(w - 1, 0, 1, h); return n; })"""
# TAPA_JS: partes ajenas cuya caja queda cubierta por mas de 12 % de pixeles opacos del dibujo del objeto.
TAPA_JS = """([id, zonas]) => { const mal = [];
  for (const c of document.querySelectorAll('.pp-puesto[data-obj="' + id + '"] canvas')) {
    const b = c.getBoundingClientRect(), g = c.getContext('2d'), sx = c.width / b.width, sy = c.height / b.height;
    for (const z of zonas) {
      const x0 = Math.max(z.x, b.left), y0 = Math.max(z.y, b.top), x1 = Math.min(z.x + z.w, b.right), y1 = Math.min(z.y + z.h, b.bottom);
      if (x1 <= x0 || y1 <= y0) continue;
      const d = g.getImageData(Math.round((x0 - b.left) * sx), Math.round((y0 - b.top) * sy), Math.max(1, Math.round((x1 - x0) * sx)), Math.max(1, Math.round((y1 - y0) * sy))).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
      const f = n / (d.length / 4), area = (x1 - x0) * (y1 - y0) / (z.w * z.h);
      if (f * area > 0.12) mal.push(z.p + ' ' + Math.round(f * area * 100) + ' %');
    }
  } return mal; }"""


def esperar_muneco(pg):
    pg.wait_for_selector("#pp-muneco .pp-zona", timeout=8000)
    pg.wait_for_timeout(250)


def abrir_reto(ctx, ronda, i):
    pg = ctx.new_page()
    pg.goto("%s#r%di%d" % (URL, ronda, i))
    pg.click("#play")
    esperar_muneco(pg)
    return pg


def foto(pg, ruta):
    try:
        pg.locator("#rp").screenshot(path=ruta)
    except Exception:
        pg.screenshot(path=ruta)
    return ruta


def mover_a(pg, perfil, id_objeto, parte, metodo, ctx):
    """Lleva un objeto a una parte con el metodo pedido."""
    g = pg.evaluate(GEOMETRIA_JS)
    ob = [o for o in g["objs"] if o["id"] == id_objeto][0]
    zs = [z for z in g["zonas"] if z["p"] == parte]
    bx, by = centro(ob); zx, zy = punto(zs[0])
    if metodo == "arrastre-raton":
        pg.mouse.move(bx, by); pg.mouse.down(); pg.mouse.move((bx + zx) / 2, (by + zy) / 2, steps=6); pg.mouse.move(zx, zy, steps=6); pg.mouse.up()
    elif metodo == "arrastre-dedo":
        cdp = ctx.new_cdp_session(pg)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": bx, "y": by}]})
        for k in range(1, 9):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": bx + (zx - bx) * k / 8, "y": by + (zy - by) * k / 8}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    elif metodo == "tocar":
        if perfil == "pc":
            pg.locator(".pp-obj[data-obj='%s']" % id_objeto).click(); clic_parte(pg, perfil, parte)
        else:
            pg.touchscreen.tap(bx, by)
            pg.wait_for_timeout(120)   # al elegir, el mensaje puede mover la pagina: se miden de nuevo las zonas
            g = pg.evaluate(GEOMETRIA_JS)
            zx, zy = punto([z for z in g["zonas"] if z["p"] == parte][0])
            pg.touchscreen.tap(zx, zy)
    else:  # teclado
        pg.locator(".pp-obj[data-obj='%s']" % id_objeto).focus(); pg.keyboard.press("Enter")
        pg.locator(".pp-zona[data-parte='%s']" % parte).first.focus(); pg.keyboard.press("Enter")


def tocar_parte(pg, perfil, parte, metodo):
    g = pg.evaluate(GEOMETRIA_JS)
    z = [z for z in g["zonas"] if z["p"] == parte][0]
    if metodo == "teclado":
        pg.locator(".pp-zona[data-parte='%s']" % parte).first.focus(); pg.keyboard.press("Enter")
    else:
        clic_parte(pg, perfil, parte)


def lista_linea(item):
    return item.get("linea") or item.get("cartas") or []


def verificar_reto(ctx, perfil, datos, ronda, i, item, hojas):
    ob = perfil in V.OBLIGATORIOS
    tipo = item["t"]
    donde = "%s R%d·%d (%s)" % (perfil, ronda, i + 1, item["voz"] if tipo != "jefe" else item["voz"])
    pg = abrir_reto(ctx, ronda, i)
    g = pg.evaluate(GEOMETRIA_JS)
    tiles = []

    # ----- A. al empezar -----
    caja.comprobar(g["mun"] is not None and len(g["zonas"]) == len(datos["zonas"]), donde, "el muñeco y sus zonas cargaron", obligatorio=True)
    caja.comprobar(g["consigna"] >= 18, donde, "consigna de 18 px o mas", g["consigna"], ob)
    visible_abajo = g["pie"]["y"] if g["pie"] else g["h"]
    chicas = [z["p"] for z in g["zonas"] if z["w"] < V.TOQUE_MIN - 0.5 or z["h"] < V.TOQUE_MIN - 0.5]
    caja.comprobar(not chicas, donde, "todas las zonas miden 44 px o mas", sorted(set(chicas)), ob)
    fuera = sorted(set(z["p"] for z in g["zonas"] if z["y"] < -0.5 or z["y"] + z["h"] > visible_abajo + 0.5 or z["x"] < -0.5 or z["x"] + z["w"] > g["w"] + 0.5))
    caja.comprobar(not fuera, donde, "todas las zonas se ven enteras sin hacer scroll", fuera, ob)
    if tipo != "usar":
        fuera_o = [o["id"] for o in g["objs"] if o["y"] < -0.5 or o["y"] + o["h"] > visible_abajo + 0.5 or o["x"] < -0.5 or o["x"] + o["w"] > g["w"] + 0.5]
        caja.comprobar(not fuera_o, donde, "el tendedero se ve entero sin hacer scroll", fuera_o, ob)
        caja.comprobar(sorted(o["id"] for o in g["objs"]) == sorted(lista_linea(item)), donde, "el tendedero trae lo del reto", [o["id"] for o in g["objs"]])
    if tipo == "jefe":
        caja.comprobar(len(g["pasos"]) == 3 and "is-ahora" in g["pasos"][0], donde, "el jefe muestra sus 3 pasos y marca el primero", g["pasos"])
    if tipo == "dar":
        # Rafael: «Flower. Nose.» no se entiende a los 6 años; hace falta una pregunta en ingles sobre la funcion, visible y bajo la consigna.
        q = pg.evaluate("() => { const e = document.querySelector('#pp-pregunta'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, w: r.width, h: r.height, y: r.top, fs: parseFloat(getComputedStyle(e).fontSize) }; }")
        caja.comprobar(bool(q) and q["t"].strip().endswith("?") and q["t"].startswith("What do we") and q["h"] > 0 and q["fs"] >= 15, donde,
                       "el reto trae una pregunta en ingles sobre la funcion (visible, 15 px o mas)", q, ob)
        caja.comprobar(bool(q) and q["t"] == item["pregunta"], donde, "la pregunta es la de su objeto", q and q["t"], ob)
    caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "ninguna parte de la pantalla es pixel art", pg.evaluate(PIXELES_JS), ob)
    caja.comprobar(not zonas_descentradas(g, datos), donde, "cada caja de toque esta centrada en su dibujo (±4 px)", zonas_descentradas(g, datos)[:3], ob)
    a = V.auditar(pg, perfil)
    caja.comprobar(not a["contraste"], donde, "contraste AA", a["contraste"][:2], ob)
    caja.comprobar(not a["toque"], donde, "ninguna zona tocable de menos de 44 px", ["%s %s %dx%d" % (x["elemento"].split(".")[-1] or x["elemento"], x["etiqueta"], x["ancho"], x["alto"]) for x in a["toque"][:3]], ob)
    caja.comprobar(a["desborde"] == 0, donde, "sin desborde horizontal", a["desborde"], ob)
    tiles.append(foto(pg, os.path.join(CARPETA, "%s_r%d_%d_A.png" % (perfil, ronda, i + 1))))

    # ----- B. un error -----
    y_antes = g["mun"]["y"]
    if tipo == "dar" or tipo == "jefe":
        base = item["objeto"] if tipo == "dar" else item["pasos"][0]["objeto"]
        parte_base = item["parte"] if tipo == "dar" else item["pasos"][0]["parte"]
        malo = next((o for o in item["linea"] if o != base), base)
        parte_mala = next(p for p in ["leg", "feet", "arm", "head"] if p != datos["objetos"][malo]["parte"] and p != parte_base and p not in ("eyes", "nose", "mouth"))
        pg.locator(".pp-obj[data-obj='%s']" % malo).click()
        clic_parte(pg, perfil, parte_mala)
    elif tipo == "rotular":
        mala = next(c for c in item["cartas"] if c != item["palabra"])
        pg.locator(".pp-obj[data-obj='%s']" % mala).click()
        clic_parte(pg, perfil, item["parte"])
    else:
        parte_mala = next(p for p in datos["partes"] if p not in item["ok"])
        clic_parte(pg, perfil, parte_mala)
    pg.wait_for_timeout(700)   # que termine el tambaleo del muñeco (inclina 3°): medir a medias daria un falso corrimiento
    msg = pg.inner_text("#rp-msg")
    caja.comprobar("Oops" in msg or "listen" in msg.lower(), donde, "un error muestra un mensaje", msg, ob)
    caja.comprobar(pg.is_hidden("#rp-sig"), donde, "tras un error no aparece NEXT", obligatorio=ob)
    caja.comprobar(pg.locator(".pp-puesto, .pp-etiqueta").count() == 0, donde, "tras un error no queda nada puesto en el muñeco", obligatorio=ob)
    g2 = pg.evaluate(GEOMETRIA_JS)
    caja.comprobar(abs(g2["mun"]["y"] - y_antes) <= 2 and abs(g2["mun"]["x"] - g["mun"]["x"]) <= 2, donde, "tras un error el muñeco no se mueve (ni arriba-abajo ni de lado)",
                   "y %.0f → %.0f, x %.0f → %.0f" % (y_antes, g2["mun"]["y"], g["mun"]["x"], g2["mun"]["x"]), ob)
    if tipo != "usar":
        caja.comprobar(all(not o["oculto"] for o in g2["objs"]), donde, "tras un error lo elegido sigue en el tendedero", obligatorio=ob)
    pie_y = g2["pie"]["y"] if g2["pie"] else g2["h"]
    # con el mensaje y la caja de pista a la vista, la barra fija crece: el muñeco y el tendedero deben seguir a la vista
    fuera2 = sorted(set(z["p"] for z in g2["zonas"] if z["y"] < -0.5 or z["y"] + z["h"] > pie_y + 0.5))
    caja.comprobar(not fuera2, donde, "tras un error las zonas siguen a la vista sobre la barra ya crecida", fuera2, ob)
    if tipo != "usar":
        fuera2o = [o["id"] for o in g2["objs"] if o["y"] < -0.5 or o["y"] + o["h"] > pie_y + 0.5]
        caja.comprobar(not fuera2o, donde, "tras un error el tendedero sigue a la vista sobre la barra ya crecida", fuera2o, ob)
    caja.comprobar(g2["caja"] is not None and g2["caja"]["y"] >= -0.5 and g2["caja"]["y"] + g2["caja"]["h"] <= pie_y + 0.5, donde, "la caja de pista se lee entera sobre la barra fija", "caja %s barra en %.0f" % (g2["caja"], pie_y), ob)
    tiles.append(foto(pg, os.path.join(CARPETA, "%s_r%d_%d_B.png" % (perfil, ronda, i + 1))))

    # ----- C. el acierto, con el metodo que toca -----
    # Artefacto de la herramienta (no del juego): un toque simulado justo despues de un arrastre simulado por CDP no genera el clic.
    # Por eso el orden es dedo → teclado → toque, y un toque nunca sigue directamente a un arrastre de dedo.
    metodos = ["arrastre-raton", "tocar", "teclado"] if perfil == "pc" else ["arrastre-dedo", "teclado", "tocar"]
    metodo = metodos[i % 3] if ob else "tocar"
    pg.evaluate("document.querySelectorAll('.pp-obj.is-elegido').forEach(e => e.classList.remove('is-elegido'))")
    if tipo == "dar":
        mover_a(pg, perfil, item["objeto"], item["parte"], metodo, ctx)
    elif tipo == "rotular":
        mover_a(pg, perfil, item["palabra"], item["parte"], metodo, ctx)
    elif tipo == "jefe":
        for idx, paso in enumerate(item["pasos"]):
            m = metodos[(i + idx) % 3] if ob else "tocar"
            mover_a(pg, perfil, paso["objeto"], paso["parte"], m, ctx)
            pg.wait_for_timeout(350)
            gp = pg.evaluate(GEOMETRIA_JS)
            caja.comprobar("is-hecho" in gp["pasos"][idx], donde, "el paso %d del jefe queda hecho (%s)" % (idx + 1, m), gp["pasos"], ob)
        metodo = "3 pasos"
    else:
        metodo = ["clic", "teclado", "clic"][i % 3] if perfil == "pc" else ["tocar", "teclado", "tocar"][i % 3]
        metodo = metodo if ob else "clic"
        tocar_parte(pg, perfil, item["ok"][-1] if i == 6 else item["ok"][0], metodo)
    try:
        pg.wait_for_selector("#rp-sig:not([hidden])", timeout=3000)
        llego = True
    except Exception:
        llego = False
    caja.comprobar(llego, donde, "el acierto con «%s» termina el reto" % metodo, pg.inner_text("#rp-msg"), ob)
    pg.wait_for_timeout(450)
    g3 = pg.evaluate(GEOMETRIA_JS)
    if tipo in ("dar", "jefe") and llego:
        objetos = [item["objeto"]] if tipo == "dar" else [p["objeto"] for p in item["pasos"]]
        for ido in objetos:
            esperados = datos["objetos"][ido]["puestos"]
            puestos = [p for p in g3["puestos"] if p["id"] == ido]
            d2 = "%s [%s]" % (donde, ido)
            caja.comprobar(len(puestos) == len(esperados), d2, "el objeto quedo puesto (%d pieza/s)" % len(esperados), len(puestos), ob)
            if not puestos:
                continue
            ok_rel, que_rel = relacion_ok(ido, puestos, g3["zonas"])
            caja.comprobar(ok_rel, d2, "el objeto queda donde debe: " + que_rel, [("%.0f,%.0f %.0fx%.0f" % (q["x"], q["y"], q["w"], q["h"])) for q in puestos], ob)
            kk = g3["k"]
            for p, e in zip(sorted(puestos, key=lambda q: q["x"]), sorted(esperados, key=lambda q: q["x"])):
                dx, dy = p["x"] - g3["mun"]["x"] - e["x"] * kk, p["y"] - g3["mun"]["y"] - e["y"] * kk
                caja.comprobar(abs(dx) <= 2 and abs(dy) <= 2 and abs(p["w"] - e["w"] * kk) <= 2 and abs(p["h"] - e["h"] * kk) <= 2, d2, "el objeto cae donde dice su ficha", "desvio %.0f,%.0f" % (dx, dy), ob)
                cx, cy = centro(p)
                parte_o = datos["objetos"][ido]["parte"]
                zs = [z for z in g3["zonas"] if z["p"] == parte_o]
                x0, y0 = min(z["x"] for z in zs), min(z["y"] for z in zs); x1, y1 = max(z["x"] + z["w"] for z in zs), max(z["y"] + z["h"] for z in zs)
                # El objeto cubre su parte: su centro cae sobre ella, o (objetos grandes como los audifonos, cuyo dibujo rodea la cabeza)
                # su caja cubre toda la parte y el centro esta alineado con ella de lado.
                cubre = p["x"] <= x0 + 6 and p["x"] + p["w"] >= x1 - 6 and p["y"] <= y0 + 6 and p["y"] + p["h"] >= y1 - 6 and x0 - 6 <= cx <= x1 + 6
                caja.comprobar((x0 - 6 <= cx <= x1 + 6 and y0 - 6 <= cy <= y1 + 6) or cubre, d2, "el objeto esta sobre su parte (centro encima, o su caja la cubre entera)", "centro %.0f,%.0f caja %.0f-%.0f,%.0f-%.0f" % (cx, cy, x0, x1, y0, y1), ob)
                # Lo que se ve de verdad, medido en los pixeles del dibujo (Rafael vio los audifonos con la banda sobre los ojos
                # y un recuadro recortado al borde de la sombra): (1) el borde del lienzo esta vacio; (2) el dibujo no tapa las otras partes.
                borde = pg.evaluate(BORDE_JS, ido)
                caja.comprobar(all(b == 0 for b in borde), d2, "el dibujo del objeto no se corta en el borde de su lienzo (sombra recortada)", borde, ob)
                permitidas = {parte_o} | set({"head": ["eyes", "nose", "mouth"]}.get(parte_o, []))
                ajenas = [z for z in g3["zonas"] if z["p"] not in permitidas and z["p"] != "head"]
                tapa = pg.evaluate(TAPA_JS, [ido, ajenas])
                caja.comprobar(not tapa, d2, "el dibujo del objeto no tapa otras partes del muñeco", tapa, ob)
                m = g3["mun"]
                caja.comprobar(p["x"] >= m["x"] - 4 and p["x"] + p["w"] <= m["x"] + m["w"] + 4 and p["y"] >= m["y"] - 30 * kk and p["y"] + p["h"] <= m["y"] + m["h"] + 4, d2, "el objeto no se sale del muñeco", obligatorio=ob)
        if tipo == "jefe":
            caja.comprobar(all("is-hecho" in c for c in g3["pasos"]), donde, "al terminar, los 3 pasos del jefe estan hechos", g3["pasos"], ob)
    elif tipo == "rotular" and llego:
        et = g3["etiquetas"]
        caja.comprobar(len(et) == 1 and et[0]["texto"] == item["palabra"], donde, "la tarjeta queda pegada con su palabra", [e["texto"] for e in et], ob)
        if et:
            zs = [z for z in g3["zonas"] if z["p"] == item["parte"]]
            x0, y0 = min(z["x"] for z in zs), min(z["y"] for z in zs); x1, y1 = max(z["x"] + z["w"] for z in zs), max(z["y"] + z["h"] for z in zs)
            cx, cy = centro(et[0])
            e0 = et[0]
            solapa = max(0, min(e0["x"] + e0["w"], x1) - max(e0["x"], x0)) * max(0, min(e0["y"] + e0["h"], y1) - max(e0["y"], y0))
            # alineada con su parte (la zona mas a la derecha), fuera del muñeco y sin tapar ninguna zona
            zder = max(zs, key=lambda z: z["x"]); zcy = centro(zder)[1]
            otras = [z["p"] for z in g3["zonas"] if max(0, min(e0["x"] + e0["w"], z["x"] + z["w"]) - max(e0["x"], z["x"])) * max(0, min(e0["y"] + e0["h"], z["y"] + z["h"]) - max(e0["y"], z["y"])) > 0]
            caja.comprobar(abs(cy - zcy) <= 14 and solapa == 0 and not otras, donde, "la palabra queda junto a su parte, a su altura, sin taparla ni tapar otra",
                           "centro %.0f,%.0f parte y %.0f solapa %.0f otras %s" % (cx, cy, zcy, solapa, otras), ob)
            caja.comprobar(e0["x"] >= 0 and e0["x"] + e0["w"] <= g3["w"] + 0.5, donde, "la palabra cabe en la pantalla", "x %.0f-%.0f de %d" % (e0["x"], e0["x"] + e0["w"], g3["w"]), ob)
            caja.comprobar(pg.locator(".pp-guia").count() == 1, donde, "la palabra tiene su linea hasta la parte", obligatorio=ob)
    elif tipo == "usar" and llego:
        # la estrella es una pieza de papel (una imagen con su sombra), no el SVG de pixeles de la plantilla
        caja.comprobar(pg.locator("#pp-burb .pp-icono img").count() == 1 and pg.evaluate("() => { const i = document.querySelector('#pp-burb .pp-icono img'); return !!i && i.complete && i.naturalWidth > 0; }"),
                       donde, "el muñeco reacciona (estrella de papel)", obligatorio=ob)
    tiles.append(foto(pg, os.path.join(CARPETA, "%s_r%d_%d_C.png" % (perfil, ronda, i + 1))))
    pg.close()
    hojas.setdefault((perfil, ronda), []).extend((x, "%s · %s" % (donde.split(" (")[0], e)) for x, e in zip(tiles, ["A al empezar", "B tras un error", "C acierto con " + metodo]))


def prueba_cabeza_y_seleccion(ctx, perfil, datos):
    """Lo que el agente de prueba vio con ojos de niño: (1) tocar el CENTRO de la cabeza con el sombrero es un acierto, no «nariz»;
    (2) tras un fallo, el objeto sigue elegido y la parte correcta, tocada enseguida, funciona."""
    ob = perfil in V.OBLIGATORIOS
    donde = "%s niño distraído" % perfil
    # (1) sombrero en el centro de la cabeza
    pg = abrir_reto(ctx, 1, 0)
    g = pg.evaluate(GEOMETRIA_JS)
    cab = [z for z in g["zonas"] if z["p"] == "head"][0]
    cx, cy = centro(cab)
    pg.locator(".pp-obj[data-obj='hat']").click()
    if perfil == "pc":
        pg.mouse.click(cx, cy)
    else:
        pg.touchscreen.tap(cx, cy)
    ok = _espera(pg)
    caja.comprobar(ok, donde, "el sombrero tocado en el centro de la cabeza es un acierto", pg.inner_text("#rp-msg"), ob)
    pg.close()
    # (2) seleccion que se conserva tras un fallo
    pg = abrir_reto(ctx, 1, 1)
    pg.locator(".pp-obj[data-obj='glasses']").click()
    clic_parte(pg, perfil, "leg")
    caja.comprobar(pg.locator(".pp-obj.is-elegido").count() == 1, donde, "tras un fallo el objeto sigue elegido", obligatorio=ob)
    clic_parte(pg, perfil, "eyes")
    caja.comprobar(_espera(pg), donde, "tocar la parte correcta enseguida tras un fallo es un acierto", pg.inner_text("#rp-msg"), ob)
    pg.close()
    # (3) soltar fuera del muñeco avisa y el objeto sigue en el tendedero
    pg = abrir_reto(ctx, 1, 2)
    g = pg.evaluate(GEOMETRIA_JS)
    o = [o for o in g["objs"] if o["id"] == "glasses"][0]
    bx, by = centro(o)
    if perfil == "pc":
        pg.mouse.move(bx, by); pg.mouse.down(); pg.mouse.move(bx + 40, by + 5, steps=4); pg.mouse.move(g["w"] - 12, 40, steps=4); pg.mouse.up()
        pg.wait_for_timeout(150)
        caja.comprobar("Drop it" in pg.inner_text("#rp-msg"), donde, "soltar fuera del muñeco avisa", pg.inner_text("#rp-msg"), ob)
    pg.close()


def partida_completa(nav, perfil, datos):
    """Del PLAY al final, solo con aciertos: las 4 rondas, gemas y pantalla final."""
    ob = perfil in V.OBLIGATORIOS
    ctx, pg = V.pagina(nav, perfil, URL, errores_js)
    donde = "%s partida completa" % perfil
    pg.click("#play")
    pg.click(".rp-nivel[data-ronda='0']"); pg.click("#rp-go")
    n = len(datos["rondas"])
    try:
        for r, ronda in enumerate(datos["rondas"], 1):
            for i, it in enumerate(ronda["items"]):
                donde_i = "%s R%d·%d" % (donde, r, i + 1)
                pg.wait_for_selector("#pp-muneco .pp-zona", timeout=4000)
                if it["t"] == "dar":
                    pg.locator(".pp-obj[data-obj='%s']" % it["objeto"]).click(); clic_parte(pg, perfil, it["parte"])
                elif it["t"] == "usar":
                    clic_parte(pg, perfil, it["ok"][0])
                elif it["t"] == "rotular":
                    pg.locator(".pp-obj[data-obj='%s']" % it["palabra"]).click(); clic_parte(pg, perfil, it["parte"])
                else:
                    for paso in it["pasos"]:
                        pg.locator(".pp-obj[data-obj='%s']" % paso["objeto"]).click(); clic_parte(pg, perfil, paso["parte"])
                        pg.wait_for_timeout(200)
                if not caja.comprobar(_espera(pg), donde_i, "el acierto avanza", pg.inner_text("#rp-msg"), ob):
                    return ctx.close()
                pg.click("#rp-sig")
            pg.wait_for_selector("#rp-seguir", timeout=4000)
            if r < n:
                caja.comprobar("%d of %d" % (r, n) in pg.inner_text(".rp-consigna"), donde, "tras la ronda %d hay %d gema/s de %d" % (r, r, n), pg.inner_text(".rp-consigna"), ob)
                pg.click("#rp-seguir"); pg.click("#rp-go")
            else:
                pg.click("#rp-seguir")
        pg.wait_for_selector(".proto-final", timeout=5000)
        caja.comprobar("Paper Pal is ready" in pg.inner_text(".proto-final h2"), donde, "pantalla final", obligatorio=ob)
        caja.comprobar(not pg.evaluate(PIXELES_JS), donde, "la pantalla final no es pixel art", pg.evaluate(PIXELES_JS), ob)
        caja.comprobar(pg.locator(".proto-final .pp-icono img").count() == n, donde, "la pantalla final muestra una gema de papel por ronda (%d)" % n, pg.locator(".proto-final .pp-icono img").count(), ob)
    except Exception as e:
        caja.comprobar(False, donde, "la partida llega hasta el final", str(e).splitlines()[0], ob)
    ctx.close()


def _espera(pg):
    try:
        pg.wait_for_selector("#rp-sig:not([hidden])", timeout=3000)
        return True
    except Exception:
        return False


def main():
    t0 = time.time()
    with sync_playwright() as p:
        nav = V.lanzar(p)
        # La pagina cargo y tiene contenido (una pagina en blanco pasaria todos los controles).
        ctx0, pg0 = V.pagina(nav, "pc", URL, errores_js)
        pg0.wait_for_selector("#play", timeout=8000)
        datos = pg0.evaluate("window.SAMSAN_PAPERPAL")
        caja.comprobar(bool(datos) and len(datos["rondas"]) == 4 and len(datos["zonas"]) >= 9, "carga", "el boceto trae 4 rondas y las zonas del muñeco")
        caja.comprobar(sorted(set(z["p"] for z in datos["zonas"])) == sorted(datos["partes"]), "carga", "las nueve partes tienen zona", sorted(set(z["p"] for z in datos["zonas"])))
        caja.comprobar(not pg0.evaluate(PIXELES_JS), "carga", "la pantalla inicial no es pixel art", pg0.evaluate(PIXELES_JS))
        caja.comprobar(pg0.locator(".pp-inicio__muneco canvas").count() == 1, "carga", "la pantalla inicial muestra al niño de cartón")
        pg0.click("#play"); pg0.wait_for_selector(".rp-nivel", timeout=4000)
        caja.comprobar(not pg0.evaluate(PIXELES_JS), "carga", "el menu de rondas no es pixel art", pg0.evaluate(PIXELES_JS))
        ctx0.close()
        hojas = {}
        for perfil in V.PERFILES:
            obligatorio = perfil in V.OBLIGATORIOS
            if RAPIDO and not obligatorio:
                continue
            ctx, _ = V.pagina(nav, perfil, "about:blank", errores_js)
            for r, ronda in enumerate(datos["rondas"], 1):
                n_items = len(ronda["items"])
                # perfiles informativos: solo una muestra (el primero y el ultimo); --rapido: el 1, el 3 y el ultimo
                muestra = set(range(n_items)) if obligatorio and not RAPIDO else ({0, min(2, n_items - 1), n_items - 1} if RAPIDO else {0, n_items - 1})
                for i, item in enumerate(ronda["items"]):
                    if i in muestra:
                        verificar_reto(ctx, perfil, datos, r, i, item, hojas)
            ctx.close()
            if RAPIDO:
                continue
            ctx2, _ = V.pagina(nav, perfil, "about:blank", errores_js)
            prueba_cabeza_y_seleccion(ctx2, perfil, datos)
            ctx2.close()
            if obligatorio:
                partida_completa(nav, perfil, datos)
        nav.close()
    caja.comprobar(not errores_js, "JS", "cero errores de JS", errores_js[:3])
    for (perfil, ronda), lista in ([] if SIN_HOJAS else sorted(hojas.items())):
        ruta = os.path.join(CARPETA, "hoja-%s-r%d.png" % (perfil, ronda))
        V.hoja_contacto([t for t, _ in lista], [e for _, e in lista], ruta, columnas=3, ancho_celda=520 if perfil == "pc" else 400)
        print("hoja de contacto:", ruta)
    print("tiempo: %.0f s" % (time.time() - t0))
    json.dump({"fallas": caja.fallas, "avisos": caja.avisos, "buenas": caja.ok}, open(os.path.join(CARPETA, "informe.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    sys.exit(caja.cerrar("Paper Pal · verificación en Chrome real"))


if __name__ == "__main__":
    main()
