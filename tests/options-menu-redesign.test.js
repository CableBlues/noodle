/**
 * @file tests/options-menu-redesign.test.js
 * @description
 * Optionen-Menü (#panel-settings-dropdown): Farbschema-Kreise mit Namen, aktiver Zustand
 * von Farbschema und Sprache, Übersetzungen der neuen Texte sowie (nur Handy) der Tools- und
 * Optionen-Knopf in der ersten Zeile des mobilen Kopfbereichs.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// Body-Markup in ein inertes <template> laden (keine Skripte/Stylesheets nachladen)
const tpl = document.createElement('template');
tpl.innerHTML = indexHtml.slice(indexHtml.indexOf('<body'), indexHtml.lastIndexOf('</body>')).replace(/^<body[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/g, '');
const doc = tpl.content;
const THEMES = ['botanical', 'aurora', 'daylight', 'vintage', 'cyberpunk'];
const LANGS = ['en', 'de', 'fr', 'it', 'es', 'el'];

describe('Optionen-Menü: Markup', () => {
  const panel = doc.getElementById('panel-settings-dropdown');

  it('hat genau fünf Farbschema-Knöpfe mit Kreis, Name (i18n) und Häkchen', () => {
    const swatches = [...panel.querySelectorAll('[data-theme-swatch]')];
    expect(swatches.map(s => s.getAttribute('data-theme-swatch'))).toEqual(THEMES);
    swatches.forEach(s => {
      const theme = s.getAttribute('data-theme-swatch');
      expect(s.getAttribute('data-action')).toBe('setTheme');
      expect(JSON.parse(s.getAttribute('data-action-args'))).toEqual([theme]);
      expect(s.classList.contains('opt-swatch')).toBe(true);
      expect(s.querySelector(`.opt-swatch-dot.opt-swatch-dot--${theme}`)).not.toBeNull();
      expect(s.querySelector('.opt-swatch-check')).not.toBeNull();
      expect(s.querySelector('.opt-swatch-name').getAttribute('data-i18n')).toBe(`theme_name_${theme}`);
    });
  });

  it('hat sechs Sprachknöpfe mit data-lang-option', () => {
    const langs = [...panel.querySelectorAll('[data-lang-option]')];
    expect(langs.map(b => b.getAttribute('data-lang-option'))).toEqual(['de', 'en', 'fr', 'it', 'es', 'el']);
    langs.forEach(b => expect(b.getAttribute('data-action')).toBe('setLanguage'));
  });

  it('Überschriften ohne Großbuchstaben-/Monospace-Klassen; Mehr und Geräte & Sync gleich gestaltet', () => {
    const headings = [...panel.querySelectorAll('.opt-heading')];
    expect(headings.length).toBe(3);
    headings.forEach(h => {
      expect(h.className).not.toMatch(/uppercase|font-mono/);
    });
    const actions = [...panel.querySelectorAll('.opt-action-grid > button')];
    expect(actions.length).toBe(2);
    expect(actions[0].className).toBe(actions[1].className);
    expect(actions[0].getAttribute('onclick')).toContain("openSettingsModal('general')");
    expect(actions[1].getAttribute('onclick')).toContain('openP2PSyncModal()');
    expect(panel.querySelector('#options-logout-container button').getAttribute('onclick')).toContain('handleLogout()');
  });

  it('alle neuen Texte sind in allen sechs Sprachen vorhanden', () => {
    const keys = ['opt_section_language', 'opt_section_theme', 'opt_section_more', 'opt_devices_sync', 'opt_logout', 'opt_open_menu', 'opt_open_tools', ...THEMES.map(t => `theme_name_${t}`)];
    LANGS.forEach(lang => {
      const json = JSON.parse(fs.readFileSync(path.join(root, 'locales', `${lang}.json`), 'utf8'));
      keys.forEach(k => expect(json[k], `${lang}.${k}`).toBeTruthy());
    });
  });
});

describe('Optionen-Menü: aktiver Zustand (setTheme / setLanguage)', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.body.innerHTML = doc.getElementById('panel-settings-dropdown').outerHTML;
    window.renderApp = vi.fn();
    window.t = (k) => k;
    if (typeof globalThis.TRANSLATIONS === 'undefined') globalThis.TRANSLATIONS = { de: {}, en: {}, fr: {} };
    await import('../app-core.js');
  });

  it('setTheme markiert genau einen Kreis als aktiv', () => {
    THEMES.forEach(theme => {
      window.setTheme(theme, true);
      const active = [...document.querySelectorAll('[data-theme-swatch].is-active')].map(e => e.getAttribute('data-theme-swatch'));
      expect(active).toEqual([theme]);
      expect(document.querySelector(`[data-theme-swatch="${theme}"]`).getAttribute('aria-pressed')).toBe('true');
      expect(document.querySelectorAll('[data-theme-swatch][aria-pressed="false"]').length).toBe(4);
    });
  });

  it('setLanguage markiert die aktive Sprache', () => {
    window.setLanguage('fr', true);
    let active = [...document.querySelectorAll('[data-lang-option].is-active')].map(e => e.getAttribute('data-lang-option'));
    expect(active).toEqual(['fr']);
    window.setLanguage('de', true);
    active = [...document.querySelectorAll('[data-lang-option].is-active')].map(e => e.getAttribute('data-lang-option'));
    expect(active).toEqual(['de']);
    expect(document.querySelector('[data-lang-option="fr"]').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('Nur Handy: ein Menü-Knopf oben rechts (öffnet Menü-Schublade inkl. Einstellungen)', () => {
  it('der Menü-Knopf steht in #mobile-header-logo (mobile-only) neben dem Logo; kein Tools- oder Options-Knopf oben', () => {
    const row = doc.getElementById('mobile-header-logo');
    expect(row.classList.contains('mobile-only')).toBe(true);
    expect(row.querySelector('img[alt="Noodle Studio"]')).not.toBeNull();
    expect(row.querySelector('#mobile-header-tools-btn')).toBeNull();
    const menuBtn = row.querySelector('#mobile-header-options-btn');
    expect(menuBtn.getAttribute('onclick')).toContain('openMobileMenuDrawer(event)');
    expect(menuBtn.getAttribute('aria-controls')).toBe('mobile-menu-drawer');
    expect(menuBtn.querySelector('[data-lucide="menu"]')).not.toBeNull();
  });

  it('die untere Navigationsleiste hat Tools direkt nach Planer und keinen eigenen Menü-Tab mehr (4 Tabs)', () => {
    const ids = [...doc.querySelectorAll('#mobile-bottom-nav .mobile-nav-item')].map(b => b.id);
    expect(ids).toEqual(['mob-nav-planer', 'mob-nav-tools', 'mob-nav-focus', 'mob-nav-audio']);
  });

  it('Handy-Stile liegen in styles-mobile.css (Desktop blendet den Bereich aus)', () => {
    const css = fs.readFileSync(path.join(root, 'styles-mobile.css'), 'utf8');
    expect(css).toContain('.mobile-header-quick { display: none; }');
    expect(css).toContain('.mobile-header-quick-btn');
  });

  it('die Menü-Schublade enthält einen Einstellungen-Abschnitt (Farbschema & Sprache), der das echte Options-Panel öffnet', () => {
    const drawer = doc.getElementById('mobile-menu-drawer');
    expect(drawer).not.toBeNull();
    const themeLangBtn = drawer.querySelector('#mobile-menu-theme-lang-btn');
    expect(themeLangBtn).not.toBeNull();
    expect(themeLangBtn.getAttribute('onclick')).toContain('toggleMobileOptionsMenu(event)');
    expect(themeLangBtn.getAttribute('aria-controls')).toBe('panel-settings-dropdown');
    expect(drawer.querySelector('[data-i18n="opt_section_theme_lang"]')).not.toBeNull();
  });

  it('openMobileMenuDrawer/closeMobileMenuDrawer zeigen die Schublade und setzen aria-expanded am Menü-Knopf', async () => {
    document.body.innerHTML = `
      <div id="app"><header>${doc.getElementById('mobile-header-logo').outerHTML}</header>
      ${doc.getElementById('mobile-menu-drawer').outerHTML}</div>`;
    await import('../utils.js');
    const drawer = document.getElementById('mobile-menu-drawer');
    const btn = document.getElementById('mobile-header-options-btn');
    expect(typeof window.openMobileMenuDrawer).toBe('function');
    window.openMobileMenuDrawer();
    expect(drawer.classList.contains('hidden')).toBe(false);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    window.closeMobileMenuDrawer();
    expect(drawer.classList.contains('hidden')).toBe(true);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggleMobileOptionsMenu öffnet/schließt das Options-Panel und setzt aria-expanded am Farbschema&Sprache-Knopf', async () => {
    document.body.innerHTML = `
      <div id="app"><header>${doc.getElementById('mobile-header-logo').outerHTML}
        <div id="header-btn-options-container">${doc.getElementById('panel-settings-dropdown').outerHTML}</div>
      </header>
      ${doc.getElementById('mobile-menu-drawer').outerHTML}</div>`;
    await import('../app-tasks.js');
    const panel = document.getElementById('panel-settings-dropdown');
    const btn = document.getElementById('mobile-menu-theme-lang-btn');
    expect(typeof window.toggleMobileOptionsMenu).toBe('function');
    window.toggleMobileOptionsMenu({ stopPropagation() {} });
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(panel.parentElement).toBe(document.body);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    window.toggleMobileOptionsMenu({ stopPropagation() {} });
    expect(panel.classList.contains('hidden')).toBe(true);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });
});
