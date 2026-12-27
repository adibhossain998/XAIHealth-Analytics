/* XAIHealth Analytics portable engine v1.0.3
   Standalone, dependency-free synthetic research implementation.
   No patient data, clinical thresholds or treatment recommendations. */
(function(root) {
  "use strict";
  const VERSION = "1.0.3";
  const MODEL_NAMES = {lr:"Logistic regression",rf:"Random forest",et:"Extra trees"};
  const MODEL_KEYS = Object.keys(MODEL_NAMES);
  const feature=(key,label,locked=false)=>({key,label,locked});
  const TASKS = {
    thyroid:{
      title:"Thyroid pattern classification",description:"Three-class classification of simulated thyroid laboratory patterns.",
      labels:["Reference-like","Hypo-like","Hyper-like"],
      features:[feature("age_index","Age index",true),feature("tsh_index","TSH-like index"),
        feature("fti_index","FTI-like index"),feature("t3_index","T3-like index"),feature("t4_index","T4-like index")]
    },
    oncology:{
      title:"Oncology outcome modeling",description:"Binary prediction of a simulated fixed-horizon response endpoint.",
      labels:["No response","Response"],
      features:[feature("age_index","Age index",true),feature("burden_index","Burden index",true),
        feature("marker_index","Marker index"),feature("reserve_index","Reserve index"),feature("signal_index","Response signal index")]
    }
  };
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const mean=xs=>xs.length?sum(xs)/xs.length:0;
  const argmax=xs=>xs.reduce((a,x,i)=>x>xs[a]?i:a,0);
  const zeros=n=>Array(n).fill(0);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const round=x=>Math.round(x*1e6)/1e6;
  function rng(seed) {
    let s=seed>>>0, spare=null;
    return {
      u(){s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;},
      int(n){return Math.floor(this.u()*n);},
      normal(){if(spare!==null){let x=spare;spare=null;return x;}
        const mag=Math.sqrt(-2*Math.log(Math.max(this.u(),1e-15))),theta=2*Math.PI*this.u();
        spare=mag*Math.sin(theta);return mag*Math.cos(theta);
      },
      shuffle(a){for(let i=a.length-1;i>0;i--){let j=this.int(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
    };
  }
  function generate(task,seed,n) {
    if(!Object.hasOwn(TASKS,task)||!Number.isInteger(seed)||seed<0||seed>100000||![600,1200,2400].includes(n))
      throw Error("Invalid task, seed or cohort size.");
    const r=rng(seed+(task==="thyroid"?17:0)), rows=[];
    for(let i=0;i<n;i++) {
      const group=r.int(2),age=r.normal();let y,x;
      if(task==="thyroid"){
        const u=r.u();y=u<.60?0:u<.83?1:2;
        const direction=[0,1,-1][y],common=.55*r.normal();
        const tsh=1.45*direction+common+.75*r.normal()+.18*group;
        const fti=-.95*direction-.35*common+.80*r.normal();
        const t3=-.65*direction+.22*fti+.90*r.normal();
        const t4=-.82*direction+.25*fti+.85*r.normal();
        x=[age,tsh,fti,t3,t4];
      }else{
        const burden=.22*group+r.normal(),marker=.35*burden+.9*r.normal();
        const reserve=-.22*age+r.normal(),signal=r.normal();
        const logit=-.12-.74*burden-.45*marker+.57*reserve+.85*signal+.38*reserve*signal-.18*age;
        y=r.u()<1/(1+Math.exp(-logit))?1:0;x=[age,burden,marker,reserve,signal];
      }
      rows.push({id:i+1,x:x.map(round),y,group});
    }
    return rows;
  }
  function stratify(rows,k,seed){
    const r=rng(seed+913),parts={train:[],cal:[],test:[]};
    for(let c=0;c<k;c++){
      const group=r.shuffle(rows.filter(x=>x.y===c));
      const nt=Math.floor(group.length*.25),nc=Math.floor(group.length*.15);
      parts.test.push(...group.slice(0,nt));
      parts.cal.push(...group.slice(nt,nt+nc));
      parts.train.push(...group.slice(nt+nc));
    }
    Object.values(parts).forEach(a=>r.shuffle(a));
    return parts;
  }
  function med(xs){let a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;}
  function scaleStats(rows) {
    return rows[0].x.map((_,j)=>{const vals=rows.map(r=>r.x[j]),mu=mean(vals);
      return {mu,sd:Math.max(1e-8,Math.sqrt(mean(vals.map(v=>(v-mu)**2)))),median:med(vals)};
    });
  }
  function softmax(z){const m=Math.max(...z),a=z.map(x=>Math.exp(x-m)),s=sum(a);return a.map(x=>x/s);}
  function logistic(train,k){
    const stats=scaleStats(train),dim=stats.length+1;
    const transform=x=>[1,...x.map((v,i)=>(v-stats[i].mu)/stats[i].sd)];
    const rows=train.map(r=>({x:transform(r.x),y:r.y}));
    const w=Array.from({length:k},()=>zeros(dim));
    const predictTrans=x=>softmax(w.map(row=>row.reduce((s,v,i)=>s+v*x[i],0)));
    for(let iter=0;iter<185;iter++){
      const g=Array.from({length:k},()=>zeros(dim));
      for(const r of rows){
        const p=predictTrans(r.x);
        for(let c=0;c<k;c++){const e=p[c]-(r.y===c?1:0);
          for(let j=0;j<dim;j++)g[c][j]+=e*r.x[j];}
      }
      const step=.38/Math.sqrt(1+iter*.016);
      for(let c=0;c<k;c++)for(let j=0;j<dim;j++)
        w[c][j]-=step*(g[c][j]/rows.length+(j===0?0:.018*w[c][j]));
    }
    return x=>predictTrans(transform(x));
  }
  function counts(rows,k){const c=zeros(k);rows.forEach(r=>c[r.y]++);return c;}
  function gini(c){const n=sum(c);return n?1-sum(c.map(v=>(v/n)**2)):0;}
  function trainTree(rows,k,random,extra,depth=0){
    const c=counts(rows,k),leaf=()=>({p:c.map(v=>(v+.5)/(rows.length+.5*k))});
    if(depth>=7||rows.length<14||c.filter(x=>x>0).length<=1)return leaf();
    const dim=rows[0].x.length,features=random.shuffle(Array.from({length:dim},(_,i)=>i)).slice(0,Math.max(2,Math.ceil(Math.sqrt(dim))));
    let best=null;
    for(const j of features){
      const sorted=rows.map(r=>r.x[j]).sort((a,b)=>a-b),lo=sorted[0],hi=sorted[sorted.length-1];
      if(!(hi>lo))continue;
      const thresholds=extra?Array.from({length:3},()=>lo+(hi-lo)*random.u()):
        [.14,.28,.42,.56,.70,.84].map(q=>sorted[Math.min(sorted.length-2,Math.floor(q*(sorted.length-1)))]);
      for(const t of thresholds){
        const left=[],right=[];for(const row of rows)(row.x[j]<=t?left:right).push(row);
        if(left.length<5||right.length<5)continue;
        const score=(left.length*gini(counts(left,k))+right.length*gini(counts(right,k)))/rows.length;
        if(!best||score<best.score)best={j,t,left,right,score};
      }
    }
    if(!best||gini(c)-best.score<1e-7)return leaf();
    return {j:best.j,t:best.t,l:trainTree(best.left,k,random,extra,depth+1),r:trainTree(best.right,k,random,extra,depth+1)};
  }
  function treePredict(t,x){while(!t.p)t=x[t.j]<=t.t?t.l:t.r;return t.p;}
  function forest(train,k,seed,extra){
    const random=rng(seed+(extra?608:317)),trees=[];
    for(let t=0;t<40;t++){
      const rows=extra?train:train.map(()=>train[random.int(train.length)]);
      trees.push(trainTree(rows,k,random,extra));
    }
    return x=>{const p=zeros(k);
      for(const tree of trees){const q=treePredict(tree,x);for(let j=0;j<k;j++)p[j]+=q[j];}
      return p.map(v=>v/trees.length);
    };
  }
  function temperature(p,t){return softmax(p.map(q=>Math.log(Math.max(q,1e-12))/t));}
  function calibrate(base,cal){
    const raw=cal.map(r=>({p:base(r.x),y:r.y}));
    let best={t:1,loss:Infinity};
    for(let step=0;step<=48;step++){
      const t=.4+.05*step;
      const loss=mean(raw.map(r=>-Math.log(Math.max(temperature(r.p,t)[r.y],1e-12))));
      if(loss<best.loss)best={t,loss};
    }
    return {predict:x=>temperature(base(x),best.t),temperature:best.t};
  }
  function auc(rows,ps,label) {
    const arr=rows.map((r,i)=>({v:ps[i][label],pos:r.y===label})).sort((a,b)=>a.v-b.v);
    let pos=0,rank=0;
    for(let i=0;i<arr.length;){
      let j=i+1;while(j<arr.length&&arr[j].v===arr[i].v)j++;
      const avg=(i+1+j)/2;
      for(let k=i;k<j;k++)if(arr[k].pos){pos++;rank+=avg;}
      i=j;
    }
    const neg=arr.length-pos;
    return pos&&neg?(rank-pos*(pos+1)/2)/(pos*neg):null;
  }
  function metrics(rows,ps,k){
    const conf=Array.from({length:k},()=>zeros(k));
    const bins=Array.from({length:10},(_,i)=>({lower:i/10,upper:(i+1)/10,count:0,p:0,a:0}));
    let correct=0,loss=0,brier=0;
    rows.forEach((r,i)=>{
      const p=ps[i],pred=argmax(p),good=pred===r.y?1:0;
      correct+=good;conf[r.y][pred]++;loss-=Math.log(Math.max(p[r.y],1e-12));
      brier+=sum(p.map((v,c)=>(v-(c===r.y?1:0))**2));
      const bin=bins[Math.min(9,Math.floor(p[pred]*10))];bin.count++;bin.p+=p[pred];bin.a+=good;
    });
    const cm=conf.map((r,c)=>{
      const support=sum(r),pred=sum(conf.map(q=>q[c])),tp=r[c],precision=pred?tp/pred:0,recall=support?tp/support:0;
      return {precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0,support};
    });
    const calibration=bins.map(b=>({lower:b.lower,upper:b.upper,count:b.count,confidence:b.count?b.p/b.count:null,accuracy:b.count?b.a/b.count:null}));
    return {accuracy:correct/rows.length,balanced_accuracy:mean(cm.map(c=>c.recall)),macro_f1:mean(cm.map(c=>c.f1)),
      roc_auc:k===2?auc(rows,ps,1):mean(Array.from({length:k},(_,c)=>auc(rows,ps,c)).filter(x=>x!==null)),
      brier:brier/rows.length,log_loss:loss/rows.length,
      ece:sum(calibration.filter(b=>b.count).map(b=>b.count*Math.abs(b.confidence-b.accuracy)))/rows.length,
      calibration,confusion:conf,class_metrics:cm};
  }
  function audit(rows,ps,k){
    const groups=[0,1].map(g=>{
      const subset=[],p=[];rows.forEach((r,i)=>{if(r.group===g){subset.push(r);p.push(ps[i]);}});
      if(!subset.length)return {group:"Group "+String.fromCharCode(65+g),count:0,accuracy:0,macro_f1:0,mean_confidence:0,class_recall:Array(k).fill(null),class_support:zeros(k)};
      const m=metrics(subset,p,k);
      return {group:"Group "+String.fromCharCode(65+g),count:subset.length,accuracy:m.accuracy,macro_f1:m.macro_f1,
        mean_confidence:mean(p.map(v=>Math.max(...v))),class_recall:m.class_metrics.map(c=>c.support?c.recall:null),class_support:m.class_metrics.map(c=>c.support)};
    });
    return {groups,accuracy_gap:Math.abs(groups[0].accuracy-groups[1].accuracy),note:"Fictional audit groups; descriptive differences only. Not a real-world fairness assessment."};
  }
  function fingerprint(rows){
    // Non-cryptographic FNV-1a 64-bit ID over UTF-8 canonical generated data.
    let hash=0xcbf29ce484222325n;
    const bytes=new TextEncoder().encode(JSON.stringify(rows));
    for(const b of bytes)hash=BigInt.asUintN(64,(hash^BigInt(b))*0x100000001b3n);
    return "fnv1a64:"+hash.toString(16).padStart(16,"0");
  }
  function factorial(n){let out=1;while(n>1)out*=n--;return out;}
  function shapley(predict,row,ref,target){
    const d=row.length,total=1<<d,values=[];
    for(let m=0;m<total;m++)values.push(predict(ref.map((v,j)=>(m&(1<<j))?row[j]:v))[target]);
    const out=zeros(d);
    for(let j=0;j<d;j++)for(let m=0;m<total;m++)if(!(m&(1<<j))){
      let n=0;for(let bits=m;bits;bits>>=1)n+=bits&1;
      out[j]+=factorial(n)*factorial(d-n-1)/factorial(d)*(values[m|(1<<j)]-values[m]);
    }
    return {baseline:values[0],contributions:out,score:values[total-1],residual:values[total-1]-values[0]-sum(out)};
  }
  // Split the previous calibration partition before fitting temperature.
  // The conformal score set never participates in fitting the model or temperature.
  function splitCalibration(rows,seed){
    const shuffled=rng(seed+7711).shuffle([...rows]);
    const cut=Math.max(1,Math.floor(shuffled.length/2));
    if(cut>=shuffled.length)throw Error("Separate calibration needs at least two records.");
    return {temperature:shuffled.slice(0,cut),conformal:shuffled.slice(cut)};
  }
  function conformalThreshold(rows,predict,alpha=.10){
    if(!(alpha>0&&alpha<1)||!rows.length)throw Error("Invalid conformal settings.");
    const scores=rows.map(r=>1-predict(r.x)[r.y]).sort((a,b)=>a-b);
    const rank=Math.ceil((scores.length+1)*(1-alpha));
    return rank>scores.length?1:scores[rank-1];
  }
  function predictionSet(p,threshold){
    return p.map((v,j)=>({v,j})).filter(q=>1-q.v<=threshold+1e-12).map(q=>q.j);
  }
  function wilson(successes,n){
    if(!n)return null;
    const z=1.959963984540054,phat=successes/n,den=1+z*z/n;
    const center=(phat+z*z/(2*n))/den;
    const half=z*Math.sqrt(phat*(1-phat)/n+z*z/(4*n*n))/den;
    return [Math.max(0,center-half),Math.min(1,center+half)];
  }
  function reliability(predict,cal,test,k,alpha=.10){
    const threshold=conformalThreshold(cal,predict,alpha);
    const predictions=test.map(r=>({y:r.y,p:predict(r.x)}));
    const sets=predictions.map(r=>predictionSet(r.p,threshold));
    const hits=sets.map((set,i)=>set.includes(test[i].y)?1:0);
    const singleton=sets.map((set,i)=>({set,y:test[i].y})).filter(q=>q.set.length===1);
    const risk_coverage=[0,.50,.60,.70,.80,.90].map(t=>{
      const chosen=predictions.filter(r=>Math.max(...r.p)>=t);
      const errors=chosen.filter(r=>argmax(r.p)!==r.y).length;
      return {threshold:t,accepted:chosen.length,coverage:chosen.length/test.length,
        risk:chosen.length?errors/chosen.length:null};
    });
    return {alpha,nominal_coverage:1-alpha,threshold,calibration_count:cal.length,test_count:test.length,
      coverage:mean(hits),coverage_interval:wilson(sum(hits),test.length),
      mean_set_size:mean(sets.map(s=>s.length)),singleton_rate:singleton.length/test.length,
      singleton_accuracy:singleton.length?mean(singleton.map(r=>r.set[0]===r.y?1:0)):null,
      empty_rate:mean(sets.map(s=>s.length===0?1:0)),
      class_coverage:Array.from({length:k},(_,j)=>{
        const indices=test.map((r,i)=>r.y===j?i:-1).filter(i=>i>=0);
        return {support:indices.length,coverage:indices.length?mean(indices.map(i=>hits[i])):null};
      }),risk_coverage,note:"Empirical prediction-set coverage; stratification, small samples or distribution shift limit formal coverage claims. Wilson interval is descriptive, not a clinical uncertainty guarantee."};
  }
  // Research-only fixed triage diagnostic; does not advise clinical decisions.
  function confidenceFlags(p,threshold){
    if(p.length<2||p.some(x=>!Number.isFinite(x)||x<0||x>1)||Math.abs(sum(p)-1)>1e-6)
      throw Error("Expected a normalized probability vector.");
    if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error("Invalid prediction-set threshold.");
    const ordered=p.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v||a.i-b.i);
    const top=ordered[0],margin=top.v-ordered[1].v,set=predictionSet(p,threshold),reasons=[];
    if(top.v<.65)reasons.push("low_probability");
    if(margin<.15)reasons.push("narrow_margin");
    if(set.length!==1)reasons.push("non_singleton");
    if(set.length===1&&set[0]!==top.i)reasons.push("singleton_disagrees");
    return {predicted:top.i,confidence:top.v,margin,prediction_set:set,flagged:reasons.length>0,reasons};
  }
  function confidenceAudit(rows,ps,threshold,k){
    if(rows.length!==ps.length||!rows.length||rows.some(r=>!Number.isInteger(r.y)||r.y<0||r.y>=k)||ps.some(p=>p.length!==k))
      throw Error("Invalid held-out labels or probability vectors.");
    const records=rows.map((r,i)=>{const f=confidenceFlags(ps[i],threshold);return {...f,y:r.y,error:Number(f.predicted!==r.y)};});
    const summarize=rs=>{
      const accepted=rs.filter(r=>!r.flagged),flagged=rs.filter(r=>r.flagged),errors=sum(rs.map(r=>r.error)),
        ae=sum(accepted.map(r=>r.error)),fe=sum(flagged.map(r=>r.error));
      return {support:rs.length,accepted:accepted.length,flagged:flagged.length,errors,accepted_errors:ae,flagged_errors:fe,
        accepted_fraction:rs.length?accepted.length/rs.length:null,overall_error:rs.length?errors/rs.length:null,
        accepted_error:accepted.length?ae/accepted.length:null,flagged_error:flagged.length?fe/flagged.length:null,
        error_capture:errors?fe/errors:null};
    };
    const single=records.filter(r=>r.confidence>=.65);
    return {...summarize(records),reason_counts:Object.fromEntries(["low_probability","narrow_margin","non_singleton","singleton_disagrees"].map(k=>[k,records.filter(r=>r.reasons.includes(k)).length])),
      confidence_only:{accepted:single.length,accepted_fraction:single.length/records.length,accepted_errors:sum(single.map(r=>r.error)),accepted_error:single.length?mean(single.map(r=>r.error)):null},
      by_class:Array.from({length:k},(_,j)=>summarize(records.filter(r=>r.y===j))),
      settings:{min_probability:.65,min_margin:.15,require_agreeing_singleton:true},
      note:"Fixed experimental flagging rule. Reasons overlap; undefined ratios are null. Not a clinical triage policy."};
  }
  // Paired descriptive comparisons share test observations (no significance claim).
  function pairedModelComparison(rows,predictions){
    if(!rows.length)throw Error("Paired comparison requires held-out observations.");
    const keys=Object.keys(predictions),out=[];
    for(const key of keys){
      const ps=predictions[key];
      if(ps.length!==rows.length||ps.some((p,i)=>p.length<2||!Number.isInteger(rows[i].y)||rows[i].y<0||rows[i].y>=p.length||
        p.some(v=>!Number.isFinite(v)||v<0||v>1)||Math.abs(sum(p)-1)>1e-6))throw Error("Invalid paired model predictions.");
    }
    for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++){
      const pa=predictions[keys[a]],pb=predictions[keys[b]],n=rows.length;
      let both_correct=0,a_only_correct=0,b_only_correct=0,both_wrong=0,disagreements=0,brier_delta=0;
      for(let i=0;i<n;i++){
        if(pa[i].length!==pb[i].length)throw Error("Paired models must share the same label space.");
        const y=rows[i].y,aa=argmax(pa[i]),bb=argmax(pb[i]);
        if(aa===y&&bb===y)both_correct++;else if(aa===y)a_only_correct++;else if(bb===y)b_only_correct++;else both_wrong++;
        disagreements+=Number(aa!==bb);
        brier_delta+=sum(pa[i].map((v,j)=>(v-Number(j===y))**2-(pb[i][j]-Number(j===y))**2));
      }
      out.push({a:keys[a],b:keys[b],n,both_correct,a_only_correct,b_only_correct,both_wrong,disagreements,
        disagreement_rate:disagreements/n,accuracy_delta:(a_only_correct-b_only_correct)/n,brier_delta:brier_delta/n});
    }
    return out;
  }
  function candidateOrder(a,b,target){
    return a.cost-b.cost||a.changed-b.changed||b.probabilities[target]-a.probabilities[target];
  }
  // Enumerate the same donor-supported, locked-feature candidates for two rankings.
  // Keep only the 32 distinct lowest baseline-cost valid candidates for expensive rescoring.
  function candidateShortlist(predict,row,train,locked,target,scale,limit=32){
    const mutable=row.map((_,j)=>j).filter(i=>!locked.includes(i));
    if(mutable.length>12)throw Error("Counterfactual finite search supports at most 12 unlocked features.");
    const top=[];let valid=0;
    for(let mask=1;mask<(1<<mutable.length);mask++)for(const donor of train){
      const x=[...row];let dist=0,changed=0;
      for(let m=0;m<mutable.length;m++)if(mask&(1<<m)){
        const j=mutable[m];x[j]=donor.x[j];
        if(Math.abs(x[j]-row[j])>1e-8){changed++;dist+=Math.abs(x[j]-row[j])/scale[j];}
      }
      if(!changed)continue;
      const p=predict(x);if(argmax(p)!==target)continue;
      valid++;const candidate={values:x,probabilities:p,distance:dist,changed,cost:dist+.08*changed};
      if(top.length>=limit&&candidateOrder(candidate,top[top.length-1],target)>=0)continue;
      const key=x.join("|");if(top.some(c=>c.key===key))continue;
      top.push({...candidate,key});top.sort((a,b)=>candidateOrder(a,b,target));if(top.length>limit)top.pop();
    }
    return {top,valid,mutable};
  }
  function supportDistance(x,train,target,scale){
    const rows=train.filter(r=>r.y===target);
    if(!rows.length)return null;
    let value=Infinity;
    for(const r of rows){
      let d=0;
      for(let j=0;j<x.length;j++)d+=Math.abs(x[j]-r.x[j])/scale[j];
      if(d<value)value=d;
    }
    return value;
  }
  function targetRetention(predict,x,target,mutable,scale,amplitude=.10){
    if(!mutable.length)return 1;
    let hits=0,total=0;
    for(const j of mutable)for(const direction of [-1,1]){
      const z=[...x];z[j]+=direction*amplitude*scale[j];
      hits+=argmax(predict(z))===target?1:0;total++;
    }
    return hits/total;
  }
  // A stronger two-axis stress test is evaluated only after ranking.
  // It is not part of the enhanced objective or candidate selection.
  function stressRetention(predict,x,target,mutable,scale){
    if(mutable.length<2)return targetRetention(predict,x,target,mutable,scale,.20);
    let hits=0,total=0;
    for(let a=0;a<mutable.length;a++)for(let b=a+1;b<mutable.length;b++){
      for(const da of [-1,1])for(const db of [-1,1]){
        const z=[...x],i=mutable[a],j=mutable[b];
        z[i]+=da*.20*scale[i];z[j]+=db*.20*scale[j];
        hits+=argmax(predict(z))===target?1:0;total++;
      }
    }
    return hits/total;
  }
  // Minimax normalized regret: balance three shortlist-relative losses.
  function balancedRank(scored,target){
    if(!scored.length)return null;
    const axes=["cost","instability"];
    if(scored.every(c=>c.support_distance!==null))axes.push("support_distance");
    const loss=(c,k)=>k==="instability"?1-c.target_retention:c[k];
    const bounds=Object.fromEntries(axes.map(k=>[k,[Math.min(...scored.map(c=>loss(c,k))),Math.max(...scored.map(c=>loss(c,k)))]]));
    for(const c of scored){
      const regrets=Object.fromEntries(axes.map(k=>{const [lo,hi]=bounds[k];return [k,hi===lo?0:(loss(c,k)-lo)/(hi-lo)];}));
      c.balanced_regrets=regrets;c.max_regret=Math.max(...Object.values(regrets));c.mean_regret=mean(Object.values(regrets));
    }
    return [...scored].sort((a,b)=>a.max_regret-b.max_regret||a.mean_regret-b.mean_regret||candidateOrder(a,b,target))[0];
  }
  // Stronger joint grid, entirely excluded from ranking. Deterministic sign grid.
  function jointRetention(predict,x,target,mutable,scale){
    if(!mutable.length)return 1;
    let hits=0,total=0;
    for(const amplitude of [.15,.30])for(let mask=0;mask<(1<<mutable.length);mask++){
      const z=[...x];mutable.forEach((j,i)=>z[j]+=(mask&(1<<i)?1:-1)*amplitude*scale[j]);
      hits+=Number(argmax(predict(z))===target);total++;
    }
    return hits/total;
  }
  function compareCounterfactuals(predict,row,train,locked,target,scale){
    const {top,valid,mutable}=candidateShortlist(predict,row,train,locked,target,scale);
    if(!top.length)return {baseline:null,enhanced:null,balanced:null,valid_evaluations:valid,shortlist_size:0};
    const scored=top.map(({key,...c})=>{
      const support=supportDistance(c.values,train,target,scale);
      const retention=targetRetention(predict,c.values,target,mutable,scale,.10);
      return {...c,support_distance:support,target_retention:retention,
        augmented_cost:c.cost+.30*(support??0)+.60*(1-retention),candidates:valid};
    });
    const baseline=scored[0];
    const enhanced=[...scored].sort((a,b)=>a.augmented_cost-b.augmented_cost||candidateOrder(a,b,target))[0];
    const balanced=balancedRank(scored,target);
    // Objective-excluded stress metrics are calculated only after selection.
    for(const c of new Set([baseline,enhanced,balanced])){
      c.stress_retention=stressRetention(predict,c.values,target,mutable,scale);
      c.joint_retention=jointRetention(predict,c.values,target,mutable,scale);
    }
    return {baseline,enhanced,balanced,valid_evaluations:valid,shortlist_size:scored.length,
      settings:{shortlist_limit:32,change_penalty:.08,support_weight:.30,instability_weight:.60,perturbation_sd:.10,stress_perturbation_sd:.20,joint_perturbation_sd:[.15,.30],balanced_criterion:"minimax normalized regret"},
      note:"All three rankings share the same target-valid finite candidate pool. Target retention tests axis perturbations; objective-excluded stress retention uses two-axis perturbations. The balanced rank minimizes worst shortlist-relative regret. No ranking establishes medical feasibility or causal effect."};
  }
  function counterfactual(predict,row,train,locked,target,scale){
    return compareCounterfactuals(predict,row,train,locked,target,scale).baseline;
  }
  // Shared trainer: usable on synthetic and separately authorized retrospective cohorts.
  function fitModels(parts,k,seed,includeAudit=false){
    const cal=splitCalibration(parts.cal,seed),models={},results={},predictions={};
    for(const key of MODEL_KEYS){
      const base=key==="lr"?logistic(parts.train,k):forest(parts.train,k,seed,key==="et");
      const model=calibrate(base,cal.temperature),p=parts.test.map(r=>model.predict(r.x));
      models[key]=model.predict;predictions[key]=p;
      results[key]={model:MODEL_NAMES[key],temperature:model.temperature,metrics:metrics(parts.test,p,k),
        reliability:reliability(model.predict,cal.conformal,parts.test,k)};
      results[key].confidence_audit=confidenceAudit(parts.test,p,results[key].reliability.threshold,k);
      if(includeAudit)results[key].audit=audit(parts.test,p,k);
    }
    return {models,results,calibration:cal,paired_comparison:pairedModelComparison(parts.test,predictions)};
  }
  class Experiment{
    constructor(task,seed=42,n=1200){
      this.task=task;this.seed=seed;this.n=n;const spec=TASKS[task];
      this.rows=generate(task,seed,n);this.parts=stratify(this.rows,spec.labels.length,seed);
      this.stats=scaleStats(this.parts.train);
      const fitted=fitModels(this.parts,spec.labels.length,seed,true);
      this.models=fitted.models;this.results=fitted.results;this.calibration=fitted.calibration;this.pairedComparison=fitted.paired_comparison;
      this.digest=fingerprint(this.rows);
    }
    summary(){
      const spec=TASKS[this.task];return {version:VERSION,task:this.task,title:spec.title,description:spec.description,
        labels:spec.labels,features:spec.features,seed:this.seed,n:this.n,train_count:this.parts.train.length,
        cal_count:this.parts.cal.length,temperature_count:this.calibration.temperature.length,conformal_count:this.calibration.conformal.length,test_count:this.parts.test.length,fingerprint:this.digest,class_counts:counts(this.rows,spec.labels.length),
        results:this.results,paired_comparison:this.pairedComparison,data_source:"Fully synthetic; simulated labels and fictional audit groups.",
        protocol:"Stratified ~60/15/25 train/calibration/test; calibration split into disjoint temperature and conformal-score subsets. Held-out comparison is exploratory."};
    }
    case(modelKey,index,target=null){
      if(!Object.hasOwn(this.models,modelKey)||!Number.isInteger(index)||index<0||index>=this.parts.test.length)
        throw Error("Unknown model or observation.");
      const model=this.models[modelKey],record=this.parts.test[index],row=record.x,p=model(row),pred=argmax(p);
      if(target===null||target===undefined)target=p.map((v,i)=>({v,i})).filter(q=>q.i!==pred).sort((a,b)=>b.v-a.v)[0].i;
      if(!Number.isInteger(target)||target<0||target>=p.length||target===pred)throw Error("Select an alternative target class.");
      const locked=TASKS[this.task].features.map((f,i)=>f.locked?i:-1).filter(i=>i>=0);
      const reference=this.stats.map(s=>s.median);
      const attribution=shapley(model,row,reference,pred);
      const comparison=compareCounterfactuals(model,row,this.parts.train,locked,target,this.stats.map(s=>s.sd));
      const cf=comparison.enhanced;
      return {index,case_id:`SIM-${this.task.toUpperCase()}-${String(record.id).padStart(4,"0")}`,observed:record.y,predicted:pred,
        probabilities:p,target,values:row,reference,attribution,counterfactual:cf,counterfactual_comparison:comparison,
        prediction_set:predictionSet(p,this.results[modelKey].reliability.threshold),confidence_flags:confidenceFlags(p,this.results[modelKey].reliability.threshold),locked,
        warning:"Synthetic model behavior only; not medical advice, treatment effect, or clinical explanation."};
    }
  }
  const cache=new Map();
  function getExperiment(task,seed=42,n=1200){
    const key=[task,seed,n].join("|");
    if(!cache.has(key)){cache.set(key,new Experiment(task,seed,n));if(cache.size>3)cache.delete(cache.keys().next().value);}
    return cache.get(key);
  }
  const api={VERSION,TASKS,MODEL_KEYS,MODEL_NAMES,generate,stratify,metrics,shapley,counterfactual,compareCounterfactuals,splitCalibration,conformalThreshold,predictionSet,reliability,confidenceFlags,confidenceAudit,pairedModelComparison,balancedRank,jointRetention,wilson,fitModels,scaleStats,fingerprint,rng,Experiment,getExperiment};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.XAIEngine=api;
})(typeof globalThis!=="undefined"?globalThis:this);
