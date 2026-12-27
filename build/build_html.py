"""Rebuild the stand-alone browser application without compiling native code."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/"src"
DIST=ROOT/"dist"

def standalone():
    html=(SRC/"index.html").read_text(encoding="utf-8")
    css=(SRC/"style.css").read_text(encoding="utf-8")
    engine=(SRC/"engine.js").read_text(encoding="utf-8")
    app=(SRC/"app.js").read_text(encoding="utf-8")
    research=(SRC/"public_results.js").read_text(encoding="utf-8")
    html=html.replace('<link rel="stylesheet" href="style.css">',"<style>\n"+css+"\n</style>")
    html=html.replace('<script defer src="engine.js"></script>\n<script defer src="public_results.js"></script>\n<script defer src="app.js"></script>',"")
    html=html.replace("</body>","<script>\n"+engine+"\n</script>\n<script>\n"+research+"\n</script>\n<script>\n"+app+"\n</script>\n</body>")
    html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'">')
    if 'src="public_results.js"' in html or 'src="engine.js"' in html or 'src="app.js"' in html or 'href="style.css"' in html:
        raise RuntimeError("Standalone HTML still has separate assets.")
    return html.encode("utf-8")

if __name__=="__main__":
    DIST.mkdir(exist_ok=True)
    (DIST/"XAIHealthAnalytics.html").write_bytes(standalone())
    print("Browser HTML built.")
