/* V5.42.0 (docs/PLAN_NEXT.md B5, ADR-0012) — "Nhập lại tệp dữ liệu tài khoản" in Settings → Tài khoản.
 * Reads the chosen file on this device, previews against the account (pull_changes), and only after explicit consent
 * adds what the account lacks through the atomic importer. Never overwrites, never revives deleted records, never
 * touches the device's legacy localStorage. Same gate as the legacy importer (main host, default mode, signed in). */
(function(root){
"use strict";
const doc=root.document,host=doc.getElementById("accountImport");
if(!host||host.dataset.bound)return;host.dataset.bound="1";
const $=s=>host.querySelector(s);
const file=$("[data-reimport-file]"),preview=$("[data-reimport-preview]"),summary=$("[data-reimport-summary]"),consent=$("[data-reimport-consent]"),
 quarantineBox=$("[data-reimport-quarantine]"),quarantineRow=$("[data-reimport-quarantine-row]"),videoRow=$("[data-reimport-video-row]"),videoBox=$("[data-reimport-video]"),videoCount=$("[data-reimport-video-count]"),start=$("[data-reimport-start]"),status=$("[data-reimport-status]");
const core=root.PickleUpAccountImportCore,videoCore=root.PickleUpVideoReimportCore;
const LABELS={user_preferences:"Mục tiêu và lịch tập",user_selections:"Bài/giáo án đang chọn",profiles:"Hồ sơ",practice_checkins:"Check-in buổi tập",personal_plans:"Giáo án cá nhân",
 academy_attempts:"Điểm Học viện",skill_assessments:"Đánh giá kỹ năng",training_entries:"Nhật ký tập",match_records:"Trận đấu",legacy_score_snapshots:"Điểm từ bản cũ",
 video_analyses:"Số đo video",legacy_imports:"Lịch sử nhập dữ liệu",legacy_import_items:"Lịch sử nhập dữ liệu"};
const MESSAGES={malformed_json:"Tệp không phải JSON hợp lệ.",duplicate_json_keys:"Tệp có khóa trùng lặp; không đọc được an toàn.",not_account_export:"Đây không phải tệp “Tải toàn bộ dữ liệu tài khoản”. Bản sao lưu cũ trên máy dùng mục “Nhập dữ liệu cũ”.",
 unsupported_version:"Tệp từ phiên bản mới hơn. Cập nhật ứng dụng rồi thử lại.",invalid_file:"Tệp thiếu phần bắt buộc hoặc đã bị sửa.",owner_mismatch:"Tệp thuộc tài khoản khác. Chỉ nhập được tệp của chính tài khoản đang đăng nhập.",
 source_limit:"Tệp quá lớn để nhập một lần.",auth_required:"Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử.",network_error:"Lỗi mạng. Phần đã gửi được giữ trong checkpoint; chọn lại đúng tệp để tiếp tục, không bị nhập trùng.",
 stale:"Tài khoản vừa thay đổi. Thử lại.",account_changed:"Tài khoản đã đổi; phiên này bị hủy.",conflict:"Dữ liệu tài khoản vừa thay đổi trong lúc nhập. Đã dừng, không ghi đè. Lập lại xem trước.",
 invalid:"Máy chủ từ chối một nhóm bản ghi; nhóm đó không được ghi. Đã dừng.",needs_review:"Số liệu chưa khớp; đã dừng và giữ checkpoint.",checkpoint_changed:"Có phiên nhập dở của tệp khác. Chọn đúng tệp đó để tiếp tục.",
 local_conflict:"Một tab khác đang nhập. Đóng tab đó rồi thử lại.",reconcile_error:"Đối chiếu sau khi nhập chưa khớp. Không mất dữ liệu; báo lỗi kèm tệp.",unavailable:"Máy chủ tạm thời không sẵn sàng. Thử lại sau.",
 upgrade_required:"Cần cập nhật ứng dụng. Tải lại trang.",limit_exceeded:"Tài khoản quá lớn để đọc một lần.",pilot_disabled:"Chức năng nhập đang tắt.",busy:"Đang nhập; chờ xong."};
let auth=null,database=null,owner=null,text="",plan=null,videoPlan=null,controller=null,busy=false,gen=0;
const enabled=()=>root.PICKLEUP_IMPORT_CONFIG?.enabled===true&&root.PICKLEUP_AUTH_CONFIG?.enabled===true;
function paint(){
 host.hidden=!owner||!enabled();
 file.disabled=busy||!owner;preview.disabled=busy||!owner||!text;
 const invalid=plan?.counts.invalid||0;quarantineRow.hidden=!invalid;
 const videoAdd=videoPlan?.add.length||0;videoRow.hidden=!videoAdd;videoCount.textContent=String(videoAdd);
 const records=(plan?.items.length||0)>0,videos=videoAdd>0&&videoBox.checked;
 start.disabled=busy||!plan||plan.owner!==owner||!(records||videos)||!consent.checked||records&&invalid>0&&!quarantineBox.checked;
}
function reset(keepText=false){gen++;controller?.close();controller=null;plan=null;videoPlan=null;consent.checked=false;quarantineBox.checked=false;videoBox.checked=false;summary.replaceChildren();if(!keepText)text="";paint()}
function render(p){
 summary.replaceChildren();
 const tally=core.summarize(p),list=doc.createElement("ul");
 for(const [kind,t] of Object.entries(tally)){
  if(kind==="video_analyses"&&videoPlan?.available)continue;
  const parts=[];if(t.add)parts.push("thêm "+t.add);if(t.already)parts.push("đã có "+t.already);if(t.differs)parts.push("khác, giữ bản trong tài khoản "+t.differs);
  if(t.deleted)parts.push("đã xóa trong tài khoản, không khôi phục "+t.deleted);if(t.invalid)parts.push("lỗi, không nhập "+t.invalid);if(t.skipped)parts.push("giữ trong tệp "+t.skipped);
  const li=doc.createElement("li");li.textContent=(LABELS[kind]||kind)+": "+parts.join(" · ");list.appendChild(li);
 }
 if(videoPlan?.available&&videoPlan.total){const parts=[];if(videoPlan.add.length)parts.push("thêm được "+videoPlan.add.length+" (chỉ khi chọn ô bên dưới)");if(videoPlan.already)parts.push("đã có "+videoPlan.already);if(videoPlan.invalid)parts.push("lỗi, không nhập "+videoPlan.invalid);
  const li=doc.createElement("li");li.textContent=LABELS.video_analyses+": "+parts.join(" · ");list.appendChild(li)}
 const head=doc.createElement("p");head.textContent="Sẽ thêm "+p.items.length+" bản ghi tài khoản chưa có. Không bản ghi nào trong tài khoản bị ghi đè hoặc xóa.";
 summary.append(head,list);
}
async function task(work){const stamp=++gen;busy=true;paint();try{await work(stamp)}catch(e){if(stamp===gen)status.textContent=MESSAGES[e?.code]||"Không thực hiện được. Tệp gốc không bị thay đổi."}finally{if(stamp===gen){busy=false;paint()}}}
file.addEventListener("change",()=>{
 const chosen=file.files?.[0];reset();status.textContent="";if(!chosen)return;
 task(async stamp=>{
  if(chosen.size>core.MAX_BYTES)throw new core.ImportError("source_limit");
  const input=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(await chosen.arrayBuffer());
  const info=core.inspect(input);if(stamp!==gen)return;
  if(info.accountId!==owner)throw new core.ImportError("owner_mismatch");
  text=input;const rows=Object.values(info.counts).reduce((n,v)=>n+v,0);
  status.textContent="Tệp của tài khoản này"+(info.exportedAt?", tải lúc "+new Date(info.exportedAt).toLocaleString("vi-VN"):"")+", "+rows+" bản ghi. Bấm “Xem trước” để so với tài khoản (cần mạng).";
 });
});
preview.addEventListener("click",()=>{
 if(preview.disabled)return;reset(true);
 if(root.navigator.onLine===false){status.textContent="Đang ngoại tuyến. Cần mạng để so với dữ liệu trên máy chủ.";return}
 task(async stamp=>{
  status.textContent="Đang so với dữ liệu trên máy chủ…";
  const created=root.PickleUpImportController.create({auth,repository:database,owner,core,enabled,onProgress:p=>{if(controller===created)status.textContent="Đã nhập "+p.completed+"/"+p.total+" bản ghi…"}});controller=created;
  const restored=await created.restore(await core.identity(text,{owner}));if(stamp!==gen)return;
  videoPlan=await videoPreview();if(stamp!==gen)return;
  const videoNote=videoPlan?.add.length?" Có "+videoPlan.add.length+" số đo video tài khoản chưa có; chọn ô bên dưới nếu muốn thêm lại.":"";
  if(restored){
   plan=restored.plan;render({...plan,rows:restored.report});
   status.textContent=restored.phase==="complete"?"Tệp này đã được nhập vào tài khoản. Nhập lại sẽ không thêm gì."+videoNote:"Có phiên nhập dở của tệp này. Xác nhận để tiếp tục đúng các bản ghi đã duyệt; không bị nhập trùng.";
   if(restored.phase==="complete")plan={...plan,items:[]};return;
  }
  const remote=await created.remote(),p=await core.prepare(text,{owner,remote});if(stamp!==gen)return;
  plan=p;render(p);
  status.textContent=p.items.length?"Xem trước sẵn sàng. Chưa có gì được ghi vào tài khoản.":"Tài khoản đã có mọi bản ghi nhập được từ tệp này."+(videoNote||" Không cần nhập.");
 });
});
async function videoPreview(){
 if(!videoCore||typeof auth?.videoRpc!=="function"||!root.PickleUpAccountExport?.videoAll)return null;
 const rows=JSON.parse(text).videoAnalyses;if(!Array.isArray(rows)||!rows.length)return null;
 const remote=await root.PickleUpAccountExport.videoAll(auth,owner,{});
 return remote.available?videoCore.plan(rows,remote.rows):null;
}
const VIDEO_STOP={quota_exceeded:"Tài khoản đã đủ 2000 số đo video; phần còn lại không được thêm.",auth_required:"Phiên đăng nhập đã hết hạn.",upgrade_required:"Cần cập nhật ứng dụng.",
 unavailable:"Máy chủ tạm thời không sẵn sàng.",network_error:"Lỗi mạng.",account_changed:"Tài khoản đã đổi; đã dừng."};
for(const box of [consent,quarantineBox,videoBox])box.addEventListener("change",paint);
start.addEventListener("click",()=>{
 if(start.disabled)return;const approved=plan,videos=videoBox.checked?videoPlan:null,who=owner;
 task(async stamp=>{
  const parts=[];let stopped=false;
  if(approved.items.length){
   await controller.prepare(approved);
   const done=await controller.run({manifestHash:approved.manifestHash,rescueSaved:true,acceptQuarantine:quarantineBox.checked});if(stamp!==gen)return;
   parts.push("thêm "+(done.counts?.applied??approved.items.length)+" bản ghi vào tài khoản");
   plan={...approved,items:[]};
  }
  if(videos?.add.length){
   // ADR-0012 (bổ sung V5.45): one record_video_analysis per row, idempotent; a second run adds nothing.
   const r=await videoCore.run(videos.add,(method,args)=>auth.videoRpc(who,method,args),{isCurrent:()=>stamp===gen&&owner===who,
    onProgress:(n,total)=>{if(stamp===gen)status.textContent="Đang thêm số đo video "+n+"/"+total+"…"}});
   if(stamp!==gen)return;
   parts.push("thêm "+r.added+" số đo video"+(r.already?" ("+r.already+" đã có)":"")+(r.refused?", "+r.refused+" bị máy chủ từ chối":""));
   if(r.stopped){stopped=true;parts.push("dừng: "+(VIDEO_STOP[r.stopped]||r.stopped)+" Chọn lại tệp và Xem trước để tiếp tục; không bị nhập trùng.")}
   videoPlan={...videos,add:[]};videoBox.checked=false;
  }
  status.textContent=(stopped?"Đã nhập một phần: ":"Đã nhập xong: ")+parts.join("; ")+(stopped?"":". Nhập lại cùng tệp sẽ không thêm gì.");
  consent.checked=false;
  for(const source of [root.PICKLEUP_DATA,root.PICKLEUP_ACTIVITY,root.PICKLEUP_PLANS]){try{await source?.controller?.()?.refresh?.()}catch(_){}}
 });
});
paint();
(async()=>{
 try{
  if(!enabled()||!root.PickleUpAuth)return;
  auth=await root.PickleUpAuth.getShared(root.PICKLEUP_AUTH_CONFIG);await auth.ready;database=await root.PickleUpLocalRepository.open();
  auth.subscribe(s=>{const next=s.status==="authenticated"?s.user?.id||null:null;if(next!==owner){owner=next;reset();file.value="";status.textContent=""}paint()});
 }catch(_){host.hidden=true}
})();
})(window);
