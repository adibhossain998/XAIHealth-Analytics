"""Static examination of the delivered Windows file, not Windows execution."""
from pathlib import Path
import hashlib
import struct
import json
import subprocess

root=Path(__file__).resolve().parents[1]
exe=root/"dist/XAIHealthAnalytics.exe"
html=root/"dist/XAIHealthAnalytics.html"
binary=exe.read_bytes()
assert binary[:2]==b"MZ"
offset=struct.unpack_from("<I",binary,0x3c)[0]
assert binary[offset:offset+4]==b"PE\0\0"
machine=struct.unpack_from("<H",binary,offset+4)[0]
magic=struct.unpack_from("<H",binary,offset+24)[0]
subsystem=struct.unpack_from("<H",binary,offset+24+68)[0]
dllchars=struct.unpack_from("<H",binary,offset+24+70)[0]
assert machine==0x8664 and magic==0x20b and subsystem==2
assert dllchars & 0x40 and dllchars & 0x100 # ASLR, NX
assert html.read_bytes() in binary
imports=subprocess.check_output(["objdump","-p",str(exe)],text=True)
assert set(line.split("DLL Name:")[1].strip().upper() for line in imports.splitlines() if "DLL Name:" in line)=={"KERNEL32.DLL","SHELL32.DLL","USER32.DLL"}
m=json.loads((root/"validation/build_manifest.json").read_text())
for entry in m["files"]:
    raw=(root/"dist"/entry["file"]).read_bytes()
    assert len(raw)==entry["bytes"] and hashlib.sha256(raw).hexdigest()==entry["sha256"]
print("PE validation passed: DOS/PE signature; AMD64, PE32+, GUI subsystem; ASLR/NX flags; expected OS imports; exactly embedded HTML; manifest hashes.")
print("Windows runtime execution NOT performed.")
