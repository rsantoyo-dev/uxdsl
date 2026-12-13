// The visitor's own theme, as this browser keeps it: the last LIMIT states it went through,
// oldest first, and which of them is on the page. The site has two themes, Default and this
// one. Every change made to the page (an editor, a dial, a ready-made theme, a generated one)
// is a step here, and Back and Forward walk the steps. A step is stored as what differs from
// the site's base theme, so it survives a new build of the site as long as that build can
// still apply it.
//
// Plain data in, plain data out: nothing here touches the page or the browser but
// loadStore/persistStore, which take the storage to use. ThemeContext is the one caller.

const STORAGE_KEY = 'uxdsl-playground:own-theme';
const VERSION = 1;
/** How many steps are kept: the oldest makes room. */
const LIMIT = 10;
/** The name the editors pass when they have none of their own. */
const GENERIC_NAME = 'Custom Theme';
/** What the own theme is called until something names it (a ready-made theme, a prompt). */
const OWN_NAME = 'My theme';
/** The themes of the site's configuration a step can have been started from. */
const ORIGINS = ['default', 'green', 'purple', 'slate'];

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const emptyStore = () => ({ version: VERSION, on: false, index: -1, steps: [] });

/** True for the name an editor passes when the theme on the page has none: no name at all. */
function isGenericName(name) {
  return typeof name !== 'string' || name.trim() === '' || name === GENERIC_NAME;
}

/** A step as it is kept, or null when `raw` is not one. */
function cleanStep(raw) {
  if (!isObject(raw) || !isObject(raw.override)) return null;
  const step = {
    override: raw.override,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : OWN_NAME,
    origin: ORIGINS.includes(raw.origin) ? raw.origin : 'default',
    at: Number.isFinite(raw.at) ? raw.at : 0,
  };
  if (typeof raw.backgroundImage === 'string' && raw.backgroundImage) step.backgroundImage = raw.backgroundImage;
  return step;
}

/** What a stored text holds. Anything that is not a store is an empty one. */
function parseStore(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return emptyStore();
  }
  if (!isObject(raw) || raw.version !== VERSION || !Array.isArray(raw.steps)) return emptyStore();
  const all = raw.steps.map(cleanStep);
  // The step that was on the page keeps its place when others are left out.
  const wanted = Number.isInteger(raw.index) ? all[raw.index] ?? null : null;
  const steps = all.filter(Boolean).slice(-LIMIT);
  if (steps.length === 0) return emptyStore();
  const index = wanted ? steps.indexOf(wanted) : -1;
  return { version: VERSION, on: raw.on === true && index >= 0, index: index >= 0 ? index : steps.length - 1, steps };
}

function loadStore(storage) {
  if (!storage) return emptyStore();
  try {
    const text = storage.getItem(STORAGE_KEY);
    return text === null ? emptyStore() : parseStore(text);
  } catch {
    return emptyStore();
  }
}

/** False when the browser refused the write (no storage, no room): the visit goes on without it. */
function persistStore(storage, store) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

const currentStep = (store) => store.steps[store.index] ?? null;

const sameState = (a, b) => a.name === b.name
  && a.origin === b.origin
  && (a.backgroundImage ?? null) === (b.backgroundImage ?? null)
  && JSON.stringify(a.override) === JSON.stringify(b.override);

/**
 * The store after one more change to the page.
 *
 * - The own theme is on the page, and the change gives the state it already shows: nothing.
 * - It is on the page at its newest step, and that step is younger than `mergeWindow`
 *   milliseconds and of the same theme (name and origin): the change replaces it. A dragged
 *   picker is one movement, not sixty.
 * - It is on the page at an earlier step: the steps after it are dropped, as an edit after
 *   Undo does anywhere, and the change is the newest.
 * - Default is on the page: the change is added after every step, so none is lost.
 *
 * Past LIMIT the oldest step makes room. The result always has the own theme on the page, at
 * its newest step.
 */
function recordStep(store, raw, { now = 0, mergeWindow = 0 } = {}) {
  const step = cleanStep({ ...raw, at: now });
  if (!step) return store;
  const tipIndex = store.steps.length - 1;
  const tip = store.steps[tipIndex] ?? null;
  const here = store.on ? currentStep(store) : null;
  if (here && sameState(here, step)) return store;

  let steps;
  if (!store.on) {
    // Back on the own theme as it was last left: that step again, not a second copy of it.
    steps = tip && sameState(tip, step) ? store.steps : [...store.steps, step];
  } else if (store.index < tipIndex) {
    steps = [...store.steps.slice(0, store.index + 1), step];
  } else if (tip && mergeWindow > 0 && now - tip.at <= mergeWindow && tip.name === step.name && tip.origin === step.origin) {
    steps = [...store.steps.slice(0, -1), step];
  } else {
    steps = [...store.steps, step];
  }
  steps = steps.slice(-LIMIT);
  return { version: VERSION, on: true, index: steps.length - 1, steps };
}

/** The own theme on the page at step `index`; the store itself when it already is, or there is no such step. */
function goTo(store, index) {
  if (!Number.isInteger(index) || index < 0 || index >= store.steps.length) return store;
  if (store.on && store.index === index) return store;
  return { ...store, on: true, index };
}

/** The own theme on the page (at the step it was left on), or Default. */
function setOn(store, on) {
  const next = Boolean(on) && store.steps.length > 0;
  return next === store.on ? store : { ...store, on: next };
}

/**
 * Without step `index`: one this build of the site can no longer apply. When it was the step
 * on the page, the page is on Default; otherwise the step on the page stays the same one.
 */
function removeStep(store, index) {
  if (!Number.isInteger(index) || index < 0 || index >= store.steps.length) return store;
  const steps = store.steps.filter((_, at) => at !== index);
  if (steps.length === 0) return emptyStore();
  if (index === store.index) return { ...store, on: false, index: Math.min(index, steps.length - 1), steps };
  return { ...store, index: index < store.index ? store.index - 1 : store.index, steps };
}

/** Back and Forward exist only while the own theme is on the page. */
const canBack = (store) => store.on && store.index > 0;
const canForward = (store) => store.on && store.index < store.steps.length - 1;

module.exports = {
  STORAGE_KEY,
  VERSION,
  LIMIT,
  GENERIC_NAME,
  OWN_NAME,
  ORIGINS,
  emptyStore,
  isGenericName,
  parseStore,
  loadStore,
  persistStore,
  currentStep,
  recordStep,
  goTo,
  setOn,
  removeStep,
  canBack,
  canForward,
};
