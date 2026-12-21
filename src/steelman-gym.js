/* Lantern of Reason — the Steelman Gym (build section I-1): repeatable steelmanning practice.
   Extracted from the Mission 7 key node 'm7.c.3s' (mission7.js): Tessaly's "put his case in its
   strongest form", with its steel / straw / weak three-way choice pattern and good/bad why-tones.

   DESIGN RULES (section I brief):
   - NOT a MODS[n] campaign mission: it never registers in MODS, never calls beginMission, and
     never touches campaign state (G, S) or the campaign save keys. Practice only.
   - Its stats live under their own localStorage key, lantern.gym.v1 (GYM_KEY below). The campaign
     keys are listed in GYM_CAMPAIGN_KEYS and are never written by this file.
   - Load order: build.py inlines this file AFTER mission*.js and BEFORE engine.js. At load time
     this file only defines data and pure functions and registers window.LR_GYM; it reads no engine
     global and touches no DOM until one of its functions is called at runtime. Engine internals
     (openModal, esc, $) are IIFE-scoped, so the runtime UI below drives the engine's modal DOM
     (#modal / #modalBody / #modalClose) directly, reusing its classes (.opts .choice, .pmsg
     good/bad, .lask, .row.btns, .btn) — the same patterns openModal/openReplayMenu use.

   PROVENANCE: every round's claim is drawn from existing mission content; the source file and node
   id are cited in the `src` comment of each round. No new factual claims about the game world are
   introduced: steelman options restate only facts already established in the cited nodes/clues.

   REVIEW: all NEW prose (every string inside GYM_ROUNDS except where a comment marks it as quoted
   from an existing node) is DRAFT WORDING — awaiting review (GPT via Jason). Round 1 reuses the
   reviewed m7.c.3s choice texts verbatim and says so in its comments. */

const GYM_KEY = 'lantern.gym.v1';
/* Campaign storage keys. This file never writes any of them; tests/gym-node.js and tests/gym.py
   both assert this. Campaign saves must stay byte-compatible (tests/replay.py). */
const GYM_CAMPAIGN_KEYS = ['lantern.save.v1', 'lantern.save.backup.v1', 'lantern.replay.v1', 'lantern.starts.v1', 'lantern.playtest.v1', 'lantern.playtest.replay.v1', 'lantern.settings.v1'];

/* ----- round content -----
   Each round: a character with a grievance makes a claim (quoted or closely paraphrased from the
   cited node), and the player states that character's case at its STRONGEST form among three
   options mirroring m7.c.3s: kind 'steel' (the answer key), 'straw' (more extreme than the
   character made it) and 'weak' (ad hominem — about the person, not the case).
   ALL option/feedback/reply prose below is DRAFT WORDING — awaiting review, except strings whose
   comment says they are quoted verbatim from an existing node. */
const GYM_ROUNDS = [
  {
    id: 'drains', sp: 'hale', who: 'Councilor Hale',
    /* provenance: mission7.js 'm7.c.3' (claim, quoted verbatim) and 'm7.c.3s' (the key node this
       gym extracts; this round's three options and why-tones are quoted verbatim from it) */
    src: "mission7.js m7.c.3 + m7.c.3s",
    claim: 'Two drains like the one that sickened Lowmarket are cracked and failing. Tamsin Rook surveyed them. People die of bad water. Nobody dies waiting a year for books.',
    ask: 'Before you answer the Councilor, put his case in its strongest form.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* quoted verbatim from mission7.js m7.c.3s choice 'steel' (reviewed campaign prose) */
        t: 'Two drains like the one that sickened Lowmarket are failing, on an expert’s survey. Bad water can kill; a year’s wait for books costs knowledge, not lives. And Lowmarket went years without the waterworks money it was promised.',
        why: { tone: 'good',
          /* quoted verbatim from m7.c.3s 'steel' why */
          t: 'You stated his case as he would want it stated, including the history that gives it force. Whatever you say next, he knows you heard him.' },
        /* quoted verbatim from mission7.js m7.c.3h */
        reply: 'That’s my case. ...Better than I made it.' },
      { id: 'straw', kind: 'straw',
        /* quoted verbatim from m7.c.3s choice 'straw' */
        t: 'The Councilor wants every crown in the purse for Lowmarket, and the Academy and its library left in ashes for good. Lowmarket first, and nobody else.',
        why: { tone: 'bad',
          /* quoted verbatim from m7.c.3s 'straw' why */
          t: 'He asked for the drains, not every crown. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* quoted verbatim from mission7.js m7.c.3x */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* quoted verbatim from m7.c.3s choice 'weak' */
        t: 'The Councilor has never liked the Academy, and his case for the drains is really a case against the library, dressed up as a case about water.',
        why: { tone: 'bad',
          /* quoted verbatim from m7.c.3s 'weak' why */
          t: 'That’s about him, not his case. His case was about drains and lives.' },
        reply: 'That isn’t what I said.' },
    ],
  },
  {
    id: 'sallow', sp: 'sallow', who: 'Master Sallow',
    /* provenance: mission7.js 'm7.c.2' and 'm7.sallow.1' (claim, quoted verbatim); facts for the
       steelman from clue c_library (mission7.js CLUES): 4,000 volumes, 2,600 burned, 1,500 gone
       for good, copies of 1,100 exist elsewhere */
    src: "mission7.js m7.c.2 + m7.sallow.1, clue c_library",
    claim: 'The library is this city’s memory. Without it there is no Academy. The drains are Lowmarket’s affair. Let Lowmarket pay for them.',
    ask: 'Put Master Sallow’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review */
        t: 'The library is this city’s memory, and the loss is real: of four thousand volumes, twenty-six hundred burned and fifteen hundred are gone for good. What can still be copied should be copied while it can. And the drains are Lowmarket’s affair — let Lowmarket pay for them.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You gave him his best evidence — the inventory, and what is irreplaceable — and his own conclusion, without caricaturing either. That is the version he would sign.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That is my case, stated fairly.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Master Sallow wants the drains left to rot and every crown in the purse spent on books for the Academy.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He asked that Lowmarket pay for its own drains; he did not ask that they be left to rot. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Master Sallow is only looking after his own kind at the Academy.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'That’s about him, not his case. His case was about the library and who pays for the drains — answer that.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'I’ve said my piece. That isn’t it.' },
    ],
  },
  {
    id: 'borrowing', sp: 'penhallow', who: 'Penhallow',
    /* provenance: mission7.js 'm7.c.4' (claim, quoted verbatim), 'm7.pen.1' and 'm7.pen.c' (he
       concedes the cost when it is put to him: ten in the hundred, next year's purse smaller);
       facts from clue c_purse (purse published, 1,200 this year, next year's expected the same) */
    src: "mission7.js m7.c.4 + m7.pen.1 + m7.pen.c, clue c_purse",
    claim: 'If I may: there’s no need to choose. The Treasury can borrow seven hundred crowns against next year’s purse and do everything this year.',
    ask: 'Put Penhallow’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review */
        t: 'Every claim on the purse is real, and the purse is steady: twelve hundred crowns this year, published, and next year’s expected to be the same. Borrowing against next year lets the city meet this year’s needs now — and it costs what borrowing always costs: ten in the hundred a year, and next year’s purse starting smaller by all of it.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You gave him the steady published purse, the reality of every claim, and the honest cost — the version he signed once it was put to him at his own table.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That’s my meaning. ...Put that way, I’d sign it.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Penhallow says the city can spend what it hasn’t got, and nothing will ever cost anyone anything.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He proposed borrowing against a purse he knows is fixed. Making his case into “money for nothing” answers a case he didn’t make.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Penhallow is a Treasury man covering for the council, and his sums are just politics.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'That’s about him, not his case. His case was about the purse and what borrowing costs — answer that with the published accounts.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'I’ve given you the figures. That isn’t my case.' },
    ],
  },
  {
    id: 'firestores', sp: 'warden', who: 'Warden Brede',
    /* provenance: mission7.js 'm7.warden.1' (claim, quoted verbatim) and clue c_fire; mission4.js
       clue v_warden (her letter before order fourteen: no oil in any building that holds paper,
       least of all a stair — "Noted. The order stands."); mission6.js verdict (the Archive fire
       began among oil stored on the north stair under order fourteen after a warden's warning) */
    src: "mission7.js m7.warden.1 + c_fire; mission4.js v_warden; mission6.js verdict",
    claim: 'Fire stores outside the paper buildings: two hundred and fifty. Since order fourteen, every Academy and council building keeps its oil inside. Most still do. I’ve said it before.',
    ask: 'Put Warden Brede’s case in its strongest form — the version she would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review */
        t: 'Oil is still kept inside paper buildings on the hill — most of them, since order fourteen — and that is the arrangement that fed the Archive fire, which began among oil stored on the north stair after a warden’s warning went unheeded. Fire stores outside every paper building cost two hundred and fifty crowns.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You stated her case with its strongest evidence — the order, the warning that was overruled, and what the Archive fire actually burned — together with its price. She would sign that.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That’s what I’ve said all along.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'The Warden wants the Academy pulled down and the whole hill punished for the fire.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'She asked for fire stores, not punishment. Making her case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'The Warden just enjoys giving orders and being proved right.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'That’s about her, not her case. Her case was about oil, paper buildings, and two hundred and fifty crowns — answer that.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'I’ve said it before. That isn’t it.' },
    ],
  },
  {
    id: 'library', sp: 'oren', who: 'Oren',
    /* provenance: mission7.js 'm7.oren.ask' (claim, quoted verbatim) and 'm7.oren.lib'; facts from
       clue c_library (2,600 of 4,000 burned; 1,500 gone for good; 1,100 copyable for 700 over
       three years; the 300 most fragile for 250) */
    src: "mission7.js m7.oren.ask + m7.oren.lib, clue c_library",
    claim: 'You’ll speak for the library tonight, won’t you? It’s everything Eudora built.',
    ask: 'Put Oren’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review */
        t: 'The library was Eudora’s life’s work, and it burned: of four thousand volumes, twenty-six hundred destroyed and fifteen hundred gone for good. Eleven hundred can be copied from other libraries for seven hundred crowns over three years, and the three hundred most fragile could be started for two hundred and fifty. If the city doesn’t speak for it now, what still survives will be lost too.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You stated his case with its real evidence — the inventory, what is irreplaceable, and what a start would cost — not only his grief. He would sign that.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'Yes. ...That’s the library.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Oren wants the whole purse for the library, and doesn’t care whether Lowmarket’s drains kill anyone.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He asked you to speak for the library; he did not ask you to ignore the drains. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I asked.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Oren is still grieving for Eudora, and grief isn’t an argument.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'His grief is real, and his case doesn’t rest on it: it rests on the inventory. Answer the inventory, not the man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'She was my teacher. But that isn’t my case.' },
    ],
  },
  {
    id: 'vessari', sp: 'bask', who: 'Corder Bask',
    /* provenance: mission5.js 'm5.c.3' (claim, quoted verbatim) and 'm5.bask.1'; the count's origin
       from 'm5.sabine.1' ("Forty households with sour bread, by my count. Bask got his numbers
       from me."); the harm from 'm5.tansy.1' (customers sick of sour bread) */
    src: "mission5.js m5.c.3 + m5.bask.1 + m5.sabine.1 + m5.tansy.1",
    claim: 'Here is the count that matters. In thirty of the forty households with sour bread, the sour loaf was Vessari grain. Thirty of forty! Ban Vessari grain at the Docks.',
    ask: 'Put Corder Bask’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review. Claims only what the cited evidence supports: the count
           and its source, the real harm now, and a precaution explicitly not a verdict. */
        t: 'Forty households have sour bread, by Sabine’s count, and in thirty of them the sour loaf was Vessari grain. The bread is genuinely sour and families are eating it now. While nobody knows what’s wrong with the grain, taking Vessari grain out of the mills is a precaution, not a verdict.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You gave him his real count, its real source, and his real worry — sour bread now — and you let the count say what it says without overclaiming. He would sign that.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'Thirty is thirty. ...That’s my case.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Bask says Vessari grain is poison, and everyone who eats it will sicken.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He asked for a ban while the cause is unknown; he did not claim poison. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Bask is a grain factor selling his own inland grain, so his count is just marketing.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'Even if he sells inland grain, the count came from Sabine’s tally and stands on its own. Answer the count, not the man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'The count is Sabine’s, not my marketing.' },
    ],
  },
  {
    id: 'lamp', sp: 'mabry', who: 'Steward Mabry',
    /* provenance: mission6.js 'm6.c.2' (claim, quoted verbatim); the checkability of a written log
       from 'm6.c.2i' (the ink of that week's entries runs over the scorch) */
    src: "mission6.js m6.c.2 + m6.c.2i",
    claim: 'My log shows the oil was moved to the cellar three days before the fire, and every lamp was out on my ninth-bell round. The archivist left a lamp burning. It is all written down.',
    ask: 'Put Steward Mabry’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review. States his record and that a written record can be
           checked; it does not assert the log is truthful (the mission's ink test decides that). */
        t: 'The log records the oil moved to the cellar three days before the fire and every lamp out on my ninth-bell round. The archivist left a lamp burning in the Archive. It is all written down — and a written record can be checked: held to the light, and compared with what the fire left.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You stated his case as he would want it stated — his rounds, his record, and that a written record can be checked. That is also exactly what lets the Inquiry test it.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'It is all written down. ...You’ve said it fairly.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Mabry says the archivist set the fire on purpose.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He said a lamp was left burning; he did not accuse her of arson. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Mabry wrote that log to protect himself, so none of it can be trusted.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'That’s about his motive, not his record. His record can be checked — the ink, the jars, the rounds — so answer it with checks, not suspicions.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
    ],
  },
  {
    id: 'rebuild', sp: 'hale', who: 'Councilor Hale',
    /* provenance: mission8.js 'm8.hale.1' (claim, quoted verbatim) and 'm8.hale.w' (porter's son,
       twenty years carrying oil, never through the gate); the documented history from 'm8.oren.log'
       (drain repair "POSTPONED: funds reassigned to restoration of the Academy library") and
       'm8.ione.1' (petition for one evening a week; Sallow wrote "the Archive is for scholars"
       across the bottom) */
    src: "mission8.js m8.hale.1 + m8.hale.w + m8.oren.log + m8.ione.1",
    claim: 'I’ll say it plainly tonight: this Academy took from Lowmarket for twenty years and gave nothing back. Don’t rebuild it.',
    ask: 'Put Councilor Hale’s case in its strongest form — the version he would sign.',
    opts: [
      { id: 'steel', kind: 'steel',
        /* DRAFT WORDING — awaiting review */
        t: 'For twenty years the Academy took Lowmarket’s money and gave nothing back: the drain repair was postponed so the Academy library could be restored, and Lowmarket’s children were kept out of the Archive — a petition for one evening a week was answered “the Archive is for scholars.” I was a porter’s son; I carried oil up that hill for twenty years and never once got through the gate to read. Don’t rebuild it as it was.',
        why: { tone: 'good',
          /* DRAFT WORDING — awaiting review */
          t: 'You stated his case with its documents — the postponed repair, the petition — and the history that gives it force. That is the version he would sign, and the version the council must answer.' },
        /* DRAFT WORDING — awaiting review (echoes the reviewed m7.c.3h line) */
        reply: 'That’s my case. ...Better than I made it.' },
      { id: 'straw', kind: 'straw',
        /* DRAFT WORDING — awaiting review */
        t: 'Hale wants the Academy burned down and everyone on the hill punished for twenty years.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'He asked that it not be rebuilt as it was; he did not ask for punishment. Making his case more extreme than it is, then answering that, is a straw man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'That isn’t what I said.' },
      { id: 'weak', kind: 'weak',
        /* DRAFT WORDING — awaiting review */
        t: 'Hale is just a bitter man who never got an education, and his case is only his own resentment.',
        why: { tone: 'bad',
          /* DRAFT WORDING — awaiting review */
          t: 'His resentment is real, and his case doesn’t rest on it: it rests on the log entry and the petition. Answer those, not the man.' },
        /* DRAFT WORDING — awaiting review */
        reply: 'I carried oil up that hill for twenty years. But that isn’t my case.' },
    ],
  },
];

/* ---------------- pure logic: no DOM, no engine globals, no ambient storage ----------------
   Everything here takes its inputs as arguments so tests/gym-node.js can exercise it in plain
   Node with a localStorage stub. */

function gymNewStats() {
  return { v: 1, rounds: 0, steelmen: 0, streak: 0, best: 0, idx: 0 };
}

/* the answer key of a round: the id of its 'steel' option */
function gymAnswerKey(round) {
  const o = (round.opts || []).find((x) => x.kind === 'steel');
  return o ? o.id : null;
}

/* grade a choice: { ok, kind, tone, why, reply } or null for an unknown choice id.
   ok is true only for the steelman; tone mirrors the m7.c.3s why-tone pattern (good/bad). */
function gymGrade(round, choiceId) {
  const o = (round.opts || []).find((x) => x.id === choiceId);
  if (!o) return null;
  return { ok: o.kind === 'steel', kind: o.kind, tone: o.why.tone, why: o.why.t, reply: o.reply };
}

/* score one played round. Pure: returns a NEW stats object, never mutates its argument.
   Advances idx to the next round (wrapping), so a gym session cycles through all rounds. */
function gymScoreRound(stats, ok) {
  const s = Object.assign(gymNewStats(), stats);
  const streak = ok ? s.streak + 1 : 0;
  return {
    v: 1,
    rounds: s.rounds + 1,
    steelmen: s.steelmen + (ok ? 1 : 0),
    streak: streak,
    best: Math.max(s.best, streak),
    idx: (s.idx + 1) % GYM_ROUNDS.length,
  };
}

function gymCurrentRound(stats) {
  const i = ((stats && stats.idx) | 0) % GYM_ROUNDS.length;
  return GYM_ROUNDS[i < 0 ? i + GYM_ROUNDS.length : i];
}

/* One single raw read, so the displayed/graded stats and the snapshot binding can never come from
   two incoherent reads. kind: 'missing' (key absent) | 'unreadable' (getItem threw — DISTINCT
   from missing) | 'unknown' (present but corrupt/empty/foreign/newer format) | 'v1' (supported). */
function gymRead(store) {
  const d = gymNewStats();
  if (!store) return { kind: 'missing', raw: null, stats: d };
  let raw = null;
  try { raw = store.getItem(GYM_KEY); } catch (e) { return { kind: 'unreadable', raw: null, stats: d }; }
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
      steelmen: num(o.steelmen),
      streak: num(o.streak),
      best: Math.max(num(o.best), num(o.streak)),
      idx: num(o.idx) % GYM_ROUNDS.length,
    },
  };
}

/* storage round-trip. `store` is any localStorage-like { getItem, setItem }; pass null to get
   in-memory defaults. Load coerces and clamps so a corrupt or foreign value can never break the
   gym or leak into campaign state. Writes go ONLY to GYM_KEY. */
function gymLoadStats(store) {
  return gymRead(store).stats;
}

/* Save with exact readback: 'saved' only when the stored bytes equal the serialized write;
   'unverified' when the write returned but readback is unavailable or differs (silent no-op
   write); 'failed' when setItem threw. Never claims kept progress without a verified match. */
function gymSaveStatsVerified(store, stats) {
  if (!store) return 'failed';
  const s = JSON.stringify(stats);
  try { store.setItem(GYM_KEY, s); } catch (e) { return 'failed'; }
  let back = null;
  try { back = store.getItem(GYM_KEY); } catch (e) { return 'unverified'; }
  return back === s ? 'saved' : 'unverified';
}

function gymSaveStats(store, stats) {
  return gymSaveStatsVerified(store, stats) === 'saved';
}

function gymStatsLine(stats) {
  return 'Rounds played: ' + stats.rounds + ' · Steelmen landed: ' + stats.steelmen + ' · Best streak: ' + stats.best;
}

/* ---------------- runtime UI ----------------
   Called only at runtime, after engine.js has loaded. The engine's helpers are IIFE-scoped, so
   this drives the same modal DOM the engine uses (#modal/#modalBody/#modalClose) with the same
   classes; it never calls into campaign state (G, S) and never writes campaign keys. */

function gymStore() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; }
}
function gymEsc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function gymSpeakerName(r) {
  /* SPEAKERS is a top-level const from content.js (inlined earlier in the same script); guard so
     this file also loads standalone in tests. */
  try {
    if (typeof SPEAKERS !== 'undefined' && SPEAKERS[r.sp] && SPEAKERS[r.sp].n) return SPEAKERS[r.sp].n;
  } catch (e) { /* ignore */ }
  return r.who;
}

/* The exact raw string of GYM_KEY right now (null when missing/unreadable). */
function gymRaw(store) {
  return gymRead(store).raw;
}
/* Raw-storage kind for GYM_KEY, from a single read: 'missing' | 'v1' | 'unknown' | 'unreadable'. */
function gymRawKind(store) {
  return gymRead(store).kind;
}

/* transient view state (not persisted): the exact raw snapshot + displayed round bound at render */
let gymView = { roundId: null, snapRaw: null, snapSet: false, fbRoundId: null, note: null };

function gymRender(stats, fb, round) {
  // A fresh question display binds the exact raw storage snapshot + displayed round, so a stale
  // or already-consumed click can be refused (below) even when the round id wraps around.
  const r = round || gymCurrentRound(stats);
  if (!fb) { gymView.roundId = r.id; gymView.snapRaw = gymRaw(gymStore()); gymView.snapSet = true; }
  if (fb) gymView.fbRoundId = r.id; // feedback keeps the ANSWERED round and speaker on screen until Next
  const m = document.querySelector('#modal'), body = document.querySelector('#modalBody');
  if (!m || !body) return false;
  const note = gymView.note || null;
  gymView.note = null;
  const name = gymSpeakerName(r);
  let h = '<div id="gymRound">';
  h += '<h2>The Steelman Gym</h2>';
  h += '<p class="sub">Practice only. Nothing here touches your campaign, its notebook or its save. State each person’s case the way they would want it said — then answer it.</p>';
  h += '<p class="sub small">' + gymEsc(gymStatsLine(stats)) + '</p>';
  // DRAFT WORDING — awaiting review. Transient status line (stale round refreshed, save failed, unknown format).
  if (note) h += '<p class="pmsg bad" role="status" id="gymNote">' + gymEsc(note) + '</p>';
  h += '<p class="lask"><b>' + gymEsc(name) + '.</b> \u201C' + gymEsc(r.claim) + '\u201D</p>';
  h += '<p>' + gymEsc(r.ask) + '</p>';
  if (!fb) {
    h += '<div class="opts">' + r.opts.map((o) =>
      '<button class="choice" data-gym="' + gymEsc(o.id) + '">' + gymEsc(o.t) + '</button>').join('') + '</div>';
  } else {
    h += '<p class="pmsg ' + (fb.ok ? 'good' : 'bad') + '" role="status">' + gymEsc(fb.why) + '</p>';
    h += '<p class="lask"><b>' + gymEsc(name) + ':</b> \u201C' + gymEsc(fb.reply) + '\u201D</p>';
    h += '<div class="row btns"><button class="btn primary" id="gymNext">Next round</button>' +
         '<button class="btn ghost" id="gymCloseBtn">Close the gym</button></div>';
  }
  h += '</div>';
  m.className = 'open gym';
  gymHookDismissFocus();
  body.innerHTML = h;
  m.scrollTop = 0; body.scrollTop = 0;
  const h2 = body.querySelector('h2');
  m.setAttribute('aria-label', h2 ? h2.textContent : 'The Steelman Gym');
  const c = document.querySelector('#modalClose');
  if (c && c.focus) try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); }
  body.querySelectorAll('.opts .choice').forEach((b) => {
    b.onclick = () => gymChoose(b.getAttribute('data-gym'));
  });
  const nx = document.querySelector('#gymNext');
  if (nx) nx.onclick = () => gymRender(gymLoadStats(gymStore()), null);
  const cl = document.querySelector('#gymCloseBtn');
  if (cl) cl.onclick = () => gymClose();
  return true;
}

function gymChoose(choiceId) {
  const store = gymStore();
  const read = gymRead(store); // ONE read: kind, raw and graded stats stay coherent
  const stats = read.stats;
  const r = gymCurrentRound(stats);
  // Refuse a stale or already-consumed click: the exact raw snapshot bound at render time must
  // still match storage (round ids can wrap, so the id check alone is not enough).
  if (gymView.snapSet && read.raw !== gymView.snapRaw) {
    // DRAFT WORDING — awaiting review.
    gymView.note = 'This round changed in another tab or window, so the view was refreshed and nothing was counted.';
    gymRender(stats, null);
    return false;
  }
  const g = gymGrade(r, choiceId);
  if (!g) return false;
  // Never write over unreadable, corrupt, empty-string, or unknown future-format raw data.
  if (read.kind !== 'v1' && read.kind !== 'missing') {
    // DRAFT WORDING — awaiting review.
    gymView.note = 'The saved gym data could not be read or uses a format this version does not recognize, so it was left untouched and this round was not counted.';
    gymRender(stats, g, r);
    return false;
  }
  // Recheck the exact raw right before writing; refuse if anything changed since the read above.
  if (gymRead(store).raw !== read.raw) {
    // DRAFT WORDING — awaiting review.
    gymView.note = 'This round changed in another tab or window, so the view was refreshed and nothing was counted.';
    gymRender(gymRead(store).stats, null);
    return false;
  }
  const next = gymScoreRound(stats, g.ok);
  const res = gymSaveStatsVerified(store, next);
  if (res !== 'saved') {
    // 'failed' (quota) or 'unverified' (silent no-op write): show the truthful PERSISTED stats
    // plus an explicit recovery note — never claim progress that was not verified as kept.
    // DRAFT WORDING — awaiting review.
    gymView.note = res === 'unverified'
      ? 'The save could not be verified, so this round was not counted as kept. Close and reopen the gym to retry.'
      : 'Storage is unavailable right now, so this round was not kept. Close and reopen the gym to retry.';
    gymRender(gymRead(store).stats, g, r);
    return false;
  }
  // Feedback render keeps the answered round and its speaker on screen; Next advances.
  return gymRender(next, g, r);
}

function gymOpen() {
  if (typeof document === 'undefined') return false;
  return gymRender(gymLoadStats(gymStore()), null);
}

/* Mirrors the DOM half of the engine's closeModal (which is IIFE-scoped and cannot be called
   from here): clear the modal. The engine's own Escape/backdrop handlers call its closeModal,
   which also clears this gym's DOM — either path leaves no gym state behind but the stats,
   which are already saved under GYM_KEY. */
/* Return keyboard focus to the visible Gym launcher after the modal closes, so a hidden
   #modalClose never keeps focus after an explicit close or Escape. */
function gymFocusLauncher() {
  if (typeof document === 'undefined') return false;
  const b = document.getElementById('gymBtn');
  if (!b) return false;
  const visible = b.offsetParent !== null || (b.getClientRects && b.getClientRects().length > 0);
  if (!visible) return false;
  try { b.focus({ preventScroll: true }); } catch (e) { try { b.focus(); } catch (e2) {} }
  return true;
}

/* One-time dismissal hook (flag-guarded, never leaks listeners): the engine's closeModal runs on
   Escape, the top #modalClose click, and backdrop clicks. Whenever the gym was open and the
   shared modal has just closed, move focus off the hidden #modalClose to the visible gymBtn. */
let gymDismissHooked = false;
function gymHookDismissFocus() {
  if (gymDismissHooked || typeof document === 'undefined' || !document.addEventListener) return;
  gymDismissHooked = true;
  let wasOpen = false;
  const afterDismiss = () => {
    const open = wasOpen;
    setTimeout(() => {
      if (open && !gymIsOpen() && !document.querySelector('#modal.open')) gymFocusLauncher();
    }, 0);
  };
  document.addEventListener('keydown', (e) => {
    if (!e || e.key !== 'Escape') return;
    wasOpen = gymIsOpen();
    afterDismiss();
  });
  document.addEventListener('click', () => { wasOpen = gymIsOpen(); afterDismiss(); }, true);
}

function gymClose() {
  if (typeof document === 'undefined') return false;
  const m = document.querySelector('#modal'), body = document.querySelector('#modalBody');
  if (!m || !body) return false;
  m.className = '';
  body.innerHTML = '';
  gymFocusLauncher();
  return true;
}

function gymIsOpen() {
  if (typeof document === 'undefined') return false;
  const m = document.querySelector('#modal');
  return !!(m && m.classList.contains('open') && document.querySelector('#gymRound'));
}

/* Title-screen hook. The PARENT adds one line to engine.js showTitle(), after the
   $('#replayBtn').hidden = ... line:
       if (window.LR_GYM) window.LR_GYM.attachTitleButton();
   This inserts a "Steelman Gym" button into #title .tbtns immediately after #replayBtn (so it
   sits next to #continueBtn/#replayBtn), idempotently. */
function gymAttachTitleButton() {
  if (typeof document === 'undefined') return false;
  const bar = document.querySelector('#title .tbtns');
  if (!bar || document.getElementById('gymBtn')) return false;
  const b = document.createElement('button');
  b.id = 'gymBtn';
  b.className = 'btn ghost';
  b.textContent = 'Steelman Gym';
  b.onclick = () => gymOpen();
  const rp = document.getElementById('replayBtn');
  if (rp && rp.parentNode === bar) bar.insertBefore(b, rp.nextSibling);
  else bar.appendChild(b);
  return true;
}

const LR_GYM = {
  KEY: GYM_KEY,
  CAMPAIGN_KEYS: GYM_CAMPAIGN_KEYS,
  ROUNDS: GYM_ROUNDS,
  newStats: gymNewStats,
  answerKey: gymAnswerKey,
  grade: gymGrade,
  scoreRound: gymScoreRound,
  currentRound: gymCurrentRound,
  loadStats: gymLoadStats,
  saveStats: gymSaveStats,
  statsLine: gymStatsLine,
  open: gymOpen,
  close: gymClose,
  isOpen: gymIsOpen,
  choose: gymChoose,
  view: () => ({ roundId: gymView.roundId, snapRaw: gymView.snapRaw, fbRoundId: gymView.fbRoundId, note: gymView.note }),
  attachTitleButton: gymAttachTitleButton,
};
if (typeof window !== 'undefined') window.LR_GYM = LR_GYM;
