/* Lantern of Reason — Mission 7: The Common House
   One purse of 1,200 crowns and four claims that don't fit: the Academy library (Oren's hope), Lowmarket's failing drains, the
   granary wall, the Warden's fire stores. Core lessons: scarcity and trade-offs (name what your choice costs), state the other side's
   case at its strongest before answering it, separate what is true from what matters most, and ask who checks the money.
   Several recommendations are defensible value choices; the game grades honesty, arithmetic and accountability, not which value wins.
   The budget board is graded by LOGIC.right ('budget') in content.js. */

Object.assign(SPEAKERS, {});

const PURSE = { purse: 1200, costs: { drains: 650, library: 700, wall: 300, fire: 250, libstart: 250 }, interest: 0.1 };

Object.assign(CLUES, {
  c_purse: { name: 'The Common Purse', short: '1,200 crowns this year, published for the first time. Next year’s is expected to be the same. Guild loans to the city cost ten in the hundred a year.',
    text: 'Auditor Quist’s published accounts: the Common Purse holds 1,200 crowns this year, from the hearth tax and harbor dues. Next year’s is expected to be the same. Guild loans to the city cost ten in the hundred a year.',
    bears: [['"Borrow, and do everything"', 'next year’s purse is no bigger'], ['Whose money it is', 'everyone’s: hearth tax and harbor dues']] },
  c_survey: { name: 'Tamsin’s drain survey', short: 'Two of Lowmarket’s old drains are cracked like the one over the Harbor cistern was. One will go this winter or next. 650 crowns for both.',
    text: 'Tamsin Rook surveyed every drain in Lowmarket: two are cracked the way the drain over the Harbor cistern was. One of them will fail this winter or next; she can’t say which winter. Sealing both: 650 crowns. Tamsin would lead the work, and says so.',
    bears: [['The drains’ claim', 'a real risk, on an expert’s survey'], ['How urgent', 'this winter or next']] },
  c_library: { name: 'Oren’s library inventory', short: 'Of 4,000 volumes, 2,600 burned. Copies of 1,100 exist elsewhere: 700 crowns to copy them over three years. 1,500 are gone for good.',
    text: 'Oren’s inventory of the Academy library: of 4,000 volumes, 2,600 burned. Copies of 1,100 survive in Vessari and inland libraries; copying them costs 700 crowns over three years. The other 1,500 are gone for good. The 300 most fragile copies could be done first, for 250.',
    bears: [['The library’s claim', 'real, and partly irreplaceable'], ['A smaller start', '250 crowns for the 300 most fragile']] },
  c_wall: { name: 'Gorran’s estimate', short: 'The granary’s north wall: 300 crowns, and this winter’s grain stays dry.',
    text: 'Gorran: repointing the granary’s north wall costs 300 crowns. Leave it, and the back stacks will be damp again by spring.',
    bears: [['The granary’s claim', 'cheap, and the cost of waiting is known']] },
  c_fire: { name: 'The Warden’s fire stores', short: 'Stores outside every paper building: 250 crowns. Since order fourteen, most still keep oil inside.',
    text: 'Warden Brede: fire stores outside every paper building on the hill would cost 250 crowns. Since order fourteen, every Academy and council building has kept its oil inside, and most still do.',
    bears: [['The fire stores’ claim', 'the risk that burned the Archive is still there']] },
  c_tax: { name: 'Sabine on the hearth tax', short: 'Every hearth pays one crown a year, on the hill and in Lowmarket alike. Lowmarket has 900 hearths.',
    text: 'Sabine: the hearth tax is one crown a year per hearth, the same on the hill as in Lowmarket. Lowmarket has nine hundred hearths. Nine hundred of the purse’s crowns come from Lowmarket.',
    bears: [['"The drains are Lowmarket’s affair"', 'Lowmarket pays into the same purse']] },
});
const C7_ORDER = ['c_purse', 'c_survey', 'c_library', 'c_wall', 'c_fire', 'c_tax'];

Object.assign(NOTES, {
  steelman: { kind: 'Move', title: 'State their case at its strongest',
    body: 'Before you answer someone, say their case the way they would want it said, with its best evidence and the history that gives it force. If they wouldn’t sign your version, you are answering someone else.' },
  tradeoff: { kind: 'Move', title: 'Say what your choice costs',
    body: 'When there isn’t enough for everything, every choice gives something up. Name the loss out loud. A plan that pretends to cost nothing is either hiding the cost or moving it to next year.' },
  accountable: { kind: 'Move', title: 'Ask who checks',
    body: 'A promise about public money is worth what the checking is worth. Ask who will see the accounts, how often, and who they answer to.' },
});
notesFrom(7, 'steelman', 'tradeoff', 'accountable');

const ch7 = (id) => G.has(id), cf = (k) => G.f(k);

Object.assign(NODES, {
  'm7.intro.1': { sp: 'oren', t: 'The Common House. Anyone in Aster can speak here, if they wait their turn. Tonight everyone wants the same twelve hundred crowns.', next: 'm7.intro.2' },
  'm7.intro.2': { sp: 'oren', t: 'Arbiter Tessaly is speaker tonight. Auditor Quist has the accounts at the east table. Hale and Tamsin by the west wall, Master Sallow by the east.', fx: () => G.set('introDone'), end: true },

  'm7.tess.1': { sp: 'tessaly', t: 'The Common House meets at the evening bell to settle the Common Purse. Four claims, one purse. I’ll call on you to speak for nobody in particular, student. People have started to trust you to say what’s true.', fx: () => G.set('metTess7'), next: 'm7.tess.hub' },
  'm7.tess.hub': { sp: 'tessaly', t: 'Ready when you are.',
    ch: [
      { id: 'ready', t: 'I’m ready. Open the House.', go: 'm7.tess.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm7.tess.confirm': { sp: 'narr', t: 'Once the House sits, there’s no more talking in corners. Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Open the House.', go: 'm7.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  'm7.quist.1': { sp: 'quist', t: 'The Common Purse, published for the first time: twelve hundred crowns, from the hearth tax and harbor dues. Next year’s will be the same. And the guilds lend to the city at ten in the hundred, if anyone suggests borrowing.', fx: () => { G.set('metQuist7'); G.clue('c_purse'); }, next: 'm7.quist.hub' },
  'm7.quist.hub': { sp: 'quist', t: 'The board is chalked with every claim.',
    ch: [
      { id: 'board', if: () => !cf('budgetDone'), t: 'Show me which packages fit.', go: 'm7.quist.b' },
      { id: 'leave', t: 'Thank you, Auditor.', go: null },
    ] },
  'm7.quist.b': { sp: 'quist', t: 'Drains 650. Library 700, or 250 to start on the most fragile books. Granary wall 300. Fire stores 250. Half a drain seals nothing, so a package has to pay in full for whatever it starts.', fx: () => G.openLogic('budget'), end: true },

  'm7.tamsin.1': { sp: 'tamsin', t: () => 'I surveyed every drain in Lowmarket this month. Two street drains, away from the harbor, are cracked the way the one over the Harbor cistern was. ' + (G.mh(2, 'levyShown') ? 'The Harbor Levy goes to the harbor waterworks now, and these drains aren’t part of them.' : 'The Harbor Levy still goes into the general purse, so it’s already inside the twelve hundred.') + ' One goes this winter or next; I can’t tell you which winter. Six hundred and fifty for both.', fx: () => { G.set('metTamsin7'); G.clue('c_survey'); },
    ch: [
      { id: 'stake', t: 'You’d be paid to do the work.', go: 'm7.tamsin.s',
        why: { tone: 'good', t: 'A fair thing to ask an expert with a stake. Her answer, an open survey anyone can check, is the right kind.' } },
      { id: 'leave', t: 'Thank you.', go: null },
    ] },
  'm7.tamsin.s': { sp: 'tamsin', t: 'I would, and I’ve said so. My survey’s open. Have anyone you like check it.', fx: () => G.note('expert', 'Tamsin Rook’s drain survey: she would be paid to do the work, said so, and opened the survey to anyone who wanted to check it.'), end: true },

  'm7.oren.lib': { sp: 'oren', t: 'Here. The library inventory; I did it myself. Four thousand volumes. Twenty-six hundred burned. Eleven hundred can be copied from other libraries, seven hundred crowns over three years. Fifteen hundred are gone for good.', fx: () => { G.set('orenAsked'); G.clue('c_library'); }, next: 'm7.oren.ask' },
  'm7.oren.ask': { sp: 'oren', t: 'You’ll speak for the library tonight, won’t you? It’s everything Eudora built.',
    ch: [
      { id: 'honest', t: 'I’ll argue for what I think is right. I’m not sure yet that’s the library.', go: 'm7.oren.h', fx: () => G.set('orenHonest'),
        why: { tone: 'good', t: 'Honest, and it costs you something now instead of more later.' } },
      { id: 'promise', t: 'I promise.', go: 'm7.oren.p', fx: () => { G.set('orenPromised'); G.bond(1); },
        why: { tone: 'bad', t: 'You promised a conclusion before you’d weighed the claims. If the evidence points elsewhere, you’ll have to break it.' } },
      { id: 'dodge', t: 'Let’s see what the evidence says.', go: 'm7.oren.d',
        why: { tone: 'ok', t: 'True, and a little slippery. He asked what you’d do, not what the evidence says.' } },
    ] },
  'm7.oren.h': { sp: 'oren', t: '...That’s fair. That’s what she’d say. It still stings.', end: true },
  'm7.oren.p': { sp: 'oren', t: 'Thank you. I knew you would.', end: true },
  'm7.oren.d': { sp: 'oren', t: 'That’s not an answer. But all right.', end: true },

  'm7.sallow.1': { sp: 'sallow', t: 'The library is this city’s memory. The drains are Lowmarket’s affair. Let Lowmarket pay for them.',
    lantern: { words: ['Lowmarket’s affair'], note: 'Is it? Who pays into the Common Purse?' },
    ch: [
      { id: 'who', lan: true, t: 'Who pays into the Common Purse, Master?', go: 'm7.sallow.w' },
      { id: 'leave', t: 'We’ll hear it tonight.', go: null },
    ] },
  'm7.sallow.w': { sp: 'sallow', t: 'Everyone, I suppose. Lowmarket rather less than the hill, I’d imagine.', fx: () => G.set('askedWhoPays'), end: true },
  'm7.sabine.1': { sp: 'sabine', t: 'Hearth tax: one crown a year per hearth, the same on the hill as in Lowmarket. Lowmarket has nine hundred hearths. Don’t let anyone tell you we don’t pay in.', fx: () => G.clue('c_tax'), end: true },
  'm7.gorran.1': { sp: 'gorran', t: 'The granary’s north wall. Three hundred crowns, and this winter’s grain stays dry. Leave it, and we’re back on the quay with sour bread by spring.', fx: () => G.clue('c_wall'), end: true },
  'm7.warden.1': { sp: 'warden', t: 'Fire stores outside the paper buildings: two hundred and fifty. Since order fourteen, every Academy and council building keeps its oil inside. Most still do. I’ve said it before.', fx: () => G.clue('c_fire'), end: true },
  'm7.hale.1': { sp: 'hale', t: () => (G.mh(6, 'finding') === 'clamor' ? 'The Academy blamed us for its own fire, and now it wants Lowmarket’s water money for books.' : G.mh(6, 'eudoraPublic') ? 'Your master stood up and said she was wrong about us. I didn’t think I’d live to see it. ...I’m still asking for the drains.' : 'Student.') + ' Two drains like the one that sickened Lowmarket are failing. I’ll say so tonight.', fx: () => G.set('metHale7'), end: true },
  'm7.pen.1': { sp: 'penhallow', t: () => (G.mh(4, 'finding') === 'withdrawn' ? 'Penhallow, for the Treasury. The Treasurer is waiting to be heard by the full council, so I speak for us tonight.' : 'Penhallow, for the Treasury.') + ' I’ll suggest tonight that we needn’t choose: borrow against next year.',
    lantern: { words: ['borrow against next year'], note: 'Borrowing isn’t new money. It’s next year’s, plus whatever it costs to borrow.' },
    ch: [
      { id: 'cost', lan: true, t: 'Borrowed from whom, and at what cost?', go: 'm7.pen.c' },
      { id: 'leave', t: 'I see.', go: null },
    ] },
  'm7.pen.c': { sp: 'penhallow', t: 'From the guilds. Ten in the hundred, a year. And next year’s purse would be... smaller, by all of it. I hadn’t put it that way.', fx: () => { G.set('penCost'); G.note('tradeoff', 'Penhallow suggested borrowing so the city needn’t choose. Borrowed money is next year’s money, plus ten in the hundred.'); }, end: true },
  'm7.exit': { sp: 'oren', t: 'Not before the House has sat.', end: true },

  /* ===== The Common House ===== */
  'm7.c.0': { ckpt: true, sp: 'narr', crowd: true, t: 'The evening bell. The Common House is full to the doors: hill and Lowmarket, guild and Academy, on the same benches. Arbiter Tessaly in the speaker’s chair, Auditor Quist with the accounts.', next: 'm7.c.1' },
  'm7.c.1': { sp: 'tessaly', crowd: true, t: 'One purse, twelve hundred crowns, four claims: the Academy library, Lowmarket’s drains, the granary wall, the Warden’s fire stores. They don’t all fit. Master Sallow.', next: 'm7.c.2' },
  'm7.c.2': { sp: 'sallow', crowd: true, t: 'The library is this city’s memory. Without it there is no Academy. The drains are Lowmarket’s affair. Let Lowmarket pay for them.',
    ch: [
      { id: 'show', present: true },
      { id: 'concede', t: 'The library matters; I won’t pretend otherwise. Whether the drains are only Lowmarket’s affair is a separate question.', go: 'm7.c.3', fx: () => { G.crowd(4); G.note('distinguish', 'At the Common House, Master Sallow: the library is the city’s memory, and the drains are Lowmarket’s affair. You granted the first and separated it from the second.'); },
        why: { tone: 'ok', t: 'You granted what’s true and pulled apart the two claims he’d tied together. Showing who pays into the purse would settle the second.' } },
      { id: 'attack', t: 'You’d let Lowmarket rot for your books.', go: 'm7.c.3', fx: () => { G.crowd(5); G.trust(-1); },
        why: { tone: 'bad', t: 'Half the House cheered. But it answers his worst motive, not his argument, and the library’s claim is real.' } },
      { id: 'agree', t: 'Fair. Lowmarket should see to its own drains.', go: 'm7.c.3', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Lowmarket pays into the same purse as the hill. "Their affair" quietly takes their money and gives them nothing for it.' } },
    ] },
  'm7.c.2t': { sp: 'you', crowd: true, t: 'Every hearth pays the same crown into the Common Purse, on the hill and in Lowmarket. Nine hundred of those crowns come from Lowmarket. The drains are the city’s affair, paid for by the city.', next: 'm7.c.2r' },
  'm7.c.2r': { sp: 'tessaly', crowd: true, t: 'Noted. The purse is everyone’s.', fx: () => G.set('taxShown'), next: 'm7.c.3' },

  'm7.c.3': { sp: 'hale', crowd: true, t: 'Two drains like the one that sickened Lowmarket are cracked and failing. Tamsin Rook surveyed them. People die of bad water. Nobody dies waiting a year for books.', next: 'm7.c.3s' },
  'm7.c.3s': { key: true, sp: 'tessaly', crowd: true, t: 'Before you answer the Councilor, student, put his case in its strongest form.',
    ch: [
      { id: 'steel', t: 'Two drains like the one that sickened Lowmarket are failing, on an expert’s survey. Bad water can kill; a year’s wait for books costs knowledge, not lives. And Lowmarket went years without the waterworks money it was promised.', go: 'm7.c.3h',
        fx: () => { G.set('steelman'); G.crowd(6); G.trust(1); G.note('steelman', 'At the Common House you stated Councilor Hale’s case for the drains at its strongest, with the expert survey and the years of broken promises, before answering it.'); },
        why: { tone: 'good', t: 'You stated his case as he would want it stated, including the history that gives it force. Whatever you say next, he knows you heard him.' } },
      { id: 'straw', t: 'The Councilor wants every crown in the purse for Lowmarket, and the Academy and its library left in ashes for good. Lowmarket first, and nobody else.', go: 'm7.c.3x', fx: () => { G.crowd(4); G.trust(-1); G.note('straw', 'At the Common House, asked to state Hale’s case at its strongest, you made it more extreme than he did.'); },
        why: { tone: 'bad', t: 'He asked for the drains, not every crown. Making his case more extreme than it is, then answering that, is a straw man.' } },
      { id: 'weak', t: 'The Councilor has never liked the Academy, and his case for the drains is really a case against the library, dressed up as a case about water.', go: 'm7.c.3x', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'That’s about him, not his case. His case was about drains and lives.' } },
    ] },
  'm7.c.3h': { sp: 'hale', crowd: true, t: 'That’s my case. ...Better than I made it.', next: 'm7.c.3b' },
  'm7.c.3x': { sp: 'hale', crowd: true, t: 'That isn’t what I said.', next: 'm7.c.3b' },
  'm7.c.3b': { sp: 'tessaly', crowd: true, t: 'And your answer to it?',
    ch: [
      { id: 'weigh', t: 'It’s a strong case: bad water can kill, and books can’t. The library’s loss is real too: what can still be copied waits on this money. Which matters more is a value choice, and I’ll make it in the open.', go: 'm7.c.4',
        fx: () => { G.crowd(4); G.note('factvalue', 'At the Common House: both claims were true. The drains are a risk to life; the library’s loss is real. Which matters more was a value choice, made in the open.'); },
        why: { tone: 'good', t: 'Both claims are true. Which matters more is a value choice, and you made it in the open instead of pretending one side had no case.' } },
      { id: 'drains', t: 'He’s right, and that settles it: lives come before books. The library can wait.', go: 'm7.c.4', fx: () => G.crowd(3),
        why: { tone: 'ok', t: 'A defensible choice. You skipped saying what the library loses by waiting, which is the cost of choosing.' } },
      { id: 'library', t: 'Books are the city’s future, and fifteen hundred are already lost. The library comes first; the drains have held this long.', go: 'm7.c.4', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'A value you’re entitled to hold. But you didn’t answer his point about lives, and "they’ve held this long" is no reason they’ll hold this winter. The House noticed.' } },
    ] },

  'm7.c.4': { sp: 'penhallow', crowd: true, t: 'If I may: there’s no need to choose. The Treasury can borrow seven hundred crowns against next year’s purse and do everything this year.',
    lantern: { words: ['no need to choose'], note: 'Borrowing isn’t more money. It’s next year’s money, plus the cost of borrowing.' },
    ch: [
      { id: 'show', present: true },
      { id: 'cost', lan: true, t: 'Borrowing isn’t more money. It’s next year’s, with interest on top.', go: 'm7.c.5', fx: () => { G.crowd(4); G.note('tradeoff', 'At the Common House, Penhallow offered to borrow so nobody had to choose. Borrowing moves the choice to next year and makes it harder.'); },
        why: { tone: 'ok', t: 'Exactly the catch. The published accounts would show the House what it costs.' } },
      { id: 'yes', t: 'Then let’s do everything!', go: 'm7.c.5', fx: () => { G.crowd(8); G.trust(-1); },
        why: { tone: 'bad', t: 'The loudest cheer of the night. But the choice hasn’t gone away; it has moved to next year, with ten in the hundred on top.' } },
    ] },
  'm7.c.4p': { sp: 'you', crowd: true, t: 'The published accounts: next year’s purse is the same twelve hundred. Borrow seven hundred at ten in the hundred, and next year starts seven hundred and seventy crowns down. Borrowing doesn’t end the choice. It makes next year’s harder.', next: 'm7.c.4r' },
  'm7.c.4r': { sp: 'quist', crowd: true, t: 'Correct, and in the accounts for anyone to check. Noted.', fx: () => G.set('borrowShown'), next: 'm7.c.5' },

  'm7.c.5': { sp: 'quist', crowd: true, t: 'Whatever this House chooses: how will it know the money was spent as promised?',
    ch: [
      { id: 'board', t: () => 'Monthly accounts, posted where anyone can read them' + (G.mh(1, 'rebuild') === 'board' ? ', the way the Case Board posts counts in Lowmarket' : G.mh(1, 'promisedBoard') ? ', the way Sabine posted her case counts' : '') + '. And an Auditor who answers to this House, not to the Treasury.', go: 'm7.c.6',
        fx: () => { G.set('accountable'); G.crowd(5); G.trust(1); G.note('accountable', 'At the Common House you asked for monthly public accounts and an Auditor answerable to the House.'); },
        why: { tone: 'good', t: 'A promise about public money is worth what the checking is worth. You made the checking public and gave it someone to answer to.' } },
      { id: 'treasury', t: 'The Treasury will report its spending to the council each year, as usual, and the council can ask questions whenever it’s worried.', go: 'm7.c.6', fx: () => G.trust(-1),
        why: { tone: 'bad', t: '"As usual" is how order fourteen stayed in force after a warden’s warning.' } },
      { id: 'trust', t: 'At some point we have to trust the people we choose to spend it honestly. Checking every crown would cost more than it saves.', go: 'm7.c.6',
        why: { tone: 'ok', t: 'We do. Trust is easier to give when it can be checked.' } },
    ] },

  'm7.c.6': { key: true, sp: 'tessaly', crowd: true, t: 'Then: what do you recommend to the House?',
    ch: [
      { id: 'health', t: 'The drains, the granary wall and the fire stores: twelve hundred crowns. The library waits a year, and that is a real loss. I won’t pretend it isn’t.', go: 'm7.c.rule',
        fx: () => { G.set('concl', 'health'); G.crowd(6); G.note('tradeoff', 'Your recommendation: the drains, the granary wall and the fire stores. You said plainly that the library would wait, and that this was a real loss.'); },
        why: () => cf('steelman') ? { tone: 'good', t: 'It fits the purse, pays in full for what it starts, and names its cost. A defensible choice, honestly made.' } : { tone: 'ok', t: 'It fits the purse and names its cost. The House would have trusted it more if you had shown you’d heard the other side.' } },
      { id: 'library', t: 'The library and the granary wall, with two hundred kept back for the drains if one fails. The drains wait a year, at the risk Tamsin has told us plainly.', go: 'm7.c.rule',
        fx: () => { G.set('concl', 'library'); G.crowd(4); G.note('tradeoff', 'Your recommendation: the library and the granary wall, with a reserve. You said plainly that the drains would wait a year, at a risk.'); },
        why: () => cf('steelman') ? { tone: 'good', t: 'A different value choice from Hale’s, made in the open: it fits, it pays for what it starts, it keeps a reserve and names the risk.' } : { tone: 'ok', t: 'It fits and names the risk. You hadn’t shown the House you’d heard the drains’ case first.' } },
      { id: 'start', t: 'The drains and the granary wall now, and two hundred and fifty to begin copying the library’s most fragile books. The fire stores wait a year.', go: 'm7.c.rule',
        fx: () => { G.set('concl', 'start'); G.crowd(6); G.note('tradeoff', 'Your recommendation: the drains, the granary wall, and a start on the library’s most fragile books. You said plainly that the fire stores would wait.'); },
        why: () => cf('steelman') ? { tone: 'good', t: 'It fits, finishes what it starts, and names what waits. A defensible choice, honestly made.' } : { tone: 'ok', t: 'It fits and names what waits. Showing you’d heard Hale’s case first would have carried the House further.' } },
      { id: 'both', t: 'The drains and the library both: lives and the city’s memory. The purse is a little short, but we’ll find the rest during the year.', go: 'm7.c.rule', fx: () => { G.set('concl', 'both'); G.crowd(8); G.trust(-1); },
        why: { tone: 'bad', t: 'That’s 1,350 crowns from a purse of 1,200. "We’ll find the rest" is a promise with nothing behind it.' } },
      { id: 'even', t: 'Three hundred crowns to each of the four claims, so that every part of the city gets something from a purse every part of it pays into.', go: 'm7.c.rule', fx: () => { G.set('concl', 'even'); G.crowd(5); },
        why: { tone: 'bad', t: 'It sounds fair, but crowns pay for jobs, not claims. Three hundred finishes the wall and the fire stores and starts the library, but it’s less than one drain costs: neither drain is sealed, and Lowmarket’s health is the claim left undone.' } },
    ] },
  'm7.c.rule': { sp: 'tessaly', crowd: true, t: () => M7.rule(), next: 'm7.c.after' },
  'm7.c.after': { sp: 'oren', crowd: true, t: () => M7.orenLine(), fx: () => M7.orenCost(), next: 'm7.epi' },
  'm7.epi': { ckpt: true, sp: 'narr', t: 'A season later.', next: 'm7.epi.1' },
  'm7.epi.1': { sp: 'narr', t: () => M7.later(), next: 'm7.epi.oren' },
  'm7.epi.oren': { sp: 'oren', t: () => M7.orenClosing(), next: 'm7.epi.end' },
  'm7.epi.end': { sp: 'narr', t: 'End of Mission 7: The Common House.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm7.c.2': {
    pool: C7_ORDER, then: 'm7.c.3',
    claim: 'Master Sallow: the drains are Lowmarket’s affair; let Lowmarket pay for them.',
    retort: { sp: 'sallow', t: 'And what has that to do with who pays?' },
    ok: {
      c_tax: { tier: 'strong', go: 'm7.c.2t', fx: () => { G.crowd(8); G.trust(1); G.note('distinguish', 'Master Sallow: the drains are Lowmarket’s affair. Lowmarket’s nine hundred hearths pay the same tax into the same purse.'); },
        why: { tone: 'good', t: 'You showed whose money it is. "Their affair" can’t stand when they pay into the same purse.' } },
      c_purse: { tier: 'partial', fx: () => G.crowd(3), say: 'The Common Purse is the hearth tax and harbor dues: everyone’s money, not the hill’s.',
        reply: { sp: 'sallow', t: 'And Lowmarket’s share of it is small.' },
        why: { tone: 'ok', t: 'Right that it’s common money; Sallow claims Lowmarket pays little. What each district pays would settle it.' } },
      c_survey: { tier: 'partial', fx: () => G.crowd(4), say: 'Two of Lowmarket’s drains are failing. Bad water doesn’t stay in one district.',
        reply: { sp: 'sallow', t: 'Then Lowmarket should mend them.' },
        why: { tone: 'ok', t: 'It shows the drains are urgent, not who should pay. Who pays into the purse would.' } },
    },
    miss: {
      c_library: { t: 'The inventory supports the library’s claim, which Sallow already makes. It doesn’t touch "Lowmarket’s affair."' },
      c_wall: { t: 'The granary wall is a different claim.' },
      c_fire: { t: 'The fire stores are a different claim.' },
    },
  },
  'm7.c.4': {
    pool: C7_ORDER, then: 'm7.c.5',
    claim: 'Penhallow: borrow seven hundred against next year, and do everything now.',
    retort: { sp: 'penhallow', t: 'I don’t see how that bears on borrowing.' },
    ok: {
      c_purse: { tier: 'strong', go: 'm7.c.4p', fx: () => { G.crowd(8); G.trust(1); G.note('tradeoff', 'Penhallow offered to borrow 700. The published accounts showed next year’s purse no bigger: 770 down before it began.'); },
        why: { tone: 'good', t: 'You turned "no need to choose" into numbers the House could check.' } },
    },
    miss: {
      c_survey: { t: 'The survey is about the drains, not about borrowing.' },
      c_library: { t: 'The inventory is about the library, not about borrowing.' },
      c_wall: { t: 'The wall estimate doesn’t touch borrowing.' },
      c_fire: { t: 'The fire stores don’t touch borrowing.' },
      c_tax: { t: 'Who pays in doesn’t touch what borrowing costs.' },
    },
  },
});
synthPresent();

const M7_LOGIC = {
  budget: { type: 'budget', title: 'Quist’s board', purse: PURSE.purse, costs: PURSE.costs,
    intro: 'The Common Purse holds 1,200 crowns. Drains 650. Library 700, or 250 to start on the most fragile books. Granary wall 300. Fire stores 250. Choose every package that fits the purse and pays in full for whatever it starts.',
    statements: [
      { id: 'a', t: 'The drains, the granary wall and the fire stores.', alloc: { drains: 650, wall: 300, fire: 250 }, why: 'Fits: 1,200 crowns, and everything it starts is paid for.' },
      { id: 'b', t: 'The library, the granary wall and the fire stores.', alloc: { library: 700, wall: 300, fire: 250 }, why: 'Doesn’t fit: 1,250 crowns, fifty over the purse.' },
      { id: 'c', t: 'The drains and the library.', alloc: { drains: 650, library: 700 }, why: 'Doesn’t fit: 1,350 crowns.' },
      { id: 'd', t: 'The library and the granary wall, with the rest kept in reserve.', alloc: { library: 700, wall: 300 }, why: 'Fits: 1,000 crowns, with 200 left over.' },
      { id: 'e', t: 'Three hundred crowns to each of the four.', alloc: { drains: 300, library: 300, wall: 300, fire: 300 }, why: 'Doesn’t fit the work: 1,200 crowns, but three hundred seals neither drain and starts a library it can’t finish.' },
      { id: 'f', t: 'The drains, the granary wall, and a start on the most fragile books.', alloc: { drains: 650, wall: 300, libstart: 250 }, why: 'Fits: 1,200 crowns, and everything it starts is paid for.' },
    ],
    yes: 'Fits', no: 'Doesn’t fit', checkLabel: 'Add them up', solvedLine: 'Exactly the packages that fit. Choosing between them isn’t arithmetic.', tooFew: 'Every package you chose fits. Another one does too.',
    opened: 'Quist chalks the three packages that fit and draws a line under them. "Now choose between them. That part isn’t arithmetic."', goLabel: 'Back to the hall',
    done() { lgDone('budget'); G.set('budgetDone'); G.note('tradeoff', 'Quist’s board: three packages fit the purse and pay in full for what they start. Each leaves something waiting.'); } },
};

const M7 = {
  n: 7, prefix: 'm7.', map: 'commonhouse', start: { x: 12, y: 15, dir: 'u' }, daylight: false, purse: false,
  introLast: 'Go to the Common House',
  get intro() {
    return [
      'The council has called a Common House: anyone in Aster may come and speak.',
      'One purse of twelve hundred crowns, and four claims on it: the Academy library, Lowmarket’s failing drains, the granary wall, and the Warden’s fire stores. They don’t all fit.',
      'Oren hasn’t said much on the way. He doesn’t need to.',
    ];
  },
  court: { pos: [12, 10], oren: [11, 10], label: 'The Common House, at the evening bell', meter: 'The House with you', lights: [[4, 6], [20, 6], [4, 13], [20, 13], [12, 5]] },
  crowdSpots: [[6, 13], [7, 14], [8, 13], [9, 14], [15, 13], [16, 14], [17, 13], [18, 14], [11, 14], [13, 14]],
  courtPos: { tess7: [12, 6], quist7: [14, 6], hale7: [9, 8], sallow7: [15, 8], tamsin7: [8, 9], pen7: [16, 9], sabine7: [7, 11], gorran7: [17, 11], warden7: [18, 10] },
  phaseToasts: ['', '', ''],
  playtestQ: 'In your own words: what did your recommendation give up, and why was that the right trade?',
  clueOrder: C7_ORDER,
  logic: M7_LOGIC,
  workbench: {},
  looks: {},
  buildMaps({ grid, fill, MAPS }) {
    const W = 24, H = 18, g = grid(W, H, 9);
    fill(g, 0, 0, 23, 0, 10); fill(g, 0, 0, 0, 17, 10); fill(g, 23, 0, 23, 17, 10); fill(g, 0, 17, 23, 17, 10); g[17][12] = 9;
    fill(g, 9, 6, 14, 12, 7);
    MAPS.commonhouse = { id: 'commonhouse', name: 'The Common House', W, H, g, B: [], dark: false };
  },
  ents: [
    { id: 'tess7', map: 'commonhouse', x: 12, y: 4, kind: 'npc', name: 'Arbiter Tessaly', look: 'tessaly', act: () => cf('metTess7') ? 'm7.tess.hub' : 'm7.tess.1' },
    { id: 'quist7', map: 'commonhouse', x: 18, y: 4, kind: 'npc', name: 'Auditor Quist', look: 'quist', act: () => cf('metQuist7') ? 'm7.quist.hub' : 'm7.quist.1' },
    { id: 'qboard', map: 'commonhouse', x: 19, y: 3, kind: 'notice', name: 'Quist’s board', act: () => cf('metQuist7') ? (cf('budgetDone') ? 'm7.quist.hub' : 'm7.quist.b') : 'm7.quist.1' },
    { id: 'hale7', map: 'commonhouse', x: 3, y: 8, kind: 'npc', name: 'Councilor Hale', look: 'hale', act: () => 'm7.hale.1' },
    { id: 'tamsin7', map: 'commonhouse', x: 4, y: 6, kind: 'npc', name: 'Tamsin Rook', look: 'tamsin', act: () => 'm7.tamsin.1' },
    { id: 'sallow7', map: 'commonhouse', x: 20, y: 8, kind: 'npc', name: 'Master Sallow', look: 'sallow', act: () => 'm7.sallow.1' },
    { id: 'pen7', map: 'commonhouse', x: 16, y: 8, kind: 'npc', name: 'Penhallow', look: 'penhallow', act: () => 'm7.pen.1' },
    { id: 'sabine7', map: 'commonhouse', x: 6, y: 14, kind: 'npc', name: 'Sabine', look: 'sabine', act: () => 'm7.sabine.1' },
    { id: 'gorran7', map: 'commonhouse', x: 3, y: 12, kind: 'npc', name: 'Gorran', look: 'gorran', act: () => 'm7.gorran.1' },
    { id: 'warden7', map: 'commonhouse', x: 20, y: 12, kind: 'npc', name: 'Warden Brede', look: 'warden', act: () => 'm7.warden.1' },
    { id: 'cbench1', map: 'commonhouse', x: 6, y: 10, kind: 'bench', nointer: true },
    { id: 'cbench2', map: 'commonhouse', x: 17, y: 10, kind: 'bench', nointer: true },
    { id: 'cdoor', map: 'commonhouse', x: 12, y: 17, kind: 'exit', name: 'The doors', solid: false, act: () => 'm7.exit' },
  ],
  placeOf(id) {
    const P = [['m7.tess', 'Arbiter Tessaly'], ['m7.quist', 'Auditor Quist'], ['m7.oren', 'Oren'], ['m7.tamsin', 'Tamsin Rook'], ['m7.pen', 'Penhallow'], ['m7.lg', 'Quist’s board'], ['m7.c', 'The Common House'], ['m7.epi', 'A season later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Common House';
  },
  startTrust() { const h = G.S.history; const t = h.m6 && h.m6.trust != null ? h.m6.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 35 + (G.mh(6, 'eudoraPublic') ? 3 : 0) + (G.mh(6, 'finding') === 'clamor' ? -5 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return 0; },
  zone() { return null; },
  trigger() {
    if (cf('metQuist7') && !cf('orenAsked')) return 'm7.oren.lib';
    return null;
  },
  hint() {
    if (!cf('metTess7')) return pointTo('tess7', 'Arbiter Tessaly is in the speaker’s chair. Find out how the House will run.');
    if (!cf('metQuist7')) return pointTo('quist7', 'Auditor Quist has the accounts at the east table. How much is there, really?');
    if (!cf('budgetDone')) return pointTo('qboard', 'Quist’s board: which packages fit the purse, and pay in full for what they start?');
    if (!ch7('c_survey')) return pointTo('tamsin7', 'Tamsin Rook surveyed Lowmarket’s drains. What did she find?');
    if (!ch7('c_tax')) return pointTo('sabine7', 'Master Sallow says the drains are Lowmarket’s affair. Hear what Sabine has to say about that.');
    if (!ch7('c_wall') || !ch7('c_fire')) return pointTo(!ch7('c_wall') ? 'gorran7' : 'warden7', 'Gorran and the Warden have claims too. Hear them before you weigh anything.');
    if (!cf('penCost')) return pointTo('pen7', 'Penhallow has an idea about borrowing. Raise the lantern while he explains it.');
    return pointTo('tess7', 'I think we’re ready. Tell Arbiter Tessaly when you want the House to sit.');
  },
  tasks() {
    return [
      [cf('metTess7'), 'Find out how the House will run.'],
      [cf('budgetDone'), 'Find out what fits the purse.'],
      [ch7('c_survey') && ch7('c_library') && ch7('c_wall') && ch7('c_fire'), 'Hear every claim.'],
      [G.S.done, 'The Common House (tell Arbiter Tessaly when you’re ready).'],
    ];
  },
  pages() { return []; },
  verdict() {
    const c = cf('concl');
    if (c === 'both') return { finding: 'unkept', line: 'The House votes for the drains and the library both, 1,350 crowns from a purse of 1,200. The Treasury borrows the other hundred and fifty.' };
    if (c === 'even') return { finding: 'unkept', line: 'The House splits the purse four ways. The granary wall and the fire stores are finished. Neither drain is sealed.' };
    if (G.S.crowd < 50 || !cf('steelman')) return { finding: 'deadlock', line: 'The House can’t agree. The council takes the decision back, behind closed doors.' };
    return { finding: c, line: { health: 'The House votes for the drains, the granary wall and the fire stores. The library waits.', library: 'The House votes for the library and the granary wall, with two hundred crowns kept back for the drains.', start: 'The House votes for the drains, the granary wall, and a start on the library’s most fragile books.' }[c] + (cf('accountable') ? ' Accounts every month, on the Common House door.' : '') };
  },
  rule() { const v = M7.verdict(); G.set('finding', v.finding); return v.line; },
  libraryFunded() { return ['library', 'start'].includes(cf('concl')) || cf('finding') === 'deadlock' || cf('concl') === 'both'; },
  youFundedLibrary() { return ['library', 'start', 'both'].includes(cf('concl')); },
  orenCost() {
    if (cf('orenCostDone')) return; G.set('orenCostDone');
    if (M7.youFundedLibrary()) return;
    G.bond(cf('orenPromised') ? -3 : cf('orenHonest') ? -1 : -2);
    if (!G.hasNote('tradeoff')) G.note('tradeoff', 'Your recommendation left the library waiting. Oren felt it.');
  },
  orenLine() {
    if (cf('finding') === 'deadlock') return M7.youFundedLibrary() ? 'You argued for the library in the open. The council gave it the money behind closed doors. ...I’ll take it. I don’t like how.' : 'The council gave the library its money, behind closed doors. ...Not the way I wanted it, and not because of you.';
    if (cf('concl') === 'even') return cf('orenPromised') ? 'You promised the library. You gave it three hundred, like everyone else. ...That isn’t what you promised.' : 'Three hundred crowns. A few hundred books copied, and then it stops.';
    if (M7.libraryFunded()) return cf('concl') === 'start' ? 'Three hundred books. The most fragile ones. ...It’s a start. Thank you.' : 'The library. Thank you.';
    if (cf('orenPromised')) return 'You promised. ...I know why you didn’t. I still wish you hadn’t promised.';
    if (cf('orenHonest')) return 'You told me you might. You did. ...It still hurts. But I’d rather you were right than kind.';
    return 'The library waits. I’ll live.';
  },
  later() {
    const f = cf('finding'), L = [];
    if (f === 'health') L.push('By midwinter both drains are sealed, the granary wall is dry, and fire stores stand outside every paper building on the hill. The library waits; Oren has started a list of what to copy first.');
    else if (f === 'library') L.push('The copyists have begun. In the first frost, one of Tamsin’s two drains cracked; Lowmarket boiled its water until it was sealed and the water checked. Sealing it cost three hundred and twenty-five crowns: the reserve covered two hundred, and the rest came out of next year’s purse.' + (cf('accountable') ? ' Because the reserve was already set aside, and the accounts showed it, the drain was sealed within days, and nobody fell sick.' : ' It took a month to agree where the money would come from.'));
    else if (f === 'start') L.push('Both drains are sealed and the granary wall is dry. The copyists have begun on the three hundred most fragile books. The fire stores wait; the Warden has written to the council again.');
    else if (f === 'deadlock') L.push('Behind closed doors, the council gave the library its seven hundred and the granary its wall. Nobody explained why. Lowmarket noticed.');
    else L.push(cf('concl') === 'both' ? 'By midwinter the Treasury has borrowed a hundred and fifty crowns from the guilds. It must repay a hundred and sixty-five out of next year’s purse, before anyone has asked that purse for anything.' : 'The granary wall and the fire stores are done. Three hundred crowns bought most of one drain and sealed neither; one cracked in the frost. The library bought copies of a few hundred books, and stopped.');
    if (cf('accountable') && f !== 'deadlock') L.push('The accounts go up on the Common House door every month, and people read them.');
    L.push('In spring the council calls a Last Council, to decide whether the Academy is rebuilt at all. Hale will speak against it. He has asked that you speak too.');
    return L.join(' ');
  },
  orenClosing() {
    return M7.libraryFunded() ? 'The Last Council. Whether there’s an Academy at all. ...Hale asked for you by name. I don’t know whether that’s good.' : 'The Last Council. Whether there’s an Academy at all. I keep thinking about those fifteen hundred books. ...Hale asked for you by name.';
  },
  ending() { return cf('finding') || 'deadlock'; },
  copyLine() { return 'Recommendation: ' + (cf('concl') || '—') + ' | Finding: ' + (cf('finding') || '—') + ' | Stated Hale’s case: ' + (cf('steelman') ? 'yes' : 'no') + ' | Oren: ' + (!cf('orenAsked') ? 'not asked' : cf('orenPromised') ? 'promised' : cf('orenHonest') ? 'told the truth' : 'dodged'); },
  endInfo() {
    const E = { health: ['What It Costs', 'The drains, the wall and the fire stores. The library waits.'], library: ['The Long Memory', 'The library and the wall, with a reserve. The drains wait.'],
      start: ['A Start on Both', 'The drains, the wall, and the first of the books. The fire stores wait.'], deadlock: ['Behind Closed Doors', 'The House couldn’t agree, and the council decided without it.'],
      unkept: ['Promises Unkept', 'The House chose a plan that didn’t add up.'] }[M7.ending()];
    const L = [];
    L.push('The House: ' + M7.verdict().line);
    L.push(M7.later());
    L.push(G.S.trust >= 7 ? 'People from the hill and from Lowmarket both stop you to talk.' : G.S.trust >= 4 ? 'The House is still deciding what to make of you.' : 'The House doesn’t trust you yet.');
    const again = [];
    if (!cf('steelman')) again.push('When Tessaly asked for Hale’s case at its strongest, she meant the version he’d sign.');
    if (!cf('budgetDone')) again.push('Quist’s board shows which packages fit the purse before anyone argues about which is best.');
    if (!cf('accountable')) again.push('A promise about public money is worth what the checking is worth. Who will see the accounts?');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: MODS[8] ? 'Mission 8, the Last Council: whether the Academy is rebuilt at all.' : 'Mission 8, the Last Council, comes next. It is not in this build yet. Your save keeps everything you have done.' };
  },
};
MODS[7] = M7;
