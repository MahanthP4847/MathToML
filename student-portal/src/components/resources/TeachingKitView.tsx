'use client';

import React, { useMemo } from 'react';
import { ArrowLeft, BookOpen, GraduationCap, Printer } from 'lucide-react';
import { FACULTY_MAPPINGS } from '@/data/facultyMappings';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { getDirectPrerequisiteEdges } from '@/lib/learning/graph';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { TopicId } from '@/types/portal';

export function TeachingKitView() {
  const { state, selectTopic, openExploreSection } = usePortal();
  const topic = useMemo(() => getTopicById(state.selectedTopicId), [state.selectedTopicId]);

  const mappings = useMemo(() => {
    const direct = FACULTY_MAPPINGS.filter((m) => m.topicId === topic.id);
    return direct.length > 0 ? direct : FACULTY_MAPPINGS.slice(0, 3);
  }, [topic.id]);

  const prereqEdges = useMemo(() => getDirectPrerequisiteEdges(topic.id), [topic.id]);
  const sampleChecks = useMemo(() => getQuiz1Questions(topic.id).slice(0, 3), [topic.id]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={() => openExploreSection('resources')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Resources</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-[#475569] flex items-center gap-2">
            <span>Topic handout:</span>
            <select
              aria-label="Select teaching kit topic"
              value={topic.id}
              onChange={(e) => selectTopic(e.target.value as TopicId, 'teaching-kit')}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A]"
            >
              {TOPIC_NODES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Handout</span>
          </button>
        </div>
      </div>

      <article
        data-testid="teaching-kit-handout"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 space-y-6"
      >
        <header className="space-y-2 border-b border-[#E2E8F0] pb-4">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            Teacher Cross-Subject Starter Kit · Read-Only Reference
          </div>
          <h1 className="text-2xl font-semibold text-[#0B132B]">{topic.title}</h1>
          <p className="text-xs text-[#475569]">
            One-page instructional bridge connecting foundational mathematics terminology to {topic.shortTitle}. Read-only shared content — contains no individual student records or analytics.
          </p>
        </header>

        {/* Prerequisite Dependency Map */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-[#0B132B]">1. Prerequisite Dependency Map</h2>
          {prereqEdges.length === 0 ? (
            <p className="text-xs text-[#475569]">
              Foundational math unit — review how it feeds forward into ML target algorithms.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs text-[#334155]">
              {prereqEdges.map((edge) => (
                <li key={edge.prerequisiteId} className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5">
                  <strong>{getTopicById(edge.prerequisiteId).title} → {topic.shortTitle}:</strong> {edge.why}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Cross-Subject Notation & Terminology Bridge */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold text-[#0B132B]">
            2. Cross-Subject Terminology Bridge (Foundational Math ↔ ML)
          </h2>
          <div className="space-y-3">
            {mappings.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0B132B]">
                    {row.sem1Term} ↔ {row.mlTerm}
                  </span>
                  <span className="text-[10px] font-mono bg-white border border-[#E2E8F0] px-2 py-0.5 rounded-full text-[#475569]">
                    {row.category}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2 overflow-x-auto">
                    <div className="text-[10px] text-[#64748B] mb-1">Foundational Math Notation</div>
                    <MathText latex={row.sem1Latex} />
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2 overflow-x-auto">
                    <div className="text-[10px] text-[#64748B] mb-1">ML Notation</div>
                    <MathText latex={row.mlLatex} />
                  </div>
                </div>
                <p className="text-[#334155]">{row.plainBridge}</p>
                <div className="text-[11px] text-[#1E3A8A] bg-blue-50/70 border border-blue-200 rounded-lg px-3 py-1.5">
                  <strong>Classroom prompt: </strong>
                  {row.classroomExample}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Common Misconceptions */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-[#0B132B]">3. Common Student Misconceptions</h2>
          <ul className="space-y-2 text-xs">
            {topic.vivaCards.map((card) => (
              <li key={card.id} className="rounded-xl border border-[#E2E8F0] p-3 space-y-1">
                <div className="font-semibold text-[#0B132B]">{card.question}</div>
                <div className="text-amber-900">
                  <strong>Common misconception:</strong> {card.trapAnswer}
                </div>
                <div className="text-emerald-900">
                  <strong>Clarification:</strong> {card.intuitionAnswer}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* 3 Sample Check Questions with Answers */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-[#0B132B]">
            4. Quick In-Class Check Questions &amp; Answer Key
          </h2>
          <ol className="space-y-2.5 text-xs list-decimal pl-5">
            {sampleChecks.map((q) => (
              <li key={q.id} className="space-y-1 text-[#334155]">
                <div className="font-medium text-[#0B132B]">{q.prompt}</div>
                <div className="text-emerald-800">
                  <strong>Answer:</strong> {q.options[q.correctIndex]} — {q.explanation}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <footer className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
          <button
            type="button"
            onClick={() => selectTopic(topic.id, 'studio', 'code')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Interactive Math-to-Code Studio for {topic.shortTitle} →</span>
          </button>
        </footer>
      </article>
    </div>
  );
}
