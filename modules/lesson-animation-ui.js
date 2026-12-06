/* V5.43.0 (docs/LESSON_ANIMATION_BRIEF.md H1, ADR-0013) — plays the lesson timeline as an SVG animation in Academy.
 * Nothing runs until the learner taps "Xem hình động". requestAnimationFrame only while visible and playing; stops on
 * route change or when the lesson is re-rendered. prefers-reduced-motion: no autoplay, each step shows its end frame.
 * No network, storage or sound. Captions are set with textContent. */
(function(root){
"use strict";
const doc=root.document,NS="http://www.w3.org/2000/svg";
const core=root.PickleUpLessonAnimationCore;
if(!core||root.PickleUpLessonAnimation)return;
const NOTE="Sơ đồ minh họa vị trí và đường bóng, không thay hướng dẫn kỹ thuật của HLV.";
const COLORS={learner:"#ffffff",partner:"#a8d2ec",teammate:"#a8d2ec",opponent:"#f2a65a"};
const LABELS={learner:"B",partner:"T",teammate:"Đ",opponent:"Đt"};
let active=null;

function el(name,attrs={},parent){const n=doc.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(parent)parent.appendChild(n);return n}
function court(svg,kind){
 const f=core.FRAMES[kind];
 el("rect",{width:f.w,height:f.h,rx:12,fill:"#edf3eb"},svg);
 el("rect",{x:f.left,y:f.top,width:f.right-f.left,height:f.bottom-f.top,fill:"#397f79",stroke:"#fff","stroke-width":3},svg);
 el("rect",{x:f.left+1,y:f.kitchenTop,width:f.right-f.left-2,height:f.kitchenBottom-f.kitchenTop,fill:"#ebcc80",opacity:.4},svg);
 el("path",{d:"M"+f.left+" "+f.kitchenTop+"H"+f.right+"M"+f.left+" "+f.kitchenBottom+"H"+f.right+"M"+f.center+" "+f.top+"V"+f.kitchenTop+"M"+f.center+" "+f.kitchenBottom+"V"+f.bottom,fill:"none",stroke:"#fff","stroke-width":2.5},svg);
 el("path",{d:"M"+(f.left-6)+" "+f.net+"H"+(f.right+6),stroke:"#17332f","stroke-width":5},svg);
 const label=(x,y,t)=>{const n=el("text",{x,y,fill:"#142d30","font-size":9},svg);n.textContent=t};
 label(f.left+8,f.kitchenTop+(f.net-f.kitchenTop)/2+3,"KITCHEN");label(f.left+8,f.net+(f.kitchenBottom-f.net)/2+3,"KITCHEN");
}
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

/** Builds the player for one lesson inside `host` and returns a controller. */
function player(host,lesson,{geometry}={}){
 const plan=core.timeline(lesson,geometry?{geometry}:{}),f=core.FRAMES[plan.frame],reduce=root.matchMedia?.("(prefers-reduced-motion: reduce)").matches===true;
 host.replaceChildren();
 const svg=el("svg",{viewBox:"0 0 "+f.w+" "+f.h,role:"img","aria-label":"Hình động sơ đồ sân: "+(lesson.title||"")});
 svg.setAttribute("class","lesson-anim-svg");
 court(svg,plan.frame);
 const layer=el("g",{},svg),ballLayer=el("g",{},svg);
 const caption=doc.createElement("p");caption.className="lesson-anim-caption";caption.setAttribute("aria-live","polite");
 const bar=doc.createElement("div");bar.className="lesson-anim-controls";
 const button=(label,name)=>{const b=doc.createElement("button");b.type="button";b.textContent=label;b.dataset.anim=name;bar.appendChild(b);return b};
 const prev=button("◀ Bước trước","prev"),play=button("▶ Phát","play"),next=button("Bước sau ▶","next");
 const count=doc.createElement("span");count.className="lesson-anim-count";bar.appendChild(count);
 const legend=doc.createElement("p");legend.className="sub lesson-anim-legend";
 legend.textContent=(plan.frame==="advanced"?"B: bạn · Đ: đồng đội · Đt: đối thủ":"B: bạn · T: bạn tập")+" · Vàng: bóng · ✕ nhỏ: điểm nảy · Vòng xanh: vùng mục tiêu. "+NOTE;
 host.append(svg,caption,bar,legend);
 let index=0,start=0,playing=false,frame=0;

 function draw(step,t){
  layer.replaceChildren();ballLayer.replaceChildren();
  if(step.target){
   const pulse=step.final?3*Math.sin(t*Math.PI*4):0;
   el("circle",{cx:step.target.x,cy:step.target.y,r:step.target.r+pulse,fill:"#b8ef49","fill-opacity":.35,stroke:"#b8ef49","stroke-width":2.5},layer);
  }
  for(const o of step.options||[]){
   el("path",{d:"M"+step.actors[0].to.join(" ")+"L"+o.to.join(" "),stroke:o.good?"#b8ef49":"#ff8a80","stroke-width":3,"stroke-dasharray":"6 5",fill:"none",opacity:o.good&&t>.5?1:.8},layer);
   if(!o.good){const x=el("text",{x:o.to[0]-6,y:o.to[1]+5,fill:"#ff8a80","font-size":16,"font-weight":700},layer);x.textContent="✕"}
  }
  const move=ease(Math.min(1,t/.35));
  for(const a of step.actors){
   const p=lerp(a.from,a.to,move);
   el("circle",{cx:p[0],cy:p[1],r:9,fill:COLORS[a.role]||"#fff",stroke:"#17332f","stroke-width":2},layer);
   const label=el("text",{x:p[0],y:p[1]+3.5,"text-anchor":"middle","font-size":a.role==="opponent"?7:9,"font-weight":700,fill:"#17332f"},layer);label.textContent=LABELS[a.role]||"";
  }
  // Shots play one after another in the rest of the step.
  const shots=step.shots,share=shots.length?(1-.25)/shots.length:0;
  shots.forEach((s,i)=>{
   const t0=.25+i*share,local=Math.max(0,Math.min(1,(t-t0)/share));
   if(local<=0)return;
   el("path",{d:"M"+s.from.join(" ")+"L"+lerp(s.from,s.to,local).join(" "),stroke:"#ffe289","stroke-width":3,"stroke-dasharray":"7 5",fill:"none"},ballLayer);
   if(local>=1&&s.bounce){const b=el("text",{x:s.to[0]-4,y:s.to[1]+4,fill:"#ffe289","font-size":11,"font-weight":700},ballLayer);b.textContent="✕"}
   if(local<1||i===shots.length-1){const p=lerp(s.from,s.to,ease(local)),lift=s.bounce?Math.sin(local*Math.PI)*4:0;el("circle",{cx:p[0],cy:p[1]-lift,r:5+lift/2,fill:"#ffe289",stroke:"#17332f","stroke-width":1.5},ballLayer)}
  });
 }
 function show(i,t){
  index=i;const step=plan.steps[i];
  caption.textContent=step.caption;count.textContent="Bước "+(i+1)+"/"+plan.steps.length;
  prev.disabled=i===0;next.disabled=i===plan.steps.length-1;
  draw(step,t);
 }
 function tick(now){
  frame=0;
  if(!playing)return;
  if(!svg.isConnected){stop();return}
  const t=Math.min(1,(now-start)/core.STEP_MS);
  draw(plan.steps[index],t);
  if(t>=1){
   if(index<plan.steps.length-1){show(index+1,0);start=now}
   else{playing=false;play.textContent="↺ Xem lại";draw(plan.steps[index],1);return}
  }
  frame=root.requestAnimationFrame(tick);
 }
 function begin(){if(reduce){show(index,1);return}playing=true;play.textContent="⏸ Tạm dừng";start=root.performance.now();if(!frame)frame=root.requestAnimationFrame(tick)}
 function stop(){playing=false;if(frame)root.cancelAnimationFrame(frame);frame=0;if(play.isConnected&&play.textContent.startsWith("⏸"))play.textContent="▶ Phát"}
 play.addEventListener("click",()=>{
  if(playing){stop();draw(plan.steps[index],1);return}
  if(play.textContent.startsWith("↺"))show(0,0);
  if(reduce){show(index,1);if(index<plan.steps.length-1)next.focus();return}
  begin();
 });
 prev.addEventListener("click",()=>{stop();show(Math.max(0,index-1),1)});
 next.addEventListener("click",()=>{stop();show(Math.min(plan.steps.length-1,index+1),1)});
 show(0,reduce?1:0);
 if(reduce)play.textContent="▶ Xem từng bước";
 // seek: draws one exact frame (step i, progress t in 0..1); used by the video export (scripts/render-lesson-videos.cjs).
 function seek(i,t){stop();show(Math.max(0,Math.min(plan.steps.length-1,i)),Math.max(0,Math.min(1,t)))}
 return {host,plan,begin,stop,seek,get playing(){return playing},get index(){return index}};
}

function markup(lesson){
 if(!lesson||typeof lesson.id!=="string")return "";
 return '<section class="lesson-anim" data-lesson-animation aria-label="Hình động sơ đồ sân"><button type="button" class="lesson-anim-open" data-anim-open>▶ Xem hình động</button><p class="sub">'+NOTE+'</p><div data-anim-host></div></section>';
}
function open(section,lesson,options){
 active?.stop();
 const host=section.querySelector("[data-anim-host]");if(!host)return null;
 section.querySelector("[data-anim-open]")?.remove();section.querySelector(":scope > p.sub")?.remove();
 active=player(host,lesson,options);active.begin();
 host.querySelector("[data-anim=play]")?.focus({preventScroll:true});
 return active;
}
doc.addEventListener("pickleup:route-change",()=>active?.stop());
doc.addEventListener("visibilitychange",()=>{if(doc.hidden)active?.stop()});
root.PickleUpLessonAnimation=Object.freeze({markup,open,player,NOTE,get active(){return active}});
})(window);
