import { test, expect } from '@playwright/test';

const FAST_CONFIG = {
  simpleRT: { trials: 10, waitMinMs: 100, waitMaxMs: 200, timeoutMs: 1000, resultDisplayMs: 150 },
  choiceRT: { trials: 10, baseMin: 10, baseMax: 15, spread: 3, numberCountMin: 5, numberCountMax: 8, staticTrials: 5, displayMs: 300, answerDisplayMs: 200 },
  goNoGo: { rounds: 10, waitMinMs: 100, waitMaxMs: 200, timeoutMs: 1000, colorDisplayMs: 500, resultDisplayMs: 150 },
};

async function mockConfig(page) {
  await page.route('**/config.json', route =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(FAST_CONFIG) })
  );
}

async function goTo(page) {
  await page.goto('/?lang=en');
  await page.waitForLoadState('networkidle');
}

// Journey 1: Top page loads and shows all 5 nav cards
test.describe('Journey 1 - Top page shows all 5 nav cards', () => {
  test('all five nav cards are visible on load', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('h1')).toContainText('Reaction Trainer');

    const cards = page.locator('.nav-card');
    await expect(cards).toHaveCount(5);

    await expect(page.locator('.nav-card', { hasText: 'Simple RT' })).toBeVisible();
    await expect(page.locator('.nav-card', { hasText: 'Choice RT' })).toBeVisible();
    await expect(page.locator('.nav-card', { hasText: 'Go / No Go' })).toBeVisible();
    await expect(page.locator('.nav-card', { hasText: 'Full Training' })).toBeVisible();
    await expect(page.locator('.nav-card', { hasText: 'Light Exercise' })).toBeVisible();
  });

  test('top page has two layout rows: 3-col and 2-col', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.nav-row-3')).toBeVisible();
    await expect(page.locator('.nav-row-2')).toBeVisible();
    await expect(page.locator('.nav-row-3 .nav-card')).toHaveCount(3);
    await expect(page.locator('.nav-row-2 .nav-card')).toHaveCount(2);
  });
});

// Journey 2: Clicking a training card navigates to setup page
test.describe('Journey 2 - Training card click navigates to setup', () => {
  test('clicking Simple RT shows the setup screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Simple RT")');
    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Simple RT');
  });

  test('clicking Choice RT shows setup with correct title', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Choice RT")');
    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Choice RT');
  });

  test('clicking Go / No Go shows setup with correct title', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Go / No Go")');
    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Go / No Go');
  });

  test('clicking Full Training shows setup with correct title', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Full Training")');
    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Full Training');
  });
});

// Journey 3: Setup page shows description box and round count buttons
test.describe('Journey 3 - Setup page structure', () => {
  test('description paragraph is visible and non-empty', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    const desc = page.locator('.setup-header p');
    await expect(desc).toBeVisible();
    const text = await desc.textContent();
    expect(text.trim().length).toBeGreaterThan(5);
  });

  test('all six preset round count buttons are visible', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    for (const n of [1, 3, 5, 10, 15, 20]) {
      await expect(page.getByRole('button', { name: String(n), exact: true })).toBeVisible();
    }
  });

  test('Custom button is visible', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await expect(page.locator('.count-btn:has-text("Custom")')).toBeVisible();
  });

  test('Back to Top and Start buttons are visible', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await expect(page.locator('.setup-actions .btn-ghost')).toContainText('Back to Top');
    await expect(page.locator('.setup-actions .btn-primary')).toContainText('Start');
  });

  test('Back to Top returns to top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');
    await expect(page.locator('.setup-screen')).toBeVisible();

    await page.click('.setup-actions .btn-ghost');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });
});

// Journey 4: Clicking Custom replaces the Custom button with an inline number input
test.describe('Journey 4 - Custom button shows inline input in button row', () => {
  test('Custom button is replaced by input when clicked', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await expect(page.locator('.count-btn:has-text("Custom")')).toBeVisible();

    await page.click('.count-btn:has-text("Custom")');

    await expect(page.locator('.count-btn:has-text("Custom")')).not.toBeVisible();
    await expect(page.locator('.count-custom-input, input.count-btn')).toBeVisible();
  });

  test('custom input appears inside the count-options row (not outside)', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await page.click('.count-btn:has-text("Custom")');

    const input = page.locator('.count-options input');
    await expect(input).toBeVisible();
  });

  test('custom input has active class', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await page.click('.count-btn:has-text("Custom")');

    const input = page.locator('.count-options input');
    await expect(input).toHaveClass(/active/);
  });

  test('typing a value in custom input and starting uses that count', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await page.click('.count-btn:has-text("Custom")');
    const input = page.locator('.count-options input');
    await input.fill('7');

    await page.click('.setup-actions .btn-primary');
    await expect(page.locator('.training-counter')).toContainText('1 / 7');
  });

  test('clicking a preset after Custom reverts to preset button (no input)', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await page.click('.count-btn:has-text("Custom")');
    await expect(page.locator('.count-options input')).toBeVisible();

    await page.getByRole('button', { name: '5', exact: true }).click();

    await expect(page.locator('.count-options input')).not.toBeVisible();
    await expect(page.locator('.count-btn:has-text("Custom")')).toBeVisible();
  });
});

// Journey 5: Selecting a preset count highlights that button
test.describe('Journey 5 - Preset count button highlight', () => {
  test('count 10 is active by default', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await expect(page.locator('.count-btn.active')).toHaveText('10');
  });

  test('clicking count 5 makes it active and deactivates 10', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    const btn5 = page.getByRole('button', { name: '5', exact: true });
    const btn10 = page.getByRole('button', { name: '10', exact: true });

    await btn5.click();

    await expect(btn5).toHaveClass(/active/);
    await expect(btn10).not.toHaveClass(/active/);
  });

  test('clicking count 1 makes it active', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    const btn1 = page.getByRole('button', { name: '1', exact: true });
    await btn1.click();
    await expect(btn1).toHaveClass(/active/);
  });

  test('only one preset button is active at a time', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('.nav-card:has-text("Simple RT")');

    await page.getByRole('button', { name: '15', exact: true }).click();

    const activeButtons = page.locator('button.count-btn.active');
    await expect(activeButtons).toHaveCount(1);
    await expect(activeButtons).toHaveText('15');
  });
});

// Journey 6: Language toggle switches between EN and JA
test.describe('Journey 6 - Language toggle EN / JA', () => {
  test('EN/JA toggle is visible on top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.lang-toggle')).toBeVisible();
    await expect(page.locator('.lang-btn', { hasText: 'EN' })).toBeVisible();
    await expect(page.locator('.lang-btn', { hasText: 'JA' })).toBeVisible();
  });

  test('EN button is active by default', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.lang-btn', { hasText: 'EN' })).toHaveClass(/active/);
  });

  test('JA button is not active by default', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.lang-btn', { hasText: 'JA' })).not.toHaveClass(/active/);
  });

  test('clicking JA shows Japanese text for Light Exercise card', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.lang-btn:has-text("JA")');

    await expect(page.locator('.lang-btn', { hasText: 'JA' })).toHaveClass(/active/);
    await expect(page.locator('text=準備運動')).toBeVisible();
  });

  test('clicking JA shows Japanese description text', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.lang-btn:has-text("JA")');
    await expect(page.locator('text=画面が緑になったらクリック。')).toBeVisible();
  });

  test('switching back to EN restores English text', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.lang-btn:has-text("JA")');
    await expect(page.locator('text=準備運動')).toBeVisible();

    await page.click('.lang-btn:has-text("EN")');
    await expect(page.locator('.lang-btn', { hasText: 'EN' })).toHaveClass(/active/);
    await expect(page.locator('text=Light Exercise')).toBeVisible();
    await expect(page.locator('text=準備運動')).not.toBeVisible();
  });

  test('language toggle is also accessible from setup screen via back nav', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Simple RT")');
    await expect(page.locator('.setup-screen')).toBeVisible();

    await page.click('.setup-actions .btn-ghost');
    await expect(page.locator('.lang-toggle')).toBeVisible();
  });
});

// Journey 7: Light Exercise modal opens and closes
test.describe('Journey 7 - Light Exercise modal', () => {
  test('clicking Light Exercise card opens the modal', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();
  });

  test('modal shows all five exercises', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();

    await expect(page.locator('text=Deep breaths')).toBeVisible();
    await expect(page.locator('text=Shoulder rolls')).toBeVisible();
    await expect(page.locator('text=Jumping jacks')).toBeVisible();
    await expect(page.locator('text=Wrist stretches')).toBeVisible();
    await expect(page.locator('text=Neck rolls')).toBeVisible();
  });

  test('modal has five exercise items', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();

    await expect(page.locator('.exercise-item')).toHaveCount(5);
  });

  test('modal closes when X button is clicked', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();

    await page.click('.modal-close');
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('modal closes when Done button is clicked', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();

    await page.locator('.modal-footer .btn-primary').click();
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('modal closes when overlay is clicked', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal')).toBeVisible();

    await page.click('.modal-overlay', { position: { x: 10, y: 10 } });
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('modal header shows "Light Exercise" title', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Light Exercise")');
    await expect(page.locator('.modal-header h2')).toContainText('Light Exercise');
  });

  test('modal does not open when clicking other cards', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.nav-card:has-text("Simple RT")');
    await expect(page.locator('.modal')).not.toBeVisible();
    await expect(page.locator('.setup-screen')).toBeVisible();
  });
});
