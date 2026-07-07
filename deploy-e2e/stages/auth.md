# STAGE 4 — AUTH: get the suite behind the login wall

Goal: protected specs run authenticated instead of skipping. Read
`reference/auth-modes.md` first; then pick with the operator (one question):

- findings say `third_party_ui: true` and the code is ours → recommend **A**.
- we hold credentials but not the code → **B**.
- blackbox / no protected surfaces → **C**, and this stage is a no-op: state
  that, and continue to BASELINE.

## Mode A — env-gated test auth (owned)

The kit side already works (`gotoProtected`, `tests/auth.setup.ts`). The APP
side is a small feature you implement now, in the app's own conventions:

1. **The fake provider, gated at BUILD time.** Behind an explicit flag (e.g.
   `VITE_E2E_TEST_AUTH=1`), alias the auth provider module to a local fake
   that reads `siteConfig.personaKey` / `siteConfig.authKey` from localStorage
   synchronously at boot and reports "authenticated" with the persona's
   profile. Build-time aliasing (bundler `resolve.alias` / conditional import)
   — NOT a runtime `if`, so the fake is absent from normal bundles, which is
   what makes the sentinel (step 3) meaningful.
2. **The backend test principal** (when the app has its own API): a
   token/session mint gated on a server-side secret (e.g. `TEST_AUTH_SECRET`,
   set only in dev/CI), materializing each persona server-side so API calls
   succeed. Refuse to enable it when the environment is production.
3. **The prod-bundle sentinel**: build a NORMAL bundle, grep it for
   `personaKey` — it must be absent. Wire it locally now (one script) and
   un-comment the matching step in the PR-gate workflow at GATE time.

Verify: `E2E_TEST_AUTH=1 npx playwright test --project=setup` (green setup =
storageState written per persona), then one protected spec authenticated,
then the sentinel script (fake absent from a normal build).

## Mode B — recorded storageState

1. `npx playwright codegen --save-storage=playwright/.auth/standard.json <url>`
   — the operator logs in manually, then closes the browser.
2. Repeat per persona. Confirm `playwright/.auth/` is gitignored (shipped).
3. Set the projects to start from the recorded state: in
   `playwright.config.ts` the storageState is already wired behind
   `E2E_TEST_AUTH=1`; for Mode B run with the same flag — the setup project
   will fail (no fake) so EXCLUDE it: document
   `npx playwright test --project=mobile --project=mobile-safari` as the run
   command, or set `E2E_STORAGE_ONLY=1` convention: simplest is to keep the
   flag off and instead set `storageState` per-project directly — make the
   edit in `site.config.ts`-adjacent code ONLY if the operator confirms; note
   it as the one sanctioned config edit in this mode.
4. Record the expiry reality: when the session dies the suite starts
   SKIPPING (honestly, not failing). Add a calendar/cron reminder to
   re-record, and in CI inject the state file from a secret.

## Verify + report

Whatever the mode: run the protected specs once, confirm they RUN (not skip)
in modes A/B, and report which mode is live, what was implemented, and the
re-record cadence if B.
