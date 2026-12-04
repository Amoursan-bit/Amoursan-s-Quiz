-- 202612040005 — Durcissement de la publication de listes (additif, rejouable).
-- À lancer APRÈS 0003 et 0004. Ne modifie aucune fonction existante : il ajoute seulement des garde-fous.
-- Les contraintes sont créées NOT VALID : elles s'appliquent aux nouvelles lignes sans casser l'existant.

-- 1) Limites de taille sur les listes publiques.
do $$
begin
  begin
    alter table public.public_games add constraint public_games_title_len
      check (char_length(title) between 1 and 120) not valid;
  exception when duplicate_object then null; end;
  begin
    alter table public.public_games add constraint public_games_description_len
      check (description is null or char_length(description) <= 500) not valid;
  exception when duplicate_object then null; end;
  begin
    alter table public.public_games add constraint public_games_count_range
      check (question_count between 1 and 2000) not valid;
  exception when duplicate_object then null; end;
  begin
    alter table public.public_game_questions add constraint public_game_questions_question_len
      check (char_length(question) between 1 and 1000) not valid;
  exception when duplicate_object then null; end;
  begin
    alter table public.public_game_questions add constraint public_game_questions_answer_len
      check (char_length(answer) between 1 and 500) not valid;
  exception when duplicate_object then null; end;
end $$;

-- 2) Limite de fréquence : 10 publications maximum par auteur et par 24 h.
create or replace function public.limit_public_games_rate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.public_games
        where author_id = new.author_id
          and published_at > now() - interval '24 hours') >= 10 then
    raise exception 'Trop de publications aujourd’hui. Réessaie demain.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists trg_limit_public_games_rate on public.public_games;
create trigger trg_limit_public_games_rate
  before insert on public.public_games
  for each row execute function public.limit_public_games_rate();

-- 3) Les fonctions de trigger ne doivent pas être appelables directement par les clients.
revoke all on function public.limit_public_games_rate() from public, anon, authenticated;
