#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CONTROL NEGATIVO de tools/verify_science_y2_ciencias.py

    python3 tools/build.py
    python3 tools/control_negativo_science_y2_ciencias.py

Una prueba que siempre da cero fallas puede no estar mirando (skill webapp-verificacion). Aqui se rompe a proposito una copia de
cada boceto, de varias maneras, y se exige que el verificador la rechace (codigo 1). Si alguna pasa, el verificador esta ciego a ese
error y hay que arreglarlo antes de fiarse de el. Cada vuelta usa --rapido (solo pc y celular, retos 1, 3 y el ultimo).
    --desde=N --hasta=M   corre solo las roturas N a M-1 (para reanudar).
"""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERIFICADOR = os.path.join(ROOT, "tools", "verify_science_y2_ciencias.py")
TMP = os.path.join(ROOT, "_local", "verif", "ciencias-roto.html")

# (nombre, boceto del verificador, carpeta, archivo, [(texto original, texto roto)])
ROTURAS = [
    ("cualquier carta cabe en cualquier lugar", "life-stages", "science-y2-life-stages", "family-album",
     [("var lugar = validos(s).indexOf(destino) >= 0;", "var lugar = true; bien = true;")]),
    ("los lugares miden 30 px (no se pueden tocar)", "animal-babies", "science-y2-animal-babies", "night-barn",
     [(".dz-destino{position:relative;", ".dz-destino{width:30px;height:30px;overflow:hidden;position:relative;")]),
    ("el arte vuelve a ser pixel art", "habitats", "science-y2-habitats", "home-for-everyone",
     [(".dz-arte{position:relative;", ".dz-arte{image-rendering:pixelated;position:relative;")]),
    ("sin la pregunta que guia al niño", "life-stages", "science-y2-life-stages", "family-album",
     [("(item.pregunta ? '<p class=\"pp-pregunta\" id=\"dz-pregunta\"", "(false ? '<p class=\"pp-pregunta\" id=\"dz-pregunta\"")]),
    ("las cartas pisan a los lugares", "healthy-habits", "science-y2-healthy-habits", "my-healthy-day",
     [(".dz-linea{display:flex;", ".dz-linea{margin-top:-80px;position:relative;z-index:3;display:flex;")]),
    ("la carta llega pero no queda dentro del lugar", "animal-babies", "science-y2-animal-babies", "night-barn",
     [("          cont.appendChild(m);\n        }", "          /* roto */\n        }")]),
    ("el marco vuelve a ser el de pixel art (la roca)", "healthy-habits", "science-y2-healthy-habits", "my-healthy-day",
     [(".rp-mundo{background-size:cover!important;background-position:center;image-rendering:auto;", ".rp-mundo{background-size:cover!important;background-position:center;image-rendering:pixelated;")]),
    ("probar da el resultado contrario (flota / se hunde)", "materials", "science-y2-materials", "test-bench",
     [("(v === 'float' ? 'floats.' : 'sinks.')", "(v === 'float' ? 'sinks.' : 'floats.')")]),
    ("se puede clasificar sin probar", "materials", "science-y2-materials", "test-bench",
     [("if (!probado) { marcar('is-no', meta, 400);", "if (false) { marcar('is-no', meta, 400);")]),
    ("el trabajo acepta cualquier objeto", "materials", "science-y2-materials", "test-bench",
     [("if (o === item.objeto) { marcar('is-bien', meta, 1200);", "if (true) { marcar('is-bien', meta, 1200);")]),
]


def main():
    ciegas = []
    desde = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--desde=")), 0)
    hasta = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--hasta=")), 10 ** 6)
    os.makedirs(os.path.dirname(TMP), exist_ok=True)
    for n, (nombre, clave, carpeta, archivo, cambios) in enumerate(ROTURAS):
        if n < desde or n >= hasta:
            continue
        orig = os.path.join(ROOT, "_local", "proto-%s-%s.html" % (carpeta, archivo))
        if not os.path.exists(orig):
            sys.exit("Falta %s. Corre antes: python3 tools/build.py" % orig)
        roto = open(orig, encoding="utf-8").read()
        for a, b in cambios:
            assert a in roto, "la rotura «%s» ya no encuentra su texto (¿cambio el boceto?): %s" % (nombre, a[:60])
            roto = roto.replace(a, b)
        open(TMP, "w", encoding="utf-8").write(roto)
        r = subprocess.run([sys.executable, "-X", "utf8", VERIFICADOR, clave, TMP, "--sin-hojas", "--rapido"], capture_output=True, text=True,
                           encoding="utf-8", env=dict(os.environ, PYTHONIOENCODING="utf-8"))
        resumen = next((l for l in r.stdout.splitlines() if "comprobaciones buenas" in l), r.stderr[-200:])
        print("%-52s %s · codigo %d · %s" % (nombre, "RECHAZADA" if r.returncode == 1 else "PASO (mal)", r.returncode, resumen), flush=True)
        if r.returncode != 1:
            ciegas.append(nombre)
    if os.path.exists(TMP):
        os.remove(TMP)
    print("\n" + ("TODO OK: el verificador rechazo las %d copias rotas" % (min(hasta, len(ROTURAS)) - desde) if not ciegas else "VERIFICADOR CIEGO a: " + ", ".join(ciegas)))
    sys.exit(1 if ciegas else 0)


if __name__ == "__main__":
    main()
