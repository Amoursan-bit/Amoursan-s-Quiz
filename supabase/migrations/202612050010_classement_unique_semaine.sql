-- 202612050010 : un seul classement (la semaine en cours) + « meilleure semaine » en badge de profil.
-- Les deux lisent la MÊME source (user_sessions.points) et la MÊME définition de la semaine
-- (lundi→dimanche, heure de Paris), donc ils ne peuvent plus se contredire.
-- À exécuter une fois dans Supabase > SQL Editor. Rejouable.

drop function if exists public.get_leaderboard(text, int);
drop function if exists public.get_leaderboard_best_week(int);

-- Classement de la semaine en cours. p_period est gardé pour ne pas casser l'appli, il est ignoré.
create or replace function public.get_leaderboard(p_period text default 'week', p_limit int default 50)
returns table (user_id uuid, pseudo text, avatar text, xp bigint, points bigint, rank bigint)
language sql stable security definer set search_path = public
as $$
  with cur as (
    select s.user_id, sum(s.points)::bigint as pts
    from public.user_sessions s
    where date_trunc('week', s.played_at at time zone 'Europe/Paris')
        = date_trunc('week', now() at time zone 'Europe/Paris')
    group by s.user_id
  )
  select p.id, p.username, p.avatar, coalesce(up.xp, 0)::bigint, c.pts,
         rank() over (order by c.pts desc)::bigint
  from cur c
  join public.profiles p on p.id = c.user_id
  left join public.user_progress up on up.user_id = c.user_id
  where p.show_in_leaderboard is not false and c.pts > 0
  order by c.pts desc, p.username
  limit greatest(1, least(coalesce(p_limit, 50), 100));
$$;
revoke all on function public.get_leaderboard(text, int) from public;
grant execute on function public.get_leaderboard(text, int) to anon, authenticated;

-- Badge « Meilleure semaine » : meilleure semaine TERMINÉE du joueur connecté (la semaine en cours est exclue).
-- Il ne peut donc changer que le lundi, quand une nouvelle semaine se termine. Renvoie 0 ligne s'il n'y en a pas encore.
drop function if exists public.get_my_best_week();
create or replace function public.get_my_best_week()
returns table (points bigint, week_start date)
language sql stable security definer set search_path = public
as $$
  select w.pts, w.wk::date
  from (
    select sum(s.points)::bigint as pts,
           date_trunc('week', s.played_at at time zone 'Europe/Paris') as wk
    from public.user_sessions s
    where s.user_id = auth.uid()
    group by 2
  ) w
  where w.wk < date_trunc('week', now() at time zone 'Europe/Paris') and w.pts > 0
  order by w.pts desc, w.wk desc
  limit 1;
$$;
revoke all on function public.get_my_best_week() from public, anon;
grant execute on function public.get_my_best_week() to authenticated;
