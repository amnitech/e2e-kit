# Structural checks — the mobile invariants catalog

Two tiers: the **generic invariants** (shipped, config-driven, run on every
surface with zero authoring) and the **site-specific interactions** (the MAP
stage inventories them; SCAFFOLD stubs one spec per interaction).

## Tier 1 — generic invariants (shipped in `helpers/mobile.ts`)

| Check | Helper | Defect class it catches |
|-------|--------|-------------------------|
| Device-width viewport meta | `expectDeviceWidthMeta` | Site renders desktop-zoomed-out on phones |
| No horizontal overflow | `expectNoHorizontalOverflow` | Dense tables/cards force sideways scrolling (1px sub-pixel slack tolerated) |
| Inputs ≥16px at mobile width | `expectInputsAntiZoom` | Mobile Safari zooms on field focus — measures REAL visible fields, synthetic stylesheet probe on field-less pages |
| True mobile viewport | `expectMobileViewport` | Spec accidentally running under a desktop project (silent false-green) |
| 44px touch targets | `expectTouchTarget` | Primary CTAs too small to tap reliably (WCAG 2.5.5 / platform HIGs) |
| Shell mounts | `waitForShell` | App layout never mounting on an authed route — asserted landmark, not `networkidle` |

## Tier 2 — site-specific interactions (authored per site, stubbed by SCAFFOLD)

The recurring mobile patterns worth a spec each. For each, assert the
**semantic contract**, not pixels:

- **Desktop rail → bottom nav swap.** At mobile width the desktop sidebar
  should be ABSENT from the DOM (`toHaveCount(0)`), not merely CSS-hidden —
  a hidden rail still traps focus and screen readers. The bottom nav is a
  `navigation` landmark with visible links.
- **Hamburger drawer.** Open via the aria-label (never copy text); assert the
  drawer is a `dialog` role with an accessible name, a backdrop appears, and
  **Escape closes it and restores the pre-open state** (a body attribute or
  the backdrop's absence — whatever the app's contract is).
- **Modal fullscreen takeover.** Mobile modals that keep desktop margins
  produce unusable slivers; assert the modal's bounding box ≈ viewport.
- **Fixed bars vs content.** A fixed bottom nav must not cover the last
  element of scrollable content (assert the content container's bottom
  padding ≥ nav height, or scroll to the last item and assert visibility).
- **Keyboard interplay** (WebKit run): focus a composer input near the bottom
  and assert the focused field stays in the viewport.

## Selector policy (both tiers)

Resilient anchors ONLY, in this order of preference:

1. ARIA role + accessible name (`getByRole('button', { name: /open menu/i })`)
2. Dedicated data attributes (`[data-app-sidebar]`) the team commits to
3. Stable aria-labels

**Never** copy text (breaks on rewording and i18n), CSS utility classes
(break on restyling), or DOM position (breaks on any refactor). A useful side
effect: role+name selectors fail when accessible names disappear — the
selector policy is itself a weak a11y check.

## The skip-honesty rule

Every protected spec skips via the login-redirect signal, never via missing
chrome (see auth-modes.md). When adding Tier-2 specs, keep the rule: the
`beforeEach` calls `gotoProtected` + `test.skip(!authed, …)`, and everything
after it ASSERTS — any "if the element is there, test it" conditional turns a
regression into a silent green.
