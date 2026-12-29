/* Lantern of Reason — Mission 4: The Truth Vaults
   The Treasury vaults under the council hall. The council's Audit asks who is answerable for economy order fourteen (the oil in the
   Archive's stair) and whether the economy orders should stand. The vaults are guarded by the Liar's Watch (one clerk sworn to truth,
   one to falsehood) and by locks that open for sound conclusions. Core lessons: if / or / only if, forms that always hold,
   affirming the consequent, denying the antecedent, necessary versus sufficient, reasoning by cases.
   Every lock and Watch puzzle is graded by PROP / KK (content.js), not by hand-written keys. */

Object.assign(SPEAKERS, {
  quist: { n: 'Auditor Quist', c: '#b0c8b8' },
  penhallow: { n: 'Underclerk Penhallow', c: '#c8c0a8' },
  corra: { n: 'Corra, of the Watch', c: '#d8b0c8' },
  cobb: { n: 'Cobb, of the Watch', c: '#b0c0d8' },
  lock: { n: 'The lock', c: '#efe0b8' },
});

Object.assign(CLUES, {
  v_warden: { name: 'The Fire Warden’s letter', short: 'Before order fourteen went out, Warden Brede wrote: no oil in any building that holds paper, least of all a stair. Voss: "Noted. The order stands."',
    text: 'From Fire Warden Asha Brede to the Treasury, a week before order fourteen went out: "Lamp oil must not be stored in any building that holds paper, least of all in a stair. A stair carries fire upward, and it is often the only way out." In the margin, in the Treasurer’s hand: "Noted. The order stands. V."',
    bears: [['"The Treasury was never warned"', 'false: here is the warning, in its own files'], ['Whether oil in a stair was dangerous', 'a fire warden said so, beforehand']] },
  v_index: { name: 'The Treasury file index', short: 'Lists one letter from the Fire Warden, filed the month order fourteen went out, under "miscellaneous."',
    text: 'The Treasury’s file index lists one letter from the Fire Warden, filed the month order fourteen went out, under "miscellaneous." It doesn’t say what the letter was about.',
    bears: [['Whether the files hold a warning', 'something from the Fire Warden was filed; the index doesn’t say what']] },
  v_minutes: { name: 'The council minutes', short: 'Economy orders one to forty approved in a single vote, "read by title only."',
    text: 'Minutes of the council session last spring: "Economy orders one to forty, presented by the Treasurer. Approved in a single vote, read by title only."',
    bears: [['"Approved, so sound"', 'approved without being read']] },
  v_yearbook: { name: 'The Treasury year-book', short: 'Surplus 160 crowns: 120 of it this year’s Harbor Levy, moved into the general purse; all forty economy orders together saved 40.',
    text: 'The Treasury’s year-book for the year just closed: "Surplus: 160 crowns. Of which: 120, the year’s Harbor Levy, transferred to the general purse; savings from economy orders one to forty, 40."',
    bears: [['"The orders produced the surplus"', 'most of it came from the levy']] },
  v_delivery: { name: 'The underclerk’s delivery accounts', short: 'Order fourteen cut winter deliveries from six to one, saving 18 crowns a year.',
    text: 'Underclerk Penhallow’s accounts: order fourteen cut winter deliveries of oil, coal and candles from six to one, saving 18 crowns a year.',
    bears: [['What order fourteen saved', 'eighteen crowns a year'], ['"The orders produced the surplus"', 'this one, very little']] },
  v_order14: { name: 'Economy order fourteen', short: '"Each office shall store its winter oil, coal and candles on site, in any dry space." Drafted by Penhallow; directed by Voss.',
    text: 'Economy order fourteen: "To save on winter deliveries, each office shall store its winter supplies of lamp oil, coal and candles on site, in any dry space." Drafted: Penhallow, underclerk. Directed: Voss, Treasurer. Approved by the council in session.',
    bears: [['Who directed it', 'the Treasurer'], ['Where the oil could go', '"any dry space," stairs included']] },
});
const V_ORDER = ['v_warden', 'v_index', 'v_minutes', 'v_yearbook', 'v_delivery', 'v_order14'];

Object.assign(NOTES, {
  forms: { kind: 'Logic', title: 'Forms that always hold',
    body: 'If P then Q, and P: so Q. If P then Q, and not Q: so not P. P or Q, and not P: so Q. And "if P then Q" means the same as "if not Q, then not P." When an argument has one of these shapes, its form is fine. Check its premises instead.' },
  consequent: { kind: 'Pattern', title: 'Affirming the consequent', latin: 'affirming the consequent',
    body: '"If P then Q. Q. So P." It doesn’t follow: Q can be true for other reasons. If the orders worked, there would be a surplus; but a surplus can come from somewhere else.' },
  antecedent: { kind: 'Pattern', title: 'Denying the antecedent', latin: 'denying the antecedent',
    body: '"If P then Q. Not P. So not Q." It doesn’t follow: Q can happen without P. Oil by a boiler would be dangerous; that doesn’t make oil everywhere else safe.' },
  cases: { kind: 'Move', title: 'Suppose, then check',
    body: 'When you can’t see the answer, try each possibility in turn. If supposing it leads to a contradiction, rule it out. If only one possibility survives, that’s your answer.' },
});
notesFrom(4, 'forms', 'consequent', 'antecedent', 'cases');

const vh = (id) => G.has(id), vf = (k) => G.f(k);
const lgOpen = (k) => !!(G.S && G.S.lg && G.S.lg[k]);
const vS = (x) => ({ v: x }), vN = (x) => ({ not: x }), vI = (a, b) => ({ if: [a, b] }), vO = (a, b) => ({ or: [a, b] }), vA = (a, b) => ({ and: [a, b] });

Object.assign(NODES, {
  /* arrival */
  'm4.intro.1': { sp: 'oren', t: 'The Truth Vaults. Eudora said the Treasury built them so no clerk could be talked into opening a door. Only reasoned into it.', next: 'm4.intro.2' },
  'm4.intro.2': { sp: 'oren', t: 'Auditor Quist is by the west pillar. Treasurer Voss is by the far wall, and the nervous man to the east must be his underclerk. The two clerks at the inner door are the Watch.', fx: () => G.set('introDone'), end: true },

  /* Auditor Quist */
  'm4.quist.1': { sp: 'quist', t: 'Maren Quist, Auditor. The council asked me one question: who is answerable for economy order fourteen, and should the economy orders stand? I hear the Treasury at the evening bell, here, with the records to hand.', fx: () => G.set('metQuist'), next: 'm4.quist.2' },
  'm4.quist.2': { sp: 'quist', t: 'I ask two things of any argument. Do its steps hold? Are its facts true? The Treasurer is very good at the first.', next: 'm4.quist.hub' },
  'm4.quist.hub': { sp: 'quist', t: 'The Audit sits when you’re ready.',
    ch: [
      { id: 'orders', if: () => !vf('askedOrders'), t: 'What are the economy orders?', go: 'm4.quist.o' },
      { id: 'ready', if: () => vf('metVoss'), t: 'I’m ready. Begin the Audit.', go: 'm4.quist.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm4.quist.o': { sp: 'quist', t: 'Forty orders the council passed last spring to save money in a lean year. Fewer deliveries, fewer lamps, fewer inspections. The Treasurer drafted them; the council approved them.', fx: () => G.set('askedOrders'), next: 'm4.quist.hub' },
  'm4.quist.confirm': { sp: 'narr', t: 'Once the Audit sits, there’s no going back into the vaults. Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Begin the Audit.', go: 'm4.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  /* Treasurer Voss */
  'm4.voss.1': { sp: 'voss', t: () => (G.mh(2, 'levyShown') ? '{name}. You cost the general purse six hundred crowns at the Market Court. ' : 'The student advocate. ') + 'Order fourteen was one of forty, approved by the full council, and the forty saved this city money in a lean year. Had anyone warned the Treasury of danger, there would be a record of it in our files. There is none.',
    fx: () => G.set('metVoss'), next: 'm4.voss.hub' },
  'm4.voss.hub': { sp: 'voss', t: 'Well?',
    ch: [
      { id: 'files', if: () => !vf('vossFiles'), t: 'May I read the Treasury’s files?', go: 'm4.voss.f' },
      { id: 'surplus', if: () => !vf('heardSurplus'), t: 'Did the orders save much?', go: 'm4.voss.s' },
      { id: 'leave', t: 'Until the Audit, Treasurer.', go: null },
    ] },
  'm4.voss.f': { sp: 'voss', t: 'Anything you can reach. The files are behind the locks, and the locks are behind the Watch. That is the Treasury’s rule, and mine.', fx: () => G.set('vossFiles'), next: 'm4.voss.hub' },
  'm4.voss.s': { sp: 'voss', t: 'For the first time in ten years, the Treasury shows a surplus. If the orders work, there is a surplus. There is one. The orders work.',
    lantern: { words: ['The orders work'], note: 'A surplus after the orders is what you’d see if they worked. It’s also what you’d see if money came in from somewhere else.' },
    fx: () => G.set('heardSurplus'),
    ch: [
      { id: 'else', lan: true, t: 'Could the surplus have come from somewhere else?', go: 'm4.voss.e',
        fx: () => G.note('consequent', 'Treasurer Voss: if the orders work, there’s a surplus; there is one; so they work. A surplus could come from somewhere else.'),
        why: { tone: 'good', t: 'That’s the gap. His "if" runs from the orders to the surplus, not back. A surplus fits the orders working, and fits other money just as well.' } },
      { id: 'grant', t: 'Then the orders did their job.', go: 'm4.voss.hub',
        why: { tone: 'bad', t: 'If the orders worked, there’d be a surplus. That doesn’t make a surplus proof that they worked. Money can come from more than one place.' } },
      { id: 'leave', t: 'I see.', go: 'm4.voss.hub' },
    ] },
  'm4.voss.e': { sp: 'voss', t: 'Money is money, student. The year-book is in the vaults, if you can get to it.', next: 'm4.voss.hub' },

  /* Underclerk Penhallow */
  'm4.pen.1': { sp: 'penhallow', t: 'Penhallow. Underclerk. I... drafted the orders. All forty. The Treasurer said what to save, and I wrote it down.', fx: () => G.set('metPen'), next: 'm4.pen.hub' },
  'm4.pen.hub': { sp: 'penhallow', t: 'Was there something else?',
    ch: [
      { id: 'saved', if: () => !vh('v_delivery'), t: 'What did order fourteen save?', go: 'm4.pen.s' },
      { id: 'worry', if: () => !vf('penWorry'), t: 'Was anyone worried about storing oil inside?', go: 'm4.pen.w' },
      { id: 'leave', t: 'Thank you.', go: null },
    ] },
  'm4.pen.s': { sp: 'penhallow', t: 'Winter deliveries, six cut to one. Eighteen crowns a year. Here: my accounts.', fx: () => G.clue('v_delivery'), next: 'm4.pen.hub' },
  'm4.pen.w': { sp: 'penhallow', t: 'I wrote that oil shouldn’t go by the boilers. Beyond that... the Treasurer handles correspondence.', fx: () => G.set('penWorry'), next: 'm4.pen.hub' },

  /* Sabine */
  'm4.sabine.1': { sp: 'sabine', t: 'The Audit’s public, and Lowmarket paid for those orders as much as anyone. ...Bread’s gone sour down our way this month. People say the Docks are cutting corners.', fx: () => G.set('sabineTalked'), end: true },

  /* the Liar's Watch */
  'm4.watch': { sp: 'narr', t: 'The inner door. Carved above it: "Each clerk of the Watch is sworn either always to speak truly or always to speak falsely. Name them rightly and the door is yours."', next: 'm4.watch2' },
  'm4.watch2': { sp: 'corra', t: 'We are both liars.', fx: () => G.openLogic('watch'), end: true },
  'm4.cobb.1': { sp: 'cobb', t: 'Ask my sister. The Watch speaks one at a time.', end: true },
  'm4.corra.after': { sp: 'corra', t: 'The vaults are empty. Nothing in there worth reading.', next: 'm4.corra.o' },
  'm4.corra.o': { sp: 'oren', t: 'She’s the liar. So the vaults aren’t empty.', end: true },
  'm4.cobb.after': { sp: 'cobb', t: 'The vaults are full of paper. Mind the two doors at the back. The clerks there wear hoods, and they won’t tell you their names.', end: true },

  /* locks and doors */
  'm4.lock1': { sp: 'lock', t: '"The Lock of If and Or." Brass dials under an inscription: choose every conclusion that must follow.', fx: () => G.openLogic('lockIf'), end: true },
  'm4.lock2': { sp: 'lock', t: '"The Lock of Only If." Choose every conclusion that must follow.', fx: () => G.openLogic('lockOnly'), end: true },
  'm4.inner': { sp: 'narr', t: 'Two plain doors, side by side. Carved between them: "One leads to the orders. One leads to the old cistern, and the cistern is full. Ask one door-keeper one question." Two hooded clerks of the Watch, not Corra or Cobb, stand by the doors, one sworn each way. They won’t give their names, and you can’t tell which is which.', fx: () => G.openLogic('inner'), end: true },
  'm4.cistern': { sp: 'narr', t: 'Behind this door you can hear water moving. Not this one.', end: true },

  /* records */
  'm4.warden': { sp: 'register', t: 'FROM FIRE WARDEN ASHA BREDE, TO THE TREASURY: "Lamp oil must not be stored in any building that holds paper, least of all in a stair. A stair carries fire upward, and it is often the only way out." In the margin: "Noted. The order stands. V."', fx: () => G.clue('v_warden'), end: true },
  'm4.index': { sp: 'register', t: 'THE TREASURY FILE INDEX. Under "miscellaneous," the month order fourteen went out: "Brede, A., Fire Warden. One letter."', fx: () => G.clue('v_index'), end: true },
  'm4.minutes': { sp: 'register', t: 'COUNCIL MINUTES, last spring: "Economy orders one to forty, presented by the Treasurer. Approved in a single vote, read by title only."', fx: () => G.clue('v_minutes'), end: true },
  'm4.year': { sp: 'register', t: 'THE TREASURY YEAR-BOOK, year just closed. "Surplus: 160 crowns. Of which: 120, the year’s Harbor Levy, transferred to the general purse; savings from economy orders one to forty, 40."', fx: () => G.clue('v_yearbook'), next: 'm4.year2' },
  'm4.year2': { sp: 'oren', t: () => 'A hundred and twenty from the Harbor Levy, the waterworks money' + (G.mh(2, 'levyShown') ? ', before the Market Court sent it back where it belonged' : ' Lowmarket never got') + '. And all forty orders together saved forty crowns.', end: true },
  'm4.order14': { sp: 'register', t: 'ECONOMY ORDER FOURTEEN. "To save on winter deliveries, each office shall store its winter supplies of lamp oil, coal and candles on site, in any dry space." Drafted: Penhallow, underclerk. Directed: Voss, Treasurer. Approved by the council in session.', fx: () => G.clue('v_order14'), end: true },
  'm4.order9': { sp: 'register', t: 'ECONOMY ORDER NINE. "Grain inspection at the Lowmarket Docks: one sack in a hundred, drawn from the nearest stack, to save on inspectors’ wages."', fx: () => G.set('order9'), next: 'm4.order9b' },
  'm4.order9b': { sp: 'oren', t: 'The nearest stack. What about the sacks at the back?', end: true },
  'm4.eudora': { sp: 'note', t: '"To the Treasury. Someone has stacked twelve jars of oil in my Archive’s north stair, on your order fourteen. I have asked the Steward to move them. With the Clamor’s people shouting at our gate every night, oil in a stair is an invitation. Eudora." It is dated the day before the fire.', fx: () => G.set('vpageE'), next: 'm4.eudora2' },
  'm4.eudora2': { sp: 'oren', t: 'She knew about the oil. The day before the fire. And she still thought the danger was the Clamor.', end: true },
  'm4.exit': { sp: 'oren', t: 'Not while the Audit still has to sit.', end: true },
  'm4.oren.order': { sp: 'oren', fx: () => G.set('orenOrder'), t: '"Noted. The order stands." He was warned, and he kept it.', end: true },

  /* ===== The Audit ===== */
  'm4.c.0': { ckpt: true, sp: 'narr', crowd: true, t: 'The evening bell, below ground. Lamps along the vault walls. Auditor Quist at a clerk’s table, the Treasurer to her left, the underclerk to her right. Behind you, council clerks, a few Lowmarket faces, and Sabine with her ledger.', next: 'm4.c.1' },
  'm4.c.1': { sp: 'quist', crowd: true, t: 'This Audit asks who is answerable for economy order fourteen, and whether the economy orders should stand. Treasurer.', next: 'm4.c.2' },
  'm4.c.2': { sp: 'voss', crowd: true, t: 'Had the Treasury been warned that order fourteen was dangerous, there would be a warning in the Treasury’s files. There is none. So the Treasury was never warned.',
    ch: [
      { id: 'show', present: true },
      { id: 'files', t: 'If your files hold no warning, that follows. Do they?', go: 'm4.c.3', fx: () => { G.crowd(2); G.note('forms', 'Treasurer Voss: had we been warned, there’d be a warning in our files; there is none; so we weren’t warned. A valid form. The question was whether the files really held no warning.'); },
        why: { tone: 'ok', t: 'The right target: the form is valid, so the second premise is where it can fail. With the files in hand, you could show it.' } },
      { id: 'form', t: 'That’s affirming the consequent!', go: 'm4.c.3', fx: () => { G.crowd(4); G.trust(-1); },
        why: { tone: 'bad', t: 'The hall liked hearing a fallacy named, but it was the wrong name. "If warned, then a record; no record; so not warned" is a valid form (if P then Q; not Q; so not P). If it fails, it fails on a premise.' } },
    ] },
  'm4.c.2w': { sp: 'you', crowd: true, t: 'Your files hold a letter from Fire Warden Asha Brede, dated a week before the order went out: no lamp oil in any building that holds paper, least of all in a stair. In the margin, your own hand: "Noted. The order stands."', next: 'm4.c.2r' },
  'm4.c.2r': { sp: 'quist', crowd: true, t: 'The Treasurer’s argument was valid, and its second premise was false. The Audit notes the letter.', fx: () => G.set('warnedShown'), next: 'm4.c.3' },

  'm4.c.3': { sp: 'voss', crowd: true, t: () => (vf('warnedShown') ? 'A warden had a concern. ' : '') + 'The council heard the order and approved it. An order stands only if the council approves it, and order fourteen was approved. So it was sound.',
    lantern: { words: ['So it was sound'], note: '"Sound" could mean lawful, or safe. Approval is needed for an order to stand. Is it enough to make an order safe?' },
    ch: [
      { id: 'show', present: true },
      { id: 'which', lan: true, t: 'Sound meaning lawful, or sound meaning safe? Approval makes an order lawful. It doesn’t make it safe.', go: 'm4.c.4', fx: () => { G.crowd(4); G.note('onlyif', 'Treasurer Voss: an order stands only if the council approves it; fourteen was approved; so it was sound. Approval is needed for an order to stand. It isn’t enough to make the order safe.'); },
        why: { tone: 'ok', t: 'You caught the slide from lawful to safe: approval is needed for an order to stand, not enough to make it safe. What the approval actually involved would make it land.' } },
      { id: 'needed', t: 'Approval is needed for an order to stand. Needed isn’t the same as enough.', go: 'm4.c.4', fx: () => { G.crowd(3); G.note('onlyif', 'Treasurer Voss: an order stands only if the council approves it, so approval is needed. It isn’t enough to make an order sound.'); },
        why: { tone: 'ok', t: 'Right: "only if" names a necessary condition. Evidence of what the approval amounted to would make the point for you.' } },
      { id: 'accept', t: 'The council approved it. That settles it.', go: 'm4.c.4', fx: () => G.trust(-1),
        why: { tone: 'bad', t: '"Only if approved" means approval is required, not that it’s enough. And the question was safety, not lawfulness.' } },
    ] },
  'm4.c.3m': { sp: 'you', crowd: true, t: 'The minutes for that session: forty economy orders approved in one vote, "read by title only." The council approved order fourteen without reading it. Approval made it lawful. It said nothing about whether it was safe.', next: 'm4.c.3r' },
  'm4.c.3r': { sp: 'quist', crowd: true, t: 'Approval is required. It is not a safety inspection. Noted.', fx: () => G.set('approvalShown'), next: 'm4.c.4' },

  'm4.c.4': { sp: 'voss', crowd: true, t: 'And the orders work. If they work, the Treasury shows a surplus. The year just closed shows a hundred and sixty crowns, the first surplus in a decade. They work, and they should stand.',
    ch: [
      /* v0.8.8: test the Treasurer's argument in the Cistern, as in Mission 1. "It leaks" -> consequentT (the old 'consequent' choice's
         effects, explained as found), a first "sealed" -> praise. */
      { id: 'test', toy: { label: 'Test the Treasurer’s argument', title: 'The Treasurer’s argument', who: 'You', map: { leaky: 'consequentT', sealed: 'praise' }, react: { leaky: 'm4.c.4tL', sealed: 'm4.c.4tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: 'Each situation is one imagined year. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'If they worked, there would be a surplus; a surplus doesn’t show they worked. Money can come from more than one place.',
          vessels: [{ premises: ['If the orders work, the Treasury shows a surplus.', 'The Treasury shows a surplus.'], conclusion: 'So the orders work.', terms: ['work', 'surplus'], badges: { work: 'orders work', surplus: 'surplus' },
            f: { p: [{ all: ['work', 'surplus'] }, { is: ['Year', 'surplus'] }], c: { is: ['Year', 'work'] } },
            tray: [
              { id: 'worked', t: 'The orders work, a surplus', people: { Year: ['work', 'surplus'] }, why: 'Holds: the orders work and the year shows a surplus. Every premise and the conclusion are true here.' },
              { id: 'levy', t: 'A surplus from somewhere else', people: { Year: ['surplus'] }, why: 'Leaks: the orders don’t work, so premise 1 has nothing to say against this year, and money from somewhere else makes a surplus. Both premises are true here and the conclusion is false. Invalid.' },
              { id: 'none', t: 'No surplus', people: { Year: [] }, why: 'Won’t pour: premise 2 is false here. There is no surplus, so this can’t test his argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'consequent', t: 'A surplus is what you’d see if they worked. It’s also what you’d see if money came from somewhere else.', go: 'm4.c.5', fx: () => { G.crowd(3); G.note('consequent', 'At the Audit, Treasurer Voss: if the orders work, there’s a surplus; there is one; so they work. A surplus could have another source.'); },
        why: { tone: 'ok', t: 'Exactly the flaw. Showing where the money did come from would settle it.' } },
      { id: 'praise', t: 'Then the orders earned their keep.', go: 'm4.c.5', fx: () => G.crowd(2),
        why: { tone: 'bad', t: 'If they worked, there would be a surplus; a surplus doesn’t show they worked. Money can come from more than one place.' } },
      { id: 'consequentT', if: () => false, t: 'A surplus is what you’d see if they worked. It’s also what you’d see if money came from somewhere else.', go: 'm4.c.5', fx: () => { G.crowd(3); G.note('consequent', 'At the Audit, Treasurer Voss: if the orders work, there’s a surplus; there is one; so they work. A surplus could have another source.'); },
        why: { tone: 'good', t: 'You found the leak: a surplus is what you’d see if the orders worked, and also if money came from somewhere else. Showing where the money did come from would settle it.' } },
    ] },
  'm4.c.4tL': { sp: 'quist', crowd: true, t: 'Then the Audit will want to know where the surplus came from.', next: 'm4.c.5' },
  'm4.c.4tS': { sp: 'voss', crowd: true, t: 'A hundred and sixty crowns, the first surplus in a decade. The orders work.', next: 'm4.c.5' },
  'm4.c.4y': { sp: 'you', crowd: true, t: 'Your own year-book: a hundred and twenty of the hundred and sixty is the year’s Harbor Levy, moved into the general purse. All forty economy orders together saved forty crowns.', next: 'm4.c.4r' },
  'm4.c.4r': { sp: 'voss', crowd: true, t: '...The orders saved money. Forty crowns is money.', next: 'm4.c.4q' },
  'm4.c.4q': { sp: 'quist', crowd: true, t: 'It is. It is not a hundred and sixty.', fx: () => G.set('surplusShown'), next: 'm4.c.5' },

  'm4.c.5': { sp: 'penhallow', crowd: true, t: 'If I may. If the oil had been stored in a cellar, by the boilers, it would have been dangerous. I said so when I drafted it. It wasn’t by the boilers. So it wasn’t dangerous.',
    ch: [
      { id: 'show', present: true },
      { id: 'antecedent', t: 'The boilers aren’t the only dangerous place. Not by the boilers doesn’t mean safe.', go: 'm4.c.6', fx: () => { G.crowd(3); G.note('antecedent', 'Underclerk Penhallow: oil by the boilers would be dangerous; it wasn’t by the boilers; so it wasn’t dangerous. Danger can come from more than one place.'); },
        why: { tone: 'ok', t: 'That’s the gap: his "if" says one place is dangerous, not that every other place is safe. Evidence that the stair was dangerous would close it.' } },
      { id: 'accept', t: 'That’s fair. The boilers would have been worse.', go: 'm4.c.6',
        why: { tone: 'bad', t: 'Maybe the boilers would have been worse. That doesn’t make the stair safe. "If P then Q; not P; so not Q" doesn’t follow.' } },
    ] },
  'm4.c.5w': { sp: 'you', crowd: true, t: 'The Fire Warden’s letter: no oil in any building that holds paper, least of all in a stair, because a stair carries fire upward and is often the only way out. The oil wasn’t by the boilers. It was in the Archive’s north stair.', next: 'm4.c.5r' },
  'm4.c.5r': { sp: 'penhallow', crowd: true, t: '...I didn’t know there was a letter.', fx: () => G.set('dangerShown'), next: 'm4.c.6' },

  'm4.c.6': { key: true, sp: 'quist', crowd: true, t: 'The Audit has heard the Treasury. What does the student conclude?',
    ch: [
      { id: 'proportion', t: () => M4.conclusionLine(), go: 'm4.c.rule',
        fx: () => { G.set('concl', 'proportion'); G.crowd(6); G.trust(1); G.note('proportion', 'At the Audit you asked for what the records supported: withdraw order fourteen, review the rest for safety, and have the Treasurer answer for it. You left the cause of the fire open.'); },
        why: { tone: 'good', t: 'You asked for what the records support, and named what they don’t settle. A bad order is a fault; it isn’t yet the cause of a fire.' } },
      { id: 'arson', t: () => M4.bits() + 'He kept an order he was warned against, and the Archive burned. Treasurer Voss is to blame for the Archive fire.', go: 'm4.c.rule', fx: () => { G.set('concl', 'arson'); G.crowd(5); G.trust(-1); },
        why: { tone: 'bad', t: 'You showed he kept an order after a warning. Whether the oil started the fire, and how, is still open. Answering for an order isn’t the same as setting a fire.' } },
      { id: 'all', t: () => M4.bits() + 'If one order was this careless, they all were. Scrap every economy order, today.', go: 'm4.c.rule', fx: () => { G.set('concl', 'all'); G.crowd(5); },
        why: { tone: 'bad', t: 'You examined one order of forty. It failed a safety check; the others haven’t had one. Review them all, yes. Condemning all forty on one example is a hasty generalization.' } },
      { id: 'legal', t: 'The council approved order fourteen in session, and the Treasury followed the rules for it. The order was lawful, so nobody is to blame for what happened.', go: 'm4.c.rule', fx: () => { G.set('concl', 'legal'); G.trust(-1); },
        why: { tone: 'bad', t: 'Lawful only means it was properly approved. The question was whether it was safe, and who kept it after being told it wasn’t.' } },
    ] },
  'm4.c.rule': { sp: 'quist', crowd: true, t: () => M4.rule(), next: 'm4.c.after' },
  'm4.c.after': { sp: () => M4.afterSpeaker(), crowd: true, t: () => M4.afterLine(), next: 'm4.epi' },
  'm4.epi': { ckpt: true, sp: 'narr', t: 'A week later.', next: 'm4.epi.1' },
  'm4.epi.1': { sp: 'narr', t: () => M4.weekLater(), next: 'm4.epi.oren' },
  'm4.epi.oren': { sp: 'oren', t: () => M4.orenClosing(), next: 'm4.epi.end' },
  'm4.epi.end': { sp: 'narr', t: 'End of Mission 4: The Truth Vaults.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm4.c.2': {
    pool: V_ORDER, then: 'm4.c.3',
    claim: 'Treasurer Voss: had the Treasury been warned, there would be a warning in its files; there is none; so it was never warned.',
    retort: { sp: 'voss', t: 'That has nothing to do with warnings.' },
    ok: {
      v_warden: { tier: 'strong', go: 'm4.c.2w', fx: () => { G.crowd(8); G.trust(1); G.note('forms', 'Treasurer Voss’s argument (warned, so a record; no record; so not warned) was valid. Its second premise was false: the Fire Warden’s letter was in his files, with his note on it.'); },
        why: { tone: 'good', t: 'You granted the form and broke the premise with the Treasury’s own file. Valid, and unsound.' } },
      v_index: { tier: 'partial', fx: () => G.crowd(3), say: 'Your own index lists a letter from the Fire Warden, filed the month order fourteen went out.',
        reply: { sp: 'voss', t: 'A letter. About anything. Wardens write about chimneys.' },
        why: { tone: 'ok', t: 'It shows something from the Fire Warden was filed, which dents "there is none." It doesn’t show what the letter said. The letter itself would.' } },
    },
    miss: {
      v_minutes: { t: 'The minutes show how the order was approved, not whether anyone warned the Treasury.' },
      v_yearbook: { t: 'The year-book is about money, not warnings.' },
      v_delivery: { t: 'The delivery accounts are about money, not warnings.' },
      v_order14: { t: 'The order says what it required, not whether anyone warned against it.' },
    },
  },
  'm4.c.3': {
    pool: V_ORDER, then: 'm4.c.4',
    claim: 'Treasurer Voss: an order stands only if the council approves it; order fourteen was approved; so it was sound.',
    retort: { sp: 'voss', t: 'And what has that to do with the council’s approval?' },
    ok: {
      v_minutes: { tier: 'strong', go: 'm4.c.3m', fx: () => { G.crowd(8); G.trust(1); G.note('onlyif', 'At the Audit, the minutes showed order fourteen approved unread, in one vote with thirty-nine others. Approval is needed for an order to stand; it isn’t enough to make it safe.'); },
        why: { tone: 'good', t: 'Approval was needed, and it happened. The minutes show it was never a judgment about safety.' } },
      v_warden: { tier: 'partial', fx: () => G.crowd(3), say: 'A fire warden told you it wasn’t safe. Approval didn’t change that.',
        reply: { sp: 'voss', t: 'One warden’s opinion, against the full council.' },
        why: { tone: 'ok', t: 'Fair, but it sets one authority against another. The minutes would show what the council’s approval actually amounted to.' } },
    },
    miss: {
      v_index: { t: 'The index shows a letter was filed, not what the council’s approval meant.' },
      v_yearbook: { t: 'The year-book is about money, not approval.' },
      v_delivery: { t: 'The delivery accounts are about money, not approval.' },
      v_order14: { t: 'The order says it was approved, which the Treasurer already says. It doesn’t show what the approval amounted to.' },
    },
  },
  'm4.c.4': {
    pool: V_ORDER, then: 'm4.c.5',
    claim: 'Treasurer Voss: if the orders work, the Treasury shows a surplus; it shows one; so they work.',
    retort: { sp: 'voss', t: 'That says nothing about the surplus.' },
    ok: {
      v_yearbook: { tier: 'strong', go: 'm4.c.4y', fx: () => { G.crowd(8); G.trust(1); G.note('consequent', 'At the Audit: if the orders work, there’s a surplus; there is one; so they work. The Treasury’s own year-book showed 120 of the 160 crowns came from the Harbor Levy.'); },
        why: { tone: 'good', t: 'His "if" ran from orders to surplus. You showed where the surplus actually came from.' } },
      v_delivery: { tier: 'partial', fx: () => G.crowd(3), say: 'Order fourteen saved eighteen crowns a year. The underclerk’s own accounts.',
        reply: { sp: 'voss', t: 'One order of forty. The surplus is the whole.' },
        why: { tone: 'ok', t: 'It shows this order saved little. It doesn’t show where the surplus came from; the year-book would.' } },
    },
    miss: {
      v_warden: { t: 'The warden’s letter is about danger, not where the surplus came from.' },
      v_index: { t: 'The file index says nothing about the surplus.' },
      v_minutes: { t: 'The minutes say how the orders were approved, not what they saved.' },
      v_order14: { t: 'The order says what it required, not what the Treasury earned.' },
    },
  },
  'm4.c.5': {
    pool: V_ORDER, then: 'm4.c.6',
    claim: 'Underclerk Penhallow: oil by the boilers would be dangerous; it wasn’t by the boilers; so it wasn’t dangerous.',
    retort: { sp: 'penhallow', t: 'I... don’t see what that has to do with danger.' },
    ok: {
      v_warden: { tier: 'strong', go: 'm4.c.5w', fx: () => { G.crowd(8); G.trust(1); G.note('antecedent', 'Underclerk Penhallow: oil by the boilers would be dangerous; it wasn’t there; so it wasn’t dangerous. The Fire Warden’s letter named another danger: a stair, which carries fire upward and is often the only way out.'); },
        why: { tone: 'good', t: 'He showed one dangerous place. You showed another, from a warden who said so before any of it happened.' } },
      v_order14: { tier: 'partial', fx: () => G.crowd(3), say: 'Your order said "any dry space." It never ruled out paper, or a stair.',
        reply: { sp: 'penhallow', t: 'A dry space is safe from damp, at least.' },
        why: { tone: 'ok', t: 'It shows the order allowed the stair. It doesn’t show the stair was dangerous; the warden’s letter does.' } },
    },
    miss: {
      v_index: { t: 'The index shows a letter was filed, not what it said about danger.' },
      v_minutes: { t: 'The minutes don’t say anything about where oil is dangerous.' },
      v_yearbook: { t: 'The year-book is about money, not danger.' },
      v_delivery: { t: 'The delivery accounts are about money, not danger.' },
    },
  },
});
synthPresent();

/* ---------- the Watch and the locks: graded by KK / PROP from the forms below; texts are what the player sees ---------- */
const M4_LOGIC = {
  watch: { type: 'who', title: 'The Liar’s Watch', people: ['Corra', 'Cobb'],
    intro: 'Each clerk of the Watch is sworn either always to speak truly or always to speak falsely. Corra has spoken. Which is which?',
    said: [{ by: 'Corra', t: 'We are both liars.', f: vA(vN(vS('Corra')), vN(vS('Cobb'))) }],
    options: [
      { id: 'a', t: 'Corra tells the truth; Cobb lies.', assign: [true, false], why: 'Suppose Corra tells the truth. Then "we are both liars" is true, which makes her a liar. She can’t be both, so rule this out.' },
      { id: 'b', t: 'Corra lies; Cobb tells the truth.', assign: [false, true], why: 'Yes. If she told the truth, she’d be a liar, which can’t be. So she lies, and "we are both liars" is false: at least one of them tells the truth, and it isn’t her. It’s Cobb.' },
      { id: 'c', t: 'Both of them lie.', assign: [false, false], why: 'Then what Corra said would be true, and a liar can’t say something true. Rule it out.' },
      { id: 'd', t: 'Both of them tell the truth.', assign: [true, true], why: 'Then Corra’s "we are both liars" would be true, making her a liar. Rule it out.' },
    ],
    opened: 'Cobb nods, and unbars the inner door.', goLabel: 'Into the vaults',
    done() { lgDone('watch'); G.note('cases', 'The Liar’s Watch: Corra said "we are both liars." Supposing she told the truth led to a contradiction, so she lies, and Cobb tells the truth.'); } },
  lockIf: { type: 'follows', sys: 'prop', title: 'The Lock of If and Or', terms: ['V', 'R', 'C'],
    intro: 'Take all three as true. Choose every conclusion that must follow. Leave the rest.',
    premises: [{ t: 'If the vault is sealed, the red cord hangs down.', f: vI(vS('V'), vS('R')) }, { t: 'The red cord hangs down, or the bell rope is cut (or both).', f: vO(vS('R'), vS('C')) }, { t: 'The bell rope is not cut.', f: vN(vS('C')) }],
    statements: [
      { id: 'a', t: 'The red cord hangs down.', f: vS('R'), why: 'Follows: at least one of the two is true, and it isn’t the rope. So the cord hangs down.' },
      { id: 'b', t: 'The vault is sealed.', f: vS('V'), why: 'Doesn’t follow: a sealed vault would mean a hanging cord, but the cord could hang for another reason. Reasoning back from the cord to the seal is affirming the consequent.' },
      { id: 'c', t: 'If the red cord doesn’t hang down, the vault isn’t sealed.', f: vI(vN(vS('R')), vN(vS('V'))), why: 'Follows: if a sealed vault always means a hanging cord, then no hanging cord means no seal.' },
      { id: 'd', t: 'The vault is not sealed.', f: vN(vS('V')), why: 'Doesn’t follow: nothing here rules out a seal. The vault may be sealed or not.' },
    ],
    done() { lgDone('lockIf'); G.note('forms', 'The Lock of If and Or: "the cord hangs down or the rope is cut," and the rope isn’t cut, so the cord hangs down. "If sealed, the cord hangs down" also means "if the cord doesn’t hang down, it isn’t sealed."'); G.note('consequent', 'The Lock of If and Or: the cord hangs down, but that doesn’t show the vault is sealed. The cord could hang for another reason.'); } },
  lockOnly: { type: 'follows', sys: 'prop', title: 'The Lock of Only If', terms: ['O', 'K'],
    intro: 'Take it as true. Choose every conclusion that must follow. Leave the rest.',
    premises: [{ t: 'This vault opens only if both keys are turned.', f: vI(vS('O'), vS('K')) }],
    statements: [
      { id: 'a', t: 'If the vault is open, both keys were turned.', f: vI(vS('O'), vS('K')), why: 'Follows: that is what "only if" says. Turning both keys is needed, so an open vault means it happened.' },
      { id: 'b', t: 'If both keys are turned, the vault opens.', f: vI(vS('K'), vS('O')), why: 'Doesn’t follow: needed isn’t enough. Both keys might be turned and the vault stay shut, if it needs something else too.' },
      { id: 'c', t: 'If the keys aren’t both turned, the vault stays shut.', f: vI(vN(vS('K')), vN(vS('O'))), why: 'Follows: without what’s needed, it can’t open.' },
      { id: 'd', t: 'If the vault stays shut, the keys weren’t both turned.', f: vI(vN(vS('O')), vN(vS('K'))), why: 'Doesn’t follow: it could stay shut with both keys turned, for some other reason.' },
    ],
    done() { lgDone('lockOnly'); G.note('onlyif', 'The Lock of Only If: "opens only if both keys are turned" makes the keys needed, not enough. Turned keys don’t guarantee an open vault.'); } },
  inner: { type: 'question', title: 'The Inner Doors', oneEach: true,
    intro: 'One door leads to the orders, the other to the flooded cistern. Of the two hooded clerks, one tells the truth and one lies, and you can’t tell which is which. You may ask one clerk one question. Choose every question that would tell you the right door, whichever clerk you ask.',
    statements: [
      { id: 'a', t: '"Is the west door the way to the orders?"', q: 'isW', why: 'Doesn’t work: the truth-teller says yes when it is, the liar says yes when it isn’t. A yes could mean either.' },
      { id: 'b', t: '"Are you the one who tells the truth?"', q: 'amTrue', why: 'Doesn’t work: both say yes. The liar has to.' },
      { id: 'c', t: '"If I asked your partner which door leads to the orders, which would they point to?"', q: 'otherPoints', why: 'Works: either way, you hear the wrong door. The truth-teller truly reports the liar’s wrong answer; the liar falsely reports the truth-teller’s right one. Take the other door.' },
      { id: 'd', t: '"If I asked you which door leads to the orders, which would you point to?"', q: 'youPoint', why: 'Works: the truth-teller points right. The liar would point wrong, and lies about that, so points right too. Go where they point.' },
      { id: 'e', t: '"Does your partner tell the truth?"', q: 'otherTrue', why: 'Doesn’t work: both say no. The truth-teller’s partner lies; the liar’s partner tells the truth, so the liar says no too. The same answer from both tells you nothing about who is who, or which door.' },
    ],
    yes: 'Works', no: 'Doesn’t work', checkLabel: 'Ask', solvedLine: 'Exactly the questions that work, whoever you ask.', tooFew: 'Every question you chose works. Another one does too.',
    opened: 'You ask. Whichever clerk you asked, the answer sends you to the east door. It opens on shelves of the Treasury’s orders.', goLabel: 'Into the Order Vault',
    done() { lgDone('inner'); G.note('cases', 'The inner doors: try each case (truth-teller or liar, west or east). "Which door would your partner point to?" gives the wrong door in every case, so you take the other.'); } },
};
function lgDone(id) { G.S.lg = G.S.lg || {}; G.S.lg[id] = true; G.set(id + 'Open'); }

const M4 = {
  n: 4, prefix: 'm4.', map: 'vaults', start: { x: 12, y: 14, dir: 'u' }, daylight: false, purse: false,
  introLast: 'Go down to the vaults',
  get intro() {
    return [
      G.mh(3, 'finding') === 'open' ? 'The Inquiry asked the Treasury to answer for the council order that put the oil in the Archive’s stair. The council’s Audit Committee agreed to look, in the Treasury’s own vaults under the council hall.'
        : 'Ione wrote to the council herself: twelve jars of oil had been stored in the Archive’s stair' + (((G.S.history.m3 || {}).clues || []).some((c) => c === 't_order' || c === 't_hesk') ? ' on a council order.' : ', and somebody must have ordered it.') + ' The council’s Audit Committee agreed to look, in the Treasury’s own vaults under the council hall.',
      'Treasurer Voss keeps the vaults. Their doors are older than the council: locks that open only for sound reasoning, and two clerks of the Liar’s Watch, one sworn to speak truly and one sworn to speak falsely.',
      'Auditor Maren Quist will hear the Treasury at the evening bell. You have until then to find the order, and what it cost.',
    ];
  },
  court: { pos: [12, 13], oren: [11, 13], label: 'The Audit, at the evening bell', meter: 'The vault with you', lights: [[3, 11], [21, 11], [3, 14], [21, 14], [12, 11]] },
  crowdSpots: [[6, 14], [7, 13], [8, 14], [16, 14], [17, 14], [18, 13], [5, 13], [19, 14], [9, 14], [15, 14]],
  courtPos: { quist: [12, 11], voss4: [10, 12], penhallow: [14, 12], sabine4: [17, 13], corra: [6, 11], cobb: [18, 11] },
  phaseToasts: ['', '', ''],
  playtestQ: 'In your own words: why doesn’t "if P then Q, and Q, so P" work?',
  clueOrder: V_ORDER,
  logic: M4_LOGIC,
  workbench: {},
  looks: {
    quist: { robe: '#3e5a4c', trim: '#b0c8b8', skin: '#8d5b3e', hair: '#1d1410', hat: '#2a3a30' },
    penhallow: { robe: '#5a5446', trim: '#c8c0a8', skin: '#e2bd9c', hair: '#8a6a3a' },
    corra: { robe: '#5e3a52', trim: '#d8b0c8', skin: '#c08a66', hair: '#2a1a10', hat: '#3a2434' },
    cobb: { robe: '#3a4a5e', trim: '#b0c0d8', skin: '#c08a66', hair: '#2a1a10', hat: '#24303e' },
  },
  buildMaps({ grid, fill, MAPS }) {
    const W = 24, H = 16, g = grid(W, H, 9);
    fill(g, 0, 0, 23, 0, 10); fill(g, 0, 0, 0, 15, 10); fill(g, 23, 0, 23, 15, 10); fill(g, 0, 15, 23, 15, 10); g[15][12] = 9;
    fill(g, 0, 10, 23, 10, 10); g[10][12] = 9;
    fill(g, 0, 4, 23, 4, 10); for (const x of [4, 10, 14, 19]) g[4][x] = 9;
    fill(g, 8, 1, 8, 3, 10); fill(g, 12, 1, 12, 3, 10); fill(g, 16, 1, 16, 3, 10);
    MAPS.vaults = { id: 'vaults', name: 'The Truth Vaults', W, H, g, B: [], dark: false };
  },
  ents: [
    { id: 'quist', map: 'vaults', x: 8, y: 12, kind: 'npc', name: 'Auditor Quist', look: 'quist', act: () => vf('metQuist') ? 'm4.quist.hub' : 'm4.quist.1' },
    { id: 'voss4', map: 'vaults', x: 4, y: 12, kind: 'npc', name: 'Treasurer Voss', look: 'voss', act: () => vf('metVoss') ? 'm4.voss.hub' : 'm4.voss.1' },
    { id: 'penhallow', map: 'vaults', x: 19, y: 12, kind: 'npc', name: 'Underclerk Penhallow', look: 'penhallow', act: () => vf('metPen') ? 'm4.pen.hub' : 'm4.pen.1' },
    { id: 'sabine4', map: 'vaults', x: 16, y: 13, kind: 'npc', name: 'Sabine', look: 'sabine', act: () => 'm4.sabine.1' },
    { id: 'corra', map: 'vaults', x: 11, y: 11, kind: 'npc', name: 'Corra', look: 'corra', act: () => lgOpen('watch') ? 'm4.corra.after' : 'm4.watch' },
    { id: 'cobb', map: 'vaults', x: 13, y: 11, kind: 'npc', name: 'Cobb', look: 'cobb', act: () => lgOpen('watch') ? 'm4.cobb.after' : 'm4.cobb.1' },
    { id: 'vwatch', map: 'vaults', x: 12, y: 10, kind: 'tdoor', label: 'W', name: 'The inner door', isOpen: () => lgOpen('watch'), solid: () => !lgOpen('watch'), act: () => lgOpen('watch') ? null : 'm4.watch' },
    { id: 'vlock1', map: 'vaults', x: 4, y: 4, kind: 'tdoor', label: 'IF', name: 'The Lock of If and Or', isOpen: () => lgOpen('lockIf'), solid: () => !lgOpen('lockIf'), act: () => lgOpen('lockIf') ? null : 'm4.lock1' },
    { id: 'vlock2', map: 'vaults', x: 19, y: 4, kind: 'tdoor', label: 'ONLY', name: 'The Lock of Only If', isOpen: () => lgOpen('lockOnly'), solid: () => !lgOpen('lockOnly'), act: () => lgOpen('lockOnly') ? null : 'm4.lock2' },
    { id: 'vin1', map: 'vaults', x: 10, y: 4, kind: 'tdoor', label: '?', name: 'A plain door', isOpen: () => false, act: () => lgOpen('inner') ? 'm4.cistern' : 'm4.inner' },
    { id: 'vin2', map: 'vaults', x: 14, y: 4, kind: 'tdoor', label: '?', name: 'A plain door', isOpen: () => lgOpen('inner'), solid: () => !lgOpen('inner'), act: () => lgOpen('inner') ? null : 'm4.inner' },
    { id: 'vwarden', map: 'vaults', x: 3, y: 2, kind: 'desk', name: 'Letters', act: () => 'm4.warden' },
    { id: 'vindex', map: 'vaults', x: 6, y: 1, kind: 'roster', name: 'File index', solid: false, act: () => 'm4.index' },
    { id: 'vyear', map: 'vaults', x: 18, y: 2, kind: 'desk', name: 'Year-book', act: () => 'm4.year' },
    { id: 'vminutes', map: 'vaults', x: 21, y: 2, kind: 'desk', name: 'Council minutes', act: () => 'm4.minutes' },
    { id: 'vorder', map: 'vaults', x: 14, y: 2, kind: 'desk', name: 'Economy orders', act: () => 'm4.order14' },
    { id: 'vorder9', map: 'vaults', x: 13, y: 1, kind: 'roster', name: 'Order nine', solid: false, act: () => 'm4.order9' },
    { id: 'veudora', map: 'vaults', x: 15, y: 1, kind: 'desk', name: 'Archive correspondence', act: () => 'm4.eudora' },
    { id: 'vexit', map: 'vaults', x: 12, y: 15, kind: 'stairs', name: 'Stairs up', solid: false, act: () => 'm4.exit' },
  ],
  placeOf(id) {
    const P = [['m4.quist', 'Auditor Quist'], ['m4.voss', 'Treasurer Voss'], ['m4.pen', 'Underclerk Penhallow'], ['m4.watch', 'The Liar’s Watch'], ['m4.lg', 'The locks'], ['m4.c', 'The Audit'], ['m4.epi', 'A week later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Truth Vaults';
  },
  startTrust() { const h = G.S.history; const t = h.m3 && h.m3.trust != null ? h.m3.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 35 + (G.mh(3, 'finding') === 'open' ? 3 : 0) + (G.mh(2, 'levyShown') ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return 0; },
  zone() { return null; },
  trigger() {
    if (vh('v_warden') && vh('v_order14') && !vf('orenOrder')) return 'm4.oren.order';
    return null;
  },
  hint() {
    if (!vf('metQuist')) return pointTo('quist', 'Auditor Quist is by the west pillar. Find out what the Audit will ask.');
    if (!vf('metVoss')) return pointTo('voss4', 'Treasurer Voss is by the far west wall. Hear the Treasury’s side first.');
    if (!lgOpen('watch')) return pointTo('corra', 'The Watch guards the inner door. Talk to Corra, on the left. Then suppose each answer in turn, and see which one survives.');
    if (!lgOpen('lockIf')) return pointTo('vlock1', 'The left vault’s lock is the Lock of If and Or. Choose what must follow, and nothing that only might.');
    if (!lgOpen('lockOnly')) return pointTo('vlock2', 'The right vault has the Lock of Only If. Choose what must follow, and nothing that only might.');
    if (!lgOpen('inner')) return pointTo('vin1', 'Two plain doors at the back, two hooded clerks, and one question. Which questions give a useful answer whether you ask the truth-teller or the liar?');
    if (!(vh('v_warden') && vh('v_minutes') && vh('v_yearbook') && vh('v_order14'))) return pointTo(!vh('v_warden') ? 'vwarden' : !vh('v_minutes') ? 'vminutes' : !vh('v_yearbook') ? 'vyear' : 'vorder', 'Read everything in the vaults: the letters, the minutes, the year-book, and order fourteen itself.');
    if (!vh('v_delivery')) return pointTo('penhallow', 'The underclerk by the east wall drafted the orders. Ask him what fourteen saved.');
    return pointTo('quist', 'I think we’re ready. Tell Auditor Quist when you want the Audit to sit.');
  },
  tasks() {
    const L = [];
    L.push([vf('metQuist'), 'Find out what the Audit will ask.']);
    L.push([vf('metVoss'), 'Hear the Treasurer.']);
    L.push([lgOpen('watch'), 'Get past the Liar’s Watch.']);
    if (lgOpen('watch')) L.push([lgOpen('lockIf') && lgOpen('lockOnly') && lgOpen('inner'), 'Open the vaults.']);
    if (lgOpen('watch')) L.push([vh('v_warden') && vh('v_minutes') && vh('v_yearbook') && vh('v_order14'), 'Read the Treasury’s records.']);
    L.push([G.S.done, 'The Audit (tell Auditor Quist when you’re ready).']);
    return L;
  },
  pages(fl = vf) {
    const out = [];
    if (fl('vpageE')) out.push({ lbl: 'In the Treasury’s files, the day before the fire', t: 'To the Treasury. Someone has stacked twelve jars of oil in my Archive’s north stair, on your order fourteen. I have asked the Steward to move them. With the Clamor’s people shouting at our gate every night, oil in a stair is an invitation. Eudora.' });
    return out;
  },
  bits() {
    const b = [];
    if (vh('v_warden')) b.push('the Treasury kept order fourteen after a warning');
    if (vh('v_minutes')) b.push('the council approved it unread');
    return b.length ? listJoin(b).replace(/^./, (c) => c.toUpperCase()) + '. ' : '';
  },
  conclusionLine() {
    return (M4.bits() || 'The Treasury hasn’t shown order fourteen was safe. ') + 'Withdraw order fourteen and review the rest for safety' + (vh('v_warden') ? ', and let the Treasurer answer for keeping it' : '') + '. The fire’s cause is another question.';
  },
  verdict() {
    const exposed = ['warnedShown', 'approvalShown', 'surplusShown', 'dangerShown'].filter(vf).length;
    const c = vf('concl');
    if (exposed === 0) return { finding: 'stands', line: 'The Treasury’s arguments were questioned, but nothing was shown against them. The economy orders stand, order fourteen with them.' };
    if (c === 'proportion' && exposed >= 3 && vh('v_warden')) return { finding: 'withdrawn', line: 'Order fourteen is withdrawn. Every economy order goes back to the council for a safety review, and the Treasurer will answer to the full council for keeping order fourteen after the Fire Warden’s warning.' };
    return { finding: 'quiet', line: 'Order fourteen is withdrawn. The other orders stand' + (c === 'arson' ? '. The Audit notes that a bad order is not a set fire, and makes no finding about the fire.' : c === 'all' ? '. The Audit won’t scrap forty orders on the evidence of one.' : '.') };
  },
  rule() { const v = M4.verdict(); G.set('finding', v.finding); return v.line; },
  afterSpeaker() { return vf('finding') === 'withdrawn' ? 'sabine' : 'voss'; },
  afterLine() {
    const f = vf('finding');
    if (f === 'withdrawn') return 'Lowmarket paid for those orders as much as anyone. It’s nice to see one of them read.';
    if (f === 'quiet') return 'One order, withdrawn. The rest stand, as they should. Good evening, student.';
    return 'The orders stand. Good evening, student.';
  },
  weekLater() {
    const f = vf('finding'), L = [];
    if (f === 'withdrawn') L.push('The council has withdrawn order fourteen and sent the other thirty-nine back for review. Voss keeps his post until the full council hears him. The review’s first question is economy order nine: since spring, the Grain Docks have checked one sack of grain in a hundred, always from the front of the nearest stack.');
    else if (f === 'quiet') L.push('Order fourteen is gone, quietly. Order nine still stands: the Grain Docks check one sack in a hundred, from the front of the nearest stack.');
    else L.push('The economy orders stand. Down in Lowmarket, people say the bread has gone sour.');
    if (vf('sabineTalked')) L.push('Sabine has started a new page in her ledger: bread.');
    if (vf('vpageE')) L.push('Eudora’s letter to the Treasury sits in your journal. She knew about the oil the day before the fire.');
    return L.join(' ');
  },
  orenClosing() {
    const f = vf('finding');
    let s = f === 'withdrawn' ? 'Order fourteen, gone. It won’t bring back a single book. But nobody will store oil in a stair on the Treasury’s say-so again.'
      : f === 'quiet' ? 'Withdrawn, and the Audit never asked why it was kept. I suppose that’s something.' : 'They’ll store oil in stairs again next winter. Unless someone stops them.';
    if (G.mh(2, 'libraryPostponed')) s += ' And the library still waits.';
    return s;
  },
  ending() { return { withdrawn: 'withdrawn', quiet: 'quiet', stands: 'stands' }[vf('finding')] || 'quiet'; },
  copyLine() { return 'Conclusion: ' + (vf('concl') || '—') + ' | Finding: ' + (vf('finding') || '—') + ' | Locks opened: ' + ['watch', 'lockIf', 'lockOnly', 'inner'].filter(lgOpen).length; },
  endInfo() {
    const E = { withdrawn: ['Read Aloud', 'Order fourteen is withdrawn, and the other orders go back to be read.'],
      quiet: ['Quietly Withdrawn', 'One order is gone. The Audit hasn’t asked why it was kept.'],
      stands: ['The Orders Stand', 'Nothing was shown against the Treasury’s arguments.'] }[M4.ending()];
    const L = [];
    L.push('The Audit’s finding: ' + M4.verdict().line);
    L.push('You concluded: ' + ({ proportion: 'withdraw the order, review the rest, and leave the fire’s cause open', arson: 'Voss was to blame for the fire', all: 'scrap every economy order', legal: 'the order was lawful, so nobody was to blame' }[vf('concl')] || 'nothing') + '.');
    L.push(M4.weekLater());
    L.push(['watch', 'lockIf', 'lockOnly', 'inner'].every(lgOpen) ? 'Every lock in the Truth Vaults opened for you.' : 'Some of the Truth Vaults stayed shut.');
    L.push(G.S.trust >= 7 ? 'Council clerks nod to you on the stairs.' : G.S.trust >= 4 ? 'The council hall is still deciding what to make of you.' : 'The council hall doesn’t trust you yet.');
    const again = [];
    if (!vf('warnedShown')) again.push('Voss’s argument about warnings was valid. Was every premise true? His own files might say.');
    if (!vf('surplusShown')) again.push('A surplus could come from somewhere other than the orders. The Treasury keeps a year-book.');
    if (!vf('approvalShown')) again.push('"Only if approved" makes approval needed. What did the council’s approval actually involve?');
    if (!vf('vpageE')) again.push('There’s a letter from Eudora somewhere in the Order Vault.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: MODS[5] ? 'Mission 5, the Grain Docks: one sack in a hundred.' : 'Mission 5, the Grain Docks, comes next: one sack in a hundred. It is not in this build yet. Your save keeps everything you have done.' };
  },
};
MODS[4] = M4;
