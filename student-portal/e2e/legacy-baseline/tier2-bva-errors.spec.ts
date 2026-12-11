import { expect, test } from '@playwright/test';
import {
  ALL_TOPIC_IDS,
  DEMO_CREDENTIALS,
  PORTAL_STORAGE_KEY,
  assertCapabilityProfileInvariants,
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
  mockGroqError,
  mockGroqStatus,
  mockGroqSuccess,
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

test.describe('Tier 2 — Area 1: Auth & Session BVA & Error Paths', () => {
  test('T2-A1-01: Wrong password rejected without session creation (E1)', async ({ page }) => {
    await resetAppState(page);
    await page.getByTestId('login-email').fill(DEMO_CREDENTIALS.email);
    await page.getByTestId('login-password').fill('wrong-pass');
    await page.getByTestId('login-submit').click();

    const alert = page.getByTestId('login-error');
    await expect(alert).toBeVisible();
    await expect(alert).toHaveAttribute('role', 'alert');
    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);

    const state = await readPortalState(page);
    expect(state?.session ?? null).toBeNull();
  });

  test('T2-A1-02: Empty & whitespace-only email/password rejected (E1 BVA)', async ({ page }) => {
    await resetAppState(page);

    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-error')).toBeVisible();
    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);

    await page.getByTestId('login-email').fill('   ');
    await page.getByTestId('login-password').fill('   ');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-error')).toBeVisible();
    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);
  });

  test('T2-A1-03: Unknown email with valid password rejected (E1)', async ({ page }) => {
    await resetAppState(page);
    await page.getByTestId('login-email').fill('hacker@evil.com');
    await page.getByTestId('login-password').fill(DEMO_CREDENTIALS.password);
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('login-error')).toBeVisible();
    await expect(page.getByTestId('topic-card-gradient-descent')).toHaveCount(0);
  });

  test('T2-A1-04: Case/whitespace email boundary handled cleanly without crash', async ({ page }) => {
    await resetAppState(page);
    await page.getByTestId('login-email').fill(' STUDENT@MATHTOML.EDU ');
    await page.getByTestId('login-password').fill(DEMO_CREDENTIALS.password);
    await page.getByTestId('login-submit').click();

    const topicCard = page.getByTestId('topic-card-gradient-descent');
    const loginError = page.getByTestId('login-error');
    await expect(topicCard.or(loginError)).toBeVisible();

    if (await topicCard.isVisible()) {
      const state = await readPortalState(page);
      expect(state?.session?.email.toLowerCase()).toBe(DEMO_CREDENTIALS.email);
    } else {
      await expect(loginError).toBeVisible();
      const state = await readPortalState(page);
      expect(state?.session ?? null).toBeNull();
    }
  });

  test('T2-A1-05: Corrupted localStorage JSON recovers gracefully to LoginGate (E2)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate((key) => {
      window.localStorage.setItem(key, '{corrupted_json');
    }, PORTAL_STORAGE_KEY);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
  });

  test('T2-A1-06: Re-login after logout cleanly restores authenticated workspace', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await logoutStudent(page);

    await loginAsStudent(page);
    await expect(page.getByTestId('login-error')).toHaveCount(0);
    await expect(page.getByTestId('logout-button')).toBeVisible();
  });
});

test.describe('Tier 2 — Area 2: Topic Selection BVA & Error Paths', () => {
  test('T2-A2-01: Corrupted selectedTopicId in localStorage recovers safely', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      parsed.selectedTopicId = 'non-existent-topic';
      parsed.activeStage = 'quiz1';
      window.localStorage.setItem(key, JSON.stringify(parsed));
    }, PORTAL_STORAGE_KEY);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(
      page
        .getByTestId('topic-card-gradient-descent')
        .or(page.getByTestId('quiz1-container'))
        .or(page.getByText(/topic not found|select a topic|not found/i).first())
    ).toBeVisible();
    await expect
      .poll(async () => (await readPortalState(page))?.selectedTopicId)
      .toBe('gradient-descent');
  });

  test('T2-A2-02: Unauthenticated state with seeded studio stage cannot bypass LoginGate', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate((key) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          session: null,
          activeStage: 'studio',
          activeView: 'studio',
          selectedTopicId: 'gradient-descent',
        })
      );
    }, PORTAL_STORAGE_KEY);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('quiz1-container')).toHaveCount(0);
    await expect(page.getByTestId('tutor-input')).toHaveCount(0);
  });

  test('T2-A2-03: Rapid switching between all 3 ML targets preserves distinct Quiz 1 topic state (E6)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    await expect(page.getByTestId('quiz1-container')).toContainText('Gradient Descent');
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    await expect(page.getByTestId('quiz1-container')).toContainText('Eigenvalues & PCA');
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'softmax-cross-entropy');
    await expect(page.getByTestId('quiz1-container')).toContainText('Softmax & Cross-Entropy');
  });

  test('T2-A2-04: Command Palette empty/no-match query & valid topic jump', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    const quickJump = page.getByRole('button', { name: /quick jump/i });
    if (await quickJump.isVisible().catch(() => false)) {
      await quickJump.click();
    } else {
      await page.keyboard.press('Control+k');
    }

    const searchBox = page.getByPlaceholder(/jump to|search/i).first();
    await expect(searchBox).toBeVisible();
    await searchBox.fill('zzznonexistent');
    await expect(page.getByText(/no matching/i)).toBeVisible();

    await searchBox.fill('Variance');
    await page.locator('[cmdk-list]').getByText('Variance & Covariance Matrix').first().click();
    await expect(page.locator('body')).toContainText('Variance & Covariance Matrix');
  });

  test('T2-A2-05: Switching from Mastered topic to Unassessed topic opens fresh Quiz 1 (E6)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);
    await completeQuiz2WithExactCorrectCount(page, 'gradient-descent', 4);
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'matrix-mult-transpose');
    await expect(page.getByTestId('quiz1-container')).toContainText('Matrix Multiplication & Transpose');
    const state = await readPortalState(page);
    expect(state?.capabilityProfiles['matrix-mult-transpose']).toBeUndefined();
  });

  test('T2-A2-06: Clicking already-assessed topic routes cleanly without losing prior profile', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'chain-rule');
    const { profile } = await completeQuiz1WithPattern(page, 'chain-rule', 'rotating');
    await returnToTopicHub(page);

    await page.getByTestId('topic-card-chain-rule').click();
    await expect(
      page.getByTestId('quiz1-container').or(page.getByTestId('tutor-calibration-badge'))
    ).toBeVisible();
    const state = await readPortalState(page);
    expect(['quiz1', 'studio']).toContain(state?.activeStage);
    expect(state?.selectedTopicId).toBe('chain-rule');
    expect(state?.capabilityProfiles['chain-rule']?.score).toBe(profile.score);
    expect(state?.capabilityProfiles['chain-rule']?.level).toBe(profile.level);
  });
});

test.describe('Tier 2 — Area 3: Quiz 1 BVA, Clock Drift, Idempotency & Timeout Edges', () => {
  test('T2-A3-01: Lower threshold invariants across manual submission patterns on partial-derivatives & chain-rule', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    await completeQuiz1WithPattern(page, 'partial-derivatives', 'first');
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'chain-rule');
    await completeQuiz1WithPattern(page, 'chain-rule', [1, 1, 1, 1, 1]);
  });

  test('T2-A3-02: Upper threshold invariants across manual submission patterns on eigen-basics & log-probability', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'eigen-basics');
    await completeQuiz1WithPattern(page, 'eigen-basics', [2, 2, 2, 2, 2]);
    await returnToTopicHub(page);

    await selectTopicAndStartQuiz1(page, 'log-probability');
    await completeQuiz1WithPattern(page, 'log-probability', [3, 3, 3, 3, 3]);
  });

  test('T2-A3-03: 0 questions answered when timer hits 00:00 auto-submits 0/5 Beginner (E3 BVA)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'variance-covariance');

    const { resultText, profile } = await completeQuiz1ByTimeout(page, 'variance-covariance', 600_500);
    expect(profile.score).toBe(0);
    expect(profile.percentage).toBe(0);
    expect(profile.level).toBe('Beginner');
    expect(profile.weakConcepts.length).toBe(profile.total);
    expect(resultText).toContain('0/5');
    expect(resultText).toContain('0%');
  });

  test('T2-A3-04: Rapid double-click on quiz1-submit submits idempotently (E4)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');

    const count = await getQuestionCount(page, 'quiz1');
    for (let i = 0; i < count; i += 1) {
      await page.getByTestId(`quiz1-option-${i}-0`).click();
    }

    await page.getByTestId('quiz1-submit').dblclick();
    const resultLocator = page.getByTestId('quiz1-result');
    await expect(resultLocator).toBeVisible();
    const resultText = await resultLocator.innerText();
    const state = await readPortalState(page);
    const savedProfile = state?.capabilityProfiles['gradient-descent'];
    assertCapabilityProfileInvariants(savedProfile, 'gradient-descent', resultText);
    expect(savedProfile.submittedVia).toBe('manual');
    expect(state?.activeStage).toBe('quiz1');

    const firstCompletedAt = savedProfile.completedAt;
    await page.waitForTimeout(150);
    const stateAfter = await readPortalState(page);
    expect(stateAfter?.capabilityProfiles['gradient-descent']?.completedAt).toBe(firstCompletedAt);
  });

  test('T2-A3-05: Wall-clock timer persistence across reload & <60s warning state (E5)', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'dot-product-projections');

    await page.clock.fastForward(120_000);
    await page.reload({ waitUntil: 'domcontentloaded' });

    const timer = page.getByTestId('quiz1-timer');
    await expect(timer).toBeVisible();
    await expect(timer).toHaveText(/^0[78]:/);

    await page.clock.fastForward(425_000);
    await expect(timer).toHaveText(/^00:5[0-5]$/);
    const timerClass = (await timer.getAttribute('class')) ?? '';
    const timerDataWarn = await timer.getAttribute('data-warning');
    expect(
      timerDataWarn === 'true' || /rose|red|amber|warn|danger/i.test(timerClass)
    ).toBe(true);
  });

  test('T2-A3-06: Immediate submit (0s elapsed) & timeout overshoot (>600s) clamp cleanly', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'softmax-cross-entropy');
    const { profile: immediateProfile } = await completeQuiz1WithPattern(
      page,
      'softmax-cross-entropy',
      'first'
    );
    expect(immediateProfile.timeSpentSeconds).toBeGreaterThanOrEqual(0);
    expect(immediateProfile.timeSpentSeconds).toBeLessThanOrEqual(5);

    await returnToTopicHub(page);
    await selectTopicAndStartQuiz1(page, 'chain-rule');
    const { profile: overshootProfile } = await completeQuiz1ByTimeout(page, 'chain-rule', 750_000);
    expect(overshootProfile.timeSpentSeconds).toBe(600);
    expect(overshootProfile.submittedVia).toBe('timeout');
  });
});

test.describe('Tier 2 — Area 4: Groq API Error Paths, Validation & Conditional Live Groq', () => {
  test('T2-A4-01: 400 MISSING_API_KEY renders tutor-error & zero fake fallback (E7)', async ({ page }) => {
    guard.allowApiHttpErrors([400]);

    const statusRes = await page.request.get('/api/groq/status');
    expect(statusRes.status()).toBe(200);
    const statusJson = (await statusRes.json()) as { hasServerKey: boolean };
    if (!statusJson.hasServerKey) {
      const apiRes = await page.request.post('/api/groq', {
        data: {
          topicId: 'gradient-descent',
          mode: 'lesson',
          messages: [{ role: 'user', content: 'Explain gradients' }],
          capabilityProfile: {
            topicId: 'gradient-descent',
            score: 0,
            total: 5,
            percentage: 0,
            level: 'Beginner',
            weakConcepts: ['learning-rate'],
            strongConcepts: [],
            timeSpentSeconds: 60,
            submittedVia: 'timeout',
            completedAt: new Date().toISOString(),
          },
        },
      });
      expect(apiRes.status()).toBe(400);
      const errJson = (await apiRes.json()) as { error?: { code?: string } };
      expect(errJson.error?.code).toBe('MISSING_API_KEY');
    }

    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });
    await mockGroqError(page, {
      status: 400,
      code: 'MISSING_API_KEY',
      message: 'Groq API key is missing. Add your key to generate adaptive lessons.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('generate-lesson-btn').click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/missing|api key/i);
    await expect(page.getByTestId('open-api-key-btn')).toBeVisible();
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 0 });
  });

  test('T2-A4-02: 401 INVALID_API_KEY renders tutor-error & zero fake fallback (E8)', async ({ page }) => {
    guard.allowApiHttpErrors([401]);
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });
    await mockGroqError(page, {
      status: 401,
      code: 'INVALID_API_KEY',
      message: 'Invalid Groq API key. Please verify and update your key.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_bad_key');
    await page.getByTestId('api-key-save-btn').click();

    await page.getByTestId('tutor-input').fill('What is a Jacobian?');
    await page.getByTestId('tutor-send-btn').click();

    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/invalid/i);
    await expect(page.getByTestId('open-api-key-btn')).toBeVisible();
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 1 });
  });

  test('T2-A4-03: 429 RATE_LIMITED displays retryAfterSeconds & Retry button recovers (E9)', async ({ page }) => {
    guard.allowApiHttpErrors([429]);
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });

    let callCount = 0;
    await page.route(/\/api\/groq\/?$/, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      callCount += 1;
      if (callCount === 1) {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'RATE_LIMITED',
              message: 'Rate limit reached. Retry after 3 seconds.',
              retryAfterSeconds: 3,
            },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: 'Recovered Groq example after rate limit.',
          model: 'openai/gpt-oss-120b',
          appliedContext: {
            topicId: 'gradient-descent',
            level: 'Beginner',
            score: 0,
            total: 5,
            weakConcepts: [],
          },
        }),
      });
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('tutor-input').fill('Give an example');
    await page.getByTestId('tutor-send-btn').click();

    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/3|rate/i);
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 1 });
    await expect(page.locator('body')).not.toContainText('Recovered Groq example after rate limit.');

    const retryBtn = page.getByRole('button', { name: /retry/i });
    if (await retryBtn.isVisible().catch(() => false)) {
      await retryBtn.click();
    } else {
      await page.getByTestId('tutor-input').fill('Give an example');
      await page.getByTestId('tutor-send-btn').click();
    }

    await expect(page.locator('body')).toContainText('Recovered Groq example after rate limit.');
    await expect(page.getByTestId('tutor-error')).toHaveCount(0);
  });

  test('T2-A4-04: 504 GROQ_TIMEOUT displays error & preserves unsent prompt (E10)', async ({ page }) => {
    guard.allowApiHttpErrors([504]);
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    await mockGroqError(page, {
      status: 504,
      code: 'GROQ_TIMEOUT',
      message: 'Groq request timed out. Please retry.',
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigenvalues-pca');
    const { profile } = await completeQuiz1ByTimeout(page, 'eigenvalues-pca');
    await enterStudioFromQuiz1Result(page, profile.level);

    const promptText = 'Explain eigenvalues geometrically';
    await page.getByTestId('tutor-input').fill(promptText);
    await page.getByTestId('tutor-send-btn').click();

    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/timed out|timeout/i);
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 1 });

    const inputVal = await page.getByTestId('tutor-input').inputValue();
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(inputVal === promptText || bodyText.includes(promptText)).toBe(true);
  });

  test('T2-A4-05: Blank tutor-input & blank API key modal input rejected', async ({ page }) => {
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });
    const capture = await mockGroqSuccess(page);

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('tutor-input').fill('   ');
    const sendBtn = page.getByTestId('tutor-send-btn');
    if (await sendBtn.isDisabled()) {
      await expect(sendBtn).toBeDisabled();
    } else {
      await sendBtn.click();
      await page.waitForTimeout(250);
    }
    expect(capture.payloads.length).toBe(0);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('   ');
    const saveBtn = page.getByTestId('api-key-save-btn');
    if (await saveBtn.isDisabled()) {
      await expect(saveBtn).toBeDisabled();
    } else {
      await saveBtn.click();
      await page.waitForTimeout(250);
    }
    const savedKey = await readGroqSessionKey(page);
    expect(savedKey === null || savedKey === '').toBe(true);
  });

  test('T2-A4-06: Live unmocked Groq check when GROQ_API_KEY is set', async ({ page }) => {
    test.skip(!process.env.GROQ_API_KEY, 'Requires live GROQ_API_KEY');

    await page.clock.install();
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    const responsePromise = page.waitForResponse(
      (res) => /\/api\/groq\/?$/.test(res.url()) && res.request().method() === 'POST',
      { timeout: 25_000 }
    );
    await page.getByTestId('generate-lesson-btn').click();
    const res = await responsePromise;

    expect(res.status()).toBe(200);
    const json = (await res.json()) as {
      content: string;
      appliedContext: { topicId: string; level: string };
    };
    expect(json.content.trim().length).toBeGreaterThan(20);
    expect(json.appliedContext.topicId).toBe('gradient-descent');
    expect(json.appliedContext.level).toBe('Beginner');
    await expect(page.getByTestId('tutor-error')).toHaveCount(0);

    const tutorPanel = page
      .locator('section')
      .filter({ has: page.getByTestId('tutor-calibration-badge') })
      .first();
    await expect(
      tutorPanel.getByText(/Adaptive\s+Beginner\s+Lesson/i)
    ).toBeVisible();

    const plainRuns = json.content
      .replace(/\$\$[\s\S]*?\$\$/g, '\n')
      .replace(/\$[^$\n]+\$/g, '\n')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*`#]/g, '')
      .split('\n')
      .map((line) => line.replace(/^[-*\d.]+\s+/, '').trim())
      .filter((line) => line.length >= 12);
    const snippet = (plainRuns[0] ?? json.content.trim()).slice(0, 32).trim();
    expect(snippet.length).toBeGreaterThan(5);
    await expect(tutorPanel).toContainText(snippet);
  });

  test('T2-A4-07: 502 GROQ_UNREACHABLE & network abort render tutor-error with Retry & zero fake fallback', async ({ page }) => {
    guard.allowApiHttpErrors([502]);
    guard.allowNetworkAborts();
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: true });

    let attempt = 0;
    await page.route(/\/api\/groq\/?$/, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      attempt += 1;
      if (attempt === 1) {
        await route.fulfill({
          status: 502,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'GROQ_UNREACHABLE',
              message: 'Unable to reach Groq API upstream.',
            },
          }),
        });
        return;
      }
      if (attempt === 2) {
        await route.abort('failed');
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content: 'Recovered lesson after 502 and network abort.',
          model: 'openai/gpt-oss-120b',
          appliedContext: {
            topicId: 'gradient-descent',
            level: 'Beginner',
            score: 0,
            total: 5,
            weakConcepts: [],
          },
        }),
      });
    });

    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    const generateBtn = page.getByTestId('generate-lesson-btn');
    const retryBtn = page.getByRole('button', { name: /retry/i });

    // Attempt 1: 502 GROQ_UNREACHABLE
    await generateBtn.click();
    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/unreachable|502/i);
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 0 });
    await expect(retryBtn.or(generateBtn).first()).toBeEnabled();

    if (await retryBtn.isVisible().catch(() => false)) {
      await retryBtn.click();
    } else {
      await generateBtn.click();
    }

    // Attempt 2: Network abort ('failed')
    await expect.poll(() => attempt).toBeGreaterThanOrEqual(2);
    await expect(page.getByTestId('tutor-error')).toBeVisible();
    await expect(page.getByTestId('tutor-error')).toContainText(/network|connect|failed|unable|error/i);
    await assertNoFakeTutorFallback(page, { expectedUserMessages: 0 });
    await expect(retryBtn.or(generateBtn).first()).toBeEnabled();

    if (await retryBtn.isVisible().catch(() => false)) {
      await retryBtn.click();
    } else {
      await generateBtn.click();
    }

    // Attempt 3: 200 recovery
    await expect(page.locator('body')).toContainText('Recovered lesson after 502 and network abort.');
    await expect(page.getByTestId('tutor-error')).toHaveCount(0);
  });

  test('T2-A4-08: GroqApiKeyModal preserves existing key on whitespace & POST /api/groq enforces bounds (400)', async ({ page }) => {
    guard.allowApiHttpErrors([400]);

    // API boundary checks against /api/groq
    const baseProfile = {
      topicId: 'gradient-descent',
      score: 1,
      total: 5,
      percentage: 20,
      level: 'Beginner',
      weakConcepts: ['Chain rule'],
      strongConcepts: ['Learning rate'],
      timeSpentSeconds: 60,
      submittedVia: 'manual',
      completedAt: new Date().toISOString(),
    };

    const invalidApiKeyRes = await page.request.post('/api/groq', {
      headers: { 'x-groq-api-key': 'gsk bad' },
      data: {
        topicId: 'gradient-descent',
        capabilityProfile: baseProfile,
        mode: 'qa',
        messages: [{ role: 'user', content: 'Hello' }],
      },
    });
    expect(invalidApiKeyRes.status()).toBe(400);
    const invalidKeyJson = (await invalidApiKeyRes.json()) as { error?: { code?: string }; content?: unknown };
    expect(invalidKeyJson.error?.code).toBe('INVALID_API_KEY');
    expect(invalidKeyJson.content).toBeUndefined();

    const oversizedExplainRes = await page.request.post('/api/groq', {
      headers: { 'x-groq-api-key': 'gsk_valid_key' },
      data: {
        topicId: 'gradient-descent',
        capabilityProfile: baseProfile,
        mode: 'explain-back',
        explainBackText: 'a'.repeat(4001),
        messages: [],
      },
    });
    expect(oversizedExplainRes.status()).toBe(400);
    expect(((await oversizedExplainRes.json()) as { error?: { code?: string } }).error?.code).toBe(
      'INVALID_REQUEST'
    );

    const invalidModelRes = await page.request.post('/api/groq', {
      headers: { 'x-groq-api-key': 'gsk_valid_key' },
      data: {
        topicId: 'gradient-descent',
        capabilityProfile: baseProfile,
        mode: 'qa',
        model: 'gpt-4o',
        messages: [{ role: 'user', content: 'Hello' }],
      },
    });
    expect(invalidModelRes.status()).toBe(400);

    // UI check: existing session key is NOT wiped by whitespace input
    await page.clock.install();
    await resetAppState(page);
    await mockGroqStatus(page, { hasServerKey: false });
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1ByTimeout(page, 'gradient-descent');
    await enterStudioFromQuiz1Result(page, profile.level);

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('gsk_keep_me_123');
    await page.getByTestId('api-key-save-btn').click();
    expect(await readGroqSessionKey(page)).toBe('gsk_keep_me_123');

    await page.getByTestId('open-api-key-btn').click();
    await page.getByTestId('api-key-input').fill('   ');
    await expect(page.getByTestId('api-key-save-btn')).toBeDisabled();
    await page.getByRole('button', { name: /Cancel/i }).click();
    expect(await readGroqSessionKey(page)).toBe('gsk_keep_me_123');
  });
});

test.describe('Tier 2 — Area 5: Quiz 2 BVA & Gate Guards', () => {
  test('T2-A5-01: Pass boundary 3/5 (60% -> Needs Review) vs 4/5 (80% -> Mastered)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);

    await selectTopicAndStartQuiz1(page, 'partial-derivatives');
    const { profile: p1 } = await completeQuiz1WithPattern(page, 'partial-derivatives', 'first');
    await enterStudioFromQuiz1Result(page, p1.level);
    await openQuiz2FromStudio(page);
    const { masteryResult: failRes } = await completeQuiz2WithExactCorrectCount(page, 'partial-derivatives', 3);
    expect(failRes.percentage).toBe(60);
    expect(failRes.passed).toBe(false);
    expect(failRes.verdict).toBe('Needs Review');

    await returnToTopicHub(page);
    await selectTopicAndStartQuiz1(page, 'chain-rule');
    const { profile: p2 } = await completeQuiz1WithPattern(page, 'chain-rule', 'first');
    await enterStudioFromQuiz1Result(page, p2.level);
    await openQuiz2FromStudio(page);
    const { masteryResult: passRes } = await completeQuiz2WithExactCorrectCount(page, 'chain-rule', 4);
    expect(passRes.percentage).toBe(80);
    expect(passRes.passed).toBe(true);
    expect(passRes.verdict).toBe('Mastered');
  });

  test('T2-A5-02: Unanswered manual submit in Quiz 2 prevented', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const count = await getQuestionCount(page, 'quiz2');
    for (let i = 0; i < count - 1; i += 1) {
      await page.getByTestId(`quiz2-option-${i}-0`).click();
    }

    const submitBtn = page.getByTestId('quiz2-submit');
    if (await submitBtn.isDisabled()) {
      await expect(submitBtn).toBeDisabled();
    } else {
      await submitBtn.click();
      await page.waitForTimeout(250);
    }
    await expect(page.getByTestId('quiz2-result')).toHaveCount(0);

    const state = await readPortalState(page);
    expect(state?.masteryResults['gradient-descent']).toBeUndefined();
  });

  test('T2-A5-03: Negative or zero delta vs Quiz 1 accurately computed', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'matrix-mult-transpose');
    const { profile } = await completeQuiz1WithPattern(page, 'matrix-mult-transpose', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const targetCorrect = profile.percentage > 0 ? 0 : 2;
    const { masteryResult } = await completeQuiz2WithExactCorrectCount(
      page,
      'matrix-mult-transpose',
      targetCorrect
    );
    const expectedPct = Math.round((targetCorrect / masteryResult.total) * 100);
    expect(masteryResult.deltaVsQuiz1).toBe(expectedPct - profile.percentage);
    expect(masteryResult.passed).toBe(false);
  });

  test('T2-A5-04: Quiz 2 extremes 0/5 (0% Needs Review) -> Retake 5/5 (100% Mastered)', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'eigen-basics');
    const { profile } = await completeQuiz1WithPattern(page, 'eigen-basics', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const { masteryResult: zeroRes } = await completeQuiz2WithExactCorrectCount(page, 'eigen-basics', 0);
    expect(zeroRes.percentage).toBe(0);
    expect(zeroRes.verdict).toBe('Needs Review');
    expect(zeroRes.questionResults.length).toBe(5);

    const passAnswers = await deriveQuiz2Answers(page, 'eigen-basics', 5);
    const { masteryResult: fullRes } = await submitQuiz2WithAnswers(page, 'eigen-basics', passAnswers);
    expect(fullRes.percentage).toBe(100);
    expect(fullRes.verdict).toBe('Mastered');
  });

  test('T2-A5-05: Double-clicking quiz2-submit is idempotent', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'gradient-descent');
    const { profile } = await completeQuiz1WithPattern(page, 'gradient-descent', 'first');
    await enterStudioFromQuiz1Result(page, profile.level);
    await openQuiz2FromStudio(page);

    const count = await getQuestionCount(page, 'quiz2');
    for (let i = 0; i < count; i += 1) {
      await page.getByTestId(`quiz2-option-${i}-0`).click();
    }

    await page.getByTestId('quiz2-submit').dblclick();
    const resultLocator = page.getByTestId('quiz2-result');
    await expect(resultLocator).toBeVisible();
    const resultText = await resultLocator.innerText();
    const state = await readPortalState(page);
    const masteryResult = state?.masteryResults['gradient-descent'];
    expect(masteryResult).toBeDefined();
    expect(masteryResult?.topicId).toBe('gradient-descent');
    expect(masteryResult?.questionResults.length).toBeGreaterThanOrEqual(5);
    expect(masteryResult?.verdict).toMatch(/^(Mastered|Needs Review)$/);
    expect(masteryResult?.percentage).toBe(
      Math.round(((masteryResult?.score ?? 0) / (masteryResult?.total ?? 1)) * 100)
    );
    expect(resultText).toMatch(new RegExp(masteryResult?.verdict ?? '', 'i'));
    expect(state?.nodeMastery['gradient-descent']).toBe(
      masteryResult?.passed ? 'solid' : 'needs-refresh'
    );

    const firstCompletedAt = masteryResult?.completedAt;
    await page.waitForTimeout(150);
    const stateAfter = await readPortalState(page);
    expect(stateAfter?.masteryResults['gradient-descent']?.completedAt).toBe(firstCompletedAt);
  });

  test('T2-A5-06: Cannot reach Quiz 2 before completing Quiz 1 on Unassessed topic', async ({ page }) => {
    await resetAppState(page);
    await loginAsStudent(page);
    await selectTopicAndStartQuiz1(page, 'variance-covariance');

    await expect(page.getByTestId('quiz1-container')).toBeVisible();
    await expect(page.getByTestId('quiz2-container')).toHaveCount(0);
    await expect(page.getByTestId('open-quiz2-btn')).toHaveCount(0);

    const state = await readPortalState(page);
    expect(ALL_TOPIC_IDS).toContain(state?.selectedTopicId);
  });
});
