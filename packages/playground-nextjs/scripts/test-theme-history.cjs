// The own theme's history (src/lib/theme-history.js): the steps a browser keeps of the theme a
// visitor made, which of them is on the page, and what Back and Forward walk. ThemeContext's
// own tests cover when it is used.
const test = require('node:test');
const assert = require('node:assert/strict');
const { deepMergeTheme, validateTheme } = require('uxdsl/theme');
const { baseTheme, themes } = require('../themes');
const { themeDiff, themeFamilies } = require('../src/lib/theme-download.js');
const { DIALS, TOP, dialPatch, LOOKS, lookPatch } = require('../src/lib/quick-looks.js');
const { FONT_PRESETS, fontPresetPatch } = require('../src/lib/typography-editing.js');
const history = require('../src/lib/theme-history.js');

const { LIMIT, OWN_NAME } = history;
const change = (n, extra = {}) => ({ override: { spacing: { 4: `${n}rem` } }, name: OWN_NAME, origin: 'default', ...extra });
/** A store after `count` changes, a second apart: each its own step. */
const fill = (count) => {
  let store = history.emptyStore();
  for (let n = 1; n <= count; n += 1) store = history.recordStep(store, change(n), { now: n * 1000, mergeWindow: 400 });
  return store;
};
const values = (store) => store.steps.map((step) => step.override.spacing[4]);

function memoryStorage() {
  const items = new Map();
  return { getItem: (key) => (items.has(key) ? items.get(key) : null), setItem: (key, value) => { items.set(key, String(value)); } };
}

test('a name an editor passes when it has none is no name', () => {
  for (const name of ['Custom Theme', '', '  ', undefined, null]) assert.equal(history.isGenericName(name), true, String(name));
  assert.equal(history.isGenericName('Ocean night'), false);
});

test('every change is a step, and the newest is on the page', () => {
  const empty = history.emptyStore();
  assert.deepEqual(empty, { version: 1, on: false, index: -1, steps: [] });
  assert.equal(history.currentStep(empty), null);
  const one = history.recordStep(empty, change(1), { now: 5 });
  assert.deepEqual(one, { version: 1, on: true, index: 0, steps: [{ override: { spacing: { 4: '1rem' } }, name: OWN_NAME, origin: 'default', at: 5 }] });
  const three = fill(3);
  assert.deepEqual(values(three), ['1rem', '2rem', '3rem']);
  assert.equal(three.index, 2);
  assert.equal(history.currentStep(three).override.spacing[4], '3rem');
  // What is not a step changes nothing.
  assert.equal(history.recordStep(three, { override: 'no' }, { now: 9 }), three);
  assert.equal(history.recordStep(three, null, { now: 9 }), three);
  // A name or an origin that is not one gets the usual.
  const odd = history.recordStep(empty, { override: {}, name: '  ', origin: 'neon', backgroundImage: 'waves' }, { now: 1 });
  assert.deepEqual(odd.steps[0], { override: {}, name: OWN_NAME, origin: 'default', at: 1, backgroundImage: 'waves' });
});

test('a change that gives the state on the page is not a step', () => {
  const store = fill(2);
  assert.equal(history.recordStep(store, change(2), { now: 99000 }), store);
  // The same values under another name, origin or background are another state.
  assert.equal(history.recordStep(store, change(2, { name: 'Ocean' }), { now: 99000 }).steps.length, 3);
  assert.equal(history.recordStep(store, change(2, { origin: 'green' }), { now: 99000 }).steps.length, 3);
  assert.equal(history.recordStep(store, change(2, { backgroundImage: 'waves' }), { now: 99000 }).steps.length, 3);
});

test('changes that follow at once are one movement; another theme, or a pause, starts a step', () => {
  const at = (store, n, now, extra) => history.recordStep(store, change(n, extra), { now, mergeWindow: 400 });
  let store = at(history.emptyStore(), 1, 1000);
  store = at(store, 2, 1200);
  store = at(store, 3, 1500);
  assert.deepEqual(values(store), ['3rem'], 'a dragged picker');
  assert.equal(store.steps[0].at, 1500);
  store = at(store, 4, 1901);
  assert.deepEqual(values(store), ['3rem', '4rem'], 'past the window');
  store = at(store, 5, 1950, { name: 'Ocean' });
  assert.deepEqual(values(store), ['3rem', '4rem', '5rem'], 'another name');
  store = at(store, 6, 1960, { name: 'Ocean', origin: 'green' });
  assert.deepEqual(values(store), ['3rem', '4rem', '5rem', '6rem'], 'another origin');
  store = at(store, 7, 1970, { name: 'Ocean', origin: 'green' });
  assert.deepEqual(values(store), ['3rem', '4rem', '5rem', '7rem']);
  // Without a window nothing is merged.
  let apart = history.recordStep(history.emptyStore(), change(1), { now: 1 });
  apart = history.recordStep(apart, change(2), { now: 2 });
  assert.equal(apart.steps.length, 2);
  // A step gone back to is never the one replaced: what follows it is.
  let back = history.goTo(fill(3), 1);
  back = history.recordStep(back, change(8), { now: 3100, mergeWindow: 400 });
  assert.deepEqual(values(back), ['1rem', '2rem', '8rem']);
});

test('back and forward walk the steps; a change after going back drops what was ahead', () => {
  let store = fill(4);
  assert.equal(history.canBack(store), true);
  assert.equal(history.canForward(store), false);
  store = history.goTo(store, store.index - 1);
  store = history.goTo(store, store.index - 1);
  assert.equal(store.index, 1);
  assert.equal(history.canForward(store), true);
  assert.equal(history.goTo(store, store.index + 1).index, 2);
  assert.equal(history.goTo(store, 1), store, 'already there');
  assert.equal(history.goTo(store, 4), store, 'no such step');
  assert.equal(history.goTo(store, -1), store);
  assert.equal(history.goTo(store, 1.5), store);
  const first = history.goTo(store, 0);
  assert.equal(history.canBack(first), false);
  const edited = history.recordStep(store, change(9), { now: 50000, mergeWindow: 400 });
  assert.deepEqual(values(edited), ['1rem', '2rem', '9rem']);
  assert.equal(edited.index, 2);
  assert.equal(history.canForward(edited), false);
});

test('with Default on the page the steps wait, and a change is added after all of them', () => {
  const store = history.goTo(fill(4), 1);
  const off = history.setOn(store, false);
  assert.deepEqual({ on: off.on, index: off.index, steps: off.steps.length }, { on: false, index: 1, steps: 4 });
  assert.equal(history.setOn(off, false), off, 'nothing to write when nothing changed');
  assert.equal(history.canBack(off), false, 'Back and Forward belong to the own theme');
  assert.equal(history.canForward(off), false);
  assert.equal(history.setOn(off, true).index, 1, 'back on the step it was left on');
  assert.equal(history.setOn(history.emptyStore(), true).on, false, 'there is no own theme to put on');
  const added = history.recordStep(off, change(7), { now: 70000, mergeWindow: 400 });
  assert.deepEqual(values(added), ['1rem', '2rem', '3rem', '4rem', '7rem'], 'none is lost');
  assert.deepEqual({ on: added.on, index: added.index }, { on: true, index: 4 });
  // The newest step made again is that step, not a copy of it.
  const again = history.recordStep(off, change(4), { now: 70000 });
  assert.deepEqual(again.steps, off.steps);
  assert.deepEqual({ on: again.on, index: again.index }, { on: true, index: 3 });
});

test('past the limit the oldest step makes room', () => {
  const store = fill(LIMIT + 3);
  assert.equal(LIMIT, 10);
  assert.equal(store.steps.length, LIMIT);
  assert.equal(store.index, LIMIT - 1);
  assert.deepEqual(values(store).slice(0, 2), ['4rem', '5rem']);
  assert.equal(values(store).at(-1), `${LIMIT + 3}rem`);
});

test('a step that can no longer be applied is taken out', () => {
  const store = history.goTo(fill(4), 2);
  const before = history.removeStep(store, 0);
  assert.deepEqual(values(before), ['2rem', '3rem', '4rem']);
  assert.deepEqual({ on: before.on, index: before.index }, { on: true, index: 1 }, 'the step on the page is the same one');
  const after = history.removeStep(store, 3);
  assert.deepEqual({ on: after.on, index: after.index, steps: after.steps.length }, { on: true, index: 2, steps: 3 });
  const here = history.removeStep(store, 2);
  assert.deepEqual(values(here), ['1rem', '2rem', '4rem']);
  assert.deepEqual({ on: here.on, index: here.index }, { on: false, index: 2 }, 'the page is on Default');
  const last = history.removeStep(history.goTo(fill(2), 1), 1);
  assert.deepEqual({ on: last.on, index: last.index }, { on: false, index: 0 });
  assert.deepEqual(history.removeStep(fill(1), 0), history.emptyStore());
  assert.equal(history.removeStep(store, 9), store);
});

test('what was written is what is read', () => {
  const storage = memoryStorage();
  assert.deepEqual(history.loadStore(storage), history.emptyStore());
  let store = history.recordStep(fill(2), change(3, { name: 'Ocean night', origin: 'green', backgroundImage: 'waves' }), { now: 9000 });
  store = history.goTo(store, 1);
  assert.equal(history.persistStore(storage, store), true);
  assert.deepEqual(history.loadStore(storage), store);
  assert.equal(history.loadStore(storage).steps[2].backgroundImage, 'waves');
  const off = history.setOn(store, false);
  history.persistStore(storage, off);
  assert.deepEqual(history.loadStore(storage), off, 'Default on the page, the own theme where it was left');
});

test('a browser that refuses storage reads an empty store and reports the failed write', () => {
  const refusing = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); } };
  assert.deepEqual(history.loadStore(refusing), history.emptyStore());
  assert.equal(history.persistStore(refusing, fill(1)), false);
  assert.deepEqual(history.loadStore(null), history.emptyStore());
  assert.equal(history.persistStore(null, fill(1)), false);
});

test('a stored text that is not a store is an empty one, and a step that is not one is left out', () => {
  for (const text of ['', 'undefined', '{', '[]', 'null', '{"version":2,"steps":[]}', '{"version":1,"steps":{}}', '{"version":1,"on":true,"index":0,"steps":[]}']) {
    assert.deepEqual(history.parseStore(text), history.emptyStore(), text);
  }
  const good = (n) => ({ override: { spacing: { 4: `${n}rem` } }, name: 'Kept', origin: 'green', at: n });
  const stored = (index, on = true) => JSON.stringify({
    version: 1,
    on,
    index,
    steps: [good(1), { name: 'No override' }, 'text', good(2), null, { override: {}, name: '', origin: 'neon', at: 'yesterday' }, good(3)],
  });
  const parsed = history.parseStore(stored(3));
  assert.deepEqual(parsed.steps, [good(1), good(2), { override: {}, name: OWN_NAME, origin: 'default', at: 0 }, good(3)]);
  assert.deepEqual({ on: parsed.on, index: parsed.index }, { on: true, index: 1 }, 'the step that was on the page keeps its place');
  assert.deepEqual({ on: history.parseStore(stored(3, false)).on, index: history.parseStore(stored(3, false)).index }, { on: false, index: 1 });
  // The step on the page was one that is not a step, or none: Default, the newest step a click away.
  for (const index of [1, 99, -1, 'two', undefined]) {
    const lost = history.parseStore(stored(index));
    assert.deepEqual({ on: lost.on, index: lost.index }, { on: false, index: 3 }, String(index));
  }
  // No more than the limit is read, whatever was stored: the newest, and the one on the page with them.
  const many = Array.from({ length: LIMIT + 3 }, (_, n) => good(n + 1));
  const kept = history.parseStore(JSON.stringify({ version: 1, on: true, index: LIMIT + 1, steps: many }));
  assert.equal(kept.steps.length, LIMIT);
  assert.deepEqual({ on: kept.on, index: kept.index }, { on: true, index: LIMIT - 2 });
  assert.equal(history.currentStep(kept).at, LIMIT + 2);
  const dropped = history.parseStore(JSON.stringify({ version: 1, on: true, index: 0, steps: many }));
  assert.deepEqual({ on: dropped.on, index: dropped.index }, { on: false, index: LIMIT - 1 }, 'the step on the page was older than what is kept');
});

test('a step stored as its override over the base comes back as the theme that was edited', () => {
  const edits = [
    ...LOOKS.map((look) => lookPatch(look, themes.green)),
    ...DIALS.flatMap((dial) => [0, TOP].map((level) => dialPatch(dial, themes.green, level))),
    ...FONT_PRESETS.slice(0, 12).map((preset) => fontPresetPatch(themes.green.fonts, 'ui', preset)),
    { modes: { dark: { palette: { primary: { main: 'color(green.200)' } } } }, shadows: { 2: 'xs(0 2px 4px color(black, 0.2))' } },
  ];
  let checked = 0;
  for (const named of Object.values(themes)) {
    for (const patch of edits) {
      const edited = deepMergeTheme(named, patch);
      if (!validateTheme(themeFamilies(edited)).ok) continue;
      checked += 1;
      const override = themeDiff(themeFamilies(baseTheme), themeFamilies(edited));
      const store = history.recordStep(history.emptyStore(), { override, name: 'x', origin: 'default' }, { now: 1 });
      const stored = history.parseStore(JSON.stringify(store)).steps[0];
      // Opened again the way ThemeContext does it: the override over this site's base.
      assert.deepEqual(themeFamilies(deepMergeTheme(baseTheme, stored.override)), themeFamilies(edited));
    }
  }
  assert.ok(checked > edits.length, 'the edits were valid themes, on more than one named theme');
});
