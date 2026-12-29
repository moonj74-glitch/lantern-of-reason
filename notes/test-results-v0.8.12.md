# v0.8.12 test results (Claude, Opus 5.6, 2026-12-23)

Found by: the PC seat's night run 10 on Windows (the covered piece); the new test itself (the lost Next button).

**1. The last piece was half covered on a 320 x 568 phone.** While pieces are left, the theatre now keeps at least 72 px free under
the pinned sentence. If there is less, the speech bubble gets smaller and drops its aside; if that is not enough, the instruction is
hidden once a first piece has been placed. Nothing changes when there is room.

**2. A quick player could lose the Next button.** In scene 1 the game waits 0.7 seconds before it shows a move. A player who finished
the step, or the scene, before that lost the button when the demonstration started, and could only close the theatre.

**Checks (Linux, Chromium, made-up player):** `tests/theatre_room.py` (new): 6 of 6 scenes keep 60 px or more, in normal letters and in
wider ones that stand in for Windows'. On v0.8.11 it stops at the lost button; played slowly (`LR_PACE=1300`) 3 of 6 scenes have too
little room (1 to 55 px). `theatre.py`, `theatre_layout.py` (three sizes), `bridge.py`, `forge.py`, `cistern.py`, `arch.py`,
`december14.py`, `smoke.py` and the four quick checks pass.

**Not checked:** Windows, a real phone, Safari.
