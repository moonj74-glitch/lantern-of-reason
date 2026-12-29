# v0.8.14 test results (Claude, Opus 5.6, 2026-12-24)

**Offline play** (the Round 6 reviews listed it as missing). After one visit to the website the game opens with no connection, on a
very slow one (after 3 seconds) and while the website answers "busy". The newest page is always asked for first, so a new version is
shown at the first visit after it is published. Only the page itself is kept; saves are never read or changed, and copies kept by
other games on the same website are left alone. The page's security line allows a worker from its own address only (`worker-src
'self'`); nothing else in it changed.

**Checks (Linux, Chromium, made-up player, a test website on the same computer):** `tests/offline.py` 12 of 12; on v0.8.13 it fails
(no copy is kept). `smoke.py` and `december14.py` pass.

**Not checked:** Safari, a real iPhone, the real website. Offline play starts only when `sw.js` is published beside `index.html`.
