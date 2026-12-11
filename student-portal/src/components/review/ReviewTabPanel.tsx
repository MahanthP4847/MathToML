'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  MessageSquare,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { TopicNode } from '@/types/portal';
import { MathText } from '@/components/MathText';
import { formatCountdown } from '@/lib/quizScoring';

interface ReviewTabPanelProps {
  topic: TopicNode;
  onAskTutorExplainBack?: (text: string) => void;
  showCheatSheet?: boolean;
}

export function ReviewTabPanel({
  topic,
  onAskTutorExplainBack,
  showCheatSheet = true,
}: ReviewTabPanelProps) {
  // #08 Self-check inside visual cheat sheet
  const [recheckChoice, setRecheckChoice] = useState<number | null>(null);

  // #22 Viva Bank revealed states
  const [revealedViva, setRevealedViva] = useState<Record<string, boolean>>({});

  // #21 Explain it back in 60 seconds (optional timer — untimed supported)
  const [explainText, setExplainText] = useState('');
  const [verbalRecorded, setVerbalRecorded] = useState(false);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [evaluatedRubric, setEvaluatedRubric] = useState<
    Array<{ id: string; label: string; matched: boolean }> | null
  >(null);

  useEffect(() => {
    if (!timerEnabled || !timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, timerRunning]);

  const handleEvaluateExplainBack = () => {
    const lower = explainText.toLowerCase();
    const results = topic.explainBack.checkpoints.map((cp) => ({
      id: cp.id,
      label: cp.label,
      matched: verbalRecorded || cp.keywords.some((kw) => lower.includes(kw.toLowerCase())),
    }));
    setEvaluatedRubric(results);
    setTimerRunning(false);
  };

  return (
    <div className="space-y-6">
      {/* #08 One-Page Visual Cheat Sheet */}
      {showCheatSheet && (
        <section
        aria-labelledby="visual-guide-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              One-Page Visual Cheat Sheet
            </div>
            <h2 id="visual-guide-heading" className="text-base font-semibold text-[#0B132B]">
              {topic.title} — Concise Summary
            </h2>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Cheat Sheet</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2">
            <div className="font-semibold text-[#0B132B]">Purpose &amp; Core Equation</div>
            <p className="text-[#334155] leading-relaxed">{topic.summary}</p>
            <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 overflow-x-auto">
              <MathText latex={topic.ladder.simpleRule.latex} displayMode />
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2">
            <div className="font-semibold text-[#0B132B]">Worked Numeric Example</div>
            <div className="text-[#334155]">{topic.ladder.numericalExample.input}</div>
            <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 overflow-x-auto">
              <MathText latex={topic.ladder.numericalExample.calculationLatex} />
            </div>
            <div className="font-medium text-emerald-800">{topic.ladder.numericalExample.output}</div>
          </div>
        </div>

        {/* Symbol Meanings Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] uppercase text-[#475569]">
                <th className="py-2 pr-3">Symbol</th>
                <th className="py-2 pr-3">Plain Meaning</th>
                <th className="py-2">Code Mapping</th>
              </tr>
            </thead>
            <tbody>
              {topic.mathSymbols.map((sym) => (
                <tr key={sym.id} className="border-b border-[#F1F5F9]">
                  <td className="py-2 pr-3">
                    <MathText latex={sym.latex} />
                  </td>
                  <td className="py-2 pr-3 text-[#334155]">{sym.plainEnglish}</td>
                  <td className="py-2 font-mono text-[#1D4ED8]">{sym.meaningInCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Quick 1-Question Self-Check */}
        {topic.recheckQuestion && (
          <div className="rounded-xl bg-blue-50/50 border border-blue-200 p-4 space-y-3">
            <div className="text-xs font-semibold text-[#0B132B]">
              Quick Self-Check: {topic.recheckQuestion.prompt}
            </div>
            {topic.recheckQuestion.latexPrompt && (
              <div className="overflow-x-auto">
                <MathText latex={topic.recheckQuestion.latexPrompt} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {topic.recheckQuestion.options.map((opt, idx) => {
                const picked = recheckChoice === idx;
                const isRight = idx === topic.recheckQuestion?.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRecheckChoice(idx)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      picked
                        ? isRight
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-950 font-semibold'
                          : 'bg-amber-100 border-amber-400 text-amber-950 font-semibold'
                        : 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#2563EB]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {recheckChoice !== null && (
              <div className="text-xs text-[#334155] bg-white border border-[#E2E8F0] rounded-lg p-3">
                <strong>
                  {recheckChoice === topic.recheckQuestion.correctIndex ? 'Correct: ' : 'Explanation: '}
                </strong>
                {topic.recheckQuestion.explanation}
              </div>
            )}
          </div>
        )}
        </section>
      )}

      {/* #22 "Why does it behave like this?" Viva Bank */}
      <section
        aria-labelledby="viva-bank-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            &ldquo;Why Does It Behave Like This?&rdquo; Viva Bank
          </div>
          <h2 id="viva-bank-heading" className="text-base font-semibold text-[#0B132B]">
            Conceptual reasoning &amp; common misconceptions
          </h2>
        </div>

        <div className="space-y-3">
          {topic.vivaCards.map((card) => {
            const isOpen = revealedViva[card.id] === true;
            return (
              <article
                key={card.id}
                data-testid={`viva-card-${card.id}`}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-semibold text-[#0B132B] leading-snug">
                    {card.question}
                  </h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setRevealedViva((prev) => ({ ...prev, [card.id]: !isOpen }))
                    }
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] cursor-pointer shrink-0"
                  >
                    {isOpen ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hide Reasoning</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reveal Reasoning</span>
                      </>
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[#E2E8F0]">
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-1">
                      <div className="font-semibold text-amber-900">Common Trap</div>
                      <p className="text-amber-950 leading-relaxed">{card.trapAnswer}</p>
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 space-y-1">
                      <div className="font-semibold text-emerald-900">Intuitive Reasoning</div>
                      <p className="text-emerald-950 leading-relaxed">{card.intuitionAnswer}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* #21 "Explain It Back in 60 Seconds" Check */}
      <section
        aria-labelledby="explain-back-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              Explain It Back (Optional 60s Target)
            </div>
            <h2 id="explain-back-heading" className="text-base font-semibold text-[#0B132B]">
              Explain {topic.shortTitle} in your own words
            </h2>
            <p className="text-xs text-[#475569]">{topic.explainBack.prompt}</p>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={timerEnabled}
                onChange={(e) => {
                  setTimerEnabled(e.target.checked);
                  setTimerRunning(false);
                  setSecondsLeft(60);
                }}
                className="w-4 h-4 accent-[#1D4ED8]"
              />
              <span>Use 60s timer (optional)</span>
            </label>

            {timerEnabled && (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D4ED8] border border-blue-200">
                  <Clock className="w-3 h-3 inline mr-1" aria-hidden="true" />
                  {formatCountdown(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] text-xs font-medium cursor-pointer"
                >
                  {timerRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(60);
                  }}
                  aria-label="Reset 60 second timer"
                  className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <label htmlFor="explain-back-textarea" className="sr-only">
          Your explanation of {topic.title}
        </label>
        <textarea
          id="explain-back-textarea"
          data-testid="explain-back-input"
          rows={4}
          value={explainText}
          onChange={(e) => setExplainText(e.target.value)}
          placeholder="Type your explanation here (or check the facilitator verbal option below)..."
          className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 outline-none"
        />

        <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={verbalRecorded}
            onChange={(e) => setVerbalRecorded(e.target.checked)}
            className="w-4 h-4 accent-[#1D4ED8]"
          />
          <span>Facilitator-recorded verbal explanation completed instead of typing</span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="explain-back-check-rubric"
            disabled={!verbalRecorded && explainText.trim().length < 5}
            onClick={handleEvaluateExplainBack}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Check Against Rubric</span>
          </button>

          {onAskTutorExplainBack && (
            <button
              type="button"
              disabled={explainText.trim().length < 5}
              onClick={() => onAskTutorExplainBack(explainText.trim())}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#2563EB] bg-blue-50/70 hover:bg-blue-100 disabled:opacity-45 text-[#1D4ED8] text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Request Optional AI Feedback (Not a Grade)</span>
            </button>
          )}
        </div>

        {evaluatedRubric && (
          <div
            role="status"
            data-testid="explain-back-rubric-result"
            className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2"
          >
            <div className="text-xs font-semibold text-[#0B132B]">
              Checkpoint Rubric Observations (Self-Check — Not an Authoritative Grade):
            </div>
            <ul className="space-y-1.5 text-xs">
              {evaluatedRubric.map((item) => (
                <li key={item.id} className="flex items-start gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                      item.matched
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {item.matched ? 'Covered' : 'Add detail'}
                  </span>
                  <span className="text-[#334155]">{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
