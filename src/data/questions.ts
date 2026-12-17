export interface Question {
  id: string;
  title: string;
  description: string;
}

export const QUESTIONS_POOL: Question[] = [
  {
    id: 'q-cursos',
    title: '¿Qué cursos te gustan más?',
    description: 'Menciona cursos y qué te llama la atención de ellos.',
  },
  {
    id: 'q-fortalezas',
    title: '¿En qué temas destacas?',
    description: 'Cuéntanos qué conocimientos te gustaría aprovechar al investigar.',
  },
  {
    id: 'q-curiosidad',
    title: '¿Qué temas despiertan tu curiosidad?',
    description: 'Puede ser algo que viste en clase y te dejó con curiosidad.',
  },
  {
    id: 'q-proyectos',
    title: '¿Qué proyectos has disfrutado realizar?',
    description: 'Describe el proyecto, sus herramientas y la parte que más te gustó.',
  },
  {
    id: 'q-problemas',
    title: '¿Qué problema te gustaría resolver?',
    description: 'Piensa en una dificultad de tu universidad, comunidad o trabajo.',
  },
  {
    id: 'q-habilidades',
    title: '¿Qué habilidades te gustaría desarrollar?',
    description: 'Cuéntanos qué habilidades te gustaría adquirir o fortalecer.',
  },
  {
    id: 'q-investigar',
    title: '¿Qué tema te gustaría investigar?',
    description: 'Menciona un tema o área que quieras explorar en tu investigación.',
  },
  {
    id: 'q-aplicacion',
    title: '¿Dónde te gustaría aplicar tus conocimientos?',
    description: 'Por ejemplo: educación, salud, medioambiente o videojuegos.',
  },
  {
    id: 'q-mejorar',
    title: '¿Qué te gustaría crear o mejorar?',
    description: 'Cuéntanos qué cambiarías y qué tema de computación podría ayudarte.',
  },
];

export function pickQuestions(
  count: number,
  excludeIds: string[] = [],
): Question[] {
  const available = QUESTIONS_POOL.filter((q) => !excludeIds.includes(q.id));
  const shuffled = [...available].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
