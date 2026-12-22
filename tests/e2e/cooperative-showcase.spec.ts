import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  { path: '/', heading: 'Financial & Operational Overview' },
  { path: '/membership', heading: 'Membership Management' },
  { path: '/share-capital', heading: 'Share Capital Ledger' },
  { path: '/savings', heading: 'Member Savings & Time Deposits' },
  { path: '/lending', heading: 'Lending & Loan Lifecycle' },
  { path: '/collections', heading: 'Collections & Overdue Monitoring' },
  { path: '/accounting', heading: 'Accounting & General Ledger' },
  { path: '/treasury', heading: 'Treasury & Bank Reconciliation' },
  { path: '/reports', heading: 'Financial Statements & Statutory Disclosures' },
  { path: '/analytics', heading: 'Portfolio Analytics & Delinquency' },
  { path: '/management', heading: 'Management Workspace & Approvals' },
  { path: '/audit', heading: 'Audit Trail & Change Records' },
  { path: '/administration', heading: 'Administration, Lending Policies & Assumptions' },
];

const VIEWPORT_MATRIX = [
  { name: 'ultrawide', width: 2560, height: 1440 },
  { name: 'fhd', width: 1920, height: 1080 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'compact-laptop', width: 1280, height: 720 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'tablet-portrait', width: 768, height: 1024 },
  { name: 'phone-large', width: 430, height: 932 },
  { name: 'phone-standard', width: 390, height: 844 },
  { name: 'phone-compact', width: 360, height: 800 },
  { name: 'phone-min', width: 320, height: 568 },
];

const SCREENSHOT_DIR = process.env.EVIDENCE_DIR
  ? path.resolve(process.env.EVIDENCE_DIR)
  : path.resolve('test-results/evidence-screenshots');

test.describe('Cooperative Showcase — Compiled Preview Verification', () => {
  test('renders all 13 routes cleanly with zero console/page errors and zero green RGB hues', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ALL_ROUTES) {
      await page.goto(route.path, { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible();
      await expect(page.locator('.demo-banner')).toContainText('Concept Showcase');

      // Zero horizontal page overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `Horizontal overflow on ${route.path} at 1440px`).toBeLessThanOrEqual(
        overflow.clientWidth + 1,
      );

      // Verify zero green RGB hues across visible styled elements
      const greenViolations = await page.evaluate(() => {
        const hits: string[] = [];
        const nodes = document.querySelectorAll('body, button, .badge, .kpi-card, .notice, .bar-fill, rect');
        for (const el of nodes) {
          const style = window.getComputedStyle(el);
          for (const prop of ['color', 'backgroundColor', 'borderColor', 'fill'] as const) {
            const val = style[prop];
            const match = val.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (match) {
              const r = Number(match[1]);
              const g = Number(match[2]);
              const b = Number(match[3]);
              if (g > r + 20 && g > b + 20) {
                hits.push(`${el.tagName}.${el.className} ${prop}=${val}`);
              }
            }
          }
        }
        return hits;
      });
      expect(greenViolations, `Unexpected green hues on ${route.path}`).toEqual([]);
    }

    expect(consoleErrors, 'Browser console errors').toEqual([]);
    expect(pageErrors, 'Uncaught page errors').toEqual([]);
  });

  test('enforces zero horizontal overflow across the full 11-viewport responsive matrix', async ({ page, browserName }) => {
    const keyRoutes = ['/', '/membership', '/lending', '/collections', '/accounting', '/reports', '/analytics'];
    const shouldCapture = browserName === 'chromium';
    if (shouldCapture) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    }

    for (const vp of VIEWPORT_MATRIX) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const routesToCheck =
        vp.width === 1440 || vp.width === 768 || vp.width === 390 || vp.width === 320
          ? keyRoutes
          : ['/', '/lending', '/accounting'];

      for (const route of routesToCheck) {
        await page.goto(route, { waitUntil: 'networkidle' });
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(
          metrics.scrollWidth,
          `Overflow on ${route} at ${vp.name} (${vp.width}x${vp.height}) in ${browserName}`,
        ).toBeLessThanOrEqual(metrics.clientWidth + 1);
      }

      // Capture evidence screenshots on Chromium for Desktop, Tablet, and Mobile
      if (shouldCapture && ['desktop', 'tablet-portrait', 'phone-standard', 'phone-min'].includes(vp.name)) {
        await page.goto('/', { waitUntil: 'networkidle' });
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `overview-${vp.name}.png`), fullPage: false });
        if (vp.name === 'desktop' || vp.name === 'phone-standard') {
          await page.goto('/lending', { waitUntil: 'networkidle' });
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, `lending-${vp.name}.png`), fullPage: false });
          await page.goto('/reports', { waitUntil: 'networkidle' });
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, `reports-${vp.name}.png`), fullPage: false });
        }
      }
    }
  });

  test('completes all 4 progressive operational wizards with contextual validation and ledger reconciliation', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Member Registration Wizard (validation -> completion -> member visible)
    await page.goto('/membership', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Register New Member' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toContainText('Enter both first name and last name');

    await page.getByLabel(/First Name/).fill('Clarita');
    await page.getByLabel(/Last Name/).fill('Pangilinan');
    await page.getByLabel(/Mobile Number/).fill('+63 917 889 4412');
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByLabel(/Occupation/).fill('Grocery Store Owner');
    await page.getByLabel(/Employer or Business/).fill('Pangilinan Mini-Mart');
    await page.getByLabel(/Designated Beneficiary/).fill('Mario Pangilinan');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: /Register Member & Post/ }).click();

    await expect(page.locator('dialog[open]').getByText('SAMPLE — NOT VALID', { exact: true })).toBeVisible();
    await expect(page.getByText('Member registered and initial contributions posted')).toBeVisible();
    await page.getByRole('button', { name: 'Done & Return' }).click();
    await expect(page.getByRole('table').getByText('Clarita Pangilinan')).toBeVisible();

    // 2. Loan Application Wizard (validation -> completion -> visible in Lending)
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Lending/ }).click();
    await page.getByRole('button', { name: 'New Loan Application' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toContainText('clear loan purpose');

    await page.getByLabel(/Specific Purpose/).fill('Expansion of neighborhood bakery oven equipment');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Submit for Credit Evaluation' }).click();
    await expect(page.locator('dialog[open]').getByText('SAMPLE — NOT VALID', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Done & Return' }).click();

    // 3. Payment Collection Wizard (prefilled from overdue queue -> Sample Receipt)
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Collections/ }).click();
    await page.getByRole('button', { name: 'Collect Payment' }).first().click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Allocation Component')).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: /Post Collection & Issue Sample Receipt/ }).click();
    await expect(page.locator('dialog[open]').getByText('SAMPLE — NOT VALID', { exact: true })).toBeVisible();
    if (browserName === 'chromium') {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sample-receipt-modal.png'), fullPage: false });
    }
    await page.getByRole('button', { name: 'Done & Return' }).click();

    // 4. Accounting Journal Wizard (unbalanced blocked -> balanced posted -> reversal scenario)
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Accounting/ }).click();
    await page.getByRole('button', { name: 'New Journal Entry' }).click();
    await page.getByLabel(/Journal Narration/).fill('December cooperative electricity bill accrual');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Make line 2 unbalanced to test validation guard
    const creditInputs = page.locator('input[id^="jv-cr-"]');
    await creditInputs.nth(1).fill('3000');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toContainText('unbalanced');

    // Fix balance to 4500 and post
    await creditInputs.nth(1).fill('4500');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Post Balanced Journal Voucher' }).click();
    await expect(page.getByText(/Journal Voucher JV-2026-/)).toBeVisible();

    // Trigger reversal scenario
    await page.getByRole('button', { name: /Post Reversal for/ }).click();
    await expect(page.getByText('Reversing Entry Posted to Ledger')).toBeVisible();
    await page.getByRole('button', { name: 'Done & Return' }).click();

    // Confirm Trial Balance remains Balanced with ₱0.00 variance
    await expect(page.getByText('Variance: ₱0.00')).toBeVisible();
  });

  test('passes WCAG 2.2 AA axe-core checks, keyboard navigation, and lab performance budgets (Chromium)', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Axe & lab CWV measurement executed on Chromium');

    await page.setViewportSize({ width: 1440, height: 900 });
    const axeRoutes = ['/', '/membership', '/lending', '/collections', '/accounting', '/reports', '/analytics', '/administration'];

    for (const route of axeRoutes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();

      const seriousOrCritical = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        seriousOrCritical,
        `WCAG serious/critical violations on ${route}: ${JSON.stringify(seriousOrCritical.map((v) => ({ id: v.id, nodes: v.nodes.length })))}`,
      ).toEqual([]);
    }

    // Keyboard navigation & Escape drawer dismiss test on mobile width
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    const firstFocusedClass = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(firstFocusedClass).toContain('skip-link');

    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByRole('navigation', { name: 'Mobile primary navigation' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Mobile primary navigation' })).toBeHidden();

    // Laboratory Core Web Vitals measurement on compiled preview
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      const store = { lcp: 0, cls: 0 };
      (window as unknown as Record<string, { lcp: number; cls: number }>).__labVitals = store;
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) store.lcp = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
          if (!entry.hadRecentInput && entry.value) {
            store.cls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    const interactionStart = await page.evaluate(() => performance.now());
    await page.getByRole('button', { name: 'Data Table' }).click();
    await expect(page.getByRole('region', { name: 'Monthly collections and disbursements table' })).toBeVisible();
    const interactionMs = await page.evaluate((start) => performance.now() - start, interactionStart);

    const vitals = await page.evaluate(
      () => (window as unknown as Record<string, { lcp: number; cls: number }>).__labVitals ?? { lcp: 0, cls: 0 },
    );

    console.log(
      `LAB_CWV_METRICS: LCP=${vitals.lcp.toFixed(1)}ms CLS=${vitals.cls.toFixed(4)} INTERACTION_PROXY=${interactionMs.toFixed(1)}ms`,
    );
    expect(vitals.lcp).toBeLessThanOrEqual(2500);
    expect(vitals.cls).toBeLessThanOrEqual(0.1);
    expect(interactionMs).toBeLessThanOrEqual(200);
  });
});
