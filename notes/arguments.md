# Argument maps

For each important argument in the game: the claim, its premises, the evidence available in the story, the unstated assumptions, the defensible responses the game rewards, and the limits those responses must respect. Opponents and allies are held to the same standard. Node ids refer to `src/content.js` (Mission 1) and `src/mission2.js` (Mission 2). The evidence-answer tables and ledger data are generated separately in `evidence-and-ledger.md`.

## Mission 1: The Wells

### 1. Fenn: "A Vessari sailor poisoned the Harbor Pump. Everyone knows it." (`fenn.start`)
- **Premises:** everyone is saying it.
- **Evidence in story:** the chain Fenn → Ludo → Tobin; Tobin saw a sailor drink, spit and shout. Nobody saw anything poured.
- **Unstated assumption:** many people repeating a claim means many people witnessed it.
- **Defensible responses:** trace it to a witness; clarify "poisoned"; with the lantern, ask for one person who saw it.
- **Limits:** tracing shows the poisoning story has no witness. It doesn't show the Vessari are harmless, or that the water is fine.

### 2. Gorran (harbor) and Hale (hearing): "The ship came, then the sickness came, so the ship brought it." (`harbor.1`, `hear.2`)
- **Premises:** the ship docked three weeks ago; people fell sick after.
- **Evidence:** the first case came four days before the ship (ledger). The crew drinks from home casks and is healthy, except Jory, who drank Harbor water. The drain collapsed and the water clouded five weeks ago, before the ship.
- **Unstated assumption:** what comes after something is caused by it (post hoc).
- **Defensible responses:** strong: the first case came before the ship; a healthy crew. Partial: an earlier change (drain, clouding) undercuts "it came after, so it caused it" without showing the sickness began before the ship. Partial: the water pattern supports another cause, but leaves the timing claim standing.
- **Limits:** one early case is one case ("one sick boy"). None of this proves the pump is the cause; it removes the ship as the place the sickness began.

### 3. Gorran: "Maybe they carry it without getting sick." (`harbor.3`, `hear.3`)
- **Premises:** healthy carriers exist.
- **Evidence:** the sick sort by water source (rates), not by contact with sailors; the first case came before the ship; Jory fell sick after drinking Harbor water.
- **Unstated assumption:** a possibility, once raised, needs no evidence for it.
- **Defensible responses:** grant that carriers are real; show the water pattern (strong); the first case predates the ship (strong); Jory (partial: one man); people near the market on other water stay well (partial: nobody knows who met a sailor).
- **Limits:** nothing rules carriers out. A healthy crew is what carriers would look like too, so the crew evidence rests on Jory alone.

### 4. Oren and Eudora's notebook: "Smell is disease's herald." (`oren.miasma2`)
- **Premises:** foul air and sickness go together.
- **Evidence:** stall-keepers breathe the stink all day and drink Rope Street water; they are well. Brewery workers who live by the market drink their own well water; they are well. Most of the sick drink Harbor water.
- **Unstated assumption:** things that occur together are cause and effect.
- **Defensible responses:** test it on the people who breathe it most; revise when the evidence comes in; with evidence already in hand, answer with it.
- **Limits:** foul smells can come from the same filth that spreads disease. The correction is about this outbreak, not a claim that smell never matters.

### 5. Hale's speech (`hear.1b`)
- **Claim A:** the council neglected Lowmarket's pumps. **True:** the waterworks log shows years of postponed repairs, the last time to fund the Academy library.
- **Claim B:** "Vote to expel the Vessari, and the sickness leaves with them." This is a prediction, and a checkable one.
- **Defensible responses:** concede A (stronger if you cite the log); distinguish A from B; with the lantern, turn B into a public test (`halePromised`).
- **Limits:** if the sickness had faded after the ship sailed, that alone wouldn't show the Vessari caused it (cases were already falling). The test can expose a failed prediction; it can't confirm the opposite.

### 6. Clerk Amberly: "The council inspected the Harbor Pump. It is perfectly safe." (`hear.4`, `hear.4c`)
- **Premises:** inspected; so safe.
- **Evidence:** the log shows the inspection covered "pump housing and handle"; the cistern under the broken drain stinks; the water rates.
- **Unstated assumption:** "inspected" and "safe" mean the same thing in both places (equivocation between mechanism and water).
- **Defensible responses:** clarify which was inspected; show the log, the cistern, or the rates (strong); Wren's report or Jory (partial).
- **Limits:** none of this proves the water causes the sickness. It shows "inspected" didn't cover the water.

### 7. The player's proposal (`hear.5`)
- **Judged against evidence level** (thin / some / strong, from complementary kinds of evidence, not a count).
- **Defensible:** with strong evidence, close the Harbor Pump (cheap, reversible) and watch the counts; with some, close it as a precaution; with thin, "we don't know yet," plus boiling and care.
- **Penalized:** claiming proof; closing every pump on thin evidence; changing nothing while people drink the water.
- **Limits:** "We don't know" is never the automatic winner. Waiting is not neutral.

### 8. Hale, a week later: "Cases were already falling before your rope went up." (`epi.closed`)
- **True:** the decline started first.
- **Defensible response:** grant it; point out that the case never rested on the decline but on who got sick and what they drank; say what would change your mind.
- **Penalized:** "closing the pump ended it" (post hoc in reverse); "then it wasn't the pump" (over-correcting).

## Mission 2: The Market of Promises

### 9. Master Lisle: "The Guild will give Lowmarket clean water, guaranteed." (`m2.lisle.1`, `m2.c.2`)
- **Evidence:** the written bid guarantees the water will "run clear." Lisle admits no builder can promise more. Tamsin: "clear isn't clean; I'd want the healer's count."
- **Unstated assumption:** clear water is clean water (equivocation).
- **Defensible responses:** clarify (lantern); show the written bid or Tamsin's judgment (strong); write "clean" as a checkable standard: no new case traced to that water for a month, counted by Sabine, and the cistern sealed from the drain.
- **Penalized:** accepting "clear"; demanding "nobody ever falls sick again" (a standard nobody can meet).
- **Limits:** the written standard is about accountability, not a guarantee of health.

### 10. Lisle's Fountain argument (`m2.lisle.f`, workbench `fountain`, `m2.c.3`)
- **Premises:** the guild built the Fountain Pump; nobody has sickened from it in thirty years.
- **Conclusion:** the cistern the guild builds will give safe water.
- **Unstated premise (the workbench asks the player to find it):** whatever the guild builds gives safe water.
- **Evidence:** the Fountain draws from a deep spring under the hill (Tamsin, and independently the Academy's well survey); the guild built its housing.
- **Defensible responses:** state the hidden premise (partial); show the spring (strong).
- **Limits:** the spring doesn't show the guild builds badly. It shows the record is about the water's source, not the builders. The ledger records three Fountain households sick, two of them dock workers who drink Harbor water by day; the game doesn't claim the Fountain is perfect.

### 11. Lisle on Marrow: "She'd have Lowmarket drinking through sand forever, instead of fixing anything." (`m2.lisle.s`, `m2.c.4`)
- **Evidence:** Marrow's written bid: filters "while the cistern is rebuilt by others."
- **Pattern:** straw man: restating her position as more extreme, then knocking it down.
- **Defensible response:** her own words (strong). Naming "straw man" without having read her bid is penalized as a guess.

### 12. Pell Marrow (an ally of Lowmarket): "My filters make any water safe." (`m2.marrow.1`, `m2.c.5`)
- **Evidence:** pressed, she says "safer; boil it too; change the sand weekly." Tamsin: it clears cloudy water fast; whether it stops the sickness, nobody can tell by looking; weekly sand.
- **Unstated assumption:** clear means safe; "any water" includes a fouled cistern.
- **Defensible responses:** lantern ("safe from what?"); her own admission or Tamsin's look at the filter (strong); "clear isn't clean" (partial).
- **Penalized:** her customers' testimony offered as proof (a crowd-pleasing miss). They can speak to taste and clarity, not to sickness, and nobody up the hill had the gripe.
- **Limits:** the game makes no real-world claim about how well sand or charcoal filtration works. The fiction says only what an engineer can see by looking.

### 13. Against Marrow: "She learned her trade from the Vessari." (`m2.c.6`)
- **Pattern:** ad hominem by origin. Spoken by Hale, or by Brann if Hale publicly admitted his Mission 1 error (Hale then corrects him).
- **Defensible responses:** set origin aside and ask what would show whether the filters work in Lowmarket's water; or note her Vessari experience as relevant (partial).
- **Penalized:** a counter-jab (the gallery laughs; the move is the same).
- **Limits:** her training is fair to weigh as experience. It isn't a verdict either way.

### 14. Hale's portrait of the player (`m2.c.7`, `m2.c.7a`), which depends on the Mission 1 proposal
- **act / precaution:** "told Lowmarket to rope off every pump." A straw man (one pump was proposed). Correct it.
- **overreach, wait, cautious, overclaim:** a fair description. Own it; denying it is penalized.
- **Limits:** the same move (check the person's actual words) gives opposite answers depending on what was actually said.

### 15. Hale's dilemma: "Either a Lowmarket crew fixes our pump, or the guilds bleed Lowmarket dry." (`m2.hale.2`, `m2.c.7b`)
- **Evidence:** Tamsin Rook ran the waterworks for eleven years and would lead a Lowmarket crew (about 75 days, 650 crowns). Tamsin says the guild's figure is padded by about 200. Marrow's bid shows work can be split.
- **Pattern:** false dilemma. Hale's grievance (the guilds have overcharged) is partly supported.
- **Defensible responses:** name the third option with a qualified lead (strong); show the padding or the split (partial: weakens, names no third door).
- **Follow-up (`m2.c.7v`):** Lisle says Tamsin wants the job herself. True; she disclosed it. The rewarded answer grants her stake and points to what her figures rest on. Denying the stake is penalized.

### 16. Treasurer Voss: "The library or Lowmarket's water. We can't do both." (`m2.voss.2`, `m2.c.8`)
- **Evidence:** the Harbor Levy: six hundred crowns collected "for the upkeep of the harbor waterworks," none spent on it, moved to the general purse.
- **Pattern:** false dilemma (an omitted purse). Not every dilemma is false; this one is, because money was collected for exactly this.
- **Defensible responses:** the levy (strong); cheaper options (partial: they ease the squeeze but find no money).
- **Value choice left open:** "the library waits" is accepted as a legitimate judgment about priorities (`libraryWaits`). It costs Oren, and it's flagged as accepting the two options before checking.

### 17. Arbiter Tessaly: "Which parts are fact, and which are values?" (`m2.c.9`)
- **Rewarded:** facts (the cistern needs sealing; filters help only while kept up; clear isn't proof of clean; the levy exists) versus values (speed, who does the work, the library).
- **Penalized:** "it's all facts" (hides the value choice); "it's all opinion" (treats checkable facts as taste).

### 18. The recommendation and the ruling (`m2.c.rec`, `M2.rule`)
- The court can rule against the player. A Lowmarket crew is refused if Tamsin's expertise wasn't put before the court. A crew with nobody named to lead it is refused. Any repair is refused if no money was shown (the levy) and the library wasn't given up. The fallback is filters only.
- Persuasion matters separately from truth: if the gallery ends at 55 or more, Lowmarket agrees to keep the filters up (weekly sand); otherwise fewer households do. The crowd doesn't decide what's true; it decides cooperation.

### 19. Brisk (optional): "Physicians agree!" (`m2.brisk.1`)
- **Evidence:** the label quotes Dr. Hollow: "A splendid preparation." Hollow's letter: "for the complexion; useless against any flux."
- **Patterns:** an anonymous appeal to authority; a real expert quoted out of context.
- **Defensible responses:** ask which physicians (lantern); find the whole sentence before relying on the quote.

### 20. Hesper Dunn (optional, fire thread): "Ione ordered the oil. Everyone knows she worked late." (`m2.dunn.2`)
- **Evidence:** Dunn's own order book: "Archive. Steward's seal. Collected by porter."
- **Patterns:** appeal to popularity; memory versus record.
- **Limits:** the seal shows which office ordered the oil, not who used it or why. Resolution is reserved for Mission 6.
