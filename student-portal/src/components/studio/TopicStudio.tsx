'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  FlaskConical,
  Printer,
  Target,
  X,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { CURATED_RESOURCES } from '@/data/resources';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { LearningLadderView } from '@/components/learning/LearningLadderView';
import { MathStepsTab } from '@/components/learning/MathStepsTab';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import { CodeToolsPanel } from '@/components/studio/CodeToolsPanel';
import { InteractiveSimulator } from '@/components/studio/InteractiveSimulator';
import { ReviewTabPanel } from '@/components/review/ReviewTabPanel';
import { GroqTutorPanel } from '@/components/tutor/GroqTutorPanel';
import { STATE_LABELS } from '@/lib/personalization/evidence';
import { projectEvidenceForTutor } from '@/lib/personalization/recommend';
import type { EvidenceState } from '@/lib/personalization/types';
import { TopicId, WorkspaceSection } from '@/types/portal';

const STATE_BADGE_STYLES: Record<EvidenceState, string> = {
  demonstrated_in_check: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  needs_review: 'bg-amber-50 text-amber-900 border-amber-200',
  developing: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  not_checked: 'bg-slate-100 text-[#475569] border-slate-200',
};

export function TopicStudio() {
  const {
    state,
    conceptEvidence,
    selectTopic,
    setActiveStage,
    setStudioTab,
    openExploreSection,
    pushReturnContext,
    popReturnContext,
    toggleSavedResource,
    updateLastLearningLocation,
  } = usePortal();

  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);
  const [tutorPrompt, setTutorPrompt] = useState<string | null>(null);
  const [showTutorDrawer, setShowTutorDrawer] = useState<boolean>(false);
  const [showCheatSheet, setShowCheatSheet] = useState<boolean>(false);
  const [experimentPrediction, setExperimentPrediction] = useState<string>('');
  const [experimentReflection, setExperimentReflection] = useState<string>('');
  const askTutorBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeDrawerBtnRef = useRef<HTMLButtonElement | null>(null);

  const topic = useMemo(
    () => getTopicById(state.selectedTopicId),
    [state.selectedTopicId]
  );

  // Map legacy 5-tab state cleanly into 2 workspace sections: 'learn' | 'practice'
  const activeSection: WorkspaceSection =
    state.activeStudioTab === 'experiment' || state.activeStudioTab === 'review'
      ? 'practice'
      : 'learn';

  const capabilityProfile = state.capabilityProfiles[topic.id];
  const topicEvidence = conceptEvidence[topic.id];
  const evidenceState: EvidenceState = topicEvidence?.state ?? 'not_checked';
  const lastReturn = state.returnStack[state.returnStack.length - 1];

  const tutorEvidence = useMemo(
    () => projectEvidenceForTutor(state.learningProfile, conceptEvidence, topic.id),
    [conceptEvidence, state.learningProfile, topic.id]
  );

  const topicResources = useMemo(
    () => CURATED_RESOURCES.filter((r) => r.published && r.topicId === topic.id),
    [topic.id]
  );

  const activePair = useMemo(
    () =>
      topic.mathCodePairs.find((p) => p.tokenId === activeTokenId) ??
      topic.mathCodePairs[0],
    [topic.mathCodePairs, activeTokenId]
  );

  // Escape key & initial focus management for the accessible Tutor Drawer
  useEffect(() => {
    if (!showTutorDrawer) return undefined;
    const focusTimer = window.setTimeout(() => {
      closeDrawerBtnRef.current?.focus();
    }, 0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowTutorDrawer(false);
        askTutorBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showTutorDrawer]);

  const handleCloseDrawer = useCallback(() => {
    setShowTutorDrawer(false);
    askTutorBtnRef.current?.focus();
  }, []);

  const handleSwitchSection = useCallback(
    (section: WorkspaceSection) => {
      setStudioTab(section === 'practice' ? 'experiment' : 'understand');
      updateLastLearningLocation(topic.id, section);
    },
    [setStudioTab, topic.id, updateLastLearningLocation]
  );

  const handleSwitchTopic = useCallback(
    (targetId: TopicId, pushReturn = false) => {
      setTutorPrompt(null);
      setShowTutorDrawer(false);
      if (pushReturn && targetId !== topic.id) {
        pushReturnContext({
          topicId: topic.id,
          stage: 'studio',
          studioTab: activeSection === 'practice' ? 'experiment' : 'understand',
          label: `${topic.shortTitle}`,
        });
      }
      selectTopic(targetId, 'studio', 'understand');
    },
    [activeSection, pushReturnContext, selectTopic, topic.id, topic.shortTitle]
  );

  const handleAskTutor = useCallback((prompt: string) => {
    setTutorPrompt(prompt);
    setShowTutorDrawer(true);
  }, []);

  const handleTutorPromptConsumed = useCallback(() => {
    setTutorPrompt(null);
  }, []);

  const isAssessed =
    Boolean(capabilityProfile && (capabilityProfile.answeredCount ?? capabilityProfile.total) > 0) ||
    evidenceState !== 'not_checked';

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 pb-20 space-y-5">
      {/* Return banner when visiting a prerequisite from an ML topic */}
      {lastReturn && (
        <div
          data-testid="studio-return-banner"
          className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 print:hidden"
        >
          <span className="text-xs text-[#1E3A8A]">
            Reviewing prerequisite for <strong>{lastReturn.label}</strong>
          </span>
          <button
            type="button"
            data-testid="studio-return-origin-btn"
            onClick={popReturnContext}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-blue-300 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to {lastReturn.label}</span>
          </button>
        </div>
      )}

      {/* Unified Topic Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 print:hidden">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openExploreSection('topics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Explore</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-mono text-[#1D4ED8]">
              {topic.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
            </span>

            {isAssessed ? (
              <span
                data-testid="studio-calibration-badge"
                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${STATE_BADGE_STYLES[evidenceState]}`}
              >
                {evidenceState === 'demonstrated_in_check' ? (
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Target className="w-3 h-3" aria-hidden="true" />
                )}
                {capabilityProfile && (capabilityProfile.answeredCount ?? capabilityProfile.total) > 0
                  ? `${STATE_LABELS[evidenceState]} (${capabilityProfile.score}/${capabilityProfile.total} in Quick Check)`
                  : STATE_LABELS[evidenceState]}
              </span>
            ) : (
              <span
                data-testid="studio-default-badge"
                className="inline-flex items-center gap-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-[#475569] border border-slate-200"
              >
                Default learning path (unassessed)
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A]">
            {topic.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] max-w-2xl leading-relaxed">
            {topic.summary}
          </p>

          {/* Compact Prerequisite Chips ("Math you need:") */}
          {topic.prerequisites.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-[#475569]">Math you need:</span>
              {topic.prerequisites.map((preId) => {
                const pre = getTopicById(preId);
                const preState = conceptEvidence[preId]?.state ?? 'not_checked';
                return (
                  <button
                    key={preId}
                    type="button"
                    data-testid={`studio-prereq-${preId}`}
                    onClick={() => handleSwitchTopic(preId, true)}
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${STATE_BADGE_STYLES[preState]} hover:border-[#2563EB]`}
                  >
                    <span>{pre.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Single Contextual Tutor Action Button */}
        <div className="shrink-0">
          <button
            ref={askTutorBtnRef}
            type="button"
            data-testid="ask-tutor-btn"
            aria-expanded={showTutorDrawer}
            onClick={() => setShowTutorDrawer(true)}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Bot className="w-4 h-4" aria-hidden="true" />
            <span>Ask about this</span>
          </button>
        </div>
      </div>

      {/* 2-Section Workspace Tabs: Learn & Practice */}
      <div
        role="tablist"
        aria-label="Topic workspace sections"
        className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2 print:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'learn'}
          data-testid="studio-tab-learn"
          onClick={() => handleSwitchSection('learn')}
          className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeSection === 'learn'
              ? 'bg-[#0B132B] text-white'
              : 'bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#2563EB]'
          }`}
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Learn</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'practice'}
          data-testid="studio-tab-practice"
          onClick={() => handleSwitchSection('practice')}
          className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeSection === 'practice'
              ? 'bg-[#0B132B] text-white'
              : 'bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#2563EB]'
          }`}
        >
          <FlaskConical className="w-4 h-4" aria-hidden="true" />
          <span>Practice</span>
        </button>
      </div>

      {/* Section Content */}
      <div role="tabpanel" aria-label={`${activeSection} section`} className="space-y-6">
        {activeSection === 'learn' ? (
          <div className="space-y-6">
            {/* 1. Four-Step Concept Ladder (#20, #09) */}
            <LearningLadderView
              topic={topic}
              onJumpToTab={(t) => setStudioTab(t)}
            />

            {/* 2. Symbol Translator (#06), Expandable Algebra (#10), Step Builder (#16) */}
            <MathStepsTab key={topic.id} topic={topic} />

            {/* 3. Unified Math-to-Code X-Ray (#11, #13, #14, #15) + Shape Checker */}
            <MathCodeXRay
              topic={topic}
              activeTokenId={activePair?.tokenId ?? null}
              onSelectTokenId={setActiveTokenId}
              onAskTutor={handleAskTutor}
            />

            <CodeToolsPanel key={topic.id} topic={topic} />

            {/* 4. Contextual Visual Cheat Sheet (#08) & Reviewed Video/Resource Links (#27) */}
            <section
              aria-labelledby="topic-visual-resources-heading"
              className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    Summary Guide &amp; Reviewed Resources
                  </div>
                  <h2 id="topic-visual-resources-heading" className="text-base font-semibold text-[#0B132B]">
                    One-page cheat sheet &amp; supporting guides for {topic.shortTitle}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <button
                    type="button"
                    aria-expanded={showCheatSheet}
                    onClick={() => setShowCheatSheet((v) => !v)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0B132B] cursor-pointer"
                  >
                    {showCheatSheet ? 'Hide One-Page Cheat Sheet' : 'Open One-Page Cheat Sheet'}
                  </button>
                  {showCheatSheet && (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B132B] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Print</span>
                    </button>
                  )}
                </div>
              </div>

              {showCheatSheet && (
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <div className="font-semibold text-[#0B132B]">Core Formula &amp; Purpose</div>
                    <p className="text-[#334155] leading-relaxed">{topic.summary}</p>
                    <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 overflow-x-auto">
                      <MathText latex={topic.ladder.simpleRule.latex} displayMode />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="font-semibold text-[#0B132B]">Worked Numeric Check</div>
                    <div className="text-[#334155]">{topic.ladder.numericalExample.input}</div>
                    <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 overflow-x-auto">
                      <MathText latex={topic.ladder.numericalExample.calculationLatex} />
                    </div>
                    <div className="font-medium text-emerald-800">
                      {topic.ladder.numericalExample.output}
                    </div>
                  </div>
                </div>
              )}

              {topicResources.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topicResources.map((res) => {
                    const isSaved = state.savedResourceIds.includes(res.id);
                    return (
                      <div
                        key={res.id}
                        className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="font-semibold text-[#0B132B]">{res.title}</div>
                          <div className="text-[11px] text-[#475569]">
                            {res.provider} · {res.estimatedDuration}
                          </div>
                          {res.segmentLabel && (
                            <div className="text-[11px] font-mono text-[#1D4ED8]">{res.segmentLabel}</div>
                          )}
                          {res.url && (
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline pt-0.5"
                            >
                              <span>Open Video Segment</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <button
                          type="button"
                          aria-pressed={isSaved}
                          onClick={() => toggleSavedResource(res.id)}
                          aria-label={isSaved ? `Unsave ${res.title}` : `Save ${res.title}`}
                          className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer shrink-0 ${
                            isSaved
                              ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white text-[#475569]'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : (
          /* Practice Section */
          <div className="space-y-6">
            {/* 1. Predict -> Manipulate -> Observe -> Explain Simulator (#07) */}
            <div className="space-y-4">
              <section className="rounded-2xl bg-blue-50/60 border border-blue-200 p-4 space-y-2">
                <label
                  htmlFor="experiment-prediction-input"
                  className="block text-xs font-semibold text-[#0B132B]"
                >
                  1. Predict before experimenting: What do you expect will happen when you change the parameters?
                </label>
                <input
                  id="experiment-prediction-input"
                  type="text"
                  value={experimentPrediction}
                  onChange={(e) => setExperimentPrediction(e.target.value)}
                  placeholder="Write a 1-sentence prediction before adjusting controls..."
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] outline-none"
                />
              </section>

              <InteractiveSimulator topic={topic} />

              <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
                <label
                  htmlFor="experiment-reflection-input"
                  className="block text-xs font-semibold text-[#0B132B]"
                >
                  2. Observe &amp; Explain: Did the numbers match your prediction?
                </label>
                <textarea
                  id="experiment-reflection-input"
                  rows={2}
                  value={experimentReflection}
                  onChange={(e) => setExperimentReflection(e.target.value)}
                  placeholder="Note what changed in the readout..."
                  className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] outline-none"
                />
              </section>
            </div>

            {/* 2. Conceptual Viva (#22) & Explain-It-Back (#21) */}
            <ReviewTabPanel
              key={topic.id}
              topic={topic}
              showCheatSheet={false}
              onAskTutorExplainBack={(text) =>
                handleAskTutor(`Evaluate my explanation of ${topic.title}: "${text}"`)
              }
            />

            {/* 3. Contextual Assessments (Quick Check #01 + Independent Check) */}
            <section
              aria-labelledby="topic-checks-heading"
              className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                  Check Your Understanding
                </div>
                <h2 id="topic-checks-heading" className="text-base font-semibold text-[#0B132B]">
                  Independent check &amp; optional diagnostic
                </h2>
                <p className="text-xs text-[#475569]">
                  Independent checks are untimed with the AI Tutor unavailable so results reflect what you can solve on your own.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="open-quiz2-btn"
                  onClick={() => setActiveStage('quiz2')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Take Independent Concept Check</span>
                </button>

                <button
                  type="button"
                  data-testid="open-topic-quick-check-btn"
                  onClick={() => selectTopic(topic.id, 'quiz1')}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-medium text-[#334155] cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{capabilityProfile ? 'Retake Topic Quick Check' : 'Take 5-min Topic Quick Check'}</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Single Accessible Slide-Over Contextual AI Tutor Drawer */}
      {showTutorDrawer && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-xs flex justify-end print:hidden"
          onClick={handleCloseDrawer}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tutor-drawer-title"
            data-testid="tutor-drawer"
            className="w-full max-w-xl h-full bg-[#F8FAFC] border-l border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 id="tutor-drawer-title" className="text-sm font-semibold text-[#0B132B]">
                  Ask About {topic.shortTitle}
                </h2>
              </div>
              <button
                ref={closeDrawerBtnRef}
                type="button"
                data-testid="close-tutor-drawer-btn"
                aria-label="Close AI Tutor drawer"
                onClick={handleCloseDrawer}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0B132B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <GroqTutorPanel
                topic={topic}
                capabilityProfile={capabilityProfile}
                tutorEvidence={tutorEvidence}
                showDeveloperControls={false}
                externalPrompt={tutorPrompt}
                onExternalPromptConsumed={handleTutorPromptConsumed}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
