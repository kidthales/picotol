# Changelog

All notable changes to `@kidthales/picotol` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0-rc.1] - 2026-12-04

Third `v1.0.0` pre-release and feature-frozen release candidate (`@kidthales/picotol@1.0.0-rc.1` on the npm `next` dist-tag), hardening rendered CSS layout, RTL logical direction, WCAG 2.2 SC 2.5.8 target sizing, `forced-colors`/`@media print` fallbacks, interactive demo accessibility, and `lightningcss` AST test assertions. For detailed installation and verification guidance, see [Release Notes v1.0.0-rc.1](docs/RELEASE_NOTES_V1_0_0-rc_1.md).

### Added
- Structural `lightningcss` AST assertion helpers (`tests/helpers/css-ast.mjs`) replacing vacuous `.includes()` checks across `tests/components.test.mjs`, `tests/a11y.test.mjs`, and `tests/packaging.test.mjs` (#298).
- Opt-in zero-dependency headless Chromium/Edge layout QA verifier (`tools/verify-layout.mjs` via `npm run verify:layout`, excluded from `npm test`, CI, and published package files) validating `320px` LTR/RTL reflow, `>= 24x24px` target sizes, RTL `.pt-meter-mark` bounds, pairwise `.pt-meter-label`/`.pt-gauge-label`/`[data-label]` and sibling collision checks at `1280px` and `320px`, Shadow DOM `:host(...)` tokens, and zero console/CSP errors (#298, #321).
- RTL `.pt-meter` showcase, `prgn`/`ylorbr`/`achromatic` Palette Explorer stops, and `5000ms` hover-pausable / `Escape`-dismissable toast + RTL-aware ARIA `tablist` roving focus in `tools/generate-demo.mjs` and `dist/demo/` (#297).
- [Release Notes v1.0.0-rc.1](docs/RELEASE_NOTES_V1_0_0-rc_1.md) and `npm run verify:layout` documentation in `README.md` (#298).

### Changed
- Consolidated remaining `parseCssBlock` call sites in `tests/components.test.mjs` and `tests/a11y.test.mjs` to `parseLightningAst` (#320), and hardened doc-lint badge/SRI checks, `CITATION.cff` whitespace/path-jail checks, and release workflow Gate 0 supply-chain guards (#301, #305, #307, #308).

### Fixed
- Eliminated `details.pt-dropdown > ul > li > a` double-padding/hover duplication, added `width: 100%` for dropdown `<button>` items, enforced `>= 24x24px` target sizing on `.pt-copy-pill`, `.pt-btn-icon.pt-small`, and checkboxes, and fixed `320px` `.pt-copy-pill` reflow while removing misleading pointer/press styles on static `.pt-chip` elements (#296, #298).
- Added `:dir(rtl)` positioning and label alignment for `.pt-meter-mark` and case-insensitive `[aria-label="breadcrumb" i]` RTL separator mirroring (#296).
- Hardened `.pt-dot`, `.pt-toast`, and `[data-tooltip]::before` under `@media (forced-colors: active)`, reset `[data-theme="dark"]` subtrees to `color-scheme: light` in `@media print` (avoiding duplicated token hex overrides), and hid `.pt-toast` when printing (#296).
- Reserved top/bottom block margins on `:where(.pt-meter:has(...))` for protruding `.pt-meter-label` / `.pt-gauge-label` / `[data-label]` pins in `src/components.css`, staggered `#rtl`'s `80% Center` `.pt-meter-mark` pin to `data-placement="bottom"`, and removed obsolete inline `style="margin-top: ..."` showcase workarounds in `tools/generate-demo.mjs` (#321).

## [1.0.0-beta.1] - 2026-12-01

Second `v1.0.0` pre-release wave (`@kidthales/picotol@1.0.0-beta.1` on the npm `next` dist-tag), freezing the SemVer `1.x` public CSS contract, Shadow DOM `:host(...)` parity, `[data-status]` primitives, and `package.json` subpath exports per [ADR 0002](docs/adr/0002-v1.0-public-contract-freeze.md). For detailed installation and verification guidance, see [Release Notes v1.0.0-beta.1](docs/RELEASE_NOTES_V1_0_0-beta_1.md).

### Added
- Unified `[data-status="ok|info|warning|critical"]` attribute parity across `.pt-callout`, `.pt-dot`, `.pt-progress` (strictly scoped to `progress`, `.pt-progress`, `[role="progressbar"]`, and `.pt-meter` with `info` support and `--pt-status-*-fg` bindings), and `.pt-badge` (#294).
- Shadow DOM `:host(...)` selector parity across `src/tokens.css` (`tools/sync-tokens.mjs`), `src/base.css`, and `src/components.css` for `:host([data-theme])`, `:host([data-accent])`, `:host([data-density])`, `:host(.pt-compact)`, `:host(.pt-tight)`, and print resets (#294).
- `"style"` export conditions alongside `"default"` across all 8 CSS subpaths in `package.json` (while preserving physical `dist/picotol.layer*.css` files for `1.x` CDN stability) (#295).
- Subpath export `"./manifest"` (`{ "types": "./types/manifest.d.ts", "default": "./dist/manifest.json" }`) with TypeScript declarations in `types/manifest.d.ts`, `bundler` + `node16` smoke tests in `tests/fixtures/tsc/smoke.ts`, and `manifest.json` bundled inside `dist/assets/picotol-v1.0.0-beta.1.zip` via `tools/package-assets.mjs` (#295).
- Architectural Decision Record [ADR 0002](docs/adr/0002-v1.0-public-contract-freeze.md) documenting the frozen SemVer `1.x` public contract (`@layer picotol.*`, `--pt-*`, `--tol-*`, `[data-status]`, `:host(...)`, 12 package exports, and Chrome 130 / Firefox 130 / Safari 18 browser floor) (#295).

### Changed
- Consolidated `.pt-progress-ok`, `.pt-progress-warning`, and `.pt-progress-critical` fill bindings from `--pt-valid`/`--pt-warning`/`--pt-invalid` to `--pt-status-*-fg`, visibly updating `.pt-progress-ok` (`#006644`/`#44BB99` -> `#228833`/`#44AA99`) and `.pt-progress-warning` (`#775500`/`#EEDD88` -> `#662506`/`#DDAA33`) while keeping `.pt-progress-critical` (`#CC3311`/`#EE6677`) unchanged; all four status fills (`ok`, `info`, `warning`, `critical`) satisfy WCAG 2.2 SC 1.4.11 non-text contrast ($\ge 3:1$) against `--pt-progress-bg` (`--pt-surface`) in light and dark modes (#294).
- Updated `extractClassesFromAst` in `tools/lint.mjs` to extract classes inside `:host(...)` and `::slotted(...)`, and verified `[data-status]` and Shadow DOM `:host(...)` parity in `tests/a11y.test.mjs` and `tests/components.test.mjs` (#294).
- Updated `README.md` with `"style"` bundler resolution, `@kidthales/picotol/manifest` usage, Shadow DOM `:host(...)` scoping, unified `[data-status]` primitives, and pinned `1.0.0-beta.1` CDN/SRI/release links (#295).

### Removed
- Permanently purged residual `v0.5`/`v0.6` custom-property fallbacks in `src/forms.css`, `src/content.css`, and `src/components.css`, retired `DEPRECATED_CUSTOM_PROPERTY_ALLOWLIST` from `tools/lint.mjs` (failing closed on deprecated properties and bare legacy selectors), and pruned all 14 dead `v0.6.0` selectors from `REVERSE_DOC_ALLOWLIST` in `tests/helpers/doc-lint.mjs` with existence validation in `tests/doc-lint.test.mjs` (#293).
- Banned legacy `[data-status="valid"]`, `[data-status="invalid"]`, `.pt-pulse`, and bare `.pulse` selectors in `tools/lint.mjs` (`lintDeprecatedSelectors`) alongside existing deprecated status/dot aliases (#293).
- Removed bare `[role="alert"]` styling and the duplicate `.pt-warning` rule on `.pt-badge` while preserving `.pt-valid`, `.pt-invalid`, and `.pt-warning` modifiers (#294).

## [1.0.0-alpha.1] - 2026-11-15

Inaugural `v1.0.0` pre-release wave (`@kidthales/picotol@1.0.0-alpha.1` on the npm `next` dist-tag). Introduces deterministic release version synchronization (`npm run sync:version`), 5-manifest SemVer and SRI parity linting, 10-artifact Sigstore build provenance attestations, pre-release npm/GitHub Packages `--tag next` routing, Seldon Schema v2 local CI parity, and updated SRON primary attribution URLs while preserving the `v0.7.0` CSS token (`--pt-color`) and component (`.pt-app`, `.pt-card`, `.pt-callout`, `.pt-badge`) surface unchanged. For detailed installation and verification guidance, see [Release Notes v1.0.0-alpha.1](docs/RELEASE_NOTES_V1_0_0-alpha_1.md).

### Added
- Deterministic `npm run sync:version -- <semver> [--date YYYY-MM-DD]` CLI (`tools/sync-version.mjs`) synchronizing `package.json`, `package-lock.json`, `CITATION.cff`, `dist/` (via `npm run generate`), and `README.md` pinned CDN URLs, SHA-384 SRI hashes, GitHub release download URLs, and APA version metadata (#290).
- 5-manifest SemVer parity, single-archive `dist/assets/picotol-v<version>.zip` invariant, `dist/SHA256SUMS.txt` disk digest verification, and `README.md` SRI/release/APA parity gates in `tools/lint.mjs` (#290).
- Stale SRON URL and broken `README.md` badge target regression guards in `tests/doc-lint.test.mjs` and `tests/helpers/doc-lint.mjs` (#292).
- `actions/attest@v4` build provenance attestation across all 10 generated release artifacts (`dist/picotol*.css`, `dist/manifest.json`, `dist/sri.json`, `dist/SHA256SUMS.txt`, and `dist/assets/picotol-v*.zip`) in `.github/workflows/release.yml` (#261, #291).

### Changed
- Routed SemVer pre-releases (`*-*`) to `--tag next` (and stable releases to `--tag latest`), added `refs/tags/${TAG}^{commit}` HEAD verification in `.github/workflows/release.yml`, and widened `.github/workflows/ci.yml` `pull_request` branch triggers to `[main, 'src-*/epic/**']` (#291).
- Migrated `scripts/ci-local.ps1` to the Seldon Schema v2 `Gate Summary` contract with `-Gate0Only` / `-WorkflowsPath` modes, and enforced workflow `timeout-minutes` bounds and `with.script` expression inspection in `tools/check-workflows.mjs` (#261, #281, #282).
- Updated `tools/package-assets.mjs` to purge stale `picotol-v*.zip` archives before packaging with path-jail and symlink guards (#290).
- Updated relocated SRON attribution URLs to Paul Tol's canonical primary source (`https://sronpersonalpages.nl/~pault/`) across `NOTICE`, `CITATION.cff`, and `README.md`, and verified zero upstream palette drift against `kidthales/tol-palettes` (#292).

### Fixed
- Fixed the broken WCAG 2.2 badge link target in `README.md` (`tests/a11y.test.mjs`) (#292).

## [0.7.0] - 2026-11-06

Ninth public open-source pre-release of `@kidthales/picotol`. Major breaking API consolidation release completing the v0.6 transition by removing `@layer picotol.legacy`, bare semantic selectors, legacy unprefixed class aliases, deprecated status dot primitives/vocabulary aliases, and legacy `--marker-pos` property reads (#275). Refactors demo presentation to reframe standalone bundle metrics (#273) and refines documentation copy to tone down repetitive brand references (#274). For detailed narrative and migration guidance, see [Release Notes v0.7.0](docs/RELEASE_NOTES_V0_7_0.md).

### Breaking Changes
- **Removal of `@layer picotol.legacy`**: Completely removed `@layer picotol.legacy` and deprecated bare semantic selectors (`aside:not(...)`, `[role="alert"]`, `[role="status"]`) from all source and distribution bundles. Cascade layer preamble is now `@layer picotol.tokens, picotol.reset, picotol.base, picotol.components, picotol.utilities;` (#275).
- **Removal of Unprefixed Class Aliases**: Removed all legacy unprefixed class aliases (`.card`, `.grid`, `.flex`, `.button`, `.btn`, `.sheet`, `.dialog`, `.primary`, `.secondary`, `.contrast`, `.outline`, `.small`, `.sm`, `.striped`, `.solid`, `.swatch`, `.nowrap`, `.end`, `.fill`, `.show`, `.sr-only`, `.visually-hidden`, `.skip-to-content`, `.overflow-auto`, `.table-container`, etc.) across all stylesheets. All public classes are now strictly canonical and prefixed with `pt-` (#275).
- **Removal of Deprecated Status and Dot Aliases**: Removed legacy status dot primitives and vocabulary aliases: `.status-dot`, `.pt-status-dot*`, `.pulse`, `.pt-callout-success`, `.pt-callout-danger`, `.pt-progress-success`, `.pt-progress-danger`, `.pt-dot--success`, `.pt-dot--danger`, and bare status classes (`.ok`, `.info`, `.warning`, `.critical`, `.success`, `.danger`, `.valid`, `.invalid`) in favor of canonical `.pt-dot`, `.pt-dot--pulse` (with `@keyframes pt-pulse`), `.pt-progress-ok`, `.pt-progress-critical`, and canonical status vocabulary `ok | info | warning | critical` (#275).
- **Removal of Deprecated `--marker-pos` Fallback**: Removed legacy `--marker-pos` custom property fallback read in `src/components.css` and removed from `DEPRECATED_CUSTOM_PROPERTY_ALLOWLIST` in favor of canonical `--pt-marker-pos` (#275).

### Changed
- Refactored demo presentation (`dist/demo/index.html` and `tools/generate-demo.mjs`) to retire upstream bundle comparison metrics and reframe showcase cards around standalone tier metrics (#273).
- Refined documentation copy across `README.md`, demo pages, and package descriptions to tone down repetitive brand references while preserving rigorous attribution (#274).

## [0.6.0] - 2026-11-05

Eighth public open-source pre-release of `@kidthales/picotol`. Major breaking API consolidation milestone introducing namespaced cascade layers (`@layer picotol.*`), canonical `pt-*` class prefixing, four-state status vocabulary (`ok | info | warning | critical`), opt-in flex column body layout (`body.pt-app`), and removal of deprecated derived density tokens. For detailed narrative and migration guidance, see [Release Notes v0.6.0](docs/RELEASE_NOTES_V0_6_0.md) and [v0.6 Migration Guide](docs/migrate-0.6.md).

### Breaking Changes
- **Cascade Layer Names**: Renamed all internal cascade layers to `@layer picotol.legacy, picotol.tokens, picotol.reset, picotol.base, picotol.components, picotol.utilities` across all distribution bundles (`dist/picotol.css`, `dist/picotol.core.css`, `dist/picotol.layer.css`) per ADR 0001, eliminating layer name collisions with consumer frameworks such as Tailwind CSS (#206, #210).
- **Bare Semantic Selectors Deprecated**: Quarantined bare `aside:not(nav *)`, `[role="alert"]`, and `[role="status"]` inside low-precedence `@layer picotol.legacy` marked with `@deprecated`. Component styles now require explicit classes `.pt-callout`, `.pt-badge`, or `.pt-indicator` (#207, #210).
- **Status Vocabulary Consolidation**: Unified status vocabulary across tokens, attributes, and classes on canonical four-state model `ok | info | warning | critical`. Deprecated `.success`/`.danger`, `.pt-status-dot*`, and ad-hoc `backlog`/`no-status` in favor of `.pt-dot--*`, `[data-status="ok|critical"]`, and `.pt-callout-ok`/`.pt-callout-critical` (#208, #210, #227).
- **Generic Class Prefixing**: Prefixed generic component classes (`.pt-badge`, `.pt-callout`, `.pt-progress`, `.pt-dot`, `.pt-meter`) and renamed gauge marker custom property hook to `--pt-marker-pos` (#214, #210).
- **Opt-In Body Flex Column**: Bare `body` now defaults to standard CSS block flow (`margin: 0`). Full-viewport sticky-footer layout is now opt-in via `<body class="pt-app">` (#215, #210).
- **Derived Density Aliases Removed**: Removed deprecated derived `:root` tokens (`--pt-form-element-spacing-vertical`, `--pt-form-element-spacing-horizontal`, `--pt-btn-padding-block`) in favor of direct base-token scaling and late-bound fallback chains (#209, #210).

### Added
- Architectural Decision Record `docs/adr/0001-v0.6-api-consolidation.md` establishing single-bundle layer encapsulation and breaking change rationale (#205, #210).
- Comprehensive v0.6 Migration Guide `docs/migrate-0.6.md` with 1:1 before/after syntax migrations and deprecation timelines (#205, #210, #227).
- Reverse doc-lint audit in `tools/lint.mjs` and `tests/doc-lint.test.mjs` verifying complete documentation coverage for all public selectors (#227).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.6.0.zip` with deterministic entry timestamps via `SOURCE_DATE_EPOCH` (#210).

### Changed
- Rebuilt distribution stylesheets, manifests, and demo to reflect namespaced layers and opt-in `<body class="pt-app">` (#210, #227).
- Updated documentation and test suites to assert absence of bare `body` flex layouts, absence of legacy `:root` density tokens, and conformance with namespaced layer taxonomy (#210, #227).

## [0.5.1] - 2026-11-03

Seventh public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.5.1](docs/RELEASE_NOTES_V0_5_1.md).

### Added
- Added `TolSchemeKind` (`'qualitative' | 'diverging' | 'sequential'`), `TolSchemeId`, and backward-compatible aliases `TolPaletteData` and `TolQualitativeSchemeId` to `@kidthales/picotol/palette-data` declarations (#219).
- Documented Dr. Paul Tol's SRON/EPS/TN/09-002 guidance on cross-scheme mixing and explained the WCAG 2.2 AA monotonic lightness progression justifying cross-scheme accent ladder composition in `README.md` (#219).
- Added accessible high-contrast fallback borders under `forced-colors: active` for status badges, tags, and inputs; visually silenced breadcrumb navigation separators from assistive technology (`aria-hidden="true"`); and respected `prefers-reduced-motion` on indeterminate progress and loading spinners (#221).
- Shipped raw unminified CSS bundles (`dist/picotol.css`, `dist/picotol.core.css`, `dist/picotol.layer.css`) alongside minified stylesheets and included `LICENSE` and `NOTICE` in release assets and offline bundles (#197).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.5.1.zip` with deterministic entry timestamps via `SOURCE_DATE_EPOCH` and git commit fallback (#211).

### Changed
- Standardized status callout and badge text to the high-contrast body foreground token (`--pt-color`), reserving Paul Tol hues exclusively for non-text signals (borders, dots, and icons via `--pt-icon-color`) for full WCAG 2.2 AA text contrast compliance, and added foreground outline/shadow (`box-shadow: 0 0 0 1px var(--pt-color)`) on the switch thumb (`[role="switch"]::before`) for $\ge 3:1$ boundary contrast against the track in light and dark modes (#202).
- Standardized toast activation on the `.show` class (`visibility: visible; transition-delay: 0s;`) and documented live-region (`role="status"`, `role="alert"`, `aria-live`) and `aria-hidden` state pairing (#220).
- Made pure CSS tooltips (`[data-tooltip]`) hoverable (partial WCAG 2.1 SC 1.4.13: *Hoverable* & *Persistent*) with `pointer-events: auto` on `::before` and a centered `min(16rem, 80vw)` by `0.375rem` `::after` hover bridge spanning the trigger-to-bubble overhang and gap, and documented `aria-describedby` pairing, pure-CSS `Escape` dismissal limits, unsupported host `::before`/`::after` collisions, hit-testing/clipping caveats, and the Nov 2026 `interestfor` evaluation (#220).
- Removed the duplicate nested `.pt-meter:has(...)` `overflow: visible` rule (already covered by `:where(.pt-meter, .pt-progress):has(...)`) and the no-op `justify-content: center` declaration on `display: block` `.segmented-fill > *` items (#220).
- Transitioned physical layout properties to logical properties (`margin-inline`, `padding-inline`, `inset-inline-start/end`, `border-inline`) across all components for full bidirectional (RTL) layout support, enforced by static AST linting, while preserving the bundle ceiling (#217).
- Narrowed root and subpath TypeScript type definitions (`types/index.d.ts`) to exact JSON schema exports with automated dual-tsconfig smoke testing in CI (#204).
- Restructured monolithic test suite by domain (`tokens`, `components`, `a11y`, `packaging`, `tools`) with shared cached fixtures and closed static CSS property coverage gaps (#224).
- Refactored test assertions and CI tooling to be version-agnostic and side-effect-free, unblocking release version bumps (#223).
- Hardened test suite against vacuous disjunction assertions, added token-driven contrast checks, and expanded coverage for build tools, path-jail security bounds, and documentation linting (#199).
- Updated `README.md` documentation, canonical demo URL, pinned CDN examples with Subresource Integrity (SRI) hashes, browser support matrix, and APA citation version (`0.5.1`) (#225).
- Rewrote repository governance documentation (`SECURITY.md` and `CONTRIBUTING.md`) with explicit Coordinated Vulnerability Disclosure (CVD) timelines and security contact (#226).

### Deprecated
- Deprecated derived :root density tokens (`--pt-form-element-spacing-vertical`, `--pt-form-element-spacing-horizontal`, `--pt-btn-padding-block`) in favor of scoped base-token overrides; retained as compatibility aliases marked `/* @deprecated: removed in v0.6.0 */` (#203).
- Deprecated `.toast[aria-hidden="false"]` as a standalone toast activation selector in favor of `.toast.show`; retained as a compatibility alias scheduled for removal in v0.7.0 (#220).

### Fixed
- Fixed demo accessibility defects by providing accessible names to all five unlabeled inputs, removing the invalid `role="menu"` on `<details>`, adding `aria-hidden="true"` to decorative SVGs, replacing inline event handlers with an external CSP-safe script (`demo.js`) working under `script-src 'self'`, and extending `lint.mjs` §6 to enforce these invariants (#222).
- Corrected scheme kind declarations and type scoping in `@kidthales/picotol/palette-data` to accurately reflect the 10 bundled Paul Tol schemes (8 qualitative, 1 diverging `prgn`, 1 sequential `ylorbr`) without breaking legacy consumers (#219).
- Scoped `[hidden]` with `:not([hidden="until-found" i])` to preserve search-in-page `until-found` reveal styling, and scoped `fieldset[disabled]` to direct non-legend children (`fieldset[disabled] > :not(legend)`) and exempt nested `fieldset[disabled] *` controls from `[disabled]` to prevent double-compounding opacity and preserve interactive legend toggles (#218).
- Replaced hard-coded z-index values (98, 99, 100, 999, 9999) with `--pt-z-*` design tokens (`--pt-z-backdrop`, `--pt-z-tooltip`, `--pt-z-dropdown`, `--pt-z-modal`, `--pt-z-toast`, `--pt-z-skip-link`), decoupling toast (`9990`) and skip-link (`10000`) z-indices (#218).
- Excluded slide-over sheet drawers explicitly from dialog modal constraints (`:where(dialog:not(.sheet, .sheet-right, .sheet-left))` and `&:where(:not(.sheet, .sheet-right, .sheet-left)):has(> article)`) to eliminate source order reliance and preserve base specificity, transitioned `dialog > article` to dynamic viewport units (`90dvh`), styled `[role="switch"][aria-checked="true"]` across standard and forced-colors modes with `padding: 0` reset for `<button role="switch">`, guarded `[data-tooltip]` against `aria-busy="true"`, deduplicated the tight density selector, and normalized section numbering in `components.css` (#218).
- Late-bound button and form control density tokens through fallback chains (`var(--pt-btn-padding-block, var(--pt-form-y))`, `var(--pt-form-element-spacing-vertical, var(--pt-form-y))`, `var(--pt-form-element-spacing-horizontal, var(--pt-form-x))`) so `.small`/`.sm` and nested `[data-density="compact"]` successfully shrink vertical padding, enforced via AST static cascade linter (#203).
- Fixed density-safe helper text offset to prevent vertical collisions and ensured compact form control typography scales without double-compounding font size (#216).
- Hid inactive `.toast` elements from the accessibility tree and sequential focus navigation with `visibility: hidden` (delayed via `visibility 0s linear 0.2s` until opacity fade-out completes) (#220).
- Established deterministic token generation pipeline with sorted keys, automated snapshot synchronization, and closed lint purity holes (#201).
- Enhanced build tool precision with dead token detection, shared sRGB/luminance color utilities, and YAML AST gate validation in workflow audits (#213).

### Security
- Remediated zizmor code scanning alerts across GitHub Actions workflows, mitigating cache-poisoning risks on setup-node, adding Dependabot cooldown periods, and fixing repository reference scoping (#253).
- Hardened GitHub Actions release and pages deployment workflows with tag-to-package-version assertion gates, eliminated script injection vulnerabilities in workflow steps, and enforced least-privilege permissions (#198).
- Improved CI workflow hygiene by eliminating duplicate notification hooks, scoping run conditions, tightening checkout regexes, and enforcing OIDC provenance hygiene (#212).

## [0.5.0] - 2026-10-30

Sixth public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.5.0](docs/RELEASE_NOTES_V0_5_0.md).

### Added
- Native zero-JS floating popover primitive (`<details class="pt-popover">` and *.pt-popover__surface*) with alignment modifiers (*.pt-popover--align-end*, *.pt-popover--align-center*, *.pt-popover--top*) and elevation styling (#175).
- Tokenized status dot primitive (`.pt-dot`, *.pt-dot--sm*) with 8px and 6px dimensions, Paul Tol semantic state bindings, and pulsing modifier (`.pt-dot--pulse`) (#173).
- Meter boundary marker pin clamping (*--pin-left*, *--pin-right*) to track `border-radius`, preventing corner overhang at extreme values (#172).
- Dual-mode meter marker markup compatibility supporting both flat *.pt-meter > .pt-meter__marker* and nested *.pt-meter__track > .pt-meter__marker* anatomy (#183).
- Tabular numerics badge modifier (`.pt-badge--numeric`) with jitter-free alignment and right-alignment utility (`.pt-tabular--align-end`) (#174, #190).
- Compact density margin resets cascading `[data-density="compact"]` and `[data-density="tight"]` into block margins of sections, articles, and rules in flex/grid layouts (#176).
- Single-source-of-truth CI verification pipeline (`scripts/ci-local.ps1 -CI`) (#185).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.5.0.zip`.

### Changed
- Calibrated dark mode selection contrast and adjusted demo meter label clearances (#188).
- Updated `README.md` documentation, CDN and vendoring URLs, and APA citation version (`0.5.0`) (#192).

### Errata
- Retracted documentation claims for phantom APIs not implemented in `src/` (#200):
  - Retracted popover surface class and modifiers: *.pt-popover__surface*, *.pt-popover--align-end*, *.pt-popover--align-center*, *.pt-popover--top*, and *--pt-popover-shadow* (actual implementation uses `.pt-popover > :not(summary)` / `.pt-popover-content`, with `.pt-popover--start` and `.pt-popover--end`).
  - Retracted status dot micro-size modifier: *.pt-dot--sm* (standard `.pt-dot` is 8px).
  - Retracted boundary marker clamp custom properties: *--pin-left* and *--pin-right* (handled via native CSS `clamp()`).
  - Retracted meter BEM selectors: *.pt-meter__marker* and *.pt-meter__track* (actual selectors are `.pt-meter-mark`, `.pt-meter-range`, `.pt-meter-fill`).
  - Retracted neutral status triad: *--pt-status-neutral-bg*, *--pt-status-neutral-fg*, *--pt-status-neutral-border* (only *ok*, *warning*, *critical*, and *info* status triads are defined).
  - Retracted font custom properties: *--pt-font-emoji* and optical sizing (*font-optical-sizing*).
  - Retracted segmented control BEM selectors: *.segmented-control--fill* and *.segmented-item* (actual classes are `.segmented-fill` and `.segmented-equal`).
  - Retracted slide-over drawer placement attribute and blur: *sheet [data-placement]* and *backdrop blur* (actual classes are `.sheet`, `.sheet-right`, and `.sheet-left`).
  - Retracted meter z-index custom properties: *--pt-meter-z-track*, *--pt-meter-z-range*, *--pt-meter-z-fill*, *--pt-meter-z-marker*, *--pt-meter-z-label*, *--pt-meter-z-pin* (actual tokens are `--pt-meter-range-z`, `--pt-meter-fill-z`, `--pt-meter-mark-z`).
  - Retracted historical pin selector: *.pt-meter-pin* (canonical container is `.pt-meter-mark`).
  - Retracted tight gap custom property: *--pt-gap-tight*.

## [0.4.1] - 2026-10-29

Fifth public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.4.1](docs/RELEASE_NOTES_V0_4_1.md).

### Added
- Automated bundle size and compression budget auditor (`tools/check-budgets.mjs` / `npm run check:budgets`) enforcing raw, minified, gzip (level 9), and brotli (quality 11) byte ceilings across all 6 CSS distribution bundles (#167).
- Automated `README.md` budget synchronization checks and `$GITHUB_STEP_SUMMARY` Markdown table reporting in CI (#167).
- Gate 4 (`npm run check:budgets` in `npm test`) in `scripts/ci-local.ps1` and `.github/workflows/ci.yml` for 4-gate local and remote CI parity (#167).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.4.1.zip`.

### Changed
- Updated `README.md` bundle size badge (`<= 38 KB min | <= 9 KB gzip`), Two-Tier Bundle Architecture size ceilings, and v0.4.1 release vendoring/CDN documentation (#167, #169).

## [0.4.0] - 2026-10-29

Fourth public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.4.0](docs/RELEASE_NOTES_V0_4_0.md).

### Added
- Configurable typography floor (`--pt-font-size-floor`, defaulting to `12px`) protecting readability across micro-scale elements (`.pt-indicator`, `.pt-badge`, `[data-density="tight"]`, `.pt-tight`) under extreme viewport downscaling (#152).
- Formal nested `@layer` taxonomy (`@layer picotol.tokens, picotol.reset, picotol.base, picotol.components, picotol.utilities;`) declared upfront in `picotol.layer.css`, empowering downstream consumers to target individual sublayers without selector specificity wars (#153).
- Boundary-aligned meter marker modifiers (`.pt-meter-mark--start`, `.pt-meter-mark--end`, `data-align="start|end"`) eliminating label clipping and container overflow at track extremes (`0%` and `100%`) (#154).
- Tabular numerics alignment (`font-variant-numeric: tabular-nums`) applied natively to status badges (`.pt-badge`), indicators (`.pt-indicator`), and numeric modifiers (`.pt-badge--numeric`, `.pt-indicator--numeric`, `.pt-tabular`), preventing layout jitter during real-time telemetry streaming (#155).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.4.0.zip`.

### Changed
- Light-mode semantic status triads (`--pt-status-ok-*`, `--pt-status-warning-*`, `--pt-status-critical-*`, `--pt-status-info-*`) calibrated and certified against WCAG 2.2 AAA contrast ratios ($\ge 7:1$) and color-blind greyscale luminance separation (#156).

### Fixed
- Established block formatting context (`min-width: 0`) on equal-fill segmented items (*.segmented-control--fill > .segmented-item*, `.segmented-fill > *`), restoring single-line text truncation and CSS ellipsis behavior in narrow containers (#163).

## [0.3.0] - 2026-10-29

Third public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.3.0](docs/RELEASE_NOTES_V0_3_0.md).

### Added
- Tokenized z-index stacking layers for meter sub-primitives (*--pt-meter-z-track*, *--pt-meter-z-range*, *--pt-meter-z-fill*, *--pt-meter-z-marker*, *--pt-meter-z-label*, *--pt-meter-z-pin*) preventing visual clipping and collision across overlapping meter elements (#138).
- Native status badge (`.pt-badge`) and indicator (`.pt-indicator`) component primitives with accessible high-contrast outlines and direct binding to semantic status triads (`ok`, `warning`, `critical`, `info`, `neutral`) (#139).
- Structured machine-readable release manifest (`dist/manifest.json`) recording package metadata, schema URI, artifact checksums (`sha256`), and file size bytes during release builds (#140).
- Recommended downstream CSS `@layer` cascade ordering guide (`@layer reset, picotol, theme, app;`) documented in README (#141).
- Ultra-compact density modifier (`[data-density="tight"]`, `.pt-tight`) providing a 50% tighter vertical footprint for high-density IDE panels, embedded toolbars, and micro-dashboards (#142).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.3.0.zip`.

## [0.2.0] - 2026-10-28

Second public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architectural overview, see [Release Notes v0.2.0](docs/RELEASE_NOTES_V0_2_0.md).

### Added
- Meter pin label positioning (`.pt-meter-label`, `[data-label]`) automatically aligned to threshold markers via `--pt-marker-pos` (#124).
- Multi-marker range band primitive (`.pt-meter-range`) supporting declarative shading via `--pt-range-start`, `--pt-range-end`, and semantic variants (`ok`, `warning`, `critical`) (#124).
- Comprehensive compact density cascade (`[data-density="compact"]`, `.pt-compact`) into form controls, buttons, table cells (`th, td`), pills, chips, and grid/flex container gaps (`--pt-gap-compact`) (#125).
- Semantic status token triads (`--pt-status-*-bg`, `--pt-status-*-fg`, `--pt-status-*-border`) across `ok`, `warning`, `critical`, `info`, and `neutral` states with dark-theme contrast calibration (#126).
- Automated generation of standalone `dist/SHA256SUMS.txt` checksum manifest during build and release workflows (#127).
- Standalone offline bundle packaging producing `dist/assets/picotol-v0.2.0.zip` (#127).

### Changed
- Standardized gauge marker placement on `data-placement="top|bottom"` attribute, maintaining `.top` and `.bottom` utility classes for backwards compatibility (#124, #127).

### Fixed
- Cards (`article`, `.card`) transitioned to flex-column container layout (`display: flex; flex-direction: column; height: 100%`) resolving stranded footers in stretched grid tracks (#128).
- Card footers now auto-dock flush to the bottom edge using `margin-block-start: auto;` with full-bleed negative block-end margins (#128).
- Supported vertical body expansion via `<main>`, `.card-body`, `.body`, and `[data-card-body]` (`flex: 1 1 auto; min-width: 0;`) inside cards (#128).

## [0.1.0] - 2026-10-28

Initial public open-source pre-release of `@kidthales/picotol`. For detailed narrative and architecture overview, see [Release Notes v0.1.0](docs/RELEASE_NOTES_V0_1_0.md).

### Added
- Two-tier pure-CSS semantic HTML framework inspired by Pico CSS v2.1.1 and powered strictly by Paul Tol colour schemes (`dist/picotol.core.min.css`, `dist/picotol.min.css`, and `dist/picotol.layer.min.css`).
- 7-layer CSS Cascade architecture (`@layer tokens, base, layout, content, forms, nav, components;`) using the `--pt-*` custom property namespace.
- Opt-in layered distribution bundle (`dist/picotol.layer.min.css`) wrapping full bundle within `@layer picotol { ... }` for host design system integration.
- Automatic `light-dark()` theme adaptation with `[data-theme="light|dark"]` overrides and 6 Paul Tol qualitative accent ladders (`blue`, `cyan`, `green`, `yellow`, `red`, `purple`) via `[data-accent]`.
- WCAG 2.2 Level AAA/AA resting and hover contrast compliance across all 6 accents plus SC 1.4.11 ($\ge 3.0:1$) non-text contrast for form borders and status dots.
- Native slide-over drawer sheet primitive (`<dialog class="sheet">` with *[data-placement="left|right|top|bottom"]*), *backdrop blur*, and hardware-accelerated transforms.
- Accessible Paul Tol status dot indicators (`.status-dot` and `.pt-status-dot`) with semantic color mapping and Windows High Contrast support.
- Component primitives: callout banners (`.pt-callout`), segmented button groups (`.segmented-fill`), square icon buttons (`.btn-icon`), copy pills (`.pt-copy-pill`), and cross-engine meter custom properties with gauge threshold markers.
- Narrow-corridor reflow and table overflow containment (`.table-container`, `.overflow-auto`, and `min-width: 0` grid cells).
- Fluid modular typography hierarchy (`h1`–`h6` with `clamp()`) and `75ch` reading measure (WCAG SC 1.4.8).
- Screen reader UX utilities (`.skip-to-content`, `.sr-only`, `.visually-hidden`, `.sr-only-focusable`, `.visually-hidden-focusable`).
- Ambient TypeScript declarations (`types/index.d.ts`) and subpath exports for CSS bundles and palette data.
- Dual-registry distribution targeting npm public registry and GitHub Packages (`@kidthales/picotol`).
- Automated standalone offline asset bundling (`dist/assets/picotol-v0.1.0.zip`) containing compiled stylesheets, tokens, JSON datasets, and showcase demo.
- GitHub Actions continuous deployment pipeline deploying showcase to [picotol.kidthales.com](https://picotol.kidthales.com).
- 1:1 local continuous integration runner (`scripts/ci-local.ps1`) validating 4 deterministic quality gates.
- Open-source governance suite: Contributor Covenant Code of Conduct v2.1 (`CODE_OF_CONDUCT.md`), `CONTRIBUTING.md`, `SECURITY.md`, `CITATION.cff` (v1.2.0), and GitHub issue forms.
