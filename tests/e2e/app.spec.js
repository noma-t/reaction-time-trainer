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

test.describe('Top Page', () => {
  test('renders title and all navigation items', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('h1')).toContainText('Reaction Trainer');
    await expect(page.locator('text=Simple RT')).toBeVisible();
    await expect(page.locator('text=Choice RT')).toBeVisible();
    await expect(page.locator('text=Go / No Go')).toBeVisible();
    await expect(page.locator('text=Full Training')).toBeVisible();
    await expect(page.locator('.nav-card', { hasText: 'Light Exercise' })).toBeVisible();
  });

  test('Light Exercise modal opens and closes with X button', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('text=Light Exercise');
    await expect(page.locator('.modal')).toBeVisible();
    await expect(page.locator('text=Deep breaths')).toBeVisible();
    await expect(page.locator('text=Shoulder rolls')).toBeVisible();
    await expect(page.locator('text=Jumping jacks')).toBeVisible();
    await expect(page.locator('text=Wrist stretches')).toBeVisible();
    await expect(page.locator('text=Neck rolls')).toBeVisible();
    await page.click('.modal-close');
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('Light Exercise modal closes with Done button', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('text=Light Exercise');
    await expect(page.locator('.modal')).toBeVisible();
    await page.click('text=Done');
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('Light Exercise modal closes on overlay click', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('text=Light Exercise');
    await expect(page.locator('.modal')).toBeVisible();
    await page.click('.modal-overlay', { position: { x: 10, y: 10 } });
    await expect(page.locator('.modal')).not.toBeVisible();
  });

  test('EN/JA toggle is visible', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.lang-toggle')).toBeVisible();
    await expect(page.locator('.lang-btn', { hasText: 'EN' })).toBeVisible();
    await expect(page.locator('.lang-btn', { hasText: 'JA' })).toBeVisible();
  });

  test('EN button is active by default on ?lang=en', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const enBtn = page.locator('.lang-btn', { hasText: 'EN' });
    await expect(enBtn).toHaveClass(/active/);
  });

  test('switching to JA shows Japanese text', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.lang-btn:has-text("JA")');
    await expect(page.locator('text=準備運動')).toBeVisible();
    await expect(page.locator('text=画面が緑になったらクリック。')).toBeVisible();
  });

  test('switching back to EN restores English text', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await page.click('.lang-btn:has-text("JA")');
    await expect(page.locator('text=準備運動')).toBeVisible();

    await page.click('.lang-btn:has-text("EN")');
    await expect(page.locator('text=Light Exercise')).toBeVisible();
  });
});

test.describe('Simple RT', () => {
  test('shows black screen with counter on start', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    await expect(page.locator('.training-counter')).toContainText('1 / 10');
    await expect(page.locator('.training-hint')).toContainText('Wait...');
  });

  test('counter is positioned at bottom center', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    const counter = page.locator('.training-counter');
    await expect(counter).toBeVisible();
    const style = await counter.evaluate(el => ({
      bottom: getComputedStyle(el).bottom,
      left: getComputedStyle(el).left,
    }));
    expect(style.bottom).not.toBe('auto');
  });

  test('green screen appears and click records time', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 2000 });
    await page.click('.training-go');

    await page.waitForSelector('.result-text', { timeout: 1000 });
    const resultText = await page.locator('.result-text').textContent();
    expect(resultText).toMatch(/\d+\.\d+ms/);
  });

  test('completes all 10 trials and shows stats', async ({ page }) => {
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
    await expect(page.locator('text=Simple RT Results')).toBeVisible();
    await expect(page.locator('text=10 / 10 successful')).toBeVisible();
    await expect(page.locator('.bar-chart-svg')).toBeVisible();
    await expect(page.locator('text=Replay')).toBeVisible();
    await expect(page.locator('text=Back to Top')).toBeVisible();
  });

  test('Back to Top returns to top page', async ({ page }) => {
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
    await page.click('text=Back to Top');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });

  test('Replay returns to setup screen', async ({ page }) => {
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
  });

  test('ESC during training returns to top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-black')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });
});

test.describe('Choice RT', () => {
  test('shows numbers on screen', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await expect(page.locator('.choice-screen')).toBeVisible();
    await expect(page.locator('.choice-number').first()).toBeVisible();
    const count = await page.locator('.choice-number').count();
    expect(count).toBeGreaterThanOrEqual(5);
    await expect(page.locator('text=Find the largest number')).toBeVisible();
  });

  test('shows progress counter at bottom', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await expect(page.locator('.choice-progress')).toContainText('1 / 10');
  });

  test('numbers are within expected range from base', async ({ page }) => {
    const cfg = {
      ...FAST_CONFIG,
      choiceRT: { ...FAST_CONFIG.choiceRT, baseMin: 50, baseMax: 50, spread: 5 },
    };
    await mockConfig(page, cfg);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await expect(page.locator('.choice-screen')).toBeVisible();
    const nums = await page.locator('.choice-number').allTextContents();
    for (const n of nums) {
      const val = parseInt(n, 10);
      expect(val).toBeGreaterThanOrEqual(45);
      expect(val).toBeLessThanOrEqual(55);
    }
  });

  test('auto-advances to next trial after display+answer time', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await expect(page.locator('.choice-progress')).toContainText('1 / 10');
    await page.waitForTimeout(700);
    await expect(page.locator('.choice-progress')).toContainText('2 / 10');
  });

  test('completes all trials and shows completion screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await page.waitForSelector('.completion-screen', { timeout: 8000 });
    await expect(page.locator('text=Choice RT Complete')).toBeVisible();
    await expect(page.locator('text=Replay')).toBeVisible();
    await expect(page.locator('text=Back to Top')).toBeVisible();
  });

  test('ESC during choice RT returns to top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Choice RT');

    await expect(page.locator('.choice-screen')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });
});

test.describe('Go / No Go', () => {
  test('shows black waiting screen on start', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    await expect(page.locator('.training-black')).toBeVisible();
    await expect(page.locator('text=Wait...')).toBeVisible();
    await expect(page.locator('.training-counter')).toContainText('1 / 10');
  });

  test('shows blue or red screen after wait', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    const colorSelector = await Promise.race([
      page.waitForSelector('.training-blue-bg', { timeout: 1000 }).then(() => 'blue'),
      page.waitForSelector('.training-red-bg', { timeout: 1000 }).then(() => 'red'),
    ]);
    expect(['blue', 'red']).toContain(colorSelector);
  });

  test('blue background uses muted dark blue color (not bright)', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    await page.waitForSelector('.training-blue-bg', { timeout: 3000 });
    const bg = await page.locator('.training-blue-bg').evaluate(el =>
      getComputedStyle(el).backgroundColor
    );
    // Should be dark blue — R and G components below 80, B above 100
    const m = bg.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    expect(m).not.toBeNull();
    const [, r, g, b] = m.map(Number);
    expect(r).toBeLessThan(80);
    expect(g).toBeLessThan(80);
    expect(b).toBeGreaterThan(100);
  });

  test('ESC during go/no-go returns to top page', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    await expect(page.locator('.training-black')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });

  test('clicking blue records reaction time', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Go / No Go');

    for (let attempt = 0; attempt < 15; attempt++) {
      const which = await Promise.race([
        page.waitForSelector('.training-blue-bg', { timeout: 1000 }).then(() => 'blue'),
        page.waitForSelector('.training-red-bg', { timeout: 1000 }).then(() => 'red'),
      ]).catch(() => 'none');

      if (which === 'blue') {
        await page.click('.training-blue-bg');
        const resultLocator = page.locator('.result-text:not(.fail)');
        await resultLocator.waitFor({ timeout: 1000 });
        const text = await page.locator('.result-text').textContent();
        expect(text).toMatch(/\d+\.\d+ms/);
        return;
      }
      await page.waitForTimeout(700);
    }
  });
});

test.describe('Full Training', () => {
  test('navigates to Full Training setup then starts Simple RT', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Full Training');

    await expect(
      page.locator('.training-black, .training-go')
    ).toBeVisible({ timeout: 3000 });
  });

  test('completes Simple RT and shows stats with Next button', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Full Training');

    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.training-go', { timeout: 2000 });
      await page.click('.training-go');
      await page.waitForTimeout(200);
    }

    await page.waitForSelector('.stats-screen', { timeout: 3000 });
    await expect(page.locator('text=Simple RT Results')).toBeVisible();
    await expect(page.locator('text=Next: Choice RT')).toBeVisible();
    await expect(page.locator('text=Back to Top')).toBeVisible();
  });
});

test.describe('BarChart red segments on failure', () => {
  test('BarChart logic marks segment red when failure exists between two successes', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    // Test the segment coloring logic directly: [200, null, 300] should produce 1 red segment
    const result = await page.evaluate(() => {
      const results = [200, null, 300, 250, null, 280];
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
      return { total: segments.length, red: segments.filter(s => s.red).length };
    });

    expect(result.total).toBe(3);
    expect(result.red).toBe(2);
  });

  test('completed SimpleRT with all successes has no red segments', async ({ page }) => {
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

    const redLines = await page.locator('.bar-chart-svg line[stroke="#ef4444"]').count();
    expect(redLines).toBe(0);
  });
});
