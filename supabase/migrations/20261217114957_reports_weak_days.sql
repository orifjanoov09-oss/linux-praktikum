-- "Mistake in this task" reports. Nobody gets table rights: rows arrive only through report_task,
-- and the owner reads them in the Supabase dashboard.
create table public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null check (length(task_id) between 1 and 80),
  lang text not null check (lang in ('ru', 'uz')),
  commands text not null default '' check (length(commands) <= 1000),
  comment text not null default '' check (length(comment) <= 1000),
  created_at timestamptz not null default now()
);
create index reports_user_time on public.reports (user_id, created_at);
alter table public.reports enable row level security;
revoke all on table public.reports from anon, authenticated;

create or replace function public.report_task(p_task text, p_lang text, p_commands text, p_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  -- one report at a time per user, so parallel calls cannot slip past the daily limit
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if (select count(*) from public.reports where user_id = uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'report limit reached' using errcode = '54000';
  end if;
  insert into public.reports (user_id, task_id, lang, commands, comment)
  values (uid, left(p_task, 80), p_lang, left(coalesce(p_commands, ''), 1000), left(coalesce(p_comment, ''), 1000));
end;
$$;
revoke all on function public.report_task(text, text, text, text) from public, anon;
grant execute on function public.report_task(text, text, text, text) to authenticated;

-- Weak spots (commands the learner stumbles on) and the days of the daily-task streak.
alter table public.progress
  add column weak jsonb not null default '{}'::jsonb,
  add column days integer[] not null default '{}',
  add constraint progress_weak_cap check (jsonb_typeof(weak) = 'object' and pg_column_size(weak) <= 65536),
  add constraint progress_days_cap check (cardinality(days) <= 90);

-- The new arguments have defaults, so tabs still running the old app keep working.
-- The old signature has to go: two overloads would make the call ambiguous.
drop function public.merge_progress(text[], text[], jsonb);
create function public.merge_progress(p_solved text[], p_exams text[], p_rev jsonb, p_weak jsonb default '{}'::jsonb, p_days integer[] default '{}')
returns public.progress
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.progress;
  merged_rev jsonb;
  merged_weak jsonb;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if coalesce(array_length(p_solved, 1), 0) > 3000
     or coalesce(array_length(p_exams, 1), 0) > 50
     or coalesce(array_length(p_days, 1), 0) > 1000
     or (p_rev is not null and jsonb_typeof(p_rev) <> 'object')
     or (p_weak is not null and jsonb_typeof(p_weak) <> 'object')
     or (select count(*) from jsonb_object_keys(coalesce(p_rev, '{}'::jsonb))) > 1000
     or (select count(*) from jsonb_object_keys(coalesce(p_weak, '{}'::jsonb))) > 300 then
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
      select key, jsonb_build_object('s', value->'s', 'd', value->'d', 'u', value->'u')
      from jsonb_each(coalesce(p_rev, '{}'::jsonb))
      where jsonb_typeof(value) = 'object' and length(key) < 80
        and jsonb_typeof(value->'u') = 'number' and jsonb_typeof(value->'s') = 'number' and jsonb_typeof(value->'d') = 'number'
        and abs((value->>'u')::numeric) < 1e15
    ) all_rev
    order by k, (v->>'u')::numeric desc
  ) newest;

  -- the newer entry wins per command: adding the counts would double them on every sync
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into merged_weak
  from (
    select distinct on (k) k, v
    from (
      select key as k, value as v from jsonb_each(cur.weak)
      union all
      select key, jsonb_build_object('n', value->'n', 'u', value->'u', 't', left(value->>'t', 80))
      from jsonb_each(coalesce(p_weak, '{}'::jsonb))
      where jsonb_typeof(value) = 'object' and length(key) < 40
        and jsonb_typeof(value->'n') = 'number' and jsonb_typeof(value->'u') = 'number' and jsonb_typeof(value->'t') = 'string'
        and abs((value->>'u')::numeric) < 1e15
    ) all_weak
    order by k, (v->>'u')::numeric desc
  ) newest;

  if (select count(*) from jsonb_object_keys(merged_rev)) > 1000 then
    raise exception 'too many review entries' using errcode = '22023';
  end if;

  update public.progress set
    solved = array(select distinct x from unnest(cur.solved || coalesce(p_solved, '{}')) x where length(x) < 80),
    exams = array(select distinct x from unnest(cur.exams || coalesce(p_exams, '{}')) x where length(x) < 80),
    rev = merged_rev,
    weak = merged_weak,
    days = array(select distinct x from unnest(cur.days || coalesce(p_days, '{}')) x where x is not null order by x desc limit 90),
    updated_at = now()
  where user_id = uid
  returning * into cur;

  return cur;
end;
$$;
revoke all on function public.merge_progress(text[], text[], jsonb, jsonb, integer[]) from public, anon;
grant execute on function public.merge_progress(text[], text[], jsonb, jsonb, integer[]) to authenticated;
