'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { buildRepairPlan } from '@/lib/learning/repairPlan';
import { DAILY_QUEST_TIMEZONE, getQuestDateKey } from '@/lib/learning/dailyQuest';

export function HomeDashboard() {
  const { state, selectTopic, setActiveStage } = usePortal();

  const currentTopic = useMemo(
    () => getTopicById(state.selectedTopicId),
    [state.selectedTopicId]
  );

  const currentProfile = state.capabilityProfiles[currentTopic.id];
  const repairPlan = useMemo(
    () => buildRepairPlan(currentTopic.id, currentProfile),
    [currentProfile, currentTopic.id]
  );
  const nextUnit = repairPlan.prioritizedUnits[0];

  const hasActivity =
    state.visitedTopics.length > 0 ||
    Object.keys(state.capabilityProfiles).length > 0 ||
    Object.keys(state.masteryResults).length > 0;

  const checkedCount = Object.keys(state.capabilityProfiles).length;
  const passedChecksCount = TOPIC_NODES.filter(
    (n) => state.masteryResults[n.id]?.passed === true
  ).length;

  const todayKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
  const todayQuest = state.dailyQuests[todayKey];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-6">
      {/* Greeting Header */}
      <div className="space-y-1">
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
          {state.academicProfile.catalogLabel}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
          Welcome back, {state.session?.name ?? 'Student'}
        </h1>
        <p className="text-sm text-[#475569]">
          Pick up where you left off, explore prerequisite math behind ML concepts, or try today&apos;s optional 5-minute quest.
        </p>
      </div>

      {/* Primary Action Card: Resume OR First-time Explore */}
      {hasActivity ? (
        <section
          aria-labelledby="home-resume-heading"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              <Play className="w-3 h-3" aria-hidden="true" />
              Continue Learning
            </span>
            <span className="text-xs font-mono text-[#64748B]">{currentTopic.semesterTag}</span>
          </div>

          <div className="space-y-1">
            <h2 id="home-resume-heading" className="text-xl font-semibold text-[#0B132B]">
              {currentTopic.title}
            </h2>
            {nextUnit && (
              <p className="text-sm text-[#475569]">
                Next suggested step: <strong className="text-[#0F172A]">{nextUnit.title}</strong> ({nextUnit.estimatedMinutes} min)
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-testid="home-resume-btn"
              onClick={() =>
                selectTopic(currentTopic.id, 'studio', nextUnit?.tab ?? state.activeStudioTab)
              }
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Resume Learning</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => selectTopic(currentTopic.id, 'plan')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
            >
              View Repair Plan
            </button>

            <button
              type="button"
              onClick={() => selectTopic(currentTopic.id, 'overview')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] cursor-pointer"
            >
              Topic Overview
            </button>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="home-start-heading"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xs space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Start Here
          </div>
          <h2 id="home-start-heading" className="text-xl font-semibold text-[#0B132B]">
            Explore the math behind ML algorithms
          </h2>
          <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
            No topics checked yet. Start with our complete vertical slice (<strong>Gradient Descent</strong>) or search any concept in the Math Family Tree to trace prerequisites and ML applications.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-testid="home-explore-cta"
              onClick={() => setActiveStage('topics')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Find a Topic</span>
            </button>
            <button
              type="button"
              data-testid="home-gd-quickstart"
              onClick={() => selectTopic('gradient-descent', 'overview')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer"
            >
              <span>Open Gradient Descent Overview</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Secondary Grid: Daily Quest + Progress Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Today's Optional Daily Quest (F2) */}
        <section
          aria-labelledby="home-quest-heading"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                <CalendarClock className="w-3 h-3" aria-hidden="true" />
                Optional Daily Quest
              </span>
              <span className="text-[11px] font-mono text-[#64748B]">{todayKey}</span>
            </div>
            <h2 id="home-quest-heading" className="text-base font-semibold text-[#0B132B]">
              Today&apos;s Concept Challenge (~5 min)
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              One short retrieval prompt per day — untimed mode available. Separate from topic checks; no streaks or penalties.
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
            <span className="text-xs text-[#475569]">
              Status:{' '}
              <strong className="text-[#0F172A]">
                {todayQuest?.status === 'completed'
                  ? 'Completed today'
                  : todayQuest?.status === 'in_progress'
                  ? 'In progress'
                  : todayQuest?.status === 'expired'
                  ? 'Time expired'
                  : todayQuest?.status === 'skipped'
                  ? 'Skipped today'
                  : 'Available'}
              </strong>
            </span>
            <button
              type="button"
              data-testid="home-daily-quest-btn"
              onClick={() => setActiveStage('daily-quest')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>
                {todayQuest?.status === 'completed' ||
                todayQuest?.status === 'expired' ||
                todayQuest?.status === 'skipped'
                  ? 'Review Quest'
                  : todayQuest?.status === 'in_progress'
                  ? 'Resume Quest'
                  : 'Start Quest'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Honest Progress Summary */}
        <section
          aria-labelledby="home-progress-heading"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] bg-slate-100 px-2.5 py-0.5 rounded-full">
              <Target className="w-3 h-3" aria-hidden="true" />
              Evidence Summary
            </div>
            <h2 id="home-progress-heading" className="text-base font-semibold text-[#0B132B]">
              Your Recorded Checks
            </h2>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-[11px] text-[#475569]">Quick checks taken</div>
                <div className="text-lg font-semibold text-[#0B132B] mt-0.5">
                  {checkedCount} <span className="text-xs font-normal text-[#64748B]">/ {TOPIC_NODES.length}</span>
                </div>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <div className="text-[11px] text-[#475569]">Concept checks passed</div>
                <div className="text-lg font-semibold text-emerald-700 mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{passedChecksCount}</span>
                  <span className="text-xs font-normal text-[#64748B]">/ {TOPIC_NODES.length}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => setActiveStage('my-learning')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open My Learning →
            </button>
            <button
              type="button"
              onClick={() => setActiveStage('resources')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Browse Resources</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
