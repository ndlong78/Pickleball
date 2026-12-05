const test=require("node:test"),assert=require("node:assert/strict");
const cap=require("../scripts/db-capacity.cjs");
const fs=require("node:fs"),path=require("node:path");
const sample="db_size_mb|120.5|500\nauth_users|42|\nmau_30d|36000|50000\nsync_changes_rows|9000|\nvideo_max_per_user|1900|2000\nvideo_users_over_80pct|1|\ntable_mb:pickleup_private.sync_changes|80.25|\nnot a row\nbad metric!|3|\n";

test("parses psql -At output and ignores anything that is not a metric row",()=>{
 const rows=cap.parse(sample);
 assert.deepEqual(rows.map(r=>r.metric),["db_size_mb","auth_users","mau_30d","sync_changes_rows","video_max_per_user","video_users_over_80pct","table_mb:pickleup_private.sync_changes"]);
 assert.equal(rows[0].limit,500);assert.equal(rows[1].limit,null);
});

test("warns at 70% and errors at 90% of a plan limit; metrics without a limit are informational",()=>{
 const by=Object.fromEntries(cap.assess(cap.parse(sample)).map(i=>[i.metric,i.level]));
 assert.equal(by.db_size_mb,"ok");assert.equal(by.mau_30d,"warning");assert.equal(by.video_max_per_user,"error");assert.equal(by.auth_users,"info");
 const a=cap.annotations(cap.assess(cap.parse(sample)));
 assert.equal(a.length,2);assert.match(a[0],/^::warning::.*72%/);assert.match(a[1],/^::error::.*95%/);
});

test("the report is aggregates only and points to the dashboard for what SQL cannot see",()=>{
 const md=cap.report(cap.assess(cap.parse(sample)),new Date("2026-12-05T00:00:00Z"));
 assert.match(md,/Dung lượng DB \(MB\) \| 120.5 \| 500 \| ✅ 24%/);
 assert.match(md,/pickleup_private.sync_changes: 80.25/);
 assert.match(md,/egress 5 GB/);
 assert.doesNotMatch(md,/@|[0-9a-f]{8}-[0-9a-f]{4}-/);
});

test("the SQL returns aggregates only: no email, user id or row content columns",()=>{
 const sql=fs.readFileSync(path.join(__dirname,"../scripts/db_capacity.sql"),"utf8").replace(/--.*$/gm,"");
 assert.doesNotMatch(sql,/\bemail\b|select\s+user_id|\bpayload\b|\brow_data\b/i);
 assert.match(sql,/group by user_id/);
 assert.doesNotMatch(sql,/\b(insert|update|delete|drop|alter|truncate|grant)\b/i,"read-only");
});

test("public mode (Actions logs are public) prints usage bands only, never counts or sizes",()=>{
 const items=cap.assess(cap.parse(sample)),md=cap.publicReport(items,new Date("2026-12-05T00:00:00Z"));
 assert.match(md,/Dung lượng DB \(MB\) \| ✅ < 70%/);
 assert.match(md,/MAU\) \| ⚠️ 70–90%/);
 assert.match(md,/quota 2000\) \| ❌ ≥ 90%/);
 assert.doesNotMatch(md,/120\.5|36000|1900|9000|80\.25|sync_changes:/);
 const a=cap.annotations(items,{publicMode:true});
 assert.equal(a.length,2);
 for(const line of a)assert.doesNotMatch(line,/36000|1900|50000\)|\/2000/);
});
