"""Compile readable LLVM IR to AMD64 Windows COFF using LLVM's public C API.

The emitter requires the LLVM 19 shared library. It deliberately does not
download any compiler or dependency.
"""
import argparse
import ctypes as C
import ctypes.util
from pathlib import Path

def compile_ir(source, output):
    dll = ctypes.util.find_library("LLVM-19") or "libLLVM-19.so"
    lib=C.CDLL(dll)
    def fn(name, return_type, *argtypes):
        f=getattr(lib,name); f.restype=return_type; f.argtypes=argtypes; return f
    P=C.c_void_p; S=C.c_char_p; I=C.c_int
    for name in ["LLVMInitializeX86TargetInfo","LLVMInitializeX86Target","LLVMInitializeX86TargetMC","LLVMInitializeX86AsmPrinter"]:
        fn(name,None)()
    context=fn("LLVMContextCreate",P)()
    raw=Path(source).read_bytes()
    buf=fn("LLVMCreateMemoryBufferWithMemoryRangeCopy",P,S,C.c_size_t,S)(raw,len(raw),b"input")
    module=P(); error=S()
    if fn("LLVMParseIRInContext",I,P,P,C.POINTER(P),C.POINTER(S))(context,buf,C.byref(module),C.byref(error)):
        raise RuntimeError(error.value.decode())
    target=P()
    triple=b"x86_64-pc-windows-msvc"
    if fn("LLVMGetTargetFromTriple",I,S,C.POINTER(P),C.POINTER(S))(triple,C.byref(target),C.byref(error)):
        raise RuntimeError(error.value.decode())
    machine=fn("LLVMCreateTargetMachine",P,P,S,S,S,I,I,I)(target,triple,b"x86-64",b"",2,0,0)
    if not machine: raise RuntimeError("Target machine unavailable")
    if fn("LLVMTargetMachineEmitToFile",I,P,P,S,I,C.POINTER(S))(machine,module,str(output).encode(),1,C.byref(error)):
        raise RuntimeError(error.value.decode())
    fn("LLVMDisposeTargetMachine",None,P)(machine)
    fn("LLVMDisposeModule",None,P)(module)
    fn("LLVMContextDispose",None,P)(context)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("source");p.add_argument("output");a=p.parse_args();compile_ir(a.source,a.output)
