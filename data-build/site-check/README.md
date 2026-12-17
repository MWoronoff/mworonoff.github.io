# Pre-publish site check

Run before every publish, against a local copy of the site (`python3 -m http.server 8770` from the repo root):

    python3 loadcheck.py http://localhost:8770/     # every page, both views: errors, stuck loading, undefined/NaN
    FULL=1 TAG=a python3 flows.py home-services,auto # per analyzer: each level, Trade area exports, Plan, proposal PPTX/PDF, Full presentation

Needs Playwright and Chrome. Any FAIL line stops the publish.
