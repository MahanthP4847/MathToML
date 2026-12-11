import { expect, test } from '@playwright/test';
import {
  ALL_TOPIC_IDS,
  TOPIC_TITLES,
  assertNoAiSlop,
  assertNoFakeTutorFallback,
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
  type GroqPostPayload,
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

test.describe('Tier 4 — Real-World End-to-End Student Workloads', () => {
  test('T4-01: Struggling Beginner Full Recovery Loop (gradient-descent)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await assertNoAiSlop(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, {
      responseText: 'Beginner recovery lesson focusing on learning rate stability.',
    });

    await loginAsStudent(page);
    await expect(page.getByTestId('topic-card-gradient-descent')).toContainText(/unassessed/i);

    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, 'Beginner');

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].capabilityProfile.level).toBe('Beginner');
    expect(capture.payloads[0].capabilityProfile.weakConcepts).toEqual(profile.weakConcepts);

    await page.getByTestId('tutor-input').fill('What happens if alpha is too large?');
    await page.getByTestId('tutor-send-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(2);
    expect(capture.payloads[1].capabilityProfile.level).toBe('Beginner');

    await nudgeFirstSlider(page);

    const askTutorBtn = page
      .getByTestId('xray-ask-tutor-btn')
      .or(page.getByRole('button', { name: /ask ai tutor/i }))
      .first();
    await expect(askTutorBtn).toBeVisible();
    await askTutorBtn.click();
    await expect.poll(() => capture.payloads.length).toBe(3);

    await openQuiz2FromStudio(page);
    const { masteryResult, resultText } = await completeQuiz2WithExactCorrectCount(
      page,
      'gradient-descent',
      4
    );
    expect(masteryResult.verdict).toBe('Mastered');
    expect(resultText).toContain('+80%');

    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-gradient-descent')).toContainText(/mastered/i);
  });

  test('T4-02: Fast-Track & Explain-It-Back Workload (eigenvalues-pca)', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page, {
      responseText: 'Accurate synthesis of covariance eigendecomposition in PCA.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1WithPattern(page, 'eigenvalues-pca', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);

    const modelSelect = page.getByRole('combobox').first();
    if (await modelSelect.isVisible().catch(() => false)) {
      await modelSelect.selectOption('openai/gpt-oss-20b');
    } else {
      await page.getByRole('button', { name: /llama-3\.1-8b-instant|8b/i }).first().click();
    }

    const explainTab = page.getByRole('button', { name: /explain-it-back/i }).first();
    if (await explainTab.isVisible().catch(() => false)) {
      await explainTab.click();
    }
    const explainInput = page.getByPlaceholder(/explain/i).first();
    await expect(explainInput).toBeVisible();
    await explainInput.fill(
      'PCA projects centered features onto the top eigenvectors of the covariance matrix.'
    );
    await page
      .getByRole('button', { name: /evaluate|submit explanation|check understanding/i })
      .first()
      .click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].mode).toBe('explain-back');
    expect(capture.payloads[0].capabilityProfile.level).toBe(profile.level);
    expect(capture.payloads[0].model).toBe('openai/gpt-oss-20b');

    const slider = page.getByRole('slider').first();
    await expect(slider).toBeVisible();

    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'eigenvalues-pca', 5);
    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-eigenvalues-pca')).toContainText(/mastered/i);
  });

  test('T4-03: Distracted Student Timeout-to-Mastery Recovery (softmax-cross-entropy)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'softmax-cross-entropy');
    await page.getByTestId('quiz1-option-0-0').click();
    await page.clock.fastForward(600_500);

    await expect(page.getByTestId('quiz1-result')).toBeVisible();
    await page.clock.resume();
    const stateAfterQ1 = await readPortalState(page);
    const q1Profile = stateAfterQ1?.capabilityProfiles['softmax-cross-entropy'];
    expect(q1Profile?.submittedVia).toBe('timeout');
    expect(q1Profile?.level).toBe('Beginner');

    await enterStudioFromQuiz1Result(page, 'Beginner');
    await assertNoAiSlop(page);
    await expect(page.getByRole('slider').first()).toBeVisible();

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].capabilityProfile.level).toBe('Beginner');

    await openQuiz2FromStudio(page);
    const { masteryResult: failRes } = await completeQuiz2WithExactCorrectCount(
      page,
      'softmax-cross-entropy',
      2
    );
    expect(failRes.verdict).toBe('Needs Review');
    expect(failRes.questionResults.every((q) => q.explanation.length > 0)).toBe(true);

    const passAnswers = await deriveQuiz2Answers(page, 'softmax-cross-entropy', 4);
    const { masteryResult: passRes } = await submitQuiz2WithAnswers(
      page,
      'softmax-cross-entropy',
      passAnswers
    );
    expect(passRes.verdict).toBe('Mastered');

    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-softmax-cross-entropy')).toContainText(/mastered/i);
  });

  test('T4-04: Multi-Topic Study Session (chain-rule Foundation -> gradient-descent ML Target)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'chain-rule');
    const { profile: chainProfile } = await completeQuiz1WithPattern(page, 'chain-rule', 'rotating');
    await enterStudioFromQuiz1Result(page, chainProfile.level);
    await expect(page.getByRole('slider').first()).toBeVisible();
    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'chain-rule', 4);
    await returnToTopicHub(page);

    await expect(page.getByTestId('topic-card-chain-rule')).toContainText(/mastered/i);
    await expect(page.getByTestId('topic-card-gradient-descent')).toContainText(/unassessed/i);

    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile: gdProfile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, gdProfile.level);

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].topicId).toBe('gradient-descent');
    expect(capture.payloads[0].capabilityProfile.topicId).toBe('gradient-descent');
    expect(capture.payloads[0].capabilityProfile.level).toBe('Beginner');

    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'gradient-descent', 4);
    await returnToTopicHub(page);

    await expect(page.getByTestId('topic-card-chain-rule')).toContainText(/mastered/i);
    await expect(page.getByTestId('topic-card-gradient-descent')).toContainText(/mastered/i);
  });

  test('T4-05: Missing/Invalid Key Recovery & Groq Tutoring (partial-derivatives)', async ({ page }) => {
    guard.allowApiHttpErrors([400, 401]);
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });

    await page.route(/\/api\/groq\/?$/, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      const key = route.request().headers()['x-groq-api-key'];
      const payload = route.request().postDataJSON() as GroqPostPayload;
      if (!key) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'MISSING_API_KEY', message: 'API key missing.' },
          }),
        });
        return;
      }
      if (key === 'gsk_invalid') {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INVALID_API_KEY', message: 'Invalid API key.' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: 'Partial derivatives measure slope along one axis at a time.',
          model: 'openai/gpt-oss-120b',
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

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    const { profile } = await completeQuiz1WithPattern(page, 'partial-derivatives', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('generate-lesson-btn').click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 0 });

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_invalid');
    await page.getByTestId('api-key-save-btn').click();
    await page.getByTestId('tutor-input').fill('Define partial derivative');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 1 });

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_valid_session');
    await page.getByTestId('api-key-save-btn').click();
    await page.getByTestId('tutor-input').fill('Define partial derivative');
    await page.getByTestId('tutor-send-btn').click();

    await expect(page.locator('body')).toContainText(
      'Partial derivatives measure slope along one axis at a time.'
    );
    expect(await readGroqSessionKey(page)).toBe('gsk_valid_session');
    const localDump = await page.evaluate(() => JSON.stringify(window.localStorage));
    expect(localDump).not.toContain('gsk_valid_session');
  });

  test('T4-06: Mid-Course Reload & Logout/Re-Login Persistence (variance-covariance)', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    await mockGroqSuccess(page, { responseText: 'Covariance tracks joint variability between feature pairs.' });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'variance-covariance');
    const { profile } = await completeQuiz1WithPattern(page, 'variance-covariance', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('tutor-input').fill('Why divide by n-1?');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.locator('body')).toContainText('Covariance tracks joint variability');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('tutor-calibration-badge')).toBeVisible();
    await expect(page.getByTestId('tutor-calibration-badge')).toContainText(profile.level);

    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'variance-covariance', 4);
    await logoutStudent(page);

    await page.getByTestId('login-email').fill('student@mathtoml.edu');
    await page.getByTestId('login-password').fill('wrong-password');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-error')).toBeVisible();

    await loginAsStudent(page);
    await expect(page.getByTestId('logout-button')).toBeVisible();
  });

  test('T4-07: Full 10-Topic Catalog Integrity Sweep', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    for (const topicId of ALL_TOPIC_IDS) {
      const card = page.getByTestId(`topic-card-${topicId}`);
      await expect(card).toBeVisible();
      await expect(card).toContainText(TOPIC_TITLES[topicId]);
      await expect(card).toContainText(/unassessed/i);
    }

    const sampleTopics = [
      'dot-product-projections',
      'matrix-mult-transpose',
      'eigen-basics',
      'log-probability',
      'gradient-descent',
    ] as const;

    for (const topicId of sampleTopics) {
      await selectTopicAndStartQuiz1(page, topicId);
      await expect(page.getByTestId('quiz1-container')).toContainText(TOPIC_TITLES[topicId]);
      expect(await getQuestionCount(page, 'quiz1')).toBeGreaterThanOrEqual(5);
      expect(await page.locator('.katex').count()).toBeGreaterThan(0);
      await assertNoAiSlop(page);
      await returnToTopicHub(page);
    }
  });
});
