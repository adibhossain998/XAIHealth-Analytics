"""Reconcile actual stored benchmark records, data hashes and paired metrics."""
from pathlib import Path
import csv,hashlib,json,math
root=Path(__file__).resolve().parents[1]
r=json.loads((root/"validation/research_results.json").read_text())
assert r["version"]=="1.0.3" and r["model_runs"]==60 and r["paired_counterfactual_attempts"]==270
assert len(r["cohorts"])==20
for d in r["sources"]:
    raw=(root/d["path"]).read_bytes()
    assert len(raw)==d["bytes"] and hashlib.sha256(raw).hexdigest()==d["sha256"]
rows=list(csv.DictReader((root/"validation/model_runs.csv").open()))
pairs=list(csv.DictReader((root/"validation/counterfactual_pairs.csv").open()))
assert len(rows)==60 and len(pairs)==270
assert len({(x["dataset"],x["seed"],x["model"]) for x in rows})==60
for row in rows:
    assert int(row["train"])+int(row["temperature"])+int(row["conformal"])+int(row["test"])==int(row["n"])
    for key in ("accuracy","balanced_accuracy","macro_f1","auc","ece","set_coverage","singleton_rate","empty_rate"):
        assert 0<=float(row[key])<=1
for dataset in ["thyroid","oncology","uci_new_thyroid"]:
    g=[x for x in pairs if x["dataset"]==dataset]
    assert len(g)==90
    valid=[x for x in g if x["feasible"]=="1"]
    actual=next(x for x in r["counterfactual_summary"] if x["dataset"]==dataset)
    assert actual["feasible"]==len(valid)
    for metric in ("distance","support","retention","stress","joint","regret"):
        for prefix in ("baseline","enhanced","balanced"):
            values=[float(x[f"{prefix}_{metric}"]) for x in valid]
            assert math.isclose(sum(values)/len(values),actual[f"{prefix}_{metric}"])
for row in pairs:
    if row["feasible"]=="1":
        assert float(row["balanced_regret"])<=min(float(row["baseline_regret"]),float(row["enhanced_regret"]))+1e-10
        for rank in ["baseline","enhanced","balanced"]:
            assert 0<=float(row[rank+"_joint"])<=1
for row in rows:
    n,a,f,e,ae,fe=[int(row[k]) for k in ["test","accepted","flagged","errors","accepted_errors","flagged_errors"]]
    assert a+f==n and ae+fe==e and ae<=a and fe<=f
    assert a<=int(row["confidence_only_accepted"])
    assert math.isclose(e/n,1-float(row["accuracy"]),abs_tol=1e-12)
    assert (not row["accepted_error"] if a==0 else math.isclose(float(row["accepted_error"]),ae/a))
modelpairs=list(csv.DictReader((root/"validation/paired_models.csv").open()))
assert len(modelpairs)==60 and r["paired_model_records"]==60
lookup={(x["dataset"],x["seed"],x["model"]):x for x in rows}
for v in modelpairs:
    n=int(v["n"]);a=lookup[v["dataset"],v["seed"],v["a"]];b=lookup[v["dataset"],v["seed"],v["b"]]
    assert int(a["test"])==int(b["test"])==n
    assert sum(int(v[k]) for k in ("both_correct","a_only_correct","b_only_correct","both_wrong"))==n
    assert math.isclose(float(v["accuracy_delta"]),float(a["accuracy"])-float(b["accuracy"]),abs_tol=1e-12)
    assert math.isclose(float(v["brier_delta"]),float(a["brier"])-float(b["brier"]),abs_tol=1e-12)
for g in r["confidence_summary"]:
    v=[x for x in rows if x["dataset"]==g["dataset"] and x["model"]==g["model"]]
    assert g["accepted"]==sum(int(x["accepted"]) for x in v)
    assert g["total_test_records"]==sum(int(x["test"]) for x in v)
    assert g["errors"]==sum(int(x["errors"]) for x in v)
for g in r["paired_model_summary"]:
    v=[x for x in modelpairs if x["dataset"]==g["dataset"] and x["a"]==g["a"] and x["b"]==g["b"]]
    assert len(v)==5 and math.isclose(g["mean_accuracy_delta"],sum(float(x["accuracy_delta"]) for x in v)/5,abs_tol=1e-12)
print("Verified 60 model-run rows, 270 three-way comparisons, 60 paired classifier records, confidence-flag counts, 20 cohorts, partition counts, metric ranges, dataset hashes and paired aggregate calculations.")
