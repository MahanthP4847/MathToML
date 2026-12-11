import { expect, test } from '@playwright/test';

test.describe('Personalized Minimal UX End-to-End Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
    await page.reload();
  });

  test('P01–P08: First-time Welcome -> Goals -> Adaptive Initial Assessment (unknown + save/resume) -> Home WHY', async ({
    page,
  }) => {
    await page.getByTestId('login-email').fill('student@mathtoml.edu');
    await page.getByTestId('login-password').fill('math2ml-2026');
    await page.getByTestId('login-submit').click();

    // Welcome screen has primary CTA and discreet skip
    await expect(page.getByTestId('onboarding-welcome')).toBeVisible();
    await expect(page.getByTestId('onboarding-personalize-btn')).toBeVisible();
    await expect(page.getByTestId('onboarding-skip')).toBeVisible();

    await page.getByTestId('onboarding-personalize-btn').click();
    await expect(page.getByTestId('onboarding-goals')).toBeVisible();
    await page.getByTestId('goal-option-understand-ml').click();
    await page.getByTestId('onboarding-start-check-btn').click();

    // Active adaptive check starts untimed by default
    await expect(page.getByTestId('assessment-engine')).toBeVisible();
    await expect(page.getByTestId('assessment-progress-label')).toContainText('Question 1 of up to 18');
    await expect(page.getByTestId('assessment-timer-toggle')).toContainText('Untimed');

    // Answer Q1, mark "I don't know" on Q2, test Save & exit -> Resume assessment on Home
    await page.getByTestId('assessment-opt-a').click();
    await page.getByTestId('assessment-next-btn').click();
    await expect(page.getByTestId('assessment-progress-label')).toContainText('Question 2');

    // Check Back button shows locked-earlier-item clarity without mutating branch
    await page.getByTestId('assessment-back-btn').click();
    await expect(page.getByTestId('assessment-locked-notice')).toBeVisible();
    await page.getByTestId('assessment-next-btn').click();

    // Mark "I don't know" on Q2, then Save & exit
    await page.getByTestId('assessment-opt-unknown').click();
    await page.getByTestId('assessment-save-exit-btn').click();

    // Home shows mutually exclusive Resume assessment CTA
    await expect(page.getByTestId('home-resume-assessment-btn')).toBeVisible();
    await expect(page.getByTestId('home-personalize-btn')).toHaveCount(0);

    // Resume and complete adaptive check
    await page.getByTestId('home-resume-assessment-btn').click();
    await expect(page.getByTestId('assessment-progress-label')).toContainText('Question 2');

    for (let guard = 0; guard < 20; guard += 1) {
      const reviewVisible = await page.getByTestId('assessment-review-screen').isVisible().catch(() => false);
      if (reviewVisible) break;
      await page.getByTestId('assessment-opt-a').click();
      await page.getByTestId('assessment-next-btn').click();
    }

    await expect(page.getByTestId('assessment-review-screen')).toBeVisible();
    await page.getByTestId('assessment-submit-btn').click();

    // Profile summary uses honest wording (never "Mastered") and shows WHY
    const summary = page.getByTestId('initial-assessment-summary');
    await expect(summary).toBeVisible();
    expect(await summary.textContent()).not.toMatch(/\bMastered\b/);

    await page.getByTestId('summary-go-home').click();
    await expect(page.getByTestId('home-why-reason')).toBeVisible();
  });

  test('3-dest Nav, Explore without personalization, Resources + Save, Topic Learn/Practice, Tutor Drawer & Independent Check', async ({
    page,
  }) => {
    await page.getByTestId('login-email').fill('student@mathtoml.edu');
    await page.getByTestId('login-password').fill('math2ml-2026');
    await page.getByTestId('login-submit').click();

    // Explore without personalization
    await page.getByTestId('onboarding-skip').click();
    await expect(page.getByTestId('explore-search-input')).toBeVisible();

    // Verify 3-destination navigation on desktop
    await expect(page.getByTestId('nav-home')).toBeVisible();
    await expect(page.getByTestId('nav-explore')).toBeVisible();
    await expect(page.getByTestId('nav-my-learning')).toBeVisible();
    await expect(page.getByTestId('nav-resources')).toHaveCount(0);
    await expect(page.getByTestId('nav-settings')).toHaveCount(0);
    await expect(page.getByTestId('nav-daily-quest')).toHaveCount(0);

    // Toggle Prerequisite Map & test reverse lookup
    await page.getByTestId('toggle-prerequisite-map-btn').click();
    await page.getByTestId('direction-used-in').click();
    await page.getByTestId('tree-list-item-chain-rule').click();
    await expect(page.getByTestId('tree-detail-panel')).toContainText('Gradient Descent');

    // Switch to Resources filter inside Explore & save a guide
    await page.getByTestId('explore-filter-resources').click();
    await expect(page.getByTestId('explore-resources-panel')).toBeVisible();
    await page.getByTestId('save-resource-res-gd-guide').click();
    await expect(page.getByTestId('save-resource-res-gd-guide')).toContainText('Saved');

    // Verify saved resource shows up in My Learning
    await page.getByTestId('nav-my-learning').click();
    await expect(page.getByTestId('saved-resource-res-gd-guide')).toBeVisible();

    // Return to Explore, search symbol '@', then open Gradient Descent Workspace
    await page.getByTestId('nav-explore').click();
    await page.getByTestId('explore-filter-all').click();
    await page.getByTestId('explore-search-input').fill('@');
    await expect(page.getByTestId('topic-card-matrix-mult-transpose')).toBeVisible();
    await page.getByTestId('explore-search-input').fill('');

    await page.getByTestId('open-studio-gradient-descent').click();
    await expect(page.getByTestId('studio-tab-learn')).toBeVisible();
    await expect(page.getByTestId('studio-tab-practice')).toBeVisible();
    await expect(page.getByText("I'm Lost Here")).toHaveCount(0);

    // Jump to prerequisite and return
    await page.getByTestId('studio-prereq-chain-rule').click();
    await expect(page.getByTestId('studio-return-banner')).toContainText('Gradient Descent');
    await page.getByTestId('studio-return-origin-btn').click();
    await expect(page.locator('h1')).toContainText('Gradient Descent');

    // Open contextual AI Tutor drawer: no model/API key controls, Escape closes cleanly
    await page.getByTestId('ask-tutor-btn').click();
    await expect(page.getByTestId('tutor-drawer')).toBeVisible();
    await expect(page.locator('#groq-model-select')).toHaveCount(0);
    await expect(page.getByTestId('open-api-key-btn')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('tutor-drawer')).toHaveCount(0);

    // Practice tab -> simulator table + viva + explain-it-back + Independent Check (no tutor button)
    await page.getByTestId('studio-tab-practice').click();
    await page.getByTestId('simulator-table-toggle').click();
    await expect(page.getByTestId('simulator-accessible-table')).toContainText(
      'Non-Visual Text Summary'
    );
    await page.getByTestId('open-quiz2-btn').click();
    await expect(page.getByTestId('quiz2-container')).toBeVisible();
    await expect(page.getByTestId('ask-tutor-btn')).toHaveCount(0);
  });

  test('Mobile 320px/375px/768px zero horizontal overflow, keyboard navigation, and Pilot isolation', async ({
    page,
  }) => {
    await page.getByTestId('tab-supervised-pilot').click();
    await page.getByTestId('pilot-code-input').fill('P-01');
    await page.getByTestId('pilot-name-input').fill('Pilot One');
    await page.getByTestId('pilot-submit').click();
    await page.getByTestId('onboarding-skip').click();

    // Check responsive breakpoints (320px, 375px, 768px)
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 800 });
      if (width < 768) {
        await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible();
        expect(await page.getByTestId('mobile-bottom-nav').locator('button').count()).toBe(3);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow, `horizontal overflow at width ${width}px`).toBe(false);
    }

    // Complete Today's Daily Quest as P-01
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByTestId('nav-home').click();
    await page.getByTestId('home-daily-quest-btn').click();
    await page.getByTestId('daily-quest-start-btn').click();
    await page.locator('input[name="daily-quest-opt"]').first().click();
    await page.getByTestId('daily-quest-submit-btn').click();
    await expect(page.getByTestId('daily-quest-review')).toBeVisible();

    // Keyboard Escape closes Profile Menu cleanly & Sign out as P-01 -> sign in as P-02
    await page.getByTestId('profile-menu-btn').click();
    await expect(page.getByTestId('profile-menu-popover')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('profile-menu-popover')).toHaveCount(0);

    await page.getByTestId('profile-menu-btn').click();
    await page.getByTestId('sign-out-btn').click();

    await page.getByTestId('tab-supervised-pilot').click();
    await page.getByTestId('pilot-code-input').fill('P-02');
    await page.getByTestId('pilot-submit').click();
    await page.getByTestId('onboarding-skip').click();
    await page.getByTestId('nav-home').click();
    await page.getByTestId('home-daily-quest-btn').click();
    await expect(page.getByTestId('daily-quest-start-btn')).toBeVisible();
  });
});
