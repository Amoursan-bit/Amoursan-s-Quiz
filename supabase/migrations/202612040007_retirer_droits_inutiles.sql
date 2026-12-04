-- 202612040007 — Retire des droits inutiles (TRUNCATE, REFERENCES, TRIGGER) aux visiteurs et joueurs connectés.
-- L'appli n'en a jamais besoin : ils viennent des réglages par défaut de Supabase. Défense en profondeur, sans effet sur le jeu.
-- Rejouable. Ne touche ni SELECT, ni INSERT, ni UPDATE, ni DELETE.

revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Même chose pour les futures tables créées dans ce schéma.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;

-- Vérification (à lancer séparément) : doit ne rien renvoyer.
-- select table_name, privilege_type from information_schema.role_table_grants
--   where table_schema='public' and grantee in ('anon','authenticated')
--     and privilege_type in ('TRUNCATE','REFERENCES','TRIGGER');
