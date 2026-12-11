'use client';

import React, { useState } from 'react';
import { ArrowRight, BookOpen, Calculator, Eye, Globe, Play, RotateCcw } from 'lucide-react';
import { TopicNode } from '@/types/portal';
import { MathText } from '@/components/MathText';

interface LearningLadderViewProps {
  topic: TopicNode;
  onJumpToTab?: (tab: 'math' | 'code' | 'experiment' | 'review') => void;
}

const STEPS = [
  { id: 'rule', number: 1, label: 'Simple Rule', icon: BookOpen },
  { id: 'example', number: 2, label: 'Numerical Example', icon: Calculator },
  { id: 'visual', number: 3, label: 'Visual Intuition', icon: Eye },
  { id: 'application', number: 4, label: 'ML Application', icon: Globe },
] as const;

type LadderStepId = (typeof STEPS)[number]['id'];

export function LearningLadderView({ topic, onJumpToTab }: LearningLadderViewProps) {
  const [activeStep, setActiveStep] = useState<LadderStepId>('rule');
  const [demoStepIdx, setDemoStepIdx] = useState(0);

  const demoFrames = [
    {
      title: '1. The ML Problem',
      body: `${topic.ladder.realWorldAI.title} (${topic.ladder.realWorldAI.domain}): ${topic.ladder.realWorldAI.summary}`,
    },
    {
      title: '2. Why Earlier Math Shows Up',
      body: `${topic.ladder.simpleRule.title}: ${topic.ladder.simpleRule.summary}`,
    },
    {
      title: '3. Concrete Numbers in Action',
      body: `Input: ${topic.ladder.numericalExample.input} -> Result: ${topic.ladder.numericalExample.output}`,
    },
    {
      title: '4. Takeaway for Code & Experiments',
      body: `${topic.ladder.visualIntuition.takeaway}`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* #20 Four-Step Learning Ladder */}
      <section
        aria-labelledby="ladder-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            Four-Step Learning Ladder
          </div>
          <h2 id="ladder-heading" className="text-base font-semibold text-[#0B132B]">
            Build intuition for {topic.title} at your own pace
          </h2>
          <p className="text-xs text-[#475569]">
            Jump directly to any stage below — you are never forced through steps you already understand.
          </p>
        </div>

        {/* Free-jump step selector */}
        <div
          role="tablist"
          aria-label="Learning ladder stages"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {STEPS.map((step) => {
            const Icon = step.icon;
            const selected = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`ladder-step-${step.id}`}
                onClick={() => setActiveStep(step.id)}
                className={`min-h-[48px] flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                    : 'bg-white border-[#E2E8F0] text-[#334155] hover:border-[#94A3B8]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono shrink-0 ${
                    selected ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-[#475569]'
                  }`}
                >
                  {step.number}
                </span>
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>

        {/* Stage Content Panel */}
        <div
          role="tabpanel"
          className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-5 space-y-3"
        >
          {activeStep === 'rule' && (
            <>
              <h3 className="text-sm font-semibold text-[#0B132B]">
                Step 1: {topic.ladder.simpleRule.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                {topic.ladder.simpleRule.summary}
              </p>
              <div className="rounded-xl bg-white border border-[#E2E8F0] px-4 py-3 overflow-x-auto">
                <MathText
                  latex={topic.ladder.simpleRule.latex}
                  displayMode
                  ariaLabel={`Core formula for ${topic.title}`}
                />
              </div>
            </>
          )}

          {activeStep === 'example' && (
            <>
              <h3 className="text-sm font-semibold text-[#0B132B]">
                Step 2: {topic.ladder.numericalExample.title}
              </h3>
              <div className="text-xs text-[#334155]">
                <strong className="text-[#0F172A]">Given: </strong>
                <code className="font-mono bg-white border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                  {topic.ladder.numericalExample.input}
                </code>
              </div>
              <div className="rounded-xl bg-white border border-[#E2E8F0] px-4 py-3 overflow-x-auto">
                <MathText latex={topic.ladder.numericalExample.calculationLatex} displayMode />
              </div>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 font-medium">
                Result: {topic.ladder.numericalExample.output}
              </div>
            </>
          )}

          {activeStep === 'visual' && (
            <>
              <h3 className="text-sm font-semibold text-[#0B132B]">
                Step 3: {topic.ladder.visualIntuition.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                {topic.ladder.visualIntuition.caption}
              </p>
              <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-[#1E3A8A]">
                <strong>Key intuition: </strong>
                {topic.ladder.visualIntuition.takeaway}
              </div>
              {onJumpToTab && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('experiment')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Try this in the Interactive Simulator</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          )}

          {activeStep === 'application' && (
            <>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800">
                {topic.ladder.realWorldAI.domain}
              </div>
              <h3 className="text-sm font-semibold text-[#0B132B]">
                Step 4: {topic.ladder.realWorldAI.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                {topic.ladder.realWorldAI.summary}
              </p>
              {onJumpToTab && (
                <button
                  type="button"
                  onClick={() => onJumpToTab('code')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  <span>See how this maps to NumPy / PyTorch code</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* #09 "Where is this used?" 3-minute guided walkthrough with step controls & full text */}
      <section
        aria-labelledby="where-used-heading"
        className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700">
              Where is this used? · ~3 min interactive walkthrough
            </div>
            <h2 id="where-used-heading" className="text-base font-semibold text-[#0B132B]">
              {topic.ladder.realWorldAI.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoStepIdx(0)}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8F0] text-xs text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setDemoStepIdx((prev) => (prev + 1 < demoFrames.length ? prev + 1 : 0))
              }
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Next Frame ({demoStepIdx + 1}/{demoFrames.length})</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5">
          <div className="text-xs font-semibold text-[#0B132B]">
            {demoFrames[demoStepIdx].title}
          </div>
          <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
            {demoFrames[demoStepIdx].body}
          </p>
        </div>

        <details className="text-xs text-[#475569]">
          <summary className="cursor-pointer font-medium text-[#1D4ED8] hover:underline">
            View full text transcript of all 4 frames
          </summary>
          <ol className="mt-2 space-y-1.5 list-decimal pl-5 text-[#334155]">
            {demoFrames.map((f) => (
              <li key={f.title}>
                <strong>{f.title}:</strong> {f.body}
              </li>
            ))}
          </ol>
        </details>
      </section>
    </div>
  );
}
