import { test as setup, expect } from '@playwright/test';
import { siteConfig } from '../site.config';

/**
 * Playwright setup project — sign in once per persona via the env-gated test
 * auth and persist the browser state, so every dependent project starts
 * authenticated without per-spec login churn.
 *
 * Only wired into the project graph when E2E_TEST_AUTH=1 (see
 * playwright.config.ts) — without the flag the suite keeps its
 * skip-if-unauthenticated behavior.
 *
 * Requires the owned-mode test-auth pattern (reference/auth-modes.md): a
 * frontend built with the e2e auth fake enabled, whose fake reads the persona
 * localStorage keys at boot — so arranging them BEFORE navigation is a
 * complete sign-in, no UI interaction needed.
 */

for (const persona of siteConfig.personas) {
  setup(`authenticate ${persona} persona`, async ({ page }) => {
    await page.addInitScript(
      ([personaKey, authKey, p]) => {
        localStorage.setItem(personaKey, p);
        localStorage.setItem(authKey, '1');
      },
      [siteConfig.personaKey, siteConfig.authKey, persona],
    );
    await page.goto('/');
    // Authenticated chrome = we are NOT redirected to the login page.
    await expect(
      page.getByRole(siteConfig.loginCTA.role as 'button', { name: siteConfig.loginCTA.name }),
    ).toHaveCount(0, { timeout: 15_000 });
    await page.context().storageState({ path: `playwright/.auth/${persona}.json` });
  });
}
