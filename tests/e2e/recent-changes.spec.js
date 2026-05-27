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

async function completeSimpleRT(page) {
  for (let i = 0; i < 10; i++) {
    await page.waitForSelector('.training-go', { timeout: 2000 });
    await page.click('.training-go');
    await page.waitForTimeout(200);
  }
  await page.waitForSelector('.stats-screen', { timeout: 3000 });
}

// ---------------------------------------------------------------------------
// 1. Top page renders correctly with nav cards visible
// ---------------------------------------------------------------------------
test.describe('Top Page - nav cards', () => {
  test('renders all four nav cards', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('h1')).toContainText('Reaction Trainer');
    await expect(page.locator('text=Simple RT')).toBeVisible();
    await expect(page.locator('text=Choice RT')).toBeVisible();
    await expect(page.locator('text=Go / No Go')).toBeVisible();
    await expect(page.locator('text=Full Training')).toBeVisible();
  });

  test('top-page grid / nav-card elements are present', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    const cards = page.locator('.nav-card');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });

  test('nav section label is not shown', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);

    await expect(page.locator('.nav-section-label')).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 2. Simple RT flow - start, complete, stats screen
// ---------------------------------------------------------------------------
test.describe('Simple RT - full flow', () => {
  test('shows counter 1/10 immediately after navigating', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await expect(page.locator('.training-counter')).toContainText('1 / 10');
  });

  test('green screen appears then records a result', async ({ page }) => {
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await page.waitForSelector('.training-go', { timeout: 2000 });
    await page.click('.training-go');

    await page.waitForSelector('.result-text', { timeout: 1000 });
    const txt = await page.locator('.result-text').textContent();
    expect(txt).toMatch(/\d+\.\d+ms/);
  });

  test('completes 10 trials and shows stats screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');

    await completeSimpleRT(page);

    await expect(page.locator('text=Simple RT Results')).toBeVisible();
    await expect(page.locator('text=10 / 10 successful')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 3. Stats screen structure
// ---------------------------------------------------------------------------
test.describe('Stats screen - layout', () => {
  test('shows all four stat cards', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    const cards = page.locator('.stat-card');
    const count = await cards.count();
    expect(count).toBe(4);
  });

  test('stat-card-label texts include Average, Best, Worst, Fails', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    const labels = await page.locator('.stat-card-label').allTextContents();
    const joined = labels.join(' ');
    expect(joined).toMatch(/average/i);
    expect(joined).toMatch(/best/i);
    expect(joined).toMatch(/worst/i);
    expect(joined).toMatch(/fail/i);
  });

  test('stat cards display formatted ms values', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    const values = await page.locator('.stat-card-value').allTextContents();
    const msValues = values.filter(v => v.includes('ms'));
    expect(msValues.length).toBeGreaterThanOrEqual(3);
  });

  test('bar chart SVG is visible', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('.bar-chart-svg')).toBeVisible();
  });

  test('chart contains 10 data point circles', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    const circleCount = await page.locator('.bar-chart-svg circle').count();
    // Each data point renders a visible circle + a transparent hit-area circle => 20 total
    expect(circleCount).toBeGreaterThanOrEqual(10);
  });
});

// ---------------------------------------------------------------------------
// 4. Chart tooltip on hover
// ---------------------------------------------------------------------------
test.describe('Chart tooltip', () => {
  test('tooltip appears when hovering over a data point', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('.bar-chart-svg')).toBeVisible();

    // The transparent hit-area circles (r=14) trigger the tooltip.
    // Each success point has one visible circle (r=4) and one hit-area circle (r=14).
    const hitCircles = page.locator('.bar-chart-svg circle[r="14"]');
    await expect(hitCircles.first()).toBeVisible();

    await hitCircles.first().hover();

    // Tooltip is a <rect> + <text> rendered inside a <g> with pointerEvents=none
    const tooltipText = page.locator('.bar-chart-svg text').last();
    await expect(tooltipText).toBeVisible({ timeout: 2000 });

    const content = await tooltipText.textContent();
    // Format: "#1: 351.20ms"
    expect(content).toMatch(/#\d+: \d+\.\d+ms/);
  });

  test('tooltip text includes trial number prefix #N', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('.bar-chart-svg')).toBeVisible();
    const hitCircles = page.locator('.bar-chart-svg circle[r="14"]');

    await hitCircles.nth(0).hover();
    const firstTooltip = await page.locator('.bar-chart-svg text').last().textContent();
    expect(firstTooltip).toMatch(/^#1:/);

    await hitCircles.nth(1).hover();
    const secondTooltip = await page.locator('.bar-chart-svg text').last().textContent();
    expect(secondTooltip).toMatch(/^#2:/);
  });

  test('tooltip disappears after mouse leaves data point', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('.bar-chart-svg')).toBeVisible();
    const hitCircles = page.locator('.bar-chart-svg circle[r="14"]');

    await hitCircles.first().hover();
    const tooltipText = page.locator('.bar-chart-svg text').last();
    await expect(tooltipText).toBeVisible({ timeout: 2000 });
    const withTooltip = await tooltipText.textContent();
    expect(withTooltip).toMatch(/#\d+:/);

    // Move away from the chart to trigger mouseLeave
    await page.mouse.move(10, 10);
    await page.waitForTimeout(300);

    // After leaving, the tooltip <rect> should be gone (pointerEvents none group removed)
    const tooltipRects = await page.locator('.bar-chart-svg rect[fill="#242424"]').count();
    expect(tooltipRects).toBe(0);
  });

  test('tooltip rect has correct stroke color #3b82f6', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('.bar-chart-svg')).toBeVisible();
    const hitCircles = page.locator('.bar-chart-svg circle[r="14"]');
    await hitCircles.first().hover();

    const tooltipRect = page.locator('.bar-chart-svg rect[fill="#242424"]');
    await expect(tooltipRect).toBeVisible({ timeout: 2000 });
    const stroke = await tooltipRect.getAttribute('stroke');
    expect(stroke).toBe('#3b82f6');
  });
});

// ---------------------------------------------------------------------------
// 5. Stats screen action buttons
// ---------------------------------------------------------------------------
test.describe('Stats screen - buttons', () => {
  test('"Back to Top" button returns to top page', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await page.click('text=Back to Top');
    await expect(page.locator('h1')).toContainText('Reaction Trainer');
  });

  test('"Replay" button returns to setup screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await page.click('text=Replay');
    await expect(page.locator('.setup-screen')).toBeVisible();
  });

  test('"Back to Top" is present on stats screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('text=Back to Top')).toBeVisible();
  });

  test('"Replay" is present on stats screen', async ({ page }) => {
    test.setTimeout(60000);
    await mockConfig(page);
    await goTo(page);
    await startTraining(page, 'Simple RT');
    await completeSimpleRT(page);

    await expect(page.locator('text=Replay')).toBeVisible();
  });
});
