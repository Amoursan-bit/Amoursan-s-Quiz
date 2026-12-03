/* Vérifications statiques des régressions déjà rencontrées dans l'application. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const assert = require('node:assert/strict');

assert.match(app, /function clearGameTimers\(\)/, 'les temporisateurs de partie doivent être centralisés');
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
assert.match(sw, /amoursan-quiz-v25/, 'le cache PWA doit être renouvelé après les corrections');
console.log('Fiabilité : temporisateurs, révisions, migration, sauvegarde, doublons et ressources CSS vérifiés.');
