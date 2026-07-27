const categories = [
  {
    id: "ingenierias",
    label: "Ingenierías",
    icon: "🖥️",
    description: "Programas de ingeniería, tecnología, producción, territorio y recursos energéticos.",
    accent: "#3B5C82",
    programs: [
      { id: "ingenieria-civil", label: "Ingeniería Civil", areas: ["Estructuras", "Geotecnia", "Hidráulica"] },
      { id: "ingenieria-sistemas", label: "Ingeniería de Sistemas", areas: ["Programación", "Bases de Datos", "Redes", "Desarrollo Web"] },
      { id: "ingenieria-agroindustrial", label: "Ingeniería Agroindustrial", areas: ["Procesos", "Alimentos", "Calidad"] },
      { id: "ingenieria-agroforestal", label: "Ingeniería Agroforestal", areas: ["Agroforestería", "Cuencas", "Suelos"] },
      { id: "ingenieria-petroleos", label: "Ingeniería de Petróleos", areas: ["Yacimientos", "Perforación", "Producción"] }
    ]
  },
  {
    id: "salud-biologicas",
    label: "Ciencias de la Salud y Biológicas",
    icon: "🧬",
    description: "Colección para veterinaria, zootecnia, biología ambiental y conservación.",
    accent: "#3F7D58",
    programs: [
      { id: "medicina-veterinaria-zootecnia", label: "Medicina Veterinaria y Zootecnia", areas: ["Anatomía", "Producción Animal", "Sanidad Animal"] },
      { id: "biologia-ambiental", label: "Biología Ambiental", areas: ["Ecología", "Conservación", "Biodiversidad"] }
    ]
  },
  {
    id: "administrativas-economicas",
    label: "Ciencias Administrativas y Económicas",
    icon: "💼",
    description: "Administración, negocios internacionales, contaduría pública y economía.",
    accent: "#B85C38",
    programs: [
      { id: "administracion-empresas", label: "Administración de Empresas", areas: ["Estrategia", "Talento Humano", "Mercadeo"] },
      { id: "administracion-negocios-internacionales", label: "Administración y Negocios Internacionales", areas: ["Comercio Exterior", "Marketing Internacional", "Logística"] },
      { id: "contaduria-publica", label: "Contaduría Pública", areas: ["Contabilidad", "Auditoría", "Tributaria"] },
      { id: "economia", label: "Economía", areas: ["Microeconomía", "Macroeconomía", "Economía Colombiana"] }
    ]
  },
  {
    id: "humanidades-juridicas",
    label: "Humanidades y Ciencias Jurídicas",
    icon: "⚖️",
    description: "Derecho, arquitectura, territorio, ciudad y formación humanística.",
    accent: "#163328",
    programs: [
      { id: "derecho", label: "Derecho", areas: ["Constitucional", "Civil", "Procesal"] },
      { id: "arquitectura", label: "Arquitectura", areas: ["Diseño", "Urbanismo", "Construcción"] }
    ]
  }
];

const categoryLabels = {};
const programLabels = {};
const programAreas = {};

categories.forEach(function(category){
  categoryLabels[category.id] = category.label;
  category.programs.forEach(function(program){
    programLabels[program.id] = program.label;
    programAreas[program.id] = program.areas;
  });
});

const books = [
  {id:1,title:"Diseño de Estructuras de Concreto",author:"Arthur H. Nilson",category:"ingenierias",program:"ingenieria-civil",area:"Estructuras",code:"624.183 NIL",isbn:"978-958-682-851-0",year:2020,totalCopies:3,availableCopies:2,location:"Bloque A · Estante IC-01 · Nivel 2",badge:"Más consultado",returnDate:null,synopsis:"Texto base para análisis y diseño de estructuras de concreto reforzado."},
  {id:2,title:"Mecánica de Suelos",author:"Braja M. Das",category:"ingenierias",program:"ingenieria-civil",area:"Geotecnia",code:"624.151 DAS",isbn:"978-607-481-842-2",year:2019,totalCopies:4,availableCopies:1,location:"Bloque A · Estante IC-02 · Nivel 1",badge:"Consulta frecuente",returnDate:null,synopsis:"Propiedades físicas del suelo, compactación, permeabilidad y cimentaciones."},
  {id:3,title:"Hidráulica de Canales",author:"Ven Te Chow",category:"ingenierias",program:"ingenieria-civil",area:"Hidráulica",code:"627 CHO",isbn:"978-958-600-230-9",year:2018,totalCopies:2,availableCopies:0,location:"Bloque A · Estante IC-03 · Nivel 3",badge:"Prestado",returnDate:"28 de junio de 2026",synopsis:"Flujo en canales abiertos, energía específica y diseño hidráulico."},

  {id:4,title:"Estructuras de Datos en C++",author:"Mark Allen Weiss",category:"ingenierias",program:"ingenieria-sistemas",area:"Programación",code:"005.73 WEI",isbn:"978-0-13-284737-7",year:2021,totalCopies:3,availableCopies:1,location:"Bloque B · Estante IS-01 · Nivel 2",badge:"Más consultado",returnDate:null,synopsis:"Pilas, colas, árboles, grafos y análisis de complejidad algorítmica.",digitalUrl:"pdfs/estructuras-de-datos-en-cpp.pdf"},
  {id:5,title:"Fundamentos de Bases de Datos",author:"Abraham Silberschatz",category:"ingenierias",program:"ingenieria-sistemas",area:"Bases de Datos",code:"005.74 SIL",isbn:"978-84-481-9033-0",year:2020,totalCopies:4,availableCopies:2,location:"Bloque B · Estante IS-02 · Nivel 1",badge:"Recomendado",returnDate:null,synopsis:"Modelo relacional, SQL, normalización, transacciones y diseño de bases de datos."},
  {id:6,title:"Redes de Computadores",author:"Andrew Tanenbaum",category:"ingenierias",program:"ingenieria-sistemas",area:"Redes",code:"004.6 TAN",isbn:"978-607-32-0817-8",year:2020,totalCopies:4,availableCopies:2,location:"Bloque B · Estante IS-03 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Arquitectura de redes, protocolos, capas del modelo OSI y seguridad básica."},
  {id:7,title:"HTML, CSS y JavaScript",author:"Julie C. Meloni",category:"ingenierias",program:"ingenieria-sistemas",area:"Desarrollo Web",code:"006.76 MEL",isbn:"978-84-415-3741-5",year:2022,totalCopies:3,availableCopies:3,location:"Bloque B · Estante IS-04 · Nivel 2",badge:"Nuevo",returnDate:null,synopsis:"Guía práctica para construir sitios web con tecnologías del lado del cliente."},

  {id:8,title:"Procesos Agroindustriales",author:"Jairo Romero",category:"ingenierias",program:"ingenieria-agroindustrial",area:"Procesos",code:"664 ROM",isbn:"978-958-771-412-6",year:2022,totalCopies:3,availableCopies:2,location:"Bloque C · Estante IA-01 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Transformación, conservación y control de calidad de productos agroindustriales."},
  {id:9,title:"Tecnología de Alimentos",author:"Norman Potter",category:"ingenierias",program:"ingenieria-agroindustrial",area:"Alimentos",code:"664 POT",isbn:"978-84-200-1122-5",year:2018,totalCopies:2,availableCopies:0,location:"Bloque C · Estante IA-02 · Nivel 2",badge:"Prestado",returnDate:"25 de junio de 2026",synopsis:"Procesamiento, almacenamiento e inocuidad de alimentos."},
  {id:10,title:"Control de Calidad Agroindustrial",author:"María Fernanda Torres",category:"ingenierias",program:"ingenieria-agroindustrial",area:"Calidad",code:"658.562 TOR",isbn:"978-958-900-431-2",year:2021,totalCopies:2,availableCopies:1,location:"Bloque C · Estante IA-03 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Herramientas de control y aseguramiento de calidad en cadenas agroindustriales."},

  {id:11,title:"Sistemas Agroforestales",author:"P. K. Nair",category:"ingenierias",program:"ingenieria-agroforestal",area:"Agroforestería",code:"634.99 NAI",isbn:"978-0-7923-2134-7",year:2021,totalCopies:3,availableCopies:1,location:"Bloque C · Estante IAF-01 · Nivel 2",badge:"Recomendado",returnDate:null,synopsis:"Diseño y manejo de sistemas que integran árboles, cultivos y producción pecuaria."},
  {id:12,title:"Manejo de Cuencas Hidrográficas",author:"Mario Londoño",category:"ingenierias",program:"ingenieria-agroforestal",area:"Cuencas",code:"551.48 LON",isbn:"978-958-765-321-1",year:2020,totalCopies:2,availableCopies:2,location:"Bloque C · Estante IAF-02 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Planificación y conservación de cuencas en contextos rurales y forestales."},
  {id:13,title:"Conservación y Manejo de Suelos",author:"Rattan Lal",category:"ingenierias",program:"ingenieria-agroforestal",area:"Suelos",code:"631.4 LAL",isbn:"978-1-4822-4215-1",year:2019,totalCopies:2,availableCopies:1,location:"Bloque C · Estante IAF-03 · Nivel 3",badge:"Consulta en sala",returnDate:null,synopsis:"Procesos de degradación, conservación y recuperación de suelos productivos."},

  {id:14,title:"Ingeniería de Yacimientos",author:"Tarek Ahmed",category:"ingenierias",program:"ingenieria-petroleos",area:"Yacimientos",code:"622.338 AHM",isbn:"978-0-88415-770-0",year:2019,totalCopies:3,availableCopies:1,location:"Bloque D · Estante IP-01 · Nivel 1",badge:"Más consultado",returnDate:null,synopsis:"Fundamentos de reservorios, fluidos, presión y producción petrolera."},
  {id:15,title:"Perforación de Pozos Petroleros",author:"Robert F. Mitchell",category:"ingenierias",program:"ingenieria-petroleos",area:"Perforación",code:"622.24 MIT",isbn:"978-1-55563-114-7",year:2018,totalCopies:2,availableCopies:0,location:"Bloque D · Estante IP-02 · Nivel 2",badge:"Prestado",returnDate:"30 de junio de 2026",synopsis:"Operaciones, equipos y seguridad en procesos de perforación de pozos."},
  {id:16,title:"Producción de Petróleo y Gas",author:"Boyun Guo",category:"ingenierias",program:"ingenieria-petroleos",area:"Producción",code:"622.338 GUO",isbn:"978-0-12-809374-0",year:2020,totalCopies:2,availableCopies:1,location:"Bloque D · Estante IP-03 · Nivel 2",badge:"Disponible",returnDate:null,synopsis:"Sistemas de levantamiento, separación, transporte y manejo de producción."},

  {id:17,title:"Anatomía Veterinaria",author:"Klaus-Dieter Budras",category:"salud-biologicas",program:"medicina-veterinaria-zootecnia",area:"Anatomía",code:"636.089 BUD",isbn:"978-3-89993-086-1",year:2021,totalCopies:4,availableCopies:2,location:"Bloque E · Estante MVZ-01 · Nivel 1",badge:"Más consultado",returnDate:null,synopsis:"Atlas anatómico para el estudio de especies domésticas."},
  {id:18,title:"Manual de Ganadería de Doble Propósito",author:"Carlos Lascano",category:"salud-biologicas",program:"medicina-veterinaria-zootecnia",area:"Producción Animal",code:"636.2 LAS",isbn:"978-958-694-167-7",year:2022,totalCopies:4,availableCopies:3,location:"Bloque E · Estante MVZ-02 · Nivel 2",badge:"Disponible",returnDate:null,synopsis:"Prácticas de manejo para producción de leche y carne en el trópico bajo."},
  {id:19,title:"Sanidad Animal Tropical",author:"Luis Villar",category:"salud-biologicas",program:"medicina-veterinaria-zootecnia",area:"Sanidad Animal",code:"636.089 VIL",isbn:"978-958-775-210-4",year:2020,totalCopies:3,availableCopies:1,location:"Bloque E · Estante MVZ-03 · Nivel 2",badge:"Recomendado",returnDate:null,synopsis:"Prevención, control y manejo de enfermedades frecuentes en producción animal."},
  {id:20,title:"Ecología: Conceptos y Aplicaciones",author:"Manuel C. Molles",category:"salud-biologicas",program:"biologia-ambiental",area:"Ecología",code:"577 MOL",isbn:"978-607-15-1406-8",year:2020,totalCopies:3,availableCopies:1,location:"Bloque F · Estante BA-01 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Relaciones ecológicas, poblaciones, comunidades y ecosistemas."},
  {id:21,title:"Biología de la Conservación",author:"Richard Primack",category:"salud-biologicas",program:"biologia-ambiental",area:"Conservación",code:"333.95 PRI",isbn:"978-1-60535-473-6",year:2019,totalCopies:3,availableCopies:2,location:"Bloque F · Estante BA-02 · Nivel 2",badge:"Recomendado",returnDate:null,synopsis:"Principios para proteger biodiversidad, especies amenazadas y ecosistemas."},
  {id:22,title:"Biodiversidad de la Orinoquía",author:"Instituto Humboldt",category:"salud-biologicas",program:"biologia-ambiental",area:"Biodiversidad",code:"333.951 HUM",isbn:"978-958-5418-22-4",year:2021,totalCopies:2,availableCopies:1,location:"Bloque F · Estante BA-03 · Nivel 2",badge:"Regional",returnDate:null,synopsis:"Inventario y análisis de ecosistemas, especies y procesos ecológicos de la Orinoquía."},

  {id:23,title:"Administración Estratégica",author:"Fred R. David",category:"administrativas-economicas",program:"administracion-empresas",area:"Estrategia",code:"658.4 DAV",isbn:"978-607-32-3886-1",year:2020,totalCopies:5,availableCopies:3,location:"Bloque G · Estante AE-01 · Nivel 1",badge:"Más consultado",returnDate:null,synopsis:"Formulación, implementación y evaluación de estrategias empresariales."},
  {id:24,title:"Gerencia del Talento Humano",author:"Idalberto Chiavenato",category:"administrativas-economicas",program:"administracion-empresas",area:"Talento Humano",code:"658.3 CHI",isbn:"978-958-41-0518-7",year:2019,totalCopies:4,availableCopies:2,location:"Bloque G · Estante AE-02 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Procesos de selección, desarrollo y retención del talento humano."},
  {id:25,title:"Fundamentos de Marketing",author:"Philip Kotler",category:"administrativas-economicas",program:"administracion-empresas",area:"Mercadeo",code:"658.8 KOT",isbn:"978-607-32-3845-8",year:2021,totalCopies:3,availableCopies:1,location:"Bloque G · Estante AE-03 · Nivel 2",badge:"Recomendado",returnDate:null,synopsis:"Conceptos esenciales de mercado, consumidor, producto, precio, plaza y promoción."},
  {id:26,title:"Negocios Internacionales",author:"Charles W. L. Hill",category:"administrativas-economicas",program:"administracion-negocios-internacionales",area:"Comercio Exterior",code:"658.18 HIL",isbn:"978-607-15-1470-9",year:2021,totalCopies:3,availableCopies:2,location:"Bloque H · Estante ANI-01 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Entorno global, comercio internacional y estrategias de entrada a mercados."},
  {id:27,title:"Marketing Internacional",author:"Philip Cateora",category:"administrativas-economicas",program:"administracion-negocios-internacionales",area:"Marketing Internacional",code:"658.84 CAT",isbn:"978-607-15-1173-9",year:2020,totalCopies:2,availableCopies:1,location:"Bloque H · Estante ANI-02 · Nivel 2",badge:"Disponible",returnDate:null,synopsis:"Estrategias de mercadeo para empresas que compiten en mercados globales."},
  {id:28,title:"Logística Internacional",author:"Douglas Long",category:"administrativas-economicas",program:"administracion-negocios-internacionales",area:"Logística",code:"658.7 LON",isbn:"978-958-682-945-6",year:2019,totalCopies:2,availableCopies:0,location:"Bloque H · Estante ANI-03 · Nivel 2",badge:"Prestado",returnDate:"27 de junio de 2026",synopsis:"Cadena de suministro, transporte, distribución y operaciones logísticas internacionales."},
  {id:29,title:"Contabilidad Financiera",author:"Gerardo Guajardo",category:"administrativas-economicas",program:"contaduria-publica",area:"Contabilidad",code:"657 GUA",isbn:"978-607-15-1222-4",year:2022,totalCopies:4,availableCopies:2,location:"Bloque I · Estante CP-01 · Nivel 1",badge:"Disponible",returnDate:null,synopsis:"Estados financieros, registro contable y análisis de información financiera."},
  {id:30,title:"Auditoría: Un Enfoque Integral",author:"Alvin A. Arens",category:"administrativas-economicas",program:"contaduria-publica",area:"Auditoría",code:"657.45 ARE",isbn:"978-607-32-3603-4",year:2019,totalCopies:3,availableCopies:0,location:"Bloque I · Estante CP-02 · Nivel 2",badge:"Prestado",returnDate:"24 de junio de 2026",synopsis:"Planeación, evidencia, control interno e informes de auditoría."},
  {id:31,title:"Fundamentos de Tributaria",author:"Julio Roberto Piza",category:"administrativas-economicas",program:"contaduria-publica",area:"Tributaria",code:"336.2 PIZ",isbn:"978-958-772-830-7",year:2020,totalCopies:2,availableCopies:1,location:"Bloque I · Estante CP-03 · Nivel 3",badge:"Consulta en sala",returnDate:null,synopsis:"Elementos básicos del sistema tributario colombiano y obligaciones fiscales."},
  {id:32,title:"Principios de Economía",author:"N. Gregory Mankiw",category:"administrativas-economicas",program:"economia",area:"Microeconomía",code:"330 MAN",isbn:"978-607-526-669-7",year:2021,totalCopies:4,availableCopies:2,location:"Bloque J · Estante ECO-01 · Nivel 1",badge:"Más consultado",returnDate:null,synopsis:"Mercados, oferta, demanda, elasticidad, bienestar y comportamiento económico."},
  {id:33,title:"Macroeconomía",author:"Olivier Blanchard",category:"administrativas-economicas",program:"economia",area:"Macroeconomía",code:"339 BLA",isbn:"978-607-32-4030-7",year:2020,totalCopies:3,availableCopies:1,location:"Bloque J · Estante ECO-02 · Nivel 2",badge:"Disponible",returnDate:null,synopsis:"PIB, inflación, desempleo, política fiscal, política monetaria y crecimiento."},
  {id:34,title:"Economía Colombiana",author:"Salomón Kalmanovitz",category:"administrativas-economicas",program:"economia",area:"Economía Colombiana",code:"330.986 KAL",isbn:"978-958-42-6808-0",year:2018,totalCopies:2,availableCopies:1,location:"Bloque J · Estante ECO-03 · Nivel 2",badge:"Regional",returnDate:null,synopsis:"Procesos históricos, productivos y sociales de la economía colombiana."},

  {id:35,title:"Derecho Constitucional Colombiano",author:"Manuel Restrepo",category:"humanidades-juridicas",program:"derecho",area:"Constitucional",code:"342.86 RES",isbn:"978-958-35-1092-0",year:2021,totalCopies:4,availableCopies:2,location:"Bloque K · Estante DER-01 · Nivel 1",badge:"Más consultado",returnDate:null,synopsis:"Principios, estructura y aplicación de la Constitución Política de Colombia."},
  {id:36,title:"Fundamentos de Derecho Civil",author:"Arturo Valencia Zea",category:"humanidades-juridicas",program:"derecho",area:"Civil",code:"346 VAL",isbn:"978-958-35-1010-4",year:2019,totalCopies:3,availableCopies:0,location:"Bloque K · Estante DER-02 · Nivel 2",badge:"Prestado",returnDate:"26 de junio de 2026",synopsis:"Obligaciones, contratos y derechos reales para cursos introductorios de Derecho Civil."},
  {id:37,title:"Introducción al Derecho Procesal",author:"Hernando Devis Echandía",category:"humanidades-juridicas",program:"derecho",area:"Procesal",code:"347.05 DEV",isbn:"978-958-35-1201-6",year:2018,totalCopies:2,availableCopies:1,location:"Bloque K · Estante DER-03 · Nivel 3",badge:"Disponible",returnDate:null,synopsis:"Etapas básicas del proceso judicial colombiano y conceptos procesales fundamentales."},
  {id:38,title:"Arquitectura: Forma, Espacio y Orden",author:"Francis D. K. Ching",category:"humanidades-juridicas",program:"arquitectura",area:"Diseño",code:"720.1 CHI",isbn:"978-84-252-2344-9",year:2020,totalCopies:3,availableCopies:2,location:"Bloque L · Estante ARQ-01 · Nivel 1",badge:"Recomendado",returnDate:null,synopsis:"Principios visuales, espaciales y compositivos de la arquitectura."},
  {id:39,title:"Urbanismo y Ordenamiento Territorial",author:"Jordi Borja",category:"humanidades-juridicas",program:"arquitectura",area:"Urbanismo",code:"711 BOR",isbn:"978-84-7658-755-2",year:2019,totalCopies:2,availableCopies:1,location:"Bloque L · Estante ARQ-02 · Nivel 2",badge:"Disponible",returnDate:null,synopsis:"Conceptos de ciudad, espacio público, planificación urbana y territorio."},
  {id:40,title:"Materiales y Sistemas Constructivos",author:"Edward Allen",category:"humanidades-juridicas",program:"arquitectura",area:"Construcción",code:"721 ALL",isbn:"978-84-252-2832-1",year:2021,totalCopies:2,availableCopies:1,location:"Bloque L · Estante ARQ-03 · Nivel 2",badge:"Nuevo",returnDate:null,synopsis:"Relación entre materiales, sistemas constructivos, diseño y desempeño técnico."}
];
