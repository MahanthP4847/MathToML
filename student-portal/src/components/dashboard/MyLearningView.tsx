'use client';

import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';

export function MyLearningView() {
  const { state, selectTopic, setActiveStage } = usePortal();

  const checkedTopics = TOPIC_NODES.filter((t) => Boolean(state.capabilityProfiles[t.id]));
  const passedTopics = TOPIC_NODES.filter((t) => state.masteryResults[t.id]?.passed === true);
  const weakTopics = TOPIC_NODES.filter((t) => {
    const profile = state.capabilityProfiles[t.id];
    const passed = state.masteryResults[t.id]?.passed === true;
    return !passed && profile && profile.weakConcepts.length > 0;
  });

  const hasAnyRecord =
    checkedTopics.length > 0 || passedTopics.length > 0 || state.visitedTopics.length > 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
          <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
          My Learning
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
          Your plans, visited topics, and check history
        </h1>
        <p className="text-xs sm:text-sm text-[#475569]">
          Resume any repair plan or review past independent concept checks. Records belong only to your active session ({state.session?.studentId}).
        </p>
      </div>

      {!hasAnyRecord ? (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#0B132B]">No learning activity recorded yet</p>
          <p className="text-xs text-[#475569] max-w-md mx-auto">
            Explore a topic, take an optional 5-minute Quick Check, or jump straight into the Gradient Descent Studio.
          </p>
          <button
            type="button"
            onClick={() => setActiveStage('topics')}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <span>Explore Topics</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Topics with Active Repair Gaps */}
          {weakTopics.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>Active Repair Plans ({weakTopics.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {weakTopics.map((topic) => {
                  const profile = state.capabilityProfiles[topic.id];
                  return (
                    <div
                      key={topic.id}
                      className="rounded-2xl bg-white border border-amber-200 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#0B132B]">{topic.title}</div>
                          <div className="text-[11px] text-[#475569]">
                            Quick Check: {profile.score}/{profile.total} · {profile.weakConcepts.length} concept(s) to refresh
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectTopic(topic.id, 'plan')}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                        >
                          Open Plan
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.weakConcepts.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recently Visited Topics */}
          {state.visitedTopics.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Recently Visited Topics</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.visitedTopics.map((id) => {
                  const topic = getTopicById(id);
                  const passed = state.masteryResults[id]?.passed === true;
                  return (
                    <div
                      key={id}
                      className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0B132B] truncate">
                          {topic.title}
                        </div>
                        <div className="text-[11px] text-[#475569]">
                          {passed ? 'Concept check passed' : 'In progress'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectTopic(id, 'studio')}
                        className="min-h-[36px] px-3 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-medium text-[#0F172A] cursor-pointer shrink-0"
                      >
                        Resume
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Completed Concept Checks (Quiz 2) */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#0B132B] flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Independent Concept Check History</span>
            </h2>
            {Object.keys(state.masteryResults).length === 0 ? (
              <p className="text-xs text-[#475569]">
                No independent concept checks (Quiz 2) completed yet.
              </p>
            ) : (
              <div className="space-y-2">
                {Object.values(state.masteryResults).map((res) => {
                  const topic = getTopicById(res.topicId);
                  return (
                    <div
                      key={res.attemptId ?? `${res.topicId}-${res.completedAt}`}
                      className="rounded-xl bg-white border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#0B132B]">{topic.title}</span>
                          {res.passed ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Concept check passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              <Target className="w-3 h-3" aria-hidden="true" />
                              Needs review
                            </span>
                          )}
                          {res.isRepeat && (
                            <span className="text-[10px] font-mono text-[#64748B]">
                              Attempt #{res.attemptNumber} (Repeat)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#475569]">
                          Score: {res.score}/{res.total} ({res.percentage}%)
                          {res.deltaVsQuiz1 !== null && (
                            <span>
                              {' '}
                              · Difference vs Quick Check: {res.deltaVsQuiz1 >= 0 ? '+' : ''}
                              {res.deltaVsQuiz1} pp
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectTopic(res.topicId, 'quiz2')}
                        className="min-h-[36px] px-3 py-1 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:border-[#2563EB] cursor-pointer"
                      >
                        View Result
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
