/**
 * @file tests/ui-fehler-behebung.test.js
 * @description
 * Tests für die UI-Fehlerbehebung (Klicktest-Befunde):
 * 1. Gesundheit/Social: Inhaltsbereiche werden beim "Alles schließen" nicht mehr ausgeblendet
 * 2. Menü & Einstellungen: deckender Hintergrund, nicht unter der Handy-Leiste
 * 3. „Was nun?“: anklickbare Teilschritt-Liste wird angezeigt, Vorschlag bleibt beim Abhaken gleich
 * 4. Spaltenmenü (⋮): Klick öffnet und hält offen, Klick außerhalb/Aktion schließt
 * 5. Fokus-Timer: markierter Dauer-Chip passt zur tatsächlichen Dauer
 * 6. Handy: Tippflächen mind. 44×44 px
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

import '../data-tasks-steps-1.js';
import '../data-tasks-steps-2.js';
import '../data-tasks-steps-3.js';
import '../data-tasks.js';
import '../data-translations-1.js';
import '../data-translations-2.js';
import '../data-translations.js';
import '../utils.js';
import '../storage.js';
import '../state.js';
import '../sync-engine.js';
import '../helper-core.js';
import '../helper-core-2.js';
import '../sport.js';
import '../app-tasks.js';
import '../timer-1.js';
import '../timer-2.js';
import '../timer-3.js';

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---------------------------------------------------------------------------
describe('1. Gesundheit & Social: Inhalt bleibt sichtbar', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="panel-health" class="dock-popover-panel hidden"><div id="panel-health-content"><button id="btn-in-health">x</button></div></div>
      <div id="panel-social" class="dock-popover-panel hidden"><div id="panel-social-content"></div></div>
      <div id="panel-news" class="dock-popover-panel hidden">
        <button id="panel-news-ticker-toggle-btn"><span id="panel-news-ticker-dot"></span><span id="panel-news-ticker-label">Ticker</span></button>
      </div>
      <div id="panel-timer-presets" class="absolute"></div>
      <div id="panel-calendar-dropdown"></div>
    `;
  });

  it('isInnerPanelPart erkennt Innenteile, aber keine echten Fenster oder Dropdowns', () => {
    const $ = (id) => document.getElementById(id);
    expect(window.isInnerPanelPart($('panel-health-content'))).toBe(true);
    expect(window.isInnerPanelPart($('panel-social-content'))).toBe(true);
    expect(window.isInnerPanelPart($('panel-news-ticker-dot'))).toBe(true);
    expect(window.isInnerPanelPart($('panel-news-ticker-toggle-btn'))).toBe(true);
    expect(window.isInnerPanelPart($('panel-health'))).toBe(false);
    expect(window.isInnerPanelPart($('panel-timer-presets'))).toBe(false);
    expect(window.isInnerPanelPart($('panel-calendar-dropdown'))).toBe(false);
    expect(window.isInnerPanelPart(null)).toBe(false);
  });

  it('„Alles schließen“ blendet Fenster aus, aber nicht ihren Inhalt', () => {
    const src = read('app-core.js');
    const start = src.indexOf('function closeAllPanelsAndModals()');
    const end = src.indexOf('\n}\n', start) + 2;
    // eslint-disable-next-line no-new-func
    const closeAll = new Function(src.slice(start, end) + '\nreturn closeAllPanelsAndModals;')();
    ['panel-health', 'panel-social', 'panel-news'].forEach(id => document.getElementById(id).classList.remove('hidden'));
    closeAll();
    expect(document.getElementById('panel-health').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('panel-social').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('panel-health-content').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('panel-social-content').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('panel-news-ticker-dot').classList.contains('hidden')).toBe(false);
  });

  it('Gesundheitsdaten (inkl. Medikamente) werden nicht mit der Cloud synchronisiert', () => {
    localStorage.setItem('flow_health_profile', JSON.stringify({ medications: [{ id: 'm1', name: 'Geheim' }] }));
    const s = window.migrateState(null, 'de');
    const payload = JSON.stringify(window.cloudSyncEngine.serializeFullState(s));
    expect(payload).not.toContain('Geheim');
    expect(payload).not.toMatch(/health|medication|blood|blutdruck/i);
  });
});

// ---------------------------------------------------------------------------
describe('2. Menü & Einstellungen: deckend und lesbar', () => {
  it('hat einen ausdrücklich undurchsichtigen Hintergrund und lässt Platz für die Handy-Leiste', () => {
    const css = read('styles-mobile.css');
    expect(css).toMatch(/#mobile-menu-drawer > \.mobile-modal-card \{[^}]*background-color: var\(--bg-modal, #11101c\) !important;[^}]*background-image: none !important;[^}]*opacity: 1 !important;/);
    expect(css).toMatch(/#mobile-menu-drawer \{[^}]*padding-bottom: calc\(68px \+ env\(safe-area-inset-bottom, 0px\)\) !important;/);
  });
});

// ---------------------------------------------------------------------------
describe('3. „Was nun?“: anklickbare Teilschritte', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = `<div id="helper-pick-modal"><div id="helper-pick-box"></div></div>`;
    window.state = window.migrateState(null, 'de');
    globalThis.state = window.state;
    window.state.activeWorkspace = 'private';
    const items = window.getCurrentWorkspaceItems();
    Object.keys(items).forEach(k => { items[k] = []; });
    items.todo = [{ task: 'Testaufgabe mit Schritten' }];
    window.state.customSteps = { 'Testaufgabe mit Schritten': ['Schritt A', 'Schritt B', 'Schritt C'] };
    window.state.completedSteps = {};
  });

  it('zeigt die Liste mit allen Teilschritten im Vorschlag an', () => {
    window.pickRandomTask();
    const list = document.getElementById('whatnow-steps-list');
    expect(list).not.toBeNull();
    const rows = list.querySelectorAll('.whatnow-step-row');
    expect(rows.length).toBe(3);
    expect(list.textContent).toContain('Schritt B');
    expect(rows[0].getAttribute('data-safe-click')).toBe('toggleCustomStepCheck;refreshWhatNowStepsList');
  });

  it('ein Klick hakt den Schritt ab und der Vorschlag bleibt derselbe', () => {
    window.saveState = window.saveState || (() => {});
    window.pickRandomTask();
    const box = document.getElementById('helper-pick-box');
    window.bindSafeActions(box);
    const titleBefore = box.querySelector('h2').textContent.trim();
    box.querySelectorAll('.whatnow-step-row')[1].click();
    expect(window.state.completedSteps['Testaufgabe mit Schritten']).toEqual([1]);
    expect(box.querySelector('h2').textContent.trim()).toBe(titleBefore);
    const rowsAfter = document.querySelectorAll('#whatnow-steps-list .whatnow-step-row');
    expect(rowsAfter[1].querySelector('input').checked).toBe(true);
    expect(document.getElementById('whatnow-steps-count').textContent).toBe('1/3 Schritte');
  });
});

// ---------------------------------------------------------------------------
describe('4. Spaltenmenü (⋮): Klick hält das Menü offen', () => {
  beforeEach(() => {
    document.body.innerHTML = '<button class="column-options-btn" id="btn-col">⋮</button><div id="outside">außen</div>';
    window.state = window.migrateState(null, 'de');
    globalThis.state = window.state;
    window.closeColumnOptionsMenu(true);
  });

  function clickEvent(target) {
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'currentTarget', { value: target });
    return ev;
  }

  it('Klick öffnet das Menü, Verlassen mit der Maus schließt es nicht', async () => {
    const btn = document.getElementById('btn-col');
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    expect(document.getElementById('column-options-dropdown')).not.toBeNull();
    window.scheduleCloseColumnOptionsMenu(10);
    await new Promise(r => setTimeout(r, 40));
    expect(document.getElementById('column-options-dropdown')).not.toBeNull();
  });

  it('Überfahren öffnet, ein Klick danach schließt es nicht mehr sofort', () => {
    const btn = document.getElementById('btn-col');
    window.openColumnOptionsMenu('daily', btn); // per Hover
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    expect(document.getElementById('column-options-dropdown')).not.toBeNull();
  });

  it('Klick außerhalb schließt das Menü, zweiter Klick auf ⋮ ebenfalls', () => {
    const btn = document.getElementById('btn-col');
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    document.getElementById('outside').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(document.getElementById('column-options-dropdown')).toBeNull();
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    expect(document.getElementById('column-options-dropdown')).not.toBeNull();
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    expect(document.getElementById('column-options-dropdown')).toBeNull();
  });

  it('Wahl einer Aktion schließt das Menü', async () => {
    const btn = document.getElementById('btn-col');
    window.toggleColumnOptionsMenu('daily', clickEvent(btn));
    const dd = document.getElementById('column-options-dropdown');
    const action = dd.querySelector('button');
    expect(action).not.toBeNull();
    action.removeAttribute('data-safe-click');
    action.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await new Promise(r => setTimeout(r, 10));
    expect(document.getElementById('column-options-dropdown')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
describe('5. Fokus-Timer: markierter Chip passt zur Dauer', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <span id="mobile-timer-display">02:00</span>
      ${[2, 5, 15, 25, 45, 60].map(m => `<button data-timer-preset="${m}" class="bg-white/5 border-white/10 text-gray-300">${m}m</button>`).join('')}
    `;
  });

  it('kein Chip ist fest als „25m“ markiert; Markierung folgt setTimerPreset', () => {
    window.setTimerPreset(15);
    const active = [...document.querySelectorAll('[data-timer-preset][aria-pressed="true"]')].map(c => c.textContent);
    expect(active).toEqual(['15m']);
    expect(document.getElementById('mobile-timer-display').textContent).toBe('15:00');
    window.setTimerPreset(25);
    expect([...document.querySelectorAll('[aria-pressed="true"]')].map(c => c.textContent)).toEqual(['25m']);
    expect(document.querySelector('[data-timer-preset="25"]').classList.contains('border-purple-400')).toBe(true);
    expect(document.querySelector('[data-timer-preset="15"]').classList.contains('border-purple-400')).toBe(false);
  });

  it('die Handy-Fokusseite markiert „25m“ nicht mehr fest im HTML', () => {
    const htmlSrc = read('index.html');
    expect(htmlSrc).not.toContain('class="px-3 py-1.5 rounded-full bg-purple-600/30 border border-purple-400 text-xs font-bold text-white active:scale-95 transition">25m</button>');
    expect((htmlSrc.match(/data-timer-preset="\d+"/g) || []).length).toBe(6);
  });
});

// ---------------------------------------------------------------------------
describe('6. Handy: Tippflächen mind. 44×44 px', () => {
  it('erweitert die Tippfläche unsichtbar per Pseudo-Element, ohne die Leiste zu verändern', () => {
    const css = read('styles-mobile.css');
    expect(css).toMatch(/:where\(button, \[role="button"\], \.mobile-tab-btn\):not\(\.mobile-nav-item\):not\(\[class\*="after:"\]\)::after \{[^}]*width: max\(100%, 44px\);[^}]*height: max\(100%, 44px\);/);
    expect(css).toMatch(/#app main article \.group\[draggable="true"\] \{\s*min-height: 44px !important;/);
  });
});
