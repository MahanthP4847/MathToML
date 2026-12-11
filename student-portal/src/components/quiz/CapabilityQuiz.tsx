'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import {
  evaluateQuiz1,
  formatCountdown,
  QUIZ1_DEFAULT_DURATION_SECONDS,
  QUIZ1_EXTENDED_DURATION_SECONDS,
} from '@/lib/quizScoring';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { CapabilityProfile, Quiz1AttemptDraft, TimingMode } from '@/types/portal';
import type { ResponseEvidence } from '@/lib/personalization/types';

export function CapabilityQuiz() {
  const { state } = usePortal();
  return <CapabilityQuizInner key={state.selectedTopicId} />;
}

function CapabilityQuizInner() {
  const {
    state,
    startQuiz1Timer,
    clearQuiz1Timer,
    saveQuiz1Draft,
    clearQuiz1Draft,
    setCapabilityProfile,
    setActiveStage,
    selectTopic,
  } = usePortal();

  const topic = useMemo(() => getTopicById(state.selectedTopicId), [state.selectedTopicId]);
  const questions = useMemo(() => getQuiz1Questions(topic.id), [topic.id]);

  const existingDraft = state.quiz1Drafts[topic.id];
  const existingDeadline = state.quiz1Deadlines[topic.id];

  // If a draft or deadline already exists (e.g. page refresh mid-check), resume immediately
  const [hasStarted, setHasStarted] = useState<boolean>(
    () => Boolean(existingDraft || typeof existingDeadline === 'number')
  );
  const [timingMode, setTimingMode] = useState<TimingMode>(
    () => existingDraft?.timingMode ?? state.academicProfile.timingPreference ?? 'untimed'
  );
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    existingDraft?.answers?.length === questions.length
      ? existingDraft.answers
      : Array.from({ length: questions.length }, () => null)
  );
  const [uncertainFlags, setUncertainFlags] = useState<boolean[]>(() =>
    existingDraft?.uncertainFlags?.length === questions.length
      ? existingDraft.uncertainFlags
      : Array.from({ length: questions.length }, () => false)
  );
  const [startedAtMs, setStartedAtMs] = useState<number>(() =>
    existingDraft?.startedAt ? Date.parse(existingDraft.startedAt) || Date.now() : Date.now()
  );
  const [submittedProfile, setSubmittedProfile] = useState<CapabilityProfile | null>(null);
  const [confirmUnanswered, setConfirmUnanswered] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [timerAnnouncement, setTimerAnnouncement] = useState<string>('');

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const uncertainRef = useRef(uncertainFlags);
  const announced60Ref = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    uncertainRef.current = uncertainFlags;
  }, [uncertainFlags]);

  const durationSeconds =
    timingMode === 'extended'
      ? QUIZ1_EXTENDED_DURATION_SECONDS
      : timingMode === 'untimed'
      ? 0
      : QUIZ1_DEFAULT_DURATION_SECONDS;

  const activeDeadline: number | null =
    timingMode === 'untimed'
      ? null
      : existingDraft?.deadlineAt ?? (typeof existingDeadline === 'number' ? existingDeadline : null);

  const remainingSeconds = useMemo(() => {
    if (timingMode === 'untimed') return null;
    if (typeof activeDeadline !== 'number') return durationSeconds;
    return Math.max(0, Math.ceil((activeDeadline - nowMs) / 1000));
  }, [activeDeadline, durationSeconds, nowMs, timingMode]);

  const persistDraft = useCallback(
    (
      nextAnswers: Array<number | null>,
      nextUncertain: boolean[],
      nextMode: TimingMode,
      nextDeadline: number | null,
      startedIso: string
    ) => {
      const draft: Quiz1AttemptDraft = {
        attemptId: existingDraft?.attemptId ?? `q1-${topic.id}-${Date.now()}`,
        topicId: topic.id,
        timingMode: nextMode,
        durationSeconds:
          nextMode === 'extended'
            ? QUIZ1_EXTENDED_DURATION_SECONDS
            : nextMode === 'untimed'
            ? 0
            : QUIZ1_DEFAULT_DURATION_SECONDS,
        startedAt: startedIso,
        deadlineAt: nextDeadline,
        answers: nextAnswers,
        uncertainFlags: nextUncertain,
      };
      saveQuiz1Draft(draft);
    },
    [existingDraft?.attemptId, saveQuiz1Draft, topic.id]
  );

  const handleBeginCheck = () => {
    const startIso = new Date().toISOString();
    setStartedAtMs(Date.now());
    let deadline: number | null = null;
    if (timingMode !== 'untimed') {
      deadline = startQuiz1Timer(topic.id, durationSeconds);
    } else {
      clearQuiz1Timer(topic.id);
    }
    persistDraft(answers, uncertainFlags, timingMode, deadline, startIso);
    setHasStarted(true);
  };

  const submitQuiz = useCallback(
    (via: 'manual' | 'timeout') => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      if (via === 'timeout') {
        setTimerAnnouncement('Time expired. Submitting your saved answers.');
      }

      const elapsedSeconds =
        timingMode === 'untimed'
          ? Math.max(0, Math.round((Date.now() - startedAtMs) / 1000))
          : via === 'timeout'
          ? durationSeconds
          : typeof activeDeadline === 'number'
          ? Math.max(
              0,
              Math.min(
                durationSeconds,
                durationSeconds - Math.max(0, Math.ceil((activeDeadline - Date.now()) / 1000))
              )
            )
          : 0;

      const profile = evaluateQuiz1({
        topicId: topic.id,
        questions,
        answers: answersRef.current,
        uncertainFlags: uncertainRef.current,
        timingMode,
        durationSeconds,
        timeSpentSeconds: elapsedSeconds,
        submittedVia: via,
        attemptId: existingDraft?.attemptId,
      });

      const responses: ResponseEvidence[] = questions.map((q, idx) => {
        const selected = answersRef.current[idx];
        const isUncertain = uncertainRef.current[idx] === true;
        const hasAnswer =
          typeof selected === 'number' && Number.isInteger(selected) && selected >= 0;
        const outcome: ResponseEvidence['outcome'] = isUncertain
          ? 'unknown'
          : !hasAnswer
          ? 'unanswered'
          : selected === q.correctIndex
          ? 'correct'
          : 'incorrect';
        return {
          itemId: q.id,
          itemVersion: profile.formVersion ?? 'q1-v2.0',
          conceptId: topic.id,
          selectedOptionId: hasAnswer && !isUncertain ? String(selected) : undefined,
          outcome,
          assisted: false,
          answeredAt: profile.completedAt,
        };
      });

      setCapabilityProfile(profile, responses);
      setSubmittedProfile(profile);
      setConfirmUnanswered(false);
    },
    [
      activeDeadline,
      durationSeconds,
      existingDraft?.attemptId,
      questions,
      setCapabilityProfile,
      startedAtMs,
      timingMode,
      topic.id,
    ]
  );

  // Tick wall-clock timer every 250ms while active & timed
  useEffect(() => {
    if (!hasStarted || submittedProfile || submittedRef.current || timingMode === 'untimed') return;
    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      if (typeof activeDeadline === 'number') {
        const secsLeft = Math.max(0, Math.ceil((activeDeadline - currentNow) / 1000));
        if (secsLeft <= 60 && secsLeft > 0 && !announced60Ref.current) {
          announced60Ref.current = true;
          setTimerAnnouncement('One minute remaining in Quick Check.');
        }
        if (currentNow >= activeDeadline) {
          submitQuiz('timeout');
        }
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeDeadline, hasStarted, submitQuiz, submittedProfile, timingMode]);

  // Immediate check in case deadline already expired on mount
  useEffect(() => {
    if (!hasStarted || submittedProfile || submittedRef.current || timingMode === 'untimed') return;
    if (typeof activeDeadline === 'number' && nowMs >= activeDeadline) {
      const timerId = window.setTimeout(() => {
        submitQuiz('timeout');
      }, 0);
      return () => window.clearTimeout(timerId);
    }
    return undefined;
  }, [activeDeadline, hasStarted, nowMs, submitQuiz, submittedProfile, timingMode]);

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (submittedRef.current) return;
    const nextAnswers = answers.map((a, i) => (i === qIdx ? optIdx : a));
    const nextUncertain = uncertainFlags.map((u, i) => (i === qIdx ? false : u));
    answersRef.current = nextAnswers;
    uncertainRef.current = nextUncertain;
    setAnswers(nextAnswers);
    setUncertainFlags(nextUncertain);
    setConfirmUnanswered(false);
    persistDraft(
      nextAnswers,
      nextUncertain,
      timingMode,
      activeDeadline,
      existingDraft?.startedAt ?? new Date(startedAtMs).toISOString()
    );
  };

  const handleToggleUncertain = (qIdx: number) => {
    if (submittedRef.current) return;
    const nextFlag = !uncertainFlags[qIdx];
    const nextUncertain = uncertainFlags.map((u, i) => (i === qIdx ? nextFlag : u));
    const nextAnswers = nextFlag ? answers.map((a, i) => (i === qIdx ? null : a)) : answers;
    answersRef.current = nextAnswers;
    uncertainRef.current = nextUncertain;
    setUncertainFlags(nextUncertain);
    setAnswers(nextAnswers);
    setConfirmUnanswered(false);
    persistDraft(
      nextAnswers,
      nextUncertain,
      timingMode,
      activeDeadline,
      existingDraft?.startedAt ?? new Date(startedAtMs).toISOString()
    );
  };

  const answeredCount = answers.filter((a, i) => a !== null && !uncertainFlags[i]).length;
  const uncertainCount = uncertainFlags.filter(Boolean).length;
  const untouchedCount = questions.length - answeredCount - uncertainCount;

  const handleManualSubmitClick = () => {
    if (untouchedCount > 0 && !confirmUnanswered) {
      setConfirmUnanswered(true);
      return;
    }
    submitQuiz('manual');
  };

  const handleAbandonAndExit = () => {
    clearQuiz1Timer(topic.id);
    clearQuiz1Draft(topic.id);
    setActiveStage('studio');
  };

  const handleRetake = () => {
    submittedRef.current = false;
    announced60Ref.current = false;
    setSubmittedProfile(null);
    setAnswers(Array.from({ length: questions.length }, () => null));
    setUncertainFlags(Array.from({ length: questions.length }, () => false));
    setConfirmUnanswered(false);
    setTimerAnnouncement('');
    clearQuiz1Timer(topic.id);
    clearQuiz1Draft(topic.id);
    setHasStarted(false);
  };

  // 1. Pre-start setup screen (timing mode + skip option)
  if (!hasStarted && !submittedProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Optional 5-Minute Quick Check
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B132B]">
              {topic.title} — Quick Check Before Learning
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              This 5-question check is <strong>not graded by faculty</strong>. Your answers are used only to build a targeted &ldquo;Fix Only What You Forgot&rdquo; repair plan. You can mark &ldquo;Not sure&rdquo; on any question or skip this check completely.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#0F172A]">Choose timing mode before starting:</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Quick check timing mode">
              {(
                [
                  { id: 'standard', label: 'Standard (5 min)', desc: 'Default 05:00 countdown' },
                  { id: 'extended', label: 'Extended (10 min)', desc: 'Double time (10:00)' },
                  { id: 'untimed', label: 'Untimed', desc: 'No timer or auto-submit' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={timingMode === opt.id}
                  data-testid={`timing-mode-${opt.id}`}
                  onClick={() => setTimingMode(opt.id)}
                  className={`min-h-[48px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                    timingMode === opt.id
                      ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#475569] mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              data-testid="quick-check-skip"
              onClick={() => selectTopic(topic.id, 'studio', 'understand')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
            >
              Skip for now &amp; Open Studio
            </button>

            <button
              type="button"
              data-testid="quick-check-start"
              onClick={handleBeginCheck}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Start Quick Check</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Results Summary Screen
  if (submittedProfile) {
    const incorrectCount = submittedProfile.incorrectCount ?? 0;
    const unansweredCount = submittedProfile.unansweredCount ?? 0;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
        <div
          data-testid="quiz1-result-card"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Quick Check Observations · {topic.shortTitle}
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[#0B132B]">
                {submittedProfile.suggestedRefreshLabel ?? 'Quick Check Complete'}
              </h1>
              <p className="text-xs text-[#475569]">
                Submitted via {submittedProfile.submittedVia === 'timeout' ? 'time expiry' : 'manual submit'} ·{' '}
                {submittedProfile.timingMode === 'untimed'
                  ? 'Untimed mode'
                  : `Time spent: ${formatCountdown(submittedProfile.timeSpentSeconds)}`}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 text-center">
              <div className="text-lg font-bold text-[#0B132B]">
                {submittedProfile.score} / {submittedProfile.total}
              </div>
              <div className="text-[11px] text-[#475569]">Correct</div>
            </div>
          </div>

          {/* Honest Evidence Breakdown */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <div className="text-base font-bold text-emerald-800">{submittedProfile.score}</div>
              <div className="text-[11px] text-emerald-700">Correct</div>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <div className="text-base font-bold text-amber-900">{incorrectCount}</div>
              <div className="text-[11px] text-amber-800">Incorrect</div>
            </div>
            <div className="rounded-xl bg-slate-100 border border-slate-200 p-3">
              <div className="text-base font-bold text-[#334155]">{unansweredCount}</div>
              <div className="text-[11px] text-[#475569]">Unanswered / Not sure</div>
            </div>
          </div>

          {/* Concept Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
              <div className="text-xs font-semibold text-amber-900">
                Suggested Refresh Concepts ({submittedProfile.weakConcepts.length})
              </div>
              {submittedProfile.weakConcepts.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  No gaps detected in this 5-question check. You can do a fast visual review or try the independent concept check.
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-amber-950 list-disc pl-4">
                  {submittedProfile.weakConcepts.map((tag) => (
                    <li key={tag}>
                      {tag}
                      {submittedProfile.uncertainConcepts?.includes(tag) && (
                        <span className="ml-1 text-[10px] text-[#475569]">(unanswered/uncertain)</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
              <div className="text-xs font-semibold text-emerald-900">
                Likely Comfortable ({submittedProfile.strongConcepts.length})
              </div>
              {submittedProfile.strongConcepts.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  We&apos;ll start with short foundational refreshers in your repair plan.
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-emerald-950 list-disc pl-4">
                  {submittedProfile.strongConcepts.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRetake}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retake (or Untimed)</span>
              </button>
              <button
                type="button"
                onClick={() => selectTopic(topic.id, 'studio', 'understand')}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
              >
                <span>Open Studio</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="quiz1-open-repair-plan"
              onClick={() => selectTopic(topic.id, 'plan')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>View Repair Plan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Active Quick Check Form
  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-5">
      {/* Screen-reader milestone announcements only (never every tick) */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {timerAnnouncement}
      </div>

      {/* Top Status Bar */}
      <div className="sticky top-12 z-10 rounded-2xl bg-white/95 backdrop-blur-xs border border-[#E2E8F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="space-y-0.5">
          <div className="text-[11px] font-mono text-[#1D4ED8]">{topic.title} · Quick Check</div>
          <div className="text-xs text-[#475569]">
            {answeredCount} answered · {uncertainCount} marked not sure · {questions.length} total
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {timingMode === 'untimed' ? (
            <span
              data-testid="quiz1-timer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-[#334155] text-xs font-mono font-semibold"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Untimed
            </span>
          ) : (
            <span
              data-testid="quiz1-timer"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border ${
                isLowTime
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : 'bg-blue-50 text-[#1D4ED8] border-blue-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {formatCountdown(remainingSeconds ?? 0)}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowExitConfirm((prev) => !prev)}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-[11px] text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {showExitConfirm && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950"
        >
          <span>
            {timingMode === 'untimed'
              ? 'Your saved answers will stay ready if you leave now, or you can explicitly abandon this attempt.'
              : 'If you leave now, the countdown timer continues running until deadline so you can resume, or you can explicitly abandon this attempt.'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveStage('studio')}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-amber-300 font-semibold text-amber-950 cursor-pointer"
            >
              Leave (Keep Draft)
            </button>
            <button
              type="button"
              onClick={handleAbandonAndExit}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
            >
              Abandon Attempt
            </button>
          </div>
        </div>
      )}

      {/* Question Cards */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleManualSubmitClick();
        }}
        className="space-y-4"
      >
        {questions.map((q, qIdx) => {
          const selectedOpt = answers[qIdx];
          const isUncertain = uncertainFlags[qIdx];

          return (
            <fieldset
              key={q.id}
              data-testid={`quiz1-question-${qIdx}`}
              className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-3.5"
            >
              <legend className="sr-only">
                Question {qIdx + 1} of {questions.length}: {q.prompt}
              </legend>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded-full">
                  Question {qIdx + 1} of {questions.length}
                </span>
                <button
                  type="button"
                  aria-pressed={isUncertain}
                  data-testid={`quiz1-uncertain-${qIdx}`}
                  onClick={() => handleToggleUncertain(qIdx)}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                    isUncertain
                      ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                      : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isUncertain ? 'Marked: Not sure' : 'Not sure / Skip'}</span>
                </button>
              </div>

              <p className="text-sm font-medium text-[#0B132B] leading-relaxed">{q.prompt}</p>
              {q.latexPrompt && (
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 overflow-x-auto">
                  <MathText latex={q.latexPrompt} displayMode />
                </div>
              )}

              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const checked = selectedOpt === optIdx && !isUncertain;
                  const inputId = `q1-${q.id}-opt-${optIdx}`;
                  return (
                    <label
                      key={inputId}
                      htmlFor={inputId}
                      className={`min-h-[44px] flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#2563EB] bg-blue-50/70 text-[#0B132B] font-medium'
                          : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                      }`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name={`q1-${q.id}`}
                        checked={checked}
                        onChange={() => handleSelectOption(qIdx, optIdx)}
                        className="w-4 h-4 accent-[#1D4ED8] shrink-0"
                      />
                      <span className="leading-snug">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        {/* Unanswered Confirmation Banner */}
        {confirmUnanswered && untouchedCount > 0 && (
          <div
            role="alert"
            className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>
                You have <strong>{untouchedCount}</strong> unanswered question{untouchedCount === 1 ? '' : 's'}. They will be marked as &ldquo;unanswered / check suggested&rdquo; rather than confirmed weak. Submit anyway?
              </span>
            </div>
            <button
              type="button"
              data-testid="quiz1-confirm-submit"
              onClick={() => submitQuiz('manual')}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Submit
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-[11px] text-[#475569]">
            Your selections are saved automatically so refreshing will not lose your progress.
          </p>
          <button
            type="submit"
            data-testid="quiz1-submit-btn"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Submit Quick Check</span>
          </button>
        </div>
      </form>
    </div>
  );
}
