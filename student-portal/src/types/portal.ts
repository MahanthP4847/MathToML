import type {
  AssessmentAttempt,
  ConceptEvidenceSummary,
  FormatPreference as PersonalizationFormatPreference,
  LearningGoal,
  LearningProfile,
  Recommendation,
  TutorEvidenceProjection,
} from '@/lib/personalization/types';

export type NodeKind = 'ml-target' | 'math-foundation';
export type TopicDepth = 'full' | 'preview';
export type MasteryStatus = 'unchecked' | 'needs-refresh' | 'solid';
export type EvidenceStatus =
  | 'not_checked'
  | 'insufficient_evidence'
  | 'needs_refresh'
  | 'check_passed';
export type XRayAccentHex = '#2563EB' | '#059669' | '#D97706' | '#DB2777';

export type TopicId =
  | 'partial-derivatives'
  | 'chain-rule'
  | 'matrix-mult-transpose'
  | 'dot-product-projections'
  | 'variance-covariance'
  | 'eigen-basics'
  | 'log-probability'
  | 'gradient-descent'
  | 'eigenvalues-pca'
  | 'softmax-cross-entropy';

export interface StudentSession {
  studentId: string;
  name: string;
  email: string;
  loggedInAt: string;
  mode?: 'demo' | 'supervised-pilot';
}

export type ActiveStage =
  | 'home'
  | 'topics'
  | 'my-learning'
  | 'resources'
  | 'settings'
  | 'onboarding'
  | 'overview'
  | 'quiz1'
  | 'plan'
  | 'studio'
  | 'quiz2'
  | 'daily-quest'
  | 'teaching-kit';

export type StudioTab = 'understand' | 'math' | 'code' | 'experiment' | 'review';
export type WorkspaceSection = 'learn' | 'practice';
export type ExploreSection = 'topics' | 'resources';
export type TimingMode = 'standard' | 'extended' | 'untimed';
export type LearningFormatPreference =
  | 'text'
  | 'visual'
  | 'flashcards'
  | 'audio'
  | 'video'
  | 'no-preference';

export type TutorMode = 'lesson' | 'qa' | 'explain-back';
export type CapabilityLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AcademicProfile {
  year: string;
  semester: string;
  subjectId: string;
  catalogLabel: string;
  completedOnboarding: boolean;
  formatPreferences: LearningFormatPreference[];
  timingPreference: TimingMode;
  aiConsentAccepted: boolean;
}

export interface NavigationReturnEntry {
  topicId: TopicId;
  stage: ActiveStage;
  studioTab?: StudioTab;
  conceptId?: string;
  label: string;
}

export interface PrerequisiteEdge {
  prerequisiteId: TopicId;
  targetId: TopicId;
  why: string;
  conceptIds: string[];
}

export interface RepairUnit {
  id: string;
  conceptId: string;
  topicId: TopicId;
  prerequisiteTopicId?: TopicId;
  title: string;
  dependsOn: string[];
  tab: StudioTab;
  anchor: string;
  estimatedMinutes: number;
  reason: string;
  evidenceKind: 'incorrect' | 'uncertain' | 'default';
}

export interface Quiz1AttemptDraft {
  attemptId: string;
  topicId: TopicId;
  timingMode: TimingMode;
  durationSeconds: number;
  startedAt: string;
  deadlineAt: number | null;
  answers: Array<number | null>;
  uncertainFlags: boolean[];
}

export interface CapabilityProfile {
  attemptId?: string;
  topicId: TopicId;
  score: number;
  total: number;
  answeredCount?: number;
  incorrectCount?: number;
  unansweredCount?: number;
  percentage: number;
  level: CapabilityLevel;
  suggestedRefreshLabel?: string;
  evidenceStatus?: EvidenceStatus;
  weakConcepts: string[];
  uncertainConcepts?: string[];
  strongConcepts: string[];
  timingMode?: TimingMode;
  timeSpentSeconds: number;
  submittedVia: 'manual' | 'timeout';
  formVersion?: string;
  completedAt: string;
}

export interface MasteryResult {
  attemptId?: string;
  attemptNumber?: number;
  isRepeat?: boolean;
  formVersion?: string;
  topicId: TopicId;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  verdict: 'Mastered' | 'Needs Review';
  passLabel?: string;
  deltaVsQuiz1: number | null;
  weakConcepts: string[];
  questionResults: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
  completedAt: string;
}

export interface DailyQuestRecord {
  id: string;
  dateKey: string;
  timezone: string;
  topicId: TopicId;
  questionId: string;
  version: string;
  timingMode: TimingMode;
  durationSeconds: number;
  status: 'available' | 'in_progress' | 'completed' | 'expired' | 'skipped';
  startedAt?: string;
  deadlineAt?: number | null;
  selectedOption?: number | null;
  isCorrect?: boolean;
  completedAt?: string;
}

export interface QuizQuestion {
  id: string;
  topicId: TopicId;
  conceptTag: string;
  prerequisiteNodeId?: TopicId;
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MathSymbolGlossary {
  id: string;
  latex: string;
  plainEnglish: string;
  sem1Equivalent: string;
  meaningInCode: string;
  shapeOrUnit?: string;
  prerequisiteTopicId?: TopicId;
}

export interface ExpandableAlgebraStep {
  id: string;
  label: string;
  collapsedLatex: string;
  expandedStepsLatex: string[];
  explanation: string;
}

export interface LearningLadder {
  simpleRule: {
    title: string;
    latex: string;
    summary: string;
  };
  numericalExample: {
    title: string;
    input: string;
    calculationLatex: string;
    output: string;
  };
  visualIntuition: {
    title: string;
    caption: string;
    takeaway: string;
  };
  realWorldAI: {
    title: string;
    domain: string;
    summary: string;
  };
}

export interface VideoHelperCard {
  id: string;
  title: string;
  creator: string;
  duration: string;
  url: string;
  gapAddressed?: string;
  followUpQuestion?: string;
  captionsAvailable?: boolean;
  reviewedAt?: string;
  timestamps: Array<{ time: string; label: string }>;
}

// Legacy type retained for curriculum.ts compatibility only; feature #05 is OUT and must NOT be rendered.
export interface AudioRecapScript {
  id: string;
  title: string;
  durationLabel: string;
  audioUrl?: string;
  segments: Array<{
    id: string;
    text: string;
    visualCue: string;
  }>;
}

export interface MathCodePair {
  tokenId: string;
  label: string;
  katexFragment: string;
  pythonLines: number[];
  pytorchLines?: number[];
  accentHex: XRayAccentHex;
  plainEnglish: string;
  sem1Bridge: string;
}

export interface DiagnosticQuestion {
  id: string;
  prerequisiteNodeId: string;
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  remediationSummary: string;
}

export interface DiagnosticQuiz {
  id: string;
  topicId: string;
  estimatedMinutes: number;
  questions: [DiagnosticQuestion, DiagnosticQuestion, DiagnosticQuestion];
}

export interface VivaCard {
  id: string;
  question: string;
  trapAnswer: string;
  intuitionAnswer: string;
}

export interface RecheckQuestion {
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FormulaPipelineStep {
  stepNumber: number;
  title: string;
  latex: string;
  plainEnglish: string;
  linkedTokenId?: string;
}

export interface ExplainBackGuide {
  prompt: string;
  checkpoints: Array<{
    id: string;
    label: string;
    keywords: string[];
  }>;
}

export interface CodeOperatorHelp {
  token: string;
  signature: string;
  mathRule: string;
  latexRule: string;
  shapeFlow: string;
}

export interface TopicNode {
  id: TopicId;
  title: string;
  shortTitle: string;
  kind: NodeKind;
  depth: TopicDepth;
  semesterTag: string;
  prerequisites: TopicId[];
  position: { x: number; y: number };
  summary: string;
  mathSymbols: MathSymbolGlossary[];
  expandableSteps: ExpandableAlgebraStep[];
  pipelineSteps: FormulaPipelineStep[];
  explainBack: ExplainBackGuide;
  ladder: LearningLadder;
  audioRecap: AudioRecapScript;
  videoCards: VideoHelperCard[];
  mathCodePairs: MathCodePair[];
  numpyCode: string[];
  pytorchCode?: string[];
  vivaCards: VivaCard[];
  recheckQuestion?: RecheckQuestion;
}

export interface FacultyMappingRow {
  id: string;
  topicId: string;
  category: 'Linear Algebra' | 'Calculus' | 'Optimization' | 'Probability';
  sem1Term: string;
  sem1Latex: string;
  mlTerm: string;
  mlLatex: string;
  plainBridge: string;
  classroomExample: string;
}

export interface RealLifeHookDemo {
  id: string;
  topicId: string;
  title: string;
  domain: string;
  hookMinutes: string;
  question: string;
  takeaway: string;
}

// Legacy type retained for type compatibility only; #23 is HOLD and submission UI is disabled.
export interface LostSignalEvent {
  id: string;
  topicId: string;
  stepId: string;
  symbol: string;
  timestamp: string;
}

export interface DiagnosticResultRecord {
  score: number;
  missedNodeIds: string[];
  timestamp: string;
}

export interface PortalState {
  session: StudentSession | null;
  academicProfile: AcademicProfile;
  learningProfile: LearningProfile;
  assessmentAttempts: AssessmentAttempt[];
  savedResourceIds: string[];
  exploreFilter: ExploreSection;
  activeStage: ActiveStage;
  activeView: 'dashboard' | 'studio';
  selectedTopicId: TopicId;
  activeStudioTab: StudioTab;
  returnStack: NavigationReturnEntry[];
  nodeMastery: Record<string, MasteryStatus>;
  capabilityProfiles: Record<string, CapabilityProfile>;
  capabilityHistory: Record<string, CapabilityProfile[]>;
  masteryResults: Record<string, MasteryResult>;
  masteryHistory: Record<string, MasteryResult[]>;
  quiz1Deadlines: Record<string, number>;
  quiz1Drafts: Record<string, Quiz1AttemptDraft>;
  completedRepairUnits: Record<string, string[]>;
  dismissedRepairUnits: Record<string, string[]>;
  visitedTopics: TopicId[];
  dailyQuests: Record<string, DailyQuestRecord>;
  completedDiagnostics: string[];
  diagnosticHistory: Record<string, DiagnosticResultRecord>;
  lostSignals: LostSignalEvent[];
  sidebarCollapsed: boolean;
}

export type {
  AssessmentAttempt,
  ConceptEvidenceSummary,
  LearningGoal,
  LearningProfile,
  PersonalizationFormatPreference,
  Recommendation,
  TutorEvidenceProjection,
};
