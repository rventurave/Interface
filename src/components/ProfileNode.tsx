import { memo } from 'react';
import ResearchAddNode from './ResearchAddNode';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  KIND_COLORS,
  NODE_RADIUS,
  type NodeKind,
  type ProfileNodeData,
} from '../types/graph';

const KIND_STYLES: Record<NodeKind, { text: string; bg: string; glow: string }> = {
  preference: { text: '#bbf7d0', bg: '#0a2315', glow: 'rgba(34,197,94,0.6)' },
  experience: { text: '#bfdbfe', bg: '#0b1c33', glow: 'rgba(59,130,246,0.6)' },
  knowledge: { text: '#e9d5ff', bg: '#1c1133', glow: 'rgba(139,92,246,0.45)' },
  information: { text: '#fde68a', bg: '#2a1c05', glow: 'rgba(245,158,11,0.55)' },
};

function ProfileNode({ data }: NodeProps) {
  if (data.isAddResearchArea) return <ResearchAddNode />;
  const { label, kind, score, important, isNew, isChatActive, isResearched, topicId, isResearchArea } = data as unknown as ProfileNodeData;
  const defaultKind = topicId === 'computacion' ? 'experience' : topicId ? 'knowledge' : kind;
  const color = isChatActive ? '#22C55E' : isResearched ? '#FACC15' : KIND_COLORS[defaultKind];
  const style = KIND_STYLES[isChatActive ? 'preference' : isResearched ? 'information' : defaultKind];
  const size = NODE_RADIUS * 2;

  return (
    <div data-research-area={isResearchArea ? 'true' : 'false'} data-researched={isResearched ? 'true' : 'false'} data-chat-active={isChatActive ? 'true' : 'false'} className="map-profile-node flex flex-col items-center" style={{ width: 136 }} title={`${label}.${isResearched ? ' Investigación realizada.' : ''} Clic: abrir chat. Clic derecho: opciones.`}>
      <div className="relative">
        {isNew && (
          <span
            aria-label="Nuevo en la última consulta"
            title="Agregado en la última consulta"
            className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-orange-400 px-2 py-0.5 text-[10px] font-bold leading-none tracking-wide text-black shadow-sm"
          >
            NEW
          </span>
        )}
        <div
          className={`map-circle relative flex items-center justify-center text-center font-semibold transition-transform hover:scale-105 ${isResearchArea ? '' : 'rounded-full border-2'}`}
          style={{
            outline: isChatActive && !isResearchArea ? '2px solid #22C55E' : undefined,
            outlineOffset: isChatActive ? 3 : undefined,
            width: size,
            height: size,
            color: style.text,
            borderColor: color,
            background: isResearchArea ? 'transparent' : style.bg,
            boxShadow: isResearchArea ? undefined : `0 0 8px ${style.glow}`,
            borderWidth: isResearchArea ? 0 : important ? 3 : 2,
            fontSize: 14,
          }}
        >
          {isResearchArea && (
            <svg
              aria-hidden="true"
              viewBox="0 0 44 44"
              className="absolute inset-0 h-full w-full overflow-visible"
              style={{ filter: `drop-shadow(0 0 4px ${style.glow})` }}
            >
              <polygon
                points="22,1 38.42,8.91 42.47,26.67 31.11,40.92 12.89,40.92 1.53,26.67 5.58,8.91"
                fill={style.bg}
                stroke={color}
                strokeWidth={isChatActive || important ? 3 : 2}
                strokeLinejoin="round"
              />
            </svg>
          )}
          <span className="relative">
            {score != null ? (
              `${score}%`
            ) : (
              <span className="block h-1.5 w-1.5 rounded-full" style={{ background: color }} />
            )}
          </span>
        </div>
        {important && (
          <span title="Marcado como importante" className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-black shadow">
            ★
          </span>
        )}
        <Handle
          type="target"
          position={Position.Top}
          style={{ background: color, border: '2px solid #050505' }}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          style={{ background: color, border: '2px solid #050505' }}
        />
      </div>
      <span className="map-node-label mt-1.5 w-full text-center text-base font-medium leading-snug text-white/85">
        {label}
      </span>
    </div>
  );
}

export default memo(ProfileNode);
