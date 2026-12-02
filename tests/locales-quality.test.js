import { describe, it, expect } from 'vitest';
import fs from 'fs';

const load = (l) => JSON.parse(fs.readFileSync(`locales/${l}.json`, 'utf8'));
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + '.') : [[p + k, v]]);
const de = Object.fromEntries(flat(load('de')));

// Eigennamen / Fachbegriffe, die in allen Sprachen gleich bleiben dürfen
const SAME_OK = /^(sound_|timer_preset_|mode_studio_dock|mode_turbo_hover|guide_footer_local|mobile_social_sub|ui_)/;

describe('Übersetzungsqualität', () => {
  for (const lang of ['en', 'fr', 'it', 'es', 'el']) {
    it(`${lang}: kein langer Text ist unübersetzt deutsch geblieben`, () => {
      const same = flat(load(lang)).filter(([k, v]) =>
        typeof v === 'string' && v === de[k] && v.length > 12 && !SAME_OK.test(k) && !/^[\w\s.\-+/&]+$/.test(v)).map(([k]) => k);
      expect(same.length).toBeLessThanOrEqual(12);
    });
  }
  const formal = {
    it: /\b(Lei|Suo|Sua|Suoi|Sue)\b/,
    es: /\b(usted|ustedes)\b/,
    el: /\b(σας|εσείς)\b/,
    fr: /\b(vous|votre|vos)\b(?<!rendez-vous)/i,
  };
  for (const [lang, re] of Object.entries(formal)) {
    it(`${lang}: Du-Form statt Sie-Form`, () => {
      const hits = flat(load(lang)).filter(([, v]) => typeof v === 'string' && !/rendez-vous/i.test(v) && re.test(v)).map(([k]) => k);
      expect(hits).toEqual([]);
    });
  }
  it('de: keine Sie-Anrede (außer Zitat)', () => {
    const hits = flat(load('de')).filter(([k, v]) => typeof v === 'string' && /\b(Ihnen|Ihre[mnrs]?)\b/.test(v)).map(([k]) => k);
    expect(hits).toEqual([]);
  });
});
