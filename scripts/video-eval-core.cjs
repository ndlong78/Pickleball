/* Calibration of the video ready-position thresholds against a labelled clip set (plan G3, ADR-0006).
 * Pure logic: label parsing, agreement and a one-threshold-at-a-time sweep. Findings always come from the app's own
 * modules/video-analysis-core.js (findingsFor), so the tool measures exactly what users get. */
"use strict";
const core=require("../modules/video-analysis-core.js");

const VIEWS=new Set(["side","front","oblique","any"]);
const MIN_SAMPLE=30;

/** labels.csv: `file,view,expect[,note]`; expect is ok, insufficient, or up to two finding ids joined by `;`. */
function parseLabels(text,ids=core.FINDING_IDS){
 const rows=[],errors=[],seen=new Set();
 String(text).split(/\r?\n/).forEach((raw,i)=>{
  const line=raw.trim(),n=i+1;
  if(!line||line.startsWith("#"))return;
  const cells=line.split(",").map(c=>c.trim());
  if(n===1&&cells[0].toLowerCase()==="file")return;
  const [file,view,expect]=cells;
  if(!file||!view||!expect){errors.push("dòng "+n+": cần file,view,expect");return}
  if(/[\\/]|^\.\.?$/.test(file)){errors.push("dòng "+n+": tên tệp không được chứa thư mục");return}
  if(seen.has(file)){errors.push("dòng "+n+": trùng tệp "+file);return}
  if(!VIEWS.has(view)){errors.push("dòng "+n+": view phải là side, front, oblique hoặc any");return}
  let findings=null,status="ok";
  if(expect==="insufficient")status="insufficient";
  else if(expect==="ok")findings=[];
  else{
   findings=expect.split(";").map(s=>s.trim()).filter(Boolean);
   const bad=findings.filter(id=>!ids.includes(id));
   if(bad.length){errors.push("dòng "+n+": mã gợi ý không có: "+bad.join(", "));return}
   if(findings.length>2||new Set(findings).size!==findings.length){errors.push("dòng "+n+": tối đa 2 gợi ý khác nhau");return}
  }
  seen.add(file);rows.push({file,view,status,findings:findings&&findings.slice().sort(),note:cells.slice(3).join(",")});
 });
 return {rows,errors};
}

/** App summary payload (snake_case, as saved to the account) to the metrics findingsFor reads. */
function metricsOf(record){
 if(!record||record.status!=="ok")return null;
 return {view:record.view_kind,kneeAngle:record.knee_angle,hipAngle:record.hip_angle,stanceRatio:record.stance_ratio,handHeight:record.hand_height};
}

function predict(result,thresholds){
 if(!result||result.status!=="ok")return {status:result?result.status:"missing",findings:null};
 // Modes other than the ready position (the G5 serve spike) hand over their finding ids already computed.
 if(Array.isArray(result.findings))return {status:"ok",findings:result.findings.slice().sort()};
 return {status:"ok",findings:core.findingsFor(metricsOf(result.record),thresholds).map(f=>f.id).sort()};
}

const same=(a,b)=>a.status===b.status&&(a.status!=="ok"||a.findings.join(";")===b.findings.join(";"));

/** Agreement of predictions with labels. results: Map file -> {status, record}. */
function compare(labels,results,thresholds=core.THRESHOLDS,ids=core.FINDING_IDS){
 const per={};for(const id of ids)per[id]={tp:0,fp:0,fn:0};
 const clips=[];let match=0,scored=0;
 for(const label of labels){
  const result=results.get(label.file),p=predict(result,thresholds),ok=same(label,p);
  if(p.status!=="missing")scored++;
  if(ok)match++;
  if(label.status==="ok"&&p.status==="ok"){
   for(const id of ids){
    const e=label.findings.includes(id),g=p.findings.includes(id);
    if(e&&g)per[id].tp++;else if(g)per[id].fp++;else if(e)per[id].fn++;
   }
  }
  const view=result&&result.record?result.record.view_kind:result&&result.view||null;
  clips.push({file:label.file,expected:label.status==="ok"?(label.findings.join(";")||"ok"):label.status,
   predicted:p.status==="ok"?(p.findings.join(";")||"ok"):p.status,match:ok,
   view,viewMismatch:label.view!=="any"&&!!view&&view!==label.view});
 }
 const findings={};
 for(const [id,c] of Object.entries(per)){
  const precision=c.tp+c.fp?c.tp/(c.tp+c.fp):null,recall=c.tp+c.fn?c.tp/(c.tp+c.fn):null;
  findings[id]={...c,precision,recall};
 }
 return {n:labels.length,scored,match,agreement:labels.length?match/labels.length:0,findings,clips};
}

const GRID=Object.freeze({
 kneeStraight:[150,180,1],kneeSoft:[140,165,1],kneeDeep:[90,130,1],hipUpright:[155,180,1],
 stanceNarrow:[0.6,1.4,0.05],stanceWide:[1.6,3.0,0.05],handLow:[-0.2,0.5,0.05]
});
const steps=([lo,hi,st])=>{const out=[];for(let v=lo;v<=hi+1e-9;v+=st)out.push(Math.round(v*100)/100);return out};

/** Vary one threshold at a time from `base`. Reports the best value per threshold; never changes the app. */
function sweep(labels,results,base=core.THRESHOLDS){
 const baseline=compare(labels,results,base).agreement,out={};
 for(const [key,range] of Object.entries(GRID)){
  let best={value:base[key],agreement:baseline};
  for(const value of steps(range)){
   const t={...base,[key]:value};
   if(t.kneeSoft>=t.kneeStraight||t.kneeDeep>=t.kneeSoft||t.stanceNarrow>=t.stanceWide)continue;
   const a=compare(labels,results,t).agreement;
   // Prefer the shipped value on ties; otherwise the value closest to it.
   if(a>best.agreement+1e-9||(Math.abs(a-best.agreement)<1e-9&&Math.abs(value-base[key])<Math.abs(best.value-base[key])))best={value,agreement:a};
  }
  out[key]={current:base[key],best:best.value,agreement:best.agreement,gain:best.agreement-baseline};
 }
 return {baseline,thresholds:out,sampleWarning:labels.length<MIN_SAMPLE?"Chỉ có "+labels.length+" clip (< "+MIN_SAMPLE+"): ngưỡng gợi ý dễ khớp riêng bộ này, chưa nên đổi ứng dụng.":null};
}

const pct=x=>x==null?"–":Math.round(x*100)+"%";
function markdown(report){
 const r=report.compare,lines=["# Đồng thuận phân tích video với nhãn","",
  "- Chế độ: "+(report.mode||"ready")+", phiên bản phân tích: `"+report.version+"`, engine `"+report.engine+"`, "+report.generatedAt,
  "- Số clip: "+r.n+" (chạy được "+r.scored+"), khớp hoàn toàn: **"+r.match+"/"+r.n+" = "+pct(r.agreement)+"**",
  "- Nhãn là của người quay, chưa được HLV kiểm chứng.","","## Theo từng gợi ý","","| Gợi ý | TP | FP | FN | Precision | Recall |","|---|---|---|---|---|---|"];
 for(const [id,f] of Object.entries(r.findings))lines.push("| "+id+" | "+f.tp+" | "+f.fp+" | "+f.fn+" | "+pct(f.precision)+" | "+pct(f.recall)+" |");
 lines.push("","## Từng clip","","| Tệp | Nhãn | App | Khớp | Góc quay |","|---|---|---|---|---|");
 for(const c of r.clips)lines.push("| "+c.file+" | "+c.expected+" | "+c.predicted+" | "+(c.match?"✅":"❌")+" | "+(c.view||"–")+(c.viewMismatch?" ⚠️ khác nhãn":"")+" |");
 if(report.sweep){
  const s=report.sweep;
  lines.push("","## Dò ngưỡng (đổi từng ngưỡng một)","",s.sampleWarning?"> "+s.sampleWarning+"\n":"","| Ngưỡng | Hiện tại | Tốt nhất | Đồng thuận | Tăng |","|---|---|---|---|---|");
  for(const [k,t] of Object.entries(s.thresholds))lines.push("| "+k+" | "+t.current+" | "+t.best+" | "+pct(t.agreement)+" | "+(t.gain>0?"+"+pct(t.gain):"0")+" |");
 }
 return lines.join("\n")+"\n";
}

module.exports={parseLabels,metricsOf,predict,compare,sweep,markdown,GRID,MIN_SAMPLE};
