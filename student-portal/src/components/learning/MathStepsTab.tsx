'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  ListOrdered,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { FormulaPipelineStep, TopicNode } from '@/types/portal';
import { MathText } from '@/components/MathText';

interface MathStepsTabProps {
  topic: TopicNode;
}

function makeInitialShuffledOrder(steps: FormulaPipelineStep[]): FormulaPipelineStep[] {
  if (steps.length <= 1) return [...steps];
  // Deterministic non-sorted order so students actively arrange the dependency sequence
  const copy = [...steps];
  const first = copy.shift();
  if (first) copy.push(first);
  return copy;
}

export function MathStepsTab({ topic }: MathStepsTabProps) {
  // #06 Symbol-to-plain-English translator
  const [selectedSymbolId, setSelectedSymbolId] = useState<string>(
    () => topic.mathSymbols[0]?.id ?? ''
  );

  // #10 Click to expand math steps (one step at a time per derivation)
  const [revealedCounts, setRevealedCounts] = useState<Record<string, number>>({});

  // #16 Formula-to-steps builder (accessible keyboard Move Up / Move Down)
  const [builderSteps, setBuilderSteps] = useState<FormulaPipelineStep[]>(() =>
    makeInitialShuffledOrder(topic.pipelineSteps)
  );
  const [builderFeedback, setBuilderFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);

  const selectedSymbol = useMemo(
    () => topic.mathSymbols.find((s) => s.id === selectedSymbolId) ?? topic.mathSymbols[0],
    [selectedSymbolId, topic.mathSymbols]
  );

  const handleRevealNextStep = (derivationId: string, maxSteps: number) => {
    setRevealedCounts((prev) => ({
      ...prev,
      [derivationId]: Math.min(maxSteps, (prev[derivationId] ?? 0) + 1),
    }));
  };

  const handleToggleAllSteps = (derivationId: string, maxSteps: number) => {
    setRevealedCounts((prev) => ({
      ...prev,
      [derivationId]: (prev[derivationId] ?? 0) >= maxSteps ? 0 : maxSteps,
    }));
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= builderSteps.length) return;
    setBuilderSteps((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
    setBuilderFeedback(null);
  };

  const handleCheckBuilderOrder = () => {
    for (let i = 0; i < builderSteps.length; i += 1) {
      const step = builderSteps[i];
      if (step.stepNumber !== i + 1) {
        const expected = topic.pipelineSteps[i];
        setBuilderFeedback({
          correct: false,
          message: `Position ${i + 1} currently has "${step.title}", but "${expected.title}" needs to happen first because later steps depend on its output.`,
        });
        return;
      }
    }
    setBuilderFeedback({
      correct: true,
      message:
        'Valid dependency sequence! Each mathematical step now feeds cleanly into the next operation.',
    });
  };

  const handleResetBuilder = () => {
    setBuilderSteps(makeInitialShuffledOrder(topic.pipelineSteps));
    setBuilderFeedback(null);
  };

  return (
    <div className="space-y-6">
      {/* #06 Symbol-to-Plain-English Translator */}
      <section
        aria-labelledby="symbol-translator-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            Symbol-to-Plain-English Translator
          </div>
          <h2 id="symbol-translator-heading" className="text-base font-semibold text-[#0B132B]">
            Tap or focus any symbol to translate it
          </h2>
        </div>

        <div className="flex flex-wrap gap-2" role="listbox" aria-label="Mathematical symbols">
          {topic.mathSymbols.map((sym) => {
            const active = selectedSymbol?.id === sym.id;
            return (
              <button
                key={sym.id}
                type="button"
                role="option"
                aria-selected={active}
                data-testid={`symbol-token-${sym.id}`}
                onClick={() => setSelectedSymbolId(sym.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-blue-50 text-[#0B132B] ring-2 ring-blue-100'
                    : 'border-[#CBD5E1] bg-white hover:border-[#2563EB] text-[#0F172A]'
                }`}
              >
                <MathText latex={sym.latex} ariaLabel={sym.plainEnglish} />
              </button>
            );
          })}
        </div>

        {selectedSymbol && (
          <div
            data-testid="symbol-detail-card"
            className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                Plain-English Role
              </div>
              <div className="text-[#0B132B] font-medium leading-relaxed">
                {selectedSymbol.plainEnglish}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                Earlier Math Equivalent
              </div>
              <div className="text-[#334155] leading-relaxed">
                {selectedSymbol.sem1Equivalent}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                Meaning in Code
              </div>
              <div className="font-mono text-[#1D4ED8] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5">
                {selectedSymbol.meaningInCode}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* #10 Click to Expand Math Steps */}
      <section
        aria-labelledby="expand-steps-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            Expandable Derivation
          </div>
          <h2 id="expand-steps-heading" className="text-base font-semibold text-[#0B132B]">
            Click to expand intermediate algebra steps
          </h2>
        </div>

        <div className="space-y-4">
          {topic.expandableSteps.map((item) => {
            const revealed = revealedCounts[item.id] ?? 0;
            const total = item.expandedStepsLatex.length;
            return (
              <div
                key={item.id}
                data-testid={`expandable-derivation-${item.id}`}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0B132B]">{item.label}</h3>
                  <div className="flex items-center gap-2">
                    {revealed < total && (
                      <button
                        type="button"
                        data-testid={`reveal-next-step-${item.id}`}
                        onClick={() => handleRevealNextStep(item.id, total)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reveal Step {revealed + 1} of {total}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleAllSteps(item.id, total)}
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-medium text-[#334155] cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{revealed >= total ? 'Collapse' : 'Show All'}</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-lg bg-white border border-[#E2E8F0] px-4 py-2.5 overflow-x-auto">
                  <MathText latex={item.collapsedLatex} displayMode />
                </div>

                {revealed > 0 && (
                  <ol className="space-y-2">
                    {item.expandedStepsLatex.slice(0, revealed).map((stepLatex, idx) => (
                      <li
                        key={`${item.id}-step-${idx}`}
                        className="rounded-lg bg-white border border-blue-200 px-3.5 py-2.5 flex items-start gap-3"
                      >
                        <span className="text-[10px] font-mono font-semibold bg-blue-50 text-[#1D4ED8] px-2 py-0.5 rounded-full shrink-0 mt-0.5">
                          Step {idx + 1}
                        </span>
                        <div className="overflow-x-auto min-w-0">
                          <MathText latex={stepLatex} />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {revealed >= total && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950">
                    <strong>Why this works: </strong>
                    {item.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* #16 Formula-to-Steps Builder (Keyboard-accessible ordering) */}
      <section
        aria-labelledby="formula-builder-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              Formula-to-Steps Builder
            </div>
            <h2 id="formula-builder-heading" className="text-base font-semibold text-[#0B132B]">
              Arrange the pipeline in valid dependency order
            </h2>
            <p className="text-xs text-[#475569]">
              Use the keyboard-accessible Up and Down buttons to order how {topic.shortTitle} computes its result.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetBuilder}
            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Order</span>
          </button>
        </div>

        <ol className="space-y-2.5">
          {builderSteps.map((step, idx) => (
            <li
              key={step.stepNumber}
              data-testid={`builder-step-row-${idx}`}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#0B132B] text-white text-xs font-mono flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-semibold text-[#0B132B]">{step.title}</div>
                  <div className="text-[11px] text-[#475569]">{step.plainEnglish}</div>
                  <div className="overflow-x-auto">
                    <MathText latex={step.latex} />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  aria-label={`Move ${step.title} up`}
                  data-testid={`builder-move-up-${idx}`}
                  onClick={() => moveStep(idx, -1)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowUp className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === builderSteps.length - 1}
                  aria-label={`Move ${step.title} down`}
                  data-testid={`builder-move-down-${idx}`}
                  onClick={() => moveStep(idx, 1)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowDown className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="builder-check-order"
            onClick={handleCheckBuilderOrder}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Check Sequence</span>
          </button>

          {builderFeedback && (
            <div
              role="status"
              data-testid="builder-feedback"
              className={`flex-1 rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                builderFeedback.correct
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              {builderFeedback.correct ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              )}
              <span>{builderFeedback.message}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
