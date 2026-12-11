'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
} from 'lucide-react';
import { getQuizForTopic, getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { DiagnosticQuiz, DiagnosticResultRecord, TopicNode } from '@/types/portal';

export function DiagnosticModal() {
  const { diagnosticModalTopicId, closeDiagnostic, submitDiagnostic, openTopicStudio } =
    usePortal();

  const quiz = diagnosticModalTopicId ? getQuizForTopic(diagnosticModalTopicId) : undefined;
  const topic = diagnosticModalTopicId ? getTopicById(diagnosticModalTopicId) : undefined;

  return (
    <AnimatePresence>
      {diagnosticModalTopicId && quiz && topic && (
        <DiagnosticModalBody
          key={diagnosticModalTopicId}
          quiz={quiz}
          topic={topic}
          closeDiagnostic={closeDiagnostic}
          submitDiagnostic={submitDiagnostic}
          openTopicStudio={openTopicStudio}
        />
      )}
    </AnimatePresence>
  );
}

function DiagnosticModalBody({
  quiz,
  topic,
  closeDiagnostic,
  submitDiagnostic,
  openTopicStudio,
}: {
  quiz: DiagnosticQuiz;
  topic: TopicNode;
  closeDiagnostic: () => void;
  submitDiagnostic: (topicId: string, selectedAnswers: number[]) => DiagnosticResultRecord;
  openTopicStudio: (topicId: string) => void;
}) {
  const [answers, setAnswers] = useState<number[]>([-1, -1, -1]);
  const [result, setResult] = useState<DiagnosticResultRecord | null>(null);

  const allAnswered = answers.every((a) => a >= 0);

  const handleSubmit = () => {
    if (!allAnswered) return;
    const res = submitDiagnostic(quiz.topicId, answers);
    setResult(res);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 backdrop-blur-[2px]"
      onClick={closeDiagnostic}
    >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-medium text-[#059669]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>5-Minute Pre-Lecture Quick Check</span>
                  <span className="inline-flex items-center gap-1 text-[#64748B] font-mono tabular-nums ml-1">
                    <Clock className="w-3 h-3" />
                    ~{quiz.estimatedMinutes} min
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#0F172A] mt-0.5">
                  Calibrate Prerequisites for {topic.title}
                </h2>
              </div>
              <button
                onClick={closeDiagnostic}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {!result ? (
                <>
                  <p className="text-xs text-[#64748B]">
                    Each question checks 1 foundational prerequisite node. Any missed concept is flagged{' '}
                    <span className="font-medium text-amber-700">Amber (Needs Refresh)</span> on your Math Family Tree and queued automatically.
                  </p>

                  {quiz.questions.map((q, qIdx) => {
                    const prereqNode = getTopicById(q.prerequisiteNodeId);
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                            Question {qIdx + 1} / 3
                          </span>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#475569]">
                            Prerequisite: {prereqNode.shortTitle}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#0F172A] leading-relaxed">
                          {q.prompt}
                        </p>

                        {q.latexPrompt && (
                          <div className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 overflow-x-auto">
                            <MathText latex={q.latexPrompt} displayMode />
                          </div>
                        )}

                        <div className="space-y-1.5">
                          {q.options.map((opt, oIdx) => {
                            const selected = answers[qIdx] === oIdx;
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => {
                                    const next = [...prev];
                                    next[qIdx] = oIdx;
                                    return next;
                                  })
                                }
                                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center gap-2.5 ${
                                  selected
                                    ? 'bg-emerald-50 border-[#059669] text-[#0F172A] font-medium'
                                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-slate-300'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] shrink-0 ${
                                    selected
                                      ? 'border-[#059669] bg-[#059669] text-white'
                                      : 'border-slate-300 text-[#64748B]'
                                  }`}
                                >
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </>
              ) : (
                /* Calibration Result & 2-Min Targeted Recap */
                <div className="space-y-4">
                  <div
                    className={`rounded-xl border p-4 flex items-center justify-between gap-4 ${
                      result.missedNodeIds.length === 0
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#0F172A]">
                        Diagnostic Calibration Complete
                      </div>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {result.missedNodeIds.length === 0
                          ? 'All prerequisite nodes are marked Solid (Emerald). Ready for full Topic Studio!'
                          : `${result.missedNodeIds.length} prerequisite marked Amber on your Math Family Tree and added to "Fix Only What You Forgot".`}
                      </p>
                    </div>
                    <div className="text-2xl font-semibold tabular-nums text-[#0F172A] shrink-0">
                      {result.score}/3
                    </div>
                  </div>

                  {/* Per-Prerequisite Breakdown + 2-Min Targeted Visual Recap */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                      Prerequisite Status & 2-Min Targeted Recap
                    </div>
                    {quiz.questions.map((q, idx) => {
                      const pre = getTopicById(q.prerequisiteNodeId);
                      const passed = answers[idx] === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className={`rounded-xl border p-3.5 space-y-2 ${
                            passed
                              ? 'border-emerald-200 bg-white'
                              : 'border-amber-300 bg-amber-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#0F172A] flex items-center gap-2">
                              {passed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-amber-600" />
                              )}
                              {pre.title}
                            </span>
                            <span
                              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                                passed
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {passed ? '1/1 • Solid' : '0/1 • Needs Refresh'}
                            </span>
                          </div>

                          {!passed && (
                            <div className="bg-white border border-amber-200 rounded-lg p-3 space-y-2">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-700 font-semibold">
                                2-Minute Visual Recap
                              </div>
                              <p className="text-xs text-[#0F172A] leading-relaxed">
                                {q.remediationSummary}
                              </p>
                              <MathText latex={pre.ladder.simpleRule.latex} displayMode />
                              <button
                                onClick={() => {
                                  closeDiagnostic();
                                  openTopicStudio(pre.id);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] hover:underline"
                              >
                                Fix {pre.shortTitle} in Topic Studio <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
              {!result ? (
                <>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {answers.filter((a) => a >= 0).length}/3 answered
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={closeDiagnostic}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#475569] hover:text-[#0F172A]"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={!allAnswered}
                      onClick={handleSubmit}
                      className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        allAnswered
                          ? 'bg-[#059669] hover:bg-emerald-700 text-white'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Calibrate My Gaps
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setAnswers([-1, -1, -1]);
                      setResult(null);
                    }}
                    className="text-xs text-[#64748B] hover:text-[#0F172A]"
                  >
                    Retake Quick Check
                  </button>
                  <button
                    onClick={() => {
                      closeDiagnostic();
                      openTopicStudio(topic.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium"
                  >
                    Continue to {topic.shortTitle} Studio <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
  );
}
