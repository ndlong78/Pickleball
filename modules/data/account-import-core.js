/* V5.42.0 (docs/PLAN_NEXT.md B5, ADR-0012) — re-import an "account-export" file into the SAME account.
 * Pure mapper: no storage, network or DOM. It turns the file plus the account's current rows (pull_changes) into a plan
 * for the existing atomic importer (import-controller.js → begin_import/import_batch/finish_import), so the server keeps
 * doing the CAS, idempotency and rollback. Conservative by design:
 *  - only records the account does not have are added; nothing in the account is ever overwritten or merged;
 *  - a record that differs from the account keeps the account version; a record deleted in the account stays deleted;
 *  - re-running with the same file (or any later export) adds nothing a second time;
 *  - rows that break the contract are quarantined (counted, never sent); unknown kinds and video numbers stay in the file. */
(function(root){
'use strict';
const VERSION='account-export-1',FORMAT='account-export-v1',MAX_BYTES=32*1024*1024,MAX_ROWS=20000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const legacy=typeof module!=='undefined'?require('./import-core.js'):root.PickleUpImportCore;
class ImportError extends Error{constructor(code){super(code);this.name='ImportError';this.code=code}}
const fail=code=>{throw new ImportError(code)};
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// Mirrors pickleup_private.entity_spec (supabase/migrations/20261029000200_sync_rpc.sql). The server stays the judge:
// this copy only decides what is worth sending and reports the rest; a stricter server check rolls the batch back.
const SPEC={
 profiles:{key:'self',types:{timezone:'string',display_name:'string?'}},
 user_preferences:{key:'self',types:{target_days:'integer',level_band:'string',session_minutes:'integer',gentle:'boolean',goal_configured:'boolean?'}},
 user_selections:{key:'self',types:{selected_academy_lesson_id:'string?',selected_personal_plan_id:'uuid?'}},
 practice_checkins:{key:'local_date',types:{status:'string',minutes:'integer?',lesson_id:'string?',timezone_at_entry:'string'}},
 personal_plans:{key:'id',types:{source:'string',schema_version:'integer',level_band:'string',plan_snapshot:'object',check_score:'integer?',completed_at:'timestamp?',legacy_id:'string?'}},
 academy_attempts:{key:'id',event:true,types:{client_event_id:'uuid',lesson_id:'string',skill:'string',level_band:'string',score:'integer',occurred_at:'timestamp',content_version:'string',lesson_snapshot:'object',conditions:'object?'}},
 skill_assessments:{key:'id',event:true,types:{client_event_id:'uuid',assessment_type:'string',scale:'integer',scores:'object',level_band:'string?',occurred_at:'timestamp',average:'number?',ready:'boolean?'}},
 training_entries:{key:'id',event:true,types:{client_event_id:'uuid',plan_id:'uuid',exercise_id:'string',skill:'string',level_band:'string',kind:'string',hits:'integer',attempts:'integer',note:'string',conditions:'object?',occurred_at:'timestamp'}},
 match_records:{key:'id',event:true,types:{client_event_id:'uuid',mode:'string',ours:'integer',theirs:'integer',focus:'string',note:'string',doubles_issue:'string?',occurred_at:'timestamp'}},
 legacy_score_snapshots:{key:'id',types:{source_namespace:'string',source_key:'string',score:'integer',source_date:'timestamp?'}}
};
// Plans first: entries and the selection may point at a plan added in the same run.
const ORDER=['profiles','user_preferences','personal_plans','user_selections','practice_checkins','academy_attempts','skill_assessments','training_entries','match_records','legacy_score_snapshots'];
const BOOKKEEPING=new Set(['legacy_imports','legacy_import_items']);
const TIMES=new Set(['occurred_at','completed_at','source_date']);

function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(object(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v)}
async function hash(v){const data=typeof v==='string'?v:canonical(v);return [...new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))].map(n=>n.toString(16).padStart(2,'0')).join('')}
async function eventId(owner,fingerprint,path){const h=await hash([owner,fingerprint,path]);return h.slice(0,8)+'-'+h.slice(8,12)+'-8'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32)}
function timestamp(v){return typeof v==='string'&&v.length<=40&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/.test(v)&&Number.isFinite(Date.parse(v))}
function typed(value,type){
 if(value===null)return type.endsWith('?');
 const t=type.replace('?','');
 if(t==='integer')return Number.isSafeInteger(value)&&value>=-2147483648&&value<=2147483647;
 if(t==='number')return typeof value==='number'&&Number.isFinite(value);
 if(t==='uuid')return typeof value==='string'&&UUID.test(value);
 if(t==='timestamp')return timestamp(value);
 if(t==='object')return object(value);
 return typeof value===t&&(t!=='string'||value.length<=100000&&!value.includes('\u0000'));
}
/** The payload the server accepts for this kind, taken from an exported row (server-only columns are left out). */
function payloadOf(kind,row){
 const spec=SPEC[kind],payload={};
 for(const [field,type] of Object.entries(spec.types)){
  if(!Object.hasOwn(row,field)){if(type.endsWith('?'))continue;fail('missing_fields')}
  if(!typed(row[field],type))fail('invalid_field');
  payload[field]=row[field];
 }
 if(new TextEncoder().encode(JSON.stringify(payload)).length>256*1024)fail('payload_too_large');
 return payload;
}
function keyOf(kind,row){
 const spec=SPEC[kind];
 if(spec.key==='self')return 'self';
 if(spec.key==='local_date'){const d=row.local_date;if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)fail('invalid_key');return d}
 if(typeof row.id!=='string'||!UUID.test(row.id))fail('invalid_key');return row.id.toLowerCase();
}
const sameValue=(a,b,field)=>TIMES.has(field)&&typeof a==='string'&&typeof b==='string'?Date.parse(a)===Date.parse(b):canonical(a??null)===canonical(b??null);
/** True when the account row already holds this payload (ids and plan links aside). */
function sameContent(payload,row,skip=[]){return Object.keys(payload).every(f=>skip.includes(f)||sameValue(payload[f],row[f],f))}

function parse(text){
 if(typeof text!=='string')fail('invalid_file');
 if(new TextEncoder().encode(text).length>MAX_BYTES)fail('source_limit');
 let data;try{data=JSON.parse(text)}catch(_){fail('malformed_json')}
 legacy.uniqueKeys(text);
 if(!object(data)||data.app!=='PickleUp'||data.kind!=='account-export')fail('not_account_export');
 if(data.schemaVersion!==1)fail('unsupported_version');
 if(!object(data.account)||typeof data.account.id!=='string'||!UUID.test(data.account.id)||!object(data.data))fail('invalid_file');
 if(data.videoAnalyses!=null&&!Array.isArray(data.videoAnalyses))fail('invalid_file');
 return data;
}
/** Reads the file header only: which account, when, how many rows. Never throws for a readable export. */
function inspect(text){
 const data=parse(text);
 const counts=Object.fromEntries(Object.entries(data.data).map(([k,v])=>[k,Array.isArray(v)?v.length:0]));
 return {accountId:data.account.id.toLowerCase(),exportedAt:typeof data.exportedAt==='string'?data.exportedAt:null,appVersion:typeof data.appVersion==='string'?data.appVersion:null,counts,videoAnalyses:Array.isArray(data.videoAnalyses)?data.videoAnalyses.length:0};
}

/** What a checkpoint of this file is stored under (same file → same import, on any device of the account). */
async function identity(text,{owner,data=parse(text)}={}){
 return {fileHash:await hash(text),fingerprint:await hash(['account-export-1',String(owner).toLowerCase(),data.data,data.videoAnalyses??null]),adapterVersion:VERSION};
}
/** Builds the plan. `remote` is import-controller.remote(): [{kind,key,row}] of the account, tombstones included. */
async function prepare(text,{owner,remote=[]}={}){
 if(typeof owner!=='string'||!UUID.test(owner))fail('auth_required');
 owner=owner.toLowerCase();
 if(!Array.isArray(remote)||remote.some(r=>!r||typeof r.kind!=='string'||typeof r.key!=='string'||!object(r.row)||r.row.user_id!==owner||typeof r.row.revision!=='string'||!/^(0|[1-9][0-9]*)$/.test(r.row.revision)))fail('invalid_remote');
 const data=parse(text);
 if(data.account.id.toLowerCase()!==owner)fail('owner_mismatch');
 const {fileHash,fingerprint}=await identity(text,{owner,data});
 const byKey=new Map(remote.map(r=>[r.kind+':'+r.key,r]));
 const live=kind=>remote.filter(r=>r.kind===kind&&!r.row.deleted_at);
 const rows=[];
 const push=row=>{if(rows.length>=MAX_ROWS)fail('source_limit');rows.push(row)};
 // Where each plan of the file ends up in the account: an existing plan id, or the path of the plan this run adds.
 const plans=new Map();
 const kinds=[...ORDER.filter(k=>Object.hasOwn(data.data,k)),...Object.keys(data.data).filter(k=>!ORDER.includes(k)).sort()];
 for(const kind of kinds){
  const list=data.data[kind];
  if(!SPEC[kind]){
   const n=Array.isArray(list)?list.length:1;
   for(let i=0;i<n;i++)push({group:kind,path:kind+'['+i+']',disposition:'local_only',reason:BOOKKEEPING.has(kind)?'import_record':'unknown_kind'});
   continue;
  }
  if(!Array.isArray(list)){push({group:kind,path:kind,disposition:'invalid',reason:'invalid_array'});continue}
  const seen=new Set();
  const one=async(source,index)=>{
   const row={group:kind,path:kind+'['+index+']',disposition:'invalid',reason:'invalid_row'};
   try{
    if(!object(source))fail('invalid_row');
    if(source.user_id!==owner)fail('owner_mismatch_row');
    const key=keyOf(kind,source);row.path=kind+'/'+key;
    if(seen.has(key))fail('duplicate_row');seen.add(key);
    const payload=payloadOf(kind,source),spec=SPEC[kind];
    const existing=byKey.get(kind+':'+key);
    if(kind==='personal_plans'){
     if(existing&&!existing.row.deleted_at){plans.set(key,{id:existing.key});row.disposition='local_only';row.reason=sameContent(payload,existing.row)?'already_in_account':'account_differs';push(row);return}
     if(existing){row.disposition='local_only';row.reason='deleted_in_account';push(row);return}
     const twin=live(kind).find(r=>r.row.source===payload.source&&canonical(r.row.plan_snapshot)===canonical(payload.plan_snapshot));
     if(twin){plans.set(key,{id:twin.key});row.disposition='local_only';row.reason='already_in_account';push(row);return}
     plans.set(key,{path:row.path});
     Object.assign(row,{disposition:'ready',reason:null,kind,key:null,payload,mode:'apply',expectedRevision:'0',dependencies:[]});push(row);return;
    }
    // A link to a plan: kept when the plan is (or will be) in the account, otherwise the row cannot be restored.
    const link=(field)=>{
     const id=payload[field];if(id==null)return;
     const target=plans.get(id.toLowerCase());
     if(target?.id){payload[field]=target.id;return}
     if(target?.path){payload[field]={$ref:target.path};row.dependencies.push(target.path);return}
     const there=byKey.get('personal_plans:'+id.toLowerCase());
     if(there&&!there.row.deleted_at){payload[field]=there.key;return}
     fail('orphan_plan');
    };
    row.dependencies=[];
    if(spec.event){
     if(existing){row.disposition='local_only';row.reason=existing.row.deleted_at?'deleted_in_account':'already_in_account';push(row);return}
     if(live(kind).some(r=>r.row.client_event_id===payload.client_event_id)){row.disposition='local_only';row.reason='already_in_account';push(row);return}
     if(kind==='training_entries')link('plan_id');
     // Same event under another id (e.g. added by an earlier re-import): an entry linked to a plan this run adds is new.
     const fresh=object(payload.plan_id);
     if(!fresh&&live(kind).some(r=>sameContent(payload,r.row,['client_event_id']))){row.disposition='local_only';row.reason='already_in_account';push(row);return}
     payload.client_event_id=await eventId(owner,fingerprint,row.path);
     Object.assign(row,{disposition:'ready',reason:null,kind,key:null,payload,mode:'apply',expectedRevision:'0'});push(row);return;
    }
    if(kind==='legacy_score_snapshots'){
     if(existing||live(kind).some(r=>sameContent(payload,r.row))){row.disposition='local_only';row.reason=existing?.row.deleted_at?'deleted_in_account':'already_in_account';push(row);return}
     Object.assign(row,{disposition:'ready',reason:null,kind,key:null,payload,mode:'apply',expectedRevision:'0'});push(row);return;
    }
    // Singletons and check-in days: added only when the account has none; never replaced or merged.
    if(existing){
     if(existing.row.deleted_at){row.disposition='local_only';row.reason='deleted_in_account';push(row);return}
     const comparable=kind==='user_selections'&&payload.selected_personal_plan_id?{...payload,selected_personal_plan_id:plans.get(payload.selected_personal_plan_id.toLowerCase())?.id||payload.selected_personal_plan_id}:payload;
     row.disposition='local_only';row.reason=sameContent(comparable,existing.row)?'already_in_account':'account_differs';push(row);return;
    }
    if(kind==='user_selections')link('selected_personal_plan_id');
    Object.assign(row,{disposition:'ready',reason:null,kind,key:spec.key==='self'?'self':key,payload,mode:'apply',expectedRevision:'0'});push(row);
   }catch(error){
    if(!(error instanceof ImportError)&&!(error?.name==='ImportError'))throw error;
    row.disposition='invalid';row.reason=error.code||'invalid_row';delete row.payload;push(row);
   }
  };
  for(const [index,source] of list.entries())await one(source,index);
 }
 if(Array.isArray(data.videoAnalyses))data.videoAnalyses.forEach((_,i)=>push({group:'video_analyses',path:'videoAnalyses['+i+']',disposition:'local_only',reason:'video_not_restored'}));
 // An entry that waits for a plan which itself could not be added is quarantined too, never sent half-linked.
 let changed=true;
 while(changed){changed=false;const ready=new Set(rows.filter(r=>r.disposition==='ready').map(r=>r.path));for(const row of rows)if(row.disposition==='ready'&&row.dependencies.some(p=>!ready.has(p))){row.disposition='invalid';row.reason='orphan_plan';changed=true}}
 const counts={ready:0,invalid:0,unresolved:0,local_only:0};for(const row of rows)counts[row.disposition]++;
 const items=rows.filter(r=>r.disposition==='ready').map(r=>({source_path:r.path,kind:r.kind,entity_key:r.key,expected_revision:r.expectedRevision,payload:r.payload,mode:r.mode,dependencies:r.dependencies}));
 const decisions=rows.map(r=>({path:r.path,disposition:r.disposition,reason:r.reason||null,mode:r.mode||null,expected_revision:r.expectedRevision||null,target:r.key??null}));
 const binding={owner,fingerprint,fileHash,adapterVersion:VERSION,selected:[],timezone:'',counts,items,decisions,sourceCount:rows.length,format:FORMAT};
 return {...binding,rows:rows.map(({group,path,disposition,reason})=>({group,path,disposition,reason})),manifestHash:await hash(binding)};
}
/** Per-kind tally for the preview: what is added, already there, kept as in the account, left out. */
function summarize(plan){
 const out={};
 for(const row of plan.rows){const k=out[row.group]||(out[row.group]={add:0,already:0,differs:0,deleted:0,invalid:0,skipped:0});
  if(row.disposition==='ready')k.add++;else if(row.reason==='already_in_account')k.already++;else if(row.reason==='account_differs')k.differs++;else if(row.reason==='deleted_in_account')k.deleted++;else if(row.disposition==='invalid')k.invalid++;else k.skipped++}
 return out;
}
const api=Object.freeze({VERSION,FORMAT,MAX_BYTES,MAX_ROWS,SPEC,prepare,inspect,identity,summarize,hash,ImportError});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PickleUpAccountImportCore=api;
})(typeof window==='undefined'?globalThis:window);
