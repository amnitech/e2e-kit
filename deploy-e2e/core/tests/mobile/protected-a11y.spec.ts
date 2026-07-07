import { test } from '@playwright/test';
import { siteConfig } from '../../site.config';
import { auditA11y } from '../../helpers/a11y';
import { gotoProtected, waitForShell } from '../../helpers/mobile';

/**
 * Automated accessibility audit at mobile viewport (WCAG 2.1 A/AA) on the
 * AUTHENTICATED app surfaces — the ones users actually live on. The public
 * surfaces are audited by public-smoke.spec.ts, which runs unauthenticated.
 *
 * Complements the structural pass: those specs prove the layout fits and the
 * anti-zoom engages; this one holds the a11y guarantees (aria-labels on
 * icon-only buttons, landmarks, roles, names) against a real accessibility
 * engine on a settled DOM.
 *
 * Skips honestly when there is no session (see gotoProtected) — under
 * E2E_TEST_AUTH=1 it runs authenticated end-to-end.
 */
for (const path of siteConfig.protectedSurfaces) {
  test.describe(`Mobile a11y — ${path}`, () => {
    test('has no serious/critical violations (axe WCAG 2.1 A/AA)', async ({ page }, testInfo) => {
      const authed = await gotoProtected(page, path);
      test.skip(!authed, 'requires an authenticated session');
      await waitForShell(page);
      await auditA11y(page, testInfo);
    });
  });
}
