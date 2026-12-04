/* Amoursan’s Quiz : mode Affrontement (2 à 8 joueurs, un code ou un lien).
   - Aucun compte ni table SQL : tout passe par un canal Supabase Realtime public « duel-CODE » (présence uniquement).
   - L’hôte tire au hasard les questions dans toute la base au lancement ; elles sont envoyées à tous dans sa présence.
   - Chacun joue à son rythme, avec le même chrono. Classement : points, puis temps total de réponse.
   - Ni XP, ni révision, ni historique : un affrontement ne touche pas à la progression personnelle.
   Ce fichier est chargé AVANT app.js (voir boot.js) ; il n’utilise les variables de app.js (app, G, S, BASE…) qu’à l’appel. */
'use strict';

const DUEL_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; /* sans I, L, O, 0, 1 : pas de confusion à la dictée */
const DUEL_LEN = 5, DUEL_MAX = 8;
const DUEL_COUNTS = [10, 20], DUEL_CHRONOS = [15, 20, 30];

/* ============ Logique pure (testée dans tests/duel.test.js) ============ */
function duelRand() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296;
  }
  return Math.random();
}
function duelNewCode(rand) {
  rand = rand || duelRand; let s = '';
  for (let i = 0; i < DUEL_LEN; i++) s += DUEL_ALPHABET[Math.floor(rand() * DUEL_ALPHABET.length)];
  return s;
}
function duelCleanCode(v) {
  const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === DUEL_LEN && [...s].every(c => DUEL_ALPHABET.includes(c)) ? s : '';
}
/* Accepte le code seul, « Code : K7P2X », ou le lien d’invitation complet. */
function duelExtractCode(v) {
  const raw = String(v || '');
  const m = raw.match(/[?&]duel=([A-Za-z0-9]+)/i);
  if (m) { const c = duelCleanCode(m[1]); if (c) return c; }
  const whole = duelCleanCode(raw); if (whole) return whole;
  for (const t of raw.toUpperCase().split(/[^A-Z0-9]+/)) { const c = duelCleanCode(t); if (c) return c; }
  return '';
}
const duelInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || 0));
function duelTime(ms) {
  ms = Math.max(0, Number(ms) || 0);
  if (ms < 60000) return (ms / 1000).toFixed(1).replace('.', ',') + ' s';
  return Math.floor(ms / 60000) + ' min ' + String(Math.floor(ms % 60000 / 1000)).padStart(2, '0') + ' s';
}
/* Tire n fiches au hasard dans toute la base (tomes 1 à 9). `skip(q, a)` écarte les énoncés inutilisables (ex. qui renvoient à une photo). */
function duelDraw(base, n, opts) {
  opts = opts || {};
  const rand = opts.rand || duelRand, skip = opts.skip || (() => false), seen = new Set(), pool = [];
  for (const x of base || []) {
    const q = x && x[1], a = x && x[2];
    if (!q || !a || seen.has(q) || skip(q, a)) continue;
    seen.add(q); pool.push([q, a, 'Tome ' + x[0]]);
  }
  const k = Math.min(n, pool.length);
  for (let i = 0; i < k; i++) { const j = i + Math.floor(rand() * (pool.length - i)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, k);
}
/* Les données des autres joueurs ne sont jamais crues : tout est borné et typé avant usage. */
function duelSanitizeGame(g) {
  if (!g || !Array.isArray(g.q)) return null;
  const q = g.q.slice(0, 50).map(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string'
    ? [x[0].slice(0, 700), x[1].slice(0, 400), typeof x[2] === 'string' ? x[2].slice(0, 30) : 'Affrontement'] : null);
  if (!q.length || q.some(x => !x || !x[0].trim() || !x[1].trim())) return null;
  const chrono = DUEL_CHRONOS.includes(Number(g.chrono)) ? Number(g.chrono) : 20;
  return { q, chrono };
}
function duelCleanPlayer(m) {
  if (!m || typeof m !== 'object') return null;
  const id = String(m.id || '').slice(0, 40);
  if (!id) return null;
  const name = String(m.name || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 20) || 'Joueur';
  const d = m.done && typeof m.done === 'object'
    ? { pts: duelInt(m.done.pts, 0, 99999), ok: duelInt(m.done.ok, 0, 50), t: duelInt(m.done.t, 0, 3600000) } : null;
  const cfg = m.cfg && typeof m.cfg === 'object'
    ? { n: DUEL_COUNTS.includes(Number(m.cfg.n)) ? Number(m.cfg.n) : 10, chrono: DUEL_CHRONOS.includes(Number(m.cfg.chrono)) ? Number(m.cfg.chrono) : 20 } : null;
  return {
    id, name, avatar: String(m.avatar || '').slice(0, 20), host: m.host === true, at: Number(m.at) || 0,
    prog: duelInt(m.prog, 0, 50), done: d, cfg, game: m.host === true ? duelSanitizeGame(m.game) : null
  };
}
/* Classement : terminés (points décroissants, puis temps croissant), puis en cours, puis partis. Les ex æquo parfaits partagent le rang. */
function duelRank(list) {
  const grp = p => p.done ? 0 : p.left ? 2 : 1;
  const a = [...list].sort((x, y) => {
    const gx = grp(x), gy = grp(y);
    if (gx !== gy) return gx - gy;
    if (gx === 0) return (y.done.pts - x.done.pts) || (x.done.t - y.done.t) || String(x.name).localeCompare(String(y.name));
    return String(x.name).localeCompare(String(y.name));
  });
  let rank = 0;
  return a.map((p, i) => {
    if (!p.done) return { ...p, rank: null };
    const prev = a[i - 1];
    if (!(prev && prev.done && prev.done.pts === p.done.pts && prev.done.t === p.done.t)) rank = i + 1;
    return { ...p, rank };
  });
}

/* ============ Interface et réseau ============ */
let DUEL = null;
const duelOnline = () => !!supabaseClient && navigator.onLine;
const duelLink = code => location.origin + location.pathname + '?duel=' + code;
const duelHash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function duelRow() {
  return `<button type="button" class="tile hl-row duel-row-home" id="duel-open"><span class="hl-txt"><b>Affrontement</b><small>Défie tes amis avec un code ou un lien</small></span><span class="hl-go" aria-hidden="true">›</span></button>`;
}
function duelTrack() {
  const D = DUEL;
  if (!D || !D.ok) return;
  try { const r = D.ch.track(D.me); if (r && r.catch) r.catch(() => {}); } catch (e) { /* reconnexion : le prochain « SUBSCRIBED » renverra l’état */ }
}
function duelIdentity() {
  if (typeof PROFILE !== 'undefined' && PROFILE && PROFILE.pseudo) return { name: PROFILE.pseudo, avatar: PROFILE.avatar };
  const el = $('#duel-name'), raw = cleanPseudo(el ? el.value : ''), err = pseudoError(raw);
  if (err) return { error: err };
  try { localStorage.setItem('duel-name', raw); } catch (e) { /* facultatif */ }
  return { name: raw, avatar: AV_INI[duelHash(raw) % AV_INI.length].id };
}

/* ----- Accueil de l'affrontement ----- */
function duelHome(code, msg, invite) {
  app.dataset.view = 'duel-home';
  const can = duelOnline(), needName = !PROFILE;
  let saved = ''; try { saved = localStorage.getItem('duel-name') || ''; } catch (e) { /* facultatif */ }
  app.innerHTML = `${backBtn()}<h1 class="page-title">Affrontement</h1>
   <p class="muted">De 2 à ${DUEL_MAX} joueurs. Mêmes questions pour tous, tirées au hasard dans toute la base. Classement aux points, puis au temps de réponse. Ces parties ne comptent pas dans ton total de points.</p>
   ${invite ? '<p class="duel-invite" role="status">Tu as été invité à une partie.</p>' : ''}
   ${needName ? `<div class="field-block"><label class="lbl" for="duel-name">Ton pseudo</label><input id="duel-name" type="text" maxlength="20" autocomplete="nickname" spellcheck="false" value="${esc(saved)}" placeholder="Au moins 3 caractères"></div>` : ''}
   <div class="field-block"><label class="lbl" for="duel-code">Code de la partie</label><input id="duel-code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" enterkeyhint="go" spellcheck="false" placeholder="Ex. K7P2X" value="${esc(code || '')}"></div>
   <p class="err" id="duel-msg" role="alert">${esc(msg || (can ? '' : 'L’affrontement demande une connexion Internet.'))}</p>
   <div class="row"><button class="btn ${code ? 'lg' : 'ghost'}" id="duel-join" type="button" ${can ? '' : 'disabled'}>Rejoindre</button><button class="btn ${code ? 'ghost' : 'lg'}" id="duel-create" type="button" ${can ? '' : 'disabled'}>Créer une partie</button></div>`;
  $('#back').onclick = () => go(home);
  $('#duel-code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const j = $('#duel-join'); if (j && !j.disabled) j.click(); } };
  app.onclick = e => {
    const b = e.target.closest('button');
    if (!b || (b.id !== 'duel-create' && b.id !== 'duel-join')) return;
    const msgEl = $('#duel-msg'), id = duelIdentity();
    if (id.error) { msgEl.textContent = id.error; const f = $('#duel-name'); if (f) f.focus(); return; }
    if (b.id === 'duel-create') return duelOpen(duelNewCode(), true, id);
    const c = duelExtractCode($('#duel-code').value);
    if (!c) { msgEl.textContent = 'Code invalide : 5 caractères (lettres et chiffres, sans I, L, O, 0, 1).'; return; }
    duelOpen(c, false, id);
  };
  if (authSession && !PROFILE) loadProfile().then(() => { if (PROFILE && app.dataset.view === 'duel-home') { const f = $('#duel-name'); if (f) f.closest('.field-block').remove(); } }).catch(() => {});
}

/* ----- Connexion au canal ----- */
function duelOpen(code, host, id) {
  duelQuit();
  const pid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/[^a-z0-9]/gi, '').slice(0, 16);
  const me = { id: pid, name: id.name, avatar: id.avatar, host, at: Date.now(), prog: 0, done: null };
  if (host) me.cfg = { n: 10, chrono: 20 };
  const D = DUEL = {
    code, pid, me, phase: 'lobby', ch: null, ok: false, players: [duelCleanPlayer(me)], seen: new Map(),
    sawHost: host, hostTimer: 0, subTimer: 0, game: null, roster: null, misses: []
  };
  const ch = D.ch = supabaseClient.channel('duel-' + code, { config: { presence: { key: pid } } });
  ch.on('presence', { event: 'sync' }, duelSync);
  ch.subscribe(status => {
    if (DUEL !== D) return;
    if (status === 'SUBSCRIBED') { D.ok = true; clearTimeout(D.subTimer); duelTrack(); }
    else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !D.ok) duelFail('Connexion impossible. Vérifie ta connexion Internet et réessaie.');
  });
  D.subTimer = setTimeout(() => { if (DUEL === D && !D.ok) duelFail('Connexion impossible. Vérifie ta connexion Internet et réessaie.'); }, 9000);
  host ? duelLobbyView() : duelWaitView();
}
function duelFail(msg) {
  const D = DUEL, again = D && !D.me.host ? D.code : undefined; /* un joueur retrouve le code qu’il avait saisi */
  duelQuit();
  clearGameTimers();
  duelHome(again, msg);
}
function duelQuit() {
  const D = DUEL; DUEL = null;
  if (!D) return;
  clearTimeout(D.hostTimer); clearTimeout(D.subTimer);
  const ch = D.ch;
  if (ch) Promise.resolve().then(() => ch.untrack()).catch(() => {}).then(() => supabaseClient.removeChannel(ch)).catch(() => {});
}
function duelWaitView() {
  app.dataset.view = 'duel-wait';
  app.innerHTML = `${backBtn()}<p class="muted" role="status" style="margin-top:28vh;text-align:center">Recherche de la partie <b>${esc(DUEL ? DUEL.code : '')}</b>…</p>`;
  $('#back').onclick = () => { duelQuit(); go(duelHome); };
}

/* ----- Synchronisation de la présence ----- */
function duelSync() {
  const D = DUEL;
  if (!D) return;
  const st = D.ch.presenceState(), list = [];
  for (const k of Object.keys(st)) {
    const metas = st[k], p = duelCleanPlayer(metas && metas[metas.length - 1]);
    if (p) { p.id = k; list.push(p); }
  }
  list.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  if (D.phase === 'lobby') D.seen.clear();
  for (const p of list) D.seen.set(p.id, p);
  D.players = list;
  const host = list.find(p => p.host);

  if (D.phase === 'lobby') {
    if (D.me.host) {
      if (list.some(p => p.host && p.id !== D.pid)) return duelFail('Ce code est déjà utilisé : crée une nouvelle partie.');
    } else {
      if (host) { D.sawHost = true; clearTimeout(D.hostTimer); D.hostTimer = 0; }
      else if (!D.hostTimer) {
        D.hostTimer = setTimeout(() => { if (DUEL === D && !D.players.some(p => p.host)) duelFail(D.sawHost ? 'L’hôte a quitté la partie.' : 'Aucune partie ne correspond au code ' + D.code + '. Vérifie-le et que l’hôte est toujours dans la salle d’attente.'); }, D.sawHost ? 3000 : 10000);
      }
      if (host && host.game && !D.lobbySeen) return duelFail('Cette partie a déjà commencé.');
      if (list.length && list.findIndex(p => p.id === D.pid) >= DUEL_MAX) return duelFail('Cette partie est complète (' + DUEL_MAX + ' joueurs).');
      if (host && !D.lobbySeen && list.some(p => p.id === D.pid)) { D.lobbySeen = true; duelLobbyView(); }
      if (host && host.game && D.lobbySeen) return duelBegin(host.game);
    }
    duelLobbyUpdate();
  } else if (D.phase === 'play') duelLiveUpdate();
  else if (D.phase === 'end' && app.dataset.view === 'duel-end') duelResultsView();
}

/* ----- Salle d'attente ----- */
function duelLobbyView() {
  const D = DUEL, host = D.me.host;
  app.dataset.view = 'duel-lobby';
  const seg = (attr, vals, cur, label, fmt2) => `<div class="field"><span class="lbl">${label}</span><div class="seg" role="group" aria-label="${label}">${vals.map(v => `<button type="button" aria-pressed="${cur === v}" data-${attr}="${v}">${fmt2(v)}</button>`).join('')}</div></div>`;
  app.innerHTML = `<button class="back" id="back" type="button">${ICON.back}Quitter</button>
   <p class="kicker">Salle d’attente</p>
   <div class="duel-code"><small>Code de la partie</small><b>${esc(D.code)}</b></div>
   <div class="row"><button class="btn" id="duel-copy" type="button">Copier le lien</button>${navigator.share ? '<button class="btn ghost" id="duel-share" type="button">Partager</button>' : ''}</div>
   <h2 class="duel-h">Joueurs <span id="duel-count"></span></h2>
   <ul class="duel-list" id="duel-list" aria-live="polite"></ul>
   ${host ? `<div class="duel-opts">${seg('dn', DUEL_COUNTS, D.me.cfg.n, 'Questions', v => v)}${seg('dc', DUEL_CHRONOS, D.me.cfg.chrono, 'Chrono', v => v + ' s')}</div>` : '<p class="muted" id="duel-cfg" style="margin-top:1rem"></p>'}
   <div class="dock stack">${host ? '<span class="count" id="duel-hint"></span><button class="btn lg" id="duel-start" type="button" disabled>Lancer la partie</button>' : '<span class="count">En attente du lancement par l’hôte…</span>'}</div>`;
  duelLobbyUpdate();
  app.onclick = e => {
    const b = e.target.closest('button'), d = DUEL;
    if (!b || !d) return;
    if (b.id === 'back') { duelQuit(); go(duelHome); }
    else if (b.id === 'duel-copy') duelCopy(duelLink(d.code), b);
    else if (b.id === 'duel-share') navigator.share({ title: 'Amoursan’s Quiz', text: 'Rejoins mon affrontement !', url: duelLink(d.code) }).catch(() => {});
    else if (b.id === 'duel-start') duelStart();
    else if (d.me.host && (b.dataset.dn || b.dataset.dc)) {
      if (b.dataset.dn) d.me.cfg.n = +b.dataset.dn; else d.me.cfg.chrono = +b.dataset.dc;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      duelTrack();
    }
  };
}
function duelLobbyUpdate() {
  const D = DUEL;
  if (!D || app.dataset.view !== 'duel-lobby') return;
  const l = $('#duel-list');
  if (l) l.innerHTML = D.players.map(p => `<li class="duel-row${p.id === D.pid ? ' me' : ''}">${avatarHTML(p.avatar, p.name)}<div class="duel-who"><b>${esc(p.name)}${p.id === D.pid ? ' <em>(toi)</em>' : ''}</b><small>${p.host ? 'Hôte' : 'Joueur'}</small></div></li>`).join('');
  const c = $('#duel-count'); if (c) c.textContent = D.players.length + ' / ' + DUEL_MAX;
  const s = $('#duel-start'); if (s) s.disabled = D.players.length < 2;
  const h = $('#duel-hint'); if (h) h.textContent = D.players.length < 2 ? 'Il faut au moins 2 joueurs pour lancer' : D.players.length + ' joueurs prêts';
  const host = D.players.find(p => p.host), cfg = host && host.cfg, t = $('#duel-cfg');
  if (t && cfg) t.textContent = cfg.n + ' questions · ' + cfg.chrono + ' s par question';
}
async function duelCopy(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch (e2) { /* rien */ }
  }
  const old = btn.textContent; btn.textContent = ok ? 'Lien copié' : 'Copie impossible';
  setTimeout(() => { if (btn.isConnected) btn.textContent = old; }, 1800);
}

/* ----- Lancement ----- */
function duelStart() {
  const D = DUEL;
  if (!D || !D.me.host || D.phase !== 'lobby' || D.players.length < 2) return;
  const cfg = D.me.cfg;
  const q = duelDraw(BASE, cfg.n, { skip: x => typeof importReviewReason === 'function' && !!importReviewReason(x) });
  if (!q.length) return;
  D.me.game = { q, chrono: cfg.chrono };
  duelTrack();
  duelBegin(duelSanitizeGame(D.me.game));
}
function duelBegin(game) {
  const D = DUEL;
  if (!D || D.phase !== 'lobby' || !game) return;
  D.phase = 'play'; D.game = game; D.roster = new Set(D.players.map(p => p.id));
  clearTimeout(D.hostTimer);
  app.dataset.view = 'duel-count';
  const draw = n => { app.innerHTML = `<div class="duel-countdown" role="status" aria-live="assertive"><p class="kicker">Affrontement · ${game.q.length} questions</p><b>${n}</b></div>`; };
  draw(3);
  gameTimer(() => draw(2), 1000);
  gameTimer(() => draw(1), 2000);
  gameTimer(duelRun, 3000);
}
function duelRun() {
  const D = DUEL;
  if (!D || D.phase !== 'play') return;
  G = { qs: D.game.q, i: 0, ok: 0, pts: 0, st: 0, best: 0, miss: [], res: [], done: false, chrono: D.game.chrono, duel: { t: 0 } };
  history.pushState({ amoursanQuizGame: true }, '', location.href); gameHistoryActive = true;
  ask();
}

/* ----- Crochets appelés par app.js pendant la partie ----- */
function duelOnAsk() {
  const hud = $('.hud');
  if (!hud || $('#duelLive')) return;
  hud.insertAdjacentHTML('afterend', '<p class="duel-live" id="duelLive" aria-hidden="true"></p>');
  duelLiveUpdate();
}
function duelLiveUpdate() {
  const D = DUEL, el = $('#duelLive');
  if (!D || !el || !D.game) return;
  const n = D.game.q.length;
  el.textContent = duelAll().filter(p => p.id !== D.pid).map(p => p.name + ' ' + (p.done ? '✓' : Math.min(p.prog, n) + '/' + n) + (p.left && !p.done ? ' (parti)' : '')).join(' · ');
}
function duelOnVerdict(info) {
  const D = DUEL;
  if (!D || !G || !G.duel) return;
  /* Une question passée ou expirée compte pour le chrono complet : passer vite ne doit pas aider à départager. */
  G.duel.t += (info.skip || info.late) ? G.chrono * 1000 : Math.min(info.elapsed, G.chrono * 1000);
  D.me.prog = G.i + 1;
  duelTrack();
}
function duelAll() {
  const D = DUEL, map = new Map();
  for (const p of D.seen.values()) map.set(p.id, { ...p, left: true });
  for (const p of D.players) map.set(p.id, { ...p, left: false });
  map.set(D.pid, { ...duelCleanPlayer(D.me), left: false });
  return [...map.values()].filter(p => !D.roster || D.roster.has(p.id));
}
function duelEnd() {
  const D = DUEL;
  clearGameTimers();
  gameHistoryActive = false;
  if (history.state && history.state.amoursanQuizGame) history.replaceState({ amoursanQuizGame: false }, '', location.href);
  if (!D) { go(home); return; }
  D.phase = 'end'; D.misses = G.miss.slice();
  D.me.done = { pts: G.pts, ok: G.ok, t: Math.round(G.duel.t) }; D.me.prog = G.qs.length;
  duelTrack();
  duelResultsView();
}

/* ----- Résultats ----- */
function duelResultsView() {
  const D = DUEL;
  if (!D) return;
  app.dataset.view = 'duel-end';
  const n = D.game.q.length, ranked = duelRank(duelAll()), mine = ranked.find(p => p.id === D.pid);
  const settled = ranked.every(p => p.done || p.left), first = ranked.find(p => p.rank === 1);
  const head = !settled ? 'En attente des autres joueurs…' : (mine && mine.rank === 1 ? 'Victoire !' : first ? esc(first.name) + ' remporte l’affrontement' : 'Affrontement terminé');
  const row = p => {
    const you = p.id === D.pid;
    const sub = p.done ? `${p.done.ok}/${n} bonnes · ${duelTime(p.done.t)}` : p.left ? 'A quitté la partie' : `En cours · ${Math.min(p.prog, n)}/${n}`;
    return `<li class="duel-row${you ? ' me' : ''}${p.rank === 1 ? ' first' : ''}"><span class="duel-rk">${p.rank || '–'}</span>${avatarHTML(p.avatar, p.name)}<div class="duel-who"><b>${esc(p.name)}${you ? ' <em>(toi)</em>' : ''}</b><small>${sub}</small></div><span class="duel-sc">${p.done ? `<b>${p.done.pts}</b><small>pts</small>` : ''}</span></li>`;
  };
  const misses = D.misses || [];
  app.innerHTML = `<p class="kicker">Affrontement terminé pour toi</p><h1 class="page-title" role="status">${head}</h1>
   <ol class="duel-list" aria-label="Classement">${ranked.map(row).join('')}</ol>
   <p class="muted sm" style="margin-top:.75rem">Classement aux points, puis au temps total de réponse. Cette partie ne compte pas dans ton total de points.</p>
   ${misses.length ? `<h2 class="duel-h">À revoir</h2><ol class="miss">${misses.map(m => `<li><span class="mq">${esc(m.q)}</span><b>${esc(pretty(m.a))}</b>${otherForms(m.a) ? `<small>${esc(otherForms(m.a))}</small>` : ''}<span class="why">${esc(m.reason)}</span></li>`).join('')}</ol>` : '<p class="summary" style="margin-top:1rem">Sans faute.</p>'}
   <div class="row"><button class="btn" id="duel-home" type="button">Accueil</button></div>`;
  app.onclick = e => { const b = e.target.closest('button'); if (b && b.id === 'duel-home') { duelQuit(); go(home); } };
}

/* ----- Lien d'invitation : ?duel=CODE ----- */
function duelBoot() {
  let code = '';
  try {
    const p = new URLSearchParams(location.search);
    if (p.has('duel')) {
      code = duelCleanCode(p.get('duel')); p.delete('duel');
      const qs = p.toString();
      history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  } catch (e) { /* adresse illisible : on ignore */ }
  if (!code) return false;
  duelHome(code, '', true);
  return true;
}

/* Au retour au premier plan (mobile), on renvoie notre état : la connexion a pu être coupée en arrière-plan. */
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) duelTrack(); });

if (typeof module !== 'undefined' && module.exports) module.exports = { duelNewCode, duelCleanCode, duelExtractCode, duelDraw, duelSanitizeGame, duelCleanPlayer, duelRank, duelTime, DUEL_ALPHABET, DUEL_MAX };
