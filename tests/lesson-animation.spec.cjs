const {test,expect}=require("@playwright/test");
const settled=page=>page.evaluate(async()=>{await PICKLEUP_PAGE_LOADER.ensure("academy");await Promise.all([window.PICKLEUP_ACTIVITY?.ready,window.PICKLEUP_PLANS?.ready]);await new Promise(requestAnimationFrame)});
const visit=(page,id)=>page.evaluate(id=>document.dispatchEvent(new CustomEvent("pickleup:academy-request-lesson",{detail:{id}})),id);
const legacy=page=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

for(const width of [390,820,1180,1440])test.describe("V5.43 lesson court animation "+width,()=>{
 test.use({viewport:{width,height:900}});
 for(const id of ["PU-001","PU-101"])test("opens on request, steps with the lesson cues, never saves "+id,async({page})=>{
  await page.goto("/?page=academy");await settled(page);await visit(page,id);
  const detail=page.locator("#academyDetail"),anim=detail.locator("[data-lesson-animation]");
  await expect(detail).toContainText(await page.evaluate(id=>PICKLEUP_CURRICULUM.find(l=>l.id===id).title,id));
  await expect(anim.locator("svg")).toHaveCount(0,{timeout:1000});
  await expect(anim).toContainText("không thay hướng dẫn kỹ thuật của HLV");
  const before=await legacy(page);
  await anim.locator("[data-anim-open]").click();
  const cues=await page.evaluate(id=>PICKLEUP_CURRICULUM.find(l=>l.id===id).cues,id);
  await expect(anim.locator(".lesson-anim-svg")).toBeVisible();
  await expect(anim.locator(".lesson-anim-caption")).toHaveText(cues[0]);
  await expect(anim.locator(".lesson-anim-count")).toHaveText("Bước 1/4");
  await expect(anim.locator("[data-anim=play]")).toBeFocused();
  // Keyboard-only stepping.
  await anim.locator("[data-anim=next]").focus();await page.keyboard.press("Enter");
  await expect(anim.locator(".lesson-anim-caption")).toHaveText(cues[1]);
  await page.keyboard.press("Enter");await page.keyboard.press("Enter");
  await expect(anim.locator(".lesson-anim-caption")).toContainText("Kiểm tra:");
  await expect(anim.locator("[data-anim=next]")).toBeDisabled();
  await anim.locator("[data-anim=prev]").click();await expect(anim.locator(".lesson-anim-caption")).toHaveText(cues[2]);
  expect(await overflow(page)).toBeLessThanOrEqual(2);
  expect(await legacy(page)).toBe(before);
 });
});

test("plays through to the end, then offers a replay; leaving the route stops it",async({page})=>{
 await page.clock.install();
 await page.goto("/?page=academy");await settled(page);await visit(page,"PU-007");
 const anim=page.locator("#academyDetail [data-lesson-animation]");
 await anim.locator("[data-anim-open]").click();
 await expect(anim.locator("[data-anim=play]")).toHaveText("⏸ Tạm dừng");
 await page.clock.runFor(2700);await expect(anim.locator(".lesson-anim-count")).toHaveText("Bước 2/4");
 await page.clock.runFor(3*2700);await expect(anim.locator("[data-anim=play]")).toHaveText("↺ Xem lại");
 await expect(anim.locator(".lesson-anim-count")).toHaveText("Bước 4/4");
 await anim.locator("[data-anim=play]").click();await expect(anim.locator(".lesson-anim-count")).toHaveText("Bước 1/4");
 await expect(anim.locator("[data-anim=play]")).toHaveText("⏸ Tạm dừng");
 await page.evaluate(()=>PICKLEUP_ROUTER.openPage("progress"));
 expect(await page.evaluate(()=>PickleUpLessonAnimation.active.playing)).toBe(false);
});

test("reduced motion: nothing moves on its own; each step shows its end frame",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.clock.install();
 await page.goto("/?page=academy");await settled(page);await visit(page,"PU-013");
 const anim=page.locator("#academyDetail [data-lesson-animation]");
 await anim.locator("[data-anim-open]").click();
 await expect(anim.locator("[data-anim=play]")).toHaveText("▶ Xem từng bước");
 await page.clock.runFor(10000);
 await expect(anim.locator(".lesson-anim-count")).toHaveText("Bước 1/4");
 expect(await page.evaluate(()=>PickleUpLessonAnimation.active.playing)).toBe(false);
});

test("works offline once the Academy has been cached by the service worker",async({page,context})=>{
 await page.goto("/?page=academy");await settled(page);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.reload();await settled(page);
 await expect.poll(()=>page.evaluate(async()=>{
  const files=["modules/lesson-animation-core.js","modules/lesson-animation-ui.js"];
  return (await Promise.all(files.map(f=>caches.match(new URL(f+"?v="+window.PICKLEUP_BUILD,location.href).href)))).every(Boolean);
 })).toBe(true);
 await context.setOffline(true);
 try{
  await page.reload();await settled(page);await visit(page,"PU-001");
  const anim=page.locator("#academyDetail [data-lesson-animation]");
  await anim.locator("[data-anim-open]").click();
  await expect(anim.locator(".lesson-anim-svg")).toBeVisible();
 }finally{await context.setOffline(false)}
});
