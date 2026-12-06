/* V5.45 (docs/PLAN_NEXT.md B5, ADR-0012 bổ sung) — re-import the video numbers of an account export file.
 * Pure logic, no DOM or storage. Rows go back only through record_video_analysis (ADR-0007, [DATA-11]), which is
 * idempotent per client_event_id: a row the account already has replays or is refused, never duplicated.
 * The video store hard-deletes (no tombstone), so a file row the account lacks may be one the user deleted after
 * downloading: the UI asks for its own explicit consent before sending any. */
(function(root){
"use strict";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SKILLS=new Set(["serve","return","dink","volley","position","strategy"]);
const FINDINGS=new Set(["knee_straight","knee_soft","knee_deep","hip_upright","stance_narrow","stance_wide","hands_low"]);
const VIEWS=new Set(["side","front","oblique","unknown"]);
const NUMBERS={knee_angle:[0,180],hip_angle:[0,180],stance_ratio:[0,20],hand_height:[-10,10]};
const MAX_ROWS=2000;
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const time=v=>typeof v==="string"&&v.length<=40&&/^\d{4}-\d{2}-\d{2}T/.test(v)&&Number.isFinite(Date.parse(v))&&Date.parse(v)>=Date.parse("2026-01-01T00:00:00Z");

/** The record_video_analysis payload for one exported row, or null when the row breaks the store's contract. */
function payloadOf(row){
 if(!row||typeof row!=="object"||Array.isArray(row)||!UUID.test(row.client_event_id||""))return null;
 const p={analysis_version:row.analysis_version,skill:row.skill,status:row.status,frames_total:row.frames_total,frames_valid:row.frames_valid,engine:row.engine,occurred_at:row.occurred_at};
 if(typeof p.analysis_version!=="string"||!/^[a-z][a-z0-9]{0,15}-v[1-9][0-9]{0,3}$/.test(p.analysis_version))return null;
 if(!SKILLS.has(p.skill)||!["ok","insufficient"].includes(p.status)||!time(p.occurred_at))return null;
 if(!int(p.frames_total,0,1000)||!int(p.frames_valid,0,p.frames_total))return null;
 if(typeof p.engine!=="string"||!/^[A-Za-z0-9@./:+_ -]{1,64}$/.test(p.engine))return null;
 const optional=row.status==="ok";
 for(const [k,[a,b]] of Object.entries(NUMBERS)){const v=row[k]??null;if(v===null)continue;if(!optional||typeof v!=="number"||!Number.isFinite(v)||v<a||v>b)return null;p[k]=v}
 const view=row.view_kind??null;if(view!==null){if(!optional||!VIEWS.has(view))return null;p.view_kind=view}
 const f1=row.finding_primary??null,f2=row.finding_secondary??null;
 if(f1!==null){if(!optional||!FINDINGS.has(f1))return null;p.finding_primary=f1}
 if(f2!==null){if(f1===null||f2===f1||!FINDINGS.has(f2))return null;p.finding_secondary=f2}
 return p;
}

/** Compares the file's rows with the account's (list_video_analyses rows): what would be added, what is there already. */
function plan(fileRows,accountRows){
 if(fileRows==null)return {available:false,add:[],already:0,invalid:0,total:0};
 if(!Array.isArray(fileRows))return {available:false,add:[],already:0,invalid:0,total:0};
 const have=new Set((Array.isArray(accountRows)?accountRows:[]).map(r=>String(r?.client_event_id||"").toLowerCase()));
 const add=[],seen=new Set();let already=0,invalid=0;
 for(const row of fileRows.slice(0,MAX_ROWS)){
  const payload=payloadOf(row);if(!payload){invalid++;continue}
  const id=row.client_event_id.toLowerCase();
  if(have.has(id)){already++;continue}
  if(seen.has(id)){invalid++;continue}
  seen.add(id);add.push({clientEventId:id,payload});
 }
 invalid+=Math.max(0,fileRows.length-MAX_ROWS);
 add.sort((a,b)=>Date.parse(a.payload.occurred_at)-Date.parse(b.payload.occurred_at)||a.clientEventId.localeCompare(b.clientEventId));
 return {available:true,add,already,invalid,total:fileRows.length};
}

const STOP=new Set(["auth_required","upgrade_required","quota_exceeded","unavailable","network_error"]);
/** Sends the approved rows one by one. `rpc(method,args)` is auth.videoRpc bound to the owner. Safe to run again:
 * a row that reached the server replays. Stops on the first answer that makes the rest pointless. */
async function run(rows,rpc,{onProgress,isCurrent=()=>true}={}){
 const out={added:0,already:0,refused:0,stopped:null,done:0};
 for(const item of rows){
  if(!isCurrent()){out.stopped="account_changed";break}
  let r;try{r=await rpc("record_video_analysis",{p_client_event_id:item.clientEventId,p_payload:item.payload,p_protocol_version:1})}catch(_){r={status:"network_error"}}
  const status=r?.status;
  if(status==="applied"){r.replayed===true?out.already++:out.added++}
  else if(status==="invalid"&&r.code==="operation_id_reused")out.already++;
  else if(STOP.has(status)){out.stopped=status;break}
  else out.refused++;
  out.done++;onProgress?.(out.done,rows.length);
 }
 return out;
}
const api=Object.freeze({payloadOf,plan,run,MAX_ROWS});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PickleUpVideoReimportCore=api;
})(typeof window==="undefined"?globalThis:window);
