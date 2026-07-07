import { test, expect } from '@playwright/test';
import { siteConfig } from '../../site.config';
import { auditA11y } from '../../helpers/a11y';
import {
  expectDeviceWidthMeta,
  expectInputsAntiZoom,
  expectMobileViewport,
  expectNoHorizontalOverflow,
} from '../../helpers/mobile';

/**
 * Mobile smoke on the PUBLIC surfaces — runs end-to-end with no session, so it
 * works in both owned and blackbox mode. Proves the mobile projects are wired
 * (real device viewport) and that the mobile-critical invariants engage at
 * sub-breakpoint width, then runs the axe WCAG 2.1 A/AA audit.
 *
 * Runs UNAUTHENTICATED even under E2E_TEST_AUTH (an authenticated session
 * would bounce a login page back to the app): clear the project storageState.
 */
test.use({ storageState: { cookies: [], origins: [] } });

for (const path of siteConfig.publicSurfaces) {
  test.describe(`Mobile — public ${path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');
    });

    test('renders at a true mobile viewport with the device-width meta tag', async ({ page }) => {
      await expectMobileViewport(page);
      await expectDeviceWidthMeta(page);
    });

    test('does not overflow horizontally', async ({ page }) => {
      await expectNoHorizontalOverflow(page);
    });

    test('text fields are anti-zoom sized (≥16px — real fields, synthetic probe fallback)', async ({ page }) => {
      await expectInputsAntiZoom(page);
    });

    test('has no serious/critical accessibility violations (axe WCAG 2.1 A/AA)', async ({ page }, testInfo) => {
      // Give client-side rendering a beat to settle before the heavy axe pass.
      await expect(page.locator('body')).toBeVisible();
      await auditA11y(page, testInfo);
    });
  });
}
