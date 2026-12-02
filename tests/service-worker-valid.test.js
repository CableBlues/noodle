import { describe, it, expect } from 'vitest';
import fs from 'fs';
import vm from 'vm';

// Ein Service Worker mit Syntaxfehler (z. B. liegengebliebene Merge-Markierungen)
// wird vom Browser stillschweigend verworfen: Nutzer bleiben dann auf dem alten Stand hängen.

const FILES = ['sw.js', 'dist/sw.js'];

describe('Service Worker ist gültig', () => {
  for (const file of FILES) {
    it(`${file} lässt sich fehlerfrei parsen`, () => {
      const src = fs.readFileSync(file, 'utf8');
      expect(() => new vm.Script(src, { filename: file })).not.toThrow();
    });

    it(`${file} enthält genau eine CACHE_NAME-Definition und keine Merge-Markierungen`, () => {
      const src = fs.readFileSync(file, 'utf8');
      expect(src.match(/^(<<<<<<<|=======|>>>>>>>)/m)).toBe(null);
      expect((src.match(/const CACHE_NAME\s*=/g) || []).length).toBe(1);
    });
  }

  it('keine Merge-Markierungen in den ausgelieferten Quelldateien', () => {
    const roots = ['.', 'dist'];
    const offenders = [];
    for (const dir of roots) {
      for (const name of fs.readdirSync(dir)) {
        if (!/\.(js|html|json|cjs|css)$/.test(name)) continue;
        const text = fs.readFileSync(`${dir}/${name}`, 'utf8');
        if (/^(<<<<<<< |>>>>>>> )/m.test(text)) offenders.push(`${dir}/${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
