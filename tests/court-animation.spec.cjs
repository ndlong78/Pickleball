const {test,expect}=require("@playwright/test");
const legacy=page=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

async function basicPlan(page){
 await page.goto("/?page=coach");
 const scores={serve:15,return:13,dink:12,volley:14,position:16,strategy:10};
 for(const [skill,value] of Object.entries(scores))await page.locator("#pc-"+skill).fill(String(value));
 await page.locator("#pcGenerate").click();
 await expect(page.locator("#pcPlan")).toContainText("Chiến thuật");
 await page.locator("#pcOpenRun").click();
 await expect(page.locator("#pcRunPlayer")).toBeVisible();
}

for(const width of [390,820,1180,1440])test.describe("V5.44 On-court animation "+width,()=>{
 test.use({viewport:{width,height:900}});
 test("opens on request beside the static diagram, survives Start/Pause, resets on the next part, never saves",async({page})=>{
  await basicPlan(page);
  const diagram=page.locator("#pcRunDiagram");
  await expect(diagram.locator("[data-anim-open]")).toHaveCount(0);
  await page.locator("#pcRunNext").click();
  const exercise=await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem("pickleup_plans_v24")||"[]").at(-1);return p&&p.exercises[0]});
  await expect(diagram.locator("svg").first()).toBeVisible();
  await expect(diagram).toContainText("không thay hướng dẫn kỹ thuật của HLV");
  const before=await legacy(page);
  await diagram.locator("[data-anim-open]").click();
  await expect(diagram.locator(".lesson-anim-svg")).toBeVisible();
  // The static diagram steps aside while the animation (which ends on the same spot) is open.
  await expect(diagram.locator("svg:not(.lesson-anim-svg)")).toBeHidden();
  await expect(diagram.locator(".lesson-anim-caption")).toHaveText(/^Bố trí: /);
  expect(exercise).toBeTruthy();
  await expect(diagram.locator(".lesson-anim-caption")).toHaveText("Bố trí: "+exercise.setup);
  await expect(diagram.locator(".lesson-anim-count")).toHaveText("Bước 1/4");
  await diagram.locator("[data-anim=next]").click();await diagram.locator("[data-anim=next]").click();
  await expect(diagram.locator(".lesson-anim-caption")).toHaveText(/^Tránh: /);
  // The clock re-renders the page; the animation must stay where it is.
  await page.locator("#pcRunStart").click();await page.locator("#pcRunStart").click();
  await expect(diagram.locator(".lesson-anim-count")).toHaveText("Bước 3/4");
  expect(await overflow(page)).toBeLessThanOrEqual(2);
  // Opening and stepping the animation writes nothing (the clock's own state is compared out).
  const after=JSON.parse(await legacy(page)).filter(([k])=>!/clock|run|checkpoint/i.test(k));
  expect(after).toEqual(JSON.parse(before).filter(([k])=>!/clock|run|checkpoint/i.test(k)));
  await page.locator("#pcRunNext").click();
  await expect(diagram.locator(".lesson-anim-svg")).toHaveCount(0);
  await expect(diagram.locator("[data-anim-open]")).toHaveCount(1);
  await expect(diagram.locator("svg").first()).toBeVisible();
  expect(await page.evaluate(()=>PickleUpLessonAnimation.active.playing)).toBe(false);
 });
});

test("advanced plan (3.0–5.0) animates on the advanced court",async({page})=>{
 await page.goto("/?page=coach");
 const scores={third:12,reset:10,movement:15,counter:14,doubles:13,decision:11};
 for(const [key,value] of Object.entries(scores))await page.locator("#acInput-"+key).fill(String(value));
 await page.locator("#acCoachCreate").click();
 await page.locator("#acCoachRun").click();
 await expect(page.locator("#pcRunPlayer")).toBeVisible();
 await page.locator("#pcRunNext").click();
 const diagram=page.locator("#pcRunDiagram");
 await diagram.locator("[data-anim-open]").click();
 await expect(diagram.locator(".lesson-anim-svg")).toHaveAttribute("viewBox","0 0 360 370");
 await expect(diagram.locator(".lesson-anim-legend")).toContainText("Đ: đồng đội");
 await expect(diagram.locator(".lesson-anim-caption")).toHaveText(/^Bố trí: /);
});

test("leaving the route stops the On-court animation",async({page})=>{
 await basicPlan(page);await page.locator("#pcRunNext").click();
 await page.locator("#pcRunDiagram [data-anim-open]").click();
 await expect(page.locator("#pcRunDiagram [data-anim=play]")).toHaveText("⏸ Tạm dừng");
 await page.evaluate(()=>PICKLEUP_ROUTER.openPage("progress"));
 expect(await page.evaluate(()=>PickleUpLessonAnimation.active.playing)).toBe(false);
});
