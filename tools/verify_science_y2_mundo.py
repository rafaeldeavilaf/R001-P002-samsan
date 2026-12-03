#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA «PAPER SCIENCE» (prototipos/science-y2-mundo/paper-science.js) en un Chrome real (no es CI).

  python3 tools/build.py --boceto science-y2-mundo/paper-science
  python3 tools/verify_science_y2_mundo.py                 todo: cada reto en pc y celular, y el control negativo
  python3 tools/verify_science_y2_mundo.py --tema animals  solo un tema, sin control
  python3 tools/verify_science_y2_mundo.py --sin-control

Juega cada reto de los seis temas: primero mal (no debe avanzar ni castigar) y despues bien, arrastrando con el raton en pc
y tocando y tocando en el celular. Mide zonas de toque, que todo quepa sin scroll y que nada se pise. Las respuestas se
comparan con tablas escritas AQUI, no con las del juego. Deja una hoja de contacto por perfil: hay que mirarla entera.
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as BV  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from PIL import Image  # noqa: E402

PAGINA = os.path.join(BV.ROOT, "_local", "proto-science-y2-mundo-paper-science.html")
SALIDA = os.path.join(BV.SALIDA, "science-y2-mundo")
TEMAS = ["body", "stages", "animals", "habits", "materials", "habitats"]

# ---- Lo que es verdad, escrito aparte del juego ----
MAMA = dict(calf="cow", chick="hen", puppy="dog", kitten="cat", lamb="sheep", foal="horse", duckling="duck", piglet="pig")
PARTE = dict(hat="head", glasses="eyes", headphones="ears", apple="mouth", flower="nose", pencil="hand", trousers="leg", shoes="feet")
CASA = dict(camel="desert", cactus="desert", fish="ocean", turtle="ocean", monkey="jungle", parrot="jungle", lion="grassland", bear="ice")
DIARIA = {"apple", "banana", "carrot", "broccoli", "bread", "water"}
MOMENTO = [("sun is", "morning"), ("woke up", "morning"), ("wake up", "morning"), ("breakfast", "morning"), ("lunch", "lunch"), ("school is over", "afternoon"), ("after school", "afternoon"), ("dark", "night"), ("moon", "night"), ("before bed", "night")]
EDAD = [("cannot walk", "baby"), ("learning to walk", "toddler"), ("baby teeth", "child"), ("growing fast", "teenager"), ("go to work", "adult"), ("gray hair", "elder")]
# Lo que haria dudar: dos cartas que sirven para la misma pista.
DUDA = [("brush", {"tooth", "toothpaste"}), ("snack", {"apple", "carrot", "banana", "bread"}), ("fruit", {"apple", "banana"}), ("vegetable", {"carrot", "broccoli"}), ("mud", {"soap"}), ("hands", {"soap"}), ("tired", {"bed"}), ("sleepy", {"bed"}), ("play", {"ball"})]
FUNCION = {"See!": ["eyes"], "Hear!": ["ears"], "Smell!": ["nose"], "Eat!": ["mouth"], "Hold!": ["hand"], "Reach up!": ["arm", "hand"], "Kick!": ["leg", "feet"], "Step in the puddle!": ["feet", "leg"]}
FUNCION_OBJ = {"See!": "glasses", "Hear!": "headphones", "Smell!": "flower", "Eat!": "apple", "Hold!": "pencil", "Walk!": "shoes"}
MATERIAL = dict(squeeze=dict(block="hard", ball="soft", stone="hard", sponge="soft", scarf="soft", coin="hard", nut="hard", jar="hard"),
                water=dict(block="float", ball="float", stone="sink", sponge="float", coin="sink", nut="sink"),
                light=dict(block="not see-through", scarf="not see-through", nut="not see-through", jar="see-through", stone="not see-through"),
                magnet=dict(nut="magnetic", stone="not magnetic", jar="not magnetic", block="not magnetic", scarf="not magnetic"))


def momento(voz):
    v = voz.lower()
    return next((m for k, m in MOMENTO if k in v), None)


def verdad(tema, sol, paso):
    """(carta, destino) que de verdad van en este paso, segun las tablas de arriba."""
    s = sol["pasos"][paso] if sol["t"] == "jefe" else sol
    if sol["t"] == "rotular":
        return sol["destino"], sol["destino"]
    if tema == "body":
        if sol["t"] == "tocar":
            return None, FUNCION[sol["texto"]][0]
        c = FUNCION_OBJ[s["voz"]] if sol["t"] == "jefe" else s["carta"]
        return c, PARTE[c]
    if tema == "stages":
        e = [v for k, v in EDAD if k in (s.get("voz") or sol["texto"]).lower()]
        return (e[0], e[0]) if len(e) == 1 else (None, None)
    if tema == "animals":
        return s["carta"], MAMA[s["carta"]]
    if tema == "habits":
        if "everyday" in sol["destinos"]:
            return s["carta"], "everyday" if s["carta"] in DIARIA else "sometimes"
        return s["carta"], momento(s.get("voz") or sol["texto"])
    if tema == "habitats":
        return s["carta"], CASA[s["carta"]]
    if sol["t"] == "probar":
        return s["carta"], MATERIAL[sol["herramienta"]][s["carta"]]
    return s["carta"], "job"


class Juego:
    def __init__(self, nav, perfil, pagina, errores):
        self.perfil = perfil
        self.ctx = nav.new_context(**BV.PERFILES[perfil]); self.ctx.set_default_timeout(5000)
        self.pg = self.ctx.new_page()
        self.pg.on("pageerror", lambda e: errores.append("[%s] %s" % (perfil, e)))
        self.pg.on("console", lambda m: errores.append("[%s] %s" % (perfil, m.text)) if m.type == "error" else None)
        self.pg.goto("file:///" + pagina.replace("\\", "/")); self.pg.wait_for_timeout(300); self.pg.click("#play"); self.pg.wait_for_timeout(900)
        self.tactil = perfil == "celular"

    def est(self):
        return self.pg.evaluate("() => SAMSAN_CIENCIA.estado()")

    def abrir(self, t, r, i):
        self.pg.evaluate("c => SAMSAN_CIENCIA.abrir(c[0], c[1], c[2])", [t, r, i])
        for _ in range(30):
            self.pg.wait_for_timeout(100)
            e = self.est()
            if e and all(c["alfa"] >= 0.99 for c in e["cartas"]):
                return e
        return self.est()

    def carta(self, e, k):
        return next(c for c in e["cartas"] if c["k"] == k)

    def lugar(self, e, k):
        return next(c for c in e["lugares"] if c["k"] == k)

    def tocar(self, x, y):
        (self.pg.touchscreen.tap if self.tactil else self.pg.mouse.click)(x, y)

    def llevar(self, k, d, ms=620):
        e = self.est(); c, l = self.carta(e, k), self.lugar(e, d)
        if self.tactil:
            self.tocar(c["cx"], c["cy"]); self.pg.wait_for_timeout(90); self.tocar(l["cx"], l["cy"])
        else:
            m = self.pg.mouse; m.move(c["cx"], c["cy"]); m.down(); m.move(c["cx"], c["cy"] - 14, steps=3); m.move(l["cx"], l["cy"], steps=7); m.up()
        self.pg.wait_for_timeout(ms)
        return self.est()

    def libre(self):
        """Espera a que termine de probar un material."""
        self.pg.wait_for_timeout(500)
        for _ in range(45):
            e = self.est()
            if not e["bloqueada"]:
                return e
            self.pg.wait_for_timeout(100)
        return self.est()


def pisan(a, b, m=2):
    return a["x"] + m < b["x"] + b["w"] and b["x"] + m < a["x"] + a["w"] and a["y"] + m < b["y"] + b["h"] and b["y"] + m < a["y"] + a["h"]


def revisar(caja, J, t, r, i, e):
    q = "%s %s r%d i%d" % (J.perfil, t, r + 1, i)
    vw, vh = J.pg.evaluate("() => [innerWidth, innerHeight]")
    zs = [("carta " + c["k"], c) for c in e["cartas"]] + [("lugar " + l["k"], z) for l in e["lugares"] for z in l["zonas"]]
    caja(all(z["w"] >= 43.5 and z["h"] >= 43.5 for _, z in zs), q + ": zonas de toque de 44 px o mas", [(n, round(z["w"]), round(z["h"])) for n, z in zs if z["w"] < 43.5 or z["h"] < 43.5])
    caja(all(z["x"] >= -1 and z["y"] >= -1 and z["x"] + z["w"] <= vw + 1 and z["y"] + z["h"] <= vh + 1 for _, z in zs), q + ": todo a la vista sin scroll", [n for n, z in zs if z["y"] + z["h"] > vh + 1 or z["x"] < -1 or z["x"] + z["w"] > vw + 1])
    cs = e["cartas"]
    caja(not any(pisan(a, b) for x, a in enumerate(cs) for b in cs[x + 1:]), q + ": las cartas no se pisan")
    caja(not any(pisan(c, z) for c in cs for l in e["lugares"] for z in l["zonas"]), q + ": las cartas no tapan los lugares")
    if t != "body":
        ls = [l["zonas"][0] for l in e["lugares"]]
        caja(not any(pisan(a, b) for x, a in enumerate(ls) for b in ls[x + 1:]), q + ": los lugares no se pisan")
    else:
        cen = {l["k"]: l["zonas"][0] for l in e["lugares"]}
        ok = all(not pisan(cen[a], cen[b], 1) for a, b in (("eyes", "nose"), ("nose", "mouth"), ("eyes", "mouth")))
        caja(ok and cen["eyes"]["cy"] < cen["nose"]["cy"] < cen["mouth"]["cy"], q + ": ojos, nariz y boca en orden y sin pisarse", {k: [round(cen[k]["cy"]), round(cen[k]["h"])] for k in ("eyes", "nose", "mouth")})


def reto(caja, J, t, r, i):
    q = "%s %s r%d i%d" % (J.perfil, t, r + 1, i)
    e = J.abrir(t, r, i)
    if not caja(bool(e) and e["tema"] == t and e["ronda"] == r and e["item"] == i, q + ": abre"):
        return None
    revisar(caja, J, t, r, i, e)
    sol, pasos = e["sol"], len(e["sol"]["pasos"]) if e["sol"]["t"] == "jefe" else 1
    for p in range(pasos):
        c, d = verdad(t, sol, p)
        s = sol["pasos"][p] if sol["t"] == "jefe" else sol
        dec = s["palabra"] if sol["t"] == "rotular" else s.get("carta")
        if t == "habits" and "everyday" not in sol["destinos"]:
            du = next((v for k, v in DUDA if k in (s.get("voz") or sol["texto"]).lower()), None)
            caja(du is not None and len(du & set(sol["cartas"])) == 1 and c in du, q + ": la pista tiene una sola carta posible", [s.get("voz") or sol["texto"], sol["cartas"]])
        caja(d is not None and dec == c and (s["destino"] == d or (sol["t"] == "tocar" and d in sol["ok"])), q + ": la respuesta declarada es la verdadera", [dec, s["destino"], c, d])
        # --- mal primero
        if sol["t"] == "tocar":
            m = next(k for k in sol["destinos"] if k not in sol["ok"] and k != "head")
            l = J.lugar(J.est(), m); J.tocar(l["cx"], l["cy"]); J.pg.wait_for_timeout(250)
        elif sol["t"] == "rotular":
            J.llevar(next(k for k in sol["cartas"] if k != c), d, 500)
        elif sol["t"] in ("probar", "trabajo"):
            e = J.llevar(c, d, 450) if sol["t"] == "probar" else J.llevar(next(k for k in sol["cartas"] if k != c), "job", 450)
        else:
            J.llevar(c, next(k for k in (("feet", "hand") if t == "body" else sol["destinos"]) if k != d), 500)
        e = J.est()
        caja(not e["hecho"] and e["paso"] == p and J.pg.locator(".ps-msg.is-mal").count() == 1, q + ": lo equivocado no avanza y se explica", [e["hecho"], e["paso"], e["mensaje"]])
        for _ in range(12):
            if J.est()["tomada"] is None and not J.est()["bloqueada"]:
                break
            J.pg.wait_for_timeout(80)
        # --- bien
        if sol["t"] == "tocar":
            l = J.lugar(J.est(), d); J.tocar(l["cx"], l["cy"]); J.pg.wait_for_timeout(350)
        elif sol["t"] in ("probar", "trabajo"):
            e = J.llevar(c, sol["herramienta"], 350); caja(not e["hecho"] and e["probado"].get(c, {}).get(sol["herramienta"]), q + ": probar no decide, solo muestra", e["probado"])
            J.libre(); J.llevar(c, d, 500)
        else:
            J.llevar(c, d, 560)
    e = J.est()
    caja(e["hecho"] and J.pg.locator("#ps-next").is_visible(), q + ": con lo correcto se resuelve y sale NEXT", [e["hecho"], e["mensaje"], e["paso"]])
    J.pg.wait_for_timeout(250)
    f = os.path.join(SALIDA, "%s-%s-%d-%d.png" % (J.perfil, t, r + 1, i)); J.pg.screenshot(path=f)
    return f


def teclado(caja, nav, pagina, errores):
    """Un reto por tema, solo con el teclado."""
    J = Juego(nav, "pc", pagina, errores)
    for t, r, i in (("body", 0, 1), ("stages", 0, 1), ("animals", 0, 1), ("habits", 1, 1), ("habitats", 0, 1), ("animals", 2, 0), ("materials", 0, 1)):
        e = J.abrir(t, r, i); sol = e["sol"]; c, d = verdad(t, sol, 0)
        idc = "c-" + c
        def foco(nombre_id):
            return J.pg.evaluate("id => { const E = SAMSAN_CIENCIA; const b = [...document.querySelectorAll('.pp-espejo__b')].find(x => !x.hidden && x.getAttribute('aria-label') === id); if (b) b.focus(); return !!b; }", nombre_id)
        nom = J.pg.evaluate("a => { const t = SAMSAN_CIENCIA.temas[a[0]]; return t.cosas[a[1]] ? t.cosas[a[1]].n : a[1]; }", [t, c])
        metas = ([sol["herramienta"]] if sol["t"] == "probar" else []) + [d]
        for m in metas:
            J.libre(); ok = foco(nom); J.pg.keyboard.press("Enter"); J.pg.wait_for_timeout(150)
            idx = sol["destinos"].index(m)
            for v in range(40):
                et = J.pg.evaluate("() => document.activeElement.getAttribute('aria-label')")
                n = J.pg.evaluate("a => { const t = SAMSAN_CIENCIA.temas[a[0]]; return t.lugares[a[1]] ? t.lugares[a[1]].n : a[1]; }", [t, m])
                if et in ((n,) if t == "body" else ("Place %d" % (idx + 1),) if sol["t"] == "rotular" else ("Place: " + n,)):
                    break
                J.pg.keyboard.press("ArrowRight" if v % 3 else "ArrowDown"); J.pg.wait_for_timeout(40)
            J.pg.keyboard.press("Enter"); J.pg.wait_for_timeout(600)
        caja(J.est()["hecho"], "teclado %s r%d i%d: se resuelve sin raton" % (t, r + 1, i), [ok, J.est()["mensaje"]])
    J.ctx.close()


def flujo(caja, nav, pagina, errores):
    """Mapa -> rondas -> una ronda entera -> gema guardada -> recargar."""
    for perfil in ("pc", "celular"):
        J = Juego(nav, perfil, pagina, errores); pg = J.pg
        ls = pg.evaluate("() => SAMSAN_CIENCIA.lugaresMapa()"); vw, vh = pg.evaluate("() => [innerWidth, innerHeight]")
        caja(len(ls) == 6 and all(l["w"] >= 76 and l["h"] >= 76 and l["x"] >= 0 and l["y"] >= 0 and l["x"] + l["w"] <= vw and l["y"] + l["h"] <= vh for l in ls), perfil + ": mapa con seis lugares grandes y a la vista")
        a = BV.auditar(pg, perfil); caja(not a["contraste"] and not a["toque"] and a["desborde"] <= 0, perfil + ": mapa con contraste y toque", a)
        pg.screenshot(path=os.path.join(SALIDA, perfil + "-mapa.png"))
        l = next(x for x in ls if x["k"] == "habits"); J.tocar(l["cx"], l["cy"]); pg.wait_for_timeout(400)
        caja(pg.evaluate("() => SAMSAN_CIENCIA.pantalla()") == "rondas" and pg.locator(".ps-ronda").count() == 4, perfil + ": el lugar abre sus cuatro rondas")
        a = BV.auditar(pg, perfil); caja(not a["contraste"] and not a["toque"] and a["desborde"] <= 0, perfil + ": rondas con contraste y toque", a)
        pg.screenshot(path=os.path.join(SALIDA, perfil + "-rondas.png"))
        pg.locator(".ps-ronda").nth(3).click(); pg.wait_for_timeout(900)
        for i in range(3):
            for p in range(3):
                e = J.est(); s = e["sol"]["pasos"][p]; J.llevar(s["carta"], s["destino"], 600)
            caja(J.est()["hecho"], "%s: ronda entera, reto %d" % (perfil, i + 1))
            pg.locator("#ps-next").click(); pg.wait_for_timeout(900)
        caja(pg.evaluate("() => SAMSAN_CIENCIA.pantalla()") == "fin" and pg.evaluate("() => JSON.parse(localStorage.getItem('samsan:proto-paper-science')).habits.join()") == "3", perfil + ": al terminar hay gema y queda guardada")
        pg.screenshot(path=os.path.join(SALIDA, perfil + "-fin.png"))
        pg.reload(); pg.wait_for_timeout(300); pg.click("#play"); pg.wait_for_timeout(900)
        caja("1 of 4" in pg.evaluate("() => [...document.querySelectorAll('.pp-espejo__b')].map(b => b.getAttribute('aria-label')).join('|')"), perfil + ": la gema sigue tras recargar")
        # pistas: tres peldaños y al tercero brilla el lugar
        J.abrir("animals", 0, 3)
        for _ in range(3):
            pg.get_by_role("button", name="HINT").click(); pg.wait_for_timeout(150)
        e = J.est(); caja(e["pista"] == 3 and e["brillos"] >= 2 and "cat" in e["mensaje"], perfil + ": tres pistas, la ultima dice a donde", [e["pista"], e["brillos"], e["mensaje"]])
        J.ctx.close()
    # movimiento reducido: se juega igual
    ctx = nav.new_context(viewport={"width": 1366, "height": 768}, reduced_motion="reduce"); J = Juego.__new__(Juego); J.perfil, J.ctx, J.pg, J.tactil = "pc", ctx, ctx.new_page(), False
    J.pg.on("pageerror", lambda e: errores.append("[reducido] %s" % e)); J.pg.goto("file:///" + pagina.replace("\\", "/")); J.pg.wait_for_timeout(300); J.pg.click("#play"); J.pg.wait_for_timeout(400)
    J.abrir("animals", 0, 1); caja(J.llevar("calf", "cow", 500)["hecho"], "movimiento reducido: se juega igual"); ctx.close()


ROTURAS = [
    ("acepta-todo", "cualquier lugar vale", "var buena = k === cartaBuena(), lugarBien = vale(d, s().destino);", "var buena = true, lugarBien = true;", ("animals", 0, 2)),
    ("cria-mal", "el cerdito va con la vaca", "pig: 'piglet' }", "pig: 'calf' }", ("animals", 0, 7)),
    ("sin-probar", "se clasifica sin probar", "if (!probado[k] || !probado[k][item.herramienta]) return mal(d,", "if (false) return mal(d,", ("materials", 0, 1)),
    ("tabla", "la piedra flota", "stone: ['hard', 'sink', NS, NM]", "stone: ['hard', 'float', NS, NM]", ("materials", 1, 1)),
    ("castiga", "el error no explica", "aviso(x, 'mal'); velar();", "velar();", ("habits", 0, 1)),
    ("cartas-chicas", "cartas de menos de 44 px", "(ang ? 84 : 112), ch", "(ang ? 30 : 30), ch", ("habitats", 0, 2)),
    ("se-pisan", "los lugares se pisan", "* (pw + sep), y = ay", "* (pw * 0.5), y = ay", ("habitats", 1, 0)),
    ("cara-corrida", "la boca sobre la nariz", "['mouth', c.x, c.y + 110 * hk,", "['mouth', c.x, c.y + 60 * hk,", ("body", 0, 1)),
    ("funcion", "oler con los ojos", "usar('Smell!', 'nose',", "usar('Smell!', 'eyes',", ("body", 1, 2)),
    ("habitat", "el oso polar en el desierto", "bear: ['ice',", "bear: ['desert',", ("habitats", 0, 2)),
    ("palabra", "cualquier palabra rotula", "function cartaBuena() { return esRot ? item.palabra : s().carta; }", "function cartaBuena() { return esRot ? item.cartas.filter(function (z) { return z !== item.palabra; })[0] : s().carta; }", ("stages", 2, 0)),
    ("gatea", "la pista del toddler sirve para el bebe", "toddler: 'I am learning to walk. I say a few words.'", "toddler: 'I cannot walk yet. I say a few words.'", ("stages", 1, 0)),
    ("dos-cartas", "dos cartas para la misma pista", "'tooth apple soap bed')", "'tooth apple soap toothpaste bed')", ("habits", 3, 2)),
    ("sin-next", "no sale NEXT", "bSig.style.display = ''; bSig.focus", "bSig.focus", ("animals", 0, 1)),
]


def main():
    if not os.path.exists(PAGINA):
        print("Falta " + PAGINA + ". Corre antes: python3 tools/build.py --boceto science-y2-mundo/paper-science"); return 1
    os.makedirs(SALIDA, exist_ok=True)
    solo = sys.argv[sys.argv.index("--tema") + 1].split(",") if "--tema" in sys.argv else TEMAS
    fallas, bien, errores = [], [0], []

    def caja(c, que, dato=None):
        if c:
            bien[0] += 1
        else:
            fallas.append(que); print("  MAL  " + que + (" -> " + json.dumps(dato, ensure_ascii=False)[:260] if dato is not None else ""))
        return bool(c)

    with sync_playwright() as p:
        nav = BV.lanzar(p)
        for perfil in ("pc", "celular"):
            J, fotos = Juego(nav, perfil, PAGINA, errores), []
            rondas = J.pg.evaluate("() => Object.fromEntries(SAMSAN_CIENCIA.orden.map(k => [k, SAMSAN_CIENCIA.temas[k].rondas.map(r => r.items.length)]))")
            caja(list(rondas) == TEMAS, perfil + ": los seis temas, en el orden de la guia", list(rondas))
            for t in solo:
                for r, n in enumerate(rondas[t]):
                    for i in range(n):
                        try:
                            f = reto(caja, J, t, r, i)
                            if f:
                                fotos.append(f)
                        except Exception as ex:  # noqa: BLE001
                            caja(False, "%s %s r%d i%d: se corto" % (perfil, t, r + 1, i), str(ex).split("\n")[0][:160])
                print("  %s %s: %d bien, %d mal" % (perfil, t, bien[0], len(fallas)))
            J.ctx.close()
            if fotos:
                W = 320 if perfil == "pc" else 150
                a = [Image.open(f).convert("RGB") for f in fotos]; H = int(a[0].size[1] * W / a[0].size[0]); col = 6 if perfil == "pc" else 14
                o = Image.new("RGB", (W * col, H * (-(-len(a) // col))))
                for k, x in enumerate(a):
                    o.paste(x.resize((W, H)), ((k % col) * W, (k // col) * H))
                o.save(os.path.join(SALIDA, "hoja-%s.png" % perfil))
                for f in fotos:
                    os.remove(f)
        if solo == TEMAS:
            teclado(caja, nav, PAGINA, errores); flujo(caja, nav, PAGINA, errores)
        caja(not errores, "cero errores de JavaScript y de consola", errores[:4])
        print("%d comprobaciones bien, %d mal" % (bien[0], len(fallas)))
        mal = len(fallas)
        if not mal and solo == TEMAS and "--sin-control" not in sys.argv:
            html, rech = open(PAGINA, encoding="utf-8").read().replace("\r\n", "\n"), 0
            for clave, que, a, b, (t, r, i) in ROTURAS:
                if html.count(a) != 1:
                    print("  MAL control %s: el texto aparece %d veces" % (clave, html.count(a))); mal += 1; continue
                ruta = os.path.join(SALIDA, "control_%s.html" % clave); open(ruta, "w", encoding="utf-8").write(html.replace(a, b))
                f, e2 = [], []
                try:
                    J = Juego(nav, "pc", ruta, e2); x = reto(lambda c, q, d=None: (None if c else f.append(q)) or bool(c), J, t, r, i); J.ctx.close()
                    if x:
                        os.remove(x)
                except Exception as ex:  # noqa: BLE001
                    f.append("se corto: " + str(ex).split("\n")[0][:80])
                os.remove(ruta)
                if f or e2:
                    rech += 1; print("  rechazada %s (%s): %s" % (clave, que, (f or e2)[0]))
                else:
                    mal += 1; print("  MAL control %s: la copia rota paso" % clave)
            print("control negativo: %d de %d copias rotas rechazadas" % (rech, len(ROTURAS)))
        nav.close()
    print("TODO OK" if not mal else "FALLAS %d" % mal)
    return 1 if mal else 0


if __name__ == "__main__":
    sys.exit(main())
