#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CAPTURA — abre una pagina del banco del motor de papel en un Chrome real y la mira.

  python3 tools/papel/captura.py _local/papel/escena.html --perfil celular --salida _local/papel/escena-celular.png
  python3 tools/papel/captura.py _local/papel/escena.html --guion tools/papel/pasos_escena.js --espera 600
  python3 tools/papel/captura.py _local/papel/escena.html --cpu 6 --guion ...     (CPU frenada x6: gama baja simulada)

--perfil   pc (1366x768, raton) | celular (390x844, toque) | corto | horizontal     (los de tools/boceto_verif.py)
--guion    archivo .js que se evalua en la pagina despues de cargar; puede ser una expresion o una
           funcion async `async () => { ... return dato; }`. Lo que devuelve se imprime como JSON.
--espera   milisegundos de espera antes de la captura (por defecto 400)
--cpu      factor de freno de la CPU (Emulation.setCPUThrottlingRate). Solo frena la CPU, no el procesador grafico.
--auditar  imprime ademas la auditoria de boceto_verif (zonas de toque de menos de 44 px, contraste, desborde)

Sale con codigo 1 si la pagina tuvo errores de JavaScript.
"""
import argparse, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import boceto_verif as BV  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pagina")
    ap.add_argument("--perfil", default="pc", choices=sorted(BV.PERFILES))
    ap.add_argument("--guion")
    ap.add_argument("--espera", type=int, default=400)
    ap.add_argument("--cpu", type=float, default=0)
    ap.add_argument("--salida")
    ap.add_argument("--auditar", action="store_true")
    a = ap.parse_args()

    from playwright.sync_api import sync_playwright
    ruta = os.path.abspath(a.pagina)
    if not os.path.exists(ruta):
        print("No existe " + ruta); return 1
    errores = []
    with sync_playwright() as p:
        nav = BV.lanzar(p)
        ctx = nav.new_context(**BV.PERFILES[a.perfil])
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errores.append(str(e)))
        pg.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        if a.cpu:
            cdp = ctx.new_cdp_session(pg)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": a.cpu})
        pg.goto("file:///" + ruta.replace("\\", "/"))
        pg.wait_for_timeout(300)
        dato = None
        if a.guion:
            with open(a.guion, encoding="utf-8") as fh:
                dato = pg.evaluate(fh.read())
        pg.wait_for_timeout(a.espera)
        if a.auditar:
            print("AUDITORIA " + json.dumps(BV.auditar(pg, a.perfil), ensure_ascii=False))
        if a.salida:
            os.makedirs(os.path.dirname(os.path.abspath(a.salida)), exist_ok=True)
            pg.screenshot(path=a.salida, full_page=False)
            print("CAPTURA " + a.salida)
        if dato is not None:
            print("DATO " + json.dumps(dato, ensure_ascii=False))
        nav.close()
    for e in errores:
        print("ERROR_JS " + e)
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main())
