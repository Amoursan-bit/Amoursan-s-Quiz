# Sauvegardes Supabase (offre gratuite)

L'offre gratuite n'a pas de sauvegarde téléchargeable. Tu exportes donc toi-même les tables importantes en CSV.

## Quand
- Toutes les 2 semaines au début, puis une fois par mois quand l'appli est stable.
- Avant chaque migration SQL ou modification importante de la base.

## Quoi (par ordre d'importance)
Irremplaçables, à exporter à chaque fois :
- `profiles`
- `user_progress`
- `user_sessions`
- `user_settings`
- `public_games`
- `public_game_questions`

À exporter aussi si elles contiennent des données :
- `game_reports`, `profile_reports`, `game_favorites`
- `ranked_challenges`, `challenge_participants`, `user_ratings`, `rating_history`

Compare cette liste avec celle de Supabase > Table Editor : si une table existe là-bas et pas ici, exporte-la aussi.
La banque de questions n'est pas à sauvegarder : elle est dans `questions.js`, donc dans GitHub.

## Comment
1. Supabase > ton projet > **Table Editor**.
2. Ouvre une table, puis utilise le menu d'**export** (CSV) de la grille.
3. Alternative : **SQL Editor**, lance `select * from public.user_progress;`, puis télécharge le résultat en CSV.
4. Répète pour chaque table de la liste.

## Où ranger
- Un dossier par date : `backup-2026-12-04/`.
- Copie-le **hors du téléphone** (Google Drive, PC, clé USB).
- Garde les 3 dernières sauvegardes, supprime les plus anciennes.

## Vérifier
Ouvre un des CSV : il doit contenir des lignes et pas seulement les titres de colonnes. Une sauvegarde jamais ouverte n'est pas une sauvegarde.

## Limite à connaître
Ces exports ne contiennent **pas les comptes** eux-mêmes (e-mails et mots de passe), qui vivent dans Authentication, pas dans les tables `public`. Si le projet Supabase était perdu, les joueurs devraient recréer leur compte. Les données de jeu pourraient être réimportées, mais tu devrais les relier aux nouveaux comptes. C'est une raison de plus de ne jamais laisser le projet se mettre en pause (le workflow `supabase-keepalive.yml` s'en charge).

## Restaurer
Table Editor > table > importer un CSV. L'ordre compte à cause des clés étrangères : `profiles` d'abord, puis les tables qui y font référence. Teste d'abord sur un projet Supabase de test, jamais directement sur la prod.
