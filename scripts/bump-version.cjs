#!/usr/bin/env node
/* Release version bump for PickleUp (AGENTS [PWA-01], [PWA-03], ADR-0008, LL-001).
 *
 *   node scripts/bump-version.cjs patch --summary "…"        fix, small improvement, internal or flagged work
 *   node scripts/bump-version.cjs minor --summary "…"        a feature users can see (also writes release notes)
 *   node scripts/bump-version.cjs --to 6.0.0 --summary "…"   deliberate MAJOR milestone only
 *   node scripts/bump-version.cjs --check                    verify every version location agrees
 *   add --dry-run to print the plan without writing; --base <ref> (default origin/main) for the runtime-change check.
 *
 * Edits one explicit list of files, never a repo-wide search and replace. Refuses to bump when no file the browser
 * runs changed against the base: docs/test/CI changes do not bump (ADR-0008). */
"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");

const SEMVER=/^(\d+)\.(\d+)\.(\d+)$/;
const dashed=v=>v.split(".").join("-");
const cacheName=v=>"pickleup-shell-v"+dashed(v)+"-stable";
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const allOf=(text,a,b)=>text.split(a).join(b);

function nextVersion(current,kind,to){
 const m=SEMVER.exec(current);if(!m)throw new Error("current version is not X.Y.Z: "+current);
 const [maj,min,pat]=m.slice(1).map(Number);
 if(to!==undefined){
  const t=SEMVER.exec(to);if(!t)throw new Error("--to must be X.Y.Z");
  if(Number(t[1])===maj)throw new Error("--to is only for a deliberate MAJOR milestone; use patch or minor");
  if(Number(t[1])!==maj+1||t[2]!=="0"||t[3]!=="0")throw new Error("--to must be the next major, "+(maj+1)+".0.0");
  return to;
 }
 if(kind==="patch")return maj+"."+min+"."+(pat+1);
 if(kind==="minor")return maj+"."+(min+1)+".0";
 throw new Error("choose patch or minor (see ADR-0008); MAJOR needs --to");
}

/* Files the browser receives: what scripts/build-cloudflare.cjs packages. */
function isRuntimePath(p){
 const f=p.replace(/\\/g,"/");
 if(/^(modules|pages|icons|vendor|cms)\//.test(f))return true;
 if(f.includes("/"))return false;
 return /\.(js|css)$/.test(f)||["index.html","manifest.webmanifest","_redirects"].includes(f);
}
// Version files rewritten by the bump itself do not count as a change that needs one.
const VERSION_ONLY=new Set(["index.html","sw.js"]);

const ddmmyyyy=d=>String(d.getUTCDate()).padStart(2,"0")+"/"+String(d.getUTCMonth()+1).padStart(2,"0")+"/"+d.getUTCFullYear();

/** Returns [{file, before, after}] for a bump from `from` to `to`. Pure: `read(file)` supplies current text. */
function plan(read,from,to,{summary,date=new Date(),kind}={}){
 if(typeof summary!=="string"||summary.trim().length<10)throw new Error("--summary is required (at least 10 characters): what changed and why");
 const out=[],edit=(file,fn)=>{const before=read(file),after=fn(before);if(after===before)throw new Error(file+": nothing to change for "+from+" -> "+to);out.push({file,before,after})};
 const swap=t=>allOf(allOf(t,from,to),dashed(from),dashed(to));
 edit("package.json",t=>{const j=JSON.parse(t);if(j.version!==from)throw new Error("package.json is "+j.version);return t.replace('"version": "'+from+'"','"version": "'+to+'"')});
 edit("package-lock.json",t=>{
  let n=0;const after=t.replace(new RegExp('"version": "'+escapeRe(from)+'"',"g"),m=>++n<=2?'"version": "'+to+'"':m);
  const j=JSON.parse(after);if(j.version!==to||j.packages?.[""]?.version!==to)throw new Error("package-lock.json root versions not updated");
  return after;
 });
 edit("index.html",t=>{if(!t.includes('PICKLEUP_BUILD="'+from+'"'))throw new Error("index.html PICKLEUP_BUILD is not "+from);return allOf(t,"?v="+from,"?v="+to).replace('PICKLEUP_BUILD="'+from+'"','PICKLEUP_BUILD="'+to+'"')});
 edit("cms/index.html",t=>{if(!t.includes('PICKLEUP_BUILD="'+from+'"'))throw new Error("cms/index.html PICKLEUP_BUILD is not "+from);return t.replace('PICKLEUP_BUILD="'+from+'"','PICKLEUP_BUILD="'+to+'"')});
 edit("sw.js",t=>allOf(allOf(t,"?v="+from,"?v="+to),cacheName(from),cacheName(to)));
 for(const f of ["tests/cache-maintenance-host.test.js","tests/page-fragments.spec.cjs","tests/page-performance.spec.cjs","tests/staging-account.spec.cjs"])edit(f,swap);
 edit("tests/stable-pwa-cache.test.js",t=>allOf(swap(t),escapeRe(from),escapeRe(to)));
 edit("tests/v38-pwa-upgrade.spec.cjs",t=>upgradeTest(swap(t),from));
 const notes="docs/releases/RELEASE_V"+to+".md",minor=kind==="minor"||kind==="major";
 edit("CHANGELOG.md",t=>{
  const head="## Các bản phát hành (V5.15 trở đi)\n\n";
  if(!t.includes(head))throw new Error("CHANGELOG.md: release section heading not found");
  if(t.includes("**V"+to+" —"))throw new Error("CHANGELOG.md already has V"+to);
  const link=minor?" [Release notes]("+notes+").":"";
  return t.replace(head,head+"**V"+to+" — "+ddmmyyyy(date)+" (đang PR):** "+summary.trim()+link+"\n\n");
 });
 edit("README.md",t=>{
  const re=/\*\*Phiên bản hiện hành: V[0-9.]+\*\* \([^)]*\)\)?/;
  if(!re.test(t))throw new Error("README.md: current-version line not found");
  return t.replace(re,"**Phiên bản hiện hành: V"+to+"** ("+ddmmyyyy(date)+", "+(minor?"[release notes]("+notes+")":"[CHANGELOG](CHANGELOG.md)")+")");
 });
 if(minor){
  if(read(notes,true)!==null)throw new Error(notes+" already exists");
  out.push({file:notes,before:null,after:"# PickleUp V"+to+" — "+summary.trim()+"\n\n## Vì sao\n\n## Mới\n\n## Kiểm thử\n\n## Phiên bản\nApp, assets và PWA `"+to+"` (`"+cacheName(to)+"`). Test nâng cấp xóa cache "+from+".\n"});
 }
 return out;
}

/* The PWA upgrade test seeds every older shell cache and expects the new worker to delete them all. Add `from`. */
function upgradeTest(t,from){
 const old=cacheName(from),id="v"+from.split(".").join("");
 const seeds=[...t.matchAll(/^ {2}const v\d+=await caches\.open\("pickleup-shell-v[0-9-]+-stable"\);.*$/gm)];
 if(!seeds.length)throw new Error("v38-pwa-upgrade: seed lines not found");
 if(t.includes('caches.open("'+old+'")'))throw new Error("v38-pwa-upgrade already seeds "+old);
 const last=seeds[seeds.length-1];
 t=t.slice(0,last.index+last[0].length)+"\n  const "+id+"=await caches.open(\""+old+"\");await "+id+".put(\"./"+id+"-probe\",new Response(\"previous release "+from+"\"));"+t.slice(last.index+last[0].length);
 const every=/"(pickleup-shell-v[0-9-]+-stable)"\]\.every\(/;
 if(!every.test(t))throw new Error("v38-pwa-upgrade: removal list not found");
 t=t.replace(every,(m,last)=>'"'+last+'","'+old+'"].every(');
 const nots=[...t.matchAll(/^ expect\(result\.keys\)\.not\.toContain\("pickleup-shell-v[0-9-]+-stable"\);$/gm)];
 if(!nots.length)throw new Error("v38-pwa-upgrade: not.toContain lines not found");
 const n=nots[nots.length-1];
 return t.slice(0,n.index+n[0].length)+"\n expect(result.keys).not.toContain(\""+old+"\");"+t.slice(n.index+n[0].length);
}

/** Problems with the current tree, [] when every version location agrees with package.json. */
function check(read){
 const problems=[],v=JSON.parse(read("package.json")).version,lock=JSON.parse(read("package-lock.json"));
 if(!SEMVER.test(v))problems.push("package.json version is not X.Y.Z");
 if(lock.version!==v||lock.packages?.[""]?.version!==v)problems.push("package-lock.json root version differs");
 const index=read("index.html"),sw=read("sw.js");
 if(!index.includes('PICKLEUP_BUILD="'+v+'"'))problems.push("index.html PICKLEUP_BUILD differs");
 // /cms/ talks to the app service worker (cache-maintenance lease) and must name the same build (V5.46.2).
 if(!read("cms/index.html").includes('PICKLEUP_BUILD="'+v+'"'))problems.push("cms/index.html PICKLEUP_BUILD differs");
 for(const [name,text] of [["index.html",index],["sw.js",sw]])for(const m of text.matchAll(/\?v=([0-9.]+)/g))if(m[1]!==v){problems.push(name+" has ?v="+m[1]);break}
 if(!sw.includes('const CACHE="'+cacheName(v)+'"'))problems.push("sw.js CACHE is not "+cacheName(v));
 for(const f of ["tests/cache-maintenance-host.test.js","tests/stable-pwa-cache.test.js","tests/v38-pwa-upgrade.spec.cjs"])if(!read(f).includes(cacheName(v)))problems.push(f+" does not use "+cacheName(v));
 if(!read("README.md").includes("**Phiên bản hiện hành: V"+v+"**"))problems.push("README.md current version is not V"+v);
 if(!read("CHANGELOG.md").includes("**V"+v+" —"))problems.push("CHANGELOG.md has no entry for V"+v);
 return problems;
}

function changedFiles(root,base){
 return execFileSync("git",["diff","--name-only",base+"...HEAD"],{cwd:root,encoding:"utf8"}).split("\n")
  .concat(execFileSync("git",["status","--porcelain"],{cwd:root,encoding:"utf8"}).split("\n").map(l=>l.slice(3)))
  .map(s=>s.trim()).filter(Boolean);
}

function parseArgs(argv){
 const o={dry:false,check:false,base:"origin/main"};
 for(let i=0;i<argv.length;i++){
  const a=argv[i];
  if(a==="patch"||a==="minor")o.kind=a;
  else if(a==="--dry-run")o.dry=true;
  else if(a==="--check")o.check=true;
  else if(a==="--to")o.to=argv[++i];
  else if(a==="--summary")o.summary=argv[++i];
  else if(a==="--base")o.base=argv[++i];
  else throw new Error("unknown argument: "+a);
 }
 if(o.to!==undefined){if(o.kind)throw new Error("use either patch/minor or --to");o.kind="major"}
 return o;
}

function main(argv,root=path.resolve(__dirname,".."),log=console.log){
 const read=(f,optional)=>{try{return fs.readFileSync(path.join(root,f),"utf8")}catch(e){if(optional)return null;throw e}};
 const o=parseArgs(argv);
 if(o.check){const p=check(read);if(p.length)throw new Error("version check failed:\n - "+p.join("\n - "));log("version check ok: "+JSON.parse(read("package.json")).version);return 0}
 const before=check(read).filter(p=>!/CHANGELOG/.test(p));
 if(before.length)throw new Error("fix the current version first (node scripts/bump-version.cjs --check):\n - "+before.join("\n - "));
 const runtime=changedFiles(root,o.base).filter(f=>isRuntimePath(f)&&!VERSION_ONLY.has(f));
 if(!runtime.length)throw new Error("no browser-delivered file changed against "+o.base+": docs/test/CI changes do not bump (ADR-0008)");
 const from=JSON.parse(read("package.json")).version,to=nextVersion(from,o.kind,o.to);
 const edits=plan(read,from,to,{summary:o.summary,kind:o.kind});
 log((o.dry?"would bump ":"bump ")+from+" -> "+to+" ("+o.kind+"), runtime changes: "+runtime.slice(0,5).join(", ")+(runtime.length>5?", …":""));
 for(const e of edits)log("  "+(e.before===null?"create ":"edit   ")+e.file);
 if(o.dry)return 0;
 for(const e of edits){fs.mkdirSync(path.dirname(path.join(root,e.file)),{recursive:true});fs.writeFileSync(path.join(root,e.file),e.after)}
 const after=check(read);if(after.length)throw new Error("post-bump check failed:\n - "+after.join("\n - "));
 log(o.kind==="patch"?"PATCH: CHANGELOG entry only (no release notes file).":"Fill in docs/releases/RELEASE_V"+to+".md before opening the PR.");
 log("Update the ROADMAP status line by hand, then run npm run test:unit.");
 return 0;
}

module.exports={nextVersion,isRuntimePath,plan,upgradeTest,check,parseArgs,main,cacheName};
if(require.main===module){try{process.exitCode=main(process.argv.slice(2))}catch(e){console.error("bump-version: "+e.message);process.exitCode=1}}
