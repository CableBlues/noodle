/**
 * @file app-voice-control.js
 * @module VoiceControl
 * @description
 * Freihändige Sprachsteuerung für die ganze App.
 *
 * - Fortlaufende Spracherkennung (Web Speech API), startet nur nach Klick/Tastenkürzel (Browser-Vorgabe).
 * - Sprachbefehle:
 *     "neue Aufgabe <Text>", "Notiz <Text>", "<Text> erledigt", "Was nun", "Lies vor",
 *     "Schließen", "Hilfe", "Sprachsteuerung aus"
 *     und jeder Befehl aus dem Befehlsmenü (Strg+K), z. B. "Einkaufsliste öffnen", "Timer starten".
 * - Reine Parser-Funktionen (VoiceControlParser) sind ohne Browser testbar.
 */

const VOICE_LANG_MAP = { de: 'de-DE', en: 'en-US', fr: 'fr-FR', it: 'it-IT', es: 'es-ES', el: 'el-GR' };

function voiceNormalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const VOICE_PHRASES = {
  stop: ['sprachsteuerung aus', 'sprachsteuerung beenden', 'mikrofon aus', 'zuhoren beenden', 'stop listening', 'voice control off', 'microphone off',
    'commande vocale desactivee', 'arreter la commande vocale', 'microphone desactive',
    'controllo vocale spento', 'disattiva controllo vocale', 'microfono spento',
    'control por voz apagado', 'desactivar control por voz', 'microfono apagado',
    'φωνητικος ελεγχος off', 'σταματα η φωνητικη εντολη', 'κλεισε το μικροφωνο'],
  help: ['hilfe', 'was kann ich sagen', 'befehle', 'help', 'what can i say', 'commands',
    'aide', 'que puis je dire', 'commandes', 'aiuto', 'cosa posso dire', 'comandi', 'ayuda', 'que puedo decir', 'comandos',
    'βοηθεια', 'τι μπορω να πω', 'εντολες'],
  read: ['lies vor', 'vorlesen', 'lies das vor', 'read aloud', 'read it', 'read this',
    'lis a voix haute', 'lis ca', 'leggi ad alta voce', 'leggi', 'lee en voz alta', 'lee esto',
    'διαβασε δυνατα', 'διαβασε το'],
  whatNow: ['was nun', 'was jetzt', 'was soll ich tun', 'what now', 'what should i do',
    'et maintenant', 'que dois je faire', 'e adesso', 'cosa devo fare', 'y ahora', 'que debo hacer',
    'και τωρα', 'τι να κανω'],
  close: ['schliessen', 'schliesse', 'zuruck', 'abbrechen', 'close', 'go back', 'cancel',
    'fermer', 'retour', 'annuler', 'chiudi', 'indietro', 'annulla', 'cerrar', 'volver', 'cancelar',
    'κλεισε', 'πισω', 'ακυρο'],
  addTask: ['neue aufgabe', 'aufgabe hinzufugen', 'fuge aufgabe hinzu', 'new task', 'add task',
    'nouvelle tache', 'ajouter une tache', 'nuova attivita', 'aggiungi attivita', 'nueva tarea', 'anadir tarea',
    'νεα εργασια', 'προσθεσε εργασια'],
  addNote: ['neue notiz', 'notiz', 'new note', 'add note',
    'nouvelle note', 'note', 'nuova nota', 'nota', 'nueva nota', 'νεα σημειωση', 'σημειωση']
};

const VOICE_DONE_SUFFIXES = ['erledigt', 'ist erledigt', 'abgehakt', 'fertig', 'done', 'is done', 'finished',
  'termine', 'est termine', 'fait', 'fatto', 'completato', 'hecho', 'terminado', 'completada',
  'ολοκληρωθηκε', 'εγινε', 'τελειωσε'];

function startsWithPhrase(norm, phrases) {
  for (const p of phrases) {
    if (norm === p) return { rest: '' };
    if (norm.startsWith(p + ' ')) return { rest: norm.slice(p.length + 1).trim() };
  }
  return null;
}

/**
 * Zerlegt eine gesprochene Äußerung in eine Absicht.
 * @returns {{type: string, text?: string}} type: stop|help|read|whatNow|close|addTask|addNote|complete|command
 */
function parseVoiceIntent(text) {
  const norm = voiceNormalize(text);
  if (!norm) return { type: 'none' };

  for (const key of ['stop', 'help', 'read', 'whatNow', 'close']) {
    if (VOICE_PHRASES[key].includes(norm)) return { type: key };
  }
  for (const [key, type] of [['addTask', 'addTask'], ['addNote', 'addNote']]) {
    const m = startsWithPhrase(norm, VOICE_PHRASES[key]);
    if (m) return m.rest ? { type, text: m.rest } : { type: 'none' };
  }
  for (const s of VOICE_DONE_SUFFIXES) {
    if (norm.endsWith(' ' + s)) {
      const rest = norm.slice(0, -(s.length + 1)).trim();
      if (rest) return { type: 'complete', text: rest };
    }
  }
  return { type: 'command', text: norm };
}

function voiceTokens(norm) {
  return norm.split(' ').filter((w) => w.length > 1);
}

/**
 * Findet die passendste Aktion aus einer Liste [{id,title,action}] für eine Äußerung.
 * Gibt null zurück, wenn nichts ausreichend passt.
 */
function findBestVoiceAction(query, actions) {
  const qNorm = voiceNormalize(query);
  const qTokens = voiceTokens(qNorm);
  if (!qTokens.length) return null;
  let best = null;
  let bestScore = 0;
  for (const a of actions || []) {
    const titleNorm = voiceNormalize(String(a.title || '').replace(/\[[^\]]*\]/g, ' '));
    if (!titleNorm) continue;
    const tTokens = voiceTokens(titleNorm);
    if (!tTokens.length) continue;
    let score = 0;
    if (titleNorm === qNorm) score = 10;
    else if (titleNorm.includes(qNorm)) score = 6 + qNorm.length / Math.max(titleNorm.length, 1);
    else {
      const hit = qTokens.filter((q) => tTokens.some((tt) => tt === q || (q.length > 3 && (tt.startsWith(q) || q.startsWith(tt)))));
      const coverage = hit.length / qTokens.length;
      score = coverage >= 0.6 ? coverage * 3 + hit.length * 0.2 : 0;
    }
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return bestScore >= 1.8 ? best : null;
}

/** Findet eine Aufgabe nach gesprochenem Text. Gibt {category,index,task} oder null zurück. */
function findVoiceTask(query, items) {
  const qNorm = voiceNormalize(query);
  if (!qNorm) return null;
  const skip = new Set(['done', 'notes', 'termine']);
  let best = null;
  let bestScore = 0;
  for (const cat of Object.keys(items || {})) {
    if (skip.has(cat) || !Array.isArray(items[cat])) continue;
    items[cat].forEach((raw, index) => {
      const task = typeof raw === 'object' && raw ? (raw.task || raw.name || '') : String(raw || '');
      const tNorm = voiceNormalize(task);
      if (!tNorm) return;
      let score = 0;
      if (tNorm === qNorm) score = 10;
      else if (tNorm.includes(qNorm) || qNorm.includes(tNorm)) score = 5;
      else {
        const qt = voiceTokens(qNorm);
        const tt = voiceTokens(tNorm);
        const hit = qt.filter((q) => tt.includes(q));
        score = qt.length ? (hit.length / qt.length) * 4 : 0;
      }
      if (score > bestScore) {
        best = { category: cat, index, task };
        bestScore = score;
      }
    });
  }
  return bestScore >= 2.5 ? best : null;
}

const VoiceControlParser = { voiceNormalize, parseVoiceIntent, findBestVoiceAction, findVoiceTask };

// ---------------------------------------------------------------------------
// Laufzeit (nur im Browser)
// ---------------------------------------------------------------------------

const VoiceControl = {
  recognition: null,
  active: false,
  muted: false,
  restartTimer: null,
  failures: 0,

  isSupported() {
    return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  },

  _tr(obj) {
    return typeof window.tr === 'function' ? window.tr(obj) : (obj.de || obj.en);
  },

  _toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  },

  speak(text) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      this.muted = true;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = VOICE_LANG_MAP[window.currentLang] || 'de-DE';
      const unmute = () => { setTimeout(() => { this.muted = false; }, 250); };
      u.onend = unmute;
      u.onerror = unmute;
      window.speechSynthesis.speak(u);
    } catch (e) {
      this.muted = false;
    }
  },

  updateButton() {
    const btn = document.getElementById('voice-control-btn');
    if (!btn) return;
    btn.setAttribute('aria-pressed', this.active ? 'true' : 'false');
    btn.classList.toggle('voice-control-active', this.active);
    btn.title = this.active
      ? this._tr({ de: 'Sprachsteuerung aktiv – sage „Sprachsteuerung aus“', en: 'Voice control on – say “voice control off”' })
      : this._tr({ de: 'Sprachsteuerung einschalten (Strg+Umschalt+V)', en: 'Turn voice control on (Ctrl+Shift+V)' });
  },

  async start() {
    if (!this.isSupported()) {
      this._toast(this._tr({
        de: '🎙️ Spracherkennung wird in diesem Browser nicht unterstützt. Bitte Chrome, Edge oder Safari nutzen.',
        en: '🎙️ Speech recognition is not supported in this browser. Please use Chrome, Edge or Safari.'
      }));
      return false;
    }
    if (this.active) return true;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SR();
    this.recognition.continuous = true;
    this.recognition.interimResults = false;
    this.recognition.lang = VOICE_LANG_MAP[window.currentLang] || 'de-DE';
    this.recognition.onresult = (e) => this._onResult(e);
    this.recognition.onerror = (e) => this._onError(e);
    this.recognition.onend = () => this._onEnd();
    this.active = true;
    this.failures = 0;
    try {
      this.recognition.start();
    } catch (err) {
      this.active = false;
      this.recognition = null;
      return false;
    }
    this.updateButton();
    this._toast(this._tr({ de: '🎙️ Sprachsteuerung an. Sage „Hilfe“ für Beispiele.', en: '🎙️ Voice control on. Say “help” for examples.' }));
    this.speak(this._tr({ de: 'Ich höre zu.', en: 'I am listening.' }));
    return true;
  },

  stop(silent) {
    this.active = false;
    clearTimeout(this.restartTimer);
    if (this.recognition) {
      try { this.recognition.onend = null; this.recognition.stop(); } catch (e) {}
      this.recognition = null;
    }
    this.updateButton();
    if (!silent) this._toast(this._tr({ de: '🎙️ Sprachsteuerung aus.', en: '🎙️ Voice control off.' }));
  },

  toggle() {
    return this.active ? (this.stop(), false) : this.start();
  },

  _onError(e) {
    const code = e && e.error;
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      this._toast(this._tr({ de: '⚠️ Mikrofon-Zugriff verweigert. Bitte im Browser erlauben.', en: '⚠️ Microphone permission denied. Please allow it in the browser.' }));
      this.stop(true);
    } else if (code === 'no-speech' || code === 'aborted') {
      // normal, Neustart über onend
    } else {
      this.failures += 1;
    }
  },

  _onEnd() {
    if (!this.active) return;
    if (this.failures > 6) {
      this._toast(this._tr({ de: '⚠️ Spracherkennung unterbrochen. Bitte neu einschalten.', en: '⚠️ Speech recognition interrupted. Please turn it on again.' }));
      this.stop(true);
      return;
    }
    clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      if (!this.active || !this.recognition) return;
      try { this.recognition.start(); } catch (e) { this.failures += 1; }
    }, 350);
  },

  _onResult(event) {
    if (this.muted) return;
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        const text = (res[0] && res[0].transcript) || '';
        this.handleUtterance(text);
      }
    }
  },

  handleUtterance(text) {
    const intent = parseVoiceIntent(text);
    switch (intent.type) {
      case 'none': return false;
      case 'stop': this.speak(this._tr({ de: 'Sprachsteuerung aus.', en: 'Voice control off.' })); this.stop(); return true;
      case 'help': return this.showHelp();
      case 'read': return this.readAloud();
      case 'whatNow':
        if (typeof window.openWhatNowModal === 'function') window.openWhatNowModal();
        setTimeout(() => this.readAloud(), 400);
        return true;
      case 'close':
        if (typeof window.closeAllPanelsAndModals === 'function') window.closeAllPanelsAndModals();
        return true;
      case 'addTask': return this.addItem('todo', intent.text);
      case 'addNote': return this.addItem('notes', intent.text);
      case 'complete': return this.completeTask(intent.text);
      case 'command': return this.runCommand(intent.text);
      default: return false;
    }
  },

  addItem(category, text) {
    if (!text) return false;
    const pretty = text.charAt(0).toUpperCase() + text.slice(1);
    try {
      if (typeof window.addTaskDirectly === 'function') {
        window.addTaskDirectly(category, pretty);
      } else if (typeof window.getCurrentWorkspaceItems === 'function') {
        const items = window.getCurrentWorkspaceItems();
        if (!items[category]) items[category] = [];
        items[category].unshift(category === 'notes' ? pretty : { task: pretty, done: false, date: new Date().toISOString() });
        if (typeof window.saveState === 'function') window.saveState();
        if (typeof window.renderApp === 'function') window.renderApp();
        else if (typeof window.renderBoard === 'function') window.renderBoard();
      } else {
        return false;
      }
    } catch (e) {
      return false;
    }
    this._toast(`✨ ${pretty}`);
    this.speak(this._tr({ de: 'Hinzugefügt.', en: 'Added.' }));
    return true;
  },

  completeTask(query) {
    const items = typeof window.getCurrentWorkspaceItems === 'function' ? window.getCurrentWorkspaceItems() : (window.state && window.state.items) || {};
    const hit = findVoiceTask(query, items);
    if (!hit || typeof window.handleCompleteTask !== 'function') {
      this._toast(this._tr({ de: `Keine passende Aufgabe zu „${query}“ gefunden.`, en: `No matching task for “${query}”.` }));
      this.speak(this._tr({ de: 'Das habe ich nicht gefunden.', en: 'I could not find that.' }));
      return false;
    }
    window.handleCompleteTask(hit.category, hit.index);
    this.speak(this._tr({ de: 'Erledigt.', en: 'Done.' }));
    return true;
  },

  runCommand(query) {
    const actions = typeof window.getCommandPaletteActions === 'function' ? window.getCommandPaletteActions() : [];
    const hit = findBestVoiceAction(query, actions);
    if (!hit) {
      this._toast(this._tr({ de: `Befehl nicht verstanden: „${query}“. Sage „Hilfe“.`, en: `Command not understood: “${query}”. Say “help”.` }));
      return false;
    }
    try { hit.action(); } catch (e) { return false; }
    this.speak(this._tr({ de: 'Okay.', en: 'Okay.' }));
    return true;
  },

  readAloud() {
    const box = document.getElementById('helper-pick-box');
    let text = box && box.offsetParent !== null ? box.innerText : '';
    if (!text || !text.trim()) {
      const modals = Array.from(document.querySelectorAll('[role="dialog"]:not(.hidden)'));
      const top = modals[modals.length - 1];
      text = top ? top.innerText : '';
    }
    text = (text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!text) {
      this.speak(this._tr({ de: 'Es gibt gerade nichts zum Vorlesen.', en: 'There is nothing to read right now.' }));
      return false;
    }
    this.speak(text);
    return true;
  },

  showHelp() {
    const msg = this._tr({
      de: 'Du kannst sagen: neue Aufgabe Wäsche waschen. Notiz Milch kaufen. Wäsche waschen erledigt. Was nun. Lies vor. Einkaufsliste öffnen. Timer starten. Schließen. Sprachsteuerung aus.',
      en: 'You can say: new task do laundry. Note buy milk. Do laundry done. What now. Read aloud. Open shopping list. Start timer. Close. Voice control off.'
    });
    this._toast('🎙️ ' + msg);
    this.speak(msg);
    return true;
  },

  mountButton() {
    if (typeof document === 'undefined' || document.getElementById('voice-control-btn') || !this.isSupported()) return;
    const btn = document.createElement('button');
    btn.id = 'voice-control-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Sprachsteuerung');
    btn.textContent = '🎙️';
    btn.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99990;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(20,20,30,.85);color:#fff;font-size:20px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);';
    btn.addEventListener('click', () => VoiceControl.toggle());
    document.body.appendChild(btn);
    const style = document.createElement('style');
    style.textContent = '#voice-control-btn.voice-control-active{background:#e11d48;animation:voicePulse 1.4s ease-in-out infinite}@keyframes voicePulse{0%,100%{box-shadow:0 0 0 0 rgba(225,29,72,.5)}50%{box-shadow:0 0 0 10px rgba(225,29,72,0)}}';
    document.head.appendChild(style);
    this.updateButton();
  }
};

if (typeof window !== 'undefined') {
  window.VoiceControl = VoiceControl;
  window.VoiceControlParser = VoiceControlParser;
  window.toggleVoiceControl = () => VoiceControl.toggle();
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v')) {
      e.preventDefault();
      VoiceControl.toggle();
    }
  });
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => VoiceControl.mountButton());
    if (document.readyState !== 'loading') VoiceControl.mountButton();
  }
}
if (typeof globalThis !== 'undefined') {
  globalThis.VoiceControl = VoiceControl;
  globalThis.VoiceControlParser = VoiceControlParser;
}
