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
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleDashed,
  GitBranch,
  List,
  Search,
  X,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import {
  PREREQUISITE_EDGES,
  searchTopics,
  traverseTopicGraph,
} from '@/lib/learning/graph';
import { CapabilityLevel, MasteryStatus, NodeKind, TopicDepth, TopicId } from '@/types/portal';

interface FamilyNodeData extends Record<string, unknown> {
  id: string;
  title: string;
  semesterTag: string;
  kind: NodeKind;
  depth: TopicDepth;
  status: MasteryStatus;
  capabilityLevel?: CapabilityLevel;
  mastered: boolean;
  dimmed: boolean;
  highlighted: boolean;
  selected: boolean;
}

function FamilyTreeNode({ data }: NodeProps<Node<FamilyNodeData>>) {
  const isTarget = data.kind === 'ml-target';
  const isMastered = data.mastered || data.status === 'solid';
  const isLevel = Boolean(data.capabilityLevel) && !isMastered;
  const isNeedsRefresh = !isMastered && !isLevel && data.status === 'needs-refresh';

  const borderClass = data.selected
    ? 'border-[#1D4ED8] ring-2 ring-blue-200 bg-blue-50/40'
    : isMastered
    ? 'border-emerald-300 bg-white'
    : isLevel || isNeedsRefresh
    ? 'border-amber-400 bg-amber-50/60'
    : data.highlighted
    ? 'border-[#2563EB] bg-blue-50/40'
    : 'border-[#E2E8F0] bg-white';

  return (
    <div
      className={`w-[228px] rounded-xl border px-3 py-2.5 transition-all cursor-pointer ${borderClass} ${
        data.dimmed ? 'opacity-35' : 'opacity-100'
      }`}
    >
      {isTarget && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2 !h-2 !bg-[#2563EB] !border-white"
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
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#475569]">
          {isTarget ? 'ML Target' : 'Foundation'}
        </span>
        {isMastered ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" />
            Passed
          </span>
        ) : isLevel ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-[#1D4ED8] border border-blue-200">
            Checked
          </span>
        ) : isNeedsRefresh ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800">
            <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
            Refresh
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-[#475569]">
            <CircleDashed className="w-2.5 h-2.5" aria-hidden="true" />
            Not checked
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-1">
        <div className="text-xs font-semibold text-[#0F172A] truncate">{data.title}</div>
        <ArrowUpRight className="w-3.5 h-3.5 text-[#475569] shrink-0" aria-hidden="true" />
      </div>
      <div className="mt-0.5 text-[10px] text-[#475569] truncate">
        {data.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
      </div>
    </div>
  );
}

const nodeTypes = {
  familyNode: FamilyTreeNode,
};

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

interface MathFamilyTreeProps {
  externalQuery?: string;
  direction?: 'prerequisites' | 'used-in';
  onDirectionChange?: (dir: 'prerequisites' | 'used-in') => void;
}

export function MathFamilyTree({
  externalQuery,
  direction: controlledDirection,
  onDirectionChange,
}: MathFamilyTreeProps) {
  const { state, selectTopic, pushReturnContext } = usePortal();
  const [internalQuery, setInternalQuery] = useState('');
  const [internalDirection, setInternalDirection] = useState<'prerequisites' | 'used-in'>(
    'prerequisites'
  );
  const [selectedNodeId, setSelectedNodeId] = useState<TopicId>(state.selectedTopicId);
  const [viewMode, setViewMode] = useState<'both' | 'list' | 'graph'>('both');

  const searchQuery = externalQuery !== undefined ? externalQuery : internalQuery;
  const direction = controlledDirection ?? internalDirection;
  const setDirection = (next: 'prerequisites' | 'used-in') => {
    setInternalDirection(next);
    onDirectionChange?.(next);
  };

  const matchedIds = useMemo(() => {
    const results = searchTopics(searchQuery);
    return new Set(results.map((t) => t.id));
  }, [searchQuery]);

  const activeTraversal = useMemo(
    () => traverseTopicGraph(selectedNodeId, direction),
    [selectedNodeId, direction]
  );

  const highlightedIds = useMemo(() => {
    const set = new Set<string>([selectedNodeId]);
    for (const edge of [...activeTraversal.direct, ...activeTraversal.indirect]) {
      set.add(edge.prerequisiteId);
      set.add(edge.targetId);
    }
    return set;
  }, [activeTraversal, selectedNodeId]);

  const nodes: Node<FamilyNodeData>[] = useMemo(() => {
    const hasSearch = searchQuery.trim().length > 0;
    return TOPIC_NODES.map((topic) => {
      const profile = state.capabilityProfiles[topic.id];
      const mastery = state.masteryResults[topic.id];
      const isMatched = matchedIds.has(topic.id);
      const isHighlighted = highlightedIds.has(topic.id);
      const dimmed = hasSearch ? !isMatched : false;

      return {
        id: topic.id,
        type: 'familyNode',
        position: GRAPH_POSITIONS[topic.id] ?? topic.position,
        data: {
          id: topic.id,
          title: topic.title,
          semesterTag: topic.semesterTag,
          kind: topic.kind,
          depth: topic.depth,
          status: state.nodeMastery[topic.id] ?? 'unchecked',
          capabilityLevel: profile?.level,
          mastered: mastery?.passed === true,
          dimmed,
          highlighted: isHighlighted,
          selected: selectedNodeId === topic.id,
        },
      };
    });
  }, [
    highlightedIds,
    matchedIds,
    searchQuery,
    selectedNodeId,
    state.capabilityProfiles,
    state.masteryResults,
    state.nodeMastery,
  ]);

  const edges: Edge[] = useMemo(() => {
    return PREREQUISITE_EDGES.map((edge) => {
      const isActiveEdge =
        (direction === 'prerequisites' && edge.targetId === selectedNodeId) ||
        (direction === 'used-in' && edge.prerequisiteId === selectedNodeId);

      return {
        id: `${edge.prerequisiteId}->${edge.targetId}`,
        source: edge.prerequisiteId,
        target: edge.targetId,
        animated: isActiveEdge,
        style: {
          stroke: isActiveEdge ? '#2563EB' : '#94A3B8',
          strokeWidth: isActiveEdge ? 2.5 : 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isActiveEdge ? '#2563EB' : '#94A3B8',
        },
      };
    });
  }, [direction, selectedNodeId]);

  const selectedTopic = getTopicById(selectedNodeId);

  const handleOpenTopic = (targetId: TopicId, stage: 'overview' | 'studio' = 'overview') => {
    if (targetId !== selectedNodeId) {
      pushReturnContext({
        topicId: selectedNodeId,
        stage: 'topics',
        label: `Explore (${selectedTopic.shortTitle})`,
      });
    }
    selectTopic(targetId, stage);
  };

  return (
    <section
      aria-labelledby="family-tree-heading"
      className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
    >
      {/* Header + Direction Toggle + View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <h2 id="family-tree-heading" className="text-base font-semibold text-[#0B132B]">
              Topic Family Tree &amp; Reverse Lookup
            </h2>
          </div>
          <p className="text-xs text-[#475569]">
            Legend: <strong>Prerequisite → ML Topic that uses it</strong>. Select any topic in the list or graph to inspect dependency reasons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Direction toggle */}
          <div
            role="group"
            aria-label="Lookup direction"
            className="inline-flex rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-0.5"
          >
            <button
              type="button"
              data-testid="direction-prerequisites"
              aria-pressed={direction === 'prerequisites'}
              onClick={() => setDirection('prerequisites')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                direction === 'prerequisites'
                  ? 'bg-white text-[#1D4ED8] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              What do I need?
            </button>
            <button
              type="button"
              data-testid="direction-used-in"
              aria-pressed={direction === 'used-in'}
              onClick={() => setDirection('used-in')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                direction === 'used-in'
                  ? 'bg-white text-[#1D4ED8] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Where is this used?
            </button>
          </div>

          {/* Accessible list / graph view toggle */}
          <div
            role="group"
            aria-label="Display mode"
            className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[11px]"
          >
            {(['both', 'list', 'graph'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-medium capitalize cursor-pointer ${
                  viewMode === mode
                    ? 'bg-white text-[#0B132B] border border-[#E2E8F0]'
                    : 'text-[#475569]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline search if not controlled externally */}
      {externalQuery === undefined && (
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={internalQuery}
            onChange={(e) => setInternalQuery(e.target.value)}
            placeholder="Filter by topic or math alias (e.g., chain rule, dL/dw, @, transpose)..."
            aria-label="Filter family tree topics"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 outline-none"
          />
          {internalQuery && (
            <button
              type="button"
              onClick={() => setInternalQuery('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Synchronized Detail Panel + Accessible List + Interactive Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Accessible Keyboard-Navigable List & Relationship Detail Panel */}
        {(viewMode === 'both' || viewMode === 'list') && (
          <div
            className={`${
              viewMode === 'list' ? 'lg:col-span-12' : 'lg:col-span-5'
            } flex flex-col gap-3`}
          >
            {/* Topic selector list (keyboard accessible equivalent to graph nodes) */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Accessible Topic List (Select to Inspect)</span>
              </div>
              <div
                role="listbox"
                aria-label="Curriculum topics"
                className="max-h-[210px] overflow-y-auto space-y-1 pr-1"
              >
                {TOPIC_NODES.filter((t) => matchedIds.has(t.id)).map((topic) => {
                  const isSelected = topic.id === selectedNodeId;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-testid={`tree-list-item-${topic.id}`}
                      onClick={() => setSelectedNodeId(topic.id)}
                      className={`w-full min-h-[40px] text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1D4ED8] text-white font-semibold'
                          : 'bg-white border border-[#E2E8F0] text-[#0F172A] hover:border-[#2563EB]'
                      }`}
                    >
                      <span className="truncate">{topic.title}</span>
                      <span
                        className={`text-[10px] shrink-0 px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-blue-700 text-blue-100'
                            : 'bg-slate-100 text-[#475569]'
                        }`}
                      >
                        {topic.kind === 'ml-target' ? 'ML' : 'Math'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Node Relationship Details */}
            <div
              data-testid="tree-detail-panel"
              className="rounded-xl border border-[#CBD5E1] bg-white p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                    {selectedTopic.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
                  </div>
                  <h3 className="text-sm font-semibold text-[#0B132B] mt-0.5">
                    {selectedTopic.title}
                  </h3>
                </div>
                <button
                  type="button"
                  data-testid="tree-open-selected-topic"
                  onClick={() => handleOpenTopic(selectedTopic.id, 'overview')}
                  className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  <span>Open Topic</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#0F172A]">
                  {direction === 'prerequisites'
                    ? `Direct prerequisites needed for ${selectedTopic.shortTitle}:`
                    : `ML topics where ${selectedTopic.shortTitle} is directly used:`}
                </div>
                {activeTraversal.direct.length === 0 ? (
                  <p className="text-xs text-[#475569]">
                    {direction === 'prerequisites'
                      ? 'No earlier prerequisites in this catalog — switch to "Where is this used?" to see ML applications.'
                      : 'Target ML algorithm — switch to "What do I need?" to trace its math prerequisites.'}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activeTraversal.direct.map((edge) => {
                      const relatedId =
                        direction === 'prerequisites' ? edge.prerequisiteId : edge.targetId;
                      const relatedTopic = getTopicById(relatedId);
                      return (
                        <li
                          key={`${edge.prerequisiteId}-${edge.targetId}`}
                          className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0B132B]">
                              {getTopicById(edge.prerequisiteId).shortTitle} →{' '}
                              {getTopicById(edge.targetId).shortTitle}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenTopic(relatedTopic.id, 'overview')}
                              className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              Go →
                            </button>
                          </div>
                          <p className="text-[11px] text-[#475569] leading-relaxed">{edge.why}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {activeTraversal.indirect.length > 0 && (
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#475569]">
                      Indirect relationships ({activeTraversal.indirect.length}):
                    </div>
                    <ul className="space-y-1">
                      {activeTraversal.indirect.map((edge) => (
                        <li
                          key={`indirect-${edge.prerequisiteId}-${edge.targetId}`}
                          className="text-[11px] text-[#475569]"
                        >
                          {getTopicById(edge.prerequisiteId).shortTitle} →{' '}
                          {getTopicById(edge.targetId).shortTitle}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Interactive React Flow Canvas */}
        {(viewMode === 'both' || viewMode === 'graph') && (
          <div
            className={`${
              viewMode === 'graph' ? 'lg:col-span-12' : 'lg:col-span-7'
            } h-[460px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden`}
            aria-label="Interactive prerequisite graph (use the accessible topic list beside it for keyboard navigation)"
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodeClick={(_, node) => {
                setSelectedNodeId(node.id as TopicId);
              }}
              fitView
              fitViewOptions={{ padding: 0.16 }}
              nodesDraggable={false}
              nodesConnectable={false}
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#CBD5E1" gap={18} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        )}
      </div>
    </section>
  );
}
