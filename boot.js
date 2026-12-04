/* Chargement des scripts dans l'ordre : l'écran « Chargement… » s'affiche pendant ce temps.
   Les bibliothèques sont d'abord cherchées dans vendor/ (voir scripts/vendor-libs.js), puis sur jsDelivr en secours. */
(function () {
  var load = function (src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = ok;
      s.onerror = function () { s.remove(); no(new Error('Chargement impossible : ' + src)); };
      document.head.appendChild(s);
    });
  };
  var firstOf = function (list) {
    return list.reduce(function (p, src) { return p.catch(function () { return load(src); }); }, Promise.reject());
  };
  /* Supabase est facultatif : sans lui, l'appli fonctionne hors compte. */
  firstOf(['vendor/supabase.js', 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.81.1/dist/umd/supabase.js'])
    .catch(function () { console.warn('Supabase indisponible : mode sans compte.'); })
    .then(function () { return load('supabase-config.js'); })
    .then(function () { return load('questions.js'); })
    .then(function () { return load('duel.js'); })
    .then(function () { return load('app.js'); })
    .catch(function (e) {
      var app = document.getElementById('app');
      if (app) app.innerHTML = '<p class="err" style="text-align:center;margin:2rem">Impossible de charger l’application. Vérifie ta connexion Internet puis recharge la page.</p>';
      console.error(e);
    });
})();
