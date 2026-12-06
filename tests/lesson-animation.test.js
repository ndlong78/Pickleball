const test=require("node:test"),assert=require("node:assert/strict");
globalThis.window=globalThis;
require("../curriculum.js");require("../advanced-curriculum.js");require("../court-diagrams.js");require("../advanced-diagrams.js");
const core=require("../modules/lesson-animation-core.js");
const lessons=globalThis.PICKLEUP_CURRICULUM;
const {basic:BF,advanced:AF}=core.FRAMES;
const frameOf=t=>t.frame==="advanced"?AF:BF;
const inside=(f,[x,y])=>x>=0&&x<=f.w&&y>=0&&y<=f.h;
const learnerKitchen=(f,[,y])=>y>f.net&&y<f.kitchenBottom;
const learnerSide=(f,[,y])=>y>f.net,opponentSide=(f,[,y])=>y<f.net;
const hitter=(step,id)=>step.actors.find(a=>a.id===id);

test("every published lesson (120) gets a timeline inside the court frame",()=>{
 assert.equal(lessons.length,120);
 for(const lesson of lessons){
  const t=core.timeline(lesson),f=frameOf(t);
  assert.equal(t.reason,null,lesson.id);
  assert.ok(t.steps.length>=3&&t.steps.length<=6,lesson.id);
  assert.ok(t.duration>0);
  for(const step of t.steps){
   assert.equal(typeof step.caption,"string");assert.ok(step.caption.length>0,lesson.id);
   for(const a of step.actors)for(const p of [a.from,a.to])assert.ok(inside(f,p),lesson.id+" actor "+p);
   for(const s of step.shots)for(const p of [s.from,s.to])assert.ok(inside(f,p),lesson.id+" shot "+p);
  }
 }
});

test("the final target is the same spot as the lesson's static diagram",()=>{
 for(const lesson of lessons){
  const t=core.timeline(lesson),last=t.steps.at(-1);
  const geo=lesson.advanced?PICKLEUP_ADVANCED_COURT.geometry(lesson):PICKLEUP_COURT.geometry(lesson);
  const goal=lesson.advanced?geo.to:geo.goal;
  assert.deepEqual([last.target.x,last.target.y],goal,lesson.id);
  // The static SVG draws its target box at the same coordinates.
  const svg=lesson.advanced?PICKLEUP_ADVANCED_COURT(lesson):PICKLEUP_COURT(lesson);
  const w=lesson.advanced?18:23,h=lesson.advanced?11:13;
  assert.ok(svg.includes('x="'+(goal[0]-w)+'" y="'+(goal[1]-h)+'"'),lesson.id);
 }
});

test("captions follow the lesson's three cues, then the check",()=>{
 const lesson=lessons.find(l=>l.id==="PU-001"),t=core.timeline(lesson);
 assert.deepEqual(t.steps.slice(0,3).map(s=>s.caption),lesson.cues);
 assert.match(t.steps.at(-1).caption,/^Kiểm tra: Thực hiện 20 lần giao bóng/);
 assert.equal(t.steps.at(-1).final,true);
});

test("pickleball rules hold in every animation",()=>{
 for(const lesson of lessons){
  const t=core.timeline(lesson),f=frameOf(t);
  for(const step of t.steps){
   step.shots.forEach((s,i)=>{
    // A ball the learner hits crosses the net and lands on the other side.
    if(s.by==="L"){assert.ok(learnerSide(f,s.from)&&opponentSide(f,s.to),lesson.id+" learner shot crosses");}
    else assert.ok(opponentSide(f,s.from)&&learnerSide(f,s.to),lesson.id+" incoming crosses");
    // No volley from inside the kitchen: a ball taken out of the air is struck behind the kitchen line.
    if(!s.bounce&&s.by!=="L")assert.ok(!learnerKitchen(f,s.to)&&s.to[1]>=f.kitchenBottom,lesson.id+" volley outside kitchen");
    if(s.by==="L"){const me=hitter(step,"L");assert.deepEqual(s.from,me.to,lesson.id+" shot starts at the learner");}
   });
  }
 }
 const bySkill=skill=>lessons.filter(l=>!l.advanced&&l.skill===skill);
 for(const lesson of bySkill("serve")){
  const t=core.timeline(lesson),serve=t.steps.flatMap(s=>s.shots).find(s=>s.by==="L");
  assert.ok(serve.from[1]>BF.bottom,lesson.id+" server behind the baseline");
  assert.ok((serve.from[0]<BF.center)!==(serve.to[0]<BF.center),lesson.id+" serve goes diagonally");
  assert.ok(serve.bounce&&serve.to[1]>BF.top&&serve.to[1]<BF.kitchenTop,lesson.id+" serve lands in the service box, past the kitchen");
 }
 for(const lesson of bySkill("return")){
  const shots=core.timeline(lesson).steps.flatMap(s=>s.shots),i=shots.findIndex(s=>s.by==="L");
  assert.ok(i>0&&shots[i-1].bounce&&learnerSide(BF,shots[i-1].to),lesson.id+" the serve bounces before the return (two-bounce rule)");
 }
 for(const lesson of bySkill("dink"))for(const s of core.timeline(lesson).steps.flatMap(s=>s.shots).filter(s=>s.by==="L"))
  assert.ok(s.bounce&&s.to[1]>BF.kitchenTop&&s.to[1]<BF.net,lesson.id+" dink lands in the opponent kitchen");
 for(const lesson of bySkill("volley")){
  const shots=core.timeline(lesson).steps.flatMap(s=>s.shots),i=shots.findIndex(s=>s.by==="L");
  assert.equal(shots[i-1].bounce,false,lesson.id+" volley is taken before the bounce");
  assert.ok(shots[i].from[1]>BF.kitchenBottom,lesson.id+" volley from outside the kitchen");
 }
 for(const lesson of lessons.filter(l=>l.advanced&&l.focus==="serve-return")){
  const shots=core.timeline(lesson).steps.flatMap(s=>s.shots),i=shots.findIndex(s=>s.by==="L");
  assert.ok(shots[i-1].bounce,lesson.id+" return after the bounce");
 }
 for(const lesson of lessons.filter(l=>l.advanced)){
  const last=core.timeline(lesson).steps.at(-1),me=hitter(last,"L");
  assert.ok(me.to[1]>AF.kitchenBottom,lesson.id+" the learner finishes behind the kitchen line");
 }
});

test("missing or odd lesson data gives a safe still frame, never an exception",()=>{
 for(const lesson of [null,{},{skill:"juggling",week:1,cues:["Một"]},{advanced:true,focus:"unknown",cues:[]},{skill:"serve",week:1,cues:[]}]){
  const t=core.timeline(lesson);
  assert.ok(t.steps.length>=1);assert.ok(t.steps.every(s=>typeof s.caption==="string"&&s.caption.length>0));
 }
 assert.equal(core.timeline({advanced:true,focus:"unknown"}).reason,"no_geometry");
 assert.equal(core.timeline({skill:"juggling",week:1}).reason,"unsupported");
 assert.equal(core.timeline({skill:"serve",week:1},{geometry:()=>{throw new Error("x")}}).reason,"error");
 const long=core.timeline({skill:"dink",week:1,cues:["x".repeat(500)]});
 assert.ok(long.steps[0].caption.length<=160);
});
