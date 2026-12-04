-- 202612040006 — Anti-triche renforcé. À lancer APRÈS 0004 (et 0005). Rejouable.
-- Le SQL Editor exécute le tout comme une seule transaction : en cas d'erreur, rien n'est modifié.
--
-- Ce que ça corrige par rapport à 0004 :
--  a) Un compte pouvait gagner jusqu'à ~216 000 points/jour (150/min en continu) alors que les parties
--     sont plafonnées à 20 000/jour. On ajoute un plafond JOURNALIER sur le total de points.
--  b) Un compte neuf pouvait s'attribuer 150 000 points d'un coup. Le premier envoi passe à 50 000.
--     Un joueur légitime qui a plus d'historique local rattrape ensuite automatiquement (plafond journalier).
--  c) Une partie parfaite de 50 questions peut dépasser 2 500 points (le bonus de série n'est pas plafonné
--     dans l'appli : le maximum théorique est ~4 050). Le plafond par partie passe à 4 200 pour ne pas pénaliser les vrais joueurs.
--  d) Le joueur ne doit pas pouvoir SUPPRIMER ses parties pour libérer son quota du jour.
--  e) Tailles bornées (parties, réglages synchronisés) et limite de 20 signalements par jour.

-- ============ 1) Points totaux : seau à jetons + plafond journalier ============
alter table public.user_progress
  add column if not exists xp_day date,
  add column if not exists xp_day_gain bigint not null default 0;

create or replace function public.guard_user_progress() returns trigger
language plpgsql
set search_path = public
as $$
declare
  MAX_CREDIT   constant double precision := 6000;    -- réserve maximale (parties jouées hors ligne)
  RATE_PER_MIN constant double precision := 150;     -- points gagnables par minute
  MAX_FIRST    constant bigint := 50000;             -- plafond du premier envoi
  MAX_XP_DAY   constant bigint := 25000;             -- points totaux gagnables par jour (heure de Paris)
  o record; credit double precision; gain bigint; day_gain bigint;
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  new.xp := greatest(0, coalesce(new.xp, 0));
  select xp, xp_credit, xp_credit_at, xp_day, xp_day_gain into o
    from public.user_progress where user_id = new.user_id;
  if not found then
    new.xp := least(new.xp, MAX_FIRST);
    new.xp_credit := MAX_CREDIT; new.xp_credit_at := now();
    new.xp_day := today; new.xp_day_gain := 0;        -- le premier envoi ne consomme pas le quota du jour
  else
    credit := least(MAX_CREDIT, coalesce(o.xp_credit, MAX_CREDIT)
              + greatest(0, extract(epoch from (now() - coalesce(o.xp_credit_at, now()))) / 60) * RATE_PER_MIN);
    day_gain := case when o.xp_day = today then coalesce(o.xp_day_gain, 0) else 0 end;
    gain := greatest(0, new.xp - o.xp);
    gain := least(gain, floor(credit)::bigint, greatest(0, MAX_XP_DAY - day_gain));
    new.xp := o.xp + gain;                             -- jamais de baisse
    new.xp_credit := credit - gain; new.xp_credit_at := now();
    new.xp_day := today; new.xp_day_gain := day_gain + gain;
  end if;
  new.level := public.xp_level(new.xp);
  new.best_streak := greatest(0, least(coalesce(new.best_streak, 0), 500));
  return new;
end $$;

drop trigger if exists trg_guard_user_progress on public.user_progress;
create trigger trg_guard_user_progress before insert or update on public.user_progress
  for each row execute function public.guard_user_progress();

-- ============ 2) Parties : plafond par partie réaliste ============
create or replace function public.guard_user_sessions() returns trigger
language plpgsql
set search_path = public
as $$
declare
  MAX_POINTS_SESSION constant int := 4200;    -- max théorique d'une partie de 50 questions ≈ 4 050
  MAX_POINTS_DAY     constant int := 20000;   -- points maximum comptés par jour (heure de Paris)
  o record; day_total bigint;
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  new.points      := greatest(0, least(coalesce(new.points, 0), MAX_POINTS_SESSION));
  new.score       := greatest(0, least(coalesce(new.score, 0), 500));
  new.best_streak := greatest(0, least(coalesce(new.best_streak, 0), 500));
  new.played_at   := least(coalesce(new.played_at, now()), now());

  select points, score, best_streak, played_at into o
    from public.user_sessions where user_id = new.user_id and client_id = new.client_id;
  if found then
    new.points := least(new.points, o.points); new.score := least(new.score, o.score);
    new.best_streak := least(new.best_streak, o.best_streak); new.played_at := o.played_at;
  else
    select coalesce(sum(points), 0) into day_total from public.user_sessions
      where user_id = new.user_id
        and (played_at at time zone 'Europe/Paris')::date = (new.played_at at time zone 'Europe/Paris')::date;
    new.points := least(new.points, greatest(0, MAX_POINTS_DAY - day_total));
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_user_sessions on public.user_sessions;
create trigger trg_guard_user_sessions before insert or update on public.user_sessions
  for each row execute function public.guard_user_sessions();

-- ============ 3) Le joueur ne peut pas supprimer ses parties ni sa progression ============
-- (la suppression de compte passe par delete_my_account, qui n'est pas concernée)
revoke delete on public.user_sessions from anon, authenticated;
revoke delete on public.user_progress from anon, authenticated;

-- ============ 4) Tailles bornées (n'affecte pas les lignes existantes) ============
do $$ begin
  begin
    alter table public.user_sessions add constraint user_sessions_misses_size
      check (jsonb_typeof(misses) = 'array' and jsonb_array_length(misses) <= 100 and pg_column_size(misses) <= 65536) not valid;
  exception when duplicate_object then null;
           when others then raise notice 'Contrainte misses non créée : %', sqlerrm; end;
  begin
    alter table public.user_settings add constraint user_settings_size
      check (pg_column_size(settings) <= 8388608) not valid;
  exception when duplicate_object then null;
           when others then raise notice 'Contrainte settings non créée : %', sqlerrm; end;
end $$;

-- ============ 5) Signalements : 20 par jour et par joueur ============
create or replace function public.limit_profile_reports() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.profile_reports
        where reporter_id = new.reporter_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'Trop de signalements aujourd’hui.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.limit_profile_reports() from public, anon, authenticated;

drop trigger if exists trg_limit_profile_reports on public.profile_reports;
create trigger trg_limit_profile_reports before insert on public.profile_reports
  for each row execute function public.limit_profile_reports();

notify pgrst, 'reload schema';

-- ============ Vérification (à lancer séparément, lecture seule) ============
-- select trigger_name, event_object_table from information_schema.triggers
--   where trigger_schema='public' and trigger_name like 'trg_%' order by 2,1;
-- select column_name from information_schema.columns
--   where table_name='user_progress' and column_name in ('xp_day','xp_day_gain');
