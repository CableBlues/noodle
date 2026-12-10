/**
 * @file sw.js
 * @module ServiceWorker
 * @description
 * Offline-First Service Worker für Noodle Studio.
 * Cached sämtliche App-Shell-Ressourcen (HTML, CSS, JS-Module, lokale Schriftarten und Icons)
 * während der `install`-Phase und beantwortet Navigations- sowie Asset-Anfragen
 * verlässlich auch ohne bestehende Internetverbindung.
 */

const CACHE_NAME = 'noodle-cache-v3169786354';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app-alarm.js',
  './app-auto-i18n.js',
  './app-backup.js',
  './app-command-palette.js',
  './app-consent.js',
  './app-cooking.js',
  './app-core.js',
  './app-dice.js',
  './app-feature-bridge.js',
  './app-feedback.js',
  './app-guided-assistant.js',
  './app-health.js',
  './app-humor.js',
  './app-installation-hub.js',
  './app-interaction-mode.js',
  './app-multitasking-hub.js',
  './app-radio-news.js',
  './app-regulation.js',
  './app-reports.js',
  './app-routine-presets.js',
  './app-shopping.js',
  './app-social.js',
  './app-tasks.js',
  './app-tooltip.js',
  './app-voice-control.js',
  './app-weather-news.js',
  './app.bundle.js',
  './audio-core.js',
  './audio-generators.js',
  './audio-player.js',
  './audio-scheduler-1.js',
  './audio-scheduler-2.js',
  './audio-scheduler-3.js',
  './auth-engine.js',
  './collab-engine.js',
  './config.js',
  './crypto-sync.js',
  './data-extras.js',
  './data-tasks-steps-1.js',
  './data-tasks-steps-2.js',
  './data-tasks-steps-3.js',
  './data-tasks.js',
  './data-translations-1.js',
  './data-translations-2.js',
  './data-translations.js',
  './favicon.png',
  './favicon.svg',
  './fonts.css',
  './fonts/caveat-400.woff2',
  './fonts/caveat-700.woff2',
  './fonts/playfair-display-400.woff2',
  './fonts/playfair-display-700.woff2',
  './fonts/plus-jakarta-sans-400.woff2',
  './fonts/plus-jakarta-sans-500.woff2',
  './fonts/plus-jakarta-sans-600.woff2',
  './fonts/plus-jakarta-sans-700.woff2',
  './fonts/space-grotesk-500.woff2',
  './fonts/space-grotesk-700.woff2',
  './helper-brainstorm.js',
  './helper-clarity.js',
  './helper-cleaning.js',
  './helper-core-2.js',
  './helper-core-data.js',
  './helper-core.js',
  './helper-learning.js',
  './helper-ocr-scanner.js',
  './icon-192.png',
  './icon-192.svg',
  './icon-512.png',
  './icon-512.svg',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './logo-banner.png',
  './logo-noodle.png',
  './main.js',
  './manifest.json',
  './monetization.js',
  './onboarding.js',
  './sport.js',
  './state.js',
  './storage.js',
  './styles-animations.css',
  './styles-base-1.css',
  './styles-base-2.css',
  './styles-dock.css',
  './styles-hover.css',
  './styles-mobile.css',
  './styles-soft3d.css',
  './styles-tailwind.css',
  './styles-themes.css',
  './sync-engine.js',
  './timer-1.js',
  './timer-2.js',
  './timer-3.js',
  './utils-2.js',
  './utils-data.js',
  './utils.js',
  './vendor/lucide.min.js',
  './vendor/supabase.min.js'
];

self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('Einige Assets konnten nicht vorab gecacht werden:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // 1. Nur GET-Requests behandeln
  if (event.request.method !== 'GET') {
    return;
  }

  // 2. Audio- & Videostreams und Range-Requests direkt an den Browser durchreichen
  if (event.request.destination === 'audio' || event.request.destination === 'video' || event.request.headers.get('range')) {
    return;
  }

  const url = new URL(event.request.url);

  // 3. Externe dynamische Ressourcen (Radio-Streams, Wetter-APIs, RSS-Feeds, Supabase) nicht abfangen
  if (url.origin !== self.location.origin) {
    const ALLOWED_STATIC_CDNS = [
      'cdn.jsdelivr.net',
      'unpkg.com',
      'fonts.googleapis.com',
      'fonts.gstatic.com'
    ];
    const isStaticCdn = ALLOWED_STATIC_CDNS.some(function(dom) {
      return url.hostname === dom || url.hostname.endsWith('.' + dom);
    });
    if (!isStaticCdn) {
      return;
    }
  }

  // 4. HTML & Navigation: Network-First für sofortige Updates bei Änderungen
  if (event.request.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return networkResponse;
      }).catch(async () => {
        const fallback = (await caches.match('./index.html')) || (await caches.match(event.request));
        return fallback || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      })
    );
    return;
  }

  // 5. Statische Assets & App-Code: Cache-First für 0ms Ladezeit & Offline-Betrieb
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
          }
        }).catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return networkResponse;
      }).catch(async () => {
        if (event.request.mode === 'navigate') {
          return (await caches.match('./index.html')) || new Response('Offline', { status: 503 });
        }
        return new Response('', { status: 404, statusText: 'Not Found' });
      });
    })
  );
});
