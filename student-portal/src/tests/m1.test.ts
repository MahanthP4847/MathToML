import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { authenticateStudent, DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { TOPIC_NODES } from '@/data/curriculum';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import type { CapabilityProfile, MasteryResult } from '@/types/portal';

function wrapper({ children }: { children: React.ReactNode }) {
  return React.createElement(PortalProvider, null, children);
}

function strictWrapper({ children }: { children: React.ReactNode }) {
  return React.createElement(
    React.StrictMode,
    null,
    React.createElement(PortalProvider, null, children)
  );
}

describe('authenticateStudent', () => {
  it('accepts exact demo student credentials and omits password from result', () => {
    const res = authenticateStudent(
      DEMO_STUDENT_ACCOUNT.email,
      DEMO_STUDENT_ACCOUNT.password
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.student).toEqual({
        email: 'student@mathtoml.edu',
        name: 'Alex Rivera',
        studentId: 'STU-2026-01',
        mode: 'demo',
      });
      expect('password' in res.student).toBe(false);
    }
  });

  it('normalizes email whitespace and casing', () => {
    const res = authenticateStudent('  STUDENT@MathToML.EDU  ', 'math2ml-2026');
    expect(res.ok).toBe(true);
  });

  it('rejects wrong password without trimming password', () => {
    const res1 = authenticateStudent('student@mathtoml.edu', 'wrong-pass');
    expect(res1.ok).toBe(false);
    if (!res1.ok) {
      expect(res1.error).toMatch(/incorrect password/i);
    }

    const res2 = authenticateStudent('student@mathtoml.edu', ' math2ml-2026 ');
    expect(res2.ok).toBe(false);
  });

  it('rejects unrecognized student email', () => {
    const res = authenticateStudent('someone@mathtoml.edu', 'math2ml-2026');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/unrecognized student email/i);
    }
  });

  it('rejects empty or whitespace-only email or password', () => {
    const emptyEmail = authenticateStudent('   ', 'math2ml-2026');
    expect(emptyEmail.ok).toBe(false);
    if (!emptyEmail.ok) {
      expect(emptyEmail.error).toMatch(/email/i);
    }

    const emptyPassword = authenticateStudent('student@mathtoml.edu', '   ');
    expect(emptyPassword.ok).toBe(false);
    if (!emptyPassword.ok) {
      expect(emptyPassword.error).toMatch(/password/i);
    }
  });
});

describe('PortalContext initial state and auth persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('starts with clean initial state (all 10 nodes unchecked, 0 readiness, no slop fields)', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    expect(result.current.state.session).toBeNull();
    expect(result.current.state.activeStage).toBe('topics');
    expect(result.current.state.activeView).toBe('dashboard');
    expect(result.current.state.selectedTopicId).toBe('gradient-descent');
    expect(result.current.state.capabilityProfiles).toEqual({});
    expect(result.current.state.masteryResults).toEqual({});
    expect(result.current.state.quiz1Deadlines).toEqual({});
    expect(result.current.state.lostSignals).toEqual([]);
    expect(result.current.readinessScore).toBe(0);
    expect(result.current.activeGapNodes).toEqual([]);
    expect(result.current.groqApiKey).toBe('');

    const keys = Object.keys(result.current.state.nodeMastery);
    expect(keys.length).toBe(TOPIC_NODES.length);
    for (const node of TOPIC_NODES) {
      expect(result.current.state.nodeMastery[node.id]).toBe('unchecked');
    }

    expect('streakDays' in result.current.state).toBe(false);
    expect('readinessHistory' in result.current.state).toBe(false);
    expect('role' in result.current.state).toBe(false);
  });

  it('rejects invalid login without mutating session or localStorage', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    let loginRes: ReturnType<typeof result.current.login> | undefined;
    act(() => {
      loginRes = result.current.login('bad@example.com', 'bad');
    });

    expect(loginRes?.ok).toBe(false);
    expect(result.current.state.session).toBeNull();
    expect(window.localStorage.getItem('math_to_ml_portal_v2')).toBeNull();
  });

  it('persists valid login across remount and clears session on logout', () => {
    const first = renderHook(() => usePortal(), { wrapper });

    act(() => {
      const res = first.result.current.login('student@mathtoml.edu', 'math2ml-2026');
      expect(res.ok).toBe(true);
    });

    expect(first.result.current.state.session?.email).toBe('student@mathtoml.edu');
    expect(first.result.current.state.session?.name).toBe('Alex Rivera');
    expect(window.localStorage.getItem('math_to_ml_active_session_v3')).not.toBeNull();
    first.unmount();

    const remounted = renderHook(() => usePortal(), { wrapper });
    expect(remounted.result.current.state.session?.studentId).toBe('STU-2026-01');

    act(() => {
      remounted.result.current.logout();
    });

    expect(remounted.result.current.state.session).toBeNull();
    expect(remounted.result.current.state.activeStage).toBe('topics');
    expect(remounted.result.current.state.activeView).toBe('dashboard');
  });
});

describe('PortalContext topic selection, quizzes, sessionStorage key, and resets', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('updates selectedTopicId and activeStage via selectTopic', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    act(() => {
      result.current.selectTopic('eigenvalues-pca', 'overview');
    });
    expect(result.current.state.selectedTopicId).toBe('eigenvalues-pca');
    expect(result.current.state.activeStage).toBe('overview');
    expect(result.current.state.activeView).toBe('dashboard');

    act(() => {
      result.current.selectTopic('softmax-cross-entropy', 'studio');
    });
    expect(result.current.state.selectedTopicId).toBe('softmax-cross-entropy');
    expect(result.current.state.activeStage).toBe('studio');
    expect(result.current.state.activeView).toBe('studio');
  });

  it('creates and preserves an active quiz1 deadline across repeated calls', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));

      const { result } = renderHook(() => usePortal(), { wrapper });
      let d1 = 0;
      let d2 = 0;

      act(() => {
        d1 = result.current.startQuiz1Timer('eigenvalues-pca', 600);
      });
      expect(d1).toBe(Date.now() + 600_000);
      expect(result.current.state.quiz1Deadlines['eigenvalues-pca']).toBe(d1);

      vi.advanceTimersByTime(15_000);
      act(() => {
        d2 = result.current.startQuiz1Timer('eigenvalues-pca', 600);
      });
      expect(d2).toBe(d1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('persists CapabilityProfile, clears quiz1 timer, and updates MasteryResult', () => {
    const first = renderHook(() => usePortal(), { wrapper });

    const profile: CapabilityProfile = {
      topicId: 'eigenvalues-pca',
      score: 3,
      total: 5,
      percentage: 60,
      level: 'Intermediate',
      weakConcepts: ['Covariance centering'],
      strongConcepts: ['Dot product projection', 'Largest eigenvalue'],
      timeSpentSeconds: 185,
      submittedVia: 'manual',
      completedAt: '2026-12-09T10:05:00Z',
    };

    act(() => {
      first.result.current.startQuiz1Timer('eigenvalues-pca', 600);
      first.result.current.setCapabilityProfile(profile);
    });

    expect(first.result.current.state.capabilityProfiles['eigenvalues-pca']).toEqual(profile);
    expect(first.result.current.state.quiz1Deadlines['eigenvalues-pca']).toBeUndefined();
    expect(first.result.current.state.nodeMastery['eigenvalues-pca']).toBe('needs-refresh');
    first.unmount();

    const remounted = renderHook(() => usePortal(), { wrapper });
    expect(remounted.result.current.state.capabilityProfiles['eigenvalues-pca']?.level).toBe(
      'Intermediate'
    );

    const passedResult: MasteryResult = {
      topicId: 'eigenvalues-pca',
      score: 4,
      total: 5,
      percentage: 80,
      passed: true,
      verdict: 'Mastered',
      deltaVsQuiz1: 20,
      weakConcepts: [],
      questionResults: [],
      completedAt: '2026-12-09T10:20:00Z',
    };

    act(() => {
      remounted.result.current.setMasteryResult(passedResult);
    });
    expect(remounted.result.current.state.masteryResults['eigenvalues-pca']?.verdict).toBe(
      'Mastered'
    );
    expect(remounted.result.current.state.nodeMastery['eigenvalues-pca']).toBe('solid');

    act(() => {
      remounted.result.current.setMasteryResult({
        ...passedResult,
        topicId: 'partial-derivatives',
        score: 2,
        percentage: 40,
        passed: false,
        verdict: 'Needs Review',
      });
    });
    expect(remounted.result.current.state.nodeMastery['partial-derivatives']).toBe('needs-refresh');
    expect(remounted.result.current.activeGapNodes.map((n) => n.id)).toContain(
      'partial-derivatives'
    );
  });

  it('stores groqApiKey strictly in sessionStorage and removes it when cleared', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    act(() => {
      result.current.setGroqApiKey('  gsk_live_abc123  ');
    });

    expect(result.current.groqApiKey).toBe('gsk_live_abc123');
    expect(window.sessionStorage.getItem('math_to_ml_groq_key')).toBe('gsk_live_abc123');
    expect(window.localStorage.getItem('math_to_ml_portal_v2') ?? '').not.toContain(
      'gsk_live_abc123'
    );

    act(() => {
      result.current.setGroqApiKey('   ');
    });
    expect(result.current.groqApiKey).toBe('');
    expect(window.sessionStorage.getItem('math_to_ml_groq_key')).toBeNull();
  });

  it('supports resetProgress (preserves session) and resetDemoState (clears all)', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    act(() => {
      result.current.login('student@mathtoml.edu', 'math2ml-2026');
      result.current.setGroqApiKey('gsk_test_xyz');
      result.current.setMasteryResult({
        topicId: 'partial-derivatives',
        score: 5,
        total: 5,
        percentage: 100,
        passed: true,
        verdict: 'Mastered',
        deltaVsQuiz1: null,
        weakConcepts: [],
        questionResults: [],
        completedAt: '2026-12-09T10:25:00Z',
      });
    });

    expect(result.current.readinessScore).toBeGreaterThan(0);

    act(() => {
      result.current.resetProgress();
    });

    expect(result.current.state.session?.email).toBe('student@mathtoml.edu');
    expect(result.current.state.capabilityProfiles).toEqual({});
    expect(result.current.state.masteryResults).toEqual({});
    expect(result.current.readinessScore).toBe(0);
    expect(result.current.groqApiKey).toBe('gsk_test_xyz');

    act(() => {
      result.current.resetDemoState();
    });

    expect(result.current.state.session).toBeNull();
    expect(result.current.groqApiKey).toBe('');
    expect(window.localStorage.getItem('math_to_ml_portal_v2')).toBeNull();
    expect(window.sessionStorage.getItem('math_to_ml_groq_key')).toBeNull();
  });

  it('recovers cleanly in StrictMode and on storage events when localStorage is corrupted after valid state', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      for (const corruptPayload of ['{broken', 'null']) {
        window.localStorage.clear();

        const first = renderHook(() => usePortal(), { wrapper });
        act(() => {
          const res = first.result.current.login('student@mathtoml.edu', 'math2ml-2026');
          expect(res.ok).toBe(true);
          first.result.current.setMasteryResult({
            topicId: 'partial-derivatives',
            score: 5,
            total: 5,
            percentage: 100,
            passed: true,
            verdict: 'Mastered',
            deltaVsQuiz1: null,
            weakConcepts: [],
            questionResults: [],
            completedAt: '2026-12-09T10:25:00Z',
          });
        });
        expect(first.result.current.state.session).not.toBeNull();
        expect(first.result.current.readinessScore).toBeGreaterThan(0);
        first.unmount();

        window.localStorage.setItem('math_to_ml_active_session_v3', corruptPayload);
        const remounted = renderHook(() => usePortal(), { wrapper: strictWrapper });
        expect(remounted.result.current.state.session).toBeNull();
        expect(remounted.result.current.readinessScore).toBe(0);
        remounted.unmount();

        // Also verify storage event recovery on a live mounted provider
        window.localStorage.clear();
        const live = renderHook(() => usePortal(), { wrapper });
        act(() => {
          live.result.current.login('student@mathtoml.edu', 'math2ml-2026');
          live.result.current.markNodeSolid('partial-derivatives');
        });
        expect(live.result.current.state.session).not.toBeNull();
        expect(live.result.current.readinessScore).toBeGreaterThan(0);

        act(() => {
          window.localStorage.setItem('math_to_ml_active_session_v3', corruptPayload);
          window.dispatchEvent(new Event('storage'));
        });
        expect(live.result.current.state.session).toBeNull();
        expect(live.result.current.readinessScore).toBe(0);
        live.unmount();
      }

      const snapshotWarnings = errorSpy.mock.calls.filter((args) =>
        args.some((arg) => String(arg).includes('getSnapshot should be cached'))
      );
      expect(snapshotWarnings).toHaveLength(0);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('sanitizes corrupt non-object field types in localStorage', () => {
    window.localStorage.setItem(
      'math_to_ml_portal_v2',
      JSON.stringify({
        session: 'corrupt-string',
        nodeMastery: 'corrupt',
        capabilityProfiles: 'corrupt',
        masteryResults: [],
        quiz1Deadlines: 'corrupt',
        diagnosticHistory: 'corrupt',
        completedDiagnostics: { bad: true },
        lostSignals: 42,
      })
    );

    const { result } = renderHook(() => usePortal(), { wrapper });
    expect(result.current.state.session).toBeNull();
    for (const node of TOPIC_NODES) {
      expect(result.current.state.nodeMastery[node.id]).toBe('unchecked');
    }
    expect(result.current.state.capabilityProfiles).toEqual({});
    expect(result.current.state.masteryResults).toEqual({});
    expect(result.current.state.quiz1Deadlines).toEqual({});
    expect(result.current.state.diagnosticHistory).toEqual({});
    expect(result.current.state.completedDiagnostics).toEqual([]);
    expect(result.current.state.lostSignals).toEqual([]);
  });

  it('preserves existing solid mastery when setCapabilityProfile records a Beginner profile', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    act(() => {
      result.current.markNodeSolid('partial-derivatives');
    });
    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('solid');

    act(() => {
      result.current.setCapabilityProfile({
        topicId: 'partial-derivatives',
        score: 1,
        total: 5,
        percentage: 20,
        level: 'Beginner',
        weakConcepts: ['Chain rule'],
        strongConcepts: [],
        timeSpentSeconds: 90,
        submittedVia: 'manual',
        completedAt: '2026-12-09T10:30:00Z',
      });
    });

    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('solid');
  });

  it('does NOT mark nodeMastery as solid on Quiz 1 Advanced until Quiz 2 passes', () => {
    const { result } = renderHook(() => usePortal(), { wrapper });

    act(() => {
      result.current.setCapabilityProfile({
        topicId: 'partial-derivatives',
        score: 5,
        total: 5,
        percentage: 100,
        level: 'Advanced',
        weakConcepts: [],
        strongConcepts: ['Partial slopes', 'Gradient vector'],
        timeSpentSeconds: 75,
        submittedVia: 'manual',
        completedAt: '2026-12-10T08:00:00Z',
      });
    });

    expect(result.current.state.capabilityProfiles['partial-derivatives']?.level).toBe('Advanced');
    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('unchecked');
    expect(result.current.readinessScore).toBe(0);
    expect(result.current.activeGapNodes).toEqual([]);

    // Failing Quiz 2 sets needs-refresh; retaking Quiz 1 with Advanced keeps needs-refresh
    act(() => {
      result.current.setMasteryResult({
        topicId: 'partial-derivatives',
        score: 2,
        total: 5,
        percentage: 40,
        passed: false,
        verdict: 'Needs Review',
        deltaVsQuiz1: -60,
        weakConcepts: ['Jacobian'],
        questionResults: [],
        completedAt: '2026-12-10T08:05:00Z',
      });
    });
    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('needs-refresh');

    act(() => {
      result.current.setCapabilityProfile({
        topicId: 'partial-derivatives',
        score: 4,
        total: 5,
        percentage: 80,
        level: 'Advanced',
        weakConcepts: ['Jacobian'],
        strongConcepts: ['Partial slopes'],
        timeSpentSeconds: 60,
        submittedVia: 'manual',
        completedAt: '2026-12-10T08:06:00Z',
      });
    });
    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('needs-refresh');

    // Passing Quiz 2 marks it solid
    act(() => {
      result.current.setMasteryResult({
        topicId: 'partial-derivatives',
        score: 4,
        total: 5,
        percentage: 80,
        passed: true,
        verdict: 'Mastered',
        deltaVsQuiz1: 0,
        weakConcepts: [],
        questionResults: [],
        completedAt: '2026-12-10T08:10:00Z',
      });
    });
    expect(result.current.state.nodeMastery['partial-derivatives']).toBe('solid');
    expect(result.current.readinessScore).toBeGreaterThan(0);
  });
});
