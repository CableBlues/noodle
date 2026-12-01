import { describe, it, expect } from 'vitest';
import fs from 'fs';

describe('Was nun? – vereinfachtes Menü', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const core = fs.readFileSync('helper-core.js', 'utf8');

  it('enthält keinen A-oder-B-Entscheider mehr', () => {
    expect(html).not.toContain('whatnow-dilemma');
    expect(html).not.toContain('whatnow-tab-dilemma');
    expect(html).not.toContain('flipWhatNowDilemma');
    expect(core).not.toContain('flipWhatNowDilemma');
  });

  it('hat keine Tab-Leiste mehr, nur noch den Fokus-Vorschlag', () => {
    expect(html).not.toContain('switchWhatNowTab');
    expect(html).toContain('id="whatnow-pane-suggestion"');
    expect(html).toContain('id="helper-pick-box"');
  });

  it('wählt abends und früh morgens automatisch die leichte Aufgabe', async () => {
    await import('../helper-core.js');
    const fn = window.getSmartWhatNowEnergy;
    expect(typeof fn).toBe('function');
    expect(fn(6)).toBe('low');
    expect(fn(22)).toBe('low');
    expect(fn(10)).toBe('med');
    expect(fn(15)).toBe('med');
  });
});
