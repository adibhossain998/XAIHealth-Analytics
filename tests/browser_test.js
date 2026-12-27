"use strict";
// Genuine local Chromium graphical runtime; native Windows launcher not executed.
const {chromium}=require("playwright"),path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY||"/usr/bin/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const context=await browser.newContext({viewport:{width:1440,height:1020},acceptDownloads:true});
 const page=await context.newPage(),errors=[],external=[],screens=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
 const dir="validation/browser";fs.mkdirSync(dir,{recursive:true});
 async function screen(name){await page.screenshot({path:path.join(dir,name),fullPage:true,animations:"disabled"});screens.push(name);}
 async function nav(tab,heading){await page.locator('[data-tab="'+tab+'"]').click();await page.getByRole("heading",{name:heading,exact:true}).waitFor();}
 try{
  await context.setOffline(true);
  await page.goto("file://"+path.resolve("dist/XAIHealthAnalytics.html"));
  await page.getByRole("heading",{name:"Complete benchmark",exact:true}).waitFor({timeout:30000});
  assert(await page.getByRole("heading",{name:"Paired model comparison",exact:true}).isVisible());
  await screen("01_thyroid_overview.png");
  const dl1=page.waitForEvent("download");await page.locator("#export").click();const j=await dl1;await j.saveAs(path.join(dir,"thyroid_experiment.json"));
  const data=JSON.parse(fs.readFileSync(path.join(dir,"thyroid_experiment.json")));assert.equal(data.version,"1.0.3");assert.equal(data.paired_comparison.length,3);
  await nav("explain","Counterfactual scenario");assert(await page.getByText("Balanced minimax",{exact:true}).count()>0);
  await screen("02_counterfactual_comparison.png");
  const dl2=page.waitForEvent("download");await page.locator("#case-export").click();const j2=await dl2;await j2.saveAs(path.join(dir,"thyroid_case.json"));
  const ca=JSON.parse(fs.readFileSync(path.join(dir,"thyroid_case.json")));assert(ca.analysis.counterfactual_comparison.balanced);assert.equal(ca.version,"1.0.3");
  await nav("audit","Low-confidence flag audit");await screen("03_reliability_audit.png");
  await nav("benchmark","Research flag benchmark");await screen("04_research_benchmark.png");
  const dl3=page.waitForEvent("download");await page.locator("#research-export").click();const j3=await dl3;await j3.saveAs(path.join(dir,"benchmark_export.json"));
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,"benchmark_export.json"))).paired_model_records,60);
  await nav("methods","Research foundation");
  await page.locator('[data-task="oncology"]').click();await page.getByRole("heading",{name:"Oncology outcome modeling",exact:true}).waitFor();await page.getByRole("heading",{name:"Complete benchmark",exact:true}).waitFor();
  await screen("05_oncology_overview.png");
  await page.locator("#model").selectOption("et");await page.locator("#seed").fill("101");await page.locator("#cohort").selectOption("600");await page.locator("#run").click();await page.locator("#live-status").getByText("Seed 101",{exact:false}).waitFor();
  await page.getByRole("heading",{name:"Complete benchmark",exact:true}).waitFor();
  const dl4=page.waitForEvent("download");await page.locator("#export-csv").click();const j4=await dl4;await j4.saveAs(path.join(dir,"oncology_experiment.csv"));
  assert(fs.readFileSync(path.join(dir,"oncology_experiment.csv"),"utf8").includes("1.0.3,oncology,101,600,"));
  assert.equal(errors.length,0);assert.equal(external.length,0);
  const report={status:"PASS",browser:await browser.version(),platform:process.platform,headless:true,network:"offline context; no HTTP/S requests observed",viewport:"1440 x 1020",screens,downloads:["thyroid_experiment.json","thyroid_case.json","benchmark_export.json","oncology_experiment.csv"],checks:"both modules, five tabs, three-way case output, paired model comparison, flag audit, changed seed/model/cohort, actual JSON/CSV downloads, no JavaScript errors",windows:"Not executed"};
  fs.writeFileSync(path.join(dir,"browser_result.json"),JSON.stringify(report,null,2)+"\n");console.log(report);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
