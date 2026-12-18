const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const postcss=require('postcss');
const exported=require('../dist/plugin');
const plugin=exported.default||exported;
const {generateInputCss,getInputTokens,inputDeclarations,inputComponentCss,inspectInputTheme,parseInputArguments}=require('../dist/inputs');
const {generateThemeCss}=require('../dist/ds-runtime/theme-generator');
const {resolveTheme}=require('../dist/default-theme');
const {validateTheme}=require('../dist/ds-runtime/theme-validate');
// Full 1-16 spacing plus the palette families the always-on density/surface/
// button/input defaults need, so strict reference validation (every :root
// block the plugin always emits, not just what this file's source uses)
// passes. See docs/features/FEAT-002-beta-migration-hardening.md.
const FULL_SPACING=Object.fromEntries(Array.from({length:16},(_,i)=>[i+1,`${(i+1)*4}px`]));
const BASE_PALETTE={primary:{main:'#123',dark:'#111',contrast:'#fff'},surface:{main:'#fff',dark:'#eee',contrast:'#000'},neutral:{main:'#999',dark:'#333'},error:{main:'#f00'}};
const withBaseline=(extra={})=>({spacing:FULL_SPACING,palette:BASE_PALETTE,...extra});
const theme={breakpoints:{xs:0,md:800},spacing:FULL_SPACING,palette:{...BASE_PALETTE,'brand-blue':{main:'blue',dark:'navy',contrast:'white'}},inputs:{search:{surface:'outlined',base:{padding:'xs(8px) md(16px)',placeholder:'gray'},states:{focus:{shadow:'xs(shadow(1)) md(shadow(3))',placeholder:'black'},focusvisible:{outline:'2px solid blue'},readonly:{bg:'silver'}}}}};
const compile=(source,theme={})=>postcss([plugin({theme})]).process(source,{from:undefined});
function vars(css){const out=[];postcss.parse(css).walkDecls(/^--uxdsl__input__/,d=>{if(d.parent.selector===':root')out.push([d.parent.parent.type==='atrule'?d.parent.parent.params:'base',d.prop,d.value])});return out;}
test('Input PostCSS and runtime share custom roles, fields and responsive variables',async()=>{
 const css=(await compile('@uxdsl theme;\n.x { @ds-input(search); }',theme)).css;
 assert.deepEqual(vars(css),vars(generateThemeCss(theme)));
 for(const [width,value] of [[799,'8px'],[800,'16px'],[801,'16px'],[1400,'16px']])assert.equal(inspectInputTheme(theme,width)['--uxdsl__input__search-base-padding'],value);
 assert(css.includes('var(--uxdsl__input__search-focus-shadow)'));
 assert(css.includes('var(--uxdsl__surface__outlined-radius)'));
});
test('Input placeholder states and selector lists produce valid pseudo-element CSS',async()=>{
 const css=(await compile('.x, .y { @ds-input(search); }',theme)).css;
 for(const selector of ['.x::placeholder, .y::placeholder','.x:focus::placeholder, .y:focus::placeholder','.x:read-only, .y:read-only'])assert(css.includes(selector));
 const invalid=[];postcss.parse(css).walkDecls(d=>{if(['bg','caret','placeholder','shadow','underline','radius'].includes(d.prop))invalid.push(d.prop)});assert.deepEqual(invalid,[]);
});
test('Input tone, size, base precedence and native defaults match both adapters',async()=>{
 const t={...theme,inputs:{search:{surface:'outlined'}}};
 const css=(await compile('.x { @ds-input(search brand-blue 2); width: auto; }',t)).css;
 const {placeholder,...expected}=inputDeclarations(t,'search','brand-blue','2').base;
 const actual={};postcss.parse(css).walkRules('.x',r=>r.walkDecls(d=>actual[d.prop]=d.value));assert.deepEqual(actual,{...expected,width:'auto'});
 assert.equal(expected.font,'inherit');assert(!('outline' in expected));assert(!('appearance' in expected));
 assert.equal(inspectInputTheme(t,0)['--uxdsl__input__search-tone-brand-blue-base-caret'],'var(--uxdsl__palette__brand-blue-main)');
 // Stability phase 1 (T8): the invalid edge color names error explicitly, so no
 // tone changes it and no per-tone copy is emitted; the reference falls back.
 // The state colors the edge (border-color); its width and style stay the base's border.
 assert.equal(inspectInputTheme(t,0)['--uxdsl__input__search-invalid-border-color'],'var(--uxdsl__palette__error-main)');
 assert.equal(inspectInputTheme(t,0)['--uxdsl__input__search-tone-brand-blue-invalid-border-color'],undefined);
 assert.equal(inspectInputTheme(t,0)['--uxdsl__input__search-invalid-border'],undefined);
});
test('an Input role is defined in the theme JSON only and does not leak into another compilation',async()=>{
 const source='.x { @ds-input(search); }';
 const css=(await compile('@uxdsl theme;\n'+source,withBaseline({inputs:{search:{surface:'outlined',base:{padding:'9px'},states:{focus:{bg:'red',color:'white',placeholder:'gray'}}}}}))).css;
 for(const text of ['--uxdsl__input__search-base-padding: 9px','--uxdsl__input__search-focus-bg: red','--uxdsl__input__search-focus-color: white','var(--uxdsl__surface__outlined-radius)'])assert(css.includes(text));
 await assert.rejects(()=>compile(source),/UXD_INPUT/);
 await assert.rejects(()=>compile('@theme { input-search: { @ds-surface(outlined); padding: 7px; } } '+source),/UXD_THEME_BLOCK_REMOVED/);
});
test('underline maps to bottom border and preserves local CSS ordering',async()=>{
 const css=(await compile('.x { @ds-input(underline); border-bottom-width: 3px; }',withBaseline())).css;
 const base={};postcss.parse(css).walkRules('.x',r=>r.walkDecls(d=>base[d.prop]=d.value));
 assert.equal(base.border,'var(--uxdsl__input__underline-base-border)');assert.equal(base['border-bottom'],'var(--uxdsl__input__underline-base-underline)');
 assert.equal(base['border-bottom-color'],'var(--uxdsl__input__underline-base-underline-color)');
 assert.equal(base['border-bottom-width'],'3px');
 // The cascade order the edge needs: the whole border, then the bottom edge, then its color.
 const order=Object.keys(base);assert(order.indexOf('border')<order.indexOf('border-bottom')&&order.indexOf('border-bottom')<order.indexOf('border-bottom-color')&&order.indexOf('border-bottom-color')<order.indexOf('border-bottom-width'));
 // border(0) and border(1) are tokens: the Border dial and a theme's borders reach the field.
 const values=inspectInputTheme({},0);assert.equal(values['--uxdsl__input__underline-base-border'],'var(--uxdsl__border__0)');assert.equal(values['--uxdsl__input__underline-base-underline'],'var(--uxdsl__border__1)');assert.equal(values['--uxdsl__input__underline-base-underline-color'],'var(--uxdsl__palette__neutral-dark)');assert.equal(values['--uxdsl__input__underline-base-shadow'],'none');
});
test('invalid Input configuration fails before CSS emission in runtime and PostCSS',async()=>{
 for(const inputs of [null,{x:null},{x:{extra:'red'}},{x:{surface:'missing'}},{x:{base:null}},{x:{states:null}},{x:{states:{focus:null}}},{x:{states:{selected:{color:'red'}}}},{x:{base:{padding:'md(8px)'}}}]){
  assert.throws(()=>generateInputCss({inputs}));await assert.rejects(()=>compile('.x { @ds-input(contained); }',{inputs}));
  assert.equal(validateTheme({inputs}).ok,false);
 }
 assert.throws(()=>parseInputArguments({},'(invented)'));
 assert.throws(()=>parseInputArguments({},'(contained density(2))'));
});
test('Input inspection and custom modifications do not mutate shared defaults',()=>{
 const a=getInputTokens({});a.contained.states.focus.border='red';assert.notEqual(getInputTokens({}).contained.states.focus.border,'red');
 assert.throws(()=>inspectInputTheme({},-1));
 assert(inputComponentCss(theme,'.x','search').includes('.x:focus-visible'));
});
