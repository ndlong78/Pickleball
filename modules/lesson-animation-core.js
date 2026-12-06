/* V5.43.0 (docs/LESSON_ANIMATION_BRIEF.md H1, ADR-0013) — step-by-step court animation for Academy lessons.
 * Pure logic: lesson → timeline of steps (players, shots, target). No DOM, storage or network.
 * Targets come from the same tables as the static diagrams (court-diagrams.js / advanced-diagrams.js `.geometry`), so the
 * animation and the static diagram of a lesson always point at the same place. A schematic of positions and ball paths,
 * not a technique video. */
(function(root){
"use strict";
const STEP_MS=2600;
// Court frames, in the viewBox units of the static diagrams. Top half: opponents; bottom half: learner.
const FRAMES={
 basic:{w:360,h:260,left:40,right:320,top:15,bottom:233,net:124,kitchenTop:89,kitchenBottom:159,center:180},
 advanced:{w:360,h:370,left:34,right:326,top:12,bottom:336,net:163,kitchenTop:126,kitchenBottom:200,center:180}
};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const text=(v,max=160)=>{const s=typeof v==="string"?v.trim():"";return s.length>max?s.slice(0,max-1).trimEnd()+"…":s};
const other=(f,x)=>x<f.center?f.center+(f.center-x):f.center-(x-f.center);
/** Static fallback when a lesson cannot be animated safely: one step, no ball, no target. */
function still(lesson,frame=FRAMES.basic,reason="unsupported"){
 return {frame:frame===FRAMES.advanced?"advanced":"basic",duration:STEP_MS,reason,
  steps:[{caption:text(lesson?.cues?.[0])||"Sơ đồ chưa có cho bài này.",actors:[{id:"L",role:"learner",from:[frame.center-60,frame.bottom-20],to:[frame.center-60,frame.bottom-20]}],shots:[],target:null}]};
}
function captions(lesson,n){
 const cues=Array.isArray(lesson.cues)?lesson.cues.map(c=>text(c)).filter(Boolean):[];
 return Array.from({length:n},(_,i)=>cues[i]||cues[cues.length-1]||text(lesson.title)||"Bước "+(i+1));
}
const actor=(id,role,from,to=from)=>({id,role,from:from.map(Math.round),to:to.map(Math.round)});
const shot=(by,from,to,bounce)=>({by,from:from.map(Math.round),to:to.map(Math.round),bounce});

// Basic lessons (1.0–3.0): six skills.
function basic(lesson,geo){
 const f=FRAMES.basic,[sx]=geo.start,G=geo.goal,target={x:G[0],y:G[1],r:16};
 const opp=x=>[x,f.top-3],back=[sx,f.bottom+10],ready=[sx,f.kitchenBottom+8];
 const c=captions(lesson,3);
 switch(lesson.skill){
  case "serve":{
   // Server behind the baseline; ball crosses diagonally and bounces in the opposite service box.
   const box=[G[0],clamp(G[1],f.top+6,f.kitchenTop-6)],recv=opp(G[0]);
   return [
    {caption:c[0],actors:[actor("L","learner",back),actor("P","partner",recv)],shots:[],target:null},
    {caption:c[1],actors:[actor("L","learner",back),actor("P","partner",recv)],shots:[shot("L",back,box,true)],target},
    {caption:c[2],actors:[actor("L","learner",back),actor("P","partner",recv,[G[0],box[1]-10])],shots:[shot("P",[G[0],box[1]-10],[sx,f.bottom-40],true)],target}];
  }
  case "return":{
   const server=opp(other(f,sx)),bounce=[sx,f.bottom-45],hit=[sx,f.bottom-25];
   return [
    {caption:c[0],actors:[actor("L","learner",back,hit),actor("P","partner",server)],shots:[shot("P",server,bounce,true)],target:null},
    {caption:c[1],actors:[actor("L","learner",hit),actor("P","partner",server)],shots:[shot("L",hit,G,true)],target},
    {caption:c[2],actors:[actor("L","learner",hit,ready),actor("P","partner",server)],shots:[],target}];
  }
  case "dink":{
   const L=ready,P=[G[0],f.kitchenTop-8],inMine=[sx,f.net+18],inTheirs=[G[0],clamp(G[1],f.kitchenTop+6,f.net-8)];
   return [
    {caption:c[0],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("P",P,inMine,true)],target:null},
    {caption:c[1],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("L",L,inTheirs,true)],target},
    {caption:c[2],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("P",P,inMine,true),shot("L",L,inTheirs,true)],target}];
  }
  case "volley":{
   // Learner stays outside the kitchen; the incoming ball is struck before it bounces.
   const L=[sx,f.kitchenBottom+10],P=opp(G[0]);
   return [
    {caption:c[0],actors:[actor("L","learner",[sx,f.bottom-20],L),actor("P","partner",P)],shots:[],target:null},
    {caption:c[1],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("P",P,L,false),shot("L",L,G,true)],target},
    {caption:c[2],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("P",P,L,false),shot("L",L,G,true)],target}];
  }
  case "position":{
   // Footwork only: baseline → transition → the goal spot → recover behind the kitchen line.
   const mid=[sx,Math.round((f.bottom+f.kitchenBottom)/2)];
   return [
    {caption:c[0],actors:[actor("L","learner",back,mid)],shots:[],target:null},
    {caption:c[1],actors:[actor("L","learner",mid,G)],shots:[],target},
    {caption:c[2],actors:[actor("L","learner",G,ready)],shots:[],target}];
  }
  case "strategy":{
   const L=[sx,Math.max(geo.start[1],f.kitchenBottom+8)],P=opp(other(f,G[0])),bounce=[sx,L[1]+22],weak=[other(f,G[0]),G[1]];
   return [
    {caption:c[0],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("P",P,bounce,true)],target:null},
    {caption:c[1],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[],target,options:[{to:weak,good:false},{to:G.slice(),good:true}]},
    {caption:c[2],actors:[actor("L","learner",L),actor("P","partner",P)],shots:[shot("L",L,G,true)],target}];
  }
 }
 return null;
}

// Advanced lessons (3.0–5.0): eleven tactical foci, learner + teammate vs two opponents.
const VOLLEY=new Set(["counter-volley"]);
function advanced(lesson,geo){
 const f=FRAMES.advanced,A=geo.from,B=geo.to,T=geo.other,target={x:B[0],y:B[1],r:14};
 const opps=[[f.center-60,f.top+30],[f.center+60,f.top+30]],feeder=opps[A[0]<f.center?1:0];
 const c=captions(lesson,3);
 const team=(a1,a2=a1,t1=T,t2=t1)=>[actor("L","learner",a1,a2),actor("T","teammate",t1,t2),actor("O1","opponent",opps[0]),actor("O2","opponent",opps[1])];
 // Where the learner ends up: behind the kitchen line, never inside it.
 const line=f.kitchenBottom+12,forward=[A[0],Math.max(line,Math.min(A[1],line))],mate=[T[0],Math.max(line,Math.min(T[1],line))];
 const incoming=VOLLEY.has(lesson.focus)
  ?[shot(feeder===opps[0]?"O1":"O2",feeder,A,false)]
  :[shot(feeder===opps[0]?"O1":"O2",feeder,[A[0],Math.max(f.net+20,A[1]-28)],true)];
 return [
  {caption:c[0],actors:team(A),shots:incoming,target:null},
  {caption:c[1],actors:team(A),shots:[shot("L",A,B,true)],target},
  {caption:c[2],actors:team(A,forward,T,mate),shots:[],target}];
}

/** Builds the timeline. `geometry` defaults to the static diagram tables loaded on the page. */
function timeline(lesson,{geometry}={}){
 if(!lesson||typeof lesson!=="object")return still({});
 const isAdvanced=lesson.advanced===true;
 const frame=isAdvanced?FRAMES.advanced:FRAMES.basic;
 try{
  const source=geometry||(isAdvanced?root.PICKLEUP_ADVANCED_COURT?.geometry:root.PICKLEUP_COURT?.geometry);
  const geo=typeof source==="function"?source(lesson):null;
  if(!geo)return still(lesson,frame,"no_geometry");
  const steps=isAdvanced?advanced(lesson,geo):basic(lesson,geo);
  if(!steps)return still(lesson,frame,"unsupported");
  const target=steps[steps.length-1].target;
  const check=text(lesson.assessment?.instruction,180);
  if(check)steps.push({caption:"Kiểm tra: "+check,actors:steps[steps.length-1].actors.map(a=>({...a,from:a.to.slice()})),shots:[],target,final:true});
  return {frame:isAdvanced?"advanced":"basic",duration:steps.length*STEP_MS,steps,reason:null};
 }catch(_){return still(lesson,frame,"error")}
}
const SKILLS=new Set(["serve","return","dink","volley","position","strategy"]);
/** V5.44: an On-court plan exercise (personal plan, PROD-04: not an Academy lesson) as a lesson-shaped input for
 * `timeline`: captions are the exercise's own setup, instruction and common mistake, then its check. Null when the
 * exercise is not one we can draw (unknown skill, missing name or focus). */
function fromExercise(exercise){
 if(!exercise||typeof exercise!=="object"||!SKILLS.has(exercise.skill)||!text(exercise.name))return null;
 const isAdvanced=exercise.advanced===true;
 if(isAdvanced&&!text(exercise.focus))return null;
 const mistake=text(String(exercise.mistake||"").split(" · ")[0]);
 const cues=[text(exercise.setup)&&"Bố trí: "+text(exercise.setup),text(String(exercise.instructions||"").split(" Điều chỉnh cấp độ:")[0]),mistake&&"Tránh: "+mistake].filter(Boolean);
 if(!cues.length)return null;
 return {id:typeof exercise.id==="string"?exercise.id:"",title:text(exercise.name),skill:exercise.skill,advanced:isAdvanced,
  ...(isAdvanced?{focus:exercise.focus}:{}),cues,assessment:{instruction:text(exercise.measure)}};
}
const api=Object.freeze({timeline,fromExercise,FRAMES,STEP_MS});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PickleUpLessonAnimationCore=api;
})(typeof window==="undefined"?globalThis:window);
