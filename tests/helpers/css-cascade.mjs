// Constrained CSS selector matcher & custom-property cascade evaluator for static CSS tests.
// Designed for :where()-wrapped (0,0,0) component rules where source order resolves ties and
// custom properties declared directly on an element beat values inherited from a parent.
// Grammar is strictly constrained (type, class, [role], [data-status], >, :where(), :not());
// any unrecognized selector token throws instead of silently returning a false match.
import { splitSelectors, splitTopLevel } from './tokens.mjs';

function findMatchingParen(str, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error(`Unbalanced parentheses in selector: ${str}`);
}

export function matchesSimpleSelector(sel, el) {
  const s = sel.trim();
  if (!s) throw new Error('Empty selector in cascade evaluator');

  const childParts = splitTopLevel(s, '>');
  if (childParts.length > 1) {
    if (childParts.length !== 2) {
      throw new Error(`Unsupported multi-level child combinator in selector: ${s}`);
    }
    return (
      Boolean(el.parent) &&
      matchesSimpleSelector(childParts[0], el.parent) &&
      matchesSimpleSelector(childParts[1], el)
    );
  }

  let idx = 0;
  let matched = true;
  while (idx < s.length) {
    if (s.startsWith(':where(', idx)) {
      const closeIdx = findMatchingParen(s, idx + ':where'.length);
      const inner = s.slice(idx + ':where('.length, closeIdx);
      if (!splitSelectors(inner).some((part) => matchesSimpleSelector(part, el))) {
        matched = false;
      }
      idx = closeIdx + 1;
      continue;
    }
    if (s.startsWith(':not(', idx)) {
      const closeIdx = findMatchingParen(s, idx + ':not'.length);
      const inner = s.slice(idx + ':not('.length, closeIdx);
      if (splitSelectors(inner).some((part) => matchesSimpleSelector(part, el))) {
        matched = false;
      }
      idx = closeIdx + 1;
      continue;
    }
    if (s[idx] === '[') {
      const rest = s.slice(idx);
      const attrMatch = rest.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]/);
      if (!attrMatch) {
        throw new Error(`Unsupported attribute selector token at "${rest}" in: ${s}`);
      }
      const [, attr, val] = attrMatch;
      if (attr === 'role') {
        if (val === undefined ? el.role === undefined : el.role !== val) matched = false;
      } else if (attr === 'data-status') {
        if (val === undefined ? el.dataStatus === undefined : el.dataStatus !== val) matched = false;
      } else {
        throw new Error(`Unsupported attribute selector "[${attr}]" in: ${s}`);
      }
      idx += attrMatch[0].length;
      continue;
    }
    if (s[idx] === '.') {
      const clsMatch = s.slice(idx).match(/^\.([a-zA-Z0-9_-]+)/);
      if (!clsMatch) {
        throw new Error(`Unsupported class selector token at "${s.slice(idx)}" in: ${s}`);
      }
      if (!el.classes.has(clsMatch[1])) matched = false;
      idx += clsMatch[0].length;
      continue;
    }
    if (idx === 0) {
      const tagMatch = s.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
      if (tagMatch) {
        if (el.tag !== tagMatch[0]) matched = false;
        idx += tagMatch[0].length;
        continue;
      }
    }
    throw new Error(`Unsupported selector token at "${s.slice(idx)}" in: ${s}`);
  }
  return matched;
}

export function resolveCustomProp(rules, el, propName) {
  let ownValue;
  for (const rule of rules) {
    if (!Object.hasOwn(rule.declarations, propName)) continue;
    if (splitSelectors(rule.selector).some((sel) => matchesSimpleSelector(sel, el))) {
      ownValue = rule.declarations[propName];
    }
  }
  if (ownValue !== undefined) return ownValue;
  return el.parent ? resolveCustomProp(rules, el.parent, propName) : undefined;
}
