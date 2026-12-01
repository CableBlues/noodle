import { describe, it, expect } from 'vitest';
import fs from 'fs';

describe('Crisis help per language', () => {
  const src = fs.readFileSync('app-regulation.js', 'utf8');
  it('lists verified national lines for fr, es, it, el', () => {
    for (const n of ['3114', '024', '0223272327', '19696', '1018']) expect(src).toContain(`"${n}"`);
  });
  it('has a container in the crisis pane', () => {
    expect(fs.readFileSync('index.html', 'utf8')).toContain('id="reg-crisis-local"');
  });
  it('hides the German heading when a local language block is shown', () => {
    expect(fs.readFileSync('index.html', 'utf8')).toContain('id="reg-crisis-head"');
    expect(fs.readFileSync('app-regulation.js', 'utf8')).toContain("getElementById('reg-crisis-head')");
  });
});
