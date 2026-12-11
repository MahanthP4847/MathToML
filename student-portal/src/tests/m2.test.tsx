import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { TOPIC_NODES } from '@/data/curriculum';
import { getQuiz1Questions, QUIZ1_BANK } from '@/data/quiz1Bank';
import { evaluateQuiz1, formatCountdown } from '@/lib/quizScoring';
import { LoginGate } from '@/components/auth/LoginGate';
import { TopicSelectorHub } from '@/components/dashboard/TopicSelectorHub';
import { CapabilityQuiz } from '@/components/quiz/CapabilityQuiz';
import { LeftRail } from '@/components/LeftRail';
import { getQuiz2ForTopic } from '@/data/quiz2Bank';
import { evaluateQuiz2 } from '@/lib/masteryScoring';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function PortalHarness({ children }: { children: React.ReactNode }) {
  return <PortalProvider>{children}</PortalProvider>;
}

function StageProbe() {
  const { state } = usePortal();
  return (
    <div data-testid="stage-probe">
      {state.activeStage}:{state.selectedTopicId}:{state.session?.email ?? 'none'}
    </div>
  );
}

describe('LoginGate', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('displays documented demo credentials and authenticates valid student login', () => {
    render(
      <PortalHarness>
        <LoginGate />
        <StageProbe />
      </PortalHarness>
    );

    expect(screen.getByText(DEMO_STUDENT_ACCOUNT.email)).toBeInTheDocument();
    expect(screen.getByText(DEMO_STUDENT_ACCOUNT.password)).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: DEMO_STUDENT_ACCOUNT.email },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: DEMO_STUDENT_ACCOUNT.password },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    expect(screen.queryByTestId('login-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('stage-probe')).toHaveTextContent(
      `onboarding:gradient-descent:${DEMO_STUDENT_ACCOUNT.email}`
    );
  });

  it('renders role="alert" error on empty or invalid credentials without signing in', () => {
    render(
      <PortalHarness>
        <LoginGate />
        <StageProbe />
      </PortalHarness>
    );

    fireEvent.click(screen.getByTestId('login-submit'));
    const emptyAlert = screen.getByTestId('login-error');
    expect(emptyAlert).toHaveAttribute('role', 'alert');
    expect(emptyAlert.textContent).toMatch(/email/i);

    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: DEMO_STUDENT_ACCOUNT.email },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    const badPassAlert = screen.getByTestId('login-error');
    expect(badPassAlert).toHaveAttribute('role', 'alert');
    expect(badPassAlert.textContent).toMatch(/incorrect password/i);
    expect(screen.getByTestId('stage-probe')).toHaveTextContent('none');
  });
});

describe('TopicSelectorHub & LeftRail', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders all 10 TOPIC_NODES without AI slop copy and starts Quiz 1 on click', () => {
    const { container } = render(
      <PortalHarness>
        <TopicSelectorHub />
        <StageProbe />
      </PortalHarness>
    );

    for (const topic of TOPIC_NODES) {
      expect(screen.getByTestId(`topic-card-${topic.id}`)).toBeInTheDocument();
    }

    const bodyText = container.textContent ?? '';
    expect(bodyText).not.toContain('LES ANIMALS');
    expect(bodyText).not.toContain('Slightly different');
    expect(bodyText).not.toContain('UX & Math');
    expect(bodyText).not.toContain('Copy Student URL');
    expect(bodyText).not.toContain('1RV25CI128');

    fireEvent.click(screen.getByTestId('open-studio-eigenvalues-pca'));
    expect(screen.getByTestId('stage-probe')).toHaveTextContent('studio:eigenvalues-pca');
  });

  it('shows authenticated student in LeftRail Profile Menu and clears session on Sign Out click', () => {
    render(
      <PortalHarness>
        <LoginGate />
        <LeftRail />
        <StageProbe />
      </PortalHarness>
    );

    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: DEMO_STUDENT_ACCOUNT.email },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: DEMO_STUDENT_ACCOUNT.password },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    expect(screen.getByText(DEMO_STUDENT_ACCOUNT.name)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('profile-menu-btn'));
    expect(screen.getByTestId('sign-out-btn')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('sign-out-btn'));
    expect(screen.getByTestId('stage-probe')).toHaveTextContent('none');
  });

  it('displays Developing for mixed Quiz 1 evidence and Demonstrated in check once independent items pass (never Mastered)', () => {
    function Quiz1EvidenceProbe() {
      const { setCapabilityProfile, setMasteryResult } = usePortal();
      return (
        <div>
          <button
            type="button"
            data-testid="seed-mixed-q1"
            onClick={() => {
              const qs = getQuiz1Questions('gradient-descent');
              const profile = evaluateQuiz1({
                topicId: 'gradient-descent',
                questions: qs,
                answers: qs.map((q, i) => (i === 0 ? (q.correctIndex + 1) % 4 : q.correctIndex)),
                timeSpentSeconds: 90,
                submittedVia: 'manual',
              });
              setCapabilityProfile(profile);
            }}
          >
            Seed Mixed Quiz 1
          </button>
          <button
            type="button"
            data-testid="seed-pass-q2"
            onClick={() => {
              const qs = getQuiz2ForTopic('gradient-descent');
              const answers = Object.fromEntries(qs.map((q) => [q.id, q.correctIndex]));
              setMasteryResult(evaluateQuiz2('gradient-descent', qs, answers));
            }}
          >
            Seed Pass Quiz 2
          </button>
          <TopicSelectorHub />
        </div>
      );
    }

    render(
      <PortalHarness>
        <Quiz1EvidenceProbe />
      </PortalHarness>
    );

    const card = screen.getByTestId('topic-card-gradient-descent');
    expect(card).toHaveTextContent('Not checked');

    fireEvent.click(screen.getByTestId('seed-mixed-q1'));
    expect(card).toHaveTextContent('Developing');
    expect(card).not.toHaveTextContent('Demonstrated in check');

    fireEvent.click(screen.getByTestId('seed-pass-q2'));
    expect(card).toHaveTextContent('Demonstrated in check');
    expect(card).not.toHaveTextContent('Mastered');
  });
});

describe('quiz1Bank & evaluateQuiz1', () => {
  it('provides 5 valid diagnostic questions for all 10 topics in TOPIC_NODES', () => {
    expect(Object.keys(QUIZ1_BANK)).toHaveLength(10);
    for (const topic of TOPIC_NODES) {
      const qs = getQuiz1Questions(topic.id);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.topicId).toBe(topic.id);
        expect(q.conceptTag.trim().length).toBeGreaterThan(0);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
    }
  });

  it('computes Beginner (<50%), Intermediate (50-79%), and Advanced (>=80%) with weakConcepts', () => {
    const qs = getQuiz1Questions('gradient-descent');

    // 1/5 -> 20% Beginner
    const beginner = evaluateQuiz1({
      topicId: 'gradient-descent',
      questions: qs,
      answers: [qs[0].correctIndex, -1, -1, -1, -1],
      timeSpentSeconds: 95,
      submittedVia: 'manual',
    });
    expect(beginner.level).toBe('Beginner');
    expect(beginner.percentage).toBe(20);
    expect(beginner.strongConcepts).toEqual([qs[0].conceptTag]);
    expect(beginner.weakConcepts).toHaveLength(4);
    expect(beginner.submittedVia).toBe('manual');

    // 3/5 -> 60% Intermediate
    const intermediate = evaluateQuiz1({
      topicId: 'gradient-descent',
      questions: qs,
      answers: [qs[0].correctIndex, qs[1].correctIndex, qs[2].correctIndex, null, null],
      timeSpentSeconds: 200,
      submittedVia: 'manual',
    });
    expect(intermediate.level).toBe('Intermediate');
    expect(intermediate.percentage).toBe(60);
    expect(intermediate.weakConcepts).toEqual([qs[3].conceptTag, qs[4].conceptTag]);

    // 4/5 -> 80% Advanced
    const advanced = evaluateQuiz1({
      topicId: 'gradient-descent',
      questions: qs,
      answers: [
        qs[0].correctIndex,
        qs[1].correctIndex,
        qs[2].correctIndex,
        qs[3].correctIndex,
        (qs[4].correctIndex + 1) % qs[4].options.length,
      ],
      timeSpentSeconds: 180,
      submittedVia: 'manual',
    });
    expect(advanced.level).toBe('Advanced');
    expect(advanced.percentage).toBe(80);
    expect(advanced.weakConcepts).toEqual([qs[4].conceptTag]);
    expect(formatCountdown(600)).toBe('10:00');
    expect(formatCountdown(59)).toBe('00:59');
  });
});

describe('CapabilityQuiz (5-min default countdown, early submit, timeout auto-submit)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays 05:00 countdown after starting, allows early submission, and transitions to repair plan', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));

    render(
      <PortalHarness>
        <CapabilityQuiz />
        <StageProbe />
      </PortalHarness>
    );

    fireEvent.click(screen.getByTestId('timing-mode-standard'));
    fireEvent.click(screen.getByTestId('quick-check-start'));
    expect(screen.getByTestId('quiz1-timer')).toHaveTextContent('05:00');

    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(screen.getByTestId('quiz1-timer')).toHaveTextContent('04:55');

    const qs = getQuiz1Questions('gradient-descent');
    qs.forEach((q, idx) => {
      const fieldset = screen.getByTestId(`quiz1-question-${idx}`);
      const options = fieldset.querySelectorAll('input[type="radio"]');
      fireEvent.click(options[q.correctIndex]);
    });

    fireEvent.click(screen.getByTestId('quiz1-submit-btn'));
    const result = screen.getByTestId('quiz1-result-card');
    expect(result).toHaveTextContent('5 / 5');

    fireEvent.click(screen.getByTestId('quiz1-open-repair-plan'));
    expect(screen.getByTestId('stage-probe')).toHaveTextContent('plan:gradient-descent');
  });

  it('auto-submits at 00:00 with 0 answered questions (insufficient evidence, timeout)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));

    render(
      <PortalHarness>
        <CapabilityQuiz />
      </PortalHarness>
    );

    fireEvent.click(screen.getByTestId('timing-mode-standard'));
    fireEvent.click(screen.getByTestId('quick-check-start'));
    expect(screen.getByTestId('quiz1-timer')).toHaveTextContent('05:00');

    act(() => {
      vi.advanceTimersByTime(300_000);
    });

    const result = screen.getByTestId('quiz1-result-card');
    expect(result).toBeInTheDocument();
    expect(result).toHaveTextContent(/Insufficient evidence/i);
    expect(result).toHaveTextContent('0 / 5');
    expect(result).toHaveTextContent(/time expiry/i);
  });
});
