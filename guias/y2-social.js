// titulo: Social Studies with Pip · Year 2
// lang: en
// usa: aldea
/* ============================================================
   SOCIAL STUDIES WITH PIP — Y2 Social Studies para aprender
   (generado por tools/gen/guia_y2_social.py; no se edita a mano).
   Pip explica en español; lo que se aprende va en ingles.
   ============================================================ */
GUIA.iniciar({
 "modo": "leccion",
 "id": "y2-social",
 "lang": "en-GB",
 "langExplica": "es-ES",
 "tema": "y2",
 "mascota": "pip",
 "mascotaNombre": "Pip",
 "titulo": "Social Studies with Pip",
 "subtitulo": "Repasa Social Studies con Pip",
 "saludo": "¡Hola! Soy Pip. Vamos a repasar Social Studies paso a paso. Primero miras, luego lo hacemos juntos y después tú solo.",
 "musica": "alegre",
 "velocidad": 0.85,
 "codigoLibre": true,
 "directo": true,
 "unidades": [
  {
   "id": "weather",
   "titulo": "Weather",
   "es": "El tiempo"
  },
  {
   "id": "regions",
   "titulo": "Colombian Natural Regions",
   "es": "Regiones naturales de Colombia"
  },
  {
   "id": "past",
   "titulo": "Past and present: then and now",
   "es": "Antes y ahora"
  },
  {
   "id": "community",
   "titulo": "Our community",
   "es": "Nuestra comunidad"
  }
 ],
 "codigo": {
  "hot": {
   "t": "hot",
   "es": "calor",
   "ico": "hot",
   "color": "#B91C1C",
   "pide": "hace calor",
   "regla": "Cuando hace calor y sudamos, decimos «hot».",
   "q": "It is hot."
  },
  "cold": {
   "t": "cold",
   "es": "frío",
   "ico": "cold",
   "color": "#1D4ED8",
   "pide": "hace frío",
   "regla": "Cuando hace frío y nos abrigamos, decimos «cold».",
   "q": "It is cold."
  },
  "mild": {
   "t": "mild",
   "es": "templado",
   "ico": "mild",
   "color": "#15803D",
   "pide": "ni calor ni frío",
   "regla": "Cuando no hace calor ni frío, decimos «mild».",
   "q": "It is mild."
  },
  "sunny": {
   "t": "sunny",
   "es": "soleado",
   "ico": "sunny",
   "color": "#A16207",
   "pide": "hay sol",
   "regla": "Cuando brilla el sol, decimos «sunny».",
   "q": "It is sunny."
  },
  "rainy": {
   "t": "rainy",
   "es": "lluvioso",
   "ico": "rain",
   "color": "#1D4ED8",
   "pide": "llueve",
   "regla": "Cuando llueve, decimos «rainy».",
   "q": "It is rainy."
  },
  "windy": {
   "t": "windy",
   "es": "con viento",
   "ico": "windy",
   "color": "#0F766E",
   "pide": "hace viento",
   "regla": "Cuando sopla el viento, decimos «windy».",
   "q": "It is windy."
  },
  "cloudy": {
   "t": "cloudy",
   "es": "nublado",
   "ico": "cloud",
   "color": "#475569",
   "pide": "hay nubes",
   "regla": "Cuando las nubes tapan el sol, decimos «cloudy».",
   "q": "It is cloudy."
  },
  "caribe": {
   "t": "Caribbean",
   "es": "región Caribe",
   "ico": "map_caribe",
   "color": "#A16207",
   "pide": "arriba, junto al mar Caribe",
   "regla": "La región Caribe está arriba, en el norte, junto al mar. Tiene playas y hace calor.",
   "q": "This is the Caribbean region."
  },
  "andina": {
   "t": "Andean",
   "es": "región Andina",
   "ico": "map_andina",
   "color": "#B91C1C",
   "pide": "en las montañas",
   "regla": "La región Andina está en el centro, en las montañas. En lo alto de las montañas hace frío.",
   "q": "This is the Andean region."
  },
  "pacifico": {
   "t": "Pacific",
   "es": "región Pacífica",
   "ico": "map_pacifico",
   "color": "#6D28D9",
   "pide": "a la izquierda, junto al océano Pacífico",
   "regla": "La región Pacífica está a la izquierda, junto al océano Pacífico. Llegan ballenas y llueve muchísimo.",
   "q": "This is the Pacific region."
  },
  "orinoquia": {
   "t": "Orinoquía",
   "es": "región Orinoquía",
   "ico": "map_orinoquia",
   "color": "#C2410C",
   "pide": "en los llanos",
   "regla": "La Orinoquía está a la derecha, en los llanos: tierras planas con vacas, caballos y llaneros.",
   "q": "This is the Orinoquía region."
  },
  "amazonia": {
   "t": "Amazon",
   "es": "región Amazonía",
   "ico": "map_amazonia",
   "color": "#15803D",
   "pide": "abajo, en la selva",
   "regla": "La Amazonía está abajo, en el sur. Es una selva enorme con un río gigante.",
   "q": "This is the Amazon region."
  },
  "insular": {
   "t": "Insular",
   "es": "región Insular",
   "ico": "map_insular",
   "color": "#0E7490",
   "pide": "las islas",
   "regla": "La región Insular son las islas de Colombia, rodeadas de mar.",
   "q": "This is the Insular region."
  },
  "then": {
   "t": "THEN",
   "es": "antes, hace mucho tiempo",
   "ico": "then",
   "color": "#92400E",
   "pide": "hace mucho tiempo",
   "regla": "«THEN» quiere decir antes, hace mucho tiempo: el pasado, «the past».",
   "q": "This is from long ago."
  },
  "now": {
   "t": "NOW",
   "es": "ahora",
   "ico": "now",
   "color": "#1D4ED8",
   "pide": "hoy",
   "regla": "«NOW» quiere decir ahora, hoy: el presente, «the present».",
   "q": "This is from today."
  },
  "home": {
   "t": "home",
   "es": "la casa",
   "ico": "home",
   "color": "#B45309",
   "pide": "con la familia",
   "regla": "En casa, «home», vivimos con nuestra familia.",
   "q": "We do this at home."
  },
  "school": {
   "t": "school",
   "es": "el colegio",
   "ico": "escuela",
   "color": "#1D4ED8",
   "pide": "para aprender",
   "regla": "En el colegio, «school», aprendemos con el profesor o la profesora y con los amigos.",
   "q": "We do this at school."
  },
  "park": {
   "t": "park",
   "es": "el parque",
   "ico": "park",
   "color": "#15803D",
   "pide": "para jugar afuera",
   "regla": "En el parque, «park», jugamos afuera.",
   "q": "We do this at the park."
  }
 },
 "lecciones": [
  {
   "id": "hot-cold-mild",
   "unidad": "weather",
   "titulo": "Calor, frío o templado",
   "en": "Hot, cold or mild",
   "calco": "thermo",
   "escena": "plaza",
   "icoGrande": false,
   "zonas": [
    "hot",
    "cold",
    "mild"
   ],
   "por": {
    "hot": "Hace calor.",
    "cold": "Hace frío.",
    "mild": "No hace calor ni frío. Está templado."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Hace calor, hace frío o no hace ni calor ni frío?",
   "mira": [
    {
     "es": "Hoy vas a aprender a decir en inglés si hace calor o frío."
    },
    {
     "es": "«Hot» quiere decir que hace calor. El sol quema y sudamos.",
     "zona": "hot"
    },
    {
     "en": "It is hot at the pool.",
     "ico": "swim",
     "zona": "hot"
    },
    {
     "es": "«Cold» quiere decir que hace frío: en la nieve o en lo alto de las montañas. Nos abrigamos.",
     "zona": "cold"
    },
    {
     "en": "It is cold in the snow.",
     "ico": "snowman",
     "zona": "cold"
    },
    {
     "es": "«Mild» quiere decir templado: no hace calor ni frío. Es un día agradable.",
     "zona": "mild"
    },
    {
     "en": "It is mild in spring.",
     "ico": "mild",
     "zona": "mild"
    },
    {
     "es": "Recuerda. Calor, «hot». Frío, «cold». Ni calor ni frío, «mild»."
    }
   ],
   "yo": [
    {
     "en": "a day at the beach",
     "ico": "beach",
     "zona": "hot"
    },
    {
     "en": "a snowy mountain",
     "ico": "peak",
     "zona": "cold"
    }
   ],
   "juntos": [
    {
     "en": "some sun and some clouds",
     "ico": "suncloud",
     "zona": "mild",
     "nota": "Hay un poco de sol y un poco de nubes. No hace calor ni frío."
    },
    {
     "en": "a dry desert",
     "ico": "desert",
     "zona": "hot"
    },
    {
     "en": "penguins on the ice",
     "ico": "penguin",
     "zona": "cold"
    },
    {
     "en": "leaves fall in autumn",
     "ico": "autumn",
     "zona": "mild",
     "nota": "En otoño caen las hojas. No hace calor ni frío."
    }
   ],
   "tu": [
    {
     "en": "an ice cream melts",
     "ico": "melting",
     "zona": "hot",
     "nota": "El helado se derrite porque hace calor."
    },
    {
     "en": "snow falls from the sky",
     "ico": "snowing",
     "zona": "cold",
     "nota": "Cae nieve. Hace frío."
    },
    {
     "en": "a spring day with flowers",
     "ico": "flowers",
     "zona": "mild",
     "nota": "Un día de primavera con flores: no hace calor ni frío."
    },
    {
     "en": "we swim in the sea",
     "ico": "swim",
     "zona": "hot",
     "nota": "Nos bañamos en el mar porque hace calor."
    },
    {
     "en": "snowflakes",
     "ico": "winter",
     "zona": "cold",
     "nota": "Los copos de nieve caen cuando hace frío."
    },
    {
     "en": "not too hot, not too cold",
     "ico": "bike",
     "zona": "mild",
     "nota": "Ni mucho calor ni mucho frío: un día agradable para montar en bici."
    }
   ],
   "resumen": [
    {
     "zona": "hot",
     "ej": [
      {
       "ico": "desert",
       "en": "a dry desert"
      },
      {
       "ico": "beach",
       "en": "a day at the beach"
      }
     ]
    },
    {
     "zona": "cold",
     "ej": [
      {
       "ico": "peak",
       "en": "a snowy mountain"
      },
      {
       "ico": "penguin",
       "en": "penguins on the ice"
      }
     ]
    },
    {
     "zona": "mild",
     "ej": [
      {
       "ico": "suncloud",
       "en": "some sun and some clouds"
      },
      {
       "ico": "autumn",
       "en": "leaves fall in autumn"
      }
     ]
    }
   ]
  },
  {
   "id": "weather-words",
   "unidad": "weather",
   "titulo": "Sol, lluvia, viento o nubes",
   "en": "Sunny, rainy, windy or cloudy",
   "calco": "rainbow",
   "escena": "plaza",
   "icoGrande": false,
   "zonas": [
    "sunny",
    "rainy",
    "windy",
    "cloudy"
   ],
   "por": {
    "sunny": "Brilla el sol.",
    "rainy": "Está lloviendo.",
    "windy": "Sopla el viento.",
    "cloudy": "Las nubes tapan el sol."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Hay sol, lluvia, viento o nubes?",
   "mira": [
    {
     "es": "Hoy vas a aprender cuatro palabras para el tiempo que hace afuera."
    },
    {
     "es": "«Sunny»: brilla el sol.",
     "zona": "sunny"
    },
    {
     "en": "It is sunny.",
     "ico": "sunny",
     "zona": "sunny"
    },
    {
     "es": "«Rainy»: está lloviendo.",
     "zona": "rainy"
    },
    {
     "en": "It is rainy.",
     "ico": "rain",
     "zona": "rainy"
    },
    {
     "es": "«Windy»: sopla el viento.",
     "zona": "windy"
    },
    {
     "en": "It is windy.",
     "ico": "windy",
     "zona": "windy"
    },
    {
     "es": "«Cloudy»: hay muchas nubes.",
     "zona": "cloudy"
    },
    {
     "en": "It is cloudy.",
     "ico": "cloud",
     "zona": "cloudy"
    },
    {
     "es": "Recuerda. Sol, «sunny». Lluvia, «rainy». Viento, «windy». Nubes, «cloudy»."
    }
   ],
   "yo": [
    {
     "en": "we wear sunglasses",
     "ico": "sunglasses",
     "zona": "sunny",
     "nota": "Usamos gafas de sol cuando brilla el sol."
    },
    {
     "en": "we need an umbrella",
     "ico": "raining",
     "zona": "rainy",
     "nota": "Necesitamos una sombrilla cuando llueve."
    }
   ],
   "juntos": [
    {
     "en": "a kite flies high",
     "ico": "kite",
     "zona": "windy",
     "nota": "La cometa vuela alto porque sopla el viento."
    },
    {
     "en": "the sun hides behind the clouds",
     "ico": "cloudsun",
     "zona": "cloudy"
    },
    {
     "en": "a big bright sun",
     "ico": "sunface",
     "zona": "sunny"
    },
    {
     "en": "a storm with lots of rain",
     "ico": "storm",
     "zona": "rainy"
    }
   ],
   "tu": [
    {
     "en": "leaves blow away",
     "ico": "leaves",
     "zona": "windy",
     "nota": "El viento se lleva las hojas."
    },
    {
     "en": "grey clouds all over the sky",
     "ico": "clouds",
     "zona": "cloudy"
    },
    {
     "en": "we go to the beach in the sun",
     "ico": "beach",
     "zona": "sunny",
     "nota": "Brilla el sol y vamos a la playa."
    },
    {
     "en": "drops of water fall from the sky",
     "ico": "drops",
     "zona": "rainy",
     "nota": "Caen gotas de agua del cielo: está lloviendo."
    },
    {
     "en": "a flag flaps in the wind",
     "ico": "flag",
     "zona": "windy",
     "nota": "La bandera se mueve porque sopla el viento."
    },
    {
     "en": "we wear a sun hat",
     "ico": "sunhat",
     "zona": "sunny",
     "nota": "Usamos sombrero para el sol cuando brilla el sol."
    }
   ],
   "resumen": [
    {
     "zona": "sunny",
     "ej": [
      {
       "ico": "sunglasses",
       "en": "we wear sunglasses"
      }
     ]
    },
    {
     "zona": "rainy",
     "ej": [
      {
       "ico": "raining",
       "en": "we need an umbrella"
      }
     ]
    },
    {
     "zona": "windy",
     "ej": [
      {
       "ico": "kite",
       "en": "a kite flies high"
      }
     ]
    },
    {
     "zona": "cloudy",
     "ej": [
      {
       "ico": "cloudsun",
       "en": "the sun hides behind the clouds"
      }
     ]
    }
   ]
  },
  {
   "id": "clothes",
   "unidad": "weather",
   "titulo": "La ropa para el calor y el frío",
   "en": "Clothes for hot and cold days",
   "calco": "scarf",
   "escena": "barrio",
   "icoGrande": false,
   "zonas": [
    "hot",
    "cold"
   ],
   "por": {
    "hot": "Lo usamos cuando hace calor.",
    "cold": "Lo usamos cuando hace frío."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Lo usamos cuando hace calor o cuando hace frío?",
   "mira": [
    {
     "es": "Hoy vas a aprender qué ropa usamos con calor y con frío."
    },
    {
     "es": "Cuando hace calor, «hot», usamos ropa fresca.",
     "zona": "hot"
    },
    {
     "en": "On a hot day we wear shorts.",
     "ico": "shorts",
     "zona": "hot"
    },
    {
     "es": "Cuando hace frío, «cold», nos abrigamos.",
     "zona": "cold"
    },
    {
     "en": "On a cold day we wear a coat.",
     "ico": "coat",
     "zona": "cold"
    },
    {
     "es": "Recuerda. Con calor, ropa fresca. Con frío, ropa abrigada."
    }
   ],
   "yo": [
    {
     "en": "we wear flip-flops",
     "ico": "flipflops",
     "zona": "hot"
    },
    {
     "en": "we wear a scarf",
     "ico": "scarf",
     "zona": "cold"
    }
   ],
   "juntos": [
    {
     "en": "we wear a T-shirt",
     "ico": "tshirt",
     "zona": "hot"
    },
    {
     "en": "we wear gloves",
     "ico": "glove",
     "zona": "cold"
    },
    {
     "en": "we wear a sun hat",
     "ico": "sunhat",
     "zona": "hot"
    },
    {
     "en": "we wear a woolly hat",
     "ico": "woollyhat",
     "zona": "cold"
    }
   ],
   "tu": [
    {
     "en": "we wear a swimsuit",
     "ico": "swimsuit",
     "zona": "hot"
    },
    {
     "en": "we wear warm boots",
     "ico": "boots",
     "zona": "cold"
    },
    {
     "en": "we wear sunglasses",
     "ico": "darkglasses",
     "zona": "hot"
    },
    {
     "en": "we wear warm socks",
     "ico": "socks",
     "zona": "cold"
    },
    {
     "en": "we eat an ice cream",
     "ico": "melting",
     "zona": "hot",
     "nota": "Comemos helado cuando hace calor."
    },
    {
     "en": "we build a snowman",
     "ico": "snowman",
     "zona": "cold",
     "nota": "Hacemos un muñeco de nieve cuando hace frío."
    }
   ],
   "resumen": [
    {
     "zona": "hot",
     "ej": [
      {
       "ico": "shorts",
       "en": "we wear shorts"
      },
      {
       "ico": "flipflops",
       "en": "we wear flip-flops"
      }
     ]
    },
    {
     "zona": "cold",
     "ej": [
      {
       "ico": "coat",
       "en": "we wear a coat"
      },
      {
       "ico": "scarf",
       "en": "we wear a scarf"
      }
     ]
    }
   ]
  },
  {
   "id": "regions-1",
   "unidad": "regions",
   "titulo": "Caribe, Andina y Amazonía",
   "en": "Caribbean, Andean and Amazon",
   "calco": "parrot",
   "escena": "habitat",
   "icoGrande": true,
   "zonas": [
    "caribe",
    "andina",
    "amazonia"
   ],
   "por": {
    "caribe": "Playa, mar y calor: es la región Caribe.",
    "andina": "Montañas y frío: es la región Andina.",
    "amazonia": "Selva con árboles enormes y animales: es la Amazonía."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Es playa y calor, montañas y frío, o selva?",
   "mira": [
    {
     "es": "Colombia tiene seis regiones naturales. Mira el mapa.",
     "ico": "mapa"
    },
    {
     "es": "Arriba, junto al mar, está la región Caribe: «Caribbean». Tiene playas y hace calor.",
     "zona": "caribe"
    },
    {
     "es": "En el centro, en las montañas, está la región Andina: «Andean». Hace frío.",
     "zona": "andina"
    },
    {
     "es": "Abajo está la selva de la Amazonía: «Amazon».",
     "zona": "amazonia"
    },
    {
     "es": "Recuerda. Playa y calor, «Caribbean». Montañas y frío, «Andean». Selva, «Amazon»."
    }
   ],
   "yo": [
    {
     "en": "a hot sunny beach",
     "ico": "beach",
     "zona": "caribe"
    },
    {
     "en": "high mountains",
     "ico": "mountain",
     "zona": "andina"
    }
   ],
   "juntos": [
    {
     "en": "monkeys in the rainforest",
     "ico": "monkey",
     "zona": "amazonia"
    },
    {
     "en": "the old castle of Cartagena, by the sea",
     "ico": "castle",
     "zona": "caribe",
     "nota": "El castillo de San Felipe está en Cartagena, junto al mar Caribe: es la región Caribe."
    },
    {
     "en": "Bogotá, a big city in the mountains",
     "ico": "city",
     "zona": "andina",
     "nota": "Bogotá está en las montañas, donde hace frío: es la región Andina."
    },
    {
     "en": "a big rainforest",
     "ico": "tree",
     "zona": "amazonia"
    }
   ],
   "tu": [
    {
     "en": "the desert of La Guajira",
     "ico": "desert",
     "zona": "caribe",
     "nota": "La Guajira está arriba, junto al mar Caribe, y allí hace mucho calor: es la región Caribe."
    },
    {
     "en": "we wear a coat in the cold mountains",
     "ico": "coat",
     "zona": "andina",
     "nota": "En las montañas hace frío y usamos chaqueta: es la región Andina."
    },
    {
     "en": "a sloth in the rainforest",
     "ico": "sloth",
     "zona": "amazonia",
     "nota": "El perezoso vive en los árboles de la selva: es la Amazonía."
    },
    {
     "en": "we swim in the warm sea",
     "ico": "swim",
     "zona": "caribe",
     "nota": "Nadamos en el mar calientito: es la región Caribe."
    },
    {
     "en": "Nevado del Ruiz, a mountain with snow",
     "ico": "peak",
     "zona": "andina",
     "nota": "El Nevado del Ruiz es una montaña tan alta que tiene nieve: es la región Andina."
    },
    {
     "en": "parrots in the rainforest",
     "ico": "parrot",
     "zona": "amazonia",
     "nota": "Los loros viven en la selva: es la Amazonía."
    }
   ],
   "resumen": [
    {
     "zona": "caribe",
     "ej": [
      {
       "ico": "beach",
       "en": "a hot sunny beach"
      },
      {
       "ico": "castle",
       "en": "the old castle of Cartagena"
      }
     ]
    },
    {
     "zona": "andina",
     "ej": [
      {
       "ico": "mountain",
       "en": "high mountains"
      },
      {
       "ico": "city",
       "en": "Bogotá, a big city in the mountains"
      }
     ]
    },
    {
     "zona": "amazonia",
     "ej": [
      {
       "ico": "monkey",
       "en": "monkeys in the rainforest"
      },
      {
       "ico": "tree",
       "en": "a big rainforest"
      }
     ]
    }
   ]
  },
  {
   "id": "regions-2",
   "unidad": "regions",
   "titulo": "Pacífica, Orinoquía e Insular",
   "en": "Pacific, Orinoquía and Insular",
   "calco": "whale",
   "escena": "habitat",
   "icoGrande": true,
   "zonas": [
    "pacifico",
    "orinoquia",
    "insular"
   ],
   "por": {
    "pacifico": "Ballenas en el océano y mucha lluvia: es la región Pacífica.",
    "orinoquia": "Llanos planos con vacas y caballos: es la Orinoquía.",
    "insular": "Islas en el mar: es la región Insular."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Son ballenas y lluvia, llanos con vacas, o islas?",
   "mira": [
    {
     "es": "Ahora las otras tres regiones.",
     "ico": "mapa"
    },
    {
     "es": "A la izquierda, junto al océano Pacífico, está la región Pacífica: «Pacific». Llegan ballenas y llueve mucho.",
     "zona": "pacifico"
    },
    {
     "es": "A la derecha están los llanos, tierras planas con vacas y caballos: la Orinoquía.",
     "zona": "orinoquia"
    },
    {
     "es": "Las islas, como San Andrés, son la región Insular: «Insular».",
     "zona": "insular"
    },
    {
     "es": "Recuerda. Ballenas y lluvia, «Pacific». Llanos con vacas, Orinoquía. Islas, «Insular»."
    }
   ],
   "yo": [
    {
     "en": "a whale in the ocean",
     "ico": "whale",
     "zona": "pacifico"
    },
    {
     "en": "cows on flat plains",
     "ico": "cow",
     "zona": "orinoquia"
    }
   ],
   "juntos": [
    {
     "en": "San Andrés, an island in the sea",
     "ico": "island",
     "zona": "insular",
     "nota": "San Andrés es una isla en el mar Caribe: es la región Insular."
    },
    {
     "en": "in Chocó it rains almost every day",
     "ico": "rain",
     "zona": "pacifico",
     "nota": "El Chocó está junto al océano Pacífico y allí llueve casi todos los días: es la región Pacífica."
    },
    {
     "en": "horses run on the plains",
     "ico": "horse",
     "zona": "orinoquia"
    },
    {
     "en": "coconuts on an island",
     "ico": "coconut",
     "zona": "insular"
    }
   ],
   "tu": [
    {
     "en": "a whale jumps out of the ocean",
     "ico": "whale2",
     "zona": "pacifico"
    },
    {
     "en": "a llanero, the cowboy of the plains",
     "ico": "cowboy",
     "zona": "orinoquia",
     "nota": "El llanero es el vaquero de los llanos: es la Orinoquía."
    },
    {
     "en": "the sea of seven colours in San Andrés",
     "ico": "tropicalfish",
     "zona": "insular",
     "nota": "El mar de San Andrés tiene muchos colores: es la región Insular."
    },
    {
     "en": "we need an umbrella, it rains a lot",
     "ico": "raining",
     "zona": "pacifico",
     "nota": "Llueve muchísimo: es la región Pacífica."
    },
    {
     "en": "a big bull on the flat plains",
     "ico": "ox",
     "zona": "orinoquia"
    },
    {
     "en": "a turtle swims around the island",
     "ico": "turtle",
     "zona": "insular"
    }
   ],
   "resumen": [
    {
     "zona": "pacifico",
     "ej": [
      {
       "ico": "whale",
       "en": "a whale in the ocean"
      },
      {
       "ico": "rain",
       "en": "in Chocó it rains almost every day"
      }
     ]
    },
    {
     "zona": "orinoquia",
     "ej": [
      {
       "ico": "cow",
       "en": "cows on flat plains"
      },
      {
       "ico": "cowboy",
       "en": "a llanero, the cowboy of the plains"
      }
     ]
    },
    {
     "zona": "insular",
     "ej": [
      {
       "ico": "island",
       "en": "San Andrés, an island in the sea"
      },
      {
       "ico": "coconut",
       "en": "coconuts on an island"
      }
     ]
    }
   ]
  },
  {
   "id": "then-now-1",
   "unidad": "past",
   "titulo": "Antes y ahora",
   "en": "Then and now",
   "calco": "steamtrain",
   "escena": "calle",
   "icoGrande": false,
   "zonas": [
    "then",
    "now"
   ],
   "por": {
    "then": "Es de hace mucho tiempo.",
    "now": "Lo usamos hoy."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Es de hace mucho tiempo o de hoy?",
   "mira": [
    {
     "es": "«The past», el pasado, es hace mucho tiempo: «long ago». Lo decimos «THEN».",
     "zona": "then"
    },
    {
     "es": "«The present», el presente, es ahora: «now». Lo decimos «NOW».",
     "zona": "now"
    },
    {
     "en": "Long ago, people travelled on a horse.",
     "ico": "horse"
    },
    {
     "es": "Después llegó el tren de vapor.",
     "ico": "steamtrain"
    },
    {
     "en": "Now, we travel by aeroplane.",
     "ico": "plane"
    },
    {
     "es": "Del más viejo al más nuevo: primero el caballo, después el tren de vapor y ahora el avión."
    },
    {
     "en": "First the horse, then the steam train, now the aeroplane."
    },
    {
     "es": "Lo viejo, «old», es del pasado. Lo nuevo, «new», es de ahora."
    },
    {
     "es": "Recuerda. Hace mucho tiempo, «THEN». Hoy, «NOW»."
    }
   ],
   "yo": [
    {
     "en": "a candle to light the house",
     "ico": "candle",
     "zona": "then",
     "nota": "Hace mucho tiempo no había luz eléctrica: se usaban velas."
    },
    {
     "en": "an electric light bulb",
     "ico": "light",
     "zona": "now",
     "nota": "Hoy prendemos un bombillo eléctrico."
    }
   ],
   "juntos": [
    {
     "en": "a sailing boat to cross the sea",
     "ico": "sailboat",
     "zona": "then",
     "nota": "Hace mucho tiempo se cruzaba el mar en barcos de vela."
    },
    {
     "en": "a bullet train",
     "ico": "bullettrain",
     "zona": "now",
     "nota": "El tren bala es un tren muy rápido de hoy."
    },
    {
     "en": "a big, boxy old TV",
     "ico": "oldtv",
     "zona": "then"
    },
    {
     "en": "a flat TV",
     "ico": "flattv",
     "zona": "now"
    }
   ],
   "tu": [
    {
     "en": "marbles",
     "ico": "marbles",
     "zona": "then",
     "nota": "Hace mucho tiempo los niños jugaban con canicas."
    },
    {
     "en": "a robot toy",
     "ico": "robot",
     "zona": "now",
     "nota": "El robot de juguete es de hoy."
    },
    {
     "en": "a steam train",
     "ico": "steamtrain",
     "zona": "then",
     "nota": "El tren de vapor es de hace mucho tiempo."
    },
    {
     "en": "a car",
     "ico": "car",
     "zona": "now"
    },
    {
     "en": "an old photo of Grandpa as a boy",
     "ico": "oldphoto",
     "zona": "then",
     "nota": "Es una foto vieja: el abuelo era niño hace mucho tiempo."
    },
    {
     "en": "we take a photo with a phone",
     "ico": "mobile",
     "zona": "now",
     "nota": "Hoy tomamos fotos con el teléfono."
    },
    {
     "en": "people rode a horse to travel",
     "ico": "horse",
     "zona": "then",
     "nota": "Hace mucho tiempo la gente viajaba a caballo."
    },
    {
     "en": "an aeroplane in the sky",
     "ico": "plane",
     "zona": "now",
     "nota": "Hoy viajamos en avión."
    }
   ],
   "resumen": [
    {
     "zona": "then",
     "ej": [
      {
       "ico": "horse",
       "en": "a horse"
      },
      {
       "ico": "steamtrain",
       "en": "a steam train"
      },
      {
       "ico": "candle",
       "en": "a candle"
      }
     ]
    },
    {
     "zona": "now",
     "ej": [
      {
       "ico": "plane",
       "en": "an aeroplane"
      },
      {
       "ico": "bullettrain",
       "en": "a bullet train"
      },
      {
       "ico": "light",
       "en": "an electric light bulb"
      }
     ]
    }
   ]
  },
  {
   "id": "then-now-2",
   "unidad": "past",
   "titulo": "Juguetes y objetos de antes y de ahora",
   "en": "Toys and objects: then and now",
   "calco": "spintop",
   "escena": "calle",
   "icoGrande": false,
   "zonas": [
    "then",
    "now"
   ],
   "por": {
    "then": "Es de hace mucho tiempo.",
    "now": "Lo usamos hoy."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Lo usaban los abuelos cuando eran niños, o lo usamos hoy?",
   "mira": [
    {
     "es": "Los abuelos jugaban y vivían distinto. Vamos a comparar."
    },
    {
     "es": "Hace mucho tiempo, «THEN», los niños jugaban con un trompo.",
     "zona": "then"
    },
    {
     "en": "Long ago, children played with a spinning top.",
     "ico": "spintop"
    },
    {
     "es": "Hoy, «NOW», muchos niños juegan videojuegos.",
     "zona": "now"
    },
    {
     "en": "Now, children play video games.",
     "ico": "videogame"
    },
    {
     "es": "Recuerda. Lo de los abuelos, «THEN». Lo de hoy, «NOW»."
    }
   ],
   "yo": [
    {
     "en": "an old telephone",
     "ico": "oldphone",
     "zona": "then",
     "nota": "Este teléfono viejo tenía cable y una rueda para marcar."
    },
    {
     "en": "a mobile phone",
     "ico": "mobile",
     "zona": "now",
     "nota": "Hoy llevamos el teléfono en el bolsillo."
    }
   ],
   "juntos": [
    {
     "en": "an old radio",
     "ico": "radio",
     "zona": "then"
    },
    {
     "en": "a laptop",
     "ico": "laptop",
     "zona": "now"
    },
    {
     "en": "a feather pen with ink",
     "ico": "quill",
     "zona": "then",
     "nota": "Hace mucho tiempo se escribía con una pluma y tinta."
    },
    {
     "en": "a helicopter",
     "ico": "helicopter",
     "zona": "now"
    }
   ],
   "tu": [
    {
     "en": "an oil lamp",
     "ico": "oillamp",
     "zona": "then",
     "nota": "Hace mucho tiempo se alumbraba con lámparas de aceite."
    },
    {
     "en": "a bus",
     "ico": "bus",
     "zona": "now"
    },
    {
     "en": "a horse and cart",
     "ico": "horse",
     "zona": "then",
     "nota": "Hace mucho tiempo se viajaba en una carreta tirada por un caballo."
    },
    {
     "en": "a motorbike",
     "ico": "motorbike",
     "zona": "now"
    },
    {
     "en": "marbles and a spinning top",
     "ico": "marbles",
     "zona": "then",
     "nota": "Las canicas y el trompo eran juguetes de los abuelos."
    },
    {
     "en": "a video game",
     "ico": "videogame",
     "zona": "now",
     "nota": "Los videojuegos son de hoy."
    }
   ],
   "resumen": [
    {
     "zona": "then",
     "ej": [
      {
       "ico": "spintop",
       "en": "a spinning top"
      },
      {
       "ico": "oldphone",
       "en": "an old telephone"
      }
     ]
    },
    {
     "zona": "now",
     "ej": [
      {
       "ico": "videogame",
       "en": "a video game"
      },
      {
       "ico": "mobile",
       "en": "a mobile phone"
      }
     ]
    }
   ]
  },
  {
   "id": "community",
   "unidad": "community",
   "titulo": "Nuestra comunidad",
   "en": "Our community",
   "calco": "home",
   "escena": "barrio",
   "icoGrande": false,
   "zonas": [
    "home",
    "school",
    "park"
   ],
   "por": {
    "home": "Lo hacemos en casa, con la familia.",
    "school": "Lo hacemos en el colegio.",
    "park": "Lo hacemos en el parque."
   },
   "piensa": "Lleva cada dibujo a su casa. ¿Lo hacemos en casa, en el colegio o en el parque?",
   "mira": [
    {
     "es": "Una comunidad, «community», es el grupo de personas y lugares donde vivimos."
    },
    {
     "es": "«I belong» quiere decir: soy parte de ese grupo. Pertenezco a mi familia, a mi colegio, a mi iglesia o a mi club.",
     "ico": "church"
    },
    {
     "en": "I belong to my family, my school, my church and my club."
    },
    {
     "es": "Hoy vas a ver tres lugares de tu comunidad."
    },
    {
     "es": "La casa: «home».",
     "zona": "home"
    },
    {
     "es": "El colegio: «school».",
     "zona": "school"
    },
    {
     "es": "El parque: «park».",
     "zona": "park"
    },
    {
     "es": "Recuerda. Familia, «home». Aprender, «school». Jugar afuera, «park»."
    }
   ],
   "yo": [
    {
     "en": "we sleep in our bed",
     "ico": "bed",
     "zona": "home"
    },
    {
     "en": "we learn with our teacher",
     "ico": "teacher",
     "zona": "school"
    }
   ],
   "juntos": [
    {
     "en": "we go down the slide",
     "ico": "slide",
     "zona": "park"
    },
    {
     "en": "we take a bath",
     "ico": "bath",
     "zona": "home"
    },
    {
     "en": "we read our books in class",
     "ico": "books",
     "zona": "school"
    },
    {
     "en": "we have a picnic on the grass",
     "ico": "picnic",
     "zona": "park"
    }
   ],
   "tu": [
    {
     "en": "we eat dinner with our family",
     "ico": "plate",
     "zona": "home"
    },
    {
     "en": "we count with an abacus",
     "ico": "abacus",
     "zona": "school"
    },
    {
     "en": "we fly a kite outside",
     "ico": "kite",
     "zona": "park"
    },
    {
     "en": "we rest on the sofa",
     "ico": "sofa",
     "zona": "home"
    },
    {
     "en": "we write in our notebook in class",
     "ico": "pencil",
     "zona": "school"
    },
    {
     "en": "we feed the ducks at the pond",
     "ico": "duck",
     "zona": "park"
    }
   ],
   "resumen": [
    {
     "zona": "home",
     "ej": [
      {
       "ico": "bed",
       "en": "we sleep in our bed"
      }
     ]
    },
    {
     "zona": "school",
     "ej": [
      {
       "ico": "teacher",
       "en": "we learn with our teacher"
      }
     ]
    },
    {
     "zona": "park",
     "ej": [
      {
       "ico": "slide",
       "en": "we go down the slide"
      }
     ]
    }
   ]
  }
 ]
});
