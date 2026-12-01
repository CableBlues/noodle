import { describe, it, expect } from 'vitest';
import fs from 'fs';

const src = fs.readFileSync('utils-data.js', 'utf8');
const PRAISES = new Function(src + '\nreturn TIERED_PRAISES;')();
const LANGS = ['de', 'en', 'fr', 'it', 'es', 'el'];

describe('Lob-Texte (TIERED_PRAISES)', () => {
  it('enthält alle sechs App-Sprachen', () => {
    for (const l of LANGS) expect(PRAISES[l], l).toBeTruthy();
  });
  it('hat in jeder Sprache vier Stufen mit nicht leeren Texten', () => {
    for (const l of LANGS) {
      for (const tier of ['tier1', 'tier2', 'tier3', 'tier4']) {
        const list = PRAISES[l][tier];
        expect(Array.isArray(list), `${l}.${tier}`).toBe(true);
        expect(list.length, `${l}.${tier}`).toBeGreaterThan(0);
        for (const s of list) expect(typeof s === 'string' && s.trim().length > 0).toBe(true);
      }
    }
  });
  it('enthält keine doppelten Sätze innerhalb einer Stufe', () => {
    for (const l of LANGS) {
      for (const tier of ['tier1', 'tier2', 'tier3', 'tier4']) {
        const list = PRAISES[l][tier];
        expect(new Set(list).size, `${l}.${tier}`).toBe(list.length);
      }
    }
  });
});
