# Supabase et sécurité — guide de mise en route

## 1. Scripts SQL (SQL Editor, un par un, dans l'ordre)
1. `202612040003_fix_profiles_droits.sql` : **absente du dépôt**. Si tu dois recréer la base de zéro, il faudra la retrouver (ancienne conversation ou historique du SQL Editor).
2. `202612040004_anti_triche_et_signalements.sql`
3. `202612040005_durcissement_publication.sql` : limites de taille et plafond de 10 publications par jour.
4. `202612040006_anti_triche_renforce.sql` : anti-triche renforcé (section 3).
5. `202612040007_retirer_droits_inutiles.sql` : retire TRUNCATE, REFERENCES et TRIGGER aux visiteurs et joueurs.
6. `202612040008_nettoyer_regles_profiles.sql` : supprime les anciennes règles en doublon sur `profiles` (ne fait rien si les règles de remplacement sont absentes).
7. `supabase/audit_rls.sql` : lecture seule. Lis chaque résultat (les sections A, C et E doivent être vides).

## 2. Réglages à faire dans le tableau de bord Supabase
*Décision du 4 déc. 2026 : le SMTP perso et le captcha sont reportés à l'arrivée de nombreux utilisateurs.*

- **Authentication → SMTP** : configure un expéditeur perso (Resend, Brevo, Mailjet…). L'envoi par défaut de Supabase est limité à quelques e-mails par heure et ne convient pas à de vrais utilisateurs.
- **Authentication → URL Configuration** : *Site URL* = l'adresse Vercel ; *Redirect URLs* = la même adresse (nécessaire au lien « mot de passe oublié »).
- **Authentication → Attack Protection** : active le captcha (Cloudflare Turnstile ou hCaptcha). Le code de l'appli devra ensuite transmettre le jeton (`options.captchaToken`) à `signUp` et `signInWithPassword` : à faire quand tu auras une clé de site.
- **Authentication → Rate Limits** : garde les valeurs par défaut ou durcis-les.
- **Authentication → Password** : longueur minimale 8 ou plus ; la protection contre les mots de passe compromis demande l'offre Pro.
- **Database → Backups** : l'offre gratuite n'a pas de sauvegarde quotidienne téléchargeable. Exporte régulièrement tes tables (ou passe en Pro si l'appli grandit).

## 3. Anti-triche : état actuel
Le navigateur envoie lui-même ses points ; ce sont donc des plafonds **côté serveur** qui protègent le classement.
- Migration 0004 : seau à jetons (150 points/min, réserve de 6 000), plafonds par partie et par jour, pseudos contrôlés, signalements.
- Migration 0006 (renforcement) : plafond journalier de 25 000 points au total, premier envoi limité à 50 000, plafond par partie relevé à 4 200 (une partie parfaite de 50 questions dépasse 2 500), suppression de parties interdite, tailles bornées, 20 signalements par jour.
- Réglages chiffrés en tête de chaque fonction : modifie-les puis relance le script.
- Limite connue : une triche **lente** (jusqu'à 25 000 points par jour) reste possible. Le seul remède complet est de calculer les points côté serveur à partir des réponses, ce qui demande de refaire le moteur de jeu côté base : pas prévu.

## 4. En-têtes de sécurité (`vercel.json`)
La politique CSP est en mode **Report-Only** : elle signale sans bloquer.
1. Déploie, ouvre l'appli et parcours : connexion, import PDF, import DOCX, classement.
2. Ouvre la console du navigateur : s'il n'y a aucun message « Content Security Policy », passe la clé `Content-Security-Policy-Report-Only` en `Content-Security-Policy`.
3. L'import **DOCX** (bibliothèque Mammoth) utilise `new Function` : il déclenchera un avertissement. Choisis : ajouter `'unsafe-eval'` (affaiblit la CSP), ou retirer l'import DOCX.

**Décision du 4 déc. 2026 :** la CSP reste en Report-Only pour l'instant. Passer en mode bloquant demande de tester sur un PC avec la console ouverte (connexion, import PDF, import DOCX, classement). Les textes affichés passent déjà par `esc()`.

## 5. Bibliothèques servies par ton site
Le dossier `vendor/` contient des copies locales, prises sur le registre officiel npm aux versions épinglées :
- `vendor/supabase.js` : supabase-js 2.81.1 (MIT), préchargé par le service worker car le démarrage en a besoin.
- `vendor/pdfjs/` : pdf.js 4.10.38 (Apache-2.0, licence incluse), téléchargé seulement à la première importation d'un PDF.
- `vendor/mammoth.browser.min.js` : lecture DOCX, téléchargée seulement à la première importation d'un DOCX.

L'appli charge d'abord ces copies et ne se rabat sur jsDelivr qu'en secours. Une fois utilisés, PDF.js et Mammoth restent en cache pour le hors ligne.
Pour changer de version : `node scripts/vendor-libs.js` (avec Internet), après avoir modifié les numéros de version dans le script, dans `boot.js` et dans `readPdfText` (`app.js`).

## 6. Mises à jour
Le service worker met à jour les fichiers en arrière-plan : la nouvelle version s'affiche au lancement suivant. Il n'est plus indispensable de changer `CACHE_NAME` ; ne le fais que pour purger de vieux fichiers.

## 7. Tests
`node tests/regles.test.js && node tests/fiabilite.test.js && node tests/pbc-regression.test.js && node tests/compte.test.js`
Ils sont aussi lancés automatiquement par GitHub à chaque commit (`.github/workflows/tests.yml`).

## 8. Sauvegardes
Voir `docs/BACKUP.md`.
