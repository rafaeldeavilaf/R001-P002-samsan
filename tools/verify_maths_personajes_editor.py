#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VERIFICA EL EDITOR DE PERSONAJES en un Chrome real (no es CI).

  python3 tools/build.py --boceto maths-personajes/editor
  python3 tools/verify_maths_personajes_editor.py              las comprobaciones y el control negativo
  python3 tools/verify_maths_personajes_editor.py --sin-control

Recorre lo que hace Rafael: abrir, cambiar cada pestana, deslizar, arrastrar un accesorio, deshacer, exportar,
recargar, importar, rechazar archivos malos, y el azar. El control negativo corre lo mismo sobre copias rotas de la
pagina, que tienen que fallar. Deja capturas en _local/papel/editor-*.png: hay que mirarlas.
"""
import json, os, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import boceto_verif as BV  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

PAGINA = os.path.join(BV.ROOT, "_local", "proto-maths-personajes-editor.html")
SALIDA = os.path.join(BV.ROOT, "_local", "papel")

# (clave, que se rompe, texto original, texto roto). Cada copia debe hacer fallar al menos una comprobacion.
ROTURAS = [
    ("sin-guardar", "no guarda en el navegador", "window.localStorage.setItem(LLAVE,", "void (0 && LLAVE,"),
    ("deshacer", "Deshacer no hace nada", "iH = i; J = JSON.parse(hist[i]);", "iH = i;"),
    ("importa-malo", "importa archivos malos", "if (!v.ok) { decir('No se importó: ' + explicar(v.errores)); return; }", "if (!v.ok) { abrir(j, 'ok'); return; }"),
    ("pisa", "importar pisa lo guardado", "j.id = libre(j.id);\n      abrir(", "j.id = j.id;\n      abrir("),
    ("exporta-viejo", "Exportar no descarga", "a.click(); a.remove();", "a.remove();"),
    ("no-redibuja", "la vista no se rehace", "sucio = 0; rehacer(s === 1);", "sucio = 0;"),
    ("arrastre", "arrastrar no mueve el accesorio", "j.partes[parte].dx = Math.round(", "j.partes[parte].nada = Math.round("),
    ("chico", "botones de menos de 44 px", "min-height:44px;font:800 16px", "min-height:24px;font:800 16px"),
    ("foco", "el foco se pierde al repintar", "k[i].focus({ preventScroll: true });", ""),
    ("raros", "pierde lo que no entiende", "raros: raros }", "raros: {} }"),
    ("cuerpos", "cambiar de cuerpo no limpia lo anterior", "delete j.cuerpo; delete j.proporciones; delete j.piel; delete j.piel2;", ""),
    ("quitar", "no se puede quitar la cola", "else poner(j, 'cuerpo.' + slot, null); });", "else poner(j, 'cuerpo.' + slot, undefined); });"),
    ("azar", "el azar hace personajes malos", "j.piel = unoDe(R.tonos);", "j.piel = 'azul';"),
]


def correr(nav, pagina, detalle=True, capturas=False):
    fallas, errores = [], []

    def ok(c, que, dato=None):
        if c:
            if detalle:
                print("  bien  " + que)
        else:
            fallas.append(que)
            if detalle:
                print("  MAL   " + que + (" -> " + json.dumps(dato, ensure_ascii=False)[:300] if dato is not None else ""))
        return c

    ctx = nav.new_context(viewport={"width": 1366, "height": 768}, accept_downloads=True)
    ctx.set_default_timeout(4000)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errores.append(str(e)))
    pg.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
    url = "file:///" + pagina.replace("\\", "/")

    def abrir():
        pg.goto(url); pg.wait_for_timeout(250); pg.click("#play"); pg.wait_for_timeout(500)
    js = lambda: pg.evaluate("() => window.__editor.json()")
    clic = lambda k: pg.locator("[data-k='%s']" % k).first.click()
    tab = lambda k: (clic("tab:" + k), pg.wait_for_timeout(120))
    nota = lambda: pg.locator(".ep-nota").inner_text()
    ejecuta = lambda f: pg.evaluate(f)

    def cap(nombre):
        if capturas:
            pg.screenshot(path=os.path.join(SALIDA, "editor-%s.png" % nombre))

    try:
        abrir()
        ok(js()["esqueleto"] == "persona", "abre con un personaje nuevo")
        ok(ejecuta("() => document.documentElement.scrollHeight <= innerHeight + 1 || document.querySelector('.ep-panel').getBoundingClientRect().bottom <= innerHeight"), "barra, vista, pruebas y panel a la vista en 1366 x 768")
        ok(ejecuta("() => document.querySelector('.ep-nota').getBoundingClientRect().bottom <= innerHeight"), "el aviso queda a la vista")
        ok(ejecuta("() => { const t = __editor.titere(); return !!t && t.estado().nodo && t.cara.estado().vida; }"), "el personaje esta vivo en la vista")
        cap("cuerpo")
        # --- cada pestana: se abre, sin zonas chicas ni contraste malo
        for k in ("cuerpo", "pelo", "cara", "ropa", "extras", "caracter"):
            tab(k)
            a = BV.auditar(pg, "pc")
            ok(not a["toque"] and not a["contraste"] and a["desborde"] <= 0, "pestana %s: toque de 44 px, contraste y sin desborde" % k, a)
            cap("tab-" + k)
        # --- cambios
        tab("cuerpo"); clic("piel:#5c3821"); pg.wait_for_timeout(150)
        ok(js().get("piel") == "#5c3821" and ejecuta("() => __editor.titere().hueso('manoIzq')._pz.receta.color") == "#5c3821", "la piel cambia el personaje a la vista")
        ok(ejecuta("() => document.activeElement.dataset.k") == "piel:#5c3821", "tras elegir, el foco sigue en lo elegido")
        clic("cabeza:cabezaCuadrada"); pg.wait_for_timeout(150)
        ok(js()["cuerpo"]["cabeza"]["rasgo"] == "cabezaCuadrada", "cambia la forma de la cabeza")
        alto0 = ejecuta("() => __editor.titere().reposo.h")
        s = pg.locator("[data-k='proporciones.piernaLargo']"); s.focus()
        for _ in range(30):
            pg.keyboard.press("ArrowRight")
        pg.wait_for_timeout(250)
        ok(js()["proporciones"]["piernaLargo"] > 1.2 and ejecuta("() => __editor.titere().reposo.h") > alto0 + 10, "un deslizador con el teclado alarga las piernas", js().get("proporciones"))
        tab("pelo"); clic("peinado:trenzas"); clic("colorPelo:#b5582a"); pg.wait_for_timeout(150)
        ok(js().get("peinado") == "trenzas" and js().get("colorPelo") == "#b5582a" and ejecuta("() => !!__editor.titere().hueso('pelo0')"), "peinado y color de pelo")
        tab("cara"); clic("estilo:medialuna"); pg.wait_for_timeout(150)
        ok(js()["cara"]["estilo"] == "medialuna", "estilo de ojos")
        clic("connariz"); pg.wait_for_timeout(100); ok(js()["cara"].get("nariz") is False, "quita la nariz"); clic("connariz")
        tab("ropa"); clic("torso:torsoRayas"); clic("pie:zapato"); clic("cuerpo.pie.color:#f2c14e"); pg.wait_for_timeout(150)
        ok(js()["cuerpo"]["torso"]["rasgo"] == "torsoRayas" and js()["cuerpo"]["pie"] == {"rasgo": "zapato", "color": "#f2c14e"}, "ropa y zapatos", js().get("cuerpo"))
        tab("extras"); clic("mas:estrella"); pg.wait_for_timeout(200)
        ok(len(js()["partes"]) == 1, "agrega un accesorio")
        c = pg.locator(".ep-escena canvas").first.bounding_box(); x, y = c["x"] + c["width"] / 2, c["y"] + c["height"] / 2
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 40, y + 20, steps=6); pg.mouse.up(); pg.wait_for_timeout(250)
        p = js()["partes"][0]
        ok(p.get("dx", 0) > 15 and p.get("dy", 0) > 5, "arrastrar sobre el personaje mueve el accesorio", p)
        clic("espejo"); pg.wait_for_timeout(150); ok(ejecuta("() => !!__editor.titere().hueso('p0b')"), "tambien al otro lado")
        tab("caracter"); pg.locator("[data-k='caracter.exagera']").fill("1.5"); pg.wait_for_timeout(200)
        ok(js()["caracter"]["exagera"] == 1.5, "caracter")
        for e in ("feliz", "sorprendido", "curioso", "pensando", "concentrado", "orgulloso", "casi"):
            clic("expr:" + e); pg.wait_for_timeout(60)
        ok(ejecuta("() => __editor.titere().cara.estado().expresion") == "casi", "las expresiones se prueban")
        clic("camina"); pg.wait_for_timeout(250); ok(ejecuta("() => __editor.titere().estado().ciclo") == "camina", "camina"); clic("pose:saluda"); pg.wait_for_timeout(350)
        cap("armado")
        # --- deshacer y rehacer
        lleno = js()
        clic("deshacer"); pg.wait_for_timeout(150)
        ok(js() != lleno and js().get("caracter", {}).get("exagera") != 1.5, "deshacer quita el ultimo cambio")
        pg.keyboard.press("Control+y"); pg.wait_for_timeout(150); ok(js() == lleno, "rehacer (Ctrl+Y) lo devuelve")
        # --- nombre
        i = pg.locator("[data-k='id']"); i.fill("Mi  Ñandú 2!"); i.press("Tab"); pg.wait_for_timeout(150)
        ok(js()["id"] == "mi-nandu-2", "el nombre se limpia", js()["id"])
        i.fill("7"); i.press("Tab"); pg.wait_for_timeout(100); ok(js()["id"] == "mi-nandu-2", "un nombre malo se rechaza")
        # --- exportar, recargar, importar
        try:
            with pg.expect_download(timeout=3000) as d:
                clic("exportar")
            ruta = os.path.join(tempfile.mkdtemp(), d.value.suggested_filename); d.value.save_as(ruta)
            texto = open(ruta, encoding="utf-8").read()
            ok(d.value.suggested_filename == "mi-nandu-2.json" and json.loads(texto)["peinado"] == "trenzas" and len(texto) < 20480, "exporta el archivo con su nombre")
        except Exception as e:  # noqa: BLE001
            ok(False, "exporta el archivo con su nombre", str(e)[:80]); texto, ruta = None, None
        antes = js(); abrir()
        ok(js() == antes, "al recargar sigue donde iba", [js().get("id"), antes.get("id")])
        if ruta:
            clic("nuevo"); pg.wait_for_timeout(150)
            pg.set_input_files("#ep-archivo", ruta); pg.wait_for_timeout(350)
            ok(js()["id"] == "mi-nandu-2" and pg.evaluate("() => __editor.texto()") == texto, "importar y volver a exportar da el mismo archivo", js()["id"])
            otro = json.loads(texto); otro["piel"] = "#f6dcc8"
            r2 = os.path.join(os.path.dirname(ruta), "otro.json"); open(r2, "w", encoding="utf-8").write(json.dumps(otro))
            pg.set_input_files("#ep-archivo", r2); pg.wait_for_timeout(350)
            ok(js()["id"] == "mi-nandu-2-2" and "mi-nandu-2" in ejecuta("() => __editor.guardados()"), "importar otro con el mismo nombre no pisa el guardado", js()["id"])
            for nombre, contenido, queda in (("roto", "{", "JSON"), ("malo", json.dumps(dict(otro, html="<b>")), "No se import"), ("pulpo", json.dumps(dict(otro, esqueleto="pulpo")), "No se import"), ("gordo", "x" * 30000, "grande")):
                r3 = os.path.join(os.path.dirname(ruta), nombre + ".json"); open(r3, "w", encoding="utf-8").write(contenido)
                a0 = js(); pg.set_input_files("#ep-archivo", r3); pg.wait_for_timeout(250)
                ok(js() == a0 and queda in nota(), "archivo malo (%s): se rechaza y se explica" % nombre, nota())
        # --- cuatro patas y criatura
        for esq, slots, quita, hueso in (("cuadrupedo", ("cuerpo:troncoManchas", "orejas:orejaCaida", "hocico:hocicoGato", "pata:pataPezuna", "cola:colaEsponja"), "cola", "cola"), ("criatura", ("cuerpo:bultoRobot", "brazo:brazoResorte", "mano:manoPinza", "pierna:piernaResorte", "pie:piePlaca"), "pierna", "piernaIzq")):
            tab("cuerpo"); clic("esq:" + esq); pg.wait_for_timeout(300)
            ok(js()["esqueleto"] == esq and "peinado" not in js() and not js().get("cuerpo") and ejecuta("() => __editor.titere().estado().nodo"), "pasa a " + esq)
            for k in slots:
                clic(k); pg.wait_for_timeout(120)
            ok(all(js()["cuerpo"][k.split(":")[0]]["rasgo"] == k.split(":")[1] for k in slots), esq + ": cambia cada parte", js().get("cuerpo"))
            s = pg.locator("[data-k^='proporciones.']").first; v0 = ejecuta("() => __editor.titere().reposo.w * __editor.titere().reposo.h"); s.focus()
            for _ in range(25):
                pg.keyboard.press("ArrowRight")
            pg.wait_for_timeout(250); ok(ejecuta("() => __editor.titere().reposo.w * __editor.titere().reposo.h") > v0 * 1.03, esq + ": una proporcion cambia el tamano")
            clic("con:" + quita); pg.wait_for_timeout(200); ok(js()["cuerpo"][quita] is None and not ejecuta("() => !!__editor.titere().hueso('%s')" % hueso), esq + ": quita " + quita)
            clic("con:" + quita); pg.wait_for_timeout(200); ok(ejecuta("() => !!__editor.titere().hueso('%s')" % hueso), esq + ": lo vuelve a poner")
            for k in ("cuerpo", "pelo", "cara", "ropa", "extras", "caracter"):
                tab(k); a = BV.auditar(pg, "pc")
                ok(not a["toque"] and not a["contraste"] and a["desborde"] <= 0, "%s, pestana %s: toque, contraste y sin desborde" % (esq, k), a); cap("%s-%s" % (esq, k))
            tab("extras"); clic("mas:antenas"); clic("mas:bufanda"); pg.wait_for_timeout(250); ok(ejecuta("() => __editor.titere().hueso('p' + (__editor.json().partes.length - 1)).escena !== undefined") and ejecuta("() => SAMSAN_PAPEL.personaje.validar(__editor.json()).ok"), esq + ": lleva accesorios")
            for k in ("saluda", "celebra", "piensa", "senalaDer", "asiente", "niega"):
                clic("pose:" + k); pg.wait_for_timeout(120)
            clic("camina"); pg.wait_for_timeout(200); ok(ejecuta("() => __editor.titere().estado().ciclo") == "camina", esq + ": camina"); clic("camina"); cap(esq + "-armado")
            vistos, malos = set(), 0
            for _ in range(30):
                clic("azar"); pg.wait_for_timeout(45); vistos.add(json.dumps(js(), sort_keys=True))
                malos += 0 if ejecuta("() => SAMSAN_PAPEL.personaje.validar(__editor.json()).ok && __editor.titere().estado().nodo") else 1
            ok(malos == 0 and len(vistos) > 25 and js()["esqueleto"] == esq, esq + ": 30 al azar, todos validos y distintos", [malos, len(vistos)]); cap(esq + "-azar")
        # --- objeto, personajes del juego, azar
        tab("cuerpo"); clic("esq:objeto"); pg.wait_for_timeout(250); ok(js()["esqueleto"] == "objeto" and "piel" not in js(), "pasa a objeto")
        clic("objeto:roca"); tab("extras"); clic("mas:gorra"); pg.wait_for_timeout(250); ok(ejecuta("() => !!__editor.titere().hueso('p0')"), "el objeto lleva gorra"); cap("objeto")
        clic("pose:rueda"); pg.wait_for_timeout(200)
        for k in ("azar",) * 10:
            clic(k); pg.wait_for_timeout(50)
        ok(ejecuta("() => SAMSAN_PAPEL.personaje.validar(__editor.json()).ok"), "azar de objetos")
        pg.locator("select[aria-label='Abrir un personaje']").select_option("j:chispa"); pg.wait_for_timeout(300)
        ok(js()["id"].startswith("chispa"), "abre uno del juego")
        vistos, malos = set(), 0
        for _ in range(40):
            clic("azar"); pg.wait_for_timeout(45); vistos.add(json.dumps(js(), sort_keys=True))
            malos += 0 if ejecuta("() => SAMSAN_PAPEL.personaje.validar(__editor.json()).ok && __editor.titere().estado().nodo") else 1
        ok(malos == 0 and len(vistos) > 30, "40 personajes al azar, todos validos y distintos", [malos, len(vistos)])
        clic("duplicar"); pg.wait_for_timeout(150); ok(js()["id"].startswith("chispa-"), "duplicar")
        n0 = len(ejecuta("() => __editor.guardados()")); clic("borrar"); ok(len(ejecuta("() => __editor.guardados()")) == n0, "borrar pide confirmar"); clic("borrar"); pg.wait_for_timeout(200)
        ok(len(ejecuta("() => __editor.guardados()")) == n0 - 1, "borrar quita solo ese")
    except Exception as e:  # noqa: BLE001
        ok(False, "el recorrido se corto", str(e).split("\n")[0][:160])
    # uno que el editor no entiende se conserva
    try:
        pg.evaluate("() => localStorage.setItem('samsan:editor-personajes', JSON.stringify({ actual: 'x', guardados: { viejo: { version: 9, id: 'viejo' } } }))"); abrir(); clic("azar"); pg.wait_for_timeout(150)
        ok("version\":9" in pg.evaluate("() => localStorage.getItem('samsan:editor-personajes')"), "un guardado que el editor no entiende no se pierde")
    except Exception as e:  # noqa: BLE001
        ok(False, "un guardado que el editor no entiende no se pierde", str(e)[:100])
    # un guardado danado no impide abrir
    try:
        pg.evaluate("() => localStorage.setItem('samsan:editor-personajes', '{roto')"); abrir(); ok(js()["version"] == 1, "un guardado danado no impide abrir")
    except Exception as e:  # noqa: BLE001
        ok(False, "un guardado danado no impide abrir", str(e)[:100])
    ok(not errores, "cero errores de JavaScript y de consola", errores[:3])
    ctx.close()
    if capturas:
        ctx = nav.new_context(**BV.PERFILES["celular"]); pg = ctx.new_page(); e2 = []
        pg.on("pageerror", lambda e: e2.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(300); pg.click("#play"); pg.wait_for_timeout(600)
        a = BV.auditar(pg, "celular"); ok(not e2 and a["desborde"] <= 0 and not a["toque"], "en 390 x 844 carga, sin desborde y con toque de 44 px", [e2, a])
        pg.screenshot(path=os.path.join(SALIDA, "editor-celular.png")); ctx.close()
    return fallas


def main():
    if not os.path.exists(PAGINA):
        print("Falta " + PAGINA + ". Corre antes: python3 tools/build.py --boceto maths-personajes/editor"); return 1
    os.makedirs(SALIDA, exist_ok=True)
    with sync_playwright() as p:
        nav = BV.lanzar(p)
        fallas = correr(nav, PAGINA, capturas=True)
        mal = len(fallas)
        print(("FALLAS %d" % mal) if mal else "TODO OK")
        if not mal and "--sin-control" not in sys.argv:
            html, rech = open(PAGINA, encoding="utf-8").read().replace("\r\n", "\n"), 0
            for clave, que, a, b in ROTURAS:
                if html.count(a) != 1:
                    print("  MAL control %s: el texto aparece %d veces" % (clave, html.count(a))); mal += 1; continue
                ruta = os.path.join(SALIDA, "editor_control_%s.html" % clave)
                open(ruta, "w", encoding="utf-8").write(html.replace(a, b))
                f = correr(nav, ruta, detalle=False); os.remove(ruta)
                if f:
                    rech += 1; print("  rechazada %s (%s): %s" % (clave, que, f[0]))
                else:
                    mal += 1; print("  MAL control %s: la copia rota paso" % clave)
            print("control negativo: %d de %d copias rotas rechazadas" % (rech, len(ROTURAS)))
        nav.close()
    return 1 if mal else 0


if __name__ == "__main__":
    sys.exit(main())
