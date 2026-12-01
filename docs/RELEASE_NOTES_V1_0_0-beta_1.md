# Release Notes — `@kidthales/picotol` v1.0.0-beta.1 (Pre-release)

Second `v1.0.0` pre-release of `@kidthales/picotol`, published to the npm `next` distribution channel. Wave 2 freezes the SemVer `1.x` public CSS and package export contract under [ADR 0002](adr/0002-v1.0-public-contract-freeze.md): purging residual `v0.5`/`v0.6` shims and allowlists, unifying `[data-status]` across status primitives, adding full Shadow DOM `:host(...)` attribute scoping, and exposing `"style"` export conditions plus `@kidthales/picotol/manifest` TypeScript declarations.

> [!NOTE]
> **SemVer 2.0.0 Pre-release (`next` channel)**: This release is published as `1.0.0-beta.1` under `--tag next`. Remaining polish and bundle budget tightening precede `v1.0.0-rc.1` and stable `v1.0.0`.

---

## Highlights

### 1. Shim-Free CSS & Sealed Doc-Lint (`#293`)
- **Legacy Fallback Purge**: Removed residual `v0.5`/`v0.6` custom-property fallback reads in `src/forms.css`, `src/content.css`, and `src/components.css`, leaving only canonical `--pt-*` and `--tol-*` tokens.
- **Fail-Closed Lint & Doc-Lint**: Retired `DEPRECATED_CUSTOM_PROPERTY_ALLOWLIST` from `tools/lint.mjs` so deprecated properties and bare legacy selectors fail closed, and pruned all 14 dead `v0.6.0` entries from `REVERSE_DOC_ALLOWLIST` in `tests/helpers/doc-lint.mjs` while enforcing live `dist/picotol.css` existence for the 9 internal gauge/meter alignment sub-elements.

### 2. Unified `[data-status]` Parity & Shadow DOM `:host(...)` Scoping (`#294`)
- **4-State Status Parity (`ok | info | warning | critical`)**: Unified `[data-status="ok|info|warning|critical"]` across `.pt-callout`, `.pt-dot`, `.pt-progress` (strictly scoped to `progress`, `.pt-progress`, `[role="progressbar"]`, and `.pt-meter` with `info` support and `--pt-status-*-fg` bindings), and `.pt-badge`.
- **Progress Fill Token Consolidation**: Rebound `.pt-progress-ok`, `.pt-progress-warning`, and `.pt-progress-critical` from `--pt-valid`/`--pt-warning`/`--pt-invalid` to `--pt-status-*-fg`, visibly updating `.pt-progress-ok` (`#006644`/`#44BB99` -> `#228833`/`#44AA99`) and `.pt-progress-warning` (`#775500`/`#EEDD88` -> `#662506`/`#DDAA33`) while `.pt-progress-critical` (`#CC3311`/`#EE6677`) remains unchanged; all four status fills maintain WCAG 2.2 SC 1.4.11 non-text contrast ($\ge 3:1$) against the `--pt-progress-bg` (`--pt-surface`) track in light and dark modes.
- **Bare `[role="alert"]` Removal**: Removed bare `[role="alert"]` styling and the shadowed `.pt-warning` duplicate on `.pt-badge` while retaining `.pt-valid`, `.pt-invalid`, and `.pt-warning` modifiers.
- **Shadow DOM Symmetry**: Emitted `:host(...)` equivalents in `src/tokens.css` (`tools/sync-tokens.mjs`), `src/base.css`, and `src/components.css` for `:host([data-theme])`, `:host([data-accent])`, `:host([data-density])`, `:host(.pt-compact)`, `:host(.pt-tight)`, and print resets, with AST extraction support in `tools/lint.mjs`.

### 3. Package `"style"` Conditions, `./manifest` Types & ADR 0002 (`#295`)
- **`"style"` Export Conditions**: Added `"style"` alongside `"default"` on all 8 CSS subpaths in `package.json`, while retaining physical `dist/picotol.layer*.css` files for `1.x` CDN `<link>` stability.
- **Typed `./manifest` Export & 15-Entry Offline Archive**: Exposed `@kidthales/picotol/manifest` (`types/manifest.d.ts` -> `dist/manifest.json`) verified under both `bundler` and `node16` TypeScript resolution (`npm run check:types`), and included `manifest.json` inside `dist/assets/picotol-v1.0.0-beta.1.zip` (`tools/package-assets.mjs`).
- **Contract Freeze (`ADR 0002`)**: Published [ADR 0002](adr/0002-v1.0-public-contract-freeze.md) and updated `README.md` covering `@layer picotol.*`, `--pt-*`, `--tol-*`, `[data-status]`, `:host(...)`, all 12 `package.json` subpath exports, and the Chrome 130+ / Firefox 130+ / Safari 18+ evergreen floor.

---

## Installation

### npm (Public Registry — `next` Channel)

```bash
npm install @kidthales/picotol@1.0.0-beta.1
```

### GitHub Packages (Alternative)

Add the `@kidthales` registry to your `.npmrc`:

```ini
@kidthales:registry=https://npm.pkg.github.com
```

Then install:

```bash
npm install @kidthales/picotol@1.0.0-beta.1
```

### CDN (Drop-In)

```html
<!-- Core bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-beta.1/dist/picotol.core.min.css" integrity="sha384-XHMmZUCDaf/JkhLTYCPa6VR3tdlG77uhZHqThXg+08qihKHaN+V91CC2ylf9gVL5" crossorigin="anonymous">

<!-- Full bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-beta.1/dist/picotol.min.css" integrity="sha384-h9QtwZBGjyxfKirsXUowqpN4Q+PJu0HtFPJYhn7Eaxz/UkcZ7ryu6QbAPJCnkvNQ" crossorigin="anonymous">

<!-- Layered bundle -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@kidthales/picotol@1.0.0-beta.1/dist/picotol.layer.min.css" integrity="sha384-h9QtwZBGjyxfKirsXUowqpN4Q+PJu0HtFPJYhn7Eaxz/UkcZ7ryu6QbAPJCnkvNQ" crossorigin="anonymous">
```

### Standalone Offline Bundle & Checksums

Download `picotol-v1.0.0-beta.1.zip`, `manifest.json`, and `SHA256SUMS.txt` directly from [GitHub Releases](https://github.com/kidthales/picotol/releases/tag/v1.0.0-beta.1).

---

## Attribution & Acknowledgements

- **Dr. Paul Tol**: Qualitative colour schemes, palette constants, and accessibility principles sourced from SRON Netherlands Institute for Space Research technical note *"Colour Schemes"* (SRON/EPS/TN/09-002, 3-Clause BSD, [sronpersonalpages.nl/~pault/](https://sronpersonalpages.nl/~pault/)). See `NOTICE` for full attribution.
- **Lucas Larroche (Lucas Driscoll) / Pico CSS**: Semantic HTML selector patterns and class-light design inspiration under the MIT License.
