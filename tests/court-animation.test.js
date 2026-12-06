const test=require("node:test"),assert=require("node:assert/strict");
globalThis.window=globalThis;
require("../curriculum.js");require("../advanced-curriculum.js");require("../advanced-diagrams.js");require("../practice-diagrams.js");require("../personalized-core.js");
const core=require("../modules/lesson-animation-core.js");
const library=Object.values(globalThis.PICKLEUP_PERSONAL_CORE.library).flat();
const geometry=globalThis.PICKLEUP_DRILL_DIAGRAM.geometry;
const {basic:BF,advanced:AF}=core.FRAMES;
const inside=(f,[x,y])=>x>=0&&x<=f.w&&y>=0&&y<=f.h;
// Advanced exercises as advanced-coach-core builds them (ADV-<lesson id>, focus, drill instruction, lesson check).
const advancedExercises=globalThis.PICKLEUP_CURRICULUM.filter(l=>l.advanced).map(l=>({id:"ADV-"+l.id,advanced:true,focus:l.focus,skill:l.skill,name:l.title,setup:l.setup,instructions:l.drills[0].instruction,measure:l.assessment.instruction,mistake:l.mistakes.join(" · ")}));

test("all 24 On-court exercises animate inside the court, captions from the exercise itself",()=>{
 assert.equal(library.length,24);
 for(const e of library){
  const lesson=core.fromExercise({...e,instructions:e.instructions+" Điều chỉnh cấp độ: giữ nhịp chậm."});
  const t=core.timeline(lesson,{geometry});
  assert.equal(t.reason,null,e.id);assert.equal(t.frame,"basic");assert.equal(t.steps.length,4,e.id);
  assert.deepEqual(t.steps.map(s=>s.caption),["Bố trí: "+e.setup,e.instructions,"Tránh: "+e.mistake,"Kiểm tra: "+e.measure].map(c=>c.length>160?c.slice(0,159).trimEnd()+"…":c),e.id+" (level note left out)");
  for(const s of t.steps){
   for(const a of s.actors)for(const p of [a.from,a.to])assert.ok(inside(BF,p),e.id);
   for(const b of s.shots)for(const p of [b.from,b.to])assert.ok(inside(BF,p),e.id);
  }
 }
});

test("the animation targets the same spot as the On-court static diagram",()=>{
 for(const e of library){
  const g=geometry(e),t=core.timeline(core.fromExercise(e),{geometry});
  const target=t.steps.at(-1).target;
  if(e.skill==="serve")assert.equal(target.x,g.goal[0],e.id);
  else assert.deepEqual([target.x,target.y],g.goal,e.id);
 }
 // Mapping keeps the court lines: the static court's net (y 230) and kitchen lines (165/295) land on the frame's.
 assert.ok(Math.abs(geometry({id:"serve-1",skill:"serve"}).goal[1]-(15+(66-20)*218/418))<1);
 assert.equal(Math.round(15+(230-20)*218/418),BF.net+1);
 assert.equal(Math.round(15+(165-20)*218/418),BF.kitchenTop+2);
 assert.equal(Math.round(15+(295-20)*218/418),BF.kitchenBottom-1);
});

test("pickleball rules hold in the On-court animations",()=>{
 for(const e of library){
  const shots=core.timeline(core.fromExercise(e),{geometry}).steps.flatMap(s=>s.shots);
  for(const s of shots){
   if(s.by==="L")assert.ok(s.from[1]>BF.net&&s.to[1]<BF.net,e.id+" learner shot crosses the net");
   else assert.ok(s.from[1]<BF.net&&s.to[1]>BF.net,e.id+" incoming shot crosses the net");
   if(!s.bounce&&s.by!=="L")assert.ok(s.to[1]>=BF.kitchenBottom,e.id+" volley outside the kitchen");
  }
  const mine=shots.filter(s=>s.by==="L");
  if(e.skill==="serve"){const s=mine[0];assert.ok(s.from[1]>BF.bottom&&(s.from[0]<BF.center)!==(s.to[0]<BF.center)&&s.to[1]<BF.kitchenTop,e.id+" diagonal serve past the kitchen")}
  if(e.skill==="dink")for(const s of mine)assert.ok(s.to[1]>BF.kitchenTop&&s.to[1]<BF.net,e.id+" dink lands in the kitchen");
  if(e.skill==="return"){const i=shots.findIndex(s=>s.by==="L");assert.ok(i>0&&shots[i-1].bounce,e.id+" return after the bounce")}
 }
});

test("advanced On-court exercises (3.0–5.0) use the advanced court of the same focus",()=>{
 assert.ok(advancedExercises.length>=40);
 for(const e of advancedExercises){
  const t=core.timeline(core.fromExercise(e));
  assert.equal(t.reason,null,e.id);assert.equal(t.frame,"advanced");
  assert.equal(t.steps[2].caption,"Tránh: "+e.mistake.split(" · ")[0],e.id);
  const goal=PICKLEUP_ADVANCED_COURT.geometry(e).to;
  assert.deepEqual([t.steps.at(-1).target.x,t.steps.at(-1).target.y],goal,e.id);
  for(const s of t.steps)for(const a of s.actors)assert.ok(inside(AF,a.to),e.id);
 }
});

test("unknown or broken exercises get no animation instead of a wrong one",()=>{
 for(const e of [null,{},{skill:"juggling",name:"x",setup:"y"},{skill:"serve",name:""},{skill:"dink",name:"x"},{advanced:true,skill:"dink",name:"x",setup:"y"}])
  assert.equal(core.fromExercise(e),null,JSON.stringify(e));
 assert.equal(geometry({id:"serve-9",skill:"serve"}),null);
 assert.equal(geometry({id:"PU24-1",skill:"serve"}),null);
 assert.equal(core.timeline(core.fromExercise({id:"serve-x",skill:"serve",name:"n",setup:"s"}),{geometry}).reason,"no_geometry");
});
