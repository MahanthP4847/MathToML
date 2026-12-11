'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Flame,
  Layers,
  PlayCircle,
  Printer,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { MathFamilyTree } from '@/components/dashboard/MathFamilyTree';
import { AudioRecapPlayer } from '@/components/dashboard/AudioRecapPlayer';
import { RealLifeHooks } from '@/components/dashboard/RealLifeHooks';

type Tier3Tab = 'hooks' | 'videos' | 'cheatsheets';

export function StudentDashboard() {
  const {
    state,
    readinessScore,
    activeGapNodes,
    recommendedTopic,
    openTopicStudio,
    openDiagnostic,
  } = usePortal();

  const [tier3Tab, setTier3Tab] = useState<Tier3Tab>('hooks');
  const [cheatTopicId, setCheatTopicId] = useState<string>('gradient-descent');

  const mlTargets = useMemo(() => TOPIC_NODES.filter((n) => n.kind === 'ml-target'), []);
  const cheatTopic = useMemo(
    () => mlTargets.find((t) => t.id === cheatTopicId) ?? mlTargets[0],
    [mlTargets, cheatTopicId]
  );

  // Build clean SVG sparkline polyline points
  const sparkPoints = useMemo(() => {
    const pts = state.readinessHistory.length >= 2 ? state.readinessHistory : [35, readinessScore];
    return pts
      .map((val, idx) => {
        const x = (idx / (pts.length - 1)) * 92 + 4;
        const y = 28 - (Math.min(100, Math.max(0, val)) / 100) * 22;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [state.readinessHistory, readinessScore]);

  const allVideos = useMemo(
    () =>
      mlTargets.flatMap((t) =>
        t.videoCards.map((v) => ({
          ...v,
          topicTitle: t.shortTitle,
          topicId: t.id,
          prereqLabels: t.prerequisites.map((id) => getTopicById(id).shortTitle),
        }))
      ),
    [mlTargets]
  );

  const toSeconds = (mmss: string) => {
    const [m, s] = mmss.split(':').map(Number);
    return (Number.isFinite(m) ? m * 60 : 0) + (Number.isFinite(s) ? s : 0);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Student Learning Pulse
          </h1>
          <p className="text-xs text-[#64748B]">
            Assess prerequisites before lecture, trace forgotten math nodes, and bridge equations directly to NumPy.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => openDiagnostic(recommendedTopic.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            5-Min Quick Check: {recommendedTopic.shortTitle}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* TIER 1: PULSE ROW (4 KPI CARDS)                                     */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Readiness Score + Sparkline */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#059669]" />
              Math Readiness Score
            </div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {readinessScore}%
            </div>
            <div className="mt-0.5 text-[11px] text-[#64748B]">
              Across 7 foundational prerequisites
            </div>
          </div>
          <svg viewBox="0 0 100 32" className="w-24 h-10 shrink-0">
            <polyline
              fill="none"
              stroke="#059669"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        </div>

        {/* Card 2: Active Knowledge Gaps */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#64748B]">Active Knowledge Gaps</span>
            {activeGapNodes.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3 h-3" />
                Needs Refresh
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                Zero Gaps
              </span>
            )}
          </div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {activeGapNodes.length}
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748B] truncate">
            {activeGapNodes.length > 0
              ? `Next up: ${activeGapNodes[0].shortTitle}`
              : 'All assessed foundations solid'}
          </div>
        </div>

        {/* Card 3: 5-Min Quick Check Streak */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#64748B]">5-Min Quick Check</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-[#059669] tabular-nums">
              <Flame className="w-3 h-3" />
              {state.streakDays}d streak
            </span>
          </div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {state.completedDiagnostics.length}/3{' '}
            <span className="text-xs font-normal text-[#64748B]">checked</span>
          </div>
          <button
            onClick={() => openDiagnostic('gradient-descent')}
            className="mt-1 text-left text-[11px] font-medium text-[#059669] hover:underline"
          >
            Run Gradient Descent Check →
          </button>
        </div>

        {/* Card 4: Recommended Next Topic */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#64748B]">Recommended Next</span>
            <span className="text-[10px] font-mono text-[#64748B]">
              {recommendedTopic.depth === 'full' ? 'Full X-Ray' : 'Preview'}
            </span>
          </div>
          <div className="mt-1 text-base font-semibold text-[#0F172A] truncate">
            {recommendedTopic.title}
          </div>
          <button
            onClick={() => openTopicStudio(recommendedTopic.id)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:text-emerald-700"
          >
            Open Interactive Studio <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* TIER 2: ANALYTICAL & NAVIGATION CORE (8 + 4 SPLIT)                  */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 8 Cols: Interactive Math Family Tree */}
        <div className="lg:col-span-8">
          <MathFamilyTree />
        </div>

        {/* Right 4 Cols: Fix Only What You Forgot + 3-Min Commute Audio Recap */}
        <div className="lg:col-span-4 space-y-4">
          {/* Fix Only What You Forgot Checklist */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Fix Only What You Forgot
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Auto-populated from 5-min diagnostic misses
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                {activeGapNodes.length} open
              </span>
            </div>

            {activeGapNodes.length === 0 ? (
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <div className="font-medium">No active math gaps queued</div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    Take a 5-Min Quick Check to calibrate any unseen ML prerequisites.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
                {activeGapNodes.map((node) => (
                  <div
                    key={node.id}
                    className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A] truncate">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                        {node.ladder.simpleRule.title}
                      </div>
                    </div>
                    <button
                      onClick={() => openTopicStudio(node.id)}
                      className="shrink-0 px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] hover:border-emerald-300 text-[11px] font-medium text-[#059669] transition-colors"
                    >
                      2-Min Fix →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3-Minute Commute Audio Recap Mini-Player */}
          <AudioRecapPlayer />
        </div>
      </div>

      {/* =================================================================== */}
      {/* TIER 3: ACTION & REINFORCEMENT LAYER (12 COLUMNS)                   */}
      {/* =================================================================== */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Action & Reinforcement Layer
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Real-world intuition hooks, timestamped video cues, and 1-page visual cheat-sheets.
            </p>
          </div>

          {/* Sliding Pill Tabs (Framer Motion layoutId) */}
          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1 text-xs">
            {(
              [
                { id: 'hooks', label: 'Where Is This Used?' },
                { id: 'videos', label: 'Smart Video Helper Cards' },
                { id: 'cheatsheets', label: '1-Page Visual Cheat-Sheets' },
              ] as const
            ).map((tab) => {
              const active = tier3Tab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTier3Tab(tab.id)}
                  className={`relative px-3 py-1.5 rounded-md font-medium transition-colors ${
                    active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tier3-active-pill"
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

        {tier3Tab === 'hooks' && <RealLifeHooks />}

        {tier3Tab === 'videos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {allVideos.map((vid) => (
              <div
                key={vid.id}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#059669] font-medium">
                      {vid.topicTitle}
                    </span>
                    <span className="font-mono tabular-nums text-[#64748B]">{vid.duration}</span>
                  </div>
                  <h4 className="text-xs font-semibold text-[#0F172A] leading-snug">
                    {vid.title}
                  </h4>
                  <div className="text-[11px] text-[#64748B]">{vid.creator}</div>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {vid.prereqLabels.slice(0, 2).map((lbl) => (
                      <span
                        key={lbl}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#64748B]"
                      >
                        Prereq: {lbl}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1 pt-1">
                    {vid.timestamps.map((ts) => (
                      <a
                        key={ts.time}
                        href={`${vid.url}&t=${toSeconds(ts.time)}s`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-[11px] bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-md px-2 py-1 transition-colors"
                      >
                        <span className="font-mono text-[10px] text-[#059669] font-semibold tabular-nums">
                          {ts.time}
                        </span>
                        <span className="text-[#475569] truncate">{ts.label}</span>
                      </a>
                    ))}
                  </div>
                </div>

                <a
                  href={vid.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between text-xs font-medium text-[#059669] hover:text-emerald-700 pt-1"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <PlayCircle className="w-3.5 h-3.5" />
                    Watch Timestamped Guide
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        )}

        {tier3Tab === 'cheatsheets' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <Layers className="w-3.5 h-3.5 text-[#059669]" />
                <span>4-Step Learning Ladder (1-Page Visual Cheat-Sheet)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {mlTargets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCheatTopicId(t.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      cheatTopicId === t.id
                        ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                        : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.shortTitle}
                  </button>
                ))}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] print:hidden"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print 1-Page Sheet
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Step 1 */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#2563EB] font-semibold">
                  Step 1 • Simple Math Rule
                </div>
                <div className="text-xs font-semibold text-[#0F172A]">
                  {cheatTopic.ladder.simpleRule.title}
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 overflow-x-auto">
                  <MathText latex={cheatTopic.ladder.simpleRule.latex} displayMode />
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  {cheatTopic.ladder.simpleRule.summary}
                </p>
              </div>

              {/* Step 2 */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#059669] font-semibold">
                  Step 2 • Numerical Example
                </div>
                <div className="text-xs font-semibold text-[#0F172A]">
                  {cheatTopic.ladder.numericalExample.title}
                </div>
                <div className="text-[11px] font-mono text-[#475569] bg-white border border-[#E2E8F0] rounded px-2 py-1">
                  {cheatTopic.ladder.numericalExample.input}
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 overflow-x-auto">
                  <MathText latex={cheatTopic.ladder.numericalExample.calculationLatex} displayMode />
                </div>
                <p className="text-[11px] text-[#0F172A] font-medium">
                  {cheatTopic.ladder.numericalExample.output}
                </p>
              </div>

              {/* Step 3 */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#D97706] font-semibold">
                  Step 3 • Visual Intuition
                </div>
                <div className="text-xs font-semibold text-[#0F172A]">
                  {cheatTopic.ladder.visualIntuition.title}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {cheatTopic.ladder.visualIntuition.caption}
                </p>
                <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-2.5 text-[11px] text-amber-900">
                  {cheatTopic.ladder.visualIntuition.takeaway}
                </div>
              </div>

              {/* Step 4 */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-2">
                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#DB2777] font-semibold">
                    Step 4 • Real-World AI Use
                  </div>
                  <div className="text-xs font-semibold text-[#0F172A]">
                    {cheatTopic.ladder.realWorldAI.title}
                  </div>
                  <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#64748B]">
                    {cheatTopic.ladder.realWorldAI.domain}
                  </span>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    {cheatTopic.ladder.realWorldAI.summary}
                  </p>
                </div>
                <button
                  onClick={() => openTopicStudio(cheatTopic.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] hover:text-emerald-700 pt-2"
                >
                  Explore in Topic Studio <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
