"""Generate the offline HTML and cross-compile the Windows AMD64 executable.

Linux build prerequisites: Python 3, libLLVM 19, GNU binutils ld/objdump.
No Windows DLLs or proprietary SDK files are shipped. The import libraries
are generated from temporary stub definitions solely for linker metadata.
The operating system's actual DLLs supply the APIs at runtime.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import tempfile
from llvm_emit import compile_ir

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/"src"
DIST=ROOT/"dist"
VERSION="1.0.3"
IMPORTS={
    "KERNEL32.dll":["GetTempPathW","GetTempFileNameW","DeleteFileW","CreateFileW","WriteFile","CloseHandle","ExitProcess"],
    "SHELL32.dll":["ShellExecuteW"],
    "USER32.dll":["MessageBoxW"],
}

def command(*args,**kwargs):
    return subprocess.run(args,check=True,text=True,**kwargs)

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

def words(s):
    data=s.encode("utf-16-le")+b"\0\0"
    return len(data)//2,",".join("i16 "+str(int.from_bytes(data[i:i+2],"little")) for i in range(0,len(data),2))

def main():
    DIST.mkdir(exist_ok=True)
    payload=standalone()
    html_path=DIST/"XAIHealthAnalytics.html"
    html_path.write_bytes(payload)
    title_len,title_words=words("XAIHealth Analytics")
    message_len,message_words=words("The offline application could not be opened. Open the companion XAIHealthAnalytics.html in a modern browser, or confirm that a default browser and writable temporary folder are available.")
    ir=(ROOT/"build/launcher.ll.in").read_text()
    for key,val in {"PAYLOAD_LEN":len(payload),"PAYLOAD_BYTES":"".join(f"\\{b:02X}" for b in payload),
                    "TITLE_LEN":title_len,"TITLE_WORDS":title_words,"MESSAGE_LEN":message_len,"MESSAGE_WORDS":message_words}.items():
        ir=ir.replace("{{"+key+"}}",str(val))
    with tempfile.TemporaryDirectory(prefix="xai-cbuild-") as td:
        work=Path(td)
        launcher=work/"launcher.ll";launcher.write_text(ir,encoding="utf-8")
        obj=work/"launcher.obj";compile_ir(launcher,obj)
        libs=[]
        for dll,names in IMPORTS.items():
            source=work/(dll+".ll");objstub=work/(dll+".obj");lib=work/("lib"+dll+".a")
            source.write_text('target triple = "x86_64-pc-windows-msvc"\n'+"\n".join(f"define dllexport void @{name}() {{ ret void }}" for name in names))
            compile_ir(source,objstub)
            # Never distribute these temporary stubs.
            command("ld","-mi386pep","--shared","--no-insert-timestamp","--out-implib",str(lib),"--entry","0","-o",str(work/dll),str(objstub),capture_output=True)
            libs.append(str(lib))
        exe=DIST/"XAIHealthAnalytics.exe"
        command("ld","-mi386pep","--subsystem","windows:6.0","--entry","mainCRTStartup",
            "--dynamicbase","--nxcompat","--no-insert-timestamp","--strip-all","-o",str(exe),str(obj),*libs)
    binary=exe.read_bytes()
    assert binary[:2]==b"MZ" and payload in binary
    info=command("objdump","-p",str(exe),capture_output=True).stdout
    assert "PE32+" in info and "ShellExecuteW" in info and "WriteFile" in info
    for dll,names in IMPORTS.items():
        assert dll in info and all(name in info for name in names)
    manifest={"version":VERSION,"target":"Windows x86-64 PE32+ GUI","windows_runtime_status":"Not executed on Windows in this Linux environment.",
              "build_tools":{"python":__import__("sys").version.split()[0],"LLVM":"19 C API",
              "ld":command("ld","--version",capture_output=True).stdout.splitlines()[0]},
              "files":[{"file":p.name,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()} for p in [exe,html_path]]}
    (ROOT/"validation"/"pe_inspection.txt").write_text(info)
    (ROOT/"validation"/"build_manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    print(json.dumps(manifest,indent=2))

if __name__=="__main__":
    main()
