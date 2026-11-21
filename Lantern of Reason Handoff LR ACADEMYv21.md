# Lantern of Reason — handoff after v0.8.2, the Cistern

LR ACADEMYv21

**To the receiving AI:** begin your first reply with `LR ACADEMYv21` and then `Received by: [your actual AI/service name]`. Then do the "First steps" in section 6 in that same reply. Don't change game code until Jason gives you a task.

---

## 1. What happened since LR ACADEMYv20

- The repository was cloned onto Jason's Windows computer (`C:\Users\jason\Claude-Plugin-Test\lantern-of-reason`, `core.autocrlf=false`). `py build.py` reproduced the tested v0.8.1 build byte for byte (sha256 `cb3c2369…`).
- Jason asked (2026-11-21) for the game to be made as good as it can be, using ChatGPT, Vibe and Perplexity alongside. The next planned item was step 2's third toy, **validity as a leak to find**. It is now built: **v0.8.2, the Cistern.**
- ChatGPT critiqued the design before building (prompt label `LR LEAK-PLANv1`). Adopted: a won't-pour names the false premise; "holds" never counts as proof; "sealed" must be earned and is explained where it is called; the cat leak uses a second, black cat as the witness for "some"; no outcome may lean on an empty group. Not adopted (left for later): letting the player flip one badge to make a leak.
- Vibe polished the wording (`LR CISTERN-POLISHv1`). Adopted two of four suggestions; "Not as you said" was kept for consistency with the other toys.
- Perplexity was not used.

## 2. Where everything is

- **Branch `claude/lantern-v082-cistern`**, from `claude/lantern-v081-arch`. Not merged, not deployed. Game source commit: 4381ad4.
- **Tested build sha256:** `2660873940461941a9506f4a3eb04e5b17ebd70dcf78bb03f13bf027c9837ad6`.
- `main` and every earlier branch are untouched. The v0.6.6 rollback branch is kept.
- The owner record is `CLAUDE.md` (new: "The Cistern (v0.8.2 rules)", the Windows test note, Releases, Next steps). The test receipt is `notes/test-results-v0.8.2.md`.

## 3. What the Cistern is

The Argument Workshop's last bench (id `validity`, four steps, skill `validity`, card Valid Isn't True; saves and backups mean what they meant). An argument is a stone vessel. The player picks a situation (who is there and everything true of them), says what pouring it will do, and watches:

- **Won't pour:** a premise is false there, so it tests nothing. A lid closes, marked with that premise.
- **Holds:** premises and conclusion true.
- **Leaks:** every premise true, the conclusion false. A crack opens: the argument is invalid.

The player calls each vessel **sealed** or **it leaks**. A leak settles it. "Sealed" is earned: Mira pours every way of making the conclusion false, and each breaks a premise (confirmed by the exact evaluator). Wrong guesses and wrong calls are played out and explained. A sealed vessel also says whether it is sound.

Steps: fish and cat (Mira demonstrates on the fish; the cat is yours) → dragon and swimmer (help) → salmon, students, squares (help after one miss; the salmon vessel is sound) → the poets (help after two).

## 4. Tests on the frozen build

PARTIAL (2026-11-21): 39 browser runs passed on the frozen build (cistern.py in all four modes; arch, bridge, academy, theatre, theatre_layout, backups, persist, replay R and F, smoke, controls, touch, regress, route_a, resume, a11y N, K and S, paging, oldsafari, mission2 A, hintwalk 1). arch.py 13, arch.py K and bridge.py K first timed out walking or clicking on a busy PC, then passed alone. Also check_content.js, academy_content.js (--mutate 35 of 35) and backup-unit.js. campaign.py (all eight missions through the real hand-offs) also passed, 797 s: 40 of 40 runs passed in all. NOT RUN: real iPhone/Safari, static Safari 13 check, notes/test-results-v0.8.2.md not yet written, zip not made, branch not pushed.

## 5. Open items, in order

1. **Jason plays v0.8.2 on his iPhone:** Socrates, Hob's bridge, the Keystone Arch, the Cistern and the theatre. Is he playing with ideas, or reading and answering? v0.8.2 isn't on any preview site; how it reaches his phone is his choice (he deploys himself; no AI deploys).
2. **Reviews still open:** ChatGPT's independent review of v0.7.4, v0.8.0, v0.8.1 and now v0.8.2 (the ChatGPT design critique above was planning help, not a build review); GPT's review of v0.6.6.
3. **Next toy, after Jason's look:** the Deduction Hall as a real seating bench, then the Symbolic Logic Forge.
4. **Afterwards:** toys in the hearings (Mission 1 first, only with his go-ahead), music and a livelier world, the Evidence Laboratory and the Paradox Garden.
5. **Jason's decisions:** merging into `main`, and when to publish.

## 6. First steps for the next chat

1. Reply with `LR ACADEMYv21` and `Received by: [your name]`.
2. Confirm `claude/lantern-v082-cistern` is checked out at 4381ad4 or later, with a clean tree.
3. Read `CLAUDE.md` in full, then `notes/test-results-v0.8.2.md`.
4. Run `py build.py` and check the sha256 matches `2660873940461941a9506f4a3eb04e5b17ebd70dcf78bb03f13bf027c9837ad6`; then `node tests/check_content.js`, `node tests/academy_content.js --mutate`, `node tests/backup-unit.js`, and (with `PLAYWRIGHT_BROWSERS_PATH` set as `CLAUDE.md` says) `py tests/cistern.py 13`. Report each as passed, failed or not run.
5. Wait for Jason's next task.

LR ACADEMYv21
This goes to Jason, and through him to the next programming chat or to ChatGPT for review.
