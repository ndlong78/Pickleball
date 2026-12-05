-- Capacity of the Supabase Free plan, aggregates only (plan G6, docs/ACCOUNT_OPERATIONS.md §5).
-- Read-only. Safe in the SQL Editor of production. No email, id or training content is returned.
-- Output: metric|value|limit (limit empty when there is no plan limit). Sizes in MB.
select metric, value, coalesce("limit", '') as "limit" from (
  select 1 as o, 'db_size_mb' as metric, round(pg_database_size(current_database())/1048576.0, 1)::text as value, '500' as "limit"
  union all select 2, 'auth_users', count(*)::text, null from auth.users
  union all select 3, 'mau_30d', count(*)::text, '50000' from auth.users where last_sign_in_at > now() - interval '30 days'
  union all select 4, 'sync_changes_rows', count(*)::text, null from pickleup_private.sync_changes
  union all select 5, 'sync_changes_max_per_user', coalesce(max(n), 0)::text, null from (select count(*) n from pickleup_private.sync_changes group by user_id) s
  union all select 6, 'video_rows', count(*)::text, null from public.video_analyses
  union all select 7, 'video_max_per_user', coalesce(max(n), 0)::text, '2000' from (select count(*) n from public.video_analyses group by user_id) v
  union all select 8, 'video_users_over_80pct', count(*)::text, null from (select 1 from public.video_analyses group by user_id having count(*) >= 1600) v
  union all
  select 10 + row_number() over (order by pg_total_relation_size(c.oid) desc), 'table_mb:' || n.nspname || '.' || c.relname,
    round(pg_total_relation_size(c.oid)/1048576.0, 2)::text, null
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where c.relkind = 'r' and n.nspname in ('public', 'pickleup_private', 'auth')
  order by 1 limit 13
) m order by o;
