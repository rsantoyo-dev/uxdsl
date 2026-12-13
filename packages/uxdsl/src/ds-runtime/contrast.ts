import { DEFAULT_BREAKPOINTS, BreakpointMap, getToneFamilies } from '../language';
import { foundationBlocks } from '../foundations';
import { inspectEdgeTheme } from '../edges';
import { inspectShadowTheme } from '../shadows';
import { inspectSurfaceTheme, surfaceDeclarations, getSurfaceTokens } from '../surfaces';
import { getButtonTokens, buttonDeclarations, inspectButtonTheme } from '../buttons';
import { getInputTokens, inputDeclarations, inspectInputTheme } from '../inputs';
import { deepMergeTheme } from './theme-validate';

/**
 * The accessibility contrast gate (`checkThemeContrast`), also behind
 * `uxdsl theme --contrast`.
 *
 * Deliberately does not implement its own color/theme resolution: every
 * pair checked here comes from calling the *same* functions the real
 * compiler calls (`surfaceDeclarations`, `buttonDeclarations`,
 * `inputDeclarations`, `inspectSurfaceTheme`/`inspectButtonTheme`/
 * `inspectInputTheme`, `generateFoundationCss`) — never a hand-written
 * list of pairs, and never a second parser that could drift from what
 * PostCSS/the runtime actually emit: checking CSS the engine does not emit
 * would prove nothing, so every accessor below reaches into an existing
 * engine module instead of re-deriving anything.
 *
 * What this checks, precisely (see `ContrastReport` below for what it
 * does not): for every Surface/Button/Input role, for every tone
 * `getToneFamilies` recognizes (plus the untoned/primary default), for
 * every state the role/family defines (including the implicit "base"),
 * for both light and (if `modes.dark` exists) dark mode, for the width of
 * every configured breakpoint:
 *   - text color vs. its effective background (4.5:1, WCAG 1.4.3);
 *   - input placeholder color vs. its effective background (4.5:1 — WCAG
 *     itself is more permissive about placeholder text specifically; the
 *     gate holds it to the normal-text threshold, not a relaxed one);
 *   - border/underline color vs. the theme's ambient page background,
 *     `palette.surface.main` (3:1, WCAG 1.4.11 non-text contrast).
 *
 * "Effective background": a role's own `background` field if it resolves
 * to something opaque; otherwise (transparent, or a resolved alpha < 1)
 * the ambient page background, `palette.surface.main`, composited
 * underneath. Border/underline are checked only against that same ambient
 * background (the outer, page-facing side of the component boundary) —
 * not also against the component's own inner background — a deliberate
 * simplification ("every role on surface.main"), stated here rather than
 * silently assumed.
 */

// ---------------------------------------------------------------------
// Color primitives — parsing, luminance, contrast ratio, compositing.
// Pure, theme-independent; the only place actual color math happens.
// ---------------------------------------------------------------------

interface RGBA { r: number; g: number; b: number; a: number }

function clamp01(n: number): number { return Math.min(1, Math.max(0, n)); }

function parseHex(input: string): RGBA | null {
  const hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    const [r, g, b] = hex.split('').map((c) => parseInt(c + c, 16));
    return { r, g, b, a: 1 };
  }
  if (/^[0-9a-f]{4}$/i.test(hex)) {
    const [r, g, b, a] = hex.split('').map((c) => parseInt(c + c, 16));
    return { r, g, b, a: clamp01(a / 255) };
  }
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }
  if (/^[0-9a-f]{8}$/i.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: clamp01(parseInt(hex.slice(6, 8), 16) / 255),
    };
  }
  return null;
}

function parseFunctional(input: string): RGBA | null {
  const match = input.trim().match(/^(rgba?|hsla?)\(([^)]*)\)$/i);
  if (!match) return null;
  const kind = match[1].toLowerCase();
  const parts = match[2].split(/[\s,/]+/).filter(Boolean);
  const num = (part: string, isAlpha = false): number => {
    if (part.endsWith('%')) return parseFloat(part) / 100 * (isAlpha ? 1 : 255);
    return parseFloat(part);
  };
  if (kind.startsWith('rgb')) {
    if (parts.length < 3) return null;
    const [r, g, b] = [num(parts[0]), num(parts[1]), num(parts[2])];
    const a = parts.length > 3 ? clamp01(num(parts[3], true)) : 1;
    if ([r, g, b].some((n) => !Number.isFinite(n))) return null;
    return { r: clamp01(r / 255) * 255, g: clamp01(g / 255) * 255, b: clamp01(b / 255) * 255, a };
  }
  if (kind.startsWith('hsl')) {
    if (parts.length < 3) return null;
    const h = ((parseFloat(parts[0]) % 360) + 360) % 360;
    const s = clamp01(parseFloat(parts[1]) / 100);
    const l = clamp01(parseFloat(parts[2]) / 100);
    const a = parts.length > 3 ? clamp01(num(parts[3], true)) : 1;
    if (![h, s, l].every(Number.isFinite)) return null;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let [r1, g1, b1] = [0, 0, 0];
    if (h < 60) [r1, g1, b1] = [c, x, 0];
    else if (h < 120) [r1, g1, b1] = [x, c, 0];
    else if (h < 180) [r1, g1, b1] = [0, c, x];
    else if (h < 240) [r1, g1, b1] = [0, x, c];
    else if (h < 300) [r1, g1, b1] = [x, 0, c];
    else [r1, g1, b1] = [c, 0, x];
    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255, a };
  }
  return null;
}

/** Parses a literal CSS color (hex, rgb()/rgba(), hsl()/hsla(), the
 * `transparent` keyword). Not a general CSS color parser — named colors
 * (`red`, `black`, ...) and newer color spaces (`oklch()`, `color()`) are
 * deliberately unsupported: this theme never emits them, and silently
 * guessing a value for one this engine cannot actually verify would be
 * worse than reporting it `unresolved`. */
export function parseLiteralColor(input: string): RGBA | null {
  const value = input.trim();
  if (/^transparent$/i.test(value)) return { r: 0, g: 0, b: 0, a: 0 };
  if (value.startsWith('#')) return parseHex(value);
  return parseFunctional(value);
}

/** WCAG relative luminance (sRGB -> linear -> weighted sum). */
export function relativeLuminance(color: { r: number; g: number; b: number }): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b);
}

/** WCAG contrast ratio, 1:1 (identical) to 21:1 (black on white). */
export function contrastRatio(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Standard "source over" alpha compositing: `fg` painted on top of an
 * opaque `bg`. `fg.a === 1` returns `fg` unchanged. */
export function compositeOver(fg: RGBA, bg: { r: number; g: number; b: number }): { r: number; g: number; b: number } {
  return {
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
  };
}

// ---------------------------------------------------------------------
// Resolving a *compiled* UXDSL value expression (already past
// presetValueToCss — `var(...)`, `color-mix(...)`, or a literal) down to
// a concrete color, against a flat map of every custom property this
// theme's real generators emit at one (mode, viewport) pair.
// ---------------------------------------------------------------------

type ResolvedColor = { ok: true; color: RGBA } | { ok: false; reason: string };

const MAX_VAR_CHASE = 25; // generous; a real cycle is the only way to hit this.

/** Extracts the color-looking token from a border/underline shorthand
 * (`"1px solid var(--x)"`, `"1px solid #112233"`, `"none"`). Walks
 * space-separated (top-level) tokens right-to-left and returns the first
 * one that looks like a color reference — width (`1px`) and style
 * (`solid`/`dashed`/`none`) keywords never do. `"none"` alone (no color
 * at all) resolves as fully transparent, matching how a browser paints
 * no visible border. */
/** A value's whitespace-separated parts. A var()/color-mix() call may itself
 * contain spaces/commas; split only on whitespace *outside* balanced
 * parentheses. */
function topLevelTokens(value: string): string[] {
  const tokens: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (current) tokens.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function extractBorderColorToken(shorthand: string): string {
  const trimmed = shorthand.trim();
  if (/^none$/i.test(trimmed)) return 'transparent';
  const tokens = topLevelTokens(trimmed);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    if (/^(var|color-mix)\(/i.test(token) || /^#[0-9a-f]+$/i.test(token) || /^(rgba?|hsla?)\(/i.test(token) || /^transparent$/i.test(token)) {
      return token;
    }
  }
  return trimmed; // best-effort fallback; resolveExpression will report it unresolved if it truly isn't a color.
}

/** An edge as the cascade leaves it: the shorthand that draws it and, when a
 * color longhand follows that shorthand, the color it is painted in. */
interface Edge { shorthand: string; color?: string }
/** `all` is the border on every side; `bottom` an Input's underline. */
interface Edges { all?: Edge; bottom?: Edge }

/** Applies one rule's declarations, in the order they are emitted, to the
 * edges the rules before it left — what a browser does with `border`,
 * `border-color`, `border-bottom` and `border-bottom-color`: a shorthand
 * replaces the edge and resets its color, a color longhand recolors the edge
 * that is there, and `border` takes the bottom edge back from an underline. */
function cascadeEdges(edges: Edges, declarations: Record<string, string>): Edges {
  let { all, bottom } = edges;
  for (const property of Object.keys(declarations)) {
    const value = declarations[property];
    if (property === 'border') {
      all = { shorthand: value };
      bottom = undefined;
    } else if (property === 'border-color') {
      if (all) all = { shorthand: all.shorthand, color: value };
      if (bottom) bottom = { shorthand: bottom.shorthand, color: value };
    } else if (property === 'border-bottom') {
      bottom = { shorthand: value };
    } else if (property === 'border-bottom-color') {
      if (bottom) bottom = { shorthand: bottom.shorthand, color: value };
      else if (all) bottom = { shorthand: all.shorthand, color: value };
    }
  }
  return { all, bottom };
}

/** The text a `var()` chain ends in (`var(--uxdsl__surface__flat-border)` →
 * `var(--uxdsl__border__0)` → `none`), or the expression itself. */
function chaseVar(expr: string, varMap: Record<string, string>): string {
  let value = expr.trim();
  for (let depth = 0; depth < MAX_VAR_CHASE; depth++) {
    const match = value.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]*))?\)$/);
    if (!match) return value;
    if (Object.prototype.hasOwnProperty.call(varMap, match[1])) value = varMap[match[1]].trim();
    else if (match[2] !== undefined) value = match[2].trim();
    else return value;
  }
  return value;
}

/** The expression an edge's color is read from: the color longhand that
 * follows its shorthand, else the shorthand itself. A shorthand whose style
 * is `none` draws nothing, whatever a longhand says: it stays the answer,
 * and resolves as transparent. */
function edgeColorExpression(edge: Edge | undefined, varMap: Record<string, string>): string | undefined {
  if (!edge) return undefined;
  if (edge.color === undefined) return edge.shorthand;
  return /(^|\s)(none|hidden)(\s|$)/i.test(chaseVar(edge.shorthand, varMap)) ? 'none' : edge.color;
}

/** Every expression an edge's color is read from: one, unless its color
 * longhand names its sides apart (`border-color: #fff #000`, two to four
 * values as CSS reads them). Each side that is drawn is checked: read as one
 * value, such a list would be measured by its last color alone and the other
 * sides would pass unseen. For the bottom edge, the list's bottom value. */
function edgeColorExpressions(edge: Edge | undefined, varMap: Record<string, string>, side: 'all' | 'bottom' = 'all'): Array<string | undefined> {
  const expr = edgeColorExpression(edge, varMap);
  if (expr === undefined || edge?.color === undefined || expr !== edge.color) return [expr];
  const sides = topLevelTokens(chaseVar(expr, varMap));
  if (sides.length < 2 || sides.length > 4) return [expr];
  if (side === 'bottom') return [sides.length < 3 ? sides[0] : sides[2]];
  return sides.filter((color, index) => sides.indexOf(color) === index);
}

function resolveVarCall(expr: string, varMap: Record<string, string>, depth: number): ResolvedColor {
  const match = expr.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]*))?\)$/);
  if (!match) return { ok: false, reason: `not a var() call: ${expr}` };
  const [, name, fallback] = match;
  if (Object.prototype.hasOwnProperty.call(varMap, name)) {
    return resolveExpression(varMap[name], varMap, depth + 1);
  }
  if (fallback !== undefined) return resolveExpression(fallback, varMap, depth + 1);
  return { ok: false, reason: `undefined custom property ${name}` };
}

function resolveColorMix(expr: string, varMap: Record<string, string>, depth: number): ResolvedColor {
  // Only the one shape presetValueToCss ever emits: color-mix(in srgb, X Y%, transparent)
  const match = expr.trim().match(/^color-mix\(\s*in\s+srgb\s*,\s*([\s\S]+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/i);
  if (!match) return { ok: false, reason: `unsupported color-mix() shape: ${expr}` };
  const [, base, percent] = match;
  const resolved = resolveExpression(base, varMap, depth + 1);
  if (!resolved.ok) return resolved;
  const p = clamp01(parseFloat(percent) / 100);
  return { ok: true, color: { ...resolved.color, a: resolved.color.a * p } };
}

/** Resolves any compiled UXDSL value expression — a bare `var()`, a
 * `var(x, fallback)` chain, `color-mix(in srgb, X Y%, transparent)`
 * (exactly what `presetValueToCss` emits for `palette(x, alpha)`), a
 * border/underline shorthand, or a literal color — down to a concrete
 * RGBA, or a disclosed `unresolved` reason. Never throws: an
 * unresolvable color fails the gate loudly, not silently. */
export function resolveExpression(expr: string, varMap: Record<string, string>, depth = 0): ResolvedColor {
  const value = expr.trim();
  if (!value) return { ok: false, reason: 'empty value' };
  if (depth > MAX_VAR_CHASE) return { ok: false, reason: `cycle or excessive chain resolving "${expr}"` };
  const literal = parseLiteralColor(value);
  if (literal) return { ok: true, color: literal };
  if (/^var\(/i.test(value)) return resolveVarCall(value, varMap, depth);
  if (/^color-mix\(/i.test(value)) return resolveColorMix(value, varMap, depth);
  // Not a bare color — try it as a border/underline shorthand ("1px solid X").
  const borderToken = extractBorderColorToken(value);
  if (borderToken !== value) return resolveExpression(borderToken, varMap, depth + 1);
  return { ok: false, reason: `cannot resolve "${expr}" to a color` };
}

// ---------------------------------------------------------------------
// Building the flat, per-(mode, viewport) custom-property map every
// resolution above reads from — entirely from the real generators.
// ---------------------------------------------------------------------

/** Every custom property the foundation blocks of `theme` declare, the last
 * declaration of a name winning — read from the blocks the generator builds,
 * not from parsing the CSS it would write. */
function foundationVariables(theme: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const block of foundationBlocks(theme)) {
    for (const [prop, value] of block.declarations) if (prop.startsWith('--')) out[prop] = value;
  }
  return out;
}

interface ModeMaps { palette: Record<string, string> }

function buildPaletteMaps(theme: Record<string, any>): { light: ModeMaps; dark: ModeMaps | null } {
  const light = foundationVariables({ ...theme, modes: undefined });
  const darkPalette = theme.modes?.dark?.palette;
  if (!darkPalette || typeof darkPalette !== 'object') return { light: { palette: light }, dark: null };
  // Same merge foundations.ts's own dark-mode block conceptually applies
  // (modes.dark.palette overlaid on the light palette, per key) — computed
  // here via the same deepMergeTheme the rest of the compiler uses, not a
  // hand-rolled merge, then run back through the real generator so the
  // resulting map comes from generateFoundationCss too, not a second
  // resolution path.
  const mergedDarkTheme = { ...theme, palette: deepMergeTheme(theme.palette || {}, darkPalette), modes: undefined };
  const dark = foundationVariables(mergedDarkTheme);
  return { light: { palette: light }, dark: { palette: dark } };
}

function viewportsOf(theme: Record<string, any>): number[] {
  const bps: BreakpointMap = { ...DEFAULT_BREAKPOINTS, ...(theme.breakpoints || {}) };
  return Array.from(new Set(Object.values(bps))).sort((a, b) => a - b);
}

// ---------------------------------------------------------------------
// Report shape, shared with `uxdsl theme --contrast`.
// ---------------------------------------------------------------------

type ContrastMode = 'light' | 'dark';
type ContrastPairKind = 'text' | 'placeholder' | 'border';
type ContrastFamily = 'surface' | 'button' | 'input';
/** What a pair's foreground was measured against: the role's `own`
 * background (opaque, or a translucent tint composited over the page), or the
 * `ambient` page background, `palette.surface.main` — every border/underline
 * pair, and the text of a role whose own background is transparent. */
type ContrastAgainst = 'own' | 'ambient';

export interface ContrastFailure {
  mode: ContrastMode;
  family: ContrastFamily;
  component: string;
  tone: string | null;
  state: string;
  pair: ContrastPairKind;
  background: string;
  against: ContrastAgainst;
  breakpoint: number;
  ratio: number | null; // null when unresolved
  required: number;
  reason: string;
}

/** An exact, per-pair exception: one (mode, family, component, tone, state,
 * pair) together with the resolved colors it was reviewed against. It stops
 * applying the moment either color changes. */
export interface ContrastExceptionRecord {
  id: string;
  mode: ContrastMode;
  family: string;
  component: string;
  tone: string | null;
  state: string;
  pair: ContrastPairKind;
  background: string;
  resolved: { foreground: string; background: string };
  reason: string;
}

/** A pattern exception: a *structural class*
 * of pairs rather than one pair — every failing pair of one tone family,
 * optionally narrowed. It exists for a finding that is a property of the role
 * and not of a color: a canvas-identity family (`surface`, `light`, `dark`)
 * used as a tone draws the page's own color on the page, whatever hex that
 * is, on every role, state and mode at once. Ninety-seven exact records would
 * say that less clearly than three patterns do, and would all go stale on the
 * next palette edit.
 *
 * `tone` is required — a pattern can never be "every failure" — and so is
 * `reason`. Every other key narrows the match; a key that is absent matches
 * anything. Unlike an exact record a pattern does not pin resolved colors,
 * which is exactly why it is reported pair by pair in `report.excepted`. */
export interface ContrastExceptionPattern {
  /** Optional; derived from the pattern's own keys (`tone:surface`) when absent. */
  id?: string;
  tone: string;
  mode?: ContrastMode;
  family?: ContrastFamily;
  component?: string;
  state?: string;
  pair?: ContrastPairKind;
  against?: ContrastAgainst;
  reason: string;
}

export type ContrastException = ContrastExceptionRecord | ContrastExceptionPattern;

export interface ContrastCheckedPair {
  mode: ContrastMode;
  family: ContrastFamily;
  component: string;
  tone: string | null;
  state: string;
  pair: ContrastPairKind;
  background: string;
  against: ContrastAgainst;
  breakpoint: number;
  ratio: number | null;
  required: number;
  exempt: boolean; // e.g. a disabled state: computed, reported, not held to the normative threshold.
}

/** A pair that fails its threshold and is covered by an exception. Same
 * shape as a failure, plus the `id` of the exception that covers it (the
 * exact record when both an exact record and a pattern match). */
export interface ContrastExceptedPair extends ContrastFailure {
  exception: string;
}

export interface ContrastReport {
  /** `true` iff zero non-exempted failures remain, no exception is stale,
   * invalid or duplicated, after exceptions are applied. Does NOT mean every
   * pair passed outright — an excepted or exempt failure still is one, just
   * not a blocking one. Every exception is listed in `exceptions`, and every
   * pair one of them covers in `excepted`, even when `passed` is `true`, so
   * a report can never silently imply "everything actually passed". */
  passed: boolean;
  failures: ContrastFailure[];
  /** Every exception supplied, exact or pattern: whether it matched at
   * least one failing pair, and how many it covered (`0` or `1` for an exact
   * record). `id` is the record's own, or the derived one for a pattern
   * written without it. */
  exceptions: Array<{ id: string; kind: 'pair' | 'pattern'; record: ContrastException; matched: boolean; covered: number }>;
  /** Every failing pair an exception covers — failing, listed, not
   * blocking. Never folded into "passing": `checked` still carries its real
   * ratio. */
  excepted: ContrastExceptedPair[];
  /** Problems with the exceptions list itself, not with the theme's
   * colors: a duplicate `id`, a malformed record, or an exception that
   * matched nothing (the recorded resolved colors do not occur in the
   * theme; a pattern that covers no failing pair) — each fails the gate, so
   * a stale exception can never silently keep "covering" a color that has
   * since changed. */
  exceptionIssues: string[];
  checked: ContrastCheckedPair[];
}

const AMBIENT_BACKGROUND_EXPRESSION = 'var(--uxdsl__palette__surface-main)';

function isOpaque(color: RGBA): boolean { return color.a >= 0.999; }

// ---------------------------------------------------------------------
// Exceptions: reading the list, telling the two kinds apart, matching.
// ---------------------------------------------------------------------

const PATTERN_KEYS = ['id', 'tone', 'mode', 'family', 'component', 'state', 'pair', 'against', 'reason'];
const PATTERN_NARROWING_KEYS = ['mode', 'family', 'component', 'state', 'pair', 'against'] as const;
const PATTERN_ENUMS: Record<string, string[]> = {
  mode: ['light', 'dark'],
  family: ['surface', 'button', 'input'],
  pair: ['text', 'placeholder', 'border'],
  against: ['own', 'ambient'],
};

interface PreparedException {
  id: string;
  kind: 'pair' | 'pattern';
  record: ContrastException;
  /** `false` for a malformed record: listed, reported in `exceptionIssues`, never applied. */
  usable: boolean;
  matched: boolean;
  covered: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function derivedPatternId(pattern: Record<string, unknown>): string {
  const parts = [`tone:${String(pattern.tone)}`];
  for (const key of PATTERN_NARROWING_KEYS) if (pattern[key] !== undefined) parts.push(`${key}=${String(pattern[key])}`);
  return parts.join(',');
}

/** Sorts the supplied list into exact records (they carry `resolved`) and
 * patterns (they do not), and validates the patterns. A pattern is validated
 * strictly because its failure mode is the dangerous one: a misspelled
 * narrowing key (`componnet`) would not narrow anything, and the pattern
 * would quietly cover a whole tone instead of the one role it named. */
function prepareExceptions(list: unknown, issues: string[]): PreparedException[] {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) {
    issues.push('invalid exceptions: expected an array of exception records');
    return [];
  }
  return list.map((raw, index): PreparedException => {
    const where = `exception #${index + 1}`;
    if (!isPlainObject(raw)) {
      issues.push(`invalid ${where}: expected an object`);
      return { id: where, kind: 'pair', record: raw as ContrastException, usable: false, matched: false, covered: 0 };
    }
    if (isPlainObject(raw.resolved)) {
      return { id: String(raw.id), kind: 'pair', record: raw as unknown as ContrastExceptionRecord, usable: true, matched: false, covered: 0 };
    }
    const problems: string[] = [];
    if (typeof raw.tone !== 'string' || !raw.tone) problems.push('a pattern needs `tone` (a palette family name); an exact record needs `resolved`');
    if (typeof raw.reason !== 'string' || !raw.reason.trim()) problems.push('a pattern needs a written `reason`');
    if (raw.id !== undefined && (typeof raw.id !== 'string' || !raw.id)) problems.push('`id` must be a nonempty string');
    for (const key of Object.keys(raw)) {
      if (PATTERN_KEYS.indexOf(key) === -1) problems.push(`unknown key "${key}" (a pattern accepts ${PATTERN_KEYS.join(', ')})`);
    }
    for (const key of PATTERN_NARROWING_KEYS) {
      const value = raw[key];
      if (value === undefined) continue;
      if (typeof value !== 'string' || !value) problems.push(`\`${key}\` must be a nonempty string`);
      else if (PATTERN_ENUMS[key] && PATTERN_ENUMS[key].indexOf(value) === -1) problems.push(`\`${key}\` must be one of ${PATTERN_ENUMS[key].join(', ')} (got "${value}")`);
    }
    const id = typeof raw.id === 'string' && raw.id ? raw.id : (typeof raw.tone === 'string' && raw.tone ? derivedPatternId(raw) : where);
    for (const problem of problems) issues.push(`invalid exception "${id}": ${problem}`);
    return { id, kind: 'pattern', record: raw as unknown as ContrastExceptionPattern, usable: problems.length === 0, matched: false, covered: 0 };
  });
}

interface MeasuredPair {
  mode: ContrastMode;
  family: ContrastFamily;
  component: string;
  tone: string | null;
  state: string;
  pair: ContrastPairKind;
  background: string;
  against: ContrastAgainst;
  foregroundHex: string | null;
  backgroundHex: string | null;
}

function exceptionCovers(exception: PreparedException, measured: MeasuredPair): boolean {
  if (!exception.usable) return false;
  if (exception.kind === 'pair') {
    const e = exception.record as ContrastExceptionRecord;
    return e.mode === measured.mode && e.family === measured.family && e.component === measured.component &&
      e.tone === measured.tone && e.state === measured.state && e.pair === measured.pair && e.background === measured.background &&
      measured.foregroundHex === e.resolved.foreground && measured.backgroundHex === e.resolved.background;
  }
  const p = exception.record as ContrastExceptionPattern;
  if (p.tone !== measured.tone) return false;
  for (const key of PATTERN_NARROWING_KEYS) {
    if (p[key] !== undefined && p[key] !== measured[key]) return false;
  }
  return true;
}

/**
 * Checks every text/placeholder/border pair this theme's Surface/Button/
 * Input engines actually define, in both light and (if present)
 * `modes.dark`, at every configured breakpoint width, against WCAG's
 * normal-text (4.5:1) and non-text (3:1, WCAG 1.4.11) thresholds.
 *
 * This is a compiled-output check, not a DOM/browser certification: it
 * verifies the *colors this theme resolves to*, not how an actual page
 * renders them (no layout, no stacking context, no `filter`/`mix-blend-mode`,
 * no arbitrary author CSS on top of what these engines emit). An
 * `unresolved` color always fails — it is never treated as a 0 ratio
 * (which would also fail, but for the wrong, silently-misleading reason)
 * or as an automatic pass.
 */
export function checkThemeContrast(
  theme: Record<string, any>,
  options: { exceptions?: ContrastException[] } = {}
): ContrastReport {
  const { light, dark } = buildPaletteMaps(theme);
  const toneFamilies = getToneFamilies(theme.palette || {});
  const viewports = viewportsOf(theme);
  const checked: ContrastCheckedPair[] = [];
  const failures: ContrastFailure[] = [];
  const excepted: ContrastExceptedPair[] = [];
  const exceptionIssues: string[] = [];
  const prepared = prepareExceptions(options.exceptions, exceptionIssues);
  // Enumerating every tone × breakpoint is how every state and every
  // responsive interval gets covered without
  // hand-picking which combinations matter — but most fields (e.g. a
  // 'contained'/'flat' surface's `border`, which surfaceDeclarations never
  // varies by tone; a color with no responsive expression at all) resolve
  // to the *identical* pair under many different (tone, breakpoint)
  // enumeration paths. Reporting each of those as a separate failure would
  // inflate one real problem into a dozen. Two (mode, family, component,
  // state, pair) checks that resolve to the exact same colors are the same
  // finding; this collapses them, keeping only the first (tone, breakpoint)
  // that produced it. A tone or breakpoint that genuinely changes the
  // resolved colors (e.g. 'outlined' role's tone-dependent border) still
  // produces its own distinct entry, since its signature differs for real.
  //
  // The outcome is remembered with the signature for one reason: a pattern
  // exception is per tone, and the signature is not. If the same colors fail
  // under an excepted tone first and under a tone no exception covers later,
  // collapsing the second into the first would let the pattern excuse a tone
  // it never named. That repeat is recorded as a failure of its own instead.
  const seenSignatures: Record<string, 'pass' | 'exempt' | 'fail' | 'excepted'> = {};

  const modes: Array<{ mode: ContrastMode; paletteMap: Record<string, string> }> = [{ mode: 'light', paletteMap: light.palette }];
  if (dark) modes.push({ mode: 'dark', paletteMap: dark.palette });

  for (const { mode, paletteMap } of modes) {
    const ambient = resolveExpression(AMBIENT_BACKGROUND_EXPRESSION, paletteMap);

    for (const viewport of viewports) {
      // Buttons'/inputs' own `base` declarations are exactly
      // `surfaceDeclarations(theme, pack.surface, tone)` (control-engine.ts's
      // `composed`) — their var references point at `--uxdsl__surface__*`
      // custom properties, not `--uxdsl__button__*`/`--uxdsl__input__*` ones.
      // Every map below needs the surface layer merged in too, or every
      // base-state field resolves to "undefined custom property".
      const surfaceVars = inspectSurfaceTheme(theme, viewport);
      const edgeVars = inspectEdgeTheme(theme, viewport);
      const shadowVars = inspectShadowTheme(theme, viewport);
      const surfaceMap = { ...paletteMap, ...surfaceVars, ...edgeVars, ...shadowVars };
      const buttonMap = { ...paletteMap, ...surfaceVars, ...edgeVars, ...shadowVars, ...inspectButtonTheme(theme, viewport) };
      const inputMap = { ...paletteMap, ...surfaceVars, ...edgeVars, ...shadowVars, ...inspectInputTheme(theme, viewport) };

      // `against` says which of the two the pair is really measured on: the
      // role's own background (opaque, or a translucent tint over the page),
      // or the page itself showing through a transparent/unresolvable one.
      const effectiveBackground = (bgExpr: string, varMap: Record<string, string>): { color: ResolvedColor; against: ContrastAgainst } => {
        const resolved = resolveExpression(bgExpr, varMap);
        if (resolved.ok && isOpaque(resolved.color)) return { color: resolved, against: 'own' };
        if (!ambient.ok) return { color: ambient, against: 'ambient' };
        if (!resolved.ok || resolved.color.a === 0) return { color: { ok: true, color: { ...ambient.color, a: 1 } }, against: 'ambient' }; // fully transparent bg: page shows through entirely.
        return { color: { ok: true, color: { ...compositeOver(resolved.color, ambient.color), a: 1 } }, against: 'own' };
      };
      const onAmbient: { color: ResolvedColor; against: ContrastAgainst } = { color: ambient, against: 'ambient' };

      const record = (entry: {
        family: ContrastFamily;
        component: string;
        tone: string | null;
        state: string;
        pair: ContrastPairKind;
        fgExpr: string | undefined;
        bg: { color: ResolvedColor; against: ContrastAgainst };
        backgroundLabel: string;
        varMap: Record<string, string>;
        exempt?: boolean;
      }) => {
        const required = entry.pair === 'border' ? 3 : 4.5;
        const bgColor = entry.bg.color;
        const base = { mode, family: entry.family, component: entry.component, tone: entry.tone, state: entry.state, pair: entry.pair, background: entry.backgroundLabel, against: entry.bg.against, breakpoint: viewport, required };
        if (!entry.fgExpr) return; // field not defined for this role/state at all — nothing to check, not a failure.
        const fg = resolveExpression(entry.fgExpr, entry.varMap);
        // WCAG 1.4.11 requires a *visible* non-text boundary to be
        // distinguishable from what's around it — it does not require a
        // role that deliberately draws no border ('flat''s `border: none`,
        // 'underline''s `border: none` in favor of its own `underline`
        // field) to have one. Without this, "no border" always scored a
        // perfect, meaningless 1:1 ratio against itself (transparent
        // composited onto the ambient background *is* the ambient
        // background), which is not a contrast failure — it is the
        // absence of the thing being measured.
        if (entry.pair === 'border' && fg.ok && fg.color.a === 0) return;
        let ratio: number | null = null;
        let reason = '';
        if (!fg.ok) reason = fg.reason;
        else if (!bgColor.ok) reason = bgColor.reason;
        else {
          const composited = isOpaque(fg.color) ? fg.color : compositeOver(fg.color, bgColor.color);
          ratio = contrastRatio(composited, bgColor.color);
        }
        const fgSignature = fg.ok ? rgbToHex(fg.color) + (fg.color.a < 1 ? `@${fg.color.a.toFixed(3)}` : '') : `unresolved:${fg.reason}`;
        const bgSignature = bgColor.ok ? rgbToHex(bgColor.color) : `unresolved:${bgColor.reason}`;
        const signature = [mode, entry.family, entry.component, entry.state, entry.pair, fgSignature, bgSignature].join('|');
        const seen = Object.prototype.hasOwnProperty.call(seenSignatures, signature) ? seenSignatures[signature] : undefined;
        // Only an excepted finding is looked at again: every other outcome is
        // the same whichever tone produced these colors.
        if (seen !== undefined && seen !== 'excepted') return;
        const passes = ratio !== null && ratio >= required;
        if (passes || entry.exempt) {
          // A disabled state is computed and listed, never blocking — and so
          // never something an exception has to, or can, cover.
          seenSignatures[signature] = passes ? 'pass' : 'exempt';
          checked.push({ ...base, ratio, exempt: !!entry.exempt });
          return;
        }
        const measured: MeasuredPair = { ...base, foregroundHex: fg.ok ? rgbToHex(fg.color) : null, backgroundHex: bgColor.ok ? rgbToHex(bgColor.color) : null };
        const covering = prepared.filter((exception) => exceptionCovers(exception, measured));
        for (const exception of covering) exception.matched = true;
        // The same colors, already listed as excepted under an earlier tone
        // and covered for this tone too: one finding, credited to both.
        if (seen === 'excepted' && covering.length) return;
        checked.push({ ...base, ratio, exempt: false });
        const failure: ContrastFailure = { ...base, ratio, reason: reason || `${ratio!.toFixed(2)}:1 < ${required}:1` };
        if (covering.length) {
          // Attributed to the first exception in the list that covers it, so
          // the `covered` counts add up to exactly `excepted.length`.
          covering[0].covered++;
          excepted.push({ ...failure, exception: covering[0].id });
          seenSignatures[signature] = 'excepted';
          return;
        }
        failures.push(failure);
        seenSignatures[signature] = 'fail';
      };

      // Surfaces: no states of their own.
      for (const role of Object.keys(getSurfaceTokens(theme))) {
        for (const tone of [null, ...toneFamilies]) {
          const decl = surfaceDeclarations(theme, role, tone || '');
          const bg = effectiveBackground(decl.background, surfaceMap);
          record({ family: 'surface', component: role, tone, state: 'base', pair: 'text', fgExpr: decl.color, bg, backgroundLabel: 'own-bg-or-ambient', varMap: surfaceMap });
          for (const fgExpr of edgeColorExpressions(cascadeEdges({}, decl).all, surfaceMap)) {
            record({ family: 'surface', component: role, tone, state: 'base', pair: 'border', fgExpr, bg: onAmbient, backgroundLabel: 'ambient', varMap: surfaceMap });
          }
        }
      }

      // Buttons: base + every declared state, per tone.
      for (const role of Object.keys(getButtonTokens(theme))) {
        for (const tone of [null, ...toneFamilies]) {
          const { base, states } = buttonDeclarations(theme, role, tone || '');
          const byState: Record<string, Record<string, string>> = { base, ...states };
          let running: Record<string, string> = {};
          let edges: Edges = {};
          for (const [state, fields] of Object.entries(byState)) {
            running = { ...running, ...fields }; // CSS cascade: a state only overrides what it sets.
            edges = cascadeEdges(edges, fields);
            const bg = effectiveBackground(running.background, buttonMap);
            record({ family: 'button', component: role, tone, state, pair: 'text', fgExpr: running.color, bg, backgroundLabel: 'own-bg-or-ambient', varMap: buttonMap, exempt: state === 'disabled' });
            for (const fgExpr of edgeColorExpressions(edges.all, buttonMap)) {
              record({ family: 'button', component: role, tone, state, pair: 'border', fgExpr, bg: onAmbient, backgroundLabel: 'ambient', varMap: buttonMap, exempt: state === 'disabled' });
            }
          }
        }
      }

      // Inputs: base + every declared state, per tone; placeholder too.
      for (const role of Object.keys(getInputTokens(theme))) {
        for (const tone of [null, ...toneFamilies]) {
          const { base, states } = inputDeclarations(theme, role, tone || '');
          const byState: Record<string, Record<string, string>> = { base, ...states };
          let running: Record<string, string> = {};
          let edges: Edges = {};
          for (const [state, fields] of Object.entries(byState)) {
            running = { ...running, ...fields };
            edges = cascadeEdges(edges, fields);
            const bg = effectiveBackground(running.background, inputMap);
            const exempt = state === 'disabled';
            record({ family: 'input', component: role, tone, state, pair: 'text', fgExpr: running.color, bg, backgroundLabel: 'own-bg-or-ambient', varMap: inputMap, exempt });
            record({ family: 'input', component: role, tone, state, pair: 'placeholder', fgExpr: running.placeholder, bg, backgroundLabel: 'own-bg-or-ambient', varMap: inputMap, exempt });
            for (const fgExpr of edgeColorExpressions(edges.all, inputMap)) {
              record({ family: 'input', component: role, tone, state, pair: 'border', fgExpr, bg: onAmbient, backgroundLabel: 'ambient', varMap: inputMap, exempt });
            }
            // The underline is the bottom edge, declared as `border-bottom`.
            if (edges.bottom) {
              record({ family: 'input', component: role, tone, state, pair: 'border', fgExpr: edgeColorExpressions(edges.bottom, inputMap, 'bottom')[0], bg: onAmbient, backgroundLabel: 'ambient', varMap: inputMap, exempt });
            }
          }
        }
      }
    }
  }

  const exceptions = prepared.map(({ id, kind, record, matched, covered }) => ({ id, kind, record, matched, covered }));
  // Object, not Map: a bare `for...of` over a Map/Set needs
  // --downlevelIteration or an ES2015+ target — this file gets bundled
  // straight from source by consumers targeting ES5 (the Next.js
  // playground's own next.config.js aliases uxdsl/* to this
  // package's TypeScript source, "to consume current engine source, not a
  // stale local dist"), so every iteration here stays array-based, the
  // same convention the rest of this package's src/ already follows.
  const idCounts: Record<string, number> = {};
  for (const e of prepared) idCounts[e.id] = (idCounts[e.id] || 0) + 1;
  for (const [id, count] of Object.entries(idCounts)) if (count > 1) exceptionIssues.push(`duplicate exception id "${id}" (${count} entries)`);
  for (const e of prepared) {
    if (!e.usable || e.matched) continue; // a malformed record already has its own issue.
    exceptionIssues.push(e.kind === 'pattern'
      ? `stale exception "${e.id}": the pattern matches no failing pair`
      : `stale exception "${e.id}": no longer matches any failing pair with its recorded resolved colors`);
  }
  return { passed: failures.length === 0 && exceptionIssues.length === 0, failures, exceptions, excepted, exceptionIssues, checked };
}

function rgbToHex(c: { r: number; g: number; b: number }): string {
  const h = (n: number) => Math.round(clamp01(n / 255) * 255).toString(16).padStart(2, '0');
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}
