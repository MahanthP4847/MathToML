'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Clock,
  Compass,
  Layers,
  Search,
  Target,
  X,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathFamilyTree } from '@/components/dashboard/MathFamilyTree';
import {
  getDirectPrerequisiteEdges,
  getDirectUsedInEdges,
  searchTopics,
} from '@/lib/learning/graph';
import { TopicId, TopicNode } from '@/types/portal';

function TopicStatusBadge({ topicId }: { topicId: TopicId }) {
  const { state } = usePortal();
  const mastery = state.masteryResults[topicId];
  const profile = state.capabilityProfiles[topicId];

  if (mastery?.passed) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        Concept check passed
      </span>
    );
  }

  if (profile) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#1D4ED8] border border-blue-200">
        <Target className="w-3 h-3" aria-hidden="true" />
        Checked ({profile.score}/{profile.total})
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-[#475569]">
      <CircleDashed className="w-3 h-3" aria-hidden="true" />
      Not checked yet
    </span>
  );
}

export function TopicSelectorHub() {
  const { selectTopic } = usePortal();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'ml-target' | 'math-foundation'>('all');
  const [direction, setDirection] = useState<'prerequisites' | 'used-in'>('prerequisites');

  const filteredTopics = useMemo(() => {
    const matched = searchTopics(query);
    if (categoryFilter === 'all') return matched;
    return matched.filter((t) => t.kind === categoryFilter);
  }, [categoryFilter, query]);

  const mlTargets = useMemo(
    () => filteredTopics.filter((node) => node.kind === 'ml-target'),
    [filteredTopics]
  );
  const mathFoundations = useMemo(
    () => filteredTopics.filter((node) => node.kind === 'math-foundation'),
    [filteredTopics]
  );

  const renderTopicCard = (topic: TopicNode, accentBorder: string) => {
    const prereqCount = getDirectPrerequisiteEdges(topic.id).length;
    const usedInCount = getDirectUsedInEdges(topic.id).length;

    return (
      <article
        key={topic.id}
        data-testid={`topic-card-${topic.id}`}
        className={`rounded-2xl bg-white border ${accentBorder} hover:border-[#2563EB] p-5 flex flex-col justify-between space-y-4 transition-colors`}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full font-semibold">
              {topic.semesterTag}
            </span>
            <TopicStatusBadge topicId={topic.id} />
          </div>

          <h3 className="text-base font-semibold tracking-tight text-[#0B132B]">
            <button
              type="button"
              onClick={() => selectTopic(topic.id, 'overview')}
              className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              {topic.title}
            </button>
          </h3>

          <p className="text-xs text-[#475569] leading-relaxed">{topic.summary}</p>

          <div className="text-[11px] text-[#475569] font-medium">
            {topic.kind === 'ml-target'
              ? `${prereqCount} math prerequisite${prereqCount === 1 ? '' : 's'}`
              : `Used in ${usedInCount} ML topic${usedInCount === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F1F5F9]">
          <button
            type="button"
            data-testid={`open-overview-${topic.id}`}
            onClick={() => selectTopic(topic.id, 'overview')}
            className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Overview</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid={`open-studio-${topic.id}`}
            onClick={() => selectTopic(topic.id, 'studio', 'understand')}
            className="min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-medium cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Studio</span>
          </button>

          <button
            type="button"
            data-testid={`open-check-${topic.id}`}
            onClick={() => selectTopic(topic.id, 'quiz1')}
            className="min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#2563EB] text-[#334155] text-xs font-medium cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>5m Check</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 pb-16 space-y-6">
      {/* Header + Search + Category Filter */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            Explore Math-to-ML Bridge
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Search topics, math symbols, or prerequisite paths
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
            Open any topic directly without a forced quiz, or take an optional 5-minute Quick Check to generate a tailored repair plan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-80">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="explore-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. gradient, dL/dw, chain rule, @, PCA..."
              aria-label="Search topics and math terms"
              className="w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter topic category"
            className="inline-flex rounded-xl border border-[#CBD5E1] bg-white p-0.5"
          >
            {(
              [
                { id: 'all', label: `All (${TOPIC_NODES.length})` },
                { id: 'ml-target', label: 'ML Targets' },
                { id: 'math-foundation', label: 'Foundations' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={categoryFilter === cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[40px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#0B132B] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Synchronized Prerequisite Graph + Accessible List (#02) */}
      <MathFamilyTree
        externalQuery={query}
        direction={direction}
        onDirectionChange={setDirection}
      />

      {/* Empty search state */}
      {filteredTopics.length === 0 && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center space-y-2">
          <BookOpen className="w-6 h-6 text-[#64748B] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0B132B]">No matching topics found</p>
          <p className="text-xs text-[#475569]">
            Try searching for &ldquo;gradient&rdquo;, &ldquo;chain rule&rdquo;, &ldquo;transpose&rdquo;, &ldquo;PCA&rdquo;, or &ldquo;softmax&rdquo;.
          </p>
        </div>
      )}

      {/* ML Targets */}
      {mlTargets.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
            Core ML Algorithms ({mlTargets.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {mlTargets.map((topic) => renderTopicCard(topic, 'border-blue-200/80'))}
          </div>
        </section>
      )}

      {/* Math Foundations */}
      {mathFoundations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
            Foundational Mathematics ({mathFoundations.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mathFoundations.map((topic) => renderTopicCard(topic, 'border-[#E2E8F0]'))}
          </div>
        </section>
      )}
    </div>
  );
}
