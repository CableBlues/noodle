import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';

describe('Konto löschen', () => {
  it('auth-engine bietet deleteAccount und nutzt keine alte Flow-Organiser-URL mehr', () => {
    const code = fs.readFileSync('auth-engine.js', 'utf8');
    expect(code).toContain('deleteAccount');
    expect(code).toContain("rpc('delete_own_account')");
    expect(code).not.toContain('Flow-Organiser');
  });
  it('Menü hat Löschen-Button und SQL-Funktion existiert', () => {
    expect(fs.readFileSync('index.html', 'utf8')).toContain('data-action="handleDeleteAccount"');
    expect(fs.readFileSync('supabase-policies.sql', 'utf8')).toContain('delete_own_account');
  });
});
