from pathlib import Path
import json
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.utils import simpleSplit

root=Path(__file__).resolve().parents[1]
s=json.loads((root/'validation/research_summary.json').read_text())
out=root/'validation/XAIHealth-Analytics-v1.0.0-Research-Evidence-and-Guide.pdf'
c=canvas.Canvas(str(out),pagesize=letter)
c.setTitle("XAIHealth Analytics v1.0.0 | Internal research evidence")
c.setAuthor("AI-assisted report prepared for Adib Hossain")
W,H=letter; M=46; TW=W-2*M
ink=HexColor('#172937'); muted=HexColor('#536778'); teal=HexColor('#097F78'); light=HexColor('#E9F5F3'); line=HexColor('#D5E2E7'); amber=HexColor('#8E5624'); bg=HexColor('#F1F5F7')
pstyle=ParagraphStyle('body',fontName='Helvetica',fontSize=10.5,leading=15,textColor=ink)
small=ParagraphStyle('small',fontName='Helvetica',fontSize=9,leading=13,textColor=muted)
names={'thyroid':'Simulated thyroid','oncology':'Simulated oncology','uci_new_thyroid':'UCI thyroid','uci_breast_recurrence':'UCI breast recurrence'}
models={'lr':'LR','rf':'RF','et':'ET'}

def para(t,y,w=TW,x=M,style=pstyle):
    p=Paragraph(t,style); _,h=p.wrap(w,700);p.drawOn(c,x,y-h);return y-h
def text(t,x,y,size=11,color=ink,bold=False):
    c.setFont('Helvetica-Bold' if bold else 'Helvetica',size);c.setFillColor(color);c.drawString(x,y,t)
def section(t,y):
    text(t,M,y,14,teal,True);return y-20
def page(n,title,sub):
    c.setFillColor(ink);c.rect(0,H-8,W,8,fill=1,stroke=0)
    text('XAIHEALTH ANALYTICS / v1.0.0',M,H-39,10,teal,True)
    text(title,M,H-78,25,ink,True)
    para(sub,H-92,style=small)
    c.setStrokeColor(line);c.line(M,43,W-M,43)
    text('INTERNAL EVALUATION  |  25 DEC 2026  |  AI-ASSISTED',M,28,8,muted,True)
    c.setFont('Helvetica',8);c.setFillColor(muted);c.drawRightString(W-M,28,f'{n} / 6')
    return H-135
def finish():c.showPage()
def note(t,y):
    p=Paragraph(t,pstyle);_,h=p.wrap(TW-24,700)
    c.setFillColor(light);c.roundRect(M,y-h-21,TW,h+20,7,fill=1,stroke=0)
    p.drawOn(c,M+12,y-h-10);return y-h-32

y=page(1,'Research evidence and handover','AI-assisted software release for Adib Hossain | Internal evaluation only | Canada copyright preparation')
for i,(value,label) in enumerate([('60','Model-run records'),('270','Three-way scenarios'),('26/26','Automated checks')]):
    w=(TW-20)/3;x=M+i*(w+10);c.setFillColor(light);c.roundRect(x,y-76,w,76,8,fill=1,stroke=0);text(value,x+12,y-35,27,teal,True);text(label,x+12,y-56,10,ink)
y-=100
y=section('Four implemented extensions',y)
for t in [
'<b>Counterfactual:</b> minimax normalized regret for proximity, target support and local stability from the same finite valid shortlist. Three-way comparison, plus joint stress evaluation excluded from ranking.',
'<b>Reliability:</b> fixed low-confidence rule using probability, score margin and prediction-set ambiguity. Reports reason counts, class support and conditional errors.',
'<b>Analytical functions:</b> paired classifier comparison on identical held-out observations. 60 paired comparison records and detailed CSV outputs.',
'<b>Methodology:</b> documented AI-drafted experimental plan written before execution; five new seeds and complete internal benchmark.']:
    y=para(t,y)-10
y=section('Release verification and evidence status',y-8)
y=note('Windows x64 EXE generated twice with identical SHA-256. Static PE checks, 26 automated engine/mock-DOM tests and record integrity checks passed. Graphical browser test could not start because the Linux Chromium binary was missing; real Windows runtime and screenshots remain pending.',y)
para('Personal human-authored additions, independent reviewer findings, copyright eligibility/ownership and CIPO registration remain pending. No clinical validity, new scientific discovery, or personal authorship of generated software is asserted.',y,style=small)
finish()

y=page(2,'Experimental design','Five new fixed seeds (101, 202, 303, 404, 505); reused historical datasets, not a new independent external cohort.')
y=section('Cohorts and pipeline',y)
for t in [
'<b>Synthetic thyroid and oncology:</b> 1,200 fictional observations per cohort per seed.',
'<b>UCI new-thyroid:</b> 215 historical rows and 5 numerical measurements; three labels.',
'<b>UCI breast recurrence:</b> 286 historical rows; categorical predictors, train-only encoding, irradiation omitted. Recorded recurrence label, not treatment effect.']:
    y=para(t,y)-9
y-=8
boxes=[('Training','~60%'),('Temperature','part of ~15%'),('Conformity','part of ~15%'),('Test','~25%')]
bw=(TW-21)/4
for i,(label,desc) in enumerate(boxes):
    x=M+i*(bw+7);c.setFillColor(bg);c.roundRect(x,y-53,bw,53,5,fill=1,stroke=0);text(label,x+8,y-19,10,ink,True);text(desc,x+8,y-36,9,muted)
y-=68
y=para('Fixed LR, RF and ET configurations. Identical public predictor vectors grouped before train/calibration/test split; calibration subpartitions row-disjoint, not guaranteed duplicate-group-disjoint. Historical repeated test records are dependent. No inferential significance or clinical generalization asserted.',y)-14
y=section('Pre-specified diagnostic rules',y)
y=para('Flag if top probability is below 65%, top-two margin below 15%, or prediction set is not an agreeing singleton. Report overlapping reasons, accepted/error counts and null ratios when denominators are empty. Set coverage nominal 90%, empirical only. Pair all three model combinations, measuring same-record accuracy and Brier differences.',y)-12
y=section('Data attribution',y)
para('UCI Thyroid Disease (Quinlan, 1986), DOI 10.24432/C5D010; UCI Breast Cancer (Zwitter &amp; Soklic, 1988), DOI 10.24432/C51P4M; both CC BY 4.0. Full dataset attribution, hashes, inherited methods and v0.4 protocol are included in the release.',y,style=small)
finish()

y=page(3,'Counterfactual compromise','Same valid shortlist; 90 attempts per numerical cohort, 270 in total. All sampled attempts had feasible candidates.')
y=section('Target retained in objective-excluded joint stress grid',y)
for a in s['counterfactual_summary']:
    text(names[a['dataset']],M,y,11,ink,True)
    for j,k in enumerate(['baseline_joint','enhanced_joint','balanced_joint']):
        yy=y-19-j*19;v=a[k];text(['Baseline','SSRC','Balanced'][j],M,yy,9,muted)
        x=M+78;w=TW-137;c.setFillColor(bg);c.roundRect(x,yy-3,w,9,4,fill=1,stroke=0);c.setFillColor([HexColor('#8B9CA8'),HexColor('#6295A5'),teal][j]);c.roundRect(x,yy-3,w*v,9,4,fill=1,stroke=0);text(f'{v:.1%}',x+w+12,yy,10,ink,True)
    y-=81
y=section('Balanced vs. SSRC trade-offs',y)
xx=[M+7,M+167,M+278,M+386]
c.setFillColor(ink);c.rect(M,y-24,TW,24,fill=1,stroke=0)
for x,t in zip(xx,['Cohort','SSRC regret','Balanced regret','Distance delta']):text(t,x,y-15,9,white,True)
y-=24
for a in s['counterfactual_summary']:
    c.setFillColor(bg);c.rect(M,y-24,TW,24,fill=1,stroke=0)
    vals=[names[a['dataset']],f"{a['enhanced_regret']:.3f}",f"{a['balanced_regret']:.3f}",f"{a['balanced_vs_enhanced_distance']:+.3f}"]
    for x,t in zip(xx,vals):text(t,x,y-15,9,ink)
    y-=24
y-=12
note('Minimax regret is optimized and thus expected to decrease. Joint stress retention is mixed: slightly worse on simulated thyroid, marginally better on simulated oncology, higher on historical UCI thyroid at greater distance cost. Not independent evidence, clinical plausibility, causation or novelty.',y)
finish()

y=page(4,'Reliability and model results','Pooled repeated-record counts for fixed flag diagnostic. Conditional retained error is not a global improvement.')
cols=[M+6,M+140,M+186,M+268,M+341,M+416,M+470]
c.setFillColor(ink);c.rect(M,y-25,TW,25,fill=1,stroke=0)
for x,t in zip(cols,['Cohort','Model','Macro F1','Retained n','All error','Ret. error','Flag capture']):text(t,x,y-16,8,white,True)
y-=25
for i,(m,a) in enumerate(zip(s['summary'],s['confidence_summary'])):
    assert m['dataset']==a['dataset'] and m['model']==a['model']
    c.setFillColor(light if i%3==0 else (white if i%2 else bg));c.rect(M,y-24,TW,24,fill=1,stroke=0)
    f=lambda z:'N/A' if z is None else f'{z:.1%}'
    vals=[names[a['dataset']] if i%3==0 else '',models[a['model']],f"{m['macro_f1']:.3f}",f"{a['accepted']}/{a['total_test_records']}",f(a['overall_error']),f(a['accepted_error']),f(a['error_capture'])]
    for x,t in zip(cols,vals):text(t,x,y-15,8.3,ink,i%3==0)
    y-=24
y-=16
y=para('Retained = not flagged. Flag capture = fraction of errors flagged. Pooled counts include repeated historical observations; accepted and flagged labels are research terminology only. Full confidence-only comparisons, class supports and raw run records included.',y,style=small)-13
y=section('Paired model analysis',y)
# show one pair per cohort compactly; full 12 in MD and JSON
for a in [r for r in s['paired_model_summary'] if r['a']=='lr' and r['b']=='rf']:
    y=para(f"<b>{names[a['dataset']]}:</b> LR minus RF accuracy {a['mean_accuracy_delta']:+.3f}, disagreement {a['mean_disagreement']:.1%}, Brier delta {a['mean_brier_delta']:+.3f}.",y)-5
para('Positive accuracy delta favors A; negative Brier delta favors A. Descriptive, same-record differences. No significance or winner selection claim. All three pairs per cohort included in JSON/CSV.',y,style=small)
finish()

y=page(5,'Step-by-step: run and preserve','Windows acceptance has not been performed. Preserve unchanged v1.0.0 as the AI-assisted baseline.')
for title,body in [
('1. Extract and run','Download the ZIP, choose Extract All, open the dist subfolder, and double-click XAIHealthAnalytics.exe on a Windows x64 computer. The unsigned launcher opens the offline interface in your default browser. If blocked, use XAIHealthAnalytics.html instead; do not bypass security.'),
('2. Capture genuine evidence','Choose thyroid, seed 101, 1,200 records. Run and capture the Overview, Explanation Lab (three ranks), Reliability &amp; Audit and Research Benchmark. Repeat for oncology. Export JSON, CSV and case JSON. Complete the Windows acceptance form with real observations only.'),
('3. Verify and archive','Open PowerShell in the project folder and run <b>Get-FileHash .\\dist\\XAIHealthAnalytics.exe -Algorithm SHA256</b>. Compare the exact hash with validation/build_manifest.json. Keep the clean archive untouched.'),
('4. Save private GitHub history','Clone your private repository in GitHub Desktop. Copy the release files into the correct branch without changing existing .git history. Review and commit as AI-assisted v1.0.0; push and save actual date, hash and diff. The assistant did not push to GitHub.'),
('5. Start a personal branch','For genuine later human work, create a separate branch and install Node.js and your preferred editor. Run the supplied tests before editing. Keep your own design notes and preserve the baseline.')]:
    y=section(title,y);y=para(body,y)-16
para('Detailed commands, acceptance forms, and evidence filing instructions are in evidence/USER_NEXT_STEPS.md, docs/BUILD_AND_VERIFY.md and evidence/CONTRIBUTION_WORKBOOK.md.',y,style=small)
finish()

y=page(6,'Personal contribution and CIPO','Required distinction: AI-assisted work, genuinely human-created expression, independent review, and legal registration are separate matters.')
for title,body in [
('1. Make a genuine personal extension','Write your own design for a reliability rule, counterfactual constraint, or analytical diagnostic before coding. Implement personally authored expression, write tests for successful and boundary/failure cases, and record real date, file/function, reasoning, changes, assistance and results. No fixed percentage establishes copyright.'),
('2. Document your own methodology','Use your research publications to motivate your own hypothesis, methods, evaluation metrics and limitations. Draft personally and retain dated revisions. Run the actual tests and preserve favorable and unfavorable results.'),
('3. Obtain independent evaluation','Send the genuine release and prepared request to a qualified independent researcher. Have them reproduce and critique code and results, disclose conflicts, and write their own findings. This is additional research evidence, not a CIPO requirement.'),
('4. Review Canada-only eligibility','Identify actual human-author and owner rights, university or contractual obligations, and third-party permissions with a Canadian IP adviser. When accurate eligibility and statutory declaration are established, apply through CIPO as appropriate (computer programs are literary works). No application submitted or certificate obtained.'),
('5. Preserve the actual version','Keep the copyright registration record (if obtained), source code, hashes, real human contributions, genuine review findings and relevant application records together. Do not label AI-generated implementation as your personal authorship.')]:
    y=section(title,y);y=para(body,y)-14
para('Official CIPO: ised-isde.canada.ca/site/canadian-intellectual-property-office/en/guide-copyright. Full official filing links and readiness conditions are in evidence/CIPO_REGISTRATION_GUIDE.md.',y,style=small)
finish();c.save();print(out)
