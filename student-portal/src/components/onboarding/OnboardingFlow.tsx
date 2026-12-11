'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { AssessmentEngine } from '@/components/assessment/AssessmentEngine';
import { usePortal } from '@/context/PortalContext';
import type {
  FormatPreference as PersonalizationFormatPreference,
  LearningGoal,
} from '@/lib/personalization/types';
import { TimingMode } from '@/types/portal';

const GOAL_OPTIONS: Array<{
  id: LearningGoal;
  title: string;
  description: string;
}> = [
  {
    id: 'understand-ml',
    title: 'Understand ML algorithms',
    description: 'See why gradient descent, PCA, and softmax/cross-entropy work mathematically.',
  },
  {
    id: 'strengthen-math',
    title: 'Strengthen core mathematics',
    description: 'Pinpoint gaps in algebra, derivatives, linear algebra, and probability before advancing.',
  },
  {
    id: 'understand-implementation',
    title: 'Connect math to code & array shapes',
    description: 'Link formulas directly to NumPy/PyTorch matrix operations and tensor dimensions.',
  },
];

const FORMAT_OPTIONS: Array<{
  id: PersonalizationFormatPreference;
  label: string;
  description: string;
}> = [
  { id: 'worked-examples', label: 'Worked examples', description: 'Step-by-step numbers and derivations' },
  { id: 'visual', label: 'Visual guides', description: 'Color + numbered math-to-code diagrams' },
  { id: 'video', label: 'Short video segments', description: 'Reviewed timestamps for tricky ideas' },
  { id: 'text', label: 'Plain-language text', description: 'Concise prose summaries and checks' },
];

type OnboardingStep = 'welcome' | 'goals' | 'assessment';

export function OnboardingFlow() {
  const {
    state,
    activeInitialAttempt,
    setLearningGoalsAndFormats,
    startInitialAssessment,
    skipPersonalization,
    setActiveStage,
  } = usePortal();

  const [step, setStep] = useState<OnboardingStep>(() =>
    activeInitialAttempt ? 'assessment' : 'welcome'
  );
  const [goals, setGoals] = useState<LearningGoal[]>(() =>
    state.learningProfile.goals.length > 0 ? state.learningProfile.goals : ['understand-ml']
  );
  const [formats, setFormats] = useState<PersonalizationFormatPreference[]>(
    () => state.learningProfile.formatPreferences
  );
  const [timing, setTiming] = useState<TimingMode>(
    () => state.academicProfile.timingPreference ?? 'untimed'
  );

  const toggleGoal = (id: LearningGoal) => {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const toggleFormat = (id: PersonalizationFormatPreference) => {
    setFormats((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const handleStartCheck = () => {
    const selectedGoals: LearningGoal[] = goals.length > 0 ? goals : ['understand-ml'];
    setLearningGoalsAndFormats(selectedGoals, formats, timing);
    startInitialAssessment({
      timingPreference: timing,
      isRetake: state.learningProfile.initialStatus === 'completed',
    });
    setStep('assessment');
  };

  const handleSaveGoalsWithoutCheck = () => {
    const selectedGoals: LearningGoal[] = goals.length > 0 ? goals : ['understand-ml'];
    setLearningGoalsAndFormats(selectedGoals, formats, timing);
    setActiveStage('home');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
      {step === 'welcome' && (
        <section
          data-testid="onboarding-welcome"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Math-to-ML Bridge
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B132B]">
              Learn the math behind ML, starting from what you already know
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed max-w-2xl">
              Answer a few adaptive questions across core math and code ideas so we can pinpoint which prerequisites to refresh and which topics you can jump straight into. Untimed by default — &ldquo;I don&apos;t know&rdquo; is always okay.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="font-semibold text-[#0B132B]">1. Adaptive check</div>
              <p className="text-[#475569]">12–18 short questions that adapt to your answers.</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="font-semibold text-[#0B132B]">2. Clear reasoning</div>
              <p className="text-[#475569]">Every recommendation explains why based on your check evidence.</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1">
              <div className="font-semibold text-[#0B132B]">3. Learn &amp; experiment</div>
              <p className="text-[#475569]">Inspect math-to-code pairs and test live intuition sliders.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              data-testid="onboarding-personalize-btn"
              onClick={() => setStep('goals')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Personalize my learning</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="onboarding-skip"
              onClick={skipPersonalization}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#1D4ED8] underline underline-offset-4 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Explore without personalization</span>
            </button>
          </div>
        </section>
      )}

      {step === 'goals' && (
        <div data-testid="onboarding-goals" className="space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <Target className="w-3.5 h-3.5" aria-hidden="true" />
              Step 1 of 2 · Goals &amp; Preferences
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
              What would you like to focus on?
            </h1>
            <p className="text-xs sm:text-sm text-[#475569]">
              Your goal helps prioritize follow-up questions and topic recommendations. You can update these anytime.
            </p>
          </div>

          {/* Learning Goals */}
          <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-semibold text-[#0B132B]">Select one or more goals</h2>
            <div className="grid grid-cols-1 gap-2.5">
              {GOAL_OPTIONS.map((goal) => {
                const selected = goals.includes(goal.id);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    aria-pressed={selected}
                    data-testid={`goal-option-${goal.id}`}
                    onClick={() => toggleGoal(goal.id)}
                    className={`min-h-[52px] text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-semibold">{goal.title}</div>
                    <div className="text-xs text-[#475569] mt-0.5">{goal.description}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Optional Format Preference */}
          <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#0B132B]">
                Optional study format preference
              </h2>
            </div>
            <p className="text-xs text-[#475569]">
              Optional — highlights matching guides and examples without locking away other formats.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FORMAT_OPTIONS.map((opt) => {
                const selected = formats.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFormat(opt.id)}
                    className={`min-h-[48px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-[#475569] mt-0.5">{opt.description}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Default Timing */}
          <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#0B132B]">
                Pacing preference (untimed by default)
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Default check pacing">
              {(
                [
                  { id: 'untimed', label: 'Untimed (recommended)', desc: 'No timer pressure' },
                  { id: 'standard', label: 'Standard timer', desc: 'Optional pacing timer' },
                  { id: 'extended', label: 'Extended timer', desc: 'Extra reading time' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={timing === mode.id}
                  onClick={() => setTiming(mode.id)}
                  className={`min-h-[48px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                    timing === mode.id
                      ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                  }`}
                >
                  <div className="text-xs font-semibold">{mode.label}</div>
                  <div className="text-[11px] text-[#475569] mt-0.5">{mode.desc}</div>
                </button>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('welcome')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="onboarding-continue"
                onClick={handleSaveGoalsWithoutCheck}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
              >
                Skip check for now
              </button>

              <button
                type="button"
                data-testid="onboarding-start-check-btn"
                onClick={handleStartCheck}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Start profile check (12–18 questions)</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'assessment' && (
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Initial Knowledge Check
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B132B]">
              Mapping what you know and what to refresh
            </h1>
          </div>

          <AssessmentEngine
            onSaveAndExit={() => setActiveStage('home')}
            onCompleteDone={() => setActiveStage('home')}
          />
        </div>
      )}
    </div>
  );
}
