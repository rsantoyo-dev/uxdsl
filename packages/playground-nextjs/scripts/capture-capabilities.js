#!/usr/bin/env node
'use strict';

// MIG-B7-17 (FEAT-009), phase C: what the /docs/tooling and /docs/diagnostics pages show is
// real output, not text somebody typed.
//
// This runs the real `uxdsl` CLI (packages/uxdsl/bin, compiling with the package it
// ships in) against a small project, capability-fixtures/cli-project, and writes
// what it printed — stdout, stderr, exit status and the files it wrote — to
// src/generated/cli-captures.json. It also compiles a set of deliberately wrong sources
// and themes through the same CLI and records the real UXD_* diagnostics, and records a
// `uxdsl build --watch` session as a transcript. The pages import those JSON files.
//
//   node scripts/capture-capabilities.js          rewrite the JSON files
//   node scripts/capture-capabilities.js --check  fail when they differ from a fresh capture
//
// `--check` runs in `npm test`, so a change to the CLI or the compiler that changes what
// these commands print cannot leave the pages showing old output.
//
// Output is made machine-independent: the working directory becomes `<project>`, and
// nothing else in it depends on time or machine (sizes are bytes of generated CSS, which
// only change when the compiler does).

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');

const PLAYGROUND = path.resolve(__dirname, '..');
const FIXTURE = path.join(PLAYGROUND, 'capability-fixtures/cli-project');
// Inside the playground so the project resolves uxdsl from the playground's own
// node_modules (the local package), exactly like the fixture does in place.
const WORK = path.join(PLAYGROUND, 'capability-fixtures/.work');
const CLI = path.join(PLAYGROUND, '../uxdsl/bin/uxdsl.js');
const OUT_DIR = path.join(PLAYGROUND, 'src/generated');
const CLI_OUT = path.join(OUT_DIR, 'cli-captures.json');
const DIAG_OUT = path.join(OUT_DIR, 'compiler-captures.json');

const CHECK = process.argv.includes('--check');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === 'dist') continue;
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

function freshProject(name) {
  const dir = path.join(WORK, name);
  fs.rmSync(dir, { recursive: true, force: true });
  copyDir(FIXTURE, dir);
  return dir;
}

const normalize = (text, dir) => String(text)
  .split(dir).join('<project>')
  .split(PLAYGROUND).join('<playground>')
  .replace(/\r\n/g, '\n');

// Deterministic across machines and runs: no colors, no debug discovery lines.
const ENV = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' };
delete ENV.UXDSL_DEBUG;

function run(dir, argv) {
  const result = spawnSync(process.execPath, [CLI, ...argv], { cwd: dir, env: ENV, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { argv, exit: result.status, stdout: normalize(result.stdout, dir), stderr: normalize(result.stderr, dir) };
}

const read = (dir, rel) => normalize(fs.readFileSync(path.join(dir, rel), 'utf8'), dir);
const count = (text, re) => (text.match(re) || []).length;

// ---------------------------------------------------------------- the CLI ----

function captureCli() {
  const project = {};
  for (const rel of ['uxdsl.config.cjs', 'uxdsl.theme.json', 'src/card.uxdsl', 'src/button.uxdsl', 'src/legacy.uxdsl']) project[rel] = fs.readFileSync(path.join(FIXTURE, rel), 'utf8');

  const runs = [];
  const add = (id, title, dir, argv, extra = {}) => { const r = run(dir, argv); runs.push({ id, title, ...r, ...extra(r, dir) }); return r; };
  const none = () => ({});

  let dir = freshProject('cli');
  // A first run: neither the entry nor the theme file it loads first exists yet.
  fs.rmSync(path.join(dir, 'src/main.uxdsl'), { force: true });
  fs.rmSync(path.join(dir, 'src/uxdsl-theme.uxdsl'), { force: true });
  add('generate-entry', 'Write the entry from what is in src/, leaving one file out, and the theme file it loads first', dir, ['generate-entry', '--src', 'src', '--out', 'src/main.uxdsl', '--exclude', 'legacy.uxdsl'], (_, d) => ({ files: { 'src/uxdsl-theme.uxdsl': read(d, 'src/uxdsl-theme.uxdsl'), 'src/main.uxdsl': read(d, 'src/main.uxdsl') } }));

  add('build', 'Build with the discovered config (uxdsl.config.cjs + uxdsl.theme.json)', dir, ['build'], (_, d) => {
    const css = read(d, 'dist/app.css');
    return { facts: { bytes: Buffer.byteLength(css), rootBlocks: count(css, /:root\s*\{/g), mediaQueries: count(css, /@media/g) } };
  });
  add('build-config', 'The same build with the config named explicitly', dir, ['build', '--config', 'uxdsl.config.cjs'], none);
  add('build-entry', 'Compile one file to one output, bypassing the config\'s entry: card.uxdsl writes no @uxdsl theme;, so only its own rules, and the build says nothing here defines the tokens', dir, ['build', '--entry', 'src/card.uxdsl', '--out', 'dist/card.css'], (_, d) => {
    const css = read(d, 'dist/card.css');
    return { facts: { bytes: Buffer.byteLength(css), rootBlocks: count(css, /:root\s*\{/g) }, files: { 'dist/card.css': css } };
  });
  add('build-removed-flag', 'The removed --no-include-theme flag: the theme is emitted only where @uxdsl theme; is written', dir, ['build', '--entry', 'src/card.uxdsl', '--out', 'dist/card-only.css', '--no-include-theme'], none);
  add('build-sourcemap', 'With --sourcemap: a .map next to the CSS, pointing devtools at the .uxdsl source', dir, ['build', '--entry', 'src/card.uxdsl', '--out', 'dist/card-mapped.css', '--sourcemap'], (_, d) => {
    const css = read(d, 'dist/card-mapped.css');
    const map = JSON.parse(read(d, 'dist/card-mapped.css.map'));
    return { files: { 'dist/card-mapped.css': css }, facts: { mapSources: map.sources, mapFile: map.file, sourceMappingURL: (css.match(/sourceMappingURL=([^\s*]+)/) || [])[1] || null } };
  });
  add('build-strict-theme', 'With --strict-theme=palette: fail when a family you named was partly filled from the base', dir, ['build', '--strict-theme=palette'], none);
  add('build-strict-theme-scoped', '--strict-theme=breakpoints: a family this project declares completely passes', dir, ['build', '--strict-theme=breakpoints'], none);
  add('build-strict-theme-bare', 'The bare flag is refused: a scope is required', dir, ['build', '--strict-theme'], none);

  add('theme', 'Print the effective theme: the base with this project\'s override merged over it', dir, ['theme'], (r) => {
    const theme = JSON.parse(r.stdout);
    return { stdout: undefined, facts: { families: Object.keys(theme), bytes: Buffer.byteLength(r.stdout), primary: theme.palette.primary }, excerpt: JSON.stringify({ palette: { primary: theme.palette.primary } }, null, 2) };
  });
  add('theme-diff', 'Only the families this project mentions, one row per leaf labeled project or default', dir, ['theme', '--diff'], (r) => {
    const rows = JSON.parse(r.stdout);
    return { stdout: undefined, facts: { rows: rows.length, project: rows.filter((x) => x.source === 'project').length, default: rows.filter((x) => x.source === 'default').length }, excerpt: JSON.stringify(rows.filter((x) => x.path.startsWith('palette.primary.')), null, 2) };
  });
  add('theme-strict', '--strict-theme=palette: fail when the named family is partly inherited', dir, ['theme', '--strict-theme=palette'], (r) => ({ stdout: undefined, facts: { stdoutIsTheJson: (() => { try { JSON.parse(r.stdout); return true; } catch { return false; } })() } }));
  add('theme-strict-scoped', '--strict-theme=breakpoints, which this project declares completely', dir, ['theme', '--strict-theme=breakpoints'], () => ({ stdout: undefined }));
  add('theme-contrast', 'Check every text and border pair of the effective theme against WCAG', dir, ['theme', '--contrast'], (r) => {
    const report = JSON.parse(r.stdout);
    const byGroup = {};
    for (const f of report.failures) { const k = `${f.mode} ${f.family} ${f.pair}`; byGroup[k] = (byGroup[k] || 0) + 1; }
    return { stdout: undefined, facts: { passed: report.passed, checked: report.checked.length, failures: report.failures.length, exceptions: report.exceptions.length, exceptionsMatched: report.exceptions.filter((e) => e.matched).length, exceptionIssues: report.exceptionIssues, bytes: Buffer.byteLength(r.stdout), byGroup }, excerpt: JSON.stringify({ passed: report.passed, failures: report.failures.slice(0, 2), excepted: report.excepted.slice(0, 1) }, null, 2) };
  });

  // `init` in a project that has just installed uxdsl, and in one that also has a
  // next.config.js: what it prints and every file it writes (the quick start shows
  // these). The range is not the package's version, so a release does not stale it.
  const initFiles = (d) => {
    const files = {};
    const walkDir = (rel) => {
      for (const entry of fs.readdirSync(path.join(d, rel), { withFileTypes: true })) {
        const child = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) walkDir(child);
        else if (!['package.json', 'next.config.js'].includes(child)) files[child] = read(d, child);
      }
    };
    walkDir('');
    files['package.json'] = read(d, 'package.json');
    return files;
  };
  for (const [id, title, extra] of [
    ['init', 'First run in a new project, after `npm i -D uxdsl`', {}],
    ['init-next', 'The same in a Next.js project (a next.config.js is present)', { 'next.config.js': 'module.exports = {};\n' }],
  ]) {
    const initDir = path.join(WORK, id);
    fs.rmSync(initDir, { recursive: true, force: true });
    fs.mkdirSync(initDir, { recursive: true });
    fs.writeFileSync(path.join(initDir, 'package.json'), `${JSON.stringify({ name: 'my-app', private: true, scripts: { dev: 'next dev' }, devDependencies: { uxdsl: '^0.5.0' } }, null, 2)}\n`);
    for (const [file, text] of Object.entries(extra)) fs.writeFileSync(path.join(initDir, file), text);
    add(id, title, initDir, ['init'], (_, d) => ({ files: initFiles(d) }));
    // What the scaffold compiles to with no theme file: the size the quick start states.
    if (id === 'init') add('init-build', 'The first build of that scaffold, with no theme file', initDir, ['build'], (_, d) => {
      const css = read(d, 'src/uxdsl.css');
      return { facts: { bytes: Buffer.byteLength(css), fontImports: count(css, /@import url\('https:\/\/fonts\.googleapis\.com/g) } };
    });
  }

  add('help', 'Bare uxdsl asks, it does not build: the general help', dir, [], none);
  add('build-help', 'Per-command help: only that command\'s options', dir, ['build', '--help'], none);
  add('generate-entry-help', 'Per-command help for generate-entry: --src, --out, --first, --exclude, --no-theme', dir, ['generate-entry', '--help'], none);
  add('unknown-command', 'An unknown command is one line with a hint', dir, ['watch'], none);

  return { fixture: 'packages/playground-nextjs/capability-fixtures/cli-project', project, runs };
}

// ---------------------------------------------------- uxdsl build --watch ----

function waitFor(state, test, timeoutMs, label) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      const i = state.lines.findIndex((line, index) => index >= state.cursor && test(line));
      if (i >= 0) { setTimeout(() => { const lines = state.lines.slice(state.cursor); state.cursor = state.lines.length; resolve(lines); }, 400); return; }
      if (Date.now() - started > timeoutMs) { reject(new Error(`uxdsl watch: timed out waiting for ${label}. Output so far:\n${state.lines.join('\n')}`)); return; }
      setTimeout(tick, 50);
    };
    tick();
  });
}

async function captureWatch() {
  const dir = freshProject('watch');
  const child = spawn(process.execPath, [CLI, 'build', '--watch'], { cwd: dir, env: ENV });
  const state = { lines: [], cursor: 0 };
  const collect = (stream, name) => {
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      const parts = buffer.split('\n');
      buffer = parts.pop();
      for (const line of parts) state.lines.push(`${name === 'stderr' ? '! ' : ''}${normalize(line, dir)}`);
    });
  };
  collect(child.stdout, 'stdout');
  collect(child.stderr, 'stderr');
  const card = path.join(dir, 'src/card.uxdsl');
  const original = fs.readFileSync(card, 'utf8');
  const steps = [];
  try {
    steps.push({ action: 'start: uxdsl build --watch', output: await waitFor(state, (l) => /watching for changes/.test(l), 30000, 'the first build') });
    fs.writeFileSync(card, original.replace('gap: density(4);', 'gap: density(4);\n  border-radius: radius(3);'));
    steps.push({ action: 'edit src/card.uxdsl: add border-radius: radius(3);', output: await waitFor(state, (l) => /\] built /.test(l), 30000, 'the rebuild') });
    fs.writeFileSync(card, original.replace('gap: density(4);', 'gap: density(4) xxl(2rem);'));
    steps.push({ action: 'edit src/card.uxdsl: add xxl(2rem), a breakpoint that is not configured', output: await waitFor(state, (l) => /build failed|watching for a fix/.test(l), 30000, 'the error') });
    fs.writeFileSync(card, original);
    steps.push({ action: 'undo the edit', output: await waitFor(state, (l) => /\] built /.test(l), 30000, 'the recovery') });
  } finally {
    child.kill('SIGTERM');
  }
  const css = normalize(fs.readFileSync(path.join(dir, 'dist/app.css'), 'utf8'), dir);
  return { argv: ['build', '--watch'], steps, facts: { finalBytes: Buffer.byteLength(css) } };
}

// ---------------------------------------------------------- diagnostics ----

// Each case is a real source (and, where the mistake is in the theme, a real theme file)
// compiled by `uxdsl build`. `expect` is the code the compiler must report first on stderr:
// with a failing exit for an error, and with exit 0 for a case marked `warning: true`. A
// case that reports something else, or exits otherwise, fails the capture instead of
// showing the wrong thing.
const DIAGNOSTICS = [
  { expect: 'UXD_BREAKPOINT_UNKNOWN', title: 'A breakpoint the theme does not configure', css: '.hero {\n  padding: xs(1rem) xxl(2rem);\n}\n' },
  { expect: 'UXD_SHADOW_REFERENCE', title: 'A shadow preset that does not exist', css: '.card {\n  box-shadow: shadow(9);\n}\n' },
  { expect: 'UXD_EDGE_REFERENCE', title: 'A radius preset that does not exist', css: '.card {\n  border-radius: radius(12);\n}\n' },
  { expect: 'UXD_TOKEN_KEY', title: 'A fractional Density reference (a key is a reference, never a number to scale)', css: '.card {\n  padding: density(2.5);\n}\n' },
  { expect: 'UXD_TYPO_REFERENCE', title: 'A typography role the theme does not define', css: '.title {\n  @ds-typo(hero);\n}\n' },
  { expect: 'UXD_SURFACE_REFERENCE', title: 'A Surface role that does not exist', css: '.panel {\n  @ds-surface(glass);\n}\n' },
  { expect: 'UXD_DIRECTIVE_CONTEXT', title: 'A directive outside the rule it styles', css: '@media (min-width: 768px) {\n  @ds-surface(contained);\n}\n' },
  { expect: 'UXD_DIRECTIVE_UNKNOWN', title: 'A directive UXDSL does not have', css: '.card {\n  @ds-card(contained);\n}\n' },
  { expect: 'UXD_TOKEN_ALPHA', title: 'An alpha outside 0–1', css: '.overlay {\n  background: palette(primary.main, 2);\n}\n' },
  { expect: 'UXD_BP_INVALID', title: 'A negative breakpoint in the theme (validated once, before any engine runs)', css: '.a {\n  padding: space(3);\n}\n', theme: { breakpoints: { xs: 0, sm: 480, md: -1, lg: 1024, xl: 1280 } } },
  { expect: 'UXD_TYPO_FIELD', title: 'A typography field the engine does not support', css: '.a {\n  padding: space(3);\n}\n', theme: { typography_details: { h1: { opacity: '0.8' } } } },
  { expect: 'UXD_REFERENCE_MISSING', title: 'A theme value pointing at a token that does not exist', css: '.a {\n  color: palette(primary.main);\n}\n', theme: { palette: { primary: { main: 'var(--uxdsl__color__brand-500)' } } } },
  { expect: 'UXD_PALETTE_SYNTAX', title: 'The removed dashed spelling of a Palette entry', css: '.a {\n  color: palette(primary-main);\n}\n' },
  { expect: 'UXD_PALETTE_REFERENCE', title: 'A Palette variant the family does not have', css: '.a {\n  color: palette(primary.mian);\n}\n' },
  { expect: 'UXD_EDGE_ARGUMENT', title: 'A second argument on border()', css: '.card {\n  border: border(1, red, dashed);\n}\n' },
  { expect: 'UXD_SURFACE_TONE', title: 'A Palette family that is not a tone', css: '.card {\n  @ds-surface(contained text);\n}\n' },
  { expect: 'UXD_DIRECTIVE_DUPLICATE', title: 'Two control directives in one rule', css: '.cta {\n  @ds-button(contained);\n  @ds-button(outlined);\n}\n' },
  { expect: 'UXD_SYNTAX_REMOVED', title: 'A spelling the language no longer has (the former elevation() alias)', css: '.card {\n  box-shadow: elevation(2);\n}\n' },
  { expect: 'UXD_FUNCTION_UNKNOWN', title: 'A near-miss of a UXDSL function (the spacing function is space())', css: '.card {\n  padding: spacing(2);\n}\n' },
  { expect: 'UXD_THEME_BLOCK_REMOVED', title: 'A @theme block: tokens are defined in the theme JSON', css: '@theme {\n  radius-2: 12px;\n}\n' },
  { expect: 'UXD_SASS', title: 'A Sass error: an undefined variable', css: '.card {\n  padding: $gap;\n}\n' },
  { expect: 'UXD_SASS_CONTEXT', title: 'A $variable Sass keeps literally in a custom property (write #{$gap})', css: '$gap: 4px;\n.card {\n  --gap: $gap;\n}\n' },
  { expect: 'UXD_FUNCTION_SHADOWED', warning: true, title: 'A project @function named like a UXDSL function: the author\'s SCSS wins, with one warning', css: '@function space($n) {\n  @return $n * 4px;\n}\n.card {\n  padding: space(2);\n}\n' },
  { expect: 'UXD_SASS_WARNING', warning: true, title: 'A Dart Sass deprecation: @import of a partial (write @use; the build still succeeds)', css: "@import './card';\n" },
  { expect: 'UXD_THEME_MARKER', warning: true, title: 'A build in which no stylesheet reaches @uxdsl theme; while its CSS reads the tokens: nothing it writes defines them', css: '.card {\n  padding: density(4);\n}\n' },
];

// What is wrong with a case's run, or null: its code must come first on stderr, with exit 0
// for a warning case and a failing exit for an error case.
function diagnosticMismatch(spec, exit, code) {
  const exitMatches = spec.warning ? exit === 0 : exit !== 0;
  if (exitMatches && code === spec.expect) return null;
  return `expected ${spec.expect} and ${spec.warning ? 'a passing exit' : 'a failing exit'}, got ${code} (exit ${exit})`;
}

// The check's negative controls, run before the cases: each mismatch it exists to catch
// must be reported, or the capture fails.
const MISMATCH_CONTROLS = [
  [{ expect: 'UXD_SASS_WARNING', warning: true }, 0, 'UXD_FUNCTION_SHADOWED'],
  [{ expect: 'UXD_SASS', warning: true }, 1, 'UXD_SASS'],
  [{ expect: 'UXD_FUNCTION_SHADOWED' }, 0, 'UXD_FUNCTION_SHADOWED'],
  [{ expect: 'UXD_SASS' }, 1, 'UXD_SASS_CONTEXT'],
];

function captureDiagnostics() {
  for (const [spec, exit, code] of MISMATCH_CONTROLS) {
    if (!diagnosticMismatch(spec, exit, code)) throw new Error(`the diagnostic check accepts ${code} (exit ${exit}) for a ${spec.warning ? 'warning' : 'error'} case expecting ${spec.expect}`);
  }
  const results = [];
  for (const [i, spec] of DIAGNOSTICS.entries()) {
    const dir = freshProject(`diag-${i}`);
    fs.writeFileSync(path.join(dir, 'src/example.uxdsl'), spec.css);
    if (spec.theme) fs.writeFileSync(path.join(dir, 'uxdsl.theme.json'), `${JSON.stringify(spec.theme, null, 2)}\n`);
    const r = run(dir, ['build', '--entry', 'src/example.uxdsl', '--out', 'dist/example.css']);
    const code = (r.stderr.match(/\b(UXD_[A-Z0-9_]+)\b/) || [])[1] || null;
    const mismatch = diagnosticMismatch(spec, r.exit, code);
    if (mismatch) throw new Error(`diagnostic case "${spec.title}": ${mismatch}.\n${r.stderr}`);
    results.push({ code, title: spec.title, ...(spec.warning ? { warning: true } : {}), source: spec.css, theme: spec.theme || null, argv: r.argv, exit: r.exit, stderr: r.stderr });
  }
  return results;
}

// ------------------------------------------------------------------ main ----

async function main() {
  if (!fs.existsSync(path.join(PLAYGROUND, 'node_modules/uxdsl/dist/entries/index.js'))) throw new Error('uxdsl is not built: run `npm run local-deps` in packages/playground-nextjs first.');
  fs.mkdirSync(WORK, { recursive: true });
  try {
    const cli = captureCli();
    cli.watch = await captureWatch();
    const compiler = { diagnostics: captureDiagnostics() };
    const files = [[CLI_OUT, cli], [DIAG_OUT, compiler]].map(([file, data]) => [file, `${JSON.stringify({ generatedBy: 'packages/playground-nextjs/scripts/capture-capabilities.js — do not edit; run it to refresh', ...data }, null, 2)}\n`]);
    if (CHECK) {
      const stale = files.filter(([file, text]) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text).map(([file]) => path.relative(PLAYGROUND, file));
      if (stale.length) {
        console.error(`Stale captured output: ${stale.join(', ')}. The CLI or the compiler now prints something else than the playground shows.\nRun: node packages/playground-nextjs/scripts/capture-capabilities.js`);
        process.exitCode = 1;
        return;
      }
      console.log('Captured CLI and compiler output is up to date.');
    } else {
      fs.mkdirSync(OUT_DIR, { recursive: true });
      for (const [file, text] of files) fs.writeFileSync(file, text);
      console.log(`wrote ${files.map(([f]) => path.relative(PLAYGROUND, f)).join(', ')}`);
    }
  } finally {
    fs.rmSync(WORK, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
