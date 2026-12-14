create table if not exists public.planner_records (
  id bigint primary key,
  rev bigint not null check (rev >= 0),
  item jsonb check (item is null or jsonb_typeof(item) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.planner_records enable row level security;
revoke all on table public.planner_records from public, anon, authenticated;
grant select on table public.planner_records to anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'planner_records'
      and policyname = 'planner_records_public_read'
  ) then
    execute 'create policy planner_records_public_read
      on public.planner_records
      for select to anon, authenticated
      using (true)';
  end if;
end
$$;

create or replace function public.merge_planner_records(p_records jsonb)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if p_records is null
    or jsonb_typeof(p_records) is distinct from 'array' then
    raise exception 'Planner payload must be an array';
  end if;

  if jsonb_array_length(p_records) > 10000 then
    raise exception 'Planner payload must be an array of at most 10000 records';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_records)
      as incoming(id bigint, rev bigint, item jsonb)
    where incoming.id is null
      or incoming.rev is null
      or incoming.rev < 0
      or (
        incoming.item is not null
        and (
          jsonb_typeof(incoming.item) is distinct from 'object'
          or case
            when jsonb_typeof(incoming.item->'id') = 'number'
              then (incoming.item->>'id')::numeric is distinct from incoming.id::numeric
            else true
          end
          or jsonb_typeof(incoming.item->'title') is distinct from 'string'
          or jsonb_typeof(incoming.item->'details') is distinct from 'string'
          or jsonb_typeof(incoming.item->'time') is distinct from 'string'
          or jsonb_typeof(incoming.item->'day') is distinct from 'string'
          or jsonb_typeof(incoming.item->'kind') is distinct from 'string'
          or jsonb_typeof(incoming.item->'area') is distinct from 'string'
          or jsonb_typeof(incoming.item->'done') is distinct from 'boolean'
        )
      )
  ) then
    raise exception 'Planner records have an invalid shape';
  end if;

  insert into public.planner_records (id, rev, item)
  select incoming.id, incoming.rev, incoming.item
  from jsonb_to_recordset(coalesce(p_records, '[]'::jsonb))
    as incoming(id bigint, rev bigint, item jsonb)
  on conflict (id) do update
  set rev = excluded.rev,
      item = excluded.item,
      updated_at = now()
  where excluded.rev > planner_records.rev
     or (
       excluded.rev = planner_records.rev
       and coalesce(excluded.item::text, 'null') >
           coalesce(planner_records.item::text, 'null')
     );
end;
$$;

revoke all on function public.merge_planner_records(jsonb) from public, anon, authenticated;
grant execute on function public.merge_planner_records(jsonb) to anon, authenticated;
