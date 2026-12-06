begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_temp;
select extensions.no_plan();
insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111111111','cms-a@example.invalid'),
 ('22222222-2222-4222-8222-222222222222','cms-b@example.invalid');
create function pg_temp.as_user(uid text) returns void language plpgsql as $$ begin
 perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
end $$;
grant execute on function pg_temp.as_user(text) to authenticated, anon;

-- Shape and grants: clients can neither read nor write the admin list; only the narrow RPC answers.
select extensions.ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='pickleup_private.content_admins'::regclass),'RLS enabled and forced');
select extensions.ok(not has_table_privilege('authenticated','pickleup_private.content_admins','SELECT') and not has_table_privilege('authenticated','pickleup_private.content_admins','INSERT') and not has_table_privilege('authenticated','pickleup_private.content_admins','UPDATE') and not has_table_privilege('authenticated','pickleup_private.content_admins','DELETE'),'authenticated has no table access');
select extensions.ok(not has_table_privilege('anon','pickleup_private.content_admins','SELECT'),'anon has no table access');
select extensions.ok(not has_table_privilege('pickleup_api','pickleup_private.content_admins','INSERT') and not has_table_privilege('pickleup_api','pickleup_private.content_admins','UPDATE') and not has_table_privilege('pickleup_api','pickleup_private.content_admins','DELETE'),'RPC owner can only read');
select extensions.ok((select p.prosecdef and p.proowner='pickleup_api'::regrole and p.proconfig @> array['search_path=""'] from pg_proc p where p.oid='public.cms_access(integer)'::regprocedure),'cms_access is a narrow-owner definer with empty search path');
select extensions.ok(has_function_privilege('authenticated','public.cms_access(integer)','EXECUTE') and not has_function_privilege('anon','public.cms_access(integer)','EXECUTE'),'authenticated may call, anon may not');
select extensions.ok((select confdeltype='c' from pg_constraint where conrelid='pickleup_private.content_admins'::regclass and contype='f' and confrelid='auth.users'::regclass),'admin row goes with the account');
select extensions.ok(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname ~ '(grant|add|set|list|remove).*admin'),'no RPC manages admins');

-- Nobody is an admin until the owner adds a row.
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select extensions.is(public.cms_access()->>'status','ok','A gets an answer');
select extensions.is(public.cms_access()->'admin','false'::jsonb,'A is not an admin yet');
select extensions.is(public.cms_access(2)->>'status','upgrade_required','unknown protocol refused');
select extensions.throws_ok($$select * from pickleup_private.content_admins$$,'42501',null,'A cannot read the table');
select extensions.throws_ok($$insert into pickleup_private.content_admins(user_id) values('11111111-1111-4111-8111-111111111111')$$,'42501',null,'A cannot make itself admin');
reset role;
insert into pickleup_private.content_admins(user_id,note) values('11111111-1111-4111-8111-111111111111','owner');
set local role authenticated;
select pg_temp.as_user('11111111-1111-4111-8111-111111111111');
select extensions.is(public.cms_access()->'admin','true'::jsonb,'A is an admin after the owner adds it');
select extensions.is(public.cms_access()?'admins',false,'the answer never lists other admins');
select pg_temp.as_user('22222222-2222-4222-8222-222222222222');
select extensions.is(public.cms_access()->'admin','false'::jsonb,'B is not');
select set_config('request.jwt.claims','{"role":"authenticated"}',true);
select extensions.is(public.cms_access()->>'status','auth_required','no identity, no answer');
reset role;
set local role anon;
select extensions.throws_ok($$select public.cms_access()$$,'42501',null,'anon cannot call');
reset role;
delete from auth.users where id='11111111-1111-4111-8111-111111111111';
select extensions.is((select count(*)::int from pickleup_private.content_admins),0,'deleting the account removes its admin row');

select * from extensions.finish();
rollback;
