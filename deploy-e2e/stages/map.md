# STAGE 2 — MAP: surfaces, signals, personas

Goal: decide WHAT the suite covers. Extends `e2e/.bootstrap/findings.json`.

## 1. Enumerate the surfaces

- **owned**: read the router (React Router routes file, Next `app/`/`pages/`
  tree, …). List every user-facing route; drop pure-redirect and dev-only
  routes.
- **blackbox**: load the URL, collect nav/footer link targets same-origin,
  one level deep. Present the list — the operator prunes.

Classify each as `public` (renders without a session) or `protected`
(redirects to login). Owned: read the route guards. Blackbox: everything
reachable is public by definition.

Keep the protected list to the **5–10 surfaces users actually live on** —
per-surface cost is real (an axe pass per surface per engine). More surfaces
can ratchet in later.

## 2. Pick the two signals

Both come from `reference/auth-modes.md` / the helpers' contracts:

- **`login_cta`** — the role+name of the login page's primary CTA (e.g.
  `button /sign in|continue/i`). This is how the suite detects "bounced to
  login" — verify it by actually loading a protected route unauthenticated.
- **`shell_ready`** — a landmark the app layout renders on EVERY authenticated
  route (typically the `navigation` role of the bottom nav / sidebar). Verify
  it exists on at least two protected surfaces. If nothing qualifies, the
  recommendation is to ADD a stable landmark to the app (one line, and it is
  an a11y improvement in itself) rather than pick a fragile selector.

## 3. Personas (owned mode)

Which distinct access levels exist (standard user, admin, …)? One persona per
distinct protected AREA — an admin page audited under a standard persona
silently skips. Record `personas: ["standard", "admin"]` and which surfaces
need which.

## 4. Inventory the Tier-2 interactions

From PROBE's mobile-machinery notes + a viewport-resized manual pass over the
main surfaces, list the site-specific interactions worth a spec each (see
`reference/structural-checks.md` Tier 2): drawer/backdrop/Escape, rail→bottom
nav swap, fullscreen modals, fixed-bar overlap. For each record: surface,
trigger element (role+name), expected contract.

## 5. Extend findings + GATE

```json
{
  "surfaces": {
    "public": ["/", "/login", "/pricing"],
    "protected": ["/app", "/app/settings"]
  },
  "login_cta": { "role": "button", "name": "sign in|continue" },
  "shell_ready": { "role": "navigation" },
  "personas": ["standard"],
  "interactions": [
    { "surface": "/app", "kind": "drawer", "trigger": "button /open menu/i", "contract": "dialog + backdrop; Escape closes" }
  ]
}
```

Present the map — surfaces table, the two signals with their evidence, the
Tier-2 list — and a **confirm-or-correct GATE** before SCAFFOLD writes
anything.
