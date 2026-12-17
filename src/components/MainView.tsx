import { useEffect, useMemo, useRef, useState } from 'react';
import NodeChat from './exploration/NodeChat';
import GraphPanel from './GraphPanel';
import MainPanel from './MainPanel';
import ChatScrollArea from './ChatScrollArea';
import type { usePreferenceGraph } from '../hooks/usePreferenceGraph';

type PreferenceGraph = ReturnType<typeof usePreferenceGraph>;

interface MainViewProps {
  graph: PreferenceGraph;
}

export default function MainView({ graph }: MainViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const selectedNode = graph.nodes.find((node) => node.id === selectedNodeId && !node.hidden && !node.data.isAddResearchArea);

  useEffect(() => {
    if (selectedNodeId && !selectedNode) setSelectedNodeId(null);
  }, [selectedNodeId, selectedNode?.id]);

  const displayNodes = useMemo(() => graph.nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      isChatActive: node.id === selectedNode?.id,
    },
  })), [graph.nodes, selectedNode?.id]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 px-2 pb-3 pt-[4.25rem] lg:h-full lg:flex-row lg:p-3">
      <ChatScrollArea className="flex min-w-0 w-full flex-col rounded-2xl bg-[#090709] [&>section]:px-3 lg:h-full lg:w-[62.2%] lg:overflow-y-auto lg:[&>section]:px-8">
        <div ref={conversationRef} className="h-full">
          <div className={selectedNode ? 'hidden' : 'h-full'}>
            <MainPanel onSend={graph.addInterest} />
          </div>
          <div className={selectedNode ? 'h-full' : 'hidden'}>
            <section aria-label="Chat del nodo" className="research-conversation flex min-h-[36rem] flex-col px-3 py-6 lg:h-full lg:min-h-0 lg:px-8 lg:py-8">
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="mb-6 self-start rounded-lg px-3 py-2 text-sm text-violet-300 hover:bg-white/5"
              >
                ← Volver al chat principal
              </button>
              <NodeChat
                nodeId={selectedNode ? String(selectedNode.data.conversationId ?? selectedNode.id) : null}
                nodeLabel={selectedNode ? String(selectedNode.data.label) : null}
                onSendMessage={() => {
                  if (selectedNode) graph.markResearched(selectedNode.id);
                }}
                relatedTopics={selectedNode?.data.researchTopics as string[] | undefined}
                expanded
              />
            </section>
          </div>
        </div>
      </ChatScrollArea>

      <div data-gaze-expand className="flex min-w-0 w-full flex-col rounded-2xl bg-[#090709] [&>section]:px-3 lg:h-full lg:w-[37.8%] lg:overflow-y-auto lg:[&>section]:px-8">
        <GraphPanel
          nodes={displayNodes}
          edges={graph.edges}
          onNodesChange={graph.onNodesChange}
          onNodeDragStart={graph.onNodeDragStart}
          onNodeDrag={graph.onNodeDrag}
          onNodeDragStop={graph.onNodeDragStop}
          onSelectNode={(id) => {
            graph.revealNode(id);
            setSelectedNodeId(id);
            if (window.matchMedia('(max-width: 1023px)').matches) {
              conversationRef.current?.scrollIntoView({ block: 'start' });
            }
          }}
          onAddResearchArea={graph.addResearchArea}
          onExpandResearch={graph.expandResearch}
          onToggleImportant={graph.toggleImportant}
          onDeleteNode={graph.deleteNode}
        />
      </div>
    </div>
  );
}
