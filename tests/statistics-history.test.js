import { describe, it, expect, beforeEach } from 'vitest';
import '../config.js';
import '../utils.js';
import '../storage.js';
import '../data-translations-1.js';
import '../data-translations-2.js';
import '../data-translations.js';
import '../data-tasks.js';
import '../state.js';
import '../app-reports.js';

describe('Statistik: Historie bleibt nach Tages- und Wochenwechsel erhalten', () => {
  beforeEach(() => {
    window.state = globalThis.state = { done: [], workDone: [], studyDone: [], completionLog: [], items: { daily: [], weekly: [] }, activeWorkspace: 'private' };
  });

  it('logCompletion schreibt dauerhaft und ohne Doppelte', () => {
    const e = { id: 'a1', task: 'Medis', origin: 'daily', date: '2026-12-01', time: '08:00' };
    window.logCompletion(e);
    window.logCompletion(e);
    expect(window.state.completionLog).toHaveLength(1);
  });

  it('getCompletionHistory enthält Protokoll und Erledigt-Spalten aller Bereiche, ohne Doppelte', () => {
    const a = { id: 'a1', task: 'Medis', origin: 'daily', date: '2026-12-01', time: '08:00' };
    window.logCompletion(a);
    window.state.done.push(a); // gleicher Eintrag auch sichtbar
    window.state.workDone.push({ id: 'w1', task: 'Mail', origin: 'work_focus', date: '2026-12-02', time: '09:00' });
    const h = window.getCompletionHistory();
    expect(h.map((x) => x.task).sort()).toEqual(['Mail', 'Medis']);
  });

  it('nach Leeren der Erledigt-Spalte (Wochenreset) bleibt die Historie', () => {
    window.logCompletion({ id: 'a1', task: 'Medis', origin: 'daily', date: '2026-12-01', time: '08:00' });
    window.state.done = [];
    expect(window.getCompletionHistory()).toHaveLength(1);
  });
});
