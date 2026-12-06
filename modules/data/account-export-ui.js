/* V5.41 (plan G6) — "Tải toàn bộ dữ liệu tài khoản" in Settings → Tài khoản. Online only; reads through the account's
 * own RPCs and saves one JSON file on this device. Nothing is written to storage or sent anywhere else. */
(function(root){
"use strict";
const host=root.document.getElementById("accountExport");
if(!host||host.dataset.bound)return;host.dataset.bound="1";
const button=host.querySelector("[data-export-run]"),status=host.querySelector("[data-export-status]");
const config=root.PICKLEUP_AUTH_CONFIG;
const MESSAGES={auth_required:"Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi tải.",network_error:"Lỗi mạng. Kiểm tra kết nối rồi thử lại.",stale:"Tài khoản vừa thay đổi. Thử lại.",
 reset_required:"Dữ liệu trên máy chủ vừa được khôi phục. Thử lại.",limit_exceeded:"Dữ liệu quá lớn để tải một lần. Báo quản trị viên.",upgrade_required:"Cần cập nhật ứng dụng. Tải lại trang."};
let auth=null,owner=null,running=false;
const paint=()=>{host.hidden=!owner;button.disabled=running||!owner};
async function run(){
 if(running||!owner)return;
 if(root.navigator.onLine===false){status.textContent="Đang ngoại tuyến. Cần mạng để đọc dữ liệu từ máy chủ.";return}
 running=true;paint();status.textContent="Đang đọc dữ liệu từ máy chủ…";const who=owner;
 try{
  const data=await root.PickleUpAccountExport.build({auth,owner:who});
  if(who!==owner)throw Object.assign(new Error("stale"),{code:"stale"});
  const blob=new Blob([JSON.stringify(data,null,1)],{type:"application/json"}),url=URL.createObjectURL(blob),a=root.document.createElement("a");
  a.href=url;a.download=root.PickleUpAccountExport.fileName();a.rel="noopener";root.document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  const total=Object.values(data.counts).reduce((n,v)=>n+v,0)+(data.videoAnalyses?data.videoAnalyses.length:0);
  status.textContent="Đã tạo tệp "+a.download+" ("+total+" bản ghi). Giữ tệp ở nơi riêng tư; có thể nhập lại ở mục “Nhập lại tệp dữ liệu tài khoản”.";
 }catch(e){status.textContent=MESSAGES[e&&e.code]||"Không tải được dữ liệu. Thử lại sau."}
 finally{running=false;paint()}
}
button.addEventListener("click",run);
paint();
if(config?.enabled===true&&root.PickleUpAuth){
 root.PickleUpAuth.getShared(config).then(a=>{auth=a;a.subscribe(s=>{const next=s.status==="authenticated"?s.user?.id||null:null;if(next!==owner){owner=next;status.textContent=""}paint()})}).catch(()=>{});
}
})(window);
