// Every `UXD_*` code with its meaning and fix (DIAGNOSTIC_CATALOG), and the
// helpers that build diagnostics: `diagnostic()` refuses a code the catalog
// does not list, and the "did you mean" suggestions are computed here.

import type { Node } from 'postcss';

const CODE_PATTERN = /^(UXD_[A-Z0-9_]+):/;

/** Who produces a code: the PostCSS compiler, the theme validator and engines
 * (both CSS paths), the browser runtime (returned on a result, never thrown),
 * or compile()'s Sass stage before the plugin (protect and Dart Sass). */
export type DiagnosticOwner = 'compiler' | 'theme' | 'runtime' | 'core';

export interface DiagnosticEntry {
  /** One line: what the code means. */
  meaning: string;
  /** One line: what to do about it. */
  fix: string;
  owner: DiagnosticOwner;
}

const entry = (owner: DiagnosticOwner, meaning: string, fix: string): DiagnosticEntry => Object.freeze({ owner, meaning, fix });
const compiler = (meaning: string, fix: string) => entry('compiler', meaning, fix);
const theme = (meaning: string, fix: string) => entry('theme', meaning, fix);
const runtime = (meaning: string, fix: string) => entry('runtime', meaning, fix);
const core = (meaning: string, fix: string) => entry('core', meaning, fix);

/** "A Surface", "An Input": the family's name with its article. */
const a = (what: string, capital = true) => `${capital ? 'A' : 'a'}${/^[AEIOU]/.test(what) ? 'n' : ''} ${what}`;

/** The per-family codes the preset engine composes (`<FAMILY>_MAP`, `_VALUE`, …). `path` is
 *  the family's key in the theme; `items` and `shape` say what the family is an object of
 *  (tokens holding a string, or roles holding an object). */
function presetFamily(owner: DiagnosticOwner, prefix: string, what: string, path: string, items = `${what} tokens`, shape = '{ "key": "value" }'): Record<string, DiagnosticEntry> {
  return {
    [`${prefix}_MAP`]: entry(owner, `\`${path}\` is not an object of ${items}.`, `Write \`${path}\` as ${shape}.`),
    [`${prefix}_VALUE`]: entry(owner, `${a(what)} token's value is empty, not a string, has unclosed parentheses or names a breakpoint the theme does not have.`, 'Give the token a nonempty CSS value or responsive expression over the theme\'s breakpoints.'),
    [`${prefix}_BASE`]: entry(owner, `A responsive ${what} token has no value at the base breakpoint.`, 'Add the base breakpoint\'s group, e.g. xs(…), so every width has a value.'),
    [`${prefix}_NAME_COLLISION`]: entry(owner, `Two different ${what} keys compile to the same CSS custom property name.`, 'Rename one of the two keys.'),
    [`${prefix}_VIEWPORT`]: entry(owner, `inspect*Theme was given a width that is not a non-negative number.`, 'Pass a viewport width in pixels, 0 or more.'),
  };
}

/**
 * The frozen catalog of every `UXD_*` code — one line of meaning and one line
 * of fix each — that the compiler, the theme validator and engines, the
 * browser runtime and `compile()` can produce. A code is produced only if it
 * is listed here (`diagnostic()` refuses an uncatalogued one), and
 * `test/diagnostics-catalog.test.js` keeps the list exact: every code the
 * sources emit is in it, every entry is emitted somewhere and asserted by a
 * test. The playground's /docs/diagnostics page renders this object.
 */
export const DIAGNOSTIC_CATALOG: Readonly<Record<string, DiagnosticEntry>> = Object.freeze({
  // --- the theme (validateTheme and the engines; both CSS paths) ---------------
  UXD_THEME_INVALID: theme('A theme leaf or key is structurally wrong: a value that is not a nonempty string, a closed key, a name outside ^[a-z][a-z0-9-]*$, a `;`/`{`/`}` or unbalanced parentheses in a value, or the removed flat `typography` family.', 'Fix the value at the key path the message names; strings only, lowercase names, text roles under `typography_details`.'),
  UXD_THEME_FAMILY: theme('A top-level theme key is not a family the compiler reads (a warning: nothing compiles it).', 'Check the spelling against KNOWN_THEME_FAMILIES, or remove the key.'),
  UXD_SPACING_KEY: theme('A `spacing` key uses the removed `space-` prefix.', 'Write the bare key: "1" instead of "space-1"; it is referenced as space(1).'),
  UXD_FOUNDATION_NAME_COLLISION: theme('Two Palette, Color or Spacing entries compile to the same CSS custom property name.', 'Rename one of the two entries.'),
  UXD_BP_INVALID: theme('The breakpoint map is invalid: no zero-width base, a negative or non-finite width, or two breakpoints with the same width.', 'Give `breakpoints` one entry at 0 and distinct non-negative pixel widths.'),
  UXD_VALUE: theme('A responsive expression is empty, unclosed, or uses a function that is neither a breakpoint nor a known CSS function.', 'Write `xs(…) md(…)` over the theme\'s breakpoint names around CSS values.'),
  UXD_DENSITY_MAP: theme('`densities` is not an object.', 'Write `densities` as { "key": "xs(space(1)) md(space(2))" }.'),
  UXD_DENSITY_VALUE: theme('A Density token\'s value is empty, not a string or contains `;`/`{`/`}`.', 'Give the token a nonempty responsive expression over Spacing.'),
  UXD_DENSITY_KEY: theme('A Density key is not a plain identifier.', 'Use lowercase letters, digits and hyphens.'),
  UXD_DENSITY_BASE: theme('A Density token has no value at the base breakpoint.', 'Add the base group, e.g. xs(space(1)).'),
  UXD_TYPO_DETAILS: theme('`typography_details` is not an object of roles.', 'Write `typography_details` as { "role": { "fontSize": "…" } }.'),
  UXD_TYPO_ROLE: theme('A typography role name is not lowercase-with-hyphens or its value is not an object.', 'Name the role ^[a-z][a-z0-9-]*$ and give it an object of fields.'),
  UXD_TYPO_FIELD: theme('A typography field is not one of fontFamily, fontSize, lineHeight, fontWeight, letterSpacing, textTransform, textDecoration, fontStyle, marginBlockStart, marginBlockEnd, or its value is empty.', 'Use one of the ten fields with a nonempty string value.'),
  UXD_TYPO_BASE: theme('A responsive typography field has no value at the base breakpoint.', 'Add the base group, e.g. xs(space(7)).'),
  UXD_SURFACE_ROLE: theme('A Surface role name is not lowercase-with-hyphens or its value is not an object.', 'Name the role ^[a-z][a-z0-9-]*$ and give it an object of fields.'),
  UXD_SURFACE_FIELD: theme('A Surface field is not one of padding, radius, bg, color, border, border-color, shadow.', 'Use one of the seven fields.'),
  UXD_SURFACE_SIZE: theme('A directive\'s numeric size names a key that Density or Radius does not define.', 'Use a size both `densities` and `radii` define, or omit it.'),
  UXD_SURFACE_TONE: theme('The tone named by @ds-surface is not a Palette family with main, dark and contrast.', 'Name a tone family (the message lists them), or omit the tone.'),
  UXD_SURFACE_ARGUMENT: compiler('@ds-surface is not written as @ds-surface(role [tone] [size] [radius(k)] [shadow(k)]).', 'Put the parentheses directly after the name, separate arguments with spaces, the role first, each override once.'),
  UXD_SURFACE_REFERENCE: theme('@ds-surface or a Surface value names a role, radius, border or shadow that does not exist.', 'Use a defined role or token; for a role the message lists what exists.'),
  ...presetFamily('theme', 'UXD_SURFACE', 'Surface', 'surfaces', 'Surface roles', '{ "role": { "field": "value" } }'),
  ...presetFamily('theme', 'UXD_EDGE', 'Border/Radius', 'borders` or `radii'),
  UXD_EDGE_REFERENCE: compiler('radius(k) or border(k) names a token the theme does not define.', 'Use a defined key or the keywords pill/circle; the message lists them.'),
  UXD_EDGE_ARGUMENT: compiler('radius() or border() was given no argument or more than one.', 'Write radius(k) / border(k); set border-color or border-style as declarations after border: border(k).'),
  ...presetFamily('theme', 'UXD_SHADOW', 'Shadow', 'shadows'),
  UXD_SHADOW_REFERENCE: compiler('shadow(k) names a token the theme does not define.', 'Use a defined shadow key; the message lists them.'),
  UXD_SHADOW_ARGUMENT: compiler('shadow() was given no argument or more than one.', 'Write shadow(k).'),
  ...controlFamily('UXD_BUTTON', 'Button', 'buttons', '@ds-button'),
  ...controlFamily('UXD_INPUT', 'Input', 'inputs', '@ds-input'),
  UXD_TONE_CONTEXT: theme('tone() appears outside a Button or Input theme value.', 'Use tone(main|dark|contrast) only in `buttons`/`inputs` values; in a stylesheet name the tone through @ds-button(role tone).'),
  // --- the compiler (author declarations and directives) ---------------------
  UXD_TOKEN_KEY: compiler('A token function\'s key is quoted, contains a dot where none is allowed, or is not a bare word.', 'Write the key as a bare word: space(1), density(section).'),
  UXD_TOKEN_ALPHA: compiler('The alpha of palette() or color() is not a number between 0 and 1.', 'Write palette(primary, 0.5) with an alpha from 0 to 1.'),
  UXD_SPACE_ARGUMENT: compiler('space() was given no argument or more than one.', 'Write space(k).'),
  UXD_SPACE_REFERENCE: compiler('space(k) names a Spacing key the theme does not define.', 'Use a defined key; the message lists them and suggests a close one.'),
  UXD_DENSITY_ARGUMENT: compiler('density() was given no argument or more than one.', 'Write density(k).'),
  UXD_DENSITY_REFERENCE: compiler('density(k) names a Density key the theme does not define.', 'Use a defined key; the message lists them.'),
  UXD_PALETTE_ARGUMENT: compiler('palette() was given no argument or more than a key and an alpha.', 'Write palette(family[.variant][, alpha]).'),
  UXD_PALETTE_REFERENCE: compiler('palette() names a family or variant the theme does not define.', 'Use a defined family and variant; the message lists them and suggests a close one.'),
  UXD_PALETTE_SYNTAX: compiler('A palette() argument uses the removed dashed spelling or is not family[.variant].', 'Write palette(family.variant), e.g. palette(primary.main).'),
  UXD_COLOR_ARGUMENT: compiler('color() was given no argument or more than a key and an alpha.', 'Write color(family[.shade][, alpha]).'),
  UXD_COLOR_REFERENCE: compiler('color() names a family or shade the theme does not define.', 'Use a defined family and shade; the message lists them.'),
  UXD_COLOR_SYNTAX: compiler('A color() argument uses the removed dashed spelling or is not family[.shade].', 'Write color(family.shade), e.g. color(gray.300).'),
  UXD_SYNTAX_REMOVED: compiler('A spelling the language removed: rounded(), elevation(), densities() or radius(full).', 'Write radius(k), shadow(k), density(k) or radius(pill); the message names the replacement.'),
  UXD_FUNCTION_UNKNOWN: compiler('A function, in a declaration or a theme value, that is neither a CSS function the compiler knows nor a UXDSL one but is spelled close to one: a near-miss of a token function, tone() or a breakpoint (palete(), densty(), colr()), or a spelling people write for one (spacing(), colour(), pallete(), radii(), borders(), shadows()).', 'Write the function the message suggests; a real CSS function the compiler does not know is left untouched, and a vendor-prefixed one (-webkit-…) always is.'),
  UXD_THEME_BLOCK_REMOVED: compiler('A `@theme { … }` block: in-stylesheet token packs were removed.', 'Define the tokens in the theme JSON under densities, radii, borders, shadows, surfaces, buttons or inputs.'),
  UXD_OPTION_REMOVED: compiler('An option that no longer exists was passed to the PostCSS plugin, compile(), the Vite plugin or the webpack loader (a warning; the option is ignored).', 'Remove the option: breakpoints live in the theme, variable names are the --uxdsl__ contract, and the theme is emitted where `@uxdsl theme;` is written.'),
  UXD_DIRECTIVE_UNKNOWN: compiler('An at-rule in the reserved ds/ds-* namespace is not one of the four directives.', 'Use @ds-surface, @ds-button, @ds-input or @ds-typo; the message suggests the closest when the name is a near miss.'),
  UXD_DIRECTIVE_CONTEXT: compiler('A directive is not a direct child of the rule it styles: at the root of a file, directly inside a top-level @media/@supports, or, with uxdsl/postcss alone, where CSS nesting cannot move a block out of its rule, under @media/@supports inside its rule.', 'Move the directive into the rule; to apply it from a breakpoint up, put the rule inside @media (--<breakpoint>); to change one property, use a responsive value.'),
  UXD_DIRECTIVE_DUPLICATE: compiler('A second @ds-button or @ds-input in the same rule would emit competing states.', 'Keep one control directive per rule, or split the selectors.'),
  UXD_TYPO_ARGUMENT: compiler('@ds-typo is not written as @ds-typo(role).', 'Write exactly one bare role inside parentheses directly after the name.'),
  UXD_TYPO_REFERENCE: compiler('@ds-typo names a typography role the theme does not define.', 'Use a defined role; the message lists them.'),
  UXD_BREAKPOINT_UNKNOWN: compiler('A top-level function is neither a configured breakpoint nor a known CSS function, next to a real breakpoint or one edit away from one; or a (--name) in an @media prelude is neither a breakpoint of the theme nor defined by a top-level @custom-media in the same stylesheet (judged after every plugin\'s visitors, so another plugin may resolve it).', 'Use a breakpoint name the theme defines; the message lists them; a custom media of your own needs its @custom-media in the stylesheet that uses it (with uxdsl/postcss alone each file is compiled on its own), or a PostCSS plugin in the same run that defines or resolves it (before or after uxdsl/postcss).'),
  UXD_BREAKPOINT_CONTEXT: compiler('A breakpoint function is nested inside another function or breakpoint, or a responsive value sits under @keyframes/@font-face/@page/@counter-style; or a breakpoint sits in a media query where it cannot apply: (--<base>), which has no query, @media (--bp) under one of those at-rules, a breakpoint name outside parentheses in an @media prelude, a @custom-media for a breakpoint the stylesheet uses written inside a rule or an at-rule, a project definition with a media type, a keyword or a list used inside a compound @media prelude, or, with uxdsl/postcss alone, a responsive value directly in an @media (--bp) block nested in a rule.', 'Write the breakpoint functions at the top level of the value, with the inner function in each group; outside those at-rules, set the responsive value on a custom property; write the base breakpoint\'s rules outside @media, @media (--bp) around the @keyframes, (--bp) in parentheses (in Sass, quote a query held in a variable), a @custom-media at the top level, a project definition as a condition such as (min-width: 900px), and a responsive value on the rule or the rule inside a top-level @media (--bp) (or compile the file with compile()).'),
  UXD_BREAKPOINT_EMPTY: compiler('A breakpoint function has no value, e.g. xs().', 'Write the value inside the parentheses, or remove the breakpoint.'),
  UXD_BREAKPOINT_IMPORTANT: compiler('`!important` appears inside a breakpoint group.', 'Put `!important` after the groups; it then applies at every breakpoint.'),
  UXD_BREAKPOINT_SHADOWED: compiler('A top-level @custom-media in the stylesheet defines the name of a theme breakpoint, so (--name) in its @media preludes compiles to the project\'s query instead of the theme\'s (a warning, located at the @custom-media, which stays in the output; what is written by hand wins; <name>() and stylesheets compiled apart keep the theme\'s).', 'Remove the @custom-media (or rename it, e.g. --nav-wide) to use the theme\'s breakpoint, or change breakpoints in the theme to move it everywhere, <name>() included; keep it to move only this stylesheet\'s @media (--name) blocks.'),
  UXD_BREAKPOINT_BASE: compiler('In a multi-part value, a responsive group has no value at the base breakpoint, so the value would change shape between widths.', 'Give the group a base, e.g. xs(…), or make the whole value one responsive expression.'),
  UXD_SASS_CONTEXT: compiler('Sass syntax reached the PostCSS plugin: a construct only Dart Sass evaluates ($variables, @use, @forward, @mixin/@include, @function, @extend, @if/@each/@for/@while and the other Sass at-rules, #{…} interpolation, &-suffix selectors, %placeholders, nested properties, namespaced calls, // comments) in a stylesheet the plugin compiles alone, or a $variable or namespaced call Sass kept as written (in a custom property, a plain-CSS at-rule prelude, a progid: value, a CSS @function body or the arguments of expression(), element(), type() or a vendor-prefixed calc(), a url() there included).', 'Name the file .uxdsl and compile it with uxdsl build, compile() or an adapter, or remove the Sass; where Sass keeps a $variable as written, write #{$variable}.'),
  UXD_THEME_MARKER: compiler('`@uxdsl theme;` is misspelled, written twice, or written inside a rule or an at-rule (an error); or, at the end of a CLI, Vite or webpack build, no stylesheet that could carry it reaches it while the CSS references --uxdsl__ tokens, or more than one does (a warning).', 'Write `@uxdsl theme;` once, as a top-level statement of the one global stylesheet that should carry the theme, not in a partial other stylesheets load.'),
  UXD_REFERENCE_MISSING: compiler('An emitted var(--uxdsl__…) points at a custom property nothing defines.', 'Define the token in the theme, declare it in references.externalTokens, or fix the name; the message names the chain.'),
  UXD_REFERENCE_CYCLE: compiler('Theme tokens reference each other in a cycle.', 'Break the cycle; the message shows the chain.'),
  UXD_REFERENCE_CONTEXT: compiler('A `references` option cannot apply where it was given: an external token that is not a `--custom-property` name, or compiled `css` handed to generateThemeCss/validateTheme, which have no CSS parser.', 'Name externals as `--name`; give compiled dependency CSS to the PostCSS plugin (compile(), uxdsl build and the adapters pass it there) and only `externalTokens` to the theme paths.'),
  // --- the browser runtime (returned on a ThemeResult, never thrown) -----------
  UXD_THEME_ENVIRONMENT: runtime('applyTheme, loadPersistedTheme or resetTheme was called where there is no document.', 'Call them in the browser; use generateThemeCss on the server.'),
  UXD_THEME_NOT_INITIALIZED: runtime('loadPersistedTheme or resetTheme ran before the project theme was applied once.', 'Call applyTheme(projectOverride, { replace: true }) first.'),
  UXD_THEME_STYLE_ID: runtime('A second styleId was given after the runtime was initialized with another.', 'Keep one styleId per document.'),
  UXD_THEME_STYLE_ELEMENT: runtime('The element with the requested id is not a <style>.', 'Use an id that is free or belongs to a <style> element.'),
  UXD_THEME_STRUCTURE: runtime('The patch changes what the compiler would emit (a field, state, surface or breakpoint), which custom properties cannot express.', 'Change the theme file and rebuild; apply values, not structure, at run time.'),
  UXD_THEME_PERSIST: runtime('Browser storage could not be read, written or cleared, or the stored value is missing, not JSON or not a theme object.', 'Check storage availability and the stored value. A failed save or clear, or nothing stored under the key, is a warning and the theme stays applied; a stored value that cannot be read or is malformed returns ok: false and applies nothing.'),
  // --- compile()'s Sass stage, before the plugin (protect and Dart Sass) ---
  UXD_SASS: core('Dart Sass could not compile the stylesheet: a syntax error, an @error, an undefined variable or mixin, a stylesheet it cannot find or that is ambiguous, a loop of @use or @import, or text that is not valid UTF-8; the message is Sass\'s own, at the author\'s file, line and column.', 'Read Sass\'s message and the code frame below the location, and fix the source there.'),
  UXD_SASS_WARNING: core('Dart Sass warned or printed: a deprecation, with its id in brackets, an @warn, an @debug (its text after DEBUG:, once per evaluation, at the @debug rule), or Sass\'s notice about an id in the sass option\'s silenceDeprecations (an unknown, obsolete or user-authored one); Sass reports five warnings per deprecation type and then a summary, and the summary and the notices carry no location.', 'Follow Sass\'s suggestion, or silence that deprecation type with the sass option\'s silenceDeprecations (quietDeps for dependencies); an @debug warning goes when its @debug is removed.'),
  UXD_FUNCTION_SHADOWED: core('A Sass @function is named like a UXDSL function — a token function, tone() or a breakpoint of the effective theme — so where Sass calls that bare name the author\'s function runs and UXDSL\'s is not available (a warning, located at the declaration; the author\'s SCSS wins).', 'Rename the function to use the UXDSL token; a function reached only through a namespace (helpers.space()) shadows nothing, and a @mixin never conflicts.'),
  UXD_MODULE_ISOLATION: core('A file loaded with @use or @forward is its own Sass module, so a member another file defines is not visible in it, and the build compiles differently without an error: a call of another file\'s @function stays in the CSS as written (located at the call\'s declaration), a project @function named like a UXDSL function that no call of the build reaches leaves UXDSL\'s token where a file calls its bare name (at the definition), or a top-level !default applies although a file evaluated earlier, which emits no CSS of its own, sets the variable (at the declaration); a warning, and the CSS is Dart Sass\'s.', 'Give the file that reads the member its own @use of the file that defines it, as * or with the member written through its namespace (helpers.double()); configure a module\'s !default with @use … with (…); remove or rename a function named like a UXDSL function that nothing calls, to keep the token.'),
});

/** The Button/Input codes the control engine composes from one template. */
function controlFamily(prefix: string, what: string, path: string, directive: string): Record<string, DiagnosticEntry> {
  return {
    ...presetFamily('theme', prefix, what, path, `${what} roles`, '{ "role": { "surface": "…", "base": { … }, "states": { … } } }'),
    [`${prefix}_ROLE`]: theme(`${a(what)} role is not lowercase-with-hyphens, is not an object, or ${directive} names a role the theme does not define.`, `Name the role ^[a-z][a-z0-9-]*$ in \`${path}\`, and use a defined role in ${directive}.`),
    [`${prefix}_FIELD`]: theme(`${a(what)} field is not one of the supported fields, or a role key is not surface, base or states.`, 'Use the documented fields and the three role keys.'),
    [`${prefix}_FIELDS`]: theme(`${a(what)} base or state is not an object of fields.`, 'Write base and each state as { "field": "value" }.'),
    [`${prefix}_SURFACE`]: theme(`${a(what)} role names a Surface that does not exist.`, 'Name a defined Surface role in `surface`.'),
    [`${prefix}_STATES`]: theme(`${a(what)} role's states is not an object.`, 'Write states as { "hover": { … } }.'),
    [`${prefix}_STATE`]: theme(`${a(what)} state is not one of the supported states.`, 'Use the documented state names (e.g. hover, focusvisible, disabled).'),
    [`${prefix}_TONE`]: theme(`The tone named by ${directive}, or a tone() variant in ${a(what, false)} value, is not valid.`, 'Name a Palette family with main, dark and contrast, and write tone(main|dark|contrast).'),
    [`${prefix}_ARGUMENT`]: compiler(`${directive} is not written as ${directive}(role [tone] [size] [radius(k)] [shadow(k)]).`, 'Put the parentheses directly after the name, separate arguments with spaces, the role first, each override once.'),
  };
}

/** The codes of the catalog, for membership checks. */
export const DIAGNOSTIC_CODES: ReadonlySet<string> = new Set(Object.keys(DIAGNOSTIC_CATALOG));

export function diagnostic(message: string, word?: string): Error {
  // The catalog is the registry: a code it does not list is a programming
  // error here, never a message a user has to search for in vain.
  const code = message.match(CODE_PATTERN)?.[1];
  if (code && !DIAGNOSTIC_CODES.has(code)) throw new Error(`uxdsl: diagnostic ${code} is not in DIAGNOSTIC_CATALOG`);
  const error = new Error(message);
  if (word) (error as any).word = word;
  return error;
}

export function themeError(code: string, message: string, keyPath: string): Error {
  const error = diagnostic(`${code}: ${message} (at ${keyPath}).`);
  (error as any).keyPath = keyPath;
  return error;
}

export function diagnosticCode(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  return error.message.match(CODE_PATTERN)?.[1];
}

export function locateError(error: unknown, node: Node | undefined): unknown {
  if (!(error instanceof Error) || !diagnosticCode(error) || (error as any).keyPath || error.name === 'CssSyntaxError' || error.name === 'ReferenceIntegrityError') {
    return error;
  }

  let located: any = node;
  while (located && !(located.source?.input && located.source.start)) located = located.parent;
  if (!located) return error;

  const wrapped: any = located.error(error.message, {
    plugin: 'uxdsl',
    ...((error as any).word ? { word: (error as any).word } : {}),
  });
  wrapped.cause = error;
  return wrapped;
}

export function formatKeyList(keys: Iterable<string>): string {
  const all = Array.from(new Set(Array.from(keys, String)));
  const numeric = all.filter(key => /^\d+$/.test(key)).map(Number).sort((left, right) => left - right);
  const named = all.filter(key => !/^\d+$/.test(key)).sort();
  const parts: string[] = [];
  for (let index = 0; index < numeric.length;) {
    let end = index;
    while (end + 1 < numeric.length && numeric[end + 1] === numeric[end] + 1) end++;
    if (end - index >= 2) parts.push(`${numeric[index]}–${numeric[end]}`);
    else for (let current = index; current <= end; current++) parts.push(String(numeric[current]));
    index = end + 1;
  }
  return [...parts, ...named].join(', ') || '(none)';
}

// Exported so index.ts's UXD_BREAKPOINT_UNKNOWN check
// can require an exact distance of 1 (a typo of a specific breakpoint name)
// rather than closestKey's own ≤2 threshold, which is right for a longer
// token key but too loose for short 2-3 letter breakpoint names like `lg`.
export function editDistance(left: string, right: string): number {
  const rows = Array.from({ length: left.length + 1 }, (_, index) => [index]);
  for (let column = 1; column <= right.length; column++) rows[0][column] = column;
  for (let row = 1; row <= left.length; row++) {
    for (let column = 1; column <= right.length; column++) {
      const substitution = left[row - 1] === right[column - 1] ? 0 : 1;
      rows[row][column] = Math.min(
        rows[row - 1][column] + 1,
        rows[row][column - 1] + 1,
        rows[row - 1][column - 1] + substitution,
      );
    }
  }
  return rows[left.length][right.length];
}

export function closestKey(key: string, keys: Iterable<string>): string | undefined {
  let closest: string | undefined;
  let distance = 3;
  for (const candidate of Array.from(keys)) {
    const candidateDistance = editDistance(key.toLowerCase(), candidate.toLowerCase());
    if (candidateDistance > 2 || candidateDistance >= distance) continue;
    closest = candidate;
    distance = candidateDistance;
  }
  return closest;
}

/**
 * The keys to offer for one that does not exist. A numeric key is a position
 * on a scale, so the offer is its nearest lower and higher numeric keys that
 * do exist (`17` → `16`; `350` → `340`, `400`), never the key whose spelling
 * happens to be closest (`50` for `350`). Any other key gets the closest
 * spelling within two edits, or nothing.
 */
export function suggestKeys(key: string, keys: Iterable<string>): string[] {
  const available = Array.from(new Set(Array.from(keys, String)));
  if (!/^\d+$/.test(key)) {
    const closest = closestKey(key, available);
    return closest === undefined ? [] : [closest];
  }
  const target = Number(key);
  const numeric = available.filter((candidate) => /^\d+$/.test(candidate)).map(Number);
  const lower = numeric.filter((candidate) => candidate < target);
  const higher = numeric.filter((candidate) => candidate > target);
  return [...(lower.length ? [String(Math.max(...lower))] : []), ...(higher.length ? [String(Math.min(...higher))] : [])];
}

/** ` Did you mean "a" or "b"?` for the keys `suggestKeys` offers, or nothing. */
export function didYouMean(suggestions: string[]): string {
  return suggestions.length ? ` Did you mean ${suggestions.map((suggestion) => `"${suggestion}"`).join(' or ')}?` : '';
}

export function missingKeyMessage(code: string, functionName: string, key: string, keys: Iterable<string>): string {
  const available = Array.from(keys, String);
  return `${code}: ${functionName}(${key}) does not exist; available keys: ${formatKeyList(available)}.${didYouMean(suggestKeys(key, available))}`;
}