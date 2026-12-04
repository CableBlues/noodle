/**
 * @file app-consent.js
 * @module Consent
 * @description
 * Zentrale Einwilligung für alles, was Noodle aus dem Internet holt.
 * - Beim ersten Start EIN Fenster für Wetter/Standort, Nachrichten und Statistik
 *   ("Alles erlauben", "Auswahl speichern", "Nichts erlauben").
 * - Alles andere (Radio/Musik, Cloud-Sync, Texterkennung, Feedback) wird beim ersten Gebrauch einmal gefragt.
 * - Die Entscheidung wird lokal gespeichert (noodle_consent_v1) und ist in den Optionen änderbar.
 * - Durchsetzung zentral über einen fetch-Wächter (Wetter, Standort, Nachrichten, Feedback, Sync);
 *   ohne Erlaubnis wird die Anfrage NICHT gesendet, sondern lokal abgelehnt.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var KEY = 'noodle_consent_v1';
  var CATS = ['weather', 'news', 'stats', 'media', 'sync', 'ocr', 'feedback'];
  var START_CATS = ['weather', 'news', 'stats'];

  var HOSTS = [
    [/(^|\.)open-meteo\.com$/, 'weather'],
    [/^ipwho\.is$/, 'weather'],
    [/^freeipapi\.com$/, 'weather'],
    [/^api-bdc\.net$/, 'weather'],
    [/^nominatim\.openstreetmap\.org$/, 'weather'],
    [/^api\.rss2json\.com$/, 'news'],
    [/^formsubmit\.co$/, 'feedback'],
    [/\.supabase\.co$/, 'sync']
  ];

  function lang() {
    var l = 'de';
    try { l = (typeof currentLang !== 'undefined' && currentLang) || window.currentLang || document.documentElement.lang || 'de'; } catch (e) {}
    l = String(l).slice(0, 2).toLowerCase();
    return ['de', 'en', 'fr', 'it', 'es', 'el'].indexOf(l) >= 0 ? l : 'en';
  }
  function T(o) { return o[lang()] || o.en || o.de; }

  var TXT = {
    title: { de: 'Was darf Noodle aus dem Internet holen?', en: 'What may Noodle fetch from the internet?', fr: 'Que peut récupérer Noodle sur Internet ?', it: 'Cosa può scaricare Noodle da Internet?', es: '¿Qué puede obtener Noodle de Internet?', el: 'Τι μπορεί να φορτώνει το Noodle από το διαδίκτυο;' },
    intro: { de: 'Noodle funktioniert auch komplett offline. Für diese Extras braucht es Dienste im Internet, die dann deine IP-Adresse sehen. Du entscheidest, jederzeit in den Optionen änderbar.', en: 'Noodle also works fully offline. These extras need internet services, which then see your IP address. You decide, and you can change it any time in the options.', fr: 'Noodle fonctionne aussi entièrement hors ligne. Ces extras utilisent des services Internet qui voient alors ton adresse IP. Tu décides, modifiable à tout moment dans les options.', it: 'Noodle funziona anche del tutto offline. Questi extra usano servizi Internet che vedono il tuo indirizzo IP. Decidi tu, modificabile in ogni momento nelle opzioni.', es: 'Noodle funciona también totalmente sin conexión. Estos extras usan servicios de Internet que verán tu dirección IP. Tú decides y puedes cambiarlo en las opciones.', el: 'Το Noodle λειτουργεί και πλήρως εκτός σύνδεσης. Αυτά τα extra χρειάζονται υπηρεσίες διαδικτύου που βλέπουν τη διεύθυνση IP σου. Αποφασίζεις εσύ και αλλάζει ανά πάσα στιγμή στις επιλογές.' },
    all: { de: 'Alles erlauben', en: 'Allow all', fr: 'Tout autoriser', it: 'Consenti tutto', es: 'Permitir todo', el: 'Να επιτρέπονται όλα' },
    some: { de: 'Auswahl speichern', en: 'Save selection', fr: 'Enregistrer la sélection', it: 'Salva selezione', es: 'Guardar selección', el: 'Αποθήκευση επιλογής' },
    none: { de: 'Nichts erlauben', en: 'Allow nothing', fr: 'Ne rien autoriser', it: 'Non consentire nulla', es: 'No permitir nada', el: 'Να μην επιτρέπεται τίποτα' },
    yes: { de: 'Erlauben', en: 'Allow', fr: 'Autoriser', it: 'Consenti', es: 'Permitir', el: 'Επιτρέπεται' },
    no: { de: 'Nicht erlauben', en: 'Do not allow', fr: 'Ne pas autoriser', it: 'Non consentire', es: 'No permitir', el: 'Δεν επιτρέπεται' },
    once: { de: 'Wird nur dieses eine Mal gefragt.', en: 'You are asked only this once.', fr: 'Cette question n’est posée qu’une fois.', it: 'Lo chiediamo solo questa volta.', es: 'Solo se pregunta esta vez.', el: 'Ρωτάμε μόνο αυτή τη φορά.' },
    local: { de: 'Deine Aufgaben, Notizen und Gesundheitsdaten (Blutdruck, Medikamente) bleiben auf deinem Gerät, außer du schaltest später Cloud-Sync ein. Noodle ist kein Medizinprodukt.', en: 'Your tasks, notes and health data (blood pressure, medication) stay on your device unless you later enable cloud sync. Noodle is not a medical device.', fr: 'Tes tâches, notes et données de santé (tension, médicaments) restent sur ton appareil, sauf si tu actives plus tard la synchronisation cloud. Noodle n’est pas un dispositif médical.', it: 'Compiti, note e dati di salute (pressione, farmaci) restano sul dispositivo, a meno che tu non attivi poi la sincronizzazione cloud. Noodle non è un dispositivo medico.', es: 'Tus tareas, notas y datos de salud (tensión, medicación) se quedan en tu dispositivo, salvo que actives después la nube. Noodle no es un producto sanitario.', el: 'Οι εργασίες, οι σημειώσεις και τα δεδομένα υγείας σου (πίεση, φάρμακα) μένουν στη συσκευή σου, εκτός αν ενεργοποιήσεις αργότερα το cloud. Το Noodle δεν είναι ιατροτεχνολογικό προϊόν.' },
    policy: { de: 'Datenschutzerklärung lesen', en: 'Read privacy policy', fr: 'Lire la politique de confidentialité', it: 'Leggi l’informativa sulla privacy', es: 'Leer la política de privacidad', el: 'Ανάγνωση πολιτικής απορρήτου' },
    manage: { de: 'Datenschutz-Auswahl ändern', en: 'Change privacy choices', fr: 'Modifier les choix de confidentialité', it: 'Modifica le scelte sulla privacy', es: 'Cambiar elecciones de privacidad', el: 'Αλλαγή επιλογών απορρήτου' }
  };

  var CAT = {
    weather: {
      t: { de: 'Wetter & Standort', en: 'Weather & location', fr: 'Météo et lieu', it: 'Meteo e posizione', es: 'Tiempo y ubicación', el: 'Καιρός και τοποθεσία' },
      d: { de: 'Wetterdaten (open-meteo), dein ungefährer Ort über die IP-Adresse (ipwho.is, freeipapi) und Wetter-Symbole (jsDelivr).', en: 'Weather data (open-meteo), your approximate place via IP address (ipwho.is, freeipapi) and weather icons (jsDelivr).', fr: 'Données météo (open-meteo), ton lieu approximatif via l’adresse IP (ipwho.is, freeipapi) et icônes météo (jsDelivr).', it: 'Dati meteo (open-meteo), posizione approssimativa tramite IP (ipwho.is, freeipapi) e icone meteo (jsDelivr).', es: 'Datos del tiempo (open-meteo), tu lugar aproximado por IP (ipwho.is, freeipapi) e iconos (jsDelivr).', el: 'Δεδομένα καιρού (open-meteo), κατά προσέγγιση τοποθεσία μέσω IP (ipwho.is, freeipapi) και εικονίδια (jsDelivr).' }
    },
    news: {
      t: { de: 'Nachrichten', en: 'News', fr: 'Actualités', it: 'Notizie', es: 'Noticias', el: 'Ειδήσεις' },
      d: { de: 'Schlagzeilen aus öffentlichen RSS-Feeds über rss2json.com.', en: 'Headlines from public RSS feeds via rss2json.com.', fr: 'Titres de flux RSS publics via rss2json.com.', it: 'Titoli da feed RSS pubblici tramite rss2json.com.', es: 'Titulares de feeds RSS públicos vía rss2json.com.', el: 'Τίτλοι από δημόσια RSS μέσω rss2json.com.' }
    },
    stats: {
      t: { de: 'Anonyme Statistik', en: 'Anonymous statistics', fr: 'Statistiques anonymes', it: 'Statistiche anonime', es: 'Estadísticas anónimas', el: 'Ανώνυμα στατιστικά' },
      d: { de: 'Zählt Seitenaufrufe ohne Cookies (Umami), nur auf der Online-Version.', en: 'Counts page views without cookies (Umami), online version only.', fr: 'Compte les visites sans cookies (Umami), version en ligne uniquement.', it: 'Conta le visite senza cookie (Umami), solo versione online.', es: 'Cuenta visitas sin cookies (Umami), solo versión en línea.', el: 'Μετρά επισκέψεις χωρίς cookies (Umami), μόνο στην online έκδοση.' }
    },
    media: {
      t: { de: 'Radio & Musik-Streams', en: 'Radio & music streams', fr: 'Radio et flux musicaux', it: 'Radio e streaming musicale', es: 'Radio y música en streaming', el: 'Ραδιόφωνο και ροές μουσικής' },
      d: { de: 'Zum Abspielen verbindet sich dein Gerät direkt mit dem Radiosender bzw. mit Spotify oder YouTube. Diese sehen dann deine IP-Adresse.', en: 'To play, your device connects directly to the radio station, Spotify or YouTube. They then see your IP address.', fr: 'Pour la lecture, ton appareil se connecte directement à la radio, Spotify ou YouTube, qui voient alors ton adresse IP.', it: 'Per la riproduzione il dispositivo si collega direttamente alla radio, a Spotify o YouTube, che vedono il tuo IP.', es: 'Para reproducir, tu dispositivo se conecta directamente a la emisora, Spotify o YouTube, que verán tu IP.', el: 'Για την αναπαραγωγή η συσκευή σου συνδέεται απευθείας με τον σταθμό, το Spotify ή το YouTube, που βλέπουν την IP σου.' }
    },
    sync: {
      t: { de: 'Cloud-Sync', en: 'Cloud sync', fr: 'Synchronisation cloud', it: 'Sincronizzazione cloud', es: 'Sincronización en la nube', el: 'Συγχρονισμός cloud' },
      d: { de: 'Deine Daten werden bei Supabase gespeichert, auch Gesundheitsdaten wie Blutdruck, falls du sie erfasst. Aktiviere die Ende-zu-Ende-Verschlüsselung (empfohlen). Noodle ist kein Medizinprodukt.', en: 'Your data is stored at Supabase, including health data such as blood pressure if you record it. Enable end-to-end encryption (recommended). Noodle is not a medical device.', fr: 'Tes données sont stockées chez Supabase, y compris les données de santé comme la tension si tu les saisis. Active le chiffrement de bout en bout (recommandé). Noodle n’est pas un dispositif médical.', it: 'I tuoi dati sono salvati su Supabase, anche dati di salute come la pressione se li inserisci. Attiva la crittografia end-to-end (consigliato). Noodle non è un dispositivo medico.', es: 'Tus datos se guardan en Supabase, también datos de salud como la tensión si los registras. Activa el cifrado de extremo a extremo (recomendado). Noodle no es un producto sanitario.', el: 'Τα δεδομένα σου αποθηκεύονται στο Supabase, και δεδομένα υγείας όπως η πίεση αν τα καταχωρείς. Ενεργοποίησε την κρυπτογράφηση από άκρο σε άκρο (συνιστάται). Το Noodle δεν είναι ιατροτεχνολογικό προϊόν.' }
    },
    ocr: {
      t: { de: 'Texterkennung laden', en: 'Load text recognition', fr: 'Charger la reconnaissance de texte', it: 'Carica il riconoscimento testo', es: 'Cargar reconocimiento de texto', el: 'Φόρτωση αναγνώρισης κειμένου' },
      d: { de: 'Lädt das Programm Tesseract einmalig von jsDelivr. Das Foto selbst bleibt auf deinem Gerät.', en: 'Loads the Tesseract program once from jsDelivr. The photo itself stays on your device.', fr: 'Charge une fois le programme Tesseract depuis jsDelivr. La photo reste sur ton appareil.', it: 'Scarica una volta Tesseract da jsDelivr. La foto resta sul dispositivo.', es: 'Carga una vez Tesseract desde jsDelivr. La foto se queda en tu dispositivo.', el: 'Φορτώνει μία φορά το Tesseract από το jsDelivr. Η φωτογραφία μένει στη συσκευή σου.' }
    },
    feedback: {
      t: { de: 'Feedback senden', en: 'Send feedback', fr: 'Envoyer un retour', it: 'Invia feedback', es: 'Enviar comentarios', el: 'Αποστολή σχολίων' },
      d: { de: 'Dein Text wird über formsubmit.co an den Entwickler gesendet.', en: 'Your text is sent to the developer via formsubmit.co.', fr: 'Ton texte est envoyé au développeur via formsubmit.co.', it: 'Il tuo testo viene inviato allo sviluppatore tramite formsubmit.co.', es: 'Tu texto se envía al desarrollador mediante formsubmit.co.', el: 'Το κείμενό σου αποστέλλεται στον προγραμματιστή μέσω formsubmit.co.' }
    }
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      return (o && typeof o === 'object' && o.v === 1 && o.c && typeof o.c === 'object') ? o.c : {};
    } catch (e) { return {}; }
  }
  function save(c) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, c: c, t: Date.now() })); } catch (e) {}
  }

  // Bestandsnutzer mit Cloud-Anmeldung: Sync gilt als bereits gewählt.
  (function migrate() {
    try {
      var c = load();
      if (c.sync !== undefined) return;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k.indexOf('sb-') === 0 || k.indexOf('supabase.auth') === 0) {
          c.sync = true; save(c);
          break;
        }
      }
    } catch (e) {}
  })();

  var pending = {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function shell(titleText, bodyEls, buttons) {
    var overlay = el('div', 'noodle-consent-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', titleText);
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,5,12,.78);';
    var card = el('div', 'noodle-consent-card');
    card.style.cssText = 'width:100%;max-width:440px;max-height:92vh;overflow:auto;background:#12121c;color:#f3f4f6;border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:18px;font-family:inherit;box-shadow:0 20px 60px rgba(0,0,0,.6);';
    var brand = el('div');
    brand.style.cssText = 'display:flex;align-items:center;gap:8px;margin:0 0 12px;';
    var logo = el('img');
    logo.src = 'logo-noodle.png'; logo.alt = 'Noodle';
    logo.style.cssText = 'height:30px;width:auto;';
    var studio = el('span', null, 'Studio');
    studio.style.cssText = 'font-size:13px;font-weight:600;opacity:.65;letter-spacing:.04em;';
    brand.appendChild(logo); brand.appendChild(studio);
    card.appendChild(brand);
    var h = el('h2', null, titleText);
    h.style.cssText = 'font-size:17px;font-weight:700;margin:0 0 8px;line-height:1.3;';
    card.appendChild(h);
    bodyEls.forEach(function (b) { card.appendChild(b); });
    var row = el('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;';
    buttons.forEach(function (b, i) {
      var btn = el('button', null, b.label);
      btn.type = 'button';
      btn.style.cssText = (buttons.length === 3 ? (i === 0 ? 'flex:1 1 100%;' : 'flex:1 1 40%;') : 'flex:1 1 40%;') + 'min-height:44px;padding:0 14px;border-radius:12px;font-weight:600;font-size:15px;cursor:pointer;' +
        (b.primary ? 'background:linear-gradient(135deg,#6366f1,#a855f7);color:#fff;border:0;' : 'background:rgba(255,255,255,.07);color:#f3f4f6;border:1px solid rgba(255,255,255,.2);');
      btn.addEventListener('click', b.onClick);
      row.appendChild(btn);
    });
    card.appendChild(row);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    var first = card.querySelector('button, input');
    if (first && first.focus) { try { first.focus(); } catch (e) {} }
    return overlay;
  }

  function para(text, dim) {
    var p = el('p', null, text);
    p.style.cssText = 'margin:0 0 10px;font-size:13px;line-height:1.4;' + (dim ? 'opacity:.75;' : '');
    return p;
  }

  function policyLink() {
    var a = el('button', null, T(TXT.policy));
    a.type = 'button';
    a.style.cssText = 'background:none;border:0;padding:0;margin:0 0 2px;color:#a5b4fc;text-decoration:underline;font-size:13px;cursor:pointer;';
    a.addEventListener('click', function () {
      var ov = a.closest && a.closest('.noodle-consent-overlay');
      try { if (typeof window.openPrivacyModal === 'function') window.openPrivacyModal(); } catch (e) {}
      var m = document.getElementById('modal-settings');
      if (!ov || !m) return;
      // Fenster ausblenden, solange die Erklärung offen ist; danach wieder zeigen.
      ov.style.display = 'none';
      var mo = new MutationObserver(function () {
        if (m.classList.contains('hidden') || getComputedStyle(m).display === 'none') { ov.style.display = 'flex'; mo.disconnect(); }
      });
      mo.observe(m, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    return a;
  }

  function startDialog(resolve) {
    var cur = load();
    var boxes = {};
    var list = el('div');
    START_CATS.forEach(function (cat) {
      var lab = el('label');
      lab.style.cssText = 'display:flex;gap:10px;align-items:flex-start;padding:9px 10px;margin:0 0 6px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);border-radius:12px;cursor:pointer;';
      var cb = el('input');
      cb.type = 'checkbox';
      cb.checked = cur[cat] !== false;
      cb.style.cssText = 'width:22px;height:22px;margin-top:2px;flex:none;accent-color:#6366f1;';
      boxes[cat] = cb;
      var box = el('div');
      var t = el('div', null, T(CAT[cat].t)); t.style.fontWeight = '700';
      var d = el('div', null, T(CAT[cat].d)); d.style.cssText = 'font-size:12px;opacity:.75;line-height:1.35;';
      box.appendChild(t); box.appendChild(d);
      lab.appendChild(cb); lab.appendChild(box);
      list.appendChild(lab);
    });
    var overlay;
    function done(values) {
      var c = load();
      START_CATS.forEach(function (cat) { c[cat] = values[cat] === true; });
      save(c);
      try { overlay.remove(); } catch (e) {}
      resolve();
      try { window.dispatchEvent(new CustomEvent('noodle-consent-changed')); } catch (e) {}
    }
    overlay = shell(T(TXT.title), [para(T(TXT.intro)), list, para(T(TXT.local), true), policyLink()], [
      { label: T(TXT.all), primary: true, onClick: function () { done({ weather: true, news: true, stats: true }); } },
      { label: T(TXT.some), onClick: function () { var v = {}; START_CATS.forEach(function (k) { v[k] = boxes[k].checked; }); done(v); } },
      { label: T(TXT.none), onClick: function () { done({}); } }
    ]);
  }

  function singleDialog(cat, resolve) {
    var overlay;
    function done(ok) {
      var c = load(); c[cat] = ok; save(c);
      try { overlay.remove(); } catch (e) {}
      resolve();
      try { window.dispatchEvent(new CustomEvent('noodle-consent-changed')); } catch (e) {}
    }
    overlay = shell(T(CAT[cat].t), [para(T(CAT[cat].d)), para(T(TXT.once), true)], [
      { label: T(TXT.yes), primary: true, onClick: function () { done(true); } },
      { label: T(TXT.no), onClick: function () { done(false); } }
    ]);
  }

  var Consent = {
    CATS: CATS,
    get: function (cat) { var v = load()[cat]; return v === true ? true : (v === false ? false : null); },
    set: function (cat, ok) { var c = load(); c[cat] = !!ok; save(c); },
    /** Fragt – falls nötig – einmal und liefert danach true/false. */
    ensure: function (cat) {
      var v = Consent.get(cat);
      if (v !== null) return Promise.resolve(v);
      var group = START_CATS.indexOf(cat) >= 0 ? 'start' : cat;
      if (!pending[group]) {
        pending[group] = new Promise(function (resolve) {
          var go = function () {
            if (group === 'start') startDialog(resolve); else singleDialog(cat, resolve);
          };
          if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
        }).then(function () { delete pending[group]; });
      }
      return pending[group].then(function () { return Consent.get(cat) === true; });
    },
    /** Öffnet das Start-Fenster erneut (Optionen). */
    openDialog: function () { return new Promise(function (r) { startDialog(r); }); },
    categoryForUrl: function (url) {
      try {
        var h = new URL(String(url), location.href).hostname;
        for (var i = 0; i < HOSTS.length; i++) if (HOSTS[i][0].test(h)) return HOSTS[i][1];
      } catch (e) {}
      return null;
    }
  };
  window.Consent = Consent;
  if (typeof globalThis !== 'undefined') globalThis.Consent = Consent;

  // fetch-Wächter: ohne Erlaubnis geht die Anfrage nicht raus.
  var realFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  if (realFetch && !window.__noodleConsentFetch) {
    window.__noodleConsentFetch = true;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var cat = Consent.categoryForUrl(url);
      if (!cat) return realFetch(input, init);
      return Consent.ensure(cat).then(function (ok) {
        if (!ok) throw new TypeError('Noodle: Dienst nicht erlaubt (' + cat + ')');
        return realFetch(input, init);
      });
    };
  }

  // Start: einmal fragen, falls noch nichts entschieden ist (nicht in Tests/ohne Browser-UI).
  function maybeStart() {
    try {
      if (/jsdom|happy-dom/i.test(navigator.userAgent || '')) return;
      var undecided = START_CATS.some(function (c) { return Consent.get(c) === null; });
      if (undecided) setTimeout(function () { Consent.ensure('weather'); }, 700);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeStart, { once: true });
  else maybeStart();

  // Option: Button zum späteren Ändern in den Datenschutz-Einstellungen.
  function addManageButton() {
    try {
      var anchor = document.querySelector('.umami-optout-btn');
      var host = anchor && anchor.parentElement && anchor.parentElement.parentElement;
      if (!host || host.querySelector('.noodle-consent-manage')) return;
      var b = el('button', 'noodle-consent-manage px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-indigo-500/15 text-indigo-200 border border-indigo-500/30', T(TXT.manage));
      b.type = 'button';
      b.style.marginTop = '8px';
      b.addEventListener('click', function () { Consent.openDialog(); });
      host.appendChild(b);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(addManageButton, 1500); }, { once: true });
  else setTimeout(addManageButton, 1500);
})();
