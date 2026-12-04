# Amoursan’s Quiz

Application de quiz installable (PWA). Elle fonctionne **sans compte** : tout reste dans le navigateur (IndexedDB). Un **compte Supabase facultatif** permet de synchroniser la progression entre appareils, d'apparaître au classement et de publier des listes. Sans compte, aucune donnée ni liste importée n'est transmise. Voir « Comptes et Supabase » ci-dessous.

## Fichiers

- `index.html` : page de départ ; `boot.js` charge les scripts dans l'ordre (Supabase, base de questions, application) ; `register-sw.js` enregistre le service worker.
- `vercel.json` : en-têtes de sécurité (CSP en mode rapport).
- `supabase/` : migrations SQL et script d'audit RLS. `docs/SUPABASE-ET-SECURITE.md` : mise en route et réglages.
- `package.json` : `npm test` lance toutes les suites ; `tests/compte.test.js` couvre fusion de synchro, erreurs d'authentification, service worker et en-têtes.
- `questions.js` : base unique `window.HERBIER`, autonome et ouvrable sans serveur.
- `app.js` : moteur de correction, import et interface.
- `duel.js` : mode Affrontement (salle, présence Realtime, classement). Chargé avant `app.js` par `boot.js`.
- `style.css` : dessin et animations (expression Dark du kit Amoursan).
- `fonts/` : DM Sans embarquée (variable, latin et latin étendu), pour que l’appli garde son apparence hors connexion.
- `assets-amoursan-logo.png` : symbole A-ruban repris de la maquette de référence fournie par l’utilisateur (fond transparent).
- `icons/` : icônes de l’appli installée, générées à partir de ce symbole.
- `scripts/clean-bank.js` : nettoyage déterministe de la base et génération du rapport.
- `CORRECTIONS.md` : détail des réparations et suppressions effectuées.
- `tests/regles.test.js` : tests du moteur et de la base.
- `vendor/mammoth.browser.min.js` : lecture DOCX, chargée uniquement lorsqu’un fichier `.docx` est choisi.

`questions.json` n’est plus utilisé. Le script de nettoyage le supprime après conversion en `questions.js`.

## Base nettoyée

La base d’origine contenait 8 547 fiches. Après nettoyage : **8 536 fiches conservées**, **92 réparées** et **11 supprimées**.

| Tome | Fiches |
|---:|---:|
| 1 | 998 |
| 2 | 1 000 |
| 3 | 999 |
| 4 | 999 |
| 5 | 998 |
| 6 | 943 |
| 7 | 1 000 |
| 8 | 868 |
| 9 | 731 |
| **Total** | **8 536** |

Les 11 suppressions sont : la fiche « voleur de bicyclette » (réponse Zavattini alors que l’énoncé le présentait comme cinéaste, sans substitution) ; six énoncés corrompus contenant « de et » (Tage, Haakon VII, Nansen, Dag Hammarskjöld, Eisenhower, arachnoïde et pie-mère) ; la lunette d’approche ; la fiche Louis-Ferdinand/Céline mal formée ; « Nommez-en deux autres » ; et le thème de la JIF 2012. Les suppressions et les 92 réparations sont détaillées dans `CORRECTIONS.md`.

Une fiche grave est écartée à deux niveaux : elle est retirée de la base lors du nettoyage et elle est refusée lors de l’import. Les lignes refusées sont visibles dans l’aperçu avec leur raison, mais ne peuvent pas être cochées ni ajoutées.

## Règles de correction

Le moteur compare les réponses après normalisation :

- accents, casse et ponctuation ignorés ; `œ` devient `oe` et `æ` devient `ae` ;
- séparateurs de milliers reconnus (`20.000`, `20 000`) et ordinaux normalisés (`1er`, `1ère`, `15e`) ;
- articles et particules initiaux retirés ;
- chiffres romains et nombres écrits en lettres convertis en nombres, avec l’exception des variantes composées d’un unique chiffre romain ;
- tolérance d’une édition (insertion, suppression ou remplacement) pour les mots d’au moins cinq caractères, à initiale identique et sans chiffre ;
- variantes séparées par ` / `, parenthèses et suffixes de noms propres traités selon les règles du moteur ;
- les mentions `(refuser …)` restent explicitement refusées ;
- anti-confusion entre les réponses canoniques des fiches d’un même tirage.

`pretty()` sert uniquement à l’affichage : la carte présente la première forme, avec les autres formes en petit.

## Nettoyage de la base

Depuis le dossier du projet :

```sh
node scripts/clean-bank.js
node tests/regles.test.js
```

Le nettoyage répare uniquement les textes présents, retire les fiches graves et génère `CORRECTIONS.md`. Il est idempotent : une seconde exécution ne modifie plus rien.

## Import et gestion des listes

Les fichiers `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, `.json`, `.rtf` et `.html` peuvent être importés. Mammoth est injecté uniquement lorsqu’un `.docx` est sélectionné. Le PDF est lu par PDF.js : copie locale dans `vendor/pdfjs/` si elle existe (`node scripts/vendor-libs.js`), sinon jsDelivr (connexion nécessaire). Les tableaux sont reconstruits à partir de leur position sur la page et les manches descriptives sont regroupées jusqu’à leur ligne de réponse. Les colonnes de réponses sont détectées même lorsqu’elles commencent avant les trois quarts de la page. Les PDF scannés sans couche texte restent non pris en charge : ils nécessitent un OCR.

L’aperçu distingue :
- les fiches saines, affichées et cochées par défaut ;
- les fiches à vérifier, notamment celles qui dépendent d’une photo, d’une image ou d’une page externe ; elles sont décochées par défaut ;
- les fiches graves, affichées avec leur raison, sans possibilité de les sélectionner ;
- les lignes non reconnues.

« Ajouter » n’enregistre que les fiches saines cochées et reste désactivé si aucune ne l’est. Si l’aperçu est faux, ne pas ajouter le fichier.

Les listes importées sont stockées dans IndexedDB, base `herbier`, magasin `imports`. L’ancien contenu `herbier-imports` de localStorage est migré au premier lancement puis effacé. Dans « Gérer les listes », on peut renommer, exporter une liste au format JSON `{name, items}` ou la supprimer après confirmation. Les tomes de la base ne sont pas supprimables.

## Révision, historique et chrono

Les données de révision, d’historique, de progression et de préférences sont conservées dans IndexedDB (`herbier`).

- **Réviser (n)** lance jusqu’à 20 fiches arrivées à échéance.
- Une bonne réponse fait progresser la boîte de révision et programme la prochaine échéance à +1, +3, +7, +21 ou +60 jours.
- Une réponse fausse, passée ou donnée après expiration remet la boîte à zéro, rend la fiche immédiatement due et augmente le nombre de lapses.
- L’historique conserve les 30 dernières sessions : date, score, points, meilleure série et réponses ratées avec leur raison (`faux`, `passe` ou `temps`).
- À la fin d’une partie, « Rejouer les ratées » relance uniquement les fiches manquées.
- Le chrono se règle sur 0, 15, 30, 45 ou 60 secondes. 0 signifie sans chrono ; le défaut est 30 secondes. Les alertes sont annoncées à 10 secondes, 5 secondes et à l’expiration.
- Niveaux progressifs, sans plafond : passer du niveau L au suivant coûte 200 + 100×L points (200, puis 300, puis 400…). La jauge de l’accueil montre la progression vers le niveau suivant.
- Les points sont ajoutés au total à la fin d’une partie, mais aussi si on la quitte en cours : les points déjà gagnés sont gardés.

- **Sauvegarde** (bouton « Sauvegarde » de l’accueil) : exporte dans un fichier JSON les points, révisions, historique, listes importées et réglages. L’import valide entièrement le fichier avant d’agir, demande confirmation, puis remplace la progression actuelle en une seule transaction (en cas d’échec, rien n’est modifié).

Les préférences (tomes, listes cochées, nombre de questions et durée du chrono) sont enregistrées. Les identifiants de listes importées qui n’existent plus sont ignorés.

## Comptes et Supabase

- Connexion, inscription, mot de passe oublié, profil public (pseudo, avatar), classement (semaine / général), communauté (listes publiées et signalements), suppression du compte.
- La clé `publishableKey` de `supabase-config.js` est publique par conception ; la sécurité repose sur les politiques RLS (voir `supabase/audit_rls.sql`). Ne jamais mettre de clé `service_role` dans le dépôt.
- **Synchronisation** : IndexedDB reste la copie de travail ; le cloud reçoit une fusion (maximum des points, dernière révision, union des sessions). Les listes supprimées sont mémorisées 90 jours (« pierres tombales ») pour ne pas revenir depuis le cloud.
- Messages d'erreur d'authentification traduits (`authErrorText`).
- Confidentialité : écran dédié dans le menu (éditeur et contact dans `privacyView`).

## Affrontement (2 à 8 joueurs)

Accueil → « Affrontement » : on crée une partie (code de 5 caractères + lien `?duel=CODE` à copier ou partager) ou on rejoint avec un code. Pas besoin de compte : un pseudo suffit (le pseudo du compte est utilisé s'il existe).

- **Questions** : tirées au hasard dans toute la base (tomes 1 à 9, sans les listes importées ni les énoncés qui renvoient à une photo), au lancement, par l'hôte. Tout le monde reçoit exactement les mêmes.
- **Réglages de l'hôte** : 10 ou 20 questions, chrono de 15, 20 ou 30 s. Au moins 2 joueurs pour lancer ; plus de nouveaux joueurs une fois la partie lancée.
- **Déroulement** : chacun joue à son rythme avec les règles et le barème habituels (bonus de vitesse et de série). Une ligne discrète montre l'avancement des autres.
- **Classement** : points, puis, à égalité, temps total de réponse. Une question passée ou expirée compte pour le chrono complet. Un ex æquo parfait partage le rang.
- **Départ d'un joueur** : il apparaît « parti » ; la partie continue pour les autres. Si l'hôte part après le lancement, rien ne change (les questions sont déjà chez chacun).
- **Aucun effet sur la progression** : ni points, ni révisions, ni historique. Cela évite que deux comptes complices se gonflent le classement.
- **Technique** : un canal Supabase Realtime public `duel-CODE`, utilisé uniquement pour la *présence* (aucune table, aucune migration, aucune règle RLS). Le service worker précharge `duel.js` ; `vercel.json` autorise `wss://…supabase.co` pour le jour où la CSP deviendra bloquante.
- **À vérifier côté Supabase** : Realtime → Settings → l'accès public aux canaux doit être autorisé (« Allow public access »). L'offre gratuite limite le nombre de connexions simultanées.
- **Limite connue** : la correction a lieu dans le navigateur de chaque joueur et les réponses sont dans `questions.js` ; un joueur technique peut donc tricher. Acceptable entre amis, à reprendre côté serveur avant tout classement public d'affrontements.

## Design et accessibilité

Direction visuelle **éditoriale claire** (fond crème, géométrie nette, DM Sans embarquée), issue du Brand Kit Amoursan ; le symbole A ruban provient de la maquette fournie (ce n'est pas un fichier vectoriel officiel).

- Le jeu conserve le retournement de carte : il sert la révélation de la correction. Les transitions entre pages restent discrètes.
- `prefers-reduced-motion` est respecté.
- Les états de réponse ne reposent pas sur la couleur seule : libellé, icône et progression les rendent aussi compréhensibles.

## Tests

```sh
npm test
```

Chaque script quitte avec le code 1 si un test échoue.

## Installation sur Android et iPhone (PWA)

Le projet peut être hébergé comme site statique sur un hébergement HTTPS. Aucun serveur applicatif ni compte n'est nécessaire.

- **Android :** ouvrir l'adresse du site dans Chrome (ou un navigateur compatible), puis choisir « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- **iPhone :** ouvrir l'adresse dans Safari, toucher « Partager », puis « Sur l'écran d'accueil » et confirmer.
- Le manifeste `manifest.webmanifest` décrit l'application installable. Les icônes sont dans `icons/`.
- Le service worker `sw.js` met en cache les fichiers de l'application pour permettre son ouverture hors connexion après une première visite en ligne réussie.
- Les mises à jour du site sont récupérées par le navigateur lors de ses vérifications du service worker. Après publication d'une nouvelle version, il peut être nécessaire de fermer puis rouvrir l'application.
- Les imports, révisions, préférences et historiques restent propres au navigateur et à l'appareil : ils ne sont pas synchronisés entre amis.

Le service worker nécessite HTTPS (ou `localhost` en développement). L'ouverture directe de `index.html` avec `file://` reste utile pour les tests locaux, mais l'installation PWA et le mode hors connexion nécessitent un hébergement HTTPS.


### Vérification de non-régression PDF PBC

Le jeu 8 PBC est couvert par `tests/pbc-regression.test.js` et son jeu de données de référence extrait du PDF fourni. Le test vérifie les 64 couples question-réponse des pages 2 à 6 (à partir de « 4 à la suite »), contrôle les repères de chaque énoncé et l’ordre de toutes les réponses, puis vérifie le classement de l’aperçu : 63 fiches saines, 1 fiche à vérifier et 0 fiche rejetée. La question sur Danuta Danielsson conserve sa référence à la photo de la page 4 sans contaminer la réponse « LA SUEDE » ; elle reste à vérifier au lieu d’être importée automatiquement comme fiche autonome. Les notes explicatives en bas de page ne doivent pas être absorbées dans les énoncés ou les réponses.

Lancer les tests avec Node.js depuis la racine du projet :

```bash
node tests/regles.test.js
node tests/pbc-regression.test.js
```
