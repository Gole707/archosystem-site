# W3-R03A.2: Browser qualification
The branch-only push workflow checks out the exact triggering commit, serves the
repository on an ephemeral 127.0.0.1 port and executes Chromium with software
WebGL. No Pages deployment, write token, secrets or public preview server.
Screenshots and JSON receipts are uploaded as Actions artifacts (public repo;
never include private material). Tests are a smoke gate, not human visual
approval, physical-device testing or a security/accessibility certification.
The workflow installs a fixed Playwright version; package transitive dependencies
and runner image are not independently locked. Browser evidence is retained for
14 days. A failed test must not be represented as a pass.

From a checkout with Python and Playwright installed:
python explore/validate.py
python explore/qa/browser.py

View Actions runs for the lab branch and download the artifact for the exact SHA.
