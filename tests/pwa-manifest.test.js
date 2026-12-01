import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

describe('PWA-Manifest', () => {
  it('ist statisch im HTML verlinkt', () => {
    expect(html).toMatch(/<link rel="manifest" href="manifest\.json"/);
  });

  it('nutzt keinen Fensterbereich, der die Titelleiste verändert', () => {
    expect(manifest.display_override).not.toContain('window-controls-overlay');
  });

  it('hat getrennte any- und maskable-Symbole, die als Dateien existieren', () => {
    const purposes = manifest.icons.map((i) => i.purpose);
    expect(purposes).toContain('maskable');
    expect(purposes).not.toContain('any maskable');
    for (const icon of manifest.icons) {
      expect(fs.existsSync(path.join(root, icon.src))).toBe(true);
    }
  });
});
