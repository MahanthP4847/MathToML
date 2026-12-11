'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { getQuizForTopic, TOPIC_NODES } from '@/data/curriculum';
import { SEEDED_LOST_SIGNALS } from '@/data/facultyMappings';
import { DiagnosticResultRecord, MasteryStatus, PortalState, TopicNode } from '@/types/portal';

const STORAGE_KEY = 'math_to_ml_portal_v1';
const STORAGE_EVENT = 'math_to_ml_storage_sync';

const FOUNDATION_NODES = TOPIC_NODES.filter((n) => n.kind === 'math-foundation');

const DEFAULT_MASTERY: Record<string, MasteryStatus> = {
  'partial-derivatives': 'solid',
  'chain-rule': 'unchecked',
  'matrix-mult-transpose': 'unchecked',
  'dot-product-projections': 'solid',
  'variance-covariance': 'needs-refresh',
  'eigen-basics': 'unchecked',
  'log-probability': 'unchecked',
  'gradient-descent': 'unchecked',
  'eigenvalues-pca': 'unchecked',
  'softmax-cross-entropy': 'unchecked',
};

const INITIAL_STATE: PortalState = {
  role: 'student',
  activeView: 'dashboard',
  selectedTopicId: 'gradient-descent',
  nodeMastery: DEFAULT_MASTERY,
  completedDiagnostics: [],
  diagnosticHistory: {},
  streakDays: 4,
  readinessHistory: [32, 38, 42, 40, 46, 51],
  lostSignals: SEEDED_LOST_SIGNALS,
  sidebarCollapsed: false,
};

let cachedRaw: string | null | undefined;
let cachedParsedState: PortalState = INITIAL_STATE;

function readPortalSnapshot(): PortalState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsedState;
    cachedRaw = raw;
    if (!raw) {
      cachedParsedState = INITIAL_STATE;
      return cachedParsedState;
    }
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    cachedParsedState = {
      ...INITIAL_STATE,
      ...parsed,
      nodeMastery: { ...DEFAULT_MASTERY, ...(parsed.nodeMastery ?? {}) },
      lostSignals:
        Array.isArray(parsed.lostSignals) && parsed.lostSignals.length > 0
          ? parsed.lostSignals
          : SEEDED_LOST_SIGNALS,
    };
    return cachedParsedState;
  } catch {
    return INITIAL_STATE;
  }
}

function writePortalState(next: PortalState) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsedState = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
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

interface PortalContextValue {
  state: PortalState;
  hydrated: boolean;
  diagnosticModalTopicId: string | null;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveView: (view: PortalState['activeView']) => void;
  setRole: (role: PortalState['role']) => void;
  openTopicStudio: (topicId: string) => void;
  openDiagnostic: (topicId: string) => void;
  closeDiagnostic: () => void;
  submitDiagnostic: (topicId: string, selectedAnswers: number[]) => DiagnosticResultRecord;
  markNodeSolid: (nodeId: string) => void;
  logLostSignal: (topicId: string, stepId: string, symbol: string) => void;
  toggleSidebar: () => void;
  resetDemoState: () => void;
  readinessScore: number;
  activeGapNodes: TopicNode[];
  recommendedTopic: TopicNode;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function computeReadiness(mastery: Record<string, MasteryStatus>): number {
  const solidCount = FOUNDATION_NODES.filter((n) => mastery[n.id] === 'solid').length;
  const uncheckedCount = FOUNDATION_NODES.filter((n) => mastery[n.id] === 'unchecked').length;
  const weighted = solidCount * 1 + uncheckedCount * 0.35;
  return Math.round((weighted / FOUNDATION_NODES.length) * 100);
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribePortalStore,
    readPortalSnapshot,
    () => INITIAL_STATE
  );
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [diagnosticModalTopicId, setDiagnosticModalTopicId] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const updatePortalState = useCallback((updater: (prev: PortalState) => PortalState) => {
    const current = readPortalSnapshot();
    const next = updater(current);
    writePortalState(next);
  }, []);

  // Global Cmd+K / Ctrl+K listener
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setActiveView = useCallback(
    (view: PortalState['activeView']) => {
      updatePortalState((prev) => ({
        ...prev,
        activeView: view,
        role: view === 'faculty' ? 'faculty' : 'student',
      }));
    },
    [updatePortalState]
  );

  const setRole = useCallback(
    (role: PortalState['role']) => {
      updatePortalState((prev) => ({
        ...prev,
        role,
        activeView:
          role === 'faculty' ? 'faculty' : prev.activeView === 'faculty' ? 'dashboard' : prev.activeView,
      }));
    },
    [updatePortalState]
  );

  const openTopicStudio = useCallback(
    (topicId: string) => {
      updatePortalState((prev) => ({
        ...prev,
        role: 'student',
        activeView: 'studio',
        selectedTopicId: topicId,
      }));
    },
    [updatePortalState]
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
      const missedNodeIds: string[] = [];
      let score = 0;

      if (quiz) {
        quiz.questions.forEach((q, idx) => {
          if (selectedAnswers[idx] === q.correctIndex) {
            score += 1;
          } else {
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
            nextMastery[q.prerequisiteNodeId] =
              selectedAnswers[idx] === q.correctIndex ? 'solid' : 'needs-refresh';
          });
        }
        nextMastery[topicId] = missedNodeIds.length === 0 ? 'solid' : 'needs-refresh';
        const nextReadiness = computeReadiness(nextMastery);
        const alreadyDone = prev.completedDiagnostics.includes(topicId);

        return {
          ...prev,
          nodeMastery: nextMastery,
          completedDiagnostics: alreadyDone
            ? prev.completedDiagnostics
            : [...prev.completedDiagnostics, topicId],
          diagnosticHistory: {
            ...prev.diagnosticHistory,
            [topicId]: record,
          },
          streakDays: alreadyDone ? prev.streakDays : prev.streakDays + 1,
          readinessHistory: [...prev.readinessHistory.slice(-7), nextReadiness],
        };
      });

      return record;
    },
    [updatePortalState]
  );

  const markNodeSolid = useCallback(
    (nodeId: string) => {
      updatePortalState((prev) => {
        const nextMastery: Record<string, MasteryStatus> = {
          ...prev.nodeMastery,
          [nodeId]: 'solid',
        };
        TOPIC_NODES.filter((t) => t.kind === 'ml-target').forEach((mlNode) => {
          if (
            mlNode.prerequisites.every((p) => nextMastery[p] === 'solid') &&
            prev.completedDiagnostics.includes(mlNode.id)
          ) {
            nextMastery[mlNode.id] = 'solid';
          }
        });
        const nextReadiness = computeReadiness(nextMastery);
        return {
          ...prev,
          nodeMastery: nextMastery,
          readinessHistory: [...prev.readinessHistory.slice(-7), nextReadiness],
        };
      });
    },
    [updatePortalState]
  );

  const logLostSignal = useCallback(
    (topicId: string, stepId: string, symbol: string) => {
      updatePortalState((prev) => ({
        ...prev,
        lostSignals: [
          ...prev.lostSignals,
          {
            id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            topicId,
            stepId,
            symbol,
            timestamp: new Date().toISOString(),
          },
        ],
      }));
    },
    [updatePortalState]
  );

  const toggleSidebar = useCallback(() => {
    updatePortalState((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, [updatePortalState]);

  const resetDemoState = useCallback(() => {
    writePortalState(INITIAL_STATE);
  }, []);

  const readinessScore = useMemo(() => computeReadiness(state.nodeMastery), [state.nodeMastery]);

  const activeGapNodes = useMemo(
    () => FOUNDATION_NODES.filter((node) => state.nodeMastery[node.id] === 'needs-refresh'),
    [state.nodeMastery]
  );

  const recommendedTopic = useMemo(() => {
    const mlTargets = TOPIC_NODES.filter((n) => n.kind === 'ml-target');
    // Prioritize unchecked full-depth ML topic first, then any topic with needs-refresh gaps
    const uncheckedFull = mlTargets.find(
      (t) => t.depth === 'full' && !state.completedDiagnostics.includes(t.id)
    );
    if (uncheckedFull) return uncheckedFull;
    const withGap = mlTargets.find((t) =>
      t.prerequisites.some((p) => state.nodeMastery[p] === 'needs-refresh')
    );
    return withGap ?? mlTargets[0];
  }, [state.completedDiagnostics, state.nodeMastery]);

  const value: PortalContextValue = {
    state,
    hydrated,
    diagnosticModalTopicId,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    setRole,
    openTopicStudio,
    openDiagnostic,
    closeDiagnostic,
    submitDiagnostic,
    markNodeSolid,
    logLostSignal,
    toggleSidebar,
    resetDemoState,
    readinessScore,
    activeGapNodes,
    recommendedTopic,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
