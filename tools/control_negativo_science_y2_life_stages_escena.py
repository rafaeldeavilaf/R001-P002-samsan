#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CONTROL NEGATIVO de tools/verify_science_y2_life_stages_escena.py (Family Album sobre el motor de papel)

    python3 tools/build.py --boceto science-y2-life-stages/family-album-escena
    python3 tools/control_negativo_science_y2_life_stages_escena.py

Una prueba que siempre da cero fallas puede no estar mirando (skill webapp-verificacion). Aqui se rompe a proposito una copia de la
pagina construida, de varias maneras, y se exige que el verificador la rechace (codigo 1). Si alguna pasa, el verificador esta ciego a
ese error y hay que arreglarlo antes de fiarse de el. Cada vuelta usa --rapido (solo pc y celular, retos 1, 3 y el ultimo; sin FPS).
    --desde=N --hasta=M   corre solo las roturas N a M-1 (para reanudar).
"""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERIFICADOR = os.path.join(ROOT, "tools", "verify_science_y2_life_stages_escena.py")
ORIGINAL = os.path.join(ROOT, "_local", "proto-science-y2-life-stages-family-album-escena.html")
TMP = os.path.join(ROOT, "_local", "verif", "life-stages-escena-roto.html")

# (nombre, [(texto original, texto roto)])
ROTURAS = [
    ("cualquier carta cabe en cualquier pagina",
     [("var lugar = validos(s).indexOf(destino) >= 0;", "var lugar = true; bien = true;")]),
    ("las paginas no tienen boton (sin teclado ni lector de pantalla)",
     [("toque: true, nombre: nombreD(d), orden: 20 + i", "toque: true, nombre: '', orden: 20 + i")]),
    ("el boton de cada carta no esta sobre su dibujo",
     [("toque: true, nombre: esRot ? c : nombreC(c)", "toque: { w: 60, h: 60, dx: 140, dy: 0 }, nombre: esRot ? c : nombreC(c)")]),
    ("la carta llega pero queda fuera de su pagina",
     [("var dyDest = esRot ?", "var dyDest = 400 + (esRot ?"), ("L.fotoH / 2 + 1;\n", "L.fotoH / 2 + 1);\n")]),
    ("la carta equivocada se queda donde la soltaron",
     [("              return ok;\n", "              return true;\n")]),
    ("la tira de cartas queda debajo de la barra (hay que hacer scroll)",
     [("L.tiraY = y + 4;", "L.tiraY = y + 404;")]),
    ("la pagina pedida no brilla en «Label the album»",
     [("if (esRot) M.brillar('d', item.destino, true);", "if (false) M.brillar('d', item.destino, true);")]),
    ("una pagina equivocada no dice nada",
     [("else ctx.fallo('Oops! Not the ' + nombreD(destino) + '. Try again.');", "else ctx.accion();")]),
    ("la mesa vuelve a ser pixel art",
     [("'.dz-mesa{width:100%;", "'.dz-mesa{image-rendering:pixelated;width:100%;")]),
    ("la escena nunca se duerme (dibuja en cada cuadro)",
     [("E.nodo({ pieza: tira(", "E.nodo({ dibujar: function () { E.pedir(); }, tam: { w: 1, h: 1, cx: 0, cy: 0 } }); E.nodo({ pieza: tira(")]),
    ("la carta puesta se puede volver a tomar",
     [("en.quitar(n, 'tomable'); n.toque = false;", "n.datos.puesta = true;")]),
]


def main():
    ciegas = []
    desde = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--desde=")), 0)
    hasta = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--hasta=")), 10 ** 6)
    if not os.path.exists(ORIGINAL):
        sys.exit("Falta %s. Corre antes: python3 tools/build.py --boceto science-y2-life-stages/family-album-escena" % ORIGINAL)
    os.makedirs(os.path.dirname(TMP), exist_ok=True)
    base = open(ORIGINAL, encoding="utf-8").read()
    for n, (nombre, cambios) in enumerate(ROTURAS):
        if n < desde or n >= hasta:
            continue
        roto = base
        for a, b in cambios:
            assert roto.count(a) >= 1, "la rotura «%s» ya no encuentra su texto (¿cambio el boceto?): %s" % (nombre, a[:60])
            roto = roto.replace(a, b, 1)
        open(TMP, "w", encoding="utf-8").write(roto)
        r = subprocess.run([sys.executable, "-X", "utf8", VERIFICADOR, TMP, "--sin-hojas", "--rapido"], capture_output=True, text=True,
                           encoding="utf-8", env=dict(os.environ, PYTHONIOENCODING="utf-8"))
        resumen = next((l for l in r.stdout.splitlines() if "comprobaciones buenas" in l), r.stderr[-200:])
        primera = next((l.strip() for l in r.stdout.splitlines() if l.strip().startswith("FALLA")), "")
        print("%-62s %s · codigo %d · %s" % (nombre, "RECHAZADA" if r.returncode == 1 else "PASO (mal)", r.returncode, resumen), flush=True)
        if primera:
            print("      " + primera[:170], flush=True)
        if r.returncode != 1:
            ciegas.append(nombre)
    if os.path.exists(TMP):
        os.remove(TMP)
    total = min(hasta, len(ROTURAS)) - desde
    print("\n" + ("TODO OK: el verificador rechazo las %d copias rotas" % total if not ciegas else "VERIFICADOR CIEGO a: " + ", ".join(ciegas)))
    sys.exit(1 if ciegas else 0)


if __name__ == "__main__":
    main()
