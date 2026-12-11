'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Compass,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { DAILY_QUEST_TIMEZONE, getQuestDateKey } from '@/lib/learning/dailyQuest';
import { TopicId } from '@/types/portal';

export function HomeDashboard() {
  const {
    state,
    recommendation,
    openExploreSection,
    selectTopic,
    setActiveStage,
  } = usePortal();

  const todayKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
  const todayQuest = state.dailyQuests[todayKey];

  const targetTopic = useMemo(() => {
    if (!recommendation.topicId) return null;
    try {
      return getTopicById(recommendation.topicId as TopicId);
    } catch {
      return null;
    }
  }, [recommendation.topicId]);

  const fallbackVisitedTopic = useMemo(() => {
    const id = state.learningProfile.lastTopicId ?? state.visitedTopics[0];
    if (!id) return null;
    try {
      return getTopicById(id as TopicId);
    } catch {
      return null;
    }
  }, [state.learningProfile.lastTopicId, state.visitedTopics]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      {/* Greeting Header */}
      <div className="space-y-1">
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
          Math-to-ML Bridge
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
          Welcome, {state.session?.name ?? 'Learner'}
        </h1>
      </div>

      {/* Single Primary Recommendation Card (Mutually Exclusive Action) */}
      {recommendation.kind === 'resume_assessment' && (
        <section
          aria-labelledby="home-primary-heading"
          data-testid="home-primary-card"
          className="rounded-2xl bg-white border border-blue-200 p-6 shadow-xs space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Profile Check In Progress
          </div>
          <div className="space-y-1.5">
            <h2 id="home-primary-heading" className="text-xl font-semibold text-[#0B132B]">
              Resume assessment
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed" data-testid="home-why-reason">
              {recommendation.reason}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              data-testid="home-resume-assessment-btn"
              onClick={() => setActiveStage('onboarding')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Resume assessment</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {recommendation.kind === 'personalize' && (
        <section
          aria-labelledby="home-primary-heading"
          data-testid="home-primary-card"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xs space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            Personalize
          </div>
          <div className="space-y-1.5">
            <h2 id="home-primary-heading" className="text-xl font-semibold text-[#0B132B]">
              Personalize your math-to-ML path
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed" data-testid="home-why-reason">
              {recommendation.reason}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              data-testid="home-personalize-btn"
              onClick={() => setActiveStage('onboarding')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Personalize my learning</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {fallbackVisitedTopic ? (
              <button
                type="button"
                data-testid="home-continue-unprofiled-link"
                onClick={() => selectTopic(fallbackVisitedTopic.id, 'studio', 'understand')}
                className="text-xs font-medium text-[#475569] hover:text-[#1D4ED8] underline underline-offset-4 cursor-pointer"
              >
                Or continue {fallbackVisitedTopic.shortTitle}
              </button>
            ) : (
              <button
                type="button"
                data-testid="home-explore-cta"
                onClick={() => openExploreSection('topics')}
                className="text-xs font-medium text-[#475569] hover:text-[#1D4ED8] underline underline-offset-4 cursor-pointer"
              >
                Or browse all topics
              </button>
            )}
          </div>
        </section>
      )}

      {(recommendation.kind === 'learn' ||
        recommendation.kind === 'check' ||
        recommendation.kind === 'retest') &&
        targetTopic && (
          <section
            aria-labelledby="home-primary-heading"
            data-testid="home-primary-card"
            className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                <Play className="w-3 h-3" aria-hidden="true" />
                Recommended Next
              </span>
              <span className="text-xs text-[#64748B]">
                {targetTopic.kind === 'ml-target' ? 'ML Algorithm' : 'Math Foundation'}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 id="home-primary-heading" className="text-xl font-semibold text-[#0B132B]">
                Continue learning: {targetTopic.title}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed" data-testid="home-why-reason">
                {recommendation.reason}
              </p>
              {recommendation.evidenceLine && (
                <p className="text-xs font-mono text-[#475569]">{recommendation.evidenceLine}</p>
              )}
              {recommendation.unavailableNote && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {recommendation.unavailableNote}
                </p>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                data-testid="home-resume-btn"
                onClick={() => selectTopic(targetTopic.id, 'studio', 'understand')}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Continue learning</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

      {recommendation.kind === 'explore' && (
        <section
          aria-labelledby="home-primary-heading"
          data-testid="home-primary-card"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-xs space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <Compass className="w-3 h-3" aria-hidden="true" />
            Explore
          </div>
          <div className="space-y-1.5">
            <h2 id="home-primary-heading" className="text-xl font-semibold text-[#0B132B]">
              Pick your next topic
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed" data-testid="home-why-reason">
              {recommendation.reason}
            </p>
            {recommendation.unavailableNote && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {recommendation.unavailableNote}
              </p>
            )}
          </div>
          <div className="pt-1">
            <button
              type="button"
              data-testid="home-explore-cta"
              onClick={() => openExploreSection('topics')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Explore topics</span>
            </button>
          </div>
        </section>
      )}

      {/* Compact Optional Daily Quest (No streaks, no penalties) */}
      <section
        aria-labelledby="home-quest-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] px-5 py-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              <CalendarClock className="w-3 h-3" aria-hidden="true" />
              Optional Daily Quest
            </span>
            <span className="text-[11px] font-mono text-[#64748B]">{todayKey}</span>
          </div>
          <h2 id="home-quest-heading" className="text-sm font-semibold text-[#0B132B]">
            One short retrieval prompt · untimed available · no streaks or penalties
          </h2>
          <p className="text-xs text-[#475569]">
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
          </p>
        </div>

        <button
          type="button"
          data-testid="home-daily-quest-btn"
          onClick={() => setActiveStage('daily-quest')}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-semibold transition-colors cursor-pointer shrink-0"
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
      </section>
    </div>
  );
}
