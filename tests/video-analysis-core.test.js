const test=require("node:test"),assert=require("node:assert/strict");
const core=require("../modules/video-analysis-core.js");
const {LANDMARKS:L}=core;
const rad=d=>d*Math.PI/180;

/* Synthetic ready-position skeleton with known joint angles.
 * Body frame: f forward, l lateral (left +), y down. Hip centre at origin. */
function pose({knee=140,hip=150,stance=1.5,hand=0.5,view="side",scale=0.35,visibility=1,aspect=16/9}={}){
 const a1=rad((180-knee)/2),b=rad(180-hip)-a1,shoulderHalf=0.2,ankleHalf=stance*shoulderHalf;
 const body={};
 const put=(i,f,l,y)=>{body[i]={f,l,y}};
 for(const [side,s] of [["l",1],["r",-1]]){
  const hipL=ankleHalf*s,kneeY=0.45*Math.cos(a1),ankleY=kneeY+0.45*Math.cos(a1);
  put(L[side+"Hip"],0,hipL,0);
  put(L[side+"Knee"],0.45*Math.sin(a1),hipL,kneeY);
  put(L[side+"Ankle"],0,ankleHalf*s,ankleY);
  put(L[side+"Shoulder"],0.5*Math.sin(b),shoulderHalf*s,-0.5*Math.cos(b));
 }
 const shY=-0.5*Math.cos(b),wristY=0-hand*(0-shY);
 for(const [side,s] of [["l",1],["r",-1]]){put(L[side+"Wrist"],0.3,0.15*s,wristY);put(L[side+"Elbow"],0.2,0.2*s,(wristY+shY)/2)}
 put(L.nose,0.55*Math.sin(b),0,shY-0.2);
 const world=[],landmarks=[];
 for(let i=0;i<33;i++){
  const p=body[i]||{f:0,l:0,y:0};
  const w=view==="side"?{x:p.f,y:p.y,z:p.l}:{x:p.l,y:p.y,z:-p.f};
  world.push({...w,visibility});
  landmarks.push({x:0.5+w.x*scale/aspect,y:0.45+w.y*scale,z:0,visibility});
 }
 return {landmarks,world};
}
const SIZE={width:1920,height:1080};
const clip=(n,opts,mut)=>Array.from({length:n},(_,i)=>{const f={t:i*100,...pose(opts)};return mut?mut(f,i):f});
const ids=r=>r.findings.map(f=>f.id);

test("angle helper returns the joint angle in degrees and null when degenerate",()=>{
 assert.equal(Math.round(core.angle({x:1,y:0},{x:0,y:0},{x:0,y:1})),90);
 assert.equal(Math.round(core.angle({x:1,y:0,z:0},{x:0,y:0,z:0},{x:-1,y:0,z:0})),180);
 assert.equal(core.angle({x:0,y:0},{x:0,y:0},{x:1,y:1}),null);
 assert.equal(core.angle(null,{x:0,y:0},{x:1,y:1}),null);
});

test("synthetic skeleton reproduces the requested knee and hip angles from world landmarks",()=>{
 const r=core.analyzeReadyPosition(clip(20,{knee:140,hip:150,stance:1.5,hand:0.5}),SIZE);
 assert.equal(r.status,"ok");
 assert.ok(Math.abs(r.metrics.kneeAngle-140)<0.5,String(r.metrics.kneeAngle));
 // Hips wider than shoulders add a small lateral component to the shoulder-hip-knee angle.
 assert.ok(Math.abs(r.metrics.hipAngle-150)<2.5,String(r.metrics.hipAngle));
 const square=core.analyzeReadyPosition(clip(20,{knee:140,hip:150,stance:1.0}),SIZE);
 assert.ok(Math.abs(square.metrics.hipAngle-150)<0.5,String(square.metrics.hipAngle));
 assert.ok(Math.abs(r.metrics.stanceRatio-1.5)<0.05,String(r.metrics.stanceRatio));
 assert.ok(Math.abs(r.metrics.handHeight-0.5)<0.02,String(r.metrics.handHeight));
 assert.equal(r.metrics.view,"side");
});

test("a good athletic ready position yields no corrections but keeps the disclaimer",()=>{
 const r=core.analyzeReadyPosition(clip(20,{knee:140,hip:150,stance:1.5,hand:0.5}),SIZE);
 assert.deepEqual(r.findings,[]);
 assert.match(r.disclaimer,/chưa được HLV kiểm chứng/);
 assert.equal(r.version,"ready-v1");
 assert.equal(r.skill,"position");
});

test("straight knees and low hands are reported, most severe first, at most two",()=>{
 const r=core.analyzeReadyPosition(clip(20,{knee:172,hip:176,stance:0.8,hand:0.05}),SIZE);
 assert.equal(r.findings.length,2);
 assert.deepEqual(ids(r).sort(),["hands_low","knee_straight"]);
 assert.ok(r.findings[0].severity>=r.findings[1].severity);
 for(const f of r.findings){assert.ok(f.title&&f.detail&&f.target);assert.equal(typeof f.value,"number")}
});

test("each threshold band maps to its own finding",()=>{
 assert.deepEqual(ids(core.analyzeReadyPosition(clip(15,{knee:155,hip:150}),SIZE)),["knee_soft"]);
 assert.deepEqual(ids(core.analyzeReadyPosition(clip(15,{knee:100,hip:150}),SIZE)),["knee_deep"]);
 assert.deepEqual(ids(core.analyzeReadyPosition(clip(15,{knee:140,hip:175,stance:1.0}),SIZE)),["hip_upright"]);
 assert.deepEqual(ids(core.analyzeReadyPosition(clip(15,{knee:140,hip:150,stance:0.8}),SIZE)),["stance_narrow"]);
 assert.deepEqual(ids(core.analyzeReadyPosition(clip(15,{knee:140,hip:150,stance:2.6}),SIZE)),["stance_wide"]);
});

test("without world landmarks only view-appropriate 2D metrics are reported",()=>{
 const noWorld=f=>({t:f.t,landmarks:f.landmarks});
 const side=core.analyzeReadyPosition(clip(15,{knee:172,hip:150,view:"side"},noWorld),SIZE);
 assert.equal(side.metrics.view,"side");
 assert.ok(side.metrics.kneeAngle>165);
 assert.equal(side.metrics.stanceRatio,null,"stance width is not observable from the side");
 const front=core.analyzeReadyPosition(clip(15,{knee:172,hip:150,stance:0.8,view:"front"},noWorld),SIZE);
 assert.equal(front.metrics.view,"front");
 assert.equal(front.metrics.kneeAngle,null,"knee flexion is not observable head-on in 2D");
 assert.ok(Math.abs(front.metrics.stanceRatio-0.8)<0.05);
 assert.deepEqual(ids(front),["stance_narrow"]);
});

test("clips with hidden or tiny bodies are refused instead of guessed",()=>{
 const hidden=core.analyzeReadyPosition(clip(20,{},f=>{f.landmarks[L.lAnkle].visibility=0.1;return f}),SIZE);
 assert.equal(hidden.status,"insufficient");
 assert.deepEqual(hidden.findings,[]);
 assert.equal(hidden.metrics,null);
 assert.match(hidden.reasons[0],/cổ chân/);
 const far=core.analyzeReadyPosition(clip(20,{scale:0.1}),SIZE);
 assert.equal(far.status,"insufficient");
 assert.match(far.reasons[0],/quá xa/);
 const few=core.analyzeReadyPosition(clip(5,{}),SIZE);
 assert.equal(few.status,"insufficient");
 assert.equal(core.analyzeReadyPosition([],SIZE).status,"insufficient");
 assert.equal(core.analyzeReadyPosition(null,SIZE).status,"insufficient");
 assert.equal(core.analyzeReadyPosition([{t:0,landmarks:[]}],SIZE).reasons[0].length>0,true);
});

test("a minority of bad frames does not change the result; medians resist jitter",()=>{
 let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647-0.5);
 const frames=clip(30,{knee:172,hip:150},(f,i)=>{
  for(const p of f.world){p.x+=rnd()*0.01;p.y+=rnd()*0.01;p.z+=rnd()*0.01}
  if(i%6===0)f.landmarks[L.rKnee].visibility=0.2;
  return f;
 });
 const r=core.analyzeReadyPosition(frames,SIZE);
 assert.equal(r.status,"ok");
 assert.equal(r.frames.total,30);
 assert.equal(r.frames.valid,25);
 assert.equal(ids(r)[0],"knee_straight");
});

test("representative frame is a valid frame close to the medians",()=>{
 const frames=clip(12,{knee:150},(f,i)=>i===0?{t:0,landmarks:[]}:f);
 const r=core.analyzeReadyPosition(frames,SIZE);
 const i=core.representativeFrame(frames,SIZE,r);
 assert.ok(i>=1&&i<12);
 assert.equal(core.representativeFrame(frames,SIZE,{status:"insufficient"}),-1);
});

test("thresholds are frozen and exposed for review",()=>{
 assert.ok(Object.isFrozen(core.THRESHOLDS));
 assert.equal(core.THRESHOLDS.kneeStraight,160);
});


test("video files are recognised even when the picker reports no MIME type",()=>{
 assert.equal(core.isVideoFile({type:"video/quicktime",name:"IMG_0001.MOV"}),true);
 assert.equal(core.isVideoFile({type:"video/mp4",name:"a.mp4"}),true);
 assert.equal(core.isVideoFile({type:"",name:"IMG_0001.MOV"}),true);
 assert.equal(core.isVideoFile({type:"",name:"clip.mp4"}),true);
 assert.equal(core.isVideoFile({type:"application/octet-stream",name:"clip.m4v"}),true);
 assert.equal(core.isVideoFile({type:"text/plain",name:"notes.txt"}),false);
 assert.equal(core.isVideoFile({type:"text/plain",name:"fake.mp4"}),false);
 assert.equal(core.isVideoFile({type:"",name:"photo.jpg"}),false);
 assert.equal(core.isVideoFile(null),false);
});

test("in-app browsers that break file pickers are detected; normal Safari/Chrome are not",()=>{
 const ios="Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
 assert.equal(core.inAppBrowser(ios+" Version/18.1 Mobile/15E148 Safari/604.1"),null);
 assert.equal(core.inAppBrowser("Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"),null);
 assert.equal(core.inAppBrowser(ios+" Mobile/15E148 Zalo iOS/489"),"Zalo");
 assert.equal(core.inAppBrowser(ios+" Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]"),"Facebook/Messenger");
 assert.equal(core.inAppBrowser(ios+" Mobile/15E148 Instagram 360.0"),"Instagram");
 assert.equal(core.inAppBrowser("Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36 Line/14.0"),"LINE");
 assert.equal(core.inAppBrowser("Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36"),"WebView");
 assert.equal(core.inAppBrowser(""),null);
});

/* V5.38 — summary sent to the account store (ADR-0007). */
const fs=require("node:fs"),path=require("node:path");
const migration=fs.readFileSync(path.join(__dirname,"../supabase/migrations/20261128000100_video_analyses.sql"),"utf8");
const serverKeys=JSON.parse("["+migration.match(/allowed text\[\]:=array\[([^\]]+)\]/)[1].replace(/'/g,'"')+"]");
const opts={engine:"mediapipe-1.2.3-pose_landmarker_lite",occurredAt:"2026-11-29T03:00:00Z"};

test("an ok result becomes a summary with only server-allowed keys and no landmarks",()=>{
 const r=core.analyzeReadyPosition(clip(20,{knee:170,hip:175,stance:1.5,hand:0}),SIZE);
 assert.equal(r.status,"ok");
 const p=core.toRecord(r,opts);
 assert.ok(Object.keys(p).every(k=>serverKeys.includes(k)),Object.keys(p).join());
 assert.equal(p.analysis_version,"ready-v1");assert.equal(p.skill,"position");assert.equal(p.occurred_at,"2026-11-29T03:00:00.000Z");
 assert.equal(p.finding_primary,r.findings[0].id);assert.equal(p.finding_secondary,r.findings[1].id);
 assert.equal(p.knee_angle,r.metrics.kneeAngle);assert.equal(p.frames_valid,r.frames.valid);
 assert.ok(Object.values(p).every(v=>v===null||["string","number"].includes(typeof v)),"flat scalars only: no frames, points or landmarks");
});

test("an insufficient result carries no metrics, as the server requires",()=>{
 const r=core.analyzeReadyPosition(clip(3,{}),SIZE);
 assert.equal(r.status,"insufficient");
 assert.deepEqual(Object.keys(core.toRecord(r,opts)).sort(),["analysis_version","engine","frames_total","frames_valid","occurred_at","skill","status"]);
});

test("out-of-range measurements are dropped and unknown finding ids are never sent",()=>{
 const base={version:"ready-v1",skill:"position",status:"ok",frames:{total:20,valid:20},metrics:{view:"tilted",kneeAngle:181,hipAngle:-1,stanceRatio:25,handHeight:-12.5},findings:[{id:"made_up"},{id:"hands_low"},{id:"hands_low"}]};
 const p=core.toRecord(base,opts);
 assert.equal(p.view_kind,"unknown");
 for(const k of ["knee_angle","hip_angle","stance_ratio","hand_height"])assert.equal(p[k],null,k);
 assert.equal(p.finding_primary,"hands_low");assert.equal(p.finding_secondary,null);
 assert.equal(core.toRecord({...base,metrics:{view:"side",kneeAngle:179.96,handHeight:9.994}},opts).knee_angle,180);
});

test("summaries the server would refuse throw before any request",()=>{
 const ok={version:"ready-v1",skill:"position",status:"ok",frames:{total:20,valid:20},metrics:{},findings:[]};
 assert.throws(()=>core.toRecord(ok,{...opts,engine:"MediaPipe · lite"}),/invalid_engine/);
 assert.throws(()=>core.toRecord(ok,{...opts,occurredAt:"not a date"}),/invalid_time/);
 assert.throws(()=>core.toRecord(ok,{...opts,occurredAt:"2025-12-31T23:59:59Z"}),/invalid_time/);
 assert.throws(()=>core.toRecord({...ok,frames:{total:5,valid:6}},opts),/invalid_frames/);
 assert.throws(()=>core.toRecord({...ok,frames:{total:1001,valid:0}},opts),/invalid_frames/);
 assert.throws(()=>core.toRecord({...ok,skill:"serve"},opts),/invalid_result/);
 assert.throws(()=>core.toRecord(null,opts),/invalid_result/);
});

test("finding ids and titles match the server allowlist and the findings the analysis produces",()=>{
 const allow=migration.match(/finding_primary text check \(finding_primary in \(([^)]+)\)\)/)[1].replace(/'/g,"").split(",");
 assert.deepEqual([...core.FINDING_IDS].sort(),allow.sort());
 const seen=new Map();
 for(const o of [{knee:170,hip:175,stance:0.6,hand:0},{knee:155,stance:2.6},{knee:100}])for(const view of ["side","front"]){
  const r=core.analyzeReadyPosition(clip(20,{...o,view}),SIZE);for(const f of r.findings)seen.set(f.id,f.title);
 }
 assert.ok(seen.size>=5,[...seen.keys()].join());
 for(const [id,title] of seen)assert.equal(core.FINDING_TITLES[id],title,id);
});

/* V5.40 — trend of saved measurements (plan G3). */
const row=(t,o={})=>({id:t,occurred_at:"2026-12-0"+t+"T10:00:00Z",status:"ok",analysis_version:"ready-v1",view_kind:"side",knee_angle:170-t*5,hip_angle:160,stance_ratio:null,hand_height:0.2+t/10,...o});

test("trend compares only rows with the newest row's view and analysis version, oldest first",()=>{
 const rows=[row(4),row(3,{view_kind:"front",stance_ratio:1.1}),row(2,{analysis_version:"ready-v2"}),row(1),row(5,{status:"insufficient",knee_angle:null})];
 const t=core.trendSeries(rows);
 assert.equal(t.view,"side");assert.equal(t.version,"ready-v1");
 assert.equal(t.count,2);assert.equal(t.excluded,2,"front and ready-v2 rows are left out; insufficient rows are not counted");
 const knee=t.metrics.find(m=>m.key==="knee_angle");
 assert.deepEqual(knee.points.map(p=>p.v),[165,150]);
 assert.equal(knee.first,165);assert.equal(knee.last,150);assert.equal(knee.min,150);assert.equal(knee.max,165);
 assert.deepEqual(knee.band,[130,150]);
 assert.equal(t.metrics.some(m=>m.key==="stance_ratio"),false,"a metric needs two points");
});

test("trend is empty without at least one usable row and never mixes in malformed rows",()=>{
 assert.equal(core.trendSeries([]),null);
 assert.equal(core.trendSeries(null),null);
 assert.equal(core.trendSeries([row(1,{status:"insufficient"})]),null);
 const t=core.trendSeries([row(1),row(2,{occurred_at:"not a date"})]);
 assert.equal(t.count,1);assert.deepEqual(t.metrics,[]);
});
