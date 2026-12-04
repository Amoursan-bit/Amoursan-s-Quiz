-- Amoursan's Quiz : limites anti-triche côté serveur + contrôle des pseudos + signalement de pseudo
-- À lancer APRÈS 202612040003_fix_profiles_droits.sql. Supabase > SQL Editor > New query > RUN.
-- Relançable sans danger. Les réglages chiffrés sont en haut de chaque fonction.
--
-- Principe : le navigateur envoie ses points, donc on ne peut pas lui faire confiance. Ces déclencheurs
-- bornent ce qu'un compte peut gagner. Ils n'empêchent pas une triche lente, ils rendent seulement
-- impossible de s'envoyer des millions de points d'un coup. Le SQL Editor et le service_role ne sont pas limités.

-- ============ 1) Niveau calculé par le serveur (même formule que l'appli : passer du niveau L au suivant coûte 200 + 100×L) ============
create or replace function public.xp_level(p_xp bigint) returns int
language plpgsql immutable as $$
declare lvl int := 0; left_xp bigint := greatest(coalesce(p_xp, 0), 0); need int := 200;
begin
  while left_xp >= need loop
    left_xp := left_xp - need; lvl := lvl + 1; need := 200 + 100 * lvl;
  end loop;
  return lvl + 1;   -- l'appli enregistre levelInfo(xp).L + 1
end $$;

-- ============ 2) Points totaux (user_progress) : seau à jetons ============
alter table public.user_progress
  add column if not exists xp_credit double precision,
  add column if not exists xp_credit_at timestamptz;

create or replace function public.guard_user_progress() returns trigger
language plpgsql as $$
declare
  MAX_CREDIT   constant double precision := 6000;   -- réserve maximale de points gagnables d'un coup (parties jouées hors ligne)
  RATE_PER_MIN constant double precision := 150;    -- points gagnables par minute de temps réel
  MAX_FIRST    constant bigint := 150000;           -- plafond du premier envoi (historique local déjà accumulé)
  o record; credit double precision; gain bigint;
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  new.xp := greatest(0, coalesce(new.xp, 0));
  select xp, xp_credit, xp_credit_at into o from public.user_progress where user_id = new.user_id;
  if not found then
    new.xp := least(new.xp, MAX_FIRST);
    new.xp_credit := MAX_CREDIT; new.xp_credit_at := now();
  else
    credit := least(MAX_CREDIT, coalesce(o.xp_credit, MAX_CREDIT)
              + greatest(0, extract(epoch from (now() - coalesce(o.xp_credit_at, now()))) / 60) * RATE_PER_MIN);
    gain := greatest(0, new.xp - o.xp);
    if gain > floor(credit) then gain := floor(credit); end if;
    new.xp := o.xp + gain;            -- jamais de baisse, jamais plus que le crédit disponible
    new.xp_credit := credit - gain; new.xp_credit_at := now();
  end if;
  new.level := public.xp_level(new.xp);
  new.best_streak := greatest(0, least(coalesce(new.best_streak, 0), 500));
  return new;
end $$;

drop trigger if exists trg_guard_user_progress on public.user_progress;
create trigger trg_guard_user_progress before insert or update on public.user_progress
  for each row execute function public.guard_user_progress();

-- ============ 3) Parties (user_sessions) : plafonds par partie et par jour ============
create or replace function public.guard_user_sessions() returns trigger
language plpgsql as $$
declare
  MAX_POINTS_SESSION constant int := 2500;    -- points maximum d'une partie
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
    -- partie déjà enregistrée (l'appli renvoie tout son historique à chaque synchro) : elle ne peut pas gagner de points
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

-- ============ 4) Pseudos : contrôle du format côté serveur (en plus de celui de l'appli) ============
alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format
  check (username ~ '^[A-Za-z0-9À-ÿ_. -]{3,20}$') not valid;   -- not valid : ne bloque pas les lignes existantes, s'applique aux nouvelles écritures

do $$ begin
  create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
exception when others then
  raise notice 'Index d''unicité des pseudos non créé (doublons existants ?) : %', sqlerrm;
end $$;

-- ============ 5) Signalement de pseudo ============
create table if not exists public.profile_reports (
  id          bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  reason      text not null default 'pseudo' check (reason in ('pseudo','avatar','other')),
  created_at  timestamptz not null default now(),
  unique (reporter_id, reported_id)
);
alter table public.profile_reports enable row level security;   -- aucune politique : personne ne lit via l'API, tu consultes dans Table Editor
revoke all on public.profile_reports from anon, authenticated;

create or replace function public.report_profile(p_user_id uuid, p_reason text default 'pseudo')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if p_user_id is null or p_user_id = auth.uid() then raise exception 'Signalement invalide'; end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then raise exception 'Profil introuvable'; end if;
  insert into public.profile_reports (reporter_id, reported_id, reason)
    values (auth.uid(), p_user_id, case when p_reason in ('pseudo','avatar','other') then p_reason else 'other' end)
    on conflict (reporter_id, reported_id) do nothing;
end $$;
revoke all on function public.report_profile(uuid, text) from public, anon;
grant execute on function public.report_profile(uuid, text) to authenticated;

notify pgrst, 'reload schema';
