# e2e-kit

**Deploy production-grade mobile e2e + accessibility rigor onto any website — real WebKit coverage, a WCAG gate that means something, and a CI lane, built entirely from free parts.**

`e2e-kit` is a self-deploying meta-skill for [Claude Code](https://claude.com/claude-code). Point it at a repo you own (or just a URL you don't) and it probes the stack, maps the surfaces users actually live on, scaffolds a config-driven Playwright suite, wires auth, triages the first audit into a meaningful baseline, and installs a CI lane it *proves* — green **and** red — before calling the deployment done.

The end state is the same rigor every time: the pre-launch mobile pass and accessibility gate hardened on a production SaaS, reproduced on the next site in hours instead of weeks.

---

## Free parts, paid-platform coverage

Commercial accessibility/QA platforms sell dashboards on top of the same engine this kit runs directly. What they charge for vs what the free stack covers:

| Capability | Paid audit platforms | **e2e-kit** |
|---|---|---|
| Automated WCAG 2.1 A/AA scanning | ✔ (axe-core under the hood) | ✔ axe-core, same findings |
| Scan cadence | Scheduled crawls | **Every PR** (owned) or cron (blackbox) |
| Regression *gate* wired into your merge flow | ✖ — reports, not gates | ✔ serious/critical violations block the merge |
| Real mobile rendering | Often emulated viewports | ✔ device descriptors (UA, DPR, touch) on Chromium **and real WebKit** |
| iOS-specific defect classes (16px input zoom, WebKit layout divergence) | Rarely | ✔ first-class checks on the engine that exhibits them |
| Structural mobile invariants (overflow, touch targets, viewport meta) | ✖ | ✔ shipped, config-driven, zero authoring |
| Noise policy | Dashboards full of minor findings | Serious/critical gate; moderate/minor annotated, never asserted |
| Cost | $$$/month | Playwright + axe-core + a GitHub runner |

What no automated tool provides — paid or free — is the other half of WCAG that needs human judgment. The kit is honest about that line: it gates the automatable half on every change, which is the half that regresses silently.

## Why not just write Playwright tests?

You can. This kit is the difference between *having Playwright* and *having the discipline*:

- **A three-engine project graph** (desktop Chromium, Pixel 5 mobile Chromium, iPhone 13 **real WebKit**) — the same specs run per engine, so coverage doubles without doubling authoring. Most consumer mobile traffic is iOS, and every iOS browser is WebKit: a Chromium-only "mobile" suite never exercises your primary mobile audience's engine.
- **A gate policy that survives contact with a real team**: fail on serious/critical only, annotate the rest, and a brownfield *ratchet* — pre-existing debt is declared in one reviewable config with tracking issues, and any NEW violation blocks from day one. A gate that fails on pedantry dies within a week; one that hides debt is a lie.
- **Honest skips, loud failures**: protected specs detect "no session" from the login redirect, never from missing chrome — so a broken shell FAILS instead of silently skipping. No `networkidle`, no conditional assertions.
- **Auth that works headlessly** against third-party providers (Privy/Auth0/Clerk-style): an env-gated fake provider pattern with a **prod-bundle sentinel** that fails CI if the test backdoor ever leaks into a real build — plus a recorded-storageState fallback and a public-only blackbox mode.
- **Zero core edits per deploy**: everything site-specific lives in one generated `site.config.ts`; the helpers, specs and config are copied verbatim. If a site needs a core change, that's a kit bug to fix upstream.

## How it works

`/deploy-e2e` runs a six-stage bootstrap:

```
PROBE ──► MAP ──► SCAFFOLD ──► AUTH ──► BASELINE ──► GATE
  │        │         │           │          │           │
 mode     surfaces  copy the    fake/     first audit  install the
 stack    signals   core, gen   recorded  fix-vs-debt  CI lane and
 auth     personas  site.config storage/  triage, the  PROVE it green
 CI       Tier-2    smoke test  public    ratchet      AND red
```

Two deployment modes, one suite:

- **owned** — you control the code: full PR gate, env-gated test auth, the works.
- **blackbox** — you only have a URL: the same mobile + a11y audit runs on a schedule against the live site and ships an HTML report artifact. The floor is still a real deliverable: WCAG findings + cross-engine mobile regression detection for any site on the internet.

## What's in here

```
deploy-e2e/                        # the Claude Code skill (this dir IS the skill)
├── SKILL.md                       # entry point — guard, stage overview, routing
├── stages/                        # probe / map / scaffold / auth / baseline / gate
├── reference/
│   ├── gate-policy.md             # the serious/critical gate + the brownfield ratchet
│   ├── engine-matrix.md           # why real WebKit is non-negotiable for consumer sites
│   ├── auth-modes.md              # env-gated fake + sentinel / storageState / public-only
│   └── structural-checks.md       # the mobile invariants catalog + selector policy
└── core/                          # the portable payload (travels verbatim into e2e/)
    ├── MANIFEST.md                # what's bundled + the zero-edits contract
    ├── playwright.config.ts       # the three-engine project graph
    ├── site.config.example.ts     # the ONE site-specific file (generated per deploy)
    ├── helpers/                   # a11y gate + structural mobile invariants
    ├── tests/                     # config-driven specs (public smoke, protected a11y/structural)
    └── workflows/                 # PR-gate + cron-audit GitHub Actions templates
install.sh                         # symlink the skill into ~/.claude/skills (global) or a repo
```

## Install

```bash
git clone https://github.com/amnitech/e2e-kit && cd e2e-kit

# Global — available in every repo you open with Claude Code:
./install.sh

# Or into a specific repo's project skills:
./install.sh /path/to/target-repo
```

Then, inside the target repo (or an audit repo for a blackbox site): `/deploy-e2e`.

## Requirements

- [Claude Code](https://claude.com/claude-code) CLI
- Node.js ≥ 18 (Playwright)
- `gh` (authenticated) if you want the CI lane installed — GitHub Actions in v1

## Siblings

- [`autoteam-kit`](https://github.com/amnitech/autoteam-kit-public) — the same philosophy applied to autonomous engineering: a self-deploying 24/7 issue→PR loop behind a merge gate. `e2e-kit` makes a strong lane for its gate.

## License

MIT
