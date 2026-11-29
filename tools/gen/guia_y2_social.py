#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GUIA_Y2_SOCIAL — «Social Studies with Pip», Y2 Social Studies para APRENDER
(pedida por Rafael el 29 nov 2026 para el examen del dia siguiente).
Escribe guias/y2-social.js y le dice a tools/gen/iconos_twemoji.py que dibujos
incrustar.

Usa el modo «leccion» de Learn with Pip (mira, yo lo hago, juntos, tu solo y
lo que aprendi) con la mecanica de casas y el «codigo libre»: las casas no son
preguntas Wh sino palabras del tema (hot, cold, Caribbean, THEN...).

Del material del colegio solo salen los temas y las palabras clave de cada uno
(Weather; Colombian Natural Regions; Past and present; Our community; Toys,
objects and transport: then and now). Los ejemplos, textos y dibujos son
propios: nada se copia de la hoja de practica.

Reglas (se validan con assert):
- Cada ejemplo va a UNA sola casa de su leccion, sin ambiguedad para un niño
  de 6 a 7 años (p. ej. en la leccion de regiones nunca hay dos regiones con
  costa que compartan un mismo tipo de ejemplo).
- 2 ejemplos en yo, 4 o mas en juntos, 6 o mas en tu solo, con 2 o mas por casa
  en tu solo y ningun dibujo repetido dentro de la leccion.
- El texto en ingles de un ejemplo no nombra su casa (no regala la respuesta).
- En las lineas en español, lo que va en ingles va entre «» (lo dice la voz
  inglesa).

Uso:  python3 tools/gen/guia_y2_social.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SALIDA = os.path.join(ROOT, "guias", "y2-social.js")

# Casas: id -> nombre en ingles (t), traduccion (es), dibujo de la casa (ico),
# color (contraste AA con texto blanco), lo que agrupa (pide), regla en español
# y frase modelo en ingles (q) con la que Pip dice cada ejemplo.
CODIGO = {
    # Weather
    "hot":    {"t": "hot",    "es": "calor",    "ico": "hot",   "color": "#B91C1C", "pide": "hace calor",
               "regla": "Cuando hace calor y sudamos, decimos «hot».", "q": "It is hot."},
    "cold":   {"t": "cold",   "es": "frío",     "ico": "cold",  "color": "#1D4ED8", "pide": "hace frío",
               "regla": "Cuando hace frío y nos abrigamos, decimos «cold».", "q": "It is cold."},
    "mild":   {"t": "mild",   "es": "templado", "ico": "mild",  "color": "#15803D", "pide": "ni calor ni frío",
               "regla": "Cuando no hace calor ni frío, decimos «mild».", "q": "It is mild."},
    "sunny":  {"t": "sunny",  "es": "soleado",  "ico": "sunny",   "color": "#A16207", "pide": "hay sol",
               "regla": "Cuando brilla el sol, decimos «sunny».", "q": "It is sunny."},
    "rainy":  {"t": "rainy",  "es": "lluvioso", "ico": "rain",   "color": "#1D4ED8", "pide": "llueve",
               "regla": "Cuando llueve, decimos «rainy».", "q": "It is rainy."},
    "windy":  {"t": "windy",  "es": "con viento", "ico": "windy", "color": "#0F766E", "pide": "hace viento",
               "regla": "Cuando sopla el viento, decimos «windy».", "q": "It is windy."},
    "cloudy": {"t": "cloudy", "es": "nublado",  "ico": "cloud",   "color": "#475569", "pide": "hay nubes",
               "regla": "Cuando las nubes tapan el sol, decimos «cloudy».", "q": "It is cloudy."},
    # Colombian Natural Regions (el dibujo de la casa es el mapa con la region resaltada)
    "caribe":    {"t": "Caribbean", "es": "región Caribe",     "ico": "map_caribe",    "color": "#A16207", "pide": "arriba, junto al mar Caribe",
                  "regla": "La región Caribe está arriba, en el norte, junto al mar Caribe. Hace calor y tiene playas y un desierto.",
                  "q": "This is the Caribbean region."},
    "andina":    {"t": "Andean",    "es": "región Andina",     "ico": "map_andina",    "color": "#B91C1C", "pide": "en las montañas",
                  "regla": "La región Andina está en el centro, en las montañas. En lo alto de las montañas hace frío.",
                  "q": "This is the Andean region."},
    "pacifico":  {"t": "Pacific",   "es": "región Pacífica",   "ico": "map_pacifico",  "color": "#6D28D9", "pide": "a la izquierda, junto al océano Pacífico",
                  "regla": "La región Pacífica está a la izquierda, en el oeste, junto al océano Pacífico. Llueve muchísimo y llegan ballenas.",
                  "q": "This is the Pacific region."},
    "orinoquia": {"t": "Orinoquía", "es": "región Orinoquía",  "ico": "map_orinoquia", "color": "#C2410C", "pide": "en los llanos",
                  "regla": "La Orinoquía está a la derecha, en los llanos: tierras planas con vacas, caballos y llaneros.",
                  "q": "This is the Orinoquía region."},
    "amazonia":  {"t": "Amazon",    "es": "región Amazonía",   "ico": "map_amazonia",  "color": "#15803D", "pide": "abajo, en la selva",
                  "regla": "La Amazonía está abajo, en el sur. Es una selva enorme con un río gigante.",
                  "q": "This is the Amazon region."},
    "insular":   {"t": "Insular",   "es": "región Insular",    "ico": "map_insular",   "color": "#0E7490", "pide": "las islas",
                  "regla": "La región Insular son las islas de Colombia, rodeadas de mar, como San Andrés.",
                  "q": "This is the Insular region."},
    # Past and present / then and now
    "then": {"t": "THEN", "es": "antes, hace mucho tiempo", "ico": "then", "color": "#92400E", "pide": "hace mucho tiempo",
             "regla": "«THEN» quiere decir antes, hace mucho tiempo: el pasado, «the past».", "q": "This is from long ago."},
    "now":  {"t": "NOW",  "es": "ahora", "ico": "now", "color": "#1D4ED8", "pide": "hoy",
             "regla": "«NOW» quiere decir ahora, hoy: el presente, «the present».", "q": "This is from today."},
    # Our community
    "home":   {"t": "home",   "es": "la casa",   "ico": "home",    "color": "#B45309", "pide": "con la familia",
               "regla": "En casa, «home», vivimos con nuestra familia.", "q": "We do this at home."},
    "school": {"t": "school", "es": "el colegio", "ico": "escuela", "color": "#1D4ED8", "pide": "para aprender",
               "regla": "En el colegio, «school», aprendemos con el profesor o la profesora y con los amigos.", "q": "We do this at school."},
    "park":   {"t": "park",   "es": "el parque", "ico": "park",    "color": "#15803D", "pide": "para jugar afuera",
               "regla": "En el parque, «park», jugamos afuera.", "q": "We do this at the park."},
}

# Ejemplo: (texto en ingles, dibujo, casa[, nota en español que Pip dice en vez del «por» de la casa])
LECCIONES = [
    {
        "id": "hot-cold-mild", "unidad": "weather", "titulo": "Calor, frío o templado", "en": "Hot, cold or mild", "calco": "thermo",
        "escena": "plaza", "zonas": ["hot", "cold", "mild"],
        "por": {"hot": "Hace calor.", "cold": "Hace frío.", "mild": "No hace calor ni frío. Está templado."},
        "piensa": "Piensa. ¿Hace calor, hace frío o no hace ni calor ni frío?",
        "mira": [
            {"es": "Hoy vas a aprender a decir en inglés si hace calor o frío."},
            {"es": "«Hot» quiere decir que hace calor. El sol quema y sudamos.", "zona": "hot"},
            {"en": "It is hot at the pool.", "ico": "swim", "zona": "hot"},
            {"es": "«Cold» quiere decir que hace frío: en la nieve o en lo alto de las montañas. Nos abrigamos.", "zona": "cold"},
            {"en": "It is cold in the snow.", "ico": "snowman", "zona": "cold"},
            {"es": "«Mild» quiere decir templado: no hace calor ni frío. Es un día agradable.", "zona": "mild"},
            {"en": "It is mild in spring.", "ico": "mild", "zona": "mild"},
            {"es": "Recuerda. Calor, «hot». Frío, «cold». Ni calor ni frío, «mild»."},
        ],
        "yo": [("a day at the beach", "beach", "hot"), ("a snowy mountain", "peak", "cold")],
        "juntos": [("some sun and some clouds", "suncloud", "mild", "Hay un poco de sol y un poco de nubes. No hace calor ni frío."),
                   ("a dry desert", "desert", "hot"), ("penguins on the ice", "penguin", "cold"),
                   ("leaves fall in autumn", "autumn", "mild", "En otoño caen las hojas. No hace calor ni frío.")],
        "tu": [("an ice cream melts", "melting", "hot", "El helado se derrite porque hace calor."),
               ("snow falls from the sky", "snowing", "cold", "Cae nieve. Hace frío."),
               ("a spring day with flowers", "flowers", "mild", "Un día de primavera con flores: no hace calor ni frío."),
               ("we swim in the sea", "swim", "hot", "Nos bañamos en el mar porque hace calor."),
               ("snowflakes", "winter", "cold", "Los copos de nieve caen cuando hace frío."),
               ("not too hot, not too cold", "bike", "mild", "Ni mucho calor ni mucho frío: un día agradable para montar en bici.")],
        "resumen": {"hot": [("a dry desert", "desert"), ("a day at the beach", "beach")],
                    "cold": [("a snowy mountain", "peak"), ("penguins on the ice", "penguin")],
                    "mild": [("some sun and some clouds", "suncloud"), ("leaves fall in autumn", "autumn")]},
    },
    {
        "id": "weather-words", "unidad": "weather", "titulo": "Sol, lluvia, viento o nubes", "en": "Sunny, rainy, windy or cloudy", "calco": "rainbow",
        "escena": "plaza", "zonas": ["sunny", "rainy", "windy", "cloudy"],
        "por": {"sunny": "Brilla el sol.", "rainy": "Está lloviendo.", "windy": "Sopla el viento.", "cloudy": "Las nubes tapan el sol."},
        "piensa": "Piensa. ¿Hay sol, lluvia, viento o nubes?",
        "mira": [
            {"es": "Hoy vas a aprender cuatro palabras para el tiempo que hace afuera."},
            {"es": "«Sunny»: brilla el sol.", "zona": "sunny"},
            {"en": "It is sunny.", "ico": "sunny", "zona": "sunny"},
            {"es": "«Rainy»: está lloviendo.", "zona": "rainy"},
            {"en": "It is rainy.", "ico": "rain", "zona": "rainy"},
            {"es": "«Windy»: sopla el viento.", "zona": "windy"},
            {"en": "It is windy.", "ico": "windy", "zona": "windy"},
            {"es": "«Cloudy»: hay muchas nubes.", "zona": "cloudy"},
            {"en": "It is cloudy.", "ico": "cloud", "zona": "cloudy"},
            {"es": "Recuerda. Sol, «sunny». Lluvia, «rainy». Viento, «windy». Nubes, «cloudy»."},
        ],
        "yo": [("we wear sunglasses", "sunglasses", "sunny", "Usamos gafas de sol cuando brilla el sol."),
               ("we need an umbrella", "raining", "rainy", "Necesitamos una sombrilla cuando llueve.")],
        "juntos": [("a kite flies high", "kite", "windy", "La cometa vuela alto porque sopla el viento."),
                   ("the sun hides behind the clouds", "cloudsun", "cloudy"),
                   ("a big bright sun", "sunface", "sunny"),
                   ("a storm with lots of rain", "storm", "rainy")],
        "tu": [("leaves blow away", "leaves", "windy", "El viento se lleva las hojas."),
               ("grey clouds all over the sky", "clouds", "cloudy"),
               ("we go to the beach in the sun", "beach", "sunny", "Brilla el sol y vamos a la playa."),
               ("drops of water fall from the sky", "drops", "rainy", "Caen gotas de agua del cielo: está lloviendo."),
               ("a flag flaps in the wind", "flag", "windy", "La bandera se mueve porque sopla el viento."),
               ("we wear a sun hat", "sunhat", "sunny", "Usamos sombrero para el sol cuando brilla el sol.")],
        "resumen": {"sunny": [("we wear sunglasses", "sunglasses")], "rainy": [("we need an umbrella", "raining")],
                    "windy": [("a kite flies high", "kite")], "cloudy": [("the sun hides behind the clouds", "cloudsun")]},
    },
    {
        "id": "clothes", "unidad": "weather", "titulo": "La ropa para el calor y el frío", "en": "Clothes for hot and cold days", "calco": "scarf",
        "escena": "barrio", "zonas": ["hot", "cold"],
        "por": {"hot": "Lo usamos cuando hace calor.", "cold": "Lo usamos cuando hace frío."},
        "piensa": "Piensa. ¿Lo usamos cuando hace calor o cuando hace frío?",
        "mira": [
            {"es": "Hoy vas a aprender qué ropa usamos con calor y con frío."},
            {"es": "Cuando hace calor, «hot», usamos ropa fresca.", "zona": "hot"},
            {"en": "On a hot day we wear shorts.", "ico": "shorts", "zona": "hot"},
            {"es": "Cuando hace frío, «cold», nos abrigamos.", "zona": "cold"},
            {"en": "On a cold day we wear a coat.", "ico": "coat", "zona": "cold"},
            {"es": "Recuerda. Con calor, ropa fresca. Con frío, ropa abrigada."},
        ],
        "yo": [("we wear flip-flops", "flipflops", "hot"), ("we wear a scarf", "scarf", "cold")],
        "juntos": [("we wear a T-shirt", "tshirt", "hot"), ("we wear gloves", "glove", "cold"),
                   ("we wear a sun hat", "sunhat", "hot"), ("we wear a woolly hat", "woollyhat", "cold")],
        "tu": [("we wear a swimsuit", "swimsuit", "hot"), ("we wear warm boots", "boots", "cold"),
               ("we wear sunglasses", "darkglasses", "hot"), ("we wear warm socks", "socks", "cold"),
               ("we eat an ice cream", "melting", "hot", "Comemos helado cuando hace calor."),
               ("we build a snowman", "snowman", "cold", "Hacemos un muñeco de nieve cuando hace frío.")],
        "resumen": {"hot": [("we wear shorts", "shorts"), ("we wear flip-flops", "flipflops")],
                    "cold": [("we wear a coat", "coat"), ("we wear a scarf", "scarf")]},
    },
    {
        # Una sola region con costa por leccion: Caribe aqui; Pacifica e Insular en la otra,
        # con ejemplos que no se cruzan (ballena y lluvia en el Pacifico; isla, coco y peces de colores en Insular).
        "id": "regions-1", "unidad": "regions", "icoGrande": True, "titulo": "Caribe, Andina y Amazonía", "en": "Caribbean, Andean and Amazon", "calco": "flamingo",
        "escena": "habitat", "zonas": ["caribe", "andina", "amazonia"],
        "por": {"caribe": "Es de la región Caribe, en el norte, junto al mar.", "andina": "Es de la región Andina, en las montañas.",
                "amazonia": "Es de la Amazonía, la gran selva del sur."},
        "piensa": "Piensa. ¿Es del mar del norte, de las montañas o de la selva?",
        "mira": [
            {"es": "Colombia tiene seis regiones naturales. Mira el mapa.", "ico": "mapa"},
            {"es": "Hoy aprendes tres. Arriba, junto al mar Caribe, está la región Caribe: «Caribbean».", "zona": "caribe"},
            {"en": "The Caribbean region has hot beaches.", "ico": "map_caribe", "zona": "caribe"},
            {"es": "En el centro, en las montañas, está la región Andina: «Andean».", "zona": "andina"},
            {"en": "The Andean region has high mountains.", "ico": "map_andina", "zona": "andina"},
            {"es": "Abajo, en el sur, está la selva de la Amazonía: «Amazon».", "zona": "amazonia"},
            {"en": "The Amazon region has a big rainforest.", "ico": "map_amazonia", "zona": "amazonia"},
            {"es": "Recuerda. Mar y playa del norte, «Caribbean». Montañas, «Andean». Selva, «Amazon»."},
        ],
        "yo": [("a hot sunny beach", "beach", "caribe"), ("high mountains with snow", "peak", "andina")],
        "juntos": [("monkeys in the rainforest", "monkey", "amazonia"), ("pink flamingos", "flamingo", "caribe", "Los flamencos rosados viven en La Guajira, en la región Caribe."),
                   ("coffee from the mountains", "coffee", "andina", "El café crece en las montañas de la región Andina."),
                   ("a canoe on a very big river", "canoe", "amazonia", "En la selva se viaja en canoa por el río Amazonas.")],
        "tu": [("a desert by the sea", "desert", "caribe", "El desierto de La Guajira está en la región Caribe."),
               ("people wear a coat because it is cold", "coat", "andina", "En lo alto de las montañas hace frío: es la región Andina."),
               ("a sloth in a tall tree", "sloth", "amazonia", "El perezoso vive en los árboles de la selva amazónica."),
               ("an old castle by the sea", "castle", "caribe", "En Cartagena, junto al mar Caribe, hay un castillo antiguo."),
               ("a big city in the mountains", "city", "andina", "Bogotá es una ciudad grande en las montañas: región Andina."),
               ("very tall trees in the rainforest", "tree", "amazonia", "La selva tiene árboles altísimos: es la Amazonía.")],
        "resumen": {"caribe": [("a hot sunny beach", "beach"), ("pink flamingos", "flamingo")],
                    "andina": [("high mountains with snow", "peak"), ("coffee from the mountains", "coffee")],
                    "amazonia": [("monkeys in the rainforest", "monkey"), ("a canoe on a very big river", "canoe")]},
    },
    {
        "id": "regions-2", "unidad": "regions", "icoGrande": True, "titulo": "Pacífica, Orinoquía e Insular", "en": "Pacific, Orinoquía and Insular", "calco": "whale",
        "escena": "habitat", "zonas": ["pacifico", "orinoquia", "insular"],
        "por": {"pacifico": "Es de la región Pacífica, junto al océano Pacífico, donde llueve mucho.",
                "orinoquia": "Es de la Orinoquía, los llanos: tierras planas.", "insular": "Es de la región Insular: las islas."},
        "piensa": "Piensa. ¿Es del océano Pacífico, de los llanos o de las islas?",
        "mira": [
            {"es": "Ahora aprendes las otras tres regiones.", "ico": "mapa"},
            {"es": "A la izquierda, junto al océano Pacífico, está la región Pacífica: «Pacific».", "zona": "pacifico"},
            {"en": "Whales swim in the Pacific Ocean.", "ico": "map_pacifico", "zona": "pacifico"},
            {"es": "A la derecha están los llanos, tierras planas: la Orinoquía.", "zona": "orinoquia"},
            {"en": "The Orinoquía region has flat plains.", "ico": "map_orinoquia", "zona": "orinoquia"},
            {"es": "Las islas, como San Andrés, son la región Insular: «Insular».", "zona": "insular"},
            {"en": "The Insular region is the islands.", "ico": "map_insular", "zona": "insular"},
            {"es": "Recuerda. Ballenas y mucha lluvia, «Pacific». Llanos con vacas, Orinoquía. Islas, «Insular»."},
        ],
        "yo": [("a whale in the ocean", "whale", "pacifico"), ("cows on flat plains", "cow", "orinoquia")],
        "juntos": [("a small island in the sea", "island", "insular"), ("it rains almost every day", "rain", "pacifico", "En la región Pacífica llueve casi todos los días."),
                   ("a cowboy called a llanero", "cowboy", "orinoquia", "El llanero es el vaquero de los llanos."),
                   ("coconuts on an island", "coconut", "insular")],
        "tu": [("tiny frogs in a rainy jungle", "frog", "pacifico", "En la selva lluviosa del Pacífico viven ranitas de colores."),
               ("people ride horses on the plains", "horse", "orinoquia", "En los llanos la gente monta a caballo."),
               ("the sea of seven colours", "tropicalfish", "insular", "El mar de San Andrés tiene muchos colores azules: es la región Insular."),
               ("marimba and drum music", "drum", "pacifico", "La marimba y los tambores son la música del Pacífico."),
               ("a big crocodile in a river on the plains", "crocodile", "orinoquia", "El caimán vive en los ríos de los llanos."),
               ("shells on the sand of an island", "shell", "insular", "Conchas en la arena de una isla: región Insular.")],
        "resumen": {"pacifico": [("a whale in the ocean", "whale"), ("it rains almost every day", "rain")],
                    "orinoquia": [("cows on flat plains", "cow"), ("a cowboy called a llanero", "cowboy")],
                    "insular": [("a small island in the sea", "island"), ("coconuts on an island", "coconut")]},
    },
    {
        "id": "then-now-1", "unidad": "past", "titulo": "Antes y ahora", "en": "Then and now", "calco": "steamtrain",
        "escena": "calle", "zonas": ["then", "now"],
        "por": {"then": "Es de hace mucho tiempo.", "now": "Lo usamos hoy."},
        "piensa": "Piensa. ¿Es de hace mucho tiempo o de hoy?",
        "mira": [
            {"es": "«The past», el pasado, es hace mucho tiempo: «long ago». Lo decimos «THEN».", "zona": "then"},
            {"es": "«The present», el presente, es ahora: «now». Lo decimos «NOW».", "zona": "now"},
            {"en": "Long ago, people travelled on a horse.", "ico": "horse"},
            {"es": "Después llegó el tren de vapor.", "ico": "steamtrain"},
            {"en": "Now, we travel by aeroplane.", "ico": "plane"},
            {"es": "Del más viejo al más nuevo: primero el caballo, después el tren de vapor y ahora el avión."},
            {"en": "First the horse, then the steam train, now the aeroplane."},
            {"es": "Lo viejo, «old», es del pasado. Lo nuevo, «new», es de ahora."},
            {"es": "Recuerda. Hace mucho tiempo, «THEN». Hoy, «NOW»."},
        ],
        "yo": [("a candle to light the house", "candle", "then", "Hace mucho tiempo no había luz eléctrica: se usaban velas."),
               ("an electric light bulb", "light", "now", "Hoy prendemos un bombillo eléctrico.")],
        "juntos": [("a sailing boat to cross the sea", "sailboat", "then", "Hace mucho tiempo se cruzaba el mar en barcos de vela."),
                   ("a bullet train", "bullettrain", "now", "El tren bala es un tren muy rápido de hoy."),
                   ("a big, boxy old TV", "oldtv", "then"), ("a flat TV", "flattv", "now")],
        "tu": [("marbles", "marbles", "then", "Hace mucho tiempo los niños jugaban con canicas."),
               ("a robot toy", "robot", "now", "El robot de juguete es de hoy."),
               ("a steam train", "steamtrain", "then", "El tren de vapor es de hace mucho tiempo."),
               ("a car", "car", "now"),
               ("an old photo of Grandpa as a boy", "oldphoto", "then", "Es una foto vieja: el abuelo era niño hace mucho tiempo."),
               ("we take a photo with a phone", "mobile", "now", "Hoy tomamos fotos con el teléfono."),
               ("people rode a horse to travel", "horse", "then", "Hace mucho tiempo la gente viajaba a caballo."),
               ("an aeroplane in the sky", "plane", "now", "Hoy viajamos en avión.")],
        "resumen": {"then": [("a horse", "horse"), ("a steam train", "steamtrain"), ("a candle", "candle")],
                    "now": [("an aeroplane", "plane"), ("a bullet train", "bullettrain"), ("an electric light bulb", "light")]},
    },
    {
        "id": "then-now-2", "unidad": "past", "titulo": "Juguetes y objetos de antes y de ahora", "en": "Toys and objects: then and now", "calco": "spintop",
        "escena": "calle", "zonas": ["then", "now"],
        "por": {"then": "Es de hace mucho tiempo.", "now": "Lo usamos hoy."},
        "piensa": "Piensa. ¿Lo usaban los abuelos cuando eran niños, o lo usamos hoy?",
        "mira": [
            {"es": "Los abuelos jugaban y vivían distinto. Vamos a comparar."},
            {"es": "Hace mucho tiempo, «THEN», los niños jugaban con un trompo.", "zona": "then"},
            {"en": "Long ago, children played with a spinning top.", "ico": "spintop"},
            {"es": "Hoy, «NOW», muchos niños juegan videojuegos.", "zona": "now"},
            {"en": "Now, children play video games.", "ico": "videogame"},
            {"es": "Recuerda. Lo de los abuelos, «THEN». Lo de hoy, «NOW»."},
        ],
        "yo": [("an old telephone", "oldphone", "then", "Este teléfono viejo tenía cable y una rueda para marcar."),
               ("a mobile phone", "mobile", "now", "Hoy llevamos el teléfono en el bolsillo.")],
        "juntos": [("an old radio", "radio", "then"), ("a laptop", "laptop", "now"),
                   ("a feather pen with ink", "quill", "then", "Hace mucho tiempo se escribía con una pluma y tinta."),
                   ("a helicopter", "helicopter", "now")],
        "tu": [("an oil lamp", "oillamp", "then", "Hace mucho tiempo se alumbraba con lámparas de aceite."),
               ("a bus", "bus", "now"),
               ("a horse and cart", "horse", "then", "Hace mucho tiempo se viajaba en una carreta tirada por un caballo."),
               ("a motorbike", "motorbike", "now"),
               ("marbles and a spinning top", "marbles", "then", "Las canicas y el trompo eran juguetes de los abuelos."),
               ("a video game", "videogame", "now", "Los videojuegos son de hoy.")],
        "resumen": {"then": [("a spinning top", "spintop"), ("an old telephone", "oldphone")],
                    "now": [("a video game", "videogame"), ("a mobile phone", "mobile")]},
    },
    {
        "id": "community", "unidad": "community", "titulo": "Nuestra comunidad", "en": "Our community", "calco": "home",
        "escena": "barrio", "zonas": ["home", "school", "park"],
        "por": {"home": "Lo hacemos en casa, con la familia.", "school": "Lo hacemos en el colegio.", "park": "Lo hacemos en el parque."},
        "piensa": "Piensa. ¿Lo hacemos en casa, en el colegio o en el parque?",
        "mira": [
            {"es": "Una comunidad, «community», es el grupo de personas y lugares donde vivimos."},
            {"es": "«I belong» quiere decir: soy parte de ese grupo. Pertenezco a mi familia, a mi colegio, a mi iglesia o a mi club.", "ico": "church"},
            {"en": "I belong to my family, my school, my church and my club."},
            {"es": "Hoy vas a ver tres lugares de tu comunidad."},
            {"es": "La casa: «home».", "zona": "home"},
            {"es": "El colegio: «school».", "zona": "school"},
            {"es": "El parque: «park».", "zona": "park"},
            {"es": "Recuerda. Familia, «home». Aprender, «school». Jugar afuera, «park»."},
        ],
        "yo": [("we sleep in our bed", "bed", "home"), ("we learn with our teacher", "teacher", "school")],
        "juntos": [("we go down the slide", "slide", "park"), ("we take a bath", "bath", "home"),
                   ("we read our books in class", "books", "school"), ("we have a picnic on the grass", "picnic", "park")],
        "tu": [("we eat dinner with our family", "plate", "home"), ("we count with an abacus", "abacus", "school"),
               ("we fly a kite outside", "kite", "park"), ("we rest on the sofa", "sofa", "home"),
               ("we write in our notebook in class", "pencil", "school"), ("we feed the ducks at the pond", "duck", "park")],
        "resumen": {"home": [("we sleep in our bed", "bed")], "school": [("we learn with our teacher", "teacher")],
                    "park": [("we go down the slide", "slide")]},
    },
]

UNIDADES = [
    {"id": "weather", "titulo": "Weather", "es": "El tiempo"},
    {"id": "regions", "titulo": "Colombian Natural Regions", "es": "Regiones naturales de Colombia"},
    {"id": "past", "titulo": "Past and present: then and now", "es": "Antes y ahora"},
    {"id": "community", "titulo": "Our community", "es": "Nuestra comunidad"},
]

# palabras que, si salen en el ingles de un ejemplo, regalan su casa
DELATA = {"hot": ["hot"], "cold": ["cold"], "mild": ["mild"], "sunny": ["sunny"], "rainy": ["rainy"], "windy": ["windy"],
          "cloudy": ["cloudy"], "caribe": ["caribbean"], "andina": ["andean", "andes"], "pacifico": ["pacific"],
          "orinoquia": ["orinoquía", "orinoquia", "orinoco"], "amazonia": ["amazon"], "insular": ["insular"],
          "then": ["then", "long ago"], "now": ["now", "today"], "home": ["home"], "school": ["school"], "park": ["park"]}


def item(t):
    texto, ico, zona = t[:3]
    d = {"en": texto, "ico": ico, "zona": zona}
    if len(t) > 3:
        d["nota"] = t[3]
    return d


def banco():
    import iconos_twemoji as IT
    codigo = dict(IT.ICONOS)
    codigo.update({c: v[0] + "+" + c for c, v in IT.COMPUESTOS.items()})
    codigo.update({c: v[0] + "-" + c for c, v in IT.MODIFICADOS.items()})
    codigo.update({c: v[0] + "~" + c for c, v in IT.RECOLOR.items()})
    codigo.update({c: "propio:" + c for c in IT.PROPIOS})
    return codigo


def construir():
    codigo = banco()
    for z, c in CODIGO.items():
        assert set(c) == {"t", "es", "ico", "color", "pide", "regla", "q"}, z
        assert re.fullmatch(r"#[0-9A-F]{6}", c["color"]) and c["ico"] in codigo, z
        assert c["q"][0].isupper() and c["q"].endswith("."), z
        assert "«" in c["regla"] or z.startswith(("caribe", "andina", "pacifico", "orinoquia", "amazonia", "insular")), z
    usadas = set()
    lecciones = []
    for L in LECCIONES:
        k = L["id"]
        assert set(L["zonas"]) <= set(CODIGO) and 2 <= len(L["zonas"]) <= 4, k
        assert L["unidad"] in {u["id"] for u in UNIDADES}, k
        usadas |= set(L["zonas"])
        items = L["yo"] + L["juntos"] + L["tu"]
        assert len(L["yo"]) == 2 and len(L["juntos"]) >= 4 and len(L["tu"]) >= 6, "%s: 2 en yo, 4+ en juntos y 6+ en tu" % k
        dib = [x[1] for x in items]
        assert len(dib) == len(set(dib)), "%s: un dibujo se repite: %s" % (k, sorted(d for d in dib if dib.count(d) > 1))
        assert len({codigo[d] for d in dib}) == len(dib), "%s: dos claves con el mismo dibujo" % k
        for texto, ico, zona, *nota in items:
            assert zona in L["zonas"], (k, texto)
            assert ico in codigo, "%s: el dibujo %s no esta en el banco" % (k, ico)
            assert ico != CODIGO[zona]["ico"], "%s: «%s» usa el mismo dibujo que su casa" % (k, texto)
            bajo = texto.lower()
            for w in DELATA[zona]:
                assert not re.search(r"\b%s\b" % re.escape(w), bajo), "%s: «%s» nombra su casa (%s)" % (k, texto, w)
            assert texto == texto.strip() and texto[0].islower() or texto.startswith("T"), (k, texto)
            assert len(texto.split()) <= 9, "%s: ejemplo corto: «%s»" % (k, texto)
            if nota:
                assert nota[0].endswith("."), (k, texto)
        for z in L["zonas"]:
            assert sum(1 for x in L["tu"] if x[2] == z) >= 1 and sum(1 for x in L["juntos"] + L["tu"] if x[2] == z) >= 2, "%s: faltan ejemplos de %s" % (k, z)
            assert L["por"].get(z) and L["resumen"].get(z), (k, z)
            for _, i in L["resumen"][z]:
                assert i in codigo, (k, i)
        for m in L["mira"]:
            assert "zona" not in m or m["zona"] in L["zonas"], (k, m)
            assert "ico" not in m or m["ico"] in codigo, (k, m)
            assert ("es" in m) != ("en" in m), (k, m)
        assert L["calco"] in codigo and L.get("piensa"), k
        lecciones.append({
            "id": k, "unidad": L["unidad"], "titulo": L["titulo"], "en": L["en"], "calco": L["calco"], "escena": L["escena"], "icoGrande": bool(L.get("icoGrande")),
            "zonas": L["zonas"], "por": L["por"], "piensa": "Lleva cada dibujo a su casa. " + L["piensa"].replace("Piensa. ", ""), "mira": L["mira"],
            "yo": [item(x) for x in L["yo"]], "juntos": [item(x) for x in L["juntos"]], "tu": [item(x) for x in L["tu"]],
            "resumen": [{"zona": z, "ej": [{"ico": i, "en": t} for t, i in L["resumen"][z]]} for z in L["zonas"]],
        })
    assert usadas == set(CODIGO), "casas sin leccion: %s" % (set(CODIGO) - usadas)
    # las seis regiones salen en las lecciones, con las que tienen costa separadas
    costa = {"caribe", "pacifico", "insular"}
    for L in LECCIONES:
        if L["unidad"] == "regions":
            assert len(costa & set(L["zonas"])) <= 2, L["id"]
    # en los textos en español, lo que va en ingles va entre comillas «»
    for L in LECCIONES:
        for m in L["mira"]:
            if "es" in m:
                for w in ("hot", "cold", "mild", "sunny", "rainy", "windy", "cloudy", "THEN", "NOW", "home", "school", "park"):
                    fuera = re.sub(r"«[^»]*»", "", m["es"])
                    assert not re.search(r"\b%s\b" % w, fuera), "%s: «%s» debe ir entre comillas en «%s»" % (L["id"], w, m["es"])
    return lecciones


def iconos_usados():
    usados = {c["ico"] for c in CODIGO.values()}
    for L in LECCIONES:
        usados.add(L["calco"])
        for paso in ("yo", "juntos", "tu"):
            usados |= {x[1] for x in L[paso]}
        usados |= {m["ico"] for m in L["mira"] if "ico" in m}
        for z in L["resumen"].values():
            usados |= {i for _, i in z}
    return usados


def main():
    datos = {
        "modo": "leccion", "id": "y2-social", "lang": "en-GB", "langExplica": "es-ES", "tema": "y2",
        "mascota": "pip", "mascotaNombre": "Pip", "titulo": "Social Studies with Pip", "subtitulo": "Repasa Social Studies con Pip",
        "saludo": "¡Hola! Soy Pip. Vamos a repasar Social Studies paso a paso. Primero miras, luego lo hacemos juntos y después tú solo.",
        "musica": "alegre", "velocidad": 0.85, "codigoLibre": True, "directo": True,
        "unidades": UNIDADES, "codigo": CODIGO, "lecciones": construir(),
    }
    js = ("// titulo: Social Studies with Pip · Year 2\n// lang: en\n// usa: aldea\n"
          "/* ============================================================\n"
          "   SOCIAL STUDIES WITH PIP — Y2 Social Studies para aprender\n"
          "   (generado por tools/gen/guia_y2_social.py; no se edita a mano).\n"
          "   Pip explica en español; lo que se aprende va en ingles.\n"
          "   ============================================================ */\n"
          "GUIA.iniciar(" + json.dumps(datos, ensure_ascii=False, indent=1) + ");\n")
    with open(SALIDA, "w", encoding="utf-8") as f:
        f.write(js)
    print("guias/y2-social.js: %d lecciones" % len(datos["lecciones"]))


if __name__ == "__main__":
    main()
