-- Play of the Game: a side challenge that runs next to every mode.
-- One row per POTG. A player's count on a hero is the number of rows; removing one deletes the newest row.
-- mode/variant say where it was logged (hunt, wheel, ladder, bingo + own/shared, or potg for the POTG page).
-- Additive and safe to run before the site update ships.

create table if not exists public.potg (
  id bigint generated always as identity primary key,
  player text not null check (player in ('lukas', 'philipp', 'daniel')),
  hero text not null,
  mode text,
  variant text,
  created_at timestamptz not null default now()
);
create index if not exists potg_player_hero_idx on public.potg (player, hero, created_at desc);

alter table public.potg enable row level security;
drop policy if exists "anyone can read" on public.potg;
create policy "anyone can read" on public.potg for select using (true);
drop policy if exists "anyone can add" on public.potg;
create policy "anyone can add" on public.potg for insert with check (true);
drop policy if exists "anyone can delete" on public.potg;
create policy "anyone can delete" on public.potg for delete using (true);

grant select, insert, delete on public.potg to anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'potg') then
    alter publication supabase_realtime add table public.potg;
  end if;
end $$;
