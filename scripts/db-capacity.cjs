#!/usr/bin/env node
/* Turns scripts/db_capacity.sql output (metric|value|limit lines on stdin) into a report with warnings (plan G6).
 * Thresholds: warn at 70% of a plan limit, error at 90%. Exit code is always 0 unless --fail-at-error is given:
 * the daily backup must not fail because the database grew. Prints only aggregates.
 * --public (used in GitHub Actions, whose logs are public for this repository): only the usage band of each plan
 * limit (< 70%, 70–90%, ≥ 90%) is printed, never counts or sizes. The owner sees the numbers by running
 * scripts/db_capacity.sql in the Supabase SQL Editor. */
"use strict";
const WARN=0.7,ERROR=0.9;
const LABELS={db_size_mb:"Dung lượng DB (MB)",auth_users:"Tài khoản",mau_30d:"Người dùng hoạt động 30 ngày (MAU)",sync_changes_rows:"Dòng nhật ký đồng bộ",
 sync_changes_max_per_user:"Nhật ký đồng bộ nhiều nhất của 1 tài khoản",video_rows:"Số đo video",video_max_per_user:"Số đo video nhiều nhất của 1 tài khoản (quota 2000)",
 video_users_over_80pct:"Tài khoản dùng ≥ 80% quota video"};
function parse(text){
 const rows=[];
 for(const raw of String(text).split(/\r?\n/)){
  const line=raw.trim();if(!line||!line.includes("|"))continue;
  const [metric,value,limit]=line.split("|").map(s=>s.trim());
  if(!/^[a-z0-9_]+(:[a-z_]+\.[a-z0-9_]+)?$/.test(metric))continue;
  const v=Number(value),l=limit===""||limit===undefined?null:Number(limit);
  if(!Number.isFinite(v))continue;
  rows.push({metric,value:v,limit:Number.isFinite(l)?l:null});
 }
 return rows;
}
function assess(rows){
 return rows.map(r=>{const ratio=r.limit?r.value/r.limit:null;return {...r,ratio,level:ratio==null?"info":ratio>=ERROR?"error":ratio>=WARN?"warning":"ok"}});
}
function report(items,now=new Date()){
 const pct=x=>x==null?"–":Math.round(x*100)+"%",icon={ok:"✅",warning:"⚠️",error:"❌",info:""};
 const lines=["## Dung lượng Supabase Free — "+now.toISOString().slice(0,10),"","| Chỉ số | Giá trị | Giới hạn | Đã dùng |","|---|---|---|---|"];
 for(const i of items.filter(i=>!i.metric.startsWith("table_mb:")))lines.push("| "+(LABELS[i.metric]||i.metric)+" | "+i.value+" | "+(i.limit??"–")+" | "+(icon[i.level]+" "+pct(i.ratio)).trim()+" |");
 const tables=items.filter(i=>i.metric.startsWith("table_mb:"));
 if(tables.length){lines.push("","Bảng lớn nhất (MB, gồm index):","");for(const t of tables)lines.push("- "+t.metric.slice(9)+": "+t.value)}
 lines.push("","Băng thông (egress 5 GB/tháng) và dung lượng Storage không đo được bằng SQL: xem Supabase → Settings → Usage.");
 return lines.join("\n")+"\n";
}
const band=i=>i.level==="error"?"≥ 90%":i.level==="warning"?"70–90%":"< 70%";
function publicReport(items,now=new Date()){
 const icon={ok:"✅",warning:"⚠️",error:"❌"},lines=["## Dung lượng Supabase Free — "+now.toISOString().slice(0,10),"","| Giới hạn gói | Mức đã dùng |","|---|---|"];
 for(const i of items.filter(i=>i.limit))lines.push("| "+(LABELS[i.metric]||i.metric)+" | "+icon[i.level]+" "+band(i)+" |");
 lines.push("","Repo công khai nên log chỉ ghi mức. Số liệu đầy đủ: chạy `scripts/db_capacity.sql` trong Supabase SQL Editor. Băng thông và Storage: Supabase → Settings → Usage.");
 return lines.join("\n")+"\n";
}
function annotations(items,{publicMode=false}={}){
 if(publicMode)return items.filter(i=>i.level==="warning"||i.level==="error").map(i=>"::"+i.level+"::"+(LABELS[i.metric]||i.metric)+": đã dùng "+band(i)+" giới hạn gói. Xem docs/ACCOUNT_OPERATIONS.md §5.");
 return items.filter(i=>i.level==="warning"||i.level==="error").map(i=>"::"+i.level+"::"+(LABELS[i.metric]||i.metric)+" đã dùng "+Math.round(i.ratio*100)+"% giới hạn ("+i.value+"/"+i.limit+"). Xem docs/ACCOUNT_OPERATIONS.md §5.");
}
module.exports={parse,assess,report,publicReport,annotations,WARN,ERROR};
if(require.main===module){
 const text=require("node:fs").readFileSync(0,"utf8"),items=assess(parse(text));
 if(!items.some(i=>i.metric==="db_size_mb")){console.error("db-capacity: no db_size_mb in input");process.exitCode=1}
 else{
  const publicMode=process.argv.includes("--public"),md=publicMode?publicReport(items):report(items);process.stdout.write(md);
  for(const a of annotations(items,{publicMode}))console.log(a);
  if(process.env.GITHUB_STEP_SUMMARY)require("node:fs").appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
  if(process.argv.includes("--fail-at-error")&&items.some(i=>i.level==="error"))process.exitCode=2;
 }
}
