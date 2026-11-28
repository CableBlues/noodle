import { describe, it, expect, beforeEach, vi } from 'vitest';

import '../utils.js';
import '../config.js';
import '../storage.js';
import '../data-tasks.js';
import '../state.js';
import '../collab-engine.js';

function ensureEl(id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    document.body.appendChild(el);
  }
  return el;
}

const XSS_IMG = '<img src=x onerror="alert(1)">';

describe('html`` Template-Helfer (Production Code)', () => {
  it('maskiert eingesetzte Werte automatisch mit escapeHtml', () => {
    const out = String(window.html`<b title="${'" onclick="x()'}">${XSS_IMG}</b>`);
    expect(out).toBe('<b title="&quot; onclick=&quot;x()">&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</b>');
  });

  it('maskiert verschachtelte html``-Ergebnisse nicht doppelt und verarbeitet Arrays', () => {
    const items = ['<a>', 'b&c'].map(v => window.html`<li>${v}</li>`);
    const out = String(window.html`<ul>${items}</ul>`);
    expect(out).toBe('<ul><li>&lt;a&gt;</li><li>b&amp;c</li></ul>');
  });

  it('setzt null, undefined und false als leeren Text ein, Zahlen als Text', () => {
    expect(String(window.html`[${null}|${undefined}|${false}|${0}|${42}]`)).toBe('[|||0|42]');
  });

  it('html.raw markiert nur bewusst vertrauenswürdiges Markup als sicher', () => {
    expect(String(window.html`${window.html.raw('<i></i>')}`)).toBe('<i></i>');
    expect(window.html.isSafe(window.html`x`)).toBe(true);
    expect(window.html.isSafe('<b>')).toBe(false);
  });

  it('funktioniert direkt als innerHTML-Wert', () => {
    const div = document.createElement('div');
    div.innerHTML = window.html`<span>${XSS_IMG}</span>`;
    expect(div.querySelector('img')).toBeNull();
    expect(div.textContent).toBe(XSS_IMG);
  });
});

describe('Teamchat: Präsenz-Avatare (renderPresenceUI)', () => {
  let presenceCallback;

  beforeEach(() => {
    localStorage.clear();
    presenceCallback = null;
    ensureEl('header-collab-avatars').innerHTML = '';

    const mockChannel = {
      on: vi.fn(function (type, filter, cb) {
        if (type === 'presence') presenceCallback = cb;
        return mockChannel;
      }),
      subscribe: vi.fn(),
      track: vi.fn().mockResolvedValue({}),
      presenceState: () => ({
        evil: [{
          user: {
            id: 'evil_user',
            name: `Mallory" onmouseover="alert('name')`,
            avatar: XSS_IMG,
            color: { bg: '" onmouseover="alert(2)' }
          }
        }]
      })
    };
    globalThis.FlowAuth = {
      isLoggedIn: () => true,
      getUser: () => ({ id: 'usr_self', email: 'self@example.com' }),
      getSupabaseClient: () => ({ channel: () => mockChannel, removeChannel: vi.fn() })
    };
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    CollabEngine.init();
  });

  it('maskiert Avatar-Text, Namen im title und verwirft fremde Farbklassen', () => {
    expect(typeof presenceCallback).toBe('function');
    presenceCallback();

    const container = document.getElementById('header-collab-avatars');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onmouseover]')).toBeNull();
    // Hinweis: happy-dom serialisiert innerHTML ohne erneutes Maskieren, daher Prüfung über DOM-Abfragen.
    expect(container.querySelectorAll('[onerror]').length).toBe(0);
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');

    const titles = Array.from(container.querySelectorAll('[title]')).map(el => el.getAttribute('title'));
    expect(titles.some(t => t.startsWith(`Mallory" onmouseover="alert('name')`))).toBe(true);
    // Unbekannte Farbe fällt auf das Standard-Farbschema zurück
    expect(container.innerHTML).not.toContain('alert(2)');
  });

  it('nutzt die Kurzform des Namens als maskierten Avatar, wenn kein Avatar gesetzt ist', () => {
    // Avatar leer -> name.slice(0, 2) wird eingesetzt
    const ch = globalThis.FlowAuth.getSupabaseClient().channel();
    ch.presenceState = () => ({ x: [{ user: { id: 'u_short', name: '<sTRONG>' } }] });
    presenceCallback();
    const container = document.getElementById('header-collab-avatars');
    expect(container.querySelector('strong, s')).toBeNull();
  });
});

describe('Teamchat: Sprachnachrichten (audioUrl)', () => {
  let chatBox;

  beforeEach(() => {
    chatBox = ensureEl('collab-chat-messages-container');
    chatBox.innerHTML = '';
  });

  function sendVoice(audioUrl, id = `voice_${Math.random().toString(36).slice(2)}`) {
    CollabEngine.handleIncomingEvent({
      type: 'voice_message',
      sender: { id: 'remote_user', name: 'Remote' },
      message: {
        id,
        sender: { id: 'remote_user', name: 'Remote' },
        isVoice: true,
        audioUrl,
        duration: 3,
        time: '12:00'
      }
    });
    return id;
  }

  it('setzt audioUrl nie in onclick und verbindet den Button per addEventListener', () => {
    const id = sendVoice('https://cdn.example.com/note.webm', 'voice_ok_1');
    const btn = document.getElementById(`voice-btn-${id}`);
    expect(btn).not.toBeNull();
    expect(btn.hasAttribute('onclick')).toBe(false);
    expect(btn.getAttribute('data-audio-url')).toBe('https://cdn.example.com/note.webm');

    const audio = document.getElementById(`voice-audio-${id}`);
    expect(audio.getAttribute('src')).toBe('https://cdn.example.com/note.webm');
    expect(audio.hasAttribute('ontimeupdate')).toBe(false);
    expect(audio.hasAttribute('onended')).toBe(false);

    const playSpy = vi.fn().mockResolvedValue(undefined);
    audio.play = playSpy;
    btn.click();
    expect(playSpy).toHaveBeenCalled();
  });

  it('erlaubt blob:-Adressen', () => {
    const id = sendVoice('blob:https://app.example.com/1234-5678', 'voice_blob_1');
    expect(document.getElementById(`voice-audio-${id}`).getAttribute('src')).toBe('blob:https://app.example.com/1234-5678');
  });

  it.each([
    ["javascript:alert(1)"],
    ["http://unsicher.example.com/a.webm"],
    ["https://x.example.com/a.webm'); alert(1); //"],
    ['https://x.example.com/a.webm" onerror="alert(1)'],
    ['data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='],
    ['vbscript:msgbox(1)']
  ])('blockiert unsichere Adresse %s', (badUrl) => {
    const id = sendVoice(badUrl);
    expect(document.getElementById(`voice-audio-${id}`)).toBeNull();
    expect(document.getElementById(`voice-btn-${id}`)).toBeNull();
    expect(chatBox.innerHTML).not.toContain('alert(1)');
    expect(chatBox.innerHTML).not.toContain('javascript:');
    expect(chatBox.querySelector('[onerror]')).toBeNull();
    expect(chatBox.textContent).toContain('nicht abspielbar');
  });

  it('wandelt eigene data:audio-Aufnahmen lokal in eine blob:-Adresse um', () => {
    if (typeof URL.createObjectURL !== 'function') return;
    const id = sendVoice('data:audio/webm;codecs=opus;base64,GkXfow==', 'voice_data_1');
    const src = document.getElementById(`voice-audio-${id}`)?.getAttribute('src') || '';
    expect(src.startsWith('blob:')).toBe(true);
  });

  it('nutzt keine Inline-Handler mit Nachrichten-ID (Reaktionen, Tempo)', () => {
    const evilId = `x');alert(1);//`;
    CollabEngine.handleIncomingEvent({
      type: 'chat_message',
      sender: { id: 'remote_user', name: 'Remote' },
      message: {
        id: evilId,
        sender: { id: 'remote_user', name: 'Remote', color: { bg: '"><img src=x onerror=alert(3)>' } },
        text: 'Hallo',
        time: '12:01',
        reactions: { [`👍'); alert(1);//`]: 1 }
      }
    });
    sendVoice('https://cdn.example.com/n.webm', evilId + '_v');

    expect(chatBox.querySelector('[onclick]')).toBeNull();
    expect(chatBox.querySelector('[ontimeupdate]')).toBeNull();
    expect(chatBox.querySelector('img')).toBeNull();
    expect(chatBox.innerHTML).not.toContain('alert(3)');

    const reactionBtn = chatBox.querySelector(`[data-reaction-msg="${CSS.escape ? CSS.escape(evilId) : evilId}"][data-reaction-emoji="🔥"]`)
      || Array.from(chatBox.querySelectorAll('[data-reaction-msg]')).find(b => b.getAttribute('data-reaction-msg') === evilId && b.getAttribute('data-reaction-emoji') === '🔥');
    expect(reactionBtn).toBeTruthy();
    reactionBtn.click();
    const fireCount = Array.from(chatBox.querySelectorAll('[data-reaction-msg]'))
      .find(b => b.getAttribute('data-reaction-emoji') === '🔥' && b.textContent.includes('1'));
    expect(fireCount).toBeTruthy();
  });
});
