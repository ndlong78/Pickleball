/* PickleUp V5.38 — "save to account" and saved-history UI for video analysis (ADR-0007).
 * Receives each result from video-analysis-ui.js through the "pickleup:video-result" event.
 * No device storage: on hosts without Auth nothing is saved and the page says so (AGENTS [DATA-04]). */
(function(root){
"use strict";
const core=root.PICKLEUP_VIDEO_CORE;
const $=id=>document.getElementById(id);
const text=(el,value)=>{if(el)el.textContent=value==null?"":String(value)};
const MODE_TEXT={
 unavailable:"Bản này không có tài khoản nên số đo không được lưu. Kết quả chỉ hiện trên trang.",
 loading:"Đang kiểm tra tài khoản…",
 failed:"Chưa kết nối được tài khoản nên số đo chưa lưu được. Tải lại trang để thử lại.",
 guest:"Đăng nhập (Dữ liệu → Tài khoản) để lưu số đo. Kết quả vẫn hiện trên trang khi chưa đăng nhập."
};
const ERROR_TEXT={
 offline:"Đang ngoại tuyến nên chưa lưu. Kết quả vẫn ở trên trang; hãy lưu khi có mạng.",
 network_error:"Lỗi mạng nên chưa lưu. Kiểm tra kết nối rồi thử lại.",
 auth_required:"Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi lưu.",
 quota_exceeded:"Đã đạt giới hạn 2000 lần lưu. Xóa bớt số đo cũ để lưu tiếp.",
 upgrade_required:"Cần cập nhật ứng dụng để lưu số đo. Tải lại trang.",
 server:"Máy chủ chưa nhận được số đo. Kết quả vẫn ở trên trang; thử lại sau."
};
const VIEW_TEXT={side:"nghiêng",front:"chính diện",oblique:"chéo",unknown:"không rõ"};
let store=null;

function when(iso){try{return new Date(iso).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"})}catch(_){return String(iso)}}
function summary(row){
 if(row.status!=="ok")return "Chưa đủ dữ liệu để nhận xét.";
 const parts=["Góc "+(VIEW_TEXT[row.view_kind]||"không rõ")];
 if(row.knee_angle!=null)parts.push("gối "+row.knee_angle+"°");
 if(row.hip_angle!=null)parts.push("hông "+row.hip_angle+"°");
 if(row.stance_ratio!=null)parts.push("chân/vai "+row.stance_ratio+"×");
 if(row.hand_height!=null)parts.push("tay "+row.hand_height);
 return parts.join(" · ");
}
function findings(row){
 const ids=[row.finding_primary,row.finding_secondary].filter(Boolean);
 return row.status!=="ok"?"":ids.length?ids.map(id=>core.FINDING_TITLES[id]||id).join("; "):"Không thấy điểm cần chỉnh rõ rệt";
}

const SVG="http://www.w3.org/2000/svg";
const svgEl=(name,attrs)=>{const el=document.createElementNS(SVG,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
// Angles to 0.1°, ratios (stance, hand height) to 0.01 as stored.
const fmt=(v,unit)=>(unit==="°"?Math.round(v*10)/10:Math.round(v*100)/100)+unit;
/* V5.40 (plan G3): small line chart per metric, in save order, with the suggested range shaded. */
function chart(m){
 const W=300,H=72,P=8,values=m.points.map(p=>p.v),bandLo=m.band[0],bandHi=m.band[1];
 let lo=Math.min(...values,bandLo??Infinity),hi=Math.max(...values,bandHi??-Infinity);
 if(!Number.isFinite(lo))lo=Math.min(...values);if(!Number.isFinite(hi))hi=Math.max(...values);
 if(hi-lo<1e-6){lo-=1;hi+=1}
 const pad=(hi-lo)*0.1;lo-=pad;hi+=pad;
 const x=i=>P+(values.length===1?0:i*(W-2*P)/(values.length-1)),y=v=>H-P-(v-lo)*(H-2*P)/(hi-lo);
 const svg=svgEl("svg",{viewBox:"0 0 "+W+" "+H,class:"va-trend-svg",role:"img","aria-label":m.label+": "+values.map(v=>fmt(v,m.unit)).join(", ")});
 const top=y(Math.min(hi,bandHi??hi)),bottom=y(Math.max(lo,bandLo??lo));
 svg.append(svgEl("rect",{x:P,y:top,width:W-2*P,height:Math.max(0,bottom-top),class:"va-trend-band"}));
 svg.append(svgEl("polyline",{points:values.map((v,i)=>x(i).toFixed(1)+","+y(v).toFixed(1)).join(" "),class:"va-trend-line"}));
 values.forEach((v,i)=>svg.append(svgEl("circle",{cx:x(i).toFixed(1),cy:y(v).toFixed(1),r:3,class:"va-trend-dot"})));
 const fig=document.createElement("figure"),cap=document.createElement("figcaption");
 fig.className="va-trend-figure";
 const range=bandLo!=null&&bandHi!=null?"gợi ý "+bandLo+"–"+bandHi+m.unit:bandLo!=null?"gợi ý từ "+bandLo+m.unit:"gợi ý dưới "+bandHi+m.unit;
 cap.textContent=m.label+": "+fmt(m.first,m.unit)+" → "+fmt(m.last,m.unit)+" qua "+values.length+" lần ("+range+", vùng tô)";
 fig.append(cap,svg);return fig;
}
const VIEW_NAME={side:"nghiêng",front:"chính diện",oblique:"chéo",unknown:"không rõ"};
function paintTrend(s){
 const box=$("vaTrend"),charts=$("vaTrendCharts");if(!box||!charts)return;
 charts.replaceChildren();
 const t=s.mode==="account"&&s.listed?core.trendSeries(s.rows):null;
 if(!t||!t.metrics.length){box.hidden=true;return}
 for(const m of t.metrics)charts.append(chart(m));
 text($("vaTrendNote"),"So "+t.count+" lần quay "+(VIEW_NAME[t.view]||t.view)+", cùng phiên bản phân tích "+t.version+(t.excluded?"; "+t.excluded+" lần khác góc quay hoặc phiên bản không đưa vào":"")+". Thứ tự theo lần lưu. Gợi ý tham khảo, chưa được HLV kiểm chứng; không phải điểm kiểm tra hay DUPR.");
 box.hidden=false;
}

function paint(s){
 paintTrend(s);
 const save=$("vaSave"),button=$("vaSaveBtn"),status=$("vaSaveStatus"),list=$("vaHistoryList"),hint=$("vaHistoryStatus");
 if(!save||!list)return;
 save.hidden=!s.pending;
 if(button){button.disabled=!s.canSave;button.textContent=s.pending&&s.pending.saved?"Đã lưu vào tài khoản":"Lưu số đo vào tài khoản"}
 text(status,s.error?ERROR_TEXT[s.error]||ERROR_TEXT.server:s.mode!=="account"?MODE_TEXT[s.mode]:s.pending&&s.pending.saved?"Đã lưu vào tài khoản. Chỉ lưu số đo và gợi ý, không lưu video.":s.busy?"Đang lưu…":"");
 list.replaceChildren();
 if(s.mode!=="account"){text(hint,MODE_TEXT[s.mode]);return}
 if(!s.listed){text(hint,s.busy?"Đang tải số đo đã lưu…":s.error?ERROR_TEXT[s.error]||ERROR_TEXT.server:"");return}
 text(hint,s.rows.length?s.rows.length+" lần gần nhất (tối đa "+store.LIST_LIMIT+"). Chỉ có số đo và gợi ý; video không được lưu.":"Chưa có số đo nào được lưu.");
 for(const row of s.rows){
  const li=document.createElement("li"),head=document.createElement("strong"),body=document.createElement("span"),note=document.createElement("span"),del=document.createElement("button");
  li.dataset.id=row.id;
  head.textContent=when(row.occurred_at);
  body.textContent=summary(row);
  note.textContent=findings(row);note.className="sub";
  del.type="button";del.className="linkbtn";del.textContent="Xóa";del.disabled=s.busy;
  del.setAttribute("aria-label","Xóa số đo lúc "+when(row.occurred_at));
  del.addEventListener("click",()=>{if(root.confirm("Xóa số đo này khỏi tài khoản? Không hoàn tác được."))store.remove(row.id)});
  li.append(head,body,note,del);list.appendChild(li);
 }
}

let latest=null;
async function connect(){
 const config=root.PICKLEUP_AUTH_CONFIG;let auth=null,reason="unavailable";
 if(config?.enabled===true&&root.PickleUpAuth){
  paint({mode:"loading",rows:[],listed:false,busy:false,error:null,pending:latest?{saved:false,savedId:null}:null,canSave:false});
  try{auth=await root.PickleUpAuth.getShared(config);await auth.ready}catch(_){auth=null;reason="failed"}
 }
 store=root.PickleUpVideoStore.create({auth,reason,onChange:paint});
 if(latest)store.offer(latest);
 paint(store.getState());
}
function init(){
 const button=$("vaSaveBtn");if(!button||button.dataset.bound)return;button.dataset.bound="1";
 button.addEventListener("click",()=>{store?.save()});
 document.addEventListener("pickleup:video-result",event=>{latest=event.detail&&event.detail.payload||null;store?.offer(latest)});
 connect();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})(window);
