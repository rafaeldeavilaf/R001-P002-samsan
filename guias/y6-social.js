// titulo: Year 6 Estudios Sociales · Mapa Drop
// lang: es
/* ============================================================
   MAPA DROP — YEAR 6 · ESTUDIOS SOCIALES (modo juego) · jugador mayor
   Generado por tools/gen/guia_y6_social.py; no se edita a mano.
   Misma estructura que Word Drop (y6-espanol); textos propios, del
   colegio solo salen los temas. Paises: Colombia y sus vecinos.
   ============================================================ */
GUIA.iniciar({
 "modo": "juego",
 "id": "y6-social",
 "lang": "es-CO",
 "tema": "y6",
 "mascota": "z1p",
 "mascotaNombre": "Z1P el dron",
 "titulo": "Mapa Drop",
 "subtitulo": "Year 6 Estudios Sociales",
 "saludo": "Z1P en línea. Lleva cada tarjeta a su zona. Junta *gemas*, desbloquea trajes y vence al jefe.",
 "leerFichas": false,
 "vozAuto": false,
 "velocidad": 0.95,
 "musica": "synth",
 "textos": {
  "jugar": "Jugar",
  "mapa": "MAPA DE MUNDOS",
  "trajes": "TRAJES",
  "etapa": "Etapa",
  "etapa_ok": "¡Etapa superada!",
  "jefe_ok": "¡Jefe vencido!",
  "nuevo_traje": "Traje desbloqueado",
  "bravo": [
   "¡Bien!",
   "¡Muy bien!",
   "¡Limpio!"
  ],
  "otra": "Repetir (tarjetas nuevas)",
  "listo": "Entendido",
  "reiniciar": "Borrar progreso",
  "confirmar": "¿Borrar todas las gemas y trajes?",
  "vencido": "SUPERADO"
 },
 "jefe": {
  "titulo": "Jefe · Mezcla de examen",
  "sub": "4 oleadas · las zonas cambian en cada una",
  "color": "#F87171",
  "claro": "#3B1010",
  "oleadas": 4,
  "palabras": 5
 },
 "pieles": [
  {
   "id": "base",
   "nombre": "Acero",
   "gemas": 0
  },
  {
   "id": "neon",
   "nombre": "Neón",
   "gemas": 4,
   "colores": {
    "#CBD5E1": "#D9F99D",
    "#94A3B8": "#84CC16",
    "#64748B": "#3F6212",
    "#22D3EE": "#F0ABFC"
   }
  },
  {
   "id": "magma",
   "nombre": "Magma",
   "gemas": 8,
   "colores": {
    "#CBD5E1": "#FECACA",
    "#94A3B8": "#EF4444",
    "#64748B": "#991B1B",
    "#22D3EE": "#FDE047"
   }
  },
  {
   "id": "hielo",
   "nombre": "Hielo",
   "gemas": 12,
   "colores": {
    "#CBD5E1": "#F0F9FF",
    "#94A3B8": "#7DD3FC",
    "#64748B": "#0369A1",
    "#22D3EE": "#FFFFFF"
   }
  },
  {
   "id": "vacio",
   "nombre": "Vacío",
   "gemas": 16,
   "colores": {
    "#CBD5E1": "#64748B",
    "#94A3B8": "#334155",
    "#64748B": "#0F172A",
    "#22D3EE": "#F472B6"
   }
  },
  {
   "id": "oro",
   "nombre": "Oro",
   "gemas": 22,
   "colores": {
    "#CBD5E1": "#FEF3C7",
    "#94A3B8": "#F59E0B",
    "#64748B": "#B45309",
    "#22D3EE": "#22D3EE"
   }
  },
  {
   "id": "holo",
   "nombre": "Holo",
   "gemas": 28,
   "colores": {
    "#CBD5E1": "#E9D5FF",
    "#94A3B8": "#A78BFA",
    "#64748B": "#5B21B6",
    "#22D3EE": "#A3E635"
   }
  }
 ],
 "mundos": [
  {
   "id": "derechos",
   "titulo": "Derechos y deberes",
   "color": "#22D3EE",
   "claro": "#0C2A33",
   "consejo": "Un *derecho* es lo que todos los niños deben recibir y nadie les puede quitar. Un *deber* es lo que a mí me toca hacer.",
   "pista": "¿Es algo que me deben dar o garantizar? Derecho. ¿Es algo que yo tengo que hacer? Deber.",
   "zonas": [
    {
     "id": "derecho",
     "t": "Derecho",
     "sub": "lo que me deben garantizar",
     "ej": "recibir educación"
    },
    {
     "id": "deber",
     "t": "Deber",
     "sub": "lo que me toca hacer",
     "ej": "hacer las tareas"
    }
   ],
   "palabras": [
    {
     "t": "recibir atención médica",
     "zona": "derecho"
    },
    {
     "t": "tener un nombre y una nacionalidad",
     "zona": "derecho"
    },
    {
     "t": "jugar y descansar",
     "zona": "derecho"
    },
    {
     "t": "tener una familia que me cuide",
     "zona": "derecho"
    },
    {
     "t": "recibir alimentación suficiente",
     "zona": "derecho"
    },
    {
     "t": "ser protegido del maltrato",
     "zona": "derecho"
    },
    {
     "t": "dar mi opinión y ser escuchado",
     "zona": "derecho"
    },
    {
     "t": "no ser discriminado",
     "zona": "derecho"
    },
    {
     "t": "respetar a mis compañeros",
     "zona": "deber"
    },
    {
     "t": "cuidar mi cuerpo y mi salud",
     "zona": "deber"
    },
    {
     "t": "cuidar el medio ambiente",
     "zona": "deber"
    },
    {
     "t": "cumplir las normas del colegio",
     "zona": "deber"
    },
    {
     "t": "cuidar mis útiles y los de los demás",
     "zona": "deber"
    },
    {
     "t": "ayudar en casa según mi edad",
     "zona": "deber"
    },
    {
     "t": "decir la verdad",
     "zona": "deber"
    },
    {
     "t": "respetar a quien piensa distinto",
     "zona": "deber"
    }
   ]
  },
  {
   "id": "pares",
   "titulo": "Cada derecho con su deber",
   "color": "#A3E635",
   "claro": "#1A2E05",
   "consejo": "Cada derecho viene con un deber. Si tengo derecho a la *educación*, tengo el deber de estudiar. Si tengo derecho a la *salud*, tengo el deber de cuidarme.",
   "pista": "¿Con cuál derecho se relaciona este deber: aprender, estar sano, vivir en un ambiente limpio o ser bien tratado?",
   "zonas": [
    {
     "id": "educacion",
     "t": "Educación",
     "sub": "derecho a aprender",
     "ej": "hacer las tareas"
    },
    {
     "id": "salud",
     "t": "Salud",
     "sub": "derecho a estar sano",
     "ej": "lavarme las manos"
    },
    {
     "id": "ambiente",
     "t": "Ambiente sano",
     "sub": "derecho a un lugar limpio",
     "ej": "no botar basura"
    },
    {
     "id": "trato",
     "t": "Buen trato",
     "sub": "derecho a ser respetado",
     "ej": "no insultar a nadie"
    }
   ],
   "palabras": [
    {
     "t": "llegar puntual a clase",
     "zona": "educacion"
    },
    {
     "t": "prestar atención al profesor",
     "zona": "educacion"
    },
    {
     "t": "leer todos los días",
     "zona": "educacion"
    },
    {
     "t": "estudiar para los exámenes",
     "zona": "educacion"
    },
    {
     "t": "llevar mis útiles al colegio",
     "zona": "educacion"
    },
    {
     "t": "comer frutas y verduras",
     "zona": "salud"
    },
    {
     "t": "dormir bien",
     "zona": "salud"
    },
    {
     "t": "cepillarme los dientes",
     "zona": "salud"
    },
    {
     "t": "hacer ejercicio",
     "zona": "salud"
    },
    {
     "t": "ponerme las vacunas",
     "zona": "salud"
    },
    {
     "t": "reciclar el papel y el plástico",
     "zona": "ambiente"
    },
    {
     "t": "cerrar la llave del agua",
     "zona": "ambiente"
    },
    {
     "t": "apagar la luz al salir",
     "zona": "ambiente"
    },
    {
     "t": "cuidar las plantas del parque",
     "zona": "ambiente"
    },
    {
     "t": "recoger la basura del descanso",
     "zona": "ambiente"
    },
    {
     "t": "no pegarle a nadie",
     "zona": "trato"
    },
    {
     "t": "pedir perdón cuando me equivoco",
     "zona": "trato"
    },
    {
     "t": "no burlarme de los demás",
     "zona": "trato"
    },
    {
     "t": "no ponerle apodos a nadie",
     "zona": "trato"
    },
    {
     "t": "incluir a todos en el juego",
     "zona": "trato"
    }
   ]
  },
  {
   "id": "entidades",
   "titulo": "Entidades que nos protegen",
   "color": "#F472B6",
   "claro": "#3B0A24",
   "consejo": "El *ICBF* protege a los niños y a las familias. La *Comisaría de Familia* atiende la violencia dentro de la casa. La *Policía de Infancia y Adolescencia* cuida a los niños en la calle. La *Defensoría del Pueblo* defiende los derechos humanos de todas las personas.",
   "pista": "¿Es para niños y familias en general? ICBF. ¿Pasa dentro de la casa? Comisaría de Familia. ¿Pasa en la calle? Policía de Infancia. ¿Es un derecho de cualquier persona? Defensoría del Pueblo.",
   "zonas": [
    {
     "id": "icbf",
     "t": "ICBF",
     "sub": "Bienestar Familiar",
     "ej": "la Bienestarina para los niños"
    },
    {
     "id": "comisaria",
     "t": "Comisaría de Familia",
     "sub": "problemas dentro de la casa",
     "ej": "violencia dentro del hogar"
    },
    {
     "id": "policia",
     "t": "Policía de Infancia y Adolescencia",
     "sub": "niños en la calle",
     "ej": "buscar a un niño perdido"
    },
    {
     "id": "defensoria",
     "t": "Defensoría del Pueblo",
     "sub": "derechos de todas las personas",
     "ej": "defender los derechos humanos"
    }
   ],
   "palabras": [
    {
     "t": "hogares comunitarios para niños pequeños",
     "zona": "icbf"
    },
    {
     "t": "proteger a un niño sin familia que lo cuide",
     "zona": "icbf"
    },
    {
     "t": "encargarse de las adopciones",
     "zona": "icbf"
    },
    {
     "t": "programas de nutrición para niños",
     "zona": "icbf"
    },
    {
     "t": "buscarle un hogar sustituto a un niño",
     "zona": "icbf"
    },
    {
     "t": "medidas de protección por maltrato en casa",
     "zona": "comisaria"
    },
    {
     "t": "gritos y golpes entre familiares en la casa",
     "zona": "comisaria"
    },
    {
     "t": "peleas graves entre padres",
     "zona": "comisaria"
    },
    {
     "t": "un niño maltratado por un familiar",
     "zona": "comisaria"
    },
    {
     "t": "proteger a una mamá agredida en su casa",
     "zona": "comisaria"
    },
    {
     "t": "proteger a los niños en conciertos y eventos",
     "zona": "policia"
    },
    {
     "t": "impedir que los niños trabajen en la calle",
     "zona": "policia"
    },
    {
     "t": "cuidar las salidas de los colegios",
     "zona": "policia"
    },
    {
     "t": "evitar que menores entren a lugares prohibidos",
     "zona": "policia"
    },
    {
     "t": "llevar a un niño en peligro a un lugar seguro",
     "zona": "policia"
    },
    {
     "t": "recibir quejas cuando una entidad no respeta un derecho",
     "zona": "defensoria"
    },
    {
     "t": "enseñar a las personas sus derechos",
     "zona": "defensoria"
    },
    {
     "t": "dar un abogado a quien no puede pagarlo",
     "zona": "defensoria"
    },
    {
     "t": "vigilar que el Estado cumpla los derechos humanos",
     "zona": "defensoria"
    },
    {
     "t": "acompañar a comunidades en peligro",
     "zona": "defensoria"
    }
   ]
  },
  {
   "id": "fronteras",
   "titulo": "Fronteras de Colombia",
   "color": "#FB923C",
   "claro": "#3A1A05",
   "consejo": "Colombia limita *por tierra* con cinco países: Venezuela, Brasil, Perú, Ecuador y Panamá. *Por mar* limita con Panamá, Costa Rica, Nicaragua, Honduras, Jamaica, Haití, República Dominicana, Venezuela y Ecuador. Los que solo tocan a Colombia por mar son Costa Rica, Nicaragua, Honduras, Jamaica, Haití y República Dominicana. Estar cerca no es lo mismo que limitar: Bolivia está cerca, pero no toca a Colombia.",
   "pista": "¿Toca a Colombia por tierra? ¿Solo la toca por el mar? ¿O no la toca?",
   "zonas": [
    {
     "id": "tierra",
     "t": "Limita por tierra",
     "sub": "vecino terrestre",
     "ej": "Venezuela"
    },
    {
     "id": "mar",
     "t": "Limita solo por mar",
     "sub": "vecino marítimo",
     "ej": "Jamaica"
    },
    {
     "id": "no",
     "t": "No limita con Colombia",
     "sub": "aunque esté cerca",
     "ej": "Bolivia"
    }
   ],
   "palabras": [
    {
     "t": "Brasil",
     "zona": "tierra"
    },
    {
     "t": "Perú",
     "zona": "tierra"
    },
    {
     "t": "Ecuador",
     "zona": "tierra"
    },
    {
     "t": "Panamá",
     "zona": "tierra"
    },
    {
     "t": "Nicaragua",
     "zona": "mar"
    },
    {
     "t": "Honduras",
     "zona": "mar"
    },
    {
     "t": "Costa Rica",
     "zona": "mar"
    },
    {
     "t": "Haití",
     "zona": "mar"
    },
    {
     "t": "República Dominicana",
     "zona": "mar"
    },
    {
     "t": "Chile",
     "zona": "no"
    },
    {
     "t": "Argentina",
     "zona": "no"
    },
    {
     "t": "Paraguay",
     "zona": "no"
    },
    {
     "t": "Uruguay",
     "zona": "no"
    },
    {
     "t": "Guyana",
     "zona": "no"
    },
    {
     "t": "México",
     "zona": "no"
    },
    {
     "t": "Surinam",
     "zona": "no"
    }
   ]
  },
  {
   "id": "limites",
   "titulo": "Límites: tierra o mar",
   "color": "#38BDF8",
   "claro": "#082F49",
   "consejo": "Un *límite terrestre* es una línea sobre la tierra: pasa por ríos, montañas o selvas, y se puede cruzar a pie. Un *límite marítimo* es una línea en el mar: dice hasta dónde llega el agua de cada país.",
   "pista": "¿La línea va por ríos, montañas o selva? Terrestre. ¿Va por el agua del mar? Marítimo.",
   "zonas": [
    {
     "id": "terrestre",
     "t": "Límite terrestre",
     "sub": "sobre la tierra",
     "ej": "Colombia y Brasil"
    },
    {
     "id": "maritimo",
     "t": "Límite marítimo",
     "sub": "en el mar",
     "ej": "Colombia y Jamaica"
    }
   ],
   "palabras": [
    {
     "t": "Colombia y Perú",
     "zona": "terrestre"
    },
    {
     "t": "un río que separa dos países",
     "zona": "terrestre"
    },
    {
     "t": "el río Táchira entre Colombia y Venezuela",
     "zona": "terrestre"
    },
    {
     "t": "una frontera en medio de la selva",
     "zona": "terrestre"
    },
    {
     "t": "una línea que pasa por la cima de una montaña",
     "zona": "terrestre"
    },
    {
     "t": "un mojón que marca dónde empieza el otro país",
     "zona": "terrestre"
    },
    {
     "t": "Colombia y Nicaragua",
     "zona": "maritimo"
    },
    {
     "t": "Colombia y Honduras",
     "zona": "maritimo"
    },
    {
     "t": "Colombia y Haití",
     "zona": "maritimo"
    },
    {
     "t": "Colombia y República Dominicana",
     "zona": "maritimo"
    },
    {
     "t": "Colombia y Costa Rica",
     "zona": "maritimo"
    },
    {
     "t": "hasta dónde puede pescar cada país",
     "zona": "maritimo"
    },
    {
     "t": "las aguas alrededor de San Andrés",
     "zona": "maritimo"
    }
   ]
  },
  {
   "id": "capitales",
   "titulo": "¿Capital o ciudad importante?",
   "color": "#FACC15",
   "claro": "#3A2E05",
   "consejo": "La *capital* es la ciudad donde está el gobierno del país. No siempre es la más grande: São Paulo es mucho más grande que Brasilia, pero la capital es Brasilia.",
   "pista": "¿Allí está hoy el gobierno del país? Es la capital. Si no, es una ciudad importante.",
   "zonas": [
    {
     "id": "capital",
     "t": "Capital",
     "sub": "ahí está el gobierno",
     "ej": "Bogotá"
    },
    {
     "id": "ciudad",
     "t": "Ciudad importante",
     "sub": "no es la capital",
     "ej": "Medellín"
    }
   ],
   "palabras": [
    {
     "t": "Caracas",
     "zona": "capital"
    },
    {
     "t": "Quito",
     "zona": "capital"
    },
    {
     "t": "Lima",
     "zona": "capital"
    },
    {
     "t": "Brasilia",
     "zona": "capital"
    },
    {
     "t": "Ciudad de Panamá",
     "zona": "capital"
    },
    {
     "t": "Guayaquil",
     "zona": "ciudad"
    },
    {
     "t": "São Paulo",
     "zona": "ciudad"
    },
    {
     "t": "Río de Janeiro",
     "zona": "ciudad"
    },
    {
     "t": "Maracaibo",
     "zona": "ciudad"
    },
    {
     "t": "Arequipa",
     "zona": "ciudad"
    },
    {
     "t": "Cali",
     "zona": "ciudad"
    },
    {
     "t": "Colón",
     "zona": "ciudad"
    },
    {
     "t": "Barranquilla",
     "zona": "ciudad"
    }
   ]
  },
  {
   "id": "ciudades1",
   "titulo": "Ciudades: Colombia, Venezuela y Panamá",
   "color": "#C084FC",
   "claro": "#2A0E45",
   "consejo": "Cada país tiene su capital y otras ciudades importantes. Colombia: *Bogotá*, Medellín, Cali, Barranquilla, Cartagena y Bucaramanga. Venezuela: *Caracas*, Maracaibo, Valencia, Barquisimeto y Mérida. Panamá: *Ciudad de Panamá*, Colón, David, Chitré y Bocas del Toro.",
   "pista": "Piensa en qué país queda esa ciudad.",
   "zonas": [
    {
     "id": "colombia",
     "t": "Colombia",
     "sub": "capital: Bogotá",
     "ej": "Medellín"
    },
    {
     "id": "venezuela",
     "t": "Venezuela",
     "sub": "capital: Caracas",
     "ej": "Maracaibo"
    },
    {
     "id": "panama",
     "t": "Panamá",
     "sub": "capital: Ciudad de Panamá",
     "ej": "Colón"
    }
   ],
   "palabras": [
    {
     "t": "Cali",
     "zona": "colombia"
    },
    {
     "t": "Barranquilla",
     "zona": "colombia"
    },
    {
     "t": "Cartagena",
     "zona": "colombia"
    },
    {
     "t": "Bucaramanga",
     "zona": "colombia"
    },
    {
     "t": "Bogotá",
     "zona": "colombia"
    },
    {
     "t": "Valencia",
     "zona": "venezuela"
    },
    {
     "t": "Barquisimeto",
     "zona": "venezuela"
    },
    {
     "t": "Mérida",
     "zona": "venezuela"
    },
    {
     "t": "Caracas",
     "zona": "venezuela"
    },
    {
     "t": "David",
     "zona": "panama"
    },
    {
     "t": "Bocas del Toro",
     "zona": "panama"
    },
    {
     "t": "Ciudad de Panamá",
     "zona": "panama"
    },
    {
     "t": "Chitré",
     "zona": "panama"
    }
   ]
  },
  {
   "id": "ciudades2",
   "titulo": "Ciudades: Ecuador, Perú y Brasil",
   "color": "#34D399",
   "claro": "#06291D",
   "consejo": "Ecuador: *Quito*, Guayaquil, Cuenca, Manta y Ambato. Perú: *Lima*, Cusco, Arequipa, Iquitos y Trujillo. Brasil: *Brasilia*, São Paulo, Río de Janeiro, Salvador y Manaos.",
   "pista": "Piensa en qué país queda esa ciudad.",
   "zonas": [
    {
     "id": "ecuador",
     "t": "Ecuador",
     "sub": "capital: Quito",
     "ej": "Guayaquil"
    },
    {
     "id": "peru",
     "t": "Perú",
     "sub": "capital: Lima",
     "ej": "Cusco"
    },
    {
     "id": "brasil",
     "t": "Brasil",
     "sub": "capital: Brasilia",
     "ej": "São Paulo"
    }
   ],
   "palabras": [
    {
     "t": "Quito",
     "zona": "ecuador"
    },
    {
     "t": "Cuenca",
     "zona": "ecuador"
    },
    {
     "t": "Manta",
     "zona": "ecuador"
    },
    {
     "t": "Ambato",
     "zona": "ecuador"
    },
    {
     "t": "Lima",
     "zona": "peru"
    },
    {
     "t": "Arequipa",
     "zona": "peru"
    },
    {
     "t": "Iquitos",
     "zona": "peru"
    },
    {
     "t": "Trujillo",
     "zona": "peru"
    },
    {
     "t": "Brasilia",
     "zona": "brasil"
    },
    {
     "t": "Río de Janeiro",
     "zona": "brasil"
    },
    {
     "t": "Salvador",
     "zona": "brasil"
    },
    {
     "t": "Manaos",
     "zona": "brasil"
    }
   ]
  },
  {
   "id": "ubicacion1",
   "titulo": "¿Dónde queda? Panamá, Venezuela y Ecuador",
   "color": "#F87171",
   "claro": "#3B1010",
   "consejo": "Mira a Colombia en el mapa. *Panamá* queda al noroccidente, y une a Centroamérica con Sudamérica. *Venezuela* queda al oriente. *Ecuador* queda al suroccidente, junto al océano Pacífico.",
   "pista": "¿Al noroccidente, al oriente o al suroccidente de Colombia? ¿Qué tiene ese país?",
   "zonas": [
    {
     "id": "panama",
     "t": "Panamá",
     "sub": "al noroccidente",
     "ej": "une Centroamérica con Sudamérica"
    },
    {
     "id": "venezuela",
     "t": "Venezuela",
     "sub": "al oriente",
     "ej": "limita con Guyana"
    },
    {
     "id": "ecuador",
     "t": "Ecuador",
     "sub": "al suroccidente",
     "ej": "lo cruza la línea del ecuador"
    }
   ],
   "palabras": [
    {
     "t": "queda al noroccidente de Colombia",
     "zona": "panama"
    },
    {
     "t": "tiene un canal que une dos océanos",
     "zona": "panama"
    },
    {
     "t": "limita con Costa Rica",
     "zona": "panama"
    },
    {
     "t": "es parte de Centroamérica",
     "zona": "panama"
    },
    {
     "t": "queda al oriente de Colombia",
     "zona": "venezuela"
    },
    {
     "t": "tiene el Salto Ángel, la cascada más alta del mundo",
     "zona": "venezuela"
    },
    {
     "t": "su capital es Caracas",
     "zona": "venezuela"
    },
    {
     "t": "su moneda es el bolívar",
     "zona": "venezuela"
    },
    {
     "t": "queda al suroccidente de Colombia",
     "zona": "ecuador"
    },
    {
     "t": "tiene las islas Galápagos",
     "zona": "ecuador"
    },
    {
     "t": "limita con Perú",
     "zona": "ecuador"
    },
    {
     "t": "su volcán Chimborazo es muy alto",
     "zona": "ecuador"
    }
   ]
  },
  {
   "id": "ubicacion2",
   "titulo": "¿Dónde queda? Perú y Brasil",
   "color": "#2DD4BF",
   "claro": "#042F2E",
   "consejo": "*Perú* queda al sur de Colombia, junto al océano Pacífico. *Brasil* queda al sur y al oriente: es el país más grande de Sudamérica y tiene costa en el océano Atlántico.",
   "pista": "¿Océano Pacífico o Atlántico? ¿Qué tiene ese país?",
   "zonas": [
    {
     "id": "peru",
     "t": "Perú",
     "sub": "al sur, junto al Pacífico",
     "ej": "allí está Machu Picchu"
    },
    {
     "id": "brasil",
     "t": "Brasil",
     "sub": "al sur y al oriente",
     "ej": "es el país más grande de Sudamérica"
    }
   ],
   "palabras": [
    {
     "t": "tiene costa en el océano Pacífico",
     "zona": "peru"
    },
    {
     "t": "limita con Chile",
     "zona": "peru"
    },
    {
     "t": "limita con Ecuador",
     "zona": "peru"
    },
    {
     "t": "comparte el lago Titicaca con Bolivia",
     "zona": "peru"
    },
    {
     "t": "fue el centro del imperio inca",
     "zona": "peru"
    },
    {
     "t": "tiene costa en el océano Atlántico",
     "zona": "brasil"
    },
    {
     "t": "limita con Argentina y Uruguay",
     "zona": "brasil"
    },
    {
     "t": "allí se habla portugués",
     "zona": "brasil"
    },
    {
     "t": "tiene la mayor parte de la selva amazónica",
     "zona": "brasil"
    },
    {
     "t": "es famoso por el carnaval de Río",
     "zona": "brasil"
    }
   ]
  },
  {
   "id": "migracion",
   "titulo": "Migración: dentro o fuera",
   "color": "#818CF8",
   "claro": "#1E1B4B",
   "consejo": "*Migrar* es irse a vivir a otro lugar. La migración *interna* es dentro del mismo país, por ejemplo del campo a la ciudad. La migración *externa* es de un país a otro.",
   "pista": "¿Se queda dentro del mismo país? Interna. ¿Cruza la frontera a otro país? Externa.",
   "zonas": [
    {
     "id": "interna",
     "t": "Migración interna",
     "sub": "dentro del mismo país",
     "ej": "una familia se muda de Cali a Bogotá"
    },
    {
     "id": "externa",
     "t": "Migración externa",
     "sub": "de un país a otro",
     "ej": "una familia de Venezuela llega a vivir a Colombia"
    }
   ],
   "palabras": [
    {
     "t": "un campesino se va del campo a la ciudad",
     "zona": "interna"
    },
    {
     "t": "una familia de Pasto se muda a Medellín",
     "zona": "interna"
    },
    {
     "t": "un joven de La Guajira va a estudiar a Barranquilla",
     "zona": "interna"
    },
    {
     "t": "una familia sale del Chocó a vivir en Cali",
     "zona": "interna"
    },
    {
     "t": "una profesora se traslada de Leticia a Bogotá",
     "zona": "interna"
    },
    {
     "t": "una familia colombiana se va a vivir a España",
     "zona": "externa"
    },
    {
     "t": "un ingeniero de Ecuador viene a trabajar a Bogotá",
     "zona": "externa"
    },
    {
     "t": "una familia peruana se muda a Chile",
     "zona": "externa"
    },
    {
     "t": "un colombiano se va a estudiar a Brasil",
     "zona": "externa"
    },
    {
     "t": "una familia de Panamá llega a vivir a Cartagena",
     "zona": "externa"
    }
   ]
  },
  {
   "id": "cultura",
   "titulo": "Lo que llega con la migración",
   "color": "#FDBA74",
   "claro": "#431407",
   "consejo": "Quien migra trae su *idioma* (cómo habla), su *cultura* (fiestas, música y bailes), su *religión* (sus creencias) y su *gastronomía* (sus comidas). Así los países se mezclan.",
   "pista": "¿Es una forma de hablar? Idioma. ¿Una fiesta, música o baile? Cultura. ¿Una creencia o celebración religiosa? Religión. ¿Una comida? Gastronomía.",
   "zonas": [
    {
     "id": "idioma",
     "t": "Idioma",
     "sub": "cómo hablamos",
     "ej": "hablar portugués en casa"
    },
    {
     "id": "cultura",
     "t": "Cultura",
     "sub": "fiestas, música y bailes",
     "ej": "bailar samba"
    },
    {
     "id": "religion",
     "t": "Religión",
     "sub": "creencias",
     "ej": "celebrar la Semana Santa"
    },
    {
     "id": "gastronomia",
     "t": "Gastronomía",
     "sub": "comidas",
     "ej": "cocinar ceviche peruano"
    }
   ],
   "palabras": [
    {
     "t": "aprender palabras nuevas como «chamo»",
     "zona": "idioma"
    },
    {
     "t": "un niño que habla español y portugués",
     "zona": "idioma"
    },
    {
     "t": "hablar en wayuunaiki, la lengua de los wayuu",
     "zona": "idioma"
    },
    {
     "t": "palabras del quechua como «cancha»",
     "zona": "idioma"
    },
    {
     "t": "un acento nuevo en el salón",
     "zona": "idioma"
    },
    {
     "t": "bailar joropo venezolano",
     "zona": "cultura"
    },
    {
     "t": "el carnaval de Barranquilla con sus disfraces",
     "zona": "cultura"
    },
    {
     "t": "escuchar música andina con flauta",
     "zona": "cultura"
    },
    {
     "t": "un desfile de polleras de Panamá",
     "zona": "cultura"
    },
    {
     "t": "ir a misa el domingo",
     "zona": "religion"
    },
    {
     "t": "una iglesia cristiana nueva en el barrio",
     "zona": "religion"
    },
    {
     "t": "hacer la primera comunión",
     "zona": "religion"
    },
    {
     "t": "rezar antes de comer",
     "zona": "religion"
    },
    {
     "t": "comer hallacas en diciembre",
     "zona": "gastronomia"
    },
    {
     "t": "probar el encebollado de Ecuador",
     "zona": "gastronomia"
    },
    {
     "t": "comer feijoada de Brasil",
     "zona": "gastronomia"
    },
    {
     "t": "vender arepas venezolanas en Bogotá",
     "zona": "gastronomia"
    }
   ]
  }
 ]
});
