/* Enregistre le service worker (HTTPS ou localhost uniquement). Fichier externe pour pouvoir durcir la CSP. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function (error) { console.warn('Service worker indisponible :', error); });
  });
}
