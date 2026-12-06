/* V5.41 (plan G6) — download everything the signed-in account has on the server as one JSON file.
 * Reads only, through the same RPCs the app already uses: pull_changes (all synced kinds, every page) and
 * list_video_analyses (every page). Keeps the latest revision of each record, leaves tombstoned records out (counted),
 * and checks every row belongs to the account. Not an import format; the file says so. */
(function(root){
"use strict";
const DECIMAL=/^(0|[1-9][0-9]{0,18})$/,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
class ExportError extends Error{constructor(code){super(code);this.code=code;this.name="ExportError"}}
const fail=code=>{throw new ExportError(code)};
const PASS=new Set(["auth_required","stale","network_error","unavailable","upgrade_required","limit_exceeded","reset_required"]);

async function pullAll(auth,owner,{pageSize=200,maxPages=201,maxBytes=16*1024*1024}){
 let after="0",high=null,epoch=null,bytes=0;const latest=new Map();
 for(let index=0;index<maxPages;index++){
  const page=await auth.importRpc(owner,"pull_changes",{p_after_revision:after,p_limit:pageSize,p_high_water:high,p_epoch:epoch,p_protocol_version:1});
  if(page?.status!=="ok")fail(PASS.has(page?.status)?page.status:"invalid_response");
  bytes+=JSON.stringify(page).length;if(bytes>maxBytes)fail("limit_exceeded");
  if(!DECIMAL.test(page.high_water)||!DECIMAL.test(page.next_revision)||typeof page.has_more!=="boolean"||!Array.isArray(page.changes)||page.changes.length>pageSize)fail("invalid_response");
  if(high!==null&&(page.high_water!==high||page.epoch!==epoch))fail("reset_required");
  high=page.high_water;epoch=page.epoch;
  for(const change of page.changes){
   const row=change?.row;
   if(!row||typeof row!=="object"||row.user_id!==owner||typeof change.entity_kind!=="string"||typeof change.entity_key!=="string"||!DECIMAL.test(change.server_revision||""))fail("invalid_response");
   const key=change.entity_kind+"\u0000"+change.entity_key,prev=latest.get(key);
   if(!prev||BigInt(change.server_revision)>BigInt(prev.server_revision))latest.set(key,{kind:change.entity_kind,server_revision:change.server_revision,row});
  }
  if(!page.has_more)return {latest,highWater:high};
  if(page.next_revision===after)fail("invalid_response");
  after=page.next_revision;
 }
 fail("limit_exceeded");
}

async function videoAll(auth,owner,{pageSize=200,maxPages=20}){
 if(typeof auth.videoRpc!=="function")return {rows:[],available:false};
 const rows=[],seen=new Set();let before=null;
 for(let index=0;index<maxPages;index++){
  const page=await auth.videoRpc(owner,"list_video_analyses",{p_limit:pageSize,p_before:before,p_protocol_version:1});
  // A server without the video store (ADR-0007 not installed) still exports everything else.
  if(page?.status==="invalid"&&index===0)return {rows:[],available:false};
  if(page?.status!=="ok"||!Array.isArray(page.rows))fail(PASS.has(page?.status)?page.status:"invalid_response");
  for(const r of page.rows){if(!r||typeof r.id!=="string"||seen.has(r.id))continue;seen.add(r.id);rows.push(r)}
  if(page.rows.length<pageSize)return {rows,available:true};
  const last=page.rows[page.rows.length-1]?.occurred_at;if(typeof last!=="string"||last===before)fail("invalid_response");
  before=last;
 }
 fail("limit_exceeded");
}

/** Builds the export object. `now` and options are injectable for tests. */
async function build({auth,owner,now=new Date(),version=root.PICKLEUP_BUILD||null,options={}}={}){
 if(!auth||typeof auth.importRpc!=="function"||!UUID.test(owner||""))fail("auth_required");
 const {latest,highWater}=await pullAll(auth,owner,options);
 const data={},deleted={};
 for(const {kind,row} of latest.values()){
  if(row.deleted_at){deleted[kind]=(deleted[kind]||0)+1;continue}
  (data[kind]=data[kind]||[]).push(row);
 }
 for(const k of Object.keys(data))data[k].sort((a,b)=>String(a.id??a.local_date??"").localeCompare(String(b.id??b.local_date??"")));
 const video=await videoAll(auth,owner,options);
 const counts=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length]));
 return {
  app:"PickleUp",kind:"account-export",schemaVersion:1,exportedAt:new Date(now).toISOString(),appVersion:version,
  account:{id:owner},serverRevision:highWater,
  note:"Bản sao dữ liệu tài khoản tại thời điểm tải, Nhập lại được qua Dữ liệu → Tài khoản → Nhập lại tệp dữ liệu tài khoản: chỉ thêm bản ghi đang thiếu; số đo video chỉ thêm lại khi bạn chọn riêng. Bản ghi đã xóa không có trong tệp (chỉ đếm). Video không bao giờ được lưu nên không có trong tệp.",
  counts,deletedNotIncluded:deleted,
  data,
  videoAnalyses:video.available?video.rows:null
 };
}
function fileName(now=new Date()){const d=new Date(now);return "pickleup-tai-khoan-"+d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")+".json"}
const api=Object.freeze({build,fileName,videoAll,ExportError});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PickleUpAccountExport=api;
})(typeof window==="undefined"?globalThis:window);
