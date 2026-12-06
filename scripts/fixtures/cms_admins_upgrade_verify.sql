-- Run after the CMS-admins SQL Editor bundle on an eleven-migration database.
do $verify$
begin
 if (select array_agg(version::text order by version) from supabase_migrations.schema_migrations) is distinct from array['20261029000100','20261029000200','20261030000100','20261101000100','20261101000200','20261103000100','20261111000100','20261114000100','20261115000100','20261121000100','20261128000100','20261206000100']::text[] then raise exception 'migration history not recorded';end if;
 if not (select relrowsecurity and relforcerowsecurity from pg_catalog.pg_class where oid='pickleup_private.content_admins'::regclass) then raise exception 'content_admins RLS not forced';end if;
 if has_table_privilege('authenticated','pickleup_private.content_admins','SELECT') or has_table_privilege('anon','pickleup_private.content_admins','SELECT') then raise exception 'content_admins readable by clients';end if;
 if not (select p.prosecdef and p.proowner='pickleup_api'::regrole and p.proconfig @> array['search_path=""'] from pg_catalog.pg_proc p where p.oid='public.cms_access(integer)'::regprocedure) then raise exception 'cms_access not a narrow-owner definer';end if;
 if not has_function_privilege('authenticated','public.cms_access(integer)','EXECUTE') or has_function_privilege('anon','public.cms_access(integer)','EXECUTE') then raise exception 'cms_access grants wrong';end if;
 if exists(select 1 from pickleup_private.content_admins) then raise exception 'the bundle must not add any admin';end if;
end $verify$;
select 'VERIFIED' as status;
