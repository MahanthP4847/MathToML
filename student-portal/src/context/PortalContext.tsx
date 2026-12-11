'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { getQuizForTopic, TOPIC_NODES } from '@/data/curriculum';
import {
  authenticateStudent,
  authenticateSupervisedParticipant,
  StudentCredentials,
} from '@/data/auth';
import {
  createDailyQuestRecord,
  DAILY_QUEST_TIMEZONE,
  getQuestDateKey,
} from '@/lib/learning/dailyQuest';
import { QUIZ1_DEFAULT_DURATION_SECONDS } from '@/lib/quizScoring';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  abandonAttempt,
  advance as advanceEngineAttempt,
  createAttempt,
  EngineResult,
  recordResponse as recordEngineResponse,
  submitAttempt as submitEngineAttempt,
} from '@/lib/personalization/engine';
import {
  buildMergedConceptEvidence,
  createDefaultLearningProfile,
  mapPersonalizationFormatsToAcademic,
  migrateLearningProfile,
} from '@/lib/personalization/migrate';
import { recommend } from '@/lib/personalization/recommend';
import type {
  Confidence,
  FormatPreference as PersonalizationFormatPreference,
  QuestionItem,
  ResponseEvidence,
} from '@/lib/personalization/types';
import {
  AcademicProfile,
  ActiveStage,
  AssessmentAttempt,
  CapabilityProfile,
  ConceptEvidenceSummary,
  DailyQuestRecord,
  DiagnosticResultRecord,
  ExploreSection,
  LearningGoal,
  LearningProfile,
  LostSignalEvent,
  MasteryResult,
  MasteryStatus,
  NavigationReturnEntry,
  PortalState,
  Quiz1AttemptDraft,
  Recommendation,
  StudentSession,
  StudioTab,
  TimingMode,
  TopicId,
  TopicNode,
  WorkspaceSection,
} from '@/types/portal';

const ACTIVE_SESSION_KEY = 'math_to_ml_active_session_v3';
const USER_STATE_PREFIX = 'math_to_ml_portal_v3_';
const ANON_STATE_KEY = 'math_to_ml_anon_v3';
const LEGACY_STORAGE_KEY = 'math_to_ml_portal_v2';
const GROQ_KEY_STORAGE_KEY = 'math_to_ml_groq_key';
const STORAGE_EVENT = 'math_to_ml_storage_sync';
const GROQ_KEY_EVENT = 'math_to_ml_groq_key_sync';

const FOUNDATION_NODES = TOPIC_NODES.filter((n) => n.kind === 'math-foundation');

const INITIAL_NODE_MASTERY: Record<string, MasteryStatus> = Object.fromEntries(
  TOPIC_NODES.map((node) => [node.id, 'unchecked' as MasteryStatus])
);

const DEFAULT_ACADEMIC_PROFILE: AcademicProfile = {
  year: 'Self-paced',
  semester: 'General Track',
  subjectId: 'math-to-ml-bridge',
  catalogLabel: 'Math-to-ML Bridge Catalog (10 Topics)',
  completedOnboarding: false,
  formatPreferences: ['no-preference'],
  timingPreference: 'untimed',
  aiConsentAccepted: false,
};

const VALID_STAGES = new Set<ActiveStage>([
  'home',
  'topics',
  'my-learning',
  'resources',
  'settings',
  'onboarding',
  'overview',
  'quiz1',
  'plan',
  'studio',
  'quiz2',
  'daily-quest',
  'teaching-kit',
]);
const VALID_TABS = new Set<StudioTab>(['understand', 'math', 'code', 'experiment', 'review']);
const VALID_VIEWS = new Set<PortalState['activeView']>(['dashboard', 'studio']);
const VALID_TOPIC_IDS = new Set<string>(TOPIC_NODES.map((n) => n.id));
const VALID_MASTERY_STATUSES = new Set<MasteryStatus>(['unchecked', 'needs-refresh', 'solid']);
const noopSubscribe = () => () => {};

function createInitialState(session: StudentSession | null = null): PortalState {
  return {
    session,
    academicProfile: { ...DEFAULT_ACADEMIC_PROFILE },
    learningProfile: createDefaultLearningProfile(session?.studentId ?? ''),
    assessmentAttempts: [],
    savedResourceIds: [],
    exploreFilter: 'topics',
    activeStage: session ? 'home' : 'topics',
    activeView: 'dashboard',
    selectedTopicId: 'gradient-descent',
    activeStudioTab: 'understand',
    returnStack: [],
    nodeMastery: { ...INITIAL_NODE_MASTERY },
    capabilityProfiles: {},
    capabilityHistory: {},
    masteryResults: {},
    masteryHistory: {},
    quiz1Deadlines: {},
    quiz1Drafts: {},
    completedRepairUnits: {},
    dismissedRepairUnits: {},
    visitedTopics: [],
    dailyQuests: {},
    completedDiagnostics: [],
    diagnosticHistory: {},
    lostSignals: [],
    sidebarCollapsed: false,
  };
}

const INITIAL_STATE: PortalState = createInitialState(null);

let cachedSnapshotKey: string | null | undefined;
let cachedParsedState: PortalState = INITIAL_STATE;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeSession(value: unknown): StudentSession | null {
  if (!isPlainObject(value)) return null;
  if (
    typeof value.studentId === 'string' &&
    value.studentId.trim().length > 0 &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.loggedInAt === 'string'
  ) {
    return {
      studentId: value.studentId,
      name: value.name,
      email: value.email,
      loggedInAt: value.loggedInAt,
      mode: value.mode === 'supervised-pilot' ? 'supervised-pilot' : 'demo',
    };
  }
  return null;
}

function sanitizeAcademicProfile(value: unknown): AcademicProfile {
  if (!isPlainObject(value)) return { ...DEFAULT_ACADEMIC_PROFILE };
  const validFormats = new Set(['text', 'visual', 'flashcards', 'audio', 'video', 'no-preference']);
  const rawFormats = Array.isArray(value.formatPreferences)
    ? value.formatPreferences.filter(
        (f): f is AcademicProfile['formatPreferences'][number] =>
          typeof f === 'string' && validFormats.has(f)
      )
    : ['no-preference' as const];

  const timing =
    value.timingPreference === 'extended' || value.timingPreference === 'untimed'
      ? value.timingPreference
      : 'standard';

  return {
    year: typeof value.year === 'string' && value.year.trim() ? value.year : DEFAULT_ACADEMIC_PROFILE.year,
    semester:
      typeof value.semester === 'string' && value.semester.trim()
        ? value.semester
        : DEFAULT_ACADEMIC_PROFILE.semester,
    subjectId:
      typeof value.subjectId === 'string' && value.subjectId.trim()
        ? value.subjectId
        : DEFAULT_ACADEMIC_PROFILE.subjectId,
    catalogLabel:
      typeof value.catalogLabel === 'string' && value.catalogLabel.trim()
        ? value.catalogLabel
        : DEFAULT_ACADEMIC_PROFILE.catalogLabel,
    completedOnboarding: value.completedOnboarding === true,
    formatPreferences: rawFormats.length > 0 ? rawFormats : ['no-preference'],
    timingPreference: timing,
    aiConsentAccepted: value.aiConsentAccepted === true,
  };
}

function sanitizePlainRecord<T>(value: unknown): Record<string, T> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, T> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isPlainObject(entry)) {
      result[key] = entry as T;
    }
  }
  return result;
}

function sanitizeArrayRecord<T>(value: unknown): Record<string, T[]> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, T[]> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (Array.isArray(entry)) {
      result[key] = entry as T[];
    }
  }
  return result;
}

function getUserStateKey(studentId: string): string {
  return `${USER_STATE_PREFIX}${studentId}`;
}

function parseStateFromRaw(raw: string | null, session: StudentSession | null): PortalState {
  if (!raw) return createInitialState(session);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return createInitialState(session);
    }

    const parsedSession = session ?? sanitizeSession(parsed.session);
    if (!parsedSession) {
      return createInitialState(null);
    }

    const activeStage: ActiveStage =
      typeof parsed.activeStage === 'string' && VALID_STAGES.has(parsed.activeStage as ActiveStage)
        ? (parsed.activeStage as ActiveStage)
        : 'home';
    const activeStudioTab: StudioTab =
      typeof parsed.activeStudioTab === 'string' &&
      VALID_TABS.has(parsed.activeStudioTab as StudioTab)
        ? (parsed.activeStudioTab as StudioTab)
        : 'understand';
    const activeView: PortalState['activeView'] =
      typeof parsed.activeView === 'string' &&
      VALID_VIEWS.has(parsed.activeView as PortalState['activeView'])
        ? (parsed.activeView as PortalState['activeView'])
        : activeStage === 'studio' || activeStage === 'quiz2'
        ? 'studio'
        : 'dashboard';
    const selectedTopicId: TopicId =
      typeof parsed.selectedTopicId === 'string' && VALID_TOPIC_IDS.has(parsed.selectedTopicId)
        ? (parsed.selectedTopicId as TopicId)
        : 'gradient-descent';

    const nodeMastery: Record<string, MasteryStatus> = { ...INITIAL_NODE_MASTERY };
    if (isPlainObject(parsed.nodeMastery)) {
      for (const [key, val] of Object.entries(parsed.nodeMastery)) {
        if (
          VALID_TOPIC_IDS.has(key) &&
          typeof val === 'string' &&
          VALID_MASTERY_STATUSES.has(val as MasteryStatus)
        ) {
          nodeMastery[key] = val as MasteryStatus;
        }
      }
    }

    const quiz1Deadlines: Record<string, number> = {};
    if (isPlainObject(parsed.quiz1Deadlines)) {
      for (const [key, val] of Object.entries(parsed.quiz1Deadlines)) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          quiz1Deadlines[key] = val;
        }
      }
    }

    const returnStack: NavigationReturnEntry[] = Array.isArray(parsed.returnStack)
      ? parsed.returnStack
          .filter(
            (item): item is NavigationReturnEntry =>
              isPlainObject(item) &&
              typeof item.topicId === 'string' &&
              VALID_TOPIC_IDS.has(item.topicId) &&
              typeof item.stage === 'string' &&
              VALID_STAGES.has(item.stage as ActiveStage) &&
              typeof item.label === 'string'
          )
          .slice(0, 8)
      : [];

    const visitedTopics: TopicId[] = Array.isArray(parsed.visitedTopics)
      ? parsed.visitedTopics.filter(
          (t): t is TopicId => typeof t === 'string' && VALID_TOPIC_IDS.has(t)
        )
      : [];

    const academicProfile = sanitizeAcademicProfile(parsed.academicProfile);

    // Never import another user's or demo account's personalization attempts into this user's state
    const assessmentAttempts: AssessmentAttempt[] = Array.isArray(parsed.assessmentAttempts)
      ? parsed.assessmentAttempts.filter(
          (item): item is AssessmentAttempt =>
            isPlainObject(item) &&
            typeof item.id === 'string' &&
            typeof item.kind === 'string' &&
            Array.isArray(item.itemIds) &&
            Array.isArray(item.responses) &&
            (typeof item.ownerId !== 'string' ||
              item.ownerId === '' ||
              item.ownerId === parsedSession.studentId)
        )
      : [];

    const savedResourceIds: string[] = Array.isArray(parsed.savedResourceIds)
      ? Array.from(
          new Set(
            parsed.savedResourceIds.filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0
            )
          )
        ).slice(0, 100)
      : [];

    const exploreFilter: ExploreSection =
      parsed.exploreFilter === 'resources' || activeStage === 'resources' ? 'resources' : 'topics';

    const learningProfile = migrateLearningProfile({
      ownerId: parsedSession.studentId,
      rawLearningProfile: parsed.learningProfile,
      academicProfile,
      attempts: assessmentAttempts,
    });

    return {
      session: parsedSession,
      academicProfile,
      learningProfile,
      assessmentAttempts,
      savedResourceIds,
      exploreFilter,
      activeStage: activeStage === 'resources' ? 'topics' : activeStage,
      activeView,
      selectedTopicId,
      activeStudioTab,
      returnStack,
      nodeMastery,
      capabilityProfiles: sanitizePlainRecord<CapabilityProfile>(parsed.capabilityProfiles),
      capabilityHistory: sanitizeArrayRecord<CapabilityProfile>(parsed.capabilityHistory),
      masteryResults: sanitizePlainRecord<MasteryResult>(parsed.masteryResults),
      masteryHistory: sanitizeArrayRecord<MasteryResult>(parsed.masteryHistory),
      quiz1Deadlines,
      quiz1Drafts: sanitizePlainRecord<Quiz1AttemptDraft>(parsed.quiz1Drafts),
      completedRepairUnits: sanitizeArrayRecord<string>(parsed.completedRepairUnits),
      dismissedRepairUnits: sanitizeArrayRecord<string>(parsed.dismissedRepairUnits),
      visitedTopics,
      dailyQuests: sanitizePlainRecord<DailyQuestRecord>(parsed.dailyQuests),
      completedDiagnostics: Array.isArray(parsed.completedDiagnostics)
        ? parsed.completedDiagnostics.filter((item): item is string => typeof item === 'string')
        : [],
      diagnosticHistory: sanitizePlainRecord<DiagnosticResultRecord>(parsed.diagnosticHistory),
      lostSignals: Array.isArray(parsed.lostSignals)
        ? parsed.lostSignals.filter((item): item is LostSignalEvent => isPlainObject(item))
        : [],
      sidebarCollapsed: parsed.sidebarCollapsed === true,
    };
  } catch {
    return createInitialState(session);
  }
}

function readPortalSnapshot(): PortalState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const rawSession = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!rawSession) {
      const anonRaw = window.localStorage.getItem(ANON_STATE_KEY);
      if (anonRaw) {
        const compositeKey = `anon::${anonRaw}`;
        if (compositeKey === cachedSnapshotKey) return cachedParsedState;
        cachedSnapshotKey = compositeKey;
        const parsed = JSON.parse(anonRaw) as PortalState;
        cachedParsedState = isPlainObject(parsed) ? { ...INITIAL_STATE, ...parsed, session: null } : INITIAL_STATE;
        return cachedParsedState;
      }
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const compositeKey = `legacy::${legacyRaw}`;
        if (compositeKey === cachedSnapshotKey) return cachedParsedState;
        cachedSnapshotKey = compositeKey;
        cachedParsedState = parseStateFromRaw(legacyRaw, null);
        return cachedParsedState;
      }
      cachedSnapshotKey = 'empty';
      cachedParsedState = INITIAL_STATE;
      return cachedParsedState;
    }

    const session = sanitizeSession(JSON.parse(rawSession));
    if (!session) {
      cachedSnapshotKey = 'invalid-session';
      cachedParsedState = INITIAL_STATE;
      return cachedParsedState;
    }

    const userRaw = window.localStorage.getItem(getUserStateKey(session.studentId));
    const compositeKey = `${session.studentId}::${rawSession}::${userRaw ?? ''}`;
    if (compositeKey === cachedSnapshotKey) return cachedParsedState;

    cachedSnapshotKey = compositeKey;
    cachedParsedState = parseStateFromRaw(userRaw, session);
    return cachedParsedState;
  } catch {
    cachedSnapshotKey = 'error';
    cachedParsedState = INITIAL_STATE;
    return INITIAL_STATE;
  }
}

function writePortalState(next: PortalState) {
  if (typeof window === 'undefined') return;
  try {
    if (!next.session) {
      window.localStorage.removeItem(ACTIVE_SESSION_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      const isFresh =
        next.activeStage === INITIAL_STATE.activeStage &&
        next.selectedTopicId === INITIAL_STATE.selectedTopicId &&
        next.exploreFilter === INITIAL_STATE.exploreFilter &&
        next.savedResourceIds.length === 0 &&
        next.assessmentAttempts.length === 0 &&
        next.learningProfile.initialStatus === 'not_started' &&
        next.learningProfile.goals.length === 0 &&
        Object.keys(next.capabilityProfiles).length === 0 &&
        Object.keys(next.masteryResults).length === 0 &&
        Object.keys(next.quiz1Deadlines).length === 0 &&
        Object.values(next.nodeMastery).every((v) => v === 'unchecked');
      if (isFresh) {
        window.localStorage.removeItem(ANON_STATE_KEY);
        cachedSnapshotKey = 'empty';
        cachedParsedState = INITIAL_STATE;
      } else {
        const anonJson = JSON.stringify(next);
        window.localStorage.setItem(ANON_STATE_KEY, anonJson);
        cachedSnapshotKey = `anon::${anonJson}`;
        cachedParsedState = next;
      }
    } else {
      window.localStorage.removeItem(ANON_STATE_KEY);
      const sessionJson = JSON.stringify(next.session);
      const stateJson = JSON.stringify(next);
      window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionJson);
      window.localStorage.setItem(getUserStateKey(next.session.studentId), stateJson);
      cachedSnapshotKey = `${next.session.studentId}::${sessionJson}::${stateJson}`;
      cachedParsedState = next;
    }
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore storage quota errors in sandboxed tabs
  }
}

function subscribePortalStore(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  window.addEventListener('storage', onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

function readGroqKeySnapshot(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(GROQ_KEY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function subscribeGroqKey(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  window.addEventListener('storage', onChange);
  window.addEventListener(GROQ_KEY_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(GROQ_KEY_EVENT, onChange);
  };
}

interface PortalContextValue {
  state: PortalState;
  hydrated: boolean;
  supabaseEnabled: boolean;
  groqApiKey: string;
  login: (
    email: string,
    password: string
  ) => { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string };
  loginSupervisedPilot: (
    participantCode: string,
    displayName?: string
  ) => { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string };
  loginWithSupabase: (
    email: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  signUpWithSupabase: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: true; needsEmailConfirmation: boolean } | { ok: false; error: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: (wipeUserData?: boolean) => void;
  updateAcademicProfile: (patch: Partial<AcademicProfile>) => void;
  selectTopic: (topicId: TopicId, stage?: ActiveStage, tab?: StudioTab) => void;
  setActiveStage: (stage: ActiveStage) => void;
  setStudioTab: (tab: StudioTab) => void;
  pushReturnContext: (entry: NavigationReturnEntry) => void;
  popReturnContext: () => void;
  clearReturnStack: () => void;
  startQuiz1Timer: (topicId: TopicId, durationSeconds?: number) => number;
  clearQuiz1Timer: (topicId: TopicId) => void;
  saveQuiz1Draft: (draft: Quiz1AttemptDraft) => void;
  clearQuiz1Draft: (topicId: TopicId) => void;
  setCapabilityProfile: (profile: CapabilityProfile, responses?: ResponseEvidence[]) => void;
  setMasteryResult: (result: MasteryResult) => void;
  toggleRepairUnitComplete: (topicId: TopicId, unitId: string) => void;
  dismissRepairUnit: (topicId: TopicId, unitId: string) => void;
  getOrCreateTodayQuest: () => DailyQuestRecord;
  updateDailyQuest: (quest: DailyQuestRecord) => void;
  setGroqApiKey: (key: string) => void;
  resetProgress: () => void;
  resetDemoState: () => void;
  // Stage 2 Personalization API
  conceptEvidence: Record<string, ConceptEvidenceSummary>;
  recommendation: Recommendation;
  activeInitialAttempt: AssessmentAttempt | null;
  setLearningGoalsAndFormats: (
    goals: LearningGoal[],
    formatPreferences: PersonalizationFormatPreference[],
    timingPreference?: TimingMode
  ) => void;
  startInitialAssessment: (options?: { timingPreference?: TimingMode; isRetake?: boolean }) => AssessmentAttempt;
  recordInitialResponse: (input: {
    itemId: string;
    selectedOptionId?: string;
    unknown?: boolean;
    confidence?: Confidence;
    timeMs?: number;
  }) => EngineResult;
  advanceInitialAssessment: () => QuestionItem | null;
  submitInitialAssessment: () => AssessmentAttempt | null;
  abandonInitialAssessment: () => void;
  skipPersonalization: () => void;
  toggleSavedResource: (resourceId: string) => void;
  openExploreSection: (section: ExploreSection) => void;
  updateLastLearningLocation: (topicId: TopicId, section: WorkspaceSection) => void;
  diagnosticModalTopicId: string | null;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveView: (view: PortalState['activeView']) => void;
  openTopicStudio: (topicId: string, tab?: StudioTab) => void;
  openDiagnostic: (topicId: string) => void;
  closeDiagnostic: () => void;
  submitDiagnostic: (topicId: string, selectedAnswers: number[]) => DiagnosticResultRecord;
  markNodeSolid: (nodeId: string) => void;
  logLostSignal: (topicId: string, stepId: string, symbol: string) => void;
  toggleSidebar: () => void;
  readinessScore: number;
  activeGapNodes: TopicNode[];
  recommendedTopic: TopicNode;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function computeReadiness(mastery: Record<string, MasteryStatus>): number {
  const solidCount = FOUNDATION_NODES.filter((n) => mastery[n.id] === 'solid').length;
  return Math.round((solidCount / FOUNDATION_NODES.length) * 100);
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribePortalStore,
    readPortalSnapshot,
    () => INITIAL_STATE
  );
  const groqApiKey = useSyncExternalStore(
    subscribeGroqKey,
    readGroqKeySnapshot,
    () => ''
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const [diagnosticModalTopicId, setDiagnosticModalTopicId] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const supabaseEnabled = isSupabaseConfigured();

  const hydrateFromCloudProfile = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        user?: { id: string; email: string; name: string };
        profile?: Record<string, unknown> | null;
        attempts?: Array<Record<string, unknown>>;
        dailyQuests?: Array<Record<string, unknown>>;
      };
      if (!data.user?.id) return;

      const cloudSession: StudentSession = {
        studentId: data.user.id,
        name: data.user.name || 'Student',
        email: data.user.email || '',
        loggedInAt: new Date().toISOString(),
        mode: 'supervised-pilot',
      };

      const cloudProfileRow = data.profile;
      const rawPrefs = cloudProfileRow?.preferences as
        | { formatPreferences?: AcademicProfile['formatPreferences'] }
        | undefined;

      const cloudAcademic: AcademicProfile = {
        year: (cloudProfileRow?.year as string) || DEFAULT_ACADEMIC_PROFILE.year,
        semester: (cloudProfileRow?.semester as string) || DEFAULT_ACADEMIC_PROFILE.semester,
        subjectId: (cloudProfileRow?.subject_id as string) || DEFAULT_ACADEMIC_PROFILE.subjectId,
        catalogLabel: DEFAULT_ACADEMIC_PROFILE.catalogLabel,
        completedOnboarding: cloudProfileRow?.completed_onboarding === true,
        formatPreferences:
          Array.isArray(rawPrefs?.formatPreferences) && rawPrefs.formatPreferences.length > 0
            ? rawPrefs.formatPreferences
            : ['no-preference'],
        timingPreference:
          cloudProfileRow?.timing_mode === 'extended' || cloudProfileRow?.timing_mode === 'untimed'
            ? cloudProfileRow.timing_mode
            : 'standard',
        aiConsentAccepted: cloudProfileRow?.ai_consent_accepted === true,
      };

      const capabilityProfiles: Record<string, CapabilityProfile> = {};
      const masteryResults: Record<string, MasteryResult> = {};
      const nodeMastery: Record<string, MasteryStatus> = { ...INITIAL_NODE_MASTERY };

      for (const att of data.attempts ?? []) {
        const topicId = String(att.topic_id ?? '');
        if (!VALID_TOPIC_IDS.has(topicId)) continue;
        if (att.kind === 'quiz1' && att.evidence && !capabilityProfiles[topicId]) {
          capabilityProfiles[topicId] = att.evidence as CapabilityProfile;
        }
        if (att.kind === 'quiz2' && att.evidence && !masteryResults[topicId]) {
          const m = att.evidence as MasteryResult;
          masteryResults[topicId] = m;
          nodeMastery[topicId] = m.passed ? 'solid' : 'needs-refresh';
        }
      }

      const current = readPortalSnapshot();
      const base =
        current.session?.studentId === cloudSession.studentId
          ? current
          : createInitialState(cloudSession);

      const mergedCapability = { ...base.capabilityProfiles, ...capabilityProfiles };
      const mergedMastery = { ...base.masteryResults, ...masteryResults };
      const cloudSavedResources = Array.isArray(cloudProfileRow?.saved_resource_ids)
        ? (cloudProfileRow.saved_resource_ids as string[])
        : base.savedResourceIds;
      const migratedLearningProfile = migrateLearningProfile({
        ownerId: cloudSession.studentId,
        rawLearningProfile: cloudProfileRow?.learning_profile ?? base.learningProfile,
        academicProfile: cloudAcademic,
        attempts: base.assessmentAttempts,
      });

      writePortalState({
        ...base,
        session: cloudSession,
        academicProfile: cloudAcademic,
        learningProfile: migratedLearningProfile,
        savedResourceIds: cloudSavedResources,
        activeStage:
          current.session?.studentId === cloudSession.studentId
            ? current.activeStage
            : cloudAcademic.completedOnboarding || migratedLearningProfile.initialStatus !== 'not_started'
            ? 'home'
            : 'onboarding',
        capabilityProfiles: mergedCapability,
        masteryResults: mergedMastery,
        nodeMastery: { ...base.nodeMastery, ...nodeMastery },
      });
    } catch {
      // Network error during cloud hydration does not crash the app
    }
  }, []);

  useEffect(() => {
    if (!supabaseEnabled) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    void hydrateFromCloudProfile();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void hydrateFromCloudProfile();
      } else if (event === 'SIGNED_OUT') {
        writePortalState(createInitialState(null));
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [hydrateFromCloudProfile, supabaseEnabled]);

  const updatePortalState = useCallback((updater: (prev: PortalState) => PortalState) => {
    const current = readPortalSnapshot();
    const next = updater(current);
    writePortalState(next);
  }, []);

  // Sync URL query params for deep links & predictable browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      const urlStage = params.get('stage');
      const urlTopic = params.get('topic');
      const urlTab = params.get('tab');

      if (!urlStage && !urlTopic && !urlTab) return;

      const current = readPortalSnapshot();
      if (!current.session) return;

      const nextStage: ActiveStage =
        urlStage && VALID_STAGES.has(urlStage as ActiveStage)
          ? (urlStage as ActiveStage)
          : current.activeStage;
      const nextTopic: TopicId =
        urlTopic && VALID_TOPIC_IDS.has(urlTopic)
          ? (urlTopic as TopicId)
          : current.selectedTopicId;
      const nextTab: StudioTab =
        urlTab && VALID_TABS.has(urlTab as StudioTab)
          ? (urlTab as StudioTab)
          : current.activeStudioTab;

      if (
        nextStage !== current.activeStage ||
        nextTopic !== current.selectedTopicId ||
        nextTab !== current.activeStudioTab
      ) {
        writePortalState({
          ...current,
          activeStage: nextStage,
          selectedTopicId: nextTopic,
          activeStudioTab: nextTab,
          activeView: nextStage === 'studio' || nextStage === 'quiz2' ? 'studio' : 'dashboard',
        });
      }
    };

    applyUrlParams();
    window.addEventListener('popstate', applyUrlParams);
    return () => window.removeEventListener('popstate', applyUrlParams);
  }, []);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const syncBrowserUrl = useCallback(
    (stage: ActiveStage, topicId: TopicId, tab?: StudioTab) => {
      if (typeof window === 'undefined') return;
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('stage', stage);
        url.searchParams.set('topic', topicId);
        if (stage === 'studio' && tab) {
          url.searchParams.set('tab', tab);
        } else {
          url.searchParams.delete('tab');
        }
        if (url.toString() !== window.location.href) {
          window.history.pushState({}, '', url.toString());
        }
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    },
    []
  );

  const clearUrlParams = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('stage');
      url.searchParams.delete('topic');
      url.searchParams.delete('tab');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history restrictions
    }
  }, []);

  const loadOrCreateUserSession = useCallback(
    (student: Omit<StudentCredentials, 'password'>) => {
      clearUrlParams();
      const nextSession: StudentSession = {
        studentId: student.studentId,
        name: student.name,
        email: student.email,
        loggedInAt: new Date().toISOString(),
        mode: student.mode,
      };

      // Load existing user-scoped state if present, otherwise fresh state
      let existingUserState: PortalState | null = null;
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(getUserStateKey(student.studentId));
          if (raw) {
            existingUserState = parseStateFromRaw(raw, nextSession);
          }
        } catch {
          existingUserState = null;
        }
      }

      const base = existingUserState ?? createInitialState(nextSession);
      const landingStage: ActiveStage =
        base.academicProfile.completedOnboarding ||
        base.learningProfile.initialStatus !== 'not_started'
          ? 'home'
          : 'onboarding';

      writePortalState({
        ...base,
        session: nextSession,
        learningProfile: {
          ...base.learningProfile,
          ownerId: nextSession.studentId,
        },
        activeStage: landingStage,
        activeView: 'dashboard',
      });
    },
    [clearUrlParams]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const result = authenticateStudent(email, password);
      if (!result.ok) return result;
      loadOrCreateUserSession(result.student);
      return result;
    },
    [loadOrCreateUserSession]
  );

  const loginSupervisedPilot = useCallback(
    (participantCode: string, displayName?: string) => {
      const result = authenticateSupervisedParticipant(participantCode, displayName);
      if (!result.ok) return result;
      loadOrCreateUserSession(result.student);
      return result;
    },
    [loadOrCreateUserSession]
  );

  const loginWithSupabase = useCallback(
    async (email: string, password: string) => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return { ok: false as const, error: 'Supabase is not configured in this environment.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { ok: false as const, error: error.message };
      }
      await hydrateFromCloudProfile();
      return { ok: true as const };
    },
    [hydrateFromCloudProfile]
  );

  const signUpWithSupabase = useCallback(
    async (email: string, password: string, displayName: string) => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        return { ok: false as const, error: 'Supabase is not configured in this environment.' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() || email.trim().split('@')[0] },
        },
      });
      if (error) {
        return { ok: false as const, error: error.message };
      }
      const needsEmailConfirmation = !data.session;
      if (data.session) {
        await hydrateFromCloudProfile();
      }
      return { ok: true as const, needsEmailConfirmation };
    },
    [hydrateFromCloudProfile]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false as const, error: 'Supabase is not configured in this environment.' };
    }
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      return { ok: false as const, error: error.message };
    }
    return { ok: true as const };
  }, []);

  const logout = useCallback((wipeUserData = false) => {
    const current = readPortalSnapshot();
    clearUrlParams();
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      void supabase?.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(GROQ_KEY_STORAGE_KEY);
        window.dispatchEvent(new Event(GROQ_KEY_EVENT));
        if (wipeUserData && current.session?.studentId) {
          window.localStorage.removeItem(getUserStateKey(current.session.studentId));
        }
      } catch {
        // Ignore storage errors
      }
    }
    writePortalState(createInitialState(null));
    setDiagnosticModalTopicId(null);
    setCommandPaletteOpen(false);
  }, [clearUrlParams]);

  const updateAcademicProfile = useCallback(
    (patch: Partial<AcademicProfile>) => {
      updatePortalState((prev) => ({
        ...prev,
        academicProfile: {
          ...prev.academicProfile,
          ...patch,
        },
      }));
      if (isSupabaseConfigured()) {
        void fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        }).catch(() => {});
      }
    },
    [updatePortalState]
  );

  const selectTopic = useCallback(
    (topicId: TopicId, stage?: ActiveStage, tab?: StudioTab) => {
      if (!VALID_TOPIC_IDS.has(topicId)) return;
      updatePortalState((prev) => {
        const nextStage = stage === 'resources' ? 'topics' : (stage ?? prev.activeStage);
        const nextTab = tab ?? prev.activeStudioTab;
        const visitedTopics = prev.visitedTopics.includes(topicId)
          ? prev.visitedTopics
          : [topicId, ...prev.visitedTopics].slice(0, 10);
        syncBrowserUrl(nextStage, topicId, nextTab);
        const lastSection: WorkspaceSection =
          nextTab === 'experiment' || nextTab === 'review' ? 'practice' : 'learn';
        return {
          ...prev,
          selectedTopicId: topicId,
          activeStage: nextStage,
          activeStudioTab: nextTab,
          exploreFilter: stage === 'resources' ? 'resources' : prev.exploreFilter,
          activeView: nextStage === 'studio' || nextStage === 'quiz2' || nextStage === 'overview' ? 'studio' : 'dashboard',
          visitedTopics,
          learningProfile: {
            ...prev.learningProfile,
            lastTopicId: topicId,
            lastSection: nextStage === 'studio' ? lastSection : prev.learningProfile.lastSection,
          },
        };
      });
    },
    [syncBrowserUrl, updatePortalState]
  );

  const setActiveStage = useCallback(
    (stage: ActiveStage) => {
      if (!VALID_STAGES.has(stage)) return;
      updatePortalState((prev) => {
        const normalizedStage: ActiveStage = stage === 'resources' ? 'topics' : stage;
        const nextExploreFilter: ExploreSection =
          stage === 'resources' ? 'resources' : stage === 'topics' ? prev.exploreFilter : prev.exploreFilter;
        syncBrowserUrl(normalizedStage, prev.selectedTopicId, prev.activeStudioTab);
        return {
          ...prev,
          activeStage: normalizedStage,
          exploreFilter: nextExploreFilter,
          activeView:
            normalizedStage === 'studio' || normalizedStage === 'quiz2' || normalizedStage === 'overview'
              ? 'studio'
              : 'dashboard',
        };
      });
    },
    [syncBrowserUrl, updatePortalState]
  );

  const setStudioTab = useCallback(
    (tab: StudioTab) => {
      if (!VALID_TABS.has(tab)) return;
      updatePortalState((prev) => {
        syncBrowserUrl(prev.activeStage, prev.selectedTopicId, tab);
        return {
          ...prev,
          activeStudioTab: tab,
        };
      });
    },
    [syncBrowserUrl, updatePortalState]
  );

  const pushReturnContext = useCallback(
    (entry: NavigationReturnEntry) => {
      updatePortalState((prev) => ({
        ...prev,
        returnStack: [...prev.returnStack, entry].slice(-8),
      }));
    },
    [updatePortalState]
  );

  const popReturnContext = useCallback(() => {
    updatePortalState((prev) => {
      if (prev.returnStack.length === 0) {
        return { ...prev, activeStage: 'topics', activeView: 'dashboard' };
      }
      const nextStack = prev.returnStack.slice(0, -1);
      const target = prev.returnStack[prev.returnStack.length - 1];
      syncBrowserUrl(target.stage, target.topicId, target.studioTab ?? prev.activeStudioTab);
      return {
        ...prev,
        returnStack: nextStack,
        selectedTopicId: target.topicId,
        activeStage: target.stage,
        activeStudioTab: target.studioTab ?? prev.activeStudioTab,
        activeView: target.stage === 'studio' || target.stage === 'quiz2' ? 'studio' : 'dashboard',
      };
    });
  }, [syncBrowserUrl, updatePortalState]);

  const clearReturnStack = useCallback(() => {
    updatePortalState((prev) => ({
      ...prev,
      returnStack: [],
    }));
  }, [updatePortalState]);

  const startQuiz1Timer = useCallback(
    (topicId: TopicId, durationSeconds = QUIZ1_DEFAULT_DURATION_SECONDS) => {
      const current = readPortalSnapshot();
      const existing = current.quiz1Deadlines[topicId];
      if (typeof existing === 'number' && existing > Date.now()) {
        return existing;
      }
      const deadline = Date.now() + Math.max(1, durationSeconds) * 1000;
      updatePortalState((prev) => ({
        ...prev,
        quiz1Deadlines: {
          ...prev.quiz1Deadlines,
          [topicId]: deadline,
        },
      }));
      return deadline;
    },
    [updatePortalState]
  );

  const clearQuiz1Timer = useCallback(
    (topicId: TopicId) => {
      updatePortalState((prev) => {
        const nextDeadlines = { ...prev.quiz1Deadlines };
        delete nextDeadlines[topicId];
        return {
          ...prev,
          quiz1Deadlines: nextDeadlines,
        };
      });
    },
    [updatePortalState]
  );

  const saveQuiz1Draft = useCallback(
    (draft: Quiz1AttemptDraft) => {
      updatePortalState((prev) => ({
        ...prev,
        quiz1Drafts: {
          ...prev.quiz1Drafts,
          [draft.topicId]: draft,
        },
      }));
    },
    [updatePortalState]
  );

  const clearQuiz1Draft = useCallback(
    (topicId: TopicId) => {
      updatePortalState((prev) => {
        const nextDrafts = { ...prev.quiz1Drafts };
        delete nextDrafts[topicId];
        return {
          ...prev,
          quiz1Drafts: nextDrafts,
        };
      });
    },
    [updatePortalState]
  );

  const setCapabilityProfile = useCallback(
    (profile: CapabilityProfile, responses?: ResponseEvidence[]) => {
      updatePortalState((prev) => {
        const nextDeadlines = { ...prev.quiz1Deadlines };
        delete nextDeadlines[profile.topicId];
        const nextDrafts = { ...prev.quiz1Drafts };
        delete nextDrafts[profile.topicId];
        const priorMastered =
          prev.masteryResults[profile.topicId]?.passed === true ||
          prev.nodeMastery[profile.topicId] === 'solid';
        const nextStatus: MasteryStatus = priorMastered
          ? 'solid'
          : profile.level === 'Advanced' && profile.weakConcepts.length === 0
          ? 'unchecked'
          : 'needs-refresh';
        const prevHist = prev.capabilityHistory[profile.topicId] ?? [];

        let nextAttempts = prev.assessmentAttempts;
        if (responses && responses.length > 0) {
          const attId = profile.attemptId ?? `diag-${profile.topicId}-${Date.now()}`;
          const newAttempt: AssessmentAttempt = {
            id: attId,
            ownerId: prev.session?.studentId ?? '',
            kind: 'topic_diagnostic',
            topicId: profile.topicId,
            bankVersion: profile.formVersion ?? 'q1-v2.0',
            seed: profile.topicId,
            goals: prev.learningProfile.goals,
            itemIds: responses.map((r) => r.itemId),
            status: 'submitted',
            responses,
            startedAt: profile.completedAt,
            submittedAt: profile.completedAt,
            minItems: responses.length,
            maxItems: responses.length,
          };
          nextAttempts = [
            newAttempt,
            ...prev.assessmentAttempts.filter((a) => a.id !== attId),
          ].slice(0, 40);
        }

        return {
          ...prev,
          capabilityProfiles: {
            ...prev.capabilityProfiles,
            [profile.topicId]: profile,
          },
          capabilityHistory: {
            ...prev.capabilityHistory,
            [profile.topicId]: [profile, ...prevHist].slice(0, 10),
          },
          assessmentAttempts: nextAttempts,
          quiz1Deadlines: nextDeadlines,
          quiz1Drafts: nextDrafts,
          nodeMastery: {
            ...prev.nodeMastery,
            [profile.topicId]: nextStatus,
          },
        };
      });
    },
    [updatePortalState]
  );

  const setMasteryResult = useCallback(
    (result: MasteryResult) => {
      updatePortalState((prev) => {
        const prevHist = prev.masteryHistory[result.topicId] ?? [];
        let nextAttempts = prev.assessmentAttempts;
        if (result.questionResults.length > 0) {
          const attId = result.attemptId ?? `check-${result.topicId}-${Date.now()}`;
          const responses: ResponseEvidence[] = result.questionResults.map((qr) => ({
            itemId: qr.questionId,
            itemVersion: result.formVersion ?? 'v1',
            conceptId: result.topicId,
            selectedOptionId: String(qr.selectedIndex),
            outcome: qr.isCorrect ? 'correct' : 'incorrect',
            assisted: false,
            answeredAt: result.completedAt,
          }));
          const newAttempt: AssessmentAttempt = {
            id: attId,
            ownerId: prev.session?.studentId ?? '',
            kind: 'independent_check',
            topicId: result.topicId,
            bankVersion: result.formVersion ?? 'v1',
            seed: result.topicId,
            goals: prev.learningProfile.goals,
            itemIds: responses.map((r) => r.itemId),
            status: 'submitted',
            responses,
            startedAt: result.completedAt,
            submittedAt: result.completedAt,
            minItems: responses.length,
            maxItems: responses.length,
          };
          nextAttempts = [
            newAttempt,
            ...prev.assessmentAttempts.filter((a) => a.id !== attId),
          ].slice(0, 40);
        }

        return {
          ...prev,
          masteryResults: {
            ...prev.masteryResults,
            [result.topicId]: result,
          },
          masteryHistory: {
            ...prev.masteryHistory,
            [result.topicId]: [result, ...prevHist].slice(0, 10),
          },
          assessmentAttempts: nextAttempts,
          nodeMastery: {
            ...prev.nodeMastery,
            [result.topicId]: result.passed ? 'solid' : 'needs-refresh',
          },
        };
      });
    },
    [updatePortalState]
  );

  const toggleRepairUnitComplete = useCallback(
    (topicId: TopicId, unitId: string) => {
      updatePortalState((prev) => {
        const list = prev.completedRepairUnits[topicId] ?? [];
        const exists = list.includes(unitId);
        const nextList = exists ? list.filter((id) => id !== unitId) : [...list, unitId];
        return {
          ...prev,
          completedRepairUnits: {
            ...prev.completedRepairUnits,
            [topicId]: nextList,
          },
        };
      });
    },
    [updatePortalState]
  );

  const dismissRepairUnit = useCallback(
    (topicId: TopicId, unitId: string) => {
      updatePortalState((prev) => {
        const list = prev.dismissedRepairUnits[topicId] ?? [];
        if (list.includes(unitId)) return prev;
        return {
          ...prev,
          dismissedRepairUnits: {
            ...prev.dismissedRepairUnits,
            [topicId]: [...list, unitId],
          },
        };
      });
    },
    [updatePortalState]
  );

  const getOrCreateTodayQuest = useCallback((): DailyQuestRecord => {
    const current = readPortalSnapshot();
    const dateKey = getQuestDateKey(new Date(), DAILY_QUEST_TIMEZONE);
    const existing = current.dailyQuests[dateKey];
    if (existing) return existing;

    const studentId = current.session?.studentId ?? 'anonymous-local';
    const created = createDailyQuestRecord(
      studentId,
      dateKey,
      current.capabilityProfiles,
      current.academicProfile.timingPreference,
      DAILY_QUEST_TIMEZONE
    );

    if (current.session) {
      writePortalState({
        ...current,
        dailyQuests: {
          ...current.dailyQuests,
          [dateKey]: created,
        },
      });
    }
    return created;
  }, []);

  const updateDailyQuest = useCallback(
    (quest: DailyQuestRecord) => {
      updatePortalState((prev) => ({
        ...prev,
        dailyQuests: {
          ...prev.dailyQuests,
          [quest.dateKey]: quest,
        },
      }));
      if (isSupabaseConfigured()) {
        const action =
          quest.status === 'in_progress'
            ? 'start'
            : quest.status === 'skipped'
            ? 'skip'
            : quest.status === 'completed' || quest.status === 'expired'
            ? 'submit'
            : null;
        if (action) {
          void fetch('/api/quest/today', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action,
              timingMode: quest.timingMode,
              selectedOption: quest.selectedOption ?? null,
            }),
          }).catch(() => {});
        }
      }
    },
    [updatePortalState]
  );

  const setGroqApiKey = useCallback((key: string) => {
    if (typeof window === 'undefined') return;
    try {
      const trimmed = key.trim();
      if (trimmed) {
        window.sessionStorage.setItem(GROQ_KEY_STORAGE_KEY, trimmed);
      } else {
        window.sessionStorage.removeItem(GROQ_KEY_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(GROQ_KEY_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetProgress = useCallback(() => {
    updatePortalState((prev) => ({
      ...createInitialState(prev.session),
      academicProfile: {
        ...prev.academicProfile,
        completedOnboarding: true,
      },
      learningProfile: createDefaultLearningProfile(prev.session?.studentId ?? ''),
      activeStage: 'home',
      sidebarCollapsed: prev.sidebarCollapsed,
    }));
    setDiagnosticModalTopicId(null);
  }, [updatePortalState]);

  const setLearningGoalsAndFormats = useCallback(
    (
      goals: LearningGoal[],
      formatPreferences: PersonalizationFormatPreference[],
      timingPreference?: TimingMode
    ) => {
      updatePortalState((prev) => {
        const nextAcademic: AcademicProfile = {
          ...prev.academicProfile,
          formatPreferences: mapPersonalizationFormatsToAcademic(formatPreferences),
          timingPreference: timingPreference ?? prev.academicProfile.timingPreference,
          completedOnboarding: true,
        };
        const nextLearningProfile: LearningProfile = {
          ...prev.learningProfile,
          ownerId: prev.session?.studentId ?? prev.learningProfile.ownerId,
          goals: [...goals],
          formatPreferences: [...formatPreferences],
        };
        if (isSupabaseConfigured()) {
          void fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formatPreferences: nextAcademic.formatPreferences,
              timingPreference: nextAcademic.timingPreference,
              completedOnboarding: true,
              learningProfile: nextLearningProfile,
            }),
          }).catch(() => {});
        }
        return {
          ...prev,
          academicProfile: nextAcademic,
          learningProfile: nextLearningProfile,
        };
      });
    },
    [updatePortalState]
  );

  const startInitialAssessment = useCallback(
    (options?: { timingPreference?: TimingMode; isRetake?: boolean }): AssessmentAttempt => {
      const current = readPortalSnapshot();
      const ownerId = current.session?.studentId ?? 'anonymous-local';
      const existingActive = current.assessmentAttempts.find(
        (a) =>
          a.id === current.learningProfile.activeAttemptId &&
          a.kind === 'initial_profile' &&
          a.status === 'in_progress'
      );
      if (existingActive && !options?.isRetake) {
        return existingActive;
      }

      const priorItemIds = Array.from(
        new Set(
          current.assessmentAttempts
            .filter((a) => a.kind === 'initial_profile')
            .flatMap((a) => a.itemIds)
        )
      );
      const timing = options?.timingPreference ?? current.academicProfile.timingPreference;
      const timerSeconds =
        timing === 'untimed' ? null : timing === 'extended' ? 1800 : 900;
      const attemptCount = current.assessmentAttempts.filter(
        (a) => a.kind === 'initial_profile'
      ).length;
      const id = `init-${Date.now()}-${attemptCount + 1}`;
      const attempt = createAttempt({
        id,
        ownerId,
        kind: 'initial_profile',
        goals: current.learningProfile.goals,
        seed: `${ownerId}-${attemptCount + 1}`,
        now: new Date().toISOString(),
        timerSeconds,
        priorItemIds,
      });

      updatePortalState((prev) => ({
        ...prev,
        academicProfile: {
          ...prev.academicProfile,
          completedOnboarding: true,
          timingPreference: timing,
        },
        learningProfile: {
          ...prev.learningProfile,
          ownerId,
          initialStatus: prev.learningProfile.initialStatus === 'completed' ? 'completed' : 'in_progress',
          activeAttemptId: attempt.id,
        },
        assessmentAttempts: [
          attempt,
          ...prev.assessmentAttempts.map((a) =>
            a.kind === 'initial_profile' && a.status === 'in_progress'
              ? abandonAttempt(a, new Date().toISOString())
              : a
          ),
        ].slice(0, 40),
      }));

      return attempt;
    },
    [updatePortalState]
  );

  const recordInitialResponse = useCallback(
    (input: {
      itemId: string;
      selectedOptionId?: string;
      unknown?: boolean;
      confidence?: Confidence;
      timeMs?: number;
    }): EngineResult => {
      let latestResult: EngineResult = {
        attempt: createAttempt({
          id: 'noop',
          ownerId: '',
          kind: 'initial_profile',
          goals: [],
          seed: 'noop',
          now: new Date().toISOString(),
        }),
        error: 'ATTEMPT_CLOSED',
      };

      updatePortalState((prev) => {
        const activeId = prev.learningProfile.activeAttemptId;
        const target = prev.assessmentAttempts.find(
          (a) => a.id === activeId && a.status === 'in_progress'
        );
        if (!target) {
          return prev;
        }
        const res = recordEngineResponse(target, {
          ...input,
          now: new Date().toISOString(),
        });
        latestResult = res;
        if (res.error) return prev;
        return {
          ...prev,
          assessmentAttempts: prev.assessmentAttempts.map((a) =>
            a.id === target.id ? res.attempt : a
          ),
        };
      });

      return latestResult;
    },
    [updatePortalState]
  );

  const advanceInitialAssessment = useCallback((): QuestionItem | null => {
    let nextItem: QuestionItem | null = null;
    updatePortalState((prev) => {
      const activeId = prev.learningProfile.activeAttemptId;
      const target = prev.assessmentAttempts.find(
        (a) => a.id === activeId && a.status === 'in_progress'
      );
      if (!target) return prev;
      const res = advanceEngineAttempt(target);
      nextItem = res.next;
      return {
        ...prev,
        assessmentAttempts: prev.assessmentAttempts.map((a) =>
          a.id === target.id ? res.attempt : a
        ),
      };
    });
    return nextItem;
  }, [updatePortalState]);

  const submitInitialAssessment = useCallback((): AssessmentAttempt | null => {
    let submitted: AssessmentAttempt | null = null;
    updatePortalState((prev) => {
      const activeId = prev.learningProfile.activeAttemptId;
      const target = prev.assessmentAttempts.find((a) => a.id === activeId);
      if (!target) return prev;
      const now = new Date().toISOString();
      const done = submitEngineAttempt(target, now);
      submitted = done;
      const nextLearningProfile: LearningProfile = {
        ...prev.learningProfile,
        ownerId: prev.session?.studentId ?? prev.learningProfile.ownerId,
        initialStatus: 'completed',
        activeAttemptId: undefined,
      };
      if (isSupabaseConfigured()) {
        void fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            completedOnboarding: true,
            learningProfile: nextLearningProfile,
          }),
        }).catch(() => {});
      }
      return {
        ...prev,
        academicProfile: {
          ...prev.academicProfile,
          completedOnboarding: true,
        },
        learningProfile: nextLearningProfile,
        assessmentAttempts: prev.assessmentAttempts.map((a) =>
          a.id === target.id ? done : a
        ),
      };
    });
    return submitted;
  }, [updatePortalState]);

  const abandonInitialAssessment = useCallback(() => {
    updatePortalState((prev) => {
      const activeId = prev.learningProfile.activeAttemptId;
      const now = new Date().toISOString();
      return {
        ...prev,
        learningProfile: {
          ...prev.learningProfile,
          activeAttemptId: undefined,
          initialStatus:
            prev.learningProfile.initialStatus === 'in_progress'
              ? 'not_started'
              : prev.learningProfile.initialStatus,
        },
        assessmentAttempts: prev.assessmentAttempts.map((a) =>
          a.id === activeId ? abandonAttempt(a, now) : a
        ),
      };
    });
  }, [updatePortalState]);

  const skipPersonalization = useCallback(() => {
    updatePortalState((prev) => {
      const nextLearningProfile: LearningProfile = {
        ...prev.learningProfile,
        ownerId: prev.session?.studentId ?? prev.learningProfile.ownerId,
        initialStatus:
          prev.learningProfile.initialStatus === 'completed' ? 'completed' : 'skipped',
        activeAttemptId: undefined,
      };
      if (isSupabaseConfigured()) {
        void fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            completedOnboarding: true,
            learningProfile: nextLearningProfile,
          }),
        }).catch(() => {});
      }
      syncBrowserUrl('topics', prev.selectedTopicId, prev.activeStudioTab);
      return {
        ...prev,
        academicProfile: {
          ...prev.academicProfile,
          completedOnboarding: true,
        },
        learningProfile: nextLearningProfile,
        activeStage: 'topics',
        activeView: 'dashboard',
        exploreFilter: 'topics',
      };
    });
  }, [syncBrowserUrl, updatePortalState]);

  const toggleSavedResource = useCallback(
    (resourceId: string) => {
      updatePortalState((prev) => {
        const exists = prev.savedResourceIds.includes(resourceId);
        const nextSaved = exists
          ? prev.savedResourceIds.filter((id) => id !== resourceId)
          : [resourceId, ...prev.savedResourceIds].slice(0, 100);
        if (isSupabaseConfigured()) {
          void fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ savedResourceIds: nextSaved }),
          }).catch(() => {});
        }
        return {
          ...prev,
          savedResourceIds: nextSaved,
        };
      });
    },
    [updatePortalState]
  );

  const openExploreSection = useCallback(
    (section: ExploreSection) => {
      updatePortalState((prev) => {
        syncBrowserUrl('topics', prev.selectedTopicId, prev.activeStudioTab);
        return {
          ...prev,
          activeStage: 'topics',
          activeView: 'dashboard',
          exploreFilter: section,
        };
      });
    },
    [syncBrowserUrl, updatePortalState]
  );

  const updateLastLearningLocation = useCallback(
    (topicId: TopicId, section: WorkspaceSection) => {
      updatePortalState((prev) => ({
        ...prev,
        learningProfile: {
          ...prev.learningProfile,
          lastTopicId: topicId,
          lastSection: section,
        },
      }));
    },
    [updatePortalState]
  );

  const resetDemoState = useCallback(() => {
    logout();
  }, [logout]);

  const setActiveView = useCallback(
    (view: PortalState['activeView']) => {
      updatePortalState((prev) => ({
        ...prev,
        activeView: view,
        activeStage: view === 'studio' ? 'studio' : 'topics',
      }));
    },
    [updatePortalState]
  );

  const openTopicStudio = useCallback(
    (topicId: string, tab?: StudioTab) => {
      if (!VALID_TOPIC_IDS.has(topicId)) return;
      selectTopic(topicId as TopicId, 'studio', tab);
    },
    [selectTopic]
  );

  const openDiagnostic = useCallback((topicId: string) => {
    setDiagnosticModalTopicId(topicId);
  }, []);

  const closeDiagnostic = useCallback(() => {
    setDiagnosticModalTopicId(null);
  }, []);

  const submitDiagnostic = useCallback(
    (topicId: string, selectedAnswers: number[]): DiagnosticResultRecord => {
      const quiz = getQuizForTopic(topicId);
      let score = 0;
      const missedNodeIds: string[] = [];

      if (quiz) {
        quiz.questions.forEach((q, idx) => {
          if (selectedAnswers[idx] === q.correctIndex) {
            score += 1;
          } else if (!missedNodeIds.includes(q.prerequisiteNodeId)) {
            missedNodeIds.push(q.prerequisiteNodeId);
          }
        });
      }

      const record: DiagnosticResultRecord = {
        score,
        missedNodeIds,
        timestamp: new Date().toISOString(),
      };

      updatePortalState((prev) => {
        const nextMastery = { ...prev.nodeMastery };
        if (quiz) {
          quiz.questions.forEach((q, idx) => {
            if (selectedAnswers[idx] === q.correctIndex) {
              nextMastery[q.prerequisiteNodeId] = 'solid';
            } else {
              nextMastery[q.prerequisiteNodeId] = 'needs-refresh';
            }
          });
        }

        const completedDiagnostics = prev.completedDiagnostics.includes(topicId)
          ? prev.completedDiagnostics
          : [...prev.completedDiagnostics, topicId];

        return {
          ...prev,
          nodeMastery: nextMastery,
          completedDiagnostics,
          diagnosticHistory: {
            ...prev.diagnosticHistory,
            [topicId]: record,
          },
        };
      });

      return record;
    },
    [updatePortalState]
  );

  const markNodeSolid = useCallback(
    (nodeId: string) => {
      if (!VALID_TOPIC_IDS.has(nodeId)) return;
      updatePortalState((prev) => ({
        ...prev,
        nodeMastery: {
          ...prev.nodeMastery,
          [nodeId]: 'solid',
        },
      }));
    },
    [updatePortalState]
  );

  // Kept as no-op for legacy compatibility; #23 is HOLD and must not record active submissions
  const logLostSignal = useCallback(() => {
    // Intentionally disabled while #23 is on HOLD
  }, []);

  const toggleSidebar = useCallback(() => {
    updatePortalState((prev) => ({
      ...prev,
      sidebarCollapsed: !prev.sidebarCollapsed,
    }));
  }, [updatePortalState]);

  const readinessScore = useMemo(
    () => computeReadiness(state.nodeMastery),
    [state.nodeMastery]
  );

  const activeGapNodes = useMemo(
    () => TOPIC_NODES.filter((n) => state.nodeMastery[n.id] === 'needs-refresh'),
    [state.nodeMastery]
  );

  const activeInitialAttempt = useMemo(
    () =>
      state.assessmentAttempts.find(
        (a) =>
          a.id === state.learningProfile.activeAttemptId &&
          a.kind === 'initial_profile' &&
          a.status === 'in_progress'
      ) ?? null,
    [state.assessmentAttempts, state.learningProfile.activeAttemptId]
  );

  const conceptEvidence = useMemo(
    () =>
      buildMergedConceptEvidence({
        attempts: state.assessmentAttempts,
        capabilityProfiles: state.capabilityProfiles,
        masteryResults: state.masteryResults,
      }),
    [state.assessmentAttempts, state.capabilityProfiles, state.masteryResults]
  );

  const recommendation = useMemo(
    () =>
      recommend({
        profile: state.learningProfile,
        evidence: conceptEvidence,
        hasResumableAttempt: Boolean(activeInitialAttempt),
        lastTopicId:
          state.learningProfile.lastTopicId ??
          (state.visitedTopics.length > 0 ? state.selectedTopicId : undefined),
      }),
    [
      activeInitialAttempt,
      conceptEvidence,
      state.learningProfile,
      state.selectedTopicId,
      state.visitedTopics.length,
    ]
  );

  const recommendedTopic = useMemo(() => {
    if (recommendation.topicId) {
      const found = TOPIC_NODES.find((n) => n.id === recommendation.topicId);
      if (found) return found;
    }
    const firstGap = activeGapNodes[0];
    if (firstGap) return firstGap;
    return TOPIC_NODES.find((n) => n.id === state.selectedTopicId) ?? TOPIC_NODES[7];
  }, [activeGapNodes, recommendation.topicId, state.selectedTopicId]);

  const value = useMemo<PortalContextValue>(
    () => ({
      state,
      hydrated,
      supabaseEnabled,
      groqApiKey,
      login,
      loginSupervisedPilot,
      loginWithSupabase,
      signUpWithSupabase,
      requestPasswordReset,
      logout,
      updateAcademicProfile,
      selectTopic,
      setActiveStage,
      setStudioTab,
      pushReturnContext,
      popReturnContext,
      clearReturnStack,
      startQuiz1Timer,
      clearQuiz1Timer,
      saveQuiz1Draft,
      clearQuiz1Draft,
      setCapabilityProfile,
      setMasteryResult,
      toggleRepairUnitComplete,
      dismissRepairUnit,
      getOrCreateTodayQuest,
      updateDailyQuest,
      setGroqApiKey,
      resetProgress,
      resetDemoState,
      conceptEvidence,
      recommendation,
      activeInitialAttempt,
      setLearningGoalsAndFormats,
      startInitialAssessment,
      recordInitialResponse,
      advanceInitialAssessment,
      submitInitialAssessment,
      abandonInitialAssessment,
      skipPersonalization,
      toggleSavedResource,
      openExploreSection,
      updateLastLearningLocation,
      diagnosticModalTopicId,
      commandPaletteOpen,
      setCommandPaletteOpen,
      setActiveView,
      openTopicStudio,
      openDiagnostic,
      closeDiagnostic,
      submitDiagnostic,
      markNodeSolid,
      logLostSignal,
      toggleSidebar,
      readinessScore,
      activeGapNodes,
      recommendedTopic,
    }),
    [
      state,
      hydrated,
      supabaseEnabled,
      groqApiKey,
      login,
      loginSupervisedPilot,
      loginWithSupabase,
      signUpWithSupabase,
      requestPasswordReset,
      logout,
      updateAcademicProfile,
      selectTopic,
      setActiveStage,
      setStudioTab,
      pushReturnContext,
      popReturnContext,
      clearReturnStack,
      startQuiz1Timer,
      clearQuiz1Timer,
      saveQuiz1Draft,
      clearQuiz1Draft,
      setCapabilityProfile,
      setMasteryResult,
      toggleRepairUnitComplete,
      dismissRepairUnit,
      getOrCreateTodayQuest,
      updateDailyQuest,
      setGroqApiKey,
      resetProgress,
      resetDemoState,
      conceptEvidence,
      recommendation,
      activeInitialAttempt,
      setLearningGoalsAndFormats,
      startInitialAssessment,
      recordInitialResponse,
      advanceInitialAssessment,
      submitInitialAssessment,
      abandonInitialAssessment,
      skipPersonalization,
      toggleSavedResource,
      openExploreSection,
      updateLastLearningLocation,
      diagnosticModalTopicId,
      commandPaletteOpen,
      setActiveView,
      openTopicStudio,
      openDiagnostic,
      closeDiagnostic,
      submitDiagnostic,
      markNodeSolid,
      logLostSignal,
      toggleSidebar,
      readinessScore,
      activeGapNodes,
      recommendedTopic,
    ]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return ctx;
}
