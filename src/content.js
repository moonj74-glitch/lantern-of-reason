/* Lantern of Reason — Mission 1: The Wells
   Content: speakers, clues, notebook, dialogue and debate script.
   Effects call the global G (defined in engine.js). */

const SPEAKERS = {
  you:     { n: '{name}', c: '#6fc7b8' },
  oren:    { n: 'Oren', c: '#e8a94f' },
  fenn:    { n: 'Fenn', c: '#d98fb0' },
  ludo:    { n: 'Ludo', c: '#9fb4d9' },
  tobin:   { n: 'Tobin', c: '#b9a27a' },
  sabine:  { n: 'Sabine', c: '#8fd19e' },
  hollis:  { n: 'Hollis', c: '#d9b25f' },
  dell:    { n: 'Dell', c: '#7fc6d9' },
  saya:    { n: 'Captain Saya', c: '#c99be8' },
  gorran:  { n: 'Gorran', c: '#e07a6a' },
  hale:    { n: 'Councilor Hale', c: '#f0c36a' },
  amberly: { n: 'Clerk Amberly', c: '#a9b3bf' },
  wren:    { n: 'Wren', c: '#f2d36b' },
  crowd:   { n: 'The crowd', c: '#c8c0b0' },
  narr:    { n: '', c: '#cfc6b4' },
  note:    { n: "Eudora's notebook", c: '#f3dfa8' },
};

/* ---------- Exact categorical logic (used by the Temple's doors and by tests/check_content.js) ----------
   A world says which regions of the terms' Venn diagram are occupied, and which region each named individual is in.
   Statements: {all:[A,B]} {no:[A,B]} {some:[A,B]} {somenot:[A,B]} {is:[c,A]} {isnot:[c,A]} {exists:[A]}.
   Universal statements carry no existence assumption; existence must be stated (exists / some / is). */
const LOGIC = {
  worlds(terms, consts) {
    const k = terms.length, R = 1 << k, out = [];
    for (let occ = 0; occ < (1 << R); occ++) {
      const regs = []; for (let r = 0; r < R; r++) if (occ & (1 << r)) regs.push(r);
      const assign = (i, acc) => { if (i === consts.length) { out.push({ occ, at: Object.assign({}, acc) }); return; } for (const r of regs) { acc[consts[i]] = r; assign(i + 1, acc); } };
      if (!consts.length || regs.length) assign(0, {});
    }
    return out;
  },
  holds(st, w, terms) {
    const bit = (t) => 1 << terms.indexOf(t); const R = 1 << terms.length;
    const any = (pred) => { for (let r = 0; r < R; r++) if ((w.occ & (1 << r)) && pred(r)) return true; return false; };
    const inT = (r, t) => !!(r & bit(t));
    if (st.all) return !any((r) => inT(r, st.all[0]) && !inT(r, st.all[1]));
    if (st.no) return !any((r) => inT(r, st.no[0]) && inT(r, st.no[1]));
    if (st.some) return any((r) => inT(r, st.some[0]) && inT(r, st.some[1]));
    if (st.somenot) return any((r) => inT(r, st.somenot[0]) && !inT(r, st.somenot[1]));
    if (st.exists) return any((r) => inT(r, st.exists[0]));
    if (st.is) return inT(w.at[st.is[0]], st.is[1]);
    if (st.isnot) return !inT(w.at[st.isnot[0]], st.isnot[1]);
    throw new Error('bad statement');
  },
  consts(sts) { const c = new Set(); for (const s of sts) { if (s.is) c.add(s.is[0]); if (s.isnot) c.add(s.isnot[0]); } return [...c]; },
  /* true when every world that makes all premises true makes the conclusion true */
  valid(terms, premises, conclusion) {
    const W = LOGIC.worlds(terms, LOGIC.consts(premises.concat([conclusion])));
    return W.every((w) => !premises.every((p) => LOGIC.holds(p, w, terms)) || LOGIC.holds(conclusion, w, terms));
  },
  /* an individual (its terms) is a counterexample to "all A are B; x is B; so x is A"-style forms when, placed in a world, premises hold and the conclusion fails */
  counter(terms, premises, conclusion, constName, memberOf) {
    let r = 0; for (const t of memberOf) r |= 1 << terms.indexOf(t);
    const W = LOGIC.worlds(terms, LOGIC.consts(premises.concat([conclusion]))).filter((w) => w.at[constName] === r);
    return W.some((w) => premises.every((p) => LOGIC.holds(p, w, terms)) && !LOGIC.holds(conclusion, w, terms));
  },
};

/* ---------- Exact propositional logic (the Truth Vaults' locks) ----------
   Formulas: {v:'P'} {not:F} {and:[F,G]} {or:[F,G]} (inclusive) {if:[F,G]} {iff:[F,G]}. Valid = true in every row of the truth table where the premises are. */
const PROP = {
  val(F, e) {
    if (F.v) return !!e[F.v];
    if (F.not) return !PROP.val(F.not, e);
    if (F.and) return PROP.val(F.and[0], e) && PROP.val(F.and[1], e);
    if (F.or) return PROP.val(F.or[0], e) || PROP.val(F.or[1], e);
    if (F.if) return !PROP.val(F.if[0], e) || PROP.val(F.if[1], e);
    if (F.iff) return PROP.val(F.iff[0], e) === PROP.val(F.iff[1], e);
    throw new Error('bad formula');
  },
  rows(atoms) { const out = []; for (let m = 0; m < (1 << atoms.length); m++) { const e = {}; atoms.forEach((a, i) => { e[a] = !!(m & (1 << i)); }); out.push(e); } return out; },
  valid(atoms, premises, concl) { return PROP.rows(atoms).every((e) => !premises.every((p) => PROP.val(p, e)) || PROP.val(concl, e)); },
  sat(atoms, fs) { return PROP.rows(atoms).some((e) => fs.every((p) => PROP.val(p, e))); },
};
/* ---------- Truth-tellers and liars (the Liar's Watch), solved by trying every case ----------
   A truth-teller's answer is the true answer; a liar's is the opposite one (yes/no, or the other of two doors). */
const KK = {
  /* who: which assignment of truth-teller (true) / liar (false) is consistent with what was said */
  consistent(P, assign) {
    if (P.oneEach && assign.filter(Boolean).length !== 1) return false;
    return P.said.every((sd) => PROP.val(sd.f, Object.fromEntries(P.people.map((n, i) => [n, assign[i]]))) === assign[P.people.indexOf(sd.by)]);
  },
  solutions(P) { return PROP.rows(P.people).map((e) => P.people.map((n) => e[n])).filter((a) => KK.consistent(P, a)); },
  /* question: asked one clerk (truth-teller or liar, unknown), two doors (W/E), one leads on. Does the answer always tell you which? */
  answer(q, askedTrue, door) {
    const other = (d) => (d === 'W' ? 'E' : 'W'), point = (truthful) => (truthful ? door : other(door));
    let truth, kind = 'yn';
    if (q === 'isW') truth = door === 'W';
    else if (q === 'amTrue') truth = askedTrue;
    else if (q === 'otherTrue') truth = !askedTrue;
    else if (q === 'otherPoints') { truth = point(!askedTrue); kind = 'door'; }
    else if (q === 'youPoint') { truth = point(askedTrue); kind = 'door'; }
    else throw new Error('bad question');
    if (askedTrue) return truth;
    return kind === 'door' ? other(truth) : !truth;
  },
  works(q) {
    const seen = {};
    for (const t of [true, false]) for (const d of ['W', 'E']) { const a = String(KK.answer(q, t, d)); if (seen[a] && seen[a] !== d) return false; seen[a] = d; }
    return true;
  },
};
/* whether an item in a door/lock puzzle is right, by type; the engine and tests/check_content.js both use this */
LOGIC.multi = (P) => ['follows', 'question', 'sample', 'design', 'sources', 'fits', 'budget'].includes(P.type);
/* sample: a way of choosing is fair when every part of the whole is drawn in proportion to its size */
LOGIC.fairDraw = (pop, draw) => { const tp = Object.values(pop).reduce((a, b) => a + b, 0), td = Object.values(draw).reduce((a, b) => a + b, 0); return Object.keys(pop).every((k) => Math.abs((draw[k] || 0) / td - pop[k] / tp) < 0.01); };
/* rate: compare an observed share with the share you'd expect anyway (the base rate) */
LOGIC.rateClaim = (P) => { const d = P.observed.n / P.observed.of - P.base; return Math.abs(d) <= 0.05 ? 'same' : d > 0 ? 'worse' : 'better'; };
LOGIC.items = (P) => P.statements || P.cards || P.options;
LOGIC.right = (P, it) => {
  const sys = P.sys === 'prop' ? PROP : LOGIC, fs = (L) => L.map((x) => x.f);
  if (P.type === 'follows') return sys.valid(P.terms, fs(P.premises), it.f);
  if (P.type === 'counter') return LOGIC.counter(P.terms, fs(P.premises), P.conclusion.f, P.name, it.in);
  if (P.type === 'missing') return !it.circular && sys.valid(P.terms, fs(P.premises).concat([it.f]), P.conclusion.f);
  if (P.type === 'who') return KK.consistent(P, it.assign);
  if (P.type === 'question') return KK.works(it.q);
  if (P.type === 'sample') return LOGIC.fairDraw(P.population, it.draw);
  if (P.type === 'rate') return it.claim === LOGIC.rateClaim(P);
  if (P.type === 'design') return !it.flaw && (it.adds || []).length > 0;
  /* sources: two reasons count as independent only when no two of them share an origin */
  if (P.type === 'sources') return it.origins.length >= 2 && new Set(it.origins).size === it.origins.length;
  /* fits: an account stands while nothing observed contradicts it */
  if (P.type === 'fits') return !(it.contradicts || []).length;
  /* budget: a package fits when it stays inside the purse and pays in full for everything it starts */
  if (P.type === 'budget') { const a = it.alloc, sum = Object.values(a).reduce((x, y) => x + y, 0); return sum <= P.purse && Object.keys(a).every((k) => a[k] >= P.costs[k]); }
  throw new Error('unknown puzzle type ' + P.type);
};

/* Missions after the first register themselves here: MODS[n] = { n, map, start, clueOrder, ents, court, hint(), ... } (see mission2.js). */
const MODS = {};
/* Oren's hints can point at someone or something: return pointTo('entityId', text). The engine marks that entity until you reach it. */
const HINT = { at: null };
function pointTo(id, t) { HINT.at = id; return t; }

/* ---------- Clues: what each piece of evidence bears on ---------- */
const CLUES = {
  rumor: {
    short: 'Tobin saw a sailor drink and spit. Nobody saw anything poured.',
    name: 'The rumor, traced',
    text: 'Fenn says "poisoned." She got it from Ludo, who says "poured something." Ludo got it from Tobin, who was actually there: a Vessari sailor took a drink at the Harbor Pump, spat it out, and shouted. Nobody in the chain saw anything poured.',
    bears: [['Poisoning story', 'counts against'], ['Harbor Pump', 'a hint']],
  },
  cluster: {
    short: 'Most of the sick live on the streets near the harbor.',
    name: "Sabine's ledger: where",
    text: '31 households have the sickness. Most are on the streets near the harbor.',
    bears: [['Fits several explanations', 'the harbor air, the ship, the Harbor Pump']],
  },
  water: {
    short: 'About one Harbor Pump household in five is sick; one in thirty on the Fountain; none on Rope Street.',
    name: "Sabine's ledger: which water",
    text: 'Sabine went to all 284 households in the harbor streets. 26 of the 118 that draw from the Harbor Pump have the sickness: about one in five. 3 of the 96 on the Fountain Pump do (about one in thirty), and in 2 of those someone works the docks and drinks at the Harbor Pump by day. None of the 66 on the Rope Street Well. 2 sick households she couldn’t ask. These are the cases she knows of; a few mild ones may be missing.',
    bears: [['Harbor Pump', 'points toward']],
  },
  firstcase: {
    short: 'The first case came four days before the ship docked.',
    name: "Sabine's ledger: when",
    text: 'The first case was Tobin the net-mender’s son, four days before the Vessari ship docked.',
    bears: [['Vessari ship as the source', 'counts against']],
  },
  brewery: {
    short: 'Brewery workers drink their own Rope Street water. None are sick.',
    name: "The brewery's workers",
    text: 'Hollis’s 14 workers are at the edge of the harbor streets, and two of them live right by the fish market. They drink small beer and the brewery’s own Rope Street water. None are sick.',
    bears: [['Bad air', 'counts against'], ['Harbor Pump', 'fits']],
  },
  fishmarket: {
    short: 'Stall-keepers breathe the stink all day, drink Rope Street water, and are well.',
    name: 'The fish stalls',
    text: 'Dell’s stall-keepers breathe the market stink from dawn to dusk. They drink from the Rope Street Well. None are sick.',
    bears: [['Bad air', 'counts against'], ['Harbor Pump', 'fits']],
  },
  crew: {
    short: 'The crew drinks from home casks. Only Jory, who drank Harbor water, is sick.',
    name: 'The Vessari crew',
    text: 'The crew drinks from casks filled at home. None are sick, except Jory, who drank at the Harbor Pump on his first day ashore and said it tasted like a drain.',
    bears: [['Vessari ship as the source', 'counts against'], ['Harbor Pump', 'points toward']],
  },
  log: {
    short: 'The drain over the cistern collapsed after the storm. The inspection checked only the handle.',
    name: 'The waterworks log',
    text: 'The drain above the cistern leaked for years; repairs were postponed again and again. Five weeks ago, after the storm, it collapsed. Repair postponed: funds moved to restoring the Academy library. Last autumn’s inspection checked the pump’s housing and handle, not the water.',
    bears: [['Council neglect', 'supports'], ['Harbor Pump', 'a possible mechanism']],
  },
  seep: {
    short: 'The cistern wall under the broken drain is wet, dark and stinks.',
    name: 'The stain in the cistern',
    text: 'Under the lantern, the cistern wall below the broken drain is wet and streaked dark, and the water at its foot smells like a gutter. This cistern feeds the Harbor Pump.',
    bears: [['Harbor Pump', 'a likely mechanism']],
  },
  wren: {
    short: 'The Harbor water has been cloudy since the storm.',
    name: "Wren's observation",
    text: 'A child says the Harbor Pump water has been cloudy since the big storm, about five weeks ago.',
    bears: [['Harbor Pump', 'a hint']],
  },
};
const CLUE_ORDER = ['rumor', 'cluster', 'water', 'firstcase', 'brewery', 'fishmarket', 'crew', 'wren', 'log', 'seep'];

/* ---------- Field notebook: moves and patterns, unlocked by doing them ---------- */
const NOTES = {
  trace: { kind: 'Move', title: 'Trace a claim to its source',
    body: 'Ask who actually saw it. Claims change as they pass from person to person, and the version that reaches you can be very different from what anyone witnessed.' },
  clarify: { kind: 'Move', title: 'Clarify a vague claim',
    body: 'If a claim could mean several different things, nobody can test it yet. Ask which one the speaker means.' },
  test: { kind: 'Move', title: 'Test: look for what would show it wrong',
    body: 'Work out what a claim predicts, then check it: people who should be sick but aren’t, a cause that should come first but came after. A claim that survives a real test has earned more trust than one that has only collected agreement.' },
  apart: { kind: 'Move', title: 'Look for what tells explanations apart',
    body: 'A fact that fits every explanation can’t help you choose between them. Look for evidence that one explanation predicts and the others don’t.' },
  distinguish: { kind: 'Move', title: 'Separate the grievance from the cause',
    body: 'A complaint can be completely justified while the explanation attached to it is wrong. Grant the first; examine the second on its own evidence.' },
  concede: { kind: 'Move', title: 'Concede what’s true',
    body: 'Granting an opponent’s true point isn’t losing. It shows you’re tracking the truth rather than your side, and it makes your disagreements believable.' },
  revise: { kind: 'Move', title: 'Revise when the evidence changes',
    body: 'Changing your mind because of new evidence is the skill working, not failing.' },
  proportion: { kind: 'Move', title: 'Match confidence to evidence',
    body: 'Claim as much as your evidence supports: no more, no less. Let the stakes shape the action too. A cheap, reversible step can be justified by less evidence than a drastic one.' },
  posthoc: { kind: 'Pattern', title: 'After this, therefore because of this', latin: 'post hoc ergo propter hoc',
    body: 'Assuming that because one thing came after another, the first caused the second. Timing can be a clue, but on its own it can’t tell a cause from a coincidence.' },
  fallacyfallacy: { kind: 'Pattern', title: 'A bad argument isn’t a false conclusion', latin: 'sometimes called the fallacy fallacy',
    body: 'Showing that someone argued badly shows only that their argument doesn’t support their conclusion. The conclusion might still be true or false. You need evidence either way.' },
  popular: { kind: 'Pattern', title: 'Many voices, one source', latin: 'appeal to popularity',
    body: '"Everyone knows it" counts the people repeating a claim, not the people who saw anything. A story told a hundred times can still lead back to one person, or to nobody.' },
  correlation: { kind: 'Pattern', title: 'Things that travel together',
    body: 'The sick lived near the stink, and also near the Harbor Pump. When two possible causes come together, look for cases that pull them apart.' },
  adhoc: { kind: 'Pattern', title: 'Rescuing an idea with a convenient exception',
    body: 'When evidence goes against an idea, it’s tempting to add an assumption whose only job is to save it. Ask whether there’s any independent reason to believe the addition.' },
  luckyright: { kind: 'Pattern', title: 'Right answer, no reason',
    body: 'Being right by luck feels exactly like being right by reasoning. The difference shows up next time.' },
  equivocation: { kind: 'Pattern', title: 'One word, two meanings', latin: 'equivocation',
    body: 'An argument can slide between two meanings of one word: "inspected" the handle versus "inspected" the water. Pin the meaning down and the slide shows.' },
  attack: { kind: 'Pattern', title: 'Answering the person, not the point', latin: 'ad hominem',
    body: 'Responding to someone’s motives, side or label instead of their argument. Even when the criticism of the person is fair, the argument is still unanswered.' },
  authority: { kind: 'Pattern', title: 'Credentials aren’t evidence',
    body: 'A title can be a reason to listen, and a real expert\u2019s judgment on their own subject is some reason to believe. But a title offered in place of evidence, or outside the expert\u2019s subject, proves nothing.' },
  onlyif: { kind: 'Logic', title: '"Only if" points one way',
    body: '"A only if B" means: if A, then B. It does not mean: if B, then A. West could be open only if North was open, but North could be open with West shut.' },
  syllogism: { kind: 'Logic', title: 'Some and all',
    body: 'From "All keyholders were masters" and "Some people in the Archive held keys," it follows that some people in the Archive were masters. Nothing follows about all of them, or about masters who weren’t there.' },
};
const NOTE_ORDER = ['trace', 'clarify', 'test', 'apart', 'distinguish', 'concede', 'revise', 'proportion',
  'posthoc', 'fallacyfallacy', 'popular', 'correlation', 'adhoc', 'luckyright', 'equivocation', 'attack', 'authority', 'onlyif', 'syllogism'];
/* the mission each field note belongs to (Mission 1's are above); the journal groups notes by mission */
const NOTE_HOME = {};
function notesFrom(n, ...ids) { for (const k of ids) { NOTE_ORDER.push(k); NOTE_HOME[k] = n; } }

/* ---------- Eudora's pages (the teacher's notebook) ---------- */
const EUDORA = [
  { t: 'Before you answer an argument, say it back so well that the person who made it nods.' },
  { t: 'A story that has traveled far has usually changed on the way. Walk it back.' },
  { t: 'Smell is disease’s herald. Where the air is foul, sickness follows.', id: 'smell' },
  { t: 'Win the argument first; the truth will follow.', crossed: true,
    under: 'No. I believed this for years. It cost us more than I can say.' },
  { t: 'The lantern shows what is there but unseen, and words that mean two things at once.' },
  { t: '"Only if" points one way. Mind the arrow.' },
];

/* ---------- Helpers used in the script ---------- */
const ev = () => G.evidence();
const has = (id) => G.has(id);
const f = (k) => G.f(k);
const spared = () => {
  const out = [];
  if (G.has('fishmarket')) out.push('The stall-keepers breathed the stink all day but drank Rope Street water, and stayed well.');
  if (G.has('brewery')) out.push('Hollis\u2019s brewery workers, two of whom live by the market, drank their own well water and stayed well.');
  return out.join(' ');
};
const caseBasis = () => { const b = [has('water') && 'which water the sick drank', (has('brewery') || has('fishmarket') || has('crew')) && 'who stayed well', has('seep') && 'what\u2019s in the Harbor Pump\u2019s cistern', has('log') && 'the broken drain above the cistern', has('wren') && 'the water clouding after the storm'].filter(Boolean); return b.length ? b : ['what we found before the vote']; };
const resolveV = (v) => typeof v === 'function' ? v() : v;
const listJoin = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (a.length > 2 ? ',' : '') + ' and ' + a[a.length - 1];
const corrNote = () => 'The sick lived near the market stink, but also near the Harbor Pump. ' + spared();
const popularTraced = () => { if (G.hasNote('popular')) G.note('popular', 'Followed back, "everyone knows" came down to Tobin, who saw a sailor drink from the pump and spit. Nobody saw anything poured.'); };
const sparedShort = () => G.has('fishmarket') ? 'The fish-stall folk breathe the stink all day and they\u2019re fine.' : 'Two of Hollis\u2019s people live right by the market, and they\u2019re fine.';

/* ---------- Dialogue and debate script ----------
   Node: { sp, t, next | ch | end, fx, crowd, lantern:{words,note} }
   Choice: { id, tag, t, if, need, needHint, lan, fx, why:{tone,t}, go } */
/* Was the first case what the player put to Hale at hear.2? A save made there by an older version does not say; then, holding it counts. */
function toldFirstCase() { return f('timingBy') === 'firstcase' || (!f('timingBy') && has('firstcase')); }
const NODES = {

  /* ===== Opening ===== */
  'intro.1': { sp: 'oren', t: 'There you are, {name}! Lowmarket’s in a panic. People are saying the Vessari merchants poisoned the water.', next: 'intro.2' },
  'intro.2': { sp: 'oren', t: 'Thirty-some households are sick. Councilor Hale is holding a hearing at the fountain at dusk. He wants the Vessari thrown off the island.', next: 'intro.3' },
  'intro.3': { sp: 'oren', t: 'People down there don’t love the Academy. But you’re the last student it has. Will you come?',
    ch: [
      { id: 'a', t: 'Let’s find out what’s actually making people sick.', go: 'intro.4' },
      { id: 'b', t: 'If Hale says it’s the Vessari, maybe it is.', go: 'intro.4',
        why: { tone: 'ok', t: 'Maybe. But you’d be agreeing before you’ve looked at anything. Lowmarket has heard plenty of confident guesses already.' } },
    ] },
  'intro.4': { sp: 'oren', t: 'Fenn is at the fountain telling everyone about the poison. Sabine the healer has been treating the sick. Start with them?', fx: () => G.set('introDone'), next: 'intro.5' },
  'intro.5': { sp: 'narr', t: 'Move with the arrow keys, WASD, the pad, or by tapping where you want to go. Talk and look with Space or the Talk button. Raise the lantern with L or the lantern button. Talk to Oren any time for a hint.', end: true },

  /* ===== Oren: hints on demand ===== */
  'oren.hint': { sp: 'oren', t: () => G.hint(), end: true },

  /* ===== Fenn and the rumor ===== */
  'fenn.start': { sp: 'fenn', t: 'Heard? A Vessari sailor poisoned the Harbor Pump! Everyone knows it.',
    lantern: { words: ['Everyone knows'], note: '"Everyone knows" counts the people repeating a story, not the people who saw it happen. A hundred voices can all lead back to one.' },
    ch: [
      { id: 'everyone', lan: true, t: 'Everyone knows it? Then name one person who saw it happen.', go: 'fenn.trace',
        fx: () => { G.set('trace1'); G.note('popular', 'Fenn said "everyone knows" a sailor poisoned the pump. You asked for one person who had actually seen it.'); },
        why: { tone: 'good', t: 'The lantern caught it: "everyone knows" counts voices, not witnesses. Asking for one witness turns a crowd into a trail you can follow.' } },
      { id: 'trace', t: 'Did you see it yourself? Who told you?', go: 'fenn.trace',
        fx: () => G.set('trace1'),
        why: { tone: 'good', t: 'When a claim is secondhand, finding the person who actually saw something is often the fastest way to check it.' } },
      { id: 'clarify', t: 'Poisoned it how? With what?', go: 'fenn.clarify',
        fx: () => G.note('clarify', 'Fenn’s "poisoned": poured something? Spat in it? Even she wasn’t sure.'),
        why: { tone: 'good', t: 'A vague accusation is hard to check. Asking how pins it down, or shows that nobody really knows.' } },
      { id: 'dismiss', t: 'Fenn, stop. You’re scaring people with gossip.', go: 'fenn.dismiss', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Maybe it is gossip. But scolding her doesn’t show anyone what’s true, and Fenn is frightened, not foolish. Tracing the story would.' } },
    ] },
  'fenn.clarify': { sp: 'fenn', t: 'Poured something in. Or spat in it. Ludo said poured, I think. Does it matter? It’s poison either way.',
    ch: [
      { id: 'trace', t: 'Who’s Ludo? Did he see it?', go: 'fenn.trace', fx: () => G.set('trace1') },
      { id: 'leave', t: 'Thanks, Fenn.', go: null },
    ] },
  'fenn.dismiss': { sp: 'fenn', t: 'Gossip? Then why is my neighbor’s boy sick?',
    ch: [
      { id: 'trace', t: 'Fair. Who told you about the poison? I’ll find out.', go: 'fenn.trace', fx: () => G.set('trace1') },
      { id: 'leave', t: 'I’m sorry. I’ll be back.', go: null },
    ] },
  'fenn.trace': { sp: 'fenn', t: 'My cousin Ludo told me. He has the eel stall at the fish market, down the west lane.', end: true },
  'fenn.wait': { sp: 'fenn', t: 'Ask Ludo, at the eel stall. He’ll tell you.', end: true },
  'fenn.back': { sp: 'you', t: 'Fenn, I followed your story back to Tobin. He saw a sailor drink from the Harbor Pump and spit it out. The man the story started with didn\u2019t see anyone pour anything.', next: 'fenn.back2' },
  'fenn.back2': { sp: 'fenn', t: '...Well. That’s not what Ludo said. Then why’d the sailor spit?',
    ch: [
      { id: 'a', t: 'Good question. Maybe the water tasted wrong. That’s worth checking.', go: 'fenn.back3',
        fx: () => { G.trust(1); G.set('fennCorrected'); } },
      { id: 'b', t: 'Because Vessari sailors are rude.', go: 'fenn.back3', fx: () => G.set('fennCorrected'),
        why: { tone: 'bad', t: 'You just replaced one unsupported story with another. The interesting question was Fenn’s: why would someone spit out water?' } },
    ] },
  'fenn.back3': { sp: 'fenn', t: 'Hm. I’ll stop saying poison, then. I’ll tell the others too. But I’ll be at that hearing.', end: true },
  'fenn.idle': { sp: 'fenn', t: 'Sickness doesn’t care what we argue about. Find out what it does care about.', end: true },

  'ludo.start': { sp: 'ludo', t: 'Fenn’s telling it already? Tobin the net-mender saw it. A Vessari poured something in the Harbor Pump.',
    ch: [
      { id: 'a', t: 'Did Tobin say "poured"? Those exact words?', go: 'ludo.2' },
      { id: 'b', t: 'You and Fenn both say it. That’s starting to sound true.', go: 'ludo.2',
        why: { tone: 'bad', t: 'Two people repeating a story isn’t two witnesses. So far nobody you’ve met saw anything.' } },
    ] },
  'ludo.2': { sp: 'ludo', t: 'Poured, spat, something like that. He was waving his arms about. Ask him yourself: he mends nets out on the west pier.', fx: () => G.set('trace2'), end: true },
  'ludo.idle': { sp: 'ludo', t: () => f('trace2') ? 'Tobin’s on the west pier, past the Harbor Pump.' : 'Eels! Fresh this morning. Well. Yesterday.', end: true },

  'tobin.start': { sp: 'tobin', t: 'Poured? Who said poured? No, no. A Vessari lad came up to the Harbor Pump, took a big drink, spat it out, and shouted something in his own tongue.', next: 'tobin.2' },
  'tobin.2': { sp: 'tobin', t: 'I figured he was cursing our water. Foreigners, you know.',
    ch: [
      { id: 'a', t: 'Did you see him put anything into the pump?', go: 'tobin.3',
        fx: () => { G.clue('rumor'); G.set('traced'); G.note('trace', 'Fenn: "poisoned." Ludo: "poured something." Tobin, who was actually there: a sailor drank, spat and shouted.'); popularTraced(); },
        why: { tone: 'good', t: 'You followed the claim to the one person who saw something. "Poisoned the pump" started as "drank and spat."' } },
      { id: 'b', t: 'So the Vessari did do something to the pump!', go: 'tobin.2b',
        why: { tone: 'bad', t: 'Tobin saw a man drink, not tamper. Spitting out water tells you more about the water than about him.' } },
    ] },
  'tobin.2b': { sp: 'tobin', t: 'Did something? He drank. Then he spat. That’s all I saw.',
    ch: [ { id: 'a', t: 'Nothing else? Nothing put in?', go: 'tobin.3',
      fx: () => { G.clue('rumor'); G.set('traced'); G.note('trace', 'Fenn: "poisoned." Ludo: "poured something." Tobin, who was actually there: a sailor drank, spat and shouted.'); popularTraced(); } } ] },
  'tobin.3': { sp: 'tobin', t: 'No. Just drank and spat, then went back to his ship looking green. My boy’s sick too, you know. First one on the quay, before that ship ever came in. Sabine’s been good to us.', end: true },
  'tobin.idle': { sp: 'tobin', t: () => f('traced') ? 'Nets don’t mend themselves. Tell Fenn to stop scaring people.' : 'Nets don’t mend themselves. My boy’s sick. Sabine’s looking after him.', end: true },

  /* ===== Sabine the healer ===== */
  'sabine.start': { sp: 'sabine', t: 'If you’re here to argue, argue somewhere else. If you’re here to help, wash your hands.',
    fx: () => { G.set('metSabine'); G.clue('cluster'); }, next: 'sabine.2' },
  'sabine.2': { sp: 'sabine', t: 'Thirty-one households with the gripe: fever, cramps, the runs. I keep a ledger of every one. Most are on the streets near the harbor.', next: 'sabine.ask' },
  'sabine.ask': { sp: 'sabine', t: () => f('sabineAsked') ? 'What else do you want?' : 'Ask me something useful.',
    fx: () => G.set('sabineAsked'),
    ch: [
      { id: 'ledger', t: () => f('ledgerLent') ? 'Could I look at your ledger again?' : 'Could I see the ledger myself? I want to look for a pattern.', if: () => !(has('water') && has('firstcase')), go: 'sabine.ledger' },
      { id: 'notsick', t: 'Who near the harbor is NOT sick?', if: () => !f('askedNotSick'), go: 'sabine.notsick',
        why: { tone: 'good', t: 'Look for the people a theory says should be sick but aren’t. It’s one of the strongest tests there is.' } },
      { id: 'leave', t: 'That’s all for now.', go: null },
    ] },
  'sabine.ledger': { sp: 'sabine', t: () => f('ledgerLent') ? 'Here. It’s in your notebook too, you know.' : 'Every household: street, which water they draw, the day they fell sick. I went to every door. Copy it if you like. Mind you, every line is somebody’s family.',
    fx: () => { G.set('ledgerLent'); G.openLedger(); }, end: true },
  'sabine.notsick': { sp: 'sabine', t: 'Good question. I haven’t treated anyone from Hollis’s brewery, over on Rope Street. And the fish-stall keepers seem fine, though they stand in that stink all day.', fx: () => G.set('askedNotSick'), next: 'sabine.ask' },

  /* ===== Oren and the bad-air idea (the belief you may have to revise) ===== */
  'oren.miasma': { sp: 'oren', t: 'Ugh, smell that? That’s what’s making people sick. Bad air off the fish guts and the harbor muck. Master Eudora even wrote it in her notebook.', next: 'oren.miasma2' },
  'oren.miasma2': { sp: 'note', t: '"Smell is disease’s herald. Where the air is foul, sickness follows."',
    ch: [
      { id: 'reasoned', t: () => 'We already have evidence against that: most of the sick drink Harbor water, and ' + (has('fishmarket') ? 'the stall-keepers breathe this stink all day and aren’t sick.' : 'two of Hollis’s workers live right by this market and aren’t sick.'),
        if: () => has('water') && (has('brewery') || has('fishmarket')), go: 'oren.reasoned',
        fx: () => { G.set('belief', 'reasoned'); G.set('revDone'); G.set('eudoraCorrected');
          G.note('correlation', corrNote()); G.bond(1); },
        why: { tone: 'good', t: 'You answered with evidence you’d already gathered, so you could disagree with your teacher for a reason.' } },
      { id: 'accepted2', t: 'That makes sense. Let’s start with the air.', go: 'oren.miasma3', if: () => has('water') && (has('brewery') || has('fishmarket')),
        fx: () => G.set('belief', 'accepted'),
        why: { tone: 'bad', t: 'You already had evidence against it: most of the sick share a pump, and people breathing this stink stay well. Deferring to your teacher here means setting aside what you found.' } },
      { id: 'accepted', t: 'That makes sense. Let’s start with the air.', go: 'oren.miasma3', if: () => !(has('water') && (has('brewery') || has('fishmarket'))),
        fx: () => G.set('belief', 'accepted'),
        why: { tone: 'ok', t: 'A reasonable first guess. Your teacher wrote it, after all. What matters is what you do when the evidence comes in.' } },
      { id: 'tentative', t: 'Could be. Let’s check whether the people breathing it most are the ones getting sick.', go: 'oren.miasma3', if: () => !(has('water') && (has('brewery') || has('fishmarket'))),
        fx: () => G.set('belief', 'tentative'),
        why: { tone: 'good', t: 'You turned an idea into something you can check. If the smell causes it, the stall-keepers who breathe it all day should be sick.' } },
      { id: 'dismissed', t: 'No. Smell doesn’t make people sick.', go: 'oren.miasma3', if: () => !(has('water') && (has('brewery') || has('fishmarket'))),
        fx: () => G.set('belief', 'dismissed'),
        why: { tone: 'ok', t: 'Maybe you’re right. But right now you haven’t checked anything, so this is a guess too, just a different one.' } },
    ] },
  'oren.miasma3': { sp: 'oren', t: () => has('fishmarket') ? 'Let’s go over what the stall-keepers told us, then.' : 'Let’s see what the stall-keepers say, then.', end: true },
  'oren.reasoned': { sp: 'oren', t: 'Huh. You’re right. Then Eudora was wrong about this one? ...Write that down. She’d want you to.', end: true },

  'oren.rev.accepted': { key: true, sp: 'oren', t: () => 'Wait. ' + sparedShort() + ' And most of the sick households drink Harbor water. So... it’s not the air?',
    ch: [
      { id: 'revise', t: 'I think we were wrong. The smell was a reasonable guess, but the evidence points at the water.', go: 'oren.rev.done',
        fx: () => { G.trust(1); G.bond(1); G.set('revDone'); G.set('eudoraCorrected');
          G.note('revise', 'You started out blaming the bad air. When people breathing the stink turned out healthy and most of the sick turned out to share a pump, you changed your mind.');
          G.note('correlation', corrNote()); },
        why: { tone: 'good', t: 'You changed your mind for the reason that should change it: evidence that pulls the two explanations apart.' } },
      { id: 'adhoc', t: 'Maybe the bad air only hangs right around the Harbor Pump.', if: () => !G.picked('oren.rev.accepted', 'adhoc'), go: 'oren.rev.accepted',
        fx: () => G.note('adhoc', 'When people breathing the stink turned out healthy, you suggested the bad air might only hang around the Harbor Pump. Nothing besides the need to save the idea suggested that.'),
        why: { tone: 'bad', t: 'Nothing but the need to rescue the idea says the air is worse at the pump than in the market a few steps away. And the sick live all over the harbor streets. What they share is the water, not a spot.' } },
    ] },
  'oren.rev.tentative': { key: true, sp: 'oren', t: () => 'Huh. ' + sparedShort() + ' But I can still smell it! It has to mean something.',
    ch: [
      { id: 'help', t: 'It might mean there’s filth nearby. But the people breathing it most aren’t the ones getting sick. Most of the sick drink Harbor water.', go: 'oren.rev.help',
        fx: () => { G.trust(1); G.bond(1); G.set('revDone'); G.set('eudoraCorrected');
          G.note('revise', 'Oren believed the bad air caused it. You helped him see that the people breathing it most were healthy, without making him feel foolish.');
          G.note('correlation', corrNote()); },
        why: { tone: 'good', t: 'You kept the true part of Oren’s idea (foul smells can signal filth) and showed where the evidence actually points. That makes revising easier for him.' } },
      { id: 'told', t: 'I told you to check first.', if: () => !G.picked('oren.rev.tentative', 'told'), go: 'oren.rev.tentative', fx: () => G.bond(-1),
        why: { tone: 'bad', t: 'True, but it makes changing his mind feel like losing. People revise more easily when it doesn’t cost them their dignity.' } },
    ] },
  'oren.rev.help': { sp: 'oren', t: '...So I was wrong. And Eudora too?', next: 'oren.rev.help2' },
  'oren.rev.help2': { sp: 'you', t: 'About this, yes. She’d want us to say so.', next: 'oren.rev.done' },
  'oren.rev.dismissed': { sp: 'oren', t: 'Alright, you were right. It’s not the air.', next: 'oren.rev.dismissed2' },
  'oren.rev.dismissed2': { key: true, sp: 'narr', t: 'About this sickness, the evidence agrees with you. But when you said it at the market, you hadn’t checked a thing.',
    ch: [
      { id: 'honest', t: 'I got lucky. I didn’t have a reason then. Now we do.', go: 'oren.rev.done',
        fx: () => { G.trust(1); G.bond(1); G.set('revDone'); G.set('eudoraCorrected');
          G.note('luckyright', 'At the market you said smell couldn’t be the cause before you’d checked anything. You turned out right, and you admitted it was luck.');
          G.note('correlation', corrNote()); },
        why: { tone: 'good', t: 'Honest about the difference between guessing right and knowing. That habit protects you the next time your guess is wrong.' } },
      { id: 'knew', t: 'I knew it all along.', go: 'oren.rev.done',
        fx: () => { G.bond(-1); G.set('revDone'); G.set('eudoraCorrected');
          G.note('luckyright', 'At the market you dismissed the bad-air idea before checking anything. When you turned out right, you claimed you’d known all along.');
          G.note('correlation', corrNote()); },
        why: { tone: 'bad', t: 'You didn’t know; you guessed. Treat lucky guesses as knowledge and you’ll trust the next one too.' } },
    ] },
  'oren.rev.done': { sp: 'narr', t: 'You write beneath Eudora’s line about smell: "Foul air can come from the same filth that spreads disease. But here, most of the sick drank Harbor water, and the people breathing the stink stayed well."', end: true },

  /* ===== Brewery and fish market ===== */
  'hollis.start': { sp: 'hollis', t: 'Copper Kettle’s open, if you’re buying. If you’re asking questions, you’re the third today.',
    ch: [
      { id: 'test', t: 'Are any of your workers sick?', go: 'hollis.2', if: () => !has('brewery'),
        why: { tone: 'good', t: 'Hollis’s people live among the sick. If they’re healthy, you want to know what’s different about them.' } },
      { id: 'leave', t: 'Just passing through.', go: null },
    ] },
  'hollis.2': { sp: 'hollis', t: 'Not one, and I’ve fourteen. We’re right at the edge of the harbor streets, and two of them live by the fish market.', next: 'hollis.3' },
  'hollis.3': { sp: 'hollis', t: 'We drink small beer and water from our own well, Rope Street water. Brewing water has to be good, or the beer’s ruined.', fx: () => G.clue('brewery'), end: true },
  'hollis.idle': { sp: 'hollis', t: 'Fourteen workers, not one sick. Make of it what you will.', end: true },

  'dell.start': { sp: 'dell', t: 'Mind the guts. The smell gets everyone the first day.',
    ch: [
      { id: 'test', t: 'Has anyone at the stalls caught the gripe?', if: () => !has('fishmarket'), go: 'dell.2',
        why: { tone: 'good', t: 'If foul air caused the sickness, the people breathing the worst of it should be sick.' } },
      { id: 'leave', t: 'I’ll mind them.', go: null },
    ] },
  'dell.2': { sp: 'dell', t: 'None of us. We stand in this stink from dawn to dusk. We’re Rope Street folk; we fill our jugs at the Rope Street Well.', fx: () => G.clue('fishmarket'), end: true },
  'dell.idle': { sp: 'dell', t: 'Still none of us sick. Smell’s just smell, I reckon.', end: true },

  'wren.start': { sp: 'wren', t: 'The Harbor water’s been cloudy since the big storm. Mama won’t let me drink it. Papa says that’s silly and drinks it anyway.', next: 'wren.2' },
  'wren.2': { sp: 'wren', t: 'Papa’s sick now. ...Is that silly too?',
    ch: [
      { id: 'a', t: 'Your mama’s being careful. That’s not silly. Tell Sabine about the cloudy water, okay?', go: null, fx: () => G.clue('wren') },
      { id: 'b', t: 'When was the big storm?', go: 'wren.3' },
    ] },
  'wren.3': { sp: 'wren', t: 'Ages ago. Five weeks? The roofs leaked everywhere.', fx: () => G.clue('wren'), end: true },
  'wren.idle': { sp: 'wren', t: 'I’m only drinking Rope Street water now. It tastes like nothing!', end: true },

  /* ===== Encounter 2: confrontation at the harbor ===== */
  'harbor.0': { sp: 'narr', t: 'On the quay, three dockhands block the Vessari gangplank. Captain Saya stands at the top of it, arms folded.', crowd: true, fx: () => G.harborStart(), next: 'harbor.1' },
  'harbor.1': { sp: 'gorran', crowd: true,
    t: 'Three weeks ago your ship docked. Since then my daughter’s been sick, and half the quay with her. You brought this. Pack up and go.',
    lantern: { words: ['brought this'], note: '"Brought this" could mean carried a sickness in on their bodies, poisoned the water, or simply arrived at a bad time. Each one would be checked differently.' },
    ch: [
      { id: 'clarify', lan: true, if: () => !G.picked('harbor.1', 'clarify'), t: 'When you say they "brought" it, do you mean they carried it in, or did something to the water?', go: 'harbor.1c',
        fx: () => { G.crowd(4); G.note('clarify', 'Gorran said the Vessari "brought this." Carried it in? Poisoned the water? Arrived at a bad time? Each would be checked differently.');
          G.note('equivocation', 'Gorran’s "brought this" could mean carried a sickness in, poisoned the water, or simply arrived at a bad time. His evidence (they came, then we got sick) fits all three, so it can’t show which is true. His demand (pack up and go) needs one of the first two.'); },
        why: { tone: 'good', t: 'Each meaning would be tested differently. Until you know which one he means, nobody can check it.' } },
      { id: 'distinguish', t: 'Your daughter is sick, and the council ignored this quay for years. That’s real. Whether the ship caused it is a separate question.', go: 'harbor.2',
        fx: () => { G.crowd(8); G.trust(1); G.note('distinguish', 'At the harbor you told Gorran his grievance was real while keeping the cause as a separate question.'); },
        why: { tone: 'good', t: 'You took his pain and his complaint seriously without accepting the explanation attached to them.' } },
      { id: 'show', present: true },
      { id: 'fallacy', t: 'That’s textbook bad reasoning, Gorran. "After" doesn’t mean "because." Look it up.', go: 'harbor.1f',
        fx: () => { G.crowd(-10); G.trust(-1); },
        why: { tone: 'bad', t: 'You lectured a frightened father on logic without showing him anything. "After" isn’t "because," but he needs to see why it doesn’t hold here. Even when you’re right, contempt loses the room.' } },
      { id: 'agree', t: 'You might be right. The timing is suspicious.', go: 'harbor.1a',
        fx: () => { G.crowd(6); G.set('endorsedMerchant'); },
        why: { tone: 'ok', t: 'Suspicious timing is a reason to look closer, not a conclusion. And you’ve now said publicly that it points at the ship.' } },
    ] },
  'harbor.1c': { sp: 'gorran', crowd: true, t: 'I... Does it matter? They came, we got sick.', next: 'harbor.1c2' },
  'harbor.1c2': { sp: 'oren', crowd: true, t: 'It matters. Carrying a sickness and poisoning a well are different things to check.', next: 'harbor.1' },
  'harbor.1p': { sp: 'you', crowd: true, t: 'Sabine’s ledger. The first case was Tobin the net-mender’s boy, four days before this ship docked.', next: 'harbor.1q' },
  'harbor.1q': { sp: 'gorran', crowd: true, t: '...Tobin’s boy? Before the ship? ...Then what in all the seas is it?', next: 'harbor.2' },
  'harbor.1l': { sp: 'you', crowd: true, t: 'Something else changed before your ship, Gorran. Five weeks ago the drain over the Harbor Pump’s cistern collapsed. The ship came after that.', next: 'harbor.1m' },
  'harbor.1w': { sp: 'you', crowd: true, t: 'The Harbor water went cloudy after the big storm, five weeks ago. That’s two weeks before this ship came in.', next: 'harbor.1m' },
  'harbor.1m': { sp: 'gorran', crowd: true, t: '...And my girl got sick after they came. But I’ll grant you, the pump was going bad before.', next: 'harbor.2' },
  'harbor.1f': { sp: 'gorran', crowd: true, t: 'Easy for you to say, Academy. Your lot never came down the hill.', next: 'harbor.2' },
  'harbor.1a': { sp: 'saya', crowd: true, t: 'Suspicious isn’t proof, student.', next: 'harbor.2' },

  'harbor.2': { sp: 'saya', crowd: true, t: 'May I speak? Ask me anything you like.',
    ch: [
      { id: 'test', t: 'Is anyone on your ship sick?', go: 'harbor.2t',
        why: { tone: 'good', t: 'If the ship had brought the sickness, you might expect some of its crew to have it. Checking is better than guessing.' } },
      { id: 'doubt', t: 'Why should we believe anything you say?', if: () => !G.picked('harbor.2', 'doubt'), go: 'harbor.2d',
        why: { tone: 'ok', t: 'It’s fair to doubt someone with a stake in the answer. It’s more useful to ask for something you can check.' } },
    ] },
  'harbor.2d': { sp: 'saya', crowd: true, t: 'You shouldn’t, on my word alone. My crew is on deck. Ask them yourself.', next: 'harbor.2' },
  'harbor.2t': { sp: 'saya', crowd: true, t: 'We drink from our own casks, filled at home. None of us is sick, except Jory. He drank from your quay pump on our first day ashore. Said it tasted like a drain. He’s been ill since.',
    fx: () => { G.clue('crew'); G.crowd(4); }, next: 'harbor.3' },

  'harbor.3': { sp: 'gorran', crowd: true, t: 'So what? Maybe they carry it and don’t get sick themselves.',
    ch: [
      { id: 'show', present: true },
      { id: 'grant', t: 'That’s possible. Some people carry sickness without showing it. I can’t rule it out yet.', go: 'harbor.4',
        fx: () => { G.crowd(2); G.trust(1); G.set('grantedCarrier'); },
        why: () => has('water')
          ? { tone: 'ok', t: 'Honest, and granting the possibility was right. But you had Sabine’s ledger: the sick sort by which water they drink. You could have shown him where the evidence points.' }
          : { tone: 'ok', t: 'Honest. To go further you’d need to know who the sick are and what they share. Sabine’s ledger might say.' } },
      { id: 'ridic', t: 'Oh, come on. Now you’re just making things up.', go: 'harbor.4', fx: () => { G.crowd(-6); G.trust(-1); },
        why: { tone: 'bad', t: 'He isn’t making it up. Healthy carriers are real. Dismissing a possibility isn’t the same as ruling it out.' } },
    ] },
  'harbor.3p': { sp: 'you', crowd: true, t: () => 'Possible: some people carry sickness without showing it. But Sabine went to every door: ' + RATES + '. Spread may play a part, but the pattern points at the water.', next: 'harbor.4' },
  'harbor.3f': { sp: 'you', crowd: true, t: 'Carriers would still have to get here first. Tobin’s boy fell sick four days before your ship docked. Whatever started this, it looks like it was here before you were.', next: 'harbor.4' },
  'harbor.3j': { sp: 'you', crowd: true, t: 'Maybe. But the only sailor who’s sick is Jory, and he’s the one who drank from our pump. One man doesn’t settle anything. Still, it points at the water more than at your crew.', next: 'harbor.4' },
  'harbor.4': { key: true, sp: 'oren', crowd: true, t: 'Ha! His whole argument was a fallacy, so the Vessari are innocent!',
    ch: [
      /* v0.8.7: test Oren's argument in the Cistern (the Academy's validity toy). The first call picks one of the choices below. */
      { id: 'test', toy: { label: 'Test Oren’s argument', title: 'Oren’s argument', who: 'You', map: { leaky: 'correct', sealed: 'agree' }, react: { leaky: 'harbor.4tL', sealed: 'harbor.4tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if the premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: 'Picture Mira’s cistern. A situation leaks if the premise is true in it and the conclusion false. One leak means the argument doesn’t hold.',
          lesson: 'A bad argument doesn’t make its conclusion false. Only evidence about the crew can clear them.',
          vessels: [{ premises: ['Gorran’s argument was a fallacy.'], conclusion: 'The crew are innocent.', terms: ['fallacy', 'innocent'], badges: { fallacy: 'argued badly', innocent: 'innocent' },
            f: { p: [{ is: ['Gorran', 'fallacy'] }], c: { is: ['Crew', 'innocent'] } },
            tray: [
              { id: 'clear', t: 'Bad argument, innocent crew', people: { Gorran: ['fallacy'], Crew: ['innocent'] }, why: 'Holds: Gorran argued badly and the crew brought nothing. The premise and the conclusion are both true here.' },
              { id: 'luck', t: 'Bad argument, guilty crew', people: { Gorran: ['fallacy'], Crew: [] }, why: 'Leaks: Gorran argued badly, yet the crew did bring the sickness. The premise is true here and Oren’s conclusion is false. Gorran’s bad reasoning still landed on a true conclusion here: the crew did bring it. Invalid.' },
              { id: 'fair', t: 'Gorran argued well', people: { Gorran: [], Crew: ['innocent'] }, why: 'Won’t pour: premise 1 is false here. Gorran’s argument wasn’t a fallacy, so this can’t test Oren’s.' }] }] } } },
      { id: 'correct', t: 'Easy, Oren. His reasoning doesn’t hold up, but that doesn’t prove the opposite. If the Vessari are in the clear, it’s because of what we found.', go: 'harbor.5',
        fx: () => { G.crowd(4); G.trust(1); G.note('fallacyfallacy', 'Oren said Gorran’s bad argument proved the Vessari innocent. You pointed out that only evidence could do that.'); },
        why: { tone: 'good', t: 'A bad argument for a conclusion doesn’t make the conclusion false. You kept your side honest too.' } },
      { id: 'agree', t: 'Exactly, Oren.', go: 'harbor.5',
        fx: () => { G.crowd(-2); G.note('fallacyfallacy', 'Oren said Gorran’s bad argument proved the Vessari innocent, and you agreed. A weak argument doesn’t make its conclusion false.'); },
        why: { tone: 'bad', t: 'Gorran’s reasoning was weak. That tells you nothing, by itself, about whether he’s right. Only evidence about the Vessari can do that.' } },
    ] },
  'harbor.4tL': { sp: 'oren', crowd: true, t: '...It leaks. A bad argument that they’re guilty isn’t a good one that they’re innocent. If we clear them, we clear them with what we found.', next: 'harbor.5' },
  'harbor.4tS': { sp: 'gorran', crowd: true, t: 'So the student nods along with the old man. Calling my reasoning bad doesn’t prove your sailors clean.', next: 'harbor.5' },
  'harbor.5': { sp: 'gorran', crowd: true, t: 'Fine. I’ll be at the fountain at dusk. If you’ve got more than "maybe," bring it.', next: 'harbor.6' },
  'harbor.6': { sp: 'saya', t: 'Thank you for asking instead of shouting. We’ll stay aboard until someone tells us otherwise.', fx: () => G.harborEnd(), end: true },
  'saya.idle': { sp: 'saya', t: () => has('crew') ? 'Jory is resting below. He swears that water tasted like a drain.' : 'Ask what you like. I’d rather be questioned than shouted at.', end: true },
  'gorran.idle': { sp: 'gorran', t: 'Bring more than "maybe."', end: true },

  /* ===== The old waterworks ===== */
  'station.locked': { sp: 'narr', t: 'The old waterworks. The door has an engineer’s lock: three valves and a lever, and a brass plate of rules.', end: true },
  'station.enter': { sp: 'oren', t: 'It’s black as a cellar in there. Raise the lantern.', end: true },
  'log.read': { sp: 'narr', t: 'A waterworks logbook lies open on the desk. Entries in several hands:', next: 'log.2' },
  'log.2': { sp: 'narr', t: '"Drain above the cistern leaking. Repair requested. POSTPONED, Treasury." Then the same entry the next year, and the year after.', next: 'log.3' },
  'log.3': { sp: 'narr', t: '"After the storm: drain collapsed. Cistern water clouded. URGENT. Repair POSTPONED: funds reassigned to restoration of the Academy library." The date is five weeks ago.', next: 'log.4' },
  'log.4': { sp: 'narr', t: 'On the inside cover, an older entry: "Annual inspection, last autumn: pump housing and handle, sound." Nothing since.', fx: () => G.clue('log'), next: 'log.5' },
  'log.5': { sp: 'oren', t: 'Years of putting it off. And the last time, the money went to the Academy’s library. Our library. Hale’s not wrong about the council, is he?', end: true },
  'stain.look': { sp: 'narr', t: 'In the lantern’s light, the wall below the broken drain glistens, streaked dark. Water trickles from the cracked pipe into the cistern that feeds the Harbor Pump. It smells like a gutter.', fx: () => G.clue('seep'), end: true },
  'stain.dark': { sp: 'narr', t: 'Something drips in the dark. You can’t see a thing.', end: true },
  'roster.look': { sp: 'narr', t: 'A board of names: the waterworks crew. Every name is crossed out. Beside each one: "Released. Budget."', end: true },
  'pipe.look': { sp: 'narr', t: 'The old drain runs right over the cistern. Whoever built this assumed someone would always maintain it.', end: true },

  /* ===== The Academy ruins, the burned door, the secret ===== */
  'sign.look': { sp: 'narr', t: 'A charred sign above the ruins: "ACADEMY OF ASTER: FOR ALL WHO REASON."', end: true },
  'graffiti.look': { sp: 'narr', t: 'Under the lantern, old paint shows through the whitewash: "THE ACADEMY NEVER CAME DOWN THE HILL."', next: 'graffiti.2' },
  'graffiti.2': { sp: 'oren', t: '...It’s not wrong. Eudora always said the Academy was for everyone. Lowmarket kids still couldn’t afford a single lecture.', fx: () => G.set('sawGraffiti'), end: true },
  'notice.look': { sp: 'narr', t: 'COUNCIL NOTICE: "Lowmarket waterworks repairs postponed. By order of the Treasury."', next: 'notice.2' },
  'notice.2': { sp: 'narr', t: 'Under it, an older notice saying the same thing, dated last year. Under that, another.', end: true },
  'poster.look': { sp: 'narr', t: 'A bright poster: "THE CIVIC RENEWAL. LOWMARKET FIRST. The council forgot you. We didn’t." Someone has scrawled beneath it: "the Clamor."', end: true },
  'rope.look': { sp: 'narr', t: 'The Rope Street Well. The water is cold and clear, and people from the Harbor streets are starting to queue for it.', end: true },
  'pump.look': { sp: 'narr', t: 'The Harbor Pump. The water runs faintly cloudy.', end: true },
  'fountain.look': { sp: 'narr', t: 'The Fountain Pump, at the heart of the square. Its water comes from a spring under the hill.', end: true },

  'door.look': { sp: 'narr', t: 'A heavy archive door, half burned. Words are carved across it: an old Academy lock that opens only for a sound conclusion.', fx: () => G.openSyllogism(), end: true },
  'door.solved': { sp: 'narr', t: 'The door groans open onto a scorched alcove. Pinned under a fallen beam is a page in Eudora’s hand:', next: 'door.page' },
  'door.page': { sp: 'note', t: '"They say Ione the archivist set the fire because she was in the Archive that night. Being there shows she had the chance, not that she did it. Others were there too, some of them masters. Before anyone is condemned: who brought the lamp oil?"', fx: () => G.set('page'), end: true },
  'door.open': { sp: 'narr', t: 'The scorched alcove is empty now. Eudora’s page is in your notebook.', end: true },

  'owls.look': { sp: 'narr', t: 'Three small owls in chalk, the Academy’s mark, each with a wing pointing at the hedge. Behind the leaves, the branches part. There’s a gap.', fx: () => G.set('secretOpen'), end: true },
  'bench.look': { sp: 'narr', t: 'Eudora’s old reading bench, hidden behind the hedge. She used to bring students here when the lecture halls got too loud.', end: true },
  'box.look': { sp: 'narr', t: 'Under the bench, a tin box. Inside, a scorched invoice: "Twelve jars of lamp oil, delivered to the Archive, by order of—" The name is burned away. The date is the day before the fire.',
    fx: () => G.set('invoice'), next: 'box.2' },
  'box.2': { sp: 'oren', t: 'Twelve jars of oil. For a room full of paper. Who orders that?', end: true },
  'box.empty': { sp: 'narr', t: 'The tin box is empty now. The invoice is in your notebook.', end: true },

  /* ===== Councilor Hale before the hearing ===== */
  'hale.start': { sp: 'hale', t: () => f('metHale') ? 'Back again, student?' : 'The Academy’s last student. Come to tell Lowmarket what to think?',
    next: () => f('metHale') ? 'hale.ready' : 'hale.2' },
  'hale.2': { sp: 'hale', t: 'For years Lowmarket asked the council to fix our pumps. Nothing.', fx: () => G.set('metHale'), next: 'hale.2b' },
  'hale.2b': { sp: 'hale', t: 'I grew up on Net Lane. My mother carried water from that Harbor Pump every day of her life, and nobody up the hill ever once asked what was in it.', next: 'hale.2c' },
  'hale.2c': { sp: 'hale', t: 'The Civic Renewal is the first thing that’s listened down here. The Vessari are just the latest thing nobody stopped.', next: 'hale.ready' },
  'hale.ready': { sp: 'hale', t: () => f('metSabine') ? 'The hearing begins at dusk. Bring whatever you’ve got.' : 'Talk to the healer first, if you want to be taken seriously. The hearing begins at dusk.',
    ch: [
      { id: 'go', t: 'I’m ready. Begin the hearing.', if: () => f('metSabine'), go: 'hale.confirm' },
      { id: 'no', t: 'Not yet.', go: null },
    ] },
  'hale.confirm': { sp: 'narr', t: 'Once the hearing begins, you can’t go back out to look for more evidence. Your journal has everything you’ve found, if you want to look it over first.',
    ch: [
      { id: 'go', t: 'Begin the hearing.', go: 'hear.0', fx: () => G.startHearing() },
      { id: 'no', t: 'Not yet. I’ll look around more.', go: null },
    ] },

  /* ===== Encounter 3: the public hearing ===== */
  'hear.0': { ckpt: true, sp: 'narr', crowd: true, t: 'Dusk. Lanterns ring the fountain. Half of Lowmarket has come: dockhands, stall-keepers, Sabine with her ledger, Captain Saya at the edge of the crowd. A council clerk in a gray coat stands by the pump.', next: 'hear.1' },
  'hear.1': { sp: 'hale', crowd: true, t: 'Lowmarket is sick. For years we begged the council to fix our pumps, and the council spent our coin on marble for the Academy. Now the Vessari arrive, and our children fall ill.', next: 'hear.1b' },
  'hear.1b': { sp: 'hale', crowd: true, t: 'The council won’t protect you. I will. Vote to expel the Vessari, and the sickness leaves with them.',
    lantern: { words: ['leaves with them'], note: 'Under the slogan is a prediction, and a checkable one. If he’s right, the sickness should end once the ship sails. If it doesn’t end, he was wrong.' },
    ch: [
      { id: 'predict', lan: true, if: () => !G.picked('hear.1b', 'predict'), t: 'That’s a prediction we can check, Councilor. If they sail and the sickness stays, will you stand here and say so?', go: 'hear.1p',
        fx: () => { G.crowd(6); G.set('halePromised'); G.note('test', 'Hale promised the sickness would leave with the Vessari. You pointed out that this could be checked, and he agreed in public to say so if it didn’t.'); },
        why: { tone: 'good', t: 'The lantern caught a slogan that was secretly a prediction. Getting him to stake it in public means that if it fails, everyone will see it fail.' } },
      { id: 'concedeLog', if: () => has('log'), t: 'Councilor Hale is right about the pumps. I’ve read the waterworks log: repairs postponed for years, and the last time the money went to the Academy library. My Academy.', go: 'hear.1r',
        fx: () => { G.crowd(14); G.trust(2); G.set('concededNeglect'); G.note('concede', 'At the hearing you granted Hale’s true point about council neglect, including the part that implicated your own Academy.'); },
        why: { tone: 'good', t: 'You granted his strongest true point, even the part that embarrasses your own side. Now people have a reason to believe you when you disagree with him.' } },
      { id: 'concede', if: () => !has('log'), t: 'Councilor Hale is right that the council has neglected Lowmarket’s pumps.', go: 'hear.1r',
        fx: () => { G.crowd(10); G.trust(1); G.set('concededNeglect'); G.note('concede', 'At the hearing you granted Hale’s true point about council neglect before disagreeing with him.'); },
        why: { tone: 'good', t: 'You granted what’s true. Now people have a reason to believe you when you disagree with him.' } },
      { id: 'distinguish', t: 'He’s made two claims. The council neglected you: true. The Vessari caused this: that needs its own evidence.', go: 'hear.1r',
        fx: () => { G.crowd(9); G.trust(1); G.set('concededNeglect'); G.note('distinguish', 'At the hearing you split Hale’s speech into a true grievance (neglect) and an unsupported cause (the Vessari).'); },
        why: { tone: 'good', t: 'You split a true grievance from an unsupported cause, so the crowd can agree with the first without swallowing the second.' } },
      { id: 'deny', t: 'The council has done its best for this district.', go: 'hear.1d', fx: () => { G.crowd(-12); G.trust(-1); },
        why: { tone: 'bad', t: 'Everyone here can see the pumps. Denying a grievance people have lived with costs you their trust for everything that follows.' } },
      { id: 'label', t: 'Everyone see what he’s doing? Fear and a scapegoat. Oldest trick there is.', go: 'hear.1e',
        fx: () => { G.crowd(-8); G.trust(-1); G.note('attack', 'At the hearing you dismissed Hale’s speech as "fear and a scapegoat" instead of answering what he’d said, including the part that was true.'); },
        why: { tone: 'bad', t: 'You may even be describing the tactic accurately. But you answered with a label, and he had said something true.' } },
    ] },
  'hear.1p': { sp: 'hale', crowd: true, t: '...If they sail and the sickness stays, I’ll say so, right here. It won’t come to that.', next: 'hear.1b' },
  'hear.1d': { sp: 'fenn', crowd: true, t: 'Done its best? Look at our pumps!', next: 'hear.2' },
  'hear.1e': { sp: 'fenn', crowd: true, t: 'A trick? The pumps are still broken!', next: 'hear.2' },
  'hear.1r': { sp: 'hale', crowd: true, t: () => f('concededNeglect') ? 'Well. An Academy student who admits it. That’s new.' : '...', next: 'hear.2' },

  'hear.2': { sp: 'hale', crowd: true, t: 'Then hear the rest. The ship came. The sickness came. What more do you need?',
    ch: [
      { id: 'show', present: true },
      { id: 'ask', if: () => !has('firstcase'), t: 'Was anyone sick before the ship docked? Sabine, you’d know.', go: 'hear.2a',
        fx: () => { G.crowd(6); G.set('timingAnswered'); G.set('timingBy', 'firstcase'); G.clue('firstcase'); G.note('test', 'You asked Sabine, in front of everyone, whether anyone was sick before the ship came. Someone was.');
          G.note('posthoc', 'Hale’s reasoning: the ship came, then the sickness came, so the ship caused it. The first case came four days before the ship.'); },
        why: { tone: 'ok', t: 'You asked the question that could break his claim, in public, without knowing the answer. It worked. Knowing beforehand would have let you plan.' } },
      { id: 'vague', t: 'Timing doesn’t prove anything.', go: 'hear.3', fx: () => G.crowd(1),
        why: { tone: 'ok', t: 'Timing alone is weak evidence, but not no evidence. To move people, show what doesn’t fit his story.' } },
    ] },
  'hear.2d': { sp: 'you', crowd: true, t: 'The first case came four days before the ship docked. Sabine recorded it.', next: 'hear.2s' },
  'hear.2v': { sp: 'you', crowd: true, t: 'The Vessari crew isn’t sick, except one sailor, and he fell ill after drinking from the Harbor Pump on his first day ashore.', next: 'hear.2c' },
  'hear.2l': { sp: 'you', crowd: true, t: 'The ship isn’t the only thing that came before the sickness. Five weeks ago the drain over the Harbor Pump’s cistern collapsed. It’s in the waterworks log. The ship came after that.', next: 'hear.2n' },
  'hear.2w': { sp: 'you', crowd: true, t: 'The Harbor water went cloudy after the big storm, five weeks ago. That was two weeks before the ship came. A child on Harbor Street noticed it before any of us did.', next: 'hear.2n' },
  'hear.2s': { sp: 'sabine', crowd: true, t: 'It’s true. Tobin’s boy. I wrote it down the day I saw him.', next: 'hear.2n' },
  'hear.2c': { sp: 'saya', crowd: true, t: 'It’s true. Come aboard and count us.', next: 'hear.2n' },
  'hear.2a': { sp: 'sabine', crowd: true, t: 'Yes. Tobin’s boy, four days before that ship came in.', next: 'hear.2n' },
  'hear.2n': { key: true, sp: 'hale', crowd: true, t: () => (toldFirstCase() ? 'One sick boy before the ship, and dozens after it.' : f('timingBy') === 'crew' ? 'One sailor and his bad luck, and dozens of our people sick since they came.' : f('timingBy') === 'log' ? 'A drain? Drains have leaked down here for years, and nobody got sick like this until they came.' : f('timingBy') === 'wren' ? 'Cloudy water? The word of a child, against dozens of our people sick since they came.' : 'That tells us where the sickness is now, not who brought it.') + ' The sickness spread once they came. You can\u2019t wave that away.',
    ch: [
      { id: 'posthoc', tag: 'Name it', t: () => 'That’s still "after this, therefore because of this." Post hoc. More cases after the ship doesn’t show the ship caused them. A sickness spreads after it starts, whatever started it.' + (toldFirstCase() ? ' And the first case came before the ship.' : f('timingBy') === 'crew' ? ' And the one Vessari who fell ill drank from our pump.' : f('timingBy') === 'log' ? ' And the drain over that cistern collapsed before they ever came.' : f('timingBy') === 'wren' ? ' And the water went cloudy before they ever came.' : ''), go: 'hear.3', fx: () => G.crowd(4),
        why: () => (f('timingBy') === 'other' ? { tone: 'ok', t: 'The right name for it. But nothing you showed him was about timing, so the label had to stand on its own. After evidence, it would have helped people remember.' }
          : { tone: 'good', t: 'The name landed because you’d already shown the gap. A label after the evidence helps people remember; a label instead of evidence just sounds clever.' }) },
      { id: 'adhom', tag: 'Name it', t: 'That’s an ad hominem.', go: 'hear.3', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Hale didn’t attack anyone personally just now; he pointed at the numbers. Misnaming a flaw costs you: people stop trusting your labels.' } },
      { id: 'straw', tag: 'Name it', t: 'That’s a straw man.', go: 'hear.3', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'A straw man misrepresents someone’s argument. Hale didn’t restate yours; he made his own point about the numbers. Misnaming a flaw costs you: people stop trusting your labels.' } },
      { id: 'move', t: 'Let the evidence stand. Move on.', go: 'hear.3' },
    ] },

  'hear.3': { sp: 'gorran', crowd: true, t: () => f('grantedCarrier') ? 'At the harbor you said they might carry it without being sick. So which is it?' : 'Maybe they carry it without getting sick themselves!',
    ch: [
      { id: 'show', present: true },
      { id: 'grant', t: 'It’s possible, and I can’t rule it out tonight.', go: () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4',
        fx: () => { G.crowd(2); G.trust(1); },
        why: () => has('water')
          ? { tone: 'ok', t: 'Honest, and granting the possibility was right. But you had Sabine’s ledger in hand: the sick share the Harbor water. You could have shown the square where the evidence points.' }
          : { tone: 'ok', t: 'Honest. You don’t have the evidence to settle this, and saying so keeps your word worth something.' } },
      { id: 'imposs', t: 'No. Sickness doesn’t work like that.', go: () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4', fx: () => { G.crowd(-6); G.trust(-1); },
        why: { tone: 'bad', t: 'Sometimes it does work like that: healthy carriers are real. Overstating your case hands your opponent an easy win.' } },
    ] },
  'hear.3w': { sp: 'you', crowd: true,
    t: () => 'It’s possible, and it could play some part. But what the sick share is the water: ' + RATES + '.' + (has('wren') || has('log') ? ' And the Harbor water went cloudy after the storm, two weeks before they docked.' : '') + (has('firstcase') ? ' Tobin’s boy was sick four days before they arrived.' : '') + ' That doesn’t rule out spread between people, but it points at the water.',
    next: () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4' },
  'hear.3f': { sp: 'you', crowd: true, t: 'Carriers would have to get here first. Tobin’s boy fell sick four days before the ship docked. Whatever started this, it seems it was already here.', next: () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4' },
  'hear.3j': { sp: 'you', crowd: true, t: 'It’s possible. But the only Vessari who fell sick is the one who drank from the Harbor Pump. One man doesn’t settle it, but it points at the water more than at the crew.', next: () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4' },
  'hear.3b': { sp: 'gorran', crowd: true, t: 'And at the harbor, you said yourself the timing was suspicious!',
    ch: [
      { id: 'revise', t: 'I did. I said it before I’d checked anything. What I’ve learned since changed my mind.', go: 'hear.4',
        fx: () => { G.crowd(-3); G.trust(2); G.note('revise', 'At the harbor you called the timing suspicious. At the hearing you said so openly, and explained what changed your mind.'); },
        why: { tone: 'good', t: 'Changing your mind in public costs something now. It’s also how people learn your word means something.' } },
      { id: 'deny', t: 'I never said that.', go: 'hear.3d', fx: () => { G.crowd(-8); G.trust(-2); },
        why: { tone: 'bad', t: 'People heard you say it. Denying it turns an honest early guess into a lie.' } },
    ] },
  'hear.3d': { sp: 'saya', crowd: true, t: 'You did say it. I was standing right there.', next: 'hear.4' },

  'hear.4': { sp: 'amberly', crowd: true, t: 'With respect: the council inspected the Harbor Pump last year. It is perfectly safe. And closing a pump would cost the docks dearly, on the strength of a student’s guesses.',
    lantern: { words: ['inspected', 'safe'], note: '"Inspected" for what: the handle and housing, or the water? "Safe" could mean the pump won’t break, or that the water won’t make you sick.' },
    ch: [
      { id: 'clarify', lan: true, t: 'When you say "inspected," do you mean the pump’s mechanism, or its water?', go: 'hear.4c',
        fx: () => { G.crowd(6); G.trust(1); G.note('equivocation', 'Clerk Amberly said the pump was "inspected" and "safe." The inspection covered the housing and handle, not the water.'); },
        why: { tone: 'good', t: 'The lantern caught the slide: "inspected" and "safe" can each mean the mechanism or the water. If her evidence is about one and her conclusion about the other, the argument doesn’t connect.' } },
      { id: 'council', t: 'The council can’t be trusted.', go: 'hear.5', fx: () => G.crowd(3),
        why: { tone: 'ok', t: 'Plenty here agree, but it doesn’t answer her point. The real question is whether that water is safe to drink.' } },
      { id: 'on', t: 'Let’s talk about what to do.', go: 'hear.5' },
    ] },
  'hear.4c': { sp: 'amberly', crowd: true, t: '...The mechanism, I believe. The housing and the handle.',
    ch: [
      { id: 'test', toy: { label: 'Test Amberly’s argument', title: 'Amberly’s argument', who: 'You', map: { leaky: 'pointT', sealed: 'pointS' }, react: { leaky: 'hear.4tL', sealed: 'hear.4tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: 'Each meaning of "safe" gets its own badge. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'Her "safe" meant the handle in one line and the water in the next. Change the meaning mid-argument and it leaks.',
          vessels: [{ premises: ['The council inspected the pump.', 'An inspected pump is “safe” (sound handle).'], conclusion: 'So its water is “safe” (clean).', terms: ['inspected', 'sound', 'clean'], badges: { inspected: 'inspected', sound: '“safe”: handle sound', clean: '“safe”: water clean' },
            f: { p: [{ is: ['Pump', 'inspected'] }, { all: ['inspected', 'sound'] }], c: { is: ['Pump', 'clean'] } },
            tray: [
              { id: 'good', t: 'Sound handle, clean water', people: { Pump: ['inspected', 'sound', 'clean'] }, why: 'Holds: the pump was inspected, its handle is sound and its water is clean. Every premise and the conclusion are true here.' },
              { id: 'foul', t: 'Sound handle, foul water', people: { Pump: ['inspected', 'sound'] }, why: 'Leaks: inspected, handle sound, so both premises are true. But the water is foul, so the conclusion is false. A sound handle says nothing about the water. Invalid.' },
              { id: 'never', t: 'Never inspected', people: { Pump: ['sound', 'clean'] }, why: 'Won’t pour: premise 1 is false here. Nobody inspected this pump, so it can’t test her argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'point', t: 'Then the inspection never checked the water itself.', go: 'hear.5', fx: () => G.crowd(3) },
      { id: 'pointT', if: () => false, t: 'A sound handle doesn’t make the water safe. The inspection never checked the water.', go: 'hear.5', fx: () => G.crowd(3),
        why: { tone: 'good', t: 'You found the leak: "safe" slid from the handle to the water between her premise and her conclusion.' } },
      { id: 'pointS', if: () => false, t: 'Then the inspection never checked the water itself.', go: 'hear.5', fx: () => G.crowd(3),
        why: { tone: 'ok', t: 'You called it sealed before finding the leak. "Safe" changed meaning between her premise and her conclusion.' } },
    ] },
  'hear.4l': { sp: 'you', crowd: true, t: 'The waterworks log agrees: "pump housing and handle, sound." The inspection never looked at the water. And the drain above that pump’s cistern collapsed five weeks ago.', next: 'hear.4r' },
  'hear.4s': { sp: 'you', crowd: true, t: 'I’ve been inside the old waterworks. The wall under the broken drain is wet and streaked dark, and the cistern feeding the Harbor Pump smells like a gutter. The handle may be sound. The water isn’t.', next: 'hear.4r' },
  'hear.4tL': { sp: 'amberly', crowd: true, t: '...A sound handle. Yes. The inspection said nothing about the water.', next: 'hear.5' },
  'hear.4tS': { sp: 'narr', crowd: true, t: 'Someone near the pump calls out: "So is the water safe or isn’t it?" Amberly doesn’t answer.', next: 'hear.5' },
  'hear.4r': { sp: 'amberly', crowd: true, t: '...I will note that in my report.', next: 'hear.5' },

  'hear.5': { key: true, sp: 'narr', crowd: true, t: 'The square goes quiet. Everyone is waiting to hear what you would actually do.',
    ch: [
      /* strong evidence */
      { id: 'act', tag: 'Propose', if: () => ev() === 'strong', t: 'The evidence points clearly at the Harbor Pump: most of the sick drink from it, people nearby who drink other water stay well, and its cistern sits under a broken drain. Close it tonight, send Harbor households to the Rope Street Well, and keep it closed until its water is checked. Then watch the counts, to see if we’re right.', go: 'hear.6',
        fx: () => { G.crowd(12); G.trust(1); G.set('proposal', 'act'); G.note('proportion', 'With several kinds of evidence agreeing, you proposed closing the Harbor Pump, a cheap and reversible step, and watching the counts to check yourself.'); },
        why: { tone: 'good', t: 'Several independent kinds of evidence agree, the action is cheap and reversible, and you built in a way to find out if you’re wrong.' } },
      { id: 'hedgeS', tag: 'Propose', if: () => ev() === 'strong', t: 'We can’t be certain. Boil drinking water and keep investigating before we close anything.', go: 'hear.6',
        fx: () => { G.crowd(4); G.set('proposal', 'cautious'); G.note('proportion', 'You had strong, agreeing evidence against the Harbor Pump, but proposed only boiling water. Caution has costs too.'); },
        why: { tone: 'ok', t: 'Honest caution, and boiling helps. But your evidence was strong and agreed, and the safe step was cheap: other wells are a short walk away. Boiling protects only those who do it, every time.' } },
      { id: 'proved', tag: 'Propose', if: () => ev() === 'strong', t: 'I’ve proved the Harbor Pump is the cause. Close it.', go: 'hear.6',
        fx: () => { G.crowd(8); G.trust(-2); G.set('proposal', 'overclaim'); G.note('proportion', 'You had strong evidence and the right action, but claimed proof. Strong evidence isn’t proof.'); },
        why: { tone: 'bad', t: 'The action is right; the claim isn’t. Strong evidence isn’t proof, and if anything complicates the story later, "I proved it" will be quoted back at you.' } },
      /* some evidence */
      { id: 'precaution', tag: 'Propose', if: () => ev() === 'some', t: 'The evidence leans toward the Harbor Pump, but it isn’t settled. Closing it costs little, since Rope Street is a short walk, so close it as a precaution and keep investigating.', go: 'hear.6',
        fx: () => { G.crowd(12); G.trust(1); G.set('proposal', 'precaution'); G.note('proportion', 'Your evidence leaned toward the Harbor Pump without settling it. You said exactly that, and proposed a cheap precaution while you kept looking.'); },
        why: { tone: 'good', t: 'Your confidence matches your evidence, and your action matches the stakes: a cheap, reversible step while you learn more.' } },
      { id: 'hedgeM', tag: 'Propose', if: () => ev() === 'some', t: 'We don’t know the cause yet. Boil drinking water and keep investigating.', go: 'hear.6',
        fx: () => { G.crowd(6); G.set('proposal', 'cautious'); G.note('proportion', 'Your evidence leaned toward the Harbor Pump. You proposed boiling water while investigating, a defensible but slower choice.'); },
        why: { tone: 'ok', t: 'Defensible: boiling kills germs, a common cause of sickness like this, wherever they come from. But your evidence did point somewhere, and closing that pump would have cost little.' } },
      { id: 'definite', tag: 'Propose', if: () => ev() === 'some', t: 'The Harbor Pump is definitely the cause. Close it.', go: 'hear.6',
        fx: () => { G.crowd(6); G.trust(-2); G.set('proposal', 'overclaim'); G.note('proportion', 'Your evidence leaned toward the Harbor Pump, but you called it definite.'); },
        why: { tone: 'bad', t: 'Your evidence leans that way; it doesn’t settle it. Saying "definitely" spends trust you may need later.' } },
      /* thin evidence */
      { id: 'unknown', tag: 'Propose', if: () => ev() === 'thin', t: 'We don’t know the cause yet, and nothing I’ve seen supports blaming the Vessari. Until we know: boil drinking water, care for the sick, and let’s find out together.', go: 'hear.6',
        fx: () => { G.crowd(10); G.trust(1); G.set('proposal', 'cautious'); G.note('proportion', 'With little evidence either way, you said "we don’t know yet" and proposed precautions that make sense while you look: boiling against germs, and care for the sick.'); },
        why: { tone: 'good', t: 'With this little evidence, "we don’t know yet" is honest, and you paired it with precautions: boiling kills germs, and caring for the sick helps whatever the cause.' } },
      { id: 'allpumps', tag: 'Propose', if: () => ev() === 'thin', t: 'Close every pump in Lowmarket until we know.', go: 'hear.6',
        fx: () => { G.crowd(-4); G.set('proposal', 'overreach'); G.note('proportion', 'With little evidence, you proposed closing every pump in Lowmarket. The response was bigger than anything your evidence pointed to.'); },
        why: { tone: 'bad', t: 'It sounds decisive, but nothing points at every pump, and it would send the whole district to queue at a single well. A response should fit what you know.' } },
      { id: 'guess', tag: 'Propose', if: () => ev() === 'thin', t: 'It’s the Harbor Pump. Close it.', go: 'hear.6',
        fx: () => { G.crowd(4); G.trust(-2); G.set('proposal', 'overclaim'); G.note('proportion', 'You named the Harbor Pump as the cause without having found evidence for it.'); },
        why: { tone: 'bad', t: 'You may even be right, but you’ve found little that points at that pump, so it’s a guess said like a fact.' } },
      /* always */
      { id: 'wait', tag: 'Propose', t: 'Without proof, we shouldn’t change anything.', go: 'hear.6',
        fx: () => { G.crowd(-8); G.trust(-1); G.set('proposal', 'wait'); G.note('proportion', 'You proposed changing nothing until there was proof, while people kept drinking the water.'); },
        why: { tone: 'bad', t: 'Waiting for proof isn’t neutral. People keep drinking that water while you wait, and there were cheap, safe steps available.' } },
    ] },

  'hear.6': { sp: 'hale', crowd: true, t: 'Fine words. But who will make the council do any of it? They never have.',
    ch: [
      { id: 'board', t: 'You’re right that promises aren’t enough. Post the case counts here at the fountain every day, so anyone can check whether this is working, including whether I’m wrong.', go: 'hear.vote',
        fx: () => { G.crowd(10); G.trust(2); G.set('promisedBoard'); },
        why: { tone: 'good', t: 'His question was a good one. You answered it with something people can check for themselves, including checking you.' } },
      { id: 'power', t: 'You just want power for yourself.', go: 'hear.vote',
        fx: () => { G.crowd(-6); G.trust(-1); G.note('attack', 'Hale asked who would make the council act. You said he just wanted power, which may be true, but left his question unanswered.'); },
        why: { tone: 'bad', t: 'Maybe he does. But his question (who will make the council act?) is a good one, and you didn’t answer it.' } },
      { id: 'academy', t: 'Trust me. I’m from the Academy.', go: 'hear.vote',
        fx: () => { G.crowd(-8); G.trust(-2); G.note('authority', 'Asked who would make the council act, you answered, "Trust me, I’m from the Academy." In Lowmarket, that title was part of the complaint.'); },
        why: { tone: 'bad', t: 'A title isn’t evidence, and it doesn’t answer his question. Down here, "the Academy" is part of the complaint.' } },
    ] },

  'hear.vote': { sp: 'narr', crowd: true, t: () => G.voteText(), next: 'hear.after' },
  'hear.after': { sp: 'narr', t: () => G.afterVoteText(), next: 'rebuild' },

  /* ===== The rebuilding decision: three real trade-offs, no favorite ===== */
  'rebuild': { ckpt: true, sp: 'narr', t: () => (G.f('votePassed') ? 'Shamed in public, the council releases a small fund for Lowmarket.' : 'The hearing is over, but Lowmarket still needs help. Sabine has scraped together a little money.') + ' It will cover one of these, not all three.' + (G.f('promisedBoard') ? ' At the hearing you promised the case counts would be posted every day. Whatever you fund, people will hold you to that.' : '') + ' Volunteers ask you where to start.',
    ch: [
      { id: 'repair', tag: 'Rebuild', t: 'Repair the broken drain and clean out the cistern.', go: 'rebuild.r', fx: () => G.set('rebuild', 'repair'),
        why: { tone: 'trade', t: 'Fixing the drain stops runoff from reaching the cistern that feeds the Harbor Pump, and puts out-of-work dockhands to work. It spends the whole fund: no proper public record of cases, and nothing for the Academy’s old promise.' } },
      { id: 'board', tag: 'Rebuild', t: 'Set up a public Case Board at the fountain, kept by Sabine. Every case posted daily, open to anyone.', go: 'rebuild.b', fx: () => G.set('rebuild', 'board'),
        why: { tone: 'trade', t: 'A public count lets anyone check whether things are improving, and whether you were wrong. It leaves the drain broken for now.' } },
      { id: 'academy', tag: 'Rebuild', t: 'Open the Academy’s lecture room at the foot of the hill, free to anyone in Lowmarket.', go: 'rebuild.a', fx: () => G.set('rebuild', 'academy'),
        why: { tone: 'trade', t: 'It answers Lowmarket’s oldest complaint, that the Academy never came down the hill, and gives people a place to reason things through themselves. It leaves the drain broken, and to some it looks like the council’s old priorities.' } },
    ] },
  'rebuild.r': { sp: 'narr', t: 'Gorran turns up with a crew of out-of-work dockhands before you’ve finished asking. By the next morning they’re up on the waterworks roof.', next: 'epi' },
  'rebuild.b': { sp: 'narr', t: 'A slate board goes up beside the fountain. Sabine chalks the first columns herself: street, pump, new cases. Then she copies in every day from her ledger, back to Tobin\u2019s boy.', next: 'epi' },
  'rebuild.a': { sp: 'narr', t: 'The lecture room at the foot of the hill is swept out and its door propped open. A hand-lettered sign: FREE. ALL WELCOME. QUESTIONS ESPECIALLY.', next: 'epi' },

  /* ===== Epilogue ===== */
  'epi': { ckpt: true, sp: 'narr', t: 'One week later.', next: 'epi.rb' },
  'epi.rb': { sp: 'narr', t: () => G.rebuildOutcome(), next: () => G.epilogueNode() },

  'epi.closed': { sp: 'hale', t: () => (f('proposal') === 'overclaim' ? 'You told this square you were sure. ' : '') + 'Cases were already falling before your rope went up on that pump. Your pump story was wrong all along!', next: 'epi.closedB' },
  'epi.closedB': { sp: () => f('rebuild') === 'academy' && f('fennCorrected') ? 'fenn' : 'sabine',
    t: () => resolveV({
      board: 'He’s right about the first part. I copied my ledger onto the board, so anyone can check: new cases were already dropping in the days before the rope went up. They’ve dropped most on the Harbor streets since. But it’s one week of chalk.',
      repair: 'He’s right about the first part. My ledger shows cases falling before the rope went up, and fewer still since. Nobody’s been drinking from that pump, so the new drain can’t take the credit. How much the rope can, one week won’t tell us.',
      academy: () => (f('fennCorrected') ? 'We did this one at question night. ' : 'He’s right about the first part. ') + 'Sabine’s ledger shows cases falling before the rope went up. But falling first tells you they were falling. It doesn’t tell you why.',
    }[f('rebuild')] || 'He’s right that the counts were falling before the closing. My ledger shows it.'), next: 'epi.closedC' },
  'epi.closedC': { sp: 'narr', key: true, t: 'Half the square turns to look at you.',
    ch: [
      { id: 'limit', t: () => 'He’s right that the decline started first, so I can’t claim the closing ended it. ' +
          (ev() === 'thin'
            ? 'And honestly, I closed that pump on a guess. A falling count can’t make that guess right, or wrong. Sabine’s ledger might, if we ask who’s sick and which water they drink. '
            : 'But the case against the Harbor Pump never rested on the decline. It rested on ' + listJoin(caseBasis()) + '. ' +
              (f('proposal') === 'overclaim' ? 'I was wrong to call it certain, though. The evidence pointed there; it never proved it. ' : '')) +
          ({ board: 'The board will tell us more each week. If it starts pointing somewhere else, I’ll say so.',
             repair: 'The pump stays closed until its water is checked. If cases come back anyway, we’ll know we missed something.',
             academy: 'Anyone at question night can check that reasoning, and if the counts start pointing somewhere else, I want to hear it.' }[f('rebuild')] || ''), go: 'epi.oren',
        fx: () => { G.set('epiHonest'); G.note('concede', ev() === 'thin' ? 'A week later, Hale pointed out that cases were falling before the pump closed. You granted it, and admitted you had closed the pump on a guess.' : 'A week later, Hale pointed out that cases were falling before the pump closed. You granted it, and showed that your case had never rested on that decline.'); },
        why: { tone: 'good', t: 'You granted what’s true and claimed no more. The decline’s timing can’t settle the cause either way, so you pointed back to what can, and said what would change your mind.' } },
      { id: 'ended', t: 'No, closing the pump is what ended it.', go: 'epi.oren',
        fx: () => G.note('posthoc', 'A week later, you claimed that closing the pump ended the sickness because cases fell afterward, even though they had started falling before. That’s the same mistake as Hale’s, pointed the other way.'),
        why: { tone: 'bad', t: 'That’s Hale’s mistake pointed the other way: after the rope, therefore because of the rope. Outbreaks often fade on their own.' } },
      { id: 'cave', t: 'Then maybe it wasn’t the pump after all.', go: 'epi.oren',
        why: { tone: 'bad', t: 'Over-correcting. A decline that started early can’t clear the pump, any more than a decline afterward could convict it. That question goes back to who got sick and what they drank.' } },
    ] },
  'epi.cautious': { sp: 'sabine', t: () => 'Cases are slowing in the houses that boil their water. But the Harbor households are still the worst, by far.' +
      ({ board: ' The board shows it to anyone who looks.', repair: ' The drain’s been fixed since midweek, and Harbor streets are a little better. Too early to say why.', academy: ' People at the lecture room spotted it in my ledger before I did.' }[f('rebuild')] || ''),
    ch: [
      { id: 'next', t: 'Then the Harbor Pump is our best lead. Let’s close it until its water tests clean.', go: 'epi.oren', fx: () => { G.set('epiHonest'); G.set('pumpWeek', 'harborClosed'); },
        why: { tone: 'good', t: 'New evidence came in, and you let it sharpen your next step.' } },
      { id: 'still', t: 'We still can’t be sure of anything.', go: 'epi.oren',
        why: { tone: 'ok', t: 'True, but not useful. You don’t need certainty to follow the strongest lead you have.' } },
    ] },
  'epi.wait': { sp: 'sabine', t: () => (f('rebuild') === 'repair' ? 'The Harbor Pump stayed open, though the drain was fixed by midweek. Eleven new households this week, fewer than the week before, but nearly all on Harbor water, most of them sick before the fix.' : 'Nothing changed at the pump. Eleven new households this week, fewer than the week before, but nearly all on Harbor water.') +
      ({ board: ' The board shows it, street by street.', academy: ' Wren’s mother has stopped letting anyone in her house drink it.' }[f('rebuild')] || ''),
    ch: [
      { id: 'own', t: 'I was wrong to wait. Close the Harbor Pump until its water tests clean, and boil everything else.', go: 'epi.oren', fx: () => { G.set('epiHonest'); G.set('pumpWeek', 'harborClosed'); },
        why: { tone: 'good', t: 'You owned the mistake and acted on what the evidence now shows.' } },
      { id: 'blame', t: 'The council should have acted.', go: 'epi.oren',
        why: { tone: 'bad', t: 'Maybe. But you were asked what to do, and you said "nothing." Blame doesn’t revise that.' } },
    ] },
  'epi.overreach': { sp: 'sabine', t: 'Closing every pump sent people sneaking back to the Harbor Pump at night, because it was nearest. The Harbor households are still the worst, by far.',
    ch: [
      { id: 'own', t: 'I closed too much. Reopen the other pumps, close only the Harbor Pump, and put someone beside it.', go: 'epi.oren', fx: () => { G.set('epiHonest'); G.set('pumpWeek', 'harborClosed'); },
        why: { tone: 'good', t: 'You let the new evidence narrow the response to what it actually points at.' } },
      { id: 'harder', t: 'Then guard every pump.', go: 'epi.oren', fx: () => G.set('pumpWeek', 'allGuarded'),
        why: { tone: 'bad', t: 'Doubling down on a response the evidence never supported. The new numbers point at one pump, not all of them.' } },
    ] },
  'epi.failed': { sp: 'sabine', t: () => 'The Vessari ship sailed a week ago. The sickness didn’t sail with it. Eleven new households this week, fewer than the week before, but nearly all on Harbor water.' + ({ repair: ' Most fell sick before Gorran’s crew fixed the drain.', board: ' The board shows it, street by street.', academy: ' People at the lecture room worked that out from my ledger.' }[f('rebuild')] || ''), next: () => f('halePromised') ? 'epi.failedH' : 'epi.failed2' },
  'epi.failedH': { sp: 'hale', t: 'I said I’d stand here and say it if they sailed and the sickness stayed. ...It stayed. I said it would leave with them, and it didn’t. I’m not wrong about the council.', next: 'epi.failed2' },
  'epi.failed2': { sp: 'oren', t: 'Expelling them didn’t stop it. And we couldn’t make anyone see that coming.',
    ch: [
      { id: 'own', t: 'Expelling them didn’t stop it, and Sabine’s new count points at the Harbor water. Boil the water, and let’s ask again to close the pump. I didn’t make the case well enough the first time.', go: 'epi.oren', fx: () => G.set('epiHonest'),
        why: { tone: 'good', t: 'You said what the week showed: the sickness didn’t leave with the Vessari. That doesn’t prove what did cause it, so you went back to the evidence and owned your part without pretending you’d won.' } },
      { id: 'blame', t: 'They wouldn’t listen to reason.', go: 'epi.oren',
        why: { tone: 'bad', t: 'Some of them wouldn’t. But the hearing was also lost on choices you made. Blaming the audience teaches you nothing for the next one.' } },
    ] },
  'epi.oren': { sp: 'oren', t: () => G.orenClosing(), next: 'epi.end' },
  'epi.end': { sp: 'narr', t: () => G.teaser(), fx: () => G.finish(), end: true },
};

/* ===== Townsfolk ===== */
NODES['porter.idle'] = { sp: 'narr', t: 'A porter leans on his cart. "Whole quay\u2019s on edge. Somebody threw a stone at the Vessari ship this morning."', end: true };
NODES['mother.idle'] = { sp: 'narr', t: 'A woman with a basket of wet linen: "My boy\u2019s sick, and the council sends a clerk with a notebook. A notebook!"', end: true };
NODES['arno.idle'] = { sp: 'narr', t: () => 'Old Arno taps his cane. "Sixty years I\u2019ve drunk Rope Street water. Never a sniffle." He looks very pleased with this.' + (G.has('water') ? ' (One man\u2019s luck is a story, not a ledger. But it fits what Sabine found.)' : ''), end: true };

/* Idle lines for people once their main conversation is done */
const IDLE = {
  oren: 'oren.hint', fenn: 'fenn.idle', ludo: 'ludo.idle', tobin: 'tobin.idle', hollis: 'hollis.idle',
  dell: 'dell.idle', saya: 'saya.idle', gorran: 'gorran.idle', wren: 'wren.idle',
};

/* ---------- Puzzles ---------- */
const VALVE_PUZZLE = {
  rules: [
    'If North is open, East must be shut.',
    'West may be open only if North is open.',
    'At least two valves must be open.',
  ],
  // returns null if solved, otherwise an explanation of the first broken rule
  check(v) {
    const n = v.N, e = v.E, w = v.W;
    const count = (n ? 1 : 0) + (e ? 1 : 0) + (w ? 1 : 0);
    if (n && e) return { rule: 1, t: 'Rule 1 is broken: North is open, so East must be shut.' };
    if (w && !n) return { rule: 2, t: 'Rule 2 is broken: West is open but North isn’t. "West only if North" means West can never be open without North.' };
    if (count < 2) return { rule: 3, t: 'Rule 3 is broken: fewer than two valves are open.' };
    return null;
  },
  hint: 'Eudora’s notebook: "‘Only if’ points one way. Mind the arrow." West open means North open. Then rule 1 decides East.',
};

const SYLLOGISM_PUZZLE = {
  premises: [
    'All who held an Archive key were masters of the Academy.',
    'Some who were in the Archive the night of the fire held an Archive key.',
  ],
  ask: 'Which conclusion must be true if both of these are true?',
  options: [
    { id: 'a', t: 'Some who were in the Archive that night were masters.', ok: true,
      why: 'Correct. The people in the Archive who held keys were masters, and some of them did hold keys.' },
    { id: 'b', t: 'All who were in the Archive that night were masters.',
      why: 'Too strong. The premises say some people there held keys, not all of them. Anyone there without a key may or may not have been a master; nothing tells us.' },
    { id: 'c', t: 'Every master was in the Archive that night.',
      why: 'This reverses the direction. "All keyholders were masters" says nothing about where the other masters were.' },
    { id: 'd', t: 'Some who were in the Archive that night were not masters.',
      why: 'It might be true, but it doesn’t follow. Nothing in the premises rules out that everyone there was a master.' },
  ],
};

const HISTORY_NOTE = 'Lowmarket, its people and Sabine’s ledger are invented. The numbers in this mission are not John Snow’s data; they echo the shape of his reasoning. In 1854, during a cholera outbreak around Broad Street in Soho, London, the physician John Snow took the official list of deaths, went to the addresses, and asked which water each household drank. Most of the deaths he could trace were of people who lived near the Broad Street pump or had drunk its water. More than seventy men worked at a brewery on Broad Street. They were given malt liquor, the brewery had its own well, and the owner was certain they never drew water from the street pump; none had cholera in a severe form. On the evening of 7 September Snow put his evidence to the parish Board of Guardians, and the pump’s handle was removed the next day. Snow himself wrote that attacks had already fallen so far by then that the removal alone couldn’t settle the question; his case rested on who fell sick and who didn’t. In south London he compared deaths per 10,000 houses supplied by two water companies: rates, not raw totals, so a bigger company couldn’t look worse just by being bigger. Later the Reverend Henry Whitehead, who had doubted Snow, traced a probable first case: a baby at 40 Broad Street, whose soiled cloths had been rinsed into a leaking cesspool a few feet from the well. Most physicians of the time believed cholera spread through foul air, a theory called miasma.';

/* Sources: shown in the optional Sources and notes panel (About, end screen). Status says how each was checked for this build. */
const SOURCES = [
  { t: 'John Snow, On the Mode of Communication of Cholera, 2nd edition (London: John Churchill, 1855).', use: 'The brewery account, the handle’s removal, the decline before removal, the water-company comparison by houses.', status: 'Wording checked through transcriptions quoted from the UCLA and Michigan State Snow archives; the archive pages themselves were not reachable from the build environment.' },
  { t: 'UCLA Fielding School of Public Health, John Snow site: “Investigation of Broad Street Pump Outbreak.” epi-snow.ph.ucla.edu/Stream2_BSPoutbreak_d.html', use: 'Dates, the brewery, the Board of Guardians meeting.', status: 'Checked through search transcriptions only.' },
  { t: 'Cholera Inquiry Committee, Report on the Cholera Outbreak in the Parish of St. James, Westminster, during the Autumn of 1854 (London, 1855).', use: 'Henry Whitehead’s probable first case at 40 Broad Street and the leaking cesspool.', status: 'Checked through secondary summaries only; whether the baby had cholera can’t be confirmed.' },
  { t: 'OpenStax, Introduction to Philosophy (Rice University, 2022), section 5.5, “Informal Fallacies.” CC BY 4.0.', use: 'False dichotomy, strawman, red herring, ad hominem, hasty generalization, biased sample, false cause.', status: 'Read directly. The game departs from it on purpose in one place: it treats appeals to emotion as relevant when the question is what matters or how urgent something is, not what caused it.' },
  { t: 'Douglas Walton, Appeal to Expert Opinion: Arguments from Authority (Penn State Press, 1997).', use: 'When an appeal to an expert is reasonable: real expertise, in the right field, what exactly they said, whether they are reliable, whether other experts agree, and what their view rests on.', status: 'Framework confirmed through secondary summaries; the questions are paraphrased.' },
  { t: 'OpenStax, Introduction to Philosophy (Rice University, 2022), sections 5.2 “Logical Statements” and 5.4 “Types of Inferences.” CC BY 4.0.', use: 'Necessary and sufficient conditions, “only if,” valid forms, affirming the consequent and denying the antecedent (Missions 3, 4 and 8).', status: 'Read directly.' },
  { t: 'Internet Encyclopedia of Philosophy, “Square of Opposition.” iep.utm.edu/sqr-opp', use: 'Existential import: in the modern reading “All A are B” doesn’t say that any A exists, so “Some A are B” doesn’t follow from it (Mission 3’s doors, Ines Vale’s question).', status: 'Checked through search summaries only; the page itself couldn’t be reached from the build environment.' },
  { t: 'David M. Lane, “Base Rates,” Online Statistics Education (onlinestatbook.com/2/probability/base_rates.html).', use: 'Compare an observed share with the share you’d expect anyway (Mission 5’s thirty of forty sour loaves, when three loaves in four are Vessari grain).', status: 'Checked through search summaries only. The game uses only that comparison, not the page’s Bayes calculation.' },
  { t: 'U.S. National Archives, “Analyze a Written Document” worksheet, intermediate level (archives.gov/education/lessons/worksheets).', use: 'Ask of any record who wrote it, who it was for, and when and where it was made (the Steward’s log in Mission 6; the Treasury files in Mission 4).', status: 'Checked through search summaries only.' },
];

/* ---------- Show your evidence: which clues answer which claim ----------
   ok: clues that answer it (go, fx, why). near: why a tempting clue misses. Anything else gets the generic miss. */
const sinceShip = () => f('endorsedMerchant') ? 'hear.3b' : 'hear.4';
const RATES = 'about one Harbor Pump household in five is sick, one in thirty on the Fountain Pump, and none on Rope Street';
/* Show your evidence. Every clue is classed at every moment it can be shown:
   strong  = answers the specific claim (go: a scripted node), big gain.
   partial = relevant but insufficient: accepted, your line (say) then the other side's pushback (reply), modest gain, why tone 'ok'.
   miss    = doesn't bear on this claim: in-world retort, logged reason. Crowd effect is set per case: applause is not a truth signal.
   The crowd reacts to what persuades, not to what is true; several entries make that visible on purpose. */
const PRESENT = {
  'harbor.1': {
    claim: 'Gorran: the ship docked, then people fell sick, so the ship brought it.',
    retort: { sp: 'gorran', t: 'And what’s that got to do with my daughter?' },
    then: 'harbor.2',
    ok: {
      firstcase: { tier: 'strong', go: 'harbor.1p',
        fx: () => { G.crowd(10); G.trust(1); G.set('usedTiming'); G.note('test', 'Gorran said the sickness came after the ship. Sabine’s ledger showed it came before.');
          G.note('posthoc', 'Gorran’s reasoning: the ship docked, then people got sick, so the ship caused it. The first case came four days before the ship.'); },
        why: { tone: 'good', t: 'His argument depends on the sickness following the ship. It started before the ship, so the ship can’t be where it began.' } },
      log: { tier: 'partial', go: 'harbor.1l',
        fx: () => { G.crowd(9); G.note('posthoc', 'Gorran’s reasoning: the ship docked, then people got sick, so the ship caused it. But the drain over the Harbor Pump’s cistern collapsed before the ship came, too.'); },
        why: { tone: 'ok', t: 'Something else changed before the ship, which undercuts "it came after, so it caused it." It doesn’t show the sickness began first. And the cheer? Dockhands love hearing the council blamed. Applause isn’t proof.' } },
      wren: { tier: 'partial', go: 'harbor.1w', fx: () => G.crowd(3),
        why: { tone: 'ok', t: 'The right kind of answer: something changed before the ship. But one child’s memory carries less weight than a written record or a date in a ledger.' } },
      water: { tier: 'partial', fx: () => G.crowd(4),
        say: () => 'Nearly all the sick households draw from the Harbor Pump. Sabine went to every door: ' + RATES + '.',
        reply: { sp: 'gorran', t: 'So it’s the pump. And whose sailor was drinking at our pump? Theirs.' },
        why: { tone: 'ok', t: 'Strong evidence that the water matters, but it doesn’t clear the ship: a pump can be fouled by anyone. And Gorran’s claim was about timing, which this doesn’t touch.' } },
      seep: { tier: 'partial', fx: () => G.crowd(4),
        say: 'I’ve been inside the old waterworks. The drain over the Harbor Pump’s cistern is broken, and the water under it smells like a gutter.',
        reply: { sp: 'gorran', t: 'Then fix your drain. Doesn’t mean their ship didn’t bring the sickness.' },
        why: { tone: 'ok', t: 'It shows how the water could go bad with no ship involved. But it has no date on it, so it can’t answer his timing.' } },
      brewery: { tier: 'partial', fx: () => G.crowd(2),
        say: 'Hollis’s brewery workers drink their own well water, and two of them live right by the market. Not one of them is sick.',
        reply: { sp: 'gorran', t: 'Good for Hollis. My girl’s still sick.' },
        why: { tone: 'ok', t: 'Healthy people near the harbor who drink other water point at the water. But that says little about the ship, and nothing about his timing.' } },
      fishmarket: { tier: 'partial', fx: () => G.crowd(2),
        say: 'The fish-stall keepers stand in that stink from dawn to dusk and drink Rope Street water. None of them is sick.',
        reply: { sp: 'gorran', t: 'So the stink’s not it. Fine. That doesn’t clear the ship.' },
        why: { tone: 'ok', t: 'A good test of the bad-air idea, but Gorran is blaming the ship, and his argument is about timing. This doesn’t reach it.' } },
    },
    miss: {
      rumor: { t: 'The traced rumor shows nobody saw any poisoning. But Gorran didn’t say poison here. He said the sickness came after the ship. Answering a claim he didn’t make won’t move him.' },
      cluster: { t: 'Where the sick live fits his story as well as any other. It can’t answer him.' },
    },
    unreachable: ['crew'],
  },
  'harbor.3': {
    claim: 'Gorran: maybe the Vessari carry the sickness without getting sick themselves.',
    retort: { sp: 'gorran', t: 'That doesn’t prove a thing about carriers.' },
    then: 'harbor.4',
    ok: {
      water: { tier: 'strong', go: 'harbor.3p',
        fx: () => { G.crowd(8); G.trust(1); G.set('grantedCarrier'); G.note('test', 'Gorran suggested healthy carriers. You checked Sabine’s ledger: the sick sorted by which water they drank. That didn’t rule his idea out, but it pointed the search at the pump.'); },
        why: { tone: 'good', t: 'You took his possibility seriously and checked it against the ledger. The pattern doesn’t rule his idea out, but it points the investigation at the pump.' } },
      firstcase: { tier: 'strong', go: 'harbor.3f',
        fx: () => { G.crowd(6); G.trust(1); G.note('test', 'Gorran suggested the Vessari carry the sickness. You pointed out that the first case came before their ship docked.'); },
        why: { tone: 'good', t: 'Timing answers where it began: the first case came before the ship. It doesn’t rule out carriers spreading it later, and you didn’t claim it did.' } },
      crew: { tier: 'partial', go: 'harbor.3j', fx: () => { G.crowd(4); G.set('grantedCarrier'); },
        why: { tone: 'ok', t: 'Fair, and you didn’t overclaim. But carriers would look healthy too, so it all rests on Jory, and one man is a thin pattern. Sabine’s ledger makes the same point with thirty-one households.' } },
      log: { tier: 'partial', fx: () => G.crowd(3),
        say: 'The drain over the Harbor Pump’s cistern collapsed five weeks ago. The water is going bad from a broken drain. Nobody had to carry anything.',
        reply: { sp: 'gorran', t: 'Could be both. A bad drain and their sailors.' },
        why: { tone: 'ok', t: 'A way for the water to go bad makes carriers less needed, but doesn’t rule them out. Gorran is right that both could be true.' } },
      seep: { tier: 'partial', fx: () => G.crowd(3),
        say: 'I’ve seen the cistern that feeds the Harbor Pump. Drain water runs straight into it. Nobody had to carry anything.',
        reply: { sp: 'gorran', t: 'Could be both. A bad drain and their sailors.' },
        why: { tone: 'ok', t: 'A way for the water to go bad makes carriers less needed, but doesn’t rule them out. Gorran is right that both could be true.' } },
      wren: { tier: 'partial', fx: () => G.crowd(1),
        say: 'The Harbor water went cloudy after the storm, two weeks before your ship came.',
        reply: { sp: 'gorran', t: 'Cloudy isn’t sick.' },
        why: { tone: 'ok', t: 'He has a point: cloudy water isn’t the same as sickening water. It’s a hint about when the water changed, not an answer to carriers.' } },
      fishmarket: { tier: 'partial', fx: () => G.crowd(2),
        say: 'If carriers were spreading it around the harbor, the stall-keepers who work the market all day would be catching it. They drink Rope Street water, and they’re well.',
        reply: { sp: 'gorran', t: 'Maybe they never went near a sailor.' },
        why: { tone: 'ok', t: 'A fair test of person-to-person spread, but a weak one: nobody knows who met a sailor. The ledger’s water pattern is stronger.' } },
      brewery: { tier: 'partial', fx: () => G.crowd(2),
        say: 'If carriers were spreading it around the harbor, Hollis’s workers who live by the market would be catching it. They drink their own well water, and they’re well.',
        reply: { sp: 'gorran', t: 'Maybe they never went near a sailor.' },
        why: { tone: 'ok', t: 'A fair test of person-to-person spread, but a weak one: nobody knows who met a sailor. The ledger’s water pattern is stronger.' } },
    },
    miss: {
      rumor: { t: 'The traced rumor answered "poisoned." Gorran has moved on to carriers.' },
      cluster: { t: 'Where the sick live fits carriers from the harbor too. It can’t tell his idea from yours.' },
    },
  },
  'hear.2': {
    claim: 'Hale: the ship came, then the sickness came, so the ship brought it.',
    retort: { sp: 'hale', t: 'Is that meant to answer me? The ship came. The sickness came.' },
    then: 'hear.2n',
    ok: {
      firstcase: { tier: 'strong', go: 'hear.2d',
        fx: () => { G.crowd(12); G.trust(1); G.set('timingAnswered'); G.set('timingBy', 'firstcase'); G.note('test', 'Hale said the sickness came after the ship. Sabine’s ledger showed it came before.');
          G.note('posthoc', 'Hale’s reasoning: the ship came, then the sickness came, so the ship caused it. The first case came four days before the ship.'); },
        why: { tone: 'good', t: 'His argument depends on the sickness following the ship. It started before the ship, so the ship can’t be where it began.' } },
      crew: { tier: 'strong', go: 'hear.2v',
        fx: () => { G.set('timingBy', 'crew'); G.crowd(10); G.trust(1); G.set('timingAnswered'); G.note('test', 'If the ship were the source, you might expect sickness aboard. There wasn’t any, except the one man who drank from the Harbor Pump on his first day ashore.');
          G.note('posthoc', 'Hale’s reasoning: the ship came, then the sickness came, so the ship caused it. But the crew was healthy, except the one man who drank at the Harbor Pump.'); },
        why: { tone: 'good', t: 'If the ship had brought the sickness, you’d expect sick crew. There’s one, and he fell ill after drinking from our pump on his first day ashore.' } },
      log: { tier: 'partial', go: 'hear.2l',
        fx: () => { G.set('timingBy', 'log'); G.crowd(9); G.set('timingAnswered'); G.note('posthoc', 'Hale’s reasoning: the ship came, then the sickness came, so the ship caused it. But the drain over the Harbor Pump’s cistern collapsed before the ship came, too.'); },
        why: { tone: 'ok', t: 'Something else changed before the ship, so "it came first" can’t single out the ship. That doesn’t prove the drain did it. And the square cheered partly because it blames the council: applause isn’t proof.' } },
      wren: { tier: 'partial', go: 'hear.2w', fx: () => { G.set('timingBy', 'wren'); G.crowd(4); G.set('timingAnswered'); },
        why: { tone: 'ok', t: 'The right kind of answer: something changed before the ship. But one child’s memory carries less weight than a written record or a date in a ledger.' } },
      water: { tier: 'partial', fx: () => { G.set('timingBy', 'other'); G.crowd(5); },
        say: () => 'Look at who’s sick. Sabine went to every door: ' + RATES + '.',
        why: { tone: 'ok', t: 'Strong evidence that the water matters, but Hale’s argument is about timing, and this leaves it standing. A ship that docked by the Harbor Pump could still be blamed for fouling it.' } },
      seep: { tier: 'partial', fx: () => { G.set('timingBy', 'other'); G.crowd(4); },
        say: 'I’ve been inside the waterworks. The cistern that feeds the Harbor Pump sits under a broken drain, and it smells like a gutter.',
        why: { tone: 'ok', t: 'It offers another explanation, which matters. But it has no date on it, so it leaves his timing argument standing.' } },
      brewery: { tier: 'partial', fx: () => { G.set('timingBy', 'other'); G.crowd(2); },
        say: 'Hollis’s brewery workers live in the middle of this, drink their own well water, and not one is sick.',
        why: { tone: 'ok', t: 'It points at the water, but it doesn’t touch his timing.' } },
      fishmarket: { tier: 'partial', fx: () => { G.set('timingBy', 'other'); G.crowd(2); },
        say: 'The fish-stall keepers breathe the harbor stink all day and drink Rope Street water. Not one is sick.',
        why: { tone: 'ok', t: 'It points at the water, but it doesn’t touch his timing.' } },
    },
    miss: {
      rumor: { crowd: 3, t: 'The square enjoyed hearing the poison story fall apart, but Hale didn’t say poison. His argument is about timing, and it still stands. Applause isn’t an answer.' },
      cluster: { t: 'Where the sick live fits his story as well as any other. It can’t answer him.' },
    },
  },
  'hear.3': {
    claim: 'Gorran: maybe the Vessari carry it without getting sick themselves.',
    retort: { sp: 'gorran', t: 'That doesn’t answer carriers.' },
    then: sinceShip,
    ok: {
      water: { tier: 'strong', go: 'hear.3w',
        fx: () => { G.crowd(has('firstcase') || has('wren') || has('log') ? 12 : 10); G.trust(1); },
        why: { tone: 'good', t: 'You granted the possibility without pretending to rule it out, and showed where the evidence points: the sickness follows the water.' } },
      firstcase: { tier: 'strong', go: 'hear.3f', fx: () => { G.crowd(8); G.trust(1); },
        why: { tone: 'good', t: 'Timing answers where it began: the first case came before the ship. It doesn’t rule out carriers spreading it later, and you didn’t claim it did.' } },
      crew: { tier: 'partial', go: 'hear.3j', fx: () => G.crowd(5),
        why: { tone: 'ok', t: 'Fair, and you didn’t overclaim. But carriers would look healthy too, so it all rests on Jory, and one man is a thin pattern. Sabine’s ledger makes the same point with thirty-one households.' } },
      log: { tier: 'partial', fx: () => G.crowd(4),
        say: 'The drain over the Harbor Pump’s cistern collapsed five weeks ago. The water is going bad from a broken drain. Nobody had to carry anything.',
        reply: { sp: 'gorran', t: 'Could be both. A bad drain and their sailors.' },
        why: { tone: 'ok', t: 'A way for the water to go bad makes carriers less needed, but doesn’t rule them out. Gorran is right that both could be true.' } },
      seep: { tier: 'partial', fx: () => G.crowd(4),
        say: 'I’ve seen the cistern that feeds the Harbor Pump. Drain water runs straight into it. Nobody had to carry anything.',
        reply: { sp: 'gorran', t: 'Could be both. A bad drain and their sailors.' },
        why: { tone: 'ok', t: 'A way for the water to go bad makes carriers less needed, but doesn’t rule them out. Gorran is right that both could be true.' } },
      wren: { tier: 'partial', fx: () => G.crowd(1),
        say: 'The Harbor water went cloudy after the storm, two weeks before the ship came.',
        reply: { sp: 'gorran', t: 'Cloudy isn’t sick.' },
        why: { tone: 'ok', t: 'He has a point: cloudy water isn’t the same as sickening water. It’s a hint about when the water changed, not an answer to carriers.' } },
      fishmarket: { tier: 'partial', fx: () => G.crowd(2),
        say: 'If carriers were spreading it around the harbor, the stall-keepers who work the market all day would be catching it. They drink Rope Street water, and they’re well.',
        reply: { sp: 'gorran', t: 'Maybe they never went near a sailor.' },
        why: { tone: 'ok', t: 'A fair test of person-to-person spread, but a weak one: nobody knows who met a sailor. The ledger’s water pattern is stronger.' } },
      brewery: { tier: 'partial', fx: () => G.crowd(2),
        say: 'If carriers were spreading it around the harbor, Hollis’s workers who live by the market would be catching it. They drink their own well water, and they’re well.',
        reply: { sp: 'gorran', t: 'Maybe they never went near a sailor.' },
        why: { tone: 'ok', t: 'A fair test of person-to-person spread, but a weak one: nobody knows who met a sailor. The ledger’s water pattern is stronger.' } },
    },
    miss: {
      rumor: { t: 'The traced rumor answered "poisoned." Gorran is talking about carriers.' },
      cluster: { t: 'Where the sick live fits carriers from the harbor too. It can’t tell his idea from yours.' },
    },
  },
  'hear.4c': {
    claim: 'Clerk Amberly: the pump was inspected, so it is safe. The inspection covered the handle and housing.',
    retort: { sp: 'amberly', t: 'I fail to see what that has to do with the inspection.' },
    then: 'hear.4r',
    ok: {
      log: { tier: 'strong', go: 'hear.4l', fx: () => { G.crowd(6); G.trust(1); },
        why: { tone: 'good', t: 'The log shows exactly what was inspected, and what happened to the drain above the cistern since. Her "safe" rested on the handle; your evidence is about the water.' } },
      seep: { tier: 'strong', go: 'hear.4s', fx: () => { G.crowd(6); G.trust(1); },
        why: { tone: 'good', t: 'You answered "safe" with what you saw in the cistern itself. The inspection looked at the handle; you looked at the water.' } },
      water: { tier: 'strong', go: 'hear.4w', fx: () => { G.crowd(5); G.trust(1); },
        why: { tone: 'good', t: 'Her "safe" was about the handle. You answered with who actually gets sick, which is about the water.' } },
      wren: { tier: 'partial', go: 'hear.4k', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'Right target: you answered "safe" with something about the water itself. But it’s one child’s memory, and easy to wave away. The log or the cistern would carry more weight.' } },
      crew: { tier: 'partial', fx: () => G.crowd(3),
        say: 'One Vessari sailor drank from that pump on his first day ashore. He said it tasted like a drain, and he has been sick ever since.',
        why: { tone: 'ok', t: 'Evidence about the water itself, which is the right target. But it’s one man, and one man can fall sick for many reasons.' } },
      brewery: { tier: 'partial', fx: () => G.crowd(2),
        say: 'The people near the harbor who drink other water, Hollis’s brewery crew and the stall-keepers, are well. The ones on Harbor water are not.',
        why: { tone: 'ok', t: 'It suggests the water matters, which bears on "safe." Sabine’s full count, sorted by water, would say it far more strongly.' } },
      fishmarket: { tier: 'partial', fx: () => G.crowd(2),
        say: 'The people near the harbor who drink other water, the stall-keepers and Hollis’s brewery crew, are well. The ones on Harbor water are not.',
        why: { tone: 'ok', t: 'It suggests the water matters, which bears on "safe." Sabine’s full count, sorted by water, would say it far more strongly.' } },
    },
    miss: {
      firstcase: { t: 'When the sickness began says nothing about whether that water is safe to drink now.' },
      rumor: { t: 'Nobody here is claiming poison. The question is whether the inspection showed the water is safe.' },
      cluster: { t: 'Where the sick live doesn’t say which water is unsafe. Amberly’s point was about the inspection.' },
    },
  },
};
/* answers with a spoken line become two small scripted nodes: your line, then the pushback. Mission files call this again. */
function synthPresent() { for (const [nid, P] of Object.entries(PRESENT)) {
  for (const [cl, o] of Object.entries(P.ok)) {
    if (o.go || !o.say) continue;
    const base = 'p.' + nid + '.' + cl;
    const after = o.then || P.then;
    NODES[base] = { sp: 'you', crowd: true, t: o.say, next: o.reply ? base + '.r' : after };
    if (o.reply) NODES[base + '.r'] = { sp: o.reply.sp, crowd: true, t: o.reply.t, next: after };
    o.go = base;
  }
  for (const [cl, o] of Object.entries(P.ok)) {
    const a = o.alt; if (!a || a.go || !a.say) continue;
    const base = 'p.' + nid + '.' + cl + '.alt', after = a.then || P.then;
    NODES[base] = { sp: 'you', crowd: true, t: a.say, next: a.reply ? base + '.r' : after };
    if (a.reply) NODES[base + '.r'] = { sp: a.reply.sp, crowd: true, t: a.reply.t, next: after };
    a.go = base;
  }
} }
synthPresent();
NODES['hear.4k'] = { sp: 'you', crowd: true, t: 'A child on Harbor Street told me that water has been cloudy since the storm. The child’s mother won’t drink it.', next: 'hear.4r' };
NODES['hear.4w'] = { sp: 'you', crowd: true, t: () => 'Safe? Twenty-six of the thirty-one sick households draw from that pump: ' + RATES + '. Whatever the inspection found, the sickness follows that water.', next: 'hear.4r' };

/* ---------- Sabine's ledger: 31 sick households (street, water, days ago, Sabine's note) ---------- */
const LEDGER = {
  streets: ['Quay Row', 'Net Lane', 'Harbor Street', 'Tar Steps', 'Fountain Square', 'Hill Road', 'Rope Street'],
  harborStreets: ['Quay Row', 'Net Lane', 'Harbor Street', 'Tar Steps'],
  waters: { harbor: 'Harbor Pump', fountain: 'Fountain Pump', rope: 'Rope Street Well', unknown: 'Couldn’t ask' },
  /* Sabine's door count: every household she visited, sick or well, by the water it draws. The denominators for comparing rates. */
  doors: { harbor: 118, fountain: 96, rope: 66, unknown: 4 },
  doorsTotal: 284,
  limits: 'Sabine’s note: "284 households, every door in the harbor streets. These 31 are the sick ones I know of. Folk with a mild dose who never sent for me aren’t here, so there may be a few more."',
  shipDay: 21,
  rows: [
    ['Quay Row', 'harbor', 25, 'Tobin the net-mender’s son. The first one I saw.'],
    ['Quay Row', 'harbor', 20, 'Gorran’s daughter.'],
    ['Net Lane', 'harbor', 18, ''], ['Fountain Square', 'fountain', 18, 'Works the docks. Drinks at the Harbor Pump by day.'],
    ['Net Lane', 'harbor', 16, ''], ['Harbor Street', 'harbor', 16, ''],
    ['Harbor Street', 'harbor', 14, 'Fenn’s neighbor’s boy.'], ['Fountain Square', 'fountain', 14, 'Works the docks. Drinks at the Harbor Pump by day.'], ['Quay Row', 'harbor', 14, ''],
    ['Tar Steps', 'unknown', 12, 'Door shut. Couldn’t ask what they drink.'], ['Net Lane', 'harbor', 12, ''], ['Quay Row', 'harbor', 12, ''],
    ['Fountain Square', 'fountain', 10, 'Fountain water only, she says. Hasn’t been down to the harbor in weeks.'], ['Quay Row', 'harbor', 10, ''], ['Net Lane', 'harbor', 10, ''], ['Tar Steps', 'harbor', 10, ''],
    ['Harbor Street', 'harbor', 8, ''], ['Quay Row', 'harbor', 8, ''], ['Net Lane', 'harbor', 8, ''],
    ['Harbor Street', 'harbor', 6, 'Wren’s papa. His wife won’t drink the Harbor water. He does.'], ['Hill Road', 'unknown', 6, 'Gone to her sister’s. Couldn’t ask.'], ['Quay Row', 'harbor', 6, ''], ['Net Lane', 'harbor', 6, ''], ['Tar Steps', 'harbor', 6, ''],
    ['Quay Row', 'harbor', 4, ''], ['Harbor Street', 'harbor', 4, ''], ['Net Lane', 'harbor', 4, ''], ['Tar Steps', 'harbor', 4, ''],
    ['Quay Row', 'harbor', 2, ''], ['Net Lane', 'harbor', 2, ''], ['Harbor Street', 'harbor', 2, ''],
  ],
  questions: {
    street: { ask: 'Sorted by street. What does this tell you about the cause?',
      opts: [
        { id: 'ship', t: 'The ship. The sick are near the harbor, where it docked.',
          why: 'Near the harbor fits the ship. It also fits the harbor stink and the Harbor Pump, which are down there too. A pattern that fits every explanation can’t pick between them.' },
        { id: 'air', t: 'The bad air. The sick are near the fish market and the muck.',
          why: 'Near the harbor fits the bad air. It also fits the ship and the Harbor Pump, which are down there too. A pattern that fits every explanation can’t pick between them.' },
        { id: 'several', ok: true, t: 'Not much yet. Living near the harbor fits several explanations.',
          why: 'Right. The ship, the harbor stink and the Harbor Pump are all down there. To choose between them you need a pattern that fits some and not others.' },
      ] },
    water: { ask: 'Sorted by which water they draw, with Sabine’s door count beside each. What does it show?',
      opts: [
        { id: 'most', t: 'Most of the sick draw from the Harbor Pump. That proves the pump is to blame.',
          why: 'Two problems. A count alone can mislead: if most of Lowmarket drew from the Harbor Pump, most of the sick would too. Compare each group’s share that fell sick. And even a strong pattern points toward a cause; it doesn’t prove one.' },
        { id: 'rates', ok: true, t: 'Harbor Pump households fall sick far more often: about one in five, against one in thirty on the Fountain, and none of the 66 on Rope Street.',
          why: 'That’s the comparison that counts: the share of each group that fell sick, not just how many. Only 118 of 284 households draw from the Harbor Pump, yet 26 of the 31 sick do. A few mild cases may be missing from the ledger, but it would take a great many missing Rope Street cases to close a gap that wide. The pattern points at the water; it doesn’t yet say what’s wrong with it.' },
        { id: 'none', t: 'Nothing clear. Five of the sick don’t use the Harbor Pump.',
          why: 'Look closer. Two of the Fountain households work the docks and drink at the Harbor Pump by day, and Sabine couldn’t ask two. A pattern with a few exceptions is still a pattern, and not one Rope Street household is sick.' },
        { id: 'poison', t: 'The Harbor Pump has been poisoned.',
          why: 'The ledger shows who fell sick, by water. It doesn’t show what’s wrong with the water, or that anyone did anything to it. Claim what the pattern shows, no more.' },
      ] },
    day: { ask: 'Sorted by when they fell sick. How does it line up with the Vessari ship?',
      opts: [
        { id: 'after', t: 'Nearly every case came after the ship. That fits Hale.',
          why: 'Nearly every one did. But look at the very first. Something that arrived after the sickness began can’t be where it began.' },
        { id: 'before', ok: true, t: 'The first case came four days before the ship docked.',
          why: 'Tobin’s boy fell sick four days before the ship came in. It’s one case, but it’s the first. If his sickness is the same one, the ship arriving can’t be where it began.' },
        { id: 'timing', t: 'Timing can’t tell us anything here.',
          why: 'The accusation against the Vessari is all about timing: they came, then the sickness came. So timing is exactly what can test it.' },
      ] },
  },
  margin: 'Sabine’s note in the margin: "The Harbor Pump draws from the cistern in the old waterworks, by the east quay. Locked up since the council let the waterworks crew go."',
};
