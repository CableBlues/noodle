/**
 * @file tests/phase2-robustness.test.js
 * @description
 * Zusätzliche Regressionstests (Phase 2 der technischen Prüfung, Punkte 20, 23, 24, 35).
 * Es sind reine Verhaltenstests des bestehenden Codes; kein Produktivcode wurde dafür geändert.
 * - Sync-Zeitversatz (Last-Writer-Wins, Tombstones, Geräteuhr in der Zukunft)
 * - Alte Datenformate (migrateState)
 * - Mehr-Tab-Synchronisation (storage-Event)
 * - Verschlüsselung: Manipulation und Einmaligkeit von Salt/IV
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

const item = (id, task, ts) => ({ id, task, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: ts });
const side = (it, ts) => ({ items: { daily: [it] }, updatedAt: ts });
const clone = (o) => JSON.parse(JSON.stringify(o));

describe('Phase 2: Robustheit (Sync, Migration, Mehr-Tab, Krypto)', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div>';
    await import('../storage.js');
    await import('../data-tasks.js');
    await import('../state.js');
    await import('../config.js');
    await import('../auth-engine.js');
    await import('../sync-engine.js');
    await import('../crypto-sync.js');
  });

  describe('Punkt 20: Sync und Zeitversatz', () => {
    it('neuere Remote-Änderung gewinnt', () => {
      const local = clone(side(item('a', 'alt', '2026-02-01T10:00:00.000Z'), '2026-02-01T10:00:00.000Z'));
      const remote = side(item('a', 'neu', '2026-02-01T11:00:00.000Z'), '2026-02-01T11:00:00.000Z');
      expect(cloudSyncEngine.mergeState(local, remote)).toBe(true);
      expect(local.items.daily.map(x => x.task)).toEqual(['neu']);
    });

    it('neuere lokale Änderung bleibt erhalten', () => {
      const local = clone(side(item('a', 'lokal', '2026-02-01T12:00:00.000Z'), '2026-02-01T12:00:00.000Z'));
      const remote = side(item('a', 'remote', '2026-02-01T11:00:00.000Z'), '2026-02-01T11:00:00.000Z');
      cloudSyncEngine.mergeState(local, remote);
      expect(local.items.daily.map(x => x.task)).toEqual(['lokal']);
    });

    it('Tombstone löscht den Eintrag lokal und er kommt nicht zurück', () => {
      const local = { items: { daily: [item('a', 'x', '2026-01-01T00:00:00.000Z')] }, updatedAt: '2026-01-02T00:00:00.000Z' };
      const remote = { items: { daily: [] }, _tombstones: { a: '2026-01-03T00:00:00.000Z' }, updatedAt: '2026-01-03T00:00:00.000Z' };
      cloudSyncEngine.mergeState(local, remote);
      expect(local.items.daily).toEqual([]);
    });

    it('BEKANNTE GRENZE: ein Gerät mit Uhr in der Zukunft überstimmt eine spätere echte Änderung (Last-Writer-Wins)', () => {
      const local = clone(side(item('a', 'lokalZukunft', '2030-01-01T00:00:00.000Z'), '2030-01-01T00:00:00.000Z'));
      const remote = side(item('a', 'remoteEcht', '2026-02-01T11:00:00.000Z'), '2026-02-01T11:00:00.000Z');
      cloudSyncEngine.mergeState(local, remote);
      // Dokumentiert das heutige Verhalten. Ändert sich die Merge-Logik bewusst, muss dieser Test angepasst werden.
      expect(local.items.daily.map(x => x.task)).toEqual(['lokalZukunft']);
    });

    it('leere oder fehlende Eingaben verändern nichts und werfen nicht', () => {
      expect(cloudSyncEngine.mergeState(null, {})).toBe(false);
      expect(cloudSyncEngine.mergeState({}, null)).toBe(false);
    });
  });

  describe('Punkt 23: Alte Datenformate', () => {
    it('migrateState(null/leer) liefert die Standard-Kategorien als Arrays', () => {
      for (const input of [null, undefined, {}]) {
        const m = window.migrateState(input, 'de');
        for (const k of ['daily', 'weekly', 'occasionally', 'todo', 'termine', 'notes']) {
          expect(Array.isArray(m.items[k])).toBe(true);
        }
      }
    });

    it('Alt-Daten mit Strings, null und Text-Notizen gehen nicht verloren und werden Arrays', () => {
      const m = window.migrateState({ version: 1, items: { daily: ['Alt A', { task: 'Alt B' }], todo: null, notes: 'Notiztext' } }, 'de');
      const dailyTexts = m.items.daily.map(x => (typeof x === 'string' ? x : x.task));
      expect(dailyTexts).toEqual(['Alt A', 'Alt B']);
      expect(m.items.todo).toEqual([]);
      expect(m.items.notes).toEqual(['Notiztext']);
      expect(m.version).toBeGreaterThanOrEqual(3);
    });

    it('migrateState wirft bei unerwarteten Typen nicht', () => {
      for (const bad of [42, 'x', [], true]) {
        expect(() => window.migrateState(bad, 'de')).not.toThrow();
      }
    });
  });

  describe('Punkt 24: Mehr-Tab-Synchronisation (storage-Event)', () => {
    const fire = (value) => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'flowPlannerV3', newValue: value }));
    };

    it('übernimmt einen neueren Stand aus einem anderen Tab', () => {
      window.state = window.migrateState(null, 'de');
      window.state.updatedAt = '2026-02-01T10:00:00.000Z';
      const incoming = window.migrateState(null, 'de');
      incoming.updatedAt = '2026-02-01T11:00:00.000Z';
      incoming.items.daily = [{ id: 'tab2', task: 'aus Tab 2' }];
      window.renderApp = () => {};
      fire(JSON.stringify(incoming));
      expect(JSON.stringify(window.state.items.daily)).toContain('aus Tab 2');
    });

    it('ignoriert einen älteren Stand aus einem anderen Tab (kein Überschreiben)', () => {
      window.state = window.migrateState(null, 'de');
      window.state.updatedAt = '2026-02-01T12:00:00.000Z';
      window.state.items.daily = [{ id: 'mine', task: 'mein Stand' }];
      const stale = window.migrateState(null, 'de');
      stale.updatedAt = '2026-02-01T09:00:00.000Z';
      stale.items.daily = [{ id: 'old', task: 'alter Stand' }];
      fire(JSON.stringify(stale));
      expect(JSON.stringify(window.state.items.daily)).toContain('mein Stand');
      expect(JSON.stringify(window.state.items.daily)).not.toContain('alter Stand');
    });

    it('defekte Event-Daten führen nicht zu einem Absturz (Warnung im Log)', () => {
      window.state = window.migrateState(null, 'de');
      const before = JSON.stringify(window.state);
      expect(() => fire('{kaputt')).not.toThrow();
      expect(() => fire('42')).not.toThrow();
      expect(JSON.stringify(window.state)).toBe(before);
    });
  });

  describe('Punkt 35: Verschlüsselung', () => {
    it('manipulierter Chiffretext wird erkannt (AES-GCM-Authentifizierung)', async () => {
      const env = await NoodleCrypto.encrypt({ a: 1 }, 'passphrase-123');
      const bytes = NoodleCrypto.base64ToBuffer(env.cipher);
      bytes[0] ^= 0xff;
      const tampered = { ...env, cipher: NoodleCrypto.bufferToBase64(bytes) };
      await expect(NoodleCrypto.decrypt(tampered, 'passphrase-123')).rejects.toThrow();
    });

    it('jede Verschlüsselung nutzt neuen Salt und neuen IV', async () => {
      const a = await NoodleCrypto.encrypt({ a: 1 }, 'passphrase-123');
      const b = await NoodleCrypto.encrypt({ a: 1 }, 'passphrase-123');
      expect(a.salt).not.toBe(b.salt);
      expect(a.iv).not.toBe(b.iv);
      expect(a.cipher).not.toBe(b.cipher);
    });
  });
});

describe('Punkt 21: Backup-Import lehnt Nicht-Backups ab', () => {
  beforeEach(async () => {
    localStorage.clear();
    await import('../storage.js');
    await import('../data-tasks.js');
    await import('../state.js');
    await import('../app-backup.js');
    window.showToast = vi.fn();
    window.renderApp = vi.fn();
    window.showConfirmDialog = vi.fn().mockResolvedValue(true);
  });

  const restore = async (body) => {
    await window.handleRestoreBackupFile({ target: { files: [new File([body], 'b.json')], value: '' } });
    await new Promise(r => setTimeout(r, 60));
  };

  for (const body of ['[]', '42', '"x"', '{}', '{"foo":1}', 'null', '{"items":[1]}']) {
    it(`behält die Daten bei ungültigem Inhalt ${body}`, async () => {
      window.state = window.migrateState(null, 'de');
      window.state.items.daily = [{ id: 'keep', task: 'MEINE AUFGABE' }];
      const before = JSON.stringify(window.state.items.daily);
      await restore(body);
      expect(JSON.stringify(window.state.items.daily)).toBe(before);
      expect(window.showToast).toHaveBeenCalledWith(expect.stringContaining('Fehler beim Wiederherstellen'));
    });
  }

  it('echtes Backup (mit Kennung oder mit items) wird weiterhin wiederhergestellt', async () => {
    window.state = window.migrateState(null, 'de');
    await restore(JSON.stringify({ app: 'Noodle', items: { daily: [{ id: 'x', task: 'Aus Backup' }] } }));
    expect(JSON.stringify(window.state.items.daily)).toContain('Aus Backup');
    window.state = window.migrateState(null, 'de');
    await restore(JSON.stringify({ items: { daily: [{ id: 'y', task: 'Alt ohne Kennung' }] } }));
    expect(JSON.stringify(window.state.items.daily)).toContain('Alt ohne Kennung');
  });
});
