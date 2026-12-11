'use client';

import React, { useState } from 'react';
import { ArrowRight, BookOpen, Clock, SlidersHorizontal, Sparkles } from 'lucide-react';
import { usePortal } from '@/context/PortalContext';
import { LearningFormatPreference, TimingMode } from '@/types/portal';

const YEAR_SEMESTER_MAP: Record<string, string[]> = {
  'Year 1': ['Semester 1 (Provisional)', 'Semester 2 (Provisional)'],
  'Year 2': ['Semester 3 (Provisional)', 'Semester 4 (Provisional)'],
  'Year 3': ['Semester 5 (Provisional)', 'Semester 6 (Provisional)'],
};

const FORMAT_OPTIONS: Array<{
  id: LearningFormatPreference;
  label: string;
  description: string;
}> = [
  { id: 'text', label: 'Text & worked examples', description: 'Step-by-step derivations and plain-language notes' },
  { id: 'visual', label: 'Visual diagrams & cheat sheets', description: 'Graphs, color+label code links, one-page guides' },
  { id: 'flashcards', label: 'Conceptual viva / recall cards', description: 'Short why/what-if prompts with revealable reasoning' },
  { id: 'video', label: 'Curated video segments', description: 'Reviewed external video links with specific timestamps' },
  { id: 'audio', label: 'Reviewed audio / transcripts', description: 'Shown only when reviewed external audio/transcripts exist' },
  { id: 'no-preference', label: 'No preference', description: 'Show all formats equally' },
];

export function OnboardingFlow() {
  const { state, updateAcademicProfile, setActiveStage } = usePortal();
  const [year, setYear] = useState(state.academicProfile.year);
  const [semester, setSemester] = useState(state.academicProfile.semester);
  const [formats, setFormats] = useState<LearningFormatPreference[]>(
    state.academicProfile.formatPreferences
  );
  const [timing, setTiming] = useState<TimingMode>(state.academicProfile.timingPreference);

  const handleYearChange = (nextYear: string) => {
    setYear(nextYear);
    const validSemesters = YEAR_SEMESTER_MAP[nextYear] ?? ['Semester 3 (Provisional)'];
    if (!validSemesters.includes(semester)) {
      setSemester(validSemesters[0]);
    }
  };

  const toggleFormat = (id: LearningFormatPreference) => {
    if (id === 'no-preference') {
      setFormats(['no-preference']);
      return;
    }
    setFormats((prev) => {
      const withoutNone = prev.filter((item) => item !== 'no-preference');
      if (withoutNone.includes(id)) {
        const next = withoutNone.filter((item) => item !== id);
        return next.length > 0 ? next : ['no-preference'];
      }
      return [...withoutNone, id];
    });
  };

  const handleComplete = (skipPreferences = false) => {
    updateAcademicProfile({
      year,
      semester,
      subjectId: 'aiml-math-bridge-demo',
      catalogLabel: 'Math-to-ML Bridge Demo Catalog (10 Reviewed Topics)',
      completedOnboarding: true,
      formatPreferences: skipPreferences ? ['no-preference'] : formats,
      timingPreference: skipPreferences ? 'standard' : timing,
    });
    setActiveStage('home');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Quick Setup · Optional &amp; Editable
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
          Set your learning context and preferences
        </h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          Choose your current academic context and how you prefer to browse materials. You can skip preferences or change everything later in Settings without losing progress.
        </p>
      </div>

      {/* Step 1: Academic Context */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B132B]">1. Academic Context</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="onboard-year" className="block text-xs font-medium text-[#0F172A]">
              Year of Study
            </label>
            <select
              id="onboard-year"
              value={year}
              onChange={(e) => handleYearChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 outline-none"
            >
              {Object.keys(YEAR_SEMESTER_MAP).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="onboard-semester" className="block text-xs font-medium text-[#0F172A]">
              Semester
            </label>
            <select
              id="onboard-semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 outline-none"
            >
              {(YEAR_SEMESTER_MAP[year] ?? []).map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs text-[#334155]">
          <span className="font-semibold text-[#0F172A]">Active Subject Catalog:</span>{' '}
          Math-to-ML Bridge Demo Catalog (10 reviewed topics: Gradient Descent, PCA, Softmax &amp; 7 foundational math units). Semester labels are provisional until verified against the official syllabus.
        </div>
      </section>

      {/* Step 2: Learning Format Preferences (F1) */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B132B]">
            2. Preferred Content Formats (Optional)
          </h2>
        </div>
        <p className="text-xs text-[#475569]">
          This reflects how you prefer to access study material right now — not a fixed learning style or ability label. Every available format stays accessible at all times.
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

      {/* Step 3: Timing Preference */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B132B]">
            3. Default Timing Mode for Checks &amp; Quests
          </h2>
        </div>
        <p className="text-xs text-[#475569]">
          Choose what works best for you — no documentation required. You can also switch timing before any individual check.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Timing preference">
          {(
            [
              { id: 'standard', label: 'Standard (5 min)', desc: 'Default quick-check pace' },
              { id: 'extended', label: 'Extended (10 min)', desc: 'Double time for reading & math' },
              { id: 'untimed', label: 'Untimed', desc: 'No countdown or auto-submit' },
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
          data-testid="onboarding-skip"
          onClick={() => handleComplete(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
        >
          Skip preferences for now
        </button>

        <button
          type="button"
          data-testid="onboarding-continue"
          onClick={() => handleComplete(false)}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>Start Exploring</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
