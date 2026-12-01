import { describe, it, expect } from 'vitest';
import fs from 'fs';

describe('Vorlesen im Kochmodul', () => {
  const src = fs.readFileSync('app-cooking.js', 'utf8');
  it('kennt alle sechs App-Sprachen', () => {
    for (const pair of ["fr: 'fr-FR'", "it: 'it-IT'", "es: 'es-ES'", "el: 'el-GR'", "de: 'de-DE'", "en: 'en-US'"]) {
      expect(src).toContain(pair);
    }
  });
});
