# Release Notes — `@kidthales/picotol` v1.0.0-rc.1 (Release Candidate)

Third `v1.0.0` pre-release and feature-frozen release candidate of `@kidthales/picotol`, published to the npm `next` distribution channel. Wave 3 hardens rendered CSS layout, RTL logical direction, WCAG 2.2 SC 2.5.8 target sizing (`>= 24x24px`), `forced-colors: active` and `@media print` fallbacks, interactive demo accessibility, and `lightningcss` AST test coverage ahead of stable `v1.0.0`.

> [!NOTE]
> **SemVer 2.0.0 Feature-Frozen Release Candidate (`next` channel)**: This release is published as `1.0.0-rc.1` under `--tag next`. No new CSS component families or breaking API changes are planned before stable `v1.0.0`.

---

## Highlights

### 1. CSS, RTL, Target-Size, `forced-colors` & Print Hardening (`#296`)
- **Dropdown & Interactive Target Sizing**: Removed double-padding and duplicate hover backgrounds on `details.pt-dropdown > ul > li > a`, added `width: 100%` on `<button>` items inside dropdowns, enforced `>= 24x24px` interactive target sizing on `.pt-copy-pill`, `.pt-btn-icon.pt-small`, and checkboxes, and removed misleading pointer/press states from static `.pt-chip` elements.
- **RTL & Breadcrumb Mirroring**: Added `:dir(rtl)` positioning and label alignment for `.pt-meter-mark` pins and labels, and added case-insensitive `[aria-label="breadcrumb" i]` RTL separator mirroring in `src/nav.css`.
- **`forced-colors` & `@media print` Resilience**: Hardened `.pt-dot`, `.pt-toast`, and `[data-tooltip]::before` under `@media (forced-colors: active)`, reset `:host` / `:root` / `[data-theme="dark"]` subtrees to `color-scheme: light` in `@media print`, and hid `.pt-toast` in print output.

### 2. Interactive Showcase & Palette Explorer Accessibility (`#297`)
- **RTL Meter & Root Font Prose**: Added an RTL `.pt-meter` showcase to `<section id="rtl" dir="rtl">` in `dist/demo/index.html` and aligned root font-size documentation prose.
- **Demo Toast Timing & ARIA Tablist**: Updated the demo toast auto-dismiss timer to `5000ms` with pointer hover pause/resume (`mouseenter` / `mouseleave`) and `Escape` dismissal (WCAG 2.2 SC 2.2.1 dismissable; non-focusable toast does not pause on keyboard focus), added RTL-aware roving focus (`ArrowLeft` / `ArrowRight`) to the ARIA `tablist`, and gated the demo ticker on `prefers-reduced-motion`.
- **Complete Palette Explorer**: Added `prgn`, `ylorbr`, and `achromatic` stops to the interactive Palette Explorer alongside all 8 qualitative Paul Tol schemes.

### 3. AST Rule Assertions, Opt-In Layout QA & `v1.0.0-rc.1` Freeze (`#298`)
- **Structural `lightningcss` AST Tests**: Added `tests/helpers/css-ast.mjs` and replaced vacuous `.includes()` checks in `tests/components.test.mjs`, `tests/a11y.test.mjs`, and `tests/packaging.test.mjs` with `lightningcss` AST rule assertions.
- **Opt-In Headless Layout QA (`npm run verify:layout`)**: Added zero-dependency `tools/verify-layout.mjs` (excluded from `npm test`, CI, and published package files) to verify `320px` LTR/RTL reflow, `>= 24x24px` target sizes, in-bounds RTL `.pt-meter-mark` labels, Shadow DOM `:host(...)` custom properties, and zero console/CSP errors in local headless Chromium/Edge.
- **Bundle Budgets & Doc Freeze**: Enforced `dist/picotol.min.css <= 44 KB` (`<= 9 KB` gzip / `<= 8 KB` brotli), `dist/picotol.css <= 56 KB`, and `unpackedSize <= 380 KB`, froze `v1.0` documentation, and synchronized `1.0.0-rc.1` manifests and SRI hashes.

### 4. Pre-RC1 Meter Layout, Pairwise Collision QA & Supply-Chain Hardening (`#319`, `#321`)
- **`.pt-meter` Label Block-Margin Reservation & RTL Stagger**: Added zero-specificity `:where(.pt-meter:has(...))` top/bottom block-margin reservation in `src/components.css` for protruding `.pt-meter-label` / `.pt-gauge-label` / `[data-label]` pins, staggered `#rtl`'s `80% Center` `.pt-meter-mark` to `data-placement="bottom"`, and removed obsolete inline `style="margin-top: ..."` showcase workarounds (`#321`).
- **Pairwise Collision Gate**: Extended `tools/verify-layout.mjs` (`npm run verify:layout`) with pairwise bounding-box intersection checks across `.pt-meter-label, .pt-gauge-label, [data-label]` and adjacent card siblings at `1280px` and `320px` (LTR & RTL) (`#321`).
- **AST & Release-Gate Hardening**: Migrated remaining `parseCssBlock` call sites in `tests/components.test.mjs` and `tests/a11y.test.mjs` to `parseLightningAst` (`#320`) and hardened doc-lint, `CITATION.cff`, and release workflow supply-chain checks (`#301`, `#305`, `#307`, `#308`).

---

## Installation

### npm (Public Registry — `next` Channel)

```bash
npm install @kidthales/picotol@1.0.0-rc.1
```

### GitHub Packages (Alternative)

Add the `@kidthales` registry to your `.npmrc`:

```ini
@kidthales:registry=https://npm.pkg.github.com
```

Then install:

```bash
npm install @kidthales/picotol@1.0.0-rc.1
```

### CDN (Drop-In)

```html
<!-- Core bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-rc.1/dist/picotol.core.min.css" integrity="sha384-0BKlutI+mVDWYnIAiGOtkzfmmD3obuPqlYr26qniTCv4bYPjRrzoGToPhSkXxSok" crossorigin="anonymous">

<!-- Full bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-rc.1/dist/picotol.min.css" integrity="sha384-xLUw9J/6+aYK418jRMLDZWaCfI9yiCTxzvAya8JTffznCgYufs4/aedsSmTGwdeF" crossorigin="anonymous">

<!-- Layered bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-rc.1/dist/picotol.layer.min.css" integrity="sha384-xLUw9J/6+aYK418jRMLDZWaCfI9yiCTxzvAya8JTffznCgYufs4/aedsSmTGwdeF" crossorigin="anonymous">
```

### Standalone Offline Bundle & Checksums

Download `picotol-v1.0.0-rc.1.zip`, `manifest.json`, and `SHA256SUMS.txt` directly from [GitHub Releases](https://github.com/kidthales/picotol/releases/tag/v1.0.0-rc.1).

---

## Attribution & Acknowledgements

- **Dr. Paul Tol**: Qualitative colour schemes, palette constants, and accessibility principles sourced from SRON Netherlands Institute for Space Research technical note *"Colour Schemes"* (SRON/EPS/TN/09-002, 3-Clause BSD, [sronpersonalpages.nl/~pault/](https://sronpersonalpages.nl/~pault/)). See `NOTICE` for full attribution.
- **Lucas Larroche (Lucas Driscoll) / Pico CSS**: Semantic HTML selector patterns and class-light design inspiration under the MIT License.
