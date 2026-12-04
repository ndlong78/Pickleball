const test=require("node:test"),assert=require("node:assert/strict");
const ev=require("../scripts/video-eval-core.cjs"),core=require("../modules/video-analysis-core.js");

const rec=(m)=>({status:"ok",record:{status:"ok",view_kind:m.view||"side",knee_angle:m.knee??140,hip_angle:m.hip??150,stance_ratio:m.stance??null,hand_height:m.hand??0.5}});

test("labels.csv: header, comments, ok/insufficient/finding lists; bad rows are reported with line numbers",()=>{
 const {rows,errors}=ev.parseLabels("file,view,expect,note\n# comment\na.mov,side,ok,tư thế tốt\nb.mp4,front,stance_narrow;hands_low\nc.mp4,any,insufficient\n\nd.mp4,top,ok\ne.mp4,side,bad_posture\nf.mp4,side,knee_straight;knee_straight\n../x.mp4,side,ok\na.mov,side,ok\ng.mp4,side\n");
 assert.deepEqual(rows.map(r=>[r.file,r.view,r.status,r.findings]),[["a.mov","side","ok",[]],["b.mp4","front","ok",["hands_low","stance_narrow"]],["c.mp4","any","insufficient",null]]);
 assert.equal(rows[0].note,"tư thế tốt");
 assert.equal(errors.length,6);
 assert.match(errors.join("\n"),/dòng 7: view/);
 assert.match(errors.join("\n"),/dòng 8: mã gợi ý không có: bad_posture/);
 assert.match(errors.join("\n"),/dòng 10: tên tệp/);
 assert.match(errors.join("\n"),/dòng 11: trùng tệp/);
});

test("predictions come from the app's own findingsFor, so the tool measures what users get",()=>{
 const r=rec({knee:165,hand:0});
 assert.deepEqual(ev.predict(r,core.THRESHOLDS).findings,core.findingsFor(ev.metricsOf(r.record)).map(f=>f.id).sort());
 assert.deepEqual(ev.predict(r,core.THRESHOLDS).findings,["hands_low","knee_straight"]);
 assert.deepEqual(ev.predict({status:"insufficient"},core.THRESHOLDS),{status:"insufficient",findings:null});
 assert.equal(ev.predict(undefined,core.THRESHOLDS).status,"missing");
});

test("agreement counts exact matches; per-finding precision and recall; view mismatches are flagged",()=>{
 const {rows}=ev.parseLabels("a,side,knee_straight\nb,side,ok\nc,front,stance_narrow\nd,any,insufficient\ne,side,hands_low\n");
 const results=new Map([["a",rec({knee:165})],["b",rec({knee:140})],["c",rec({view:"side",knee:140,stance:0.8})],["d",{status:"insufficient"}],["e",rec({knee:140,hand:0.2})]]);
 const r=ev.compare(rows,results);
 assert.equal(r.n,5);assert.equal(r.match,4);assert.equal(r.agreement,0.8);
 assert.deepEqual(r.clips.map(c=>c.match),[true,true,true,true,false]);
 assert.equal(r.clips[2].viewMismatch,true,"labelled front, detected side");
 assert.deepEqual(r.findings.hands_low,{tp:0,fp:0,fn:1,precision:null,recall:0});
 assert.deepEqual(r.findings.knee_straight,{tp:1,fp:0,fn:0,precision:1,recall:1});
});

test("the sweep finds a better single threshold, prefers the shipped value on ties and warns on small samples",()=>{
 // Labellers call hands at 0.2 "low": raising handLow to >0.2 fixes it without breaking the others.
 const {rows}=ev.parseLabels("a,side,hands_low\nb,side,ok\nc,side,hands_low\n");
 const results=new Map([["a",rec({hand:0.2})],["b",rec({hand:0.6})],["c",rec({hand:0.1})]]);
 const s=ev.sweep(rows,results);
 assert.equal(s.baseline,2/3);
 assert.equal(s.thresholds.handLow.agreement,1);
 assert.ok(s.thresholds.handLow.best>0.2&&s.thresholds.handLow.best<=0.6,String(s.thresholds.handLow.best));
 assert.equal(s.thresholds.kneeStraight.best,core.THRESHOLDS.kneeStraight,"no gain keeps the shipped value");
 assert.equal(s.thresholds.kneeStraight.gain,0);
 assert.match(s.sampleWarning,/3 clip/);
 assert.ok(ev.MIN_SAMPLE>=30);
});

test("the report names files and findings only and repeats the not-coach-validated caveat",()=>{
 const {rows}=ev.parseLabels("a.mov,side,ok\n");
 const md=ev.markdown({generatedAt:"2026-12-04T00:00:00Z",version:"ready-v1",engine:"x",compare:ev.compare(rows,new Map([["a.mov",rec({})]])),sweep:null});
 assert.match(md,/1\/1 = 100%/);
 assert.match(md,/chưa được HLV kiểm chứng/);
 assert.doesNotMatch(md,/landmark|base64|data:/);
});
