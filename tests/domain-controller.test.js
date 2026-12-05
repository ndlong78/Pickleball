const {test}=require('node:test'),assert=require('node:assert/strict');
const {IDBFactory,IDBObjectStore}=require('fake-indexeddb');
const repo=require('../modules/data/local-repository.js'),core=require('../modules/data/domain-core.js'),domain=require('../modules/data/domain-controller.js'),pull=require('../modules/data/pull-controller.js'),sync=require('../modules/data/sync-controller.js'),{model}=require('./helpers/sync-model.cjs');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',uid=()=>crypto.randomUUID();
async function fixture(){
 const db=await repo.open({indexedDB:new IDBFactory()}),servers=new Map([A,B].map(owner=>[owner,model({owner,domainRows:true})])),listeners=new Set(),calls=[];let actor=A,intercept,enabled=true;
 const auth={subscribe(fn){listeners.add(fn);fn({status:actor?'authenticated':'guest',user:actor?{id:actor}:null});return ()=>listeners.delete(fn)},async syncRpc(owner,name,args){calls.push({owner,name,args:structuredClone(args)});const run=()=>servers.get(owner).rpc(name,args);return intercept?intercept(owner,name,args,run):run()},importRpc(owner,name,args){return this.syncRpc(owner,name,args)}};
 const controllers=[],make=(options={})=>{const c=domain.create({auth,repository:db,core,pullFactory:pull,syncFactory:sync,enabled:()=>enabled,now:()=>new Date('2026-11-01T12:00:00Z'),uuid:uid,...options});controllers.push(c);return c};
 return {db,servers,calls,make,intercept(fn){intercept=fn},disable(){enabled=false},switch(id){actor=id;for(const fn of [...listeners])fn({status:id?'authenticated':'guest',user:id?{id}:null})},close(){for(const c of controllers)c.close();db.close()}};
}
const prefRevision=c=>c.getState().projection?.prefRow?.localRevision||'0';
async function settled(c){for(let i=0;i<100;i++){if(c.getState().mode!=='loading')return;await new Promise(setImmediate)}assert.fail('source did not settle')}
function remote(server,payload,revision='0',kind='user_preferences',id='self',action='put'){return server.apply({p_operation_id:uid(),p_kind:kind,p_entity_key:id,p_action:action,p_expected_revision:revision,p_epoch:server.epoch,p_payload:payload})}
test('account source requires opt-in and bootstrap; edits stay local until explicit sync',async()=>{
 const f=await fixture(),c=f.make();try{await c.ready;assert.equal(c.getState().mode,'guest');assert.equal(f.calls.length,0);await c.useAccount();assert.equal(c.getState().mode,'account');assert.equal(f.calls.length,2);await c.savePreferences({target_days:4,goal_configured:true},'0');assert.equal(f.calls.length,2);assert.equal(c.getState().projection.goal.days,4);assert.equal(c.getState().snapshot.outbox[0].state,'pending');assert.equal((await c.sync()).status,'synced');assert.equal(c.getState().snapshot.outbox[0].state,'acked')}finally{f.close()}
});
test('reload restores consent and cache without RPC; device source and B keep A pending separate',async()=>{
 const f=await fixture();let c=f.make();try{await c.ready;await c.useAccount();await c.savePreferences({target_days:5},'0');c.close();c=f.make();await c.ready;const count=f.calls.length;assert.equal(c.getState().projection.goal.days,5);assert.equal(f.calls.length,count);await c.useDevice();assert.equal(c.getState().mode,'guest');assert.equal(c.getState().snapshot,null);await c.useAccount();assert.equal(c.getState().snapshot.outbox.length,1);f.switch(B);assert.equal(c.getState().projection,null);await settled(c);assert.equal(c.getState().mode,'guest');await c.useAccount();assert.equal(c.getState().projection.goal.days,3);assert.equal(c.getState().snapshot.outbox.length,0);assert.equal(c.exportCache().owner,B);assert.equal((await f.db.scope('user:'+A).listOutbox()).length,1)}finally{f.close()}
});
test('two sources reject a stale local preview instead of rebasing onto another tab edit',async()=>{
 const f=await fixture(),a=f.make(),b=f.make();try{await Promise.all([a.ready,b.ready]);await a.useAccount();await b.refreshLocal();await a.savePreferences({target_days:4},'0');await assert.rejects(b.savePreferences({gentle:true},'0'),{code:'local_conflict'});await b.refreshLocal();assert.equal(b.getState().projection.goal.days,4);assert.equal(b.getState().projection.plan.gentle,false)}finally{f.close()}
});
test('uncertain commit survives source restart and preserves the exact request on explicit retry',async()=>{
 const f=await fixture();let c=f.make(),drop=true;try{await c.ready;await c.useAccount();await c.savePreferences({target_days:4},'0');f.intercept((owner,name,args,run)=>{const response=run();if(name==='apply_sync_operation'&&drop){drop=false;return {status:'network_error'}}return response});assert.equal((await c.sync()).status,'network_error');const body=c.getState().snapshot.outbox[0].request;c.close();c=f.make();await c.ready;assert.equal((await c.sync({forceRetry:true})).status,'synced');assert.deepEqual(f.calls.filter(x=>x.name==='apply_sync_operation').map(x=>x.args),[body,body]);assert.equal(f.servers.get(A).changes.length,1)}finally{f.close()}
});
test('whole-entity conflict requires an explicit decision, archives both versions and can conflict again',async()=>{
 const f=await fixture(),c=f.make(),server=f.servers.get(A);try{remote(server,{target_days:2});await c.ready;await c.useAccount();await c.savePreferences({target_days:4},prefRevision(c));remote(server,{gentle:true},'1');assert.equal((await c.sync()).status,'needs_review');const id=c.getState().snapshot.conflicts[0].conflictId,view=await c.previewConflict(id);assert.equal(view.record.overlay.target_days,4);assert.equal(view.record.base.gentle,true);await c.resolveConflict(view,'local');assert.equal(c.getState().snapshot.conflicts[0].state,'resolved');assert.equal(c.getState().snapshot.conflicts[0].resolution.local.target_days,4);assert.equal(c.getState().snapshot.conflicts[0].resolution.remote.gentle,true);remote(server,{target_days:5},'2');assert.equal((await c.sync()).status,'needs_review');assert.equal(c.getState().snapshot.conflicts.filter(x=>x.state==='open').length,1)}finally{f.close()}
});
test('epoch reset cannot silently send/rebind pending intent; review acknowledgement is mandatory',async()=>{
 const f=await fixture(),c=f.make(),server=f.servers.get(A);try{await c.ready;await c.useAccount();await c.savePreferences({target_days:4},'0');server.restore();assert.equal((await c.sync()).status,'needs_review');const view=await c.previewConflict(c.getState().snapshot.conflicts[0].conflictId);await assert.rejects(c.resolveConflict(view,'local'),{code:'epoch_review_required'});await c.resolveConflict(view,'local',{acknowledgeEpochChange:true});assert.equal(c.getState().snapshot.outbox.filter(x=>x.state==='pending').length,1);assert.equal((await c.sync()).status,'synced')}finally{f.close()}
});
test('a late A read cannot populate B source or leak into its export',async()=>{
 const f=await fixture(),c=f.make();let release,reached;const seen=new Promise(r=>reached=r);try{remote(f.servers.get(A),{target_days:5});await c.ready;f.intercept(async(owner,name,args,run)=>{const result=run();if(owner===A&&name==='pull_changes'){reached();await new Promise(r=>release=r)}return result});const pending=c.useAccount();await seen;f.switch(B);assert.equal(c.getState().projection,null);await settled(c);release();await assert.rejects(pending,{code:'account_changed'});await c.useAccount();assert.equal(c.getState().projection.goal.days,3);assert.equal(JSON.stringify(c.exportCache()).includes(A),false)}finally{release?.();f.close()}
});
test('quota failure rolls back account edits and never reports the failed intent as saved',async()=>{
 const f=await fixture(),c=f.make(),put=IDBObjectStore.prototype.put;try{await c.ready;await c.useAccount();IDBObjectStore.prototype.put=function(...args){if(this.name==='records')throw new DOMException('synthetic','QuotaExceededError');return put.apply(this,args)};await assert.rejects(c.savePreferences({target_days:5},'0'),{code:'quota_exceeded'});IDBObjectStore.prototype.put=put;await c.refreshLocal();assert.equal(c.getState().projection.goal.days,3);assert.equal(c.getState().snapshot.outbox.length,0)}finally{IDBObjectStore.prototype.put=put;f.close()}
});
test('manual check-ins require a confirmed timezone and explicit restore after tombstone',async()=>{
 const f=await fixture(),c=f.make();try{await c.ready;await c.useAccount();const args={day:'2026-11-01',status:'done',minutes:30,timezone:'UTC',expectedLocalRevision:'0'};await assert.rejects(c.saveCheckin(args),{code:'invalid_domain'});await c.setTimezone('UTC');await c.saveCheckin(args);assert.equal((await c.sync()).status,'synced');let row=c.getState().projection.rows['practice_checkins:2026-11-01'];await c.saveCheckin({...args,status:'clear',expectedLocalRevision:row.localRevision});await c.sync();row=c.getState().projection.rows['practice_checkins:2026-11-01'];assert.equal(c.getState().projection.checkins.entries['2026-11-01'],undefined);await assert.rejects(c.saveCheckin({...args,expectedLocalRevision:row.localRevision}),{code:'explicit_restore_required'});await c.saveCheckin({...args,expectedLocalRevision:row.localRevision,restore:true});assert.equal((await c.sync()).status,'synced');assert.equal(c.getState().projection.checkins.entries['2026-11-01'].minutes,30);await assert.rejects(c.saveCheckin({...args,day:'2026-11-02'}),{code:'invalid_domain'})}finally{f.close()}
});
test('projection bounds the legacy view to eight weeks while export retains older cached history',()=>{
 const snapshot={records:[],outbox:[],conflicts:[]};for(let i=0;i<1200;i++){const d=new Date('2026-11-01T12:00:00Z');d.setUTCDate(d.getUTCDate()-i);const day=d.toISOString().slice(0,10);snapshot.records.push({namespace:'user:'+A,kind:'practice_checkins',id:day,base:{user_id:A,local_date:day,status:'done',minutes:30,lesson_id:null,timezone_at_entry:null,updated_at:'2026-11-01T12:00:00Z',deleted_at:null},deleted:false})}const p=core.project(snapshot,{owner:A,today:'2026-11-01'});assert.equal(Object.keys(p.checkins.entries).length,56);assert.equal(snapshot.records.length,1200);snapshot.records[0].base.minutes=181;assert.throws(()=>core.project(snapshot,{owner:A,today:'2026-11-01'}),{code:'invalid_domain'});
});
test('a malformed cached domain blocks the source until a full valid read repairs the projection',async()=>{
 const f=await fixture(),c=f.make();try{await c.ready;await c.useAccount();const scope=f.db.scope('user:'+A),cursor=await scope.getSyncCursor();await scope.applyCanonicalSnapshot({rows:[{kind:'practice_checkins',id:'2026-11-01',row:{user_id:A,revision:'1',local_date:'2026-11-01',status:'done',minutes:181,lesson_id:null,timezone_at_entry:'UTC',updated_at:'2026-11-01T12:00:00Z',deleted_at:null}}],afterRevision:'1',epoch:f.servers.get(A).epoch,expectedLocalVersion:cursor.localVersion});await c.refreshLocal();assert.equal(c.getState().mode,'error');assert.equal(c.getState().projection,null);await assert.rejects(c.savePreferences({target_days:5},'0'),{code:'source_unavailable'});await c.refresh();assert.equal(c.getState().mode,'account');assert.equal(Object.keys(c.getState().projection.checkins.entries).length,0)}finally{f.close()}
});
test('preferences tombstone needs an explicit restore action and the current CAS revision',async()=>{
 const f=await fixture(),c=f.make(),server=f.servers.get(A);try{remote(server,{target_days:2});remote(server,{},'1','user_preferences','self','delete');await c.ready;await c.useAccount();const revision=prefRevision(c);assert.equal(c.getState().projection.prefRow.deleted,true);await assert.rejects(c.savePreferences({target_days:4},revision),{code:'explicit_restore_required'});await c.savePreferences({target_days:4},revision,{restore:true});assert.equal((await c.sync()).status,'synced');assert.equal(c.getState().projection.prefRow.base.revision,'3');assert.equal(c.getState().projection.goal.days,4)}finally{f.close()}
});
test('preexisting partial preferences intent stays intact through opt-in, projection and delivery',async()=>{
 const f=await fixture(),c=f.make();try{await c.ready;const scope=f.db.scope('user:'+A);await scope.write({kind:'user_preferences',id:'self',value:{target_days:4},operationId:uid()});await c.useAccount();assert.equal(c.getState().projection.goal.days,4);assert.equal(c.getState().projection.goalConfigured,false);assert.equal((await c.sync()).status,'synced');assert.deepEqual(c.getState().snapshot.outbox[0].request.p_payload,{target_days:4})}finally{f.close()}
});
test('resolving an old partial intent previews its original defaults, without merging a newer remote field',async()=>{
 const f=await fixture(),c=f.make();try{await c.ready;await f.db.scope('user:'+A).write({kind:'user_preferences',id:'self',value:{target_days:4},operationId:uid()});remote(f.servers.get(A),{target_days:2,gentle:true});await c.useAccount();assert.equal((await c.sync()).status,'needs_review');const view=await c.previewConflict(c.getState().snapshot.conflicts[0].conflictId);assert.equal(core.intent(view).target_days,4);assert.equal(core.intent(view).gentle,false);await c.resolveConflict(view,'local');assert.equal((await c.sync()).status,'synced');assert.equal(c.getState().projection.plan.gentle,false)}finally{f.close()}
});
test('account switch during a state notification cannot run the old opt-in against the new scope',async()=>{
 const f=await fixture(),c=f.make({onChange:s=>{if(s.owner===A&&s.busy)f.switch(B)}});try{await c.ready;await assert.rejects(c.useAccount(),{code:'account_changed'});await settled(c);assert.equal(c.getState().owner,B);assert.equal(c.getState().mode,'guest');assert.equal(await f.db.scope('user:'+A).getDomainConsent(),false);assert.equal(await f.db.scope('user:'+B).getDomainConsent(),false);assert.equal(f.calls.length,0)}finally{f.close()}
});

// ---- 2c: restoreIntent re-queues one recovered unsent operation, only when it is still safe ----
const lost=(value,revision,extra={})=>({kind:'user_preferences',id:'self',action:'put',payload:value,expectedRevision:revision,dependsOn:null,...extra});
const FULL={target_days:5,level_band:'3.0–3.5',session_minutes:60,gentle:true,goal_configured:true};
test('restoreIntent pulls fresh, queues a NEW operation locally, never sends, and sync then applies it',async()=>{
 const f=await fixture(),c=f.make();try{
  await c.ready;await c.useAccount();await c.savePreferences({target_days:4},'0');assert.equal((await c.sync()).status,'synced');
  const before=f.calls.length,oldOp=c.getState().snapshot.outbox[0].operationId,baseRevision=c.getState().projection.prefRow.baseRevision;
  const result=await c.restoreIntent({kind:'user_preferences',id:'self',op:lost(FULL,baseRevision,{operationId:uid()})});
  assert.deepEqual(result,{status:'queued',action:'put'});
  const names=f.calls.slice(before).map(x=>x.name);assert.ok(names.includes('prepare_sync'));assert.ok(!names.includes('apply_sync_operation'),'restore must not send');
  const row=c.getState().projection.prefRow,ops=c.getState().snapshot.outbox;
  assert.ok(row.tailOperationId);assert.notEqual(row.tailOperationId,oldOp);assert.equal(ops.filter(o=>o.state==='pending').length,1);
  assert.equal(c.getState().projection.goal.days,5);
  assert.equal((await c.sync()).status,'synced');assert.equal(c.getState().projection.prefRow.tailOperationId??null,null);
 }finally{f.close()}
});
test('restoreIntent refuses (and writes nothing) when the server record moved on, the device has unsent changes, or the source is off',async()=>{
 const f=await fixture(),c=f.make(),server=f.servers.get(A);try{
  await c.ready;await c.useAccount();await c.savePreferences({target_days:4},'0');await c.sync();
  const rev=c.getState().projection.prefRow.baseRevision;
  remote(server,{target_days:2},rev);                                                      // someone else changed it
  await assert.rejects(c.restoreIntent({kind:'user_preferences',id:'self',op:lost(FULL,rev)}),{code:'restore_record_changed'});
  assert.equal(c.getState().projection.prefRow.tailOperationId??null,null);assert.equal(c.getState().snapshot.outbox.filter(o=>o.state==='pending').length,0);
  const fresh=c.getState().projection.prefRow.baseRevision;
  await assert.rejects(c.restoreIntent({kind:'user_preferences',id:'self',op:lost({...FULL,target_days:99},fresh)}),{code:'restore_invalid_payload'});
  await c.savePreferences({gentle:true},c.getState().projection.prefRow.localRevision);       // newer unsent intent on the device
  await assert.rejects(c.restoreIntent({kind:'user_preferences',id:'self',op:lost(FULL,fresh)}),{code:'restore_device_unsent'});
  assert.equal(c.getState().snapshot.outbox.filter(o=>o.state==='pending').length,1);
  await assert.rejects(c.restoreIntent({kind:'user_preferences',id:'self',op:lost(FULL,fresh,{dependsOn:uid()})}),{code:'restore_dependency'});
  await assert.rejects(c.restoreIntent({kind:'academy_attempts',id:uid(),op:{kind:'academy_attempts',id:'x'}}),{code:'restore_invalid_record'});
  await assert.rejects(c.restoreIntent({kind:'academy_attempts',id:'x',op:{kind:'academy_attempts',id:'x'}}),{code:'restore_unsupported_kind'});
  f.disable();await assert.rejects(c.restoreIntent({kind:'user_preferences',id:'self',op:lost(FULL,fresh)}),{code:'pilot_disabled'});
 }finally{f.close()}
});
test('restoreIntent needs the account source and a bootstrapped cache, and re-queues a lost check-in',async()=>{
 const f=await fixture(),c=f.make();try{
  await c.ready;await assert.rejects(c.restoreIntent({kind:'practice_checkins',id:'2026-10-30',op:{kind:'practice_checkins',id:'2026-10-30'}}),{code:'source_unavailable'});
  await c.useAccount();
  const op={kind:'practice_checkins',id:'2026-10-30',action:'put',payload:{status:'done',minutes:45,lesson_id:'PU-001',timezone_at_entry:'Asia/Ho_Chi_Minh'},expectedRevision:'0',dependsOn:null};
  assert.deepEqual(await c.restoreIntent({kind:'practice_checkins',id:'2026-10-30',op}),{status:'queued',action:'put'});
  assert.equal(c.getState().projection.rows['practice_checkins:2026-10-30'].tailOperationId!==null,true);
  await assert.rejects(c.restoreIntent({kind:'practice_checkins',id:'2026-10-30',op}),{code:'restore_device_unsent'});
  assert.equal((await c.sync()).status,'synced');
  await assert.rejects(c.restoreIntent({kind:'practice_checkins',id:'2026-10-30',op}),{code:'restore_record_changed'});
 }finally{f.close()}
});

test('ADR-0011: without a chosen zone, check-ins use Asia/Ho_Chi_Minh at once (no first read needed); a chosen zone still wins',async()=>{
 const f=await fixture(),c=f.make();try{
  await c.ready;await c.useAccount();
  assert.equal(c.getState().timezone,'Asia/Ho_Chi_Minh');
  const calls=f.calls.length;
  await c.saveCheckin({day:'2026-11-01',status:'done',minutes:30,timezone:'Asia/Ho_Chi_Minh',expectedLocalRevision:'0'});
  assert.equal(f.calls.length,calls,'saving needs no RPC');
  const row=c.getState().projection.rows['practice_checkins:2026-11-01'];
  assert.equal((await c.sync()).status,'synced');
  assert.equal(f.servers.get(A).rows.get('practice_checkins:2026-11-01').timezone_at_entry,'Asia/Ho_Chi_Minh');
  await c.setTimezone('Europe/Paris');assert.equal(c.getState().timezone,'Europe/Paris');
  await assert.rejects(c.saveCheckin({day:'2026-11-01',status:'skipped',timezone:'Asia/Ho_Chi_Minh',expectedLocalRevision:c.getState().projection.rows['practice_checkins:2026-11-01'].localRevision}),{code:'invalid_domain'});
  assert.ok(row);
 }finally{f.close()}
});
test('ADR-0011: effectiveTimezone keeps a valid stored zone and falls back to Vietnam time otherwise',()=>{
 assert.equal(core.DEFAULT_TIMEZONE,'Asia/Ho_Chi_Minh');
 assert.equal(core.effectiveTimezone('UTC'),'UTC');
 for(const bad of [null,undefined,'','Mars/Olympus','x'.repeat(81),42])assert.equal(core.effectiveTimezone(bad),'Asia/Ho_Chi_Minh');
});
