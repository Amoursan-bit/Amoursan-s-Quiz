/* Couche « compte » : fusion de synchro, pierres tombales, erreurs d'authentification, service worker, en-têtes, secrets. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js');

const core = app.split('/*SYNCCORE*/')[1].split('/*ENDSYNCCORE*/')[0];
const { authErrorText, mergeAccountData, pruneTomb } = new Function(core + ';return {authErrorText,mergeAccountData,pruneTomb}')();
const DAY = 864e5, NOW = Date.UTC(2026, 11, 4);

// --- Erreurs d'authentification traduites
const e = m => ({ message: m });
assert.equal(authErrorText(e('Invalid login credentials')), 'E-mail ou mot de passe incorrect.');
assert.match(authErrorText(e('Email not confirmed')), /pas encore confirmée/);
assert.match(authErrorText(e('User already registered')), /existe déjà/);
assert.match(authErrorText(e('email rate limit exceeded')), /Trop de tentatives/);
assert.match(authErrorText({ code: 'weak_password', message: 'x' }), /trop faible/);
assert.match(authErrorText(e('Failed to fetch')), /Connexion impossible/);
assert.equal(authErrorText(e('truc inconnu'), 'secours'), 'secours');
assert.ok(authErrorText(undefined).length > 5);

// --- Fusion : pierres tombales
const imp = (id, extra = {}) => ({ id, name: id, items: [['q', 'a']], ...extra });
let r = mergeAccountData({ cloud: { imports: [imp('A'), imp('B')] }, localImports: [imp('B')], localTomb: { imports: { A: NOW - DAY } } }, NOW);
assert.deepEqual(r.snapshot.imports.map(x => x.id).sort(), ['B'], 'une liste supprimée localement ne revient pas du cloud');
assert.equal(r.tomb.imports.A, NOW - DAY);

r = mergeAccountData({ cloud: { imports: [imp('A')], tombstones: { imports: { A: NOW - DAY } } }, localImports: [] }, NOW);
assert.equal(r.snapshot.imports.length, 0, 'une suppression faite sur un autre appareil se propage');

r = mergeAccountData({ cloud: { tombstones: { imports: { A: NOW - 2 * DAY } } }, localImports: [imp('A', { restoredAt: NOW - DAY })] }, NOW);
assert.equal(r.snapshot.imports.length, 1, 'une liste restaurée après sa suppression est conservée');

r = mergeAccountData({ cloud: { tombstones: { imports: { OLD: NOW - 100 * DAY } } } }, NOW);
assert.deepEqual(r.tomb.imports, {}, 'les pierres tombales de plus de 90 jours sont purgées');
assert.deepEqual(pruneTomb({ a: 'x', b: NOW }, NOW), { b: NOW });

// --- Fusion : points, révisions, préférences
r = mergeAccountData({ cloud: { stats: { xp: 500, best: 4 } }, remoteProgress: { xp: 900, best_streak: 2 }, localStats: { xp: 700, best: 9 } }, NOW);
assert.deepEqual(r.stats, { xp: 900, best: 9 }, 'maximum des trois sources');
r = mergeAccountData({ cloud: { review: [{ key: 'k', due: 5, lapses: 0 }] }, localReview: [{ key: 'k', due: 3, lapses: 2 }, { key: 'z', due: 1 }] }, NOW);
assert.equal(r.snapshot.review.length, 2);
assert.equal(r.snapshot.review.find(x => x.key === 'k').lapses, 2, 'la fiche avec plus d’échecs l’emporte');
r = mergeAccountData({ cloud: { prefs: { n: 10, updated: 200 } }, localPrefs: { n: 30, updated: 100 } }, NOW);
assert.equal(r.prefs.n, 10, 'les préférences les plus récentes l’emportent');
r = mergeAccountData({}, NOW);
assert.equal(r.snapshot.version, 1);

// --- Sauvegarde : accepte les pierres tombales
assert.match(app, /\['stats','prefs','tombstones'\]/);
assert.match(app, /restoredAt=stamp/);
assert.match(app, /TOMB\.imports\[x\.id\]=Date\.now\(\)/, 'la suppression d’une liste enregistre une pierre tombale');
assert.doesNotMatch(app, /(msg\('[^']*'\+error\.message\))/, 'aucune erreur Supabase brute affichée');

// --- Page de démarrage, service worker, en-têtes
const html = read('index.html'), sw = read('sw.js'), boot = read('boot.js');
assert.doesNotMatch(html, /<script>[\s\S]*?<\/script>/, 'pas de script inline (CSP)');
assert.match(html, /boot\.js/);
for (const f of ['supabase-config.js', 'questions.js', 'app.js']) assert.match(boot, new RegExp(f.replace('.', '\\.')));
assert.ok(boot.indexOf('questions.js') < boot.indexOf("'app.js'"), 'la base se charge avant l’application');
assert.match(sw, /stale-while-revalidate/i);
assert.match(sw, /OPTIONAL_FILES/);
for (const f of ['boot.js', 'register-sw.js']) { assert.match(sw, new RegExp(f.replace('.', '\\.'))); assert.ok(fs.existsSync(path.join(root, f))); }
const vercel = JSON.parse(read('vercel.json'));
const keys = vercel.headers.flatMap(h => h.headers.map(x => x.key));
for (const k of ['X-Content-Type-Options', 'Referrer-Policy', 'Strict-Transport-Security', 'Content-Security-Policy-Report-Only']) assert.ok(keys.includes(k), 'en-tête manquant : ' + k);

// --- SQL et secrets
for (const f of ['supabase/audit_rls.sql', 'supabase/migrations/202612040005_durcissement_publication.sql']) assert.ok(fs.existsSync(path.join(root, f)), f + ' manquant');
assert.match(read('supabase/migrations/202612040005_durcissement_publication.sql'), /limit_public_games_rate/);
const scan = ['app.js', 'index.html', 'boot.js', 'sw.js', 'supabase-config.js', 'vercel.json', '.github/workflows/supabase-keepalive.yml'];
for (const f of scan) assert.doesNotMatch(read(f), /service_role|sb_secret_|eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, 'secret possible dans ' + f);
assert.match(read('supabase-config.js'), /sb_publishable_/);

// --- Anti-triche renforcé
const sql6 = read('supabase/migrations/202612040006_anti_triche_renforce.sql');
assert.ok(fs.existsSync(path.join(root, 'supabase/migrations/202612040004_anti_triche_et_signalements.sql')));
assert.match(sql6, /MAX_XP_DAY\s+constant bigint := 25000/);
assert.match(sql6, /MAX_FIRST\s+constant bigint := 50000/);
assert.match(sql6, /MAX_POINTS_SESSION constant int := 4200/);
assert.match(sql6, /revoke delete on public\.user_sessions/);
assert.match(sql6, /trg_limit_profile_reports/);
// Le plafond par partie doit couvrir le maximum théorique du jeu (50 questions, 20 pts de vitesse max, bonus de série 2×série dès 3).
let theo = 0; for (let st = 1; st <= 50; st++) theo += 10 + 20 + (st >= 3 ? st * 2 : 0);
assert.ok(theo <= 4200, 'plafond par partie trop bas : maximum théorique ' + theo);

assert.doesNotMatch(app, /À COMPLÉTER/, 'l’écran Confidentialité contient encore un champ à compléter');

assert.match(app, /const profileBtnInner=/, 'le bouton profil de l’accueil doit afficher l’avatar');
assert.match(app, /authSession\?profileBtnInner\(\):ICON\.user/, 'le bouton profil utilise l’avatar quand le joueur est connecté');

console.log('Compte : fusion, pierres tombales, erreurs FR, service worker, en-têtes et absence de secrets vérifiés.');
