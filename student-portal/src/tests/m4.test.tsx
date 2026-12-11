import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import HomePage from '@/app/page';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { DIAGNOSTIC_QUIZZES, TOPIC_NODES } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import { evaluateQuiz2, MASTERY_PASS_THRESHOLD } from '@/lib/masteryScoring';
import { MasteryQuiz } from '@/components/quiz/MasteryQuiz';
import { TopicStudio } from '@/components/studio/TopicStudio';
import type { CapabilityProfile, QuizQuestion, TopicNode } from '@/types/portal';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

function getTopicOrThrow(id: TopicNode['id']): TopicNode {
  const found = TOPIC_NODES.find((node) => node.id === id);
  if (!found) {
    throw new Error(`Missing topic node: ${id}`);
  }
  return found;
}

function PortalHarness({
  topic,
  quiz1Profile,
  onBackToStudio,
  onSelectAnotherTopic,
}: {
  topic: TopicNode;
  quiz1Profile?: CapabilityProfile;
  onBackToStudio?: () => void;
  onSelectAnotherTopic?: () => void;
}) {
  const { state, setCapabilityProfile } = usePortal();

  return (
    <div>
      <button
        type="button"
        data-testid="seed-quiz1-btn"
        onClick={() => {
          if (quiz1Profile) {
            setCapabilityProfile(quiz1Profile);
          }
        }}
      >
        Seed Quiz 1
      </button>
      <div data-testid="portal-stage">{state.activeStage}</div>
      <div data-testid="portal-mastery">{state.nodeMastery[topic.id]}</div>
      <div data-testid="portal-verdict">
        {state.masteryResults[topic.id]?.verdict ?? 'none'}
      </div>
      <MasteryQuiz
        topic={topic}
        onBackToStudio={onBackToStudio}
        onSelectAnotherTopic={onSelectAnotherTopic}
      />
    </div>
  );
}

describe('quiz2Bank — all 10 topics', () => {
  it('provides 5 valid, distinct mastery questions for every topic in TOPIC_NODES', () => {
    expect(TOPIC_NODES).toHaveLength(10);

    const seenIds = new Set<string>();
    const diagnosticPrompts = new Set<string>(
      DIAGNOSTIC_QUIZZES.flatMap((quiz) => quiz.questions.map((q) => q.prompt.trim()))
    );
    for (const node of TOPIC_NODES) {
      if (node.recheckQuestion) {
        diagnosticPrompts.add(node.recheckQuestion.prompt.trim());
      }
    }

    for (const node of TOPIC_NODES) {
      const questions = getQuiz2ForTopic(node.id);
      expect(questions).toHaveLength(5);

      for (const question of questions) {
        expect(seenIds.has(question.id)).toBe(false);
        seenIds.add(question.id);

        expect(question.topicId).toBe(node.id);
        expect(question.prompt.trim().length).toBeGreaterThan(10);
        expect(question.conceptTag.trim().length).toBeGreaterThan(2);
        expect(question.explanation.trim().length).toBeGreaterThan(10);
        expect(question.latexPrompt && question.latexPrompt.trim().length).toBeGreaterThan(0);

        expect(question.options).toHaveLength(4);
        const uniqueOptions = new Set(question.options.map((opt) => opt.trim()));
        expect(uniqueOptions.size).toBe(4);

        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(4);

        expect(diagnosticPrompts.has(question.prompt.trim())).toBe(false);
      }
    }

    expect(seenIds.size).toBe(50);
  });
});

describe('evaluateQuiz2 — mastery scoring engine', () => {
  it('defines MASTERY_PASS_THRESHOLD as 70', () => {
    expect(MASTERY_PASS_THRESHOLD).toBe(70);
  });

  it('evaluates passing mastery (>= 70%) with positive delta vs Quiz 1', () => {
    const questions = getQuiz2ForTopic('gradient-descent');
    const answers: Record<string, number> = {};
    questions.forEach((q, idx) => {
      answers[q.id] = idx === 4 ? (q.correctIndex + 1) % 4 : q.correctIndex;
    });

    const quiz1Profile: CapabilityProfile = {
      topicId: 'gradient-descent',
      score: 2,
      total: 5,
      percentage: 40,
      level: 'Beginner',
      weakConcepts: ['Chain rule'],
      strongConcepts: ['Partial derivatives'],
      timeSpentSeconds: 120,
      submittedVia: 'manual',
      completedAt: '2026-12-09T09:00:00Z',
    };

    const result = evaluateQuiz2('gradient-descent', questions, answers, quiz1Profile);

    expect(result.topicId).toBe('gradient-descent');
    expect(result.score).toBe(4);
    expect(result.total).toBe(5);
    expect(result.percentage).toBe(80);
    expect(result.passed).toBe(true);
    expect(result.verdict).toBe('Mastered');
    expect(result.deltaVsQuiz1).toBe(40);
    expect(result.weakConcepts).toEqual([questions[4].conceptTag]);
    expect(result.questionResults).toHaveLength(5);
    expect(result.questionResults[4].isCorrect).toBe(false);
    expect(result.questionResults[0].isCorrect).toBe(true);
    expect(Number.isNaN(Date.parse(result.completedAt))).toBe(false);
  });

  it('evaluates failing score (< 70%) as Needs Review with null delta when no Quiz 1 profile exists', () => {
    const questions = getQuiz2ForTopic('eigenvalues-pca');
    const answers: Record<string, number> = {};
    questions.forEach((q, idx) => {
      answers[q.id] = idx < 3 ? q.correctIndex : (q.correctIndex + 1) % 4;
    });

    const result = evaluateQuiz2('eigenvalues-pca', questions, answers);

    expect(result.score).toBe(3);
    expect(result.total).toBe(5);
    expect(result.percentage).toBe(60);
    expect(result.passed).toBe(false);
    expect(result.verdict).toBe('Needs Review');
    expect(result.deltaVsQuiz1).toBeNull();
    expect(result.weakConcepts).toEqual([questions[3].conceptTag, questions[4].conceptTag]);
  });

  it('treats exact 70% threshold as Mastered and supports negative Quiz 1 deltas', () => {
    const syntheticQuestions: QuizQuestion[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `syn-${idx}`,
      topicId: 'chain-rule',
      conceptTag: `Concept ${idx}`,
      prompt: `Prompt ${idx}`,
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 0,
      explanation: 'Explanation',
    }));

    const answers: Record<string, number> = {};
    for (let i = 0; i < 7; i += 1) {
      answers[`syn-${i}`] = 0;
    }
    // Leave syn-7..9 unanswered to also verify missing answers fail cleanly
    const quiz1Profile: CapabilityProfile = {
      topicId: 'chain-rule',
      score: 5,
      total: 5,
      percentage: 100,
      level: 'Advanced',
      weakConcepts: [],
      strongConcepts: ['Chain rule'],
      timeSpentSeconds: 90,
      submittedVia: 'manual',
      completedAt: '2026-12-09T09:00:00Z',
    };

    const result = evaluateQuiz2('chain-rule', syntheticQuestions, answers, quiz1Profile);
    expect(result.score).toBe(7);
    expect(result.percentage).toBe(70);
    expect(result.passed).toBe(true);
    expect(result.verdict).toBe('Mastered');
    expect(result.deltaVsQuiz1).toBe(-30);
    expect(result.questionResults[9].selectedIndex).toBe(-1);
    expect(result.weakConcepts).toEqual(['Concept 7', 'Concept 8', 'Concept 9']);
  });
});

describe('MasteryQuiz component', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('blocks incomplete submission with inline validation alert and does not record mastery', () => {
    const topic = getTopicOrThrow('gradient-descent');
    render(
      <PortalProvider>
        <PortalHarness topic={topic} />
      </PortalProvider>
    );

    expect(screen.getByTestId('quiz2-container')).toBeInTheDocument();

    // Answer only the first 2 questions
    fireEvent.click(screen.getByTestId('quiz2-option-0-0'));
    fireEvent.click(screen.getByTestId('quiz2-option-1-0'));
    fireEvent.click(screen.getByTestId('quiz2-submit'));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/answer all 5 check questions/i);
    expect(screen.queryByTestId('quiz2-result')).not.toBeInTheDocument();
    expect(screen.getByTestId('portal-mastery')).toHaveTextContent('unchecked');
  });

  it('grades passing answers as Mastered, shows Quiz 1 delta + KaTeX rationale, and updates PortalContext mastery', () => {
    const topic = getTopicOrThrow('gradient-descent');
    const questions = getQuiz2ForTopic(topic.id);
    const quiz1Profile: CapabilityProfile = {
      topicId: topic.id,
      score: 2,
      total: 5,
      percentage: 40,
      level: 'Beginner',
      weakConcepts: ['Learning rate stability'],
      strongConcepts: ['Forward residual'],
      timeSpentSeconds: 180,
      submittedVia: 'manual',
      completedAt: '2026-12-09T09:05:00Z',
    };

    const onBackToStudio = vi.fn();

    render(
      <PortalProvider>
        <PortalHarness
          topic={topic}
          quiz1Profile={quiz1Profile}
          onBackToStudio={onBackToStudio}
        />
      </PortalProvider>
    );

    fireEvent.click(screen.getByTestId('seed-quiz1-btn'));

    // Answer all 5 correctly -> 100% (+60% vs Quiz 1)
    questions.forEach((q, qIdx) => {
      fireEvent.click(screen.getByTestId(`quiz2-option-${qIdx}-${q.correctIndex}`));
    });
    fireEvent.click(screen.getByTestId('quiz2-submit'));

    const resultPanel = screen.getByTestId('quiz2-result');
    expect(resultPanel).toBeInTheDocument();
    expect(within(resultPanel).getByTestId('quiz2-verdict-badge')).toHaveTextContent('Demonstrated in check');
    expect(within(resultPanel).getByText('5 / 5')).toBeInTheDocument();
    expect(within(resultPanel).getByText('100%')).toBeInTheDocument();
    expect(within(resultPanel).getByText('+60%')).toBeInTheDocument();

    // Per-question rationale & KaTeX rendered output
    for (const q of questions) {
      expect(within(resultPanel).getByText(q.explanation)).toBeInTheDocument();
    }
    expect(resultPanel.querySelectorAll('.katex').length).toBeGreaterThan(0);

    // PortalContext state updated to solid & Mastered
    expect(screen.getByTestId('portal-verdict')).toHaveTextContent('Mastered');
    expect(screen.getByTestId('portal-mastery')).toHaveTextContent('solid');

    // Return to Topic Workspace callback works
    fireEvent.click(within(resultPanel).getByRole('button', { name: /return to topic workspace/i }));
    expect(onBackToStudio).toHaveBeenCalledTimes(1);
  });

  it('shows Needs Review on failing score and allows retaking to achieve Mastered', () => {
    const topic = getTopicOrThrow('softmax-cross-entropy');
    const questions = getQuiz2ForTopic(topic.id);

    render(
      <PortalProvider>
        <PortalHarness topic={topic} />
      </PortalProvider>
    );

    // Answer 2/5 correctly (40% -> Needs Review)
    questions.forEach((q, qIdx) => {
      const opt = qIdx < 2 ? q.correctIndex : (q.correctIndex + 1) % 4;
      fireEvent.click(screen.getByTestId(`quiz2-option-${qIdx}-${opt}`));
    });
    fireEvent.click(screen.getByTestId('quiz2-submit'));

    const failPanel = screen.getByTestId('quiz2-result');
    expect(within(failPanel).getByText('Needs review')).toBeInTheDocument();
    expect(within(failPanel).getByText('2 / 5')).toBeInTheDocument();
    expect(within(failPanel).getByText('40%')).toBeInTheDocument();
    expect(within(failPanel).getByText(/no quiz 1 baseline/i)).toBeInTheDocument();
    expect(screen.getByTestId('portal-verdict')).toHaveTextContent('Needs Review');
    expect(screen.getByTestId('portal-mastery')).toHaveTextContent('needs-refresh');

    // Retake Check
    fireEvent.click(within(failPanel).getByRole('button', { name: /retake check/i }));
    expect(screen.queryByTestId('quiz2-result')).not.toBeInTheDocument();

    // Answer 4/5 correctly (80% -> Demonstrated in check)
    questions.forEach((q, qIdx) => {
      const opt = qIdx < 4 ? q.correctIndex : (q.correctIndex + 1) % 4;
      fireEvent.click(screen.getByTestId(`quiz2-option-${qIdx}-${opt}`));
    });
    fireEvent.click(screen.getByTestId('quiz2-submit'));

    const passPanel = screen.getByTestId('quiz2-result');
    expect(within(passPanel).getByTestId('quiz2-verdict-badge')).toHaveTextContent('Demonstrated in check');
    expect(within(passPanel).getByText('4 / 5')).toBeInTheDocument();
    expect(within(passPanel).getByText('80%')).toBeInTheDocument();
    expect(screen.getByTestId('portal-verdict')).toHaveTextContent('Mastered');
    expect(screen.getByTestId('portal-mastery')).toHaveTextContent('solid');

    // Without onBackToStudio prop, Return to Topic Workspace transitions activeStage to 'studio'
    fireEvent.click(within(passPanel).getByRole('button', { name: /return to topic workspace/i }));
    expect(screen.getByTestId('portal-stage')).toHaveTextContent('studio');
  });
});

describe('Full 5-stage HomePage & TopicStudio integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('allows unassessed learners to enter TopicStudio directly with a non-personalized badge', () => {
    render(
      <PortalProvider>
        <TopicStudio />
      </PortalProvider>
    );

    expect(screen.getByTestId('studio-default-badge')).toHaveTextContent(
      /Default learning path \(unassessed\)/i
    );
    expect(screen.getByTestId('studio-tab-learn')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-practice')).toBeInTheDocument();
    expect(screen.queryByTestId('studio-calibration-badge')).not.toBeInTheDocument();
  });

  it('completes Login -> Onboarding -> Home -> Overview -> Quick Check -> Plan -> Studio -> Quiz 2 -> Passed', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/groq/status')) {
        return new Response(
          JSON.stringify({
            hasServerKey: true,
            defaultModel: 'openai/gpt-oss-120b',
            availableModels: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/groq')) {
        return new Response(
          JSON.stringify({
            content: 'Calibrated walkthrough from Groq for Intermediate student.',
            model: 'openai/gpt-oss-120b',
            appliedContext: {
              topicId: 'gradient-descent',
              calibrated: true,
              level: 'Intermediate',
              score: 3,
              total: 5,
              weakConcepts: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    render(<HomePage />);

    // Stage 1: LoginGate
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: DEMO_STUDENT_ACCOUNT.email },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: DEMO_STUDENT_ACCOUNT.password },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    // Onboarding -> Explore without personalization -> lands on Explore
    fireEvent.click(await screen.findByTestId('onboarding-skip'));

    // Explore -> Quick Check for Gradient Descent
    fireEvent.click(await screen.findByTestId('open-check-gradient-descent'));
    fireEvent.click(await screen.findByTestId('quick-check-start'));

    // Answer 3/5 correctly
    const quiz1Qs = getQuiz1Questions('gradient-descent');
    quiz1Qs.forEach((q, idx) => {
      const opt = idx < 3 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
      const fieldset = screen.getByTestId(`quiz1-question-${idx}`);
      const options = fieldset.querySelectorAll('input[type="radio"]');
      fireEvent.click(options[opt]);
    });
    fireEvent.click(screen.getByTestId('quiz1-submit-btn'));

    expect(screen.getByTestId('quiz1-result-card')).toHaveTextContent('3 / 5');
    fireEvent.click(screen.getByTestId('quiz1-open-repair-plan'));

    // Repair Plan -> Open first prerequisite-linked unit into Studio, then return!
    expect(screen.getByTestId('repair-plan-badge')).toHaveTextContent(/Personalized/i);
    fireEvent.click(screen.getByTestId('launch-repair-unit-0'));
    const returnBtn = screen.queryByTestId('studio-return-origin-btn');
    if (returnBtn) {
      fireEvent.click(returnBtn);
      fireEvent.click(screen.getByRole('button', { name: /Explore All Studio Material/i }));
    }

    // Studio -> Practice section -> Open Independent Concept Check
    expect(await screen.findByTestId('studio-calibration-badge')).toHaveTextContent('3/5');
    fireEvent.click(screen.getByTestId('studio-tab-practice'));
    fireEvent.click(screen.getByTestId('open-quiz2-btn'));

    // Independent Check -> Answer all 5 correctly -> Demonstrated in check
    const quiz2Qs = getQuiz2ForTopic('gradient-descent');
    quiz2Qs.forEach((q, idx) => {
      fireEvent.click(screen.getByTestId(`quiz2-option-${idx}-${q.correctIndex}`));
    });
    fireEvent.click(screen.getByTestId('quiz2-submit'));

    const q2Result = screen.getByTestId('quiz2-result');
    expect(within(q2Result).getByTestId('quiz2-verdict-badge')).toHaveTextContent(
      'Demonstrated in check'
    );
    expect(within(q2Result).getByText('5 / 5')).toBeInTheDocument();
    expect(within(q2Result).getByText('+40%')).toBeInTheDocument();
  });
});
