'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { TopicNode } from '@/types/portal';

interface VivaDrawerProps {
  open: boolean;
  onClose: () => void;
  topic: TopicNode;
}

type DrawerTab = 'recheck' | 'explain60' | 'viva';

export function VivaDrawer({ open, onClose, topic }: VivaDrawerProps) {
  const { state, markNodeSolid } = usePortal();
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('recheck');
  const [revealedViva, setRevealedViva] = useState<Record<string, boolean>>({});
  const [recheckSelection, setRecheckSelection] = useState<Record<string, number>>({});
  const [recheckFeedback, setRecheckFeedback] = useState<Record<string, 'correct' | 'wrong'>>({});

  // 60-Second Active Recall Timer & Draft State (#21)
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [explainText, setExplainText] = useState('');
  const [manualChecked, setManualChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!timerRunning) return;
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
  }, [timerRunning]);

  const checkableNodes = useMemo(() => {
    if (topic.kind === 'math-foundation') return [topic];
    return topic.prerequisites.map((id) => getTopicById(id));
  }, [topic]);

  const handleRecheck = (node: TopicNode, selectedIdx: number) => {
    if (!node.recheckQuestion) return;
    setRecheckSelection((prev) => ({ ...prev, [node.id]: selectedIdx }));
    if (selectedIdx === node.recheckQuestion.correctIndex) {
      setRecheckFeedback((prev) => ({ ...prev, [node.id]: 'correct' }));
      markNodeSolid(node.id);
    } else {
      setRecheckFeedback((prev) => ({ ...prev, [node.id]: 'wrong' }));
    }
  };

  const lowerText = explainText.toLowerCase();
  const hitCount = topic.explainBack.checkpoints.filter(
    (cp) => manualChecked[cp.id] || cp.keywords.some((kw) => lowerText.includes(kw))
  ).length;

  const formattedClock = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="w-full max-w-lg h-full bg-white border-l border-[#E2E8F0] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-medium text-[#059669] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Reinforcement & Practice Drawer
                  </div>
                  <h2 className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {topic.title}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Mode Tabs */}
              <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1 text-[11px]">
                {(
                  [
                    { id: 'recheck', label: 'Gap Re-Check' },
                    { id: 'explain60', label: 'Explain in 60s' },
                    { id: 'viva', label: 'Why? Viva Bank' },
                  ] as const
                ).map((tab) => {
                  const active = drawerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setDrawerTab(tab.id)}
                      className={`relative flex-1 py-1.5 px-2 rounded-md font-medium transition-colors ${
                        active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="drawer-active-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 bg-white border border-[#E2E8F0] rounded-md"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {drawerTab === 'recheck' && (
                <div className="space-y-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                    1-Question Gap Verification (Turns Amber → Emerald)
                  </div>

                  {checkableNodes.map((node) => {
                    const status = state.nodeMastery[node.id];
                    const q = node.recheckQuestion;
                    if (!q) return null;
                    const fb = recheckFeedback[node.id];

                    return (
                      <div
                        key={node.id}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          status === 'needs-refresh'
                            ? 'border-amber-300 bg-amber-50/40'
                            : status === 'solid'
                            ? 'border-emerald-200 bg-emerald-50/30'
                            : 'border-[#E2E8F0] bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A]">{node.title}</span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              status === 'needs-refresh'
                                ? 'bg-amber-100 text-amber-800'
                                : status === 'solid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-[#475569]'
                            }`}
                          >
                            {status === 'needs-refresh' ? (
                              <>
                                <AlertTriangle className="w-2.5 h-2.5" /> Needs Refresh
                              </>
                            ) : status === 'solid' ? (
                              <>
                                <CheckCircle2 className="w-2.5 h-2.5" /> Solid
                              </>
                            ) : (
                              'Unchecked'
                            )}
                          </span>
                        </div>

                        <p className="text-xs text-[#0F172A] leading-relaxed">{q.prompt}</p>
                        {q.latexPrompt && (
                          <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 overflow-x-auto">
                            <MathText latex={q.latexPrompt} displayMode />
                          </div>
                        )}

                        <div className="space-y-1">
                          {q.options.map((opt, idx) => {
                            const chosen = recheckSelection[node.id] === idx;
                            return (
                              <button
                                key={idx}
                                onClick={() => handleRecheck(node, idx)}
                                className={`w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg border transition-colors ${
                                  chosen && idx === q.correctIndex
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                                    : chosen
                                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-emerald-300'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {fb === 'correct' && (
                          <div className="text-[11px] text-emerald-800 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5">
                            <strong>Marked Solid (Emerald):</strong> {q.explanation}
                          </div>
                        )}
                        {fb === 'wrong' && (
                          <div className="text-[11px] text-rose-800 bg-white border border-rose-200 rounded-lg px-2.5 py-1.5">
                            Not quite — revisit the Symbol Translator or + Algebra steps and try again.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Explain It Back in 60 Seconds Check (#21) */}
              {drawerTab === 'explain60' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <Timer className="w-4 h-4 text-[#059669]" />
                        60-Second Active Recall Check
                      </span>
                      <span
                        className={`font-mono text-base font-semibold tabular-nums px-2.5 py-0.5 rounded-md border ${
                          secondsLeft <= 10 && secondsLeft > 0
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-white text-[#0F172A] border-[#E2E8F0]'
                        }`}
                      >
                        {formattedClock}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (secondsLeft === 0) setSecondsLeft(60);
                          setTimerRunning((r) => !r);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                      >
                        {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {timerRunning ? 'Pause' : secondsLeft === 60 ? 'Start 60s Timer' : 'Resume'}
                      </button>
                      <button
                        onClick={() => {
                          setTimerRunning(false);
                          setSecondsLeft(60);
                          setExplainText('');
                          setManualChecked({});
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#475569] hover:text-[#0F172A]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#0F172A] leading-relaxed">
                      {topic.explainBack.prompt}
                    </div>
                    <textarea
                      rows={4}
                      value={explainText}
                      onChange={(e) => setExplainText(e.target.value)}
                      placeholder="Explain it in plain English without equations (e.g., why transpose X, why subtract alpha * gradient...)"
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#059669]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium uppercase tracking-wider text-[#64748B]">
                        Intuition Checkpoints Covered
                      </span>
                      <span className="font-mono font-semibold text-[#059669] tabular-nums">
                        {hitCount}/{topic.explainBack.checkpoints.length}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {topic.explainBack.checkpoints.map((cp) => {
                        const autoHit = cp.keywords.some((kw) => lowerText.includes(kw));
                        const checked = autoHit || !!manualChecked[cp.id];
                        return (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() =>
                              setManualChecked((prev) => ({ ...prev, [cp.id]: !prev[cp.id] }))
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center gap-2.5 transition-colors ${
                              checked
                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                checked ? 'text-emerald-600' : 'text-slate-300'
                              }`}
                            />
                            <span>{cp.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* "Why Does It Behave Like This?" Viva Bank (#22) */}
              {drawerTab === 'viva' && (
                <div className="space-y-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                    &ldquo;Why Does It Behave Like This?&rdquo; Lab Viva Bank
                  </div>

                  {topic.vivaCards.map((card) => {
                    const revealed = !!revealedViva[card.id];
                    return (
                      <div
                        key={card.id}
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <HelpCircle className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                          <p className="text-xs font-semibold text-[#0F172A] leading-relaxed">
                            {card.question}
                          </p>
                        </div>

                        <div className="text-[11px] text-[#64748B] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5">
                          <span className="font-medium text-rose-700">Common Trap:</span> {card.trapAnswer}
                        </div>

                        <AnimatePresence mode="wait">
                          {revealed ? (
                            <motion.div
                              key="answer"
                              initial={{ opacity: 0, rotateX: -12 }}
                              animate={{ opacity: 1, rotateX: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              className="text-xs text-[#0F172A] bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5 leading-relaxed"
                            >
                              <span className="font-semibold text-[#059669]">Viva Intuition:</span>{' '}
                              {card.intuitionAnswer}
                            </motion.div>
                          ) : (
                            <button
                              key="reveal-btn"
                              onClick={() =>
                                setRevealedViva((prev) => ({ ...prev, [card.id]: true }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669] hover:text-emerald-700"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Flip Card for Visual Intuition
                            </button>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
