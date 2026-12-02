import { describe, it, expect } from 'vitest';
import fs from 'fs';

// Alle Sprachen duzen. Dieser Test prüft die eingebetteten tr({...})-Texte in den Quelldateien.
const files = fs.readdirSync('.').filter((f) => f.endsWith('.js') && !/^(app\.bundle|vitest|build|data-translations)/.test(f));
const slot = /\b(fr|it|es|el)\s*:\s*(['"`])((?:\\.|(?!\2).)*)\2/g;
const formal = {
  fr: /\b(vous|votre|vos|veuillez|voulez)\b/i,
  es: /\b(usted|ustedes|Seleccione|Introduzca|Pulse|Escriba)\b/,
  it: /\b(Lei|Selezioni|Clicchi|Inserisca|Scriva)\b/,
  el: /\bσας\b|(?:ήστε|ίστε|ύστε|άστε|ξτε|ψτε|χτε)\b/
};

describe('Du-Form in eingebetteten Texten', () => {
  const found = { fr: [], es: [], it: [], el: [] };
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(slot)) {
      const [, lang, , text] = m;
      if (formal[lang].test(text.replace(/rendez-vous/gi, ""))) found[lang].push(`${f}: ${text.slice(0, 60)}`);
    }
  }
  for (const lang of ['fr', 'es', 'it', 'el']) {
    it(`${lang}: keine Höflichkeitsform (Sie-Form) in tr()-Texten`, () => {
      expect(found[lang]).toEqual([]);
    });
  }
});
