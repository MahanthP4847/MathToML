'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  PauseCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { MathText } from '@/components/MathText';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { AREA_LABELS, CONCEPTS, getConcept, KNOWLEDGE_AREAS } from '@/lib/personalization/concepts';
import { canChangeResponse } from '@/lib/personalization/engine';
import { describeEvidence, STATE_LABELS } from '@/lib/personalization/evidence';
import { getItem, toPublicItem } from '@/lib/personalization/itemBank';
import type { Confidence, EvidenceState } from '@/lib/personalization/types';
import { TopicId } from '@/types/portal';

interface AssessmentEngineProps {
  onSaveAndExit?: () => void;
  onCompleteDone?: () => void;
  showSummaryOnFinish?: boolean;
}

const CONFIDENCE_OPTIONS: Array<{ id: Confidence; label: string }> = [
  { id: 'unsure', label: 'Unsure' },
  { id: 'fairly_sure', label: 'Fairly sure' },
  { id: 'very_sure', label: 'Very sure' },
];

const STATE_BADGE_STYLES: Record<EvidenceState, string> = {
  demonstrated_in_check: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  needs_review: 'bg-amber-50 text-amber-900 border-amber-200',
  developing: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  not_checked: 'bg-slate-100 text-[#475569] border-slate-200',
};

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AssessmentEngine({
  onSaveAndExit,
  onCompleteDone,
  showSummaryOnFinish = true,
}: AssessmentEngineProps) {
  const {
    state,
    activeInitialAttempt,
    conceptEvidence,
    recommendation,
    startInitialAssessment,
    recordInitialResponse,
    advanceInitialAssessment,
    submitInitialAssessment,
    setActiveStage,
    selectTopic,
  } = usePortal();

  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [reviewScreen, setReviewScreen] = useState(false);
  const [completedAttemptId, setCompletedAttemptId] = useState<string | null>(null);
  const [optionalTimerSeconds, setOptionalTimerSeconds] = useState<number | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);

  const attempt = activeInitialAttempt;
  const submittedAttempt = useMemo(
    () =>
      completedAttemptId
        ? state.assessmentAttempts.find((a) => a.id === completedAttemptId) ?? null
        : null,
    [completedAttemptId, state.assessmentAttempts]
  );

  // Initialize optional timer countdown only if the user turns on the optional timer
  useEffect(() => {
    if (optionalTimerSeconds === null || optionalTimerSeconds <= 0 || reviewScreen || submittedAttempt) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setOptionalTimerSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [optionalTimerSeconds, reviewScreen, submittedAttempt]);

  if (!attempt && !submittedAttempt) {
    return (
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0B132B]">Ready to start your knowledge profile check</h2>
        <p className="text-xs text-[#475569] leading-relaxed">
          Starts untimed with 8–18 short items across core areas. Answering &ldquo;I don&apos;t know&rdquo; is unscored and helps us target checks fairly.
        </p>
        <button
          type="button"
          data-testid="assessment-engine-begin-btn"
          onClick={() => startInitialAssessment({ timingPreference: 'untimed' })}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
        >
          <span>Begin Knowledge Check</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  // Post-submit Results Summary
  if (submittedAttempt && showSummaryOnFinish) {
    const recTopic = recommendation.topicId
      ? TOPIC_NODES.find((t) => t.id === recommendation.topicId)
      : undefined;

    return (
      <div data-testid="initial-assessment-summary" className="space-y-6">
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5 shadow-xs">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Knowledge Profile Updated
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0B132B]">
              Here is what this check showed
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              This profile tracks concept-level evidence from independent questions ({submittedAttempt.itemIds.length} items served). Areas marked &ldquo;I don&apos;t know&rdquo; are not counted as wrong.
            </p>
          </div>

          {/* Primary Recommended Next Step with Evidence-Based WHY */}
          <div className="rounded-2xl bg-[#F8FAFC] border border-blue-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Recommended Next Step
            </div>
            <div className="text-base font-semibold text-[#0B132B]">
              {recTopic ? recTopic.title : recommendation.kind === 'explore' ? 'Explore Topics' : 'Review Concept Evidence'}
            </div>
            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              <strong>Why:</strong> {recommendation.reason}
            </p>
            {recommendation.evidenceLine && (
              <p className="text-xs font-mono text-[#475569]">{recommendation.evidenceLine}</p>
            )}
            {recommendation.unavailableNote && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {recommendation.unavailableNote}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {recTopic ? (
                <button
                  type="button"
                  data-testid="summary-start-recommended"
                  onClick={() => selectTopic(recTopic.id as TopicId, 'studio', 'understand')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Start {recTopic.shortTitle}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="summary-explore-topics"
                  onClick={() => setActiveStage('topics')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Explore Topics</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                data-testid="summary-go-home"
                onClick={() => {
                  if (onCompleteDone) onCompleteDone();
                  else setActiveStage('home');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
              >
                Go to Home
              </button>
            </div>
          </div>

          {/* Concept-Level Evidence Breakdown grouped by Area */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
              Concept-Level Profile
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {KNOWLEDGE_AREAS.map((area) => {
                const areaConcepts = CONCEPTS.filter((c) => c.area === area);
                const checkedInArea = areaConcepts.filter(
                  (c) => {
                    const s = conceptEvidence[c.id];
                    return s && (s.scored > 0 || s.unknown > 0);
                  }
                );
                if (checkedInArea.length === 0) return null;
                return (
                  <div key={area} className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#475569]">
                      {AREA_LABELS[area]}
                    </div>
                    <div className="space-y-2">
                      {checkedInArea.map((concept) => {
                        const summary = conceptEvidence[concept.id];
                        return (
                          <div key={concept.id} className="space-y-0.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0B132B]">
                                {concept.name}
                              </span>
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATE_BADGE_STYLES[summary.state]}`}
                              >
                                {STATE_LABELS[summary.state]}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#475569]">{describeEvidence(summary)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!attempt) return null;

  const activeIdx = attempt.itemIds.length - 1;
  const shownIdx = viewIndex !== null && viewIndex >= 0 && viewIndex <= activeIdx ? viewIndex : activeIdx;
  const currentItemId = attempt.itemIds[shownIdx];
  const rawItem = currentItemId ? getItem(currentItemId) : undefined;
  const publicItem = rawItem ? toPublicItem(rawItem) : null;
  const currentConcept = rawItem ? getConcept(rawItem.primaryConceptId) : undefined;

  const existingResponse = attempt.responses.find((r) => r.itemId === currentItemId);
  const editable = currentItemId ? canChangeResponse(attempt, currentItemId) : false;

  const answeredCount = attempt.responses.filter(
    (r) => r.outcome === 'correct' || r.outcome === 'incorrect'
  ).length;
  const unknownCount = attempt.responses.filter((r) => r.outcome === 'unknown').length;
  const unansweredItemsCount = attempt.itemIds.filter((id) => {
    const r = attempt.responses.find((resp) => resp.itemId === id);
    return !r || r.outcome === 'unanswered';
  }).length;

  const handleSelectOption = (optionId: string) => {
    if (!editable || !publicItem) return;
    setInlineNotice(null);
    recordInitialResponse({
      itemId: publicItem.id,
      selectedOptionId: optionId,
      confidence: existingResponse?.confidence,
    });
  };

  const handleSelectUnknown = () => {
    if (!editable || !publicItem) return;
    setInlineNotice(null);
    recordInitialResponse({
      itemId: publicItem.id,
      unknown: true,
      confidence: existingResponse?.confidence,
    });
  };

  const handleSelectConfidence = (confidence: Confidence) => {
    if (!editable || !publicItem || !existingResponse) return;
    recordInitialResponse({
      itemId: publicItem.id,
      selectedOptionId: existingResponse.selectedOptionId,
      unknown: existingResponse.outcome === 'unknown',
      confidence,
    });
  };

  const handleNextOrSkip = (allowSkip = false) => {
    if (shownIdx < activeIdx) {
      const nextIdx = shownIdx + 1;
      setViewIndex(nextIdx >= activeIdx ? null : nextIdx);
      setInlineNotice(null);
      return;
    }

    if (!publicItem) return;
    if (!existingResponse) {
      if (!allowSkip) {
        setInlineNotice('Choose an option, mark "I don\'t know", or click Skip this item.');
        return;
      }
      recordInitialResponse({
        itemId: publicItem.id,
        selectedOptionId: undefined,
      });
    }

    setInlineNotice(null);
    const next = advanceInitialAssessment();
    if (!next) {
      setReviewScreen(true);
    } else {
      setViewIndex(null);
    }
  };

  const handleBack = () => {
    setInlineNotice(null);
    if (reviewScreen) {
      setReviewScreen(false);
      setViewIndex(activeIdx);
      return;
    }
    if (shownIdx > 0) {
      setViewIndex(shownIdx - 1);
    }
  };

  const handleFinalSubmit = () => {
    const done = submitInitialAssessment();
    if (done) {
      setCompletedAttemptId(done.id);
      if (!showSummaryOnFinish && onCompleteDone) {
        onCompleteDone();
      }
    }
  };

  const handleSaveExit = () => {
    if (onSaveAndExit) {
      onSaveAndExit();
    } else {
      setActiveStage('home');
    }
  };

  // Review screen before final submit
  if (reviewScreen) {
    return (
      <div data-testid="assessment-review-screen" className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5 shadow-xs">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Target className="w-3.5 h-3.5" aria-hidden="true" />
            Review &amp; Submit
          </div>
          <h2 className="text-xl font-semibold text-[#0B132B]">
            Ready to generate your knowledge profile?
          </h2>
          <p className="text-xs sm:text-sm text-[#475569]">
            You completed {attempt.itemIds.length} adaptive questions across {KNOWLEDGE_AREAS.length} areas.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
            <div className="text-base font-bold text-[#1D4ED8]">{answeredCount}</div>
            <div className="text-[11px] text-[#334155]">Answered</div>
          </div>
          <div className="rounded-xl bg-slate-100 border border-slate-200 p-3">
            <div className="text-base font-bold text-[#334155]">{unknownCount}</div>
            <div className="text-[11px] text-[#475569]">I don&apos;t know (unscored)</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="text-base font-bold text-amber-900">{unansweredItemsCount}</div>
            <div className="text-[11px] text-amber-800">Skipped (unscored)</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Last Question</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="assessment-save-exit-btn"
              onClick={handleSaveExit}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
            >
              <PauseCircle className="w-4 h-4" aria-hidden="true" />
              <span>Save &amp; Exit</span>
            </button>

            <button
              type="button"
              data-testid="assessment-submit-btn"
              onClick={handleFinalSubmit}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>See My Profile</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="assessment-engine" className="space-y-4">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Question ${shownIdx + 1} of up to ${attempt.maxItems}. ${currentConcept?.name ?? ''}`}
      </div>

      {/* Progress & Timer Header (Zero AI Tutor Access Here) */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[#0B132B]" data-testid="assessment-progress-label">
            Question {shownIdx + 1} of up to {attempt.maxItems}
          </div>
          <div className="text-[11px] text-[#475569]">
            {currentConcept ? `${AREA_LABELS[currentConcept.area]} · ${currentConcept.name}` : 'Adaptive check'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {optionalTimerSeconds === null ? (
            <button
              type="button"
              data-testid="assessment-timer-toggle"
              onClick={() => setOptionalTimerSeconds(900)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#334155] text-[11px] font-medium cursor-pointer"
              title="Untimed by default — click only if you prefer a self-paced countdown"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Untimed (default) · Optional timer</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <span
                data-testid="assessment-timer-readout"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-50 border border-blue-200 text-[#1D4ED8] text-[11px] font-mono font-semibold"
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {optionalTimerSeconds === 0 ? 'Timer ended (no auto-submit)' : formatSeconds(optionalTimerSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setOptionalTimerSeconds((s) => (s ?? 0) + 300)}
                className="min-h-[32px] px-2 py-1 rounded-lg border border-[#CBD5E1] text-[11px] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
              >
                +5 min
              </button>
              <button
                type="button"
                onClick={() => setOptionalTimerSeconds(null)}
                className="min-h-[32px] px-2 py-1 rounded-lg border border-[#CBD5E1] text-[11px] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
              >
                Turn off
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid="assessment-save-exit-btn"
            onClick={handleSaveExit}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save &amp; exit</span>
          </button>
        </div>
      </div>

      {/* Single Question Card */}
      {publicItem && (
        <fieldset className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4 shadow-xs">
          <legend className="sr-only">
            Question {shownIdx + 1}: {publicItem.prompt}
          </legend>

          {!editable && (
            <div
              data-testid="assessment-locked-notice"
              className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-[#475569] flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Earlier answer locked because later questions adapted to it. You can still review your response.
              </span>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-base sm:text-lg font-medium text-[#0B132B] leading-relaxed">
              {publicItem.prompt}
            </h2>
            {publicItem.latexPrompt && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 overflow-x-auto">
                <MathText latex={publicItem.latexPrompt} displayMode />
              </div>
            )}
          </div>

          <div className="space-y-2" role="radiogroup" aria-label="Answer options">
            {publicItem.options.map((opt) => {
              const selected =
                existingResponse?.outcome !== 'unknown' &&
                existingResponse?.selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!editable}
                  data-testid={`assessment-opt-${opt.id}`}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`w-full min-h-[48px] flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition-colors ${
                    !editable ? 'opacity-80 cursor-default' : 'cursor-pointer'
                  } ${
                    selected
                      ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B] font-medium'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-[11px] font-bold uppercase shrink-0 ${
                      selected
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-slate-50 border-[#CBD5E1] text-[#475569]'
                    }`}
                  >
                    {opt.id}
                  </span>
                  <span className="leading-snug">{opt.label}</span>
                </button>
              );
            })}

            {/* Unscored "I don't know" option */}
            <button
              type="button"
              role="radio"
              aria-checked={existingResponse?.outcome === 'unknown'}
              disabled={!editable}
              data-testid="assessment-opt-unknown"
              onClick={handleSelectUnknown}
              className={`w-full min-h-[48px] flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition-colors ${
                !editable ? 'opacity-80 cursor-default' : 'cursor-pointer'
              } ${
                existingResponse?.outcome === 'unknown'
                  ? 'border-amber-400 bg-amber-50 text-amber-950 font-medium'
                  : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] text-[#475569]'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0 text-[#475569]" aria-hidden="true" />
              <span>
                I don&apos;t know yet{' '}
                <span className="text-[11px] text-[#64748B]">(unscored — not counted as wrong)</span>
              </span>
            </button>
          </div>

          {/* Optional Confidence (never affects score) */}
          {editable && existingResponse && (
            <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#475569]">
                Confidence (optional, never changes your score):
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Optional confidence level">
                {CONFIDENCE_OPTIONS.map((conf) => {
                  const active = existingResponse.confidence === conf.id;
                  return (
                    <button
                      key={conf.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectConfidence(conf.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        active
                          ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8] font-semibold'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      {conf.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {inlineNotice && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900"
            >
              {inlineNotice}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              data-testid="assessment-back-btn"
              disabled={shownIdx === 0}
              onClick={handleBack}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 text-xs font-medium text-[#334155] cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {editable && !existingResponse && (
                <button
                  type="button"
                  data-testid="assessment-skip-item-btn"
                  onClick={() => handleNextOrSkip(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] cursor-pointer"
                >
                  Skip for now
                </button>
              )}

              {editable && attempt.itemIds.length >= attempt.minItems && (
                <button
                  type="button"
                  data-testid="assessment-finish-early-btn"
                  onClick={() => setReviewScreen(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0B132B] cursor-pointer"
                >
                  Finish now
                </button>
              )}

              <button
                type="button"
                data-testid="assessment-next-btn"
                onClick={() => handleNextOrSkip(false)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                <span>{shownIdx < activeIdx ? 'Return to Current' : 'Next'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </fieldset>
      )}
    </div>
  );
}
