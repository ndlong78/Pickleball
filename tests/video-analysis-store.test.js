const test=require("node:test"),assert=require("node:assert/strict");
const {create,LIST_LIMIT}=require("../modules/video-analysis-store.js");

function fakeAuth(){
 const listeners=new Set(),calls=[];let state={status:"restoring",user:null},handler=async()=>({status:"ok",rows:[]});
 return {calls,
  set(next){state=next;for(const fn of listeners)fn({...state})},
  reply(fn){handler=fn},
  subscribe(fn){listeners.add(fn);fn({...state});return ()=>listeners.delete(fn)},
  async videoRpc(owner,method,args){calls.push({owner,method,args:structuredClone(args)});return handler(method,args,owner)}};
}
const tick=()=>new Promise(r=>setImmediate(r));
const payload={analysis_version:"ready-v1",skill:"position",status:"ok",frames_total:40,frames_valid:36,engine:"mediapipe-1.2.3-pose_landmarker_lite",occurred_at:"2026-11-29T03:00:00.000Z",view_kind:"side",knee_angle:168.4,hip_angle:150,stance_ratio:null,hand_height:0.05,finding_primary:"knee_straight",finding_secondary:"hands_low"};
const row=(id,at="2026-11-29T03:00:00.000Z")=>({id,occurred_at:at,status:"ok",knee_angle:168.4});
const ids=()=>{let n=0;return ()=>"00000000-0000-4000-8000-00000000000"+(++n)};

test("without Auth nothing is sent and the mode says there is no account",async()=>{
 const s=create();
 assert.equal(s.getState().mode,"unavailable");
 s.offer(payload);
 assert.equal(s.getState().canSave,false);
 assert.deepEqual(await s.save(),{status:"not_ready"});
 assert.equal(create({reason:"failed"}).getState().mode,"failed");
});

test("a guest cannot save and no RPC is made",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 assert.equal(s.getState().mode,"loading");
 auth.set({status:"guest",user:null});
 s.offer(payload);
 assert.equal(s.getState().mode,"guest");
 assert.equal(s.getState().canSave,false);
 assert.deepEqual(await s.save(),{status:"not_ready"});
 assert.equal(auth.calls.length,0);
});

test("signing in lists own rows; saving sends only the summary with a fixed event id and protocol 1",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 auth.reply(async m=>m==="list_video_analyses"?{status:"ok",rows:[row("r-old","2026-11-28T03:00:00.000Z")]}:{status:"applied",replayed:false,row:row("r-new")});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 assert.deepEqual(auth.calls[0],{owner:"A",method:"list_video_analyses",args:{p_limit:LIST_LIMIT,p_protocol_version:1}});
 assert.equal(s.getState().listed,true);
 s.offer(payload);
 assert.equal(s.getState().canSave,true);
 const r=await s.save();
 assert.equal(r.status,"applied");
 assert.deepEqual(auth.calls[1],{owner:"A",method:"record_video_analysis",args:{p_client_event_id:"00000000-0000-4000-8000-000000000001",p_payload:payload,p_protocol_version:1}});
 const st=s.getState();
 assert.deepEqual(st.rows.map(x=>x.id),["r-new","r-old"]);
 assert.deepEqual(st.pending,{saved:true,savedId:"r-new"});
 assert.equal(st.canSave,false);
 // Saving again does not call the server.
 assert.equal((await s.save()).replayed,true);
 assert.equal(auth.calls.length,2);
});

test("a retry after a network error reuses the same event id; a new result gets a new one",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 let fail=true;auth.reply(async m=>m==="record_video_analysis"?(fail?{status:"network_error"}:{status:"applied",row:row("r1")}):{status:"ok",rows:[]});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 s.offer(payload);
 assert.equal((await s.save()).status,"network_error");
 assert.equal(s.getState().error,"network_error");
 assert.equal(s.getState().canSave,true);
 fail=false;assert.equal((await s.save()).status,"applied");
 const sends=auth.calls.filter(c=>c.method==="record_video_analysis");
 assert.equal(sends[0].args.p_client_event_id,sends[1].args.p_client_event_id);
 s.offer({...payload,knee_angle:140});await s.save();
 assert.notEqual(auth.calls.at(-1).args.p_client_event_id,sends[0].args.p_client_event_id);
});

test("offline saves and deletes make no request and keep the result",async()=>{
 const auth=fakeAuth();let online=true;const s=create({auth,uuid:ids(),online:()=>online});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 const before=auth.calls.length;online=false;s.offer(payload);
 assert.deepEqual(await s.save(),{status:"offline"});
 assert.deepEqual(await s.remove("r1"),{status:"offline"});
 assert.equal(auth.calls.length,before);
 assert.equal(s.getState().error,"offline");
 assert.equal(s.getState().pending.saved,false);
});

test("server refusals map to fixed error codes and never mark the result saved",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 s.offer(payload);
 for(const [reply,code] of [[{status:"invalid"},"server"],[{status:"quota_exceeded",limit:2000},"quota_exceeded"],[{status:"auth_required"},"auth_required"],[{status:"upgrade_required"},"upgrade_required"],[{status:"surprise"},"server"],[null,"server"]]){
  auth.reply(async()=>reply);await s.save();
  assert.equal(s.getState().error,code,JSON.stringify(reply));
  assert.equal(s.getState().pending.saved,false);
 }
 auth.reply(async()=>{throw Error("boom")});await s.save();
 assert.equal(s.getState().error,"network_error");
});

test("an account switch during a save discards the late reply and the previous rows",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});let finish;
 auth.reply(async m=>m==="list_video_analyses"?{status:"ok",rows:[row("a1")]}:new Promise(r=>finish=r));
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 assert.deepEqual(s.getState().rows.map(r=>r.id),["a1"]);
 s.offer(payload);const pending=s.save();await tick();
 auth.reply(async m=>m==="list_video_analyses"?{status:"ok",rows:[]}:new Promise(r=>finish=r));
 auth.set({status:"authenticated",user:{id:"B"}});
 finish({status:"applied",row:row("a2")});
 assert.equal((await pending).status,"stale");
 await tick();
 const st=s.getState();
 assert.equal(st.owner,"B");assert.deepEqual(st.rows,[]);assert.equal(st.pending.saved,false);assert.equal(st.busy,false);
 auth.set({status:"guest",user:null});
 assert.deepEqual(s.getState().rows,[]);assert.equal(s.getState().mode,"guest");
});

test("deleting a saved row removes it and lets the same result be saved again",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 auth.reply(async m=>m==="record_video_analysis"?{status:"applied",row:row("r1")}:m==="delete_video_analysis"?{status:"deleted",id:"r1"}:{status:"ok",rows:[]});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 s.offer(payload);await s.save();
 assert.equal((await s.remove("r1")).status,"deleted");
 assert.deepEqual(auth.calls.at(-1),{owner:"A",method:"delete_video_analysis",args:{p_id:"r1",p_protocol_version:1}});
 assert.deepEqual(s.getState().rows,[]);
 assert.equal(s.getState().canSave,true);
 auth.reply(async()=>({status:"not_found"}));
 assert.equal((await s.remove("gone")).status,"not_found");
 assert.equal(s.getState().error,null);
});

test("withdrawing the result hides the save action; close stops listening",async()=>{
 const auth=fakeAuth(),s=create({auth,uuid:ids()});
 auth.set({status:"authenticated",user:{id:"A"}});await tick();
 s.offer(payload);s.offer(null);
 assert.equal(s.getState().pending,null);
 s.close();const n=auth.calls.length;auth.set({status:"authenticated",user:{id:"B"}});await tick();
 assert.equal(auth.calls.length,n);
});
