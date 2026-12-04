/* Cache hors-ligne de l'application. Aucun compte ni serveur applicatif. */
const CACHE_NAME = 'amoursan-quiz-v50';
/* Bibliothèques externes épinglées (jsDelivr) : mises en cache à la première utilisation pour rester disponibles hors connexion. */
const CDN_CACHE = 'amoursan-cdn-v1';
const CDN_FILES = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.81.1/dist/umd/supabase.js'];
const APP_FILES = [
  './',
  './index.html',
  './style.css',
  './questions.js',
  './app.js',
  './duel.js',
  './supabase-config.js',
  './boot.js',
  './register-sw.js',
  './manifest.webmanifest',
  './assets-amoursan-logo.png',
  './assets/amoursan-quiz-world.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './fonts/dm-sans-latin.woff2',
  './fonts/dm-sans-latin-ext.woff2'
];
/* Copies locales facultatives : leur absence ne doit pas bloquer l'installation.
   Seul Supabase est préchargé (le démarrage en a besoin). Mammoth (DOCX) et PDF.js (PDF) sont lourds : ils ne
   sont téléchargés qu'à la première importation, puis gardés en cache par le service worker pour le hors ligne. */
const OPTIONAL_FILES = [
  './vendor/supabase.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const app = await caches.open(CACHE_NAME);
    await app.addAll(APP_FILES);
    await Promise.allSettled(OPTIONAL_FILES.map(u => app.add(u)));
    const cdn = await caches.open(CDN_CACHE);
    await Promise.allSettled(CDN_FILES.map(u => cdn.add(u)));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('amoursan-quiz-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === 'https://cdn.jsdelivr.net') {
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
        return response;
      } catch (_) {
        return Response.error();
      }
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  /* Page d'accueil : réponse immédiate depuis le cache (le réseau lent ne retarde plus le lancement), mise à jour en arrière-plan.
     La nouvelle version de index.html s'affiche au lancement suivant, comme les autres fichiers. */
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = (await cache.match(request)) || (await cache.match('./index.html'));
      const network = fetch(request).then(response => {
        if (response.ok) cache.put('./index.html', response.clone());
        return response;
      }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || Response.error();
    })());
    return;
  }

  /* Stale-while-revalidate : réponse immédiate depuis le cache, mise à jour en arrière-plan.
     Plus besoin de changer CACHE_NAME à chaque publication : la version suivante est prête au prochain lancement. */
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    const network = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    }).catch(() => null);
    if (cached) { event.waitUntil(network); return cached; }
    return (await network) || Response.error();
  })());
});
