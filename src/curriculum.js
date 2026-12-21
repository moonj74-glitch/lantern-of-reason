/* Lantern of Reason — the Lantern Academy (build section I-2): the complete fallacy and
   manipulation-tactic curriculum, as study cards plus practice rounds.

   DESIGN RULES (section I brief):
   - NOT a MODS[n] campaign mission: it never registers in MODS, never calls beginMission, and
     never touches campaign state (G, S) or the campaign save keys. Study and practice only.
   - Its stats live under their own localStorage key, lantern.curriculum.v1 (CURR_KEY below).
     The campaign keys are listed in CURR_CAMPAIGN_KEYS and are never written by this file.
   - Load order: build.py inlines this file AFTER steelman-gym.js and BEFORE engine.js. At load
     time this file only defines data and pure functions and registers window.LR_CURRICULUM; it
     reads no engine global and touches no DOM until one of its functions is called at runtime.
     Engine internals (openModal, esc, $) are IIFE-scoped, so the runtime UI below drives the
     engine's modal DOM (#modal / #modalBody / #modalClose) directly, reusing its classes
     (.opts .choice, .pmsg good/bad, .lask, .row.btns, .btn) — the same patterns
     openModal/openReplayMenu and the Steelman Gym use.

   PROVENANCE AND PRIVACY (custody rules for the private source manuscript):
   - The curriculum is derived from a private manuscript on logical fallacies and manipulation
     tactics. Every summary, tell, answer, example and practice scene below is PARAPHRASED into
     the game's own voice: no verbatim passage from the manuscript appears in this file, and the
     source document itself is never committed.
   - Citations ARE preserved, per the custody rules: author names, work titles, years and
     bibliographic references are references, not private text. CURR_BIBLIOGRAPHY reproduces the
     manuscript's reference list, and every entry carries the references that support it.
   - All examples and practice scenes are SYNTHETIC practice material in the game's voice. They
     introduce no new factual claims about the game world and are not canon.

   REVIEW: all player-facing prose in this file (every string inside CURRICULUM_ENTRIES and
   CURR_ROUNDS, and the UI labels) is DRAFT WORDING — awaiting review (GPT via Jason). */

const CURR_KEY = 'lantern.curriculum.v1';
/* Campaign storage keys. This file never writes any of them; tests/curriculum-node.js asserts
   this. Campaign saves must stay byte-compatible (tests/replay.py). */
const CURR_CAMPAIGN_KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.playtest.v1', 'lantern.playtest.replay.v1', 'lantern.settings.v1', 'lantern.gym.v1'];

/* ----- the manuscript's reference list, preserved verbatim (citations, not private text) ----- */
const CURR_BIBLIOGRAPHY = [
  'Aristotle. Sophistical Refutations. Translated by W. A. Pickard-Cambridge. Oxford: Clarendon Press, 1928.',
  'Copi, Irving M., and Carl Cohen. Introduction to Logic. 13th ed. Upper Saddle River, NJ: Pearson, 2009.',
  'Damer, T. Edward. Attacking Faulty Reasoning: A Practical Guide to Fallacy-Free Arguments. 7th ed. Boston: Wadsworth, 2012.',
  'Govier, Trudy. A Practical Study of Argument. 7th ed. Belmont, CA: Wadsworth, 2010.',
  'Haidt, Jonathan. The Righteous Mind: Why Good People Are Divided by Politics and Religion. New York: Pantheon Books, 2012.',
  'Hamblin, C. L. Fallacies. London: Methuen, 1970.',
  'Hurley, Patrick J. A Concise Introduction to Logic. 12th ed. Stamford, CT: Cengage Learning, 2015.',
  'Kahneman, Daniel. Thinking, Fast and Slow. New York: Farrar, Straus and Giroux, 2011.',
  'Kunda, Ziva. "The Case for Motivated Reasoning." Psychological Bulletin 108, no. 3 (1990): 480–98.',
  'Shackel, Nicholas. "The Vacuity of Postmodernist Methodology." Metaphilosophy 36, no. 3 (2005): 295–320.',
  'Tversky, Amos, and Daniel Kahneman. "Judgment under Uncertainty: Heuristics and Biases." Science 185, no. 4157 (1974): 1124–31.',
  'Walton, Douglas. Informal Logic: A Pragmatic Approach. 2nd ed. Cambridge: Cambridge University Press, 2008.',
];

/* ----- families, mirroring the manuscript's own taxonomy ----- */
const CURR_FAMILIES = [
  { id: 'formal', name: 'Formal fallacies',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Errors in the shape of the argument itself — the inference fails no matter what the premises are about. The first systematic catalogue of these is Aristotle’s Sophistical Refutations (1928 translation cited below).' },
  { id: 'relevance', name: 'Fallacies of relevance',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Premises that feel compelling but do not bear on the conclusion: the argument changes the subject.' },
  { id: 'weak-induction', name: 'Fallacies of weak induction',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Premises that support the conclusion a little, but not enough to justify confidence in it.' },
  { id: 'presumption', name: 'Fallacies of presumption',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Unwarranted assumptions smuggled into the premises or into the question itself.' },
  { id: 'ambiguity', name: 'Fallacies of ambiguity',
    /* DRAFT WORDING — awaiting review */
    blurb: 'The flexibility of language — a word or a sentence structure — used to create misleading inferences.' },
  { id: 'illicit-transfer', name: 'Fallacies of illicit transfer',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Properties moved wrongly between part and whole, or from group statistics to individuals.' },
  { id: 'bias', name: 'Cognitive biases',
    /* DRAFT WORDING — awaiting review */
    blurb: 'The psychology that keeps fallacious reasoning alive even in trained thinkers: the mind’s own shortcuts.' },
  { id: 'tactics', name: 'Manipulation tactics',
    /* DRAFT WORDING — awaiting review */
    blurb: 'How these errors are used on purpose in politics, media, advertising and talk online — patterns of persuasion, not just mistakes.' },
  { id: 'toolkit', name: 'The practical toolkit',
    /* DRAFT WORDING — awaiting review */
    blurb: 'Disciplines of clear thinking — strategies to practice, not errors to spot. The Steelman Gym (title screen) trains the first of these round by round.' },
];

/* ----- study cards -----
   One card per fallacy, bias, manipulation tactic and toolkit discipline named in the
   manuscript. Fields: id, family, kind ('fallacy' | 'bias' | 'tactic' | 'toolkit'), name,
   aka (alternate names), cite (references from CURR_BIBLIOGRAPHY that support the card),
   summary (what it is, paraphrased), tell (how to spot it), answer (how to respond),
   ex (a synthetic practice example in the game's voice — not canon).
   ALL prose below is DRAFT WORDING — awaiting review. */
const CURRICULUM_ENTRIES = [
  /* --- formal --- */
  /* DRAFT WORDING — awaiting review (all prose in this card) */
  { id: 'affirming-the-consequent', family: 'formal', kind: 'fallacy',
    name: 'Affirming the consequent', aka: 'the converse error',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'Treating “if P then Q” as reversible: from “if P then Q” and “Q is true”, it concludes “P is true”. A sufficient condition is mistaken for a necessary one — many causes can produce the same consequence.',
    tell: 'Listen for a conditional argued backwards: the consequence is observed, and one possible cause is asserted as the only one.',
    answer: 'Ask what else could produce the same consequence. One sufficient path does not exclude the others.',
    ex: { who: 'a market pamphleteer', line: '“If the levy were just, the fishwives would cheer it. They are cheering it. So the levy is just.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'denying-the-antecedent', family: 'formal', kind: 'fallacy',
    name: 'Denying the antecedent', aka: 'the inverse error',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'The mirror error: from “if P then Q” and “P is false”, it concludes “Q is false”. The conditional established one sufficient path to Q, not the only one.',
    tell: 'The condition is denied and the consequence is denied along with it, as if no other route to the consequence existed.',
    answer: 'Ask whether the consequence could still come about another way.',
    ex: { who: 'an older student to a first-year', line: '“If you keep a lantern lit you will find your way. You let yours go out. So you will never find your way.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'undistributed-middle', family: 'formal', kind: 'fallacy',
    name: 'The undistributed middle', aka: 'the fallacy of the shared predicate',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'Two categories that share one property are treated as the same category: all A are C, some B are C, therefore some B are A. Sharing a property does not make two groups identical.',
    tell: 'A shared trait is offered as proof of membership or identity between two groups.',
    answer: 'Ask what the shared property actually proves. Sharing a trait is not belonging.',
    ex: { who: 'a debater at the Common House', line: '“All Academy scholars value evidence; some harbor clerks value evidence; so some harbor clerks are Academy scholars.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'existential-fallacy', family: 'formal', kind: 'fallacy',
    name: 'The existential fallacy', aka: 'assuming existence from a universal claim',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'Assuming that because a universal claim (“all A are B”, “no A are B”) is true, something must exist to satisfy it. On the modern reading a universal claim about an empty class is still true — it puts nothing in the room.',
    tell: 'An “all” or “no” statement is used to conclude that at least one thing exists.',
    answer: 'Ask for the existence premise separately: “all” alone does not put anything in the room.',
    ex: { who: 'a nervous archivist', line: '“Every dragon in the archive is catalogued. Therefore at least one dragon is catalogued.” There may be no dragons at all.' } },

  /* --- relevance --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'red-herring', family: 'relevance', kind: 'fallacy',
    name: 'The red herring', aka: 'changing the subject',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)'],
    summary: 'An irrelevant tangent is introduced to draw attention away from the issue at hand. The tangent may be genuine and admirable — and still irrelevant to the question asked.',
    tell: 'The reply is vivid and satisfying, but it never touches the claim actually made.',
    answer: 'Name the original question and ask how the new topic answers it.',
    ex: { who: 'a dye-works owner', line: 'Accused of fouling the creek, he answers by listing his gifts to the orphanage.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-emotion', family: 'relevance', kind: 'fallacy',
    name: 'Appeals to emotion', aka: 'appeal to fear, pity or indignation',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)'],
    summary: 'Feeling is substituted for evidence: fear, pity or outrage is used to win assent that the argument has not earned. The feeling may be entirely justified — and still not evidence.',
    tell: 'The pressure is on your feelings, not on the facts; the evidence offered would not change if the feeling did.',
    answer: 'Ask what evidence would remain if the fear or the pity were set aside.',
    ex: { who: 'a levy collector', line: '“Think of the children of Lowmarket — how can you oppose the levy?” He says it before any figure is given.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-force', family: 'relevance', kind: 'fallacy',
    name: 'The appeal to force', aka: 'argumentum ad baculum — the stick',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Hamblin, Fallacies (Methuen, 1970)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)'],
    summary: 'Assent is sought through threat or pressure rather than reason. What happens to you if you disagree is not evidence about what is true.',
    tell: 'The consequence of disagreeing is described instead of the truth of the claim.',
    answer: 'Separate the threat from the claim. A threat is not evidence.',
    ex: { who: 'a guild enforcer', line: '“Sign the petition, or don’t expect the harbor guild to remember you kindly.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-popularity', family: 'relevance', kind: 'fallacy',
    name: 'The appeal to popularity', aka: 'ad populum — the bandwagon',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)'],
    summary: 'A claim is urged as true because many people hold it. Large numbers of endorsements create the feeling of consensus without supplying evidence — especially online, where endorsement is counted in seconds.',
    tell: '“Everyone knows”, “most people”, “the whole city says” stands in for support.',
    answer: 'Ask what the many believers have that you do not: evidence, or only company.',
    ex: { who: 'a stallholder', line: '“Half the market wears the guild’s colors. You would not think the guild wrong, would you?”' } },

  /* --- weak induction --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'hasty-generalization', family: 'weak-induction', kind: 'fallacy',
    name: 'Hasty generalization', aka: 'jumping to conclusions from too few cases',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'A broad conclusion is drawn from too small a sample. One or two striking cases are made to stand for a whole class of people or things.',
    tell: 'The conclusion covers far more cases than the evidence seen.',
    answer: 'Ask how many cases were seen, and how they were chosen.',
    ex: { who: 'a traveler', line: 'Two rude porters in one week become “the porters of this city are all rude”.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'biased-sample', family: 'weak-induction', kind: 'fallacy',
    name: 'The biased sample', aka: 'the unrepresentative sample',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)'],
    summary: 'The sample, whatever its size, is unrepresentative — drawn only from those likely to agree. A large biased sample is still biased.',
    tell: 'Ask who was asked, and — more tellingly — who was never asked.',
    answer: 'Ask how the sample was selected before trusting its result.',
    ex: { who: 'a guild surveyor', line: 'A customer-satisfaction survey handed only to the guild’s most loyal members.' } },

  /* --- presumption --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'complex-question', family: 'presumption', kind: 'fallacy',
    name: 'The complex question', aka: 'the loaded question',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)'],
    summary: 'A question embeds an assumption, so that any direct answer — yes or no — grants the assumption. The trap is in the frame, not in the answer.',
    tell: 'The question cannot be answered yes or no without admitting something unproven.',
    answer: 'Refuse the frame: challenge the embedded assumption before answering at all.',
    ex: { who: 'a council clerk', line: '“Have you stopped taking the guild’s silver?” — asked of someone never accused of taking any.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'special-pleading', family: 'presumption', kind: 'fallacy',
    name: 'Special pleading', aka: 'double standards',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)'],
    summary: 'A rule is applied to others that the speaker exempts themselves — or their own side — from. The same act is judged differently depending on who did it.',
    tell: 'The standard shifts when the case being judged is the speaker’s own.',
    answer: 'Ask whether the speaker would accept the same rule applied to their own case.',
    ex: { who: 'a councilor', line: '“Our levy is a fair share; theirs is theft.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'no-true-scotsman', family: 'presumption', kind: 'fallacy',
    name: 'No true Scotsman', aka: 'redefining the category to dodge the counterexample',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)'],
    summary: 'A generalization is protected against counterexample by redefining the group: any counterexample is expelled as not a “true” member. The claim becomes untestable.',
    tell: 'Every counterexample is answered by narrowing the category instead of revising the claim.',
    answer: 'Fix the category in advance — or the claim can never be tested.',
    ex: { who: 'a defender of the Academy', line: '“No true Aster scholar would misread a ledger” — said after one was caught misreading one.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'nirvana-fallacy', family: 'presumption', kind: 'fallacy',
    name: 'The nirvana fallacy', aka: 'rejecting the workable for the perfect',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)'],
    summary: 'A workable option is rejected because it falls short of a theoretical ideal. The proposal is compared not to the realistic alternative but to perfection.',
    tell: 'The standard the proposal is held to is one nothing could meet.',
    answer: 'Compare the proposal to what would actually happen without it.',
    ex: { who: 'a council voice', line: 'The new pump is dismissed because it will not end every drought forever.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'suppressed-evidence', family: 'presumption', kind: 'fallacy',
    name: 'Suppressed evidence', aka: 'cherry-picking',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)'],
    summary: 'Only the evidence that supports the conclusion is presented, while substantial countervailing evidence is ignored. The case is one-sided in a way the speaker could not honestly fail to know.',
    tell: 'The evidence shown is suspiciously complete on one side and silent on the other.',
    answer: 'Ask what evidence exists on the other side, and why it is absent.',
    ex: { who: 'a water company report', line: 'It mentions every clean week on the creek and none of the sickened households.' } },

  /* --- ambiguity --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'equivocation', family: 'ambiguity', kind: 'fallacy',
    name: 'Equivocation', aka: 'one word, two senses',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'A key term is used in two different senses within a single argument, and the conclusion trades on both senses at once. Define the word and the argument comes apart.',
    tell: 'One word is doing two jobs; each premise needs a different meaning of it.',
    answer: 'Ask which sense of the word each premise needs — and whether one sense can serve both.',
    ex: { who: 'a clever debater', line: '“The law of gravity binds everything; the law binds the guilty; so gravity demands the punishment of the guilty.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'amphiboly', family: 'ambiguity', kind: 'fallacy',
    name: 'Amphiboly', aka: 'grammatical ambiguity',
    cite: ['Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'The trick is carried by grammar rather than by word meaning: a sentence that can be read two ways is used to mislead.',
    tell: 'The sentence’s structure, not its vocabulary, is doing the work.',
    answer: 'Ask for the sentence to be said both ways, and see which reading the argument needs.',
    ex: { who: 'a gossip at the fountain', line: '“Visiting inspectors can be tedious.” Praise of the inspectors — or of their visits?' } },

  /* --- illicit transfer --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'composition', family: 'illicit-transfer', kind: 'fallacy',
    name: 'The fallacy of composition', aka: 'part to whole',
    cite: ['Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)', 'Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)'],
    summary: 'What is true of the parts is inferred to be true of the whole. But wholes have properties the parts do not: coordination, balance, scale.',
    tell: 'Each member is praised, and the group is declared excellent without asking how the members fit together.',
    answer: 'Ask whether the whole has properties its parts lack.',
    ex: { who: 'a team captain', line: '“Every player on our crew is excellent; therefore the crew will win.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'division', family: 'illicit-transfer', kind: 'fallacy',
    name: 'The fallacy of division', aka: 'whole to part',
    cite: ['Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)', 'Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)'],
    summary: 'The reverse error: what is true of the whole is inferred to be true of each part. A group’s quality does not hand itself down to every member individually.',
    tell: 'A property of the group is asserted of every member one by one.',
    answer: 'Ask whether the property belongs to the group as a group.',
    ex: { who: 'a boastful coxswain', line: '“The crew is the best on the island, so every rower in it is the best.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'misleading-average', family: 'illicit-transfer', kind: 'fallacy',
    name: 'The misleading average', aka: 'group statistics applied to individuals',
    cite: ['Hurley, A Concise Introduction to Logic, 12th ed. (Cengage Learning, 2015)', 'Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)'],
    summary: 'A group statistic is applied to individuals, ignoring the distribution behind the average. An average can be carried by extreme values at one end.',
    tell: 'An average is used to describe any particular person you happen to meet.',
    answer: 'Ask about the spread, not just the average.',
    ex: { who: 'a prosperous stranger', line: '“Average income on this street is high — so the woman at that stall is surely wealthy.”' } },

  /* --- bias --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'confirmation-bias', family: 'bias', kind: 'bias',
    name: 'Confirmation bias', aka: 'motivated reasoning',
    cite: ['Kunda, "The Case for Motivated Reasoning," Psychological Bulletin 108(3) (1990)', 'Kahneman, Thinking, Fast and Slow (Farrar, Straus and Giroux, 2011)'],
    summary: 'The tendency to seek, interpret and remember information that confirms what one already believes. It is the natural engine of cherry-picking: we do not suppress counterevidence strategically so much as we fail to notice it.',
    tell: 'Disconfirming evidence is explained away; confirming evidence is remembered vividly. Even experts are not immune.',
    answer: 'Deliberately ask what would have to be true for your view to be wrong — then go look for it.',
    ex: { who: 'a clerk with a grudge', line: 'He remembers every sharp practice by the guild and forgets every honest audit.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'availability-heuristic', family: 'bias', kind: 'bias',
    name: 'The availability heuristic', aka: 'vivid examples felt as trends',
    cite: ['Tversky & Kahneman, "Judgment under Uncertainty: Heuristics and Biases," Science 185(4157) (1974)', 'Kahneman, Thinking, Fast and Slow (Farrar, Straus and Giroux, 2011)'],
    summary: 'What comes to mind easily is judged frequent. Repeated exposure to vivid examples creates the subjective sense of a trend, regardless of the underlying data.',
    tell: 'The feeling of “it happens everywhere” rests on examples recently seen, not on counts.',
    answer: 'Ask for the base rate: how often does this actually happen?',
    ex: { who: 'a broadsheet reader', line: 'After three dramatic fire stories in one week, the whole city feels like it is burning down weekly.' } },

  /* --- tactics --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'straw-man', family: 'tactics', kind: 'tactic',
    name: 'The straw man', aka: 'answering a distorted position',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)'],
    summary: 'An opponent’s position is simplified or distorted, and then attacked — the distorted version is easier to defeat than the real one. A staple of campaign advertising and public argument.',
    tell: 'The position being answered is more extreme, or simpler, than the one actually held.',
    answer: 'State the opponent’s case in its strongest form first — the Steelman Gym trains exactly this — then answer that version.',
    ex: { who: 'a campaign speaker', line: '“My opponent wants every crown spent on books and none on drains” — when the request was only for the library’s share.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'false-dilemma', family: 'tactics', kind: 'tactic',
    name: 'The false dilemma', aka: 'the false dichotomy',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Copi & Cohen, Introduction to Logic, 13th ed. (Pearson, 2009)'],
    summary: 'A complex choice is compressed into two options when others exist. In a crisis this is a tool of governance: hard questions are squeezed into binary choices that demand an immediate decision.',
    tell: '“Either … or” is asserted where a third path is plainly possible.',
    answer: 'Ask what the third option would be.',
    ex: { who: 'a harbor master in an emergency', line: '“Either you fund the wall this week, or you let the sea take the lower town.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'tu-quoque', family: 'tactics', kind: 'tactic',
    name: 'Tu quoque', aka: 'the appeal to hypocrisy — “you too”',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'Attention is shifted from the quality of the argument to the conduct of the person making it: “you do it too”. It flourishes wherever partisanship runs hot.',
    tell: 'The reply is about the speaker’s own behavior, not about the claim’s truth.',
    answer: 'Concede or deny the conduct separately; it does not settle the claim either way.',
    ex: { who: 'a warehouse owner', line: '“You kept oil inside your own warehouse last winter — so your fire order is worthless.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'ad-hominem', family: 'tactics', kind: 'tactic',
    name: 'Ad hominem', aka: 'attacking the person',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'The person is attacked instead of the argument. It thrives in fast comment sections because attacking a person takes less effort than engaging their reasoning.',
    tell: 'The reply is about who someone is, not about what they said.',
    answer: 'Return to the claim: who someone is does not settle what they said.',
    ex: { who: 'a comment under a broadsheet article', line: '“Only a harbor-bred fool would read the tide tables wrong.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-loyalty', family: 'tactics', kind: 'tactic',
    name: 'The appeal to in-group loyalty', aka: 'the tribal appeal',
    cite: ['Haidt, The Righteous Mind (Pantheon Books, 2012)'],
    summary: 'Supporting a side is equated with loyalty to the group, and disagreement is framed as betrayal. It exploits the tribal instincts that Jonathan Haidt identifies as foundational to moral psychology.',
    tell: 'The question shifts from “is it true?” to “are you one of us?”.',
    answer: 'Separate the group from the claim: loyalty is not evidence.',
    ex: { who: 'a guild orator', line: '“Real dockers stand with the guild — whatever the ledger says.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'misused-authority', family: 'tactics', kind: 'tactic',
    name: 'The misused appeal to authority', aka: 'false authority — the celebrity endorsement',
    cite: ['Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)'],
    summary: 'An authority is cited outside their area of expertise, or fame is treated as expertise. A laboratory of this fallacy is the advertisement: the endorser’s renown lies in another field entirely.',
    tell: 'The endorser is famous for something unrelated to the claim.',
    answer: 'Ask what qualifies this speaker on this question specifically.',
    ex: { who: 'an advertisement', line: 'A famous actress endorses a brand of lamp oil.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-nature', family: 'tactics', kind: 'tactic',
    name: 'The appeal to nature', aka: '“natural” as a guarantee',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)'],
    summary: '“Natural” is treated as inherently safe or beneficial. The word does the work that evidence should do; natural things can harm and artificial things can heal.',
    tell: 'The word “natural” is offered as the justification itself.',
    answer: 'Ask for the evidence, not the label.',
    ex: { who: 'a peddler', line: '“Pressed from pure harbor botanicals — nothing artificial, so it must be safe.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'appeal-to-tradition', family: 'tactics', kind: 'tactic',
    name: 'The appeal to tradition', aka: '“we have always done it this way”',
    cite: ['Damer, Attacking Faulty Reasoning, 7th ed. (Wadsworth, 2012)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'A practice is defended because it has always been done — age is offered as the justification, positioning the practice as cultural continuity rather than as something that must still be justified.',
    tell: 'How long something has been done is offered instead of why it should continue.',
    answer: 'Ask whether the reasons that started the practice still hold.',
    ex: { who: 'a gate warden', line: '“The levy has been collected at the harbor gate for sixty years; that is reason enough.”' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'goalpost-shifting', family: 'tactics', kind: 'tactic',
    name: 'Goalpost-shifting', aka: 'moving the goalposts',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)'],
    summary: 'When a claim is met, the standard of proof is quietly raised so the claim can never be satisfied. Nearly invisible in slow written exchanges, where earlier demands can be denied or forgotten.',
    tell: 'Each answered demand is replaced by a new, harder one.',
    answer: 'Fix the standard in advance, write it down, and hold the speaker to it.',
    ex: { who: 'a skeptical clerk', line: 'The survey is produced; then the demand becomes the ledgers; then the ledgers become sworn witnesses — each time the bar moves.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'motte-and-bailey', family: 'tactics', kind: 'tactic',
    name: 'Motte-and-bailey', aka: 'the retractable position',
    cite: ['Shackel, "The Vacuity of Postmodernist Methodology," Metaphilosophy 36(3) (2005)'],
    summary: 'A bold, contested claim (the bailey) is advanced; when challenged, the speaker retreats to a modest, defensible one (the motte); once unchallenged, they return to the bold claim. The platform provides no mechanism for pinning down which position is actually being defended.',
    tell: 'The position expands when unchallenged and contracts when pressed.',
    answer: 'Pin down exactly which claim is being defended, and keep it fixed.',
    ex: { who: 'a guild spokesman', line: '“The guild never misuses its powers.” Challenged, it becomes “the guild has some legitimate powers.” Unchallenged — back to “never misuses”.' } },

  /* --- toolkit --- */
  /* DRAFT WORDING — awaiting review */
  { id: 'principle-of-charity', family: 'toolkit', kind: 'toolkit',
    name: 'The principle of charity', aka: 'steel-manning',
    cite: ['Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)'],
    summary: 'Interpret an argument in its strongest plausible form before evaluating it. Steel-manning goes further: before responding, construct the best possible version of the other side’s case — the version they would sign — and address that. This is a discipline of intellectual honesty, not a courtesy.',
    tell: 'Practice it before every disagreement; it is the direct antidote to the straw man in your own reasoning.',
    answer: 'The Steelman Gym on the title screen trains this round by round.',
    ex: { who: 'Eudora’s notebook', line: 'Before answering Hale, state his case as he would want it stated — then answer that.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'burden-of-proof', family: 'toolkit', kind: 'toolkit',
    name: 'The burden of proof', aka: 'who must show evidence',
    cite: ['Walton, Informal Logic: A Pragmatic Approach, 2nd ed. (Cambridge University Press, 2008)', 'Govier, A Practical Study of Argument, 7th ed. (Wadsworth, 2010)', 'Hamblin, Fallacies (Methuen, 1970)'],
    summary: 'The burden of proof falls on the party making the claim, not on those who decline to accept it. The absence of disproof is not evidence of truth. The principle applies symmetrically: dismissing a well-evidenced claim without engaging the evidence shifts the burden unfairly in the other direction.',
    tell: 'Someone demands that you disprove their claim — or dismisses evidence offered to them without examining it.',
    answer: 'Ask the claimant for their evidence; examine the evidence offered to you.',
    ex: { who: 'a defensive official', line: '“Prove the water is not safe” — when the safety claim was theirs to support.' } },
  /* DRAFT WORDING — awaiting review */
  { id: 'seek-disconfirming', family: 'toolkit', kind: 'toolkit',
    name: 'Seeking disconfirming evidence', aka: 'looking for what would prove you wrong',
    cite: ['Kunda, "The Case for Motivated Reasoning," Psychological Bulletin 108(3) (1990)', 'Kahneman, Thinking, Fast and Slow (Farrar, Straus and Giroux, 2011)'],
    summary: 'Because confirmation bias pulls unaided inquiry toward what you already believe, counteracting it requires deliberate effort: seek out the strongest arguments and evidence against your own position.',
    tell: 'Your own inquiries keep returning the same comfortable answer.',
    answer: 'Ask: what would have to be true for my conclusion to be wrong? Then go look for that.',
    ex: { who: 'Eudora’s notebook', line: 'Before concluding the levy is fair, go and read the fishwives’ petition.' } },
];

/* ----- practice rounds -----
   One round per study card: a synthetic exchange in the game's voice (not canon), and the
   player names the fallacy, bias, tactic or toolkit discipline at work. Each round's `key` is
   the id of the card it tests; each option's `e` is the card it names. The answer key is the
   option whose `e` equals the round's `key`. why-tones mirror the gym's good/bad pattern.
   ALL prose below is DRAFT WORDING — awaiting review. */
const CURR_ROUNDS = [
  /* DRAFT WORDING — awaiting review */
  { id: 'q-affirming-the-consequent', key: 'affirming-the-consequent',
    scene: 'A pamphleteer at the market cross calls out: “If the levy were just, the fishwives would cheer it. They are cheering it. So the levy is just.”',
    ask: 'Which error is at work in the pamphleteer’s reasoning?',
    opts: [
      { e: 'affirming-the-consequent', t: 'Affirming the consequent',
        why: { tone: 'good', t: 'He observed the consequence (cheering) and asserted one possible cause (a just levy) as the only one. The conditional is being read backwards.' } },
      { e: 'denying-the-antecedent', t: 'Denying the antecedent',
        why: { tone: 'bad', t: 'Nothing is denied here — the condition is affirmed, not denied. This is its mirror error.' } },
      { e: 'red-herring', t: 'A red herring',
        why: { tone: 'bad', t: 'He never changes the subject; he stays on the levy but reasons from it wrongly.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-denying-the-antecedent', key: 'denying-the-antecedent',
    scene: 'An older student tells a first-year: “If you keep a lantern lit you will find your way. You let yours go out. So you will never find your way.”',
    ask: 'Which error is at work in this reasoning?',
    opts: [
      { e: 'denying-the-antecedent', t: 'Denying the antecedent',
        why: { tone: 'good', t: 'The condition (lantern lit) is denied, and the consequence (finding the way) is denied with it — as if no other light or guide existed.' } },
      { e: 'affirming-the-consequent', t: 'Affirming the consequent',
        why: { tone: 'bad', t: 'The consequence is not observed and traced back to a cause; the condition is denied and the consequence denied along with it.' } },
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'bad', t: 'No sample is being generalized; this is an error in handling a single conditional.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-undistributed-middle', key: 'undistributed-middle',
    scene: 'At the Common House a debater argues: “All Academy scholars value evidence; some harbor clerks value evidence; so some harbor clerks are Academy scholars.”',
    ask: 'Which error is at work in this argument?',
    opts: [
      { e: 'undistributed-middle', t: 'The undistributed middle',
        why: { tone: 'good', t: 'Two groups sharing one property (valuing evidence) are treated as overlapping in membership. The shared trait proves nothing about identity.' } },
      { e: 'composition', t: 'The fallacy of composition',
        why: { tone: 'bad', t: 'Nothing is inferred from parts to a whole here; the error is about shared predicates between categories.' } },
      { e: 'equivocation', t: 'Equivocation',
        why: { tone: 'bad', t: 'No word shifts meaning; “value evidence” keeps one sense throughout.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-existential-fallacy', key: 'existential-fallacy',
    scene: 'A nervous archivist mutters: “Every dragon in the archive is catalogued. Therefore at least one dragon is catalogued.”',
    ask: 'Which error is at work in this reasoning?',
    opts: [
      { e: 'existential-fallacy', t: 'The existential fallacy',
        why: { tone: 'good', t: 'A universal claim (“every dragon is catalogued”) is used to conclude that something exists — but an empty class makes the universal true all the same.' } },
      { e: 'undistributed-middle', t: 'The undistributed middle',
        why: { tone: 'bad', t: 'Only one category is involved; there is no shared-predicate trick between two groups.' } },
      { e: 'misleading-average', t: 'The misleading average',
        why: { tone: 'bad', t: 'No statistic is applied to an individual; the error is about existence, not averages.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-red-herring', key: 'red-herring',
    scene: 'Accused at the hearing of fouling the creek, the dye-works owner answers by listing his gifts to the orphanage, his years of service, and his late wife’s charities.',
    ask: 'Which error is at work in this reply?',
    opts: [
      { e: 'red-herring', t: 'A red herring',
        why: { tone: 'good', t: 'Every point he makes may be genuine — and none of them touches the question asked: what the dye-works put in the creek.' } },
      { e: 'appeal-to-emotion', t: 'Appeals to emotion',
        why: { tone: 'bad', t: 'He is not primarily working your feelings; he has changed the subject entirely.' } },
      { e: 'suppressed-evidence', t: 'Suppressed evidence',
        why: { tone: 'bad', t: 'He is not selectively presenting evidence on the creek question; he has left the question behind.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-emotion', key: 'appeal-to-emotion',
    scene: 'A levy collector says: “Think of the children of Lowmarket — how can you oppose the levy?” He says it before a single figure is given.',
    ask: 'Which error is at work in this appeal?',
    opts: [
      { e: 'appeal-to-emotion', t: 'Appeals to emotion',
        why: { tone: 'good', t: 'Pity is asked to do the work of evidence: no figure, no account, only the feeling the children inspire.' } },
      { e: 'appeal-to-force', t: 'The appeal to force',
        why: { tone: 'bad', t: 'No threat is made; the pressure is on your pity, not on your safety.' } },
      { e: 'appeal-to-popularity', t: 'The appeal to popularity',
        why: { tone: 'bad', t: 'No crowd or majority is invoked; the appeal is to feeling, not numbers.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-force', key: 'appeal-to-force',
    scene: 'A guild enforcer leans on the table: “Sign the petition, or don’t expect the harbor guild to remember you kindly.”',
    ask: 'Which error is at work in this appeal?',
    opts: [
      { e: 'appeal-to-force', t: 'The appeal to force',
        why: { tone: 'good', t: 'What happens to you if you refuse is described instead of whether the petition is right. A threat is not evidence.' } },
      { e: 'appeal-to-emotion', t: 'Appeals to emotion',
        why: { tone: 'bad', t: 'Fear is involved, but the mechanism is an explicit threat of consequences, not a felt appeal like pity or outrage.' } },
      { e: 'tu-quoque', t: 'Tu quoque',
        why: { tone: 'bad', t: 'No one’s hypocrisy is pointed at; the pressure is a direct threat.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-popularity', key: 'appeal-to-popularity',
    scene: 'A stallholder says: “Half the market wears the guild’s colors. You would not think the guild wrong, would you?”',
    ask: 'Which error is at work in this appeal?',
    opts: [
      { e: 'appeal-to-popularity', t: 'The appeal to popularity',
        why: { tone: 'good', t: 'The number of wearers is offered as evidence that the guild is right. Company is not proof.' } },
      { e: 'misused-authority', t: 'The misused appeal to authority',
        why: { tone: 'bad', t: 'No expert or famous name is cited; the appeal is to how many people agree.' } },
      { e: 'appeal-to-tradition', t: 'The appeal to tradition',
        why: { tone: 'bad', t: 'Nothing about how long the practice has lasted is mentioned; the appeal is to present numbers.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-hasty-generalization', key: 'hasty-generalization',
    scene: 'A traveler reports: “I met two rude porters this week. The porters of this city are all rude.”',
    ask: 'Which error is at work in this conclusion?',
    opts: [
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'good', t: 'Two cases are made to stand for an entire city’s porters. The sample is far too small for the conclusion.' } },
      { e: 'biased-sample', t: 'The biased sample',
        why: { tone: 'bad', t: 'The problem is how few cases were seen, not that the cases were chosen from a skewed group.' } },
      { e: 'availability-heuristic', t: 'The availability heuristic',
        why: { tone: 'bad', t: 'That bias is about vivid examples feeling frequent; here a conclusion is explicitly drawn from too few cases.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-biased-sample', key: 'biased-sample',
    scene: 'A guild surveyor announces: “Nine in ten of those surveyed are satisfied with the guild.” The survey forms were handed only to the guild’s most loyal members.',
    ask: 'Which error is at work in this survey?',
    opts: [
      { e: 'biased-sample', t: 'The biased sample',
        why: { tone: 'good', t: 'The sample is large enough in feeling but drawn only from those likely to agree. Who was never asked is the tell.' } },
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'bad', t: 'The sample is not too small; it is unrepresentative. Size is not the problem here.' } },
      { e: 'confirmation-bias', t: 'Confirmation bias',
        why: { tone: 'bad', t: 'That is a private tendency of the mind; this is a public flaw in how the survey was constructed.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-complex-question', key: 'complex-question',
    scene: 'A council clerk asks a young trader: “Have you stopped taking the guild’s silver?” The trader has never been accused of taking any.',
    ask: 'Which error is at work in this question?',
    opts: [
      { e: 'complex-question', t: 'The complex (loaded) question',
        why: { tone: 'good', t: 'Any direct answer — yes or no — grants that silver was taken. The trap is in the frame, so the frame must be refused.' } },
      { e: 'special-pleading', t: 'Special pleading',
        why: { tone: 'bad', t: 'No double standard between cases is being applied; the problem is an assumption hidden inside the question.' } },
      { e: 'false-dilemma', t: 'The false dilemma',
        why: { tone: 'bad', t: 'Two options are not being forced on a decision; an unproven assumption is being forced into an answer.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-special-pleading', key: 'special-pleading',
    scene: 'A councilor says: “Our levy is a fair share; theirs is theft.” The two levies are collected in the same way, at the same rate.',
    ask: 'Which error is at work in this judgment?',
    opts: [
      { e: 'special-pleading', t: 'Special pleading',
        why: { tone: 'good', t: 'The same act is judged differently depending on whose side does it. The rule shifts when the case is the speaker’s own.' } },
      { e: 'tu-quoque', t: 'Tu quoque',
        why: { tone: 'bad', t: 'No one’s past conduct is being pointed at; the speaker simply applies two standards.' } },
      { e: 'no-true-scotsman', t: 'No true Scotsman',
        why: { tone: 'bad', t: 'No category is being redefined to expel a counterexample; the categories stay fixed and the standard moves.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-no-true-scotsman', key: 'no-true-scotsman',
    scene: 'After an Aster scholar is caught misreading a ledger, a defender says: “No true Aster scholar would misread a ledger.”',
    ask: 'Which error is at work in this defense?',
    opts: [
      { e: 'no-true-scotsman', t: 'No true Scotsman',
        why: { tone: 'good', t: 'The counterexample is expelled by redefining who counts as a true scholar. The claim becomes impossible to test.' } },
      { e: 'special-pleading', t: 'Special pleading',
        why: { tone: 'bad', t: 'The speaker is not exempting themselves from a rule; they are narrowing a category to dodge the evidence.' } },
      { e: 'goalpost-shifting', t: 'Goalpost-shifting',
        why: { tone: 'bad', t: 'No standard of proof is being raised; the definition of the group is what moves.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-nirvana-fallacy', key: 'nirvana-fallacy',
    scene: 'A council voice dismisses the new pump: “It will not end every drought forever. What use is it?”',
    ask: 'Which error is at work in this dismissal?',
    opts: [
      { e: 'nirvana-fallacy', t: 'The nirvana fallacy',
        why: { tone: 'good', t: 'A workable option is measured against a perfect ideal nothing could meet, instead of against what would happen without it.' } },
      { e: 'false-dilemma', t: 'The false dilemma',
        why: { tone: 'bad', t: 'No two-option choice is being forced; a single proposal is being held to an impossible standard.' } },
      { e: 'suppressed-evidence', t: 'Suppressed evidence',
        why: { tone: 'bad', t: 'Evidence is not being selectively presented; the proposal is being judged against perfection.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-suppressed-evidence', key: 'suppressed-evidence',
    scene: 'A water company’s report on the creek mentions every clean week in the year — and none of the eleven sickened households.',
    ask: 'Which error is at work in this report?',
    opts: [
      { e: 'suppressed-evidence', t: 'Suppressed evidence (cherry-picking)',
        why: { tone: 'good', t: 'Only the supporting evidence is presented while substantial countervailing evidence is left out. Ask what is absent.' } },
      { e: 'red-herring', t: 'A red herring',
        why: { tone: 'bad', t: 'The report stays on the subject of the creek; it simply tells only one side of it.' } },
      { e: 'biased-sample', t: 'The biased sample',
        why: { tone: 'bad', t: 'This is not a survey with a skewed sample; it is a presentation that omits what it knows.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-equivocation', key: 'equivocation',
    scene: 'A clever debater argues: “The law of gravity binds everything; the law binds the guilty; so gravity demands the punishment of the guilty.”',
    ask: 'Which error is at work in this argument?',
    opts: [
      { e: 'equivocation', t: 'Equivocation',
        why: { tone: 'good', t: '“Law” shifts from a physical regularity to a legal rule mid-argument, and the conclusion trades on both senses at once.' } },
      { e: 'amphiboly', t: 'Amphiboly',
        why: { tone: 'bad', t: 'The trick is in the word’s meaning, not in the sentence’s grammar.' } },
      { e: 'composition', t: 'The fallacy of composition',
        why: { tone: 'bad', t: 'Nothing is inferred from parts to a whole; one word is doing two jobs.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-amphiboly', key: 'amphiboly',
    scene: 'A gossip at the fountain says: “Visiting inspectors can be tedious,” and smiles as the inspectors themselves look over.',
    ask: 'Which error is at work in this remark?',
    opts: [
      { e: 'amphiboly', t: 'Amphiboly',
        why: { tone: 'good', t: 'The sentence’s grammar carries two readings — the inspectors are tedious, or visiting them is — and the smile exploits the ambiguity.' } },
      { e: 'equivocation', t: 'Equivocation',
        why: { tone: 'bad', t: 'No word changes meaning between premises; the sentence structure itself is ambiguous.' } },
      { e: 'misleading-average', t: 'The misleading average',
        why: { tone: 'bad', t: 'No statistic is involved; the trick is grammatical.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-composition', key: 'composition',
    scene: 'A team captain boasts: “Every player on our crew is excellent; therefore the crew will win.”',
    ask: 'Which error is at work in this boast?',
    opts: [
      { e: 'composition', t: 'The fallacy of composition',
        why: { tone: 'good', t: 'Excellence of each part is inferred to excellence of the whole — but crew coordination, balance and roles are properties of the whole, not the parts.' } },
      { e: 'division', t: 'The fallacy of division',
        why: { tone: 'bad', t: 'The inference runs from parts to whole here, not from whole to parts.' } },
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'bad', t: 'The parts were all examined; the error is the transfer from parts to whole, not a small sample.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-division', key: 'division',
    scene: 'A boastful coxswain says: “The crew is the best on the island, so every rower in it is the best.”',
    ask: 'Which error is at work in this boast?',
    opts: [
      { e: 'division', t: 'The fallacy of division',
        why: { tone: 'good', t: 'A property of the whole (the crew being best) is handed down to each part (every rower). The group’s quality does not belong to each member individually.' } },
      { e: 'composition', t: 'The fallacy of composition',
        why: { tone: 'bad', t: 'The inference runs from whole to parts here — the reverse of composition.' } },
      { e: 'misleading-average', t: 'The misleading average',
        why: { tone: 'bad', t: 'No average is cited; a group property is applied to individuals directly.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-misleading-average', key: 'misleading-average',
    scene: 'A prosperous stranger says: “Average income on this street is high — so the woman at that stall is surely wealthy.”',
    ask: 'Which error is at work in this inference?',
    opts: [
      { e: 'misleading-average', t: 'The misleading average',
        why: { tone: 'good', t: 'A group statistic is applied to one individual, ignoring the distribution — the average may be carried by a few extreme values at the top.' } },
      { e: 'division', t: 'The fallacy of division',
        why: { tone: 'bad', t: 'Close, but the tell is the average: a summary statistic is being read as a fact about a particular person.' } },
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'bad', t: 'The inference is not from too few cases to a class; it is from a group measure to an individual.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-confirmation-bias', key: 'confirmation-bias',
    scene: 'A clerk who believes the guild is corrupt remembers every sharp practice he hears of — and forgets every honest audit he is shown.',
    ask: 'Which bias is at work in this clerk?',
    opts: [
      { e: 'confirmation-bias', t: 'Confirmation bias',
        why: { tone: 'good', t: 'He seeks, interprets and remembers what confirms what he already believes, and lets the disconfirming evidence slide away.' } },
      { e: 'availability-heuristic', t: 'The availability heuristic',
        why: { tone: 'bad', t: 'That bias is about vivid examples feeling frequent; this is about belief-driven selection of what to notice and remember.' } },
      { e: 'suppressed-evidence', t: 'Suppressed evidence',
        why: { tone: 'bad', t: 'That is a deliberate presentation to others; this is an private, often unconscious, filter in one mind.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-availability-heuristic', key: 'availability-heuristic',
    scene: 'After three dramatic fire stories in one broadsheet, a reader tells everyone: “This city is burning down weekly.”',
    ask: 'Which bias is at work in this reader?',
    opts: [
      { e: 'availability-heuristic', t: 'The availability heuristic',
        why: { tone: 'good', t: 'Vivid, recently seen examples create the feeling of a trend. What comes to mind easily is judged frequent — regardless of the counts.' } },
      { e: 'hasty-generalization', t: 'Hasty generalization',
        why: { tone: 'bad', t: 'The reader is not consciously reasoning from a sample; the feeling of frequency comes from how easily examples come to mind.' } },
      { e: 'confirmation-bias', t: 'Confirmation bias',
        why: { tone: 'bad', t: 'No prior belief is being protected here; the sense of trend comes from the vividness and recency of the stories.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-straw-man', key: 'straw-man',
    scene: 'A campaign speaker tells the crowd: “My opponent wants every crown spent on books and none on drains.” The opponent asked only for the library’s share.',
    ask: 'Which tactic is at work in this speech?',
    opts: [
      { e: 'straw-man', t: 'The straw man',
        why: { tone: 'good', t: 'The opponent’s position has been made more extreme and then attacked. Answer the case actually made — in its strongest form — not the caricature.' } },
      { e: 'ad-hominem', t: 'Ad hominem',
        why: { tone: 'bad', t: 'The opponent’s character is not attacked; their position is distorted.' } },
      { e: 'red-herring', t: 'A red herring',
        why: { tone: 'bad', t: 'The subject has not changed — the library and the drains — but the position on it has been misstated.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-false-dilemma', key: 'false-dilemma',
    scene: 'In an emergency a harbor master declares: “Either you fund the wall this week, or you let the sea take the lower town.”',
    ask: 'Which tactic is at work in this declaration?',
    opts: [
      { e: 'false-dilemma', t: 'The false dilemma',
        why: { tone: 'good', t: 'A complex choice is compressed into two options under time pressure. Ask what the third option would be — a smaller wall, a later week, shared cost.' } },
      { e: 'nirvana-fallacy', t: 'The nirvana fallacy',
        why: { tone: 'bad', t: 'No proposal is being rejected for imperfection; options are being removed from the table.' } },
      { e: 'appeal-to-force', t: 'The appeal to force',
        why: { tone: 'bad', t: 'No threat against you personally is made; the pressure is the forced either/or itself.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-tu-quoque', key: 'tu-quoque',
    scene: 'A warehouse owner sneers: “You kept oil inside your own warehouse last winter — so your fire order is worthless.”',
    ask: 'Which tactic is at work in this reply?',
    opts: [
      { e: 'tu-quoque', t: 'Tu quoque (“you too”)',
        why: { tone: 'good', t: 'Attention shifts from the fire order’s merits to the speaker’s own conduct. Whether he kept oil inside says nothing about whether the order is right.' } },
      { e: 'ad-hominem', t: 'Ad hominem',
        why: { tone: 'bad', t: 'Close, but the attack is specifically “you do it too” — his conduct, not his character in general.' } },
      { e: 'special-pleading', t: 'Special pleading',
        why: { tone: 'bad', t: 'No double standard is being applied by the speaker; he is pointing at someone else’s inconsistency.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-ad-hominem', key: 'ad-hominem',
    scene: 'Under a broadsheet article about tide tables, a comment reads: “Only a harbor-bred fool would read the tide tables wrong.”',
    ask: 'Which tactic is at work in this comment?',
    opts: [
      { e: 'ad-hominem', t: 'Ad hominem',
        why: { tone: 'good', t: 'The person is attacked — his breeding, his intelligence — instead of his reading of the tables. Who someone is does not settle what they said.' } },
      { e: 'straw-man', t: 'The straw man',
        why: { tone: 'bad', t: 'The article’s position is not distorted; the writer himself is insulted.' } },
      { e: 'tu-quoque', t: 'Tu quoque',
        why: { tone: 'bad', t: 'No “you do it too” is alleged; the attack is on the person, not on their consistency.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-loyalty', key: 'appeal-to-loyalty',
    scene: 'A guild orator cries: “Real dockers stand with the guild — whatever the ledger says.”',
    ask: 'Which tactic is at work in this cry?',
    opts: [
      { e: 'appeal-to-loyalty', t: 'The appeal to in-group loyalty',
        why: { tone: 'good', t: 'Supporting the guild is equated with being a real docker; disagreement is framed as betrayal. Loyalty is not evidence — the ledger still says what it says.' } },
      { e: 'appeal-to-popularity', t: 'The appeal to popularity',
        why: { tone: 'bad', t: 'No count of supporters is offered; the appeal is to identity and belonging.' } },
      { e: 'appeal-to-tradition', t: 'The appeal to tradition',
        why: { tone: 'bad', t: 'Nothing about how long the guild has existed is invoked; the appeal is to loyalty now.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-misused-authority', key: 'misused-authority',
    scene: 'An advertisement for lamp oil features a famous actress who has never worked with oil, lamps or harbors.',
    ask: 'Which tactic is at work in this advertisement?',
    opts: [
      { e: 'misused-authority', t: 'The misused appeal to authority',
        why: { tone: 'good', t: 'Fame is treated as expertise. Her renown lies in another field entirely; ask what qualifies her on lamp oil specifically.' } },
      { e: 'appeal-to-nature', t: 'The appeal to nature',
        why: { tone: 'bad', t: 'Nothing “natural” is claimed; the appeal is to a famous name.' } },
      { e: 'appeal-to-popularity', t: 'The appeal to popularity',
        why: { tone: 'bad', t: 'It is one famous person, not a multitude of endorsers; the error is misplaced authority, not numbers.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-nature', key: 'appeal-to-nature',
    scene: 'A peddler calls: “Pressed from pure harbor botanicals — nothing artificial, so it must be safe.”',
    ask: 'Which tactic is at work in this pitch?',
    opts: [
      { e: 'appeal-to-nature', t: 'The appeal to nature',
        why: { tone: 'good', t: '“Natural” is offered as the guarantee of safety. The label does the work evidence should do; natural things can harm.' } },
      { e: 'misused-authority', t: 'The misused appeal to authority',
        why: { tone: 'bad', t: 'No expert is cited; the appeal is to the word “natural” itself.' } },
      { e: 'appeal-to-tradition', t: 'The appeal to tradition',
        why: { tone: 'bad', t: 'No long usage is invoked; the appeal is to naturalness, not age.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-appeal-to-tradition', key: 'appeal-to-tradition',
    scene: 'A gate warden says: “The levy has been collected at the harbor gate for sixty years; that is reason enough.”',
    ask: 'Which tactic is at work in this defense?',
    opts: [
      { e: 'appeal-to-tradition', t: 'The appeal to tradition',
        why: { tone: 'good', t: 'Age is offered as the justification. Ask whether the reasons that started the practice still hold today.' } },
      { e: 'appeal-to-nature', t: 'The appeal to nature',
        why: { tone: 'bad', t: 'Nothing natural or unnatural is claimed; the appeal is to how long it has been done.' } },
      { e: 'special-pleading', t: 'Special pleading',
        why: { tone: 'bad', t: 'No double standard between cases is applied; a single practice is defended by its age.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-goalpost-shifting', key: 'goalpost-shifting',
    scene: 'You produce the survey the clerk demanded. He says: “Now show me the ledgers.” You produce the ledgers. He says: “Now bring me sworn witnesses.” Each demand answered, a harder one replaces it.',
    ask: 'Which tactic is at work in this exchange?',
    opts: [
      { e: 'goalpost-shifting', t: 'Goalpost-shifting',
        why: { tone: 'good', t: 'The standard of proof is raised each time it is met, so the claim can never be satisfied. Fix the standard in advance and hold him to it.' } },
      { e: 'motte-and-bailey', t: 'Motte-and-bailey',
        why: { tone: 'bad', t: 'The position is not expanding and contracting; the demands keep growing.' } },
      { e: 'suppressed-evidence', t: 'Suppressed evidence',
        why: { tone: 'bad', t: 'He is not hiding evidence; he is endlessly demanding more of it.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-motte-and-bailey', key: 'motte-and-bailey',
    scene: 'A guild spokesman says: “The guild never misuses its powers.” Challenged, he retreats to: “The guild has some legitimate powers.” Unchallenged again, he returns to: “never misuses.”',
    ask: 'Which tactic is at work in this exchange?',
    opts: [
      { e: 'motte-and-bailey', t: 'Motte-and-bailey',
        why: { tone: 'good', t: 'The bold claim (the bailey) is advanced, and when pressed the speaker retreats to the modest one (the motte), then returns to the bold. Pin down which claim is actually being defended.' } },
      { e: 'goalpost-shifting', t: 'Goalpost-shifting',
        why: { tone: 'bad', t: 'No standard of proof keeps rising; the position itself expands and contracts.' } },
      { e: 'straw-man', t: 'The straw man',
        why: { tone: 'bad', t: 'No opponent’s position is being distorted; the speaker’s own position is what shifts.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-principle-of-charity', key: 'principle-of-charity',
    scene: 'Before answering Councilor Hale about the drains, you restate his case exactly as he would want it stated — the survey, the lives, the years of neglect — and only then answer it.',
    ask: 'Which discipline from the toolkit is being practiced here?',
    opts: [
      { e: 'principle-of-charity', t: 'The principle of charity (steel-manning)',
        why: { tone: 'good', t: 'You interpreted his argument in its strongest plausible form before evaluating it — the direct antidote to the straw man in your own reasoning. The Steelman Gym trains this.' } },
      { e: 'burden-of-proof', t: 'The burden of proof',
        why: { tone: 'bad', t: 'No one is being asked to show evidence here; you are restating his case fairly before answering.' } },
      { e: 'seek-disconfirming', t: 'Seeking disconfirming evidence',
        why: { tone: 'bad', t: 'You are not looking for evidence against your own view; you are stating someone else’s case at its strongest.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-burden-of-proof', key: 'burden-of-proof',
    scene: 'An official whose report claims the water is safe snaps at you: “Prove the water is not safe.”',
    ask: 'Which discipline from the toolkit does this scene call for?',
    opts: [
      { e: 'burden-of-proof', t: 'The burden of proof',
        why: { tone: 'good', t: 'The safety claim was his to support; the absence of your disproof is not evidence of his claim. Ask him for his evidence — and examine any he offers.' } },
      { e: 'principle-of-charity', t: 'The principle of charity (steel-manning)',
        why: { tone: 'bad', t: 'The issue is not how to state his case fairly; it is who must produce the evidence.' } },
      { e: 'confirmation-bias', t: 'Confirmation bias',
        why: { tone: 'bad', t: 'That is a private tendency of the mind; this is a public demand about who must prove what.' } },
    ] },
  /* DRAFT WORDING — awaiting review */
  { id: 'q-seek-disconfirming', key: 'seek-disconfirming',
    scene: 'Before concluding that the levy is fair, you go and read the fishwives’ petition — the strongest case against your own tentative conclusion.',
    ask: 'Which discipline from the toolkit is being practiced here?',
    opts: [
      { e: 'seek-disconfirming', t: 'Seeking disconfirming evidence',
        why: { tone: 'good', t: 'Because confirmation bias pulls unaided inquiry toward what you already believe, you deliberately sought the strongest evidence against your own position.' } },
      { e: 'confirmation-bias', t: 'Confirmation bias',
        why: { tone: 'bad', t: 'That is the tendency being counteracted here, not the discipline being practiced.' } },
      { e: 'burden-of-proof', t: 'The burden of proof',
        why: { tone: 'bad', t: 'No one is demanding proof from anyone; you are testing your own conclusion against its best opponent.' } },
    ] },
];

/* ---------------- pure logic: no DOM, no engine globals, no ambient storage ----------------
   Everything here takes its inputs as arguments so tests/curriculum-node.js can exercise it in
   plain Node with a localStorage stub. */

function currNewStats() {
  return { v: 1, rounds: 0, correct: 0, streak: 0, best: 0, idx: 0 };
}

/* the answer key of a round: the id (index as string) of the option naming the round's key card */
function currAnswerKey(round) {
  const i = (round.opts || []).findIndex((o) => o.e === round.key);
  return i < 0 ? null : String(i);
}

/* the study card a round tests */
function currEntry(id) {
  return CURRICULUM_ENTRIES.find((e) => e.id === id) || null;
}
function currEntries(famId) {
  return CURRICULUM_ENTRIES.filter((e) => !famId || e.family === famId);
}

/* grade a choice: { ok, tone, why, entry } or null for an unknown choice.
   ok is true only for the option naming the round's key card; tone mirrors the gym's
   good/bad why-tone pattern. `entry` is the key card, so feedback can show its citation. */
function currGrade(round, choiceId) {
  const i = Number(choiceId);
  const o = (round.opts || [])[i];
  if (!o || String(i) !== String(choiceId)) return null;
  return { ok: o.e === round.key, tone: o.why.tone, why: o.why.t, entry: currEntry(round.key) };
}

/* score one played round. Pure: returns a NEW stats object, never mutates its argument.
   Advances idx to the next round (wrapping), so a session cycles through all rounds. */
function currScoreRound(stats, ok) {
  const s = Object.assign(currNewStats(), stats);
  const streak = ok ? s.streak + 1 : 0;
  return {
    v: 1,
    rounds: s.rounds + 1,
    correct: s.correct + (ok ? 1 : 0),
    streak: streak,
    best: Math.max(s.best, streak),
    idx: (s.idx + 1) % CURR_ROUNDS.length,
  };
}

function currCurrentRound(stats) {
  const i = ((stats && stats.idx) | 0) % CURR_ROUNDS.length;
  return CURR_ROUNDS[i < 0 ? i + CURR_ROUNDS.length : i];
}

/* One single raw read, so the displayed/graded stats and the snapshot binding can never come from
   two incoherent reads. kind: 'missing' (key absent) | 'unreadable' (getItem threw — DISTINCT
   from missing) | 'unknown' (present but corrupt/empty/foreign/newer format) | 'v1' (supported). */
function currRead(store) {
  const d = currNewStats();
  if (!store) return { kind: 'missing', raw: null, stats: d };
  let raw = null;
  try { raw = store.getItem(CURR_KEY); } catch (e) { return { kind: 'unreadable', raw: null, stats: d }; }
  if (raw === null) return { kind: 'missing', raw: null, stats: d };
  let o = null;
  try { o = JSON.parse(raw); } catch (e) { return { kind: 'unknown', raw, stats: d }; }
  // v1 explicitly, or a legacy object without a version field; any other v is a future format.
  if (!o || typeof o !== 'object' || (o.v !== undefined && o.v !== 1)) return { kind: 'unknown', raw, stats: d };
  const num = (v) => { const n = Math.floor(Number(v)); return isFinite(n) && n > 0 ? n : 0; };
  return {
    kind: 'v1', raw,
    stats: {
      v: 1,
      rounds: num(o.rounds),
      correct: num(o.correct),
      streak: num(o.streak),
      best: Math.max(num(o.best), num(o.streak)),
      idx: num(o.idx) % CURR_ROUNDS.length,
    },
  };
}

/* storage round-trip. `store` is any localStorage-like { getItem, setItem }; pass null to get
   in-memory defaults. Load coerces and clamps so a corrupt or foreign value can never break the
   academy or leak into campaign state. Writes go ONLY to CURR_KEY. */
function currLoadStats(store) {
  return currRead(store).stats;
}

/* Save with exact readback: 'saved' only when the stored bytes equal the serialized write;
   'unverified' when the write returned but readback is unavailable or differs (silent no-op
   write); 'failed' when setItem threw. Never claims kept progress without a verified match. */
function currSaveStatsVerified(store, stats) {
  if (!store) return 'failed';
  const s = JSON.stringify(stats);
  try { store.setItem(CURR_KEY, s); } catch (e) { return 'failed'; }
  let back = null;
  try { back = store.getItem(CURR_KEY); } catch (e) { return 'unverified'; }
  return back === s ? 'saved' : 'unverified';
}

function currSaveStats(store, stats) {
  return currSaveStatsVerified(store, stats) === 'saved';
}

function currStatsLine(stats) {
  return 'Rounds played: ' + stats.rounds + ' · Named correctly: ' + stats.correct + ' · Best streak: ' + stats.best;
}

/* ---------------- runtime UI ----------------
   Called only at runtime, after engine.js has loaded. The engine's helpers are IIFE-scoped, so
   this drives the same modal DOM the engine uses (#modal/#modalBody/#modalClose) with the same
   classes; it never calls into campaign state (G, S) and never writes campaign keys. */

function currStore() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
}
function currEsc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* transient view state (not persisted): 'practice' rounds or 'study' cards, and the open family */
let currView = { mode: 'practice', fam: null, roundId: null, snapRaw: null, snapSet: false, fbRoundId: null, note: null };

function currCardHtml(e) {
  let h = '<div class="currCard">';
  h += '<h3>' + currEsc(e.name) + (e.aka ? ' <span class="sub small">(' + currEsc(e.aka) + ')</span>' : '') + '</h3>';
  h += '<p class="sub small">Reference: ' + currEsc(e.cite.join(' · ')) + '</p>';
  h += '<p>' + currEsc(e.summary) + '</p>';
  h += '<p><b>Spot it:</b> ' + currEsc(e.tell) + '</p>';
  h += '<p><b>Answer it:</b> ' + currEsc(e.answer) + '</p>';
  h += '<p class="lask"><b>' + currEsc(e.ex.who) + ':</b> \u201C' + currEsc(e.ex.line) + '\u201D</p>';
  h += '</div>';
  return h;
}

/* The exact raw string of CURR_KEY right now (null when missing/unreadable). */
function currRaw(store) {
  return currRead(store).raw;
}

function currRender(stats, fb, round) {
  // A fresh question display binds the exact raw storage snapshot + displayed round, so a stale
  // or already-consumed click can be refused (below) even when the round id wraps around.
  const r0 = round || currCurrentRound(stats);
  if (!fb) { currView.roundId = r0.id; currView.snapRaw = currRaw(currStore()); currView.snapSet = true; }
  if (fb) currView.fbRoundId = r0.id; // feedback keeps the ANSWERED round on screen until Next
  const m = document.querySelector('#modal'), body = document.querySelector('#modalBody');
  if (!m || !body) return false;
  const note = currView.note || null;
  currView.note = null;
  let h = '<div id="currRound">';
  h += '<h2>The Lantern Academy</h2>';
  h += '<p class="sub">Study and practice only. Nothing here touches your campaign, its notebook or its save. Every card is DRAFT WORDING, awaiting review.</p>';
  h += '<p class="sub small">' + currEsc(currStatsLine(stats)) + '</p>';
  // DRAFT WORDING — awaiting review. Transient status line (stale round refreshed, save failed, unknown format).
  if (note) h += '<p class="pmsg bad" role="status" id="currNote">' + currEsc(note) + '</p>';
  h += '<div class="row btns">' +
       '<button class="btn ' + (currView.mode === 'study' ? 'primary' : 'ghost') + '" id="currModeStudy">Study the cards</button>' +
       '<button class="btn ' + (currView.mode === 'practice' ? 'primary' : 'ghost') + '" id="currModePractice">Practice rounds</button>' +
       '</div>';
  if (currView.mode === 'study') {
    if (!currView.fam) {
      h += '<div class="opts">' + CURR_FAMILIES.map((f) =>
        '<button class="choice" data-currfam="' + currEsc(f.id) + '">' + currEsc(f.name) +
        ' <span class="sub small">' + currEntries(f.id).length + ' cards</span></button>').join('') + '</div>';
    } else {
      const f = CURR_FAMILIES.find((x) => x.id === currView.fam);
      h += '<p class="sub"><b>' + currEsc(f ? f.name : '') + '</b> — ' + currEsc(f ? f.blurb : '') + '</p>';
      h += currEntries(currView.fam).map(currCardHtml).join('');
      h += '<div class="row btns"><button class="btn ghost" id="currBackFams">All families</button></div>';
    }
  } else {
    const r = r0;
    h += '<p class="lask">' + currEsc(r.scene) + '</p>';
    h += '<p>' + currEsc(r.ask) + '</p>';
    if (!fb) {
      h += '<div class="opts">' + r.opts.map((o, i) =>
        '<button class="choice" data-curr="' + i + '">' + currEsc(o.t) + '</button>').join('') + '</div>';
    } else {
      h += '<p class="pmsg ' + (fb.ok ? 'good' : 'bad') + '" role="status">' + currEsc(fb.why) + '</p>';
      if (fb.entry) {
        h += '<p class="sub small">Card: <b>' + currEsc(fb.entry.name) + '</b> · Reference: ' + currEsc(fb.entry.cite.join(' · ')) + '</p>';
      }
      h += '<div class="row btns"><button class="btn primary" id="currNext">Next round</button>' +
           '<button class="btn ghost" id="currCloseBtn">Close the academy</button></div>';
    }
  }
  h += '</div>';
  m.className = 'open gym';
  currHookDismissFocus();
  body.innerHTML = h;
  m.scrollTop = 0; body.scrollTop = 0;
  const h2 = body.querySelector('h2');
  m.setAttribute('aria-label', h2 ? h2.textContent : 'The Lantern Academy');
  const c = document.querySelector('#modalClose');
  if (c && c.focus) try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); }
  body.querySelectorAll('.opts .choice[data-curr]').forEach((b) => {
    b.onclick = () => currChoose(b.getAttribute('data-curr'));
  });
  body.querySelectorAll('.opts .choice[data-currfam]').forEach((b) => {
    b.onclick = () => { currView = { mode: 'study', fam: b.getAttribute('data-currfam') }; currRender(currLoadStats(currStore()), null); };
  });
  const ms = document.querySelector('#currModeStudy');
  if (ms) ms.onclick = () => { currView = { mode: 'study', fam: null }; currRender(currLoadStats(currStore()), null); };
  const mp = document.querySelector('#currModePractice');
  if (mp) mp.onclick = () => { currView = { mode: 'practice', fam: null }; currRender(currLoadStats(currStore()), null); };
  const bf = document.querySelector('#currBackFams');
  if (bf) bf.onclick = () => { currView = { mode: 'study', fam: null }; currRender(currLoadStats(currStore()), null); };
  const nx = document.querySelector('#currNext');
  if (nx) nx.onclick = () => currRender(currLoadStats(currStore()), null);
  const cl = document.querySelector('#currCloseBtn');
  if (cl) cl.onclick = () => currClose();
  return true;
}

/* Raw-storage kind for CURR_KEY, from a single read: 'missing' | 'v1' | 'unknown' | 'unreadable'.
   Unknown/corrupt/unreadable raw data is never overwritten — see currChoose. */
function currRawKind(store) {
  return currRead(store).kind;
}

function currChoose(choiceId) {
  const store = currStore();
  const read = currRead(store); // ONE read: kind, raw and graded stats stay coherent
  const stats = read.stats;
  const r = currCurrentRound(stats);
  // Refuse a stale or already-consumed click: the exact raw snapshot bound at render time must
  // still match storage (round ids can wrap, so the id check alone is not enough).
  if (currView.mode === 'practice' && currView.snapSet && read.raw !== currView.snapRaw) {
    // DRAFT WORDING — awaiting review.
    currView.note = 'This round changed in another tab or window, so the view was refreshed and nothing was counted.';
    currRender(stats, null);
    return false;
  }
  const g = currGrade(r, choiceId);
  if (!g) return false;
  // Never write over unreadable, corrupt, empty-string, or unknown future-format raw data.
  if (read.kind !== 'v1' && read.kind !== 'missing') {
    // DRAFT WORDING — awaiting review.
    currView.note = 'The saved academy data could not be read or uses a format this version does not recognize, so it was left untouched and this round was not counted.';
    currRender(stats, g, r);
    return false;
  }
  // Recheck the exact raw right before writing; refuse if anything changed since the read above.
  if (currRead(store).raw !== read.raw) {
    // DRAFT WORDING — awaiting review.
    currView.note = 'This round changed in another tab or window, so the view was refreshed and nothing was counted.';
    currRender(currRead(store).stats, null);
    return false;
  }
  const next = currScoreRound(stats, g.ok);
  const res = currSaveStatsVerified(store, next);
  if (res !== 'saved') {
    // 'failed' (quota) or 'unverified' (silent no-op write): show the truthful PERSISTED stats
    // plus an explicit recovery note — never claim progress that was not verified as kept.
    // DRAFT WORDING — awaiting review.
    currView.note = res === 'unverified'
      ? 'The save could not be verified, so this round was not counted as kept. Close and reopen the academy to retry.'
      : 'Storage is unavailable right now, so this round was not kept. Close and reopen the academy to retry.';
    currRender(currRead(store).stats, g, r);
    return false;
  }
  // Feedback render keeps the answered round (and its speaker text) on screen; Next advances.
  return currRender(next, g, r);
}

function currOpen() {
  if (typeof document === 'undefined') return false;
  return currRender(currLoadStats(currStore()), null);
}

/* Mirrors the DOM half of the engine's closeModal (which is IIFE-scoped and cannot be called
   from here): clear the modal. The engine's own Escape/backdrop handlers call its closeModal,
   which also clears this academy's DOM — either path leaves no academy state behind but the
   stats, which are already saved under CURR_KEY. */
/* Return keyboard focus to the visible Academy launcher after the modal closes, so a hidden
   #modalClose never keeps focus after an explicit close or Escape. */
function currFocusLauncher() {
  if (typeof document === 'undefined') return false;
  const b = document.getElementById('currBtn');
  if (!b) return false;
  const visible = b.offsetParent !== null || (b.getClientRects && b.getClientRects().length > 0);
  if (!visible) return false;
  try { b.focus({ preventScroll: true }); } catch (e) { try { b.focus(); } catch (e2) {} }
  return true;
}

/* The engine's own closeModal runs on Escape, on the top #modalClose click, and on backdrop
   clicks, and it also clears this academy's DOM. Hook those dismissals ONCE (flag-guarded, so no
   listeners leak): whenever the academy was open and the shared modal has just closed, move
   focus off the now-hidden #modalClose back to the visible Academy launcher. */
let currDismissHooked = false;
function currHookDismissFocus() {
  if (currDismissHooked || typeof document === 'undefined' || !document.addEventListener) return;
  currDismissHooked = true;
  let currWasOpen = false;
  const afterDismiss = () => {
    const wasOpen = currWasOpen;
    setTimeout(() => {
      if (wasOpen && !currIsOpen() && !document.querySelector('#modal.open')) currFocusLauncher();
    }, 0);
  };
  document.addEventListener('keydown', (e) => {
    if (!e || e.key !== 'Escape') return;
    currWasOpen = currIsOpen();
    afterDismiss();
  });
  document.addEventListener('click', () => { currWasOpen = currIsOpen(); afterDismiss(); }, true);
}

function currClose() {
  if (typeof document === 'undefined') return false;
  const m = document.querySelector('#modal'), body = document.querySelector('#modalBody');
  if (!m || !body) return false;
  m.className = '';
  body.innerHTML = '';
  currFocusLauncher();
  return true;
}

function currIsOpen() {
  if (typeof document === 'undefined') return false;
  const m = document.querySelector('#modal');
  return !!(m && m.classList.contains('open') && document.querySelector('#currRound'));
}

/* Title-screen hook. The PARENT adds one line to engine.js showTitle(), after the LR_GYM line:
       if (window.LR_CURRICULUM) window.LR_CURRICULUM.attachTitleButton();
   This inserts a "Lantern Academy" button into #title .tbtns immediately after the gym button
   (or #replayBtn), idempotently. */
function currAttachTitleButton() {
  if (typeof document === 'undefined') return false;
  const bar = document.querySelector('#title .tbtns');
  if (!bar || document.getElementById('currBtn')) return false;
  const b = document.createElement('button');
  b.id = 'currBtn';
  b.className = 'btn ghost';
  b.textContent = 'Lantern Academy';
  b.onclick = () => currOpen();
  const anchor = document.getElementById('gymBtn') || document.getElementById('replayBtn');
  if (anchor && anchor.parentNode === bar) bar.insertBefore(b, anchor.nextSibling);
  else bar.appendChild(b);
  return true;
}

const LR_CURRICULUM = {
  KEY: CURR_KEY,
  CAMPAIGN_KEYS: CURR_CAMPAIGN_KEYS,
  BIBLIOGRAPHY: CURR_BIBLIOGRAPHY,
  FAMILIES: CURR_FAMILIES,
  ENTRIES: CURRICULUM_ENTRIES,
  ROUNDS: CURR_ROUNDS,
  newStats: currNewStats,
  answerKey: currAnswerKey,
  grade: currGrade,
  scoreRound: currScoreRound,
  currentRound: currCurrentRound,
  loadStats: currLoadStats,
  saveStats: currSaveStats,
  statsLine: currStatsLine,
  entry: currEntry,
  entries: currEntries,
  open: currOpen,
  close: currClose,
  isOpen: currIsOpen,
  choose: currChoose,
  view: () => ({ mode: currView.mode, roundId: currView.roundId, snapRaw: currView.snapRaw, fbRoundId: currView.fbRoundId, note: currView.note }),
  attachTitleButton: currAttachTitleButton,
};
if (typeof window !== 'undefined') window.LR_CURRICULUM = LR_CURRICULUM;
