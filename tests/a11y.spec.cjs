const {test,expect}=require("@playwright/test");
const fs=require("node:fs"),path=require("node:path");
// V5.40.1 (plan G4): WCAG 2.1 A/AA automated checks with axe-core on every route at the four required widths
// (AGENTS [UX-01], [UX-02]). Automated checks find a subset of problems; this is not a full accessibility audit.
const AXE=fs.readFileSync(path.join(__dirname,"../node_modules/axe-core/axe.min.js"),"utf8");
const PAGES=["home","journey","coach","court","academy","progress","matches","video","settings"];
for(const width of [390,820,1180,1440]){
 test("no WCAG 2.1 A/AA violations on the nine pages at "+width,async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width,height:900});
  const found=[];
  for(const id of PAGES){
   await page.goto("/?page="+id);
   await page.evaluate(id=>PICKLEUP_PAGE_LOADER.ensure(id),id);
   await page.addScriptTag({content:AXE});
   const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]},resultTypes:["violations"]})).violations
    .map(v=>v.impact+" "+v.id+" ("+v.nodes.length+"): "+v.nodes.slice(0,2).map(n=>n.target.join(" ")).join(" | ")));
   for(const v of violations)found.push(id+": "+v);
  }
  expect(found,found.join("\n")).toEqual([]);
 });
}
// V5.47.1: the admin CMS (editor with a lesson open, video rows and the bulk-video preview) and its locked gate.
for(const width of [390,1440]){
 test("no WCAG 2.1 A/AA violations in the CMS editor and its admin gate at "+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  const scan=async()=>{await page.addScriptTag({content:AXE});return page.evaluate(async()=>(await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]},resultTypes:["violations"]})).violations
   .map(v=>v.impact+" "+v.id+" ("+v.nodes.length+"): "+v.nodes.slice(0,2).map(n=>n.target.join(" ")).join(" | ")))};
  await page.goto("/Pickleball/cms/");
  await expect(page.locator("#status")).toContainText("Đã tải");
  await page.locator("#lessonList button[data-id=\"PU-001\"]").click();
  await page.locator("#addVideo").click();
  await page.locator("#bulkVideoBox summary").click();
  await page.locator("#bulkVideoText").fill("PU-002 https://youtu.be/AAAAAAAAAA1\nPU-999 BBBBBBBBBB2");
  await page.locator("#bulkVideoPreview").click();
  await expect(page.locator("#bulkVideoSummary")).toContainText("Sẽ gắn 1 video");
  const found=(await scan()).map(v=>"editor: "+v);
  // The gate as non-admins see it (a host without accounts other than this computer).
  await page.evaluate(()=>{document.querySelector("main").hidden=true;const g=document.getElementById("cmsGate");g.hidden=false;g.querySelector("[data-gate-link]").hidden=false});
  found.push(...(await scan()).map(v=>"gate: "+v));
  expect(found,found.join("\n")).toEqual([]);
 });
}
