#!/usr/bin/env node
'use strict';

// Acceptance gate for `uxdsl/next`, installed from a real tarball: a Next.js
// App Router project imports `.uxdsl` files directly — a global stylesheet
// from the root layout and a CSS Module from the page — with the one line
// `module.exports = withUxdsl({...})` in next.config.js.
//
// Two Next.js versions, each in its own fresh install next to the tarball:
// `next@~13.5` (the oldest with a stable App Router; webpack) and `next@^16`
// (the current major; Turbopack by default, webpack with `--webpack`). For
// each bundler of each version:
//
//   build      `next build` (static export) served and read in real Chrome:
//              the project's uxdsl.theme.json is discovered (its primary
//              reaches :root and the tokens), Density steps at the theme's
//              breakpoints, a Sass partial `@use`d by the stylesheet applies
//              (Dart Sass inside compile()), and the CSS Module's class is
//              hashed and styled by `@ds-surface`;
//   dev        `next dev`: the same styles, then a save of the stylesheet, of
//              the partial and of uxdsl.theme.json each reach the open page
//              without a reload;
//   control    the same project without `withUxdsl`: the build fails at the
//              `.uxdsl` import — the wrapper is what makes it work.

const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { packAndInstall, REPO_ROOT } = require('../lib/tarball-consumer');

const { chromium } = createRequire(path.join(REPO_ROOT, 'fixtures/mig02-nextjs-cssmodules/package.json'))('playwright-core');
const CHROME = process.env.UXDSL_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** The Next.js versions the gate installs, with their React and bundlers. */
const SCENARIOS = [
  { next: 'next@~13.5', react: '18', bundlers: ['webpack'] },
  { next: 'next@^16', react: '19', bundlers: ['turbopack', 'webpack'] },
];

const checks = [];
function check(label, condition, detail = '') {
  checks.push({ label, ok: !!condition });
  console.log(`  ${condition ? 'ok ' : 'FAIL'} - ${label}${condition || !detail ? '' : `\n         ${detail}`}`);
}

const STYLE = `@use './parts/accent.uxdsl' as accent;

@uxdsl theme;

body {
  margin: density(4);
}

.hello h1 {
  @ds-typo(h1);
  color: palette(primary.main);
  @include accent.case;
}
`;
const PARTIAL = `@mixin case {
  text-transform: uppercase;
}
`;
const CARD = `.card {
  @ds-surface(contained primary);
}
`;
const THEME = `${JSON.stringify({ palette: { primary: { main: '#0055aa' } } }, null, 2)}\n`;
const FILES = {
  'app/layout.js': `import './style.uxdsl';

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
`,
  'app/page.js': `import styles from './card.module.uxdsl';

export default function Page() {
  return <main className="hello"><h1>Hello UXDSL</h1><div id="card" className={styles.card}>card</div></main>;
}
`,
  'app/style.uxdsl': STYLE,
  'app/parts/accent.uxdsl': PARTIAL,
  'app/card.module.uxdsl': CARD,
  'uxdsl.theme.json': THEME,
};
const WITH_UXDSL = `const { withUxdsl } = require('uxdsl/next');

module.exports = withUxdsl({ output: 'export' });
`;
const WITHOUT_UXDSL = `module.exports = { output: 'export' };
`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}
async function reachable(url, ms = 120000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).status < 500) return true; } catch { /* not up yet */ }
    await wait(500);
  }
  return false;
}

/** Serves a static export. */
async function serve(root) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    let file = path.join(root, url === '/' ? 'index.html' : url);
    if (!fs.existsSync(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`;
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; res.end(); return; }
    res.setHeader('content-type', file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

/** What the page computes, at the page's current width. */
function readStyles(page) {
  return page.evaluate(() => {
    const h1 = getComputedStyle(document.querySelector('.hello h1'));
    const cardEl = document.getElementById('card');
    const card = getComputedStyle(cardEl);
    return {
      rootPrimary: getComputedStyle(document.documentElement).getPropertyValue('--uxdsl__palette__primary-main').trim(),
      bodyMargin: getComputedStyle(document.body).marginTop,
      h1Color: h1.color,
      h1Transform: h1.textTransform,
      h1Weight: h1.fontWeight,
      cardClass: cardEl.className,
      cardBg: card.backgroundColor,
      cardPadding: card.paddingTop,
    };
  });
}

/** The checks every served page passes: theme, Density, typography role, Sass partial, CSS Module. */
async function checkPage(page, label) {
  await page.setViewportSize({ width: 500, height: 600 });
  const narrow = await readStyles(page);
  await page.setViewportSize({ width: 1280, height: 600 });
  const wide = await readStyles(page);
  check(`${label}: the project's uxdsl.theme.json is discovered and the theme reaches :root`, /^#(0055aa|05a)$/i.test(wide.rootPrimary), JSON.stringify(wide));
  check(`${label}: density(4) steps at the theme's breakpoints (12px at 500px, 24px at 1280px)`, narrow.bodyMargin === '12px' && wide.bodyMargin === '24px', `${narrow.bodyMargin} / ${wide.bodyMargin}`);
  check(`${label}: @ds-typo(h1) and palette(primary.main) style the heading`, wide.h1Color === 'rgb(0, 85, 170)' && wide.h1Weight !== '400', JSON.stringify(wide));
  check(`${label}: the Sass partial's mixin applies (Dart Sass inside compile())`, wide.h1Transform === 'uppercase', wide.h1Transform);
  check(`${label}: the CSS Module's class is hashed and @ds-surface(contained primary) styles it`, wide.cardClass && wide.cardClass !== 'card' && wide.cardBg === 'rgb(0, 85, 170)' && wide.cardPadding !== '0px', JSON.stringify(wide));
}

/** A bundler flag for a Next.js major: `--webpack` on 16, nothing before. */
function bundlerArgs(major, bundler) {
  return bundler === 'webpack' && major >= 16 ? ['--webpack'] : [];
}

function nextBuild(dir, next, args) {
  fs.rmSync(path.join(dir, '.next'), { recursive: true, force: true });
  fs.rmSync(path.join(dir, 'out'), { recursive: true, force: true });
  try {
    execFileSync(process.execPath, [next, 'build', ...args], { cwd: dir, encoding: 'utf8', stdio: 'pipe', timeout: 600000, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
    return { ok: true, output: '' };
  } catch (error) {
    return { ok: false, output: `${error.stdout || ''}${error.stderr || ''}` };
  }
}

async function scenario(browser, { next: range, react, bundlers }) {
  const { dir, run, write } = packAndInstall({ tmpPrefix: 'uxdsl-next-adapter-' });
  run('npm', ['install', range, `react@${react}`, `react-dom@${react}`, '--ignore-scripts', '--no-audit', '--no-fund']);
  const version = JSON.parse(fs.readFileSync(path.join(dir, 'node_modules/next/package.json'), 'utf8')).version;
  const major = Number(version.split('.')[0]);
  const next = path.join(dir, 'node_modules/next/dist/bin/next');
  console.log(`\n[${range}] installed next ${version}`);
  for (const [file, content] of Object.entries(FILES)) write(file, content);

  for (const bundler of bundlers) {
    const label = `next ${version} ${bundler}`;
    write('next.config.js', WITH_UXDSL);
    write('app/style.uxdsl', STYLE);
    write('app/parts/accent.uxdsl', PARTIAL);
    write('uxdsl.theme.json', THEME);

    // build
    const built = nextBuild(dir, next, bundlerArgs(major, bundler));
    check(`${label} build: next build succeeds with .uxdsl imports`, built.ok, built.output.split('\n').slice(-15).join('\n         '));
    if (built.ok) {
      const site = await serve(path.join(dir, 'out'));
      const page = await browser.newPage();
      try {
        await page.goto(site.url, { waitUntil: 'networkidle' });
        await checkPage(page, `${label} build`);
      } finally {
        await page.close();
        site.close();
      }
    }

    // dev
    fs.rmSync(path.join(dir, '.next'), { recursive: true, force: true });
    const port = await freePort();
    let output = '';
    const server = spawn(process.execPath, [next, 'dev', '-p', String(port), ...bundlerArgs(major, bundler)], { cwd: dir, detached: true, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
    server.stdout.on('data', (data) => { output += data; });
    server.stderr.on('data', (data) => { output += data; });
    const page = await browser.newPage();
    try {
      // localhost, not 127.0.0.1: Next 15.2 and later refuse the HMR socket
      // from an origin that is not allowed (`allowedDevOrigins`) in next dev.
      const url = `http://localhost:${port}/`;
      const up = await reachable(url);
      check(`${label} dev: next dev serves the page`, up, output.slice(-1500));
      if (up) {
        await page.goto(url, { waitUntil: 'networkidle' });
        await checkPage(page, `${label} dev`);
        await page.evaluate(() => { window.__uxdslSamePage = true; });
        const until = async (predicate) => {
          for (let i = 0; i < 60; i++) {
            const now = await readStyles(page).catch(() => null);
            if (now && predicate(now)) return now;
            await wait(500);
          }
          return readStyles(page).catch(() => null);
        };
        write('app/style.uxdsl', STYLE.replace('density(4)', 'density(7)'));
        const afterStyle = await until((s) => s.bodyMargin !== '24px');
        check(`${label} dev: a save of the stylesheet reaches the open page (density(7): 50px)`, afterStyle && afterStyle.bodyMargin === '50px', JSON.stringify(afterStyle));
        write('app/parts/accent.uxdsl', PARTIAL.replace('uppercase', 'lowercase'));
        const afterPartial = await until((s) => s.h1Transform !== 'uppercase');
        check(`${label} dev: a save of the @use'd partial reaches the open page`, afterPartial && afterPartial.h1Transform === 'lowercase', JSON.stringify(afterPartial));
        write('uxdsl.theme.json', THEME.replace('#0055aa', '#aa0055'));
        const afterTheme = await until((s) => s.h1Color !== 'rgb(0, 85, 170)');
        check(`${label} dev: a save of uxdsl.theme.json reaches the open page (primary #aa0055)`, afterTheme && afterTheme.h1Color === 'rgb(170, 0, 85)' && afterTheme.cardBg === 'rgb(170, 0, 85)', JSON.stringify(afterTheme));
        check(`${label} dev: the three saves applied without a page reload`, await page.evaluate(() => window.__uxdslSamePage === true).catch(() => false));
      }
    } finally {
      await page.close();
      try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already gone */ }
      await wait(1000);
    }

    // control
    write('next.config.js', WITHOUT_UXDSL);
    write('app/style.uxdsl', STYLE);
    write('app/parts/accent.uxdsl', PARTIAL);
    write('uxdsl.theme.json', THEME);
    const bare = nextBuild(dir, next, bundlerArgs(major, bundler));
    check(`${label} control: without withUxdsl the build fails at the .uxdsl import`, !bare.ok && /style\.uxdsl/.test(bare.output) && /Unknown module type|appropriate loader|Module parse failed/.test(bare.output), bare.output.split('\n').slice(-10).join('\n         '));
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    for (const entry of SCENARIOS) await scenario(browser, entry);
  } finally {
    await browser.close();
  }
  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${failed.length ? 'FAIL' : 'PASS'}: ${checks.length - failed.length}/${checks.length} checks — .uxdsl imported directly in Next.js through uxdsl/next, in Chrome.`);
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
