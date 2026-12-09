/**
 * @file app-guided-assistant.js
 * @module GuidedAssistant
 * @description
 * Geführter Assistent: Die App stellt EINE konkrete Frage nach der anderen und
 * nimmt dem Nutzer die Arbeit ab. Antworten sind immer eine feste Auswahl
 * (Tippen, Zifferntaste, Zahl oder Wort sprechen, Ja/Nein). Nur bei Aufgaben-
 * und Notiztexten wird frei diktiert oder getippt, danach wird bestätigt.
 *
 * Aufbau:
 *  - Reine Logik (testbar ohne Browser): gaNormalize, gaMatchOption, GuidedSession
 *  - Laufzeit (nur Browser): GuidedAssistant (Dialog, Vorlesen, Zuhören)
 *
 * Einstieg: Kompass-Knopf unten links, Strg+Umschalt+G, Befehlsmenü
 * („Geführter Assistent“).
 */

const GA_LANG_MAP = { de: 'de-DE', en: 'en-US', fr: 'fr-FR', it: 'it-IT', es: 'es-ES', el: 'el-GR' };
const GA_MAX_LIST = 6;

/** Kurzschreibweise für mehrsprachige Texte (fehlende Sprachen fallen auf Englisch zurück). */
function L(de, en, fr, it, es, el) {
  return { de, en, fr: fr || en, it: it || en, es: es || en, el: el || en };
}

function gaNormalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GA_YES = ['ja', 'jawohl', 'klar', 'gern', 'gerne', 'okay', 'ok', 'genau', 'stimmt', 'passt', 'yes', 'yeah', 'yep', 'sure', 'correct', 'oui', 'si', 'claro', 'certo', 'vale', 'ναι', 'nai'];
const GA_NO = ['nein', 'nee', 'no', 'non', 'nope', 'nicht', 'falsch', 'nada', 'οχι', 'ochi'];
const GA_BACK = ['zuruck', 'zurueck', 'zuruck bitte', 'back', 'go back', 'retour', 'indietro', 'atras', 'πισω'];
const GA_CANCEL = ['abbrechen', 'schliessen', 'beenden', 'ende', 'cancel', 'close', 'stop', 'quit', 'annuler', 'fermer', 'annulla', 'chiudi', 'cancelar', 'cerrar', 'ακυρο'];
const GA_REPEAT = ['wiederholen', 'nochmal', 'noch einmal', 'wiederhole', 'repeat', 'again', 'repeter', 'ripeti', 'repite'];

const GA_NUMBER_WORDS = [
  ['1', 'eins', 'ein', 'eine', 'erste', 'erstes', 'one', 'first', 'un', 'une', 'premier', 'uno', 'primo', 'primero', 'ενα'],
  ['2', 'zwei', 'zweite', 'zweites', 'two', 'second', 'deux', 'deuxieme', 'due', 'secondo', 'dos', 'segundo', 'δυο'],
  ['3', 'drei', 'dritte', 'drittes', 'three', 'third', 'trois', 'troisieme', 'tre', 'terzo', 'tres', 'tercero', 'τρια'],
  ['4', 'vier', 'vierte', 'viertes', 'four', 'fourth', 'quatre', 'quattro', 'cuatro', 'τεσσερα'],
  ['5', 'funf', 'fuenf', 'funfte', 'five', 'fifth', 'cinq', 'cinque', 'cinco', 'πεντε'],
  ['6', 'sechs', 'sechste', 'six', 'sixth', 'sei', 'seis', 'εξι'],
  ['7', 'sieben', 'siebte', 'seven', 'seventh', 'sept', 'sette', 'siete', 'επτα'],
  ['8', 'acht', 'achte', 'eight', 'eighth', 'huit', 'otto', 'ocho', 'οκτω'],
  ['9', 'neun', 'neunte', 'nine', 'ninth', 'neuf', 'nove', 'nueve', 'εννεα']
];
const GA_NUMBER_PREFIX = /^(nummer|number|numero|option|auswahl|nr|no|n)\s+/;

/** Liefert 0-basierten Index, wenn die Äußerung nur eine Zahl/Ordnungszahl ist, sonst null. */
function gaOrdinalIndex(norm) {
  const n = norm.replace(GA_NUMBER_PREFIX, '').trim();
  for (let i = 0; i < GA_NUMBER_WORDS.length; i++) {
    if (GA_NUMBER_WORDS[i].includes(n)) return i;
  }
  return null;
}

function gaScore(nu, candidates) {
  const ut = nu.split(' ').filter(Boolean);
  let best = 0;
  for (const c of candidates) {
    if (!c) continue;
    if (c === nu) return 100;
    if (c.length >= 3 && nu.length >= 3 && (c.includes(nu) || nu.includes(c))) {
      const diff = Math.abs(c.length - nu.length) / (c.length + nu.length);
      best = Math.max(best, 80 - diff * 20);
    }
    const ct = c.split(' ');
    const common = ut.filter((t) => t.length >= 3 && ct.some((x) => x === t || (x.length >= 4 && t.length >= 4 && (x.startsWith(t) || t.startsWith(x))))).length;
    if (common) best = Math.max(best, 40 + (40 * common) / Math.max(ut.length, ct.length));
  }
  return best;
}

/**
 * Ordnet eine gesprochene oder getippte Antwort GENAU EINER Option zu.
 * Gibt die Option oder null zurück (nie raten: bei Gleichstand null).
 * options: [{ id, label, aliases?, role? ('yes'|'no'|'back'|'cancel') }]
 */
function gaMatchOption(utterance, options) {
  const nu = gaNormalize(utterance);
  if (!nu || !Array.isArray(options) || !options.length) return null;

  const ord = gaOrdinalIndex(nu);
  if (ord !== null && ord < options.length) return options[ord];

  const byRole = (role) => options.find((o) => o.role === role) || null;
  if (GA_YES.includes(nu) && byRole('yes')) return byRole('yes');
  if (GA_NO.includes(nu) && byRole('no')) return byRole('no');
  if (GA_BACK.includes(nu) && byRole('back')) return byRole('back');
  if (GA_CANCEL.includes(nu) && byRole('cancel')) return byRole('cancel');

  let best = null;
  let bestScore = 0;
  let second = 0;
  for (const o of options) {
    const cands = [gaNormalize(o.label)].concat((o.aliases || []).map(gaNormalize));
    const s = gaScore(nu, cands);
    if (s > bestScore) {
      second = bestScore;
      bestScore = s;
      best = o;
    } else if (s > second) {
      second = s;
    }
  }
  if (bestScore >= 50 && bestScore > second) return best;
  return null;
}

/** Sprechbare Zusammenfassung einer Frage mit nummerierten Optionen. */
function gaSpokenPrompt(node) {
  const parts = [node.question];
  if (node.type === 'choice') {
    node.options.forEach((o, i) => parts.push(`${i + 1}: ${o.label}.`));
  }
  return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Dialog-Logik
// ---------------------------------------------------------------------------

const GA_CATEGORY_TITLES = {
  'cmd-open-shopping': L('Einkaufsliste', 'Shopping list', 'Liste de courses', 'Lista della spesa', 'Lista de la compra', 'Λίστα αγορών'),
  'cmd-open-cooking': L('Kochen', 'Cooking', 'Cuisine', 'Cucina', 'Cocina', 'Μαγειρική'),
  'cmd-open-sport': L('Sport', 'Sport', 'Sport', 'Sport', 'Deporte', 'Άθληση'),
  'cmd-open-music': L('Musik', 'Music', 'Musique', 'Musica', 'Música', 'Μουσική'),
  'cmd-open-health': L('Gesundheit', 'Health', 'Santé', 'Salute', 'Salud', 'Υγεία'),
  'cmd-open-news': L('Nachrichten', 'News', 'Actualités', 'Notizie', 'Noticias', 'Ειδήσεις'),
  'cmd-open-cleaning': L('Putzen und Haushalt', 'Cleaning', 'Ménage', 'Pulizie', 'Limpieza', 'Καθαριότητα'),
  'cmd-open-brainstorm': L('Ideen sammeln', 'Brainstorm', 'Remue-méninges', 'Brainstorming', 'Lluvia de ideas', 'Ιδέες'),
  'cmd-open-reports': L('Rückblick und Berichte', 'Reports', 'Rapports', 'Report', 'Informes', 'Αναφορές'),
  'cmd-open-settings': L('Einstellungen', 'Settings', 'Paramètres', 'Impostazioni', 'Ajustes', 'Ρυθμίσεις')
};

const GA_TIMER_ACTIONS = [
  { id: 'cmd-timer-start-25', label: L('Timer starten (25 Minuten)', 'Start timer (25 minutes)', 'Lancer le minuteur (25 minutes)', 'Avvia timer (25 minuti)', 'Iniciar temporizador (25 minutos)', 'Έναρξη χρονομέτρου (25 λεπτά)'), aliases: ['starten', 'start', 'timer starten'] },
  { id: 'cmd-timer-pause', label: L('Timer pausieren', 'Pause timer', 'Mettre en pause', 'Metti in pausa', 'Pausar', 'Παύση'), aliases: ['pause', 'pausieren', 'anhalten'] },
  { id: 'cmd-timer-reset', label: L('Timer zurücksetzen', 'Reset timer', 'Réinitialiser', 'Reimposta', 'Reiniciar', 'Επαναφορά'), aliases: ['zurucksetzen', 'reset', 'neu starten'] }
];

function gaCapitalize(text) {
  const t = String(text || '').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/**
 * Zustandsautomat des Dialogs. Alle Seiteneffekte laufen über `env`:
 *  env.tr(obj), env.getItems(), env.addItem(cat, text), env.completeTask(cat, idx),
 *  env.runAction(id), env.hasAction(id), env.openWhatNow()
 * Jeder Zustand ist { id, params }. Rückgabe von choose/submitText: Ergebnis-Objekt
 *  { ok, closed?, feedback? }.
 */
class GuidedSession {
  constructor(env) {
    this.env = env;
    this.stack = [{ id: 'root', params: {} }];
    this.closed = false;
    this.log = [];
  }

  get state() {
    return this.stack[this.stack.length - 1];
  }

  _tr(obj) {
    return this.env.tr ? this.env.tr(obj) : (obj.de || obj.en);
  }

  _go(id, params) {
    this.stack.push({ id, params: params || {} });
  }

  _reset(id, params) {
    this.stack = [{ id: id || 'root', params: params || {} }];
  }

  /** Baut den aktuellen Knoten: { id, type, question, options?, placeholder? } */
  current() {
    const { id, params } = this.state;
    const T = (o) => this._tr(o);
    const back = { id: 'back', role: 'back', label: T(L('Zurück', 'Back', 'Retour', 'Indietro', 'Atrás', 'Πίσω')) };
    const cancel = { id: 'cancel', role: 'cancel', label: T(L('Schließen', 'Close', 'Fermer', 'Chiudi', 'Cerrar', 'Κλείσιμο')) };

    switch (id) {
      case 'root': {
        const smart = this.env.peekNext ? this.env.peekNext() : null;
        const next = (smart && smart.task) ? smart : this._openTasks()[0];
        const options = [
          { id: 'add_task', label: T(L('Aufgabe hinzufügen', 'Add a task', 'Ajouter une tâche', 'Aggiungi un compito', 'Añadir una tarea', 'Προσθήκη εργασίας')), aliases: ['neue aufgabe', 'aufgabe', 'task', 'to do', 'todo'] },
          { id: 'add_note', label: T(L('Notiz festhalten', 'Write a note', 'Écrire une note', 'Scrivi una nota', 'Escribir una nota', 'Γράψε σημείωση')), aliases: ['notiz', 'note', 'merken', 'aufschreiben'] },
          { id: 'complete', label: T(L('Etwas abhaken', 'Tick something off', 'Cocher quelque chose', 'Spunta qualcosa', 'Marcar algo como hecho', 'Σημείωσε κάτι ως έτοιμο')), aliases: ['erledigt', 'abhaken', 'fertig', 'done', 'complete'] },
                    { id: 'whatnow', label: T(L('Was soll ich jetzt tun?', 'What should I do now?', 'Que faire maintenant ?', 'Cosa faccio ora?', '¿Qué hago ahora?', 'Τι να κάνω τώρα;')), aliases: ['was nun', 'was jetzt', 'vorschlag', 'what now'] },
          { id: 'timer', label: T(L('Timer', 'Timer', 'Minuteur', 'Timer', 'Temporizador', 'Χρονόμετρο')), aliases: ['uhr', 'fokus', 'focus'] },
          { id: 'open', label: T(L('Etwas öffnen', 'Open something', 'Ouvrir quelque chose', 'Apri qualcosa', 'Abrir algo', 'Άνοιγμα')), aliases: ['offnen', 'open', 'bereich'] },
          { id: 'cancel', role: 'cancel', label: T(L('Zur normalen Ansicht', 'Go to the normal view', 'Vers la vue normale', 'Alla vista normale', 'A la vista normal', 'Στην κανονική προβολή')) }
        ];
        const ask = T(L('Was möchtest du tun?', 'What would you like to do?', 'Que veux-tu faire ?', 'Cosa vuoi fare?', '¿Qué quieres hacer?', 'Τι θέλεις να κάνεις;'));
        return {
          id, type: 'choice', options,
          nextTask: next && next.task ? String(next.task) : '',
          nextMeta: smart && smart.task ? { minutes: Math.round(smart.estMinutes || 0), reason: String(smart.reasonLabel || '').trim().slice(0, 2) } : null,
          question: ask
        };
      }
      case 'text': {
        const isNote = params.category === 'notes';
        return {
          id, type: 'text',
          question: isNote
            ? T(L('Was möchtest du dir merken?', 'What do you want to note down?', 'Que veux-tu noter ?', 'Cosa vuoi annotare?', '¿Qué quieres anotar?', 'Τι θέλεις να σημειώσεις;'))
            : T(L('Wie heißt die Aufgabe?', 'What is the task called?', 'Comment s’appelle la tâche ?', 'Come si chiama il compito?', '¿Cómo se llama la tarea?', 'Πώς λέγεται η εργασία;')),
          placeholder: T(L('Sprechen oder tippen …', 'Speak or type …', 'Parle ou tape …', 'Parla o scrivi …', 'Habla o escribe …', 'Μίλα ή γράψε …')),
          options: [back, cancel]
        };
      }
      case 'confirm_add': {
        const noun = params.category === 'notes'
          ? T(L('Notiz', 'note', 'note', 'nota', 'nota', 'σημείωση'))
          : T(L('Aufgabe', 'task', 'tâche', 'compito', 'tarea', 'εργασία'));
        return {
          id, type: 'choice',
          question: T(L(`Soll ich diese ${noun} speichern: „${params.text}“?`, `Shall I save this ${noun}: “${params.text}”?`, `Enregistrer cette ${noun} : « ${params.text} » ?`, `Salvo questo elemento (${noun}): «${params.text}»?`, `¿Guardo esto (${noun}): «${params.text}»?`, `Να αποθηκεύσω: «${params.text}»;`)),
          options: [
            { id: 'yes', role: 'yes', label: T(L('Ja, speichern', 'Yes, save it', 'Oui, enregistrer', 'Sì, salva', 'Sí, guardar', 'Ναι, αποθήκευση')) },
            { id: 'no', role: 'no', label: T(L('Nein, nochmal sagen', 'No, say it again', 'Non, redire', 'No, ripeti', 'No, repetir', 'Όχι, ξανά')) },
            cancel
          ]
        };
      }
      case 'pick_task': {
        const tasks = this._openTasks().slice(0, GA_MAX_LIST);
        if (!tasks.length) {
          return {
            id, type: 'choice',
            question: T(L('Du hast gerade keine offene Aufgabe. Prima!', 'You have no open tasks right now. Nice!', 'Aucune tâche ouverte. Super !', 'Nessun compito aperto. Bene!', 'No tienes tareas abiertas. ¡Genial!', 'Δεν έχεις ανοιχτές εργασίες. Μπράβο!')),
            options: [back, cancel]
          };
        }
        return {
          id, type: 'choice',
          question: T(L('Welche Aufgabe hast du erledigt?', 'Which task did you finish?', 'Quelle tâche as-tu terminée ?', 'Quale compito hai finito?', '¿Qué tarea terminaste?', 'Ποια εργασία τελείωσες;')),
          options: tasks.map((t, i) => ({ id: `task_${i}`, label: t.task, task: t })).concat([back, cancel])
        };
      }
      case 'confirm_complete': {
        return {
          id, type: 'choice',
          question: T(L(`„${params.task.task}“ als erledigt abhaken?`, `Tick off “${params.task.task}”?`, `Cocher « ${params.task.task} » ?`, `Spuntare «${params.task.task}»?`, `¿Marcar «${params.task.task}» como hecha?`, `Να σημειωθεί «${params.task.task}» ως έτοιμη;`)),
          options: [
            { id: 'yes', role: 'yes', label: T(L('Ja, abhaken', 'Yes, tick it off', 'Oui, cocher', 'Sì, spunta', 'Sí, marcar', 'Ναι')) },
            { id: 'no', role: 'no', label: T(L('Nein', 'No', 'Non', 'No', 'No', 'Όχι')) },
            cancel
          ]
        };
      }
      case 'timer': {
        const options = GA_TIMER_ACTIONS.filter((a) => this.env.hasAction(a.id)).map((a) => ({ id: a.id, label: T(a.label), aliases: a.aliases, actionId: a.id }));
        return {
          id, type: 'choice',
          question: T(L('Was soll der Timer tun?', 'What should the timer do?', 'Que doit faire le minuteur ?', 'Cosa deve fare il timer?', '¿Qué debe hacer el temporizador?', 'Τι να κάνει το χρονόμετρο;')),
          options: options.concat([back, cancel])
        };
      }
      case 'open': {
        const options = Object.keys(GA_CATEGORY_TITLES)
          .filter((k) => this.env.hasAction(k))
          .map((k) => ({ id: k, label: T(GA_CATEGORY_TITLES[k]), actionId: k }));
        return {
          id, type: 'choice',
          question: T(L('Was möchtest du öffnen?', 'What would you like to open?', 'Que veux-tu ouvrir ?', 'Cosa vuoi aprire?', '¿Qué quieres abrir?', 'Τι θέλεις να ανοίξεις;')),
          options: options.concat([back, cancel])
        };
      }
      case 'more': {
        return {
          id, type: 'choice',
          question: T(L(`${params.message} Möchtest du noch etwas tun?`, `${params.message} Anything else?`, `${params.message} Autre chose ?`, `${params.message} Altro?`, `${params.message} ¿Algo más?`, `${params.message} Κάτι άλλο;`)),
          options: [
            { id: 'yes', role: 'yes', label: T(L('Ja, noch etwas', 'Yes, something else', 'Oui', 'Sì', 'Sí', 'Ναι')) },
            { id: 'no', role: 'no', label: T(L('Nein, das war’s', 'No, that’s all', 'Non, c’est tout', 'No, basta così', 'No, eso es todo', 'Όχι, αυτό ήταν')) }
          ]
        };
      }
      default:
        return { id: 'root', type: 'choice', question: '', options: [cancel] };
    }
  }

  _openTasks() {
    const items = (this.env.getItems && this.env.getItems()) || {};
    const skip = new Set(['done', 'notes', 'termine']);
    const out = [];
    for (const category of Object.keys(items)) {
      if (skip.has(category) || !Array.isArray(items[category])) continue;
      items[category].forEach((raw, index) => {
        if (raw && typeof raw === 'object' && raw.done) return;
        const task = typeof raw === 'object' && raw ? (raw.task || raw.name || '') : String(raw || '');
        if (task.trim()) out.push({ category, index, task: task.trim() });
      });
    }
    return out;
  }

  back() {
    if (this.stack.length > 1) this.stack.pop();
    return { ok: true };
  }

  close() {
    this.closed = true;
    return { ok: true, closed: true };
  }

  /** Antwort per Index (0-basiert) auf einen Choice-Knoten. */
  chooseIndex(index) {
    const node = this.current();
    if (node.type !== 'choice' || !node.options[index]) return { ok: false };
    return this.choose(node.options[index].id);
  }

  /** Antwort per freiem Text (gesprochen/getippt) auf einen Choice-Knoten. */
  answerText(utterance) {
    const node = this.current();
    if (node.type === 'text') return this.submitText(utterance);
    const nu = gaNormalize(utterance);
    if (GA_REPEAT.includes(nu)) return { ok: true, repeat: true };
    const hit = gaMatchOption(utterance, node.options);
    if (!hit) return { ok: false, notUnderstood: true };
    return this.choose(hit.id);
  }

  submitText(text) {
    const node = this.current();
    if (node.type !== 'text') return { ok: false };
    const nu = gaNormalize(text);
    if (GA_BACK.includes(nu)) return this.back();
    if (GA_CANCEL.includes(nu)) return this.close();
    const clean = gaCapitalize(String(text || '').replace(/\s+/g, ' ').trim());
    if (!clean) return { ok: false, empty: true };
    this._go('confirm_add', { category: this.state.params.category, text: clean });
    return { ok: true };
  }

  choose(optionId) {
    const node = this.current();
    const opt = node.options && node.options.find((o) => o.id === optionId);
    if (!opt) return { ok: false };
    const { id, params } = this.state;

    if (opt.role === 'cancel' || (id === 'more' && opt.id === 'no')) return this.close();
    if (opt.role === 'back') return this.back();

    switch (id) {
      case 'root':
        if (opt.id === 'add_task') { this._go('text', { category: 'todo' }); return { ok: true }; }
        if (opt.id === 'add_note') { this._go('text', { category: 'notes' }); return { ok: true }; }
        if (opt.id === 'complete') { this._go('pick_task'); return { ok: true }; }
        if (opt.id === 'timer') { this._go('timer'); return { ok: true }; }
        if (opt.id === 'open') { this._go('open'); return { ok: true }; }
        if (opt.id === 'whatnow') {
          this.env.openWhatNow();
          this.close();
          return { ok: true, closed: true, handedOver: true };
        }
        return { ok: false };
      case 'confirm_add':
        if (opt.id === 'yes') {
          const done = this.env.addItem(params.category, params.text);
          if (!done) return { ok: false, failed: true };
          this._reset('more', { message: this._tr(L('Gespeichert.', 'Saved.', 'Enregistré.', 'Salvato.', 'Guardado.', 'Αποθηκεύτηκε.')) });
          return { ok: true, saved: params.text };
        }
        this.stack.pop(); // zurück zur Texteingabe
        return { ok: true };
      case 'pick_task':
        this._go('confirm_complete', { task: opt.task });
        return { ok: true };
      case 'confirm_complete':
        if (opt.id === 'yes') {
          const done = this.env.completeTask(params.task.category, params.task.index);
          if (!done) return { ok: false, failed: true };
          this._reset('more', { message: this._tr(L('Abgehakt. Gut gemacht!', 'Ticked off. Well done!', 'Coché. Bien joué !', 'Spuntato. Ottimo lavoro!', 'Hecho. ¡Bien hecho!', 'Έγινε. Μπράβο!')) });
          return { ok: true, completed: params.task.task };
        }
        this.stack.pop();
        return { ok: true };
      case 'timer':
      case 'open':
        if (opt.actionId) {
          const ran = this.env.runAction(opt.actionId);
          if (!ran) return { ok: false, failed: true };
          this.close();
          return { ok: true, closed: true, handedOver: true };
        }
        return { ok: false };
      case 'more':
        this._reset('root');
        return { ok: true };
      default:
        return { ok: false };
    }
  }
}

const GuidedAssistantLogic = {
  gaNormalize, gaMatchOption, gaOrdinalIndex, gaSpokenPrompt, GuidedSession, L
};

// ---------------------------------------------------------------------------
// Laufzeit (nur Browser)
// ---------------------------------------------------------------------------

const GuidedAssistant = {
  session: null,
  root: null,
  prefs: { speak: false, listen: false, startView: true },
  recognition: null,
  listenTries: 0,
  voiceControlWasActive: false,
  previousFocus: null,

  _tr(obj) {
    return typeof window.tr === 'function' ? window.tr(obj) : (obj.de || obj.en);
  },

  _loadPrefs() {
    try {
      const raw = window.localStorage.getItem('noodle_guided_prefs');
      if (raw) {
        const p = JSON.parse(raw);
        this.prefs = { speak: false, listen: false, startView: p.startView !== false };
      }
    } catch (e) { /* Speicher nicht verfügbar */ }
  },

  _savePrefs() {
    try { window.localStorage.setItem('noodle_guided_prefs', JSON.stringify(this.prefs)); } catch (e) { /* ignorieren */ }
  },

  _env() {
    const getActions = () => (typeof window.getCommandPaletteActions === 'function' ? window.getCommandPaletteActions() : []);
    return {
      tr: (o) => this._tr(o),
      getItems: () => (typeof window.getCurrentWorkspaceItems === 'function' ? window.getCurrentWorkspaceItems() : (window.state && window.state.items) || {}),
      hasAction: (id) => getActions().some((a) => a.id === id),
      runAction: (id) => {
        const a = getActions().find((x) => x.id === id);
        if (!a) return false;
        try { a.action(); return true; } catch (e) { return false; }
      },
      peekNext: () => (typeof window.peekWhatNowPick === 'function' ? window.peekWhatNowPick() : null),
      openWhatNow: () => {
        if (typeof window.openWhatNowModal === 'function') setTimeout(() => window.openWhatNowModal(), 150);
      },
      addItem: (category, text) => {
        try {
          if (typeof window.addTaskDirectly === 'function') {
            window.addTaskDirectly(category, text);
            return true;
          }
          if (typeof window.getCurrentWorkspaceItems === 'function') {
            const items = window.getCurrentWorkspaceItems();
            if (!items[category]) items[category] = [];
            items[category].unshift(category === 'notes' ? text : { task: text, done: false, date: new Date().toISOString() });
            if (typeof window.saveState === 'function') window.saveState();
            if (typeof window.renderApp === 'function') window.renderApp();
            else if (typeof window.renderBoard === 'function') window.renderBoard();
            return true;
          }
        } catch (e) { /* fällt auf false */ }
        return false;
      },
      completeTask: (category, index) => {
        if (typeof window.handleCompleteTask !== 'function') return false;
        try { window.handleCompleteTask(category, index); return true; } catch (e) { return false; }
      }
    };
  },

  isOpen() {
    return !!this.root;
  },

  open() {
    if (this.root) return;
    this._loadPrefs();
    this._setFab(false);
    this.previousFocus = document.activeElement;
    if (window.VoiceControl && window.VoiceControl.active) {
      this.voiceControlWasActive = true;
      window.VoiceControl.stop(true);
    }
    this.session = new GuidedSession(this._env());
    this._buildDom();
    this.render();
  },

  _setFab(show) {
    const b = document.getElementById('guided-assistant-btn');
    if (b) b.style.display = show ? '' : 'none';
  },

  close(handedOver) {
    this._setFab(true);
    this._stopListening();
    this._cancelSpeech();
    if (this.root) {
      this.root.remove();
      this.root = null;
    }
    this.session = null;
    if (this.voiceControlWasActive && window.VoiceControl) {
      this.voiceControlWasActive = false;
      window.VoiceControl.start();
    }
    if (!handedOver && this.previousFocus && typeof this.previousFocus.focus === 'function') {
      try { this.previousFocus.focus(); } catch (e) { /* ignorieren */ }
    }
  },

  toggle() {
    if (this.isOpen()) this.close(); else this.open();
  },

  _el(tag, attrs, text) {
    const el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    if (text !== undefined) el.textContent = text;
    return el;
  },

  _buildDom() {
    this._ensureStyle();
    const overlay = this._el('div', { id: 'guided-assistant', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ga-question' });
    const card = this._el('div', { class: 'ga-card' });
    const head = this._el('div', { class: 'ga-head' });
    head.appendChild(this._el('img', { class: 'ga-logo', src: 'logo-noodle.png', alt: 'Noodle Studio' }));
    head.appendChild(this._el('span', { class: 'ga-title' }, this._tr(L("Los geht's", "Let's go", "C'est parti", "Si parte", "¡Vamos!", "Πάμε"))));
    const closeBtn = this._el('button', { type: 'button', class: 'ga-icon', 'aria-label': this._tr(L('Schließen', 'Close', 'Fermer', 'Chiudi', 'Cerrar', 'Κλείσιμο')) }, '✕');
    closeBtn.addEventListener('click', () => this.close());
    head.appendChild(closeBtn);
    card.appendChild(head);

    const bar = this._el('div', { class: 'ga-bar' });
    const listenBtn = this._el('button', { type: 'button', id: 'ga-listen', class: 'ga-talk' });
    listenBtn.addEventListener('click', () => {
      if (!this._recognitionSupported()) {
        this._setStatus(this._tr(L('Spracherkennung wird hier nicht unterstützt. Tippen geht immer.', 'Speech recognition is not supported here. Tapping always works.', 'Reconnaissance vocale non prise en charge. Taper fonctionne toujours.', 'Riconoscimento vocale non supportato. Toccare funziona sempre.', 'Reconocimiento de voz no compatible. Tocar siempre funciona.', 'Η αναγνώριση ομιλίας δεν υποστηρίζεται. Η αφή λειτουργεί πάντα.')));
        return;
      }
      this._cancelSpeech();
      this._setStatus(this._tr(L('Ich höre zu …', 'Listening …', 'J’écoute …', 'Ti ascolto …', 'Te escucho …', 'Ακούω …')), true);
      this._listenOnce(true);
    });
    const speakBtn = this._el('button', { type: 'button', id: 'ga-speak', class: 'ga-talk ga-talk2' });
    speakBtn.addEventListener('click', () => this._speakCurrent(true));
    bar.appendChild(listenBtn);
    bar.appendChild(speakBtn);
    card.appendChild(bar);

    card.appendChild(this._el('p', { id: 'ga-question', class: 'ga-question', 'aria-live': 'polite' }));
    card.appendChild(this._el('div', { id: 'ga-body', class: 'ga-body' }));
    card.appendChild(this._el('p', { id: 'ga-status', class: 'ga-status', 'aria-live': 'polite' }));

    const foot = this._el('div', { class: 'ga-foot' });
    const startBtn = this._el('button', { type: 'button', id: 'ga-startview', class: 'ga-chip', 'aria-pressed': String(this.prefs.startView) });
    startBtn.addEventListener('click', () => {
      this.prefs.startView = !this.prefs.startView;
      this._savePrefs();
      this._updateFooter();
    });
    foot.appendChild(startBtn);
    card.appendChild(foot);

    overlay.appendChild(card);
    overlay.addEventListener('keydown', (e) => this._onKey(e));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) this.close(); });
    document.body.appendChild(overlay);
    this.root = overlay;
    this._updateFooter();
  },

  _ensureStyle() {
    if (document.getElementById('guided-assistant-style')) return;
    const style = document.createElement('style');
    style.id = 'guided-assistant-style';
    style.textContent = [
      '#guided-assistant{position:fixed;inset:0;z-index:130000;background:rgba(5,5,12,.72);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px)}',
      '#guided-assistant .ga-card{width:min(560px,100%);max-height:90vh;overflow:auto;background:var(--bg-modal,#12121c);color:var(--text-main,#f3f4f6);border:1px solid var(--border-main,rgba(255,255,255,.14));border-radius:var(--radius-card,20px);padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6)}',
      '#guided-assistant .ga-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}',
      '#guided-assistant .ga-logo{height:34px;width:auto;margin-right:8px}',
      '#guided-assistant .ga-head{justify-content:flex-start}',
      '#guided-assistant .ga-head .ga-icon{margin-left:auto}',
      '#guided-assistant .ga-title{font-weight:700;font-size:14px;letter-spacing:.02em;opacity:.8}',
      '#guided-assistant .ga-icon{background:none;border:0;color:inherit;font-size:18px;cursor:pointer;min-width:44px;min-height:44px}',
      '#guided-assistant .ga-question{font-size:22px;line-height:1.3;font-weight:700;margin:0 0 16px}',
      '#guided-assistant .ga-body{display:flex;flex-direction:column;gap:10px}',
      '#guided-assistant .ga-option{display:flex;align-items:center;gap:12px;width:100%;text-align:left;min-height:52px;padding:12px 14px;border-radius:14px;border:1px solid rgb(var(--ov,255 255 255) / 16%);background:rgb(var(--ov,255 255 255) / 6%);color:inherit;font-size:17px;cursor:pointer}',
      '#guided-assistant .ga-option:hover,#guided-assistant .ga-option:focus-visible{background:rgba(129,140,248,.22);border-color:#818cf8;outline:none}',
      '#guided-assistant .ga-num{flex:none;width:28px;height:28px;border-radius:50%;background:#818cf8;color:#0b0b14;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-size:14px}',
      '#guided-assistant .ga-input{width:100%;min-height:52px;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;font-size:18px;box-sizing:border-box}',
      '#guided-assistant .ga-row{display:flex;gap:10px}',
      '#guided-assistant .ga-primary{flex:1;min-height:48px;border-radius:14px;border:0;background:#818cf8;color:#0b0b14;font-weight:700;font-size:16px;cursor:pointer}',
      '#guided-assistant .ga-secondary{min-height:48px;padding:0 16px;border-radius:14px;border:1px solid rgb(var(--ov,255 255 255) / 20%);background:transparent;color:inherit;font-size:16px;cursor:pointer}',
      '#guided-assistant .ga-status{min-height:20px;margin:12px 0 0;font-size:14px;opacity:.8}',
      '#guided-assistant .ga-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
      '#guided-assistant .ga-chip{min-height:40px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:transparent;color:inherit;font-size:14px;cursor:pointer}',
      '#guided-assistant .ga-chip[aria-pressed="true"]{background:rgba(129,140,248,.28);border-color:#818cf8}',
      '#guided-assistant .ga-bar{display:flex;gap:8px;margin:0 0 14px}',
      '#guided-assistant .ga-talk{flex:1;min-height:48px;border-radius:14px;border:0;background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;font-weight:700;font-size:16px;cursor:pointer}',
      '#guided-assistant .ga-talk2{flex:none;padding:0 16px;background:rgb(var(--ov,255 255 255) / 8%);border:1px solid rgb(var(--ov,255 255 255) / 20%);color:inherit;font-weight:500}',
      '#guided-assistant .ga-hero{display:block;width:100%;text-align:left;padding:14px 16px;border-radius:16px;border:1px solid rgba(129,140,248,.5);background:linear-gradient(135deg,rgba(99,102,241,.28),rgba(168,85,247,.2));color:inherit;cursor:pointer}',
      '#guided-assistant .ga-hero small{display:block;font-size:12px;opacity:.75;letter-spacing:.04em;text-transform:uppercase;margin-bottom:4px}',
      '#guided-assistant .ga-hero b{font-size:18px;line-height:1.3}',
      '#guided-assistant .ga-why{display:block;margin-top:6px;font-size:13px;opacity:.8}',
      '#guided-assistant .ga-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '#guided-assistant .ga-tile{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:84px;padding:12px 14px;border-radius:16px;border:1px solid rgb(var(--ov,255 255 255) / 16%);background:rgb(var(--ov,255 255 255) / 6%);color:inherit;font-size:16px;font-weight:600;cursor:pointer;text-align:left}',
      '#guided-assistant .ga-tile span:first-child{font-size:24px}',
      '#guided-assistant .ga-tile:hover,#guided-assistant .ga-tile:focus-visible,#guided-assistant .ga-hero:hover,#guided-assistant .ga-hero:focus-visible{background:rgba(129,140,248,.24);border-color:#818cf8;outline:none}',
      '#guided-assistant .ga-search{display:flex;align-items:center;gap:10px;width:100%;margin:2px 0 8px;padding:11px 14px;border-radius:14px;border:1px solid rgb(var(--ov,255 255 255) / 14%);background:rgb(var(--ov,255 255 255) / 4%);color:inherit;font:inherit;cursor:pointer;text-align:left}#guided-assistant .ga-search:hover{background:rgba(255,255,255,.09)}#guided-assistant .ga-search kbd{margin-left:auto;font-size:11px;opacity:.55;border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:1px 6px}',
      '#guided-assistant .ga-links{display:flex;justify-content:space-between;gap:8px}',
      '#guided-assistant .ga-listening{color:#fb7185;font-weight:600}',
      '#guided-assistant-btn{position:fixed;left:50%;top:77px;transform:translateX(-50%);z-index:99990;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:.72;box-shadow:0 3px 10px rgba(99,102,241,.3);transition:opacity .15s}',
      '#guided-assistant-btn:hover,#guided-assistant-btn:focus-visible{opacity:1;filter:brightness(1.1)}#guided-assistant-btn:active{transform:translateX(-50%) scale(.95)}',
      '#guided-assistant-btn svg{width:18px;height:18px}',
      '@media (min-width:769px){#guided-assistant-btn.ga-inline{position:static;transform:none;left:auto;top:auto;width:38px;height:38px;border-radius:12px;background:rgba(99,102,241,.10);border:1px solid rgba(165,180,252,.28);box-shadow:none;opacity:.8;z-index:auto;flex-shrink:0;color:#c7d2fe}#guided-assistant-btn.ga-inline:hover,#guided-assistant-btn.ga-inline:focus-visible{background:rgba(99,102,241,.22);opacity:1;filter:none}#guided-assistant-btn.ga-inline:active{transform:scale(.95)}#header-search-btn{display:none!important}}',
      '@media (max-width:768px){#guided-assistant-btn{top:22px;z-index:2147483000;left:50%;right:auto;transform:translateX(-50%);width:36px;height:36px}#guided-assistant-btn.ga-mobile-inline{position:static;transform:none;left:auto;top:auto;right:auto;z-index:auto;width:30px;height:30px;border-radius:10px;opacity:.85;box-shadow:none;flex-shrink:0}#guided-assistant-btn.ga-mobile-inline svg{width:16px;height:16px}}',
      '#voice-control-btn{display:none!important}',
      '@media (max-width:768px){#guided-assistant{padding-bottom:88px;align-items:flex-start;padding-top:12px}#guided-assistant .ga-card{max-height:calc(100vh - 100px)}}',
      '@media (prefers-reduced-motion:no-preference){#guided-assistant .ga-card{animation:gaIn .18s ease-out}@keyframes gaIn{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}}'
    ].join('');
    document.head.appendChild(style);
  },

  _updateFooter() {
    if (!this.root) return;
    const speakBtn = this.root.querySelector('#ga-speak');
    const listenBtn = this.root.querySelector('#ga-listen');
    speakBtn.textContent = '🔊 ' + this._tr(L('Vorlesen', 'Read aloud', 'Lecture', 'Lettura', 'Leer en voz alta', 'Ανάγνωση'));
    const startBtn = this.root.querySelector('#ga-startview');
    if (startBtn) {
      startBtn.setAttribute('aria-pressed', String(this.prefs.startView));
      startBtn.textContent = (this.prefs.startView ? '✅ ' : '⬜ ') + this._tr(L('Beim Start zeigen', 'Show at start', 'Afficher au démarrage', 'Mostra all’avvio', 'Mostrar al iniciar', 'Εμφάνιση στην εκκίνηση'));
    }
    listenBtn.textContent = '🎙️ ' + this._tr(L('Sprechen', 'Speak', 'Parler', 'Parla', 'Hablar', 'Μίλα'));
  },

  _setStatus(text, listening) {
    const el = this.root && this.root.querySelector('#ga-status');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('ga-listening', !!listening);
  },

  render() {
    if (!this.root || !this.session) return;
    if (this.session.closed) { this.close(); return; }
    const node = this.session.current();
    this.root.querySelector('#ga-question').textContent = node.question;
    const body = this.root.querySelector('#ga-body');
    body.textContent = '';
    this._stopListening();

    if (node.type === 'text') {
      const input = this._el('input', { type: 'text', id: 'ga-input', class: 'ga-input', placeholder: node.placeholder, autocomplete: 'off', 'aria-labelledby': 'ga-question' });
      const submit = () => this._handleResult(this.session.submitText(input.value));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      body.appendChild(input);
      const row = this._el('div', { class: 'ga-row' });
      const ok = this._el('button', { type: 'button', class: 'ga-primary' }, this._tr(L('Weiter', 'Next', 'Suivant', 'Avanti', 'Siguiente', 'Επόμενο')));
      ok.addEventListener('click', submit);
      row.appendChild(ok);
      if (this._recognitionSupported()) {
        const mic = this._el('button', { type: 'button', class: 'ga-secondary', 'aria-label': this._tr(L('Diktieren', 'Dictate', 'Dicter', 'Detta', 'Dictar', 'Υπαγόρευση')) }, '🎙️');
        mic.addEventListener('click', () => this._listenOnce(true));
        row.appendChild(mic);
      }
      body.appendChild(row);
      node.options.forEach((o) => body.appendChild(this._optionButton(o, null)));
      setTimeout(() => input.focus(), 30);
    } else {
      if (node.id === 'root') this._renderRoot(body, node);
      else node.options.forEach((o, i) => body.appendChild(this._optionButton(o, i + 1)));
      const first = body.querySelector('button');
      if (first) setTimeout(() => first.focus(), 30);
    }
    this._setStatus('');
    this._speakCurrent();
    if (this.prefs.listen) this._listenSoon();
  },

  _renderRoot(body, node) {
    const by = {}; node.options.forEach((o) => { by[o.id] = o; });
    const click = (id) => this._handleResult(this.session.choose(id));
    if (node.nextTask && by.whatnow) {
      const hero = this._el('button', { type: 'button', class: 'ga-hero', 'data-option': 'whatnow' });
      hero.appendChild(this._el('small', null, this._tr(L('Dein nächster Schritt', 'Your next step', 'Ta prochaine étape', 'Il tuo prossimo passo', 'Tu siguiente paso', 'Το επόμενο βήμα σου'))));
      hero.appendChild(this._el('b', null, node.nextTask));
      const m = node.nextMeta;
      if (m) {
        const why = ({ '📌': L('heute fällig', 'due today', 'dû aujourd’hui', 'scade oggi', 'vence hoy', 'λήγει σήμερα'), '🔥': L('hohe Priorität', 'high priority', 'haute priorité', 'alta priorità', 'alta prioridad', 'υψηλή προτεραιότητα'), '🪜': L('schon angefangen', 'already started', 'déjà commencé', 'già iniziato', 'ya empezado', 'ήδη ξεκίνησε'), '💡': L('passt gerade gut', 'fits right now', 'convient maintenant', 'va bene ora', 'encaja ahora', 'ταιριάζει τώρα') })[m.reason];
        const parts = [];
        if (why) parts.push(this._tr(why));
        if (m.minutes > 0) parts.push('~' + m.minutes + ' min');
        if (parts.length) hero.appendChild(this._el('span', { class: 'ga-why' }, parts.join(' · ')));
      }
      hero.addEventListener('click', () => click('whatnow'));
      body.appendChild(hero);
    }
    const grid = this._el('div', { class: 'ga-grid' });
    [['add_task', '➕'], ['add_note', '📝'], ['complete', '✅'], ['timer', '⏱️']].forEach(([id, ic]) => {
      if (!by[id]) return;
      const t = this._el('button', { type: 'button', class: 'ga-tile', 'data-option': id });
      t.appendChild(this._el('span', { 'aria-hidden': 'true' }, ic));
      t.appendChild(this._el('span', null, by[id].label));
      t.addEventListener('click', () => click(id));
      grid.appendChild(t);
    });
    body.appendChild(grid);
    const sbtn = this._el('button', { type: 'button', class: 'ga-search', 'data-ga-search': '1' });
    sbtn.appendChild(this._el('span', { 'aria-hidden': 'true' }, '🔍'));
    sbtn.appendChild(this._el('span', null, this._tr(L('Suchen und Schnellbefehle', 'Search and quick commands', 'Rechercher et commandes rapides', 'Cerca e comandi rapidi', 'Buscar y comandos rápidos', 'Αναζήτηση και γρήγορες εντολές'))));
    sbtn.appendChild(this._el('kbd', null, 'Strg K'));
    sbtn.addEventListener('click', () => {
      this.close(false);
      if (typeof window.openCommandPalette === 'function') setTimeout(() => window.openCommandPalette(), 60);
    });
    body.appendChild(sbtn);
    const links = this._el('div', { class: 'ga-links' });
    ['open', 'cancel'].forEach((id) => { if (by[id]) links.appendChild(this._optionButton(by[id], null)); });
    if (!node.nextTask && by.whatnow) links.insertBefore(this._optionButton(by.whatnow, null), links.firstChild);
    body.appendChild(links);
  },

  _optionButton(option, number) {
    const btn = this._el('button', { type: 'button', class: number ? 'ga-option' : 'ga-secondary', 'data-option': option.id });
    if (number) btn.appendChild(this._el('span', { class: 'ga-num', 'aria-hidden': 'true' }, String(number)));
    btn.appendChild(this._el('span', null, option.label));
    btn.addEventListener('click', () => this._handleResult(this.session.choose(option.id)));
    return btn;
  },

  _handleResult(result) {
    if (!result) return;
    if (result.failed) {
      this._setStatus(this._tr(L('Das hat leider nicht geklappt.', 'Sorry, that did not work.', 'Désolé, cela n’a pas fonctionné.', 'Spiacente, non ha funzionato.', 'Lo siento, no funcionó.', 'Δυστυχώς δεν λειτούργησε.')));
      return;
    }
    if (result.closed) {
      this.close(!!result.handedOver);
      return;
    }
    if (result.saved && typeof window.showToast === 'function') window.showToast('✨ ' + result.saved);
    if (result.completed && typeof window.showToast === 'function') window.showToast('✅ ' + result.completed);
    if (result.empty) {
      this._setStatus(this._tr(L('Bitte etwas eingeben oder diktieren.', 'Please type or dictate something.', 'Saisis ou dicte quelque chose.', 'Scrivi o detta qualcosa.', 'Escribe o dicta algo.', 'Γράψε ή υπαγόρευσε κάτι.')));
      return;
    }
    if (result.notUnderstood) {
      this._notUnderstood();
      return;
    }
    this.render();
  },

  _notUnderstood() {
    const node = this.session.current();
    const hint = node.type === 'choice'
      ? this._tr(L('Das habe ich nicht verstanden. Sage eine Zahl, zum Beispiel „eins“.', 'I did not understand. Say a number, for example “one”.', 'Je n’ai pas compris. Dis un numéro, par exemple « un ».', 'Non ho capito. Di’ un numero, per esempio «uno».', 'No entendí. Di un número, por ejemplo «uno».', 'Δεν κατάλαβα. Πες έναν αριθμό, π.χ. «ένα».'))
      : this._tr(L('Das habe ich nicht verstanden.', 'I did not understand.', 'Je n’ai pas compris.', 'Non ho capito.', 'No entendí.', 'Δεν κατάλαβα.'));
    this._setStatus(hint);
    if (this.prefs.speak) this._speak(hint, () => { if (this.prefs.listen) this._listenSoon(); });
    else if (this.prefs.listen) this._listenSoon();
  },

  _onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); this.close(); return; }
    if (!this.session) return;
    const node = this.session.current();
    const target = e.target;
    const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
    if (node.type === 'choice' && !typing && /^[1-9]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      if (node.options[idx]) {
        e.preventDefault();
        this._handleResult(this.session.chooseIndex(idx));
      }
    }
  },

  // --- Sprachausgabe ---------------------------------------------------------

  _speechSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  },

  _cancelSpeech() {
    if (this._speechSupported()) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignorieren */ } }
  },

  _speak(text, onEnd) {
    if (!this._speechSupported() || !text) { if (onEnd) onEnd(); return; }
    try {
      this._stopListening();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = GA_LANG_MAP[window.currentLang] || 'de-DE';
      let finished = false;
      const done = () => { if (!finished) { finished = true; if (onEnd) onEnd(); } };
      u.onend = done;
      u.onerror = done;
      window.speechSynthesis.speak(u);
    } catch (e) {
      if (onEnd) onEnd();
    }
  },

  _speakCurrent(force) {
    if (!this.session || (!this.prefs.speak && !force)) return;
    const node = this.session.current();
    this._speak(gaSpokenPrompt(node), () => { if (this.prefs.listen && this.isOpen()) this._listenSoon(); });
  },

  // --- Spracherkennung (einmalig pro Frage, nur feste Antworten) ---------------

  _recognitionSupported() {
    return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  },

  _stopListening() {
    clearTimeout(this._listenTimer);
    if (this.recognition) {
      try { this.recognition.onend = null; this.recognition.onresult = null; this.recognition.onerror = null; this.recognition.abort(); } catch (e) { /* ignorieren */ }
      this.recognition = null;
    }
    this._setStatus('');
  },

  _listenSoon() {
    clearTimeout(this._listenTimer);
    this._listenTimer = setTimeout(() => this._listenOnce(false), 450);
  },

  _listenOnce(manual) {
    if (!this.isOpen() || !this._recognitionSupported()) return;
    if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis.speaking) {
      this._listenSoon();
      return;
    }
    this._stopListening();
    if (manual) this.listenTries = 0;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = GA_LANG_MAP[window.currentLang] || 'de-DE';
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    let handled = false;
    rec.onresult = (e) => {
      if (handled) return;
      handled = true;
      const alts = [];
      const res = e.results[e.results.length - 1];
      for (let i = 0; i < res.length; i++) alts.push(res[i].transcript);
      this._onSpeech(alts);
    };
    rec.onerror = (e) => {
      const code = e && e.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.prefs.listen = false;
        this._savePrefs();
        this._updateFooter();
        this._setStatus(this._tr(L('Mikrofon nicht erlaubt. Antworten per Tippen geht weiter.', 'Microphone not allowed. Tapping still works.', 'Micro non autorisé. Taper fonctionne toujours.', 'Microfono non consentito. Toccare funziona ancora.', 'Micrófono no permitido. Tocar sigue funcionando.', 'Δεν επιτρέπεται το μικρόφωνο. Η αφή λειτουργεί.')));
      }
    };
    rec.onend = () => {
      if (handled || !this.isOpen() || this.recognition !== rec) return;
      this.recognition = null;
      this.listenTries += 1;
      if (this.prefs.listen && this.listenTries < 3) this._listenSoon();
      else this._setStatus(this._tr(L('Ich höre gerade nicht zu. Tippe auf 🎙️ oder eine Antwort.', 'I am not listening right now. Tap 🎙️ or an answer.', 'Je n’écoute plus. Touche 🎙️ ou une réponse.', 'Non sto ascoltando. Tocca 🎙️ o una risposta.', 'No estoy escuchando. Toca 🎙️ o una respuesta.', 'Δεν ακούω τώρα. Πάτα 🎙️ ή μια απάντηση.')));
    };
    this.recognition = rec;
    try {
      rec.start();
      this._setStatus('🎙️ ' + this._tr(L('Ich höre zu …', 'Listening …', 'J’écoute …', 'Sto ascoltando …', 'Escuchando …', 'Ακούω …')), true);
    } catch (err) {
      this.recognition = null;
    }
  },

  _onSpeech(alternatives) {
    if (!this.session) return;
    this.recognition = null;
    const node = this.session.current();
    if (node.type === 'text') {
      const input = this.root && this.root.querySelector('#ga-input');
      const text = (alternatives[0] || '').trim();
      if (input) input.value = text;
      this._handleResult(this.session.submitText(text));
      return;
    }
    for (const alt of alternatives) {
      const result = this.session.answerText(alt);
      if (result.repeat) { this._speakCurrent(true); return; }
      if (result.ok) { this._handleResult(result); return; }
    }
    this._handleResult({ notUnderstood: true });
  },

  /**
   * Desktop: der Knopf sitzt in der Kopfzeile dort, wo früher die Suche war.
   * Handy: er steht in der Mini-Knopfleiste oben rechts (vor dem Menü-Knopf), damit er nicht
   * das Datum/Wetter-Widget in der Mitte der mobilen Kopfzeile überlappt. Ohne diese Leiste
   * (z. B. in Tests) schwebt er wie zuvor oben mittig.
   */
  _placeFab(btn) {
    const search = document.getElementById('header-search-btn');
    let wide = false;
    try { wide = !!(window.matchMedia && window.matchMedia('(min-width:769px)').matches); } catch (e) { wide = false; }
    if (wide && search && search.parentNode) {
      btn.classList.remove('ga-mobile-inline');
      if (btn.parentNode !== search.parentNode) search.parentNode.insertBefore(btn, search);
      btn.classList.add('ga-inline');
      return;
    }
    btn.classList.remove('ga-inline');
    const quick = document.getElementById('mobile-header-quick');
    const menuBtn = document.getElementById('mobile-header-options-btn');
    if (quick && menuBtn && menuBtn.parentNode === quick) {
      if (btn.parentNode !== quick || btn.nextSibling !== menuBtn) quick.insertBefore(btn, menuBtn);
      btn.classList.add('ga-mobile-inline');
    } else {
      btn.classList.remove('ga-mobile-inline');
      if (btn.parentNode !== document.body) document.body.appendChild(btn);
    }
  },

  mountButton() {
    if (typeof document === 'undefined' || document.getElementById('guided-assistant-btn')) return;
    this._ensureStyle();
    const btn = document.createElement('button');
    btn.id = 'guided-assistant-btn';
    btn.type = 'button';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/><rect x="9.5" y="7" width="5" height="7" rx="2.5"/><path d="M8 12.5a4 4 0 0 0 8 0M12 16.5V18"/></svg>';
    btn.setAttribute('aria-label', this._tr(L("Los geht's", "Let's go", "C'est parti", "Si parte", "¡Vamos!", "Πάμε")));
    btn.title = this._tr(L("Los geht's: sprechen oder tippen, ich führe dich Schritt für Schritt (Strg+Umschalt+G)", "Let's go: speak or type, I guide you step by step (Ctrl+Shift+G)", "C'est parti : parle ou tape, je te guide pas à pas (Ctrl+Maj+G)", "Si parte: parla o scrivi, ti guido passo dopo passo (Ctrl+Maiusc+G)", "¡Vamos!: habla o escribe, te guío paso a paso (Ctrl+Mayús+G)", "Πάμε: μίλα ή γράψε, σε καθοδηγώ βήμα βήμα (Ctrl+Shift+G)"));
    btn.addEventListener('click', () => GuidedAssistant.open());
    this._placeFab(btn);
    try {
      const mq = window.matchMedia('(min-width:769px)');
      const re = () => this._placeFab(btn);
      if (mq.addEventListener) mq.addEventListener('change', re); else if (mq.addListener) mq.addListener(re);
    } catch (e) { /* ignorieren */ }
    this._maybeAutoOpen();
  },

  /** Ruhige Startansicht: einmal pro Sitzung, abschaltbar, nie in Tests/Automatisierung. */
  _maybeAutoOpen() {
    try {
      if (typeof navigator === 'undefined' || navigator.webdriver || /happy-dom|jsdom/i.test(navigator.userAgent || '')) return;
      if (window.sessionStorage.getItem('noodle_ga_start_shown')) return;
      this._loadPrefs();
      if (!this.prefs.startView) return;
      window.sessionStorage.setItem('noodle_ga_start_shown', '1');
      setTimeout(() => {
        const blocking = document.querySelector('#onboarding-modal:not(.hidden), #modal-onboarding:not(.hidden)');
        if (!blocking && !this.isOpen()) this.open();
      }, 1800);
    } catch (e) { /* Speicher nicht verfügbar */ }
  }
};

if (typeof window !== 'undefined') {
  window.GuidedAssistant = GuidedAssistant;
  window.GuidedAssistantLogic = GuidedAssistantLogic;
  window.openGuidedAssistant = () => GuidedAssistant.open();
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'G' || e.key === 'g')) {
      e.preventDefault();
      GuidedAssistant.toggle();
    }
  });
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => GuidedAssistant.mountButton());
    if (document.readyState !== 'loading') GuidedAssistant.mountButton();
  }
}
if (typeof globalThis !== 'undefined') {
  globalThis.GuidedAssistant = GuidedAssistant;
  globalThis.GuidedAssistantLogic = GuidedAssistantLogic;
}
