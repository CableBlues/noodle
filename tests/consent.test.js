import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';

const src = fs.readFileSync('app-consent.js', 'utf8');

describe('Einwilligung (app-consent.js)', () => {
  beforeEach(() => {
    localStorage.clear();
    delete window.__noodleConsentFetch;
    const calls = [];
    window.fetch = (u) => { calls.push(String(u)); return Promise.resolve({ ok: true }); };
    window.__calls = calls;
    // eslint-disable-next-line no-new-func
    new Function(src)();
  });

  it('ordnet Hosts den Kategorien zu', () => {
    const c = window.Consent;
    expect(c.categoryForUrl('https://api.open-meteo.com/v1/forecast')).toBe('weather');
    expect(c.categoryForUrl('https://ipwho.is/')).toBe('weather');
    expect(c.categoryForUrl('https://api.rss2json.com/v1/api.json')).toBe('news');
    expect(c.categoryForUrl('https://formsubmit.co/ajax/x')).toBe('feedback');
    expect(c.categoryForUrl('https://abc.supabase.co/rest/v1/x')).toBe('sync');
    expect(c.categoryForUrl('https://example.org/')).toBe(null);
  });

  it('lässt fremde Hosts unverändert durch', async () => {
    await window.fetch('https://example.org/x');
    expect(window.__calls).toEqual(['https://example.org/x']);
  });

  it('sendet bei verweigerter Erlaubnis keine Anfrage', async () => {
    window.Consent.set('weather', false);
    await expect(window.fetch('https://api.open-meteo.com/v1/forecast')).rejects.toThrow(/nicht erlaubt/);
    expect(window.__calls).toEqual([]);
  });

  it('sendet nach Erlaubnis', async () => {
    window.Consent.set('news', true);
    await window.fetch('https://api.rss2json.com/v1/api.json');
    expect(window.__calls.length).toBe(1);
  });

  it('fragt einmal gesammelt (Start-Fenster) und speichert "Nichts erlauben"', async () => {
    const p = window.Consent.ensure('weather');
    await new Promise((r) => setTimeout(r, 20));
    const buttons = [...document.querySelectorAll('.noodle-consent-overlay button')];
    expect(document.querySelectorAll('.noodle-consent-overlay input[type=checkbox]').length).toBe(3);
    expect([...document.querySelectorAll('.noodle-consent-overlay input[type=checkbox]')].every((b) => b.checked)).toBe(true);
    buttons.find((b) => /Nichts/.test(b.textContent)).click();
    expect(await p).toBe(false);
    expect(window.Consent.get('news')).toBe(false);
    expect(window.Consent.get('stats')).toBe(false);
    expect(document.querySelector('.noodle-consent-overlay')).toBeNull();
  });

  it('"Alles erlauben" setzt alle Startkategorien', async () => {
    const p = window.Consent.ensure('news');
    await new Promise((r) => setTimeout(r, 20));
    [...document.querySelectorAll('.noodle-consent-overlay button')].find((b) => /Alles/.test(b.textContent)).click();
    expect(await p).toBe(true);
    expect(['weather', 'news', 'stats'].map((k) => window.Consent.get(k))).toEqual([true, true, true]);
  });

  it('Einzelfrage (Radio) wird nur einmal gestellt', async () => {
    const p = window.Consent.ensure('media');
    await new Promise((r) => setTimeout(r, 20));
    [...document.querySelectorAll('.noodle-consent-overlay button')].find((b) => /Erlauben/.test(b.textContent)).click();
    expect(await p).toBe(true);
    expect(await window.Consent.ensure('media')).toBe(true);
    expect(document.querySelector('.noodle-consent-overlay')).toBeNull();
  });
});
