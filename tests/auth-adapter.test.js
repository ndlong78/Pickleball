const {test}=require('node:test'),assert=require('node:assert/strict');
const {createAuthAdapter,createGuardedFetch}=require('../modules/auth-adapter.js');
test('deployment Auth config uses a complete project URL and public publishable key',()=>{
 const sandbox={window:{}};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../modules/auth-config.js'),'utf8'),sandbox,{timeout:1000});
 const config=sandbox.window.PICKLEUP_AUTH_CONFIG;
 assert.ok(config&&typeof config.enabled==='boolean','Auth enabled must be a boolean');
 assert.ok(typeof config.url==='string'&&typeof config.publishableKey==='string','Auth public fields must be strings');
 if(!config.enabled&&!config.url&&!config.publishableKey)return;
 let url;try{url=new URL(config.url)}catch(_){assert.fail('Enabled Auth URL must include https:// and a project hostname')}
 const allowed=url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname);
 assert.ok(allowed&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/','Auth URL must be a clean HTTPS project origin or local loopback');
 assert.ok(typeof config.publishableKey==='string'&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey),'Frontend requires a publishable key; never a secret or legacy JWT');
});
function fixture(){let event,resolve;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}}),signOut:async()=>({}),signInWithOtp:async()=>({error:{status:429}}),verifyOtp:async()=>({error:{code:'otp_expired'}})},rpc(){return {abortSignal:()=>new Promise(r=>resolve=r)}}};return {adapter:createAuthAdapter(client),event:(s)=>event('SIGNED_IN',s),finish:()=>resolve({data:{status:'ok',changes:[{private:'A'}]}})}}
test('guarded Auth transport preserves bodyless logout and other null-body responses',async()=>{
 for(const status of [204,205,304]){
  const transport=createGuardedFetch(()=>1,async()=>new Response(null,{status,headers:{'x-fixture':'kept'}}));
  const response=await transport('http://fixture.invalid/auth/v1/logout');
  assert.equal(response.status,status);assert.equal(response.body,null);assert.equal(response.headers.get('x-fixture'),'kept');assert.equal(await response.text(),'');
 }
});
test('guarded Auth transport keeps ordinary error JSON/status for SDK handling',async()=>{
 const transport=createGuardedFetch(()=>1,async()=>new Response('{"code":"otp_expired"}',{status:403}));
 const response=await transport('http://fixture.invalid/auth/v1/verify');assert.equal(response.status,403);assert.deepEqual(await response.json(),{code:'otp_expired'});
});
test('account generation still rejects a stale bodyless response',async()=>{
 let generation=1,finish;const transport=createGuardedFetch(()=>generation,()=>new Promise(resolve=>finish=resolve));
 const pending=transport('http://fixture.invalid/auth/v1/logout');generation=2;finish(new Response(null,{status:204}));await assert.rejects(pending,/Session changed/);
});
test('late private response from A is ignored after B signs in; logout blocks private read',async()=>{const f=fixture(),a=f.adapter;try{await a.ready;f.event({user:{id:'A'}});const pending=a.privateRead();f.event({user:{id:'B'}});f.finish();assert.equal((await pending).status,'stale');await a.logout();assert.equal((await a.privateRead()).status,'auth_required')}finally{a.destroy()}});
test('rate limit and expired OTP produce safe messages',async()=>{const {adapter:a}=fixture();try{await a.ready;assert.match((await a.requestOtp('x',true)).error,/quá nhiều/);assert.match((await a.verify('x','x')).error,/hết hạn/)}finally{a.destroy()}});
test('expired session hides account while refresh is unavailable',async()=>{const f=fixture(),a=f.adapter;let state;const unsubscribe=a.subscribe(s=>state=s);try{await a.ready;f.event({user:{id:'A'},expires_at:Math.floor(Date.now()/1000)-1});await new Promise(resolve=>setTimeout(resolve,1100));assert.equal(state.status,'guest');assert.equal(state.user,null);assert.equal((await a.privateRead()).status,'auth_required')}finally{unsubscribe();a.destroy()}});
test('duplicate INITIAL_SESSION guest event does not invalidate pending OTP',async()=>{const f=fixture(),a=f.adapter;try{await a.ready;const generation=a.getGeneration();f.event(null);assert.equal(a.getGeneration(),generation)}finally{a.destroy()}});
test('import transport pins A token and aborts/ignores delayed response after switching B',async()=>{
 let event,finish,received;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const a=createAuthAdapter(client,{rpcTransport:(method,args,token,signal)=>{received={token,signal};return new Promise(resolve=>finish=resolve)}});try{await a.ready;event('SIGNED_IN',{user:{id:'A'},access_token:'fixture-A'});const pending=a.importRpc('A','begin_import',{fixed:'source-A'});event('SIGNED_IN',{user:{id:'B'},access_token:'fixture-B'});assert.equal(received.token,'fixture-A');assert.equal(received.signal.aborted,true);finish({status:'applied',private:'A'});assert.equal((await pending).status,'stale');assert.equal((await a.importRpc('A','begin_import',{})).status,'auth_required')}finally{a.destroy()}
});
test('fenced sync transport pins A token and has an independent method allowlist',async()=>{
 let event,finish,received;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const a=createAuthAdapter(client,{rpcTransport:(method,args,token,signal)=>{received={method,token,signal};return new Promise(resolve=>finish=resolve)}});
 try{await a.ready;event('SIGNED_IN',{user:{id:'A'},access_token:'fixture-A'});const response=a.syncRpc('A','prepare_sync',{});event('SIGNED_IN',{user:{id:'B'},access_token:'fixture-B'});finish({status:'ok'});assert.equal((await response).status,'stale');assert.equal(received.token,'fixture-A');assert.equal(received.signal.aborted,true);assert.equal((await a.importRpc('B','apply_sync_operation',{})).status,'invalid');assert.equal((await a.syncRpc('B','begin_import',{})).status,'invalid')}finally{a.destroy()}
});
test('event transport has its own capability and ignores late A data after switching to B',async()=>{
 let event,finish,received;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const adapter=createAuthAdapter(client,{rpcTransport:(method,args,token,signal)=>{received={method,token,signal,args};return new Promise(resolve=>finish=resolve)}});
 try{await adapter.ready;event('SIGNED_IN',{user:{id:'A'},access_token:'fixture-A'});const body={fixed:'request-A'},pending=adapter.eventRpc('A','apply_event_operation',body);body.fixed='changed';event('SIGNED_IN',{user:{id:'B'},access_token:'fixture-B'});finish({status:'applied'});assert.equal((await pending).status,'stale');assert.equal(received.token,'fixture-A');assert.equal(received.args.fixed,'request-A');assert.equal(received.signal.aborted,true);assert.equal((await adapter.syncRpc('B','apply_event_operation',{})).status,'invalid');assert.equal((await adapter.importRpc('B','apply_event_operation',{})).status,'invalid');assert.equal((await adapter.eventRpc('B','apply_sync_operation',{})).status,'invalid');assert.equal((await adapter.eventRpc('A','prepare_sync',{})).status,'auth_required')}finally{adapter.destroy()}
});
test('plan capability clones the request, aborts late A replies and rejects other capability methods',async()=>{
 let event,finish,received;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const adapter=createAuthAdapter(client,{rpcTransport:(method,args,token,signal)=>{received={method,args,token,signal};return new Promise(resolve=>finish=resolve)}});
 try{await adapter.ready;event('SIGNED_IN',{user:{id:'A'},access_token:'fixture-A'});const request={p_payload:{check_score:14}},pending=adapter.planRpc('A','apply_plan_operation',request);request.p_payload.check_score=1;event('SIGNED_IN',{user:{id:'B'},access_token:'fixture-B'});finish({status:'applied'});assert.equal((await pending).status,'stale');assert.equal(received.args.p_payload.check_score,14);assert.equal(received.token,'fixture-A');assert.equal(received.signal.aborted,true);
 for(const method of ['begin_import','apply_operation','apply_sync_operation','apply_event_operation'])assert.equal((await adapter.planRpc('B',method,{})).status,'invalid');
 for(const api of ['syncRpc','eventRpc','importRpc'])assert.equal((await adapter[api]('B','apply_plan_operation',{})).status,'invalid');assert.equal((await adapter.planRpc('A','prepare_sync',{})).status,'auth_required');await adapter.logout();assert.equal((await adapter.planRpc('B','pull_changes',{})).status,'auth_required');
 }finally{adapter.destroy()}
});
test('plan transport preserves HTTP200 domain outcomes instead of promoting them to acknowledgements',async()=>{
 let event,result;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const adapter=createAuthAdapter(client,{rpcTransport:async()=>result});try{await adapter.ready;event('SIGNED_IN',{user:{id:'A'},access_token:'fixture-A'});for(const status of ['applied','conflict','invalid','reset_required','upgrade_required','network_error']){result={status,epoch:'fixture-epoch'};assert.deepEqual(await adapter.planRpc('A','apply_plan_operation',{}),result)}}finally{adapter.destroy()}
});

test('a connected pilot adapter denies signup but still requests OTP for existing accounts',async()=>{
 let requests=0;
 const client={auth:{onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}}),signInWithOtp:async args=>{requests++;assert.equal(args.options.shouldCreateUser,false);return {}}}};
 const adapter=createAuthAdapter(client,{allowSignup:false});
 try{await adapter.ready;assert.ok((await adapter.requestOtp('fixture@example.invalid',true)).error);assert.equal(requests,0);assert.equal((await adapter.requestOtp('fixture@example.invalid',false)).error,null);assert.equal(requests,1)}finally{adapter.destroy()}
});

test('open signup: unknown email without the signup box gets a hint, closed project says so',async()=>{
 let reply;
 const client={auth:{onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}}),signInWithOtp:async args=>reply(args)}};
 const adapter=createAuthAdapter(client,{allowSignup:true});
 try{
  await adapter.ready;
  reply=args=>{assert.equal(args.options.shouldCreateUser,false);return {error:{status:422,code:'otp_disabled',message:'Signups not allowed for otp'}}};
  assert.match((await adapter.requestOtp('fixture@example.invalid',false)).error,/chưa có tài khoản.*Đăng ký tài khoản mới/);
  reply=args=>{assert.equal(args.options.shouldCreateUser,true);return {error:{status:422,code:'signup_disabled',message:'Signups not allowed for this instance'}}};
  assert.match((await adapter.requestOtp('fixture@example.invalid',true)).error,/Đăng ký mới đang tạm đóng/);
  reply=args=>{assert.equal(args.options.shouldCreateUser,true);return {}};
  assert.equal((await adapter.requestOtp('fixture@example.invalid',true)).error,null);
 }finally{adapter.destroy()}
});

test('deleteAccount calls only the own-account RPC with the fixed confirmation and narrows the reply',async()=>{
 let event,calls=[],reply={status:'deleted',extra:'x'};
 const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const adapter=createAuthAdapter(client,{rpcTransport:async(method,args,token)=>{calls.push({method,args,token});return reply}});
 try{
  await adapter.ready;
  assert.deepEqual(await adapter.deleteAccount('A'),{status:'auth_required'});assert.equal(calls.length,0);
  event('SIGNED_IN',{user:{id:'A',email:'a@example.invalid'},access_token:'fixture-A',expires_at:Math.floor(Date.now()/1000)+3600});
  assert.deepEqual(await adapter.deleteAccount('B'),{status:'auth_required'});assert.equal(calls.length,0);
  assert.deepEqual(await adapter.deleteAccount('A'),{status:'deleted'});
  assert.deepEqual(calls,[{method:'delete_own_account',args:{p_confirmation:'delete-own-account-v1'},token:'fixture-A'}]);
  reply={status:'reauth_required'};assert.deepEqual(await adapter.deleteAccount('A'),{status:'reauth_required'});
  reply={status:'something_else'};assert.deepEqual(await adapter.deleteAccount('A'),{status:'invalid'});
 }finally{adapter.destroy()}
});

test('videoRpc reaches only the three video RPCs with the pinned owner token',async()=>{
 let event,calls=[];
 const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}})}};
 const adapter=createAuthAdapter(client,{rpcTransport:async(method,args,token)=>{calls.push({method,args,token});return {status:'ok',rows:[]}}});
 try{
  await adapter.ready;
  assert.equal((await adapter.videoRpc('A','list_video_analyses',{})).status,'auth_required');
  event('SIGNED_IN',{user:{id:'A',email:'a@example.invalid'},access_token:'fixture-A',expires_at:Math.floor(Date.now()/1000)+3600});
  for(const method of ['record_video_analysis','list_video_analyses','delete_video_analysis'])assert.equal((await adapter.videoRpc('A',method,{p_protocol_version:1})).status,'ok');
  for(const method of ['apply_sync_operation','pull_changes','delete_own_account','begin_import'])assert.equal((await adapter.videoRpc('A',method,{})).status,'invalid');
  assert.equal((await adapter.videoRpc('B','list_video_analyses',{})).status,'auth_required');
  for(const api of ['syncRpc','eventRpc','planRpc','importRpc'])assert.equal((await adapter[api]('A','record_video_analysis',{})).status,'invalid');
  assert.deepEqual(calls.map(c=>[c.method,c.token]),[['record_video_analysis','fixture-A'],['list_video_analyses','fixture-A'],['delete_video_analysis','fixture-A']]);
 }finally{adapter.destroy()}
});

// ADR-0010 offline hold: an expired session that cannot be refreshed for lack of network keeps the device-stored owner.
const OA='11111111-1111-4111-8111-111111111111',OB='22222222-2222-4222-8222-222222222222';
const netError=()=>Object.assign(new Error('Failed to fetch'),{name:'AuthRetryableFetchError',status:0});
function offlineFixture({stored=OA,first={data:{session:null},error:netError()}}={}){
 let event;const calls=[];let next=first;
 const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>{calls.push('getSession');const r=next;return r}},rpc(){calls.push('rpc');return {abortSignal:async()=>({data:{status:'ok'}})}}};
 const transport=async()=>{calls.push('transport');return {status:'ok'}};
 const adapter=createAuthAdapter(client,{rpcTransport:transport,storedIdentity:()=>stored?{id:stored,email:'fixture@example.invalid'}:null});
 const states=[];adapter.subscribe(s=>states.push(s));
 return {adapter,states,calls,event:(...a)=>event(...a),setStored:v=>stored=v,next:v=>next=v};
}
const tick=ms=>new Promise(r=>setTimeout(r,ms));
test('offline start with an expired token keeps the stored owner for on-device work and sends nothing',async()=>{
 const f=offlineFixture();const a=f.adapter;try{
  f.event('INITIAL_SESSION',null);await a.ready;
  const s=f.states.at(-1);assert.equal(s.status,'authenticated');assert.equal(s.user.id,OA);assert.equal(s.offline,true);assert.equal(s.error,null);
  assert.ok(!f.states.some(x=>x.status==='guest'),'never flickers to guest');
  assert.equal((await a.syncRpc(OA,'apply_sync_operation',{})).status,'network_error');
  assert.equal((await a.privateRead()).status,'network_error');
  assert.ok(!f.calls.includes('transport')&&!f.calls.includes('rpc'),'no token-bearing request while held');
  f.event('TOKEN_REFRESHED',{user:{id:OA,email:'fixture@example.invalid'},access_token:'fresh',expires_at:Math.floor(Date.now()/1000)+3600});
  const back=f.states.at(-1);assert.equal(back.status,'authenticated');assert.equal(back.offline,false);
  assert.equal((await a.syncRpc(OA,'apply_sync_operation',{})).status,'ok');
 }finally{a.destroy()}
});
test('offline hold ends on SIGNED_OUT and on a definitive refresh failure; a non-network start error still signs out',async()=>{
 const f=offlineFixture();try{await f.adapter.ready;assert.equal(f.states.at(-1).offline,true);f.event('SIGNED_OUT',null);assert.equal(f.states.at(-1).status,'guest')}finally{f.adapter.destroy()}
 const g=offlineFixture();try{await g.adapter.ready;g.next({data:{session:null},error:Object.assign(new Error('Invalid Refresh Token'),{name:'AuthApiError',status:400})});
  assert.equal((await g.adapter.privateRead()).status,'network_error');await tick(10);assert.equal(g.states.at(-1).status,'guest')}finally{g.adapter.destroy()}
 const h=offlineFixture({first:{data:{session:null},error:Object.assign(new Error('Invalid Refresh Token'),{name:'AuthApiError',status:400})}});
 try{await h.adapter.ready;const s=h.states.at(-1);assert.equal(s.status,'guest');assert.match(s.error,/đăng nhập lại/)}finally{h.adapter.destroy()}
});
test('without a stored session, or with another account stored, nothing is held',async()=>{
 const f=offlineFixture({stored:null});try{await f.adapter.ready;assert.equal(f.states.at(-1).status,'guest')}finally{f.adapter.destroy()}
 const g=offlineFixture({first:{data:{session:null}}});try{await g.adapter.ready;
  g.event('SIGNED_IN',{user:{id:OA},access_token:'a',expires_at:Math.floor(Date.now()/1000)-1});g.setStored(OB);await tick(1100);
  assert.equal(g.states.at(-1).status,'guest','never switches to a different stored account');assert.ok(!g.states.some(s=>s.user?.id===OB))}finally{g.adapter.destroy()}
});
test('an online session that expires is held, refreshed, and resumes with the new token',async()=>{
 const f=offlineFixture({first:{data:{session:null}}});try{await f.adapter.ready;
  f.event('SIGNED_IN',{user:{id:OA,email:'fixture@example.invalid'},access_token:'old',expires_at:Math.floor(Date.now()/1000)-1});
  f.next({data:{session:{user:{id:OA,email:'fixture@example.invalid'},access_token:'new',expires_at:Math.floor(Date.now()/1000)+3600}}});
  await tick(1100);await tick(10);
  const s=f.states.at(-1);assert.equal(s.status,'authenticated');assert.equal(s.offline,false);assert.ok(f.states.some(x=>x.offline===true));
 }finally{f.adapter.destroy()}
});
test('stored identity is read only from a well-formed SDK session',()=>{
 const {readStoredIdentity}=require('../modules/auth-adapter.js');
 const store=v=>({getItem:()=>v});
 assert.deepEqual(readStoredIdentity(store(JSON.stringify({refresh_token:'r',expires_at:1700000000,user:{id:OA,email:'e@x.y'}})),'k'),{id:OA,email:'e@x.y',expiresAt:1700000000});
 for(const bad of [null,'{bad',JSON.stringify({user:{id:OA}}),JSON.stringify({refresh_token:'r',user:{id:'not-a-uuid'}}),JSON.stringify({refresh_token:'',user:{id:OA}}),JSON.stringify([])])assert.equal(readStoredIdentity(store(bad),'k'),null);
 assert.equal(readStoredIdentity({getItem(){throw Error('blocked')}},'k'),null);
});
test('a stored session that already expired is held at once, before the SDK finishes its slow offline refresh',async()=>{
 let event,finish;const client={auth:{onAuthStateChange(fn){event=fn;return {data:{subscription:{unsubscribe(){}}}}},getSession:()=>new Promise(r=>finish=r)}};
 const a=createAuthAdapter(client,{storedIdentity:()=>({id:OA,email:'fixture@example.invalid',expiresAt:Math.floor(Date.now()/1000)-60})});
 let state;a.subscribe(s=>state=s);
 try{
  assert.equal(state.status,'authenticated');assert.equal(state.offline,true);
  event('INITIAL_SESSION',null);assert.equal(state.status,'authenticated','late null INITIAL_SESSION ignored while held');
  finish({data:{session:{user:{id:OA,email:'fixture@example.invalid'},access_token:'new',expires_at:Math.floor(Date.now()/1000)+3600}}});await a.ready;
  assert.equal(state.offline,false);assert.equal(state.user.id,OA);
 }finally{a.destroy()}
});
