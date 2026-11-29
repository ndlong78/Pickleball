/* PickleUp V5.38 — save video analysis summaries to the account (ADR-0007, AGENTS [DATA-11], [PROD-11]).
 * Online only: no outbox, no device copy. The result stays on the page when it cannot be saved.
 * Talks to the server only through auth.videoRpc (record/list/delete); never sends video, frames or landmarks. */
(function(root){
"use strict";
const LIST_LIMIT=20;
const KNOWN=new Set(["applied","quota_exceeded","auth_required","network_error","upgrade_required","stale","not_found","deleted","ok"]);
const errorOf=r=>{const s=r&&r.status;return s==="invalid"||!KNOWN.has(s)?"server":s};
const byTime=(a,b)=>String(b.occurred_at).localeCompare(String(a.occurred_at))||String(b.id).localeCompare(String(a.id));

function create({auth=null,reason="unavailable",uuid=()=>root.crypto.randomUUID(),online=()=>root.navigator?.onLine!==false,onChange=()=>{}}={}){
 let mode=auth?"loading":reason==="failed"?"failed":"unavailable",owner=null,rows=[],busy=false,error=null,generation=0,pending=null,listed=false;
 const view=()=>({mode,owner,rows:rows.map(r=>({...r})),listed,busy,error,
  pending:pending?{saved:!!pending.savedId,savedId:pending.savedId}:null,
  canSave:mode==="account"&&!!pending&&!pending.savedId&&!busy});
 const emit=()=>onChange(view());

 // Every account change discards the rows and errors of the previous one; a pending result is kept unsaved.
 const unsubscribe=auth?auth.subscribe(next=>{
  const who=next.status==="authenticated"?next.user?.id||null:null;
  const nextMode=next.status==="restoring"?"loading":who?"account":"guest";
  if(who===owner&&nextMode===mode)return;
  generation++;owner=who;mode=nextMode;rows=[];listed=false;busy=false;error=null;
  if(pending)pending={...pending,savedId:null};
  emit();
  if(who)refresh().catch(()=>{});
 }):()=>{};

 async function call(method,args){
  const stamp=generation,who=owner;
  let result;try{result=await auth.videoRpc(who,method,args)}catch(_){result={status:"network_error"}}
  return stamp===generation&&who===owner?result||{status:"invalid"}:{status:"stale"};
 }
 async function run(work){
  const stamp=generation;busy=true;error=null;emit();
  try{return await work()}finally{if(stamp===generation){busy=false;emit()}}
 }

 async function refresh(){
  if(mode!=="account")return {status:"not_ready"};
  return run(async()=>{
   const r=await call("list_video_analyses",{p_limit:LIST_LIMIT,p_protocol_version:1});
   if(r.status==="stale")return r;
   if(r.status==="ok"&&Array.isArray(r.rows)){rows=r.rows.slice().sort(byTime);listed=true}else error=errorOf(r);
   return r;
  });
 }
 /** A new analysis result. The event id is fixed per result so retries are idempotent on the server. */
 function offer(payload){pending=payload?{payload:structuredClone(payload),eventId:uuid(),savedId:null}:null;error=null;emit()}
 async function save(){
  if(mode!=="account"||!pending||busy)return {status:"not_ready"};
  if(pending.savedId)return {status:"applied",replayed:true};
  if(!online()){error="offline";emit();return {status:"offline"}}
  const item=pending;
  return run(async()=>{
   const r=await call("record_video_analysis",{p_client_event_id:item.eventId,p_payload:item.payload,p_protocol_version:1});
   if(r.status==="stale")return r;
   if(r.status==="applied"&&r.row&&typeof r.row.id==="string"){
    if(pending===item)pending={...item,savedId:r.row.id};
    rows=[r.row,...rows.filter(x=>x.id!==r.row.id)].sort(byTime).slice(0,LIST_LIMIT);
   }else error=errorOf(r);
   return r;
  });
 }
 async function remove(id){
  if(mode!=="account"||busy||typeof id!=="string")return {status:"not_ready"};
  if(!online()){error="offline";emit();return {status:"offline"}}
  return run(async()=>{
   const r=await call("delete_video_analysis",{p_id:id,p_protocol_version:1});
   if(r.status==="stale")return r;
   if(r.status==="deleted"||r.status==="not_found"){
    rows=rows.filter(x=>x.id!==id);
    // The server row is gone: the same result may be saved again (a new row, same event id).
    if(pending&&pending.savedId===id)pending={...pending,savedId:null};
   }else error=errorOf(r);
   return r;
  });
 }
 return {getState:view,offer,save,refresh,remove,LIST_LIMIT,close(){generation++;unsubscribe()}};
}
const api={create,LIST_LIMIT};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PickleUpVideoStore=api;
})(typeof window==="undefined"?globalThis:window);
