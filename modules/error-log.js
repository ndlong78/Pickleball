/* PickleUp V5.41.2 (docs/PLAN_NEXT.md B2) — local log of uncaught errors for device QA reports.
 * Loaded early in the shell so it sees errors from every later script. Keeps at most 20 entries in sessionStorage
 * (this tab only, gone when the tab closes; memory if sessionStorage is blocked). Nothing is sent anywhere.
 * Every text is redacted before it is stored: e-mail addresses, JWTs, Supabase keys, UUIDs, long tokens and URL
 * queries/hashes never reach the log. Not user data: it is not part of backups, sync or the account. Never throws. */
(function(root){
"use strict";
const KEY="pickleup_error_log_v1",MAX=20,MESSAGE=300,STACK=1200,FRAMES=8,HOLD_MS=800;
let memory=[];

const URL_RE=/\b(?:https?|blob|file):\/\/[^\/\s)'"]*(\/[^\s?#)'":]*)?(?:\?[^\s#)'":]*)?(?:#[^\s)'"]*)?/gi;
const REDACT=[
 [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[email]"],
 [/eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]*)?/g,"[token]"],
 [/sb_(?:publishable|secret)_[A-Za-z0-9_-]*/g,"[key]"],
 [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,"[uuid]"],
 [/\b(access_token|refresh_token|token|apikey|api_key|key|code|otp|password|email)(["']?\s*[:=]\s*["']?)[^\s&"',}]+/gi,"$1$2[redacted]"],
 [/[A-Za-z0-9_-]{32,}/g,"[token]"]
];
/** Removes origins, queries and anything that looks personal or secret; caps the length. */
function redact(value,limit=MESSAGE){
 let text=String(value??"").replace(URL_RE,(_,path)=>path||"/");
 for(const [re,to] of REDACT)text=text.replace(re,to);
 return text.length>limit?text.slice(0,limit-1)+"…":text;
}
/** Message for a thrown value without serialising objects (they may hold training or account data). */
function describe(reason){
 if(reason&&typeof reason==="object"&&typeof reason.message==="string"){
  const code=typeof reason.code==="string"&&reason.code.length<=40?" ["+reason.code+"]":"";
  return String(reason.name||"Error")+": "+reason.message+code;
 }
 if(typeof reason==="string")return reason;
 if(reason&&typeof reason==="object"){const code=typeof reason.code==="string"&&reason.code.length<=40?" ["+reason.code+"]":"";return "("+(reason.constructor?.name||"Object")+")"+code}
 return String(reason);
}
function stackOf(reason){
 const s=reason&&typeof reason.stack==="string"?reason.stack:"";
 return s?redact(s.split("\n").slice(0,FRAMES).map(x=>x.trim()).join("\n"),STACK):"";
}
function route(env){
 try{const p=new URLSearchParams(env.location?.search||"").get("page");return p&&/^[a-z]{1,20}$/.test(p)?p:"home"}catch(_){return "?"}
}
const valid=e=>e&&typeof e==="object"&&typeof e.t==="string"&&typeof e.kind==="string"&&typeof e.message==="string"&&Number.isInteger(e.count);
function read(env=root){
 try{
  const raw=env.sessionStorage?.getItem(KEY);
  if(raw==null)return memory.slice();
  const list=JSON.parse(raw);
  return Array.isArray(list)?list.filter(valid).slice(-MAX):[];
 }catch(_){return memory.slice()}
}
function write(env,list){
 memory=list.slice(-MAX);
 try{env.sessionStorage?.setItem(KEY,JSON.stringify(memory))}catch(_){}
}
/** Adds one entry; the same error repeated in a row only raises its count. */
function record(env,kind,{message,source="",line=null,col=null,stack=""}){
 try{
  const now=typeof env.now==="function"?env.now():Date.now();
  const e={t:new Date(now).toISOString(),kind,route:route(env),message:redact(message),source:redact(source,200),line:Number.isInteger(line)?line:null,col:Number.isInteger(col)?col:null,stack:stack||"",count:1};
  const list=read(env),last=list[list.length-1];
  if(last&&last.kind===e.kind&&last.message===e.message&&last.source===e.source&&last.line===e.line){last.count=Math.min(last.count+1,9999);last.t=e.t;last.route=e.route}
  else list.push(e);
  write(env,list);
 }catch(_){}
}
function install(env=root){
 if(!env||typeof env.addEventListener!=="function"||env.__pickleupErrorLog)return false;
 env.__pickleupErrorLog=true;
 // Loads that the browser cancels because the page is going away (reload, navigation) are not app errors; WebKit
 // reports each cancelled <link rel=preload> as an error and would fill the log with noise, pushing real errors out.
 // Failed loads and rejections are held briefly: if the page goes away meanwhile they were caused by leaving it
 // (cancelled loads, aborted fetches, "Module không tải được" from the loader), whichever order the browser uses.
 let leaving=false;const held=new Set();
 const wait=typeof env.setTimeout==="function"?env.setTimeout.bind(env):setTimeout,stop=typeof env.clearTimeout==="function"?env.clearTimeout.bind(env):clearTimeout;
 const later=(kind,data)=>{const id=wait(()=>{held.delete(id);if(!leaving)record(env,kind,data)},HOLD_MS);held.add(id)};
 env.addEventListener("pagehide",()=>{leaving=true;for(const id of held)stop(id);held.clear()});
 env.addEventListener("pageshow",()=>{leaving=false});
 env.addEventListener("error",event=>{
  if(leaving)return;
  const target=event?.target;
  // A failed <script>/<link>/<img> load reaches window only in the capture phase and has no message.
  if(target&&target!==env&&typeof target.tagName==="string"){
   // A failed preload/prefetch is only a hint; if the file is really missing, the <script>/<link> that uses it reports.
   if(target.tagName==="LINK"&&/\b(preload|prefetch|modulepreload)\b/i.test(String(target.rel||"")))return;
   later("resource",{message:"Không tải được "+target.tagName.toLowerCase(),source:target.src||target.href||""});return;
  }
  const err=event?.error;
  record(env,"error",{message:err?describe(err):String(event?.message||"Lỗi không rõ"),source:event?.filename||"",line:event?.lineno,col:event?.colno,stack:stackOf(err)});
 },true);
 env.addEventListener("unhandledrejection",event=>{
  if(leaving)return;
  const reason=event?.reason;
  later("promise",{message:describe(reason),stack:stackOf(reason)});
 });
 return true;
}
function clear(env=root){memory=[];try{env.sessionStorage?.removeItem(KEY)}catch(_){}}

const KIND={error:"lỗi JS",promise:"promise bị từ chối",resource:"lỗi tải tệp"};
/** Plain text for the QA report, newest last. */
function format(list){
 if(!list.length)return "Lỗi gần đây: không có lỗi nào được ghi trong tab này.";
 return "Lỗi gần đây ("+list.length+", cũ trước mới sau):\n"+list.map((e,i)=>{
  const where=e.source?" @ "+e.source+(e.line!=null?":"+e.line+(e.col!=null?":"+e.col:""):""):"";
  const head=(i+1)+". "+e.t+" ["+(KIND[e.kind]||e.kind)+", trang "+e.route+(e.count>1?", ×"+e.count:"")+"] "+e.message+where;
  return e.stack?head+"\n   "+e.stack.split("\n").join("\n   "):head;
 }).join("\n");
}

const api=Object.freeze({install,record,read,clear,format,redact,describe,KEY,MAX,KIND});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else{root.PickleUpErrorLog=api;install(root)}
})(typeof window==="undefined"?globalThis:window);
