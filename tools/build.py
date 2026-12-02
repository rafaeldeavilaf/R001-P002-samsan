#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BUILD — SAMSAN

Inlina el motor compartido (assets/engine.css + fuentes + assets/ui.js +
assets/props.js + assets/engine.js) y el data.js de cada juego en UN .html
autocontenido por juego, y genera las páginas del sitio con el kit nuevo
(assets/kit.css) y la capa del mundo (assets/mundo/): la portada
(index.html), las notas legales (legal.html) y, solo en local, la vitrina
del bioma Caverna (_local/vitrina-caverna.html) y cada boceto de
prototipos/<materia>-<tema>/<nombre>.js (_local/proto-<materia>-<tema>-<nombre>.html,
listados en _local/prototipos.json).

Qué se publica lo decide el registro: `materias.js` para los temas de la
base (temas/<materia>/<tema>/data.js) y `subjects.js` para los juegos viejos
hasta su migración en la etapa 3. Solo lo que tiene `publicar: true` va a la
raíz, que es lo único que Actions sube a GitHub Pages. Los demás se
construyen en `_local/` (ignorado por git) para jugarlos y probarlos en este
equipo sin publicarlos.

Falla con un mensaje claro si:
  - un `mech` de algún data.js no tiene escena en SCENES (regla 7);
  - una página referencia assets/ o pide algo a un tercero (regla 2);
  - una página pesa 1,5 MB o más.

Uso:
    python3 tools/build.py
"""
import base64, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCAL = "_local"
MAX_BYTES = 1.5 * 1024 * 1024


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding="utf-8") as fh:
        return fh.read()


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return len(text.encode("utf-8"))


def fail(msg):
    sys.exit("ERROR DE BUILD: " + msg)


FAVICON = ("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' "
           "viewBox='0 0 16 16'><text y='14' font-size='14'>%F0%9F%8E%AE</text></svg>")

# ---------------------------------------------------------------- textos del sitio
# Textos de la portada y de legal.html. Los del pie (credito, derechos, enlace)
# NO van aqui: se leen de `credits` en assets/ui.js, igual que en los juegos.
PORTADA = {
    "descripcion": "SAMSAN: un juego educativo gratuito, un mundo de biomas para aprender jugando.",
    "lema": "Un mundo de biomas para aprender jugando.",
    "escena": "Escena decorativa: un explorador viaja de pie en el montacargas de una mina iluminada por antorchas y cristales, junto a un topo minero.",
    "obra_titulo": "El mundo está en construcción",
    "obra_texto": [
        "Estamos construyendo la primera zona del mundo. Cada tema del colegio "
        "se convertirá en un lugar nuevo para explorar.",
        "Vuelve pronto.",
    ],
    "juegos_titulo": "Zonas abiertas",
}

LEGAL = {
    "titulo": "Notas legales",
    "descripcion": "Notas legales de SAMSAN: uso educativo, afiliación, privacidad y licencias de terceros.",
    "volver": "Volver a la portada",
    "secciones": [
        ("Uso educativo gratuito", [
            "SAMSAN es un juego educativo gratuito, hecho para uso personal y educativo "
            "y sin fines comerciales. No tiene publicidad, compras, suscripciones ni cuentas.",
        ]),
        ("Sin afiliación con ningún colegio", [
            "SAMSAN no está afiliado a ningún colegio ni institución educativa, y ninguno "
            "lo patrocina ni lo respalda. Los temas siguen objetivos de aprendizaje "
            "generales; los textos, ejercicios, contextos y personajes son originales.",
        ]),
        ("Privacidad", [
            "El juego no recoge datos personales, no usa cookies ni analítica y no envía "
            "nada a ningún servidor. No pide nombres: el personaje es un avatar sin nombre.",
            "El progreso se guarda solo en el navegador de este equipo (almacenamiento "
            "local) o en el archivo que la familia decida exportar. Borrar los datos del "
            "sitio en el navegador borra el progreso.",
            "Las fuentes, el código y las imágenes van dentro de cada página, así que "
            "jugar no hace peticiones a terceros. El sitio se aloja en GitHub Pages, que "
            "como cualquier servidor web puede registrar datos técnicos de la conexión "
            "según su propia política de privacidad.",
        ]),
        ("Licencias de terceros", None),   # None = se genera desde docs/licencias.md
    ],
    "licencias_intro": "Componentes de terceros, su licencia y la obligación que cumple este sitio:",
}


def ui_value(ui_src, key):
    m = re.search(r"\b" + key + r"""\s*:\s*(['"])(.+?)\1""", ui_src)
    if not m:
        fail("assets/ui.js: no encuentro la clave `%s`." % key)
    return m.group(2)


def brand_from_ui(ui_src):
    """El nombre del juego vive en un solo sitio: assets/ui.js."""
    return ui_value(ui_src, "brand")


def credits_from_ui(ui_src):
    m = re.search(r"credits\s*:\s*\{(.*?)\}", ui_src, re.S)
    if not m:
        fail("assets/ui.js: falta el bloque `credits` (regla 10).")
    block = m.group(1)
    return {k: ui_value(block, k) for k in ("designed", "copyright", "legalLink", "legalHref")}


def inline_fonts(css):
    """Cambia url('fonts/x.woff2') por un data: URI. Asi cada .html lleva sus
    fuentes y no pide nada a nadie (regla 2)."""
    def sub(m):
        rel = m.group(1)
        path = os.path.join(ROOT, "assets", rel)
        if not os.path.exists(path):
            fail("engine.css pide %s y no existe en assets/." % rel)
        with open(path, "rb") as fh:
            b64 = base64.b64encode(fh.read()).decode("ascii")
        return "url('data:font/woff2;base64,%s')" % b64
    out, n = re.subn(r"""url\(\s*['"]?(fonts/[^'")]+\.woff2)['"]?\s*\)""", sub, css)
    if n == 0:
        fail("engine.css no declara ninguna fuente local en fonts/.")
    if "@import" in out:
        fail("engine.css todavia tiene un @import: las fuentes deben ser locales.")
    return out


def load_registry():
    src = read("subjects.js")
    m = re.search(r"window\.SUBJECTS\s*=\s*(\[.*?\]);", src, re.S)
    if not m:
        fail("no puedo leer subjects.js")
    js = re.sub(r"//.*", "", m.group(1))
    js = re.sub(r"([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:", r'\1"\2":', js)
    js = re.sub(r",(\s*[}\]])", r"\1", js)
    subs = json.loads(js)
    for s in subs:
        if not isinstance(s.get("publicar"), bool):
            fail("subjects.js: '%s' debe declarar `publicar: true` o `publicar: false`." % s.get("slug"))
    return subs


def load_materias():
    """materias.js: materia (bioma) -> temas. Devuelve una lista plana de temas
    con su materia, en el formato que usa el build."""
    src = read("materias.js")
    m = re.search(r"window\.MATERIAS\s*=\s*(\[.*\]);", src, re.S)
    if not m:
        fail("no puedo leer materias.js")
    js = re.sub(r"//.*", "", m.group(1))
    js = re.sub(r"([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:", r'\1"\2":', js)
    js = re.sub(r",(\s*[}\]])", r"\1", js)
    temas = []
    for mat in json.loads(js):
        if not os.path.exists(os.path.join(ROOT, "temas", mat["slug"], "bioma.js")):
            fail("materias.js: la materia '%s' no tiene temas/%s/bioma.js." % (mat["slug"], mat["slug"]))
        for t in mat.get("temas", []):
            if not isinstance(t.get("publicar"), bool):
                fail("materias.js: el tema '%s' debe declarar `publicar: true` o `publicar: false`." % t.get("slug"))
            temas.append(dict(t, materia=mat["slug"], bioma=mat["bioma"], accent=mat.get("accent", mat["slug"]),
                              pagina=mat["slug"] + "-" + t["slug"], datos=("temas", mat["slug"], t["slug"], "data.js")))
    return temas


def check_mechs(subjects, engine, temas=()):
    """Regla 7: una mecanica declarada en datos sin escena es error de build."""
    scenes = set(re.findall(r"\bSCENES\.([A-Za-z_]\w*)\s*=\s*function", engine))
    if not scenes:
        fail("no encuentro ninguna escena `SCENES.<nombre> = function` en engine.js.")
    errores = []
    fuentes = [("subjects", sub["slug"], "data.js") for sub in subjects] + [t["datos"] for t in temas]
    for partes in fuentes:
        data = read(*partes)
        usados = {}
        for mech in re.findall(r"""["']?\bmech["']?\s*:\s*["']([^"']*)["']""", data):
            usados[mech] = usados.get(mech, 0) + 1
        for mech, n in sorted(usados.items()):
            if mech not in scenes:
                errores.append("  %s declara mech \"%s\" (%d veces)" % ("/".join(partes), mech, n))
    if errores:
        fail("hay mecanicas sin escena en SCENES (regla 7 de CLAUDE.md):\n" + "\n".join(errores) +
             "\n  Escenas que existen en assets/engine.js: " + ", ".join(sorted(scenes)) +
             "\n  Corrige el generador del tema y vuelve a generar su data.js.")
    return scenes


def head(title, description, css, accent, lang):
    return (
        '<!DOCTYPE html>\n'
        '<html lang="' + lang + '" data-accent="' + accent + '">\n'
        '<head>\n'
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        '<title>' + title + '</title>\n'
        '<meta name="description" content="' + description + '">\n'
        '<link rel="icon" href="' + FAVICON + '">\n'
        '<style>\n' + css + '\n</style>\n'
        '</head>\n<body>\n'
    )


def foot(credits):
    e = html.escape
    return ('<footer class="site-foot k-pie">\n'
            '  <p>' + e(credits["designed"]) + '</p>\n'
            '  <p>' + e(credits["copyright"]) + '</p>\n'
            '  <p><a href="' + e(credits["legalHref"]) + '">' + e(credits["legalLink"]) + '</a></p>\n'
            '</footer>\n')


# Estilos propios de las paginas del sitio, encima de assets/kit.css.
SITE_CSS = """
.legal h2 { font-size: 1.2rem; margin-top: 26px; }
.legal section:first-child h2 { margin-top: 0; }
.legal p { max-width: 70ch; }
.lic { margin-top: 12px; display: grid; gap: 12px; }
.lic__item { border: 2px solid #B9A58A; border-radius: 8px; padding: 12px 14px; background: #FFFDF6; }
.lic__item h4 { font-size: 1rem; margin: 0 0 6px; }
.lic__item dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 12px; font-size: .95rem; margin: 0; }
.lic__item dt { color: #5C4A3B; font-weight: 700; }
.lic__item dd { margin: 0; overflow-wrap: anywhere; }
.lic__item code { font-size: .9rem; }
.lic__plegado { margin-top: 18px; }
.lic__plegado summary { cursor: pointer; font-weight: 800; font-size: 1.05rem; padding: 10px 0; }
.back { display: inline-block; margin-top: 22px; font-weight: 800; }
.zonas { display: grid; gap: 12px; margin-top: 18px; }
@media (max-width: 520px) { .lic__item dl { grid-template-columns: 1fr; } .lic__item dt { margin-top: 6px; } }
"""


def md_inline(text):
    """Markdown en linea minimo para las celdas de docs/licencias.md: `codigo`."""
    out = html.escape(text, quote=False)
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", out)


def licencias_html():
    src = read("docs", "licencias.md")
    secciones, actual = [], None
    for line in src.splitlines():
        if line.startswith("## "):
            actual = {"titulo": line[3:].strip(), "filas": []}
            secciones.append(actual)
            continue
        if actual is None or not line.startswith("|"):
            continue
        celdas = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-{3,}:?", c) for c in celdas):
            continue
        actual["filas"].append(celdas)
    partes = ['<p>' + html.escape(LEGAL["licencias_intro"]) + '</p>']
    total = 0
    for sec in secciones:
        if len(sec["filas"]) < 2:
            continue
        cab, filas = sec["filas"][0], sec["filas"][1:]
        if len(cab) != 4 or any(len(f) != 4 for f in filas):
            fail("docs/licencias.md: la tabla de '%s' debe tener 4 columnas." % sec["titulo"])
        # Lo que no se publica va plegado: en movil alargaba mucho la pagina.
        plegar = sec["titulo"].startswith("Solo en desarrollo")
        titulo = html.escape(sec["titulo"])
        partes.append(('<details class="lic__plegado"><summary>' + titulo + '</summary>' if plegar
                       else '<h3>' + titulo + '</h3>') + '\n<div class="lic">')
        for f in filas:
            total += 1
            partes.append(
                '<div class="lic__item"><h4>' + md_inline(f[0]) + '</h4><dl>' +
                ''.join('<dt>' + html.escape(cab[i]) + '</dt><dd>' + md_inline(f[i]) + '</dd>' for i in (1, 2, 3)) +
                '</dl></div>')
        partes.append('</div>' + ('</details>' if plegar else ''))
    if total == 0:
        fail("docs/licencias.md no tiene ninguna tabla de licencias.")
    return "\n".join(partes)


def build_game(sub, css, ui, props, engine, brand, credits):
    data = read("subjects", sub["slug"], "data.js")
    title = brand + " — " + sub["topic"]
    desc = sub["blurb"].replace('"', "&quot;")
    page = head(title, desc, css, sub.get("accent", "maths"), "en")
    page += '<div id="app"></div>\n'
    page += '<script>\n' + ui + '\n</script>\n'
    page += '<script>\n' + props + '\n</script>\n'
    page += '<script>\n' + data + '\n</script>\n'
    page += '<script>\n' + engine + '\n</script>\n'
    page += '</body>\n</html>\n'
    return page


def build_tema(t, css, ui, props, engine, brand):
    """Un tema de la base: motor, capa del mundo, bioma de su materia y datos."""
    data = read(*t["datos"])
    title = brand + " — " + t["nombre"]
    desc = t["blurb"].replace('"', "&quot;")
    # Capa comun: el shell del motor con el kit de la etapa 1 (sin repetir
    # las fuentes, que ya vienen en engine.css) y assets/comun.css.
    kit = re.sub(r"@font-face\s*\{[^}]*\}\s*", "", read("assets", "kit.css"))
    css = css + "\n" + kit + "\n" + read("assets", "comun.css")
    page = head(title, desc, css, t.get("accent", "maths"), "en").replace("<html ", '<html data-capa="comun" ', 1)
    page += '<div id="app"></div>\n'
    page += '<script>\n' + ui + '\n</script>\n'
    page += '<script>\n' + props + '\n</script>\n'
    page += mundo_scripts(t["materia"])
    page += '<script>\n' + data + '\n</script>\n'
    page += '<script>\n' + engine + '\n</script>\n'
    page += '</body>\n</html>\n'
    return page


def mundo_scripts(materia="maths"):
    """Paletas, capa del mundo, arte procesado y el bioma de la materia, en orden."""
    paletas = json.loads(read("assets", "paletas.json"))
    partes = ["window.SAMSAN_PALETAS = " + json.dumps({"contorno": paletas["contorno"], "rampas": paletas["rampas"]}) + ";",
              "window.SAMSAN_IMG = " + json.dumps(imagenes()) + ";"]
    for f in MUNDO:
        partes.append(read("assets", "mundo", f))
    partes.append(read("temas", materia, "bioma.js"))
    return "".join("<script>\n" + p + "\n</script>\n" for p in partes)


# Orden de carga de la capa del mundo.
MUNDO = ["base.js", "lienzo.js", "luz.js", "particulas.js", "capas.js", "sprites.js", "instrumentos.js"]


def imagenes():
    """Arte ya procesado por tools/arte/ (assets/img/ comun y temas/<materia>/img/) como data URI.
    { 'caverna': { 'antorcha': 'data:image/png;base64,...' } }. Ningun PNG crudo."""
    out = {}
    for bioma, carpeta in (("comun", os.path.join(ROOT, "assets", "img")),
                           ("caverna", os.path.join(ROOT, "temas", "maths", "img"))):
        if not os.path.isdir(carpeta):
            continue
        for nombre in sorted(os.listdir(carpeta)):
            if not nombre.endswith(".png"):
                continue
            with open(os.path.join(carpeta, nombre), "rb") as fh:
                b64 = base64.b64encode(fh.read()).decode("ascii")
            out.setdefault(bioma, {})[nombre[:-4]] = "data:image/png;base64," + b64
    return out


def build_portada(kit, brand, credits, publicados):
    e = html.escape
    page = head(brand, e(PORTADA["descripcion"]), kit + SITE_CSS, "maths", "es")
    page += '<div class="k-pagina">\n'
    page += ('<header>\n  <h1 class="k-titulo">' + e(brand) + '</h1>\n'
             '  <p class="k-lema">' + e(PORTADA["lema"]) + '</p>\n</header>\n')
    page += ('<main>\n<div class="k-juego">\n'
             '  <div class="k-escena"><canvas id="mundo" role="img" aria-label="' + e(PORTADA["escena"]) + '"></canvas></div>\n'
             '  <section class="k-panel k-panel--sobre">\n'
             '    <h2>' + e(PORTADA["obra_titulo"]) + '</h2>\n' +
             ''.join('    <p>' + e(t) + '</p>\n' for t in PORTADA["obra_texto"]) +
             '  </section>\n</div>\n')
    # Solo los juegos publicables. Hoy no hay ninguno: la lista no se pinta.
    if publicados:
        page += '<section class="k-panel zonas">\n<h2>' + e(PORTADA["juegos_titulo"]) + '</h2>\n'
        for s_ in publicados:
            page += ('<p><a href="' + e(s_["slug"]) + '.html"><b>' + e(s_["topic"]) + '</b></a> &middot; ' +
                     e(s_["blurb"]) + '</p>\n')
        page += '</section>\n'
    page += '</main>\n' + foot(credits) + '</div>\n'
    page += mundo_scripts()
    page += '<script>\n' + read("assets", "sitio", "portada.js") + '\n</script>\n'
    page += '</body>\n</html>\n'
    return page


def build_legal(kit, brand, credits):
    e = html.escape
    page = head(e(LEGAL["titulo"]) + " — " + e(brand), e(LEGAL["descripcion"]), kit + SITE_CSS, "maths", "es")
    page += '<div class="k-pagina">\n'
    page += ('<header>\n  <h1 class="k-titulo">' + e(brand) + '</h1>\n'
             '  <p class="k-lema">' + e(LEGAL["titulo"]) + '</p>\n</header>\n<main class="k-panel legal">\n')
    for i, (titulo, parrafos) in enumerate(LEGAL["secciones"], 1):
        page += '<section>\n<h2>' + str(i) + '. ' + e(titulo) + '</h2>\n'
        if parrafos is None:
            page += licencias_html() + '\n'
        else:
            page += ''.join('<p>' + e(t) + '</p>\n' for t in parrafos)
        page += '</section>\n'
    page += '<a class="back" href="index.html">' + e(LEGAL["volver"]) + '</a>\n</main>\n'
    page += foot(credits) + '</div>\n</body>\n</html>\n'
    return page


def build_vitrina(kit, ui, brand, credits):
    """Solo local: la muestra aprobada reconstruida sobre assets/mundo/, para
    comparar y decidir la compuerta de la etapa 1. No se publica."""
    page = head("Vitrina Caverna — " + brand, "Vitrina local del bioma Caverna.", kit + SITE_CSS, "maths", "es")
    page += read("assets", "sitio", "vitrina.html")
    page += foot(credits)
    page += '<script>\n' + ui + '\n</script>\n'
    page += mundo_scripts()
    page += '<script>\n' + read("assets", "sitio", "vitrina.js") + '\n</script>\n'
    page += '</body>\n</html>\n'
    return page


PROTO = "prototipos"
TITULO_RE = re.compile(r"^\s*/[/*]\s*titulo:\s*(.+?)\s*(?:\*/)?\s*$", re.M)
# Banderas opcionales en la cabecera de un boceto (decision del 4 nov 2026):
#   // publicar: true   ademas de _local/, escribe <carpeta>-<nombre>.html en la raiz
#                      (Actions lo publica). Solo con la prueba de Rafael aprobada.
#   // usa: repaso      incluye prototipos/comun/repaso.js (pistas, teclado, rondas, voz en ingles).
PUBLICAR_RE = re.compile(r"^\s*/[/*]\s*publicar:\s*true\s*(?:\*/)?\s*$", re.M)
USA_RE = re.compile(r"^\s*/[/*]\s*usa:\s*repaso\s*(?:\*/)?\s*$", re.M)
#   // usa: papel       incluye el nucleo y el catalogo de papel (assets/papel/papel.js y piezas.js).
USA_PAPEL_RE = re.compile(r"^\s*/[/*]\s*usa:\s*papel\s*(?:\*/)?\s*$", re.M)
#   // usa: motor-papel incluye el motor de papel completo (assets/papel/, 1 dic 2026): nucleo, catalogo y los
#                      modulos de MOTOR_PAPEL en ese orden. Contrato en docs/motor-papel.md.
USA_MOTOR_PAPEL_RE = re.compile(r"^\s*/[/*]\s*usa:\s*motor-papel\s*(?:\*/)?\s*$", re.M)
PAPEL = ("assets", "papel")
PAPEL_NUCLEO = ("papel.js", "piezas.js")
MOTOR_PAPEL = ("reloj.js", "calidad.js", "anim.js", "escena.js", "entrada.js", "particulas.js",
               "titere.js", "cara.js", "rasgos.js", "personaje.js", "diorama.js", "interfaz.js")
#   // usa: cascaron    marco, gema, estrella y pantallas de papel (prototipos/comun/cascaron-papel.js); trae el papel.
#   // usa: destinos    boceto de «llevar cada carta a su lugar» (prototipos/comun/destinos.js); trae repaso, papel y cascaron.
USA_CASCARON_RE = re.compile(r"^\s*/[/*]\s*usa:\s*cascaron\s*(?:\*/)?\s*$", re.M)
USA_DESTINOS_RE = re.compile(r"^\s*/[/*]\s*usa:\s*destinos\s*(?:\*/)?\s*$", re.M)
#   // usa: destinos-escena   el mismo boceto de destinos sobre el motor de papel (prototipos/comun/destinos-escena.js):
#                             mismas opciones de P.destinos; trae repaso, el motor de papel entero y el cascaron.
USA_DESTINOS_ESCENA_RE = re.compile(r"^\s*/[/*]\s*usa:\s*destinos-escena\s*(?:\*/)?\s*$", re.M)
#   // personajes: a b    mete en la pagina assets/papel/personajes/a.json y b.json (pide el motor de papel).
PERSONAJES_RE = re.compile(r"^\s*//\s*personajes:\s*(.+?)\s*$", re.M)
PERSONAJE_ID_RE = re.compile(r"^[a-z][a-z0-9-]{1,23}$")
PERSONAJE_MAX = 20 * 1024
# `// incluye: carpeta/archivo.js otra/archivo.js` mete esos bocetos en la misma pagina (menu de juegos).
INCLUYE_RE = re.compile(r"^\s*//\s*incluye:\s*(.+?)\s*$", re.M)


def bocetos():
    """Cada prototipos/<materia>-<tema>/<nombre>.js es un boceto: (carpeta, nombre, materia)."""
    raiz = os.path.join(ROOT, PROTO)
    if not os.path.isdir(raiz):
        return []
    lista = []
    for carpeta in sorted(os.listdir(raiz)):
        if carpeta == "comun" or not os.path.isdir(os.path.join(raiz, carpeta)):
            continue
        materia = carpeta.split("-")[0]
        if not os.path.exists(os.path.join(ROOT, "temas", materia, "bioma.js")):
            fail("%s/%s: la carpeta debe empezar por una materia con bioma (temas/<materia>/bioma.js)." % (PROTO, carpeta))
        for f in sorted(os.listdir(os.path.join(raiz, carpeta))):
            if f.endswith(".js"):
                lista.append((carpeta, f[:-3], materia))
    return lista


def personajes_script(ids, quien):
    """Los personajes pedidos, como datos en la pagina. Lo fino (rasgos, rangos) lo valida
    PP.personaje.validar en tools/papel/prueba_personaje.js, con todos los archivos de la carpeta."""
    out = []
    for pid in ids:
        ruta = os.path.join(ROOT, "assets", "papel", "personajes", pid + ".json")
        if not PERSONAJE_ID_RE.match(pid):
            fail("%s: id de personaje no valido: %s" % (quien, pid))
        if not os.path.exists(ruta):
            fail("%s pide el personaje %s y falta assets/papel/personajes/%s.json." % (quien, pid, pid))
        if os.path.getsize(ruta) > PERSONAJE_MAX:
            fail("El personaje %s pesa mas de 20 KB." % pid)
        try:
            datos = json.loads(read("assets", "papel", "personajes", pid + ".json"))
        except ValueError as e:
            fail("El personaje %s no es JSON valido: %s" % (pid, e))
        if not isinstance(datos, dict) or datos.get("version") != 1 or datos.get("id") != pid:
            fail("El personaje %s debe traer version 1 y su id igual al nombre del archivo." % pid)
        texto = json.dumps(datos, ensure_ascii=True, separators=(",", ":")).replace("<", "\\u003c")
        out.append("window.SAMSAN_PAPEL.personajes.registrar(%s,%s);" % (json.dumps(pid), texto))
    return "<script>\n" + "\n".join(out) + "\n</script>\n"


def build_proto(kit, ui, brand, credits, carpeta, nombre, materia):
    """Solo local: un boceto para que Rafael lo juegue antes de construir nada
    (metodo del 28 sep 2026). No usa el motor: kit, capa del mundo, el bioma de
    la materia, lo comun de prototipos/comun/ y el boceto. Titulo: primera
    linea '// titulo: ...' del boceto."""
    js = read(PROTO, carpeta, nombre + ".js")
    m = TITULO_RE.search(js)
    titulo = m.group(1) if m else nombre
    page = head(titulo + " — " + brand, "Boceto local.", kit + SITE_CSS + read(PROTO, "comun", "proto.css"), materia, "en")
    page += ('<div class="k-pagina">\n<header>\n  <h1 class="k-titulo">' + html.escape(brand) + '</h1>\n'
             '  <p class="k-lema">' + html.escape(titulo) + '</p>\n</header>\n<main id="proto"></main>\n')
    page += foot(credits) + '</div>\n'
    page += '<script>\n' + ui + '\n</script>\n'
    page += mundo_scripts(materia)
    page += '<script>\n' + read(PROTO, "comun", "proto-comun.js") + '\n</script>\n'
    destinos = USA_DESTINOS_RE.search(js) is not None
    destinos_escena = USA_DESTINOS_ESCENA_RE.search(js) is not None
    cascaron = destinos or destinos_escena or USA_CASCARON_RE.search(js) is not None
    if USA_RE.search(js) or destinos or destinos_escena:
        page += '<script>\n' + read(PROTO, "comun", "repaso.js") + '\n</script>\n'
    motor_papel = destinos_escena or USA_MOTOR_PAPEL_RE.search(js) is not None
    if USA_PAPEL_RE.search(js) or cascaron or motor_papel:
        for archivo in PAPEL_NUCLEO:
            page += '<script>\n' + read(*PAPEL, archivo) + '\n</script>\n'
    if motor_papel:
        for archivo in MOTOR_PAPEL:
            if not os.path.exists(os.path.join(ROOT, *PAPEL, archivo)):
                fail("%s/%s pide el motor de papel y falta assets/papel/%s." % (carpeta, nombre, archivo))
            page += '<script>\n' + read(*PAPEL, archivo) + '\n</script>\n'
    pers = PERSONAJES_RE.search(js)
    if pers:
        if not motor_papel:
            fail("%s/%s: `personajes` necesita `// usa: motor-papel`." % (carpeta, nombre))
        page += personajes_script(pers.group(1).split(), carpeta + "/" + nombre)
    if cascaron:
        page += '<script>\n' + read(PROTO, "comun", "cascaron-papel.js") + '\n</script>\n'
    if destinos:
        page += '<script>\n' + read(PROTO, "comun", "destinos.js") + '\n</script>\n'
    if destinos_escena:
        page += '<script>\n' + read(PROTO, "comun", "destinos-escena.js") + '\n</script>\n'
    inc = INCLUYE_RE.search(js)
    if inc:
        page += '<script>window.SAMSAN_MENU = true;</script>\n'
        for ruta in inc.group(1).split():
            partes = ruta.split("/")
            if len(partes) != 2 or not partes[1].endswith(".js"):
                fail("%s/%s: `incluye` espera carpeta/archivo.js, no %s" % (carpeta, nombre, ruta))
            page += '<script>\n' + read(PROTO, partes[0], partes[1]) + '\n</script>\n'
    page += '<script>\n' + js + '\n</script>\n'
    page += '</body>\n</html>\n'
    return page


GUIAS = "guias"
LANG_RE = re.compile(r"^\s*//\s*lang:\s*([a-z]{2})\s*$", re.M)
# `// motor: v1` usa el motor congelado de guias/comun/v1/ (decision del 18 nov 2026).
MOTOR_RE = re.compile(r"^\s*//\s*motor:\s*([a-z0-9]+)\s*$", re.M)
ALDEA_RE = re.compile(r"^\s*//\s*usa:\s*aldea\s*$", re.M)


def guias():
    """Cada guias/<nombre>.js es una guia de estudio (decision del 18 nov 2026):
    vector plano, sin el mundo pixel art; se publica como guia-<nombre>.html."""
    raiz = os.path.join(ROOT, GUIAS)
    if not os.path.isdir(raiz):
        return []
    return sorted(f[:-3] for f in os.listdir(raiz) if f.endswith(".js"))


def build_guia(credits, nombre):
    """Una guia: guias/comun/guia.css (fuentes inline) + guias/comun/guia.js + guias/<nombre>.js."""
    js = read(GUIAS, nombre + ".js")
    m = TITULO_RE.search(js)
    titulo = m.group(1) if m else nombre
    lm = LANG_RE.search(js)
    mm = MOTOR_RE.search(js)
    motor = ("comun", mm.group(1)) if mm else ("comun",)
    if not os.path.exists(os.path.join(ROOT, GUIAS, *motor, "guia.js")):
        fail("%s/%s.js pide el motor %s y no existe." % (GUIAS, nombre, "/".join(motor)))
    css = inline_fonts(read(GUIAS, *motor, "guia.css"))
    # `// usa: aldea` suma el kit de la aldea de Pip y sus dibujos (Y2 English v3, 18 nov 2026).
    aldea = ALDEA_RE.search(js) is not None
    if aldea:
        css += "\n" + read(GUIAS, "comun", "aldea.css")
    page = head(html.escape(titulo), "Guía de estudio interactiva de SAMSAN.", css, "guia", lm.group(1) if lm else "en")
    page += '<main id="guia" class="g-raiz"></main>\n' + foot(credits)
    if aldea:
        for archivo in ("iconos.js", "aldea.js"):
            page += '<script>\n' + read(GUIAS, "comun", archivo) + '\n</script>\n'
    page += '<script>\n' + read(GUIAS, *motor, "guia.js") + '\n</script>\n'
    page += '<script>\n' + js + '\n</script>\n</body>\n</html>\n'
    return page


def bocetos_guia():
    """guias/bocetos/<nombre>.js: bocetos de las guias para que Rafael apruebe un
    diseño antes de construirlo (decision del 18 nov 2026, aldea de Pip). Solo
    se construyen en _local/ y nunca se publican."""
    raiz = os.path.join(ROOT, GUIAS, "bocetos")
    if not os.path.isdir(raiz):
        return []
    return sorted(f[:-3] for f in os.listdir(raiz) if f.endswith(".js"))


def build_boceto_guia(credits, nombre):
    """Un boceto de guia: guia.css + aldea.css, iconos.js + aldea.js + el boceto."""
    js = read(GUIAS, "bocetos", nombre + ".js")
    m = TITULO_RE.search(js)
    titulo = m.group(1) if m else nombre
    css = inline_fonts(read(GUIAS, "comun", "guia.css")) + "\n" + read(GUIAS, "comun", "aldea.css")
    page = head(html.escape(titulo), "Boceto local de SAMSAN.", css, "guia", "en")
    page += '<main id="boceto" class="al-boceto"></main>\n' + foot(credits)
    for archivo in ("iconos.js", "aldea.js"):
        page += '<script>\n' + read(GUIAS, "comun", archivo) + '\n</script>\n'
    page += '<script>\n' + js + '\n</script>\n</body>\n</html>\n'
    return page


# Guardarrailes sobre cada pagina escrita.
ASSETS_RE = re.compile(r"""(src|href)\s*=\s*["'][^"']*assets/""")
EXTERNAL_RE = re.compile(
    r"""<(?:link|script|img|iframe|source|audio|video)\b[^>]*\b(?:src|href)\s*=\s*["']?(?:https?:)?//"""
    r"""|url\(\s*['"]?(?:https?:)?//|@import""", re.I)


def guard(rel):
    text = read(rel)
    if ASSETS_RE.search(text):
        fail("%s referencia assets/ en vez de llevarlo inline." % rel)
    m = EXTERNAL_RE.search(text)
    if m:
        fail("%s pide un recurso a un tercero (regla 2): %s" % (rel, m.group(0)[:80]))
    size = len(text.encode("utf-8"))
    if size >= MAX_BYTES:
        fail("%s pesa %.2f MB; el maximo es 1,5 MB." % (rel, size / 1024 / 1024))


def solo_boceto(ruta):
    """python3 tools/build.py --boceto <carpeta>/<nombre>: construye un solo boceto en
    _local/ y nada mas (ni las paginas de la raiz ni _local/prototipos.json). Para
    iterar rapido en un boceto sin rehacer el sitio."""
    partes = ruta.replace("\\", "/").split("/")
    if len(partes) != 2:
        fail("--boceto espera <carpeta>/<nombre>, por ejemplo maths-papel/sala.")
    carpeta, nombre = partes[0], partes[1][:-3] if partes[1].endswith(".js") else partes[1]
    hallado = [b for b in bocetos() if b[0] == carpeta and b[1] == nombre]
    if not hallado:
        fail("No existe el boceto %s/%s/%s.js." % (PROTO, carpeta, nombre))
    ui = read("assets", "ui.js")
    kit = inline_fonts(read("assets", "kit.css"))
    rel = LOCAL + "/proto-" + carpeta + "-" + nombre + ".html"
    size = write(rel, build_proto(kit, ui, brand_from_ui(ui), credits_from_ui(ui), carpeta, nombre, hallado[0][2]))
    guard(rel)
    print("  [local  ] %-44s %7.1f KB" % (rel, size / 1024))


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "--boceto":
        return solo_boceto(sys.argv[2])
    css = inline_fonts(read("assets", "engine.css"))
    ui = read("assets", "ui.js")
    props = read("assets", "props.js")
    engine = read("assets", "engine.js")
    brand = brand_from_ui(ui)
    credits = credits_from_ui(ui)

    subjects = load_registry()
    temas = load_materias()
    check_mechs(subjects, engine, temas)

    built = []
    publicados = []
    paginas = [(s_["slug"], s_, build_game(s_, css, ui, props, engine, brand, credits)) for s_ in subjects]
    paginas += [(t["pagina"], dict(t, slug=t["pagina"], topic=t["nombre"]), build_tema(t, css, ui, props, engine, brand)) for t in temas]
    for slug, sub, page in paginas:
        name = slug + ".html"
        if sub["publicar"]:
            publicados.append(sub)
            rel = name
        else:
            rel = LOCAL + "/" + name
            # Un .html viejo de un juego no publicable en la raiz se publicaria
            # por error: se borra.
            stale = os.path.join(ROOT, name)
            if os.path.exists(stale):
                os.remove(stale)
        built.append((rel, write(rel, page)))

    kit = inline_fonts(read("assets", "kit.css"))
    built.insert(0, ("index.html", write("index.html", build_portada(kit, brand, credits, publicados))))
    legal = build_legal(kit, brand, credits)
    built.insert(1, ("legal.html", write("legal.html", legal)))
    # Copia local para que el enlace del pie funcione al jugar desde _local/.
    write(LOCAL + "/legal.html", legal)
    built.append((LOCAL + "/vitrina-caverna.html", write(LOCAL + "/vitrina-caverna.html", build_vitrina(kit, ui, brand, credits))))
    # Bocetos: solo en _local/. La lista escrita le dice a tools/humo_prototipos.js
    # cuales probar, sin tomar paginas viejas que ya no tienen fuente.
    hechos = []
    for carpeta, nombre, materia in bocetos():
        rel = LOCAL + "/proto-" + carpeta + "-" + nombre + ".html"
        pagina = build_proto(kit, ui, brand, credits, carpeta, nombre, materia)
        built.append((rel, write(rel, pagina)))
        hechos.append(rel)
        if PUBLICAR_RE.search(read(PROTO, carpeta, nombre + ".js")):
            built.append((carpeta + "-" + nombre + ".html", write(carpeta + "-" + nombre + ".html", pagina)))
    # Guias de estudio: van a la raiz y el humo las abre (boton #play).
    for nombre in guias():
        rel = "guia-" + nombre + ".html"
        built.append((rel, write(rel, build_guia(credits, nombre))))
        hechos.append(rel)
    for nombre in bocetos_guia():
        rel = LOCAL + "/boceto-" + nombre + ".html"
        built.append((rel, write(rel, build_boceto_guia(credits, nombre))))
        hechos.append(rel)
    write(LOCAL + "/prototipos.json", json.dumps(hechos, indent=1) + "\n")

    for rel, _ in built:
        guard(rel)

    print("Paginas construidas:")
    for rel, size in built:
        where = "publica" if "/" not in rel else "local  "
        print("  [%s] %-44s %7.1f KB" % (where, rel, size / 1024))
    print("\nSe publican solo los .html de la raiz. %s/ es para jugar y probar en este equipo." % LOCAL)


if __name__ == "__main__":
    main()
