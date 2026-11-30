/**
 * @file utils.js
 * @module Utils
 * @description
 * Zentrale Hilfs- und Sicherheitsfunktionen der Anwendung:
 * - XSS-Prävention (`escapeHtml`, `escapeAttr`, `sanitizeUrl`, `sanitizeIdentifier`)
 * - Lokalisierungs-Helfer (`t`, `tr`)
 * - Toast-Benachrichtigungen, Haptik-Feedback und Konfetti-Effekte
 */

// XSS-Schutz: Sichere HTML-Maskierung & URL-Sanitization für Benutzereingaben
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  if (typeof str !== 'string') str = String(str);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/`/g, '&#96;');
}

function sanitizeUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return fallback;
  if (/^(javascript|vbscript|data(?!:image\/(?:png|jpeg|jpg|gif|svg\+xml|webp);base64,)):/i.test(trimmed)) {
    return fallback;
  }
  if (/^(https?:\/\/|mailto:|tel:|\/|\.\/|#|data:image\/(?:png|jpeg|jpg|gif|svg\+xml|webp);base64,)/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function sanitizeIdentifier(id, fallbackPrefix = 'item') {
  if (id === null || id === undefined) return `${fallbackPrefix}_${Date.now()}`;
  const clean = String(id).replace(/[^a-zA-Z0-9_\-\:]/g, '_');
  return clean || `${fallbackPrefix}_${Date.now()}`;
}

function escapeAttr(str) {
  return escapeHtml(str);
}

/**
 * Sicheres HTML-Template: html`<b>${wert}</b>` maskiert jeden eingesetzten Wert
 * automatisch mit escapeHtml. Ergebnisse von html`` (und html.raw()) gelten als
 * bereits sicher und werden beim Verschachteln nicht doppelt maskiert.
 * Arrays werden elementweise eingesetzt, null/undefined/false ergeben ''.
 *
 * Wichtig: Werte NIE in Inline-Handler (onclick="...('${x}')") einsetzen –
 * dort hilft HTML-Maskierung nicht, weil der Browser die Entities vor dem
 * Ausführen zurückwandelt. Stattdessen data-Attribute + addEventListener nutzen.
 *
 * @returns {{__html: string, toString(): string}} Sicheres HTML (innerHTML-tauglich)
 */
const SAFE_HTML_MARK = Symbol.for('noodle.safeHtml');

function makeSafeHtml(str) {
  const s = String(str);
  return { [SAFE_HTML_MARK]: true, __html: s, toString: () => s, valueOf: () => s };
}

function isSafeHtml(value) {
  return !!(value && typeof value === 'object' && value[SAFE_HTML_MARK] === true);
}

function interpolateHtmlValue(value) {
  if (value === null || value === undefined || value === false) return '';
  if (isSafeHtml(value)) return value.__html;
  if (Array.isArray(value)) return value.map(interpolateHtmlValue).join('');
  return escapeHtml(value);
}

function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) {
    out += interpolateHtmlValue(values[i]) + strings[i + 1];
  }
  return makeSafeHtml(out);
}

/** Markiert vertrauenswürdiges, statisches Markup (z. B. Icons) als sicher. Nie für Benutzerdaten! */
html.raw = function rawHtml(str) {
  return makeSafeHtml(str === null || str === undefined ? '' : str);
};
html.isSafe = isSafeHtml;

/**
 * Validiert, ob ein Hostname oder eine URL zu einer erlaubten Domain gehört.
 * Verhindert unsichere Substring-Prüfungen wie includes('github.io').
 * @param {string} urlOrHost - URL oder Hostname
 * @param {string|string[]} allowedDomains - Erlaubte Domain(s)
 * @returns {boolean}
 */
function isAllowedDomain(urlOrHost, allowedDomains) {
  if (!urlOrHost || typeof urlOrHost !== 'string') return false;
  let hostname = urlOrHost.trim().toLowerCase();
  try {
    if (hostname.includes('://') || hostname.startsWith('//')) {
      const parsed = new URL(hostname.startsWith('//') ? 'https:' + hostname : hostname);
      hostname = parsed.hostname.toLowerCase();
    } else {
      hostname = hostname.split('/')[0].split(':')[0].split('?')[0].split('#')[0];
    }
  } catch (e) {
    return false;
  }

  if (!hostname) return false;

  const list = Array.isArray(allowedDomains) ? allowedDomains : [allowedDomains];
  return list.some(dom => {
    if (!dom || typeof dom !== 'string') return false;
    const cleanDom = dom.trim().toLowerCase().replace(/^\./, '');
    return hostname === cleanDom || hostname.endsWith('.' + cleanDom);
  });
}

/**
 * Prüft strikt, ob ein Hostname oder eine URL eine legitime GitHub Pages Domain ist.
 * Weist Angreifer-Domains wie evilgithub.io oder github.io.attacker.com strikt ab.
 * @param {string} urlOrHost
 * @returns {boolean}
 */
function isGithubPagesDomain(urlOrHost) {
  return isAllowedDomain(urlOrHost, 'github.io');
}

/**
 * Validiert, ob eine URL ein syntaktisch gültiges HTTP- oder HTTPS-Schema besitzt.
 * Verhindert bösartige Schemata wie javascript:, data:, vbscript: etc.
 * @param {string} url
 * @returns {boolean}
 */
function isValidHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
  window.escapeAttr = escapeAttr;
  window.html = html;
  window.sanitizeUrl = sanitizeUrl;
  window.sanitizeIdentifier = sanitizeIdentifier;
  window.isAllowedDomain = isAllowedDomain;
  window.isGithubPagesDomain = isGithubPagesDomain;
  window.isValidHttpUrl = isValidHttpUrl;
}
if (typeof globalThis !== 'undefined') {
  globalThis.escapeHtml = escapeHtml;
  globalThis.escapeAttr = escapeAttr;
  globalThis.html = html;
  globalThis.sanitizeUrl = sanitizeUrl;
  globalThis.sanitizeIdentifier = sanitizeIdentifier;
  globalThis.isAllowedDomain = isAllowedDomain;
  globalThis.isGithubPagesDomain = isGithubPagesDomain;
  globalThis.isValidHttpUrl = isValidHttpUrl;
}

// Zentraler Panel-Manager (für Dropdowns & Werkzeug-Panels)
const PanelManager = {
  panels: ['feedback', 'report', 'settings', 'soundscape', 'language', 'boost', 'music', 'theme', 'calendar-dropdown', 'inspiration', 'shopping', 'cooking', 'alarm', 'weather', 'news', 'pause-dropdown', 'collab-chat', 'labs-menu', 'humor-lab', 'social', 'header-tools'],
  open(name) {
    this.panels.forEach(p => {
      const el = document.getElementById(`panel-${p}`);
      if (el) {
        if (p === name) el.classList.remove('hidden');
        else el.classList.add('hidden');
      }
    });
    window.currentlyOpenPanel = name;
  },
  close(name) {
    const el = document.getElementById(`panel-${name}`);
    if (el) el.classList.add('hidden');
    if (window.currentlyOpenPanel === name) window.currentlyOpenPanel = null;
  },
  closeAll() {
    this.panels.forEach(p => {
      const el = document.getElementById(`panel-${p}`);
      if (el) el.classList.add('hidden');
    });
    window.currentlyOpenPanel = null;
  },
  toggle(name) {
    const el = document.getElementById(`panel-${name}`);
    if (!el) return;
    if (el.classList.contains('hidden')) this.open(name);
    else this.close(name);
  }
};
window.PanelManager = PanelManager;

function togglePanel(name, event) {
  if (typeof window.NoodleInteractionMode !== 'undefined' && window.NoodleInteractionMode.togglePanel) {
    return window.NoodleInteractionMode.togglePanel(name, event);
  }
  return PanelManager.toggle(name);
}
window.togglePanel = togglePanel;

// Zentraler Modal-Manager (für Dialoge & Overlays)
const ModalManager = {
  modals: [
    'modal-settings',
    'modal-learning-hub',
    'modal-report-dashboard',
    'modal-command-palette',
    'modal-keyboard-shortcuts',
    'modal-regulation',
    'modal-undo-history',
    'modal-template-builder',
    'modal-app-install',
    'modal-p2p-sync',
    'modal-postpone-termin',
    'supermarket-modal',
    'sample-manager-modal',
    'brainstorm-modal',
    'clarity-modal',
    'helper-whatnow-modal',
    'helper-sport-modal',
    'helper-break-modal',
    'helper-steps-modal',
    'helper-cleaning-modal',
    'helper-safespace-modal',
    'note-detail-modal',
    'text-import-modal',
    'report-export-modal',
    'privacy-legal-modal',
    'feierabend-celebration-modal',
    'feierabend-modal',
    'mobile-menu-drawer',
    'mobile-tools-sheet',
    'app-confirm-modal'
  ],
  register(id) {
    if (id && !this.modals.includes(id)) {
      this.modals.push(id);
    }
  },
  open(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  },
  close(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  },
  isOpen(id) {
    const el = document.getElementById(id);
    return el ? !el.classList.contains('hidden') : false;
  },
  closeAll() {
    this.modals.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    if (typeof ModalFocusManager !== 'undefined' && typeof ModalFocusManager.reset === 'function') {
      ModalFocusManager.reset();
    }
  }
};
window.ModalManager = ModalManager;
if (typeof globalThis !== 'undefined') {
  globalThis.ModalManager = ModalManager;
}

// ============================================================================
// MODAL FOCUS MANAGER (Tastaturfokus, Tab-Falle & Stack-Wiederherstellung)
// ============================================================================
const ModalFocusManager = {
  stack: [],

  isElementVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hasAttribute('disabled') || el.disabled) return false;
    if (el.hasAttribute('hidden')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;

    let curr = el;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      if (curr.classList && curr.classList.contains('hidden')) return false;
      if (curr.hasAttribute && curr.hasAttribute('hidden')) return false;
      if (curr.getAttribute && curr.getAttribute('aria-hidden') === 'true') return false;
      if (curr.style && (curr.style.display === 'none' || curr.style.visibility === 'hidden')) return false;
      curr = curr.parentElement;
    }
    return true;
  },

  getFocusableElements(container) {
    if (!container) return [];
    const selector = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex], [contenteditable="true"]';
    const nodes = Array.from(container.querySelectorAll(selector));
    return nodes.filter(el => {
      if (!this.isElementVisible(el)) return false;
      const tabIndex = el.getAttribute('tabindex');
      if (tabIndex !== null && parseInt(tabIndex, 10) < 0) return false;
      return true;
    });
  },

  hasActiveModal() {
    return this.stack.length > 0;
  },

  open(modalEl, preferredFocusEl = null, closeFn = null) {
    if (typeof modalEl === 'string') modalEl = document.getElementById(modalEl);
    if (!modalEl) return;

    // Originalen returnEl beibehalten, falls Modal bereits im Stack getrackt ist
    const existingIdx = this.stack.findIndex(e => e.modalEl === modalEl);
    let returnEl = document.activeElement;
    if (existingIdx !== -1) {
      returnEl = this.stack[existingIdx].returnEl;
      this.stack.splice(existingIdx, 1);
    } else if (modalEl.contains(returnEl)) {
      returnEl = document.body;
    }

    this.stack.push({
      modalEl,
      returnEl,
      closeFn: typeof closeFn === 'function' ? closeFn : null,
      preferredFocusEl: typeof preferredFocusEl === 'string' ? document.getElementById(preferredFocusEl) : preferredFocusEl
    });

    modalEl.classList.remove('hidden');

    const focusables = this.getFocusableElements(modalEl);
    let target = null;
    const pref = typeof preferredFocusEl === 'string' ? document.getElementById(preferredFocusEl) : preferredFocusEl;
    if (pref && this.isElementVisible(pref) && typeof pref.focus === 'function') {
      target = pref;
    } else if (focusables.length > 0) {
      target = focusables[0];
    }

    if (target && typeof target.focus === 'function') {
      try { target.focus(); } catch (err) {}
    } else {
      if (!modalEl.hasAttribute('tabindex')) modalEl.setAttribute('tabindex', '-1');
      try { modalEl.focus(); } catch (err) {}
    }
  },

  close(modalEl, options = {}) {
    if (typeof modalEl === 'string') modalEl = document.getElementById(modalEl);
    if (!modalEl) return;

    const idx = this.stack.findIndex(e => e.modalEl === modalEl);
    let entry = null;
    if (idx !== -1) {
      entry = this.stack[idx];
      this.stack.splice(idx, 1);
    }

    modalEl.classList.add('hidden');

    if (options.restoreFocus !== false && entry && entry.returnEl) {
      const returnEl = entry.returnEl;
      if (document.contains(returnEl) && this.isElementVisible(returnEl) && typeof returnEl.focus === 'function') {
        try { returnEl.focus(); } catch (err) {}
      }
    }
  },

  closeTop() {
    if (this.stack.length === 0) return false;
    const top = this.stack[this.stack.length - 1];
    if (typeof top.closeFn === 'function') {
      top.closeFn();
      if (this.stack.includes(top)) {
        this.close(top.modalEl);
      }
    } else {
      this.close(top.modalEl);
    }
    return true;
  },

  reset() {
    this.stack = [];
  },

  handleKeydown(e) {
    if (this.stack.length === 0) return;
    const top = this.stack[this.stack.length - 1];
    if (!top || !top.modalEl) return;

    if (e.key === 'Tab') {
      const focusables = this.getFocusableElements(top.modalEl);

      if (focusables.length === 0) {
        e.preventDefault();
        if (!top.modalEl.hasAttribute('tabindex')) top.modalEl.setAttribute('tabindex', '-1');
        try { top.modalEl.focus(); } catch (err) {}
        return;
      }

      if (focusables.length === 1) {
        e.preventDefault();
        try { focusables[0].focus(); } catch (err) {}
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!e.shiftKey) {
        if (active === last || !top.modalEl.contains(active)) {
          e.preventDefault();
          try { first.focus(); } catch (err) {}
        }
      } else {
        if (active === first || !top.modalEl.contains(active)) {
          e.preventDefault();
          try { last.focus(); } catch (err) {}
        }
      }
      return;
    }

    if (e.key === 'Escape' || e.code === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      if (typeof e.stopPropagation === 'function') e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      this.closeTop();
    }
  }
};

window.ModalFocusManager = ModalFocusManager;
if (typeof globalThis !== 'undefined') {
  globalThis.ModalFocusManager = ModalFocusManager;
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (ModalFocusManager && ModalFocusManager.hasActiveModal()) {
      ModalFocusManager.handleKeydown(e);
    }
  }, { capture: true });
}

// Wiederverwendbarer Bestätigungsdialog (Ersatz für natives confirm())
function showConfirmDialog(options = {}) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      return resolve(true);
    }

    let title = '';
    let message = '';
    let confirmText = (typeof tr === 'function' ? tr({ de: 'Bestätigen', en: 'Confirm', fr: 'Confirmer', it: 'Conferma', es: 'Confirmar', el: 'Επιβεβαίωση' }) : 'Bestätigen');
    let cancelText = (typeof tr === 'function' ? tr({ de: 'Abbrechen', en: 'Cancel', fr: 'Annuler', it: 'Annulla', es: 'Cancelar', el: 'Άκυro' }) : 'Abbrechen');
    let isDanger = true;
    let icon = 'alert-triangle';

    if (typeof options === 'string') {
      message = options;
      title = (typeof tr === 'function' ? tr({ de: 'Bist du sicher?', en: 'Are you sure?', fr: 'Êtes-vous sûr ?', it: 'Sei sicuro?', es: '¿Estás seguro?', el: 'Είσαι σίγουρος;' }) : 'Bist du sicher?');
    } else if (typeof options === 'object' && options !== null) {
      message = options.message || options.text || '';
      title = options.title || (typeof tr === 'function' ? tr({ de: 'Bist du sicher?', en: 'Are you sure?', fr: 'Êtes-vous sûr ?', it: 'Sei sicuro?', es: '¿Estás seguro?', el: 'Είσαι σίγουρος;' }) : 'Bist du sicher?');
      if (options.confirmText) confirmText = options.confirmText;
      if (options.cancelText) cancelText = options.cancelText;
      if (options.isDanger !== undefined) isDanger = options.isDanger;
      if (options.icon) icon = options.icon;
    }

    let modal = document.getElementById('app-confirm-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'app-confirm-modal';
      document.body.appendChild(modal);
    }

    modal.className = 'fixed inset-0 z-[200000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in';
    modal.innerHTML = `
      <div class="mobile-modal-card animate-spring-modal w-full max-w-sm bg-[#111116]/98 border border-white/15 p-5 sm:p-6 rounded-3xl shadow-2xl backdrop-blur-2xl text-white relative text-center flex flex-col items-center gap-4">
        <div class="w-12 h-12 rounded-2xl ${isDanger ? 'bg-rose-500/20 border border-rose-500/40 text-rose-400' : 'bg-purple-500/20 border border-purple-500/40 text-purple-300'} flex items-center justify-center shrink-0">
          <i data-lucide="${icon}" class="w-6 h-6"></i>
        </div>
        <div class="space-y-1.5 w-full">
          <h3 class="text-base font-bold font-display text-white leading-snug">${escapeHtml(title)}</h3>
          <p class="text-xs text-gray-300 leading-relaxed max-h-36 overflow-y-auto px-1">${escapeHtml(message)}</p>
        </div>
        <div class="grid grid-cols-2 gap-2.5 w-full pt-2">
          <button type="button" id="confirm-modal-cancel-btn" aria-label="${escapeHtml(cancelText)}" class="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 active:scale-95 text-gray-300 hover:text-white border border-white/10 text-xs font-bold transition cursor-pointer">
            ${escapeHtml(cancelText)}
          </button>
          <button type="button" id="confirm-modal-ok-btn" aria-label="${escapeHtml(confirmText)}" class="px-4 py-2.5 rounded-xl ${isDanger ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/40' : 'bg-[var(--accent)] hover:brightness-110 text-white shadow-lg shadow-purple-900/40'} active:scale-95 text-xs font-bold transition cursor-pointer">
            ${escapeHtml(confirmText)}
          </button>
        </div>
      </div>
    `;

    if (typeof doRenderLucideIcons === 'function') {
      doRenderLucideIcons();
    } else if (typeof lucide !== 'undefined' && lucide.createIcons) {
      try { lucide.createIcons(); } catch (e) {}
    }

    let settled = false;
    const cleanup = (result) => {
      if (settled) return;
      settled = true;
      if (typeof ModalFocusManager !== 'undefined') {
        ModalFocusManager.close(modal);
      } else {
        modal.classList.add('hidden');
      }
      document.removeEventListener('keydown', keyHandler);
      resolve(result);
    };

    const keyHandler = (e) => {
      if (e.key === 'Escape') {
        cleanup(false);
      } else if (e.key === 'Enter') {
        cleanup(true);
      }
    };

    document.addEventListener('keydown', keyHandler);

    const cancelBtn = modal.querySelector('#confirm-modal-cancel-btn');
    const okBtn = modal.querySelector('#confirm-modal-ok-btn');

    if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
    if (okBtn) okBtn.onclick = () => cleanup(true);
    modal.onclick = (e) => {
      if (e.target === modal) cleanup(false);
    };

    if (typeof ModalFocusManager !== 'undefined') {
      ModalFocusManager.open(modal, okBtn, () => cleanup(false));
    } else {
      modal.classList.remove('hidden');
      if (okBtn) okBtn.focus();
    }
  });
}
window.showConfirmDialog = showConfirmDialog;
window.confirmModal = showConfirmDialog;


// Globaler Escape-Key Handler (Capture- & Bubble-Phase)
if (typeof document !== 'undefined') {
  const handleGlobalEscape = (e) => {
    if (e.key === 'Escape' || e.code === 'Escape' || e.key === 'Esc') {
      try { document.activeElement?.blur?.(); } catch (err) {}
      if (typeof window !== 'undefined' && typeof window.closeAllPanelsAndModals === 'function') {
        window.closeAllPanelsAndModals();
      } else {
        if (typeof PanelManager !== 'undefined' && PanelManager.closeAll) PanelManager.closeAll();
        if (typeof ModalManager !== 'undefined' && ModalManager.closeAll) ModalManager.closeAll();
        if (typeof ModalFocusManager !== 'undefined' && ModalFocusManager.reset) ModalFocusManager.reset();
        document.querySelectorAll('.modal, [id$="-modal"], [id*="modal-"], .app-modal, .dock-popover-panel, [id^="panel-"], [id$="-dropdown"], [id*="-popover"], [id$="-popover"], [id*="dropdown-"], #task-context-dropdown, #header-sound-volume-popover, .context-menu, .noodle-window-box, .noodle-floating-tool-window').forEach(el => {
          if (isInnerPanelPart(el)) return;
          el.classList.add('hidden');
          el.style.removeProperty('display');
          el.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned', 'noodle-panel-fullscreen', 'noodle-panel-focused');
        });
        const wsEl = document.getElementById('dropdown-header-workspace');
        if (wsEl) wsEl.classList.add('hidden');
        const colsEl = document.getElementById('dropdown-manage-columns');
        if (colsEl) colsEl.classList.add('hidden');
      }
    }
  };
  document.addEventListener('keydown', handleGlobalEscape, true);
  document.addEventListener('keydown', handleGlobalEscape, false);
}

const _lucideSvgCache = new Map();

/**
 * Erkennt Teile INNERHALB eines Fensters, deren ID zufällig mit "panel-" beginnt
 * (z. B. #panel-health-content, #panel-news-ticker-dot). Solche Elemente dürfen
 * beim "Alles schließen" nicht ausgeblendet werden, sonst bleibt das Fenster beim
 * nächsten Öffnen leer. Echte Fenster, Dropdowns und Popover sind keine Innenteile.
 */
function isInnerPanelPart(el) {
  if (!el || !el.id || el.id.indexOf('panel-') !== 0) return false;
  if (el.matches && el.matches('.dock-popover-panel, .noodle-window-box, .noodle-floating-tool-window, [id$="-dropdown"], [id*="-popover"], [id*="dropdown-"], .context-menu, .task-options-menu, [data-task-menu], .popover')) return false;
  const parent = el.parentElement;
  return !!(parent && parent.closest && parent.closest('[id^="panel-"], .dock-popover-panel'));
}
if (typeof window !== 'undefined') window.isInnerPanelPart = isInnerPanelPart;
if (typeof globalThis !== 'undefined') globalThis.isInnerPanelPart = isInnerPanelPart;

function getLucideSvg(name, classNames = '', extraAttrs = '') {
  if (!name) return '';
  if (name === 'sparkles' || name === 'star' || name === 'star-half' || name === 'asterisk') {
    name = 'lightbulb';
  }
  const cacheKey = `${name}:::${classNames}:::${extraAttrs}`;
  if (_lucideSvgCache.has(cacheKey)) return _lucideSvgCache.get(cacheKey);

  if (typeof lucide !== 'undefined' && lucide.icons && lucide.icons[name]) {
    try {
      const svg = lucide.icons[name].toSvg({ class: classNames });
      if (extraAttrs) {
        const modified = svg.replace('<svg ', `<svg ${extraAttrs} `);
        _lucideSvgCache.set(cacheKey, modified);
        return modified;
      }
      _lucideSvgCache.set(cacheKey, svg);
      return svg;
    } catch (e) {}
  }
  return `<i data-lucide="${escapeHtml(name)}" class="${escapeHtml(classNames)}" ${extraAttrs}></i>`;
}

let lucideBatchScheduled = false;
const pendingLucideRoots = new Set();

function doRenderLucideIcons(root = null) {
  const targetRoot = (root && root.querySelectorAll) ? root : (typeof document !== 'undefined' ? document : null);
  if (!targetRoot) return;

  if (typeof lucide === 'undefined' || !lucide.createIcons) {
    if (typeof window !== 'undefined') {
      [50, 150, 350].forEach(delay => {
        setTimeout(() => {
          if (typeof lucide !== 'undefined' && lucide.createIcons) {
            try {
              if (targetRoot !== document) {
                const nodes = targetRoot.querySelectorAll('[data-lucide]');
                nodes.forEach(n => {
                  const iconAttr = n.getAttribute('data-lucide');
                  if (iconAttr === 'sparkles' || iconAttr === 'star' || iconAttr === 'star-half' || iconAttr === 'asterisk') {
                    n.setAttribute('data-lucide', 'lightbulb');
                  }
                });
                if (nodes.length > 0) lucide.createIcons({ root: targetRoot });
              } else {
                document.querySelectorAll('[data-lucide]').forEach(n => {
                  const iconAttr = n.getAttribute('data-lucide');
                  if (iconAttr === 'sparkles' || iconAttr === 'star' || iconAttr === 'star-half' || iconAttr === 'asterisk') {
                    n.setAttribute('data-lucide', 'lightbulb');
                  }
                });
                lucide.createIcons();
              }
            } catch(e) {}
          }
        }, delay);
      });
    }
    return;
  }
  try {
    const iconNodes = targetRoot.querySelectorAll('[data-lucide]');
    if (iconNodes.length === 0) return; // Sofortiger Return ohne teure DOM-Arbeit
    
    let needsFullLucide = false;
    iconNodes.forEach(node => {
      let name = node.getAttribute('data-lucide');
      if (!name) return;
      if (name === 'sparkles' || name === 'star' || name === 'star-half' || name === 'asterisk') {
        name = 'lightbulb';
        node.setAttribute('data-lucide', 'lightbulb');
      }
      if (typeof lucide !== 'undefined' && lucide.icons && lucide.icons[name]) {
        try {
          const svgStr = getLucideSvg(name, node.className || '');
          if (svgStr && svgStr.startsWith('<svg')) {
            node.outerHTML = svgStr;
            return;
          }
        } catch(err) {}
      }
      needsFullLucide = true;
    });

    if (needsFullLucide) {
      if (targetRoot !== document) {
        lucide.createIcons({ root: targetRoot });
      } else {
        lucide.createIcons();
      }
    }
  } catch (e) {
    console.warn('[Lucide] Batch createIcons notice:', e);
  }
}

function renderLucideIcons(immediate = false, root = null) {
  if (root) pendingLucideRoots.add(root);
  if (immediate) {
    if (pendingLucideRoots.size > 0) {
      pendingLucideRoots.forEach(r => doRenderLucideIcons(r));
      pendingLucideRoots.clear();
    } else {
      doRenderLucideIcons(root || (typeof document !== 'undefined' ? document : null));
    }
    return;
  }
  if (lucideBatchScheduled) return;
  lucideBatchScheduled = true;
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(() => {
      lucideBatchScheduled = false;
      if (pendingLucideRoots.size > 0) {
        pendingLucideRoots.forEach(r => doRenderLucideIcons(r));
        pendingLucideRoots.clear();
      } else {
        doRenderLucideIcons(document);
      }
    });
  } else {
    setTimeout(() => {
      lucideBatchScheduled = false;
      if (pendingLucideRoots.size > 0) {
        pendingLucideRoots.forEach(r => doRenderLucideIcons(r));
        pendingLucideRoots.clear();
      } else {
        doRenderLucideIcons(document);
      }
    }, 0);
  }
}
window.renderLucideIcons = renderLucideIcons;
window.getLucideSvg = getLucideSvg;
if (typeof globalThis !== 'undefined') {
  globalThis.renderLucideIcons = renderLucideIcons;
  globalThis.getLucideSvg = getLucideSvg;
}

// Shuffler-Pools zur vollständigen Absicherung gegen Wiederholungen
let praisePool = [];
let soundPool = [];
let animationPool = [];

// Abgestuftes Lob-System (Skaliert mit dem Fortschritt des Tages)
// Merkt sich den zuletzt gezeigten Lob-Spruch, damit er nicht sofort wiederholt wird
let lastPraiseMsg = null;

function getNextFromPool(poolArray, limit) {
  if (poolArray.length === 0) {
    for (let i = 0; i < limit; i++) poolArray.push(i);
    for (let i = poolArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [poolArray[i], poolArray[j]] = [poolArray[j], poolArray[i]];
    }
  }
  return poolArray.pop();
}

let _toastHideTimer = null;
function showToast(msg, options = {}) {
  const overlay = document.getElementById('toast-overlay');
  const card = document.getElementById('toast-card');
  if (!card || !overlay) return;
  
  clearTimeout(_toastHideTimer);
  
  if (options && options.undo) {
    const undoText = (typeof tr === 'function') 
      ? tr({ de: 'Rückgängig', en: 'Undo', fr: 'Annuler', it: 'Annulla', es: 'Deshacer', el: 'Αναίρεση' })
      : 'Rückgängig';
    const safeMsg = escapeHtml(msg);
    const safeUndo = escapeHtml(undoText);
    card.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <span>${safeMsg}</span>
        <button id="toast-undo-btn" class="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1 border border-white/25 shadow-sm shrink-0">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
          <span>${safeUndo}</span>
        </button>
      </div>
    `;
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      try { lucide.createIcons({ root: card }); } catch(e){}
    }
    const undoBtn = card.querySelector('#toast-undo-btn');
    if (undoBtn) {
      undoBtn.onclick = (e) => {
        e.stopPropagation();
        overlay.classList.add('hidden');
        if (typeof undoLastAction === 'function') undoLastAction();
        else if (typeof handleUndo === 'function') handleUndo();
      };
    }
    overlay.classList.remove('hidden');
    _toastHideTimer = setTimeout(() => overlay.classList.add('hidden'), options.duration || 5000);
  } else {
    card.innerText = msg;
    overlay.classList.remove('hidden');
    _toastHideTimer = setTimeout(() => overlay.classList.add('hidden'), options.duration || 2200);
  }
}
if (typeof window !== 'undefined') window.showToast = showToast;
if (typeof globalThis !== 'undefined') globalThis.showToast = showToast;

// Integrierte performante Canvas-Celebration-Engine mit 5 wechselnden Partikel-Effekten
let celebrationParticleIndex = 0;

function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
  let rot = Math.PI / 2 * 3;
  let x = cx;
  let y = cy;
  let step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;
    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fill();
}

let activeCelebrationParticles = [];
let celebrationAnimFrameId = null;

function triggerCelebrationParticles(customX, customY) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  const effectType = celebrationParticleIndex % 5;
  celebrationParticleIndex++;

  const startX = (typeof customX === 'number' && customX > 0) ? customX : canvas.width / 2;
  const startY = (typeof customY === 'number' && customY > 0) ? customY : (effectType === 3 ? canvas.height * 0.85 : canvas.height * 0.45);

  const particleCount = effectType === 3 ? 35 : 65; // Optimized count for 60-120fps

  const colorPalettes = {
    0: ['#8b5cf6', '#89cff0', '#10b981', '#ec4899', '#f59e0b', '#fb7185', '#facc15'],
    1: ['#f472b6', '#fbcfe8', '#fb7185', '#fda4af', '#f43f5e', '#fff1f2', '#e879f9'],
    2: ['#facc15', '#fde047', '#fef08a', '#fbbf24', '#f59e0b', '#ffffff', '#e2e8f0'],
    3: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'],
    4: ['#89cff0', '#818cf8', '#c084fc', '#f472b6', '#67e8f9', '#a7f3d0', '#fde047']
  };
  const colors = colorPalettes[effectType];

  for (let i = 0; i < particleCount; i++) {
    let vx = (Math.random() - 0.5) * (effectType === 3 ? 10 : 22);
    let vy = effectType === 3 
      ? -(Math.random() * 8 + 6)
      : ((Math.random() - 0.5) * 20 - 10);

    activeCelebrationParticles.push({
      x: startX + (Math.random() - 0.5) * 60,
      y: startY + (Math.random() - 0.5) * 40,
      vx: vx,
      vy: vy,
      gravity: effectType === 3 ? -0.06 : (effectType === 1 ? 0.22 : 0.42),
      friction: effectType === 3 ? 0.99 : 0.975,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: effectType === 3 ? Math.random() * 12 + 14 : (effectType === 1 ? Math.random() * 8 + 6 : Math.random() * 8 + 4),
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * (effectType === 3 ? 2 : 10),
      opacity: 1,
      sway: Math.random() * 10,
      swaySpeed: Math.random() * 0.08 + 0.03,
      effectType: effectType
    });
  }

  // Cap total concurrent particles to prevent lag
  if (activeCelebrationParticles.length > 200) {
    activeCelebrationParticles = activeCelebrationParticles.slice(-150);
  }

  if (!celebrationAnimFrameId) {
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const remaining = [];

      for (let i = 0; i < activeCelebrationParticles.length; i++) {
        const p = activeCelebrationParticles[i];
        if (p.opacity > 0 && p.y > -80 && p.y < canvas.height + 80) {
          p.sway += p.swaySpeed;
          p.x += p.vx + Math.sin(p.sway) * (p.effectType === 1 ? 1.5 : 0.6);
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= p.friction;
          p.opacity -= (p.effectType === 3 ? 0.007 : 0.012);
          p.rotation += p.rotationSpeed;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.globalAlpha = Math.max(0, p.opacity);

          if (p.effectType === 0) {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          } else if (p.effectType === 1) {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.bezierCurveTo(p.size * 0.8, -p.size * 0.5, p.size * 0.8, p.size * 0.5, 0, p.size);
            ctx.bezierCurveTo(-p.size * 0.8, p.size * 0.5, -p.size * 0.8, -p.size * 0.5, 0, -p.size);
            ctx.fill();
          } else if (p.effectType === 2) {
            ctx.fillStyle = p.color;
            drawStar(ctx, 0, 0, 5, p.size, p.size * 0.5);
          } else if (p.effectType === 3) {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.75, p.size, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, p.size);
            ctx.lineTo(Math.sin(p.sway) * 4, p.size + 14);
            ctx.stroke();
          } else if (p.effectType === 4) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.5;
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
          remaining.push(p);
        }
      }

      activeCelebrationParticles = remaining;

      if (activeCelebrationParticles.length > 0) {
        celebrationAnimFrameId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        celebrationAnimFrameId = null;
      }
    }
    celebrationAnimFrameId = requestAnimationFrame(animate);
  }
}

// ===== NOODLE MODERN CALM & LUXURY ANIMATION ENGINE =====
let _lastNoodleAnim = '';
let _noodleIsAnimating = false;

// 4 hochwertige, abwechselnde Logo-Animationsmodi (Langsam, edel & abwechslungsreich)
const NOODLE_LOGO_MODES = [
  { id: 'anim-mode-aurora', name: 'Cosmic Aurora Flow', desc: 'Sanftes Nordlicht & Eisblau-Violett Schwebe-Aura' },
  { id: 'anim-mode-prism', name: 'Prismatic Diamond Sheen', desc: 'Kristall-Reflexion, Champagnergold & 3D-Prisma' },
  { id: 'anim-mode-velvet', name: 'Living Clay Velvet', desc: 'Organische Knete-Welle, Sunset-Peach & Kamin-Glow' },
  { id: 'anim-mode-studio', name: 'HiFi Studio Desk Pulse', desc: 'Cyber-Emerald, Laser-Lichtstrahl & Studio-Mastering' }
];
let _currentLogoModeIdx = 0;
let _logoCycleTimer = null;

function setLogoAnimationMode(modeIndexOrName) {
  if (typeof document === 'undefined') return;
  const container = document.querySelector('.flow-logo-container');
  if (!container) return;

  let nextIdx = 0;
  if (typeof modeIndexOrName === 'number') {
    nextIdx = (modeIndexOrName + NOODLE_LOGO_MODES.length) % NOODLE_LOGO_MODES.length;
  } else if (typeof modeIndexOrName === 'string') {
    const found = NOODLE_LOGO_MODES.findIndex(m => m.id === modeIndexOrName || m.id.includes(modeIndexOrName));
    nextIdx = found >= 0 ? found : 0;
  }
  _currentLogoModeIdx = nextIdx;
  
  // Alle vorherigen Modus-Klassen entfernen
  NOODLE_LOGO_MODES.forEach(m => container.classList.remove(m.id));
  
  // Neuen Modus setzen
  const targetMode = NOODLE_LOGO_MODES[_currentLogoModeIdx];
  container.classList.add(targetMode.id);
  container.setAttribute('data-logo-mode', targetMode.id);
  container.setAttribute('title', 'Noodle Tools & Suite');
  container.setAttribute('data-noodle-tooltip', 'Noodle Tools & Suite');

  // Tab-Favicon synchron mitbewegen
  if (typeof animateFavicon === 'function') {
    animateFavicon('breathe');
  }
}
window.setLogoAnimationMode = setLogoAnimationMode;

function cycleNextLogoMode(event) {
  if (event && typeof event.stopPropagation === 'function') {
    event.stopPropagation();
    const container = document.querySelector('.flow-logo-container');
    if (container) {
      container.classList.add('scale-95');
      setTimeout(() => container.classList.remove('scale-95'), 180);
    }
  }
  setLogoAnimationMode(_currentLogoModeIdx + 1);
}
window.cycleNextLogoMode = cycleNextLogoMode;

function animateNoodleLogo(type = 'random') {
  if (typeof document === 'undefined') return;
  const logo = document.getElementById('header-noodle-logo');
  const container = document.querySelector('.flow-logo-container');
  if (!logo) return;

  // Modus-Wechsel bei speziellem Aufruf oder Favicon-Trigger
  if (type === 'next' || type === 'cycle') {
    cycleNextLogoMode();
    return;
  }
  
  // Bei direktem Typen ggf. Modus wechseln
  if (type === 'aurora') setLogoAnimationMode(0);
  else if (type === 'shimmer' || type === 'prism') setLogoAnimationMode(1);
  else if (type === 'breathe' || type === 'velvet') setLogoAnimationMode(2);
  else if (type === 'float' || type === 'studio') setLogoAnimationMode(3);

  const allAnimClasses = [
    'noodle-anim-float',
    'noodle-anim-breathe',
    'noodle-anim-shimmer',
    'noodle-anim-aurora',
    'noodle-anim-celebrate',
    'noodle-anim-wobble',
    'noodle-anim-spin',
    'noodle-anim-dance',
    'noodle-anim-wave',
    'noodle-anim-bounce',
    'noodle-anim-sway',
    'noodle-anim-flip3d'
  ];
  
  allAnimClasses.forEach(cls => logo.classList.remove(cls));
  
  const availableMoves = ['float', 'breathe', 'shimmer', 'aurora'];
  let chosenMove = type;
  
  if (!chosenMove || chosenMove === 'random') {
    const filtered = availableMoves.filter(m => m !== _lastNoodleAnim);
    chosenMove = filtered[Math.floor(Math.random() * filtered.length)] || 'float';
  }
  
  _lastNoodleAnim = chosenMove;
  _noodleIsAnimating = true;
  
  const classMap = {
    float: 'noodle-anim-float',
    breathe: 'noodle-anim-breathe',
    shimmer: 'noodle-anim-shimmer',
    aurora: 'noodle-anim-aurora',
    celebrate: 'noodle-anim-celebrate',
    wobble: 'noodle-anim-breathe',
    dance: 'noodle-anim-breathe',
    sway: 'noodle-anim-breathe',
    spin: 'noodle-anim-shimmer',
    flip3d: 'noodle-anim-shimmer',
    wave: 'noodle-anim-float',
    bounce: 'noodle-anim-float'
  };
  
  const targetClass = classMap[chosenMove] || 'noodle-anim-float';
  
  void logo.offsetWidth;
  logo.classList.add(targetClass);
  
  setTimeout(() => {
    logo.classList.remove(targetClass);
    _noodleIsAnimating = false;
  }, 3000);

  // Tab-Favicon synchron sanft animieren
  if (typeof animateFavicon === 'function') {
    animateFavicon('breathe');
  }
}
window.animateNoodleLogo = animateNoodleLogo;

// ===== DYNAMIC TAB FAVICON ANIMATOR =====
let _faviconCanvas = null;
let _faviconCtx = null;
let _faviconLink = null;
let _isFaviconAnimating = false;

let _noodleLogoImg = null;
function getCachedNoodleLogoImg() {
  if (!_noodleLogoImg && typeof Image !== 'undefined') {
    _noodleLogoImg = new Image();
    _noodleLogoImg.src = 'favicon.png';
  }
  return _noodleLogoImg;
}

function drawClayNoodleFavicon(ctx, offsetY = 0, scale = 1, rotation = 0) {
  ctx.clearRect(0, 0, 32, 32);
  ctx.save();
  ctx.translate(16, 16 + offsetY);
  if (rotation) ctx.rotate(rotation);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.translate(-16, -16);
  
  // Draw official 3D clay 'n' glyph image
  const img = getCachedNoodleLogoImg();
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, 0, 0, 32, 32);
  }
  
  ctx.restore();
}

function animateFavicon(move = 'bounce') {
  if (typeof document === 'undefined') return;
  if (!_faviconLink) _faviconLink = document.querySelector("link[rel*='icon']");
  if (!_faviconCanvas) {
    _faviconCanvas = document.createElement('canvas');
    _faviconCanvas.width = 32;
    if (_faviconCanvas && typeof _faviconCanvas.getContext === 'function') {
      _faviconCtx = _faviconCanvas.getContext('2d');
    }
  }
  if (!_faviconCtx || _isFaviconAnimating) return;
  _isFaviconAnimating = true;

  let frame = 0;
  const totalFrames = 10;
  const interval = setInterval(() => {
    frame++;
    const progress = frame / totalFrames;
    let offsetY = 0;
    let scale = 1;
    let rot = 0;

    if (move === 'bounce') {
      offsetY = -Math.sin(progress * Math.PI) * 3;
      scale = 1 + Math.sin(progress * Math.PI) * 0.12;
    } else if (move === 'spin') {
      rot = progress * Math.PI * 2;
    } else {
      offsetY = Math.sin(progress * Math.PI * 2) * 2;
    }

    drawClayNoodleFavicon(_faviconCtx, offsetY, scale, rot);
    if (_faviconLink) {
      try {
        _faviconLink.href = _faviconCanvas.toDataURL('image/png');
      } catch (e) {
        // Tainted canvas on file:/// scheme is ignored safely
      }
    }

    if (frame >= totalFrames) {
      clearInterval(interval);
      _isFaviconAnimating = false;
      drawClayNoodleFavicon(_faviconCtx, 0, 1, 0);
      if (_faviconLink) {
        try {
          _faviconLink.href = _faviconCanvas.toDataURL('image/png');
        } catch (e) {
          // Tainted canvas on file:/// scheme is ignored safely
        }
      }
    }
  }, 45);
}
window.animateFavicon = animateFavicon;

function initNoodlePlayfulEngine() {
  if (typeof window === 'undefined' || window._noodlePlayfulEngineInitialized) return;
  window._noodlePlayfulEngineInitialized = true;

  // Initialer Modus 0 (Cosmic Aurora Flow)
  setLogoAnimationMode(0);

  // Kontinuierlicher, langsamer & eleganter Modus-Wechsel alle 14 Sekunden
  function scheduleNextModeCycle() {
    if (_logoCycleTimer) clearTimeout(_logoCycleTimer);
    const delay = 14000;
    _logoCycleTimer = setTimeout(() => {
      if (!document.hidden && !_noodleIsAnimating) {
        cycleNextLogoMode();
      }
      scheduleNextModeCycle();
    }, delay);
  }

  scheduleNextModeCycle();

  // Hover-Effekt: startet einen sanften, edlen Shimmer
  const container = document.querySelector('.flow-logo-container');
  if (container) {
    container.addEventListener('mouseenter', () => {
      if (!_noodleIsAnimating) {
        animateNoodleLogo('shimmer');
      }
    });
  }
}
window.initNoodlePlayfulEngine = initNoodlePlayfulEngine;

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNoodlePlayfulEngine);
  } else {
    initNoodlePlayfulEngine();
  }
}

function triggerConfetti(x, y) {
  triggerCelebrationParticles(x, y);
  try {
    animateNoodleLogo('celebrate');
  } catch(e) {}
}
window.triggerCelebrationParticles = triggerCelebrationParticles;
window.triggerConfetti = triggerConfetti;


function showPraise() {
  const lang = typeof currentLang !== 'undefined' ? currentLang : 'de';
  const todayISO = new Date().toISOString().split('T')[0];
  
  // Zähle die heute erledigten Aufgaben
  const doneItems = (typeof state !== 'undefined' && state && state.done) ? state.done : ((typeof window !== 'undefined' && window.state && window.state.done) ? window.state.done : []);
  const completedToday = doneItems.filter(item => item.date === todayISO).length;
  
  // Bestimme die passende Stufe des Lobes
  let activeTier = 'tier1';
  if (completedToday >= 9) {
    activeTier = 'tier4';
  } else if (completedToday >= 5) {
    activeTier = 'tier3';
  } else if (completedToday >= 2) {
    activeTier = 'tier2';
  }
  
  const list = (TIERED_PRAISES[lang] || TIERED_PRAISES['de'])[activeTier];
  if (!list || list.length === 0) return;
  
  // Hole einen zufälligen Spruch aus der gewählten Stufe, ohne den zuletzt gezeigten sofort zu wiederholen
  let praiseIdx = Math.floor(Math.random() * list.length);
  if (list.length > 1) {
    while (list[praiseIdx] === lastPraiseMsg) {
      praiseIdx = Math.floor(Math.random() * list.length);
    }
  }
  const msg = list[praiseIdx];
  lastPraiseMsg = msg;

  const overlay = document.getElementById('praise-overlay');
  const card = document.getElementById('praise-card');
  if (card && overlay) {
    card.innerText = msg;
    overlay.classList.remove('hidden');
    card.style.animation = 'fadeIn 0.2s ease-out forwards';
    if (window._praiseTimeout) clearTimeout(window._praiseTimeout);
    window._praiseTimeout = setTimeout(() => overlay.classList.add('hidden'), 1600); 
  }
  // Sprachausgabe (speakWithProfile) dauerhaft entfernt für ruhige Produktivität
}

// Haptisches Feedback für Touch- & Mobilgeräte
function triggerHapticFeedback(type = 'light') {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    if (type === 'light') {
      navigator.vibrate(8);
    } else if (type === 'medium') {
      navigator.vibrate(15);
    } else if (type === 'success') {
      navigator.vibrate([10, 30, 15]);
    } else if (type === 'warning') {
      navigator.vibrate([20, 40, 20]);
    } else if (Array.isArray(type) || typeof type === 'number') {
      navigator.vibrate(type);
    }
  } catch (e) {}
}
window.triggerHapticFeedback = triggerHapticFeedback;

function triggerPraise() {
  triggerHapticFeedback('success');
  const soundPool = getStoragePool('flow_sound_pool', 12);
  const animationPool = getStoragePool('flow_animation_pool', 10);

  const soundIdx = getNextFromPool(soundPool, 12);
  playProceduralSound(soundIdx);

  const animIdx = getNextFromPool(animationPool, 10);
  triggerPraiseAnimation(animIdx);
}

let lastProceduralSoundIndex = -1;

// Erzeugt 12 mathematisch unterschiedliche Belohnungsklänge über die Web Audio API (wechselt zufällig)
function playProceduralSound(idx = null) {
  try {
    if (typeof initAudioContext === 'function') {
      initAudioContext();
    } else if (typeof window !== 'undefined' && typeof window.initAudioContext === 'function') {
      window.initAudioContext();
    }
    const ctx = (typeof audioCtx !== 'undefined' && audioCtx) || (typeof window !== 'undefined' ? window.audioCtx : null);
    if (!ctx) return;
    if (typeof isPlayerMuted !== 'undefined' && isPlayerMuted) return;
    const now = ctx.currentTime;

    // Wenn kein Index übergeben oder 'random', wechsle zufällig ohne direkte Wiederholung
    if (idx === null || idx === undefined || idx === 'random') {
      do {
        idx = Math.floor(Math.random() * 12);
      } while (idx === lastProceduralSoundIndex && 12 > 1);
    }
    lastProceduralSoundIndex = idx;

    const playNode = (freq, type, duration, delay = 0, vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      
      gainNode.gain.setValueAtTime(0, now + delay);
      gainNode.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      
      osc.connect(gainNode);
      const dest = typeof getMasterAudioDestination === 'function' ? getMasterAudioDestination() : ctx.destination;
      if (dest) gainNode.connect(dest);
      
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.1);
      if (typeof activeNodes !== 'undefined') activeNodes.push(osc);
    };

    switch (idx) {
      case 0: // 1. Ascending Major Arpeggio (C4 -> E4 -> G4 -> C5)
        playNode(261.63, 'sine', 0.6, 0);
        playNode(329.63, 'sine', 0.6, 0.07);
        playNode(392.00, 'sine', 0.6, 0.14);
        playNode(523.25, 'sine', 1.0, 0.21, 0.1);
        break;
      case 1: // 2. Kristallklare Resonanzglocke
        playNode(880, 'sine', 1.6, 0, 0.12);
        playNode(1320, 'sine', 0.9, 0.02, 0.04);
        break;
      case 2: // 3. Fanfare (Dreiklang-Swell)
        playNode(329.63, 'triangle', 1.2, 0, 0.06); 
        playNode(392.00, 'triangle', 1.2, 0, 0.06); 
        playNode(523.25, 'triangle', 1.2, 0, 0.06); 
        break;
      case 3: // 4. Bubbly Liquid POPs
        playNode(550, 'sine', 0.12, 0);
        playNode(780, 'sine', 0.10, 0.05);
        playNode(1050, 'sine', 0.08, 0.10);
        break;
      case 4: // 5. Cosmic Shimmer Sweep
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.7);
        
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.exponentialRampToValueAtTime(1600, now + 0.7);
        filter.Q.setValueAtTime(6, now);
        
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.8);
        break;
      case 5: // 6. Jazz Major 7th Warm Swell
        playNode(196.00, 'sine', 1.8, 0, 0.1); 
        playNode(246.94, 'sine', 1.8, 0.04, 0.08); 
        playNode(293.66, 'sine', 1.8, 0.08, 0.06); 
        playNode(370.00, 'sine', 1.8, 0.12, 0.05); 
        break;
      case 6: // 7. Retro 8-bit Coin Up
        playNode(523.25, 'square', 0.08, 0, 0.04);
        playNode(1046.50, 'square', 0.35, 0.06, 0.04);
        break;
      case 7: // 8. Zen Wind Chimes
        playNode(1150, 'sine', 1.5, 0, 0.05);
        playNode(1350, 'sine', 1.3, 0.15, 0.04);
        playNode(1550, 'sine', 1.1, 0.3, 0.04);
        break;
      case 8: // 9. Bass Thump & Echo
        playNode(65.41, 'sine', 0.5, 0, 0.22); 
        playNode(130.81, 'sine', 0.8, 0.10, 0.08); 
        break;
      case 9: // 10. Harfen-Glissando (Fairy Harp)
        const harpScale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
        harpScale.forEach((f, i) => {
          playNode(f, 'sine', 0.5, i * 0.04, 0.05);
        });
        break;
      case 10: // 11. Spring Jump Bounce (Boing-Modulator)
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(140, now);
        bOsc.frequency.linearRampToValueAtTime(420, now + 0.28);
        bOsc.frequency.linearRampToValueAtTime(95, now + 0.55);
        
        bGain.gain.setValueAtTime(0.1, now);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        
        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.6);
        break;
      case 11: // 12. Tribal Woodblock Sequence
        playNode(440, 'triangle', 0.06, 0, 0.12);
        playNode(554, 'triangle', 0.06, 0.07, 0.10);
        playNode(659, 'triangle', 0.06, 0.14, 0.08);
        playNode(880, 'triangle', 0.10, 0.21, 0.12);
        break;
    }
  } catch (e) {
    console.error("Fehler beim prozeduralen Sound:", e);
  }
}
window.playProceduralSound = playProceduralSound;
if (typeof globalThis !== 'undefined') globalThis.playProceduralSound = playProceduralSound;


// Interaktiver Logo-Klick-Effekt mit Wellen-Ausbreitung und Sound
function triggerLogoReloadFlow(element) {
  if (!element) {
    location.reload();
    return;
  }
  
  // 1. Visuelle Klick-Animation auf dem Logo auslösen
  element.classList.add('logo-clicked-flow');
  try { animateNoodleLogo('spin'); } catch(e) {}

  // 2. Bubbly Liquid Sound abspielen
  try {
    playProceduralSound(3);
  } catch (e) {}

  // 3. Vollbild-Wellen-Ripple erzeugen
  const ripple = document.createElement('div');
  const rect = element.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;

  ripple.style.position = 'fixed';
  ripple.style.left = `${x - 50}px`;
  ripple.style.top = `${y - 50}px`;
  ripple.style.width = '100px';
  ripple.style.height = '100px';
  ripple.style.borderRadius = '50%';
  ripple.style.pointerEvents = 'none';
  ripple.style.zIndex = '999999';
  ripple.style.background = 'radial-gradient(circle, rgba(6,182,212,0.4) 0%, rgba(20,184,166,0.2) 50%, rgba(16,185,129,0) 80%)';
  ripple.style.transform = 'scale(0)';
  ripple.style.transition = 'transform 0.75s cubic-bezier(0.1, 0.8, 0.3, 1), opacity 0.75s ease-out';
  ripple.style.opacity = '1';

  document.body.appendChild(ripple);

  requestAnimationFrame(() => {
    ripple.style.transform = 'scale(45)';
    ripple.style.opacity = '0';
  });

  // 4. Nach Abschluss der Animation Seite neu laden
  setTimeout(() => {
    location.reload();
  }, 680);
}


// ==========================================
// INTERAKTIVES PAUSEN- & TIMER-MODAL SYSTEM
// ==========================================

const BREAK_CONFIGS = {
  breath: {
    title: 'Atemtakt-Übung',
    subtitle: '4-4-4 Atmen zur Tiefenentspannung',
    desc: 'Atme 4 Sekunden tief ein, halte 4 Sekunden inne, und atme 4 Sekunden sanft aus. Finde deine innere Ruhe.',
    duration: 120,
    icon: 'wind'
  },
  box: {
    title: 'Box-Breathing (Atembox)',
    subtitle: 'Strukturierte Vierfach-Atmung',
    desc: 'Bewährte Methode von Profis und Astronauten: Einatmen, Halten, Ausatmen, Halten – jeweils im 4-Sekunden-Takt.',
    duration: 180,
    icon: 'box'
  },
  anchor: {
    title: 'Erdungs-Anker',
    subtitle: '5-4-3-2-1 Achtsamkeits-Übung',
    desc: 'Nimm bewusst deine Umgebung wahr: 5 Dinge sehen, 4 spüren, 3 hören, 2 riechen, 1 schmecken.',
    duration: 180,
    icon: 'anchor'
  },
  eyes: {
    title: 'Augen-Entspannung (Palming)',
    subtitle: 'Wärme für gestresste Bildschirm-Augen',
    desc: 'Reibe deine Hände aneinander, bis sie warm sind, und lege sie sanft und ohne Druck auf deine geschlossenen Augen.',
    duration: 60,
    icon: 'eye'
  },
  stretch: {
    title: 'Ganzkörper-Stretch',
    subtitle: 'Muskeln lockern & Energie tanken',
    desc: 'Strecke die Arme weit nach oben, kreise die Schultern und bewege deinen Nacken ganz behutsam von Seite zu Seite.',
    duration: 60,
    icon: 'dumbbell'
  },
  squeeze: {
    title: 'Nacken- & Schulter-Entlastung',
    subtitle: 'Anspannen & bewusst loslassen',
    desc: 'Ziehe deine Schultern für 5 Sekunden fest zu den Ohren hoch – und lass sie beim Ausatmen schlagartig und schwer sinken.',
    duration: 60,
    icon: 'shield'
  },
  tea: {
    title: '5-Minuten Teepause',
    subtitle: 'Bewusste Genuss-Auszeit',
    desc: 'Hole dir ein Glas Wasser oder Tee. Schlürfe langsam und spüre ganz bewusst die Wärme und den Geschmack.',
    duration: 300,
    icon: 'coffee'
  },
  nature: {
    title: 'Wald-Auszeit',
    subtitle: 'Akustischer Rückzug ins Grün',
    desc: 'Schließe die Augen, lausche den inneren Naturklängen und stelle dir vor, du sitzt auf einer ruhigen Lichtung im Wald.',
    duration: 180,
    icon: 'trees'
  },
  nap: {
    title: 'Power Nap (20 Min)',
    subtitle: 'Kurzschlaf zur Regeneration',
    desc: 'Schließe die Augen, entspanne deinen Körper und gleite für 20 Minuten in einen erholsamen Kurzschlaf.',
    duration: 1200,
    icon: 'bed'
  }
};

let currentBreakId = null;
let breakTotalSecs = 120;
let breakRemainingSecs = 120;
let breakTimerInterval = null;
let isBreakRunning = false;

function triggerPowerNap() {
  openBreakModal('nap');
}

function openBreakModal(breakId) {
  const config = BREAK_CONFIGS[breakId] || BREAK_CONFIGS.breath;
  currentBreakId = breakId;
  breakTotalSecs = config.duration;
  breakRemainingSecs = config.duration;
  isBreakRunning = false;
  if (breakTimerInterval) clearInterval(breakTimerInterval);

  const titleEl = document.getElementById('break-modal-title');
  const subEl = document.getElementById('break-modal-subtitle');
  const descEl = document.getElementById('break-modal-desc');
  
  if (titleEl) titleEl.innerText = config.title;
  if (subEl) subEl.innerText = config.subtitle;
  if (descEl) descEl.innerText = config.desc;
  
  const iconEl = document.getElementById('break-modal-lucide');
  if (iconEl) {
    iconEl.setAttribute('data-lucide', config.icon);
    renderLucideIcons();
  }

  updateBreakTimerDisplay();

  const modal = document.getElementById('helper-break-modal');
  if (modal) modal.classList.remove('hidden');

  const panel = document.getElementById('panel-pause-dropdown');
  if (panel) panel.classList.add('hidden');
}

function closeBreakModal() {
  if (breakTimerInterval) clearInterval(breakTimerInterval);
  breakTimerInterval = null;
  isBreakRunning = false;
  breakTargetEndTime = null;
  const modal = document.getElementById('helper-break-modal');
  if (modal) modal.classList.add('hidden');
}

let breakTargetEndTime = null;

function toggleBreakTimer() {
  const toggleBtn = document.getElementById('break-toggle-btn');
  
  if (isBreakRunning) {
    if (breakTimerInterval) clearInterval(breakTimerInterval);
    breakTimerInterval = null;
    isBreakRunning = false;
    breakTargetEndTime = null;
    if (toggleBtn) toggleBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i> <span id="break-toggle-label">Fortsetzen</span>';
  } else {
    isBreakRunning = true;
    breakTargetEndTime = Date.now() + (breakRemainingSecs * 1000);
    if (toggleBtn) toggleBtn.innerHTML = '<i data-lucide="pause" class="w-4 h-4"></i> <span id="break-toggle-label">Pause</span>';
    
    if (breakTimerInterval) clearInterval(breakTimerInterval);
    breakTimerInterval = setInterval(() => {
      if (breakTargetEndTime) {
        breakRemainingSecs = Math.max(0, Math.round((breakTargetEndTime - Date.now()) / 1000));
        updateBreakTimerDisplay();
      }
      if (breakRemainingSecs <= 0) {
        if (breakTimerInterval) clearInterval(breakTimerInterval);
        breakTimerInterval = null;
        isBreakRunning = false;
        breakTargetEndTime = null;
        finishBreakSuccessfully();
      }
    }, 1000);
  }
  renderLucideIcons();
  updateBreakTimerDisplay();
}

function resetBreakTimer() {
  if (breakTimerInterval) clearInterval(breakTimerInterval);
  breakTimerInterval = null;
  isBreakRunning = false;
  breakTargetEndTime = null;
  const config = BREAK_CONFIGS[currentBreakId] || BREAK_CONFIGS.breath;
  breakRemainingSecs = config.duration;
  updateBreakTimerDisplay();
  const toggleBtn = document.getElementById('break-toggle-btn');
  if (toggleBtn) toggleBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i> <span id="break-toggle-label">Pause starten</span>';
  renderLucideIcons();
}

function finishBreakEarly() {
  if (breakTimerInterval) clearInterval(breakTimerInterval);
  isBreakRunning = false;
  finishBreakSuccessfully();
}

function finishBreakSuccessfully() {
  if (typeof playProceduralSound === 'function') {
    try { playProceduralSound(0); } catch(e){}
  }
  if (typeof triggerConfetti === 'function') {
    try { triggerConfetti(); } catch(e){}
  }
  if (typeof showToast === 'function') {
    showToast(tr({
      de: 'Wunderbare Pause abgeschlossen! Du hast neue Energie getankt. 🌿✨',
      en: 'Wonderful break completed! You recharged your energy. 🌿✨',
      es: '¡Pausa maravillosa completada! Has recargado energía. 🌿✨'
    }));
  }
  closeBreakModal();
}

function updateBreakTimerDisplay() {
  const mins = Math.floor(breakRemainingSecs / 60);
  const secs = breakRemainingSecs % 60;
  const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  
  const timerEl = document.getElementById('break-timer-display');
  if (timerEl) timerEl.innerText = display;

  const pct = ((breakTotalSecs - breakRemainingSecs) / breakTotalSecs) * 100;
  const barEl = document.getElementById('break-progress-bar');
  if (barEl) barEl.style.width = `${pct}%`;

  const statusEl = document.getElementById('break-status-text');
  if (statusEl) {
    if (breakRemainingSecs === breakTotalSecs) {
      statusEl.innerText = 'Bereit';
    } else if (isBreakRunning) {
      statusEl.innerText = 'Atmen & Entspannen... 🧘';
    } else {
      statusEl.innerText = 'Pausiert';
    }
  }
}




/* --- NATIVE MOBILE DRAWER & TOOLS SHEET HANDLERS --- */
function openMobileMenuDrawer() {
  const drawer = document.getElementById('mobile-menu-drawer');
  if (drawer) {
    drawer.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function closeMobileMenuDrawer() {
  const drawer = document.getElementById('mobile-menu-drawer');
  if (drawer) drawer.classList.add('hidden');
}

function openMobileToolsSheet() {
  const sheet = document.getElementById('mobile-tools-sheet');
  if (sheet) {
    sheet.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function closeMobileToolsSheet() {
  const sheet = document.getElementById('mobile-tools-sheet');
  if (sheet) sheet.classList.add('hidden');
}

function toggleUmamiOptOut() {
  try {
    const isCurrentlyOptedOut = localStorage.getItem('umami.disabled') === '1' || localStorage.getItem('noodle_analytics_optout') === 'true';
    if (isCurrentlyOptedOut) {
      localStorage.removeItem('umami.disabled');
      localStorage.removeItem('noodle_analytics_optout');
    } else {
      localStorage.setItem('umami.disabled', '1');
      localStorage.setItem('noodle_analytics_optout', 'true');
      if (typeof umami !== 'undefined') {
        try { umami.disabled = true; } catch (e) {}
      }
    }
  } catch (e) {
    console.warn('Fehler beim Ändern des Umami Opt-Out Status:', e);
  }
  updateUmamiOptOutUI();
}

function updateUmamiOptOutUI() {
  try {
    const isOptedOut = localStorage.getItem('umami.disabled') === '1' || localStorage.getItem('noodle_analytics_optout') === 'true';
    const buttons = document.querySelectorAll('.umami-optout-btn');
    buttons.forEach(btn => {
      if (isOptedOut) {
        btn.innerHTML = '<span class="flex items-center gap-1.5"><i data-lucide="eye-off" class="w-3.5 h-3.5 text-rose-400"></i><span>Analyse ist deaktiviert (Opt-Out aktiv)</span></span>';
        btn.className = 'umami-optout-btn px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition cursor-pointer';
      } else {
        btn.innerHTML = '<span class="flex items-center gap-1.5"><i data-lucide="eye" class="w-3.5 h-3.5 text-emerald-400"></i><span>Analyse ist aktiv (anonym, cookie-frei) – Klick für Opt-Out</span></span>';
        btn.className = 'umami-optout-btn px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition cursor-pointer';
      }
    });
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
      lucide.createIcons();
    }
  } catch (e) {}
}

function openPrivacyModal() {
  if (typeof openSettingsModal === 'function') {
    openSettingsModal('privacy');
    return;
  }
  const modal = document.getElementById('privacy-legal-modal');
  if (modal) {
    modal.classList.remove('hidden');
    updateUmamiOptOutUI();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function closePrivacyModal() {
  const modal = document.getElementById('privacy-legal-modal');
  if (modal) modal.classList.add('hidden');
}

if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
  window.PanelManager = PanelManager;
  window.ModalManager = ModalManager;
  window.openPrivacyModal = openPrivacyModal;
  window.closePrivacyModal = closePrivacyModal;
  window.toggleUmamiOptOut = toggleUmamiOptOut;
  window.updateUmamiOptOutUI = updateUmamiOptOutUI;
  window.openMobileMenuDrawer = openMobileMenuDrawer;
  window.closeMobileMenuDrawer = closeMobileMenuDrawer;
  window.openMobileToolsSheet = openMobileToolsSheet;
  window.closeMobileToolsSheet = closeMobileToolsSheet;
}
if (typeof globalThis !== 'undefined') {
  globalThis.escapeHtml = escapeHtml;
  globalThis.PanelManager = PanelManager;
  globalThis.ModalManager = ModalManager;
  globalThis.openPrivacyModal = openPrivacyModal;
  globalThis.closePrivacyModal = closePrivacyModal;
  globalThis.toggleUmamiOptOut = toggleUmamiOptOut;
  globalThis.updateUmamiOptOutUI = updateUmamiOptOutUI;
  globalThis.openMobileMenuDrawer = openMobileMenuDrawer;
  globalThis.closeMobileMenuDrawer = closeMobileMenuDrawer;
  globalThis.openMobileToolsSheet = openMobileToolsSheet;
  globalThis.closeMobileToolsSheet = closeMobileToolsSheet;
}

// Initialisiere Opt-Out UI Status beim Start
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateUmamiOptOutUI);
  } else {
    setTimeout(updateUmamiOptOutUI, 100);
  }
}

// ============================================================================
// NOODLE STUDIO EVENT DELEGATION DISPATCHER (Phase 5 - Architektur B)
// Ersetzt Inline-onclick durch data-action="..." und data-action-args="..."
// ============================================================================
function dispatchAction(actionName, args = [], event = null, targetElement = null) {
  if (!actionName) return false;

  // 0. Semikolon-separierte Mehrfachaufrufe
  if (actionName.includes(';')) {
    const actions = actionName.split(';').map(s => s.trim()).filter(Boolean);
    const isMultiArgs = Array.isArray(args) && actions.length > 1 && (args.length === 0 || Array.isArray(args[0]));
    let allOk = true;
    actions.forEach((act, idx) => {
      const actArgs = isMultiArgs && Array.isArray(args[idx]) ? args[idx] : (Array.isArray(args) ? args : []);
      if (!dispatchAction(act, actArgs, event, targetElement)) {
        allOk = false;
      }
    });
    return allOk;
  }

  // Auflösung von $event, $this, $value und $checked
  const resolvedArgs = (Array.isArray(args) ? args : [args]).map(arg => {
    if (arg === '$event') return event;
    if (arg === '$this') return targetElement;
    if (arg === '$value') {
      if (targetElement && typeof targetElement.value !== 'undefined') return targetElement.value;
      if (event && event.target && typeof event.target.value !== 'undefined') return event.target.value;
      return '';
    }
    if (arg === '$checked') {
      if (targetElement && typeof targetElement.checked !== 'undefined') return !!targetElement.checked;
      if (event && event.target && typeof event.target.checked !== 'undefined') return !!event.target.checked;
      return false;
    }
    return arg;
  });

  // Special built-in: stopPropagation & preventDefault
  if (actionName === 'stopPropagation') {
    if (event && typeof event.stopPropagation === 'function') {
      event.stopPropagation();
      return true;
    }
    return false;
  }
  if (actionName === 'preventDefault') {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
      return true;
    }
    return false;
  }

  // 1. Namensaufgelöster Lookup (Objekt-Pfade wie RadioNewsEngine.toggleNewsTickerEnabled oder Window-Funktionen)
  const parts = actionName.split('.');
  let currentObj = (typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
  let parentObj = null;

  for (let i = 0; i < parts.length; i++) {
    if (!currentObj) break;
    parentObj = currentObj;
    currentObj = currentObj[parts[i]];
  }

  // 2. Fallback auf lokale Funktionen falls nicht auf window gebunden
  if (typeof currentObj !== 'function' && parts.length === 1) {
    switch (actionName) {
      case 'togglePanel':
        if (typeof togglePanel === 'function') currentObj = togglePanel;
        break;
      case 'toggleMinimalist':
        if (typeof toggleMinimalist === 'function') currentObj = toggleMinimalist;
        break;
      case 'startTimer':
        if (typeof startTimer === 'function') currentObj = startTimer;
        break;
      case 'pauseTimer':
        if (typeof pauseTimer === 'function') currentObj = pauseTimer;
        break;
      case 'stopTimer':
        if (typeof stopTimer === 'function') currentObj = stopTimer;
        break;
      case 'playAmbientSound':
        if (typeof playAmbientSound === 'function') currentObj = playAmbientSound;
        break;
      case 'openAudioStudioMode':
        if (typeof openAudioStudioMode === 'function') currentObj = openAudioStudioMode;
        break;
      case 'toggleMusicPlayback':
        if (typeof toggleMusicPlayback === 'function') currentObj = toggleMusicPlayback;
        break;
      case 'playNextMusicTrack':
        if (typeof playNextMusicTrack === 'function') currentObj = playNextMusicTrack;
        break;
      case 'toggleMusicShuffle':
        if (typeof toggleMusicShuffle === 'function') currentObj = toggleMusicShuffle;
        break;
      case 'openMobileMenuDrawer':
        if (typeof openMobileMenuDrawer === 'function') currentObj = openMobileMenuDrawer;
        break;
      case 'closeMobileMenuDrawer':
        if (typeof closeMobileMenuDrawer === 'function') currentObj = closeMobileMenuDrawer;
        break;
      case 'openMobileToolsSheet':
        if (typeof openMobileToolsSheet === 'function') currentObj = openMobileToolsSheet;
        break;
      case 'closeMobileToolsSheet':
        if (typeof closeMobileToolsSheet === 'function') currentObj = closeMobileToolsSheet;
        break;
      case 'switchShoppingTab':
        if (typeof switchShoppingTab === 'function') currentObj = switchShoppingTab;
        break;
      case 'handleAddShoppingItem':
        if (typeof handleAddShoppingItem === 'function') currentObj = handleAddShoppingItem;
        break;
      case 'clearShoppingList':
        if (typeof clearShoppingList === 'function') currentObj = clearShoppingList;
        break;
      case 'copyShoppingListToClipboard':
        if (typeof copyShoppingListToClipboard === 'function') currentObj = copyShoppingListToClipboard;
        break;
      case 'openSupermarketModal':
        if (typeof openSupermarketModal === 'function') currentObj = openSupermarketModal;
        break;
      case 'openCleaningGuideModal':
        if (typeof openCleaningGuideModal === 'function') currentObj = openCleaningGuideModal;
        break;
      case 'openSettingsModal':
        if (typeof openSettingsModal === 'function') currentObj = openSettingsModal;
        break;
    }
    if (typeof currentObj === 'function') {
      parentObj = (typeof window !== 'undefined' ? window : globalThis);
    }
  }

  if (typeof currentObj === 'function') {
    try {
      currentObj.apply(parentObj || (typeof window !== 'undefined' ? window : globalThis), resolvedArgs);
      return true;
    } catch (err) {
      console.error(`dispatchAction error executing "${actionName}":`, err);
      return false;
    }
  }

  console.warn(`dispatchAction: action "${actionName}" is not a function.`);
  return false;
}


// Helfer für Backdrop-Klicks (Schließen von Modals bei Klick außerhalb des Inhalts)
function closeIfBackdrop(event, closeFnName) {
  if (!event) return;
  const target = event.target;
  const current = event.currentTarget || (this instanceof Element ? this : null);
  if (target && current && target === current) {
    if (typeof closeFnName === 'function') {
      closeFnName(event);
    } else if (typeof closeFnName === 'string') {
      dispatchAction(closeFnName, ['$event'], event, current);
    }
  }
}
window.closeIfBackdrop = closeIfBackdrop;
if (typeof globalThis !== 'undefined') globalThis.closeIfBackdrop = closeIfBackdrop;

// Helfer für Enter-Taste (z. B. Hinzufügen von Elementen)
function submitOnEnter(event, actionName) {
  if (!event || event.key !== 'Enter') return;
  if (typeof actionName === 'function') {
    actionName(event);
  } else if (typeof actionName === 'string') {
    dispatchAction(actionName, ['$event'], event, event.target);
  }
}
window.submitOnEnter = submitOnEnter;
if (typeof globalThis !== 'undefined') globalThis.submitOnEnter = submitOnEnter;

function executeActionsForElement(actionEl, event, eventType = 'click') {
  if (!actionEl || !actionEl.getAttribute) return;
  const attrName = (eventType === 'click') ? 'data-action' : `data-${eventType}`;
  const argsAttrName = (eventType === 'click') ? 'data-action-args' : `data-${eventType}-args`;

  let hasAction = actionEl.hasAttribute && actionEl.hasAttribute(attrName);
  let usedAttrName = attrName;
  let usedArgsAttrName = argsAttrName;

  if (!hasAction && eventType === 'click' && actionEl.hasAttribute && actionEl.hasAttribute('data-click')) {
    hasAction = true;
    usedAttrName = 'data-click';
    usedArgsAttrName = 'data-click-args';
  }

  if (hasAction) {
    const actionsStr = actionEl.getAttribute(usedAttrName) || '';
    const argsStr = actionEl.getAttribute(usedArgsAttrName);
    let parsedArgs = [];
    if (argsStr) {
      try {
        parsedArgs = JSON.parse(argsStr);
        if (!Array.isArray(parsedArgs)) parsedArgs = [parsedArgs];
      } catch (e) {
        parsedArgs = argsStr.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, ''));
      }
    }

    const actionList = actionsStr.split(';').map(a => a.trim()).filter(Boolean);
    const isMultiArgs = Array.isArray(parsedArgs) && actionList.length > 1 && (parsedArgs.length === 0 || Array.isArray(parsedArgs[0]));

    actionList.forEach((actionItem, idx) => {
      if (event && event.cancelBubble) return;
      const callArgs = isMultiArgs && Array.isArray(parsedArgs[idx])
        ? parsedArgs[idx]
        : (Array.isArray(parsedArgs) ? parsedArgs : [parsedArgs]);
      dispatchAction(actionItem, callArgs, event, actionEl);
    });

    if (actionEl.getAttribute('data-stop-propagation') === 'true' && eventType === 'click' && event) {
      event.stopPropagation();
    }
  }
}

/**
 * Führt alle data-action (bzw. data-{eventType}) Aktionen von event.target aufwärts bis einschließlich boundaryEl (oder document) aus.
 * Bricht ab, sobald event.cancelBubble gesetzt wird (z. B. durch event.stopPropagation()).
 */
function runDelegatedActions(event, boundaryEl = null, eventType = 'click') {
  if (!event || !event.target) return;
  let curr = event.target;
  const stopAt = boundaryEl ? boundaryEl.parentElement : null;
  const attrName = (eventType === 'click') ? 'data-action' : `data-${eventType}`;

  while (curr && curr !== stopAt && curr !== document && curr !== document.documentElement) {
    if (event.cancelBubble) {
      break;
    }

    const hasAction = curr.hasAttribute && (curr.hasAttribute(attrName) || (eventType === 'click' && curr.hasAttribute('data-click')));
    if (hasAction) {
      executeActionsForElement(curr, event, eventType);
      if (event.cancelBubble) {
        break;
      }
    } else if (curr.getAttribute && curr.getAttribute('data-stop-propagation') === 'true' && eventType === 'click') {
      event.stopPropagation();
      break;
    }

    if (curr === boundaryEl) {
      break;
    }

    curr = curr.parentElement;
  }
}

// Initialisierung: Bubble-Listener an jedes Wrapper-Element mit data-stop-propagation="true"
function initStopPropagationWrappers() {
  if (typeof document === 'undefined') return;
  const wrappers = document.querySelectorAll('[data-stop-propagation="true"]');
  wrappers.forEach(el => {
    if (!el.__stopPropInitialized) {
      el.__stopPropInitialized = true;
      el.addEventListener('click', (e) => {
        runDelegatedActions(e, el, 'click');
        e.stopPropagation();
      });
    }
  });
}

if (typeof document !== 'undefined') {
  // 1. Delegation-Listener in der Bubble-Phase am document für Standard-Events
  ['click', 'change', 'input', 'keydown', 'keyup', 'submit', 'dblclick', 'contextmenu', 'dragstart', 'dragend', 'dragover', 'dragenter', 'dragleave', 'drop'].forEach(evt => {
    document.addEventListener(evt, (event) => {
      runDelegatedActions(event, null, evt);
    });
  });

  // 2. Focus / Blur Delegation über focusin / focusout
  document.addEventListener('focusin', (event) => {
    runDelegatedActions(event, null, 'focus');
  });
  document.addEventListener('focusout', (event) => {
    runDelegatedActions(event, null, 'blur');
  });

  // 3. Mouseenter / Mouseleave Delegation über mouseover / mouseout
  document.addEventListener('mouseover', (event) => {
    let curr = event.target;
    while (curr && curr !== document && curr !== document.documentElement) {
      if (curr.hasAttribute && curr.hasAttribute('data-mouseenter')) {
        const related = event.relatedTarget;
        if (!related || !curr.contains(related)) {
          executeActionsForElement(curr, event, 'mouseenter');
        }
      }
      curr = curr.parentElement;
    }
  });
  document.addEventListener('mouseout', (event) => {
    let curr = event.target;
    while (curr && curr !== document && curr !== document.documentElement) {
      if (curr.hasAttribute && curr.hasAttribute('data-mouseleave')) {
        const related = event.relatedTarget;
        if (!related || !curr.contains(related)) {
          executeActionsForElement(curr, event, 'mouseleave');
        }
      }
      curr = curr.parentElement;
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStopPropagationWrappers);
  } else {
    setTimeout(initStopPropagationWrappers, 0);
  }

  // Gezielter MutationObserver auf Body-Kinderebene (Overlays/Modals) ohne tiefen Subtree-Overhead
  if (typeof MutationObserver !== 'undefined') {
    const observeContainers = () => {
      if (document.body) {
        const stopPropObserver = new MutationObserver(() => {
          initStopPropagationWrappers();
        });
        stopPropObserver.observe(document.body, { childList: true, subtree: false });
      }
    };
    if (document.body) {
      observeContainers();
    } else {
      document.addEventListener('DOMContentLoaded', observeContainers);
    }
  }
}

if (typeof window !== 'undefined') {
  window.dispatchAction = dispatchAction;
  window.runDelegatedActions = runDelegatedActions;
  window.initStopPropagationWrappers = initStopPropagationWrappers;
}
if (typeof globalThis !== 'undefined') {
  globalThis.dispatchAction = dispatchAction;
  globalThis.runDelegatedActions = runDelegatedActions;
  globalThis.initStopPropagationWrappers = initStopPropagationWrappers;
}

// ============================================================================
// SICHERE EVENT-BINDUNG FÜR WERTE VON AUSSEN (XSS-Schutz)
// Inline-Handler wie onclick="fn('${wert}')" sind unsicher, weil der Browser
// HTML-Entities vor dem Ausführen zurückwandelt. Stattdessen:
//   <button ${safeOn('click', 'fn', [wert])}>  →  data-safe-click + data-safe-click-args
// Die Elemente werden per addEventListener verbunden (bindSafeActions bzw.
// automatisch über einen MutationObserver). Argumente sind JSON und maskiert.
// ============================================================================
const SAFE_ACTION_EVENTS = ['click', 'change', 'input', 'mouseenter', 'mouseleave', 'keydown'];

/**
 * Erzeugt sichere data-Attribute für einen Event-Handler.
 * @param {string} eventType - z. B. 'click'
 * @param {string} actionName - Funktionsname (auch "Obj.method" oder "a;b" für mehrere)
 * @param {Array} [args] - Argumente ("$event", "$this", "$value" wie bei data-action)
 * @param {{stop?: boolean, prevent?: boolean}} [opts]
 */
function safeOn(eventType, actionName, args = [], opts = {}) {
  const evt = SAFE_ACTION_EVENTS.includes(eventType) ? eventType : 'click';
  let attrs = `data-safe-${evt}="${escapeHtml(actionName)}" data-safe-${evt}-args="${escapeHtml(JSON.stringify(Array.isArray(args) ? args : [args]))}"`;
  if (opts && opts.stop) attrs += ` data-safe-${evt}-stop="true"`;
  if (opts && opts.prevent) attrs += ` data-safe-${evt}-prevent="true"`;
  return makeSafeHtml(attrs);
}

function safeOnClick(actionName, args = [], opts = {}) {
  return safeOn('click', actionName, args, opts);
}

function bindSafeActionElement(el) {
  SAFE_ACTION_EVENTS.forEach(evt => {
    const attr = `data-safe-${evt}`;
    if (!el.hasAttribute || !el.hasAttribute(attr)) return;
    el.__safeBoundEvents = el.__safeBoundEvents || {};
    if (el.__safeBoundEvents[evt]) return;
    el.__safeBoundEvents[evt] = true;
    el.addEventListener(evt, (event) => {
      if (el.getAttribute(`${attr}-stop`) === 'true' && event) event.stopPropagation();
      if (el.getAttribute(`${attr}-prevent`) === 'true' && event) event.preventDefault();
      let args = [];
      try {
        args = JSON.parse(el.getAttribute(`${attr}-args`) || '[]');
      } catch (e) {
        args = [];
      }
      if (!Array.isArray(args)) args = [args];
      dispatchAction(el.getAttribute(attr) || '', args, event, el);
    });
  });
}

/** Verbindet alle Elemente mit data-safe-*-Attributen in root (inkl. root selbst). */
function bindSafeActions(root) {
  if (!root) return;
  const selector = SAFE_ACTION_EVENTS.map(evt => `[data-safe-${evt}]`).join(',');
  if (root.matches && root.matches(selector)) bindSafeActionElement(root);
  if (root.querySelectorAll) root.querySelectorAll(selector).forEach(bindSafeActionElement);
}

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const startSafeActionObserver = () => {
    const target = document.documentElement || document.body;
    if (!target) return;
    bindSafeActions(target);
    const safeActionObserver = new MutationObserver((mutations) => {
      mutations.forEach(m => m.addedNodes && m.addedNodes.forEach(node => {
        if (node && node.nodeType === 1) bindSafeActions(node);
      }));
    });
    safeActionObserver.observe(target, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSafeActionObserver);
  } else {
    startSafeActionObserver();
  }
}

if (typeof window !== 'undefined') {
  window.safeOn = safeOn;
  window.safeOnClick = safeOnClick;
  window.bindSafeActions = bindSafeActions;
}
if (typeof globalThis !== 'undefined') {
  globalThis.safeOn = safeOn;
  globalThis.safeOnClick = safeOnClick;
  globalThis.bindSafeActions = bindSafeActions;
}





function handleCollabChatEnter(event) {
  if (!event || event.key !== 'Enter' || event.shiftKey) return;
  event.preventDefault();
  const el = event.target;
  const v = (el.value || '').trim();
  if (v && typeof CollabEngine !== 'undefined' && CollabEngine.sendMessage) {
    CollabEngine.sendMessage(v);
    el.value = '';
  }
}
function handleWeatherEnter(event) {
  if (event && event.key === 'Enter' && typeof searchWeatherCityInstant === 'function') {
    searchWeatherCityInstant(event.target.value);
  }
}
function handleWeatherChange(event) {
  if (event && event.target && event.target.value && typeof searchWeatherCityInstant === 'function') {
    searchWeatherCityInstant(event.target.value);
  }
}
function handleTemplateEnter(event) {
  if (event && event.key === 'Enter') {
    event.preventDefault();
    if (typeof addCustomTaskToTemplate === 'function') addCustomTaskToTemplate();
  }
}
window.handleCollabChatEnter = handleCollabChatEnter;
window.handleWeatherEnter = handleWeatherEnter;
window.handleWeatherChange = handleWeatherChange;
window.handleTemplateEnter = handleTemplateEnter;
if (typeof globalThis !== 'undefined') {
  globalThis.handleCollabChatEnter = handleCollabChatEnter;
  globalThis.handleWeatherEnter = handleWeatherEnter;
  globalThis.handleWeatherChange = handleWeatherChange;
  globalThis.handleTemplateEnter = handleTemplateEnter;
}
