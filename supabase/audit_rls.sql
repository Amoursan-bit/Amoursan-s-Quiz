-- Audit en LECTURE SEULE : à coller dans Supabase > SQL Editor, puis lire chaque résultat.
-- Rien ici ne modifie la base.

-- A) Tables du schéma public SANS RLS. Attendu : aucune ligne.
select c.relname as table_sans_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- B) Toutes les politiques. Vérifier surtout les écritures (insert/update/delete/all).
select tablename, policyname, cmd, roles, qual as using_expr, with_check
from pg_policies where schemaname = 'public' order by tablename, cmd;

-- C) Politiques d'écriture dangereuses (condition toujours vraie ou absente). Attendu : aucune ligne.
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and cmd in ('INSERT','UPDATE','DELETE','ALL')
  and (coalesce(qual,'true') in ('true','(true)') and coalesce(with_check,'true') in ('true','(true)'));

-- D) Droits directs de « anon » (visiteur non connecté) sur les tables. Attendu : lecture seule, uniquement sur les tables vraiment publiques.
select table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon'
order by table_name, privilege_type;

-- E) Fonctions SECURITY DEFINER sans search_path fixé (risque de détournement). Attendu : aucune ligne.
select p.proname as fonction
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%');

-- F) Fonctions publiques exécutables par « anon ». Garder seulement celles qui doivent l'être (ex. pseudo_available, get_leaderboard).
select p.proname as fonction, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
order by 1;

-- G) Déclencheurs sur les tables de progression (là où vit l'anti-triche). À relire avec la migration 0004.
select event_object_table as table_name, trigger_name, event_manipulation, action_timing
from information_schema.triggers
where trigger_schema = 'public' and event_object_table in ('user_progress','user_sessions','public_games','public_game_questions')
order by 1, 2;
