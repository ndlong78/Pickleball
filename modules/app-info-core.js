/* PickleUp V5.39 — pure part of "Thông tin ứng dụng" in Settings, for device QA reports (plan G2, docs/DEVICE_QA_CHECKLIST.md).
 * Read-only and local: nothing is sent anywhere, nothing is written. Never includes email, user id, tokens or
 * training data — only the app version, PWA/cache state, display mode, screen, network and storage size. */
(function(root){
"use strict";
const SHELL=/^pickleup-shell-/;
const MB=n=>Math.round(n/1048576*10)/10;

/** Gather facts from an environment object (window in the page, a fake in tests). Never throws. */
async function collect(env=root){
 const nav=env.navigator||{},info={};
 info.version=String(env.PICKLEUP_BUILD||"không rõ");
 try{info.caches=env.caches?(await env.caches.keys()).filter(k=>SHELL.test(k)).sort():null}catch(_){info.caches=null}
 const sw=nav.serviceWorker;
 info.worker=!sw?"không hỗ trợ":sw.controller?"đang điều khiển trang":"chưa điều khiển trang";
 let standalone=false;try{standalone=nav.standalone===true||!!env.matchMedia?.("(display-mode: standalone)")?.matches}catch(_){}
 info.mode=standalone?"ứng dụng đã cài (màn hình chính)":"trong trình duyệt";
 info.screen=Math.round(env.innerWidth||0)+"×"+Math.round(env.innerHeight||0)+" @"+(Math.round((env.devicePixelRatio||1)*100)/100)+"x";
 info.network=nav.onLine===false?"ngoại tuyến":"trực tuyến";
 try{const e=await nav.storage?.estimate?.();info.storage=e&&Number.isFinite(e.usage)?MB(e.usage)+" MB / "+(Number.isFinite(e.quota)?MB(e.quota)+" MB":"?"):null}catch(_){info.storage=null}
 try{info.persisted=nav.storage?.persisted?await nav.storage.persisted():null}catch(_){info.persisted=null}
 const auth=env.PICKLEUP_AUTH_CONFIG,writes=env.PickleUpGuestWrites;
 let signedIn=false;try{signedIn=writes?.signedIn?.()===true}catch(_){}
 info.account=auth?.enabled!==true?"bản không có tài khoản":signedIn?"đã đăng nhập":"chưa đăng nhập";
 try{const log=env.PickleUpErrorLog;info.errors=log?log.read(env).reduce((n,e)=>n+e.count,0):null}catch(_){info.errors=null}
 info.browser=String(nav.userAgent||"").slice(0,300);
 info.time=new Date(typeof env.now==="function"?env.now():Date.now()).toISOString();
 return info;
}
const LABELS=[["version","Phiên bản ứng dụng"],["caches","Bộ nhớ đệm PWA"],["worker","Service worker"],["mode","Cách mở"],["screen","Màn hình"],["network","Mạng"],["storage","Dung lượng đã dùng / cho phép"],["persisted","Lưu trữ bền vững"],["account","Tài khoản"],["errors","Lỗi ghi được trong tab này"],["browser","Trình duyệt"],["time","Thời điểm (UTC)"]];
function rows(info){
 return LABELS.map(([k,label])=>{
  const v=info[k];
  return [label,v==null?"không rõ":Array.isArray(v)?(v.length?v.join(", "):"chưa có"):typeof v==="boolean"?(v?"có":"không"):String(v)];
 });
}
function format(info){return "PickleUp — thông tin thiết bị\n"+rows(info).map(([k,v])=>k+": "+v).join("\n")}

const api=Object.freeze({collect,rows,format,LABELS});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PickleUpAppInfo=api;
})(typeof window==="undefined"?globalThis:window);
