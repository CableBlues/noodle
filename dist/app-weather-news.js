/**
 * @file app-weather-news.js
 * @module WeatherWidgetEngine
 * @description
 * Lokales Wetter-Modul auf Basis der datenschutzfreundlichen Open-Meteo API.
 * Unterstützt Standortsuche, Favoriten-Städte (`flow_weather_pinned_cities`),
 * 7-Tage-Vorhersage sowie automatische Offline-Fallback-Werte.
 */

// ============================================================================
// 1. LOKALES WETTER (WEATHER ENGINE)
// ============================================================================

var tr = (typeof tr === 'function' ? tr : function(obj) {
  if (typeof window !== 'undefined' && typeof window.tr === 'function') return window.tr(obj);
  if (typeof globalThis !== 'undefined' && typeof globalThis.tr === 'function') return globalThis.tr(obj);
  const lang = (typeof currentLang !== 'undefined' ? currentLang : (typeof window !== 'undefined' && window.currentLang ? window.currentLang : 'de'));
  return (obj && obj[lang]) || (obj && obj['de']) || (obj && obj['en']) || '';
});


// Anzeigenamen von Ländern und Hauptstädten in der gewählten Sprache (gespeichert bleibt der deutsche Name).
const WX_PLACE_NAMES = {
  'Deutschland': { en: 'Germany', fr: 'Allemagne', it: 'Germania', es: 'Alemania', el: 'Γερμανία' },
  'Österreich': { en: 'Austria', fr: 'Autriche', it: 'Austria', es: 'Austria', el: 'Αυστρία' },
  'Schweiz': { en: 'Switzerland', fr: 'Suisse', it: 'Svizzera', es: 'Suiza', el: 'Ελβετία' },
  'Großbritannien': { en: 'United Kingdom', fr: 'Royaume-Uni', it: 'Regno Unito', es: 'Reino Unido', el: 'Ηνωμένο Βασίλειο' },
  'Frankreich': { en: 'France', fr: 'France', it: 'Francia', es: 'Francia', el: 'Γαλλία' },
  'Italien': { en: 'Italy', fr: 'Italie', it: 'Italia', es: 'Italia', el: 'Ιταλία' },
  'Spanien': { en: 'Spain', fr: 'Espagne', it: 'Spagna', es: 'España', el: 'Ισπανία' },
  'Griechenland': { en: 'Greece', fr: 'Grèce', it: 'Grecia', es: 'Grecia', el: 'Ελλάδα' },
  'Niederlande': { en: 'Netherlands', fr: 'Pays-Bas', it: 'Paesi Bassi', es: 'Países Bajos', el: 'Κάτω Χώρες' },
  'Japan': { en: 'Japan', fr: 'Japon', it: 'Giappone', es: 'Japón', el: 'Ιαπωνία' },
  'USA': { en: 'USA', fr: 'États-Unis', it: 'Stati Uniti', es: 'EE. UU.', el: 'ΗΠΑ' },
  'Rom': { en: 'Rome', fr: 'Rome', it: 'Roma', es: 'Roma', el: 'Ρώμη' },
  'Athen': { en: 'Athens', fr: 'Athènes', it: 'Atene', es: 'Atenas', el: 'Αθήνα' },
  'Tokio': { en: 'Tokyo', fr: 'Tokyo', it: 'Tokyo', es: 'Tokio', el: 'Τόκιο' },
  'Genf': { en: 'Geneva', fr: 'Genève', it: 'Ginevra', es: 'Ginebra', el: 'Γενεύη' },
  'Luzern': { en: 'Lucerne', fr: 'Lucerne', it: 'Lucerna', es: 'Lucerna', el: 'Λουκέρνη' },
  'Wien': { en: 'Vienna', fr: 'Vienne', it: 'Vienna', es: 'Viena', el: 'Βιέννη' },
  'Köln': { en: 'Cologne', fr: 'Cologne', it: 'Colonia', es: 'Colonia', el: 'Κολωνία' },
  'München': { en: 'Munich', fr: 'Munich', it: 'Monaco di Baviera', es: 'Múnich', el: 'Μόναχο' },
  'Zürich': { en: 'Zurich', fr: 'Zurich', it: 'Zurigo', es: 'Zúrich', el: 'Ζυρίχη' },
  'Prag': { en: 'Prague', fr: 'Prague', it: 'Praga', es: 'Praga', el: 'Πράγα' },
  'Warschau': { en: 'Warsaw', fr: 'Varsovie', it: 'Varsavia', es: 'Varsovia', el: 'Βαρσοβία' }
};
function wxPlace(name) {
  if (!name) return name || '';
  const lang = (typeof currentLang !== 'undefined' ? currentLang : (typeof window !== 'undefined' && window.currentLang) || 'de');
  const entry = WX_PLACE_NAMES[name];
  return (entry && lang !== 'de' && entry[lang]) || name;
}

const LANGUAGE_CAPITALS = {
  de: { name: 'Berlin', country: 'Deutschland', lat: 52.52, lon: 13.41, defaultTemp: 20, defaultCode: 1, flag: '🇩🇪' },
  en: { name: 'London', country: 'Großbritannien', lat: 51.5074, lon: -0.1278, defaultTemp: 18, defaultCode: 2, flag: '🇬🇧' },
  fr: { name: 'Paris', country: 'Frankreich', lat: 48.8566, lon: 2.3522, defaultTemp: 21, defaultCode: 1, flag: '🇫🇷' },
  it: { name: 'Rom', country: 'Italien', lat: 41.9028, lon: 12.4964, defaultTemp: 24, defaultCode: 0, flag: '🇮🇹' },
  es: { name: 'Madrid', country: 'Spanien', lat: 40.4168, lon: -3.7038, defaultTemp: 25, defaultCode: 0, flag: '🇪🇸' },
  el: { name: 'Athen', country: 'Griechenland', lat: 37.9838, lon: 23.7275, defaultTemp: 26, defaultCode: 0, flag: '🇬🇷' }
};

function getLanguageCapital(lang) {
  const l = (lang && LANGUAGE_CAPITALS[lang]) ? lang : (typeof currentLang !== 'undefined' && LANGUAGE_CAPITALS[currentLang] ? currentLang : 'de');
  return LANGUAGE_CAPITALS[l] || LANGUAGE_CAPITALS.de;
}
window.LANGUAGE_CAPITALS = LANGUAGE_CAPITALS;
window.getLanguageCapital = getLanguageCapital;

const DEFAULT_PINNED_CITIES = [
  LANGUAGE_CAPITALS.de,
  LANGUAGE_CAPITALS.en,
  LANGUAGE_CAPITALS.fr,
  LANGUAGE_CAPITALS.it,
  LANGUAGE_CAPITALS.es,
  LANGUAGE_CAPITALS.el
];

let pinnedWeatherCities = [];
try {
  const savedPinned = localStorage.getItem('flow_weather_pinned_cities');
  if (savedPinned) {
    const parsed = JSON.parse(savedPinned);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Legacy Check: Falls vorher nur die alten deutschen Städte gespeichert waren, ersetzen wir sie durch die Sprach-Hauptstädte
      const legacyNames = ['münchen', 'munchen', 'wien', 'zürich', 'zurich', 'hamburg', 'köln', 'koln', 'frankfurt', 'stuttgart', 'düsseldorf', 'dusseldorf'];
      const hasOtherCapitals = parsed.some(c => ['london', 'paris', 'madrid', 'rom', 'athen'].includes(c.name.toLowerCase()));
      
      if (!hasOtherCapitals && parsed.every(c => legacyNames.includes(c.name.toLowerCase()) || c.name.toLowerCase() === 'berlin')) {
        pinnedWeatherCities = [...DEFAULT_PINNED_CITIES];
      } else {
        // Bestehende Hauptstädte beibehalten + benutzerdefinierte Orte anhängen
        const capitalNames = new Set(DEFAULT_PINNED_CITIES.map(c => c.name.toLowerCase()));
        const customUserCities = parsed.filter(c => !capitalNames.has(c.name.toLowerCase()) && !legacyNames.includes(c.name.toLowerCase()));
        pinnedWeatherCities = [...DEFAULT_PINNED_CITIES, ...customUserCities];
      }
    } else {
      pinnedWeatherCities = [...DEFAULT_PINNED_CITIES];
    }
  } else {
    pinnedWeatherCities = [...DEFAULT_PINNED_CITIES];
  }
} catch (e) {
  pinnedWeatherCities = [...DEFAULT_PINNED_CITIES];
}

let cachedPinnedCitiesWeather = {};
try {
  const savedPinnedCache = localStorage.getItem('flow_weather_pinned_cache');
  if (savedPinnedCache) cachedPinnedCitiesWeather = JSON.parse(savedPinnedCache);
} catch (e) {}

let currentWeatherLocation = { ...getLanguageCapital(typeof currentLang !== 'undefined' ? currentLang : 'de') };

try {
  const savedLoc = localStorage.getItem('flow_weather_loc');
  if (savedLoc && savedLoc !== 'undefined' && savedLoc !== 'null') {
    const parsed = JSON.parse(savedLoc);
    if (parsed && typeof parsed === 'object' && parsed.name && typeof parsed.lat === 'number') {
      currentWeatherLocation = parsed;
    }
  }
} catch (e) {}

let cachedWeatherData = null;
try {
  const rawCache = typeof AppStorage !== 'undefined' ? AppStorage.get('flow_weather_cache', null) : (typeof localStorage !== 'undefined' ? localStorage.getItem('flow_weather_cache') : null);
  if (rawCache) {
    const parsed = typeof rawCache === 'string' ? JSON.parse(rawCache) : rawCache;
    if (parsed && parsed.current && typeof parsed.current.temperature_2m === 'number') {
      cachedWeatherData = parsed;
    }
  }
} catch (e) {}

let cachedWeatherTimestamp = 0;
try {
  cachedWeatherTimestamp = parseInt(localStorage.getItem('flow_weather_timestamp') || '0', 10);
} catch (e) {}

let weatherUnit = 'c';
try {
  weatherUnit = localStorage.getItem('flow_weather_unit') || 'c';
} catch (e) {}

const WEATHER_CACHE_TTL = 10 * 60 * 1000; // 10 Minuten Cache-Gültigkeit
let isWeatherFetching = false;

const WEATHER_CODES = {
  0: { label: { de: 'Klarer Himmel', en: 'Clear sky', fr: 'Ciel dégagé', it: 'Cielo sereno', es: 'Cielo despejado', el: 'Καθαρός ουρανός' }, icon: 'sun', emoji: '☀️' },
  1: { label: { de: 'Überwiegend klar', en: 'Mainly clear', fr: 'Plutôt dégagé', it: 'Prevalentemente sereno', es: 'Mayormente despejado', el: 'Κυρίως αίθριος' }, icon: 'sun-medium', emoji: '🌤️' },
  2: { label: { de: 'Teilweise bewölkt', en: 'Partly cloudy', fr: 'Partiellement nuageux', it: 'Parzialmente nuvoloso', es: 'Parcialmente nublado', el: 'Μερικώς συννεφιασμένος' }, icon: 'cloud-sun', emoji: '⛅' },
  3: { label: { de: 'Bedeckt', en: 'Overcast', fr: 'Couvert', it: 'Coperto', es: 'Nublado', el: 'Συννεφιασμένος' }, icon: 'cloud', emoji: '☁️' },
  45: { label: { de: 'Nebel', en: 'Fog', fr: 'Brouillard', it: 'Nebbia', es: 'Niebla', el: 'Ομίχλη' }, icon: 'cloud-fog', emoji: '🌫️' },
  48: { label: { de: 'Reifnebel', en: 'Depositing rime fog', fr: 'Brouillard givrant', it: 'Nebbia con brina', es: 'Niebla con escarcha', el: 'Παγωμένη ομίχλη' }, icon: 'cloud-fog', emoji: '🌫️' },
  51: { label: { de: 'Leichter Nieselregen', en: 'Light drizzle', fr: 'Bruine légère', it: 'Pioggerella leggera', es: 'Llovizna ligera', el: 'Ελαφρύ ψιχάλισμα' }, icon: 'cloud-drizzle', emoji: '🌦️' },
  53: { label: { de: 'Nieselregen', en: 'Moderate drizzle', fr: 'Bruine modérée', it: 'Pioggerella', es: 'Llovizna moderada', el: 'Μέτριο ψιχάλισμα' }, icon: 'cloud-drizzle', emoji: '🌧️' },
  55: { label: { de: 'Starker Nieselregen', en: 'Dense drizzle', fr: 'Bruine dense', it: 'Pioggerella fitta', es: 'Llovizna densa', el: 'Πυκνό ψιχάλισμα' }, icon: 'cloud-rain', emoji: '🌧️' },
  61: { label: { de: 'Leichter Regen', en: 'Slight rain', fr: 'Pluie faible', it: 'Pioggia debole', es: 'Lluvia débil', el: 'Ελαφριά βροχή' }, icon: 'cloud-rain', emoji: '🌦️' },
  63: { label: { de: 'Mäßiger Regen', en: 'Moderate rain', fr: 'Pluie modérée', it: 'Pioggia moderata', es: 'Lluvia moderada', el: 'Μέτρια βροχή' }, icon: 'cloud-rain', emoji: '🌧️' },
  65: { label: { de: 'Starker Regen', en: 'Heavy rain', fr: 'Forte pluie', it: 'Pioggia forte', es: 'Lluvia forte', el: 'Δυνατή βροχή' }, icon: 'cloud-rain', emoji: '🌧️' },
  71: { label: { de: 'Leichter Schneefall', en: 'Slight snowfall', fr: 'Faible chute de neige', it: 'Nevicata debole', es: 'Nevada ligera', el: 'Ελαφριά χιονόπτωση' }, icon: 'snowflake', emoji: '🌨️' },
  73: { label: { de: 'Mäßiger Schneefall', en: 'Moderate snowfall', fr: 'Chute de neige modérée', it: 'Nevicata moderata', es: 'Nevada moderada', el: 'Μέτρια χιονόπτωση' }, icon: 'snowflake', emoji: '❄️' },
  75: { label: { de: 'Starker Schneefall', en: 'Heavy snowfall', fr: 'Forte chute de neige', it: 'Nevicata intensa', es: 'Nevada intensa', el: 'Πυκνή χιονόπτωση' }, icon: 'snowflake', emoji: '❄️' },
  80: { label: { de: 'Regenschauer', en: 'Rain showers', fr: 'Averses de pluie', it: 'Rovescio di pioggia', es: 'Chubascos de lluvia', el: 'Μπόρες βροχής' }, icon: 'cloud-rain', emoji: '🌦️' },
  81: { label: { de: 'Kräftige Schauer', en: 'Heavy showers', fr: 'Fortes averses', it: 'Forti rovesci', es: 'Fuertes chubascos', el: 'Έντονες μπόρες' }, icon: 'cloud-rain', emoji: '🌧️' },
  82: { label: { de: 'Sintflutartige Schauer', en: 'Violent showers', fr: 'Averses violentes', it: 'Nubifragio', es: 'Chubascos violentos', el: 'Καταρρακτώδης βροχή' }, icon: 'cloud-lightning', emoji: '⛈️' },
  95: { label: { de: 'Gewitter', en: 'Thunderstorm', fr: 'Orage', it: 'Temporale', es: 'Tormenta', el: 'Καταιγίδα' }, icon: 'cloud-lightning', emoji: '⚡' }
};

const WEATHER_ICON_REMOTE = 'https://cdn.jsdelivr.net/gh/basmilius/weather-icons@dev/production/fill/svg/';
// Ohne Erlaubnis (Wetter & Standort) werden keine Symbole von jsDelivr geladen: leeres Bild statt Anfrage.
function weatherIconBase() {
  return (typeof window !== 'undefined' && window.Consent && window.Consent.get('weather') === true)
    ? WEATHER_ICON_REMOTE
    : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22/%3E#';
}

function getWeatherIconUrl(wmoCode, isDay = 1) {
  const isNight = isDay === 0;
  const code = typeof wmoCode === 'number' ? wmoCode : 1;
  switch (code) {
    case 0: // Clear sky
      return `${weatherIconBase()}${isNight ? 'clear-night' : 'clear-day'}.svg`;
    case 1: // Mainly clear
      return `${weatherIconBase()}${isNight ? 'clear-night' : 'clear-day'}.svg`;
    case 2: // Partly cloudy
      return `${weatherIconBase()}${isNight ? 'partly-cloudy-night' : 'partly-cloudy-day'}.svg`;
    case 3: // Overcast
      return `${weatherIconBase()}${isNight ? 'overcast-night' : 'overcast-day'}.svg`;
    case 45: // Fog
    case 48: // Depositing rime fog
      return `${weatherIconBase()}${isNight ? 'fog-night' : 'fog-day'}.svg`;
    case 51: // Light drizzle
    case 53: // Moderate drizzle
    case 55: // Dense drizzle
      return `${weatherIconBase()}drizzle.svg`;
    case 56: // Light freezing drizzle
    case 57: // Dense freezing drizzle
    case 66: // Light freezing rain
    case 67: // Heavy freezing rain
      return `${weatherIconBase()}sleet.svg`;
    case 61: // Slight rain
    case 63: // Moderate rain
      return `${weatherIconBase()}rain.svg`;
    case 65: // Heavy rain
      return `${weatherIconBase()}extreme-rain.svg`;
    case 71: // Slight snow
    case 73: // Moderate snow
    case 75: // Heavy snow
    case 77: // Snow grains
    case 85: // Slight snow showers
    case 86: // Heavy snow showers
      return `${weatherIconBase()}snow.svg`;
    case 80: // Slight rain showers
    case 81: // Moderate rain showers
      return `${weatherIconBase()}${isNight ? 'partly-cloudy-night-rain' : 'partly-cloudy-day-rain'}.svg`;
    case 82: // Violent rain showers
      return `${weatherIconBase()}extreme-rain.svg`;
    case 95: // Thunderstorm
      return `${weatherIconBase()}thunderstorms.svg`;
    case 96: // Thunderstorm with slight hail
    case 99: // Thunderstorm with heavy hail
      return `${weatherIconBase()}thunderstorms-rain.svg`;
    default:
      return `${weatherIconBase()}${isNight ? 'clear-night' : 'clear-day'}.svg`;
  }
}
window.getWeatherIconUrl = getWeatherIconUrl;

function getWeatherInfo(code) {
  const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
  const item = WEATHER_CODES[code] || {
    label: { de: 'Heiter', en: 'Fair', fr: 'Clair', it: 'Sereno', es: 'Despejado', el: 'Αίθριος' },
    icon: 'sun',
    emoji: '☀️'
  };
  return {
    text: item.label[lang] || item.label.en || 'Clear',
    icon: item.icon,
    emoji: item.emoji
  };
}

function generateFallbackWeatherData(loc = currentWeatherLocation) {
  const now = new Date();
  const currentHour = now.getHours();
  const month = now.getMonth();
  const baseTemp = (month >= 4 && month <= 8) ? 21 : (month >= 9 && month <= 10 || month >= 2 && month <= 3) ? 15 : 8;
  const hourOffset = (currentHour >= 12 && currentHour <= 17) ? 3 : (currentHour >= 0 && currentHour <= 6) ? -4 : 0;
  const currentTemp = baseTemp + hourOffset;
  const isDay = (currentHour >= 6 && currentHour < 20) ? 1 : 0;
  
  const hourlyTimes = [];
  const hourlyTemps = [];
  const hourlyCodes = [];
  const hourlyIsDay = [];
  for (let i = 0; i < 24; i++) {
    const hDate = new Date(now);
    hDate.setHours(i, 0, 0, 0);
    hourlyTimes.push(hDate.toISOString());
    const hDiff = (i >= 12 && i <= 17) ? 3 : (i >= 0 && i <= 6) ? -4 : 0;
    hourlyTemps.push(baseTemp + hDiff);
    hourlyCodes.push(i % 4 === 0 ? 1 : (i % 2 === 0 ? 2 : 0));
    hourlyIsDay.push((i >= 6 && i < 20) ? 1 : 0);
  }

  const dailyTimes = [];
  const dailyCodes = [];
  const dailyMax = [];
  const dailyMin = [];
  for (let i = 0; i < 7; i++) {
    const dDate = new Date(now);
    dDate.setDate(dDate.getDate() + i);
    dailyTimes.push(dDate.toISOString());
    dailyCodes.push((i % 2 === 0) ? 1 : 2);
    dailyMax.push(baseTemp + 3 + (i % 2));
    dailyMin.push(baseTemp - 3 - (i % 2));
  }

  return {
    latitude: loc.lat || 52.52,
    longitude: loc.lon || 13.41,
    current: {
      temperature_2m: currentTemp,
      relative_humidity_2m: 58,
      apparent_temperature: currentTemp - 1,
      precipitation: 0,
      weather_code: 1,
      is_day: isDay,
      wind_speed_10m: 12
    },
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTemps,
      weather_code: hourlyCodes,
      is_day: hourlyIsDay
    },
    daily: {
      time: dailyTimes,
      weather_code: dailyCodes,
      temperature_2m_max: dailyMax,
      temperature_2m_min: dailyMin,
      precipitation_probability_max: [10, 15, 20, 5, 0, 10, 15]
    }
  };
}

async function fetchLocalWeather(force = false) {
  const container = document.getElementById('weather-content-area');
  const now = Date.now();
  const hasValidCache = cachedWeatherData && cachedWeatherData.current && typeof cachedWeatherData.current.temperature_2m === 'number';
  const isStale = (now - cachedWeatherTimestamp) > WEATHER_CACHE_TTL;

  // 1. Sofort vorhandene Daten anzeigen, damit nichts flackert
  if (hasValidCache) {
    updateDateWeatherWidget(cachedWeatherData);
    if (container && !force && !isStale) {
      renderWeatherData(cachedWeatherData);
      fetchPinnedCitiesWeather();
      return;
    }
  } else {
    // Sofortige Default-Anzeige setzen, damit die Badge niemals auf "--°" stehen bleibt
    const initialFallback = generateFallbackWeatherData(currentWeatherLocation);
    updateDateWeatherWidget(initialFallback);
    if (container && !cachedWeatherData) {
      renderWeatherData(initialFallback);
    }
  }

  // 2. Wenn weder Cache vorhanden noch force/stale nötig ist, beenden
  if (!force && !isStale && hasValidCache) {
    fetchPinnedCitiesWeather();
    return;
  }

  if (isWeatherFetching) return;

  // Offline Check
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const data = hasValidCache ? cachedWeatherData : generateFallbackWeatherData(currentWeatherLocation);
    updateDateWeatherWidget(data);
    if (container) renderWeatherData(data);
    return;
  }

  // Ladeanzeige nur wenn gar keine Daten da sind
  if (container && !hasValidCache && !container.innerHTML.trim()) {
    container.innerHTML = `
      <div class="py-8 text-center text-gray-400 space-y-2">
        <div class="w-7 h-7 mx-auto border-2 border-sky-400 border-t-transparent rounded-full animate-spin"></div>
        <div class="text-xs font-semibold">${tr({ de: 'Lade aktuelles Wetter...', en: 'Fetching live weather...', fr: 'Chargement météo...', it: 'Caricamento meteo...', es: 'Cargando clima...', el: 'Φόρτωση καιρού...' })}</div>
      </div>
    `;
  }

  isWeatherFetching = true;

  try {
    const lat = currentWeatherLocation.lat || 52.52;
    const lon = currentWeatherLocation.lon || 13.41;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,is_day,wind_speed_10m&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;

    let data = null;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        data = await res.json();
      }
    } catch (netErr) {
      console.warn("Wetter API Verbindungsversuch fehlgeschlagen, nutze Fallback:", netErr.message);
    }

    if (!data || !data.current || typeof data.current.temperature_2m !== 'number') {
      data = hasValidCache ? cachedWeatherData : generateFallbackWeatherData(currentWeatherLocation);
    }

    cachedWeatherData = data;
    cachedWeatherTimestamp = Date.now();
    try {
      localStorage.setItem('flow_weather_timestamp', String(cachedWeatherTimestamp));
      if (typeof AppStorage !== 'undefined') {
        AppStorage.set('flow_weather_cache', data);
      } else {
        localStorage.setItem('flow_weather_cache', JSON.stringify(data));
      }
    } catch (e) {}

    updateDateWeatherWidget(data);
    if (container) {
      renderWeatherData(data);
    }
  } catch (err) {
    console.warn("Wetter-Ladefehler:", err);
    const fb = hasValidCache ? cachedWeatherData : generateFallbackWeatherData(currentWeatherLocation);
    updateDateWeatherWidget(fb);
    if (container) renderWeatherData(fb);
  } finally {
    isWeatherFetching = false;
    fetchPinnedCitiesWeather();
  }
}

function renderImmediateFallbackBadge() {
  const badgeEl = document.getElementById('date-weather-badge');
  const imgEl = document.getElementById('date-weather-icon-img');
  const tempEl = document.getElementById('date-weather-temp');
  if (badgeEl && tempEl) {
    const currentHour = new Date().getHours();
    const isDay = (currentHour >= 6 && currentHour < 20) ? 1 : 0;
    if (imgEl) {
      imgEl.src = getWeatherIconUrl(1, isDay);
    }
    tempEl.innerText = weatherUnit === 'f' ? '68°F' : '20°';
    badgeEl.title = `${currentWeatherLocation.name}: 20° • ${tr({ de: 'Heiter', en: 'Fair', fr: 'Éclaircies', it: 'Sereno', es: 'Despejado', el: 'Αίθριος' })}`;
    badgeEl.classList.remove('hidden');
    badgeEl.classList.add('flex');
  }
}

async function fetchPinnedCitiesWeather() {
  if (!pinnedWeatherCities || pinnedWeatherCities.length === 0) return;
  
  // Alle vorausgewählten Städte parallel abrufen
  try {
    const promises = pinnedWeatherCities.map(async (city) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && data.current) {
            cachedPinnedCitiesWeather[city.name] = {
              temp: data.current.temperature_2m,
              code: data.current.weather_code,
              isDay: typeof data.current.is_day === 'number' ? data.current.is_day : 1,
              time: Date.now()
            };
          }
        }
      } catch(e) {
        if (!cachedPinnedCitiesWeather[city.name] && typeof city.defaultTemp === 'number') {
          cachedPinnedCitiesWeather[city.name] = {
            temp: city.defaultTemp,
            code: city.defaultCode || 1,
            isDay: 1,
            time: Date.now()
          };
        }
      }
    });

    await Promise.allSettled(promises);
    localStorage.setItem('flow_weather_pinned_cache', JSON.stringify(cachedPinnedCitiesWeather));
    renderPinnedCitiesUI();
    updateDateWeatherWidget(cachedWeatherData);
  } catch (e) {
    console.warn("Pinned cities weather fetch error:", e);
  }
}

function renderPinnedCitiesUI() {
  const container = document.getElementById('weather-pinned-cities-container');
  if (!container) return;

  const isCurrentPinned = pinnedWeatherCities.some(c => c.name.toLowerCase() === currentWeatherLocation.name.toLowerCase());
  const capitalNames = new Set(DEFAULT_PINNED_CITIES.map(c => c.name.toLowerCase()));

  const pillsHtml = pinnedWeatherCities.map((city, idx) => {
    const isSelected = city.name.toLowerCase() === currentWeatherLocation.name.toLowerCase();
    const cityData = cachedPinnedCitiesWeather[city.name];
    const isCapital = capitalNames.has(city.name.toLowerCase());
    const matchedCapitalKey = Object.keys(LANGUAGE_CAPITALS).find(k => LANGUAGE_CAPITALS[k].name.toLowerCase() === city.name.toLowerCase());
    const flag = city.flag || (matchedCapitalKey ? LANGUAGE_CAPITALS[matchedCapitalKey].flag : '');

    let tempStr = '20°';
    let code = city.defaultCode || 1;
    let isDay = 1;
    if (cityData && typeof cityData.temp !== 'undefined') {
      let t = Math.round(cityData.temp);
      if (weatherUnit === 'f') t = Math.round((t * 9/5) + 32);
      tempStr = `${t}°`;
      code = cityData.code;
      if (typeof cityData.isDay === 'number') isDay = cityData.isDay;
    } else if (typeof city.defaultTemp === 'number') {
      let t = city.defaultTemp;
      if (weatherUnit === 'f') t = Math.round((t * 9/5) + 32);
      tempStr = `${t}°`;
    }

    const iconUrl = getWeatherIconUrl(code, isDay);

    return `
      <div onclick="selectPinnedCityByIndex(${idx})" class="group/pin flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs transition cursor-pointer select-none ${isSelected ? 'bg-sky-500/25 border border-sky-400/80 text-sky-200 font-bold shadow-sm shadow-sky-500/20' : 'bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white'}">
        <span class="text-xs shrink-0 flex items-center gap-1">${flag ? `<span class="text-[11px]">${escapeHtml(flag)}</span>` : ''}<img src="${iconUrl}" width="14" height="14" decoding="async" class="w-3.5 h-3.5 object-contain shrink-0" alt="Weather" /></span>
        <span class="truncate font-semibold max-w-[90px]">${typeof escapeHtml === 'function' ? escapeHtml(city.name) : city.name}</span>
        <span class="font-mono text-[11px] font-bold ${isSelected ? 'text-sky-300' : 'text-gray-400 group-hover/pin:text-gray-200'}">${tempStr}</span>
        ${!isCapital && pinnedWeatherCities.length > 1 ? `
          <button onclick="event.stopPropagation(); removePinnedCity(${idx})" class="text-gray-500 hover:text-rose-400 text-[10px] ml-0.5 opacity-60 hover:opacity-100 p-0.5 cursor-pointer" title="${tr({ de: 'Ort entfernen', en: 'Remove city', fr: 'Supprimer la ville', it: 'Rimuovi città', es: 'Eliminar ciudad', el: 'Αφαίρεση πόλης' })}">✕</button>
        ` : ''}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="space-y-1.5 pt-1 pb-1">
      <div class="flex items-center justify-between text-[9.5px] font-bold text-gray-400 uppercase font-mono tracking-wider">
        <span class="flex items-center gap-1">
          <i data-lucide="globe" class="w-3 h-3 text-sky-400"></i>
          <span>${tr({ de: 'Hauptstädte & Eigene Orte', en: 'Language Capitals & Cities', fr: 'Capitales & Villes', it: 'Capitali & Città', es: 'Capitales & Ciudades', el: 'Πρωτεύουσες & Πόλεις' })}</span>
        </span>
        <button onclick="togglePinCurrentCity()" class="text-sky-400 hover:text-sky-300 text-[9.5px] font-semibold flex items-center gap-1 transition cursor-pointer">
          <i data-lucide="${isCurrentPinned ? 'check' : 'plus'}" class="w-3 h-3"></i>
          <span>${isCurrentPinned ? tr({ de: 'Ort gespeichert', en: 'Saved', fr: 'Enregistré', it: 'Salvato', es: 'Guardado', el: 'Αποθηκεύτηκε' }) : tr({ de: '+ Als Favorit speichern', en: '+ Save favorite', fr: '+ Enregistrer favori', it: '+ Salva preferito', es: '+ Guardar favorito', el: '+ Αποθήκευση αγαπημένου' })}</span>
        </button>
      </div>
      <div class="flex flex-wrap gap-1.5 max-h-[85px] overflow-y-auto scrollbar-none py-0.5">
        ${pillsHtml}
      </div>
    </div>
  `;
  if (typeof renderLucideIcons === 'function') {
    renderLucideIcons(false, container);
  } else if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }
}

function togglePinCurrentCity() {
  const existingIdx = pinnedWeatherCities.findIndex(c => c.name.toLowerCase() === currentWeatherLocation.name.toLowerCase());
  if (existingIdx >= 0) {
    if (pinnedWeatherCities.length > 1) {
      pinnedWeatherCities.splice(existingIdx, 1);
      if (typeof showToast === 'function') showToast(tr({ de: `${currentWeatherLocation.name} entfernt`, en: `${currentWeatherLocation.name} removed` }));
    }
  } else {
    pinnedWeatherCities.push({ ...currentWeatherLocation, defaultTemp: 20, defaultCode: 1 });
    if (typeof showToast === 'function') showToast(tr({ de: `${currentWeatherLocation.name} als Favorit gespeichert`, en: `${currentWeatherLocation.name} saved as favorite` }));
  }
  localStorage.setItem('flow_weather_pinned_cities', JSON.stringify(pinnedWeatherCities));
  renderPinnedCitiesUI();
  fetchPinnedCitiesWeather();
}
window.togglePinCurrentCity = togglePinCurrentCity;

function removePinnedCity(index) {
  if (index >= 0 && index < pinnedWeatherCities.length && pinnedWeatherCities.length > 1) {
    const removed = pinnedWeatherCities.splice(index, 1)[0];
    localStorage.setItem('flow_weather_pinned_cities', JSON.stringify(pinnedWeatherCities));
    renderPinnedCitiesUI();
    if (typeof showToast === 'function' && removed) {
      showToast(tr({ de: `${removed.name} entfernt`, en: `${removed.name} removed` }));
    }
  }
}
window.removePinnedCity = removePinnedCity;

function updateDateWeatherWidget(data) {
  const badgeEl = document.getElementById('date-weather-badge');
  const imgEl = document.getElementById('date-weather-icon-img');
  const tempEl = document.getElementById('date-weather-temp');
  if (!badgeEl || !tempEl) return;

  let currentTemp = 20;
  let code = 1;
  let isDay = (new Date().getHours() >= 6 && new Date().getHours() < 20) ? 1 : 0;

  if (data && data.current && typeof data.current.temperature_2m === 'number') {
    currentTemp = Math.round(data.current.temperature_2m);
    if (weatherUnit === 'f') {
      currentTemp = Math.round((currentTemp * 9/5) + 32);
    }
    code = typeof data.current.weather_code === 'number' ? data.current.weather_code : 1;
    if (typeof data.current.is_day === 'number') isDay = data.current.is_day;
  } else if (cachedPinnedCitiesWeather[currentWeatherLocation.name] && typeof cachedPinnedCitiesWeather[currentWeatherLocation.name].temp !== 'undefined') {
    const cData = cachedPinnedCitiesWeather[currentWeatherLocation.name];
    currentTemp = Math.round(cData.temp);
    if (weatherUnit === 'f') currentTemp = Math.round((currentTemp * 9/5) + 32);
    code = cData.code || 1;
    if (typeof cData.isDay === 'number') isDay = cData.isDay;
  }

  const info = getWeatherInfo(code);
  const iconUrl = getWeatherIconUrl(code, isDay);

  const unitSymbol = weatherUnit === 'f' ? '°F' : '°';
  tempEl.innerText = `${currentTemp}${unitSymbol}`;

  if (imgEl) {
    imgEl.src = iconUrl;
    imgEl.alt = info.text;
  }

  // Multi-City Übersicht im Tooltip zusammenfassen
  let multiSummary = `${currentWeatherLocation.name}: ${currentTemp}${unitSymbol} • ${info.text}`;
  if (pinnedWeatherCities && pinnedWeatherCities.length > 1) {
    const others = pinnedWeatherCities
      .map(c => {
        const cData = cachedPinnedCitiesWeather[c.name];
        if (cData && typeof cData.temp !== 'undefined') {
          let ct = Math.round(cData.temp);
          if (weatherUnit === 'f') ct = Math.round((ct * 9/5) + 32);
          const cEmoji = getWeatherInfo(cData.code).emoji || '';
          return `${c.name} ${cEmoji} ${ct}${unitSymbol}`;
        }
        return c.name;
      })
      .join(' · ');
    if (others) multiSummary = `${multiSummary}\nOrte: ${others}`;
  }

  badgeEl.title = multiSummary;
  badgeEl.classList.remove('hidden');
  badgeEl.classList.add('flex');
}
window.updateDateWeatherWidget = updateDateWeatherWidget;
  window.generateFallbackWeatherData = generateFallbackWeatherData;



function renderWeatherData(data) {
  if (!data || !data.current || typeof data.current.temperature_2m !== 'number') {
    data = generateFallbackWeatherData(currentWeatherLocation);
  }
  updateDateWeatherWidget(data);
  const container = document.getElementById('weather-content-area');
  if (!container) return;

  const current = data.current || {};
  const daily = data.daily || {};
  const hourly = data.hourly || {};

  let temp = typeof current.temperature_2m === 'number' ? current.temperature_2m : 20;
  let feels = typeof current.apparent_temperature === 'number' ? current.apparent_temperature : temp;
  let maxTemp = (daily.temperature_2m_max && typeof daily.temperature_2m_max[0] === 'number') ? daily.temperature_2m_max[0] : temp + 3;
  let minTemp = (daily.temperature_2m_min && typeof daily.temperature_2m_min[0] === 'number') ? daily.temperature_2m_min[0] : temp - 4;
  let isDay = (typeof current.is_day === 'number') ? current.is_day : ((new Date().getHours() >= 6 && new Date().getHours() < 20) ? 1 : 0);

  if (weatherUnit === 'f') {
    temp = (temp * 9/5) + 32;
    feels = (feels * 9/5) + 32;
    maxTemp = (maxTemp * 9/5) + 32;
    minTemp = (minTemp * 9/5) + 32;
  }

  const unitSymbol = weatherUnit === 'f' ? '°F' : '°C';
  const code = typeof current.weather_code === 'number' ? current.weather_code : 1;
  const info = getWeatherInfo(code);
  const mainIconUrl = getWeatherIconUrl(code, isDay);
  const windSpeed = typeof current.wind_speed_10m === 'number' ? Math.round(current.wind_speed_10m) : 12;
  const humidity = typeof current.relative_humidity_2m === 'number' ? current.relative_humidity_2m : 60;

  // 24h Verlauf (nächste 6 Stunden)
  let hourlyPills = '';
  if (hourly.time && hourly.temperature_2m && hourly.temperature_2m.length > 0) {
    const currentHour = new Date().getHours();
    for (let i = currentHour; i < currentHour + 6 && i < hourly.time.length; i++) {
      const timeStr = `${String(i % 24).padStart(2, '0')}:00`;
      let hTemp = hourly.temperature_2m[i] ?? temp;
      if (weatherUnit === 'f') hTemp = (hTemp * 9/5) + 32;
      const hCode = (hourly.weather_code && typeof hourly.weather_code[i] === 'number') ? hourly.weather_code[i] : 1;
      const hIsDay = (hourly.is_day && typeof hourly.is_day[i] === 'number') ? hourly.is_day[i] : ((i % 24 >= 6 && i % 24 < 20) ? 1 : 0);
      const hIconUrl = getWeatherIconUrl(hCode, hIsDay);
      hourlyPills += `
        <div class="flex flex-col items-center gap-1 p-2 bg-white/5 rounded-xl min-w-[54px] border border-white/5 shrink-0">
          <span class="text-[9px] text-gray-400 font-mono">${timeStr}</span>
          <img src="${hIconUrl}" width="20" height="20" decoding="async" class="w-5 h-5 object-contain my-0.5" alt="Forecast" />
          <span class="text-[10px] font-bold text-white">${Math.round(hTemp)}°</span>
        </div>
      `;
    }
  }

  // 5-Tage Vorschau
  let dailyCards = '';
  if (daily.time && daily.temperature_2m_max && daily.temperature_2m_max.length > 1) {
    const daysDE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const daysEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
    const dayNames = lang === 'en' ? daysEN : daysDE;

    for (let i = 1; i < 5 && i < daily.time.length; i++) {
      const dDate = new Date(daily.time[i]);
      const dName = dayNames[dDate.getDay()] || 'Tag';
      let dMax = daily.temperature_2m_max[i] ?? (temp + 2);
      let dMin = (daily.temperature_2m_min && daily.temperature_2m_min[i]) ?? (temp - 3);
      if (weatherUnit === 'f') {
        dMax = (dMax * 9/5) + 32;
        dMin = (dMin * 9/5) + 32;
      }
      const dCode = (daily.weather_code && typeof daily.weather_code[i] === 'number') ? daily.weather_code[i] : 1;
      const dInfo = getWeatherInfo(dCode);
      const dIconUrl = getWeatherIconUrl(dCode, 1);
      dailyCards += `
        <div class="flex items-center justify-between p-2 bg-black/30 rounded-xl border border-white/5 text-xs">
          <span class="font-bold text-gray-300 w-8 font-mono">${dName}</span>
          <div class="flex items-center gap-2 text-gray-200">
            <img src="${dIconUrl}" width="16" height="16" decoding="async" class="w-4 h-4 object-contain shrink-0" alt="Day forecast" />
            <span class="text-[10px] text-gray-400 truncate max-w-[90px]">${dInfo.text}</span>
          </div>
          <div class="font-mono text-[10px] space-x-1">
            <span class="text-white font-bold">${Math.round(dMax)}°</span>
            <span class="text-gray-500">${Math.round(dMin)}°</span>
          </div>
        </div>
      `;
    }
  }

  const curLang = typeof currentLang !== 'undefined' ? currentLang : 'de';
  const flag = currentWeatherLocation.flag || (LANGUAGE_CAPITALS[curLang] ? LANGUAGE_CAPITALS[curLang].flag : '');

  container.innerHTML = `
    <!-- Haupt-Wetterkarte -->
    <div class="bg-gradient-to-br from-sky-500/20 via-indigo-950/40 to-black/60 border border-sky-500/30 rounded-2xl p-3.5 flex flex-col gap-3 shadow-lg">
      <div class="flex items-start justify-between">
        <div>
          <div class="flex items-center gap-1.5 text-white font-bold text-sm">
            ${flag ? `<span class="text-sm shrink-0">${escapeHtml(flag)}</span>` : ''}
            <i data-lucide="map-pin" class="w-3.5 h-3.5 text-sky-400"></i>
            <span>${typeof escapeHtml === 'function' ? escapeHtml(wxPlace(currentWeatherLocation.name)) : (wxPlace(currentWeatherLocation.name) || '')}</span>
            <span class="text-[10px] text-gray-400 font-normal">(${typeof escapeHtml === 'function' ? escapeHtml(wxPlace(currentWeatherLocation.country) || '') : (wxPlace(currentWeatherLocation.country) || '')})</span>
          </div>
          <div class="text-[11px] text-sky-300 font-medium mt-1 flex items-center gap-2">
            <img src="${mainIconUrl}" width="28" height="28" decoding="async" class="w-7 h-7 object-contain drop-shadow-sm shrink-0" alt="${info.text}" />
            <span>${info.text}</span>
          </div>
        </div>

        <div class="text-right">
          <div class="text-3xl font-display font-black text-white leading-none">${Math.round(temp)}${unitSymbol}</div>
          <div class="text-[9px] text-gray-400 font-mono mt-1">
            H: ${Math.round(maxTemp)}° · T: ${Math.round(minTemp)}°
          </div>
        </div>
      </div>

      <!-- Details (Wind, Feuchte, Gefühlt) -->
      <div class="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
        <div class="p-1.5 bg-black/40 rounded-xl border border-white/5">
          <div class="text-[8px] text-gray-400 uppercase font-mono">${tr({ de: 'Gefühlt', en: 'Feels like', fr: 'Ressenti', it: 'Percepita', es: 'Sensación', el: 'Αίσθηση' })}</div>
          <div class="text-xs font-bold text-white font-mono mt-0.5">${Math.round(feels)}${unitSymbol}</div>
        </div>
        <div class="p-1.5 bg-black/40 rounded-xl border border-white/5">
          <div class="text-[8px] text-gray-400 uppercase font-mono">${tr({ de: 'Wind', en: 'Wind', fr: 'Vent', it: 'Vento', es: 'Viento', el: 'Άνεμος' })}</div>
          <div class="text-xs font-bold text-white font-mono mt-0.5">${windSpeed} km/h</div>
        </div>
        <div class="p-1.5 bg-black/40 rounded-xl border border-white/5">
          <div class="text-[8px] text-gray-400 uppercase font-mono">${tr({ de: 'Feuchte', en: 'Humidity', fr: 'Humidité', it: 'Umidità', es: 'Humedad', el: 'Υγρασία' })}</div>
          <div class="text-xs font-bold text-white font-mono mt-0.5">${humidity}%</div>
        </div>
      </div>
    </div>

    <!-- Stündlicher Verlauf -->
    <div class="space-y-1.5">
      <div class="text-[10px] font-bold text-gray-400 uppercase font-mono tracking-wider">${tr({ de: 'Stündliche Vorschau', en: 'Hourly Forecast', fr: 'Prévisions par heure', it: 'Previsioni orarie', es: 'Pronóstico por hora', el: 'Ωριαία πρόγνωση' })}</div>
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">${hourlyPills}</div>
    </div>

    <!-- 5-Tage-Vorschau -->
    <div class="space-y-1.5">
      <div class="text-[10px] font-bold text-gray-400 uppercase font-mono tracking-wider">${tr({ de: 'Kommende Tage', en: 'Next Days', fr: 'Prochains jours', it: 'Prossimi giorni', es: 'Próximos días', el: 'Επόμενες ημέρες' })}</div>
      <div class="flex flex-col gap-1.5">${dailyCards}</div>
    </div>
  `;

  const locDisplay = document.getElementById('weather-location-display');
  if (locDisplay) {
    locDisplay.innerText = `${wxPlace(currentWeatherLocation.name)}${currentWeatherLocation.country ? ' · ' + wxPlace(currentWeatherLocation.country) : ''}`;
  }
  const searchInput = document.getElementById('weather-city-input');
  if (searchInput && document.activeElement !== searchInput && !searchInput.value) {
    searchInput.placeholder = `${currentWeatherLocation.name} (${tr({ de: 'oder Stadt suchen...', en: 'or search city...', fr: 'ou rechercher une ville...', it: 'o cerca città...', es: 'o buscar ciudad...', el: 'ή αναζήτηση πόλης...' })})`;
  }

  if (typeof renderLucideIcons === 'function') {
    renderLucideIcons(false, container);
  } else if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }
}

let weatherSearchDebounceTimer = null;
function handleWeatherSearchInput(val) {
  if (weatherSearchDebounceTimer) clearTimeout(weatherSearchDebounceTimer);
  if (!val || val.trim().length < 2) {
    const resultsContainer = document.getElementById('weather-search-results');
    if (resultsContainer) resultsContainer.classList.add('hidden');
    return;
  }
  weatherSearchDebounceTimer = setTimeout(() => {
    searchWeatherCity(val);
  }, 280);
}

function updateWeatherDisplay() {
  if (cachedWeatherData) {
    renderWeatherData(cachedWeatherData);
  } else {
    fetchLocalWeather(true);
  }
  renderPinnedCitiesUI();
  fetchPinnedCitiesWeather();
}
window.updateWeatherDisplay = updateWeatherDisplay;

const PRESET_CITY_COORDINATES = {
  'berlin': { name: 'Berlin', country: 'Deutschland', lat: 52.5244, lon: 13.4105 },
  'münchen': { name: 'München', country: 'Deutschland', lat: 48.1371, lon: 11.5754 },
  'munchen': { name: 'München', country: 'Deutschland', lat: 48.1371, lon: 11.5754 },
  'hamburg': { name: 'Hamburg', country: 'Deutschland', lat: 53.5511, lon: 9.9937 },
  'köln': { name: 'Köln', country: 'Deutschland', lat: 50.9375, lon: 6.9603 },
  'koln': { name: 'Köln', country: 'Deutschland', lat: 50.9375, lon: 6.9603 },
  'frankfurt': { name: 'Frankfurt am Main', country: 'Deutschland', lat: 50.1109, lon: 8.6821 },
  'stuttgart': { name: 'Stuttgart', country: 'Deutschland', lat: 48.7758, lon: 9.1829 },
  'düsseldorf': { name: 'Düsseldorf', country: 'Deutschland', lat: 51.2277, lon: 6.7735 },
  'dusseldorf': { name: 'Düsseldorf', country: 'Deutschland', lat: 51.2277, lon: 6.7735 },
  'dortmund': { name: 'Dortmund', country: 'Deutschland', lat: 51.5136, lon: 7.4653 },
  'essen': { name: 'Essen', country: 'Deutschland', lat: 51.4556, lon: 7.0116 },
  'leipzig': { name: 'Leipzig', country: 'Deutschland', lat: 51.3397, lon: 12.3731 },
  'bremen': { name: 'Bremen', country: 'Deutschland', lat: 53.0793, lon: 8.8017 },
  'dresden': { name: 'Dresden', country: 'Deutschland', lat: 51.0504, lon: 13.7373 },
  'hannover': { name: 'Hannover', country: 'Deutschland', lat: 52.3759, lon: 9.7320 },
  'nürnberg': { name: 'Nürnberg', country: 'Deutschland', lat: 49.4521, lon: 11.0767 },
  'nurnberg': { name: 'Nürnberg', country: 'Deutschland', lat: 49.4521, lon: 11.0767 },
  'potsdam': { name: 'Potsdam', country: 'Deutschland', lat: 52.3988, lon: 13.0657 },
  'kiel': { name: 'Kiel', country: 'Deutschland', lat: 54.3233, lon: 10.1228 },
  'erfurt': { name: 'Erfurt', country: 'Deutschland', lat: 50.9848, lon: 11.0299 },
  'magdeburg': { name: 'Magdeburg', country: 'Deutschland', lat: 52.1205, lon: 11.6276 },
  'mainz': { name: 'Mainz', country: 'Deutschland', lat: 49.9929, lon: 8.2473 },
  'wiesbaden': { name: 'Wiesbaden', country: 'Deutschland', lat: 50.0782, lon: 8.2398 },
  'saarbrücken': { name: 'Saarbrücken', country: 'Deutschland', lat: 49.2402, lon: 6.9969 },
  'saarbrucken': { name: 'Saarbrücken', country: 'Deutschland', lat: 49.2402, lon: 6.9969 },
  'schwerin': { name: 'Schwerin', country: 'Deutschland', lat: 53.6355, lon: 11.4012 },
  'augsburg': { name: 'Augsburg', country: 'Deutschland', lat: 48.3705, lon: 10.8978 },
  'freiburg': { name: 'Freiburg', country: 'Deutschland', lat: 47.9990, lon: 7.8421 },
  'heidelberg': { name: 'Heidelberg', country: 'Deutschland', lat: 49.3988, lon: 8.6724 },
  'karlsruhe': { name: 'Karlsruhe', country: 'Deutschland', lat: 49.0069, lon: 8.4037 },
  'mannheim': { name: 'Mannheim', country: 'Deutschland', lat: 49.4875, lon: 8.4660 },
  'bonn': { name: 'Bonn', country: 'Deutschland', lat: 50.7374, lon: 7.0982 },
  'münster': { name: 'Münster', country: 'Deutschland', lat: 51.9607, lon: 7.6261 },
  'munster': { name: 'Münster', country: 'Deutschland', lat: 51.9607, lon: 7.6261 },
  'bielefeld': { name: 'Bielefeld', country: 'Deutschland', lat: 52.0302, lon: 8.5325 },
  'aachen': { name: 'Aachen', country: 'Deutschland', lat: 50.7753, lon: 6.0839 },
  'kassel': { name: 'Kassel', country: 'Deutschland', lat: 51.3127, lon: 9.4797 },
  'rostock': { name: 'Rostock', country: 'Deutschland', lat: 54.0924, lon: 12.0991 },
  'wien': { name: 'Wien', country: 'Österreich', lat: 48.2082, lon: 16.3738 },
  'vienna': { name: 'Wien', country: 'Österreich', lat: 48.2082, lon: 16.3738 },
  'graz': { name: 'Graz', country: 'Österreich', lat: 47.0707, lon: 15.4395 },
  'salzburg': { name: 'Salzburg', country: 'Österreich', lat: 47.8095, lon: 13.0550 },
  'innsbruck': { name: 'Innsbruck', country: 'Österreich', lat: 47.2692, lon: 11.4041 },
  'linz': { name: 'Linz', country: 'Österreich', lat: 48.3069, lon: 14.2858 },
  'klagenfurt': { name: 'Klagenfurt', country: 'Österreich', lat: 46.6247, lon: 14.3053 },
  'zürich': { name: 'Zürich', country: 'Schweiz', lat: 47.3769, lon: 8.5417 },
  'zurich': { name: 'Zürich', country: 'Schweiz', lat: 47.3769, lon: 8.5417 },
  'bern': { name: 'Bern', country: 'Schweiz', lat: 46.9480, lon: 7.4474 },
  'basel': { name: 'Basel', country: 'Schweiz', lat: 47.5596, lon: 7.5886 },
  'genf': { name: 'Genf', country: 'Schweiz', lat: 46.2044, lon: 6.1432 },
  'luzern': { name: 'Luzern', country: 'Schweiz', lat: 47.0502, lon: 8.3093 },
  'st. gallen': { name: 'St. Gallen', country: 'Schweiz', lat: 47.4245, lon: 9.3767 },
  'winterthur': { name: 'Winterthur', country: 'Schweiz', lat: 47.4984, lon: 8.7237 },
  'lugano': { name: 'Lugano', country: 'Schweiz', lat: 46.0037, lon: 8.9511 },
  'london': { name: 'London', country: 'Großbritannien', lat: 51.5074, lon: -0.1278 },
  'paris': { name: 'Paris', country: 'Frankreich', lat: 48.8566, lon: 2.3522 },
  'rom': { name: 'Rom', country: 'Italien', lat: 41.9028, lon: 12.4964 },
  'rome': { name: 'Rom', country: 'Italien', lat: 41.9028, lon: 12.4964 },
  'madrid': { name: 'Madrid', country: 'Spanien', lat: 40.4168, lon: -3.7038 },
  'barcelona': { name: 'Barcelona', country: 'Spanien', lat: 41.3879, lon: 2.1699 },
  'athen': { name: 'Athen', country: 'Griechenland', lat: 37.9838, lon: 23.7275 },
  'new york': { name: 'New York', country: 'USA', lat: 40.7128, lon: -74.0060 },
  'tokio': { name: 'Tokio', country: 'Japan', lat: 35.6762, lon: 139.6503 },
  'amsterdam': { name: 'Amsterdam', country: 'Niederlande', lat: 52.3676, lon: 4.9041 }
};

async function searchWeatherCity(query) {
  if (typeof document === "undefined") return;
  if (!query || query.trim().length < 2) {
    const resultsContainer = document.getElementById('weather-search-results');
    if (resultsContainer) resultsContainer.classList.add('hidden');
    return;
  }
  const clean = query.trim().toLowerCase();
  const resultsContainer = document.getElementById('weather-search-results');
  if (!resultsContainer) return;

  // 1. Lokale Sofort-Treffer
  const localMatches = Object.keys(PRESET_CITY_COORDINATES)
    .filter(k => k.includes(clean) || PRESET_CITY_COORDINATES[k].name.toLowerCase().includes(clean))
    .map(k => PRESET_CITY_COORDINATES[k]);
  
  const uniqueLocal = [];
  const seenNames = new Set();
  for (const m of localMatches) {
    if (!seenNames.has(m.name)) {
      seenNames.add(m.name);
      uniqueLocal.push(m);
    }
  }

  const renderButtons = (items) => {
    resultsContainer.innerHTML = '';
    if (!items || items.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'p-2 text-xs text-gray-400 italic';
      emptyDiv.textContent = tr({ de: 'Keine Stadt gefunden.', en: 'No city found.', fr: 'Aucune ville trouvée.', it: 'Nessuna città trovata.', es: 'No se encontró la ciudad.', el: 'Δεν βρέθηκε πόλη.' });
      resultsContainer.appendChild(emptyDiv);
      resultsContainer.classList.remove('hidden');
      return;
    }

    items.forEach(r => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-full p-2 text-left text-xs text-gray-200 hover:text-white hover:bg-sky-500/25 rounded-lg transition flex items-center justify-between cursor-pointer';
      btn.addEventListener('click', () => {
        selectWeatherCity(r.name, r.country || '', r.latitude || r.lat, r.longitude || r.lon);
      });

      const nameSpan = document.createElement('span');
      nameSpan.className = 'font-bold flex items-center gap-1.5';
      const icon = document.createElement('i');
      icon.setAttribute('data-lucide', 'map-pin');
      icon.className = 'w-3 h-3 text-sky-400';
      nameSpan.appendChild(icon);
      nameSpan.appendChild(document.createTextNode(r.name));

      const adminSpan = document.createElement('span');
      adminSpan.className = 'text-[10px] text-gray-400';
      adminSpan.textContent = `${r.admin1 ? r.admin1 + ', ' : ''}${r.country || ''}`;

      btn.appendChild(nameSpan);
      btn.appendChild(adminSpan);
      resultsContainer.appendChild(btn);
    });

    resultsContainer.classList.remove('hidden');
    if (typeof renderLucideIcons === 'function') renderLucideIcons(false, resultsContainer);
  };

  if (uniqueLocal.length > 0) {
    renderButtons(uniqueLocal);
  }

  // 2. Geocoding API Abfrage im Hintergrund
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=de&format=json`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.results && data.results.length > 0) {
        renderButtons(data.results);
      } else if (uniqueLocal.length === 0) {
        renderButtons([]);
      }
    }
  } catch (e) {
    if (uniqueLocal.length === 0) {
      renderButtons([]);
    }
  }
}

async function searchWeatherCityInstant(cityName) {
  if (!cityName || cityName.trim().length < 2) return;
  const clean = cityName.split(',')[0].split('(')[0].trim();
  const lower = clean.toLowerCase();

  // 1. Lokaler Preset Check
  if (PRESET_CITY_COORDINATES[lower]) {
    const p = PRESET_CITY_COORDINATES[lower];
    selectWeatherCity(p.name, p.country, p.lat, p.lon);
    return;
  }

  // 2. API Suche
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=de&format=json`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.results && data.results.length > 0) {
        const top = data.results[0];
        selectWeatherCity(top.name, top.country || '', top.latitude, top.longitude);
        return;
      }
    }
  } catch (e) {
    console.warn("Instant city search error:", e.message);
  }

  // 3. Fallback: Ort trotzdem auswählen
  selectWeatherCity(clean, 'Lokal', 52.52, 13.41);
}


const LANGUAGE_WEATHER_PRESETS = {
  de: { primary: LANGUAGE_CAPITALS.de, pinned: DEFAULT_PINNED_CITIES },
  en: { primary: LANGUAGE_CAPITALS.en, pinned: DEFAULT_PINNED_CITIES },
  fr: { primary: LANGUAGE_CAPITALS.fr, pinned: DEFAULT_PINNED_CITIES },
  it: { primary: LANGUAGE_CAPITALS.it, pinned: DEFAULT_PINNED_CITIES },
  es: { primary: LANGUAGE_CAPITALS.es, pinned: DEFAULT_PINNED_CITIES },
  el: { primary: LANGUAGE_CAPITALS.el, pinned: DEFAULT_PINNED_CITIES }
};

function localizeWeatherForLanguage(lang) {
  const targetLang = (lang && LANGUAGE_CAPITALS[lang]) ? lang : 'de';
  const capital = LANGUAGE_CAPITALS[targetLang] || LANGUAGE_CAPITALS.de;
  if (!capital) return;

  const isDetected = localStorage.getItem('flow_weather_is_detected') === 'true';
  const hasUserCustom = localStorage.getItem('flow_weather_user_selected') === 'true';

  // Wenn der Nutzer keinen festen manuellen Wunschort gewählt hat und keine Live-Ortung aktiv ist:
  // Aktualisiere den Fallback-Standort auf die Hauptstadt der gewählten Sprache
  if (!hasUserCustom && !isDetected) {
    currentWeatherLocation = { ...capital };
    try {
      localStorage.setItem('flow_weather_loc', JSON.stringify(currentWeatherLocation));
      if (typeof AppStorage !== 'undefined') AppStorage.set('flow_weather_loc', currentWeatherLocation);
    } catch (e) {}

    const searchInput = document.getElementById('weather-city-input');
    if (searchInput) searchInput.value = `${wxPlace(currentWeatherLocation.name)}${currentWeatherLocation.country ? ' (' + wxPlace(currentWeatherLocation.country) + ')' : ''}`;

    const locDisplay = document.getElementById('weather-location-display');
    if (locDisplay) locDisplay.innerText = `${wxPlace(currentWeatherLocation.name)}${currentWeatherLocation.country ? ' · ' + wxPlace(currentWeatherLocation.country) : ''}`;

    fetchLocalWeather(true);
  }

  renderPinnedCitiesUI();
  fetchPinnedCitiesWeather();
}

function selectPinnedCityByIndex(index) {
  if (index >= 0 && index < pinnedWeatherCities.length) {
    const city = pinnedWeatherCities[index];
    selectWeatherCity(city.name, city.country || '', city.lat, city.lon);
  }
}
window.selectPinnedCityByIndex = selectPinnedCityByIndex;
if (typeof globalThis !== 'undefined') globalThis.selectPinnedCityByIndex = selectPinnedCityByIndex;

function selectWeatherCity(name, country, lat, lon, isUserExplicit = true) {
  currentWeatherLocation = { name, country: country || '', lat: Number(lat) || 52.52, lon: Number(lon) || 13.41 };
  try {
    localStorage.setItem('flow_weather_loc', JSON.stringify(currentWeatherLocation));
    if (isUserExplicit) {
      localStorage.setItem('flow_weather_user_selected', 'true');
      localStorage.removeItem('flow_weather_is_detected');
    }
    if (typeof AppStorage !== 'undefined') AppStorage.set('flow_weather_loc', currentWeatherLocation);
  } catch (e) {}

  const resultsContainer = document.getElementById('weather-search-results');
  if (resultsContainer) resultsContainer.classList.add('hidden');

  const searchInput = document.getElementById('weather-city-input');
  if (searchInput) searchInput.value = `${name}${country ? ' (' + country + ')' : ''}`;

  const locDisplay = document.getElementById('weather-location-display');
  if (locDisplay) locDisplay.innerText = `${name}${country ? ' · ' + country : ''}`;

  renderPinnedCitiesUI();
  fetchLocalWeather(true);
  if (isUserExplicit && typeof showToast === 'function') {
    showToast(tr({ de: `📍 Wetter aktualisiert für ${name}`, en: `📍 Weather updated for ${name}` }));
  }
}

async function useDeviceLocationWeather(silent = false) {
  if (!silent && typeof showToast === 'function') {
    showToast(tr({ de: 'Ermittle deinen lokalen Standort... 📍', en: 'Detecting your local location... 📍', fr: 'Détection de ta position locale... 📍', it: 'Rilevamento della posizione locale... 📍', es: 'Detectando tu ubicación local... 📍', el: 'Εντοπισμός της τοποθεσίας σου... 📍' }));
  }

  const applyDetectedLocation = async (lat, lon, fallbackCity = 'Mein Standort', fallbackCountry = 'Lokal') => {
    let detectedCity = fallbackCity;
    let detectedCountry = fallbackCountry;

    // Reverse Geocoding per Open Data API für den genauen Stadtnamen (CORS-sicher ohne Redirects)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const lang = typeof currentLang !== 'undefined' ? currentLang : 'de';
      let revRes = null;
      try {
        revRes = await fetch(`https://api-bdc.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang}`, { signal: controller.signal });
      } catch (e) {}

      if (!revRes || !revRes.ok) {
        try {
          revRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&accept-language=${lang}`, { signal: controller.signal });
        } catch (e) {}
      }
      clearTimeout(timeoutId);

      if (revRes && revRes.ok) {
        const revData = await revRes.json();
        if (revData) {
          detectedCity = revData.city || revData.locality || revData.address?.city || revData.address?.town || revData.address?.village || revData.principalSubdivision || fallbackCity;
          detectedCountry = revData.countryName || revData.address?.country || fallbackCountry;
        }
      }
    } catch(e) {}

    currentWeatherLocation = { name: detectedCity, country: detectedCountry, lat: Number(lat), lon: Number(lon) };
    try {
      localStorage.setItem('flow_weather_loc', JSON.stringify(currentWeatherLocation));
      localStorage.setItem('flow_weather_is_detected', 'true');
      localStorage.removeItem('flow_weather_user_selected');
      if (typeof AppStorage !== 'undefined') AppStorage.set('flow_weather_loc', currentWeatherLocation);
    } catch (e) {}

    const searchInput = document.getElementById('weather-city-input');
    if (searchInput) searchInput.value = `${detectedCity}${detectedCountry ? ' (' + detectedCountry + ')' : ''}`;

    const locDisplay = document.getElementById('weather-location-display');
    if (locDisplay) locDisplay.innerText = `${detectedCity}${detectedCountry ? ' · ' + detectedCountry : ''}`;

    renderPinnedCitiesUI();
    fetchLocalWeather(true);

    if (!silent && typeof showToast === 'function') {
      showToast(tr({ de: `📍 Lokaler Standort: ${detectedCity}! ☀️`, en: `📍 Local location: ${detectedCity}! ☀️` }));
    }
  };

  const tryIpLocation = async () => {
    // 1. ipwho.is (schnell und hochpräzise)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('https://ipwho.is/', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const ipData = await res.json();
        if (ipData && ipData.success !== false && typeof ipData.latitude === 'number' && typeof ipData.longitude === 'number') {
          const city = ipData.city || 'Mein Standort';
          const country = ipData.country || '';
          await applyDetectedLocation(ipData.latitude, ipData.longitude, city, country);
          return true;
        }
      }
    } catch (e) {}

    // 2. freeipapi.com als Fallback
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('https://freeipapi.com/api/json', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const ipData = await res.json();
        if (ipData && typeof ipData.latitude === 'number' && typeof ipData.longitude === 'number') {
          const city = ipData.cityName || 'Mein Standort';
          const country = ipData.countryName || '';
          await applyDetectedLocation(ipData.latitude, ipData.longitude, city, country);
          return true;
        }
      }
    } catch (e) {
      console.warn("IP Geolocation fallback error:", e.message);
    }
    return false;
  };

  const fallbackToLanguageCapital = () => {
    const hasCustomLoc = localStorage.getItem('flow_weather_user_selected') === 'true';
    if (!hasCustomLoc) {
      const capital = getLanguageCapital(typeof currentLang !== 'undefined' ? currentLang : 'de');
      selectWeatherCity(capital.name, capital.country, capital.lat, capital.lon, false);
    }
  };

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        await applyDetectedLocation(lat, lon);
      },
      async (err) => {
        console.warn("HTML5 Geolocation nicht verfügbar oder verweigert, versuche IP-Ortung:", err.message);
        const ipSuccess = await tryIpLocation();
        if (!ipSuccess) {
          fallbackToLanguageCapital();
          if (!silent && typeof showToast === 'function') {
            showToast(tr({ de: 'Lokaler Standort nicht verfügbar. Zeige Hauptstadt der Sprache.', en: 'Local location not available. Showing language capital.', fr: 'Emplacement local non disponible. Affichage de la capitale de la langue.', it: 'Posizione locale non disponibile. Mostro la capitale della lingua.', es: 'Ubicación local no disponible. Mostrando la capital del idioma.', el: 'Η τοπική τοποθεσία δεν είναι διαθέσιμη. Εμφάνιση της πρωτεύουσας της γλώσσας.' }));
          }
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 6000,
        maximumAge: 300000
      }
    );
  } else {
    const ipSuccess = await tryIpLocation();
    if (!ipSuccess) {
      fallbackToLanguageCapital();
      if (!silent && typeof showToast === 'function') {
        showToast(tr({ de: 'Lokaler Standort nicht verfügbar. Zeige Hauptstadt der Sprache.', en: 'Local location not available. Showing language capital.', fr: 'Emplacement local non disponible. Affichage de la capitale de la langue.', it: 'Posizione locale non disponibile. Mostro la capitale della lingua.', es: 'Ubicación local no disponible. Mostrando la capital del idioma.', el: 'Η τοπική τοποθεσία δεν είναι διαθέσιμη. Εμφάνιση της πρωτεύουσας της γλώσσας.' }));
      }
    }
  }
}

function toggleWeatherUnit() {
  weatherUnit = weatherUnit === 'c' ? 'f' : 'c';
  localStorage.setItem('flow_weather_unit', weatherUnit);
  if (cachedWeatherData) renderWeatherData(cachedWeatherData);
  renderPinnedCitiesUI();
  updateDateWeatherWidget(cachedWeatherData);
}

// Initialer Auto-Start beim Laden & Regelmäßige Hintergrund-Aktualisierung
function initWeatherSystem() {
  const hasSavedLoc = !!localStorage.getItem('flow_weather_loc');
  const isDetected = localStorage.getItem('flow_weather_is_detected') === 'true';
  const hasUserSelected = localStorage.getItem('flow_weather_user_selected') === 'true';

  // Fallback auf Sprache-Hauptstadt, wenn noch kein benutzerdefinierter Ort da ist
  if (!hasSavedLoc) {
    currentWeatherLocation = { ...getLanguageCapital(typeof currentLang !== 'undefined' ? currentLang : 'de') };
  }

  if (cachedWeatherData) {
    updateDateWeatherWidget(cachedWeatherData);
  } else {
    renderImmediateFallbackBadge();
  }
  renderPinnedCitiesUI();
  fetchLocalWeather(false);
  fetchPinnedCitiesWeather();

  // Automatisch möglichst den lokalen Standort ermitteln (sofern der Nutzer nicht manuell einen festen Ort gewählt hat)
  if (!hasUserSelected || isDetected) {
    useDeviceLocationWeather(true);
  }

  // 1. Regelmäßige automatische Aktualisierung alle 10 Minuten
  if (typeof window !== 'undefined' && !window._weatherPollingInterval) {
    window._weatherPollingInterval = setInterval(() => {
      fetchLocalWeather(true);
      fetchPinnedCitiesWeather();
    }, 10 * 60 * 1000);
  }

  // 2. Sofortige Aktualisierung beim Wechseln zurück zum Tab (falls >10 Min vergangen)
  if (typeof document !== 'undefined' && !window._weatherVisibilityListenerBound) {
    window._weatherVisibilityListenerBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        fetchLocalWeather(false);
        fetchPinnedCitiesWeather();
      }
    });
  }

  // 3. Sofortige Aktualisierung bei Wiederherstellung der Internetverbindung
  if (typeof window !== 'undefined' && !window._weatherOnlineListenerBound) {
    window._weatherOnlineListenerBound = true;
    window.addEventListener('online', () => {
      fetchLocalWeather(true);
      fetchPinnedCitiesWeather();
    });
  }
}

if (typeof window !== 'undefined') {
  window.initWeatherSystem = initWeatherSystem;
  window.fetchLocalWeather = fetchLocalWeather;
  window.fetchPinnedCitiesWeather = fetchPinnedCitiesWeather;
  window.renderPinnedCitiesUI = renderPinnedCitiesUI;
  window.togglePinCurrentCity = togglePinCurrentCity;
  window.removePinnedCity = removePinnedCity;
  window.updateWeatherDisplay = updateWeatherDisplay;
  window.toggleWeatherDropdown = typeof toggleWeatherDropdown !== 'undefined' ? toggleWeatherDropdown : undefined;
  window.toggleWeatherUnit = toggleWeatherUnit;
  window.useDeviceLocationWeather = useDeviceLocationWeather;
  window.handleWeatherSearchInput = handleWeatherSearchInput;
  window.searchWeatherCity = searchWeatherCity;
  window.searchWeatherCityInstant = searchWeatherCityInstant;
  window.selectWeatherCity = selectWeatherCity;
  window.localizeWeatherForLanguage = localizeWeatherForLanguage;
  window.updateDateWeatherWidget = updateDateWeatherWidget;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initWeatherSystem());
  } else {
    initWeatherSystem();
  }
}

if (typeof globalThis !== 'undefined') {
  globalThis.initWeatherSystem = initWeatherSystem;
  globalThis.fetchLocalWeather = fetchLocalWeather;
  globalThis.fetchPinnedCitiesWeather = fetchPinnedCitiesWeather;
  globalThis.renderPinnedCitiesUI = renderPinnedCitiesUI;
  globalThis.togglePinCurrentCity = togglePinCurrentCity;
  globalThis.removePinnedCity = removePinnedCity;
  globalThis.updateWeatherDisplay = updateWeatherDisplay;
  globalThis.toggleWeatherDropdown = typeof toggleWeatherDropdown !== 'undefined' ? toggleWeatherDropdown : undefined;
  globalThis.toggleWeatherUnit = toggleWeatherUnit;
  globalThis.useDeviceLocationWeather = useDeviceLocationWeather;
  globalThis.handleWeatherSearchInput = handleWeatherSearchInput;
  globalThis.searchWeatherCity = searchWeatherCity;
  globalThis.searchWeatherCityInstant = searchWeatherCityInstant;
  globalThis.selectWeatherCity = selectWeatherCity;
  globalThis.localizeWeatherForLanguage = localizeWeatherForLanguage;
  globalThis.updateDateWeatherWidget = updateDateWeatherWidget;
  globalThis.generateFallbackWeatherData = generateFallbackWeatherData;
}

