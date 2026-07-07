# Gate policy — a gate that fails on pedantry dies within a week

The single most important design decision in this kit is **what fails the
build**. Get it wrong in either direction and the suite is worthless: too
strict and the team starts ignoring red; too lax and it catches nothing.

## The policy

1. **Block on `serious` and `critical` axe impacts only.** These are the
   violations that actually lock assistive-technology users out (missing
   accessible names, broken roles, keyboard traps, unlabeled form fields).
   `moderate` and `minor` are attached to the report as annotations — visible,
   never asserted.

2. **The brownfield ratchet.** An existing site will not be violation-free on
   day one. Do NOT weaken the gate to "warn only" — instead, triage the
   baseline run (BASELINE stage) into:
   - **fix now** — cheap wins: aria-labels on icon-only buttons, landmark
     roles, alt text. Most serious violations are minutes each.
   - **tracked debt** — declared in `site.config.ts`, each entry with a
     tracking issue. The gate then blocks any NEW violation from day one
     while the debt is paid down. Debt is still annotated in every report —
     exempted, never hidden.

3. **Rule-level debt is a last resort.** A rule in `a11yRuleDebt` means NO
   regression of that rule is ever caught. It exists for genuinely structural
   cases — the canonical one is `color-contrast` when the site's palette needs
   a design-token decision (see below). Everything else should be node-level.

4. **Node-level debt for framework artifacts.** Exempt only the nodes matching
   a known false positive, so a real violation of the same rule elsewhere
   still fails. Shipped default: Radix UI / React `useId` ids contain colons
   (`aria-controls="radix-:rg:-content"`), which axe flags on the IDREF —
   valid HTML5, resolved fine by assistive tech. The filter drops ONLY
   Radix-id nodes; a hand-written `aria-labelledby="tittle"` typo still blocks.

## The color-contrast caveat

`color-contrast` deserves its own paragraph because it is where every fresh
audit bleeds red, and where naive gating does the most damage:

- Contrast is usually a **design-token decision**, not a per-component bug. If
  the site derives muted text from an alpha channel over varying surfaces, the
  fix is a palette rule (e.g. *"no alpha on visible text — alpha is for
  disabled/hover states and decorative elements only"*), applied once at the
  token layer — not two hundred per-node patches.
- Node-level baselining doesn't work here: tokens are central, so one token
  change moves hundreds of nodes at once — the baseline churns endlessly.
- Practical sequence: gate everything else immediately; put `color-contrast`
  in rule-level debt WITH a tracking issue; fix it at the token layer; then
  remove the debt entry and let the gate hold the line.

On a blackbox target (you don't own the code), expect the same red and accept
that the cron audit REPORTS contrast rather than gates it — the report is the
deliverable there.

## Why axe-core

axe-core is the same engine the commercial accessibility platforms embed. The
paid products add dashboards, monitoring, and manual-audit services on top —
the engine's findings are identical. Automated testing covers roughly half of
WCAG success criteria (no tool proves a site accessible); what this kit buys
is the **regression gate** on the automatable half, on every PR, for free.

## Audit on a settled DOM

axe on a page that is still mounting produces flaky, non-reproducible results.
Every audit call sits behind the shell-ready wait (`waitForShell`, or the
explicit login-CTA wait on public pages) — a deterministic landmark assertion,
never a silently-swallowed `networkidle`. Surfaces with a cold first-load data
fetch get a larger settle budget (`shellReadyTimeout`).
