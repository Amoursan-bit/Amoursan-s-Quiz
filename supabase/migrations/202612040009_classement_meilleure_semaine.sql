-- Classement « Meilleure semaine » : pour chaque joueur, la semaine (lundi→dimanche, heure de Paris)
-- où il a marqué le plus de points. Remplace l'ancien onglet « Depuis le début » (total cumulé).
-- À exécuter une fois dans Supabase > SQL Editor.
create or replace function public.get_leaderboard_best_week(p_limit int default 50)
returns table (user_id uuid, pseudo text, avatar text, xp bigint, points bigint, rank bigint)
language sql stable security definer set search_path = public
as $$
  with weekly as (
    select s.user_id,
           date_trunc('week', s.played_at at time zone 'Europe/Paris') as wk,
           sum(s.points)::bigint as pts
    from public.user_sessions s
    group by 1, 2
  ),
  best as (
    select user_id, max(pts) as pts from weekly group by user_id
  )
  select p.id, p.username, p.avatar, coalesce(up.xp, 0)::bigint, b.pts,
         rank() over (order by b.pts desc)::bigint
  from best b
  join public.profiles p on p.id = b.user_id
  left join public.user_progress up on up.user_id = b.user_id
  where p.show_in_leaderboard is not false and b.pts > 0
  order by b.pts desc, p.username
  limit greatest(1, least(coalesce(p_limit, 50), 100));
$$;
revoke all on function public.get_leaderboard_best_week(int) from public;
grant execute on function public.get_leaderboard_best_week(int) to anon, authenticated;
