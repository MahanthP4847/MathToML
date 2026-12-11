import { NextRequest, NextResponse } from 'next/server';
import { TOPIC_NODES } from '@/data/curriculum';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';
import {
  buildAdaptiveLessonUserPrompt,
  buildExplainBackUserPrompt,
  buildTutorSystemPrompt,
  DEFAULT_GROQ_MODEL,
  isAllowedGroqModel,
  sanitizeConceptText,
  validateGroqApiKeyFormat,
} from '@/lib/groqPrompt';
import type {
  EvidenceState,
  FormatPreference,
  LearningGoal,
  TutorEvidenceProjection,
} from '@/lib/personalization/types';
import { CapabilityLevel, CapabilityProfile, TopicId, TutorMode } from '@/types/portal';

export const dynamic = 'force-dynamic';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 35_000;
const GROQ_MAX_TOKENS = 4096;
const GROQ_REASONING_EFFORT = 'low';

const MAX_BODY_BYTES = 65_536;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4_000;
const MAX_TOTAL_MESSAGES_CHARS = 24_000;
const MAX_EXPLAIN_BACK_LENGTH = 4_000;
const MAX_CONCEPTS = 20;
const MAX_CONCEPT_LENGTH = 120;
const MAX_RAW_CONCEPT_LENGTH = 240;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateLimitBuckets = new Map<string, number[]>();

function checkPerClientRateLimit(
  req: NextRequest,
  verifiedUserId?: string
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  if (process.env.NODE_ENV === 'test') return { allowed: true };
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const clientKey = verifiedUserId ? `user:${verifiedUserId}` : forwarded || req.headers.get('x-real-ip') || 'local-client';
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitBuckets.get(clientKey) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateLimitBuckets.set(clientKey, recent);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  rateLimitBuckets.set(clientKey, recent);
  return { allowed: true };
}

const VALID_LEVELS = new Set<CapabilityLevel>(['Beginner', 'Intermediate', 'Advanced']);
const VALID_MODES = new Set<TutorMode>(['lesson', 'qa', 'explain-back']);
const VALID_GOALS = new Set<LearningGoal>(['understand-ml', 'strengthen-math', 'understand-implementation']);
const VALID_FORMATS = new Set<FormatPreference>(['worked-examples', 'visual', 'video', 'text']);
const VALID_EVIDENCE_STATES = new Set<EvidenceState>([
  'not_checked',
  'developing',
  'needs_review',
  'demonstrated_in_check',
]);

function validateAndSanitizeTutorEvidence(
  value: unknown,
  expectedTopicId: TopicId
): { ok: true; evidence: TutorEvidenceProjection | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return { ok: true, evidence: null };
  }
  if (!isPlainObject(value)) {
    return { ok: false, error: 'tutorEvidence must be an object when provided.' };
  }
  const goals = Array.isArray(value.goals)
    ? value.goals
        .filter((g): g is LearningGoal => typeof g === 'string' && VALID_GOALS.has(g as LearningGoal))
        .slice(0, 5)
    : [];
  const formatPreferences = Array.isArray(value.formatPreferences)
    ? value.formatPreferences
        .filter(
          (f): f is FormatPreference =>
            typeof f === 'string' && VALID_FORMATS.has(f as FormatPreference)
        )
        .slice(0, 6)
    : [];
  const rawConcepts = Array.isArray(value.concepts) ? value.concepts.slice(0, 12) : [];
  const concepts: TutorEvidenceProjection['concepts'] = [];
  for (const item of rawConcepts) {
    if (!isPlainObject(item)) continue;
    if (
      typeof item.conceptId !== 'string' ||
      typeof item.name !== 'string' ||
      typeof item.state !== 'string' ||
      !VALID_EVIDENCE_STATES.has(item.state as EvidenceState)
    ) {
      continue;
    }
    const correct =
      typeof item.correct === 'number' && Number.isInteger(item.correct) && item.correct >= 0
        ? Math.min(item.correct, 100)
        : 0;
    const incorrect =
      typeof item.incorrect === 'number' && Number.isInteger(item.incorrect) && item.incorrect >= 0
        ? Math.min(item.incorrect, 100)
        : 0;
    concepts.push({
      conceptId: sanitizeConceptText(item.conceptId, 64),
      name: sanitizeConceptText(item.name, 80),
      state: item.state as EvidenceState,
      correct,
      incorrect,
    });
  }
  return {
    ok: true,
    evidence: {
      goals,
      formatPreferences,
      topicId: expectedTopicId,
      concepts,
    },
  };
}

function invalidRequest(message: string) {
  return NextResponse.json(
    { error: { code: 'INVALID_REQUEST', message } },
    { status: 400 }
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeConceptArray(
  value: unknown,
  fieldName: string
): { ok: true; concepts: string[] } | { ok: false; error: string } {
  if (!Array.isArray(value)) {
    return { ok: false, error: `capabilityProfile.${fieldName} must be an array.` };
  }
  if (value.length > MAX_CONCEPTS) {
    return {
      ok: false,
      error: `capabilityProfile.${fieldName} exceeds maximum of ${MAX_CONCEPTS} concepts.`,
    };
  }
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      return {
        ok: false,
        error: `capabilityProfile.${fieldName} must contain only string entries.`,
      };
    }
    if (item.length > MAX_RAW_CONCEPT_LENGTH) {
      return {
        ok: false,
        error: `Concept entry in capabilityProfile.${fieldName} exceeds maximum length.`,
      };
    }
    const sanitized = sanitizeConceptText(item, MAX_CONCEPT_LENGTH);
    if (sanitized.length > 0 && !seen.has(sanitized)) {
      seen.add(sanitized);
      clean.push(sanitized);
    }
  }
  return { ok: true, concepts: clean };
}

function validateAndSanitizeCapabilityProfile(
  value: unknown,
  expectedTopicId: TopicId
): { ok: true; profile: CapabilityProfile | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return { ok: true, profile: null };
  }
  if (!isPlainObject(value)) {
    return {
      ok: false,
      error: 'capabilityProfile must be a valid object when provided.',
    };
  }
  if (value.topicId !== expectedTopicId) {
    return {
      ok: false,
      error: 'capabilityProfile.topicId must match the requested topicId.',
    };
  }
  if (
    typeof value.level !== 'string' ||
    !VALID_LEVELS.has(value.level as CapabilityLevel)
  ) {
    return { ok: false, error: 'capabilityProfile.level is invalid.' };
  }
  if (
    typeof value.total !== 'number' ||
    !Number.isFinite(value.total) ||
    !Number.isInteger(value.total) ||
    value.total < 1 ||
    value.total > 100
  ) {
    return {
      ok: false,
      error: 'capabilityProfile.total must be an integer between 1 and 100.',
    };
  }
  if (
    typeof value.score !== 'number' ||
    !Number.isFinite(value.score) ||
    !Number.isInteger(value.score) ||
    value.score < 0 ||
    value.score > value.total
  ) {
    return {
      ok: false,
      error: 'capabilityProfile.score must be an integer between 0 and capabilityProfile.total.',
    };
  }
  if (
    typeof value.percentage !== 'number' ||
    !Number.isFinite(value.percentage) ||
    value.percentage < 0 ||
    value.percentage > 100
  ) {
    return {
      ok: false,
      error: 'capabilityProfile.percentage must be a finite number between 0 and 100.',
    };
  }

  const weakRes = sanitizeConceptArray(value.weakConcepts, 'weakConcepts');
  if (!weakRes.ok) return weakRes;
  const strongRes = sanitizeConceptArray(value.strongConcepts, 'strongConcepts');
  if (!strongRes.ok) return strongRes;

  return {
    ok: true,
    profile: {
      topicId: expectedTopicId,
      score: value.score,
      total: value.total,
      percentage: value.percentage,
      level: value.level as CapabilityLevel,
      weakConcepts: weakRes.concepts,
      strongConcepts: strongRes.concepts,
      timeSpentSeconds:
        typeof value.timeSpentSeconds === 'number' &&
        Number.isFinite(value.timeSpentSeconds) &&
        value.timeSpentSeconds >= 0
          ? value.timeSpentSeconds
          : 0,
      submittedVia: value.submittedVia === 'timeout' ? 'timeout' : 'manual',
      completedAt:
        typeof value.completedAt === 'string'
          ? value.completedAt
          : new Date().toISOString(),
    },
  };
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function validateAndSanitizeMessages(
  value: unknown
): { ok: true; messages: IncomingMessage[] } | { ok: false; error: string } {
  if (value === undefined) {
    return { ok: true, messages: [] };
  }
  if (!Array.isArray(value)) {
    return { ok: false, error: 'messages must be an array.' };
  }
  if (value.length > MAX_MESSAGES) {
    return {
      ok: false,
      error: `messages exceeds maximum of ${MAX_MESSAGES} messages per request.`,
    };
  }

  const clean: IncomingMessage[] = [];
  let totalChars = 0;

  for (const item of value) {
    if (!isPlainObject(item)) {
      return { ok: false, error: 'Each message must be an object with role and content.' };
    }
    if (item.role !== 'user' && item.role !== 'assistant') {
      return {
        ok: false,
        error: 'Each message role must be "user" or "assistant".',
      };
    }
    if (typeof item.content !== 'string') {
      return { ok: false, error: 'Each message content must be a string.' };
    }
    const trimmed = item.content.trim();
    if (trimmed.length === 0) {
      return { ok: false, error: 'Message content cannot be empty.' };
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      return {
        ok: false,
        error: `Message content exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.`,
      };
    }
    totalChars += trimmed.length;
    if (totalChars > MAX_TOTAL_MESSAGES_CHARS) {
      return {
        ok: false,
        error: `Total message content exceeds maximum of ${MAX_TOTAL_MESSAGES_CHARS} characters.`,
      };
    }
    clean.push({
      role: item.role,
      content: trimmed,
    });
  }

  return { ok: true, messages: clean };
}

export async function POST(req: NextRequest) {
  let verifiedUserId: string | undefined;
  if (isSupabaseConfigured()) {
    const { user } = await getVerifiedServerUser();
    if (!user) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHENTICATED',
            message: 'Please sign in to use the Groq AI Tutor.',
          },
        },
        { status: 401 }
      );
    }
    verifiedUserId = user.id;
  }

  const rateCheck = checkPerClientRateLimit(req, verifiedUserId);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMITED',
          message:
            'Too many tutor requests in one minute. Authored lessons and simulators remain available.',
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        },
      },
      { status: 429 }
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return invalidRequest('Unable to read request body.');
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
    return invalidRequest(`Request body exceeds maximum size of ${MAX_BODY_BYTES} bytes.`);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!isPlainObject(parsed)) {
      return invalidRequest('Request body must be a JSON object.');
    }
    body = parsed;
  } catch {
    return invalidRequest('Malformed JSON request body.');
  }

  const topicId = typeof body.topicId === 'string' ? body.topicId : '';
  const topic = TOPIC_NODES.find((node) => node.id === topicId);
  if (!topic) {
    return invalidRequest(`Unknown topicId: "${topicId}".`);
  }

  const profileResult = validateAndSanitizeCapabilityProfile(
    body.capabilityProfile,
    topic.id
  );
  if (!profileResult.ok) {
    return invalidRequest(profileResult.error);
  }
  const capabilityProfile = profileResult.profile;

  const tutorEvidenceResult = validateAndSanitizeTutorEvidence(body.tutorEvidence, topic.id);
  if (!tutorEvidenceResult.ok) {
    return invalidRequest(tutorEvidenceResult.error);
  }
  const tutorEvidence = tutorEvidenceResult.evidence;

  let mode: TutorMode = 'qa';
  if (body.mode !== undefined) {
    if (typeof body.mode !== 'string' || !VALID_MODES.has(body.mode as TutorMode)) {
      return invalidRequest('Unsupported tutor mode. Expected "lesson", "qa", or "explain-back".');
    }
    mode = body.mode as TutorMode;
  }

  if (
    body.model !== undefined &&
    body.model !== null &&
    body.model !== '' &&
    !isAllowedGroqModel(body.model)
  ) {
    return invalidRequest('Unsupported Groq model requested.');
  }
  const selectedModel = isAllowedGroqModel(body.model)
    ? body.model
    : DEFAULT_GROQ_MODEL;

  let explainBackText: string | undefined;
  if (body.explainBackText !== undefined) {
    if (typeof body.explainBackText !== 'string') {
      return invalidRequest('explainBackText must be a string.');
    }
    const trimmedExplain = body.explainBackText.trim();
    if (trimmedExplain.length > MAX_EXPLAIN_BACK_LENGTH) {
      return invalidRequest(
        `explainBackText exceeds maximum length of ${MAX_EXPLAIN_BACK_LENGTH} characters.`
      );
    }
    if (trimmedExplain.length > 0) {
      explainBackText = trimmedExplain;
    }
  }

  const messagesResult = validateAndSanitizeMessages(body.messages);
  if (!messagesResult.ok) {
    return invalidRequest(messagesResult.error);
  }
  const incomingMessages = messagesResult.messages;

  // Validate explicit x-groq-api-key header BEFORE any server env fallback
  const headerKey = req.headers.get('x-groq-api-key')?.trim() ?? '';
  if (headerKey.length > 0) {
    const headerKeyError = validateGroqApiKeyFormat(headerKey);
    if (headerKeyError) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_API_KEY',
            message: headerKeyError,
          },
        },
        { status: 400 }
      );
    }
  }

  // Resolve API key strictly from server-only env (or explicit dev header) — never NEXT_PUBLIC_*
  const resolvedKey = headerKey || process.env.GROQ_API_KEY?.trim() || '';

  if (!resolvedKey) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_API_KEY',
          message:
            'No Groq API key configured. Set GROQ_API_KEY on the server or enter your live Groq API key in the tutor settings.',
        },
      },
      { status: 400 }
    );
  }

  const resolvedKeyError = validateGroqApiKeyFormat(resolvedKey);
  if (resolvedKeyError) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_API_KEY',
          message: resolvedKeyError,
        },
      },
      { status: 400 }
    );
  }

  if (incomingMessages.length === 0) {
    if (mode === 'lesson') {
      incomingMessages.push({
        role: 'user',
        content: buildAdaptiveLessonUserPrompt(topic, capabilityProfile),
      });
    } else if (mode === 'explain-back' && explainBackText) {
      incomingMessages.push({
        role: 'user',
        content: buildExplainBackUserPrompt(topic, explainBackText),
      });
    } else {
      return invalidRequest('At least one user message is required.');
    }
  }

  const systemPrompt = buildTutorSystemPrompt(
    topic,
    capabilityProfile,
    mode,
    explainBackText,
    tutorEvidence
  );

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resolvedKey}`,
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: [
          { role: 'system', content: systemPrompt },
          ...incomingMessages,
        ],
        temperature: mode === 'explain-back' ? 0.3 : 0.45,
        max_tokens: GROQ_MAX_TOKENS,
        reasoning_effort: GROQ_REASONING_EFFORT,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutHandle);
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));

    if (isAbort) {
      return NextResponse.json(
        {
          error: {
            code: 'GROQ_TIMEOUT',
            message: `Groq API request timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)} seconds. Please retry.`,
          },
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'GROQ_UNREACHABLE',
          message: 'Unable to reach Groq API (api.groq.com). Verify internet connectivity and retry.',
        },
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeoutHandle);
  }

  let upstreamPayload: Record<string, unknown> | null = null;
  try {
    upstreamPayload = (await upstreamRes.json()) as Record<string, unknown>;
  } catch {
    upstreamPayload = null;
  }

  if (!upstreamRes.ok) {
    const upstreamErr =
      upstreamPayload &&
      typeof upstreamPayload.error === 'object' &&
      upstreamPayload.error !== null
        ? (upstreamPayload.error as Record<string, unknown>)
        : null;
    const upstreamMsg =
      upstreamErr && typeof upstreamErr.message === 'string'
        ? upstreamErr.message
        : '';

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_API_KEY',
            message:
              upstreamMsg ||
              'Groq rejected the API key as invalid or unauthorized. Update your Groq API key and try again.',
          },
        },
        { status: 401 }
      );
    }

    if (upstreamRes.status === 429) {
      const retryHeader = upstreamRes.headers.get('retry-after');
      const parsedRetry = retryHeader ? Number.parseInt(retryHeader, 10) : NaN;
      const retryAfterSeconds =
        Number.isFinite(parsedRetry) && parsedRetry > 0 ? parsedRetry : undefined;

      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message:
              upstreamMsg ||
              'Groq API rate limit reached. Wait a moment or switch to openai/gpt-oss-20b.',
            ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
          },
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: {
          code: 'GROQ_UPSTREAM_ERROR',
          message:
            upstreamMsg || `Groq API request failed with HTTP ${upstreamRes.status}.`,
        },
      },
      { status: 502 }
    );
  }

  const choices = Array.isArray(upstreamPayload?.choices)
    ? upstreamPayload.choices
    : [];
  const firstChoice =
    choices[0] && typeof choices[0] === 'object'
      ? (choices[0] as Record<string, unknown>)
      : null;
  const assistantMessage =
    firstChoice?.message && typeof firstChoice.message === 'object'
      ? (firstChoice.message as Record<string, unknown>)
      : null;
  const content =
    assistantMessage && typeof assistantMessage.content === 'string'
      ? assistantMessage.content.trim()
      : '';

  if (!content) {
    return NextResponse.json(
      {
        error: {
          code: 'GROQ_EMPTY_RESPONSE',
          message: 'Groq API returned an empty response. Please retry.',
        },
      },
      { status: 502 }
    );
  }

  const returnedModel =
    typeof upstreamPayload?.model === 'string'
      ? upstreamPayload.model
      : selectedModel;

  return NextResponse.json({
    content,
    model: returnedModel,
    usage: upstreamPayload?.usage,
    appliedContext: capabilityProfile
      ? {
          topicId: topic.id,
          calibrated: true,
          level: capabilityProfile.level,
          score: capabilityProfile.score,
          total: capabilityProfile.total,
          weakConcepts: capabilityProfile.weakConcepts,
        }
      : {
          topicId: topic.id,
          calibrated: false,
          level: null,
          score: null,
          total: null,
          weakConcepts: [],
        },
  });
}
