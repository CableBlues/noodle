import { describe, it, expect } from 'vitest';
import fs from 'fs';
import vm from 'vm';

const src = fs.readFileSync('helper-core-2.js', 'utf8');
const ctx = { window: {}, globalThis: {}, console };
vm.createContext(ctx);
vm.runInContext(src.replace(/^(const|let) /gm, 'var ') + '\nthis.cls = classifySmartSteps; this.T = SMART_STEP_TEMPLATES;', ctx);

const langs = ['de', 'en', 'fr', 'it', 'es', 'el'];
describe('smart task steps', () => {
  it('every template has steps in all 6 languages', () => {
    for (const [k, t] of Object.entries(ctx.T)) for (const l of langs) expect(Array.isArray(t[l]) && t[l].length >= 3, k + ':' + l).toBe(true);
  });
  it('personalised steps for typical tasks in each language', () => {
    const cases = { de: 'Zahnarzt Termin', en: 'Tax return', fr: 'Payer la facture', it: 'Dichiarazione dei redditi', es: 'Regar las plantas', el: 'Ραντεβού οδοντίατρο' };
    for (const l of langs) expect(ctx.cls(cases[l], l), l).toBeTruthy();
  });
});
