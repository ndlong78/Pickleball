/* V5.43.1 (ADR-0013) — pure planning for the lesson video export and the real-footage shot lists.
 * No browser, network or files: scripts/render-lesson-videos.cjs draws the frames, this decides what and how long. */
"use strict";
// The static diagram tables (same targets as in the app); they register on globalThis outside a browser.
require("../../court-diagrams.js");require("../../advanced-diagrams.js");
const core=require("../../modules/lesson-animation-core.js");

const FPS=12,INTRO=4,OUTRO=4,READ_CHARS_PER_SECOND=13,HOLD_MIN=3,HOLD_MAX=8;
const NOTE="Sơ đồ minh họa vị trí và đường bóng, không thay hướng dẫn kỹ thuật của HLV.";
const clean=v=>typeof v==="string"?v.replace(/\s+/g," ").trim():"";
const hold=text=>Math.min(HOLD_MAX,Math.max(HOLD_MIN,Math.round(clean(text).length/READ_CHARS_PER_SECOND*10)/10));
/** True for the 4.0–5.0 lessons that no human coach has reviewed yet (PROD-08). */
const unreviewed=lesson=>/^4\.[05]/.test(String(lesson.level||""));

/** Video plan for one lesson: intro card, each animated step then a reading hold, outro card. */
function plan(lesson,{fps=FPS,geometry}={}){
 const timeline=core.timeline(lesson,geometry?{geometry}:{});
 if(timeline.reason)throw new Error(lesson.id+": no animation ("+timeline.reason+")");
 const animate=Math.round(core.STEP_MS/1000*fps);
 const segments=[{kind:"intro",seconds:INTRO}];
 timeline.steps.forEach((step,index)=>segments.push({kind:"step",index,animateFrames:animate,holdSeconds:hold(step.caption),caption:step.caption}));
 segments.push({kind:"outro",seconds:OUTRO});
 const seconds=segments.reduce((n,s)=>n+(s.kind==="step"?s.animateFrames/fps+s.holdSeconds:s.seconds),0);
 return {id:lesson.id,fps,timeline,segments,seconds:Math.round(seconds*10)/10,
  intro:{kicker:"PickleUp · Học viện · "+clean(lesson.level)+(lesson.skillName?" · "+clean(lesson.skillName):""),title:"Tuần "+lesson.week+" · "+clean(lesson.title),goal:clean(lesson.goal),setup:clean(lesson.setup)},
  outro:{lines:[NOTE,...(unreviewed(lesson)?["Bài 4.0–5.0: rà soát nội bộ, chưa có HLV người duyệt."]:[]),"Mở bài "+lesson.id+" trong app PickleUp → Học viện để tập với đồng hồ từng bước."]}};
}
const fileName=lesson=>lesson.id+".mp4";

/** Shot list (Markdown) for filming the lesson with real people, 30–60 seconds. */
function shotList(lesson){
 const cues=(lesson.cues||[]).map(clean).filter(Boolean),mistake=clean(lesson.mistakes?.[0]);
 const rows=[
  ["1. Bố trí","`top` hoặc `back`, máy cố định","Sân, vật đánh dấu ở: "+clean(lesson.zone||"vùng mục tiêu"),clean(lesson.setup)],
  ...cues.map((c,i)=>[(i+2)+". Điểm chính "+(i+1),i===0?"`side` (tư thế)":"`back` (hướng bóng)","Làm chậm 1 lần, rồi tốc độ thật 2 lần",c]),
  [(cues.length+2)+". Lỗi hay gặp","`side`",mistake?"Làm sai rồi làm đúng: "+mistake:"Một lỗi thường gặp và cách sửa","Tránh: "+(mistake||"…")],
  [(cues.length+3)+". Bài kiểm tra","`back`","Đếm "+(lesson.assessment?.attempts||20)+" lần, ngưỡng tham khảo "+(lesson.assessment?.target??"?")+"/"+(lesson.assessment?.attempts||20),clean(lesson.assessment?.instruction)]
 ];
 const cell=v=>String(v).replace(/\|/g,"\\|");
 return ["# "+lesson.id+" — "+clean(lesson.title),"",
  "Cấp độ "+clean(lesson.level)+" · "+clean(lesson.skillName||lesson.skill)+" · tuần "+lesson.week+". Mục tiêu: "+clean(lesson.goal),"",
  "| Cảnh | Góc máy | Nội dung | Lời/phụ đề |","|---|---|---|---|",...rows.map(r=>"| "+r.map(cell).join(" | ")+" |"),"",
  "**Đạo cụ:** "+clean(lesson.setup),"",
  "**Quay:** ngang, 1080p, 60 fps (dùng lại được cho hiệu chỉnh phân tích video), ánh sáng đều, cả người và bóng trong khung. Chỉ quay người đã đồng ý.","",
  "**An toàn:** khởi động 10′ trước khi quay, giày sân, mặt sân khô; dừng khi đau.","",
  "**Sau khi quay:** HLV duyệt → YouTube (unlisted) → CMS: thêm vào `media` của "+lesson.id+" (ID 11 ký tự, `angle`, giây bắt đầu/kết thúc), tăng `revision`.",""].join("\n");
}
module.exports={plan,shotList,fileName,hold,unreviewed,FPS,NOTE};
