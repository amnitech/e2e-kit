# core/ — the portable payload

Everything in this directory travels VERBATIM into the target repo's e2e
directory (default `e2e/`), except the two files noted below. The contract is
the same as the sibling autoteam-kit: **zero core edits per deploy** — every
site-specific value lives in one generated file, `site.config.ts`.

| File | Installed as | Contract |
|------|--------------|----------|
| `package.json` | `e2e/package.json` | verbatim (standalone package — no coupling to the app's deps) |
| `tsconfig.json` | `e2e/tsconfig.json` | verbatim |
| `gitignore` | `e2e/.gitignore` | verbatim (renamed — a literal `.gitignore` here would hide the payload from the kit's own repo) |
| `playwright.config.ts` | `e2e/playwright.config.ts` | verbatim — reads `site.config.ts` |
| `site.config.example.ts` | `e2e/site.config.ts` | **generated** — SCAFFOLD fills it from PROBE + MAP findings |
| `helpers/a11y.ts` | `e2e/helpers/a11y.ts` | verbatim — axe WCAG 2.1 A/AA audit + serious/critical gate |
| `helpers/mobile.ts` | `e2e/helpers/mobile.ts` | verbatim — structural mobile invariants + auth-aware navigation |
| `tests/auth.setup.ts` | `e2e/tests/auth.setup.ts` | verbatim (owned mode only — dropped in blackbox mode) |
| `tests/mobile/*.spec.ts` | `e2e/tests/mobile/…` | verbatim — config-driven: they loop over `site.config` surfaces |
| `workflows/e2e-pr-gate.yml` | `.github/workflows/e2e.yml` | **template** — GATE renders `{{E2E_DIR}}`, `{{APP_PATHS}}`, the boot step (owned mode) |
| `workflows/e2e-cron-audit.yml` | `.github/workflows/e2e-audit.yml` | **template** — GATE renders `{{E2E_DIR}}`, `{{TARGET_URL}}` (blackbox mode) |

Site-specific INTERACTION specs (drawers, bottom nav swap, focus restoration…)
are additive: SCAFFOLD stubs them under `tests/mobile/` from the MAP findings;
they import the same helpers and never modify them.
