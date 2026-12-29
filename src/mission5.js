/* Lantern of Reason — Mission 5: The Grain Docks
   Lowmarket's bread has gone sour. The Dockmaster says the grain is sound (twenty sacks from the front row, under economy order nine);
   a grain factor wants Vessari grain banned (thirty of forty sour loaves were Vessari grain); the Dockmaster says drying fixed it.
   Core lessons: how a sample is chosen, base rates, a fair test, two changes at once. The sample board, the mill ledger and the
   fair test are graded by exact rules in content.js (LOGIC.fairDraw / rateClaim / design), and tests/check_content.js checks the numbers.
   The numbers (GRAIN) are invented and kept consistent here. */

Object.assign(SPEAKERS, {
  garrow: { n: 'Dockmaster Garrow', c: '#b8a888' },
  bask: { n: 'Corder Bask', c: '#d0b070' },
  tansy: { n: 'Tansy', c: '#e8b890' },
  oda: { n: 'Miller Oda', c: '#c0d0a0' },
});

/* the granary: by stack, sacks and moldy sacks (75% Vessari grain in every stack); the sour count; the sample; the fair test */
const GRAIN = {
  stacks: { front: { sacks: 600, moldy: 0 }, middle: { sacks: 800, moldy: 40 }, back: { sacks: 600, moldy: 180 } },
  vessariShare: 0.75, sour: { n: 30, of: 40 }, sample: { front: 6, middle: 8, back: 6, moldy: 2, moldyBack: 2 },
  test: { dried: [7, 12], undried: [8, 12] },
};

Object.assign(CLUES, {
  d_tally: { name: 'The inspection tally', short: 'Order nine’s check: twenty sacks, all from stack one, the front row by the door. All sound.',
    text: 'The Docks’ inspection tally: "Twenty sacks, stack one, front row by the door. All sound." Stack one holds the newest grain, unloaded last month.',
    bears: [['"The grain is sound"', 'twenty sacks from one stack, by the door'], ['How the sample was chosen', 'the nearest stack, as order nine says']] },
  d_sample: { name: 'Your fair sample', short: 'Twenty sacks drawn by lot from every stack: 2 moldy, both from the back. Roughly one in ten; another draw might find one, or four.',
    text: 'Twenty sacks chosen by drawing numbers: six from the front stacks, eight from the middle, six from the back. Two were moldy, both from the back stacks. About one in ten, give or take: another draw of twenty might have found one, or four.',
    bears: [['"The grain is sound"', 'some of it isn’t'], ['Where the trouble is', 'the back stacks, so far']] },
  d_gorran: { name: 'Gorran’s account', short: 'The granary’s north wall has leaked since the spring storms. The back stacks lean on it and smell of damp. Nobody checks the back.',
    text: 'Gorran has hauled sacks at the Docks for twenty years. The granary’s north wall has leaked since the spring storms; the back stacks lean against it, and they smell of damp. Nobody checks the back: order nine says the nearest stack.',
    bears: [['Where the trouble might be', 'the back stacks, against a leaking wall'], ['Another explanation for sour bread', 'damp storage, whatever the grain’s origin']] },
  d_mill: { name: 'The Tide Mill’s ledger', short: '2,000 sacks milled this season: 1,500 Vessari grain, 500 inland. Three loaves in four in Lowmarket were Vessari grain.',
    text: 'The Tide Mill’s ledger for the season: 2,000 sacks milled, 1,500 of them Vessari grain and 500 inland. Three loaves in every four baked in Lowmarket were Vessari grain. Every sack is marked with the stack it came from.',
    bears: [['Bask’s "thirty of forty"', 'three in four: what you’d expect anyway']] },
  d_test: { name: 'Tansy’s fair test', short: 'Damp sacks split by lot; loaves judged blind. Sour: 7 of 12 from dried sacks, 8 of 12 from undried. No clear difference.',
    text: 'Tansy’s bakers split the damp back-stack sacks by drawing lots, dried half, baked both halves the same way and tasted blind. Sour: 7 of 12 loaves from dried sacks, 8 of 12 from undried. No clear difference: drying these sacks now didn’t rescue them. Twelve loaves a side is a small test; it can’t rule out a small effect.',
    bears: [['"Drying works"', 'a small fair test found it didn’t rescue the damp sacks'], ['What to do with the back stacks', 'drying them now didn’t rescue them']] },
  d_tansy: { name: 'Tansy’s account', short: 'The week Garrow dried his sacks, the bakers stopped buying flour milled from the back stacks.',
    text: 'Baker Tansy: after Gorran warned them the back stacks smelled of damp, the bakers’ guild stopped buying any flour milled from them. That was the same week the Dockmaster dried some sacks. Complaints fell after that.',
    bears: [['"Complaints halved, so drying works"', 'two things changed that week']] },
});
const D_ORDER = ['d_tally', 'd_sample', 'd_gorran', 'd_mill', 'd_test', 'd_tansy'];

Object.assign(NOTES, {
  sample: { kind: 'Move', title: 'A fair sample',
    body: 'How a sample is chosen matters more than how big it is. Twenty sacks drawn by lot from every part of the granary tell you more than six hundred from the front row. And a fair sample is still an estimate: another draw could come out a little different.' },
  baserate: { kind: 'Move', title: 'Ask what you’d expect anyway',
    body: 'Before reading anything into "thirty of forty," ask what share you’d expect if nothing were different. If three loaves in four are Vessari grain, three sour loaves in four being made from it is exactly what you’d expect.' },
  fairtest: { kind: 'Move', title: 'A fair test',
    body: 'To find out whether something works, compare doing it with not doing it. Split the cases by lot, so the groups tend to start alike, treat both the same in every other way, and judge without knowing which is which. A before-and-after can’t tell you which of two changes did it.' },
});
notesFrom(5, 'sample', 'baserate', 'fairtest');

const dh = (id) => G.has(id), df = (k) => G.f(k);
const BASK_LANTERN = { words: ['Thirty of forty'], note: 'Thirty of forty, against what? How much of Lowmarket’s bread is Vessari grain in the first place?' };

Object.assign(NODES, {
  /* arrival */
  'm5.intro.1': { sp: 'oren', t: 'The Grain Docks. Gorran’s crew, the Tide Mill, the bakers’ hall. Every loaf in Lowmarket starts here.', next: 'm5.intro.2' },
  'm5.intro.2': { sp: 'oren', t: 'Arbiter Tessaly is on the quay; she hears it at sundown. The Dockmaster’s office is west, the Tide Mill north-east, the bakers by the east quay.', fx: () => G.set('introDone'), end: true },

  /* Arbiter Tessaly */
  'm5.tess.1': { sp: 'tessaly', t: 'Student. We meet again. Lowmarket’s bread has gone sour, and three people want three things. The Dockmaster says the grain is sound. Corder Bask wants Vessari grain banned. The bakers want an answer. I hear them here, at sundown.', fx: () => G.set('metTess'), next: 'm5.tess.hub' },
  'm5.tess.hub': { sp: 'tessaly', t: 'Ready when you are.',
    ch: [
      { id: 'ready', if: () => df('metGarrow'), t: 'I’m ready. Call the hearing.', go: 'm5.tess.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm5.tess.confirm': { sp: 'narr', t: 'Once the hearing starts, there’s no more looking around. Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Call the hearing.', go: 'm5.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  /* Dockmaster Garrow */
  'm5.garrow.1': { sp: 'garrow', t: 'Dockmaster Garrow. Under economy order nine my clerks checked twenty sacks this month. All sound. The grain is sound, and I’ll tell the Arbiter so.',
    lantern: { words: ['All sound'], note: 'All twenty, or all the grain? Twenty sacks from where?' },
    fx: () => G.set('metGarrow'),
    ch: [
      { id: 'where', lan: true, t: 'Which twenty sacks?', go: 'm5.garrow.w',
        why: { tone: 'good', t: 'Twenty sound sacks is news about those twenty. Whether it’s news about two thousand depends on how they were picked.' } },
      { id: 'fine', t: 'Twenty sacks, all sound. That’s good news.', go: 'm5.garrow.hub',
        why: { tone: 'bad', t: 'Good news about those twenty. Whether it says anything about the other nineteen hundred and eighty depends on how they were chosen.' } },
    ] },
  'm5.garrow.w': { sp: 'garrow', t: 'The nearest stack, as order nine says. Stack one, front row. Here’s the tally.', fx: () => G.clue('d_tally'), next: 'm5.garrow.hub' },
  'm5.garrow.hub': { sp: 'garrow', t: 'Anything else?',
    ch: [
      { id: 'where', if: () => !dh('d_tally'), t: 'Which twenty sacks did your clerks check?', go: 'm5.garrow.w' },
      { id: 'dry', if: () => !df('heardDry'), t: 'What have you done about the complaints?', go: 'm5.garrow.d' },
      { id: 'board', if: () => !df('boardHint') && !df('sampleDone'), t: 'Could I check some sacks myself?', go: 'm5.garrow.b' },
      { id: 'leave', t: 'Thank you, Dockmaster.', go: null },
    ] },
  'm5.garrow.d': { sp: 'garrow', t: 'Dried a few of the damp sacks last week. Complaints have halved since. Drying works. Problem solved.',
    lantern: { words: ['Complaints have halved since'], note: 'Complaints fell after the drying. Did anything else change that week?' },
    fx: () => G.set('heardDry'),
    ch: [
      { id: 'else', lan: true, t: 'Did anything else change that week?', go: 'm5.garrow.e',
        fx: () => G.note('posthoc', 'Dockmaster Garrow: complaints halved after he dried some sacks, so drying works. Something else might have changed the same week.'),
        why: { tone: 'good', t: 'After isn’t the same as because. If anything else changed that week, a before-and-after can’t tell the two apart.' } },
      { id: 'grant', t: 'Then the drying worked.', go: 'm5.garrow.hub',
        why: { tone: 'bad', t: 'Complaints fell after the drying. That fits drying working, and fits anything else that changed that week just as well.' } },
    ] },
  'm5.garrow.e': { sp: 'garrow', t: 'Not that I know of. Ask the bakers, if you like.', next: 'm5.garrow.hub' },
  'm5.garrow.b': { sp: 'garrow', t: 'The sample board’s by the granary door. Pick your twenty however you like. You’ll find them sound.', fx: () => G.set('boardHint'), next: 'm5.garrow.hub' },
  'm5.board': { sp: 'narr', t: 'The sample board by the granary door. Two thousand sacks: six hundred in the front stacks, eight hundred in the middle, six hundred at the back against the north wall. Time to open twenty. How will you choose them?', fx: () => G.openLogic('sample'), end: true },
  'm5.board.done': { sp: 'narr', t: 'Your twenty sacks are chalked on the board: two moldy, both from the back stacks.', end: true },

  /* Corder Bask */
  'm5.bask.1': { sp: 'bask', t: 'Corder Bask, grain factor. Inland grain, honest grain. Read my flyer: thirty of the forty sour loaves were Vessari grain. Thirty of forty! Ban it at the Docks and the bread comes right.',
    lantern: BASK_LANTERN, fx: () => G.set('metBask'),
    ch: [
      { id: 'base', lan: true, t: 'Thirty of forty, out of how many loaves? How much of Lowmarket’s bread is Vessari grain?', go: 'm5.bask.b',
        fx: () => { G.set('askedBase'); G.note('baserate', 'Corder Bask: thirty of forty sour loaves were Vessari grain. You asked how much of Lowmarket’s bread is Vessari grain in the first place.'); },
        why: { tone: 'good', t: 'Thirty of forty means nothing until you know what share you’d expect anyway.' } },
      { id: 'motive', t: 'You sell inland grain. Of course you want Vessari grain banned.', go: 'm5.bask.m',
        fx: () => G.note('attack', 'You told Corder Bask he wanted Vessari grain banned because he sells inland grain. His stake is worth noticing; it doesn’t answer his numbers.'),
        why: { tone: 'bad', t: 'His stake is worth noticing, but it doesn’t answer his numbers. Only checking them can.' } },
      { id: 'leave', t: 'I’ll think about it.', go: null },
    ] },
  'm5.bask.b': { sp: 'bask', t: 'Most of it, I suppose. What of it? Thirty is thirty.', end: true },
  'm5.bask.m': { sp: 'bask', t: 'And you study at an Academy that burned. Shall we both stop listening?', end: true },
  'm5.bask.hub': { sp: 'bask', t: 'Thirty of forty, student. Read the flyer again.', lantern: BASK_LANTERN,
    ch: [
      { id: 'base', lan: true, if: () => !df('askedBase'), t: 'Out of how many loaves? How much of Lowmarket’s bread is Vessari grain?', go: 'm5.bask.b', fx: () => { G.set('askedBase'); G.note('baserate', 'Corder Bask: thirty of forty sour loaves were Vessari grain. You asked how much of Lowmarket’s bread is Vessari grain in the first place.'); } },
      { id: 'leave', t: 'Good day.', go: null },
    ] },

  /* Miller Oda */
  'm5.oda.1': { sp: 'oda', t: 'Miller Oda. The Tide Mill grinds for all of Lowmarket. You want the ledger? Everyone wants the ledger this week.', fx: () => { G.set('metOda'); G.clue('d_mill'); }, next: 'm5.oda.2' },
  'm5.oda.2': { sp: 'oda', t: 'Two thousand sacks this season. Fifteen hundred Vessari, five hundred inland. And we mark every sack with the stack it came from.', next: 'm5.oda.hub' },
  'm5.oda.hub': { sp: 'oda', t: 'The ledger’s open to anyone.',
    ch: [
      { id: 'read', if: () => !df('rateRead'), t: 'Then what does Bask’s thirty of forty show?', go: 'm5.oda.r' },
      { id: 'leave', t: 'Thank you.', go: null },
    ] },
  'm5.oda.r': { sp: 'oda', t: 'You tell me.', fx: () => G.openLogic('rate'), end: true },

  /* Tansy, of the bakers */
  'm5.tansy.1': { sp: 'tansy', t: 'Tansy, of the bakers’ guild. Our customers are sick of sour bread, and so are we. The Dockmaster says drying fixed it. I say nobody knows anything.', fx: () => G.set('metTansy'), next: 'm5.tansy.hub' },
  'm5.tansy.hub': { sp: 'tansy', t: 'Well?',
    ch: [
      { id: 'week', if: () => !dh('d_tansy'), t: 'Has anything changed for the bakers lately?', go: 'm5.tansy.w' },
      { id: 'test', if: () => !df('testDone') && (df('heardDry') || dh('d_tansy')), t: 'Could we find out whether drying works? Fairly?', go: 'm5.tansy.t' },
      { id: 'leave', t: 'I’ll be back.', go: null },
    ] },
  'm5.tansy.w': { sp: 'tansy', t: 'After Gorran warned us the back stacks smelled of damp, the guild stopped buying any flour milled from them. The same week the Dockmaster dried his sacks, as it happens.', fx: () => G.clue('d_tansy'), next: 'm5.tansy.hub' },
  'm5.tansy.t': { sp: 'tansy', t: 'I’ve damp sacks, ovens and tasters. Tell me how to run it so nobody can argue with the answer.', fx: () => G.openLogic('fairtest'), end: true },

  /* Gorran, Sabine, Captain Saya */
  'm5.gorran.1': { sp: 'gorran', t: 'You. The student from the harbor. I said that ship brought the sickness. I’ve had time to think about that.', fx: () => G.set('metGorran5'), next: 'm5.gorran.hub' },
  'm5.gorran.hub': { sp: 'gorran', t: 'Need something?',
    ch: [
      { id: 'damp', if: () => !dh('d_gorran'), t: 'You haul the sacks. What’s it like at the back of the granary?', go: 'm5.gorran.d' },
      { id: 'leave', t: 'Thanks, Gorran.', go: null },
    ] },
  'm5.gorran.d': { sp: 'gorran', t: 'North wall’s leaked since the spring storms. The back stacks lean right on it. Smells of damp in there. Nobody checks the back. Order nine says the nearest stack, so that’s what they check.',
    fx: () => { G.clue('d_gorran'); G.note('testimony', 'Gorran hauls the sacks himself. He was in a position to know the back stacks lean on a leaking wall, and that nobody checks them.'); }, next: 'm5.gorran.hub' },
  'm5.sabine.1': { sp: 'sabine', t: 'Forty sour loaves, by my count; people brought them to me. Bask got his numbers from me. Then he did his own arithmetic with them.', end: true },
  'm5.saya.1': { sp: 'saya', t: () => (G.S.history.m1 && !G.m1('votePassed') ? 'The council sent my crew away, then found it still wanted Vessari grain. So here we are again. ' : '') + 'Bask’s flyer says our grain rots. Our grain and his sit in the same stacks, against the same wet wall. Check it, student. You did last time.', end: true },
  'm5.seep': { sp: 'narr', t: 'Under the lantern, a dark tide-mark runs along the granary’s north-east corner, where the back stacks lean against the wall.', fx: () => G.set('sawDamp'), next: 'm5.seep2' },
  'm5.seep2': { sp: 'oren', t: 'Damp, right where the back stacks are. And order nine only checks the front.', end: true },
  'm5.exit': { sp: 'oren', t: 'Not before the hearing.', end: true },

  /* ===== The hearing on the quay ===== */
  'm5.c.0': { ckpt: true, sp: 'narr', crowd: true, t: 'Sundown on the quay. Arbiter Tessaly on a crate of her own, the Dockmaster and Corder Bask on either side, Tansy with a basket of sour loaves. Dockers, bakers, half of Lowmarket.', next: 'm5.c.1' },
  'm5.c.1': { sp: 'tessaly', crowd: true, t: 'Lowmarket’s bread has gone sour. I want to know what is wrong with the grain, and what should be done about it. Dockmaster.', next: 'm5.c.2' },
  'm5.c.2': { sp: 'garrow', crowd: true, t: 'Under order nine, my clerks checked twenty sacks this month. All sound. The grain is sound.',
    ch: [
      /* v0.8.8: test the Dockmaster's argument in the Cistern, as in Mission 1. "It leaks" -> whichT (the old 'which' choice's
         effects; Garrow's own answer m5.c.2w is the reaction), a first "sealed" -> size. */
      { id: 'test', toy: { label: 'Test the Dockmaster’s argument', title: 'The Dockmaster’s argument', who: 'You', map: { leaky: 'whichT', sealed: 'size' }, react: { leaky: 'm5.c.2w', sealed: 'm5.c.2tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: '"Twenty" is the twenty sacks his clerks checked; "Rest" is every other sack at the Docks. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'Twenty sound sacks tell you about those twenty. The trouble is where the twenty came from, not how many there were.',
          vessels: [{ premises: ['My clerks checked twenty sacks.', 'Every sack they checked was sound.'], conclusion: 'So the grain is sound.', terms: ['sack', 'checked', 'sound'], badges: { sack: 'sack', checked: 'checked', sound: 'sound' },
            f: { p: [{ is: ['Twenty', 'checked'] }, { all: ['checked', 'sound'] }], c: { all: ['sack', 'sound'] } },
            tray: [
              { id: 'allsound', t: 'Every sack sound', people: { Twenty: ['sack', 'checked', 'sound'], Rest: ['sack', 'sound'] }, why: 'Holds: the twenty were checked and sound, and so is every other sack. Every premise and the conclusion are true here.' },
              { id: 'moldy', t: 'Twenty sound, moldy sacks elsewhere', people: { Twenty: ['sack', 'checked', 'sound'], Rest: ['sack'] }, why: 'Leaks: the twenty were checked and all sound, so both premises are true. But sacks nobody checked are moldy, so the conclusion is false. Twenty sound sacks say nothing about the ones nobody checked. Invalid.' },
              { id: 'unchecked', t: 'Nobody checked', people: { Twenty: ['sack', 'sound'], Rest: ['sack', 'sound'] }, why: 'Won’t pour: premise 1 is false here. Nobody checked any sacks, so this can’t test his argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'which', t: 'Twenty sacks from where?', go: 'm5.c.2w', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'The right question. A fairer sample of your own would settle it.' } },
      { id: 'size', t: 'Twenty is too few. Check a thousand.', go: 'm5.c.3', fx: () => G.crowd(3),
        why: { tone: 'bad', t: 'A thousand from the front row would tell you more about the front row. The trouble is where the twenty came from, not how many there were.' } },
      { id: 'whichT', if: () => false, t: 'Twenty sacks from where?', go: 'm5.c.2w', fx: () => G.crowd(2),
        why: { tone: 'good', t: 'You found the leak: twenty sound sacks show those twenty are sound, not the rest. Where they came from decides what they can tell you. A fairer sample of your own would settle it.' } },
    ] },
  'm5.c.2tS': { sp: 'garrow', crowd: true, t: 'Twenty sacks, all sound, as order nine requires. The grain is sound.', next: 'm5.c.3' },
  'm5.c.2w': { sp: 'garrow', crowd: true, t: 'The nearest stack, as order nine requires.', next: 'm5.c.3' },
  'm5.c.2s': { sp: 'you', crowd: true, t: 'I drew twenty sacks by lot from every stack: six front, eight middle, six back. Two were moldy, both from the back. Your twenty all came from the front row, by the door.', next: 'm5.c.2r' },
  'm5.c.2r': { sp: 'tessaly', crowd: true, t: 'So the front row looks sound, and the trouble you found is at the back. Noted.', fx: () => G.set('sampleShown'), next: 'm5.c.3' },

  'm5.c.3': { sp: 'bask', crowd: true, t: 'Here is the count that matters. Of the forty sour loaves, thirty were Vessari grain. Thirty of forty! Ban Vessari grain at the Docks.',
    lantern: BASK_LANTERN,
    ch: [
      { id: 'show', present: true },
      { id: 'base', lan: true, t: 'Thirty of forty, against what? Most of Lowmarket’s bread is Vessari grain.', go: 'm5.c.4', fx: () => { G.crowd(3); G.note('baserate', 'At the hearing, Corder Bask: thirty of forty sour loaves were Vessari grain. You asked what share you’d expect anyway.'); },
        why: { tone: 'ok', t: 'Exactly the question. The mill’s ledger would answer it for everyone to hear.' } },
      { id: 'motive', t: 'You sell inland grain. You would say that.', go: 'm5.c.4', fx: () => { G.crowd(5); G.trust(-1); },
        why: { tone: 'bad', t: 'The quay laughed. But his stake doesn’t answer his count, and the count is what people will remember.' } },
      { id: 'ban', t: 'Thirty of forty is a lot. Maybe a ban is wise.', go: 'm5.c.4', fx: () => G.crowd(2),
        why: { tone: 'bad', t: 'Thirty of forty sounds like a lot until you ask what share you’d expect. If three loaves in four are Vessari grain, it’s exactly what you’d expect.' } },
    ] },
  'm5.c.3m': { sp: 'you', crowd: true, t: 'The Tide Mill’s ledger: three loaves in every four baked in Lowmarket this season were Vessari grain. Three sour loaves in four were Vessari grain. That’s just what you’d expect if both grains went sour alike.', next: 'm5.c.3r' },
  'm5.c.3r': { sp: 'bask', crowd: true, t: '...Thirty is still thirty.', next: 'm5.c.3q' },
  'm5.c.3q': { sp: 'tessaly', crowd: true, t: 'Just what we would expect if the grain made no difference. Noted.', fx: () => G.set('rateShown'), next: 'm5.c.4' },

  'm5.c.4': { sp: 'garrow', crowd: true, t: 'Whatever was wrong, it’s fixed. We dried the damp sacks last week, and complaints have halved since. Drying works.',
    lantern: { words: ['complaints have halved since'], note: 'Complaints fell after the drying. Did anything else change that week?' },
    ch: [
      { id: 'show', present: true },
      { id: 'else', lan: true, t: 'Did anything else change that week?', go: 'm5.c.5', fx: () => { G.crowd(3); G.note('posthoc', 'At the hearing, Dockmaster Garrow: complaints halved after the drying, so drying works. After isn’t because, especially when something else changed too.'); },
        why: { tone: 'ok', t: 'The right doubt. Showing what else changed, or a fair test of drying, would settle it.' } },
      { id: 'grant', t: 'Then the drying worked. Good.', go: 'm5.c.5',
        why: { tone: 'bad', t: 'After isn’t because. If anything else changed that week, the before-and-after can’t tell you which did it.' } },
    ] },
  'm5.c.4t': { sp: 'you', crowd: true, t: 'We tested it fairly this afternoon. Tansy’s bakers split the damp sacks by lot, dried half, and tasted the loaves blind. Seven of twelve from dried sacks were sour, eight of twelve from undried. Drying didn’t rescue them. It’s a small test, twelve a side, but a fair one.', next: 'm5.c.4r' },
  'm5.c.4r': { sp: 'tansy', crowd: true, t: 'It’s true. And the complaints fell the week we stopped buying back-stack flour.', next: 'm5.c.4q' },
  'm5.c.4q': { sp: 'tessaly', crowd: true, t: 'A small test, but a fair one. Noted.', fx: () => G.set('testShown'), next: 'm5.c.5' },

  'm5.c.5': { key: true, sp: 'tessaly', crowd: true, t: 'I have heard them. What do you recommend?',
    ch: [
      { id: 'proportion', t: () => M5.recLine(), go: 'm5.c.rule',
        fx: () => { G.set('concl', 'proportion'); G.crowd(6); G.trust(1); G.note('proportion', 'On the quay you recommended what the evidence supported: deal with the back stacks, sample fairly, and no ban on a count that showed no difference.'); },
        why: { tone: 'good', t: 'Each part of what you asked for rests on something you checked, and you didn’t ask for more than that.' } },
      { id: 'ban', t: 'Thirty of forty sour loaves were Vessari grain. Ban Vessari grain at the Docks until the Tide Mill can show it’s safe.', go: 'm5.c.rule', fx: () => { G.set('concl', 'ban'); G.crowd(6); G.trust(-1); },
        why: { tone: 'bad', t: 'Thirty of forty is what you’d expect when three loaves in four are Vessari grain. A ban answers a count that shows no difference, and leaves the back stacks on sale.' } },
      { id: 'burn', t: 'Pull the back and middle stacks and burn them, with everything stored beside them. Mold spreads, and Lowmarket can’t take the risk.', go: 'm5.c.rule', fx: () => { G.set('concl', 'burn'); G.crowd(3); },
        why: { tone: 'bad', t: 'What you found puts the trouble at the back. Burning the middle stacks too, mostly sound grain, would cost Lowmarket food on a fear rather than a finding.' } },
      { id: 'dry', t: 'The Dockmaster dried the damp sacks and complaints halved. Dry every sack in the granary, back stacks included, and sell them.', go: 'm5.c.rule', fx: () => G.set('concl', 'dry'),
        why: { tone: 'bad', t: 'The complaints fell when the bakers stopped buying back-stack flour. Whether drying rescues damp sacks is exactly what needed a fair test.' } },
      { id: 'wait', t: 'One sample of twenty and one small test aren’t proof of anything. Change nothing until the Docks can check every sack.', go: 'm5.c.rule', fx: () => G.set('concl', 'wait'),
        why: { tone: 'bad', t: 'You know where the trouble is likely to be. Waiting keeps the back stacks on sale while you wait.' } },
    ] },
  'm5.c.rule': { sp: 'tessaly', crowd: true, t: () => M5.rule(), next: 'm5.c.after' },
  'm5.c.after': { sp: () => M5.afterSpeaker(), crowd: true, t: () => M5.afterLine(), next: 'm5.epi' },
  'm5.epi': { ckpt: true, sp: 'narr', t: 'A week later.', next: 'm5.epi.1' },
  'm5.epi.1': { sp: 'narr', t: () => M5.weekLater(), next: 'm5.epi.oren' },
  'm5.epi.oren': { sp: 'oren', t: () => M5.orenClosing(), next: 'm5.epi.end' },
  'm5.epi.end': { sp: 'narr', t: 'End of Mission 5: The Grain Docks.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm5.c.2': {
    pool: D_ORDER, then: 'm5.c.3',
    claim: 'Dockmaster Garrow: twenty sacks checked, all sound; so the grain is sound.',
    retort: { sp: 'garrow', t: 'That says nothing about my twenty sacks.' },
    ok: {
      d_sample: { tier: 'strong', go: 'm5.c.2s', fx: () => { G.crowd(8); G.trust(1); G.note('sample', 'Dockmaster Garrow’s twenty sound sacks all came from the front row. Twenty drawn by lot from every stack found two moldy, both from the back.'); },
        why: { tone: 'good', t: 'You didn’t argue about size. You showed what a fairly chosen twenty finds.' } },
      d_tally: { tier: 'partial', fx: () => G.crowd(3), say: 'Your tally says all twenty came from stack one, the front row by the door. That’s the newest grain.',
        reply: { sp: 'garrow', t: 'Grain is grain.' },
        why: { tone: 'ok', t: 'It shows the sample came from one place, which is its weak point. It doesn’t show the rest is any different; a fair sample would.' } },
      d_tansy: { tier: 'partial', fx: () => G.crowd(3), say: 'The bakers stopped buying back-stack flour, and the complaints fell. That says something about the back stacks.',
        reply: { sp: 'garrow', t: 'It says bakers are a nervous lot.' },
        why: { tone: 'ok', t: 'It points at the back stacks, but it’s read from complaints, not counted from sacks. A fairly drawn sample would show it.' } },
      d_gorran: { tier: 'partial', fx: () => G.crowd(4), say: 'Gorran says the back stacks lean on a leaking wall, and nobody ever checks the back.',
        reply: { sp: 'garrow', t: 'Gorran says a great many things.' },
        why: { tone: 'ok', t: 'A good reason to doubt the front row speaks for the back, from someone in a position to know. It isn’t a count.' } },
    },
    miss: {
      d_mill: { t: 'The mill ledger says which grain Lowmarket ate, not whether Garrow’s twenty were typical.' },
      d_test: { t: 'The test is about drying, not about which sacks Garrow checked.' },
    },
  },
  'm5.c.3': {
    pool: D_ORDER, then: 'm5.c.4',
    claim: 'Corder Bask: thirty of the forty sour loaves were Vessari grain; so ban Vessari grain.',
    retort: { sp: 'bask', t: 'And how does that touch thirty of forty?' },
    ok: {
      d_mill: { tier: 'strong', go: 'm5.c.3m', fx: () => { G.crowd(8); G.trust(1); G.note('baserate', 'Corder Bask: thirty of the forty sour loaves were Vessari grain. The Tide Mill’s ledger: three loaves in four were Vessari grain. Thirty of forty is what you’d expect.'); },
        why: { tone: 'good', t: 'You compared his count with what you’d expect anyway, and it matched.' } },
      d_gorran: { tier: 'partial', fx: () => G.crowd(4), say: 'The back stacks lean on a leaking wall, Vessari and inland grain alike. Damp spoils any grain.',
        reply: { sp: 'bask', t: 'And yet: thirty of forty.' },
        why: { tone: 'ok', t: 'Another explanation, and a good one. It doesn’t answer his count; the mill’s ledger shows the count is what you’d expect anyway.' } },
    },
    miss: {
      d_tally: { t: 'The tally is about Garrow’s twenty sacks, not about which grain the sour loaves were.' },
      d_sample: { t: 'Your sample shows where the mold is, not which grain it was.' },
      d_test: { t: 'The test is about drying, not about Vessari grain.' },
      d_tansy: { t: 'The bakers’ change doesn’t touch Bask’s count.' },
    },
  },
  'm5.c.4': {
    pool: D_ORDER, then: 'm5.c.5',
    claim: 'Dockmaster Garrow: complaints halved after the drying; so drying works.',
    retort: { sp: 'garrow', t: 'That has nothing to do with my drying.' },
    ok: {
      d_test: { tier: 'strong', go: 'm5.c.4t', fx: () => { G.crowd(8); G.trust(1); G.note('fairtest', 'Dockmaster Garrow said drying worked because complaints fell. A fair test (split by lot, judged blind, baked alike) found no clear difference: 7 of 12 sour against 8 of 12.'); },
        why: { tone: 'good', t: 'You answered a before-and-after with a fair comparison, and reported a small test as a small test.' } },
      d_tansy: { tier: 'partial', fx: () => { G.crowd(4); G.note('posthoc', 'Dockmaster Garrow: complaints halved after the drying. The same week, the bakers stopped buying back-stack flour. Two changes at once.'); }, say: 'The same week you dried your sacks, the bakers stopped buying flour from the back stacks. Two things changed.',
        reply: { sp: 'garrow', t: 'And one of them was my drying.' },
        why: { tone: 'ok', t: 'Right: two changes at once, so the before-and-after can’t say which did it. It doesn’t show drying failed; a fair test would.' } },
    },
    miss: {
      d_tally: { t: 'The tally is about sampling, not drying.' },
      d_sample: { t: 'Your sample shows where the mold is, not whether drying helps.' },
      d_gorran: { t: 'Gorran’s account is about where the damp is, not whether drying fixes it.' },
      d_mill: { t: 'The mill ledger is about which grain, not drying.' },
    },
  },
});
synthPresent();

/* ---------- the sample board, the mill ledger, the fair test: graded by LOGIC.fairDraw / rateClaim / design (content.js) ---------- */
const M5_LOGIC = {
  sample: { type: 'sample', title: 'The Sample Board', population: { front: 600, middle: 800, back: 600 },
    intro: 'Two thousand sacks: six hundred in the front stacks, eight hundred in the middle, six hundred at the back against the north wall. Choose every way of picking twenty sacks that would give a fair picture of the whole granary.',
    statements: [
      { id: 'a', t: 'The twenty nearest the door, as order nine does.', draw: { front: 20 }, why: 'Not fair: twenty from the front row tell you about the front row. Nothing from the middle or the back.' },
      { id: 'b', t: 'All six hundred front sacks. More is better.', draw: { front: 600 }, why: 'Not fair: six hundred sacks from one place still tell you only about that place. A bigger sample doesn’t fix where it was drawn.' },
      { id: 'c', t: 'Number every sack in the granary, and draw twenty numbers from a jar.', draw: { front: 6, middle: 8, back: 6 }, why: 'Fair: every sack has the same chance, so each part of the granary turns up in about its share.' },
      { id: 'd', t: 'Six from the front, eight from the middle and six from the back, each picked by drawing numbers.', draw: { front: 6, middle: 8, back: 6 }, why: 'Fair: each part is drawn in proportion to its size, and by lot within it.' },
      { id: 'e', t: 'Twenty from the back, where the trouble probably is.', draw: { back: 20 }, why: 'Not fair as a picture of the whole: it tells you about the back. Worth doing if the question were "how bad is the back?"' },
      { id: 'f', t: 'Whichever twenty are easiest to reach.', draw: { front: 10, middle: 10 }, why: 'Not fair: the easy sacks are at the front and middle. The back never gets a turn.' },
    ],
    yes: 'Fair', no: 'Not fair', checkLabel: 'Draw the sacks', solvedLine: 'Exactly the fair ways, and nothing else.', tooFew: 'Every way you chose is fair. Another one is too.',
    opened: 'You draw twenty by lot: six from the front, eight from the middle, six from the back. Two are moldy, both from the back stacks.', goLabel: 'Back to the quay',
    done() { lgDone('sample'); G.set('sampleDone'); G.clue('d_sample'); G.note('sample', 'The sample board: twenty sacks drawn by lot from every stack, in proportion. Two were moldy, both from the back. Six hundred from the front row would have found none.'); } },
  rate: { type: 'rate', title: 'The Tide Mill’s ledger', observed: { n: GRAIN.sour.n, of: GRAIN.sour.of }, base: GRAIN.vessariShare,
    intro: 'Corder Bask: thirty of the forty sour loaves were Vessari grain. The mill’s ledger: three loaves in every four baked in Lowmarket this season were Vessari grain. What does Bask’s count show?',
    options: [
      { id: 'a', t: 'Vessari grain goes sour more often. Most of the sour bread was Vessari.', claim: 'worse', why: 'Three loaves in four were Vessari grain, and three sour loaves in four were Vessari grain. That’s what you’d expect if both grains went sour at the same rate.' },
      { id: 'b', t: 'No difference shows. It’s the share you’d expect anyway.', claim: 'same', why: 'Yes. Compared with how much of it Lowmarket eats, Vessari grain turns up among the sour loaves no more often than you’d expect.' },
      { id: 'c', t: 'Inland grain is worse, for how little of it gets eaten.', claim: 'better', why: 'Ten of forty is one in four, the same as inland grain’s share. No sign either way.' },
      { id: 'd', t: 'Vessari grain is safe. The count proves nothing against it.', claim: 'safe', why: 'Thirty sour loaves were made from it. The count shows no difference between the grains, not that either is safe.' },
    ],
    opened: 'Miller Oda nods, and tucks the ledger under her arm.', goLabel: 'Back to the quay',
    done() { lgDone('rate'); G.set('rateRead'); G.note('baserate', 'The Tide Mill: three loaves in four were Vessari grain, and three sour loaves in four were Vessari grain. Bask’s count shows no difference between the grains.'); } },
  fairtest: { type: 'design', title: 'A fair test', needs: ['comparison', 'random', 'blind', 'same'],
    intro: 'Dockmaster Garrow dried some damp sacks, and complaints halved. Does drying the damp sacks make the bread sweet again? Choose every step a fair test needs, and nothing that would spoil it.',
    statements: [
      { id: 'a', t: 'Split the damp sacks by drawing lots: dry half, leave half as they are.', adds: ['comparison', 'random'], why: 'Needed: a comparison group, and lots, so the two halves tend to start out alike.' },
      { id: 'b', t: 'The tasters judge the loaves without knowing which sacks they came from.', adds: ['blind'], why: 'Needed: if the tasters know, what they expect can change what they taste.' },
      { id: 'c', t: 'Bake both halves the same way: same ovens, same day, same recipe.', adds: ['same'], why: 'Needed: otherwise a difference could come from the baking, not the drying.' },
      { id: 'd', t: 'Dry the worst-looking sacks and compare them with the best-looking.', flaw: 'groups differ', why: 'Not fair: the two groups differ before you start, so you can’t tell what the drying did.' },
      { id: 'e', t: 'Dry them all and see whether complaints keep falling.', flaw: 'no comparison', why: 'Not fair: there’s nothing to compare with, and other things change at the same time.' },
      { id: 'f', t: 'Ask the Dockmaster whether the drying worked.', flaw: 'no comparison', why: 'Not a test: an opinion, however sure, isn’t a comparison.' },
    ],
    yes: 'Needed', no: 'Not fair', checkLabel: 'Run the test', solvedLine: 'Every step a fair test needs, and nothing that would spoil it.', tooFew: 'Everything you chose belongs in a fair test. Something else is needed too.',
    opened: 'Tansy’s bakers run it before sundown. Sour: seven of twelve loaves from dried sacks, eight of twelve from undried. No clear difference. Twelve a side is a small test, but a fair one.', goLabel: 'Back to the quay',
    done() { lgDone('fairtest'); G.set('testDone'); G.clue('d_test'); G.note('fairtest', 'Tansy’s test: damp sacks split by lot, baked alike, tasted blind. Sour: 7 of 12 dried, 8 of 12 undried. No clear difference, in a small test.'); } },
};

const M5 = {
  n: 5, prefix: 'm5.', map: 'docks', start: { x: 15, y: 16, dir: 'u' }, daylight: true, purse: false,
  introLast: 'Go down to the Docks',
  get intro() {
    const f4 = G.mh(4, 'finding');
    return [
      f4 === 'withdrawn' ? 'The council’s review of the economy orders began with order nine: since spring, the Grain Docks have checked one sack in a hundred, always from the nearest stack.'
        : 'Order nine still stands: the Grain Docks check one sack in a hundred, always from the nearest stack.',
      'And Lowmarket’s bread has gone sour. Not sickening, the healers say: sour, musty, and getting worse.',
      'The Dockmaster says the grain is sound. A grain factor says the Vessari grain is rotten. Arbiter Tessaly will hear them both on the quay at sundown.',
    ];
  },
  court: { pos: [15, 13], oren: [14, 13], label: 'The quay, at sundown', meter: 'The quay with you', lights: [[10, 10], [20, 10], [10, 15], [20, 15], [15, 9]] },
  crowdSpots: [[10, 15], [11, 15], [12, 16], [13, 15], [17, 15], [18, 16], [19, 15], [20, 15], [16, 16], [14, 16]],
  courtPos: { tess5: [15, 10], garrow: [12, 11], bask: [18, 11], tansy: [19, 12], gorran5: [11, 13], sabine5: [10, 12], saya5: [20, 13], oda: [17, 9] },
  phaseToasts: ['', 'The afternoon is wearing on. The Arbiter sits on the quay at sundown.', 'The sun is low over the harbor. Dockers are dragging crates into rows for the hearing.'],
  playtestQ: 'In your own words: why didn’t "thirty of forty ate Vessari bread" show that Vessari grain was the problem?',
  clueOrder: D_ORDER,
  logic: M5_LOGIC,
  workbench: {},
  looks: {
    garrow: { robe: '#4a5866', trim: '#b8a888', skin: '#c48e6b', hair: '#5c5c5c', hat: '#2f3a44' },
    bask: { robe: '#7a6030', trim: '#d0b070', skin: '#e2bd9c', hair: '#8a5a2a', cape: '#5a4420' },
    tansy: { robe: '#a8553a', trim: '#e8b890', skin: '#8d5b3e', hair: '#1d1410', apron: '#f2efe4' },
    oda: { robe: '#5a6a4a', trim: '#c0d0a0', skin: '#d6a882', hair: '#e0e0e0', apron: '#d8ccb0' },
  },
  buildMaps({ grid, fill, MAPS }) {
    const W = 30, H = 22, g = grid(W, H, 0);
    fill(g, 0, 0, 29, 0, 4); fill(g, 0, 0, 0, 17, 4); fill(g, 29, 0, 29, 17, 4);
    fill(g, 0, 18, 29, 21, 2); fill(g, 5, 18, 6, 20, 3); fill(g, 20, 18, 21, 20, 3);
    fill(g, 9, 9, 20, 15, 7);
    const B = [
      { x: 2, y: 1, w: 12, h: 5, kind: 'granary', label: 'GRANARY' },
      { x: 21, y: 1, w: 7, h: 5, kind: 'mill', label: 'TIDE MILL' },
      { x: 23, y: 9, w: 6, h: 4, kind: 'bakers', label: 'BAKERS' },
      { x: 2, y: 9, w: 6, h: 4, kind: 'customs', label: 'DOCKMASTER' },
    ];
    MAPS.docks = { id: 'docks', name: 'The Grain Docks', W, H, g, B, dark: false };
  },
  ents: [
    { id: 'tess5', map: 'docks', x: 15, y: 10, kind: 'npc', name: 'Arbiter Tessaly', look: 'tessaly', act: () => df('metTess') ? 'm5.tess.hub' : 'm5.tess.1' },
    { id: 'garrow', map: 'docks', x: 6, y: 14, kind: 'npc', name: 'Dockmaster Garrow', look: 'garrow', act: () => df('metGarrow') ? 'm5.garrow.hub' : 'm5.garrow.1' },
    { id: 'sampleboard', map: 'docks', x: 8, y: 6, kind: 'notice', name: 'Sample board', act: () => df('sampleDone') ? 'm5.board.done' : 'm5.board' },
    { id: 'bask', map: 'docks', x: 19, y: 7, kind: 'npc', name: 'Corder Bask', look: 'bask', act: () => df('metBask') ? 'm5.bask.hub' : 'm5.bask.1' },
    { id: 'oda', map: 'docks', x: 24, y: 6, kind: 'npc', name: 'Miller Oda', look: 'oda', act: () => df('metOda') ? 'm5.oda.hub' : 'm5.oda.1' },
    { id: 'tansy', map: 'docks', x: 25, y: 14, kind: 'npc', name: 'Tansy', look: 'tansy', act: () => df('metTansy') ? 'm5.tansy.hub' : 'm5.tansy.1' },
    { id: 'gorran5', map: 'docks', x: 13, y: 17, kind: 'npc', name: 'Gorran', look: 'gorran', act: () => df('metGorran5') ? 'm5.gorran.hub' : 'm5.gorran.1' },
    { id: 'sabine5', map: 'docks', x: 11, y: 12, kind: 'npc', name: 'Sabine', look: 'sabine', act: () => 'm5.sabine.1' },
    { id: 'saya5', map: 'docks', x: 7, y: 17, kind: 'npc', name: 'Captain Saya', look: 'saya', act: () => 'm5.saya.1' },
    { id: 'gseep', map: 'docks', x: 14, y: 2, kind: 'stain', name: 'Granary wall', hidden: true, solid: false, found: () => df('sawDamp'), act: () => 'm5.seep' },
    { id: 'dcrates1', map: 'docks', x: 17, y: 16, kind: 'crates', nointer: true },
    { id: 'dcrates2', map: 'docks', x: 3, y: 15, kind: 'crates', nointer: true },
  ],
  placeOf(id) {
    const P = [['m5.tess', 'Arbiter Tessaly'], ['m5.garrow', 'Dockmaster Garrow'], ['m5.bask', 'Corder Bask'], ['m5.oda', 'The Tide Mill'], ['m5.tansy', 'The bakers'], ['m5.lg', 'The Docks’ puzzles'], ['m5.c', 'The hearing on the quay'], ['m5.epi', 'A week later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Grain Docks';
  },
  startTrust() { const h = G.S.history; const t = h.m4 && h.m4.trust != null ? h.m4.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 35 + (G.mh(4, 'finding') === 'withdrawn' ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return (G.S.clueOrder.length + (df('metTess') ? 1 : 0) + (df('rateRead') ? 1 : 0)) / 8; },
  zone() { return null; },
  trigger() { return null; },
  hint() {
    if (!df('metTess')) return pointTo('tess5', 'Arbiter Tessaly is on the quay. Find out what the hearing will ask.');
    if (!df('metGarrow')) return pointTo('garrow', 'Dockmaster Garrow’s office is to the west. He says the grain is sound.');
    if (!dh('d_tally')) return pointTo('garrow', 'Garrow says twenty sacks were all sound. Which twenty? Raise the lantern while he talks.');
    if (!df('sampleDone')) return pointTo('sampleboard', 'The sample board is by the granary door. How would you pick twenty sacks so they speak for all two thousand?');
    if (!df('metBask')) return pointTo('bask', 'Corder Bask is handing out flyers by the Tide Mill.');
    if (!df('rateRead')) return pointTo('oda', 'Bask’s flyer turns on one number. Miller Oda keeps the Tide Mill’s ledger, if you want to check it.');
    if (!dh('d_gorran')) return pointTo('gorran5', 'Gorran hauls those sacks every day. Ask him about the granary.');
    if (!dh('d_tansy')) return pointTo('tansy', 'Tansy at the bakers’ hall would know what changed for the bakers lately.');
    if (!df('testDone')) return pointTo('tansy', 'Garrow says drying worked. Tansy has damp sacks, ovens and tasters. Could you test it fairly?');
    return pointTo('tess5', 'I think we’re ready. Tell Arbiter Tessaly when you want the hearing.');
  },
  tasks() {
    return [
      [df('metTess'), 'Find out what the hearing will ask.'],
      [df('sampleDone'), 'Check the grain fairly.'],
      [df('rateRead'), 'Check Corder Bask’s count.'],
      [df('testDone'), 'Find out whether drying works.'],
      [G.S.done, 'The hearing on the quay (tell Arbiter Tessaly when you’re ready).'],
    ];
  },
  pages() { return []; },
  recLine() {
    const back = dh('d_sample') || dh('d_gorran');
    if (!back && !dh('d_mill') && !dh('d_test')) return 'Check the grain properly before anything else: a sample drawn by lot from every stack, not the nearest. And ban nothing on a count nobody has checked.';
    const L = [];
    if (back) L.push('pull the back stacks');
    if (dh('d_gorran')) L.push('mend the north wall');
    if (df('sampleDone')) L.push('sample by lot from every stack');
    let s = L.length ? listJoin(L).replace(/^./, (c) => c.toUpperCase()) + '.' : '';
    if (dh('d_mill')) s += ' No ban: the sour count is what you’d expect from how much of it we eat.';
    if (dh('d_test')) s += ' Drying didn’t rescue damp sacks in a fair test.';
    return s.trim();
  },
  verdict() {
    const exposed = ['sampleShown', 'rateShown', 'testShown'].filter(df).length, c = df('concl');
    if (c === 'ban' || (!df('rateShown') && exposed < 2)) return { finding: 'banned', line: 'Vessari grain is banned at the Docks' + (c === 'ban' ? '' : ': nothing was shown against Corder Bask’s count') + '. The back stacks, Vessari and inland grain alike, stay on sale.' };
    if (c === 'proportion' && exposed >= 2) { const L = ['the back-stack sacks are pulled']; if (dh('d_gorran')) L.push('the north wall goes on the council’s list'); if (df('sampleDone')) L.push('order nine is replaced: the Docks will draw their twenty by lot from every stack'); return { finding: 'sound', line: listJoin(L).replace(/^./, (x) => x.toUpperCase()) + '. Vessari grain stays.' }; }
    return { finding: 'patched', line: c === 'burn' ? 'The Arbiter won’t burn sound grain from the middle stacks. The back-stack sacks are pulled; order nine stands.' : c === 'dry' ? 'Every sack is to be dried, and the back stacks go back on sale.' : c === 'wait' ? 'Nothing changes for now. The back stacks stay on sale.' : 'The back-stack sacks are pulled. Order nine stands.' };
  },
  rule() { const v = M5.verdict(); G.set('finding', v.finding); return v.line; },
  afterSpeaker() { return df('finding') === 'banned' ? 'saya' : 'tansy'; },
  afterLine() {
    const f = df('finding');
    if (f === 'banned') return 'Thirty of forty. You’ll find the back stacks still on sale, student, and our ship gone.';
    if (f === 'sound') return 'Sweet bread by next week, if the back stacks really go. Thank you for asking how, not just how many.';
    return 'Something’s done, at least. We’ll see if it’s enough.';
  },
  weekLater() {
    const f = df('finding'), c = df('concl'), L = [];
    if (f === 'sound') { L.push('Lowmarket’s bread is sweet again. Sabine and the dockers counted every sack: 220 of 2,000 moldy, none at the front, 40 in the middle, 180 at the back, Vessari and inland grain alike at about one in nine.'); if (df('sampleDone')) L.push('Your twenty, drawn by lot, had found two.'); }
    else if (f === 'patched') L.push(c === 'dry' ? 'The dried back-stack sacks went back on sale, and the bread soured again within the week.' : c === 'wait' ? 'The back stacks are still on sale. So is the sour bread.' : 'With the back stacks gone, the bread is better. Order nine still checks the nearest stack.');
    else L.push('Vessari grain is gone from the Docks, and bread costs more. The back stacks were still sold. The bread is still sour.');
    L.push('Ines Vale found a note pushed under the door of Vale Books, in Eudora’s hand and dated after the fire: "Ines: I am safe. Tell no one where I am until the Steward has answered for the oil. E."');
    return L.join(' ');
  },
  orenClosing() {
    const f = df('finding');
    const s = f === 'sound' ? (df('sampleDone') ? 'Two in twenty, and the full count came out one in nine. A fair twenty came close.' : 'The full count came out one in nine, mostly at the back. Somebody should have counted sooner.') : f === 'banned' ? 'We let a count nobody checked ban a whole people’s grain.' + (G.S.history.m1 && !G.m1('votePassed') ? ' Again.' : '') : 'Better than nothing.';
    return s + ' ...And Eudora. Dated after the fire, {name}. She’s alive. She’s alive, and she’s hiding.';
  },
  ending() { return { sound: 'sound', patched: 'patched', banned: 'banned' }[df('finding')] || 'patched'; },
  copyLine() { return 'Recommendation: ' + (df('concl') || '—') + ' | Finding: ' + (df('finding') || '—') + ' | Puzzles solved: ' + ['sample', 'rate', 'fairtest'].filter((k) => G.S.lg && G.S.lg[k]).length; },
  endInfo() {
    const E = { sound: ['An Honest Count', 'The back stacks are pulled, the sample is fair, and Vessari grain stays.'],
      patched: ['Half Measures', 'Some of the trouble is dealt with. Some of it isn’t.'],
      banned: ['The Wrong Ban', 'Vessari grain is banned, and the bread is still sour.'] }[M5.ending()];
    const L = [];
    L.push('The Arbiter’s ruling: ' + M5.verdict().line);
    L.push(M5.weekLater());
    L.push(G.S.trust >= 7 ? 'Dockers wave you onto the quay like one of their own.' : G.S.trust >= 4 ? 'The Docks are still deciding what to make of you.' : 'The Docks don’t trust you yet.');
    const again = [];
    if (!df('sampleShown')) again.push('Twenty sound sacks from the front row say little about the back. Try picking your own twenty by lot.');
    if (!df('rateShown')) again.push('Thirty of forty sounds damning until you ask how much of Lowmarket’s bread is Vessari grain. The Tide Mill knows.');
    if (!df('testShown')) again.push('Complaints fell after the drying, but something else changed that week. A fair test can tell them apart.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: MODS[6] ? 'Mission 6, the Academy Fire: Eudora is alive.' : 'Mission 6, the Academy Fire, comes next: Eudora is alive. It is not in this build yet. Your save keeps everything you have done.' };
  },
};
MODS[5] = M5;
