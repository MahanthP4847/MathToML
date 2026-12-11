import { expect, type ConsoleMessage, type Page, type Route } from '@playwright/test';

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

export type CapabilityLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ActiveStage = 'topics' | 'quiz1' | 'studio' | 'quiz2';
export type TutorMode = 'lesson' | 'qa' | 'explain-back';

export interface CapabilityProfileSnapshot {
  topicId: TopicId;
  score: number;
  total: number;
  percentage: number;
  level: CapabilityLevel;
  weakConcepts: string[];
  strongConcepts: string[];
  timeSpentSeconds: number;
  submittedVia: 'manual' | 'timeout';
  completedAt: string;
}

export interface MasteryQuestionResultSnapshot {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface MasteryResultSnapshot {
  topicId: TopicId;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  verdict: 'Mastered' | 'Needs Review';
  deltaVsQuiz1: number | null;
  weakConcepts: string[];
  questionResults: MasteryQuestionResultSnapshot[];
  completedAt: string;
}

export interface StudentSessionSnapshot {
  studentId: string;
  name: string;
  email: string;
  loggedInAt: string;
}

export interface PortalStateSnapshot {
  session: StudentSessionSnapshot | null;
  activeStage: ActiveStage;
  activeView: 'dashboard' | 'studio';
  selectedTopicId: TopicId;
  nodeMastery: Record<string, 'unchecked' | 'needs-refresh' | 'solid'>;
  capabilityProfiles: Record<string, CapabilityProfileSnapshot>;
  masteryResults: Record<string, MasteryResultSnapshot>;
  quiz1Deadlines: Record<string, number>;
}

export interface GroqPostPayload {
  topicId: TopicId;
  capabilityProfile: CapabilityProfileSnapshot;
  mode: TutorMode;
  model?: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  explainBackText?: string;
}

export interface GroqMockCapture {
  payloads: GroqPostPayload[];
  headers: Array<Record<string, string>>;
}

export interface RuntimeErrorGuard {
  allowApiHttpErrors: (statuses?: number[]) => void;
  allowNetworkAborts: () => void;
  assertNoErrors: () => void;
  dispose: () => void;
}

export const PORTAL_STORAGE_KEY = 'math_to_ml_portal_v2';
export const GROQ_KEY_STORAGE_KEY = 'math_to_ml_groq_key';

export const DEMO_CREDENTIALS = {
  email: 'student@mathtoml.edu',
  password: 'math2ml-2026',
  name: 'Alex Rivera',
  studentId: 'STU-2026-01',
} as const;

export const ML_TARGET_TOPIC_IDS: readonly TopicId[] = [
  'gradient-descent',
  'eigenvalues-pca',
  'softmax-cross-entropy',
];

export const MATH_FOUNDATION_TOPIC_IDS: readonly TopicId[] = [
  'partial-derivatives',
  'chain-rule',
  'matrix-mult-transpose',
  'dot-product-projections',
  'variance-covariance',
  'eigen-basics',
  'log-probability',
];

export const ALL_TOPIC_IDS: readonly TopicId[] = [
  ...ML_TARGET_TOPIC_IDS,
  ...MATH_FOUNDATION_TOPIC_IDS,
];

export const TOPIC_TITLES: Record<TopicId, string> = {
  'partial-derivatives': 'Partial Derivatives',
  'chain-rule': 'Chain Rule',
  'matrix-mult-transpose': 'Matrix Multiplication & Transpose',
  'dot-product-projections': 'Dot Product & Projections',
  'variance-covariance': 'Variance & Covariance Matrix',
  'eigen-basics': 'Eigenvalues & Eigenvectors',
  'log-probability': 'Logarithms & Probability Distributions',
  'gradient-descent': 'Gradient Descent',
  'eigenvalues-pca': 'Eigenvalues & PCA',
  'softmax-cross-entropy': 'Softmax & Cross-Entropy',
};

export const AI_SLOP_MARKERS: readonly string[] = [
  'LES ANIMALS',
  'Slightly different',
  'Prajwal',
  '1RV25CI128',
  'UX & Math',
  '00 / STUDIO',
  'Copy Student URL',
  'Simulator in Phase 2',
];

export const GROQ_POST_REGEX = /\/api\/groq\/?$/;
export const GROQ_STATUS_REGEX = /\/api\/groq\/status\/?$/;

const HYDRATION_PATTERN =
  /Hydration failed|did not match|There was an error while hydrating|Hydration completed but contains mismatches|hydration mismatch/i;

export function attachRuntimeErrorGuards(page: Page): RuntimeErrorGuard {
  const pageErrors: string[] = [];
  const hydrationErrors: string[] = [];
  const consoleErrors: string[] = [];
  const allowedStatuses = new Set<number>();
  let networkAbortsAllowed = false;

  const onPageError = (err: Error) => {
    pageErrors.push(`${err.name}: ${err.message}`);
  };

  const onConsole = (msg: ConsoleMessage) => {
    const text = msg.text();
    if (HYDRATION_PATTERN.test(text)) {
      hydrationErrors.push(text);
      return;
    }
    if (msg.type() === 'error') {
      const statusMatch = text.match(/status of (\d{3})/);
      if (statusMatch && allowedStatuses.has(Number(statusMatch[1]))) {
        return;
      }
      if (networkAbortsAllowed && /ERR_FAILED|Failed to load resource/i.test(text)) {
        return;
      }
      consoleErrors.push(text);
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  return {
    allowApiHttpErrors(statuses: number[] = [400, 401, 429, 502, 504]) {
      for (const s of statuses) {
        allowedStatuses.add(s);
      }
    },
    allowNetworkAborts() {
      networkAbortsAllowed = true;
    },
    assertNoErrors() {
      expect(pageErrors, `Uncaught pageerror:\n${pageErrors.join('\n')}`).toEqual([]);
      expect(hydrationErrors, `React hydration error:\n${hydrationErrors.join('\n')}`).toEqual([]);
      expect(consoleErrors, `Unexpected console.error:\n${consoleErrors.join('\n')}`).toEqual([]);
    },
    dispose() {
      page.off('pageerror', onPageError);
      page.off('console', onConsole);
    },
  };
}

export async function resetAppState(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('login-email')).toBeVisible();
}

export async function readPortalState(page: Page): Promise<PortalStateSnapshot | null> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PortalStateSnapshot;
    } catch {
      return null;
    }
  }, PORTAL_STORAGE_KEY);
}

export async function readGroqSessionKey(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.sessionStorage.getItem(key), GROQ_KEY_STORAGE_KEY);
}

export async function assertNoAiSlop(page: Page): Promise<void> {
  const bodyText = await page.evaluate(() => document.body.innerText);
  for (const marker of AI_SLOP_MARKERS) {
    expect(bodyText, `Unexpected AI-slop text "${marker}" found`).not.toContain(marker);
  }
  const hrefs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href') ?? '')
  );
  for (const href of hrefs) {
    expect(href, `Dead port 3001 link found: ${href}`).not.toContain(':3001');
  }
}

export async function loginAsStudent(
  page: Page,
  creds: { email: string; password: string } = DEMO_CREDENTIALS
): Promise<void> {
  await page.getByTestId('login-email').fill(creds.email);
  await page.getByTestId('login-password').fill(creds.password);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('login-email')).toBeHidden();
  await expect(page.getByTestId('logout-button')).toBeVisible();
  await expect(page.getByTestId('topic-card-gradient-descent')).toBeVisible();
}

export async function logoutStudent(page: Page): Promise<void> {
  await page.getByTestId('logout-button').click();
  await expect(page.getByTestId('login-email')).toBeVisible();
  await expect(page.getByTestId('login-submit')).toBeVisible();
}

export async function selectTopicAndStartQuiz1(page: Page, topicId: TopicId): Promise<void> {
  await page.getByTestId(`topic-card-${topicId}`).click();
  await expect(page.getByTestId('quiz1-container')).toBeVisible();
  await expect(page.getByTestId('quiz1-timer')).toBeVisible();
}

export async function returnToTopicHub(page: Page): Promise<void> {
  const hubButton = page
    .getByRole('button', { name: /topics & overview|all topics|back to topics|topic hub|back to hub|topics/i })
    .first();
  await expect(hubButton).toBeVisible();
  await hubButton.click();
  await expect(page.getByTestId('topic-card-gradient-descent')).toBeVisible();
}

export async function getQuestionCount(page: Page, prefix: 'quiz1' | 'quiz2'): Promise<number> {
  let count = 0;
  while (true) {
    const firstOption = page.getByTestId(`${prefix}-option-${count}-0`);
    if ((await firstOption.count()) === 0) {
      break;
    }
    count += 1;
  }
  return count;
}

export async function getOptionCountForQuestion(
  page: Page,
  prefix: 'quiz1' | 'quiz2',
  questionIndex: number
): Promise<number> {
  let optCount = 0;
  while (true) {
    const opt = page.getByTestId(`${prefix}-option-${questionIndex}-${optCount}`);
    if ((await opt.count()) === 0) {
      break;
    }
    optCount += 1;
  }
  return optCount;
}

export function expectedLevelForPercentage(percentage: number): CapabilityLevel {
  if (percentage < 50) return 'Beginner';
  if (percentage < 80) return 'Intermediate';
  return 'Advanced';
}

export function assertCapabilityProfileInvariants(
  profile: CapabilityProfileSnapshot | undefined,
  topicId: TopicId,
  resultText: string
): asserts profile is CapabilityProfileSnapshot {
  expect(profile, `Missing capabilityProfile for ${topicId} in localStorage`).toBeDefined();
  if (!profile) {
    throw new Error(`Missing capabilityProfile for ${topicId}`);
  }
  expect(profile.topicId).toBe(topicId);
  expect(profile.total).toBeGreaterThanOrEqual(5);
  expect(profile.score).toBeGreaterThanOrEqual(0);
  expect(profile.score).toBeLessThanOrEqual(profile.total);
  expect(profile.percentage).toBe(Math.round((profile.score / profile.total) * 100));
  expect(profile.level).toBe(expectedLevelForPercentage(profile.percentage));
  expect(profile.weakConcepts.length + profile.strongConcepts.length).toBe(profile.total);
  expect(resultText).toContain(profile.level);
  expect(resultText).toMatch(new RegExp(`${profile.score}\\s*/\\s*${profile.total}`));
  expect(resultText).toContain(`${profile.percentage}%`);
}

export async function completeQuiz1WithPattern(
  page: Page,
  topicId: TopicId,
  pattern: number[] | 'first' | 'rotating' = 'first'
): Promise<{ resultText: string; profile: CapabilityProfileSnapshot }> {
  const questionCount = await getQuestionCount(page, 'quiz1');
  expect(questionCount).toBeGreaterThanOrEqual(5);

  for (let qIdx = 0; qIdx < questionCount; qIdx += 1) {
    const optCount = await getOptionCountForQuestion(page, 'quiz1', qIdx);
    expect(optCount).toBeGreaterThanOrEqual(2);
    let chosenOpt = 0;
    if (Array.isArray(pattern)) {
      chosenOpt = (pattern[qIdx] ?? 0) % optCount;
    } else if (pattern === 'rotating') {
      chosenOpt = qIdx % optCount;
    }
    await page.getByTestId(`quiz1-option-${qIdx}-${chosenOpt}`).click();
  }

  await page.getByTestId('quiz1-submit').click();
  const resultLocator = page.getByTestId('quiz1-result');
  await expect(resultLocator).toBeVisible();
  const resultText = await resultLocator.innerText();

  const state = await readPortalState(page);
  const profile = state?.capabilityProfiles[topicId];
  assertCapabilityProfileInvariants(profile, topicId, resultText);
  return { resultText, profile };
}

export async function completeQuiz1ByTimeout(
  page: Page,
  topicId: TopicId,
  advanceMs = 601_000
): Promise<{ resultText: string; profile: CapabilityProfileSnapshot }> {
  await page.clock.fastForward(advanceMs);
  const resultLocator = page.getByTestId('quiz1-result');
  await expect(resultLocator).toBeVisible();
  await page.clock.resume();
  const resultText = await resultLocator.innerText();

  const state = await readPortalState(page);
  const profile = state?.capabilityProfiles[topicId];
  assertCapabilityProfileInvariants(profile, topicId, resultText);
  expect(profile.score).toBe(0);
  expect(profile.percentage).toBe(0);
  expect(profile.level).toBe('Beginner');
  expect(profile.submittedVia).toBe('timeout');
  return { resultText, profile };
}

export async function nudgeFirstSlider(page: Page): Promise<void> {
  const slider = page.getByRole('slider').first();
  await expect(slider).toBeVisible();
  const simulatorPanel = page
    .locator('div.rounded-xl')
    .filter({ has: slider })
    .filter({ has: page.locator('h3') })
    .first();
  const beforeText = await simulatorPanel.innerText();
  const currentVal = await slider.inputValue();
  const minVal = (await slider.getAttribute('min')) ?? '0';
  const maxVal = (await slider.getAttribute('max')) ?? '1';
  const targetVal = Number(currentVal) === Number(maxVal) ? minVal : maxVal;
  await slider.fill(targetVal);
  await expect(slider).toHaveValue(String(Number(targetVal)));
  await expect
    .poll(async () => simulatorPanel.innerText())
    .not.toBe(beforeText);
}

export async function assertNoFakeTutorFallback(
  page: Page,
  options?: { expectedUserMessages?: number }
): Promise<void> {
  await expect(page.getByTestId('tutor-error')).toBeVisible();
  const tutorPanel = page
    .locator('section')
    .filter({ has: page.getByTestId('tutor-calibration-badge') })
    .first();
  await expect(tutorPanel).toBeVisible();

  await expect(
    tutorPanel.getByText(/Adaptive\s+(Beginner|Intermediate|Advanced)?\s*Lesson\s*—/i)
  ).toHaveCount(0);
  await expect(tutorPanel.getByText(/^Groq Tutor \(/i)).toHaveCount(0);
  await expect(tutorPanel.getByText(/Groq Explain-It-Back Feedback/i)).toHaveCount(0);
  await expect(tutorPanel.getByRole('article')).toHaveCount(0);

  if (options?.expectedUserMessages !== undefined) {
    const userMessages = tutorPanel.getByText(/^You$/i);
    if (options.expectedUserMessages === 0) {
      await expect(userMessages).toHaveCount(0);
    } else {
      await expect
        .poll(async () => userMessages.count())
        .toBeLessThanOrEqual(options.expectedUserMessages);
    }
  }

  const panelText = await tutorPanel.innerText();
  expect(panelText).not.toMatch(
    /offline fallback|canned response|simulated ai|mocked response|placeholder lesson/i
  );
}

export async function enterStudioFromQuiz1Result(
  page: Page,
  expectedLevel: CapabilityLevel
): Promise<void> {
  await page.getByTestId('enter-studio-btn').click();
  const badge = page.getByTestId('tutor-calibration-badge');
  await expect(badge).toBeVisible();
  await expect(badge).toContainText(expectedLevel);
}

export async function openQuiz2FromStudio(page: Page): Promise<void> {
  await page.getByTestId('open-quiz2-btn').click();
  await expect(page.getByTestId('quiz2-container')).toBeVisible();
}

export async function submitQuiz2WithAnswers(
  page: Page,
  topicId: TopicId,
  answers: number[] | 'first'
): Promise<{ resultText: string; masteryResult: MasteryResultSnapshot }> {
  const questionCount = await getQuestionCount(page, 'quiz2');
  expect(questionCount).toBeGreaterThanOrEqual(5);

  for (let qIdx = 0; qIdx < questionCount; qIdx += 1) {
    const optCount = await getOptionCountForQuestion(page, 'quiz2', qIdx);
    expect(optCount).toBeGreaterThanOrEqual(2);
    const chosenOpt = Array.isArray(answers) ? (answers[qIdx] ?? 0) % optCount : 0;
    await page.getByTestId(`quiz2-option-${qIdx}-${chosenOpt}`).click();
  }

  await page.getByTestId('quiz2-submit').click();
  const resultLocator = page.getByTestId('quiz2-result');
  await expect(resultLocator).toBeVisible();
  const resultText = await resultLocator.innerText();

  const state = await readPortalState(page);
  const masteryResult = state?.masteryResults[topicId];
  expect(masteryResult, `Missing masteryResult for ${topicId} in localStorage`).toBeDefined();
  if (!masteryResult) {
    throw new Error(`Missing masteryResult for ${topicId}`);
  }
  return { resultText, masteryResult };
}

export async function deriveQuiz2Answers(
  page: Page,
  topicId: TopicId,
  targetCorrectCount: number
): Promise<number[]> {
  const state = await readPortalState(page);
  const previous = state?.masteryResults[topicId];
  expect(previous?.questionResults.length).toBeGreaterThanOrEqual(5);
  const questionResults = previous?.questionResults ?? [];

  const retakeBtn = page.getByRole('button', { name: /retake/i });
  if (await retakeBtn.isVisible()) {
    await retakeBtn.click();
    await expect(page.getByTestId('quiz2-option-0-0')).toBeVisible();
  }

  const derived: number[] = [];
  for (let i = 0; i < questionResults.length; i += 1) {
    const optCount = await getOptionCountForQuestion(page, 'quiz2', i);
    expect(optCount).toBeGreaterThanOrEqual(2);
    const correctIdx = questionResults[i].correctIndex;
    expect(
      Number.isInteger(correctIdx) && correctIdx >= 0 && correctIdx < optCount,
      `Invalid correctIndex ${correctIdx} for quiz2 question ${i} (optCount=${optCount})`
    ).toBe(true);
    if (i < targetCorrectCount) {
      derived.push(correctIdx);
    } else {
      derived.push((correctIdx + 1) % optCount);
    }
  }
  return derived;
}

export async function completeQuiz2WithExactCorrectCount(
  page: Page,
  topicId: TopicId,
  targetCorrectCount: number
): Promise<{ resultText: string; masteryResult: MasteryResultSnapshot }> {
  await submitQuiz2WithAnswers(page, topicId, 'first');
  const answers = await deriveQuiz2Answers(page, topicId, targetCorrectCount);
  const result = await submitQuiz2WithAnswers(page, topicId, answers);

  const expectedPct = Math.round((targetCorrectCount / result.masteryResult.total) * 100);
  const expectedPassed = expectedPct >= 70;
  expect(result.masteryResult.score).toBe(targetCorrectCount);
  expect(result.masteryResult.percentage).toBe(expectedPct);
  expect(result.masteryResult.passed).toBe(expectedPassed);
  expect(result.masteryResult.verdict).toBe(expectedPassed ? 'Mastered' : 'Needs Review');
  expect(result.resultText).toMatch(new RegExp(result.masteryResult.verdict, 'i'));
  expect(result.resultText).toContain(`${expectedPct}%`);

  const stateAfter = await readPortalState(page);
  if (expectedPassed) {
    expect(stateAfter?.nodeMastery[topicId]).toBe('solid');
  } else {
    expect(stateAfter?.nodeMastery[topicId]).not.toBe('solid');
  }

  return result;
}

export async function mockGroqStatus(
  page: Page,
  status: {
    hasServerKey: boolean;
    defaultModel?: string;
    availableModels?: string[];
  }
): Promise<void> {
  await page.route(GROQ_STATUS_REGEX, async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        hasServerKey: status.hasServerKey,
        defaultModel: status.defaultModel ?? 'openai/gpt-oss-120b',
        availableModels: status.availableModels ?? [
          'openai/gpt-oss-120b',
          'openai/gpt-oss-20b',
        ],
      }),
    });
  });
}

export async function mockGroqSuccess(
  page: Page,
  options?: {
    responseText?: string | ((payload: GroqPostPayload) => string);
    model?: string;
    delayMs?: number;
  }
): Promise<GroqMockCapture> {
  const capture: GroqMockCapture = { payloads: [], headers: [] };

  await page.route(GROQ_POST_REGEX, async (route: Route) => {
    const request = route.request();
    if (request.method() !== 'POST') {
      await route.fallback();
      return;
    }

    const payload = request.postDataJSON() as GroqPostPayload;
    capture.payloads.push(payload);
    capture.headers.push(request.headers());

    if (options?.delayMs && options.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }

    const content =
      typeof options?.responseText === 'function'
        ? options.responseText(payload)
        : (options?.responseText ??
          `Calibrated ${payload.mode} response for ${payload.topicId} (${payload.capabilityProfile.level} ${payload.capabilityProfile.score}/${payload.capabilityProfile.total}).`);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        content,
        model: options?.model ?? payload.model ?? 'openai/gpt-oss-120b',
        usage: { prompt_tokens: 120, completion_tokens: 64, total_tokens: 184 },
        appliedContext: {
          topicId: payload.topicId,
          level: payload.capabilityProfile.level,
          score: payload.capabilityProfile.score,
          total: payload.capabilityProfile.total,
          weakConcepts: payload.capabilityProfile.weakConcepts,
        },
      }),
    });
  });

  return capture;
}

export async function mockGroqError(
  page: Page,
  err: {
    status: 400 | 401 | 429 | 502 | 504;
    code: string;
    message: string;
    retryAfterSeconds?: number;
  }
): Promise<GroqMockCapture> {
  const capture: GroqMockCapture = { payloads: [], headers: [] };

  await page.route(GROQ_POST_REGEX, async (route: Route) => {
    const request = route.request();
    if (request.method() !== 'POST') {
      await route.fallback();
      return;
    }

    const payload = request.postDataJSON() as GroqPostPayload;
    capture.payloads.push(payload);
    capture.headers.push(request.headers());

    await route.fulfill({
      status: err.status,
      contentType: 'application/json',
      body: JSON.stringify({
        error: {
          code: err.code,
          message: err.message,
          ...(err.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: err.retryAfterSeconds }
            : {}),
        },
      }),
    });
  });

  return capture;
}
