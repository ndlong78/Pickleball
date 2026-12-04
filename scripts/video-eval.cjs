#!/usr/bin/env node
/* Run the app's own video analysis on a folder of labelled clips and report agreement (plan G3).
 *
 *   npm run video:eval -- --clips ~/pickleup-clips [--out video-eval-out] [--sweep] [--executable /path/to/chrome]
 *
 * The folder holds the clips and labels.csv (see docs/VIDEO_CALIBRATION.md). The app is built to dist/ and served on
 * 127.0.0.1; the analysis runs in headless Chromium exactly as on a phone, with the pinned, hash-checked MediaPipe
 * engine downloaded from its CDN. Clips never leave this machine and are never written into the repository; the
 * report holds file names, the summary measurements and findings only. Non-WebM clips are transcoded to VP9 with
 * ffmpeg first, because Playwright's Chromium has no H.264/HEVC decoder. */
"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),http=require("node:http");
const {execFileSync}=require("node:child_process");
const evalCore=require("./video-eval-core.cjs");
const root=path.resolve(__dirname,"..");

function parseArgs(argv){
 const o={mode:"ready",out:"video-eval-out",sweep:false,executable:process.env.PICKLEUP_CHROMIUM||null,engineCache:path.join(os.homedir(),".cache","pickleup-video-engine")};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==="--clips")o.clips=argv[++i];
  else if(a==="--out")o.out=argv[++i];
  else if(a==="--sweep")o.sweep=true;
  else if(a==="--mode"){o.mode=argv[++i];if(!["ready","serve"].includes(o.mode))throw new Error("--mode is ready or serve")}
  else if(a==="--executable")o.executable=argv[++i];
  else if(a==="--engine-cache")o.engineCache=argv[++i];
  else throw new Error("unknown argument: "+a);
 }
 if(!o.clips)throw new Error("--clips <folder with labels.csv> is required");
 return o;
}

const TYPES={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
function serve(dir){
 const server=http.createServer((req,res)=>{
  let p=decodeURIComponent(new URL(req.url,"http://x").pathname);if(p.endsWith("/"))p+="index.html";
  const f=path.join(dir,p);
  if(!f.startsWith(dir)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
  res.setHeader("content-type",TYPES[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res);
 });
 return new Promise(r=>server.listen(0,"127.0.0.1",()=>r(server)));
}

/* The two engine binaries pinned in modules/video-analysis-ui.js. They are downloaded once with curl (which honours
 * proxy settings) and served to the page from disk; the page still checks every byte against the pinned SHA-256. */
function enginePins(){
 const ui=fs.readFileSync(path.join(root,"modules/video-analysis-ui.js"),"utf8");
 return [...ui.matchAll(/\{url:"(https:[^"]+)",sha256:"([A-Za-z0-9+/=]{44})",bytes:(\d+)/g)].map(m=>({url:m[1],sha256:m[2],bytes:Number(m[3])}));
}
function cachedEngine(dir){
 const pins=enginePins();if(pins.length!==2)throw new Error("expected two pinned engine files in video-analysis-ui.js");
 fs.mkdirSync(dir,{recursive:true});
 return pins.map(pin=>{
  const file=path.join(dir,pin.sha256.replace(/[^A-Za-z0-9]/g,"_")+path.extname(new URL(pin.url).pathname));
  const ok=()=>fs.existsSync(file)&&require("node:crypto").createHash("sha256").update(fs.readFileSync(file)).digest("base64")===pin.sha256;
  if(!ok()){
   try{execFileSync("curl",["-fsSL","--max-time","300","-o",file+".part",pin.url],{stdio:["ignore","ignore","pipe"]})}
   catch(e){
    // jsDelivr only mirrors npm; when it is unreachable, take the same file from the npm package itself.
    const m=/^https:\/\/cdn\.jsdelivr\.net\/npm\/(@?[^@]+)@([^/]+)\/(.+)$/.exec(pin.url);if(!m)throw e;
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"pickleup-npm-"));
    try{
     const tgz=execFileSync("npm",["pack",m[1]+"@"+m[2],"--silent"],{cwd:tmp,encoding:"utf8"}).trim().split("\n").pop();
     execFileSync("tar",["-xzf",tgz,"package/"+m[3]],{cwd:tmp});fs.copyFileSync(path.join(tmp,"package",m[3]),file+".part");
    }finally{fs.rmSync(tmp,{recursive:true,force:true})}
   }
   fs.renameSync(file+".part",file);
   if(!ok()){fs.rmSync(file,{force:true});throw new Error("engine file does not match its pinned SHA-256: "+pin.url)}
  }
  return {url:pin.url,file};
 });
}

function prepare(file,tmp){
 if(/\.webm$/i.test(file))return file;
 const out=path.join(tmp,path.basename(file).replace(/\.[^.]+$/,"")+".webm");
 // Keep the clip as recorded except for the codec; the app downscales to 640 px wide itself.
 try{execFileSync("ffmpeg",["-v","error","-y","-i",file,"-an","-vf","scale='min(1280,iw)':-2","-c:v","libvpx-vp9","-b:v","0","-crf","30","-deadline","realtime","-cpu-used","8",out],{stdio:["ignore","ignore","pipe"]})}
 catch(e){if(e.code==="ENOENT")throw new Error("cần ffmpeg để chuyển "+path.basename(file)+" sang WebM (cài ffmpeg, hoặc tự chuyển clip sang .webm VP9)");throw e}
 return out;
}

async function analyse(page,file){
 await page.evaluate(()=>{window.__vaLast=undefined});
 await page.locator("#vaFile").setInputFiles(file);
 const opened=await page.waitForFunction(()=>{const s=document.getElementById("vaFileStatus").textContent;return !document.getElementById("vaRun").disabled?"ready":/không|Không|quá|tối đa/.test(s)&&!/Đang mở/.test(s)?s:false},null,{timeout:60000}).then(h=>h.jsonValue());
 if(opened!=="ready")return {status:"unreadable",reason:opened};
 await page.locator("#vaRun").click();
 const done=await page.waitForFunction(()=>{const s=document.getElementById("vaFileStatus").textContent;return /^Xong|^Phân tích thất bại/.test(s)?s:false},null,{timeout:300000}).then(h=>h.jsonValue());
 if(/^Phân tích thất bại/.test(done))return {status:"failed",reason:done};
 const record=await page.evaluate(()=>window.__vaLast||null);
 const title=await page.locator("#vaResultTitle").textContent();
 if(record)return {status:"ok",record};
 return {status:/Chưa đủ dữ liệu/.test(title)?"insufficient":"failed",reason:title};
}

/* G5 spike: dense sampling (30 fps by seeking) with the app's own, hash-checked engine; landmarks stay in this
 * process and only the serve summary reaches the report. */
const serveCore=require("./video-spike/serve-core.cjs");
const SERVE_IDS=["serve_contact_high","serve_not_upward"];
async function analyseServe(page,file){
 await page.locator("#vaFile").setInputFiles(file);
 const opened=await page.waitForFunction(()=>{const s=document.getElementById("vaFileStatus").textContent;return !document.getElementById("vaRun").disabled?"ready":/không|Không|quá|tối đa/.test(s)&&!/Đang mở/.test(s)?s:false},null,{timeout:60000}).then(h=>h.jsonValue());
 if(opened!=="ready")return {status:"unreadable",reason:opened};
 const sample=await page.evaluate(async()=>{
  const engine=await window.PICKLEUP_VIDEO_UI.loadEngine(),v=document.getElementById("vaVideo");
  const w=Math.min(640,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth),c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d"),frames=[];
  window.__serveTs=Math.max(window.__serveTs||0,1e9);
  for(let t=0;t<v.duration;t+=1/30){
   v.currentTime=Math.min(t,v.duration-0.001);
   await new Promise(r=>v.addEventListener("seeked",r,{once:true}));
   ctx.drawImage(v,0,0,w,h);
   window.__serveTs+=34;
   const r=engine.detectForVideo(c,window.__serveTs),lm=r&&r.landmarks&&r.landmarks[0];
   frames.push({t,landmarks:lm?lm.map(p=>({x:p.x,y:p.y,visibility:p.visibility})):[]});
  }
  return {frames,size:{width:v.videoWidth,height:v.videoHeight}};
 });
 const r=serveCore.analyzeServe(sample.frames,sample.size);
 if(r.status!=="ok")return {status:"insufficient",reason:r.reason,summary:r};
 return {status:"ok",findings:r.findings.map(f=>f.id),summary:{...r,caveats:undefined}};
}

async function main(argv){
 const o=parseArgs(argv),dir=path.resolve(o.clips);
 const ids=o.mode==="serve"?SERVE_IDS:require(path.join(root,"modules/video-analysis-core.js")).FINDING_IDS;
 const {rows,errors}=evalCore.parseLabels(fs.readFileSync(path.join(dir,"labels.csv"),"utf8"),ids);
 if(errors.length)throw new Error("labels.csv:\n - "+errors.join("\n - "));
 if(!rows.length)throw new Error("labels.csv has no clips");
 for(const r of rows)if(!fs.existsSync(path.join(dir,r.file)))throw new Error("missing clip: "+r.file);
 execFileSync(process.execPath,[path.join(root,"scripts/build-cloudflare.cjs")],{cwd:root,stdio:"ignore"});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"pickleup-eval-")),server=await serve(path.join(root,"dist"));
 const {chromium}=require("@playwright/test");
 const browser=await chromium.launch(o.executable?{executablePath:o.executable}:{});
 const results=new Map();let engine=null;
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},serviceWorkers:"block"});
  for(const e of cachedEngine(o.engineCache))await page.route(e.url,route=>route.fulfill({status:200,headers:{"access-control-allow-origin":"*","content-type":"application/octet-stream"},body:fs.readFileSync(e.file)}));
  await page.addInitScript(()=>document.addEventListener("pickleup:video-result",e=>{window.__vaLast=e.detail&&e.detail.payload||null}));
  await page.goto("http://127.0.0.1:"+server.address().port+"/?page=video");
  await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("video"));
  await page.locator("#vaLoad").click();
  await page.waitForFunction(()=>window.PICKLEUP_VIDEO_UI.isReady()||/không khớp|Không tải|chưa hỗ trợ|Không khởi động/.test(document.getElementById("vaEngineStatus").textContent),null,{timeout:300000});
  if(!(await page.evaluate(()=>window.PICKLEUP_VIDEO_UI.isReady())))throw new Error("engine: "+await page.locator("#vaEngineStatus").textContent());
  engine=await page.evaluate(()=>window.PICKLEUP_VIDEO_UI.ENGINE.id);
  for(const [i,r] of rows.entries()){
   process.stdout.write("["+(i+1)+"/"+rows.length+"] "+r.file+" … ");
   let res;try{const clip=prepare(path.join(dir,r.file),tmp);res=o.mode==="serve"?await analyseServe(page,clip):await analyse(page,clip)}catch(e){res={status:"failed",reason:String(e.message).slice(0,200)}}
   results.set(r.file,res);process.stdout.write(res.status+"\n");
  }
 }finally{await browser.close();server.close();fs.rmSync(tmp,{recursive:true,force:true})}
 const vcore=require(path.join(root,"modules/video-analysis-core.js")),isServe=o.mode==="serve";
 const report={generatedAt:new Date().toISOString(),mode:o.mode,version:isServe?serveCore.VERSION:vcore.VERSION,engine,
  thresholds:isServe?serveCore.DEFAULTS:vcore.THRESHOLDS,compare:evalCore.compare(rows,results,vcore.THRESHOLDS,ids),
  sweep:o.sweep&&!isServe?evalCore.sweep(rows,results):null,
  clips:rows.map(r=>({file:r.file,status:results.get(r.file).status,reason:results.get(r.file).reason||null,record:results.get(r.file).record||results.get(r.file).summary||null}))};
 const out=path.resolve(o.out);fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,1));
 fs.writeFileSync(path.join(out,"report.md"),evalCore.markdown(report));
 console.log("\n"+evalCore.markdown(report));
 console.log("Report: "+path.join(out,"report.md"));
 return report;
}

module.exports={parseArgs,main};
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error("video-eval: "+e.message);process.exitCode=1});
