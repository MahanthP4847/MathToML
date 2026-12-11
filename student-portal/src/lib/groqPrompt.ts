import type { TutorEvidenceProjection } from '@/lib/personalization/types';
import { CapabilityProfile, TopicNode, TutorMode } from '@/types/portal';

export const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
] as const;

export type GroqModelId = (typeof GROQ_MODELS)[number];

export const DEFAULT_GROQ_MODEL: GroqModelId = 'openai/gpt-oss-120b';

export const MIN_API_KEY_LENGTH = 6;
export const MAX_API_KEY_LENGTH = 256;
export const GROQ_API_KEY_REGEX = /^[\x21-\x7e]+$/;

export function validateGroqApiKeyFormat(rawKey: string): string | null {
  const trimmed = rawKey.trim();
  if (trimmed.length < MIN_API_KEY_LENGTH || trimmed.length > MAX_API_KEY_LENGTH) {
    return `Groq API key must be between ${MIN_API_KEY_LENGTH} and ${MAX_API_KEY_LENGTH} characters.`;
  }
  if (!GROQ_API_KEY_REGEX.test(trimmed)) {
    return 'Groq API key must contain only printable ASCII characters with no spaces or line breaks.';
  }
  return null;
}

export function sanitizeConceptText(raw: string, maxLength = 120): string {
  return raw
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
}

export function sanitizeExplainBackForPrompt(raw: string): string {
  return raw.trim().replace(/"""/g, '\\"\\"\\"');
}

export function isAllowedGroqModel(model: unknown): model is GroqModelId {
  return typeof model === 'string' && (GROQ_MODELS as readonly string[]).includes(model);
}

function getLevelPedagogy(level: CapabilityProfile['level']): string {
  switch (level) {
    case 'Beginner':
      return [
        'Pedagogy for Beginner level:',
        '- Start with plain-English intuition and an everyday concrete analogy before formulas.',
        '- Use step-by-step scaffolding with small, concrete numbers; never skip intermediate algebra.',
        '- Gently repair weak concepts first before introducing NumPy vectorized notation.',
      ].join('\n');
    case 'Intermediate':
      return [
        'Pedagogy for Intermediate level:',
        '- Bridge foundational calculus & linear algebra directly to NumPy array operations and tensor shapes like (N, d), .T, and @.',
        '- Focus explanations on closing the student’s specific weak concepts using worked numeric + code examples.',
        '- Connect each step to how it prevents real ML bugs (shape mismatches, uncentered data, or numerical overflow).',
      ].join('\n');
    case 'Advanced':
      return [
        'Pedagogy for Advanced level:',
        '- Provide full mathematical rigor (Taylor approximations, Jacobian chain rules, Lagrangian/spectral reasoning, and float64 stability).',
        '- Keep basic definitions concise and probe edge cases, failure modes, and generalization to deep learning / PyTorch autograd.',
        '- Challenge the student with one sharp follow-up check if appropriate.',
      ].join('\n');
  }
}

function getModeInstructions(
  topic: TopicNode,
  mode: TutorMode,
  explainBackText?: string
): string {
  if (mode === 'lesson') {
    return [
      'Current Task Mode: ADAPTIVE LESSON',
      `Generate a focused, interactive mini-lesson on "${topic.title}" calibrated to the student's Quiz 1 profile above.`,
      'Structure your lesson cleanly:',
      '1. Quick calibration opener acknowledging their current strengths and targeting their weak concepts.',
      '2. Core concept intuition + key KaTeX equation (use $...$ for inline math and $$...$$ for display math).',
      '3. One worked numeric example + explicit NumPy shape bridge.',
      '4. One quick check question for the student to think about.',
    ].join('\n');
  }

  if (mode === 'explain-back') {
    const checkpointList = topic.explainBack.checkpoints
      .map((cp, idx) => `  ${idx + 1}. ${cp.label}`)
      .join('\n');

    const safeExplainBackText = explainBackText
      ? sanitizeExplainBackForPrompt(explainBackText)
      : '';

    return [
      'Current Task Mode: EXPLAIN-IT-BACK EVALUATION',
      `Prompt given to student: "${topic.explainBack.prompt}"`,
      'Key conceptual checkpoints to verify:',
      checkpointList,
      safeExplainBackText
        ? `Student's explanation:\n"""\n${safeExplainBackText}\n"""`
        : 'Evaluate the student explanation in the latest user message.',
      'Provide:',
      '- What the student explained accurately (referencing specific checkpoints).',
      '- Any missing or imprecise links (especially any weak concepts from Quiz 1).',
      '- A concise, level-calibrated 2-sentence refinement they can remember for the Mastery Quiz.',
    ].join('\n');
  }

  return [
    'Current Task Mode: INTERACTIVE Q&A',
    `Answer the student's question about "${topic.title}" clearly and concisely at their calibrated capability level.`,
    'Use $...$ or $$...$$ for math notation, connect back to their weak concepts when relevant, and include exact NumPy shapes when discussing code.',
  ].join('\n');
}

function formatTutorEvidenceBlock(tutorEvidence?: TutorEvidenceProjection | null): string[] {
  if (!tutorEvidence) return [];
  const lines: string[] = ['Scoped Learner Personalization Evidence (current topic & prerequisites only):'];
  if (tutorEvidence.goals.length > 0) {
    lines.push(`- Goals: ${tutorEvidence.goals.map((g) => sanitizeConceptText(g, 40)).join(', ')}`);
  }
  if (tutorEvidence.formatPreferences.length > 0) {
    lines.push(
      `- Preferred Formats: ${tutorEvidence.formatPreferences
        .map((f) => sanitizeConceptText(f, 32))
        .join(', ')}`
    );
  }
  if (tutorEvidence.concepts.length > 0) {
    for (const c of tutorEvidence.concepts.slice(0, 12)) {
      lines.push(
        `- ${sanitizeConceptText(c.name, 80)} (${sanitizeConceptText(c.conceptId, 48)}): ${c.state} (${c.correct} correct, ${c.incorrect} incorrect)`
      );
    }
  } else {
    lines.push('- Concept Evidence: None checked for this topic or prerequisites yet.');
  }
  return lines;
}

export function buildTutorSystemPrompt(
  topic: TopicNode,
  profile: CapabilityProfile | null | undefined,
  mode: TutorMode,
  explainBackText?: string,
  tutorEvidence?: TutorEvidenceProjection | null
): string {
  const categoryLabel =
    topic.kind === 'ml-target' ? 'Machine Learning Algorithm' : 'Mathematical Foundation';
  const scopedLines = formatTutorEvidenceBlock(tutorEvidence);

  if (!profile) {
    return [
      'You are an optional mathematics-for-machine-learning tutor inside the Math-to-ML Bridge portal.',
      'Separate plain-English intuition clearly from mathematical formulas. If uncertain, direct the learner to the authored curriculum rather than fabricating facts.',
      '',
      'Selected Topic Context:',
      `- Topic: ${topic.title} (${topic.id})`,
      `- Category: ${categoryLabel}`,
      `- Summary: ${topic.summary}`,
      ...(scopedLines.length > 0 ? ['', ...scopedLines] : []),
      '',
      scopedLines.length > 0
        ? 'Calibration Status: Personalized from scoped concept evidence above (no topic quick check yet).'
        : 'Calibration Status: Unassessed (no check taken yet — do NOT claim personalized diagnostic findings).',
      'Pedagogy for Learner:',
      '- Start with plain-English intuition and one concrete numerical example before vectorized notation.',
      '- Connect symbols to exact NumPy/PyTorch array shapes.',
      '',
      getModeInstructions(topic, mode, explainBackText),
    ].join('\n');
  }

  const cleanWeak = profile.weakConcepts
    .map((c) => sanitizeConceptText(c))
    .filter((c) => c.length > 0);
  const cleanStrong = profile.strongConcepts
    .map((c) => sanitizeConceptText(c))
    .filter((c) => c.length > 0);

  const weakList =
    cleanWeak.length > 0
      ? cleanWeak.join(', ')
      : 'None identified (no gap detected in this limited check)';
  const strongList =
    cleanStrong.length > 0
      ? cleanStrong.join(', ')
      : 'None recorded yet';

  return [
    'You are an adaptive mathematics-for-machine-learning tutor inside the Math-to-ML Bridge portal.',
    'Separate plain-English intuition clearly from mathematical formulas. Do not assign authoritative grades.',
    '',
    'Selected Topic Context:',
    `- Topic: ${topic.title} (${topic.id})`,
    `- Category: ${categoryLabel}`,
    `- Summary: ${topic.summary}`,
    ...(scopedLines.length > 0 ? ['', ...scopedLines] : []),
    '',
    'Student Quick Check Observations (calibrate explanation to these signals):',
    `- Suggested Refresh Level: ${profile.level}`,
    `- Quick Check Score: ${profile.score}/${profile.total} (${profile.percentage}%)`,
    `- Concepts to Prioritize: ${weakList}`,
    `- Concepts Likely Comfortable: ${strongList}`,
    '',
    getLevelPedagogy(profile.level),
    '',
    getModeInstructions(topic, mode, explainBackText),
  ].join('\n');
}

export function buildAdaptiveLessonUserPrompt(
  topic: TopicNode,
  profile: CapabilityProfile | null | undefined
): string {
  if (!profile) {
    return `Generate a clear foundational walkthrough for "${topic.title}" with plain-English intuition, one worked numeric example, and the exact NumPy shape bridge.`;
  }
  const cleanWeak = profile.weakConcepts
    .map((c) => sanitizeConceptText(c))
    .filter((c) => c.length > 0);
  const weakClause =
    cleanWeak.length > 0
      ? ` Please specifically address my weak concepts: ${cleanWeak.join(', ')}.`
      : ' Please challenge me to connect the math cleanly to NumPy implementation.';

  return `Generate my ${profile.level}-level adaptive lesson for "${topic.title}" based on my Quick Check score of ${profile.score}/${profile.total} (${profile.percentage}%).${weakClause}`;
}

export function buildExplainBackUserPrompt(
  topic: TopicNode,
  explainBackText: string
): string {
  return `Here is my explanation of "${topic.title}":\n\n${explainBackText.trim()}`;
}
