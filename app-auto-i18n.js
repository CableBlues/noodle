/**
 * @file app-auto-i18n.js
 * @module AutoI18n
 * @description
 * Sicherheitsnetz gegen deutschen Text in anderen Sprachen.
 *
 * Viele Texte entstehen erst zur Laufzeit (Radio, Nachrichten, Tooltips ...) und stehen im Code auf Deutsch.
 * Dieses Modul ersetzt jeden sichtbaren Text, der GENAU einem deutschen Wörterbuch-Eintrag
 * (TRANSLATIONS.de) entspricht, durch die Übersetzung der aktuellen Sprache - auch für später eingefügte Elemente.
 * - Nur exakte Treffer (ganzer Text), nie Teilstücke.
 * - Eingabefelder, Skripte und Elemente mit data-no-autotranslate bleiben unberührt.
 * - Beim Wechsel zurück zu Deutsch wird der Originaltext wiederhergestellt.
 */
(function () {
  const ATTRS = ['title', 'aria-label', 'placeholder'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'CODE', 'PRE']);
  // Zusatz-Wörterbuch für Laufzeit-Texte (Fun Lab, Tour, Panels): Deutsch -> [en, fr, it, es, el]
  const EXTRA = {
 "Aufräumen": ["Tidy up", "Ranger", "Riordinare", "Ordenar", "Τακτοποίηση"],
 "+ Neu": [
  "+ New",
  "+ Nouveau",
  "+ Nuovo",
  "+ Nuevo",
  "+ Νέο"
 ],
 "Koch-Panel schließen": [
  "Close cooking panel",
  "Fermer le panneau cuisine",
  "Chiudi il pannello cucina",
  "Cerrar el panel de cocina",
  "Κλείσιμο πίνακα μαγειρικής"
 ],
 "🔍 Rezepte oder Zutaten suchen...": [
  "🔍 Search recipes or ingredients...",
  "🔍 Chercher des recettes ou des ingrédients...",
  "🔍 Cerca ricette o ingredienti...",
  "🔍 Buscar recetas o ingredientes...",
  "🔍 Αναζήτηση συνταγών ή υλικών..."
 ],
 "Gesundheits-Panel schließen": [
  "Close health panel",
  "Fermer le panneau santé",
  "Chiudi il pannello salute",
  "Cerrar el panel de salud",
  "Κλείσιμο πίνακα υγείας"
 ],
 "Übung sofort starten": [
  "Start exercise now",
  "Démarrer l'exercice maintenant",
  "Avvia subito l'esercizio",
  "Empezar el ejercicio ya",
  "Άμεση εκκίνηση άσκησης"
 ],
 "Zurück": [
  "Back",
  "Retour",
  "Indietro",
  "Atrás",
  "Πίσω"
 ],
 "Antwort wählen...": [
  "Choose an answer...",
  "Choisis une réponse...",
  "Scegli una risposta...",
  "Elige una respuesta...",
  "Επίλεξε απάντηση..."
 ],
 "CRT Röhre": [
  "CRT tube",
  "Écran cathodique",
  "Tubo CRT",
  "Tubo CRT",
  "Λυχνία CRT"
 ],
 "Lösegeld": [
  "Ransom",
  "Rançon",
  "Riscatto",
  "Rescate",
  "Λύτρα"
 ],
 "Time-Warp Rückwärts-Zeitreise": [
  "Time-warp: travel backwards",
  "Voyage temporel en arrière",
  "Viaggio nel tempo all'indietro",
  "Viaje atrás en el tiempo",
  "Ταξίδι στον χρόνο προς τα πίσω"
 ],
 "(Tasks spulen zurück)": [
  "(tasks rewind)",
  "(les tâches se rembobinent)",
  "(le attività tornano indietro)",
  "(las tareas retroceden)",
  "(οι εργασίες γυρίζουν πίσω)"
 ],
 "Notfall-Reset: Alle Effekte sofort beenden": [
  "Emergency reset: stop all effects now",
  "Réinitialisation d'urgence : arrêter tous les effets",
  "Reset d'emergenza: ferma subito tutti gli effetti",
  "Reinicio de emergencia: detener todos los efectos",
  "Επαναφορά έκτακτης ανάγκης: τέλος όλων των εφέ"
 ],
 "Luftpolsterfolie, Würfel & Screensaver": [
  "Bubble wrap, dice & screensaver",
  "Papier bulle, dés et économiseur d'écran",
  "Pluriball, dadi e screensaver",
  "Plástico de burbujas, dados y salvapantallas",
  "Μεμβράνη με φυσαλίδες, ζάρια & screensaver"
 ],
 "Karten stürzen in die Tiefe": [
  "Cards plunge into the depths",
  "Les cartes plongent dans le vide",
  "Le schede precipitano nel vuoto",
  "Las tarjetas caen al vacío",
  "Οι κάρτες πέφτουν στο κενό"
 ],
 "Erdbeben 10.0 mit tektonischen Rissen": [
  "Magnitude 10.0 earthquake with tectonic cracks",
  "Séisme de magnitude 10,0 avec failles",
  "Terremoto 10.0 con crepe tettoniche",
  "Terremoto de 10,0 con grietas tectónicas",
  "Σεισμός 10,0 με τεκτονικές ρωγμές"
 ],
 "Flüssiges Schmelzen wie heißes Wachs": [
  "Liquid melting like hot wax",
  "Fonte liquide comme de la cire chaude",
  "Fusione liquida come cera calda",
  "Derretido líquido como cera caliente",
  "Υγρό λιώσιμο σαν ζεστό κερί"
 ],
 "Matrix Glitch: Alle Board-Texte werden zu Alien-Code": [
  "Matrix glitch: all board text turns into alien code",
  "Bug Matrix : tous les textes deviennent du code alien",
  "Glitch Matrix: tutti i testi diventano codice alieno",
  "Glitch Matrix: todos los textos se vuelven código alienígena",
  "Matrix glitch: όλα τα κείμενα γίνονται εξωγήινος κώδικας"
 ],
 "Die Buttons haben Angst und fliehen vor dem Cursor": [
  "The buttons are scared and run away from the cursor",
  "Les boutons ont peur et fuient le curseur",
  "I pulsanti hanno paura e scappano dal cursore",
  "Los botones tienen miedo y huyen del cursor",
  "Τα κουμπιά φοβούνται και φεύγουν από τον κέρσορα"
 ],
 "180° Kopfstand der Dimension": [
  "180° dimension headstand",
  "Dimension à l'envers à 180°",
  "Dimensione a testa in giù di 180°",
  "Dimensión boca abajo 180°",
  "Η διάσταση ανάποδα στις 180°"
 ],
 "Retro Röhrenfernseher-Zusammenbruch": [
  "Retro tube TV breakdown",
  "Panne de télé cathodique rétro",
  "Guasto del vecchio televisore a tubo",
  "Avería de tele de tubo retro",
  "Κατάρρευση ρετρό τηλεόρασης"
 ],
 "Legendärer DVD-Screensaver": [
  "Legendary DVD screensaver",
  "Légendaire économiseur d'écran DVD",
  "Leggendario screensaver DVD",
  "Legendario salvapantallas de DVD",
  "Θρυλικό screensaver DVD"
 ],
 "80s VHS Tracking-Störung": [
  "80s VHS tracking glitch",
  "Défaut de tracking VHS années 80",
  "Disturbo di tracking VHS anni '80",
  "Fallo de tracking VHS de los 80",
  "Παρεμβολή VHS της δεκαετίας του '80"
 ],
 "Zero-G: Aufgaben schweben ins All": [
  "Zero-G: tasks float into space",
  "Zéro G : les tâches flottent dans l'espace",
  "Zero-G: le attività fluttuano nello spazio",
  "Gravedad cero: las tareas flotan al espacio",
  "Μηδενική βαρύτητα: οι εργασίες πλέουν στο διάστημα"
 ],
 "Schwarzes Loch Singularität": [
  "Black hole singularity",
  "Singularité de trou noir",
  "Singolarità del buco nero",
  "Singularidad de agujero negro",
  "Singularity μαύρης τρύπας"
 ],
 "Kategorie-5 Aufgaben-Wirbelsturm": [
  "Category 5 task hurricane",
  "Ouragan de tâches de catégorie 5",
  "Uragano di attività di categoria 5",
  "Huracán de tareas de categoría 5",
  "Τυφώνας εργασιών κατηγορίας 5"
 ],
 "Geiselnahme (Lösegeld: 1 Kaffee)": [
  "Hostage situation (ransom: 1 coffee)",
  "Prise d'otages (rançon : 1 café)",
  "Sequestro (riscatto: 1 caffè)",
  "Secuestro (rescate: 1 café)",
  "Ομηρία (λύτρα: 1 καφές)"
 ],
 "Rückwärts-Zeitreise: Aufgaben werden ungeschehen": [
  "Backwards time travel: tasks get undone",
  "Voyage temporel en arrière : les tâches sont annulées",
  "Viaggio nel tempo all'indietro: le attività vengono annullate",
  "Viaje atrás en el tiempo: las tareas se deshacen",
  "Ταξίδι πίσω στον χρόνο: οι εργασίες αναιρούνται"
 ],
 "Im Browser öffnen": [
  "Open in browser",
  "Ouvrir dans le navigateur",
  "Apri nel browser",
  "Abrir en el navegador",
  "Άνοιγμα στο πρόγραμμα περιήγησης"
 ],
 "Im Mini-Fenster öffnen": [
  "Open in mini window",
  "Ouvrir dans une mini-fenêtre",
  "Apri in una mini finestra",
  "Abrir en una ventana pequeña",
  "Άνοιγμα σε μικρό παράθυρο"
 ],
 "Dein persönlicher Lebens- & Arbeitsraum": [
  "Your personal life & work space",
  "Ton espace personnel de vie et de travail",
  "Il tuo spazio personale di vita e lavoro",
  "Tu espacio personal de vida y trabajo",
  "Ο προσωπικός σου χώρος ζωής & εργασίας"
 ],
 "Kein Tab-Chaos und keine sterile Listenansicht mehr. Noodle Studio vereint deine Gedanken, Aufgaben und Vorhaben in einem architektonisch gestalteten Raum. Organisiere dich mühelos mit Tiefenstaffelung und wechsle blitzschnell zwischen Lebensbereichen.": [
  "No more tab chaos or sterile lists. Noodle Studio brings your thoughts, tasks and plans together in one thoughtfully designed space. Organise yourself effortlessly with layered depth and switch between areas of life in an instant.",
  "Fini le chaos d'onglets et les listes froides. Noodle Studio réunit tes pensées, tâches et projets dans un espace pensé avec soin. Organise-toi sans effort et passe d'un domaine de vie à l'autre en un éclair.",
  "Basta caos di schede e liste sterili. Noodle Studio riunisce pensieri, attività e progetti in uno spazio progettato con cura. Organizzati senza fatica e passa da un ambito di vita all'altro in un attimo.",
  "Se acabó el caos de pestañas y las listas frías. Noodle Studio reúne tus ideas, tareas y planes en un espacio diseñado con cuidado. Organízate sin esfuerzo y cambia de un ámbito de la vida a otro al instante.",
  "Τέλος στο χάος καρτελών και στις στείρες λίστες. Το Noodle Studio ενώνει σκέψεις, εργασίες και σχέδια σε έναν προσεγμένο χώρο. Οργανώσου χωρίς κόπο και άλλαξε αμέσως μεταξύ τομέων της ζωής σου."
 ],
 "Spalten mit echter räumlicher Tiefe, flüssigem Drag & Drop und individuellen Farbmarkierungen.": [
  "Columns with real spatial depth, smooth drag & drop and individual colour markers.",
  "Des colonnes avec une vraie profondeur, un glisser-déposer fluide et des repères de couleur personnalisés.",
  "Colonne con vera profondità spaziale, drag & drop fluido e indicatori di colore personalizzati.",
  "Columnas con auténtica profundidad espacial, arrastrar y soltar fluido y marcas de color personalizadas.",
  "Στήλες με πραγματικό βάθος, ομαλή μεταφορά & απόθεση και προσωπικές χρωματικές σημάνσεις."
 ],
 "Trenne Berufliches von Privatem mit einem Klick in der Kopfzeile oben links.": [
  "Separate work from private life with one click in the header at the top left.",
  "Sépare le travail du privé en un clic dans l'en-tête en haut à gauche.",
  "Separa il lavoro dalla vita privata con un clic nell'intestazione in alto a sinistra.",
  "Separa lo laboral de lo privado con un clic en la cabecera, arriba a la izquierda.",
  "Ξεχώρισε την εργασία από την ιδιωτική ζωή με ένα κλικ στην κεφαλίδα πάνω αριστερά."
 ],
 "Finde Aufgaben, wechsle Modi und steuere Werkzeuge ab dem ersten getippten Buchstaben.": [
  "Find tasks, switch modes and control tools from the very first letter you type.",
  "Trouve des tâches, change de mode et pilote les outils dès la première lettre tapée.",
  "Trova attività, cambia modalità e controlla gli strumenti fin dalla prima lettera digitata.",
  "Encuentra tareas, cambia de modo y controla las herramientas desde la primera letra que escribes.",
  "Βρες εργασίες, άλλαξε λειτουργίες και χειρίσου εργαλεία από το πρώτο γράμμα που θα πληκτρολογήσεις."
 ],
 "Tabellen-Menü": [
  "Board menu",
  "Menu des tableaux",
  "Menu delle tabelle",
  "Menú de tableros",
  "Μενού πινάκων"
 ],
 "Tabellen auf Knopfdruck": [
  "Instant board setup",
  "Tableaux en un clic",
  "Tabelle con un clic",
  "Tableros con un clic",
  "Πίνακες με ένα κλικ"
 ],
 "Leere dein Board, befülle es mit smarten Routinen oder passe Kartendetails im Handumdrehen an.": [
  "Clear your board, fill it with smart routines or adjust card details in seconds.",
  "Vide ton tableau, remplis-le de routines intelligentes ou ajuste les détails des cartes en un instant.",
  "Svuota la tua bacheca, riempila con routine intelligenti o modifica i dettagli delle schede in un attimo.",
  "Vacía tu tablero, llénalo con rutinas inteligentes o ajusta los detalles de las tarjetas en un momento.",
  "Άδειασε τον πίνακά σου, γέμισέ τον με έξυπνες ρουτίνες ή άλλαξε τις λεπτομέρειες των καρτών σε δευτερόλεπτα."
 ],
 "Pfeiltasten [← / →] zum Blättern": [
  "Arrow keys [← / →] to navigate",
  "Touches fléchées [← / →] pour naviguer",
  "Tasti freccia [← / →] per sfogliare",
  "Teclas de flecha [← / →] para pasar",
  "Πλήκτρα βέλους [← / →] για πλοήγηση"
 ],
 "Tour schließen [Esc]": [
  "Close tour [Esc]",
  "Fermer la visite [Échap]",
  "Chiudi il tour [Esc]",
  "Cerrar el recorrido [Esc]",
  "Κλείσιμο περιήγησης [Esc]"
 ]
};
  const EXTRA_LANGS = ['en', 'fr', 'it', 'es', 'el'];
  const PATTERNS = [
    [/^Was bildet die solide methodische Grundlage beim Einstieg in „(.+)“\?$/, ["What forms the solid methodical foundation when starting with “$1”?", "Qu'est-ce qui constitue la base méthodique solide pour débuter avec « $1 » ?", "Qual è la solida base metodologica per iniziare con «$1»?", "¿Qué constituye la base metodológica sólida al empezar con «$1»?", "Ποια είναι η στέρεη μεθοδολογική βάση για να ξεκινήσεις με «$1»;"]],
    [/^Die gezielte Identifikation und Beherrschung der Kernmechanismen von (.+), um verlässliche mentale Modelle aufzubauen\.$/, ["Deliberately identifying and mastering the core mechanisms of $1 to build reliable mental models.", "Identifier et maîtriser de façon ciblée les mécanismes essentiels de $1 pour construire des modèles mentaux fiables.", "Individuare e padroneggiare in modo mirato i meccanismi centrali di $1 per costruire modelli mentali affidabili.", "Identificar y dominar de forma dirigida los mecanismos centrales de $1 para construir modelos mentales fiables.", "Η στοχευμένη αναγνώριση και κατάκτηση των βασικών μηχανισμών του $1, ώστε να χτίσεις αξιόπιστα νοητικά μοντέλα."]],
    [/^Bei (.+) geht es im Kern darum, fundamentale Zusammenhänge zu verstehen, Heuristiken anzuwenden und Fehlerquellen systematisch zu minimieren\.$/, ["With $1, the core is understanding fundamental relationships, applying heuristics and systematically minimizing sources of error.", "Avec $1, l'essentiel est de comprendre les liens fondamentaux, d'appliquer des heuristiques et de minimiser systématiquement les sources d'erreur.", "Con $1 il punto centrale è capire i nessi fondamentali, applicare euristiche e ridurre sistematicamente le fonti di errore.", "Con $1 lo esencial es entender las relaciones fundamentales, aplicar heurísticos y minimizar de forma sistemática las fuentes de error.", "Στο $1 το κύριο είναι να κατανοείς τις θεμελιώδεις σχέσεις, να εφαρμόζεις ευρετικές και να ελαχιστοποιείς συστηματικά τις πηγές λαθών."]],
    [/^Merksatz: Verstehe das Fundament von (.+), bevor du komplexe Details optimierst\.$/, ["Takeaway: understand the foundation of $1 before you optimize complex details.", "À retenir : comprends les fondements de $1 avant d'optimiser des détails complexes.", "Da ricordare: comprendi le basi di $1 prima di ottimizzare i dettagli complessi.", "Para recordar: entiende los fundamentos de $1 antes de optimizar detalles complejos.", "Να το θυμάσαι: κατανόησε τα θεμέλια του $1 πριν βελτιστοποιήσεις σύνθετες λεπτομέρειες."]],
    [/^Welcher typische methodische Fallstrick tritt beim Vertiefen von „(.+)“ am häufigsten auf\?$/, ["Which typical methodical pitfall occurs most often when going deeper into “$1”?", "Quel piège méthodique typique apparaît le plus souvent en approfondissant « $1 » ?", "Quale tipica trappola metodologica compare più spesso quando si approfondisce «$1»?", "¿Qué trampa metodológica típica aparece con más frecuencia al profundizar en «$1»?", "Ποια τυπική μεθοδολογική παγίδα εμφανίζεται συχνότερα όταν εμβαθύνεις στο «$1»;"]],
    [/^Der häufigste Engpass bei (.+) ist "Majoring in minor things": Man verbringt überproportional viel Zeit mit Randkonfigurationen, bevor das tragende Fundament sitzt\.$/, ["The most common bottleneck with $1 is \"majoring in minor things\": you spend a disproportionate amount of time on peripheral configurations before the load-bearing foundation is in place.", "Le goulot d'étranglement le plus fréquent avec $1 est « majoring in minor things » : on passe un temps disproportionné sur des réglages secondaires avant que la base porteuse soit en place.", "Il collo di bottiglia più comune con $1 è «majoring in minor things»: si passa un tempo sproporzionato su configurazioni marginali prima che le fondamenta portanti siano a posto.", "El cuello de botella más habitual con $1 es «majoring in minor things»: se dedica un tiempo desproporcionado a configuraciones secundarias antes de que los cimientos estén firmes.", "Το πιο συχνό εμπόδιο στο $1 είναι το «majoring in minor things»: ξοδεύεις δυσανάλογο χρόνο σε δευτερεύουσες ρυθμίσεις πριν στερεωθεί το βασικό θεμέλιο."]],
    [/^Wie lässt sich das Verständnis von „(.+)“ am zuverlässigsten überprüfen \(Feynman-Technik\)\?$/, ["How can you most reliably check your understanding of “$1” (Feynman technique)?", "Comment vérifier de façon fiable sa compréhension de « $1 » (technique de Feynman) ?", "Come si può verificare nel modo più affidabile la comprensione di «$1» (tecnica di Feynman)?", "¿Cómo se puede comprobar con más fiabilidad la comprensión de «$1» (técnica de Feynman)?", "Πώς ελέγχεις πιο αξιόπιστα την κατανόησή σου για το «$1» (τεχνική Φάινμαν);"]],
    [/^Indem man die Kernidee von (.+) in einfacher, präziser Alltagssprache ohne Jargon einem Außenstehenden verständlich erklärt\.$/, ["By explaining the core idea of $1 to an outsider in simple, precise everyday language without jargon.", "En expliquant l'idée centrale de $1 à une personne extérieure dans un langage courant simple et précis, sans jargon.", "Spiegando l'idea centrale di $1 a una persona esterna con un linguaggio quotidiano semplice e preciso, senza gergo.", "Explicando la idea central de $1 a alguien ajeno con un lenguaje cotidiano sencillo y preciso, sin jerga.", "Εξηγώντας την κεντρική ιδέα του $1 σε έναν τρίτο με απλή, ακριβή καθημερινή γλώσσα, χωρίς ορολογία."]],
    [/^Die Feynman-Technik deckt Wissenslücken schonungslos auf: Wer ein Konzept von (.+) nicht in einfachen, klaren Begriffen erklären kann, hat es noch nicht vollständig durchdrungen\.$/, ["The Feynman technique ruthlessly exposes knowledge gaps: if you can't explain a concept of $1 in simple, clear terms, you haven't fully grasped it yet.", "La technique de Feynman révèle sans pitié les lacunes : si tu ne peux pas expliquer un concept de $1 en termes simples et clairs, tu ne l'as pas encore pleinement compris.", "La tecnica di Feynman mette a nudo senza pietà le lacune: se non riesci a spiegare un concetto di $1 con termini semplici e chiari, non l'hai ancora capito fino in fondo.", "La técnica de Feynman deja al descubierto sin piedad las lagunas: si no puedes explicar un concepto de $1 con términos sencillos y claros, aún no lo has comprendido del todo.", "Η τεχνική Φάινμαν αποκαλύπτει αμείλικτα τα κενά γνώσης: αν δεν μπορείς να εξηγήσεις μια έννοια του $1 με απλούς, σαφείς όρους, δεν την έχεις κατανοήσει πλήρως."]],
    [/^Welcher Lernansatz führt bei der praktischen Anwendung von „(.+)“ zu nachhaltiger Kompetenz\?$/, ["Which learning approach leads to lasting competence when practically applying “$1”?", "Quelle approche d'apprentissage mène à une compétence durable dans l'application pratique de « $1 » ?", "Quale approccio di apprendimento porta a una competenza duratura nell'applicazione pratica di «$1»?", "¿Qué enfoque de aprendizaje conduce a una competencia duradera en la aplicación práctica de «$1»?", "Ποια προσέγγιση μάθησης οδηγεί σε διαρκή ικανότητα στην πρακτική εφαρμογή του «$1»;"]],
    [/^Nach Anders Ericsson entsteht fundierte Kompetenz in (.+) durch Deliberate Practice: Man adressiert gezielt die Schwachstellen und korrigiert sie systematisch\.$/, ["According to Anders Ericsson, solid competence in $1 comes from deliberate practice: you target your weak spots and correct them systematically.", "Selon Anders Ericsson, une compétence solide en $1 naît de la pratique délibérée : on cible les points faibles et on les corrige systématiquement.", "Secondo Anders Ericsson, una competenza solida in $1 nasce dalla pratica deliberata: si affrontano in modo mirato i punti deboli e li si corregge sistematicamente.", "Según Anders Ericsson, la competencia sólida en $1 surge de la práctica deliberada: se abordan de forma dirigida los puntos débiles y se corrigen de manera sistemática.", "Σύμφωνα με τον Άντερς Έρικσον, η στέρεη ικανότητα στο $1 προκύπτει από σκόπιμη εξάσκηση: στοχεύεις τις αδυναμίες και τις διορθώνεις συστηματικά."]],
    [/^Wie begegnet man unerwarteten Fehlern oder Widersprüchen bei „(.+)“ am effektivsten\?$/, ["How do you deal most effectively with unexpected errors or contradictions in “$1”?", "Comment faire face le plus efficacement à des erreurs ou contradictions inattendues avec « $1 » ?", "Come si affrontano nel modo più efficace errori o contraddizioni inattesi in «$1»?", "¿Cómo se afrontan con más eficacia los errores o contradicciones inesperados en «$1»?", "Πώς αντιμετωπίζεις πιο αποτελεσματικά απρόσμενα λάθη ή αντιφάσεις στο «$1»;"]],
    [/^First-Principles-Denken: Statt sich auf Analogien zu stützen, isoliert man die gesicherten Fakten rund um (.+) und leitet die Lösung evidenzbasiert her\.$/, ["First-principles thinking: instead of relying on analogies, you isolate the established facts around $1 and derive the solution based on evidence.", "Pensée par premiers principes : au lieu de s'appuyer sur des analogies, on isole les faits établis autour de $1 et on déduit la solution à partir des preuves.", "Pensiero dai primi principi: invece di affidarsi alle analogie, si isolano i fatti accertati su $1 e si ricava la soluzione in base alle evidenze.", "Pensamiento desde primeros principios: en lugar de apoyarse en analogías, se aíslan los hechos comprobados sobre $1 y se deriva la solución a partir de la evidencia.", "Σκέψη από πρώτες αρχές: αντί να βασίζεσαι σε αναλογίες, απομονώνεις τα εξακριβωμένα γεγονότα γύρω από το $1 και εξάγεις τη λύση βάσει τεκμηρίων."]],
    [/^(\d+) Übungen · (.+)$/, ["$1 exercises · $2", "$1 exercices · $2", "$1 esercizi · $2", "$1 ejercicios · $2", "$1 ασκήσεις · $2"]],
    [/^(\d+) Sender$/, ["$1 stations","$1 stations","$1 stazioni","$1 emisoras","$1 σταθμοί"]],
    [/^Frage (\d+) von (\d+)$/, ["Question $1 of $2", "Question $1 sur $2", "Domanda $1 di $2", "Pregunta $1 de $2", "Ερώτηση $1 από $2"]]
  ];
  let reverse = null;
  let reverseSize = -1;
  let queue = new Set();
  let timer = null;
  let observer = null;

  const lang = () => (typeof window !== 'undefined' && window.currentLang) || (typeof currentLang !== 'undefined' ? currentLang : 'de');
  const T = () => (typeof window !== 'undefined' && (window.TRANSLATIONS || (typeof TRANSLATIONS !== 'undefined' ? TRANSLATIONS : null))) || null;

  function buildReverse() {
    const t = T();
    const de = t && t.de;
    if (!de) return null;
    const size = Object.keys(de).length;
    if (reverse && size === reverseSize) return reverse;
    reverse = new Map();
    for (const [key, val] of Object.entries(de)) {
      if (typeof val !== 'string') continue;
      const s = val.trim();
      if (s.length < 3 || reverse.has(s)) continue;
      reverse.set(s, key);
    }
    reverseSize = size;
    return reverse;
  }

  /** Übersetzt einen deutschen Text für die aktuelle Sprache oder gibt null zurück. */
  function lookup(germanText, targetLang) {
    const g = String(germanText).trim();
    const li = EXTRA_LANGS.indexOf(targetLang);
    if (li >= 0) {
      if (EXTRA[g]) return EXTRA[g][li];
      for (const [re, outs] of PATTERNS) {
        const m = g.match(re);
        if (m) return outs[li].replace(/\$(\d)/g, (_, n) => m[Number(n)]);
      }
    }
    const map = buildReverse();
    const t = T();
    if (!map || !t) return null;
    const key = map.get(g);
    if (!key) return null;
    const val = (t[targetLang] && t[targetLang][key]) || (t.en && t.en[key]);
    if (!val || val === t.de[key]) return null;
    return val;
  }

  function skipped(el) {
    for (let n = el; n; n = n.parentElement) {
      if (SKIP_TAGS.has(n.tagName) || n.isContentEditable || (n.hasAttribute && n.hasAttribute('data-no-autotranslate'))) return true;
    }
    return false;
  }

  function skippedAttr(el) {
    for (let n = el; n; n = n.parentElement) {
      if (n.hasAttribute && n.hasAttribute('data-no-autotranslate')) return true;
    }
    return false;
  }

  function applyText(node, target) {
    const orig = node.__gaOrig !== undefined ? node.__gaOrig : node.nodeValue;
    const trimmed = orig.trim();
    if (trimmed.length < 3) return;
    if (target === 'de') {
      if (node.__gaOrig !== undefined && node.nodeValue !== node.__gaOrig) node.nodeValue = node.__gaOrig;
      return;
    }
    const tr = lookup(trimmed, target);
    if (tr === null) return;
    if (node.__gaOrig === undefined) node.__gaOrig = orig;
    const lead = orig.match(/^\s*/)[0];
    const trail = orig.match(/\s*$/)[0];
    const next = lead + tr + trail;
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function applyAttrs(el, target) {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      el.__gaAttr = el.__gaAttr || {};
      const orig = el.__gaAttr[a] !== undefined ? el.__gaAttr[a] : el.getAttribute(a);
      if (target === 'de') {
        if (el.__gaAttr[a] !== undefined && el.getAttribute(a) !== orig) el.setAttribute(a, orig);
        continue;
      }
      const tr = lookup(orig, target);
      if (tr === null) continue;
      if (el.__gaAttr[a] === undefined) el.__gaAttr[a] = orig;
      if (el.getAttribute(a) !== tr) el.setAttribute(a, tr);
    }
  }

  function apply(root) {
    root = root || document.body;
    if (!root) return 0;
    const target = lang();
    if (target === 'de' && !hasTouched) return 0; // Deutsch ist die Quelle - nichts zu tun, solange nie ersetzt wurde.
    if (target !== 'de') hasTouched = true;
    let count = 0;
    if (root.nodeType === 3) { applyText(root, target); return 1; }
    if (root.nodeType !== 1 || skipped(root)) return 0;
    const nodes = [];
    const collect = (el) => {
      for (let c = el.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) nodes.push(c);
        else if (c.nodeType === 1 && !SKIP_TAGS.has(c.tagName)) collect(c);
      }
    };
    collect(root);
    for (const n of nodes) {
      if (n.parentElement && skipped(n.parentElement)) continue;
      applyText(n, target);
      count++;
    }
    const els = root.querySelectorAll('[title],[aria-label],[placeholder]');
    if (root.hasAttribute('title') || root.hasAttribute('aria-label') || root.hasAttribute('placeholder')) applyAttrs(root, target);
    els.forEach((el) => { if (!skippedAttr(el)) applyAttrs(el, target); });
    return count;
  }
  let hasTouched = false;

  function flush() {
    timer = null;
    const items = Array.from(queue);
    queue = new Set();
    for (const n of items) {
      if (n.isConnected) apply(n);
    }
  }

  function schedule(node) {
    queue.add(node);
    if (!timer) timer = setTimeout(flush, 60);
  }

  function start() {
    if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
    observer = new MutationObserver((records) => {
      if (lang() === 'de' && !hasTouched) return;
      for (const r of records) {
        if (r.type === 'childList') r.addedNodes.forEach((n) => { if (n.nodeType === 1 || n.nodeType === 3) schedule(n); });
        else if (r.type === 'attributes' && r.target.nodeType === 1) schedule(r.target);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  }

  const api = { apply, lookup, start };
  if (typeof window !== 'undefined') {
    window.AutoI18n = api;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { start(); apply(); });
    else { start(); setTimeout(() => apply(), 0); }
  }
})();
