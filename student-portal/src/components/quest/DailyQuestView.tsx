'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  XCircle,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { usePortal } from '@/context/PortalContext';
import {
  createDailyQuestRecord,
  DAILY_QUEST_DEFAULT_SECONDS,
  DAILY_QUEST_EXTENDED_SECONDS,
  DAILY_QUEST_TIMEZONE,
  getQuestDateKey,
} from '@/lib/learning/dailyQuest';
import { formatCountdown } from '@/lib/quizScoring';
import { MathText } from '@/components/MathText';
import { TimingMode } from '@/types/portal';

export function DailyQuestView() {
  const { state, updateDailyQuest, selectTopic } = usePortal();

  const todayKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
  const storedQuest = state.dailyQuests[todayKey];

  // Derive deterministic fallback without mutating external store during render
  const quest = useMemo(() => {
    if (storedQuest) return storedQuest;
    return createDailyQuestRecord(
      state.session?.studentId ?? 'anonymous-local',
      todayKey,
      state.capabilityProfiles,
      state.academicProfile.timingPreference,
      DAILY_QUEST_TIMEZONE
    );
  }, [
    state.academicProfile.timingPreference,
    state.capabilityProfiles,
    state.session?.studentId,
    storedQuest,
    todayKey,
  ]);

  // Persist initial quest record safely inside useEffect (never during render)
  useEffect(() => {
    if (!storedQuest && state.session) {
      updateDailyQuest(quest);
    }
  }, [quest, state.session, storedQuest, updateDailyQuest]);

  const [selectedTiming, setSelectedTiming] = useState<TimingMode>(quest.timingMode);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState('');
  const selectedOptionRef = useRef<number | null>(quest.selectedOption ?? null);
  const submittedRef = useRef(
    quest.status === 'completed' || quest.status === 'expired' || quest.status === 'skipped'
  );

  useEffect(() => {
    selectedOptionRef.current = quest.selectedOption ?? null;
    submittedRef.current =
      quest.status === 'completed' || quest.status === 'expired' || quest.status === 'skipped';
  }, [quest.selectedOption, quest.status]);

  const topic = useMemo(() => getTopicById(quest.topicId), [quest.topicId]);
  const question = useMemo(() => {
    const bank = getQuiz1Questions(quest.topicId);
    return bank.find((q) => q.id === quest.questionId) ?? bank[0];
  }, [quest.questionId, quest.topicId]);

  const remainingSeconds = useMemo(() => {
    if (quest.timingMode === 'untimed' || !quest.deadlineAt) return null;
    return Math.max(0, Math.ceil((quest.deadlineAt - nowMs) / 1000));
  }, [nowMs, quest.deadlineAt, quest.timingMode]);

  const finalizeQuest = useCallback(
    (option: number | null, via: 'completed' | 'expired' | 'skipped') => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const isCorrect =
        via !== 'skipped' && option !== null && option === question.correctIndex;
      updateDailyQuest({
        ...quest,
        status: via,
        selectedOption: option,
        isCorrect,
        completedAt: new Date().toISOString(),
      });
      if (via === 'expired') {
        setAnnouncement('Daily quest timer expired.');
      }
    },
    [quest, question.correctIndex, updateDailyQuest]
  );

  useEffect(() => {
    if (quest.status !== 'in_progress' || quest.timingMode === 'untimed' || !quest.deadlineAt) {
      return;
    }
    const checkExpiry = () => {
      const current = Date.now();
      setNowMs(current);
      if (quest.deadlineAt && current >= quest.deadlineAt) {
        finalizeQuest(selectedOptionRef.current, 'expired');
      }
    };
    const immediateId = window.setTimeout(checkExpiry, 0);
    const intervalId = window.setInterval(checkExpiry, 250);
    return () => {
      window.clearTimeout(immediateId);
      window.clearInterval(intervalId);
    };
  }, [finalizeQuest, quest.deadlineAt, quest.status, quest.timingMode]);

  const handleStartQuest = () => {
    const duration =
      selectedTiming === 'extended'
        ? DAILY_QUEST_EXTENDED_SECONDS
        : selectedTiming === 'untimed'
        ? 0
        : DAILY_QUEST_DEFAULT_SECONDS;
    const deadlineAt = selectedTiming === 'untimed' ? null : Date.now() + duration * 1000;
    updateDailyQuest({
      ...quest,
      timingMode: selectedTiming,
      durationSeconds: duration,
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      deadlineAt,
    });
  };

  const handlePickOption = (idx: number) => {
    if (quest.status !== 'in_progress') return;
    selectedOptionRef.current = idx;
    updateDailyQuest({ ...quest, selectedOption: idx });
  };

  const isTerminal =
    quest.status === 'completed' || quest.status === 'expired' || quest.status === 'skipped';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
            Optional Daily Quest · {quest.dateKey} ({quest.timezone})
          </span>

          {quest.status === 'in_progress' && (
            <span
              data-testid="daily-quest-timer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 border border-blue-200 text-xs font-mono font-semibold text-[#1D4ED8]"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {quest.timingMode === 'untimed'
                ? 'Untimed'
                : formatCountdown(remainingSeconds ?? 0)}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-[#0B132B]">
            Today&apos;s Concept Retrieval: {topic.title}
          </h1>
          <p className="text-xs text-[#475569]">
            One optional daily challenge per date. Separate from Quick Check and Quiz 2; completing it does not automatically certify topic mastery. No streaks or leaderboards.
          </p>
        </div>

        {quest.status === 'available' && (
          <div className="space-y-4 pt-2 border-t border-[#F1F5F9]">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">Choose timing mode:</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Daily quest timing">
                {(
                  [
                    { id: 'standard', label: 'Standard (5 min)' },
                    { id: 'extended', label: 'Extended (10 min)' },
                    { id: 'untimed', label: 'Untimed' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={selectedTiming === mode.id}
                    onClick={() => setSelectedTiming(mode.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      selectedTiming === mode.id
                        ? 'bg-blue-50 border-[#2563EB] text-[#1D4ED8]'
                        : 'bg-white border-[#CBD5E1] text-[#334155]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="daily-quest-start-btn"
                onClick={handleStartQuest}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                <span>Start Today&apos;s Quest</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="daily-quest-skip-btn"
                onClick={() => finalizeQuest(null, 'skipped')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] cursor-pointer"
              >
                Skip Today&apos;s Quest
              </button>
            </div>
          </div>
        )}

        {quest.status === 'in_progress' && (
          <div className="space-y-4 pt-2 border-t border-[#F1F5F9]">
            <p className="text-sm font-medium text-[#0B132B] leading-relaxed">{question.prompt}</p>
            {question.latexPrompt && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 overflow-x-auto">
                <MathText latex={question.latexPrompt} displayMode />
              </div>
            )}

            <div className="space-y-2" role="radiogroup" aria-label="Daily quest options">
              {question.options.map((opt, idx) => (
                <label
                  key={opt}
                  className={`min-h-[44px] flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer ${
                    quest.selectedOption === idx
                      ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B] font-medium'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                  }`}
                >
                  <input
                    type="radio"
                    name="daily-quest-opt"
                    checked={quest.selectedOption === idx}
                    onChange={() => handlePickOption(idx)}
                    className="w-4 h-4 accent-[#1D4ED8]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              data-testid="daily-quest-submit-btn"
              disabled={quest.selectedOption === null || quest.selectedOption === undefined}
              onClick={() => finalizeQuest(quest.selectedOption ?? null, 'completed')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Submit Answer</span>
            </button>
          </div>
        )}

        {isTerminal && (
          <div
            data-testid="daily-quest-review"
            className="space-y-4 pt-2 border-t border-[#F1F5F9]"
          >
            <div
              className={`rounded-xl border p-4 flex items-start gap-2.5 text-xs ${
                quest.status === 'completed' && quest.isCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              {quest.status === 'completed' && quest.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              )}
              <div className="space-y-1">
                <div className="font-semibold">
                  {quest.status === 'expired'
                    ? 'Time expired for today’s quest.'
                    : quest.status === 'skipped'
                    ? 'You skipped today’s optional quest.'
                    : quest.isCorrect
                    ? 'Correct! Today’s official quest is recorded.'
                    : 'Not quite — review the explanation below.'}
                </div>
                <div>
                  <strong>Correct answer:</strong> {question.options[question.correctIndex]}
                </div>
                <p className="leading-relaxed">{question.explanation}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-[#475569]">
                One official quest per day ({quest.dateKey}). Review stays open without duplicate credit.
              </span>
              <button
                type="button"
                onClick={() => selectTopic(topic.id, 'studio', 'math')}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>Open {topic.shortTitle} Lesson</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
