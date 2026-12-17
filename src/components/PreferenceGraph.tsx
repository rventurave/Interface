import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeTypes,
  type OnNodeDrag,
  type OnNodesChange,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import PreferenceNodeMenu from './PreferenceNodeMenu';
import ProfileNode from './ProfileNode';
import AddResearchAreaDialog from './AddResearchAreaDialog';
import { KIND_COLORS, type ProfileNodeData } from '../types/graph';

const nodeTypes = { profile: ProfileNode } satisfies NodeTypes;

interface PreferenceGraphProps {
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

export default function PreferenceGraph({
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
}: PreferenceGraphProps) {
  const [addingParentId, setAddingParentId] = useState<string | null>(null);
  const addingParent = nodes.find((node) => node.id === addingParentId);
  const instanceRef = useRef<ReactFlowInstance | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; node: Node } | null>(
    null,
  );

  const visibleNodeCount = nodes.filter((node) => !node.hidden).length;

  useEffect(() => {
    // Reencuadra también cuando la simulación ya ha separado los nodos nuevos.
    const timers = [900, 2500].map((delay) => window.setTimeout(() => {
      instanceRef.current?.fitView({ padding: 0.2 });
    }, delay));
    return () => timers.forEach(window.clearTimeout);
  }, [visibleNodeCount]);

  const closeMenu = useCallback(() => setMenu(null), []);

  const handleNodeContextMenu = useCallback(
    (event: ReactMouseEvent, node: Node) => {
      event.preventDefault();
      if (node.data.isAddResearchArea) {
        setAddingParentId(String(node.data.researchParentId));
        return;
      }
      setMenu({ x: event.clientX, y: event.clientY, node });
    },
    [],
  );

  const menuData = menu
    ? (menu.node.data as unknown as ProfileNodeData)
    : null;

  return (
    <div className="glow-card map-frame map-frame--profile h-[524px] w-full overflow-hidden lg:h-[544px]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        onNodeDragStart={onNodeDragStart}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={(_event, node) => {
          closeMenu();
          if (node.data.isAddResearchArea) {
            setAddingParentId(String(node.data.researchParentId));
          } else {
            onSelectNode(node.id);
          }
        }}
        onNodeContextMenu={handleNodeContextMenu}
        onPaneClick={closeMenu}
        onInit={(instance) => {
          instanceRef.current = instance;
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#3b2a63" gap={24} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(node) => node.data.isChatActive ? '#22C55E' : node.data.isResearched ? '#FACC15' : KIND_COLORS[node.data.topicId === 'computacion' ? 'experience' : node.data.topicId ? 'knowledge' : (node.data as unknown as ProfileNodeData).kind]}
          maskColor="rgba(5,5,5,0.85)"
          pannable
          zoomable
          style={{ width: 120, height: 80, background: '#050505' }}
        />
      </ReactFlow>

      {addingParent && (
        <AddResearchAreaDialog
          parentLabel={String(addingParent.data.label)}
          onClose={() => setAddingParentId(null)}
          onSubmit={(label) => {
            onAddResearchArea(addingParent.id, label);
            setAddingParentId(null);
          }}
        />
      )}
      {menu && menuData && (
        <PreferenceNodeMenu
          x={menu.x}
          y={menu.y}
          label={menuData.label}
          isImportant={menuData.important ?? false}
          isResearchExpanded={menuData.isResearchExpanded ?? nodes.some((node) =>
            node.data.researchParentId === menu.node.id && !node.hidden,
          )}
          onClose={closeMenu}
          onExpandResearch={() => {
            onExpandResearch(menu.node.id);
            closeMenu();
          }}
          onToggleImportant={() => {
            onToggleImportant(menu.node.id);
            closeMenu();
          }}
          onDelete={() => {
            onDeleteNode(menu.node.id);
            closeMenu();
          }}
        />
      )}
    </div>
  );
}
