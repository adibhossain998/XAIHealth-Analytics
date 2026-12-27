# Build and verify the browser edition

Run at the repository root:

```sh
python build/build_html.py
node --test tests/engine.test.js tests/ui.test.js
python tests/verify_research.py
```

The browser builder performs HTML/CSS/JavaScript concatenation only. It does not execute or compile the native launcher. The expected HTML hash is in validation/build_manifest.json. Check actual browser behavior on your device, without overriding security warnings.

The original native launcher sources and earlier native build logs are retained for development provenance only. Do not rebuild or distribute it until the reported security warning is investigated. Historical static PE checks do not establish malware safety or real Windows runtime operation. Independent and clinical validation remain separate.
