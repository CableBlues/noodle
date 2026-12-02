/**
 * @file helper-core-2.js
 * @module ExecutiveTaskBreakdown
 * @description
 * Verwaltet die Schritt-für-Schritt-Zerlegung (Micro-Steps) einzelner Aufgaben,
 * benutzerdefinierte Teilschritte (`state.customSteps`) und die Fortschrittsanzeige
 * innerhalb des Aufgaben-Assistenten.
 */
var currentActiveTaskRef = (typeof currentActiveTaskRef !== 'undefined') ? currentActiveTaskRef : ((typeof window !== 'undefined' && window.currentActiveTaskRef) || null);
var currentGeneratedSteps = (typeof currentGeneratedSteps !== 'undefined') ? currentGeneratedSteps : ((typeof window !== 'undefined' && window.currentGeneratedSteps) || []);

var cleanStepText = (typeof cleanStepText === 'function') 
  ? cleanStepText 
  : ((typeof window !== 'undefined' && typeof window.cleanStepText === 'function') 
      ? window.cleanStepText 
      : function(text) {
          if (!text) return '';
          let cleaned = String(text).replace(/^(?:schritt|step|schritte|steps|paso|etapa|βήμα|βημα)?\s*\d+[\s.:)\-]*\s*/i, '');
          cleaned = cleaned.replace(/^[\s.\-\u2022\u25CF\u25CB\u25AA\u25AB]+\s*/, '');
          return cleaned.trim();
        });

// Intelligentere Standardschritte für Aufgaben ohne eigene Schrittliste (Arbeit, Lernen, Nachrichten ...).
var SMART_STEP_TEMPLATES = {
 "tidy": {
  "rx": "aufräum|tidy|rangement|ranger|riordin|recoger|ordenar|τακτοποίηση|ordnen",
  "de": [
   "1. Timer auf 5 Minuten stellen",
   "2. Nur den Bereich vornehmen, der dir am meisten ins Auge fällt",
   "3. Alles, was nicht hingehört, in einen Korb sammeln und weg damit",
   "4. Wenn der Timer klingelt: aufhören und abhaken 🎉"
  ],
  "en": [
   "1. Set a timer for 5 minutes",
   "2. Tackle only the spot that bothers you most",
   "3. Collect everything that doesn't belong into one basket and put it away",
   "4. When the timer rings: stop and tick it off 🎉"
  ],
  "fr": [
   "1. Règle un minuteur sur 5 minutes",
   "2. Ne t'occupe que du coin qui te dérange le plus",
   "3. Mets dans un panier tout ce qui n'est pas à sa place, puis range-le",
   "4. Quand le minuteur sonne : arrête-toi et coche 🎉"
  ],
  "it": [
   "1. Imposta un timer di 5 minuti",
   "2. Occupati solo dell'angolo che ti disturba di più",
   "3. Metti in un cesto tutto ciò che non va lì e sistemalo",
   "4. Quando suona il timer: fermati e spunta 🎉"
  ],
  "es": [
   "1. Pon un temporizador de 5 minutos",
   "2. Ocúpate solo del rincón que más te molesta",
   "3. Mete en una cesta lo que no va ahí y colócalo en su sitio",
   "4. Cuando suene el temporizador: para y márcalo como hecho 🎉"
  ],
  "el": [
   "1. Βάλε χρονόμετρο 5 λεπτών",
   "2. Πιάσε μόνο το σημείο που σε ενοχλεί περισσότερο",
   "3. Μάζεψε σε ένα καλάθι ό,τι δεν ανήκει εκεί και βάλ' το στη θέση του",
   "4. Όταν χτυπήσει το χρονόμετρο: σταμάτα και τσέκαρέ το 🎉"
  ]
 },
 "priority": {
  "rx": "wichtigste|must-do|priorit|prioridad|priorità|προτεραιότητα|top fokus|key priority",
  "de": [
   "1. Entscheiden: Was ist heute wirklich das Eine?",
   "2. Alles andere schließen, Handy weg",
   "3. 25 Minuten nur daran arbeiten",
   "4. Fortschritt in einem Satz notieren und abhaken 🎉"
  ],
  "en": [
   "1. Decide: what is the one thing that really matters today?",
   "2. Close everything else, phone away",
   "3. Work only on it for 25 minutes",
   "4. Note your progress in one sentence and tick it off 🎉"
  ],
  "fr": [
   "1. Décide : quelle est l'unique chose qui compte vraiment aujourd'hui ?",
   "2. Ferme tout le reste, téléphone de côté",
   "3. Travaille uniquement dessus pendant 25 minutes",
   "4. Note ton avancée en une phrase et coche 🎉"
  ],
  "it": [
   "1. Decidi: qual è l'unica cosa che conta davvero oggi?",
   "2. Chiudi tutto il resto, telefono via",
   "3. Lavora solo su quello per 25 minuti",
   "4. Annota i progressi in una frase e spunta 🎉"
  ],
  "es": [
   "1. Decide: ¿cuál es lo único que importa de verdad hoy?",
   "2. Cierra todo lo demás, móvil aparte",
   "3. Trabaja solo en eso durante 25 minutos",
   "4. Anota el avance en una frase y márcalo como hecho 🎉"
  ],
  "el": [
   "1. Αποφάσισε: ποιο είναι το ένα πράγμα που μετράει πραγματικά σήμερα;",
   "2. Κλείσε όλα τα άλλα, το κινητό παράμερα",
   "3. Δούλεψε μόνο σε αυτό για 25 λεπτά",
   "4. Σημείωσε την πρόοδο σε μία πρόταση και τσέκαρέ το 🎉"
  ]
 },
 "docs": {
  "rx": "dokumentation|documentation|documentazione|documentación|τεκμηρίωση|angebot|offerte|preventivo|offre|προσφορά|rechnung|invoice|facture|fattura|factura|τιμολόγιο|freigabe|approval|validation|approvazione|aprobación|έγκριση",
  "de": [
   "1. Das Dokument öffnen und nur die offenen Stellen markieren",
   "2. Fehlende Angaben nacheinander ergänzen oder prüfen",
   "3. Einmal komplett durchlesen",
   "4. Speichern bzw. abschicken und abhaken 🎉"
  ],
  "en": [
   "1. Open the document and mark only the open spots",
   "2. Fill in or check missing details one by one",
   "3. Read it through once in full",
   "4. Save or send it and tick it off 🎉"
  ],
  "fr": [
   "1. Ouvre le document et marque uniquement les passages à compléter",
   "2. Complète ou vérifie les informations manquantes une à une",
   "3. Relis-le une fois en entier",
   "4. Enregistre ou envoie, puis coche 🎉"
  ],
  "it": [
   "1. Apri il documento e segna solo i punti aperti",
   "2. Completa o controlla i dati mancanti uno alla volta",
   "3. Rileggilo una volta per intero",
   "4. Salva o invia e spunta 🎉"
  ],
  "es": [
   "1. Abre el documento y marca solo los puntos pendientes",
   "2. Completa o revisa los datos que faltan uno a uno",
   "3. Léelo una vez completo",
   "4. Guárdalo o envíalo y márcalo como hecho 🎉"
  ],
  "el": [
   "1. Άνοιξε το έγγραφο και σημείωσε μόνο τα σημεία που εκκρεμούν",
   "2. Συμπλήρωσε ή έλεγξε τα στοιχεία που λείπουν ένα-ένα",
   "3. Διάβασέ το μία φορά ολόκληρο",
   "4. Αποθήκευσε ή στείλε το και τσέκαρέ το 🎉"
  ]
 },
 "mail": {
  "rx": "e-?mail|mail|post\\b|nachricht|message|correo|courriel|messaggio|posta|μήνυμα|email|inbox|postfach|antworten|reply|answer|répondre|rispondere|responder|απάντ",
  "de": [
   "1. Nur das Postfach öffnen und Wichtiges von Unwichtigem trennen (5 Min)",
   "2. Die dringendste Nachricht zuerst beantworten, kurz und klar",
   "3. Alles, was länger dauert, mit Datum auf eine Liste setzen",
   "4. Postfach schließen und kurz durchatmen 🎉"
  ],
  "en": [
   "1. Open only your inbox and separate what matters from what doesn't (5 min)",
   "2. Answer the most urgent message first, short and clear",
   "3. Put anything that takes longer on a list with a date",
   "4. Close the inbox and take a breath 🎉"
  ],
  "fr": [
   "1. Ouvre uniquement la boîte de réception et trie l'important de l'accessoire (5 min)",
   "2. Réponds d'abord au message le plus urgent, court et clair",
   "3. Note avec une date tout ce qui prend plus de temps",
   "4. Ferme la boîte et respire un instant 🎉"
  ],
  "it": [
   "1. Apri solo la posta e separa ciò che conta dal resto (5 min)",
   "2. Rispondi prima al messaggio più urgente, breve e chiaro",
   "3. Segna con una data tutto ciò che richiede più tempo",
   "4. Chiudi la posta e fai un bel respiro 🎉"
  ],
  "es": [
   "1. Abre solo la bandeja de entrada y separa lo importante de lo accesorio (5 min)",
   "2. Responde primero al mensaje más urgente, breve y claro",
   "3. Apunta con fecha lo que lleve más tiempo",
   "4. Cierra la bandeja y respira un momento 🎉"
  ],
  "el": [
   "1. Άνοιξε μόνο τα εισερχόμενα και ξεχώρισε τα σημαντικά από τα υπόλοιπα (5 λεπτά)",
   "2. Απάντησε πρώτα στο πιο επείγον μήνυμα, σύντομα και καθαρά",
   "3. Ό,τι θέλει περισσότερο χρόνο γράψ' το σε λίστα με ημερομηνία",
   "4. Κλείσε τα εισερχόμενα και πάρε μια ανάσα 🎉"
  ]
 },
 "call": {
  "rx": "anruf|telefon|call|phone|rufen|appel|téléphon|chiamat|telefon|llamad|llamar|τηλεφών|κλήση|kunden|client|cliente|πελάτ|anfrage|inquiry|demande|richiesta|consulta|αίτημα",
  "de": [
   "1. Das Wichtigste in zwei, drei Stichpunkten notieren, bevor du anfängst",
   "2. Name, Nummer und Unterlagen bereitlegen",
   "3. Kurz anrufen oder antworten und das Ergebnis sofort notieren",
   "4. Offene Punkte mit Datum festhalten und abhaken 🎉"
  ],
  "en": [
   "1. Jot down the key points in two or three bullet points before you start",
   "2. Have the name, number and documents ready",
   "3. Make the call or reply briefly and note the result straight away",
   "4. Write down open points with a date and tick it off 🎉"
  ],
  "fr": [
   "1. Note l'essentiel en deux ou trois points avant de commencer",
   "2. Prépare le nom, le numéro et les documents",
   "3. Appelle ou réponds brièvement et note tout de suite le résultat",
   "4. Inscris les points ouverts avec une date et coche la tâche 🎉"
  ],
  "it": [
   "1. Annota l'essenziale in due o tre punti prima di cominciare",
   "2. Tieni pronti nome, numero e documenti",
   "3. Chiama o rispondi in breve e annota subito il risultato",
   "4. Segna i punti aperti con una data e spunta il compito 🎉"
  ],
  "es": [
   "1. Anota lo esencial en dos o tres puntos antes de empezar",
   "2. Ten a mano el nombre, el número y los documentos",
   "3. Llama o responde brevemente y apunta el resultado enseguida",
   "4. Anota los puntos pendientes con fecha y marca la tarea como hecha 🎉"
  ],
  "el": [
   "1. Σημείωσε τα βασικά σε δύο-τρία σημεία πριν ξεκινήσεις",
   "2. Έχε έτοιμα όνομα, αριθμό και έγγραφα",
   "3. Κάνε το τηλεφώνημα ή απάντησε σύντομα και σημείωσε αμέσως το αποτέλεσμα",
   "4. Γράψε τα εκκρεμή με ημερομηνία και τσέκαρε την εργασία 🎉"
  ]
 },
 "write": {
  "rx": "entwurf|konzept|bericht|plan|schreib|draft|concept|report|write|rédig|concept|rapport|scriv|redact|elabor|σχέδι|σύνταξη|αναφορά|projekt|project|proyecto|progetto|έργο|präsentation|presentation|présentation|presentazione|παρουσίαση",
  "de": [
   "1. Ziel in einem Satz festhalten: Was soll am Ende da sein?",
   "2. Grobe Gliederung mit drei bis fünf Stichpunkten aufschreiben",
   "3. Ersten Rohentwurf ohne Perfektionsdruck schreiben (20 Min)",
   "4. Kurz gegenlesen, speichern und abhaken 🎉"
  ],
  "en": [
   "1. State the goal in one sentence: what should exist at the end?",
   "2. Sketch a rough outline with three to five bullet points",
   "3. Write a first rough draft with no pressure to be perfect (20 min)",
   "4. Read it through once, save it and tick it off 🎉"
  ],
  "fr": [
   "1. Formule l'objectif en une phrase : que doit-il exister à la fin ?",
   "2. Esquisse un plan avec trois à cinq points",
   "3. Écris un premier jet sans chercher la perfection (20 min)",
   "4. Relis rapidement, enregistre et coche 🎉"
  ],
  "it": [
   "1. Scrivi l'obiettivo in una frase: cosa deve esserci alla fine?",
   "2. Abbozza uno schema con tre-cinque punti",
   "3. Scrivi una prima bozza senza cercare la perfezione (20 min)",
   "4. Rileggi velocemente, salva e spunta 🎉"
  ],
  "es": [
   "1. Resume el objetivo en una frase: ¿qué debe existir al final?",
   "2. Esboza un esquema con tres a cinco puntos",
   "3. Escribe un primer borrador sin buscar la perfección (20 min)",
   "4. Releélo rápido, guárdalo y márcalo como hecho 🎉"
  ],
  "el": [
   "1. Γράψε τον στόχο σε μία πρόταση: τι πρέπει να υπάρχει στο τέλος;",
   "2. Φτιάξε ένα πρόχειρο περίγραμμα με τρία έως πέντε σημεία",
   "3. Γράψε μια πρώτη πρόχειρη εκδοχή χωρίς άγχος για τελειότητα (20 λεπτά)",
   "4. Διάβασέ το μία φορά, αποθήκευσέ το και τσέκαρέ το 🎉"
  ]
 },
 "wait": {
  "rx": "warte|feedback|rückmeldung|waiting|awaiting|attente|retour|attesa|esperando|αναμον|σχόλια|nachfassen|follow",
  "de": [
   "1. Notieren, worauf genau du wartest und seit wann",
   "2. Eine kurze, freundliche Nachfrage schreiben",
   "3. Ein Datum setzen, an dem du erneut nachsiehst",
   "4. Bis dahin loslassen und etwas anderes tun 🎉"
  ],
  "en": [
   "1. Note exactly what you're waiting for and since when",
   "2. Write a short, friendly follow-up",
   "3. Set a date to check again",
   "4. Let it go until then and do something else 🎉"
  ],
  "fr": [
   "1. Note précisément ce que tu attends et depuis quand",
   "2. Écris une relance courte et aimable",
   "3. Fixe une date pour vérifier à nouveau",
   "4. Lâche prise d'ici là et fais autre chose 🎉"
  ],
  "it": [
   "1. Annota cosa stai aspettando e da quando",
   "2. Scrivi un breve sollecito gentile",
   "3. Fissa una data per ricontrollare",
   "4. Lascia andare fino ad allora e fai altro 🎉"
  ],
  "es": [
   "1. Anota qué esperas exactamente y desde cuándo",
   "2. Escribe un recordatorio breve y amable",
   "3. Fija una fecha para volver a mirar",
   "4. Suéltalo hasta entonces y haz otra cosa 🎉"
  ],
  "el": [
   "1. Σημείωσε τι ακριβώς περιμένεις και από πότε",
   "2. Γράψε μια σύντομη, ευγενική υπενθύμιση",
   "3. Όρισε ημερομηνία για να ξανακοιτάξεις",
   "4. Άφησέ το μέχρι τότε και κάνε κάτι άλλο 🎉"
  ]
 },
 "learn": {
  "rx": "lern|studi|vokabel|lesen|übung|learn|study|read|exercise|vocab|apprend|étudi|lire|révis|impar|studia|legg|esercit|aprend|estudi|leer|μελέτ|μάθη|διάβασ|ασκήσ|prüfung|exam|examen|esame|εξέταση",
  "de": [
   "1. Nur das Material für dieses Thema bereitlegen",
   "2. Timer auf 15 Minuten stellen und nur das eine Thema lesen oder üben",
   "3. In zwei Sätzen aufschreiben, was hängen geblieben ist",
   "4. Kurze Pause machen und abhaken 🎉"
  ],
  "en": [
   "1. Lay out only the material for this topic",
   "2. Set a timer for 15 minutes and read or practise just that one topic",
   "3. Write down in two sentences what stuck",
   "4. Take a short break and tick it off 🎉"
  ],
  "fr": [
   "1. Prépare uniquement le matériel pour ce sujet",
   "2. Lance un minuteur de 15 minutes et lis ou exerce-toi sur ce seul sujet",
   "3. Écris en deux phrases ce que tu as retenu",
   "4. Fais une courte pause et coche 🎉"
  ],
  "it": [
   "1. Prepara solo il materiale per questo argomento",
   "2. Imposta un timer di 15 minuti e leggi o esercitati solo su quell'argomento",
   "3. Scrivi in due frasi cosa ti è rimasto",
   "4. Fai una breve pausa e spunta 🎉"
  ],
  "es": [
   "1. Prepara solo el material de este tema",
   "2. Pon un temporizador de 15 minutos y lee o practica solo ese tema",
   "3. Escribe en dos frases lo que se te ha quedado",
   "4. Haz una pausa corta y márcalo como hecho 🎉"
  ],
  "el": [
   "1. Ετοίμασε μόνο το υλικό για αυτό το θέμα",
   "2. Βάλε χρονόμετρο 15 λεπτών και διάβασε ή εξασκήσου μόνο σε αυτό το θέμα",
   "3. Γράψε σε δύο προτάσεις τι σου έμεινε",
   "4. Κάνε ένα μικρό διάλειμμα και τσέκαρέ το 🎉"
  ]
 }
};
function classifySmartSteps(taskName, lang) {
  const name = String(taskName || '').toLowerCase();
  for (const key of Object.keys(SMART_STEP_TEMPLATES)) {
    const tpl = SMART_STEP_TEMPLATES[key];
    if (new RegExp(tpl.rx, 'i').test(name)) return tpl[lang] || tpl.en;
  }
  return null;
}
if (typeof window !== 'undefined') { window.SMART_STEP_TEMPLATES = SMART_STEP_TEMPLATES; window.classifySmartSteps = classifySmartSteps; }
if (typeof globalThis !== 'undefined') { globalThis.SMART_STEP_TEMPLATES = SMART_STEP_TEMPLATES; globalThis.classifySmartSteps = classifySmartSteps; }

function getTaskStepsList(taskName) {
  if (!taskName) return [];
  if (state.customSteps && state.customSteps[taskName] && state.customSteps[taskName].length > 0) {
    return state.customSteps[taskName];
  }
  const deKey = (typeof getGermanStandardKey === 'function') ? getGermanStandardKey(taskName) : taskName;
  const taskDb = (typeof window !== 'undefined' && window.TASK_STEPS_DATABASE) 
    ? window.TASK_STEPS_DATABASE 
    : ((typeof TASK_STEPS_DATABASE !== 'undefined') ? TASK_STEPS_DATABASE : null);
  const matchedEntry = taskDb && (taskDb[deKey] || taskDb[taskName]);
  const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang.slice(0, 2).toLowerCase() : 'de';
  let steps = matchedEntry ? (matchedEntry[lang] || matchedEntry['de'] || matchedEntry['en'] || Object.values(matchedEntry)[0]) : null;
  if (!steps || steps.length === 0) {
    const smart = classifySmartSteps(taskName, lang);
    if (smart) return smart.slice();
    const templates = (typeof window !== 'undefined' && window.FALLBACK_STEPS) 
      ? window.FALLBACK_STEPS 
      : ((typeof FALLBACK_STEPS !== 'undefined') ? FALLBACK_STEPS : null);
    const template = templates ? (templates[lang] || templates['de'] || templates['en']) : ["1. {task} vorbereiten", "2. Den ersten Minischritt ausführen", "3. Hauptteil erledigen", "4. Fertigstellen & abhaken!"];
    steps = template.map(step => step.replace('{task}', taskName));
  }
  return steps;
}

function generateTaskSteps(specificTask) {
  let val = specificTask;
  if (!val) {
    const select = document.getElementById('helper-task-select'); val = select ? select.value : '';
  }
  if (!val) {
    const resBox = document.getElementById('helper-steps-result');
    if (resBox) resBox.innerHTML = `<p class="text-xs text-gray-400 italic text-center py-4">${tr({ de: 'Bitte wähle oben eine Aufgabe aus.', en: 'Please select a task.', es: 'Por favor, selecciona una tarea arriba.', el: 'Παρακαλώ επίλεξε μια εργασία παραπάνω.', fr: 'Merci de choisir une tâche ci-dessus.', it: "Seleziona un'attività qui sopra." })}</p>`;
    return;
  }
  if (!currentActiveTaskRef || currentActiveTaskRef.task !== val) {
    currentActiveTaskRef = { task: val };
    if (typeof window !== 'undefined') window.currentActiveTaskRef = currentActiveTaskRef;
    if (typeof globalThis !== 'undefined') globalThis.currentActiveTaskRef = currentActiveTaskRef;
  }
  const resBox = document.getElementById('helper-steps-result'); if (!resBox) return;
  
  const steps = getTaskStepsList(val);
  currentGeneratedSteps = steps; resBox.innerHTML = '';
  if (!state.completedSteps) state.completedSteps = {};
  const completedIndices = state.completedSteps[val] || [];

  const STEP_TASK_COLORS = [
    { text: 'text-[#89cff0]', hex: '#89cff0', border: 'border-[#89cff0]/30', bg: 'bg-[#89cff0]/15', hoverBorder: 'hover:border-[#89cff0]/60' }, // Cyan
    { text: 'text-[#fb923c]', hex: '#fb923c', border: 'border-[#fb923c]/30', bg: 'bg-[#fb923c]/15', hoverBorder: 'hover:border-[#fb923c]/60' }, // Orange
    { text: 'text-[#4ade80]', hex: '#4ade80', border: 'border-[#4ade80]/30', bg: 'bg-[#4ade80]/15', hoverBorder: 'hover:border-[#4ade80]/60' }, // Emerald
    { text: 'text-[#f472b6]', hex: '#f472b6', border: 'border-[#f472b6]/30', bg: 'bg-[#f472b6]/15', hoverBorder: 'hover:border-[#f472b6]/60' }, // Rose
    { text: 'text-[#60a5fa]', hex: '#60a5fa', border: 'border-[#60a5fa]/30', bg: 'bg-[#60a5fa]/15', hoverBorder: 'hover:border-[#60a5fa]/60' }, // Sky
    { text: 'text-[#c084fc]', hex: '#c084fc', border: 'border-[#c084fc]/30', bg: 'bg-[#c084fc]/15', hoverBorder: 'hover:border-[#c084fc]/60' }, // Purple
    { text: 'text-[#fbbf24]', hex: '#fbbf24', border: 'border-[#fbbf24]/30', bg: 'bg-[#fbbf24]/15', hoverBorder: 'hover:border-[#fbbf24]/60' }, // Gold
    { text: 'text-[#2dd4bf]', hex: '#2dd4bf', border: 'border-[#2dd4bf]/30', bg: 'bg-[#2dd4bf]/15', hoverBorder: 'hover:border-[#2dd4bf]/60' }, // Mint
    { text: 'text-[#a78bfa]', hex: '#a78bfa', border: 'border-[#a78bfa]/30', bg: 'bg-[#a78bfa]/15', hoverBorder: 'hover:border-[#a78bfa]/60' }  // Lavender
  ];
  
  if (steps.length === 0) {
    resBox.innerHTML = `<div class="text-center py-3 text-xs text-gray-400">Noch keine Teilschritte vorhanden. Füge unten eigene Schritte hinzu.</div>`;
  } else {
    steps.forEach((stepText, idx) => {
      const isChecked = completedIndices.includes(idx);
      const cleanedText = cleanStepText(stepText);
      const color = STEP_TASK_COLORS[idx % STEP_TASK_COLORS.length];
      
      const stepDiv = document.createElement('div');
      stepDiv.className = `group flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-all duration-200 ${isChecked ? 'bg-white/[0.02] border-[#00ff66]/20 opacity-70' : `bg-white/[0.04] border-white/10 ${color.hoverBorder}`} cursor-pointer`;
      
      const checkInput = document.createElement('input');
      checkInput.type = 'checkbox';
      checkInput.checked = isChecked;
      checkInput.className = 'w-4 h-4 rounded cursor-pointer shrink-0';
      checkInput.style.accentColor = color.hex;
      checkInput.onchange = (e) => toggleCustomStepCheck(val, idx, e);

      const badgeSpan = document.createElement('span');
      badgeSpan.className = `step-badge text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${isChecked ? 'bg-white/5 text-gray-500' : `${color.bg} ${color.text}`} shrink-0`;
      badgeSpan.textContent = String(idx + 1);

      const textSpan = document.createElement('span');
      textSpan.className = `step-text flex-1 text-xs leading-snug break-words font-medium ${isChecked ? 'line-through text-[#00ff66]/80' : color.text}`;
      textSpan.textContent = cleanedText;
      textSpan.onclick = (e) => toggleCustomStepCheck(val, idx, e);

      const delBtn = document.createElement('button');
      delBtn.setAttribute('aria-label', 'Schritt entfernen');
      delBtn.setAttribute('title', 'Schritt entfernen');
      delBtn.className = 'opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-400 rounded transition cursor-pointer shrink-0';
      delBtn.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i>';
      delBtn.onclick = (e) => deleteCustomStep(val, idx, e);

      stepDiv.appendChild(checkInput);
      stepDiv.appendChild(badgeSpan);
      stepDiv.appendChild(textSpan);
      stepDiv.appendChild(delBtn);
      resBox.appendChild(stepDiv);
    });
  }
  try {
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
      lucide.createIcons();
    }
  } catch (e) {
    console.warn('[HelperSteps] Icon rendering notice:', e);
  }
}

function addCustomStepToActiveTask() {
  const input = document.getElementById('helper-new-step-input');
  if (!input || !input.value.trim()) return;
  const newStep = input.value.trim();
  
  let targetTask = currentActiveTaskRef?.task;
  if (!targetTask) {
    const select = document.getElementById('helper-task-select'); 
    targetTask = select ? select.value : '';
  }
  if (!targetTask) {
    showToast(tr({ de: 'Bitte wähle zuerst eine Aufgabe aus!', en: 'Please select a task first!' }));
    return;
  }
  
  if (!state.customSteps) state.customSteps = {};
  if (!state.customSteps[targetTask]) {
    state.customSteps[targetTask] = [...getTaskStepsList(targetTask)];
  }
  
  state.customSteps[targetTask].push(newStep);
  input.value = '';
  saveState();
  generateTaskSteps(targetTask);
  showToast(tr({ de: 'Teilschritt hinzugefügt! 🪜', en: 'Substep added! 🪜' }));
}

function loadDefaultStepSuggestions() {
  let targetTask = currentActiveTaskRef?.task;
  if (!targetTask) {
    const select = document.getElementById('helper-task-select'); 
    targetTask = select ? select.value : '';
  }
  if (!targetTask) return;
  
  const deKey = (typeof getGermanStandardKey === 'function') ? getGermanStandardKey(targetTask) : targetTask;
  const taskDb = (typeof window !== 'undefined' && window.TASK_STEPS_DATABASE) 
    ? window.TASK_STEPS_DATABASE 
    : ((typeof TASK_STEPS_DATABASE !== 'undefined') ? TASK_STEPS_DATABASE : null);
  const dbExists = taskDb && taskDb[deKey];
  let defaultList = dbExists ? taskDb[deKey][currentLang] : null;
  if (!defaultList || defaultList.length === 0) {
    const templates = (typeof window !== 'undefined' && window.FALLBACK_STEPS) 
      ? window.FALLBACK_STEPS 
      : ((typeof FALLBACK_STEPS !== 'undefined') ? FALLBACK_STEPS : null);
    const template = templates ? (templates[currentLang] || templates['en']) : ["1. {task} vorbereiten", "2. Minischritt ausführen", "3. Hauptteil erledigen", "4. Fertigstellen"];
    defaultList = template.map(step => step.replace('{task}', targetTask));
  }
  
  if (!state.customSteps) state.customSteps = {};
  state.customSteps[targetTask] = [...defaultList];
  if (state.completedSteps) delete state.completedSteps[targetTask];
  saveState();
  generateTaskSteps(targetTask);
  showToast(tr({ de: 'Standard-Vorschläge geladen! 💡', en: 'Default suggestions loaded! 💡' }));
}

function deleteCustomStep(taskName, stepIndex, event) {
  if (event) event.stopPropagation();
  if (!state.customSteps) state.customSteps = {};
  if (!state.customSteps[taskName]) {
    state.customSteps[taskName] = [...getTaskStepsList(taskName)];
  }
  state.customSteps[taskName].splice(stepIndex, 1);
  if (state.completedSteps && state.completedSteps[taskName]) {
    state.completedSteps[taskName] = state.completedSteps[taskName].filter(i => i !== stepIndex).map(i => i > stepIndex ? i - 1 : i);
  }
  saveState();
  generateTaskSteps(taskName);
}

function toggleCustomStepCheck(targetTask, stepIndex, event) {
  if (event) event.stopPropagation();
  if (!targetTask) return;
  
  if (!state.completedSteps) state.completedSteps = {};
  if (!state.completedSteps[targetTask]) state.completedSteps[targetTask] = [];
  
  const isCompleted = state.completedSteps[targetTask].includes(stepIndex);
  if (!isCompleted) {
    state.completedSteps[targetTask].push(stepIndex);
    if (typeof playProceduralSound === 'function') playProceduralSound(3);
  } else {
    state.completedSteps[targetTask] = state.completedSteps[targetTask].filter(i => i !== stepIndex);
  }
  
  saveState();
  generateTaskSteps(targetTask);
  
  const steps = getTaskStepsList(targetTask);
  const completedCount = state.completedSteps[targetTask].length;
  if (steps.length > 0 && completedCount === steps.length) {
    setTimeout(() => {
      closeHelperModal(); 
      delete state.completedSteps[targetTask]; 
      saveState();
      
      let targetCat = currentActiveTaskRef?.category;
      let catToUse = targetCat; 
      let idxToUse = -1;
      const curItems = (typeof getCurrentWorkspaceItems === 'function') ? getCurrentWorkspaceItems() : (state?.items || {});

      function findTaskIndexInList(list, name) {
        if (!Array.isArray(list)) return -1;
        return list.findIndex(item => {
          const text = (typeof item === 'object' && item) ? (item.task || item.title || item.name || item.text) : item;
          return text === name;
        });
      }

      if (catToUse && curItems?.[catToUse]) {
        idxToUse = findTaskIndexInList(curItems[catToUse], targetTask);
      }
      if (idxToUse === -1 && curItems) {
        for (const cat of Object.keys(curItems)) {
          const idx = findTaskIndexInList(curItems[cat], targetTask);
          if (idx !== -1) { catToUse = cat; idxToUse = idx; break; }
        }
      }
      if (idxToUse === -1 && state?.items) {
        for (const cat of ['daily', 'weekly', 'todo', 'occasionally', 'termine']) {
          const idx = findTaskIndexInList(state.items[cat], targetTask);
          if (idx !== -1) { catToUse = cat; idxToUse = idx; break; }
        }
      }

      if (catToUse && idxToUse !== -1) {
        handleCompleteTask(catToUse, idxToUse);
      } else {
        if (typeof playProceduralSound === 'function') playProceduralSound(3); 
        if (typeof triggerConfetti === 'function') triggerConfetti();
        if (typeof showPraise === 'function') showPraise();
        showToast(tr({
          de: `🎉 Alle Schritte gelöst! "${targetTask}" ist erledigt!`,
          en: `🎉 All steps completed! "${targetTask}" is done!`
        }));
      }
    }, 400);
  }
}

function startZenFromStepsModal() {
  let targetTask = currentActiveTaskRef?.task;
  if (!targetTask) {
    const select = document.getElementById('helper-task-select'); 
    targetTask = select ? select.value : '';
  }
  closeHelperModal();
  if (targetTask && typeof startZenWithTask === 'function') {
    startZenWithTask(targetTask);
  } else if (typeof toggleZenMode === 'function') {
    toggleZenMode();
  }
}

function triggerDopamineKick() {
  const dopamineTasksObj = (typeof DOPAMINE_TASKS !== 'undefined') ? DOPAMINE_TASKS : null;
  const tips = dopamineTasksObj ? (dopamineTasksObj[currentLang] || dopamineTasksObj['en']) : ["Do 5 jumping jacks."];
  const randomTask = tips[Math.floor(Math.random() * tips.length)];
  currentDopamineTask = randomTask;
  
  const boxEl = document.getElementById('dopamine-task-box');
  if (boxEl) {
    const doneBtnLabel = safeTranslate('dopamine_kick_done');
    const rerollLabel = safeTranslate('dopamine_kick_other');
    
    boxEl.innerHTML = `
      <span id="dopamine-task-text" class="font-bold text-pink-300 text-sm animate-pulse">${randomTask}</span>
      <div class="flex items-center gap-2 w-full mt-2 justify-center">
        <button onclick="completeDopamineKick()" class="px-4 py-1.5 bg-pink-500 hover:bg-pink-400 text-white rounded-lg text-xs font-bold transition cursor-pointer font-sans shadow-md">
          ${doneBtnLabel}
        </button>
        <button onclick="triggerDopamineKick()" class="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 rounded-lg text-[10px] font-semibold transition cursor-pointer font-sans">
          ${rerollLabel}
        </button>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function completeDopamineKick() {
  if (!currentDopamineTask) return;
  saveHistory();
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const todayStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const logText = `${safeTranslate('dopamine_kick_success_log')} ${currentDopamineTask}`;
    
  const boostEntry = { task: logText, origin: 'boost', date: todayStr, time: timeStr };
  state.done.push(boostEntry);
  if (typeof logCompletion === 'function') logCompletion(boostEntry);
  saveState();
  if (typeof playProceduralSound === 'function') playProceduralSound(3);
  if (typeof triggerConfetti === 'function') triggerConfetti();
  if (typeof showPraise === 'function') showPraise();
  resetDopamineBox();
  if (typeof updateReportPanel === 'function') updateReportPanel();
  showToast(safeTranslate('dopamine_kick_completed_toast'));
}

function resetDopamineBox() {
  currentDopamineTask = null;
  const boxEl = document.getElementById('dopamine-task-box');
  if (boxEl) {
    const title = safeTranslate('dopamine_kick_title');
    const btnLabel = safeTranslate('dopamine_kick_start');
    boxEl.innerHTML = `
      <span id="dopamine-task-text" class="font-bold">${title}</span>
      <div class="flex items-center gap-2 w-full mt-1 justify-center">
        <button onclick="triggerDopamineKick()" class="px-3 py-1.5 bg-pink-500/25 hover:bg-pink-500/40 border border-pink-500/40 text-pink-100 rounded-lg text-[10px] font-bold transition cursor-pointer font-sans">
          ${btnLabel}
        </button>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function openWhatNowModal() {
  const fn = (typeof window !== 'undefined' && window.openHelperModal) || (typeof openHelperModal === 'function' ? openHelperModal : null);
  if (fn) {
    fn('pick');
  } else {
    const modal = document.getElementById('helper-pick-modal');
    if (modal) modal.classList.remove('hidden');
  }
}

if (typeof window !== 'undefined') {
  if (typeof openHelperModal !== 'undefined') window.openHelperModal = openHelperModal;
  if (typeof openWhatNowModal !== 'undefined') window.openWhatNowModal = openWhatNowModal;
  if (typeof closeHelperModal !== 'undefined') window.closeHelperModal = closeHelperModal;
  if (typeof openTaskStepsModal !== 'undefined') window.openTaskStepsModal = openTaskStepsModal;
  if (typeof speakText !== 'undefined') window.speakText = speakText;
  if (typeof stopSpeaking !== 'undefined') window.stopSpeaking = stopSpeaking;
  if (typeof cleanStepText !== 'undefined') window.cleanStepText = cleanStepText;
  if (typeof pickRandomTask !== 'undefined') window.pickRandomTask = pickRandomTask;
  if (typeof generateTaskSteps !== 'undefined') window.generateTaskSteps = generateTaskSteps;
  if (typeof saveStepsToTasks !== 'undefined') window.saveStepsToTasks = saveStepsToTasks;
  if (typeof triggerDopamineKick !== 'undefined') window.triggerDopamineKick = triggerDopamineKick;
  if (typeof completeDopamineKick !== 'undefined') window.completeDopamineKick = completeDopamineKick;
  if (typeof resetDopamineBox !== 'undefined') window.resetDopamineBox = resetDopamineBox;
  if (typeof setWhatNowEnergyLevel !== 'undefined') window.setWhatNowEnergyLevel = setWhatNowEnergyLevel;
  if (typeof startZenWithTask !== 'undefined') window.startZenWithTask = startZenWithTask;
  if (typeof start2MinKickstart !== 'undefined') window.start2MinKickstart = start2MinKickstart;
  if (typeof completeWhatNowTask !== 'undefined') window.completeWhatNowTask = completeWhatNowTask;
  if (typeof launchBrainDumpAsFocus !== 'undefined') window.launchBrainDumpAsFocus = launchBrainDumpAsFocus;
  if (typeof saveBrainDumpAsTask !== 'undefined') window.saveBrainDumpAsTask = saveBrainDumpAsTask;
  if (typeof suggestBoostActivity !== 'undefined') window.suggestBoostActivity = suggestBoostActivity;
  if (typeof addCustomStepToActiveTask !== 'undefined') window.addCustomStepToActiveTask = addCustomStepToActiveTask;
  if (typeof loadDefaultStepSuggestions !== 'undefined') window.loadDefaultStepSuggestions = loadDefaultStepSuggestions;
  if (typeof deleteCustomStep !== 'undefined') window.deleteCustomStep = deleteCustomStep;
  if (typeof toggleCustomStepCheck !== 'undefined') window.toggleCustomStepCheck = toggleCustomStepCheck;
  if (typeof startZenFromStepsModal !== 'undefined') window.startZenFromStepsModal = startZenFromStepsModal;
  if (typeof getTaskStepsList !== 'undefined') window.getTaskStepsList = getTaskStepsList;
}

if (typeof globalThis !== 'undefined') {
  if (typeof openHelperModal !== 'undefined') globalThis.openHelperModal = openHelperModal;
  if (typeof openWhatNowModal !== 'undefined') globalThis.openWhatNowModal = openWhatNowModal;
  if (typeof closeHelperModal !== 'undefined') globalThis.closeHelperModal = closeHelperModal;
  if (typeof openTaskStepsModal !== 'undefined') globalThis.openTaskStepsModal = openTaskStepsModal;
  if (typeof speakText !== 'undefined') globalThis.speakText = speakText;
  if (typeof stopSpeaking !== 'undefined') globalThis.stopSpeaking = stopSpeaking;
  if (typeof cleanStepText !== 'undefined') globalThis.cleanStepText = cleanStepText;
  if (typeof pickRandomTask !== 'undefined') globalThis.pickRandomTask = pickRandomTask;
  if (typeof generateTaskSteps !== 'undefined') globalThis.generateTaskSteps = generateTaskSteps;
  if (typeof saveStepsToTasks !== 'undefined') globalThis.saveStepsToTasks = saveStepsToTasks;
  if (typeof triggerDopamineKick !== 'undefined') globalThis.triggerDopamineKick = triggerDopamineKick;
  if (typeof completeDopamineKick !== 'undefined') globalThis.completeDopamineKick = completeDopamineKick;
  if (typeof resetDopamineBox !== 'undefined') globalThis.resetDopamineBox = resetDopamineBox;
  if (typeof setWhatNowEnergyLevel !== 'undefined') globalThis.setWhatNowEnergyLevel = setWhatNowEnergyLevel;
  if (typeof startZenWithTask !== 'undefined') globalThis.startZenWithTask = startZenWithTask;
  if (typeof start2MinKickstart !== 'undefined') globalThis.start2MinKickstart = start2MinKickstart;
  if (typeof completeWhatNowTask !== 'undefined') globalThis.completeWhatNowTask = completeWhatNowTask;
  if (typeof launchBrainDumpAsFocus !== 'undefined') globalThis.launchBrainDumpAsFocus = launchBrainDumpAsFocus;
  if (typeof saveBrainDumpAsTask !== 'undefined') globalThis.saveBrainDumpAsTask = saveBrainDumpAsTask;
  if (typeof suggestBoostActivity !== 'undefined') globalThis.suggestBoostActivity = suggestBoostActivity;
  if (typeof addCustomStepToActiveTask !== 'undefined') globalThis.addCustomStepToActiveTask = addCustomStepToActiveTask;
  if (typeof loadDefaultStepSuggestions !== 'undefined') globalThis.loadDefaultStepSuggestions = loadDefaultStepSuggestions;
  if (typeof deleteCustomStep !== 'undefined') globalThis.deleteCustomStep = deleteCustomStep;
  if (typeof toggleCustomStepCheck !== 'undefined') globalThis.toggleCustomStepCheck = toggleCustomStepCheck;
  if (typeof startZenFromStepsModal !== 'undefined') globalThis.startZenFromStepsModal = startZenFromStepsModal;
  if (typeof getTaskStepsList !== 'undefined') globalThis.getTaskStepsList = getTaskStepsList;
}
