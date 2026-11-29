/**
 * @file tests/xss-hardening-app.test.js
 * @description
 * XSS-Härtung außerhalb des Teamchats (nach dem Muster von teamchat-xss.test.js).
 * Prüft für jede geänderte Datei, dass Werte von außen bzw. Nutzereingaben
 * maskiert werden und nicht mehr in Inline-Handlern (onclick="...'${wert}'...") landen.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

import '../utils.js';
import '../config.js';
import '../storage.js';
import '../data-tasks.js';
import '../state.js';

const ROOT = path.resolve(__dirname, '..');
const XSS_IMG = '<img src=x onerror="alert(1)">';
const EVIL_ID = `x'); alert(1); //" onmouseover="alert(2)`;

function container(id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    document.body.appendChild(el);
  }
  return el;
}

function fromHtml(htmlString) {
  const div = document.createElement('div');
  div.innerHTML = String(htmlString);
  document.body.appendChild(div);
  window.bindSafeActions(div);
  return div;
}

/** Keine aktiven Elemente/Handler aus eingeschleustem Markup. */
function expectNoInjection(root) {
  // Eingeschleuste Bilder erkennt man am Test-Payload (src=x); echte App-Logos sind erlaubt.
  expect(root.querySelectorAll('img[src="x"], img:not([src])').length).toBe(0);
  expect(root.querySelectorAll('[onerror]').length).toBe(0);
  expect(root.querySelectorAll('[onmouseover]').length).toBe(0);
  expect(root.querySelectorAll('script').length).toBe(0);
}

/** Kein Inline-Handler darf den bösen Wert enthalten. */
function expectNoValueInInlineHandlers(root, marker = 'alert(') {
  root.querySelectorAll('*').forEach(el => {
    for (const attr of Array.from(el.attributes)) {
      if (/^on/i.test(attr.name)) expect(attr.value).not.toContain(marker);
    }
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
describe('utils.js: safeOn / safeOnClick / bindSafeActions', () => {
  it('erzeugt maskierte data-Attribute und ruft die Funktion mit dem Originalwert auf', () => {
    window.__xssSpy = vi.fn();
    const root = fromHtml(`<button id="b1" ${window.safeOnClick('__xssSpy', [EVIL_ID, 42, '$event'])}>x</button>`);
    const btn = root.querySelector('#b1');
    expect(btn.hasAttribute('onclick')).toBe(false);
    expect(btn.getAttribute('data-safe-click')).toBe('__xssSpy');
    btn.click();
    expect(window.__xssSpy).toHaveBeenCalledTimes(1);
    const args = window.__xssSpy.mock.calls[0];
    expect(args[0]).toBe(EVIL_ID);
    expect(args[1]).toBe(42);
    expect(args[2]).toBeInstanceOf(Event);
  });

  it('unterstützt mehrere Aktionen, stopPropagation, change und mouseenter', () => {
    window.__a = vi.fn();
    window.__b = vi.fn();
    window.__parent = vi.fn();
    const root = fromHtml(`
      <div ${window.safeOnClick('__parent', [])}>
        <button id="b2" ${window.safeOnClick('__a;__b', [['eins'], ['zwei']], { stop: true })}>x</button>
        <input id="c1" type="checkbox" ${window.safeOn('change', '__a', ['geändert'])} />
        <span id="m1" ${window.safeOn('mouseenter', '__b', ['hover'])}></span>
      </div>`);
    root.querySelector('#b2').click();
    expect(window.__a).toHaveBeenCalledWith('eins');
    expect(window.__b).toHaveBeenCalledWith('zwei');
    expect(window.__parent).not.toHaveBeenCalled();
    root.querySelector('#c1').dispatchEvent(new Event('change'));
    expect(window.__a).toHaveBeenLastCalledWith('geändert');
    root.querySelector('#m1').dispatchEvent(new Event('mouseenter'));
    expect(window.__b).toHaveBeenLastCalledWith('hover');
  });

  it('bindet jedes Element nur einmal', () => {
    window.__once = vi.fn();
    const root = fromHtml(`<button id="b3" ${window.safeOnClick('__once', [1])}>x</button>`);
    window.bindSafeActions(root);
    window.bindSafeActions(root);
    root.querySelector('#b3').click();
    expect(window.__once).toHaveBeenCalledTimes(1);
  });

  it('verbindet neu eingefügte Elemente automatisch (MutationObserver)', async () => {
    window.__auto = vi.fn();
    const div = document.createElement('div');
    document.body.appendChild(div);
    div.innerHTML = `<button id="b4" ${window.safeOnClick('__auto', ['ok'])}>x</button>`;
    await new Promise(r => setTimeout(r, 0));
    div.querySelector('#b4').click();
    expect(window.__auto).toHaveBeenCalledWith('ok');
  });

  it('getLucideSvg-Fallback maskiert Icon-Namen und Klassen', () => {
    const out = window.getLucideSvg ? window.getLucideSvg('x" onmouseover="alert(1)', 'a" b') : '';
    if (!out) return;
    const root = fromHtml(out);
    expectNoInjection(root);
  });
});

// ---------------------------------------------------------------------------
describe('app-dice.js: Glückswürfel', () => {
  it('setzt die Spalten-ID nicht mehr in onclick', async () => {
    await import('../app-dice.js');
    window.rollTaskDice = vi.fn();
    const root = fromHtml(window.renderColumnFortuneIconHTML(EVIL_ID, 0));
    const btn = root.querySelector('button');
    expect(btn.hasAttribute('onclick')).toBe(false);
    expectNoInjection(root);
    btn.click();
    expect(window.rollTaskDice).toHaveBeenCalledWith(EVIL_ID, expect.any(Event));
  });
});

// ---------------------------------------------------------------------------
describe('app-feature-bridge.js: Werkzeug-Pills', () => {
  it('maskiert Pill-Beschriftung und übergibt verknüpfte Daten ohne Inline-JSON', async () => {
    await import('../app-feature-bridge.js');
    window.executeToolLink = vi.fn();
    const evilData = { minutes: 25, label: `25m ${XSS_IMG}`, note: `&quot;});alert(1);//` };
    const taskObj = { task: 'Test', toolLinks: { timer: evilData } };
    const root = fromHtml(window.renderTaskToolBadgesHTML(taskObj, EVIL_ID, 3));
    expectNoInjection(root);
    expectNoValueInInlineHandlers(root);
    const btn = root.querySelector('[data-safe-click="executeToolLink"]');
    expect(btn).not.toBeNull();
    expect(btn.textContent).toContain('<img');
    // Ohne Bubbling klicken: der umgebende Container nutzt ein festes Inline-onclick (event.stopPropagation()).
    btn.dispatchEvent(new MouseEvent('click', { bubbles: false }));
    const [type, data, colId, index] = window.executeToolLink.mock.calls[0];
    expect(type).toBeTruthy();
    expect(data.note).toBe(evilData.note);
    expect(colId).toBe(EVIL_ID);
    expect(index).toBe(3);
  });
});

// ---------------------------------------------------------------------------
describe('app-health.js: Medikamente und Arztfragen', () => {
  it('maskiert Name, Dosis, Arzt, Frage und Alter; IDs laufen über data-Attribute', async () => {
    localStorage.setItem('flow_health_profile', JSON.stringify({
      age: `30"><img src=x onerror=alert(1)>`,
      gender: 'female',
      medications: [{ id: EVIL_ID, name: XSS_IMG, dose: XSS_IMG, takenToday: false }],
      doctorQuestions: [{ id: EVIL_ID, doctor: XSS_IMG, question: XSS_IMG }]
    }));
    await import('../app-health.js');
    const panel = container('panel-health-content');
    window.HealthEngine.switchTab('daily');
    window.HealthEngine.renderPanel();
    expectNoInjection(panel);
    expectNoValueInInlineHandlers(panel);
    expect(panel.textContent).toContain('<img src=x onerror="alert(1)">');
    const del = panel.querySelector('[data-safe-click="HealthEngine.deleteMedication"]');
    expect(del).not.toBeNull();
    expect(JSON.parse(del.getAttribute('data-safe-click-args'))).toEqual([EVIL_ID]);
    window.HealthEngine.switchTab('profile');
    window.HealthEngine.renderPanel();
    expectNoInjection(panel);
  });
});

// ---------------------------------------------------------------------------
describe('app-alarm.js: Wecker und Erinnerungen', () => {
  it('setzt Wecker-/Erinnerungs-IDs nicht mehr in onchange/onclick', async () => {
    localStorage.setItem('flow_alarms_reminders', JSON.stringify({
      alarms: [{ id: EVIL_ID, time: '08:00', label: XSS_IMG, active: true }],
      reminders: [{ id: EVIL_ID, text: XSS_IMG, time: Date.now() + 60000, completed: false, isUrgent: true }],
      settings: {}
    }));
    container('panel-alarm');
    await import('../app-alarm.js');
    window.renderAlarmPanel();
    const panel = document.getElementById('panel-alarm');
    expectNoInjection(panel);
    expectNoValueInInlineHandlers(panel);
    const toggles = panel.querySelectorAll('[data-safe-change]');
    expect(toggles.length).toBeGreaterThan(0);
    toggles.forEach(el => expect(JSON.parse(el.getAttribute('data-safe-change-args'))).toEqual([EVIL_ID]));
  });
});

// ---------------------------------------------------------------------------
describe('helper-brainstorm.js: Ideen-Karten', () => {
  it('nutzt für Ideen-IDs keine Inline-Handler mehr', () => {
    const src = fs.readFileSync(path.join(ROOT, 'helper-brainstorm.js'), 'utf8');
    expect(src).not.toMatch(/onclick="\w+\('\$\{(?:escapeAttr\()?item\.id/);
    expect((src.match(/safeOnClick\('(deleteBrainstormIdea|transferIdeaToBoard|toggleStarIdea|expandIdeaToMicroSteps)'/g) || []).length).toBe(11);
  });
});

// ---------------------------------------------------------------------------
describe('app-social.js: gespeicherte Inspirationen', () => {
  it('löscht über data-Attribut mit Original-ID', async () => {
    localStorage.setItem('noodle_social_inspirations', JSON.stringify([
      { id: EVIL_ID, title: XSS_IMG, url: 'javascript:alert(1)', platform: 'instagram' }
    ]));
    await import('../app-social.js');
    const panel = container('panel-social-content');
    window.SocialHubEngine.init();
    window.SocialHubEngine.switchTab('saved');
    expectNoInjection(panel);
    expectNoValueInInlineHandlers(panel);
    expect(panel.querySelector('a[href^="javascript"]')).toBeNull();
    const del = panel.querySelector('[data-safe-click="SocialHubEngine.deleteInspiration"]');
    expect(del).not.toBeNull();
    expect(JSON.parse(del.getAttribute('data-safe-click-args'))).toEqual([EVIL_ID]);
  });
});

// ---------------------------------------------------------------------------
describe('app-shopping.js: Angebote vom Server', () => {
  function loadShopping() {
    globalThis.state = { shoppingList: [], shoppingHistory: [], pantryItems: [] };
    globalThis.currentLang = 'de';
    globalThis.saveState = () => {};
    globalThis.saveHistory = () => {};
    globalThis.renderApp = () => {};
    globalThis.renderLucideIcons = () => {};
    globalThis.showToast = () => {};
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    const code = fs.readFileSync(path.join(ROOT, 'app-shopping.js'), 'utf8');
    // eslint-disable-next-line no-new-func
    return new Function(code + `
      return {
        normalizeDiscountDeal,
        renderDiscounterDeals,
        setDeals: (d) => { globalDiscountDeals = d; },
        setStore: (s) => { activeDiscountStore = s; }
      };`)();
  }

  const evilDeal = {
    id: EVIL_ID, name: XSS_IMG, store: XSS_IMG, price: '1.99', originalPrice: 2.99,
    discountPct: '<b>50</b>', badge: XSS_IMG, unit: XSS_IMG
  };

  it('normalizeDiscountDeal erzwingt Zahlen und verwirft kaputte Angebote', () => {
    const api = loadShopping();
    const d = api.normalizeDiscountDeal(evilDeal);
    expect(d.price).toBe(1.99);
    expect(d.originalPrice).toBe(2.99);
    expect(d.discountPct).toBe(0);
    expect(d.id).toBe(EVIL_ID);
    expect(api.normalizeDiscountDeal({ name: 'kaputt', price: 'abc' })).toBeNull();
    expect(api.normalizeDiscountDeal(null)).toBeNull();
    // gültige Angebote bleiben gleich
    const ok = { id: 'd1', name: 'Butter', store: 'aldi', price: 1.49, originalPrice: 1.99, badge: 'Top', unit: '250g' };
    expect(api.normalizeDiscountDeal(ok)).toEqual({ ...ok });
  });

  it('Angebotsliste maskiert Name, Markt, Badge, Einheit und nutzt data-Attribute für die ID', () => {
    const api = loadShopping();
    const box = container('discounter-deals-container');
    api.setDeals([api.normalizeDiscountDeal(evilDeal)]);
    api.setStore('all');
    api.renderDiscounterDeals();
    expectNoInjection(box);
    expectNoValueInInlineHandlers(box);
    expect(box.textContent).toContain('<img src=x onerror="alert(1)">');
    const add = box.querySelector('[data-safe-click="addDealToShoppingList"]');
    expect(add).not.toBeNull();
    expect(JSON.parse(add.getAttribute('data-safe-click-args'))).toEqual([EVIL_ID]);
  });
});

// ---------------------------------------------------------------------------
describe('app-tasks.js: Spalten-IDs in Menüs', () => {
  it('Aufgaben-Optionsmenü nutzt data-Attribute statt onclick mit Spalten-ID', async () => {
    await import('../sport.js');
    await import('../app-tasks.js');
    window.state = window.migrateState(null, 'de');
    globalThis.state = window.state;
    window.state.items[EVIL_ID] = [{ task: XSS_IMG }];
    if (typeof window.getCurrentWorkspaceItems !== 'function') window.getCurrentWorkspaceItems = () => window.state.items;
    const anchor = document.createElement('button');
    document.body.appendChild(anchor);
    window.openTaskOptionsMenu(EVIL_ID, 0, anchor);
    const menu = document.getElementById('task-context-dropdown');
    expect(menu).not.toBeNull();
    expectNoInjection(menu);
    expectNoValueInInlineHandlers(menu);
    const del = menu.querySelector('[data-safe-click="deleteTask;closeTaskOptionsMenu"]');
    expect(del).not.toBeNull();
    const args = JSON.parse(del.getAttribute('data-safe-click-args'));
    expect(args[0][0]).toBe(EVIL_ID);
    expect(args[0][1]).toBe(0);
  });

  it('Spaltenmenü und Aufgabenzeilen enthalten keine Spalten-ID mehr in Inline-Handlern', () => {
    const src = fs.readFileSync(path.join(ROOT, 'app-tasks.js'), 'utf8');
    expect(src).not.toMatch(/on[a-z]+="[^"]*'\$\{(id|colId|safeColId)\}'/);
    expect(src).toContain('function deleteColumnAndReopenManager');
  });
});

// ---------------------------------------------------------------------------
describe('state.js: Undo-Verlauf', () => {
  it('maskiert Aktionsbeschreibungen (z. B. Teamnamen aus dem Team-Sync)', () => {
    const modal = document.createElement('div');
    modal.id = 'modal-undo-history';
    modal.className = 'hidden';
    modal.innerHTML = '<div id="undo-history-list"></div>';
    document.body.appendChild(modal);
    const list = modal.querySelector('#undo-history-list');
    // state.js frisch laden (wie in undo-history-suite.test.js), damit der Verlauf leer startet
    const stateJs = fs.readFileSync(path.join(ROOT, 'state.js'), 'utf8');
    // eslint-disable-next-line no-new-func
    new Function('window', 'document', 'globalThis', stateJs)(window, document, window);
    window.categoriesOrder = [['daily', 'sun'], ['weekly', 'home'], ['todo', 'list-todo']];
    window.state = { version: 3, items: { daily: ['Task 1'], weekly: [], todo: [] }, done: [], activeWorkspace: 'private' };
    window.historyStack = [];
    expect(typeof window.saveHistory).toBe('function');
    window.saveHistory(`Team-Sync von ${XSS_IMG}`);
    window.state.items.daily.push('neu');
    window.saveHistory('Zweiter Schritt');
    window.openUndoHistoryModal();
    expectNoInjection(list);
    expect(list.textContent).toContain(`Team-Sync von ${XSS_IMG}`);
  });
});

// ---------------------------------------------------------------------------
describe('audio-player.js: Spotify- und Playlist-Anzeige', () => {
  const src = fs.readFileSync(path.join(ROOT, 'audio-player.js'), 'utf8');
  const fnStart = src.indexOf('function formatSpotifyEmbedUrl');
  const fnEnd = src.indexOf('\n}\n', fnStart) + 2;
  // eslint-disable-next-line no-new-func
  const formatSpotifyEmbedUrl = new Function(src.slice(fnStart, fnEnd) + '\nreturn formatSpotifyEmbedUrl;')();

  it('übernimmt keine fremden Adressen ungeprüft in das iframe', () => {
    expect(formatSpotifyEmbedUrl('javascript:alert(1)//open.spotify.com/embed/x')).toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DXdLEN7aqioXM');
    expect(formatSpotifyEmbedUrl('spotify:playlist" onload="alert(1):x')).toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DXdLEN7aqioXM');
    expect(formatSpotifyEmbedUrl('https://open.spotify.com/embed/playlist/abc" onload="x')).toBe('https://open.spotify.com/embed/playlist/abc');
  });

  it('lässt gültige Spotify-Adressen unverändert', () => {
    expect(formatSpotifyEmbedUrl('https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM')).toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DXdLEN7aqioXM');
    expect(formatSpotifyEmbedUrl('spotify:track:4uLU6hMCjMI75M1A2tKUQC')).toBe('https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC');
    expect(formatSpotifyEmbedUrl('https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3')).toBe('https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3');
  });

  it('maskiert Titelnamen in der Playlist und die iframe-Adressen', () => {
    expect(src).toContain('${escapeHtml(track.name)}');
    expect(src).toContain('src="${escapeHtml(embedUrl)}?utm_source');
    expect(src).toContain('src="${escapeHtml(srcUrl)}"');
  });
});

// ---------------------------------------------------------------------------
describe('helper-learning.js: eigene Lern-Decks', () => {
  it('maskiert Frage-, Antwort- und Erklärungstexte und nutzt keine IDs in onclick', () => {
    const src = fs.readFileSync(path.join(ROOT, 'helper-learning.js'), 'utf8');
    ['currentQ.question', 'currentQ.explanation', 'currentQ.mnemonic', 'currentQ.pitfall', 'optText', 'pack.title'].forEach(v => {
      expect(src).not.toMatch(new RegExp(`'\\s*\\+\\s*${v.replace('.', '\\.')}\\s*\\+\\s*'`));
    });
    expect(src).not.toMatch(/onclick="LearningHubEngine\.\w+\(\\''\s*\+\s*(pack|currentQ)\.id/);
    expect(src).not.toMatch(/onclick="LearningHubEngine\.selectLearningPack\('\$\{pack\.id\}'\)/);
  });
});

// ---------------------------------------------------------------------------
describe('Weitere Dateien (Quelltext-Prüfung)', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

  it('helper-core.js: Aufgabentext und Kategorie nicht mehr in onclick', () => {
    const src = read('helper-core.js');
    expect(src).not.toContain("startZenWithTask('${safeWinner}'");
    expect(src).not.toContain("toggleCustomStepCheck('${safeTask}'");
    expect(src).not.toContain("completeWhatNowTask('${chosen.cat}'");
  });

  it('app-reports.js: Druckansicht maskiert, Checkliste ohne Aufgabentext im onchange', () => {
    const src = read('app-reports.js');
    expect(src).toContain('<pre>${escapeHtml(text)}</pre>');
    expect(src).not.toContain("toggleZenStepCheck('${taskText");
    expect(src).toContain('${escapeHtml(step)}');
  });

  it('app-feedback.js: Formularwerte beim Neuzeichnen maskiert', () => {
    const src = read('app-feedback.js');
    expect(src).toContain('${escapeHtml(prevText)}</textarea>');
    expect(src).toContain('value="${escapeHtml(prevContact)}"');
  });

  it('app-core.js: Handy-Schnelleingabe maskiert Spaltentitel', () => {
    const src = read('app-core.js');
    expect(src).not.toContain("selectMobileQuickAddCategory('${id}')");
    expect(src).toContain('<span>${escapeHtml(title)}</span>');
  });

  it('app-cooking.js: Rezept-IDs nicht mehr in onclick', () => {
    const src = read('app-cooking.js');
    expect(src).not.toContain("selectActiveRecipe('${escapeAttr(recipe.id)}')");
    expect(src).not.toContain("deleteCustomRecipe('${escapeAttr(recipe.id)}'");
  });

  it('app-routine-presets.js: eigene Standardaufgaben maskiert', () => {
    expect(read('app-routine-presets.js')).not.toMatch(/<span>\$\{t\}<\/span>/);
  });

  it('app-weather-news.js: Flaggen maskiert', () => {
    const src = read('app-weather-news.js');
    expect(src).not.toMatch(/>\$\{flag\}</);
  });

  it('app-radio-news.js: Sprach-Badge maskiert', () => {
    expect(read('app-radio-news.js')).toContain("escapeFn((item.originLang || '').toUpperCase())");
  });

  it('app-interaction-mode.js: Vorschau-Zusammenfassung maskiert', () => {
    expect(read('app-interaction-mode.js')).toContain('${escapeHtml(summaryText)}');
  });
});

// ---------------------------------------------------------------------------
describe('Regressionsschutz: keine Werte in Inline-Handlern', () => {
  // Bewusst erlaubt: feste Werte aus dem Code (Konstanten, Panel-Namen, Zahlen-Indizes)
  const ALLOWED = new Set([
    'l.id', 'reg.id', 'm.id', 'cat.id', 'o.id', 'g.id', 's.id', 't.id', 'p.id', 'tab.id', 'p.key', 'em', 'key', 'item',
    'currentTip.action', 'panelName', 'pName', 'c.id', 'step.id', 'preset.id', 'ex.id', 'safeId', 's.val', 'taskName'
  ]);
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.js') && !/^(app\.bundle|data-|build|sw|sw-generator|tailwind\.config|vitest\.config)\b/.test(f));

  it('kein Inline-Handler setzt einen nicht freigegebenen Wert in Anführungszeichen ein', () => {
    const offenders = [];
    for (const f of files) {
      // Kommentare (z. B. Beispiele in der Doku) ignorieren
      const src = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      const re = /\bon[a-z]+="[^"]*'\$\{([^}]+)\}'/g;
      let m;
      while ((m = re.exec(src))) {
        if (!ALLOWED.has(m[1].trim())) offenders.push(`${f}: ${m[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
