// The ready-made themes of the demo: themes the site's configuration already holds
// (themes.js, one override file each, all checked by the contrast audit) and offers as a start
// for the visitor's own theme. The site itself has two themes, Default and the visitor's own;
// one of these becomes a step of the own theme when it is chosen.
//
// `name` is the theme's key in themes.js (ReadyThemes.uxdsl has one rule per name, for the
// Color token that stands for it on its button); `backgroundImage` what the hero's image
// search is asked for while it is on the page.

const READY_THEMES = [
  { name: 'green', label: 'Green', backgroundImage: 'nature forest texture' },
  { name: 'slate', label: 'Slate', backgroundImage: 'abstract geometric shapes' },
];

const readyTheme = (name) => READY_THEMES.find((theme) => theme.name === name) ?? null;

module.exports = { READY_THEMES, readyTheme };
