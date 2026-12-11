'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileText,
  GraduationCap,
  PlaySquare,
  Sparkles,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { CURATED_RESOURCES, CuratedResourceItem } from '@/data/resources';
import { usePortal } from '@/context/PortalContext';
import { TopicId } from '@/types/portal';

const FORMAT_LABELS: Record<CuratedResourceItem['format'], string> = {
  visual: 'Visual Guide / Lab',
  video: 'Smart Video Card',
  reference: 'Teaching Kit / Ref',
  flashcards: 'Viva / Recall Cards',
  text: 'Worked Example',
};

export function ResourcesHub() {
  const { state, selectTopic } = usePortal();
  const [topicFilter, setTopicFilter] = useState<'all' | TopicId>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | CuratedResourceItem['format']>('all');

  const preferredFormats = state.academicProfile.formatPreferences;

  const filteredResources = useMemo(() => {
    return CURATED_RESOURCES.filter((res) => {
      if (!res.published) return false;
      if (topicFilter !== 'all' && res.topicId !== topicFilter) return false;
      if (formatFilter !== 'all' && res.format !== formatFilter) return false;
      return true;
    });
  }, [formatFilter, topicFilter]);

  const handleOpenInternal = (res: CuratedResourceItem) => {
    if (!res.internalAction) return;
    if (res.internalAction.stage === 'teaching-kit') {
      selectTopic(res.topicId, 'teaching-kit');
    } else {
      selectTopic(res.topicId, 'studio', res.internalAction.studioTab ?? 'review');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Curated Resources &amp; Teaching Kits
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Reviewed visual guides, smart video cards &amp; starter kits
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
            Every external link and study card below is manually reviewed with exact topic mapping and accessibility notes. All formats stay accessible regardless of your preference setting.
          </p>
        </div>

        {/* Direct Teacher Starter Kit shortcut */}
        <button
          type="button"
          data-testid="open-teaching-kit-shortcut"
          onClick={() => selectTopic(state.selectedTopicId, 'teaching-kit')}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
        >
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          <span>Open Teacher Cross-Subject Starter Kit</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-[#0F172A] flex items-center gap-2">
          <span>Topic:</span>
          <select
            aria-label="Filter resources by topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as 'all' | TopicId)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
          >
            <option value="all">All Topics ({TOPIC_NODES.length})</option>
            {TOPIC_NODES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by format">
          {(
            [
              { id: 'all', label: 'All Formats' },
              { id: 'visual', label: 'Visual Guides' },
              { id: 'video', label: 'Smart Video Cards' },
              { id: 'flashcards', label: 'Viva Cards' },
              { id: 'reference', label: 'Teaching Kits' },
              { id: 'text', label: 'Worked Examples' },
            ] as const
          ).map((fmt) => (
            <button
              key={fmt.id}
              type="button"
              aria-pressed={formatFilter === fmt.id}
              onClick={() => setFormatFilter(fmt.id)}
              className={`min-h-[38px] px-3 py-1 rounded-xl border text-xs font-medium cursor-pointer ${
                formatFilter === fmt.id
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#2563EB]'
              }`}
            >
              {fmt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Honest note when audio preference is selected */}
      {preferredFormats.includes('audio') && (
        <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
          <strong>Audio format note:</strong> No standalone audio files are published yet in this catalog. All concepts remain available in accessible HTML text, visual guides, and captioned video segments.
        </div>
      )}

      {/* Resource Cards */}
      {filteredResources.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center text-xs text-[#475569]">
          No curated resources match this filter yet. Choose &ldquo;All Topics&rdquo; or &ldquo;All Formats&rdquo; to browse available materials.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResources.map((res) => {
            const topic = getTopicById(res.topicId);
            const matchesPref =
              res.format !== 'reference' && preferredFormats.includes(res.format);
            return (
              <article
                key={res.id}
                data-testid={`resource-card-${res.id}`}
                className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-[#1D4ED8] border border-blue-200">
                        {res.format === 'video' ? (
                          <PlaySquare className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <FileText className="w-3 h-3" aria-hidden="true" />
                        )}
                        {FORMAT_LABELS[res.format]}
                      </span>
                      <span className="text-[10px] font-mono text-[#475569] bg-slate-100 px-2 py-0.5 rounded-full">
                        {topic.shortTitle}
                      </span>
                      {matchesPref && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                          Matches preference
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-[#64748B]">
                      {res.estimatedDuration}
                    </span>
                  </div>

                  <h2 className="text-sm font-semibold text-[#0B132B]">{res.title}</h2>
                  <p className="text-xs text-[#334155] leading-relaxed">{res.gapAddressed}</p>

                  {res.segmentLabel && (
                    <div className="text-[11px] font-mono text-[#1D4ED8] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5">
                      Reviewed segment: {res.segmentLabel}
                    </div>
                  )}

                  {res.followUpQuestion && (
                    <div className="rounded-lg bg-amber-50/70 border border-amber-200 px-3 py-2 text-[11px] text-amber-950">
                      <strong>Check yourself after watching: </strong>
                      {res.followUpQuestion}
                    </div>
                  )}

                  <div className="text-[11px] text-[#475569] space-y-0.5">
                    <div>
                      <strong>Provider:</strong> {res.provider} · <strong>Language:</strong> {res.language}
                    </div>
                    <div>
                      <strong>Accessibility:</strong> {res.captionsOrTranscript} · <strong>Verified:</strong> {res.reviewedAt}
                    </div>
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
                      <span>Open External Video</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenInternal(res)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>{res.internalAction?.label ?? 'Open Resource'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => selectTopic(res.topicId, 'overview')}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Topic Overview →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
