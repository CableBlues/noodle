import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

import '../utils-data.js';
import '../data-tasks.js';
import '../storage.js';
import '../state.js';
import '../utils.js';
import '../app-core.js';

describe('Distinct & Unique Human Themes (Production Code)', () => {
  it('applies all distinct themes including signature botanical with unique character and contrast', () => {
    const distinctThemes = ['botanical', 'aurora', 'daylight', 'vintage', 'cyberpunk'];
    distinctThemes.forEach(theme => {
      setTheme(theme);
      expect(document.body.classList.contains(`theme-${theme}`)).toBe(true);
      expect(localStorage.getItem('flowPlannerTheme')).toBe(theme);
    });
  });

  it('smoothly maps legacy theme aliases to the distinct themes', () => {
    setTheme('daylight');
    expect(document.body.classList.contains('theme-daylight')).toBe(true);
    setTheme('cyberpunk');
    expect(document.body.classList.contains('theme-cyberpunk')).toBe(true);

    setTheme('paper');
    expect(document.body.classList.contains('theme-botanical')).toBe(true);

    setTheme('eco');
    expect(document.body.classList.contains('theme-botanical')).toBe(true);

    setTheme('honey-chamomile');
    expect(document.body.classList.contains('theme-vintage')).toBe(true);

    setTheme('sage-breeze');
    expect(document.body.classList.contains('theme-botanical')).toBe(true);

    setTheme('aurora-violet');
    expect(document.body.classList.contains('theme-aurora')).toBe(true);

    setTheme('peach-cashmere');
    expect(document.body.classList.contains('theme-cyberpunk')).toBe(true);

    setTheme('lagoon');
    expect(document.body.classList.contains('theme-aurora')).toBe(true);

    setTheme('terracotta-sun');
    expect(document.body.classList.contains('theme-vintage')).toBe(true);
  });
});

describe('Multilingual Icon Detection with Unicode Accents (Production Code)', () => {
  it('resolves task icons correctly across 6 languages with diacritics', () => {
    expect(window.getTaskIconDetails('Medis').icon).toBe('pill');
    expect(window.getTaskIconDetails('Médicaments').icon).toBe('pill');
    expect(window.getTaskIconDetails('Medicación').icon).toBe('pill');
    expect(window.getTaskIconDetails('Φάρμακα').icon).toBe('pill');
    expect(window.getTaskIconDetails('Farmaci').icon).toBe('pill');
    expect(window.getTaskIconDetails('Meds').icon).toBe('pill');

    expect(window.getTaskIconDetails('Geschirr spülen').icon).toBe('utensils');
    expect(window.getTaskIconDetails('Faire la vaisselle').icon).toBe('utensils');
    expect(window.getTaskIconDetails('Lavar los platos').icon).toBe('utensils');
    expect(window.getTaskIconDetails('Lavare i piatti').icon).toBe('utensils');
    expect(window.getTaskIconDetails('Πλύσιμο πιάτων').icon).toBe('utensils');

    expect(window.getTaskIconDetails('Wäsche aufhängen').icon).toBe('shirt');
    expect(window.getTaskIconDetails('Nägel schneiden').icon).toBe('scissors');
    expect(window.getTaskIconDetails('Klo putzen').icon).toBe('sparkles');
  });
});

describe('Reduzierte Farbschemata (8.12.2026)', () => {
  it('kennt nur noch fünf Farbschemata', () => {
    expect(window.ALL_VALID_THEMES).toEqual(['botanical', 'aurora', 'daylight', 'vintage', 'cyberpunk']);
  });

  it('stellt gespeicherte, entfernte Farbschemata auf das nächstähnliche um', () => {
    const map = { obsidian: 'aurora', ocean: 'aurora', 'code-night': 'aurora', 'fruity-classic': 'aurora', 'fruity-studio': 'aurora', latte: 'vintage', sunset: 'vintage', peach: 'cyberpunk', future: 'cyberpunk', pastel: 'daylight', soft3d: 'daylight' };
    Object.entries(map).forEach(([oldTheme, newTheme]) => {
      setTheme(oldTheme);
      expect(document.body.classList.contains(`theme-${newTheme}`)).toBe(true);
      expect(localStorage.getItem('flowPlannerTheme')).toBe(newTheme);
    });
  });

  it('zeigt im Optionen-Menü genau fünf Farbschema-Knöpfe', () => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    const swatches = [...html.matchAll(/data-theme-swatch="([a-z0-9-]+)"/g)].map(m => m[1]);
    expect(swatches.sort()).toEqual(['aurora', 'botanical', 'cyberpunk', 'daylight', 'vintage']);
  });
});
