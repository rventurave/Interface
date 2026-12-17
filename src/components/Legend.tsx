import { KIND_COLORS } from '../types/graph';

const ITEMS = [
  { label: 'Carrera', color: KIND_COLORS.experience },
  { label: 'Sin consultas', color: KIND_COLORS.knowledge },
  { label: 'Chat activo', color: '#22C55E' },
  { label: 'Investigado', color: '#FACC15' },
];

export default function Legend() {
  return (
    <ul aria-label="Leyenda del grafo" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
      {ITEMS.map(({ label, color }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
          {label}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg aria-hidden="true" viewBox="0 0 44 44" className="h-4 w-4 text-violet-400">
          <polygon points="22,1 38.42,8.91 42.47,26.67 31.11,40.92 12.89,40.92 1.53,26.67 5.58,8.91" fill="none" stroke="currentColor" strokeWidth="4" />
        </svg>
        Área de investigación
      </li>
    </ul>
  );
}
