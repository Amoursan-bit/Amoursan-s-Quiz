-- 202612040008 — Supprime les règles en doublon sur public.profiles (anciennes règles remplacées par profiles_select_all et profiles_update_own).
-- Sécurité : ne supprime rien si les règles de remplacement sont absentes. Rejouable.

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_select_all')
     or not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_update_own') then
    raise exception 'Règles de remplacement absentes : rien n''est supprimé.';
  end if;
end $$;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;

-- Vérification (à lancer séparément) : doit afficher 3 lignes (select_all, insert_own, update_own).
-- select policyname, cmd from pg_policies where schemaname='public' and tablename='profiles' order by 1;
