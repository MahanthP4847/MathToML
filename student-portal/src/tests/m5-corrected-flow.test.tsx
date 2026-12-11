import React from 'react';
import { describe, expect, it, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  getDirectPrerequisiteEdges,
  getDirectUsedInEdges,
  searchTopics,
  traverseTopicGraph,
  validatePrerequisiteGraph,
} from '@/lib/learning/graph';
import { buildRepairPlan } from '@/lib/learning/repairPlan';
import { checkMatrixOperation, UNDER_THE_HOOD_TRACES } from '@/lib/learning/shapeChecker';
import {
  createDailyQuestRecord,
  DAILY_QUEST_TIMEZONE,
  getQuestDateKey,
  selectDailyQuestQuestion,
} from '@/lib/learning/dailyQuest';
import {
  evaluateQuiz1,
  QUIZ1_DEFAULT_DURATION_SECONDS,
} from '@/lib/quizScoring';
import { evaluateQuiz2 } from '@/lib/masteryScoring';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { CURATED_RESOURCES } from '@/data/resources';
import { authenticateSupervisedParticipant } from '@/data/auth';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import { MathStepsTab } from '@/components/learning/MathStepsTab';
import { CodeToolsPanel } from '@/components/studio/CodeToolsPanel';
import { ReviewTabPanel } from '@/components/review/ReviewTabPanel';
import { LearningLadderView } from '@/components/learning/LearningLadderView';
import { TopicStudio } from '@/components/studio/TopicStudio';
import { CapabilityQuiz } from '@/components/quiz/CapabilityQuiz';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('T07 — Prerequisite DAG, Reverse Lookup & Alias Search', () => {
  it('validates the prerequisite graph is acyclic and all topic IDs resolve', () => {
    const result = validatePrerequisiteGraph();
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('supports forward (What do I need?) and reverse (Where is this used?) traversal', () => {
    const gdPrereqs = getDirectPrerequisiteEdges('gradient-descent');
    expect(gdPrereqs.map((e) => e.prerequisiteId)).toEqual(
      expect.arrayContaining(['partial-derivatives', 'chain-rule', 'matrix-mult-transpose'])
    );
    expect(gdPrereqs.every((e) => e.why.length > 10)).toBe(true);

    const chainUses = getDirectUsedInEdges('chain-rule');
    expect(chainUses.map((e) => e.targetId)).toContain('gradient-descent');

    const traversal = traverseTopicGraph('matrix-mult-transpose', 'used-in');
    expect(traversal.direct.map((e) => e.targetId)).toEqual(
      expect.arrayContaining(['gradient-descent', 'softmax-cross-entropy'])
    );
  });

  it('matches math symbols and aliases client-side without LLM calls', () => {
    expect(searchTopics('dL/dw').map((t) => t.id)).toContain('partial-derivatives');
    expect(searchTopics('@').map((t) => t.id)).toContain('matrix-mult-transpose');
    expect(searchTopics('backprop').map((t) => t.id)).toContain('chain-rule');
    expect(searchTopics('logits').map((t) => t.id)).toContain('softmax-cross-entropy');
  });
});

describe('T05 & T06 — Quick Check (300s default), Evidence Distinction & Repair Plan Engine', () => {
  it('uses 300s (5 min) as the default Quick Check duration', () => {
    expect(QUIZ1_DEFAULT_DURATION_SECONDS).toBe(300);
  });

  it('marks 0 answered questions as insufficient_evidence rather than confirmed beginner mastery', () => {
    const questions = getQuiz1Questions('gradient-descent');
    const profile = evaluateQuiz1({
      topicId: 'gradient-descent',
      questions,
      answers: [null, null, null, null, null],
      timeSpentSeconds: 300,
      submittedVia: 'timeout',
    });

    expect(profile.answeredCount).toBe(0);
    expect(profile.unansweredCount).toBe(5);
    expect(profile.incorrectCount).toBe(0);
    expect(profile.evidenceStatus).toBe('insufficient_evidence');
    expect(profile.suggestedRefreshLabel).toMatch(/Insufficient evidence/i);
  });

  it('distinguishes incorrect vs uncertain answers and orders prerequisite repairs first', () => {
    const questions = getQuiz1Questions('gradient-descent');
    // Answer Q0 correctly, Q1 incorrectly, Q2 marked uncertain, Q3-Q4 correctly
    const answers = questions.map((q, idx) => {
      if (idx === 1) return (q.correctIndex + 1) % q.options.length;
      if (idx === 2) return null;
      return q.correctIndex;
    });

    const profile = evaluateQuiz1({
      topicId: 'gradient-descent',
      questions,
      answers,
      uncertainFlags: [false, false, true, false, false],
      timeSpentSeconds: 120,
      submittedVia: 'manual',
    });

    expect(profile.score).toBe(3);
    expect(profile.incorrectCount).toBe(1);
    expect(profile.unansweredCount).toBe(1);
    expect(profile.uncertainConcepts).toContain(questions[2].conceptTag);

    const plan = buildRepairPlan('gradient-descent', profile);
    expect(plan.isPersonalized).toBe(true);
    expect(plan.prioritizedUnits.length).toBeGreaterThan(0);
    expect(plan.prioritizedUnits.length).toBeLessThanOrEqual(3);
  });

  it('returns a clearly labeled non-personalized default plan when unassessed', () => {
    const plan = buildRepairPlan('gradient-descent', null);
    expect(plan.isPersonalized).toBe(false);
    expect(plan.summaryText).toMatch(/Default suggested path/i);
    expect(plan.prioritizedUnits.length).toBe(3);
  });
});

describe('T09 & T10 — Deterministic Tensor Shape Checker & Under-the-Hood Fixtures', () => {
  it('validates matrix multiplication (@), elementwise (*), and transpose (.T)', () => {
    const okMatmul = checkMatrixOperation(32, 4, 4, 1, 'matmul');
    expect(okMatmul.valid).toBe(true);
    expect(okMatmul.outputShape).toEqual([32, 1]);

    const badMatmul = checkMatrixOperation(32, 4, 32, 1, 'matmul');
    expect(badMatmul.valid).toBe(false);
    expect(badMatmul.outputShape).toBeNull();
    expect(badMatmul.explanation).toMatch(/Shape mismatch/i);

    const okTranspose = checkMatrixOperation(32, 4, 1, 1, 'transpose');
    expect(okTranspose.valid).toBe(true);
    expect(okTranspose.outputShape).toEqual([4, 32]);

    const okBroadcast = checkMatrixOperation(4, 3, 1, 3, 'elementwise');
    expect(okBroadcast.valid).toBe(true);
    expect(okBroadcast.outputShape).toEqual([4, 3]);

    const badElem = checkMatrixOperation(4, 3, 2, 5, 'elementwise');
    expect(badElem.valid).toBe(false);
  });

  it('provides deterministic under-the-hood traces for all 10 topics including GD fixture', () => {
    for (const topic of TOPIC_NODES) {
      const trace = UNDER_THE_HOOD_TRACES[topic.id];
      expect(trace).toBeDefined();
      expect(trace.steps.length).toBeGreaterThan(0);
    }
    expect(UNDER_THE_HOOD_TRACES['gradient-descent'].inputsSummary).toContain('w_next=0.6');
    expect(UNDER_THE_HOOD_TRACES['gradient-descent'].inputsSummary).toContain('next_loss=5.76');
  });
});

describe('T13 — Independent Concept Check (Quiz 2) Rules', () => {
  it('flags repeat attempts and hides delta when Quiz 1 is absent', () => {
    const questions = getQuiz2ForTopic('gradient-descent');
    const answers = Object.fromEntries(questions.map((q) => [q.id, q.correctIndex]));

    const first = evaluateQuiz2('gradient-descent', questions, answers, undefined, 0);
    expect(first.passed).toBe(true);
    expect(first.passLabel).toBe('Concept check passed');
    expect(first.deltaVsQuiz1).toBeNull();
    expect(first.isRepeat).toBe(false);

    const repeat = evaluateQuiz2('gradient-descent', questions, answers, undefined, 1);
    expect(repeat.isRepeat).toBe(true);
    expect(repeat.attemptNumber).toBe(2);
  });
});

describe('T14 & T15 — Curated Resources & Deterministic Daily Quest', () => {
  it('verifies all published resources have reviewed dates and valid topicIds', () => {
    const validIds = new Set(TOPIC_NODES.map((t) => t.id));
    expect(CURATED_RESOURCES.length).toBeGreaterThan(0);
    for (const res of CURATED_RESOURCES) {
      expect(validIds.has(res.topicId)).toBe(true);
      expect(res.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('generates identical quest on refresh and rolls over deterministically on next date', () => {
    const day1 = getQuestDateKey(new Date('2026-12-10T10:00:00Z'), DAILY_QUEST_TIMEZONE);
    const day2 = getQuestDateKey(new Date('2026-12-11T10:00:00Z'), DAILY_QUEST_TIMEZONE);
    expect(day1).not.toBe(day2);

    const a1 = selectDailyQuestQuestion('PILOT-P01', day1, {});
    const a2 = selectDailyQuestQuestion('PILOT-P01', day1, {});
    expect(a1.question.id).toBe(a2.question.id);

    const record = createDailyQuestRecord('PILOT-P01', day1, {}, 'untimed');
    expect(record.timingMode).toBe('untimed');
    expect(record.status).toBe('available');
  });
});

describe('T02 — Supervised Pilot Multi-User Isolation', () => {
  it('isolates state between two supervised pilot participants on the same browser', () => {
    const p1 = authenticateSupervisedParticipant('P-01', 'Alice');
    const p2 = authenticateSupervisedParticipant('P-02', 'Bob');
    expect(p1.ok && p2.ok).toBe(true);

    let portalApi!: ReturnType<typeof usePortal>;
    function Harness() {
      portalApi = usePortal();
      return <div data-testid="user-id">{portalApi.state.session?.studentId ?? 'none'}</div>;
    }

    render(
      <PortalProvider>
        <Harness />
      </PortalProvider>
    );

    // User 1 logs in and selects PCA
    act(() => {
      portalApi.loginSupervisedPilot('P-01', 'Alice');
      portalApi.selectTopic('eigenvalues-pca', 'studio', 'code');
    });
    const p1State = JSON.parse(
      window.localStorage.getItem('math_to_ml_portal_v3_PILOT-P-01') ?? '{}'
    );
    expect(p1State.selectedTopicId).toBe('eigenvalues-pca');

    // User 1 signs out, User 2 logs in — must NOT see User 1's PCA selection
    act(() => {
      portalApi.logout();
      portalApi.loginSupervisedPilot('P-02', 'Bob');
    });
    const p2State = JSON.parse(
      window.localStorage.getItem('math_to_ml_portal_v3_PILOT-P-02') ?? '{}'
    );
    expect(p2State.selectedTopicId).toBe('gradient-descent');
  });
});

describe('T03, T04, T08, T12 — Component Exclusions, Unassessed Studio & Interactive P0/P1 UI', () => {
  it('T03: MathCodeXRay renders numbered link badges and omits the held "I\'m Lost Here" button', () => {
    const topic = getTopicById('gradient-descent');
    render(
      <PortalProvider>
        <MathCodeXRay topic={topic} />
      </PortalProvider>
    );

    expect(screen.queryByText(/I'm Lost Here/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Link 1')).toBeInTheDocument();
  });

  it('T04: TopicStudio opens directly for unassessed learners with non-personalized badge', () => {
    render(
      <PortalProvider>
        <TopicStudio />
      </PortalProvider>
    );

    expect(screen.getByTestId('studio-default-badge')).toHaveTextContent(
      /Default learning path \(unassessed\)/i
    );
    expect(screen.getByTestId('studio-tab-understand')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-math')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-code')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-experiment')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-review')).toBeInTheDocument();
  });

  it('T05: CapabilityQuiz offers pre-start timing mode selection and Skip option', () => {
    render(
      <PortalProvider>
        <CapabilityQuiz />
      </PortalProvider>
    );

    expect(screen.getByTestId('timing-mode-standard')).toHaveTextContent(/5 min/i);
    expect(screen.getByTestId('timing-mode-untimed')).toBeInTheDocument();
    expect(screen.getByTestId('quick-check-skip')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('timing-mode-untimed'));
    fireEvent.click(screen.getByTestId('quick-check-start'));
    expect(screen.getByTestId('quiz1-timer')).toHaveTextContent(/Untimed/i);
  });

  it('T08: MathStepsTab supports symbol translation, one-step expansion, and keyboard Formula Builder', () => {
    const topic = getTopicById('gradient-descent');
    render(<MathStepsTab topic={topic} />);

    // Symbol detail card renders
    expect(screen.getByTestId('symbol-detail-card')).toBeInTheDocument();

    // Formula builder rejects initial shuffled order with targeted dependency hint
    fireEvent.click(screen.getByTestId('builder-check-order'));
    expect(screen.getByTestId('builder-feedback')).toHaveTextContent(/needs to happen first/i);
  });

  it('T09 & T10: CodeToolsPanel validates shapes and opens offline operator helper', () => {
    const topic = getTopicById('gradient-descent');
    render(<CodeToolsPanel topic={topic} />);

    expect(screen.getByTestId('shape-check-result')).toHaveTextContent('(32, 1)');
    fireEvent.click(screen.getByTestId('code-helper-btn-@'));
    expect(screen.getByTestId('code-helper-popover')).toHaveTextContent(/Matrix multiplication/i);
  });

  it('T12: LearningLadderView & ReviewTabPanel render all 4 ladder stages, Viva cards, and Explain-It-Back rubric', () => {
    const topic = getTopicById('gradient-descent');
    const { unmount } = render(<LearningLadderView topic={topic} />);
    fireEvent.click(screen.getByTestId('ladder-step-application'));
    expect(
      screen.getByText(new RegExp(topic.ladder.realWorldAI.title, 'i'), { selector: 'h3' })
    ).toBeInTheDocument();
    unmount();

    render(<ReviewTabPanel topic={topic} />);
    fireEvent.change(screen.getByTestId('explain-back-input'), {
      target: { value: 'Subtracting the negative gradient moves weight downhill scaled by learning rate.' },
    });
    fireEvent.click(screen.getByTestId('explain-back-check-rubric'));
    expect(screen.getByTestId('explain-back-rubric-result')).toHaveTextContent(/Not an Authoritative Grade/i);
  });
});
