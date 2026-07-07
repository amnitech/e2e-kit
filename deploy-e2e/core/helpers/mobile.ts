import { Page, Locator, expect } from '@playwright/test';
import { siteConfig } from '../site.config';

/**
 * Structural mobile invariants — the checks that hold "the site actually works
 * on a phone" against a real device descriptor (see reference/engine-matrix.md
 * for why these run on BOTH mobile Chromium and real WebKit).
 *
 * Selector policy: resilient anchors only — data attributes, ARIA roles, and
 * stable aria-labels. Never brittle copy text.
 */

/**
 * Navigate to a protected route and report whether we have a session.
 *
 * Auth is inferred from the LOGIN REDIRECT (the login CTA appearing),
 * deliberately NOT from the protected chrome — otherwise a regression that
 * drops or renames the chrome the specs assert on would masquerade as "no
 * session" and silently `test.skip()` instead of FAILING.
 *
 * Under env-gated test auth (E2E_TEST_AUTH=1, owned mode) this arranges the
 * fake session itself via `addInitScript` BEFORE navigating — robust against
 * storageState localStorage-restore timing, and re-applied on every navigation
 * so it survives the app's own client-side redirects. Without the flag it is
 * inert and protected specs keep their skip-if-unauthenticated behavior, so
 * the suite still runs against a real session.
 */
export async function gotoProtected(
  page: Page,
  path: string,
  persona: string = 'standard',
): Promise<boolean> {
  if (process.env.E2E_TEST_AUTH === '1') {
    await page.addInitScript(
      ([personaKey, authKey, p]) => {
        localStorage.setItem(personaKey, p);
        localStorage.setItem(authKey, '1');
      },
      [siteConfig.personaKey, siteConfig.authKey, persona],
    );
  }
  await page.goto(path);
  const cta = siteConfig.loginCTA;
  const redirectedToLogin = await page
    .getByRole(cta.role as 'button', { name: cta.name })
    .waitFor({ state: 'visible', timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  return !redirectedToLogin;
}

/**
 * Deterministic "the app shell is mounted" wait — asserts the landmark the
 * app layout renders on every authenticated route (declared in site.config).
 * Used in place of a silently-swallowed `networkidle`: it fails loudly if the
 * shell never mounts on an authenticated session.
 */
export async function waitForShell(
  page: Page,
  timeout = siteConfig.shellReadyTimeout,
): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  await expect(
    page.getByRole(siteConfig.shellReady.role as 'navigation', {
      name: siteConfig.shellReady.name,
    }),
  ).toBeVisible({ timeout });
}

/**
 * Assert the document does not scroll horizontally — the core "dense table /
 * wide surface fits the viewport" guarantee for mobile. A 1px sub-pixel
 * rounding slack is tolerated.
 */
export async function expectNoHorizontalOverflow(page: Page, tolerance = 1): Promise<void> {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    m.scrollWidth,
    `horizontal overflow: documentElement.scrollWidth=${m.scrollWidth} exceeds innerWidth=${m.innerWidth}`,
  ).toBeLessThanOrEqual(m.innerWidth + tolerance);
}

/**
 * Assert the iOS anti-zoom rule engages: every text-entry field is ≥16px at
 * mobile viewport — which is what stops Mobile Safari from zooming the page
 * on focus (a top-3 "feels broken on iPhone" defect).
 *
 * Measures the REAL visible fields on the current page first — input text
 * variants, bare `<input>`, `<textarea>`, `<select>` — so a genuine regression
 * on a live field is caught, not just the presence of a stylesheet rule. Only
 * when the surface has no visible field does it fall back to a synthetic
 * detached probe, so field-less surfaces stay covered.
 */
export async function expectInputsAntiZoom(page: Page): Promise<void> {
  const result = await page.evaluate(() => {
    const isVisible = (el: Element): boolean => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const selector =
      'input[type="text"], input[type="email"], input[type="password"], ' +
      'input[type="search"], input[type="number"], input[type="tel"], ' +
      'input[type="url"], input:not([type]), textarea, select';
    const fields = Array.from(document.querySelectorAll(selector)).filter(isVisible);

    if (fields.length > 0) {
      return {
        source: 'real' as const,
        sizes: fields.map((f) => parseFloat(window.getComputedStyle(f).fontSize)),
      };
    }

    // No visible field on this surface — prove the stylesheet rule itself
    // still forces 16px via a synthetic probe.
    const probe = document.createElement('input');
    probe.type = 'text';
    probe.style.position = 'fixed';
    probe.style.left = '-9999px';
    probe.style.top = '0';
    document.body.appendChild(probe);
    const size = parseFloat(window.getComputedStyle(probe).fontSize);
    probe.remove();
    return { source: 'synthetic' as const, sizes: [size] };
  });

  expect(result.sizes.length, 'anti-zoom check found no field to measure').toBeGreaterThan(0);
  for (const size of result.sizes) {
    expect(
      size,
      `${result.source} text field font-size ${size}px < 16px — iOS will zoom on focus`,
    ).toBeGreaterThanOrEqual(16);
  }
}

/** Confirm the browser really is at a sub-breakpoint mobile viewport. */
export async function expectMobileViewport(page: Page): Promise<void> {
  const width = await page.evaluate(() => window.innerWidth);
  expect(
    width,
    'spec must run under a mobile Playwright project',
  ).toBeLessThan(siteConfig.mobileBreakpoint);
}

/** Assert an interactive element meets the 44px touch-target minimum (WCAG 2.5.5 / Apple HIG). */
export async function expectTouchTarget(locator: Locator, min = 44): Promise<void> {
  const box = await locator.boundingBox();
  expect(box, 'element should be laid out').not.toBeNull();
  expect(box!.height, `touch target ${box!.height}px < ${min}px`).toBeGreaterThanOrEqual(min);
}

/** Assert the responsive contract starts where it must: the viewport meta tag. */
export async function expectDeviceWidthMeta(page: Page): Promise<void> {
  const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewportMeta ?? '').toContain('width=device-width');
}
