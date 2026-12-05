const test=require("node:test"),assert=require("node:assert/strict");
const log=require("../modules/error-log.js");

// A window-like fake: event listeners, sessionStorage, location and a fixed clock.
function env({storage=true,search="?page=journey"}={}){
 const store=new Map(),listeners={};
 const timers=new Map();let seq=0;
 const e={location:{search},now:()=>Date.UTC(2026,11,5,9,0,0),
  setTimeout:(fn)=>{const id=++seq;timers.set(id,fn);return id},clearTimeout:id=>timers.delete(id),
  flush:()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}},
  addEventListener:(type,fn)=>{(listeners[type]=listeners[type]||[]).push(fn)},
  fire:(type,event)=>(listeners[type]||[]).forEach(fn=>fn(event))};
 if(storage===true)e.sessionStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 if(storage==="blocked")e.sessionStorage={getItem:()=>{throw Error("SecurityError")},setItem:()=>{throw Error("SecurityError")},removeItem:()=>{throw Error("SecurityError")}};
 e.store=store;
 return e;
}

test("records uncaught errors, rejections and failed loads with route, place and short stack",()=>{
 const w=env();log.clear(w);
 assert.equal(log.install(w),true);
 assert.equal(log.install(w),false,"installs once");
 const err=new TypeError("x is not a function");err.stack="TypeError: x is not a function\n    at go (https://pickleup.example/modules/plan-ui.js?v=5.41.1:12:7)";
 w.fire("error",{error:err,message:"Uncaught TypeError",filename:"https://pickleup.example/modules/plan-ui.js?v=5.41.1",lineno:12,colno:7,target:w});
 const rej=Object.assign(new Error("không gửi được"),{name:"ExportError",code:"network_error"});
 w.fire("unhandledrejection",{reason:rej});
 w.fire("error",{target:{tagName:"SCRIPT",src:"https://pickleup.example/modules/video-ui.js?v=5.41.1"}});
 assert.equal(log.read(w).length,1,"failed loads and rejections are held briefly");
 w.flush();
 const list=log.read(w);
 assert.equal(list.length,3);
 assert.deepEqual(list.map(e=>e.kind),["error","promise","resource"]);
 assert.equal(list[0].message,"TypeError: x is not a function");
 assert.equal(list[0].source,"/modules/plan-ui.js");
 assert.equal(list[0].line,12);assert.equal(list[0].route,"journey");assert.equal(list[0].t,"2026-12-05T09:00:00.000Z");
 assert.match(list[0].stack,/at go \(\/modules\/plan-ui\.js:12:7\)/);
 assert.equal(list[1].message,"ExportError: không gửi được [network_error]");
 assert.equal(list[2].message,"Không tải được script");assert.equal(list[2].source,"/modules/video-ui.js");
 const text=log.format(list);
 assert.match(text,/^Lỗi gần đây \(3, cũ trước mới sau\):/);
 assert.match(text,/1\. 2026-12-05T09:00:00\.000Z \[lỗi JS, trang journey\] TypeError: x is not a function @ \/modules\/plan-ui\.js:12:7/);
 assert.match(text,/\[promise bị từ chối, trang journey\]/);
 assert.doesNotMatch(text,/pickleup\.example|\?v=/);
});

test("never stores e-mail, tokens, keys, ids, OTP fields or URL queries",()=>{
 const w=env();log.clear(w);log.install(w);
 const secret="Lỗi cho someone@example.invalid token=abc123 eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig sb_publishable_AbC user 11111111-1111-4111-8111-111111111111 "+"a".repeat(40)+" at https://x.supabase.co/auth/v1/verify?email=q%40x.y&token=999999#access_token=zzz {\"otp\":\"123456\"}";
 w.fire("error",{error:Object.assign(new Error(secret),{stack:"Error: "+secret}),target:w});
 w.fire("unhandledrejection",{reason:secret});w.flush();
 const raw=w.store.get(log.KEY);
 assert.doesNotMatch(raw,/someone@|example\.invalid|abc123|eyJhbGci|sb_publishable_AbC|11111111-1111|a{40}|supabase\.co|999999|zzz|123456/);
 assert.match(raw,/\[email\]/);assert.match(raw,/\[uuid\]/);assert.match(raw,/\[key\]/);assert.match(raw,/\/auth\/v1\/verify/);
});

test("non-Error rejections are named, not serialised",()=>{
 const w=env();log.clear(w);log.install(w);
 w.fire("unhandledrejection",{reason:{plan:{goal:"bí mật"},code:"stale"}});
 w.fire("unhandledrejection",{reason:undefined});w.flush();
 const list=log.read(w);
 assert.equal(list[0].message,"(Object) [stale]");
 assert.equal(list[1].message,"undefined");
 assert.doesNotMatch(JSON.stringify(list),/bí mật/);
});

test("repeats collapse into a count, the log keeps the newest 20 and long text is cut",()=>{
 const w=env();log.clear(w);log.install(w);
 for(let i=0;i<5;i++)w.fire("error",{message:"same",filename:"/a.js",lineno:1,target:w});
 assert.equal(log.read(w).length,1);assert.equal(log.read(w)[0].count,5);
 assert.match(log.format(log.read(w)),/×5/);
 for(let i=0;i<30;i++)w.fire("error",{message:"lỗi "+i+" "+"x".repeat(i===29?1000:0),target:w});
 const list=log.read(w);
 assert.equal(list.length,log.MAX);
 assert.match(list[0].message,/^lỗi 10 /);
 assert.ok(list[list.length-1].message.length<=300);
 log.clear(w);assert.deepEqual(log.read(w),[]);assert.equal(w.store.has(log.KEY),false);
 assert.equal(log.format([]),"Lỗi gần đây: không có lỗi nào được ghi trong tab này.");
});

test("blocked or corrupt sessionStorage falls back to memory and never throws",()=>{
 const blocked=env({storage:"blocked",search:"?page=../../x"});log.clear(blocked);log.install(blocked);
 assert.doesNotThrow(()=>blocked.fire("error",{message:"a",target:blocked}));
 const list=log.read(blocked);
 assert.equal(list.length,1);assert.equal(list[0].route,"home");
 const corrupt=env();corrupt.store.set(log.KEY,"{not json");
 assert.doesNotThrow(()=>log.read(corrupt));
 corrupt.store.set(log.KEY,JSON.stringify([{t:1},{t:"x",kind:"error",message:"ok",count:1},"junk"]));
 assert.deepEqual(log.read(corrupt).map(e=>e.message),["ok"]);
 assert.equal(log.install(null),false);
});

test("cancelled preloads and anything after pagehide are not logged; pageshow resumes logging",()=>{
 const w=env();log.clear(w);log.install(w);
 for(const rel of ["preload","prefetch","modulepreload"])w.fire("error",{target:{tagName:"LINK",rel,href:"https://x.example/modules/a.js?v=1"}});
 w.fire("error",{target:{tagName:"LINK",rel:"stylesheet",href:"https://x.example/modules/page-layout.css?v=1"}});w.flush();
 assert.deepEqual(log.read(w).map(e=>e.kind+" "+e.source),["resource /modules/page-layout.css"]);
 // A load cancelled just before the page goes away is dropped too (held, then pagehide).
 w.fire("error",{target:{tagName:"SCRIPT",src:"https://x.example/modules/c.js"}});
 w.fire("pagehide",{});w.flush();
 w.fire("error",{target:{tagName:"SCRIPT",src:"https://x.example/modules/b.js"}});
 w.fire("unhandledrejection",{reason:new TypeError("Load failed")});
 w.fire("error",{message:"late",target:w});w.flush();
 assert.equal(log.read(w).length,1,"nothing recorded while the page is going away");
 w.fire("pageshow",{});
 w.fire("error",{message:"after bfcache restore",target:w});
 assert.equal(log.read(w).length,2);
});
