
/**
 * @file app-tasks.js
 * @module KanbanBoardController
 * @description
 * Kernlogik und Rendering-Engine des Kanban-Boards:
 * - Reaktives Rendering der Spalten und Aufgabenkarten (Personal & Work Workspace)
 * - Aufgaben-Lebenszyklus: Erstellen, Inline-Editieren, Abhaken, Löschen & Wiederherstellen
 * - Drag & Drop Sortierung für Spalten und Aufgabenkarten (Desktop & Touch)
 * - Kontextmenü für Fokus-Timer, Micro-Steps und visuelle Priorisierung
 * - Integrierte Kalender-Terminverwaltung und Erinnerungs-Trigger
 */

let inlineEditingTaskInfo = null;
let openTaskMenuMeta = null;
let taskMenuCloseTimer = null;

var escapeHtml = (typeof escapeHtml === 'function')
  ? escapeHtml
  : function(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

if (typeof window !== 'undefined' && !window.openTaskAddColumns) {
  window.openTaskAddColumns = {};
}
if (typeof globalThis !== 'undefined' && !globalThis.openTaskAddColumns) {
  globalThis.openTaskAddColumns = {};
}

/**
 * Plant das automatische Schließen des Aufgaben-Kontextmenüs nach einer kurzen Verzögerung.
 */
function scheduleCloseTaskMenu(delay = 240) {
  if (taskMenuCloseTimer) clearTimeout(taskMenuCloseTimer);
  taskMenuCloseTimer = setTimeout(() => {
    closeTaskOptionsMenu();
  }, delay);
}

function cancelCloseTaskMenu() {
  if (taskMenuCloseTimer) {
    clearTimeout(taskMenuCloseTimer);
    taskMenuCloseTimer = null;
  }
}

function startTaskTimerByIndex(colId, index, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  try {
    const curItems = (typeof getCurrentWorkspaceItems === 'function') ? getCurrentWorkspaceItems() : {};
    const taskItem = curItems[colId]?.[index];
    const taskTitle = typeof taskItem === 'object' && taskItem ? (taskItem.task || taskItem.title || taskItem.name || '') : String(taskItem || '');
    
    if (typeof linkTaskToTimer === 'function') {
      linkTaskToTimer(taskTitle, colId, index);
    }
    if (typeof startTimer === 'function') {
      startTimer();
    }
    if (typeof showToast === 'function') {
      showToast(`⏱️ Timer gestartet: "${taskTitle || 'Aufgabe'}"`);
    }
  } catch (e) {
    console.warn('[Tasks] Error starting task timer:', e);
  }
}
window.startTaskTimerByIndex = startTaskTimerByIndex;

function toggleTaskOptionsMenu(colId, index, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  const existing = document.getElementById('task-context-dropdown');
  if (openTaskMenuMeta && openTaskMenuMeta.colId === colId && openTaskMenuMeta.index === index && existing && !existing.classList.contains('hidden')) {
    closeTaskOptionsMenu(true);
    return;
  }
  openTaskOptionsMenu(colId, index, event ? event.currentTarget : null);
}
window.toggleTaskOptionsMenu = toggleTaskOptionsMenu;

function closeTaskOptionsMenu(force = false) {
  cancelCloseTaskMenu();
  const el = document.getElementById('task-context-dropdown');
  if (!force && el) {
    try {
      if (el.matches(':hover')) return;
    } catch (e) {}
  }
  if (el) el.classList.add('hidden');
  if (typeof syncHeaderToolsMenuState === 'function') syncHeaderToolsMenuState();
  else if (typeof window !== 'undefined' && typeof window.syncHeaderToolsMenuState === 'function') window.syncHeaderToolsMenuState();
  openTaskMenuMeta = null;
}
window.closeTaskOptionsMenu = closeTaskOptionsMenu;

function toggleTimerSubmenu(triggerBtn, colId, index) {
  const container = triggerBtn ? triggerBtn.parentElement : document.getElementById('task-context-dropdown');
  if (!container) return;
  const submenu = container.querySelector('.timer-submenu');
  if (!submenu) return;
  submenu.classList.toggle('hidden');
}
window.toggleTimerSubmenu = toggleTimerSubmenu;

function openTaskOptionsMenu(colId, index, anchorBtn) {
  cancelCloseTaskMenu();
  openTaskMenuMeta = { colId, index };
  let menu = document.getElementById('task-context-dropdown');
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'task-context-dropdown';
    document.body.appendChild(menu);
  }

  menu.onmouseenter = cancelCloseTaskMenu;
  menu.onmouseleave = scheduleCloseTaskMenu;

  const curItems = getCurrentWorkspaceItems();
  const rawTask = curItems[colId]?.[index];
  if (!rawTask) return;
  const taskObj = typeof rawTask === 'object' ? rawTask : { task: rawTask };
  const taskColor = taskObj.color || 'none';
  const taskTitle = typeof taskObj === 'object' ? (taskObj.task || taskObj.title || taskObj.name || '') : String(taskObj || '');
  const safeTaskTitle = String(taskTitle).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

  menu.className = 'fixed z-[999999] w-[165px] p-2 bg-[#141422]/98 border border-white/20 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col gap-0.5 text-xs text-gray-200 custom-scrollbar';
  
  menu.innerHTML = `
    <!-- Steps, Timer & Chronometer ganz oben -->
    <button class="btn-task-menu-steps flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-[var(--accent-light)] hover:text-white transition cursor-pointer text-left font-medium" title="Schritte & Unteraufgaben aufklappen">
      <i data-lucide="footprints" class="w-3.5 h-3.5 text-[var(--accent-light)]"></i>
      <span>Steps</span>
    </button>
    <button ${safeOnClick('toggleTimerSubmenu', ['$this', colId, index])} class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-amber-300 hover:text-amber-200 transition cursor-pointer text-left font-medium" title="Fokus-Timer für diese Aufgabe starten">
      <i data-lucide="timer" class="w-3.5 h-3.5 text-amber-400"></i>
      <span>Timer</span>
    </button>
    <div class="timer-submenu hidden absolute right-0 mt-1 w-[120px] bg-[#141422]/95 border border-white/20 rounded-lg shadow-lg z-10">
      <button ${safeOnClick('startTaskTimerByIndex;closeTaskOptionsMenu', [[colId, index, '$event', 5], [true]])} class="block w-full text-left px-2 py-1 text-sm text-amber-200 hover:bg-white/10">5 min</button>
      <button ${safeOnClick('startTaskTimerByIndex;closeTaskOptionsMenu', [[colId, index, '$event', 10], [true]])} class="block w-full text-left px-2 py-1 text-sm text-amber-200 hover:bg-white/10">10 min</button>
      <button ${safeOnClick('startTaskTimerByIndex;closeTaskOptionsMenu', [[colId, index, '$event', 15], [true]])} class="block w-full text-left px-2 py-1 text-sm text-amber-200 hover:bg-white/10">15 min</button>
    </div>
    <button ${safeOnClick('startTaskChronometer;closeTaskOptionsMenu', [[colId, index, '$event'], [true]])} class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-emerald-400 hover:text-emerald-300 transition cursor-pointer text-left font-medium" title="Chronometer / Stoppuhr starten (offene Zeiterfassung)">
      <i data-lucide="watch" class="w-3.5 h-3.5 text-emerald-400"></i>
      <span>Chrono</span>
    </button>
    
    <div class="h-[1px] bg-white/10 my-0.5"></div>

    <!-- Standard-Aktionen -->
    <button ${safeOnClick('editTaskInline;closeTaskOptionsMenu', [[colId, index, '$event'], [true]])} class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-gray-200 hover:text-white transition cursor-pointer text-left font-medium">
      <i data-lucide="edit-3" class="w-3.5 h-3.5 text-purple-400"></i>
      <span>${tr({ de: 'Bearbeiten', en: 'Edit', fr: 'Modifier', it: 'Modifica', es: 'Editar', el: 'Επεξεργασία' })}</span>
    </button>
    <button ${safeOnClick('deleteTask;closeTaskOptionsMenu', [[colId, index, '$event'], [true]])} class="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-red-500/20 text-rose-400 hover:text-rose-300 transition cursor-pointer text-left font-medium">
      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
      <span>${tr({ de: 'Löschen', en: 'Delete', fr: 'Supprimer', it: 'Elimina', es: 'Eliminar', el: 'Διαγραφή' })}</span>
    </button>

    <div class="h-[1px] bg-white/10 my-0.5"></div>

    <!-- Farbpalette (unten, extra klein & dezent) -->
    <div class="px-1.5 pt-0.5 pb-0.5">
      <span class="text-[8px] font-bold text-purple-300 uppercase tracking-wider block mb-1">${tr({ de: 'Farbe 🎨', en: 'Color 🎨', fr: 'Couleur 🎨', it: 'Colore 🎨', es: 'Color 🎨', el: 'Χρώma 🎨' })}</span>
      <div class="flex items-center gap-1 justify-between">
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'none', '$event'], [true]])} aria-label="${tr({ de: 'Standard', en: 'Default', fr: 'Par défaut', it: 'Predefinito', es: 'Por defecto', el: 'Προεπιλογή' })}" class="w-3 h-3 rounded-full border border-gray-400 bg-transparent hover:scale-125 transition cursor-pointer ${taskColor === 'none' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Standard', en: 'Default', fr: 'Par défaut', it: 'Predefinito', es: 'Por defecto', el: 'Προεπιλογή' })}"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'rose', '$event'], [true]])} aria-label="${tr({ de: 'Rot', en: 'Red', fr: 'Rouge', it: 'Rosso', es: 'Rojo', el: 'Κόκκινο' })}" class="w-3 h-3 rounded-full bg-rose-500 hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'rose' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Rot', en: 'Red', fr: 'Rouge', it: 'Rosso', es: 'Rojo', el: 'Κόκκινο' })}"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'orange', '$event'], [true]])} aria-label="${tr({ de: 'Orange', en: 'Orange', fr: 'Orange', it: 'Arancione', es: 'Naranja', el: 'Πορτοκαλί' })}" class="w-3 h-3 rounded-full bg-orange-500 hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'orange' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Orange', en: 'Orange', fr: 'Orange', it: 'Arancione', es: 'Naranja', el: 'Πορτοκαλί' })}"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'cyan', '$event'], [true]])} aria-label="Cyan" class="w-3 h-3 rounded-full bg-[#00f2ff] hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'cyan' ? 'ring-1 ring-white' : ''}" title="Cyan"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'emerald', '$event'], [true]])} aria-label="${tr({ de: 'Grün', en: 'Green', fr: 'Vert', it: 'Verde', es: 'Verde', el: 'Πράσινο' })}" class="w-3 h-3 rounded-full bg-[#00ff66] hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'emerald' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Grün', en: 'Green', fr: 'Vert', it: 'Verde', es: 'Verde', el: 'Πράσινο' })}"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'sky', '$event'], [true]])} aria-label="${tr({ de: 'Blau', en: 'Blue', fr: 'Bleu', it: 'Blu', es: 'Azul', el: 'Μπλε' })}" class="w-3 h-3 rounded-full bg-sky-500 hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'sky' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Blau', en: 'Blue', fr: 'Bleu', it: 'Blu', es: 'Azul', el: 'Μπλε' })}"></button>
        <button ${safeOnClick('setTaskColor;closeTaskOptionsMenu', [[colId, index, 'purple', '$event'], [true]])} aria-label="${tr({ de: 'Lila', en: 'Purple', fr: 'Violet', it: 'Viola', es: 'Morado', el: 'Μωβ' })}" class="w-3 h-3 rounded-full bg-purple-500 hover:scale-125 transition cursor-pointer shadow-sm ${taskColor === 'purple' ? 'ring-1 ring-white' : ''}" title="${tr({ de: 'Lila', en: 'Purple', fr: 'Violet', it: 'Viola', es: 'Morado', el: 'Μωβ' })}"></button>
      </div>
    </div>
  `;

  const stepsBtn = menu.querySelector('.btn-task-menu-steps');
  if (stepsBtn) {
    stepsBtn.onclick = (e) => {
      if (e) {
        try { e.stopPropagation(); e.preventDefault(); } catch (err) {}
      }
      openTaskStepsModal(colId, index, e, taskTitle);
      closeTaskOptionsMenu(true);
    };
  }

  if (anchorBtn) {
    const rect = anchorBtn.getBoundingClientRect();
    const menuWidth = 165;
    const menuHeight = 265;
    let left = rect.right - menuWidth;
    if (left < 10) left = 10;
    if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;

    let top = rect.bottom + 4;
    if (top + menuHeight > window.innerHeight - 10) {
      top = Math.max(10, rect.top - menuHeight - 4);
    }
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.maxHeight = 'min(90vh, 320px)';
    menu.style.overflowY = 'auto';
  }
  menu.classList.remove('hidden');
  renderLucideIcons();
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('task-context-dropdown');
    if (menu && !menu.classList.contains('hidden')) {
      if (!menu.contains(e.target) && !e.target.closest('button[onclick*="toggleTaskOptionsMenu"]')) {
        closeTaskOptionsMenu(true);
      }
    }
    const popover = document.getElementById('popover-add-list');
    if (popover && !popover.classList.contains('hidden')) {
      if (!popover.contains(e.target) && !e.target.closest('#btn-add-list-top') && !e.target.closest('button[onclick*="toggleAddListPopover"]') && !e.target.closest('button[onclick*="openAddListInline"]')) {
        popover.classList.add('hidden');
      }
    }
  });
}

const TASK_COLOR_MAP = {
  rose:     { border: 'border-l-[#f472b6]', bg: 'bg-[#f472b6]/12', text: 'text-[#f472b6]', iconColor: 'text-[#f472b6]' }, 
  orange:   { border: 'border-l-[#fb923c]', bg: 'bg-[#fb923c]/12', text: 'text-[#fb923c]', iconColor: 'text-[#fb923c]' }, 
  cyan:     { border: 'border-l-[#89cff0]', bg: 'bg-[#89cff0]/12', text: 'text-[#89cff0]', iconColor: 'text-[#89cff0]' }, 
  emerald:  { border: 'border-l-[#4ade80]', bg: 'bg-[#4ade80]/12', text: 'text-[#4ade80]', iconColor: 'text-[#4ade80]' }, 
  sky:      { border: 'border-l-[#60a5fa]', bg: 'bg-[#60a5fa]/12', text: 'text-[#60a5fa]', iconColor: 'text-[#60a5fa]' }, 
  purple:   { border: 'border-l-[#c084fc]', bg: 'bg-[#c084fc]/12', text: 'text-[#c084fc]', iconColor: 'text-[#c084fc]' }, 
  magenta:  { border: 'border-l-[#f472b6]', bg: 'bg-[#f472b6]/12', text: 'text-[#f472b6]', iconColor: 'text-[#f472b6]' },
  gold:     { border: 'border-l-[#fbbf24]', bg: 'bg-[#fbbf24]/12', text: 'text-[#fbbf24]', iconColor: 'text-[#fbbf24]' },
  mint:     { border: 'border-l-[#2dd4bf]', bg: 'bg-[#2dd4bf]/12', text: 'text-[#2dd4bf]', iconColor: 'text-[#2dd4bf]' },
  lavender: { border: 'border-l-[#a78bfa]', bg: 'bg-[#a78bfa]/12', text: 'text-[#a78bfa]', iconColor: 'text-[#a78bfa]' },
  amber:    { border: 'border-l-[#fb923c]', bg: 'bg-[#fb923c]/12', text: 'text-[#fb923c]', iconColor: 'text-[#fb923c]' }, 
  none:     { border: 'border-l-gray-600',  bg: 'bg-white/5',      text: 'text-gray-200',   iconColor: '' }
};

function getSemanticTaskStyle(taskText, category = '', explicitColor = 'none') {
  if (explicitColor && explicitColor !== 'none' && TASK_COLOR_MAP[explicitColor]) {
    return TASK_COLOR_MAP[explicitColor];
  }
  const raw = String(taskText || '').trim();
  const norm = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // 1. Health / Meds / Doctor -> Cyber Rose
  if (/medi|pill|tablett|vitam|pharm|arzt|doctor|therap|apothek|klinik|krank|gesund|comprim|docteur|medecin|sante|pastill|farmac|salud|pastigl|pillol|dottore|salute|φαρμακ|χαπι|γιατρ|υγει/.test(norm)) {
    return TASK_COLOR_MAP.rose;
  }
  // 2. Sport / Fitness / Workout -> Leuchtendes Ampelgrün
  if (/sport|gym|fit|train|workout|run|laufen|walk|gehen|jogging|dehn|stretch|beweg|yoga|schwimm|exercise|jog|move|swim|entrain|courir|march|etir|nag|deport|gimnas|entren|corr|camin|estir|nad|palestr|allen|cammin|nuot|σπορ|γυμναστ|προπον|τρεξ|περπατ|γιoγκ|κολυμβ/.test(norm)) {
    return TASK_COLOR_MAP.emerald;
  }
  // 3. Teeth / Facial Hygiene -> Electric Cyan
  if (/zahn|zahne|brush|teeth|tooth|dent|gesicht|face|mouth|bross|visage|dient|cepill|cara|spazzol|viso|faccia|δοντ|βουρτσ|προσωπ/.test(norm)) {
    return TASK_COLOR_MAP.cyan;
  }
  // 4. Shower / Bath / Wellness -> Ice Sky Blue
  if (/dusch|shower|bath|bad|waschbecken|sink|wash|douch|bain|lavab|duch|ban|docc|bagn|lavand|ντους|μπανι/.test(norm)) {
    return TASK_COLOR_MAP.sky;
  }
  // 5. Food / Cooking / Kitchen / Meal -> Sunset Neon Orange
  if (/koch|cook|essen|food|rezept|meal|dinner|lunch|breakfast|fruhstuck|herd|oven|fridge|kuehl|kuhl|geschirr|spul|dish|abwasch|plate|bread|egg|coffee|brot|eier|kaffee|cuisin|manger|repas|diner|dejeuner|four|frigo|vaissell|pain|oeuf|cafe|cocin|comer|comida|cena|almuerz|desayun|horno|never|plato|vajill|pan|huevo|caffe|cucin|mangia|pasto|colazion|piatt|stovigl|pane|uov|μαγειρ|φαγητ|γευμ|δειπν|πρωιν|πιατ|ψωμ|καφε/.test(norm)) {
    return TASK_COLOR_MAP.orange;
  }
  // 6. Vacuuming / Mopping / Deep Clean -> Neon Magenta
  if (/saugen|vacu|staubsaug|wisch|mop|clean|putz|klo|toilet|wc|vater|sweep|wipe|reinigen|nettoy|menag|propr|limpi|freg|aseo|puliz|pulir|σκουπ|καθαρισ|τουαλετ/.test(norm)) {
    return TASK_COLOR_MAP.magenta;
  }
  // 7. Laundry / Washing Clothes -> Cyber Lavender
  if (/wasche|wasch|laundry|aufhang|clothes|shirt|cloth|iron|hang|buegeln|kleidung|waesche|lessiv|ling|repass|vetement|colad|rop|planch|bucat|panni|vestit|stirar|μπουγαδ|πλυντ|ρουχ/.test(norm)) {
    return TASK_COLOR_MAP.lavender;
  }
  // 8. Dusting / Tidy / Organization -> Cyan/Sky
  if (/staub|dust|aufraum|tidy|organi|sortier|ranger|ordenar|riordinar|τακτοποι/.test(norm)) {
    return TASK_COLOR_MAP.sky;
  }
  // 9. Trash / Bottles / Recycling -> Signal Coral / Rose
  if (/mull|trash|pfand|bottle|recycle|abfall|entsorg|garbage|waste|bin|poub|dechet|bouteill|basur|desech|botell|recicl|spazzatur|rifiut|bottigl|ricicl|σκουπιδ|απορριμ|μπουκαλ|ανακυκλ/.test(norm)) {
    return TASK_COLOR_MAP.rose;
  }
  // 10. Bed / Sheets / Sleep -> Cyber Gold
  if (/bett|bed|schlaf|sleep|bettwasche|drap|sheet|mattress|lit|dormir|sommeil|cam|saban|suen|lett|lenzuol|sonno|κρεβατ|σεντον|υπν/.test(norm)) {
    return TASK_COLOR_MAP.gold;
  }
  // 11. Air / Ventilation / Plants -> Mint Green
  if (/luft|wind|luften|breath|pflanz|plant|bloom|garten|ventil|aerer|ventilar|ventilare|φυτ|αερισ/.test(norm)) {
    return TASK_COLOR_MAP.mint;
  }
  // 12. Work / Code / Study / Exam -> Cyber Violet
  if (/arbeit|work|job|code|programm|dev|stud|uni|lernen|learn|book|buch|les|klausur|exam|modul|project|task|write|schreib|boulot|etud|universit|apprendr|livr|lir|examen|projet|ecrir|trabaj|empleo|codig|estudi|universid|aprend|libr|leer|proyect|escrib|lavor|impieg|codic|impar|legg|esame|progett|scriv|εργασι|δουλει|κωδικ|σπουδ|μαθ|βιβλι|διαβασ|εξετασ|γραφ/.test(norm)) {
    return TASK_COLOR_MAP.purple;
  }
  // 13. Shopping / Supermarket -> Sunset Orange
  if (/einkauf|shop|buy|kauf|supermarkt|store|grocery|market|markt|cours|achet|supermarch|magasin|compr|supermercad|tiend|mercad|spes|acquist|supermercat|negozi|ψωνι|αγορ|σουπερμαρκετ|μαγαζ/.test(norm)) {
    return TASK_COLOR_MAP.orange;
  }

  // Column defaults with diversity
  if (category === 'daily' || category === 'work_focus') return TASK_COLOR_MAP.cyan;
  if (category === 'weekly' || category === 'work_in_progress') return TASK_COLOR_MAP.magenta;
  if (category === 'todo' || category === 'work_backlog') return TASK_COLOR_MAP.sky;
  if (category === 'done' || category === 'work_done') return TASK_COLOR_MAP.emerald;
  if (category === 'termine' || category === 'study_submissions') return TASK_COLOR_MAP.gold;
  if (category === 'notes') return TASK_COLOR_MAP.purple;
  if (category === 'occasionally') return TASK_COLOR_MAP.mint;

  return TASK_COLOR_MAP.sky;
}

const NEON_SYNTAX_CYCLE = ['rose', 'sky', 'emerald', 'cyan', 'purple', 'orange'];

function setTaskColor(columnId, index, color, e) {
  if (e) e.stopPropagation();
  saveHistory();
  const curItems = getCurrentWorkspaceItems();
  if (!curItems[columnId] || !curItems[columnId][index]) return;
  const current = curItems[columnId][index];
  if (typeof current === 'object') {
    if (color === 'none') {
      delete curItems[columnId][index].color;
    } else {
      curItems[columnId][index].color = color;
    }
    curItems[columnId][index].updatedAt = new Date().toISOString();
  } else {
    curItems[columnId][index] = (typeof ensureItemIdentity === 'function') 
      ? ensureItemIdentity({ task: current, color: color === 'none' ? undefined : color }, `task_${columnId}`)
      : { task: current, color: color === 'none' ? undefined : color };
  }
  saveState();
  renderApp();
}
window.setTaskColor = setTaskColor;

// saveCategoriesOrder handled by state.js

// Löscht eine Spalte und öffnet danach die Spalten-Verwaltung erneut (ersetzt Inline-.then()).
function deleteColumnAndReopenManager(columnId) {
  return Promise.resolve(deleteColumn(columnId)).then(() => openColumnsManagerModal());
}
if (typeof window !== 'undefined') window.deleteColumnAndReopenManager = deleteColumnAndReopenManager;

function getActiveCategoriesOrder() {
  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (ws === 'study') {
    return (typeof window !== 'undefined' && window.studyCategoriesOrder) ? window.studyCategoriesOrder : (studyCategoriesOrder || (typeof STUDY_CATEGORIES_ORDER !== 'undefined' ? STUDY_CATEGORIES_ORDER : []));
  }
  if (ws === 'work') {
    return (typeof window !== 'undefined' && window.workCategoriesOrder) ? window.workCategoriesOrder : (workCategoriesOrder || (typeof WORK_CATEGORIES_ORDER !== 'undefined' ? WORK_CATEGORIES_ORDER : []));
  }
  return (typeof window !== 'undefined' && window.categoriesOrder) ? window.categoriesOrder : (categoriesOrder || (typeof CATEGORIES_ORDER !== 'undefined' ? CATEGORIES_ORDER : []));
}

function toggleAddListPopover(e, forceState = null) {
  if (e) e.stopPropagation();
  const popover = document.getElementById('popover-add-list');
  if (!popover) return;
  const isHidden = popover.classList.contains('hidden');
  const shouldOpen = forceState !== null ? forceState : isHidden;

  if (shouldOpen) {
    popover.classList.remove('hidden');
    const input = document.getElementById('input-new-list-title');
    if (input) {
      input.value = '';
      input.onkeydown = (ev) => {
        if (ev.key === 'Enter') submitNewListTop();
        if (ev.key === 'Escape') toggleAddListPopover(null, false);
      };
      setTimeout(() => input.focus(), 40);
    }
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, popover);
  } else {
    popover.classList.add('hidden');
  }
}

function submitNewListTop() {
  const input = document.getElementById('input-new-list-title');
  const iconSelect = document.getElementById('select-new-list-icon');
  if (!input) return;
  const title = input.value.trim();
  if (!title) {
    input.focus();
    return;
  }
  const icon = iconSelect ? iconSelect.value : 'layers';
  const targetList = getActiveCategoriesOrder();
  const colId = `custom_${Date.now()}`;

  saveHistory();
  targetList.push([colId, icon, title, true]);
  const curItems = getCurrentWorkspaceItems();
  if (!curItems[colId]) curItems[colId] = [];

  toggleAddListPopover(null, false);
  saveCategoriesOrder();
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();

  if (typeof setMobileCategory === 'function') {
    setMobileCategory(colId);
  }

  showToast(tr({
    de: `Neue Karte "${title}" erstellt! 📋`,
    en: `New list "${title}" created! 📋`,
    es: `¡Nueva lista "${title}" creada! 📋`,
    fr: `Nouvelle liste "${title}" créée ! 📋`,
    it: `Nuova lista "${title}" creata! 📋`,
    el: `Νέα λίστα "${title}" δημιουργήθηκε! 📋`
  }), { undo: true });
}

// Aliases for compatibility
function openAddListInline(focusInput = true) {
  toggleAddListPopover(null, true);
}
function cancelAddListInline() {
  toggleAddListPopover(null, false);
}
function submitAddListInline() {
  submitNewListTop();
}

let openColumnOptionsMenuId = null;
let columnMenuCloseTimer = null;
// Per Klick geöffnetes Spaltenmenü bleibt offen, bis außerhalb geklickt oder eine Aktion gewählt wird
let columnMenuPinned = false;

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (ev) => {
    if (!columnMenuPinned) return;
    const dd = document.getElementById('column-options-dropdown');
    if (!dd) { columnMenuPinned = false; return; }
    const target = ev.target;
    if (dd.contains(target)) return;
    if (target && target.closest && target.closest('.column-options-btn')) return;
    closeColumnOptionsMenu(true);
  }, true);
}

function cancelCloseColumnOptionsMenu() {
  if (columnMenuCloseTimer) {
    clearTimeout(columnMenuCloseTimer);
    columnMenuCloseTimer = null;
  }
}

function scheduleCloseColumnOptionsMenu(delay = 250) {
  cancelCloseColumnOptionsMenu();
  if (columnMenuPinned) return;
  columnMenuCloseTimer = setTimeout(() => {
    closeColumnOptionsMenu();
  }, delay);
}

function closeColumnOptionsMenu(force = false) {
  cancelCloseColumnOptionsMenu();
  const existing = document.getElementById('column-options-dropdown');
  if (!force && existing) {
    try {
      if (existing.matches(':hover')) return;
    } catch (e) {}
  }
  if (existing) existing.remove();
  openColumnOptionsMenuId = null;
  columnMenuPinned = false;
}

function openColumnOptionsMenu(colId, btnEl, viaClick = false) {
  cancelCloseColumnOptionsMenu();
  // Solange ein Menü per Klick festgehalten ist, öffnet Überfahren kein anderes Menü
  if (columnMenuPinned && !viaClick) return;
  if (openColumnOptionsMenuId === colId && document.getElementById('column-options-dropdown')) {
    return;
  }
  closeColumnOptionsMenu();
  openColumnOptionsMenuId = colId;

  const btn = btnEl || null;
  const activeOrder = getActiveCategoriesOrder();
  const entry = (activeOrder || []).find(([id]) => id === colId);
  const listTitle = (entry && entry[2]) || t(colId);
  const curItems = getCurrentWorkspaceItems();
  const isDone = colId === 'done';
  const taskCount = isDone ? (getCurrentWorkspaceDone() || []).length : (curItems[colId] || []).length;

  const dropdown = document.createElement('div');
  dropdown.id = 'column-options-dropdown';
  dropdown.className = 'fixed z-[100000] w-48 bg-[#12111a]/95 border border-white/15 rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.75)] backdrop-blur-2xl p-1.5 text-xs text-gray-200 animate-fade-in divide-y divide-white/[0.08] space-y-1';
  dropdown.onmouseenter = cancelCloseColumnOptionsMenu;
  dropdown.onmouseleave = () => scheduleCloseColumnOptionsMenu(200);
  // Wahl einer Aktion schließt das Menü (Capture-Phase, weil Aktionen stopPropagation aufrufen)
  dropdown.addEventListener('click', (ev) => {
    const actionBtn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (actionBtn && dropdown.contains(actionBtn)) {
      setTimeout(() => {
        if (document.getElementById('column-options-dropdown') === dropdown) closeColumnOptionsMenu(true);
      }, 0);
    }
  }, true);

  let actionsHtml = '';
  let cleaningMenuHtml = '';
  if (colId === 'weekly' || colId === 'work_in_progress') {
    cleaningMenuHtml = `
      <div class="py-0.5 pb-1 border-b border-white/10">
        <button onclick="if(typeof openCleaningGuideModal === 'function') openCleaningGuideModal(); closeColumnOptionsMenu();" class="w-full px-2 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 hover:text-emerald-100 font-bold transition flex items-center justify-between cursor-pointer border border-emerald-500/30">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-sm">🧹</span>
            <span class="truncate font-bold">${tr({ de: 'Putz-Guide & Routinen', en: 'Cleaning Guide & Routines', fr: 'Guide de ménage', it: 'Guida pulizie', es: 'Guía de limpieza', el: 'Οδηγός καθαρισμού' })}</span>
          </div>
          <span class="text-[9px] font-mono px-1 py-0.5 rounded bg-emerald-500/40 text-emerald-200 shrink-0 ml-1">4 Levels ↗</span>
        </button>
      </div>
    `;
  }
  if (isDone) {
    actionsHtml = `
      <div class="py-0.5 space-y-0.5">
        <button ${safeOnClick('clearCompletedInColumn', [colId, '$event'])} class="w-full px-2 py-1.5 rounded-xl hover:bg-emerald-500/15 text-emerald-300 hover:text-emerald-200 transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="check-check" class="w-3.5 h-3.5 text-emerald-400 shrink-0"></i>
          <span>${tr({ de: 'Erledigte aufräumen', en: 'Clear completed', fr: 'Nettoyer les terminées', it: 'Pulisci completate', es: 'Limpiar completadas', el: 'Καθαρισμός ολοκληρωμένων' })}</span>
        </button>
        <button ${safeOnClick('archiveColumnTasks', [colId, '$event'])} class="w-full px-2 py-1.5 rounded-xl hover:bg-white/10 hover:text-white transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="archive" class="w-3.5 h-3.5 text-cyan-400 shrink-0"></i>
          <span>${tr({ de: 'Archivieren', en: 'Archive', fr: 'Archiver', it: 'Archivia', es: 'Archivar', el: 'Αρχειοθέτηση' })}</span>
        </button>
        <button ${safeOnClick('clearColumnTasks', [colId, '$event'])} class="w-full px-2 py-1.5 rounded-xl hover:bg-rose-500/15 text-rose-300 hover:text-rose-200 transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="eraser" class="w-3.5 h-3.5 text-rose-400 shrink-0"></i>
          <span>${tr({ de: 'Karte leeren', en: 'Clear card', fr: 'Vider la carte', it: 'Svuota scheda', es: 'Vaciar tarjeta', el: 'Άδειασμα κάρτας' })}</span>
        </button>
      </div>
    `;
  } else {
    actionsHtml = `
      ${cleaningMenuHtml}
      <div class="py-0.5 space-y-0.5">
        <button ${safeOnClick('archiveColumnTasks', [colId, '$event'])} class="w-full px-2 py-1.5 rounded-xl hover:bg-white/10 hover:text-white transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="archive" class="w-3.5 h-3.5 text-cyan-400 shrink-0"></i>
          <span>${tr({ de: 'Archivieren', en: 'Archive', fr: 'Archiver', it: 'Archivia', es: 'Archivar', el: 'Αρχειοθέτηση' })}</span>
        </button>
        <button ${safeOnClick('clearColumnTasks', [colId, '$event'])} class="w-full px-2 py-1.5 rounded-xl hover:bg-rose-500/15 text-rose-300 hover:text-rose-200 transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="eraser" class="w-3.5 h-3.5 text-rose-400 shrink-0"></i>
          <span>${tr({ de: 'Karte leeren', en: 'Clear card', fr: 'Vider la carte', it: 'Svuota scheda', es: 'Vaciar tarjeta', el: 'Άδειασμα κάρτας' })}</span>
        </button>
      </div>
      <div class="py-0.5 space-y-0.5">
        <button ${safeOnClick('renameColumn;closeColumnOptionsMenu', [[colId, '$event'], []])} class="w-full px-2 py-1.5 rounded-xl hover:bg-white/10 hover:text-white transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="edit-3" class="w-3.5 h-3.5 text-[#c084fc] shrink-0"></i>
          <span>${tr({ de: 'Umbenennen', en: 'Rename', fr: 'Renommer', it: 'Rinomina', es: 'Renombrar', el: 'Μετονομασία' })}</span>
        </button>
        <button ${safeOnClick('deleteColumn;closeColumnOptionsMenu', [[colId, '$event'], []])} class="w-full px-2 py-1.5 rounded-xl hover:bg-rose-500/15 text-rose-300 hover:text-rose-200 transition flex items-center gap-2 text-left cursor-pointer">
          <i data-lucide="trash-2" class="w-3.5 h-3.5 text-rose-400 shrink-0"></i>
          <span>${tr({ de: 'Spalte entfernen', en: 'Remove column', fr: 'Supprimer la carte', it: 'Rimuovi colonna', es: 'Eliminar tarjeta', el: 'Αφαίρεση στήλης' })}</span>
        </button>
      </div>
    `;
  }

  const colHeaderTheme = (typeof COLUMN_THEMES !== 'undefined' && COLUMN_THEMES[colId]) ? COLUMN_THEMES[colId].color : 'text-purple-300';
  dropdown.innerHTML = `
    <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between">
      <span class="truncate max-w-[120px] ${colHeaderTheme}">${escapeHtml(listTitle)}</span>
      <span class="text-cyan-300 font-mono text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/10 border border-cyan-500/25">${taskCount}</span>
    </div>
    ${actionsHtml}
  `;

  document.body.appendChild(dropdown);
  if (typeof renderLucideIcons === 'function') renderLucideIcons(false, dropdown);

  if (btn) {
    const rect = btn.getBoundingClientRect();
    const dropdownRect = dropdown.getBoundingClientRect();
    let top = rect.bottom + 6;
    let left = rect.right - dropdownRect.width;

    if (left < 10) left = 10;
    if (left + dropdownRect.width > window.innerWidth - 10) {
      left = window.innerWidth - dropdownRect.width - 10;
    }
    if (top + dropdownRect.height > window.innerHeight - 10) {
      top = rect.top - dropdownRect.height - 6;
    }

    dropdown.style.top = `${Math.max(10, top)}px`;
    dropdown.style.left = `${Math.max(10, left)}px`;
  }
}

function toggleColumnOptionsMenu(colId, e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const isOpen = openColumnOptionsMenuId === colId && document.getElementById('column-options-dropdown');
  if (isOpen && columnMenuPinned) {
    // Zweiter Klick auf ⋮ schließt das festgehaltene Menü
    closeColumnOptionsMenu(true);
    return;
  }
  if (!isOpen) {
    const btn = e ? e.currentTarget : null;
    openColumnOptionsMenu(colId, btn, true);
  }
  // Per Hover geöffnet oder neu geöffnet: Klick hält das Menü offen
  cancelCloseColumnOptionsMenu();
  columnMenuPinned = !!document.getElementById('column-options-dropdown');
}

async function clearColumnTasks(colId, e) {
  if (e) e.stopPropagation();
  closeColumnOptionsMenu();
  const curItems = getCurrentWorkspaceItems();
  const isDone = colId === 'done';
  const taskList = isDone ? (getCurrentWorkspaceDone() || []) : (curItems[colId] || []);
  const taskCount = taskList.length;
  if (taskCount === 0) {
    showToast(tr({ de: 'Die Karte ist bereits leer! ℹ️', en: 'List is already empty! ℹ️', fr: 'La liste est déjà vide ! ℹ️', it: 'La lista è già vuota! ℹ️', es: '¡La lista ya está vacía! ℹ️', el: 'Η λίστα είναι ήδη άδεια! ℹ️' }));
    return;
  }
  
  const activeOrder = getActiveCategoriesOrder();
  const entry = (activeOrder || []).find(([id]) => id === colId);
  const listTitle = (entry && entry[2]) || t(colId);

  let entityUnitDe = taskCount === 1 ? 'Aufgabe' : 'Aufgaben';
  let entityUnitEn = taskCount === 1 ? 'task' : 'tasks';
  let entityUnitFr = taskCount === 1 ? 'tâche' : 'tâches';
  let entityUnitIt = taskCount === 1 ? 'attività' : 'attività';
  let entityUnitEs = taskCount === 1 ? 'tarea' : 'tareas';
  let entityUnitEl = taskCount === 1 ? 'εργασία' : 'εργασίες';

  if (colId === 'notes') {
    entityUnitDe = taskCount === 1 ? 'Notiz' : 'Notizen';
    entityUnitEn = taskCount === 1 ? 'note' : 'notes';
    entityUnitFr = taskCount === 1 ? 'note' : 'notes';
    entityUnitIt = taskCount === 1 ? 'nota' : 'note';
    entityUnitEs = taskCount === 1 ? 'nota' : 'notas';
    entityUnitEl = taskCount === 1 ? 'σημείωση' : 'σημειώσεις';
  } else if (colId === 'termine') {
    entityUnitDe = taskCount === 1 ? 'Termin' : 'Termine';
    entityUnitEn = taskCount === 1 ? 'appointment' : 'appointments';
    entityUnitFr = taskCount === 1 ? 'rendez-vous' : 'rendez-vous';
    entityUnitIt = taskCount === 1 ? 'appuntamento' : 'appuntamenti';
    entityUnitEs = taskCount === 1 ? 'cita' : 'citas';
    entityUnitEl = taskCount === 1 ? 'ραντεβού' : 'ραντεβού';
  } else if (isDone) {
    entityUnitDe = taskCount === 1 ? 'erledigter Eintrag' : 'erledigte Einträge';
    entityUnitEn = taskCount === 1 ? 'completed item' : 'completed items';
    entityUnitFr = taskCount === 1 ? 'élément terminé' : 'éléments terminés';
    entityUnitIt = taskCount === 1 ? 'elemento completato' : 'elementi completati';
    entityUnitEs = taskCount === 1 ? 'elemento completado' : 'elementos completados';
    entityUnitEl = taskCount === 1 ? 'ολοκληρωμένο στοιχείο' : 'ολοκληρωμένα στοιχεία';
  }

  saveHistory(`Spalte geleert: "${listTitle}" (${taskCount} ${entityUnitDe})`);
  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (typeof trackCategoryClear === 'function') {
    trackCategoryClear(colId, ws, taskList);
  }
  if (isDone) {
    if (ws === 'study') {
      state.studyDone = [];
    } else if (ws === 'work') {
      state.workDone = [];
    } else {
      state.done = [];
    }
  } else {
    curItems[colId] = [];
  }
  
  saveState();
  if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
    cloudSyncEngine.triggerImmediatePush();
  }
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof updateZenView === 'function') updateZenView();

  showToast(tr({
    de: `Spalte "${listTitle}" geleert (${taskCount} ${entityUnitDe}) 🗑️`,
    en: `Column "${listTitle}" cleared (${taskCount} ${entityUnitEn}) 🗑️`,
    fr: `Colonne "${listTitle}" vidée (${taskCount} ${entityUnitFr}) 🗑️`,
    it: `Colonna "${listTitle}" svuotata (${taskCount} ${entityUnitIt}) 🗑️`,
    es: `Columna "${listTitle}" vaciada (${taskCount} ${entityUnitEs}) 🗑️`,
    el: `Η στήλη "${listTitle}" άδειασε (${taskCount} ${entityUnitEl}) 🗑️`
  }), { undo: true, duration: 5000 });
}

async function archiveColumnTasks(colId, e) {
  if (e) e.stopPropagation();
  closeColumnOptionsMenu();
  const curItems = getCurrentWorkspaceItems();
  const isDone = colId === 'done';
  const taskList = isDone ? (getCurrentWorkspaceDone() || []) : (curItems[colId] || []);
  const taskCount = taskList.length;
  if (taskCount === 0) {
    showToast(tr({
      de: colId === 'notes' ? 'Keine Notizen zum Archivieren vorhanden! ℹ️' : (colId === 'termine' ? 'Keine Termine zum Archivieren vorhanden! ℹ️' : 'Keine Aufgaben zum Archivieren vorhanden! ℹ️'),
      en: colId === 'notes' ? 'No notes to archive! ℹ️' : (colId === 'termine' ? 'No appointments to archive! ℹ️' : 'No tasks to archive! ℹ️'),
      fr: colId === 'notes' ? 'Aucune note à archiver ! ℹ️' : (colId === 'termine' ? 'Aucun rendez-vous à archiver ! ℹ️' : 'Aucune tâche à archiver ! ℹ️'),
      it: colId === 'notes' ? 'Nessuna nota da archiviare! ℹ️' : (colId === 'termine' ? 'Nessun appuntamento da archiviare! ℹ️' : 'Nessuna attività da archiviare! ℹ️'),
      es: colId === 'notes' ? '¡No hay notas para archivar! ℹ️' : (colId === 'termine' ? '¡No hay citas para archivar! ℹ️' : '¡No hay tareas para archivar! ℹ️'),
      el: colId === 'notes' ? 'Δεν υπάρχουν σημειώσεις για αρχειοθέτηση! ℹ️' : (colId === 'termine' ? 'Δεν υπάρχουν ραντεβού για αρχειοθέτηση! ℹ️' : 'Δεν υπάρχουν εργασίες για αρχειοθέτηση! ℹ️')
    }));
    return;
  }
  
  const activeOrder = getActiveCategoriesOrder();
  const entry = (activeOrder || []).find(([id]) => id === colId);
  const listTitle = (entry && entry[2]) || t(colId);

  let entityUnitDe = taskCount === 1 ? 'Aufgabe' : 'Aufgaben';
  let entityUnitEn = taskCount === 1 ? 'task' : 'tasks';
  let entityUnitFr = taskCount === 1 ? 'tâche' : 'tâches';
  let entityUnitIt = taskCount === 1 ? 'attività' : 'attività';
  let entityUnitEs = taskCount === 1 ? 'tarea' : 'tareas';
  let entityUnitEl = taskCount === 1 ? 'εργασία' : 'εργασίες';

  if (colId === 'notes') {
    entityUnitDe = taskCount === 1 ? 'Notiz' : 'Notizen';
    entityUnitEn = taskCount === 1 ? 'note' : 'notes';
    entityUnitFr = taskCount === 1 ? 'note' : 'notes';
    entityUnitIt = taskCount === 1 ? 'nota' : 'note';
    entityUnitEs = taskCount === 1 ? 'nota' : 'notas';
    entityUnitEl = taskCount === 1 ? 'σημείωση' : 'σημειώσεις';
  } else if (colId === 'termine') {
    entityUnitDe = taskCount === 1 ? 'Termin' : 'Termine';
    entityUnitEn = taskCount === 1 ? 'appointment' : 'appointments';
    entityUnitFr = taskCount === 1 ? 'rendez-vous' : 'rendez-vous';
    entityUnitIt = taskCount === 1 ? 'appuntamento' : 'appuntamenti';
    entityUnitEs = taskCount === 1 ? 'cita' : 'citas';
    entityUnitEl = taskCount === 1 ? 'ραντεβού' : 'ραντεβού';
  } else if (isDone) {
    entityUnitDe = taskCount === 1 ? 'erledigter Eintrag' : 'erledigte Einträge';
    entityUnitEn = taskCount === 1 ? 'completed item' : 'completed items';
    entityUnitFr = taskCount === 1 ? 'élément terminé' : 'éléments terminés';
    entityUnitIt = taskCount === 1 ? 'elemento completato' : 'elementi completati';
    entityUnitEs = taskCount === 1 ? 'elemento completado' : 'elementos completados';
    entityUnitEl = taskCount === 1 ? 'ολοκληρωμένο στοιχείο' : 'ολοκληρωμένα στοιχεία';
  }

  saveHistory(`Archiviert: "${listTitle}" (${taskCount} ${entityUnitDe})`);
  if (!Array.isArray(state.archive)) state.archive = [];
  
  const now = new Date();
  const dateStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  taskList.forEach(item => {
    const text = typeof item === 'object' ? (item.task || item.name || '') : String(item);
    if (text) {
      state.archive.push({
        task: text,
        origin: colId,
        date: dateStr,
        time: timeStr,
        archivedAt: now.toISOString()
      });
    }
  });

  if (isDone) {
    const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
    if (ws === 'study') state.studyDone = [];
    else if (ws === 'work') state.workDone = [];
    else state.done = [];
  } else {
    curItems[colId] = [];
  }

  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof updateZenView === 'function') updateZenView();

  showToast(tr({
    de: `${taskCount} ${entityUnitDe} aus "${listTitle}" ins Archiv verschoben 📦`,
    en: `${taskCount} ${entityUnitEn} from "${listTitle}" moved to archive 📦`,
    fr: `${taskCount} ${entityUnitFr} de "${listTitle}" archivé(s) 📦`,
    it: `${taskCount} ${entityUnitIt} da "${listTitle}" archiviati 📦`,
    es: `${taskCount} ${entityUnitEs} de "${listTitle}" archivado(s) 📦`,
    el: `${taskCount} ${entityUnitEl} από "${listTitle}" αρχειοθετήθηκαν 📦`
  }), { undo: true, duration: 5000 });
}

function clearCompletedInColumn(colId, e) {
  if (e) e.stopPropagation();
  closeColumnOptionsMenu();
  if (colId === 'done') {
    clearColumnTasks(colId, e);
    return;
  }
  const curItems = getCurrentWorkspaceItems();
  const list = curItems[colId] || [];
  const completedIndices = [];
  list.forEach((item, idx) => {
    if (typeof item === 'object' && (item.completed === true || item.status === 'stattgefunden' || item.checked === true)) {
      completedIndices.push(idx);
    }
  });
  
  if (completedIndices.length === 0) {
    const doneList = getCurrentWorkspaceDone() || [];
    const doneFromCol = doneList.filter(d => d.origin === colId);
    if (doneFromCol.length > 0) {
      saveHistory();
      const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
      doneFromCol.forEach(item => {
        if (typeof trackItemDeletion === 'function') {
          trackItemDeletion(item, 'done', ws);
        }
      });
      if (ws === 'work') {
        state.workDone = (state.workDone || []).filter(d => d.origin !== colId);
      } else {
        state.done = (state.done || []).filter(d => d.origin !== colId);
      }
      saveState();
      if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
        cloudSyncEngine.triggerImmediatePush();
      }
      renderApp();
      showToast(tr({
        de: `${doneFromCol.length} erledigte Einträge von "${t(colId)}" aufgeräumt 🧹`,
        en: `${doneFromCol.length} completed items of "${t(colId)}" cleared 🧹`
      }), { undo: true, duration: 5000 });
      return;
    }
    showToast(tr({
      de: colId === 'termine' ? 'Keine vergangenen Termine zum Aufräumen gefunden ℹ️' : (colId === 'notes' ? 'Keine Notizen zum Aufräumen gefunden ℹ️' : 'Keine erledigten Aufgaben zum Aufräumen gefunden ℹ️'),
      en: colId === 'termine' ? 'No passed appointments found to clear ℹ️' : (colId === 'notes' ? 'No notes found to clear ℹ️' : 'No completed tasks found to clear ℹ️'),
      fr: colId === 'termine' ? 'Aucun rendez-vous passé trouvé à nettoyer ℹ️' : (colId === 'notes' ? 'Aucune note trouvée à nettoyer ℹ️' : 'Aucune tâche terminée trouvée à nettoyer ℹ️'),
      it: colId === 'termine' ? 'Nessun appuntamento passato trovato da eliminare ℹ️' : (colId === 'notes' ? 'Nessuna nota trovata da eliminare ℹ️' : 'Nessuna attività completata trovata da eliminare ℹ️'),
      es: colId === 'termine' ? 'No se encontraron citas pasadas para limpiar ℹ️' : (colId === 'notes' ? 'No se encontraron notas para limpiar ℹ️' : 'No se encontraron tareas completadas para limpiar ℹ️'),
      el: colId === 'termine' ? 'Δεν βρέθηκαν ολοκληρωμένα ραντεβού για εκκαθάριση ℹ️' : (colId === 'notes' ? 'Δεν βρέθηκαν σημειώσεις για εκκαθάριση ℹ️' : 'Δεν βρέθηκαν ολοκληρωμένες εργασίες για εκκαθάριση ℹ️')
    }));
    return;
  }

  const activeOrder = getActiveCategoriesOrder();
  const entry = (activeOrder || []).find(([id]) => id === colId);
  const listTitle = (entry && entry[2]) || t(colId);
  const entityName = colId === 'termine' ? 'abgeschlossene Termine' : (colId === 'notes' ? 'Notizen' : 'erledigte Aufgaben');
  saveHistory(`Aufgeräumt: "${listTitle}" (${completedIndices.length} ${entityName})`);

  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  const removedTasks = list.filter((item, idx) => completedIndices.includes(idx));
  removedTasks.forEach(item => {
    if (typeof trackItemDeletion === 'function') {
      trackItemDeletion(item, colId, ws);
    }
  });
  curItems[colId] = list.filter((item, idx) => !completedIndices.includes(idx));
  saveState();
  if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
    cloudSyncEngine.triggerImmediatePush();
  }
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof updateZenView === 'function') updateZenView();

  showToast(tr({
    de: `${completedIndices.length} ${colId === 'termine' ? 'abgeschlossene Termine' : (colId === 'notes' ? 'Notizen' : 'erledigte Aufgaben')} aufgeräumt 🧹`,
    en: `${completedIndices.length} ${colId === 'termine' ? 'completed appointments' : (colId === 'notes' ? 'notes' : 'completed tasks')} cleared 🧹`,
    fr: `${completedIndices.length} ${colId === 'termine' ? 'rendez-vous terminés' : (colId === 'notes' ? 'notes' : 'tâches terminées')} nettoyé(e)s 🧹`,
    it: `${completedIndices.length} ${colId === 'termine' ? 'appuntamenti completati' : (colId === 'notes' ? 'note' : 'attività completate')} rimossi 🧹`,
    es: `${completedIndices.length} ${colId === 'termine' ? 'citas completadas' : (colId === 'notes' ? 'notas' : 'tareas completadas')} limpiadas 🧹`,
    el: `${completedIndices.length} ${colId === 'termine' ? 'ολοκληρωμένα ραντεβού' : (colId === 'notes' ? 'σημειώσεις' : 'ολοκληρωμένες εργασίες')} καθαρίστηκαν 🧹`
  }), { undo: true, duration: 5000 });
}

let columnsDropdownCloseTimer = null;

function cancelCloseColumnsDropdown() {
  if (columnsDropdownCloseTimer) {
    clearTimeout(columnsDropdownCloseTimer);
    columnsDropdownCloseTimer = null;
  }
}

function scheduleCloseColumnsDropdown(delay = 280) {
  cancelCloseColumnsDropdown();
  columnsDropdownCloseTimer = setTimeout(() => {
    closeColumnsDropdown();
  }, delay);
}

function toggleColumnsDropdown(e) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const wsDropdown = document.getElementById('dropdown-header-workspace');
  if (wsDropdown) wsDropdown.classList.add('hidden');

  const dropdown = document.getElementById('dropdown-manage-columns');
  if (!dropdown) {
    openColumnsManagerModal();
    return;
  }
  if (dropdown.classList.contains('hidden')) {
    openColumnsDropdown();
  } else {
    closeColumnsDropdown(true);
  }
}

function closeColumnsDropdown(force = true) {
  cancelCloseColumnsDropdown();
  const dropdown = document.getElementById('dropdown-manage-columns');
  if (!force) {
    const btn = document.getElementById('btn-board-columns');
    try {
      if (dropdown && dropdown.matches(':hover')) return;
      if (btn && btn.matches(':hover')) return;
    } catch (e) {}
  }
  if (dropdown) dropdown.classList.add('hidden');
}

function openColumnsDropdown(triggerEl) {
  cancelCloseColumnsDropdown();
  const wsDropdown = document.getElementById('dropdown-header-workspace');
  if (wsDropdown) wsDropdown.classList.add('hidden');

  const dropdown = document.getElementById('dropdown-manage-columns');
  if (!dropdown) {
    openColumnsManagerModal();
    return;
  }

  renderColumnsDropdownContent(dropdown);
  dropdown.classList.remove('hidden');
  if (typeof renderLucideIcons === 'function') renderLucideIcons(false, dropdown);

  const titleInput = dropdown.querySelector('#manage-columns-new-title');
  if (titleInput && triggerEl && triggerEl._autoFocusInput) {
    setTimeout(() => titleInput.focus(), 50);
  }
}

function renderColumnsDropdownContent(dropdown) {
  if (!dropdown) dropdown = document.getElementById('dropdown-manage-columns');
  if (!dropdown) return;

  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  const activeOrder = getActiveCategoriesOrder();
  const activeIds = new Set((activeOrder || []).map(([id]) => id));
  
  let allPossibleColumns = [];
  if (ws === 'study') {
    allPossibleColumns = [
      ['study_focus', 'target', t('study_focus')],
      ['study_modules', 'book-open', t('study_modules')],
      ['study_submissions', 'clock', t('study_submissions')],
      ['study_deep', 'brain', t('study_deep')],
      ['done', 'check-circle', t('done')],
      ['termine', 'calendar', t('termine')],
      ['notes', 'file-text', t('notes')]
    ];
  } else if (ws === 'work') {
    allPossibleColumns = [
      ['work_focus', 'target', t('work_focus')],
      ['work_in_progress', 'zap', t('work_in_progress')],
      ['work_waiting', 'hourglass', t('work_waiting')],
      ['work_backlog', 'folder-kanban', t('work_backlog')],
      ['done', 'check-circle', t('done')],
      ['termine', 'clock', t('termine')],
      ['notes', 'sticky-note', t('notes')]
    ];
  } else {
    allPossibleColumns = [
      ['daily', 'sun', t('daily')],
      ['weekly', 'home', t('weekly')],
      ['todo', 'list-todo', t('todo')],
      ['done', 'check-circle-2', t('done')],
      ['termine', 'calendar', t('termine')],
      ['notes', 'file-text', t('notes')],
      ['occasionally', 'clock', t('occasionally')]
    ];
  }

  (activeOrder || []).forEach(([id, icon, title, isCustom]) => {
    if ((isCustom || String(id).startsWith('custom_')) && !allPossibleColumns.some(([cid]) => cid === id)) {
      allPossibleColumns.push([id, icon || 'layers', title || id, true]);
    }
  });

  const curItems = getCurrentWorkspaceItems();
  let wsName = tr({ de: 'Arbeitsbereich: Privat 🏠', en: 'Workspace: Personal 🏠', fr: 'Espace : Personnel 🏠', it: 'Spazio: Personale 🏠', es: 'Espacio: Personal 🏠', el: 'Χώρος: Προσωπικός 🏠' });
  if (ws === 'study') wsName = tr({ de: 'Arbeitsbereich: Studium 🎓', en: 'Workspace: Study 🎓', fr: 'Espace : Études 🎓', it: 'Spazio: Studio 🎓', es: 'Espacio: Estudio 🎓', el: 'Χώρος: Σπουδές 🎓' });
  else if (ws === 'work') wsName = tr({ de: 'Arbeitsbereich: Arbeit 💼', en: 'Workspace: Work 💼', fr: 'Espace : Travail 💼', it: 'Spazio: Lavoro 💼', es: 'Espacio: Trabajo 💼', el: 'Χώρος: Εργασία 💼' });

  dropdown.innerHTML = `
    <div class="flex items-center justify-between pb-2 border-b border-white/10">
      <div class="flex items-center gap-2">
        <div class="w-6 h-6 rounded-lg bg-purple-500/20 border border-purple-500/35 flex items-center justify-center text-purple-300">
          <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
        </div>
        <div>
          <h3 class="font-display font-bold text-xs text-purple-300">${tr({ de: 'Karten verwalten', en: 'Manage Cards', es: 'Gestionar tarjetas', fr: 'Gérer les cartes', it: 'Gestisci schede', el: 'Διαχείριση καρτών' })}</h3>
          <p class="text-[10px] text-cyan-300/80">${wsName}</p>
        </div>
      </div>
      <button onclick="closeColumnsDropdown()" class="w-5 h-5 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-gray-400 hover:text-white flex items-center justify-center text-xs font-bold transition cursor-pointer">✕</button>
    </div>

    <!-- NEUE LISTE ANLEGEN INLINE FORM -->
    <div class="p-2.5 bg-purple-500/10 border border-purple-500/25 rounded-xl space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
          <i data-lucide="plus-circle" class="w-3.5 h-3.5 text-purple-400"></i>
          <span>${tr({ de: 'Neue Karte hinzufügen', en: 'Add new card', fr: 'Ajouter une nouvelle carte', it: 'Aggiungi nuova scheda', es: 'Añadir nueva tarjeta', el: 'Προσθήκη νέας κάρτας' })}</span>
        </span>
      </div>
      <div class="flex items-center gap-1.5">
        <input id="manage-columns-new-title" type="text" placeholder="${tr({ de: 'Name der Karte...', en: 'Card name...', fr: 'Nom de la carte...', it: 'Nome della scheda...', es: 'Nombre de la tarjeta...', el: 'Όνομα κάρτας...' })}" class="flex-1 px-2.5 py-1.5 bg-black/40 border border-purple-500/30 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400" onkeydown="if(event.key==='Enter') submitAddListFromManager()">
        <select id="manage-columns-new-icon" class="px-2 py-1.5 bg-black/40 border border-purple-500/30 rounded-lg text-xs text-purple-200 focus:outline-none focus:border-purple-400 cursor-pointer">
          <option value="layers">📑 Karte</option>
          <option value="target">🎯 Fokus</option>
          <option value="zap">⚡ Sprint</option>
          <option value="book-open">📚 Studium</option>
          <option value="graduation-cap">🎓 Uni</option>
          <option value="brain">🧠 Deep Work</option>
          <option value="check-circle-2">✅ Done</option>
          <option value="flame">🔥 Wichtig</option>
          <option value="heart">❤️ Leben</option>
          <option value="briefcase">💼 Projekt</option>
          <option value="calendar">📅 Termine</option>
          <option value="lightbulb">💡 Gewohnheit</option>
        </select>
        <button onclick="submitAddListFromManager()" class="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>

    <!-- SPALTEN LISTE -->
    <div class="space-y-1 max-h-[min(55vh,450px)] overflow-y-auto custom-scrollbar pr-1">
      ${allPossibleColumns.map(([id, icon, title, isCustom]) => {
        const isVisible = activeIds.has(id);
        const count = id === 'done' ? (getCurrentWorkspaceDone() || []).length : (curItems[id] || []).length;
        return `
          <div class="flex items-center justify-between p-1.5 rounded-lg ${isVisible ? 'bg-white/5 border border-white/10' : 'bg-transparent border border-transparent opacity-60 hover:opacity-100'} transition">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-5 h-5 rounded flex items-center justify-center ${isVisible ? 'text-purple-300' : 'text-gray-500'}">
                <i data-lucide="${escapeHtml(icon || 'layers')}" class="w-3.5 h-3.5"></i>
              </span>
              <span class="text-xs font-medium text-gray-200 truncate max-w-[150px]">${escapeHtml(title)}</span>
              <span class="text-[9px] font-mono text-gray-400">(${count})</span>
            </div>
            <div class="flex items-center gap-1">
              <button ${safeOnClick('toggleColumnVisibility', [id])} class="px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${isVisible ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30' : 'bg-white/10 text-gray-400 hover:text-white'}">
                ${isVisible ? tr({ de: 'Aktiv', en: 'Active', fr: 'Actif', it: 'Attivo', es: 'Activo', el: 'Ενεργό' }) : tr({ de: 'Ausgeblendet', en: 'Hidden', fr: 'Masqué', it: 'Nascosto', es: 'Oculto', el: 'Κρυφό' })}
              </button>
              ${isCustom ? `
                <button ${safeOnClick('deleteColumn', [id, '$event'])} class="p-1 text-gray-400 hover:text-rose-400 transition" title="${tr({ de: 'Löschen', en: 'Delete', fr: 'Supprimer', it: 'Elimina', es: 'Eliminar', el: 'Διαγραφή' })}">
                  <i data-lucide="trash-2" class="w-3 h-3"></i>
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- FOOTER ACTIONS -->
    <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <button onclick="resetColumnsToDefault()" class="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-medium text-gray-300 hover:text-white transition cursor-pointer flex items-center gap-1" title="${tr({ de: 'Standard-Karten wiederherstellen', en: 'Restore default cards', es: 'Restaurar tarjetas predeterminadas', fr: 'Restaurer les cartes par défaut', it: 'Ripristina schede predefinite', el: 'Επαναφορά προεπιλεγμένων καρτών' })}">
          <i data-lucide="rotate-ccw" class="w-3 h-3 text-amber-400"></i>
          <span>${tr({ de: 'Standard', en: 'Default', fr: 'Défaut', it: 'Predefinito', es: 'Predeterminado', el: 'Προεπιλογή' })}</span>
        </button>
        <button onclick="handleClearAllLists(); closeColumnsDropdown();" class="px-2 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-400/50 rounded-lg text-[10px] font-medium text-rose-300 hover:text-rose-200 transition cursor-pointer flex items-center gap-1" title="${tr({ de: 'Alle Aufgaben in den Karten leeren', en: 'Clear all tasks in cards', fr: 'Vider toutes les tâches dans les cartes', it: 'Svuota tutte le attività nelle schede', es: 'Vaciar todas las tareas en las tarjetas', el: 'Εκκαθάριση όλων των εργασιών στις κάρτες' })}">
          <i data-lucide="eraser" class="w-3 h-3 text-rose-400"></i>
          <span>${tr({ de: 'Karten leeren', en: 'Clear cards', fr: 'Vider les cartes', it: 'Svuota schede', es: 'Vaciar tarjetas', el: 'Εκκαθάριση καρτών' })}</span>
        </button>
      </div>
      <button onclick="closeColumnsDropdown()" class="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] rounded-lg shadow transition cursor-pointer">
        ${tr({ de: 'Fertig', en: 'Done', fr: 'Terminé', it: 'Fatto', es: 'Listo', el: 'Τέλος' })}
      </button>
    </div>
  `;
}

function submitAddListFromManager() {
  const input = document.getElementById('manage-columns-new-title') || document.getElementById('input-new-list-title');
  const iconSelect = document.getElementById('manage-columns-new-icon') || document.getElementById('select-new-list-icon');
  if (!input) return;
  const title = input.value.trim();
  if (!title) {
    input.focus();
    return;
  }
  const icon = iconSelect ? iconSelect.value : 'layers';
  let currentTargetList = getActiveCategoriesOrder();
  const colId = `custom_${Date.now()}`;

  saveHistory();
  currentTargetList.push([colId, icon, title, true]);

  // Ensure arrays exist in state items
  const curItems = getCurrentWorkspaceItems();
  if (curItems && !curItems[colId]) {
    curItems[colId] = [];
  }
  if (state) {
    const ws = state.activeWorkspace || 'private';
    if (ws === 'study') {
      if (!state.studyItems) state.studyItems = {};
      if (!state.studyItems[colId]) state.studyItems[colId] = [];
    } else if (ws === 'work') {
      if (!state.workItems) state.workItems = {};
      if (!state.workItems[colId]) state.workItems[colId] = [];
    } else {
      if (!state.items) state.items = {};
      if (!state.items[colId]) state.items[colId] = [];
    }
  }

  saveCategoriesOrder();
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();

  if (typeof setMobileCategory === 'function') {
    setMobileCategory(colId);
  }

  showToast(tr({
    de: `Neue Karte "${title}" erstellt! 📋`,
    en: `New list "${title}" created! 📋`,
    es: `¡Nueva lista "${title}" creada! 📋`,
    fr: `Nouvelle liste "${title}" créée ! 📋`,
    it: `Nuova lista "${title}" creata! 📋`,
    el: `Νέα λίστα "${title}" δημιουργήθηκε! 📋`
  }), { undo: true });

  const dropdown = document.getElementById('dropdown-manage-columns');
  if (dropdown && !dropdown.classList.contains('hidden')) {
    renderColumnsDropdownContent(dropdown);
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, dropdown);
  }

  const modal = document.getElementById('modal-manage-columns');
  if (modal && !modal.classList.contains('hidden')) {
    openColumnsManagerModal();
  }
}

function openColumnsManagerModal() {
  let modal = document.getElementById('modal-manage-columns');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-manage-columns';
    modal.className = 'fixed inset-0 z-[150000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in';
    document.body.appendChild(modal);
  }

  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  const activeOrder = getActiveCategoriesOrder();
  const activeIds = new Set((activeOrder || []).map(([id]) => id));
  
  let allPossibleColumns = [];
  if (ws === 'study') {
    allPossibleColumns = [
      ['study_focus', 'target', t('study_focus')],
      ['study_modules', 'book-open', t('study_modules')],
      ['study_submissions', 'clock', t('study_submissions')],
      ['study_deep', 'brain', t('study_deep')],
      ['done', 'check-circle', t('done')],
      ['termine', 'calendar', t('termine')],
      ['notes', 'file-text', t('notes')]
    ];
  } else if (ws === 'work') {
    allPossibleColumns = [
      ['work_focus', 'target', t('work_focus')],
      ['work_in_progress', 'zap', t('work_in_progress')],
      ['work_waiting', 'hourglass', t('work_waiting')],
      ['work_backlog', 'folder-kanban', t('work_backlog')],
      ['done', 'check-circle', t('done')],
      ['termine', 'clock', t('termine')],
      ['notes', 'sticky-note', t('notes')]
    ];
  } else {
    allPossibleColumns = [
      ['daily', 'sun', t('daily')],
      ['weekly', 'home', t('weekly')],
      ['todo', 'list-todo', t('todo')],
      ['done', 'check-circle-2', t('done')],
      ['termine', 'calendar', t('termine')],
      ['notes', 'file-text', t('notes')],
      ['occasionally', 'clock', t('occasionally')]
    ];
  }

  (activeOrder || []).forEach(([id, icon, title, isCustom]) => {
    if ((isCustom || String(id).startsWith('custom_')) && !allPossibleColumns.some(([cid]) => cid === id)) {
      allPossibleColumns.push([id, icon || 'layers', title || id, true]);
    }
  });

  const curItems = getCurrentWorkspaceItems();
  let wsName = tr({ de: 'Arbeitsbereich: Privat 🏠', en: 'Workspace: Personal 🏠', fr: 'Espace : Personnel 🏠', it: 'Spazio: Personale 🏠', es: 'Espacio: Personal 🏠', el: 'Χώρος: Προσωπικός 🏠' });
  if (ws === 'study') wsName = tr({ de: 'Arbeitsbereich: Studium 🎓', en: 'Workspace: Study 🎓', fr: 'Espace : Études 🎓', it: 'Spazio: Studio 🎓', es: 'Espacio: Estudio 🎓', el: 'Χώρος: Σπουδές 🎓' });
  else if (ws === 'work') wsName = tr({ de: 'Arbeitsbereich: Arbeit 💼', en: 'Workspace: Work 💼', fr: 'Espace : Travail 💼', it: 'Spazio: Lavoro 💼', es: 'Espacio: Trabajo 💼', el: 'Χώρος: Εργασία 💼' });

  modal.innerHTML = `
    <div class="relative w-full max-w-md bg-[#121118]/95 border border-white/15 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl p-5 sm:p-6 text-white space-y-4">
      <div class="flex items-center justify-between pb-3 border-b border-white/10">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/35 flex items-center justify-center text-purple-300">
            <i data-lucide="sliders" class="w-4 h-4"></i>
          </div>
          <div>
            <h3 class="font-display font-black text-sm text-purple-300">${tr({ de: 'Karten verwalten & Karte hinzufügen', en: 'Manage Cards & Add Card', es: 'Gestionar tarjetas y añadir tarjeta', fr: 'Gérer les cartes et ajouter une carte', it: 'Gestisci schede e aggiungi scheda', el: 'Διαχείριση καρτών & προσθήκη κάρτας' })}</h3>
            <p class="text-[11px] text-cyan-300/80">${wsName}</p>
          </div>
        </div>
        <button onclick="closeColumnsManagerModal()" class="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-gray-400 hover:text-white flex items-center justify-center text-sm font-bold transition cursor-pointer">✕</button>
      </div>

      <!-- HARMONIOUS INLINE "NEUE LISTE ANLEGEN" SECTION -->
      <div class="p-3 bg-purple-500/10 border border-purple-500/25 rounded-2xl space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-purple-200 flex items-center gap-1.5">
            <i data-lucide="plus-circle" class="w-3.5 h-3.5 text-purple-400"></i>
            <span>${tr({ de: 'Neue Karte anlegen', en: 'Create New Card', fr: 'Créer une nouvelle carte', it: 'Crea nuova scheda', es: 'Crear nueva tarjeta', el: 'Δημιουργία νέας κάρτας' })}</span>
          </span>
        </div>
        <div class="flex items-center gap-2">
          <input id="manage-columns-new-title" type="text" placeholder="${tr({ de: 'Name der neuen Karte...', en: 'New card name...', fr: 'Nom de la nouvelle carte...', it: 'Nome della nuova scheda...', es: 'Nombre de la nueva tarjeta...', el: 'Όνομα νέας κάρτας...' })}"
            class="flex-1 min-w-0 px-2.5 py-1.5 bg-black/50 border border-white/15 focus:border-purple-400 text-white text-xs rounded-xl focus:outline-none placeholder:text-gray-500 shadow-inner font-medium"
            onkeydown="if(event.key === 'Enter') submitAddListFromManager();" />
          <select id="manage-columns-new-icon" class="px-2 py-1.5 bg-black/50 border border-white/15 text-xs text-gray-200 rounded-xl focus:outline-none focus:border-purple-400 cursor-pointer">
            <option value="layers">🗂️ Standard</option>
            <option value="list-todo">📝 Todo</option>
            <option value="sparkles">💡 Highlights</option>
            <option value="target">🎯 Fokus</option>
            <option value="zap">⚡ Sprint</option>
            <option value="book-open">📚 Studium</option>
            <option value="graduation-cap">🎓 Uni</option>
            <option value="brain">🧠 Deep Work</option>
            <option value="bookmark">🔖 Gemerkt</option>
            <option value="folder">📁 Projekt</option>
            <option value="heart">❤️ Wünsche</option>
            <option value="shopping-bag">🛍️ Shopping</option>
            <option value="code">💻 Code</option>
          </select>
          <button onclick="submitAddListFromManager()" class="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1 shrink-0">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            <span>${tr({ de: 'Hinzufügen', en: 'Add', fr: 'Ajouter', it: 'Aggiungi', es: 'Añadir', el: 'Προσθήκη' })}</span>
          </button>
        </div>
      </div>

      <div class="space-y-1.5 max-h-[280px] overflow-y-auto pr-1 custom-scrollbar">
        ${allPossibleColumns.map(([id, icon, label, isCustom]) => {
          const isActive = activeIds.has(id);
          const count = id === 'done' ? (getCurrentWorkspaceDone() || []).length : (curItems[id] || []).length;
          return `
            <div class="p-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 flex items-center justify-between gap-3 transition">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-purple-300 shrink-0">
                  <i data-lucide="${escapeHtml(icon || 'layers')}" class="w-3.5 h-3.5"></i>
                </span>
                <div class="truncate">
                  <div class="flex items-center gap-1.5">
                    <p class="text-xs font-bold text-gray-200 truncate">${escapeHtml(label)}</p>
                    ${isCustom ? `<span class="text-[9px] px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded font-medium border border-purple-500/30">Custom</span>` : ''}
                  </div>
                  <p class="text-[10px] text-gray-400 font-mono">${count} ${
                    id === 'notes' ? tr({ de: count === 1 ? 'Notiz' : 'Notizen', en: count === 1 ? 'note' : 'notes', fr: count === 1 ? 'note' : 'notes', it: count === 1 ? 'nota' : 'note', es: count === 1 ? 'nota' : 'notas', el: count === 1 ? 'σημείωση' : 'σημειώσεις' }) :
                    (id === 'termine' ? tr({ de: count === 1 ? 'Termin' : 'Termine', en: count === 1 ? 'appointment' : 'appointments', fr: count === 1 ? 'rendez-vous' : 'rendez-vous', it: count === 1 ? 'appuntamento' : 'appuntamenti', es: count === 1 ? 'cita' : 'citas', el: count === 1 ? 'ραντεβού' : 'ραντεβού' }) :
                    (id === 'done' ? tr({ de: count === 1 ? 'Eintrag' : 'Einträge', en: count === 1 ? 'item' : 'items', fr: count === 1 ? 'élément' : 'éléments', it: count === 1 ? 'elemento' : 'elementi', es: count === 1 ? 'elemento' : 'elementos', el: count === 1 ? 'στοιχείο' : 'στοιχεία' }) :
                    tr({ de: count === 1 ? 'Aufgabe' : 'Aufgaben', en: count === 1 ? 'task' : 'tasks', fr: count === 1 ? 'tâche' : 'tâches', it: count === 1 ? 'attività' : 'attività', es: count === 1 ? 'tarea' : 'tareas', el: count === 1 ? 'εργασία' : 'εργασίες' })))
                  }</p>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button ${safeOnClick('toggleColumnVisibility', [id])} class="px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${isActive ? 'bg-purple-600/30 text-purple-200 border border-purple-400/40 shadow-sm' : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'}">
                  <span>${isActive ? tr({ de: 'Aktiv ✓', en: 'Active ✓', fr: 'Actif ✓', it: 'Attivo ✓', es: 'Activo ✓', el: 'Ενεργό ✓' }) : tr({ de: 'Ausgeblendet', en: 'Hidden', fr: 'Masqué', it: 'Nascosto', es: 'Oculto', el: 'Κρυφό' })}</span>
                </button>
                ${isCustom ? `
                  <button ${safeOnClick('deleteColumnAndReopenManager', [id])} class="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/20 transition cursor-pointer" title="${tr({ de: 'Karte löschen', en: 'Delete card', fr: 'Supprimer la carte', it: 'Elimina scheda', es: 'Eliminar tarjeta', el: 'Διαγραφή κάρτας' })}">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
        <button onclick="resetColumnsToDefault()" class="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-medium text-gray-300 hover:text-white transition cursor-pointer flex items-center gap-1.5">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5 text-amber-400"></i>
          <span>${tr({ de: 'Standard wiederherstellen', en: 'Reset to default', fr: 'Rétablir par défaut', it: 'Ripristina predefiniti', es: 'Restablecer predeterminado', el: 'Επαναφορά προεπιλογών' })}</span>
        </button>
        <button onclick="closeColumnsManagerModal()" class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition cursor-pointer">
          ${tr({ de: 'Fertig', en: 'Done', fr: 'Terminé', it: 'Fatto', es: 'Listo', el: 'Τέλος' })}
        </button>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
  if (typeof renderLucideIcons === 'function') renderLucideIcons(false, modal);
}

function closeColumnsManagerModal() {
  const modal = document.getElementById('modal-manage-columns');
  if (modal) modal.classList.add('hidden');
}

function toggleColumnVisibility(colId) {
  let activeOrder = getActiveCategoriesOrder();
  const idx = activeOrder.findIndex(([id]) => id === colId);

  saveHistory();
  if (idx !== -1) {
    if (activeOrder.length <= 1) {
      showToast(tr({ de: 'Mindestens eine Spalte muss auf dem Board bleiben!', en: 'At least one column must stay on the board!', fr: 'Au moins une colonne doit rester sur le tableau !', it: 'Almeno una colonna deve rimanere sulla lavagna!', es: '¡Al menos una columna debe permanecer en el tablero!', el: 'Τουλάχιστον μία στήλη πρέπει να παραμείνει στον πίνακα!' }));
      return;
    }
    activeOrder.splice(idx, 1);
  } else {
    const defaultIconMap = {
      daily: 'sun', weekly: 'home', todo: 'list-todo', done: 'check-circle-2',
      termine: 'calendar', notes: 'file-text', occasionally: 'clock',
      work_focus: 'target', work_in_progress: 'zap', work_waiting: 'hourglass', work_backlog: 'folder-kanban',
      study_focus: 'target', study_modules: 'book-open', study_submissions: 'clock', study_deep: 'brain'
    };
    const icon = defaultIconMap[colId] || 'layers';
    activeOrder.push([colId, icon]);
  }

  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (ws === 'study') {
    studyCategoriesOrder = activeOrder;
    if (typeof window !== 'undefined') window.studyCategoriesOrder = activeOrder;
  } else if (ws === 'work') {
    workCategoriesOrder = activeOrder;
    if (typeof window !== 'undefined') window.workCategoriesOrder = activeOrder;
  } else {
    categoriesOrder = activeOrder;
    if (typeof window !== 'undefined') window.categoriesOrder = activeOrder;
  }

  saveCategoriesOrder();
  saveState();
  renderApp();

  const dropdown = document.getElementById('dropdown-manage-columns');
  if (dropdown && !dropdown.classList.contains('hidden')) {
    renderColumnsDropdownContent(dropdown);
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, dropdown);
  }

  const modal = document.getElementById('modal-manage-columns');
  if (modal && !modal.classList.contains('hidden')) {
    openColumnsManagerModal();
  }
  showToast(tr({ de: 'Karten-Ansicht aktualisiert ✨', en: 'Cards view updated ✨', es: 'Vista de tarjetas actualizada ✨', fr: 'Vue des cartes mise à jour ✨', it: 'Vista schede aggiornata ✨', el: 'Η προβολή καρτών ενημερώθηκε ✨' }), { undo: true });
}

function resetColumnsToDefault() {
  saveHistory();
  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (ws === 'study') {
    studyCategoriesOrder = [
      ['study_focus', 'target'],
      ['study_modules', 'book-open'],
      ['study_submissions', 'clock'],
      ['study_deep', 'brain'],
      ['done', 'check-circle'],
      ['notes', 'file-text'],
      ['termine', 'calendar']
    ];
    if (typeof window !== 'undefined') window.studyCategoriesOrder = studyCategoriesOrder;
  } else if (ws === 'work') {
    workCategoriesOrder = [
      ['work_focus', 'target'],
      ['work_in_progress', 'zap'],
      ['work_waiting', 'hourglass'],
      ['work_backlog', 'folder-kanban'],
      ['done', 'check-circle'],
      ['notes', 'sticky-note'],
      ['termine', 'clock']
    ];
    if (typeof window !== 'undefined') window.workCategoriesOrder = workCategoriesOrder;
  } else {
    categoriesOrder = [
      ['daily', 'sun'],
      ['weekly', 'home'],
      ['todo', 'list-todo'],
      ['done', 'check-circle-2'],
      ['notes', 'file-text'],
      ['termine', 'calendar'],
      ['occasionally', 'clock']
    ];
    if (typeof window !== 'undefined') window.categoriesOrder = categoriesOrder;
  }
  saveCategoriesOrder();
  saveState();
  renderApp();

  const dropdown = document.getElementById('dropdown-manage-columns');
  if (dropdown && !dropdown.classList.contains('hidden')) {
    renderColumnsDropdownContent(dropdown);
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, dropdown);
  }

  const modal = document.getElementById('modal-manage-columns');
  if (modal && !modal.classList.contains('hidden')) {
    openColumnsManagerModal();
  }
  showToast(tr({ de: 'Standard-Karten wiederhergestellt 🔄', en: 'Default cards restored 🔄', es: 'Tarjetas predeterminadas restauradas 🔄', fr: 'Cartes par défaut restaurées 🔄', it: 'Schede predefinite ripristinate 🔄', el: 'Προεπιλεγμένες κάρτες αποκαταστάθηκαν 🔄' }), { undo: true });
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const menu = document.getElementById('column-options-dropdown');
    if (menu && !menu.contains(e.target)) {
      const btn = e.target.closest('.column-options-btn');
      if (!btn) {
        closeColumnOptionsMenu();
      }
    }
  });
}

function renameColumn(colId, e) {
  if (e) e.stopPropagation();
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
  const entry = activeOrder.find(([id]) => id === colId);
  if (!entry) return;
  const currentTitle = entry[2] || t(colId);
  const newTitle = prompt(t('rename_column') || 'Karte umbenennen:', currentTitle);
  if (newTitle && newTitle.trim()) {
    saveHistory();
    entry[2] = newTitle.trim();
    entry[3] = true;
    saveCategoriesOrder();
    saveState();
    renderApp();
    showToast(tr({ de: 'Karte umbenannt ✏️', en: 'Card renamed ✏️', es: 'Lista renombrada ✏️', el: 'Η λίστα μετονομάστηκε ✏️', fr: 'Liste renommée ✏️', it: 'Lista rinominata ✏️' }));
  }
}

async function deleteColumn(colId, e) {
  if (e) e.stopPropagation();
  closeColumnOptionsMenu();
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
  const idx = activeOrder.findIndex(([id]) => id === colId);
  if (idx === -1) return;
  if (activeOrder.length <= 1) {
    showToast(tr({ de: 'Mindestens eine Spalte muss auf dem Board bleiben!', en: 'At least one column must stay on the board!', fr: 'Au moins une colonne doit rester sur le tableau !', it: 'Almeno una colonna deve rimanere sulla lavagna!', es: '¡Al menos una columna debe permanecer en el tablero!', el: 'Τουλάχιστον μία στήλη πρέπει να παραμείνει στον πίνακα!' }));
    return;
  }
  const entry = activeOrder[idx];
  const listTitle = entry[2] || t(colId);
  const curItems = getCurrentWorkspaceItems();
  const isDone = colId === 'done';
  const taskCount = isDone ? (getCurrentWorkspaceDone() || []).length : (curItems[colId] || []).length;
  
  const confirmMsg = tr({
    de: `Möchtest du die Karte "${listTitle}" wirklich vom Board entfernen?${taskCount > 0 ? ` (${taskCount} Aufgaben)` : ''}`,
    en: `Do you really want to remove list "${listTitle}"?${taskCount > 0 ? ` (${taskCount} tasks)` : ''}`,
    es: `¿Seguro que deseas eliminar la lista "${listTitle}"?`,
    fr: `Veux-tu vraiment supprimer la liste "${listTitle}" ?`,
    it: `Vuoi davvero eliminare la lista "${listTitle}"?`,
    el: `Θέλετε σίγουρα να διαγράψετε τη λίστα "${listTitle}";`
  });

  const confirmed = typeof showConfirmDialog === 'function' ? await showConfirmDialog({
    title: typeof tr === 'function' ? tr({ de: 'Karte entfernen?', en: 'Remove card?', fr: 'Supprimer la carte ?', it: 'Rimuovere la scheda?', es: '¿Eliminar tarjeta?', el: 'Αφαίρεση κάρτας;' }) : 'Karte entfernen?',
    message: confirmMsg,
    confirmText: typeof tr === 'function' ? tr({ de: 'Entfernen', en: 'Remove', fr: 'Supprimer', it: 'Rimuovi', es: 'Eliminar', el: 'Αφαίρεση' }) : 'Entfernen',
    isDanger: true,
    icon: 'trash-2'
  }) : confirm(confirmMsg);

  if (confirmed) {
    saveHistory();
    const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
    const itemsToDelete = isDone ? (getCurrentWorkspaceDone() || []) : (curItems[colId] || []);
    if (typeof trackCategoryClear === 'function') {
      trackCategoryClear(colId, ws, itemsToDelete);
    }
    activeOrder.splice(idx, 1);
    if (isDone) {
      if (state.activeWorkspace === 'study') state.studyDone = [];
      else if (state.activeWorkspace === 'work') state.workDone = [];
      else state.done = [];
    } else {
      delete curItems[colId];
    }
    saveCategoriesOrder();
    saveState();
    if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
      cloudSyncEngine.triggerImmediatePush();
    }
    renderApp();
    if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
    showToast(tr({
      de: `Karte "${listTitle}" vom Board entfernt 🗑️`,
      en: `List "${listTitle}" removed from board 🗑️`,
      es: `Lista "${listTitle}" eliminada 🗑️`,
      el: `Η λίστα "${listTitle}" αφαιρέθηκε 🗑️`,
      fr: `Liste "${listTitle}" supprimée 🗑️`,
      it: `Lista "${listTitle}" rimossa 🗑️`
    }), { undo: true, duration: 5000 });
  }
}

function quickAddTaskTop(colId, e) {
  if (e) e.stopPropagation();
  if (colId === 'notes') {
    openTaskAddColumns['notes'] = true;
    renderApp();
    return;
  }
  if (colId === 'termine') {
    toggleTerminForm(true);
    return;
  }
  openTaskAddColumns[colId] = true;
  renderApp();
}

const COLUMN_THEMES = {
  daily:             { color: 'text-amber-300',   bg: 'bg-amber-500/15 border-amber-400/35 shadow-xs' },
  work_focus:        { color: 'text-amber-300',   bg: 'bg-amber-500/15 border-amber-400/35 shadow-xs' },
  study_focus:       { color: 'text-amber-300',   bg: 'bg-amber-500/15 border-amber-400/35 shadow-xs' },
  weekly:            { color: 'text-[#00f2ff]',   bg: 'bg-[#00f2ff]/15 border-[#00f2ff]/35 shadow-xs' },
  work_in_progress:  { color: 'text-[#00f2ff]',   bg: 'bg-[#00f2ff]/15 border-[#00f2ff]/35 shadow-xs' },
  study_modules:     { color: 'text-[#00f2ff]',   bg: 'bg-[#00f2ff]/15 border-[#00f2ff]/35 shadow-xs' },
  todo:              { color: 'text-sky-300',     bg: 'bg-sky-500/15 border-sky-400/35 shadow-xs' },
  work_waiting:      { color: 'text-[#ff3366]',   bg: 'bg-[#ff3366]/15 border-[#ff3366]/35 shadow-xs' },
  study_submissions: { color: 'text-[#ff3366]',   bg: 'bg-[#ff3366]/15 border-[#ff3366]/35 shadow-xs' },
  work_backlog:      { color: 'text-sky-300',     bg: 'bg-sky-500/15 border-sky-400/35 shadow-xs' },
  study_deep:        { color: 'text-sky-300',     bg: 'bg-sky-500/15 border-sky-400/35 shadow-xs' },
  done:              { color: 'text-[#00ff66]',   bg: 'bg-[#00ff66]/15 border-[#00ff66]/35 shadow-xs' },
  notes:             { color: 'text-[#c084fc]',   bg: 'bg-[#c084fc]/15 border-[#c084fc]/35 shadow-xs' },
  termine:           { color: 'text-orange-300',  bg: 'bg-orange-500/15 border-orange-400/35 shadow-xs' },
  occasionally:      { color: 'text-[#ff3366]',   bg: 'bg-[#ff3366]/15 border-[#ff3366]/35 shadow-xs' }
};

const COLUMN_THEME_FALLBACK_CYCLE = [
  { color: 'text-amber-300',   bg: 'bg-amber-500/15 border-amber-400/35 shadow-xs' },
  { color: 'text-[#00f2ff]',   bg: 'bg-[#00f2ff]/15 border-[#00f2ff]/35 shadow-xs' },
  { color: 'text-sky-300',     bg: 'bg-sky-500/15 border-sky-400/35 shadow-xs' },
  { color: 'text-[#00ff66]',   bg: 'bg-[#00ff66]/15 border-[#00ff66]/35 shadow-xs' },
  { color: 'text-[#c084fc]',   bg: 'bg-[#c084fc]/15 border-[#c084fc]/35 shadow-xs' },
  { color: 'text-orange-300',  bg: 'bg-orange-500/15 border-orange-400/35 shadow-xs' },
  { color: 'text-[#ff3366]',   bg: 'bg-[#ff3366]/15 border-[#ff3366]/35 shadow-xs' },
  { color: 'text-teal-300',    bg: 'bg-teal-500/15 border-teal-400/35 shadow-xs' }
];

var getCurrentWorkspaceItems = (typeof getCurrentWorkspaceItems === 'function')
  ? getCurrentWorkspaceItems
  : function() {
      const s = (typeof state !== 'undefined' && state) ? state : (typeof window !== 'undefined' && window.state ? window.state : null);
      if (!s) return {};
      if (s.activeWorkspace === 'study') {
        if (!s.studyItems) s.studyItems = typeof createDefaultStudyItems === 'function' ? createDefaultStudyItems(typeof currentLang !== 'undefined' ? currentLang : 'en') : {};
        return s.studyItems;
      }
      if (s.activeWorkspace === 'work') {
        if (!s.workItems) s.workItems = typeof createDefaultWorkItems === 'function' ? createDefaultWorkItems(typeof currentLang !== 'undefined' ? currentLang : 'en') : {};
        return s.workItems;
      }
      if (s.activeWorkspace === 'shared' && s.workspaces && s.workspaces.shared && s.workspaces.shared.items) {
        return s.workspaces.shared.items;
      }
      return s.items || {};
    };

var getCurrentWorkspaceDone = (typeof getCurrentWorkspaceDone === 'function')
  ? getCurrentWorkspaceDone
  : function() {
      const s = (typeof state !== 'undefined' && state) ? state : (typeof window !== 'undefined' && window.state ? window.state : null);
      if (!s) return [];
      if (s.activeWorkspace === 'study') {
        if (!Array.isArray(s.studyDone)) s.studyDone = [];
        return s.studyDone;
      }
      if (s.activeWorkspace === 'work') {
        if (!Array.isArray(s.workDone)) s.workDone = [];
        return s.workDone;
      }
      if (s.activeWorkspace === 'shared' && s.workspaces && s.workspaces.shared && Array.isArray(s.workspaces.shared.done)) {
        return s.workspaces.shared.done;
      }
      if (!Array.isArray(s.done)) s.done = [];
      return s.done;
    };

if (typeof window !== 'undefined') {
  window.getCurrentWorkspaceItems = getCurrentWorkspaceItems;
  window.getCurrentWorkspaceDone = getCurrentWorkspaceDone;
}
if (typeof globalThis !== 'undefined') {
  globalThis.getCurrentWorkspaceItems = getCurrentWorkspaceItems;
  globalThis.getCurrentWorkspaceDone = getCurrentWorkspaceDone;
}

function renderApp() {
  const main = document.querySelector('main'); if (!main) return;
  if (typeof window !== 'undefined') window.renderApp = renderApp;
  if (typeof globalThis !== 'undefined') globalThis.renderApp = renderApp;
  main.innerHTML = '';
  const fragment = document.createDocumentFragment();
  const now = new Date();
  const todayISO = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const dayOfWeek = now.getDay();
  const distanceToMonday = (dayOfWeek + 6) % 7;
  const mondayDate = new Date(now.getTime() - distanceToMonday * 24 * 60 * 60 * 1000);
  const mondayISO = new Date(mondayDate.getTime() - mondayDate.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  
  const currentItems = getCurrentWorkspaceItems() || {};
  const doneList = getCurrentWorkspaceDone() || [];
  const activeOrder = typeof getActiveCategoriesOrder === 'function'
    ? getActiveCategoriesOrder()
    : (state && state.activeWorkspace === 'study'
      ? (studyCategoriesOrder || (typeof STUDY_CATEGORIES_ORDER !== 'undefined' ? STUDY_CATEGORIES_ORDER : []))
      : (state && state.activeWorkspace === 'work' 
        ? (workCategoriesOrder || (typeof WORK_CATEGORIES_ORDER !== 'undefined' ? WORK_CATEGORIES_ORDER : [])) 
        : (categoriesOrder || (typeof CATEGORIES_ORDER !== 'undefined' ? CATEGORIES_ORDER : []))));

  let prevColumnThemeColor = '';

  (activeOrder || []).forEach(([id, iconKey], colIndex) => {
    const isDone = id === 'done'; const isNotes = id === 'notes'; const isTermine = id === 'termine';
    const isDaily = (id === 'daily' || id === 'work_focus' || id === 'study_focus');
    const isWeekly = (id === 'weekly' || id === 'work_in_progress' || id === 'study_modules');
    const activeCount = (currentItems[id] || []).length;
    let doneInCat = 0;

    if (isDaily) {
      doneInCat = doneList.filter(t => (t.origin === 'daily' || t.origin === 'work_focus' || t.origin === 'study_focus') && t.date === todayISO).length;
    } else if (isWeekly) {
      doneInCat = doneList.filter(t => (t.origin === 'weekly' || t.origin === 'work_in_progress' || t.origin === 'study_modules') && t.date >= mondayISO).length;
    } else {
      doneInCat = doneList.filter(t => t.origin === id).length;
    }

    const totalInCat = doneInCat + activeCount;
    const catCustomTitle = (Array.isArray(activeOrder) && activeOrder.find(([cid]) => cid === id)) ? activeOrder.find(([cid]) => cid === id)[2] : null;
    const isCustomCol = (Array.isArray(activeOrder) && activeOrder.find(([cid]) => cid === id)) ? (activeOrder.find(([cid]) => cid === id)[3] === true || id.startsWith('custom_')) : false;
    const catName = catCustomTitle || t(id);
    const pct = (!isDone && !isNotes && totalInCat > 0) ? Math.round((doneInCat / totalInCat) * 100) : 0;
    const isComplete = totalInCat > 0 && doneInCat === totalInCat;
    let countBadgeHTML = '';
    const svgFn = (typeof getLucideSvg === 'function') ? getLucideSvg : ((name, cls) => `<i data-lucide="${name}" class="${cls}"></i>`);
    if (isDone) {
      countBadgeHTML = `
        <div class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-xs flex items-center gap-1 shrink-0" title="${tr({ de: `${doneList.length} erledigte Aufgaben`, en: `${doneList.length} completed tasks`, fr: `${doneList.length} tâches terminées`, it: `${doneList.length} attività completate`, es: `${doneList.length} tareas completadas`, el: `${doneList.length} ολοκληρωμένες εργασίες` })}">
          ${svgFn('check', 'w-3 h-3 text-emerald-400')}
          <span>${doneList.length}</span>
        </div>
      `;
    } else if (isNotes) {
      const noteCount = (currentItems.notes || []).length;
      countBadgeHTML = `
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 shadow-xs shrink-0" title="${noteCount} Notizen">
          ${noteCount}
        </span>
      `;
    } else {
      let badgeStyle = 'bg-white/5 text-gray-400 border-white/10';
      let checkSuffix = '';
      if (isComplete) {
        badgeStyle = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.25)]';
        checkSuffix = ' ✓';
      } else if (doneInCat > 0) {
        badgeStyle = 'bg-[var(--accent)]/15 text-[var(--accent-light)] border-[var(--accent)]/30';
      }
      
      countBadgeHTML = `
        <span class="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold border shadow-xs ${badgeStyle} transition-all duration-300 shrink-0" title="${tr({ de: `${doneInCat} von ${totalInCat} erledigt (${pct}%)`, en: `${doneInCat} of ${totalInCat} done (${pct}%)`, fr: `${doneInCat} sur ${totalInCat} terminées (${pct} %)`, it: `${doneInCat} su ${totalInCat} completate (${pct}%)`, es: `${doneInCat} de ${totalInCat} completadas (${pct}%)`, el: `${doneInCat} από ${totalInCat} ολοκληρώθηκαν (${pct}%)` })}">
          ${doneInCat}/${totalInCat}${checkSuffix}
        </span>
      `;
    }

    const isLastCol = colIndex === (activeOrder.length - 1);
    const article = document.createElement('article');
    article.dataset.category = id;
    article.dataset.columnType = isCustomCol ? 'custom' : 'system';
    article.className = `group/col relative min-h-[380px] h-full flex flex-col p-2 sm:p-2.5 pt-2 sm:pt-2.5 rounded-2xl transition-all duration-300 cursor-default column-card-breathing overflow-hidden ${isCustomCol ? 'border border-dashed border-white/20' : ''} ${isLastCol ? 'pb-16' : ''}`;

    article.draggable = true;
    article.ondragstart = (e) => {
      if (draggedItemInfo) return; e.dataTransfer.setData('text/column', id); e.dataTransfer.effectAllowed = 'move';
      draggedColumnId = id; article.classList.add('opacity-40');
    };
    article.ondragend = () => { article.classList.remove('opacity-40'); draggedColumnId = null; };
    article.ondragover = (e) => {
      e.preventDefault(); if (draggedColumnId) { e.dataTransfer.dropEffect = 'move'; article.classList.add('border-dashed', 'border-[var(--accent)]'); }
    };
    article.ondragleave = () => { article.classList.remove('border-dashed', 'border-[var(--accent)]'); };
    article.ondrop = (e) => {
      e.preventDefault(); article.classList.remove('border-dashed', 'border-[var(--accent)]');
      if (draggedColumnId) {
        const srcId = draggedColumnId; const targetId = id;
        if (srcId !== targetId) {
          const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
          const targetList = ws === 'study' ? (studyCategoriesOrder || (typeof STUDY_CATEGORIES_ORDER !== 'undefined' ? STUDY_CATEGORIES_ORDER : [])) : (ws === 'work' ? (workCategoriesOrder || (typeof WORK_CATEGORIES_ORDER !== 'undefined' ? WORK_CATEGORIES_ORDER : [])) : (categoriesOrder || (typeof CATEGORIES_ORDER !== 'undefined' ? CATEGORIES_ORDER : [])));
          const srcIdx = targetList.findIndex(([catId]) => catId === srcId);
          const targetIdx = targetList.findIndex(([catId]) => catId === targetId);
          if (srcIdx !== -1 && targetIdx !== -1) {
            saveHistory('Karten-Reihenfolge verschoben'); const [removed] = targetList.splice(srcIdx, 1);
            targetList.splice(targetIdx, 0, removed);
            saveCategoriesOrder();
            renderApp();
            showToast(tr({ de: 'Karten-Reihenfolge aktualisiert ↕️', en: 'Card order updated ↕️', es: 'Orden de tarjetas actualizado ↕️', el: 'Η σειρά καρτών ενημερώθηκε ↕️', fr: 'Ordre des cartes mis à jour ↕️', it: 'Ordine delle schede aggiornato ↕️' }));
          }
        }
        draggedColumnId = null;
      } else { handleDrop(e, id); }
    };
    const COLUMN_ICONS_DEFAULT = {
      daily: 'sun',
      work_focus: 'target',
      study_focus: 'target',
      weekly: 'home',
      work_in_progress: 'zap',
      study_modules: 'book-open',
      todo: 'list-todo',
      work_backlog: 'folder-kanban',
      study_submissions: 'clock',
      occasionally: 'clock',
      work_waiting: 'hourglass',
      study_deep: 'brain',
      done: 'check-circle-2',
      termine: 'calendar',
      notes: 'file-text'
    };
    const finalIcon = COLUMN_ICONS_DEFAULT[id] || iconKey || 'layers';
    let theme = COLUMN_THEMES[id] || COLUMN_THEME_FALLBACK_CYCLE[colIndex % COLUMN_THEME_FALLBACK_CYCLE.length];
    if (theme.color === prevColumnThemeColor) {
      for (let tIdx = 0; tIdx < COLUMN_THEME_FALLBACK_CYCLE.length; tIdx++) {
        const candidate = COLUMN_THEME_FALLBACK_CYCLE[(colIndex + tIdx + 1) % COLUMN_THEME_FALLBACK_CYCLE.length];
        if (candidate.color !== prevColumnThemeColor) {
          theme = candidate;
          break;
        }
      }
    }
    prevColumnThemeColor = theme.color;

    const hasDice = (id === 'daily' || id === 'weekly' || id === 'todo' || id === 'occasionally' || id === 'work_focus' || id === 'work_in_progress' || id === 'work_backlog' || id === 'work_waiting' || id === 'study_focus' || id === 'study_modules' || id === 'study_submissions' || id === 'study_deep');

    let columnIconHTML = '';
    if (hasDice && typeof renderColumnFortuneIconHTML === 'function') {
      columnIconHTML = renderColumnFortuneIconHTML(id, colIndex);
    } else {
      columnIconHTML = `
        <span class="w-4.5 h-4.5 rounded-md border ${theme.bg} flex items-center justify-center ${theme.color} shrink-0 pointer-events-none transition-transform group-hover/col:scale-105">
          ${svgFn(finalIcon, 'w-3 h-3')}
        </span>
      `;
    }

    article.innerHTML = `
      ${(!isDone && !isNotes) ? `
        <div class="absolute top-0 left-0 right-0 h-[2.5px] bg-white/[0.04] overflow-hidden pointer-events-none">
          <div class="h-full bg-gradient-to-r from-[var(--accent)] via-cyan-400 to-emerald-400 transition-all duration-500 ${isComplete ? 'shadow-[0_0_12px_rgba(52,211,153,0.8)]' : ''}" style="width: ${pct}%"></div>
        </div>
      ` : ''}
      
      <div class="flex items-center justify-between gap-1 mb-1 pb-1 border-b border-white/[0.04]">
        <div class="flex items-center gap-1.5 select-none min-w-0 flex-1 cursor-grab active:cursor-grabbing" title="${tr({ de: 'Spalte durch Ziehen neu anordnen', en: 'Drag to reorder column', fr: 'Glisser pour réorganiser la colonne', it: 'Trascina per riordinare la colonna', es: 'Arrastrar para reordenar columna', el: 'Σύρετε για αναδιάταξη στήλης' })}">
          ${columnIconHTML}
          <h2 class="${theme.color} hover:brightness-125 font-bold font-display text-[10.5px] 2xl:text-xs tracking-tight uppercase transition whitespace-nowrap overflow-hidden text-ellipsis min-w-0" title="${escapeHtml(catName)}">
            ${escapeHtml(catName)}
          </h2>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          ${countBadgeHTML}
          <button ${safeOn('mouseenter', 'cancelCloseColumnOptionsMenu;openColumnOptionsMenu', [[], [id, '$this']])} onmouseleave="scheduleCloseColumnOptionsMenu();" ${safeOnClick('toggleColumnOptionsMenu', [id, '$event'])} aria-label="${tr({ de: 'Karten-Aktionen & Aufräumen', en: 'Column actions & clear', fr: 'Actions de carte & nettoyage', it: 'Azioni scheda e pulizia', es: 'Acciones de tarjetas y limpieza', el: 'Ενέργειες καρτών & εκκαθάριση' })}" class="column-options-btn w-5 h-5 p-0 text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition-all duration-150 cursor-pointer flex items-center justify-center opacity-70 hover:opacity-100 shrink-0" title="${tr({ de: 'Karten-Aktionen & Aufräumen (Leeren, Archivieren, Löschen) ⚙️', en: 'Column actions & clear ⚙️', fr: 'Actions de carte & nettoyage (Vider, Archiver, Supprimer) ⚙️', it: 'Azioni scheda e pulizia (Svuota, Archivia, Elimina) ⚙️', es: 'Acciones de tarjetas y limpieza (Vaciar, Archivar, Eliminar) ⚙️', el: 'Ενέργειες καρτών & εκκαθάριση (Εκκαθάριση, Αρχειοθέτηση, Διαγραφή) ⚙️' })}">
            ${svgFn('more-vertical', 'w-3 h-3')}
          </button>
        </div>
      </div>
      <div id="list-${escapeHtml(id)}" class="flex flex-col gap-1.5 flex-1 min-h-[100px] overflow-y-auto py-0.5 px-0.5 custom-scrollbar"></div>
      ${(!isDone && isNotes) ? `
        <div class="flex items-center justify-end pt-1 px-0.5 mt-auto border-t border-white/[0.03]">
          <button onclick="openNoteScannerModal('notes')" class="p-1 px-1.5 rounded-md bg-[#c084fc]/10 hover:bg-[#c084fc]/20 border border-[#c084fc]/20 hover:border-[#c084fc]/40 text-[#c084fc] hover:text-purple-200 font-semibold text-[10px] transition-all duration-200 cursor-pointer flex items-center gap-1 shrink-0" title="${tr({ de: 'Handschriftliche Notiz scannen / Foto hochladen (OCR)', en: 'Scan handwritten note / Upload photo (OCR)', fr: 'Scanner une note manuscrite (OCR)', it: 'Scansiona nota manoscritta (OCR)', es: 'Escanear nota manuscrita (OCR)', el: 'Σάρωση χειρόγραφης σημείωσης (OCR)' })}">
            <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <span>Scan</span>
          </button>
        </div>
      ` : ''}
    `;
    const listEl = article.querySelector(`#list-${id}`);
    if (isDone) {
      const validDoneList = (doneList || []).filter(Boolean);
      validDoneList.slice().reverse().forEach((item, idx) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'group p-1.5 px-2.5 text-[11px] min-h-[28px] text-gray-400 hover:text-emerald-200 border border-dashed border-slate-700/80 hover:border-purple-500 rounded-lg bg-slate-800/25 hover:bg-purple-950/20 cursor-pointer font-medium transition flex items-center justify-between gap-1 animate-fade-in';
        itemDiv.onclick = () => handleRestoreDoneTask(idx);
        itemDiv.title = tr({ de: 'Zurück in die Karte verschieben', en: 'Restore task to board', fr: 'Restaurer la tâche', it: 'Ripristina attività', es: 'Restaurar tarea', el: 'Επαναφορά εργασίας' });
        const itemTaskText = (typeof item === 'object' && item !== null) ? (item.task || item.name || '') : String(item || '');
        const itemTimeText = (typeof item === 'object' && item !== null && item.time) ? item.time : '';
        itemDiv.innerHTML = `<span class="truncate leading-tight">${escapeHtml(itemTaskText)}${itemTimeText ? ` · ${escapeHtml(itemTimeText)}` : ''}</span><i data-lucide="undo" class="w-3 h-3 opacity-0 group-hover:opacity-100 text-purple-400 shrink-0"></i>`;
        listEl.appendChild(itemDiv);
      });
    } else if (isNotes) {
      const notesList = currentItems.notes || [];
      const NOTE_STYLE_CYCLE = [
        { border: 'border-[#c084fc]', bg: 'bg-[#c084fc]/10 hover:bg-[#c084fc]/20', text: 'text-[#c084fc]' },
        { border: 'border-[#89cff0]', bg: 'bg-[#89cff0]/10 hover:bg-[#89cff0]/20', text: 'text-[#89cff0]' },
        { border: 'border-[#fbbf24]', bg: 'bg-[#fbbf24]/10 hover:bg-[#fbbf24]/20', text: 'text-[#fbbf24]' },
        { border: 'border-[#4ade80]', bg: 'bg-[#4ade80]/10 hover:bg-[#4ade80]/20', text: 'text-[#4ade80]' },
        { border: 'border-[#f472b6]', bg: 'bg-[#f472b6]/10 hover:bg-[#f472b6]/20', text: 'text-[#f472b6]' },
        { border: 'border-[#fb923c]', bg: 'bg-[#fb923c]/10 hover:bg-[#fb923c]/20', text: 'text-[#fb923c]' }
      ];
      notesList.forEach((note, index) => {
        const noteText = typeof note === 'object' ? note.task : note;
        const safeNoteEscaped = escapeHtml(noteText);
        const nStyle = NOTE_STYLE_CYCLE[index % NOTE_STYLE_CYCLE.length];
        const itemDiv = document.createElement('div');
        itemDiv.draggable = true;
        itemDiv.ondragstart = (e) => handleDragStart(e, 'notes', index);
        itemDiv.ondragover = (e) => handleDragOver(e);
        itemDiv.ondragleave = (e) => handleDragLeave(e);
        itemDiv.ondragend = (e) => handleDragEnd(e);
        itemDiv.ondrop = (e) => handleItemDrop(e, 'notes', index);
        itemDiv.className = `group relative w-full h-auto min-h-[32px] flex items-center justify-between py-1.5 px-2.5 border-0 border-l-[3.5px] ${nStyle.border} ${nStyle.bg} ${nStyle.text} font-medium transition-all duration-150 ease-out rounded-xl shadow-xs cursor-pointer`;
        itemDiv.onclick = () => openNoteDetailModal(index);
        
        itemDiv.innerHTML = `
          <div class="flex items-center gap-1.5 flex-1 min-w-0 pr-2 pointer-events-none">
            <i data-lucide="sticky-note" class="w-3.5 h-3.5 ${nStyle.text} shrink-0"></i>
            <span class="text-xs ${nStyle.text} font-normal leading-snug break-normal whitespace-normal flex-1 select-text" title="${safeNoteEscaped}">${safeNoteEscaped}</span>
          </div>
          <div class="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-150 shrink-0 bg-[#141420]/95 border border-white/10 p-0.5 rounded-lg shadow-md z-40 backdrop-blur-md" onclick="event.stopPropagation()">
            <button onclick="openNoteDetailModal(${index}, event)" aria-label="${tr({ de: 'Notiz öffnen & bearbeiten', en: 'Open & edit note', fr: 'Ouvrir et modifier la note', it: 'Apri e modifica nota', es: 'Abrir y editar nota', el: 'Άνοιγμα & επεξεργασία σημείωσης' })}" class="p-1 text-amber-400 hover:text-amber-300 hover:bg-white/10 rounded-md transition cursor-pointer" title="${tr({ de: 'Notiz öffnen & bearbeiten', en: 'Open & edit note', fr: 'Ouvrir et modifier la note', it: 'Apri e modifica nota', es: 'Abrir y editar nota', el: 'Άνοιγμα & επεξεργασία σημείωσης' })}">
              <i data-lucide="edit-3" class="w-3 h-3"></i>
            </button>
            <button onclick="copyNoteText(${index}, event)" aria-label="${tr({ de: 'Kopieren', en: 'Copy', es: 'Copiar', el: 'Αντιγραφή', fr: 'Copier', it: 'Copia' })}" class="p-1 text-gray-400 hover:text-white hover:bg-white/10 rounded-md transition cursor-pointer" title="${tr({ de: 'Kopieren', en: 'Copy', es: 'Copiar', el: 'Αντιγραφή', fr: 'Copier', it: 'Copia' })}">
              <i data-lucide="copy" class="w-3 h-3"></i>
            </button>
            <button onclick="deleteTask('notes', ${index}, event)" aria-label="${tr({ de: 'Notiz löschen', en: 'Delete note', fr: 'Supprimer la note', it: 'Elimina nota', es: 'Eliminar nota', el: 'Διαγραφή σημείωσης' })}" class="p-1 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-md transition cursor-pointer" title="${tr({ de: 'Notiz löschen', en: 'Delete note', fr: 'Supprimer la note', it: 'Elimina nota', es: 'Eliminar nota', el: 'Διαγραφή σημείωσης' })}">
              <i data-lucide="trash-2" class="w-3 h-3"></i>
            </button>
          </div>
        `;
        listEl.appendChild(itemDiv);
      });

      const addBtn = document.createElement('button');
      addBtn.onclick = () => { openTaskAddColumns['notes'] = true; renderApp(); };
      addBtn.className = 'w-full min-h-[30px] p-1.5 rounded-xl border border-dashed border-[#c084fc]/30 bg-[#c084fc]/5 hover:bg-[#c084fc]/15 hover:border-[#c084fc]/60 text-center text-xs text-[#c084fc] hover:text-purple-200 font-semibold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs group/addbtn mt-1';
      addBtn.innerHTML = `${svgFn('plus', 'w-3.5 h-3.5 text-[#c084fc] group-hover/addbtn:scale-110 transition-transform')}<span>${tr({ de: 'Notiz hinzufügen', en: 'Add note', es: 'Añadir nota', el: 'Προσθήκη σημείωσης', fr: 'Ajouter une note', it: 'Aggiungi nota' })}</span>`;

      const addInput = document.createElement('textarea');
      addInput.rows = 2;
      addInput.placeholder = t('notesPlaceholder') || tr({ de: 'Neue Notiz tippen (Enter zum Speichern)...', en: 'Type new note (Enter to save)...', fr: 'Écrire une note (Entrée pour enregistrer)...', it: 'Scrivi nuova nota (Invio per salvare)...', es: 'Escribir nota (Enter para guardar)...', el: 'Πληκτρολόγησε μια νέα σημείωση (Enter για αποθήκευση)...' });
      addInput.className = 'w-full min-h-[44px] p-1.5 px-2.5 rounded-xl border border-amber-500/60 bg-[#0a0a0e] text-left text-xs placeholder:text-gray-500 focus:outline-none focus:border-amber-400 transition cursor-text font-medium text-amber-100 shadow-inner resize-none mt-1';
      addInput.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey && addInput.value.trim()) {
          e.preventDefault();
          const noteText = addInput.value.trim();
          saveHistory(`Notiz hinzugefügt: "${noteText.length > 25 ? noteText.substring(0, 22) + '...' : noteText}"`);
          const curItems = getCurrentWorkspaceItems();
          if (!curItems.notes) curItems.notes = [];
          curItems.notes.push(noteText);
          addInput.value = '';
          openTaskAddColumns['notes'] = false;
          saveState(); renderApp();
        }
        if (e.key === 'Escape') { openTaskAddColumns['notes'] = false; renderApp(); }
      };
      if (openTaskAddColumns['notes']) {
        listEl.appendChild(addInput);
        setTimeout(() => {
          if (typeof addInput.focus === 'function') addInput.focus();
          try { addInput.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch(e) {}
        }, 0);
      } else {
        listEl.appendChild(addBtn);
      }
    } else if (isTermine) {
      const rawTermine = currentItems.termine || [];
      const itemsWithMeta = rawTermine.map((item, originalIdx) => {
        const obj = typeof item === 'object' ? item : { task: item, date: '', time: '', location: '' };
        return { ...obj, originalIdx };
      });
      itemsWithMeta.sort((a, b) => {
        if (!a.date && !b.date) return 0; if (!a.date) return 1; if (!b.date) return -1;
        return `${a.date} ${a.time || '00:00'}`.localeCompare(`${b.date} ${b.time || '00:00'}`);
      });
      const TERMIN_OPEN_PALETTE = [
        { border: 'border-[#89cff0]', bg: 'bg-[#89cff0]/12', text: 'text-[#89cff0]', badge: 'bg-[#89cff0]/20 text-[#89cff0] border-[#89cff0]/30' },
        { border: 'border-[#fb923c]', bg: 'bg-[#fb923c]/12', text: 'text-[#fb923c]', badge: 'bg-[#fb923c]/20 text-[#fb923c] border-[#fb923c]/30' },
        { border: 'border-[#c084fc]', bg: 'bg-[#c084fc]/12', text: 'text-[#c084fc]', badge: 'bg-[#c084fc]/20 text-[#c084fc] border-[#c084fc]/30' },
        { border: 'border-[#2dd4bf]', bg: 'bg-[#2dd4bf]/12', text: 'text-[#2dd4bf]', badge: 'bg-[#2dd4bf]/20 text-[#2dd4bf] border-[#2dd4bf]/30' },
        { border: 'border-[#fbbf24]', bg: 'bg-[#fbbf24]/12', text: 'text-[#fbbf24]', badge: 'bg-[#fbbf24]/20 text-[#fbbf24] border-[#fbbf24]/30' },
        { border: 'border-[#f472b6]', bg: 'bg-[#f472b6]/12', text: 'text-[#f472b6]', badge: 'bg-[#f472b6]/20 text-[#f472b6] border-[#f472b6]/30' }
      ];
      itemsWithMeta.forEach((item, tSortIdx) => {
        const originalIndex = item.originalIdx;
        const isToday = item.date === todayISO;
        const status = item.status || 'open';
        const openTheme = TERMIN_OPEN_PALETTE[tSortIdx % TERMIN_OPEN_PALETTE.length];
        let fullDateString = "No Date";
        if (item.date) {
          try {
            const parts = item.date.split('-');
            if (parts.length === 3) {
              const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
              fullDateString = d.toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'short' });
            }
          } catch (e) {
            console.warn('[Tasks] Date parsing warning:', e);
          }
        }
        let locHTML = item.location ? `<span class="text-[9px] text-[#D4D4D4] truncate max-w-[85px] inline-flex items-center gap-0.5">${svgFn('map-pin', 'w-3 h-3 shrink-0 text-[#D4D4D4]')}${escapeHtml(item.location)}</span>` : '';

        // Status Styling & Badges
        let statusBorderBg = isToday ? `${openTheme.border} ${openTheme.bg}` : `${openTheme.border} ${openTheme.bg}`;
        let statusBadgeHTML = '';

        if (status === 'stattgefunden') {
          statusBorderBg = 'border-[#00ff66] bg-[#00ff66]/10 text-[#00ff66]';
          statusBadgeHTML = `<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/40 shrink-0"><i data-lucide="check-check" class="w-3 h-3 text-[#00ff66]"></i><span>${tr({ de: 'Stattgefunden', en: 'Attended', fr: 'Effectué', it: 'Svolto', es: 'Realizado', el: 'Πραγματοποιήθηκε' })}</span></span>`;
        } else if (status === 'nicht_stattgefunden') {
          statusBorderBg = 'border-[#C586C0] bg-[#C586C0]/10 text-[#C586C0]';
          statusBadgeHTML = `<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#C586C0]/20 text-[#C586C0] border border-[#C586C0]/40 shrink-0"><i data-lucide="x" class="w-3 h-3 text-[#C586C0]"></i><span>${tr({ de: 'Nicht stattgefunden', en: 'Did not happen', fr: 'Non eu lieu', it: 'Non svolto', es: 'No realizado', el: 'Δεν έγινε' })}</span></span>`;
        } else if (status === 'verschoben') {
          statusBorderBg = 'border-[#C586C0] bg-[#C586C0]/10 text-[#C586C0]';
          const origNote = item.originalDate ? ` (von ${escapeHtml(item.originalDate)})` : '';
          statusBadgeHTML = `<span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#C586C0]/20 text-[#C586C0] border border-[#C586C0]/40 shrink-0" title="${item.originalDate ? 'Ursprünglich: ' + escapeHtml(item.originalDate) : ''}"><i data-lucide="calendar-sync" class="w-3 h-3 text-[#C586C0]"></i><span>${tr({ de: 'Verschoben', en: 'Postponed', fr: 'Reporté', it: 'Rinviato', es: 'Pospuesto', el: 'Αναβλήθηκε' })}${origNote}</span></span>`;
        }

        const itemDiv = document.createElement('div');
        itemDiv.className = `group relative w-full h-auto min-h-[34px] flex items-center justify-between py-1.5 px-2.5 border-0 border-l-[3.5px] ${statusBorderBg} hover:bg-white/[0.07] text-gray-200 font-medium transition-all duration-150 ease-out rounded-xl shadow-xs cursor-pointer`;
        itemDiv.onclick = () => editTermin(originalIndex);
        itemDiv.innerHTML = `
          <div class="flex items-center gap-2 flex-1 min-w-0 pr-14 select-none">
            <button onpointerdown="event.stopPropagation()" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" onclick="toggleTerminStatusQuick(${originalIndex}, event)" aria-label="${tr({ de: 'Termin-Status ändern', en: 'Change appointment status', fr: 'Changer le statut du rendez-vous', it: 'Modifica stato appuntamento', es: 'Cambiar estado de la cita', el: 'Αλλαγή κατάστασης ραντεβού' })}" class="task-check-btn p-0 bg-transparent border-0 cursor-pointer shrink-0" title="${tr({ de: 'Status durchschalten: Stattgefunden / Nicht stattgefunden / Offen', en: 'Toggle status: Attended / Did not happen / Open', fr: 'Basculer statut : Eu lieu / Pas eu lieu / Ouvert', it: 'Cambia stato: Avvenuto / Non avvenuto / Aperto', es: 'Cambiar estado: Asistido / No asistido / Abierto', el: 'Εναλλαγή κατάστασης: Πραγματοποιήθηκε / Δεν πραγματοποιήθηκε / Ανοιχτό' })}">
              <span class="task-check-circle relative flex items-center justify-center w-5.5 h-5.5 rounded-full border ${status === 'stattgefunden' ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : (status === 'nicht_stattgefunden' ? 'border-[#C586C0] bg-[#C586C0]/20 text-[#C586C0]' : (status === 'verschoben' ? 'border-[#C586C0] bg-[#C586C0]/20 text-[#C586C0]' : `${openTheme.border} ${openTheme.bg} hover:border-emerald-400 hover:bg-emerald-500/20`))} hover:scale-110 active:scale-90 transition-all duration-200 shrink-0 shadow-xs group/check">
                ${status === 'stattgefunden' 
                  ? svgFn('check', 'w-3.5 h-3.5 text-emerald-400')
                  : (status === 'nicht_stattgefunden' 
                    ? svgFn('x', 'w-3.5 h-3.5 text-[#C586C0]')
                    : (status === 'verschoben' 
                      ? svgFn('calendar-sync', 'w-3.5 h-3.5 text-[#C586C0]')
                      : `${svgFn('clock', `task-default-icon w-3.5 h-3.5 ${openTheme.text} transition-all duration-200 group-hover/check:opacity-0 group-hover/check:scale-50`)}${svgFn('check', 'task-hover-check w-3.5 h-3.5 text-emerald-400 opacity-0 scale-50 group-hover/check:opacity-100 group-hover/check:scale-100 transition-all duration-200 absolute')}`
                    )
                  )
                }
              </span>
            </button>
            <div class="flex flex-col min-w-0 flex-1 cursor-pointer" onclick="editTermin(${originalIndex}, event)">
              <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span class="text-xs leading-snug font-semibold ${status === 'stattgefunden' ? 'text-[#00ff66] line-through opacity-90' : (status === 'nicht_stattgefunden' ? 'text-[#C586C0] line-through opacity-80' : (status === 'verschoben' ? 'text-[#C586C0]' : openTheme.text))} break-normal whitespace-normal">${escapeHtml(item.task || item.name || 'Termin')}</span>
                ${item.time ? `<span class="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold border shrink-0 ${openTheme.badge}">${escapeHtml(item.time)}</span>` : ''}
                ${statusBadgeHTML}
              </div>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="text-[9px] font-mono ${openTheme.text}">${escapeHtml(fullDateString)}</span>
                ${locHTML}
              </div>
            </div>
          </div>
          <div class="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-150 shrink-0 bg-[#141420]/95 border border-white/10 p-1 rounded-xl shadow-md z-40 backdrop-blur-md">
            <button onclick="toggleTerminStatusQuick(${originalIndex}, event)" aria-label="${tr({ de: 'Status umschalten', en: 'Toggle status', fr: 'Basculer statut', it: 'Cambia stato', es: 'Cambiar estado', el: 'Εναλλαγή' })}" class="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/20 rounded-lg transition cursor-pointer" title="${tr({ de: 'Status ändern', en: 'Toggle status', fr: 'Changer statut', it: 'Modifica stato', es: 'Cambiar estado', el: 'Αλλαγή κατάστασης' })}">${svgFn('check', 'w-3.5 h-3.5')}</button>
            <button onclick="editTermin(${originalIndex}, event)" aria-label="${tr({ de: 'Termin bearbeiten', en: 'Edit appointment', fr: 'Modifier le rendez-vous', it: 'Modifica appuntamento', es: 'Editar cita', el: 'Επεξεργασία ραντεβού' })}" class="p-1 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer" title="${tr({ de: 'Termin bearbeiten', en: 'Edit appointment', fr: 'Modifier le rendez-vous', it: 'Modifica appuntamento', es: 'Editar cita', el: 'Επεξεργασία ραντεβού' })}">${svgFn('edit-3', 'w-3.5 h-3.5')}</button>
            <button onclick="deleteTask('termine', ${originalIndex}, event)" aria-label="${tr({ de: 'Termin löschen', en: 'Delete appointment', fr: 'Supprimer le rendez-vous', it: 'Elimina appuntamento', es: 'Eliminar cita', el: 'Διαγραφή ραντεβού' })}" class="p-1 text-gray-400 hover:text-red-400 hover:bg-white/10 rounded-lg transition cursor-pointer" title="${tr({ de: 'Termin löschen', en: 'Delete appointment', fr: 'Supprimer le rendez-vous', it: 'Elimina appuntamento', es: 'Eliminar cita', el: 'Διαγραφή ραντεβού' })}">${svgFn('trash-2', 'w-3.5 h-3.5')}</button>
          </div>
        `;
        listEl.appendChild(itemDiv);
      });
      const isFormOpen = (typeof isTerminFormOpen !== 'undefined') ? isTerminFormOpen : (window.isTerminFormOpen || false);
      if (!isFormOpen) {
        const btnEl = document.createElement('button'); btnEl.onclick = () => toggleTerminForm(true);
        btnEl.className = 'w-full min-h-[30px] p-1.5 rounded-xl border border-dashed border-orange-400/35 bg-orange-500/5 hover:bg-orange-500/15 hover:border-orange-400/60 text-center text-xs text-orange-300 hover:text-orange-200 font-semibold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs group/addbtn mt-1';
        const btnT = t('appointment_new_btn') || tr({ de: 'Neuer Termin', en: 'New appointment', es: 'Nueva cita', el: 'Νέο ραντεβού', fr: 'Nouveau rendez-vous', it: 'Nuovo appuntamento' });
        btnEl.innerHTML = `${svgFn('calendar-plus', 'w-3.5 h-3.5 text-orange-300 group-hover/addbtn:scale-110 transition-transform')}<span>${btnT}</span>`;
        listEl.appendChild(btnEl);
      } else {
        const formDiv = document.createElement('div'); formDiv.className = 'mt-1 p-3 bg-[#0e0e14] border border-[var(--accent)]/40 rounded-xl flex flex-col gap-2 shadow-lg';
        const formT = t('appointment_form_title'); const nameT = t('appointment_form_name_placeholder');
        const dateT = t('appointment_form_date_label'); const timeT = t('appointment_form_time_label');
        const saveT = t('appointment_form_save_btn'); const cancelT = t('appointment_form_cancel_btn');
        const locPlaceholder = t('appointment_form_location_placeholder') || tr({
          de: "Ort (z.B. Zoom, Büro, Praxis, Park)",
          en: "Location (e.g. Zoom, Office, Clinic, Park)",
          fr: "Lieu (ex. Zoom, Bureau, Cabinet, Parc)",
          it: "Luogo (es. Zoom, Ufficio, Studio, Parco)",
          es: "Lugar (ej. Zoom, Oficina, Consulta, Parque)",
          el: "Τοποθεσία (π.χ. Zoom, Γραφείο, Ιατρείο, Πάρκο)"
        });
        const dateValue = selectedCalendarDate || todayISO;
        formDiv.innerHTML = `
          <div class="flex items-center justify-between text-xs font-bold text-amber-300">
            <span class="flex items-center gap-1.5">${svgFn('calendar', 'w-3.5 h-3.5')} ${formT}</span>
            <button onclick="toggleTerminForm(false)" aria-label="Termin-Formular schließen" class="text-gray-400 hover:text-amber-200 p-0.5 cursor-pointer text-xs">✕</button>
          </div>
          <input type="text" id="add-termin-title" placeholder="${nameT}" class="w-full p-2 bg-black/60 border border-white/15 rounded-lg text-xs text-white outline-none focus:border-[var(--accent)] font-semibold placeholder:text-gray-500 mb-2" />
          <input type="text" id="add-termin-location" placeholder="${locPlaceholder}" class="w-full p-2 bg-black/60 border border-white/15 rounded-lg text-xs text-white outline-none focus:border-[var(--accent)] font-semibold placeholder:text-gray-500 mb-2" />
          <div class="grid grid-cols-2 gap-2 mb-2">
            <div><label class="text-[10px] text-cyan-300 mb-0.5 block font-medium">${dateT}</label><input type="date" id="add-termin-date" value="${dateValue}" class="w-full p-1.5 bg-black/60 border border-white/15 rounded-lg text-xs text-gray-200 outline-none focus:border-[var(--accent)] cursor-pointer" /></div>
            <div><label class="text-[10px] text-purple-300 mb-0.5 block font-medium">${timeT}</label><input type="time" id="add-termin-time" value="10:00" class="w-full p-1.5 bg-black/60 border border-white/15 rounded-lg text-xs text-gray-200 outline-none focus:border-[var(--accent)] cursor-pointer" /></div>
          </div>
          <div class="mb-2">
            <label class="text-[10px] text-emerald-300 mb-0.5 block font-medium">Status:</label>
            <select id="add-termin-status" class="w-full p-1.5 bg-black/60 border border-white/15 rounded-lg text-xs text-gray-200 outline-none focus:border-[var(--accent)] cursor-pointer font-semibold">
              <option value="open">⚪ ${tr({ de: 'Offen', en: 'Open', fr: 'Ouvert', it: 'Aperto', es: 'Abierto', el: 'Ανοιχτό' })}</option>
              <option value="stattgefunden">🟢 ${tr({ de: 'Stattgefunden', en: 'Attended', fr: 'Eu lieu', it: 'Avvenuto', es: 'Asistido', el: 'Πραγματοποιήθηκε' })}</option>
              <option value="nicht_stattgefunden">🔴 ${tr({ de: 'Nicht stattgefunden', en: 'Did not happen', fr: 'Pas eu lieu', it: 'Non avvenuto', es: 'No asistido', el: 'Δεν πραγματοποιήθηκε' })}</option>
              <option value="verschoben">🔵 ${tr({ de: 'Verschoben', en: 'Postponed', fr: 'Reporté', it: 'Posticipato', es: 'Pospuesto', el: 'Αναβλήθηκε' })}</option>
            </select>
          </div>
          <div class="flex items-center gap-2 mt-1">
            <button onclick="handleAddTermin()" class="flex-1 py-1.5 bg-[var(--accent)] hover:opacity-90 text-white font-bold text-xs rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm">${svgFn('check', 'w-3.5 h-3.5')}<span>${saveT}</span></button>
            <button onclick="toggleTerminForm(false)" class="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 font-semibold text-xs rounded-lg transition cursor-pointer">${cancelT}</button>
          </div>
        `;
        setTimeout(() => {
          const inputTitle = formDiv.querySelector('#add-termin-title');
          if (inputTitle) {
            if (typeof inputTitle.focus === 'function') inputTitle.focus();
            try { formDiv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch(e) {}
            inputTitle.onkeydown = (e) => {
              if (e.key === 'Enter' && inputTitle.value.trim()) handleAddTermin();
              if (e.key === 'Escape') toggleTerminForm(false);
            };
          }
        }, 0);
        listEl.appendChild(formDiv);
      }
    } else {
      const validCategoryItems = (currentItems[id] || []).filter(Boolean);
      const TASK_CYCLE_KEYS = ['rose', 'sky', 'emerald', 'orange', 'purple', 'cyan', 'gold', 'mint', 'lavender'];
      let prevTaskBorder = '';
      validCategoryItems.forEach((task, index) => {
        const taskObj = (typeof task === 'object' && task !== null) ? task : { task: String(task || '') };
        const taskText = taskObj.task || '';
        if (!taskText) return;
        const taskColor = taskObj.color || 'none';
        let colorStyle = getSemanticTaskStyle(taskText, id, taskColor);
        if (taskColor === 'none' && colorStyle.border === prevTaskBorder) {
          for (let cIdx = 0; cIdx < TASK_CYCLE_KEYS.length; cIdx++) {
            const altKey = TASK_CYCLE_KEYS[(index + colIndex + cIdx) % TASK_CYCLE_KEYS.length];
            const altStyle = TASK_COLOR_MAP[altKey];
            if (altStyle && altStyle.border !== prevTaskBorder) {
              colorStyle = altStyle;
              break;
            }
          }
        }
        prevTaskBorder = colorStyle.border;
        const iconDetails = (typeof getTaskIconDetails === 'function') ? getTaskIconDetails(taskText, id) : { icon: 'check-circle', color: 'text-purple-400' };
        const isTaskActive = (typeof activeTimerTask !== 'undefined' && activeTimerTask && activeTimerTask.category === id && activeTimerTask.index === index);
        const itemDiv = document.createElement('div');
        itemDiv.draggable = true;
        itemDiv.ondragstart = (e) => handleDragStart(e, id, index);
        itemDiv.ondragover = (e) => handleDragOver(e);
        itemDiv.ondragleave = (e) => handleDragLeave(e);
        itemDiv.ondragend = (e) => handleDragEnd(e);
        itemDiv.ondrop = (e) => handleItemDrop(e, id, index);
        const borderBgClass = isTaskActive 
          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_18px_rgba(251,191,36,0.25)]' 
          : `${colorStyle.border} ${colorStyle.bg} hover:brightness-125`;
        itemDiv.className = `group relative w-full h-auto min-h-[34px] flex items-center justify-between py-1.5 px-2.5 border-0 border-l-[3.5px] ${borderBgClass} text-gray-200 font-medium rounded-xl transition-colors`;
        const safeTaskEscaped = escapeHtml(taskText);
        const formattedTaskHtml = safeTaskEscaped.replace(/ &amp; /g, '&nbsp;&amp; ').replace(/ & /g, '&nbsp;& ');
        const hoverPairs = (typeof HOVER_COLOR_PAIRS !== 'undefined' ? HOVER_COLOR_PAIRS : (typeof window !== 'undefined' && window.HOVER_COLOR_PAIRS ? window.HOVER_COLOR_PAIRS : [
          { border: 'hover:border-purple-400/50', glow: 'hover:shadow-[0_0_15px_rgba(168,85,247,0.15)]', text: 'hover:text-purple-300' }
        ]));
        const pair = hoverPairs[(index + id.charCodeAt(0)) % hoverPairs.length];
        const recurrenceBadge = (taskObj.recurrence && taskObj.recurrence !== 'none')
          ? `<span class="px-1.5 py-0.2 rounded text-[9px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0 ml-auto mr-1">🔁 ${escapeHtml(t('recurrence_' + taskObj.recurrence) || taskObj.recurrence)}</span>`
          : '';
        const editTooltip = tr({ de: 'Klicken zum Bearbeiten', en: 'Click to edit', fr: 'Cliquer pour modifier', it: 'Clicca per modificare', es: 'Clic para editar', el: 'Κλικ για επεξεργασία' });
        const completeTooltip = tr({ de: 'Klicke zum Erledigt-Markieren ✔️', en: 'Click to mark as completed ✔️', fr: 'Cliquer pour marquer comme terminé ✔️', it: 'Clicca per segnare come completato ✔️', es: 'Clic para marcar como completada ✔️', el: 'Κλικ για σήμανση ως ολοκληρωμένο ✔️' });
        const is5MinClean = taskText.trim().toLowerCase() === '5min aufräumen' || taskText.trim().toLowerCase() === '5 min aufräumen' || !iconDetails.icon;
        const toolBadgesHTML = '';
        const checkIconInner = (is5MinClean || !iconDetails.icon)
          ? ''
          : svgFn(iconDetails.icon, `task-default-icon w-3.5 h-3.5 ${isTaskActive ? 'text-amber-400' : (colorStyle.iconColor || colorStyle.text)} transition-all duration-200 group-hover/check:opacity-0 group-hover/check:scale-50`);
        itemDiv.innerHTML = `
          <div class="flex items-center gap-2 flex-1 min-w-0 pr-6 select-none flex-wrap">
            <button onpointerdown="event.stopPropagation()" onmousedown="event.stopPropagation()" ontouchstart="event.stopPropagation()" ${safeOnClick('handleCompleteTask', [id, index, '$event'])} aria-label="${completeTooltip}" data-noodle-tooltip="${completeTooltip}" class="task-check-btn p-0 bg-transparent border-0 cursor-pointer shrink-0" title="${completeTooltip}">
              <span class="task-check-circle relative flex items-center justify-center w-5.5 h-5.5 rounded-full border border-white/20 bg-white/[0.04] hover:border-emerald-400 hover:bg-emerald-500/20 hover:scale-110 active:scale-90 transition-all duration-200 shrink-0 shadow-xs group/check">
                ${checkIconInner}
                ${svgFn('check', 'task-hover-check w-3.5 h-3.5 text-emerald-400 opacity-0 scale-50 group-hover/check:opacity-100 group-hover/check:scale-100 transition-all duration-200 absolute')}
              </span>
            </button>
            <span data-task-span="${escapeHtml(id)}-${index}" ${safeOnClick('editTaskInline', [id, index, '$event'])} class="task-text-span block text-xs leading-snug py-0.5 min-w-0 flex-1 font-medium hover:brightness-125 break-normal whitespace-normal cursor-pointer active:cursor-text ${isTaskActive ? 'text-[#569CD6] font-bold' : colorStyle.text} transition-all duration-150" title="${safeTaskEscaped} (${editTooltip})">${formattedTaskHtml}</span>
            ${recurrenceBadge}
            ${toolBadgesHTML}
          </div>
          <div class="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-150 shrink-0 z-40">
            <button ${safeOnClick('toggleTaskOptionsMenu', [id, index, '$event'])} aria-label="${tr({ de: 'Aufgabenoptionen öffnen', en: 'Open task options', fr: 'Ouvrir options', it: 'Apri opzioni', es: 'Abrir opciones', el: 'Επιλογές' })}" class="p-1 px-1.5 text-gray-200 hover:text-white bg-[#1a1a28] hover:bg-[#252538] border border-white/20 rounded-lg shadow-md transition cursor-pointer" title="${tr({ de: 'Optionen (Timer, Chrono, Steps, etc.)', en: 'Options (Timer, Chrono, Steps, etc.)', fr: 'Options (Minuteur, Chrono, Steps, etc.)', it: 'Opzioni (Timer, Cronometro, Steps, etc.)', es: 'Opciones (Timer, Crono, Steps, etc.)', el: 'Επιλογές (Timer, Chrono, Steps)' })}">
              ${svgFn('more-horizontal', 'w-3.5 h-3.5 text-gray-200 hover:text-white')}
            </button>
          </div>
        `;
        listEl.appendChild(itemDiv);
      });
      const addBtn = document.createElement('button'); addBtn.onclick = () => { openTaskAddColumns[id] = true; renderApp(); };
      addBtn.className = 'w-full min-h-[30px] p-1.5 rounded-xl border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.06] hover:border-emerald-400/50 hover:text-emerald-300 text-center text-xs text-gray-400 font-semibold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs group/addbtn mt-1';
      addBtn.innerHTML = `${svgFn('plus', 'w-3.5 h-3.5 text-emerald-400 group-hover/addbtn:scale-110 group-hover/addbtn:text-emerald-300 transition-transform')}<span>${t('add')}</span>`;

      const addInput = document.createElement('input'); addInput.type = 'text';
      addInput.placeholder = t('add');
      addInput.className = 'w-full min-h-[32px] p-1.5 px-2.5 rounded-xl border border-emerald-500/40 bg-[#0e0e16] text-left text-xs placeholder:text-gray-500 focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_12px_rgba(16,185,129,0.25)] transition cursor-text font-semibold text-white shadow-inner';
      addInput.onkeydown = (e) => {
        if (e.key === 'Enter' && addInput.value.trim()) {
          const taskText = addInput.value.trim();
          let addLabel = 'Aufgabe hinzugefügt';
          if (id === 'notes') addLabel = 'Notiz hinzugefügt';
          else if (id === 'termine') addLabel = 'Termin hinzugefügt';
          saveHistory(`${addLabel}: "${taskText.length > 25 ? taskText.substring(0, 22) + '...' : taskText}"`);
          const taskObj = (typeof ensureItemIdentity === 'function') 
            ? ensureItemIdentity(taskText, `task_${id}`)
            : { task: taskText };
          const curItems = getCurrentWorkspaceItems();
          if (!curItems[id]) curItems[id] = [];
          curItems[id].push(taskObj);
          addInput.value = '';
          openTaskAddColumns[id] = false;
          saveState(); renderApp(); if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
        }
        if (e.key === 'Escape') { openTaskAddColumns[id] = false; renderApp(); }
      };
      if (openTaskAddColumns[id]) {
        const inputWrap = document.createElement('div');
        inputWrap.className = 'w-full flex items-center gap-1.5 mt-1';
        inputWrap.appendChild(addInput);

        const submitAddBtn = document.createElement('button');
        submitAddBtn.type = 'button';
        submitAddBtn.className = 'p-1.5 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40 hover:border-emerald-400 text-xs font-bold transition cursor-pointer shrink-0 shadow-xs flex items-center justify-center';
        submitAddBtn.title = id === 'notes' ? tr({ de: 'Notiz hinzufügen (Enter)', en: 'Add note (Enter)', fr: 'Ajouter une note (Entrée)', it: 'Aggiungi nota (Invio)', es: 'Añadir nota (Enter)', el: 'Προσθήκη σημείωσης (Enter)' }) : (id === 'termine' ? tr({ de: 'Termin hinzufügen (Enter)', en: 'Add appointment (Enter)', fr: 'Ajouter un rendez-vous (Entrée)', it: 'Aggiungi appuntamento (Invio)', es: 'Añadir cita (Enter)', el: 'Προσθήκη ραντεβού (Enter)' }) : tr({ de: 'Aufgabe hinzufügen (Enter)', en: 'Add task (Enter)', fr: 'Ajouter une tâche (Entrée)', it: 'Aggiungi attività (Invio)', es: 'Añadir tarea (Enter)', el: 'Προσθήκη εργασίας (Enter)' }));
        submitAddBtn.innerHTML = `${svgFn('plus', 'w-3.5 h-3.5 text-emerald-300')}`;
        submitAddBtn.onclick = () => {
          if (addInput.value.trim()) {
            const taskText = addInput.value.trim();
            let addLabel = 'Aufgabe hinzugefügt';
            if (id === 'notes') addLabel = 'Notiz hinzugefügt';
            else if (id === 'termine') addLabel = 'Termin hinzugefügt';
            saveHistory(`${addLabel}: "${taskText.length > 25 ? taskText.substring(0, 22) + '...' : taskText}"`);
            const taskObj = (typeof ensureItemIdentity === 'function') 
              ? ensureItemIdentity(taskText, `task_${id}`)
              : { task: taskText };
            const curItems = getCurrentWorkspaceItems();
            if (!curItems[id]) curItems[id] = [];
            curItems[id].push(taskObj);
            addInput.value = '';
            openTaskAddColumns[id] = false;
            saveState(); renderApp(); if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
          }
        };
        inputWrap.appendChild(submitAddBtn);

        const suggestBtn = document.createElement('button');
        suggestBtn.type = 'button';
        suggestBtn.className = 'p-1.5 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold transition cursor-pointer shrink-0 shadow-xs flex items-center justify-center';
        suggestBtn.title = tr({ de: '💡 Aufgaben-Vorschläge & Inspiration', en: '💡 Task Suggestions & Inspiration', fr: '💡 Suggestions de tâches & Inspiration', it: '💡 Suggerimenti per le attività & Ispirazione', es: '💡 Sugerencias de tareas e inspiración', el: '💡 Προτάσεις εργασιών & Έμπνευση' });
        suggestBtn.innerHTML = '<span>💡</span>';
        suggestBtn.onclick = (e) => {
          e.stopPropagation();
          if (typeof openRoutinePresetsModal === 'function') {
            openRoutinePresetsModal('suggestions');
          }
        };
        inputWrap.appendChild(suggestBtn);
        listEl.appendChild(inputWrap);

        setTimeout(() => {
          if (typeof addInput.focus === 'function') addInput.focus();
          try { addInput.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch(e) {}
        }, 0);
      } else {
        listEl.appendChild(addBtn);
      }
    }
    fragment.appendChild(article);
  });

  main.appendChild(fragment);
  if (typeof updateShoppingListPopup === 'function') updateShoppingListPopup(true);
  if (typeof renderCookingPanel === 'function') renderCookingPanel(true);
  if (typeof renderLucideIcons === 'function') renderLucideIcons(false, main);
  if (typeof renderMobileCategoryTabs === 'function') renderMobileCategoryTabs();
  if (typeof updateUndoUI === 'function') updateUndoUI();
}

function renderMobileCategoryTabs() {
  const bar = document.getElementById('mobile-category-tabs');
  if (!bar) return;

  const curItems = getCurrentWorkspaceItems() || {};
  const doneList = getCurrentWorkspaceDone() || [];
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;

  let activeCat = localStorage.getItem('flowPlannerMobileCategory');
  if (!activeCat || !activeOrder.some(([id]) => id === activeCat)) {
    const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
    activeCat = activeOrder[0] ? activeOrder[0][0] : (ws === 'study' ? 'study_focus' : (ws === 'work' ? 'work_focus' : 'daily'));
  }
  document.body.dataset.mobileCat = activeCat;

  const allListsBtnHtml = `
    <button onclick="openMobileListsSheet()" class="mobile-tab-btn bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 hover:text-white font-bold shrink-0 shadow-sm" title="${tr({ de: 'Alle Tabellen & Listen anzeigen', en: 'Show all tables & lists', es: 'Mostrar todas las listas', fr: 'Afficher toutes les listes', it: 'Mostra tutti gli elenchi', el: 'Εμφάνιση όλων των λιστών' })}">
      <i data-lucide="layout-grid" class="w-3.5 h-3.5 text-purple-300"></i>
      <span>${tr({ de: 'Alle Listen', en: 'All Lists', es: 'Todas', fr: 'Toutes', it: 'Tutte', el: 'Όλες' })}</span>
    </button>
  `;

  const tabsHtml = activeOrder.map(([id, iconKey, customTitle]) => {
    const isActive = id === activeCat;
    const isDone = id === 'done';
    const activeCount = (curItems[id] || []).length;
    const count = isDone ? doneList.length : activeCount;
    const shortLabel = (customTitle || t(id)).replace(/\s*\(.*?\)\s*$/, '');

    return `
      <button ${safeOnClick('setMobileCategory', [id])} class="mobile-tab-btn ${isActive ? 'mobile-tab-active' : ''}" data-cat="${escapeHtml(id)}">
        <i data-lucide="${escapeHtml(iconKey)}" class="w-3.5 h-3.5"></i>
        <span>${escapeHtml(shortLabel)}</span>
        <span class="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold ${isActive ? 'bg-white/25 text-white' : 'bg-white/10 text-gray-400'}">${count}</span>
      </button>
    `;
  }).join('');

  const addListBtnHtml = `
    <button onclick="openAddListInline(true)" class="mobile-tab-btn opacity-85 hover:opacity-100 border border-dashed border-purple-500/40 bg-purple-500/10 text-purple-300 hover:text-white" title="${tr({ de: 'Neue Karte hinzufügen', en: 'Add new card', es: 'Añadir nueva lista', fr: 'Ajouter une nouvelle liste', it: 'Aggiungi nuova lista', el: 'Προσθήκη νέας λίστας' })}">
      <i data-lucide="plus" class="w-3.5 h-3.5 text-purple-400"></i>
      <span>+ ${tr({ de: 'Karte', en: 'List', es: 'Lista', fr: 'Liste', it: 'Lista', el: 'Λίστα' })}</span>
    </button>
  `;

  bar.innerHTML = allListsBtnHtml + tabsHtml + addListBtnHtml;
  renderLucideIcons(false, bar);
  if (typeof updateMobileHeaderUI === 'function') updateMobileHeaderUI();
}

function setMobileCategory(id) {
  if (document.body.dataset.mobileNav && document.body.dataset.mobileNav !== 'planer') {
    if (typeof switchMobileNavTab === 'function') switchMobileNavTab('planer');
  }
  document.body.dataset.mobileCat = id;
  localStorage.setItem('flowPlannerMobileCategory', id);
  document.querySelectorAll('.mobile-tab-btn').forEach(btn => {
    const isAct = btn.dataset.cat === id;
    btn.classList.toggle('mobile-tab-active', isAct);
    if (isAct) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });
  document.querySelectorAll('main > article').forEach(col => {
    const isAct = col.dataset.category === id || col.id === `col-${id}`;
    col.classList.toggle('mobile-active-col', isAct);
  });
  const main = document.querySelector('main');
  if (main) main.scrollIntoView({ behavior: 'instant', block: 'start' });
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (typeof updateMobileHeaderUI === 'function') updateMobileHeaderUI();
}

function stepMobileCategory(direction = 1) {
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
  const currentCat = document.body.dataset.mobileCat || (activeOrder[0] ? activeOrder[0][0] : 'daily');
  const idx = activeOrder.findIndex(([id]) => id === currentCat);
  if (idx === -1) return;
  const nextIdx = (idx + direction + activeOrder.length) % activeOrder.length;
  setMobileCategory(activeOrder[nextIdx][0]);
}

/**
 * Updates the compact mobile header bar (Workspace label, active list title, count, undo badge).
 */
function updateMobileHeaderUI() {
  if (typeof document === 'undefined') return;
  const currentWs = (state && state.activeWorkspace) ? state.activeWorkspace : 'private';

  // 1. Workspace Pill
  const wsIcon = document.getElementById('mobile-ws-icon');
  const wsLabel = document.getElementById('mobile-ws-label');
  if (wsIcon && wsLabel) {
    if (currentWs === 'shared') {
      wsIcon.textContent = '👥';
      wsLabel.textContent = 'Team';
    } else if (currentWs === 'study') {
      wsIcon.textContent = '🎓';
      wsLabel.textContent = typeof t === 'function' ? t('workspace_study') : 'Studium';
    } else if (currentWs === 'work') {
      wsIcon.textContent = '💼';
      wsLabel.textContent = typeof t === 'function' ? t('workspace_work') : 'Arbeit';
    } else {
      wsIcon.textContent = '🏠';
      wsLabel.textContent = typeof t === 'function' ? t('workspace_private') : 'Privat';
    }
  }

  // 2. Active List Pill
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
  const currentCat = document.body.dataset.mobileCat || (activeOrder[0] ? activeOrder[0][0] : 'daily');
  const catObj = activeOrder.find(([id]) => id === currentCat);
  const curItems = typeof getCurrentWorkspaceItems === 'function' ? (getCurrentWorkspaceItems() || {}) : {};
  const doneList = typeof getCurrentWorkspaceDone === 'function' ? (getCurrentWorkspaceDone() || []) : [];

  const count = currentCat === 'done' ? doneList.length : (curItems[currentCat] || []).length;
  const title = catObj ? (catObj[2] || (typeof t === 'function' ? t(catObj[0]) : catObj[0])) : currentCat;
  const shortTitle = title.replace(/\s*\(.*?\)\s*$/, '');
  const iconKey = catObj ? catObj[1] : 'list-todo';

  const listTitleEl = document.getElementById('mobile-header-list-title');
  const listCountEl = document.getElementById('mobile-header-list-count');
  const listIconEl = document.getElementById('mobile-header-list-icon');
  if (listTitleEl) listTitleEl.textContent = shortTitle;
  if (listCountEl) listCountEl.textContent = String(count);
  if (listIconEl && iconKey) {
    listIconEl.setAttribute('data-lucide', iconKey);
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, listIconEl.parentElement);
  }

  // 3. Undo Badge & Button state
  const stack = (typeof window !== 'undefined' && Array.isArray(window.historyStack)) ? window.historyStack : (typeof historyStack !== 'undefined' && Array.isArray(historyStack) ? historyStack : []);
  const hasHistory = stack.length > 0;
  const undoBtn = document.getElementById('mobile-header-undo-btn');
  const undoBadge = document.getElementById('mobile-undo-badge');
  if (undoBtn) {
    undoBtn.disabled = !hasHistory;
    undoBtn.classList.toggle('opacity-40', !hasHistory);
    undoBtn.classList.toggle('pointer-events-none', !hasHistory);
  }
  if (undoBadge) {
    if (hasHistory) {
      undoBadge.textContent = stack.length;
      undoBadge.classList.remove('hidden');
    } else {
      undoBadge.classList.add('hidden');
    }
  }
}

/**
 * Opens the native Bottom-Sheet modal with all tables/lists for the active workspace.
 */
function openMobileListsSheet() {
  const modal = document.getElementById('modal-mobile-lists-sheet');
  if (!modal) return;
  renderMobileListsSheet();
  modal.classList.remove('hidden');
}

function closeMobileListsSheet() {
  const modal = document.getElementById('modal-mobile-lists-sheet');
  if (modal) modal.classList.add('hidden');
}

function toggleMobileWorkspaceSheet(event) {
  if (event) event.stopPropagation();
  const dropdown = document.getElementById('dropdown-mobile-workspace');
  if (!dropdown) return;
  dropdown.classList.toggle('hidden');
}

function closeMobileWorkspaceDropdown() {
  const dropdown = document.getElementById('dropdown-mobile-workspace');
  if (dropdown) dropdown.classList.add('hidden');
}

/**
 * Renders the lists and tables cards inside the Bottom-Sheet.
 */
function renderMobileListsSheet() {
  const container = document.getElementById('mobile-lists-sheet-grid');
  const subTitle = document.getElementById('mobile-lists-sheet-subtitle');
  if (!container) return;

  const currentWs = (state && state.activeWorkspace) ? state.activeWorkspace : 'private';
  const isWork = currentWs === 'work';
  const isStudy = currentWs === 'study';
  const isShared = currentWs === 'shared';
  const wsLabel = isShared ? 'Team' : (isStudy ? (typeof t === 'function' ? t('workspace_study') : 'Studium') : (isWork ? (typeof t === 'function' ? t('workspace_work') : 'Arbeit') : (typeof t === 'function' ? t('workspace_private') : 'Privat')));
  if (subTitle) subTitle.textContent = `${tr({ de: 'Arbeitsbereich', en: 'Workspace', es: 'Espacio', fr: 'Espace', it: 'Spazio', el: 'Χώρος' })}: ${wsLabel}`;

  // Update workspace buttons inside sheet
  ['private', 'work', 'study', 'shared'].forEach(ws => {
    const btn = document.getElementById(`mob-sheet-ws-${ws}`);
    if (btn) {
      const isSel = currentWs === ws;
      btn.className = `py-1.5 px-1 rounded-xl text-center transition cursor-pointer text-xs font-semibold ${
        isSel
          ? 'bg-purple-600/40 text-white border border-purple-400/60 shadow-sm'
          : 'text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent'
      }`;
    }
  });

  const curItems = typeof getCurrentWorkspaceItems === 'function' ? (getCurrentWorkspaceItems() || {}) : {};
  const doneList = typeof getCurrentWorkspaceDone === 'function' ? (getCurrentWorkspaceDone() || []) : [];
  const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
  const currentCat = document.body.dataset.mobileCat || (activeOrder[0] ? activeOrder[0][0] : 'daily');

  let html = '';
  activeOrder.forEach(([id, iconKey, customTitle]) => {
    const isActive = id === currentCat;
    const isDone = id === 'done';
    const count = isDone ? doneList.length : (curItems[id] || []).length;
    const title = customTitle || (typeof t === 'function' ? t(id) : id);
    const shortTitle = title.replace(/\s*\(.*?\)\s*$/, '');

    html += `
      <button type="button" ${safeOnClick('setMobileCategory;closeMobileListsSheet', [[id], []])} class="w-full p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer text-left active:scale-[0.98] ${
        isActive
          ? 'bg-purple-500/20 border-purple-400/60 shadow-[0_0_15px_rgba(168,85,247,0.25)] ring-1 ring-purple-400/30'
          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/20'
      }">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            isActive ? 'bg-purple-500/30 text-purple-200 border border-purple-400/40' : 'bg-white/5 text-gray-300 border border-white/10'
          }">
            <i data-lucide="${escapeHtml(iconKey || 'list')}" class="w-4 h-4"></i>
          </div>
          <div class="min-w-0">
            <div class="text-xs font-bold ${isActive ? 'text-white' : 'text-gray-200'} truncate flex items-center gap-1.5">
              <span>${escapeHtml(shortTitle)}</span>
              ${isActive ? '<span class="text-[8.5px] px-1.5 py-0.2 rounded-full bg-purple-500/30 text-purple-200 border border-purple-400/40 font-mono font-bold">Aktiv</span>' : ''}
            </div>
            <div class="text-[10.5px] text-gray-400 truncate mt-0.5">
              ${count} ${count === 1 ? tr({ de: 'Aufgabe', en: 'Task', es: 'Tarea', fr: 'Tâche', it: 'Attività', el: 'Εργασία' }) : tr({ de: 'Aufgaben', en: 'Tasks', es: 'Tareas', fr: 'Tâches', it: 'Attività', el: 'Εργασίες' })}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            isActive ? 'bg-purple-500 text-white shadow-xs' : 'bg-white/10 text-gray-300'
          }">${count}</span>
          <i data-lucide="chevron-right" class="w-3.5 h-3.5 ${isActive ? 'text-purple-300' : 'text-gray-500'}"></i>
        </div>
      </button>
    `;
  });

  container.innerHTML = html;
  if (typeof renderLucideIcons === 'function') renderLucideIcons(false, container);
  else if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
}

/**
 * Switches the mobile bottom-navigation view (planer / focus / audio / tools).
 * Any floating panel or modal is closed first, otherwise it would sit on top
 * of the selected view and the tap would appear to "do nothing".
 */
function switchMobileNavTab(tabName) {
  if (!tabName) tabName = 'planer';
  document.body.dataset.mobileNav = tabName;
  try {
    localStorage.setItem('flowPlannerMobileNav', tabName);
    localStorage.setItem('flow_active_mobile_tab', tabName);
  } catch (e) { /* storage may be unavailable (private mode) */ }

  // Zen mode hides most of the UI – leave it so the chosen view is visible.
  try {
    if (typeof isMinimalist !== 'undefined' && isMinimalist && typeof toggleMinimalist === 'function') {
      toggleMinimalist();
    }
  } catch (e) { /* ignore */ }

  try {
    if (typeof closeAllPanelsAndModals === 'function') closeAllPanelsAndModals();
    if (typeof syncHeaderToolsMenuState === 'function') syncHeaderToolsMenuState();
  } catch (e) { /* ignore */ }

  document.querySelectorAll('.mobile-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.id === `mob-nav-${tabName}`);
  });
  document.querySelectorAll('.mobile-view-pane').forEach(pane => {
    pane.classList.toggle('mobile-tab-active', pane.id === `mobile-view-${tabName}`);
  });

  if (tabName === 'menu') {
    if (typeof openMobileMenuDrawer === 'function') openMobileMenuDrawer();
    return;
  }

  if (tabName === 'planer') {
    const activeOrder = typeof getActiveCategoriesOrder === 'function' ? getActiveCategoriesOrder() : categoriesOrder;
    const curCat = document.body.dataset.mobileCat || (activeOrder[0] ? activeOrder[0][0] : 'daily');
    setMobileCategory(curCat);
  } else if (tabName === 'focus') {
    try { if (typeof updateTimerDisplay === 'function') updateTimerDisplay(); } catch (e) { /* ignore */ }
  } else if (tabName === 'audio') {
    try { if (typeof updateSoundscapeUI === 'function') updateSoundscapeUI(); } catch (e) { /* ignore */ }
  } else if (tabName === 'tools') {
    try { if (typeof renderLucideIcons === 'function') renderLucideIcons(); } catch (e) { /* ignore */ }
  }

  try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
  if (typeof renderLucideIcons === 'function') renderLucideIcons();
  if (typeof updateMobileHeaderUI === 'function') updateMobileHeaderUI();
}

/** Opens the shopping panel directly on the pantry tab (used by the mobile tools view). */
function openPantryModal() {
  const panel = document.getElementById('panel-shopping');
  if (panel && panel.classList.contains('hidden') && typeof togglePanel === 'function') togglePanel('shopping');
  if (typeof switchShoppingTab === 'function') switchShoppingTab('pantry');
}

/** Opens the cooking panel directly on the recipes tab (used by the mobile tools view). */
function openRecipeModal() {
  const panel = document.getElementById('panel-cooking');
  if (panel && panel.classList.contains('hidden') && typeof togglePanel === 'function') togglePanel('cooking');
  if (typeof switchCookingTab === 'function') switchCookingTab('recipes');
}

/**
 * Nur Handy: Optionen-Panel (Farbschema & Sprache) öffnen/schließen. Erreichbar über den
 * "Farbschema & Sprache"-Knopf in der Menü-Schublade (nicht mehr über einen eigenen
 * Kopfzeilen-Knopf, der jetzt die Menü-Schublade selbst öffnet).
 * Das Panel steckt am Desktop im Optionen-Knopf der Desktop-Kopfzeile, die auf dem Handy
 * ausgeblendet ist (display:none). Deshalb wird es auf dem Handy an <body> gehängt und
 * beim Wechsel zurück auf Desktop-Breite wieder an seinen ursprünglichen Platz gesetzt.
 */
const MOBILE_OPTIONS_QUERY = '(max-width: 768px)';

function isMobileOptionsLayout() {
  try { return window.matchMedia(MOBILE_OPTIONS_QUERY).matches; } catch (e) { return window.innerWidth <= 768; }
}

function placeSettingsDropdown(mobile) {
  const panel = document.getElementById('panel-settings-dropdown');
  if (!panel) return null;
  if (mobile) {
    if (panel.parentElement !== document.body) document.body.appendChild(panel);
  } else {
    const home = document.getElementById('header-btn-options-container');
    if (home && panel.parentElement !== home) {
      home.appendChild(panel);
      panel.style.removeProperty('top');
    }
  }
  return panel;
}

function setMobileOptionsExpanded(open) {
  const btn = document.getElementById('mobile-menu-theme-lang-btn');
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.classList.toggle('is-active', open);
  }
}

function toggleMobileOptionsMenu(event) {
  if (event) { try { event.stopPropagation(); } catch (e) { /* ignore */ } }
  const panel = placeSettingsDropdown(true);
  if (!panel) return;
  const willOpen = panel.classList.contains('hidden');
  if (willOpen) {
    // Direkt unter dem (zweizeiligen) mobilen Kopfbereich anzeigen
    const header = document.querySelector('#app header');
    const bottom = header ? Math.round(header.getBoundingClientRect().bottom) : 0;
    if (bottom > 0) panel.style.setProperty('top', `${bottom + 6}px`, 'important');
    panel.classList.remove('hidden', 'noodle-panel-peeking');
    if (typeof renderLucideIcons === 'function') { try { renderLucideIcons(false, panel); } catch (e) { /* ignore */ } }
  } else {
    panel.classList.add('hidden');
  }
  setMobileOptionsExpanded(willOpen);
}

/**
 * Nur Handy: Wetter- & Datum/Kalender-Widget (#date-container) oben zentral in der ersten
 * Kopfzeile anzeigen (Slot #mobile-header-date-slot), zwischen Logo und Menü-Knopf. Das Widget
 * bleibt dasselbe DOM-Element wie am Desktop (keine doppelten IDs), wird also je nach Breite
 * dorthin bzw. zurück an seinen Desktop-Platz (Anker #date-container-desktop-anchor) verschoben.
 */
function placeDateWeatherWidget(mobile) {
  const widget = document.getElementById('date-container');
  if (!widget) return null;
  if (mobile) {
    const slot = document.getElementById('mobile-header-date-slot');
    if (slot && widget.parentElement !== slot) slot.appendChild(widget);
    widget.classList.add('mobile-header-date-widget');
    widget.classList.remove('hidden', 'sm:flex');
    widget.classList.add('flex');
  } else {
    const anchor = document.getElementById('date-container-desktop-anchor');
    if (anchor && widget.parentElement !== anchor.parentElement) {
      anchor.parentElement.insertBefore(widget, anchor.nextSibling);
    }
    widget.classList.remove('mobile-header-date-widget', 'flex');
    widget.classList.add('hidden', 'sm:flex');
  }
  return widget;
}

/**
 * "Was nun?"- und Brainstorming-Knopf auf dem Handy als kompakte Icon-Knöpfe direkt neben
 * das Datum/Wetter-Widget in der Kopfzeile stellen (gleiches DOM-Element wie am Desktop,
 * keine Duplikate). Reihenfolge im Slot: Datum/Wetter, Was-nun, Brainstorming.
 */
function placeMobileQuickButtons(mobile) {
  const slot = document.getElementById('mobile-header-date-slot');
  const whatnow = document.getElementById('btn-whatnow-dance');
  const brainstorm = document.getElementById('btn-header-brainstorm');
  [whatnow, brainstorm].forEach((btn) => {
    if (!btn) return;
    if (!btn.dataset.desktopParent) {
      // Ursprünglichen Desktop-Platz einmalig merken, um später dorthin zurückzukehren
      btn.dataset.desktopParent = '1';
      btn._desktopNextSibling = btn.nextSibling;
      btn._desktopParentEl = btn.parentElement;
    }
    if (mobile) {
      if (slot && btn.parentElement !== slot) slot.appendChild(btn);
      btn.classList.add('mobile-header-icon-btn');
    } else {
      const parentEl = btn._desktopParentEl;
      if (parentEl && btn.parentElement !== parentEl) {
        if (btn._desktopNextSibling && btn._desktopNextSibling.parentElement === parentEl) {
          parentEl.insertBefore(btn, btn._desktopNextSibling);
        } else {
          parentEl.appendChild(btn);
        }
      }
      btn.classList.remove('mobile-header-icon-btn');
    }
  });
  return { whatnow, brainstorm };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // Beim Wechsel Handy <-> Desktop das Panel an den passenden Platz setzen
  try {
    const mq = window.matchMedia(MOBILE_OPTIONS_QUERY);
    const onChange = () => {
      placeDateWeatherWidget(mq.matches);
      placeMobileQuickButtons(mq.matches);
      if (!mq.matches) {
        placeSettingsDropdown(false);
        setMobileOptionsExpanded(false);
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    // Direkt beim Laden einmal an die richtige Stelle setzen
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        placeDateWeatherWidget(mq.matches);
        placeMobileQuickButtons(mq.matches);
      });
    } else {
      placeDateWeatherWidget(mq.matches);
      placeMobileQuickButtons(mq.matches);
    }
  } catch (e) { /* matchMedia nicht verfügbar */ }
  // aria-expanded des Handy-Knopfs mit dem tatsächlichen Zustand des Panels abgleichen
  document.addEventListener('click', () => {
    setTimeout(() => {
      const panel = document.getElementById('panel-settings-dropdown');
      setMobileOptionsExpanded(Boolean(panel && !panel.classList.contains('hidden') && isMobileOptionsLayout()));
    }, 0);
  });
}

window.toggleMobileOptionsMenu = toggleMobileOptionsMenu;
if (typeof globalThis !== 'undefined') globalThis.toggleMobileOptionsMenu = toggleMobileOptionsMenu;
window.placeDateWeatherWidget = placeDateWeatherWidget;
if (typeof globalThis !== 'undefined') globalThis.placeDateWeatherWidget = placeDateWeatherWidget;
window.placeMobileQuickButtons = placeMobileQuickButtons;
if (typeof globalThis !== 'undefined') globalThis.placeMobileQuickButtons = placeMobileQuickButtons;

/** No-op safety hook: some buttons call this after opening a modal. */
function closeHubModal() {
  const hub = document.getElementById('modal-mobile-quick-menu');
  if (hub) hub.classList.add('hidden');
}

window.setMobileCategory = setMobileCategory;
window.stepMobileCategory = stepMobileCategory;
window.switchMobileNavTab = switchMobileNavTab;
window.openMobileListsSheet = openMobileListsSheet;
window.closeMobileListsSheet = closeMobileListsSheet;
window.renderMobileListsSheet = renderMobileListsSheet;
window.toggleMobileWorkspaceSheet = toggleMobileWorkspaceSheet;
window.closeMobileWorkspaceDropdown = closeMobileWorkspaceDropdown;
window.updateMobileHeaderUI = updateMobileHeaderUI;

if (typeof window.openPantryModal !== 'function') window.openPantryModal = openPantryModal;
if (typeof window.openRecipeModal !== 'function') window.openRecipeModal = openRecipeModal;
if (typeof window.closeHubModal !== 'function') window.closeHubModal = closeHubModal;
if (typeof globalThis !== 'undefined') {
  globalThis.setMobileCategory = setMobileCategory;
  globalThis.stepMobileCategory = stepMobileCategory;
  globalThis.switchMobileNavTab = switchMobileNavTab;
  globalThis.openMobileListsSheet = openMobileListsSheet;
  globalThis.closeMobileListsSheet = closeMobileListsSheet;
  globalThis.renderMobileListsSheet = renderMobileListsSheet;
  globalThis.toggleMobileWorkspaceSheet = toggleMobileWorkspaceSheet;
  globalThis.closeMobileWorkspaceDropdown = closeMobileWorkspaceDropdown;
  globalThis.updateMobileHeaderUI = updateMobileHeaderUI;
}

function handleCompleteTask(category, index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const curDone = getCurrentWorkspaceDone();
  if (!curItems || !curItems[category]) return;

  // Sanitize array & retrieve task
  curItems[category] = (curItems[category] || []).filter(Boolean);
  const rawTask = curItems[category][index];
  if (!rawTask) return;

  let taskEl = null;
  if (event && event.currentTarget) {
    taskEl = event.currentTarget.closest('div[draggable="true"]');
  }
  const clientX = event?.clientX || (taskEl ? taskEl.getBoundingClientRect().left + 40 : null);
  let taskText = (typeof rawTask === 'object' && rawTask !== null) ? (rawTask.task || rawTask.name || '') : String(rawTask || '');
  if (typeof rawTask === 'object' && rawTask !== null && rawTask.date) {
    let locInfo = rawTask.location ? ` @ ${rawTask.location}` : '';
    taskText += ` (${formatTerminDate(rawTask.date, rawTask.time)}${locInfo})`;
  }

  let doneAction = 'Aufgabe erledigt';
  let collabAction = 'hat Aufgabe erledigt';
  if (category === 'notes') {
    doneAction = 'Notiz abgehakt';
    collabAction = 'hat Notiz abgehakt';
  } else if (category === 'termine') {
    doneAction = 'Termin abgeschlossen';
    collabAction = 'hat Termin abgeschlossen';
  }

  saveHistory(`${doneAction}: "${taskText.length > 25 ? taskText.substring(0, 22) + '...' : taskText}"`);
  const ws = (state && state.activeWorkspace) ? state.activeWorkspace : 'private';
  if (typeof trackItemDeletion === 'function') {
    trackItemDeletion(rawTask, category, ws);
  }
  // Remove immediately to eliminate blank gaps
  curItems[category].splice(index, 1);
  curItems[category] = curItems[category].filter(Boolean);

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const todayStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];

  const doneEntry = {
    id: (typeof rawTask === 'object' && rawTask !== null && rawTask.id) ? rawTask.id : ('done_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4)),
    task: taskText,
    origin: category,
    date: todayStr,
    time: timeStr
  };

  curDone.push(doneEntry);
  if (typeof logCompletion === 'function') logCompletion(doneEntry);

  const s = (typeof state !== 'undefined' && state) ? state : (typeof window !== 'undefined' && window.state ? window.state : null);
  if (s) {
    if (s.activeWorkspace === 'study') {
      if (!Array.isArray(s.studyDone)) s.studyDone = [];
      if (!s.studyDone.some(d => d === doneEntry || (typeof d === 'object' && d && d.task === doneEntry.task && d.time === doneEntry.time))) {
        s.studyDone.push(doneEntry);
      }
    } else if (s.activeWorkspace === 'work') {
      if (!Array.isArray(s.workDone)) s.workDone = [];
      if (!s.workDone.some(d => d === doneEntry || (typeof d === 'object' && d && d.task === doneEntry.task && d.time === doneEntry.time))) {
        s.workDone.push(doneEntry);
      }
    } else {
      if (!Array.isArray(s.done)) s.done = [];
      if (!s.done.some(d => d === doneEntry || (typeof d === 'object' && d && d.task === doneEntry.task && d.time === doneEntry.time))) {
        s.done.push(doneEntry);
      }
    }
    if (category === 'occasionally' && /(aufräum|aufraeum|aufraum|tidy|ordenar|ranger|riordinar|τακτοποί)/i.test(taskText)) {
      s.lastOccasionalAufräumenDoneDate = todayStr;
    }
  }

  if (state && state.completedSteps) delete state.completedSteps[taskText];

  saveState();
  if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
    cloudSyncEngine.triggerImmediatePush();
  }

  if (typeof CollabEngine !== 'undefined') {
    CollabEngine.broadcastBoardEvent(`${collabAction}: "${taskText.substring(0, 32)}"`);
  }
  
  // Positives Feedback: Schnelles Text-Lob & angenehmer Sound-Chime (KEINE Sprachausgabe, KEIN Konfetti-Gewitter)
  if (typeof showPraise === 'function') showPraise();
  if (typeof playCheerfulSuccessJingle === 'function') {
    playCheerfulSuccessJingle();
  } else if (typeof playProceduralSound === 'function') {
    playProceduralSound(3);
  }

  // Dezentes haptisches und taktiles Feedback
  if (typeof triggerHapticFeedback === 'function') triggerHapticFeedback('light');
  if (typeof playTactileClickSound === 'function') playTactileClickSound();

  renderApp();
  if (typeof updateZenView === 'function') updateZenView();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();

  // 100% Celebration Check & Feierabend-Trigger
  let categoryEmpty = (curItems[category] || []).length === 0;
  let allDone = false;
  if (curItems) {
    let remainingTotal = 0;
    Object.keys(curItems).forEach(col => {
      if (Array.isArray(curItems[col])) remainingTotal += curItems[col].length;
    });
    allDone = (remainingTotal === 0);
  }

  if (allDone) {
    // Sanfter, verzögerter Feierabend-Trigger (verhindert Reiz-Kaskaden)
    setTimeout(() => {
      openFeierabendModal();
    }, 550);
  } else if (categoryEmpty) {
    showToast(tr({
      de: `Karte "${t(category)}" zu 100% erledigt! 🌟`,
      en: `Card "${t(category)}" 100% completed! 🌟`,
      fr: `Carte "${t(category)}" terminée à 100% ! 🌟`,
      it: `Scheda "${t(category)}" completata al 100%! 🌟`,
      es: `¡Tarjeta "${t(category)}" completada al 100%! 🌟`,
      el: `Η κάρτα "${t(category)}" ολοκληρώθηκε 100%! 🌟`
    }));
  }
}

function openFeierabendModal() {
  const modal = document.getElementById('feierabend-celebration-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  renderLucideIcons();
}

function closeFeierabendModal() {
  const modal = document.getElementById('feierabend-celebration-modal');
  if (modal) modal.classList.add('hidden');
}

function startFeierabendChillMode() {
  closeFeierabendModal();
  // Schalte nahtlos in die Zen-Chill-Ansicht um (visuelle Entlastung, verdeckt das Arbeits-Board)
  if (typeof isMinimalist !== 'undefined' && !isMinimalist && typeof toggleMinimalist === 'function') {
    toggleMinimalist();
  }
  showToast(tr({
    de: 'Feierabend & Zen-Modus aktiv 🍃 Entspanne dich!',
    en: 'Chill mode activated! 🍃 Relax and unwind!',
    fr: 'Mode détente activé ! 🍃 Profite bien !',
    it: 'Modalità relax attivata! 🍃 Buon riposo!',
    es: '¡Modo relax activado! 🍃 ¡A descansar!',
    el: 'Λειτουργία χαλάρωσης ενεργοποιήθηκε! 🍃'
  }));
  if (typeof startAmbientSound === 'function') {
    startAmbientSound('lofi_sunshine');
  }
}
window.openFeierabendModal = openFeierabendModal;
window.closeFeierabendModal = closeFeierabendModal;
window.startFeierabendChillMode = startFeierabendChillMode;

function deleteTask(category, index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const taskObj = curItems[category]?.[index];
  const taskText = typeof taskObj === 'object' ? (taskObj?.task || taskObj?.name || '') : String(taskObj || '');
  
  let entityLabel = 'Aufgabe';
  let toastMsg = t('toast_task_deleted');
  
  if (category === 'notes') {
    entityLabel = 'Notiz';
    toastMsg = t('toast_note_deleted') || (typeof tr === 'function' ? tr({
      de: 'Notiz gelöscht.',
      en: 'Note deleted.',
      fr: 'Note supprimée.',
      it: 'Nota eliminata.',
      es: 'Nota eliminada.',
      el: 'Η σημείωση διαγράφηκε.'
    }) : 'Notiz gelöscht.');
  } else if (category === 'termine') {
    entityLabel = 'Termin';
    toastMsg = t('toast_termin_deleted') || (typeof tr === 'function' ? tr({
      de: 'Termin gelöscht.',
      en: 'Appointment deleted.',
      fr: 'Rendez-vous supprimé.',
      it: 'Appuntamento eliminato.',
      es: 'Cita eliminada.',
      el: 'Το ραντεβού διαγράφηκε.'
    }) : 'Termin gelöscht.');
  } else if (category === 'done') {
    entityLabel = 'Erledigte Aufgabe';
    toastMsg = (typeof tr === 'function') ? tr({
      de: 'Erledigte Aufgabe gelöscht.',
      en: 'Completed task deleted.',
      fr: 'Tâche terminée supprimée.',
      it: 'Attività completata eliminata.',
      es: 'Tarea completada eliminada.',
      el: 'Η ολοκληρωμένη εργασία διαγράφηκε.'
    }) : 'Erledigte Aufgabe gelöscht.';
  }

  const snippet = taskText ? `"${taskText.length > 25 ? taskText.substring(0, 22) + '...' : taskText}"` : entityLabel;
  saveHistory(`${entityLabel} gelöscht: ${snippet}`);
  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (typeof trackItemDeletion === 'function') {
    trackItemDeletion(taskObj, category, ws);
  }

  if (curItems[category]) curItems[category].splice(index, 1);
  if (category === 'occasionally' && /(aufräum|aufraeum|aufraum|tidy|ordenar|ranger|riordinar|τακτοποί)/i.test(taskText)) {
    const sState = (typeof state !== 'undefined' && state) ? state : (typeof window !== 'undefined' && window.state ? window.state : null);
    if (sState) sState.lastOccasionalAufräumenDoneDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
  }
  if (taskText && state.completedSteps) delete state.completedSteps[taskText];
  saveState();
  if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
    cloudSyncEngine.triggerImmediatePush();
  }
  if (typeof showToast === "function") showToast(toastMsg, { undo: true, duration: 5000 });
  if (typeof renderApp === "function") renderApp();
  if (typeof updateZenView === "function") updateZenView();
  if (typeof populateHelperTaskSelect === "function") populateHelperTaskSelect();
}


function handleRestoreDoneTask(doneIndex) {
  const curDone = getCurrentWorkspaceDone();
  const curItems = getCurrentWorkspaceItems();
  const reversedIndex = curDone.length - 1 - doneIndex;
  const item = curDone[reversedIndex]; if (!item) return;
  const taskText = (typeof item === 'object' && item !== null) ? (item.task || item.name || '') : String(item || '');
  const originCat = item && item.origin ? item.origin : 'daily';

  let entityLabel = 'Aufgabe';
  let restoreToast = t('toast_task_restored') || 'Aufgabe wiederhergestellt ↩️';

  if (originCat === 'notes') {
    entityLabel = 'Notiz';
    restoreToast = t('toast_note_restored') || 'Notiz wiederhergestellt ↩️';
  } else if (originCat === 'termine') {
    entityLabel = 'Termin';
    restoreToast = t('toast_termin_restored') || 'Termin wiederhergestellt ↩️';
  }

  const snippet = taskText ? `"${taskText.length > 25 ? taskText.substring(0, 22) + '...' : taskText}"` : entityLabel;
  saveHistory(`${entityLabel} wiederhergestellt: ${snippet}`);
  const ws = state && state.activeWorkspace ? state.activeWorkspace : 'private';
  if (typeof trackItemDeletion === 'function') {
    trackItemDeletion(item, 'done', ws);
  }
  curDone.splice(reversedIndex, 1);
  const fallbackCat = ws === 'study' ? 'study_focus' : (ws === 'work' ? 'work_focus' : 'daily');
  const targetCat = (item && item.origin && curItems[item.origin]) ? item.origin : fallbackCat;
  if (typeof clearItemTombstone === 'function') {
    clearItemTombstone(taskText, targetCat, ws);
  }
  if (!curItems[targetCat]) curItems[targetCat] = [];
  curItems[targetCat].push(taskText);
  saveState();
  if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
    cloudSyncEngine.triggerImmediatePush();
  }
  showToast(restoreToast);
  renderApp();
  if (typeof updateZenView === 'function') updateZenView();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
}

let draggedItemInfo = null;

function cleanupDragIndicators() {
  document.querySelectorAll('.dragging, .drag-insert-top, .drag-insert-bottom, .drag-over').forEach(el => {
    el.classList.remove('dragging', 'drag-insert-top', 'drag-insert-bottom', 'drag-over');
  });
}

function handleDragStart(e, category, index) {
  draggedItemInfo = { category, index, element: e.currentTarget };
  e.stopPropagation();
  e.dataTransfer.setData('text/plain', JSON.stringify({ category, index }));
  e.dataTransfer.effectAllowed = 'move';
  const target = e.currentTarget;
  setTimeout(() => {
    if (target) target.classList.add('dragging');
  }, 10);
}

function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = 'move';
  
  const target = e.currentTarget;
  if (target && target.classList.contains('group')) {
    const rect = target.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    const isTopHalf = relY < rect.height / 2;
    
    document.querySelectorAll('.drag-insert-top, .drag-insert-bottom').forEach(el => {
      if (el !== target) el.classList.remove('drag-insert-top', 'drag-insert-bottom');
    });
    
    if (isTopHalf) {
      target.classList.add('drag-insert-top');
      target.classList.remove('drag-insert-bottom');
    } else {
      target.classList.add('drag-insert-bottom');
      target.classList.remove('drag-insert-top');
    }
  }
}

function handleDragLeave(e) {
  const target = e.currentTarget;
  if (target) {
    target.classList.remove('drag-insert-top', 'drag-insert-bottom');
  }
}

function handleDragEnd(e) {
  cleanupDragIndicators();
  draggedItemInfo = null;
}

function rebindListDragHandlers(colId) {
  const list = document.getElementById(`list-${colId}`);
  if (!list) return;
  const items = Array.from(list.querySelectorAll(':scope > div.group'));
  items.forEach((itemDiv, idx) => {
    itemDiv.ondragstart = (e) => handleDragStart(e, colId, idx);
    itemDiv.ondragover = (e) => handleDragOver(e);
    itemDiv.ondragleave = (e) => handleDragLeave(e);
    itemDiv.ondragend = (e) => handleDragEnd(e);
    itemDiv.ondrop = (e) => handleItemDrop(e, colId, idx);
    
    const span = itemDiv.querySelector('.task-text-span');
    if (span) {
      span.setAttribute('data-task-span', `${colId}-${idx}`);
      span.onclick = (e) => editTaskInline(colId, idx, e);
    }
    const checkBtn = itemDiv.querySelector('.task-check-btn');
    if (checkBtn) {
      checkBtn.onpointerdown = (e) => e.stopPropagation();
      checkBtn.onmousedown = (e) => e.stopPropagation();
      checkBtn.ontouchstart = (e) => e.stopPropagation();
      checkBtn.onclick = (e) => handleCompleteTask(colId, idx, e);
      const completeTooltip = (typeof tr === 'function')
        ? tr({ de: 'Klicke zum Erledigt-Markieren ✔️', en: 'Click to mark as completed ✔️', fr: 'Cliquer pour marquer comme terminé ✔️', it: 'Clicca per segnare come completato ✔️', es: 'Clic para marcar como completada ✔️', el: 'Κλικ για σήμανση ως ολοκληρωμένο ✔️' })
        : 'Klicke zum Erledigt-Markieren ✔️';
      checkBtn.setAttribute('data-noodle-tooltip', completeTooltip);
      checkBtn.setAttribute('aria-label', completeTooltip);
      checkBtn.setAttribute('title', completeTooltip);
    }
    const optBtn = itemDiv.querySelector('button[onclick*="toggleTaskOptionsMenu"]');
    if (optBtn) {
      optBtn.onmouseenter = function() { cancelCloseTaskMenu(); openTaskOptionsMenu(colId, idx, this); };
      optBtn.onclick = (e) => toggleTaskOptionsMenu(colId, idx, e);
    }
  });
  
  const curItems = getCurrentWorkspaceItems();
  const count = (curItems[colId] || []).length;
  const article = list.closest('article');
  const badgeEl = article ? article.querySelector('.cat-count-badge') : null;
  if (badgeEl) {
    badgeEl.textContent = count;
  }
}

if (typeof window !== "undefined") window.moveTaskDOM = moveTaskDOM;
if (typeof globalThis !== "undefined") globalThis.moveTaskDOM = moveTaskDOM;

function moveTaskDOM(srcCat, srcIdx, targetCat, insertIdx) {
  const srcList = document.getElementById(`list-${srcCat}`);
  const targetList = document.getElementById(`list-${targetCat}`);
  if (!srcList || !targetList) return false;
  
  const srcItems = Array.from(srcList.querySelectorAll(':scope > div.group'));
  const targetItems = Array.from(targetList.querySelectorAll(':scope > div.group'));
  
  const draggedEl = srcItems[srcIdx];
  if (!draggedEl) return false;
  
  draggedEl.classList.remove('dragging', 'drag-insert-top', 'drag-insert-bottom');
  
  const addBtn = targetList.querySelector('button.group\\/addbtn, input');
  if (srcCat === targetCat) {
    if (insertIdx >= targetItems.length - 1) {
      if (addBtn) targetList.insertBefore(draggedEl, addBtn);
      else targetList.appendChild(draggedEl);
    } else {
      const refEl = targetItems[insertIdx];
      if (refEl && refEl !== draggedEl) {
        targetList.insertBefore(draggedEl, (srcIdx < insertIdx) ? refEl.nextSibling : refEl);
      }
    }
  } else {
    if (insertIdx >= targetItems.length) {
      if (addBtn) targetList.insertBefore(draggedEl, addBtn);
      else targetList.appendChild(draggedEl);
    } else {
      const refEl = targetItems[insertIdx];
      if (refEl) {
        targetList.insertBefore(draggedEl, refEl);
      } else {
        if (addBtn) targetList.insertBefore(draggedEl, addBtn);
        else targetList.appendChild(draggedEl);
      }
    }
  }
  
  rebindListDragHandlers(srcCat);
  if (srcCat !== targetCat) rebindListDragHandlers(targetCat);
  return true;
}

function handleItemDrop(e, targetCategory, targetIndex) {
  e.preventDefault();
  e.stopPropagation();
  
  const target = e.currentTarget;
  let isTopHalf = true;
  if (target && target.getBoundingClientRect) {
    const rect = target.getBoundingClientRect();
    isTopHalf = (e.clientY - rect.top) < (rect.height / 2);
  }
  
  cleanupDragIndicators();
  
  let data = draggedItemInfo;
  try { if (!data) data = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (err) { /* Non-JSON drag data is expected for custom column drags */ }
  if (!data || data.category === undefined || data.index === undefined) return;
  const { category: srcCat, index: srcIdx } = data;
  if (srcCat === 'done' || targetCategory === 'done') return;
  const curItems = getCurrentWorkspaceItems();
  if (!curItems[srcCat] || !curItems[targetCategory]) return;
  
  let insertIdx = isTopHalf ? targetIndex : targetIndex + 1;
  const rawItem = curItems[srcCat][srcIdx];
  const itemText = (typeof rawItem === 'object' && rawItem !== null) ? (rawItem.task || rawItem.name || '') : String(rawItem || '');
  let entityLabel = 'Aufgabe';
  if (srcCat === 'notes') entityLabel = 'Notiz';
  else if (srcCat === 'termine') entityLabel = 'Termin';
  const snippet = itemText ? `"${itemText.length > 20 ? itemText.substring(0, 18) + '...' : itemText}"` : entityLabel;
  saveHistory(`${entityLabel} verschoben: ${snippet}`);
  const [item] = curItems[srcCat].splice(srcIdx, 1);
  if (srcCat === targetCategory && srcIdx < insertIdx) {
    insertIdx--;
  }
  if (insertIdx < 0) insertIdx = 0;
  if (insertIdx > curItems[targetCategory].length) insertIdx = curItems[targetCategory].length;
  
  curItems[targetCategory].splice(insertIdx, 0, item);
  draggedItemInfo = null;
  saveState();
  
  const moved = moveTaskDOM(srcCat, srcIdx, targetCategory, insertIdx);
  if (!moved) renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
}

function handleDrop(e, targetCategory) {
  e.preventDefault();
  cleanupDragIndicators();
  let data = draggedItemInfo;
  try { if (!data) data = JSON.parse(e.dataTransfer.getData('text/plain')); } catch (err) { /* Non-JSON drag data is expected for custom column drags */ }
  if (!data || data.category === undefined || data.index === undefined) return;
  const { category: srcCat, index: srcIdx } = data;
  if (srcCat === 'done' || targetCategory === 'done') return;
  const curItems = getCurrentWorkspaceItems();
  if (!curItems[srcCat] || !curItems[targetCategory]) return;
  
  const insertIdx = curItems[targetCategory].length;
  const rawDropItem = curItems[srcCat][srcIdx];
  const dropItemText = (typeof rawDropItem === 'object' && rawDropItem !== null) ? (rawDropItem.task || rawDropItem.name || '') : String(rawDropItem || '');
  let dropEntityLabel = 'Aufgabe';
  if (srcCat === 'notes') dropEntityLabel = 'Notiz';
  else if (srcCat === 'termine') dropEntityLabel = 'Termin';
  const dropSnippet = dropItemText ? `"${dropItemText.length > 20 ? dropItemText.substring(0, 18) + '...' : dropItemText}"` : dropEntityLabel;
  saveHistory(`${dropEntityLabel} verschoben: ${dropSnippet}`);
  const [item] = curItems[srcCat].splice(srcIdx, 1);
  curItems[targetCategory].push(item);
  draggedItemInfo = null;
  saveState();
  
  const moved = moveTaskDOM(srcCat, srcIdx, targetCategory, insertIdx);
  if (!moved) renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
}

if (typeof window !== 'undefined' && typeof window.currentlyOpenPanel === 'undefined') window.currentlyOpenPanel = null;
var currentlyOpenPanel = (typeof window !== 'undefined' && window.currentlyOpenPanel) ? window.currentlyOpenPanel : null;
var pinnedPanel = (typeof window !== 'undefined' && window.pinnedPanel) ? window.pinnedPanel : null;
let hoverPanelShowTimeout = null;
let hoverPanelHideTimeout = null;

// syncHeaderToolsMenuState handled by app-reports.js

const HEADER_DROPDOWNS = [
  'header-tools', 'pause-dropdown', 'report', 'settings-dropdown',
  'weather', 'calendar-dropdown', 'sound-volume-popover', 'soundscape', 'dropdown-header-workspace'
];

function showPanelHover(panelName, delay = 180) {
  if (hoverPanelHideTimeout) {
    clearTimeout(hoverPanelHideTimeout);
    hoverPanelHideTimeout = null;
  }
  if (hoverPanelShowTimeout) {
    clearTimeout(hoverPanelShowTimeout);
    hoverPanelShowTimeout = null;
  }

  const TOOL_SUBPANELS = ['shopping', 'cooking', 'radio', 'news', 'audio', 'alarm', 'daily', 'impulse', 'inspiration', 'collab-chat', 'health', 'humor-lab'];
  const curActive = (typeof window !== 'undefined' && window.pinnedPanel) || pinnedPanel || currentlyOpenPanel;
  const isSwitchingHeaderDropdowns = Boolean(curActive && curActive !== panelName && HEADER_DROPDOWNS.includes(curActive) && HEADER_DROPDOWNS.includes(panelName));

  // Wenn ein anderes Floating-Fenster/Tool fest angeklickt ist, das nicht zur Header-Toolbar gehört:
  if (pinnedPanel && pinnedPanel !== panelName && !isSwitchingHeaderDropdowns) {
    if (!(pinnedPanel === 'header-tools' && TOOL_SUBPANELS.includes(panelName))) {
      return;
    }
  }

  const el = document.getElementById(`panel-${panelName}`);
  if (!el) return;

  if (!el.classList.contains('hidden') && currentlyOpenPanel === panelName) {
    return;
  }

  const executeShow = () => {
    if (pinnedPanel && pinnedPanel !== panelName && !isSwitchingHeaderDropdowns) {
      if (!(pinnedPanel === 'header-tools' && TOOL_SUBPANELS.includes(panelName))) {
        return;
      }
    }

    const wasHeaderPinned = Boolean(pinnedPanel && HEADER_DROPDOWNS.includes(pinnedPanel));

    const ALL_POPOVER_PANELS = [
      'header-tools', 'feedback', 'report', 'settings', 'settings-dropdown', 'soundscape', 'language',
      'boost', 'music', 'theme', 'calendar-dropdown', 'inspiration', 'impulse',
      'shopping', 'cooking', 'alarm', 'weather', 'news', 'radio', 'pause-dropdown', 'timer-presets',
      'audio', 'daily', 'logo-guide', 'collab-chat', 'radio-news', 'health', 'humor-lab', 'dropdown-header-workspace'
    ];
    const TOOL_SUBPANELS_EXT = ['shopping', 'cooking', 'radio', 'news', 'audio', 'alarm', 'daily', 'impulse', 'inspiration', 'collab-chat', 'social', 'health', 'humor-lab', 'radio-news'];
    const isSubpanelOfTools = TOOL_SUBPANELS_EXT.includes(panelName);

    ALL_POPOVER_PANELS.forEach(p => {
      if (isSubpanelOfTools && p === 'header-tools') return;
      if (TOOL_SUBPANELS_EXT.includes(p)) return;
      if (p !== panelName) {
        const other = document.getElementById(`panel-${p}`) || document.getElementById(p);
        if (other) {
          if (HEADER_DROPDOWNS.includes(p)) {
            other.classList.add('hidden');
            other.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned');
          } else if (!other.classList.contains('noodle-panel-pinned') && !other.classList.contains('noodle-panel-fullscreen')) {
            other.classList.add('hidden');
          }
        }
      }
    });

    el.classList.remove('hidden');

    if (wasHeaderPinned) {
      el.classList.add('noodle-panel-pinned');
      el.classList.remove('noodle-panel-peeking');
      pinnedPanel = panelName;
      if (typeof window !== 'undefined') window.pinnedPanel = panelName;
    } else {
      el.classList.add('noodle-panel-peeking');
      el.classList.remove('noodle-panel-pinned');
      pinnedPanel = null;
      if (typeof window !== 'undefined') window.pinnedPanel = null;
    }

    if (typeof window !== 'undefined' && window.NoodleInteractionMode && typeof window.NoodleInteractionMode.decoratePanel === 'function') {
      window.NoodleInteractionMode.decoratePanel(el, panelName);
    }

    if (typeof syncHeaderToolsMenuState === 'function') syncHeaderToolsMenuState();
    else if (typeof window !== 'undefined' && typeof window.syncHeaderToolsMenuState === 'function') window.syncHeaderToolsMenuState();
    if (typeof adjustPanelPosition === 'function') {
      adjustPanelPosition(el, panelName);
    } else if (typeof window !== 'undefined' && typeof window.adjustPanelPosition === 'function') {
      window.adjustPanelPosition(el, panelName);
    }
    currentlyOpenPanel = panelName;
    if (typeof window !== 'undefined') window.currentlyOpenPanel = panelName;

    const dockContainer = document.querySelector('.desktop-tools-sidebar, .mac-dock-container');
    if (dockContainer && ['audio', 'daily', 'alarm', 'radio-news', 'shopping', 'cooking', 'radio', 'news', 'health', 'humor-lab'].includes(panelName)) {
      dockContainer.classList.add('is-active');
    }

    if (panelName === 'report' && typeof updateReportPanel === 'function') updateReportPanel();
    if (panelName === 'weather' && typeof fetchLocalWeather === 'function') fetchLocalWeather();
    if (panelName === 'shopping' && typeof renderShoppingList === 'function') renderShoppingList();
    if (panelName === 'cooking' && typeof renderCookingPanel === 'function') renderCookingPanel(true);
    if (panelName === 'news') {
      if (typeof RadioNewsEngine !== 'undefined' && typeof RadioNewsEngine.initNewsPanel === 'function') {
        RadioNewsEngine.initNewsPanel();
      } else if (typeof renderNewsBriefing === 'function') {
        renderNewsBriefing();
      }
    }
    if (panelName === 'radio' && typeof RadioNewsEngine !== 'undefined' && typeof RadioNewsEngine.initRadioPanel === 'function') {
      RadioNewsEngine.initRadioPanel();
    }
    if (panelName === 'radio-news' && typeof RadioNewsEngine !== 'undefined' && typeof RadioNewsEngine.initPanel === 'function') {
      RadioNewsEngine.initPanel();
    }
    if (panelName === 'alarm' && typeof renderAlarmPanel === 'function') renderAlarmPanel();
    if (panelName === 'daily') {
      if (typeof renderCookingPanel === 'function') renderCookingPanel(true);
      if (typeof renderShoppingList === 'function') renderShoppingList();
      if (typeof switchDailyTab === 'function') switchDailyTab('shopping');
    }
    if (panelName === 'audio') {
      const savedTab = (typeof window !== 'undefined' && window._lastActiveAudioTab) ? window._lastActiveAudioTab : 'ambient';
      if (typeof switchAudioTab === 'function') switchAudioTab(savedTab);
    }
    if (panelName === 'impulse') {
      if (typeof suggestBoostActivity === 'function') suggestBoostActivity();
      if (typeof suggestInspirationQuote === 'function') suggestInspirationQuote();
    }
    if (panelName === 'collab-chat' && typeof CollabEngine !== 'undefined') {
      if (typeof CollabEngine.renderChatMessages === 'function') CollabEngine.renderChatMessages();
      if (typeof CollabEngine.renderPresenceUI === 'function') CollabEngine.renderPresenceUI();
    }
    if (panelName === 'timer-presets' && typeof renderTimerCockpitContent === 'function') {
      renderTimerCockpitContent();
    }
    if (panelName === 'health' && typeof HealthEngine !== 'undefined') {
      if (typeof HealthEngine.renderPanel === 'function') HealthEngine.renderPanel();
    }
    if (panelName === 'humor-lab' && typeof HumorEngine !== 'undefined') {
      if (typeof HumorEngine.renderHumorPanel === 'function') HumorEngine.renderHumorPanel();
    }
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, el);
  };

  const effectiveDelay = isSwitchingHeaderDropdowns ? 40 : ((typeof delay === 'number' && delay >= 0) ? delay : 160);
  hoverPanelShowTimeout = setTimeout(executeShow, effectiveDelay);
}
window.showPanelHover = showPanelHover;

function hidePanelHover(panelName, gracePeriod = 260) {
  if (hoverPanelShowTimeout) {
    clearTimeout(hoverPanelShowTimeout);
    hoverPanelShowTimeout = null;
  }
  if (hoverPanelHideTimeout) {
    clearTimeout(hoverPanelHideTimeout);
    hoverPanelHideTimeout = null;
  }

  const effectiveGrace = gracePeriod;
  const isPinned = (typeof window !== 'undefined' && window.pinnedPanel === panelName) || (typeof pinnedPanel !== 'undefined' && pinnedPanel === panelName);
  if (isPinned) return;

  hoverPanelHideTimeout = setTimeout(() => {
    const isStillPinned = (typeof window !== 'undefined' && window.pinnedPanel === panelName) || (typeof pinnedPanel !== 'undefined' && pinnedPanel === panelName);
    if (isStillPinned) return;

    const el = document.getElementById(`panel-${panelName}`);
    if (el) {
      try {
        if (el.matches(':hover')) return;
      } catch (e) {}
    }

    const hoverCheckMap = {
      'header-tools': ['#header-tools-wrapper', '#panel-header-tools', '#btn-dashboard-arrow-toggle'],
      'pause-dropdown': ['#header-btn-pause-container', '#panel-pause-dropdown'],
      'report': ['#header-btn-report-container', '#panel-report'],
      'settings-dropdown': ['#header-btn-options-container', '#panel-settings-dropdown'],
      'weather': ['#header-weather-badge', '#panel-weather'],
      'calendar-dropdown': ['#header-calendar-pill', '#panel-calendar-dropdown']
    };

    if (hoverCheckMap[panelName]) {
      for (const sel of hoverCheckMap[panelName]) {
        const target = document.querySelector(sel);
        try {
          if (target && target.matches(':hover')) return;
        } catch (e) {}
      }
    }

    if (el) {
      el.classList.add('hidden');
      el.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned');
    }
    if (currentlyOpenPanel === panelName) {
      currentlyOpenPanel = null;
      if (typeof window !== 'undefined') window.currentlyOpenPanel = null;
    }
    if (typeof syncHeaderToolsMenuState === 'function') {
      syncHeaderToolsMenuState();
    }
  }, effectiveGrace);
}
window.hidePanelHover = hidePanelHover;

// Globaler zuverlässiger Click-Away Listener für alle Popups/Panels
document.addEventListener('pointerdown', (e) => {
  // 1. Wenn der Klick innerhalb des Tools-Hubs oder seines Wrappers ist: niemals schließen!
  const toolsPanel = document.getElementById('panel-header-tools');
  const toolsWrapper = document.getElementById('header-tools-wrapper');
  const arrowBtn = document.getElementById('btn-dashboard-arrow-toggle');
  if (toolsPanel && toolsPanel.contains(e.target)) return;
  if (toolsWrapper && toolsWrapper.contains(e.target)) return;
  if (arrowBtn && arrowBtn.contains(e.target)) return;

  const activeName = (typeof window !== 'undefined' && window.pinnedPanel) || pinnedPanel || currentlyOpenPanel;
  if (!activeName) return;

  const openPanelEl = document.getElementById(`panel-${activeName}`);
  if (!openPanelEl || openPanelEl.classList.contains('hidden')) return;

  // Wenn der Klick innerhalb des Panels war: offen lassen!
  if (openPanelEl.contains(e.target)) return;

  // Wenn der Trigger-Button geklickt wurde: togglePanel übernimmt die Umschaltung
  const triggerPatterns = [
    `togglePanel('${activeName}')`,
    `togglePanel("${activeName}")`,
    `showPanelHover('${activeName}')`,
    `showPanelHover("${activeName}")`,
    'handleSoundsMainClick',
    'handleMusicMainClick'
  ];
  let clickedTrigger = null;
  let triggerEl = e.target;
  while (triggerEl && triggerEl !== document.body) {
    const onclickAttr = triggerEl.getAttribute && triggerEl.getAttribute('onclick');
    if (onclickAttr && triggerPatterns.some((p) => onclickAttr.includes(p))) {
      clickedTrigger = triggerEl;
      break;
    }
    triggerEl = triggerEl.parentElement;
  }
  if (clickedTrigger) return;

  // Header-Dropdowns IMMER schließen bei Klicks außerhalb (auch wenn gepinnt)
  const isHeaderDropdown = HEADER_DROPDOWNS.includes(activeName);
  if (!isHeaderDropdown && (openPanelEl.classList.contains('floating-tool-window') || openPanelEl.classList.contains('noodle-panel-fullscreen'))) {
    return;
  }

  // Andernfalls: Panel schließen
  openPanelEl.classList.add('hidden');
  openPanelEl.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned');
  currentlyOpenPanel = null;
  pinnedPanel = null;
  if (typeof window !== 'undefined') {
    window.currentlyOpenPanel = null;
    window.pinnedPanel = null;
  }
  const dockContainer = document.querySelector('.desktop-tools-sidebar, .mac-dock-container');
  if (dockContainer) dockContainer.classList.remove('is-active');
  if (typeof syncHeaderToolsMenuState === 'function') {
    syncHeaderToolsMenuState();
  }
});

// Escape-Taste schließt aktive Header-Dropdowns und Menüs
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.code === 'Escape' || e.key === 'Esc') {
    if (typeof closeAllPanelsAndModals === 'function') {
      closeAllPanelsAndModals();
    }
    const activeName = (typeof window !== 'undefined' && window.pinnedPanel) || pinnedPanel || currentlyOpenPanel;
    if (activeName) {
      const el = document.getElementById(`panel-${activeName}`);
      if (el && !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        el.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned');
        currentlyOpenPanel = null;
        pinnedPanel = null;
        if (typeof window !== 'undefined') {
          window.currentlyOpenPanel = null;
          window.pinnedPanel = null;
        }
        if (typeof syncHeaderToolsMenuState === 'function') syncHeaderToolsMenuState();
      }
    }
  }
});

let currentImportTargetCat = 'todo';

function closeTextImportModal() {
  const modal = document.getElementById('text-import-modal');
  if (modal) modal.classList.add('hidden');
}

function handleTextFileSelected(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const content = e.target.result || '';
    const textarea = document.getElementById('text-import-textarea');
    if (textarea) {
      textarea.value = content;
      updateTextImportPreview();
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function updateTextImportPreview() {
  const textarea = document.getElementById('text-import-textarea');
  const countBadge = document.getElementById('text-import-count-badge');
  const text = textarea ? textarea.value : '';
  const items = parseTextIntoItems(text);
  if (countBadge) {
    const label = items.length === 1
      ? tr({ en: 'item', de: 'Eintrag', fr: 'entrée', it: 'voce', es: 'elemento', el: 'καταχώριση' })
      : tr({ en: 'items', de: 'Einträge', fr: 'entrées', it: 'voci', es: 'elementos', el: 'καταχωρίσεις' });
    countBadge.innerText = `${items.length} ${label}`;
  }
}

function parseTextIntoItems(rawText) {
  if (!rawText) return [];
  if (typeof rawText !== 'string') rawText = String(rawText);
  const trimmed = rawText.trim();

  // 1. JSON-Unterstützung (Array von Strings oder Aufgaben-Objekten)
  if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : (parsed.tasks || parsed.items || parsed.todos || [parsed]);
      const extracted = [];
      arr.forEach(item => {
        if (typeof item === 'string' && item.trim()) {
          extracted.push(item.trim());
        } else if (item && typeof item === 'object') {
          const val = item.task || item.title || item.name || item.text || item.content;
          if (val && typeof val === 'string' && val.trim()) {
            extracted.push(val.trim());
          }
        }
      });
      if (extracted.length > 0) return extracted;
    } catch (e) {
      console.warn('[Tasks] parseImportedText JSON attempt failed, falling back to line parser:', e);
    }
  }

  // 2. Zeilenbasierte Analyse (TXT, Markdown, CSV, TSV)
  const lines = rawText.split(/\r?\n/);
  const items = [];
  lines.forEach(line => {
    let clean = line.trim();
    if (!clean) return;

    // Markdown Checkboxen & Aufzählungszeichen (- [ ], - [x], *, +, #, 1.)
    clean = clean.replace(/^\[[ xX]\]\s*/, '');
    clean = clean.replace(/^[-*•+#>]\s*(\[[ xX]\]\s*)?/, '');
    clean = clean.replace(/^\d+[\.\)]\s*/, '');
    clean = clean.replace(/^["'`]|["'`]$/g, '').trim();

    if (clean.length > 0) {
      items.push(clean);
    }
  });
  return items;
}

function parseIcsCalendar(icsText) {
  if (!icsText || !icsText.includes('BEGIN:VCALENDAR')) return null;
  const events = [];
  const veventBlocks = icsText.split('BEGIN:VEVENT');

  for (let i = 1; i < veventBlocks.length; i++) {
    const block = veventBlocks[i].split('END:VEVENT')[0];
    if (!block) continue;

    let summary = '';
    let dtStart = '';
    let location = '';

    const lines = block.split(/\r?\n/);
    lines.forEach(line => {
      if (line.startsWith('SUMMARY:')) {
        summary = line.substring(8).trim();
      } else if (line.startsWith('SUMMARY;')) {
        summary = line.split(':').slice(1).join(':').trim();
      } else if (line.startsWith('DTSTART:') || line.startsWith('DTSTART;')) {
        dtStart = line.split(':').slice(1).join(':').trim();
      } else if (line.startsWith('LOCATION:')) {
        location = line.substring(9).trim();
      }
    });

    if (summary) {
      let eventDate = '';
      let eventTime = '';
      if (dtStart) {
        const match = dtStart.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
        if (match) {
          eventDate = `${match[1]}-${match[2]}-${match[3]}`;
          if (match[4] && match[5]) {
            eventTime = `${match[4]}:${match[5]}`;
          }
        }
      }

      events.push({
        name: summary + (location ? ` (${location})` : ''),
        date: eventDate || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0],
        time: eventTime || '09:00'
      });
    }
  }
  return events.length > 0 ? events : null;
}
window.parseTextIntoItems = parseTextIntoItems;
window.parseIcsCalendar = parseIcsCalendar;

function executeTextImport() {
  const textarea = document.getElementById('text-import-textarea');
  const text = textarea ? textarea.value : '';
  
  // 1. .ics Kalenderdatei-Erkennung
  if (text.includes('BEGIN:VCALENDAR') || currentImportTargetCat === 'termine') {
    const icsEvents = parseIcsCalendar(text);
    if (icsEvents && icsEvents.length > 0) {
      saveHistory();
      const currentItems = getCurrentWorkspaceItems();
      if (!currentItems.termine) currentItems.termine = [];
      icsEvents.forEach(ev => currentItems.termine.push(ev));
      // Chronologische Sortierung
      currentItems.termine.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
      saveState();
      closeTextImportModal();
      renderApp();
      showToast(tr({
        de: `📅 ${icsEvents.length} Termine aus Kalenderdatei (.ics) importiert!`,
        en: `📅 ${icsEvents.length} appointments imported from calendar file (.ics)!`,
        es: `📅 ¡${icsEvents.length} citas importadas de archivo de calendario (.ics)!`,
        el: `📅 ${icsEvents.length} ραντεβού εισήχθησαν από αρχείο ημερολογίου (.ics)!`,
        fr: `📅 ${icsEvents.length} rendez-vous importés depuis le calendrier (.ics) !`,
        it: `📅 ${icsEvents.length} appuntamenti importati dal file calendario (.ics)!`
      }));
      return;
    }
  }

  const items = parseTextIntoItems(text);
  if (items.length === 0) {
    showToast(tr({
      de: 'Bitte Text eingeben oder Datei auswählen!',
      en: 'Please enter text or select a file!',
      es: '¡Introduce texto o selecciona un archivo!',
      el: 'Γράψε κείμενο ή διάλεξε αρχείο!',
      fr: 'Saisis du texte ou choisis un fichier !',
      it: 'Inserisci testo o seleziona un file!'
    }));
    return;
  }
  
  saveHistory();
  const currentItems = getCurrentWorkspaceItems();
  if (!currentItems[currentImportTargetCat]) {
    currentItems[currentImportTargetCat] = [];
  }
  
  items.forEach(item => {
    currentItems[currentImportTargetCat].push(item);
  });
  
  saveState();
  closeTextImportModal();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  
  showToast(tr({
    de: `✅ ${items.length} Einträge in "${t(currentImportTargetCat)}" importiert!`,
    en: `✅ ${items.length} items imported into "${t(currentImportTargetCat)}"!`,
    es: `✅ ¡${items.length} elementos importados en "${t(currentImportTargetCat)}"!`,
    el: `✅ ${items.length} στοιχεία εισήχθησαν στο "${t(currentImportTargetCat)}"!`,
    fr: `✅ ${items.length} éléments importés dans "${t(currentImportTargetCat)}" !`,
    it: `✅ ${items.length} elementi importati in "${t(currentImportTargetCat)}"!`
  }));
}

function openNoteDetailModal(index, event) {
  if (event) event.stopPropagation();
  const notesList = state.items.notes || [];
  if (index < 0 || index >= notesList.length) return;
  const note = notesList[index];
  const noteText = typeof note === 'object' ? note.task : note;
  
  const modal = document.getElementById('note-detail-modal');
  const indexInput = document.getElementById('note-detail-index');
  const textarea = document.getElementById('note-detail-textarea');
  
  if (indexInput) indexInput.value = index;
  if (textarea) textarea.value = noteText || '';
  if (modal) modal.classList.remove('hidden');
  if (textarea) setTimeout(() => textarea.focus(), 50);
}

function closeNoteDetailModal() {
  const modal = document.getElementById('note-detail-modal');
  if (modal) modal.classList.add('hidden');
}

function saveNoteDetailModal() {
  const indexInput = document.getElementById('note-detail-index');
  const textarea = document.getElementById('note-detail-textarea');
  const index = parseInt(indexInput ? indexInput.value : '-1');
  const curItems = getCurrentWorkspaceItems();
  if (index >= 0 && curItems.notes && curItems.notes[index] !== undefined) {
    const val = textarea ? textarea.value.trim() : '';
    if (val) {
      saveHistory(`Notiz aktualisiert: "${val.length > 25 ? val.substring(0, 22) + '...' : val}"`);
      curItems.notes[index] = val;
      saveState();
      renderApp();
      closeNoteDetailModal();
      showToast(tr({ de: 'Notiz gespeichert! 📝', en: 'Note saved! 📝', fr: 'Note enregistrée ! 📝', it: 'Nota salvata! 📝', es: '¡Nota guardada! 📝', el: 'Η σημείωση αποθηκεύτηκε! 📝' }));
    } else {
      deleteTask('notes', index);
      closeNoteDetailModal();
    }
  }
}

function convertCurrentNoteDetailToTask() {
  const indexInput = document.getElementById('note-detail-index');
  const index = parseInt(indexInput ? indexInput.value : '-1');
  if (index >= 0) {
    convertNoteToTask(index, 'todo');
    closeNoteDetailModal();
  }
}

function copyCurrentNoteDetailText() {
  const textarea = document.getElementById('note-detail-textarea');
  const val = textarea ? textarea.value : '';
  if (val) {
    navigator.clipboard?.writeText(val).then(() => {
      showToast(tr({ de: 'Notiz in Zwischenablage kopiert! 📋', en: 'Note copied to clipboard! 📋', fr: 'Note copiée dans le presse-papiers ! 📋', it: 'Nota copiata negli appunti! 📋', es: '¡Nota copiada al portapapeles! 📋', el: 'Η σημείωση αντιγράφηκε στο πρόχειρο! 📋' }));
    }).catch(() => {});
  }
}

function deleteCurrentNoteDetail() {
  const indexInput = document.getElementById('note-detail-index');
  const index = parseInt(indexInput ? indexInput.value : '-1');
  if (index >= 0) {
    deleteTask('notes', index);
    closeNoteDetailModal();
  }
}

function copyTaskText(text, event, cat) {
  if (event) event.stopPropagation();
  if (!text) return;
  navigator.clipboard?.writeText(text).then(() => {
    if (cat === 'notes') {
      showToast(tr({
        de: 'Notiz kopiert! 📋',
        en: 'Note copied! 📋',
        es: '¡Nota copiada! 📋',
        el: 'Η σημείωση αντιγράφηκε! 📋',
        fr: 'Note copiée ! 📋',
        it: 'Nota copiata! 📋'
      }));
    } else if (cat === 'termine') {
      showToast(tr({
        de: 'Termin kopiert! 📋',
        en: 'Appointment copied! 📋',
        es: '¡Cita copiada! 📋',
        el: 'Το ραντεβού αντιγράφηκε! 📋',
        fr: 'Rendez-vous copié ! 📋',
        it: 'Appuntamento copiato! 📋'
      }));
    } else {
      showToast(tr({
        de: 'Aufgabentext kopiert! 📋',
        en: 'Task text copied! 📋',
        es: '¡Texto de tarea copiado! 📋',
        el: 'Το κείμενο αντιγράφηκε! 📋',
        fr: 'Texte copié ! 📋',
        it: 'Testo copiato! 📋'
      }));
    }
  }).catch(() => {});
}
window.copyTaskText = copyTaskText;

function copyTaskTextByIndex(cat, index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const item = curItems[cat]?.[index];
  if (!item) return;
  const text = typeof item === 'object' ? item.task : item;
  copyTaskText(text, event, cat);
}
window.copyTaskTextByIndex = copyTaskTextByIndex;



function editTaskInline(cat, index, event) {
  if (event) {
    event.stopPropagation();
  }
  
  const span = (event && event.currentTarget && event.currentTarget.hasAttribute('data-task-span'))
    ? event.currentTarget
    : document.querySelector(`[data-task-span="${cat}-${index}"]`);
  if (!span) return;
  
  if (span.isContentEditable) return;
  
  const itemDiv = span.closest('.group');
  if (itemDiv) itemDiv.draggable = false;
  
  const curItems = getCurrentWorkspaceItems();
  const rawTask = curItems[cat]?.[index];
  if (!rawTask) return;
  const originalText = typeof rawTask === 'object' ? rawTask.task : rawTask;
  
  // Clean plain text for editing
  span.textContent = originalText;
  span.contentEditable = 'true';
  span.style.outline = 'none';
  span.style.borderBottom = '1.5px solid var(--accent, #a855f7)';
  span.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
  span.style.borderRadius = '4px';
  span.focus();
  
  // Select all text in span immediately
  try {
    const range = document.createRange();
    range.selectNodeContents(span);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  } catch (e) {}
  
  let isDoneEditing = false;
  
  function finishEdit(save) {
    if (isDoneEditing) return;
    isDoneEditing = true;
    
    span.contentEditable = 'false';
    span.style.outline = '';
    span.style.borderBottom = '';
    span.style.backgroundColor = '';
    span.style.borderRadius = '';
    if (itemDiv) itemDiv.draggable = true;
    
    const newText = span.textContent.trim();
    if (save && newText && newText !== originalText) {
      let entityLabel = 'Aufgabe';
      if (cat === 'notes') entityLabel = 'Notiz';
      else if (cat === 'termine') entityLabel = 'Termin';
      saveHistory(`${entityLabel} bearbeitet: "${newText.length > 20 ? newText.substring(0, 18) + '...' : newText}"`);
      if (typeof curItems[cat][index] === 'object') {
        curItems[cat][index].task = newText;
        curItems[cat][index].updatedAt = new Date().toISOString();
      } else {
        curItems[cat][index] = (typeof ensureItemIdentity === 'function')
          ? ensureItemIdentity(newText, `task_${cat}`)
          : { task: newText };
      }
      saveState();

      const safeEscaped = escapeHtml(newText);
      span.innerHTML = safeEscaped.replace(/ &amp; /g, '&nbsp;&amp; ').replace(/ & /g, '&nbsp;& ');
      span.title = `${newText} (${tr({ de: 'Klicken zum Bearbeiten', en: 'Click to edit', fr: 'Cliquer pour modifier', it: 'Clicca per modificare', es: 'Clic para editar', el: 'Κλικ για επεξεργασία' })})`;
      if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
      if (cat === 'notes') {
        showToast(tr({
          de: 'Notiz aktualisiert ✏️',
          en: 'Note updated ✏️',
          fr: 'Note mise à jour ✏️',
          it: 'Nota aggiornata ✏️',
          es: 'Nota actualizada ✏️',
          el: 'Η σημείωση ενημερώθηκε ✏️'
        }));
      } else if (cat === 'termine') {
        showToast(tr({
          de: 'Termin aktualisiert ✏️',
          en: 'Appointment updated ✏️',
          fr: 'Rendez-vous mis à jour ✏️',
          it: 'Appuntamento aggiornato ✏️',
          es: 'Cita actualizada ✏️',
          el: 'Το ραντεβού ενημερώθηκε ✏️'
        }));
      } else {
        showToast(tr({
          de: 'Aufgabe aktualisiert ✏️',
          en: 'Task updated ✏️',
          fr: 'Tâche mise à jour ✏️',
          it: 'Attività aggiornata ✏️',
          es: 'Tarea actualizada ✏️',
          el: 'Η εργασία ενημερώθηκε ✏️'
        }));
      }
    } else {
      const safeEscaped = escapeHtml(originalText);
      span.innerHTML = safeEscaped.replace(/ &amp; /g, '&nbsp;&amp; ').replace(/ & /g, '&nbsp;& ');
    }
    span.onkeydown = null;
    span.onblur = null;
  }
  
  span.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finishEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finishEdit(false);
    }
  };
  
  span.onblur = () => {
    finishEdit(true);
  };
}

function closeSampleManagerModal() {
  const modal = document.getElementById('sample-manager-modal');
  if (modal) modal.classList.add('hidden');
}

function renderSampleManagerContent() {
  const container = document.getElementById('sample-manager-content');
  if (!container) return;

  const defaults = DEFAULT_TASKS_BY_LANG[currentLang] || DEFAULT_TASKS_BY_LANG['en'] || DEFAULT_TASKS_BY_LANG['de'];
  const sections = [
    { id: 'daily', title: t('daily'), icon: 'sun', color: 'amber', items: defaults.daily || [] },
    { id: 'weekly', title: t('weekly'), icon: 'calendar-days', color: 'purple', items: defaults.weekly || [] },
    { id: 'occasionally', title: t('occasionally'), icon: 'calendar-range', color: 'blue', items: defaults.occasionally || [] }
  ];

  let html = '';
  sections.forEach(sec => {
    const currentTasksInCat = (state.items[sec.id] || []).map(t => typeof t === 'object' ? t.task : t);
    
    html += `
      <div class="p-3.5 bg-white/[0.02] border border-white/10 rounded-2xl space-y-2">
        <div class="flex items-center gap-2 font-bold text-xs text-${sec.color}-300 pb-1 border-b border-white/5">
          <i data-lucide="${sec.icon}" class="w-4 h-4 text-${sec.color}-400"></i>
          <span>${sec.title}</span>
          <span class="text-[10px] text-gray-500 font-normal">(${sec.items.length} ${tr({ en: 'samples', de: 'Beispiele', fr: 'exemples', it: 'esempi', es: 'ejemplos', el: 'δείγματα' })})</span>
        </div>
        <div class="space-y-1.5 pt-1">
    `;

    sec.items.forEach((itemText, idx) => {
      // Wenn das Board noch aktiv Items hat, prüfen ob dieses drin ist, sonst standardmäßig checked
      const isChecked = currentTasksInCat.length === 0 || currentTasksInCat.includes(itemText);
      const safeEscaped = (typeof escapeAttr === 'function') ? escapeAttr(itemText) : itemText.replace(/"/g, '&quot;');
      const safeSpanText = (typeof escapeHtml === 'function') ? escapeHtml(itemText) : itemText;
      html += `
        <label class="flex items-center gap-2.5 p-2 bg-black/40 hover:bg-white/[0.04] border border-white/5 hover:border-purple-500/30 rounded-xl transition cursor-pointer text-xs group">
          <input type="checkbox" data-sample-cat="${sec.id}" data-sample-text="${safeEscaped}" ${isChecked ? 'checked' : ''} onchange="updateSampleSelectedCount()" class="w-4 h-4 rounded text-purple-600 bg-black/60 border-white/20 focus:ring-0 cursor-pointer accent-purple-500" />
          <span class="text-gray-200 group-hover:text-white flex-1 font-medium select-none">${safeSpanText}</span>
        </label>
      `;
    });

    html += `
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
  if (typeof lucide !== 'undefined') lucide.createIcons();
  updateSampleSelectedCount();
}

function toggleAllSampleCheckboxes(checkedState) {
  const container = document.getElementById('sample-manager-content');
  if (!container) return;
  const checkboxes = container.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(cb => cb.checked = checkedState);
  updateSampleSelectedCount();
}

function updateSampleSelectedCount() {
  const container = document.getElementById('sample-manager-content');
  const countEl = document.getElementById('sample-selected-counter');
  if (!container || !countEl) return;
  const total = container.querySelectorAll('input[type="checkbox"]').length;
  const checked = container.querySelectorAll('input[type="checkbox"]:checked').length;
  countEl.innerText = `${checked} / ${total} ${tr({ en: 'selected', de: 'ausgewählt', fr: 'sélectionné(s)', it: 'selezionati', es: 'seleccionados', el: 'επιλεγμένα' })}`;
}

function applySampleManagerSelection() {
  const container = document.getElementById('sample-manager-content');
  if (!container) return;
  
  saveHistory();
  const checkboxes = container.querySelectorAll('input[type="checkbox"]');
  
  // Zuerst Kategorien für die Übernahme leeren
  state.items.daily = [];
  state.items.weekly = [];
  state.items.occasionally = [];

  checkboxes.forEach(cb => {
    if (cb.checked) {
      const cat = cb.dataset.sampleCat;
      const text = cb.dataset.sampleText;
      if (cat && text && Array.isArray(state.items[cat])) {
        state.items[cat].push(text);
      }
    }
  });

  state.sampleBannerDismissed = true;
  saveState();
  closeSampleManagerModal();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof triggerCelebration === 'function') triggerCelebration();

  showToast(tr({
    de: 'Auswahl erfolgreich ins Board übernommen! ✨',
    en: 'Selection successfully applied to board! ✨',
    fr: 'Sélection appliquée avec succès au tableau ! ✨',
    it: 'Selezione applicata con successo alla bacheca! ✨',
    es: '¡Selección aplicada con éxito al tablero! ✨',
    el: 'Η επιλογή εφαρμόστηκε με επιτυχία στον πίνακα! ✨'
  }));
}

let activePostponeTerminIndex = null;

function formatTerminDate(dateStr, timeStr) {
  if (!dateStr) return timeStr || '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      const curL = (typeof currentLang !== 'undefined' ? currentLang : 'de');
      const dateFormatted = d.toLocaleDateString(curL, { weekday: 'short', day: 'numeric', month: 'short' });
      return timeStr ? `${dateFormatted}, ${timeStr}` : dateFormatted;
    }
  } catch (e) {}
  return timeStr ? `${dateStr} ${timeStr}` : dateStr;
}

function markTerminStattgefunden(index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[index];
  if (!termin) return;
  saveHistory();
  if (typeof termin === 'object') {
    termin.status = 'stattgefunden';
    termin.updatedAt = new Date().toISOString();
  } else {
    curItems.termine[index] = { task: termin, status: 'stattgefunden', updatedAt: new Date().toISOString() };
  }
  if (typeof playCheerfulSuccessJingle === 'function') playCheerfulSuccessJingle();
  if (typeof triggerHapticFeedback === 'function') triggerHapticFeedback();
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof showToast === 'function') {
    showToast(tr({
      de: 'Termin als "Stattgefunden" markiert ✅',
      en: 'Appointment marked as attended ✅',
      fr: 'Rendez-vous marqué comme effectué ✅',
      it: 'Appuntamento contrassegnato come svolto ✅',
      es: 'Cita marcada como realizada ✅',
      el: 'Το ραντεβού σημειώθηκε ως πραγματοποιημένο ✅'
    }));
  }
}

function markTerminNichtStattgefunden(index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[index];
  if (!termin) return;
  saveHistory();
  if (typeof termin === 'object') {
    termin.status = 'nicht_stattgefunden';
    termin.updatedAt = new Date().toISOString();
  } else {
    curItems.termine[index] = { task: termin, status: 'nicht_stattgefunden', updatedAt: new Date().toISOString() };
  }
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof showToast === 'function') {
    showToast(tr({
      de: 'Termin als "Nicht stattgefunden" markiert ❌',
      en: 'Appointment marked as not attended ❌',
      fr: 'Rendez-vous marqué comme non eu lieu ❌',
      it: 'Appuntamento contrassegnato come non svolto ❌',
      es: 'Cita marcada como no realizada ❌',
      el: 'Το ραντεβού σημειώθηκε ως μη πραγματοποιημένο ❌'
    }));
  }
}

function resetTerminStatus(index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[index];
  if (!termin) return;
  saveHistory();
  if (typeof termin === 'object') {
    termin.status = 'open';
    termin.updatedAt = new Date().toISOString();
  } else {
    curItems.termine[index] = { task: termin, status: 'open', updatedAt: new Date().toISOString() };
  }
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  if (typeof showToast === 'function') {
    showToast(tr({
      de: 'Termin-Status auf "Offen" zurückgesetzt ⚪',
      en: 'Appointment status reset to Open ⚪',
      fr: 'Statut du rendez-vous réinitialisé ⚪',
      it: 'Stato appuntamento reimpostato ⚪',
      es: 'Estado de la cita restablecido ⚪',
      el: 'Η κατάσταση του ραντεβού επανήλθε ⚪'
    }));
  }
}

function toggleTerminStatusQuick(index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[index];
  if (!termin) return;
  const curStatus = (typeof termin === 'object' && termin.status) ? termin.status : 'open';
  if (curStatus === 'open') {
    markTerminStattgefunden(index, event);
  } else if (curStatus === 'stattgefunden') {
    markTerminNichtStattgefunden(index, event);
  } else {
    resetTerminStatus(index, event);
  }
}

function openPostponeTerminModal(index, event) {
  if (event) event.stopPropagation();
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[index];
  if (!termin) return;
  activePostponeTerminIndex = index;
  
  const modal = document.getElementById('modal-postpone-termin');
  if (!modal) return;
  
  const title = typeof termin === 'object' ? (termin.task || termin.name || 'Termin') : termin;
  const curDate = (typeof termin === 'object' && termin.date) ? termin.date : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const curTime = (typeof termin === 'object' && termin.time) ? termin.time : '10:00';
  
  const infoEl = document.getElementById('postpone-termin-current-info');
  if (infoEl) {
    infoEl.textContent = `${title} · ${curDate} ${curTime}`;
  }
  
  const d = new Date(curDate);
  if (isNaN(d.getTime())) {
    d.setTime(Date.now());
  }
  d.setDate(d.getDate() + 1);
  const nextDayISO = d.toISOString().split('T')[0];

  const dateInput = document.getElementById('postpone-termin-date');
  const timeInput = document.getElementById('postpone-termin-time');
  const reasonInput = document.getElementById('postpone-termin-reason');
  
  if (dateInput) dateInput.value = nextDayISO;
  if (timeInput) timeInput.value = curTime;
  if (reasonInput) reasonInput.value = (typeof termin === 'object' && termin.postponeReason) ? termin.postponeReason : '';
  
  modal.classList.remove('hidden');
  renderLucideIcons(false, modal);
}

function closePostponeTerminModal() {
  const modal = document.getElementById('modal-postpone-termin');
  if (modal) modal.classList.add('hidden');
  activePostponeTerminIndex = null;
}

function quickPostponeTerminDays(days) {
  const curItems = getCurrentWorkspaceItems();
  const termin = (activePostponeTerminIndex !== null) ? curItems.termine?.[activePostponeTerminIndex] : null;
  const baseDateStr = (termin && typeof termin === 'object' && termin.date) ? termin.date : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0];
  
  const d = new Date(baseDateStr);
  if (isNaN(d.getTime())) d.setTime(Date.now());
  d.setDate(d.getDate() + days);
  
  const targetISO = d.toISOString().split('T')[0];
  const dateInput = document.getElementById('postpone-termin-date');
  if (dateInput) dateInput.value = targetISO;
}

function submitPostponeTermin() {
  if (activePostponeTerminIndex === null) return;
  const curItems = getCurrentWorkspaceItems();
  const termin = curItems.termine?.[activePostponeTerminIndex];
  if (!termin) return;
  
  const dateInput = document.getElementById('postpone-termin-date');
  const timeInput = document.getElementById('postpone-termin-time');
  const reasonInput = document.getElementById('postpone-termin-reason');
  
  const newDate = dateInput ? dateInput.value : '';
  const newTime = timeInput ? timeInput.value : '';
  const reason = reasonInput ? reasonInput.value.trim() : '';
  
  if (!newDate) {
    if (typeof showToast === 'function') {
      showToast(tr({ de: 'Bitte ein gültiges Datum wählen!', en: 'Please select a valid date!', fr: 'Sélectionne une date valide !', it: 'Seleziona una data valida!', es: '¡Elige una fecha válida!', el: 'Διάλεξε μια έγκυρη ημερομηνία!' }));
    }
    return;
  }
  
  saveHistory();
  const oldDate = (typeof termin === 'object' && termin.date) ? termin.date : '';
  
  if (typeof termin === 'object') {
    termin.originalDate = termin.originalDate || oldDate;
    termin.date = newDate;
    if (newTime) termin.time = newTime;
    termin.status = 'verschoben';
    if (reason) termin.postponeReason = reason;
    termin.updatedAt = new Date().toISOString();
  } else {
    curItems.termine[activePostponeTerminIndex] = {
      task: termin,
      originalDate: oldDate,
      date: newDate,
      time: newTime || '10:00',
      status: 'verschoben',
      postponeReason: reason,
      updatedAt: new Date().toISOString()
    };
  }
  
  closePostponeTerminModal();
  saveState();
  renderApp();
  if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
  
  if (typeof showToast === 'function') {
    showToast(tr({
      de: `Termin auf ${formatTerminDate(newDate, newTime)} verschoben & markiert 🔄`,
      en: `Appointment postponed to ${newDate} ${newTime} 🔄`,
      fr: `Rendez-vous reporté au ${newDate} 🔄`,
      it: `Appuntamento rinviato al ${newDate} 🔄`,
      es: `Cita pospuesta al ${newDate} 🔄`,
      el: `Το ραντεβού αναβλήθηκε για ${newDate} 🔄`
    }));
  }
}

let dragDemoTimer = null;
function triggerDragDemonstration() {
  try {
    if (typeof document === 'undefined') return;
    if (draggedItemInfo || window.isEditingTaskInline || (typeof state !== 'undefined' && state && state.timerRunning)) return;
    if (document.hidden) return;

    const articles = Array.from(document.querySelectorAll('main article')).filter(a => !a.classList.contains('hidden'));
    if (!articles.length) return;

    const mode = Math.floor(Math.random() * 3); // 0: vertical, 1: horizontal, 2: column

    if (mode === 0) {
      const tasks = Array.from(document.querySelectorAll('main article div[draggable="true"]'));
      if (!tasks.length) return;
      const randomTask = tasks[Math.floor(Math.random() * tasks.length)];
      randomTask.classList.add('demo-anim-vertical');
      setTimeout(() => randomTask.classList.remove('demo-anim-vertical'), 1500);
    } else if (mode === 1) {
      const tasks = Array.from(document.querySelectorAll('main article div[draggable="true"]'));
      if (!tasks.length) return;
      const randomTask = tasks[Math.floor(Math.random() * tasks.length)];
      randomTask.classList.add('demo-anim-horizontal');
      setTimeout(() => randomTask.classList.remove('demo-anim-horizontal'), 1600);
    } else {
      const randomCol = articles[Math.floor(Math.random() * articles.length)];
      randomCol.classList.add('demo-anim-column');
      setTimeout(() => randomCol.classList.remove('demo-anim-column'), 1700);
    }
  } catch (err) {}
}

function initDragDemonstrationEngine() {
  if (typeof window === 'undefined') return;
  if (dragDemoTimer) clearInterval(dragDemoTimer);
  setTimeout(triggerDragDemonstration, 5000);
  dragDemoTimer = setInterval(triggerDragDemonstration, 120000);
}

if (typeof document !== 'undefined') {
  const initTasksUI = () => {
    if (typeof renderApp === 'function') renderApp();
    initDragDemonstrationEngine();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTasksUI);
  } else {
    initTasksUI();
  }
}


function stopTaskSpotlight() {}
function triggerRandomTaskSpotlight() {}
function initTaskSpotlightEngine() {}

if (typeof window !== 'undefined') {
  window.renderApp = renderApp;
  window.getCurrentWorkspaceItems = getCurrentWorkspaceItems;
  window.getCurrentWorkspaceDone = getCurrentWorkspaceDone;
  window.handleCompleteTask = handleCompleteTask;
  window.handleDragStart = handleDragStart;
  window.handleDragOver = handleDragOver;
  window.handleDragLeave = handleDragLeave;
  window.handleDragEnd = handleDragEnd;
  window.handleDrop = handleDrop;
  window.handleItemDrop = handleItemDrop;
  window.editTaskInline = editTaskInline;
  window.parseTextIntoItems = parseTextIntoItems;
  window.parseIcsCalendar = parseIcsCalendar;
  window.executeTextImport = executeTextImport;
  window.deleteTask = deleteTask;
  window.handleRestoreDoneTask = handleRestoreDoneTask;
  window.triggerDragDemonstration = triggerDragDemonstration;
  window.formatTerminDate = formatTerminDate;
  window.markTerminStattgefunden = markTerminStattgefunden;
  window.markTerminNichtStattgefunden = markTerminNichtStattgefunden;
  window.resetTerminStatus = resetTerminStatus;
  window.toggleTerminStatusQuick = toggleTerminStatusQuick;
  window.openPostponeTerminModal = openPostponeTerminModal;
  window.closePostponeTerminModal = closePostponeTerminModal;
  window.quickPostponeTerminDays = quickPostponeTerminDays;
  window.submitPostponeTermin = submitPostponeTermin;
  window.openAddListInline = openAddListInline;
  window.cancelAddListInline = cancelAddListInline;
  window.submitAddListInline = submitAddListInline;
  window.toggleAddListPopover = toggleAddListPopover;
  window.submitNewListTop = submitNewListTop;
  window.renameColumn = renameColumn;
  window.deleteColumn = deleteColumn;
  window.toggleColumnOptionsMenu = toggleColumnOptionsMenu;
  window.openColumnOptionsMenu = openColumnOptionsMenu;
  window.closeColumnOptionsMenu = closeColumnOptionsMenu;
  window.toggleTaskOptionsMenu = toggleTaskOptionsMenu;
  window.openTaskOptionsMenu = openTaskOptionsMenu;
  window.closeTaskOptionsMenu = closeTaskOptionsMenu;
  window.toggleTimerSubmenu = toggleTimerSubmenu;
  window.setTaskColor = setTaskColor;
  window.cancelCloseColumnOptionsMenu = cancelCloseColumnOptionsMenu;
  window.scheduleCloseColumnOptionsMenu = scheduleCloseColumnOptionsMenu;
  window.clearColumnTasks = clearColumnTasks;
  window.clearCompletedInColumn = clearCompletedInColumn;
  window.archiveColumnTasks = archiveColumnTasks;
  window.submitAddListFromManager = submitAddListFromManager;
  window.openColumnsDropdown = openColumnsDropdown;
  window.closeColumnsDropdown = closeColumnsDropdown;
  window.toggleColumnsDropdown = toggleColumnsDropdown;
  window.scheduleCloseColumnsDropdown = scheduleCloseColumnsDropdown;
  window.cancelCloseColumnsDropdown = cancelCloseColumnsDropdown;
  window.renderColumnsDropdownContent = renderColumnsDropdownContent;
  window.openColumnsManagerModal = openColumnsManagerModal;
  window.closeColumnsManagerModal = closeColumnsManagerModal;
  window.toggleColumnVisibility = toggleColumnVisibility;
  window.resetColumnsToDefault = resetColumnsToDefault;
  window.stopTaskSpotlight = stopTaskSpotlight;
  window.triggerRandomTaskSpotlight = triggerRandomTaskSpotlight;
  window.initTaskSpotlightEngine = initTaskSpotlightEngine;
}

if (typeof globalThis !== 'undefined') {
  globalThis.renderApp = renderApp;
  globalThis.getCurrentWorkspaceItems = getCurrentWorkspaceItems;
  globalThis.getCurrentWorkspaceDone = getCurrentWorkspaceDone;
  globalThis.handleCompleteTask = handleCompleteTask;
  globalThis.handleDragStart = handleDragStart;
  globalThis.handleDragOver = handleDragOver;
  globalThis.handleDragLeave = handleDragLeave;
  globalThis.handleDragEnd = handleDragEnd;
  globalThis.handleDrop = handleDrop;
  globalThis.handleItemDrop = handleItemDrop;
  globalThis.editTaskInline = editTaskInline;
  globalThis.parseTextIntoItems = parseTextIntoItems;
  globalThis.parseIcsCalendar = parseIcsCalendar;
  globalThis.executeTextImport = executeTextImport;
  globalThis.deleteTask = deleteTask;
  globalThis.handleRestoreDoneTask = handleRestoreDoneTask;
  globalThis.triggerDragDemonstration = triggerDragDemonstration;
  globalThis.formatTerminDate = formatTerminDate;
  globalThis.markTerminStattgefunden = markTerminStattgefunden;
  globalThis.markTerminNichtStattgefunden = markTerminNichtStattgefunden;
  globalThis.resetTerminStatus = resetTerminStatus;
  globalThis.toggleTerminStatusQuick = toggleTerminStatusQuick;
  globalThis.openPostponeTerminModal = openPostponeTerminModal;
  globalThis.closePostponeTerminModal = closePostponeTerminModal;
  globalThis.quickPostponeTerminDays = quickPostponeTerminDays;
  globalThis.submitPostponeTermin = submitPostponeTermin;
  globalThis.openAddListInline = openAddListInline;
  globalThis.cancelAddListInline = cancelAddListInline;
  globalThis.submitAddListInline = submitAddListInline;
  globalThis.toggleAddListPopover = toggleAddListPopover;
  globalThis.submitNewListTop = submitNewListTop;
  globalThis.submitAddListFromManager = submitAddListFromManager;
  globalThis.openColumnsDropdown = openColumnsDropdown;
  globalThis.closeColumnsDropdown = closeColumnsDropdown;
  globalThis.toggleColumnsDropdown = toggleColumnsDropdown;
  globalThis.scheduleCloseColumnsDropdown = scheduleCloseColumnsDropdown;
  globalThis.cancelCloseColumnsDropdown = cancelCloseColumnsDropdown;
  globalThis.renderColumnsDropdownContent = renderColumnsDropdownContent;
  if (typeof saveCategoriesOrder !== 'undefined') globalThis.saveCategoriesOrder = saveCategoriesOrder;
  globalThis.renameColumn = renameColumn;
  globalThis.deleteColumn = deleteColumn;
  globalThis.toggleColumnOptionsMenu = toggleColumnOptionsMenu;
  globalThis.openColumnOptionsMenu = openColumnOptionsMenu;
  globalThis.closeColumnOptionsMenu = closeColumnOptionsMenu;
  globalThis.toggleTaskOptionsMenu = toggleTaskOptionsMenu;
  globalThis.openTaskOptionsMenu = openTaskOptionsMenu;
  globalThis.closeTaskOptionsMenu = closeTaskOptionsMenu;
  globalThis.toggleTimerSubmenu = toggleTimerSubmenu;
  globalThis.setTaskColor = setTaskColor;
  globalThis.cancelCloseColumnOptionsMenu = cancelCloseColumnOptionsMenu;
  globalThis.scheduleCloseColumnOptionsMenu = scheduleCloseColumnOptionsMenu;
  globalThis.clearColumnTasks = clearColumnTasks;
  globalThis.clearCompletedInColumn = clearCompletedInColumn;
  globalThis.archiveColumnTasks = archiveColumnTasks;
  globalThis.openColumnsManagerModal = openColumnsManagerModal;
  globalThis.closeColumnsManagerModal = closeColumnsManagerModal;
  globalThis.toggleColumnVisibility = toggleColumnVisibility;
  globalThis.resetColumnsToDefault = resetColumnsToDefault;
  globalThis.stopTaskSpotlight = stopTaskSpotlight;
  globalThis.triggerRandomTaskSpotlight = triggerRandomTaskSpotlight;
  globalThis.initTaskSpotlightEngine = initTaskSpotlightEngine;
}

// --------------------------------------------------------------------------
// Globale Brücken für Mobile Bento-Tiles & Werkzeuge
// --------------------------------------------------------------------------
if (typeof window !== 'undefined') {
  if (typeof window.openShoppingModal !== 'function') {
    window.openShoppingModal = function() {
      if (typeof openSupermarketModal === 'function') {
        openSupermarketModal();
      } else if (typeof togglePanel === 'function') {
        togglePanel('shopping');
      }
    };
  }
  if (typeof window.openSportModal !== 'function') {
    window.openSportModal = function() {
      if (typeof openHelperModal === 'function') {
        openHelperModal('sport');
      } else if (typeof togglePanel === 'function') {
        togglePanel('sport');
      }
    };
  }
  if (typeof window.openBrainstormModal !== 'function') {
    window.openBrainstormModal = function() {
      if (typeof openHelperModal === 'function') {
        openHelperModal('brainstorm');
      } else {
        const m = document.getElementById('brainstorm-modal') || document.getElementById('modal-brainstorm');
        if (m) m.classList.remove('hidden');
      }
    };
  }

  // --------------------------------------------------------------------------
  // Tabellen verwalten & Dashboard Overlay Handlers
  // --------------------------------------------------------------------------
  window.toggleManageTablesDropdown = function(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('dropdown-manage-tables');
    if (!dropdown) return;
    const isHidden = dropdown.classList.contains('hidden');
    if (isHidden) {
      dropdown.classList.remove('hidden');
      if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
    } else {
      dropdown.classList.add('hidden');
    }
  };

  window.closeManageTablesDropdown = function() {
    const dropdown = document.getElementById('dropdown-manage-tables');
    if (dropdown) dropdown.classList.add('hidden');
  };

  window.toggleManageCardsDropdown = window.toggleManageTablesDropdown;
  window.closeManageCardsDropdown = window.closeManageTablesDropdown;

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const dropdown = document.getElementById('dropdown-manage-tables');
      const btn = document.getElementById('btn-board-manage-tables');
      if (dropdown && !dropdown.classList.contains('hidden')) {
        if (!dropdown.contains(e.target) && (!btn || !btn.contains(e.target))) {
          dropdown.classList.add('hidden');
        }
      }
      const wsDropdown = document.getElementById('dropdown-header-workspace');
      const wsBtn = document.getElementById('btn-header-workspace');
      if (wsDropdown && !wsDropdown.classList.contains('hidden')) {
        if (!wsDropdown.contains(e.target) && (!wsBtn || !wsBtn.contains(e.target))) {
          wsDropdown.classList.add('hidden');
        }
      }
    });
  }

  window.updateDashboardArrowUI = function(isOpen) {
    const btn = document.getElementById('btn-dashboard-arrow-toggle');
    if (!btn) return;
    const isCurrentlyOpen = typeof isOpen === 'boolean' ? isOpen : (() => {
      const p = document.getElementById('panel-header-tools');
      return p && !p.classList.contains('hidden');
    })();

    const iconName = isCurrentlyOpen ? 'chevron-left' : 'chevron-right';
    const hoverClass = isCurrentlyOpen ? 'group-hover/arrow:-translate-x-0.5' : 'group-hover/arrow:translate-x-0.5';
    btn.setAttribute('title', isCurrentlyOpen ? 'Tools-Menü schließen' : 'Tools-Menü öffnen');
    btn.setAttribute('aria-expanded', isCurrentlyOpen ? 'true' : 'false');
    // Nur neu zeichnen, wenn sich das Icon wirklich ändert (lucide.createIcons durchsucht das ganze Dokument).
    if (btn.getAttribute('data-arrow-icon') === iconName && btn.firstElementChild) return;
    btn.setAttribute('data-arrow-icon', iconName);
    btn.innerHTML = `<i id="dashboard-arrow-icon" data-lucide="${iconName}" class="w-5 h-5 transition-transform duration-300 ${hoverClass}"></i>`;
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      try {
        lucide.createIcons({ root: btn });
      } catch (err) {
        lucide.createIcons();
      }
    }
  };

  window.toggleDashboardOverlay = function(e) {
    if (e) {
      try {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
      } catch (err) {}
    }
    const panel = document.getElementById('panel-header-tools');
    if (!panel) return;

    const isCurrentlyPinned = panel.classList.contains('noodle-panel-pinned') || (typeof window !== 'undefined' && window.pinnedPanel === 'header-tools');
    const isCurrentlyOpen = !panel.classList.contains('hidden');

    if (isCurrentlyOpen && isCurrentlyPinned) {
      panel.classList.add('hidden');
      panel.classList.remove('noodle-panel-peeking', 'noodle-panel-pinned');
      if (typeof window !== 'undefined') {
        if (window.pinnedPanel === 'header-tools') window.pinnedPanel = null;
        if (window.currentlyOpenPanel === 'header-tools') window.currentlyOpenPanel = null;
      }
      if (typeof window.updateDashboardArrowUI === 'function') {
        window.updateDashboardArrowUI(false);
      }
    } else {
      panel.classList.remove('hidden');
      panel.classList.add('noodle-panel-pinned');
      panel.classList.remove('noodle-panel-peeking');
      if (typeof window !== 'undefined') {
        window.pinnedPanel = 'header-tools';
        window.currentlyOpenPanel = 'header-tools';
      }
      if (typeof adjustPanelPosition === 'function') {
        adjustPanelPosition(panel, 'header-tools');
      }
      if (typeof window.updateDashboardArrowUI === 'function') {
        window.updateDashboardArrowUI(true);
      }
    }

    if (typeof syncHeaderToolsMenuState === 'function') {
      syncHeaderToolsMenuState();
    }
  };

  // --------------------------------------------------------------------------
  // Custom Template Builder Controller
  // --------------------------------------------------------------------------
  let templateBuilderWorkingCopy = null;
  let templateBuilderActiveCategory = 'daily';

  const TEMPLATE_BUILDER_CATS = [
    { id: 'daily', label: 'Tagesroutine', icon: 'sun', color: 'text-amber-400' },
    { id: 'weekly', label: 'Wöchentlich', icon: 'home', color: 'text-emerald-400' },
    { id: 'occasionally', label: 'Gelegentlich', icon: 'clock', color: 'text-purple-400' },
    { id: 'todo', label: 'To-Do', icon: 'list-todo', color: 'text-sky-400' }
  ];

  const TEMPLATE_SUGGESTIONS_EXTRA = {
    daily: [
      '1 Glas Wasser trinken', '10 Min Spaziergang', 'Dehnen & Bewegen',
      'Tagesfokus notieren', 'Schreibtisch aufräumen', 'Vitamine / Frisches Obst',
      'Abend-Reflexion', 'Lüften vor dem Schlafen', 'Frühstück genießen'
    ],
    weekly: [
      'Einkaufsliste schreiben', 'Kühlschrank auswischen', 'Pflanzen gießen',
      'Briefkasten leeren & Post', 'Bettwäsche wechseln', 'Handtücher waschen',
      'Mülleimer auswaschen', 'Wochenziel überprüfen', 'Papierkram abheften'
    ],
    occasionally: [
      'Kleiderschrank ausmisten', 'Backofen reinigen', 'Dokumente abheften',
      'Backup erstellen', 'Fahrrad / Auto checken', 'Vorräte prüfen & auffüllen',
      'Kühlschrank abtauen', 'Spenden aussortieren'
    ],
    todo: [
      'Wichtige E-Mail beantworten', 'Termin vereinbaren', 'Rechnung begleichen',
      'Dringenden Anruf tätigen', 'Paket versenden / abholen', 'Unterlagen ordnen'
    ]
  };

  function getBaseDefaultsForLang() {
    const lang = (typeof currentLang !== 'undefined' ? currentLang : 'de');
    const defMap = (typeof window !== 'undefined' && window.DEFAULT_TASKS_BY_LANG)
      ? window.DEFAULT_TASKS_BY_LANG
      : ((typeof DEFAULT_TASKS_BY_LANG !== 'undefined') ? DEFAULT_TASKS_BY_LANG : {});
    const base = defMap[lang] || defMap['de'] || { daily: [], weekly: [], occasionally: [] };
    return {
      daily: Array.isArray(base.daily) ? [...base.daily] : [],
      weekly: Array.isArray(base.weekly) ? [...base.weekly] : [],
      occasionally: Array.isArray(base.occasionally) ? [...base.occasionally] : [],
      todo: []
    };
  }

  function openTemplateBuilderModal() {
    const modal = document.getElementById('modal-template-builder');
    if (!modal) return;

    const savedDefaults = typeof getCustomDefaults === 'function' ? getCustomDefaults() : null;
    const baseDefaults = getBaseDefaultsForLang();

    templateBuilderWorkingCopy = {
      daily: (savedDefaults && Array.isArray(savedDefaults.daily)) ? [...savedDefaults.daily] : [...baseDefaults.daily],
      weekly: (savedDefaults && Array.isArray(savedDefaults.weekly)) ? [...savedDefaults.weekly] : [...baseDefaults.weekly],
      occasionally: (savedDefaults && Array.isArray(savedDefaults.occasionally)) ? [...savedDefaults.occasionally] : [...baseDefaults.occasionally],
      todo: (savedDefaults && Array.isArray(savedDefaults.todo)) ? [...savedDefaults.todo] : [...baseDefaults.todo]
    };

    templateBuilderActiveCategory = 'daily';
    modal.classList.remove('hidden');
    renderTemplateBuilderUI();
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  }

  function closeTemplateBuilderModal() {
    const modal = document.getElementById('modal-template-builder');
    if (modal) modal.classList.add('hidden');
  }

  function setTemplateBuilderCategory(catId) {
    if (!TEMPLATE_BUILDER_CATS.some(c => c.id === catId)) return;
    templateBuilderActiveCategory = catId;
    renderTemplateBuilderUI();
  }

  function addCustomTaskToTemplate() {
    const input = document.getElementById('template-builder-custom-input');
    if (!input || !templateBuilderWorkingCopy) return;
    const val = input.value.trim();
    if (!val) return;

    const list = templateBuilderWorkingCopy[templateBuilderActiveCategory] || [];
    if (!list.includes(val)) {
      list.push(val);
      templateBuilderWorkingCopy[templateBuilderActiveCategory] = list;
    }
    input.value = '';
    input.focus();
    renderTemplateBuilderUI();
  }

  function toggleTaskInTemplate(taskName) {
    if (!templateBuilderWorkingCopy || !taskName) return;
    const list = templateBuilderWorkingCopy[templateBuilderActiveCategory] || [];
    const idx = list.indexOf(taskName);
    if (idx !== -1) {
      list.splice(idx, 1);
    } else {
      list.push(taskName);
    }
    templateBuilderWorkingCopy[templateBuilderActiveCategory] = list;
    renderTemplateBuilderUI();
  }

  function removeTaskFromTemplate(taskName) {
    if (!templateBuilderWorkingCopy || !taskName) return;
    const list = templateBuilderWorkingCopy[templateBuilderActiveCategory] || [];
    templateBuilderWorkingCopy[templateBuilderActiveCategory] = list.filter(t => t !== taskName);
    renderTemplateBuilderUI();
  }

  function resetTemplateBuilderToDefault() {
    templateBuilderWorkingCopy = getBaseDefaultsForLang();
    renderTemplateBuilderUI();
    if (typeof showToast === 'function') {
      showToast('Standard-Vorschläge wiederhergestellt');
    }
  }

  function saveTemplateBuilder(applyImmediately = false) {
    if (!templateBuilderWorkingCopy) return;

    if (typeof saveCustomDefaults === 'function') {
      saveCustomDefaults(templateBuilderWorkingCopy);
    }

    if (applyImmediately) {
      if (typeof saveHistory === 'function') saveHistory();
      if (typeof state !== 'undefined' && state) {
        if (!state.items) state.items = {};
        state.items.daily = [...(templateBuilderWorkingCopy.daily || [])];
        state.items.weekly = [...(templateBuilderWorkingCopy.weekly || [])];
        state.items.occasionally = [...(templateBuilderWorkingCopy.occasionally || [])];
        state.items.todo = [...(templateBuilderWorkingCopy.todo || [])];
        if (typeof saveState === 'function') saveState();
        if (typeof renderApp === 'function') renderApp();
        if (typeof populateHelperTaskSelect === 'function') populateHelperTaskSelect();
        if (typeof cloudSyncEngine !== 'undefined' && typeof cloudSyncEngine.triggerImmediatePush === 'function') {
          cloudSyncEngine.triggerImmediatePush();
        }
      }
      if (typeof showToast === 'function') {
        showToast('Vorlage gespeichert & sofort angewendet! ✨');
      }
    } else {
      if (typeof showToast === 'function') {
        showToast('Eigene Vorlage gespeichert! ✨');
      }
    }

    closeTemplateBuilderModal();
  }

  function renderTemplateBuilderUI() {
    if (!templateBuilderWorkingCopy) return;
    const activeCat = templateBuilderActiveCategory;
    const currentTasks = templateBuilderWorkingCopy[activeCat] || [];

    // 1. Render Tabs
    const tabsContainer = document.getElementById('template-builder-tabs');
    if (tabsContainer) {
      tabsContainer.innerHTML = TEMPLATE_BUILDER_CATS.map(c => {
        const count = (templateBuilderWorkingCopy[c.id] || []).length;
        const isActive = c.id === activeCat;
        return `
          <button type="button" onclick="setTemplateBuilderCategory('${c.id}')" class="py-1.5 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${isActive ? 'bg-sky-500/25 text-white border border-sky-400/50 shadow-sm' : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}">
            <i data-lucide="${c.icon}" class="w-3.5 h-3.5 ${c.color}"></i>
            <span class="truncate">${c.label}</span>
            <span class="text-[9px] font-mono px-1 rounded-full ${isActive ? 'bg-sky-400 text-slate-950 font-black' : 'bg-white/10 text-gray-300'}">${count}</span>
          </button>
        `;
      }).join('');
    }

    // 2. Count Badge
    const countBadge = document.getElementById('template-builder-count-badge');
    if (countBadge) {
      countBadge.textContent = `${currentTasks.length} Aufgabe${currentTasks.length === 1 ? '' : 'n'}`;
    }

    // 3. Render Selected Task Chips
    const chipsContainer = document.getElementById('template-builder-selected-chips');
    if (chipsContainer) {
      if (currentTasks.length === 0) {
        chipsContainer.innerHTML = `
          <span class="text-xs text-gray-400 italic py-1 px-1">
            Noch keine Aufgaben in dieser Kategorie. Wähle unten Vorschläge aus oder tippe eigene Aufgaben ein.
          </span>
        `;
      } else {
        chipsContainer.innerHTML = currentTasks.map((task, idx) => {
          const safeDisplay = escapeHtml(task);
          return `
            <span class="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-100 text-xs font-medium animate-fade-in group">
              <span class="truncate max-w-[220px]">${safeDisplay}</span>
              <button type="button" data-tpl-remove-idx="${idx}" class="btn-tpl-remove w-4 h-4 rounded-full flex items-center justify-center text-sky-300 hover:text-rose-300 hover:bg-rose-500/20 transition cursor-pointer" title="Entfernen">
                ✕
              </button>
            </span>
          `;
        }).join('');

        chipsContainer.querySelectorAll('.btn-tpl-remove').forEach(btn => {
          btn.onclick = () => {
            const idx = parseInt(btn.getAttribute('data-tpl-remove-idx'), 10);
            if (!isNaN(idx) && currentTasks[idx]) {
              removeTaskFromTemplate(currentTasks[idx]);
            }
          };
        });
      }
    }

    // 4. Render Suggestions
    const suggestionsContainer = document.getElementById('template-builder-suggestions');
    if (suggestionsContainer) {
      const baseDefaults = getBaseDefaultsForLang();
      const baseList = baseDefaults[activeCat] || [];
      const extraList = TEMPLATE_SUGGESTIONS_EXTRA[activeCat] || [];
      const combinedSuggestions = Array.from(new Set([...baseList, ...extraList]));

      suggestionsContainer.innerHTML = combinedSuggestions.map((s, idx) => {
        const isSelected = currentTasks.includes(s);
        const safeDisplay = escapeHtml(s);
        return `
          <button type="button" data-tpl-toggle-idx="${idx}" class="btn-tpl-toggle inline-flex items-center gap-1.5 py-1 px-2.5 rounded-xl text-xs transition cursor-pointer active:scale-95 ${isSelected ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 font-bold shadow-xs' : 'bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10'}">
            <i data-lucide="${isSelected ? 'check' : 'plus'}" class="w-3 h-3 ${isSelected ? 'text-emerald-400' : 'text-gray-400'}"></i>
            <span>${safeDisplay}</span>
          </button>
        `;
      }).join('');

      suggestionsContainer.querySelectorAll('.btn-tpl-toggle').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-tpl-toggle-idx'), 10);
          if (!isNaN(idx) && combinedSuggestions[idx]) {
            toggleTaskInTemplate(combinedSuggestions[idx]);
          }
        };
      });
    }

    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      lucide.createIcons();
    }
  }

  window.openTemplateBuilderModal = openTemplateBuilderModal;
  window.closeTemplateBuilderModal = closeTemplateBuilderModal;
  window.setTemplateBuilderCategory = setTemplateBuilderCategory;
  window.addCustomTaskToTemplate = addCustomTaskToTemplate;
  window.toggleTaskInTemplate = toggleTaskInTemplate;
  window.removeTaskFromTemplate = removeTaskFromTemplate;
  window.resetTemplateBuilderToDefault = resetTemplateBuilderToDefault;
  window.saveTemplateBuilder = saveTemplateBuilder;
  window.renderTemplateBuilderUI = renderTemplateBuilderUI;
}
