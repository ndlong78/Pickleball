const test=require("node:test"),assert=require("node:assert/strict");
const info=require("../modules/app-info-core.js");

function env(over={}){
 return {PICKLEUP_BUILD:"5.39.0",innerWidth:390,innerHeight:844,devicePixelRatio:3,now:()=>Date.UTC(2026,10,29,9,0,0),
  caches:{keys:async()=>["pickleup-shell-v5-39-0-stable","other-cache","pickleup-shell-v5-38-1-stable"]},
  matchMedia:q=>({matches:q==="(display-mode: standalone)"}),
  PICKLEUP_AUTH_CONFIG:{enabled:true,url:"https://x.invalid",publishableKey:"sb_publishable_x"},
  PickleUpGuestWrites:{signedIn:()=>true},
  localStorage:{getItem:()=>JSON.stringify({user:{id:"11111111-1111-4111-8111-111111111111",email:"someone@example.invalid"},access_token:"secret-token"})},
  navigator:{userAgent:"Mozilla/5.0 (iPhone) Safari",onLine:true,serviceWorker:{controller:{}},storage:{estimate:async()=>({usage:5*1048576,quota:1024*1048576}),persisted:async()=>true}},...over};
}

test("collects version, PWA caches, install mode, screen, network, storage and sign-in state",async()=>{
 const r=await info.collect(env());
 assert.equal(r.version,"5.39.0");
 assert.deepEqual(r.caches,["pickleup-shell-v5-38-1-stable","pickleup-shell-v5-39-0-stable"]);
 assert.equal(r.worker,"đang điều khiển trang");
 assert.equal(r.mode,"ứng dụng đã cài (màn hình chính)");
 assert.equal(r.screen,"390×844 @3x");
 assert.equal(r.network,"trực tuyến");
 assert.equal(r.storage,"5 MB / 1024 MB");
 assert.equal(r.persisted,true);
 assert.equal(r.account,"đã đăng nhập");
 assert.equal(r.time,"2026-11-29T09:00:00.000Z");
});

test("the copied text never carries email, user id or tokens even when they are in storage",async()=>{
 const text=info.format(await info.collect(env()));
 assert.match(text,/Phiên bản ứng dụng: 5\.39\.0/);
 assert.doesNotMatch(text,/@example|11111111-1111|secret-token|sb_publishable/);
 assert.ok(text.split("\n").length===info.LABELS.length+1);
});

test("missing browser features and failures read as unknown instead of throwing",async()=>{
 const r=await info.collect({navigator:{onLine:false,storage:{estimate:async()=>{throw Error("x")}}},caches:{keys:async()=>{throw Error("blocked")}}});
 assert.equal(r.version,"không rõ");
 assert.equal(r.caches,null);
 assert.equal(r.worker,"không hỗ trợ");
 assert.equal(r.mode,"trong trình duyệt");
 assert.equal(r.network,"ngoại tuyến");
 assert.equal(r.storage,null);
 assert.equal(r.account,"bản không có tài khoản");
 const rows=Object.fromEntries(info.rows(r));
 assert.equal(rows["Bộ nhớ đệm PWA"],"không rõ");
 assert.equal(rows["Dung lượng đã dùng / cho phép"],"không rõ");
});

test("guest on an Auth host, iOS standalone flag and an empty cache list",async()=>{
 const r=await info.collect(env({PickleUpGuestWrites:{signedIn:()=>false},matchMedia:()=>({matches:false}),caches:{keys:async()=>[]},navigator:{standalone:true,onLine:true}}));
 assert.equal(r.account,"chưa đăng nhập");
 assert.equal(r.mode,"ứng dụng đã cài (màn hình chính)");
 assert.equal(Object.fromEntries(info.rows(r))["Bộ nhớ đệm PWA"],"chưa có");
});
