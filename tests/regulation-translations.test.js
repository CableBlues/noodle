import { describe, it, expect } from 'vitest';
import fs from 'fs';

// Jede unterstützte Sprache braucht alle Texte des Regulations-Studios (sonst erscheint Deutsch).
describe('Regulations-Studio: Übersetzungen vollständig', () => {
  const src = fs.readFileSync('app-regulation.js', 'utf8');
  const start = src.indexOf('const REGULATION_TEXTS');
  const end = src.indexOf('// Verified national crisis lines');
  const block = src.slice(start, end);
  const keysOf = (lang) => {
    const m = block.match(new RegExp(`\\n    ${lang}: \\{([\\s\\S]*?)\\n    \\}`));
    return m ? [...m[1].matchAll(/^\s+([a-z0-9_]+):\s*"/gm)].map((x) => x[1]) : [];
  };
  const reference = keysOf('en');
  it('Referenz hat Schlüssel', () => expect(reference.length).toBeGreaterThan(60));
  for (const lang of ['de', 'fr', 'es', 'it', 'el']) {
    it(`${lang} hat alle Schlüssel`, () => {
      expect(keysOf(lang)).toEqual(reference);
    });
  }
});
