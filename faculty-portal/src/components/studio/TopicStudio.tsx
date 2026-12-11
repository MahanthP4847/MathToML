'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { getQuizForTopic, getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import { InteractiveSimulator } from '@/components/studio/InteractiveSimulator';
import { VivaDrawer } from '@/components/studio/VivaDrawer';

export function TopicStudio() {
  const {
    state,
    openTopicStudio,
    setActiveView,
    openDiagnostic,
    logLostSignal,
  } = usePortal();

  const [vivaOpen, setVivaOpen] = useState(false);
  const [lostToast, setLostToast] = useState<string | null>(null);
  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);

  const topic = useMemo(
    () => getTopicById(state.selectedTopicId),
    [state.selectedTopicId]
  );

  const mlTargets = useMemo(() => TOPIC_NODES.filter((n) => n.kind === 'ml-target'), []);
  const hasQuiz = !!getQuizForTopic(topic.id);
  const mastery = state.nodeMastery[topic.id];

  const topicLostCount = useMemo(
    () => state.lostSignals.filter((s) => s.topicId === topic.id).length,
    [state.lostSignals, topic.id]
  );

  const activePair = useMemo(
    () =>
      topic.mathCodePairs.find((p) => p.tokenId === activeTokenId) ?? topic.mathCodePairs[0],
    [topic.mathCodePairs, activeTokenId]
  );

  const handleLostClick = () => {
    const stepId = activePair?.tokenId ?? `${topic.id}-core`;
    const symbolLabel = activePair?.label ?? topic.shortTitle;
    logLostSignal(topic.id, stepId, symbolLabel);
    setLostToast(`Flagged "${symbolLabel}" anonymously to Faculty Heatmap`);
    window.setTimeout(() => setLostToast(null), 3200);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 pb-24 space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('dashboard')}
              className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#0F172A]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-mono text-[#64748B]">{topic.semesterTag}</span>
            {mastery === 'needs-refresh' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                <AlertTriangle className="w-3 h-3" />
                Needs Refresh
              </span>
            )}
            {mastery === 'solid' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                Solid
              </span>
            )}
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            {topic.title}
          </h1>
          <p className="text-xs text-[#64748B] max-w-2xl">{topic.summary}</p>
        </div>

        {/* Module Switcher + Diagnostic Launch */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-lg p-1 text-xs">
            {mlTargets.map((m) => (
              <button
                key={m.id}
                onClick={() => openTopicStudio(m.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  topic.id === m.id
                    ? 'bg-emerald-50 text-[#059669]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {m.shortTitle}
              </button>
            ))}
          </div>

          {hasQuiz && (
            <button
              onClick={() => openDiagnostic(topic.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              5-Min Quick Check
            </button>
          )}
        </div>
      </div>

      {/* Prerequisite Strip (Clickable Breadcrumbs for ML Targets) */}
      {topic.prerequisites.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-medium text-[#64748B]">Built on Sem 1/2 Foundations:</span>
            {topic.prerequisites.map((preId) => {
              const pre = getTopicById(preId);
              const preStatus = state.nodeMastery[preId];
              return (
                <button
                  key={preId}
                  onClick={() => openTopicStudio(preId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                    preStatus === 'needs-refresh'
                      ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                      : preStatus === 'solid'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-emerald-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      preStatus === 'needs-refresh'
                        ? 'bg-amber-500'
                        : preStatus === 'solid'
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  {pre.shortTitle}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#64748B]">
            Click any foundation pill to review or re-verify it
          </span>
        </div>
      )}

      {/* Color-Matched Math-to-Code X-Ray */}
      <MathCodeXRay
        topic={topic}
        activeTokenId={activePair?.tokenId ?? null}
        onSelectTokenId={(id) => setActiveTokenId(id)}
      />

      {/* Live "What If" Slider & Tensor/Matrix Shape Visualizer */}
      <InteractiveSimulator topic={topic} />

      {/* Floating Bottom Bar: Anonymous "I'm Lost Here" + "Concept & Viva Prep" */}
      <div className="fixed bottom-5 right-6 z-30 flex flex-col items-end gap-2">
        {lostToast && (
          <div className="bg-[#0F172A] text-white text-xs px-3 py-2 rounded-lg border border-slate-700">
            {lostToast}
          </div>
        )}

        <div className="bg-white/95 backdrop-blur-sm border border-[#E2E8F0] rounded-full px-2.5 py-1.5 flex items-center gap-2">
          <button
            onClick={handleLostClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-medium transition-colors"
          >
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>I&apos;m Lost Here</span>
            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-white border border-amber-200 tabular-nums">
              {topicLostCount}
            </span>
          </button>

          <button
            onClick={() => setVivaOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Concept & Viva Prep</span>
          </button>
        </div>
      </div>

      {/* Slide-over Viva & Quick Re-check Drawer */}
      <VivaDrawer open={vivaOpen} onClose={() => setVivaOpen(false)} topic={topic} />
    </div>
  );
}
