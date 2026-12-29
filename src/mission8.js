/* Lantern of Reason — Mission 8: The Last Council
   On the Academy hill, among the ruins, the council decides whether the Academy is rebuilt at all. Hale speaks against it, and his
   strongest criticism is true: Lowmarket's repairs were postponed to pay for the Academy's library, and the Archive kept its doors shut.
   Core lessons: concede the strongest legitimate criticism, with its evidence; then show what doesn't follow (a fault is a reason to
   change something, not only to end it); one master isn't all masters; what follows from an opponent's own premises.
   Every earlier mission's outcome shapes the record, the vote and the epilogue. The Last Lesson is graded by PROP (content.js). */

Object.assign(SPEAKERS, {});

/* the campaign's outcomes, read from the record of earlier missions */
const GOOD_END = { m1: ['clear', 'careful'], m2: ['kept', 'costly'], m3: ['open'], m4: ['withdrawn'], m5: ['sound'], m6: ['answered'], m7: ['health', 'library', 'start'] };
const endOf = (n) => (G.S.history && G.S.history['m' + n] && G.S.history['m' + n].ending) || null;
const goodCount = () => Object.entries(GOOD_END).filter(([k, v]) => v.includes(endOf(+k.slice(1)))).length;

Object.assign(CLUES, {
  l_log: { name: 'The waterworks log', short: 'Lowmarket’s drain repairs, postponed year after year. Even after the drain collapsed: "funds reassigned to restoration of the Academy library."',
    text: 'The Lowmarket waterworks log: the drain over the Harbor cistern leaked for years, and repairs were postponed again and again. Even after it collapsed in the storm, the entry reads: "Repair POSTPONED: funds reassigned to restoration of the Academy library."',
    bears: [['Hale’s criticism', 'true: Lowmarket’s repairs paid for the Academy’s books']] },
  l_ione: { name: 'Ione’s petition', short: 'Ione asked for the Archive to open one evening a week to Lowmarket readers. Master Sallow refused: "the Archive is for scholars."',
    text: 'Ione’s petition, filed a year before the fire: open the Archive one evening a week to Lowmarket readers. Refused by Master Sallow: "The Archive is for scholars."',
    bears: [['Hale’s criticism', 'true: the Academy kept its doors shut']] },
  l_masters: { name: 'What the masters did', short: 'What Proctor Wyn and Master Eudora did when the evidence went against what people expected.',
    get text() { return M8.wynLine() + (G.mh(6, 'eudoraPublic') ? ' Master Eudora stood up before the reopened Inquiry and said she had been wrong about the Clamor, and why.' : G.mh(6, 'eudoraRevised') ? ' Master Eudora, shown the evidence, changed her mind about the Clamor and asked that it be written under her name.' : ''); },
    get bears() { return [['"Every master is like Sallow"', (G.mh(6, 'eudoraPublic') || G.mh(6, 'eudoraRevised')) ? 'not Wyn, and not Eudora' : 'not Wyn']]; } },
  l_plan: { name: 'Eudora and Wyn’s plan', short: 'A rebuilt Academy with a Lowmarket door: open lectures, the Archive open to all readers, monthly accounts, a Lowmarket seat on its council.',
    text: 'Eudora and Proctor Wyn’s plan for a rebuilt Academy: lectures open to anyone, the Archive open to all readers every evening, accounts posted monthly, and a seat for Lowmarket on the Academy’s council. And the Academy pays nothing out of Lowmarket’s waterworks money, ever again.',
    bears: [['"The Academy as it was, or no Academy"', 'a third option, written down']] },
  l_record: { name: 'Lowmarket’s own record', short: 'What checking things carefully has done for Lowmarket this year, by Sabine’s count.',
    get text() { return M8.recordText(); },
    bears: [['"Learning never did anything for Lowmarket"', 'this year, it did']] },
  l_cost: { name: 'The rebuilding accounts', short: 'Rebuilding the Academy: 3,000 crowns over five years, from the Common Purse and the hill’s donors.',
    text: 'Auditor Quist’s accounts: rebuilding the Academy would cost 3,000 crowns over five years, half from the Common Purse and half from donors on the hill. The plan would be published, and checked monthly.',
    bears: [['What rebuilding costs Lowmarket', 'a share of the purse for five years']] },
});
const L_ORDER = ['l_log', 'l_ione', 'l_masters', 'l_plan', 'l_record', 'l_cost'];

Object.assign(NOTES, {
  hasty: { kind: 'Pattern', title: 'One isn’t all', latin: 'hasty generalization',
    body: 'One master shutting the Archive doesn’t make every master a door-shutter. A conclusion about a whole group needs more than its worst example, especially when you know of counterexamples.' },
  remedy: { kind: 'Move', title: 'A fault is a reason to change, not only to end',
    body: 'Showing that something has failed people is a strong reason to change it. Whether to end it instead is a further question, and "as it was, or not at all" usually leaves out the options in between.' },
});
notesFrom(8, 'hasty', 'remedy');

const lh = (id) => G.has(id), lf = (k) => G.f(k);

Object.assign(NODES, {
  'm8.intro.1': { sp: 'oren', t: () => 'The Academy hill. I used to run up these steps late for lectures. ...Everyone’s here. Hale, ' + (G.mh(6, 'foundEudora') ? 'Eudora, ' : 'Proctor Wyn, ') + 'Sabine, half of Lowmarket, half the hill.', next: 'm8.intro.2' },
  'm8.intro.2': { sp: 'oren', t: 'Arbiter Tessaly presides; the council votes at sunset. Hale’s by the old gate. He asked for you by name. I still don’t know whether that’s good.', fx: () => G.set('introDone'), end: true },

  'm8.tess.1': { sp: 'tessaly', t: 'The Last Council. One question: is the Academy rebuilt, and if so, how? Councilor Hale speaks against. I’ll call on you after him. Speak for the truth, student, whoever it helps.', fx: () => G.set('metTess8'), next: 'm8.tess.hub' },
  'm8.tess.hub': { sp: 'tessaly', t: 'The council sits at sunset.',
    ch: [
      { id: 'ready', t: 'I’m ready. Call the council.', go: 'm8.tess.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm8.tess.confirm': { sp: 'narr', t: 'Once the council sits, it sits until it votes. Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Call the council.', go: 'm8.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  'm8.hale.1': { sp: 'hale', t: () => 'Student. ' + (G.mh(7, 'steelman') ? 'You put my case at the Common House better than I did. ' : '') + (G.mh(1, 'halePromised') ? 'You held me to a promise once, in Lowmarket square, and you were right to. ' : '') + 'I’ll say it plainly tonight: this Academy took from Lowmarket for twenty years and gave nothing back. Don’t rebuild it.',
    fx: () => G.set('metHale8'),
    ch: [
      { id: 'why', t: 'What did it take?', go: 'm8.hale.w' },
      { id: 'leave', t: 'I’ll hear you at sunset.', go: null },
    ] },
  'm8.hale.w': { sp: 'hale', t: 'Our drain money, for their books. Our children, kept out of their Archive. I was a porter’s son. I carried oil up that hill for twenty years and never once got through the gate to read.', end: true },

  'm8.oren.log': { sp: 'oren', t: () => 'Here. The waterworks log' + ((G.S.history.m1 && (G.S.history.m1.clues || []).includes('log')) ? ', from our first week in Lowmarket.' : ' from Lowmarket; Sabine kept it after the sickness.') + ' The drain collapsed, and the entry still says "Repair POSTPONED: funds reassigned to restoration of the Academy library." He’ll read it out tonight. ...He’d be right to.', fx: () => G.clue('l_log'), end: true },
  'm8.ione.1': { sp: 'ione', t: 'My old petition. One evening a week for Lowmarket readers. Master Sallow wrote "the Archive is for scholars" across the bottom. Hale has a copy. I gave it to him.', fx: () => G.clue('l_ione'), end: true },
  'm8.eudora.1': { sp: 'eudora', t: '{name}. Wyn and I have written a plan: an Academy with a Lowmarket door. Lectures open to anyone. The Archive open every evening. Accounts on the gate every month. A Lowmarket seat on its council. Read it, and tell me where it’s weak.', fx: () => { G.set('metEudora8'); G.clue('l_plan'); G.clue('l_masters'); }, next: 'm8.eudora.hub' },
  'm8.eudora.hub': { sp: 'eudora', t: 'And one more thing. Write Hale’s argument on my board, step by step. Let’s see what his own premises give him.',
    ch: [
      { id: 'board', if: () => !lf('lessonDone'), t: 'Show me the board.', go: 'm8.eudora.b' },
      { id: 'leave', t: 'Later, Master.', go: null },
    ] },
  'm8.eudora.b': { sp: () => G.mh(6, 'foundEudora') ? 'eudora' : 'wyn', t: 'His premises, in his own words. Take them as true. What follows?', fx: () => G.openLogic('lesson'), end: true },
  'm8.wyn.p1': { sp: 'wyn', t: 'Eudora sent this from wherever she is, and I put my name to it: an Academy with a Lowmarket door. Lectures open to anyone, the Archive open every evening, accounts on the gate every month, a Lowmarket seat on its council. She asked me to give you something else, too: Hale’s argument, written out step by step.', fx: () => { G.set('metEudora8'); G.clue('l_plan'); G.clue('l_masters'); }, next: 'm8.wyn.hub' },
  'm8.wyn.hub': { sp: 'wyn', t: 'Her board, in my hands. Shall we?',
    ch: [
      { id: 'board', if: () => !lf('lessonDone'), t: 'Show me the board.', go: 'm8.eudora.b' },
      { id: 'leave', t: 'Later, Proctor.', go: null },
    ] },
  'm8.wyn.1': { sp: 'wyn', t: 'Eudora and I wrote the plan together. And whatever the council decides tonight, I’ll hold it to the same two questions I hold everything to: do the steps hold, and are the facts true?', fx: () => { G.clue('l_plan'); G.clue('l_masters'); }, end: true },
  'm8.sabine.1': { sp: 'sabine', t: () => 'My ledger has a new page. What checking things carefully has done for Lowmarket this year. ' + M8.recordText(), fx: () => G.clue('l_record'), end: true },
  'm8.quist.1': { sp: 'quist', t: 'Three thousand crowns over five years, half from the Common Purse and half from donors on the hill. Published, and checked monthly, if the council has any sense.', fx: () => G.clue('l_cost'), end: true },
  'm8.sallow.1': { sp: 'sallow', t: 'They want to give Lowmarket a seat on the Academy’s council. Fishwives judging scholarship. Mark my words.', end: true },
  'm8.ruin': { sp: 'narr', t: 'The Academy’s great hall, open to the sky. Somebody has swept the floor where the lecture benches stood.', end: true },
  'm8.exit': { sp: 'oren', t: 'Not before the vote.', end: true },

  /* ===== The Last Council ===== */
  'm8.c.0': { ckpt: true, sp: 'narr', crowd: true, t: 'Sunset on the Academy hill. The council on benches among the ruins, Arbiter Tessaly at a table where the lectern stood. Behind them, everyone: Lowmarket and the hill, guild and Vessari, the Docks and the Archive.', next: 'm8.c.1' },
  'm8.c.1': { sp: 'tessaly', crowd: true, t: 'The Last Council will decide whether the Academy is rebuilt, and how. Councilor Hale.', next: 'm8.c.2' },
  'm8.c.2': { key: true, sp: 'hale', crowd: true, t: () => 'Year after year the council put off Lowmarket’s repairs, and the last time, the waterworks log says it in black and white: the money went to the Academy’s library. And the Academy kept its doors shut to us: when an archivist asked to open them one evening a week, a master said no.' + (G.mh(6, 'finding') === 'clamor' ? ' And when it burned, its Inquiry blamed my people.' : ''),
    ch: [
      { id: 'concedeEv', if: () => lh('l_log') && lh('l_ione'), t: 'That’s true, and I can show it. The waterworks log moved Lowmarket’s repair money to the library. Ione’s petition was refused: "the Archive is for scholars."', go: 'm8.c.2h',
        fx: () => { G.set('conceded', 'evidence'); G.crowd(8); G.trust(1); G.note('concede', 'At the Last Council you granted Hale’s strongest criticism and showed its evidence yourself: the waterworks log and Ione’s refused petition.'); },
        why: { tone: 'good', t: 'You granted his strongest point and brought its evidence yourself. That’s what earns you a hearing on the points you won’t grant.' } },
      { id: 'concede', t: 'That’s true. The Academy failed Lowmarket.', go: 'm8.c.2h',
        fx: () => { G.set('conceded', 'plain'); G.crowd(5); G.note('concede', 'At the Last Council you granted Hale’s criticism: the Academy failed Lowmarket.'); },
        why: { tone: 'ok', t: 'Right to grant it. Bringing the evidence yourself would have shown you’d checked, not just conceded.' } },
      { id: 'deny', t: 'The Academy served the whole city: its scholars trained the healers, drew the harbor charts and kept the records Lowmarket relies on.', go: 'm8.c.3', fx: () => { G.crowd(-6); G.trust(-2); },
        why: { tone: 'bad', t: 'Some of that may be true, but it doesn’t answer what he said: the repair money and the shut doors are on record. Denying what’s documented costs you every point that comes after.' } },
      { id: 'whatabout', t: 'Lowmarket never asked the Academy for anything, and nobody from Lowmarket came to a single open lecture. Doors go both ways.', go: 'm8.c.3', fx: () => { G.crowd(-4); G.trust(-1); },
        why: () => ({ tone: 'bad', t: 'Ione asked on Lowmarket’s behalf, and was refused' + (G.mh(1, 'rebuild') === 'academy' ? '; the only lecture room open to all is the one Lowmarket’s own rebuilding money paid for' : ', and there were no open lectures to come to') + '. It changes the subject from what the Academy did.' }) },
    ] },
  'm8.c.2h': { sp: 'hale', crowd: true, t: () => lf('conceded') === 'evidence' ? '...You brought the evidence for my case yourself.' : 'Well. That’s more than the hill usually gives us.', next: 'm8.c.3' },

  'm8.c.3': { sp: 'hale', crowd: true, t: 'You’ll rebuild it as it was, or not at all, and as it was, it shut us out. So the Academy should never be rebuilt. Give the money, and the hill, to Lowmarket.',
    lantern: { words: ['never be rebuilt'], note: 'The Academy failed Lowmarket. Does it follow that it must end, rather than change?' },
    ch: [
      { id: 'show', present: true },
      { id: 'follow', lan: true, t: 'That doesn’t follow. That it failed Lowmarket is a reason to change it. Whether to end it is a further question.', go: 'm8.c.4', fx: () => { G.crowd(3); G.note('remedy', 'At the Last Council, Hale: the Academy failed Lowmarket, so it should never be rebuilt. ' + (lf('conceded') ? 'You granted the first and showed the second didn’t follow.' : 'You showed that the second doesn’t follow from the first.')); },
        why: { tone: 'ok', t: 'The right distinction. A written plan for a different Academy would make it concrete.' } },
      { id: 'agree', t: 'Then I suppose it shouldn’t be rebuilt.', go: 'm8.c.4',
        why: () => ({ tone: 'bad', t: (lf('conceded') ? 'You granted the criticism, which was right, and then the conclusion along with it.' : 'First you wouldn’t grant the criticism, which was right; now you grant the conclusion, which it doesn’t support.') + ' "It failed us" doesn’t settle "end it" over "change it."' }) },
    ] },
  'm8.c.3p': { sp: 'you', crowd: true, t: 'Eudora and Proctor Wyn have written a plan: lectures open to anyone, the Archive open every evening, accounts on the gate every month, a Lowmarket seat on the Academy’s council, and not one crown from Lowmarket’s waterworks money, ever again. It isn’t "the Academy as it was, or no Academy." There’s a third door.', next: 'm8.c.3r' },
  'm8.c.3r': { sp: 'tessaly', crowd: true, t: 'Noted. The council has more than two choices.', fx: () => G.set('dilemmaShown'), next: 'm8.c.4' },

  'm8.c.4': { sp: 'hale', crowd: true, t: 'A plan written by masters. Every master on this hill thinks like Sallow. They’ll smile, and shut the doors again.',
    ch: [
      /* v0.8.8: test Hale's argument in the Cistern, as in Mission 1. "It leaks" -> oneT (the old 'one' choice's effects, explained
         as found), a first "sealed" -> sallowtoo. */
      { id: 'test', toy: { label: 'Test Hale’s argument', title: 'Hale’s argument', who: 'You', map: { leaky: 'oneT', sealed: 'sallowtoo' }, react: { leaky: 'm8.c.4tL', sealed: 'm8.c.4tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: '"Another" is any other master on the hill. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'One master isn’t every master. What Sallow would do tells you about Sallow.',
          vessels: [{ premises: ['Sallow is a master.', 'Sallow would shut the doors.'], conclusion: 'So every master would shut them.', terms: ['master', 'shut'], badges: { master: 'master', shut: 'would shut the doors' },
            f: { p: [{ is: ['Sallow', 'master'] }, { is: ['Sallow', 'shut'] }], c: { all: ['master', 'shut'] } },
            tray: [
              { id: 'all', t: 'Every master like Sallow', people: { Sallow: ['master', 'shut'], Another: ['master', 'shut'] }, why: 'Holds: Sallow is a master who would shut the doors, and so would the other. Every premise and the conclusion are true here.' },
              { id: 'other', t: 'A master who would open them', people: { Sallow: ['master', 'shut'], Another: ['master'] }, why: 'Leaks: Sallow is a master who would shut the doors, so both premises are true. But another master would keep them open, so the conclusion is false. Invalid.' },
              { id: 'open', t: 'Sallow keeps them open', people: { Sallow: ['master'], Another: ['master'] }, why: 'Won’t pour: premise 2 is false here. Sallow would keep the doors open, so this can’t test the argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'one', t: 'One master isn’t every master.', go: 'm8.c.5', fx: () => { G.crowd(2); G.note('hasty', 'At the Last Council, Hale: every master thinks like Sallow. One master isn’t all of them.'); },
        why: { tone: 'ok', t: 'The right objection. Naming the masters who did otherwise would make it stick.' } },
      { id: 'sallowtoo', t: 'Sallow’s an old fool. Nobody listens to him.', go: 'm8.c.5', fx: () => { G.crowd(4); G.trust(-1); },
        why: { tone: 'bad', t: 'People did listen to him: he named Ione at the first Inquiry. Mocking him doesn’t answer Hale’s point about the others.' } },
      { id: 'oneT', if: () => false, t: 'One master isn’t every master.', go: 'm8.c.5', fx: () => { G.crowd(2); G.note('hasty', 'At the Last Council, Hale: every master thinks like Sallow. One master isn’t all of them.'); },
        why: { tone: 'good', t: 'You found the leak: what one master would do doesn’t show what every master would. Naming the masters who did otherwise would make it stick.' } },
    ] },
  'm8.c.4tL': { sp: 'hale', crowd: true, t: '...Then name me one who didn’t.', next: 'm8.c.5' },
  'm8.c.4tS': { sp: 'hale', crowd: true, t: 'Every master on this hill thinks like Sallow. You’ll see.', next: 'm8.c.5' },
  'm8.c.4m': { sp: 'you', crowd: true, t: () => M8.wynLine() + (G.mh(6, 'eudoraPublic') ? ' And Master Eudora stood up in front of all of you and said she’d been wrong about the Clamor.' : G.mh(6, 'eudoraRevised') ? ' And Master Eudora changed her mind about the Clamor when she was shown the evidence.' : '') + ' Sallow is one master. He isn’t all of them.', next: 'm8.c.4r' },
  'm8.c.4r': { sp: () => G.mh(6, 'eudoraPublic') ? 'hale' : 'tessaly', crowd: true, t: () => G.mh(6, 'eudoraPublic') ? '...I was there when she said it. I’ll grant you that.' : 'Noted.', fx: () => G.set('hastyShown'), next: 'm8.c.5' },

  'm8.c.5': { sp: 'hale', crowd: true, t: 'Learning is a luxury for the hill. It never did anything for Lowmarket.',
    ch: [
      { id: 'show', present: true },
      { id: 'thisyear', t: 'This year it did. Ask Sabine.', go: 'm8.c.6', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'Right, and the record would make it plain to everyone.' } },
      { id: 'grant', t: 'Maybe it is a luxury.', go: 'm8.c.6', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Lowmarket’s own record this year says otherwise: counting, sorting, testing fairly. That isn’t a luxury.' } },
    ] },
  'm8.c.5s': { sp: 'you', crowd: true, t: () => 'Sabine’s record. ' + M8.recordText() + ' That’s what careful reasoning did for Lowmarket this year. It shouldn’t live only on the hill.', next: 'm8.c.5r' },
  'm8.c.5r': { sp: 'sabine', crowd: true, t: 'It’s all in my ledger. Every word.', fx: () => G.set('recordShown'), next: 'm8.c.6' },

  'm8.c.6': { key: true, sp: 'tessaly', crowd: true, t: 'The council has heard Councilor Hale. What do you recommend, student?',
    ch: [
      { id: 'reform', t: 'Rebuild it with a Lowmarket door: open lectures, an open Archive, monthly accounts, a Lowmarket seat, and no waterworks money. It costs the Common Purse three hundred a year for five years.', go: 'm8.c.vote',
        fx: () => { G.set('concl', 'reform'); G.crowd(8); G.trust(1); G.note('remedy', 'Your recommendation at the Last Council: rebuild the Academy with a Lowmarket door, on terms that answer what Hale got right.'); },
        why: { tone: 'good', t: 'It answers every part of Hale’s criticism that was true, and rejects only the part that didn’t follow.' } },
      { id: 'never', t: 'The Academy took Lowmarket’s repair money and kept its doors shut. Don’t rebuild it. Give the hill to Lowmarket’s market, and let Ione keep a reading room.', go: 'm8.c.vote', fx: () => { G.set('concl', 'never'); G.crowd(4); },
        why: { tone: 'ok', t: 'A choice you may make. But there’s a written plan to change it. Ending it gives up what it could be for Lowmarket.' } },
      { id: 'asis', t: 'The Academy was this city’s pride for two hundred years, and its faults were a few people’s faults. Rebuild it as it was, and trust its masters to do better.', go: 'm8.c.vote', fx: () => { G.set('concl', 'asis'); G.crowd(-6); G.trust(-2); },
        why: () => ({ tone: 'bad', t: lf('conceded') ? 'You granted that it failed Lowmarket, then asked for it back unchanged.' : 'The record shows it failed Lowmarket, and you asked for it back unchanged.' }) },
      { id: 'delay', t: 'Feelings are too raw on both sides tonight. Wait a year, until tempers cool, and decide then with clearer heads and better numbers.', go: 'm8.c.vote', fx: () => G.set('concl', 'delay'),
        why: { tone: 'bad', t: 'Waiting isn’t neutral: the donors on the hill can rebuild without the council. And nothing a year would add is missing tonight: the criticism, the plan and the costs are all on the table.' } },
    ] },
  'm8.c.vote': { sp: 'tessaly', crowd: true, t: () => M8.rule(), next: 'm8.c.after' },
  'm8.c.after': { sp: () => M8.haleJoins() ? 'hale' : 'oren', crowd: true, t: () => M8.afterLine(), next: 'm8.epi' },
  'm8.epi': { ckpt: true, sp: 'narr', t: 'A year later.', next: 'm8.epi.1' },
  'm8.epi.1': { sp: 'narr', t: () => M8.yearLater(), next: 'm8.epi.2' },
  'm8.epi.2': { sp: 'narr', t: () => M8.cityLater(), next: 'm8.epi.oren' },
  'm8.epi.oren': { sp: 'oren', t: () => M8.orenClosing(), next: 'm8.epi.eudora' },
  'm8.epi.eudora': { sp: () => G.mh(6, 'foundEudora') ? 'eudora' : 'wyn', t: () => G.mh(6, 'foundEudora') ? 'You were my last student, {name}, the night the Archive burned. You’re nobody’s student now. Lift the lantern for someone else.' : 'Eudora will be proud of you, wherever she is. Lift the lantern for someone else now.', next: 'm8.epi.end' },
  'm8.epi.end': { sp: 'narr', t: 'End of Mission 8: The Last Council. End of Lantern of Reason.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm8.c.3': {
    pool: L_ORDER, then: 'm8.c.4',
    claim: 'Councilor Hale: the Academy failed Lowmarket; so it should never be rebuilt.',
    retort: { sp: 'hale', t: 'That doesn’t answer whether it should exist at all.' },
    ok: {
      l_plan: { tier: 'strong', go: 'm8.c.3p', fx: () => { G.crowd(8); G.trust(1); G.note('dilemma', 'At the Last Council, Hale offered two choices: the Academy as it was, or none. Eudora and Wyn’s written plan was a third.'); G.note('remedy', 'Hale: the Academy failed Lowmarket, so it should never be rebuilt. A written plan to change it showed that ending it wasn’t the only remedy.'); },
        why: { tone: 'good', t: 'You didn’t argue that the Academy was good. You showed a third option, in writing, that answers what he got right.' } },
      l_cost: { tier: 'partial', fx: () => G.crowd(3), say: 'Rebuilding would be published and checked monthly, half paid by the hill’s donors.',
        reply: { sp: 'hale', t: 'Checked accounts for an Academy that still shuts its doors.' },
        why: { tone: 'ok', t: 'Accounts answer part of it. What the Academy would do differently answers the rest.' } },
    },
    miss: {
      get l_log() { return { t: 'The waterworks log supports Hale’s criticism' + (lf('conceded') ? ', which you’ve granted' : '') + '. It doesn’t touch whether the Academy should end.', crowd: 0 }; },
      l_ione: { t: 'Ione’s petition supports Hale’s criticism. It doesn’t touch whether the Academy should end.', crowd: 0 },
      l_masters: { t: 'What the masters did answers a different claim.' },
      l_record: { t: 'Sabine’s record answers a different claim.' },
    },
  },
  'm8.c.4': {
    pool: L_ORDER, then: 'm8.c.5',
    claim: 'Councilor Hale: every master on the hill thinks like Sallow.',
    retort: { sp: 'hale', t: 'That says nothing about the masters.' },
    ok: {
      l_masters: { tier: 'strong', go: 'm8.c.4m', fx: () => { G.crowd(8); G.trust(1); G.note('hasty', 'Hale: every master thinks like Sallow. ' + ((G.mh(6, 'eudoraPublic') || G.mh(6, 'eudoraRevised')) ? 'Proctor Wyn and Master Eudora were counterexamples.' : 'Proctor Wyn was a counterexample.')); },
        why: { tone: 'good', t: 'A counterexample on the record. That’s how a claim about "every master" falls: one is enough.' } },
      l_plan: { tier: 'partial', fx: () => G.crowd(3), say: 'Two masters wrote a plan to open the doors.',
        reply: { sp: 'hale', t: 'Writing a plan costs nothing.' },
        why: { tone: 'ok', t: 'It suggests not every master thinks like Sallow; Hale doubts plans. What masters have actually done would answer him better.' } },
    },
    miss: {
      l_log: { t: 'The waterworks log is about money, not about the masters.' },
      l_ione: { t: 'Ione’s petition shows what Sallow did, which supports Hale here.' },
      l_record: { t: 'Sabine’s record is about Lowmarket, not the masters.' },
      l_cost: { t: 'The accounts don’t touch what the masters are like.' },
    },
  },
  'm8.c.5': {
    pool: L_ORDER, then: 'm8.c.6',
    claim: 'Councilor Hale: learning is a luxury for the hill; it never did anything for Lowmarket.',
    retort: { sp: 'hale', t: 'And what did that do for Lowmarket?' },
    ok: {
      l_record: { tier: 'strong', go: 'm8.c.5s', fx: () => { G.crowd(8); G.trust(1); },
        why: { tone: 'good', t: 'Lowmarket’s own record, kept by one of its own. Hard to call that the hill’s luxury.' } },
      l_plan: { tier: 'partial', fx: () => G.crowd(3), say: 'With open lectures, it wouldn’t be the hill’s alone.',
        reply: { sp: 'hale', t: 'Wouldn’t be. Hasn’t been.' },
        why: { tone: 'ok', t: 'True of the future, and Hale is talking about the past. What reasoning did for Lowmarket this year would answer him directly.' } },
    },
    miss: {
      l_log: { t: 'The waterworks log shows what the Academy took, which supports Hale here.' },
      l_ione: { t: 'Ione’s petition supports Hale here.' },
      l_masters: { t: 'What the masters did doesn’t show what learning did for Lowmarket.' },
      l_cost: { t: 'The accounts don’t show what learning did for anyone.' },
    },
  },
});
synthPresent();

const M8_LOGIC = {
  lesson: { type: 'follows', sys: 'prop', title: 'The Last Lesson', terms: ['S', 'H', 'N'],
    intro: 'Councilor Hale’s premises, as he’d put them. Take both as true. Choose every conclusion that must follow. Leave the rest.',
    premises: [{ t: 'If the Academy keeps its doors shut, it serves only the hill.', f: { if: [{ v: 'S' }, { v: 'H' }] } }, { t: 'If it serves only the hill, it shouldn’t be rebuilt with Lowmarket’s money.', f: { if: [{ v: 'H' }, { v: 'N' }] } }],
    statements: [
      { id: 'a', t: 'If the Academy keeps its doors shut, it shouldn’t be rebuilt with Lowmarket’s money.', f: { if: [{ v: 'S' }, { v: 'N' }] }, why: 'Follows: chain the two "if"s together.' },
      { id: 'b', t: 'The Academy shouldn’t be rebuilt with Lowmarket’s money.', f: { v: 'N' }, why: 'Doesn’t follow: that depends on whether it keeps its doors shut, and the premises don’t say it will.' },
      { id: 'c', t: 'If rebuilding it with Lowmarket’s money is right, then it doesn’t keep its doors shut.', f: { if: [{ not: { v: 'N' } }, { not: { v: 'S' } }] }, why: 'Follows: run the chain backwards. If the end of the chain is false, its start must be false too.' },
      { id: 'd', t: 'If its doors open, it should be rebuilt with Lowmarket’s money.', f: { if: [{ not: { v: 'S' } }, { not: { v: 'N' } }] }, why: 'Doesn’t follow: that’s denying the antecedent. Open doors take away one reason against it, not every reason.' },
    ],
    get opened() { return (G.mh(6, 'foundEudora') ? 'Eudora' : 'Proctor Wyn') + ' looks at the board a long time. "His own premises don’t say: never rebuild. They say: not with Lowmarket’s money, if it stays shut. Tell him that, gently."'; }, goLabel: 'Back to the hill',
    done() { lgDone('lesson'); G.set('lessonDone'); G.note('forms', 'The Last Lesson: from Hale’s own premises, "if shut, then not with Lowmarket’s money" follows. "Never rebuild" doesn’t.'); } },
};

const M8 = {
  n: 8, prefix: 'm8.', map: 'hill', start: { x: 15, y: 19, dir: 'u' }, daylight: true, purse: false,
  introLast: 'Climb the Academy hill',
  get intro() {
    const f7 = G.mh(7, 'finding');
    return [
      'Spring. ' + (f7 === 'health' || f7 === 'start' ? 'Lowmarket’s drains are sealed and the granary is dry.' : f7 === 'library' ? 'The copyists are at work, and one of Lowmarket’s drains was sealed only after it failed.' : f7 === 'deadlock' ? 'The Common Purse was settled behind closed doors, and Lowmarket remembers it.' : G.mh(7, 'concl') === 'even' ? 'The Common Purse was split four ways, and one of Lowmarket’s drains cracked in the frost.' : 'The Common Purse is spent, and next year’s is already owed.'),
      'The council has called a Last Council, on the Academy hill itself, to decide whether the Academy is rebuilt at all.',
      'Councilor Hale will speak against it. He has asked that you speak too.',
    ];
  },
  court: { pos: [15, 14], oren: [14, 14], label: 'The Last Council, at sunset', meter: 'The hill with you', lights: [[9, 11], [21, 11], [9, 16], [21, 16], [15, 10]] },
  crowdSpots: [[9, 17], [10, 17], [11, 18], [12, 17], [18, 17], [19, 18], [20, 17], [21, 17], [16, 18], [14, 18], [13, 16], [17, 16]],
  courtPos: { tess8: [15, 10], hale8: [12, 11], eudora8: [18, 11], wyn8: [19, 12], sabine8: [11, 13], ione8: [20, 13], quist8: [17, 10], sallow8: [22, 12] },
  phaseToasts: ['', 'The afternoon is wearing on. The council votes at sunset.', 'The sun is low over the ruins. Benches are being carried up the hill.'],
  playtestQ: 'In your own words: what did you grant Hale, and what didn’t follow from it?',
  clueOrder: L_ORDER,
  logic: M8_LOGIC,
  workbench: {},
  looks: {},
  buildMaps({ grid, fill, MAPS }) {
    const W = 30, H = 22, g = grid(W, H, 1);
    fill(g, 0, 0, 29, 0, 4); fill(g, 0, 0, 0, 21, 4); fill(g, 29, 0, 29, 21, 4); fill(g, 0, 21, 29, 21, 4); g[21][15] = 0;
    fill(g, 9, 9, 21, 17, 7); fill(g, 14, 18, 16, 20, 0);
    const B = [{ x: 8, y: 1, w: 14, h: 6, kind: 'ruin' }];
    MAPS.hill = { id: 'hill', name: 'The Academy hill', W, H, g, B, dark: false };
  },
  ents: [
    { id: 'tess8', map: 'hill', x: 15, y: 10, kind: 'npc', name: 'Arbiter Tessaly', look: 'tessaly', act: () => lf('metTess8') ? 'm8.tess.hub' : 'm8.tess.1' },
    { id: 'hale8', map: 'hill', x: 5, y: 15, kind: 'npc', name: 'Councilor Hale', look: 'hale', act: () => 'm8.hale.1' },
    { id: 'eudora8', map: 'hill', x: 23, y: 9, kind: 'npc', name: 'Master Eudora', look: 'eudora', exists: () => !!G.mh(6, 'foundEudora'), act: () => lf('metEudora8') ? 'm8.eudora.hub' : 'm8.eudora.1' },
    { id: 'wyn8', map: 'hill', x: 24, y: 11, kind: 'npc', name: 'Proctor Wyn', look: 'wyn', act: () => G.mh(6, 'foundEudora') ? 'm8.wyn.1' : (lf('metEudora8') ? 'm8.wyn.hub' : 'm8.wyn.p1') },
    { id: 'sabine8', map: 'hill', x: 7, y: 12, kind: 'npc', name: 'Sabine', look: 'sabine', act: () => 'm8.sabine.1' },
    { id: 'ione8', map: 'hill', x: 21, y: 15, kind: 'npc', name: 'Ione', look: 'ione', act: () => 'm8.ione.1' },
    { id: 'quist8', map: 'hill', x: 18, y: 8, kind: 'npc', name: 'Auditor Quist', look: 'quist', act: () => 'm8.quist.1' },
    { id: 'sallow8', map: 'hill', x: 25, y: 14, kind: 'npc', name: 'Master Sallow', look: 'sallow', act: () => 'm8.sallow.1' },
    { id: 'hruin', map: 'hill', x: 15, y: 7, kind: 'exit', name: 'The great hall', solid: false, act: () => 'm8.ruin' },
    { id: 'hpath', map: 'hill', x: 15, y: 21, kind: 'exit', name: 'The path down', solid: false, act: () => 'm8.exit' },
  ],
  placeOf(id) {
    const P = [['m8.tess', 'Arbiter Tessaly'], ['m8.hale', 'Councilor Hale'], ['m8.eudora', 'Master Eudora'], ['m8.lg', 'The Last Lesson'], ['m8.c', 'The Last Council'], ['m8.epi', 'A year later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Academy hill';
  },
  startTrust() { const h = G.S.history; const t = h.m7 && h.m7.trust != null ? h.m7.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 30 + goodCount() * 2 + (G.mh(7, 'steelman') ? 3 : 0) + (G.mh(6, 'eudoraPublic') ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return (G.S.clueOrder.length + (lf('lessonDone') ? 1 : 0)) / 7; },
  zone() { return null; },
  trigger() {
    if (lf('metTess8') && !lh('l_log')) return 'm8.oren.log';
    return null;
  },
  hint() {
    if (!lf('metTess8')) return pointTo('tess8', 'Arbiter Tessaly is presiding. Find out how the council will run.');
    if (!lf('metHale8')) return pointTo('hale8', 'Hale is by the old gate. He asked for you. Hear him first.');
    if (!lh('l_ione')) return pointTo('ione8', 'Ione gave Hale something. Ask her what.');
    if (!lh('l_plan')) return pointTo(G.mh(6, 'foundEudora') ? 'eudora8' : 'wyn8', G.mh(6, 'foundEudora') ? 'Eudora and Proctor Wyn have written a plan. Read it.' : 'Proctor Wyn has written a plan with Eudora. Read it.');
    if (!lf('lessonDone')) return pointTo(G.mh(6, 'foundEudora') ? 'eudora8' : 'wyn8', 'Eudora’s board is ready for Hale’s argument. Write it out step by step.');
    if (!lh('l_record')) return pointTo('sabine8', 'Sabine has a new page in her ledger.');
    if (!lh('l_cost')) return pointTo('quist8', 'Auditor Quist has the rebuilding accounts.');
    return pointTo('tess8', 'I think we’re ready. Tell Arbiter Tessaly when you want the council to sit.');
  },
  tasks() {
    return [
      [lf('metTess8'), 'Find out how the council will run.'],
      [lf('metHale8'), 'Hear Councilor Hale.'],
      [lh('l_log') && lh('l_ione'), 'Check Hale’s criticism for yourself.'],
      [lf('lessonDone'), 'See what follows from Hale’s own premises.'],
      [G.S.done, 'The Last Council (tell Arbiter Tessaly when you’re ready).'],
    ];
  },
  pages() { return []; },
  wynLine() {
    const f3 = G.mh(3, 'finding'), f6 = G.mh(6, 'finding');
    if (f6 === 'clamor') return 'Proctor Wyn has said in public that her second Inquiry’s finding against the Clamor went further than its evidence.';
    if (f3 === 'blamed') return 'Proctor Wyn reopened the Inquiry when new evidence came in, against her own first finding, and this time found against nobody without evidence.';
    return 'Proctor Wyn chaired both Inquiries into the fire and refused, twice, to find against anyone without evidence.';
  },
  recordText() {
    const L = [];
    const e1 = endOf(1), e5 = endOf(5), e7 = endOf(7);
    const water = ((G.S.history.m1 || {}).clues || []).includes('water');
    if (water && (e1 === 'clear' || e1 === 'careful')) L.push('The sickness was traced to the Harbor Pump by sorting her ledger by water and counting rates, not rumors' + (e1 === 'clear' ? ', and the pump was closed.' : '.'));
    else if (water) L.push('Her ledger showed the sickness followed the Harbor Pump’s water' + (e1 === 'divided' ? ', even when the square wouldn’t listen.' : '.'));
    else L.push('Her ledger counted every sick household in Lowmarket, door by door' + (e1 === 'divided' ? ', even when the square wouldn’t listen.' : '.'));
    if (e5 === 'sound' || e5 === 'patched') { const sm = G.mh(5, 'sampleShown'), te = G.mh(5, 'testShown'); if (sm || te) L.push((sm ? 'A fair sample of twenty sacks found the spoiled grain at the back of the granary' : '') + (sm && te ? ', and ' : '') + (te ? (sm ? 'a small fair test found drying didn’t rescue it' : 'A small fair test found drying didn’t rescue the damp grain') : '') + '.'); }
    if (G.mh(2, 'levyShown')) L.push('The Harbor Levy was found and sent back to the waterworks.');
    if (e7 === 'health' || e7 === 'start') L.push('Both failing drains were found by an honest survey and sealed before they failed.');
    return L.join(' ');
  },
  haleJoins() { return !!lf('conceded') && (G.mh(7, 'steelman') || G.S.crowd >= 60) && lf('concl') !== 'asis'; },
  verdict() {
    const c = lf('concl'), joins = M8.haleJoins(), crowd = G.S.crowd;
    if (c === 'reform') return joins || crowd >= 55 ? { finding: 'open', line: 'The council votes to rebuild the Academy with a Lowmarket door' + (joins ? ', and Councilor Hale votes with it' : '') + '. Not one crown from Lowmarket’s waterworks money.' } : { finding: 'split', line: 'The council splits. The vote fails, and the hill’s donors announce they will rebuild the Academy themselves.' };
    if (c === 'never') return crowd >= 50 ? { finding: 'none', line: 'The council votes not to rebuild the Academy. The hill goes to Lowmarket’s market; Ione keeps the Archive as a public reading room.' } : { finding: 'split', line: 'The council splits. The vote fails, and the hill’s donors announce they will rebuild the Academy themselves.' };
    if (c === 'asis') return { finding: 'old', line: 'The council votes to rebuild the Academy as it was. Half of Lowmarket walks down the hill before the vote is counted.' };
    return { finding: 'split', line: 'The council defers. The hill’s donors announce they will rebuild the Academy themselves, as it was.' };
  },
  rule() { const v = M8.verdict(); G.set('finding', v.finding); return v.line; },
  afterLine() {
    const f = lf('finding');
    if (M8.haleJoins() && f === 'open') return 'I came up this hill to bury the Academy. ...A Lowmarket seat, and the doors open every evening. I’ll hold you to it, student. All of you.';
    if (M8.haleJoins()) return 'You gave me what was true, and argued with what wasn’t. I can live with that, whatever they vote.';
    if (f === 'open') return 'A Lowmarket door. Eudora’s going to cry. ...So am I.';
    if (f === 'none') return 'No Academy. ...Ione’s reading room, though. That’s something. That’s more than something.';
    return 'That’s not how it should have gone.';
  },
  yearLater() {
    const f = lf('finding');
    return { open: 'A year later, the Academy’s new hall stands on the hill, with a second door facing Lowmarket. Lectures are open to anyone; the Archive opens every evening; the accounts go up on the gate each month. ' + (M8.haleJoins() ? 'Hale sits in the Lowmarket seat on its council, and asks the hardest questions in every meeting.' : 'Sabine sits in the Lowmarket seat on its council.'),
      none: 'A year later, Lowmarket’s market has spread up the hill. Ione’s reading room in the old Archive is open every evening, and full. There is no Academy; people argue in the market instead.',
      old: 'A year later, the Academy stands again, exactly as it was, gate and all. Lowmarket doesn’t go up the hill.',
      split: 'A year later, the hill’s donors have rebuilt the Academy as it was. ' + (lf('concl') === 'delay' ? 'The council never voted on it.' : 'The council’s vote had failed, and nothing else was proposed.') + ' Lowmarket remembers.' }[f] || '';
  },
  cityLater() {
    const L = [];
    const e = (n) => endOf(n);
    const sealed = ['kept', 'costly', 'vague'].includes(e(2));
    L.push({ clear: sealed ? 'In Lowmarket, the Harbor Pump runs again, behind a sealed cistern.' : 'In Lowmarket, the Harbor Pump stays roped off until its cistern is sealed; the Harbor homes filter their water meanwhile.', careful: 'In Lowmarket, people still boil their water out of habit, and nobody minds.', long: 'In Lowmarket, people remember the long wait for the pump.', divided: 'In Lowmarket, the square still remembers the vote that sent the Vessari away.' }[e(1)] || '');
    if (G.mh(2, 'defined')) L.push('The Market Court writes "clean" as a count, not a look, in every water contract now.');
    if (e(4) === 'withdrawn') L.push('Every economy order has been read aloud, and half of them withdrawn.');
    if (e(5) === 'sound') L.push('The Docks draw their sample by lot from every stack, and Sabine keeps the tally.');
    if (e(6) === 'answered') L.push('Ione catalogues the Archive, and her catalogue marks every claim "one source" or "two, and independent."');
    return L.filter(Boolean).join(' ');
  },
  orenClosing() {
    const bond = G.S.bond;
    const f = lf('finding');
    let s = f === 'open' ? 'I’m teaching the first-years next term, in the new hall, with the Lowmarket door open. ' : f === 'none' ? 'I help Ione in the reading room now. People bring their arguments in and we take them apart together. ' : 'I teach in Lowmarket now, in a back room. It’s enough to start. ';
    s += bond >= 3 ? (G.mh(7, 'orenHonest') ? 'The first thing I’ll tell them is what you told me in the Common House, and at the harbor, and every time since: say what you know, say how you know it, and say what it costs.' : 'The first thing I’ll tell them is what you showed me at the harbor, and every time since: say what you know, and say how you know it. The Common House taught me the last part: say what it costs.') : 'I’ll tell them to check things. You did. Even when I wished you wouldn’t.';
    return s;
  },
  ending() { return { open: 'open', none: 'none', old: 'old', split: 'split' }[lf('finding')] || 'split'; },
  copyLine() { return 'Recommendation: ' + (lf('concl') || '—') + ' | Finding: ' + (lf('finding') || '—') + ' | Conceded with evidence: ' + (lf('conceded') === 'evidence' ? 'yes' : lf('conceded') ? 'plainly' : 'no') + ' | Hale joined: ' + (M8.haleJoins() ? 'yes' : 'no') + ' | Earlier endings: ' + [1, 2, 3, 4, 5, 6, 7].map((n) => endOf(n) || '—').join(', '); },
  endInfo() {
    const E = { open: ['The Lantern Passed On', 'The Academy is rebuilt with a Lowmarket door.'], none: ['A Reading Room', 'There is no Academy. There is a reading room, open every evening.'],
      old: ['The Old Academy', 'The Academy is rebuilt as it was.'], split: ['The Hill Decides', 'The council couldn’t decide, and the hill decided for it.'] }[M8.ending()];
    const L = [];
    L.push('The council: ' + M8.verdict().line);
    L.push(M8.yearLater());
    const c = M8.cityLater(); if (c) L.push(c);
    const gc = goodCount(); L.push('Across the campaign, ' + (gc === 7 ? 'all seven' : ['none', 'one', 'two', 'three', 'four', 'five', 'six'][gc] + ' of the seven') + ' earlier missions ended as well as the evidence allowed.');
    const again = [];
    if (lf('conceded') !== 'evidence') again.push('Hale’s strongest criticism was true. Bring its evidence yourself before you argue with the rest.');
    if (!lf('dilemmaShown')) again.push('"As it was, or not at all" left something out. Eudora and Wyn wrote it down.');
    if (!lf('hastyShown')) again.push('Every master like Sallow? You know at least two who aren’t.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: 'That was the last mission. The campaign is complete. You can play it again from the start and choose differently; every mission remembers what you did in the ones before.' };
  },
};
MODS[8] = M8;
