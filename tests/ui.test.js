"use strict";
/* Functional checks of the offline JavaScript UI controller with mock DOM.
   Not a visual browser rendering test and not Windows runtime testing. */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),E=require("../src/engine.js");
test("offline controller traverses both modules, tabs, case and exports",async()=>{
 const nodes=new Map(),downloads=[],errors=[];
 const mockContext={scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},setLineDash(){},arc(){},fill(){}};
 function node(id){
   if(!nodes.has(id))nodes.set(id,{id,value:"",innerHTML:"",textContent:"",disabled:false,className:"",clientWidth:540,clientHeight:225,classList:{toggle(){}},getContext:()=>mockContext});
   return nodes.get(id);
 }
 node("seed").value="42";node("cohort").value="600";node("model").value="rf";
 const modules=["thyroid","oncology"].map(task=>({dataset:{task},classList:{toggle(){}}}));
 const tabs=["overview","explain","audit","benchmark","methods"].map(tab=>({dataset:{tab},classList:{toggle(){}}}));
 let latestBlob;
 const ctx=vm.createContext({
   XAIEngine:E,XAIResearchResults:JSON.parse(fs.readFileSync("validation/research_summary.json","utf8")),console:{log(){},error(...a){errors.push(a.join(" "));}},URLSearchParams,Blob,
   URL:{createObjectURL(blob){latestBlob=blob;return "blob:local-test";},revokeObjectURL(){}},
   setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,5)),requestAnimationFrame:f=>f(),window:{devicePixelRatio:1,addEventListener(){}},
   document:{getElementById:node,querySelectorAll:(s)=>s===".module"?modules:tabs,body:{appendChild(){}},
     createElement:()=>({click(){downloads.push({filename:this.download,blob:latestBlob});},remove(){}})}
 });
 vm.runInContext(fs.readFileSync("src/app.js","utf8"),ctx);
 const wait=async(f)=>{for(let i=0;i<250;i++){if(f())return;await new Promise(r=>setTimeout(r,10));}throw Error("Timed out");};
 await wait(()=>node("panel").innerHTML.includes("Complete benchmark"));
 assert(node("title").textContent.includes("Thyroid"));assert(node("panel").innerHTML.includes("Paired model comparison"));
 assert.equal(node("export").disabled,false);
 node("export").onclick();node("export-csv").onclick();
 assert(downloads[0].filename.endsWith(".json"));assert(JSON.parse(await downloads[0].blob.text()).version==="1.0.3");
 assert((await downloads[1].blob.text()).includes("macro_f1"));
 tabs[1].onclick();await wait(()=>node("case-results").innerHTML.includes("Counterfactual scenario"));
 assert(node("case-results").innerHTML.includes("Local feature attribution"));assert(node("case-results").innerHTML.includes("Support-and-stability"));assert(node("case-results").innerHTML.includes("Balanced minimax"));
 node("case-export").onclick();assert(JSON.parse(await downloads[2].blob.text()).analysis.attribution);
 tabs[2].onclick();assert(node("panel").innerHTML.includes("Reliability diagram"));assert(node("panel").innerHTML.includes("Prediction-set reliability"));assert(node("panel").innerHTML.includes("Low-confidence flag audit"));
 tabs[3].onclick();assert(node("panel").innerHTML.includes("Actual retrospective"));assert(node("panel").innerHTML.includes("Research flag benchmark"));assert(node("panel").innerHTML.includes("Paired classifier benchmark"));node("research-export").onclick();
 assert(JSON.parse(await downloads[3].blob.text()).model_runs===60);
 tabs[4].onclick();assert(node("panel").innerHTML.includes("Research foundation"));assert(node("panel").innerHTML.includes("Research resources"));assert(node("panel").innerHTML.includes("https://doi.org/10.1177/20552076261470185"));assert(!node("panel").innerHTML.includes("DHJ-26-0701"));assert(!node("panel").innerHTML.includes("Project documentation"));assert(!node("panel").innerHTML.includes("substantial AI assistance"));assert(!node("panel").innerHTML.includes("Evidence readiness"));assert(!node("panel").innerHTML.includes("Not established"));
 modules[1].onclick();await wait(()=>node("title").textContent.includes("Oncology")&&node("panel").innerHTML.includes("Complete benchmark"));
 node("model").value="lr";node("model").onchange();assert(node("panel").innerHTML.includes("Logistic regression"));
 node("seed").value="99";node("cohort").value="600";node("experiment-form").onsubmit({preventDefault(){}});
 await wait(()=>node("live-status").textContent.includes("Seed 99")&&node("panel").innerHTML.includes("Complete benchmark"));
 assert.equal(errors.length,0);
});
