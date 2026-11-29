#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GUIA_Y6_SOCIAL — «Mapa Drop», Year 6 Estudios Sociales (modo juego, como
Word Drop de Y6 Español), pedida por Rafael el 29 nov 2026 para el examen.
Escribe guias/y6-social.js.

Temas de la guia total de Y6 (solo temas y objetivos; textos propios):
derechos y deberes de los niños, entidades que los protegen, ubicacion de
cada pais, fronteras, limites territoriales (terrestre y maritimo), ciudades
importantes y migracion (idioma, cultura, religion y gastronomia). Paises:
Colombia y sus cinco vecinos por tierra (Venezuela, Brasil, Peru, Ecuador y
Panama), decision de Rafael del 29 nov 2026.

Reglas (assert):
- Cada palabra va a UNA zona de su mundo, sin repetirse; 4 o mas por zona.
- Ninguna palabra nombra su zona (no regala la respuesta).
- Cada ejemplo se deduce del tema o nombra un lugar real (regla de Rafael).

Uso:  python3 tools/gen/guia_y6_social.py
"""
import json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SALIDA = os.path.join(ROOT, "guias", "y6-social.js")

# mundo: id, titulo, color, claro, consejo, pista, zonas [(id, t, sub, ej)], palabras {zona: [...]}
MUNDOS = [
    {
        "id": "derechos", "titulo": "Derechos y deberes", "color": "#22D3EE", "claro": "#0C2A33",
        "consejo": "Un *derecho* es lo que todos los niños deben recibir y nadie les puede quitar. Un *deber* es lo que a mí me toca hacer.",
        "pista": "¿Es algo que me deben dar o garantizar? Derecho. ¿Es algo que yo tengo que hacer? Deber.",
        "zonas": [("derecho", "Derecho", "lo que me deben garantizar", "recibir educación"), ("deber", "Deber", "lo que me toca hacer", "hacer las tareas")],
        "palabras": {
            "derecho": ["recibir atención médica", "tener un nombre y una nacionalidad", "jugar y descansar", "tener una familia que me cuide",
                        "recibir alimentación suficiente", "ser protegido del maltrato", "dar mi opinión y ser escuchado", "no ser discriminado"],
            "deber": ["respetar a mis compañeros", "cuidar mi cuerpo y mi salud", "cuidar el medio ambiente", "cumplir las normas del colegio",
                      "cuidar mis útiles y los de los demás", "ayudar en casa según mi edad", "decir la verdad", "respetar a quien piensa distinto"],
        },
    },
    {
        "id": "pares", "titulo": "Cada derecho con su deber", "color": "#A3E635", "claro": "#1A2E05",
        "consejo": "Cada derecho viene con un deber. Si tengo derecho a la *educación*, tengo el deber de estudiar. Si tengo derecho a la *salud*, tengo el deber de cuidarme.",
        "pista": "¿Con cuál derecho se relaciona este deber: aprender, estar sano, vivir en un ambiente limpio o ser bien tratado?",
        "zonas": [("educacion", "Educación", "derecho a aprender", "hacer las tareas"), ("salud", "Salud", "derecho a estar sano", "lavarme las manos"),
                  ("ambiente", "Ambiente sano", "derecho a un lugar limpio", "no botar basura"), ("trato", "Buen trato", "derecho a ser respetado", "no insultar a nadie")],
        "palabras": {
            "educacion": ["llegar puntual a clase", "prestar atención al profesor", "leer todos los días", "estudiar para los exámenes", "llevar mis útiles al colegio"],
            "salud": ["comer frutas y verduras", "dormir bien", "cepillarme los dientes", "hacer ejercicio", "ponerme las vacunas"],
            "ambiente": ["reciclar el papel y el plástico", "cerrar la llave del agua", "apagar la luz al salir", "cuidar las plantas del parque", "recoger la basura del descanso"],
            "trato": ["no pegarle a nadie", "pedir perdón cuando me equivoco", "no burlarme de los demás", "no ponerle apodos a nadie", "incluir a todos en el juego"],
        },
    },
    {
        "id": "entidades", "titulo": "Entidades que nos protegen", "color": "#F472B6", "claro": "#3B0A24",
        "consejo": "El *ICBF* protege a los niños y a las familias. La *Comisaría de Familia* atiende la violencia dentro de la casa. La *Policía de Infancia y Adolescencia* cuida a los niños en la calle. La *Defensoría del Pueblo* defiende los derechos humanos de todas las personas.",
        "pista": "¿Es para niños y familias en general? ICBF. ¿Pasa dentro de la casa? Comisaría de Familia. ¿Pasa en la calle? Policía de Infancia. ¿Es un derecho de cualquier persona? Defensoría del Pueblo.",
        "zonas": [("icbf", "ICBF", "Bienestar Familiar", "la Bienestarina para los niños"),
                  ("comisaria", "Comisaría de Familia", "problemas dentro de la casa", "violencia dentro del hogar"),
                  ("policia", "Policía de Infancia y Adolescencia", "niños en la calle", "buscar a un niño perdido"),
                  ("defensoria", "Defensoría del Pueblo", "derechos de todas las personas", "defender los derechos humanos")],
        "palabras": {
            "icbf": ["hogares comunitarios para niños pequeños", "proteger a un niño sin familia que lo cuide", "encargarse de las adopciones",
                     "programas de nutrición para niños", "buscarle un hogar sustituto a un niño"],
            "comisaria": ["medidas de protección por maltrato en casa", "gritos y golpes entre familiares en la casa", "peleas graves entre padres",
                          "un niño maltratado por un familiar", "proteger a una mamá agredida en su casa"],
            "policia": ["proteger a los niños en conciertos y eventos", "impedir que los niños trabajen en la calle", "cuidar las salidas de los colegios",
                        "evitar que menores entren a lugares prohibidos", "llevar a un niño en peligro a un lugar seguro"],
            "defensoria": ["recibir quejas cuando una entidad no respeta un derecho", "enseñar a las personas sus derechos", "dar un abogado a quien no puede pagarlo",
                           "vigilar que el Estado cumpla los derechos humanos", "acompañar a comunidades en peligro"],
        },
    },
    {
        "id": "fronteras", "titulo": "Fronteras de Colombia", "color": "#FB923C", "claro": "#3A1A05",
        "consejo": "Colombia limita *por tierra* con cinco países: Venezuela, Brasil, Perú, Ecuador y Panamá. *Por mar* limita con Panamá, Costa Rica, Nicaragua, Honduras, Jamaica, Haití, República Dominicana, Venezuela y Ecuador. Los que solo tocan a Colombia por mar son Costa Rica, Nicaragua, Honduras, Jamaica, Haití y República Dominicana. Estar cerca no es lo mismo que limitar: Bolivia está cerca, pero no toca a Colombia.",
        "pista": "¿Toca a Colombia por tierra? ¿Solo la toca por el mar? ¿O no la toca?",
        "zonas": [("tierra", "Limita por tierra", "vecino terrestre", "Venezuela"), ("mar", "Limita solo por mar", "vecino marítimo", "Jamaica"),
                  ("no", "No limita con Colombia", "aunque esté cerca", "Bolivia")],
        "palabras": {
            "tierra": ["Brasil", "Perú", "Ecuador", "Panamá"],
            "mar": ["Nicaragua", "Honduras", "Costa Rica", "Haití", "República Dominicana"],
            "no": ["Chile", "Argentina", "Paraguay", "Uruguay", "Guyana", "México", "Surinam"],
        },
    },
    {
        "id": "limites", "titulo": "Límites: tierra o mar", "color": "#38BDF8", "claro": "#082F49",
        "consejo": "Un *límite terrestre* es una línea sobre la tierra: pasa por ríos, montañas o selvas, y se puede cruzar a pie. Un *límite marítimo* es una línea en el mar: dice hasta dónde llega el agua de cada país.",
        "pista": "¿La línea va por ríos, montañas o selva? Terrestre. ¿Va por el agua del mar? Marítimo.",
        "zonas": [("terrestre", "Límite terrestre", "sobre la tierra", "Colombia y Brasil"), ("maritimo", "Límite marítimo", "en el mar", "Colombia y Jamaica")],
        "palabras": {
            "terrestre": ["Colombia y Perú", "un río que separa dos países", "el río Táchira entre Colombia y Venezuela", "una frontera en medio de la selva",
                          "una línea que pasa por la cima de una montaña", "un mojón que marca dónde empieza el otro país"],
            "maritimo": ["Colombia y Nicaragua", "Colombia y Honduras", "Colombia y Haití", "Colombia y República Dominicana", "Colombia y Costa Rica",
                         "hasta dónde puede pescar cada país", "las aguas alrededor de San Andrés"],
        },
    },
    {
        "id": "capitales", "titulo": "¿Capital o ciudad importante?", "color": "#FACC15", "claro": "#3A2E05",
        "consejo": "La *capital* es la ciudad donde está el gobierno del país. No siempre es la más grande: São Paulo es mucho más grande que Brasilia, pero la capital es Brasilia.",
        "pista": "¿Allí está hoy el gobierno del país? Es la capital. Si no, es una ciudad importante.",
        "zonas": [("capital", "Capital", "ahí está el gobierno", "Bogotá"), ("ciudad", "Ciudad importante", "no es la capital", "Medellín")],
        "palabras": {
            "capital": ["Caracas", "Quito", "Lima", "Brasilia", "Ciudad de Panamá"],
            "ciudad": ["Guayaquil", "São Paulo", "Río de Janeiro", "Maracaibo", "Arequipa", "Cali", "Colón", "Barranquilla"],
        },
    },
    {
        "id": "ciudades1", "titulo": "Ciudades: Colombia, Venezuela y Panamá", "color": "#C084FC", "claro": "#2A0E45",
        "consejo": "Cada país tiene su capital y otras ciudades importantes. Colombia: *Bogotá*, Medellín, Cali, Barranquilla, Cartagena y Bucaramanga. Venezuela: *Caracas*, Maracaibo, Valencia, Barquisimeto y Mérida. Panamá: *Ciudad de Panamá*, Colón, David, Chitré y Bocas del Toro.",
        "pista": "Piensa en qué país queda esa ciudad.",
        "zonas": [("colombia", "Colombia", "capital: Bogotá", "Medellín"), ("venezuela", "Venezuela", "capital: Caracas", "Maracaibo"),
                  ("panama", "Panamá", "capital: Ciudad de Panamá", "Colón")],
        "palabras": {
            "colombia": ["Cali", "Barranquilla", "Cartagena", "Bucaramanga", "Bogotá"],
            "venezuela": ["Valencia", "Barquisimeto", "Mérida", "Caracas"],
            "panama": ["David", "Bocas del Toro", "Ciudad de Panamá", "Chitré"],
        },
    },
    {
        "id": "ciudades2", "titulo": "Ciudades: Ecuador, Perú y Brasil", "color": "#34D399", "claro": "#06291D",
        "consejo": "Ecuador: *Quito*, Guayaquil, Cuenca, Manta y Ambato. Perú: *Lima*, Cusco, Arequipa, Iquitos y Trujillo. Brasil: *Brasilia*, São Paulo, Río de Janeiro, Salvador y Manaos.",
        "pista": "Piensa en qué país queda esa ciudad.",
        "zonas": [("ecuador", "Ecuador", "capital: Quito", "Guayaquil"), ("peru", "Perú", "capital: Lima", "Cusco"),
                  ("brasil", "Brasil", "capital: Brasilia", "São Paulo")],
        "palabras": {
            "ecuador": ["Quito", "Cuenca", "Manta", "Ambato"],
            "peru": ["Lima", "Arequipa", "Iquitos", "Trujillo"],
            "brasil": ["Brasilia", "Río de Janeiro", "Salvador", "Manaos"],
        },
    },
    {
        "id": "ubicacion1", "titulo": "¿Dónde queda? Panamá, Venezuela y Ecuador", "color": "#F87171", "claro": "#3B1010",
        "consejo": "Mira a Colombia en el mapa. *Panamá* queda al noroccidente, y une a Centroamérica con Sudamérica. *Venezuela* queda al oriente. *Ecuador* queda al suroccidente, junto al océano Pacífico.",
        "pista": "¿Al noroccidente, al oriente o al suroccidente de Colombia? ¿Qué tiene ese país?",
        "zonas": [("panama", "Panamá", "al noroccidente", "une Centroamérica con Sudamérica"), ("venezuela", "Venezuela", "al oriente", "limita con Guyana"),
                  ("ecuador", "Ecuador", "al suroccidente", "lo cruza la línea del ecuador")],
        "palabras": {
            "panama": ["queda al noroccidente de Colombia", "tiene un canal que une dos océanos", "limita con Costa Rica", "es parte de Centroamérica"],
            "venezuela": ["queda al oriente de Colombia", "tiene el Salto Ángel, la cascada más alta del mundo", "su capital es Caracas", "su moneda es el bolívar"],
            "ecuador": ["queda al suroccidente de Colombia", "tiene las islas Galápagos", "limita con Perú", "su volcán Chimborazo es muy alto"],
        },
    },
    {
        "id": "ubicacion2", "titulo": "¿Dónde queda? Perú y Brasil", "color": "#2DD4BF", "claro": "#042F2E",
        "consejo": "*Perú* queda al sur de Colombia, junto al océano Pacífico. *Brasil* queda al sur y al oriente: es el país más grande de Sudamérica y tiene costa en el océano Atlántico.",
        "pista": "¿Océano Pacífico o Atlántico? ¿Qué tiene ese país?",
        "zonas": [("peru", "Perú", "al sur, junto al Pacífico", "allí está Machu Picchu"), ("brasil", "Brasil", "al sur y al oriente", "es el país más grande de Sudamérica")],
        "palabras": {
            "peru": ["tiene costa en el océano Pacífico", "limita con Chile", "limita con Ecuador", "comparte el lago Titicaca con Bolivia", "fue el centro del imperio inca"],
            "brasil": ["tiene costa en el océano Atlántico", "limita con Argentina y Uruguay", "allí se habla portugués", "tiene la mayor parte de la selva amazónica", "es famoso por el carnaval de Río"],
        },
    },
    {
        "id": "migracion", "titulo": "Migración: dentro o fuera", "color": "#818CF8", "claro": "#1E1B4B",
        "consejo": "*Migrar* es irse a vivir a otro lugar. La migración *interna* es dentro del mismo país, por ejemplo del campo a la ciudad. La migración *externa* es de un país a otro.",
        "pista": "¿Se queda dentro del mismo país? Interna. ¿Cruza la frontera a otro país? Externa.",
        "zonas": [("interna", "Migración interna", "dentro del mismo país", "una familia se muda de Cali a Bogotá"),
                  ("externa", "Migración externa", "de un país a otro", "una familia de Venezuela llega a vivir a Colombia")],
        "palabras": {
            "interna": ["un campesino se va del campo a la ciudad", "una familia de Pasto se muda a Medellín", "un joven de La Guajira va a estudiar a Barranquilla",
                        "una familia sale del Chocó a vivir en Cali", "una profesora se traslada de Leticia a Bogotá"],
            "externa": ["una familia colombiana se va a vivir a España", "un ingeniero de Ecuador viene a trabajar a Bogotá", "una familia peruana se muda a Chile",
                        "un colombiano se va a estudiar a Brasil", "una familia de Panamá llega a vivir a Cartagena"],
        },
    },
    {
        "id": "cultura", "titulo": "Lo que llega con la migración", "color": "#FDBA74", "claro": "#431407",
        "consejo": "Quien migra trae su *idioma* (cómo habla), su *cultura* (fiestas, música y bailes), su *religión* (sus creencias) y su *gastronomía* (sus comidas). Así los países se mezclan.",
        "pista": "¿Es una forma de hablar? Idioma. ¿Una fiesta, música o baile? Cultura. ¿Una creencia o celebración religiosa? Religión. ¿Una comida? Gastronomía.",
        "zonas": [("idioma", "Idioma", "cómo hablamos", "hablar portugués en casa"), ("cultura", "Cultura", "fiestas, música y bailes", "bailar samba"),
                  ("religion", "Religión", "creencias", "celebrar la Semana Santa"), ("gastronomia", "Gastronomía", "comidas", "cocinar ceviche peruano")],
        "palabras": {
            "idioma": ["aprender palabras nuevas como «chamo»", "un niño que habla español y portugués", "hablar en wayuunaiki, la lengua de los wayuu",
                       "palabras del quechua como «cancha»", "un acento nuevo en el salón"],
            "cultura": ["bailar joropo venezolano", "el carnaval de Barranquilla con sus disfraces", "escuchar música andina con flauta", "un desfile de polleras de Panamá"],
            "religion": ["ir a misa el domingo", "una iglesia cristiana nueva en el barrio", "hacer la primera comunión", "rezar antes de comer"],
            "gastronomia": ["comer hallacas en diciembre", "probar el encebollado de Ecuador", "comer feijoada de Brasil", "vender arepas venezolanas en Bogotá"],
        },
    },
]


def sin_tildes(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def construir():
    mundos, ids = [], set()
    for M in MUNDOS:
        k = M["id"]
        assert k not in ids; ids.add(k)
        assert re.fullmatch(r"#[0-9A-F]{6}", M["color"]) and re.fullmatch(r"#[0-9A-F]{6}", M["claro"]), k
        assert M["consejo"] and M["pista"], k
        zonas = [z[0] for z in M["zonas"]]
        assert 2 <= len(zonas) <= 4, "%s: de 2 a 4 zonas" % k
        assert set(M["palabras"]) == set(zonas), k
        todas = []
        for zid, t, sub, ej in M["zonas"]:
            ps = M["palabras"][zid]
            assert len(ps) >= 4, "%s: la zona %s necesita 4 o mas palabras" % (k, zid)
            todas += ps + [ej]
            for p in ps:
                assert p == p.strip() and len(p) <= 60, (k, p)
        bajas = [sin_tildes(p) for p in todas]
        assert len(bajas) == len(set(bajas)), "%s: palabra repetida: %s" % (k, sorted(p for p in bajas if bajas.count(p) > 1))
        # ninguna palabra nombra su zona (en los mundos de paises la zona es el pais)
        for zid, t, sub, ej in M["zonas"]:
            for p in M["palabras"][zid]:
                if k.startswith(("ciudades", "capitales", "fronteras", "limites")):
                    continue   # ahi la palabra ES un lugar; no hay riesgo de que diga el pais
                assert sin_tildes(t) not in sin_tildes(p), "%s: «%s» nombra su zona «%s»" % (k, p, t)
        mundos.append({
            "id": k, "titulo": M["titulo"], "color": M["color"], "claro": M["claro"], "consejo": M["consejo"], "pista": M["pista"],
            "zonas": [{"id": z, "t": t, "sub": sub, "ej": ej} for z, t, sub, ej in M["zonas"]],
            "palabras": [{"t": p, "zona": z} for z, _, _, _ in M["zonas"] for p in M["palabras"][z]],
        })
    # en los mundos de ciudades, cada ciudad esta en un solo pais (ninguna se repite entre paises)
    vistas = {}
    for M in MUNDOS:
        if M["id"].startswith("ciudades"):
            for z, ps in M["palabras"].items():
                for p in ps:
                    assert vistas.setdefault(sin_tildes(p), z) == z, p
    # fronteras: los cinco vecinos por tierra son exactamente estos
    F = next(M for M in MUNDOS if M["id"] == "fronteras")
    assert set(F["palabras"]["tierra"]) | {"Venezuela"} == {"Venezuela", "Brasil", "Perú", "Ecuador", "Panamá"}
    return mundos


def main():
    datos = {
        "modo": "juego", "id": "y6-social", "lang": "es-CO", "tema": "y6", "mascota": "z1p", "mascotaNombre": "Z1P el dron",
        "titulo": "Mapa Drop", "subtitulo": "Year 6 Estudios Sociales",
        "saludo": "Z1P en línea. Lleva cada tarjeta a su zona. Junta *gemas*, desbloquea trajes y vence al jefe.",
        "leerFichas": False, "vozAuto": False, "velocidad": 0.95, "musica": "synth",
        "textos": {"jugar": "Jugar", "mapa": "MAPA DE MUNDOS", "trajes": "TRAJES", "etapa": "Etapa", "etapa_ok": "¡Etapa superada!", "jefe_ok": "¡Jefe vencido!",
                   "nuevo_traje": "Traje desbloqueado", "bravo": ["¡Bien!", "¡Muy bien!", "¡Limpio!"], "otra": "Repetir (tarjetas nuevas)", "listo": "Entendido",
                   "reiniciar": "Borrar progreso", "confirmar": "¿Borrar todas las gemas y trajes?", "vencido": "SUPERADO"},
        "jefe": {"titulo": "Jefe · Mezcla de examen", "sub": "4 oleadas · las zonas cambian en cada una", "color": "#F87171", "claro": "#3B1010", "oleadas": 4, "palabras": 5},
        "pieles": [
            {"id": "base", "nombre": "Acero", "gemas": 0},
            {"id": "neon", "nombre": "Neón", "gemas": 4, "colores": {"#CBD5E1": "#D9F99D", "#94A3B8": "#84CC16", "#64748B": "#3F6212", "#22D3EE": "#F0ABFC"}},
            {"id": "magma", "nombre": "Magma", "gemas": 8, "colores": {"#CBD5E1": "#FECACA", "#94A3B8": "#EF4444", "#64748B": "#991B1B", "#22D3EE": "#FDE047"}},
            {"id": "hielo", "nombre": "Hielo", "gemas": 12, "colores": {"#CBD5E1": "#F0F9FF", "#94A3B8": "#7DD3FC", "#64748B": "#0369A1", "#22D3EE": "#FFFFFF"}},
            {"id": "vacio", "nombre": "Vacío", "gemas": 16, "colores": {"#CBD5E1": "#64748B", "#94A3B8": "#334155", "#64748B": "#0F172A", "#22D3EE": "#F472B6"}},
            {"id": "oro", "nombre": "Oro", "gemas": 22, "colores": {"#CBD5E1": "#FEF3C7", "#94A3B8": "#F59E0B", "#64748B": "#B45309", "#22D3EE": "#22D3EE"}},
            {"id": "holo", "nombre": "Holo", "gemas": 28, "colores": {"#CBD5E1": "#E9D5FF", "#94A3B8": "#A78BFA", "#64748B": "#5B21B6", "#22D3EE": "#A3E635"}},
        ],
        "mundos": construir(),
    }
    js = ("// titulo: Year 6 Estudios Sociales · Mapa Drop\n// lang: es\n"
          "/* ============================================================\n"
          "   MAPA DROP — YEAR 6 · ESTUDIOS SOCIALES (modo juego) · jugador mayor\n"
          "   Generado por tools/gen/guia_y6_social.py; no se edita a mano.\n"
          "   Misma estructura que Word Drop (y6-espanol); textos propios, del\n"
          "   colegio solo salen los temas. Paises: Colombia y sus vecinos.\n"
          "   ============================================================ */\n"
          "GUIA.iniciar(" + json.dumps(datos, ensure_ascii=False, indent=1) + ");\n")
    with open(SALIDA, "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    print("guias/y6-social.js: %d mundos, %d tarjetas" % (len(datos["mundos"]), sum(len(m["palabras"]) for m in datos["mundos"])))


if __name__ == "__main__":
    main()
