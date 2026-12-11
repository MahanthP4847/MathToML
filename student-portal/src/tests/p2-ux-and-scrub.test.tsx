import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { LeftRail, MobileBottomNav } from '@/components/LeftRail';
import { HomeDashboard } from '@/components/dashboard/HomeDashboard';
import { TopicSelectorHub } from '@/components/dashboard/TopicSelectorHub';
import { TopicStudio } from '@/components/studio/TopicStudio';
import { GroqTutorPanel } from '@/components/tutor/GroqTutorPanel';
import { DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { getTopicById } from '@/data/curriculum';
import { searchCatalog } from '@/lib/learning/searchCatalog';
import {
  buildMergedConceptEvidence,
  createDefaultLearningProfile,
  migrateLearningProfile,
} from '@/lib/personalization/migrate';
import { projectEvidenceForTutor } from '@/lib/personalization/recommend';
import type { AcademicProfile } from '@/types/portal';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function walkSourceFiles(dir: string, ignoreDirs: Set<string>): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoreDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(full, ignoreDirs));
    } else if (/\.(ts|tsx|md|sql)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe('Institution & syllabus scrubbing guard', () => {
  it('contains zero institutional branding, USN, semester schemes, or syllabus wording in public source & docs', () => {
    const repoRoot = path.resolve(__dirname, '../../../');
    const studentSrc = walkSourceFiles(path.join(repoRoot, 'student-portal/src'), new Set(['tests']));
    const facultySrc = walkSourceFiles(path.join(repoRoot, 'faculty-portal/src'), new Set(['tests']));
    const publicDocs = ['README.md', 'SETUP.md', 'docs/concepts_brief.md', 'docs/designs/math-to-ml.md']
      .map((rel) => path.join(repoRoot, rel))
      .filter((p) => fs.existsSync(p));

    const banned = /\b(rvce|1rv25ci128|syllabus)\b|\bsem\s*[1-4]\b|\bsemester\s*[1-6]\b|\b1st[- ]year\b|\b3rd[- ]year\b/i;

    const offenders: Array<{ file: string; match: string }> = [];
    for (const file of [...studentSrc, ...facultySrc, ...publicDocs]) {
      const content = fs.readFileSync(file, 'utf8');
      const m = content.match(banned);
      if (m) {
        offenders.push({ file: path.relative(repoRoot, file), match: m[0] });
      }
    }

    expect(offenders).toEqual([]);
  });
});

describe('Legacy migration & cross-user isolation', () => {
  const neutralAcademic: AcademicProfile = {
    year: 'Self-paced',
    semester: 'General Track',
    subjectId: 'math-to-ml-bridge',
    catalogLabel: 'Math-to-ML Bridge',
    completedOnboarding: true,
    formatPreferences: ['visual', 'text'],
    timingPreference: 'untimed',
    aiConsentAccepted: false,
  };

  it('rejects a LearningProfile belonging to a different ownerId and never invents unassessed evidence', () => {
    const migrated = migrateLearningProfile({
      ownerId: 'PILOT-P02',
      rawLearningProfile: {
        ownerId: 'demo-user-01',
        goals: ['understand-ml'],
        formatPreferences: ['video'],
        initialStatus: 'completed',
        version: 1,
      },
      academicProfile: neutralAcademic,
      attempts: [],
    });

    expect(migrated.ownerId).toBe('PILOT-P02');
    expect(migrated.initialStatus).toBe('not_started');
    expect(migrated.goals).toEqual([]);
  });

  it('infers skipped status additively for legacy completedOnboarding users and builds honest evidence', () => {
    const migrated = migrateLearningProfile({
      ownerId: 'u1',
      rawLearningProfile: undefined,
      academicProfile: neutralAcademic,
      attempts: [],
    });

    expect(migrated.initialStatus).toBe('skipped');
    expect(migrated.formatPreferences).toEqual(['visual', 'worked-examples']);

    const merged = buildMergedConceptEvidence({
      attempts: [],
      capabilityProfiles: {
        'chain-rule': {
          topicId: 'chain-rule',
          score: 3,
          total: 5,
          answeredCount: 5,
          incorrectCount: 2,
          unansweredCount: 0,
          percentage: 60,
          level: 'Intermediate',
          weakConcepts: ['Chain rule'],
          strongConcepts: ['Product'],
          timeSpentSeconds: 90,
          submittedVia: 'manual',
          completedAt: '2026-12-10T00:00:00.000Z',
        },
      },
      masteryResults: {},
    });

    expect(merged['chain-rule'].state).toBe('developing');
    expect(merged['gradient-descent'].state).toBe('not_checked');
  });
});

describe('Minimal 3-destination navigation & Profile Menu', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders exactly 3 primary nav destinations on desktop and mobile with Profile Menu popover', () => {
    function AuthWrapper({ children }: { children: React.ReactNode }) {
      const { login } = usePortal();
      React.useEffect(() => {
        login(DEMO_STUDENT_ACCOUNT.email, DEMO_STUDENT_ACCOUNT.password);
      }, [login]);
      return <>{children}</>;
    }

    render(
      <PortalProvider>
        <AuthWrapper>
          <LeftRail />
          <MobileBottomNav />
        </AuthWrapper>
      </PortalProvider>
    );

    expect(screen.getByTestId('nav-home')).toBeInTheDocument();
    expect(screen.getByTestId('nav-explore')).toBeInTheDocument();
    expect(screen.getByTestId('nav-my-learning')).toBeInTheDocument();

    expect(screen.queryByTestId('nav-resources')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-settings')).not.toBeInTheDocument();
    expect(screen.queryByTestId('nav-daily-quest')).not.toBeInTheDocument();

    const mobileNav = screen.getByTestId('mobile-bottom-nav');
    expect(mobileNav.querySelectorAll('button')).toHaveLength(3);

    fireEvent.click(screen.getByTestId('profile-menu-btn'));
    expect(screen.getByTestId('profile-menu-popover')).toBeInTheDocument();
    expect(screen.getByTestId('profile-menu-settings')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('profile-menu-popover')).not.toBeInTheDocument();
  });
});

describe('Home mutually exclusive CTA, Explore catalog search, and Learner Tutor scoping', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches Home primary CTA exclusively from Personalize -> Resume assessment -> Continue learning', () => {
    let portalApi!: ReturnType<typeof usePortal>;
    function Probe() {
      portalApi = usePortal();
      return <HomeDashboard />;
    }

    render(
      <PortalProvider>
        <Probe />
      </PortalProvider>
    );

    act(() => {
      portalApi.login(DEMO_STUDENT_ACCOUNT.email, DEMO_STUDENT_ACCOUNT.password);
    });
    expect(screen.getByTestId('home-personalize-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('home-resume-assessment-btn')).not.toBeInTheDocument();

    act(() => {
      portalApi.setLearningGoalsAndFormats(['understand-ml'], ['visual'], 'untimed');
      portalApi.startInitialAssessment({ timingPreference: 'untimed' });
    });
    expect(screen.getByTestId('home-resume-assessment-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('home-personalize-btn')).not.toBeInTheDocument();

    act(() => {
      portalApi.submitInitialAssessment();
    });
    expect(screen.getByTestId('home-why-reason')).toBeInTheDocument();
    expect(screen.queryByTestId('home-resume-assessment-btn')).not.toBeInTheDocument();
  });

  it('searches concepts, symbols, operators, and resources in Explore', () => {
    const resSymbols = searchCatalog('dL/dw');
    expect(resSymbols.topics.map((t) => t.id)).toContain('partial-derivatives');

    const resUnpublishedConcept = searchCatalog('overfitting');
    expect(resUnpublishedConcept.concepts.map((c) => c.id)).toContain('overfitting-basics');

    render(
      <PortalProvider>
        <TopicSelectorHub />
      </PortalProvider>
    );

    fireEvent.click(screen.getByTestId('explore-filter-resources'));
    expect(screen.getByTestId('explore-resources-panel')).toBeInTheDocument();
    expect(screen.getByTestId('save-resource-res-gd-guide')).toBeInTheDocument();
  });

  it('hides developer model/key controls for ordinary learners and omits Mastered / held features in TopicStudio', () => {
    const gdTopic = getTopicById('gradient-descent');
    const profile = createDefaultLearningProfile('u1');
    const tutorEv = projectEvidenceForTutor(profile, {}, 'gradient-descent');
    expect(tutorEv).toBeNull();

    const { unmount } = render(
      <PortalProvider>
        <GroqTutorPanel topic={gdTopic} />
      </PortalProvider>
    );
    expect(screen.queryByLabelText('Groq Model')).not.toBeInTheDocument();
    expect(screen.queryByTestId('open-api-key-btn')).not.toBeInTheDocument();
    unmount();

    const { container } = render(
      <PortalProvider>
        <TopicStudio />
      </PortalProvider>
    );
    expect(screen.getByTestId('studio-tab-learn')).toBeInTheDocument();
    expect(screen.getByTestId('studio-tab-practice')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Mastered|I'm Lost Here/i);
  });
});
