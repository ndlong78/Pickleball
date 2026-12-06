#!/usr/bin/env node
/* V5.43.1 (ADR-0013) — exports each Academy lesson's court animation as an MP4 (1280×720, H.264, no audio) and writes the
 * real-footage shot list next to it. Runs locally or in .github/workflows/lesson-videos.yml; never uploads anything.
 *   node scripts/render-lesson-videos.cjs --out lesson-videos [--only PU-001,PU-101] [--fps 12]
 * Needs: Playwright Chromium and ffmpeg (libx264). Frames are drawn by the app's own code (frame.html → seek). */
"use strict";
const fs=require("node:fs"),path=require("node:path"),{spawn}=require("node:child_process"),{pathToFileURL}=require("node:url");
const {plan,shotList,fileName,FPS}=require("./lesson-video/plan.cjs");

function args(argv){
 const out={out:"lesson-videos",only:null,fps:FPS};
 for(let i=0;i<argv.length;i++){
  if(argv[i]==="--out")out.out=argv[++i];
  else if(argv[i]==="--only")out.only=String(argv[++i]||"").split(",").map(s=>s.trim()).filter(Boolean);
  else if(argv[i]==="--fps")out.fps=Number(argv[++i]);
  else throw new Error("unknown argument "+argv[i]);
 }
 if(!Number.isInteger(out.fps)||out.fps<6||out.fps>30)throw new Error("--fps must be 6–30");
 return out;
}
function lessons(){
 const sandbox={};sandbox.window=sandbox;
 const run=file=>new Function("window",fs.readFileSync(path.join(__dirname,"..",file),"utf8"))(sandbox);
 run("curriculum.js");run("advanced-curriculum.js");
 return sandbox.PICKLEUP_CURRICULUM;
}
function encoder(file,fps){
 const ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate",String(fps),"-i","-","-c:v","libx264","-preset","medium","-crf","23","-pix_fmt","yuv420p","-r","30","-movflags","+faststart",file],{stdio:["pipe","inherit","inherit"]});
 const done=new Promise((resolve,reject)=>{ff.on("error",reject);ff.on("close",code=>code===0?resolve():reject(new Error("ffmpeg exited "+code)))});
 const write=buf=>new Promise((resolve,reject)=>ff.stdin.write(buf,e=>e?reject(e):resolve()));
 return {async frame(buf,count=1){for(let i=0;i<count;i++)await write(buf)},async close(){ff.stdin.end();await done}};
}
async function render(page,lesson,file,fps){
 const p=plan(lesson,{fps});
 await page.evaluate(([id,video])=>VIDEO_FRAME.load(id,video),[lesson.id,p]);
 const shot=()=>page.screenshot({type:"png"}),out=encoder(file,fps);
 try{
  for(const seg of p.segments){
   if(seg.kind==="intro"){await page.evaluate(()=>VIDEO_FRAME.intro());await out.frame(await shot(),Math.round(seg.seconds*fps));continue}
   if(seg.kind==="outro"){await page.evaluate(()=>VIDEO_FRAME.outro());await out.frame(await shot(),Math.round(seg.seconds*fps));continue}
   let last=null;
   for(let f=0;f<=seg.animateFrames;f++){await page.evaluate(([i,t])=>VIDEO_FRAME.step(i,t),[seg.index,f/seg.animateFrames]);last=await shot();await out.frame(last)}
   await out.frame(last,Math.round(seg.holdSeconds*fps));
  }
 }finally{await out.close()}
 return p.seconds;
}
async function main(){
 const opt=args(process.argv.slice(2)),all=lessons();
 const list=opt.only?opt.only.map(id=>{const l=all.find(x=>x.id===id);if(!l)throw new Error("unknown lesson "+id);return l}):all;
 fs.mkdirSync(path.join(opt.out,"shot-lists"),{recursive:true});
 const {chromium}=require("playwright");
 const browser=await chromium.launch(process.env.PICKLEUP_CHROMIUM?{executablePath:process.env.PICKLEUP_CHROMIUM}:{});
 const index=["id,level,skill,title,file,seconds"];
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.join(__dirname,"lesson-video","frame.html")).href);
  await page.evaluate(()=>document.fonts.ready);
  if(errors.length)throw new Error("frame page error: "+errors.join("; "));
  for(const lesson of list){
   const file=path.join(opt.out,fileName(lesson)),seconds=await render(page,lesson,file,opt.fps);
   fs.writeFileSync(path.join(opt.out,"shot-lists",lesson.id+".md"),shotList(lesson));
   index.push([lesson.id,lesson.level,lesson.skill,JSON.stringify(lesson.title),fileName(lesson),seconds].join(","));
   process.stdout.write(lesson.id+" "+seconds+"s\n");
   if(errors.length)throw new Error("frame page error: "+errors.join("; "));
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(opt.out,"index.csv"),index.join("\n")+"\n");
 fs.writeFileSync(path.join(opt.out,"README.txt"),[
  "PickleUp — video sơ đồ sân cho bài Học viện (ADR-0013).",
  "Mỗi tệp PU-xxx.mp4: 1280×720, không âm thanh, có tiêu đề, phụ đề tiếng Việt và câu lưu ý.",
  "Đây là sơ đồ minh họa, không phải video kỹ thuật. Không thay hướng dẫn của HLV.",
  "Đăng: YouTube → Tải video lên → chế độ Không công khai (Unlisted). Lấy ID 11 ký tự trong đường dẫn.",
  "Gắn vào bài: CMS (/cms/) → bài PU-xxx → Video: ID, góc quay 'top' (Trên cao) → tăng revision → lưu.",
  "shot-lists/PU-xxx.md: kịch bản quay người thật cho cùng bài; video quay xong thay dần video sơ đồ.",""].join("\n"));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1)});
module.exports={args};
