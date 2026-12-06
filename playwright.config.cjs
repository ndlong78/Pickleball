const {defineConfig,devices}=require("@playwright/test");
module.exports=defineConfig({
 testDir:"./tests",
 testMatch:["a11y.spec.cjs","cms-access.spec.cjs","lesson-animation.spec.cjs","court-animation.spec.cjs","video-reimport.spec.cjs","account-import.spec.cjs","app-info.spec.cjs","offline-session.spec.cjs","video-analysis.spec.cjs","account-purge.spec.cjs","cache-purge.spec.cjs","backup-v1.spec.cjs","auth-origin.spec.cjs","account-delete.spec.cjs","staging-account.spec.cjs","account-rescue.spec.cjs","court-checkpoint.spec.cjs","academy-device.spec.cjs","academy-selection.spec.cjs","training-account.spec.cjs","plan-account.spec.cjs","plan-controller.spec.cjs","assessment-match-account.spec.cjs","academy-account.spec.cjs","activity-controller.spec.cjs","activity-sync.spec.cjs","sync-ui.spec.cjs","restore-queue.spec.cjs","sync-sender.spec.cjs","canonical-pull.spec.cjs","import-pilot.spec.cjs","rescue.spec.cjs","data-repository.spec.cjs","auth.spec.cjs","responsive.spec.cjs","tactical-responsive.spec.cjs","evaluation-responsive.spec.cjs","page-routing.spec.cjs","page-performance.spec.cjs","page-fragments.spec.cjs","v38-benchmark.spec.cjs","v38-pwa-upgrade.spec.cjs","v40-academy.spec.cjs","v41-steps.spec.cjs","academy-lesson.spec.cjs","content-cms.spec.cjs","lesson-domain.spec.cjs","advanced-levels.spec.cjs","v42-focus.spec.cjs","v42-timer.spec.cjs","v43-recommend.spec.cjs","v44-trends.spec.cjs","v45-insights.spec.cjs","v46-weekly-goals.spec.cjs","v47-weekly-plan.spec.cjs","v48-checkins.spec.cjs","v49-plan-reality.spec.cjs","v50-journey.spec.cjs"],
 timeout:30000,
 retries:process.env.CI?1:0,
 failOnFlakyTests:!!process.env.CI,
 reporter:process.env.CI?[["list"],["html",{open:"never"}]]:"list",
 use:{baseURL:"http://127.0.0.1:4173",trace:"retain-on-failure",screenshot:"only-on-failure"},
 projects:[
  {name:"Chromium responsive",use:{...devices["Desktop Chrome"],browserName:"chromium"}},
  {name:"WebKit responsive",use:{...devices["Desktop Safari"],browserName:"webkit"}}
 ],
 webServer:{command:"node scripts/build-cloudflare.cjs && python3 scripts/serve_test.py --guest-auth --directory dist",url:"http://127.0.0.1:4173/",reuseExistingServer:false,timeout:30000}
});
