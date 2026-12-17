export interface ComputingTopic {
  id: string;
  label: string;
  aliases: string[];
  parents: string[];
  suggestions?: string[];
}

// Las relaciones van del tema o curso hacia su área de conocimiento.
export const COMPUTING_TOPICS: ComputingTopic[] = [
  { id: 'computacion', label: 'Ciencias de la Computación', aliases: ['computacion', 'informatica', 'computing', 'computer science'], parents: [], suggestions: ['programacion', 'algoritmos'] },
  { id: 'programacion', label: 'Programación', aliases: ['programar', 'programacion', 'coding'], parents: ['computacion'], suggestions: ['algoritmos', 'estructuras'] },
  { id: 'python', label: 'Python', aliases: ['python'], parents: ['programacion'] },
  { id: 'java', label: 'Java', aliases: ['java'], parents: ['programacion'] },
  { id: 'javascript', label: 'JavaScript', aliases: ['javascript', 'js', 'typescript', 'ts'], parents: ['programacion', 'web'] },
  { id: 'cpp', label: 'C++', aliases: ['c++', 'cpp'], parents: ['programacion'] },
  { id: 'csharp', label: 'C#', aliases: ['c#', 'csharp'], parents: ['programacion'] },
  { id: 'algoritmos', label: 'Algoritmos', aliases: ['algoritmo', 'algoritmos', 'algorithm', 'algorithms'], parents: ['programacion'] },
  { id: 'estructuras', label: 'Estructuras de Datos', aliases: ['estructuras de datos', 'listas enlazadas', 'arboles binarios', 'data structures'], parents: ['algoritmos'] },
  { id: 'web', label: 'Desarrollo Web', aliases: ['web', 'paginas web', 'sitios web', 'frontend', 'front end', 'backend', 'back end', 'fullstack'], parents: ['computacion'], suggestions: ['html', 'javascript'] },
  { id: 'html', label: 'HTML y CSS', aliases: ['html', 'css', 'maquetacion'], parents: ['web'] },
  { id: 'react', label: 'React', aliases: ['react', 'reactjs', 'nextjs', 'next.js'], parents: ['javascript'] },
  { id: 'apis', label: 'Desarrollo de APIs', aliases: ['api', 'apis', 'rest', 'graphql', 'node.js', 'nodejs', 'django', 'fastapi'], parents: ['web', 'software'] },
  { id: 'movil', label: 'Desarrollo Móvil', aliases: ['movil', 'moviles', 'android', 'ios', 'flutter', 'kotlin', 'swift', 'apps', 'aplicaciones moviles'], parents: ['programacion'], suggestions: ['interfaces'] },
  { id: 'ia', label: 'Inteligencia Artificial', aliases: ['ia', 'inteligencia artificial', 'artificial intelligence', 'ai'], parents: ['computacion'], suggestions: ['ml', 'python'] },
  { id: 'ml', label: 'Aprendizaje Automático', aliases: ['machine learning', 'aprendizaje automatico', 'aprendizaje de maquina', 'ml', 'prediccion', 'modelos predictivos'], parents: ['ia', 'datos'] },
  { id: 'deep-learning', label: 'Redes Neuronales', aliases: ['redes neuronales', 'red neuronal', 'deep learning', 'aprendizaje profundo', 'tensorflow', 'pytorch'], parents: ['ml'] },
  { id: 'nlp', label: 'Procesamiento de Lenguaje Natural', aliases: ['nlp', 'pln', 'lenguaje natural', 'chatbot', 'chatbots', 'llm', 'llms', 'chatgpt'], parents: ['ia'] },
  { id: 'vision', label: 'Visión por Computadora', aliases: ['vision artificial', 'vision por computadora', 'vision computacional', 'computer vision', 'reconocimiento de imagenes', 'opencv'], parents: ['ia'] },
  { id: 'robotica', label: 'Robótica', aliases: ['robotica', 'robot', 'robots', 'robotics', 'drones'], parents: ['ia', 'hardware'] },
  { id: 'datos', label: 'Ciencia de Datos', aliases: ['ciencia de datos', 'data science', 'analisis de datos', 'analitica', 'big data'], parents: ['computacion'], suggestions: ['estadistica', 'python'] },
  { id: 'estadistica', label: 'Estadística y Probabilidad', aliases: ['estadistica', 'probabilidad', 'statistics'], parents: ['matematicas', 'datos'] },
  { id: 'bd', label: 'Bases de Datos', aliases: ['bases de datos', 'base de datos', 'database', 'databases', 'bd'], parents: ['computacion'], suggestions: ['sql', 'modelado'] },
  { id: 'sql', label: 'SQL', aliases: ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite'], parents: ['bd'] },
  { id: 'nosql', label: 'Bases de Datos NoSQL', aliases: ['nosql', 'mongodb', 'redis', 'cassandra'], parents: ['bd'] },
  { id: 'modelado', label: 'Modelado de Datos', aliases: ['modelado de datos', 'entidad relacion', 'normalizacion'], parents: ['bd'] },
  { id: 'software', label: 'Ingeniería de Software', aliases: ['ingenieria de software', 'desarrollo de software', 'software engineering'], parents: ['computacion'], suggestions: ['pruebas', 'arquitectura'] },
  { id: 'pruebas', label: 'Pruebas de Software', aliases: ['testing', 'pruebas de software', 'pruebas unitarias', 'qa', 'calidad de software'], parents: ['software'] },
  { id: 'arquitectura', label: 'Arquitectura de Software', aliases: ['arquitectura de software', 'microservicios', 'patrones de diseno', 'design patterns'], parents: ['software'] },
  { id: 'git', label: 'Control de Versiones con Git', aliases: ['git', 'github', 'gitlab', 'control de versiones'], parents: ['software'] },
  { id: 'seguridad', label: 'Ciberseguridad', aliases: ['ciberseguridad', 'seguridad informatica', 'seguridad', 'cybersecurity', 'hacking', 'pentesting'], parents: ['computacion'], suggestions: ['criptografia', 'redes'] },
  { id: 'criptografia', label: 'Criptografía', aliases: ['criptografia', 'cifrado', 'encriptacion', 'cryptography'], parents: ['seguridad', 'matematicas'] },
  { id: 'redes', label: 'Redes de Computadoras', aliases: ['redes', 'redes de computadoras', 'networking', 'tcp', 'ip', 'internet', 'routers'], parents: ['computacion'], suggestions: ['sistemas'] },
  { id: 'sistemas', label: 'Sistemas Operativos', aliases: ['sistemas operativos', 'sistema operativo', 'linux', 'unix', 'windows'], parents: ['computacion'], suggestions: ['concurrencia'] },
  { id: 'concurrencia', label: 'Programación Concurrente', aliases: ['concurrencia', 'hilos', 'threads', 'programacion paralela', 'paralelismo'], parents: ['sistemas', 'programacion'] },
  { id: 'cloud', label: 'Computación en la Nube', aliases: ['cloud', 'nube', 'aws', 'azure', 'google cloud', 'gcp'], parents: ['computacion'], suggestions: ['distribuidos', 'devops'] },
  { id: 'distribuidos', label: 'Sistemas Distribuidos', aliases: ['sistemas distribuidos', 'computacion distribuida'], parents: ['redes'] },
  { id: 'devops', label: 'DevOps', aliases: ['devops', 'docker', 'kubernetes', 'ci cd', 'integracion continua'], parents: ['software', 'sistemas'] },
  { id: 'interfaces', label: 'Interacción Humano Computador', aliases: ['ihc', 'hci', 'ux', 'ui', 'usabilidad', 'interfaces', 'experiencia de usuario', 'interaccion humano computador', 'interaccion humano computadora', 'diseno de interfaces'], parents: ['computacion'], suggestions: ['accesibilidad'] },
  { id: 'accesibilidad', label: 'Accesibilidad Digital', aliases: ['accesibilidad', 'diseno inclusivo', 'lectores de pantalla'], parents: ['interfaces'] },
  { id: 'hardware', label: 'Arquitectura de Computadoras', aliases: ['hardware', 'arquitectura de computadoras', 'procesadores', 'circuitos', 'electronica'], parents: ['computacion'], suggestions: ['embebidos'] },
  { id: 'embebidos', label: 'Sistemas Embebidos e IoT', aliases: ['iot', 'internet de las cosas', 'arduino', 'raspberry pi', 'sistemas embebidos'], parents: ['hardware'] },
  { id: 'matematicas', label: 'Matemáticas para Computación', aliases: ['matematicas', 'matematica'], parents: ['computacion'], suggestions: ['discreta', 'algebra'] },
  { id: 'discreta', label: 'Matemática Discreta', aliases: ['matematica discreta', 'matematicas discretas', 'logica', 'combinatoria', 'teoria de grafos', 'grafos'], parents: ['matematicas', 'algoritmos'] },
  { id: 'algebra', label: 'Álgebra Lineal', aliases: ['algebra lineal', 'matrices', 'vectores'], parents: ['matematicas'] },
  { id: 'calculo', label: 'Cálculo', aliases: ['calculo', 'derivadas', 'integrales'], parents: ['matematicas'] },
  { id: 'graficos', label: 'Computación Gráfica', aliases: ['computacion grafica', 'graficos', 'renderizado', 'opengl', 'modelado 3d'], parents: ['computacion'], suggestions: ['algebra'] },
  { id: 'videojuegos', label: 'Desarrollo de Videojuegos', aliases: ['videojuegos', 'videojuego', 'juegos', 'unity', 'unreal', 'godot', 'gamedev'], parents: ['graficos', 'programacion'] },
];

export function normalizeTopicText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9+#]+/g, ' ').trim();
}

export function findComputingTopics(text: string): ComputingTopic[] {
  const normalized = ` ${normalizeTopicText(text)} `;
  const matches = COMPUTING_TOPICS.filter((topic) => topic.aliases.some(
    (alias) => normalized.includes(` ${normalizeTopicText(alias)} `),
  ));
  const selected = new Map<string, ComputingTopic>();
  const include = (id: string) => {
    if (selected.has(id)) return;
    const topic = COMPUTING_TOPICS.find((entry) => entry.id === id);
    if (!topic) return;
    selected.set(id, topic);
    topic.parents.forEach(include);
  };
  for (const topic of matches) {
    include(topic.id);
    topic.suggestions?.forEach(include);
  }
  return [...selected.values()];
}
