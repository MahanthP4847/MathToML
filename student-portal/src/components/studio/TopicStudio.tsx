'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  FlaskConical,
  FileCheck2,
  Sigma,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { LearningLadderView } from '@/components/learning/LearningLadderView';
import { MathStepsTab } from '@/components/learning/MathStepsTab';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import { CodeToolsPanel } from '@/components/studio/CodeToolsPanel';
import { InteractiveSimulator } from '@/components/studio/InteractiveSimulator';
import { ReviewTabPanel } from '@/components/review/ReviewTabPanel';
import { GroqTutorPanel } from '@/components/tutor/GroqTutorPanel';
import { StudioTab, TopicId } from '@/types/portal';

const STUDIO_TABS: Array<{
  id: StudioTab;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'understand', label: 'Understand', icon: <BookOpen className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'math', label: 'Math & Steps', icon: <Sigma className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'code', label: 'Code', icon: <Code2 className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'experiment', label: 'Experiment', icon: <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'review', label: 'Review', icon: <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" /> },
];

export function TopicStudio() {
  const {
    state,
    selectTopic,
    setActiveStage,
    setStudioTab,
    pushReturnContext,
    popReturnContext,
  } = usePortal();

  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);
  const [tutorPrompt, setTutorPrompt] = useState<string | null>(null);
  const [showTutor, setShowTutor] = useState<boolean>(true);
  const [experimentPrediction, setExperimentPrediction] = useState<string>('');
  const [experimentReflection, setExperimentReflection] = useState<string>('');
  const tutorSectionRef = useRef<HTMLDivElement | null>(null);

  const topic = useMemo(
    () => getTopicById(state.selectedTopicId),
    [state.selectedTopicId]
  );

  const mlTargets = useMemo(
    () => TOPIC_NODES.filter((n) => n.kind === 'ml-target'),
    []
  );

  const activeTab = state.activeStudioTab;
  const capabilityProfile = state.capabilityProfiles[topic.id];
  const masteryResult = state.masteryResults[topic.id];
  const isPassed = masteryResult?.passed === true;
  const lastReturn = state.returnStack[state.returnStack.length - 1];

  const activePair = useMemo(
    () =>
      topic.mathCodePairs.find((p) => p.tokenId === activeTokenId) ??
      topic.mathCodePairs[0],
    [topic.mathCodePairs, activeTokenId]
  );

  // Switch topics freely without compulsory Quiz 1 blocking
  const handleSwitchTopic = useCallback(
    (targetId: TopicId, pushReturn = false) => {
      setTutorPrompt(null);
      if (pushReturn && targetId !== topic.id) {
        pushReturnContext({
          topicId: topic.id,
          stage: 'studio',
          studioTab: activeTab,
          label: `${topic.shortTitle} (${activeTab} tab)`,
        });
      }
      selectTopic(targetId, 'studio', 'understand');
    },
    [activeTab, pushReturnContext, selectTopic, topic.id, topic.shortTitle]
  );

  const handleAskTutor = useCallback((prompt: string) => {
    setShowTutor(true);
    setTutorPrompt(prompt);
    tutorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const handleTutorPromptConsumed = useCallback(() => {
    setTutorPrompt(null);
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 pb-20 space-y-5">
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
            <span>Return to {lastReturn.label}</span>
          </button>
        </div>
      )}

      {/* Studio Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 print:hidden">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectTopic(topic.id, 'overview')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Topic Overview</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-mono text-[#475569]">{topic.semesterTag}</span>

            {capabilityProfile && (capabilityProfile.answeredCount ?? capabilityProfile.total) > 0 ? (
              <span
                data-testid="studio-calibration-badge"
                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] border border-blue-200"
              >
                <Target className="w-3 h-3" aria-hidden="true" />
                Personalized from Quick Check ({capabilityProfile.score}/{capabilityProfile.total})
              </span>
            ) : (
              <span
                data-testid="studio-default-badge"
                className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-[#475569] border border-slate-200"
              >
                Default learning path (unassessed)
              </span>
            )}

            {isPassed && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Concept check passed
              </span>
            )}
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            {topic.title}
          </h1>
          <p className="text-xs text-[#475569] max-w-2xl">{topic.summary}</p>
        </div>

        {/* Topic Quick Switcher & Check Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1 text-xs">
            {mlTargets.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSwitchTopic(m.id, false)}
                className={`min-h-[34px] px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  topic.id === m.id
                    ? 'bg-white text-[#1D4ED8] border border-[#E2E8F0]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {m.shortTitle}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => selectTopic(topic.id, 'quiz1')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{capabilityProfile ? 'Retake Quick Check' : '5m Quick Check'}</span>
          </button>

          <button
            type="button"
            onClick={() => selectTopic(topic.id, 'plan')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Repair Plan</span>
          </button>

          <button
            type="button"
            data-testid="open-quiz2-btn"
            onClick={() => setActiveStage('quiz2')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Check Learning (Quiz 2)</span>
          </button>
        </div>
      </div>

      {/* Prerequisite Strip with Explicit Return Tracking */}
      {topic.prerequisites.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-medium text-[#475569]">
              Prerequisites:
            </span>
            {topic.prerequisites.map((preId) => {
              const pre = getTopicById(preId);
              const preProfile = state.capabilityProfiles[preId];
              const prePassed = state.masteryResults[preId]?.passed === true;
              return (
                <button
                  key={preId}
                  type="button"
                  data-testid={`studio-prereq-${preId}`}
                  onClick={() => handleSwitchTopic(preId, true)}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                    prePassed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : preProfile
                      ? 'bg-blue-50 border-blue-200 text-[#1D4ED8] hover:bg-blue-100'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155] hover:border-[#2563EB]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      prePassed
                        ? 'bg-emerald-500'
                        : preProfile
                        ? 'bg-blue-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  {pre.shortTitle}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#475569]">
            Click any prerequisite to refresh it — a return link brings you right back here.
          </span>
        </div>
      )}

      {/* 5 Cohesive Studio Tabs + Optional Tutor Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2 print:hidden">
        <div
          role="tablist"
          aria-label="Learning Studio tabs"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full"
        >
          {STUDIO_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`studio-tab-${tab.id}`}
                onClick={() => setStudioTab(tab.id)}
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#0B132B] text-white'
                    : 'bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#2563EB]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={showTutor}
          data-testid="toggle-tutor-btn"
          onClick={() => setShowTutor((prev) => !prev)}
          className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
            showTutor
              ? 'bg-blue-50 border-blue-300 text-[#1D4ED8]'
              : 'bg-white border-[#CBD5E1] text-[#334155]'
          }`}
        >
          <Bot className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showTutor ? 'Hide AI Tutor' : 'Open Optional AI Tutor'}</span>
        </button>
      </div>

      {/* Tab Content */}
      <div role="tabpanel" aria-label={`${activeTab} workspace`} className="space-y-6">
        {activeTab === 'understand' && (
          <LearningLadderView topic={topic} onJumpToTab={(t) => setStudioTab(t)} />
        )}

        {activeTab === 'math' && <MathStepsTab key={topic.id} topic={topic} />}

        {activeTab === 'code' && (
          <div className="space-y-6">
            <MathCodeXRay
              topic={topic}
              activeTokenId={activePair?.tokenId ?? null}
              onSelectTokenId={(id) => setActiveTokenId(id)}
              onAskTutor={handleAskTutor}
            />
            <CodeToolsPanel key={topic.id} topic={topic} />
          </div>
        )}

        {activeTab === 'experiment' && (
          <div className="space-y-4">
            {/* Predict -> Manipulate -> Observe -> Explain prompt (#07) */}
            <section className="rounded-2xl bg-blue-50/60 border border-blue-200 p-4 space-y-2">
              <label
                htmlFor="experiment-prediction-input"
                className="block text-xs font-semibold text-[#0B132B]"
              >
                1. Predict before moving sliders: What do you expect will happen when you increase the main parameter (e.g., learning rate, variance angle, or logit spread)?
              </label>
              <input
                id="experiment-prediction-input"
                type="text"
                value={experimentPrediction}
                onChange={(e) => setExperimentPrediction(e.target.value)}
                placeholder="Write a quick 1-sentence prediction before experimenting..."
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] outline-none"
              />
            </section>

            {/* Retain all 10 existing deterministic interactive simulators */}
            <InteractiveSimulator topic={topic} />

            {/* Post-experiment explanation reflection */}
            <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
              <label
                htmlFor="experiment-reflection-input"
                className="block text-xs font-semibold text-[#0B132B]"
              >
                2. Observe &amp; Explain: Did the numerical readout match your prediction? Why?
              </label>
              <textarea
                id="experiment-reflection-input"
                rows={2}
                value={experimentReflection}
                onChange={(e) => setExperimentReflection(e.target.value)}
                placeholder="Summarize what changed in the loss, projection, or probabilities..."
                className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] outline-none"
              />
            </section>
          </div>
        )}

        {activeTab === 'review' && (
          <ReviewTabPanel
            key={topic.id}
            topic={topic}
            onAskTutorExplainBack={(text) =>
              handleAskTutor(`Evaluate my explanation of ${topic.title}: "${text}"`)
            }
          />
        )}
      </div>

      {/* Optional Contextual AI Tutor Panel (works assessed OR unassessed) */}
      {showTutor && (
        <div ref={tutorSectionRef} className="print:hidden">
          <GroqTutorPanel
            topic={topic}
            capabilityProfile={capabilityProfile}
            externalPrompt={tutorPrompt}
            onExternalPromptConsumed={handleTutorPromptConsumed}
          />
        </div>
      )}
    </div>
  );
}
