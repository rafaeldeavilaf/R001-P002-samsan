#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
BOCETO_VERIF — lo comun para verificar un boceto en un Chrome real (no en jsdom).

Por que existe: jsdom (tools/humo_prototipos.js y los verify_*.js) no calcula posiciones ni
tamaños, asi que «pasa el humo» solo prueba que el JS carga. Los errores que vio Rafael en
Paper Pal (objetos mal puestos, zonas de toque de 18 px) los habria atrapado esto.

Que da esta libreria (la usan tools/verify_<materia>_<tema>.py):
  - PERFILES: pc 1366×768 (raton y teclado), celular 390×844 (toque); corto 360×640 y horizontal 844×390 (solo aviso).
  - lanzar(p): abre Chrome real (channel="chrome") y, si no esta, el Chromium de Playwright.
  - AUDITORIA_JS: contraste AA, zonas tocables de menos de 44 px, campos que hacen zoom en iPhone
    y desborde horizontal (contra el ancho del aparato, no contra innerWidth).
  - Caja(): informe con fallas (cortan, codigo 1) y avisos (no cortan).
  - hoja_contacto(): junta capturas en una sola imagen numerada para mirarlas todas.

Reglas de evidencia (skill webapp-verificacion): una pagina en blanco pasa todos los controles;
por eso cada verificador hace antes una comprobacion de que la pagina cargo y tiene contenido.

Necesita: pip install playwright pillow (requirements.txt).
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(ROOT, "_local", "verif")

PERFILES = {
    "pc":      dict(viewport={"width": 1366, "height": 768}),
    "celular": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "corto":   dict(viewport={"width": 360, "height": 640}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "horizontal": dict(viewport={"width": 844, "height": 390}, device_scale_factor=2, is_mobile=True, has_touch=True),
}
# Los que cortan y los que solo avisan. «corto» es un telefono bajo: se pide que no se rompa, no que quepa.
OBLIGATORIOS = ("pc", "celular")

TOQUE_MIN = 44          # px: minimo de WCAG 2.5.5 y de la skill. Para niños de 6 a 7 años se recomienda ~76 px (2 cm).

# Elementos que no son del boceto y no se auditan (pie de pagina con las notas legales).
IGNORAR = ["footer", "a[href*='legal']"]


def lanzar(p):
    """Chrome real si esta instalado; si no, el Chromium de Playwright."""
    try:
        return p.chromium.launch(channel="chrome")
    except Exception:
        return p.chromium.launch()


def pagina(nav, perfil, url, errores):
    ctx = nav.new_context(**PERFILES[perfil])
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errores.append("[%s] %s" % (perfil, e)))
    pg.on("console", lambda m: errores.append("[%s] consola: %s" % (perfil, m.text)) if m.type == "error" else None)
    pg.goto(url)
    return ctx, pg


AUDITORIA_JS = r"""([ancho, ignorar]) => {
  function lum(c){const m=c.match(/[\d.]+/g); if(!m) return null;
    const [r,g,b]=m.slice(0,3).map(x=>{x=+x/255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});
    return 0.2126*r+0.7152*g+0.0722*b;}
  function fondo(el){while(el){const c=getComputedStyle(el).backgroundColor;
    if(c && c!=='rgba(0, 0, 0, 0)' && c!=='transparent') return c; el=el.parentElement;} return 'rgb(255,255,255)';}
  const fuera=el=>ignorar.some(s=>el.closest(s));
  const vis=el=>{const r=el.getBoundingClientRect(), s=getComputedStyle(el);
    return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='none' && +s.opacity>0 && !fuera(el);};
  const out={contraste:[], toque:[], zoom:[], desborde:0}, vistos=new Set();
  const tw=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while(tw.nextNode()){const t=tw.currentNode; if(!t.textContent.trim()) continue;
    const el=t.parentElement; if(!el||vistos.has(el)||!vis(el)) continue; vistos.add(el);
    const s=getComputedStyle(el), L1=lum(s.color), L2=lum(fondo(el)); if(L1==null||L2==null) continue;
    const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05), px=parseFloat(s.fontSize);
    const min=(px>=24||(px>=18.66&&+s.fontWeight>=700))?3:4.5;
    if(ratio<min) out.contraste.push({texto:t.textContent.trim().slice(0,40), ratio:+ratio.toFixed(2), minimo:min});}
  document.querySelectorAll('button,a,select,input,textarea,summary,[role=button]').forEach(el=>{
    if(!vis(el)) return;
    const r=el.getBoundingClientRect();
    if(r.height<44||r.width<44) out.toque.push({elemento:(el.tagName+'.'+(el.className||'')).slice(0,40),
      etiqueta:(el.getAttribute('aria-label')||el.textContent||'').trim().slice(0,24), ancho:Math.round(r.width), alto:Math.round(r.height)});});
  document.querySelectorAll('input,select,textarea').forEach(el=>{ if(!vis(el)) return;
    if(['checkbox','radio','hidden','range','color'].includes(el.type)) return;
    const px=parseFloat(getComputedStyle(el).fontSize); if(px<16) out.zoom.push({campo:el.name||el.id, px});});
  out.desborde=Math.max(0, document.documentElement.scrollWidth-ancho);
  return out;}"""


def auditar(pg, perfil):
    return pg.evaluate(AUDITORIA_JS, [PERFILES[perfil]["viewport"]["width"], IGNORAR])


class Caja:
    """Fallas (cortan) y avisos (no cortan), con el perfil y el reto donde ocurrieron."""
    def __init__(self):
        self.fallas, self.avisos, self.ok = [], [], 0

    def comprobar(self, cond, donde, que, obtenido="", obligatorio=True):
        if cond:
            self.ok += 1
        else:
            (self.fallas if obligatorio else self.avisos).append("%s · %s%s" % (donde, que, (" → " + str(obtenido)) if obtenido != "" else ""))
        return cond

    def agrupar(self, lista):
        """Junta las lineas iguales hasta el corchete del reto: «celular · …» ×14."""
        cuenta = {}
        for x in lista:
            cuenta[x] = cuenta.get(x, 0) + 1
        return ["%s%s" % (k, " (×%d)" % n if n > 1 else "") for k, n in cuenta.items()]

    def cerrar(self, titulo):
        print("\n" + "=" * 70)
        print(titulo)
        print("=" * 70)
        print("%d comprobaciones buenas · %d fallas · %d avisos" % (self.ok, len(self.fallas), len(self.avisos)))
        for f in self.agrupar(self.fallas):
            print("  FALLA  " + f)
        for a in self.agrupar(self.avisos):
            print("  aviso  " + a)
        print("\n" + ("TODO OK" if not self.fallas else "HAY FALLAS"))
        return 1 if self.fallas else 0


def hoja_contacto(imagenes, rotulos, salida, columnas=3, ancho_celda=420):
    """Junta capturas (rutas) en una sola imagen, con su rotulo arriba de cada una."""
    from PIL import Image, ImageDraw
    celdas = []
    for ruta, rot in zip(imagenes, rotulos):
        im = Image.open(ruta).convert("RGB")
        alto = max(1, round(im.height * ancho_celda / im.width))
        celdas.append((im.resize((ancho_celda, alto)), rot))
    filas = [celdas[i:i + columnas] for i in range(0, len(celdas), columnas)]
    margen, cab = 8, 22
    altos = [max(c[0].height for c in f) + cab for f in filas]
    hoja = Image.new("RGB", (columnas * (ancho_celda + margen) + margen, sum(altos) + margen * (len(filas) + 1)), "#E9E4F0")
    d = ImageDraw.Draw(hoja)
    y = margen
    for f, h in zip(filas, altos):
        for k, (im, rot) in enumerate(f):
            x = margen + k * (ancho_celda + margen)
            d.text((x, y + 4), rot, fill="#1E1426")
            hoja.paste(im, (x, y + cab))
        y += h + margen
    os.makedirs(os.path.dirname(salida), exist_ok=True)
    hoja.save(salida)
    return salida


def carpeta(nombre):
    ruta = os.path.join(SALIDA, nombre)
    os.makedirs(ruta, exist_ok=True)
    return ruta


def url_de(carpeta_proto, nombre):
    """_local/proto-<carpeta>-<nombre>.html, el que deja tools/build.py."""
    ruta = os.path.join(ROOT, "_local", "proto-%s-%s.html" % (carpeta_proto, nombre))
    if not os.path.exists(ruta):
        sys.exit("No existe %s. Corre antes: python3 tools/build.py" % ruta)
    return "file:///" + ruta.replace("\\", "/")
