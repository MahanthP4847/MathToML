'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Clock,
  Compass,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { CuratedResourceItem } from '@/data/resources';
import { usePortal } from '@/context/PortalContext';
import { MathFamilyTree } from '@/components/dashboard/MathFamilyTree';
import { getDirectPrerequisiteEdges, getDirectUsedInEdges } from '@/lib/learning/graph';
import { searchCatalog } from '@/lib/learning/searchCatalog';
import { STATE_LABELS } from '@/lib/personalization/evidence';
import type { EvidenceState } from '@/lib/personalization/types';
import { TopicId, TopicNode } from '@/types/portal';

const RESOURCE_FORMAT_LABELS: Record<CuratedResourceItem['format'], string> = {
  visual: 'Visual Guide',
  video: 'Video Segment',
  reference: 'Starter Kit',
  flashcards: 'Recall Cards',
  text: 'Worked Example',
};

function TopicEvidenceBadge({ topicId }: { topicId: TopicId }) {
  const { conceptEvidence } = usePortal();
  const evidenceState: EvidenceState = conceptEvidence[topicId]?.state ?? 'not_checked';

  if (evidenceState === 'demonstrated_in_check') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        {STATE_LABELS[evidenceState]}
      </span>
    );
  }

  if (evidenceState === 'needs_review') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-900 border border-amber-200">
        <Target className="w-3 h-3" aria-hidden="true" />
        {STATE_LABELS[evidenceState]}
      </span>
    );
  }

  if (evidenceState === 'developing') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#1D4ED8] border border-blue-200">
        <Target className="w-3 h-3" aria-hidden="true" />
        {STATE_LABELS[evidenceState]}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-[#475569]">
      <CircleDashed className="w-3 h-3" aria-hidden="true" />
      {STATE_LABELS.not_checked}
    </span>
  );
}

export function TopicSelectorHub() {
  const {
    state,
    openExploreSection,
    selectTopic,
    toggleSavedResource,
  } = usePortal();
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | 'ml-target' | 'math-foundation'>('all');
  const [resourceFormat, setResourceFormat] = useState<'all' | CuratedResourceItem['format']>('all');
  const [showPrerequisiteMap, setShowPrerequisiteMap] = useState(false);
  const [direction, setDirection] = useState<'prerequisites' | 'used-in'>('prerequisites');

  const isResourcesView = state.exploreFilter === 'resources';
  const catalog = useMemo(() => searchCatalog(query), [query]);

  const filteredTopics = useMemo(() => {
    if (topicFilter === 'all') return catalog.topics;
    return catalog.topics.filter((t) => t.kind === topicFilter);
  }, [catalog.topics, topicFilter]);

  const unmappedMatchingConcepts = useMemo(() => {
    if (!query.trim()) return [];
    return catalog.concepts.filter((c) => !c.topicId);
  }, [catalog.concepts, query]);

  const filteredResources = useMemo(() => {
    if (resourceFormat === 'all') return catalog.resources;
    return catalog.resources.filter((r) => r.format === resourceFormat);
  }, [catalog.resources, resourceFormat]);

  const mlTargets = useMemo(
    () => filteredTopics.filter((node) => node.kind === 'ml-target'),
    [filteredTopics]
  );
  const mathFoundations = useMemo(
    () => filteredTopics.filter((node) => node.kind === 'math-foundation'),
    [filteredTopics]
  );

  const handleOpenResourceInternal = (res: CuratedResourceItem) => {
    if (!res.internalAction) return;
    if (res.internalAction.stage === 'teaching-kit') {
      selectTopic(res.topicId, 'teaching-kit');
    } else {
      selectTopic(res.topicId, 'studio', res.internalAction.studioTab ?? 'understand');
    }
  };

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
              {topic.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
            </span>
            <TopicEvidenceBadge topicId={topic.id} />
          </div>

          <h3 className="text-base font-semibold tracking-tight text-[#0B132B]">
            <button
              type="button"
              onClick={() => selectTopic(topic.id, 'studio', 'understand')}
              className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              {topic.title}
            </button>
          </h3>

          <p className="text-xs text-[#475569] leading-relaxed">{topic.summary}</p>

          <div className="text-[11px] text-[#475569] font-medium">
            {topic.kind === 'ml-target'
              ? `${prereqCount} math prerequisite${prereqCount === 1 ? '' : 's'}`
              : `Used in ${usedInCount} ML algorithm${usedInCount === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
          <button
            type="button"
            data-testid={`open-studio-${topic.id}`}
            onClick={() => selectTopic(topic.id, 'studio', 'understand')}
            className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Open Topic</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid={`open-check-${topic.id}`}
            onClick={() => selectTopic(topic.id, 'quiz1')}
            className="min-h-[42px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-[#334155] text-xs font-medium cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
            <span>Quick Check</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      {/* Header + 1 Canonical Search + Category/Resources Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            Explore
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Topics, concepts &amp; curated resources
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
            Search across math ideas, symbols, Python operators, or reviewed study guides. Open any topic freely without a gate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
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
              placeholder="Search gradient, dL/dw, @, PCA, video..."
              aria-label="Search topics, concepts, symbols, or resources"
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
        </div>
      </div>

      {/* Unified Category Filter Bar (includes Resources filter — zero extra nav destination) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Browse filter"
          className="inline-flex flex-wrap rounded-xl border border-[#CBD5E1] bg-white p-1 gap-1"
        >
          {(
            [
              { id: 'all', label: `All Topics (${TOPIC_NODES.length})` },
              { id: 'ml-target', label: 'ML Algorithms' },
              { id: 'math-foundation', label: 'Math Foundations' },
            ] as const
          ).map((cat) => {
            const active = !isResourcesView && topicFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                data-testid={`explore-filter-${cat.id}`}
                onClick={() => {
                  setTopicFilter(cat.id);
                  openExploreSection('topics');
                }}
                className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  active ? 'bg-[#0B132B] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={isResourcesView}
            data-testid="explore-filter-resources"
            onClick={() => openExploreSection('resources')}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
              isResourcesView ? 'bg-[#0B132B] text-white' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Resources</span>
          </button>
        </div>

        {!isResourcesView && (
          <button
            type="button"
            data-testid="toggle-prerequisite-map-btn"
            aria-expanded={showPrerequisiteMap}
            onClick={() => setShowPrerequisiteMap((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-medium text-[#334155] cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>{showPrerequisiteMap ? 'Hide Prerequisite Map' : 'Show Prerequisite Map'}</span>
          </button>
        )}
      </div>

      {/* Resources Section Inside Explore */}
      {isResourcesView ? (
        <div data-testid="explore-resources-panel" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter resources by format">
              {(
                [
                  { id: 'all', label: 'All Formats' },
                  { id: 'visual', label: 'Visual Guides' },
                  { id: 'video', label: 'Video Segments' },
                  { id: 'flashcards', label: 'Recall Cards' },
                  { id: 'reference', label: 'Teaching Kits' },
                  { id: 'text', label: 'Worked Examples' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  aria-pressed={resourceFormat === fmt.id}
                  onClick={() => setResourceFormat(fmt.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer ${
                    resourceFormat === fmt.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#2563EB]'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="open-teaching-kit-shortcut"
              onClick={() => selectTopic(state.selectedTopicId, 'teaching-kit')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Teacher Starter Kit</span>
            </button>
          </div>

          {filteredResources.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center text-xs text-[#475569]">
              No curated resources match your filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredResources.map((res) => {
                const topic = getTopicById(res.topicId);
                const isSaved = state.savedResourceIds.includes(res.id);
                const matchesPref =
                  (res.format === 'visual' && state.learningProfile.formatPreferences.includes('visual')) ||
                  (res.format === 'video' && state.learningProfile.formatPreferences.includes('video')) ||
                  (res.format === 'text' &&
                    (state.learningProfile.formatPreferences.includes('worked-examples') ||
                      state.learningProfile.formatPreferences.includes('text')));
                return (
                  <article
                    key={res.id}
                    data-testid={`resource-card-${res.id}`}
                    className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-[#1D4ED8] border border-blue-200">
                            {RESOURCE_FORMAT_LABELS[res.format]}
                          </span>
                          <span className="text-[10px] font-mono text-[#475569] bg-slate-100 px-2 py-0.5 rounded-full">
                            {topic.shortTitle}
                          </span>
                          {matchesPref && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                              Preferred format
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          data-testid={`save-resource-${res.id}`}
                          aria-pressed={isSaved}
                          onClick={() => toggleSavedResource(res.id)}
                          className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            isSaved
                              ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8]'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>

                      <h2 className="text-sm font-semibold text-[#0B132B]">{res.title}</h2>
                      <p className="text-xs text-[#334155] leading-relaxed">{res.gapAddressed}</p>

                      {res.segmentLabel && (
                        <div className="text-[11px] font-mono text-[#1D4ED8] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5">
                          Reviewed segment: {res.segmentLabel}
                        </div>
                      )}

                      <div className="text-[11px] text-[#475569]">
                        {res.provider} · {res.estimatedDuration} · Verified {res.reviewedAt}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
                      {res.url ? (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
                        >
                          <span>Open Video Segment</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenResourceInternal(res)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <span>{res.internalAction?.label ?? 'Open Guide'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => selectTopic(res.topicId, 'studio', 'understand')}
                        className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Open Topic →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Topics View */
        <div className="space-y-6">
          {/* Toggleable Prerequisite Graph + Accessible List (#02) */}
          {showPrerequisiteMap && (
            <MathFamilyTree
              externalQuery={query}
              direction={direction}
              onDirectionChange={setDirection}
            />
          )}

          {/* Honest matches for foundational concepts that do not have a published lesson yet */}
          {unmappedMatchingConcepts.length > 0 && (
            <div className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#0B132B]">
                Related assessed concepts (no standalone full lesson yet)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {unmappedMatchingConcepts.map((c) => (
                  <div key={c.id} className="rounded-xl bg-white border border-[#E2E8F0] p-3 text-xs space-y-1">
                    <div className="font-semibold text-[#0B132B]">{c.name}</div>
                    <p className="text-[#475569]">{c.blurb}</p>
                    <div className="text-[11px] text-[#64748B]">
                      Included in initial profile checks; standalone lesson is not published yet.
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredTopics.length === 0 && unmappedMatchingConcepts.length === 0 && (
            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center space-y-2">
              <BookOpen className="w-6 h-6 text-[#64748B] mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#0B132B]">No matching topics found</p>
              <p className="text-xs text-[#475569]">
                Try searching for &ldquo;gradient&rdquo;, &ldquo;chain rule&rdquo;, &ldquo;transpose&rdquo;, &ldquo;PCA&rdquo;, or &ldquo;softmax&rdquo;.
              </p>
            </div>
          )}

          {mlTargets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
                ML Algorithms ({mlTargets.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {mlTargets.map((topic) => renderTopicCard(topic, 'border-blue-200/80'))}
              </div>
            </section>
          )}

          {mathFoundations.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
                Math Foundations ({mathFoundations.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mathFoundations.map((topic) => renderTopicCard(topic, 'border-[#E2E8F0]'))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
