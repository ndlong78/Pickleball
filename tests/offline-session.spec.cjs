// B3 (docs/PLAN_NEXT.md, ADR-0010): on court with no network and an access token that has expired, the signed-in
// player keeps working on the device and nothing is lost or sent twice. Real Supabase JS SDK and the real adapter;
// GoTrue and the RPCs are a local model on a virtual main-host origin (never a real project, [DATA-03]).
const {test,expect}=require('@playwright/test'),{model}=require('./helpers/sync-model.cjs'),virtual=require('./helpers/virtual-origin.cjs');
test.use({serviceWorkers:'block',trace:'off',screenshot:'off',video:'off'});
const A='11111111-1111-4111-8111-111111111111',origin='https://pickleup-staging.home-309.workers.dev',PROJECT='https://rfeoeagklmaqmkcdhprb.supabase.co';
const user={id:A,email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-10-29T00:00:00Z'};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'};
const session=exp=>JSON.stringify({access_token:'fixture-access',refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600,expires_at:exp,user});
const now=()=>Math.floor(Date.now()/1000);

async function setup(context){
 const server=model({owner:A,domainRows:true,activityRows:true,planRows:true}),net={online:true,token:'ok'},log=[];
 await virtual.serve(context,origin);
 await context.route(PROJECT+'/**',async r=>{
  const req=r.request(),path=new URL(req.url()).pathname;
  log.push({online:net.online,method:req.method(),path,auth:req.headers()['authorization']||null});
  if(!net.online)return r.abort('internetdisconnected');
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(path.endsWith('/token')){
   if(net.token==='revoked')return r.fulfill({status:400,headers:cors,contentType:'application/json',body:JSON.stringify({code:'refresh_token_not_found',error:'invalid_grant',error_description:'Invalid Refresh Token: Refresh Token Not Found'})});
   return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({access_token:'fixture-access-2',refresh_token:'fixture-refresh-2',token_type:'bearer',expires_in:3600,expires_at:now()+3600,user})});
  }
  if(path.endsWith('/user'))return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(user)});
  if(path.includes('/rest/v1/rpc/'))return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(server.rpc(path.split('/').pop(),req.postDataJSON()))});
  return r.fulfill({status:404,headers:cors,body:'{}'});
 });
 await context.addInitScript(s=>{if(!localStorage.getItem('fixture-seeded')){localStorage.setItem('fixture-seeded','1');localStorage.setItem('pickleup_auth_v6',s);localStorage.setItem('pickleup_week_checkins_v48','{"legacy":"kept"}')}},session(now()+3600));
 return {server,net,log};
}
const view=page=>page.evaluate(()=>{const v=window.PICKLEUP_DATA?.getView?.()||window.PICKLEUP_DATA?.getState?.();return {mode:v?.mode,owner:v?.owner||null}});
const legacy=page=>page.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('pickleup_')&&k!=='pickleup_auth_v6').sort().map(k=>[k,localStorage.getItem(k)])));
const checkins=server=>[...server.rows.entries()].filter(([k])=>k.startsWith('practice_checkins:')).map(([,v])=>v);
const applied=log=>log.filter(x=>x.online&&x.path.endsWith('/apply_sync_operation')).length;
async function checkIn(page,minutes){await page.locator('#jTodayMinutes').fill(String(minutes));await page.locator('#jDone').click()}
async function goOffline(page,net,expiresAt){net.online=false;await page.evaluate(s=>localStorage.setItem('pickleup_auth_v6',s),session(expiresAt))}

test('expired token offline: the check-in is kept on the device at once and sent exactly once when the network returns',async({page,context})=>{
 test.setTimeout(60000);
 const {server,net,log}=await setup(context);
 await page.goto(origin+'/?page=journey');
 await expect.poll(()=>view(page)).toEqual({mode:'account',owner:A});
 // Check-in opens only after the first account read has confirmed the time zone; cut the network after that.
 await expect(page.locator('#jDone')).toBeEnabled();
 await checkIn(page,30);
 await expect.poll(()=>checkins(server).map(r=>r.minutes)).toEqual([30]);
 expect(checkins(server)[0].timezone_at_entry,'ADR-0011 default zone').toBe('Asia/Ho_Chi_Minh');
 const before=await legacy(page);

 // At the court: no network, and the last token refresh was more than an hour ago.
 await goOffline(page,net,now()-60);
 const started=Date.now();await page.reload();
 await expect.poll(()=>view(page),{timeout:5000}).toEqual({mode:'account',owner:A});
 expect(Date.now()-started).toBeLessThan(5000);
 await checkIn(page,40);
 await expect(page.locator('#jCheckStatus')).toContainText('chờ đồng bộ');
 await expect(page.locator('#jCheckStatus')).toContainText('Đã lưu 40 phút');
 await page.goto(origin+'/?page=settings');
 await expect(page.locator('#accountPanel [role=status]')).toContainText('đang ngoại tuyến');
 await page.goto(origin+'/?page=journey');
 await expect.poll(()=>view(page)).toEqual({mode:'account',owner:A});
 await page.waitForTimeout(2500);
 expect(log.filter(x=>!x.online&&x.path.includes('/rest/')),'no RPC is even attempted with the expired token').toHaveLength(0);
 expect(checkins(server).map(r=>r.minutes)).toEqual([30]);
 const sentBefore=applied(log);

 // Network back: the SDK refreshes the token and the queued check-in reaches the server once.
 net.online=true;await page.evaluate(()=>dispatchEvent(new Event('online')));
 await expect.poll(()=>checkins(server).map(r=>r.minutes),{timeout:20000}).toEqual([40]);
 await page.waitForTimeout(2500);
 expect(applied(log)-sentBefore,'sent exactly once').toBe(1);
 expect(log.filter(x=>x.online&&x.path.includes('/rest/')&&x.auth!=='Bearer fixture-access-2').filter(x=>log.indexOf(x)>log.findIndex(y=>y.path.endsWith('/token')&&y.online))).toHaveLength(0);
 expect(await legacy(page)).toBe(before);
 await page.goto(origin+'/?page=settings');
 await expect(page.locator('#accountPanel [role=status]')).toContainText('Đã đăng nhập');
 await expect(page.locator('#accountPanel [role=status]')).not.toContainText('ngoại tuyến');
});

test('expired token offline, then the refresh token is refused online: signed out, the pending change is not sent and not shown to a guest',async({page,context})=>{
 test.setTimeout(60000);
 const {server,net,log}=await setup(context);
 await page.goto(origin+'/?page=journey');
 await expect.poll(()=>view(page)).toEqual({mode:'account',owner:A});
 // Check-in opens only after the first account read has confirmed the time zone; cut the network after that.
 await expect(page.locator('#jDone')).toBeEnabled();
 await goOffline(page,net,now()-60);
 await page.reload();
 await expect.poll(()=>view(page),{timeout:5000}).toEqual({mode:'account',owner:A});
 await checkIn(page,25);
 await expect(page.locator('#jCheckStatus')).toContainText('chờ đồng bộ');
 net.token='revoked';net.online=true;await page.evaluate(()=>dispatchEvent(new Event('online')));
 await expect.poll(()=>view(page),{timeout:20000}).toEqual({mode:'guest',owner:null});
 expect(applied(log)).toBe(0);
 expect(checkins(server)).toHaveLength(0);
 await expect(page.locator('#jTodayMinutes')).not.toHaveValue('25');
 expect(await page.evaluate(()=>localStorage.getItem('pickleup_auth_v6'))).toBe(null);
});
