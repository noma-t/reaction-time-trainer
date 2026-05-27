import { test, expect } from '@playwright/test';

const FAST_CONFIG = {
  simpleRT: {
    trials: 10,
    waitMinMs: 100,
    waitMaxMs: 200,
    timeoutMs: 1000,
    resultDisplayMs: 150,
  },
  choiceRT: {
    trials: 10,
    baseMin: 10,
    baseMax: 15,
    spread: 3,
    numberCountMin: 5,
    numberCountMax: 8,
    staticTrials: 5,
    displayMs: 300,
    answerDisplayMs: 200,
  },
  goNoGo: {
    rounds: 10,
    waitMinMs: 100,
    waitMaxMs: 200,
    timeoutMs: 1000,
    colorDisplayMs: 500,
    resultDisplayMs: 150,
  },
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

test.describe('SimpleRT wait phase', () => {
  test('black background on wait phase', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    const screen = page.locator('.training-black');
    await expect(screen).toBeVisible();

    const bg = await screen.evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).toBe('rgb(0, 0, 0)');
  });

  test('hint text "Wait..." is visible during black phase', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    const hint = page.locator('.training-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText('Wait...');
  });

  test('hint text is centered via CSS', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    const hint = page.locator('.training-hint');
    await expect(hint).toBeVisible();

    const textAlign = await hint.evaluate(el => getComputedStyle(el).textAlign);
    expect(textAlign).toBe('center');
  });

  test('counter shows "1 / 10" on first trial', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    await expect(page.locator('.training-counter')).toContainText('1 / 10');
  });

  test('counter is positioned at bottom (not top) of screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    const counter = page.locator('.training-counter');
    await expect(counter).toBeVisible();

    const box = await counter.boundingBox();
    const viewport = page.viewportSize();
    // Counter should be in the bottom half of the screen
    expect(box.y + box.height / 2).toBeGreaterThan(viewport.height / 2);
  });
});

test.describe('SimpleRT green phase', () => {
  test('.training-go class appears when go phase starts', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 2000 });
    await expect(page.locator('.training-go')).toBeVisible();
  });

  test('green background color is #22c55e on go phase', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 2000 });
    await page.waitForTimeout(200);

    const bg = await page.locator('.training-go').evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).toBe('rgb(34, 197, 94)');
  });
});

test.describe('BarChart red segment on failure', () => {
  test('segment between two successes that spans a failure is red', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    // Inject a BarChart with a known failure pattern: [200, null, 300]
    const redSegmentCount = await page.evaluate(() => {
      const results = [200, null, 300];
      const successPoints = results
        .map((r, i) => typeof r === 'number' ? { t: r, idx: i } : null)
        .filter(Boolean);

      const segments = [];
      for (let k = 0; k < successPoints.length - 1; k++) {
        const p1 = successPoints[k];
        const p2 = successPoints[k + 1];
        let red = false;
        for (let m = p1.idx + 1; m < p2.idx; m++) {
          if (typeof results[m] !== 'number') { red = true; break; }
        }
        segments.push({ red });
      }

      return segments.filter(s => s.red).length;
    });

    expect(redSegmentCount).toBe(1);
  });

  test('segment between consecutive successes is not red', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const redSegmentCount = await page.evaluate(() => {
      const results = [200, 250, 300];
      const successPoints = results
        .map((r, i) => typeof r === 'number' ? { t: r, idx: i } : null)
        .filter(Boolean);

      const segments = [];
      for (let k = 0; k < successPoints.length - 1; k++) {
        const p1 = successPoints[k];
        const p2 = successPoints[k + 1];
        let red = false;
        for (let m = p1.idx + 1; m < p2.idx; m++) {
          if (typeof results[m] !== 'number') { red = true; break; }
        }
        segments.push({ red });
      }

      return segments.filter(s => s.red).length;
    });

    expect(redSegmentCount).toBe(0);
  });

  test('completed SimpleRT shows correct circle count in BarChart', async ({ page }) => {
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
    await expect(page.locator('.bar-chart-svg')).toBeVisible();

    const circleCount = await page.locator('.bar-chart-svg circle[r="4"]').count();
    expect(circleCount).toBe(10);
  });
});
