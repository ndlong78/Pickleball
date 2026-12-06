const test=require("node:test"),assert=require("node:assert/strict");
const core=require("../modules/data/account-import-core.js");
globalThis.PickleUpImportCore=require("../modules/data/import-core.js");
const {create}=require("../modules/data/import-controller.js");
const {A,B,P1,P2,E,C,account,repository,seed,exportOf,live}=require("./helpers/account-import-fake.cjs");
async function run(acc,text,{accept=false}={}){
 const repo=repository(),controller=create({auth:acc.auth,repository:repo,owner:acc.owner,core});
 const plan=await core.prepare(text,{owner:acc.owner,remote:await controller.remote()});
 await controller.prepare(plan);
 return {plan,done:plan.items.length?await controller.run({manifestHash:plan.manifestHash,rescueSaved:true,acceptQuarantine:accept}):null};
}

test("a fresh export of an unchanged account adds nothing: everything is already there",async()=>{
 const acc=account();seed(acc);const text=await exportOf(acc);
 const plan=await core.prepare(text,{owner:A,remote:await create({auth:acc.auth,repository:repository(),owner:A,core}).remote()});
 assert.equal(plan.items.length,0);assert.equal(plan.counts.invalid,0);assert.equal(plan.counts.unresolved,0);
 const s=core.summarize(plan);
 assert.deepEqual(s.practice_checkins,{add:0,already:2,differs:0,deleted:0,invalid:0,skipped:0});
 assert.equal(s.video_analyses.skipped,1,"video numbers stay in the file");
 assert.equal(plan.sourceCount,plan.counts.local_only);
});

test("restores lost records, keeps the account version where it differs, never revives deleted ones, and is idempotent",async()=>{
 const acc=account();seed(acc);const text=await exportOf(acc);
 // After the export: some records vanish (e.g. restored from an older backup), one is edited, one is deleted.
 acc.lose("academy_attempts",E(1));acc.lose("practice_checkins","2026-12-02");acc.lose("personal_plans",P1);acc.lose("training_entries",E(2));
 acc.lose("user_preferences","self");
 acc.put("practice_checkins",{local_date:"2026-12-01",status:"done",minutes:45,lesson_id:null,timezone_at_entry:"Asia/Ho_Chi_Minh"});
 acc.remove("match_records",E(3));
 const before=JSON.stringify(live(acc,"practice_checkins").find(r=>r.local_date==="2026-12-01"));
 const {plan,done}=await run(acc,text);
 const s=core.summarize(plan);
 assert.equal(s.academy_attempts.add,1);assert.equal(s.personal_plans.add,1);assert.equal(s.training_entries.add,1);assert.equal(s.user_preferences.add,1);
 assert.deepEqual(s.practice_checkins,{add:1,already:0,differs:1,deleted:0,invalid:0,skipped:0});
 assert.equal(s.match_records.deleted,1);
 assert.equal(s.user_selections.already,1,"same selection as the account: not sent again");
 assert.equal(done.phase,"complete");
 // Account state afterwards.
 assert.equal(JSON.stringify(live(acc,"practice_checkins").find(r=>r.local_date==="2026-12-01")),before,"the edited day is untouched");
 assert.equal(live(acc,"practice_checkins").find(r=>r.local_date==="2026-12-02").status,"skipped");
 assert.equal(live(acc,"match_records").length,0,"a deleted match stays deleted");
 const [restoredPlan]=live(acc,"personal_plans"),[entry]=live(acc,"training_entries"),[attempt]=live(acc,"academy_attempts");
 assert.notEqual(restoredPlan.id,P1,"restored rows get new ids from the server");
 assert.equal(entry.plan_id,restoredPlan.id,"the entry follows its plan");
 assert.notEqual(attempt.client_event_id,C(1));
 assert.equal(Date.parse(attempt.occurred_at),Date.parse("2026-12-01T03:00:00.123456+00:00"));
 assert.equal(live(acc,"user_preferences")[0].target_days,4);
 // Same file again, and a new export of the repaired account: nothing is added a second time.
 const writes=acc.calls.filter(c=>c==="import_batch").length;
 const again=await run(acc,text);assert.equal(again.plan.items.length,0);
 const later=await run(acc,await exportOf(acc));assert.equal(later.plan.items.length,0);
 assert.equal(acc.calls.filter(c=>c==="import_batch").length,writes);
 assert.equal(live(acc,"academy_attempts").length,1);assert.equal(live(acc,"personal_plans").length,1);
});

test("a selection is restored only when the account has none, and follows a plan added in the same run",async()=>{
 const acc=account();seed(acc);const text=await exportOf(acc);
 acc.lose("user_selections","self");acc.lose("personal_plans",P1);acc.lose("training_entries",E(2));
 const {plan}=await run(acc,text);
 const item=plan.items.find(i=>i.kind==="user_selections");
 assert.deepEqual(item.payload.selected_personal_plan_id,{$ref:"personal_plans/"+P1});
 assert.deepEqual(item.dependencies,["personal_plans/"+P1]);
 assert.equal(item.entity_key,"self");assert.equal(item.expected_revision,"0");
 assert.equal(live(acc,"user_selections")[0].selected_personal_plan_id,live(acc,"personal_plans")[0].id);
});

test("an export from V5.41.0 (old note, no video store) is accepted; header is readable without importing",async()=>{
 const old={app:"PickleUp",kind:"account-export",schemaVersion:1,exportedAt:"2026-12-05T00:00:00.000Z",appVersion:"5.41.0",account:{id:A},serverRevision:"9",
  note:"Bản sao dữ liệu tài khoản tại thời điểm tải, chỉ để lưu giữ. Chưa phải tệp nhập lại được.",counts:{match_records:1},deletedNotIncluded:{},
  data:{match_records:[{user_id:A,id:E(7),revision:"2",created_at:"2026-12-01T00:00:00Z",updated_at:"2026-12-01T00:00:00Z",deleted_at:null,source_kind:"app",client_event_id:C(7),mode:"singles",ours:11,theirs:3,focus:"serve-return",note:"",doubles_issue:null,occurred_at:"2026-12-01T09:00:00Z"}]},videoAnalyses:null};
 const text=JSON.stringify(old);
 assert.deepEqual(core.inspect(text),{accountId:A,exportedAt:"2026-12-05T00:00:00.000Z",appVersion:"5.41.0",counts:{match_records:1},videoAnalyses:0});
 const acc=account();const {plan,done}=await run(acc,text);
 assert.equal(plan.counts.ready,1);assert.equal(done.phase,"complete");
 const [row]=live(acc,"match_records");assert.equal(row.ours,11);assert.equal(row.source_kind,undefined,"server-only columns are not sent");
});

test("files that are not a readable export of this account are refused before anything is sent",async()=>{
 const acc=account();seed(acc);const good=JSON.parse(await exportOf(acc));
 const code=async(text,owner=A)=>{try{await core.prepare(text,{owner,remote:[]});return "accepted"}catch(e){return e.code}};
 assert.equal(await code("{not json"),"malformed_json");
 assert.equal(await code('{"app":"PickleUp","app":"x"}'),"duplicate_json_keys");
 assert.equal(await code(JSON.stringify({...good,kind:"backup"})),"not_account_export");
 assert.equal(await code(JSON.stringify({app:"PickleUp",schemaVersion:1,scores:{}})),"not_account_export","a legacy backup belongs to the other importer");
 assert.equal(await code(JSON.stringify({...good,schemaVersion:2})),"unsupported_version");
 assert.equal(await code(JSON.stringify({...good,data:[]})),"invalid_file");
 assert.equal(await code(JSON.stringify(good),B),"owner_mismatch","another account's file is never imported");
 assert.equal(await code(JSON.stringify(good),"nope"),"auth_required");
 assert.equal(await code("x".repeat(core.MAX_BYTES+1)),"source_limit");
 await assert.rejects(core.prepare(JSON.stringify(good),{owner:A,remote:[{kind:"x",key:"k",row:{user_id:B,revision:"1"}}]}),{code:"invalid_remote"});
 assert.equal(acc.calls.filter(c=>c!=="pull_changes").length,0);
});

test("broken rows are quarantined and need explicit consent; good rows still go in",async()=>{
 const acc=account();seed(acc);const file=JSON.parse(await exportOf(acc));
 const target=account();
 file.data.match_records.push({...file.data.match_records[0],id:E(10),client_event_id:C(10),ours:"eleven"});
 file.data.match_records.push({...file.data.match_records[0],id:E(11),client_event_id:C(11),user_id:B});
 file.data.match_records.push({...file.data.match_records[0]});
 file.data.academy_attempts.push({...file.data.academy_attempts[0],id:E(12),client_event_id:C(12),occurred_at:"hôm qua"});
 file.data.practice_checkins.push({local_date:"2026-02-30",user_id:A,status:"done",minutes:30,lesson_id:null,timezone_at_entry:"Asia/Ho_Chi_Minh"});
 file.data.training_entries.push({...file.data.training_entries[0],id:E(13),client_event_id:C(13),plan_id:P2});
 file.data.mystery=[{a:1}];file.data.legacy_imports=[{id:E(14)}];file.data.user_preferences={};
 const text=JSON.stringify(file);
 const plan=await core.prepare(text,{owner:A,remote:await create({auth:target.auth,repository:repository(),owner:A,core}).remote()});
 const reason=path=>plan.rows.find(r=>r.path===path)?.reason;
 assert.equal(reason("match_records/"+E(10)),"invalid_field");
 assert.equal(plan.rows.filter(r=>r.reason==="owner_mismatch_row").length,1,"a row of another account is never sent");
 assert.equal(plan.rows.filter(r=>r.reason==="duplicate_row").length,1);
 assert.equal(reason("academy_attempts/"+E(12)),"invalid_field");
 assert.equal(reason("practice_checkins[2]"),"invalid_key");
 assert.equal(reason("training_entries/"+E(13)),"orphan_plan");
 assert.equal(reason("mystery[0]"),"unknown_kind");assert.equal(reason("legacy_imports[0]"),"import_record");
 assert.equal(reason("user_preferences"),"invalid_array");
 assert.equal(plan.counts.invalid,7);assert.equal(plan.counts.unresolved,0);
 assert.ok(plan.rows.every(r=>!("payload" in r)),"the report carries no training data");
 const controller=create({auth:target.auth,repository:repository(),owner:A,core});await controller.prepare(plan);
 await assert.rejects(controller.run({manifestHash:plan.manifestHash,rescueSaved:true}),{code:"consent_required"});
 const done=await controller.run({manifestHash:plan.manifestHash,rescueSaved:true,acceptQuarantine:true});
 assert.equal(done.phase,"complete");
 assert.equal(live(target,"match_records").length,1);assert.equal(live(target,"academy_attempts").length,1);
 assert.equal(live(target,"practice_checkins").length,2);assert.equal(live(target,"user_preferences").length,0);
});

test("an interrupted run resumes from its checkpoint with the same requests and no duplicates",async()=>{
 const acc=account();seed(acc);const text=await exportOf(acc);
 const target=account(),repo=repository();let cut=true;
 const flaky={...target.auth,async importRpc(o,name,args){const r=await target.auth.importRpc(o,name,args);if(name==="import_batch"&&cut){cut=false;return {status:"network_error"}}return r}};
 const first=create({auth:flaky,repository:repo,owner:A,core});
 const plan=await core.prepare(text,{owner:A,remote:await first.remote()});
 await first.prepare(plan);
 await assert.rejects(first.run({manifestHash:plan.manifestHash,rescueSaved:true}),{code:"network_error"});
 const second=create({auth:flaky,repository:repo,owner:A,core});
 const info={fingerprint:plan.fingerprint,fileHash:plan.fileHash,adapterVersion:core.VERSION};
 const restored=await second.restore(info);assert.equal(restored.plan.manifestHash,plan.manifestHash);
 await second.prepare(restored.plan);
 const done=await second.run({manifestHash:plan.manifestHash,rescueSaved:true});
 assert.equal(done.phase,"complete");
 assert.equal(live(target,"academy_attempts").length,1);assert.equal(live(target,"personal_plans").length,1);
 assert.equal(live(target,"training_entries").length,1);assert.equal(live(target,"practice_checkins").length,2);
 assert.equal((await run(target,text)).plan.items.length,0);
});
