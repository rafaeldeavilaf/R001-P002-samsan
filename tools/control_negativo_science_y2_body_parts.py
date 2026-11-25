#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CONTROL NEGATIVO de tools/verify_science_y2_body_parts.py

    python3 tools/build.py
    python3 tools/control_negativo_science_y2_body_parts.py

Una prueba que siempre da cero fallas puede no estar mirando (skill webapp-verificacion). Aqui se rompe
a proposito una copia del boceto, de seis maneras, y se exige que el verificador la rechace (codigo 1).
Si alguna pasa, el verificador esta ciego a ese error y hay que arreglarlo antes de fiarse de el.
Cada vuelta tarda unos 100 s: en total, unos 10 minutos.
"""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG = os.path.join(ROOT, "_local", "proto-science-y2-body-parts-paper-pal.html")
TMP = os.path.join(ROOT, "_local", "verif", "paper-pal-roto.html")
VERIFICADOR = os.path.join(ROOT, "tools", "verify_science_y2_body_parts.py")

ROTURAS = {
    "zonas chicas (muñeco a 60 % y sin minimo de 44)": [("k = Math.max(0.72, Math.min(1, libre / MUN.h));", "k = 0.6;"),
                                                        ("Math.max(44, z.w * k), h = Math.max(44, z.h * k)", "(z.w * k), h = (z.h * k)")],
    "sombrero sobre la nariz": [("puestos: [{ x: 72, y: -22, w: 120, h: 72 }]", "puestos: [{ x: 100, y: 96, w: 60, h: 40 }]")],
    "audifonos chicos (no llegan a las orejas)": [("puestos: [{ x: 0, y: 28, w: 260, h: 120 }]", "puestos: [{ x: 90, y: 28, w: 80, h: 40 }]")],
    "zapatos juntos en medio": [("puestos: [{ x: 66, y: 358, w: 64, h: 44 }, { x: 130, y: 358, w: 64, h: 44 }]", "puestos: [{ x: 98, y: 358, w: 64, h: 44 }]")],
    "el muñeco baja y los pies quedan fuera": [("mun.style.marginTop = Math.round(22 * k) + 'px';", "mun.style.marginTop = '240px';")],
    "sin reservar espacio para la caja de pista": [("- arriba - 22 - reserva;", "- arriba - 22;")],
}


def main():
    if not os.path.exists(ORIG):
        sys.exit("Falta %s. Corre antes: python3 tools/build.py" % ORIG)
    original = open(ORIG, encoding="utf-8").read()
    os.makedirs(os.path.dirname(TMP), exist_ok=True)
    ciegas = []
    for nombre, cambios in ROTURAS.items():
        roto = original
        for a, b in cambios:
            assert a in roto, "la rotura «%s» ya no encuentra su texto (¿cambió el boceto?): %s" % (nombre, a[:50])
            roto = roto.replace(a, b)
        open(TMP, "w", encoding="utf-8").write(roto)
        r = subprocess.run([sys.executable, "-X", "utf8", VERIFICADOR, TMP, "--sin-hojas"], capture_output=True, text=True,
                           encoding="utf-8", env=dict(os.environ, PYTHONIOENCODING="utf-8"))
        resumen = next((l for l in r.stdout.splitlines() if "comprobaciones buenas" in l), r.stderr[-200:])
        print("%-52s %s · codigo %d · %s" % (nombre, "RECHAZADA" if r.returncode == 1 else "PASO (mal)", r.returncode, resumen))
        if r.returncode != 1:
            ciegas.append(nombre)
    os.remove(TMP)
    print("\n" + ("TODO OK: el verificador rechazó las %d copias rotas" % len(ROTURAS) if not ciegas else "VERIFICADOR CIEGO a: " + ", ".join(ciegas)))
    sys.exit(1 if ciegas else 0)


if __name__ == "__main__":
    main()
