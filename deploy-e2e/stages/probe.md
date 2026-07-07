# STAGE 1 — PROBE: read the target before writing anything

Goal: establish the facts the other stages consume. Non-destructive — writes
only `e2e/.bootstrap/findings.json` in the target repo (blackbox mode with no
repo at all: ask the operator where the audit repo should live, `git init` it,
and write there).

## 1. Decide the mode

- **owned** — you are inside the git repo that builds the site's frontend.
- **blackbox** — the operator gave a URL; there is no code to instrument.
  Skip to step 5 (only `base_url`, `surfaces` seeding, and CI provider matter).

If both could apply (repo present but the operator wants to audit a deployed
URL), ask — one sentence, not a menu.

## 2. Detect the frontend stack (owned)

Read — do not guess:

- `package.json` (or the workspace's frontend package): framework
  (`react` / `vue` / `svelte` / `next` / `astro` / …), bundler (`vite` /
  `next` / `webpack`), the `dev` / `preview` script and its port.
- Existing test tooling: `@playwright/test` already present? Cypress? An
  existing `playwright.config.*` means MERGE, not clobber — record its path
  and flag it in the findings notes.
- Package manager (lockfile: npm / pnpm / yarn / bun) — the scaffold and
  workflows must use the right one.

## 3. Detect the auth provider (owned)

`grep` the frontend deps and source for the known SDKs: `@privy-io`,
`@auth0`, `@clerk`, `firebase/auth`, `next-auth`, `@supabase/auth`,
`passport`, session cookies from a same-origin backend. Record:

- `auth.provider` — which one (or `none` / `custom`).
- `auth.third_party_ui` — does login round-trip through a provider-hosted
  UI/popup/OTP? (drives Mode A vs B in the AUTH stage — see
  `reference/auth-modes.md`).

## 4. Detect the mobile system (owned)

- Grep the stylesheets/Tailwind config for the mobile breakpoint
  (`@media (max-width: …)` / `md:` conventions). Record `mobile_breakpoint`
  (default 768 if ambiguous — flag it).
- Note mobile-specific machinery worth testing: drawer/sheet components,
  bottom navigation, `data-*` layout attributes. These seed MAP's Tier-2
  inventory.

## 5. Base URL + CI provider (both modes)

- `base_url`: the dev-server URL (owned) or the live URL (blackbox).
- CI: `.github/workflows/` present → GitHub Actions (v1 renders GitHub
  workflows only; another CI → record it, GATE will explain the manual step).

## 6. Write findings + GATE

Write `e2e/.bootstrap/findings.json`:

```json
{
  "mode": "owned | blackbox",
  "base_url": "http://localhost:3000",
  "package_manager": "npm",
  "framework": "react-vite",
  "dev_server": { "command": "npm run dev -- --port 3000", "url": "http://localhost:3000" },
  "existing_playwright_config": null,
  "auth": { "provider": "…", "third_party_ui": true },
  "mobile_breakpoint": 768,
  "ci": "github-actions",
  "notes": ["anything ambiguous, loudly"]
}
```

Every detected value records its evidence (`file:line`, the package script).
Present a short summary and a **confirm-or-correct GATE** — the operator
validates or fixes the findings before MAP runs. Do not fabricate a value you
could not evidence; write it as `null` + a note instead.
