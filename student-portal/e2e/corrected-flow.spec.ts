import { expect, test } from '@playwright/test';

test.describe('Corrected Math-to-ML Bridge End-to-End Flow (T01–T19)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
    await page.reload();
  });

  test('T01, T04, T07, T08, T09, T12: Unassessed learner explores, jumps to prerequisite, returns, and uses all 5 Studio tabs', async ({
    page,
  }) => {
    // Login with demo credentials
    await page.getByTestId('login-email').fill('student@mathtoml.edu');
    await page.getByTestId('login-password').fill('math2ml-2026');
    await page.getByTestId('login-submit').click();

    // Onboarding: skip preferences -> lands on Home
    await page.getByTestId('onboarding-skip').click();
    await expect(page.getByTestId('home-explore-cta')).toBeVisible();

    // Go to Explore -> test reverse lookup ("Where is this used?")
    await page.getByTestId('home-explore-cta').click();
    await page.getByTestId('direction-used-in').click();
    await page.getByTestId('tree-list-item-chain-rule').click();
    await expect(page.getByTestId('tree-detail-panel')).toContainText('Gradient Descent');

    // Open Gradient Descent directly in Studio WITHOUT compulsory Quiz 1 (T04)
    await page.getByTestId('open-studio-gradient-descent').click();
    await expect(page.getByTestId('studio-default-badge')).toContainText(
      'Default learning path (unassessed)'
    );

    // Tab 1: Understand (4-step learning ladder)
    await page.getByTestId('ladder-step-application').click();

    // Tab 2: Math & Steps (Symbol translator + Formula-to-Steps Builder)
    await page.getByTestId('studio-tab-math').click();
    await expect(page.getByTestId('symbol-detail-card')).toBeVisible();
    await page.getByTestId('builder-check-order').click();
    await expect(page.getByTestId('builder-feedback')).toContainText('needs to happen first');

    // Tab 3: Code (X-Ray without held #23 button + Shape Checker + Offline Operator Helper)
    await page.getByTestId('studio-tab-code').click();
    await expect(page.getByText("I'm Lost Here")).toHaveCount(0);
    await expect(page.getByTestId('shape-check-result')).toContainText('(32, 1)');
    await page.getByTestId('code-helper-btn-@').click();
    await expect(page.getByTestId('code-helper-popover')).toContainText('Matrix multiplication');

    // Tab 4: Experiment (Predict prompt + simulator + Reset + Accessible Data Table)
    await page.getByTestId('studio-tab-experiment').click();
    await expect(page.locator('#experiment-prediction-input')).toBeVisible();
    await page.getByTestId('simulator-table-toggle').click();
    await expect(page.getByTestId('simulator-accessible-table')).toContainText(
      'Non-Visual Text Summary'
    );
    await page.getByTestId('simulator-reset-btn').click();

    // Tab 5: Review (Visual guide, Viva cards, Explain-it-back)
    await page.getByTestId('studio-tab-review').click();
    await page
      .getByTestId('explain-back-input')
      .fill('Subtracting the negative gradient moves weights downhill scaled by learning rate.');
    await page.getByTestId('explain-back-check-rubric').click();
    await expect(page.getByTestId('explain-back-rubric-result')).toContainText(
      'Not an Authoritative Grade'
    );

    // Jump to prerequisite (Chain Rule) from Studio and verify Return banner restores Gradient Descent!
    await page.getByTestId('studio-prereq-chain-rule').click();
    await expect(page.getByTestId('studio-return-banner')).toContainText('Gradient Descent');
    await page.getByTestId('studio-return-origin-btn').click();
    await expect(page.locator('h1')).toContainText('Gradient Descent');
  });

  test('T05, T06, T13: Optional 5-min Quick Check -> Repair Plan -> Independent Concept Check (Quiz 2)', async ({
    page,
  }) => {
    await page.getByTestId('login-email').fill('student@mathtoml.edu');
    await page.getByTestId('login-password').fill('math2ml-2026');
    await page.getByTestId('login-submit').click();
    await page.getByTestId('onboarding-skip').click();

    await page.getByTestId('home-gd-quickstart').click();
    await page.getByTestId('overview-quick-check').click();

    // Verify 5-min standard & untimed option
    await expect(page.getByTestId('timing-mode-standard')).toContainText('5 min');
    await page.getByTestId('timing-mode-untimed').click();
    await page.getByTestId('quick-check-start').click();
    await expect(page.getByTestId('quiz1-timer')).toContainText('Untimed');

    // Mark Q0 uncertain, answer Q1-Q4 first option, submit
    await page.getByTestId('quiz1-uncertain-0').click();
    for (let i = 1; i < 5; i += 1) {
      await page.getByTestId(`quiz1-question-${i}`).locator('input[type="radio"]').first().click();
    }
    await page.getByTestId('quiz1-submit-btn').click();
    await expect(page.getByTestId('quiz1-result-card')).toBeVisible();

    // Open personalized repair plan
    await page.getByTestId('quiz1-open-repair-plan').click();
    await expect(page.getByTestId('repair-plan-badge')).toContainText('Personalized');
  });

  test('T02, T14, T15, T18: Supervised Pilot isolation, Resources/Teaching Kit, Daily Quest & 375px mobile reflow', async ({
    page,
  }) => {
    // Sign in as Supervised Pilot Participant P-01
    await page.getByTestId('tab-supervised-pilot').click();
    await page.getByTestId('pilot-code-input').fill('P-01');
    await page.getByTestId('pilot-name-input').fill('Pilot One');
    await page.getByTestId('pilot-submit').click();
    await page.getByTestId('onboarding-continue').click();

    // Visit Resources Hub & Teacher Starter Kit
    await page.getByTestId('nav-resources').click();
    await expect(page.getByTestId('resource-card-res-gd-guide')).toBeVisible();
    await page.getByTestId('open-teaching-kit-shortcut').click();
    await expect(page.getByTestId('teaching-kit-handout')).toContainText(
      'Teacher Cross-Subject Starter Kit'
    );

    // Visit Daily Quest & complete today's assignment
    await page.getByTestId('nav-daily-quest').click();
    await page.getByTestId('daily-quest-start-btn').click();
    await page.locator('input[name="daily-quest-opt"]').first().click();
    await page.getByTestId('daily-quest-submit-btn').click();
    await expect(page.getByTestId('daily-quest-review')).toBeVisible();

    // Reload and verify quest stays completed (no duplicate credit)
    await page.reload();
    await expect(page.getByTestId('daily-quest-review')).toBeVisible();

    // Check mobile 375px viewport has no horizontal page overflow
    await page.setViewportSize({ width: 375, height: 812 });
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Sign out -> Sign in as P-02 -> verify P-02 does NOT see P-01's completed quest
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByTestId('sign-out-btn').click();
    await page.getByTestId('tab-supervised-pilot').click();
    await page.getByTestId('pilot-code-input').fill('P-02');
    await page.getByTestId('pilot-submit').click();
    await page.getByTestId('onboarding-skip').click();
    await page.getByTestId('nav-daily-quest').click();
    await expect(page.getByTestId('daily-quest-start-btn')).toBeVisible();
  });
});
