// Deterministic LightningCSS AST parser and query helpers for unit/integration tests.
import { transform } from "lightningcss";

function serializeMediaQuery(mediaList) {
  if (!mediaList?.mediaQueries) return null;
  return mediaList.mediaQueries
    .map((mq) => {
      if (mq.mediaType && !mq.condition) return mq.mediaType;
      if (mq.condition?.type === "feature") {
        const f = mq.condition.value;
        if (f.type === "plain") {
          const val = f.value?.value ?? f.value?.type ?? "";
          return `${f.name}: ${val}`;
        }
        return f.name ?? f.type ?? "feature";
      }
      return mq.mediaType || "media";
    })
    .join(", ");
}

function walkRules(rules, ctx, out) {
  for (const rule of rules) {
    if (rule.type === "layer-statement") {
      out.layerStatements.push(rule.value.names.map((parts) => parts.join(".")));
      continue;
    }
    if (rule.type === "layer-block") {
      const layerName = rule.value.name.join(".");
      out.layerBlocks.push({ name: layerName, rules: rule.value.rules });
      walkRules(rule.value.rules, { ...ctx, layer: layerName }, out);
      continue;
    }
    if (rule.type === "media") {
      const mediaCond = serializeMediaQuery(rule.value.query);
      const nextMediaQueries = mediaCond ? [...ctx.mediaQueries, mediaCond] : ctx.mediaQueries;
      walkRules(
        rule.value.rules,
        {
          ...ctx,
          media: nextMediaQueries.length > 0 ? nextMediaQueries.join(" and ") : null,
          mediaQueries: nextMediaQueries,
        },
        out
      );
      continue;
    }
    if (rule.type === "nested-declarations") {
      const decls = [
        ...(rule.value?.declarations?.declarations ?? []),
        ...(rule.value?.declarations?.importantDeclarations ?? []).map((d) => ({ ...d, important: true })),
      ];
      out.styleRules.push({
        selectors: ctx.parentSelectors ?? [],
        declarations: decls,
        rules: [],
        layer: ctx.layer,
        media: ctx.media,
        mediaQueries: ctx.mediaQueries,
        atRules: ctx.atRules,
        parentSelectors: ctx.parentSelectors,
        ancestorSelectors: ctx.ancestorSelectors,
        parentEntry: ctx.parentEntry ?? null,
      });
      continue;
    }
    if (rule.type === "style") {
      const decls = [
        ...(rule.value.declarations?.declarations ?? []),
        ...(rule.value.declarations?.importantDeclarations ?? []).map((d) => ({ ...d, important: true })),
      ];
      const entry = {
        selectors: rule.value.selectors,
        declarations: decls,
        rules: rule.value.rules ?? [],
        layer: ctx.layer,
        media: ctx.media,
        mediaQueries: ctx.mediaQueries,
        atRules: ctx.atRules,
        parentSelectors: ctx.parentSelectors,
        ancestorSelectors: ctx.ancestorSelectors,
        parentEntry: ctx.parentEntry ?? null,
      };
      out.styleRules.push(entry);
      if (entry.rules.length > 0) {
        walkRules(
          entry.rules,
          {
            ...ctx,
            parentSelectors: entry.selectors,
            ancestorSelectors: [...ctx.ancestorSelectors, ...entry.selectors],
            parentEntry: entry,
          },
          out
        );
      }
      continue;
    }
    if (Array.isArray(rule.value?.rules)) {
      walkRules(
        rule.value.rules,
        { ...ctx, atRules: [...ctx.atRules, rule.type] },
        out
      );
    }
  }
}

export function parseLightningAst(css, filename = "bundle.css") {
  let stylesheet = null;
  transform({
    filename,
    code: Buffer.from(css, "utf8"),
    visitor: {
      StyleSheet(ss) {
        stylesheet = ss;
      },
    },
  });
  const out = {
    rules: stylesheet?.rules ?? [],
    layerStatements: [],
    layerBlocks: [],
    styleRules: [],
  };
  walkRules(
    out.rules,
    { layer: null, media: null, mediaQueries: [], atRules: [], parentSelectors: null, ancestorSelectors: [], parentEntry: null },
    out
  );
  return out;
}

export function selectorHasComponent(selector, predicate) {
  for (const comp of selector) {
    if (predicate(comp)) return true;
    if (comp.selectors && Array.isArray(comp.selectors)) {
      const nestedList = Array.isArray(comp.selectors[0]) ? comp.selectors : [comp.selectors];
      for (const nestedSel of nestedList) {
        if (selectorHasComponent(nestedSel, predicate)) return true;
      }
    }
  }
  return false;
}

export function selectorHasClass(selector, className) {
  return selectorHasComponent(selector, (c) => c.type === "class" && c.name === className);
}

export function selectorHasType(selector, tagName) {
  return selectorHasComponent(selector, (c) => c.type === "type" && c.name === tagName);
}

export function selectorHasAttribute(selector, attrName, attrVal) {
  return selectorHasComponent(
    selector,
    (c) =>
      c.type === "attribute" &&
      c.name === attrName &&
      (attrVal === undefined || c.operation?.value === attrVal)
  );
}

export function selectorHasPseudoClass(selector, kind, predicate) {
  return selectorHasComponent(
    selector,
    (c) => c.type === "pseudo-class" && c.kind === kind && (!predicate || predicate(c))
  );
}

export function selectorHasPseudoElement(selector, kind) {
  return selectorHasComponent(
    selector,
    (c) => c.type === "pseudo-element" && (c.kind === kind || (c.kind === "custom" && c.name === kind))
  );
}

export function selectorHasHost(selector, innerPredicate) {
  return selectorHasPseudoClass(selector, "host", (c) => {
    if (!innerPredicate) return true;
    if (innerPredicate === "bare") return c.selectors === null;
    return Array.isArray(c.selectors) && innerPredicate(c.selectors);
  });
}

export function selectorHasDir(selector, direction) {
  return selectorHasPseudoClass(selector, "dir", (c) => c.direction === direction);
}

export function getDeclaration(rule, property) {
  return (
    rule.declarations.find(
      (d) =>
        d.property === property ||
        (d.property === "unparsed" && d.value?.propertyId?.property === property) ||
        (d.property === "custom" && d.value?.name === property)
    ) ?? null
  );
}

export function getCustomProperty(rule, name) {
  return rule.declarations.find((d) => d.property === "custom" && d.value?.name === name) ?? null;
}

function serializeCustomPropertyTokens(tokens) {
  return tokens
    .map((t) => {
      if (t.type === "color") {
        if (typeof t.value === "string") return t.value;
        if (t.value?.type === "rgb") {
          const toHex = (n) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
          return `#${toHex(t.value.r)}${toHex(t.value.g)}${toHex(t.value.b)}`;
        }
      }
      if (t.type === "var" && t.value?.name?.ident) {
        const fb =
          Array.isArray(t.value.fallback) && t.value.fallback.length > 0
            ? `, ${serializeCustomPropertyTokens(t.value.fallback)}`
            : "";
        return `var(${t.value.name.ident}${fb})`;
      }
      if (t.type === "token" && t.value?.type === "ident") return t.value.value;
      if (t.type === "token" && t.value?.type === "number") return String(t.value.value);
      if (t.type === "length") return `${t.value.value}${t.value.unit}`;
      return "";
    })
    .filter(Boolean)
    .join(" ")
    .trim();
}

export function getCustomPropertyValueText(rule, name) {
  const decl = getCustomProperty(rule, name);
  const tokens = decl?.value?.value;
  if (!Array.isArray(tokens)) return null;
  return serializeCustomPropertyTokens(tokens);
}

export function hasVarReference(decl, varName) {
  if (!decl) return false;
  const visited = new Set();
  function walk(node) {
    if (!node || typeof node !== "object") return false;
    if (visited.has(node)) return false;
    visited.add(node);
    if (node.type === "var" && node.value?.name?.ident === varName) return true;
    if (Array.isArray(node)) return node.some(walk);
    return Object.values(node).some(walk);
  }
  return walk(decl.value);
}

export function isAnimationNone(decl) {
  if (!decl) return false;
  if (decl.property === "animation" && Array.isArray(decl.value)) {
    return decl.value.length > 0 && decl.value.every((entry) => entry.name?.type === "none");
  }
  if (decl.property === "animation-name" && Array.isArray(decl.value)) {
    return decl.value.length > 0 && decl.value.every((entry) => entry.type === "none");
  }
  return false;
}

export function hasMaxDimensionPx(decl, pxValue) {
  if (!decl) return false;
  const lp = decl.value;
  if (lp?.type === "length-percentage" && lp.value?.type === "dimension") {
    return lp.value.value?.unit === "px" && lp.value.value?.value === pxValue;
  }
  if (lp?.type === "length-percentage" && lp.value?.type === "calc") {
    const fn = lp.value.value;
    if (fn?.type === "function" && fn.value?.type === "max" && Array.isArray(fn.value.value)) {
      return fn.value.value.some(
        (arg) =>
          arg.type === "value" &&
          arg.value?.type === "dimension" &&
          arg.value.value?.unit === "px" &&
          arg.value.value?.value === pxValue
      );
    }
  }
  return false;
}

export function getTranslateXPct(decl) {
  if (!decl || decl.property !== "transform" || !Array.isArray(decl.value)) return null;
  for (const fn of decl.value) {
    if (fn.type === "translate" && Array.isArray(fn.value)) {
      const x = fn.value[0];
      if (x?.type === "percentage") return x.value;
      if (x?.type === "dimension" && x.value?.value === 0) return 0;
    }
    if (fn.type === "translateX") {
      if (fn.value?.type === "percentage") return fn.value.value;
      if (fn.value?.type === "dimension" && fn.value?.value?.value === 0) return 0;
    }
  }
  return null;
}

function matchesCompoundAst(components, el, parentEntry) {
  for (const comp of components) {
    if (comp.type === "type") {
      if (el.tag !== comp.name) return false;
      continue;
    }
    if (comp.type === "class") {
      if (!el.classes?.has(comp.name)) return false;
      continue;
    }
    if (comp.type === "attribute") {
      const expected = comp.operation?.operator === "equal" ? comp.operation.value : undefined;
      if (comp.operation && comp.operation.operator !== "equal") {
        throw new Error(`Unsupported attribute operator "${comp.operation.operator}" on "[${comp.name}]"`);
      }
      if (comp.name === "role") {
        if (expected === undefined ? el.role === undefined : el.role !== expected) return false;
      } else if (comp.name === "data-status") {
        if (expected === undefined ? el.dataStatus === undefined : el.dataStatus !== expected) return false;
      } else {
        throw new Error(`Unsupported attribute selector "[${comp.name}]"`);
      }
      continue;
    }
    if (comp.type === "pseudo-class") {
      if (comp.kind === "where" || comp.kind === "is") {
        if (!comp.selectors?.some((sel) => matchesAstSelector(sel, el, parentEntry))) return false;
        continue;
      }
      if (comp.kind === "not") {
        if (comp.selectors?.some((sel) => matchesAstSelector(sel, el, parentEntry))) return false;
        continue;
      }
      throw new Error(`Unsupported pseudo-class ":${comp.kind}"`);
    }
    if (comp.type === "nesting") {
      if (!parentEntry?.selectors?.some((ps) => matchesAstSelector(ps, el, parentEntry.parentEntry ?? null))) {
        return false;
      }
      continue;
    }
    throw new Error(`Unsupported selector AST component "${comp.type}"`);
  }
  return true;
}

export function matchesAstSelector(selector, el, parentEntry = null) {
  if (!Array.isArray(selector) || selector.length === 0) {
    throw new Error("Empty selector in AST cascade evaluator");
  }
  const parts = [[]];
  for (const comp of selector) {
    if (comp.type === "combinator") {
      if (comp.value !== "child") {
        throw new Error(`Unsupported combinator "${comp.value}" in AST selector`);
      }
      parts.push([]);
    } else {
      parts[parts.length - 1].push(comp);
    }
  }
  if (parts.length === 1) {
    return matchesCompoundAst(parts[0], el, parentEntry);
  }
  if (parts.length !== 2) {
    throw new Error(`Unsupported multi-level child combinator (${parts.length - 1}) in AST selector`);
  }
  return (
    Boolean(el.parent) &&
    matchesCompoundAst(parts[0], el.parent, parentEntry) &&
    matchesCompoundAst(parts[1], el, parentEntry)
  );
}

export function matchesSelector(selectorString, el) {
  const s = String(selectorString).trim();
  if (!s) throw new Error("Empty selector in AST cascade evaluator");
  const ast = parseLightningAst(`${s} {}`, "selector-check.css");
  const rule = ast.styleRules[0];
  if (!rule || rule.selectors.length === 0) {
    throw new Error(`Invalid selector in AST cascade evaluator: ${s}`);
  }
  return rule.selectors.some((sel) => matchesAstSelector(sel, el, null));
}

export function resolveCustomPropAst(styleRules, el, propName, { layer = null } = {}) {
  let ownValue;
  for (const rule of styleRules) {
    if (layer !== null && rule.layer !== layer) continue;
    const val = getCustomPropertyValueText(rule, propName);
    if (val === null) continue;
    if (rule.selectors.some((sel) => matchesAstSelector(sel, el, rule.parentEntry ?? null))) {
      ownValue = val;
    }
  }
  if (ownValue !== undefined) return ownValue;
  return el.parent ? resolveCustomPropAst(styleRules, el.parent, propName, { layer }) : undefined;
}
