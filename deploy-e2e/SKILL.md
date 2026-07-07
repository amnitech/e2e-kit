---
name: deploy-e2e
description: |
  Deploy production-grade mobile e2e + accessibility rigor onto ANY website —
  the pipeline hardened on a production SaaS: real-device mobile projects on
  Chromium AND real WebKit, structural mobile invariants (overflow, iOS 16px
  anti-zoom, touch targets), an axe-core WCAG 2.1 A/AA gate that blocks
  serious/critical regressions without drowning in pedantry, and a CI lane
  (PR gate for repos you own, scheduled audit for sites you don't).

  Six stages: PROBE (mode, stack, auth provider, breakpoint) → MAP (surfaces,
  login/shell signals, personas, interactions) → SCAFFOLD (materialize the
  e2e/ package from the core) → AUTH (env-gated test auth / recorded
  storageState / public-only) → BASELINE (first audit + debt triage, the
  ratchet) → GATE (install + prove the CI lane).

  Use when the user wants to set up / install / bootstrap this e2e+a11y rigor
  on a site or repo ("deploy the e2e kit here", "add the mobile a11y gate to
  this repo", "audit this site with the kit"). NOT for authoring one-off
  Playwright tests in a suite that already exists.
disable-model-invocation: true   # installer — operator-triggered only
argument-hint: "[stage] — omit to run PROBE then MAP"
---

# deploy-e2e

Bootstrap the portable e2e rigor kit onto the site you are pointed at. This
skill is the **installer** for the machinery documented in `core/MANIFEST.md`:
a site-agnostic core (three-engine Playwright project graph, structural mobile
helpers, the gated axe audit, auth-aware navigation, CI workflow templates)
parameterized by a single generated `site.config.ts` — plus the site-specific
pieces (surfaces, signals, auth wiring, interaction specs) that this skill
*discovers and generates* instead of you hand-porting them.

The end state is the same rigor level regardless of the target: the
free-parts stack (Playwright + device descriptors + real WebKit + axe-core)
covers what commercial audit platforms sell — automated WCAG scanning,
cross-engine mobile regression, CI monitoring — with the one thing they
don't sell: a gate wired into YOUR merge flow.

---

## GUARD (must pass before any stage)

- **Owned mode**: `git rev-parse --show-toplevel` must succeed (you are inside
  the target repo). If CI will be installed: `gh auth status` must succeed.
- **Blackbox mode**: the target URL must respond (`curl -sI <url>`); ask the
  operator which repo hosts the audit suite (or `git init` a new one).
- Node.js ≥ 18 available (`node --version`) — Playwright needs it.

If a guard fails, stop with the actionable message — do not fabricate
findings.

**Non-destructive contract**: PROBE and MAP write only
`e2e/.bootstrap/findings.json`. SCAFFOLD is the first stage to write live
files and never clobbers an existing `e2e/` or Playwright config. AUTH
touches app code only in owned mode with the operator's confirmation. GATE
is the only stage that writes `.github/workflows/`.

---

## The six stages

| # | Stage | Purpose | Doc |
|---|-------|---------|-----|
| 1 | **PROBE** | Mode (owned/blackbox), stack, package manager, auth provider, mobile breakpoint, CI provider — evidence-based findings. | `stages/probe.md` |
| 2 | **MAP** | Surfaces (public/protected), the login-CTA + shell-ready signals, personas, Tier-2 interaction inventory. | `stages/map.md` |
| 3 | **SCAFFOLD** | Copy the core → `e2e/`, generate `site.config.ts`, stub interaction specs, install browsers, typecheck + smoke. | `stages/scaffold.md` |
| 4 | **AUTH** | Wire one of three auth modes (env-gated fake + sentinel / recorded storageState / public-only). | `stages/auth.md` |
| 5 | **BASELINE** | First full audit; triage fix-now vs node-debt vs rule-debt (each with a tracking issue); re-run to a green that means something. | `stages/baseline.md` |
| 6 | **GATE** | Render + install the CI lane (PR gate or cron audit); prove it green AND red before calling it live. | `stages/gate.md` |

PROBE and MAP write/extend a single findings file —
**`e2e/.bootstrap/findings.json`** — that the later stages consume.

---

## Routing

1. Run the **GUARD**.
2. Read `stages/probe.md`, execute it end-to-end, present the findings
   summary and its confirm-or-correct GATE.
3. On confirm, read `stages/map.md`, execute, present the surface map GATE.
4. On confirm, read `stages/scaffold.md`, execute, report the smoke result,
   STOP before AUTH.
5. On confirm, read `stages/auth.md`, execute the chosen mode, verify
   protected specs actually run.
6. Read `stages/baseline.md`, execute the triage loop to green.
7. Read `stages/gate.md`, install and PROVE the lane. Present the deploy
   summary.
8. If the user names a stage (`/deploy-e2e probe|map|scaffold|auth|baseline|gate`),
   run just that stage; if its predecessor's outputs are missing, say so and
   run the predecessor first.

## Principles

- **Evidence-based.** Every PROBE/MAP value records its source; ambiguity is
  a loud `notes[]` entry, never a silent default.
- **Honest skips, loud failures.** Protected specs skip on the login-redirect
  signal only; missing chrome FAILS. No `networkidle`, no conditional
  assertions.
- **The gate's meaning is the deliverable.** Debt is declared in
  `site.config.ts` with tracking issues — never by deleting specs or widening
  helpers.
- **Zero core edits per deploy.** If a target seems to need a core change,
  that's a kit bug — fix it in the kit (upstream), not with a local fork.
