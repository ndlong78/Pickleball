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
 paint();
 root.addEventListener("online",paint);root.addEventListener("offline",paint);
}
if(root.document?.readyState==="loading")root.document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})(window);
