# Engine matrix — why three projects, and why real WebKit

The project graph is deliberate; each row exists because it catches a class of
defect the others cannot.

| Project | Device descriptor | Engine | Catches |
|---------|-------------------|--------|---------|
| `chromium` | Desktop Chrome | Chromium | Functional baseline — flows, routing, data |
| `mobile` | Pixel 5 (393×851, DPR 2.6, touch, mobile UA) | Chromium | The site's mobile CSS system actually engaging: breakpoint layouts, drawers, bottom navs, overflow |
| `mobile-safari` | iPhone 13 (390×844, touch) | **real WebKit** | WebKit-family layout/rendering divergences; Mobile-Safari-specific behaviors |

## Why a real device descriptor and not a resized window

A resized desktop window gets you the media query, and nothing else. The
device descriptor sets the true mobile user agent, device pixel ratio, and
touch event model — so UA-conditional code paths, `pointer: coarse` styles,
and touch handlers run as they do on a phone. Several defects (tap targets
that only exist under touch, hover-dependent menus that strand mobile users)
are invisible at a resized desktop viewport.

## Why real WebKit is non-negotiable for consumer sites

Most consumer mobile traffic is iOS, and **every browser on iOS is WebKit**
(Chrome-on-iOS is a WebKit skin). Testing "mobile" on Chromium only means
your primary mobile audience runs an engine you never exercised. Concrete
classes this run catches:

- **The 16px input anti-zoom.** Mobile Safari zooms the page when focusing a
  text field whose font-size is under 16px — the single most common "feels
  broken on iPhone" defect. It is a *Safari behavior*: a Chromium run can only
  proxy the stylesheet rule; the WebKit run exercises the engine that does the
  zooming. (`expectInputsAntiZoom` measures real fields and keeps a synthetic
  probe fallback for field-less pages.)
- Flexbox/grid rounding differences that produce 1-2px horizontal overflow
  only on WebKit.
- `position: fixed` + keyboard/viewport interactions unique to iOS.
- Date/number input renderings that break layouts only in Safari.

## Cost control

The same specs run under both mobile projects — coverage doubles, authoring
cost doesn't. On CI, `npx playwright install --with-deps chromium webkit`
installs exactly the two engines needed (skip firefox). If lane time bites,
run `mobile-safari` on a schedule and keep `mobile` on every PR — but try the
full matrix first; the WebKit run is typically only ~40% extra wall-clock.
