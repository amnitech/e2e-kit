import { test } from '@playwright/test';
import { siteConfig } from '../../site.config';
import {
  expectInputsAntiZoom,
  expectMobileViewport,
  expectNoHorizontalOverflow,
  gotoProtected,
  waitForShell,
} from '../../helpers/mobile';

/**
 * Structural mobile regression on the AUTHENTICATED surfaces: the layout fits
 * the viewport, text fields are anti-zoom sized, and the mobile shell mounts.
 *
 * This file covers the generic invariants for every protected surface in
 * site.config. Site-SPECIFIC interactions (a drawer opening over a backdrop,
 * Escape restoring focus, a bottom nav replacing the desktop rail…) belong in
 * additional hand-written specs — the MAP stage inventories them and SCAFFOLD
 * stubs them. See reference/structural-checks.md for the full catalog.
 */
for (const path of siteConfig.protectedSurfaces) {
  test.describe(`Mobile structural — ${path}`, () => {
    test.beforeEach(async ({ page }) => {
      const authed = await gotoProtected(page, path);
      test.skip(!authed, 'requires an authenticated session');
      await waitForShell(page);
    });

    test('runs at a mobile viewport and the shell mounts', async ({ page }) => {
      await expectMobileViewport(page);
    });

    test('no horizontal overflow and inputs are anti-zoom sized', async ({ page }) => {
      await expectNoHorizontalOverflow(page);
      await expectInputsAntiZoom(page);
    });
  });
}
