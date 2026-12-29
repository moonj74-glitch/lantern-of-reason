/* Lantern of Reason — Mission 2: The Market of Promises
   The Archive Quarter, ten days after the Lowmarket hearing. The Market Court awards the contract to fix the Harbor Pump's
   water for good. Core lessons: pin a vague word to a standard, find the unstated premise, weigh an expert's word,
   straw man, false dilemma; also what a witness is in a position to know, and facts versus values.
   Mission 1's outcome is read through G.m1(flag) and G.S.history.m1. */

Object.assign(SPEAKERS, {
  tessaly: { n: 'Arbiter Tessaly', c: '#b9c6e0' },
  lisle: { n: 'Master Lisle', c: '#e0b070' },
  marrow: { n: 'Pell Marrow', c: '#7fd1c8' },
  voss: { n: 'Treasurer Voss', c: '#c8b8a0' },
  brisk: { n: 'Brisk', c: '#e88f6a' },
  ines: { n: 'Ines Vale', c: '#d0a6e0' },
  dunn: { n: 'Hesper Dunn', c: '#e0c060' },
  tamsin: { n: 'Tamsin Rook', c: '#9fd39f' },
  brann: { n: 'Brann', c: '#c9a070' },
  odile: { n: 'Odile', c: '#e2b6a0' },
  bidL: { n: 'The guild’s written bid', c: '#efe0b8' },
  bidM: { n: 'Marrow’s written bid', c: '#efe0b8' },
  levybook: { n: 'The Harbor Levy book', c: '#efe0b8' },
  letter: { n: 'A letter in Eudora’s hand', c: '#f3dfa8' },
  gallery: { n: 'The gallery', c: '#c8c0b0' },
});

/* ---------- Mission 2 evidence ---------- */
Object.assign(CLUES, {
  q_lislebid: { name: 'The guild’s written bid', short: 'Rebuild in sixty days for 900 crowns. The written guarantee: the water will "run clear."',
    text: 'The Pumpwrights’ Guild will rebuild the drain above the Harbor Pump’s cistern and seal the cistern, in sixty days, for nine hundred crowns. In writing, the Guild guarantees the water will "run clear." Master Lisle says "clean."',
    bears: [['What the guarantee covers', 'how the water looks, not whether it sickens anyone'], ['Cost', '900 crowns']] },
  q_marrowbid: { name: 'Marrow’s written bid', short: 'Filters in every Harbor Pump household within ten days, 200 crowns, "while the cistern is rebuilt by others."',
    text: 'Pell Marrow will fit a sand-and-charcoal filter in every household that draws from the Harbor Pump, within ten days, for two hundred crowns, "while the cistern is rebuilt by others." Fitting and one month of fresh sand included.',
    bears: [['Lisle’s "sand forever"', 'her bid says filters alongside a rebuild, not instead of one'], ['Cost', '200 crowns']] },
  q_marrowsafer: { name: 'Marrow, pressed', short: '"Safer. Nothing makes any water safe. Boil it too. Change the sand every week."',
    text: 'Asked what "any water safe" meant, Pell Marrow said: "Safer. Nothing makes any water safe. Boil it too, if you can. And the sand has to be changed every week, or it fouls."',
    bears: [['Her flyer’s "any water safe"', 'she withdrew it herself'], ['Upkeep', 'filters need fresh sand weekly']] },
  q_testimony: { name: 'A filter customer', short: 'Odile’s water "tastes sweet" and "looks clear." Nobody up the hill has had the gripe, filter or not.',
    text: 'Odile has had a Marrow filter for a month. Her water "tastes sweet" and is "clear as glass." Asked about sickness: nobody up the hill has had the gripe, filter or no filter.',
    bears: [['Taste and clarity', 'she is in a good position to say'], ['Whether filters stop the sickness', 'she is in no position to know']] },
  q_tamsin: { name: 'Tamsin Rook, engineer', short: 'Ran the Lowmarket waterworks eleven years. Would lead a Lowmarket crew: about 75 days, 650 crowns.',
    text: 'Tamsin Rook ran the Lowmarket waterworks for eleven years, until the council released the crew. She would lead a Lowmarket crew to rebuild the drain and seal the cistern: about seventy-five days, six hundred and fifty crowns. She would earn from it, and says so.',
    bears: [['Hale’s "Lowmarket crew or the guilds"', 'a third option: local hands, trained lead'], ['Her stake', 'she would be paid for the work']] },
  q_estimate: { name: 'Tamsin on the guild’s figures', short: 'Sixty days is honest; 900 is padded by about 200. "Clear isn’t clean. I’d want the healer’s count."',
    text: 'Tamsin Rook, who priced this job twice for the council: "Sixty days is honest. Nine hundred is padded by about two hundred. And clear isn’t the same as clean. I’d want the healer’s count, not my eyes."',
    bears: [['The guild’s price', 'likely high, by an expert in the field'], ['"Clear" versus "clean"', 'an engineer says looks aren’t enough']] },
  q_spring: { name: 'Where the Fountain’s water comes from', short: 'The Fountain Pump draws from a deep spring under the hill. The guild built its housing.',
    text: 'The Fountain Pump draws from a deep spring under the hill, good water since before the city. The Pumpwrights’ Guild built its housing and handle forty years ago.',
    bears: [['Lisle’s "what we build gives safe water"', 'the Fountain’s water was good before the guild touched it']] },
  q_gap: { name: 'The gap in Lisle’s argument', short: 'His Fountain argument needs an unstated premise: whatever the guild builds gives safe water.',
    text: 'Written out, Master Lisle’s argument (we built the Fountain Pump; nobody has sickened from it; so our cistern will give safe water) needs an unstated premise: whatever the guild builds gives safe water.',
    bears: [['Lisle’s Fountain argument', 'it leans on a premise nobody has checked']] },
  q_filter: { name: 'Tamsin looks at a filter', short: 'It clears cloudy water fast. Whether it stops the sickness, no one can tell by looking. Sand weekly.',
    text: 'Tamsin Rook poured cloudy water through the demonstration filter: "Clears it fast, I’ll give her that. Whether it stops the sickness, nobody can tell by looking. Clear water can still make you sick. Sand like this needs changing every week, or it fouls."',
    bears: [['Marrow’s "any water safe"', 'clear, yes; safe, unknown'], ['Upkeep', 'weekly sand']] },
  q_levy: { name: 'The Harbor Levy book', short: 'Ships pay a levy "for the upkeep of the harbor waterworks." 600 crowns in five years; none spent on it.',
    text: 'Every vessel at berth pays the Harbor Levy, "for the upkeep of the harbor waterworks." Five years of entries: six hundred crowns collected, nothing spent on the waterworks. Each quarter it was moved into the general purse, in the Treasurer’s hand.',
    bears: [['Voss’s "the library or the water"', 'there is money collected for the water'], ['Council neglect', 'supports']] },
  q_label: { name: 'Brisk’s label', short: '"A splendid preparation." — Dr. Hollow of the Academy. "Physicians agree!"',
    text: 'The label on Brisk’s Clearwater Tonic: "Keeps the gripe away! ‘A splendid preparation.’ — Dr. Hollow of the Academy. Physicians agree!"',
    bears: [['Brisk’s tonic', 'one quotation, cut short?']] },
  q_hollow: { name: 'Dr. Hollow’s letter', short: 'The Academy physician called the tonic "a splendid preparation for the complexion; useless against any flux."',
    text: 'Dr. Hollow, the Academy physician, wrote to Eudora three winters ago: Brisk’s tonic is "a splendid preparation for the complexion; useless against any flux." The label quotes four words of it.',
    bears: [['Brisk’s label', 'the expert said the opposite about sickness']] },
  q_oil: { name: 'Hesper Dunn’s order book', short: 'Twelve jars, Archive, the day before the fire: under the Archive Steward’s seal, collected by a porter.',
    text: 'Hesper Dunn’s order book: "Twelve jars lamp oil. Archive. Steward’s seal. Collected by porter." Dated the day before the fire. Dunn had been sure Ione ordered it, "because everyone knows she worked late."',
    bears: [['Who ordered the oil', 'the steward’s office, not Ione, on Dunn’s own record'], ['Dunn’s memory', 'contradicted by her book']] },
});

Object.assign(NOTES, {
  define: { kind: 'Move', title: 'Pin a vague word to a standard',
    body: 'When a promise turns on a word like "clean" or "safe," ask what would count as keeping it. Write down a standard someone else could check, and who checks it.' },
  hidden: { kind: 'Move', title: 'Find the unstated premise',
    body: 'Many arguments lean on a step nobody says out loud. Write the argument out, find the step it needs to reach its conclusion, then ask whether that step is true.' },
  expert: { kind: 'Move', title: 'Weigh an expert’s word',
    body: 'An expert’s judgment on their own subject is real evidence; ignoring it isn’t clever. Ask: are they an expert, in this field? What exactly did they say? Do they have a stake? Do others who know agree? What does their view rest on?' },
  testimony: { kind: 'Move', title: 'Ask what a witness is in a position to know',
    body: 'An honest witness can still not know. Someone can tell you how their water tastes; they can’t tell you by taste whether it will make them sick.' },
  factvalue: { kind: 'Move', title: 'Separate what is true from what matters most',
    body: 'Some disagreements are about facts and can be settled by evidence. Others are about what matters more, and evidence alone can’t settle them. Say which kind you’re in, and settle each kind its own way.' },
  straw: { kind: 'Pattern', title: 'Answering a weaker version', latin: 'straw man',
    body: 'Restating someone’s position as something weaker or more extreme, then knocking that down. The real position is left standing. Check the person’s own words.' },
  dilemma: { kind: 'Pattern', title: 'Two doors, when there are more', latin: 'false dilemma',
    body: 'Some choices really are either-or. A false dilemma presents two options as the only ones when there is reason to think there are others. Look for the third door before you pick between two.' },
  misquote: { kind: 'Pattern', title: 'An expert, cut short', latin: 'quoting out of context',
    body: 'A real expert’s words, trimmed, can be made to say the opposite. Before you lean on a quotation, find the whole sentence.' },
});
notesFrom(2, 'define', 'hidden', 'expert', 'testimony', 'factvalue', 'straw', 'dilemma', 'misquote');

/* ---------- helpers ---------- */
const m1p = () => (G.S.history && G.S.history.m1 && G.S.history.m1.flags.proposal) || null;
const qhas = (id) => G.has(id);
const qf = (k) => G.f(k);
const Q_ORDER = ['q_lislebid', 'q_marrowbid', 'q_marrowsafer', 'q_testimony', 'q_tamsin', 'q_estimate', 'q_spring', 'q_gap', 'q_filter', 'q_levy', 'q_label', 'q_hollow', 'q_oil'];
const standard = () => 'no new case traced to that water for a full month, counted by Sabine' + (G.mh(1, 'rebuild') === 'board' ? ' on the Case Board, where anyone can check it' : ', where anyone can check it') + ', and the cistern sealed from the drain';
/* the M1 hearing proposal, described fairly or not by Hale */
const PORTRAIT = {
  act: { fair: false, t: 'Ten days ago this student told Lowmarket to rope off every pump and let the experts sort it out.', truth: 'I proposed closing one pump, the Harbor Pump, and watching the counts. Not every pump.' },
  precaution: { fair: false, t: 'Ten days ago this student told Lowmarket to rope off every pump and let the experts sort it out.', truth: 'I proposed closing one pump, the Harbor Pump, as a precaution while we kept looking. Not every pump.' },
  overclaim: { fair: true, t: 'Ten days ago this student stood in our square and claimed proof. Then the cases turned out to be falling before the rope went up.', truth: '' },
  overreach: { fair: true, t: 'Ten days ago this student had every pump in Lowmarket roped off, and the whole district queued at one well.', truth: '' },
  cautious: { fair: true, t: 'Ten days ago this student told Lowmarket to boil its water and wait.', truth: '' },
  wait: { fair: true, t: 'Ten days ago this student told Lowmarket to change nothing, while our children drank that water.', truth: '' },
};
/* if the square voted against you in Mission 1, nothing you proposed was carried out; Hale's portrait says so */
const PORTRAIT_LOST = {
  overclaim: { fair: true, t: 'Ten days ago this student stood in our square and claimed proof, and couldn’t even carry the vote.', truth: '' },
  overreach: { fair: true, t: 'Ten days ago this student told Lowmarket to rope off every pump in the district.', truth: '' },
};
const portrait = () => (!G.m1('votePassed') && PORTRAIT_LOST[m1p()]) || PORTRAIT[m1p()] || null;
const misses = (text, custom) => { const o = {}; for (const id of Q_ORDER) o[id] = (custom && custom[id]) || { t: text }; return o; };
const partialWhy = (t) => ({ tone: 'ok', t });

/* ---------- dialogue ---------- */
Object.assign(NODES, {
  /* arrival */
  'm2.intro.1': { sp: 'oren', t: 'So this is where the money lives. Look at it: every guild on the island has a stall up here for the Charter Fair.', next: 'm2.intro.2' },
  'm2.intro.2': { sp: 'oren', t: 'Arbiter Tessaly is on the Market Court steps, west side. The two bids are pinned to the court board in the middle of the square. And that’s the Archive up there. Sealed, still.', next: () => G.S.bond >= 1 ? 'm2.intro.coin' : 'm2.intro.3' },
  'm2.intro.coin': { sp: 'oren', t: 'Here. Sabine gave me a crown "for the student’s errands." I trust you with it more than me.', next: 'm2.intro.3' },
  'm2.intro.3': { sp: 'narr', t: () => 'Your purse holds ' + G.S.purse + ' crowns from Sabine’s fund, for anything worth buying. The hearing is at sundown. Talk to Oren any time for a hint.', fx: () => G.set('introDone'), end: true },

  /* Arbiter Tessaly */
  'm2.tess.1': { sp: 'tessaly', t: () => 'You’re the student from Lowmarket. ' + (G.m1('votePassed') ? 'I heard what happened at the fountain. ' : 'I heard how the vote went at the fountain. ') + 'At sundown this court awards one contract to fix the Harbor Pump’s water for good.', fx: () => G.set('metTessaly'), next: 'm2.tess.2' },
  'm2.tess.2': { sp: 'tessaly', t: 'Two bids are posted on the board in the square. The Treasurer will tell you what the city can pay. Lowmarket has asked that you speak for it.', next: 'm2.tess.hub' },
  'm2.tess.hub': { sp: 'tessaly', t: () => qf('heardRule') ? 'Sundown comes either way.' : 'Questions?',
    ch: [
      { id: 'rule', t: 'How will you decide?', if: () => !qf('heardRule'), go: 'm2.tess.rule' },
      { id: 'ready', t: 'I’m ready. Open the hearing.', if: () => qhas('q_lislebid') && qhas('q_marrowbid'), go: 'm2.tess.confirm' },
      { id: 'notyet', t: 'What should I read before the hearing?', if: () => !(qhas('q_lislebid') && qhas('q_marrowbid')), go: 'm2.tess.read' },
      { id: 'leave', t: 'I’ll look around first.', go: null },
    ] },
  'm2.tess.rule': { sp: 'tessaly', t: 'A bid is a promise. I award it to the promise that is clearest about what it will do, likeliest to be kept, at a price the treasury can pay. Fine words count for nothing in this court. What’s written down counts.', fx: () => G.set('heardRule'), next: 'm2.tess.hub' },
  'm2.tess.read': { sp: 'tessaly', t: 'Both bids, on the court board. Then talk to whoever you like. The court sits at sundown.', next: 'm2.tess.hub' },
  'm2.tess.confirm': { sp: 'narr', t: 'Once the hearing begins, there’s no going back out into the market. Your journal has everything you’ve found.',
    ch: [
      { id: 'go', t: 'Begin the hearing.', go: 'm2.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  /* the court board and the two bids */
  'm2.board': { sp: 'narr', t: 'The court board. Two bids for the Lowmarket water contract are pinned side by side, and a notice: CHARTER HEARING AT SUNDOWN.',
    ch: [
      { id: 'guild', t: 'Read the guild’s bid.', go: 'm2.bidL' },
      { id: 'marrow', t: 'Read Pell Marrow’s bid.', go: 'm2.bidM' },
      { id: 'leave', t: 'Step back.', go: null },
    ] },
  'm2.bidL': { sp: 'bidL', t: 'THE PUMPWRIGHTS’ GUILD will rebuild the drain above the Harbor Pump’s cistern and seal the cistern, in sixty days, for nine hundred crowns. The Guild guarantees the water will run clear.',
    fx: () => G.clue('q_lislebid'),
    lantern: { words: ['run clear'], note: '"Clear" is how water looks. Master Lisle has been telling the square "clean." Lowmarket already learned that clear-looking water can still make people sick.' },
    ch: [
      { id: 'catch', lan: true, if: () => !qf('clearCaught'), t: 'It says "clear." Lisle keeps saying "clean." Those aren’t the same promise.', go: 'm2.board',
        fx: () => { G.set('clearCaught'); G.note('equivocation', 'The guild’s written bid guarantees the water will "run clear." Its master tells the square "clean." Clear is how water looks; clean is whether it’s safe.'); },
        why: { tone: 'good', t: 'The lantern caught the slide between two words that sound alike and promise different things.' } },
      { id: 'back', t: 'Back to the board.', go: 'm2.board' },
    ] },
  'm2.bidM': { sp: 'bidM', t: 'PELL MARROW, filter-maker, will fit a sand-and-charcoal filter in every household that draws from the Harbor Pump, within ten days, for two hundred crowns, while the cistern is rebuilt by others. Fitting and one month of fresh sand included.',
    fx: () => G.clue('q_marrowbid'), next: 'm2.board' },

  /* Master Lisle, Pumpwrights' Guild */
  'm2.lisle.1': { sp: 'lisle', t: 'The Academy’s last student! Come to see how real work gets done? The Guild will give Lowmarket clean water, guaranteed.', fx: () => G.set('metLisle'), next: 'm2.lisle.air' },
  'm2.lisle.air': { sp: 'lisle', t: 'And between you and me, the gripe was bad air off the harbor muck. Seal that drain, the stink goes, the gripe goes with it.', next: 'm2.lisle.hub' },
  'm2.lisle.hub': { sp: 'lisle', t: () => qf('lisleTalked') ? 'Still here? Ask, then.' : 'Well?',
    lantern: { words: ['clean water, guaranteed'], note: '"Clean" and "guaranteed" are doing a lot of work. Clean how, checked by whom? Guaranteed what, or else what?' },
    fx: () => G.set('lisleTalked'),
    ch: [
      { id: 'guar', lan: true, if: () => !qf('lisleGuar'), t: 'Guaranteed how? What happens if it isn’t clean?', go: 'm2.lisle.g' },
      { id: 'air', if: () => !qf('lisleAir'), t: 'You know pumps better than anyone here. Do you know sickness?', go: 'm2.lisle.x' },
      { id: 'trust', if: () => !qf('heardFountainArg'), t: 'Why should Lowmarket trust the guild with its water?', go: 'm2.lisle.f' },
      { id: 'marrow', if: () => !qf('heardStraw'), t: 'What do you make of Pell Marrow’s bid?', go: 'm2.lisle.s' },
      { id: 'write', if: () => qf('heardFountainArg') && !qhas('q_gap'), t: 'Say your Fountain argument again. I want to write it down step by step.', go: 'm2.lisle.w' },
      { id: 'leave', t: 'Thank you, Master Lisle.', go: null },
    ] },
  'm2.lisle.g': { sp: 'lisle', t: 'If it doesn’t run clear, the Guild makes it right at its own cost. That’s in the bid.',
    ch: [
      { id: 'clear', t: 'Clear is how it looks. Would you guarantee nobody falls sick from it?', go: 'm2.lisle.g2',
        fx: () => { G.set('lisleGuar'); G.set('lisleAdmitsClear'); G.note('define', 'You asked Master Lisle what "guaranteed clean" meant. In writing it meant only "runs clear," and he admitted no builder could promise more.'); },
        why: { tone: 'good', t: 'You asked what would count as keeping the promise. That’s how a vague word becomes something you can hold someone to.' } },
      { id: 'fine', t: 'That sounds fair.', go: 'm2.lisle.hub', fx: () => G.set('lisleGuar'),
        why: { tone: 'ok', t: 'It sounds fair because "clear" sounds like "clean." Lowmarket learned that clear-looking water can still make people sick.' } },
    ] },
  'm2.lisle.g2': { sp: 'lisle', t: 'No builder alive could promise that. Water’s water. But it’ll run clear, you have my word.', next: 'm2.lisle.hub' },
  'm2.lisle.x': { sp: 'lisle', t: '...I know what my grandfather told me. Bad air. Everybody knows it.',
    ch: [
      { id: 'field', t: 'Lowmarket’s evidence pointed at the water, not the air. On pumps I’d take your word. On sickness, it’s not your field.', go: 'm2.lisle.hub',
        fx: () => { G.set('lisleAir'); G.note('expert', 'Master Lisle knows building. When he spoke about what causes sickness, he was outside his field, and Lowmarket’s evidence pointed elsewhere.'); },
        why: { tone: 'good', t: 'You kept his expertise where it belongs: real on pumps, nothing special on sickness. That isn’t disrespect; it’s weighing a word by its field.' } },
      { id: 'defer', t: 'You’d know better than me.', go: 'm2.lisle.hub', fx: () => G.set('lisleAir'),
        why: { tone: 'bad', t: 'He’d know better about drains. About what makes people sick, he offered his grandfather’s guess, and Lowmarket’s evidence said otherwise.' } },
    ] },
  'm2.lisle.f': { sp: 'lisle', t: 'Because our guild built the Fountain Pump, and in thirty years nobody has fallen sick from the Fountain. What we build gives safe water. Simple as that.',
    fx: () => G.set('heardFountainArg'),
    ch: [
      { id: 'write', t: 'Let me write that argument out, step by step.', go: 'm2.lisle.w' },
      { id: 'accept', t: 'That’s a strong record.', go: 'm2.lisle.hub',
        why: { tone: 'ok', t: 'A good building record is a reason to trust the building. Whether the Fountain’s good water is the guild’s doing is the part his argument never shows.' } },
      { id: 'motive', t: 'You’d say anything to win nine hundred crowns.', go: 'm2.lisle.hub', fx: () => { G.trust(-1); G.note('attack', 'You told Master Lisle he’d say anything for the money, instead of checking his Fountain argument.'); },
        why: { tone: 'bad', t: 'His stake is worth noticing. It doesn’t make his argument wrong; only checking the argument can show that.' } },
    ] },
  'm2.lisle.w': { sp: 'lisle', t: 'Write away. We built the Fountain Pump. Nobody’s sickened from the Fountain. So the cistern we build will give safe water.', fx: () => G.openWorkbench('fountain'), end: true },
  'm2.lisle.s': { sp: 'lisle', t: 'Her? She’d have Lowmarket drinking through a bucket of sand for the rest of their lives instead of fixing anything. Sand! For a city’s water!',
    fx: () => G.set('heardStraw'),
    ch: [
      { id: 'check', t: 'Is that what she proposed?', go: 'm2.lisle.s2' },
      { id: 'agree', t: 'Sand forever does sound foolish.', go: 'm2.lisle.hub',
        why: () => qhas('q_marrowbid')
          ? { tone: 'bad', t: 'You’ve read her bid: filters "while the cistern is rebuilt by others." Agreeing with a plan she never proposed lets the misdescription stand.' }
          : { tone: 'ok', t: 'It would be foolish, if that were her plan. You haven’t read what she actually proposed.' } },
    ] },
  'm2.lisle.s2': { sp: 'lisle', t: 'Near enough. Read it yourself if you like.', next: 'm2.lisle.hub' },
  'm2.brann.idle': { sp: 'brann', t: 'Master Lisle’s worked pumps for forty years. Built half the pumps on this hill.', end: true },

  /* Pell Marrow */
  'm2.marrow.1': { sp: 'marrow', t: 'Filters! Sand and charcoal, Vessari pattern. Pour in cloudy, pour out clear. My flyer says it plain: Marrow filters make any water safe.',
    fx: () => G.set('metMarrow'), next: 'm2.marrow.hub' },
  'm2.marrow.hub': { sp: 'marrow', t: () => qf('marrowTalked') ? 'Back for a filter?' : 'Two crowns for a demonstration filter, if you want to see for yourself.',
    lantern: { words: ['any water safe'], note: '"Any water" and "safe" are big words. Safe from what? Any water, even a fouled cistern?' },
    fx: () => G.set('marrowTalked'),
    ch: [
      { id: 'safe', lan: true, if: () => !qhas('q_marrowsafer'), t: 'Any water? Safe from what, exactly?', go: 'm2.marrow.s' },
      { id: 'how', if: () => !qf('marrowHow'), t: 'How do you know they work?', go: 'm2.marrow.h' },
      { id: 'plan', if: () => qhas('q_marrowbid') && !qf('marrowPlan'), t: 'Your bid says filters while the cistern is rebuilt. Not instead?', go: 'm2.marrow.p' },
      { id: 'buy', if: () => !qf('boughtFilter') && G.purse() >= 2, t: 'I’ll take a demonstration filter. (2 crowns)', go: 'm2.marrow.b', fx: () => { if (G.spend(2)) G.set('boughtFilter'); } },
      { id: 'leave', t: 'Maybe later.', go: null },
    ] },
  'm2.marrow.s': { sp: 'marrow', t: '...Safer. All right? Nothing makes any water safe. Boil it too, if you can. And the sand has to be changed every week, or it fouls.',
    fx: () => { G.clue('q_marrowsafer'); G.note('define', 'Pell Marrow’s flyer said "any water safe." Asked what that meant, she said "safer," and that the sand must be changed every week.'); },
    next: 'm2.marrow.hub' },
  'm2.marrow.h': { sp: 'marrow', t: 'In Vessar every house has one; I learned the trade there. And ask my customers. Odile by the court board has had one a month.', fx: () => G.set('marrowHow'), next: 'm2.marrow.hub' },
  'm2.marrow.p': { sp: 'marrow', t: 'Instead? Who told you that? Lisle? Filters are what you do while you wait. You still fix the cistern. I said so in writing.', fx: () => G.set('marrowPlan'), next: 'm2.marrow.hub' },
  'm2.marrow.b': { sp: 'marrow', t: 'There. Take it to anyone who knows water. I’ve nothing to hide.', next: 'm2.marrow.hub' },

  /* Odile, a customer */
  'm2.odile.1': { sp: 'odile', t: 'The Marrow filter? Best thing I’ve bought. My water tastes sweet now, and it’s clear as glass. My sister’s got one too.',
    ch: [
      { id: 'sick', t: 'Has anyone in your house been sick since you got it, or before?', go: 'm2.odile.2',
        fx: () => { G.clue('q_testimony'); G.note('testimony', 'Odile could say how her filtered water tastes and looks. Asked about sickness: nobody up the hill had the gripe, filter or no filter. Her filter had nothing to prevent.'); },
        why: { tone: 'good', t: 'You asked whether her experience could speak to the question at all. Up the hill nobody had the gripe, so her filter had nothing to prevent.' } },
      { id: 'works', t: 'Then it works.', go: 'm2.odile.2', fx: () => G.clue('q_testimony'),
        why: { tone: 'bad', t: 'It works at what she can see and taste: clear, sweet water. Whether it stops the sickness is something she’s in no position to know.' } },
    ] },
  'm2.odile.2': { sp: 'odile', t: 'Sick? We’re up the hill, love. Nobody here’s had the gripe, filter or no filter.', end: true },
  'm2.odile.idle': { sp: 'odile', t: 'Sweet as rain, I tell you.', end: true },

  /* Tamsin Rook */
  'm2.tamsin.1': { sp: 'tamsin', t: 'Letters copied, a penny a page. ...You’re from Lowmarket? Then you’ve seen my old waterworks. I ran it eleven years, till they crossed my name off the crew board.',
    fx: () => G.set('metTamsin'), next: 'm2.tamsin.hub' },
  'm2.tamsin.hub': { sp: 'tamsin', t: () => qf('tamsinTalked') ? 'Another question?' : 'What do you want to know?', fx: () => G.set('tamsinTalked'),
    ch: [
      { id: 'cistern', if: () => !qf('tamsinCistern'), t: 'What does the Harbor Pump’s cistern need?', go: 'm2.tamsin.c' },
      { id: 'estimate', if: () => qhas('q_lislebid') && !qhas('q_estimate'), t: 'The guild says sixty days and nine hundred crowns. Is that fair?', go: 'm2.tamsin.e' },
      { id: 'fountain', if: () => (qf('heardFountainArg') || qhas('q_gap')) && !qhas('q_spring'), t: 'Did the guild make the Fountain Pump’s water safe?', go: 'm2.tamsin.f' },
      { id: 'crew', if: () => !qhas('q_tamsin'), t: 'Could a Lowmarket crew do the work?', go: 'm2.tamsin.w' },
      { id: 'filter', if: () => qf('boughtFilter') && !qhas('q_filter'), t: 'Would you look at this filter?', go: 'm2.tamsin.t' },
      { id: 'leave', t: 'Thank you.', go: null },
    ] },
  'm2.tamsin.c': { sp: 'tamsin', t: () => 'A new drain, and the cistern sealed so runoff can’t get in. ' + (G.mh(1, 'rebuild') === 'repair' ? 'Gorran’s patch holds for now. It won’t hold through the winter rains.' : 'The drain’s still broken, last I heard.') + ' Honest work. Sixty days, give or take.', fx: () => G.set('tamsinCistern'), next: 'm2.tamsin.hub' },
  'm2.tamsin.e': { sp: 'tamsin', t: 'Sixty days is honest. Nine hundred is padded by about two hundred; I priced that job twice for the council, and they postponed it twice. And clear isn’t the same as clean. I’d want the healer’s count, not my eyes.',
    fx: () => { G.clue('q_estimate'); G.note('expert', 'Tamsin Rook ran the waterworks for eleven years and priced the job twice. On the guild’s figures she spoke inside her field, and said what her view rested on.'); }, next: 'm2.tamsin.hub' },
  'm2.tamsin.f': { sp: 'tamsin', t: 'The Fountain? It draws from a deep spring under the hill. The guild built the housing and the handle, forty years back. The water was good before they touched it.',
    fx: () => G.clue('q_spring'), next: 'm2.tamsin.hub' },
  'm2.tamsin.w': { sp: 'tamsin', t: 'With someone who knows the job leading them? Yes. I’d lead them: six hundred and fifty crowns, about seventy-five days. I’d be paid for it, mind; weigh that. Hale wants Lowmarket hands and the guild wants the money. Nobody’s asked whether both could happen.',
    fx: () => G.clue('q_tamsin'), next: 'm2.tamsin.hub' },
  'm2.tamsin.t': { sp: 'tamsin', t: 'Clears it fast, I’ll give her that. Whether it stops the sickness, nobody can tell by looking. Clear water can still make you sick. Sand like this needs changing every week, or it fouls.',
    fx: () => G.clue('q_filter'), next: 'm2.tamsin.hub' },

  /* Treasurer Voss */
  'm2.voss.1': { sp: 'voss', t: 'Treasurer Voss. Before you promise Lowmarket anything, know what the city can pay. The council’s purse this year is a thousand crowns. Seven hundred are committed to restoring the Academy library.', fx: () => G.set('metVoss'), next: 'm2.voss.2' },
  'm2.voss.2': { sp: 'voss', t: 'So it’s the library or Lowmarket’s water. We can’t do both. I don’t make the money; I count it.',
    lantern: { words: ['can’t do both'], note: '"Can’t do both" holds only if the council’s thousand is the only purse. Is it all the money there is for water?' },
    ch: [
      { id: 'purses', lan: true, t: 'Is this the only money meant for water?', go: 'm2.voss.l', fx: () => G.set('levyHint'),
        why: { tone: 'good', t: 'You asked whether the two choices were really the only two. A dilemma is only as good as its list of options.' } },
      { id: 'library', t: 'Then the library should wait.', go: 'm2.voss.3', fx: () => { G.set('saidLibrary'); G.bond(-1); },
        why: { tone: 'ok', t: 'That may be right: it’s a judgment about what matters more. But you took his two options as the only two before checking.' } },
      { id: 'leave', t: 'I’ll keep that in mind.', go: null },
    ] },
  'm2.voss.l': { sp: 'voss', t: '...There’s the Harbor Levy, I suppose. Ships pay it at the Customs House. It goes into the general purse, like everything else.', end: true },
  'm2.voss.3': { sp: 'oren', t: 'The library? That’s the last of the Academy, {name}. ...Fine. I heard you.', end: true },
  'm2.voss.idle': { sp: 'voss', t: 'A thousand crowns, seven hundred committed. The arithmetic doesn’t change because we wish it would.', end: true },

  /* Clerk Amberly at the Customs House */
  'm2.amb.1': { sp: 'amberly', t: () => G.m1picked('hear.4', 'clarify') ? 'You. The student who asked me what "inspected" meant, in front of everyone. ...You were right to.' : 'The Academy student. Customs business only, please.',
    ch: [
      { id: 'levy', if: () => qf('levyHint') || G.m1picked('hear.4', 'clarify'), t: 'What is the Harbor Levy for, and where does it go?', go: 'm2.levy' },
      { id: 'fund', if: () => !qf('levyHint') && !G.m1picked('hear.4', 'clarify'), t: 'Which fund is meant to keep the harbor waterworks up?', go: 'm2.levy',
        why: { tone: 'good', t: 'A precise question gets a precise answer. "Which fund is meant for this?" is harder to brush off than "Is there any money?"' } },
      { id: 'leave', t: 'Good day, Clerk.', go: null },
    ] },
  'm2.levy': { sp: 'levybook', t: '"HARBOR LEVY. Paid by every vessel at berth, for the upkeep of the harbor waterworks." Five years of entries: six hundred crowns. Spent on the waterworks: nothing. Each quarter, "moved to the general purse," in the Treasurer’s hand.',
    fx: () => G.clue('q_levy'), next: 'm2.amb.2' },
  'm2.amb.2': { sp: 'amberly', t: 'It’s all lawful. The council folded the levy into the general purse years ago. ...It just isn’t what the ships were told.', end: true },
  'm2.amb.idle': { sp: 'amberly', t: 'The books are open to anyone who asks the right question. Hardly anyone does.', end: true },

  /* Ines Vale, bookseller */
  'm2.ines.1': { sp: 'ines', t: 'Eudora’s student. She talked about you. Not always kindly about your handwriting.', fx: () => G.set('metInes'), next: 'm2.ines.hub' },
  'm2.ines.hub': { sp: 'ines', t: 'What can I find you?',
    ch: [
      { id: 'eudora', if: () => !qf('inesPage'), t: 'Did Eudora leave anything with you?', go: 'm2.ines.e' },
      { id: 'fountain', if: () => (qf('heardFountainArg') || qhas('q_gap')) && !qhas('q_spring'), t: 'Do you have anything on the Fountain Pump?', go: 'm2.ines.f' },
      { id: 'hollow', if: () => (qhas('q_label') || qf('briskHollow')) && !qhas('q_hollow'), t: 'Did you know a Dr. Hollow, of the Academy?', go: 'm2.ines.h' },
      { id: 'oil', if: () => (G.m1('page') || G.m1('invoice')) && !qf('oilLead'), t: 'Eudora’s notes ask who brought the lamp oil to the Archive.', go: 'm2.ines.o' },
      { id: 'leave', t: 'Thank you, Ines.', go: null },
    ] },
  'm2.ines.e': { sp: 'ines', t: 'Letters. She’d write me a bad argument and I’d write back what was wrong with it. This one’s yours now.', fx: () => G.set('inesPage'), next: 'm2.ines.e2' },
  'm2.ines.e2': { sp: 'note', t: '"A definition is a promise about how you will use a word. Hold people to their definitions, and hold yourself to yours."', next: 'm2.ines.hub' },
  'm2.ines.f': { sp: 'ines', t: 'The Academy’s survey of the island’s wells. Here: "The Fountain draws from a deep spring under the hill, cold and good, as it has since before the city." The housing is guild work; the water isn’t.',
    fx: () => { G.clue('q_spring'); G.set('springFromBook'); }, next: 'm2.ines.hub' },
  'm2.ines.h': { sp: 'ines', t: 'Hollow! The Academy physician. Dead three winters. He wrote to Eudora about that tonic once. Here: "a splendid preparation for the complexion; useless against any flux."',
    fx: () => { G.clue('q_hollow'); G.note('misquote', 'Brisk’s label quotes Dr. Hollow: "A splendid preparation." The whole sentence: "for the complexion; useless against any flux."'); }, next: 'm2.ines.hub' },
  'm2.ines.o': { sp: 'ines', t: 'The steward’s office ordered oil for the Archive lamps every month. A jar or two. Twelve at once? I never saw that. Ask Hesper Dunn. She sold it.', fx: () => G.set('oilLead'), next: 'm2.ines.hub' },

  /* Hesper Dunn, lamp oil */
  'm2.dunn.1': { sp: 'dunn', t: 'Lamp oil, best on the hill. You want something?',
    ch: [
      { id: 'twelve', if: () => (qf('oilLead') || G.m1('invoice')) && !qhas('q_oil') && !qf('dunnBelieved'), t: 'Twelve jars to the Archive, the day before the fire. Who ordered them?', go: 'm2.dunn.2' },
      { id: 'leave', t: 'Just looking.', go: null },
    ] },
  'm2.dunn.2': { sp: 'dunn', t: 'Ione. The archivist. Everyone knows she was in there late every night.',
    lantern: { words: ['Everyone knows'], note: '"Everyone knows" again: the number of people repeating something, not the number who saw it. Does Dunn have a record?' },
    ch: [
      { id: 'book', t: 'Could I see your order book for that day?', go: 'm2.dunn.3',
        fx: () => { G.clue('q_oil'); G.note('popular', 'Hesper Dunn was sure Ione ordered the lamp oil because "everyone knows" she worked late. Her own order book showed the steward’s seal.'); },
        why: { tone: 'good', t: 'Her memory was repeating what everyone says. Her own record could tell you what actually happened, so you asked for it.' } },
      { id: 'ione', t: 'So it was Ione.', go: null, fx: () => G.set('dunnBelieved'),
        why: { tone: 'bad', t: 'Dunn sold the oil; she didn’t see who ordered it. "Everyone knows" isn’t a witness. Her order book might have been.' } },
    ] },
  'm2.dunn.3': { sp: 'dunn', t: '...Here. "Twelve jars lamp oil. Archive. Steward’s seal. Collected by porter." Huh. That’s not Ione’s mark. That’s the steward’s.', end: true },
  'm2.dunn.idle': { sp: 'dunn', t: () => qhas('q_oil') ? 'The steward’s seal. I’d have sworn it was Ione. Shows what I know.' : 'Lamp oil, best on the hill.', end: true },

  /* Brisk, the tonic seller */
  'm2.brisk.1': { sp: 'brisk', t: 'Brisk’s Clearwater Tonic! Keeps the gripe away. Physicians agree! One crown a bottle.',
    lantern: { words: ['Physicians agree'], note: '"Physicians agree": which physicians, agreeing to what? An unnamed crowd of experts is a claim, not evidence.' },
    ch: [
      { id: 'which', lan: true, if: () => !qf('briskHollow'), t: 'Which physicians? Agreeing to what?', go: 'm2.brisk.w', fx: () => G.set('briskHollow') },
      { id: 'buy', if: () => !qhas('q_label') && G.purse() >= 1, t: 'I’ll take a bottle. (1 crown)', go: 'm2.brisk.b', fx: () => { if (G.spend(1)) G.clue('q_label'); } },
      { id: 'expose', if: () => qhas('q_hollow') && !qf('briskExposed'), t: 'Dr. Hollow called your tonic "useless against any flux." Your label cuts that part off.', go: 'm2.brisk.x',
        fx: () => { G.set('briskExposed'); G.trust(1); G.note('misquote', 'You showed Brisk the rest of Dr. Hollow’s sentence. His label had kept the praise and cut the verdict.'); },
        why: { tone: 'good', t: 'You found the whole sentence before relying on the quotation, and held him to it.' } },
      { id: 'leave', t: 'No thank you.', go: null },
    ] },
  'm2.brisk.w': { sp: 'brisk', t: 'Dr. Hollow of the Academy, no less! It’s right there on the label. A splendid preparation, he said.', end: true },
  'm2.brisk.b': { sp: 'brisk', t: 'A wise investment! Read the label, it’s all there.', end: true },
  'm2.brisk.x': { sp: 'brisk', t: '...You’ve been reading old letters. Fine. Fine! "Complexion tonic." There. Happy?', end: true },

  /* Councilor Hale */
  'm2.hale.1': { sp: 'hale', t: () => G.m1('halePromised') && !G.m1('votePassed')
      ? 'Student. I said what I said in the square, and the sickness stayed after the Vessari sailed. ...I haven’t changed my mind about the council.'
      : G.m1('votePassed') ? 'The student who beat me at the fountain. Don’t expect thanks.' : 'The student. Lowmarket voted my way. Didn’t help, did it.',
    fx: () => G.set('metHale'), next: 'm2.hale.2' },
  'm2.hale.2': { sp: 'hale', t: 'Here’s what I’ll say at sundown: either the city hires a Lowmarket crew to fix our own pump, or the guilds up here bleed Lowmarket dry for another hundred years.',
    lantern: { words: ['either', 'or the guilds'], note: 'Two options, offered as the only two. Are they? And is each one what he says it is?' },
    ch: [
      { id: 'third', lan: true, if: () => !qf('haleThird'), t: 'Those aren’t the only two. What about a Lowmarket crew led by someone who knows the job?', go: 'm2.hale.t' },
      { id: 'agree', t: 'The guilds have overcharged Lowmarket before.', go: 'm2.hale.a',
        why: { tone: 'ok', t: 'Possibly fair; an engineer might even agree the guild’s figure is high. But agreeing with his complaint isn’t the same as accepting his two doors.' } },
      { id: 'leave', t: 'I’ll hear it at sundown.', go: null },
    ] },
  'm2.hale.t': { sp: 'hale', t: () => qhas('q_tamsin') ? 'Name them.' : 'Name them. You can’t, can you.', next: () => qhas('q_tamsin') ? 'm2.hale.t2' : null },
  'm2.hale.t2': { sp: 'you', t: 'Tamsin Rook. She ran the Lowmarket waterworks for eleven years, until the council let the crew go.', next: 'm2.hale.t3' },
  'm2.hale.t3': { sp: 'hale', t: '...Rook. They crossed her off with the rest of us. Bring her to the hearing and I’ll listen.', fx: () => G.set('haleThird'), end: true },
  'm2.hale.a': { sp: 'hale', t: 'Before? Always. Write that down, student.', end: true },
  'm2.hale.idle': { sp: 'hale', t: 'Sundown. Bring something better than words.', end: true },

  /* places */
  'm2.seal': { sp: 'narr', t: 'The Archive’s great door, sealed with the council’s wax: CLOSED PENDING INQUIRY. The wax is a year old. Nobody is inquiring.', end: true },
  'm2.stairs': { sp: 'oren', t: 'Lowmarket’s down there. We go back when the court’s done.', end: true },
  'm2.owls': { sp: 'narr', t: 'Under the lantern: three small chalk owls on the bookshop’s side wall, wings pointing at a loose stone near the ground.', fx: () => G.set('owlsQ'), end: true },
  'm2.stone': { sp: 'narr', t: 'Behind the stone, wrapped in oilcloth, a letter addressed to Ines in Eudora’s hand. It was never delivered.', next: 'm2.letter' },
  'm2.letter': { sp: 'letter', t: '"Ines, if anything happens to me, don’t let them settle it by who was there, or by who everyone suspects. The records are in the Temple, behind the doors that open only for sound conclusions. My student knows the way, or will. E."',
    fx: () => G.set('m2letter'), next: 'm2.letter2' },
  'm2.letter2': { sp: 'oren', t: 'The Temple. The old logic hall above the Archive. Nobody’s been in since the fire.', end: true },
  'm2.stone.empty': { sp: 'narr', t: 'The hollow behind the stone is empty. Eudora’s letter is in your journal.', end: true },

  /* Oren in the market */
  'm2.oren.bids': { sp: 'oren', t: 'Clear, clean, safe, guaranteed. Everyone up here is selling a word, {name}. Somebody ought to ask what each one means.', fx: () => G.set('orenBids'), end: true },
  'm2.oren.straw': { sp: 'oren', t: 'Lisle said Marrow wants "sand forever." Her bid on the board says something else, doesn’t it?', fx: () => G.set('orenStraw'), end: true },

  /* ===== The Charter Hearing ===== */
  'm2.c.0': { ckpt: true, sp: 'narr', crowd: true, t: () => 'Sundown. Benches fill the square below the court: guild journeymen in leather aprons, Lowmarket dockhands who walked up the hill, scribes, peddlers. Arbiter Tessaly takes her seat.' +
      (G.mh(1, 'rebuild') === 'academy' ? ' People from the new lecture room sit together near the front.' : '') + (G.m1('fennCorrected') ? ' Fenn is there, arms folded, saving you a nod.' : ''), next: 'm2.c.1' },
  'm2.c.1': { sp: 'tessaly', crowd: true, t: 'This court will award the Lowmarket water contract. Two bids. Speak to what each one promises. Master Lisle.', next: 'm2.c.2' },
  'm2.c.2': { sp: 'lisle', crowd: true, t: 'The Guild will give Lowmarket clean water, guaranteed. Sixty days, nine hundred crowns, and forty years of honest work behind that promise.',
    lantern: { words: ['clean water, guaranteed'], note: 'His written bid says "run clear." Clean and clear sound alike; they promise different things.' },
    ch: [
      { id: 'clean', lan: true, t: 'Guaranteed clean, or guaranteed clear? Those aren’t the same promise.', go: 'm2.c.2c', fx: () => { G.crowd(6); G.trust(1); },
        why: { tone: 'good', t: 'The lantern caught it: "clean" in his speech, "clear" in his bid. Making him choose puts the real promise on the table.' } },
      { id: 'show', present: true },
      { id: 'praise', t: 'Forty years of work speaks for itself.', go: 'm2.c.3', fx: () => G.crowd(3),
        why: { tone: 'ok', t: 'His record is a real reason to trust his building. It says nothing about what "clean" means in his contract.' } },
      { id: 'greed', t: 'The guild only wants the money.', go: 'm2.c.3', fx: () => { G.crowd(-6); G.trust(-1); G.note('attack', 'At the Charter Hearing you answered the guild’s bid by attacking its motives instead of its promise.'); },
        why: { tone: 'bad', t: 'Every bidder wants to be paid. Saying so doesn’t answer what the bid promises, and the guild’s journeymen in the gallery won’t forget it.' } },
    ] },
  'm2.c.2b': { sp: 'you', crowd: true, t: 'Your written bid doesn’t say clean. It says the water will "run clear."', next: 'm2.c.2c' },
  'm2.c.2c': { sp: 'lisle', crowd: true, t: '...Clear. As the bid says. No builder alive can promise more than that.', next: 'm2.c.def' },
  'm2.c.def': { key: true, sp: 'tessaly', crowd: true, t: 'Then what should "clean" mean, in writing, for this contract?',
    ch: [
      { id: 'count', t: () => 'Clean means ' + standard() + '.', go: 'm2.c.3',
        fx: () => { G.set('defined'); G.crowd(8); G.trust(1); G.note('define', 'At the Charter Hearing you wrote "clean" into the contract as a standard others could check: no new case traced to that water for a month, counted by Sabine, and the cistern sealed from the drain.'); },
        why: { tone: 'good', t: 'You turned a vague promise into a standard anyone could check, and named who checks it.' } },
      { id: 'clear', t: 'Clear is good enough. People can see clear.', go: 'm2.c.3', fx: () => { G.set('definedClear'); G.crowd(2); },
        why: { tone: 'bad', t: 'Lowmarket already learned that clear-looking water can still make people sick. A standard you can only see doesn’t protect anyone from what you can’t.' } },
      { id: 'perfect', t: 'Clean means nobody ever falls sick again.', go: 'm2.c.def2', fx: () => G.crowd(4),
        why: { tone: 'bad', t: 'No one can promise that. A standard nobody can meet is as useless as no standard: it gets ignored, or nobody signs.' } },
    ] },
  'm2.c.def2': { sp: 'lisle', crowd: true, t: 'Then no one on this island will sign. Not me, not her.', next: 'm2.c.3' },

  'm2.c.3': { sp: 'lisle', crowd: true, t: 'And Lowmarket should know why to trust us. Our guild built the Fountain Pump, and in thirty years nobody has fallen sick from the Fountain. What we build gives safe water.',
    ch: [
      /* v0.8.8: test Lisle's argument in the Cistern, as in Mission 1. "It leaks" -> q_gap's own outcome (gapT), a first "sealed" -> accept. */
      { id: 'test', toy: { label: 'Test Lisle’s argument', title: 'Lisle’s argument', who: 'You', map: { leaky: 'gapT', sealed: 'accept' }, react: { leaky: 'm2.c.3tL', sealed: 'm2.c.3tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: 'Each pump gets its badges. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'One safe Fountain can’t show that whatever the guild builds gives safe water. His argument needs that step, and never shows it.',
          vessels: [{ premises: ['Our guild built the Fountain.', 'No one fell sick from it.'], conclusion: 'So our work gives safe water.', terms: ['guild', 'safe'], badges: { guild: 'guild-built', safe: 'safe water' },
            f: { p: [{ is: ['Fountain', 'guild'] }, { is: ['Fountain', 'safe'] }], c: { all: ['guild', 'safe'] } },
            tray: [
              { id: 'good', t: 'Two guild pumps, both safe', people: { Fountain: ['guild', 'safe'], Another: ['guild', 'safe'] }, why: 'Holds: the guild built both pumps and both give safe water. Every premise and the conclusion are true here.' },
              { id: 'foul', t: 'A second guild pump, foul water', people: { Fountain: ['guild', 'safe'], Another: ['guild'] }, why: 'Leaks: the guild built the Fountain and its water is safe, so both premises are true. But another guild pump gives foul water, so the conclusion is false. One safe pump can’t vouch for the rest. Invalid.' },
              { id: 'other', t: 'Someone else built the Fountain', people: { Fountain: ['safe'] }, why: 'Won’t pour: premise 1 is false here. The guild didn’t build this Fountain, so it can’t test his argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'accept', t: 'That’s a strong record.', go: 'm2.c.4', fx: () => G.crowd(2),
        why: { tone: 'bad', t: 'A good building record is a reason to trust the building. Whether the Fountain’s good water is the guild’s doing is exactly what his argument never shows.' } },
      { id: 'motive', t: 'You’d say anything for nine hundred crowns.', go: 'm2.c.4', fx: () => { G.crowd(-5); G.trust(-1); G.note('attack', 'At the hearing you answered Lisle’s Fountain argument with his motive instead of checking it.'); },
        why: { tone: 'bad', t: 'His motive is real and irrelevant to whether the argument holds. Check the argument.' } },
      { id: 'gapT', if: () => false, t: 'Your argument needs one more step: that whatever your guild builds gives safe water. Is that true?', go: 'm2.c.4', fx: () => { G.set('gapNamed'); G.crowd(4); },
        why: { tone: 'good', t: 'You found the leak: a safe Fountain doesn’t show that whatever the guild builds gives safe water. Showing whether that step is true takes evidence about where the Fountain’s water comes from.' } },
    ] },
  'm2.c.3tL': { sp: 'lisle', crowd: true, t: 'It’s been true so far!', next: 'm2.c.4' },
  'm2.c.3tS': { sp: 'lisle', crowd: true, t: 'Thirty years, and nobody sick from the Fountain. Lowmarket can trust what we build.', next: 'm2.c.4' },
  'm2.c.3s': { sp: 'you', crowd: true, t: () => 'The Fountain draws from a deep spring under the hill. ' + (qf('springFromBook') ? 'The Academy’s survey of the wells says so. ' : 'Your own guild’s old engineer says so. ') + 'Its water was good before your guild touched it. You built the housing.', next: 'm2.c.3r' },
  'm2.c.3r': { sp: 'lisle', crowd: true, t: '...We built it well.', next: 'm2.c.4' },

  'm2.c.4': { sp: 'lisle', crowd: true, t: 'As for Marrow’s bid: she’d have Lowmarket drinking through a bucket of sand for the rest of their lives instead of fixing anything.',
    ch: [
      { id: 'show', present: true },
      { id: 'laugh', t: 'Sand forever. That would be absurd.', go: 'm2.c.5', fx: () => { G.crowd(3); G.note('straw', 'At the hearing Master Lisle described Marrow’s bid as "sand forever, instead of fixing anything," and you went along with it.'); },
        why: () => qhas('q_marrowbid')
          ? { tone: 'bad', t: 'You’d read her bid: filters "while the cistern is rebuilt by others." Laughing along lets a version she never proposed stand in for the real one.' }
          : { tone: 'bad', t: 'It would be absurd, if that were her plan. You never checked what she actually proposed.' } },
      { id: 'name', tag: 'Name it', t: 'That’s a straw man.', go: 'm2.c.5',
        fx: () => { if (!qhas('q_marrowbid')) G.trust(-1); },
        why: () => qhas('q_marrowbid')
          ? { tone: 'ok', t: 'Right name. But the gallery can’t see why until you show what she actually proposed; a label without the evidence just sounds clever.' }
          : { tone: 'bad', t: 'You haven’t read her bid, so you don’t know he misdescribed it. Calling it a straw man is a guess said like a fact.' } },
    ] },
  'm2.c.4b': { sp: 'you', crowd: true, t: 'Her written bid says filters "while the cistern is rebuilt by others." Not instead of fixing it. Alongside it.', next: 'm2.c.4r' },
  'm2.c.4r': { sp: 'marrow', crowd: true, t: 'Thank you. I’d rather be argued with than made up.', next: 'm2.c.5' },

  'm2.c.5': { sp: 'marrow', crowd: true, t: 'My filters make any water safe. Ten days, every Harbor household, two hundred crowns. Ask my customers.',
    lantern: { words: ['any water safe'], note: '"Any water" and "safe" again. Safe from what? Even the water from a fouled cistern?' },
    ch: [
      { id: 'which', lan: true, t: 'Safe from what? Any water, even a fouled cistern?', go: 'm2.c.5w', fx: () => { G.set('marrowPinned'); G.crowd(4); G.trust(1); },
        why: { tone: 'good', t: 'You held your own side’s bidder to the same standard as the guild. "Any" and "safe" were promising more than anyone can.' } },
      { id: 'show', present: true },
      { id: 'trust', t: 'Her customers swear by them. That’s good enough for me.', go: 'm2.c.6', fx: () => { G.crowd(3); G.note('testimony', 'At the hearing you took Marrow’s customers’ praise as proof her filters stop the sickness. They could only speak to taste and clarity.'); },
        why: { tone: 'bad', t: 'Her customers can tell you their water tastes sweet and looks clear. Whether filters stop the sickness is something they’re in no position to know.' } },
    ] },
  'm2.c.5w': { sp: 'marrow', crowd: true, t: '...Safer. Nothing makes any water safe. Boil it too, and change the sand every week. Write that in, if you like.', next: 'm2.c.6' },
  'm2.c.5s': { sp: 'you', crowd: true, t: 'You told me yourself: safer, not safe. Boil it too, and change the sand every week.', next: 'm2.c.5r' },
  'm2.c.5f': { sp: 'you', crowd: true, t: 'Tamsin Rook looked at your filter. It clears cloudy water fast. Whether it stops the sickness, nobody can tell by looking, and the sand needs changing every week.', next: 'm2.c.5r' },
  'm2.c.5r': { sp: 'marrow', crowd: true, t: '...Safer. Yes. Write the weekly sand into the contract. I’d rather be held to the truth than to my flyer.', fx: () => G.set('marrowPinned'), next: 'm2.c.6' },

  'm2.c.6': { sp: () => G.m1('halePromised') && !G.m1('votePassed') ? 'brann' : 'hale', crowd: true,
    t: () => G.m1('halePromised') && !G.m1('votePassed') ? 'She learned her trade from the Vessari. That’s all anyone here needs to know.' : 'She learned her trade from the Vessari. Lowmarket knows what the Vessari bring.',
    next: () => G.m1('halePromised') && !G.m1('votePassed') ? 'm2.c.6h' : 'm2.c.6c' },
  'm2.c.6h': { sp: 'hale', crowd: true, t: 'Careful, Brann. I said the same about the Vessari once, in Lowmarket’s square. I was wrong.', fx: () => G.crowd(4), next: 'm2.c.6c' },
  'm2.c.6c': { sp: 'narr', crowd: true, t: 'Heads turn toward you.',
    ch: [
      { id: 'test', t: 'Where she learned it doesn’t tell us whether it works. What would tell us is how her filters do in Lowmarket’s water, checked.', go: 'm2.c.7', fx: () => { G.crowd(4); G.trust(1); G.note('attack', 'At the Charter Hearing someone dismissed Pell Marrow’s filters because she trained with the Vessari. You set her origin aside and asked what would show whether the filters work.'); },
        why: { tone: 'good', t: 'You set aside who she is and asked what would actually show whether the filters work. Her training is fair to weigh as experience; it’s not a verdict.' } },
      { id: 'exp', t: 'In Vessar every house has a filter. That’s experience worth hearing, not a reason to dismiss her.', go: 'm2.c.7', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'Relevant experience is a fair point in her favor. You’d still want to know how the filters do in Lowmarket’s water.' } },
      { id: 'jab', t: () => G.m1('halePromised') && !G.m1('votePassed') ? 'And Brann learned his from Lisle. Should we dismiss him too?' : 'And Hale learned his from a poster.', go: 'm2.c.7', fx: () => { G.crowd(6); G.trust(-1); },
        why: { tone: 'bad', t: 'It got a laugh. It’s the same move pointed the other way: an attack on a person, not an answer. The gallery’s cheer doesn’t make it one.' } },
      { id: 'let', t: 'Let it pass.', go: 'm2.c.7', fx: () => G.crowd(-2),
        why: { tone: 'ok', t: 'Sometimes silence is wise. Here the gallery decided on her origin, because nobody offered it anything better to decide on.' } },
    ] },

  'm2.c.7': { sp: 'hale', crowd: true, t: () => portrait() ? 'Then hear Lowmarket. ' + portrait().t : 'Then hear Lowmarket.', next: () => portrait() ? 'm2.c.7a' : 'm2.c.7b' },
  'm2.c.7a': { key: true, sp: 'narr', crowd: true, t: 'The gallery waits to see what you’ll say about your own words.',
    ch: [
      { id: 'correct', t: () => portrait().fair ? 'That isn’t what I proposed.' : 'That isn’t what I proposed. ' + portrait().truth, go: 'm2.c.7b',
        fx: () => { if (portrait().fair) { G.trust(-2); G.crowd(-6); } else { G.trust(1); G.crowd(6); G.note('straw', 'At the Charter Hearing Hale said you had told Lowmarket to rope off every pump. You had proposed closing one, and said so.'); } },
        why: () => portrait().fair
          ? { tone: 'bad', t: 'It is what you proposed. Denying a fair description turns your own record into a fight you lose.' }
          : { tone: 'good', t: 'He described a bigger, worse plan than the one you made. You put your actual words back on the table.' } },
      { id: 'own', t: () => portrait().fair ? 'That’s what I said. I’ve learned from how it went.' : 'Something like that.', go: 'm2.c.7b',
        fx: () => { if (portrait().fair) { G.trust(2); G.crowd(2); } },
        why: () => portrait().fair
          ? { tone: 'good', t: 'You owned what you actually said. People trust someone whose record matches their account of it.' }
          : { tone: 'ok', t: 'Gracious, but you conceded more than you said. Letting a misdescription stand isn’t humility; it’s inaccuracy.' } },
      { id: 'attack', t: 'Hale lost Lowmarket ten days ago, and he knows it.', go: 'm2.c.7b', fx: () => { G.crowd(-4); G.trust(-1); },
        why: { tone: 'bad', t: 'Whatever happened ten days ago, it doesn’t answer what he just said about you.' } },
    ] },
  'm2.c.7b': { sp: 'hale', crowd: true, t: 'So here it is: either the city hires a Lowmarket crew to fix our own pump, or the guilds bleed Lowmarket dry for another hundred years.',
    lantern: { words: ['either', 'or the guilds bleed'], note: 'Two options, offered as the only two. A third would need a name.' },
    ch: [
      { id: 'show', present: true },
      { id: 'third', lan: true, t: 'Those aren’t the only two choices.', go: 'm2.c.7n', fx: () => G.crowd(1),
        why: () => qhas('q_tamsin')
          ? { tone: 'ok', t: 'Right to doubt the two doors. You had a name for the third one; showing it would have moved the room.' }
          : { tone: 'ok', t: 'Right to doubt the two doors, but a third option you can’t name doesn’t move anyone.' } },
      { id: 'insult', t: 'Lowmarket crews don’t know pumps. The guilds do.', go: 'm2.c.8', fx: () => { G.crowd(-8); G.trust(-1); },
        why: { tone: 'bad', t: 'An insult to half the gallery, and not even true: Lowmarket’s own waterworks was run by Lowmarket people for years.' } },
      { id: 'hale', t: 'Then a Lowmarket crew it is.', go: 'm2.c.8', fx: () => G.crowd(4),
        why: { tone: 'bad', t: 'You picked one of his two doors without asking whether there were others. The cheer was for Lowmarket, not for the logic.' } },
    ] },
  'm2.c.7n': { sp: 'hale', crowd: true, t: 'Then name another.', next: 'm2.c.8' },
  'm2.c.7t': { sp: 'you', crowd: true, t: 'There’s a third way. Tamsin Rook ran the Lowmarket waterworks for eleven years, until the council let the crew go. She’d lead a Lowmarket crew to seal the cistern: about seventy-five days, six hundred and fifty crowns.', next: 'm2.c.7u' },
  'm2.c.7u': { sp: 'hale', crowd: true, t: () => qf('haleThird') ? 'Rook. I said I’d listen. ...I’m listening.' : '...Rook. They crossed her off with the rest of us.', next: 'm2.c.7v' },
  'm2.c.7v': { sp: 'lisle', crowd: true, t: 'Rook wants the job herself! Of course she says it can be done cheaper.',
    ch: [
      { id: 'stake', t: 'She does, and that’s worth weighing. So weigh what her figures rest on: eleven years running that waterworks, and a timeline close to your own guild’s.', go: 'm2.c.8',
        fx: () => { G.set('tamsinShown'); G.crowd(6); G.trust(1); G.note('expert', 'At the hearing Lisle said Tamsin Rook wanted the job herself. You granted her stake and pointed to what her figures rested on: eleven years running that waterworks.'); },
        why: { tone: 'good', t: 'An expert with a stake isn’t worthless; she’s an expert with a stake. You named it, and pointed to what her judgment rests on.' } },
      { id: 'deny', t: 'She has no interest in this. She’s just being honest.', go: 'm2.c.8', fx: () => { G.set('tamsinShown'); G.trust(-1); },
        why: { tone: 'bad', t: 'She’d be paid to lead the crew, and told you so herself. Denying a stake that’s plainly there makes everything else you say about her easier to doubt.' } },
    ] },

  'm2.c.8': { sp: 'voss', crowd: true, t: 'Whatever the court decides, the treasury has a thousand crowns this year, and seven hundred are promised to the Academy library. The court may have three hundred. It’s the library or Lowmarket’s water. We can’t do both.',
    lantern: { words: ['can’t do both'], note: 'Only true if the council’s thousand is the only purse. Was any other money collected for this?' },
    ch: [
      { id: 'show', present: true },
      { id: 'purses', lan: true, t: 'Is the council’s thousand really the only money meant for water?', go: 'm2.c.8q',
        why: () => qhas('q_levy') ? { tone: 'ok', t: 'The right question, and you had the answer in your journal. Showing it would have settled it.' } : { tone: 'ok', t: 'The right question. Without the answer in hand, Voss can wave it away.' } },
      { id: 'library', t: 'Then the library waits. Lowmarket’s water matters more.', go: 'm2.c.9', fx: () => { G.set('libraryWaits'); G.crowd(6); G.bond(-1); },
        why: { tone: 'ok', t: 'That’s a judgment about what matters more, and you’re entitled to make it. But you accepted his two options before checking for other money.' } },
      { id: 'make', t: 'Then Lowmarket gets three hundred, and we make it count.', go: 'm2.c.9',
        why: { tone: 'ok', t: 'Making do is sometimes right. But you never checked whether the city held other money meant for water.' } },
    ] },
  'm2.c.8q': { sp: 'voss', crowd: true, t: 'It is the money there is.', next: 'm2.c.9' },
  'm2.c.8l': { sp: 'you', crowd: true, t: 'There’s a third purse. The Harbor Levy: every ship that docks pays it "for the upkeep of the harbor waterworks." Six hundred crowns in five years, and none of it spent on the waterworks. It went into the general purse every quarter, in your hand.', next: 'm2.c.8m' },
  'm2.c.8m': { sp: 'voss', crowd: true, t: '...It was lawful. The levy was folded into the general purse years ago.', next: 'm2.c.8n' },
  'm2.c.8n': { sp: 'tessaly', crowd: true, t: 'Lawful, perhaps. But it was collected for the waterworks. The court has heard it.', fx: () => G.set('levyShown'), next: 'm2.c.9' },

  'm2.c.9': { key: true, sp: 'tessaly', crowd: true, t: 'Before you recommend anything: what is this dispute about? Tell the court which parts are questions of fact, and which are questions of what Lowmarket values most.',
    ch: [
      { id: 'split', t: () => 'The facts: the cistern needs sealing, filters only help while the sand is changed, and clear water isn’t proof of clean' + (qf('levyShown') ? ', and there’s levy money collected for exactly this' : '') + '. The rest is about values: how much speed is worth, who should do the work, and what comes before the library. Lowmarket should have its say on those.', go: 'm2.c.rec',
        fx: () => { G.set('splitFV'); G.crowd(6); G.trust(1); G.note('factvalue', 'At the Charter Hearing you sorted the dispute: whether the cistern needs sealing and what filters do were facts to check; speed, local work and the library were questions of value.'); },
        why: { tone: 'good', t: 'You settled what evidence can settle, and named what it can’t. Hiding a value choice inside "the facts" is how people get outvoted without noticing.' } },
      { id: 'facts', t: 'It’s all facts. The evidence settles it.', go: 'm2.c.rec',
        why: { tone: 'bad', t: 'Evidence can tell you whether the cistern is fouled. It can’t tell you whether local jobs matter more than speed. Pretending it can hides the real choice.' } },
      { id: 'opinion', t: 'It’s all opinion. Everyone’s view is as good as anyone’s.', go: 'm2.c.rec', fx: () => G.crowd(2),
        why: { tone: 'bad', t: 'Whether runoff gets into the cistern isn’t opinion; it can be checked. Treating facts as taste lets the loudest voice win.' } },
    ] },

  'm2.c.rec': { key: true, sp: 'tessaly', crowd: true, t: 'Your recommendation, then.',
    ch: [
      { id: 'guild', tag: 'Propose', if: () => qf('defined'), t: () => 'Award the guild’s rebuild, with "clean" written as ' + standard() + '. Filters for every Harbor Pump household until it’s done' + (qf('levyShown') ? ', paid from the Harbor Levy.' : '.'), go: 'm2.c.rule',
        fx: () => G.set('rec', 'guild'),
        why: { tone: 'trade', t: 'A proven builder held to a checkable standard, with filters meanwhile. The guild’s price is high, and Lowmarket hands mostly stand aside.' } },
      { id: 'crew', tag: 'Propose', if: () => qhas('q_tamsin'), t: () => 'Award the work to a Lowmarket crew under Tamsin Rook, with the guild paid to inspect it, and filters until it’s done' + (qf('levyShown') ? ', paid from the Harbor Levy.' : '.'), go: 'm2.c.rule',
        fx: () => G.set('rec', 'crew'),
        why: { tone: 'trade', t: 'Lowmarket hands, a lead who knows that waterworks, and a lower price. It’s slower, and it rests on one engineer the court has only just heard of.' } },
      { id: 'filters', tag: 'Propose', t: 'Buy Marrow’s filters for every Harbor Pump household. It’s cheap and quick.', go: 'm2.c.rule',
        fx: () => G.set('rec', 'filters'),
        why: { tone: 'ok', t: 'Cheap, fast, and better than nothing while the sand is changed. But the cistern stays fouled under a broken drain, and filters only protect the households that keep them up.' } },
      { id: 'asis', tag: 'Propose', t: 'Award the guild’s bid as written.', go: 'm2.c.rule',
        fx: () => G.set('rec', 'asis'),
        why: () => qf('lisleAdmitsClear') || qf('clearCaught') || qf('defined') || qf('definedClear')
          ? { tone: 'bad', t: 'You knew the written guarantee only promised "clear." Signing it as written leaves Lowmarket holding a promise about how the water looks.' }
          : { tone: 'ok', t: 'A real builder and a real plan. But you never asked what the guarantee actually promised.' } },
      { id: 'hale', tag: 'Propose', t: 'Give it to a Lowmarket crew, no guild involved.', go: 'm2.c.rule',
        fx: () => G.set('rec', 'hale'),
        why: { tone: 'bad', t: 'Local hands with nobody named to lead the job: the court has no reason to think the work will be done right.' } },
    ] },
  'm2.c.rule': { sp: 'tessaly', crowd: true, t: () => M2.rule(), next: 'm2.c.after' },
  'm2.c.after': { sp: () => M2.afterSpeaker(), crowd: true, t: () => M2.afterLine(), next: 'm2.epi' },

  /* epilogue */
  'm2.epi': { ckpt: true, sp: 'narr', t: 'One month later.', next: 'm2.epi.1' },
  'm2.epi.1': { sp: 'narr', t: () => M2.monthLater(), next: 'm2.epi.oren' },
  'm2.epi.oren': { sp: 'oren', t: () => M2.orenClosing(), next: 'm2.epi.end' },
  'm2.epi.end': { sp: 'narr', t: 'End of Mission 2: The Market of Promises.', fx: () => G.finish(), end: true },
});

/* ---------- Show your evidence at the Charter Hearing ---------- */
Object.assign(PRESENT, {
  'm2.c.2': {
    pool: Q_ORDER, then: 'm2.c.def',
    claim: 'Master Lisle: the guild guarantees clean water.',
    retort: { sp: 'lisle', t: 'Is that meant to say something about my guarantee?' },
    ok: {
      q_lislebid: { tier: 'strong', go: 'm2.c.2b', fx: () => { G.crowd(8); G.trust(1); },
        why: { tone: 'good', t: 'His own written bid. Speeches say "clean"; the paper says "clear." In this court, the paper is the promise.' } },
      q_estimate: { tier: 'strong', fx: () => { G.crowd(6); G.trust(1); },
        say: 'The engineer who ran that waterworks for eleven years says clear isn’t clean, and she’d want the healer’s count, not her eyes. So which does your guarantee promise?',
        reply: { sp: 'lisle', t: '...That it runs clear. As the bid says.' },
        why: { tone: 'good', t: 'An expert in the right field, on exactly the question at hand: what clear water does and doesn’t tell you.' } },
      q_filter: { tier: 'partial', fx: () => G.crowd(3),
        say: 'Even Marrow’s filter makes water clear, and nobody can tell by looking whether clear water is safe. So which do you promise, clear or clean?',
        reply: { sp: 'lisle', t: 'Clear. As the bid says.' },
        why: partialWhy('It makes the point that clear isn’t clean, though it’s about her filter, not his guarantee. His written bid would have pinned him faster.') },
    },
    miss: misses('That doesn’t bear on what his guarantee promises.', {
      q_marrowbid: { t: 'Her bid isn’t the question here; his guarantee is.' },
      q_marrowsafer: { t: 'That’s her retreat from "safe." It doesn’t touch what his guarantee promises.' },
      q_testimony: { crowd: 2, t: 'Customers praising filters got a murmur, but it has nothing to do with the guild’s guarantee.' },
      q_tamsin: { t: 'Who else could do the work is a different question from what his guarantee promises.' },
      q_levy: { t: 'Where the money comes from doesn’t touch what his guarantee promises.' },
    }),
  },
  'm2.c.3': {
    pool: Q_ORDER, then: 'm2.c.4',
    claim: 'Master Lisle: our guild built the Fountain Pump; nobody has sickened from it; so what we build gives safe water.',
    retort: { sp: 'lisle', t: 'And what has that to do with the Fountain?' },
    ok: {
      q_spring: { tier: 'strong', go: 'm2.c.3s', fx: () => { G.set('gapShown'); G.crowd(8); G.trust(1); G.note('hidden', 'Lisle’s Fountain argument needed the premise "whatever the guild builds gives safe water." The Fountain’s water comes from a deep spring; the guild built its housing.'); },
        why: { tone: 'good', t: 'His argument leaned on an unstated premise: that the guild’s building made the water safe. The spring explains the Fountain’s good water without it.' } },
      q_gap: { tier: 'partial', fx: () => { G.set('gapNamed'); G.crowd(4); },
        say: 'Your argument needs one more step: that whatever your guild builds gives safe water. Is that true?',
        reply: { sp: 'lisle', t: 'It’s been true so far!' },
        why: partialWhy('You showed the step his argument leans on. Showing whether that step is true takes evidence about where the Fountain’s water comes from.') },
    },
    miss: misses('That doesn’t bear on whether the guild’s building is what makes the Fountain’s water good.', {
      q_estimate: { t: 'Her estimate is about cost and time, not about why the Fountain’s water is good.' },
      q_lislebid: { t: 'His bid’s wording matters, but not to the Fountain argument.' },
      q_testimony: { crowd: 2, t: 'Talk of sweet-tasting water got a murmur, but it has nothing to do with the Fountain.' },
    }),
  },
  'm2.c.4': {
    pool: Q_ORDER, then: 'm2.c.5',
    claim: 'Master Lisle: Marrow would have Lowmarket drink through sand forever, instead of fixing anything.',
    retort: { sp: 'lisle', t: 'That doesn’t change what she’s selling.' },
    ok: {
      q_marrowbid: { tier: 'strong', go: 'm2.c.4b', fx: () => { G.set('strawFixed'); G.crowd(8); G.trust(1); G.note('straw', 'At the hearing Master Lisle described Marrow’s bid as "sand forever, instead of fixing anything." Her written bid said filters "while the cistern is rebuilt by others."'); },
        why: { tone: 'good', t: 'You answered a misdescription with the person’s own words. The weaker version falls; the real one is left to be judged.' } },
    },
    miss: misses('That doesn’t show what Marrow actually proposed.', {
      q_marrowsafer: { t: 'That’s about how much her filters do, not about whether she proposed them instead of a repair.' },
      q_testimony: { crowd: 2, t: 'Happy customers don’t show what her bid proposes.' },
    }),
  },
  'm2.c.5': {
    pool: Q_ORDER, then: 'm2.c.6',
    claim: 'Pell Marrow: my filters make any water safe.',
    retort: { sp: 'marrow', t: 'That says nothing against my filters.' },
    ok: {
      q_marrowsafer: { tier: 'strong', go: 'm2.c.5s', fx: () => { G.crowd(6); G.trust(1); },
        why: { tone: 'good', t: 'Her own words, held against her flyer, and you held your side’s bidder to the same standard as the guild.' } },
      q_filter: { tier: 'strong', go: 'm2.c.5f', fx: () => { G.crowd(6); G.trust(1); },
        why: { tone: 'good', t: 'An engineer’s look at the actual filter: clear, yes; safe, unknown; upkeep weekly. Exactly what "any water safe" skips.' } },
      q_estimate: { tier: 'partial', fx: () => G.crowd(3),
        say: 'Clear isn’t the same as clean. The engineer who ran the waterworks would want the healer’s count, not her eyes.',
        reply: { sp: 'marrow', t: 'Clear is a start.' },
        why: partialWhy('True and relevant: making water clear isn’t making it safe. But it’s about the guild’s promise; her own words or a look at her filter would pin her claim directly.') },
    },
    miss: misses('That doesn’t bear on whether her filters make water safe.', {
      q_testimony: { crowd: 3, t: 'Her customers can say their water tastes sweet and looks clear. That’s real testimony, but not about sickness, and up the hill nobody had the gripe anyway. The gallery liked hearing it. It doesn’t answer "safe."' },
      q_marrowbid: { t: 'Her bid says what she’ll deliver, not whether "any water safe" is true.' },
    }),
  },
  'm2.c.7b': {
    pool: Q_ORDER, then: 'm2.c.8',
    claim: 'Hale: either a Lowmarket crew fixes the pump, or the guilds bleed Lowmarket dry.',
    retort: { sp: 'hale', t: 'And that changes nothing about the guilds.' },
    ok: {
      q_tamsin: { tier: 'strong', go: 'm2.c.7t', fx: () => { G.set('thirdShown'); G.crowd(10); G.trust(1); G.note('dilemma', 'Hale said: a Lowmarket crew, or the guilds bleed us dry. You named a third way: a Lowmarket crew led by Tamsin Rook, who ran the waterworks for eleven years.'); },
        why: { tone: 'good', t: 'You didn’t just say there were other options; you named one, with someone qualified to make it work.' } },
      q_estimate: { tier: 'partial', fx: () => { G.crowd(3); G.set('estimateShown'); },
        say: 'The guild’s figure is padded by about two hundred crowns, says the engineer who priced this job twice. That’s a reason to bargain, not a reason to pick between only two.',
        reply: { sp: 'hale', t: 'Bargain with the guild? They’ll still bleed us.' },
        why: partialWhy('It shows the guild door isn’t fixed, which weakens his dilemma. It doesn’t name a third door.') },
      q_marrowbid: { tier: 'partial', fx: () => G.crowd(2),
        say: 'Marrow’s bid already pairs her filters with someone else rebuilding the cistern. Contracts can be split.',
        reply: { sp: 'hale', t: 'Split between who? Still the guilds.' },
        why: partialWhy('It shows the work can be divided, which weakens "only two." It names no Lowmarket crew able to do the rebuilding.') },
    },
    miss: misses('That doesn’t open a third option between his two.', {
      q_levy: { crowd: 3, t: 'The levy story got a growl from the gallery, but it’s about money, not about who could do the work.' },
    }),
  },
  'm2.c.8': {
    pool: Q_ORDER, then: 'm2.c.9',
    claim: 'Treasurer Voss: the library or Lowmarket’s water; the city can’t do both.',
    retort: { sp: 'voss', t: 'That doesn’t put a single crown in the treasury.' },
    ok: {
      q_levy: { tier: 'strong', go: 'm2.c.8l', fx: () => { G.crowd(12); G.trust(1); G.note('dilemma', 'Treasurer Voss said: the library or Lowmarket’s water. The Harbor Levy, six hundred crowns collected for the waterworks, was a third purse he left out.'); },
        why: { tone: 'good', t: 'His dilemma depended on the council’s thousand being the only purse. You found the one he left out, collected for exactly this.' } },
      q_tamsin: { tier: 'partial', fx: () => G.crowd(3),
        say: 'Tamsin Rook’s crew would cost less than the guild. The squeeze is smaller than you say.',
        reply: { sp: 'voss', t: 'Smaller is still a squeeze.' },
        why: partialWhy('A cheaper option eases the squeeze, but his either-or still stands: it doesn’t find any money.') },
      q_estimate: { tier: 'partial', fx: () => { G.crowd(3); G.set('estimateShown'); },
        say: 'The guild’s price is padded by about two hundred crowns. Bargain it down and the squeeze is smaller.',
        reply: { sp: 'voss', t: 'Smaller is still a squeeze.' },
        why: partialWhy('Bargaining eases the squeeze, but his either-or still stands: it doesn’t find any money.') },
    },
    miss: misses('That doesn’t bear on what money there is.'),
  },
});
/* an answer is either accepted or a miss, never both */
for (const P of Object.values(PRESENT)) if (P.pool) for (const k of Object.keys(P.ok)) delete P.miss[k];
synthPresent();

/* ---------- the argument workbench ---------- */
const WORKBENCH = {
  fountain: {
    title: 'Master Lisle’s argument',
    intro: 'Eudora’s rule: before you answer an argument, say it back so well that the person who made it nods. Write it out, step by step.',
    premises: ['Our guild built the Fountain Pump.', 'Nobody has fallen sick from the Fountain Pump in thirty years.'],
    conclusion: 'The cistern our guild builds for the Harbor Pump will give safe water.',
    ask: 'The two premises don’t reach the conclusion on their own. What unstated premise does the argument need?',
    options: [
      { id: 'b', t: 'The Fountain Pump is well built.', why: 'Perhaps true, but not enough: being well built isn’t the same as giving safe water, and it says nothing about the new cistern.' },
      { id: 'c', t: 'Nobody will fall sick from the new cistern.', why: 'That’s the conclusion itself. Assuming it to prove it would be arguing in a circle.' },
      { id: 'a', ok: true, t: 'Whatever the guild builds gives safe water.', why: 'That’s the missing link. With it, the argument reaches its conclusion. Without it, or another premise that does the same work, it doesn’t. Now: is it true?' },
      { id: 'd', t: 'The Harbor Pump is badly built.', why: 'Maybe so, but it doesn’t connect the guild’s work to safe water.' },
    ],
    then: { ask: 'Is that unstated premise true? What would you need to know?',
      opts: [
        { id: 'trust', t: 'Nothing more. The guild has a good name.', why: 'A good name is a reason to listen, not a reason to stop checking. The premise is a claim about what makes water safe.' },
        { id: 'source', ok: true, t: 'Where the Fountain’s water comes from. Its good water might owe more to its source than to its builders.', why: 'Exactly the question. If the Fountain’s water was good before the guild touched it, the record shows good water, not good building. Someone who knows the island’s water might know.' },
        { id: 'false', t: 'It must be false. The guild is greedy.', why: 'Greed is a motive, not evidence. The premise could still be true, or false; only facts about the water can say.' },
      ] },
    done(stage) {
      if (stage === 1) { G.clue('q_gap'); G.note('hidden', 'Written out, Master Lisle’s Fountain argument needed an unstated premise: whatever the guild builds gives safe water.'); }
      if (stage === 2) G.set('gapQuestion');
    },
  },
};

/* ---------- Mission 2 module: map entities, hints, tasks, outcomes ---------- */
const M2 = {
  n: 2, prefix: 'm2.', map: 'quarter', start: { x: 16, y: 18, dir: 'u' }, daylight: true, purse: true,
  introLast: 'Climb the hill',
  court: { pos: [14, 12], oren: [13, 12], label: 'The Charter Hearing, at sundown', meter: 'The gallery with you', lights: [[8, 8], [21, 8], [8, 14], [21, 14], [14, 8]] },
  crowdSpots: [[9, 14], [10, 15], [11, 14], [12, 15], [16, 15], [17, 14], [18, 15], [19, 14], [20, 15], [8, 13], [21, 13], [13, 15], [15, 15]],
  phaseToasts: ['', 'The afternoon is wearing on. The court sits at sundown.', 'The sun is low over the Archive. Clerks are setting out benches for the hearing.'],
  playtestQ: 'In your own words: what was wrong with "either a Lowmarket crew or the guilds bleed us dry"?',
  clueOrder: Q_ORDER,
  workbench: WORKBENCH,
  intro: [
    'Ten days after the hearing in Lowmarket, a letter comes up the hill with your name on it.',
    'Arbiter Tessaly, of the Market Court: "At sundown the court awards the city’s contract to fix Lowmarket’s water for good. Lowmarket has asked that you speak for it."',
    'The Charter Fair has filled the Archive Quarter with guilds, peddlers and promises. Above it stands what’s left of the Academy’s Archive, sealed since the fire.',
    'Oren insists on coming. "Somebody has to carry the lantern while you argue," he says.',
  ],
  looks: {
    tessaly: { robe: '#3d4a66', trim: '#b9c6e0', skin: '#8d5b3e', hair: '#c9c9c9', hat: '#2c3550' },
    lisle: { robe: '#7a5a2e', trim: '#e0b070', skin: '#d4a07a', hair: '#9a9a9a', apron: '#5a4026' },
    marrow: { robe: '#2f6f6a', trim: '#7fd1c8', skin: '#b5805c', hair: '#1d1410', scarf: '#d9cfa8' },
    voss: { robe: '#4a4038', trim: '#c8b8a0', skin: '#e2bd9c', hair: '#3a2a1c', hat: '#2f2924' },
    brisk: { robe: '#9a3f2a', trim: '#e88f6a', skin: '#e0b090', hair: '#6a3a1a', hat: '#5a2a1a' },
    ines: { robe: '#5a3a66', trim: '#d0a6e0', skin: '#c99a73', hair: '#d9d9d9' },
    dunn: { robe: '#8a6a24', trim: '#e0c060', skin: '#c08a66', hair: '#2a1a10', apron: '#5a4a32' },
    tamsin: { robe: '#3f6a46', trim: '#9fd39f', skin: '#8d5b3e', hair: '#5c5c5c', apron: '#6a6a5a' },
    brann: { robe: '#6a4a2e', trim: '#c9a070', skin: '#d6a882', hair: '#2a1d14', apron: '#4a3520' },
    odile: { robe: '#a65f5a', trim: '#e2b6a0', skin: '#e0b090', hair: '#8a5a2a', scarf: '#efe0c0' },
  },
  ents: [
    { id: 'tessaly', map: 'quarter', x: 4, y: 11, kind: 'npc', name: 'Arbiter Tessaly', look: 'tessaly', act: () => qf('metTessaly') ? 'm2.tess.hub' : 'm2.tess.1' },
    { id: 'voss', map: 'quarter', x: 6, y: 12, kind: 'npc', name: 'Treasurer Voss', look: 'voss', act: () => qf('metVoss') ? 'm2.voss.idle' : 'm2.voss.1' },
    { id: 'lisle', map: 'quarter', x: 25, y: 11, kind: 'npc', name: 'Master Lisle', look: 'lisle', act: () => qf('metLisle') ? 'm2.lisle.hub' : 'm2.lisle.1' },
    { id: 'brann', map: 'quarter', x: 23, y: 12, kind: 'npc', name: 'Brann', look: 'brann', act: () => 'm2.brann.idle' },
    { id: 'marrowstall', map: 'quarter', x: 11, y: 9, kind: 'stall', c: 1, goods: 'jars', nointer: true },
    { id: 'marrow', map: 'quarter', x: 11, y: 10, kind: 'npc', name: 'Pell Marrow', look: 'marrow', act: () => qf('metMarrow') ? 'm2.marrow.hub' : 'm2.marrow.1' },
    { id: 'briskstall', map: 'quarter', x: 17, y: 9, kind: 'stall', c: 0, goods: 'bottles', nointer: true },
    { id: 'brisk', map: 'quarter', x: 17, y: 10, kind: 'npc', name: 'Brisk', look: 'brisk', act: () => 'm2.brisk.1' },
    { id: 'dunnstall', map: 'quarter', x: 19, y: 12, kind: 'stall', c: 2, goods: 'oil', nointer: true },
    { id: 'dunn', map: 'quarter', x: 19, y: 13, kind: 'npc', name: 'Hesper Dunn', look: 'dunn', act: () => qhas('q_oil') || qf('dunnBelieved') ? 'm2.dunn.idle' : 'm2.dunn.1' },
    { id: 'courtboard', map: 'quarter', x: 14, y: 8, kind: 'notice', name: 'Court board', act: () => 'm2.board' },
    { id: 'odile', map: 'quarter', x: 15, y: 8, kind: 'npc', name: 'Odile', look: 'odile', act: () => qhas('q_testimony') ? 'm2.odile.idle' : 'm2.odile.1' },
    { id: 'halestand', map: 'quarter', x: 9, y: 15, kind: 'poster', name: 'Civic Renewal stand', act: () => 'poster.look' },
    { id: 'hale2', map: 'quarter', x: 10, y: 15, kind: 'npc', name: 'Councilor Hale', look: 'hale', act: () => qf('metHale') ? 'm2.hale.idle' : 'm2.hale.1' },
    { id: 'tamsindesk', map: 'quarter', x: 12, y: 17, kind: 'desk', nointer: true },
    { id: 'tamsin', map: 'quarter', x: 13, y: 17, kind: 'npc', name: 'Tamsin Rook', look: 'tamsin', act: () => qf('metTamsin') ? 'm2.tamsin.hub' : 'm2.tamsin.1' },
    { id: 'ines', map: 'quarter', x: 4, y: 18, kind: 'npc', name: 'Ines Vale', look: 'ines', act: () => qf('metInes') ? 'm2.ines.hub' : 'm2.ines.1' },
    { id: 'amberly2', map: 'quarter', x: 25, y: 18, kind: 'npc', name: 'Clerk Amberly', look: 'amberly', act: () => qhas('q_levy') ? 'm2.amb.idle' : 'm2.amb.1' },
    { id: 'archseal', map: 'quarter', x: 14, y: 5, kind: 'archdoor', name: 'Sealed Archive door', solid: true, act: () => 'm2.seal' },
    { id: 'owlsq', map: 'quarter', x: 7, y: 16, kind: 'owls', name: 'Chalk marks', hidden: true, solid: false, act: () => 'm2.owls' },
    { id: 'stone', map: 'quarter', x: 7, y: 17, kind: 'stone', name: 'Loose stone', solid: false, exists: () => qf('owlsQ'), act: () => qf('m2letter') ? 'm2.stone.empty' : 'm2.stone' },
    { id: 'stairs', map: 'quarter', x: 14, y: 20, kind: 'stairs', name: 'Steps down to Lowmarket', solid: false, act: () => 'm2.stairs' },
    { id: 'qbench1', map: 'quarter', x: 9, y: 8, kind: 'bench', nointer: true },
    { id: 'qbench2', map: 'quarter', x: 20, y: 8, kind: 'bench', nointer: true },
    { id: 'qplanter1', map: 'quarter', x: 8, y: 14, kind: 'planter', nointer: true },
    { id: 'qplanter2', map: 'quarter', x: 21, y: 14, kind: 'planter', nointer: true },
  ],
  courtPos: { tessaly: [14, 9], voss: [12, 10], lisle: [10, 10], marrow: [16, 10], hale2: [18, 11], brann: [9, 11], tamsin: [16, 12], odile: [20, 13], amberly2: [22, 12], ines: [8, 12] },
  placeOf(id) {
    const P = [['m2.lisle', 'The Pumpwrights’ Guild'], ['m2.marrow', 'Pell Marrow’s stall'], ['m2.odile', 'A filter customer'], ['m2.tamsin', 'Tamsin Rook'],
      ['m2.voss', 'The Treasurer'], ['m2.amb', 'The Customs House'], ['m2.ines', 'Vale Books'], ['m2.dunn', 'The oil stall'], ['m2.brisk', 'The tonic stall'],
      ['m2.hale', 'Hale’s stand'], ['m2.wb', 'The argument workbench'], ['m2.bid', 'The court board'], ['m2.board', 'The court board'], ['m2.c', 'The Charter Hearing'], ['p.m2.c', 'The Charter Hearing'], ['m2.epi', 'One month later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Archive Quarter';
  },
  startTrust() { const t = G.S.history.m1 && G.S.history.m1.trust != null ? G.S.history.m1.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  startPurse() { return 2 + (G.S.bond >= 1 ? 1 : 0); },
  courtStart() { return 35 + (G.m1('votePassed') ? 5 : 0) + (G.mh(1, 'rebuild') === 'academy' ? 5 : 0) + (G.m1('fennCorrected') ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0) + (qf('haleThird') ? 4 : 0); },
  progress() { return (G.S.clueOrder.length + (qf('metTessaly') ? 1 : 0) + (qf('metVoss') ? 1 : 0)) / 11; },
  zone() { return null; },
  trigger() {
    if (qhas('q_lislebid') && qhas('q_marrowbid') && !qf('orenBids')) return 'm2.oren.bids';
    if (qf('heardStraw') && qhas('q_marrowbid') && !qf('orenStraw') && !qf('marrowPlan')) return 'm2.oren.straw';
    return null;
  },
  hint() {
    if (!qf('metTessaly')) return pointTo('tessaly', 'Arbiter Tessaly is on the Market Court steps, west side of the square. She’ll tell us what the court wants.');
    if (!qhas('q_lislebid') || !qhas('q_marrowbid')) return pointTo('courtboard', 'The two bids are pinned to the court board in the middle of the square. Read both.');
    if (!qf('metLisle')) return pointTo('lisle', 'Master Lisle is outside the Pumpwrights’ hall, east side. Hear the guild out.');
    if (!qf('metMarrow')) return pointTo('marrow', 'Pell Marrow’s stall is the one with the sand jars, just west of the court board.');
    if (!qhas('q_marrowsafer')) return pointTo('marrow', 'Marrow’s flyer makes a big promise. Try the lantern while she talks.');
    if (!qf('metTamsin')) return pointTo('tamsin', 'There’s a scribe at a table south of the square who keeps glaring at the guild’s bid. She looks like she knows pumps.');
    if (qf('heardFountainArg') && !qhas('q_gap') && !qhas('q_spring')) return pointTo('lisle', 'Lisle’s Fountain argument is worth writing out step by step. Ask him to say it again.');
    if ((qf('heardFountainArg') || qhas('q_gap')) && !qhas('q_spring')) return pointTo('tamsin', 'Lisle’s Fountain argument is written down now. Tamsin Rook knows the city’s pumps, and Vale Books keeps old records. Either might know more about the Fountain Pump.');
    if (!qf('metVoss')) return pointTo('voss', 'Treasurer Voss is by the court steps. Find out what the city can pay.');
    if (!qhas('q_levy')) return pointTo('amberly2', qf('levyHint') ? 'Voss mentioned the Harbor Levy. The Customs House keeps those books.' : 'Clerk Amberly keeps the books at the Customs House. Ask her about the harbor waterworks.');
    if (!qf('metHale')) return pointTo('hale2', 'Hale has a stand south-west of the square. He’ll speak at the hearing; hear him first.');
    HINT.at = 'tessaly'; let s = 'I think we’re ready. Tell Tessaly when you want the hearing to start.';
    if (!qf('metInes')) s += ' Though the bookshop south-west was Eudora’s favorite.';
    else if (!qf('owlsQ')) s += ' Eudora marked her hiding places with owls. I wonder if she left one up here.';
    return s;
  },
  tasks() {
    const L = [];
    L.push([qf('metTessaly'), 'Find Arbiter Tessaly at the Market Court.']);
    L.push([qhas('q_lislebid') && qhas('q_marrowbid'), 'Read both bids on the court board.']);
    L.push([qf('metLisle') && qf('metMarrow'), 'Hear out both bidders.']);
    if (qf('heardFountainArg')) L.push([qhas('q_spring'), 'Check what Master Lisle’s Fountain argument rests on.']);
    L.push([qf('metVoss'), 'Find out what the city can pay.']);
    if (qf('levyHint')) L.push([qhas('q_levy'), 'Find out where the Harbor Levy went.']);
    L.push([G.S.done, 'The Charter Hearing at sundown (tell Tessaly when you’re ready).']);
    if (qf('oilLead') || qhas('q_oil') || qf('owlsQ')) L.push([qhas('q_oil') && qf('m2letter'), 'Optional: the Academy fire.']);
    return L;
  },
  pages(fl = qf) {
    const out = [];
    if (fl('inesPage')) out.push({ lbl: 'From Ines Vale’s letters', t: 'A definition is a promise about how you will use a word. Hold people to their definitions, and hold yourself to yours.' });
    if (fl('m2letter')) out.push({ lbl: 'Behind a stone at Vale Books, never delivered', t: 'Ines, if anything happens to me, don’t let them settle it by who was there, or by who everyone suspects. The records are in the Temple, behind the doors that open only for sound conclusions. My student knows the way, or will. E.' });
    return out;
  },
  /* the court's ruling: it can go against your recommendation */
  rule() {
    const rec = qf('rec'), levy = qf('levyShown'), lib = qf('libraryWaits'), est = qf('estimateShown');
    let ruling, line;
    const fundsRepair = levy || lib;
    if (rec === 'crew' && !qf('tamsinShown')) {
      ruling = 'filters'; line = 'The court has heard nothing of this engineer but a name. I can’t award a contract to a name. The treasury can pay for filters; the court awards filters, and the cistern waits.';
    } else if (rec === 'hale') {
      ruling = 'filters'; line = 'No one has been named to lead that work. No engineer, no contract. The court awards filters, and the cistern waits.';
    } else if (rec === 'filters') {
      ruling = 'filters'; line = 'Filters for every Harbor Pump household. The court notes that the cistern remains as it is.';
    } else if ((rec === 'guild' || rec === 'crew' || rec === 'asis') && !fundsRepair) {
      ruling = 'filters'; line = 'The treasury can pay three hundred crowns, and the court has heard of no other money for this. The court can’t award what the city can’t pay. Filters, for now.';
    } else if (rec === 'guild') {
      ruling = levy ? 'guild' : 'guildLib';
      line = 'The court awards the rebuild to the Guild, with "clean" written as the student proposed, and filters until it is done.' + (est ? ' The court has heard the guild’s figure is high; the Guild will do it for seven hundred, or not at all.' : ' The city has ' + (levy ? 'nine hundred' : 'a thousand') + ' crowns for this in all, and the filters take two hundred. The Guild may have ' + (levy ? 'seven hundred' : 'eight hundred') + ', or the work goes elsewhere.') + (levy ? ' Paid from the treasury’s three hundred and the Harbor Levy.' : ' The library restoration waits a year to pay for it.');
    } else if (rec === 'crew') {
      ruling = levy ? 'crew' : 'crewLib';
      line = 'The court awards the work to a Lowmarket crew under Tamsin Rook, inspected by the Guild, with filters until it is done.' + (levy ? ' Paid from the treasury’s three hundred and the Harbor Levy.' : ' The library restoration waits a year to pay for it.');
    } else {
      ruling = levy ? 'asis' : 'asisLib';
      line = 'The court awards the Guild’s bid as written.' + (levy ? ' Paid from the treasury’s three hundred and the Harbor Levy.' : ' The library restoration waits a year to pay for it.');
    }
    G.set('ruling', ruling);
    if (ruling === 'filters' && rec !== 'filters') G.set('overruled');
    if (/Lib$/.test(ruling)) { G.set('libraryPostponed'); if (!qf('libraryWaits')) G.bond(-1); }
    return line;
  },
  afterSpeaker() { return qf('libraryPostponed') ? 'oren' : qf('overruled') ? 'oren' : qf('ruling') === 'asis' ? 'lisle' : qf('thirdShown') && /^crew/.test(qf('ruling') || '') ? 'hale' : 'marrow'; },
  afterLine() {
    if (qf('libraryPostponed')) return 'The library waits a year. ...I know. Water first. I just wish it hadn’t been the last of Eudora’s Academy that paid for it.';
    if (qf('overruled')) return 'She didn’t take your recommendation. ...That’s a court for you. It has to be convinced, not just argued at.';
    if (qf('ruling') === 'asis') return 'As written, then. The water will run clear. You have the Guild’s word on it.';
    if (qf('thirdShown') && /^crew/.test(qf('ruling') || '')) return 'A Lowmarket crew. Rook leading. ...Don’t look at me like that, student. I’ll say it: that was a better answer than mine.';
    return 'Ten days. Every Harbor home. Safer, not safe. I’ll hold myself to it.';
  },
  waterWord() { const r = qf('ruling'); return r === 'guild' || r === 'guildLib' ? 'The guild' : r === 'crew' || r === 'crewLib' ? 'Tamsin Rook’s Lowmarket crew' : null; },
  kept() { return G.S.crowd >= 55; },
  monthLater() {
    const r = qf('ruling'); const who = M2.waterWord();
    const sand = M2.kept() ? 'Most households change the sand every week; Lowmarket heard the case for it at the hearing and agreed to it.' : 'Fewer households than Marrow hoped bother with the weekly sand. Lowmarket never really agreed to it.';
    if (r === 'filters') return 'Every Harbor Pump household has a filter. ' + sand + ' The cistern is still fouled under the broken drain. Sabine’s count is down, but not to nothing, and nobody can say yet how much of the drop is the filters and how much is people still carrying water from Rope Street.';
    if (r === 'asis' || r === 'asisLib') return 'The Guild has the drain rebuilt and the cistern sealed in fifty-eight days. The water runs clear, as promised. In the third week two Harbor households fall sick. The Guild points to the word "clear" in its contract, and the court can’t make it mean more.';
    return who + ' has the drain rebuilt and is sealing the cistern. Filters went in within ten days. ' + sand + ' Sabine’s count of new Harbor households is the lowest since the storm. She won’t say yet how much of that is the filters, the repairs, or people still drawing from Rope Street.' + (qf('defined') ? ' The contract has her keep counting for a full month after the seal.' : '');
  },
  orenClosing() {
    let s = { kept: qf('defined') ? 'Promises in writing. Eudora would have liked that.' : 'A good crew, and the right money. I wish we had written down what "clean" means.', costly: 'The water first. The library can wait a year. ...It can, can’t it?', vague: 'Clear as promised. I hate that it was exactly as promised.', stopgap: 'Sand and hope. It’s not nothing.', overruled: '' }[M2.ending()] || '';
    if (qf('m2letter')) s += ' And Eudora’s letter, {name}. "The Temple." She meant the old logic hall, above the Archive. Its doors only open for sound conclusions.';
    else if (qhas('q_oil')) s += ' And Dunn’s book says the steward’s seal ordered that oil. Not Ione. Someone in the Archive knew more than they said.';
    else s += ' Somewhere up the hill, someone still knows what happened the night the Academy burned.';
    return s.trim();
  },
  copyLine() { return 'Recommendation: ' + (qf('rec') || '\u2014') + ' | Ruling: ' + (qf('ruling') || '\u2014'); },
  ending() {
    const r = qf('ruling');
    if (r === 'guild' || r === 'crew') return 'kept';
    if (r === 'guildLib' || r === 'crewLib') return 'costly';
    if (r === 'asis' || r === 'asisLib') return 'vague';
    return 'stopgap';
  },
  endInfo() {
    const E = { kept: ['Promises in Writing', 'The cistern is being sealed, the standard is written down, and the money came from where it was always meant to.'],
      costly: ['The Library Waits', 'The cistern is being sealed. The last of the Academy library paid for it.'],
      vague: ['Clear as Promised', 'The Guild kept its word, to the letter.'],
      stopgap: ['Sand and Hope', 'Filters for now. The cistern waits.'] }[M2.ending()].slice();
    if (M2.ending() === 'kept' && !qf('defined')) { E[0] = 'A Promise, Not in Writing'; E[1] = 'The cistern is being sealed, and the money came from where it was always meant to. Nobody wrote down what "clean" means.'; }
    const L = [];
    const rec = { guild: 'the guild’s rebuild with a written standard', crew: 'a Lowmarket crew under Tamsin Rook', filters: 'Marrow’s filters', asis: 'the guild’s bid as written', hale: 'a Lowmarket crew with no one named to lead it' }[qf('rec')] || 'nothing in particular';
    L.push('You recommended ' + rec + '.' + (qf('overruled') ? ' The court ruled otherwise.' : ' The court agreed.'));
    L.push(M2.monthLater());
    if (qf('defined')) L.push('"Clean" in the contract means Sabine’s count, not the look of the water.'); else if (qf('definedClear')) L.push('The contract says "clear."');
    if (qf('levyShown')) L.push(qf('ruling') === 'filters' ? 'The Harbor Levy is to go to the waterworks from now on, though the cistern still waits.' : 'The Harbor Levy goes to the waterworks now, as the ships were always told it did.'); else if (qhas('q_levy')) L.push('You found the Harbor Levy but never put it before the court.');
    L.push(qf('strawFixed') ? 'Nobody repeats "sand forever" any more; Marrow’s bid was heard for what it said.' : 'People still say Marrow wanted "sand forever."');
    L.push(qf('marrowPinned') ? 'Marrow’s flyer now says "safer," with the weekly sand in plain print.' : 'Marrow’s flyer still says "any water safe."');
    if (qf('thirdShown')) L.push(/^crew/.test(qf('ruling') || '') ? 'Hale and Tamsin Rook argue about everything, and work together anyway.' : 'Hale still says a Lowmarket crew could have done it. Tamsin Rook agrees with him, for once.'); else L.push('Hale tells Lowmarket the hill decided for them again.');
    if (qf('briskExposed')) L.push('Brisk’s sign now says "complexion tonic."');
    if (qf('libraryPostponed')) L.push('The Academy library restoration is postponed a year.');
    L.push(G.S.trust >= 7 ? 'People on the hill and in Lowmarket stop you to ask what you think.' : G.S.trust >= 4 ? 'The hill is still making up its mind about you.' : 'Few up the hill trust you yet.');
    L.push(qhas('q_oil') && qf('m2letter') ? 'Dunn’s order book points to the Archive Steward’s seal, and Eudora’s letter points to the Temple.' : qhas('q_oil') || qf('m2letter') ? 'You found one thread of the Academy fire up here. There was another.' : 'The Academy fire is still a mystery. The quarter was hiding more than it showed.');
    const again = [];
    if (!qhas('q_levy')) again.push('The Treasurer’s choice between the library and the water left something out. Ask who keeps the books.');
    if (!qf('thirdShown')) again.push('Hale offered two doors. Someone in the market knew a third.');
    if (!qf('strawFixed')) again.push('Lisle described Marrow’s bid. Did anyone check it against her own words?');
    if (!qf('m2letter')) again.push('Eudora marked her hiding places with owls.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: 'Mission 3, the Temple of Syllogism, comes next: the old logic hall above the Archive, where ' + (qf('m2letter') ? 'Eudora’s letter says' : 'word on the hill says') + ' the records are kept behind doors that open only for sound conclusions.' + (MODS[3] ? '' : ' It is not in this build yet. Your save keeps everything you have done.') };
  },
};
MODS[2] = M2;
