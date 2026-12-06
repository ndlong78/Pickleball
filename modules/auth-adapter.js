/* Auth owns sessions; training data remains guest/device-only in PR1b. */
(function(root){
"use strict";
function createGuardedFetch(getGeneration,fetcher=(...args)=>root.fetch(...args)){
 return async(...args)=>{
  const stamp=getGeneration(),response=await fetcher(...args),body=await response.arrayBuffer();
  if(stamp!==getGeneration())throw Error("Session changed");
  // Fetch forbids a body on 204/205/304, even a zero-byte ArrayBuffer. GoTrue
  // returns 204 for logout; throwing here prevents SDK storage/broadcast cleanup.
  const noBody=[204,205,304].includes(response.status);
  return new Response(noBody?null:body,{status:response.status,statusText:response.statusText,headers:response.headers});
 };
}
/* Offline hold (ADR-0010): when the access token has expired and the SDK could not refresh it because the network is
   unreachable, keep the owner that Supabase still stores on this device so on-device account work (cache + outbox)
   continues on court. No token is used while held: private RPCs answer network_error and nothing reaches the server
   until the SDK refreshes. A definitive refresh failure (SIGNED_OUT, non-network error) still signs the user out.
   storedIdentity() reads only the SDK's own stored session; without it the adapter behaves as before (hides). */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const networkFailure=error=>error?.name==="AuthRetryableFetchError"||error?.status===0||/fetch|network/i.test(String(error?.message||""));
function readStoredIdentity(storage,key){
 try{const raw=storage?.getItem(key);if(!raw)return null;const value=JSON.parse(raw),user=value?.user;
  return user&&typeof user.id==="string"&&UUID.test(user.id)&&typeof value.refresh_token==="string"&&value.refresh_token?{id:user.id,email:typeof user.email==="string"?user.email:"",expiresAt:Number.isSafeInteger(value.expires_at)?value.expires_at:0}:null}catch(_){return null}
}
function createAuthAdapter(client,{rpcTransport,allowSignup=true,storedIdentity=()=>null}={}){
 let generation=0,session=null,stopped=false,held=false;
 const listeners=new Set(),controllers=new Set();
 let state={status:"restoring",user:null,error:null,offline:false};
 const publish=()=>listeners.forEach(fn=>fn({...state}));
 function invalidate(){generation++;for(const c of controllers)c.abort();controllers.clear()}
 function accept(next){
  if(stopped)return;
  if(state.status!=="restoring"&&!state.error&&next?.user.id===session?.user.id&&next?.access_token===session?.access_token)return;
  invalidate();session=next;held=false;
  state={status:next?"authenticated":"guest",user:next?{id:next.user.id,email:next.user.email}:null,error:null,offline:false};publish();
 }
 // Returns true when the device-stored owner is kept for offline work. Never switches to a different account.
 function hold(){
  if(stopped)return false;
  const id=storedIdentity();
  if(!id||state.status==="authenticated"&&state.user?.id!==id.id)return false;
  if(held&&state.user?.id===id.id)return true;
  invalidate();held=true;session={user:{id:id.id,email:id.email},access_token:null,expires_at:0};
  state={status:"authenticated",user:{id:id.id,email:id.email},error:null,offline:true};publish();return true;
 }
 // Ask the SDK to refresh now (on expiry or when the network returns); its events decide the outcome.
 let lastRefresh=0;
 function refresh(){
  if(stopped||Date.now()-lastRefresh<10000)return;lastRefresh=Date.now();
  try{client.auth.getSession().then(({data,error})=>{if(stopped||!held)return;if(data?.session)accept(data.session);else if(!(error&&networkFailure(error)))accept(null)},()=>{})}catch(_){}
 }
 const subscription=client.auth.onAuthStateChange((event,next)=>{
  // The SDK reports INITIAL_SESSION as null when an offline refresh failed; getSession() below decides that case.
  if(!next&&event==="INITIAL_SESSION"&&(state.status==="restoring"||held))return;
  accept(next);
 }).data.subscription;
 const expiryTimer=setInterval(()=>{if(!held&&session?.expires_at*1000<=Date.now()){if(hold())refresh();else accept(null)}},1000);
 // Fast path: the SDK retries an offline refresh for ~30 s before reporting it. A stored session that is already
 // (or about to be) expired is held at once; the getSession() result below then confirms, replaces or ends it.
 // `ready` resolves when the first state is known: the SDK's answer, or an early hold (runtimes wait on it).
 let settle;const decided=new Promise(r=>settle=r);
 const early=storedIdentity();
 if(early&&early.expiresAt*1000<=Date.now()+90000&&hold())settle();
 const initial=generation;
 const restored=client.auth.getSession().then(({data,error})=>{
  if(initial!==generation&&!held)return;
  if(error&&networkFailure(error)&&hold())return;
  accept(error?null:data.session);if(error){state.error="Không khôi phục được phiên. Hãy đăng nhập lại.";publish()}
 }).catch(()=>{if(initial===generation)accept(null)}).finally(()=>settle());
 const ready=decided;
 async function requestOtp(email,signup){
  if(signup&&!allowSignup)return {error:"Đăng ký mới chưa được mở. Hãy dùng tài khoản thử đã được cấp."};
  const stamp=generation;
  try{const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:signup}});return stamp===generation?{error:message(error)}:{stale:true}}catch(_){return {error:"Lỗi mạng. Kiểm tra kết nối rồi thử lại."}}
 }
 async function verify(email,token){
  const stamp=generation;
  try{const {error}=await client.auth.verifyOtp({email,token,type:"email"});return {error:message(error),stale:!!error&&stamp!==generation}}catch(_){return {error:"Lỗi mạng. Kiểm tra kết nối rồi thử lại."}}
 }
 async function logout(){
  // Clear private DOM before waiting for network/revocation. SDK clears persisted
  // session and broadcasts SIGNED_OUT to sibling tabs on successful local signout.
  accept(null);
  try{const {error}=await client.auth.signOut({scope:"local"});if(error){state.error="Chưa thu hồi được phiên. Kết nối mạng rồi đăng xuất lại.";publish();return {error:state.error}}return {}}catch(_){state.error="Chưa đăng xuất được. Hãy kết nối mạng và thử lại.";publish();return {error:state.error}}
 }
 async function privateRead(){
  const stamp=generation,user=session?.user.id;
  if(!user)return {status:"auth_required"};
  if(held){refresh();return {status:"network_error"}}
  const controller=new AbortController();controllers.add(controller);
  try{
   const {data,error}=await client.rpc("pull_changes",{p_after_revision:"0",p_limit:1,p_protocol_version:1}).abortSignal(controller.signal);
   if(stamp!==generation||user!==session?.user.id)return {status:"stale"};
   if(error)return {status:"network_error"};
   return data;
  }catch(_){return {status:stamp!==generation?"stale":"network_error"}}finally{controllers.delete(controller)}
 }
 async function privateRpc(owner,method,args){
  const stamp=generation,pinned=session;
  if(!pinned||owner!==pinned.user.id)return {status:"auth_required"};
  if(held){refresh();return {status:"network_error"}}
  if(pinned.expires_at*1000<=Date.now())return {status:"auth_required"};
  const body=structuredClone(args),controller=new AbortController();controllers.add(controller);
  try{
   if(!rpcTransport)return {status:"unavailable"};
   const result=await rpcTransport(method,body,pinned.access_token,controller.signal);
   return stamp===generation&&session?.user.id===owner?result:{status:"stale"};
  }catch(_){return {status:stamp===generation?"network_error":"stale"}}finally{controllers.delete(controller)}
 }
 // Server deletes only auth.uid() and only right after an email-code sign-in (amr < 10 min).
 async function deleteAccount(owner){
  if(!session||owner!==session.user.id)return {status:"auth_required"};
  const result=await privateRpc(owner,"delete_own_account",{p_confirmation:"delete-own-account-v1"});
  return ["deleted","reauth_required","auth_required","invalid","stale","network_error","unavailable"].includes(result?.status)?{status:result.status}:{status:"invalid"};
 }
 function importRpc(owner,method,args){return ['pull_changes','begin_import','import_batch','finish_import','get_import_status'].includes(method)?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 function syncRpc(owner,method,args){return ['prepare_sync','apply_sync_operation','pull_changes'].includes(method)?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 function planRpc(owner,method,args){return ['prepare_sync','apply_plan_operation','pull_changes'].includes(method)?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 function eventRpc(owner,method,args){return ['prepare_sync','apply_event_operation','pull_changes'].includes(method)?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 // V5.38 video analysis store (ADR-0007): summaries only, separate from the sync log.
 function videoRpc(owner,method,args){return ['record_video_analysis','list_video_analyses','delete_video_analysis'].includes(method)?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 // V5.46 CMS access (ADR-0014): one read-only question, "is this account a content admin?".
 function cmsRpc(owner,method,args){return method==='cms_access'?privateRpc(owner,method,args):Promise.resolve({status:"invalid"})}
 function message(error){
  if(!error)return null;
  if(error.status===429||error.code==="over_email_send_rate_limit")return "Gửi quá nhiều mã. Vui lòng chờ rồi thử lại.";
  if(error.code==="otp_expired"||error.status===403)return "Mã sai hoặc đã hết hạn. Kiểm tra mã hoặc yêu cầu mã mới.";
  if(error.code==="signup_disabled")return "Đăng ký mới đang tạm đóng. Tài khoản đã có vẫn đăng nhập được.";
  if(error.code==="otp_disabled"||/signups not allowed/i.test(String(error.message||"")))return allowSignup?"Email này chưa có tài khoản. Tích “Đăng ký tài khoản mới nếu chưa có” rồi gửi lại mã.":"Email này chưa có tài khoản được cấp.";
  return "Không thực hiện được. Kiểm tra kết nối hoặc thử lại sau.";
 }
 return {getGeneration:()=>generation,ready,refresh:()=>{if(held)refresh()},requestOtp,verify,logout,privateRead,deleteAccount,importRpc,syncRpc,eventRpc,planRpc,videoRpc,cmsRpc,subscribe(fn){listeners.add(fn);fn({...state});return ()=>listeners.delete(fn)},destroy(){stopped=true;clearInterval(expiryTimer);invalidate();subscription.unsubscribe();listeners.clear()}};
}
async function connect(config){
 if(!config?.enabled||!root.PickleUpAuthOrigin?.allowed(root.location,config.url))throw Error("Auth origin disabled");
 const url=new URL(config.url);
 if(url.protocol!=="https:"&&!(url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)))throw Error("Invalid Auth URL");
 if(!config.publishableKey.startsWith("sb_publishable_"))throw Error("Publishable key required");
 if(url.username||url.password||url.search||url.hash||!["","/"].includes(url.pathname))throw Error("Invalid Auth URL");
 if(!root.PickleUpCacheMaintenanceHost)throw Error('Auth maintenance gate missing');
 await root.PickleUpCacheMaintenanceHost.authGate();
 const {createClient}=await import("../vendor/supabase.js");
 let adapter;
 const guardedFetch=createGuardedFetch(()=>adapter?.getGeneration());
 adapter=createAuthAdapter(createClient(config.url,config.publishableKey,{global:{fetch:guardedFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"pickleup_auth_v6"}}),{allowSignup:config.allowSignup===true,storedIdentity:()=>readStoredIdentity(root.localStorage,"pickleup_auth_v6"),rpcTransport:async(method,args,token,signal)=>{
  // Pin the token captured for this request. Never let an A request acquire B's
  // token from an async SDK auth lookup after an account switch.
  const response=await fetch(config.url.replace(/\/$/,"")+"/rest/v1/rpc/"+method,{method:"POST",signal,headers:{apikey:config.publishableKey,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(args)});
  if(!response.ok)return {status:response.status===401||response.status===403?"auth_required":response.status===400||response.status===404||response.status===422?"invalid":"network_error"};
  const text=await response.text();if(new TextEncoder().encode(text).length>16*1024*1024)return {status:"limit_exceeded"};
  return JSON.parse(text);
 }});
 // Network back: let the SDK refresh a held session right away instead of waiting for its next tick.
 root.addEventListener?.("online",()=>adapter.refresh());
 return adapter;
}
let shared,sharedConfig;
function getShared(config){if(!config?.enabled)return Promise.reject(Error("Auth disabled"));const identity=config.url+"|"+config.publishableKey+"|"+(config.allowSignup===true);if(shared&&identity!==sharedConfig)return Promise.reject(Error("Auth configuration changed; reload required"));if(!shared){sharedConfig=identity;shared=connect(config).catch(error=>{shared=null;sharedConfig=null;throw error})}return shared}
root.PickleUpAuth={createAuthAdapter,connect,getShared};
if(typeof module!=="undefined")module.exports={createAuthAdapter,createGuardedFetch,readStoredIdentity};
})(typeof window!=="undefined"?window:globalThis);
