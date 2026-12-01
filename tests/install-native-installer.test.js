import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import '../app-installation-hub.js';

describe('Install-Knopf: nativer Installer mit Fallback', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-app-install" class="hidden"></div>';
    window.AppInstallationHub.switchPlatformTab('windows');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.deferredPwaPrompt = null;
  });

  it('fragt das Release desktop-latest ab', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ assets: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    window.deferredPwaPrompt = { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'dismissed' }) };
    await window.AppInstallationHub.triggerDirectInstall();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('releases/tags/desktop-latest');
  });

  it('nutzt den Browser-Installationsdialog, wenn kein Installer gefunden wird', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const prompt = vi.fn();
    window.deferredPwaPrompt = { prompt, userChoice: Promise.resolve({ outcome: 'dismissed' }) };
    await window.AppInstallationHub.triggerDirectInstall();
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('passende Installer-Endungen stehen im Code für Windows, Mac und Linux', async () => {
    const fs = await import('fs');
    const src = fs.readFileSync('app-installation-hub.js', 'utf8');
    expect(src).toContain('_x64-setup');
    expect(src).toContain('.dmg');
    expect(src).toContain('.AppImage');
  });
});
