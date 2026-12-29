# UXDSL — guide for AI agents

Use this guide when generating or modifying UI with UXDSL, or contributing to
UXDSL itself. Read the consuming project's instructions and active configuration
first. Examples below are illustrative theme excerpts, not universal defaults.
Check the installed package version before relying on an API.

## Core principle and responsibilities

**Preserve intent, not just the current computed value.**

UXDSL builds on standard CSS. The theme JSON defines shared design decisions;
components select configured tokens and roles; the compiler and runtime turn
those decisions into CSS. Native CSS remains available for intentional exceptions
and finer control. UXDSL does not replace semantic HTML or application logic.

| Primitive | Responsibility | Component use |
| --- | --- | --- |
| Spacing | Foundational spacing values | `space(n)` for intentionally stable spacing |
| Density | Responsive spacing built from the spacing scale | Prefer `density(n)` for component spacing |
| Colors | Reusable color collection | `color(token)` for an intentional color identity |
| Palette | Semantic interface color roles | Prefer `palette(role.variant)` for semantic UI |
| Breakpoints | Shared viewport transition thresholds | Named responsive declarations for local layout behavior |
| Borders | Shared composite edge treatments | `border(n)`; explicit longhands for local overrides |
| Radii | Shared corner shapes and progressions | `radius(n)` or intentional built-in shape keywords |
| Shadows | Shared visual depth and inset treatments | `shadow(key)` for box shadows |
| Surfaces | Shared container treatments composed from system tokens | `@ds-surface(role [tone] [size] [radius(k)] [shadow(k)])` |
| Buttons | Shared action roles and visual interaction states | `@ds-button(role [tone] [size] [radius(k)] [shadow(k)])` |
| Inputs | Shared field roles, caret, placeholder and visual states | `@ds-input(role [tone] [size] [radius(k)] [shadow(k)])` |
| Typography | Shared text roles and their responsive behavior | `@ds-typo(role)`; HTML retains document semantics |

The grammar has one spelling per construct (stability phase 3): a token
function takes exactly one argument (`border(1, red, dashed)` is an error —
write `border: border(1)` and the longhands after it), plus an optional alpha
on `palette()`/`color()`; a Palette or Color entry is `family.variant`
(`palette(primary.main)`, `color(gray.300)`; `palette(primary)` is its
`main`), never dashed; a directive is `@ds-x(role [tone] [size] [radius(k)]
[shadow(k)])` with the parentheses directly after the name and
whitespace-separated arguments, the role first; names are case-insensitive.
Every reference in a declaration is checked against the effective theme when
it is rewritten (`UXD_SPACE_REFERENCE`, `UXD_PALETTE_REFERENCE`, …, with a
"did you mean"), a tone with `getToneFamilies` (`UXD_SURFACE_TONE`), and a
second `@ds-button`/`@ds-input` in one rule is `UXD_DIRECTIVE_DUPLICATE`.
`scripts/codemod-canonical-grammar.js` in `uxdsl` rewrites the
removed spellings.

A matching value does not imply a matching responsibility. Do not replace:

- Density with Spacing because they match at the current breakpoint.
- Palette with a Color or literal because they currently look identical.
- Typography with a fixed font size because it matches the current screen.

## Process before changing UI

1. Locate the active theme JSON and how the application passes it to PostCSS or
   the runtime. Inspect overrides, modes and existing component conventions.
2. Read relevant definitions and dependencies: `spacing`, `densities`, `colors`,
   `palette`, `breakpoints`, `fonts`, `typography_details`, `borders`, `radii`,
   `shadows`, `surfaces`, `buttons`, and `inputs`.
3. Decide whether the request concerns one component, a shared role/progression,
   a foundational value, or a global threshold. Trace affected consumers.
4. Reuse a suitable existing token. Never reference an undefined token or assume
   a numeric key is a pixel count, multiplier, or another framework's scale.
5. For a local change, select a suitable token or an intentional local exception.
   Edit shared definitions only when their consumers should receive the change.
6. Compile or apply the updated configuration through the supported integration.
   Verify actual output and behavior; do not treat a screenshot as a contract.

## Spacing and Density

**Responsibility:** Spacing defines values; Density defines their shared responsive
progression. Density is the preferred component spacing abstraction.

```json
{
  "breakpoints": { "xs": 0, "md": 768, "xl": 1280 },
  "spacing": { "4": "0.75rem", "5": "1rem", "6": "1.5rem" },
  "densities": {
    "4": "xs(space(4)) md(space(5)) xl(space(6))"
  }
}
```

```css
.card {
  padding: density(4);
}
```

For this mapping, padding is `0.75rem` below 768px, `1rem` from 768px up to
1280px, and `1.5rem` at 1280px and above. It changes at thresholds, rather than
interpolating continuously. `density(4)` does not imply `space(4)` at every width.

- Choose padding for internal space, margin for external separation, and gap
  between items in a compatible layout.
- Prefer an appropriate existing Density token. Do not reproduce its mapping
  locally with `padding: xs(space(4)) md(space(5)) xl(space(6))` when the component
  should remain connected to that shared progression.
- Use `space(4)` directly when stable spacing across breakpoints is intentional.
  A `rem` value still depends on root font size; stable does not mean fixed pixels.
- If no Density fits, determine whether to define a new shared progression or use
  a deliberate local exception. Define any new token before referencing it.
- Changing `densities["4"]` changes its consumers after compilation/application.
  Changing `spacing["4"]` also affects direct references and any Density or
  Typography definitions that reference it. Check both dependency paths.

**Decision rule:** Prefer Density for component spacing. Use Spacing for
intentional stable values and CSS for finer control. Change shared definitions
only for intentional system-level changes.

Example request: “Make this card follow the application's responsive spacing.”
Inspect Density mappings, choose the appropriate token, apply it to the card,
and verify its entire progression. Do not simply copy the mobile padding.

## Colors and Palette

**Colors responsibility:** maintain the foundational color collection.
**Palette responsibility:** maintain semantic roles consumed by UI components.
Both live in the theme JSON.

```json
{
  "colors": {
    "blue": { "500": "#3b82f6", "700": "#1d4ed8" },
    "white": "#ffffff"
  },
  "palette": {
    "primary": {
      "main": "color(blue.700)",
      "contrast": "color(white)"
    }
  }
}
```

```css
.primary-action {
  background: palette(primary.main);
  color: palette(primary.contrast);
}
.blue-swatch {
  background: color(blue.700);
}
.scrim {
  background: color(black, 0.5);
}
```

- Prefer Palette for interface roles. Primary does not inherently mean blue.
- Use Colors directly when a specific color identity is intentional, such as a
  swatch. Shade numbers are keys, not calculated brightness or contrast guarantees.
- Preserve explicit Palette-to-Color references. Matching hex values do not form
  a dependency. A literal Palette value is valid but does not track a Color token.
- The base theme demonstrates this model (stability phase 5, audit DE-11):
  `colors` holds `white`, `black` and every shade its palette uses (`gray`
  50–950 plus `purple`, `pink`, `red`, `amber`, `green`, `sky`), and every
  palette leaf, light and dark, is a `color(family.shade)` or `palette(…)`
  reference — no literal. A shade key such as `gray.450` is a position in
  that family's lightness order, not a promise about the value. `color(white)`
  and `color(black)` work with no theme of the project's own, so
  `color(white, 0.5)` is the way to write a translucent canvas.
- Confirm roles, variants and referenced tokens exist. Inspect mode assignments
  and active overrides before changing them.
- A variant named `contrast` is not automatic accessibility validation. Check
  actual foreground/background pairs, states and themes —
  `checkThemeContrast(theme, { exceptions })` (`uxdsl/theme`,
  MIG-B6-29) does this for a given effective theme; it is not run
  automatically as part of resolving or compiling one.

**Colors decision rule:** modify a Color only when its direct and linked consumers
should receive the change. For “update blue-700 throughout the theme,” edit
`colors.blue["700"]`, preserve references, and verify swatches and linked roles.

**Palette decision rule:** reassign a role when its purpose stays the same but its
visual color should change. For “make primary actions blue-500,” change
`palette.primary.main` to `color(blue.500)` and keep components using
`palette(primary.main)`. Direct blue-700 consumers retain their token.

## Dark mode (`modes`)

**Responsibility:** `modes` redefines Palette values for dark mode, nothing
else. Its shape is public API (stability phase 5, audit DE-8): exactly
`{ "dark": { "palette": { … } } }`. `dark` is the only mode and `palette`
the only family it carries; the validator refuses any other key as
`UXD_THEME_INVALID`. Spacing, radii, shadows, surfaces and typography have
one value for both modes.

```json
{
  "palette": { "primary": { "main": "color(purple.700)", "contrast": "color(white)" } },
  "modes": { "dark": { "palette": { "primary": { "main": "color(purple.200)", "contrast": "color(black)" } } } }
}
```

```css
.cta {
  background: palette(primary.main);  /* var(--uxdsl__palette__primary-main) */
  color: palette(primary.contrast);
}
```

- The switch is `data-theme` on `<html>`, over `prefers-color-scheme`. The
  compiled output declares the dark palette twice: inside
  `@media (prefers-color-scheme: dark)` for `:root:not([data-theme='light'])`,
  and unconditionally for `:root[data-theme='dark']`. No attribute: the OS
  preference decides; `data-theme="light"` pins light; `data-theme="dark"`
  pins dark. The library never sets the attribute; a theme switcher writes
  and persists it.
- Components keep reading `palette(role.variant)` and get both modes. Do not
  express dark mode with a second theme, a `.dark` class or `@media` in a
  component; do not write dark values into `palette` and light ones into
  `modes`.
- A variant uses its light definition only when neither the project nor the
  base theme defines a dark override. Changing only `palette.primary.main`
  leaves the base dark `color(purple.200)` in place. An inherited reference
  such as `palette(surface.contrast)` still resolves in the active mode.
  `modes: {}` changes nothing. To pin a color in both modes, assign the
  same Color reference in `palette` and `modes.dark.palette`.
- Override a dark value by writing only the keys that change under
  `modes.dark.palette` — in the theme file, the `theme` option or an
  `applyTheme` patch; all three use the same merge, and `applyTheme` treats
  a dark value change as a value, not a structural change. A dark value is
  written in the same grammar as a light one (`color(gray.950)`,
  `palette(surface.light)`, a literal).
- `checkThemeContrast` evaluates every pair in both modes; `uxdsl theme`
  prints the effective `modes.dark.palette` after the merge. Generalizing to
  `modes.<name>` later would be additive and is not promised.

**Decision rule:** a color that differs in dark mode is a `modes.dark.palette`
value; the component never knows which mode it is in.

## Breakpoints

**Responsibility:** preserve shared responsive thresholds. Read configured widths;
do not infer devices or import another framework's defaults. These rules refer
to viewport width, not container width.

Using the illustrative breakpoints above:

```css
.layout {
  display: flex;
  flex-direction: xs(column) md(row);
  padding: density(4);
}
```

The direction is column below 768px and row at 768px and above. At 1280px it
remains row: the most recent applicable declaration persists until overridden.
The active viewport breakpoint and the rule supplying a property's value can differ.
Other CSS cascade rules still apply.

- Use configured names for explicit responsive layout changes. Define a base
  value when needed, and preserve intermediate rule persistence.
- Prefer Density for shared component spacing.
- For a local change, adjust component declarations using existing names or use
  an intentional local exception. Do not move a shared threshold for one card.
- Change a threshold only when all affected transitions should move. Inspect
  component declarations, Density mappings and Typography progressions.
- Define new thresholds in the theme's `breakpoints` family before use — it is
  the only place a breakpoint is configured (the plugin's `breakpoints` option
  was removed; passing it warns `UXD_OPTION_REMOVED` and is ignored). Check
  support in each installed integration; do not assume every editor accepts
  custom names.
- Omitted built-in breakpoint names can retain engine defaults. Inspect the
  effective map, not just the keys shown in a partial theme excerpt.

A block that applies from a breakpoint up — several declarations, nested
rules or a directive — is written `@media (--<breakpoint>) { … }`, the CSS
custom-media syntax. UXDSL replaces `(--lg)` with the effective theme's query
for `lg`, the one `lg()` produces, so the block moves when the theme's `lg`
moves; the rest of the prelude stays as written and combines with it
(`@media print and (--lg)`).

```scss
.nav {
  display: none;
  @media (--lg) {
    display: block;
    @ds-surface(flat);
  }
}
@media print and (--md) { .nav { display: none; } }
```

```css
@media (--lg) { .nav { @ds-surface(flat); } }
.nav { @media (--lg) { @ds-surface(flat); } }  /* UXD_DIRECTIVE_CONTEXT: with uxdsl/postcss alone, put the rule inside the block */
@media (--lgg) { .nav { display: block; } }  /* UXD_BREAKPOINT_UNKNOWN: did you mean "(--lg)"? */
```

- Prefer `@media (--<bp>)` to a hand-written `@media (min-width: …)` whose
  width equals a theme breakpoint. Keep a literal query only for a deliberate
  local threshold: it is compiled as written, never rewritten. For one
  property, a responsive value is still the form.
- Through `compile()` (a `.uxdsl` file) the block may sit inside the rule:
  Dart Sass moves it out around the rule, so a directive in it applies from
  the breakpoint up. With `uxdsl/postcss` alone CSS nesting keeps it in the
  rule: a directive there is `UXD_DIRECTIVE_CONTEXT` and a responsive value
  directly in it is `UXD_BREAKPOINT_CONTEXT`; put the rule inside the block,
  which works on both paths.
- The base breakpoint (`xs`, width 0) has no query: `(--xs)` is
  `UXD_BREAKPOINT_CONTEXT`; write those rules outside `@media`. So is
  `@media (--lg)` under `@keyframes`, `@font-face`, `@page` or
  `@counter-style`, and a breakpoint name outside parentheses (`@media --lg`,
  what Sass prints for an unquoted `$query: (--lg)`; quote it).
- Only `@media` preludes are rewritten. `(--lg)` in an `@import` media list,
  `@container`, `@supports` or a `@custom-media`'s own query is left as
  written and never matches: do not write it there.
- A `(--name)` in an `@media` prelude that is neither a theme breakpoint
  (names match in any case) nor a top-level `@custom-media` of the
  stylesheet is `UXD_BREAKPOINT_UNKNOWN`, with the usable breakpoints and a
  suggestion. It is judged after every PostCSS plugin's visitors, so a
  plugin that resolves custom media in the same run is not refused.
- What is written by hand wins: a top-level `@custom-media --lg <query>;`
  replaces the theme's `lg` for `(--lg)` in that stylesheet only, with one
  `UXD_BREAKPOINT_SHADOWED` warning at the definition, which stays in the
  output; `lg()` and stylesheets compiled apart keep the theme's query. To
  move a breakpoint everywhere, change `breakpoints` in the theme; do not
  shadow a breakpoint to make one component different.
- With `uxdsl/postcss` alone each file is compiled on its own, so a
  `@custom-media` written in another file is not seen there (an unknown
  name fails; a breakpoint name gets the theme's query).
- In a PostCSS chain with `postcss-custom-media` or `postcss-preset-env`,
  list `uxdsl/postcss` before them when a project `@custom-media`
  redefines a breakpoint name: in the other order they remove the
  definition in their `Once`, and `(--lg)` gets the theme's query with no
  warning.

**Decision rule:** components define local behavior; breakpoints define when
transitions occur; Density defines shared responsive spacing.

For “move shared md to 800px,” confirm neighboring thresholds, change the source
configuration, apply it, and test 799px, 800px, 801px and a later breakpoint.

## Typography

**Responsibility: maintain shared text roles and their responsive behavior.**
Typography defines reusable visual text styles; components select a role without
hardcoding its resolved values. HTML preserves document semantics.

```json
{
  "breakpoints": { "xs": 0, "md": 768, "xl": 1280 },
  "spacing": { "7": "1.75rem", "8": "2rem", "10": "2.5rem" },
  "fonts": { "families": { "ui": "Inter, sans-serif" } },
  "typography_details": {
    "default": {
      "fontFamily": "var(--uxdsl__font__ui)",
      "fontWeight": "400",
      "lineHeight": "1.5"
    },
    "h1": {
      "fontSize": "xs(space(7)) md(space(8)) xl(space(10))",
      "fontWeight": "700",
      "lineHeight": "xs(1.2) md(1.3)"
    }
  }
}
```

```css
.page-title {
  @ds-typo(h1);
}
```

- Inspect `typography_details`, its `default` fields, referenced `fonts`, `spacing`
  and `breakpoints`. These are dependencies, not necessarily fields to edit.
- Reuse a configured role; do not invent roles or replace them with resolved CSS.
- Defaults supply missing fields. A role's own field replaces that default field
  as a whole; individual breakpoint expressions are not merged within that field.
- Responsive fields need a base value. In this example line height remains 1.3
  at xl because md supplies the most recent applicable value.
- Preserve units, nested CSS expressions, and token references. Do not convert a
  unitless line height into pixels. Typography may reference Spacing without
  following a Density mapping.
- Supported structured fields are `fontFamily`, `fontSize`, `lineHeight`,
  `fontWeight`, `letterSpacing`, `textTransform`, `textDecoration`, `fontStyle`,
  `marginBlockStart`, and `marginBlockEnd`. Values are nonempty strings.
  `opacity` is deliberately not a field: express a muted role with a Palette
  color on the component, not by dimming the text.
- `@ds-typo(role)` emits exactly one declaration per field the effective theme
  defines for that role — the role's own fields over `default`'s — and nothing
  else (MIG-B6-17). There are no literal fallbacks: a field the theme does not
  define simply is not emitted, so the element keeps whatever it inherits or
  the browser default. Do not expect the directive to reset `text-transform`,
  `font-style` or `text-decoration`, and do not add a field to the theme just
  to neutralize one — define it only when that value is the intended design.
- A role the effective theme does not define fails as `UXD_TYPO_REFERENCE` at
  the directive; it never silently falls back to `default`.
- The directive emits at its own position in the rule, so a declaration written
  after it wins: `.eyebrow { @ds-typo(caption); margin: 0; }` keeps `margin: 0`,
  while `.eyebrow { margin: 0; @ds-typo(caption); }` lets the role's own
  margins apply.
- Keep heading levels appropriate to document hierarchy, independently of the
  visual role selected. Styling an element does not change its HTML semantics.
- Change a shared role only when all its consumers should change. Choose another
  configured role or intentional local CSS for an isolated exception.

**Decision rule:** choose the configured Typography role in the component. Define
and evolve its visual and responsive behavior in the theme. Use local CSS only
for intentional exceptions.

## Borders and Radii

**Borders responsibility:** maintain shared edge treatments (width, style, color).
**Radii responsibility:** maintain shared corner shapes and responsive behavior.

Define `borders` and `radii` as maps of token keys to CSS strings or responsive
progressions in the theme JSON. PostCSS, `generateThemeCss`, `generateEdgeCss` and
`inspectEdgeTheme` share the engine in `src/edges.ts`. Literal CSS values are still
supported; the former runtime copied them literally without resolving progressions.

```json
{
  "breakpoints": { "xs": 0, "md": 768 },
  "borders": { "1": "xs(1px solid #64748b) md(2px solid #64748b)" },
  "radii": { "2": "xs(8px) md(12px)" }
}
```

The theme JSON is the only place a preset is defined: a `@theme { … }` block in
a stylesheet fails as `UXD_THEME_BLOCK_REMOVED`, naming the family its
declarations belong to, and nothing leaks between compilations. The built-in
presets come from `theme/base.json`. Components consume
`var(--uxdsl__border__n)`/`var(--uxdsl__radius__n)`; replacing the generated
theme stylesheet updates their responsive behavior.

```css
.card {
  border: border(1);
  border-radius: radius(2);
}
```

With xs=0 and md=768, these change from 1px edges/8px corners to 2px edges/12px
corners at 768px. The most recent applicable rule persists. Shared definitions
can reference configured `space()` and `palette()` values. Density is preferred
for component spacing, not automatically for border width or corner rounding.

- Reuse configured presets; numbers identify presets rather than pixel values.
  Preserve references instead of copying their current computed values.
- Change a shared definition only when all its consumers should follow. Edit
  source configuration and rebuild or use the runtime; preview edits do not save it.
- `border(k)` takes exactly the preset key: `border(1, palette(primary.main), dashed)`
  is `UXD_EDGE_ARGUMENT` (the extra arguments used to be ignored silently).
  For local changes, follow `border: border(1)` with explicit `border-color` or
  `border-style` longhands. The engine changes preset variables across thresholds; subsequent local
  longhands persist without repeating their breakpoint declarations. Do not
  alter the preset for a one-component request.
- `radius(pill)` compiles to `9999px`; `radius(circle)` compiles to `50%`. A
  circle needs equal width and height. One name per concept: the former
  `rounded()` alias and `radius(full)` fail as `UXD_SYNTAX_REMOVED`, naming the
  replacement. Keywords are built-ins, not editable numbered presets. Border
  radius alone does not clip child content.
- Define numbered presets before use. Every numbered family has an explicit
  zero in the base theme: `radius(0)` is a square corner (`0`), `border(0)` is
  `none`, `shadow(0)` is `none`, `space(0)` is `0` and `density(0)` is `0`
  (stability phase 5 added the Spacing and Border ones). Write `border(0)`
  to remove a shared edge rather than a literal `none`, so the intent stays
  a token. Unknown Border/Radius references fail instead of inventing fallback
  values. Define the token before using it; do not rely on old fallback behavior.
- For local independent shapes, use intentional native CSS or per-corner values.
  Trace Spacing and Palette dependencies before changing foundational tokens.
- Verify just below/at/above configured thresholds, box sizing, content area,
  wrapping, nested corners, aspect ratios, overflow, states and focus indicators.
  Check edge contrast and other consumers of shared presets.
- The playground's Borders & radii page holds that part of the Live theme
  handler; its tables read the shared defaults and inspection (`getEdgeTokens`,
  `inspectEdgeTheme`). An edit there changes the page's theme through
  `applyTheme`, not the source JSON; an invalid edit is refused and the last
  valid theme stays.

**Borders decision rule:** choose a shared preset for a shared edge treatment;
use subsequent CSS longhands for intentional local exceptions.
**Radii decision rule:** choose a configured preset for shared shape behavior;
change the theme for shared progressions and native CSS for independent shapes.

Example: “Only the selected card should be dashed” means retain its Border and
add a local `border-style: dashed`. “All radius-2 cards should be rounder on
desktop” means update the shared radius-2 progression, rebuild and inspect every
consumer while preserving mobile behavior.

## Shadows

**Responsibility:** maintain shared shadow treatments and their responsive behavior.
Inspect the effective `shadows` map, breakpoints, legacy definitions and dependencies.
A preset key is not a pixel value, z-index or guaranteed strength ranking.

```json
{
  "breakpoints": { "xs": 0, "md": 768 },
  "shadows": {
    "0": "none",
    "2": "xs(0 2px 4px rgba(0, 0, 0, 0.12)) md(0 6px 16px rgba(0, 0, 0, 0.18))",
    "inset": "inset 0 1px 3px rgba(0, 0, 0, 0.2)"
  }
}
```

```css
.card { box-shadow: shadow(2); }
.inset-panel { box-shadow: shadow(inset); }
```

- Select an existing suitable preset. Preserve its reference instead of copying
  the current resolved value. Components consume `var(--uxdsl__shadow__key)`.
- Values can be static or responsive. Include a base value; the most recent
  applicable declaration persists until overridden. A shadow does not change
  stacking order; the former `elevation()` alias fails as `UXD_SYNTAX_REMOVED`.
- Preserve comma-separated layers, nested color functions, inset flags, units,
  and configured `space`, `density`, `color` or `palette` dependencies. Never
  parse a shadow list by splitting all commas. Not all box-shadow presets are
  valid for text-shadow or drop-shadow.
- Change a shared preset only for a shared change. For one component choose
  another appropriate preset, or use intentional native CSS. Default shadow-0
  is `none`; local `box-shadow: none` deliberately removes the effect.
- Define tokens before use. Missing references fail instead of using fallbacks.
- PostCSS, `generateThemeCss`, `generateShadowCss` and `inspectShadowTheme` share
  `src/shadows.ts` and the preset engine. The playground's Shadows page (its
  handler part and its tables) consumes that same engine.
  The defaults are `theme/base.json`'s; do not maintain a second default map.
- The theme JSON is the only source: a `shadow-n` declaration in a `@theme`
  block is `UXD_THEME_BLOCK_REMOVED`. There is no process-global Shadow cache.
- Update source configuration and rebuild or replace managed runtime theme CSS.
  Edits in the playground's handler change the page's theme and do not save
  JSON. An invalid edit is refused and the last valid theme stays. Inspect
  actual CSS; validation is not a complete CSS validator.
- Check breakpoint boundaries, persistence at intermediate widths, multiple
  consumers, backgrounds/themes, states, ancestor clipping and focus visibility.

**Decision rule:** select a shared treatment in the component; define its visual
and responsive behavior in the theme; use native CSS for intentional exceptions.

Example: “less elevation on this card” means select a suitable existing preset
locally. “Soften shadow-2 throughout the product” means edit its definition,
preserve layers and references, apply the theme, and inspect all consumers.

## Surfaces

**Responsibility:** maintain shared container treatments by composing Density,
Radius, Palette, Border and Shadow decisions. Components choose a configured role;
HTML, layout and interaction logic remain separate responsibilities.

```json
{
  "surfaces": {
    "contained": {
      "padding": "density(2)",
      "radius": "radius(2)",
      "bg": "palette(surface.main)",
      "color": "palette(surface.contrast)",
      "border": "border(1)",
      "shadow": "xs(shadow(1)) md(shadow(3))"
    }
  }
}
```

This excerpt assumes its referenced tokens and breakpoints exist.

```css
.card { @ds-surface(contained); }
.notice { @ds-surface(outlined primary 2); }
```

- Inspect `surfaces`, dependencies, breakpoints and legacy imports before use.
  Reuse a shared role instead of recreating its resolved properties locally.
- `@ds-surface(...)` (and `@ds-button`/`@ds-input`/`@ds-typo`) must be a
  direct child of the rule it styles — at the document root, or directly
  inside a top-level `@media`/`@supports`, it fails as
  `UXD_DIRECTIVE_CONTEXT` instead of compiling untouched. Nested inside
  `@media`/`@supports` under its rule, it fails only with `uxdsl/postcss`
  alone; through `compile()` Dart Sass moves the at-rule out around the rule
  and the directive applies to the rule inside it. A directive styles a
  whole rule: to apply a role from a breakpoint up, put the rule inside
  `@media (--<breakpoint>)` (see Breakpoints), which works on both paths; to
  change one property, put a responsive expression on it instead
  (`padding: xs(1rem) md(2rem);`).
- Supported string fields: `padding`, `radius`, `bg`, `color`, `border`,
  `border-color`, `shadow`. Values can be CSS literals, token references or
  responsive expressions.
- A role's edge is two fields. `border` names a Border token (`border(1)`),
  which gives the edge its width and style at every breakpoint;
  `border-color` paints it. The base roles are written that way (`contained`:
  `border(1)` in `palette(surface.dark)`; `outlined`: `border(1)` in
  `palette(neutral.main)`; `flat`: `border(0)` and no `border-color`), so a
  change to `borders.1` reaches every role. A role that defines no
  `border-color` shows the token's own color. The directive emits `border`
  and then `border-color`, so wherever a role already defines `border-color`
  — inherited from a base role included — a `border` written alone keeps
  that color: to recolor a role's edge, write `border-color`; do not put the
  color in a `border` literal. The same holds in a Button or Input state the
  role already colors (`outlined` Button `hover`/`selected`, `contained` and
  `outlined` Input `focus`/`invalid`).
- Two Surface roles named `x` and `x-border` collide
  (`UXD_SURFACE_NAME_COLLISION`: `x.border-color` and `x-border.color` both
  produce `x-border-color`); rename one.
- Default roles are contained, outlined and flat. Partial overrides inherit
  missing fields from the matching default; custom roles inherit contained.
  A supplied field replaces the entire expression, not individual breakpoints.
- Preserve references: radius consumes Radius, not Spacing. Changes to shared
  dependencies can affect many Surfaces and their other consumers.
- Tone is an intentional Palette-family override. Outlined uses transparent bg,
  main foreground and main as its `border-color`, keeping the role's `border`
  token. Flat uses transparent bg and main
  foreground, preserving its border. Contained/custom roles use main bg and
  contrast foreground, preserving the configured border.
- `surface`, `light` and `dark` are canvas identities; use them as a tone only
  on `contained`. On `outlined`, `flat` or `underline` (and as a contained
  Input's focus border) their `main` is drawn on the page it is the color of,
  which no value can fix; the shipped contrast exceptions cover exactly that
  class as three patterns (`{ tone, against: "ambient" }`), and those pairs are
  listed as excepted, never as passing.
- Numeric size overrides padding with Density and corners with Radius. Inspect
  both tokens; n is not a pixel value. Omit arguments to follow all role fields.
- Modify a shared Surface only for a shared change; choose another role or CSS
  after the directive for a local exception. Do not replace a role with values
  merely because they match the current viewport.
- PostCSS, `generateSurfaceCss`, `generateThemeCss`, `surfaceDeclarations` and
  `inspectSurfaceTheme` use one Surface engine; the defaults are `theme/base.json`'s.
- The theme JSON is the only source (a `@theme` Surface pack is
  `UXD_THEME_BLOCK_REMOVED`); a supplied field overrides the default role's.
  No cross-build Surface cache is retained. Unknown roles/fields and
  Radius/Border/Shadow references fail.
  Also inspect Density, Spacing and Palette dependencies; validation is not a
  complete token-graph, CSS grammar or accessibility checker.
- Verify responsive boundaries and persistence, tone overrides, nested containers,
  wrapping, clipping, border sizing, foreground contrast, focus and all consumers.
  Edits in the playground's handler change the page's theme and do not save
  source JSON.

**Decision rule:** select the shared container role; keep shared visual composition
in the theme; use arguments or CSS for deliberate overrides.

For “less elevation on all contained cards at desktop,” change that role's shadow
progression and inspect consumers. For one exceptional card, override locally.

## Buttons

**Responsibility:** shared visual action roles and interaction states. Components
choose a role; theme JSON defines `buttons[role]` with `surface`, `base`, `states`.
Surfaces own the container composition. HTML/application code own interaction.

```json
{"buttons":{"checkout":{"surface":"contained","base":{"padding":"density(2)"},"states":{"hover":{"bg":"tone(dark)","color":"tone(contrast)"},"focusvisible":{"outline":"2px solid palette(primary.main)","outline-offset":"3px"},"selected":{"shadow":"xs(shadow(1)) md(shadow(3))"}}}}}
```

```css
.checkout { @ds-button(checkout); }
.save { @ds-button(contained primary 2); }
```

- Inspect roles and referenced Surfaces, Density, Radius, Palette, Border, Shadow
  and breakpoint definitions. Reuse roles; preserve intent rather than copying values.
- Custom roles inherit contained defaults. Partial base/state fields merge;
  supplied responsive strings replace a whole field. `surface` must exist.
- Automatic Button/Input tone generation requires a Palette family with `main`,
  `dark` and `contrast`; partial semantic groups such as `divider` are not tones.
  Palette aliases in a theme reference other roles with `palette(surface.light)`,
  never with the compiled `var(--uxdsl__palette__…)` name.
- Base fields override Surface composition, including optional tone and numeric
  size. Size selects Density and Radius. A value follows the component's optional
  Palette tone by saying `tone(main|dark|contrast)` (falling back to `primary`
  when no tone is given); an explicit Palette reference such as
  `palette(primary.dark)` retains its configured meaning whichever tone is
  requested. `tone()` is valid only in Button/Input values (`UXD_TONE_CONTEXT`
  elsewhere); the former hand-written fallback chain
  `var(--uxdsl__button__tone-dark, var(--uxdsl__palette__primary-dark))` is
  deprecated and still substituted for one release. A per-tone variable
  (`--uxdsl__button__<role>-tone-<family>-<state>-<key>`) exists only where the
  tone changes the value; a component always references it with the role's
  own variable as the `var()` fallback, so resolve through that fallback.
  When a patch makes such a value tone-independent, `applyTheme` ends its
  managed stylesheet with `:root { <variant>: initial; … }` for each
  per-tone variable the project's theme defined, because a theme compiled
  into the CSS (`@uxdsl theme;`) keeps defining it with the old value and
  would beat the fallback.
- Supported fields: padding, radius, bg, color, border, border-color, shadow,
  opacity, outline, outline-offset, transform, cursor, font-weight. `border`
  and `border-color` are the Surface's pair (see Surfaces): a state recolors
  the edge with `border-color` alone, as the base `outlined` role's `hover`
  and `selected` do, and the width follows the Border token. States: hover, active, focus,
  focusvisible, disabled, selected. The base roles supply hover, focusvisible
  (`outline: 2px solid tone(main)`, `outline-offset: 2px` — a keyboard focus
  ring in the tone, on every `@ds-button`), selected and disabled (`opacity:
  0.6`, `cursor: not-allowed`); `active` and `focus` are left to the project.
  `hover` and `active` exclude a disabled control (`:disabled`,
  `[aria-disabled="true"]`) without raising specificity, so a disabled button
  keeps its disabled look under the pointer.
- Selected matches `.is-selected`, aria-pressed=true, aria-selected=true. Use
  correct element semantics. aria-disabled styling does not prevent activation.
  Maintain keyboard focus and validate actual contrast (`checkThemeContrast`,
  `uxdsl/theme`, checks Button text/border pairs specifically —
  not run automatically, and not a substitute for a real accessibility review).
- A role is defined in the theme JSON only (a `button-<role>` pack in a
  `@theme` block is `UXD_THEME_BLOCK_REMOVED`). No global Button cache.
- `generateButtonCss`, `inspectButtonTheme`, `buttonComponentCss`, PostCSS and
  the playground (the handler part and the page's own buttons, drawn by
  `buttonComponentCss`) share `src/buttons.ts`; the defaults are `theme/base.json`'s.
- Updating existing values uses managed theme CSS. Structural changes (Surface
  selection, added/removed state fields) require regenerated component CSS too.
- Verify all interaction states, responsive boundaries and affected consumers.
  Edit shared configuration for shared changes; subsequent local CSS for exceptions.

**Decision rule:** choose an action role; maintain shared styling in the theme;
keep behavior and accessibility semantics in HTML and application logic.

## Inputs

**Responsibility:** reusable field treatments and their responsive/interaction
styles. Components choose configured roles; HTML and application logic own editing,
labels, validation and errors. Preserve intent, not just the current computed value.

```json
{"inputs":{"search":{"surface":"outlined","base":{"padding":"density(2)","placeholder":"palette(neutral.dark)"},"states":{"focusvisible":{"outline":"2px solid palette(primary.main)"},"invalid":{"border":"2px solid palette(error.main)"}}}}}
```

```css
.search-field { @ds-input(search); }
.email { @ds-input(outlined primary 2); }
```

- Inspect inputs, Surfaces, Density, Radii, Palette, Borders, Shadows, breakpoints
  and legacy imports. Reuse configured roles; never replace a role with its pixels.
- Default roles: contained, outlined, underline. Custom roles inherit contained;
  choose an existing Surface. Partial base/state fields merge; supplied responsive
  expressions replace the whole field. Explicit base fields win over composition.
- Fields: padding, radius, bg, color, border, border-color, shadow, caret,
  placeholder, underline, underline-color, opacity, outline, outline-offset,
  transform, cursor, font-weight. States: hover,
  focus, focusvisible, readonly, invalid, disabled. Placeholder emits its own
  pseudo-element, including within states. Underline maps to border-bottom and
  `underline-color` to border-bottom-color: the same pair as `border` and
  `border-color` (see Surfaces), so the base roles' `focus` and `invalid`
  states set only the color. The built-in underline role clears full borders
  (`border(0)`) and shadows, and its bottom edge is `border(1)` in
  `palette(neutral.dark)`.
- Tone overrides Surface colors and default caret/focus treatment when the effective
  theme supplies that Palette family; a field follows it by saying
  `tone(main|dark|contrast)` (the base theme's caret and focus border do). Explicit
  assignments remain explicit; invalid defaults retain the error role. Numeric
  size selects Density and Radius tokens.
- Use native labels, correct types, disabled/readOnly and associated help/error
  messages. Placeholder is not a label. aria-disabled does not prevent editing;
  aria-invalid does not validate data. Native :invalid may match before interaction.
- Preserve native focus and appearance. Text-like inputs/textareas are the intended
  scope; do not apply this pack blindly to checkboxes, radios, range or file inputs.
  Defaults inherit typography, use border-box and width 100%; local CSS can override.
- PostCSS, generateInputCss, inspectInputTheme and inputComponentCss use inputs.ts
  and shared preset/Surface engines; the defaults are `theme/base.json`'s. A role is
  defined in the theme JSON only (a `@theme` pack is `UXD_THEME_BLOCK_REMOVED`);
  no global Input cache.
- Existing values update through managed theme CSS. Structural field/Surface changes
  require regenerated component CSS. Edits in the playground's handler change the
  page's theme and are not saved to JSON.
- Verify responsive boundaries, persistence, keyboard focus, hover, disabled,
  readonly, invalid and placeholder styles, contrast, wrapping and shared consumers.

**Decision rule:** choose a shared field role; evolve shared styling in the theme;
keep interaction/validation semantics in HTML and application code.

## Build time, runtime and one source of truth

UXDSL is one package, `uxdsl` (`npm i -D uxdsl`; it provides the `uxdsl`
command). Import from the entry that owns the job: `uxdsl` (`compile()`,
`resolveTheme`, `DEFAULT_THEME`, `defineConfig`, the types), `uxdsl/postcss`
(the plugin; `'uxdsl/postcss'` in a `postcss.config.js`), `uxdsl/vite`,
`uxdsl/webpack`, `uxdsl/next` (`withUxdsl(nextConfig)`: a Next.js app imports
`.uxdsl` files directly), `uxdsl/runtime` (the browser API; it does not load PostCSS),
`uxdsl/theme` (resolve, validate, generate, contrast — isomorphic),
`uxdsl/language` (editor metadata and `DIAGNOSTIC_CODES`), `uxdsl/config` and
`uxdsl/engine` (per-family engines for tooling — exempt from semver, so do
not build an application on it). The five former package names
(`postcss-uxdsl`, `uxdsl-core`, `uxdsl-cli`, `vite-plugin-uxdsl`,
`uxdsl-webpack-loader`) are deprecated re-exports; do not add them to a project.
The theme is emitted only where `@uxdsl theme;` is written — in a stylesheet
or a file it loads — on every path: the PostCSS plugin, `compile()`, the CLI,
`uxdsl/vite`, `uxdsl/webpack` and `uxdsl/next`. There is no option, config key or flag for
it (the former `includeTheme` option warns `UXD_OPTION_REMOVED` and is
ignored; the CLI's key and `--include-theme` flags are errors). Write the
marker once, at the top level of the one global stylesheet; component sheets
and CSS Modules leave it out and stay free of `:root` (`UXD_THEME_MARKER` for
a misspelled, repeated or nested marker). In Next.js, prefer
`module.exports = withUxdsl({...})` (`uxdsl/next`, in `uxdsl` 0.5.0-beta.9.1
and later; an earlier one fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`, so
check the installed version) in `next.config.*`: the
root layout imports the global `.uxdsl` (with the marker) and components
import `*.module.uxdsl`, under webpack and Turbopack (Next 15.3 and later);
with `next.config.js`, a `.d.ts` holding `/// <reference types="uxdsl/next" />`
declares the imports for TypeScript. Do not import a `.uxdsl` file in Next.js
without it: Next refuses the extension. With the PostCSS plugin alone
(Next.js, no CLI), configure `'uxdsl/postcss': {}` and write the marker in
the global stylesheet; that host compiles one file at a time and cannot tell
that no file wrote it, so it does not warn. An entry `uxdsl generate-entry`
writes loads the marker from its generated `uxdsl-theme.uxdsl` (`--no-theme`
for a component entry); `uxdsl init` scaffolds it. `compile()` returns
`themeEmitted`, and the CLI, `vite build` and the webpack loader count it over
a build and warn `UXD_THEME_MARKER` when no stylesheet that could carry the
theme emits it while the CSS references `--uxdsl__` tokens, or when more than
one does (a marker in a shared partial). Do not hide the marker in a partial
several stylesheets load, and do not add a `:root` block by hand to stand in
for it.

FEAT-002 moved every emitted variable to `--uxdsl__<family>__<key>` in
0.5.0-beta.1; no automatic legacy aliases are emitted. The shipped
`scripts/codemod-namespace.js` previews migration of selected consumer files;
use explicit mappings for custom typography roles or host-owned prefix matches.
Strict validation requires the effective theme to supply dependencies of all
emitted presets. In beta.2, `resolveTheme` merges partial overrides with canonical
defaults for PostCSS, CLI and `generateThemeCss`. Use that resolver rather than
inventing Spacing or disabling validation. Unknown references still fail.
The CLI reloads local config dependencies on rebuild; list those files in
`watch` to observe their edits. Changing the entry or the watch patterns
updates the running watcher. Two files, two jobs: `uxdsl.config.js`/`.cjs`
says what to compile and where (`entry`/`outFile` or `builds`, `watch`,
`references`, `strictTheme`, `sourcemap`, `sass`); the theme file next to it —
`uxdsl.theme.json`, or `uxdsl.theme.js`/`.cjs` exporting the theme
object — holds the theme, `breakpoints` included. A build config that
carries `theme`, `themeFile`, `breakpoints` or `output` is rejected with the
new home of each; a theme file exporting `{ theme, references }` is refused
the same way. Generate CSS successfully before recording a runtime
theme as last-valid or replacing its managed stylesheet.

The reviewed base theme ships inside `uxdsl` itself, at
`uxdsl/theme/base.json` (`packages/uxdsl/src/theme/base.json`
in this repo) — it is `DEFAULT_THEME`, not a playground-only convenience file.
The Next.js playground no longer keeps its own copy; `packages/playground-nextjs/themes.js`
requires that same package path as `baseTheme`. Named
`uxdsl.theme.{default,green,purple,slate}.json` files in the playground remain
overrides only (the `default` theme's own override file is intentionally empty —
it *is* the base, unmodified). Use `themes.js` to resolve overrides with
`deepMergeTheme` for CLI, SSR, runtime and audits; never pass an override file
as a complete theme. Nested objects merge; arrays and responsive strings
replace the whole field. Custom edits merge over the active effective theme;
replace starts from the common base. Put shared roles and dependencies in the
base (now the package's `theme/base.json` — see FEAT-008's MIG-B6-29 for its
history). `uxdsl/theme` exports `checkThemeContrast(theme,
{ exceptions })` (MIG-B6-29 phase 2) to verify text/border colors against
WCAG for any effective theme, including a project's own. Phase 3 corrected
16 of `theme/base.json`'s own colors (and the playground's own `green`/
`slate` named themes) to clear it, in OKLCH, preserving hue and moving only
lightness. Of the three real, disclosed engine/architecture findings that
phase 3 left, one is closed (FEAT-009's MIG-B7-01: the Input `placeholder`
follows the requested tone on `contained`, the only role whose background
tints), and stability phase 5 (audit DE-7) settled the second as a property
of the role rather than a color: `light`/`dark`/`surface` used as an accent
tone draw their own canvas-identity color on the canvas, so
`theme/base.contrast-exceptions.json` excepts that class as three
**pattern** records (`{ tone, against: "ambient", reason }`) instead of one
exact record per pair. An exception, exact or pattern, covers failing pairs:
the report lists each under `excepted` with its real ratio and the
exception's id, counts per exception (`matched`, `covered`), and fails on a
pattern that matches nothing, a malformed record or a duplicate id. The
remaining findings were values, fixed as values in the same phase (DE-7 /
D-9 = b): light-mode `warning` re-chosen (`main` `#b45309`, `dark`
`#92400e`, `contrast` `#ffffff`, dark-mode `dark` `#f59e0b`), dark-mode
`neutral.dark` `#94a3b8` (also the *untoned* placeholder default, whose 9
dark-mode failures `packages/uxdsl/test/input-placeholder-tone.test.js`
now pins as a negative control) and dark-mode `light.dark` `#334155`. The
base theme passes its own gate; the CHANGELOG's "Visual changes" table has
every before/after. `uxdsl/theme`
also exports `googleFontsImportUrls` (and `uxdsl/engine` `encodeGoogleFontFamily`; MIG-B6-29
phase 4, closing that story) — the one shared encoder both the PostCSS
plugin and `generateThemeCss` use for a theme's `fonts.google`, so the two
now emit byte-identical `@import`s for the same theme instead of only the
plugin emitting one at all. Byte-identical URLs did not mean the same
placement: until FEAT-009's MIG-B7-14 the plugin/CLI output put that `@import`
behind a `:root` block, where a browser discards it, and only `generateThemeCss`
led with it. Since `0.5.0-beta.8` (published under the five former package
names; `uxdsl@0.5.0-beta.9` is the first release of the one package), compiled
output puts every `@import` — the theme's and the author's — before every other
rule, after any `@charset`; `0.5.0-beta.6` and earlier still have the old
placement. Put variant changes in the playground's own
overrides.

In compiled output the generated theme is one contiguous run at
`@uxdsl theme;`: its `@import`s lead the output (after `@charset` and leading
comments, before the author's own), its blocks take the marker's place, and
they are the exact string `generateThemeCss` returns for the same theme, so
build and runtime are byte-identical (stability phase 1, audit T10). A
compilation without the marker emits no theme. Write the marker after the
prelude (`@charset`, comments, `@layer` statements, `@import`s — in a Sass
entry, after its `@use` rules) and before the rules; an author's own
`:root { --uxdsl__… }` written after it follows the theme's declaration and
wins the cascade. To override a token in a stylesheet, write that rule rather
than editing generated CSS.

Theme values have one grammar, in every family and on both CSS paths
(stability phase 1, audit T1): a literal CSS value; a token function —
`space(k)`, `density(k)`, `color(family.shade[, alpha])`,
`palette(family[.variant][, alpha])`, `radius(k|pill|circle)`,
`border(k)`, `shadow(k)` — compiling to its `var(--uxdsl__<family>__<key>)`
reference; a responsive expression over the theme's breakpoints (not in
Spacing, Colors, Palette or `fonts.families`); and `var(--…)` as the escape
hatch. Write `palette(surface.contrast)` in a theme, not the compiled name
`var(--uxdsl__palette__surface-contrast)`; the reference pass checks that the
token exists. The engines resolve this grammar themselves (`tokenValueToCss`,
`uxdsl/engine`), so the PostCSS plugin and `generateThemeCss` emit
byte-identical blocks for the same theme — do not rely on a compiler pass to
fix up a theme value, and do not add a second serializer. The grammar has one
spelling per function and a near-miss is an error, not CSS: the spacing
function is `space()`, and `spacing(2)`, `palete(primary.main)`, `densty(2)`
or `SPACING(2)` fail as `UXD_FUNCTION_UNKNOWN` naming the function meant, in a
declaration and in a theme value alike (`xs(spacing(2))` in a Density fails
the same way). A real CSS function is never flagged — `KNOWN_CSS_FUNCTIONS`
(`log()`, `rem()`, `shape()`, `color-mix()`, …), every breakpoint the theme
defines (a custom `xxl()` included), vendor-prefixed names and anything far
from a UXDSL name (`foo()`) pass through — so when generating UXDSL, write the
canonical names and do not expect an alias to be accepted. A missing numeric
key is suggested by its neighbours on the scale (`space(17)` → `16`;
`color(gray.350)` → `340` or `400`), a named key by spelling.

There is one theme validator, `validateTheme(theme, { references? })` from
`uxdsl/theme` (the former `validateAndNormalizeTheme` is gone; nothing
is normalized). The PostCSS plugin calls
it on the effective theme before any engine runs, `generateThemeCss` and
`applyTheme` call it, the CLI calls it, and the packaged JSON Schema is
generated from its patterns. Its rules: every leaf is a nonempty string —
numbers, `null`, arrays and objects where a string belongs are
`UXD_THEME_INVALID` with the key path, and nothing is coerced (`"768"` is not
a breakpoint, `700` is not a font weight); a theme value cannot contain `;`,
`{` or `}` and its parentheses balance; `fonts` is closed to
`families`/`google`, `modes` to `dark`, `modes.dark` to `palette`; a palette
family is an object; role, family and breakpoint names match
`^[a-z][a-z0-9-]*$` and token keys may also start with a digit. The breakpoint
map is validated once as `UXD_BP_INVALID` (zero-width base, distinct, finite,
non-negative widths); engines no longer restate it under their own code.
Closed field sets stay the engines' own errors (`UXD_TYPO_FIELD`,
`UXD_BUTTON_STATE`, …). An unknown top-level family is a warning
(`UXD_THEME_FAMILY`), not an error. When generating a theme, write lowercase
names and string leaves only; do not rely on any path to quote, number-coerce
or clean a value for you.

Edit source configuration, not generated CSS. Pass the same effective theme into
build/runtime integrations. PostCSS accepts a `theme` option.

In a browser, `applyTheme(patch, opts)` from `uxdsl/runtime`
(MIG-B6-30) is the supported way to apply a theme. It is synchronous: it
validates, generates and checks the patch against the applied structure before
touching the DOM, so `ok: true` means the stylesheet and the reported state
already agree, and `ok: false` means nothing moved — no CSS, no state, no
persistence, no success notification. State is per document, not a module
singleton. Initialize once with the override the project was built with
(`{}` for zero-config); the library cannot infer it, because reading compiled
CSS back does not reconstruct the JSON.

```ts
import { applyTheme } from 'uxdsl/runtime'

applyTheme(projectOverride, { replace: true, styleId: 'uxdsl-ssr-theme' })
const result = applyTheme({ palette: { primary: { main: '#0ea5e9' } } })
if (!result.ok) console.error(result.error.message)
```

`applyTheme` swaps custom properties; it cannot rewrite rules a build already
compiled into the host's components. A patch that changes *which declarations a
directive would emit* — a `typography_details` field added or removed, a state
the role does not emit introduced (`active`, say; the base Button roles
already ship `hover`, `focusvisible`, `selected` and `disabled`), a Button's
or Input's Surface changed, an
existing breakpoint threshold moved, a palette family losing `main`/`dark`/
`contrast` — is refused with `UXD_THEME_STRUCTURE` and an instruction to
rebuild. Token values, responsive expressions over the same thresholds,
dark-mode colors and newly added tokens apply normally. Do not work around a
refusal by writing CSS by hand; rebuild and reinitialize.

`applyTheme`, `getAppliedTheme`, `resetTheme`, `subscribeTheme` and
`loadPersistedTheme({ key })` are the whole browser API. The per-token setters
(`updatePalette`, `updateColor`, `updateSpacing`, `updateBreakpoint`, the
`breakpoints`/`spacing`/`colors` objects, `link`/`subscribe`) are removed
(stability phase 2): they wrote inline styles on `<html>`, which beat the
managed stylesheet. Express any of them as one `applyTheme` patch —
`applyTheme({ spacing: { 4: '1rem' } })` for what `updateSpacing(4, '1rem')`
did. `loadPersistedTheme` reads exactly one key and converts nothing.
Batching belongs outside `applyTheme`, in the editor that produces the patches.

On the server there is no state to share: use `generateThemeCss(theme)`, which
is pure and per request, and render the result yourself.

```ts
import { generateThemeCss } from 'uxdsl/theme'

// nextTheme is the effective configuration, not an unrelated partial patch.
const css = generateThemeCss(nextTheme)
```

Generate successfully before replacing a stylesheet you manage yourself. Do not continually
append stale overrides. If the theme sets `fonts.google`, `css` now leads with
that Google Fonts `@import` (MIG-B6-29 phase 4) — valid inside a `<style>`
element as long as it stays first, which `generateThemeCss` already
guarantees; a consumer that itself prepends anything to `css` before
assigning `textContent` must preserve that ordering. Browser edits do not save the source JSON automatically.
Changing a token can update its consumers after the theme is applied; it does not
rewrite independently compiled component media rules — which is why a
threshold cannot be moved at run time at all: `applyTheme({ breakpoints:
{ md: 900 } })` is refused with `UXD_THEME_STRUCTURE`. Moving one is an edit
to the theme file and a rebuild. There is no runtime breakpoint API.
Simulating a width is inspection, not a change: `inspectResponsiveValue`
(`uxdsl/language`) reports the active breakpoint and the resolved
value at a supplied width without a document; that is what the playground's
breakpoint demo does, not an actual browser resize. Validate real layouts
with a real viewport too.

`compile()` — what `uxdsl build`, `uxdsl/vite` and `uxdsl/webpack` run —
compiles a `.uxdsl` file with real Dart Sass (FEAT-010, DEC-01), in four
stages that each change only what they name: protect
(`packages/uxdsl/src/sass/protect.ts`) lets UXDSL's own syntax through Dart
Sass, Dart Sass (`packages/uxdsl/src/sass/compile-sass.ts`) compiles the SCSS,
restore puts `@ds-x(…)` back together, and the UXDSL plugin resolves the
theme, the directives, responsive values, token functions and
`(--<breakpoint>)` in an `@media` prelude in Dart Sass's output. A `.scss`
file renamed to `.uxdsl` therefore compiles to the CSS Dart Sass produces
for it (Bootstrap 5.3.8 is byte-identical, `fixtures/sass-corpus`), apart
from two recorded differences (`compile.md`) — functions named like UXDSL's,
and `(--name)` in an `@media` prelude, where a theme breakpoint is rewritten,
a project `@custom-media` of a breakpoint name warns
`UXD_BREAKPOINT_SHADOWED` and any other undefined `(--name)` fails as
`UXD_BREAKPOINT_UNKNOWN` — and three exceptions: a top-level
comment whose text starts with `# sourceMappingURL=` is removed, and two
things fail, as described below — a `$variable` Dart Sass keeps as written,
and text it prints from a string that is not CSS. `@use`/`@forward`, mixins,
functions, maps, nesting and control rules behave as Dart Sass defines them, and so do
its import rules (`@import "x.css"` stays a CSS `@import`, `@use` inlines a
file, a file `@import`ed twice is emitted twice). A Sass failure is
`UXD_SASS` and a Sass warning `UXD_SASS_WARNING`, at the author's line and
column; a project `@function` named like a UXDSL function wins where Sass
calls its bare name, with one `UXD_FUNCTION_SHADOWED` warning at the
definition (DEC-17); every position in Dart Sass's output that `compile()`
reports is moved to the author's through the Sass stage's source map. The PostCSS plugin used alone
(`uxdsl/postcss`) compiles CSS plus UXDSL and no Sass: a Sass construct
reaching it is `UXD_SASS_CONTEXT`, and through `compile()` so is a
`$variable` Dart Sass keeps as written — in a custom property, a plain-CSS
at-rule's prelude, a supports condition Sass does not evaluate, an
`@import`'s `layer()`, a `progid:` value, a CSS `@function` body or the
arguments of `expression()`, `element()`, `type()` or a vendor-prefixed
`calc()`, a `url()` there included — where the fix is `#{$variable}`. Text
Dart Sass prints from a string that is not CSS (`b: a:b`, a `;`, a brace, an
unclosed comment or string) is PostCSS's located parse error, with no UXD
code, and a `//` it prints in the value of a property that is not custom is
`UXD_SASS_CONTEXT`. With the plugin alone, PostCSS's own parser rejects a
`#{…}` in a selector, in a property name or bare in a value, and a `//`
comment after a `;` or on a line of its own inside a block, before the
plugin runs: its `Unknown word`, with no UXD code. When generating UXDSL,
write Sass's features — variables, maps, mixins, functions, `@use`,
nesting, control rules — freely in `.uxdsl` files, and never emulate one
with a UXDSL construct; put Sass only in `.uxdsl` files compiled through
`compile()`, and keep UXDSL's tokens out of `.scss` and `.css` files, which
Dart Sass reads as written (a dotted key or a `color()` token fails there).
A token is an opaque string to Sass: never hand one to a Sass color or math
function or operator (`darken()`, `rgba()`, `mix()`, `math.div()`, `*`),
which fails as `UXD_SASS` or leaves CSS the browser cannot use; write
`palette(role.variant, alpha)`, `color-mix()` or `calc()` instead. Outside a
string, a `$name` meant as text reaches the CSS only as the escape
`\$name`, which a browser then reads with its backslash.

```scss
.badge {
  background: palette(primary.main, 0.15);
  color: darken(palette(primary.main), 10%);  /* UXD_SASS: a token is a string to Sass, not a color */
}
```

`packages/uxdsl/test/core/sass-matrix.test.js`, `sass-pipeline.test.js`,
`protect.test.js`, `sass-source-maps.test.js` and `fixtures/sass-corpus` pin
the pipeline. `packages/uxdsl/docs/integrations/compile.md` ("Sass inside
`compile()`") describes it, the importer and import rules included, and the
package README's "From SCSS" section how a project moves to it.

Reuse shared language and Typography generators/resolvers. Do not add separate
parsers or hardcoded breakpoint behavior to the playground, runtime or editor.
This is an architectural rule, not a claim that every legacy default or token
family is already unified. Compiler success does not guarantee every reference,
CSS value or accessibility requirement was validated. Inspect actual output.


Every `UXD_*` code is in `DIAGNOSTIC_CATALOG` (`uxdsl/language`, and on the
`uxdsl/postcss` plugin) with its meaning and fix; read the fix there
rather than guessing from the message, and add a new code to the catalog (with
a test that provokes it) before throwing it — `diagnostic()` refuses an
uncatalogued one.

The active engine ownership and verification contract is documented in
`docs/architecture/unified-engine-audit.md`. Use `getDensityTokens` for effective
Density defaults and overrides. No token family should depend on a process-global
compile cache. Use `responsiveEntries`/`resolveResponsiveValue` (exported from
`uxdsl/language`) for inspection and
editing rather than writing demo parsers. Buttons and Inputs share
`control-engine.ts`; their modules define family-specific schema and defaults.
Foundation JSON and Palette modes share `foundations.ts` across build/runtime.
A `ReferenceIntegrityError` message is one line per missing token with its
consumers (author declarations first, with positions, capped at five); read
the first token named, fix it, and recompile before chasing the rest — the
others are usually the same dangling reference seen through the theme.

Density keys are references, never values to coerce with parseInt. Undefined or
fractional Density references fail. Density 0 explicitly means zero; the shipped
Density scale stays within Spacing 1–16. Reject invalid alpha values instead of
silently clamping. Color standalone names and Palette default-main behavior have
different responsibilities; use the shared kind-aware normalizer.

## Verification scenarios

- **Local change:** only intended components change; shared token values stay intact.
- **Shared mapping/role:** inspect all affected consumers, including nested links.
- **Responsive behavior:** test just below, at and just above each relevant
  threshold using valid nonnegative widths. Include intermediate breakpoints
  without overrides and confirm the supplying rule persists.
- **Spacing:** check padding, margin, gap, nesting, overflow and wrapping.
- **Colors:** verify direct and linked consumers, interaction states, modes,
  unrelated tokens and actual foreground/background contrast.
- **Typography:** check progression, wrapping, font loading, zoom, unitless line
  height and semantic heading hierarchy.
- **Runtime:** check theme switching, stylesheet replacement, persisted overrides,
  and agreement with build-time output for the same effective configuration.
- **Package integration:** verify the installed version exports the APIs used.
  Avoid stale compiled output masking source changes in a monorepo demo.

## Editor support in a consuming project

`uxdsl init` writes a typed `uxdsl.config.cjs`: `// @ts-check`, then
`/** @type {import('uxdsl/config').UxdslConfig} */` on a `const` that is
exported (FEAT-009's MIG-B7-12, published in `0.5.0-beta.8` under the former
`uxdsl-cli` name, and in `uxdsl@0.5.0-beta.9`). Keep that shape when editing the file: the
`@type` placed directly above `module.exports = {…}` checks nothing, removing
`// @ts-check` silences every error, and adding a run-time
`require('uxdsl/config')` can fail the build where `uxdsl` is
not resolvable from the config's directory (a global or `npx`-run CLI). Do not create a theme file just to hold `$schema`: it compiles to
the same CSS but adds `[uxdsl] Theme config detected` to every build. Add
`$schema` to a theme file the project already has or is creating. `.uxdsl`
highlighting and completion come from the `uxdsl-vscode` extension, which is
installed from a `.vsix` in desktop VS Code (it has no browser build, so
StackBlitz and other browser editors cannot run it) and completes the built-in default theme's roles, not
the project's own. Do not add `"files.associations": { "*.uxdsl": "scss" }`
to a project's settings: it wins over the extension, and `.uxdsl` files then
open as SCSS without UXDSL's grammar. The "Editor support" section of
`packages/uxdsl/docs/integrations/cli.md` is the consumer-facing reference.

## Using this guide in another project

Installing UXDSL from npm does not guarantee an agent reads this guide. Agent
discovery depends on the tool and project setup.

Since `0.5.0-beta.8` (published as `postcss-uxdsl`; the `0.5.0-beta.6`
tarball does not contain it) the guide ships inside the package — `uxdsl` from
`0.5.0-beta.9` — at
`node_modules/uxdsl/docs/agent-guide.md` — generated from this file,
so it is the guide for the version the project actually has installed and it
updates with every upgrade. Point the consuming project's existing `AGENTS.md`
(or its agent's supported instruction file) at it, without overwriting
project-specific rules:

> Before generating or modifying UXDSL UI, read
> `node_modules/uxdsl/docs/agent-guide.md` and the active theme JSON.
> Preserve configured roles and responsive behavior.

Adjust the path if `node_modules` is hoisted elsewhere (a monorepo root). Paths
inside the guide are relative to the UXDSL repository, not to the package.

A project-local copy (for example `docs/uxdsl-agent-guide.md`) still works, but it
is a snapshot: it ages with every upgrade unless someone refreshes it. If you keep
one, record the upstream commit and installed UXDSL version, and update it
deliberately when upgrading. A link alone may not be fetched automatically. The
upstream guide is available at:
https://github.com/rsantoyo-dev/uxdsl/blob/main/AGENTS.md

## Maintaining this guide in the UXDSL repository

This file consolidates agent-facing guidance; it is not an automatic conversation
archive. `packages/uxdsl/docs/agent-guide.md` is a generated copy of it
that ships in the npm package: after editing this file, run
`npm run generate:agent-guide` (`npm test` runs its `--check` and fails on drift).
Never edit the copy. When changing a primitive's behavior or its AI documentation, update the
relevant section here in the same change. Preserve distinct responsibilities and
replace obsolete instructions rather than accumulating contradictory rules.

The AI implementation guides live on `/docs/for-ai-agents`. A family page ends
with the link to its guide, after the human explanation, the handler part and the
live examples. Keep human explanations before the demo.

Documentation examples are compiled, not just written. `npm test` runs every
UXDSL example in the README files, this guide, `migration.md` and the playground
documentation components through the real compiler (`scripts/doc-examples.test.js`;
`npm run verify:doc-examples` prints the report). What an example may rely on:

- A theme excerpt (a JSON block) applies to the CSS that follows it, until the
  next `#`/`##` heading; the CSS is compiled against that excerpt merged over
  the defaults. An excerpt must itself be a valid theme, references included —
  a `var(--…)` in it has to resolve.
- The fence decides the compiler. A `css` example is what the PostCSS plugin
  alone does with a stylesheet, so Sass in it is `UXD_SASS_CONTEXT` unless the
  example documents that error. A `scss` example, or one in another fence that
  holds a Sass-only construct (`@use`, `@mixin`, `@include`, `@each`, `$name:`,
  `&`, `#{`), is compiled whole by `compile()`, as a `.uxdsl` file.
- To document an error, end the statement's line with a comment that begins with
  the code: `.a { padding: xs(1rem) xxl(2rem); }  /* UXD_BREAKPOINT_UNKNOWN: … */`.
  The example must fail with exactly that code. Every other statement must compile.
  `compile()` stops at the first error, so an example it compiles documents one,
  on the line `compile()` reports it: the example must fail there with that
  code, and compile with that line removed.
- A comment that is a single `var(--…)` claims that output where the
  harness checks it: at the end of a top-level statement in a `css` example
  that documents an error (that statement's CSS must contain it), and at the
  end of any line in an example `compile()` compiles (its CSS, without the
  comments Dart Sass keeps, must contain it). Anywhere else it is only a
  comment.
- `<!-- doc-example: output -->` on the line before a block marks compiled output
  being shown rather than input (markdown only).

What the playground has to show is derived, not listed by hand:
`docs/architecture/playground-capability-matrix.md` is generated from UXDSL's own
sources (`npm run generate:capabilities`), and `scripts/capability-matrix.test.js`
fails when a capability has no live example and is not on the recorded list of gaps,
or when a recorded gap has been closed and is still on the list. A new directive,
function, theme family, role, state or documented runtime function therefore shows up
there by itself.

A new file under `packages/uxdsl/src` must be classified in
`scripts/verify-docs-update.js` — a guarded visual-default file, or a not-visual
file with its reason — or `npm test` fails.

Review these documentation sources for alignment:

- `packages/playground-nextjs/src/components/DensityDocumentation.tsx`
- `packages/playground-nextjs/src/components/DensityAgentGuidance.tsx`
- `packages/playground-nextjs/src/components/SpacingDocumentation.tsx`
- `packages/playground-nextjs/src/components/SpacingAgentGuidance.tsx`
- `packages/playground-nextjs/src/components/SpacingPrinciple.tsx`
- `packages/playground-nextjs/src/components/PaletteDocumentation.tsx`
- `packages/playground-nextjs/src/components/ColorDocumentation.tsx`
- `packages/playground-nextjs/src/components/BreakpointDocumentation.tsx`
- `packages/playground-nextjs/src/components/TypographyDocumentation.tsx`
- `packages/playground-nextjs/src/components/BorderDocumentation.tsx`
- `packages/playground-nextjs/src/components/ShadowDocumentation.tsx`
- `packages/playground-nextjs/src/components/SurfaceDocumentation.tsx`
- `packages/playground-nextjs/src/components/ButtonDocumentation.tsx`
- `packages/playground-nextjs/src/components/InputDocumentation.tsx`
- `packages/playground-nextjs/src/components/agent-guides/*.tsx` (the per-primitive guides `/docs/for-ai-agents` mounts)

The pages that call UXDSL's own tools for real (MIG-B7-17 phase C) are kept aligned with the
runtime API, the CLI and the diagnostics catalog rather than with one primitive:

- `packages/playground-nextjs/src/components/RuntimeLab.tsx` and `RuntimeEngines.tsx` (`/docs/runtime`; state-changing calls run in the iframe sandbox, `src/runtime-sandbox/sandbox-entry.ts`)
- `packages/playground-nextjs/src/components/ContrastReport.tsx` (`/docs/accessibility`)
- `packages/playground-nextjs/src/components/CliCaptures.tsx` and `DiagnosticsCaptures.tsx` (`/docs/tooling`, `/docs/diagnostics`), which render output captured by `packages/playground-nextjs/scripts/capture-capabilities.js` — refresh it with that script when the CLI or a diagnostic changes; `npm test` fails while it is stale.

For changes to shared engine behavior, run the relevant tests and `npm test` from
repository root. If language defaults or completion metadata change, run
`npm run generate:language` and include the generated artifacts. Do not hand-edit
those artifacts as another source of truth.

Human documentation and playground: https://uxdsl.io/
Density reference: https://uxdsl.io/docs/densities


## Beta.6 implementation planning and evidence

MIG-B6-01 (shipped in `0.5.0-beta.6`) exports `KNOWN_THEME_FAMILIES`
from `uxdsl/theme`. Reuse that registry for top-level family checks;
do not copy it or use it as a list of nested roles or complete Palette tones.
`modes` is a recognized family; the legacy flat `typography` family is refused
as `UXD_THEME_INVALID`; unknown top-level names
still warn (`UXD_THEME_FAMILY`, a warning from `validateTheme`, printed by the
CLI and reported by the PostCSS plugin through `result.warn`), and invalid
Typography fields still fail. This does not add new modes or change strict-theme
behavior.

For FEAT-008 work, read `docs/features/FEAT-008/README.md` and the selected
`MIG-B6-*.md` before implementation. The parent feature records product decisions;
the individual story owns its detailed contract; the index owns integration order.
FEAT-007 stories 03–11 are deferred, not additional beta.6 acceptance requirements.

FEAT-008's documents describe what shipped in `0.5.0-beta.6`, published to npm
on 2026-09-23 (`docs/releases/0.5.0-beta.6.md`). That release's automated gate
(MIG-B6-12) passed; its external validation against a real consumer project was
not run. FEAT-009 (`docs/features/FEAT-009-path-to-0.5.0.md`) planned what
followed: its stories shipped in `0.5.0-beta.8` (2026-10-08, the last release
under the five former package names, `docs/releases/0.5.0-beta.8.md`). The
next release, `uxdsl@0.5.0-beta.9`, is planned by FEAT-010
(`docs/features/FEAT-010-beta9.md`). A story is not a shipped capability until
its release is published; the package CHANGELOG's `unreleased` section, not a
story's status, says what a given build contains.
`applyTheme` and the rest of the runtime theme API (MIG-B6-30) have landed
across their 4 phases — see the "Build time, runtime and one source of truth"
section above, which describes the contract as implemented. MIG-B6-29 (the packaged base JSON, the
accessibility contrast gate, its color-correction pass, and the shared
Google Fonts encoder — this guide's own "Build time, runtime and one source
of truth" section above already reflects all four) is fully landed across
its 4 phases, closing that story. `checkThemeContrast` against
`theme/base.json` with the shipped `theme/base.contrast-exceptions.json`
(three patterns, stability phase 5) reports `passed: true`: 1032 pairs
checked, 0 failing, 116 excepted, no exception issue (1004/0/111 before the
underline Input's bottom edge was checked; 824/0/98 before stability phase 5
added the Button `focusvisible`/`disabled` states; before the phase: 123
failing with the single exact record, 124 without; 156 before FEAT-009's
MIG-B7-01). Reproduce after building `packages/uxdsl`, from the repository root:
`node -e "const r=require('./packages/uxdsl/dist/entries/engine'); const x=require('./packages/uxdsl/src/theme/base.contrast-exceptions.json'); const p=r.checkThemeContrast(r.resolveTheme(), { exceptions: x }); console.log(p.passed, p.failures.length, p.excepted.length, p.exceptionIssues)"`.
`fixtures/release-1.0/contrast-baseline.json` pins the exact failing
and excepted sets (re-pin deliberately with
`node fixtures/release-1.0/run.js --write-contrast-baseline`);
`test/base-theme-contrast.test.js` reverts each corrected value as a negative
control. The playground's four named themes pass the same gate with their
own values (`npm run theme:audit` exits 0). Excepted pairs are listed, never
counted as passing. `generateThemeCss` and the PostCSS
plugin now emit byte-identical Google Fonts `@import`s for the same theme;
`packages/playground-nextjs`'s own `ThemeContext.tsx` used to hand-roll a
separate client-side font `<link>` with a weaker encoder; MIG-B6-30 phase 3
retired it, so the playground now gets its fonts from the same generated
`@import` as everyone else.

For each story, preserve intent, token references, merge precedence and CSS-native
exceptions. Reproduce the defect, add a regression that fails before the fix, and
include valid-input controls and failure recovery where relevant. Test public
entries and packaged consumers, not just internal helpers. Use real browser
checks for claims about computed styles, modes, interaction states and hydration.
A DOM stub or CSS snapshot cannot establish those claims.

Record evidence in the story Markdown: base/implementation SHA, criterion-to-test
mapping, commands, environment, exit status, documentation changes and unverified
limits. Update package README, CHANGELOG/migration and the affected sections here
when behavior changes. Do not mark a story integrated before merge or mark a
missing command, skipped browser check or unperformed external validation as PASS.

Implementation contracts clarified by this plan:

- Runtime application is synchronous; the editor batches input outside the API.
  Initialize with the project's build/SSR override. Structural component changes
  require regeneration; variable parity alone is not behavioral parity.
- Extract configurable defaults into the base JSON while retaining defaults <
  same-compilation legacy < explicit project override precedence.
- Per-file atomic rename is not a multi-file transaction. Watch must retain
  last-valid output, recover from missing imports and serialize pending changes.
- Contrast checks report tested backgrounds, modes, states, responsive intervals,
  unresolved colors and exact exceptions; they are not a product accessibility
  certification.
- Prepublish, browser, external-consumer and postpublish evidence are separate.
  Planning and verification do not authorize publishing or changing dist-tags.
