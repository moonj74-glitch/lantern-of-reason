/* Lantern Academy (v0.7.0): the explorable school around the campaign. Data and exact evaluators only; the engine
   draws it, runs it and keeps its progress in its own save slot (lantern.academy.v1). Nothing here reads or writes the
   campaign. Teaching order everywhere: SHOW (someone does it), GUIDE (you do it with help), PRACTICE (less help),
   APPLY (a new problem on your own). Grading is computed, never looked up: validity by LOGIC.valid, counterexample worlds
   by LOGIC.holds, counterexample cases by the claim's own test, seating puzzles by trying every arrangement. */

/* ---------- exact helpers (tests/academy_content.js checks every authored answer against these) ---------- */
const ACL = {
  /* a case is a counterexample to "every X is Y" exactly when it is an X and is not a Y */
  isCounter(claim, v) { return !!claim.if(v) && !claim.then(v); },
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
};

Object.assign(SPEAKERS, {
  socrates: { n: 'Socrates', c: '#e6c98f' },
  dion: { n: 'Dion', c: '#9fc3d9' },
  mira: { n: 'Mira', c: '#e0a3c8' },
  imani: { n: 'Imani', c: '#a6d98f' },
});

/* the imagined Socrates scene and the Academy's people. The scene's words are ours; the plaque says what is documented. */
Object.assign(NODES, {
  'ac.start': { sp: 'oren', t: 'So this is the Academy, or what we’re making of it. Students used to come here just to argue for the fun of it. Look around: there’s an old man in Socrates’ Square who won’t stop asking people questions.', next: 'ac.start.2' },
  'ac.start.2': { sp: 'oren', t: 'The Argument Workshop and the Deduction Hall are open. The rest is still being built. If you ever want the story of Lowmarket and the wells, the Adventure Gate is south of the fountain.', end: true },

  'ac.soc.0': { sp: 'narr', t: 'An imagined conversation, in the spirit of Plato’s dialogues. The words here are ours, not Plato’s. A barefoot old man in a plain cloak is talking with a young guard by the steps.', next: 'ac.soc.1' },
  'ac.soc.1': { sp: 'socrates', t: 'Ah, a student. Dion was just telling me what courage is. Tell our friend, Dion.', next: 'ac.soc.2' },
  'ac.soc.2': { sp: 'dion', t: 'Easy. Courage is never retreating. A brave guard holds the line. Always.', next: 'ac.soc.3' },
  'ac.soc.3': { sp: 'socrates', t: 'Then help me with something. A small troop is caught on open ground. Their captain calls them back to the hill, and there they turn and hold. Did they retreat?', next: 'ac.soc.4' },
  'ac.soc.4': { sp: 'dion', t: 'Well, yes. They fell back.', next: 'ac.soc.5' },
  'ac.soc.5': { sp: 'socrates', t: 'And was it cowardly, to follow that order and then stand firm on the hill?', next: 'ac.soc.6' },
  'ac.soc.6': { sp: 'dion', t: 'No... It was the brave thing. Charging into the spears below would have been foolish, not brave.', next: 'ac.soc.7' },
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
  'ac.soc.10': { sp: 'socrates', t: 'I don’t know. But now we know one thing it isn’t, which is more than we knew before. Shall we keep looking? Mira, in the Argument Workshop, can show you how arguments are built.', fx: () => G.acEarn('socrates', 'counterexample', 'show'), end: true },
  'ac.soc.again': { sp: 'socrates', t: 'Still here? Good. Dion now says courage is “knowing when to stand and when to fall back.” I suspect we’ll find a case against that too. Go and see Mira, and come back with questions.', end: true },

  'ac.plaque': { sp: 'narr', t: 'SOCRATES’ SQUARE. What is documented: Socrates lived in Athens, about 470 to 399 BCE. He wrote nothing; we know him mostly through his students Plato and Xenophon, and through the comic playwright Aristophanes. In 399 BCE an Athenian jury condemned him to death on charges of impiety and corrupting the young. Plato’s early dialogues show him asking people what courage, piety or justice is, and testing their answers with cases. In Plato’s Laches, a general defines courage as standing one’s ground, and Socrates points to soldiers who fight well while falling back.', next: 'ac.plaque.2' },
  'ac.plaque.2': { sp: 'narr', t: 'Coming to the Square later: thinkers from other traditions who studied argument, such as the Nyāya school of classical India, the Later Mohists of ancient China, and Ibn Sīnā (Avicenna) of Persia.', end: true },

  'ac.mira': { sp: 'mira', t: () => G.acDone('argument') ? 'You’ve been through every bench in the Workshop. Come back whenever you want to practise again.' : 'Welcome! The Workshop’s through that door. We take arguments apart, find what holds them up, and test them.', end: true },
  'ac.imani': { sp: 'imani', t: () => G.acDone('deduction') ? 'You solved the hall’s bench puzzle on your own. I’ll have harder ones when the next wing opens.' : 'The Deduction Hall is a place for patient people. No guessing: every seat you fill, you can prove.', end: true },
  'ac.forge': { sp: 'narr', t: 'THE SYMBOLIC LOGIC FORGE. Opening later: propositions, truth tables, conditionals and proofs. Scaffolding still covers the door.', end: true },
  'ac.lab': { sp: 'narr', t: 'THE EVIDENCE LABORATORY. Opening later: causes and correlations, samples, chances, fair tests and sources. The windows are still papered over.', end: true },
  'ac.garden': { sp: 'narr', t: 'THE PARADOX GARDEN. Opening later: puzzles about knowledge, identity, minds and right and wrong. Through the gate you can see a hedge maze, still half planted.', end: true },
  'ac.board': { sp: 'narr', t: 'The Academy notice board. A map of the grounds is pinned to it.', fx: () => G.acMap(), end: true },
  'ac.studentA': { sp: 'narr', t: 'A student is scribbling on a slate. “I’m looking for a counterexample to ‘every rule has an exception.’ But if I find one... is that an exception to the rule, or proof of it? I need to sit down.”', end: true },
  'ac.studentB': { sp: 'narr', t: 'A student by the path: “Imani says every puzzle in the Deduction Hall has exactly one answer. So I tried every possible seating, all 120 of them. She’s right. It took me all morning.”', end: true },
  'ac.liar': { sp: 'narr', t: 'Under the lantern’s light, chalk letters on a garden stone: THIS SENTENCE IS FALSE. Tucked behind the stone is a card.', fx: () => G.acEarn('liar'), end: true },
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
  },
  ents: [
    { id: 'socrates', map: 'academy', x: 4, y: 11, kind: 'npc', name: 'Socrates', look: 'socrates', act: () => G.acHas('socrates') ? 'ac.soc.again' : 'ac.soc.0' },
    { id: 'dion', map: 'academy', x: 6, y: 11, kind: 'npc', name: 'Dion', look: 'dion', act: () => G.acHas('socrates') ? 'ac.soc.again' : 'ac.soc.0' },
    { id: 'plaque', map: 'academy', x: 2, y: 9, kind: 'notice', name: 'Plaque: Socrates’ Square', act: () => 'ac.plaque' },
    { id: 'mira', map: 'academy', x: 9, y: 7, kind: 'npc', name: 'Mira', look: 'mira', act: () => 'ac.mira' },
    { id: 'argdoor', map: 'academy', x: 6, y: 6, kind: 'portal', solid: false, enter: true, name: 'Argument Workshop', act: () => { G.acWorkshop('argument'); return null; } },
    { id: 'imani', map: 'academy', x: 21, y: 7, kind: 'npc', name: 'Imani', look: 'imani', act: () => 'ac.imani' },
    { id: 'dedoor', map: 'academy', x: 23, y: 6, kind: 'portal', solid: false, enter: true, name: 'Deduction Hall', act: () => { G.acWorkshop('deduction'); return null; } },
    { id: 'forge', map: 'academy', label: 'FORGE', x: 26, y: 13, kind: 'sign', name: 'The Logic Forge (opening later)', act: () => 'ac.forge' },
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
    { id: 'liar', map: 'academy', x: 9, y: 19, kind: 'chalk', hidden: true, solid: false, found: () => G.acHas('liar'), name: 'Chalk on a stone', act: () => G.acHas('liar') ? 'ac.liar.again' : 'ac.liar' },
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
      { x: 20, y: 2, w: 7, h: 4, kind: 'court', label: 'DEDUCTION HALL' },
      { x: 24, y: 9, w: 5, h: 4, kind: 'station', label: 'LOGIC FORGE' },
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
    if (!G.acDone('argument')) return pointTo('argdoor', 'Mira’s Argument Workshop is the building in the north-west corner. Go in through the door.');
    if (!G.acDone('deduction')) return pointTo('dedoor', 'Imani’s Deduction Hall is the building in the north-east corner, with the pillars.');
    if (!G.acHas('liar')) return 'You’ve done everything that’s open. People say something is written by the Paradox Garden that you can only see with the lantern up.';
    return pointTo('gate', 'Everything that’s open, you’ve done. The Adventure Gate, south of the fountain, leads to the story of Lowmarket.');
  },

  /* skills, with the four stages of the teaching order. A skill is learned when its APPLY stage is done. */
  SKILLS: {
    argument: { name: 'Premises and conclusions', where: 'Argument Workshop' },
    counterexample: { name: 'Counterexamples', where: 'Socrates’ Square and the Argument Workshop' },
    strawman: { name: 'Spotting a strawman', where: 'Argument Workshop' },
    validity: { name: 'Valid is not the same as true', where: 'Argument Workshop' },
    deduction: { name: 'Step-by-step deduction', where: 'Deduction Hall' },
    /* later skills, so adventures can name them now; their areas are not built yet */
    conditionals: { name: 'Conditionals and truth tables', where: 'Symbolic Logic Forge (opening later)', later: true },
    causation: { name: 'Cause and correlation', where: 'Evidence Laboratory (opening later)', later: true },
    sampling: { name: 'Fair samples', where: 'Evidence Laboratory (opening later)', later: true },
    sources: { name: 'Weighing sources', where: 'Evidence Laboratory (opening later)', later: true },
    steelman: { name: 'Steelmanning', where: 'Argument Workshop, a later bench', later: true },
  },
  /* each adventure's preparation. In v0.7.0 this is advice, never a lock. */
  ADVENTURES: [
    { n: 1, name: 'The Wells', skills: ['argument', 'counterexample', 'causation'] },
    { n: 2, name: 'The Market of Promises', skills: ['argument', 'strawman'] },
    { n: 3, name: 'Temple of Syllogism', skills: ['validity', 'counterexample', 'deduction'] },
    { n: 4, name: 'The Truth Vaults', skills: ['validity', 'deduction', 'conditionals'] },
    { n: 5, name: 'The Grain Docks', skills: ['argument', 'sampling', 'causation'] },
    { n: 6, name: 'The Academy Fire', skills: ['counterexample', 'deduction', 'sources'] },
    { n: 7, name: 'The Common House', skills: ['argument', 'strawman', 'steelman'] },
    { n: 8, name: 'The Last Council', skills: ['strawman', 'validity', 'counterexample'] },
  ],
  CARDS: [
    { id: 'socrates', name: 'Socrates', kind: 'Thinker', how: 'Listen to Socrates in Socrates’ Square.',
      text: 'Athens, about 470 to 399 BCE. He wrote nothing; we know him through Plato, Xenophon and Aristophanes. Plato shows him testing people’s definitions against cases.',
      tool: 'When someone says what a thing “is,” ask for the meaning, then test it against a case.' },
    { id: 'argument', name: 'Premise and Conclusion', kind: 'Tool', how: 'Finish the first bench in the Argument Workshop.',
      text: 'An argument gives reasons (premises) for a claim (the conclusion). Words like “so” and “therefore” often come before the conclusion; “because” and “since” before a premise.',
      tool: 'Before you agree or disagree, find the conclusion, then ask what is offered for it.' },
    { id: 'counterexample', name: 'Counterexample', kind: 'Tool', how: 'Finish the counterexample bench in the Argument Workshop.',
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
      { id: 'argument', skill: 'argument', card: 'argument', title: 'Premises and conclusions',
        steps: [
          { kind: 'show', t: 'Watch me take one apart. Here’s something Tam said at the bakery this morning.',
            sentences: [
              { t: 'The bakery will be closed today.', role: 'conclusion' },
              { t: 'Every shop on Harbor Row closes on festival days.', role: 'premise' },
              { t: 'The bakery is on Harbor Row.', role: 'premise' },
              { t: 'Today is a festival day.', role: 'premise' }],
            frames: [
              'First I look for the claim Tam wants me to accept. That’s the conclusion: the bakery will be closed today.',
              'Then I look for the reasons offered for it. Those are the premises: three of them here.',
              'Notice the conclusion came first. Order doesn’t tell you which is which; what supports what does.'] },
          { kind: 'tag', guided: true, t: 'Your turn, with help. I’ve marked the conclusion. Tap each other sentence to mark it.',
            sentences: [
              { t: 'So we should water the garden tonight.', role: 'conclusion', given: true },
              { t: 'It hasn’t rained for a week.', role: 'premise' },
              { t: 'The forecast says tomorrow will be hot.', role: 'premise' }],
            hint: '“So” usually comes just before a conclusion. The other two are reasons for it.' },
          { kind: 'tag', t: 'Now on your own. Which is the conclusion? Mark every sentence.',
            sentences: [
              { t: 'Lena can’t have taken the boat out at dawn.', role: 'conclusion' },
              { t: 'The boat was chained to the pier until noon.', role: 'premise' },
              { t: 'Only the harbormaster has the key to that chain.', role: 'premise' },
              { t: 'Lena isn’t the harbormaster.', role: 'premise' }],
            hint: 'Ask: which sentence do the others give reasons for?' },
          { kind: 'tag', apply: true, t: 'A new one, no help. One sentence here is neither a premise nor the conclusion: it’s just a remark.',
            sentences: [
              { t: 'What a windy morning.', role: 'neither' },
              { t: 'The ferry won’t sail today,', role: 'conclusion' },
              { t: 'since the ferry never sails when the harbor flags are red,', role: 'premise' },
              { t: 'and the flags are red.', role: 'premise' }],
            hint: 'A remark can sit next to an argument without being part of it. “Since” often comes before a premise.' },
        ] },
      { id: 'counterexample', skill: 'counterexample', card: 'counterexample', title: 'Counterexamples',
        steps: [
          { kind: 'show', t: 'You heard Socrates do this with courage. Here’s the shape of it, slowly.',
            frames: [
              'Claim: “Every bird can fly.” It talks about every bird, so one bird that can’t fly would be enough to show it’s false.',
              'A sparrow doesn’t help: it’s a bird, and it flies. It fits the claim.',
              'A bat doesn’t help either: it flies, but it isn’t a bird, so the claim isn’t about it.',
              'A penguin does it: it is a bird, and it can’t fly. One case that meets the condition and breaks the claim. That’s a counterexample.'] },
          { kind: 'counter', guided: true, t: 'Your turn, with help. Claim: “Every number that can be divided by 2 can also be divided by 4.” Which number is a counterexample?',
            hint: 'It has to meet the condition (divisible by 2) and break the claim (not divisible by 4).',
            claim: { if: (v) => v % 2 === 0, then: (v) => v % 4 === 0 },
            options: [
              { v: 8, t: '8', why: '8 is divisible by 2 and also by 4. It fits the claim, so it can’t refute it.' },
              { v: 6, t: '6', why: '6 is divisible by 2 but not by 4. It meets the condition and breaks the claim.' },
              { v: 3, t: '3', why: '3 isn’t divisible by 2, so the claim says nothing about it.' }] },
          { kind: 'counter', t: 'On your own. Claim: “Every shape with four equal sides is a square.” Which shape is a counterexample?',
            hint: 'Meets the condition, breaks the claim.',
            claim: { if: (v) => v.sides === 4 && v.equal, then: (v) => v.square },
            options: [
              { v: { sides: 4, equal: true, square: true }, t: 'A square', why: 'A square has four equal sides and is a square. It fits the claim.' },
              { v: { sides: 4, equal: false, square: false }, t: 'A long rectangle', why: 'A long rectangle’s sides aren’t all equal, so the claim isn’t about it.' },
              { v: { sides: 4, equal: true, square: false }, t: 'A diamond (a rhombus with no right angles)', why: 'It has four equal sides and is not a square. It meets the condition and breaks the claim.' }] },
          { kind: 'counter', apply: true, t: 'A new one, no help. Pell says: “Nobody who works at the docks can read.” Which case would show he’s wrong?',
            hint: 'What would one case have to be, to break a “nobody”?',
            claim: { if: (v) => v.docks, then: (v) => !v.reads },
            options: [
              { v: { docks: false, reads: true }, t: 'Sabine, the healer, who reads every day', why: 'Sabine reads, but she doesn’t work at the docks, so Pell’s claim isn’t about her.' },
              { v: { docks: true, reads: true }, t: 'Tobin, a net-mender on the pier, who keeps the dock ledger', why: 'Tobin works at the docks and reads. One such person shows “nobody” is false.' },
              { v: { docks: true, reads: false }, t: 'A docker who never learned to read', why: 'This fits Pell’s claim, so it can’t refute it, however many like him there are.' }] },
        ] },
      { id: 'strawman', skill: 'strawman', card: 'strawman', title: 'Strawmen',
        steps: [
          { kind: 'show', t: 'A strawman answers a view nobody holds. Watch.',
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
      { id: 'validity', skill: 'validity', card: 'validity', title: 'Valid isn’t the same as true',
        steps: [
          { kind: 'show', t: 'Two questions people mix up. Watch them come apart.',
            frames: [
              '“All fish can fly. A salmon is a fish. So a salmon can fly.” The first premise is false. But IF both premises were true, the conclusion would have to be true. That makes it valid, and still not sound.',
              '“Some cats are black. Tom is a cat. So Tom is black.” Tom might well be black. But the premises don’t force it: Tom could be one of the cats that isn’t. That makes it invalid, even if its conclusion happens to be true.',
              'So: valid is about the steps. True is about the facts. An argument is sound only when it’s valid and its premises are true.'] },
          { kind: 'valid', guided: true, t: 'Your turn, with help. For each argument: if its premises were true, would the conclusion have to be true?',
            hint: 'Pretend the premises are true even if they sound silly. Then ask whether the conclusion could still be false.',
            items: [
              { premises: ['All dragons are green.', 'Ember is a dragon.'], conclusion: 'Ember is green.', terms: ['D', 'G'], f: { p: [{ all: ['D', 'G'] }, { is: ['e', 'D'] }], c: { is: ['e', 'G'] } },
                why: 'If every dragon is green and Ember is a dragon, Ember must be green. Valid. (Dragons don’t exist, but that’s the facts, not the steps.)' },
              { premises: ['All sailors can swim.', 'Mara can swim.'], conclusion: 'Mara is a sailor.', terms: ['S', 'W'], f: { p: [{ all: ['S', 'W'] }, { is: ['m', 'W'] }], c: { is: ['m', 'S'] } },
                why: 'Mara could swim without being a sailor; lots of people do. The premises don’t force the conclusion. Invalid.' }] },
          { kind: 'valid', t: 'On your own. Same question for each.',
            items: [
              { premises: ['No fish are birds.', 'All salmon are fish.'], conclusion: 'No salmon are birds.', terms: ['F', 'B', 'S'], f: { p: [{ no: ['F', 'B'] }, { all: ['S', 'F'] }], c: { no: ['S', 'B'] } },
                why: 'Every salmon is a fish, and no fish is a bird, so no salmon can be a bird. Valid, and here the premises are true too: sound.' },
              { premises: ['Some students are musicians.', 'Some musicians are sailors.'], conclusion: 'Some students are sailors.', terms: ['T', 'M', 'S'], f: { p: [{ some: ['T', 'M'] }, { some: ['M', 'S'] }], c: { some: ['T', 'S'] } },
                why: 'The student musicians and the sailor musicians could be different people. Invalid, even though in our Academy it happens to be true.' },
              { premises: ['All squares have four sides.', 'This shape has four sides.'], conclusion: 'This shape is a square.', terms: ['Q', 'F'], f: { p: [{ all: ['Q', 'F'] }, { is: ['x', 'F'] }], c: { is: ['x', 'Q'] } },
                why: 'A rectangle has four sides and isn’t a square. Having four sides doesn’t force being a square. Invalid.' }] },
          { kind: 'world', apply: true, t: 'A new one, no help. The argument below is invalid. Pick the situation that proves it: one where both premises are true and the conclusion is false.',
            hint: 'Check each situation: are both premises true in it? Is the conclusion false in it? You need both.',
            premises: ['All poets are dreamers.', 'Some dreamers are sailors.'], conclusion: 'Some poets are sailors.',
            terms: ['poet', 'dreamer', 'sailor'], f: { p: [{ all: ['poet', 'dreamer'] }, { some: ['dreamer', 'sailor'] }], c: { some: ['poet', 'sailor'] } },
            options: [
              { t: 'Ada is a poet, a dreamer and a sailor. No one else.', people: { Ada: ['poet', 'dreamer', 'sailor'] },
                why: 'Both premises are true here, but so is the conclusion: Ada is a poet and a sailor. This situation doesn’t show the argument invalid.' },
              { t: 'Ada is a poet and a dreamer. Bo is a dreamer and a sailor. No one else.', people: { Ada: ['poet', 'dreamer'], Bo: ['dreamer', 'sailor'] },
                why: 'Every poet (Ada) is a dreamer, and a dreamer (Bo) is a sailor, so both premises are true. But no poet is a sailor. Premises true, conclusion false: the argument is invalid.' },
              { t: 'Ada is a poet but not a dreamer. Bo is a dreamer and a sailor. No one else.', people: { Ada: ['poet'], Bo: ['dreamer', 'sailor'] },
                why: 'Here the first premise is false, since Ada is a poet who isn’t a dreamer. A situation only proves invalidity if every premise is true in it.' }] },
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
};
