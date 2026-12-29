# Mission 1 text as it was in v0.8.6

`content.js` here is `src/content.js` exactly as committed in v0.8.6 (8a6a5a8), before v0.8.7 brought the Academy toys into Mission 1's hearings and trimmed its longest lines. To restore the original Mission 1 text, copy it back over `src/content.js` (or take the file from git: `git show 8a6a5a8:src/content.js`), then run `py build.py` and `node tests/check_content.js`. The engine's story-toy support does nothing when no choice carries a `toy`, so the old text runs unchanged on the new engine.
