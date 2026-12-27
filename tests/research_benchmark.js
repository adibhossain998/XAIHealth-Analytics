"use strict";
/* Actual public-data and synthetic paired-method evaluation. Research-only. */
const fs=require("node:fs"),crypto=require("node:crypto"),E=require("../src/engine.js");
const seeds=[101,202,303,404,505],keys=E.MODEL_KEYS,CORRIDOR=6;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sd=a=>a.length>1?Math.sqrt(a.reduce((s,v)=>s+(v-mean(a))**2,0)/(a.length-1)):null;
const csv=(path,rows)=>{const c=Object.keys(rows[0]);fs.writeFileSync(path,c.join(",")+"\n"+rows.map(r=>c.map(k=>r[k]??"").join(",")).join("\n")+"\n");};
const lines=path=>fs.readFileSync(path,"utf8").trim().split(/\r?\n/).filter(Boolean).map(s=>s.split(",").map(v=>v.trim()));
const hash=path=>crypto.createHash("sha256").update(fs.readFileSync(path)).digest("hex");
const thyroidPath="datasets/public/new-thyroid.data",cancerPath="datasets/public/breast-cancer.data";
const thy=lines(thyroidPath).map((row,i)=>({id:i+1,y:Number(row[0])-1,x:row.slice(1).map(Number)}));
const cancer=lines(cancerPath).map((row,i)=>({id:i+1,y:row[0]==="recurrence-events"?1:row[0]==="no-recurrence-events"?0:-1,x:row.slice(1,9)}));
if(thy.length!==215||cancer.length!==286||thy.some(r=>r.x.length!==5||r.y<0||r.y>2||!r.x.every(Number.isFinite))||cancer.some(r=>r.x.length!==8||r.y<0))throw Error("Unexpected public dataset schema");
function groupedPartition(rows,k,seed){
  const groups=new Map();
  for(const r of rows){const key=JSON.stringify(r.x);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const strata=Array.from({length:k},()=>[]);
  for(const [key,group] of groups){
    const counts=Array(k).fill(0);for(const r of group)counts[r.y]++;
    strata[counts.indexOf(Math.max(...counts))].push({key,group});
  }
  const rng=E.rng(seed+425),part={train:[],cal:[],test:[]},groupSets={train:new Set(),cal:new Set(),test:new Set()};
  for(const stratum of strata){
    rng.shuffle(stratum);const nt=Math.floor(stratum.length*.25),nc=Math.floor(stratum.length*.15);
    for(const [name,gs] of Object.entries({test:stratum.slice(0,nt),cal:stratum.slice(nt,nt+nc),train:stratum.slice(nt+nc)}))
      for(const g of gs){part[name].push(...g.group);groupSets[name].add(g.key);}
  }
  for(const name of Object.keys(part))rng.shuffle(part[name]);
  const keysAll=[...groupSets.train,...groupSets.cal,...groupSets.test];
  if(new Set(keysAll).size!==keysAll.length||Object.values(part).flat().length!==rows.length)throw Error("Group leakage or omitted rows");
  return {part,unique_groups:groups.size,duplicate_groups:[...groups.values()].filter(g=>g.length>1).length,largest_group:Math.max(...[...groups.values()].map(g=>g.length))};
}
function encodeCategorical(part){
  const d=part.train[0].x.length;
  const levels=Array.from({length:d},(_,j)=>[...new Set(part.train.map(r=>r.x[j]))].sort());
  const encode=r=>({...r,x:levels.flatMap((lv,j)=>[...lv.map(x=>x===r.x[j]?1:0),lv.includes(r.x[j])?0:1])});
  return {train:part.train.map(encode),cal:part.cal.map(encode),test:part.test.map(encode)};
}
const rows=[],cfrows=[],summary=[],cohorts=[],modelpairs=[];
function record(name,kind,seed,n,part,result,base,model,encodedFeatures){
  const m=result.metrics,rel=result.reliability,a=result.confidence_audit;
  rows.push({dataset:name,kind,seed,n,model,train:part.train.length,temperature:result.temperature_count??Math.floor(part.cal.length/2),conformal:rel.calibration_count,test:part.test.length,
    encoded_features:encodedFeatures,accuracy:m.accuracy,balanced_accuracy:m.balanced_accuracy,macro_f1:m.macro_f1,auc:m.roc_auc,brier:m.brier,ece:m.ece,
    majority_accuracy:base.accuracy,majority_macro_f1:base.macro_f1,majority_balanced_accuracy:base.balanced_accuracy,set_coverage:rel.coverage,mean_set_size:rel.mean_set_size,singleton_rate:rel.singleton_rate,empty_rate:rel.empty_rate,
    accepted:a.accepted,flagged:a.flagged,errors:a.errors,accepted_errors:a.accepted_errors,flagged_errors:a.flagged_errors,
    accepted_fraction:a.accepted_fraction,overall_error:a.overall_error,accepted_error:a.accepted_error,flagged_error:a.flagged_error,error_capture:a.error_capture,
    confidence_only_accepted:a.confidence_only.accepted,confidence_only_accepted_errors:a.confidence_only.accepted_errors,
    confidence_only_fraction:a.confidence_only.accepted_fraction,confidence_only_error:a.confidence_only.accepted_error,
    low_probability:a.reason_counts.low_probability,narrow_margin:a.reason_counts.narrow_margin,non_singleton:a.reason_counts.non_singleton,singleton_disagrees:a.reason_counts.singleton_disagrees});
}
function majority(part,k){
  const c=Array(k).fill(0);for(const r of part.train)c[r.y]++;
  const idx=c.indexOf(Math.max(...c));return E.metrics(part.test,part.test.map(()=>c.map((_,i)=>i===idx?1:0)),k);
}
function compare(name,kind,seed,model,predict,part,locked,stats){
  for(let ix=0;ix<Math.min(CORRIDOR,part.test.length);ix++){
    const r=part.test[ix],p=predict(r.x),pred=p.indexOf(Math.max(...p)),target=p.map((v,i)=>({v,i})).filter(t=>t.i!==pred).sort((a,b)=>b.v-a.v)[0].i;
    const c=E.compareCounterfactuals(predict,r.x,part.train,locked,target,stats.map(s=>s.sd));
    const a=c.baseline,b=c.enhanced,q=c.balanced;
    if(a&&b){
      for(const candidate of [a,b,q]){if(candidate.probabilities.indexOf(Math.max(...candidate.probabilities))!==target||locked.some(j=>candidate.values[j]!==r.x[j]))throw Error("Invalid counterfactual");}
    }
    cfrows.push({dataset:name,kind,seed,model,case_index:ix,feasible:a?1:0,valid_evaluations:c.valid_evaluations,shortlist:c.shortlist_size,
      baseline_distance:a?.distance??null,enhanced_distance:b?.distance??null,baseline_changes:a?.changed??null,enhanced_changes:b?.changed??null,
      baseline_support:a?.support_distance??null,enhanced_support:b?.support_distance??null,baseline_retention:a?.target_retention??null,enhanced_retention:b?.target_retention??null,baseline_stress:a?.stress_retention??null,enhanced_stress:b?.stress_retention??null,
      balanced_distance:q?.distance??null,balanced_changes:q?.changed??null,balanced_support:q?.support_distance??null,balanced_retention:q?.target_retention??null,balanced_stress:q?.stress_retention??null,
      baseline_joint:a?.joint_retention??null,enhanced_joint:b?.joint_retention??null,balanced_joint:q?.joint_retention??null,
      baseline_regret:a?.max_regret??null,enhanced_regret:b?.max_regret??null,balanced_regret:q?.max_regret??null});
  }
}
for(const seed of seeds){
  for(const task of ["thyroid","oncology"]){
    const e=E.getExperiment(task,seed,1200),d=e.summary(),part=e.parts,k=d.labels.length,base=majority(part,k);
    for(const model of keys){record(task,"synthetic",seed,e.n,part,d.results[model],base,model,5);compare(task,"synthetic",seed,model,e.models[model],part,d.features.map((f,i)=>f.locked?i:-1).filter(i=>i>=0),e.stats);}
    for(const p of d.paired_comparison)modelpairs.push({dataset:task,kind:"synthetic",seed,...p});
    cohorts.push({dataset:task,kind:"synthetic",seed,summary:d});
    console.log("synthetic",task,seed,"complete");
  }
  for(const spec of [{name:"uci_new_thyroid",rows:thy,k:3,categorical:false},{name:"uci_breast_recurrence",rows:cancer,k:2,categorical:true}]){
    const grouped=groupedPartition(spec.rows,spec.k,seed);
    const part=spec.categorical?encodeCategorical(grouped.part):grouped.part;
    const fitted=E.fitModels(part,spec.k,seed,false),base=majority(part,spec.k),stats=E.scaleStats(part.train);
    for(const model of keys){
      record(spec.name,"public retrospective",seed,spec.rows.length,part,fitted.results[model],base,model,part.train[0].x.length);
      if(!spec.categorical)compare(spec.name,"public retrospective",seed,model,fitted.models[model],part,[],stats);
    }
    for(const p of fitted.paired_comparison)modelpairs.push({dataset:spec.name,kind:"public retrospective",seed,...p});
    const counts=a=>Array.from({length:spec.k},(_,i)=>a.filter(r=>r.y===i).length);
    cohorts.push({dataset:spec.name,kind:"public retrospective",seed,n:spec.rows.length,unique_groups:grouped.unique_groups,duplicate_groups:grouped.duplicate_groups,largest_group:grouped.largest_group,
      train_count:part.train.length,temperature_count:fitted.calibration.temperature.length,conformal_count:fitted.calibration.conformal.length,test_count:part.test.length,
      class_support:{train:counts(part.train),temperature:counts(fitted.calibration.temperature),conformal:counts(fitted.calibration.conformal),test:counts(part.test)},
      majority:base,results:fitted.results,paired_comparison:fitted.paired_comparison,encoded_features:part.train[0].x.length,
      limitation:"Internal grouped retrospective benchmark with new fitted models, not independent clinical validation or treatment effect."});
    console.log("public",spec.name,seed,"complete");
  }
}
for(const name of [...new Set(rows.map(r=>r.dataset))])for(const model of keys){
  const v=rows.filter(r=>r.dataset===name&&r.model===model);
  summary.push({dataset:name,kind:v[0].kind,model,runs:v.length,macro_f1:mean(v.map(r=>r.macro_f1)),macro_f1_sd:sd(v.map(r=>r.macro_f1)),auc:mean(v.map(r=>r.auc)),ece:mean(v.map(r=>r.ece)),accuracy:mean(v.map(r=>r.accuracy)),majority_macro_f1:mean(v.map(r=>r.majority_macro_f1)),majority_accuracy:mean(v.map(r=>r.majority_accuracy)),coverage:mean(v.map(r=>r.set_coverage)),mean_set_size:mean(v.map(r=>r.mean_set_size))});
}
const cfsummary=[];
for(const name of [...new Set(cfrows.map(r=>r.dataset))]){
 const all=cfrows.filter(r=>r.dataset===name),v=all.filter(r=>r.feasible);
 const obj={dataset:name,attempted:all.length,feasible:v.length,validity:v.length/all.length};
 for(const m of ["distance","changes","support","retention","stress","joint","regret"]){
   const a=v.map(r=>r["baseline_"+m]),b=v.map(r=>r["enhanced_"+m]);
   obj["baseline_"+m]=mean(a);obj["enhanced_"+m]=mean(b);obj["delta_"+m]=mean(b.map((x,i)=>x-a[i]));
   const q=v.map(r=>r["balanced_"+m]);obj["balanced_"+m]=mean(q);obj["balanced_vs_enhanced_"+m]=mean(q.map((x,i)=>x-b[i]));
 }
 cfsummary.push(obj);
}
const confidence_summary=[];
for(const name of [...new Set(rows.map(r=>r.dataset))])for(const model of keys){
  const v=rows.filter(r=>r.dataset===name&&r.model===model),total=k=>v.reduce((z,r)=>z+r[k],0),ratio=(a,b)=>b?a/b:null;
  const n=total("test"),accepted=total("accepted"),errors=total("errors");
  confidence_summary.push({dataset:name,model,runs:v.length,total_test_records:n,accepted,flagged:total("flagged"),errors,accepted_errors:total("accepted_errors"),flagged_errors:total("flagged_errors"),
    accepted_fraction:ratio(accepted,n),overall_error:ratio(errors,n),accepted_error:ratio(total("accepted_errors"),accepted),
    flagged_error:ratio(total("flagged_errors"),total("flagged")),error_capture:ratio(total("flagged_errors"),errors),
    confidence_only_fraction:ratio(total("confidence_only_accepted"),n),confidence_only_error:ratio(total("confidence_only_accepted_errors"),total("confidence_only_accepted"))});
}
const paired_model_summary=[];
for(const dataset of [...new Set(modelpairs.map(r=>r.dataset))])for(const [a,b] of [["lr","rf"],["lr","et"],["rf","et"]]){
  const v=modelpairs.filter(r=>r.dataset===dataset&&r.a===a&&r.b===b);
  paired_model_summary.push({dataset,a,b,runs:v.length,mean_accuracy_delta:mean(v.map(r=>r.accuracy_delta)),mean_disagreement:mean(v.map(r=>r.disagreement_rate)),mean_brier_delta:mean(v.map(r=>r.brier_delta))});
}
const sources=[{path:thyroidPath,bytes:fs.statSync(thyroidPath).size,sha256:hash(thyroidPath),doi:"10.24432/C5D010",license:"CC BY 4.0"},
 {path:cancerPath,bytes:fs.statSync(cancerPath).size,sha256:hash(cancerPath),doi:"10.24432/C51P4M",license:"CC BY 4.0"}];
const output={version:E.VERSION,scope:"Actual internal synthetic and historical public retrospective benchmarks; not independent clinical validation.",seeds,sources,model_runs:rows.length,paired_counterfactual_attempts:cfrows.length,summary,counterfactual_summary:cfsummary,confidence_summary,paired_model_summary,paired_model_records:modelpairs.length,cohorts};
fs.writeFileSync("validation/research_results.json",JSON.stringify(output,null,2)+"\n");
csv("validation/model_runs.csv",rows);csv("validation/counterfactual_pairs.csv",cfrows);csv("validation/paired_models.csv",modelpairs);
fs.writeFileSync("validation/research_summary.json",JSON.stringify({version:E.VERSION,sources,summary,counterfactual_summary:cfsummary,confidence_summary,paired_model_summary,paired_model_records:modelpairs.length,model_runs:rows.length,paired_counterfactual_attempts:cfrows.length},null,2)+"\n");
console.table(summary.map(r=>({dataset:r.dataset,model:r.model,f1:r.macro_f1.toFixed(3),auc:r.auc.toFixed(3),coverage:r.coverage.toFixed(3),mean_set_size:r.mean_set_size.toFixed(3)})));
console.table(cfsummary.map(r=>({dataset:r.dataset,feasible:r.feasible,baseline_joint:r.baseline_joint,enhanced_joint:r.enhanced_joint,balanced_joint:r.balanced_joint,baseline_regret:r.baseline_regret,enhanced_regret:r.enhanced_regret,balanced_regret:r.balanced_regret})));console.table(confidence_summary);console.table(paired_model_summary);console.log("Actual model runs",rows.length,"CF pairs attempted",cfrows.length);
