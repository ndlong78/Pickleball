/* PickleUp V5.39 — "Thông tin ứng dụng" card in Settings (DOM only; logic in app-info-core.js). Read-only, local. */
(function(root){
"use strict";
const core=root.PickleUpAppInfo;
function init(){
 const doc=root.document,list=doc?.getElementById("appInfoList"),copy=doc?.getElementById("appInfoCopy"),status=doc?.getElementById("appInfoStatus");
 if(!list||list.dataset.bound)return;list.dataset.bound="1";
 let last=null;
 const paint=async()=>{
  last=await core.collect(root);list.replaceChildren();
  for(const [k,v] of core.rows(last)){const dt=doc.createElement("dt"),dd=doc.createElement("dd");dt.textContent=k;dd.textContent=v;list.append(dt,dd)}
 };
 copy?.addEventListener("click",async()=>{
  await paint();
  try{await root.navigator.clipboard.writeText(core.format(last));status.textContent="Đã sao chép. Dán vào báo cáo kiểm thử."}
  catch(_){status.textContent="Không sao chép được; hãy chụp màn hình phần này."}
 });
 // Plan B2: recent uncaught errors (modules/error-log.js), copied together with the device facts.
 const log=root.PickleUpErrorLog,errList=doc.getElementById("errorLogList"),errCopy=doc.getElementById("errorLogCopy"),errClear=doc.getElementById("errorLogClear"),errStatus=doc.getElementById("errorLogStatus");
 const paintErrors=()=>{
  if(!errList)return [];
  const entries=log?log.read(root):[];errList.replaceChildren();
  for(const e of entries.slice().reverse()){const li=doc.createElement("li");li.textContent=e.t.slice(11,19)+" · "+(log.KIND[e.kind]||e.kind)+" · trang "+e.route+(e.count>1?" · ×"+e.count:"")+" — "+e.message;errList.append(li)}
  if(errStatus&&!errStatus.dataset.keep)errStatus.textContent=entries.length?"":"Chưa ghi được lỗi nào trong tab này.";
  return entries;
 };
 const say=text=>{if(!errStatus)return;errStatus.dataset.keep="1";errStatus.textContent=text;setTimeout(()=>{delete errStatus.dataset.keep},4000)};
 errCopy?.addEventListener("click",async()=>{
  await paint();const entries=paintErrors();
  const text=core.format(last)+"\n\n"+(log?log.format(entries):"Lỗi gần đây: không đọc được nhật ký lỗi.");
  try{await root.navigator.clipboard.writeText(text);say("Đã sao chép báo cáo lỗi ("+entries.length+" mục). Dán vào báo cáo kiểm thử.")}
  catch(_){say("Không sao chép được; hãy chụp màn hình phần này.")}
 });
 errClear?.addEventListener("click",async()=>{log?.clear(root);await paint();paintErrors();say("Đã xóa nhật ký lỗi của tab này.")});
 paint();paintErrors();
 root.addEventListener("online",paint);root.addEventListener("offline",paint);
 doc.addEventListener("pickleup:route-change",e=>{if(e.detail?.page==="settings"){paint();paintErrors()}});
}
if(root.document?.readyState==="loading")root.document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})(window);
