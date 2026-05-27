import { test, expect } from '@playwright/test';

const FAST_CONFIG = {
  simpleRT: {
    trials: 3,
    waitMinMs: 50,
    waitMaxMs: 100,
    timeoutMs: 2000,
    resultDisplayMs: 100,
  },
  choiceRT: {
    trials: 3,
    baseMin: 10,
    baseMax: 15,
    spread: 3,
    numberCountMin: 3,
    numberCountMax: 5,
    staticTrials: 3,
    displayMs: 200,
    answerDisplayMs: 100,
  },
  goNoGo: {
    rounds: 4,
    waitMinMs: 50,
    waitMaxMs: 100,
    timeoutMs: 2000,
    colorDisplayMs: 200,
    resultDisplayMs: 100,
  },
};

async function mockConfig(page) {
  await page.route('**/config.json', route =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(FAST_CONFIG) })
  );
}

async function startTraining(page, name) {
  await page.goto('/?lang=en');
  await page.waitForLoadState('networkidle');
  await page.click(`text=${name}`);
  await page.waitForSelector('.setup-screen');
  await page.click('.btn-primary');
}

// ── CSS transition checks ──────────────────────────────────────

test.describe('No background transition on training screen', () => {
  test('training-screen has no background transition duration', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Simple RT');
    await page.waitForSelector('.training-screen');

    const duration = await page.locator('.training-screen').evaluate(el =>
      getComputedStyle(el).transitionDuration
    );
    expect(duration).toBe('0s');
  });

  test('GoNoGo training-screen has no background transition duration', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Go / No Go');
    await page.waitForSelector('.training-screen');

    const duration = await page.locator('.training-screen').evaluate(el =>
      getComputedStyle(el).transitionDuration
    );
    expect(duration).toBe('0s');
  });
});

// ── SimpleRT timing tests ──────────────────────────────────────

test.describe('SimpleRT timing', () => {
  test('go phase appears and click registers a valid RT', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 3000 });
    await page.locator('.training-go').click();

    await page.waitForSelector('.result-text:not(.fail)', { timeout: 3000 });
    const text = await page.locator('.result-text').textContent();
    const ms = parseFloat(text);
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThan(2000);
  });

  test('clicking before go phase counts as nothing (no result shown immediately)', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-black');
    await page.locator('.training-black').click();

    // result-text should NOT appear (still waiting for go phase)
    const hasResult = await page.locator('.result-text').isVisible().catch(() => false);
    expect(hasResult).toBe(false);
  });

  test('startTimeRef is set after rAF — measured RT is not negative', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 3000 });

    // Click immediately — even instant clicks must produce RT >= 0
    await page.locator('.training-go').click();
    await page.waitForSelector('.result-text', { timeout: 3000 });

    const text = await page.locator('.result-text').textContent();
    if (text !== 'Fail') {
      const ms = parseFloat(text);
      expect(ms).toBeGreaterThanOrEqual(0);
    }
  });

  test('timeout produces Fail result', async ({ page }) => {
    const timeoutConfig = {
      ...FAST_CONFIG,
      simpleRT: { ...FAST_CONFIG.simpleRT, timeoutMs: 500, resultDisplayMs: 800 },
    };
    await page.route('**/config.json', route =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify(timeoutConfig) })
    );
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 3000 });
    // Don't click — wait for timeout (500ms) then result (displayed for 800ms)
    await page.waitForSelector('.result-text.fail', { timeout: 2500 });
    await expect(page.locator('.result-text.fail')).toHaveText('Fail');
  });
});

// ── GoNoGo timing tests ──────────────────────────────────────

test.describe('GoNoGo timing', () => {
  test('blue phase appears and click registers a valid RT', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Go / No Go');

    // GoNoGo is 50/50 — wait for blue phase specifically
    for (let attempt = 0; attempt < 8; attempt++) {
      const isBlue = await page.locator('.training-blue-bg').isVisible();
      if (isBlue) break;
      // If red phase, wait for it to pass
      await page.waitForTimeout(400);
    }

    const isBlue = await page.locator('.training-blue-bg').isVisible();
    if (!isBlue) {
      test.skip(); // all rounds were red in this run
      return;
    }

    await page.locator('.training-blue-bg').click();
    await page.waitForSelector('.result-text', { timeout: 3000 });

    const text = await page.locator('.result-text').textContent();
    if (text !== 'Fail') {
      const ms = parseFloat(text);
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBeLessThan(2000);
    }
  });

  test('clicking red phase produces Fail (false alarm)', async ({ page }) => {
    await mockConfig(page);
    await startTraining(page, 'Go / No Go');

    for (let attempt = 0; attempt < 8; attempt++) {
      const isRed = await page.locator('.training-red-bg').isVisible();
      if (isRed) break;
      await page.waitForTimeout(300);
    }

    const isRed = await page.locator('.training-red-bg').isVisible();
    if (!isRed) {
      test.skip();
      return;
    }

    await page.locator('.training-red-bg').click();
    await page.waitForSelector('.result-text.fail', { timeout: 3000 });
    await expect(page.locator('.result-text.fail')).toHaveText('Fail');
  });
});
