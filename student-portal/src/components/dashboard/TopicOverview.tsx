'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GitBranch,
  Layers,
  PlayCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import {
  getDirectPrerequisiteEdges,
  getDirectUsedInEdges,
} from '@/lib/learning/graph';
import { MathText } from '@/components/MathText';
import { TopicId } from '@/types/portal';

export function TopicOverview() {
  const { state, selectTopic, setActiveStage, pushReturnContext, popReturnContext } = usePortal();
  const [showDemo, setShowDemo] = useState(false);

  const topic = getTopicById(state.selectedTopicId);
  const profile = state.capabilityProfiles[topic.id];
  const mastery = state.masteryResults[topic.id];
  const prereqEdges = getDirectPrerequisiteEdges(topic.id);
  const usedInEdges = getDirectUsedInEdges(topic.id);
  const lastReturn = state.returnStack[state.returnStack.length - 1];

  const handleOpenRelatedTopic = (targetId: TopicId) => {
    pushReturnContext({
      topicId: topic.id,
      stage: 'overview',
      label: `${topic.shortTitle} Overview`,
    });
    selectTopic(targetId, 'overview');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-6">
      {/* Return banner if navigated from another topic */}
      {lastReturn && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#1E3A8A]">
            Viewing prerequisite/related topic from <strong>{lastReturn.label}</strong>
          </span>
          <button
            type="button"
            data-testid="return-to-origin-btn"
            onClick={popReturnContext}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-blue-300 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to {lastReturn.label}</span>
          </button>
        </div>
      )}

      {/* Top Breadcrumb & Overview Hero */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveStage('topics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Explore
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-mono text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded-full">
              {topic.semesterTag}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {mastery?.passed && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Concept check passed
              </span>
            )}
            {profile ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#1D4ED8] border border-blue-200">
                <Target className="w-3 h-3" aria-hidden="true" />
                Quick check: {profile.score}/{profile.total}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-[#475569]">
                Not checked yet
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">{topic.title}</h1>
          <p className="text-sm text-[#334155] leading-relaxed max-w-3xl">{topic.summary}</p>
        </div>

        {/* Core Actions — Learning Studio is NEVER blocked by Quiz 1 */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F1F5F9]">
          <button
            type="button"
            data-testid="overview-start-learning"
            onClick={() => selectTopic(topic.id, 'studio', 'understand')}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>Start Learning (Studio)</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="overview-quick-check"
            onClick={() => selectTopic(topic.id, 'quiz1')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#2563EB] bg-blue-50/60 hover:bg-blue-100/70 text-[#1D4ED8] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Clock className="w-4 h-4" aria-hidden="true" />
            <span>{profile ? 'Retake 5-Min Quick Check' : 'Optional 5-Min Quick Check'}</span>
          </button>

          <button
            type="button"
            data-testid="overview-repair-plan"
            onClick={() => selectTopic(topic.id, 'plan')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{profile ? 'View Personalized Repair Plan' : 'Suggested Path'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStage('resources')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569] text-xs font-medium cursor-pointer"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>View Resources</span>
          </button>
        </div>
      </section>

      {/* #09 "Where is this used?" 3-minute application walkthrough (accessible without quiz) */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700">
              Where is this used? · ~3 min walkthrough
            </div>
            <h2 className="text-base font-semibold text-[#0B132B] mt-0.5">
              {topic.ladder.realWorldAI.title} ({topic.ladder.realWorldAI.domain})
            </h2>
          </div>
          <button
            type="button"
            aria-expanded={showDemo}
            onClick={() => setShowDemo((prev) => !prev)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-[#0F172A] cursor-pointer"
          >
            <PlayCircle className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <span>{showDemo ? 'Hide Walkthrough' : 'Preview 3-Min Demo'}</span>
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
          {topic.ladder.realWorldAI.summary}
        </p>

        {showDemo && (
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3 text-xs text-[#334155]">
            <div>
              <strong className="text-[#0F172A]">1. Core Rule: </strong>
              {topic.ladder.simpleRule.title} — {topic.ladder.simpleRule.summary}
              <div className="mt-1.5 overflow-x-auto">
                <MathText latex={topic.ladder.simpleRule.latex} />
              </div>
            </div>
            <div>
              <strong className="text-[#0F172A]">2. Concrete Numbers ({topic.ladder.numericalExample.title}): </strong>
              {topic.ladder.numericalExample.input} → <code>{topic.ladder.numericalExample.output}</code>
            </div>
            <div>
              <strong className="text-[#0F172A]">3. Visual Takeaway: </strong>
              {topic.ladder.visualIntuition.takeaway}
            </div>
          </div>
        )}
      </section>

      {/* Prerequisite Dependencies & Reverse Lookup */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0B132B]">
              Prerequisites Needed ({prereqEdges.length})
            </h2>
          </div>
          {prereqEdges.length === 0 ? (
            <p className="text-xs text-[#475569]">
              This is a foundational mathematics unit with no earlier prerequisites in this catalog.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {prereqEdges.map((edge) => {
                const pre = getTopicById(edge.prerequisiteId);
                return (
                  <li
                    key={edge.prerequisiteId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0B132B]">
                        {pre.title} → {topic.shortTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenRelatedTopic(pre.id)}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Open →
                      </button>
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">{edge.why}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#0B132B]">
              Where This Is Used in ML ({usedInEdges.length})
            </h2>
          </div>
          {usedInEdges.length === 0 ? (
            <p className="text-xs text-[#475569]">
              This is a target ML algorithm in the catalog. Explore its prerequisites on the left or open the Studio to inspect the math-to-code bridge.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {usedInEdges.map((edge) => {
                const target = getTopicById(edge.targetId);
                return (
                  <li
                    key={edge.targetId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0B132B]">
                        {topic.shortTitle} → {target.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenRelatedTopic(target.id)}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Open →
                      </button>
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">{edge.why}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
