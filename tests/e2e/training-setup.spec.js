import { test, expect } from '@playwright/test';

const FAST_CONFIG = {
  simpleRT: { trials: 10, waitMinMs: 100, waitMaxMs: 200, timeoutMs: 1000, resultDisplayMs: 150 },
  choiceRT: { trials: 10, baseMin: 10, baseMax: 15, spread: 3, numberCountMin: 5, numberCountMax: 8, staticTrials: 5, displayMs: 300, answerDisplayMs: 200 },
  goNoGo: { rounds: 10, waitMinMs: 100, waitMaxMs: 200, timeoutMs: 1000, colorDisplayMs: 500, resultDisplayMs: 150 },
};

async function mockConfig(page, config = FAST_CONFIG) {
  await page.route('**/config.json', route =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(config) })
  );
}

async function goTo(page) {
  await page.goto('/?lang=en');
  await page.waitForLoadState('networkidle');
}

async function startTraining(page, name) {
  await page.click(`text=${name}`);
  await page.waitForSelector('.setup-screen');
  await page.click('.btn-primary');
}

test.describe('TrainingSetup screen', () => {
  test('clicking Simple RT shows setup screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Simple RT');
  });

  test('clicking Choice RT shows setup screen with correct title', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Choice RT');

    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Choice RT');
  });

  test('clicking Go / No Go shows setup screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Go / No Go');

    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Go / No Go');
  });

  test('clicking Full Training shows setup screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Full Training');

    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Full Training');
  });

  test('setup screen shows description text', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await expect(page.locator('.setup-header p')).toBeVisible();
    const desc = await page.locator('.setup-header p').textContent();
    expect(desc.length).toBeGreaterThan(5);
  });

  test('setup screen has preset count buttons 1, 3, 5, 10, 15, 20', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    for (const n of [1, 3, 5, 10, 15, 20]) {
      await expect(page.getByRole('button', { name: String(n), exact: true })).toBeVisible();
    }
  });

  test('setup screen has Custom button', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await expect(page.locator('.count-btn:has-text("Custom")')).toBeVisible();
  });

  test('10 is selected by default', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    const btn10 = page.locator('.count-btn.active');
    await expect(btn10).toHaveText('10');
  });

  test('clicking a preset count activates it', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    const btn5 = page.getByRole('button', { name: '5', exact: true });
    const btn10 = page.getByRole('button', { name: '10', exact: true });
    await btn5.click();
    await expect(btn5).toHaveClass(/active/);
    await expect(btn10).not.toHaveClass(/active/);
  });

  test('clicking Custom shows input field', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await page.click('.count-btn:has-text("Custom")');
    await expect(page.locator('.count-custom-input')).toBeVisible();
  });

  test('setup screen has Back to Top and Start buttons', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await expect(page.locator('.setup-actions .btn-ghost')).toContainText('Back to Top');
    await expect(page.locator('.setup-actions .btn-primary')).toContainText('Start');
  });

  test('Back to Top from setup returns to top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');

    await page.click('.setup-actions .btn-ghost');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });

  test('Start begins training with default count 10', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    await expect(page.locator('.training-counter')).toContainText('1 / 10');
  });

  test('selecting count 3 starts training with 3 trials', async ({ page }) => {
    test.setTimeout(30000);
    await mockConfig(page);
    await goTo(page);
    await page.click('text=Simple RT');
    await page.click('.count-btn:has-text("3")');
    await page.click('.btn-primary');

    await expect(page.locator('.training-counter')).toContainText('1 / 3');

    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('.training-go', { timeout: 2000 });
      await page.click('.training-go');
      await page.waitForTimeout(200);
    }
    await page.waitForSelector('.stats-screen', { timeout: 3000 });
    await expect(page.locator('text=3 / 3 successful')).toBeVisible();
  });
});

test.describe('Replay goes back to setup', () => {
  test('Replay after Simple RT shows setup screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.training-go', { timeout: 2000 });
      await page.click('.training-go');
      await page.waitForTimeout(200);
    }

    await page.waitForSelector('.stats-screen', { timeout: 3000 });
    await page.click('text=Replay');
    await expect(page.locator('.setup-screen')).toBeVisible();
    await expect(page.locator('.setup-header h2')).toContainText('Simple RT');
  });

  test('Replay after Go / No Go shows setup screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    await page.waitForSelector('.stats-screen', { timeout: 30000 });
    await page.click('text=Replay');
    await expect(page.locator('.setup-screen')).toBeVisible();
  });

  test('after Replay from setup, can start training again', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.training-go', { timeout: 2000 });
      await page.click('.training-go');
      await page.waitForTimeout(200);
    }

    await page.waitForSelector('.stats-screen', { timeout: 3000 });
    await page.click('text=Replay');
    await expect(page.locator('.setup-screen')).toBeVisible();

    await page.click('.btn-primary');
    await expect(page.locator('.training-black')).toBeVisible();
    await expect(page.locator('.training-counter')).toContainText('1 / 10');
  });
});

test.describe('Wait... text', () => {
  test('Simple RT black phase shows Wait...', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-hint')).toContainText('Wait...');
  });

  test('Go / No Go black phase shows Wait...', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    await expect(page.locator('.training-hint')).toContainText('Wait...');
  });
});

test.describe('Top page layout', () => {
  test('no section label is shown', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.nav-section-label')).not.toBeVisible();
  });

  test('EN/JA toggle is centered', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const footer = page.locator('.top-footer');
    const justifyContent = await footer.evaluate(el => getComputedStyle(el).justifyContent);
    expect(justifyContent).toBe('center');
  });

  test('3-col cards have aspect-ratio close to 1:1', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const card = page.locator('.nav-row-3 .nav-card').first();
    const box = await card.boundingBox();
    const ratio = box.width / box.height;
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(1.2);
  });

  test('2-col cards are landscape (wider than tall)', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const card = page.locator('.nav-row-2 .nav-card').first();
    const box = await card.boundingBox();
    expect(box.width).toBeGreaterThan(box.height);
  });
});
