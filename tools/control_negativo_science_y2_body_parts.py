#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CONTROL NEGATIVO de tools/verify_science_y2_body_parts.py

    python3 tools/build.py
    python3 tools/control_negativo_science_y2_body_parts.py

Una prueba que siempre da cero fallas puede no estar mirando (skill webapp-verificacion). Aqui se rompe
a proposito una copia del boceto, de doce maneras, y se exige que el verificador la rechace (codigo 1).
Si alguna pasa, el verificador esta ciego a ese error y hay que arreglarlo antes de fiarse de el.
Cada vuelta usa --rapido (solo los perfiles obligatorios y una muestra de retos): unos 3 minutos; en total, unos 30.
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
    "audifonos chicos (no llegan a las orejas)": [("puestos: [{ x: 0, y: -18, w: 260, h: 152 }]", "puestos: [{ x: 90, y: 40, w: 80, h: 40 }]")],
    # Lo que vio Rafael en la segunda prueba:
    "audifonos con la banda sobre los ojos": [("puestos: [{ x: 0, y: -18, w: 260, h: 152 }]", "puestos: [{ x: 0, y: 40, w: 260, h: 152 }]")],
    "la ronda 1 sin la pregunta que guia al niño (solo «Flower. Nose.»)": [("(item.pregunta ? '<p class=\"pp-pregunta\"", "(false ? '<p class=\"pp-pregunta\"")],
    "sombra del objeto recortada en un recuadro": [("return lienzo(w, h, 44, function (g) {", "return lienzo(w, h, 14, function (g) {")],
    "zapatos juntos en medio": [("puestos: [{ x: 66, y: 374, w: 64, h: 44 }, { x: 130, y: 374, w: 64, h: 44 }]", "puestos: [{ x: 98, y: 374, w: 64, h: 44 }]")],
    "el muñeco baja y los pies quedan fuera": [("mun.style.marginTop = Math.round(22 * k) + 'px';", "mun.style.marginTop = '240px';")],
    "sin reservar espacio para la caja de pista": [("- arribaY - 22 - reserva;", "- arribaY - 22;")],
    # Lo que encontro el segundo agente de prueba:
    "cajas de la nariz y la boca corridas del dibujo (cara apretada)": [("x: 108, y: 94,", "x: 108, y: 78,"), ("x: 88,  y: 158,", "x: 88,  y: 140,")],
    "la palabra de la ronda 3 tapa su parte": [("borde = (MUN.w + 8) * k;", "borde = centroDe(e.getAttribute('data-parte')).x * k;")],
    "el muñeco se corre de lado al aparecer la pista": [("margin:6px 0 0}.pp-juego .rp-caja[hidden]{display:block;visibility:hidden}}", "margin:6px 0 0}.pp-juego .rp-caja[hidden]{display:none}}")],
    "el jefe repite su consigna en el telefono (los pies quedan fuera)": [("'@media (max-width:480px){.pp-jefe .rp-consigna{display:none}}',", "")],
    # Lo que rechazo Rafael al jugar: el marco de pixel art de la plantilla de repaso:
    "el marco vuelve a ser pixel art": [("background-position:center;image-rendering:auto;", "background-position:center;image-rendering:pixelated;")],
    "la estrella vuelve a ser la de pixeles": [("  P.estrellaSVG = function (px) {\n    return iconoPapel(", "  P.estrellaSVG_ = function (px) {\n    return iconoPapel(")],
}


def main():
    if not os.path.exists(ORIG):
        sys.exit("Falta %s. Corre antes: python3 tools/build.py" % ORIG)
    original = open(ORIG, encoding="utf-8").read()
    os.makedirs(os.path.dirname(TMP), exist_ok=True)
    ciegas = []
    desde = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--desde=")), 0)   # reanudar: --desde=5 salta las 5 primeras
    hasta = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--hasta=")), 10 ** 6)   # --desde=3 --hasta=6: solo las roturas 3, 4 y 5
    for n, (nombre, cambios) in enumerate(ROTURAS.items()):
        if n < desde or n >= hasta:
            continue
        roto = original
        for a, b in cambios:
            assert a in roto, "la rotura «%s» ya no encuentra su texto (¿cambió el boceto?): %s" % (nombre, a[:50])
            roto = roto.replace(a, b)
        open(TMP, "w", encoding="utf-8").write(roto)
        r = subprocess.run([sys.executable, "-X", "utf8", VERIFICADOR, TMP, "--sin-hojas", "--rapido"], capture_output=True, text=True,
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
