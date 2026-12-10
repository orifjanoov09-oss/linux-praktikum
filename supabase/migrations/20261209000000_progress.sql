create table public.progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  solved text[] not null default '{}',
  exams text[] not null default '{}',
  rev jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "own progress: read" on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "own progress: insert" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own progress: update" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Merge instead of replace: a device with stale data can never erase progress made elsewhere.
-- For the review schedule the newer entry (field "u") wins per topic.
create or replace function public.merge_progress(p_solved text[], p_exams text[], p_rev jsonb)
returns public.progress
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.progress;
  merged_rev jsonb;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if coalesce(array_length(p_solved, 1), 0) > 5000 or coalesce(array_length(p_exams, 1), 0) > 200 then
    raise exception 'payload too large' using errcode = '22023';
  end if;

  insert into public.progress (user_id) values (uid) on conflict (user_id) do nothing;
  select * into cur from public.progress where user_id = uid for update;

  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into merged_rev
  from (
    select distinct on (k) k, v
    from (
      select key as k, value as v from jsonb_each(cur.rev)
      union all
      select key, value from jsonb_each(coalesce(p_rev, '{}'::jsonb))
      where jsonb_typeof(value) = 'object' and length(key) < 80
        and jsonb_typeof(value->'u') = 'number' and jsonb_typeof(value->'s') = 'number' and jsonb_typeof(value->'d') = 'number'
    ) all_rev
    order by k, (v->>'u')::bigint desc
  ) newest;

  update public.progress set
    solved = array(select distinct x from unnest(cur.solved || coalesce(p_solved, '{}')) x where length(x) < 80),
    exams = array(select distinct x from unnest(cur.exams || coalesce(p_exams, '{}')) x where length(x) < 80),
    rev = merged_rev,
    updated_at = now()
  where user_id = uid
  returning * into cur;

  return cur;
end;
$$;

revoke execute on function public.merge_progress(text[], text[], jsonb) from public, anon;
grant execute on function public.merge_progress(text[], text[], jsonb) to authenticated;
