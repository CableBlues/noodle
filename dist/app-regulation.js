/**
 * @file app-regulation.js
 * @module RegulationStudio
 * @description
 * Evidenzbasierte Werkzeuge zur Stress-, Angst- und Nervensystem-Regulation:
 * - Geführte Atem-Pacer (Physiologischer Seufzer, Box-Breathing, 4-7-8, Kohärenz-Atmung)
 * - Sensorisches 5-4-3-2-1 Grounding und bilaterale Stimulation (EMDR-Pacing)
 * - Somatische Übungen, kognitive Defusion (ACT) und beruhigende WebAudio-Frequenzgeneratoren
 */

(function() {
  'use strict';

  // --- STATE ---
  let activeRegulationTab = 'reset'; // 'reset', 'grounding', 'somatic', 'mind', 'audio', 'crisis'
  let activeBreathPattern = 'sigh'; // 'sigh', 'box', 'relax478', 'coherence', 'energize'
  let breathTimer = null;
  let breathCyclesCompleted = 0;
  let isPacerRunning = false;
  let bilateralInterval = null;
  let bilateralSide = 'left';
  let isBilateralRunning = false;
  let shakeInterval = null;
  let shakeTimeRemaining = 60;
  let isShakeRunning = false;
  let audioContext = null;
  let activeAudioOsc = null;
  let activeAudioGain = null;
  let activeAudioType = null;
  let preDistressScore = null;
  let postDistressScore = null;
  let groundingStep = 1;

  // --- BREATH PATTERNS DEFINITIONS ---
  const BREATH_PATTERNS = {
    sigh: {
      id: 'sigh',
      name: 'Physiologischer Seufzer',
      subtitle: 'Stanford Huberman • Akut-Beruhigung in 60s',
      phases: [
        { label: 'Tief durch die Nase einatmen', sub: 'Phase 1/3', duration: 2500, scale: 1.35, color: 'rgba(20, 184, 166, 0.9)', bg: 'rgba(20, 184, 166, 0.2)' },
        { label: 'Kurz oben nachatmen!', sub: 'Phase 2/3 (Top-up)', duration: 1200, scale: 1.55, color: 'rgba(137, 207, 240, 1)', bg: 'rgba(137, 207, 240, 0.25)' },
        { label: 'Langsam durch den Mund ausatmen', sub: 'Phase 3/3 (Loslassen)', duration: 6500, scale: 0.85, color: 'rgba(168, 85, 247, 0.7)', bg: 'rgba(168, 85, 247, 0.1)' }
      ]
    },
    box: {
      id: 'box',
      name: 'Box Breathing (4-4-4-4)',
      subtitle: 'Navy SEALs • Fokus, Klarheit & Gelassenheit',
      phases: [
        { label: 'Einatmen (4s)', sub: 'Durch die Nase', duration: 4000, scale: 1.45, color: 'rgba(56, 189, 248, 0.9)', bg: 'rgba(56, 189, 248, 0.2)' },
        { label: 'Halten (4s)', sub: 'Lunge gefüllt halten', duration: 4000, scale: 1.45, color: 'rgba(234, 179, 8, 0.9)', bg: 'rgba(234, 179, 8, 0.2)' },
        { label: 'Ausatmen (4s)', sub: 'Gleichmäßig ausströmen lassen', duration: 4000, scale: 0.85, color: 'rgba(168, 85, 247, 0.8)', bg: 'rgba(168, 85, 247, 0.15)' },
        { label: 'Halten (4s)', sub: 'In der Leere entspannen', duration: 4000, scale: 0.85, color: 'rgba(234, 179, 8, 0.9)', bg: 'rgba(234, 179, 8, 0.2)' }
      ]
    },
    relax478: {
      id: 'relax478',
      name: '4-7-8 Einschlaf-Atmung',
      subtitle: 'Dr. Andrew Weil • Parasympathikus & Tiefenentspannung',
      phases: [
        { label: 'Sanft Einatmen (4s)', sub: 'Nase', duration: 4000, scale: 1.4, color: 'rgba(20, 184, 166, 0.9)', bg: 'rgba(20, 184, 166, 0.2)' },
        { label: 'Atem sanft Anhalten (7s)', sub: 'Vollkommene Stille', duration: 7000, scale: 1.4, color: 'rgba(99, 102, 241, 0.9)', bg: 'rgba(99, 102, 241, 0.2)' },
        { label: 'Lange Ausatmen (8s)', sub: 'Mit leisem Rauschen durch den Mund', duration: 8000, scale: 0.8, color: 'rgba(217, 70, 239, 0.8)', bg: 'rgba(217, 70, 239, 0.15)' }
      ]
    },
    coherence: {
      id: 'coherence',
      name: 'Herz-Kohärenz (5.5s - 5.5s)',
      subtitle: 'Resonanzatmung • Maximale Herzratenvariabilität (HRV)',
      phases: [
        { label: 'Fließend Einatmen (5.5s)', sub: 'Sanfter Atemstrom', duration: 5500, scale: 1.5, color: 'rgba(16, 185, 129, 0.9)', bg: 'rgba(16, 185, 129, 0.2)' },
        { label: 'Fließend Ausatmen (5.5s)', sub: 'Vollkommen loslassen', duration: 5500, scale: 0.85, color: 'rgba(6, 182, 212, 0.9)', bg: 'rgba(6, 182, 212, 0.15)' }
      ]
    }
  };

  // --- TRANSLATIONS FOR REGULATION STUDIO ---
  const REGULATION_TEXTS = {
    de: {
      title: "Innere Ruhe & Somatische Regulation",
      subtitle: "Neurobiologisch fundierte Methoden zur Beruhigung des vegetativen Nervensystems",
      tab_reset: "🚨 Akut-Reset & Atmung",
      tab_grounding: "⚓ Erdung (5-4-3-2-1)",
      tab_somatic: "🌊 Körper-Release",
      tab_mind: "🧠 Beruhigender Dialog",
      tab_audio: "🎵 Bio-Resonanz (432Hz)",
      tab_crisis: "🤝 Notfall-Hilfe",
      
      sigh_title: "Physiologischer Seufzer (Stanford Neuroscience)",
      sigh_desc: "Die biologisch schnellste Methode, um die Herzfrequenz zu senken und das Alarmsystem im Gehirn herunterzufahren.",
      sigh_step1: "1. Tief durch die Nase einatmen",
      sigh_step2: "2. Oben noch einen kurzen Hauch Luft nachziehen!",
      sigh_step3: "3. Sehr langsam und lang durch den Mund ausatmen (wie durch einen Strohhalm)",
      sigh_btn_start: "Geführten Atem-Pacer starten",
      sigh_btn_stop: "Atem-Pacer pausieren",
      
      bilateral_title: "Bilaterale Stimulation / Schmetterlings-Umarmung",
      bilateral_desc: "Kreuzweise sanftes Klopfen auf die Schlüsselbeine oder Oberschenkel. Bringt beide Gehirnhälften wieder in Gleichgewicht.",
      bilateral_left: "LINKS",
      bilateral_right: "RECHTS",
      bilateral_start: "Rhythmus starten",
      bilateral_stop: "Rhythmus anhalten",
      
      tipp_title: "TIPP-Kältereiz (Taucher-Reflex / DBT)",
      tipp_desc: "Kaltes Wasser auf Gesicht oder Nacken löst sofort den Säugetier-Tauchreflex aus und senkt den Puls innerhalb von 30 Sekunden.",
      tipp_step1: "• Nimm einen kalten Waschlappen oder kühles Wasser",
      tipp_step2: "• Lege es auf Stirn, Wangen und Schläfen",
      tipp_step3: "• Halte für 15-20 Sekunden sanft die Luft an und beuge dich leicht vor",
      
      grounding_title: "Sensorisches 5-4-3-2-1 Grounding",
      grounding_intro: "Bringe dein Bewusstsein zurück ins Hier und Jetzt. Nimm dir für jeden Sinn bewusst Zeit.",
      ground_5: "5 DINGE SEHEN 👀",
      ground_5_text: "Schau dich um: Finde 5 Gegenstände mit einer bestimmten Farbe oder Form.",
      ground_4: "4 DINGE SPÜREN ✋",
      ground_4_text: "Fühle 4 reale Texturen: Kleidung, Stuhllehne, Tischkante, den Boden unter deinen Füßen.",
      ground_3: "3 DINGE HÖREN 👂",
      ground_3_text: "Schließe kurz die Augen: Lausche auf 3 Geräusche im Raum oder von draußen.",
      ground_2: "2 DINGE RIECHEN 👃",
      ground_2_text: "Atme bewusst ein: Nimm 2 Gerüche wahr (Raumluft, Kleidung, Kaffee, Seife).",
      ground_1: "1 DING SCHMECKEN 👅",
      ground_1_text: "Fokussiere den Geschmack im Mund oder nimm einen achtsamen Schluck kühles Wasser.",
      ground_next: "Weiter",
      ground_restart: "Neu starten",
      
      shake_title: "Neurogenes Ausschütteln (60s Shake-Out)",
      shake_desc: "Tiere zittern nach Stress instinktiv, um Adrenalin aus den Muskeln abzutransportieren. Schüttle sanft Hände, Arme und Beine aus.",
      shake_start: "60s Timer starten",
      shake_running: "Schüttle Hände, Schultern und Beine locker aus...",
      shake_done: "Wunderbar! Spüre jetzt das leichte Kribbeln und die Entlastung.",
      
      pmr_title: "Mikro-PMR (Progressive Muskelentspannung)",
      pmr_desc: "Kurzes, starkes Anspannen für 5 Sekunden, gefolgt von tiefem Loslassen.",
      pmr_step1: "Schultern zu den Ohren hochziehen & fest anspannen (5s)...",
      pmr_step2: "Komplett fallen lassen und das plötzliche Gefühl von Schwere spüren (15s).",
      
      mind_title: "Validierende Leitsätze bei Anspannung & Panik",
      mind_desc: "Erinnere deinen Verstand daran, dass Anspannung eine natürliche körperliche Reaktion ist, die von selbst wieder abebbt.",
      reassurance_1: "„Mein Körper schlägt gerade falschen Alarm. Es fühlt sich unangenehm an, ist aber nicht gefährlich.“",
      reassurance_2: "„Die Adrenalinwelle hat ihren biologischen Höhepunkt nach ca. 3 Minuten. Sie flacht jetzt bereits ab.“",
      reassurance_3: "„Ich muss diesen Zustand jetzt nicht bekämpfen. Ich lasse ihn da sein, während mein Nervensystem sich beruhigt.“",
      reassurance_4: "„Ich bin hier, ich atme, ich bin in Sicherheit.“",
      
      sud_title: "Spannungsskala (SUD 1–10)",
      sud_label: "Wie hoch ist dein Anspannungslevel aktuell?",
      sud_calm: "1 (Sehr ruhig)",
      sud_intense: "10 (Maximale Anspannung)",
      sud_saved_pre: "Ausgangswert erfasst: Level",
      sud_saved_post: "Aktueller Wert: Level",
      sud_improvement: "Großartig! Dein Nervensystem hat sich messbar beruhigt.",
      
      audio_title: "Neuroakustische Frequenzen & Resonanz",
      audio_desc: "Sanfte Schwingungen zur Stimulation von Alphawellen (Entspannung) und Thetawellen (Tiefenruhe).",
      audio_432: "432 Hz Solfeggio (Natürliche Harmonie & Erdung)",
      audio_theta: "6 Hz Theta Binaural (Tiefe Beruhigung)",
      audio_ocean: "Somatic Ocean Wave (Weite & Rhythmus)",
      audio_play: "Frequenz abspielen",
      audio_stop: "Stopp",
      
      crisis_title: "Kostenfreie & Anonyme Hilfsangebote",
      crisis_desc: "Wenn du dich überwältigt fühlst oder jemanden zum Reden brauchst, bist du nicht allein:",
      crisis_de_phone1: "TelefonSeelsorge (kostenfrei, 24/7): 0800 111 0 111 oder 0800 111 0 222",
      crisis_de_phone2: "Nummer gegen Kummer (für junge Menschen): 116 111",
      crisis_de_chat: "Online-Beratung & Chat: www.telefonseelsorge.de",
      crisis_at: "Österreich: 142 (Telefonseelsorge)",
      crisis_ch: "Schweiz: 143 (Die Dargebotene Hand)",
      crisis_intl: "International / Europaweiter Notruf: 112 (Notfall)"
    },
    en: {
      title: "Inner Peace & Somatic Regulation",
      subtitle: "Neurobiologically grounded practices to calm the autonomic nervous system",
      tab_reset: "🚨 Acute Reset & Breathing",
      tab_grounding: "⚓ Grounding (5-4-3-2-1)",
      tab_somatic: "🌊 Body Release",
      tab_mind: "🧠 Reassuring Dialogue",
      tab_audio: "🎵 Bio-Resonance (432Hz)",
      tab_crisis: "🤝 Crisis Support",
      
      sigh_title: "Physiological Sigh (Stanford Neuroscience)",
      sigh_desc: "The fastest biological way to lower heart rate and down-regulate autonomic arousal.",
      sigh_step1: "1. Deep inhale through the nose",
      sigh_step2: "2. Take a quick sharp top-up sip of air at the peak!",
      sigh_step3: "3. Long, slow, relaxed exhale through the mouth",
      sigh_btn_start: "Start Guided Breath Pacer",
      sigh_btn_stop: "Pause Breath Pacer",
      
      bilateral_title: "Bilateral Stimulation / Butterfly Hug",
      bilateral_desc: "Gentle alternate tapping across your chest or thighs. Rebalances both brain hemispheres.",
      bilateral_left: "LEFT",
      bilateral_right: "RIGHT",
      bilateral_start: "Start Rhythm",
      bilateral_stop: "Stop Rhythm",
      
      tipp_title: "TIPP Cold Water Dive Reflex (DBT)",
      tipp_desc: "Cold water on your face triggers the mammalian dive reflex, activating the vagus nerve in under 30 seconds.",
      tipp_step1: "• Get a cold damp cloth or cold water",
      tipp_step2: "• Place gently over forehead, eyes, and cheeks",
      tipp_step3: "• Hold breath gently for 15-20 seconds and lean forward slightly",
      
      grounding_title: "5-4-3-2-1 Sensory Grounding",
      grounding_intro: "Bring your awareness back to the safety of the present moment.",
      ground_5: "5 THINGS TO SEE 👀",
      ground_5_text: "Look around: Identify 5 objects with a specific shape or color.",
      ground_4: "4 THINGS TO FEEL ✋",
      ground_4_text: "Touch 4 distinct textures: Clothing, table surface, chair, feet on ground.",
      ground_3: "3 THINGS TO HEAR 👂",
      ground_3_text: "Listen carefully: Pick out 3 distinct sounds near or far.",
      ground_2: "2 THINGS TO SMELL 👃",
      ground_2_text: "Breathe in: Notice 2 subtle scents (air, coffee, fabric, soap).",
      ground_1: "1 THING TO TASTE 👅",
      ground_1_text: "Notice any taste in your mouth or take a mindful sip of water.",
      ground_next: "Next",
      ground_restart: "Restart",
      
      shake_title: "Neurogenic Shake-Out (60s Release)",
      shake_desc: "Shake out excess adrenaline from hands, arms, and legs just like animals do to release stress.",
      shake_start: "Start 60s Timer",
      shake_running: "Loosely shake out your hands, shoulders, and legs...",
      shake_done: "Wonderful! Notice the subtle tingling and release in your body.",
      
      pmr_title: "Micro-PMR (Progressive Muscle Relaxation)",
      pmr_desc: "Tense tightly for 5 seconds, then completely release into deep softness.",
      pmr_step1: "Shrug shoulders high up to ears & squeeze tight (5s)...",
      pmr_step2: "Drop shoulders completely and feel the sudden heavy warmth (15s).",
      
      mind_title: "Compassionate De-escalation Self-Talk",
      mind_desc: "Remind your rational mind that intense arousal is a temporary biological wave.",
      reassurance_1: "“My body is sounding a false alarm. It is uncomfortable, but I am completely safe.”",
      reassurance_2: "“Adrenaline waves naturally peak within 3 minutes. It is already starting to subside.”",
      reassurance_3: "“I don't need to fight this sensation. I can let it be while my system calms itself.”",
      reassurance_4: "“I am here. I am breathing. I am safe in this moment.”",
      
      sud_title: "Distress Thermometer (SUD 1–10)",
      sud_label: "How intense is your tension right now?",
      sud_calm: "1 (Very calm)",
      sud_intense: "10 (Extreme arousal)",
      sud_saved_pre: "Baseline recorded: Level",
      sud_saved_post: "Current level: Level",
      sud_improvement: "Great job! Your nervous system has noticeably settled.",
      
      audio_title: "Neuroacoustic Healing Frequencies",
      audio_desc: "Gentle acoustic tones designed to stimulate alpha and theta brainwave coherence.",
      audio_432: "432 Hz Solfeggio (Natural Grounding Harmonic)",
      audio_theta: "6 Hz Theta Binaural (Deep Sedation)",
      audio_ocean: "Somatic Ocean Wave (Rhythm & Flow)",
      audio_play: "Play Frequency",
      audio_stop: "Stop",
      
      crisis_title: "Free, Confidential & 24/7 Crisis Support",
      crisis_desc: "If you feel overwhelmed and need someone to listen, compassionate help is always available:",
      crisis_de_phone1: "US/Canada: 988 (Suicide & Crisis Lifeline)",
      crisis_de_phone2: "UK: 111 (NHS Mental Health) or 116 123 (Samaritans)",
      crisis_de_chat: "Crisis Text Line: Text HOME to 741741",
      crisis_at: "International: Befrienders Worldwide (befrienders.org)",
      crisis_ch: "Europe Emergency: 112",
      crisis_intl: "You are not alone. Reaching out is a sign of strength."
    },
    fr: {
      title: "Paix intérieure & régulation somatique",
      subtitle: "Pratiques fondées sur les neurosciences pour apaiser le système nerveux autonome",
      tab_reset: "🚨 Reset d'urgence & respiration",
      tab_grounding: "⚓ Ancrage (5-4-3-2-1)",
      tab_somatic: "🌊 Détente du corps",
      tab_mind: "🧠 Dialogue rassurant",
      tab_audio: "🎵 Bio-résonance (432 Hz)",
      tab_crisis: "🤝 Aide en cas de crise",
      sigh_title: "Soupir physiologique (Stanford Neuroscience)",
      sigh_desc: "La façon biologique la plus rapide de ralentir le cœur et de calmer l'alarme du système nerveux.",
      sigh_step1: "1. Inspire profondément par le nez",
      sigh_step2: "2. Ajoute une petite inspiration courte tout en haut !",
      sigh_step3: "3. Expire très lentement et longuement par la bouche",
      sigh_btn_start: "Démarrer le guide respiratoire",
      sigh_btn_stop: "Mettre le guide en pause",
      bilateral_title: "Stimulation bilatérale / étreinte du papillon",
      bilateral_desc: "Tapote doucement en alternance sur la poitrine ou les cuisses. Rééquilibre les deux hémisphères du cerveau.",
      bilateral_left: "GAUCHE",
      bilateral_right: "DROITE",
      bilateral_start: "Démarrer le rythme",
      bilateral_stop: "Arrêter le rythme",
      tipp_title: "TIPP : réflexe de plongée à l'eau froide (TCD)",
      tipp_desc: "L'eau froide sur le visage déclenche le réflexe de plongée et active le nerf vague en moins de 30 secondes.",
      tipp_step1: "• Prends un linge froid et humide ou de l'eau froide",
      tipp_step2: "• Pose-le doucement sur le front, les yeux et les joues",
      tipp_step3: "• Retiens doucement ton souffle 15 à 20 secondes en te penchant un peu en avant",
      grounding_title: "Ancrage sensoriel 5-4-3-2-1",
      grounding_intro: "Ramène ton attention vers la sécurité du moment présent.",
      ground_5: "5 CHOSES À VOIR 👀",
      ground_5_text: "Regarde autour de toi : repère 5 objets d'une forme ou d'une couleur précise.",
      ground_4: "4 CHOSES À TOUCHER ✋",
      ground_4_text: "Touche 4 textures : vêtements, table, chaise, pieds sur le sol.",
      ground_3: "3 CHOSES À ENTENDRE 👂",
      ground_3_text: "Écoute attentivement : repère 3 sons, proches ou lointains.",
      ground_2: "2 CHOSES À SENTIR 👃",
      ground_2_text: "Respire : remarque 2 odeurs discrètes (air, café, tissu, savon).",
      ground_1: "1 CHOSE À GOÛTER 👅",
      ground_1_text: "Remarque le goût dans ta bouche ou bois lentement une gorgée d'eau.",
      ground_next: "Suivant",
      ground_restart: "Recommencer",
      shake_title: "Secouement neurogène (60 s)",
      shake_desc: "Secoue l'excès d'adrénaline des mains, des bras et des jambes, comme le font les animaux pour évacuer le stress.",
      shake_start: "Lancer le minuteur de 60 s",
      shake_running: "Secoue doucement les mains, les épaules et les jambes...",
      shake_done: "Très bien ! Remarque les fourmillements et la détente dans ton corps.",
      pmr_title: "Micro-relaxation musculaire progressive",
      pmr_desc: "Contracte fort pendant 5 secondes, puis relâche complètement.",
      pmr_step1: "Hausse les épaules jusqu'aux oreilles et serre fort (5 s)...",
      pmr_step2: "Laisse tomber les épaules d'un coup et sens la chaleur lourde (15 s).",
      mind_title: "Dialogue intérieur bienveillant",
      mind_desc: "Rappelle à ta raison qu'une forte excitation est une vague biologique passagère.",
      reassurance_1: "« Mon corps déclenche une fausse alarme. C'est désagréable, mais je suis en sécurité. »",
      reassurance_2: "« Les vagues d'adrénaline atteignent leur sommet en 3 minutes environ. Ça commence déjà à diminuer. »",
      reassurance_3: "« Je n'ai pas besoin de lutter contre cette sensation. Je peux la laisser être pendant que mon corps se calme. »",
      reassurance_4: "« Je suis ici. Je respire. Je suis en sécurité en ce moment. »",
      sud_title: "Thermomètre de détresse (SUD 1–10)",
      sud_label: "Quelle est l'intensité de ta tension en ce moment ?",
      sud_calm: "1 (Très calme)",
      sud_intense: "10 (Agitation extrême)",
      sud_saved_pre: "Niveau de départ enregistré : niveau",
      sud_saved_post: "Niveau actuel : niveau",
      sud_improvement: "Bravo ! Ton système nerveux s'est nettement apaisé.",
      audio_title: "Fréquences sonores apaisantes",
      audio_desc: "Sons doux conçus pour favoriser la cohérence des ondes cérébrales alpha et thêta.",
      audio_432: "432 Hz Solfège (harmonique d'ancrage naturel)",
      audio_theta: "6 Hz Thêta binaural (détente profonde)",
      audio_ocean: "Vague océanique somatique (rythme & flux)",
      audio_play: "Lancer la fréquence",
      audio_stop: "Arrêter",
      crisis_title: "Aide gratuite, confidentielle et disponible 24 h/24",
      crisis_desc: "Si tu te sens submergé(e) et que tu as besoin d'être écouté(e), de l'aide existe toujours :",
      crisis_de_phone1: "France : 3114, prévention du suicide (24 h/24, 7 j/7, gratuit)",
      crisis_de_phone2: "Urgences en Europe : 112",
      crisis_de_chat: "Dans le monde : Befrienders Worldwide (befrienders.org)",
      crisis_at: "Dans le monde : Befrienders Worldwide (befrienders.org)",
      crisis_ch: "Urgences en Europe : 112",
      crisis_intl: "Tu n'es pas seul(e). Demander de l'aide est un signe de force."
    },
    es: {
      title: "Calma interior y regulación somática",
      subtitle: "Prácticas basadas en la neurociencia para calmar el sistema nervioso autónomo",
      tab_reset: "🚨 Reinicio de urgencia y respiración",
      tab_grounding: "⚓ Anclaje (5-4-3-2-1)",
      tab_somatic: "🌊 Liberación corporal",
      tab_mind: "🧠 Diálogo tranquilizador",
      tab_audio: "🎵 Biorresonancia (432 Hz)",
      tab_crisis: "🤝 Ayuda en crisis",
      sigh_title: "Suspiro fisiológico (Stanford Neuroscience)",
      sigh_desc: "La forma biológica más rápida de bajar el pulso y calmar la alarma del sistema nervioso.",
      sigh_step1: "1. Inhala profundamente por la nariz",
      sigh_step2: "2. ¡Añade una pequeña inhalación corta arriba del todo!",
      sigh_step3: "3. Exhala muy despacio y largo por la boca",
      sigh_btn_start: "Iniciar guía de respiración",
      sigh_btn_stop: "Pausar guía de respiración",
      bilateral_title: "Estimulación bilateral / abrazo de la mariposa",
      bilateral_desc: "Toca suavemente de forma alterna el pecho o los muslos. Reequilibra ambos hemisferios cerebrales.",
      bilateral_left: "IZQUIERDA",
      bilateral_right: "DERECHA",
      bilateral_start: "Iniciar ritmo",
      bilateral_stop: "Detener ritmo",
      tipp_title: "TIPP: reflejo de inmersión con agua fría (TDC)",
      tipp_desc: "El agua fría en la cara activa el reflejo de inmersión y el nervio vago en menos de 30 segundos.",
      tipp_step1: "• Toma un paño frío y húmedo o agua fría",
      tipp_step2: "• Colócalo suavemente sobre la frente, los ojos y las mejillas",
      tipp_step3: "• Aguanta la respiración suavemente 15–20 segundos inclinándote un poco hacia delante",
      grounding_title: "Anclaje sensorial 5-4-3-2-1",
      grounding_intro: "Devuelve tu atención a la seguridad del momento presente.",
      ground_5: "5 COSAS QUE VER 👀",
      ground_5_text: "Mira a tu alrededor: identifica 5 objetos con una forma o un color concretos.",
      ground_4: "4 COSAS QUE TOCAR ✋",
      ground_4_text: "Toca 4 texturas: la ropa, la mesa, la silla, los pies en el suelo.",
      ground_3: "3 COSAS QUE OÍR 👂",
      ground_3_text: "Escucha con atención: distingue 3 sonidos, cercanos o lejanos.",
      ground_2: "2 COSAS QUE OLER 👃",
      ground_2_text: "Respira: nota 2 olores suaves (aire, café, tela, jabón).",
      ground_1: "1 COSA QUE SABOREAR 👅",
      ground_1_text: "Nota cualquier sabor en tu boca o toma un sorbo de agua con calma.",
      ground_next: "Siguiente",
      ground_restart: "Reiniciar",
      shake_title: "Sacudida neurogénica (60 s)",
      shake_desc: "Sacude el exceso de adrenalina de manos, brazos y piernas, como hacen los animales para soltar el estrés.",
      shake_start: "Iniciar temporizador de 60 s",
      shake_running: "Sacude suavemente las manos, los hombros y las piernas...",
      shake_done: "¡Muy bien! Nota el hormigueo y la liberación en tu cuerpo.",
      pmr_title: "Micro-relajación muscular progresiva",
      pmr_desc: "Tensa con fuerza durante 5 segundos y luego suelta por completo.",
      pmr_step1: "Sube los hombros hasta las orejas y aprieta fuerte (5 s)...",
      pmr_step2: "Deja caer los hombros del todo y siente el calor pesado (15 s).",
      mind_title: "Diálogo interno compasivo",
      mind_desc: "Recuerda a tu mente racional que la activación intensa es una ola biológica pasajera.",
      reassurance_1: "«Mi cuerpo está dando una falsa alarma. Es incómodo, pero estoy completamente a salvo.»",
      reassurance_2: "«Las olas de adrenalina llegan a su punto máximo en unos 3 minutos. Ya está empezando a bajar.»",
      reassurance_3: "«No necesito luchar contra esta sensación. Puedo dejarla estar mientras mi cuerpo se calma.»",
      reassurance_4: "«Estoy aquí. Estoy respirando. Estoy a salvo en este momento.»",
      sud_title: "Termómetro de malestar (SUD 1–10)",
      sud_label: "¿Qué tan intensa es tu tensión ahora mismo?",
      sud_calm: "1 (Muy tranquilo/a)",
      sud_intense: "10 (Agitación extrema)",
      sud_saved_pre: "Nivel inicial registrado: nivel",
      sud_saved_post: "Nivel actual: nivel",
      sud_improvement: "¡Bien hecho! Tu sistema nervioso se ha calmado notablemente.",
      audio_title: "Frecuencias sonoras relajantes",
      audio_desc: "Tonos suaves pensados para favorecer la coherencia de las ondas cerebrales alfa y theta.",
      audio_432: "432 Hz Solfeggio (armónico natural de anclaje)",
      audio_theta: "6 Hz Theta binaural (relajación profunda)",
      audio_ocean: "Ola oceánica somática (ritmo y flujo)",
      audio_play: "Reproducir frecuencia",
      audio_stop: "Detener",
      crisis_title: "Ayuda gratuita, confidencial y las 24 horas",
      crisis_desc: "Si te sientes desbordado/a y necesitas que alguien te escuche, siempre hay ayuda disponible:",
      crisis_de_phone1: "España: 024, línea de atención a la conducta suicida (24 horas, gratuita)",
      crisis_de_phone2: "Emergencias en Europa: 112",
      crisis_de_chat: "En el mundo: Befrienders Worldwide (befrienders.org)",
      crisis_at: "En el mundo: Befrienders Worldwide (befrienders.org)",
      crisis_ch: "Emergencias en Europa: 112",
      crisis_intl: "No estás solo/a. Pedir ayuda es una muestra de fortaleza."
    },
    it: {
      title: "Calma interiore e regolazione somatica",
      subtitle: "Pratiche basate sulle neuroscienze per calmare il sistema nervoso autonomo",
      tab_reset: "🚨 Reset d'urgenza e respiro",
      tab_grounding: "⚓ Radicamento (5-4-3-2-1)",
      tab_somatic: "🌊 Rilascio del corpo",
      tab_mind: "🧠 Dialogo rassicurante",
      tab_audio: "🎵 Bio-risonanza (432 Hz)",
      tab_crisis: "🤝 Aiuto in caso di crisi",
      sigh_title: "Sospiro fisiologico (Stanford Neuroscience)",
      sigh_desc: "Il modo biologico più rapido per rallentare il battito e calmare l'allarme del sistema nervoso.",
      sigh_step1: "1. Inspira profondamente dal naso",
      sigh_step2: "2. Aggiungi un piccolo sorso d'aria in cima!",
      sigh_step3: "3. Espira molto lentamente e a lungo dalla bocca",
      sigh_btn_start: "Avvia la guida al respiro",
      sigh_btn_stop: "Metti in pausa la guida al respiro",
      bilateral_title: "Stimolazione bilaterale / abbraccio della farfalla",
      bilateral_desc: "Tamburella dolcemente in modo alternato sul petto o sulle cosce. Riequilibra i due emisferi del cervello.",
      bilateral_left: "SINISTRA",
      bilateral_right: "DESTRA",
      bilateral_start: "Avvia il ritmo",
      bilateral_stop: "Ferma il ritmo",
      tipp_title: "TIPP: riflesso di immersione con acqua fredda (DBT)",
      tipp_desc: "L'acqua fredda sul viso attiva il riflesso di immersione e il nervo vago in meno di 30 secondi.",
      tipp_step1: "• Prendi un panno freddo e umido o dell'acqua fredda",
      tipp_step2: "• Appoggialo delicatamente su fronte, occhi e guance",
      tipp_step3: "• Trattieni piano il respiro per 15–20 secondi, inclinandoti un po' in avanti",
      grounding_title: "Radicamento sensoriale 5-4-3-2-1",
      grounding_intro: "Riporta l'attenzione alla sicurezza del momento presente.",
      ground_5: "5 COSE DA VEDERE 👀",
      ground_5_text: "Guardati intorno: individua 5 oggetti con una forma o un colore preciso.",
      ground_4: "4 COSE DA TOCCARE ✋",
      ground_4_text: "Tocca 4 superfici diverse: vestiti, tavolo, sedia, piedi sul pavimento.",
      ground_3: "3 COSE DA ASCOLTARE 👂",
      ground_3_text: "Ascolta con attenzione: distingui 3 suoni, vicini o lontani.",
      ground_2: "2 COSE DA ANNUSARE 👃",
      ground_2_text: "Respira: nota 2 odori delicati (aria, caffè, tessuto, sapone).",
      ground_1: "1 COSA DA ASSAPORARE 👅",
      ground_1_text: "Nota il sapore che hai in bocca oppure bevi con calma un sorso d'acqua.",
      ground_next: "Avanti",
      ground_restart: "Ricomincia",
      shake_title: "Scuotimento neurogeno (60 s)",
      shake_desc: "Scuoti via l'adrenalina in eccesso da mani, braccia e gambe, come fanno gli animali per scaricare lo stress.",
      shake_start: "Avvia il timer di 60 s",
      shake_running: "Scuoti dolcemente mani, spalle e gambe...",
      shake_done: "Benissimo! Nota il formicolio e il rilascio nel tuo corpo.",
      pmr_title: "Micro-rilassamento muscolare progressivo",
      pmr_desc: "Contrai forte per 5 secondi, poi rilascia completamente.",
      pmr_step1: "Alza le spalle fino alle orecchie e stringi forte (5 s)...",
      pmr_step2: "Lascia cadere le spalle del tutto e senti il calore pesante (15 s).",
      mind_title: "Dialogo interiore compassionevole",
      mind_desc: "Ricorda alla tua mente razionale che l'attivazione intensa è un'onda biologica passeggera.",
      reassurance_1: "«Il mio corpo sta dando un falso allarme. È sgradevole, ma sono al sicuro.»",
      reassurance_2: "«Le ondate di adrenalina raggiungono il picco in circa 3 minuti. Sta già iniziando a calare.»",
      reassurance_3: "«Non devo combattere questa sensazione. Posso lasciarla stare mentre il mio corpo si calma.»",
      reassurance_4: "«Sono qui. Sto respirando. In questo momento sono al sicuro.»",
      sud_title: "Termometro del disagio (SUD 1–10)",
      sud_label: "Quanto è intensa la tua tensione adesso?",
      sud_calm: "1 (Molto calmo/a)",
      sud_intense: "10 (Agitazione estrema)",
      sud_saved_pre: "Livello iniziale registrato: livello",
      sud_saved_post: "Livello attuale: livello",
      sud_improvement: "Bravo/a! Il tuo sistema nervoso si è calmato in modo evidente.",
      audio_title: "Frequenze sonore rilassanti",
      audio_desc: "Toni dolci pensati per favorire la coerenza delle onde cerebrali alfa e theta.",
      audio_432: "432 Hz Solfeggio (armonica naturale di radicamento)",
      audio_theta: "6 Hz Theta binaurale (rilassamento profondo)",
      audio_ocean: "Onda oceanica somatica (ritmo e flusso)",
      audio_play: "Riproduci frequenza",
      audio_stop: "Ferma",
      crisis_title: "Aiuto gratuito, riservato e attivo 24 ore su 24",
      crisis_desc: "Se ti senti sopraffatto/a e hai bisogno di essere ascoltato/a, un aiuto è sempre disponibile:",
      crisis_de_phone1: "Telefono Amico Italia: 02 2327 2327 (ogni giorno, di solito 9–24)",
      crisis_de_phone2: "Telefono Azzurro: 19696 (24 ore su 24, gratuito)",
      crisis_de_chat: "Nel mondo: Befrienders Worldwide (befrienders.org)",
      crisis_at: "Nel mondo: Befrienders Worldwide (befrienders.org)",
      crisis_ch: "Emergenze in Europa: 112",
      crisis_intl: "Non sei solo/a. Chiedere aiuto è un segno di forza."
    },
    el: {
      title: "Εσωτερική ηρεμία & σωματική ρύθμιση",
      subtitle: "Πρακτικές βασισμένες στη νευροεπιστήμη για την ηρεμία του αυτόνομου νευρικού συστήματος",
      tab_reset: "🚨 Άμεση επαναφορά & αναπνοή",
      tab_grounding: "⚓ Γείωση (5-4-3-2-1)",
      tab_somatic: "🌊 Χαλάρωση σώματος",
      tab_mind: "🧠 Καθησυχαστικός διάλογος",
      tab_audio: "🎵 Βιοσυντονισμός (432 Hz)",
      tab_crisis: "🤝 Βοήθεια σε κρίση",
      sigh_title: "Φυσιολογικός αναστεναγμός (Stanford Neuroscience)",
      sigh_desc: "Ο πιο γρήγορος βιολογικός τρόπος να πέσουν οι παλμοί και να ηρεμήσει ο συναγερμός του νευρικού συστήματος.",
      sigh_step1: "1. Εισπνεύστε βαθιά από τη μύτη",
      sigh_step2: "2. Προσθέστε μια μικρή, σύντομη εισπνοή στην κορύφωση!",
      sigh_step3: "3. Εκπνεύστε πολύ αργά και μακριά από το στόμα",
      sigh_btn_start: "Έναρξη καθοδηγούμενης αναπνοής",
      sigh_btn_stop: "Παύση καθοδηγούμενης αναπνοής",
      bilateral_title: "Αμφίπλευρη διέγερση / αγκαλιά της πεταλούδας",
      bilateral_desc: "Χτυπήστε ήπια και εναλλάξ το στήθος ή τους μηρούς. Εξισορροπεί τα δύο ημισφαίρια του εγκεφάλου.",
      bilateral_left: "ΑΡΙΣΤΕΡΑ",
      bilateral_right: "ΔΕΞΙΑ",
      bilateral_start: "Έναρξη ρυθμού",
      bilateral_stop: "Διακοπή ρυθμού",
      tipp_title: "TIPP: αντανακλαστικό κατάδυσης με κρύο νερό (DBT)",
      tipp_desc: "Το κρύο νερό στο πρόσωπο ενεργοποιεί το αντανακλαστικό κατάδυσης και το πνευμονογαστρικό νεύρο σε λιγότερο από 30 δευτερόλεπτα.",
      tipp_step1: "• Πάρτε ένα κρύο υγρό πανί ή κρύο νερό",
      tipp_step2: "• Ακουμπήστε το απαλά στο μέτωπο, στα μάτια και στα μάγουλα",
      tipp_step3: "• Κρατήστε ήπια την αναπνοή σας για 15–20 δευτερόλεπτα, γέρνοντας λίγο μπροστά",
      grounding_title: "Αισθητηριακή γείωση 5-4-3-2-1",
      grounding_intro: "Φέρτε την προσοχή σας πίσω στην ασφάλεια της παρούσας στιγμής.",
      ground_5: "5 ΠΡΑΓΜΑΤΑ ΝΑ ΔΕΙΤΕ 👀",
      ground_5_text: "Κοιτάξτε γύρω σας: εντοπίστε 5 αντικείμενα με συγκεκριμένο σχήμα ή χρώμα.",
      ground_4: "4 ΠΡΑΓΜΑΤΑ ΝΑ ΑΓΓΙΞΕΤΕ ✋",
      ground_4_text: "Αγγίξτε 4 διαφορετικές υφές: ρούχα, τραπέζι, καρέκλα, πόδια στο έδαφος.",
      ground_3: "3 ΠΡΑΓΜΑΤΑ ΝΑ ΑΚΟΥΣΕΤΕ 👂",
      ground_3_text: "Ακούστε προσεκτικά: ξεχωρίστε 3 ήχους, κοντινούς ή μακρινούς.",
      ground_2: "2 ΠΡΑΓΜΑΤΑ ΝΑ ΜΥΡΙΣΕΤΕ 👃",
      ground_2_text: "Αναπνεύστε: προσέξτε 2 διακριτικές μυρωδιές (αέρας, καφές, ύφασμα, σαπούνι).",
      ground_1: "1 ΠΡΑΓΜΑ ΝΑ ΓΕΥΤΕΙΤΕ 👅",
      ground_1_text: "Προσέξτε τη γεύση στο στόμα σας ή πιείτε με ηρεμία μια γουλιά νερό.",
      ground_next: "Επόμενο",
      ground_restart: "Από την αρχή",
      shake_title: "Νευρογενές τίναγμα (60 δ.)",
      shake_desc: "Τινάξτε την περίσσεια αδρεναλίνης από τα χέρια, τα μπράτσα και τα πόδια, όπως κάνουν τα ζώα για να αποβάλουν το στρες.",
      shake_start: "Έναρξη χρονομέτρου 60 δ.",
      shake_running: "Τινάξτε χαλαρά τα χέρια, τους ώμους και τα πόδια σας...",
      shake_done: "Υπέροχα! Προσέξτε το ελαφρύ μούδιασμα και την αποδέσμευση στο σώμα σας.",
      pmr_title: "Μικρο-προοδευτική μυϊκή χαλάρωση",
      pmr_desc: "Σφίξτε δυνατά για 5 δευτερόλεπτα και μετά χαλαρώστε εντελώς.",
      pmr_step1: "Σηκώστε τους ώμους ως τα αυτιά και σφίξτε δυνατά (5 δ.)...",
      pmr_step2: "Αφήστε τους ώμους να πέσουν εντελώς και νιώστε τη βαριά ζεστασιά (15 δ.).",
      mind_title: "Συμπονετικός εσωτερικός διάλογος",
      mind_desc: "Υπενθυμίστε στη λογική σας ότι η έντονη διέγερση είναι ένα πρόσκαιρο βιολογικό κύμα.",
      reassurance_1: "«Το σώμα μου δίνει ψεύτικο συναγερμό. Είναι δυσάρεστο, αλλά είμαι απόλυτα ασφαλής.»",
      reassurance_2: "«Τα κύματα αδρεναλίνης κορυφώνονται μέσα σε περίπου 3 λεπτά. Ήδη αρχίζει να υποχωρεί.»",
      reassurance_3: "«Δεν χρειάζεται να παλέψω αυτή την αίσθηση. Μπορώ να την αφήσω να υπάρχει όσο το σώμα μου ηρεμεί.»",
      reassurance_4: "«Είμαι εδώ. Αναπνέω. Είμαι ασφαλής αυτή τη στιγμή.»",
      sud_title: "Θερμόμετρο δυσφορίας (SUD 1–10)",
      sud_label: "Πόσο έντονη είναι η ένταση που νιώθετε τώρα;",
      sud_calm: "1 (Πολύ ήρεμος/η)",
      sud_intense: "10 (Ακραία διέγερση)",
      sud_saved_pre: "Καταγράφηκε αρχικό επίπεδο: επίπεδο",
      sud_saved_post: "Τρέχον επίπεδο: επίπεδο",
      sud_improvement: "Μπράβο! Το νευρικό σας σύστημα έχει ηρεμήσει αισθητά.",
      audio_title: "Ηχητικές συχνότητες χαλάρωσης",
      audio_desc: "Απαλοί τόνοι που ευνοούν τη συνοχή των εγκεφαλικών κυμάτων άλφα και θήτα.",
      audio_432: "432 Hz Solfeggio (φυσική αρμονική γείωσης)",
      audio_theta: "6 Hz Θήτα διωτικό (βαθιά χαλάρωση)",
      audio_ocean: "Σωματικό κύμα ωκεανού (ρυθμός & ροή)",
      audio_play: "Αναπαραγωγή συχνότητας",
      audio_stop: "Διακοπή",
      crisis_title: "Δωρεάν, εμπιστευτική βοήθεια όλο το 24ωρο",
      crisis_desc: "Αν νιώθετε συντριπτικά και χρειάζεστε κάποιον να σας ακούσει, υπάρχει πάντα βοήθεια:",
      crisis_de_phone1: "Ελλάδα: 1018, γραμμή παρέμβασης για την αυτοκτονία (24 ώρες, ανώνυμα)",
      crisis_de_phone2: "Έκτακτη ανάγκη στην Ευρώπη: 112",
      crisis_de_chat: "Διεθνώς: Befrienders Worldwide (befrienders.org)",
      crisis_at: "Διεθνώς: Befrienders Worldwide (befrienders.org)",
      crisis_ch: "Έκτακτη ανάγκη στην Ευρώπη: 112",
      crisis_intl: "Δεν είστε μόνος/η. Το να ζητήσετε βοήθεια είναι δείγμα δύναμης."
    }
  };

  // Verified national crisis lines for languages whose main country differs from Germany.
  // Each entry: heading, intro, lines [label, number], tel link target of the first line.
  const CRISIS_LOCAL = {
    fr: { intro: "Tu n'es pas seul(e). Aide gratuite et confidentielle :", lines: [["France : 3114, prévention du suicide (24 h/24, 7 j/7, gratuit)", "3114"]] },
    es: { intro: "No estás solo/a. Ayuda gratuita y confidencial:", lines: [["España: 024, línea de atención a la conducta suicida (24 horas, gratuita)", "024"]] },
    it: { intro: "Non sei solo/a. Aiuto gratuito e riservato:", lines: [["Telefono Amico Italia: 02 2327 2327 (ogni giorno, di solito 9–24)", "0223272327"], ["Telefono Azzurro: 19696 (24 ore su 24, gratuito)", "19696"]] },
    el: { intro: "Δεν είσαι μόνος/η. Δωρεάν και εμπιστευτική βοήθεια:", lines: [["Ελλάδα: 1018, γραμμή παρέμβασης για την αυτοκτονία (24 ώρες, ανώνυμα)", "1018"]] }
  };

  function renderCrisisLocal() {
    const box = document.getElementById('reg-crisis-local');
    if (!box) return;
    const cfg = CRISIS_LOCAL[typeof currentLang !== 'undefined' ? currentLang : ''];
    box.classList.toggle('hidden', !cfg);
    const head0 = document.getElementById('reg-crisis-head');
    if (head0) head0.classList.toggle('hidden', !!cfg);
    box.replaceChildren();
    if (!cfg) return;
    const head = document.createElement('div');
    head.className = 'font-bold text-teal-300';
    head.textContent = cfg.intro;
    box.appendChild(head);
    cfg.lines.forEach(([label, tel]) => {
      const a = document.createElement('a');
      a.href = 'tel:' + tel;
      a.className = 'block text-white underline mt-0.5';
      a.textContent = '• ' + label;
      box.appendChild(a);
    });
    const e = document.createElement('div');
    e.className = 'text-gray-300 mt-0.5';
    e.textContent = '• 112';
    box.appendChild(e);
  }

  function getLang() {
    return (typeof currentLang !== 'undefined' && REGULATION_TEXTS[currentLang]) ? currentLang : 'de';
  }

  function getRegText(key) {
    const lang = getLang();
    return REGULATION_TEXTS[lang]?.[key] || REGULATION_TEXTS.de?.[key] || REGULATION_TEXTS.en?.[key] || '';
  }

  // --- MODAL CONTROLS ---
  function openRegulationModal(tab = 'reset') {
    const modal = document.getElementById('modal-regulation');
    if (!modal) return;
    modal.classList.remove('hidden');
    switchRegulationTab(tab);
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, modal);
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  }

  function closeRegulationModal() {
    const modal = document.getElementById('modal-regulation');
    if (!modal) return;
    modal.classList.add('hidden');
    stopBreathPacer();
    stopBilateralPacing();
    stopShakeTimer();
    stopBioAudio();
  }

  function switchRegulationTab(tab) {
    activeRegulationTab = tab;
    if (tab === 'crisis') renderCrisisLocal();
    const tabs = ['reset', 'grounding', 'somatic', 'mind', 'audio', 'crisis'];
    tabs.forEach(t => {
      const btn = document.getElementById(`reg-tab-btn-${t}`);
      const pane = document.getElementById(`reg-pane-${t}`);
      if (pane) {
        if (t === tab) pane.classList.remove('hidden');
        else pane.classList.add('hidden');
      }
      if (btn) {
        if (t === tab) {
          btn.className = "py-2 px-2.5 rounded-xl bg-gradient-to-r from-teal-500/25 to-emerald-500/25 border border-teal-400/60 text-teal-200 font-bold shadow-[0_0_15px_rgba(20,184,166,0.25)] flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-all";
        } else {
          btn.className = "py-2 px-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-gray-400 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer text-xs font-medium transition-all";
        }
      }
    });

    if (tab === 'grounding') {
      renderGroundingStep();
    }
  }

  function setBreathPattern(patternId) {
    if (BREATH_PATTERNS[patternId]) {
      activeBreathPattern = patternId;
      if (isPacerRunning) {
        startBreathPacer();
      } else {
        updateBreathPatternUI();
      }
    }
  }

  function updateBreathPatternUI() {
    const p = BREATH_PATTERNS[activeBreathPattern] || BREATH_PATTERNS.sigh;
    const label = document.getElementById('reg-sigh-label');
    const sub = document.getElementById('reg-sigh-sub');
    if (label) label.innerText = p.phases[0].label;
    if (sub) sub.innerText = p.subtitle;
  }

  // --- 1. MULTI-PATTERN BREATH PACER ---
  function toggleBreathPacer() {
    if (isPacerRunning) stopBreathPacer();
    else startBreathPacer();
  }

  function startBreathPacer() {
    stopBreathPacer();
    isPacerRunning = true;
    const btn = document.getElementById('reg-pacer-toggle-btn');
    if (btn) btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i> <span>${getRegText('sigh_btn_stop')}</span>`;
    if (typeof renderLucideIcons === 'function') renderLucideIcons();

    const circle = document.getElementById('reg-sigh-circle');
    const label = document.getElementById('reg-sigh-label');
    const sub = document.getElementById('reg-sigh-sub');
    const timer = document.getElementById('reg-sigh-timer');

    const pattern = BREATH_PATTERNS[activeBreathPattern] || BREATH_PATTERNS.sigh;
    let phaseIdx = 0;

    function runPhase() {
      if (!isPacerRunning) return;
      const ph = pattern.phases[phaseIdx];
      if (!ph) return;

      if (label) label.innerText = ph.label;
      if (sub) sub.innerText = ph.sub || pattern.name;
      if (timer) timer.innerText = `${(ph.duration / 1000).toFixed(1)}s`;
      if (circle) {
        circle.style.transform = `scale(${ph.scale})`;
        circle.style.borderColor = ph.color;
        circle.style.backgroundColor = ph.bg;
      }

      playSoftTick(phaseIdx === 0 ? 330 : 260);

      breathTimer = setTimeout(() => {
        if (!isPacerRunning) return;
        phaseIdx++;
        if (phaseIdx >= pattern.phases.length) {
          phaseIdx = 0;
          breathCyclesCompleted++;
          if (typeof playProceduralSound === 'function' && breathCyclesCompleted % 3 === 0) {
            playProceduralSound(3);
          }
        }
        runPhase();
      }, ph.duration);
    }

    runPhase();
  }

  function stopBreathPacer() {
    isPacerRunning = false;
    if (breathTimer) {
      clearTimeout(breathTimer);
      breathTimer = null;
    }
    const btn = document.getElementById('reg-pacer-toggle-btn');
    if (btn) btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i> <span>${getRegText('sigh_btn_start')}</span>`;
    const circle = document.getElementById('reg-sigh-circle');
    const label = document.getElementById('reg-sigh-label');
    const sub = document.getElementById('reg-sigh-sub');
    const timer = document.getElementById('reg-sigh-timer');
    if (circle) {
      circle.style.transform = "scale(1)";
      circle.style.borderColor = "rgba(20, 184, 166, 0.5)";
      circle.style.backgroundColor = "rgba(20, 184, 166, 0.08)";
    }
    if (label) label.innerText = getRegText('sigh_step1');
    if (sub) sub.innerText = "Bereit zum Starten";
    if (timer) timer.innerText = "Start";
    if (typeof renderLucideIcons === 'function') renderLucideIcons();
  }

  // --- 2. BILATERAL STIMULATION PACER ---
  function toggleBilateralPacing() {
    if (isBilateralRunning) stopBilateralPacing();
    else startBilateralPacing();
  }

  function startBilateralPacing() {
    stopBilateralPacing();
    isBilateralRunning = true;
    const btn = document.getElementById('reg-bilateral-toggle-btn');
    if (btn) btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i> <span>${getRegText('bilateral_stop')}</span>`;
    if (typeof renderLucideIcons === 'function') renderLucideIcons();

    bilateralSide = 'left';
    updateBilateralVisuals();

    bilateralInterval = setInterval(() => {
      bilateralSide = bilateralSide === 'left' ? 'right' : 'left';
      updateBilateralVisuals();
      playSoftTick(bilateralSide === 'left' ? 440 : 554);
    }, 850);
  }

  function updateBilateralVisuals() {
    const leftEl = document.getElementById('reg-bilateral-left');
    const rightEl = document.getElementById('reg-bilateral-right');
    if (!leftEl || !rightEl) return;

    if (bilateralSide === 'left') {
      leftEl.className = "flex-1 py-6 rounded-2xl bg-gradient-to-r from-teal-500/30 to-emerald-500/30 border-2 border-teal-400 text-white font-bold text-sm shadow-[0_0_25px_rgba(20,184,166,0.4)] scale-105 transition-all duration-150 flex flex-col items-center justify-center gap-2";
      rightEl.className = "flex-1 py-6 rounded-2xl bg-white/5 border border-white/10 text-gray-500 font-medium text-sm transition-all duration-150 flex flex-col items-center justify-center gap-2";
    } else {
      leftEl.className = "flex-1 py-6 rounded-2xl bg-white/5 border border-white/10 text-gray-500 font-medium text-sm transition-all duration-150 flex flex-col items-center justify-center gap-2";
      rightEl.className = "flex-1 py-6 rounded-2xl bg-gradient-to-r from-cyan-500/30 to-blue-500/30 border-2 border-cyan-400 text-white font-bold text-sm shadow-[0_0_25px_rgba(6,182,212,0.4)] scale-105 transition-all duration-150 flex flex-col items-center justify-center gap-2";
    }
  }

  function stopBilateralPacing() {
    isBilateralRunning = false;
    if (bilateralInterval) {
      clearInterval(bilateralInterval);
      bilateralInterval = null;
    }
    const btn = document.getElementById('reg-bilateral-toggle-btn');
    if (btn) btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i> <span>${getRegText('bilateral_start')}</span>`;
    const leftEl = document.getElementById('reg-bilateral-left');
    const rightEl = document.getElementById('reg-bilateral-right');
    if (leftEl) leftEl.className = "flex-1 py-6 rounded-2xl bg-white/5 border border-white/10 text-gray-400 font-medium text-sm transition-all flex flex-col items-center justify-center gap-2";
    if (rightEl) rightEl.className = "flex-1 py-6 rounded-2xl bg-white/5 border border-white/10 text-gray-400 font-medium text-sm transition-all flex flex-col items-center justify-center gap-2";
    if (typeof renderLucideIcons === 'function') renderLucideIcons();
  }

  // --- 3. SENSORISCHES GROUNDING (5-4-3-2-1) ---
  function renderGroundingStep() {
    const titleEl = document.getElementById('reg-ground-title');
    const textEl = document.getElementById('reg-ground-text');
    const barEl = document.getElementById('reg-ground-bar');
    const badgeEl = document.getElementById('reg-ground-badge');
    if (!titleEl || !textEl || !barEl) return;

    const steps = [
      { title: getRegText('ground_5'), text: getRegText('ground_5_text'), pct: 20, icon: 'eye' },
      { title: getRegText('ground_4'), text: getRegText('ground_4_text'), pct: 40, icon: 'hand' },
      { title: getRegText('ground_3'), text: getRegText('ground_3_text'), pct: 60, icon: 'volume-2' },
      { title: getRegText('ground_2'), text: getRegText('ground_2_text'), pct: 80, icon: 'wind' },
      { title: getRegText('ground_1'), text: getRegText('ground_1_text'), pct: 100, icon: 'smile' }
    ];

    const current = steps[groundingStep - 1] || steps[0];
    titleEl.innerText = current.title;
    textEl.innerText = current.text;
    barEl.style.width = `${current.pct}%`;
    if (badgeEl) badgeEl.innerText = `Schritt ${groundingStep} von 5`;
  }

  function nextGroundingStep() {
    if (groundingStep < 5) {
      groundingStep++;
      playSoftChime();
    } else {
      groundingStep = 1;
      if (typeof showToast === 'function') {
        showToast("✨ Erdung abgeschlossen! Spüre die Stabilität unter deinen Füßen.");
      }
    }
    renderGroundingStep();
  }

  function resetGroundingSteps() {
    groundingStep = 1;
    renderGroundingStep();
  }

  // --- 4. SHAKE-OUT TIMER (60s) ---
  function toggleShakeTimer() {
    if (isShakeRunning) stopShakeTimer();
    else startShakeTimer();
  }

  function startShakeTimer() {
    stopShakeTimer();
    isShakeRunning = true;
    shakeTimeRemaining = 60;
    const btn = document.getElementById('reg-shake-btn');
    const countEl = document.getElementById('reg-shake-count');
    const statusEl = document.getElementById('reg-shake-status');
    const ring = document.getElementById('reg-shake-ring');

    if (btn) btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i> <span>Stopp</span>`;
    if (statusEl) statusEl.innerText = getRegText('shake_running');
    if (ring) ring.classList.add('border-teal-400/60');
    if (typeof renderLucideIcons === 'function') renderLucideIcons();

    shakeInterval = setInterval(() => {
      shakeTimeRemaining--;
      if (countEl) countEl.innerText = `${shakeTimeRemaining}s`;
      if (shakeTimeRemaining <= 0) {
        stopShakeTimer();
        if (statusEl) statusEl.innerText = getRegText('shake_done');
        playSoftChime();
        if (typeof showToast === 'function') {
          showToast("🌊 60s Shake-Out beendet! Dein Körper baut Stresshormone spürbar ab.");
        }
      }
    }, 1000);
  }

  function stopShakeTimer() {
    isShakeRunning = false;
    if (shakeInterval) {
      clearInterval(shakeInterval);
      shakeInterval = null;
    }
    const btn = document.getElementById('reg-shake-btn');
    const countEl = document.getElementById('reg-shake-count');
    const statusEl = document.getElementById('reg-shake-status');
    const ring = document.getElementById('reg-shake-ring');
    if (btn) btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i> <span>${getRegText('shake_start')}</span>`;
    if (countEl) countEl.innerText = `${shakeTimeRemaining}s`;
    if (ring) ring.classList.remove('border-teal-400/60');
    if (typeof renderLucideIcons === 'function') renderLucideIcons();
  }

  // --- 5. BIO-FREQUENZ AUDIO SYNTHESIZER ---
  function getAudioCtx() {
    if (!audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioContext = new AudioCtx();
    }
    if (audioContext && audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }

  function playBioFrequency(type) {
    if (activeAudioType === type) {
      stopBioAudio();
      return;
    }

    stopBioAudio();
    const ctx = getAudioCtx();
    if (!ctx) return;

    activeAudioType = type;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 1.2);
    gain.connect(ctx.destination);
    activeAudioGain = gain;

    if (type === '432') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(432, ctx.currentTime);
      osc.connect(gain);
      osc.start();
      activeAudioOsc = osc;
    } else if (type === 'theta') {
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.type = 'sine';
      oscR.type = 'sine';
      oscL.frequency.setValueAtTime(216, ctx.currentTime);
      oscR.frequency.setValueAtTime(222, ctx.currentTime);

      oscL.connect(gain);
      oscR.connect(gain);
      oscL.start();
      oscR.start();
      activeAudioOsc = { stop: () => { oscL.stop(); oscR.stop(); } };
    } else if (type === 'ocean') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);

      noise.connect(filter);
      filter.connect(gain);
      noise.start();
      activeAudioOsc = noise;
    }

    updateAudioButtonsUI();
  }

  function stopBioAudio() {
    if (activeAudioGain && audioContext) {
      try {
        activeAudioGain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
      } catch (e) {}
    }
    if (activeAudioOsc) {
      setTimeout(() => {
        try {
          if (activeAudioOsc.stop) activeAudioOsc.stop();
        } catch (e) {}
        activeAudioOsc = null;
        activeAudioGain = null;
      }, 350);
    }
    activeAudioType = null;
    updateAudioButtonsUI();
  }

  function updateAudioButtonsUI() {
    ['432', 'theta', 'ocean'].forEach(t => {
      const btn = document.getElementById(`reg-audio-btn-${t}`);
      if (!btn) return;
      const stateSpan = btn.querySelector('.audio-state-text');
      if (activeAudioType === t) {
        btn.className = "py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500/30 to-cyan-500/30 border border-teal-400 text-teal-200 font-bold shadow-[0_0_20px_rgba(20,184,166,0.3)] flex items-center justify-between cursor-pointer transition-all";
        if (stateSpan) stateSpan.innerText = "Aktiv (Klick zum Stoppen)";
      } else {
        btn.className = "py-3 px-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white flex items-center justify-between cursor-pointer transition-all";
        if (stateSpan) stateSpan.innerText = "Starten";
      }
    });
  }

  // --- 6. SUD DISTRESS SCALE (1-10) ---
  function selectSUDLevel(level) {
    if (preDistressScore === null) {
      preDistressScore = level;
      const display = document.getElementById('reg-sud-pre-display');
      if (display) display.innerText = `${getRegText('sud_saved_pre')} ${level}/10`;
    } else {
      postDistressScore = level;
      const display = document.getElementById('reg-sud-post-display');
      if (display) {
        display.innerText = `${getRegText('sud_saved_post')} ${level}/10`;
      }
      if (preDistressScore > level && typeof showToast === 'function') {
        showToast(`🌿 ${getRegText('sud_improvement')} (-${preDistressScore - level} Punkte)`);
      }
    }
    highlightSUDButtons(level);
  }

  function highlightSUDButtons(activeLevel) {
    for (let i = 1; i <= 10; i++) {
      const btn = document.getElementById(`reg-sud-btn-${i}`);
      if (btn) {
        if (i === activeLevel) {
          btn.className = "w-8 h-8 rounded-xl bg-teal-500 text-black font-black text-xs shadow-lg scale-110 transition cursor-pointer";
        } else {
          btn.className = "w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-gray-300 hover:text-white text-xs font-semibold transition cursor-pointer";
        }
      }
    }
  }

  // --- AUDIO HELPERS ---
  function playSoftTick(freq = 440) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch (e) {}
  }

  function playSoftChime() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } catch (e) {}
  }

  // --- GLOBAL EXPORTS ---
  const RegulationStudio = {
    openModal: openRegulationModal,
    closeModal: closeRegulationModal,
    switchTab: switchRegulationTab,
    setPattern: setBreathPattern,
    togglePacer: toggleBreathPacer,
    toggleBilateral: toggleBilateralPacing,
    nextGrounding: nextGroundingStep,
    resetGrounding: resetGroundingSteps,
    toggleShake: toggleShakeTimer,
    playFrequency: playBioFrequency,
    stopAudio: stopBioAudio,
    selectSUD: selectSUDLevel,
    BREATH_PATTERNS
  };

  if (typeof window !== 'undefined') {
    window.RegulationStudio = RegulationStudio;
    window.openRegulationModal = openRegulationModal;
    window.closeRegulationModal = closeRegulationModal;
    window.switchRegulationTab = switchRegulationTab;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.RegulationStudio = RegulationStudio;
    globalThis.openRegulationModal = openRegulationModal;
    globalThis.closeRegulationModal = closeRegulationModal;
    globalThis.switchRegulationTab = switchRegulationTab;
  }

})();
