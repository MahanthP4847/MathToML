'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Box,
  CheckCircle2,
  Code2,
  Cpu,
  HelpCircle,
  X,
} from 'lucide-react';
import { CODE_OPERATOR_HELPERS } from '@/data/codeOperators';
import {
  checkMatrixOperation,
  TensorOp,
  UNDER_THE_HOOD_TRACES,
} from '@/lib/learning/shapeChecker';
import { CodeOperatorHelp, TopicNode } from '@/types/portal';
import { MathText } from '@/components/MathText';

interface CodeToolsPanelProps {
  topic: TopicNode;
}

const SHAPE_PRESETS = [
  { label: 'GD Forward: X @ w', aR: 32, aC: 4, bR: 4, bC: 1, op: 'matmul' as TensorOp },
  { label: 'GD Grad: X.T @ err', aR: 4, aC: 32, bR: 32, bC: 1, op: 'matmul' as TensorOp },
  { label: 'Shape Bug: X @ err', aR: 32, aC: 4, bR: 32, bC: 1, op: 'matmul' as TensorOp },
  { label: 'PCA Cov: X_c.T @ X_c', aR: 5, aC: 100, bR: 100, bC: 5, op: 'matmul' as TensorOp },
  { label: 'Elementwise: A * B', aR: 4, aC: 3, bR: 4, bC: 3, op: 'elementwise' as TensorOp },
];

export function CodeToolsPanel({ topic }: CodeToolsPanelProps) {
  // #11 Visual block-size / tensor shape checker
  const [aRows, setARows] = useState(32);
  const [aCols, setACols] = useState(4);
  const [bRows, setBRows] = useState(4);
  const [bCols, setBCols] = useState(1);
  const [op, setOp] = useState<TensorOp>('matmul');

  // #14 Under the hood step explainer
  const trace = UNDER_THE_HOOD_TRACES[topic.id];
  const [expandedStep, setExpandedStep] = useState<number>(1);

  // #15 Pop-up helper while coding (offline, keyboard-accessible)
  const [selectedOp, setSelectedOp] = useState<CodeOperatorHelp | null>(null);

  const shapeResult = useMemo(
    () => checkMatrixOperation(aRows, aCols, bRows, bCols, op),
    [aCols, aRows, bCols, bRows, op]
  );

  const applyPreset = (preset: (typeof SHAPE_PRESETS)[number]) => {
    setARows(preset.aR);
    setACols(preset.aC);
    setBRows(preset.bR);
    setBCols(preset.bC);
    setOp(preset.op);
  };

  return (
    <div className="space-y-6">
      {/* #11 Visual Block-Size / Tensor Shape Checker */}
      <section
        aria-labelledby="shape-checker-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Box className="w-3.5 h-3.5" aria-hidden="true" />
            Visual Block-Size &amp; Tensor Shape Checker
          </div>
          <h2 id="shape-checker-heading" className="text-base font-semibold text-[#0B132B]">
            Verify matrix &amp; tensor dimensions before coding
          </h2>
          <p className="text-xs text-[#475569]">
            Compare matrix multiplication (<code>@</code>), elementwise product (<code>*</code>), and transpose (<code>.T</code>) with deterministic shape checks.
          </p>
        </div>

        {/* Preset buttons */}
        <div className="flex flex-wrap gap-1.5">
          {SHAPE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#2563EB] text-[11px] font-mono text-[#334155] cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-2">
            <div className="text-[11px] font-semibold text-[#0B132B]">Matrix A Shape</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-[#475569]">
                Rows (m)
                <input
                  type="number"
                  min={1}
                  max={1024}
                  data-testid="shape-a-rows"
                  value={aRows}
                  onChange={(e) => setARows(Number(e.target.value) || 1)}
                  className="mt-1 w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs text-[#0F172A]"
                />
              </label>
              <label className="text-[11px] text-[#475569]">
                Cols (k)
                <input
                  type="number"
                  min={1}
                  max={1024}
                  data-testid="shape-a-cols"
                  value={aCols}
                  onChange={(e) => setACols(Number(e.target.value) || 1)}
                  className="mt-1 w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs text-[#0F172A]"
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-2">
            <div className="text-[11px] font-semibold text-[#0B132B]">Operation</div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tensor operation">
              {(
                [
                  { id: 'matmul', label: '@' },
                  { id: 'elementwise', label: '*' },
                  { id: 'transpose', label: 'A.T' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={op === item.id}
                  data-testid={`shape-op-${item.id}`}
                  onClick={() => setOp(item.id)}
                  className={`min-h-[40px] rounded-lg border font-mono text-xs font-semibold cursor-pointer ${
                    op === item.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white text-[#334155] border-[#CBD5E1]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-2 ${
              op === 'transpose' ? 'opacity-50' : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-[#0B132B]">Matrix B Shape</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-[#475569]">
                Rows
                <input
                  type="number"
                  min={1}
                  max={1024}
                  disabled={op === 'transpose'}
                  data-testid="shape-b-rows"
                  value={bRows}
                  onChange={(e) => setBRows(Number(e.target.value) || 1)}
                  className="mt-1 w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs text-[#0F172A] disabled:bg-slate-100"
                />
              </label>
              <label className="text-[11px] text-[#475569]">
                Cols
                <input
                  type="number"
                  min={1}
                  max={1024}
                  disabled={op === 'transpose'}
                  data-testid="shape-b-cols"
                  value={bCols}
                  onChange={(e) => setBCols(Number(e.target.value) || 1)}
                  className="mt-1 w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs text-[#0F172A] disabled:bg-slate-100"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Deterministic Shape Outcome */}
        <div
          role="status"
          data-testid="shape-check-result"
          className={`rounded-xl border p-4 space-y-2 ${
            shapeResult.valid
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/70 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold">
              {shapeResult.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
              )}
              <span>{shapeResult.expression}</span>
              {shapeResult.outputShape && (
                <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800">
                  → ({shapeResult.outputShape[0]}, {shapeResult.outputShape[1]})
                </span>
              )}
            </div>
            <MathText latex={shapeResult.ruleLatex} />
          </div>
          <p className="text-xs leading-relaxed">{shapeResult.explanation}</p>
        </div>
      </section>

      {/* #14 "Under the Hood" Step Explainer */}
      {trace && (
        <section
          aria-labelledby="under-hood-heading"
          className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              Under the Hood · Deterministic Trace
            </div>
            <h2 id="under-hood-heading" className="text-base font-semibold text-[#0B132B]">
              {trace.callTitle}
            </h2>
            <p className="text-xs text-[#475569]">{trace.inputsSummary}</p>
          </div>

          <div className="rounded-xl bg-[#0B132B] text-slate-100 font-mono text-xs p-3.5 overflow-x-auto">
            <code>{trace.libraryCall}</code>
          </div>

          <ol className="space-y-2">
            {trace.steps.map((step) => {
              const isOpen = expandedStep === step.stepNumber;
              return (
                <li
                  key={step.stepNumber}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedStep(isOpen ? 0 : step.stepNumber)}
                    className="w-full min-h-[44px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-slate-100/70 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-mono flex items-center justify-center shrink-0">
                        {step.stepNumber}
                      </span>
                      <code className="font-mono text-xs font-semibold text-[#0B132B]">
                        {step.codeLine}
                      </code>
                    </div>
                    <span className="text-[11px] font-mono text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded">
                      {step.shapeFlow}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-[#E2E8F0] bg-white space-y-1.5 text-xs">
                      <div className="font-semibold text-[#0B132B]">{step.operation}</div>
                      <div className="font-mono text-[11px] text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 overflow-x-auto">
                        {step.numericExample}
                      </div>
                      <p className="text-[#475569] leading-relaxed">{step.mathMeaning}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* #15 Pop-up Helper While Coding (In-App Code Operator Reference) */}
      <section
        aria-labelledby="code-helper-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            In-App Coding Helper (Works Offline)
          </div>
          <h2 id="code-helper-heading" className="text-base font-semibold text-[#0B132B]">
            Click or focus any NumPy / PyTorch operator for math &amp; shape rules
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {CODE_OPERATOR_HELPERS.map((helper) => {
            const active = selectedOp?.token === helper.token;
            return (
              <button
                key={helper.token}
                type="button"
                aria-expanded={active}
                data-testid={`code-helper-btn-${helper.token}`}
                onClick={() => setSelectedOp(active ? null : helper)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B132B] text-white border-[#0B132B]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] hover:border-[#2563EB]'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{helper.token}</span>
              </button>
            );
          })}
        </div>

        {selectedOp && (
          <div
            role="region"
            aria-label={`Operator helper for ${selectedOp.token}`}
            data-testid="code-helper-popover"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSelectedOp(null);
            }}
            className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <code className="text-xs font-mono font-bold text-[#0B132B]">
                  {selectedOp.signature}
                </code>
                <div className="text-[11px] font-mono text-[#1D4ED8] mt-0.5">
                  Shapes: {selectedOp.shapeFlow}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOp(null)}
                aria-label="Close operator helper"
                className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-[#334155] leading-relaxed">{selectedOp.mathRule}</p>
            <div className="rounded-lg bg-white border border-blue-100 px-3 py-2 overflow-x-auto">
              <MathText latex={selectedOp.latexRule} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
