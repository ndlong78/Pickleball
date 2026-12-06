/* In-memory account for the account re-import tests (unit and Playwright). Not a Supabase stand-in for anything else:
 * it implements only the contract the importer relies on — pull_changes (latest row per record, tombstones included,
 * singletons keyed "self"), begin_import/import_batch/finish_import with receipts, CAS on keyed rows, unique
 * client_event_id, plan references, deterministic ids for new rows and whole-batch rollback. */
const crypto=require("node:crypto");
const exporter=require("../../modules/data/account-export-core.js");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222";
const P1="aaaaaaaa-0000-4000-8000-000000000001",P2="aaaaaaaa-0000-4000-8000-000000000002";
const E=n=>"eeeeeeee-0000-4000-8000-"+String(n).padStart(12,"0"),C=n=>"cccccccc-0000-4000-8000-"+String(n).padStart(12,"0");
const KEY={user_preferences:"self",user_selections:"self",profiles:"self",practice_checkins:"local_date"};
const uuidOf=text=>{const h=crypto.createHash("sha256").update(text).digest("hex");return h.slice(0,8)+"-"+h.slice(8,12)+"-8"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32)};
const plan=(id,n)=>({id,source:"basic",schema_version:1,level_band:"1.0–2.0",plan_snapshot:{id:"legacy-"+n,exercises:[{id:"serve-1",skill:"serve"}]},check_score:null,completed_at:null,legacy_id:null});

/* A small in-memory account with the server contract the importer relies on: pull_changes (latest row per record,
 * tombstones included, singletons keyed "self"), begin_import/import_batch/finish_import with receipts, CAS on keyed
 * rows, unique client_event_id, deterministic ids for new rows and whole-batch rollback. */
function account(owner=A){
 const rows=new Map(),receipts=new Map(),manifests=new Map(),items=new Map(),calls=[];let revision=0;
 const key=(kind,row)=>KEY[kind]==="self"?"self":KEY[kind]==="local_date"?row.local_date:row.id;
 function put(kind,row){const k=key(kind,row),prior=rows.get(kind+":"+k);const next={user_id:owner,revision:String(Number(prior?.revision||0)+1),deleted_at:null,...row,user_id:owner};next.revision=String(Number(prior?.revision||0)+1);rows.set(kind+":"+k,{kind,key:k,row:next,server_revision:String(++revision)});return next}
 function remove(kind,k){const r=rows.get(kind+":"+k);put(kind,{...r.row,deleted_at:"2026-12-03T00:00:00Z"})}
 function lose(kind,k){rows.delete(kind+":"+k)}
 function manifest(m){return {...structuredClone(m),revision:String(m.revision)}}
 async function importRpc(who,name,args){
  calls.push(name);if(who!==owner)throw new Error("owner");
  if(name==="pull_changes"){const list=[...rows.values()].sort((a,b)=>Number(a.server_revision)-Number(b.server_revision)).map(r=>({entity_kind:r.kind,entity_key:r.key,server_revision:r.server_revision,row:structuredClone(r.row)}));return {status:"ok",high_water:String(revision),epoch:"99999999-9999-4999-8999-999999999999",next_revision:String(revision),has_more:false,changes:list}}
  if(receipts.has(args.p_operation_id))return {...structuredClone(receipts.get(args.p_operation_id)),replayed:true};
  let result;
  if(name==="begin_import"){
   let m=manifests.get(args.p_source_fingerprint);
   if(m&&m.manifest_hash!==args.p_manifest_hash)return {status:"conflict",code:"manifest_changed"};
   if(!m){m={id:uuidOf("manifest"+args.p_source_fingerprint),user_id:owner,source_fingerprint:args.p_source_fingerprint,manifest_hash:args.p_manifest_hash,source_schema:args.p_source_schema,source_item_count:args.p_source_item_count,status:"staging",revision:1,counts:{...args.p_excluded,applied:0,reused:0}};manifests.set(args.p_source_fingerprint,m)}
   result={status:"applied",import:manifest(m)};
  }else{
   const m=[...manifests.values()].find(x=>x.id===args.p_import_id);
   if(!m)return {status:"invalid",code:"import_not_available"};
   if(String(m.revision)!==args.p_expected_revision)return {status:"conflict",code:"import_revision"};
   if(m.status!=="staging")return {status:"invalid",code:"import_closed"};
   if(name==="import_batch"){
    const before=new Map(rows),out=[];
    for(const item of args.p_items){
     const seen=items.get(m.id+item.source_path);if(seen){out.push({source_path:item.source_path,target_key:seen,status:"replayed"});continue}
     let target=item.entity_key;
     if(target==null){if(item.expected_revision!=="0"){rows.clear();for(const [k,v] of before)rows.set(k,v);return {status:"invalid",code:"invalid_item"}}target=uuidOf(m.source_fingerprint+item.kind+item.source_path)}
     const prior=rows.get(item.kind+":"+target);
     const fail=code=>{rows.clear();for(const [k,v] of before)rows.set(k,v);return {status:code==="conflict"?"conflict":"invalid",code,batch_rolled_back:true}};
     if(String(prior?.row.revision||"0")!==item.expected_revision)return fail("conflict");
     if(item.payload.client_event_id&&[...rows.values()].some(r=>r.kind===item.kind&&r.row.client_event_id===item.payload.client_event_id))return fail("constraint_or_reference");
     for(const ref of ["plan_id","selected_personal_plan_id"])if(typeof item.payload[ref]==="string"){const p=rows.get("personal_plans:"+item.payload[ref]);if(!p||p.row.deleted_at)return fail("constraint_or_reference")}
     const row={...item.payload};if(KEY[item.kind]==="local_date")row.local_date=target;else if(KEY[item.kind]!=="self")row.id=target;
     put(item.kind,row);items.set(m.id+item.source_path,target);m.counts.applied++;out.push({source_path:item.source_path,target_key:target,status:"applied"});
    }
    m.revision++;result={status:"applied",import:manifest(m),items:out};
   }else if(name==="finish_import"){
    const c=m.counts;if(c.applied+c.reused+c.invalid+c.local_only!==m.source_item_count)return {status:"needs_review",code:"reconcile_required"};
    if(c.invalid>0&&args.p_accept_quarantine!==true)return {status:"needs_review",code:"quarantine_confirmation_required"};
    m.status="committed";m.revision++;result={status:"applied",import:manifest(m)};
   }
  }
  receipts.set(args.p_operation_id,structuredClone(result));return result;
 }
 const auth={importRpc,videoRpc:async()=>({status:"ok",rows:[{id:E(900),occurred_at:"2026-12-01T00:00:00Z",metrics:{}}]}),subscribe(){return ()=>{}}};
 return {auth,put,remove,lose,rows,calls,owner};
}
function repository(){
 const store=new Map();
 return {scope:()=>({async getImportCheckpoint(fp,av){const v=store.get(fp+av);return v?structuredClone(v):null},async saveImportCheckpoint(fp,av,value,expected){const old=store.get(fp+av);if((old?.localRevision||"0")!==expected)throw Object.assign(new Error("local_conflict"),{code:"local_conflict"});const localRevision=String(Number(expected)+1);store.set(fp+av,{localRevision,value:structuredClone(value)});return localRevision},close(){}}),store};
}
function seed(acc){
 acc.put("user_preferences",{target_days:4,level_band:"1.0–2.0",session_minutes:45,gentle:false,goal_configured:true});
 acc.put("personal_plans",plan(P1,1));
 acc.put("user_selections",{selected_academy_lesson_id:"PU-001",selected_personal_plan_id:P1});
 acc.put("practice_checkins",{local_date:"2026-12-01",status:"done",minutes:30,lesson_id:null,timezone_at_entry:"Asia/Ho_Chi_Minh"});
 acc.put("practice_checkins",{local_date:"2026-12-02",status:"skipped",minutes:null,lesson_id:null,timezone_at_entry:"Asia/Ho_Chi_Minh"});
 acc.put("academy_attempts",{id:E(1),client_event_id:C(1),lesson_id:"PU-001",skill:"serve",level_band:"1.0–2.0",score:14,occurred_at:"2026-12-01T03:00:00.123456+00:00",content_version:"PU-001@a1",lesson_snapshot:{title:"Giao bóng"},conditions:null});
 acc.put("training_entries",{id:E(2),client_event_id:C(2),plan_id:P1,exercise_id:"serve-1",skill:"serve",level_band:"1.0–2.0",kind:"drill",hits:12,attempts:20,note:"",conditions:null,occurred_at:"2026-12-01T04:00:00+00:00"});
 acc.put("match_records",{id:E(3),client_event_id:C(3),mode:"doubles",ours:11,theirs:8,focus:"third-drop",note:"",doubles_issue:null,occurred_at:"2026-12-02T10:00:00+00:00"});
 acc.put("skill_assessments",{id:E(4),client_event_id:C(4),assessment_type:"self",scale:2,scores:{serve:1,return:1,dink:2,volley:1,position:1,strategy:0},level_band:null,occurred_at:"2026-12-01T01:00:00+00:00",average:null,ready:null});
}
async function exportOf(acc){return JSON.stringify(await exporter.build({auth:acc.auth,owner:acc.owner,now:new Date("2026-12-04T00:00:00Z"),version:"5.41.4"}),null,1)}
const live=(acc,kind)=>[...acc.rows.values()].filter(r=>r.kind===kind&&!r.row.deleted_at).map(r=>r.row);
module.exports={A,B,P1,P2,E,C,plan,account,repository,seed,exportOf,live};
