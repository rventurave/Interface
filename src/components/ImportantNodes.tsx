import type { Node } from '@xyflow/react';

interface ImportantNodesProps {
  nodes: Node[];
  onSelectNode: (id: string) => void;
  onToggleImportant: (id: string) => void;
}

export default function ImportantNodes({ nodes, onSelectNode, onToggleImportant }: ImportantNodesProps) {
  const importantNodes = nodes.filter((node) => node.data.important && !node.data.isAddResearchArea);

  return (
    <section aria-label="Nodos importantes" className="mt-6 border-t border-white/10 pt-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-white/85">
        <span aria-hidden="true" className="text-amber-300">★</span>
        Nodos importantes
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-white/60">{importantNodes.length}</span>
      </h3>
      {importantNodes.length === 0 ? (
        <p className="mt-2 text-sm text-white/50">Aún no hay nodos importantes.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {importantNodes.map((node) => {
            const label = String(node.data.label);
            return (
              <li key={node.id} className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`Abrir chat de ${label}`}
                  aria-current={node.data.isChatActive ? 'true' : undefined}
                  className="min-w-0 flex-1 break-words rounded-xl px-3 py-2.5 text-left text-sm text-white/80 transition-colors hover:bg-primary/10 hover:text-white aria-[current=true]:text-green-300"
                >
                  {label}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleImportant(node.id)}
                  aria-label={`Quitar marca de importante de ${label}`}
                  title="Quitar de importantes"
                  className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
