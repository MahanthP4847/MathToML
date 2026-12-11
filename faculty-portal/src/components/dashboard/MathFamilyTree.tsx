'use client';

import React, { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Edge,
  Handle,
  MarkerType,
  Node,
  NodeProps,
  Position,
  ReactFlow,
} from '@xyflow/react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, CircleDashed, GitBranch, Search, X } from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MasteryStatus, NodeKind, TopicDepth } from '@/types/portal';

interface FamilyNodeData extends Record<string, unknown> {
  id: string;
  title: string;
  semesterTag: string;
  kind: NodeKind;
  depth: TopicDepth;
  status: MasteryStatus;
  dimmed: boolean;
  highlighted: boolean;
}

function FamilyTreeNode({ data }: NodeProps<Node<FamilyNodeData>>) {
  const isTarget = data.kind === 'ml-target';
  const isAmber = data.status === 'needs-refresh';
  const isSolid = data.status === 'solid';

  const borderClass = isAmber
    ? 'border-amber-400 bg-amber-50/60'
    : isSolid
    ? 'border-emerald-300 bg-white'
    : data.highlighted
    ? 'border-[#059669] bg-emerald-50/40'
    : 'border-[#E2E8F0] bg-white';

  return (
    <div
      className={`w-[228px] rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${borderClass} ${
        data.dimmed ? 'opacity-30' : 'opacity-100'
      }`}
    >
      {isTarget && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !bg-[#059669] !border-white"
        />
      )}
      {!isTarget && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2 !h-2 !bg-slate-400 !border-white"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
          {isTarget ? 'ML Algorithm' : 'Foundation'}
        </span>
        {isAmber ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800">
            <AlertTriangle className="w-2.5 h-2.5" />
            Needs Refresh
          </span>
        ) : isSolid ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-2.5 h-2.5" />
            Solid
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-[#64748B]">
            <CircleDashed className="w-2.5 h-2.5" />
            Unchecked
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-1">
        <div className="text-xs font-semibold text-[#0F172A] truncate">{data.title}</div>
        <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
      </div>
      <div className="mt-0.5 text-[10px] text-[#64748B] truncate">{data.semesterTag}</div>
    </div>
  );
}

const nodeTypes = {
  familyNode: FamilyTreeNode,
};

// Carefully spaced coordinates so 7 foundation nodes + 3 ML target nodes fit cleanly without clipping
const GRAPH_POSITIONS: Record<string, { x: number; y: number }> = {
  'partial-derivatives': { x: 20, y: 0 },
  'chain-rule': { x: 20, y: 84 },
  'matrix-mult-transpose': { x: 20, y: 168 },
  'dot-product-projections': { x: 20, y: 252 },
  'variance-covariance': { x: 20, y: 336 },
  'eigen-basics': { x: 20, y: 420 },
  'log-probability': { x: 20, y: 504 },
  'gradient-descent': { x: 350, y: 84 },
  'eigenvalues-pca': { x: 350, y: 336 },
  'softmax-cross-entropy': { x: 350, y: 472 },
};

export function MathFamilyTree() {
  const { state, openTopicStudio } = usePortal();
  const [tracedTargetId, setTracedTargetId] = useState<string | 'all'>('all');
  const [treeSearch, setTreeSearch] = useState('');

  const mlTargets = useMemo(() => TOPIC_NODES.filter((n) => n.kind === 'ml-target'), []);

  const tracedSet = useMemo(() => {
    if (tracedTargetId === 'all') return null;
    const target = TOPIC_NODES.find((n) => n.id === tracedTargetId);
    if (!target) return null;
    return new Set([target.id, ...target.prerequisites]);
  }, [tracedTargetId]);

  const searchMatches = useMemo(() => {
    const q = treeSearch.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      TOPIC_NODES.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.semesterTag.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q)
      ).map((n) => n.id)
    );
  }, [treeSearch]);

  const nodes: Node<FamilyNodeData>[] = useMemo(
    () =>
      TOPIC_NODES.map((n) => {
        const matchesTrace = tracedSet === null || tracedSet.has(n.id);
        const matchesSearch = searchMatches === null || searchMatches.has(n.id);
        const isMatched = matchesTrace && matchesSearch;
        return {
          id: n.id,
          type: 'familyNode',
          position: GRAPH_POSITIONS[n.id] ?? n.position,
          data: {
            id: n.id,
            title: n.shortTitle,
            semesterTag: n.semesterTag,
            kind: n.kind,
            depth: n.depth,
            status: state.nodeMastery[n.id] ?? 'unchecked',
            dimmed: !isMatched,
            highlighted: (tracedSet !== null || searchMatches !== null) && isMatched,
          },
          draggable: false,
        };
      }),
    [state.nodeMastery, tracedSet, searchMatches]
  );

  const edges: Edge[] = useMemo(() => {
    const list: Edge[] = [];
    mlTargets.forEach((mlNode) => {
      mlNode.prerequisites.forEach((preId) => {
        const preStatus = state.nodeMastery[preId];
        const inTrace = tracedSet === null || (tracedSet.has(mlNode.id) && tracedSet.has(preId));
        const inSearch =
          searchMatches === null || searchMatches.has(mlNode.id) || searchMatches.has(preId);
        const activeEdge = inTrace && inSearch;
        const isAmber = preStatus === 'needs-refresh';
        const isSolid = preStatus === 'solid';

        const stroke = isAmber
          ? '#D97706'
          : isSolid
          ? '#059669'
          : activeEdge && tracedTargetId !== 'all'
          ? '#059669'
          : '#CBD5E1';

        list.push({
          id: `${preId}->${mlNode.id}`,
          source: preId,
          target: mlNode.id,
          animated: activeEdge && isAmber,
          style: {
            stroke,
            strokeWidth: activeEdge ? 2 : 1.2,
            opacity: activeEdge ? 1 : 0.2,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 16,
            height: 16,
          },
        });
      });
    });
    return list;
  }, [mlTargets, state.nodeMastery, tracedSet, searchMatches, tracedTargetId]);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl flex flex-col h-[530px] overflow-hidden">
      {/* Header & Reverse-Search Trace Controls */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#059669]" />
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Math Family Tree & Reverse Search</h2>
            <p className="text-[11px] text-[#64748B]">
              Filter by keyword or trace an ML node to its foundational prerequisites. Click any node to open Studio.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3 h-3 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={treeSearch}
              onChange={(e) => setTreeSearch(e.target.value)}
              placeholder="Filter node or topic..."
              className="w-[155px] pl-7 pr-6 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#059669]"
            />
            {treeSearch && (
              <button
                onClick={() => setTreeSearch('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                aria-label="Clear tree search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px]">
            <button
              onClick={() => setTracedTargetId('all')}
              className={`px-2 py-1 rounded-md font-medium transition-colors ${
                tracedTargetId === 'all'
                  ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              All 10 Nodes
            </button>
            {mlTargets.map((target) => (
              <button
                key={target.id}
                onClick={() => setTracedTargetId(target.id)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  tracedTargetId === target.id
                    ? 'bg-white text-[#059669] border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {target.shortTitle}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 bg-[#F8FAFC]/60 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.5}
          maxZoom={1.35}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => openTopicStudio(node.id)}
        >
          <Background color="#E2E8F0" gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>

        {/* Minimal Legend */}
        <div className="absolute bottom-3 right-3 bg-white/95 border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 flex items-center gap-3 text-[10px] text-[#64748B]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Needs Refresh (0/1)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Solid (1/1)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            Unchecked
          </span>
        </div>
      </div>
    </div>
  );
}
