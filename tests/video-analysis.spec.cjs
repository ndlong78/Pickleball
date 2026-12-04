const {test,expect}=require("@playwright/test");
const {navigate}=require("./helpers/navigation.cjs");
const REMOTE=/cdn\.jsdelivr\.net|storage\.googleapis\.com/;

for(const screen of [
 {name:"narrow phone",width:320,height:640},
 {name:"iPhone",width:390,height:844},
 {name:"iPad portrait",width:820,height:1180},
 {name:"iPad landscape",width:1180,height:820},
 {name:"Desktop",width:1440,height:900}
]){
 test.describe("V5.37 video analysis - "+screen.name,()=>{
  test.use({viewport:{width:screen.width,height:screen.height}});
  test("route opens from the menu, shows privacy notices and downloads nothing until asked",async({page})=>{
   const remote=[];page.on("request",r=>{if(REMOTE.test(r.url()))remote.push(r.url())});
   await page.goto("/?page=home");
   const before=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()));
   await navigate(page,"video");
   await expect(page).toHaveURL(/\?page=video/);
   await expect(page.locator("#pageHeading")).toHaveText("🎥 Phân tích động tác");
   await expect(page.locator("#pageKicker")).toHaveText("PICKLEUP · 8/9");
   await expect(page.locator("#videoAnalysis")).toBeVisible();
   await expect(page.locator("#videoAnalysis .va-privacy")).toContainText("Video không rời thiết bị");
   await expect(page.locator("#videoAnalysis .va-caution")).toContainText("chưa được HLV kiểm chứng");
   await expect(page.locator("#vaLoad")).toBeEnabled();
   await expect(page.locator("#vaRun")).toBeDisabled();
   await expect(page.locator("#vaStage")).toBeHidden();
   await expect(page.locator("#vaHistory")).toBeVisible();
   await expect(page.locator("#vaHistoryStatus")).toHaveText("Bản này không có tài khoản nên số đo không được lưu. Kết quả chỉ hiện trên trang.");
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   for(const id of ["vaLoad","vaRun"]){const box=await page.locator("#"+id).boundingBox();expect(box.height).toBeGreaterThanOrEqual(44)}
   expect(remote).toEqual([]);
   expect(await page.evaluate(()=>!!window.PICKLEUP_PAGE_LOADER.isLoaded("modules/video-analysis-ui.js"))).toBe(true);
   expect(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()))).toBe(before);
   await navigate(page,"court");
   await expect(page.locator("#pcOnCourt")).toBeVisible();
   await expect(page.locator("#videoAnalysis")).toBeHidden();
  });
 });
}

test("Home does not load the video analysis modules or vendor engine",async({page})=>{
 await page.goto("/?page=home");
 await expect(page.locator("#weekList .week").first()).toBeVisible();
 const names=await page.evaluate(()=>performance.getEntriesByType("resource").map(x=>x.name));
 expect(names.some(n=>/video-analysis|vendor\/mediapipe/.test(n))).toBe(false);
});

test.describe("engine integrity",()=>{
 // page.route() cannot see requests a service worker handles (WebKit), so block the worker here.
 test.use({serviceWorkers:"block"});
test("tampered engine downloads are refused by the pinned SHA-256 and nothing runs",async({page})=>{
 const served=[];
 await page.route(REMOTE,route=>{served.push(route.request().url());route.fulfill({status:200,headers:{"access-control-allow-origin":"*","content-type":"application/octet-stream"},body:Buffer.alloc(1024,7)})});
 const imported=[];page.on("request",r=>{if(r.url().includes("vendor/mediapipe/"))imported.push(r.url())});
 await page.goto("/?page=video");
 await expect(page.locator("#vaLoad")).toBeEnabled();
 const before=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()));
 await page.locator("#vaLoad").click();
 await expect(page.locator("#vaEngineStatus")).toContainText("không khớp mã băm");
 await expect(page.locator("#vaLoad")).toBeEnabled();
 await expect(page.locator("#vaRun")).toBeDisabled();
 expect(await page.evaluate(()=>window.PICKLEUP_VIDEO_UI.isReady())).toBe(false);
 expect(served.some(u=>u.endsWith(".wasm"))).toBe(true);
 expect(served.some(u=>u.endsWith(".task"))).toBe(true);
 expect(imported,"engine JS must not be imported before both hashes pass").toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()))).toBe(before);
});
});

test("a video can be picked from the device library; the camera is a separate optional input",async({page})=>{
 await page.goto("/?page=video");
 await expect(page.locator("#vaFile")).not.toHaveAttribute("capture",/.*/);
 await expect(page.locator("#vaFile")).toHaveAttribute("accept",/^video\/\*,.*\.mov/);
 await expect(page.locator('label[for="vaFile"]')).toContainText("Chọn video từ máy");
 await expect(page.locator("#vaCapture")).toHaveAttribute("capture","environment");
 await expect(page.locator('label[for="vaCapture"]')).toContainText("Quay video mới");
 await expect(page.locator("#videoAnalysis")).toContainText("không gửi lên máy chủ");
 await page.locator("#vaCapture").setInputFiles({name:"notes.txt",mimeType:"text/plain",buffer:Buffer.from("not a video")});
 await expect(page.locator("#vaFileStatus")).toHaveText("Tệp này không phải video.");
});

test("non-video files are rejected without creating a preview",async({page})=>{
 await page.goto("/?page=video");
 await page.locator("#vaFile").setInputFiles({name:"notes.txt",mimeType:"text/plain",buffer:Buffer.from("not a video")});
 await expect(page.locator("#vaFileStatus")).toHaveText("Tệp này không phải video.");
 await expect(page.locator("#vaStage")).toBeHidden();
 await expect(page.locator("#vaRun")).toBeDisabled();
});

test("V5.38 without an account a result cannot be saved and nothing is sent or stored",async({page})=>{
 const sent=[];page.on("request",r=>{if(r.method()!=="GET"||/supabase|\/rest\/v1\//.test(r.url()))sent.push(r.method()+" "+r.url())});
 await page.goto("/?page=video");
 await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("video"));
 const before=await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()));
 await expect(page.locator("#vaSave")).toBeHidden();
 await page.evaluate(()=>{document.getElementById("vaResult").hidden=false;document.dispatchEvent(new CustomEvent("pickleup:video-result",{detail:{payload:{analysis_version:"ready-v1",skill:"position",status:"ok",frames_total:20,frames_valid:20,engine:"mediapipe-1.2.3-pose_landmarker_lite",occurred_at:new Date().toISOString()}}}))});
 await expect(page.locator("#vaSave")).toBeVisible();
 await expect(page.locator("#vaSaveBtn")).toBeDisabled();
 await expect(page.locator("#vaSaveStatus")).toContainText("không có tài khoản");
 expect((await page.locator("#vaSaveBtn").boundingBox()).height).toBeGreaterThanOrEqual(44);
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent("pickleup:video-result",{detail:{payload:null}})));
 await expect(page.locator("#vaSave")).toBeHidden();
 expect(sent).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify(Object.keys(localStorage).sort()))).toBe(before);
});

test.describe("script load race",()=>{
 // page.route() cannot hold a script the service worker serves (WebKit, LL-013 follow-up), so block the worker.
 test.use({serviceWorkers:"block"});
test("a file picked before the analysis script has loaded is still handled",async({page})=>{
 // Hold the UI script so the page markup is visible while no listener exists yet (slow network on a phone).
 let release;const held=new Promise(r=>release=r);
 await page.route(/modules\/video-analysis-ui\.js/,async route=>{await held;await route.continue()});
 await page.goto("/?page=home");
 const ensured=page.evaluate(()=>{PICKLEUP_ROUTER.openPage("video");return PICKLEUP_PAGE_LOADER.ensure("video")});
 await expect(page.locator("#vaFile")).toBeAttached();
 expect(await page.evaluate(()=>!!window.PICKLEUP_VIDEO_UI)).toBe(false);
 await page.locator("#vaFile").setInputFiles({name:"notes.txt",mimeType:"text/plain",buffer:Buffer.from("not a video")});
 release();await ensured;
 await expect(page.locator("#vaFileStatus")).toHaveText("Tệp này không phải video.");
 await expect(page.locator("#vaStage")).toBeHidden();
});
});

test.describe("V5.40 trend of saved measurements",()=>{
 // A fake signed-in account: the real store/UI code runs; only the network RPC is replaced.
 // addInitScript sends only the function source, so the rows travel as its argument.
 const fakeAccount=rows=>{
  const fake={ready:Promise.resolve(),subscribe(fn){fn({status:"authenticated",user:{id:"A"}});return ()=>{}},async videoRpc(o,m){return m==="list_video_analyses"?{status:"ok",rows:window.__rows}:{status:"deleted"}}};
  window.__rows=rows;
  Object.defineProperty(window,"PICKLEUP_AUTH_CONFIG",{value:{enabled:true},writable:false});
  Object.defineProperty(window,"PickleUpAuth",{value:{getShared:async()=>fake},writable:false});
 };
 const mk=(d,o={})=>({id:"r"+d,occurred_at:"2026-12-0"+d+"T03:00:00Z",status:"ok",analysis_version:"ready-v1",view_kind:"side",knee_angle:170-d*5,hip_angle:172-d,stance_ratio:null,hand_height:0.1*d,finding_primary:null,finding_secondary:null,...o});
 for(const width of [390,1180]){
  test("charts only comparable rows at "+width,async({page})=>{
   await page.setViewportSize({width,height:900});
   await page.addInitScript(fakeAccount,[mk(4),mk(3),mk(2,{view_kind:"front",stance_ratio:1.4}),mk(1)]);
   await page.goto("/?page=video");
   await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("video"));
   await expect(page.locator("#vaTrend")).toBeVisible();
   await expect(page.locator("#vaTrendNote")).toContainText("So 3 lần quay nghiêng");
   await expect(page.locator("#vaTrendNote")).toContainText("1 lần khác góc quay");
   await expect(page.locator("#vaTrendNote")).toContainText("chưa được HLV kiểm chứng");
   await expect(page.locator("#vaTrendCharts figure")).toHaveCount(3);
   await expect(page.locator("#vaTrendCharts figcaption").first()).toHaveText("Góc gối: 165° → 150° qua 3 lần (gợi ý 130–150°, vùng tô)");
   await expect(page.locator("#vaTrendCharts svg").first()).toHaveAttribute("aria-label","Góc gối: 165°, 155°, 150°");
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
 }
 test("no trend with fewer than two comparable rows or without an account",async({page})=>{
  await page.addInitScript(fakeAccount,[mk(2),mk(1,{analysis_version:"ready-v2"})]);
  await page.goto("/?page=video");
  await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("video"));
  await expect(page.locator("#vaHistoryList li")).toHaveCount(2);
  await expect(page.locator("#vaTrend")).toBeHidden();
 });
});
