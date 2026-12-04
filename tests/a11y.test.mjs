// Unit and integration tests for WCAG 2.2 accessibility, contrast, and assistive tech.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  ROOT,
  getDistCss,
  getDistMinCss,
  getCoreCss,
  getCoreMinCss,
  getLayerCss,
  getLayerMinCss,
  getSrcBaseCss,
  getSrcComponentsCss,
  getSrcFormsCss,
  getSrcNavCss,
  getSrcTokensCss,
  getReadme,
  getDemoHtml,
} from "./helpers/fixtures.mjs";

import {
  expandHex,
  relativeLuminance,
  contrastRatio,
  mixSrgb,
  schemeColor,
  extractLayerBlock,
  stripCssComments,
  getPicotolTokens,
} from "./helpers/tokens.mjs";
import {
  parseLightningAst,
  selectorHasComponent,
  selectorHasClass,
  selectorHasType,
  selectorHasAttribute,
  selectorHasPseudoElement,
  getDeclaration,
  isAnimationNone,
} from "./helpers/css-ast.mjs";

describe("WCAG 2.2 Contrast Verification", () => {
  test("WCAG 2.2 Contrast Verification across Light and Dark surfaces, all 4 Paul Tol Accent Ladders (Normal + Hover), and SC 1.4.11 Borders", () => {
    const tokens = getPicotolTokens();
    const lightBg = tokens.getToken("--pt-bg", "light");
    const lightText = tokens.getToken("--pt-color", "light");
    const lightMuted = tokens.getToken("--pt-muted-color", "light");
    const lightBorder = tokens.getToken("--pt-muted-border", "light");

    const darkBg = tokens.getToken("--pt-bg", "dark");
    const darkText = tokens.getToken("--pt-color", "dark");
    const darkMuted = tokens.getToken("--pt-muted-color", "dark");
    const darkBorder = tokens.getToken("--pt-muted-border", "dark");

    assert.ok(contrastRatio(lightText, lightBg) >= 7.0, "Light mode primary text AAA contrast");
    assert.ok(contrastRatio(lightMuted, lightBg) >= 7.0, "Light mode muted text AAA contrast");
    assert.ok(contrastRatio(darkText, darkBg) >= 7.0, "Dark mode primary text AAA contrast");
    assert.ok(contrastRatio(darkMuted, darkBg) >= 7.0, "Dark mode muted text AAA contrast");

    assert.ok(
      contrastRatio(lightBorder, lightBg) >= 3.0,
      `Light mode border (${lightBorder}) vs white bg must be >= 3.0:1 (SC 1.4.11)`
    );
    assert.ok(
      contrastRatio(darkBorder, darkBg) >= 3.0,
      `Dark mode border (${darkBorder}) vs black bg must be >= 3.0:1 (SC 1.4.11)`
    );

    const accents = ["blue", "cyan", "purple", "magenta"].map((name) => ({
      name,
      p1: tokens.getToken("--pt-p1", "light", name),
      p2: tokens.getToken("--pt-p2", "light", name),
      p3: tokens.getToken("--pt-p3", "light", name),
      p4: tokens.getToken("--pt-p4", "light", name),
      p5: tokens.getToken("--pt-p5", "light", name),
    }));

    for (const acc of accents) {
      assert.notEqual(
        expandHex(acc.p1),
        expandHex(acc.p2),
        `[${acc.name}] p1 (${acc.p1}) and p2 (${acc.p2}) must be distinct for visible hover state`
      );
      assert.notEqual(
        expandHex(acc.p4),
        expandHex(acc.p3),
        `[${acc.name}] p4 (${acc.p4}) and p3 (${acc.p3}) must be distinct for dark button hover state`
      );
      assert.notEqual(
        expandHex(acc.p4),
        expandHex(acc.p5),
        `[${acc.name}] p4 (${acc.p4}) and p5 (${acc.p5}) must be distinct for light link hover state`
      );

      const lightTextCR = contrastRatio(acc.p4, lightBg);
      const lightTextHoverCR = contrastRatio(acc.p5, lightBg);
      const lightBtnCR = contrastRatio(acc.p1, lightText);
      const lightBtnHoverCR = contrastRatio(acc.p2, lightText);

      const darkTextCR = contrastRatio(acc.p2, darkBg);
      const darkTextHoverCR = contrastRatio(acc.p1, darkBg);
      const darkBtnCR = contrastRatio(acc.p4, darkText);
      const darkBtnHoverCR = contrastRatio(acc.p3, darkText);

      assert.ok(
        lightTextCR >= 4.5,
        `[${acc.name}] Light mode primary (${acc.p4}) vs white bg CR=${lightTextCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        lightTextHoverCR >= 4.5,
        `[${acc.name}] Light mode primary hover (${acc.p5}) vs white bg CR=${lightTextHoverCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        lightBtnCR >= 4.5,
        `[${acc.name}] Light mode button (${acc.p1}) vs black text CR=${lightBtnCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        lightBtnHoverCR >= 4.5,
        `[${acc.name}] Light mode button hover (${acc.p2}) vs black text CR=${lightBtnHoverCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        darkTextCR >= 4.5,
        `[${acc.name}] Dark mode primary (${acc.p2}) vs black bg CR=${darkTextCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        darkTextHoverCR >= 4.5,
        `[${acc.name}] Dark mode primary hover (${acc.p1}) vs black bg CR=${darkTextHoverCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        darkBtnCR >= 4.5,
        `[${acc.name}] Dark mode button (${acc.p4}) vs white text CR=${darkBtnCR.toFixed(2)} must be >= 4.5`
      );
      assert.ok(
        darkBtnHoverCR >= 4.5,
        `[${acc.name}] Dark mode button hover (${acc.p3}) vs white text CR=${darkBtnHoverCR.toFixed(2)} must be >= 4.5`
      );
    }

    const purpleAcc = accents.find((a) => a.name === "purple");
    const magentaAcc = accents.find((a) => a.name === "magenta");
    assert.notEqual(expandHex(purpleAcc.p1), expandHex(magentaAcc.p1));
    assert.notEqual(expandHex(purpleAcc.p2), expandHex(magentaAcc.p2));
    assert.notEqual(expandHex(purpleAcc.p4), expandHex(magentaAcc.p4));
  });

  test("WCAG 2.2 AAA Contrast Compliance and Color-Blind Greyscale Distinction for Status Triads (Issue #156)", () => {
    const fullCss = getDistCss();
    const coreCss = getCoreCss();
    const layerCss = getLayerCss();

    assert.ok(
      coreCss.includes("--pt-status-warning-fg"),
      "picotol.core.css must define --pt-status-warning-fg"
    );
    assert.ok(
      fullCss.includes("--pt-status-warning-fg"),
      "picotol.css must define --pt-status-warning-fg"
    );
    assert.ok(
      layerCss.includes("--pt-status-warning-fg"),
      "picotol.layer.css must define --pt-status-warning-fg"
    );

    const tokens = getPicotolTokens();
    assert.equal(
      tokens.getToken("--pt-status-warning-fg", "light"),
      schemeColor("ylorbr", 1),
      "--pt-status-warning-fg light mode must calibrate to Tol ylorbr brown"
    );
    assert.equal(
      tokens.getToken("--pt-status-warning-fg", "dark"),
      schemeColor("high-contrast", "yellow"),
      "--pt-status-warning-fg dark mode must calibrate to Tol high-contrast yellow"
    );
    const lightRoot = tokens.getToken("--pt-bg", "light");
    const lightSurface = tokens.getToken("--pt-surface", "light");

    const warnFg = tokens.getToken("--pt-status-warning-fg", "light");
    const warnBorder = tokens.getToken("--pt-status-warning-border", "light");
    const warnBgOnRoot = mixSrgb(warnBorder, 8, lightRoot);
    const warnBgOnSurface = mixSrgb(warnBorder, 8, lightSurface);

    const crWarnRoot = contrastRatio(warnFg, lightRoot);
    const crWarnSurface = contrastRatio(warnFg, lightSurface);
    const crWarnBadgeRoot = contrastRatio(warnFg, warnBgOnRoot);
    const crWarnBadgeSurface = contrastRatio(warnFg, warnBgOnSurface);

    assert.ok(
      crWarnRoot >= 7.0,
      `Warning fg ${warnFg} on white root must achieve WCAG 2.2 AAA >= 7:1 (got ${crWarnRoot.toFixed(2)}:1)`
    );
    assert.ok(
      crWarnSurface >= 7.0,
      `Warning fg ${warnFg} on light surface must achieve WCAG 2.2 AAA >= 7:1 (got ${crWarnSurface.toFixed(2)}:1)`
    );
    assert.ok(
      crWarnBadgeRoot >= 7.0,
      `Warning fg ${warnFg} on 8% badge wash (root) must achieve WCAG 2.2 AAA >= 7:1 (got ${crWarnBadgeRoot.toFixed(2)}:1)`
    );
    assert.ok(
      crWarnBadgeSurface >= 7.0,
      `Warning fg ${warnFg} on 8% badge wash (surface) must achieve WCAG 2.2 AAA >= 7:1 (got ${crWarnBadgeRoot.toFixed(2)}:1)`
    );

    const okFg = tokens.getToken("--pt-status-ok-fg", "light");
    const critFg = tokens.getToken("--pt-status-critical-fg", "light");
    const infoFg = tokens.getToken("--pt-status-info-fg", "light");

    const crOkRoot = contrastRatio(okFg, lightRoot);
    const crCritRoot = contrastRatio(critFg, lightRoot);
    const crInfoRoot = contrastRatio(infoFg, lightRoot);

    assert.ok(crOkRoot >= 4.5, `OK fg on light root must achieve >= 4.5:1 (got ${crOkRoot.toFixed(2)}:1)`);
    assert.ok(crCritRoot >= 4.5, `Critical fg on light root must achieve >= 4.5:1 (got ${crCritRoot.toFixed(2)}:1)`);
    assert.ok(crInfoRoot >= 4.5, `Info fg on light root must achieve >= 4.5:1 (got ${crInfoRoot.toFixed(2)}:1)`);

    const greyscaleRatioWarnVsOk = contrastRatio(warnFg, okFg);
    const greyscaleRatioWarnVsCrit = contrastRatio(warnFg, critFg);
    const greyscaleRatioWarnVsInfo = contrastRatio(warnFg, infoFg);

    assert.ok(
      greyscaleRatioWarnVsOk >= 2.0,
      `Greyscale contrast between Warning fg and OK fg must be >= 2.0:1 (got ${greyscaleRatioWarnVsOk.toFixed(2)}:1)`
    );
    assert.ok(
      greyscaleRatioWarnVsCrit >= 2.0,
      `Greyscale contrast between Warning fg and Critical fg must be >= 2.0:1 (got ${greyscaleRatioWarnVsCrit.toFixed(2)}:1)`
    );
    assert.ok(
      greyscaleRatioWarnVsInfo >= 2.0,
      `Greyscale contrast between Warning fg and Info fg must be >= 2.0:1 (got ${greyscaleRatioWarnVsInfo.toFixed(2)}:1)`
    );

    const lumWarnBorder = relativeLuminance(warnBorder);
    const lumOkBorder = relativeLuminance(okFg);
    const lumCritBorder = relativeLuminance(critFg);
    const lumInfoBorder = relativeLuminance(infoFg);

    assert.ok(
      Math.abs(lumWarnBorder - lumOkBorder) > 0.2,
      "Warning border must maintain > 0.2 luminance separation from OK border in greyscale"
    );
    assert.ok(
      Math.abs(lumWarnBorder - lumCritBorder) > 0.2,
      "Warning border must maintain > 0.2 luminance separation from Critical border in greyscale"
    );
    assert.ok(
      Math.abs(lumWarnBorder - lumInfoBorder) > 0.2,
      "Warning border must maintain > 0.2 luminance separation from Info border in greyscale"
    );

    // WCAG 2.2 SC 1.4.11 non-text contrast (>= 3.0:1) for progress status fills (--pt-status-*-fg)
    // against the progress track (--pt-progress-bg -> --pt-surface) in both light and dark modes (#294)
    for (const mode of ["light", "dark"]) {
      const trackBg = tokens.getToken("--pt-surface", mode);
      for (const status of ["ok", "info", "warning", "critical"]) {
        const fill = tokens.getToken(`--pt-status-${status}-fg`, mode);
        const cr = contrastRatio(fill, trackBg);
        assert.ok(
          cr >= 3.0,
          `[${mode}] Progress fill --pt-status-${status}-fg (${fill}) on --pt-surface track (${trackBg}) must achieve WCAG 2.2 SC 1.4.11 >= 3.0:1 (got ${cr.toFixed(2)}:1)`
        );
      }
    }
  });

  test("Status Callout & Badge Body Foreground Contrast Policy (Issue #202)", () => {
    const compCss = getSrcComponentsCss();
    const tokens = getPicotolTokens();

    assert.ok(
      /:where\([^)]*\bpt-badge\b[^)]*\bpt-indicator\b[^)]*\)/.test(compCss) &&
      compCss.includes("color: var(--pt-color)"),
      "src/components.css must establish color: var(--pt-color) on baseline status badges and indicators"
    );
    assert.ok(
      compCss.includes(":where(.pt-callout)") &&
      compCss.includes("color: var(--pt-color)"),
      "src/components.css must establish color: var(--pt-color) on .pt-callout banners"
    );

    for (const status of ["ok", "warning", "critical", "info"]) {
      const triadRegex = new RegExp(`\\.pt-badge\\[data-status="${status}"\\][^{]*\\{[^}]*color:\\s*var\\(--pt-color\\)`);
      assert.match(
        compCss,
        triadRegex,
        `src/components.css must bind .pt-badge[data-status="${status}"] to color: var(--pt-color)`
      );
    }

    const lightBg = tokens.getToken("--pt-bg", "light");
    const darkBg = tokens.getToken("--pt-bg", "dark");
    const lightSurface = tokens.getToken("--pt-surface", "light");
    const darkSurface = tokens.getToken("--pt-surface", "dark");
    const lightColor = tokens.getToken("--pt-color", "light");
    const darkColor = tokens.getToken("--pt-color", "dark");

    const statusTriads = [
      { name: "ok", token: "--pt-status-ok-border", fgToken: "--pt-status-ok-fg" },
      { name: "warning", token: "--pt-status-warning-border", fgToken: "--pt-status-warning-fg" },
      { name: "critical", token: "--pt-status-critical-border", fgToken: "--pt-status-critical-fg" },
      { name: "info", token: "--pt-status-info-border", fgToken: "--pt-status-info-fg" },
    ];

    for (const { name, token, fgToken } of statusTriads) {
      const borderLight = tokens.getToken(token, "light");
      const borderDark = tokens.getToken(token, "dark");

      const washLightRoot = mixSrgb(borderLight, 8, lightBg);
      const washLightSurface = mixSrgb(borderLight, 8, lightSurface);

      const crLightRoot = contrastRatio(lightColor, washLightRoot);
      const crLightSurface = contrastRatio(lightColor, washLightSurface);

      assert.ok(
        crLightRoot >= 4.5,
        `[light] ${name} badge text (--pt-color) on 8% root wash (${washLightRoot}) must meet WCAG 2.2 AA >= 4.5:1 (got ${crLightRoot.toFixed(2)}:1)`
      );
      assert.ok(
        crLightSurface >= 4.5,
        `[light] ${name} badge text (--pt-color) on 8% surface wash (${washLightSurface}) must meet WCAG 2.2 AA >= 4.5:1 (got ${crLightSurface.toFixed(2)}:1)`
      );

      const washDarkRoot = mixSrgb(borderDark, 8, darkBg);
      const washDarkSurface = mixSrgb(borderDark, 8, darkSurface);

      const crDarkRoot = contrastRatio(darkColor, washDarkRoot);
      const crDarkSurface = contrastRatio(darkColor, washDarkSurface);

      assert.ok(
        crDarkRoot >= 4.5,
        `[dark] ${name} badge text (--pt-color) on 8% root wash (${washDarkRoot}) must meet WCAG 2.2 AA >= 4.5:1 (got ${crDarkRoot.toFixed(2)}:1)`
      );
      assert.ok(
        crDarkSurface >= 4.5,
        `[dark] ${name} badge text (--pt-color) on 8% surface wash (${washDarkSurface}) must meet WCAG 2.2 AA >= 4.5:1 (got ${crDarkSurface.toFixed(2)}:1)`
      );

      if (name === "ok" || name === "info") {
        const oldFgLight = tokens.getToken(fgToken, "light");
        const oldCr = contrastRatio(oldFgLight, washLightRoot);
        assert.ok(
          oldCr < 4.5,
          `Expected historical ${name} text (${oldFgLight}) on 8% wash to fail AA (< 4.5:1, got ${oldCr.toFixed(2)}:1) demonstrating the necessity of --pt-color`
        );
      }
    }
  });

  test("Accessible Switch Thumb Contrast and Boundary Ratio (Issue #202)", () => {
    const compCss = getSrcComponentsCss();
    const fullCss = getDistCss();
    const tokens = getPicotolTokens();

    assert.ok(
      compCss.includes('[role="switch"]') && compCss.includes("box-shadow: 0 0 0 1px var(--pt-color)"),
      'src/components.css must declare box-shadow: 0 0 0 1px var(--pt-color) on [role="switch"]::before'
    );
    assert.ok(
      fullCss.includes('[role="switch"]') && fullCss.includes("box-shadow: 0 0 0 1px var(--pt-color)"),
      'dist/picotol.css must compile box-shadow: 0 0 0 1px var(--pt-color) on [role="switch"]::before'
    );

    const lightBg = tokens.getToken("--pt-bg", "light");
    const darkBg = tokens.getToken("--pt-bg", "dark");
    const lightSurface = tokens.getToken("--pt-surface", "light");
    const darkSurface = tokens.getToken("--pt-surface", "dark");
    const lightFg = tokens.getToken("--pt-color", "light");
    const darkFg = tokens.getToken("--pt-color", "dark");

    const crLightThumbTrack = contrastRatio(lightFg, lightSurface);
    const crDarkThumbTrack = contrastRatio(darkFg, darkSurface);

    assert.ok(
      crLightThumbTrack >= 3.0,
      `Inactive switch thumb boundary vs track in light mode must be >= 3:1 (got ${crLightThumbTrack.toFixed(2)}:1)`
    );
    assert.ok(
      crDarkThumbTrack >= 3.0,
      `Inactive switch thumb boundary vs track in dark mode must be >= 3:1 (got ${crDarkThumbTrack.toFixed(2)}:1)`
    );

    const crLightThumbBody = contrastRatio(lightFg, lightBg);
    const crDarkThumbBody = contrastRatio(darkFg, darkBg);

    assert.ok(
      crLightThumbBody >= 3.0,
      `Switch thumb boundary vs thumb body in light mode must be >= 3:1 (got ${crLightThumbBody.toFixed(2)}:1)`
    );
    assert.ok(
      crDarkThumbBody >= 3.0,
      `Switch thumb boundary vs thumb body in dark mode must be >= 3:1 (got ${crDarkThumbBody.toFixed(2)}:1)`
    );

    const accents = ["blue", "cyan", "purple", "magenta"];
    for (const mode of ["light", "dark"]) {
      const bg = tokens.getToken("--pt-bg", mode);
      for (const accent of accents) {
        const primary = tokens.getToken("--pt-primary", mode, accent);
        const crChecked = contrastRatio(bg, primary);
        assert.ok(
          crChecked >= 3.0,
          `[${mode}:${accent}] Checked switch thumb vs track must be >= 3:1 (got ${crChecked.toFixed(2)}:1)`
        );
      }
    }
  });
});

describe("Component Semantics and Non-Text Affordances", () => {
  test("Paul Tol Accessible Status Dots: .pt-dot dimensions, semantic mapping, forced-colors, and SC 1.4.11 contrast", () => {
    const fullCss = getDistCss();
    const fullMin = getDistMinCss();

    assert.ok(fullCss.includes(".pt-dot"), "Full CSS must include canonical .pt-dot");
    assert.ok(fullMin.includes("pt-dot"), "Minified CSS must include pt-dot");
    assert.ok(!fullCss.includes(".status-dot"), "Full CSS must not include deprecated .status-dot");

    assert.ok(
      fullCss.includes("width: .5rem;") && fullCss.includes("height: .5rem;") && fullCss.includes("50%"),
      "Status dot must declare 0.5rem dimensions and 50% radius"
    );

    assert.ok(fullCss.includes("var(--pt-status-ok-fg)"), "Status dot maps ok to --pt-status-ok-fg");
    assert.ok(fullCss.includes("var(--pt-status-warning-fg)"), "Status dot maps warning to --pt-status-warning-fg");
    assert.ok(fullCss.includes("var(--pt-status-critical-fg)"), "Status dot maps critical to --pt-status-critical-fg");
    assert.ok(fullCss.includes("var(--pt-status-info-fg)"), "Status dot maps info to --pt-status-info-fg");
    assert.ok(fullCss.includes("var(--pt-muted-border)"), "Status dot maps neutral/idle to --pt-muted-border");

    assert.ok(
      fullCss.includes('[data-status="neutral"]'),
      "Status dot must support data-status=neutral"
    );
    assert.ok(
      fullCss.includes('[data-status="idle"]'),
      "Status dot must support data-status=idle"
    );
    assert.ok(
      !fullCss.includes('[data-status="backlog"]'),
      "Status dot must not support deprecated data-status=backlog"
    );
    assert.ok(
      !fullCss.includes('[data-status="no-status"]'),
      "Status dot must not support deprecated data-status=no-status"
    );

    assert.ok(
      fullCss.includes(":where(:not(:only-child, :last-child))"),
      "Status dot default margin selector must be wrapped in :where() to maintain (0,0,0) specificity"
    );
    assert.ok(
      fullCss.includes("margin-inline-end: .35rem"),
      "Status dot preserves default inline spacing when not only or last child"
    );
    assert.ok(
      fullCss.includes(".pt-no-margin") && fullCss.includes(".pt-m-0"),
      "Status dot must support .pt-no-margin and .pt-m-0 modifiers"
    );
    assert.ok(
      !fullCss.includes(".no-margin") && !fullCss.includes(".m-0"),
      "Status dot must not contain unprefixed .no-margin or .m-0"
    );
    assert.ok(
      fullCss.includes("margin-inline-end: 0"),
      "Status dot must eliminate margin compounding within flex/gap parent containers"
    );

    assert.ok(
      /outline:\s*1px\s+solid\s+canvastext/i.test(fullCss) && /outline:1px solid canvastext/i.test(fullMin),
      "Status dot must provide CanvasText outline in forced-colors mode"
    );

    const tokens = getPicotolTokens();
    const lightBg = tokens.getToken("--pt-bg", "light");
    const darkBg = tokens.getToken("--pt-bg", "dark");

    const lightValid = tokens.getToken("--pt-valid", "light");
    const lightWarning = tokens.getToken("--pt-warning", "light");
    const lightInvalid = tokens.getToken("--pt-invalid", "light");
    const lightMuted = tokens.getToken("--pt-muted-border", "light");

    const darkValid = tokens.getToken("--pt-valid", "dark");
    const darkWarning = tokens.getToken("--pt-warning", "dark");
    const darkInvalid = tokens.getToken("--pt-invalid", "dark");
    const darkMuted = tokens.getToken("--pt-muted-border", "dark");

    assert.ok(contrastRatio(lightValid, lightBg) >= 3.0, "Status dot success >= 3:1 in light mode");
    assert.ok(contrastRatio(lightWarning, lightBg) >= 3.0, "Status dot warning >= 3:1 in light mode");
    assert.ok(contrastRatio(lightInvalid, lightBg) >= 3.0, "Status dot danger >= 3:1 in light mode");
    assert.ok(contrastRatio(lightMuted, lightBg) >= 3.0, "Status dot default/neutral >= 3:1 in light mode");

    assert.ok(contrastRatio(darkValid, darkBg) >= 3.0, "Status dot success >= 3:1 in dark mode");
    assert.ok(contrastRatio(darkWarning, darkBg) >= 3.0, "Status dot warning >= 3:1 in dark mode");
    assert.ok(contrastRatio(darkInvalid, darkBg) >= 3.0, "Status dot danger >= 3:1 in dark mode");
    assert.ok(contrastRatio(darkMuted, darkBg) >= 3.0, "Status dot default/neutral >= 3:1 in dark mode");
  });

  test("Documented Status Examples Contain Text Label or Icon (Issue #202)", () => {
    const readme = getReadme();
    const demoHtml = getDemoHtml();

    const statusElementRegex = /<(?:span|aside|div)[^>]*(?:class=["'][^"']*(?:badge|indicator|chip|callout)[^"']*|role=["'](?:status|alert)["'])[^>]*>([\s\S]*?)<\/(?:span|aside|div)>/gi;

    const sources = [
      { file: "README.md", content: readme },
      { file: "dist/demo/index.html", content: demoHtml },
    ];

    let totalInspected = 0;
    for (const { file, content } of sources) {
      statusElementRegex.lastIndex = 0;
      let match;
      while ((match = statusElementRegex.exec(content)) !== null) {
        const fullTag = match[0];
        if (/\b(?:aria-live|toast)\b/i.test(fullTag)) {
          continue;
        }

        const innerHtml = match[1];
        const textContent = innerHtml.replace(/<[^>]+>/g, "").trim();
        const hasIcon = /<(?:svg|\w+[^>]*class=["'][^"']*(?:dot|icon)[^"']*)/i.test(innerHtml);
        const hasText = textContent.length > 0;

        assert.ok(
          hasText || hasIcon,
          `Documented status example in ${file} must contain a text label or icon (found empty/color-only status component: "${fullTag}")`
        );
        totalInspected++;
      }
    }

    assert.ok(totalInspected >= 20, `Must inspect at least 20 documented status examples (inspected ${totalInspected})`);
  });

  test("Zero [role=alert] hijack and strictly scoped [data-status] selectors across @layer picotol.components (Issue #294)", () => {
    const tokensCss = getSrcTokensCss();
    const baseCss = getSrcBaseCss();
    const formsCss = getSrcFormsCss();
    const compCss = getSrcComponentsCss();
    const fullCss = getDistCss();
    const fullMin = getDistMinCss();
    const coreCss = getCoreCss();
    const coreMin = getCoreMinCss();
    const layerCss = getLayerCss();
    const layerMin = getLayerMinCss();

    // 1. Zero bare [role="alert"] visual hijack in source and compiled CSS
    for (const [name, css] of [
      ["src/tokens.css", tokensCss],
      ["src/base.css", baseCss],
      ["src/forms.css", formsCss],
      ["src/components.css", compCss],
      ["dist/picotol.css", fullCss],
      ["dist/picotol.min.css", fullMin],
      ["dist/picotol.core.css", coreCss],
      ["dist/picotol.core.min.css", coreMin],
      ["dist/picotol.layer.css", layerCss],
      ["dist/picotol.layer.min.css", layerMin],
    ]) {
      assert.doesNotMatch(
        stripCssComments(css),
        /\[role\s*=\s*["']?alert["']?\]/i,
        `${name} must not style bare [role="alert"] selectors`
      );
    }

    // 2. Exact scoped [data-status] selector set across @layer picotol.components (src + compiled)
    const canonicalStatuses = ["ok", "info", "warning", "critical"];
    const expectedStatusSelectors = new Set([
      ':where(.pt-dot):is([data-status="idle"], [data-status="neutral"])',
    ]);
    for (const s of canonicalStatuses) {
      const innerStatusGuard = ":not([data-status], .pt-progress-ok, .pt-progress-info, .pt-progress-warning, .pt-progress-critical)";
      expectedStatusSelectors.add(
        `:where(.pt-progress-${s}, .pt-meter.pt-progress-${s} > :where(progress, .pt-progress, [role="progressbar"])${innerStatusGuard}, progress[data-status="${s}"], .pt-progress[data-status="${s}"], [role="progressbar"][data-status="${s}"], .pt-meter[data-status="${s}"], .pt-meter[data-status="${s}"] > :where(progress, .pt-progress, [role="progressbar"])${innerStatusGuard})`
      );
      expectedStatusSelectors.add(`:where(.pt-meter-range):is(.pt-${s}, [data-status="${s}"])`);
      expectedStatusSelectors.add(
        `:where(.pt-gauge-marker, .pt-meter-mark, .pt-meter-mark--start, .pt-meter-mark--end, .pt-gauge-marker--start, .pt-gauge-marker--end):is(.pt-${s}, [data-status="${s}"])`
      );
      for (const cls of [".pt-badge", ".pt-indicator", ".pt-chip"]) {
        expectedStatusSelectors.add(`${cls}[data-status="${s}"]`);
      }
      expectedStatusSelectors.add(`:where(.pt-dot):is(.pt-dot--${s}, [data-status="${s}"])`);
      expectedStatusSelectors.add(
        `:where(.pt-callout):is(.pt-callout-${s}, .pt-${s}, ${s === "info" ? ".pt-primary, " : ""}[data-status="${s}"])`
      );
    }

    function serializeAstSelector(selector, parentSerialized = null) {
      return selector
        .map((comp) => {
          if (comp.type === "type") return comp.name;
          if (comp.type === "class") return `.${comp.name}`;
          if (comp.type === "id") return `#${comp.name}`;
          if (comp.type === "universal") return "*";
          if (comp.type === "attribute") {
            if (comp.operation?.operator === "equal") {
              return `[${comp.name}="${comp.operation.value}"]`;
            }
            return `[${comp.name}]`;
          }
          if (comp.type === "combinator") {
            if (comp.value === "child") return " > ";
            if (comp.value === "descendant") return " ";
            if (comp.value === "next-sibling") return " + ";
            if (comp.value === "later-sibling") return " ~ ";
            throw new Error(`Unsupported combinator "${comp.value}"`);
          }
          if (comp.type === "pseudo-class") {
            if (Array.isArray(comp.selectors)) {
              const inner = comp.selectors.map((s) => serializeAstSelector(s, parentSerialized)).join(", ");
              return `:${comp.kind}(${inner})`;
            }
            return `:${comp.kind}`;
          }
          if (comp.type === "nesting") {
            if (!parentSerialized) throw new Error("Unexpected '&' without parent selector");
            return parentSerialized;
          }
          throw new Error(`Unsupported selector AST component "${comp.type}"`);
        })
        .join("");
    }

    function collectEffectiveStatusSelectors(ast) {
      const parentCache = new WeakMap();
      function getEffectiveSelectors(entry) {
        if (parentCache.has(entry)) return parentCache.get(entry);
        const parentEffective = entry.parentEntry ? getEffectiveSelectors(entry.parentEntry) : null;
        const effective = entry.selectors.flatMap((sel) => {
          if (parentEffective) {
            return parentEffective.map((p) => {
              const hasNesting = selectorHasComponent(sel, (c) => c.type === "nesting");
              const s = serializeAstSelector(sel, p);
              return hasNesting ? s : `${p} ${s}`;
            });
          }
          return [serializeAstSelector(sel)];
        });
        parentCache.set(entry, effective);
        return effective;
      }

      function entryOrAncestorHasStatusAttr(entry) {
        for (let cur = entry; cur; cur = cur.parentEntry) {
          if (cur.selectors.some((sel) => selectorHasAttribute(sel, "data-status"))) {
            return true;
          }
        }
        return false;
      }

      const out = [];
      for (const entry of ast.styleRules) {
        if (!entryOrAncestorHasStatusAttr(entry)) continue;
        const effective = getEffectiveSelectors(entry);
        for (const sel of effective) {
          if (sel.includes("[data-status")) out.push(sel);
        }
      }
      return out;
    }

    for (const [name, css] of [
      ["src/components.css", compCss],
      ["dist/picotol.css", fullCss],
      ["dist/picotol.layer.css", layerCss],
    ]) {
      const componentsBlock = extractLayerBlock(css, "components");
      assert.ok(componentsBlock, `${name} must declare @layer picotol.components`);
      const parsed = parseLightningAst(componentsBlock, name);
      const statusSelectors = collectEffectiveStatusSelectors(parsed);
      assert.equal(
        statusSelectors.length,
        expectedStatusSelectors.size,
        `${name} must emit exactly ${expectedStatusSelectors.size} scoped [data-status] selectors`
      );

      const seen = new Set();
      for (const sel of statusSelectors) {
        assert.ok(
          expectedStatusSelectors.has(sel),
          `${name} contains unscoped or unexpected [data-status] selector: "${sel}"`
        );
        seen.add(sel);
      }
      assert.equal(seen.size, expectedStatusSelectors.size, `${name} must cover all expected [data-status] selectors`);

      // Non-component layers must not emit [data-status] rules
      for (const layerName of ["tokens", "reset", "base", "utilities"]) {
        const block = extractLayerBlock(css, layerName);
        if (block) {
          assert.ok(
            !block.includes("[data-status"),
            `${name} @layer picotol.${layerName} must not contain [data-status] selectors`
          );
        }
      }
    }

    // Core bundles must not contain [data-status] selectors
    for (const [name, css] of [
      ["dist/picotol.core.css", coreCss],
      ["dist/picotol.core.min.css", coreMin],
    ]) {
      assert.ok(!stripCssComments(css).includes("[data-status"), `${name} must not contain [data-status] selectors`);
    }

    // 3. Nested rules inheriting [data-status] solely via parentEntry must still be collected (R3-F4)
    const nestedAst = parseLightningAst(
      `.pt-callout[data-status="ok"] { & > .title { color: red; } .sub { color: blue; } }`,
      "nested-status-fixture"
    );
    const nestedCollected = collectEffectiveStatusSelectors(nestedAst);
    assert.deepEqual(nestedCollected, [
      '.pt-callout[data-status="ok"]',
      '.pt-callout[data-status="ok"] > .title',
      '.pt-callout[data-status="ok"] .sub',
    ]);
  });
});

describe("Assistive Technology, Media Queries, and CSP", () => {
  test("WCAG 2.2 Accessibility, Reflow, Typography Measure, Screen Reader UX, and SRI Manifest Invariants", () => {
    const fullCss = getDistCss();
    const demoHtml = getDemoHtml();
    const sriPath = path.join(ROOT, "dist/sri.json");

    for (const selector of [
      ".pt-skip-to-content",
      ".pt-sr-only",
      ".pt-visually-hidden",
      ".pt-sr-only-focusable",
      ".pt-visually-hidden-focusable",
      '[tabindex="-1"]:focus:not(:focus-visible)',
      ".pt-measure",
      ".pt-prose",
      "75ch",
      ".pt-overflow-auto",
      ":focus-visible",
      "forced-colors: active",
      "@media print",
    ]) {
      assert.ok(
        fullCss.includes(selector),
        `Expected accessibility/reflow selector "${selector}" in dist/picotol.css`
      );
    }

    for (const unprefixed of [
      ".skip-to-content",
      ".sr-only",
      ".visually-hidden",
      ".sr-only-focusable",
      ".visually-hidden-focusable",
      ".measure",
      ".prose",
      ".overflow-auto",
    ]) {
      assert.ok(
        !fullCss.includes(unprefixed),
        `Unprefixed selector "${unprefixed}" must not be present in dist/picotol.css`
      );
    }

    assert.ok(
      !/:where\(p[,\s][^)]*\)\s*\{[^}]*max-width:\s*75ch/i.test(fullCss),
      "General :where(p) must not be restricted by max-width: 75ch"
    );

    assert.ok(
      !/outline\s*:\s*(?:none|0)\b/i.test(fullCss),
      "dist/picotol.css must not suppress focus outlines with outline: none/0"
    );

    assert.ok(demoHtml.includes('id="main-content" tabindex="-1"'), "Demo main landmark must include tabindex=-1 for skip link target");
    assert.ok(demoHtml.includes('id="subtrees"'), "Demo HTML must include #subtrees landmark for subtree theming");
    assert.ok(demoHtml.includes('id="tables"'), "Demo HTML must include #tables landmark for nav anchor");
    assert.ok(
      /:where\(figure:has\(\s*>\s*table\)\)/.test(fullCss),
      "Full CSS must include responsive figure table containment (:where(figure:has(> table)))"
    );
    assert.ok(
      /<figure[^>]*>[\s\S]*?<table[\s\S]*?<\/table>[\s\S]*?<\/figure>/.test(demoHtml),
      "Demo HTML must contain operational table wrapped in <figure>"
    );
    assert.ok(demoHtml.includes('id="palettes"'), "Demo HTML must include #palettes landmark for palette explorer");
    assert.ok(demoHtml.includes('id="palette-search"'), "Demo HTML must include palette search input");
    assert.ok(demoHtml.includes('aria-controls="panel-overview"'), "Demo dashboard tabs must include aria-controls");
    assert.ok(demoHtml.includes('id="panel-overview" role="tabpanel"'), "Demo dashboard must include tabpanel landmarks");
    assert.ok(demoHtml.includes('aria-labelledby="modal-title"'), "Demo dialog must include aria-labelledby");
    assert.ok(demoHtml.includes('tabindex="0"'), "Demo tooltip span must be keyboard focusable via tabindex=0");

    assert.ok(fs.existsSync(sriPath), "dist/sri.json must exist");
    const sri = JSON.parse(fs.readFileSync(sriPath, "utf8"));
    assert.equal(sri.package, "@kidthales/picotol");
    for (const relPath of ["dist/picotol.core.min.css", "dist/picotol.min.css", "dist/picotol.layer.min.css"]) {
      assert.ok(sri.files[relPath], `dist/sri.json must include entry for ${relPath}`);
      assert.match(sri.files[relPath].integrity, /^sha384-[A-Za-z0-9+/=]+$/);
      assert.equal(sri.files[relPath].bytes, fs.statSync(path.join(ROOT, relPath)).size);
    }
  });

  test("a11y: forced-colors fallbacks, silent breadcrumb separator, reduced-motion spinner (Issue #221)", () => {
    const baseCss = getSrcBaseCss();
    const navCss = getSrcNavCss();
    const compCss = getSrcComponentsCss();
    const fullCss = getDistCss();
    const fullMin = getDistMinCss();
    const coreCss = getCoreCss();
    const coreMin = getCoreMinCss();

    const fullAst = parseLightningAst(fullCss, "dist/picotol.css");
    const fullMinAst = parseLightningAst(fullMin, "dist/picotol.min.css");
    const coreAst = parseLightningAst(coreCss, "dist/picotol.core.css");
    const coreMinAst = parseLightningAst(coreMin, "dist/picotol.core.min.css");

    for (const [label, ast] of [
      ["dist/picotol.css", fullAst],
      ["dist/picotol.min.css", fullMinAst],
      ["dist/picotol.core.css", coreAst],
      ["dist/picotol.core.min.css", coreMinAst],
    ]) {
      const breadcrumbSepRule = ast.styleRules.find((r) => {
        if (!r.selectors.some((sel) => selectorHasPseudoElement(sel, "after"))) return false;
        const contentTokens = getDeclaration(r, "content")?.value?.value;
        if (!Array.isArray(contentTokens)) return false;
        const strings = contentTokens.filter((t) => t.value?.type === "string").map((t) => t.value.value);
        const hasAltSlash = contentTokens.some((t) => t.value?.type === "delim" && t.value.value === "/");
        return strings[0] === ">" && hasAltSlash && strings[1] === "";
      });
      assert.ok(breadcrumbSepRule, `${label} AST must declare breadcrumb ::after content: ">" / ""`);
    }

    assert.ok(
      !baseCss.includes(':not([aria-busy="true"])'),
      'src/base.css must not exempt [aria-busy="true"] from prefers-reduced-motion: reduce'
    );
    assert.ok(
      baseCss.includes('animation: none !important;'),
      'src/base.css must cancel animation: none !important universally under prefers-reduced-motion: reduce'
    );

    for (const [label, ast] of [
      ["dist/picotol.css", fullAst],
      ["dist/picotol.min.css", fullMinAst],
    ]) {
      const reducedMotionBusy = ast.styleRules.find(
        (r) =>
          r.media?.includes("prefers-reduced-motion") &&
          r.selectors.some((sel) => selectorHasAttribute(sel, "aria-busy", "true")) &&
          isAnimationNone(getDeclaration(r, "animation"))
      );
      assert.ok(reducedMotionBusy, `${label} AST must disable [aria-busy="true"] animation: none under prefers-reduced-motion`);

      const webkitProgress = ast.styleRules.find(
        (r) =>
          r.media?.includes("forced-colors") &&
          r.selectors.some((sel) => selectorHasType(sel, "progress") && selectorHasPseudoElement(sel, "-webkit-progress-value")) &&
          getDeclaration(r, "background-color")?.value === "highlight"
      );
      const mozProgress = ast.styleRules.find(
        (r) =>
          r.media?.includes("forced-colors") &&
          r.selectors.some((sel) => selectorHasType(sel, "progress") && selectorHasPseudoElement(sel, "-moz-progress-bar")) &&
          getDeclaration(r, "background-color")?.value === "highlight"
      );
      assert.ok(webkitProgress && mozProgress, `${label} AST must style progress pseudo-elements with Highlight in forced-colors`);

      const meterRangeFc = ast.styleRules.find(
        (r) =>
          r.media?.includes("forced-colors") &&
          r.selectors.some((sel) => selectorHasClass(sel, "pt-meter-range")) &&
          getDeclaration(r, "outline")?.value?.color === "canvastext"
      );
      assert.ok(meterRangeFc, `${label} AST must assign CanvasText outline to .pt-meter-range in forced-colors`);

      const segmentedFc = ast.styleRules.find(
        (r) =>
          r.media?.includes("forced-colors") &&
          r.selectors.some((sel) => selectorHasAttribute(sel, "aria-selected", "true") && selectorHasClass(sel, "pt-active")) &&
          getDeclaration(r, "outline")?.value?.color === "highlight" &&
          getDeclaration(r, "background-color")?.value === "highlight"
      );
      assert.ok(segmentedFc, `${label} AST must assign Highlight outline and background to segmented selected items in forced-colors`);
    }
  });

  test("Demo accessibility and CSP compliance (Issue #222)", () => {
    const demoHtml = getDemoHtml();
    const demoJs = fs.readFileSync(path.join(ROOT, "dist/demo/demo.js"), "utf8");

    assert.match(
      demoHtml,
      /<script src="demo\.js"><\/script>/,
      "dist/demo/index.html must load demo.js externally"
    );
    assert.ok(
      !demoHtml.includes("<script>"),
      "dist/demo/index.html must not contain inline <script> tags"
    );
    assert.match(
      demoHtml,
      /http-equiv="Content-Security-Policy"[^>]*script-src 'self'/,
      "dist/demo/index.html must declare script-src 'self' Content-Security-Policy"
    );

    const cleanMarkup = demoHtml
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    const inlineHandlers = cleanMarkup.match(/\b(on[a-z]+)\s*=/gi);
    assert.equal(
      inlineHandlers,
      null,
      `dist/demo/index.html must contain zero inline event handlers, found: ${inlineHandlers?.join(', ')}`
    );

    const detailsRoleMenu = cleanMarkup.match(/<details\b[^>]*\brole=["']?menu\b/gi);
    assert.equal(
      detailsRoleMenu,
      null,
      "dist/demo/index.html must not use role=\"menu\" on <details>"
    );

    const svgTags = [...cleanMarkup.matchAll(/<svg\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)];
    assert.ok(svgTags.length >= 8, `Expected at least 8 SVGs in demo, found ${svgTags.length}`);
    for (const [, attrs] of svgTags) {
      assert.match(
        attrs,
        /\baria-hidden=["']true["']/i,
        "Every SVG in demo must have aria-hidden=\"true\""
      );
    }

    const openTags = [...cleanMarkup.matchAll(/<([a-zA-Z][a-zA-Z0-9:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)];
    const labelForIds = new Set();
    for (const [, tag, attrs] of openTags) {
      if (tag.toLowerCase() === 'label') {
        const m = attrs.match(/\bfor\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
        if (m) labelForIds.add(m[1] ?? m[2] ?? m[3]);
      }
    }
    const allTags = [...cleanMarkup.matchAll(/<(\/)?([a-zA-Z][a-zA-Z0-9:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)];
    let labelDepth = 0;
    let inputCount = 0;
    for (const [, isClose, tag, attrs] of allTags) {
      const lowerTag = tag.toLowerCase();
      if (isClose) {
        if (lowerTag === 'label') labelDepth = Math.max(0, labelDepth - 1);
        continue;
      }
      if (lowerTag === 'label') {
        labelDepth++;
        continue;
      }
      if (lowerTag === 'input') {
        inputCount++;
        const isHidden = /\btype\s*=\s*(?:"hidden"|'hidden'|hidden\b)/i.test(attrs);
        const isButtonType = /\btype\s*=\s*(?:"(?:submit|button|reset)"|'(?:submit|button|reset)'|(?:submit|button|reset)\b)/i.test(attrs);
        const valMatch = attrs.match(/\bvalue\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
        const hasValue = !!(valMatch && (valMatch[1] ?? valMatch[2] ?? valMatch[3]).trim().length > 0);
        const ariaLabelMatch = attrs.match(/\baria-label\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
        const hasAriaLabel = !!(ariaLabelMatch && (ariaLabelMatch[1] ?? ariaLabelMatch[2] ?? ariaLabelMatch[3]).trim().length > 0);
        const ariaLabelledbyMatch = attrs.match(/\baria-labelledby\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
        const hasAriaLabelledby = !!(ariaLabelledbyMatch && (ariaLabelledbyMatch[1] ?? ariaLabelledbyMatch[2] ?? ariaLabelledbyMatch[3]).trim().length > 0);
        const idMatch = attrs.match(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
        const inputId = idMatch ? (idMatch[1] ?? idMatch[2] ?? idMatch[3]) : null;
        const hasAssociatedLabel = inputId ? labelForIds.has(inputId) : false;
        const isEnclosedInLabel = labelDepth > 0;
        const isAccessible = isHidden || (isButtonType && hasValue) || hasAriaLabel || hasAriaLabelledby || hasAssociatedLabel || isEnclosedInLabel;
        assert.ok(
          isAccessible,
          `Input #${inputCount} (${attrs}) in dist/demo/index.html must have an accessible name`
        );
      }
    }
    assert.ok(inputCount >= 20, `Expected at least 20 inputs in demo HTML, found ${inputCount}`);

    assert.match(demoJs, /data-dialog-open/, "demo.js must handle [data-dialog-open]");
    assert.match(demoJs, /data-dialog-close/, "demo.js must handle [data-dialog-close]");
    assert.match(demoJs, /preventDefault/, "demo.js must handle form submit event prevention");
  });

  test("Demo WCAG 2.2 SC 2.2.1 toast, ARIA tablist roving tabindex, reduced-motion ticker, and font-size prose (Issue #297)", () => {
    const demoHtml = getDemoHtml();
    const demoJs = fs.readFileSync(path.join(ROOT, "dist/demo/demo.js"), "utf8");

    assert.ok(
      demoHtml.includes("<code>font-size: 100%</code>"),
      "dist/demo/index.html must document font-size: 100% root sizing"
    );
    assert.ok(
      !/clamp\([^)]*\)\s+root\s+sizing/i.test(demoHtml),
      "dist/demo/index.html must not contain stale clamp(...) root sizing prose"
    );

    assert.match(
      demoJs,
      /TOAST_DURATION_MS\s*=\s*5000/,
      "demo.js must set toast auto-dismiss duration to 5000ms (WCAG 2.2 SC 2.2.1)"
    );
    for (const evt of ["mouseenter", "mouseleave"]) {
      assert.match(
        demoJs,
        new RegExp(`['"]${evt}['"]`),
        `demo.js must bind ${evt} on #toast for hover pause/resume`
      );
    }
    assert.doesNotMatch(
      demoJs,
      /['"]focusin['"]|['"]focusout['"]/,
      "demo.js must not bind dead focusin/focusout handlers on non-focusable #toast"
    );
    assert.match(
      demoJs,
      /e\.key\s*===\s*['"]Escape['"][\s\S]*?hideToast\(\)/,
      "demo.js must dismiss #toast on Escape"
    );

    assert.match(
      demoJs,
      /\.pt-segmented\[role="tablist"\]/,
      "demo.js must wire roving tabindex on .pt-segmented[role=\"tablist\"]"
    );
    assert.match(
      demoJs,
      /if\s*\(\s*e\.altKey\s*\|\|\s*e\.ctrlKey\s*\|\|\s*e\.metaKey\s*\)\s*return;/,
      "demo.js tablist keydown handler must ignore modified shortcuts (Alt/Ctrl/Meta)"
    );
    assert.match(
      demoJs,
      /getComputedStyle\(tablist\)\.direction\s*===\s*['"]rtl['"]/,
      "demo.js must check RTL direction for ArrowLeft/ArrowRight navigation"
    );
    for (const key of ["ArrowRight", "ArrowLeft", "Home", "End"]) {
      assert.match(
        demoJs,
        new RegExp(`['"]${key}['"]`),
        `demo.js must handle ${key} in segmented tablist keyboard navigation`
      );
    }

    assert.match(
      demoJs,
      /matchMedia\(['"]\(prefers-reduced-motion:\s*reduce\)['"]\)/,
      "demo.js must observe prefers-reduced-motion: reduce"
    );
    assert.match(
      demoJs,
      /reducedMotionQuery\.matches/,
      "demo.js must suppress live ticker interval when prefers-reduced-motion: reduce matches"
    );
  });
});
