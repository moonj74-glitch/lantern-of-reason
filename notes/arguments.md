# Argument maps

For each important argument in the game: the claim, its premises, the evidence available in the story, the unstated assumptions, the defensible responses the game rewards, and the limits those responses must respect. Opponents and allies are held to the same standard. Node ids refer to `src/content.js` (Mission 1) and `src/missionN.js` (Missions 2–8). The evidence-answer tables and ledger data are generated separately in `evidence-and-ledger.md`.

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
- **If the square voted against you in Mission 1 (v0.6.0):** nothing you proposed was carried out, so Hale's overreach and overclaim portraits say what you proposed or claimed, not that the rope went up ("told Lowmarket to rope off every pump"; "claimed proof, and couldn't even carry the vote"). Still fair; still own it.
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
- **The money (v0.6.0):** the treasury has 300 free; the Harbor Levy holds 600 (120 a year for five years); the library restoration has 700. With the levy the court has 900, with the library 1,000. Filters cost 200, Tamsin's crew 650, the guild 900 (700 once the padding is shown). Without the estimate, the court tells the Guild what the city can pay alongside the filters (700 with the levy, 800 with the library) instead of awarding 1,100 it doesn't have. Every funded ruling now names both sources ("the treasury's three hundred and the Harbor Levy").
- Persuasion matters separately from truth: if the gallery ends at 55 or more, Lowmarket agrees to keep the filters up (weekly sand); otherwise fewer households do. The crowd doesn't decide what's true; it decides cooperation.

### 19. Brisk (optional): "Physicians agree!" (`m2.brisk.1`)
- **Evidence:** the label quotes Dr. Hollow: "A splendid preparation." Hollow's letter: "for the complexion; useless against any flux."
- **Patterns:** an anonymous appeal to authority; a real expert quoted out of context.
- **Defensible responses:** ask which physicians (lantern); find the whole sentence before relying on the quote.

### 20. Hesper Dunn (optional, fire thread): "Ione ordered the oil. Everyone knows she worked late." (`m2.dunn.2`)
- **Evidence:** Dunn's own order book: "Archive. Steward's seal. Collected by porter."
- **Patterns:** appeal to popularity; memory versus record.
- **Limits:** the seal shows which office ordered the oil, not who used it or why. Resolution is reserved for Mission 6.

## Mission 3: Temple of Syllogism

### 21. Sallow: "Everyone in the Archive that night had the chance. Ione was there. So Ione had the chance." (`m3.c.2`)
- **Valid and sound.** The rewarded move is to grant it. Denying a true premise, or calling it a fallacy, is penalized.
- **Limits:** having the chance is all it claims.

### 22. Sallow: "Whoever had the chance and a motive set the fire; Ione had both; so Ione set it." (`m3.c.3`)
- **Form:** valid. **Weak point:** the first premise.
- **Evidence:** the night register: strong. Sallow himself was signed in that night and was one of the masters Ione had quarreled with for months, so by his own rule he would be a perpetrator too. That does not show him guilty or the rule false (more than one person could have set a fire, and his innocence is not established); it shows the rule is unsupported and doesn't single Ione out. v0.6.2 replaced the earlier reductio ("absurd") with this. Ione's account, the oil order and Hesk's account are partial: they raise another explanation without showing the rule false.
- **The key register (decision for v0.6.0, changed from miss to partial):**
  - *The claim it meets:* "whoever had the chance and a motive set the fire." In Sallow's own first argument (`m3.c.2`), "the chance" means being in the Archive that night.
  - *What the register establishes:* six people held keys (Eudora, Sallow, Brannock, Ilse, Ione, Mabry). Ione wasn't the only one who could get in, and Sallow was one who could.
  - *Its limits:* a key isn't presence that night, and the register says nothing about motive. So on its own it doesn't produce a second person who meets both of Sallow's conditions; the night register does.
  - *Tier:* partial. It bears on chance (who could get in) but not in the sense Sallow's rule uses, which is the definition of partial here. It is not a miss: v0.5.0's line "who held keys doesn't touch his rule" was too strong. Sallow's pushback ("A key isn't a visit. She was there that night.") shows the limit, and the explanation points to the night register.
- **Limits:** none of this shows Ione didn't do it. It shows the argument doesn't establish that she did.

### 23. The old door: "All keyholders were masters; Ione was no master; so she held no key." (`m3.c.4`)
- **Valid, unsound:** the key register lists Ione and the Steward. The night register is partial (signing in isn't holding a key).

### 24. Sallow: "I have read the Archive's records myself; they show Ione's guilt." (`m3.c.5`)
- **Evidence:** soot on the Record Room threshold, unbroken since the fire: strong (he couldn't have read them). The registers are partial: they show presence, not guilt.
- **Penalized afterwards:** accusing Sallow of the fire because he lied about reading (a damaged word isn't arson).

### 25. The conclusion (`m3.c.6`)
- **Rewarded:** "not established," plus where to look (the oil). **Penalized:** "proven innocent" (a failed argument doesn't prove its opposite), "nobody can ever know," and accusing Sallow.

### 26. The doors (`M3_LOGIC`)
- First: from "all keyholders are masters" and "some signers are keyholders," exactly "some signers are masters" and its conversion follow.
- Second: "some archivists don't carry fire" doesn't follow without "there is at least one archivist." The game states its convention: "all" carries no existence assumption, and older logic differed.
- Third: Ines Vale is the one counterexample to "all masters read Old Asteran; this person reads it; so this person is a master."
- Fourth: only "someone has entered" (not the circular conclusion) makes "all who entered are masters" give "some master entered."

## Mission 4: The Truth Vaults

### 27. Voss: "Had we been warned, there'd be a warning in our files. There is none. So we weren't." (`m4.c.2`)
- **Form:** modus tollens, valid. **False premise:** the Fire Warden's letter is in the files, with Voss's note "Noted. The order stands."
- **Penalized:** calling it affirming the consequent (the hall cheers the wrong name).

### 28. Voss: "An order stands only if the council approves it; fourteen was approved; so it was sound." (`m4.c.3`)
- **Flaws:** approval is necessary, not sufficient; "sound" slides from lawful to safe.
- **Evidence:** minutes (forty orders approved in one vote, "read by title only"): strong. The warden's letter is partial: one authority set against another.

### 29. Voss: "If the orders work, there's a surplus; there is one; so they work." (`m4.c.4`)
- **Affirming the consequent.** Year-book: 120 of the 160-crown surplus is the year's Harbor Levy (consistent with Mission 2's 600 over five years), and the orders saved 40 (strong). Delivery accounts (order fourteen saved 18): partial.

### 30. Penhallow: "Oil by the boilers would be dangerous; it wasn't there; so it wasn't dangerous." (`m4.c.5`)
- **Denying the antecedent.** Warden's letter: strong (a stair carries fire upward and is the only way out). The order's "any dry space": partial.

### 31. The conclusion (`m4.c.6`)
- **Rewarded:** withdraw order fourteen, review the rest, and have the Treasurer answer for keeping it, while leaving the fire's cause open.
- **Penalized:**
  - blaming Voss for the fire (answering for an order isn't setting a fire)
  - scrapping all forty orders (a hasty generalization from one)
  - "lawful, so nobody's to blame"

### 32. The Watch and the locks (`M4_LOGIC`)
- "We are both liars": supposing Corra is truthful is contradictory, so she lies and Cobb is truthful.
- Lock of If and Or: the cord hangs (disjunctive syllogism); the contrapositive follows; "sealed" doesn't (affirming the consequent).
- Only If: needed isn't enough.
- Inner doors: "which would your partner point to?" and "which would you point to?" both work. They're checked over all four cases (truth-teller or liar, either door).

## Mission 5: The Grain Docks

### 33. Garrow: "Twenty sacks checked, all sound; the grain is sound." (`m5.c.2`)
- **Biased sample:** order nine checks the nearest stack.
- **Evidence:** a fair sample drawn by lot in proportion (6 front / 8 middle / 6 back) found 2 moldy, both at the back: strong. The tally (all from stack one), Gorran's account (the back leans on a leaking wall) and the bakers dropping back-stack flour are partial.
- **Penalized:** "check a thousand" (size doesn't fix where the sample was drawn).
- **Limits:** a sample of twenty is an estimate; the text says another draw might find one or four.

### 34. Bask: "Thirty of the forty sour loaves were Vessari grain; ban it." (`m5.c.3`)
- **Base rate, in one unit (loaves; v0.6.2 removed the earlier switch between households and loaves):** three loaves in four were Vessari grain, and three sour loaves in four were Vessari grain, which is exactly what you'd expect (Tide Mill ledger: strong). Gorran's damp wall is partial: a good alternative explanation that doesn't answer the count.
- **Penalized:** the motive jab (he sells inland grain), even though the quay laughs.
- **Limits:** no difference shown isn't "safe."

### 35. Garrow: "Complaints halved after we dried the sacks; drying works." (`m5.c.4`)
- **Post hoc, and a confound:** the bakers stopped buying back-stack flour the same week (partial).
- **Fair test:** split by lot, baked alike, judged blind; 7 of 12 sour against 8 of 12, so no clear difference (strong). It's reported as a small test that can't rule out a small effect, and the game says drying may still help keep new grain dry.

### 36. Recommendation (`m5.c.5`)
- **Rewarded:** pull the back stacks, fix the wall, sample by lot, no ban.
- **Penalized:** the ban; burning sound grain; "dry everything"; waiting.

### 37. Puzzles (`M5_LOGIC`)
- Fair sampling is judged by whether each part is drawn in proportion to its size; both by-lot methods are fair.
- The ledger reading compares 30/40 with 0.75.
- The fair test must supply a comparison, lots, blinding and equal treatment, with no flawed step.

## Mission 6: The Academy Fire

### 38. Mabry: "My log shows the oil was moved days before, and every lamp was out." (`m6.c.2`)
- **Source reliability:** the ink runs over the scorch, so the log was written after the fire (strong). That dates the writing, not the event: it takes away the log's power to prove the oil was moved, without by itself showing it wasn't (v0.6.2). Eudora's account (she signed in at the ninth bell to move the oil, and all twelve jars were still there) is strong **if she has agreed to testify**: a witness the Inquiry can question. If she hasn't (v0.6.0), the player is relaying a missing woman's word that nobody can question, so it is partial; it still keeps the Inquiry from accepting the log as written.
- **Partial:** the Warden's report, the night register, the lantern.
- **Penalized:** "it's written down, so it's settled."

### 39. Sallow: "The Clamor were at the gate that night; they burned it." (`m6.c.3`)
- **Evidence:** the Night Watch log (crowd gone by the eighth bell, smoke at the tenth), kept by a man with no love for the Clamor: strong.
- **Partial:** the glass blown outward (Sallow shifts to "they used the door"), and Hale's own roll (his record, which needs an independent check).
- **Miss:** Eudora's certainty (fear isn't evidence).

### 40. Mabry: "The archivist's lamp set it alight; mine were all out." (`m6.c.4`)
- **Evidence:** the Steward's own lantern among the jars at the foot of the stair (strong: it answers "whose lamp"). The register and Eudora's account are partial: Ione signed out at the ninth and Eudora found smoke near the tenth, so Ione wasn't last, but that doesn't show what started it.

### 41. Eudora: "A Clamor torch through that window. I am sure of it." (`m6.eudora.*`)
- **Rewarded:**
  - asking what would change her mind
  - separating what she saw from what she concluded (lantern)
  - showing her the glass and the Watch log together, which leads her to revise and say so publicly
- **Penalized:** deferring because she was there. A blunt accusation of prejudice is flagged as being about her rather than the evidence.
- **Fairness:** she is a careful thinker who was frightened. She revises, and models it.

### 42. Conclusion and boards (`m6.c.5`, `M6_LOGIC`)
- **Rewarded conclusion:** the fire began at the foot of the north stair, where the oil was stored against a warning. The Steward's lantern was there and his log was rewritten; nothing supports a Clamor torch. Accident or deliberate can't yet be told apart.
- **Penalized:** arson by Mabry (no evidence of intent), "the Clamor," "an accident, nobody's to blame" (the storage and the rewritten log are someone's doing), and "we'll never know."
- **Ione's board:** two reasons count as independent only when no two share an origin.
- **The Warden's board:** both the lantern accident and a deliberate fire fit every observation.

## Mission 7: The Common House

### 43. Sallow: "The library is the city's memory; the drains are Lowmarket's affair; let Lowmarket pay." (`m7.c.2`)
- **Grant the first half and separate the second.** Sabine on the hearth tax (Lowmarket's 900 hearths pay into the same purse): strong. The purse and the survey are partial.

### 44. Hale's case for the drains, and the steelman (`m7.c.3`, `m7.c.3s`)
- **Rewarded:** stating it at its strongest: an expert survey, lives against a year's delay, and years of broken promises. Hale: "Better than I made it."
- **v0.6.0:** the rewarded answer at `m7.c.3b` no longer builds in a value ("lives weigh more than a year's delay"). It grants that bad water can kill and that the library's loss is real, and says which matters more is a value choice made in the open. The two other answers are now as long and as tempting, and each is graded on what it leaves out.
- **Penalized:** the straw man ("every crown for Lowmarket"), and the weak man ("he never liked the Academy").
- **The answer (`m7.c.3b`):** both claims are true; which matters more is a value choice made in the open.

### 45. Penhallow: "Borrow against next year and do everything." (`m7.c.4`)
- **Hidden cost:** next year's purse is the same 1,200, so borrowing 700 at ten in the hundred leaves next year starting 770 down (published accounts: strong).

### 46. Accountability and the recommendation (`m7.c.5`, `m7.c.6`)
- **Accountability:** monthly public accounts and an Auditor answerable to the House.
- **Defensible recommendations** (all fit the purse and pay in full):
  - drains, wall and fire stores (the library waits)
  - library and wall, with a reserve (the drains wait at a stated risk, which comes due in the epilogue)
  - drains, wall and a start on the most fragile books
- **Penalized:** "drains and library both" (1,350 from 1,200), and an even split that finishes nothing.
- **The House carries a plan** only if the player stated Hale's case and the gallery is at 50 or more; otherwise "behind closed doors."
- **Oren:** a promise made before weighing costs more when broken than an honest "I'm not sure."

## Mission 8: The Last Council

### 47. Hale's strongest criticism (`m8.c.2`)
- **True, as Hale now states it:** year after year Lowmarket's repairs were put off, and the last time the money went to the Academy's library (the waterworks log). Ione's petition to open the Archive was refused.
- **Rewarded:** granting it with the evidence yourself. **Penalized:** denial, and "Lowmarket never asked."

### 48. "So the Academy should never be rebuilt." (`m8.c.3`)
- **Doesn't follow:** a fault is a reason to change, not only to end. Eudora and Wyn's written plan, a Lowmarket door, is the third option (strong).
- Showing the log or the petition here is a quiet miss (no penalty), because they support what was already granted.

### 49. "Every master thinks like Sallow." (`m8.c.4`)
- **Hasty generalization.** Counterexamples: Wyn (introduced in Mission 3 as a master of the Academy as well as the council's Proctor), who refused to find against anyone without evidence, and Eudora, **only if** she changed her mind in Mission 6. If she didn't, Wyn alone is the counterexample, and one is enough.

### 50. "Learning is a luxury for the hill." (`m8.c.5`)
- **Lowmarket's own record this year** (Sabine): what checking things carefully did for it. The text depends on earlier outcomes.

### 51. The Last Lesson (`M8_LOGIC`)
- **From Hale's own premises** ("if shut, then serves only the hill"; "if only the hill, then not with Lowmarket's money"):
  - follows: "if shut, then not with Lowmarket's money," and its contrapositive
  - doesn't follow: "never rebuild"
  - doesn't follow: "if open, then rebuild" (denying the antecedent)

### 52. The recommendation and the vote (`m8.c.6`, `M8.verdict`)
- **Rewarded:** rebuild with a Lowmarket door, and no money from Lowmarket's waterworks.
- **Accepted as a value choice:** not rebuilding (it costs what the Academy could have been).
- **Penalized:** "as it was," and "wait."
- **Hale joins** if his criticism was granted and either Mission 7's steelman happened or the hill is with you (60 or more).


## v0.6.2 reasoning corrections (LR-PLANv11 section 3)

- **Mission 3, Sallow's chance-and-motive rule (`m3.c.3`).** Sallow's own presence and motive do not disprove the universal rule "whoever had both set the fire". His innocence is not established, and more than one person can set a fire. The night register is therefore *strong* because it shows the rule is unsupported and doesn't single Ione out (it implicates Sallow too), not because it yields a counterexample. The key register stays *partial*: holding a key is access, not presence that night.
- **Mission 6, the Warden's board (`M6_LOGIC.fits`).** Each rejected account now contradicts an explicit observation, not a general rule:
  - "no glass lay inside the stair" (the Warden's finding), and "the Watch log has the Clamor gone from the gate by the eighth bell";
  - "the jars were in the stair" and "the fire began at the foot of the north stair";
  - "Lightning" was removed: clear weather alone does not exclude it. In its place is a cellar-fire account that contradicts the Warden's observations.
  - The accident and deliberate-fire accounts both fit; the board says they may not be the only accounts that fit.
  - The rejected torch account is the specific one (the crowd still at the gate threw it, breaking the glass inward). Nothing here clears every Clamor member.
- **Mission 6, Eudora.** She withdraws a certainty she hadn't earned; she does not claim the Clamor innocent. "Heat bursts glass outward" is gone from her lines and the Warden's.
- **Mission 6, the late ink.** It dates the writing, not the event the log describes.
- **Mission 6 notebook, independence.** Dependence is about where the information came from. A shared interest (two Clamor members each speaking of their own evening) can make sources less reliable without making them dependent. A new pair on Ione's board, `f`, teaches this; the independent pairs are now b, d and f.
- **Mission 5 notebook.** The base-rate count is in sour loaves throughout.
- **Snow vs. Lowmarket:** unchanged. The numbers here are invented; none is Snow's data.
