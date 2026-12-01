import { describe, it, expect } from 'vitest';
import fs from 'fs';

const load = (l) => JSON.parse(fs.readFileSync(`locales/${l}.json`, 'utf8'));
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + '.') : [[p + k, v]]);

describe('Übersetzungsdateien', () => {
  const de = Object.fromEntries(flat(load('de')));
  for (const lang of ['en', 'fr', 'it', 'es', 'el']) {
    it(`${lang}: hat keine leeren Texte`, () => {
      const empty = flat(load(lang)).filter(([, v]) => typeof v === 'string' && v.trim() === '').map(([k]) => k);
      expect(empty).toEqual([]);
    });
    it(`${lang}: Platzhalter {…} stimmen mit Deutsch überein`, () => {
      const t = Object.fromEntries(flat(load(lang)));
      const bad = [];
      for (const [k, v] of Object.entries(t)) {
        if (typeof v !== 'string' || typeof de[k] !== 'string') continue;
        const ph = (s) => (s.match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join(',');
        if (ph(v) !== ph(de[k])) bad.push(k);
      }
      expect(bad).toEqual([]);
    });
  }
});
