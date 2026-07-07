# STAGE 5 — BASELINE: first full run + debt triage (the ratchet)

Goal: a green suite whose gate means something. Read
`reference/gate-policy.md` first — this stage IS that policy, applied.

## 1. Full run

```bash
cd e2e && npx playwright test           # all projects; E2E_TEST_AUTH=1 if mode A
npx playwright show-report              # violations are annotations per test
```

Expect red on a first audit. That is the point.

## 2. Triage every serious/critical violation

For each blocking violation, exactly one of:

- **Fix now** (owned mode; the default): aria-labels on icon-only buttons,
  missing landmarks/roles, unlabeled fields, alt text — most are minutes
  each. Fix in the app, re-run, watch the count drop.
- **Node-level debt**: a framework artifact (a known axe false positive on
  generated markup) → add a `{ rule, htmlPattern }` entry to
  `a11yNodeFilters` with a comment naming the artifact.
- **Rule-level debt** (last resort — see the policy doc): structural,
  token-layer work (canonically `color-contrast`) → add to `a11yRuleDebt`
  AND open a tracking issue; put the issue URL in the config comment. In
  blackbox mode rule-level debt is how you acknowledge the site's existing
  state while still catching NEW violation classes.

Never triage by deleting a spec or widening a helper — the gate's meaning is
the deliverable.

## 3. Structural failures

Horizontal overflow, sub-16px inputs, missing viewport meta, broken Tier-2
contracts: these are real mobile defects, not audit noise. Owned mode: fix
them now (they are typically CSS-local). Blackbox: record them in the report
summary — they become the findings you hand the site's owners.

## 4. Re-run to green + capture the baseline

Loop 1–3 until the suite is green with the debt declared. Then:

- commit `site.config.ts` (the debt IS the baseline — reviewable, diffable);
- write a short `e2e/BASELINE.md`: date, per-surface violation counts found,
  what was fixed vs deferred (with issue links), so "the ratchet holds since
  <date>" is auditable later;
- report the summary to the operator: fixed N, debt M (with issues), suite
  green on all three projects.

The contract from here on: the gate blocks any NEW serious/critical
violation; every debt entry has an owner and an exit path.
