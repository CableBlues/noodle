/**
 * Single source for the suggested task steps (all six languages).
 * Principles: 3-4 steps, each one a concrete action that is not self-evident,
 * with a trick that saves effort. Numbering is added by build-task-steps.cjs.
 * Part: 1 = daily routines, 2 = cleaning, 3 = occasional chores.
 */
module.exports = {
  1: {
    'Medis': {
      de: ['Nur das Fach für die jetzige Tageszeit öffnen', 'Sofort mit einem Glas Wasser einnehmen, bevor etwas dazwischenkommt', 'Dose gleich an den festen Platz zurück (z. B. neben die Kaffeemaschine)'],
      en: ['Open only the compartment for this time of day', 'Take it right away with a glass of water, before anything interrupts', 'Put the box straight back in its fixed spot (e.g. next to the coffee machine)'],
      es: ['Abre solo el compartimento de este momento del día', 'Tómala enseguida con un vaso de agua, antes de que algo te interrumpa', 'Devuelve la caja a su sitio fijo (p. ej. junto a la cafetera)'],
      el: ['Άνοιξε μόνο το θαλαμάκι της συγκεκριμένης ώρας', 'Πάρε το αμέσως με ένα ποτήρι νερό, πριν σε διακόψει κάτι', 'Βάλε το κουτί πίσω στη σταθερή του θέση (π.χ. δίπλα στον καφέ)'],
      fr: ['Ouvre uniquement la case du moment de la journée', 'Prends-la tout de suite avec un verre d\'eau, avant toute interruption', 'Remets la boîte à sa place fixe (p. ex. près de la cafetière)'],
      it: ['Apri solo lo scomparto di questo momento della giornata', 'Prendila subito con un bicchiere d\'acqua, prima che qualcosa ti interrompa', 'Rimetti la scatola al suo posto fisso (es. vicino alla macchina del caffè)']
    },
    'Zähne morgens': {
      de: ['Zahnpasta erbsengroß auf die trockene Bürste', 'Zwei Minuten putzen – Handy-Timer oder ein Lied', 'Ausspucken, nicht ausspülen: So bleibt das Fluorid länger wirksam'],
      en: ['Pea-sized dab of toothpaste on the dry brush', 'Brush for two minutes – phone timer or one song', 'Spit, don\'t rinse: the fluoride keeps working longer'],
      es: ['Un guisante de pasta sobre el cepillo seco', 'Cepilla dos minutos: temporizador o una canción', 'Escupe sin enjuagar: el flúor actúa más tiempo'],
      el: ['Μια μπίλια οδοντόκρεμα σε στεγνή βούρτσα', 'Βούρτσισε δύο λεπτά – χρονόμετρο ή ένα τραγούδι', 'Φτύσε χωρίς να ξεπλύνεις: το φθόριο δρα περισσότερο'],
      fr: ['Une noisette de dentifrice sur la brosse sèche', 'Brosse deux minutes : minuteur ou une chanson', 'Crache sans rincer : le fluor agit plus longtemps'],
      it: ['Una dose grande come un pisello sullo spazzolino asciutto', 'Lava due minuti: timer o una canzone', 'Sputa senza risciacquare: il fluoro agisce più a lungo']
    },
    'Gesicht waschen': {
      de: ['Handgelenke kurz unter kaltes Wasser – weckt, ohne dass es unangenehm ist', 'Gesicht mit Reiniger waschen, Hals gleich mit', 'Abtupfen statt rubbeln, dann eincremen, solange die Haut leicht feucht ist'],
      en: ['Run cold water over your wrists first – wakes you up gently', 'Wash face with cleanser, neck included', 'Pat dry instead of rubbing, then moisturize while the skin is still damp'],
      es: ['Pasa las muñecas por agua fría: despierta sin agobiar', 'Lava la cara con limpiador, cuello incluido', 'Seca a toques y aplica crema con la piel aún húmeda'],
      el: ['Βάλε τους καρπούς κάτω από κρύο νερό – ξυπνάει απαλά', 'Πλύνε πρόσωπο και λαιμό με καθαριστικό', 'Στέγνωσε με ταμπόν, όχι τρίψιμο, και βάλε κρέμα όσο το δέρμα είναι υγρό'],
      fr: ['Passe les poignets sous l\'eau froide : réveil en douceur', 'Lave le visage et le cou avec le nettoyant', 'Sèche en tapotant, puis hydrate sur peau encore humide'],
      it: ['Passa i polsi sotto l\'acqua fredda: sveglia dolcemente', 'Lava viso e collo con il detergente', 'Asciuga tamponando e metti la crema a pelle ancora umida']
    },
    'Bett machen': {
      de: ['Decke ganz zurückschlagen und kurz auslüften lassen', 'Laken glatt streichen, Kissen aufschütteln', 'Decke in einem Zug darüberziehen – glatt genug reicht'],
      en: ['Fold the duvet fully back and let it air for a moment', 'Smooth the sheet, fluff the pillow', 'Pull the duvet over in one go – smooth enough is enough'],
      es: ['Echa el edredón hacia atrás y deja que se airee un momento', 'Alisa la sábana y esponja la almohada', 'Estira el edredón de una vez: con que quede liso basta'],
      el: ['Γύρισε το πάπλωμα πίσω και άφησέ το να αεριστεί λίγο', 'Ίσιωσε το σεντόνι και φούσκωσε το μαξιλάρι', 'Τράβα το πάπλωμα με μία κίνηση – αρκεί να είναι αρκετά ίσιο'],
      fr: ['Rabats la couette et laisse-la s\'aérer un instant', 'Lisse le drap, tapote l\'oreiller', 'Remets la couette d\'un geste : assez lisse, c\'est suffisant'],
      it: ['Scosta il piumone e lascialo prendere aria un momento', 'Stendi il lenzuolo e sprimaccia il cuscino', 'Rimetti il piumone in un colpo solo: abbastanza liscio basta']
    },
    'Durchlüften': {
      de: ['Fenster gegenüberliegender Räume ganz öffnen (Durchzug)', 'Fünf Minuten reichen – Timer stellen, damit es nicht vergessen wird', 'Fenster wieder schließen; Heizkörper vorher kurz herunterdrehen'],
      en: ['Open windows on opposite sides fully for a cross-draft', 'Five minutes is enough – set a timer so you don\'t forget', 'Close the windows again; turn the radiator down before you start'],
      es: ['Abre del todo ventanas opuestas para crear corriente', 'Cinco minutos bastan: pon un temporizador para no olvidarlo', 'Cierra las ventanas; baja antes un poco la calefacción'],
      el: ['Άνοιξε διάπλατα παράθυρα απέναντι για ρεύμα', 'Πέντε λεπτά αρκούν – βάλε χρονόμετρο για να μην ξεχαστεί', 'Κλείσε ξανά· χαμήλωσε πριν λίγο το καλοριφέρ'],
      fr: ['Ouvre en grand des fenêtres opposées pour faire un courant d\'air', 'Cinq minutes suffisent : mets un minuteur pour ne pas oublier', 'Referme ; baisse d\'abord un peu le chauffage'],
      it: ['Apri del tutto finestre opposte per creare corrente', 'Bastano cinque minuti: imposta un timer per non dimenticare', 'Richiudi; abbassa prima un po\' il termosifone']
    },
    'Kochen': {
      de: ['Entscheiden, was es wird – maximal drei Zutaten, die da sind', 'Zuerst das, was am längsten braucht (Wasser, Ofen) aufsetzen', 'Während es gart: Arbeitsfläche frei räumen und Spüle füllen', 'Essen, dann Topf sofort mit Wasser einweichen'],
      en: ['Decide what it is – three ingredients you already have', 'Start whatever takes longest first (water, oven)', 'While it cooks: clear the counter and fill the sink', 'After eating, put the pot to soak right away'],
      es: ['Decide qué será: tres ingredientes que ya tengas', 'Empieza por lo que tarda más (agua, horno)', 'Mientras se hace: despeja la encimera y llena el fregadero', 'Al terminar, deja la olla en remojo enseguida'],
      el: ['Αποφάσισε τι θα γίνει – τρία υλικά που ήδη έχεις', 'Ξεκίνα πρώτα ό,τι θέλει περισσότερο (νερό, φούρνο)', 'Όσο ψήνεται: καθάρισε τον πάγκο και γέμισε τον νεροχύτη', 'Μετά το φαγητό, βάλε την κατσαρόλα να μουλιάσει αμέσως'],
      fr: ['Décide ce que ce sera : trois ingrédients que tu as déjà', 'Lance d\'abord ce qui prend le plus de temps (eau, four)', 'Pendant la cuisson : dégage le plan de travail et remplis l\'évier', 'Après le repas, mets la casserole à tremper tout de suite'],
      it: ['Decidi cosa sarà: tre ingredienti che hai già', 'Metti su prima ciò che richiede più tempo (acqua, forno)', 'Mentre cuoce: libera il piano e riempi il lavello', 'Dopo mangiato, metti subito la pentola a bagno']
    },
    'Zähne abends': {
      de: ['Zahnseide oder Interdentalbürste zuerst – das bringt am meisten', 'Zwei Minuten putzen, Zunge nicht vergessen', 'Danach nichts mehr essen oder trinken außer Wasser'],
      en: ['Floss or interdental brush first – it matters most', 'Brush two minutes, tongue included', 'After that, nothing but water until morning'],
      es: ['Primero hilo dental o cepillo interdental: es lo que más aporta', 'Cepilla dos minutos, lengua incluida', 'Después, solo agua hasta la mañana'],
      el: ['Πρώτα οδοντικό νήμα ή μεσοδόντια βουρτσάκια – κάνουν τη μεγαλύτερη διαφορά', 'Βούρτσισε δύο λεπτά, και τη γλώσσα', 'Μετά μόνο νερό μέχρι το πρωί'],
      fr: ['D\'abord fil dentaire ou brossette : c\'est le plus utile', 'Brosse deux minutes, langue comprise', 'Ensuite, rien d\'autre que de l\'eau jusqu\'au matin'],
      it: ['Prima filo interdentale o scovolino: è ciò che conta di più', 'Lava due minuti, lingua compresa', 'Dopo, solo acqua fino al mattino']
    },
    'Duschen': {
      de: ['Handtuch und frische Kleidung vorher in Reichweite legen', 'Zuerst Haare, dann Körper – so spült der Schaum nicht erneut über die saubere Haut', 'Die letzten 20 Sekunden kühler duschen, wenn du wach werden willst', 'Gleich abtrocknen und die Tür offen lassen, damit das Bad trocknet'],
      en: ['Put the towel and fresh clothes within reach beforehand', 'Hair first, then body – the suds won\'t run over clean skin again', 'Last 20 seconds cooler if you want to wake up', 'Towel off and leave the door open so the bathroom dries'],
      es: ['Deja la toalla y ropa limpia al alcance antes', 'Primero el pelo, luego el cuerpo: la espuma no vuelve a caer sobre piel limpia', 'Últimos 20 segundos más fríos si quieres despejarte', 'Sécate y deja la puerta abierta para que el baño se seque'],
      el: ['Άφησε πετσέτα και καθαρά ρούχα εύκαιρα πριν ξεκινήσεις', 'Πρώτα τα μαλλιά, μετά το σώμα – ο αφρός δεν ξαναπέφτει σε καθαρό δέρμα', 'Τα τελευταία 20 δευτερόλεπτα πιο δροσερά αν θες να ξυπνήσεις', 'Στεγνώσου και άφησε την πόρτα ανοιχτή να στεγνώσει το μπάνιο'],
      fr: ['Prépare serviette et vêtements propres à portée de main', 'Cheveux d\'abord, corps ensuite : la mousse ne retombe pas sur la peau propre', 'Termine par 20 secondes plus fraîches pour te réveiller', 'Sèche-toi et laisse la porte ouverte pour que la salle de bains sèche'],
      it: ['Metti asciugamano e vestiti puliti a portata di mano', 'Prima i capelli, poi il corpo: la schiuma non ricade sulla pelle pulita', 'Ultimi 20 secondi più freschi per svegliarti', 'Asciugati e lascia la porta aperta così il bagno si asciuga']
    }
  },
  2: {
    'Aufräumen': {
      de: ['Müllbeutel in die Hand: Alles Offensichtliche in einem Rundgang einsammeln', 'Dann alles, was an einen anderen Ort gehört, in einen Korb – nicht einzeln wegbringen', 'Korb auf dem Weg durch die Wohnung leeren, Ding für Ding', 'Nur eine freie Fläche (Tisch, Bett) ganz leer lassen'],
      en: ['Grab a trash bag: one lap to collect all the obvious rubbish', 'Everything that belongs elsewhere goes in one basket – don\'t carry items one by one', 'Empty the basket room by room', 'Leave one surface (table, bed) completely clear'],
      es: ['Con una bolsa de basura: una vuelta para recoger lo obvio', 'Lo que va a otro sitio, a una cesta; no lo lleves pieza a pieza', 'Vacía la cesta habitación por habitación', 'Deja una sola superficie (mesa, cama) totalmente libre'],
      el: ['Με μια σακούλα σκουπιδιών: μία βόλτα να μαζέψεις τα προφανή', 'Ό,τι ανήκει αλλού, σε ένα καλάθι – όχι ένα-ένα', 'Άδειασε το καλάθι δωμάτιο προς δωμάτιο', 'Άφησε μία επιφάνεια (τραπέζι, κρεβάτι) εντελώς άδεια'],
      fr: ['Un sac-poubelle en main : un tour pour ramasser l\'évident', 'Ce qui va ailleurs va dans un panier, pas pièce par pièce', 'Vide le panier pièce après pièce', 'Laisse une seule surface (table, lit) complètement dégagée'],
      it: ['Con un sacco della spazzatura: un giro per raccogliere l\'ovvio', 'Ciò che va altrove finisce in un cesto, non pezzo per pezzo', 'Svuota il cesto stanza per stanza', 'Lascia una sola superficie (tavolo, letto) completamente libera']
    },
    'Staub wischen': {
      de: ['Von oben nach unten arbeiten: Regale zuerst, Fensterbänke zuletzt', 'Feuchtes Mikrofasertuch nehmen – trockenes wirbelt den Staub nur auf', 'Tuch zwischendurch ausspülen oder umfalten'],
      en: ['Work top to bottom: shelves first, windowsills last', 'Use a damp microfiber cloth – a dry one just stirs dust up', 'Rinse or refold the cloth as you go'],
      es: ['De arriba abajo: estantes primero, alféizares al final', 'Paño de microfibra húmedo; uno seco solo levanta el polvo', 'Aclara o dobla el paño sobre la marcha'],
      el: ['Από πάνω προς τα κάτω: πρώτα ράφια, τελευταία περβάζια', 'Υγρό πανί μικροϊνών – το στεγνό απλώς σηκώνει σκόνη', 'Ξέπλυνε ή γύρνα το πανί στην πορεία'],
      fr: ['De haut en bas : étagères d\'abord, rebords de fenêtre en dernier', 'Microfibre humide : une sèche ne fait que soulever la poussière', 'Rince ou replie le chiffon en cours de route'],
      it: ['Dall\'alto verso il basso: prima gli scaffali, per ultimi i davanzali', 'Panno in microfibra umido: uno asciutto solleva solo la polvere', 'Risciacqua o ripiega il panno man mano']
    },
    'Staubsaugen': {
      de: ['Kabel und Dinge auf dem Boden aus dem Weg räumen', 'Am weitesten entfernten Raum beginnen und zur Tür hin saugen', 'Ecken und Ränder mit der Fugendüse zuerst, dann die Fläche', 'Beutel/Behälter leeren, wenn er voll ist – sonst saugt es schlecht'],
      en: ['Move cables and floor clutter out of the way', 'Start in the farthest room and work toward the door', 'Edges and corners with the crevice tool first, then the open floor', 'Empty the bag/bin when full – suction drops otherwise'],
      es: ['Aparta cables y objetos del suelo', 'Empieza por la habitación más lejana y avanza hacia la puerta', 'Primero rincones y bordes con la boquilla estrecha, luego el suelo', 'Vacía el depósito cuando esté lleno; si no, aspira peor'],
      el: ['Μάζεψε καλώδια και αντικείμενα από το πάτωμα', 'Ξεκίνα από το πιο μακρινό δωμάτιο και προχώρα προς την πόρτα', 'Πρώτα γωνίες και άκρες με το μακρύ στόμιο, μετά το δάπεδο', 'Άδειασε τον κάδο όταν γεμίσει – αλλιώς ρουφάει χειρότερα'],
      fr: ['Écarte câbles et objets au sol', 'Commence par la pièce la plus éloignée et recule vers la porte', 'Coins et bords au suceur plat d\'abord, puis le sol', 'Vide le bac quand il est plein, sinon l\'aspiration baisse'],
      it: ['Sposta cavi e oggetti dal pavimento', 'Parti dalla stanza più lontana e vai verso la porta', 'Prima angoli e bordi con la bocchetta stretta, poi il pavimento', 'Svuota il contenitore quando è pieno, altrimenti aspira peggio']
    },
    'Boden wischen': {
      de: ['Vorher saugen oder fegen – sonst schiebst du nur Schmutz herum', 'Eimer mit warmem Wasser und einem Spritzer Reiniger, Wischer gut auswringen', 'Rückwärts zur Tür wischen, damit du nicht über Nasses läufst', 'Fenster/Tür auf, das trocknet schneller'],
      en: ['Vacuum or sweep first – otherwise you just push dirt around', 'Warm water plus a splash of cleaner, wring the mop out well', 'Mop backwards toward the door so you never step on wet floor', 'Open a window or door – it dries faster'],
      es: ['Antes aspira o barre; si no, solo mueves la suciedad', 'Agua caliente con un chorrito de limpiador y la fregona bien escurrida', 'Friega hacia atrás, hacia la puerta, para no pisar lo mojado', 'Abre ventana o puerta: se seca antes'],
      el: ['Πρώτα σκούπισε ή σκούπα ρεύματος – αλλιώς απλώς σπρώχνεις τη βρομιά', 'Ζεστό νερό με λίγο καθαριστικό, στύψε καλά τη σφουγγαρίστρα', 'Σφουγγάρισε προς τα πίσω, προς την πόρτα, για να μην πατάς στο βρεγμένο', 'Άνοιξε παράθυρο ή πόρτα – στεγνώνει πιο γρήγορα'],
      fr: ['Aspire ou balaie d\'abord, sinon tu ne fais que déplacer la saleté', 'Eau tiède avec un peu de produit, essore bien la serpillière', 'Lave en reculant vers la porte pour ne pas marcher sur le mouillé', 'Ouvre une fenêtre ou la porte : ça sèche plus vite'],
      it: ['Prima aspira o scopa, altrimenti sposti solo lo sporco', 'Acqua tiepida con un goccio di detergente, strizza bene lo straccio', 'Lava a ritroso verso la porta per non calpestare il bagnato', 'Apri finestra o porta: asciuga più in fretta']
    },
    'Geschirr spülen': {
      de: ['Spüle mit heißem Wasser und einem Tropfen Spülmittel füllen', 'Erst Gläser, dann Besteck, dann Teller, zuletzt Töpfe und Pfannen', 'Auf ein Tuch oder Abtropfgitter stellen – Abtrocknen ist optional', 'Spüle kurz ausspülen und das Wasser ablassen'],
      en: ['Fill the sink with hot water and one drop of dish soap', 'Glasses first, then cutlery, plates, and pots and pans last', 'Let it drip dry on a rack or towel – drying by hand is optional', 'Rinse the sink and drain the water'],
      es: ['Llena el fregadero con agua caliente y una gota de lavavajillas', 'Primero vasos, luego cubiertos, platos y al final ollas y sartenes', 'Déjalo escurrir en rejilla o paño; secar a mano es opcional', 'Aclara el fregadero y vacía el agua'],
      el: ['Γέμισε τον νεροχύτη με ζεστό νερό και μια σταγόνα απορρυπαντικό', 'Πρώτα ποτήρια, μετά μαχαιροπίρουνα, πιάτα και στο τέλος κατσαρόλες και τηγάνια', 'Άφησέ τα να στραγγίσουν σε σχάρα ή πετσέτα – το σκούπισμα είναι προαιρετικό', 'Ξέπλυνε τον νεροχύτη και άδειασέ τον'],
      fr: ['Remplis l\'évier d\'eau chaude avec une goutte de liquide vaisselle', 'D\'abord les verres, puis les couverts, les assiettes, enfin casseroles et poêles', 'Laisse égoutter sur un égouttoir ou un torchon ; essuyer est facultatif', 'Rince l\'évier et vide l\'eau'],
      it: ['Riempi il lavello con acqua calda e una goccia di detersivo', 'Prima bicchieri, poi posate, piatti e per ultime pentole e padelle', 'Lascia scolare su scolapiatti o canovaccio: asciugare è facoltativo', 'Risciacqua il lavello e svuotalo']
    },
    'Wäsche waschen': {
      de: ['Nach Farbe sortieren: Weiß, Bunt, Dunkel – Taschen vorher leeren', 'Trommel nur zu drei Vierteln füllen, Programm nach dem empfindlichsten Teil wählen', 'Waschmittel nach Verschmutzung dosieren – meist weniger als gedacht', 'Timer auf Programmende stellen; nasse Wäsche sofort raus, sonst riecht sie'],
      en: ['Sort by color: whites, colors, darks – empty the pockets', 'Fill the drum only three quarters, choose the program for the most delicate item', 'Dose detergent by dirt level – usually less than you think', 'Set a timer for the end; take wet laundry out right away or it smells'],
      es: ['Separa por color: blanca, color, oscura; vacía los bolsillos', 'Llena el tambor solo a tres cuartos; elige el programa según la prenda más delicada', 'Dosifica el detergente según la suciedad: suele ser menos de lo que crees', 'Pon un aviso para el final; saca la ropa mojada enseguida o huele'],
      el: ['Χώρισε ανά χρώμα: λευκά, χρωματιστά, σκούρα – άδειασε τις τσέπες', 'Γέμισε το τύμπανο μόνο τρία τέταρτα, διάλεξε πρόγραμμα για το πιο ευαίσθητο ρούχο', 'Δοσολόγησε το απορρυπαντικό ανάλογα με τη βρομιά – συνήθως λιγότερο απ\' ό,τι νομίζεις', 'Βάλε χρονόμετρο για το τέλος· βγάλε τα βρεγμένα αμέσως, αλλιώς μυρίζουν'],
      fr: ['Trie par couleur : blanc, couleurs, foncé ; vide les poches', 'Remplis le tambour aux trois quarts, programme selon la pièce la plus délicate', 'Dose la lessive selon la saleté : souvent moins que tu crois', 'Mets un minuteur pour la fin ; sors le linge mouillé tout de suite, sinon il sent'],
      it: ['Dividi per colore: bianchi, colorati, scuri; svuota le tasche', 'Riempi il cestello solo per tre quarti, programma in base al capo più delicato', 'Dosa il detersivo in base allo sporco: di solito meno di quanto pensi', 'Imposta un timer per la fine; togli subito il bucato bagnato, altrimenti puzza']
    },
    'Wäsche aufhängen': {
      de: ['Jedes Teil einmal kräftig ausschütteln – das spart Bügeln', 'Hemden und Hosen an der Naht/Kante aufhängen, Socken paarweise klammern', 'Dicke Teile außen, dünne innen; Abstand lassen, damit Luft durchkommt'],
      en: ['Give each piece one firm shake – saves ironing', 'Hang shirts and trousers by the seam or edge, peg socks in pairs', 'Thick items outside, thin ones inside; leave gaps so air gets through'],
      es: ['Sacude cada prenda con fuerza una vez: ahorra planchar', 'Cuelga camisas y pantalones por la costura o el borde; pinza los calcetines en pares', 'Lo grueso por fuera, lo fino dentro; deja espacio para que circule el aire'],
      el: ['Τίναξε κάθε κομμάτι μία φορά δυνατά – γλιτώνεις σιδέρωμα', 'Κρέμασε πουκάμισα και παντελόνια από τη ραφή, τις κάλτσες σε ζευγάρια', 'Τα χοντρά έξω, τα λεπτά μέσα· άφησε κενά για να περνά αέρας'],
      fr: ['Secoue chaque pièce d\'un coup sec : ça évite du repassage', 'Accroche chemises et pantalons par la couture, les chaussettes par paires', 'L\'épais à l\'extérieur, le fin à l\'intérieur ; laisse de l\'espace pour l\'air'],
      it: ['Scuoti ogni capo con decisione una volta: risparmi la stiratura', 'Appendi camicie e pantaloni per la cucitura, i calzini a coppie', 'I capi spessi fuori, quelli sottili dentro; lascia spazio perché passi l\'aria']
    },
    'Waschbecken & Spiegelschrank': {
      de: ['Alles vom Beckenrand in eine Schale stellen', 'Reiniger auf Becken und Armatur sprühen, zwei Minuten einwirken lassen', 'In der Zeit den Spiegel mit Glasreiniger und trockenem Tuch streifenfrei polieren', 'Becken abwischen, klar nachspülen, Armatur trockenreiben'],
      en: ['Move everything from the sink edge into a tray', 'Spray cleaner on basin and tap, let it work two minutes', 'Meanwhile polish the mirror streak-free with glass cleaner and a dry cloth', 'Wipe the basin, rinse clear, buff the tap dry'],
      es: ['Pasa todo lo del borde del lavabo a una bandeja', 'Rocía limpiador en lavabo y grifo; déjalo actuar dos minutos', 'Mientras, pule el espejo sin marcas con limpiacristales y paño seco', 'Frota el lavabo, aclara y seca el grifo'],
      el: ['Μάζεψε ό,τι υπάρχει στην άκρη του νιπτήρα σε έναν δίσκο', 'Ψέκασε καθαριστικό σε νιπτήρα και βρύση, άφησέ το δύο λεπτά', 'Στο μεταξύ γυάλισε τον καθρέφτη χωρίς σημάδια με στεγνό πανί', 'Σκούπισε τον νιπτήρα, ξέπλυνε και στέγνωσε τη βρύση'],
      fr: ['Mets tout ce qui traîne sur le bord du lavabo dans un plateau', 'Vaporise le produit sur vasque et robinet, laisse agir deux minutes', 'Pendant ce temps, polis le miroir sans traces avec un chiffon sec', 'Frotte la vasque, rince, essuie le robinet'],
      it: ['Sposta tutto dal bordo del lavabo in un vassoio', 'Spruzza il detergente su lavabo e rubinetto, lascia agire due minuti', 'Nel frattempo lucida lo specchio senza aloni con un panno asciutto', 'Strofina il lavabo, risciacqua e asciuga il rubinetto']
    },
    'Waschbecken & Spiegelschrank putzen': {
      de: ['Alles vom Beckenrand in eine Schale stellen', 'Reiniger auf Becken und Armatur sprühen, zwei Minuten einwirken lassen', 'In der Zeit den Spiegel mit Glasreiniger und trockenem Tuch streifenfrei polieren', 'Becken abwischen, klar nachspülen, Armatur trockenreiben'],
      en: ['Move everything from the sink edge into a tray', 'Spray cleaner on basin and tap, let it work two minutes', 'Meanwhile polish the mirror streak-free with glass cleaner and a dry cloth', 'Wipe the basin, rinse clear, buff the tap dry'],
      es: ['Pasa todo lo del borde del lavabo a una bandeja', 'Rocía limpiador en lavabo y grifo; déjalo actuar dos minutos', 'Mientras, pule el espejo sin marcas con limpiacristales y paño seco', 'Frota el lavabo, aclara y seca el grifo'],
      el: ['Μάζεψε ό,τι υπάρχει στην άκρη του νιπτήρα σε έναν δίσκο', 'Ψέκασε καθαριστικό σε νιπτήρα και βρύση, άφησέ το δύο λεπτά', 'Στο μεταξύ γυάλισε τον καθρέφτη χωρίς σημάδια με στεγνό πανί', 'Σκούπισε τον νιπτήρα, ξέπλυνε και στέγνωσε τη βρύση'],
      fr: ['Mets tout ce qui traîne sur le bord du lavabo dans un plateau', 'Vaporise le produit sur vasque et robinet, laisse agir deux minutes', 'Pendant ce temps, polis le miroir sans traces avec un chiffon sec', 'Frotte la vasque, rince, essuie le robinet'],
      it: ['Sposta tutto dal bordo del lavabo in un vassoio', 'Spruzza il detergente su lavabo e rubinetto, lascia agire due minuti', 'Nel frattempo lucida lo specchio senza aloni con un panno asciutto', 'Strofina il lavabo, risciacqua e asciuga il rubinetto']
    },
    'Fliesen & Badewanne': {
      de: ['Dusch-/Wannenreiniger oder Essigreiniger auf Fliesen und Wanne sprühen', 'Zehn Minuten einwirken lassen – in der Zeit etwas anderes erledigen', 'Mit Schwamm schrubben, Fugen mit alter Zahnbürste', 'Heiß abspülen und mit dem Abzieher Wasser von den Fliesen ziehen'],
      en: ['Spray bath/shower cleaner or vinegar cleaner on tiles and tub', 'Let it work for ten minutes – do something else meanwhile', 'Scrub with a sponge, grout with an old toothbrush', 'Rinse hot and pull the water off the tiles with a squeegee'],
      es: ['Rocía limpiador de baño o de vinagre sobre azulejos y bañera', 'Déjalo diez minutos y haz otra cosa mientras', 'Frota con esponja; las juntas, con un cepillo de dientes viejo', 'Aclara con agua caliente y retira el agua de los azulejos con una rasqueta'],
      el: ['Ψέκασε καθαριστικό μπάνιου ή ξιδιού σε πλακάκια και μπανιέρα', 'Άφησέ το δέκα λεπτά – κάνε κάτι άλλο στο μεταξύ', 'Τρίψε με σφουγγάρι, τους αρμούς με παλιά οδοντόβουρτσα', 'Ξέπλυνε με ζεστό νερό και τράβηξε το νερό από τα πλακάκια με σκούπα νερού'],
      fr: ['Vaporise le nettoyant salle de bains ou au vinaigre sur carrelage et baignoire', 'Laisse agir dix minutes et fais autre chose entre-temps', 'Frotte à l\'éponge, les joints avec une vieille brosse à dents', 'Rince à l\'eau chaude et chasse l\'eau du carrelage avec une raclette'],
      it: ['Spruzza detergente bagno o all\'aceto su piastrelle e vasca', 'Lascia agire dieci minuti e intanto fai altro', 'Strofina con la spugna, le fughe con uno spazzolino vecchio', 'Risciacqua con acqua calda e tira via l\'acqua dalle piastrelle con un tergivetro']
    },
    'Klo putzen': {
      de: ['WC-Reiniger unter den Rand geben und zehn Minuten einwirken lassen', 'Außen derweil mit Desinfektionstuch abwischen: Deckel, Brille, Spülknopf', 'Mit der Bürste unter den Rand und ins Becken schrubben', 'Spülen, Bürste im Wasser abspülen und trocknen lassen'],
      en: ['Squirt toilet cleaner under the rim and let it sit ten minutes', 'Meanwhile wipe the outside with a disinfectant wipe: lid, seat, flush button', 'Scrub under the rim and the bowl with the brush', 'Flush, rinse the brush in the bowl and let it dry'],
      es: ['Echa limpiador bajo el borde del inodoro y déjalo diez minutos', 'Mientras, limpia por fuera con toallita desinfectante: tapa, asiento, pulsador', 'Frota con la escobilla bajo el borde y dentro', 'Tira de la cadena, aclara la escobilla y déjala secar'],
      el: ['Βάλε καθαριστικό κάτω από το χείλος και άφησέ το δέκα λεπτά', 'Στο μεταξύ σκούπισε εξωτερικά με απολυμαντικό μαντηλάκι: καπάκι, κάθισμα, κουμπί', 'Τρίψε με τη βούρτσα κάτω από το χείλος και μέσα', 'Τράβα το καζανάκι, ξέπλυνε τη βούρτσα και άφησέ τη να στεγνώσει'],
      fr: ['Mets le nettoyant sous le rebord et laisse agir dix minutes', 'Entre-temps, essuie l\'extérieur avec une lingette désinfectante : abattant, lunette, bouton', 'Frotte avec la brosse sous le rebord et dans la cuvette', 'Tire la chasse, rince la brosse et laisse-la sécher'],
      it: ['Metti il detergente sotto il bordo e lascia agire dieci minuti', 'Intanto pulisci l\'esterno con una salvietta disinfettante: coperchio, sedile, pulsante', 'Strofina con lo scopino sotto il bordo e dentro', 'Tira lo sciacquone, risciacqua lo scopino e lascialo asciugare']
    }
  },
  3: {
    'Müll wegbringen': {
      de: ['Beutel zuziehen und alle kleinen Eimer der Wohnung dazuleeren', 'Neuen Beutel gleich einsetzen – dann ist es beim nächsten Mal erledigt', 'Beim Hinausgehen mitnehmen: Schlüssel in die Jackentasche, Beutel an die Tür stellen'],
      en: ['Tie the bag and empty every small bin in the home into it', 'Put in a new bag right away – next time is already done', 'Set the bag by the door with your keys in your jacket pocket'],
      es: ['Cierra la bolsa y vacía en ella todas las papeleras pequeñas', 'Pon la bolsa nueva enseguida: la próxima vez ya está hecho', 'Deja la bolsa junto a la puerta con las llaves en el bolsillo de la chaqueta'],
      el: ['Δέσε τη σακούλα και άδειασε μέσα όλους τους μικρούς κάδους', 'Βάλε αμέσως καινούργια – την επόμενη φορά είναι έτοιμο', 'Άφησε τη σακούλα στην πόρτα με τα κλειδιά στην τσέπη του μπουφάν'],
      fr: ['Noue le sac et vide-y toutes les petites poubelles', 'Remets un sac neuf tout de suite : la prochaine fois, c\'est prêt', 'Pose le sac près de la porte, clés dans la poche de ta veste'],
      it: ['Chiudi il sacco e svuotaci dentro tutti i cestini piccoli', 'Metti subito un sacco nuovo: la prossima volta è già fatto', 'Lascia il sacco vicino alla porta con le chiavi nella tasca della giacca']
    },
    'Pfandflaschen wegbringen': {
      de: ['Alle Flaschen in einen Beutel oder Karton sammeln', 'Beutel an die Tür stellen, sobald er voll ist – nicht erst dann, wenn du losgehen willst', 'Auf dem Weg zum Einkaufen mitnehmen und den Bon einlösen'],
      en: ['Collect all bottles in one bag or box', 'Put the bag by the door as soon as it\'s full, not when you\'re ready to leave', 'Take it along on your shopping trip and redeem the receipt'],
      es: ['Reúne todas las botellas en una bolsa o caja', 'Deja la bolsa junto a la puerta en cuanto esté llena', 'Llévala cuando vayas a comprar y canjea el ticket'],
      el: ['Μάζεψε όλα τα μπουκάλια σε μια σακούλα ή κουτί', 'Άφησε τη σακούλα στην πόρτα μόλις γεμίσει', 'Πάρε την όταν πας για ψώνια και εξαργύρωσε την απόδειξη'],
      fr: ['Rassemble toutes les bouteilles dans un sac ou un carton', 'Pose le sac près de la porte dès qu\'il est plein', 'Emporte-le en allant faire les courses et encaisse le ticket'],
      it: ['Raccogli tutte le bottiglie in un sacchetto o scatola', 'Metti il sacchetto vicino alla porta appena è pieno', 'Portalo quando vai a fare la spesa e riscuoti lo scontrino']
    },
    'Haare waschen': {
      de: ['Haare gründlich nass machen, bevor das Shampoo drankommt', 'Shampoo nur auf die Kopfhaut, mit den Fingerkuppen massieren', 'Spülung nur in die Längen und Spitzen, nicht auf den Ansatz', 'Lauwarm abspülen, mit Handtuch nur andrücken statt rubbeln'],
      en: ['Soak the hair thoroughly before the shampoo goes on', 'Shampoo on the scalp only, massage with fingertips', 'Conditioner on lengths and ends only, not the roots', 'Rinse lukewarm; press with a towel instead of rubbing'],
      es: ['Moja bien el pelo antes del champú', 'Champú solo en el cuero cabelludo, masajeando con las yemas', 'Acondicionador solo en medios y puntas, no en la raíz', 'Aclara con agua tibia; seca presionando con la toalla, sin frotar'],
      el: ['Βρέξε καλά τα μαλλιά πριν το σαμπουάν', 'Σαμπουάν μόνο στο τριχωτό, μασάζ με τα δάχτυλα', 'Μαλακτική μόνο σε μήκη και άκρες, όχι στη ρίζα', 'Ξέπλυνε χλιαρά· στέγνωσε πατώντας με πετσέτα, όχι τρίβοντας'],
      fr: ['Mouille bien les cheveux avant le shampoing', 'Shampoing sur le cuir chevelu seulement, masse du bout des doigts', 'Après-shampoing sur longueurs et pointes, pas sur les racines', 'Rince à l\'eau tiède ; presse avec la serviette sans frotter'],
      it: ['Bagna bene i capelli prima dello shampoo', 'Shampoo solo sul cuoio capelluto, massaggia con i polpastrelli', 'Balsamo solo su lunghezze e punte, non sulla radice', 'Risciacqua tiepido; tampona con l\'asciugamano senza strofinare']
    },
    'Haare schneiden': {
      de: ['Haare leicht anfeuchten und in Abschnitte teilen', 'Lieber zu wenig abschneiden – nachschneiden geht immer', 'Schere nur auf trockene, gerade gekämmte Strähnen anwenden, Länge zwischen zwei Fingern prüfen', 'Haare vom Boden kehren, bevor sie sich verteilen'],
      en: ['Dampen the hair lightly and divide into sections', 'Cut less than you think – you can always trim more', 'Check length between two fingers on combed straight strands', 'Sweep up the hair before it spreads'],
      es: ['Humedece ligeramente el pelo y divídelo en secciones', 'Corta menos de lo que crees; siempre puedes recortar más', 'Comprueba el largo entre dos dedos con mechones peinados y rectos', 'Barre el pelo antes de que se esparza'],
      el: ['Βρέξε ελαφρά τα μαλλιά και χώρισέ τα σε τμήματα', 'Κόψε λιγότερο απ\' όσο νομίζεις – πάντα κόβεις κι άλλο', 'Έλεγξε το μήκος ανάμεσα σε δύο δάχτυλα σε χτενισμένες ίσιες τούφες', 'Σκούπισε τις τρίχες πριν απλωθούν'],
      fr: ['Humidifie légèrement les cheveux et sépare-les en sections', 'Coupe moins que prévu : on peut toujours recouper', 'Vérifie la longueur entre deux doigts sur des mèches peignées et droites', 'Balaie les cheveux avant qu\'ils ne se dispersent'],
      it: ['Inumidisci leggermente i capelli e dividili in sezioni', 'Taglia meno di quanto pensi: puoi sempre accorciare ancora', 'Controlla la lunghezza fra due dita su ciocche pettinate e dritte', 'Spazza via i capelli prima che si spargano']
    },
    'Bettwäsche tauschen': {
      de: ['Frische Bettwäsche vorher bereitlegen, dann die benutzte komplett abziehen', 'Bezug von innen greifen, Zipfel der Decke fassen und überstülpen statt einzeln zu stopfen', 'Spannbetttuch zuerst an den vier Ecken fixieren', 'Alte Wäsche sofort in die Maschine starten oder in den Korb'],
      en: ['Lay out the fresh set first, then strip the used one completely', 'Reach into the cover, grab the duvet corners and flip it over instead of stuffing it in', 'Fit the sheet on the four corners first', 'Start the old set in the machine right away or put it in the basket'],
      es: ['Deja la ropa limpia preparada y quita toda la usada', 'Mete la mano en la funda, agarra las esquinas del edredón y dale la vuelta, en vez de empujar', 'Primero ajusta la sábana bajera en las cuatro esquinas', 'Pon enseguida la ropa usada en la lavadora o en el cesto'],
      el: ['Ετοίμασε τα καθαρά και βγάλε εντελώς τα βρώμικα', 'Βάλε το χέρι στο πάπλωμα, πιάσε τις γωνίες και γύρνα το αντί να το χώνεις', 'Στερέωσε πρώτα το σεντόνι με λάστιχο στις τέσσερις γωνίες', 'Βάλε τα βρώμικα αμέσως στο πλυντήριο ή στο καλάθι'],
      fr: ['Prépare le linge propre, puis retire entièrement l\'ancien', 'Plonge la main dans la housse, attrape les coins de la couette et retourne-la au lieu de la bourrer', 'Fixe d\'abord le drap-housse aux quatre coins', 'Mets l\'ancien linge directement en machine ou dans le panier'],
      it: ['Prepara la biancheria pulita, poi togli del tutto quella usata', 'Infila la mano nel copripiumino, afferra gli angoli del piumone e rovescia invece di infilarlo', 'Fissa prima il lenzuolo con gli angoli sui quattro lati', 'Metti subito la biancheria usata in lavatrice o nel cesto']
    },
    'Nägel schneiden': {
      de: ['Nach dem Duschen schneiden – dann sind die Nägel weich', 'Fingernägel leicht gerundet, Fußnägel gerade, damit sie nicht einwachsen', 'Mit Feile die Kanten glätten', 'Schnipsel direkt über einem Blatt Papier oder der Spüle schneiden'],
      en: ['Cut after a shower when the nails are soft', 'Fingernails slightly rounded, toenails straight so they don\'t ingrow', 'Smooth the edges with a file', 'Cut over a sheet of paper or the sink to catch clippings'],
      es: ['Córtalas tras la ducha, cuando están blandas', 'Uñas de manos ligeramente redondeadas, las de los pies rectas para que no se encarnen', 'Lima los bordes', 'Córtalas sobre un papel o el fregadero para recoger los recortes'],
      el: ['Κόψε μετά το ντους, όταν τα νύχια είναι μαλακά', 'Νύχια χεριών ελαφρά στρογγυλεμένα, ποδιών ίσια για να μην σφηνώνουν', 'Λείανε τις άκρες με λίμα', 'Κόψε πάνω από ένα χαρτί ή τον νεροχύτη για να μαζέψεις τα κομμένα'],
      fr: ['Coupe après la douche, quand les ongles sont mous', 'Ongles des mains légèrement arrondis, ceux des pieds droits pour éviter qu\'ils s\'incarnent', 'Lisse les bords avec une lime', 'Coupe au-dessus d\'une feuille ou de l\'évier pour récupérer les bouts'],
      it: ['Taglia dopo la doccia, quando le unghie sono morbide', 'Unghie delle mani leggermente arrotondate, quelle dei piedi dritte per evitare che si incarniscano', 'Leviga i bordi con una lima', 'Taglia sopra un foglio o il lavandino per raccogliere i ritagli']
    },
    'Türe/Fenster putzen': {
      de: ['Zuerst Staub mit feuchtem Tuch von Rahmen und Falzen wischen', 'Glasreiniger einsprühen und in S-Bahnen mit dem Abzieher von oben nach unten ziehen', 'Abzieher nach jedem Zug abwischen', 'Ränder mit Mikrofasertuch nachpolieren, nicht in der prallen Sonne putzen'],
      en: ['Wipe dust from frames and grooves with a damp cloth first', 'Spray glass cleaner and pull a squeegee top to bottom in S-strokes', 'Wipe the squeegee after every pass', 'Polish the edges with microfiber – and avoid cleaning in direct sun'],
      es: ['Primero quita el polvo de marcos y ranuras con un paño húmedo', 'Rocía limpiacristales y pasa la rasqueta de arriba abajo en forma de S', 'Limpia la rasqueta tras cada pasada', 'Pule los bordes con microfibra; no limpies a pleno sol'],
      el: ['Πρώτα σκούπισε τη σκόνη από κάσες και αυλάκια με υγρό πανί', 'Ψέκασε γυαλιστικό και τράβα τη σκούπα νερού από πάνω προς τα κάτω σε S', 'Σκούπιζε τη σκούπα νερού μετά από κάθε πέρασμα', 'Γυάλισε τις άκρες με πανί μικροϊνών – όχι με πολύ ήλιο'],
      fr: ['Essuie d\'abord la poussière des cadres et rainures avec un chiffon humide', 'Vaporise le produit vitres et tire la raclette de haut en bas en S', 'Essuie la raclette après chaque passage', 'Polis les bords à la microfibre ; évite le plein soleil'],
      it: ['Prima togli la polvere da telai e scanalature con un panno umido', 'Spruzza il detergente per vetri e passa il tergivetro dall\'alto in basso a S', 'Asciuga il tergivetro dopo ogni passata', 'Lucida i bordi con la microfibra; evita il sole diretto']
    },
    'Herd & Kühlschrank putzen': {
      de: ['Herd: Reiniger/Fettlöser aufsprühen und zehn Minuten einwirken lassen', 'In der Zeit Kühlschrank leeren, Abgelaufenes aussortieren, Fächer mit Essigwasser abwischen', 'Herd mit feuchtem Schwamm abziehen, Platten trockenreiben', 'Essen geordnet zurückstellen – Älteres nach vorn'],
      en: ['Stove: spray degreaser and let it work for ten minutes', 'Meanwhile empty the fridge, toss expired items, wipe shelves with vinegar water', 'Wipe the stove with a damp sponge and buff dry', 'Put food back in order – oldest to the front'],
      es: ['Cocina: rocía desengrasante y déjalo diez minutos', 'Mientras, vacía la nevera, tira lo caducado y limpia los estantes con agua con vinagre', 'Pasa una esponja húmeda por la cocina y seca', 'Coloca la comida ordenada: lo más antiguo, delante'],
      el: ['Κουζίνα: ψέκασε λιπαντικό και άφησέ το δέκα λεπτά', 'Στο μεταξύ άδειασε το ψυγείο, πέτα τα ληγμένα, σκούπισε τα ράφια με νερό και ξύδι', 'Πέρασε υγρό σφουγγάρι στην εστία και στέγνωσε', 'Βάλε τα τρόφιμα πίσω με σειρά – τα παλιότερα μπροστά'],
      fr: ['Cuisinière : vaporise le dégraissant et laisse agir dix minutes', 'Pendant ce temps, vide le frigo, jette le périmé, essuie les clayettes à l\'eau vinaigrée', 'Passe une éponge humide sur la cuisinière et essuie', 'Range les aliments : les plus anciens devant'],
      it: ['Piano cottura: spruzza lo sgrassatore e lascia agire dieci minuti', 'Intanto svuota il frigo, butta ciò che è scaduto, pulisci i ripiani con acqua e aceto', 'Passa una spugna umida sul piano cottura e asciuga', 'Rimetti il cibo in ordine: il più vecchio davanti']
    }
  }
};
