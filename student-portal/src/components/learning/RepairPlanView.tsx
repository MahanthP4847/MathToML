'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { buildRepairPlan } from '@/lib/learning/repairPlan';
import { RepairUnit } from '@/types/portal';

export function RepairPlanView() {
  const {
    state,
    selectTopic,
    pushReturnContext,
    toggleRepairUnitComplete,
    dismissRepairUnit,
  } = usePortal();

  const [showAllUnits, setShowAllUnits] = useState(false);

  const topic = useMemo(() => getTopicById(state.selectedTopicId), [state.selectedTopicId]);
  const profile = state.capabilityProfiles[topic.id];
  const plan = useMemo(() => buildRepairPlan(topic.id, profile), [profile, topic.id]);

  const completedIds = useMemo(
    () => new Set(state.completedRepairUnits[topic.id] ?? []),
    [state.completedRepairUnits, topic.id]
  );
  const dismissedIds = useMemo(
    () => new Set(state.dismissedRepairUnits[topic.id] ?? []),
    [state.dismissedRepairUnits, topic.id]
  );

  const visibleUnits = (showAllUnits ? plan.allUnits : plan.prioritizedUnits).filter(
    (unit) => !dismissedIds.has(unit.id)
  );

  const handleLaunchUnit = (unit: RepairUnit) => {
    if (unit.prerequisiteTopicId && unit.prerequisiteTopicId !== topic.id) {
      pushReturnContext({
        topicId: topic.id,
        stage: 'plan',
        label: `${topic.shortTitle} Repair Plan`,
      });
      selectTopic(unit.prerequisiteTopicId, 'studio', unit.tab);
      return;
    }
    selectTopic(topic.id, 'studio', unit.tab);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-6">
      <section className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => selectTopic(topic.id, 'studio', 'understand')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to {topic.shortTitle} Workspace</span>
          </button>

          <span
            data-testid="repair-plan-badge"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              plan.isPersonalized
                ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                : 'bg-slate-100 text-[#475569] border-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            {plan.isPersonalized ? 'Personalized from Quick Check' : 'Default Path (Not Personalized)'}
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B132B]">
            {topic.title} — Suggested Repair Plan
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{plan.summaryText}</p>
        </div>

        {!plan.isPersonalized && (
          <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#1E3A8A]">
              Want this list tailored to your exact gaps? Take the optional 5-minute Quick Check.
            </span>
            <button
              type="button"
              onClick={() => selectTopic(topic.id, 'quiz1')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Take 5-Min Quick Check</span>
            </button>
          </div>
        )}
      </section>

      {/* Ordered Repair Steps */}
      <section aria-labelledby="repair-steps-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="repair-steps-heading" className="text-sm font-semibold text-[#0B132B]">
            Prioritized Next Steps ({visibleUnits.length})
          </h2>
          {plan.allUnits.length > plan.prioritizedUnits.length && (
            <button
              type="button"
              onClick={() => setShowAllUnits((prev) => !prev)}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {showAllUnits ? 'Show top 3 only' : `Show all ${plan.allUnits.length} units`}
            </button>
          )}
        </div>

        {visibleUnits.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0B132B]">
              All suggested items are dismissed or completed.
            </p>
            <button
              type="button"
              onClick={() => selectTopic(topic.id, 'studio', 'understand')}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B132B] text-white text-xs font-semibold cursor-pointer"
            >
              <span>Explore All Studio Material</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <ol className="space-y-3">
            {visibleUnits.map((unit, idx) => {
              const isDone = completedIds.has(unit.id);
              return (
                <li
                  key={unit.id}
                  data-testid={`repair-unit-${idx}`}
                  className={`rounded-2xl bg-white border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isDone ? 'border-emerald-200 bg-emerald-50/30' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-[#334155]">
                        Step {idx + 1} · ~{unit.estimatedMinutes} min
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          unit.evidenceKind === 'incorrect'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : unit.evidenceKind === 'uncertain'
                            ? 'bg-slate-100 text-[#475569] border-slate-200'
                            : 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                        }`}
                      >
                        {unit.evidenceKind === 'incorrect'
                          ? 'Targeted refresher'
                          : unit.evidenceKind === 'uncertain'
                          ? 'Check briefly'
                          : 'Suggested'}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-[#0B132B]">{unit.title}</h3>
                    <p className="text-xs text-[#475569]">{unit.reason}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleRepairUnitComplete(topic.id, unit.id)}
                      aria-pressed={isDone}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                        isDone
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isDone ? 'Reviewed' : 'Mark reviewed'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`launch-repair-unit-${idx}`}
                      onClick={() => handleLaunchUnit(unit)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      aria-label={`Dismiss ${unit.title}`}
                      onClick={() => dismissRepairUnit(topic.id, unit.id)}
                      className="min-h-[40px] p-2 rounded-xl border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Already Checked Concepts */}
      {plan.alreadyCheckedConcepts.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Already Checked ({plan.alreadyCheckedConcepts.length}) — Review Anyway Anytime
          </h2>
          <div className="flex flex-wrap gap-2">
            {plan.alreadyCheckedConcepts.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"
              >
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                {tag}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => selectTopic(topic.id, 'studio', 'understand')}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] cursor-pointer"
        >
          <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          <span>Explore All Studio Material</span>
        </button>

        <button
          type="button"
          onClick={() => selectTopic(topic.id, 'quiz2')}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-semibold cursor-pointer"
        >
          <span>Ready for Independent Concept Check (Quiz 2) →</span>
        </button>
      </div>
    </div>
  );
}
