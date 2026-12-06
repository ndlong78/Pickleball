const {test,expect}=require('@playwright/test'),virtual=require('./helpers/virtual-origin.cjs');
test.use({serviceWorkers:'block',trace:'off',screenshot:'off',video:'off'});
// ADR-0014: only content admins open /cms/. The server's answer (cms_access) is mocked here; the real RPC is covered by
// supabase/tests/011_cms_admins.test.sql and scripts/test_cms.py. Never the real Supabase project (DATA-03).
const MAIN='https://pickleup-staging.home-309.workers.dev',PAGES='https://ndlong78.github.io';
const OWNER='11111111-1111-4111-8111-111111111111';
async function setup(context,{answer,status='authenticated',origin=MAIN,auth=true,realConfig=false}){
 await virtual.serve(context,origin);
 const calls=[],fetched=[];
 context.on('request',r=>{if(/curriculum\.js\?cms=/.test(r.url()))fetched.push(r.url())});
 if(!realConfig)await context.route('**/modules/auth-config.js*',r=>r.fulfill({contentType:'text/javascript',body:auth?'window.PICKLEUP_AUTH_CONFIG={enabled:true,allowSignup:true,url:"https://rfeoeagklmaqmkcdhprb.supabase.co",publishableKey:"sb_publishable_synthetic"}':'window.PICKLEUP_AUTH_CONFIG={enabled:false}'}));
 await context.route('https://rfeoeagklmaqmkcdhprb.supabase.co/**',r=>r.abort());
 await context.exposeBinding('CMS_RPC',(_,{owner,method,args})=>{calls.push([owner,method,args]);return typeof answer==='function'?answer(owner):answer});
 await context.route('**/modules/auth-adapter.js*',r=>r.fulfill({contentType:'text/javascript',body:`(()=>{
  const listeners=new Set();let state={status:'${status}',user:'${status}'==='authenticated'?{id:'${OWNER}',email:'fixture@example.invalid'}:null,error:null};
  const auth={ready:Promise.resolve(),subscribe(fn){listeners.add(fn);fn(state);return ()=>listeners.delete(fn)},cmsRpc:(owner,method,args)=>CMS_RPC({owner,method,args})};
  window.TEST_SIGN_OUT=()=>{state={status:'guest',user:null,error:null};listeners.forEach(fn=>fn(state))};
  window.PickleUpAuth={getShared:async()=>auth};
 })();`}));
 return {calls,fetched};
}
const gate='#cmsGate',main='main';

// V5.46.1: the deployed auth-config/auth-origin must enable accounts on /cms/ itself (V5.46.0 locked every admin out
// because only the app shell paths were allowed). Only the adapter is mocked here.
test('the real deployed Auth config is enabled on /cms/ and an admin gets in',async({page,context})=>{
 const s=await setup(context,{answer:{status:'ok',admin:true},realConfig:true});
 await page.goto(MAIN+'/cms/');
 await expect(page.locator('#status')).toContainText('Đã tải');
 await expect(page.locator(main)).toBeVisible();await expect(page.locator(gate)).toBeHidden();
 expect(await page.evaluate(()=>window.PICKLEUP_AUTH_CONFIG.enabled)).toBe(true);
 expect(s.calls).toEqual([[OWNER,'cms_access',{p_protocol_version:1}]]);
});

for(const width of [390,1440])test('an admin opens the editor after the server says so '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 const s=await setup(context,{answer:{status:'ok',admin:true}});
 await page.goto(MAIN+'/cms/');
 await expect(page.locator('#status')).toContainText('Đã tải');
 await expect(page.locator(main)).toBeVisible();await expect(page.locator(gate)).toBeHidden();
 expect(s.calls).toEqual([[OWNER,'cms_access',{p_protocol_version:1}]]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 // Signing out in another tab locks the editor again.
 await page.evaluate(()=>TEST_SIGN_OUT());
 await expect(page.locator(main)).toBeHidden();
 await expect(page.locator(gate)).toContainText('Tài khoản đã đổi hoặc đăng xuất');
});

const LOCKED=[
 ['a signed-in non-admin',{answer:{status:'ok',admin:false}},'không phải quản trị viên nội dung',true],
 ['a signed-out visitor',{status:'guest',answer:{status:'ok',admin:true}},'Cần đăng nhập bằng tài khoản quản trị viên',true],
 ['an expired session',{answer:{status:'auth_required'}},'Cần đăng nhập',true],
 ['a server without the admin table yet',{answer:{status:'invalid'}},'Máy chủ chưa bật quyền quản trị CMS',false],
 ['no network',{answer:{status:'network_error'}},'mất mạng',false],
 ['an odd answer',{answer:{status:'ok',admin:'yes'}},'không phải quản trị viên',true],
 ['a host without accounts (GitHub Pages)',{origin:PAGES,auth:false,answer:{status:'ok',admin:true}},'không có tài khoản nên không mở CMS',false]
];
for(const [name,options,message,signIn] of LOCKED)test('the editor stays locked for '+name,async({page,context})=>{
 const s=await setup(context,options);
 await page.goto((options.origin===PAGES?PAGES+'/Pickleball':MAIN)+'/cms/');
 await expect(page.locator(gate)).toContainText(message);
 await expect(page.locator(gate+' h2')).toHaveText('Chỉ quản trị viên');
 await expect(page.locator(main)).toBeHidden();
 await expect(page.locator(gate+' [data-gate-link]')).toBeVisible({visible:signIn});
 // Nothing of the editor is loaded: no lesson list, no content request.
 await expect(page.locator('#lessonList button')).toHaveCount(0);
 expect(s.fetched).toEqual([]);
 if(options.status==='guest'||options.auth===false)expect(s.calls).toEqual([]);
});

// V5.46.2: with the app service worker installed (any returning user), /cms/ must pass the same-origin maintenance gate
// that runs before the real Auth SDK starts. V5.46.1 had no PICKLEUP_BUILD on /cms/, so the worker answered for another
// cache name, Auth never started and every admin saw "Không kiểm tra được quyền lúc này".
test.describe('with the app service worker',()=>{
 test.use({serviceWorkers:'allow'});
 test('/cms/ passes the worker maintenance gate that precedes real sign-in',async({page})=>{
  await page.goto('/Pickleball/');
  await expect.poll(()=>page.evaluate(async()=>{await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller})).toBe(true);
  const build=await page.evaluate(()=>window.PICKLEUP_BUILD);
  await page.goto('/Pickleball/cms/');
  expect(await page.evaluate(()=>window.PICKLEUP_BUILD)).toBe(build);
  expect(await page.evaluate(async()=>{try{await window.PickleUpCacheMaintenanceHost.authGate();return 'ok'}catch(e){return e.code||String(e)}})).toBe('ok');
 });
});
