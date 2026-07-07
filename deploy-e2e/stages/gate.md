# STAGE 6 — GATE: install the CI lane and prove it

Goal: the suite runs without you. Which lane depends on the mode:

## Owned mode → PR gate

1. Render `core/workflows/e2e-pr-gate.yml` → `.github/workflows/e2e.yml`:
   - `{{E2E_DIR}}` → the suite dir (default `e2e`);
   - `{{APP_PATHS}}` → the path filters that must trigger the lane (the
     frontend source globs — from PROBE's findings);
   - the **boot step**: replace the failing placeholder with what actually
     starts the app in CI (dev server via site.config's devServer → delete
     the step; docker compose / seeded DB → script it, then
     `echo "TEST_BASE_URL=…" >> "$GITHUB_ENV"`). If the repo already has a
     local script that boots the full stack, wrap it — a CI lane should be a
     translation of a proven-green local run, not a first-boot guess.
   - Mode A: un-comment the prod-bundle sentinel step and render
     `{{PERSONA_KEY}}`; set `E2E_TEST_AUTH: '1'` on the run step.
   - Mode B: inject the storageState from a repo secret before the run step
     (`echo "$E2E_STORAGE_STATE" > e2e/playwright/.auth/standard.json`).
2. Verify **in CI, not just locally**: open a trivial PR (whitespace in a
   watched path) and watch the lane go green end-to-end; then — worth the two
   minutes — push a deliberate serious violation (remove an aria-label) on the
   same PR and watch it go RED. A gate you've never seen fail is a hope, not
   a gate. Revert, merge or close.

## Blackbox mode → cron audit

1. Render `core/workflows/e2e-cron-audit.yml` → `.github/workflows/e2e-audit.yml`:
   `{{E2E_DIR}}`, `{{TARGET_URL}}` (the live site), and a schedule the
   operator picks (default: weekday mornings).
2. Verify: trigger once via `workflow_dispatch` (`gh workflow run e2e-audit`),
   confirm the run completes and the HTML report artifact downloads and opens.
3. Failure routing: a red scheduled run must reach a human — at minimum GitHub
   default notifications; better, note in the report summary who consumes the
   artifact and when (e.g. "audit red → open an issue on the site's tracker
   with the report attached").

## Non-GitHub CI

v1 renders GitHub workflows only. For another CI, hand the operator the
equivalent job in prose: install pm deps in `{{E2E_DIR}}`, `npx playwright
install --with-deps chromium webkit`, boot/point at the app, `npx playwright
test`, archive `playwright-report/` on failure.

## Done — the deploy summary

Report: mode, lane installed (file path), the proven runs (green PR + red
canary, or the dispatched audit), auth mode, debt count with issue links,
and the one-liner for running locally. The deployment is DONE when the lane
has been seen both passing and failing for the right reasons.
