import { describe, it, expect } from 'vitest';
import '../app-voice-control.js';

const P = () => window.VoiceControlParser;

describe('Sprachsteuerung: Absichten erkennen', () => {
  it('erkennt Steuerbefehle', () => {
    expect(P().parseVoiceIntent('Sprachsteuerung aus').type).toBe('stop');
    expect(P().parseVoiceIntent('Hilfe').type).toBe('help');
    expect(P().parseVoiceIntent('Lies vor.').type).toBe('read');
    expect(P().parseVoiceIntent('Was nun?').type).toBe('whatNow');
    expect(P().parseVoiceIntent('Schließen').type).toBe('close');
  });

  it('erkennt neue Aufgaben und Notizen mit Text', () => {
    expect(P().parseVoiceIntent('Neue Aufgabe Wäsche waschen')).toEqual({ type: 'addTask', text: 'wasche waschen' });
    expect(P().parseVoiceIntent('Notiz Milch kaufen')).toEqual({ type: 'addNote', text: 'milch kaufen' });
    expect(P().parseVoiceIntent('neue Aufgabe').type).toBe('none');
  });

  it('erkennt "erledigt" am Ende', () => {
    expect(P().parseVoiceIntent('Wäsche waschen erledigt')).toEqual({ type: 'complete', text: 'wasche waschen' });
    expect(P().parseVoiceIntent('Fenster putzen ist erledigt').type).toBe('complete');
  });

  it('gibt alles andere als Befehl weiter', () => {
    expect(P().parseVoiceIntent('Einkaufsliste öffnen')).toEqual({ type: 'command', text: 'einkaufsliste offnen' });
    expect(P().parseVoiceIntent('   ').type).toBe('none');
  });
});

describe('Sprachsteuerung: passenden Befehl und passende Aufgabe finden', () => {
  const actions = [
    { id: 'a', title: 'Einkaufsliste öffnen [E]' },
    { id: 'b', title: 'Timer starten (25 Min Fokus)' },
    { id: 'c', title: 'Timer pausieren / fortsetzen' },
    { id: 'd', title: 'Einstellungen & Optionen' }
  ];

  it('findet Befehle trotz Umlauten und Zusatztext', () => {
    expect(P().findBestVoiceAction('einkaufsliste offnen', actions).id).toBe('a');
    expect(P().findBestVoiceAction('timer starten', actions).id).toBe('b');
    expect(P().findBestVoiceAction('timer pausieren', actions).id).toBe('c');
    expect(P().findBestVoiceAction('einstellungen', actions).id).toBe('d');
  });

  it('ignoriert Unsinn', () => {
    expect(P().findBestVoiceAction('banane flugzeug', actions)).toBeNull();
    expect(P().findBestVoiceAction('', actions)).toBeNull();
  });

  it('findet Aufgaben nach gesprochenem Text', () => {
    const items = {
      daily: [{ task: 'Wäsche waschen' }, 'Zähne putzen'],
      todo: [{ task: 'Arzttermin ausmachen' }],
      done: [{ task: 'Wäsche waschen' }]
    };
    expect(P().findVoiceTask('wasche waschen', items)).toEqual({ category: 'daily', index: 0, task: 'Wäsche waschen' });
    expect(P().findVoiceTask('zahne putzen', items).index).toBe(1);
    expect(P().findVoiceTask('arzttermin', items).category).toBe('todo');
    expect(P().findVoiceTask('rakete', items)).toBeNull();
  });
});

describe('Sprachsteuerung: Einbindung', () => {
  it('ist im Build und im Befehlsmenü verdrahtet', async () => {
    const fs = await import('fs');
    expect(fs.readFileSync('build.js', 'utf8')).toContain("'app-voice-control.js'");
    expect(fs.readFileSync('main.js', 'utf8')).toContain("./app-voice-control.js");
    expect(fs.readFileSync('app-command-palette.js', 'utf8')).toContain('cmd-voice-control-toggle');
  });

  it('meldet ohne Browser-Unterstützung false', () => {
    expect(window.VoiceControl.isSupported()).toBe(false);
  });
});

describe('Sprachsteuerung: weitere Sprachen', () => {
  const cases = [
    ['Aide', 'help'], ['Et maintenant ?', 'whatNow'], ['Fermer', 'close'], ['Lis à voix haute', 'read'],
    ['Aiuto', 'help'], ['E adesso', 'whatNow'], ['Annulla', 'close'], ['Leggi ad alta voce', 'read'],
    ['Ayuda', 'help'], ['¿Y ahora?', 'whatNow'], ['Cerrar', 'close'], ['Lee en voz alta', 'read'],
    ['Βοήθεια', 'help'], ['Και τώρα;', 'whatNow'], ['Κλείσε', 'close'], ['Διάβασε δυνατά', 'read'],
    ['Control por voz apagado', 'stop'], ['Contrôle', 'command']
  ];
  for (const [text, type] of cases) {
    it(`"${text}" → ${type}`, () => {
      expect(P().parseVoiceIntent(text).type).toBe(type);
    });
  }

  it('Aufgaben und Notizen in anderen Sprachen', () => {
    expect(P().parseVoiceIntent('Nouvelle tâche acheter du pain')).toEqual({ type: 'addTask', text: 'acheter du pain' });
    expect(P().parseVoiceIntent('Nueva tarea lavar ropa')).toEqual({ type: 'addTask', text: 'lavar ropa' });
    expect(P().parseVoiceIntent('Nuova nota latte')).toEqual({ type: 'addNote', text: 'latte' });
    expect(P().parseVoiceIntent('Νέα εργασία πλύσιμο')).toEqual({ type: 'addTask', text: 'πλυσιμο' });
  });

  it('erledigt-Endungen in anderen Sprachen', () => {
    expect(P().parseVoiceIntent('lavage terminé')).toEqual({ type: 'complete', text: 'lavage' });
    expect(P().parseVoiceIntent('bucato fatto')).toEqual({ type: 'complete', text: 'bucato' });
    expect(P().parseVoiceIntent('ropa hecho')).toEqual({ type: 'complete', text: 'ropa' });
    expect(P().parseVoiceIntent('πλυσιμο ολοκληρώθηκε')).toEqual({ type: 'complete', text: 'πλυσιμο' });
  });
});
