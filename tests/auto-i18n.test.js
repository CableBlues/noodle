import { describe, it, expect, beforeEach } from 'vitest';
import '../state.js';
import '../app-auto-i18n.js';

describe('Sprach-Fallback: nie Deutsch für andere Sprachen', () => {
  const map = { de: 'Hallo', en: 'Hello', fr: 'Bonjour' };
  it('nutzt Englisch, wenn die Sprache fehlt', () => {
    window.currentLang = 'el';
    expect(window.tr(map)).toBe('Hello');
    window.currentLang = 'it';
    expect(window.tr(map)).toBe('Hello');
  });
  it('nutzt die gewählte Sprache, wenn vorhanden', () => {
    window.currentLang = 'fr';
    expect(window.tr(map)).toBe('Bonjour');
    window.currentLang = 'de';
    expect(window.tr(map)).toBe('Hallo');
  });
  it('fällt nur auf Deutsch zurück, wenn es keinen englischen Text gibt', () => {
    window.currentLang = 'el';
    expect(window.tr({ de: 'Nur deutsch' })).toBe('Nur deutsch');
  });
});

describe('AutoI18n: deutsche Resttexte durch Wörterbuch ersetzen', () => {
  beforeEach(() => {
    window.TRANSLATIONS = {
      de: { k_open: 'Artikel öffnen', k_short: 'Ja' },
      en: { k_open: 'Open article', k_short: 'Yes' },
      el: { k_open: 'Άνοιγμα άρθρου', k_short: 'Ναι' }
    };
    document.body.innerHTML = '<div id="r"><span id="a"> Artikel öffnen </span><button id="b" title="Artikel öffnen">x</button><span id="c">Ja</span><textarea id="t">Artikel öffnen</textarea><span id="d">Eigener Text</span></div>';
  });

  it('übersetzt exakte Treffer in Text und Tooltips, Griechisch', () => {
    window.currentLang = 'el';
    window.AutoI18n.apply(document.body);
    expect(document.getElementById('a').textContent).toBe(' Άνοιγμα άρθρου ');
    expect(document.getElementById('b').getAttribute('title')).toBe('Άνοιγμα άρθρου');
  });

  it('lässt Eingabefelder, Kurzwörter und eigenen Text unberührt', () => {
    window.currentLang = 'el';
    window.AutoI18n.apply(document.body);
    expect(document.getElementById('t').value).toBe('Artikel öffnen');
    expect(document.getElementById('c').textContent).toBe('Ja');
    expect(document.getElementById('d').textContent).toBe('Eigener Text');
  });

  it('stellt Deutsch wieder her, wenn zurückgewechselt wird', () => {
    window.currentLang = 'el';
    window.AutoI18n.apply(document.body);
    window.currentLang = 'de';
    window.AutoI18n.apply(document.body);
    expect(document.getElementById('a').textContent).toBe(' Artikel öffnen ');
    expect(document.getElementById('b').getAttribute('title')).toBe('Artikel öffnen');
  });

  it('nimmt Englisch, wenn die Sprache keinen Eintrag hat', () => {
    window.currentLang = 'fr';
    window.AutoI18n.apply(document.body);
    expect(document.getElementById('a').textContent).toBe(' Open article ');
  });
});
