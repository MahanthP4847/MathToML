'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { getTopicById } from '@/data/curriculum';
import { LeftRail, MobileBottomNav, ProfileMenu } from '@/components/LeftRail';
import { CommandPalette } from '@/components/CommandPalette';
import { LoginGate } from '@/components/auth/LoginGate';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import { HomeDashboard } from '@/components/dashboard/HomeDashboard';
import { TopicSelectorHub } from '@/components/dashboard/TopicSelectorHub';
import { MyLearningView } from '@/components/dashboard/MyLearningView';
import { CapabilityQuiz } from '@/components/quiz/CapabilityQuiz';
import { RepairPlanView } from '@/components/learning/RepairPlanView';
import { TopicStudio } from '@/components/studio/TopicStudio';
import { MasteryQuiz } from '@/components/quiz/MasteryQuiz';
import { TeachingKitView } from '@/components/resources/TeachingKitView';
import { DailyQuestView } from '@/components/quest/DailyQuestView';
import { SettingsView } from '@/components/settings/SettingsView';
import { ActiveStage } from '@/types/portal';

const STAGE_LABELS: Record<ActiveStage, string> = {
  home: 'Home',
  topics: 'Explore',
  'my-learning': 'My Learning',
  resources: 'Explore · Resources',
  settings: 'Settings & Privacy',
  onboarding: 'Personalization',
  overview: 'Topic Workspace',
  quiz1: 'Quick Check',
  plan: 'Repair Plan',
  studio: 'Topic Workspace',
  quiz2: 'Independent Concept Check',
  'daily-quest': 'Daily Quest',
  'teaching-kit': 'Teaching Kit',
};

function PortalShell() {
  const { state, hydrated, setCommandPaletteOpen, setActiveStage } = usePortal();

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F5F8FF] text-[#0F172A] flex items-center justify-center px-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs font-medium text-[#475569]">
          Loading Math-to-ML Bridge...
        </div>
      </div>
    );
  }

  if (!state.session) {
    return <LoginGate />;
  }

  const activeTopic = getTopicById(state.selectedTopicId);

  return (
    <div className="min-h-screen flex bg-[#F5F8FF] text-[#0F172A]">
      {/* WCAG 2.2 AA Skip Navigation Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#0B132B] focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>

      <LeftRail />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar: 1 Canonical Search Trigger + Mobile Profile Menu */}
        <header className="sticky top-0 z-20 h-12 bg-[#F5F8FF]/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#475569] whitespace-nowrap min-w-0">
            <span className="font-semibold text-[#0F172A] shrink-0">Math-to-ML</span>
            <span className="shrink-0" aria-hidden="true">/</span>
            <span className="truncate">{STAGE_LABELS[state.activeStage]}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="global-search-btn"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open quick search"
              className="min-h-[36px] inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#CBD5E1] hover:border-[#2563EB] text-[11px] text-[#334155] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
              <span className="hidden sm:inline">Search math or ML...</span>
              <kbd className="hidden sm:inline font-mono text-[10px] bg-[#F5F8FF] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                ⌘K
              </kbd>
            </button>

            <div className="md:hidden">
              <ProfileMenu compact />
            </div>
          </div>
        </header>

        {/* Active Stage Router — 1 Topic Workspace for both studio & legacy overview */}
        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 outline-none pb-16 md:pb-0">
          {state.activeStage === 'onboarding' && <OnboardingFlow />}
          {state.activeStage === 'home' && <HomeDashboard />}
          {(state.activeStage === 'topics' || state.activeStage === 'resources') && (
            <TopicSelectorHub />
          )}
          {state.activeStage === 'my-learning' && <MyLearningView />}
          {state.activeStage === 'teaching-kit' && <TeachingKitView />}
          {state.activeStage === 'daily-quest' && (
            <DailyQuestView key={state.session.studentId} />
          )}
          {state.activeStage === 'settings' && <SettingsView />}
          {state.activeStage === 'quiz1' && (
            <CapabilityQuiz key={`${state.session.studentId}:${state.selectedTopicId}`} />
          )}
          {state.activeStage === 'plan' && (
            <RepairPlanView key={`${state.session.studentId}:${state.selectedTopicId}`} />
          )}
          {(state.activeStage === 'studio' || state.activeStage === 'overview') && (
            <TopicStudio key={state.session.studentId} />
          )}
          {state.activeStage === 'quiz2' && (
            <div className="px-4 sm:px-6 py-6">
              <MasteryQuiz
                key={`${state.session.studentId}:${state.selectedTopicId}`}
                topic={activeTopic}
                onBackToStudio={() => setActiveStage('studio')}
                onSelectAnotherTopic={() => setActiveStage('topics')}
              />
            </div>
          )}
        </main>
      </div>

      <MobileBottomNav />
      <CommandPalette />
    </div>
  );
}

export default function HomePage() {
  return (
    <PortalProvider>
      <PortalShell />
    </PortalProvider>
  );
}
