/* PickleUp V3.5 - load each page's feature modules once, on demand.
 * Keep every section mounted; do not reset active clocks or localStorage when routing.
 * Scripts are inserted in dependency order, with page-specific CSS loaded on demand. */
(function(root){
"use strict";
const ACCOUNT_FILES=["modules/auth-origin.js","modules/auth-config.js","modules/data/staging-pilot.js","modules/data/cache-maintenance-host.js","modules/auth-adapter.js","modules/data/local-repository.js","modules/data/pull-controller.js","modules/data/sync-controller.js"];
const DOMAIN_FILES=["modules/data/sync-config.js","modules/data/domain-core.js","modules/data/domain-controller.js","modules/data/domain-runtime.js"];
const ACTIVITY_FILES=["modules/data/activity-config.js","modules/data/activity-core.js","modules/data/activity-controller.js","modules/data/academy-source-core.js","modules/data/activity-source-core.js","curriculum.js","advanced-curriculum.js","modules/data/activity-runtime.js","modules/data/activity-history-ui.js"];
const PLAN_FILES=["modules/data/plan-config.js","modules/data/plan-core.js","modules/data/plan-controller.js","modules/data/plan-runtime.js"];
const PAGE_FILES={
 home:["modules/weekly-practice.js"],
 journey:[...ACCOUNT_FILES,...DOMAIN_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/academy-trends-core.js","modules/weekly-goals-core.js","modules/weekly-plan-core.js","modules/weekly-checkins-core.js","training-log-core.js","modules/training-journey-core.js","modules/training-journey-ui.js"],
 coach:[...ACCOUNT_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/academy-trends-core.js","personalized-core.js","practice-conditions.js","training-log-core.js","advanced-coach-core.js","modules/weekly-goals-core.js","modules/weekly-plan-core.js","modules/weekly-checkins-core.js","modules/backup-v1-core.js","modules/assessments-and-backup.js","modules/assessment-self-ui.js","advanced-readiness.js","personalized-ui.js","advanced-coach-ui.js"],
 court:[...ACCOUNT_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/weekly-practice.js","personalized-core.js","practice-conditions.js","training-log-core.js","practice-clock.js","modules/data/court-checkpoint-runtime.js","practice-diagrams.js","advanced-diagrams.js","advanced-coach-core.js","modules/lesson-animation-core.js","modules/lesson-animation-ui.js","practice-runner.js"],
 academy:[...ACCOUNT_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/data/academy-practice-runtime.js","modules/academy-trends-core.js","advanced-diagrams.js","court-diagrams.js","modules/lesson-animation-core.js","modules/lesson-animation-ui.js","modules/weekly-goals-core.js","modules/weekly-plan-core.js","modules/weekly-checkins-core.js","modules/backup-v1-core.js","modules/assessments-and-backup.js","modules/content-core.js","modules/academy-lesson-core.js","modules/academy-page.js"],
 progress:[...ACCOUNT_FILES,...DOMAIN_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/weekly-practice.js","modules/academy-trends-core.js","modules/academy-insights-core.js","modules/weekly-goals-core.js","modules/weekly-plan-core.js","modules/weekly-checkins-core.js","modules/plan-reality-core.js","personalized-core.js","practice-conditions.js","training-log-core.js","dashboard.js","modules/academy-insights-ui.js","modules/weekly-goals-ui.js","modules/weekly-plan-ui.js","modules/weekly-checkins-ui.js","modules/plan-reality-ui.js","stage-assessment.js","training-history-ui.js","training-evaluation-core.js","training-evaluation-ui.js"],
 matches:[...ACCOUNT_FILES,...ACTIVITY_FILES,...PLAN_FILES,"practice-conditions.js","advanced-coach-core.js","tactical-insights-core.js","match-journal.js","tactical-insights-ui.js"],
 video:["modules/auth-origin.js","modules/auth-config.js","modules/data/staging-pilot.js","modules/data/cache-maintenance-host.js","modules/auth-adapter.js","modules/video-analysis-core.js","modules/video-analysis-store.js","modules/video-analysis-ui.js","modules/video-analysis-store-ui.js"],
 settings:[...ACCOUNT_FILES,"modules/settings-surface.js","modules/app-info-core.js","modules/app-info-ui.js",...DOMAIN_FILES,...ACTIVITY_FILES,...PLAN_FILES,"modules/data/account-rescue-core.js","modules/data/restore-preview-core.js","modules/data/restore-plan-core.js","modules/data/account-rescue-controller.js","modules/data/account-rescue-ui.js","modules/data/rescue-core.js","modules/data/rescue-ui.js","modules/auth-ui.js","modules/data/account-export-core.js","modules/data/account-export-ui.js","modules/weekly-practice.js","modules/academy-trends-core.js","practice-conditions.js","training-log-core.js","advanced-coach-core.js","advanced-readiness.js","match-journal.js","modules/weekly-goals-core.js","modules/weekly-plan-core.js","modules/weekly-checkins-core.js","modules/backup-v1-core.js","modules/assessments-and-backup.js","modules/page-performance.js","modules/data/import-config.js","modules/data/import-core.js","modules/data/import-controller.js","modules/data/import-ui.js","modules/data/account-import-core.js","modules/data/video-reimport-core.js","modules/data/account-import-ui.js","modules/data/sync-ui.js","modules/data/activity-ui.js","modules/data/plan-ui.js","modules/data/account-purge-config.js","modules/data/account-purge-controller.js","modules/data/account-purge-ui.js"]
};
const PAGE_STYLES={
 coach:["advanced.css"],
 court:["training-evaluation.css"],
 academy:["advanced.css"],
 progress:["advanced.css","training-evaluation.css"],
 matches:["advanced.css","tactical-insights.css"],
 video:["video-analysis.css"]
};
const FRAGMENTS={journey:"pages/journey.html",coach:"pages/coach.html",court:"pages/court.html",academy:"pages/academy.html",progress:"pages/progress.html",matches:"pages/matches.html",video:"pages/video.html",settings:"pages/settings.html"};
const fragmentPromises=new Map();
const mountedFragments=new Set();
function ensureMarkup(page){
 const file=FRAGMENTS[page];
 if(!file)return Promise.resolve({file:null,bytes:0,sections:0,cached:true});
 if(mountedFragments.has(page))return Promise.resolve({file,bytes:0,sections:0,cached:true});
 if(fragmentPromises.has(page))return fragmentPromises.get(page);
 const promise=(async()=>{
  const mount=document.getElementById("mount-"+page);
  if(!mount)throw Error("Thiếu vùng chứa giao diện: "+page);
  const response=await fetch(assetUrl(file));
  if(!response.ok)throw Error("Không tải được giao diện "+page+" (HTTP "+response.status+")");
  const content=await response.text();
  const template=document.createElement("template");
  template.innerHTML=content;
  const list=template.content.querySelectorAll("section[data-pickleup-page]");
  const expected=(root.PICKLEUP_PAGES||[]).find(x=>x.id===page)?.sections||[];
  const dynamic=expected.filter(id=>!document.getElementById(id));
  if(list.length!==dynamic.length||dynamic.some(id=>!template.content.querySelector('section[id="'+id+'"][data-pickleup-page="'+page+'"]')))
   throw Error("Giao diện "+page+" không khớp danh mục module.");
  // Static same-origin fragments contain markup only; never execute scripts.
  if(template.content.querySelector("script"))throw Error("Trang module không được chứa script.");
  mount.replaceChildren(template.content);
  const current=root.PICKLEUP_ROUTER?.getPage()===page;
  for(const element of mount.querySelectorAll("[data-pickleup-page]")){
   if(current)element.setAttribute("data-page-current","");
   else element.removeAttribute("data-page-current");
  }
  mountedFragments.add(page);
  const detail={page,file,bytes:typeof Blob==="function"?new Blob([content]).size:content.length,sections:list.length,cached:false};
  document.dispatchEvent(new CustomEvent("pickleup:fragment-ready",{detail}));
  return detail;
 })().catch(err=>{fragmentPromises.delete(page);throw err});
 fragmentPromises.set(page,promise);
 return promise;
}
const version=root.PICKLEUP_BUILD||"";
function assetUrl(file){return "./"+file+(version?"?v="+encodeURIComponent(version):"")}
let pendingSelectedPlan=null;
document.addEventListener("pickleup:plan-selected",event=>{
 pendingSelectedPlan=event.detail?.plan||null;
});
const loadedScripts=new Set();
const loadedStyles=new Set();
const promises=new Map();
const timings=new Map();
let pipeline=Promise.resolve(),initial=false;
function ready(fn){
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn,{once:true});
 else fn();
}
function loadStyle(file){
 if(loadedStyles.has(file))return Promise.resolve();
 loadedStyles.add(file);
 return new Promise((resolve,reject)=>{
  const link=document.createElement("link");
  link.rel="stylesheet";link.href=assetUrl(file);
  link.addEventListener("load",resolve,{once:true});
  link.addEventListener("error",()=>{loadedStyles.delete(file);reject(new Error("CSS không tải được: "+file))},{once:true});
  document.head.appendChild(link);
 });
}
function loadScript(file){
 if(loadedScripts.has(file))return Promise.resolve(false);
 return new Promise((resolve,reject)=>{
  const el=document.createElement("script");
  el.src=assetUrl(file);
  el.async=false;
  el.addEventListener("load",()=>{loadedScripts.add(file);resolve(true)},{once:true});
  el.addEventListener("error",()=>{el.remove();reject(new Error("Module không tải được: "+file))},{once:true});
  document.body.appendChild(el);
 });
}
function prefetch(files){
 // Preload only the requested page's scripts, not the whole application.
 // Network fetches may overlap; ordered script execution keeps dependencies safe.
 for(const file of files){
  if(loadedScripts.has(file))continue;
  if(document.querySelector('link[data-pu-preload="'+file+'"]'))continue;
  const link=document.createElement("link");
  link.rel="preload";link.as="script";link.href=assetUrl(file);
  link.dataset.puPreload=file;
  document.head.appendChild(link);
 }
}
function loading(flag,message){
 const status=document.getElementById("pageLoadStatus");
 if(!status)return;
 status.hidden=!flag;
 status.textContent=flag?message:"";
}
function ensure(page){
 if(!Object.prototype.hasOwnProperty.call(PAGE_FILES,page))return Promise.reject(new Error("Trang không tồn tại: "+page));
 if(root.PickleUpLegacyStorage?.isBlocked())return Promise.reject(new Error('Dữ liệu đang chờ phục hồi an toàn.'));
 if(promises.has(page))return promises.get(page);
 const files=PAGE_FILES[page],styles=PAGE_STYLES[page]||[];
 const start=performance.now();
 prefetch(files);
 const promise=pipeline.then(async()=>{
  // No feature may read a partially applied guest restore after a crash.
  if(!root.PickleUpLegacyStorage&&root.localStorage?.getItem('pickleup_restore_journal_v1'))throw Error('Cần tải lại bộ phục hồi dữ liệu trước khi mở trang.');
  if((await root.PickleUpLegacyStorage?.ready)?.status==='blocked'||root.PickleUpLegacyStorage?.isBlocked())throw Error('Dữ liệu đang chờ phục hồi an toàn. Xem hướng dẫn phía trên.');
  if(root.PICKLEUP_ROUTER?.getPage()===page)loading(true,"Đang mở "+((root.PICKLEUP_PAGES||[]).find(x=>x.id===page)?.title||"trang")+"…");
  const css=styles.map(loadStyle);
  const fragment=await ensureMarkup(page);
  let scripts=0;
  for(const file of files){if(await loadScript(file))scripts++;if(file==="modules/data/domain-runtime.js")await root.PICKLEUP_DATA?.ready;if(file==="modules/data/activity-runtime.js")await root.PICKLEUP_ACTIVITY?.ready;if(file==="modules/data/plan-runtime.js")await root.PICKLEUP_PLANS?.ready;}
  await Promise.all(css);
  // Coach may dispatch plan-selected before the on-court module exists.
  // Replay the latest selection after its event listener is installed.
  if(page==="court"&&pendingSelectedPlan)
   document.dispatchEvent(new CustomEvent("pickleup:plan-selected",{detail:{plan:pendingSelectedPlan}}));
  const info={page,ms:Math.round(performance.now()-start),scripts,styles:styles.length,htmlBytes:fragment.bytes,htmlSections:fragment.sections,at:new Date().toISOString()};
  timings.set(page,info);
  document.dispatchEvent(new CustomEvent("pickleup:page-ready",{detail:info}));
  if(root.PICKLEUP_ROUTER?.getPage()===page)loading(false);
  return info;
 }).catch(err=>{
  promises.delete(page);
  if(root.PICKLEUP_ROUTER?.getPage()===page)loading(true,"Không tải được nội dung. Kiểm tra kết nối mạng và tải lại trang.");
  console.error("PickleUp module load error",page,err);
  throw err;
 });
 promises.set(page,promise);
 pipeline=promise.catch(()=>{});
 return promise;
}
function readMetrics(){return [...timings.values()].map(x=>({...x}))}
function isLoaded(file){return loadedScripts.has(file)}
root.PICKLEUP_READY=ready;
root.PICKLEUP_PAGE_LOADER={ensure,ensureMarkup,PAGE_FILES,PAGE_STYLES,FRAGMENTS,readMetrics,isLoaded,hasMarkup:page=>mountedFragments.has(page)};
})(window);
