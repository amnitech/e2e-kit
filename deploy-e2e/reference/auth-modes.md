# Auth modes — three ways to get the suite behind the login wall

The AUTH stage picks ONE of these. The suite is written so all three coexist
with the same specs: protected specs call `gotoProtected()` and `test.skip()`
honestly when there is no session — an unauthenticated run is a *narrower*
run, never a *lying* one.

## Mode A — env-gated test auth (owned mode, the full-rigor option)

The pattern for sites whose auth runs through a third-party provider SDK
(Privy, Auth0, Clerk, Firebase, …) where driving the real login UI headlessly
is flaky-to-impossible (OTP, captcha, cross-origin popups).

**The pattern** (you implement this in the app once; the kit consumes it):

1. **A build-time-gated fake provider.** When the app is built with an
   explicit e2e flag (e.g. `VITE_E2E_TEST_AUTH=1`), the auth provider module
   is aliased to a local fake that reads two localStorage keys at boot —
   `siteConfig.personaKey` (`'standard' | 'admin' | …`) and
   `siteConfig.authKey` (`'1'`). Arranging those keys before navigation IS a
   complete sign-in; no UI interaction.
2. **A backend test-token path**, gated on a server-side secret (e.g.
   `TEST_AUTH_SECRET` set only in dev/CI), that materializes the persona
   server-side so API calls succeed — never enabled in production.
3. **The prod-bundle sentinel.** The non-negotiable safety net: CI builds a
   NORMAL production bundle and greps it for the persona key. If the fake ever
   leaks into a real build, the lane fails. This is what makes carrying a
   test-auth backdoor tolerable — the workflow template ships the step.

The kit side is already wired: `gotoProtected()` arranges the keys via
`addInitScript` (re-applied on every navigation — robust against storageState
localStorage-restore timing), and `tests/auth.setup.ts` signs each persona in
once and persists `storageState`, so browser projects start authenticated
without per-spec login churn.

**Trade-off:** requires touching the app's code, and discipline (the sentinel,
the server-side gate). Buys deterministic, fast, CI-safe auth forever.

## Mode B — recorded storageState (owned-ish: you have an account, not the code)

Record a real session once, reuse it until it expires:

```bash
npx playwright codegen --save-storage=playwright/.auth/standard.json https://the-site.example
# log in manually in the opened browser, then close it
```

Point the projects' `storageState` at the file (same path the setup project
uses, so no config change). Works with any site you hold credentials for.

**Trade-offs:** sessions expire (plan a re-record cadence, or a cron secret
refresh); NEVER commit the state file (the shipped `.gitignore` excludes
`playwright/.auth/`); CI needs the state injected as a secret. Good as a
bridge while Mode A is being implemented, or for third-party sites you have
an account on.

## Mode C — public-only (blackbox)

No session at all. `protectedSurfaces` stays empty, protected specs skip,
and the public smoke + a11y audit run against the live URL on a schedule
(`workflows/e2e-cron-audit.yml`). This is the floor — and it is already a
real deliverable: a WCAG report + mobile layout regression detection on both
engines for any site on the internet.

## The skip-vs-fail contract (all modes)

`gotoProtected` infers auth from the **login redirect** (the login CTA
appearing), deliberately NOT from the protected chrome. If it asserted the
chrome, a regression that drops or renames the chrome would masquerade as "no
session" and silently skip the whole spec — the failure mode where a suite
goes green while the app is broken. With the redirect signal, no-session skips
honestly and a mounted-but-broken shell FAILS loudly (`waitForShell` asserts
the landmark).
