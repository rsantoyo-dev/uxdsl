'use strict';

// MIG-B7-09 (FEAT-009): component tests for ThemeContext.tsx, the playground's
// one component with real logic. Until now it was covered only through the
// pieces extracted from it (theme-scheduler.js) and by the runtime's own tests;
// nothing exercised the component — which is where two real defects were.
//
// Each scenario is a function of the component under test, so the same body runs
// twice: against the real component (must pass) and against a copy with one
// behavior deliberately broken (must fail). A component test that cannot be made
// to fail proves nothing. Two of those copies are the code as it was before this
// story's fixes.
//
// Every scenario installs its own jsdom document: the runtime keeps its state per
// document, so reusing one would let a scenario see the previous one's theme.

const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const harness = require('./lib/component-harness.cjs');

harness.installDom();
const { render, act, cleanup } = require('@testing-library/react');
const { themes } = require('../themes.js');

afterEach(() => cleanup());

const STYLE_ID = 'uxdsl-ssr-theme';
const { STORAGE_KEY } = require('../src/lib/theme-history.js');
const frame = () => new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
// The component stamps each step of the own theme with the time, and changes closer together
// than its merge window are one step. The clock here only moves when a test says so: a second
// after every settled change by default (each is then a step of its own), less when the test
// is a drag.
const clock = { now: 1_800_000_000_000 };
Date.now = () => clock.now;
const settle = async (advance = 1000) => {
  await act(async () => { await frame(); await frame(); });
  clock.now += advance;
};
const themeCss = () => (document.getElementById(STYLE_ID) || { textContent: '' }).textContent;
const has = (hex) => new RegExp(hex.replace('#', '#?'), 'i').test(themeCss());
// A theme leaf is written in the value grammar — the base says `color(purple.700)`
// (stability phase 5), a named theme may say a literal — and the stylesheet carries
// its compiled form, so the comparison goes through the same compiler.
const { tokenValueToCss } = require('uxdsl/engine');
const primaryOf = (name) => tokenValueToCss(themes[name].palette.primary.main);
// The light-mode `--uxdsl__palette__primary-main` actually on the page. Searching
// the whole stylesheet for a hex is a weak proxy: green's primary also appears in
// purple's CSS under another role, so a wrong theme still "contained" it.
const appliedPrimary = () => ((themeCss().match(/--uxdsl__palette__primary-main:\s*([^;]+);/) || [])[1] || '').trim().toLowerCase();

/** Mounts the provider, exposing the latest context value as `.ctx`. */
async function mount({ ThemeContextProvider, useTheme }) {
  const seen = { ctx: null };
  const Probe = () => { seen.ctx = useTheme(); return null; };
  render(React.createElement(ThemeContextProvider, null, React.createElement(Probe)));
  await settle();
  return seen;
}

/** Captures console output the component writes on purpose (rejected themes). */
function captureConsole() {
  const errors = [];
  const original = { error: console.error, warn: console.warn };
  console.error = (...args) => errors.push(args.join(' '));
  console.warn = () => {};
  return { errors, restore: () => Object.assign(console, original) };
}

// --- scenarios: each takes the loaded component and throws when it does not hold ---

const scenarios = {
  async initialization(component) {
    harness.installDom();
    const seen = await mount(component);
    assert.equal(document.querySelectorAll(`#${STYLE_ID}`).length, 1, 'exactly one managed stylesheet');
    assert.ok(themeCss().length > 1000, 'the default theme was applied on mount');
    assert.equal(appliedPrimary(), primaryOf('default').toLowerCase(), 'the applied CSS carries the default theme\'s primary colour');
    assert.equal(seen.ctx.currentTheme, 'default');
    assert.equal(seen.ctx.hasOwnTheme, false);
    assert.equal(seen.ctx.isDark, false);
  },

  async initializationRemovesOnlyWhatItRetired(component) {
    harness.installDom();
    // Elements the provider used to manage (retired), one it never did, and an
    // inline property the app owns. Nothing writes inline `--uxdsl__*` tokens any
    // more (the per-token runtime is gone), so the provider has no inline
    // properties of its own to clear — and must not touch the app's.
    document.head.insertAdjacentHTML('beforeend', '<link id="uxdsl-google-fonts"><style id="uxdsl-typography-theme"></style><style id="app-owned"></style>');
    document.documentElement.style.setProperty('--app-token', 'keep');
    await mount(component);
    assert.equal(document.getElementById('uxdsl-google-fonts'), null, 'retired font <link> removed');
    assert.equal(document.getElementById('uxdsl-typography-theme'), null, 'retired typography <style> removed');
    assert.ok(document.getElementById('app-owned'), 'an element the app owns is left alone');
    assert.equal(document.documentElement.style.getPropertyValue('--app-token'), 'keep', 'an inline property the app owns is left alone');
  },

  async switchTheme(component) {
    harness.installDom();
    const seen = await mount(component);
    const initial = themeCss();
    // The site has two themes. A ready-made theme of its configuration becomes the own one.
    act(() => seen.ctx.applyReadyTheme('green'));
    await settle();
    assert.equal(seen.ctx.currentTheme, 'custom');
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin], ['Green', 'green']);
    assert.equal(appliedPrimary(), primaryOf('green').toLowerCase(), 'the green theme\'s primary colour is on the page, not another theme\'s');
    assert.notEqual(themeCss(), initial);
    assert.equal(document.querySelectorAll(`#${STYLE_ID}`).length, 1, 'switching swaps the stylesheet, it does not add one');
    act(() => seen.ctx.applyReadyTheme('green'));
    await settle();
    assert.equal(seen.ctx.history.length, 1, 'the state the page already shows is not a second step');
    const moved = seen.ctx.moved;
    act(() => seen.ctx.switchTheme('default'));
    await settle();
    assert.equal(themeCss(), initial, 'switching back restores the default CSS exactly');
    assert.equal(seen.ctx.currentTheme, 'default');
    assert.equal(seen.ctx.customThemeName, null);
    assert.equal(seen.ctx.customThemeOrigin, 'default');
    assert.equal(seen.ctx.hasOwnTheme, true, 'leaving the own theme keeps it');
    assert.equal(seen.ctx.moved, moved + 1);
    act(() => seen.ctx.switchTheme('custom'));
    await settle();
    assert.equal(seen.ctx.currentTheme, 'custom');
    assert.equal(appliedPrimary(), primaryOf('green').toLowerCase(), 'and Own brings it back');
    assert.equal(seen.ctx.history.length, 1);
    assert.equal(seen.ctx.moved, moved + 2);
  },

  async customEdit(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('mine', { palette: { primary: { main: '#123456' } } }));
    await settle();
    assert.ok(has('#123456'), 'the edit reached the page');
    assert.equal(seen.ctx.currentTheme, 'custom');
    assert.equal(seen.ctx.customThemeName, 'mine');
  },

  async editsLayerUnlessReplaced(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('a', { palette: { primary: { main: '#111111' } } }));
    await settle();
    act(() => seen.ctx.setCustomTheme('a', { palette: { secondary: { main: '#222222' } } }));
    await settle();
    assert.ok(has('#111111') && has('#222222'), 'a later edit layers over the earlier one');
    act(() => seen.ctx.setCustomTheme('b', { palette: { secondary: { main: '#333333' } } }, { replace: true }));
    await settle();
    assert.ok(has('#333333'), 'the replacing edit applied');
    assert.ok(!has('#111111') && !has('#222222'), '`replace` starts again from the common base, not from the earlier edits');
  },

  async independentEditsInOneFrame(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => {
      seen.ctx.setCustomTheme('two', { palette: { primary: { main: '#123456' } } });
      seen.ctx.setCustomTheme('two', { palette: { secondary: { main: '#654321' } } });
    });
    await settle();
    assert.ok(has('#123456'), 'the first of two independent edits in one frame survives');
    assert.ok(has('#654321'), 'and so does the second');
  },

  async abandonedEditNeverLands(component) {
    harness.installDom();
    const seen = await mount(component);
    const initial = themeCss();
    act(() => {
      seen.ctx.setCustomTheme('abandoned', { palette: { primary: { main: '#abcdef' } } });
      seen.ctx.switchTheme('default'); // the user moves on before the frame
    });
    await settle();
    assert.ok(!has('#abcdef'), 'an edit queued before switching theme must not land on the new theme');
    assert.equal(seen.ctx.currentTheme, 'default');
    assert.equal(themeCss(), initial);
    assert.equal(seen.ctx.hasOwnTheme, false, 'and it is not a step of the own theme');
    // The same before a move to another step.
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa02' } } }));
    await settle();
    act(() => {
      seen.ctx.setCustomTheme('abandoned', { palette: { primary: { main: '#abcdef' } } });
      seen.ctx.stepOwnTheme(-1);
    });
    await settle();
    assert.equal(appliedPrimary(), '#10aa01', 'the step asked for is on the page, not the abandoned edit');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 0]);
  },

  async refusedEditKeepsTheAppliedTheme(component) {
    harness.installDom();
    const spy = captureConsole();
    try {
      const seen = await mount(component);
      const before = themeCss();
      // Moving an existing breakpoint threshold changes what compiled components
      // would emit, so the runtime refuses it (UXD_THEME_STRUCTURE).
      act(() => seen.ctx.setCustomTheme('refused', { breakpoints: { md: 900 } }));
      await settle();
      assert.equal(themeCss(), before, 'the page keeps the CSS it had');
      assert.ok(spy.errors.some((line) => /rejected; the applied theme was kept/.test(line)), 'the refusal is reported');
      assert.equal(seen.ctx.currentTheme, 'default', 'the UI must not claim a theme that is not on the page');
      assert.equal(seen.ctx.customThemeName, null);
      assert.equal(seen.ctx.hasOwnTheme, false, 'and a refused edit is not a step of the own theme');
      // …and the refusal must not poison what comes next.
      act(() => seen.ctx.setCustomTheme('fine', { palette: { primary: { main: '#123456' } } }));
      await settle();
      assert.ok(has('#123456'), 'an edit after a refused one is not refused with it');
      assert.equal(seen.ctx.currentTheme, 'custom');
    } finally { spy.restore(); }
  },

  async invalidThemeThrowsAndChangesNothing(component) {
    harness.installDom();
    const seen = await mount(component);
    const before = themeCss();
    assert.throws(() => seen.ctx.setCustomTheme('bad', { densities: { 99: 'bogus(' } }), /UXD_DENSITY_VALUE/);
    await settle();
    assert.equal(themeCss(), before);
    assert.equal(seen.ctx.currentTheme, 'default');
  },

  async everyChangeIsAStep(component) {
    harness.installDom();
    const seen = await mount(component);
    assert.equal(seen.ctx.hasOwnTheme, false);
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index, seen.ctx.history.limit], [0, -1, 10]);
    // The editors pass this name when they have none: the own theme has one of its own.
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    assert.equal(seen.ctx.hasOwnTheme, true, 'the first change makes the own theme');
    assert.equal(seen.ctx.customThemeName, 'My theme');
    assert.equal(seen.ctx.customThemeOrigin, 'default');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [1, 0]);
    assert.deepEqual([seen.ctx.history.canBack, seen.ctx.history.canForward], [false, false]);
    const moved = seen.ctx.moved;
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { secondary: { main: '#10aa02' } } }));
    await settle();
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 1], 'the second change is a second step');
    assert.deepEqual([seen.ctx.history.canBack, seen.ctx.history.canForward], [true, false]);
    assert.equal(seen.ctx.moved, moved, 'an edit is not a move between themes or steps');
    // Back: the page is what it was one step ago.
    let went;
    act(() => { went = seen.ctx.stepOwnTheme(-1); });
    await settle();
    assert.equal(went, true);
    assert.ok(has('#10aa01') && !has('#10aa02'), 'Back shows the first step, without the second change');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 0], 'Back keeps every step');
    assert.deepEqual([seen.ctx.history.canBack, seen.ctx.history.canForward], [false, true]);
    assert.equal(seen.ctx.moved, moved + 1);
    act(() => { went = seen.ctx.stepOwnTheme(-1); });
    assert.equal(went, false, 'there is nothing before the first step');
    // Forward: the second change again.
    act(() => { went = seen.ctx.stepOwnTheme(1); });
    await settle();
    assert.equal(went, true);
    assert.ok(has('#10aa01') && has('#10aa02'));
    act(() => { went = seen.ctx.stepOwnTheme(1); });
    assert.equal(went, false, 'there is nothing after the newest step');
    // A step by its number, then a change from there: the steps after it are dropped.
    act(() => { went = seen.ctx.goToOwnStep(0); });
    await settle();
    assert.equal(went, true);
    assert.equal(seen.ctx.history.index, 0);
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { tertiary: { main: '#10aa03' } } }));
    await settle();
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 1], 'a change after Back replaces what came after');
    assert.ok(has('#10aa01') && has('#10aa03') && !has('#10aa02'));
    assert.equal(seen.ctx.history.canForward, false);
  },

  async aChangeOnDefaultIsAddedAfterEveryStep(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    act(() => seen.ctx.switchTheme('default'));
    await settle();
    assert.equal(seen.ctx.history.canBack, false, 'Back and Forward exist only while the own theme is on the page');
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { secondary: { main: '#10aa02' } } }));
    await settle();
    assert.equal(seen.ctx.currentTheme, 'custom');
    assert.ok(has('#10aa02') && !has('#10aa01'), 'the change was made to Default, the theme on the page');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 1], 'and no step of the own theme was lost for it');
    act(() => { seen.ctx.stepOwnTheme(-1); });
    await settle();
    assert.ok(has('#10aa01') && !has('#10aa02'));
  },

  async onlyTheLastTenStepsAreKept(component) {
    harness.installDom();
    const seen = await mount(component);
    const colors = Array.from({ length: 12 }, (_, at) => `#0b0c${10 + at}`);
    for (const main of colors) {
      act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main } } }));
      await settle();
    }
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [10, 9], 'the oldest steps made room');
    assert.equal(appliedPrimary(), colors[11]);
    act(() => { seen.ctx.goToOwnStep(0); });
    await settle();
    assert.equal(appliedPrimary(), colors[2], 'the oldest step kept is the third change');
    assert.equal(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).steps.length, 10, 'and the browser holds the same ten');
  },

  async aDragIsOneStep(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    // A dragged picker: a change every few frames, far closer together than a second.
    for (const main of ['#10aa02', '#10aa03', '#10aa04']) {
      act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main } } }));
      await settle(50);
    }
    assert.equal(appliedPrimary(), '#10aa04');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 1], 'the drag is one step, not one per frame');
    act(() => { seen.ctx.stepOwnTheme(-1); });
    await settle();
    assert.equal(appliedPrimary(), '#10aa01', 'and Back goes to before the drag');
  },

  async aReadyThemeIsAStepOfTheOwnTheme(component) {
    harness.installDom();
    const seen = await mount(component);
    assert.equal(seen.ctx.backgroundImage, 'abstract purple curves');
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    act(() => seen.ctx.applyReadyTheme('slate'));
    await settle();
    assert.equal(seen.ctx.currentTheme, 'custom');
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['Slate', 'slate', 'abstract geometric shapes']);
    assert.equal(appliedPrimary(), primaryOf('slate').toLowerCase());
    assert.ok(!has('#10aa01'), 'a ready-made theme starts from the base, not from the changes before it');
    assert.equal(seen.ctx.history.length, 2);
    // A change made to it is a step of the same theme.
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { secondary: { main: '#10aa02' } } }));
    await settle();
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['Slate', 'slate', 'abstract geometric shapes']);
    assert.equal(appliedPrimary(), primaryOf('slate').toLowerCase());
    // So is the whole theme written back under its name (`replace`), as the JSON editor does.
    act(() => seen.ctx.setCustomTheme('Slate', { ...seen.ctx.activeThemeData, colors: { ...seen.ctx.activeThemeData.colors, white: '#fefefe' } }, { replace: true }));
    await settle();
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['Slate', 'slate', 'abstract geometric shapes']);
    assert.ok(has('#10aa02') && has('#fefefe'));
    // A theme under another name that replaces everything is a new start. The image it asks
    // the hero for is kept on the step, not handed to the runtime as a part of the theme.
    act(() => seen.ctx.setCustomTheme('Ocean', { palette: { primary: { main: '#0b5c8a' } }, backgroundImage: 'ocean waves' }, { replace: true }));
    await settle();
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['Ocean', 'default', 'ocean waves']);
    assert.equal(appliedPrimary(), '#0b5c8a');
    assert.equal(seen.ctx.activeThemeData.backgroundImage, undefined);
    assert.equal(seen.ctx.history.length, 5);
    // Each step comes back with its own name, origin and image.
    act(() => { seen.ctx.stepOwnTheme(-1); });
    await settle();
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['Slate', 'slate', 'abstract geometric shapes']);
    act(() => { seen.ctx.goToOwnStep(0); });
    await settle();
    assert.deepEqual([seen.ctx.customThemeName, seen.ctx.customThemeOrigin, seen.ctx.backgroundImage], ['My theme', 'default', 'abstract purple curves']);
    assert.deepEqual(seen.ctx.history.steps.map((step) => step.name), ['My theme', 'Slate', 'Slate', 'Slate', 'Ocean']);
  },

  async theOwnThemeSurvivesAReload(component) {
    harness.installDom();
    let seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { secondary: { main: '#10aa02' } } }));
    await settle();
    act(() => { seen.ctx.stepOwnTheme(-1); });
    await settle();
    // A reload: the provider mounts again over the same browser storage.
    cleanup();
    seen = await mount(component);
    assert.equal(seen.ctx.currentTheme, 'custom', 'the own theme is on the page, as it was');
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [2, 0], 'at the step it was left on, with every step');
    assert.ok(has('#10aa01') && !has('#10aa02'));
    assert.equal(seen.ctx.customThemeName, 'My theme');
    assert.equal(seen.ctx.history.canForward, true);
    // Left on Default, the page reloads on Default, with the own theme a click away.
    act(() => seen.ctx.switchTheme('default'));
    await settle();
    cleanup();
    seen = await mount(component);
    assert.equal(seen.ctx.currentTheme, 'default');
    assert.ok(!has('#10aa01'));
    assert.equal(seen.ctx.hasOwnTheme, true);
    act(() => seen.ctx.switchTheme('custom'));
    await settle();
    assert.ok(has('#10aa01') && !has('#10aa02'), 'the own theme comes back at the step it was left on');
  },

  async aStoredStepThatNoLongerAppliesIsDropped(component) {
    harness.installDom();
    const spy = captureConsole();
    try {
      // What an earlier build of the site may have left: a step that is no longer valid (the
      // one that was on the page), one the page can no longer take (a moved breakpoint), one
      // that is fine.
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        on: true,
        index: 0,
        steps: [
          { name: 'Broken', origin: 'default', override: { densities: { 99: 'bogus(' } }, at: 1 },
          { name: 'Moved', origin: 'default', override: { breakpoints: { md: 900 } }, at: 2 },
          { name: 'Fine', origin: 'green', override: { palette: { primary: { main: '#123456' } } }, at: 3 },
        ],
      }));
      const seen = await mount(component);
      const initial = themeCss();
      assert.equal(seen.ctx.currentTheme, 'default', 'the page keeps Default');
      assert.equal(appliedPrimary(), primaryOf('default').toLowerCase());
      assert.deepEqual(seen.ctx.history.steps.map((step) => step.name), ['Moved', 'Fine'], 'the invalid step is gone');
      let opened;
      act(() => { opened = seen.ctx.goToOwnStep(0); });
      await settle();
      assert.equal(opened, false);
      assert.equal(themeCss(), initial, 'a refused step leaves the page as it was');
      assert.equal(seen.ctx.currentTheme, 'default');
      assert.deepEqual(seen.ctx.history.steps.map((step) => step.name), ['Fine']);
      act(() => seen.ctx.switchTheme('custom'));
      await settle();
      assert.equal(seen.ctx.currentTheme, 'custom');
      assert.equal(appliedPrimary(), '#123456');
      assert.equal(seen.ctx.customThemeOrigin, 'green');
      assert.deepEqual(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).steps.map((step) => step.name), ['Fine'], 'and the browser holds what is listed');
    } finally { spy.restore(); }
  },

  async ownSkipsTheStepsItCanNoLongerApply(component) {
    harness.installDom();
    const spy = captureConsole();
    try {
      // The own theme was left (Default on the page) on a step this build refuses.
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        on: false,
        index: 1,
        steps: [
          { name: 'Fine', origin: 'default', override: { palette: { primary: { main: '#123456' } } }, at: 1 },
          { name: 'Moved', origin: 'default', override: { breakpoints: { md: 900 } }, at: 2 },
        ],
      }));
      const seen = await mount(component);
      assert.equal(seen.ctx.currentTheme, 'default');
      act(() => seen.ctx.switchTheme('custom'));
      await settle();
      assert.equal(seen.ctx.currentTheme, 'custom', 'Own opens the step that takes the refused one\'s place');
      assert.equal(appliedPrimary(), '#123456');
      assert.deepEqual(seen.ctx.history.steps.map((step) => step.name), ['Fine']);
    } finally { spy.restore(); }
  },

  async forgettingTheOwnTheme(component) {
    harness.installDom();
    let seen = await mount(component);
    const initial = themeCss();
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#10aa01' } } }));
    await settle();
    act(() => seen.ctx.clearOwnTheme());
    await settle();
    assert.equal(themeCss(), initial, 'the page is on Default again, exactly');
    assert.equal(seen.ctx.currentTheme, 'default');
    assert.equal(seen.ctx.hasOwnTheme, false);
    assert.deepEqual([seen.ctx.history.length, seen.ctx.history.index], [0, -1]);
    let went;
    act(() => { seen.ctx.switchTheme('custom'); went = seen.ctx.stepOwnTheme(-1); });
    await settle();
    assert.equal(went, false);
    assert.equal(seen.ctx.currentTheme, 'default', 'there is no own theme to switch to');
    cleanup();
    seen = await mount(component);
    assert.equal(seen.ctx.hasOwnTheme, false, 'and none after a reload');
  },

  async aBrowserWithoutStorageStillEdits(component) {
    harness.installDom();
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    const seen = await mount(component);
    act(() => seen.ctx.setCustomTheme('Custom Theme', { palette: { primary: { main: '#123456' } } }));
    await settle();
    assert.ok(has('#123456'));
    assert.equal(seen.ctx.hasOwnTheme, true, 'the own theme is kept for the visit');
    act(() => seen.ctx.switchTheme('default'));
    await settle();
    assert.ok(!has('#123456'));
    act(() => seen.ctx.switchTheme('custom'));
    await settle();
    assert.ok(has('#123456'));
  },

  async darkModeToggle(component) {
    harness.installDom();
    const seen = await mount(component);
    act(() => seen.ctx.toggleDarkMode());
    assert.equal(seen.ctx.isDark, true);
    assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
    act(() => seen.ctx.toggleDarkMode());
    assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  },

  async useThemeNeedsItsProvider({ useTheme }) {
    harness.installDom();
    const spy = captureConsole();
    try {
      const Orphan = () => { useTheme(); return null; };
      assert.throws(() => render(React.createElement(Orphan)), /useTheme must be used within a ThemeContextProvider/);
    } finally { spy.restore(); }
  },
};

const real = harness.loadComponent('src/components/ThemeContext.tsx');

for (const [name, run] of Object.entries(scenarios)) {
  test(`ThemeContext: ${name}`, async () => { await run(real); });
}

// --- negative controls -------------------------------------------------------
// Each entry breaks one behavior in a copy of the source and names the scenario
// that has to notice. The first two restore the code as it was before this
// story's fixes.

const mutations = [
  {
    label: 'before the fix: a refused edit still reaches React state',
    scenario: 'refusedEditKeepsTheAppliedTheme',
    edit: (src) => src.replace('if (lastApplyRef.current && !lastApplyRef.current.ok) return\n', ''),
  },
  {
    label: 'before the fix: an edit is built from the stale theme, not from what is pending',
    scenario: 'independentEditsInOneFrame',
    edit: (src) => src.replace('pendingCustomRef.current?.theme || activeThemeData || defaultTheme', 'activeThemeData || defaultTheme'),
  },
  {
    label: 'the ready-made "green" applies the purple theme (the doubled-case bug MIG-B6-30 fixed)',
    scenario: 'switchTheme',
    edit: (src) => src.replace('setCustomTheme(ready?.label ?? name, themes[name], {', 'setCustomTheme(ready?.label ?? name, themes.purple, {'),
  },
  {
    label: 'Default on the page still reports the own theme as the one on it',
    scenario: 'switchTheme',
    edit: (src) => src.replace('const step = store.on ? (currentStep(store) as Step | null) : null', 'const step = currentStep(store) as Step | null'),
  },
  {
    label: 'switching to Default no longer cancels the queued edit',
    scenario: 'abandonedEditNeverLands',
    edit: (src) => src.replace('scheduler?.cancel()\n    pendingCustomRef.current = null\n\n    // Apply first', 'pendingCustomRef.current = null\n\n    // Apply first'),
  },
  {
    label: 'moving to a step no longer cancels the queued edit',
    scenario: 'abandonedEditNeverLands',
    edit: (src) => src.replace('scheduler?.cancel()\n    pendingCustomRef.current = null\n    const wanted', 'pendingCustomRef.current = null\n    const wanted'),
  },
  {
    label: 'Back goes forward',
    scenario: 'everyChangeIsAStep',
    edit: (src) => src.replace('const to = index + delta', 'const to = index - delta'),
  },
  {
    label: 'every frame of a drag is a step',
    scenario: 'aDragIsOneStep',
    edit: (src) => src.replace('mergeWindow: MERGE_WINDOW', 'mergeWindow: 0'),
  },
  {
    label: 'an editor that writes a theme back under its own name resets where it started from',
    scenario: 'aReadyThemeIsAStepOfTheOwnTheme',
    edit: (src) => src.replace('const restarts = Boolean(options?.replace) && !continues', 'const restarts = Boolean(options?.replace)'),
  },
  {
    label: 'a step forgets the image its theme asked the hero for',
    scenario: 'aReadyThemeIsAStepOfTheOwnTheme',
    edit: (src) => src.replace('        backgroundImage: pending.backgroundImage,\n', ''),
  },
  {
    label: 'the own theme is kept in memory only, never written to the browser',
    scenario: 'theOwnThemeSurvivesAReload',
    edit: (src) => src.replace('    if (storage) persistStore(storage, next)\n', ''),
  },
  {
    label: 'a reload does not put the own theme back on the page',
    scenario: 'theOwnThemeSurvivesAReload',
    edit: (src) => src.replace('      if (stored.on) openStep(stored.index)\n', ''),
  },
  {
    label: 'a stored step is applied without being checked first, and kept when refused',
    scenario: 'aStoredStepThatNoLongerAppliesIsDropped',
    edit: (src) => src.replace("    if (!validateTheme(themeFamilies(theme)).ok || !applyThemeNow(theme).ok) {\n      commitStore(removeStep(storeRef.current, index) as OwnStore)\n      return false\n    }\n", '    applyThemeNow(theme)\n'),
  },
  {
    label: 'Own gives up at the first step it cannot apply',
    scenario: 'ownSkipsTheStepsItCanNoLongerApply',
    edit: (src) => src.replace('while (storeRef.current.steps.length > 0 && !openStep(storeRef.current.index)) { /* dropped */ }', 'openStep(storeRef.current.index)'),
  },
  {
    label: 'forgetting the own theme keeps its steps',
    scenario: 'forgettingTheOwnTheme',
    edit: (src) => src.replace('    if (storeRef.current.steps.length > 0) commitStore(emptyStore() as OwnStore)\n', ''),
  },
  {
    label: 'the retired managed elements are no longer removed',
    scenario: 'initializationRemovesOnlyWhatItRetired',
    edit: (src) => src.replace('      retireOldManagedElements()\n', ''),
  },
];

for (const { label, scenario, edit } of mutations) {
  test(`negative control: ${scenario} fails when ${label}`, async () => {
    const broken = harness.loadComponent('src/components/ThemeContext.tsx', { transform: edit });
    await assert.rejects(() => scenarios[scenario](broken), undefined, `${scenario} did not notice: ${label}`);
    // The same scenario must still pass on the real component (already covered above).
    await scenarios[scenario](real);
  });
}
