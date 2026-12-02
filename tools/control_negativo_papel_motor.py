#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CONTROL NEGATIVO de tools/verify_papel_motor.py

    python tools/control_negativo_papel_motor.py              # la copia sana y todas las copias rotas
    python tools/control_negativo_papel_motor.py --rapido     # sin la rotura que necesita medir FPS
    python tools/control_negativo_papel_motor.py --solo espejo-corrido,contraste   # solo esas (para reanudar)
    python tools/control_negativo_papel_motor.py --sin-sana   # no corre la copia sana (solo para depurar una rotura)
    python tools/control_negativo_papel_motor.py --lista      # dice que roturas hay y sale

Una prueba que siempre da cero fallas puede no estar mirando. Aqui se fabrican copias ROTAS A PROPOSITO de los
modulos del motor (assets/papel/) y de las demos (tools/papel/demo_*.js) en _local/papel/negativo/<rotura>/ y se
exige que el verificador RECHACE cada una: codigo 1 y, ademas, que la queja sea la que toca (la linea «MAL» de la
comprobacion que esa rotura debe disparar). Rechazarla por otra cosa no vale: seria suerte.
Nunca se edita assets/papel/ ni tools/papel/: el verificador lee las copias con --papel y --demos.

Cuando hace falta, la queja debe traer ademas el dato que prueba que la rotura cambio algo medible («menos de 44»):
una rotura que no cambia nada (porque la demo ya no tiene la pieza que la delataba) no cuenta como rechazada.

Antes se corre la COPIA SANA (los mismos archivos, sin tocar, leidos tambien con --papel y --demos, mas los «apoyos»
que algunas roturas agregan a una demo para tener algo que medir): debe pasar.
Si la sana falla, el rechazo de las rotas no prueba nada, y el control sale con 1.

Sale con 0 solo si la copia sana pasa y TODAS las copias rotas fueron rechazadas por su motivo.
Tarda: cada vuelta abre Chrome de verdad (unos 20 a 60 s por rotura; la de FPS, mas).
"""
import argparse, os, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERIFICADOR = os.path.join(ROOT, "tools", "verify_papel_motor.py")
PAPEL = os.path.join(ROOT, "assets", "papel")
DEMOS = os.path.join(ROOT, "tools", "papel")
NEG = os.path.join(ROOT, "_local", "papel", "negativo")

# Lo que se le agrega al final de una demo para romper la pagina sin tocar el motor.
ERROR_JS = "\n;(function () { window.estoNoExiste.enNingunLado(); })();\n"
DESBORDE = ("\n;(function () { var d = document.createElement('div'); d.style.cssText = 'width:560px;height:24px;background:#C9B48A';"
            " document.getElementById('banco').appendChild(d); })();\n")
BOTON_CHICO = ("\n;(function () { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'x';"
               " b.style.cssText = 'width:30px;height:30px;padding:0;border:1px solid #1E1426;background:#FFFFFF;color:#1E1426';"
               " document.getElementById('banco').appendChild(b); })();\n")
ARRANQUE_LENTO = "var __t0 = performance.now(); while (performance.now() - __t0 < 1900) { /* 1,9 s de reloj antes de armar nada */ }\n"
# Una escena propia con una sola pieza tocable de unos 20 px. Con TOQUE = 44 su boton crece a 44 y todo pasa (va
# tambien en la copia sana); con TOQUE = 20 su boton queda chico. Asi la rotura toque-20 no depende de que una demo
# ajena tenga por casualidad una pieza de menos de 44 px.
PIEZA_CHICA = ("\n;(function () { var PP = window.SAMSAN_PAPEL, d = document.createElement('div'); d.style.cssText = 'margin-top:12px';"
               " document.getElementById('banco').appendChild(d);"
               " var E = PP.escena(d, { ancho: 400, alto: 160, nombre: 'Tiny piece' });"
               " E.nodo({ id: 'chica', pieza: PP.catalogo.gema(), x: 200, y: 80, escala: 0.2, toque: true, nombre: 'Tiny gem' }); })();\n")
MEDIR_VACIO = "\n;(function () { window.__demoTitere.medir = function () { return undefined; }; })();\n"
FPS_VACIO = "\n;(function () { window.__demoTitere.fps = function () { return Promise.resolve({}); }; })();\n"
SIN_NOMBRE = "\n;(function () { var D = window.__demoEntrada; D.tarjetas[1].nombre = ''; D.E.pedir(); })();\n"

# ======================================================================================================
# LAS ROTURAS. Una fila por copia rota.
#   clave     nombre corto (carpeta en _local/papel/negativo/ y lo que acepta --solo)
#   que       que se rompio, en una frase
#   pagina    la pagina de la tabla del verificador contra la que se prueba
#   archivo   el archivo que se rompe: un modulo de assets/papel/ («escena.js») o una demo («demo_escena.js»)
#   cambios   [(texto original, texto roto)]; con original None, el roto se agrega al final; con "" al principio
#   espera    trozo de la linea «MAL» que debe salir: la comprobacion que esta rotura dispara (o una lista: todas)
#   detalle   trozo que ademas debe estar en esa misma linea: el dato que prueba que la rotura cambio algo medible
#             (por ejemplo «menos de 44»), no solo que la comprobacion fallo por otra razon
#   apoyo     [(archivo, cambios)] que la rotura necesita para tener algo que medir. Van TAMBIEN en la copia sana:
#             si la sana pasa con ellos, el apoyo no rompe nada por si solo
#   args      argumentos de mas para el verificador (por ejemplo --sin-medida, para probar el gancho de la demo)
#   perfiles  en que perfiles se corre (menos perfiles = mas rapido); None = los dos
#   fps       True si necesita la medida de FPS (se salta con --rapido)
# Las seis primeras son las que pide el contrato del verificador; las demas cubren el resto de las comprobaciones.
# ======================================================================================================
ROTURAS = [
    dict(clave="toque-20", que="escena.js: la zona de toque minima baja de 44 a 20 px", pagina="escena", archivo="escena.js",
         cambios=[("var TOQUE = 44;", "var TOQUE = 20;")], espera="(b) cada boton del espejo coincide", detalle="menos de 44",
         apoyo=[("demo_escena.js", [(None, PIEZA_CHICA)])], perfiles="celular"),
    dict(clave="error-js", que="una demo con un error de JavaScript", pagina="escena", archivo="demo_escena.js",
         cambios=[(None, ERROR_JS)], espera="cero errores de JavaScript y de consola", perfiles="pc"),
    dict(clave="contraste", que="interfaz.js: el texto de los paneles con bajo contraste", pagina="interfaz", archivo="interfaz.js",
         cambios=[("';background-image:var(--pp-fibra);color:' + C.tinta + ';font:400 18px/1.4 '", "';background-image:var(--pp-fibra);color:#D8CDB4;font:400 18px/1.4 '")],
         espera="todo el texto con contraste AA", perfiles="pc"),
    dict(clave="dibuja-siempre", que="escena.js: dibuja en cada cuadro aunque nada cambie", pagina="escena", archivo="escena.js",
         cambios=[("      if (!sucio) return false;\n      sucio = false;", "      sucio = false;"),
                  ("      return sucio;                            /* solo si alguien", "      return true;                             /* roto: solo si alguien")],
         espera="(a) una escena quieta no dibuja", perfiles="pc"),
    dict(clave="desborde-390", que="una pagina con desborde de lado en 390 px", pagina="escena", archivo="demo_escena.js",
         cambios=[(None, DESBORDE)], espera="sin desborde de lado", perfiles="celular"),
    dict(clave="espejo-corrido", que="escena.js: cada boton del espejo corrido 30 px de su nodo", pagina="escena", archivo="escena.js",
         cambios=[("el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';", "el.style.transform = 'translate(' + (x0 + 30) + 'px,' + y0 + 'px)';")],
         espera="(b) cada boton del espejo coincide", perfiles="pc"),
    # ---- de aqui en adelante, el resto de las comprobaciones ----
    dict(clave="sin-foco", que="interfaz.js: los botones sin anillo de foco", pagina="interfaz", archivo="interfaz.js",
         cambios=[("'.pp-ui-boton:focus::after,.pp-ui-boton.is-foco::after{' + ARO + '}',", "'.pp-ui-boton.is-foco::after{' + ARO + '}',")],
         espera="el anillo de foco de los controles del motor se ve y contrasta", perfiles="pc"),
    dict(clave="sin-encima", que="interfaz.js: los botones no cambian con el raton encima", pagina="interfaz", archivo="interfaz.js",
         cambios=[("'@media (hover:hover){.pp-ui-boton:hover:not(:disabled)", "'@media (hover:none){.pp-ui-boton:hover:not(:disabled)")],
         espera="cambia con el raton encima", perfiles="pc"),
    dict(clave="movimiento", que="anim.js: no respeta el movimiento reducido", pagina="anim", archivo="anim.js",
         cambios=[("function reducido() { return !!PP.ajustes && PP.ajustes.movimiento === false; }", "function reducido() { return false; }")],
         espera="(e) animaciones y gestos saltan al final", perfiles="pc"),
    dict(clave="boton-chico", que="una demo con un boton de 30 px", pagina="escena", archivo="demo_escena.js",
         cambios=[(None, BOTON_CHICO)], espera="ninguna zona de toque de menos de 44 px", perfiles="celular"),
    dict(clave="en-blanco", que="una demo que no pone nada en la pagina", pagina="escena", archivo="demo_escena.js",
         cambios=[("TODO", "/* una demo vacia */\n")], espera="la pagina carga y tiene contenido", perfiles="pc"),
    dict(clave="arranque-lento", que="una demo que tarda 1,9 s en armarse", pagina="escena", archivo="demo_escena.js",
         cambios=[("", ARRANQUE_LENTO)], espera="(d) primer cuadro jugable", perfiles="pc"),
    dict(clave="escape", que="entrada.js: Escape no devuelve la pieza tomada", pagina="entrada", archivo="entrada.js",
         cambios=[("if (k === 'Escape' || k === 'Esc') {", "if (k === 'EscapeRoto') {")], espera="Escape la devuelve", perfiles="pc"),
    dict(clave="cuadro-caro", que="escena.js: cada cuadro cuesta 45 ms de mas", pagina="escena", archivo="escena.js",
         cambios=[("      sucio = false;\n      dibujar();", "      sucio = false;\n      var __t = performance.now(); while (performance.now() - __t < 45) { /* roto */ }\n      dibujar();")],
         espera="(c) con CPU x6", perfiles="pc", fps=True),
    dict(clave="cara-insomne", que="cara.js: una cara sin vida mantiene despierto el reloj", pagina="cara", archivo="cara.js",
         cambios=[("    return sigue;\n  }\n  function despertar", "    return true;\n  }\n  function despertar"),
                  ("    if (def.expresion && def.expresion !== 'neutra')", "    despertar(K);\n    if (def.expresion && def.expresion !== 'neutra')")],
         perfiles="pc", espera="PP.reloj se duerme"),
    # ---- falsos verdes que encontro la revision (cada arreglo del verificador, con su copia rota) ----
    dict(clave="gancho-vacio", que="demo_titere.js: medir() devuelve undefined y fps() {} (por el gancho)", pagina="titere", archivo="demo_titere.js",
         cambios=[(None, MEDIR_VACIO + FPS_VACIO)], args=["--sin-medida"], perfiles="pc", fps=True,
         espera=["la medida propia de la pagina no encuentra fallas", "(c) con CPU x6"], detalle="fallas: [...] }"),
    dict(clave="medir-vacio", que="demo_titere.js: medir() devuelve undefined (por medida_titere.js)", pagina="titere", archivo="demo_titere.js",
         cambios=[(None, MEDIR_VACIO)], perfiles="pc", espera="la medida propia de la pagina no encuentra fallas", detalle="fallas: [...] }"),
    # (Cambiar solo «return j > 0» no basta: con la lista vacia cuadro() sale antes con false y el reloj se duerme igual.)
    dict(clave="reloj-insomne", que="anim.js: el reloj nunca se duerme (cuadro() siempre pide otro)", pagina="entrada", archivo="anim.js",
         cambios=[("    if (!n) return false;\n    red = sinReloj", "    if (!n) return true;\n    red = sinReloj"), ("    return j > 0;", "    return true;")],
         perfiles="pc", espera="PP.reloj se duerme", detalle="no se durmio"),
    dict(clave="titere-carga", que="demo_titere.js: fps() mide 6 muñecos aunque se le pidan 20", pagina="titere", archivo="demo_titere.js",
         cambios=[("cuantos = cuantos === undefined ? 6 : cuantos;", "cuantos = 6;")], perfiles="pc", fps=True,
         espera="(c) con CPU x6", detalle="presupuesto"),
    dict(clave="entrada-sin-arrastre", que="demo_entrada.js: fpsMedir() mide sin tomar la pieza", pagina="entrada", archivo="demo_entrada.js",
         cambios=[("if (solo) { pe('pointerdown',", "if (false) { pe('pointerdown',")], perfiles="pc", fps=True,
         espera="(c) con CPU x6", detalle="arrastr"),
    dict(clave="teclado-sin-boton", que="demo_entrada.js: una tarjeta tomable sin nombre (sin boton en el espejo)", pagina="entrada", archivo="demo_entrada.js",
         cambios=[(None, SIN_NOMBRE)], perfiles="pc", espera="cada pieza tomable a la vista tiene boton", detalle="no se puede tomar con teclado"),
    dict(clave="boton-invisible", que="escena.js: el boton de un nodo invisible no se oculta", pagina="escena", archivo="escena.js",
         cambios=[("se = n.visible !== false && n._c.visible !== false && n.alfa > 0;", "se = true;")], perfiles="pc",
         espera="la medida propia de la pagina no encuentra fallas", detalle="sigue a la vista"),
    # Hacen falta las dos defensas rotas: sin touch-action: none, alDedo() igual frena el desplazamiento con preventDefault.
    dict(clave="dedo-desplaza", que="entrada.js: sin touch-action: none ni alDedo() (el dedo desplaza la pagina)", pagina="entrada", archivo="entrada.js",
         cambios=[("      n.arrastra = true;                                  /* la escena pone touch-action: none en su botón */", ""),
                  ("      if (!viva || bloqueada || ev.cancelable === false) return;\n      if (pid !== null && arrastrando)",
                   "      return;\n      if (pid !== null && arrastrando)")],
         perfiles="celular", espera="no desplaza la pagina"),
    # ---- una por cada modulo de la tanda 2 ----
    dict(clave="diorama-ambiente", que="diorama.js: pausar() no para el ambiente", pagina="diorama", archivo="diorama.js",
         cambios=[("d.pausar = function () { amb.quiere = false; detener(); return d; };", "d.pausar = function () { return d; };")], perfiles="pc",
         espera="(a) una escena quieta no dibuja"),
    dict(clave="particulas-movimiento", que="particulas.js: no respeta el movimiento reducido", pagina="particulas", archivo="particulas.js",
         cambios=[("function quieto() { return !!PP.ajustes && PP.ajustes.movimiento === false; }", "function quieto() { return false; }")], perfiles="pc",
         espera="(e) la medida propia de la pagina, con menos movimiento"),
    dict(clave="titere-movimiento", que="titere.js: no respeta el movimiento reducido", pagina="titere", archivo="titere.js",
         cambios=[("function reducido() { return !!PP.ajustes && PP.ajustes.movimiento === false; }", "function reducido() { return false; }")], perfiles="pc",
         espera="la medida propia de la pagina no encuentra fallas", detalle="movimiento"),
]


def copiar_todo(destino):
    """La copia de trabajo: todos los modulos en <destino>/papel y todas las demos en <destino>/demos."""
    papel, demos = os.path.join(destino, "papel"), os.path.join(destino, "demos")
    shutil.rmtree(destino, ignore_errors=True)
    os.makedirs(papel)
    os.makedirs(demos)
    for f in os.listdir(PAPEL):
        if f.endswith(".js"):
            shutil.copy2(os.path.join(PAPEL, f), os.path.join(papel, f))
    for f in os.listdir(DEMOS):
        if f.startswith("demo_") and f.endswith(".js"):
            shutil.copy2(os.path.join(DEMOS, f), os.path.join(demos, f))
    return papel, demos


def romper(r, papel, demos):
    """Aplica los cambios de la rotura (y su apoyo) a sus archivos, ya copiados. Devuelve un error si algun texto ya no esta."""
    for archivo, cambios in list(r.get("apoyo") or []) + [(r["archivo"], r["cambios"])]:
        error = cambiar(archivo, cambios, papel, demos)
        if error:
            return error
    return None


def cambiar(archivo, cambios, papel, demos):
    ruta = os.path.join(demos if archivo.startswith("demo_") else papel, archivo)
    if not os.path.exists(ruta):
        return "no existe " + archivo
    with open(ruta, encoding="utf-8") as fh:
        texto = fh.read()
    for a, b in cambios:
        if a is None:
            texto = texto + b
        elif a == "":
            texto = b + texto
        elif a == "TODO":
            texto = b
        else:
            if a not in texto:
                return "la rotura ya no encuentra su texto (¿cambio %s?): %s" % (archivo, a[:70].replace("\n", " "))
            texto = texto.replace(a, b)
    with open(ruta, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(texto)
    return None


def verificar(carpeta, paginas, perfiles=None, rapido=True, extra=()):
    """Corre el verificador contra la copia de <carpeta>. Devuelve (codigo, lineas de la salida)."""
    args = [sys.executable, "-X", "utf8", VERIFICADOR] + list(paginas) + [
        "--papel", os.path.join(carpeta, "papel"), "--demos", os.path.join(carpeta, "demos"),
        "--salida", os.path.join(carpeta, "salida"), "--sin-hoja"] + list(extra)
    if rapido:
        args.append("--rapido")
    if perfiles:
        args += ["--perfiles", perfiles]
    r = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace", env=dict(os.environ, PYTHONIOENCODING="utf-8"))
    lineas = (r.stdout or "").splitlines()
    with open(os.path.join(carpeta, "salida.txt"), "w", encoding="utf-8") as fh:
        fh.write((r.stdout or "") + ("\n--- stderr ---\n" + r.stderr if r.stderr else ""))
    return r.returncode, lineas, (r.stderr or "")[-300:]


def resumen_de(lineas):
    return next((l.strip() for l in lineas if "comprobaciones bien" in l), "sin resumen")


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="Control negativo del verificador del motor de papel.")
    ap.add_argument("--solo", help="claves de las roturas a correr, separadas por comas")
    ap.add_argument("--rapido", action="store_true", help="omite las roturas que necesitan medir FPS")
    ap.add_argument("--sin-sana", action="store_true", help="no corre la copia sana (solo para depurar)")
    ap.add_argument("--lista", action="store_true")
    a = ap.parse_args()
    if a.lista:
        for r in ROTURAS:
            print("%-16s %-9s %s  →  «%s»" % (r["clave"], r["pagina"], r["que"], r["espera"]))
        return 0
    claves = [r["clave"] for r in ROTURAS]
    solo = [c for c in (a.solo or "").split(",") if c]
    malas = [c for c in solo if c not in claves]
    if malas:
        print("No hay roturas con esa clave: %s. Las que hay: %s" % (", ".join(malas), ", ".join(claves)))
        return 2
    elegidas = [r for r in ROTURAS if (not solo or r["clave"] in solo) and not (a.rapido and r.get("fps"))]
    saltadas = [r["clave"] for r in ROTURAS if (not solo or r["clave"] in solo) and a.rapido and r.get("fps")]
    os.makedirs(NEG, exist_ok=True)
    t0, problemas = time.time(), []
    print("Control negativo del verificador del motor de papel · %d copias rotas%s" % (len(elegidas), " (sin: %s)" % ", ".join(saltadas) if saltadas else ""))

    # ---- 1. La copia sana debe pasar (con los mismos caminos: --papel, --demos, --salida) ----
    if not a.sin_sana:
        carpeta = os.path.join(NEG, "00-sana")
        papel, demos = copiar_todo(carpeta)
        for r in elegidas:              # los apoyos van tambien en la sana: solos no deben romper nada
            for archivo, cambios in r.get("apoyo") or []:
                error = cambiar(archivo, cambios, papel, demos)
                if error:
                    problemas.append("apoyo de %s: %s" % (r["clave"], error))
        paginas = sorted(set(r["pagina"] for r in elegidas))
        con_fps = any(r.get("fps") for r in elegidas)
        codigo, lineas, err = verificar(carpeta, paginas, rapido=not con_fps)
        bien = codigo == 0
        print("%-16s %-62s %s · codigo %d · %s" % ("sana", "la copia sin tocar (%s)%s" % (", ".join(paginas), "" if con_fps else ", sin FPS"),
                                                     "PASA" if bien else "FALLA (mal)", codigo, resumen_de(lineas) if lineas else err), flush=True)
        if not bien:
            problemas.append("la copia sana no pasa: el rechazo de las rotas no prueba nada")
            for l in lineas:
                if l.startswith("  MAL "):
                    print("      " + l.strip()[:300])
    else:
        print("%-16s (no se corrio: --sin-sana; este resultado no vale como control)" % "sana")
        problemas.append("no se corrio la copia sana (--sin-sana)")

    # ---- 2. Cada copia rota debe ser rechazada, y por su motivo ----
    for n, r in enumerate(elegidas, 1):
        carpeta = os.path.join(NEG, "%02d-%s" % (claves.index(r["clave"]) + 1, r["clave"]))
        papel, demos = copiar_todo(carpeta)
        error = romper(r, papel, demos)
        if error:
            print("%-16s %-62s NO SE PUDO ROMPER · %s" % (r["clave"], r["que"], error), flush=True)
            problemas.append("%s: %s" % (r["clave"], error))
            continue
        codigo, lineas, err = verificar(carpeta, [r["pagina"]], r.get("perfiles"), rapido=not r.get("fps"), extra=r.get("args") or ())
        males = [l.strip() for l in lineas if l.startswith("  MAL ")]
        esperas = r["espera"] if isinstance(r["espera"], list) else [r["espera"]]
        por_motivo = [l for l in males if any(x in l for x in esperas)]
        faltan = [x for x in esperas if not any(x in l for l in males)]
        sin_dato = r.get("detalle") and not any(r["detalle"] in l for l in por_motivo)
        if codigo == 1 and por_motivo and not faltan and not sin_dato:
            veredicto = "RECHAZADA"
        elif codigo == 1 and por_motivo and not faltan:
            veredicto = "RECHAZADA SIN EL DATO (mal)"
            problemas.append("%s: rechazada por «%s», pero sin «%s»: la rotura no cambio lo que debia medir" % (r["clave"], esperas[0], r["detalle"]))
        elif codigo == 1:
            veredicto = "RECHAZADA POR OTRA COSA (mal)"
            problemas.append("%s: el verificador la rechazo, pero no por «%s»" % (r["clave"], "», «".join(faltan)))
        else:
            veredicto = "PASO (mal)"
            problemas.append("%s: el verificador no la rechazo (codigo %d)" % (r["clave"], codigo))
        print("%-16s %-62s %s · codigo %d · %s" % (r["clave"], r["que"][:62], veredicto, codigo, resumen_de(lineas) if lineas else err), flush=True)
        if por_motivo:
            print("      " + por_motivo[0][:260])
        else:
            for l in males[:4]:
                print("      " + l[:260])
        otras = [l for l in males if l not in por_motivo]
        if por_motivo and otras:
            print("      (y %d quejas mas: %s)" % (len(otras), "; ".join(o[6:90].strip() for o in otras[:3])))

    print("\ntiempo: %d s · las copias y la salida de cada vuelta quedan en _local/papel/negativo/" % (time.time() - t0))
    if problemas:
        print("VERIFICADOR CIEGO O CONTROL SIN VALOR:")
        for p in problemas:
            print("  - " + p)
        return 1
    print("TODO OK: la copia sana pasa y el verificador rechazo, por su motivo, las %d copias rotas" % len(elegidas))
    return 0


if __name__ == "__main__":
    sys.exit(main())
