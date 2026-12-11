import { expect, test } from '@playwright/test';
import {
  attachRuntimeErrorGuards,
  completeQuiz1ByTimeout,
  completeQuiz1WithPattern,
  completeQuiz2WithExactCorrectCount,
  deriveQuiz2Answers,
  enterStudioFromQuiz1Result,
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

test.describe('Tier 3 — Pairwise Combinatorial Cross-Feature Tests', () => {
  test('T3-01: Quiz 1 Beginner (0% timeout) x Groq lesson mode', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, 'Beginner');

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].mode).toBe('lesson');
    expect(capture.payloads[0].capabilityProfile.level).toBe('Beginner');
    expect(capture.payloads[0].capabilityProfile.weakConcepts.length).toBe(profile.total);
  });

  test('T3-02: Quiz 1 profile x Groq qa mode on eigenvalues-pca', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1WithPattern(page, 'eigenvalues-pca', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('tutor-input').fill('How do eigenvectors relate to principal axes?');
    await page.getByTestId('tutor-send-btn').click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].mode).toBe('qa');
    expect(capture.payloads[0].capabilityProfile.level).toBe(profile.level);
    expect(capture.payloads[0].capabilityProfile.weakConcepts).toEqual(profile.weakConcepts);
  });

  test('T3-03: Quiz 1 profile x Groq explain-back mode on softmax-cross-entropy', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'softmax-cross-entropy');
    const { profile } = await completeQuiz1WithPattern(page, 'softmax-cross-entropy', [1, 2, 0, 1, 2]);
    await enterStudioFromQuiz1Result(page, profile.level);

    const explainTab = page.getByRole('button', { name: /explain-it-back/i }).first();
    if (await explainTab.isVisible().catch(() => false)) {
      await explainTab.click();
    }
    const explainInput = page.getByPlaceholder(/explain/i).first();
    await expect(explainInput).toBeVisible();
    await explainInput.fill('Softmax converts logits into probabilities and cross-entropy penalizes low probability on the true class.');
    await page.getByRole('button', { name: /evaluate|submit explanation|check understanding/i }).first().click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].mode).toBe('explain-back');
    expect(capture.payloads[0].capabilityProfile.level).toBe(profile.level);
    expect((capture.payloads[0].explainBackText ?? '').length).toBeGreaterThan(10);
  });

  test('T3-04: Topic Switch x Profile Isolation (gradient-descent -> eigenvalues-pca)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile: pcaProfile } = await completeQuiz1ByTimeout(page, 'eigenvalues-pca');
    await enterStudioFromQuiz1Result(page, 'Beginner');

    await page.getByTestId('generate-lesson-btn').click();
    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].topicId).toBe('eigenvalues-pca');
    expect(capture.payloads[0].capabilityProfile.level).toBe(pcaProfile.level);
    expect(capture.payloads[0].capabilityProfile.topicId).toBe('eigenvalues-pca');
  });

  test('T3-05: Math Foundation (chain-rule) x Model Switcher (openai/gpt-oss-20b)', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'chain-rule');
    const { profile } = await completeQuiz1WithPattern(page, 'chain-rule', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);

    const modelSelect = page.getByRole('combobox').first();
    if (await modelSelect.isVisible().catch(() => false)) {
      await modelSelect.selectOption('openai/gpt-oss-20b');
    } else {
      await page.getByRole('button', { name: /llama-3\.1-8b-instant|8b/i }).first().click();
    }

    await page.getByTestId('tutor-input').fill('Explain backpropagation via chain rule.');
    await page.getByTestId('tutor-send-btn').click();

    await expect.poll(() => capture.payloads.length).toBe(1);
    expect(capture.payloads[0].topicId).toBe('chain-rule');
    expect(capture.payloads[0].model).toBe('openai/gpt-oss-20b');
  });

  test('T3-06: API Key Source Missing (400) -> In-App Key (sessionStorage) -> 200 Recovery', async ({ page }) => {
    guard.allowApiHttpErrors([400]);
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });

    const seenHeaders: Array<Record<string, string>> = [];
    await page.route(/\/api\/groq\/?$/, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      const headers = route.request().headers();
      seenHeaders.push(headers);
      const payload = route.request().postDataJSON() as GroqPostPayload;
      if (!headers['x-groq-api-key']) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'MISSING_API_KEY', message: 'Missing Groq API key.' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: 'Lesson generated after saving key.',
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
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('generate-lesson-btn').click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_recovered');
    await page.getByTestId('api-key-save-btn').click();

    await page.getByTestId('generate-lesson-btn').click();
    await expect(page.locator('body')).toContainText('Lesson generated after saving key.');
    expect(seenHeaders[seenHeaders.length - 1]['x-groq-api-key']).toBe('gsk_recovered');
  });

  test('T3-07: Invalid In-App Key (401) -> Updated Valid Key (200) Recovery', async ({ page }) => {
    guard.allowApiHttpErrors([401]);
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });

    await page.route(/\/api\/groq\/?$/, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      const key = route.request().headers()['x-groq-api-key'];
      const payload = route.request().postDataJSON() as GroqPostPayload;
      if (key !== 'gsk_valid') {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { code: 'INVALID_API_KEY', message: 'Invalid Groq API key.' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: 'Valid key Q&A answer.',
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
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_invalid');
    await page.getByTestId('api-key-save-btn').click();

    await page.getByTestId('tutor-input').fill('Explain momentum.');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_valid');
    await page.getByTestId('api-key-save-btn').click();
    expect(await readGroqSessionKey(page)).toBe('gsk_valid');

    await page.getByTestId('tutor-input').fill('Explain momentum.');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.locator('body')).toContainText('Valid key Q&A answer.');
  });

  test('T3-08: Quiz 1 Timeout (0%) x Quiz 2 Mastered (80%, +80% delta)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    const { profile } = await completeQuiz1ByTimeout(page, 'partial-derivatives');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const { masteryResult, resultText } = await completeQuiz2WithExactCorrectCount(
      page,
      'partial-derivatives',
      4
    );
    expect(masteryResult.verdict).toBe('Mastered');
    expect(masteryResult.deltaVsQuiz1).toBe(80);
    expect(resultText).toContain('+80%');
  });

  test('T3-09: Quiz 1 Manual Score x Quiz 2 Needs Review (40%) -> Retake Mastered (80%)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'log-probability');
    const { profile } = await completeQuiz1WithPattern(page, 'log-probability', 'rotating');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const { masteryResult: failRes } = await completeQuiz2WithExactCorrectCount(page, 'log-probability', 2);
    expect(failRes.verdict).toBe('Needs Review');
    expect(failRes.deltaVsQuiz1).toBe(40 - profile.percentage);

    const passAnswers = await deriveQuiz2Answers(page, 'log-probability', 4);
    const { masteryResult: passRes } = await submitQuiz2WithAnswers(page, 'log-probability', passAnswers);
    expect(passRes.verdict).toBe('Mastered');
    expect(passRes.deltaVsQuiz1).toBe(80 - profile.percentage);
  });

  test('T3-10: Reload x Quiz 1 In-Progress retains deadline timer (~08:30)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    await page.getByTestId('quiz1-option-0-0').click();
    await page.clock.fastForward(90_000);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('quiz1-container')).toBeVisible();
    await expect(page.getByTestId('quiz1-timer')).toHaveText(/^08:[23]\d$/);
  });

  test('T3-11: Reload x Studio with In-App Key & Chat preserves sessionStorage and badge', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });
    await mockGroqSuccess(page, { responseText: 'Persisted studio chat response.' });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_tab_key');
    await page.getByTestId('api-key-save-btn').click();

    await page.getByTestId('tutor-input').fill('Why learning rate matters?');
    await page.getByTestId('tutor-send-btn').click();
    await expect(page.locator('body')).toContainText('Persisted studio chat response.');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('tutor-calibration-badge')).toBeVisible();
    await expect(page.getByTestId('tutor-calibration-badge')).toContainText(profile.level);
    expect(await readGroqSessionKey(page)).toBe('gsk_tab_key');
  });

  test('T3-12: Interactive Simulator (gradient-descent) x X-Ray Ask AI Tutor', async ({ page }) => {
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);

    await nudgeFirstSlider(page);

    const askBtn = page
      .getByTestId('xray-ask-tutor-btn')
      .or(page.getByRole('button', { name: /ask ai tutor/i }))
      .first();
    await expect(askBtn).toBeVisible();
    await askBtn.click();

    await expect.poll(() => capture.payloads.length).toBeGreaterThanOrEqual(1);
    expect(capture.payloads[0].topicId).toBe('gradient-descent');
    expect(capture.payloads[0].capabilityProfile.level).toBe(profile.level);
  });

  test('T3-13: Foundation Topic Simulator (dot-product-projections) x Quiz 2 Mastery', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'dot-product-projections');
    const { profile } = await completeQuiz1WithPattern(page, 'dot-product-projections', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);

    await nudgeFirstSlider(page);

    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'dot-product-projections', 4);
    await returnToTopicHub(page);
    await expect(page.getByTestId('topic-card-dot-product-projections')).toContainText(/mastered/i);
  });

  test('T3-14: Logout x sessionStorage Key & Re-login isolation', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigen-basics');
    const { profile } = await completeQuiz1WithPattern(page, 'eigen-basics', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_before_logout');
    await page.getByTestId('api-key-save-btn').click();
    expect(await readGroqSessionKey(page)).toBe('gsk_before_logout');

    await logoutStudent(page);
    await expect(page.getByTestId('topic-card-eigen-basics')).toHaveCount(0);
    // PortalContext.logout() clears session while preserving tab-scoped Groq key in sessionStorage
    expect(await readGroqSessionKey(page)).toBe('gsk_before_logout');

    await loginAsStudent(page);
    await expect(page.getByTestId('login-error')).toHaveCount(0);
    const state = await readPortalState(page);
    expect(state?.session?.email).toBe('student@mathtoml.edu');
    expect(await readGroqSessionKey(page)).toBe('gsk_before_logout');
    const localDump = await page.evaluate(() => JSON.stringify(window.localStorage));
    expect(localDump).not.toContain('gsk_before_logout');
  });
});
