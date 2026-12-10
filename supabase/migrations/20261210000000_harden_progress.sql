-- Least privilege: guests get nothing; signed-in users only read, insert and update their own row
-- (row level security still decides which row). Nobody needs DELETE, TRUNCATE, REFERENCES or TRIGGER.
revoke all on table public.progress from anon;
revoke delete, truncate, references, trigger on table public.progress from authenticated;
revoke all on function public.merge_progress(text[], text[], jsonb) from public, anon;
grant execute on function public.merge_progress(text[], text[], jsonb) to authenticated;

-- Hard caps on the row itself. They also hold for direct PATCH requests to /rest/v1/progress,
-- not only for merge_progress, so one account cannot fill the database.
-- The course has about 1100 tasks, 4 exams and 122 topics; the caps leave ample room.
alter table public.progress
  add constraint progress_solved_cap check (cardinality(solved) <= 3000 and pg_column_size(solved) <= 262144),
  add constraint progress_exams_cap check (cardinality(exams) <= 50 and pg_column_size(exams) <= 8192),
  add constraint progress_rev_cap check (jsonb_typeof(rev) = 'object' and pg_column_size(rev) <= 262144);

-- Same merge as before, plus: review entries are rebuilt from their three numeric fields
-- (extra keys are dropped), and the merged result is checked against the caps.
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
  if coalesce(array_length(p_solved, 1), 0) > 3000
     or coalesce(array_length(p_exams, 1), 0) > 50
     or (p_rev is not null and jsonb_typeof(p_rev) <> 'object')
     or (select count(*) from jsonb_object_keys(coalesce(p_rev, '{}'::jsonb))) > 1000 then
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

  if (select count(*) from jsonb_object_keys(merged_rev)) > 1000 then
    raise exception 'too many review entries' using errcode = '22023';
  end if;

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
