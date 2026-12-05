/* Vérifications statiques des régressions déjà rencontrées dans l'application. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const assert = require('node:assert/strict');

assert.match(app, /function clearGameTimers\(\)/, 'les temporisateurs de partie doivent être centralisés');
assert.match(app, /transitioning:false,ended:false,endPromise:null,sessionId:/, 'chaque partie doit posséder un identifiant stable et un verrou de finalisation');
assert.match(app, /function next\(\)\{if\(!G\|\|!G\.done\|\|G\.transitioning\|\|G\.ended\)return/, 'la progression doit ignorer les doubles clics');
assert.match(app, /async function end\(\)\{if\(!G\|\|G\.ended\)return G\?\.endPromise/, 'la fin de partie doit être idempotente');
assert.match(app, /id:game\.sessionId,date:Date\.now\(\)/, 'la session doit réutiliser le même identifiant lors de toute finalisation');
assert.match(app, /function gameTimer\(fn,delay\)/, 'les temporisateurs doivent être enregistrés');
assert.match(app, /clearGameTimers\(\);const\[q,,src\]/, 'chaque question doit nettoyer les temporisateurs précédents');
assert.match(app, /sort\(\(a,b\)=>a\.due-b\.due\|\|\(b\.lapses\|\|0\)-\(a\.lapses\|\|0\)\)/, 'les révisions doivent être triées par ancienneté et échecs');
assert.match(app, /async function migrateLegacyData\(\)/, 'la migration historique doit être isolée');
assert.match(app, /localStorage\.removeItem\('herbier-imports'\)/, 'l’ancien stockage est supprimé après migration');
assert.match(app, /Sauvegarde invalide : préférences corrompues/, 'les préférences de sauvegarde doivent être validées');
assert.match(app, /même question et même réponse/, 'les doublons stricts doivent être signalés');

const refs = [...css.matchAll(/url\(["']([^"']+)["']\)/g)].map(m => m[1]).filter(x => !/^https?:|^data:|^#/.test(x));
for (const ref of refs) {
  const resolved = path.resolve(root, ref);
  assert.ok(fs.existsSync(resolved), `ressource CSS introuvable : ${ref}`);
}
assert.match(sw, /amoursan-quiz-v\d+/, 'le cache PWA doit être versionné');

// Démarrage : l'accueil ne doit plus attendre la synchro réseau.
assert.match(app, /authMode==='recovery'\|\|EMAIL_CONFIRMED\?authView\(\):home\(\);if\(authSession\)startupSync\(\)/, 'l’accueil doit s’afficher avant la synchro du démarrage');
assert.doesNotMatch(app.split('async function init(){')[1].split('/* Synchronisation automatique')[0], /await syncAccountData\(\)/, 'plus de synchro bloquante dans init()');
assert.match(app, /if\(syncAgain\)return \{ok:true,count:mergedSessions\.length,deferred:true\}/, 'une synchro ne doit pas écraser des données modifiées pendant son déroulement');
assert.match(sw, /request\.mode === 'navigate'[\s\S]*?cache\.match\(request\)/, 'la navigation doit répondre depuis le cache');
// Classement : aperçu d'accueil et fiche joueur.
assert.match(app, /id="hl-open"/, 'l’aperçu du classement doit exister sur l’accueil');
assert.match(app, /function playerCard\(r,period\)/, 'la fiche joueur doit exister');
assert.match(app, /data-pf="\$\{ix\}"/, 'les lignes du classement doivent ouvrir la fiche joueur');
assert.match(css, /\.hl-row/, 'le style de l’aperçu du classement doit exister');
console.log('Fiabilité : temporisateurs, révisions, migration, sauvegarde, doublons et ressources CSS vérifiés.');
