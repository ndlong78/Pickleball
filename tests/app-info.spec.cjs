const {test,expect}=require("@playwright/test");

for(const width of [320,390,820,1440]){
 test("V5.39 Settings shows app info without personal data at "+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto("/?page=settings");
  await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("settings"));
  const card=page.locator("#appInfo");
  await expect(card).toBeVisible();
  await expect(card.locator("dl")).toContainText("Phiên bản ứng dụng");
  const build=await page.evaluate(()=>window.PICKLEUP_BUILD);
  await expect(card.locator("dd").first()).toHaveText(build);
  await expect(card).toContainText("Tài khoản");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect((await page.locator("#appInfoCopy").boundingBox()).height).toBeGreaterThanOrEqual(44);
 });
}

test("V5.39 copying app info writes the same facts and nothing private",async({page})=>{
 await page.goto("/?page=settings");
 await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("settings"));
 await page.evaluate(()=>{
  localStorage.setItem("pickleup_auth_v6",JSON.stringify({user:{id:"11111111-1111-4111-8111-111111111111",email:"qa@example.invalid"},access_token:"fixture-token"}));
  window.__copied=null;Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async t=>{window.__copied=t}}});
 });
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await page.locator("#appInfoCopy").click();
 await expect(page.locator("#appInfoStatus")).toHaveText("Đã sao chép. Dán vào báo cáo kiểm thử.");
 const text=await page.evaluate(()=>window.__copied);
 expect(text).toContain("Phiên bản ứng dụng: "+await page.evaluate(()=>window.PICKLEUP_BUILD));
 expect(text).not.toMatch(/example\.invalid|11111111-1111|fixture-token/);
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
});
