'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Compass,
  Minus,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { MathText } from '@/components/MathText';
import { usePortal } from '@/context/PortalContext';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import { evaluateQuiz2, MASTERY_PASS_THRESHOLD } from '@/lib/masteryScoring';
import { MasteryResult, TopicId, TopicNode } from '@/types/portal';

interface MasteryQuizProps {
  topic: TopicNode;
  onBackToStudio?: () => void;
  onSelectAnotherTopic?: () => void;
}

interface Quiz2DraftState {
  topicId: TopicId;
  answers: Record<string, number>;
  isRetaking: boolean;
  validationError: string | null;
  submittedResult: MasteryResult | null;
}

export function MasteryQuiz({
  topic,
  onBackToStudio,
  onSelectAnotherTopic,
}: MasteryQuizProps) {
  const { state, setMasteryResult, setActiveStage } = usePortal();

  const questions = useMemo(() => getQuiz2ForTopic(topic.id), [topic.id]);
  const quiz1Profile = state.capabilityProfiles[topic.id];
  const savedResult = state.masteryResults[topic.id];

  const [draft, setDraft] = useState<Quiz2DraftState>(() => ({
    topicId: topic.id,
    answers: {},
    isRetaking: false,
    validationError: null,
    submittedResult: null,
  }));

  const currentAnswers = useMemo(
    () => (draft.topicId === topic.id ? draft.answers : {}),
    [draft, topic.id]
  );
  const isRetaking = draft.topicId === topic.id ? draft.isRetaking : false;
  const validationError = draft.topicId === topic.id ? draft.validationError : null;
  const draftResult = draft.topicId === topic.id ? draft.submittedResult : null;

  const activeResult: MasteryResult | null = isRetaking
    ? null
    : (draftResult ?? savedResult ?? null);

  const answeredCount = useMemo(
    () =>
      questions.filter((q) => Object.prototype.hasOwnProperty.call(currentAnswers, q.id)).length,
    [questions, currentAnswers]
  );

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setDraft((prev) => {
      const baseAnswers = prev.topicId === topic.id ? prev.answers : {};
      return {
        topicId: topic.id,
        answers: {
          ...baseAnswers,
          [questionId]: optionIndex,
        },
        isRetaking: prev.topicId === topic.id ? prev.isRetaking : false,
        validationError: null,
        submittedResult: prev.topicId === topic.id ? prev.submittedResult : null,
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missingQuestions = questions.filter(
      (q) => !Object.prototype.hasOwnProperty.call(currentAnswers, q.id)
    );

    if (missingQuestions.length > 0) {
      setDraft({
        topicId: topic.id,
        answers: currentAnswers,
        isRetaking,
        validationError: `Please answer all ${questions.length} check questions before submitting (${answeredCount} of ${questions.length} answered).`,
        submittedResult: null,
      });
      return;
    }

    const previousAttempts = (state.masteryHistory[topic.id] ?? []).length;
    const result = evaluateQuiz2(
      topic.id,
      questions,
      currentAnswers,
      quiz1Profile,
      previousAttempts
    );
    setMasteryResult(result);
    setDraft({
      topicId: topic.id,
      answers: currentAnswers,
      isRetaking: false,
      validationError: null,
      submittedResult: result,
    });
  };

  const handleRetake = () => {
    setDraft({
      topicId: topic.id,
      answers: {},
      isRetaking: true,
      validationError: null,
      submittedResult: null,
    });
  };

  const handleBackToStudio = () => {
    if (onBackToStudio) {
      onBackToStudio();
      return;
    }
    setActiveStage('studio');
  };

  const handleExploreTopics = () => {
    if (onSelectAnotherTopic) {
      onSelectAnotherTopic();
      return;
    }
    setActiveStage('topics');
  };

  return (
    <section
      data-testid="quiz2-container"
      className="mx-auto w-full max-w-4xl space-y-6 py-2"
    >
      {/* Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Independent Concept Check (Untimed)
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {topic.title} — Independent Concept Check
            </h1>
            <p className="text-sm text-slate-600">
              Independent verification (AI tutor and solution hints are unavailable during this check).
              Score at least <span className="font-semibold text-slate-900">4 of 5 ({MASTERY_PASS_THRESHOLD}%)</span> to demonstrate understanding in this check.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {quiz1Profile && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Quiz 1 Baseline
                </div>
                <div className="text-sm font-semibold tabular-nums text-slate-900">
                  {quiz1Profile.level} ({quiz1Profile.percentage}%)
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleBackToStudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Topic Workspace
            </button>
          </div>
        </div>
      </div>

      {/* Results View */}
      {activeResult ? (
        <div data-testid="quiz2-result" className="space-y-6">
          <div
            className={`rounded-xl border p-6 ${
              activeResult.passed
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    activeResult.passed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                  }`}
                >
                  {activeResult.passed ? (
                    <Award className="h-5 w-5" />
                  ) : (
                    <AlertCircle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-testid="quiz2-verdict-badge"
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                        activeResult.passed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {activeResult.passed ? 'Demonstrated in check' : 'Needs review'}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      Criterion: 4 of 5 required (≥{MASTERY_PASS_THRESHOLD}%)
                    </span>
                    {activeResult.isRepeat && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        Repeat attempt #{activeResult.attemptNumber} (first attempt preserved)
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    {activeResult.passed
                      ? `Demonstrated in check for ${topic.title}`
                      : `${topic.title} — needs review`}
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">
                    {activeResult.passed
                      ? 'Recorded as demonstrated in this independent check. Revisit any related concept or continue to another topic.'
                      : 'Review the explanations below, revisit the missed ideas in the Topic Workspace, and try again anytime.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="rounded-lg border border-white/80 bg-white px-4 py-2.5 text-center shadow-xs">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Score
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-900">
                    {activeResult.score} / {activeResult.total}
                  </div>
                  <div className="text-xs font-semibold tabular-nums text-slate-600">
                    {activeResult.percentage}%
                  </div>
                </div>

                <div className="rounded-lg border border-white/80 bg-white px-4 py-2.5 text-center shadow-xs">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    vs Quiz 1
                  </div>
                  {activeResult.deltaVsQuiz1 !== null ? (
                    <div
                      className={`mt-0.5 inline-flex items-center gap-1 text-lg font-bold tabular-nums ${
                        activeResult.deltaVsQuiz1 > 0
                          ? 'text-emerald-600'
                          : activeResult.deltaVsQuiz1 < 0
                          ? 'text-rose-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {activeResult.deltaVsQuiz1 > 0 ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : activeResult.deltaVsQuiz1 < 0 ? (
                        <TrendingDown className="h-4 w-4" />
                      ) : (
                        <Minus className="h-4 w-4" />
                      )}
                      {activeResult.deltaVsQuiz1 > 0
                        ? `+${activeResult.deltaVsQuiz1}%`
                        : `${activeResult.deltaVsQuiz1}%`}
                    </div>
                  ) : (
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      No Quiz 1 baseline
                    </div>
                  )}
                  {quiz1Profile && (
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      Quiz 1: {quiz1Profile.percentage}%
                    </div>
                  )}
                </div>
              </div>
            </div>

            {activeResult.weakConcepts.length > 0 && (
              <div className="mt-4 rounded-lg border border-amber-200/80 bg-white/80 px-4 py-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                  Concepts to Review
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {activeResult.weakConcepts.map((concept) => (
                    <span
                      key={concept}
                      className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Retake Check
              </button>
              <button
                type="button"
                onClick={handleBackToStudio}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Topic Workspace
              </button>
              <button
                type="button"
                onClick={handleExploreTopics}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Compass className="h-4 w-4" />
                Explore Another Topic
              </button>
            </div>
          </div>

          {/* Per-Question KaTeX Rationale */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Question-by-Question Rationale
            </h3>
            {questions.map((question, qIdx) => {
              const qResult = activeResult.questionResults[qIdx];
              const isCorrect = qResult?.isCorrect ?? false;
              const selectedOption =
                qResult && qResult.selectedIndex >= 0
                  ? question.options[qResult.selectedIndex]
                  : 'No answer';
              const correctOption = question.options[question.correctIndex];

              return (
                <div
                  key={question.id}
                  className={`rounded-xl border bg-white p-5 ${
                    isCorrect ? 'border-emerald-200' : 'border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Question {qIdx + 1}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {question.conceptTag}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{question.prompt}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isCorrect
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          Incorrect
                        </>
                      )}
                    </span>
                  </div>

                  {question.latexPrompt && (
                    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                      <MathText latex={question.latexPrompt} displayMode />
                    </div>
                  )}

                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    <div
                      className={`rounded-lg border px-3 py-2 ${
                        isCorrect
                          ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                          : 'border-rose-200 bg-rose-50/50 text-rose-900'
                      }`}
                    >
                      <span className="font-semibold">Your Answer: </span>
                      {selectedOption}
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-emerald-900">
                      <span className="font-semibold">Correct Answer: </span>
                      {correctOption}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">Explanation: </span>
                    {question.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Active Quiz Form */
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm">
            <span className="font-medium text-slate-700">
              Progress:{' '}
              <span className="font-bold tabular-nums text-slate-900">
                {answeredCount} / {questions.length}
              </span>{' '}
              answered
            </span>
            <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${
                    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {questions.map((question, qIdx) => {
            const selectedOption = currentAnswers[question.id];
            const isUnanswered = validationError !== null && selectedOption === undefined;

            return (
              <div
                key={question.id}
                className={`rounded-xl border bg-white p-6 transition ${
                  isUnanswered ? 'border-amber-400 ring-1 ring-amber-200' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Question {qIdx + 1} of {questions.length}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {question.conceptTag}
                  </span>
                </div>

                <h2 className="mt-2 text-base font-semibold text-slate-900">
                  {question.prompt}
                </h2>

                {question.latexPrompt && (
                  <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                    <MathText latex={question.latexPrompt} displayMode />
                  </div>
                )}

                <div className="mt-4 grid gap-2.5">
                  {question.options.map((option, optIdx) => {
                    const isSelected = selectedOption === optIdx;
                    return (
                      <button
                        key={`${question.id}-opt-${optIdx}`}
                        type="button"
                        data-testid={`quiz2-option-${qIdx}-${optIdx}`}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectOption(question.id, optIdx)}
                        className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 font-medium text-indigo-950 ring-1 ring-indigo-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="leading-snug">{option}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {validationError && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4">
            <button
              type="button"
              onClick={handleBackToStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Topic Workspace
            </button>

            <button
              type="submit"
              data-testid="quiz2-submit"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Submit Independent Check
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
