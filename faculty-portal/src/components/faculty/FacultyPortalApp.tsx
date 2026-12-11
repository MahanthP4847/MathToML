'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Command } from 'cmdk';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Flag,
  Flame,
  GraduationCap,
  Link2,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { FACULTY_MAPPINGS, SEEDED_LOST_SIGNALS } from '@/data/facultyMappings';
import { getTopicById } from '@/data/curriculum';
import { MathText } from '@/components/MathText';
import { KineticWordHero } from '@/components/KineticWordHero';
import { EditorialCursor } from '@/components/EditorialCursor';
import { FacultyMappingRow, LostSignalEvent } from '@/types/portal';

const FACULTY_STORAGE_KEY = 'math_to_ml_faculty_state_v1';
const STUDENT_PORTAL_URL = process.env.NEXT_PUBLIC_STUDENT_URL || 'http://localhost:3000';

type CategoryFilter = 'All' | FacultyMappingRow['category'];

interface FacultyPersistedState {
  signals: LostSignalEvent[];
  addressedKeys: string[];
}

export function FacultyPortalApp() {
  const [signals, setSignals] = useState<LostSignalEvent[]>(SEEDED_LOST_SIGNALS);
  const [addressedKeys, setAddressedKeys] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [expandedRowId, setExpandedRowId] = useState<string>(FACULTY_MAPPINGS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  // Defer localStorage + ?sync= URL hydration to useEffect for zero SSR mismatch
  useEffect(() => {
    let loadedSignals = SEEDED_LOST_SIGNALS;
    let loadedAddressed: string[] = [];

    try {
      const raw = window.localStorage.getItem(FACULTY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FacultyPersistedState>;
        if (Array.isArray(parsed.signals) && parsed.signals.length > 0) {
          loadedSignals = parsed.signals;
        }
        if (Array.isArray(parsed.addressedKeys)) {
          loadedAddressed = parsed.addressedKeys;
        }
      }

      // Merge incoming ?sync= signals sent from Student Portal (:3000)
      const params = new URLSearchParams(window.location.search);
      const syncRaw = params.get('sync');
      if (syncRaw) {
        const incoming = JSON.parse(decodeURIComponent(syncRaw)) as LostSignalEvent[];
        if (Array.isArray(incoming) && incoming.length > 0) {
          const existingIds = new Set(loadedSignals.map((s) => s.id));
          const merged = [
            ...loadedSignals,
            ...incoming.filter((s) => s && s.id && !existingIds.has(s.id)),
          ];
          loadedSignals = merged;
        }
        // Clean URL param without page reload
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // Fall back to baseline seed
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignals(loadedSignals);
    setAddressedKeys(loadedAddressed);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: FacultyPersistedState = { signals, addressedKeys };
      window.localStorage.setItem(FACULTY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [signals, addressedKeys, hydrated]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FACULTY_MAPPINGS.filter((row) => {
      if (category !== 'All' && row.category !== category) return false;
      if (!q) return true;
      return (
        row.sem1Term.toLowerCase().includes(q) ||
        row.mlTerm.toLowerCase().includes(q) ||
        row.plainBridge.toLowerCase().includes(q) ||
        row.classroomExample.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const confusionClusters = useMemo(() => {
    const map = new Map<
      string,
      { key: string; topicId: string; stepId: string; symbol: string; count: number }
    >();
    signals.forEach((sig) => {
      const key = `${sig.topicId}::${sig.stepId}`;
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(key, {
          key,
          topicId: sig.topicId,
          stepId: sig.stepId,
          symbol: sig.symbol,
          count: 1,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [signals]);

  const maxSignals = confusionClusters[0]?.count ?? 1;

  const handleCopy = (id: string, text: string) => {
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      // Ignore headless clipboard restrictions
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const toggleAddressed = (key: string) => {
    setAddressedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleReset = () => {
    setSignals(SEEDED_LOST_SIGNALS);
    setAddressedKeys([]);
  };

  return (
    <div className="min-h-screen bg-[#F4FAF7] text-[#06281E] flex flex-col">
      <EditorialCursor accentColor="#059669" />
      {/* Crisp Minimal Top Header */}
      <header className="sticky top-0 z-20 h-14 bg-[#F4FAF7]/90 backdrop-blur-md border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs whitespace-nowrap min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#047857] text-white flex items-center justify-center text-[11px] font-mono font-semibold shrink-0">
            M²
          </div>
          <span className="font-semibold text-[#06281E] shrink-0">MATH to ML 🔺️</span>
          <span className="text-[#94A3B8]">/</span>
          <span className="font-mono text-[11px] text-[#047857] bg-[#ECFDF5] border border-emerald-200 px-2.5 py-0.5 rounded-full truncate">
            Faculty Portal (:3001)
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setPaletteOpen(true)}
            className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-emerald-300 text-[11px] text-[#475569] whitespace-nowrap transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-[#64748B]" />
            <span>Search bridges &amp; hotspots</span>
            <kbd className="font-mono text-[10px] bg-[#F4FAF7] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
              ⌘K
            </kbd>
          </button>

          <a
            href={STUDENT_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 hover:bg-[#059669] hover:text-white text-[11px] font-medium text-[#047857] whitespace-nowrap transition-colors"
          >
            <span>Student Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </header>

      <main className="max-w-[1360px] w-full mx-auto px-6 py-6 space-y-6">
        {/* Kinetic Word-Morph Editorial Hero */}
        <KineticWordHero
          indexTag="00 / FACULTY"
          eyebrow="RVCE Cross-Subject Alignment • Lecture Telemetry"
          prefix="Align Math & AI"
          words={['Terminology.', 'Intuition.', 'Lectures.', 'Outcomes.']}
          tags={['Notation Bridges', 'Classroom Examples', 'Confusion Heatmap']}
          marqueeItems={[
            'df/dx → ∇w L(w)',
            'df/du · du/dx → Backpropagation',
            'A^T B → X.T @ err',
            'Av = λv → PCA Covariance Σv = λv',
            'proj_u(x) → Embedding Z = X_c @ V_k',
            'Live Student Doubt Telemetry',
          ]}
          subtitle="Slightly different faculty alignment studio — bridging Sem 1/2 engineering math with Sem 3+ AI/ML notation and tracking live lecture doubt hotspots."
          actions={
            <>
              <a
                href={STUDENT_PORTAL_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#06281E] hover:bg-[#059669] text-white text-xs font-medium transition-colors"
              >
                Open Student Portal <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-medium text-[#064E3B] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Telemetry
              </button>
            </>
          }
        />

        {/* Oversized Editorial Metric Blocks (Stitch 01..04 Format) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.32 }}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">01 / Bridges</span>
              <Link2 className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              +{FACULTY_MAPPINGS.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Aligned Math ↔ ML Bridges
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">02 / Live Pulses</span>
              <Activity className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              {signals.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Synced from &ldquo;I&apos;m Lost Here&rdquo; clicks
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">03 / Lecture</span>
              <CheckCircle2 className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              {addressedKeys.length} / {confusionClusters.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Addressed in Lecture
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">04 / Research</span>
              <BarChart3 className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#047857] tabular-nums">
              81.5%
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Masking Score Gap research stat
            </div>
          </div>
        </motion.div>

        {/* Live Class Confusion Heatmap (Stitch RANK #01 Cards) */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.34, delay: 0.04 }}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#047857] font-semibold">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                Real-Time Telemetry
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#06281E] mt-0.5">
                Live Class Confusion Heatmap
              </h2>
            </div>
            <span className="text-xs text-[#475569] tabular-nums">
              Synced from Student &ldquo;I&apos;m Lost Here&rdquo; clicks • {confusionClusters.length} active clusters
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {confusionClusters.map((cluster, idx) => {
              const topic = getTopicById(cluster.topicId);
              const pct = Math.round((cluster.count / maxSignals) * 100);
              const isAddressed = addressedKeys.includes(cluster.key);

              return (
                <article
                  key={cluster.key}
                  className={`rounded-xl border p-5 flex flex-col justify-between space-y-4 card-stitch ${
                    isAddressed
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-[#E2E8F0] bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] block">
                          RANK #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-base font-semibold text-[#06281E] truncate mt-0.5">
                          {topic.shortTitle}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#784b00] bg-[#ffddb8] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap shrink-0">
                        <Flag className="w-3 h-3" />
                        {cluster.count} {cluster.count === 1 ? 'flag' : 'flags'}
                      </span>
                    </div>

                    <div className="bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg px-3 py-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] block mb-0.5">
                        Flagged Step
                      </span>
                      <code className="text-xs font-mono font-medium text-[#06281E] block truncate">
                        {cluster.symbol}
                      </code>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#475569]">
                        <span>Confusion Density</span>
                        <span className="font-mono font-semibold tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-2 w-full bg-[#F4FAF7] border border-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isAddressed ? 'bg-[#059669]' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => toggleAddressed(cluster.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                        isAddressed
                          ? 'bg-[#059669] border-[#059669] text-white'
                          : 'bg-[#ECFDF5] border-emerald-200 text-[#047857] hover:bg-emerald-100'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      {isAddressed ? 'Addressed ✓' : 'Mark Addressed'}
                    </button>

                    <a
                      href={STUDENT_PORTAL_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#06281E] hover:text-[#059669]"
                    >
                      Studio <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </motion.section>

        {/* Hover-Expandable Faculty Cross-Subject Starter Kit Accordion */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.36, delay: 0.06 }}
          className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
        >
          <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#059669]" />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Teacher Cross-Subject Starter Kit (Hover / Click to Expand)
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Shared terminology dictionary linking 1st-year engineering math symbols to 3rd-year AI/ML examples.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notation or term..."
                  className="w-[210px] pl-8 pr-3 py-1.5 text-xs bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#059669]"
                />
              </div>

              <div className="flex items-center gap-1 bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px]">
                {(['All', 'Calculus', 'Linear Algebra', 'Probability'] as const).map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`relative px-2.5 py-1 rounded-md font-medium transition-colors ${
                        active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="faculty-cat-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 bg-white border border-[#E2E8F0] rounded-md"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Accessible Keyboard-First Expandable Editorial Accordion Rows */}
          <div className="divide-y divide-[#E2E8F0]">
            {filteredRows.map((row, rowIdx) => {
              const isOpen = expandedRowId === row.id;
              const topic = getTopicById(row.topicId);

              return (
                <motion.div
                  layout
                  key={row.id}
                  className={`group transition-colors ${
                    isOpen ? 'bg-[#F4FAF7]' : 'bg-white hover:bg-[#F4FAF7]/70'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onMouseEnter={() => setExpandedRowId(row.id)}
                    onClick={() => setExpandedRowId(row.id)}
                    className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <span
                        aria-hidden="true"
                        className="font-mono text-xs text-[#64748B] tabular-nums pt-0.5 shrink-0"
                      >
                        {String(rowIdx + 1).padStart(2, '0')}
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-w-0 items-center">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-[#475569]">
                              {row.category}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-[#06281E] truncate">
                              1st-Year: {row.sem1Term}
                            </span>
                          </div>
                          <div className="text-xs text-[#475569] overflow-x-auto py-0.5">
                            <MathText latex={row.sem1Latex} />
                          </div>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-[#047857]">→ AI/ML</span>
                            <span className="text-xs sm:text-sm font-semibold text-[#047857] truncate">
                              3rd-Year ML: {row.mlTerm}
                            </span>
                          </div>
                          <div className="text-xs text-[#06281E] overflow-x-auto py-0.5">
                            <MathText latex={row.mlLatex} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                        isOpen
                          ? 'bg-[#06281E] border-[#06281E] text-white rotate-180'
                          : 'bg-white border-[#E2E8F0] text-[#64748B] group-hover:border-[#06281E] group-hover:text-[#06281E]'
                      }`}
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden px-5 pb-4"
                      >
                        <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          <div className="lg:col-span-6 space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#475569]">
                              <BookOpen className="w-3 h-3 text-[#059669]" />
                              Plain-English Bridge
                            </div>
                            <p className="text-xs text-[#06281E] leading-relaxed">
                              {row.plainBridge}
                            </p>
                          </div>

                          <div className="lg:col-span-6 space-y-2 bg-white border border-[#E2E8F0] rounded-xl p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#047857]">
                                <Sparkles className="w-3 h-3" />
                                Classroom Board Example • {topic.shortTitle}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    row.id,
                                    `${row.sem1Term} -> ${row.mlTerm}\nExample: ${row.classroomExample}`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#E2E8F0] bg-[#F4FAF7] hover:border-emerald-300 text-[10px] font-medium text-[#06281E]"
                              >
                                {copiedId === row.id ? (
                                  <span className="inline-flex items-center gap-1 text-[#047857]">
                                    <Check className="w-3 h-3" />
                                    Copied ✓
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1">
                                    <Copy className="w-3 h-3 text-[#64748B]" />
                                    Copy Example
                                  </span>
                                )}
                              </button>
                            </div>
                            <p className="text-xs text-[#475569] leading-relaxed">
                              {row.classroomExample}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}

            {filteredRows.length === 0 && (
              <div className="py-10 text-center text-xs text-[#64748B]">
                No matching terminology bridges found for &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </motion.section>

        {/* Editorial Green Studio Footer */}
        <footer className="rounded-2xl bg-[#06281E] text-white px-6 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-[0.14em] text-emerald-300">
              MATH to ML 🔺️ • Faculty Alignment Studio
            </div>
            <div className="text-xs text-emerald-100/80">
              RV College of Engineering • Dept. of CSE (AI & ML) • Dr. K. Viswavardhan Reddy & Team
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              handleCopy(
                'footer-url',
                typeof window !== 'undefined' ? window.location.href : 'http://localhost:3001'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#059669] hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
          >
            {copiedId === 'footer-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId === 'footer-url' ? 'Link Copied ✓' : 'Copy Faculty URL'}
          </button>
        </footer>
      </main>

      {/* Cmd+K Palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-slate-900/25 backdrop-blur-[2px]"
          onClick={() => {
            setPaletteOpen(false);
            setPaletteQuery('');
          }}
        >
          <div
            className="w-full max-w-xl rounded-xl bg-white border border-[#E2E8F0] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <Command label="Faculty Command Palette" className="w-full">
              <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#E2E8F0]">
                <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                <Command.Input
                  autoFocus
                  value={paletteQuery}
                  onValueChange={setPaletteQuery}
                  placeholder="Jump to Sem 1 -> ML terminology bridge or open Student Portal..."
                  className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                />
              </div>
              <Command.List className="max-h-[320px] overflow-y-auto p-2 space-y-1">
                <Command.Empty className="py-6 text-center text-xs text-[#64748B]">
                  No matches found.
                </Command.Empty>
                <Command.Item
                  onSelect={() => {
                    setPaletteOpen(false);
                    window.open(STUDENT_PORTAL_URL, '_blank', 'noopener,noreferrer');
                  }}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                >
                  <span>Open Student Learning Portal (:3000) ↗</span>
                  <span className="text-[10px] text-[#64748B]">External</span>
                </Command.Item>
                {FACULTY_MAPPINGS.map((row) => (
                  <Command.Item
                    key={row.id}
                    value={`${row.sem1Term} ${row.mlTerm} ${row.category}`}
                    onSelect={() => {
                      setExpandedRowId(row.id);
                      setPaletteOpen(false);
                      setPaletteQuery('');
                    }}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                  >
                    <span className="truncate">
                      {row.sem1Term} → <strong>{row.mlTerm}</strong>
                    </span>
                    <span className="text-[10px] text-[#64748B] ml-2">{row.category}</span>
                  </Command.Item>
                ))}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </div>
  );
}
