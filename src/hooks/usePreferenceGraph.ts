import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useNodesState, type Node } from '@xyflow/react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationNodeDatum,
} from 'd3-force';
import type { NodeKind, ProfileNodeData } from '../types/graph';
import type { Area, Feedback } from '../types/exploration';
import { getResearchAreas } from '../data/researchAreas';
import { buildEdges } from '../utils/edges';
import { COMPUTING_TOPICS, findComputingTopics } from '../data/computingTopics';

interface ForceNode extends SimulationNodeDatum {
  id: string;
}

interface ForceLink {
  source: string;
  target: string;
}

function makeNode(
  kind: NodeKind,
  label: string,
  score: number | undefined,
  tags: string[],
): Node {
  const id = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    type: 'profile',
    position: { x: (Math.random() - 0.5) * 140, y: (Math.random() - 0.5) * 140 },
    data: { label, kind, score, tags, conversationId: id, isResearched: false },
  };
}

function updateResearchVisibility(nodes: Node[]): Node[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const visibility = new Map<string, boolean>();
  const isHidden = (node: Node): boolean => {
    if (visibility.has(node.id)) return visibility.get(node.id)!;
    const parentId = (node.data as unknown as ProfileNodeData).researchParentId;
    const parent = parentId ? byId.get(parentId) : undefined;
    const hidden = !!parentId && (!parent || parent.data.isResearchExpanded === false || isHidden(parent));
    visibility.set(node.id, hidden);
    return hidden;
  };
  return nodes.map((node) => {
    const hidden = isHidden(node);
    return !!node.hidden === hidden ? node : { ...node, hidden };
  });
}

export function usePreferenceGraph() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);

  const nodeSignature = useMemo(
    () =>
      nodes
        .map((node) => {
          const data = node.data as unknown as ProfileNodeData;
          return `${node.id}:${node.hidden}:${data.isResearchExpanded}:${data.label}:${data.score}:${(data.tags ?? []).join(',')}`;
        })
        .join('|'),
    [nodes],
  );

  const edges = useMemo(() => buildEdges(nodes), [nodeSignature]);

  const simulationRef = useRef<{
    sim: Simulation<ForceNode, ForceLink>;
    nodes: ForceNode[];
  } | null>(null);

  useEffect(() => {
    const forceNodes: ForceNode[] = nodes.filter((node) => !node.hidden).map((node) => ({
      id: node.id,
      x: node.position.x,
      y: node.position.y,
    }));

    const links: ForceLink[] = edges.map((edge) => ({
      source: edge.source,
      target: edge.target,
    }));

    const simulation = forceSimulation<ForceNode>(forceNodes)
      .force(
        'link',
        forceLink<ForceNode, ForceLink>(links)
          .id((d) => d.id)
          .distance(140)
          .strength(0.4),
      )
      .force('charge', forceManyBody<ForceNode>().strength(-320))
      .force('collide', forceCollide<ForceNode>().radius(64))
      .force('center', forceCenter(0, 0))
      .force('x', forceX<ForceNode>(0).strength(0.04))
      .force('y', forceY<ForceNode>(0).strength(0.04));

    simulation.on('tick', () => {
      setNodes((prev) =>
        prev.map((node) => {
          const forceNode = forceNodes.find((f) => f.id === node.id);
          return forceNode
            ? {
                ...node,
                position: {
                  x: forceNode.x ?? 0,
                  y: forceNode.y ?? 0,
                },
              }
            : node;
        }),
      );
    });

    simulationRef.current = { sim: simulation, nodes: forceNodes };

    return () => {
      simulation.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeSignature]);

  const handleNodeDragStart = useCallback((_event: MouseEvent | TouchEvent, node: Node) => {
    const current = simulationRef.current;
    if (!current) return;
    const forceNode = current.nodes.find((f) => f.id === node.id);
    if (forceNode) {
      forceNode.fx = forceNode.x;
      forceNode.fy = forceNode.y;
      current.sim.alphaTarget(0.3).restart();
    }
  }, []);

  const handleNodeDrag = useCallback((_event: MouseEvent | TouchEvent, node: Node) => {
    const current = simulationRef.current;
    if (!current) return;
    const forceNode = current.nodes.find((f) => f.id === node.id);
    if (forceNode) {
      forceNode.fx = node.position.x;
      forceNode.fy = node.position.y;
    }
  }, []);

  const handleNodeDragStop = useCallback((_event: MouseEvent | TouchEvent, node: Node) => {
    const current = simulationRef.current;
    if (!current) return;
    const forceNode = current.nodes.find((f) => f.id === node.id);
    if (forceNode) {
      forceNode.fx = null;
      forceNode.fy = null;
      current.sim.alphaTarget(0);
    }
  }, []);

  const addInterest = useCallback((text: string) => {
    const topics = findComputingTopics(text);
    setNodes((prev) => {
      const existing = new Set(prev.map((node) => node.data.topicId));
      const additions = topics.filter((topic) => !existing.has(topic.id)).map((topic) => {
        const tags = topic.parents.map((id) =>
          COMPUTING_TOPICS.find((entry) => entry.id === id)!.label,
        );
        const node = makeNode(topic.parents.length === 0 ? 'information' : 'knowledge', topic.label, undefined, tags);
        return {
          ...node,
          id: `topic-${topic.id}`,
          data: { ...node.data, topicId: topic.id, parentTopicIds: topic.parents, isNew: true },
        };
      });
      const previousNodes = prev.map((node) => node.data.isNew
        ? { ...node, data: { ...node.data, isNew: false } }
        : node);
      return [...previousNodes, ...additions];
    });
    return topics.map((topic) => topic.label);
  }, [setNodes]);

  const expandResearch = useCallback((id: string) => {
    setNodes((prev) => {
      const parent = prev.find((node) => node.id === id);
      if (!parent) return prev;
      const data = parent.data as unknown as ProfileNodeData;
      const isExpanded = data.isResearchExpanded ?? prev.some((node) =>
        node.data.researchParentId === id && !node.hidden,
      );
      if (isExpanded) {
        return updateResearchVisibility(prev.map((node) => node.id === id
          ? { ...node, data: { ...node.data, isResearchExpanded: false } }
          : node));
      }
      const areas = getResearchAreas(data.topicId, data.label, data.researchAreaId);
      const existing = new Set(prev.map((node) => node.id));
      const proposals = [
        ...areas.map((area) => ({ label: area.label, areaId: area.id, topics: area.topics, isAdd: false })),
        { label: 'Agregar mi área', areaId: 'custom', topics: [] as string[], isAdd: true },
      ];
      const additions = proposals.flatMap((proposal, index) => {
        const childId = `research-${id}-${proposal.areaId}`;
        if (existing.has(childId)) return [];
        const angle = (index / proposals.length) * Math.PI * 2;
        const node = makeNode('knowledge', proposal.label, undefined, []);
        return [{
          ...node,
          id: childId,
          position: { x: parent.position.x + Math.cos(angle) * 180, y: parent.position.y + Math.sin(angle) * 180 },
          data: {
            ...node.data, isResearchArea: true, researchParentId: id,
            isAddResearchArea: proposal.isAdd, researchAreaId: proposal.isAdd ? undefined : proposal.areaId,
            researchTopics: proposal.topics,
          },
        }];
      });
      const expandedNodes = prev.map((node) => node.id === id
        ? { ...node, data: { ...node.data, isResearchExpanded: true } }
        : node);
      return updateResearchVisibility([...expandedNodes, ...additions]);
    });
  }, [setNodes]);

  const revealNode = useCallback((id: string) => {
    setNodes((prev) => {
      const target = prev.find((node) => node.id === id);
      if (!target?.hidden) return prev;
      const byId = new Map(prev.map((node) => [node.id, node]));
      const ancestors = new Set<string>();
      let parentId = (target.data as unknown as ProfileNodeData).researchParentId;
      while (parentId && !ancestors.has(parentId)) {
        ancestors.add(parentId);
        parentId = (byId.get(parentId)?.data as unknown as ProfileNodeData | undefined)?.researchParentId;
      }
      return updateResearchVisibility(prev.map((node) => ancestors.has(node.id)
        ? { ...node, data: { ...node.data, isResearchExpanded: true } }
        : node));
    });
  }, [setNodes]);

  const addResearchArea = useCallback((parentId: string, label: string) => {
    const clean = label.trim().slice(0, 100);
    if (!clean) return;
    setNodes((prev) => {
      if (!prev.some((node) => node.id === parentId)) return prev;
      return prev.map((node) => node.id === `research-${parentId}-custom` && node.data.isAddResearchArea
        ? { ...node, data: { ...node.data, label: clean, isAddResearchArea: false } }
        : node);
    });
  }, [setNodes]);

  const addFromArea = useCallback(
    (area: Area, feedback: Feedback) => {
      if (feedback !== 'interested') return;

      setNodes((prev) => {
        const existing = new Set(
          prev.map((node) => (node.data as unknown as ProfileNodeData).label),
        );
        const additions: Node[] = [];

        if (!existing.has(area.name)) {
          additions.push(makeNode('preference', area.name, area.affinity, [area.name]));
        }
        for (const concept of area.knowledge) {
          if (!existing.has(concept)) {
            additions.push(makeNode('knowledge', concept, 75, [area.name]));
          }
        }

        return additions.length === 0 ? prev : [...prev, ...additions];
      });
    },
    [setNodes],
  );

  const addConcept = useCallback(
    (label: string, tag?: string) => {
      const clean = label.trim().slice(0, 48);
      if (!clean) return;

      setNodes((prev) => {
        const existing = new Set(
          prev.map((node) => (node.data as unknown as ProfileNodeData).label),
        );
        if (existing.has(clean)) return prev;
        return [...prev, makeNode('knowledge', clean, 70, tag ? [tag] : [])];
      });
    },
    [setNodes],
  );

  const markResearched = useCallback((id: string) => {
    setNodes((prev) => prev.map((node) => node.id === id && !node.data.isAddResearchArea && !node.data.isResearched
      ? { ...node, data: { ...node.data, isResearched: true } }
      : node));
  }, [setNodes]);

  const toggleImportant = useCallback(
    (id: string) => {
      setNodes((prev) =>
        prev.map((node) => {
          if (node.id !== id) return node;
          const data = node.data as unknown as ProfileNodeData;
          return {
            ...node,
            data: { ...data, important: !data.important },
          };
        }),
      );
    },
    [setNodes],
  );

  const deleteNode = useCallback(
    (id: string) => {
      setNodes((prev) => {
        const removed = new Set([id]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const node of prev) {
            const parentId = (node.data as unknown as ProfileNodeData).researchParentId;
            if (parentId && removed.has(parentId) && !removed.has(node.id)) {
              removed.add(node.id);
              changed = true;
            }
          }
        }
        return prev.filter((node) => !removed.has(node.id));
      });
    },
    [setNodes],
  );

  return {
    nodes,
    edges,
    onNodesChange,
    onNodeDragStart: handleNodeDragStart,
    onNodeDrag: handleNodeDrag,
    onNodeDragStop: handleNodeDragStop,
    addInterest,
    expandResearch,
    revealNode,
    addResearchArea,
    addFromArea,
    addConcept,
    markResearched,
    toggleImportant,
    deleteNode,
  };
}
