const {test,expect}=require('@playwright/test'),virtual=require('./helpers/virtual-origin.cjs');
const fake=require('./helpers/account-import-fake.cjs');
test.use({serviceWorkers:'block',trace:'off',screenshot:'off',video:'off'});
const origin='https://pickleup-staging.home-309.workers.dev',url=origin+'/?page=settings',box='#accountImport',status='[data-reimport-status]';
// Mock adapter, in-memory account (tests/helpers/account-import-fake.cjs); real settings page, mapper, controller and IndexedDB.
// Never the real Supabase project (DATA-03): its URL is aborted.
async function setup(context,acc){
 await virtual.serve(context,origin);
 await context.route('**/modules/auth-config.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.PICKLEUP_AUTH_CONFIG={enabled:true,allowSignup:true,url:"https://rfeoeagklmaqmkcdhprb.supabase.co",publishableKey:"sb_publishable_synthetic"}'}));
 await context.route('https://rfeoeagklmaqmkcdhprb.supabase.co/**',r=>r.abort());
 await context.exposeBinding('ACCOUNT_RPC',(_,{owner,name,args})=>acc.auth.importRpc(owner,name,args));
 await context.route('**/modules/auth-adapter.js*',r=>r.fulfill({contentType:'text/javascript',body:`(()=>{
  const owner='${acc.owner}',listeners=new Set(),state=()=>({status:'authenticated',user:{id:owner,email:'fixture@example.invalid'},error:null});
  const empty=async()=>({status:'auth_required'});window.RPC_LOG=[];
  const auth={ready:Promise.resolve(),getGeneration:()=>0,subscribe(fn){listeners.add(fn);fn(state());return ()=>listeners.delete(fn)},syncRpc:empty,eventRpc:empty,planRpc:empty,privateRead:async()=>({status:'ok'}),logout:async()=>({}),
   async importRpc(who,name,args){RPC_LOG.push(name);return ACCOUNT_RPC({owner:who,name,args})}};
  window.PickleUpAuth={getShared:async()=>auth};
 })();`}));
}
async function open(page){await page.goto(url);await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure('settings'));await expect(page.locator(box)).toBeVisible()}
const choose=(page,text,name='pickleup-tai-khoan-20261204.json')=>page.locator(box+' [data-reimport-file]').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(text)});

for(const width of [390,820,1180,1440])test('re-import adds only what the account lacks, after preview and consent; again adds nothing '+width,async({page,context})=>{
 const acc=fake.account();fake.seed(acc);const text=await fake.exportOf(acc);
 acc.lose('academy_attempts',fake.E(1));acc.lose('practice_checkins','2026-12-02');
 acc.put('practice_checkins',{local_date:'2026-12-01',status:'done',minutes:50,lesson_id:null,timezone_at_entry:'Asia/Ho_Chi_Minh'});
 await page.setViewportSize({width,height:900});await setup(context,acc);await open(page);
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await expect(page.locator(box+' [data-reimport-preview]')).toBeDisabled();
 await choose(page,text);await expect(page.locator(status)).toContainText('Tệp của tài khoản này');
 expect(await page.evaluate(()=>RPC_LOG)).toEqual([]);
 await page.locator(box+' [data-reimport-preview]').click();await expect(page.locator(status)).toContainText('Xem trước sẵn sàng');
 await expect(page.locator(box+' [data-reimport-summary]')).toContainText('Sẽ thêm 2 bản ghi');
 await expect(page.locator(box+' [data-reimport-summary]')).toContainText('Check-in buổi tập: thêm 1 · khác, giữ bản trong tài khoản 1');
 await expect(page.locator(box+' [data-reimport-start]')).toBeDisabled();
 expect(await page.evaluate(()=>RPC_LOG)).toEqual(['pull_changes']);
 await page.locator(box+' [data-reimport-consent]').check();await page.locator(box+' [data-reimport-start]').click();
 await expect(page.locator(status)).toContainText('Đã nhập xong: thêm 2 bản ghi');
 expect(fake.live(acc,'academy_attempts')).toHaveLength(1);
 expect(fake.live(acc,'practice_checkins').find(r=>r.local_date==='2026-12-01').minutes).toBe(50);
 expect(fake.live(acc,'practice_checkins').find(r=>r.local_date==='2026-12-02').status).toBe('skipped');
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 // The same file again: the checkpoint says it is done; nothing more is sent.
 const sent=await page.evaluate(()=>RPC_LOG.length);
 await page.locator(box+' [data-reimport-preview]').click();await expect(page.locator(status)).toContainText('Tệp này đã được nhập vào tài khoản');
 await expect(page.locator(box+' [data-reimport-start]')).toBeDisabled();
 expect(await page.evaluate(()=>RPC_LOG.length)).toBe(sent);
 const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,elements:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().width))}));expect(layout.overflow,JSON.stringify(layout)).toBeLessThanOrEqual(2);
});

test('another account\'s file, a legacy backup and a broken file are refused without contacting the server',async({page,context})=>{
 const acc=fake.account();await setup(context,acc);await open(page);
 const other=fake.account(fake.B);fake.seed(other);
 await choose(page,await fake.exportOf(other));await expect(page.locator(status)).toContainText('Tệp thuộc tài khoản khác');
 await expect(page.locator(box+' [data-reimport-preview]')).toBeDisabled();
 await choose(page,JSON.stringify({app:'PickleUp',schemaVersion:1,scores:{}}),'backup.json');await expect(page.locator(status)).toContainText('không phải tệp “Tải toàn bộ dữ liệu tài khoản”');
 await choose(page,'{"app":"PickleUp",','broken.json');await expect(page.locator(status)).toContainText('không phải JSON hợp lệ');
 await expect(page.locator(box+' [data-reimport-preview]')).toBeDisabled();
 expect(await page.evaluate(()=>RPC_LOG)).toEqual([]);
});

test('broken rows need the extra confirmation; the valid ones go in',async({page,context})=>{
 const acc=fake.account();fake.seed(acc);const file=JSON.parse(await fake.exportOf(acc));
 file.data.match_records.push({...file.data.match_records[0],id:fake.E(20),client_event_id:fake.C(20),ours:'mười một'});
 acc.lose('match_records',fake.E(3));
 await setup(context,acc);await open(page);await choose(page,JSON.stringify(file));
 await page.locator(box+' [data-reimport-preview]').click();await expect(page.locator(status)).toContainText('Xem trước sẵn sàng');
 await expect(page.locator(box+' [data-reimport-summary]')).toContainText('Trận đấu: thêm 1 · lỗi, không nhập 1');
 await page.locator(box+' [data-reimport-consent]').check();await expect(page.locator(box+' [data-reimport-start]')).toBeDisabled();
 await page.locator(box+' [data-reimport-quarantine]').check();await page.locator(box+' [data-reimport-start]').click();
 await expect(page.locator(status)).toContainText('Đã nhập xong: thêm 1 bản ghi');
 expect(fake.live(acc,'match_records').map(r=>r.ours)).toEqual([11]);
});
