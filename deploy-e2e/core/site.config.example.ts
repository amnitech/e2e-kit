/**
 * site.config.ts — the ONE file that carries everything site-specific.
 *
 * The kit's contract mirrors its sibling autoteam-kit: the core (helpers,
 * specs, playwright config) is generic and never edited per deploy; every
 * site-specific value lives here. The SCAFFOLD stage generates this file from
 * PROBE + MAP findings; you can also fill it by hand.
 *
 * Copy to `site.config.ts` next to `playwright.config.ts` and adjust.
 */

export type Persona = 'standard' | 'admin';

export const siteConfig = {
  /**
   * Deployment mode:
   *  - 'owned'    — you control the site's code: full CI gate on PRs,
   *                 env-gated test auth, dev-server boot.
   *  - 'blackbox' — you only have a URL: public surfaces + a11y audit,
   *                 scheduled (cron) runs instead of a PR gate.
   */
  mode: 'owned' as 'owned' | 'blackbox',

  /** Where the suite points when TEST_BASE_URL is not set. */
  baseURL: 'http://localhost:3000',

  /**
   * Dev server to boot when TEST_BASE_URL is not set (owned mode only).
   * Set to null in blackbox mode or when you always point at a running stack.
   */
  devServer: {
    command: 'npm run dev -- --port 3000',
    url: 'http://localhost:3000',
  } as { command: string; url: string } | null,

  /** The CSS breakpoint (px) below which the site switches to its mobile system. */
  mobileBreakpoint: 768,

  /**
   * Login-redirect signal: how the suite detects "we were bounced to the login
   * page". Auth is inferred from this redirect, deliberately NOT from the
   * protected chrome — otherwise a regression that drops the chrome would
   * masquerade as "no session" and silently skip instead of FAILING.
   */
  loginCTA: { role: 'button', name: /sign in|log in|continue/i } as {
    role: 'button' | 'link';
    name: RegExp;
  },

  /**
   * "Shell is mounted" signal for protected surfaces — a landmark rendered by
   * the app layout on every authenticated route (e.g. the bottom mobile nav).
   * Used instead of a silently-swallowed `networkidle` wait: it fails loudly
   * if the shell never mounts on an authenticated session.
   */
  shellReady: { role: 'navigation' } as { role: string; name?: RegExp },

  /**
   * Extra settle budget (ms) before running the (heavy) axe pass — surfaces
   * doing a cold data fetch on first load need a settled DOM for stable audits.
   */
  shellReadyTimeout: 20_000,

  // --- Auth (owned mode, env-gated test auth — see reference/auth-modes.md) ---

  /** localStorage keys the env-gated auth fake reads at boot. */
  personaKey: 'e2e:persona',
  authKey: 'e2e:auth',

  /** Personas the setup project signs in and persists as storageState. */
  personas: ['standard'] as Persona[],

  // --- Surfaces (the MAP stage fills these) ---

  /** Public routes — audited unauthenticated (this is all you get in blackbox mode). */
  publicSurfaces: ['/'],

  /** Protected routes — audited under the standard persona (owned mode). */
  protectedSurfaces: [] as string[],

  // --- a11y gate policy (see reference/gate-policy.md) ---

  /**
   * RULE-level pre-existing debt: whole rules exempted from the gate but still
   * annotated in every report. Start EMPTY — the BASELINE stage fills this
   * after triage, each entry with a tracking issue. Use sparingly: a rule here
   * means NO regression of that rule is ever caught.
   * Example: 'color-contrast' when contrast is a pending design-token decision.
   */
  a11yRuleDebt: new Set<string>([]),

  /**
   * NODE-level debt: exempt only nodes matching a framework artifact, so a
   * REAL violation of the same rule anywhere else still fails the gate.
   * The Radix entry ships by default: Radix UI generates ids containing colons
   * via React `useId` (e.g. `aria-controls="radix-:rg:-content"`), which axe
   * flags on the IDREF — valid HTML5, resolved fine by assistive tech.
   */
  a11yNodeFilters: [
    { rule: 'aria-valid-attr-value', htmlPattern: /="radix-:/ },
  ] as { rule: string; htmlPattern: RegExp }[],
};
