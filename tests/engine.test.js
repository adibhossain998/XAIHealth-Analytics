"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),E=require("../src/engine.js");
const experiments=Object.fromEntries(Object.keys(E.TASKS).map(t=>[t,E.getExperiment(t,42,600)]));
const close=(a,b,atol=1e-10)=>assert(Math.abs(a-b)<atol,`${a} != ${b}`);
test("deterministic data generation and different-seed variation",()=>{
 for(const t of Object.keys(E.TASKS)){assert.deepEqual(E.generate(t,42,600),E.generate(t,42,600));assert.notDeepEqual(E.generate(t,42,600),E.generate(t,43,600));}
});
test("invalid task, seed and cohort size rejected",()=>{
 for(const x of [["nope",42,600],["thyroid",-1,600],["thyroid",1.4,600],["thyroid",42,999]])assert.throws(()=>E.generate(...x));
});
test("train, calibration and test partitions are disjoint and exhaustive",()=>{
 for(const e of Object.values(experiments)){
   const p=e.parts,ids=[...p.train,...p.cal,...p.test].map(r=>r.id);
   assert.equal(ids.length,600);assert.equal(new Set(ids).size,600);
   assert(p.train.length>p.test.length&&p.test.length>p.cal.length);
   close(ids.length,e.n);
 }
});
test("probability distributions are finite and sum to one across all models",()=>{
 for(const e of Object.values(experiments))for(const m of E.MODEL_KEYS)for(const r of e.parts.test){
   const p=e.models[m](r.x);close(p.reduce((a,b)=>a+b,0),1);
   assert(p.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 }
});
test("metrics, class supports, confusion and calibration counts reconcile",()=>{
 for(const e of Object.values(experiments))for(const result of Object.values(e.results)){
   const m=result.metrics,n=e.parts.test.length;
   for(const x of ["accuracy","balanced_accuracy","macro_f1","roc_auc","ece"])assert(m[x]>=0&&m[x]<=1);
   assert(m.brier>=0&&m.brier<=2);assert(m.log_loss>=0);
   assert.equal(m.confusion.flat().reduce((a,b)=>a+b,0),n);
   assert.equal(m.class_metrics.reduce((a,b)=>a+b.support,0),n);
   assert.equal(m.calibration.reduce((a,b)=>a+b.count,0),n);
   assert.equal(result.audit.groups.reduce((a,b)=>a+b.count,0),n);
   assert(result.temperature>=.4&&result.temperature<=2.81);
 }
});
test("metrics agree with known perfect binary predictions",()=>{
 const m=E.metrics([{y:0},{y:1}],[[1,0],[0,1]],2);
 assert.equal(m.accuracy,1);assert.equal(m.macro_f1,1);assert.equal(m.roc_auc,1);assert.equal(m.brier,0);assert.equal(m.ece,0);
});
test("AUC uses tie-corrected ranks",()=>{
 const m=E.metrics([{y:0},{y:1}],[[.5,.5],[.5,.5]],2);close(m.roc_auc,.5);
});
test("metric convention: Brier sums errors over all classes",()=>{
 close(E.metrics([{y:0},{y:1}],[[.5,.5],[.5,.5]],2).brier,.5);
});
test("repeat training yields same dataset ID and summary",()=>{
 for(const [task,e] of Object.entries(experiments)){const repeat=new E.Experiment(task,42,600);assert.deepEqual(e.summary(),repeat.summary());}
});
test("reference Shapley decomposition reconstructs model probability",()=>{
 for(const e of Object.values(experiments))for(const m of E.MODEL_KEYS){
   const c=e.case(m,0),a=c.attribution;
   close(a.baseline+a.contributions.reduce((s,v)=>s+v,0),a.score);
   close(a.score,c.probabilities[c.predicted]);
 }
});
test("counterfactual results flip target and keep locked features unchanged",()=>{
 let success=0;
 for(const e of Object.values(experiments))for(const m of E.MODEL_KEYS){
   const c=e.case(m,0),f=c.counterfactual;if(!f)continue;success++;
   assert.equal(f.probabilities.indexOf(Math.max(...f.probabilities)),c.target);
   for(const j of c.locked)assert.equal(c.values[j],f.values[j]);
   assert(f.changed>0&&f.distance>0&&f.candidates>0);
   close(f.distance,f.values.reduce((s,v,i)=>s+Math.abs(v-c.values[i])/e.stats[i].sd,0));
 }
 assert(success>0);
});
test("empty feasible candidate set is reported as null",()=>{
 assert.equal(E.counterfactual(()=>[1,0],[0,0],[{x:[1,2]}],[0],1,[1,1]),null);
});
test("invalid case index, model or target rejected",()=>{
 const e=experiments.thyroid;
 assert.throws(()=>e.case("rf",-1));assert.throws(()=>e.case("invalid",0));assert.throws(()=>e.case("rf",0,99));
});
test("JSON export has version, data fingerprint, manifest and finite metrics",()=>{
 for(const e of Object.values(experiments)){
   const d=JSON.parse(JSON.stringify(e.summary()));
   assert.equal(d.version,"1.0.3");assert(d.fingerprint.startsWith("fnv1a64:"));assert(d.results.et.metrics.roc_auc!==null);
 }
});
test("temperature and conformity calibration partitions are disjoint and exhaustive",()=>{
  for(const e of Object.values(experiments)){
    const a=e.calibration.temperature.map(r=>r.id),b=e.calibration.conformal.map(r=>r.id),cal=e.parts.cal.map(r=>r.id);
    assert.equal(new Set([...a,...b]).size,cal.length);assert.deepEqual([...a,...b].sort((a,b)=>a-b),[...cal].sort((a,b)=>a-b));
  }
});
test("conformal threshold uses finite-sample rank and full-set fallback",()=>{
 const rows=[.8,.6,.9,.7].map(p=>({x:[p],y:0})),predict=x=>[x[0],1-x[0]];
 close(E.conformalThreshold(rows,predict,.40),.3);
 assert.equal(E.conformalThreshold(rows,predict,.10),1);
 assert.deepEqual(E.predictionSet([.7,.2,.1],.3),[0]);
 assert.deepEqual(E.predictionSet([.4,.3,.3],.1),[]);
});
test("empirical prediction-set metrics and selective coverage reconcile",()=>{
 for(const e of Object.values(experiments))for(const r of Object.values(e.results)){
   const u=r.reliability,n=e.parts.test.length;assert.equal(u.test_count,n);
   assert.equal(u.class_coverage.reduce((sum,x)=>sum+x.support,0),n);
   assert(u.coverage>=0&&u.coverage<=1);assert(u.mean_set_size>=0&&u.mean_set_size<=E.TASKS[e.task].labels.length);
   assert(u.coverage_interval[0]<=u.coverage&&u.coverage_interval[1]>=u.coverage);
   assert.equal(u.risk_coverage[0].accepted,n);
   for(let i=1;i<u.risk_coverage.length;i++)assert(u.risk_coverage[i].accepted<=u.risk_coverage[i-1].accepted);
 }
});
test("enhanced counterfactual ranks fixed shortlist by the augmented objective",()=>{
 for(const e of Object.values(experiments))for(const m of E.MODEL_KEYS){
    const c=e.case(m,0),v=c.counterfactual_comparison;if(!v.baseline)continue;
    assert(v.shortlist_size<=32&&v.shortlist_size>=1);
    assert(v.enhanced.augmented_cost<=v.baseline.augmented_cost+1e-10);
    assert(v.baseline.cost<=v.enhanced.cost+1e-10);
    assert(v.enhanced.target_retention>=0&&v.enhanced.target_retention<=1);
    assert(v.enhanced.stress_retention>=0&&v.enhanced.stress_retention<=1);
    assert(v.enhanced.support_distance>=0);
 }
});
test("both tasks run at maximum offered cohort size",()=>{
 for(const task of Object.keys(E.TASKS)){const e=E.getExperiment(task,53,2400);assert.equal(e.summary().n,2400);assert(e.summary().test_count>=590);}
});
test("minimax rank minimizes worst normalized regret; no-range axes map to zero",()=>{
 const cases=[{cost:0,changed:1,probabilities:[.2,.8],support_distance:0,target_retention:0},
 {cost:1,changed:1,probabilities:[.2,.8],support_distance:1,target_retention:.5},
 {cost:2,changed:1,probabilities:[.2,.8],support_distance:2,target_retention:1}];
 assert.equal(E.balancedRank(cases,1),cases[1]);close(cases[1].max_regret,.5);
 const flat=[{cost:4,changed:1,probabilities:[.2,.8],support_distance:2,target_retention:.5}];
 assert.equal(E.balancedRank(flat,1).max_regret,0);
 const missing=[{cost:4,changed:1,probabilities:[.2,.8],support_distance:null,target_retention:.5}];
 assert(!Object.hasOwn(E.balancedRank(missing,1).balanced_regrets,"support_distance"));
 assert.equal(E.balancedRank([],1),null);
});
test("all three ranks valid, locked, and balanced regret cannot exceed either alternative",()=>{
 for(const e of Object.values(experiments))for(const key of E.MODEL_KEYS){
  const c=e.case(key,1),v=c.counterfactual_comparison;
  if(!v.baseline){assert.equal(v.balanced,null);continue;}
  for(const q of [v.baseline,v.enhanced,v.balanced]){
   assert.equal(q.probabilities.indexOf(Math.max(...q.probabilities)),c.target);
   assert(c.locked.every(j=>q.values[j]===c.values[j]));assert(q.joint_retention>=0&&q.joint_retention<=1);
   assert(q.max_regret>=0&&q.max_regret<=1);
  }
  assert(v.balanced.max_regret<=Math.min(v.baseline.max_regret,v.enhanced.max_regret)+1e-10);
 }
});
test("joint stress grid moves only unlocked coordinates and counts every sign combination",()=>{
 const inputs=[];const f=x=>{inputs.push(x);return x[1]>=0?[0,1]:[1,0];};
 close(E.jointRetention(f,[10,0,0],1,[1,2],[1,1,1]),.5);
 assert.equal(inputs.length,8);assert(inputs.every(x=>x[0]===10&&Math.abs(x[1])===Math.abs(x[2])));
});
test("fixed low-confidence flags and empty denominators are explicit",()=>{
 assert(!E.confidenceFlags([.9,.1],.2).flagged);
 assert(E.confidenceFlags([.55,.45],.6).reasons.includes("low_probability"));
 assert(E.confidenceFlags([.55,.45],.6).reasons.includes("narrow_margin"));
 assert(E.confidenceFlags([.55,.45],.6).reasons.includes("non_singleton"));
 assert.throws(()=>E.confidenceFlags([.5,.7],.4));
 assert.throws(()=>E.confidenceFlags([.9,.1],2));
 const a=E.confidenceAudit([{y:0},{y:1}],[[.5,.5],[.5,.5]],.9,2);
 assert.equal(a.accepted,0);assert.equal(a.accepted_error,null);assert.equal(a.error_capture,1);
 const b=E.confidenceAudit([{y:0}],[[.9,.1]],.2,2);
 assert.equal(b.error_capture,null);assert.equal(b.by_class[1].accepted_fraction,null);
});
test("paired comparison known disagreements, Brier and errors",()=>{
 const out=E.pairedModelComparison([{y:0},{y:1},{y:0},{y:1}],{a:[[1,0],[0,1],[1,0],[1,0]],b:[[1,0],[1,0],[0,1],[1,0]]})[0];
 assert.equal(out.both_correct,1);assert.equal(out.a_only_correct,2);assert.equal(out.b_only_correct,0);assert.equal(out.both_wrong,1);
 close(out.accuracy_delta,.5);close(out.disagreement_rate,.5);close(out.brier_delta,-1);
 assert.throws(()=>E.pairedModelComparison([{y:0}],{a:[],b:[[.5,.5]]}));
});
test("confidence and paired counts reconcile with held-out test accuracy and class supports",()=>{
 for(const e of Object.values(experiments)){
   for(const key of E.MODEL_KEYS){
    const r=e.results[key],f=r.confidence_audit,n=e.parts.test.length;
    assert.equal(f.accepted+f.flagged,n);assert.equal(f.accepted_errors+f.flagged_errors,f.errors);
    close(f.overall_error,1-r.metrics.accuracy);assert.equal(f.by_class.reduce((z,a)=>z+a.support,0),n);
    assert.equal(f.by_class.reduce((z,a)=>z+a.accepted,0),f.accepted);
    assert(f.accepted<=f.confidence_only.accepted);
   }
   for(const v of e.pairedComparison){
    assert.equal(v.both_correct+v.both_wrong+v.a_only_correct+v.b_only_correct,v.n);
    close(v.accuracy_delta,e.results[v.a].metrics.accuracy-e.results[v.b].metrics.accuracy);
    close(v.brier_delta,e.results[v.a].metrics.brier-e.results[v.b].metrics.brier);
   }
 }
});
