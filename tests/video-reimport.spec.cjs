const {test,expect}=require('@playwright/test'),virtual=require('./helpers/virtual-origin.cjs');
const fake=require('./helpers/account-import-fake.cjs');
test.use({serviceWorkers:'block',trace:'off',screenshot:'off',video:'off'});
const origin='https://pickleup-staging.home-309.workers.dev',url=origin+'/?page=settings',box='#accountImport',status='[data-reimport-status]';
const V=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const video=n=>({id:V(900+n),client_event_id:V(n),occurred_at:'2026-11-2'+n+'T08:00:00+00:00',created_at:'2026-11-30T00:00:00+00:00',analysis_version:'ready-v1',skill:'dink',status:'ok',view_kind:'side',
 knee_angle:140+n,hip_angle:150,stance_ratio:1.2,hand_height:0.3,finding_primary:'knee_straight',finding_secondary:null,frames_total:40,frames_valid:36,engine:'mediapipe-pose@0.10.14'});
// In-memory video store with the record_video_analysis / list_video_analyses contract (ADR-0007): idempotent per client_event_id.
function store(rows){
 const map=new Map(rows.map(r=>[r.client_event_id,{row:r,payload:null}])),calls=[];
 async function rpc({name,args}){
  calls.push(name);
  if(name==='list_video_analyses')return {status:'ok',rows:[...map.values()].map(v=>v.row).sort((a,b)=>b.occurred_at.localeCompare(a.occurred_at)).slice(0,args.p_limit)};
  if(name!=='record_video_analysis')return {status:'invalid',code:'invalid_request'};
  const id=args.p_client_event_id,known=map.get(id),body=JSON.stringify(args.p_payload);
  if(known)return known.payload===body?{status:'applied',replayed:true,row:known.row}:{status:'invalid',code:'operation_id_reused'};
  const row={id:V(5000+map.size),client_event_id:id,created_at:'2026-12-06T00:00:00Z',...args.p_payload};map.set(id,{row,payload:body});
  return {status:'applied',replayed:false,row};
 }
 return {rpc,map,calls};
}
async function setup(context,acc,videos){
 await virtual.serve(context,origin);
 await context.route('**/modules/auth-config.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.PICKLEUP_AUTH_CONFIG={enabled:true,allowSignup:true,url:"https://rfeoeagklmaqmkcdhprb.supabase.co",publishableKey:"sb_publishable_synthetic"}'}));
 // Never the real Supabase project (DATA-03).
 await context.route('https://rfeoeagklmaqmkcdhprb.supabase.co/**',r=>r.abort());
 await context.exposeBinding('ACCOUNT_RPC',(_,{owner,name,args})=>acc.auth.importRpc(owner,name,args));
 await context.exposeBinding('VIDEO_RPC',(_,{owner,name,args})=>owner===acc.owner?videos.rpc({name,args}):{status:'auth_required'});
 await context.route('**/modules/auth-adapter.js*',r=>r.fulfill({contentType:'text/javascript',body:`(()=>{
  const owner='${acc.owner}',state=()=>({status:'authenticated',user:{id:owner,email:'fixture@example.invalid'},error:null});
  const empty=async()=>({status:'auth_required'});
  const auth={ready:Promise.resolve(),getGeneration:()=>0,subscribe(fn){fn(state());return ()=>{}},syncRpc:empty,eventRpc:empty,planRpc:empty,privateRead:async()=>({status:'ok'}),logout:async()=>({}),
   importRpc:(who,name,args)=>ACCOUNT_RPC({owner:who,name,args}),videoRpc:(who,name,args)=>VIDEO_RPC({owner:who,name,args})};
  window.PickleUpAuth={getShared:async()=>auth};
 })();`}));
}
async function open(page){await page.goto(url);await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure('settings'));await expect(page.locator(box)).toBeVisible()}
const choose=(page,text)=>page.locator(box+' [data-reimport-file]').setInputFiles({name:'pickleup-tai-khoan-20261204.json',mimeType:'application/json',buffer:Buffer.from(text)});
async function fileWith(acc,rows){const f=JSON.parse(await fake.exportOf(acc));f.videoAnalyses=rows;return JSON.stringify(f)}

for(const width of [390,1440])test('video numbers the account lacks come back only with their own consent; again adds nothing '+width,async({page,context})=>{
 const acc=fake.account();fake.seed(acc);const text=await fileWith(acc,[video(1),video(2),video(3),{...video(4),skill:'juggling'}]);
 const videos=store([video(1)]);
 await page.setViewportSize({width,height:900});await setup(context,acc,videos);await open(page);
 await choose(page,text);await expect(page.locator(status)).toContainText('Tệp của tài khoản này');
 await page.locator(box+' [data-reimport-preview]').click();
 await expect(page.locator(status)).toContainText('Có 2 số đo video tài khoản chưa có');
 const summary=page.locator(box+' [data-reimport-summary]');
 await expect(summary).toContainText('Số đo video: thêm được 2 (chỉ khi chọn ô bên dưới) · đã có 1 · lỗi, không nhập 1');
 await expect(page.locator(box+' [data-reimport-video-row]')).toBeVisible();
 await expect(page.locator(box+' [data-reimport-video-row]')).toContainText('số đo bạn đã xóa sau khi tải tệp cũng sẽ được thêm lại');
 expect(videos.calls).toEqual(['list_video_analyses']);
 // Nothing else is missing: without the video box there is nothing to start.
 await page.locator(box+' [data-reimport-consent]').check();
 await expect(page.locator(box+' [data-reimport-start]')).toBeDisabled();
 await page.locator(box+' [data-reimport-video]').check();
 await page.locator(box+' [data-reimport-start]').click();
 await expect(page.locator(status)).toContainText('Đã nhập xong: thêm 2 số đo video');
 expect([...videos.map.keys()].sort()).toEqual([V(1),V(2),V(3)]);
 expect(videos.map.get(V(2)).row.knee_angle).toBe(142);
 expect(videos.calls.filter(c=>c==='record_video_analysis')).toHaveLength(2);
 // The same file again: nothing left to add, nothing sent.
 await page.locator(box+' [data-reimport-preview]').click();
 await expect(page.locator(status)).toContainText('Tài khoản đã có mọi bản ghi nhập được từ tệp này. Không cần nhập.');
 await expect(page.locator(box+' [data-reimport-video-row]')).toBeHidden();
 await expect(page.locator(box+' [data-reimport-start]')).toBeDisabled();
 expect(videos.calls.filter(c=>c==='record_video_analysis')).toHaveLength(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('records go in without touching videos when the video box stays unchecked',async({page,context})=>{
 const acc=fake.account();fake.seed(acc);const text=await fileWith(acc,[video(1),video(2)]);
 acc.lose('match_records',fake.E(3));
 const videos=store([]);
 await setup(context,acc,videos);await open(page);await choose(page,text);
 await page.locator(box+' [data-reimport-preview]').click();await expect(page.locator(status)).toContainText('Xem trước sẵn sàng');
 await expect(page.locator(box+' [data-reimport-summary]')).toContainText('Số đo video: thêm được 2');
 await page.locator(box+' [data-reimport-consent]').check();await page.locator(box+' [data-reimport-start]').click();
 await expect(page.locator(status)).toContainText('Đã nhập xong: thêm 1 bản ghi vào tài khoản. Nhập lại');
 expect(videos.map.size).toBe(0);
 expect(videos.calls).toEqual(['list_video_analyses']);
});

test('a full video store stops the import and says so',async({page,context})=>{
 const acc=fake.account();fake.seed(acc);const text=await fileWith(acc,[video(1),video(2),video(3)]);
 const videos=store([]),record=videos.rpc;let n=0;
 videos.rpc=async q=>q.name==='record_video_analysis'&&++n>1?(videos.calls.push(q.name),{status:'quota_exceeded',limit:2000}):record(q);
 await setup(context,acc,videos);await open(page);await choose(page,text);
 await page.locator(box+' [data-reimport-preview]').click();
 await page.locator(box+' [data-reimport-video]').check();await page.locator(box+' [data-reimport-consent]').check();
 await page.locator(box+' [data-reimport-start]').click();
 await expect(page.locator(status)).toContainText('Đã nhập một phần: thêm 1 số đo video');
 await expect(page.locator(status)).toContainText('đủ 2000 số đo video');
 expect(videos.calls.filter(c=>c==='record_video_analysis')).toHaveLength(2);
});
