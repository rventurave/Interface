import type { Edge, Node, OnNodeDrag, OnNodesChange } from '@xyflow/react';
import Legend from './Legend';
import ImportantNodes from './ImportantNodes';
import PreferenceGraph from './PreferenceGraph';

interface GraphPanelProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: OnNodesChange;
  onNodeDragStart: OnNodeDrag;
  onNodeDrag: OnNodeDrag;
  onNodeDragStop: OnNodeDrag;
  onAddResearchArea: (parentId: string, label: string) => void;
  onExpandResearch: (id: string) => void;
  onSelectNode: (id: string) => void;
  onToggleImportant: (id: string) => void;
  onDeleteNode: (id: string) => void;
}

export default function GraphPanel({
  nodes,
  edges,
  onNodesChange,
  onNodeDragStart,
  onNodeDrag,
  onNodeDragStop,
  onAddResearchArea,
  onExpandResearch,
  onSelectNode,
  onToggleImportant,
  onDeleteNode,
}: GraphPanelProps) {
  return (
    <section className="flex min-h-screen flex-col px-6 py-6 lg:min-h-0 lg:px-8 lg:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Tu perfil de investigación</h2>
        </div>
      </header>

      <div className="mt-6">
        <PreferenceGraph
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onNodeDragStart={onNodeDragStart}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
          onAddResearchArea={onAddResearchArea}
          onExpandResearch={onExpandResearch}
          onSelectNode={onSelectNode}
          onToggleImportant={onToggleImportant}
          onDeleteNode={onDeleteNode}
        />
      </div>

      <div className="mt-6">
        <Legend />
      </div>
      <ImportantNodes
        nodes={nodes}
        onSelectNode={onSelectNode}
        onToggleImportant={onToggleImportant}
      />
    </section>
  );
}
