import { Handle, Position } from '@xyflow/react';

export default function ResearchAddNode() {
  return (
    <button type="button" aria-label="Agregar mi área de investigación" className="nodrag nopan flex w-[136px] flex-col items-center text-violet-300" title="Agregar mi propia área de investigación">
      <span className="relative flex h-11 w-11 items-center justify-center">
        <svg aria-hidden="true" viewBox="0 0 44 44" className="absolute inset-0 h-full w-full overflow-visible">
          <polygon points="22,1 38.42,8.91 42.47,26.67 31.11,40.92 12.89,40.92 1.53,26.67 5.58,8.91" fill="#1c1133" stroke="#8B5CF6" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        <span aria-hidden="true" className="relative text-2xl leading-none">+</span>
        <Handle type="target" position={Position.Top} style={{ background: '#8B5CF6', border: '2px solid #050505' }} />
        <Handle type="source" position={Position.Bottom} style={{ background: '#8B5CF6', border: '2px solid #050505' }} />
      </span>
      <span className="map-node-label mt-1.5 w-full text-center text-base font-medium leading-snug">Agregar mi área</span>
    </button>
  );
}
