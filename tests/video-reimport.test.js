const test=require("node:test"),assert=require("node:assert/strict");
const v=require("../modules/data/video-reimport-core.js");
const id=i=>"00000000-0000-4000-8000-"+String(i).padStart(12,"0");
// The shape list_video_analyses returns (pickleup_private.video_analysis_row), as written into the export file.
const row=(i,extra={})=>({id:id(900+i),client_event_id:id(i),occurred_at:"2026-11-2"+(i%9)+"T08:00:00+00:00",created_at:"2026-11-30T00:00:00+00:00",
 analysis_version:"ready-v1",skill:"dink",status:"ok",view_kind:"side",knee_angle:142.5,hip_angle:150,stance_ratio:1.2,hand_height:0.35,
 finding_primary:"knee_straight",finding_secondary:null,frames_total:40,frames_valid:36,engine:"mediapipe-pose@0.10.14",...extra});

test("payload holds only what record_video_analysis accepts; ids, server times and nulls stay out",()=>{
 const p=v.payloadOf(row(1));
 assert.deepEqual(Object.keys(p).sort(),["analysis_version","engine","finding_primary","frames_total","frames_valid","hand_height","hip_angle","knee_angle","occurred_at","skill","stance_ratio","status","view_kind"]);
 assert.equal(p.knee_angle,142.5);
 const thin=v.payloadOf(row(2,{status:"insufficient",view_kind:null,knee_angle:null,hip_angle:null,stance_ratio:null,hand_height:null,finding_primary:null}));
 assert.deepEqual(Object.keys(thin).sort(),["analysis_version","engine","frames_total","frames_valid","occurred_at","skill","status"]);
});

test("rows that break the store's contract are refused before sending",()=>{
 for(const bad of [null,[],row(3,{client_event_id:"x"}),row(3,{skill:"juggling"}),row(3,{status:"done"}),row(3,{frames_valid:41}),row(3,{frames_total:1.5}),
  row(3,{knee_angle:200}),row(3,{knee_angle:"90"}),row(3,{view_kind:"top"}),row(3,{finding_primary:null,finding_secondary:"hands_low"}),
  row(3,{finding_secondary:"knee_straight"}),row(3,{occurred_at:"2025-12-31T00:00:00Z"}),row(3,{occurred_at:"hôm qua"}),row(3,{engine:"<script>"}),
  row(3,{analysis_version:"Ready"}),row(3,{status:"insufficient"})])
  assert.equal(v.payloadOf(bad),null,JSON.stringify(bad));
});

test("plan adds only what the account lacks, in time order, without duplicates",()=>{
 const file=[row(5),row(1),row(2),row(2),row(3,{skill:"x"})];
 const p=v.plan(file,[{client_event_id:id(1).toUpperCase()}]);
 assert.equal(p.available,true);
 assert.deepEqual(p.add.map(a=>a.clientEventId),[id(2),id(5)]);
 assert.equal(p.already,1);assert.equal(p.invalid,2);assert.equal(p.total,5);
 assert.equal(v.plan(null,[]).available,false);assert.equal(v.plan({},[]).available,false);
 assert.equal(v.plan(Array.from({length:v.MAX_ROWS+3},(_,i)=>row(10+i,{occurred_at:"2026-11-20T08:00:00Z"})),[]).invalid,3);
});

test("run is idempotent: replays and reused ids count as already there; stops on quota, auth, network",async()=>{
 const sent=[],answers=[{status:"applied",replayed:false},{status:"applied",replayed:true},{status:"invalid",code:"operation_id_reused"},{status:"invalid",code:"constraint"}];
 const rows=v.plan([row(1),row(2),row(3),row(4)],[]).add;
 const progress=[];
 const r=await v.run(rows,async(method,args)=>{sent.push([method,args]);return answers[sent.length-1]},{onProgress:(n,t)=>progress.push(n+"/"+t)});
 assert.deepEqual(r,{added:1,already:2,refused:1,stopped:null,done:4});
 assert.deepEqual(progress,["1/4","2/4","3/4","4/4"]);
 assert.ok(sent.every(([m,a])=>m==="record_video_analysis"&&a.p_protocol_version===1&&a.p_client_event_id===rows[sent.findIndex(x=>x[1]===a)].clientEventId));
 for(const stop of ["quota_exceeded","auth_required","upgrade_required"]){
  let n=0;const s=await v.run(rows,async()=>(++n===2?{status:stop}:{status:"applied",replayed:false}));
  assert.deepEqual([s.added,s.stopped,n],[1,stop,2]);
 }
 const net=await v.run(rows,async()=>{throw new Error("offline")});
 assert.equal(net.stopped,"network_error");assert.equal(net.added,0);
 let calls=0;const changed=await v.run(rows,async()=>{calls++;return {status:"applied",replayed:false}},{isCurrent:()=>calls<1});
 assert.deepEqual([changed.stopped,calls],["account_changed",1]);
});
