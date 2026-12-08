/**
 * @file app-command-palette.js
 * @module CommandPalette
 * @description
 * Globales Befehlsmenü (`Strg+K` / `Cmd+K`) für die tastaturgesteuerte Suche
 * und direkte Ausführung sämtlicher Anwendungsaktionen, Werkzeugwechsel,
 * Timer-Steuerungen und Workspace-Umschaltungen.
 */

let commandPaletteSelectedIndex = 0;
let commandPaletteFilteredItems = [];

function getCommandPaletteActions() {
  const t = typeof window.t === 'function' ? window.t : (k) => k;
  const tr = typeof window.tr === 'function' ? window.tr : (o) => (o.de || o.en || Object.values(o)[0]);

  const baseActions = [
    {
      id: 'cmd-guided-assistant',
      title: tr({ de: "Los geht's (sprechen oder tippen)", en: "Let's go (speak or type)", fr: "C'est parti (parler ou taper)", it: 'Si parte (parla o scrivi)', es: '¡Vamos! (hablar o escribir)', el: 'Πάμε (μίλα ή γράψε)' }),
      category: tr({ de: 'Ansicht', en: 'View' }),
      icon: 'message-circle',
      color: 'text-indigo-400',
      action: () => {
        if (typeof window.openGuidedAssistant === 'function') window.openGuidedAssistant();
      }
    },
    {
      id: 'cmd-voice-control-toggle',
      title: tr({ de: 'Sprachsteuerung ein / aus', en: 'Voice Control On / Off' }),
      category: tr({ de: 'Ansicht', en: 'View' }),
      icon: 'mic',
      color: 'text-rose-400',
      action: () => {
        if (typeof window.toggleVoiceControl === 'function') window.toggleVoiceControl();
      }
    },
    {
      id: 'cmd-timer-start-25',
      title: tr({ de: 'Timer starten (25 Min Fokus)', en: 'Start Timer (25 Min Focus)' }),
      category: tr({ de: 'Fokus & Timer', en: 'Focus & Timer' }),
      icon: 'timer',
      color: 'text-emerald-400',
      action: () => {
        if (typeof setCustomTimerMinutes === 'function') setCustomTimerMinutes(25);
        if (typeof startTimer === 'function') startTimer();
      }
    },
    {
      id: 'cmd-timer-pause',
      title: tr({ de: 'Timer pausieren / fortsetzen', en: 'Pause / Resume Timer' }),
      category: tr({ de: 'Fokus & Timer', en: 'Focus & Timer' }),
      icon: 'pause-circle',
      color: 'text-amber-400',
      action: () => {
        if (typeof toggleTimer === 'function') toggleTimer();
        else if (typeof pauseTimer === 'function') pauseTimer();
      }
    },
    {
      id: 'cmd-timer-reset',
      title: tr({ de: 'Timer zurücksetzen', en: 'Reset Timer' }),
      category: tr({ de: 'Fokus & Timer', en: 'Focus & Timer' }),
      icon: 'rotate-ccw',
      color: 'text-rose-400',
      action: () => {
        if (typeof stopTimer === 'function') stopTimer();
      }
    },
    {
      id: 'cmd-zen-toggle',
      title: tr({ de: 'Zen / Minimalist-Modus umschalten', en: 'Toggle Zen / Minimalist Mode' }),
      category: tr({ de: 'Ansicht', en: 'View' }),
      icon: 'maximize-2',
      color: 'text-purple-400',
      action: () => {
        if (typeof toggleMinimalist === 'function') toggleMinimalist();
      }
    },
    {
      id: 'cmd-sound-toggle',
      title: tr({ de: 'Ambient Sound / Audio umschalten', en: 'Toggle Ambient Sound / Audio' }),
      category: tr({ de: 'Audio', en: 'Audio' }),
      icon: 'volume-2',
      color: 'text-purple-300',
      action: () => {
        if (typeof toggleMasterSound === 'function') toggleMasterSound();
      }
    },
    {
      id: 'cmd-open-shopping',
      title: tr({ de: 'Einkaufsliste öffnen [E]', en: 'Open Shopping List [E]' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'shopping-cart',
      color: 'text-emerald-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('shopping');
      }
    },
    {
      id: 'cmd-open-cooking',
      title: tr({ de: 'Smarte Küche & Vorrats-Rezepte [K]', en: 'Smart Cooking & Pantry [K]' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'cooking-pot',
      color: 'text-orange-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('cooking');
      }
    },
    {
      id: 'cmd-open-sport',
      title: tr({ de: 'Bewegung & Modulare Home-Workouts [O]', en: 'Movement & Modular Home Workouts [O]' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'activity',
      color: 'text-rose-400',
      action: () => {
        if (typeof openSportModal === 'function') openSportModal();
      }
    },
    {
      id: 'cmd-open-music',
      title: tr({ de: 'Musik & Medien Player öffnen', en: 'Open Music & Media Player' }),
      category: tr({ de: 'Audio & Medien', en: 'Audio & Media' }),
      icon: 'disc-3',
      color: 'text-sky-400',
      action: () => {
        if (typeof openAudioStudioMode === 'function') openAudioStudioMode('music');
      }
    },
    {
      id: 'cmd-open-dj',
      title: tr({ de: 'Noodle DJ (2-Deck Mixer & FX)', en: 'Open Noodle DJ Mixer' }),
      category: tr({ de: 'Audio & Medien', en: 'Audio & Media' }),
      icon: 'sliders',
      color: 'text-amber-400',
      action: () => {
        if (typeof openAudioStudioMode === 'function') openAudioStudioMode('dj');
      }
    },
    {
      id: 'cmd-open-health',
      title: tr({ de: 'Gesundheit & Vorsorge-Radar', en: 'Health & Vitality Radar' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'shield',
      color: 'text-rose-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('health');
      }
    },
    {
      id: 'cmd-open-radio',
      title: tr({ de: 'Live-Radio & Focus Streams öffnen', en: 'Open Live Radio' }),
      category: tr({ de: 'Audio & Medien', en: 'Audio & Media' }),
      icon: 'radio',
      color: 'text-rose-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('radio');
      }
    },
    {
      id: 'cmd-open-social',
      title: tr({ de: 'Social Media Hub (Instagram, Facebook & Co)', en: 'Social Media Hub (Instagram, Facebook & Co)' }),
      category: tr({ de: 'Audio & Medien', en: 'Audio & Media' }),
      icon: 'share-2',
      color: 'text-pink-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('social');
      }
    },
    {
      id: 'cmd-social-card',
      title: tr({ de: 'Visual Social Card Generator (Story / Post erstellen)', en: 'Visual Social Card Generator (Create Story / Post)' }),
      category: tr({ de: 'Community & Social', en: 'Community & Social' }),
      icon: 'image',
      color: 'text-purple-400',
      action: () => {
        if (typeof openSocialLaunchModal === 'function') openSocialLaunchModal('card');
      }
    },
    {
      id: 'cmd-open-news',
      title: tr({ de: 'Nachrichten & Audio-Ticker öffnen', en: 'Open News & TTS' }),
      category: tr({ de: 'Audio & Medien', en: 'Audio & Media' }),
      icon: 'newspaper',
      color: 'text-pink-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('news');
      }
    },
    {
      id: 'cmd-open-cleaning',
      title: tr({ de: 'Putz-Guide & Haushalts-Routinen', en: 'Open Cleaning Guide' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'brush',
      color: 'text-teal-400',
      action: () => {
        if (typeof openCleaningGuideModal === 'function') openCleaningGuideModal();
      }
    },
    {
      id: 'cmd-open-brainstorm',
      title: tr({ de: 'Brainstorming & Ideen-Board öffnen', en: 'Open Brainstorming & Ideas' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'lightbulb',
      color: 'text-teal-400',
      action: () => {
        if (typeof openBrainstormModal === 'function') openBrainstormModal();
      }
    },
    {
      id: 'cmd-open-clarity',
      title: tr({ de: 'Tage der Klarheit (Impuls-Tracker)', en: 'Days of Clarity (Impulse Tracker)' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'shield-check',
      color: 'text-sky-400',
      action: () => {
        if (typeof openClarityModal === 'function') openClarityModal();
      }
    },
    {
      id: 'cmd-open-collab-chat',
      title: tr({ de: 'Team-Chat & Live-Kollaboration', en: 'Team Chat & Live Collaboration' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'message-square',
      color: 'text-violet-400',
      action: () => {
        if (typeof togglePanel === 'function') togglePanel('collab-chat');
        else if (typeof CollabEngine !== 'undefined') CollabEngine.toggleChat();
      }
    },
    {
      id: 'cmd-open-dice',
      title: tr({ de: 'Glückswürfel werfen (Aufgabe auslosen)', en: 'Roll Lucky Dice (Pick task)' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'dice-5',
      color: 'text-amber-400',
      action: () => {
        if (typeof rollTaskDice === 'function') rollTaskDice('daily');
      }
    },
    {
      id: 'cmd-reload-daily',
      title: tr({ de: 'Heute-Spalte (Tagesplan) neu laden 🌅', en: 'Reload Today\'s Column 🌅' }),
      category: tr({ de: 'Aufgaben & Board', en: 'Tasks & Board' }),
      icon: 'refresh-cw',
      color: 'text-amber-400',
      action: () => {
        if (typeof reloadDailyTasks === 'function') reloadDailyTasks(false);
      }
    },
    {
      id: 'cmd-reload-weekly',
      title: tr({ de: 'Haushalt-Spalte für neue Woche laden 🧹', en: 'Reload Weekly Household Column 🧹' }),
      category: tr({ de: 'Aufgaben & Board', en: 'Tasks & Board' }),
      icon: 'refresh-cw',
      color: 'text-emerald-400',
      action: () => {
        if (typeof reloadWeeklyHouseholdTasks === 'function') reloadWeeklyHouseholdTasks(false);
      }
    },
    {
      id: 'cmd-open-reports',
      title: tr({ de: 'Statistiken & Berichte anzeigen', en: 'View Analytics & Reports' }),
      category: tr({ de: 'Werkzeuge', en: 'Tools' }),
      icon: 'bar-chart-2',
      color: 'text-purple-400',
      action: () => {
        if (typeof openReportDashboard === 'function') openReportDashboard();
      }
    },
    {
      id: 'cmd-backup-download',
      title: tr({ de: 'Sicherheitskopie (JSON Backup) herunterladen', en: 'Download Backup JSON' }),
      category: tr({ de: 'Daten', en: 'Data' }),
      icon: 'download',
      color: 'text-cyan-400',
      action: () => {
        if (typeof downloadFullBackup === 'function') downloadFullBackup();
        else if (typeof handleSaveJson === 'function') handleSaveJson();
      }
    },
    {
      id: 'cmd-theme-botanical',
      title: tr({ de: 'Farbschema: Botanical Journal', en: 'Theme: Botanical Journal' }),
      category: tr({ de: 'Design', en: 'Design' }),
      icon: 'palette',
      color: 'text-emerald-400',
      action: () => { if (typeof setTheme === 'function') setTheme('botanical'); }
    },
    {
      id: 'cmd-theme-aurora',
      title: tr({ de: 'Farbschema: Aurora Borealis', en: 'Theme: Aurora Borealis' }),
      category: tr({ de: 'Design', en: 'Design' }),
      icon: 'palette',
      color: 'text-purple-400',
      action: () => { if (typeof setTheme === 'function') setTheme('aurora'); }
    },
    {
      id: 'cmd-theme-daylight',
      title: tr({ de: 'Farbschema: Hell (Daylight)', en: 'Theme: Light (Daylight)' }),
      category: tr({ de: 'Design', en: 'Design' }),
      icon: 'palette',
      color: 'text-sky-300',
      action: () => { if (typeof setTheme === 'function') setTheme('daylight'); }
    },
    {
      id: 'cmd-theme-vintage',
      title: tr({ de: 'Farbschema: Vintage', en: 'Theme: Vintage' }),
      category: tr({ de: 'Design', en: 'Design' }),
      icon: 'palette',
      color: 'text-amber-400',
      action: () => { if (typeof setTheme === 'function') setTheme('vintage'); }
    },
    {
      id: 'cmd-theme-cyberpunk',
      title: tr({ de: 'Farbschema: Cyberpunk Neon', en: 'Theme: Cyberpunk Neon' }),
      category: tr({ de: 'Design', en: 'Design' }),
      icon: 'palette',
      color: 'text-fuchsia-400',
      action: () => { if (typeof setTheme === 'function') setTheme('cyberpunk'); }
    },
    {
      id: 'cmd-open-onboarding',
      title: tr({ de: 'App-Einführung & Tour starten [Onboarding]', en: 'Start App Tour & Onboarding' }),
      category: tr({ de: 'Hilfe & Guide', en: 'Help & Guide' }),
      icon: 'lightbulb',
      color: 'text-purple-400',
      action: () => {
        if (typeof startOnboardingTour === 'function') startOnboardingTour();
      }
    },
    {
      id: 'cmd-open-sync',
      title: tr({ de: 'Synchronisation & Geräte-Kopplung (Cloud & QR-Sync)', en: 'Cloud Sync & Device Pairing (QR & Account)' }),
      category: tr({ de: 'System', en: 'System' }),
      icon: 'cloud',
      color: 'text-emerald-400',
      action: () => {
        if (typeof openP2PSyncModal === 'function') openP2PSyncModal();
      }
    },
    {
      id: 'cmd-open-settings',
      title: tr({ de: 'Einstellungen & Optionen', en: 'Settings & Options' }),
      category: tr({ de: 'System', en: 'System' }),
      icon: 'settings',
      color: 'text-gray-300',
      action: () => {
        if (typeof openSettingsModal === 'function') openSettingsModal();
      }
    }
  ];

  // Dynamische Aufgaben, Notizen und Termine erfassen
  const taskActions = [];
  try {
    const curItems = typeof getCurrentWorkspaceItems === 'function' 
      ? getCurrentWorkspaceItems() 
      : (window.state && window.state.items ? window.state.items : {});

    if (curItems) {
      for (const colKey in curItems) {
        const list = curItems[colKey] || [];
        const colTitle = (typeof t === 'function' ? t(colKey) : colKey) || colKey;
        
        list.forEach((item, idx) => {
          const taskText = typeof item === 'object' ? (item.task || item.name || '') : String(item);
          if (!taskText) return;
          
          taskActions.push({
            id: `task-${colKey}-${idx}`,
            title: taskText,
            category: `${colTitle}`,
            icon: colKey === 'termine' ? 'calendar' : (colKey === 'notes' ? 'sticky-note' : 'check-circle'),
            color: colKey === 'termine' ? 'text-amber-400' : (colKey === 'notes' ? 'text-amber-200' : 'text-purple-300'),
            action: () => {
              if (colKey === 'notes' && typeof openNoteDetailModal === 'function') {
                openNoteDetailModal(idx);
              } else if (colKey === 'termine' && typeof editTermin === 'function') {
                editTermin(idx);
              } else if (typeof setActiveTimerTask === 'function') {
                setActiveTimerTask(colKey, idx);
                if (typeof showToast === 'function') {
                  showToast(`Fokus auf: "${taskText}" gesetzt 🎯`);
                }
              }
            }
          });
        });
      }
    }
  } catch (e) {
    console.warn('[CommandPalette] Error indexing tasks:', e);
  }

  return [...taskActions, ...baseActions];
}

function openCommandPalette() {
  let modal = document.getElementById('command-palette-modal') || document.getElementById('modal-command-palette');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'command-palette-modal';
    modal.className = 'fixed inset-0 z-[150000] flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/80 backdrop-blur-md animate-fade-in';
    modal.innerHTML = `
      <div id="command-palette-card" class="mobile-modal-card animate-spring-modal w-full max-w-xl bg-[#111116]/98 border border-purple-500/30 rounded-3xl shadow-2xl backdrop-blur-2xl text-white relative flex flex-col overflow-hidden text-left" onclick="event.stopPropagation()">
        
                <!-- Kompakte, minimalistische Einzeilen-Suche mit Schließen-Button (X) -->
        <div class="flex items-center gap-2 px-3 py-2.5 bg-[#12121c] border-b border-white/10">
          <i data-lucide="search" class="w-4 h-4 text-cyan-400 shrink-0 ml-1"></i>
          <input type="text" id="command-palette-input" placeholder="Suchen oder Befehl ausführen... (Strg+K)" class="flex-1 bg-transparent text-xs text-white placeholder:text-gray-500 outline-none font-medium" autocomplete="off" />
          <button type="button" onclick="closeCommandPalette()" class="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white flex items-center justify-center text-xs font-bold transition cursor-pointer shrink-0" title="Schließen (ESC)" aria-label="Schließen">✕</button>
        </div>

        <!-- Results List -->
        <div id="command-palette-results" class="max-h-[360px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
        </div>
          <span class="text-purple-300/80 font-bold">Noodle Palette</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.onclick = closeCommandPalette;
    
    const input = modal.querySelector('#command-palette-input') || modal.querySelector('#cmd-palette-input');
    if (input) {
      input.oninput = (e) => filterCommandPalette(e.target.value);
      input.onkeydown = handleCommandPaletteKeydown;
    }
  }

  modal.classList.remove('hidden');
  const input = modal.querySelector('#command-palette-input') || modal.querySelector('#cmd-palette-input');
  if (input) {
    input.value = '';
    input.focus();
  }
  commandPaletteSelectedIndex = 0;
  filterCommandPalette('');
  if (typeof triggerHapticFeedback === 'function') triggerHapticFeedback('light');
}

function closeCommandPalette() {
  const modal = document.getElementById('command-palette-modal') || document.getElementById('modal-command-palette');
  if (modal) modal.classList.add('hidden');
}

function filterCommandPalette(query) {
  const allActions = getCommandPaletteActions();
  const q = (query || '').trim().toLowerCase();

  // Deduplizierung basierend auf bereinigtem Titel
  const seenTitles = new Set();
  const deduplicatedActions = [];
  allActions.forEach(action => {
    const key = (action.title || '').trim().toLowerCase();
    if (!seenTitles.has(key)) {
      seenTitles.add(key);
      deduplicatedActions.push(action);
    }
  });

  if (!q) {
    commandPaletteFilteredItems = deduplicatedActions.slice(0, 20);
  } else {
    // Sofortsuche ab dem 1. Buchstaben ohne inhaltliche Wiederholungen
    commandPaletteFilteredItems = deduplicatedActions.filter(item => {
      const matchTitle = (item.title || '').toLowerCase().includes(q);
      const matchCat = (item.category || '').toLowerCase().includes(q);
      return matchTitle || matchCat;
    }).slice(0, 25);
  }

  commandPaletteSelectedIndex = 0;
  renderCommandPaletteResults();
}

function renderCommandPaletteResults() {
  const container = document.getElementById('command-palette-results');
  if (!container) return;

  if (commandPaletteFilteredItems.length === 0) {
    container.innerHTML = `
      <div class="py-8 text-center text-gray-500 text-xs font-medium">
        Keine passenden Befehle oder Aufgaben gefunden
      </div>
    `;
    return;
  }

  container.innerHTML = commandPaletteFilteredItems.map((item, idx) => {
    const isSelected = idx === commandPaletteSelectedIndex;
    const safeTitle = typeof escapeHtml === 'function' ? escapeHtml(item.title) : item.title;
    const safeCat = typeof escapeHtml === 'function' ? escapeHtml(item.category) : item.category;

    return `
      <div 
        id="cmd-item-${idx}" 
        onclick="executeCommandPaletteItem(${idx})" 
        onmouseenter="setCommandPaletteHover(${idx})"
        class="flex items-center justify-between p-2.5 px-3 rounded-2xl transition cursor-pointer ${isSelected ? 'bg-purple-600/30 border border-purple-500/50 text-white shadow-sm' : 'hover:bg-white/5 text-gray-300 border border-transparent'}"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-7 h-7 rounded-xl ${isSelected ? 'bg-purple-500/30 text-white' : 'bg-white/5 text-gray-400'} flex items-center justify-center shrink-0">
            <i data-lucide="${item.icon || 'terminal'}" class="w-3.5 h-3.5 ${item.color || ''}"></i>
          </div>
          <span class="text-xs font-semibold truncate ${isSelected ? 'text-white font-bold' : ''}">${safeTitle}</span>
        </div>
        <span class="text-[10px] font-mono font-medium text-gray-400 shrink-0 ml-2 px-2 py-0.5 bg-white/5 rounded-lg border border-white/5">${safeCat}</span>
      </div>
    `;
  }).join('');

  if (typeof renderLucideIcons === 'function') renderLucideIcons();
  else if (typeof lucide !== 'undefined' && lucide.createIcons) try { lucide.createIcons(); } catch(e) {}

  scrollSelectedCommandIntoView();
}

function setCommandPaletteHover(index) {
  commandPaletteSelectedIndex = index;
  const items = document.querySelectorAll('#command-palette-results > div');
  items.forEach((el, i) => {
    if (i === index) {
      el.className = 'flex items-center justify-between p-2.5 px-3 rounded-2xl transition cursor-pointer bg-purple-600/30 border border-purple-500/50 text-white shadow-sm';
    } else {
      el.className = 'flex items-center justify-between p-2.5 px-3 rounded-2xl transition cursor-pointer hover:bg-white/5 text-gray-300 border border-transparent';
    }
  });
}

function handleCommandPaletteKeydown(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (commandPaletteFilteredItems.length > 0) {
      commandPaletteSelectedIndex = (commandPaletteSelectedIndex + 1) % commandPaletteFilteredItems.length;
      renderCommandPaletteResults();
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (commandPaletteFilteredItems.length > 0) {
      commandPaletteSelectedIndex = (commandPaletteSelectedIndex - 1 + commandPaletteFilteredItems.length) % commandPaletteFilteredItems.length;
      renderCommandPaletteResults();
    }
  } else if (e.key === 'Enter') {
    e.preventDefault();
    executeCommandPaletteItem(commandPaletteSelectedIndex);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeCommandPalette();
  }
}

function scrollSelectedCommandIntoView() {
  const selectedEl = document.getElementById(`cmd-item-${commandPaletteSelectedIndex}`);
  if (selectedEl) {
    selectedEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function executeCommandPaletteItem(index) {
  const item = commandPaletteFilteredItems[index];
  if (!item) return;
  closeCommandPalette();
  if (typeof triggerHapticFeedback === 'function') triggerHapticFeedback('medium');
  if (typeof item.action === 'function') {
    try {
      item.action();
    } catch (e) {
      console.error('[CommandPalette] Execution error:', e);
    }
  }
}

// Global Keyboard Shortcut: Strg+K / Cmd+K
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const modal = document.getElementById('command-palette-modal') || document.getElementById('modal-command-palette');
      if (modal && !modal.classList.contains('hidden')) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }
    }
  });
}

const CommandPalette = {
  open: openCommandPalette,
  close: closeCommandPalette,
  toggle: () => {
    const modal = document.getElementById('command-palette-modal');
    if (modal && !modal.classList.contains('hidden')) {
      closeCommandPalette();
    } else {
      openCommandPalette();
    }
  },
  getActions: getCommandPaletteActions
};

if (typeof window !== 'undefined') {
  window.CommandPalette = CommandPalette;
  window.getCommandPaletteActions = getCommandPaletteActions;
  window.openCommandPalette = openCommandPalette;
  window.closeCommandPalette = closeCommandPalette;
  window.executeCommandPaletteItem = executeCommandPaletteItem;
  window.setCommandPaletteHover = setCommandPaletteHover;
}
if (typeof globalThis !== 'undefined') {
  globalThis.CommandPalette = CommandPalette;
  globalThis.openCommandPalette = openCommandPalette;
  globalThis.closeCommandPalette = closeCommandPalette;
}
