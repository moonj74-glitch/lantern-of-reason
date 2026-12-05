# Planned from GPT: Lantern of Reason (Lanterns of Time)

Read on 2026-12-05 by Claude Code (cloud session) from "Rebuilt Work Conversations - 2026-11-21.zip" (Dropbox `/Rebuild Backups`, SHA-256 `2cc2703896304c85c7cef7e1f70bbce9935e2df5a332b4f993062430973229f9`).

**What the zip holds for this game.** The zip has no "Lantern of Reason (Lanterns of Time) - Work" conversation. It holds rebuilt *master* conversations; the game items below come from "123 - Master Games & Software - REBUILT" (original ID `01a14f46-6c9a-78b1-a10f-d18a29fa1296`, file `01a14f46-.../Preserved source 1b513285f313.txt`; 34 recovered messages, partial history). They are GPT's historical reports and plans from November 2026, not new build authority. Nothing below was built in this pass.

**Compared against:** branch `claude/lantern-v081-arch` at `08f61fd` (the newest branch in this repo on 2026-12-05). This file and the log pointer are the only changes.

## Planned but not in the code

| # | Item (GPT source) | What the code shows | Left to do |
|---|---|---|---|
| 1 | **v0.7.5 candidate: three repairs from the Perplexity review of v0.7.4** (Nov 12). GPT reported 120 focused model checks + 350 backup regressions passing (470) in a *local* candidate. | No v0.7.5 exists in any branch; versions go v0.7.4 → v0.8.0 (Bridge of Always) → v0.8.1 (Keystone Arch). Neither v0.8.x `CLAUDE.md` nor its handoff mentions the review or its repairs. The three repairs aren't named in the zip. | Recover the v0.7.5 candidate or the review's findings, then port the three repairs onto v0.8.1. |
| 2 | **Two-tab overwrite protection** (Nov 12 check: the first tab must not overwrite progress just restored in a second tab). | `src/engine.js` has no cross-tab guard (no `storage` event, BroadcastChannel or Web Locks); it saves on `visibilitychange`, so an older tab can write over a restore. | Add a cross-tab guard (or confirm one of the three repairs was this) and test: restore in tab B, return to tab A, progress from B survives. |
| 3 | **Finish the restore check** that stalled on the confirmation dialog, then verify the downloaded backup. | The confirmation exists (`'Replace this device’s Lantern progress with the selected backup?'`, `src/engine.js` ~line 319) and v0.7.4 has `tests/academy_backup.py`. The Nov 12 run never got past the dialog. | Re-run restore and downloaded-backup checks on the current build. |

## Not in the zip

Any plan that lived only in this game's own "- Work" chat is not in this backup. If that chat still exists, its open items should be added here.
