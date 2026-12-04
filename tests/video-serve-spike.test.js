const test=require("node:test"),assert=require("node:assert/strict");
const serve=require("../scripts/video-spike/serve-core.cjs");
const SIZE={width:1000,height:1000};
// Synthetic side view: shoulders y=0.35, hips y=0.60 (waist line at 0.525), right wrist swings on a pendulum from the
// shoulder. Angle 0 = hanging straight down; positive = in front. Angular speed peaks mid-swing.
function clip({fps=60,dur=0.8,from=-40,to=80,radius=0.35,reverse=false,hipVis=1}={}){
 const frames=[],n=Math.round(fps*dur);
 for(let i=0;i<=n;i++){
  let s=i/n;if(reverse)s=1-s;
  const deg=from+(to-from)*(1-Math.cos(Math.PI*s))/2,a=deg*Math.PI/180;
  const lm=Array.from({length:33},()=>({x:0.5,y:0.5,visibility:1}));
  lm[11]={x:0.5,y:0.35,visibility:1};lm[12]={x:0.5,y:0.35,visibility:1};
  lm[23]={x:0.5,y:0.6,visibility:hipVis};lm[24]={x:0.5,y:0.6,visibility:hipVis};
  lm[15]={x:0.48,y:0.62,visibility:1};
  lm[16]={x:0.5+radius*Math.sin(a),y:0.35+radius*Math.cos(a),visibility:1};
  frames.push({t:i/fps,landmarks:lm});
 }
 return frames;
}

test("an underhand swing striking below the waist on the way up has no finding",()=>{
 const r=serve.analyzeServe(clip(),SIZE);
 assert.equal(r.status,"ok");assert.equal(r.hand,"right");
 assert.ok(r.belowWaist>0,String(r.belowWaist));
 assert.ok(r.upward>0&&r.rise>0,JSON.stringify(r));
 assert.deepEqual(r.findings,[]);
 assert.ok(Math.abs(r.contactTime-0.4)<0.05,"fastest frame is mid-swing");
});

test("contact above the estimated waist line is flagged",()=>{
 const r=serve.analyzeServe(clip({radius:0.15,dur:0.5}),SIZE);
 assert.equal(r.status,"ok");
 assert.ok(r.belowWaist<0);
 assert.deepEqual(r.findings.map(f=>f.id),["serve_contact_high"]);
});

test("a downward chop through contact is flagged as not upward",()=>{
 const r=serve.analyzeServe(clip({reverse:true}),SIZE);
 assert.equal(r.status,"ok");
 assert.ok(r.upward<0);
 assert.ok(r.findings.some(f=>f.id==="serve_not_upward"));
});

test("too few frames per second, no swing or a hidden body give no verdict",()=>{
 assert.deepEqual([serve.analyzeServe(clip({fps:5}),SIZE).reason,serve.analyzeServe(clip({fps:5}),SIZE).status],["low_fps","insufficient"]);
 assert.equal(serve.analyzeServe(clip({from:10,to:10}),SIZE).reason,"no_swing");
 assert.equal(serve.analyzeServe(clip({hipVis:0.1}),SIZE).reason,"body_hidden");
 assert.equal(serve.analyzeServe([],SIZE).reason,"low_fps");
});

test("every result carries the limits: no ball, no paddle, drop serve exempt, not coach-validated",()=>{
 const r=serve.analyzeServe(clip(),SIZE);
 assert.equal(r.version,"serve-spike-1");
 const text=r.caveats.join(" ");
 for(const s of ["Không thấy bóng","Không thấy vợt","drop serve","chưa được HLV kiểm chứng"])assert.ok(text.includes(s),s);
 assert.ok(r.findings.length<=2);
});
