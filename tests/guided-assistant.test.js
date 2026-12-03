import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import '../app-guided-assistant.js';

const G = () => window.GuidedAssistantLogic;

function makeEnv(overrides = {}) {
  const items = {
    todo: [{ task: 'Wäsche waschen', done: false }, { task: 'Steuer machen', done: true }, { task: 'Fenster putzen', done: false }],
    notes: ['Milch'],
    done: []
  };
  const calls = { added: [], completed: [], actions: [], whatNow: 0 };
  const known = new Set(['cmd-timer-start-25', 'cmd-timer-pause', 'cmd-open-shopping', 'cmd-open-cooking']);
  const env = {
    tr: (o) => o.de,
    getItems: () => items,
    hasAction: (id) => known.has(id),
    runAction: (id) => { calls.actions.push(id); return true; },
    openWhatNow: () => { calls.whatNow += 1; },
    addItem: (cat, text) => { calls.added.push([cat, text]); return true; },
    completeTask: (cat, idx) => { calls.completed.push([cat, idx]); return true; },
    ...overrides
  };
  return { env, calls };
}

describe('Geführter Assistent: Antworten zuordnen', () => {
  const opts = [
    { id: 'a', label: 'Aufgabe hinzufügen', aliases: ['neue aufgabe'] },
    { id: 'b', label: 'Notiz festhalten', aliases: ['notiz'] },
    { id: 'c', label: 'Timer' },
    { id: 'yes', role: 'yes', label: 'Ja' },
    { id: 'no', role: 'no', label: 'Nein' },
    { id: 'back', role: 'back', label: 'Zurück' },
    { id: 'cancel', role: 'cancel', label: 'Schließen' }
  ];

  it('erkennt Zahlen als Ziffer, Wort und Ordnungszahl', () => {
    expect(G().gaMatchOption('1', opts).id).toBe('a');
    expect(G().gaMatchOption('zwei', opts).id).toBe('b');
    expect(G().gaMatchOption('Nummer drei', opts).id).toBe('c');
    expect(G().gaMatchOption('the first', opts)).toBe(null);
    expect(G().gaMatchOption('first', opts).id).toBe('a');
  });

  it('erkennt Ja und Nein in mehreren Sprachen', () => {
    expect(G().gaMatchOption('ja', opts).id).toBe('yes');
    expect(G().gaMatchOption('Yes!', opts).id).toBe('yes');
    expect(G().gaMatchOption('Nein.', opts).id).toBe('no');
    expect(G().gaMatchOption('non', opts).id).toBe('no');
  });

  it('erkennt Zurück und Abbrechen', () => {
    expect(G().gaMatchOption('zurück', opts).id).toBe('back');
    expect(G().gaMatchOption('abbrechen', opts).id).toBe('cancel');
  });

  it('ordnet Wörter und Aliase zu', () => {
    expect(G().gaMatchOption('neue Aufgabe', opts).id).toBe('a');
    expect(G().gaMatchOption('Notiz', opts).id).toBe('b');
    expect(G().gaMatchOption('timer', opts).id).toBe('c');
  });

  it('rät nie: Unverständliches ergibt null', () => {
    expect(G().gaMatchOption('Banane', opts)).toBe(null);
    expect(G().gaMatchOption('', opts)).toBe(null);
    expect(G().gaMatchOption('sieben', opts).id).toBe('cancel');
    expect(G().gaMatchOption('neun', opts)).toBe(null); // außerhalb der Liste
  });
});

describe('Geführter Assistent: Dialogablauf', () => {
  it('startet mit konkreter Frage und nummerierten Optionen', () => {
    const { env } = makeEnv();
    const s = new (G().GuidedSession)(env);
    const node = s.current();
    expect(node.question).toMatch(/^(Dein nächster Schritt: „.+“\. )?Was möchtest du tun\?$/);
    expect(node.options.map((o) => o.id)).toEqual(['add_task', 'add_note', 'complete', 'whatnow', 'timer', 'open', 'cancel']);
    expect(G().gaSpokenPrompt(node)).toContain('1: Aufgabe hinzufügen.');
  });

  it('Aufgabe hinzufügen: Text, Bestätigung, Speichern', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('eins');
    expect(s.current().type).toBe('text');
    s.submitText('  müll rausbringen ');
    const confirm = s.current();
    expect(confirm.id).toBe('confirm_add');
    expect(confirm.question).toContain('Müll rausbringen');
    const res = s.answerText('ja');
    expect(res.saved).toBe('Müll rausbringen');
    expect(calls.added).toEqual([['todo', 'Müll rausbringen']]);
    expect(s.current().id).toBe('more');
  });

  it('Nein bei der Bestätigung führt zurück zur Texteingabe, ohne zu speichern', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('zwei');
    s.submitText('Idee');
    s.answerText('nein');
    expect(s.current().type).toBe('text');
    expect(s.current().question).toContain('merken');
    expect(calls.added).toEqual([]);
  });

  it('Notiz geht in die Kategorie notes', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('Notiz');
    s.submitText('Zahnarzt anrufen');
    s.answerText('ja');
    expect(calls.added).toEqual([['notes', 'Zahnarzt anrufen']]);
  });

  it('leerer Text wird abgelehnt, Zurück und Abbrechen per Sprache gehen im Textfeld', () => {
    const { env } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('eins');
    expect(s.submitText('   ').empty).toBe(true);
    s.submitText('zurück');
    expect(s.current().id).toBe('root');
    s.answerText('eins');
    expect(s.submitText('abbrechen').closed).toBe(true);
  });

  it('Aufgabe abhaken: nur offene Aufgaben, Bestätigung, dann Erledigt', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('abhaken');
    const node = s.current();
    expect(node.options.filter((o) => o.task).map((o) => o.label)).toEqual(['Wäsche waschen', 'Fenster putzen']);
    s.answerText('zwei');
    expect(s.current().question).toContain('Fenster putzen');
    s.answerText('ja');
    expect(calls.completed).toEqual([['todo', 2]]);
    expect(s.current().id).toBe('more');
  });

  it('ohne offene Aufgaben gibt es eine freundliche Meldung', () => {
    const { env } = makeEnv({ getItems: () => ({ todo: [], notes: [] }) });
    const s = new (G().GuidedSession)(env);
    s.answerText('abhaken');
    expect(s.current().question).toContain('keine offene Aufgabe');
  });

  it('Was nun übergibt an das Menü und schließt', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    const res = s.answerText('vier');
    expect(res.handedOver).toBe(true);
    expect(s.closed).toBe(true);
    expect(calls.whatNow).toBe(1);
  });

  it('Timer und Öffnen zeigen nur vorhandene Befehle und führen sie aus', () => {
    const { env, calls } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('timer');
    expect(s.current().options.filter((o) => o.actionId).map((o) => o.actionId)).toEqual(['cmd-timer-start-25', 'cmd-timer-pause']);
    s.answerText('pause');
    expect(calls.actions).toEqual(['cmd-timer-pause']);
    expect(s.closed).toBe(true);

    const second = new (G().GuidedSession)(env);
    second.answerText('öffnen');
    expect(second.current().options.filter((o) => o.actionId).map((o) => o.label)).toEqual(['Einkaufsliste', 'Kochen']);
  });

  it('"Noch etwas?": Ja zurück zum Start, Nein schließt', () => {
    const { env } = makeEnv();
    const s = new (G().GuidedSession)(env);
    s.answerText('eins'); s.submitText('Test'); s.answerText('ja');
    s.answerText('ja');
    expect(s.current().id).toBe('root');
    s.answerText('eins'); s.submitText('Test'); s.answerText('ja');
    expect(s.answerText('nein').closed).toBe(true);
  });

  it('meldet Nichtverstehen, ohne den Zustand zu ändern', () => {
    const { env } = makeEnv();
    const s = new (G().GuidedSession)(env);
    const res = s.answerText('blablub');
    expect(res.notUnderstood).toBe(true);
    expect(s.current().id).toBe('root');
  });

  it('Fehler beim Speichern werden gemeldet und nichts geht verloren', () => {
    const { env } = makeEnv({ addItem: () => false });
    const s = new (G().GuidedSession)(env);
    s.answerText('eins'); s.submitText('Test');
    const res = s.answerText('ja');
    expect(res.failed).toBe(true);
    expect(s.current().id).toBe('confirm_add');
  });

  it('wiederholen wird erkannt', () => {
    const { env } = makeEnv();
    const s = new (G().GuidedSession)(env);
    expect(s.answerText('nochmal').repeat).toBe(true);
  });
});

describe('Geführter Assistent: Einbindung', () => {
  it('ist in Build, Einstieg und Befehlsmenü verdrahtet', () => {
    expect(fs.readFileSync('build.js', 'utf8')).toContain("'app-guided-assistant.js'");
    expect(fs.readFileSync('main.js', 'utf8')).toContain('./app-guided-assistant.js');
    expect(fs.readFileSync('app-command-palette.js', 'utf8')).toContain('cmd-guided-assistant');
  });

  it('öffnet als Dialog, antwortet per Ziffer und schließt mit Escape', () => {
    const items = { todo: [], notes: [] };
    window.getCurrentWorkspaceItems = () => items;
    window.addTaskDirectly = vi.fn();
    window.GuidedAssistant.prefs = { speak: false, listen: false };
    window.GuidedAssistant.open();
    const root = document.getElementById('guided-assistant');
    expect(root).not.toBeNull();
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.querySelectorAll('[data-option]').length).toBe(7);
    expect(document.getElementById('ga-listen')).not.toBeNull();
    root.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
    expect(document.getElementById('ga-input')).not.toBeNull();
    const input = document.getElementById('ga-input');
    input.value = 'test aufgabe';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(document.getElementById('ga-question').textContent).toContain('Test aufgabe');
    document.querySelector('[data-option="yes"]').click();
    expect(window.addTaskDirectly).toHaveBeenCalledWith('todo', 'Test aufgabe');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.getElementById('guided-assistant')).toBeNull();
  });
});
