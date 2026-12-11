import { validateGroqApiKeyFormat } from '@/lib/groqPrompt';
import type { TutorEvidenceProjection } from '@/lib/personalization/types';
import {
  CapabilityLevel,
  CapabilityProfile,
  TopicId,
  TutorMode,
} from '@/types/portal';

export interface GroqStatusResponse {
  hasServerKey: boolean;
  defaultModel: string;
  availableModels: string[];
}

export interface GroqChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GroqTutorRequest {
  topicId: TopicId;
  capabilityProfile?: CapabilityProfile | null;
  tutorEvidence?: TutorEvidenceProjection | null;
  mode: TutorMode;
  model?: string;
  messages: GroqChatMessage[];
  explainBackText?: string;
  apiKey?: string;
}

export interface GroqTutorResponse {
  content: string;
  model: string;
  usage?: unknown;
  appliedContext: {
    topicId: TopicId;
    calibrated?: boolean;
    level: CapabilityLevel | null;
    score: number | null;
    total: number | null;
    weakConcepts: string[];
  };
}

export class GroqClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    code: string,
    status: number,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'GroqClientError';
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export async function fetchGroqStatus(): Promise<GroqStatusResponse> {
  const res = await fetch('/api/groq/status', {
    method: 'GET',
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new GroqClientError(
      'Unable to check Groq API configuration status.',
      'STATUS_CHECK_FAILED',
      res.status
    );
  }

  return (await res.json()) as GroqStatusResponse;
}

export async function sendTutorRequest(
  req: GroqTutorRequest
): Promise<GroqTutorResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const trimmedKey = req.apiKey?.trim();
  if (trimmedKey) {
    const keyError = validateGroqApiKeyFormat(trimmedKey);
    if (keyError) {
      throw new GroqClientError(keyError, 'INVALID_API_KEY', 400);
    }
    headers['x-groq-api-key'] = trimmedKey;
  }

  let res: Response;
  try {
    res = await fetch('/api/groq', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        topicId: req.topicId,
        capabilityProfile: req.capabilityProfile,
        tutorEvidence: req.tutorEvidence ?? undefined,
        mode: req.mode,
        model: req.model,
        messages: req.messages,
        explainBackText: req.explainBackText,
      }),
    });
  } catch {
    throw new GroqClientError(
      'Unable to connect to the tutor API endpoint. Check that the server is running and try again.',
      'NETWORK_ERROR',
      502
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errObj =
      data && typeof data.error === 'object' && data.error !== null
        ? (data.error as Record<string, unknown>)
        : null;

    const code =
      errObj && typeof errObj.code === 'string'
        ? errObj.code
        : `HTTP_${res.status}`;
    const message =
      errObj && typeof errObj.message === 'string'
        ? errObj.message
        : `Groq tutor request failed with status ${res.status}.`;
    const retryAfterSeconds =
      errObj && typeof errObj.retryAfterSeconds === 'number'
        ? errObj.retryAfterSeconds
        : undefined;

    throw new GroqClientError(message, code, res.status, retryAfterSeconds);
  }

  return data as unknown as GroqTutorResponse;
}
