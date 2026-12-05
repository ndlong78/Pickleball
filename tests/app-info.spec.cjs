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

test("B2 an uncaught error on another page is listed in Settings and copied without private data; clearing empties the log",async({page})=>{
 await page.goto("/?page=journey");
 // Thrown from a timer so it is a real uncaught error, not an evaluate() rejection.
 await page.evaluate(()=>{setTimeout(()=>{throw new Error("QA lỗi thử qa@example.invalid token=fixture-token 11111111-1111-4111-8111-111111111111")},0);setTimeout(()=>Promise.reject(Object.assign(new Error("hỏng mạng"),{code:"network_error"})),0)});
 await expect.poll(()=>page.evaluate(()=>PickleUpErrorLog.read().length)).toBe(2);
 // A reload in the same tab keeps the log (sessionStorage); the report is read on the Settings page.
 await page.reload();
 await page.goto("/?page=settings");
 await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("settings"));
 const list=page.locator("#errorLogList li");
 await expect(list).toHaveCount(2);
 await expect(list.nth(1)).toContainText("trang journey");
 await expect(list.nth(1)).toContainText("QA lỗi thử [email]");
 await expect(page.locator("#appInfoList")).toContainText("Lỗi ghi được trong tab này");
 await page.evaluate(()=>{window.__copied=null;Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async t=>{window.__copied=t}}})});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await page.locator("#errorLogCopy").click();
 await expect(page.locator("#errorLogStatus")).toHaveText("Đã sao chép báo cáo lỗi (2 mục). Dán vào báo cáo kiểm thử.");
 const text=await page.evaluate(()=>window.__copied);
 expect(text).toContain("Phiên bản ứng dụng: "+await page.evaluate(()=>window.PICKLEUP_BUILD));
 expect(text).toContain("Lỗi gần đây (2, cũ trước mới sau)");
 expect(text).toContain("[network_error]");
 expect(text).not.toMatch(/example\.invalid|fixture-token|11111111-1111|localhost|127\.0\.0\.1/);
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 await page.locator("#errorLogClear").click();
 await expect(list).toHaveCount(0);
 await expect(page.locator("#errorLogStatus")).toHaveText("Đã xóa nhật ký lỗi của tab này.");
 expect(await page.evaluate(()=>sessionStorage.getItem("pickleup_error_log_v1"))).toBe(null);
 expect((await page.locator("#errorLogCopy").boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test("B2 loads cancelled by a reload (in-flight preloads) do not fill the error log",async({page})=>{
 // Hold Journey's modules so the reload cancels them mid-flight (WebKit reports each cancelled preload as an error).
 let hold=true;const pending=[];
 await page.route(/\/modules\/.*\.js\?v=/,async r=>{if(hold&&!r.request().url().includes("error-log.js")){pending.push(r);return}await r.continue()});
 await page.goto("/?page=journey",{waitUntil:"commit"});
 await expect.poll(()=>pending.length).toBeGreaterThan(3);
 hold=false;
 await page.reload();
 for(const r of pending)await r.continue().catch(()=>{});
 await page.goto("/?page=settings");
 await page.evaluate(()=>PICKLEUP_PAGE_LOADER.ensure("settings"));
 expect(await page.evaluate(()=>PickleUpErrorLog.read().filter(e=>e.kind==="resource").map(e=>e.source))).toEqual([]);
 await expect(page.locator("#errorLogList li")).toHaveCount(0);
});
