/**
 * Merges the three historical text layers into one source of truth.
 * Reads locales/<lang>.json (base) (+ legacy overrides if present),
 * writes locales/<lang>.json (merged) and regenerates data-translations-1.js / -2.js.
 * Usage: node scripts/build-translations.cjs
 */
const fs = require('fs');
const vm = require('vm');
const LANGS = ['en', 'de', 'fr', 'it', 'es', 'el'];

function loadPart(file, name) {
  const ctx = { window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8') + `\n;__r=${name};`, ctx);
  return ctx.__r;
}

const base = Object.assign({}, loadPart('data-translations-1.js', 'TRANSLATIONS_PART1'), loadPart('data-translations-2.js', 'TRANSLATIONS_PART2'));
// locales/<lang>.json are the source of truth: values there win over the generated data files.
for (const l of LANGS) {
  const f = `locales/${l}.json`;
  if (fs.existsSync(f)) base[l] = Object.assign({}, base[l], JSON.parse(fs.readFileSync(f, 'utf8')));
}
let custom = {};
if (fs.existsSync('data-custom-translations.js')) {
  const ctx = { window: { TRANSLATIONS: {} }, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('data-custom-translations.js', 'utf8') + '\n;__r=customTranslations;', ctx);
  custom = ctx.__r;
}

const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
const merged = {};
for (const l of LANGS) {
  merged[l] = sorted(Object.assign({}, base[l], custom[l]));
  fs.writeFileSync(`locales/${l}.json`, JSON.stringify(merged[l], null, 2) + '\n');
}

function emit(file, mod, desc, name, langs) {
  const body = JSON.stringify(Object.fromEntries(langs.map(l => [l, merged[l]])), null, 2);
  fs.writeFileSync(file, `/**
 * @file ${file}
 * @module ${mod}
 * @description
 * ${desc}
 * GENERATED from locales/<lang>.json by scripts/build-translations.cjs - edit the JSON, not this file.
 */
const ${name} = ${body};

if (typeof window !== 'undefined') { window.${name} = ${name}; }
if (typeof globalThis !== 'undefined') { globalThis.${name} = ${name}; }
`);
}
emit('data-translations-1.js', 'DataTranslationsPart1', 'UI-Texte: Englisch, Deutsch, Französisch.', 'TRANSLATIONS_PART1', ['en', 'de', 'fr']);
emit('data-translations-2.js', 'DataTranslationsPart2', 'UI-Texte: Italienisch, Spanisch, Griechisch.', 'TRANSLATIONS_PART2', ['it', 'es', 'el']);
console.log(LANGS.map(l => l + ':' + Object.keys(merged[l]).length).join(' '));
