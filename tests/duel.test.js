/* Mode Affrontement : logique pure (code, tirage, validation des données reçues, classement). */
const assert = require('node:assert/strict');
const D = require('../duel.js');

// --- Code de partie : 5 caractères sans confusion possible (ni I, L, O, 0, 1)
assert.equal(D.duelNewCode(() => 0), 'AAAAA');
for (let i = 0; i < 200; i++) {
  const c = D.duelNewCode();
  assert.match(c, /^[A-HJKMNP-Z2-9]{5}$/);
  assert.equal(D.duelCleanCode(c), c);
}
assert.equal(D.duelCleanCode(' k7p-2x '), 'K7P2X');
assert.equal(D.duelCleanCode('K7P2'), '');
assert.equal(D.duelCleanCode('K7P2XX'), '');
assert.equal(D.duelCleanCode('K7P2O'), '', 'le O est exclu');
assert.equal(D.duelCleanCode(null), '');

// --- Saisie : code seul, collé avec du texte, ou lien complet
assert.equal(D.duelExtractCode('k7p2x'), 'K7P2X');
assert.equal(D.duelExtractCode('Code : K7P2X'), 'K7P2X');
assert.equal(D.duelExtractCode(' K7P2X\n'), 'K7P2X');
assert.equal(D.duelExtractCode('https://exemple.fr/quiz/?duel=k7p2x'), 'K7P2X');
assert.equal(D.duelExtractCode('Rejoins-moi ! https://exemple.fr/?duel=K7P2X'), 'K7P2X');
assert.equal(D.duelExtractCode('K7P'), '');
assert.equal(D.duelExtractCode(null), '');

// --- Tirage : au hasard dans toute la base, sans doublon d'énoncé, sans fiche écartée
const base = [];
for (let i = 0; i < 100; i++) base.push([1 + i % 9, 'Question ' + i + ' ?', 'Réponse ' + i]);
base.push([1, 'Question 5 ?', 'Doublon']);                       // même énoncé : écarté
base.push([2, 'Voir la photo ci-jointe', 'Réponse photo']);       // écarté par skip
base.push([3, 'Sans réponse ?', '']);                             // écarté : pas de réponse
const skip = q => /photo/.test(q);
const a = D.duelDraw(base, 20, { skip }), b = D.duelDraw(base, 20, { skip });
assert.equal(a.length, 20);
assert.equal(new Set(a.map(x => x[0])).size, 20, 'pas de doublon');
assert.ok(a.every(x => x[0] !== 'Voir la photo ci-jointe' && x[1] !== '' && /^Tome [1-9]$/.test(x[2])));
assert.notDeepEqual(a.map(x => x[0]), b.map(x => x[0]), 'deux tirages différents');
const sources = new Set();
for (let i = 0; i < 30; i++) D.duelDraw(base, 10).forEach(x => sources.add(x[2]));
assert.equal(sources.size, 9, 'tous les tomes peuvent sortir');
assert.equal(D.duelDraw(base.slice(0, 5), 20).length, 5, 'moins de fiches que demandé');
assert.deepEqual(D.duelDraw(base, 5, { rand: () => 0 }).map(x => x[0]), D.duelDraw(base, 5, { rand: () => 0 }).map(x => x[0]), 'tirage reproductible avec un même aléa');

// --- Données reçues des autres joueurs : jamais crues
assert.equal(D.duelSanitizeGame(null), null);
assert.equal(D.duelSanitizeGame({ q: [] }), null);
assert.equal(D.duelSanitizeGame({ q: [['Q ?', 5]] }), null);
assert.equal(D.duelSanitizeGame({ q: [['  ', 'x']] }), null);
let g = D.duelSanitizeGame({ q: [['Q ?', 'R', 'Tome 1']], chrono: 999 });
assert.equal(g.chrono, 20, 'chrono inconnu ramené à 20 s');
g = D.duelSanitizeGame({ q: Array.from({ length: 200 }, () => ['Q'.repeat(2000), 'R', 'T']), chrono: 15 });
assert.equal(g.q.length, 50);
assert.equal(g.q[0][0].length, 700);
const p = D.duelCleanPlayer({ id: 'abc', name: '  Léa\u0007<b>x</b>  très très long pseudo inutile', avatar: 'renard', host: false, at: '12', prog: 999, done: { pts: -5, ok: 'x', t: 1e12 }, game: { q: [['Q', 'R']] } });
assert.equal(p.name.length <= 20, true);
assert.ok(!/\u0007/.test(p.name));
assert.equal(p.prog, 50);
assert.deepEqual(p.done, { pts: 0, ok: 0, t: 3600000 });
assert.equal(p.game, null, 'seul l’hôte peut envoyer des questions');
assert.ok(D.duelCleanPlayer({ id: 'h', host: true, game: { q: [['Q', 'R']] } }).game);
assert.equal(D.duelCleanPlayer({ name: 'sans id' }), null);
assert.equal(D.duelCleanPlayer('texte'), null);

// --- Classement : points, puis temps ; en cours ensuite ; partis en dernier
const pl = (name, pts, t, extra = {}) => ({ id: name, name, done: pts == null ? null : { pts, ok: 0, t }, ...extra });
let r = D.duelRank([pl('C', 100, 5000), pl('A', 120, 9000), pl('B', 120, 8000), pl('Z', null, 0, { left: true }), pl('E', null, 0)]);
assert.deepEqual(r.map(x => x.name), ['B', 'A', 'C', 'E', 'Z']);
assert.deepEqual(r.map(x => x.rank), [1, 2, 3, null, null]);
r = D.duelRank([pl('A', 90, 4000), pl('B', 90, 4000), pl('C', 80, 1000)]);
assert.deepEqual(r.map(x => x.rank), [1, 1, 3], 'ex æquo parfait : même rang');
assert.equal(D.duelRank([]).length, 0);

// --- Temps affiché
assert.equal(D.duelTime(42300), '42,3 s');
assert.equal(D.duelTime(83400), '1 min 23 s');
assert.equal(D.duelTime(-1), '0,0 s');

console.log('duel.test.js : OK');
