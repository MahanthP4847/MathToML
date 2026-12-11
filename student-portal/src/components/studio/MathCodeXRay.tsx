'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, Code2, Copy, Cpu, ListOrdered, Minus, Plus, Sparkles, X } from 'lucide-react';
import { MathText } from '@/components/MathText';
import { CODE_OPERATOR_HELPERS } from '@/data/codeOperators';
import { CodeOperatorHelp, MathCodePair, TopicNode } from '@/types/portal';

interface MathCodeXRayProps {
  topic: TopicNode;
  activeTokenId?: string | null;
  onSelectTokenId?: (tokenId: string) => void;
  onAskTutor?: (prompt: string) => void;
}

const OPERATOR_TOKENS = CODE_OPERATOR_HELPERS.map((h) => h.token);
const OPERATOR_REGEX = new RegExp(
  `(${OPERATOR_TOKENS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g'
);

export function MathCodeXRay({
  topic,
  activeTokenId: controlledTokenId,
  onSelectTokenId,
  onAskTutor,
}: MathCodeXRayProps) {
  const [internalTokenId, setInternalTokenId] = useState<string | null>(
    topic.mathCodePairs[0]?.tokenId ?? null
  );
  const [activeSymbolId, setActiveSymbolId] = useState<string | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [equationMode, setEquationMode] = useState<'equation' | 'pipeline'>('equation');
  const [codeTab, setCodeTab] = useState<'numpy' | 'pytorch'>('numpy');
  const [activeOperator, setActiveOperator] = useState<CodeOperatorHelp | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const activeTokenId = controlledTokenId !== undefined ? controlledTokenId : internalTokenId;
  const setActiveTokenId = (tokenId: string) => {
    setInternalTokenId(tokenId);
    onSelectTokenId?.(tokenId);
  };

  const resolvedTokenId = useMemo(() => {
    if (activeTokenId && topic.mathCodePairs.some((p) => p.tokenId === activeTokenId)) {
      return activeTokenId;
    }
    return topic.mathCodePairs[0]?.tokenId ?? null;
  }, [activeTokenId, topic.mathCodePairs]);

  const activePair: MathCodePair | undefined = useMemo(
    () => topic.mathCodePairs.find((p) => p.tokenId === resolvedTokenId),
    [topic.mathCodePairs, resolvedTokenId]
  );

  const activeSymbol = useMemo(
    () => topic.mathSymbols.find((s) => s.id === activeSymbolId),
    [topic.mathSymbols, activeSymbolId]
  );

  const displayedCode =
    codeTab === 'pytorch' && topic.pytorchCode ? topic.pytorchCode : topic.numpyCode;

  const findPairForLine = (lineNumber: number): MathCodePair | undefined => {
    return topic.mathCodePairs.find((p) => {
      const targetLines = codeTab === 'pytorch' && p.pytorchLines ? p.pytorchLines : p.pythonLines;
      return targetLines.includes(lineNumber);
    });
  };

  const renderInteractiveCodeLine = (line: string) => {
    const parts = line.split(OPERATOR_REGEX);
    return parts.map((part, idx) => {
      const helper = CODE_OPERATOR_HELPERS.find((h) => h.token === part);
      if (!helper) {
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      }
      const isSelected = activeOperator?.token === helper.token;
      return (
        <button
          key={idx}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setActiveOperator(isSelected ? null : helper);
          }}
          onMouseEnter={() => setActiveOperator(helper)}
          title={`Inspect ${helper.signature}`}
          className={`inline px-1 py-0 rounded font-semibold underline decoration-dotted underline-offset-2 transition-colors ${
            isSelected
              ? 'bg-blue-100 text-[#2563EB]'
              : 'bg-slate-100 hover:bg-blue-50 text-[#0F172A] hover:text-[#2563EB]'
          }`}
        >
          {part}
        </button>
      );
    });
  };

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(displayedCode.join('\n'));
    } catch {
      // Ignore clipboard permission blocks in headless environments
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-[#2563EB]" />
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Color-Matched Math-to-Code X-Ray (&ldquo;Under the Hood&rdquo;)
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Hover or click math fragments, code lines, or NumPy operators (`@`, `.T`, `np.linalg.eigh`) for live bridges.
            </p>
          </div>
        </div>

        {/* NumPy-First + Optional Read-Only PyTorch Tab */}
        <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px]">
          <button
            onClick={() => setCodeTab('numpy')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              codeTab === 'numpy'
                ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            NumPy Explicit (Primary)
          </button>
          {topic.pytorchCode && (
            <button
              onClick={() => setCodeTab('pytorch')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                codeTab === 'pytorch'
                  ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              PyTorch Equivalent
            </button>
          )}
        </div>
      </div>

      {/* Split Pane: Math (Left) <-> Code (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
        {/* LEFT PANE: Equation / Formula-to-Steps Builder + Symbol Translator + Expandable Steps */}
        <div className="p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5 text-[10px]">
                <button
                  onClick={() => setEquationMode('equation')}
                  className={`px-2 py-1 rounded-md font-medium transition-colors ${
                    equationMode === 'equation'
                      ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Interactive Equation
                </button>
                <button
                  onClick={() => setEquationMode('pipeline')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium transition-colors ${
                    equationMode === 'pipeline'
                      ? 'bg-white text-[#2563EB] border border-[#E2E8F0]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <ListOrdered className="w-3 h-3" />
                  Formula-to-Steps Builder
                </button>
              </div>
            </div>

            {equationMode === 'equation' ? (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <MathText latex={topic.ladder.simpleRule.latex} displayMode />
                <div className="mt-3 flex flex-wrap gap-2">
                  {topic.mathCodePairs.map((pair, pairIdx) => {
                    const isActive = pair.tokenId === resolvedTokenId;
                    return (
                      <button
                        key={pair.tokenId}
                        type="button"
                        onMouseEnter={() => setActiveTokenId(pair.tokenId)}
                        onClick={() => setActiveTokenId(pair.tokenId)}
                        style={{
                          borderColor: isActive ? pair.accentHex : '#E2E8F0',
                          backgroundColor: isActive ? `${pair.accentHex}12` : '#FFFFFF',
                        }}
                        className="rounded-lg border px-2.5 py-1.5 text-left transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <span
                          className="w-4 h-4 rounded-full text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                          style={{ backgroundColor: pair.accentHex }}
                          aria-label={`Link ${pairIdx + 1}`}
                        >
                          {pairIdx + 1}
                        </span>
                        <span className="text-xs">
                          <MathText latex={pair.katexFragment} />
                        </span>
                        <span className="text-[10px] font-medium text-[#475569]">{pair.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Formula-to-Steps Builder (#16) */
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 space-y-2">
                {topic.pipelineSteps.map((step) => {
                  const linked = step.linkedTokenId
                    ? topic.mathCodePairs.find((p) => p.tokenId === step.linkedTokenId)
                    : undefined;
                  const isHighlighted = linked && linked.tokenId === resolvedTokenId;
                  return (
                    <div
                      key={step.stepNumber}
                      style={{
                        borderColor: isHighlighted && linked ? linked.accentHex : '#E2E8F0',
                      }}
                      className="w-full text-left bg-white border rounded-lg p-2.5 flex items-start gap-3 hover:border-blue-300 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => linked && setActiveTokenId(linked.tokenId)}
                        onMouseEnter={() => linked && setActiveTokenId(linked.tokenId)}
                        className="min-w-0 flex-1 flex items-start gap-3 text-left"
                      >
                        <span
                          style={{
                            backgroundColor: linked ? `${linked.accentHex}18` : '#EEF2FF',
                            color: linked ? linked.accentHex : '#2563EB',
                          }}
                          className="w-5 h-5 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                        >
                          {step.stepNumber}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-semibold text-[#0F172A]">{step.title}</div>
                          <div className="overflow-x-auto text-xs">
                            <MathText latex={step.latex} />
                          </div>
                          <p className="text-[11px] text-[#64748B]">{step.plainEnglish}</p>
                        </div>
                      </button>
                      {onAskTutor && (
                        <button
                          type="button"
                          data-testid="xray-ask-tutor-btn"
                          onClick={() =>
                            onAskTutor(
                              `Explain step ${step.stepNumber} (${step.title}) in ${topic.title}: ${step.plainEnglish}`
                            )
                          }
                          className="shrink-0 inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-medium text-[#2563EB] hover:bg-blue-100 transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          Ask AI Tutor
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Symbol-to-Plain-English Translator Popovers (#6) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                Symbol-to-Plain-English Translator (Click Symbol)
              </span>
              {activeSymbol && (
                <button
                  onClick={() => setActiveSymbolId(null)}
                  className="text-[10px] text-[#64748B] hover:text-[#0F172A]"
                >
                  Close
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {topic.mathSymbols.map((sym) => {
                const open = sym.id === activeSymbolId;
                return (
                  <button
                    key={sym.id}
                    onClick={() => setActiveSymbolId(open ? null : sym.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                      open
                        ? 'bg-blue-50 border-[#2563EB] text-[#0F172A]'
                        : 'bg-white border-[#E2E8F0] hover:border-slate-300 text-[#0F172A]'
                    }`}
                  >
                    <MathText latex={sym.latex} />
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {activeSymbol && (
                <motion.div
                  key={activeSymbol.id}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
                    <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{activeSymbol.plainEnglish}</span>
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    <span className="font-medium text-[#0F172A]">Sem 1/2 Equivalent:</span>{' '}
                    {activeSymbol.sem1Equivalent}
                  </div>
                  <div className="text-[11px] font-mono text-[#2563EB] bg-white border border-blue-100 rounded px-2 py-1 inline-block">
                    {activeSymbol.meaningInCode}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* + Click-to-Expand Intermediate Algebra Steps (#10) */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
              Click-to-Expand Math Steps (+ Intermediate Algebra)
            </div>
            <div className="space-y-2">
              {topic.expandableSteps.map((step) => {
                const isOpen = !!expandedSteps[step.id];
                return (
                  <div
                    key={step.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden"
                  >
                    <button
                      onClick={() =>
                        setExpandedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                      }
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-medium text-[#0F172A]">{step.label}</div>
                        <div className="text-xs text-[#475569] overflow-x-auto">
                          <MathText latex={step.collapsedLatex} />
                        </div>
                      </div>
                      <span className="w-6 h-6 rounded-md bg-white border border-[#E2E8F0] flex items-center justify-center text-[#2563EB] shrink-0">
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="border-t border-[#E2E8F0] bg-white px-3 py-2.5 space-y-2"
                        >
                          {step.expandedStepsLatex.map((lineLatex, i) => (
                            <div
                              key={i}
                              className="text-xs px-2 py-1 rounded bg-[#F8FAFC] border border-[#E2E8F0] overflow-x-auto"
                            >
                              <MathText latex={lineLatex} displayMode />
                            </div>
                          ))}
                          <p className="text-[11px] text-[#64748B] leading-relaxed">
                            {step.explanation}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: NumPy / PyTorch Synchronized Code + Pop-Up Helper While Coding */}
        <div className="p-4 flex flex-col justify-between space-y-4 bg-[#F8FAFC]/40">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
              <span>
                {codeTab === 'numpy'
                  ? 'Explicit NumPy Implementation'
                  : 'PyTorch Autograd Comparison (Read-Only)'}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] hover:border-blue-300 text-[10px] font-sans normal-case font-medium text-[#0F172A] transition-colors"
              >
                <AnimatePresence mode="wait">
                  {copiedCode ? (
                    <motion.span
                      key="copied"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      className="inline-flex items-center gap-1 text-emerald-700"
                    >
                      <Check className="w-3 h-3" />
                      Copied ✓
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      className="inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3 text-[#64748B]" />
                      Copy Code
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden font-mono text-xs">
              {displayedCode.map((line, idx) => {
                const lineNum = idx + 1;
                const pair = findPairForLine(lineNum);
                const pairIndex = pair
                  ? topic.mathCodePairs.findIndex((p) => p.tokenId === pair.tokenId) + 1
                  : null;
                const isSelected = pair && pair.tokenId === resolvedTokenId;

                return (
                  <div
                    key={lineNum}
                    role={pair ? 'button' : undefined}
                    tabIndex={pair ? 0 : undefined}
                    aria-pressed={pair ? Boolean(isSelected) : undefined}
                    onMouseEnter={() => pair && setActiveTokenId(pair.tokenId)}
                    onClick={() => pair && setActiveTokenId(pair.tokenId)}
                    onKeyDown={(e) => {
                      if (pair && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        setActiveTokenId(pair.tokenId);
                      }
                    }}
                    style={{
                      backgroundColor: isSelected && pair ? `${pair.accentHex}14` : undefined,
                      borderLeft: pair
                        ? `3px solid ${isSelected ? pair.accentHex : `${pair.accentHex}55`}`
                        : '3px solid transparent',
                    }}
                    className={`flex items-center px-3 py-1.5 transition-colors ${
                      pair ? 'cursor-pointer hover:bg-slate-50' : ''
                    }`}
                  >
                    <span className="w-6 text-[11px] text-[#64748B] select-none tabular-nums shrink-0">
                      {lineNum}
                    </span>
                    {pair && pairIndex ? (
                      <span
                        className="w-4 h-4 mr-2 rounded-full text-[9px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: pair.accentHex }}
                        title={`Linked to equation part ${pairIndex}: ${pair.label}`}
                      >
                        {pairIndex}
                      </span>
                    ) : (
                      <span className="w-4 mr-2 shrink-0" aria-hidden="true" />
                    )}
                    <pre className="whitespace-pre text-[#0F172A] overflow-x-auto leading-relaxed">
                      {renderInteractiveCodeLine(line)}
                    </pre>
                  </div>
                );
              })}
            </div>

            {/* Pop-Up Helper While Coding (#15) */}
            <AnimatePresence mode="wait">
              {activeOperator && (
                <motion.div
                  key={activeOperator.token}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="rounded-xl border border-blue-200 bg-white p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#2563EB]">
                      <Cpu className="w-3.5 h-3.5" />
                      Pop-Up Helper: {activeOperator.signature}
                    </span>
                    <button
                      onClick={() => setActiveOperator(null)}
                      className="text-[#64748B] hover:text-[#0F172A]"
                      aria-label="Close operator helper"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#0F172A] leading-relaxed">
                    {activeOperator.mathRule}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-0.5 text-xs">
                      <MathText latex={activeOperator.latexRule} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-0.5 tabular-nums">
                        Shapes: {activeOperator.shapeFlow}
                      </span>
                      {onAskTutor && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskTutor(
                              `Explain how "${activeOperator.signature}" (${activeOperator.shapeFlow}) works in ${topic.title}.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-[#2563EB] hover:bg-blue-100 transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          Ask AI Tutor
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Synchronized "Under the Hood" Step Explainer (#14) */}
          {activePair && (
            <div
              style={{
                borderColor: `${activePair.accentHex}55`,
                backgroundColor: `${activePair.accentHex}08`,
              }}
              className="rounded-xl border p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: activePair.accentHex }}
                  />
                  Under the Hood: {activePair.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono tabular-nums text-[#64748B]">
                    Line
                    {(codeTab === 'pytorch' && activePair.pytorchLines
                      ? activePair.pytorchLines
                      : activePair.pythonLines
                    ).length > 1
                      ? 's'
                      : ''}{' '}
                    {(codeTab === 'pytorch' && activePair.pytorchLines
                      ? activePair.pytorchLines
                      : activePair.pythonLines
                    ).join(', ')}
                  </span>
                  {onAskTutor && (
                    <button
                      type="button"
                      data-testid="xray-ask-tutor-btn"
                      onClick={() =>
                        onAskTutor(
                          `Walk me through "${activePair.label}" in ${topic.title} and how it connects to ${activePair.sem1Bridge}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[10px] font-medium text-[#2563EB] hover:bg-blue-50 transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      Ask AI Tutor
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#0F172A] leading-relaxed">{activePair.plainEnglish}</p>
              <div className="flex items-center gap-1.5 text-[11px] text-[#475569] pt-0.5">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>
                  <strong>Sem 1/2 Bridge:</strong> {activePair.sem1Bridge}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
