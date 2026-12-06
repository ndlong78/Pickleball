const test=require("node:test"),assert=require("node:assert/strict");
globalThis.window=globalThis;
require("../curriculum.js");require("../advanced-curriculum.js");
const video=require("../scripts/lesson-video/plan.cjs");
const {args}=require("../scripts/render-lesson-videos.cjs");
const lessons=globalThis.PICKLEUP_CURRICULUM;

test("all 120 lessons plan a 30–60 s video: intro, the animated steps with a reading hold, outro",()=>{
 assert.equal(lessons.length,120);
 for(const lesson of lessons){
  const p=video.plan(lesson);
  assert.equal(p.id,lesson.id);
  assert.ok(p.seconds>=30&&p.seconds<=60,lesson.id+" "+p.seconds);
  assert.equal(p.segments[0].kind,"intro");assert.equal(p.segments.at(-1).kind,"outro");
  const steps=p.segments.filter(s=>s.kind==="step");
  assert.equal(steps.length,p.timeline.steps.length,lesson.id);
  assert.equal(steps.length,4,lesson.id);
  for(const s of steps){
   assert.ok(s.holdSeconds>=3&&s.holdSeconds<=8,lesson.id);
   assert.ok(s.animateFrames>0);
   assert.ok(s.caption.length>0,lesson.id);
  }
  assert.deepEqual(steps.slice(0,3).map(s=>s.caption),lesson.cues,lesson.id+" captions are the lesson cues");
  assert.match(steps[3].caption,/^Kiểm tra: /);
  assert.ok(p.intro.title.includes(lesson.title),lesson.id);
  assert.ok(p.outro.lines.includes(video.NOTE),lesson.id+" keeps the diagram note");
 }
});

test("the 4.0–5.0 lessons say no human coach has reviewed them; the others do not",()=>{
 for(const lesson of lessons){
  const says=video.plan(lesson).outro.lines.some(l=>/chưa có HLV người duyệt/.test(l));
  assert.equal(says,/^4\.[05]/.test(lesson.level),lesson.id);
 }
 assert.equal(lessons.filter(video.unreviewed).length,40);
});

test("a lesson without an animation fails loudly instead of exporting a still video",()=>{
 assert.throws(()=>video.plan({id:"X",skill:"juggling",week:1,cues:["a"]}),/no animation \(unsupported\)/);
});

test("reading hold grows with the caption and stays within 3–8 s",()=>{
 assert.equal(video.hold("ngắn"),3);
 assert.equal(video.hold("x".repeat(500)),8);
 assert.equal(video.hold("x".repeat(65)),5);
});

test("shot lists cover setup, every cue, a common mistake and the check, as a valid table",()=>{
 for(const lesson of lessons){
  const md=video.shotList(lesson),rows=md.split("\n").filter(l=>l.startsWith("| ")&&!l.startsWith("| Cảnh"));
  assert.ok(md.startsWith("# "+lesson.id+" — "),lesson.id);
  for(const cue of lesson.cues)assert.ok(md.includes(cue.replace(/\|/g,"\\|")),lesson.id+" cue");
  assert.match(md,/Bài kiểm tra/);assert.match(md,/Lỗi hay gặp/);
  assert.ok(md.includes(lesson.assessment.instruction),lesson.id);
  assert.equal(rows.length,lesson.cues.length+3,lesson.id);
  // Every row has exactly four cells (escaped pipes do not split a cell).
  for(const r of rows)assert.equal(r.split(/(?<!\\)\|/).length-2,4,lesson.id+" "+r);
  assert.match(md,/Chỉ quay người đã đồng ý/);
 }
});

test("render CLI arguments are validated",()=>{
 assert.deepEqual(args(["--out","v","--only","PU-001, PU-101","--fps","10"]),{out:"v",only:["PU-001","PU-101"],fps:10});
 assert.throws(()=>args(["--fps","60"]),/6–30/);
 assert.throws(()=>args(["--bogus"]),/unknown argument/);
 assert.equal(video.fileName({id:"PU-007"}),"PU-007.mp4");
});
