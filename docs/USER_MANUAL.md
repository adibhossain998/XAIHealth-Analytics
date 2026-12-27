# User manual • XAIHealth Analytics

## Purpose and safety
Only fictional research observations are accepted. This application does not assess actual patients or provide advice, diagnosis, treatment choices, safety or outcome forecasts. It is not a clinical decision support product. No direct medical units are used.

## Open the browser edition
Extract the archive and open dist/XAIHealthAnalytics.html in Microsoft Edge or Chrome after your security software permits the download. No native Windows executable is distributed in this edition. No installation or server is needed. Research computations run locally. Optional DOI links open external article pages when clicked. Do not disable or bypass security software; if this package is also blocked, stop and review the alert.

## Conduct an experiment
1. Choose Thyroid patterns (three class) or Oncology outcomes (binary).
2. Choose seed 0–100000 (integer) and simulated cohort of 600, 1200 or 2400. Click Run experiment.
3. View macro F1, balanced accuracy, AUC and expected calibration error, class composition, three-model benchmark and confusion matrix. Three partitions are shown: model training, calibration only, held-out test.
4. Select focus model. Scores are descriptive: selection based on observed test scores invalidates use of that same set as an unbiased confirmation of the selected model.
5. Open Explanation lab. Select a held-out row number. Inspect predicted probability distribution, fictional observed class, exact finite reference Shapley decomposition and baseline versus enhanced counterfactual candidates. Choose another alternative class and Search scenario. Age and (oncology) burden are locked. No causal or medical actionability claim. No candidate may exist in the finite search.
6. Open Reliability & audit. Inspect top-label confidence bins, Brier score, log loss, ECE, Group A/B accuracy gaps, prediction sets, empirical coverage, set size, accepted error and class supports. Groups are arbitrary simulated categories, not demographics. No real-world fairness claim.
7. Export JSON, CSV or case JSON. Files download through your browser onto your computer. The dataset ID, seed, cohort, task and software version permit reproducibility.
8. Open Research benchmark to see aggregate retrospective results from synthetic and separately fitted historical public datasets. No public patient-level input is available.
9. Methods & evidence summarizes the publication mapping, experiment protocol and limits.

## Collect genuine release evidence
Capture actual screenshots only after completing a Windows run. Use the acceptance checklist in evidence/WINDOWS_ACCEPTANCE_RECORD.md. Record seed, cohort, version and operating system. Save exports in a versioned folder; never edit the raw export. A screen recording may follow the genuine demo script provided in evidence/SCREENSHOT_AND_DEMO_PLAN.md.

## New in v0.4
- Overview: paired classifier results on shared held-out rows. Accuracy and Brier deltas are A minus B; disagreement is the fraction with different predicted labels.
- Explanation lab: compare baseline, SSRC and balanced minimax rank; feature table compares two augmented scenarios. Joint stress grid excluded from ranking. JSON contains all three candidates.
- Reliability & audit: fixed low-confidence flags, reason counts, class-level counts, conditional errors, accepted fraction and confidence-only comparison.
- Research benchmark: the actual five new seed runs, 60 model fits and 270 three-way scenarios plus 60 model-pair records. Read the limits and preserve all results.
