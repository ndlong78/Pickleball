const test=require("node:test"),assert=require("node:assert/strict");
const ex=require("../modules/data/account-export-core.js");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222";

// A fake server: a change log with several revisions of the same record, a tombstone, and video rows in pages.
function server({log,videos=[],videoStatus="ok"}){
 const calls=[];
 return {calls,
  async importRpc(owner,method,args){
   calls.push([method,args]);
   if(method!=="pull_changes")return {status:"invalid"};
   const after=Number(args.p_after_revision),page=log.filter(c=>Number(c.server_revision)>after).slice(0,args.p_limit);
   const next=page.length?page[page.length-1].server_revision:String(after),high=String(log.length);
   return {status:"ok",high_water:high,epoch:null,next_revision:next,has_more:Number(next)<log.length,changes:page};
  },
  async videoRpc(owner,method,args){
   calls.push([method,args]);
   if(videoStatus!=="ok")return {status:videoStatus};
   const rows=videos.filter(v=>args.p_before==null||v.occurred_at<args.p_before).slice(0,args.p_limit);
   return {status:"ok",rows};
  }};
}
let rev=0;
const ch=(kind,key,row)=>({server_revision:String(++rev),entity_kind:kind,entity_key:key,row:{user_id:A,revision:"1",...row}});

test("exports the latest revision of each record, leaves tombstones out but counts them, and pages through everything",async()=>{
 rev=0;
 const log=[ch("user_preferences","self",{target_days:3}),ch("practice_checkins","2026-12-01",{local_date:"2026-12-01",status:"done",minutes:30}),
  ch("user_preferences","self",{target_days:4}),ch("match_records","m1",{id:"m1",ours:11}),ch("match_records","m1",{id:"m1",deleted_at:"2026-12-02T00:00:00Z"}),
  ch("practice_checkins","2026-12-02",{local_date:"2026-12-02",status:"skipped"})];
 const videos=Array.from({length:5},(_,i)=>({id:"v"+i,occurred_at:"2026-12-0"+(5-i)+"T00:00:00Z"}));
 const s=server({log,videos});
 const out=await ex.build({auth:s,owner:A,now:new Date("2026-12-05T10:00:00Z"),version:"5.41.0",options:{pageSize:2}});
 assert.equal(out.kind,"account-export");assert.equal(out.schemaVersion,1);assert.equal(out.account.id,A);assert.equal(out.appVersion,"5.41.0");
 assert.deepEqual(out.data.user_preferences.map(r=>r.target_days),[4]);
 assert.deepEqual(out.data.practice_checkins.map(r=>r.local_date),["2026-12-01","2026-12-02"]);
 assert.equal(out.data.match_records,undefined);
 assert.deepEqual(out.deletedNotIncluded,{match_records:1});
 assert.deepEqual(out.counts,{user_preferences:1,practice_checkins:2});
 assert.deepEqual(out.videoAnalyses.map(v=>v.id),["v0","v1","v2","v3","v4"]);
 assert.equal(s.calls.filter(c=>c[0]==="pull_changes").length,3,"6 changes in pages of 2");
 assert.equal(s.calls.filter(c=>c[0]==="list_video_analyses").length,3,"5 videos in pages of 2");
 assert.match(out.note,/Nhập lại được qua Dữ liệu → Tài khoản/);assert.doesNotMatch(out.note,/Chưa phải tệp nhập lại được/);
 assert.equal(ex.fileName(new Date(2026,11,5)),"pickleup-tai-khoan-20261205.json");
});

test("a row of another account or a malformed page stops the export",async()=>{
 rev=0;
 const bad=server({log:[ch("user_preferences","self",{target_days:3})]});
 bad.importRpc=async()=>({status:"ok",high_water:"1",epoch:null,next_revision:"1",has_more:false,changes:[{server_revision:"1",entity_kind:"user_preferences",entity_key:"self",row:{user_id:B}}]});
 await assert.rejects(ex.build({auth:bad,owner:A}),e=>e.code==="invalid_response");
 const broken=server({log:[]});broken.importRpc=async()=>({status:"ok"});
 await assert.rejects(ex.build({auth:broken,owner:A}),e=>e.code==="invalid_response");
});

test("auth and network failures surface as fixed codes; a server without the video store still exports the rest",async()=>{
 rev=0;
 for(const status of ["auth_required","network_error","stale"]){
  const s=server({log:[]});s.importRpc=async()=>({status});
  await assert.rejects(ex.build({auth:s,owner:A}),e=>e.code===status);
 }
 await assert.rejects(ex.build({auth:server({log:[]}),owner:"not-a-uuid"}),e=>e.code==="auth_required");
 const noVideo=await ex.build({auth:server({log:[ch("user_preferences","self",{})],videoStatus:"invalid"}),owner:A});
 assert.equal(noVideo.videoAnalyses,null);
 assert.deepEqual(noVideo.counts,{user_preferences:1});
});

test("the export never contains a session token or anything outside the account's rows",async()=>{
 rev=0;
 const out=await ex.build({auth:server({log:[ch("profiles","self",{display_name:"x"})]}),owner:A});
 assert.doesNotMatch(JSON.stringify(out),/access_token|refresh_token|sb_publishable|password/i);
});
