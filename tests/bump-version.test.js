const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{execFileSync}=require("node:child_process");
const bump=require("../scripts/bump-version.cjs");
const root=path.resolve(__dirname,"..");
const readReal=(f,optional)=>{try{return fs.readFileSync(path.join(root,f),"utf8")}catch(e){if(optional)return null;throw e}};
const current=JSON.parse(readReal("package.json")).version;
const FILES=["package.json","package-lock.json","index.html","cms/index.html","sw.js","README.md","CHANGELOG.md","tests/cache-maintenance-host.test.js","tests/page-fragments.spec.cjs","tests/page-performance.spec.cjs","tests/staging-account.spec.cjs","tests/stable-pwa-cache.test.js","tests/v38-pwa-upgrade.spec.cjs"];
function applied(edits){
 const map=new Map(edits.map(e=>[e.file,e.after]));
 return (f,optional)=>map.has(f)?map.get(f):readReal(f,optional);
}

test("the repository's version locations agree today (guards LL-001 on every PR)",()=>{
 assert.deepEqual(bump.check(readReal),[]);
});

test("next version follows ADR-0008: patch and minor by name, major only through --to",()=>{
 assert.equal(bump.nextVersion("5.39.0","patch"),"5.39.1");
 assert.equal(bump.nextVersion("5.39.4","minor"),"5.40.0");
 assert.equal(bump.nextVersion("5.39.4",undefined,"6.0.0"),"6.0.0");
 assert.throws(()=>bump.nextVersion("5.39.0","major"),/patch or minor/);
 assert.throws(()=>bump.nextVersion("5.39.0",undefined,"5.41.0"),/MAJOR/);
 assert.throws(()=>bump.nextVersion("5.39.0",undefined,"7.0.0"),/6\.0\.0/);
 assert.throws(()=>bump.nextVersion("5.39.0-beta","patch"),/X\.Y\.Z/);
 assert.throws(()=>bump.parseArgs(["patch","--to","6.0.0"]),/either/);
});

test("runtime paths are what the Cloudflare build ships; docs, tests and CI are not",()=>{
 for(const p of ["modules/app-info-ui.js","pages/video.html","index.html","sw.js","responsive.css","curriculum.js","vendor/supabase.js","icons/icon.svg","cms/index.html"])assert.equal(bump.isRuntimePath(p),true,p);
 for(const p of ["README.md","docs/PLAN.md","tests/x.test.js","scripts/bump-version.cjs",".github/workflows/x.yml","supabase/migrations/1.sql","package.json"])assert.equal(bump.isRuntimePath(p),false,p);
});

test("a patch rewrites every version location, keeps them consistent and writes no release-notes file",()=>{
 const to=bump.nextVersion(current,"patch");
 const edits=bump.plan(readReal,current,to,{summary:"Sửa lỗi thử nghiệm cho bump-version",kind:"patch",date:new Date(Date.UTC(2026,10,30))});
 assert.deepEqual(edits.map(e=>e.file).sort(),[...FILES].sort());
 const read=applied(edits);
 assert.deepEqual(bump.check(read),[]);
 assert.equal(JSON.parse(read("package.json")).version,to);
 assert.ok(read("CHANGELOG.md").includes("**V"+to+" — 30/11/2026 (đang PR):** Sửa lỗi thử nghiệm cho bump-version\n"));
 assert.match(read("README.md"),new RegExp("\\*\\*Phiên bản hiện hành: V"+to.replaceAll(".","\\.")+"\\*\\* \\(30/11/2026, \\[CHANGELOG\\]\\(CHANGELOG\\.md\\)\\)"));
 // The old version survives only where it must: as the previous cache the upgrade test expects to be deleted.
 for(const f of ["index.html","cms/index.html","sw.js","tests/stable-pwa-cache.test.js","tests/page-performance.spec.cjs"])assert.equal(read(f).includes(current),false,f);
 const upgrade=read("tests/v38-pwa-upgrade.spec.cjs"),old=bump.cacheName(current);
 assert.ok(upgrade.includes('caches.open("'+old+'")'),"seeds the previous cache");
 assert.ok(upgrade.includes('"'+old+'"].every('),"lists it among caches to delete");
 assert.ok(upgrade.includes('expect(result.keys).not.toContain("'+old+'");'));
 assert.ok(upgrade.includes('expect(result.keys).toContain("'+bump.cacheName(to)+'");'));
 // Only the root entries of package-lock change, never dependency versions.
 const before=JSON.parse(readReal("package-lock.json")),after=JSON.parse(read("package-lock.json"));
 delete before.version;delete after.version;delete before.packages[""].version;delete after.packages[""].version;
 assert.deepEqual(after,before);
});

test("a minor also creates release notes and points README at them",()=>{
 const to=bump.nextVersion(current,"minor");
 const edits=bump.plan(readReal,current,to,{summary:"Tính năng người dùng thấy để thử",kind:"minor"});
 const notes=edits.find(e=>e.file==="docs/releases/RELEASE_V"+to+".md");
 assert.ok(notes&&notes.before===null);
 assert.match(notes.after,/^# PickleUp V\d+\.\d+\.0 — Tính năng người dùng thấy để thử\n/);
 const read=applied(edits);
 assert.ok(read("README.md").includes("[release notes](docs/releases/RELEASE_V"+to+".md)"));
 assert.ok(read("CHANGELOG.md").includes("[Release notes](docs/releases/RELEASE_V"+to+".md)."));
 assert.deepEqual(bump.check(read),[]);
});

test("refuses a missing summary and a second bump to the same version",()=>{
 const to=bump.nextVersion(current,"patch");
 assert.throws(()=>bump.plan(readReal,current,to,{kind:"patch"}),/--summary/);
 const read=applied(bump.plan(readReal,current,to,{summary:"Lần bump đầu tiên để thử",kind:"patch"}));
 assert.throws(()=>bump.plan(read,current,to,{summary:"Lần bump thứ hai để thử",kind:"patch"}),/package\.json is/);
 assert.throws(()=>bump.upgradeTest(read("tests/v38-pwa-upgrade.spec.cjs"),current),/already seeds/);
});

test("CLI in a scratch git repo: docs-only changes are refused, a runtime change bumps and passes --check",()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"bump-"));
 try{
  for(const f of FILES){fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});fs.copyFileSync(path.join(root,f),path.join(dir,f))}
  fs.mkdirSync(path.join(dir,"modules"));fs.writeFileSync(path.join(dir,"modules/x.js"),"1\n");
  const git=(...a)=>execFileSync("git",a,{cwd:dir,encoding:"utf8",stdio:["ignore","pipe","pipe"]});
  git("init","-q");git("-c","user.email=t@example.invalid","-c","user.name=t","add","-A");git("-c","user.email=t@example.invalid","-c","user.name=t","commit","-qm","base");git("tag","base");
  const run=args=>{const lines=[];bump.main(args,dir,l=>lines.push(l));return lines.join("\n")};
  assert.match(run(["--check"]),/version check ok/);
  fs.writeFileSync(path.join(dir,"README.md"),fs.readFileSync(path.join(dir,"README.md"),"utf8")+"\nghi chú\n");
  assert.throws(()=>run(["patch","--summary","Chỉ đổi tài liệu thì không bump","--base","base"]),/ADR-0008/);
  fs.writeFileSync(path.join(dir,"modules/x.js"),"2\n");
  const dry=run(["patch","--summary","Sửa module x trong repo thử","--base","base","--dry-run"]);
  assert.match(dry,/would bump .* \(patch\), runtime changes: modules\/x\.js/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,"package.json"),"utf8")).version,current,"dry run writes nothing");
  assert.match(run(["patch","--summary","Sửa module x trong repo thử","--base","base"]),/PATCH: CHANGELOG entry only/);
  assert.match(run(["--check"]),new RegExp("version check ok: "+bump.nextVersion(current,"patch").replaceAll(".","\\.")));
  assert.equal(fs.existsSync(path.join(dir,"docs/releases")),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
