'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Target,
} from 'lucide-react';
import { MathText } from '@/components/MathText';
import { GroqApiKeyModal } from '@/components/tutor/GroqApiKeyModal';
import { usePortal } from '@/context/PortalContext';
import {
  fetchGroqStatus,
  GroqChatMessage,
  GroqClientError,
  sendTutorRequest,
} from '@/lib/groqClient';
import {
  buildAdaptiveLessonUserPrompt,
  buildExplainBackUserPrompt,
  DEFAULT_GROQ_MODEL,
  GROQ_MODELS,
} from '@/lib/groqPrompt';
import type { TutorEvidenceProjection } from '@/lib/personalization/types';
import { CapabilityProfile, TopicNode } from '@/types/portal';

interface GroqTutorPanelProps {
  topic: TopicNode;
  capabilityProfile?: CapabilityProfile;
  tutorEvidence?: TutorEvidenceProjection | null;
  showDeveloperControls?: boolean;
  externalPrompt?: string | null;
  onExternalPromptConsumed?: () => void;
}

interface TutorErrorState {
  code: string;
  message: string;
  retryAfterSeconds?: number;
}

type LastFailedAction =
  | {
      mode: 'lesson';
      topicId: TopicNode['id'];
      capabilityProfile?: CapabilityProfile | null;
      tutorEvidence?: TutorEvidenceProjection | null;
      model: string;
      messages: GroqChatMessage[];
    }
  | {
      mode: 'qa';
      topicId: TopicNode['id'];
      capabilityProfile?: CapabilityProfile | null;
      tutorEvidence?: TutorEvidenceProjection | null;
      model: string;
      messages: GroqChatMessage[];
      questionText: string;
      clearInputOnSuccess: boolean;
    }
  | {
      mode: 'explain-back';
      topicId: TopicNode['id'];
      capabilityProfile?: CapabilityProfile | null;
      tutorEvidence?: TutorEvidenceProjection | null;
      model: string;
      messages: GroqChatMessage[];
      explainBackText: string;
    };

const TRANSIENT_ERROR_CODES = new Set([
  'RATE_LIMITED',
  'GROQ_UNREACHABLE',
  'GROQ_TIMEOUT',
  'NETWORK_ERROR',
]);

function isTransientError(err: unknown): boolean {
  if (err instanceof GroqClientError) {
    if (TRANSIENT_ERROR_CODES.has(err.code)) {
      return true;
    }
    if (err.status >= 500 && err.status < 600) {
      return true;
    }
  }
  return false;
}

function renderInlineFormatting(text: string, keyPrefix: string): React.ReactNode[] {
  // Split on inline math $...$, bold **...**, and inline code `...`
  const tokenRegex = /(\$[^$\n]+\$|\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      return <MathText key={`${keyPrefix}-m-${idx}`} latex={part.slice(1, -1)} />;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#0F172A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-[#0F172A]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedTutorContent({ content }: { content: string }) {
  // Split display math blocks $$...$$ first
  const segments = content.split(/(\$\$[\s\S]*?\$\$)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed text-[#1E293B]">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('$$') && segment.endsWith('$$') && segment.length > 4) {
          return (
            <div
              key={`disp-${segIdx}`}
              className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
            >
              <MathText latex={segment.slice(2, -2).trim()} displayMode />
            </div>
          );
        }

        const lines = segment.split('\n');
        return (
          <div key={`blk-${segIdx}`} className="space-y-1.5">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trimEnd();
              if (!line.trim()) return null;

              if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
                const heading = line.replace(/^#{1,3}\s+/, '');
                return (
                  <h4
                    key={`h-${segIdx}-${lineIdx}`}
                    className="pt-1 text-xs font-semibold text-[#0F172A]"
                  >
                    {renderInlineFormatting(heading, `h-${segIdx}-${lineIdx}`)}
                  </h4>
                );
              }

              if (/^[-*]\s+/.test(line.trim())) {
                const bullet = line.trim().replace(/^[-*]\s+/, '');
                return (
                  <div
                    key={`li-${segIdx}-${lineIdx}`}
                    className="flex items-start gap-2 pl-1"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                    <div className="min-w-0 flex-1">
                      {renderInlineFormatting(bullet, `li-${segIdx}-${lineIdx}`)}
                    </div>
                  </div>
                );
              }

              return (
                <p key={`p-${segIdx}-${lineIdx}`}>
                  {renderInlineFormatting(line, `p-${segIdx}-${lineIdx}`)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function GroqTutorPanel({
  topic,
  capabilityProfile: capabilityProfileProp,
  tutorEvidence = null,
  showDeveloperControls = false,
  externalPrompt,
  onExternalPromptConsumed,
}: GroqTutorPanelProps) {
  const { state, groqApiKey, setGroqApiKey } = usePortal();
  const profile = capabilityProfileProp ?? state.capabilityProfiles[topic.id];

  const [activeTab, setActiveTab] = useState<'qa' | 'explain-back'>('qa');
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_GROQ_MODEL);
  const [availableModels, setAvailableModels] = useState<string[]>([...GROQ_MODELS]);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const [lessonContentByTopic, setLessonContentByTopic] = useState<Record<string, string>>({});
  const [messagesByTopic, setMessagesByTopic] = useState<Record<string, GroqChatMessage[]>>({});
  const [explainTextByTopic, setExplainTextByTopic] = useState<Record<string, string>>({});
  const [explainFeedbackByTopic, setExplainFeedbackByTopic] = useState<Record<string, string>>({});

  const [inputText, setInputText] = useState('');
  const [loadingMode, setLoadingMode] = useState<'lesson' | 'qa' | 'explain-back' | null>(null);
  const [errorByTopic, setErrorByTopic] = useState<Record<string, TutorErrorState | null>>({});
  const [lastFailedActionByTopic, setLastFailedActionByTopic] = useState<
    Record<string, LastFailedAction | null>
  >({});
  const [rejectedSessionKey, setRejectedSessionKey] = useState<string | null>(null);

  const userChangedModelRef = useRef(false);
  const statusLoadedRef = useRef(false);
  const inFlightRef = useRef(false);

  const refreshGroqStatus = useCallback(() => {
    let active = true;
    fetchGroqStatus()
      .then((status) => {
        if (!active) return;
        statusLoadedRef.current = true;
        setHasServerKey(status.hasServerKey);
        if (status.availableModels.length > 0) {
          setAvailableModels(status.availableModels);
        }
        if (status.defaultModel && !userChangedModelRef.current) {
          setSelectedModel(status.defaultModel);
        }
      })
      .catch(() => {
        // Status endpoint failure does not prevent user key entry
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return refreshGroqStatus();
  }, [refreshGroqStatus]);

  useEffect(() => {
    if (keyModalOpen && !statusLoadedRef.current) {
      return refreshGroqStatus();
    }
    return undefined;
  }, [keyModalOpen, refreshGroqStatus]);

  const currentMessages = useMemo(
    () => messagesByTopic[topic.id] ?? [],
    [messagesByTopic, topic.id]
  );
  const currentLesson = lessonContentByTopic[topic.id] ?? '';
  const currentExplainText = explainTextByTopic[topic.id] ?? '';
  const currentExplainFeedback = explainFeedbackByTopic[topic.id] ?? '';
  const errorState = errorByTopic[topic.id] ?? null;
  const lastFailedAction = lastFailedActionByTopic[topic.id] ?? null;

  const trimmedSessionKey = groqApiKey.trim();
  const isSessionKeyRejected = Boolean(
    trimmedSessionKey && rejectedSessionKey === trimmedSessionKey
  );
  const keyReady = Boolean((trimmedSessionKey && !isSessionKeyRejected) || hasServerKey);

  const setTopicError = useCallback(
    (targetTopicId: TopicNode['id'], nextError: TutorErrorState | null) => {
      setErrorByTopic((prev) => ({
        ...prev,
        [targetTopicId]: nextError,
      }));
    },
    []
  );

  const setTopicLastFailedAction = useCallback(
    (targetTopicId: TopicNode['id'], action: LastFailedAction | null) => {
      setLastFailedActionByTopic((prev) => ({
        ...prev,
        [targetTopicId]: action,
      }));
    },
    []
  );

  const handleSaveApiKey = useCallback(
    (nextKey: string) => {
      const normalized = nextKey.trim();
      setGroqApiKey(normalized);
      setRejectedSessionKey(null);
      if (normalized.length > 0 || hasServerKey) {
        setErrorByTopic((prev) => {
          let changed = false;
          const updated: Record<string, TutorErrorState | null> = {};
          for (const [id, err] of Object.entries(prev)) {
            if (err && (err.code === 'MISSING_API_KEY' || err.code === 'INVALID_API_KEY')) {
              updated[id] = null;
              changed = true;
            } else {
              updated[id] = err;
            }
          }
          return changed ? updated : prev;
        });
      }
    },
    [hasServerKey, setGroqApiKey]
  );

  const handleApiError = useCallback(
    (targetTopicId: TopicNode['id'], err: unknown, usedSessionKey: string) => {
      if (err instanceof GroqClientError) {
        if (err.code === 'INVALID_API_KEY' && usedSessionKey.trim()) {
          setRejectedSessionKey(usedSessionKey.trim());
        }
        setTopicError(targetTopicId, {
          code: err.code,
          message: err.message,
          retryAfterSeconds: err.retryAfterSeconds,
        });
        return;
      }
      setTopicError(targetTopicId, {
        code: 'UNKNOWN_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Unexpected error while contacting the Groq AI tutor.',
      });
    },
    [setTopicError]
  );

  const handleGenerateLesson = useCallback(async () => {
    if (loadingMode !== null || inFlightRef.current) return;
    const targetTopicId = topic.id;

    const requestMessages: GroqChatMessage[] = [
      {
        role: 'user',
        content: buildAdaptiveLessonUserPrompt(topic, profile ?? null),
      },
    ];

    inFlightRef.current = true;
    setTopicError(targetTopicId, null);
    setTopicLastFailedAction(targetTopicId, null);
    setLoadingMode('lesson');
    try {
      const response = await sendTutorRequest({
        topicId: targetTopicId,
        capabilityProfile: profile,
        tutorEvidence,
        mode: 'lesson',
        model: selectedModel,
        messages: requestMessages,
        apiKey: groqApiKey,
      });
      setLessonContentByTopic((prev) => ({
        ...prev,
        [targetTopicId]: response.content,
      }));
    } catch (err) {
      if (isTransientError(err)) {
        setTopicLastFailedAction(targetTopicId, {
          mode: 'lesson',
          topicId: targetTopicId,
          capabilityProfile: profile,
          tutorEvidence,
          model: selectedModel,
          messages: requestMessages,
        });
      } else {
        setTopicLastFailedAction(targetTopicId, null);
      }
      handleApiError(targetTopicId, err, groqApiKey);
    } finally {
      inFlightRef.current = false;
      setLoadingMode(null);
    }
  }, [
    loadingMode,
    profile,
    topic,
    selectedModel,
    groqApiKey,
    tutorEvidence,
    handleApiError,
    setTopicError,
    setTopicLastFailedAction,
  ]);

  const sendQuestion = useCallback(
    async (rawQuestion: string, options?: { fromInput?: boolean }) => {
      if (loadingMode !== null || inFlightRef.current) return;
      const question = rawQuestion.trim();
      if (!question) return;
      const targetTopicId = topic.id;

      inFlightRef.current = true;
      setActiveTab('qa');
      setTopicError(targetTopicId, null);
      setTopicLastFailedAction(targetTopicId, null);
      const previousMessages = currentMessages;
      const nextHistory: GroqChatMessage[] = [
        ...previousMessages,
        { role: 'user', content: question },
      ];
      setMessagesByTopic((prev) => ({
        ...prev,
        [targetTopicId]: nextHistory,
      }));
      setLoadingMode('qa');

      try {
        const response = await sendTutorRequest({
          topicId: targetTopicId,
          capabilityProfile: profile,
          tutorEvidence,
          mode: 'qa',
          model: selectedModel,
          messages: nextHistory,
          apiKey: groqApiKey,
        });

        setMessagesByTopic((prev) => ({
          ...prev,
          [targetTopicId]: [
            ...nextHistory,
            { role: 'assistant', content: response.content },
          ],
        }));
        if (options?.fromInput) {
          setInputText('');
        }
      } catch (err) {
        setMessagesByTopic((prev) => ({
          ...prev,
          [targetTopicId]: previousMessages,
        }));
        if (isTransientError(err)) {
          setTopicLastFailedAction(targetTopicId, {
            mode: 'qa',
            topicId: targetTopicId,
            capabilityProfile: profile,
            tutorEvidence,
            model: selectedModel,
            messages: nextHistory,
            questionText: question,
            clearInputOnSuccess: Boolean(options?.fromInput),
          });
        } else {
          setTopicLastFailedAction(targetTopicId, null);
        }
        handleApiError(targetTopicId, err, groqApiKey);
      } finally {
        inFlightRef.current = false;
        setLoadingMode(null);
      }
    },
    [
      loadingMode,
      profile,
      currentMessages,
      topic.id,
      selectedModel,
      groqApiKey,
      tutorEvidence,
      handleApiError,
      setTopicError,
      setTopicLastFailedAction,
    ]
  );

  // Preview suggested X-Ray prompt in input box so learner can edit before sending (Spec §6 S06)
  useEffect(() => {
    const trimmed = externalPrompt?.trim();
    if (!trimmed) return;
    const timerId = window.setTimeout(() => {
      setActiveTab('qa');
      setInputText(trimmed);
      onExternalPromptConsumed?.();
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [externalPrompt, onExternalPromptConsumed]);

  const handleExplainBackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== null || inFlightRef.current) return;
    const trimmed = currentExplainText.trim();
    if (!trimmed) return;
    const targetTopicId = topic.id;

    const requestMessages: GroqChatMessage[] = [
      {
        role: 'user',
        content: buildExplainBackUserPrompt(topic, trimmed),
      },
    ];

    inFlightRef.current = true;
    setTopicError(targetTopicId, null);
    setTopicLastFailedAction(targetTopicId, null);
    setLoadingMode('explain-back');
    try {
      const response = await sendTutorRequest({
        topicId: targetTopicId,
        capabilityProfile: profile,
        tutorEvidence,
        mode: 'explain-back',
        model: selectedModel,
        explainBackText: trimmed,
        messages: requestMessages,
        apiKey: groqApiKey,
      });

      setExplainFeedbackByTopic((prev) => ({
        ...prev,
        [targetTopicId]: response.content,
      }));
    } catch (err) {
      if (isTransientError(err)) {
        setTopicLastFailedAction(targetTopicId, {
          mode: 'explain-back',
          topicId: targetTopicId,
          capabilityProfile: profile,
          tutorEvidence,
          model: selectedModel,
          messages: requestMessages,
          explainBackText: trimmed,
        });
      } else {
        setTopicLastFailedAction(targetTopicId, null);
      }
      handleApiError(targetTopicId, err, groqApiKey);
    } finally {
      inFlightRef.current = false;
      setLoadingMode(null);
    }
  };

  const handleRetry = useCallback(async () => {
    if (!lastFailedAction || loadingMode !== null || inFlightRef.current) return;

    const action = lastFailedAction;
    inFlightRef.current = true;
    setTopicError(action.topicId, null);
    setLoadingMode(action.mode);

    if (action.mode === 'qa') {
      setActiveTab('qa');
      setMessagesByTopic((prev) => ({
        ...prev,
        [action.topicId]: action.messages,
      }));
    } else if (action.mode === 'explain-back') {
      setActiveTab('explain-back');
    }

    try {
      const response = await sendTutorRequest({
        topicId: action.topicId,
        capabilityProfile: action.capabilityProfile,
        tutorEvidence: action.tutorEvidence ?? tutorEvidence,
        mode: action.mode,
        model: action.model,
        messages: action.messages,
        explainBackText:
          action.mode === 'explain-back' ? action.explainBackText : undefined,
        apiKey: groqApiKey,
      });

      if (action.mode === 'lesson') {
        setLessonContentByTopic((prev) => ({
          ...prev,
          [action.topicId]: response.content,
        }));
      } else if (action.mode === 'qa') {
        setMessagesByTopic((prev) => ({
          ...prev,
          [action.topicId]: [
            ...action.messages,
            { role: 'assistant', content: response.content },
          ],
        }));
        if (action.clearInputOnSuccess) {
          setInputText((prev) =>
            prev.trim() === action.questionText ? '' : prev
          );
        }
      } else {
        setExplainFeedbackByTopic((prev) => ({
          ...prev,
          [action.topicId]: response.content,
        }));
      }

      setTopicLastFailedAction(action.topicId, null);
      setTopicError(action.topicId, null);
    } catch (err) {
      if (action.mode === 'qa') {
        const previousMessages = action.messages.slice(0, -1);
        setMessagesByTopic((prev) => ({
          ...prev,
          [action.topicId]: previousMessages,
        }));
      }
      if (!isTransientError(err)) {
        setTopicLastFailedAction(action.topicId, null);
      }
      handleApiError(action.topicId, err, groqApiKey);
    } finally {
      inFlightRef.current = false;
      setLoadingMode(null);
    }
  }, [
    lastFailedAction,
    loadingMode,
    groqApiKey,
    tutorEvidence,
    handleApiError,
    setTopicError,
    setTopicLastFailedAction,
  ]);

  const quickPrompts = useMemo(() => {
    const prompts = [
      `Give me a concrete numerical intuition for ${topic.shortTitle}.`,
      `Explain the NumPy tensor shapes used in ${topic.shortTitle}.`,
    ];
    if (profile && profile.weakConcepts.length > 0) {
      prompts.unshift(`Help me fix my Quiz 1 gap in: ${profile.weakConcepts[0]}`);
    }
    return prompts;
  }, [topic.shortTitle, profile]);

  const levelBadgeStyles =
    profile?.level === 'Advanced'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : profile?.level === 'Intermediate'
      ? 'bg-blue-50 text-[#2563EB] border-blue-200'
      : profile?.level === 'Beginner'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-slate-100 text-[#475569] border-[#E2E8F0]';

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
      {/* Header */}
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <Bot className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {showDeveloperControls ? 'Groq Adaptive AI Tutor' : 'Ask About This Topic'}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                {showDeveloperControls
                  ? `Live inference powered by Groq (${selectedModel}) — calibrated to your Quick Check profile.`
                  : `Uses only ${topic.shortTitle} and its direct prerequisites — optional help only.`}
              </p>
            </div>
          </div>

          {showDeveloperControls && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="groq-model-select">
                Groq Model
              </label>
              <select
                id="groq-model-select"
                value={selectedModel}
                onChange={(e) => {
                  userChangedModelRef.current = true;
                  setSelectedModel(e.target.value);
                }}
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-mono text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                {availableModels.map((modelId) => (
                  <option key={modelId} value={modelId}>
                    {modelId}
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-testid="open-api-key-btn"
                onClick={() => setKeyModalOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isSessionKeyRejected
                    ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : keyReady
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {isSessionKeyRejected
                  ? 'Invalid Session Key'
                  : trimmedSessionKey
                  ? 'Session Key Active'
                  : hasServerKey
                  ? 'Server Key Active'
                  : 'Configure Groq Key'}
              </button>
            </div>
          )}
        </div>

        {/* Quiz 1 Calibration Badge */}
        <div
          data-testid="tutor-calibration-badge"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${levelBadgeStyles}`}
        >
          {profile ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold">
                  Calibrated Level: {profile.level}
                </span>
                <span className="font-mono text-[11px]">
                  Quick Check: {profile.score}/{profile.total} ({profile.percentage}%)
                </span>
              </div>
              <div className="text-[11px]">
                {profile.weakConcepts.length > 0 ? (
                  <span>
                    <strong>Focus Concepts:</strong> {profile.weakConcepts.join(', ')}
                  </span>
                ) : (
                  <span>
                    <strong>Focus:</strong> Deepen rigor &amp; edge cases
                  </span>
                )}
              </div>
            </>
          ) : tutorEvidence && tutorEvidence.concepts.length > 0 ? (
            <div className="flex items-center gap-2 text-[11px]">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>
                Scoped to {topic.shortTitle} &amp; prerequisites ({tutorEvidence.concepts.length} checked concept
                {tutorEvidence.concepts.length === 1 ? '' : 's'}).
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[11px]">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>
                Unassessed in {topic.shortTitle} — tutor is in general mode. Take an optional check anytime to personalize focus.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Mode Tabs + Generate Lesson CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-2.5">
        <div className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('qa')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              activeTab === 'qa'
                ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Adaptive Lesson &amp; Q&amp;A
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('explain-back')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              activeTab === 'explain-back'
                ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            AI Explain-It-Back
          </button>
        </div>

        <button
          type="button"
          data-testid="generate-lesson-btn"
          disabled={loadingMode !== null}
          onClick={() => void handleGenerateLesson()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          {loadingMode === 'lesson' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          Generate Adaptive Lesson
        </button>
      </div>

      {/* Actionable Error Banner (Zero Fake Fallback) */}
      {errorState && (
        <div
          role="alert"
          data-testid="tutor-error"
          className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold">
                {showDeveloperControls ? `Groq Tutor Error (${errorState.code})` : 'Tutor Unavailable'}
              </div>
              <p className="text-[11px] leading-relaxed">
                {!showDeveloperControls &&
                (errorState.code === 'MISSING_API_KEY' || errorState.code === 'INVALID_API_KEY')
                  ? 'The optional AI Tutor is not available in this session. You can continue using the authored walkthrough, Math-to-Code X-Ray, and practice checks.'
                  : errorState.message}
                {errorState.retryAfterSeconds
                  ? ` Retry after ~${errorState.retryAfterSeconds}s.`
                  : ''}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {showDeveloperControls &&
              (errorState.code === 'MISSING_API_KEY' ||
                errorState.code === 'INVALID_API_KEY') && (
              <button
                type="button"
                onClick={() => setKeyModalOpen(true)}
                className="shrink-0 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100 transition-colors"
              >
                Enter Groq API Key
              </button>
            )}
            {lastFailedAction && (
              <button
                type="button"
                data-testid="tutor-retry-btn"
                disabled={loadingMode !== null}
                onClick={() => void handleRetry()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100 disabled:opacity-50 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-4 space-y-4">
        {activeTab === 'qa' ? (
          <>
            {/* Adaptive Lesson Output */}
            {currentLesson && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#2563EB]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Adaptive {profile?.level ?? ''} Lesson — {topic.title}
                  </span>
                </div>
                <FormattedTutorContent content={currentLesson} />
              </div>
            )}

            {/* Quick Suggested Prompts */}
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loadingMode !== null}
                  onClick={() => void sendQuestion(prompt)}
                  className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] text-[#475569] hover:border-blue-300 hover:bg-blue-50/50 hover:text-[#2563EB] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Messages */}
            {currentMessages.length > 0 && (
              <div className="max-h-80 overflow-y-auto space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                {currentMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'ml-8 bg-[#2563EB] text-white text-xs'
                        : 'mr-6 border border-[#E2E8F0] bg-white'
                    }`}
                  >
                    <div
                      className={`mb-1 text-[10px] font-mono uppercase ${
                        msg.role === 'user' ? 'text-blue-100' : 'text-[#64748B]'
                      }`}
                    >
                      {msg.role === 'user'
                        ? 'You'
                        : showDeveloperControls
                        ? `Groq Tutor (${selectedModel})`
                        : 'AI Tutor'}
                    </div>
                    {msg.role === 'user' ? (
                      <p className="text-xs leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : (
                      <FormattedTutorContent content={msg.content} />
                    )}
                  </div>
                ))}
                {loadingMode === 'qa' && (
                  <div className="mr-6 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-[#64748B]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                    Generating {profile?.level ?? 'adaptive'} explanation from Groq...
                  </div>
                )}
              </div>
            )}

            {/* Q&A Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuestion(inputText, { fromInput: true });
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                data-testid="tutor-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Ask a question about ${topic.shortTitle}...`}
                className="flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                data-testid="tutor-send-btn"
                disabled={loadingMode !== null || !inputText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {loadingMode === 'qa' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Ask Tutor
              </button>
            </form>
          </>
        ) : (
          /* Explain-It-Back Mode */
          <form onSubmit={handleExplainBackSubmit} className="space-y-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">
                {topic.explainBack.prompt}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topic.explainBack.checkpoints.map((cp) => (
                  <span
                    key={cp.id}
                    className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] text-[#475569]"
                  >
                    {cp.label}
                  </span>
                ))}
              </div>
            </div>

            <textarea
              data-testid="explain-back-input"
              rows={4}
              value={currentExplainText}
              onChange={(e) =>
                setExplainTextByTopic((prev) => ({
                  ...prev,
                  [topic.id]: e.target.value,
                }))
              }
              placeholder="Explain the core idea in your own words — Groq will provide optional rubric feedback (not an authoritative grade)..."
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />

            <div className="flex items-center justify-end">
              <button
                type="submit"
                data-testid="explain-back-submit-btn"
                disabled={loadingMode !== null || !currentExplainText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loadingMode === 'explain-back' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Evaluate My Explanation
              </button>
            </div>

            {currentExplainFeedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <div className="text-[11px] font-semibold text-emerald-800">
                  Groq Explain-It-Back Feedback
                </div>
                <FormattedTutorContent content={currentExplainFeedback} />
              </div>
            )}
          </form>
        )}
      </div>

      {showDeveloperControls && (
        <GroqApiKeyModal
          open={keyModalOpen}
          onClose={() => setKeyModalOpen(false)}
          currentKey={groqApiKey}
          hasServerKey={hasServerKey}
          onSaveKey={handleSaveApiKey}
        />
      )}
    </section>
  );
}
