/* G5 spike — volley-serve check from pose landmarks only (plan G5, ADR-0006). NOT shipped in the app.
 *
 * Rule checked (as taught in the Academy, modules/academy-lesson-core.js): a volley serve is struck below the waist
 * with an upward arm motion. What pose CAN estimate: the hitting wrist's path, speed and height against a waist
 * line between hips and shoulders. What it CANNOT: the ball (so the contact moment is a proxy: the fastest wrist
 * frame), the paddle head (the "paddle head below the wrist" part of the rule), and whether it was a drop serve
 * (exempt from these conditions). Every output says so; nothing here may be presented as a legality ruling.
 *
 * frames: [{t: seconds, landmarks: 33 × {x,y,visibility}}] sampled densely (≥ 24 fps), image coordinates (y down). */
"use strict";
const L={lShoulder:11,rShoulder:12,lWrist:15,rWrist:16,lHip:23,rHip:24};
const DEFAULTS=Object.freeze({
 minFps:24,        // a serve swing passes contact in ~0.1 s; at 5 fps (ready-v1 sampling) it is invisible
 minValid:12,      // frames with torso and hitting wrist visible
 waistFraction:0.3,// waist (navel) line = hips + 30% of the way up to the shoulders; calibrate with labelled clips
 minSpeed:2.5,     // torso lengths per second at the fastest frame, below this there is no swing
 visibility:0.5
});
const VERSION="serve-spike-1";
const ok=(p,v)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility===undefined||p.visibility>=v);
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN};

function torso(lm,aspect,v){
 const need=[L.lShoulder,L.rShoulder,L.lHip,L.rHip];if(!need.every(i=>ok(lm[i],v)))return null;
 const sh={x:(lm[L.lShoulder].x+lm[L.rShoulder].x)/2*aspect,y:(lm[L.lShoulder].y+lm[L.rShoulder].y)/2};
 const hip={x:(lm[L.lHip].x+lm[L.rHip].x)/2*aspect,y:(lm[L.lHip].y+lm[L.rHip].y)/2};
 const len=Math.hypot(sh.x-hip.x,sh.y-hip.y);return len>1e-4?{sh,hip,len}:null;
}

/** Spike analysis. Returns status ok|insufficient, the measurements and up to two findings, plus the caveats. */
function analyzeServe(frames,size,opts={}){
 const o={...DEFAULTS,...opts},aspect=size&&size.width>0&&size.height>0?size.width/size.height:1;
 const list=(Array.isArray(frames)?frames:[]).filter(f=>f&&Number.isFinite(f.t)&&Array.isArray(f.landmarks)).sort((a,b)=>a.t-b.t);
 const caveats=["Không thấy bóng: thời điểm chạm là ước lượng (lúc cổ tay nhanh nhất).","Không thấy vợt: chưa kiểm được điều kiện đầu vợt không cao hơn cổ tay.","Cú thả bóng (drop serve) không áp dụng các điều kiện này.","Gợi ý tham khảo, chưa được HLV kiểm chứng; không phải phán quyết trọng tài."];
 const base={version:VERSION,caveats};
 const dts=list.slice(1).map((f,i)=>f.t-list[i].t).filter(d=>d>0);
 const fps=dts.length?1/median(dts):0;
 if(fps<o.minFps)return {...base,status:"insufficient",reason:"low_fps",fps:Math.round(fps)};
 // Hitting arm: the wrist that travels further.
 const path=i=>{let d=0,prev=null;for(const f of list){const p=f.landmarks[i];if(!ok(p,o.visibility)){prev=null;continue}const q={x:p.x*aspect,y:p.y};if(prev)d+=Math.hypot(q.x-prev.x,q.y-prev.y);prev=q}return d};
 const wristIdx=path(L.rWrist)>=path(L.lWrist)?L.rWrist:L.lWrist;
 const pts=[];
 for(const f of list){const t=torso(f.landmarks,aspect,o.visibility),w=f.landmarks[wristIdx];if(t&&ok(w,o.visibility))pts.push({t:f.t,x:w.x*aspect,y:w.y,torso:t})}
 if(pts.length<o.minValid)return {...base,status:"insufficient",reason:"body_hidden",fps:Math.round(fps),valid:pts.length};
 const unit=median(pts.map(p=>p.torso.len));
 // Central-difference velocity in torso lengths per second (y down: negative vy means moving up).
 const vel=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dt=b.t-a.t;return dt>0?{vx:(b.x-a.x)/dt/unit,vy:(b.y-a.y)/dt/unit}:{vx:0,vy:0}});
 let c=0;vel.forEach((v,i)=>{if(Math.hypot(v.vx,v.vy)>Math.hypot(vel[c].vx,vel[c].vy))c=i});
 const speed=Math.hypot(vel[c].vx,vel[c].vy);
 if(speed<o.minSpeed)return {...base,status:"insufficient",reason:"no_swing",fps:Math.round(fps),valid:pts.length,speed:Math.round(speed*10)/10};
 const at=pts[c],waistY=at.torso.hip.y+o.waistFraction*(at.torso.sh.y-at.torso.hip.y);
 const margin=(at.y-waistY)/unit;          // > 0: wrist below the waist line, in torso lengths
 const upward=-vel[c].vy/speed;            // 1 straight up, 0 sideways, < 0 moving down
 // Came from below: the lowest wrist point in the 0.4 s before contact is lower than at contact.
 const before=pts.filter(p=>p.t<at.t&&p.t>=at.t-0.4);
 const rise=before.length?(Math.max(...before.map(p=>p.y))-at.y)/unit:0;
 const findings=[];
 if(margin<=0)findings.push({id:"serve_contact_high",title:"Điểm chạm có thể cao hơn thắt lưng",detail:"Lúc tay nhanh nhất, cổ tay ở trên đường thắt lưng ước lượng. Cú giao volley phải chạm bóng dưới thắt lưng."});
 if(upward<0.2||rise<=0)findings.push({id:"serve_not_upward",title:"Tay chưa vung từ dưới lên",detail:"Quanh lúc chạm, cổ tay không đi lên rõ rệt. Cú giao volley cần đưa tay theo đường từ dưới lên."});
 return {...base,status:"ok",fps:Math.round(fps),valid:pts.length,hand:wristIdx===L.rWrist?"right":"left",
  contactTime:Math.round(at.t*1000)/1000,speed:Math.round(speed*10)/10,belowWaist:Math.round(margin*100)/100,
  upward:Math.round(upward*100)/100,rise:Math.round(rise*100)/100,findings:findings.slice(0,2)};
}

module.exports={analyzeServe,DEFAULTS,VERSION,LANDMARKS:L};
