import { normalizeTopicText } from './computingTopics';

export interface ResearchArea {
  id: string;
  label: string;
  topics: string[];
}

// Catálogo proporcionado para recomendar áreas de investigación.
export const RESEARCH_AREAS: ResearchArea[] = [
  { id: 'ia', label: 'Inteligencia Artificial', topics: ['Agentes inteligentes', 'Razonamiento', 'Sistemas expertos'] },
  { id: 'ml', label: 'Aprendizaje Automático', topics: ['Machine Learning', 'Deep Learning', 'Aprendizaje por refuerzo'] },
  { id: 'datos', label: 'Ciencia de Datos', topics: ['Minería de datos', 'Análisis predictivo', 'Big Data'] },
  { id: 'vision', label: 'Visión por Computadora', topics: ['Reconocimiento de objetos', 'Procesamiento de imágenes'] },
  { id: 'nlp', label: 'Procesamiento del Lenguaje Natural', topics: ['Chatbots', 'Traducción automática', 'Modelos de lenguaje'] },
  { id: 'hci', label: 'Interacción Humano-Computador (HCI)', topics: ['Usabilidad', 'Experiencia de usuario', 'Accesibilidad', 'Eye tracking'] },
  { id: 'software', label: 'Ingeniería de Software', topics: ['Arquitectura', 'Calidad', 'Pruebas', 'Mantenimiento de software'] },
  { id: 'seguridad', label: 'Ciberseguridad', topics: ['Criptografía', 'Privacidad', 'Detección de amenazas'] },
  { id: 'paralela', label: 'Computación Paralela y Distribuida', topics: ['GPU', 'HPC', 'Optimización del rendimiento'] },
  { id: 'hardware', label: 'Arquitectura de Computadores', topics: ['Procesadores', 'Memorias', 'Planificación de instrucciones'] },
  { id: 'redes', label: 'Redes y Comunicaciones', topics: ['Protocolos', 'Redes inalámbricas', 'Comunicaciones móviles'] },
  { id: 'sistemas', label: 'Sistemas Operativos', topics: ['Gestión de recursos', 'Procesos', 'Planificación', 'Virtualización'] },
  { id: 'bd', label: 'Bases de Datos', topics: ['Almacenamiento', 'Recuperación', 'Gestión de información'] },
  { id: 'cloud', label: 'Computación en la Nube', topics: ['Cloud Computing', 'Edge Computing', 'Fog Computing'] },
  { id: 'iot', label: 'Internet de las Cosas (IoT)', topics: ['Sensores', 'Dispositivos inteligentes', 'Automatización'] },
  { id: 'robotica', label: 'Robótica', topics: ['Robots autónomos', 'Navegación', 'Sistemas de control'] },
  { id: 'graficos', label: 'Computación Gráfica', topics: ['Renderizado', 'Modelado 3D', 'Animación'] },
  { id: 'vr', label: 'Realidad Virtual y Aumentada', topics: ['Entornos inmersivos', 'Realidad mixta', 'Simulaciones'] },
  { id: 'algoritmos', label: 'Algoritmos y Estructuras de Datos', topics: ['Diseño', 'Análisis', 'Optimización de algoritmos'] },
  { id: 'teoria', label: 'Teoría de la Computación', topics: ['Autómatas', 'Computabilidad', 'Complejidad computacional'] },
  { id: 'lenguajes', label: 'Lenguajes de Programación', topics: ['Compiladores', 'Intérpretes', 'Paradigmas de programación'] },
  { id: 'optimizacion', label: 'Optimización Computacional', topics: ['Metaheurísticas', 'Algoritmos evolutivos', 'Optimización multiobjetivo'] },
  { id: 'cuantica', label: 'Computación Cuántica', topics: ['Algoritmos cuánticos', 'Simulación', 'Criptografía cuántica'] },
  { id: 'bioinformatica', label: 'Bioinformática', topics: ['Genómica', 'Análisis de datos biológicos'] },
  { id: 'medica', label: 'Informática Médica', topics: ['Predicción de enfermedades', 'Diagnóstico asistido por computadora'] },
  { id: 'recuperacion', label: 'Recuperación de Información', topics: ['Motores de búsqueda', 'Sistemas de recomendación'] },
  { id: 'educativa', label: 'Computación Educativa', topics: ['Sistemas de aprendizaje', 'Tutores inteligentes'] },
  { id: 'ubicua', label: 'Computación Ubicua', topics: ['Entornos inteligentes', 'Dispositivos portátiles'] },
  { id: 'sostenible', label: 'Computación Sostenible', topics: ['Eficiencia energética', 'Green Computing'] },
  { id: 'cientifica', label: 'Computación Científica', topics: ['Simulación', 'Modelamiento matemático', 'Métodos numéricos'] },
  { id: 'embebidos', label: 'Sistemas Embebidos', topics: ['Microcontroladores', 'Sistemas de tiempo real'] },
  { id: 'blockchain', label: 'Blockchain', topics: ['Contratos inteligentes', 'Sistemas descentralizados'] },
  { id: 'afectiva', label: 'Computación Afectiva', topics: ['Reconocimiento de emociones', 'Interacción emocional'] },
  { id: 'social', label: 'Computación Social', topics: ['Redes sociales', 'Comportamiento digital', 'Colaboración'] },
  { id: 'xai', label: 'Inteligencia Artificial Explicable (XAI)', topics: [] },
];

const RECOMMENDATIONS: Record<string, [string, string]> = {
  computacion: ['ia', 'software'], programacion: ['lenguajes', 'software'],
  python: ['datos', 'ml'], java: ['software', 'lenguajes'], javascript: ['software', 'hci'],
  cpp: ['paralela', 'sistemas'], csharp: ['software', 'graficos'], algoritmos: ['algoritmos', 'optimizacion'],
  estructuras: ['algoritmos', 'bd'], web: ['hci', 'software'], html: ['hci', 'educativa'],
  react: ['hci', 'software'], apis: ['software', 'seguridad'], movil: ['ubicua', 'hci'],
  ia: ['ml', 'xai'], ml: ['datos', 'xai'], 'deep-learning': ['vision', 'nlp'],
  nlp: ['recuperacion', 'ia'], vision: ['ml', 'medica'], robotica: ['ia', 'embebidos'],
  datos: ['ml', 'bd'], estadistica: ['datos', 'cientifica'], bd: ['recuperacion', 'datos'],
  sql: ['bd', 'recuperacion'], nosql: ['bd', 'paralela'], modelado: ['bd', 'datos'],
  software: ['lenguajes', 'hci'], pruebas: ['software', 'seguridad'], arquitectura: ['software', 'paralela'],
  git: ['software', 'social'], seguridad: ['redes', 'blockchain'], criptografia: ['seguridad', 'cuantica'],
  redes: ['iot', 'cloud'], sistemas: ['hardware', 'paralela'], concurrencia: ['paralela', 'sistemas'],
  cloud: ['paralela', 'sostenible'], distribuidos: ['paralela', 'cloud'], devops: ['cloud', 'software'],
  interfaces: ['hci', 'afectiva'], accesibilidad: ['hci', 'educativa'], hardware: ['embebidos', 'sostenible'],
  embebidos: ['iot', 'robotica'], matematicas: ['cientifica', 'optimizacion'], discreta: ['teoria', 'algoritmos'],
  algebra: ['ml', 'graficos'], calculo: ['cientifica', 'optimizacion'], graficos: ['vr', 'vision'],
  videojuegos: ['graficos', 'vr'],
};

export function getResearchAreas(topicId: string | undefined, label: string, areaId?: string): ResearchArea[] {
  // Los cursos tienen asociaciones explícitas; las áreas y entradas propias se comparan con el catálogo.
  const preferred = !areaId && topicId ? RECOMMENDATIONS[topicId] : undefined;
  if (preferred) return preferred.map((id) => RESEARCH_AREAS.find((area) => area.id === id)!);

  const sourceArea = RESEARCH_AREAS.find((area) => area.id === areaId);
  const words = new Set(normalizeTopicText(`${label} ${sourceArea?.topics.join(' ') ?? ''}`)
    .split(' ').filter((word) => word.length > 3));
  return RESEARCH_AREAS.filter((area) => area.id !== areaId).map((area) => ({
    area,
    score: normalizeTopicText(`${area.label} ${area.topics.join(' ')}`).split(' ')
      .filter((word) => words.has(word)).length,
  })).sort((a, b) => b.score - a.score).slice(0, 2).map(({ area }) => area);
}
