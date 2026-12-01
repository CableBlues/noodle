import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

describe('CSP: Formulare und Frames sind eingeschränkt', () => {
  for (const file of ['index.html', 'netlify.toml', 'vercel.json']) {
    it(`${file}: form-action und frame-src sind gesetzt`, () => {
      const txt = read(file);
      expect(txt).toContain("form-action 'self'");
      const m = txt.match(/frame-src ([^;]+);/);
      expect(m).toBeTruthy();
      expect(m[1]).toContain('https://open.spotify.com');
      expect(m[1]).toContain('https://www.youtube.com');
      expect(m[1]).not.toContain('*');
    });
  }
});
