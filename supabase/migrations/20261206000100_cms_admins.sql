begin;
-- CMS access (ADR-0014): which accounts may open the content editor at /cms/.
-- The editor never writes content to the server: lessons are published only by a GitHub pull request that the owner
-- merges (CODEOWNERS). This table answers one question, "is the caller a content admin?", and nothing else.
-- Rows are added by the owner in the SQL Editor (docs/CMS_GUIDE.md); no RPC can add, change or list admins.
create table pickleup_private.content_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 added_at timestamptz not null default statement_timestamp(),
 note text check (note is null or length(note) <= 200)
);
alter table pickleup_private.content_admins enable row level security;
alter table pickleup_private.content_admins force row level security;
revoke all on pickleup_private.content_admins from public, anon, authenticated;
grant select on pickleup_private.content_admins to pickleup_api;
-- The RPC owner sees only the caller's own row, so even a bug in the RPC cannot reveal who the other admins are.
create policy read_own on pickleup_private.content_admins for select to pickleup_api using (user_id=(select auth.uid()) and (select auth.uid()) is not null);

create function pickleup_private.cms_access(p_protocol_version integer default 1)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid:=pickleup_private.caller_uid();
begin
 if uid is null then return jsonb_build_object('status','auth_required'); end if;
 if p_protocol_version is distinct from 1 then return jsonb_build_object('status','upgrade_required'); end if;
 return jsonb_build_object('status','ok','admin',exists(select 1 from pickleup_private.content_admins a where a.user_id=uid));
end $$;

-- Narrow owner, same pattern as the video and event writers.
grant create on schema public,pickleup_private to pickleup_api;
do $$ begin execute format('grant pickleup_api to %I with inherit false, set true',current_user);end $$;
alter function pickleup_private.cms_access(integer) owner to pickleup_api;
set role pickleup_api;
revoke all on function pickleup_private.cms_access(integer) from public,anon,authenticated;
grant execute on function pickleup_private.cms_access(integer) to authenticated;
alter function pickleup_private.cms_access(integer) set schema public;
reset role;
do $$ begin execute format('grant pickleup_api to %I with inherit false, set false',current_user);end $$;
revoke create on schema public,pickleup_private from pickleup_api;
notify pgrst,'reload schema';
commit;
