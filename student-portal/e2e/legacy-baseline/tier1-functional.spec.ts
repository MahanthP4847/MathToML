import { expect, test } from '@playwright/test';
import { getQuiz1Questions } from '../src/data/quiz1Bank';
import {
  ALL_TOPIC_IDS,
  DEMO_CREDENTIALS,
  MATH_FOUNDATION_TOPIC_IDS,
  ML_TARGET_TOPIC_IDS,
  TOPIC_TITLES,
  assertNoAiSlop,
  attachRuntimeErrorGuards,
  completeQuiz1ByTimeout,
  completeQuiz1WithPattern,
  completeQuiz2WithExactCorrectCount,
  deriveQuiz2Answers,
  enterStudioFromQuiz1Result,
  getQuestionCount,
  loginAsStudent,
  logoutStudent,
  mockGroqStatus,
  mockGroqSuccess,
  nudgeFirstSlider,
  openQuiz2FromStudio,
  readGroqSessionKey,
  readPortalState,
  resetAppState,
  returnToTopicHub,
  selectTopicAndStartQuiz1,
  submitQuiz2WithAnswers,
  type RuntimeErrorGuard,
} from './helpers';

let guard: RuntimeErrorGuard;

test.beforeEach(async ({ page }) => {
  guard = attachRuntimeErrorGuards(page);
});

test.afterEach(() => {
  guard.assertNoErrors();
  guard.dispose();
});

test.describe('Tier 1 — Area 1: Localhost Setup, Clean UI & Dummy Student Login/Session', () => {
  test('T1-A1-01: Clean localhost startup & zero console/hydration errors', async ({ page }) => {
    const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-password')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
  });

  test('T1-A1-02: Zero AI-slop copy & zero dead :3001 or fake streak artifacts', async ({ page }) => {
    await resetAppState(page);
    await assertNoAiSlop(page);

    await loginAsStudent(page);
    await assertNoAiSlop(page);

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toMatch(/4-day streak/i);

    const state = await readPortalState(page);
    expect(state).not.toBeNull();
    for (const topicId of ALL_TOPIC_IDS) {
      expect(state?.nodeMastery[topicId]).toBe('unchecked');
    }
  });

  test('T1-A1-03: Documented demo credentials visible on LoginGate and routes gated', async ({ page }) => {
    await resetAppState(page);
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).toContain(DEMO_CREDENTIALS.email);
    expect(bodyText).toContain(DEMO_CREDENTIALS.password);

    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);
    await expect(page.getByTestId('quiz1-container')).toHaveCount(0);
    await expect(page.getByTestId('tutor-input')).toHaveCount(0);
  });

  test('T1-A1-04: Valid dummy student login unlocks Topic Hub & persists session', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).toContain(DEMO_CREDENTIALS.name);

    const state = await readPortalState(page);
    expect(state?.session?.email).toBe(DEMO_CREDENTIALS.email);
    expect(state?.session?.studentId).toBe(DEMO_CREDENTIALS.studentId);
    for (const topicId of ALL_TOPIC_IDS) {
      expect(state?.nodeMastery[topicId]).toBe('unchecked');
    }
  });

  test('T1-A1-05: Session persists across hard reload', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-email')).toHaveCount(0);
    await expect(page.getByTestId('logout-button')).toBeVisible();
    await expect(page.getByTestId('topic-card-gradient-descent')).toBeVisible();
  });

  test('T1-A1-06: Logout clears active session & re-gates access', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await logoutStudent(page);

    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);
    const state = await readPortalState(page);
    expect(state?.session ?? null).toBeNull();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);
  });
});

test.describe('Tier 1 — Area 2: Topic & Concept Selection (All 10 Topics)', () => {
  test('T1-A2-01: All 3 ML target topic cards rendered & selectable', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    for (const topicId of ML_TARGET_TOPIC_IDS) {
      const card = page.getByTestId(`topic-card-${topicId}`);
      await expect(card).toBeVisible();
      await expect(card).toBeEnabled();
      await expect(card).toContainText(TOPIC_TITLES[topicId]);
      await expect(card).toContainText(/unassessed/i);
    }
  });

  test('T1-A2-02: All 7 math foundation topic cards rendered & selectable', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    for (const topicId of MATH_FOUNDATION_TOPIC_IDS) {
      const card = page.getByTestId(`topic-card-${topicId}`);
      await expect(card).toBeVisible();
      await expect(card).toBeEnabled();
      await expect(card).toContainText(TOPIC_TITLES[topicId]);
      await expect(card).toContainText(/unassessed/i);
    }
  });

  test('T1-A2-03: Selecting an unassessed ML target transitions immediately to Quiz 1', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    await expect(page.getByTestId('quiz1-container')).toContainText('Gradient Descent');
    await expect(page.getByTestId('quiz1-timer')).toHaveText(/^(10:00|09:5\d)$/);

    const state = await readPortalState(page);
    expect(state?.selectedTopicId).toBe('gradient-descent');
    expect(state?.activeStage).toBe('quiz1');
  });

  test('T1-A2-04: Selecting an unassessed math foundation transitions immediately to Quiz 1', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'chain-rule');

    await expect(page.getByTestId('quiz1-container')).toContainText('Chain Rule');
    await expect(page.getByTestId('quiz1-option-0-0')).toBeVisible();
    await assertNoAiSlop(page);
  });

  test('T1-A2-05: Topic status badge progression (Unassessed -> Quiz 1 Level -> Mastered)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    const card = page.getByTestId('topic-card-partial-derivatives');
    await expect(card).toContainText(/unassessed/i);

    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    const { profile } = await completeQuiz1WithPattern(page, 'partial-derivatives', 'rotating');
    await returnToTopicHub(page);

    await expect(card).toContainText(new RegExp(profile.level, 'i'));

    await card.click();
    if (await page.getByTestId('enter-studio-btn').isVisible().catch(() => false)) {
      await enterStudioFromQuiz1Result(page, profile.level);
    }
    await expect(page.getByTestId('open-quiz2-btn')).toBeVisible();
    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'partial-derivatives', 4);
    await returnToTopicHub(page);

    await expect(card).toContainText(/mastered/i);
  });

  test('T1-A2-06: Math Family Tree / curriculum navigation selects valid topic', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    const pcaNode = page.locator('.react-flow__node', { hasText: 'Eigenvalues & PCA' });
    await expect(pcaNode).toBeVisible();
    await pcaNode.click();

    await expect(page.getByTestId('quiz1-container')).toBeVisible();
    await expect(page.getByTestId('quiz1-container')).toContainText('Eigenvalues & PCA');
  });

  test('T1-A2-07: Quiz 1 Advanced (5/5) shows Advanced (not Mastered) until Quiz 2 passes', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    const card = page.getByTestId('topic-card-gradient-descent');
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    const quiz1Answers = getQuiz1Questions('gradient-descent').map((q) => q.correctIndex);
    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', quiz1Answers);
    expect(profile.level).toBe('Advanced');
    expect(profile.percentage).toBe(100);

    await enterStudioFromQuiz1Result(page, 'Advanced');
    const studioHeader = page.locator('h1', { hasText: 'Gradient Descent' }).locator('..');
    await expect(studioHeader).toContainText('Quiz 1: Advanced (100%)');
    await expect(studioHeader).not.toContainText('Mastered');

    await returnToTopicHub(page);
    await expect(card).toContainText('Advanced (100%)');
    await expect(card).not.toContainText('Mastered');

    const stateAfterQuiz1 = await readPortalState(page);
    expect(stateAfterQuiz1?.nodeMastery['gradient-descent']).not.toBe('solid');

    await card.click();
    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'gradient-descent', 5);
    await returnToTopicHub(page);

    await expect(card).toContainText('Mastered');
  });
});

test.describe('Tier 1 — Area 3: Quiz 1 — 10-Min Capability Assessment & Profiling', () => {
  test('T1-A3-01: Quiz 1 renders >=5 MCQs, KaTeX math, and ticking 10:00 countdown', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    const count = await getQuestionCount(page, 'quiz1');
    expect(count).toBeGreaterThanOrEqual(5);
    expect(await page.locator('.katex').count()).toBeGreaterThan(0);

    await expect(page.getByTestId('quiz1-timer')).toHaveText(/^(10:00|09:59)$/);
    await page.clock.fastForward(4_000);
    await expect(page.getByTestId('quiz1-timer')).toHaveText(/^09:5[56]$/);
  });

  test('T1-A3-02: Early submission grades answers & persists manual CapabilityProfile', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    await page.clock.fastForward(78_000);
    const timerBeforeSubmit = await page.getByTestId('quiz1-timer').innerText();
    expect(timerBeforeSubmit).toMatch(/^08:4[12]$/);

    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    expect(profile.submittedVia).toBe('manual');
    expect(profile.timeSpentSeconds).toBeGreaterThanOrEqual(75);
    expect(profile.timeSpentSeconds).toBeLessThanOrEqual(82);
    await expect(page.getByTestId('enter-studio-btn')).toBeVisible();
  });

  test('T1-A3-03: Scoring on chain-rule classifies level & persists weak/strong concepts', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'chain-rule');

    const { profile } = await completeQuiz1WithPattern(page, 'chain-rule', 'rotating');
    expect(profile.weakConcepts.length + profile.strongConcepts.length).toBe(profile.total);
    expect(profile.submittedVia).toBe('manual');

    await enterStudioFromQuiz1Result(page, profile.level);
  });

  test('T1-A3-04: Scoring on dot-product-projections propagates exact profile to Studio', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'dot-product-projections');

    const { profile } = await completeQuiz1WithPattern(page, 'dot-product-projections', [1, 2, 0, 1, 2]);
    await enterStudioFromQuiz1Result(page, profile.level);
    await expect(page.getByTestId('tutor-calibration-badge')).toContainText(`${profile.score}/${profile.total}`);
  });

  test('T1-A3-05: Expiration at 00:00 auto-submits Quiz 1 (submittedVia: timeout)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigen-basics');

    await page.getByTestId('quiz1-option-0-0').click();
    await page.clock.fastForward(600_500);

    const resultLocator = page.getByTestId('quiz1-result');
    await expect(resultLocator).toBeVisible();
    await page.clock.resume();
    const state = await readPortalState(page);
    const profile = state?.capabilityProfiles['eigen-basics'];
    expect(profile).toBeDefined();
    expect(profile?.submittedVia).toBe('timeout');
    expect(profile?.score).toBeLessThanOrEqual(1);
    expect(profile?.level).toBe('Beginner');
    expect(profile?.timeSpentSeconds).toBe(600);
    await expect(resultLocator).toContainText('Beginner');
  });

  test('T1-A3-06: enter-studio-btn transitions to Adaptive Studio & persists across reload', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('tutor-calibration-badge')).toBeVisible();
    await expect(page.getByTestId('tutor-calibration-badge')).toContainText('Beginner');
  });
});

test.describe('Tier 1 — Area 4: Groq API, Adaptive Tutor & Interactive Simulators', () => {
  test('T1-A4-01: GET /api/groq/status returns valid configuration schema', async ({ page }) => {
    const response = await page.request.get('/api/groq/status');
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      hasServerKey: unknown;
      defaultModel: unknown;
      availableModels: unknown;
    };
    expect(typeof body.hasServerKey).toBe('boolean');
    expect(body.defaultModel).toBe('openai/gpt-oss-120b');
    expect(Array.isArray(body.availableModels)).toBe(true);
    expect(body.availableModels).toContain('openai/gpt-oss-120b');
    expect(body.availableModels).toContain('openai/gpt-oss-20b');
  });

  test('T1-A4-02: Generate Adaptive Lesson sends Quiz 1 CapabilityProfile to /api/groq', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, {
      responseText: 'Tailored beginner lesson for gradient descent step size.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);

    const sent = capture.payloads[0];
    expect(sent.topicId).toBe('gradient-descent');
    expect(sent.mode).toBe('lesson');
    expect(sent.capabilityProfile.level).toBe('Beginner');
    expect(sent.capabilityProfile.score).toBe(0);
    expect(sent.capabilityProfile.total).toBe(profile.total);
    expect(sent.capabilityProfile.weakConcepts).toEqual(profile.weakConcepts);
    await expect(page.locator('body')).toContainText('Tailored beginner lesson for gradient descent step size.');
  });

  test('T1-A4-03: Interactive Q&A chat propagates profile & conversation history', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, {
      responseText: 'Centering data shifts the mean to zero so covariance captures variance around origin.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1WithPattern(page, 'eigenvalues-pca', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);

    const promptText = 'Why do we center data before PCA?';
    await page.getByTestId('tutor-input').fill(promptText);
    await page.getByTestId('tutor-send-btn').click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    const sent = capture.payloads[0];
    expect(sent.mode).toBe('qa');
    expect(sent.topicId).toBe('eigenvalues-pca');
    expect(sent.capabilityProfile.level).toBe(profile.level);
    expect(sent.messages.some((m) => m.role === 'user' && m.content.includes(promptText))).toBe(true);
    await expect(page.getByTestId('tutor-input')).toHaveValue('');
    await expect(page.locator('body')).toContainText('Centering data shifts the mean to zero');
  });

  test('T1-A4-04: Explain-It-Back AI evaluator calls /api/groq with mode explain-back', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, {
      responseText: 'Strong intuition on holding other variables constant while differentiating.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    const { profile } = await completeQuiz1ByTimeout(page, 'partial-derivatives');
    await enterStudioFromQuiz1Result(page, profile.level);

    const explainTab = page.getByRole('button', { name: /explain-it-back/i }).first();
    if (await explainTab.isVisible().catch(() => false)) {
      await explainTab.click();
    }
    const explainInput = page.getByPlaceholder(/explain/i).first();
    await expect(explainInput).toBeVisible();
    await explainInput.fill('A partial derivative differentiates with respect to one variable while freezing others.');
    const evalBtn = page.getByRole('button', { name: /evaluate|submit explanation|check understanding/i }).first();
    await evalBtn.click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    const sent = capture.payloads[0];
    expect(sent.mode).toBe('explain-back');
    expect(sent.capabilityProfile.level).toBe('Beginner');
    expect((sent.explainBackText ?? '').length).toBeGreaterThan(10);
    await expect(page.locator('body')).toContainText('Strong intuition on holding other variables constant');
  });

  test('T1-A4-05: In-app Groq API key modal saves key to sessionStorage & forwards x-groq-api-key', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_test_session_12345');
    await page.getByTestId('api-key-save-btn').click();

    expect(await readGroqSessionKey(page)).toBe('gsk_test_session_12345');
    const rawLocalStorage = await page.evaluate(() => JSON.stringify(window.localStorage));
    expect(rawLocalStorage).not.toContain('gsk_test_session_12345');

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.headers[0]['x-groq-api-key']).toBe('gsk_test_session_12345');
  });

  test('T1-A4-06: Interactive Simulators (All 10 Topics) & X-Ray Ask AI Tutor', async ({ page }) => {
    test.setTimeout(120_000);
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, { responseText: 'Operator explanation from X-Ray.' });

    await loginAsStudent(page);

    for (const topicId of ALL_TOPIC_IDS) {
      await selectTopicAndStartQuiz1(page, topicId);
      const { profile } = await completeQuiz1WithPattern(page, topicId, 'first');
      await enterStudioFromQuiz1Result(page, profile.level);
      await assertNoAiSlop(page);

      await nudgeFirstSlider(page);

      if (topicId === 'gradient-descent') {
        const askTutorBtn = page
          .getByTestId('xray-ask-tutor-btn')
          .or(page.getByRole('button', { name: /ask ai tutor/i }))
          .first();
        await expect(askTutorBtn).toBeVisible();
        await askTutorBtn.click();
        await expect.poll(() => capture.payloads.length).toBeGreaterThanOrEqual(1);
        expect(capture.payloads[0].topicId).toBe('gradient-descent');
        expect(capture.payloads[0].capabilityProfile.level).toBe(profile.level);
      }

      await returnToTopicHub(page);
    }
  });
});

test.describe('Tier 1 — Area 5: Quiz 2 Mastery Verification & End-to-End Integration', () => {
  test('T1-A5-01: open-quiz2-btn opens >=5 fresh mastery MCQs distinct from Quiz 1', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const quiz1Text = await page.getByTestId('quiz1-container').innerText();

    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const q2Count = await getQuestionCount(page, 'quiz2');
    expect(q2Count).toBeGreaterThanOrEqual(5);
    const quiz2Text = await page.getByTestId('quiz2-container').innerText();
    expect(quiz2Text).not.toBe(quiz1Text);

    const state = await readPortalState(page);
    expect(state?.activeStage).toBe('quiz2');
  });

  test('T1-A5-02: Quiz 2 pass (>=70%, 4/5 = 80%) marks topic Mastered with deltaVsQuiz1', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const { resultText, masteryResult } = await completeQuiz2WithExactCorrectCount(page, 'gradient-descent', 4);
    expect(masteryResult.deltaVsQuiz1).toBe(80 - profile.percentage);
    expect(resultText).toContain('+80%');
    expect(masteryResult.questionResults.every((q) => q.explanation.length > 0)).toBe(true);
  });

  test('T1-A5-03: Quiz 2 fail (<70%, 2/5 = 40%) marks Needs Review without mastery', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1WithPattern(page, 'eigenvalues-pca', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const { masteryResult } = await completeQuiz2WithExactCorrectCount(page, 'eigenvalues-pca', 2);
    expect(masteryResult.verdict).toBe('Needs Review');
    expect(masteryResult.passed).toBe(false);
    expect(masteryResult.questionResults.length).toBeGreaterThanOrEqual(5);
  });

  test('T1-A5-04: Retaking Quiz 2 after Needs Review updates score to Mastered (5/5 = 100%)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1WithPattern(page, 'eigenvalues-pca', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    await completeQuiz2WithExactCorrectCount(page, 'eigenvalues-pca', 2);

    const passAnswers = await deriveQuiz2Answers(page, 'eigenvalues-pca', 5);
    const { masteryResult, resultText } = await submitQuiz2WithAnswers(page, 'eigenvalues-pca', passAnswers);
    expect(masteryResult.score).toBe(5);
    expect(masteryResult.percentage).toBe(100);
    expect(masteryResult.passed).toBe(true);
    expect(masteryResult.verdict).toBe('Mastered');
    expect(resultText).toMatch(/Mastered/i);

    const state = await readPortalState(page);
    expect(state?.nodeMastery['eigenvalues-pca']).toBe('solid');
  });

  test('T1-A5-05: Quiz 2 works completely for a Math Foundation topic (log-probability)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'log-probability');
    const { profile } = await completeQuiz1WithPattern(page, 'log-probability', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    await completeQuiz2WithExactCorrectCount(page, 'log-probability', 4);
    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-log-probability')).toContainText(/mastered/i);
  });

  test('T1-A5-06: Full 5-stage integrated navigation & reload persistence at Quiz 2 result', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'softmax-cross-entropy');
    const { profile } = await completeQuiz1WithPattern(page, 'softmax-cross-entropy', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    await completeQuiz2WithExactCorrectCount(page, 'softmax-cross-entropy', 4);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('quiz2-result')).toBeVisible();
    await expect(page.getByTestId('quiz2-result')).toContainText('Mastered');

    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-softmax-cross-entropy')).toContainText(/mastered/i);
  });
});
