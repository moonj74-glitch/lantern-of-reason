/* Lantern Academy (v0.7.0): the explorable school around the campaign. Data and exact evaluators only; the engine
   draws it, runs it and keeps its progress in its own save slot (lantern.academy.v1). Nothing here reads or writes the
   campaign. Teaching order everywhere: SHOW (someone does it), GUIDE (you do it with help), PRACTICE (less help),
   APPLY (a new problem on your own). Grading is computed, never looked up: validity by LOGIC.valid, counterexample worlds
   by LOGIC.holds, counterexample cases by the claim's own test, seating puzzles by trying every arrangement. */

/* ---------- exact helpers (tests/academy_content.js checks every authored answer against these) ---------- */
/* sentences for PROP (content.js): a letter, "not", and "if... then" (a letter may be given as a plain string) */
const FV = (a) => ({ v: a }), FF = (x) => (typeof x === 'string' ? FV(x) : x), FN = (x) => ({ not: FF(x) }), FI = (a, b) => ({ if: [FF(a), FF(b)] });
const ACL = {
  /* a case is a counterexample to "every X is Y" exactly when it is an X and is not a Y */
  isCounter(claim, v) { return !!claim.if(v) && !claim.then(v); },
  /* the Bridge of Always (v0.8.0). What a case does at a bridge built on "every X is Y": the gate turns it back (it is not an X,
     so the claim is not about it), it crosses (an X that is Y), or it brings the bridge down (an X that is not Y) */
  fate(claim, v) { return !claim.if(v) ? 'outside' : claim.then(v) ? 'fits' : 'counter'; },
  /* a rebuilt claim. 'same' is the claim again and 'opposite' says no X is Y: each is again a claim about every X, so one
     counterexample to it brings it down. 'honest' says only that at least one X is not Y: no single case can break that,
     and one counterexample to the old claim is exactly what makes it true. */
  rebuilt(claim, q) { return q === 'opposite' ? { if: claim.if, then: (v) => !claim.then(v) } : claim; },
  breaker(claim, q, cases) { if (q === 'honest') return -1; const r = ACL.rebuilt(claim, q); return cases.findIndex((c) => ACL.isCounter(r, c.v)); },
  stands(claim, q, cases) { return q === 'honest' ? cases.some((c) => ACL.isCounter(claim, c.v)) : ACL.breaker(claim, q, cases) < 0; },
  /* a world of named individuals, each with the terms that are true of them, as LOGIC's {occ, at} */
  world(terms, people) {
    let occ = 0; const at = {};
    for (const [name, props] of Object.entries(people)) { let r = 0; terms.forEach((t, i) => { if (props.includes(t)) r |= 1 << i; }); occ |= 1 << r; at[name] = r; }
    return { occ, at };
  },
  /* a world shows an argument invalid exactly when every premise is true in it and the conclusion is false */
  breaksArgument(terms, premises, conclusion, people) {
    const w = ACL.world(terms, people);
    return premises.every((p) => LOGIC.holds(p, w, terms)) && !LOGIC.holds(conclusion, w, terms);
  },
  /* the Cistern (v0.8.2): what a situation does when poured into an argument's vessel. 'nopour' (with the first false
     premise, 0-based): it can't test the argument; 'holds': premises and conclusion true; 'leak': every premise true and
     the conclusion false, which shows the argument invalid */
  pour(v, people) {
    const w = ACL.world(v.terms, people), bad = v.f.p.findIndex((p) => !LOGIC.holds(p, w, v.terms));
    return bad >= 0 ? { fate: 'nopour', premise: bad } : { fate: LOGIC.holds(v.f.c, w, v.terms) ? 'holds' : 'leak' };
  },
  sealed(v) { return LOGIC.valid(v.terms, v.f.p, v.f.c); },
  /* seating: every arrangement of the people in seats 1..n that satisfies the clues */
  perms(a) { if (a.length <= 1) return [a.slice()]; const out = []; a.forEach((x, i) => { for (const p of ACL.perms(a.slice(0, i).concat(a.slice(i + 1)))) out.push([x].concat(p)); }); return out; },
  seatOk(c, pos, n) {
    const P = (x) => pos[x];
    if (c.at) return P(c.at[0]) === c.at[1];
    if (c.notAt) return P(c.notAt[0]) !== c.notAt[1];
    if (c.end) return P(c.end) === 1 || P(c.end) === n;
    if (c.notEnd) return P(c.notEnd) !== 1 && P(c.notEnd) !== n;
    if (c.rightOf) return P(c.rightOf[0]) === P(c.rightOf[1]) + 1;          // immediately to the right
    if (c.leftOfAny) return P(c.leftOfAny[0]) < P(c.leftOfAny[1]);        // somewhere to the left
    if (c.nextTo) return Math.abs(P(c.nextTo[0]) - P(c.nextTo[1])) === 1;
    if (c.notNextTo) return Math.abs(P(c.notNextTo[0]) - P(c.notNextTo[1])) !== 1;
    throw new Error('unknown clue');
  },
  solutions(pz, upto) {
    const clues = pz.clues.slice(0, upto == null ? pz.clues.length : upto), n = pz.people.length, out = [];
    for (const order of ACL.perms(pz.people)) { const pos = {}; order.forEach((p, i) => { pos[p] = i + 1; }); if (clues.every((c) => ACL.seatOk(c, pos, n))) out.push(pos); }
    return out;
  },
  /* which seats are still possible for each person after the first `upto` clues: the exact deduction grid */
  possible(pz, upto) {
    const sols = ACL.solutions(pz, upto), out = {};
    for (const p of pz.people) out[p] = [...new Set(sols.map((s) => s[p]))].sort();
    return out;
  },
  arrangementOk(pz, pos) {
    const n = pz.people.length, seats = pz.people.map((p) => pos[p]);
    if (seats.some((s) => !(s >= 1 && s <= n)) || new Set(seats).size !== n) return false;
    return pz.clues.every((c) => ACL.seatOk(c, pos, n));
  },
  /* the Symbolic Logic Forge (v0.8.5). The rack: every row of a truth table, in the usual order (for P, Q: TT, TF, FT, FF) */
  rack(atoms) { const n = atoms.length, out = []; for (let m = 0; m < (1 << n); m++) { const e = {}; atoms.forEach((a, i) => { e[a] = !(m & (1 << (n - 1 - i))); }); out.push(e); } return out; },
  /* "A only if B" says: if A, then B */
  means(s) { return FI(s.only[0], s.only[1]); },
  /* a chain (an argument) breaks in a row where every premise is true and the conclusion is false */
  breaks(ch, e) { return ch.p.every((x) => PROP.val(x.f, e)) && !PROP.val(ch.c.f, e); },
  breakRows(ch) { return ACL.rack(ch.atoms).map((e, r) => (ACL.breaks(ch, e) ? r : -1)).filter((r) => r >= 0); },
  chainHolds(ch) { return PROP.valid(ch.atoms, ch.p.map((x) => x.f), ch.c.f); },
  /* two links snap in exactly the same rows */
  same(atoms, a, b) { return ACL.rack(atoms).every((e) => PROP.val(a, e) === PROP.val(b, e)); },
  /* is x needed for y, enough for y, both or neither, given what a sentence means */
  need(atoms, means, x, y) { const needed = PROP.valid(atoms, [means], FI(y, x)), enough = PROP.valid(atoms, [means], FI(x, y)); return needed && enough ? 'both' : needed ? 'needed' : enough ? 'enough' : 'neither'; },
  /* a sentence in letters: B, ¬B, B → D */
  sym(F) { return F.v ? F.v : F.not ? '¬' + ACL.sym(F.not) : F.if ? ACL.sym(F.if[0]) + ' → ' + ACL.sym(F.if[1]) : '?'; },
};

Object.assign(SPEAKERS, {
  socrates: { n: 'Socrates', c: '#e6c98f' },
  dion: { n: 'Dion', c: '#9fc3d9' },
  mira: { n: 'Mira', c: '#e0a3c8' },
  imani: { n: 'Imani', c: '#a6d98f' },
  hob: { n: 'Hob', c: '#e0b070' },
  petra: { n: 'Petra', c: '#f0a070' },
});

/* the imagined Socrates scene and the Academy's people. The scene's words are ours; the plaque says what is documented. */
Object.assign(NODES, {
  'ac.start': { sp: 'oren', t: 'So this is the Academy, or what we’re making of it. Students used to come here just to argue for the fun of it. Look around: there’s an old man in Socrates’ Square who won’t stop asking people questions.', next: 'ac.start.2' },
  'ac.start.2': { sp: 'oren', t: 'The Argument Workshop, the Deduction Hall and Petra’s Forge are open. The rest is still being built. If you ever want the story of Lowmarket and the wells, the Adventure Gate is south of the fountain.', end: true },

  'ac.soc.0': { sp: 'narr', t: 'An imagined conversation, in the spirit of Plato’s dialogues. The words here are ours, not Plato’s. A barefoot old man is questioning a young guard, who has just declared: “Courage is never retreating. A brave guard holds the line. Always.”', next: 'ac.soc.1' },
  'ac.soc.1': { sp: 'socrates', t: 'Ah, a student. Help us test Dion’s claim. Which of these would trouble it?',
    ch: [
      { id: 'hill', t: 'A troop caught on open ground falls back to the hill on its captain’s order. There it turns and holds.', go: 'ac.soc.6' },
      { id: 'holds', t: 'A guard who holds the line all night and never takes a step back.', go: 'ac.soc.1b' },
      { id: 'hides', t: 'A guard who drops his spear, runs away and hides.', go: 'ac.soc.1c' },
    ] },
  'ac.soc.1b': { sp: 'socrates', t: 'A fine guard. But he does just what Dion says the brave do: no retreat. A case that agrees with a claim can’t trouble it. Try another.', next: 'ac.soc.1' },
  'ac.soc.1c': { sp: 'socrates', t: 'That is a retreat, certainly. But nobody would call it courage, and Dion’s claim is about courage. It says nothing about this man. Try another.', next: 'ac.soc.1' },
  'ac.soc.6': { sp: 'dion', t: 'Well... yes, they fell back. And it was the brave thing. Charging into the spears below would have been foolish, not brave.', next: 'ac.soc.7' },
  'ac.soc.7': { key: true, sp: 'socrates', t: 'So here is one case: a retreat, and yet courage. What does it do to “courage is never retreating”?',
    ch: [
      { id: 'breaks', t: 'One real case breaks a “never.” The rule can’t be right as it stands.', go: 'ac.soc.8',
        why: { tone: 'good', t: 'Exactly. A claim about every case (always, never, all) is broken by a single case that fits the condition and goes against the claim. Here: a retreat that was courageous.' } },
      { id: 'onecase', t: 'One example can’t matter against a general rule.', go: 'ac.soc.8',
        why: { tone: 'bad', t: 'For “most” or “usually,” one case wouldn’t settle it. But “never” claims every case, so one clear exception is enough to show it’s false as stated.' } },
      { id: 'opposite', t: 'So courage must be retreating.', go: 'ac.soc.8',
        why: { tone: 'bad', t: 'That goes too far. The case shows “never retreating” isn’t what courage is. It doesn’t show the opposite. Some retreats are cowardly too.' } },
    ] },
  'ac.soc.8': { sp: 'socrates', t: 'Notice what we did. Nobody called Dion foolish. We found one case that meets the condition, a retreat, and breaks the claim, because it was brave. That is a counterexample.', next: 'ac.soc.9' },
  'ac.soc.9': { sp: 'dion', t: 'Then what is courage?', next: 'ac.soc.10' },
  'ac.soc.10': { sp: 'socrates', t: 'I don’t know. But now we know one thing it isn’t, which is more than we knew before. Shall we keep looking? Hob, down by the pond, has built a bridge on a claim like Dion’s. See if you can bring it down.', fx: () => G.acEarn('socrates', 'counterexample', 'show'), end: true },
  'ac.sf.0': { sp: 'narr', t: 'Another imagined conversation. Again, the words are ours, not Plato’s. Dion is back, looking pleased with himself.', next: 'ac.sf.1' },
  'ac.sf.1': { sp: 'socrates', t: 'Dion has given up on courage for today. He has a new claim for us. Go on, Dion.', next: 'ac.sf.2' },
  'ac.sf.2': { sp: 'dion', t: 'A true friend always agrees with you. That’s what friends are for.', next: 'ac.sf.3' },
  'ac.sf.3': { sp: 'socrates', t: 'Help me picture one case. Your friend sees you about to take a leaky boat out into a storm, and says: “Don’t go. You’re wrong about this.” Is your friend agreeing with you?', next: 'ac.sf.4' },
  'ac.sf.4': { sp: 'dion', t: 'No, they’re telling me I’m wrong. But they’d be trying to save my life. That’s exactly what a true friend would do.', next: 'ac.sf.5' },
  'ac.sf.5': { key: true, sp: 'socrates', t: 'Then what should we say about “a true friend always agrees with you”?',
    ch: [
      { id: 'breaks', t: 'The friend who warns Dion is a true friend who disagrees. That one case breaks “always.”', go: 'ac.sf.6',
        why: { tone: 'good', t: 'Yes. Dion himself granted that the warning friend is a true friend, and that friend disagrees. One case that fits the condition and goes against the claim is enough against “always.”' } },
      { id: 'redefine', t: 'Then the warning friend isn’t a true friend.', go: 'ac.sf.5',
        why: { tone: 'bad', t: 'Dion just said the warning is exactly what a true friend would do. Saying “then they aren’t a true friend” saves the claim only by changing what the words mean, until no case could ever count against it. A claim nothing could count against has stopped telling us anything. Try again.' } },
      { id: 'mostly', t: 'Friends agree with you most of the time, so the claim still holds.', go: 'ac.sf.5',
        why: { tone: 'bad', t: '“Most of the time” may well be true. But Dion said “always,” and one clear case is enough against “always.” If he means “usually,” that is a different, weaker claim. Try again.' } },
    ] },
  'ac.sf.6': { sp: 'socrates', t: 'Notice that I never told Dion he was wrong. I only asked what he would say about one case, and his own answer did the rest.', next: 'ac.sf.7' },
  'ac.sf.7': { sp: 'dion', t: 'Then maybe a true friend wants what’s good for you, even when you don’t agree.', next: 'ac.sf.8' },
  'ac.sf.8': { sp: 'socrates', t: 'Maybe. That one will need its own cases. Come back whenever you like, and bring a claim of your own to test.', fx: () => G.acSet('socfriend'), end: true },
  'ac.soc.more': { sp: 'socrates', t: 'Back again? Good. Dion is still turning over his claim about friends. Shall we walk through it once more?',
    ch: [
      { id: 'again', t: 'Yes, once more.', go: 'ac.sf.1' },
      { id: 'later', t: 'Not now.', go: 'ac.soc.bye' },
    ] },
  'ac.soc.bye': { sp: 'socrates', t: 'Then go and find a claim that says “all” or “never,” and look for the one case that breaks it.', end: true },

  'ac.plaque': { sp: 'narr', t: 'SOCRATES’ SQUARE. What is documented: Socrates lived in Athens, about 470 to 399 BCE. He wrote nothing; we know him mostly through his students Plato and Xenophon, and through the comic playwright Aristophanes. In 399 BCE an Athenian jury condemned him to death on charges of impiety and corrupting the young. Plato’s early dialogues show him asking people what courage, piety or justice is, and testing their answers with cases. In Plato’s Laches, a general defines courage as standing one’s ground, and Socrates points to soldiers who fight well while falling back.', next: 'ac.plaque.2' },
  'ac.plaque.2': { sp: 'narr', t: 'Coming to the Square later: thinkers from other traditions who studied argument, such as the Nyāya school of classical India, the Later Mohists of ancient China, and Ibn Sīnā (Avicenna) of Persia.', end: true },

  'ac.mira': { sp: 'mira', t: () => G.acDone('argument') ? 'You’ve been through every bench in the Workshop. Come back whenever you want to practise again.' : 'Welcome! The Workshop’s through that door. We take arguments apart, find what holds them up, and test them.', end: true },
  'ac.imani': { sp: 'imani', t: () => G.acDone('deduction') ? 'You solved the hall’s bench puzzle on your own. I’ll have harder ones when the next wing opens.' : 'The Deduction Hall is a place for patient people. No guessing: every seat you fill, you can prove.', end: true },
  'ac.petra': { sp: 'petra', t: () => G.acDone('forge') ? 'You’ve pulled every chain on my rack. Come back whenever you want to test an “if” again.' : 'This is the Symbolic Logic Forge. I forge “if”s, and then I try to break them. The door’s right there.', end: true },
  'ac.lab': { sp: 'narr', t: 'THE EVIDENCE LABORATORY. Opening later: causes and correlations, samples, chances, fair tests and sources. The windows are still papered over.', end: true },
  'ac.garden': { sp: 'narr', t: 'THE PARADOX GARDEN. Opening later: puzzles about knowledge, identity, minds and right and wrong. Just inside the hedge, someone has left a little heap of sand.', end: true },
  'ac.board': { sp: 'narr', t: 'The Academy notice board. A map of the grounds is pinned to it.', fx: () => G.acMap(), end: true },
  'ac.studentA': { sp: 'narr', t: 'A student is scribbling on a slate. “I’m looking for a counterexample to ‘every rule has an exception.’ But if I find one... is that an exception to the rule, or proof of it? I need to sit down.”', end: true },
  'ac.studentB': { sp: 'narr', t: 'A student by the path: “Imani says every puzzle in the Deduction Hall has exactly one answer. So I tried every possible seating, all 120 of them. She’s right. It took me all morning.”', end: true },
  'ac.liar': { sp: 'narr', t: 'Under the lantern’s light, chalk letters on a garden stone: THIS SENTENCE IS FALSE. Tucked behind the stone is a card.', fx: () => G.acEarn('liar'), end: true },
  'ac.heapprop': { sp: 'narr', t: () => G.acHas('heap') ? 'The little heap of sand, and the chalk marks beside it. Still a heap, you think. Probably.' : 'A small heap of sand inside the hedge, with a stub of chalk on the ground beside it. Someone has been counting something here.', end: true },
  'ac.heap': { sp: 'narr', t: 'In the lantern light, chalk marks run along the hedge: 1 GRAIN: NOT A HEAP. ADD 1 GRAIN: STILL NOT A HEAP. ADD 1 GRAIN... SO NO PILE OF SAND IS EVER A HEAP?', next: 'ac.heap.1' },
  'ac.heap.1': { key: true, sp: 'narr', t: 'Yet there is a heap of sand right in front of you. Something has gone wrong. What do you think?',
    ch: [
      { id: 'line', t: 'There must be an exact grain where it becomes a heap. We just don’t know which.', go: 'ac.heap.2',
        why: { tone: 'ok', t: 'Some philosophers defend this: the line is real, but we can’t know where it is. It sounds strange, and it is a serious view.' } },
      { id: 'vague', t: '“Heap” is a vague word. Unclear cases in the middle don’t erase the clear ones.', go: 'ac.heap.2',
        why: { tone: 'ok', t: 'Many philosophers say something like this: dusk doesn’t show there’s no difference between day and night. The hard part is saying exactly what goes wrong in the chalk argument.' } },
      { id: 'none', t: 'Then there really are no heaps.', go: 'ac.heap.2',
        why: { tone: 'ok', t: 'That is a real position, held by a few philosophers. It has a cost: it means words like “heap,” “tall” or “bald” never strictly fit anything at all. Most philosophers find that cost too high, but the view can be defended, and you are free to hold it.' } },
    ] },
  'ac.heap.2': { sp: 'narr', t: 'Each step seemed harmless, yet the conclusion clashes with what almost everyone believes. Something has to give: an exact line nobody can find, a vague word with blurry edges, or no heaps at all. Most philosophers take one of the first two routes; a few take the third. That is what makes it a paradox, and why people still argue about it. Tucked under the chalk stub is a card.', fx: () => G.acEarn('heap'), end: true },
  'ac.heap.again': { sp: 'narr', t: '1 GRAIN: NOT A HEAP. ADD 1 GRAIN: STILL NOT A HEAP... The chalk argument is still there, and so is the heap.', end: true },
  'ac.cat': { sp: 'narr', t: () => G.acHas('converse') ? 'Imani’s black cat, washing a paw by the hall wall. Definitely black. Definitely not a raven.' : 'A black cat is washing a paw against the wall of the Deduction Hall. It looks at you as if you had asked it a question.', end: true },
  'ac.converse': { sp: 'narr', t: 'In the lantern light, charcoal letters on the hall wall, just along from the cat: ALL RAVENS ARE BLACK. SO ALL BLACK THINGS ARE RAVENS.', next: 'ac.converse.1' },
  'ac.converse.1': { key: true, sp: 'narr', t: 'Suppose the first sentence is true. Does the second follow from it?',
    ch: [
      { id: 'no', t: 'No. This cat is black and isn’t a raven.', go: 'ac.converse.2',
        why: { tone: 'good', t: 'Right. “All ravens are black” is about ravens. Turned around, it makes a new claim about every black thing, and one black cat breaks it.' } },
      { id: 'yes', t: 'Yes. It says the same thing, the other way round.', go: 'ac.converse.1',
        why: { tone: 'bad', t: 'Turning an “all” sentence around changes what it is about. The first is about ravens; the second is about every black thing. Is there a black thing nearby that isn’t a raven? Try again.' } },
      { id: 'false', t: 'No, so the first sentence must be false as well.', go: 'ac.converse.1',
        why: { tone: 'bad', t: 'The step is bad, but that doesn’t make the starting sentence false. “All ravens are black” can be true while its turned-around version is false. Try again.' } },
    ] },
  'ac.converse.2': { sp: 'narr', t: 'Someone has drawn a small tick under the writing. Behind a loose brick below it is a card.', fx: () => G.acEarn('converse'), end: true },
  'ac.converse.again': { sp: 'narr', t: 'ALL RAVENS ARE BLACK. SO ALL BLACK THINGS ARE RAVENS. The cat has wandered off; the charcoal hasn’t.', end: true },
  'ac.liar.again': { sp: 'narr', t: 'THIS SENTENCE IS FALSE. If it’s true, then it’s false. If it’s false, then it’s true. The Paradox Garden will have more of these.', end: true },
});

const ACADEMY = {
  map: 'academy', prefix: 'ac.', clueOrder: [], daylight: false,
  start: [14, 15],
  looks: {
    socrates: { robe: '#d8cdb4', trim: '#9c8a64', skin: '#c99a73', hair: '#b9b4ab' },
    dion: { robe: '#5c7a8e', trim: '#c9a86a', skin: '#b98262', hair: '#2a1d14' },
    mira: { robe: '#a6597f', trim: '#f0c27a', skin: '#8d5b3e', hair: '#1d1410' },
    imani: { robe: '#4f8a5c', trim: '#e8d39a', skin: '#6e4630', hair: '#151018' },
    studentA: { robe: '#d7a440', trim: '#f6e2a6', skin: '#e0b090', hair: '#a3542a' },
    studentB: { robe: '#6b4a8f', trim: '#d0b4ee', skin: '#9c6a4c', hair: '#3b2a1c' },
    hob: { robe: '#8a5a2c', trim: '#e6c27a', skin: '#d6a47e', hair: '#7a4a22', apron: '#5b6b3a' },
    petra: { robe: '#7a3f2c', trim: '#f0a070', skin: '#b07a56', hair: '#2a1a12', apron: '#3a3430' },
  },
  ents: [
    { id: 'socrates', map: 'academy', x: 4, y: 11, kind: 'npc', name: 'Socrates', look: 'socrates', act: () => !G.acHas('socrates') ? 'ac.soc.0' : G.acFlag('socfriend') ? 'ac.soc.more' : 'ac.sf.0' },
    { id: 'dion', map: 'academy', x: 6, y: 11, kind: 'npc', name: 'Dion', look: 'dion', act: () => !G.acHas('socrates') ? 'ac.soc.0' : G.acFlag('socfriend') ? 'ac.soc.more' : 'ac.sf.0' },
    { id: 'plaque', map: 'academy', x: 2, y: 9, kind: 'notice', name: 'Plaque: Socrates’ Square', act: () => 'ac.plaque' },
    { id: 'mira', map: 'academy', x: 9, y: 7, kind: 'npc', name: 'Mira', look: 'mira', act: () => 'ac.mira' },
    { id: 'theatredoor', map: 'academy', x: 15, y: 6, kind: 'portal', solid: false, enter: true, name: 'Strawman Theatre', act: () => { G.acTheatre(); return null; } },
    { id: 'argdoor', map: 'academy', x: 6, y: 6, kind: 'portal', solid: false, enter: true, name: 'Argument Workshop', act: () => { G.acWorkshop('argument'); return null; } },
    { id: 'imani', map: 'academy', x: 21, y: 7, kind: 'npc', name: 'Imani', look: 'imani', act: () => 'ac.imani' },
    { id: 'dedoor', map: 'academy', x: 23, y: 6, kind: 'portal', solid: false, enter: true, name: 'Deduction Hall', act: () => { G.acWorkshop('deduction'); return null; } },
    { id: 'forgedoor', map: 'academy', x: 26, y: 13, kind: 'portal', solid: false, enter: true, name: 'Symbolic Logic Forge', act: () => { G.acWorkshop('forge'); return null; } },
    { id: 'petra', map: 'academy', x: 28, y: 14, kind: 'npc', name: 'Petra, the smith', look: 'petra', act: () => 'ac.petra' },
    { id: 'lab', map: 'academy', label: 'LAB', x: 26, y: 19, kind: 'sign', name: 'The Evidence Laboratory (opening later)', act: () => 'ac.lab' },
    { id: 'garden', map: 'academy', label: 'GARDEN', x: 5, y: 15, kind: 'sign', name: 'The Paradox Garden (opening later)', act: () => 'ac.garden' },
    { id: 'board', map: 'academy', x: 11, y: 8, kind: 'notice', name: 'Notice board and map', act: () => 'ac.board' },
    { id: 'gate', map: 'academy', x: 14, y: 20, kind: 'portal', solid: false, enter: true, name: 'The Adventure Gate', act: () => { G.acGate(); return null; } },
    { id: 'pedestal', map: 'academy', x: 17, y: 18, kind: 'pedestal', name: 'The Lantern of the Eight Adventures', act: () => { G.acGate(); return null; } },
    { id: 'fountain', map: 'academy', x: 14, y: 11, kind: 'fountain', nointer: true, name: 'Fountain' },
    { id: 'benchA', map: 'academy', x: 11, y: 13, kind: 'bench', nointer: true, name: 'Bench' },
    { id: 'benchB', map: 'academy', x: 17, y: 13, kind: 'bench', nointer: true, name: 'Bench' },
    { id: 'planterA', map: 'academy', x: 9, y: 9, kind: 'planter', nointer: true, name: 'Planter' },
    { id: 'planterB', map: 'academy', x: 19, y: 9, kind: 'planter', nointer: true, name: 'Planter' },
    { id: 'studentA', map: 'academy', x: 16, y: 9, kind: 'npc', name: 'A student', look: 'studentA', act: () => 'ac.studentA' },
    { id: 'studentB', map: 'academy', x: 12, y: 16, kind: 'npc', name: 'A student', look: 'studentB', act: () => 'ac.studentB' },
    { id: 'hob', map: 'academy', x: 11, y: 17, kind: 'npc', name: 'Hob, the bridge-keeper', look: 'hob', act: () => { G.acBridge(); return null; } },
    { id: 'footbridge', map: 'academy', x: 10, y: 19, kind: 'footbridge', nointer: true, solid: false, name: 'Hob’s bridge' },
    { id: 'sandheap', map: 'academy', x: 4, y: 17, kind: 'sandheap', name: 'A little heap of sand', act: () => 'ac.heapprop' },
    { id: 'heap', map: 'academy', x: 5, y: 18, kind: 'chalk', hidden: true, solid: false, found: () => G.acHas('heap'), name: 'Chalk marks by the hedge', lines: ['1 GRAIN: NO', '+1: NO', '+1: ...?'], act: () => G.acHas('heap') ? 'ac.heap.again' : 'ac.heap' },
    { id: 'cat', map: 'academy', x: 27, y: 6, kind: 'cat', name: 'A black cat', act: () => 'ac.cat' },
    { id: 'converse', map: 'academy', x: 25, y: 5, kind: 'chalk', hidden: true, solid: false, found: () => G.acHas('converse'), ink: 'dark', name: 'Charcoal on the hall wall', lines: ['ALL RAVENS: BLACK', 'SO ALL BLACK:', 'RAVENS?'], act: () => G.acHas('converse') ? 'ac.converse.again' : 'ac.converse' },
    { id: 'liar', map: 'academy', x: 9, y: 19, kind: 'chalk', hidden: true, solid: false, found: () => G.acHas('liar'), lines: ['THIS SENTENCE', 'IS FALSE'], name: 'Chalk on a stone', act: () => G.acHas('liar') ? 'ac.liar.again' : 'ac.liar' },
  ],
  buildMaps({ grid, fill, MAPS }) {
    const W = 30, H = 26, g = grid(W, H, 1);   // rows below the Gate keep it clear of the on-screen controls
    fill(g, 0, 0, W - 1, 0, 8); fill(g, 0, 0, 0, H - 1, 8); fill(g, W - 1, 0, W - 1, H - 1, 8); fill(g, 0, H - 1, W - 1, H - 1, 8);
    fill(g, 13, H - 1, 15, H - 1, 0);                                 // the road south, out through the Adventure Gate
    fill(g, 8, 8, 20, 15, 7);                                         // the central square
    fill(g, 1, 9, 7, 13, 7);                                          // Socrates' Square
    fill(g, 2, 6, 27, 7, 0); fill(g, 13, 16, 15, H - 1, 0); fill(g, 21, 10, 23, 19, 0); fill(g, 7, 10, 8, 12, 0);
    fill(g, 1, 16, 8, 20, 8); fill(g, 3, 16, 6, 19, 1); g[16][5] = 1; // the Paradox Garden behind its hedge, gate on the north side
    fill(g, 10, 18, 12, 20, 2);                                       // a small pond
    fill(g, 1, 22, 11, 24, 8); fill(g, 17, 22, 28, 24, 8);            // the woods beyond the Gate
    const B = [
      { x: 3, y: 2, w: 7, h: 4, kind: 'books', label: 'ARGUMENT WORKSHOP' },
      { x: 12, y: 2, w: 6, h: 4, kind: 'theatre', label: 'STRAWMAN THEATRE' },
      { x: 20, y: 2, w: 7, h: 4, kind: 'court', label: 'DEDUCTION HALL' },
      { x: 24, y: 9, w: 5, h: 4, kind: 'forge', label: 'LOGIC FORGE' },
      { x: 24, y: 15, w: 5, h: 4, kind: 'healer', label: 'EVIDENCE LAB' },
    ];
    MAPS.academy = { id: 'academy', name: 'Lantern Academy', W, H, g, B, dark: false };
  },
  progress() { return 0; },
  zone() { return null; },
  trigger() { return null; },
  tasks() { return []; },
  logic: {}, workbench: {},
  hint() {
    if (!G.acHas('socrates')) return pointTo('socrates', 'There’s an old man in Socrates’ Square, west of the fountain, asking a guard what courage is. Go and listen.');
    if (!G.acDone('counterexample')) return pointTo('hob', 'Hob keeps a little bridge over the pond, south-west of the fountain. He says nothing can bring it down. Go and test it.');
    if (!G.acDone('argument')) return pointTo('argdoor', 'Mira’s Argument Workshop is the building in the north-west corner. Go in through the door.');
    if (!G.acDone('theatre')) return pointTo('theatredoor', 'There’s a little theatre between the Workshop and the Hall. Two actors keep getting each other’s arguments wrong. Go and see.');
    if (!G.acDone('deduction')) return pointTo('dedoor', 'Imani’s Deduction Hall is the building in the north-east corner, with the pillars.');
    if (!G.acDone('forge')) return pointTo('forgedoor', 'Petra’s Symbolic Logic Forge is east of the square, with the smoking chimney. She tests “if”s by trying to break them.');
    if (!G.acHas('liar')) return 'You’ve done everything that’s open. People say something is written by the Paradox Garden that you can only see with the lantern up.';
    if (!G.acHas('heap')) return pointTo('sandheap', 'Someone left a heap of sand inside the Paradox Garden’s hedge. I wonder what they were counting.');
    if (!G.acHas('converse')) return pointTo('cat', 'Imani’s cat sits by the Deduction Hall wall. It always looks as if it knows something about that wall.');
    return pointTo('gate', 'Everything that’s open, you’ve done. The Adventure Gate, south of the fountain, leads to the story of Lowmarket.');
  },

  /* skills, with the four stages of the teaching order. A skill is learned when its APPLY stage is done. */
  SKILLS: {
    argument: { name: 'Premises and conclusions', where: 'Argument Workshop' },
    restate: { name: 'Restating a view fairly', where: 'Strawman Theatre' },
    counterexample: { name: 'Counterexamples', where: 'Socrates’ Square and Hob’s bridge by the pond' },
    strawman: { name: 'Spotting a strawman', where: 'Argument Workshop' },
    validity: { name: 'Valid is not the same as true', where: 'Argument Workshop' },
    deduction: { name: 'Step-by-step deduction', where: 'Deduction Hall' },
    /* later skills, so adventures can name them now; their areas are not built yet */
    conditionals: { name: 'Conditionals and truth tables', where: 'Symbolic Logic Forge' },
    causation: { name: 'Cause and correlation', where: 'Evidence Laboratory (opening later)', later: true },
    sampling: { name: 'Fair samples', where: 'Evidence Laboratory (opening later)', later: true },
    sources: { name: 'Weighing sources', where: 'Evidence Laboratory (opening later)', later: true },
    steelman: { name: 'Steelmanning', where: 'Argument Workshop, a later bench', later: true },
  },
  /* each adventure's preparation. In v0.7.0 this is advice, never a lock. */
  ADVENTURES: [
    { n: 1, name: 'The Wells', skills: ['argument', 'counterexample', 'causation'] },
    { n: 2, name: 'The Market of Promises', skills: ['argument', 'strawman', 'restate'] },
    { n: 3, name: 'Temple of Syllogism', skills: ['validity', 'counterexample', 'deduction'] },
    { n: 4, name: 'The Truth Vaults', skills: ['validity', 'deduction', 'conditionals'] },
    { n: 5, name: 'The Grain Docks', skills: ['argument', 'sampling', 'causation'] },
    { n: 6, name: 'The Academy Fire', skills: ['counterexample', 'deduction', 'sources'] },
    { n: 7, name: 'The Common House', skills: ['argument', 'strawman', 'steelman'] },
    { n: 8, name: 'The Last Council', skills: ['strawman', 'validity', 'counterexample'] },
  ],
  CARDS: [
    { id: 'restate', name: 'Fair Restatement', kind: 'Tool', how: 'Finish the last scene in the Strawman Theatre.',
      text: 'Before you answer someone, say their view back in a way they would accept. If they would say “that’s not what I meant,” you were about to argue with a strawman. Disagreeing, even strongly, is not a strawman.',
      tool: 'Check each word of your restatement: did they actually say it? Then make your objection to what they did say.' },
    { id: 'socrates', name: 'Socrates', kind: 'Thinker', how: 'Listen to Socrates in Socrates’ Square.',
      text: 'Athens, about 470 to 399 BCE. He wrote nothing; we know him through Plato, Xenophon and Aristophanes. Plato shows him testing people’s definitions against cases.',
      tool: 'When someone says what a thing “is,” ask for the meaning, then test it against a case.' },
    { id: 'argument', name: 'Premise and Conclusion', kind: 'Tool', how: 'Finish the first bench in the Argument Workshop.',
      text: 'An argument gives reasons (premises) for a claim (the conclusion). Words like “so” and “therefore” often come before the conclusion; “because” and “since” before a premise.',
      tool: 'Before you agree or disagree, find the conclusion, then ask what is offered for it.' },
    { id: 'counterexample', name: 'Counterexample', kind: 'Tool', how: 'Bring down all four of Hob’s bridges, by the pond.',
      text: 'A single case that meets a claim’s condition and goes against it. It refutes claims about every case (all, never, always), not claims about most cases.',
      tool: 'Hear “all,” “every” or “never”? Look for one case that fits the condition and breaks the claim.' },
    { id: 'strawman', name: 'Strawman', kind: 'Tool', how: 'Finish the strawman bench in the Argument Workshop.',
      text: 'Answering a weaker or more extreme version of someone’s view than the one they hold. Spotting one doesn’t show their real view is right, or wrong.',
      tool: 'Before you answer, say their view back in a form they would accept.' },
    { id: 'validity', name: 'Valid Isn’t True', kind: 'Tool', how: 'Finish the validity bench in the Argument Workshop.',
      text: 'An argument is valid when its conclusion must be true if its premises are. A valid argument can still have false premises, and an invalid one can still reach a true conclusion.',
      tool: 'Ask two separate questions: do the steps hold? Are the premises true?' },
    { id: 'deduction', name: 'Deduction', kind: 'Tool', how: 'Solve the Deduction Hall’s last puzzle on your own.',
      text: 'Reasoning from fixed facts, one step at a time, ruling out what cannot be true until only what must be true is left.',
      tool: 'Write down what’s fixed first. Rule things out. Combine two clues when one alone isn’t enough.' },
    { id: 'ifthen', name: 'If… then', kind: 'Tool', how: 'Finish Petra’s bench in the Symbolic Logic Forge.',
      text: '“If P, then Q” is broken only when P happens and Q doesn’t. “Only if” names what is needed, not what is enough. Q happening doesn’t show that P did; no P doesn’t show no Q. “If P then Q” says the same as “if not Q, then not P.”',
      tool: 'To test an “if,” look for the one row that breaks it: P true and Q false. “A only if B” means “if A, then B.”' },
    { id: 'heap', name: 'The Heap', kind: 'Paradox', hidden: true, how: 'Somewhere in the Academy, only by lantern light.',
      text: 'A puzzle ancient Greek philosophers already argued about. One grain of sand isn’t a heap, and adding one grain never seems to make the difference. Yet almost everyone thinks heaps exist. It shows how vague words like “heap,” “tall” or “rich” work.',
      tool: 'When someone says “there’s no exact line, so there’s no real difference,” point to the clear cases at each end.' },
    { id: 'converse', name: 'Turned Around', kind: 'Tool', hidden: true, how: 'Somewhere in the Academy, only by lantern light.',
      text: '“All ravens are black” doesn’t mean “all black things are ravens.” Turning an “all” sentence around (its converse) changes what it is about, and can turn a true claim into a false one.',
      tool: 'When an “all” claim gets turned around, look for one thing that fits the new subject but not the old one.' },
    { id: 'liar', name: 'The Liar', kind: 'Paradox', hidden: true, how: 'Somewhere in the Academy, only by lantern light.',
      text: '“This sentence is false.” If it’s true, it’s false; if it’s false, it’s true. Ancient Greek writers already argued over versions of it; it is often linked to Eubulides of Miletus (4th century BCE).',
      tool: 'Not every sentence that looks like a claim can simply be true or false. The Paradox Garden will test this.' },
  ],
};

/* ---------- THE ARGUMENT WORKSHOP: four benches, each SHOW → GUIDE → PRACTICE → APPLY ---------- */
ACADEMY.WORKSHOPS = {
  argument: {
    title: 'The Argument Workshop', host: 'mira',
    welcome: 'Four benches, four tools. Take them in order or come back to any of them. You can always leave and return.',
    benches: [
      /* v0.8.1: this bench is played as the Keystone Arch. Each step is an argument built as an arch: the conclusion is the
         keystone and the premises hold it up. The player picks the keystone, then pulls the other stones one at a time and
         says first what will happen: a premise makes the arch sag (it is put back); a remark comes out and nothing moves.
         Same bench id, four steps, skill and card, so saved progress means what it meant. Every sentence keeps its role and
         its why; the arch only shows what the role means. */
      { id: 'argument', skill: 'argument', card: 'argument', title: 'Premises and conclusions', place: 'Built as the Keystone Arch: pull out a stone and see what falls.',
        steps: [
          { kind: 'arch', title: 'The Bakery',
            t: 'An argument is like an arch. The keystone at the top is the conclusion; the stones that hold it up are the premises. Watch Mira set the keystone and test one stone. Then it’s your turn.',
            say: 'Tam said this at the bakery this morning. Let’s see what holds it up.',
            sentences: [
              { t: 'The bakery will be closed today.', role: 'conclusion', why: 'This is the claim Tam wants us to accept, and the other sentences are reasons for it: the conclusion.' },
              { t: 'Every shop on Harbor Row closes on festival days.', role: 'premise', why: 'Take it out and nothing says festival days matter. The argument loses support: a premise.' },
              { t: 'The bakery is on Harbor Row.', role: 'premise', why: 'Take it out and the rule about Harbor Row no longer reaches the bakery: a premise.' },
              { t: 'Today is a festival day.', role: 'premise', why: 'Take it out and nothing says the rule applies today: a premise.' },
              { t: 'Their cinnamon buns are the best in Aster.', role: 'neither', why: 'Maybe so! But it gives no reason to think the bakery is closed. Take it out and the argument loses nothing: a remark, neither premise nor conclusion.' }],
            demo: { pull: 1, key: 'Mira lifts the keystone into place: “The bakery will be closed today.” That’s the claim the other sentences are reasons for.', pullSay: 'Now she pulls one stone out: “Every shop on Harbor Row closes on festival days.” Watch the arch.' },
            lesson: 'Tam said the conclusion first. Order doesn’t tell you which is which: what holds up what does.' },
          { kind: 'arch', guided: true, title: 'The Garden',
            t: 'Your turn, with help. I’ve set the keystone. Pull each stone and say first what will happen.',
            say: 'Here’s one about the garden. I’ve set the keystone for you.',
            sentences: [
              { t: 'So we should water the garden tonight.', role: 'conclusion', given: true },
              { t: 'It hasn’t rained for a week.', role: 'premise', why: 'A dry week is a reason the garden needs water, so it supports the conclusion: a premise.' },
              { t: 'The garden looks lovely this year.', role: 'neither', why: 'It’s about the garden, but it gives no reason to water it tonight. Take it out and the argument is just as strong: a remark.' },
              { t: 'The forecast says tomorrow will be hot.', role: 'premise', why: 'A hot day tomorrow is a reason to water tonight, so it supports the conclusion: a premise.' }],
            hint: '“So” usually comes just before a conclusion. For each other sentence, ask: is it a reason to water tonight? If taking it out loses no support, it’s a remark.',
            lesson: 'A premise holds the conclusion up. A remark can be true, even pleasant, and still hold nothing up.' },
          { kind: 'arch', title: 'The Harbor',
            t: 'Now with less help. Find the keystone yourself, then test every other stone.',
            say: 'Someone at the harbor argued this about Lena. Which stone is the keystone?',
            sentences: [
              { t: 'Lena can’t have taken the boat out at dawn.', role: 'conclusion', why: 'This is what the others are reasons for: the conclusion.' },
              { t: 'The boat was chained to the pier until noon.', role: 'premise', why: 'If it was chained, nobody without the key could take it: a premise.' },
              { t: 'Lena is the best rower in the harbor.', role: 'neither', why: 'It’s about Lena and boats, so it sounds relevant. But being a good rower gives no reason she couldn’t take the boat. Take it out and nothing is lost: a remark.' },
              { t: 'Only the harbormaster has the key to that chain.', role: 'premise', why: 'This links the chain to one person: a premise.' },
              { t: 'Lena isn’t the harbormaster.', role: 'premise', why: 'Together with the key, this rules Lena out: a premise.' }],
            hint: 'First find the sentence the others support. Then ask of each one left: if I took it out, would the argument lose support?',
            lesson: 'A remark can sound relevant. Lena being a fine rower is about boats, but it holds nothing up.' },
          { kind: 'arch', apply: true, title: 'The Pier',
            t: 'A new one, on your own.',
            say: 'A sailor said this on the pier. It’s all yours.',
            sentences: [
              { t: 'What a windy morning.', role: 'neither', why: 'Wind might matter to a ferry, but nothing here says the ferry stops for wind. As said, it gives no reason: a remark.' },
              { t: 'The ferry won’t sail today,', role: 'conclusion', why: 'The other sentences are reasons for this: the conclusion.' },
              { t: 'since the ferry never sails when the harbor flags are red,', role: 'premise', why: '“Since” brings in a reason: a premise.' },
              { t: 'and the flags are red.', role: 'premise', why: 'With the rule about flags, this gives the reason: a premise.' }],
            hint: 'A remark can sit next to an argument without being part of it. “Since” often comes before a premise.',
            lesson: 'Words like “so” and “since” are clues, not proof. The test is always the same: take a stone out and see what falls.' },
        ] },
      /* v0.8.0: this bench is played outdoors, at the Bridge of Always. Each step is a bridge built on a claim about every case.
         The player sends cases to it and watches what each one does (ACL.fate), then picks the claim to rebuild on (ACL.stands).
         The bench keeps its id and its four steps, so saved progress means what it meant before. */
      { id: 'counterexample', skill: 'counterexample', card: 'counterexample', title: 'Counterexamples', place: 'Played at Hob’s bridge, by the pond. You can start it from here too.',
        steps: [
          { kind: 'bridge', title: 'Every Bird', sky: '#bfe0ee',
            t: 'Hob builds bridges on claims. The gate lets through only what the claim is about. Watch him send the sparrow, then it’s your turn.',
            brag: 'I built this bridge on a sure thing:',
            claim: { t: 'Every bird can fly.', word: 'EVERY', gate: 'BIRDS', about: 'birds', if: (v) => v.bird, then: (v) => v.flies },
            ask: ['Is it a bird?', 'Can it fly?'],
            cases: [
              { id: 'sparrow', v: { bird: true, flies: true }, t: 'A sparrow', draw: { kind: 'sparrow' }, why: 'A sparrow is a bird, and it can fly. It fits the claim, so it crosses and the bridge holds. A case that fits can’t bring a bridge down.' },
              { id: 'bat', v: { bird: false, flies: true }, t: 'A bat', draw: { kind: 'bat' }, why: 'A bat can fly, but it isn’t a bird. The claim isn’t about bats, so the gate turns it back. It can’t test this bridge.' },
              { id: 'penguin', v: { bird: true, flies: false }, t: 'A penguin', draw: { kind: 'penguin' }, why: 'A penguin is a bird, and it can’t fly. It meets the condition and breaks the claim: a counterexample. One is enough to bring down an “every.”' }],
            demo: { send: 'sparrow', say: 'Hob sends the sparrow. Is it a bird? Yes. Can it fly? Yes. So he says it will cross.', repair: 'same', resay: 'Hob rebuilds it just as it was, on the very same claim.' },
            repairs: [
              { q: 'same', t: 'Every bird can fly.', word: 'EVERY', why: 'The same claim falls the same way. The penguin is still a bird that can’t fly.' },
              { q: 'opposite', t: 'No bird can fly.', word: 'NO', why: 'That goes too far. The penguin shows “every” is false. It doesn’t show the opposite: the sparrow is a bird, and it can fly.' },
              { q: 'honest', t: 'At least one bird can’t fly.', word: 'AT LEAST ONE', why: 'That is exactly what the penguin shows, and no more. No single case can break this claim. One case is what holds it up.' }],
            lesson: 'One counterexample brings down a claim about every case. Afterwards you can honestly say only what that case showed.' },
          { kind: 'bridge', guided: true, title: 'Twos and Fours', sky: '#c9e2d2',
            t: 'Your turn, with help. For each traveller, ask the two questions, then say what it will do.',
            brag: 'Numbers never let you down:',
            claim: { t: 'Every whole number that divides exactly by 2 also divides exactly by 4.', word: 'EVERY', gate: 'DIVIDES BY 2', about: 'whole numbers that divide exactly by 2', if: (v) => v % 2 === 0, then: (v) => v % 4 === 0 },
            ask: ['Does it divide exactly by 2?', 'Does it divide exactly by 4?'],
            cases: [
              { id: 'n8', v: 8, t: '8', draw: { kind: 'num', n: 8 }, why: '8 divides exactly by 2, and by 4 as well. It fits the claim, so it crosses and the bridge holds.' },
              { id: 'n3', v: 3, t: '3', draw: { kind: 'num', n: 3 }, why: '3 doesn’t divide exactly by 2, so the claim says nothing about it. The gate turns it back.' },
              { id: 'n5', v: 5, t: '5', draw: { kind: 'num', n: 5 }, why: '5 doesn’t divide by 4, which sounds promising. But it doesn’t divide exactly by 2, so the claim isn’t about it. The gate turns it back.' },
              { id: 'n6', v: 6, t: '6', draw: { kind: 'num', n: 6 }, why: '6 divides exactly by 2, but not by 4. It meets the condition and breaks the claim: a counterexample.' }],
            repairs: [
              { q: 'same', t: 'Every whole number that divides exactly by 2 also divides exactly by 4.', word: 'EVERY', why: 'The same claim falls the same way. 6 still divides by 2 and not by 4.' },
              { q: 'opposite', t: 'No whole number that divides exactly by 2 divides exactly by 4.', word: 'NO', why: 'That goes too far. 6 shows “every” is false. It doesn’t show the opposite: 8 divides exactly by 2 and by 4.' },
              { q: 'honest', t: 'At least one whole number divides exactly by 2 but not by 4.', word: 'AT LEAST ONE', why: 'Exactly what 6 shows, and no more. One case holds this claim up.' }],
            lesson: 'Two questions sort every case. Is the claim about it? Does it go against the claim? Two yeses make a counterexample.' },
          { kind: 'bridge', title: 'Four Equal Sides', sky: '#d8dcea',
            t: 'Now with less help. Say what each traveller will do before it sets off.',
            brag: 'Anyone can see this one is solid:',
            claim: { t: 'Every shape with four equal sides is a square.', word: 'EVERY', gate: '4 EQUAL SIDES', about: 'shapes with four equal sides', if: (v) => v.sides === 4 && v.equal, then: (v) => v.square },
            ask: ['Does it have four equal sides?', 'Is it a square?'],
            cases: [
              { id: 'square', v: { sides: 4, equal: true, square: true }, t: 'A square', draw: { kind: 'shape', shape: 'square' }, why: 'A square has four equal sides and is a square. It fits the claim, so it crosses and the bridge holds.' },
              { id: 'rect', v: { sides: 4, equal: false, square: false }, t: 'A long rectangle', draw: { kind: 'shape', shape: 'rect' }, why: 'A long rectangle has four sides, but they aren’t all equal, so the claim isn’t about it. The gate turns it back.' },
              { id: 'tri', v: { sides: 3, equal: true, square: false }, t: 'A triangle', d: 'A triangle with three equal sides', draw: { kind: 'shape', shape: 'tri' }, why: 'Its sides are equal, but there are only three. The claim is about shapes with four equal sides, so it says nothing about this one. The gate turns it back.' },
              { id: 'rhombus', v: { sides: 4, equal: true, square: false }, t: 'A leaning diamond', d: 'A leaning diamond: four equal sides, but no square corners (a rhombus)', draw: { kind: 'shape', shape: 'rhombus' }, why: 'It has four equal sides and is not a square, because its corners aren’t square corners. It meets the condition and breaks the claim: a counterexample.' }],
            repairs: [
              { q: 'same', t: 'Every shape with four equal sides is a square.', word: 'EVERY', why: 'The same claim falls the same way. The leaning diamond still has four equal sides and still isn’t a square.' },
              { q: 'opposite', t: 'No shape with four equal sides is a square.', word: 'NO', why: 'That goes too far. The diamond shows “every” is false. It doesn’t show the opposite: a square has four equal sides, and it is a square.' },
              { q: 'honest', t: 'At least one shape with four equal sides is not a square.', word: 'AT LEAST ONE', why: 'Exactly what the leaning diamond shows, and no more.' }],
            lesson: 'A case can look right and still be outside the claim. Check the condition first.' },
          { kind: 'bridge', apply: true, title: 'The Docks', sky: '#e8d8c0',
            t: 'A new one, on your own. Notice that this claim says “nobody.”',
            brag: 'Pell told me this, and Pell is never wrong:',
            claim: { t: 'Nobody who works at the docks can read.', word: 'NOBODY', gate: 'DOCK WORKERS', about: 'people who work at the docks', if: (v) => v.docks, then: (v) => !v.reads },
            ask: ['Do they work at the docks?', 'Can they read?'],
            cases: [
              { id: 'sabine', v: { docks: false, reads: true }, t: 'Sabine', d: 'Sabine, the healer, who reads every day', draw: { kind: 'person', look: { robe: '#4f8a5c', trim: '#cfe8c8', skin: '#8d5b3e', hair: '#1d1410', apron: '#f2efe4' } }, why: 'Sabine reads, but she doesn’t work at the docks, so Pell’s claim isn’t about her. The gate turns her back.' },
              { id: 'tobin', v: { docks: true, reads: true }, t: 'Tobin', d: 'Tobin, a net-mender on the pier, who keeps the dock ledger', draw: { kind: 'person', look: { robe: '#7d6a4a', trim: '#c7b48e', skin: '#b98262', hair: '#cfcfcf', hat: '#5b4a32' } }, why: 'Tobin works at the docks, and he reads. One such person shows “nobody” is false: a counterexample.' },
              { id: 'docker', v: { docks: true, reads: false }, t: 'A docker', d: 'A docker who never learned to read', draw: { kind: 'person', look: { robe: '#5a6a7a', trim: '#b8c4cc', skin: '#c99a73', hair: '#3b2a1c' } }, why: 'He works at the docks and can’t read. That fits Pell’s claim, so he crosses and the bridge holds, however many like him there are.' },
              { id: 'baker', v: { docks: false, reads: false }, t: 'A baker', d: 'A baker in the square who can’t read', draw: { kind: 'person', look: { robe: '#c9a25a', trim: '#f3e6c0', skin: '#e0b090', hair: '#8a4a2a', apron: '#f2efe4' } }, why: 'She can’t read, which sounds like Pell’s point. But she doesn’t work at the docks, so his claim isn’t about her. The gate turns her back.' }],
            repairs: [
              { q: 'same', t: 'Nobody who works at the docks can read.', word: 'NOBODY', why: 'The same claim falls the same way. Tobin still works at the docks, and he still reads.' },
              { q: 'opposite', t: 'Everyone who works at the docks can read.', word: 'EVERYONE', why: 'That goes too far. Tobin shows “nobody” is false. He doesn’t show the opposite: one docker here never learned to read.' },
              { q: 'honest', t: 'At least one person who works at the docks can read.', word: 'AT LEAST ONE', why: 'Exactly what Tobin shows, and no more.' }],
            lesson: '“Nobody,” “never,” “always,” “every”: each claims every case, so one counterexample is enough. It shows the claim is false as stated, not that the opposite is true.' },
        ] },
      { id: 'strawman', skill: 'strawman', card: 'strawman', title: 'Strawmen',
        steps: [
          { kind: 'show', shows: ['fair', 'unfair'], t: 'A strawman answers a view the other person doesn’t hold. Watch.',
            frames: [
              'Ana says: “Let’s close the market road to carts on festival days, so children can walk safely.”',
              'Bram replies: “Ana wants to ban carts forever and starve every shop in town.” That isn’t what Ana said. Bram is answering a more extreme view, which is easier to knock down. That’s a strawman.',
              'A fair reply takes on what she actually proposed: “Closing it on festival days would hold up the bakers’ deliveries. Could carts use the east lane those days?”',
              'Spotting the strawman doesn’t prove Ana right. It just means Bram hasn’t answered her yet.'] },
          { kind: 'pick', guided: true, t: 'Your turn, with help. Dell says: “The fish market should open an hour later in winter, when it’s dark at six.” Which reply is a strawman?',
            hint: 'Look for the reply that answers a bigger or different claim than Dell made.',
            options: [
              { t: '“So Dell wants the market shut half the year.”', ok: true, why: 'Dell asked for one hour later, in winter. Answering “shut half the year” is answering a view Dell doesn’t hold.' },
              { t: '“An hour later in winter would miss the early ferry buyers.”', ok: false, why: 'This is a fair objection: it takes on exactly what Dell proposed.' },
              { t: '“Is it really dark at six in winter here? Let’s check.”', ok: false, why: 'This tests one of Dell’s reasons. That’s fair questioning, not a strawman.' }] },
          { kind: 'pick', t: 'On your own. Hale says: “The council should publish how it spends the harbor levy.” Which reply is fair?',
            hint: 'A fair reply answers what Hale actually said.',
            options: [
              { t: '“Hale thinks every councillor is a thief.”', ok: false, why: 'Hale asked for published spending. Accusing him of calling everyone a thief answers a claim he didn’t make.' },
              { t: '“Publishing it every month would cost clerk time; would once a year do?”', ok: true, why: 'This answers the real proposal and raises a real cost. That’s a fair reply, whether or not it wins.' },
              { t: '“Hale just wants attention.”', ok: false, why: 'This is about Hale, not his proposal. Even if it were true, it wouldn’t answer whether spending should be published.' }] },
          { kind: 'pick', apply: true, t: 'A new one, no help. Oren says: “Students should be able to borrow books overnight.” Which restatement would Oren accept as his view?',
            hint: 'The best restatement is the one Oren would say “yes, that’s what I mean” to.',
            options: [
              { t: '“Oren wants the library to give its books away.”', ok: false, why: 'Borrowing overnight isn’t giving away. Oren would reject this as his view.' },
              { t: '“Oren wants students to be able to take a book home for a night and bring it back.”', ok: true, why: 'This says his view in a form he would accept. Starting from here, any objection is about his real proposal.' },
              { t: '“Oren doesn’t care if books get lost.”', ok: false, why: 'Nothing he said shows that. This puts a careless motive in his mouth.' }] },
        ] },
      /* v0.8.2 the Cistern: validity as a leak to find. Each argument is a stone vessel; a situation is poured in and, by the
         exact evaluators, won't pour (a premise is false in it), holds (premises and conclusion true) or leaks (premises
         true, conclusion false: the argument is invalid). A vessel is called sealed only after Mira's tries show that every
         way to make the conclusion false breaks a premise; LOGIC.valid confirms it. Same bench id, four steps, skill, card. */
      { id: 'validity', skill: 'validity', card: 'validity', title: 'The Cistern: valid isn’t the same as true',
        steps: [
          { kind: 'cistern', title: 'Fish and Cat', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
            t: 'Watch first. I’ll test the first vessel; the second is yours.',
            say: 'An argument is a vessel. Pour in a situation where every premise is true. If the conclusion is false there too, it leaks.',
            demo: { pour: ['real', 'pretend'], say: 'This is the real harbor. Is every premise true here?', resay: 'Now a pretend sea, where fish fly.', sealSay: 'Nothing leaked yet, but two pours prove nothing. I’ll try every way to make it leak.' },
            lesson: 'Valid is about the steps: if the premises were true, the conclusion would have to be. True is about the facts. A valid argument can still have a false premise, and an invalid one can still end on something true.',
            vessels: [
              { premises: ['All fish can fly.', 'Sal is a fish.'], conclusion: 'Sal can fly.', terms: ['fish', 'flier'], badges: { fish: 'fish', flier: 'can fly' }, unsound: 1,
                f: { p: [{ all: ['fish', 'flier'] }, { is: ['Sal', 'fish'] }], c: { is: ['Sal', 'flier'] } },
                tray: [
                  { id: 'real', t: 'The real harbor', people: { Sal: ['fish'], Gil: ['flier'] }, why: 'Won’t pour: premise 1 is false here. Sal is a fish that can’t fly, so “All fish can fly” fails. This pour can’t test for a leak.' },
                  { id: 'pretend', t: 'A pretend sea', people: { Sal: ['fish', 'flier'] }, why: 'Holds: both premises are true here, and so is the conclusion. One pour that holds doesn’t prove the vessel sealed.' },
                  { id: 'pond', t: 'A pond', people: { Sal: ['fish', 'flier'], Fin: ['fish'] }, why: 'Won’t pour: premise 1 is false here. Fin is a fish that doesn’t fly. This pour can’t test for a leak.' }],
                tries: [
                  { t: 'Sal can’t fly, still a fish', people: { Sal: ['fish'] }, why: 'Won’t pour: premise 1 is false here. A fish that can’t fly breaks “All fish can fly.”' },
                  { t: 'Sal can’t fly, not a fish', people: { Sal: [] }, why: 'Won’t pour: premise 2 is false here. Then Sal isn’t a fish.' }],
                seal: 'To leak, Sal would have to be a fish that can’t fly while every fish flies. Every way to try it breaks a premise: sealed. Valid. In the real world premise 1 is false, so it isn’t sound.' },
              { premises: ['Some cats are black.', 'Tom is a cat.'], conclusion: 'Tom is black.', terms: ['cat', 'black'], badges: { cat: 'cat', black: 'black' },
                f: { p: [{ some: ['cat', 'black'] }, { is: ['Tom', 'cat'] }], c: { is: ['Tom', 'black'] } },
                tray: [
                  { id: 'tomblack', t: 'One black cat', people: { Tom: ['cat', 'black'] }, why: 'Holds: Tom is a black cat, so both premises and the conclusion are true here. That shows nothing about other situations.' },
                  { id: 'kit', t: 'Two cats', people: { Tom: ['cat'], Kit: ['cat', 'black'] }, why: 'Leaks: both premises are true here (Kit is a black cat, and Tom is a cat), but Tom isn’t black. Premises true, conclusion false: the argument is invalid.' },
                  { id: 'grey', t: 'One grey cat', people: { Tom: ['cat'] }, why: 'Won’t pour: premise 1 is false here. With no black cat, “Some cats are black” fails. This pour can’t test for a leak.' }] }] },
          { kind: 'cistern', guided: true, title: 'Dragon and Swimmer', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
            t: 'Your turn, with help. Pour situations into each vessel, then call it.',
            say: 'Pretend the premises are true, even if they sound silly. Then hunt for a way the conclusion could still be false.',
            lesson: 'Dragons don’t exist, but that’s about the facts. The steps still hold. And a vessel can leak even when its conclusion sounds true.',
            vessels: [
              { premises: ['All dragons are green.', 'Ember is a dragon.'], conclusion: 'Ember is green.', terms: ['dragon', 'green'], badges: { dragon: 'dragon', green: 'green' },
                f: { p: [{ all: ['dragon', 'green'] }, { is: ['Ember', 'dragon'] }], c: { is: ['Ember', 'green'] } },
                tray: [
                  { id: 'green', t: 'A green dragon', people: { Ember: ['dragon', 'green'] }, why: 'Holds: Ember is a green dragon, so both premises and the conclusion are true here.' },
                  { id: 'moss', t: 'Ember and Moss', people: { Ember: ['dragon'], Moss: ['green'] }, why: 'Won’t pour: premise 1 is false here. Ember is a dragon that isn’t green. This pour can’t test for a leak.' },
                  { id: 'lizard', t: 'Ember the lizard', people: { Ember: ['green'] }, why: 'Won’t pour: premise 2 is false here. Ember isn’t a dragon. This pour can’t test for a leak.' }],
                tries: [
                  { t: 'Ember not green, still a dragon', people: { Ember: ['dragon'] }, why: 'Won’t pour: premise 1 is false here. A dragon that isn’t green breaks “All dragons are green.”' },
                  { t: 'Ember not green, not a dragon', people: { Ember: [] }, why: 'Won’t pour: premise 2 is false here. Then Ember isn’t a dragon.' }],
                seal: 'A leak needs Ember to be a dragon that isn’t green while every dragon is green. Every way to try it breaks a premise: sealed. Valid, even though dragons don’t exist.' },
              { premises: ['All sailors can swim.', 'Mara can swim.'], conclusion: 'Mara is a sailor.', terms: ['sailor', 'swimmer'], badges: { sailor: 'sailor', swimmer: 'can swim' },
                f: { p: [{ all: ['sailor', 'swimmer'] }, { is: ['Mara', 'swimmer'] }], c: { is: ['Mara', 'sailor'] } },
                tray: [
                  { id: 'both', t: 'Mara the sailor', people: { Mara: ['sailor', 'swimmer'] }, why: 'Holds: Mara is a sailor who swims, so both premises and the conclusion are true here.' },
                  { id: 'jory', t: 'Mara and Jory', people: { Mara: ['swimmer'], Jory: ['sailor', 'swimmer'] }, why: 'Leaks: every sailor (Jory) swims and Mara swims, so both premises are true, but Mara isn’t a sailor. Premises true, conclusion false: the argument is invalid.' },
                  { id: 'sinks', t: 'A sailor who sinks', people: { Mara: ['sailor'] }, why: 'Won’t pour: premise 1 is false here. Mara is a sailor who can’t swim. This pour can’t test for a leak.' }] }] },
          { kind: 'cistern', title: 'Three Vessels', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
            t: 'Practise. Three vessels.',
            say: 'Three vessels. One of them is sealed, and its premises are true as well.',
            lesson: 'Sound means valid, with true premises. Only then must the conclusion be true.',
            vessels: [
              { premises: ['No fish are birds.', 'All salmon are fish.'], conclusion: 'No salmon are birds.', terms: ['fish', 'bird', 'salmon'], badges: { fish: 'fish', bird: 'bird', salmon: 'salmon' }, sound: true,
                f: { p: [{ no: ['fish', 'bird'] }, { all: ['salmon', 'fish'] }], c: { no: ['salmon', 'bird'] } },
                tray: [
                  { id: 'river', t: 'A river and a gull', people: { Sal: ['salmon', 'fish'], Gil: ['bird'] }, why: 'Holds: no fish is a bird and every salmon is a fish, and no salmon is a bird here.' },
                  { id: 'odd', t: 'A feathered fish', people: { Sal: ['salmon', 'fish', 'bird'] }, why: 'Won’t pour: premise 1 is false here. Sal is a fish that is also a bird. This pour can’t test for a leak.' },
                  { id: 'gullmon', t: 'A salmon-bird', people: { Sal: ['salmon', 'bird'] }, why: 'Won’t pour: premise 2 is false here. Sal is a salmon that isn’t a fish. This pour can’t test for a leak.' }],
                tries: [
                  { t: 'A salmon-bird that’s a fish', people: { Sal: ['salmon', 'bird', 'fish'] }, why: 'Won’t pour: premise 1 is false here. Then a fish is a bird.' },
                  { t: 'A salmon-bird that isn’t a fish', people: { Sal: ['salmon', 'bird'] }, why: 'Won’t pour: premise 2 is false here. Then a salmon isn’t a fish.' }],
                seal: 'A leak needs a salmon that is a bird. But every salmon is a fish, and no fish is a bird. Every way to try it breaks a premise: sealed. Valid, and its premises are true as well: sound.' },
              { premises: ['Some students are musicians.', 'Some musicians are sailors.'], conclusion: 'Some students are sailors.', terms: ['student', 'musician', 'sailor'], badges: { student: 'student', musician: 'musician', sailor: 'sailor' },
                f: { p: [{ some: ['student', 'musician'] }, { some: ['musician', 'sailor'] }], c: { some: ['student', 'sailor'] } },
                tray: [
                  { id: 'ana', t: 'Ana does it all', people: { Ana: ['student', 'musician', 'sailor'] }, why: 'Holds: Ana is a student, a musician and a sailor, so both premises and the conclusion are true here.' },
                  { id: 'two', t: 'Ana and Bo', people: { Ana: ['student', 'musician'], Bo: ['musician', 'sailor'] }, why: 'Leaks: a student plays (Ana) and a musician sails (Bo), so both premises are true, but no student is a sailor. Premises true, conclusion false: the argument is invalid.' },
                  { id: 'quiet', t: 'A quiet student', people: { Ana: ['student'], Bo: ['musician', 'sailor'] }, why: 'Won’t pour: premise 1 is false here. No student is a musician. This pour can’t test for a leak.' }] },
              { premises: ['All squares have four sides.', 'Tile has four sides.'], conclusion: 'Tile is a square.', terms: ['square', 'foursided'], badges: { square: 'square', foursided: 'four sides' },
                f: { p: [{ all: ['square', 'foursided'] }, { is: ['Tile', 'foursided'] }], c: { is: ['Tile', 'square'] } },
                tray: [
                  { id: 'sq', t: 'A square tile', people: { Tile: ['square', 'foursided'] }, why: 'Holds: Tile is a square with four sides, so both premises and the conclusion are true here.' },
                  { id: 'odd', t: 'A three-sided square', people: { Tile: ['square'] }, why: 'Won’t pour: premise 1 is false here. Tile is a square without four sides. This pour can’t test for a leak.' },
                  { id: 'rect', t: 'Tile and Dot', people: { Tile: ['foursided'], Dot: ['square', 'foursided'] }, why: 'Leaks: every square (Dot) has four sides and so does Tile, so both premises are true, but Tile, a long rectangle, isn’t a square. Premises true, conclusion false: the argument is invalid.' }] }] },
          { kind: 'cistern', apply: true, title: 'The Poets', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
            t: 'A new one, on your own.',
            say: 'Last vessel. Test it, and call it.',
            lesson: 'To show an argument invalid, find one situation where every premise is true and the conclusion is false. To call it valid, every way to make the conclusion false must break a premise.',
            vessels: [
              { premises: ['All poets are dreamers.', 'Some dreamers are sailors.'], conclusion: 'Some poets are sailors.', terms: ['poet', 'dreamer', 'sailor'], badges: { poet: 'poet', dreamer: 'dreamer', sailor: 'sailor' },
                f: { p: [{ all: ['poet', 'dreamer'] }, { some: ['dreamer', 'sailor'] }], c: { some: ['poet', 'sailor'] } },
                tray: [
                  { id: 'ada', t: 'Ada alone', people: { Ada: ['poet', 'dreamer', 'sailor'] }, why: 'Holds: Ada is a poet, a dreamer and a sailor, so both premises and the conclusion are true here.' },
                  { id: 'adabo', t: 'Ada and Bo', people: { Ada: ['poet', 'dreamer'], Bo: ['dreamer', 'sailor'] }, why: 'Leaks: every poet (Ada) dreams and a dreamer (Bo) sails, so both premises are true, but no poet is a sailor. Premises true, conclusion false: the argument is invalid.' },
                  { id: 'wake', t: 'A wide-awake poet', people: { Ada: ['poet'], Bo: ['dreamer', 'sailor'] }, why: 'Won’t pour: premise 1 is false here. Ada is a poet who isn’t a dreamer. This pour can’t test for a leak.' }] }] },
        ] },
    ],
  },

  /* ---------- THE DEDUCTION HALL: one bench of seating puzzles, SHOW → GUIDE → PRACTICE → APPLY ---------- */
  deduction: {
    title: 'The Deduction Hall', host: 'imani',
    welcome: 'Five people, five seats in a row, numbered 1 to 5 from left to right. Every puzzle has exactly one answer, and you can prove it.',
    benches: [
      { id: 'deduction', skill: 'deduction', card: 'deduction', title: 'Seating puzzles',
        steps: [
          { kind: 'demo', t: 'Watch me solve one. The grid shows who could still sit where. A cross means “ruled out.”',
            puzzle: { people: ['Ana', 'Ben', 'Cai', 'Dee', 'Eli'],
              clues: [{ at: ['Cai', 3], t: 'Cai sits in seat 3.' }, { end: 'Ana', t: 'Ana sits at one end.' }, { rightOf: ['Ben', 'Cai'], t: 'Ben sits immediately to the right of Cai.' },
                { notNextTo: ['Dee', 'Ben'], t: 'Dee does not sit next to Ben.' }, { leftOfAny: ['Eli', 'Dee'], t: 'Eli sits somewhere to the left of Dee.' }] },
            narration: [
              'Clue 1 is a fixed fact: Cai is in seat 3. So Cai is nowhere else, and nobody else is in seat 3.',
              'Clue 2: Ana is at an end, seat 1 or seat 5. Cross out seats 2 and 4 for her.',
              'Clue 3: Ben is right next to Cai, on the right. Cai is in 3, so Ben is in 4. Now nobody else can be in 4.',
              'Clue 4: Dee isn’t next to Ben, who’s in 4. So Dee isn’t in 5 (and 3 is taken). Dee is in 1 or 2.',
              'Clue 5 needs combining: Eli is somewhere left of Dee. If Dee were in seat 1, nobody could be to her left. So Dee is in 2, Eli in 1, and that leaves seat 5 for Ana. Every seat is proved.'],
            expect: [{ Cai: [3] }, { Ana: [1, 5] }, { Ben: [4] }, { Dee: [1, 2] }, { Ana: [5], Ben: [4], Cai: [3], Dee: [2], Eli: [1] }] },
          { kind: 'grid', guided: true, t: 'Your turn, with help. I’ve used clues 1 and 2 for you. Now use clue 3: cross out every seat it rules out for Lou, then press Check.',
            puzzle: { people: ['Kit', 'Lou', 'Max', 'Nia', 'Oli'],
              clues: [{ at: ['Nia', 1], t: 'Nia sits in seat 1.' }, { nextTo: ['Kit', 'Nia'], t: 'Kit sits next to Nia.' }, { notEnd: 'Lou', t: 'Lou does not sit at either end.' },
                { rightOf: ['Oli', 'Max'], t: 'Oli sits immediately to the right of Max.' }] },
            given: 2, target: 3,
            hint: 'Lou can’t be at an end: seat 1 or seat 5. Seat 1 is already taken by Nia. Which other seat does clue 3 rule out?' },
          { kind: 'grid', t: 'Now finish it with less help. Clue 4 alone isn’t enough: combine it with what clue 3 left for Lou. Mark the grid as you like, place everyone (tap a cell twice), then press Check.',
            puzzle: 'same', given: 3, target: 4, solve: true,
            hint: 'Max and Oli sit side by side, Max on the left, in seats 3 to 5. If they took 3 and 4, where could Lou sit?' },
          { kind: 'grid', apply: true, t: 'A new puzzle, on your own. Use the grid any way you like. When you’ve placed all five, press Check.',
            puzzle: { people: ['Pia', 'Quin', 'Ros', 'Sol', 'Tam'],
              clues: [{ rightOf: ['Ros', 'Pia'], t: 'Ros sits immediately to the right of Pia.' }, { end: 'Tam', t: 'Tam sits at one end.' },
                { notNextTo: ['Sol', 'Tam'], t: 'Sol does not sit next to Tam.' }, { leftOfAny: ['Quin', 'Pia'], t: 'Quin sits somewhere to the left of Pia.' },
                { notNextTo: ['Quin', 'Sol'], t: 'Quin does not sit next to Sol.' }] },
            given: 0, target: 5, solve: true,
            hint: 'Start with what’s fixed or nearly fixed. Pia and Ros sit together; Quin is to their left; Tam is at an end.' },
        ] },
    ],
  },

  /* ---------- THE SYMBOLIC LOGIC FORGE (v0.8.5): one bench, SHOW → GUIDE → PRACTICE → APPLY ----------
     An "if" is a link between two lamps (a lit lamp: that sentence is true). Petra tests links on a rack of moulds, one for
     each row of the truth table: a link snaps only when its IF lamp is lit and its THEN lamp is dark. An argument is a chain:
     its premises hooked together and hung from its conclusion; it breaks in a row where every premise is true and the
     conclusion false. Every verdict is computed by PROP (content.js) and ACL above, never looked up. Each step is a list of
     tasks: `row` (does this link hold in this row?), `turn` (which way does an "only if" run?), `need` (needed or enough?),
     `same` (do two links snap in the same rows?) and `chain` (does the argument hold?). `demo` tasks are Petra's. */
  forge: {
    title: 'The Symbolic Logic Forge', host: 'petra', leave: 'Forge',
    welcome: 'I forge “if”s, then I try to break them. One bench for now: links, “only if,” and chains.',
    benches: [
      { id: 'conditionals', skill: 'conditionals', card: 'ifthen', title: 'If… then: links and chains',
        steps: [
          { kind: 'forge', title: 'The Bellows', atoms: ['P', 'F'], names: { P: 'the bellows are pumped', F: 'the fire glows' }, letters: false,
            t: 'Watch first. I’ll test this link in three rows; the last row is yours.',
            say: 'An “if” is a link between two lamps. A lit lamp means that part is true; a dark one means it’s false. The link snaps only when the IF lamp is lit and the THEN lamp is dark.',
            ask: 'Ask: is the IF lamp lit and the THEN lamp dark? Only that snaps a link.',
            link: { t: 'If the bellows are pumped, the fire glows.', f: FI('P', 'F') },
            tasks: [
              { do: 'row', demo: true, e: { P: true, F: true }, say: 'Both lamps lit: the bellows were pumped, and the fire glows. That’s just what the link says, so I say it holds.', why: 'Holds: the IF happened, and so did the THEN.' },
              { do: 'row', demo: true, e: { P: true, F: false }, say: 'Pumped, but the fire stays dark. I say it snaps.', why: 'Snaps: the IF happened and the THEN didn’t. That is the only kind of row that breaks a link.' },
              { do: 'row', demo: true, e: { P: false, F: true }, say: 'Nobody pumped the bellows, yet the fire glows: someone lit it another way. I say it holds.', why: 'Holds: the IF didn’t happen, so this row can’t break the link. For a logic link, that counts as true; an everyday “if” can mean more.' },
              { do: 'row', e: { P: false, F: false }, why: 'Holds: the IF didn’t happen, so this row can’t break the link. For a logic link, that counts as true.' }],
            lesson: '“If P, then Q” snaps in one row only: P lit and Q dark. The link doesn’t ask whether one lamp lights the other. It only asks whether what it says was broken.' },
          { kind: 'forge', guided: true, title: 'The Forge Door', atoms: ['D', 'B'], names: { D: 'the door opens', B: 'the bar is lifted' }, letters: true,
            t: 'Your turn, with help. Letters stand for sentences now, and an arrow is a link: B → D means “if B, then D.”',
            say: 'There’s a sign on my door: “The forge door opens only if the bar is lifted.” Which way does that link run?',
            ask: 'Ask: is the IF lamp lit and the THEN lamp dark? Only that snaps a link.',
            hint: '“Only if” names what is needed. The door can’t open without the bar. That doesn’t mean lifting the bar always opens it.',
            tasks: [
              { do: 'turn', s: { t: 'The forge door opens only if the bar is lifted.', only: ['D', 'B'] },
                options: [{ t: 'If the door opens, the bar was lifted.', f: FI('D', 'B') }, { t: 'If the bar is lifted, the door opens.', f: FI('B', 'D') }],
                e: { D: false, B: true }, row: 'Petra lifts the bar, but the door is rusted shut.',
                why: 'The sign allows a door that sticks: it only says the door can’t open without the bar. D → B holds in this row. B → D snaps: it turns the sign around, promising that lifting the bar always opens the door. The two links disagree in this row, so they don’t say the same thing.' },
              { do: 'need', of: ['B', 'D'], s: { only: ['D', 'B'] }, q: 'So is lifting the bar needed for the door to open, enough to open it, or both?',
                whys: { needed: 'Needed, not enough. The door can’t open unless the bar is lifted, but the rusted door shows that lifting the bar doesn’t always open it.',
                  enough: 'Not enough: the rusted door had its bar lifted and stayed shut. The bar is needed: the door can’t open without it.',
                  both: 'Only needed: the rusted door had its bar lifted and stayed shut, so lifting it isn’t enough. “Only if” names what is needed, not what is enough.' } },
              { do: 'same', a: { t: 'If the door is open, the bar was lifted.', f: FI('D', 'B') }, b: { t: 'If the bar isn’t lifted, the door isn’t open.', f: FI(FN('B'), FN('D')) },
                say: 'Now turn it around and flip both parts. ¬ means “not”: ¬B is lit exactly when B is dark.', q: 'Will these two links snap in exactly the same rows?',
                why: 'The same rows: each snaps only when the door is open and the bar isn’t lifted. “If P then Q” says the same as “if not Q, then not P.”' }],
            lesson: '“Only if” names what is needed, not what is enough. And a link turned around and flipped, “if not Q, then not P,” says just what it said before.' },
          { kind: 'forge', title: 'Chains',
            t: 'Now with less help. A chain is an argument: its premises are links hooked together and hung from the conclusion.',
            say: 'A chain breaks if any row has every premise true and the conclusion false. Watch me pull two chains; then four are yours.',
            ask: 'Ask of each row: is every premise true here? If so, is the conclusion false?',
            tasks: [
              { do: 'chain', demo: true, atoms: ['H', 'S'], names: { H: 'the iron is hot', S: 'the iron can be shaped' },
                p: [{ t: 'If the iron is hot, it can be shaped.', f: FI('H', 'S') }, { t: 'The iron is hot.', f: FV('H') }], c: { t: 'The iron can be shaped.', f: FV('S') },
                say: 'I say this chain holds. To earn that, I have to try every row.', why: 'Holds: the only row with both premises true has the conclusion true as well.',
                name: 'If P then Q, and P: so Q. This shape always holds (it’s called modus ponens).' },
              { do: 'chain', demo: true, atoms: ['M', 'A'], names: { M: 'the hammer strikes', A: 'the anvil rings' },
                p: [{ t: 'If the hammer strikes, the anvil rings.', f: FI('M', 'A') }], c: { t: 'If the anvil rings, the hammer struck.', f: FI('A', 'M') },
                say: 'This one turns a link around. I say it snaps, so I have to find the row that breaks it.', why: 'Snaps: the anvil rings but no hammer struck (someone dropped the tongs on it). The premise is true there, and the conclusion is false.',
                name: 'A link turned around (its converse) says something new, and it can break, as the forge door showed.' },
              { do: 'chain', atoms: ['T', 'N'], names: { T: 'Petra is at the anvil', N: 'the forge is noisy' },
                p: [{ t: 'If Petra is at the anvil, the forge is noisy.', f: FI('T', 'N') }, { t: 'The forge is noisy.', f: FV('N') }], c: { t: 'Petra is at the anvil.', f: FV('T') },
                why: 'Snaps: the forge is noisy and Petra isn’t at the anvil (the apprentice is sawing). Both premises are true there, and the conclusion is false.',
                name: 'Affirming the consequent: Q can happen for other reasons, so Q doesn’t show P.' },
              { do: 'chain', atoms: ['C', 'W'], names: { C: 'the coals are lit', W: 'the forge is warm' },
                p: [{ t: 'If the coals are lit, the forge is warm.', f: FI('C', 'W') }, { t: 'The forge isn’t warm.', f: FN('W') }], c: { t: 'The coals aren’t lit.', f: FN('C') },
                why: 'Holds: the only row with both premises true has the coals dark, so the conclusion is true there as well.',
                name: 'If P then Q, and not Q: so not P. This shape always holds too (modus tollens).' },
              { do: 'chain', atoms: ['E', 'L'], names: { E: 'the apprentice feeds the coals', L: 'the fire stays lit' },
                p: [{ t: 'If the apprentice doesn’t feed the coals, the fire doesn’t stay lit.', f: FI(FN('E'), FN('L')) }], c: { t: 'If the fire stays lit, the apprentice fed the coals.', f: FI('L', 'E') },
                why: 'Holds: in every row where the premise holds, so does the conclusion. They snap in the same row.',
                name: 'Turned around and flipped (the contrapositive): it says just what the premise says, so it always holds.' },
              { do: 'chain', atoms: ['R', 'K'], names: { R: 'Petra rings the bell', K: 'the work is done' },
                p: [{ t: 'If Petra rings the bell, the work is done.', f: FI('R', 'K') }, { t: 'Petra didn’t ring the bell.', f: FN('R') }], c: { t: 'The work isn’t done.', f: FN('K') },
                why: 'Snaps: the work is done and the bell wasn’t rung (Petra forgot). Both premises are true there, and the conclusion is false.',
                name: 'Denying the antecedent: no P doesn’t show no Q.' }],
            lesson: 'Two shapes always hold: “if P then Q, and P, so Q” and “if P then Q, and not Q, so not P.” Two tempting ones snap: Q doesn’t show P, and no P doesn’t show no Q.' },
          { kind: 'forge', apply: true, title: 'The Lamp-Lighter',
            t: 'A new place, on your own: the lamp-lighter’s round. Careful with “only if.”',
            say: 'Two chains from the lamp-lighter’s round. Say whether each holds or snaps, then show it.',
            ask: 'Ask of each row: is every premise true here? If so, is the conclusion false?',
            tasks: [
              { do: 'chain', atoms: ['L', 'V'], names: { L: 'the street lamp is lit', V: 'the lamp-lighter has been by' },
                p: [{ t: 'The street lamp is lit only if the lamp-lighter has been by.', f: FI('L', 'V'), only: true }, { t: 'The lamp-lighter hasn’t been by.', f: FN('V') }], c: { t: 'The street lamp isn’t lit.', f: FN('L') },
                why: 'Holds: turned the right way round, the first premise is L → V. The only row with both premises true has the lamp dark, so the conclusion is true there as well.',
                name: '“Only if,” turned the right way round, then “if P then Q, and not Q, so not P.”' },
              { do: 'chain', atoms: ['L', 'V'], names: { L: 'the street lamp is lit', V: 'the lamp-lighter has been by' },
                p: [{ t: 'The street lamp is lit only if the lamp-lighter has been by.', f: FI('L', 'V'), only: true }, { t: 'The lamp-lighter has been by.', f: FV('V') }], c: { t: 'The street lamp is lit.', f: FV('L') },
                why: 'Snaps: the lamp-lighter came by and the lamp is still dark (its wick was wet). Both premises are true there, and the conclusion is false.',
                name: 'Reading “only if” as “if”: the lamp-lighter is needed for a lit lamp, not enough for one.' }],
            lesson: 'To show a chain holds, try every row. To show it snaps, find one row with every premise true and the conclusion false. And turn every “only if” the right way round first.' },
        ] },
    ],
  },
};

/* ---------- THE STRAWMAN THEATRE (v0.7.2): a stage game. Players repair misrepresented arguments with their hands. ----------
   Every scene: someone makes a claim; someone else distorts it (a straw line made of tokens; `bad` tokens are words the
   claimant never said, and the distortion appears on stage as an enormous prop); the player taps the words that were never
   said, then rebuilds a fair response from pieces (a restatement in the claimant's own words, then an honest objection);
   the prop shrinks into the real thing and the actors react. tests/academy_content.js checks the honesty of every piece
   against the claim's own words: faithful pieces must appear in the claim, distortions must not, and an objection must
   appear in the honest reply it came from. Stages: SHOW (watch it done), GUIDE (with glowing help), PRACTICE (no help until
   two misses), APPLY (a new disagreement with honest objections and a strawman mixed together: sort them, then answer). */
ACADEMY.THEATRE = {
  id: 'theatre', title: 'The Strawman Theatre', card: 'restate', skill: 'restate',
  looks: {
    juno: { robe: '#c4553f', trim: '#f4d58a', skin: '#e2b48e', hair: '#5a2e1a' },
    pip: { robe: '#3f6fa8', trim: '#dfe8f2', skin: '#7a4a32', hair: '#16100c' },
    bram: { robe: '#6a8f3e', trim: '#f1e0a6', skin: '#c48a64', hair: '#c9a24e' },
  },
  names: { juno: 'Juno', pip: 'Pip', bram: 'Bram' },
  bins: { honest: 'Honest disagreement', straw: 'Strawman' },
  scenes: [
    { id: 'bench', stage: 'show', title: 'The Bench', a: 'juno', b: 'pip', backdrop: '#3d5a6e',
      intro: 'Juno has an idea, and Pip doesn’t like it. Your turn comes in a moment.',
      claim: 'We should put a bench outside the Academy so people can sit while reading.',
      straw: [{ w: 'So you want to turn' }, { w: 'the entire garden', bad: true, why: 'Juno asked for one bench, not the whole garden.' }, { w: 'into' }, { w: 'a giant furniture warehouse', bad: true, why: 'Nobody said “warehouse.” That is Pip’s exaggeration.' }, { w: '!' }],
      honest: 'Fair enough. But a bench right by the door would block the path when it’s busy.',
      prop: { big: 'furniture', real: 'bench', bigText: 'A mountain of furniture crashes onto the stage.', realText: 'The mountain shrinks to one small bench.' },
      rebuild: { frame: ['So you want', 0, 1, 2, '.', 'But', 3, '.'], slotHints: ['what?', 'where?', 'what for?', 'Pip’s real worry'],
        pieces: [{ t: 'a bench', ok: 0 }, { t: 'outside the Academy', ok: 1 }, { t: 'so people can sit while reading', ok: 2 }, { t: 'a bench right by the door would block the path', ok: 3 },
          { t: 'the entire garden', why: 'Juno never said the entire garden.' }, { t: 'a giant furniture warehouse', why: 'Juno never said anything about a warehouse.' }] },
      agree: 'Yes, that’s what I mean: one bench. And that’s a fair worry about the path.',
      sort: [{ t: 'So you want to turn the entire garden into a giant furniture warehouse!', straw: true, why: 'It answers a plan Juno never made.' },
        { t: 'Fair enough. But a bench right by the door would block the path when it’s busy.', straw: false, why: 'Pip still disagrees, but about Juno’s real plan.' }],
      demo: ['First Pip twists Juno’s idea into something much bigger. On stage, the twist becomes a monster.',
        'Watch one phrase Juno never said get struck out. The monster shrinks. Then strike out the other yourself.',
        'Now Pip’s answer is rebuilt from Juno’s own words. Watch the first piece go in, then place the rest.',
        'The furniture mountain is gone. Pip still disagrees, but now about the real bench. Strong disagreement is not a strawman.',
        'Last, sort what Pip said. Watch the twisted line go through the trapdoor, then sort the other one.'],
      lesson: 'A strawman answers a claim the other side didn’t make. An honest objection answers the real one, even when it disagrees hard.' },

    { id: 'library', stage: 'guide', title: 'The Late Library', a: 'bram', b: 'juno', backdrop: '#2c3557',
      intro: 'Your turn, with help. Bram has a request for the library.',
      claim: 'The library should stay open one hour later during exam week.',
      straw: [{ w: 'So you want' }, { w: 'the library', fair: true }, { w: 'open all night', bad: true, why: 'Bram said one hour later, not all night.' }, { w: ',' }, { w: 'every night of the year', bad: true, why: 'Bram said during exam week, not every night of the year.' }, { w: '!' }],
      fairWhy: 'Bram did say “the library.” That part is fair.',
      honest: 'But who would pay the librarian for that extra hour? I’m not sure the Academy can.',
      prop: { big: 'night', real: 'clock', bigText: 'The stage goes dark under an enormous moon: a library that never closes.', realText: 'The moon fades, and a clock moves on by one hour.' },
      rebuild: { frame: ['So you want', 0, 'to stay open', 1, 2, '.', 'But', 3, '?'], slotHints: ['what?', 'how much later?', 'when?', 'your objection'],
        pieces: [{ t: 'the library', ok: 0 }, { t: 'one hour later', ok: 1 }, { t: 'during exam week', ok: 2 }, { t: 'who would pay the librarian for that extra hour', ok: 3 },
          { t: 'all night', why: 'Bram never said all night.' }, { t: 'every night of the year', why: 'Bram never said every night of the year.' }] },
      agree: 'Yes, one hour, only in exam week. And you’re right to ask who pays.',
      sort: [{ t: 'So you want the library open all night, every night of the year!', straw: true, why: 'It answers a much bigger plan than Bram’s.' },
        { t: 'But who would pay the librarian for that extra hour?', straw: false, why: 'A real problem with the real plan: honest disagreement.' }],
      hint: 'Look for words that make Bram’s plan bigger than it was. Bram’s own words are in the first line.',
      lesson: 'Juno still disagrees, but now about the real proposal. A fair answer can still be a strong one.' },

    { id: 'bottles', stage: 'practice', title: 'Water in the Reading Room', a: 'pip', b: 'bram', backdrop: '#2f5a55',
      intro: 'Now with less help. Pip has a small proposal.',
      claim: 'Students should be allowed to bring a closed water bottle into the reading room.',
      straw: [{ w: 'So you' }, { w: 'don’t care if every book gets soaked', bad: true, why: 'Pip never said that. It puts a careless motive in Pip’s mouth.' }, { w: '.' }, { w: 'You want' }, { w: 'students', fair: true }, { w: 'pouring buckets of water over the shelves', bad: true, why: 'Pip said a closed bottle, not buckets of water.' }, { w: '!' }],
      fairWhy: 'Pip did talk about students. That part is fair.',
      honest: 'Even closed bottles get knocked over. Could they stay on a shelf by the door instead?',
      prop: { big: 'wave', real: 'bottle', bigText: 'A giant wave rears up over a tower of books.', realText: 'The wave drains away into one closed bottle.' },
      rebuild: { frame: ['So you want', 0, 'to bring', 1, 2, '.', 'But', 3, '.'],
        pieces: [{ t: 'students', ok: 0 }, { t: 'a closed water bottle', ok: 1 }, { t: 'into the reading room', ok: 2 }, { t: 'even closed bottles get knocked over', ok: 3 },
          { t: 'buckets of water', why: 'Pip never said buckets.' }, { t: 'every book gets soaked', why: 'That is Bram’s fear, not Pip’s proposal.' }] },
      agree: 'That’s my proposal. And a shelf by the door could work.',
      sort: [{ t: 'So you don’t care if every book gets soaked!', straw: true, why: 'It answers a careless attitude Pip never had.' },
        { t: 'Even closed bottles get knocked over.', straw: false, why: 'A real worry about the real plan.' }],
      hint: 'Which words would Pip say “I never said that” to?',
      lesson: 'Bram’s worry is fair because it is about closed bottles, which is what Pip actually proposed.' },

    { id: 'ferry', stage: 'apply', title: 'The Ferry Trip', a: 'juno', b: 'pip', backdrop: '#40486e',
      intro: 'A new disagreement, on your own. Juno has a plan; Pip answers three times.',
      claim: 'Our class should take the ferry to the island museum on Friday.',
      lines: [
        { t: 'The ferry costs three crowns each, and some of us can’t pay that.', straw: false, why: 'Pip disagrees, but about the real plan: what it costs. That is honest disagreement.' },
        { t: 'So you want us to quit school and sail around the sea all year!', straw: true, tokens: [{ w: 'So you want us to' }, { w: 'quit school', bad: true }, { w: 'and sail around the sea all year', bad: true }, { w: '!' }], why: 'Juno proposed one trip on Friday. Quitting school to sail all year is a plan nobody made.' },
        { t: 'Honestly, that’s a bad idea: the forecast says storms on Friday.', straw: false, why: 'Blunt, even rude, but it answers Juno’s real plan. Strong disagreement is not a strawman.' }],
      prop: { big: 'ship', real: 'ferry', bigText: 'An enormous ship looms over the stage, ready to sail for a year.', realText: 'The giant ship shrinks to one small ferry.' },
      rebuild: { frame: ['You want us to', 0, 1, '.', 'But', 2, '.'],
        pieces: [{ t: 'take the ferry to the island museum', ok: 0 }, { t: 'on Friday', ok: 1 }, { t: 'the ferry costs three crowns each', ok: 2 }, { t: 'the forecast says storms on Friday', ok: 2 },
          { t: 'quit school', why: 'Juno never said that.' }, { t: 'sail around the sea all year', why: 'Juno proposed one Friday trip.' }, { t: 'Juno never thinks things through', why: 'That is about Juno, not about the plan. It isn’t an objection to what she proposed.' }] },
      agree: 'That’s my plan. And yes, we should check the cost and the forecast first.',
      hint: 'Ask of each line: does it answer Juno’s actual plan, or a bigger one she never made?',
      lesson: 'You kept the honest objections, sent the strawman through the trapdoor, and answered the real plan.' },
  ],
};
