'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Flame, GraduationCap, Search } from 'lucide-react';
import { FACULTY_MAPPINGS } from '@/data/facultyMappings';
import { getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { FacultyMappingRow } from '@/types/portal';

type CategoryFilter = 'All' | FacultyMappingRow['category'];

export function FacultyStarterKit() {
  const { state, openTopicStudio } = usePortal();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');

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

  // Aggregate live "I'm Lost Here" signals from localStorage for the Class Confusion Heatmap
  const confusionClusters = useMemo(() => {
    const map = new Map<
      string,
      { topicId: string; stepId: string; symbol: string; count: number }
    >();
    state.lostSignals.forEach((sig) => {
      const key = `${sig.topicId}::${sig.stepId}`;
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(key, {
          topicId: sig.topicId,
          stepId: sig.stepId,
          symbol: sig.symbol,
          count: 1,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [state.lostSignals]);

  const maxSignals = confusionClusters[0]?.count ?? 1;

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#059669]">
            <GraduationCap className="w-3.5 h-3.5" />
            Faculty Cross-Subject Starter Kit
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A] mt-0.5">
            1st-Year Math ↔ 3rd-Year AI/ML Notation & Confusion Heatmap
          </h1>
          <p className="text-xs text-[#64748B]">
            Align engineering mathematics vocabulary with ML code notation and inspect live anonymous &ldquo;I&apos;m Lost Here&rdquo; lecture hotspots.
          </p>
        </div>

        <div className="text-[11px] text-[#64748B] bg-white border border-[#E2E8F0] rounded-lg px-3 py-1.5 tabular-nums">
          Total Anonymous Doubt Pulses: <strong className="text-[#0F172A]">{state.lostSignals.length}</strong>
        </div>
      </div>

      {/* Class Confusion Heatmap */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-600" />
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Live Class Confusion Heatmap
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Updated immediately whenever a student clicks &ldquo;I&apos;m Lost Here&rdquo; inside the Topic Studio.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {confusionClusters.map((cluster) => {
            const topic = getTopicById(cluster.topicId);
            const pct = Math.round((cluster.count / maxSignals) * 100);
            return (
              <div
                key={`${cluster.topicId}-${cluster.stepId}`}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#059669] truncate min-w-0">
                    {topic.shortTitle}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap shrink-0">
                    {cluster.count} {cluster.count === 1 ? 'flag' : 'flags'}
                  </span>
                </div>
                <div className="text-xs font-mono font-medium text-[#0F172A] truncate">
                  {cluster.symbol}
                </div>
                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <button
                  onClick={() => openTopicStudio(cluster.topicId)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] hover:text-[#059669]"
                >
                  Open Step in Studio <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Searchable Terminology Alignment Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notation, Sem 1 term, ML concept, or classroom example..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#059669]"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px]">
            {(['All', 'Calculus', 'Linear Algebra', 'Probability'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  category === cat
                    ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                <th className="py-2.5 px-4 w-[24%]">1st-Year Engineering Math</th>
                <th className="py-2.5 px-4 w-[24%]">3rd-Year AI/ML Equivalent</th>
                <th className="py-2.5 px-4 w-[26%]">Plain-English Bridge</th>
                <th className="py-2.5 px-4 w-[26%]">Classroom Example</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]/70 transition-colors align-top">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#0F172A]">{row.sem1Term}</div>
                    <div className="mt-1 py-1 text-[#475569] overflow-x-auto leading-normal">
                      <MathText latex={row.sem1Latex} />
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#059669]">{row.mlTerm}</div>
                    <div className="mt-1 py-1 text-[#0F172A] overflow-x-auto leading-normal">
                      <MathText latex={row.mlLatex} />
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#475569] leading-relaxed">
                    {row.plainBridge}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-[11px] text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2">
                      {row.classroomExample}
                    </div>
                    <button
                      onClick={() => openTopicStudio(row.topicId)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] hover:underline"
                    >
                      View in Studio <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-[#64748B]">
                    No matching notation mappings found for &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
