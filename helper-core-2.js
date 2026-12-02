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
  "rx": "aufräum|tidy|rangement|ranger|riordin|recoger|ordenar|τακτοποίηση|ordnen|καθάρισ|καθαρισμ|σκούπ|σφουγγάρ|σιδέρωμα|πλύσιμο|πλυντήριο|μάζεμα|συγύρισ|νοικοκυρ|pulire|pulizi|lavare|stirare|limpiar|lavar|planchar|nettoyer|laver|repasser|putzen|waschen|bügeln|staubsaug|clean|laundry|vacuum|iron",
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
  "rx": "lern|studi|vokabel|lesen|übung|learn|study|read|exercise|vocab|apprend|étudi|lire|révis|impar|studia|legg|esercit|aprend|estudi|leer|μελέτ|μάθη|διάβασ|ασκήσ|prüfung|exam|examen|esame|εξέταση|μάθημα|μαθαίν|κιθάρα|εξάσκηση|διάβασμα|εξετάσεις|μελέτη|γλώσσα|lezione|imparare|esercit|esame|lección|aprender|practicar|examen|leçon|apprendre|exercice|examen|lernen|üben|unterricht|prüfung|lesson|practice|exam",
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
 },
 "appointment": {
   "rx": "termin|arzt|ärztin|zahnarzt|doktor|appointment|doctor|dentist|booking|rendez|médecin|dentiste|appuntamento|medico|dentista|cita|médico|ραντεβ|γιατρ|οδοντ|εξέταση ιατρ",
   "de": [
     "1. Klären: Wofür genau brauchst du den Termin? (ein Satz)",
     "2. Versichertenkarte, Unterlagen und Wunschzeiten bereitlegen",
     "3. Anrufen oder online buchen und den Termin direkt in den Kalender eintragen",
     "4. Zettel oder Fragen für den Termin notieren und abhaken 🎉"
   ],
   "en": [
     "1. Clarify in one sentence what exactly you need the appointment for",
     "2. Put your insurance card, documents and preferred times ready",
     "3. Call or book online and enter the appointment in your calendar right away",
     "4. Note down questions for the appointment and tick it off 🎉"
   ],
   "fr": [
     "1. Précise en une phrase pourquoi tu as besoin de ce rendez-vous",
     "2. Prépare ta carte vitale, tes documents et tes créneaux souhaités",
     "3. Appelle ou réserve en ligne et note tout de suite le rendez-vous dans ton agenda",
     "4. Note tes questions pour le rendez-vous et coche 🎉"
   ],
   "it": [
     "1. Chiarisci in una frase per cosa ti serve l'appuntamento",
     "2. Tieni pronti tessera sanitaria, documenti e orari che preferisci",
     "3. Chiama o prenota online e segna subito l'appuntamento in calendario",
     "4. Annota le domande per l'appuntamento e spunta 🎉"
   ],
   "es": [
     "1. Aclara en una frase para qué necesitas la cita",
     "2. Ten a mano la tarjeta sanitaria, los documentos y tus horarios preferidos",
     "3. Llama o reserva en línea y apunta la cita enseguida en el calendario",
     "4. Anota las preguntas para la cita y márcala como hecha 🎉"
   ],
   "el": [
     "1. Ξεκαθάρισε σε μία πρόταση για ποιο λόγο χρειάζεσαι το ραντεβού",
     "2. Έχε έτοιμα την κάρτα υγείας (ΑΜΚΑ), τα έγγραφα και τις ώρες που σε βολεύουν",
     "3. Κάλεσε ή κλείσε online και γράψε αμέσως το ραντεβού στο ημερολόγιό σου",
     "4. Σημείωσε τις ερωτήσεις που θες να κάνεις και τσέκαρέ το 🎉"
   ]
 },
 "buy": {
   "rx": "kaufen|einkauf|besorg|bestell|geschenk|\\bbuy\\b|purchase|\\border\\b|gift|\\bshop\\b|acheter|commande|cadeau|courses|comprare|acquist|ordin|regalo|comprar|pedir|regalo|compra|αγορ|παραγγελ|δώρο|ψώνια|προμήθει",
   "de": [
     "1. Aufschreiben, was genau du brauchst (und was es höchstens kosten darf)",
     "2. Zwei bis drei Möglichkeiten vergleichen: Preis, Bewertung, Lieferzeit",
     "3. Entscheiden, kaufen oder bestellen und die Bestätigung aufheben",
     "4. Termin für Lieferung oder Abholung notieren und abhaken 🎉"
   ],
   "en": [
     "1. Write down exactly what you need and your maximum budget",
     "2. Compare two or three options: price, reviews, delivery time",
     "3. Decide, buy or order, and keep the confirmation",
     "4. Note the delivery or pickup date and tick it off 🎉"
   ],
   "fr": [
     "1. Note précisément ce dont tu as besoin et ton budget maximum",
     "2. Compare deux ou trois options : prix, avis, délai de livraison",
     "3. Décide, achète ou commande et garde la confirmation",
     "4. Note la date de livraison ou de retrait et coche 🎉"
   ],
   "it": [
     "1. Scrivi cosa ti serve esattamente e il budget massimo",
     "2. Confronta due o tre opzioni: prezzo, recensioni, tempi di consegna",
     "3. Decidi, compra o ordina e conserva la conferma",
     "4. Segna la data di consegna o ritiro e spunta 🎉"
   ],
   "es": [
     "1. Anota qué necesitas exactamente y tu presupuesto máximo",
     "2. Compara dos o tres opciones: precio, opiniones y plazo de entrega",
     "3. Decide, compra o pide y guarda la confirmación",
     "4. Apunta la fecha de entrega o recogida y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Γράψε τι ακριβώς χρειάζεσαι και πόσα το πολύ θες να ξοδέψεις",
     "2. Σύγκρινε δύο ή τρεις επιλογές: τιμή, κριτικές, χρόνο παράδοσης",
     "3. Αποφάσισε, αγόρασε ή παράγγειλε και κράτα την επιβεβαίωση",
     "4. Σημείωσε την ημερομηνία παράδοσης ή παραλαβής και τσέκαρέ το 🎉"
   ]
 },
 "paperwork": {
   "rx": "dichiarazion|redditi|imposte|declaración|déclaration|steuer|antrag|formular|versicherung|behörde|amt|kündig|vertrag|bescheid|anmeld|\\btax\\b|\\bform\\b|application|insurance|contract|cancel|impôt|formulaire|assurance|contrat|résili|demande|tasse|modulo|assicurazione|contratto|disdett|domanda|impuesto|formulario|seguro|contrato|cancelar|solicitud|φορολογ|δήλωση|αίτηση|έντυπο|ασφάλι|σύμβαση|διαγραφή|δημόσιο|εφορία",
   "de": [
     "1. Alle nötigen Unterlagen und Zugangsdaten an einen Platz legen",
     "2. Erst nur lesen: Was wird verlangt, und bis wann? Frist notieren",
     "3. Ausfüllen oder schreiben, Fehlendes auf einem Zettel sammeln",
     "4. Abschicken oder abgeben, Beleg speichern und abhaken 🎉"
   ],
   "en": [
     "1. Gather all required documents and logins in one place",
     "2. Read first only: what is required and by when? Note the deadline",
     "3. Fill it in or write it, collect anything missing on a note",
     "4. Send or hand it in, save the receipt and tick it off 🎉"
   ],
   "fr": [
     "1. Rassemble tous les documents et identifiants nécessaires au même endroit",
     "2. Lis d'abord seulement : qu'est-ce qui est demandé et pour quand ? Note la date limite",
     "3. Remplis ou rédige, note ce qui manque sur un papier",
     "4. Envoie ou dépose, garde le justificatif et coche 🎉"
   ],
   "it": [
     "1. Metti insieme in un posto tutti i documenti e le credenziali necessari",
     "2. Prima leggi soltanto: cosa viene richiesto e entro quando? Segna la scadenza",
     "3. Compila o scrivi, annota ciò che manca su un foglio",
     "4. Invia o consegna, salva la ricevuta e spunta 🎉"
   ],
   "es": [
     "1. Reúne en un sitio todos los documentos y accesos necesarios",
     "2. Primero solo lee: ¿qué piden y para cuándo? Apunta el plazo",
     "3. Rellénalo o redáctalo y anota en un papel lo que falte",
     "4. Envíalo o entrégalo, guarda el justificante y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Μάζεψε σε ένα μέρος όλα τα απαραίτητα έγγραφα και τους κωδικούς πρόσβασης",
     "2. Πρώτα μόνο διάβασε: τι ζητείται και μέχρι πότε; Σημείωσε την προθεσμία",
     "3. Συμπλήρωσέ το ή γράψ' το και κράτα σε ένα χαρτάκι ό,τι λείπει",
     "4. Υπέβαλέ το ή παράδωσέ το, αποθήκευσε την απόδειξη και τσέκαρέ το 🎉"
   ]
 },
 "money": {
   "rx": "überweis|bezahl|rechnung|konto|bank|miete|geld|\\bpay\\b|\\bbill\\b|invoice|\\baccount\\b|transfer|\\brent\\b|payer|facture|virement|loyer|argent|pagare|fattura|bonifico|affitto|conto|pagar|factura|transferencia|alquiler|dinero|πλήρωμ|πληρώσ|λογαριασμός|τράπεζα|μεταφορά χρημάτων|ενοίκι|τιμολόγιο",
   "de": [
     "1. Rechnung oder Zahlungsaufforderung öffnen: Betrag, Empfänger, Frist prüfen",
     "2. Zugang zum Online-Banking öffnen",
     "3. Überweisung eintragen und vor dem Absenden die IBAN einmal kontrollieren",
     "4. Beleg speichern, Rechnung als bezahlt markieren und abhaken 🎉"
   ],
   "en": [
     "1. Open the bill or payment request: check amount, recipient and due date",
     "2. Open your online banking",
     "3. Enter the transfer and double-check the IBAN before sending",
     "4. Save the receipt, mark the bill as paid and tick it off 🎉"
   ],
   "fr": [
     "1. Ouvre la facture ou la demande de paiement : vérifie montant, destinataire, échéance",
     "2. Ouvre ta banque en ligne",
     "3. Saisis le virement et revérifie l'IBAN avant d'envoyer",
     "4. Enregistre le justificatif, marque la facture comme payée et coche 🎉"
   ],
   "it": [
     "1. Apri la fattura o la richiesta di pagamento: controlla importo, destinatario e scadenza",
     "2. Apri il tuo home banking",
     "3. Inserisci il bonifico e ricontrolla l'IBAN prima di inviare",
     "4. Salva la ricevuta, segna la fattura come pagata e spunta 🎉"
   ],
   "es": [
     "1. Abre la factura o la solicitud de pago: revisa importe, destinatario y fecha límite",
     "2. Abre tu banca en línea",
     "3. Introduce la transferencia y comprueba el IBAN otra vez antes de enviar",
     "4. Guarda el justificante, marca la factura como pagada y tíchala 🎉"
   ],
   "el": [
     "1. Άνοιξε τον λογαριασμό ή το αίτημα πληρωμής: έλεγξε ποσό, δικαιούχο και προθεσμία",
     "2. Άνοιξε το e-banking",
     "3. Συμπλήρωσε τη μεταφορά και έλεγξε άλλη μία φορά τον IBAN πριν την αποστολή",
     "4. Αποθήκευσε την απόδειξη, σημείωσε τον λογαριασμό ως πληρωμένο και τσέκαρέ το 🎉"
   ]
 },
 "cook": {
   "rx": "koch|backen|essen vorbereit|mittagessen|abendessen|frühstück|rezept|cook|bake|meal|lunch|dinner|breakfast|recipe|cuisin|cuire|repas|déjeuner|dîner|recette|cucin|prepar.*cena|pranzo|colazione|ricetta|cocin|comida|cena|desayuno|receta|μαγείρ|φαγητό|γεύμα|μεσημεριανό|βραδινό|πρωινό|συνταγή|ψήσιμο",
   "de": [
     "1. Entscheiden, was es gibt, und kurz prüfen, was im Haus ist",
     "2. Zutaten und Geschirr bereitlegen, alles Nötige abwiegen oder schneiden",
     "3. Kochen oder backen und dabei einen Timer stellen",
     "4. Anrichten, essen und die Küche kurz aufräumen 🎉"
   ],
   "en": [
     "1. Decide what to cook and quickly check what you already have",
     "2. Put out the ingredients and cookware, measure or chop what you need",
     "3. Cook or bake and set a timer while you do",
     "4. Serve, eat and tidy the kitchen briefly 🎉"
   ],
   "fr": [
     "1. Décide ce que tu cuisines et vérifie vite ce que tu as déjà",
     "2. Prépare les ingrédients et la vaisselle, pèse ou coupe ce qu'il faut",
     "3. Cuisine ou fais cuire en réglant un minuteur",
     "4. Sers, mange et range rapidement la cuisine 🎉"
   ],
   "it": [
     "1. Decidi cosa cucinare e controlla in fretta cosa hai già in casa",
     "2. Prepara ingredienti e utensili, pesa o taglia ciò che serve",
     "3. Cuoci o inforna e imposta un timer",
     "4. Impiatta, mangia e riordina un attimo la cucina 🎉"
   ],
   "es": [
     "1. Decide qué vas a cocinar y mira rápido lo que ya tienes en casa",
     "2. Prepara los ingredientes y los utensilios, pesa o corta lo necesario",
     "3. Cocina u hornea y pon un temporizador",
     "4. Sirve, come y recoge un poco la cocina 🎉"
   ],
   "el": [
     "1. Αποφάσισε τι θα μαγειρέψεις και τσέκαρε γρήγορα τι έχεις ήδη στο σπίτι",
     "2. Ετοίμασε τα υλικά και τα σκεύη, ζύγισε ή κόψε ό,τι χρειάζεται",
     "3. Μαγείρεψε ή ψήσε και βάλε χρονόμετρο",
     "4. Σέρβιρε, φάε και μάζεψε λίγο την κουζίνα 🎉"
   ]
 },
 "travel": {
   "rx": "reise|urlaub|koffer|packen|flug|zug|ticket|hotel|trip|travel|vacation|pack|flight|train|booking|voyage|vacances|valise|vol|billet|viaggio|vacanza|valigia|volo|viaje|vacaciones|maleta|vuelo|billete|ταξίδι|διακοπές|βαλίτσα|πτήση|εισιτήριο|ξενοδοχείο",
   "de": [
     "1. Datum, Ziel und Budget in einem Satz festhalten",
     "2. Die wichtigsten Dinge buchen: Fahrt oder Flug, Unterkunft",
     "3. Eine Packliste schreiben: Dokumente, Medikamente, Kleidung, Ladegeräte",
     "4. Buchungen und Tickets an einem Ort speichern und abhaken 🎉"
   ],
   "en": [
     "1. Note the date, destination and budget in one sentence",
     "2. Book the key things: transport and accommodation",
     "3. Write a packing list: documents, medication, clothes, chargers",
     "4. Save bookings and tickets in one place and tick it off 🎉"
   ],
   "fr": [
     "1. Note la date, la destination et le budget en une phrase",
     "2. Réserve l'essentiel : transport et hébergement",
     "3. Écris une liste de bagages : documents, médicaments, vêtements, chargeurs",
     "4. Garde réservations et billets au même endroit et coche 🎉"
   ],
   "it": [
     "1. Scrivi data, destinazione e budget in una frase",
     "2. Prenota l'essenziale: viaggio e alloggio",
     "3. Scrivi una lista dei bagagli: documenti, medicine, vestiti, caricabatterie",
     "4. Salva prenotazioni e biglietti in un unico posto e spunta 🎉"
   ],
   "es": [
     "1. Anota fecha, destino y presupuesto en una frase",
     "2. Reserva lo esencial: transporte y alojamiento",
     "3. Haz una lista del equipaje: documentos, medicamentos, ropa, cargadores",
     "4. Guarda reservas y billetes en un solo sitio y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Γράψε ημερομηνία, προορισμό και budget σε μία πρόταση",
     "2. Κλείσε τα βασικά: μετακίνηση και διαμονή",
     "3. Φτιάξε λίστα για τη βαλίτσα: έγγραφα, φάρμακα, ρούχα, φορτιστές",
     "4. Αποθήκευσε κρατήσεις και εισιτήρια σε ένα μέρος και τσέκαρέ το 🎉"
   ]
 },
 "repair": {
   "rx": "reparier|kaputt|defekt|fahrrad|\\bauto\\b|tüv|reifen|glühbirne|wasserhahn|repair|\\bfix\\b|broken|\\bbike\\b|bicycle|\\bcar\\b|tire|bulb|\\btap\\b|réparer|cassé|vélo|voiture|pneu|ampoule|robinet|riparare|rotto|bici|\\bauto\\b|gomma|lampadina|rubinetto|reparar|roto|bici|coche|neumático|bombilla|grifo|επισκευ|χαλασμένο|ποδήλατο|αυτοκίνητο|λάστιχο|λάμπα|βρύση|φτιάξ",
   "de": [
     "1. Genau hinschauen: Was ist kaputt, und seit wann? Ein Foto machen",
     "2. Prüfen, ob du es selbst machen kannst, sonst Hilfe oder Werkstatt suchen",
     "3. Werkzeug und Ersatzteil bereitlegen und es in Ruhe angehen",
     "4. Testen, aufräumen und abhaken 🎉"
   ],
   "en": [
     "1. Look closely: what is broken and since when? Take a photo",
     "2. Check whether you can do it yourself, otherwise find help or a repair shop",
     "3. Put the tools and spare part ready and take it calmly",
     "4. Test it, tidy up and tick it off 🎉"
   ],
   "fr": [
     "1. Regarde bien : qu'est-ce qui est cassé et depuis quand ? Prends une photo",
     "2. Vois si tu peux le faire toi-même, sinon cherche de l'aide ou un garage",
     "3. Prépare l'outil et la pièce de rechange et vas-y tranquillement",
     "4. Teste, range et coche 🎉"
   ],
   "it": [
     "1. Osserva bene: cosa è rotto e da quando? Fai una foto",
     "2. Valuta se puoi farlo da solo, altrimenti cerca aiuto o un'officina",
     "3. Prepara attrezzi e ricambio e procedi con calma",
     "4. Prova, riordina e spunta 🎉"
   ],
   "es": [
     "1. Mira bien: ¿qué está roto y desde cuándo? Haz una foto",
     "2. Comprueba si puedes arreglarlo tú; si no, busca ayuda o un taller",
     "3. Prepara la herramienta y el repuesto y hazlo con calma",
     "4. Pruébalo, recoge y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Κοίτα καλά: τι έχει χαλάσει και από πότε; Τράβηξε μια φωτογραφία",
     "2. Δες αν μπορείς να το φτιάξεις μόνος σου, αλλιώς βρες βοήθεια ή συνεργείο",
     "3. Ετοίμασε το εργαλείο και το ανταλλακτικό και πιάσε το με την ησυχία σου",
     "4. Δοκίμασε το, μάζεψε και τσέκαρέ το 🎉"
   ]
 },
 "health": {
   "rx": "medikament|tablette|vitamin|sport|training|workout|spazier|joggen|dehn|schlaf|meditier|medication|medicine|\\bpill\\b|exercise|\\bwalk\\b|\\brun\\b|stretch|sleep|meditat|médicament|comprimé|entraînement|marche|course|étirement|sommeil|méditer|farmaco|pillola|allenamento|passeggiata|corsa|stretching|sonno|meditare|medicamento|pastilla|entrenamiento|paseo|correr|estiramiento|sueño|meditar|φάρμακο|χάπι|βιταμίν|γυμναστική|προπόνηση|περίπατος|τρέξιμο|διατάσεις|ύπνος|διαλογισμός",
   "de": [
     "1. Ort und Zeit festlegen und alles Nötige griffbereit hinlegen",
     "2. Nur die ersten zwei Minuten machen, mehr musst du nicht",
     "3. Danach nach Gefühl weitermachen, es muss nicht perfekt sein",
     "4. Kurz notieren, wie es dir geht, und abhaken 🎉"
   ],
   "en": [
     "1. Decide where and when, and put everything you need within reach",
     "2. Do just the first two minutes, you don't have to do more",
     "3. Then continue as it feels right, it doesn't have to be perfect",
     "4. Briefly note how you feel and tick it off 🎉"
   ],
   "fr": [
     "1. Décide où et quand, et mets tout ce qu'il te faut à portée de main",
     "2. Fais seulement les deux premières minutes, tu n'es pas obligé d'en faire plus",
     "3. Continue ensuite selon ton ressenti, ça n'a pas à être parfait",
     "4. Note brièvement comment tu te sens et coche 🎉"
   ],
   "it": [
     "1. Decidi dove e quando e metti a portata di mano tutto ciò che ti serve",
     "2. Fai solo i primi due minuti, non devi fare di più",
     "3. Poi continua come ti senti, non deve essere perfetto",
     "4. Annota brevemente come stai e spunta 🎉"
   ],
   "es": [
     "1. Decide dónde y cuándo y deja a mano todo lo que necesites",
     "2. Haz solo los dos primeros minutos, no tienes que hacer más",
     "3. Después sigue según cómo te sientas, no tiene que ser perfecto",
     "4. Anota brevemente cómo te sientes y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Αποφάσισε πού και πότε και βάλε κοντά σου ό,τι χρειάζεσαι",
     "2. Κάνε μόνο τα πρώτα δύο λεπτά, δεν χρειάζεται περισσότερο",
     "3. Μετά συνέχισε όπως νιώθεις, δεν χρειάζεται να είναι τέλειο",
     "4. Σημείωσε σύντομα πώς νιώθεις και τσέκαρέ το 🎉"
   ]
 },
 "care": {
   "rx": "pflanzen|blumen|gießen|haustier|hund|katze|füttern|gassi|plant|flower|\\bwater\\b|\\bpet\\b|\\bdog\\b|\\bcat\\b|feed|walk the|plante|fleur|arroser|animal|chien|chat|nourrir|promener|pianta|fiori|annaffiare|animale|cane|gatto|nutrire|planta|flor|regar|mascota|perro|gato|alimentar|φυτά|λουλούδια|πότισμα|κατοικίδιο|σκύλος|γάτα|ταΐσ|βόλτα με",
   "de": [
     "1. Alles Nötige griffbereit holen (Wasser, Futter, Leine oder Gießkanne)",
     "2. Zuerst das Wichtigste erledigen, den Rest danach",
     "3. Kurz nachschauen: Sieht alles gut aus? Etwas Auffälliges notieren",
     "4. Utensilien wegräumen und abhaken 🎉"
   ],
   "en": [
     "1. Get everything you need within reach (water, food, leash or watering can)",
     "2. Do the most important thing first, the rest afterwards",
     "3. Take a quick look: does everything look good? Note anything unusual",
     "4. Put the supplies away and tick it off 🎉"
   ],
   "fr": [
     "1. Prends à portée de main tout ce qu'il te faut (eau, nourriture, laisse ou arrosoir)",
     "2. Fais d'abord le plus important, le reste ensuite",
     "3. Jette un œil : tout a l'air en forme ? Note ce qui sort de l'ordinaire",
     "4. Range le matériel et coche 🎉"
   ],
   "it": [
     "1. Prendi tutto ciò che serve (acqua, cibo, guinzaglio o annaffiatoio)",
     "2. Fai prima la cosa più importante, il resto dopo",
     "3. Dai un'occhiata: tutto a posto? Annota ciò che sembra strano",
     "4. Rimetti a posto il materiale e spunta 🎉"
   ],
   "es": [
     "1. Coge todo lo que necesites (agua, comida, correa o regadera)",
     "2. Haz primero lo más importante y el resto después",
     "3. Echa un vistazo: ¿todo está bien? Anota lo que te llame la atención",
     "4. Guarda el material y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Πάρε κοντά σου ό,τι χρειάζεσαι (νερό, τροφή, λουρί ή ποτιστήρι)",
     "2. Κάνε πρώτα το πιο σημαντικό, τα υπόλοιπα μετά",
     "3. Ρίξε μια ματιά: όλα καλά; Σημείωσε ό,τι σου φανεί περίεργο",
     "4. Μάζεψε τα πράγματα και τσέκαρέ το 🎉"
   ]
 },
 "message": {
   "rx": "nachricht|schreiben an|glückwunsch|karte|gratulier|danke sagen|entschuldig|einladung|message|congratulat|card|thank|apolog|invitation|text him|text her|message|félicit|carte|merci|excus|invitation|messaggio|auguri|biglietto|ringrazi|scus|invito|mensaje|felicit|tarjeta|agradec|disculp|invitación|μήνυμα|ευχές|κάρτα|ευχαριστ|συγγνώμη|πρόσκληση",
   "de": [
     "1. Überlegen: Was ist die eine Sache, die ankommen soll?",
     "2. Den ersten Satz schreiben, ohne ihn zu perfektionieren",
     "3. Ein- bis dreimal kurz lesen, dann abschicken oder abgeben",
     "4. Falls Antwort nötig: Erinnerung für später setzen und abhaken 🎉"
   ],
   "en": [
     "1. Think: what is the one thing that should get across?",
     "2. Write the first sentence without perfecting it",
     "3. Read it through once or twice, then send or hand it over",
     "4. If a reply is needed: set a reminder for later and tick it off 🎉"
   ],
   "fr": [
     "1. Réfléchis : quelle est l'unique chose qui doit passer ?",
     "2. Écris la première phrase sans chercher la perfection",
     "3. Relis-la une ou deux fois, puis envoie ou remets-la",
     "4. Si une réponse est attendue : mets un rappel pour plus tard et coche 🎉"
   ],
   "it": [
     "1. Pensa: qual è l'unica cosa che deve arrivare?",
     "2. Scrivi la prima frase senza volerla perfetta",
     "3. Rileggi una o due volte, poi invia o consegna",
     "4. Se serve una risposta: imposta un promemoria e spunta 🎉"
   ],
   "es": [
     "1. Piensa: ¿cuál es lo único que debe llegar?",
     "2. Escribe la primera frase sin buscar la perfección",
     "3. Léela una o dos veces y luego envíala o entrégala",
     "4. Si necesitas respuesta: pon un recordatorio para después y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Σκέψου: ποιο είναι το ένα πράγμα που θέλεις να περάσει;",
     "2. Γράψε την πρώτη πρόταση χωρίς να την τελειοποιήσεις",
     "3. Διάβασέ το μία ή δύο φορές και μετά στείλ' το ή δώσ' το",
     "4. Αν χρειάζεται απάντηση: βάλε υπενθύμιση για αργότερα και τσέκαρέ το 🎉"
   ]
 },
 "plan": {
   "rx": "planen|plan erstellen|organisier|liste erstellen|überlegen|entscheiden|vorbereiten|plan|organize|make a list|decide|prepare|planifier|organiser|liste|décider|préparer|pianificare|organizzare|lista|decidere|preparare|planificar|organizar|lista|decidir|preparar|σχεδιασμ|οργάνωσ|λίστα|αποφάσ|προετοιμασία|ετοιμάζ",
   "de": [
     "1. Das Ziel in einem Satz aufschreiben",
     "2. Alles, was dazu gehört, in 5 Minuten als Stichworte sammeln",
     "3. Die drei wichtigsten Punkte markieren und in eine Reihenfolge bringen",
     "4. Den ersten Punkt in den Kalender oder auf die Liste setzen und abhaken 🎉"
   ],
   "en": [
     "1. Write the goal down in one sentence",
     "2. Collect everything that belongs to it as keywords within 5 minutes",
     "3. Mark the three most important points and put them in order",
     "4. Put the first point in your calendar or list and tick it off 🎉"
   ],
   "fr": [
     "1. Écris l'objectif en une phrase",
     "2. Rassemble en 5 minutes tout ce qui s'y rapporte sous forme de mots-clés",
     "3. Marque les trois points les plus importants et mets-les dans l'ordre",
     "4. Place le premier point dans ton agenda ou ta liste et coche 🎉"
   ],
   "it": [
     "1. Scrivi l'obiettivo in una frase",
     "2. Raccogli in 5 minuti, come parole chiave, tutto ciò che c'entra",
     "3. Segna i tre punti più importanti e mettili in ordine",
     "4. Inserisci il primo punto in calendario o in lista e spunta 🎉"
   ],
   "es": [
     "1. Escribe el objetivo en una frase",
     "2. Reúne en 5 minutos, como palabras clave, todo lo que tiene que ver",
     "3. Marca los tres puntos más importantes y ponlos en orden",
     "4. Pon el primer punto en el calendario o en la lista y márcalo como hecho 🎉"
   ],
   "el": [
     "1. Γράψε τον στόχο σε μία πρόταση",
     "2. Μάζεψε σε 5 λεπτά, ως λέξεις-κλειδιά, ό,τι σχετίζεται",
     "3. Σημείωσε τα τρία πιο σημαντικά σημεία και βάλ' τα σε σειρά",
     "4. Βάλε το πρώτο σημείο στο ημερολόγιο ή στη λίστα και τσέκαρέ το 🎉"
   ]
 }
};
function classifySmartSteps(taskName, lang) {
  const name = String(taskName || '').toLowerCase();
  const first = ['mail', 'call', 'appointment', 'money', 'paperwork', 'buy', 'travel', 'repair', 'care', 'cook', 'health', 'message'];
  const keys = first.filter(k => SMART_STEP_TEMPLATES[k]).concat(Object.keys(SMART_STEP_TEMPLATES).filter(k => first.indexOf(k) < 0 && k !== 'plan'), SMART_STEP_TEMPLATES.plan ? ['plan'] : []);
  for (const key of keys) {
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
