/**
 * @file tests/phase3-hardening.test.js
 * @description Regressionstests zu Phase 3 (Raum-Beitritt, Icon-Neuzeichnung, Tastatur, Meldungen).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import '../utils.js';
import '../storage.js';
import '../data-tasks.js';
import '../state.js';
import '../app-interaction-mode.js';
import '../app-tasks.js';
import '../app-core.js';

const read = (f) => fs.readFileSync(f, 'utf8');

describe('Phase 3: Raum-Beitritt (collab-engine.js)', () => {
  it('upsert auf room_members ignoriert Duplikate (kein UPDATE nötig, RLS erlaubt nur INSERT)', () => {
    const src = read('collab-engine.js');
    expect(src).toMatch(/from\('room_members'\)\.upsert\(\s*\{[^}]*\},\s*\{\s*onConflict: 'room_id,user_id',\s*ignoreDuplicates: true\s*\}/);
  });
});

describe('Phase 3: Dashboard-Pfeil zeichnet nur bei Icon-Wechsel neu', () => {
  beforeEach(() => {
    document.body.innerHTML = '<button id="btn-dashboard-arrow-toggle"></button><div id="panel-header-tools" class="hidden"></div>';
    window.lucide = { createIcons: vi.fn() };
    globalThis.lucide = window.lucide;
  });

  it('mehrfacher Aufruf mit gleichem Zustand ruft createIcons nur einmal auf, Attribute werden aktualisiert', () => {
    window.updateDashboardArrowUI(false);
    window.updateDashboardArrowUI(false);
    window.updateDashboardArrowUI(false);
    expect(window.lucide.createIcons).toHaveBeenCalledTimes(1);
    const btn = document.getElementById('btn-dashboard-arrow-toggle');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(btn.querySelector('[data-lucide="chevron-right"]')).not.toBeNull();
  });

  it('Zustandswechsel zeichnet neu (chevron-left) und zurück', () => {
    window.updateDashboardArrowUI(false);
    window.updateDashboardArrowUI(true);
    const btn = document.getElementById('btn-dashboard-arrow-toggle');
    expect(window.lucide.createIcons).toHaveBeenCalledTimes(2);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(btn.querySelector('[data-lucide="chevron-left"]')).not.toBeNull();
    window.updateDashboardArrowUI(false);
    expect(window.lucide.createIcons).toHaveBeenCalledTimes(3);
    expect(btn.querySelector('[data-lucide="chevron-right"]')).not.toBeNull();
  });

  it('wurde der Button-Inhalt von außen geleert, wird neu gezeichnet', () => {
    window.updateDashboardArrowUI(false);
    const btn = document.getElementById('btn-dashboard-arrow-toggle');
    btn.innerHTML = '';
    window.updateDashboardArrowUI(false);
    expect(btn.querySelector('[data-lucide]')).not.toBeNull();
  });
});

describe('Phase 3: Tastatur-Zugang und Meldungen (index.html, app-core.js)', () => {
  const html = read('index.html');
  const ids = ['date-weather-badge', 'date-hover-wrapper', 'header-btn-sound-container', 'board-instruction-ticker-track'];

  it('die klickbaren Bereiche tragen role=button, tabindex=0 und data-kbd-activate', () => {
    for (const id of ids) {
      const m = html.match(new RegExp(`<div id="${id}"[^>]*>`));
      expect(m, id).not.toBeNull();
      expect(m[0]).toContain('role="button"');
      expect(m[0]).toContain('tabindex="0"');
      expect(m[0]).toContain('data-kbd-activate');
    }
    expect(html).toMatch(/<div data-action="toggleTimer" role="button" tabindex="0" data-kbd-activate/);
  });

  it('Toast-Karte ist eine höfliche Live-Region', () => {
    expect(html).toMatch(/<div id="toast-card" role="status" aria-live="polite"/);
  });

  it('Enter und Leertaste lösen den Klick aus, andere Tasten nicht, Kind-Elemente nicht', () => {
    document.body.innerHTML = '<div id="k" data-kbd-activate role="button" tabindex="0"><button id="inner">x</button></div>';
    const k = document.getElementById('k');
    const clicked = vi.fn();
    k.addEventListener('click', clicked);
    const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press(k, 'Enter');
    press(k, ' ');
    expect(clicked).toHaveBeenCalledTimes(2);
    press(k, 'a');
    press(document.getElementById('inner'), 'Enter');
    expect(clicked).toHaveBeenCalledTimes(2);
  });
});
