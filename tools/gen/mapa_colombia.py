#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MAPA_COLOMBIA — contorno de Colombia y sus seis regiones naturales para los
dibujos del mapa de «Social Studies with Pip» (Y2 Social Studies, 29 nov 2026).

El contorno sale de Natural Earth (dominio publico), «Admin 0 – Countries» a
escala 1:50m, version 5.1.2: el poligono continental de Colombia, simplificado
(Douglas-Peucker) y redondeado. Se guarda en tools/gen/mapa_colombia.json, que
si se versiona; el GeoJSON de origen no.

    curl -L -o paises50.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson
    python3 tools/gen/mapa_colombia.py --fuente paises50.geojson

Los limites ENTRE regiones son lineas aproximadas trazadas a mano sobre la
geografia (piedemonte de los Andes, rio Guaviare, cordillera Occidental, sur de
la llanura del Caribe). Es un mapa escolar simplificado, no un mapa oficial.
Sin argumentos solo valida el JSON (asi lo corre Actions).
"""
import argparse, json, math, os

AQUI = os.path.dirname(os.path.abspath(__file__))
JSON = os.path.join(AQUI, "mapa_colombia.json")

# Puntos de union sobre el contorno (se toma el vertice mas cercano):
UNIONES = {
    "caribe_pacifico": (-77.0, 8.05),     # delta del Atrato, golfo de Uraba
    "caribe_andina": (-73.0, 9.1),        # frontera con Venezuela al sur de la serrania del Perija
    "andina_orinoquia": (-72.2, 7.1),     # piedemonte llanero en la frontera (Arauca)
    "orinoquia_amazonia": (-67.65, 4.0),  # el Guaviare llega al Orinoco
    "amazonia_andina": (-77.1, 0.4),      # piedemonte amazonico en la frontera con Ecuador
    "andina_pacifico": (-78.1, 1.0),      # llanura del Pacifico en la frontera con Ecuador
}
T1 = (-76.4, 7.5)    # Caribe, Pacifica y Andina
T2 = (-74.0, 3.4)    # Andina, Orinoquia y Amazonia
SUR_CARIBE = [(-73.3, 8.7), (-73.7, 8.2), (-74.6, 7.9), (-75.5, 7.7)]                      # de este a oeste
ESTE_PACIFICO = [(-76.2, 6.5), (-76.1, 5.3), (-76.4, 4.4), (-76.9, 3.3), (-77.4, 2.2), (-77.9, 1.4)]  # de norte a sur
ESTE_ANDES_N = [(-72.5, 5.8), (-73.1, 4.8)]                                             # de norte a T2
ESTE_ANDES_S = [(-74.7, 2.7), (-75.6, 1.7), (-76.6, 1.0)]                               # de T2 al sur
NORTE_AMAZONIA = [(-72.6, 2.6), (-71.0, 2.9), (-69.5, 3.3)]                             # de T2 al este


def simplificar(pts, tol):
    """Douglas-Peucker sobre una polilinea."""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    largo = math.hypot(dx, dy) or 1e-9
    peor, i_peor = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / largo
        if d > peor:
            peor, i_peor = d, i
    if peor <= tol:
        return [pts[0], pts[-1]]
    return simplificar(pts[:i_peor + 1], tol)[:-1] + simplificar(pts[i_peor:], tol)


def desde_fuente(ruta):
    g = json.load(open(ruta, encoding="utf-8"))
    col = [f for f in g["features"] if f["properties"].get("ADM0_A3") == "COL"]
    assert len(col) == 1, "no encuentro Colombia en %s" % ruta
    geo = col[0]["geometry"]
    anillos = [p[0] for p in geo["coordinates"]] if geo["type"] == "MultiPolygon" else [geo["coordinates"][0]]
    tierra = max(anillos, key=len)
    tierra = [tuple(p) for p in tierra[:-1]]
    # empieza en el vertice mas cercano al golfo de Uraba para que el corte no caiga en medio
    i0 = min(range(len(tierra)), key=lambda i: math.dist(tierra[i], UNIONES["caribe_pacifico"]))
    tierra = tierra[i0:] + tierra[:i0]
    # anillo cerrado: se parte en el punto mas lejano del inicio y se simplifica cada mitad
    k = max(range(len(tierra)), key=lambda i: math.dist(tierra[i], tierra[0]))
    simple = simplificar(tierra[:k + 1], 0.035)[:-1] + simplificar(tierra[k:] + [tierra[0]], 0.035)[:-1]
    return [[round(x, 3), round(y, 3)] for x, y in simple]


def contorno():
    return [tuple(p) for p in json.load(open(JSON, encoding="utf-8"))["contorno"]]


def regiones():
    """Poligonos (lon, lat) de las cinco regiones continentales, en el orden del contorno."""
    C = contorno(); n = len(C)
    idx = {k: min(range(n), key=lambda i: math.dist(C[i], p)) for k, p in UNIONES.items()}
    # el contorno debe ir del golfo de Uraba hacia el este por la costa Caribe
    orden = [idx[k] for k in ("caribe_pacifico", "caribe_andina", "andina_orinoquia", "orinoquia_amazonia", "amazonia_andina", "andina_pacifico")]
    if not all(orden[i] < orden[i + 1] for i in range(len(orden) - 1)):
        C = [C[0]] + C[1:][::-1]
        idx = {k: min(range(n), key=lambda i: math.dist(C[i], p)) for k, p in UNIONES.items()}
        orden = [idx[k] for k in ("caribe_pacifico", "caribe_andina", "andina_orinoquia", "orinoquia_amazonia", "amazonia_andina", "andina_pacifico")]
    assert all(orden[i] < orden[i + 1] for i in range(len(orden) - 1)), "las uniones no siguen el contorno: %s" % orden

    def tramo(a, b):   # del vertice a al b siguiendo el contorno (con vuelta)
        a, b = idx[a], idx[b]
        return C[a:b + 1] if a <= b else C[a:] + C[:b + 1]
    return {
        "caribe": tramo("caribe_pacifico", "caribe_andina") + SUR_CARIBE + [T1],
        "pacifico": tramo("andina_pacifico", "caribe_pacifico") + [T1] + ESTE_PACIFICO,
        "andina": tramo("caribe_andina", "andina_orinoquia") + ESTE_ANDES_N + [T2] + ESTE_ANDES_S
                  + tramo("amazonia_andina", "andina_pacifico") + ESTE_PACIFICO[::-1] + [T1] + SUR_CARIBE[::-1],
        "orinoquia": tramo("andina_orinoquia", "orinoquia_amazonia") + NORTE_AMAZONIA[::-1] + [T2] + ESTE_ANDES_N[::-1],
        "amazonia": tramo("orinoquia_amazonia", "amazonia_andina") + ESTE_ANDES_S[::-1] + [T2] + NORTE_AMAZONIA,
    }


def area(p):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(p, p[1:] + p[:1]))) / 2


def validar():
    C = contorno()
    assert 80 <= len(C) <= 260, "contorno de %d puntos" % len(C)
    xs, ys = [p[0] for p in C], [p[1] for p in C]
    assert -79.5 < min(xs) < -78.5 and -67.5 < max(xs) < -66.5 and -4.5 < min(ys) < -4.0 and 12.2 < max(ys) < 12.6, "el contorno no es el de Colombia"
    R = regiones()
    total = sum(area(p) for p in R.values())
    assert abs(total - area(C)) / area(C) < 0.02, "las regiones no cubren el pais (%.3f vs %.3f)" % (total, area(C))
    # proporciones aproximadas del territorio (Amazonia la mas grande, Pacifica la mas angosta)
    parte = {k: area(p) / total for k, p in R.items()}
    assert parte["amazonia"] > parte["orinoquia"] > parte["caribe"] > parte["pacifico"], parte
    assert 0.25 < parte["amazonia"] < 0.50 and 0.20 < parte["andina"] < 0.40, parte
    return parte


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fuente", help="GeoJSON de Natural Earth 1:50m Admin 0 Countries")
    a = ap.parse_args()
    if a.fuente:
        with open(JSON, "w", encoding="utf-8", newline="\n") as f:
            json.dump({"fuente": "Natural Earth 1:50m Admin 0 Countries v5.1.2 (dominio publico), simplificado", "contorno": desde_fuente(a.fuente)}, f, separators=(",", ":"))
    parte = validar()
    print("tools/gen/mapa_colombia.json: %d puntos; %s" % (len(contorno()), ", ".join("%s %.0f%%" % (k, v * 100) for k, v in parte.items())))


if __name__ == "__main__":
    main()
