# XAIHealth Analytics [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25676055.svg)](https://doi.org/10.5281/zenodo.25676055)

Offline explainable AI and predictive healthcare analytics research prototype. This repository snapshot contains the source code, standalone browser release, build tools, test scripts, research datasets and technical validation records. The original full Version 1.0 archive includes additional private documentation.

Development credit is supplied in [a separate PDF](evidence/AI_USAGE_DISCLOSURE.pdf). The display name is version-neutral; technical release metadata safeguards reproducibility.

## Run in your browser
1. Extract the repository package. Open `dist/XAIHealthAnalytics.html` in Edge or Chrome if your security software permits the download.
2. No native executable is included in this browser-only distribution. No software installation is required.
3. Follow [the user manual](docs/USER_MANUAL.md). The earlier native package is not for distribution while its reported security warning is unresolved.

## Research features
- Thyroid disease-pattern and oncology classification research, including synthetic demonstrations and separate historical public datasets.
- Logistic regression, random forest and extra trees; model comparison and uncertainty/reliability audits.
- Counterfactual explanation with baseline, support-and-stability and balanced-regret rankings.
- Reproducible internal tests, model results, class-level evaluation and aggregate exports.

## Research publications
- Alam et al. (2026), *IEEE Access*. [Thyroid disease diagnosis and counterfactual XAI](https://doi.org/10.1109/ACCESS.2026.3663497).
- Hossain et al. (2026), *Digital Health*, 12, 20552076261470185. [Predicting cancer treatment outcomes using machine learning enabled clinical decision support systems](https://doi.org/10.1177/20552076261470185). Published July 20, 2026.

The publications inform the research themes; this software uses its own exploratory models and evaluation.

## Repository contents
| Folder | Contents |
|---|---|
| src | Complete software source |
| dist | Standalone browser HTML (no EXE) |
| build | Build and report scripts |
| docs | Architecture, build, verification and user manual |
| research | Experimental protocols, methodology and dataset provenance |
| datasets | Licensed historical research inputs and attribution |
| tests | Automated tests, benchmark and verification scripts |
| validation | Version 1.0 internal benchmark outputs, build manifest and actual run logs |
| evidence | Development provenance and blank technical acceptance/demo guidance, not personal legal records |

See [verification report](validation/VERIFICATION_REPORT.md) for actual results and limitations. The 26 automated checks and 60 model-run records are from the Version 1.0.3 internal reproduction of the Version 1.0 study, not independent scientific review. Archived historical version reports and private application/contribution records remain in the full release archive kept separately. The separate Phase 2/3 research extension is not integrated into the Version 1.0 executable and is not part of this upload.

## Reproducibility
Run the commands in [Build and verification](docs/BUILD_AND_VERIFY.md) from the repository root. The manifest is [evidence/SHA256SUMS.txt](evidence/SHA256SUMS.txt), for the exact files supplied in this snapshot before any user changes.

## Intended use and rights
Research and education only. No clinical diagnosis, patient-specific treatment recommendation, or clinical validation is claimed. Keep dataset attribution and third-party notices. No software distribution licence or copyright-ownership declaration is asserted by this repository. Review rights and obligations before any public release. Do not commit patient records, sensitive legal records, personal signatures, or credentials. Record future contributions and commits accurately.
