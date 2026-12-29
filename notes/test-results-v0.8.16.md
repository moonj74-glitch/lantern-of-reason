# v0.8.16 test results (Claude, Opus 5.6, claude-opus-5-6, 2026-12-26)

Repairs from the December 26 code check. The save format is unchanged; two new flags (`timingBy: firstcase`, `estimateShown`) are plain flags.

- `node tests/code_check.cjs`: 22 of 22; 20 of them fail on v0.8.15, two check what must not change. Made-up players, Linux, Chromium.
- `check_content.js` OK (731 nodes), `backup-unit.js` 377, `academy_content.js` OK, `old-saves-node.js` 25 of 25. One old-save check was changed on purpose: a save from before missions can now be backed up.
- The Cistern repair (a lid left from the try before) has no check of its own.

## New story words, for Jason to read

- Fenn, after "Fear and a scapegoat": "A trick? The pumps are still broken!"
- After naming post hoc without a timing clue: "The right name for it. But nothing you showed him was about timing, so the label had to stand on its own. After evidence, it would have helped people remember."
- Mission 2, a crew ruling with no written standard: title "A Promise, Not in Writing"; "The cistern is being sealed, and the money came from where it was always meant to. Nobody wrote down what "clean" means." Oren: "A good crew, and the right money. I wish we had written down what "clean" means."
- Mission 2, the guild's bid as written, Master Lisle: "As written, then. The water will run clear. You have the Guild's word on it."
- Mission 8, for a player who denied Hale's criticism: "You showed that the second doesn't follow from the first."; "First you wouldn't grant the criticism, which was right; now you grant the conclusion, which it doesn't support."; "The record shows it failed Lowmarket, and you asked for it back unchanged."
- Mission 7's record: "Oren: not asked".

Not checked: Windows, Safari, a real phone, sound by ear, a person playing.
