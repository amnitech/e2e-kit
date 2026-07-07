# STAGE 3 — SCAFFOLD: materialize the suite (no CI yet)

Goal: a locally-runnable `e2e/` package. First stage that writes live files.
Never clobbers: an existing `e2e/` dir or `playwright.config.*` → stop and
show the conflict; merging into an existing Playwright setup is an operator
decision, not a silent overwrite.

## 1. Copy the core

Copy `core/` → `<repo>/e2e/` per `core/MANIFEST.md`:

- everything verbatim EXCEPT `site.config.example.ts` (generated, step 2),
  `workflows/` (GATE installs those), and `MANIFEST.md` (stays in the kit).
- rename `gitignore` → `.gitignore`.
- blackbox mode: drop `tests/auth.setup.ts`.

## 2. Generate `e2e/site.config.ts`

From `site.config.example.ts` + the findings: mode, baseURL, devServer
(`null` in blackbox), mobileBreakpoint, loginCTA, shellReady, personas,
publicSurfaces, protectedSurfaces. Leave `a11yRuleDebt` EMPTY (BASELINE owns
it) and keep the shipped Radix node-filter only if PROBE found Radix/shadcn
in the deps — otherwise ship an empty `a11yNodeFilters`.

## 3. Stub the Tier-2 interaction specs

One file per MAP `interactions[]` entry under `e2e/tests/mobile/`, named
`<surface>-<kind>.spec.ts`, following `reference/structural-checks.md`:
`beforeEach` = `gotoProtected` + honest skip + `waitForShell`, then assert the
recorded contract. Write REAL assertions from the recorded trigger/contract —
a stub that only navigates is a false green; if the contract is not yet
implementable, write the spec and mark it `test.fixme()` with the reason.

## 4. Install + sanity-check

```bash
cd e2e && <pm> install && npx playwright install chromium webkit
npx tsc --noEmit          # config-driven specs must typecheck against site.config
npx playwright test --list # project graph resolves; specs enumerate
```

Then one smoke: `npx playwright test tests/mobile/public-smoke.spec.ts
--project=mobile` against the dev server (or the live URL in blackbox mode).
Public smoke green (or failing for a REAL reason, e.g. a genuine a11y
violation — that's BASELINE's job, not a scaffold defect) = scaffold done.

## 5. Report + STOP

Summarize what was written (paths), the smoke result, and stop before AUTH —
no CI, no workflow files yet.
