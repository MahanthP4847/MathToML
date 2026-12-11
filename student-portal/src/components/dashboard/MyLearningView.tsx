'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { CURATED_RESOURCES } from '@/data/resources';
import { usePortal } from '@/context/PortalContext';
import { AREA_LABELS, CONCEPTS, KNOWLEDGE_AREAS } from '@/lib/personalization/concepts';
import { describeEvidence, STATE_LABELS } from '@/lib/personalization/evidence';
import type { EvidenceState } from '@/lib/personalization/types';
import { TopicId } from '@/types/portal';

const STATE_PILL: Record<EvidenceState, string> = {
  demonstrated_in_check: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  needs_review: 'bg-amber-50 text-amber-900 border-amber-200',
  developing: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  not_checked: 'bg-slate-100 text-[#475569] border-slate-200',
};

export function MyLearningView() {
  const {
    state,
    conceptEvidence,
    recommendation,
    startInitialAssessment,
    selectTopic,
    setActiveStage,
    toggleSavedResource,
    openExploreSection,
  } = usePortal();

  const savedResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => state.savedResourceIds.includes(r.id)),
    [state.savedResourceIds]
  );

  const initialAttempts = useMemo(
    () => state.assessmentAttempts.filter((a) => a.kind === 'initial_profile'),
    [state.assessmentAttempts]
  );

  const allMasteryAttempts = useMemo(
    () =>
      Object.values(state.masteryHistory)
        .flat()
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    [state.masteryHistory]
  );

  const handleRetakeInitial = () => {
    startInitialAssessment({
      timingPreference: state.academicProfile.timingPreference,
      isRetake: true,
    });
    setActiveStage('onboarding');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            My Learning
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Your knowledge profile, repair plan, and saved work
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Evidence-based concept states and check history scoped to your account ({state.session?.studentId}).
          </p>
        </div>

        <button
          type="button"
          data-testid="my-learning-retake-profile-btn"
          onClick={handleRetakeInitial}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-semibold text-[#0B132B] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {state.learningProfile.initialStatus === 'completed'
              ? 'Update / Retake Profile Check'
              : 'Take Profile Check'}
          </span>
        </button>
      </div>

      {/* 1. Targeted Repair Plan (Top 1–3 steps with WHY) */}
      <section className="space-y-3" aria-labelledby="repair-plan-heading">
        <h2 id="repair-plan-heading" className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <span>Targeted Repair Plan</span>
        </h2>

        {recommendation.steps.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-5 text-xs text-[#475569]">
            {recommendation.reason}
          </div>
        ) : (
          <div className="space-y-2.5">
            {recommendation.unavailableNote && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-950">
                {recommendation.unavailableNote}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {recommendation.steps.map((step, idx) => (
                <div
                  key={step.conceptId}
                  data-testid={`repair-step-${step.conceptId}`}
                  className="rounded-2xl bg-white border border-[#E2E8F0] p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                      Step {idx + 1}
                    </div>
                    <div className="text-sm font-semibold text-[#0B132B]">{step.title}</div>
                    <p className="text-xs text-[#475569] leading-relaxed">{step.reason}</p>
                    {step.evidenceLine && (
                      <p className="text-[11px] font-mono text-[#64748B]">{step.evidenceLine}</p>
                    )}
                  </div>
                  {step.available && step.topicId ? (
                    <button
                      type="button"
                      onClick={() => selectTopic(step.topicId as TopicId, 'studio', 'understand')}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                    >
                      <span>Open Topic</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#64748B] bg-slate-100 rounded-lg px-2.5 py-1.5">
                      Standalone lesson not published yet
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Canonical Concept-Level Knowledge Profile */}
      <section className="space-y-3" aria-labelledby="knowledge-profile-heading">
        <h2 id="knowledge-profile-heading" className="text-sm font-semibold text-[#0B132B]">
          Concept-Level Knowledge Profile
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {KNOWLEDGE_AREAS.map((area) => {
            const areaConcepts = CONCEPTS.filter((c) => c.area === area);
            return (
              <div key={area} className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-3">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#475569]">
                  {AREA_LABELS[area]}
                </div>
                <div className="space-y-2.5">
                  {areaConcepts.map((concept) => {
                    const summary = conceptEvidence[concept.id] ?? {
                      conceptId: concept.id,
                      state: 'not_checked' as const,
                      correct: 0,
                      incorrect: 0,
                      unknown: 0,
                      scored: 0,
                      attemptIds: [],
                    };
                    return (
                      <div
                        key={concept.id}
                        data-testid={`profile-concept-${concept.id}`}
                        className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {concept.topicId ? (
                            <button
                              type="button"
                              onClick={() => selectTopic(concept.topicId as TopicId, 'studio', 'understand')}
                              className="text-xs font-semibold text-[#0B132B] hover:text-[#1D4ED8] text-left cursor-pointer"
                            >
                              {concept.name}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-[#0B132B]">{concept.name}</span>
                          )}
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATE_PILL[summary.state]}`}
                          >
                            {STATE_LABELS[summary.state]}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#475569]">{describeEvidence(summary)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Recent Learning */}
      {state.visitedTopics.length > 0 && (
        <section className="space-y-3" aria-labelledby="recent-topics-heading">
          <h2 id="recent-topics-heading" className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <span>Recent Learning</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.visitedTopics.map((id) => {
              const topic = getTopicById(id);
              const evidenceState = conceptEvidence[id]?.state ?? 'not_checked';
              return (
                <div
                  key={id}
                  className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0B132B] truncate">{topic.title}</div>
                    <div className="text-[11px] text-[#475569]">{STATE_LABELS[evidenceState]}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTopic(id, 'studio', 'understand')}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-medium text-[#0F172A] cursor-pointer shrink-0"
                  >
                    Open
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Assessment History (Preserves First Attempts & Retakes) */}
      <section className="space-y-3" aria-labelledby="assessment-history-heading">
        <h2 id="assessment-history-heading" className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          <span>Assessment History</span>
        </h2>

        {initialAttempts.length === 0 && allMasteryAttempts.length === 0 ? (
          <p className="text-xs text-[#475569]">
            No completed assessments recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {initialAttempts.map((att, idx) => {
              const scored = att.responses.filter(
                (r) => r.outcome === 'correct' || r.outcome === 'incorrect'
              ).length;
              const correct = att.responses.filter((r) => r.outcome === 'correct').length;
              return (
                <div
                  key={att.id}
                  className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#0B132B]">
                        Initial Profile Check #{initialAttempts.length - idx}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-[#475569]">
                        {att.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      {correct}/{scored} scored questions · {att.itemIds.length} items served
                    </div>
                  </div>
                  {att.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => setActiveStage('onboarding')}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0B132B] text-white text-xs font-semibold cursor-pointer"
                    >
                      Resume
                    </button>
                  )}
                </div>
              );
            })}

            {allMasteryAttempts.map((res) => {
              const topic = getTopicById(res.topicId);
              return (
                <div
                  key={res.attemptId ?? `${res.topicId}-${res.completedAt}`}
                  className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#0B132B]">
                        {topic.title} — Independent Check
                      </span>
                      {res.passed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Demonstrated in check
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Needs review
                        </span>
                      )}
                      {res.isRepeat && (
                        <span className="text-[10px] font-mono text-[#64748B]">
                          Attempt #{res.attemptNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Score: {res.score}/{res.total} ({res.percentage}%)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTopic(res.topicId, 'quiz2')}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:border-[#2563EB] cursor-pointer"
                  >
                    View Result
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Saved Resources */}
      <section className="space-y-3" aria-labelledby="saved-resources-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="saved-resources-heading" className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <span>Saved Resources ({savedResources.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => openExploreSection('resources')}
            className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Browse Resources →
          </button>
        </div>

        {savedResources.length === 0 ? (
          <p className="text-xs text-[#475569]">
            Save helpful visual guides or video segments in Explore → Resources to keep them handy here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedResources.map((res) => (
              <div
                key={res.id}
                data-testid={`saved-resource-${res.id}`}
                className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0B132B] truncate">{res.title}</div>
                  <div className="text-[11px] text-[#475569] truncate">
                    {res.provider} · {res.estimatedDuration}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {res.url ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#1D4ED8]"
                    >
                      Open <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectTopic(res.topicId, 'studio', 'understand')}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#1D4ED8] cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${res.title} from saved resources`}
                    onClick={() => toggleSavedResource(res.id)}
                    className="min-h-[34px] p-1.5 rounded-lg text-[#64748B] hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
