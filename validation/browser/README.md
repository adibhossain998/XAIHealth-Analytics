## Browser acceptance
The adjacent browser_run.txt is a preserved earlier graphical-test attempt; the installed Chromium launcher had no executable binary. No graphical or Windows runtime test was performed for v1.0.3. Run the optional browser test on a machine with a working Chromium installation and the user acceptance checklist on Windows.

Graphical runtime attempt, v0.4.0, 2026-12-25. Playwright attempted to start system Chromium but the wrapper points to a missing executable. The browser never launched; no screenshot, actual UI test or runtime success is asserted. browser_run.txt is the actual recorded error output (terminal color stripped). tests/browser_test.js may be rerun in a compatible environment. Automated mock-DOM functionality is separate and passed.
