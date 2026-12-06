/* V5.46 (ADR-0014) — only content admins open the CMS editor.
 * On a host with accounts the signed-in account must be in pickleup_private.content_admins; the server answers through
 * the read-only RPC cms_access (RLS, narrow owner). Anyone else sees "Chỉ quản trị viên" and the editor is never loaded.
 * A copy running on this computer without accounts (localhost/127.0.0.1) opens with a notice, for development and tests.
 * Any other host without accounts (e.g. GitHub Pages) stays locked. The editor never writes content to the server:
 * publishing is still a GitHub pull request that the owner merges, which is the real boundary. */
(function(root){
"use strict";
const doc=root.document,gate=doc.getElementById("cmsGate"),main=doc.querySelector("main");
const text=gate?.querySelector("[data-gate-text]"),link=gate?.querySelector("[data-gate-link]");
const LOCAL=new Set(["localhost","127.0.0.1","[::1]"]);
const MESSAGES={
 no_auth:"Bản này không có tài khoản nên không mở CMS. Dùng địa chỉ chính và đăng nhập bằng tài khoản quản trị viên.",
 signed_out:"Cần đăng nhập bằng tài khoản quản trị viên.",
 not_admin:"Tài khoản đang đăng nhập không phải quản trị viên nội dung. Nhờ owner cấp quyền nếu bạn cần sửa bài.",
 not_installed:"Máy chủ chưa bật quyền quản trị CMS. Owner cần chạy tệp SQL supabase/manual/staging_upgrade_20261206000100.sql rồi cấp quyền cho tài khoản (docs/CMS_GUIDE.md).",
 network_error:"Không kiểm tra được quyền vì mất mạng. Kết nối lại rồi tải lại trang.",
 unavailable:"Không kiểm tra được quyền lúc này. Tải lại trang sau ít phút.",
 upgrade:"Ứng dụng vừa có bản mới. Đóng các tab PickleUp khác rồi tải lại trang này.",
 changed:"Tài khoản đã đổi hoặc đăng xuất. Tải lại trang để kiểm tra lại quyền."
};
function lock(code,{signIn=false}={}){
 if(main)main.hidden=true;if(gate)gate.hidden=false;
 if(text)text.textContent=MESSAGES[code]||MESSAGES.unavailable;if(link)link.hidden=!signIn;
 return false;
}
function open(note){
 if(gate)gate.hidden=!note;if(text&&note)text.textContent=note;if(link)link.hidden=true;
 if(gate&&note)gate.querySelector("h2").textContent="Bản chạy trên máy";
 if(main)main.hidden=false;
 return true;
}
async function decide(){
 const config=root.PICKLEUP_AUTH_CONFIG;
 if(config?.enabled!==true)return LOCAL.has(root.location.hostname)?open("Bản chạy trên máy này, không có tài khoản nên không kiểm tra quyền. Trên địa chỉ chính chỉ quản trị viên mở được CMS."):lock("no_auth");
 let auth;
 try{auth=await root.PickleUpAuth.getShared(config);await auth.ready}catch(error){return lock(error?.code==="upgrade_required"?"upgrade":"unavailable")}
 if(typeof auth.cmsRpc!=="function")return lock("unavailable");
 const owner=await new Promise(resolve=>{let stop=null,done=false;stop=auth.subscribe(s=>{if(done||s.status==="restoring")return;done=true;resolve(s.status==="authenticated"?s.user?.id||null:null);setTimeout(()=>stop?.(),0)})});
 if(!owner)return lock("signed_out",{signIn:true});
 let answer;try{answer=await auth.cmsRpc(owner,"cms_access",{p_protocol_version:1})}catch(_){answer={status:"network_error"}}
 const status=answer?.status;
 if(status==="auth_required")return lock("signed_out",{signIn:true});
 if(status==="invalid")return lock("not_installed");
 if(status==="network_error")return lock("network_error");
 if(status!=="ok")return lock("unavailable");
 if(answer.admin!==true)return lock("not_admin",{signIn:true});
 // Signing out or switching account in another tab locks the editor again.
 auth.subscribe(s=>{if(s.status!=="restoring"&&(s.status!=="authenticated"||s.user?.id!==owner))lock("changed")});
 return open(null);
}
root.PICKLEUP_CMS_GATE=decide().catch(()=>lock("unavailable"));
})(window);
