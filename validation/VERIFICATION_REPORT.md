# XAIHealth Analytics Version 1.0 internal verification report

**Name-only presentation revision (2026-12-26; internal build 1.0.3):** Repeated the internal benchmark and automated checks. Numeric results match the preceding release exactly. This report preserves the earlier numerical findings. See the revision verification record.
2026-12-25. Internal computational evaluation; the summary credit is in evidence/AI_USAGE_DISCLOSURE.pdf and detailed provenance in evidence/DEVELOPMENT_LOG.md. Not independent review or personal authorship attestation.

## Experimental execution
Presentation and version-label release: the v0.4 analytical methods and fixed-seed protocol are unchanged. The benchmark was rerun for this release; previous reports are retained under validation/v0.4-baseline/.
60 model-run rows (5 new seeds x four cohorts x three models), 270 attempted three-way counterfactuals (all selected sampled cases feasible), 60 paired classifier records, 26/26 automated checks passed. Five seeds 101, 202, 303, 404, 505. The public data are the same historical datasets as v0.3; only split seeds changed. Windows static PE/build integrity passed; v0.4.0 graphical attempt blocked by absent Chromium binary; Windows runtime pending.

## Model performance
Mean across seeds. No clinical application or independent result.
| Dataset | Model | Macro F1 | AUC | Set coverage | Mean set size |
|---|---|---:|---:|---:|---:|
| Synthetic thyroid | lr | 0.784 | 0.932 | 90.6% | 1.239 |
| Synthetic thyroid | rf | 0.773 | 0.918 | 91.0% | 1.290 |
| Synthetic thyroid | et | 0.778 | 0.923 | 92.3% | 1.330 |
| Synthetic oncology | lr | 0.721 | 0.799 | 89.0% | 1.396 |
| Synthetic oncology | rf | 0.709 | 0.784 | 87.8% | 1.398 |
| Synthetic oncology | et | 0.708 | 0.791 | 89.0% | 1.407 |
| UCI thyroid | lr | 0.911 | 0.984 | 97.3% | 1.131 |
| UCI thyroid | rf | 0.910 | 0.994 | 97.7% | 1.096 |
| UCI thyroid | et | 0.912 | 0.994 | 97.3% | 1.142 |
| UCI recurrence | lr | 0.606 | 0.644 | 91.5% | 1.640 |
| UCI recurrence | rf | 0.615 | 0.675 | 90.3% | 1.524 |
| UCI recurrence | et | 0.614 | 0.683 | 90.3% | 1.510 |

## Counterfactual compromise
All selected cases feasible in all three methods. Joint stress grid is not in ranking. Balanced regret is explicitly optimized (not independent confirmation). Positive distance delta is a cost.
| Cohort | Baseline joint | SSRC joint | Balanced joint | SSRC regret | Balanced regret | Balanced minus SSRC distance |
|---|---:|---:|---:|---:|---:|---:|
| Synthetic thyroid | 46.6% | 52.0% | 51.6% | 0.741 | 0.550 | +0.006 |
| Synthetic oncology | 42.4% | 49.0% | 49.9% | 0.687 | 0.547 | +0.028 |
| UCI thyroid | 52.3% | 56.5% | 69.2% | 0.666 | 0.443 | +0.210 |

Balanced method is a trade-off: it does not consistently improve objective-excluded stress retention; synthetic thyroid slightly decreases relative to SSRC. UCI thyroid improves stress retention with greater proximity distance. Minimax regret is shortlist-relative, not a physiological or causal measure. Recurrence categorical counterfactuals were not attempted.

## Fixed low-confidence flags
Pooled counts over dependent repeated test splits, not unique individuals. Accepted = not flagged. Error among retained is conditional.
| Dataset | Model | Not flagged n / total | All error | Retained error | Errors flagged | Confidence-only retained error |
|---|---|---:|---:|---:|---:|---:|
| Synthetic thyroid | lr | 1093/1495 | 17.6% | 11.3% | 53.2% | 13.7% |
| Synthetic thyroid | rf | 1051/1495 | 19.0% | 12.5% | 53.9% | 14.3% |
| Synthetic thyroid | et | 1001/1495 | 18.2% | 11.5% | 57.7% | 14.4% |
| Synthetic oncology | lr | 904/1497 | 27.3% | 18.1% | 59.9% | 20.6% |
| Synthetic oncology | rf | 887/1497 | 28.5% | 20.2% | 58.1% | 21.1% |
| Synthetic oncology | et | 884/1497 | 28.5% | 18.7% | 61.3% | 20.9% |
| UCI thyroid | lr | 225/260 | 5.4% | 3.1% | 50.0% | 4.4% |
| UCI thyroid | rf | 233/260 | 5.8% | 2.6% | 60.0% | 4.0% |
| UCI thyroid | et | 214/260 | 5.8% | 1.4% | 80.0% | 3.6% |
| UCI recurrence | lr | 125/348 | 30.2% | 23.2% | 72.4% | 24.3% |
| UCI recurrence | rf | 166/348 | 24.4% | 20.5% | 60.0% | 20.4% |
| UCI recurrence | et | 171/348 | 25.6% | 19.9% | 61.8% | 22.3% |

## Paired model evaluation
Means of differences across 5 runs; same test observations per pair. Positive accuracy favors A, negative Brier delta favors A; no significance or selection claim.
| Cohort | A / B | Accuracy delta | Disagreement | Brier delta |
|---|---|---:|---:|---:|
| Synthetic thyroid | lr / rf | +0.014 | 7.0% | -0.019 |
| Synthetic thyroid | lr / et | +0.006 | 6.5% | -0.011 |
| Synthetic thyroid | rf / et | -0.008 | 4.5% | +0.008 |
| Synthetic oncology | lr / rf | +0.012 | 11.2% | -0.009 |
| Synthetic oncology | lr / et | +0.011 | 10.0% | -0.004 |
| Synthetic oncology | rf / et | -0.001 | 6.3% | +0.004 |
| UCI thyroid | lr / rf | +0.004 | 3.5% | +0.012 |
| UCI thyroid | lr / et | +0.004 | 2.7% | +0.012 |
| UCI thyroid | rf / et | +0.000 | 2.3% | +0.000 |
| UCI recurrence | lr / rf | -0.056 | 14.9% | +0.044 |
| UCI recurrence | lr / et | -0.045 | 14.9% | +0.043 |
| UCI recurrence | rf / et | +0.011 | 2.9% | -0.000 |

## Reproducibility
Exact data hashes/attribution, all row-level aggregate records, test results and release hashes included. To repeat: `node tests/research_benchmark.js`, `python tests/verify_research.py`, `node --test tests/engine.test.js tests/ui.test.js`. See docs/BUILD_AND_VERIFY.md to rebuild portable release.

## Limits
Historical data are small and potentially shifted; reused records, repeated splits and row-disjoint calibration can introduce dependence. Counterfactuals are numeric mathematical changes, not medical actions. Reliability flags are fixed research rules and do not guarantee safe predictions; retained-error reduction can result from rejecting hard records. The full development provenance is documented separately; independent reviewer, personal human-authored contributions, actual Windows run, publication/DOI, authorship/ownership determination, CIPO submission/certificate remain pending.
