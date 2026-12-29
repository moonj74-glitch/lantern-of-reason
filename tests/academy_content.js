/* Lantern Academy content checks (v0.7.0). No browser. Run from the repo root: node tests/academy_content.js
   Every authored answer is checked against the exact evaluators (LOGIC from content.js, ACL from academy.js), so a typo in
   an answer, a puzzle with two solutions, or feedback that says "Valid" about an invalid argument fails here.
   node tests/academy_content.js --mutate   applies deliberate mistakes one at a time and fails unless each is caught. */
'use strict';
const fs = require('fs'), vm = require('vm');
const read = (f) => fs.readFileSync('src/' + f, 'utf8');
const MFILES = fs.readdirSync('src').filter((f) => /^mission\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(7)) - parseInt(b.slice(7)));

function load() {
  const G = { acHas: () => false, acFlag: () => false, acSet: () => {}, acDone: () => false, acEarn: () => {}, acWorkshop: () => {}, acMap: () => {}, acGate: () => {}, acTheatre: () => {}, acBridge: () => {} };
  const ctx = vm.createContext({ console, window: {}, G, pointTo: () => {} });
  vm.runInContext(['content.js'].concat(MFILES, ['academy.js']).map(read).join('\n') + '\n;globalThis.__A = { ACADEMY, ACL, LOGIC, PROP, NODES, SPEAKERS, FV, FI, FN };', ctx);
  return ctx.__A;
}

function check(A) {
  const { ACADEMY, ACL, LOGIC, PROP, NODES, SPEAKERS } = A, P = [];
  // v0.8.5 the Forge: what each task teaches. Demonstrations, the "only if" turn and the flip are Petra's to play out.
  const hasNot = (f) => !!(f.not || (f.if && f.if.some(hasNot)));
  const fgConcepts = (st, onlyShown) => st.tasks.flatMap((k) => {
    if (onlyShown && !(k.demo || k.do === 'turn' || k.do === 'same')) return [];
    if (k.do === 'row') return ['predict', PROP.val(st.link.f, k.e) ? 'holds' : 'snaps'].concat(PROP.val(st.link.f.if[0], k.e) ? [] : ['if-dark']);
    if (k.do === 'turn') return ['predict', 'only-if'];
    if (k.do === 'need') return ['needed'];
    if (k.do === 'same') return ['predict', 'flip', 'not'];
    if (k.do === 'chain') return ['predict', 'test-rows', ACL.chainHolds(k) ? 'chain-holds' : 'chain-snaps'].concat(k.p.some((x) => x.only) ? ['only-if'] : [], k.p.concat([k.c]).some((x) => hasNot(x.f)) ? ['not'] : []);
    return [];
  });
  const fail = (m) => P.push(m);
  // dialogue: every link exists, no dead ends, every speaker is known, the Socrates scene is labelled as imagined
  for (const [id, n] of Object.entries(NODES)) {
    if (!id.startsWith('ac.')) continue;
    if (!SPEAKERS[n.sp]) fail('unknown speaker ' + n.sp + ' at ' + id);
    if (n.next && !NODES[n.next]) fail('missing next ' + n.next + ' at ' + id);
    for (const c of n.ch || []) if (c.go && !NODES[c.go]) fail('missing choice target ' + c.go + ' at ' + id);
    if (!n.ch && !n.end && n.next == null) fail('dead end at ' + id);
  }
  const first = String(NODES['ac.soc.0'] && NODES['ac.soc.0'].t || '');
  if (!/imagined/i.test(first) || !/not Plato/i.test(first)) fail('the Socrates scene must say at its start that it is imagined, not Plato’s words');
  // v0.8.0: the player is asked something by Socrates' second line; one option moves on, the others are explained and asked again
  { const q = NODES[NODES['ac.soc.0'] && NODES['ac.soc.0'].next];
    if (!q || !q.ch) fail('Socrates must ask the player something by his second line');
    else { const on = q.ch.filter((c) => { let n = NODES[c.go], k = 0; while (n && !n.ch && n.next && k++ < 6) n = NODES[n.next]; return n !== q; });
      if (on.length !== 1) fail('Socrates’ first question: exactly one option moves on (found ' + on.length + '); the others must come back to the question'); } }
  const key = NODES['ac.soc.7'];
  if (!key || !key.key || (key.ch || []).filter((c) => c.why && c.why.tone === 'good').length !== 1) fail('the Socrates key moment needs exactly one rewarded answer');
  // entities: every action leads to a node that exists; ids unique; the hidden card is hidden
  const ids = new Set();
  for (const e of ACADEMY.ents) {
    if (ids.has(e.id)) fail('duplicate entity ' + e.id); ids.add(e.id);
    if (e.act) { const r = e.act(); if (r && !NODES[r]) fail('entity ' + e.id + ' opens missing node ' + r); }
    if (e.kind === 'npc' && !ACADEMY.looks[e.look]) fail('no look for ' + e.id);
  }
  // v0.7.1: Socrates' second imagined conversation: labelled, one rewarded answer, wrong answers explained and asked again
  const sf0 = String(NODES['ac.sf.0'] && NODES['ac.sf.0'].t || '');
  if (!/imagined/i.test(sf0) || !/not Plato/i.test(sf0)) fail('the second Socrates scene must say at its start that it is imagined');
  const sf5 = NODES['ac.sf.5'] || {};
  if (!sf5.key || (sf5.ch || []).filter((c) => c.why && c.why.tone === 'good').length !== 1) fail('the second Socrates scene needs exactly one rewarded answer');
  for (const c of sf5.ch || []) if (c.why && c.why.tone === 'bad' && c.go !== 'ac.sf.5') fail('a wrong answer in the second Socrates scene must lead back to the question');
  // lantern discoveries: hidden, found only by lantern, each with a visible clue nearby (never the secret itself), a card, and no award on a second visit
  const finds = ACADEMY.ents.filter((e) => e.hidden);
  for (const e of finds) {
    if (e.solid !== false) fail('hidden find ' + e.id + ' must not block the path');
    if (!e.found) fail('hidden find ' + e.id + ' needs found() so the lantern stops pulsing once it is found');
    if (!ACADEMY.CARDS.some((c) => c.id === e.id && c.hidden)) fail('hidden find ' + e.id + ' needs a hidden card');
  }
  if (finds.length < 3) fail('expected the Liar and two more lantern discoveries');
  for (const [prop, find] of [['sandheap', 'heap'], ['cat', 'converse']]) {
    const p = ACADEMY.ents.find((e) => e.id === prop), h = ACADEMY.ents.find((e) => e.id === find);
    if (!p || p.hidden) { fail('the visible clue ' + prop + ' is missing'); continue; }
    if (!h || Math.abs(p.x - h.x) + Math.abs(p.y - h.y) > 3) fail('the visible clue ' + prop + ' must be near its hidden find');
    const said = String(typeof NODES[p.act()].t === 'function' ? NODES[p.act()].t() : NODES[p.act()].t);
    const secret = (h.lines || []).join(' ');
    if (/lantern/i.test(said) || (secret && said.toUpperCase().includes(secret.slice(0, 12)))) fail('the visible clue ' + prop + ' gives the secret away');
  }
  if (!ACADEMY.ents.some((e) => e.id === 'liar' && e.hidden)) fail('the Liar card must be hidden');
  // cards and skills
  const cardIds = ACADEMY.CARDS.map((c) => c.id);
  if (new Set(cardIds).size !== cardIds.length) fail('duplicate card ids');
  for (const c of ACADEMY.CARDS) if (!c.text || !c.tool || !c.how) fail('card ' + c.id + ' needs text, a tool use and how to earn it');
  for (const ad of ACADEMY.ADVENTURES) for (const s of ad.skills) if (!ACADEMY.SKILLS[s]) fail('adventure ' + ad.n + ' names unknown skill ' + s);
  if (ACADEMY.ADVENTURES.length !== 8) fail('there must be eight adventures');
  // benches: SHOW first, APPLY last, at least one guided step; every graded step checked by its evaluator
  for (const [wid, W] of Object.entries(ACADEMY.WORKSHOPS)) for (const b of W.benches) {
    const at = (i) => wid + '/' + b.id + ' step ' + (i + 1);
    if (!ACADEMY.SKILLS[b.skill]) fail('bench ' + b.id + ' unknown skill');
    if (!cardIds.includes(b.card)) fail('bench ' + b.id + ' unknown card');
    const k0 = b.steps[0].kind; if (k0 !== 'show' && k0 !== 'demo' && !((k0 === 'bridge' || k0 === 'arch' || k0 === 'cistern') && b.steps[0].demo) && !(k0 === 'forge' && (b.steps[0].tasks || []).some((k) => k.demo))) fail(at(0) + ' must show (SHOW comes first)');
    if (!b.steps[b.steps.length - 1].apply) fail(wid + '/' + b.id + ': last step must be applied on your own');
    if (!b.steps.some((s) => s.guided)) fail(wid + '/' + b.id + ': needs a guided step');
    const stages = b.steps.map((s,i) => !i ? 'show' : s.guided ? 'guide' : s.apply ? 'apply' : 'practice');
    if (!/^show guide( guide)* practice( practice)* apply$/.test(stages.join(' '))) fail(b.id + ': expected SHOW, GUIDE, PRACTICE, independent APPLY');
    const problem = s => JSON.stringify(s, (k,v) => ['guided','apply','hint'].includes(k) ? undefined : typeof v === 'function' ? String(v) : v);
    const final = b.steps[b.steps.length - 1];
    if (b.steps.slice(0,-1).some(s => problem(s) === problem(final))) fail(b.id + ': APPLY must not repeat a previous problem');
    if (b.steps.some((s, i) => s.apply && i !== b.steps.length - 1)) fail(wid + '/' + b.id + ': only the last step is "on your own"');
    // no concept may first appear in the final step: everything the last step asks for must be shown in SHOW and met in an earlier step
    const concepts = (st, prevPz) => {
      if (st.kind === 'tag' || st.kind === 'arch' || (st.kind === 'show' && st.sentences)) {
        if (st.kind === 'show' && st.reveal) return [...new Set(st.reveal.flat())].filter((r) => st.sentences.some((x) => x.role === r));
        return [...new Set(st.sentences.map((x) => x.role))];
      }
      if (st.kind === 'show') return st.shows || [];
      if (st.kind === 'counter') return st.options.map((o) => ACL.isCounter(st.claim, o.v) ? 'counter' : st.claim.if(o.v) ? 'fits' : 'outside');
      if (st.kind === 'pick') return st.options.map((o) => (o.ok ? 'fair' : 'unfair'));
      // a bridge: the three things a traveller can do, saying what it will do first, and the three ways to rebuild
      if (st.kind === 'bridge') return st.cases.map((c) => ACL.fate(st.claim, c.v)).concat(['predict'], st.repairs.map((r) => 'rebuild-' + r.q));
      if (st.kind === 'valid') return st.items.map((it) => (LOGIC.valid(it.terms, it.f.p, it.f.c) ? 'valid' : 'invalid'));
      // a cistern: the three things a pour can do, saying what it will do first, and the two verdicts
      if (st.kind === 'cistern') return st.vessels.flatMap((v) => v.tray.map((s) => ACL.pour(v, s.people).fate).concat([ACL.sealed(v) ? 'sealed' : 'leaky'])).concat(['predict']);
      if (st.kind === 'world') return ['invalid'].concat(st.options.map((o) => ACL.breaksArgument(st.terms, st.f.p, st.f.c, o.people) ? 'breaks' : !st.f.p.every((q) => LOGIC.holds(q, ACL.world(st.terms, o.people), st.terms)) ? 'premise-false' : 'conclusion-true'));
      if (st.kind === 'demo' || st.kind === 'grid') { const pz = st.puzzle === 'same' ? prevPz : st.puzzle; return pz ? [...new Set(pz.clues.map((c) => Object.keys(c).find((k) => k !== 't')))] : []; }
      if (st.kind === 'forge') return st.tasks ? fgConcepts(st) : [];
      return [];
    };
    { let pp = null; const C = b.steps.map((st) => { const c = concepts(st, pp); if (st.puzzle && st.puzzle !== 'same') pp = st.puzzle; return new Set(c); });
      // the Forge shows things across its steps: everything Petra plays out before the final step counts as shown
      const forge = b.steps.every((st) => st.kind === 'forge');
      const last = C[C.length - 1], shown = forge ? new Set(b.steps.slice(0, -1).flatMap((st) => fgConcepts(st, true))) : C[0], earlier = new Set(C.slice(0, -1).flatMap((x) => [...x]));
      for (const c of last) {
        if (!shown.has(c)) fail(wid + '/' + b.id + ': "' + c + '" is in the final step but not shown first');
        else if (!earlier.has(c)) fail(wid + '/' + b.id + ': "' + c + '" first appears in the final step');
      }
      // for sentence roles, the player must also have met each role with help before being tested on it alone
      if (b.steps.some((st) => st.kind === 'tag' || st.kind === 'arch')) { const guided = new Set(b.steps.filter((st) => st.guided).flatMap((st) => concepts(st))); for (const c of last) if (!guided.has(c)) fail(wid + '/' + b.id + ': "' + c + '" is never practised with help before the final step'); }
      // every tagged sentence explains why it is or isn't part of the reasoning (from v0.7.1)
      for (const st of b.steps) if (st.kind === 'tag' || st.kind === 'arch') for (const x of st.sentences) if (!x.given && !x.why) fail(wid + '/' + b.id + ': sentence without a why: ' + x.t);
    }
    let lastPz = null;
    b.steps.forEach((s, i) => {
      if (s.kind === 'show' && !(s.frames && s.frames.length)) fail(at(i) + ': show without frames');
      if (s.kind === 'tag' || s.kind === 'arch') {
        const conc = s.sentences.filter((x) => x.role === 'conclusion').length;
        if (conc !== 1) fail(at(i) + ': exactly one conclusion');
        if (!s.sentences.some((x) => x.role === 'premise')) fail(at(i) + ': no premise');
        if (s.guided && !s.sentences.some((x) => x.given)) fail(at(i) + ': a guided tag step marks something for you');
      }
      if (s.kind === 'counter') {
        const right = s.options.filter((o) => ACL.isCounter(s.claim, o.v));
        if (right.length !== 1) fail(at(i) + ': exactly one counterexample (found ' + right.length + ')');
        for (const o of s.options) {
          const isC = ACL.isCounter(s.claim, o.v), meets = !!s.claim.if(o.v);
          if (isC && !/breaks|shows|wrong|false/i.test(o.why)) fail(at(i) + ': the counterexample’s feedback should say it breaks the claim: ' + o.t);
          if (!isC && meets && !/fits|can’t refute/i.test(o.why)) fail(at(i) + ': a case that fits the claim should say so: ' + o.t);
          if (!isC && !meets && !/isn’t about|says nothing|isn’t divisible|aren’t all equal/i.test(o.why)) fail(at(i) + ': a case outside the condition should say the claim isn’t about it: ' + o.t);
        }
      }
      if (s.kind === 'pick') { if (s.options.filter((o) => o.ok).length !== 1) fail(at(i) + ': exactly one rewarded option'); }
      if (s.kind === 'arch') {
        // v0.8.1 the Keystone Arch: what each stone does follows from its role; every word written for a stone must say the same role
        const role = { 'a premise': 'premise', 'a remark': 'neither', 'the conclusion': 'conclusion' };
        for (const x of s.sentences) {
          if (!['premise', 'neither', 'conclusion'].includes(x.role)) { fail(at(i) + ': unknown role ' + x.role); continue; }
          if (x.given) continue;
          // the verdict an explanation ends on (“…: a premise.”, “…: a remark.”, “…: the conclusion.”) must be the stone's own role
          const v = x.why && [...x.why.matchAll(/:\s*(a premise|a remark|the conclusion)\b/gi)].pop();
          if (!v) fail(at(i) + ': the explanation should end on its verdict (“: a premise”, “: a remark” or “: the conclusion”): ' + x.t);
          else if (role[v[1].toLowerCase()] !== x.role) fail(at(i) + ': ' + x.t + ' is a ' + x.role + ' but its explanation ends on “' + v[1] + '”');
        }
        if (!s.sentences.some((x) => x.role === 'neither')) fail(at(i) + ': every arch has a remark to pull out');
        if (s.sentences.filter((x) => x.role === 'premise').length < 2) fail(at(i) + ': an arch needs at least two premises, one for each side');
        if (!s.say || !s.lesson || !s.title) fail(at(i) + ': an arch needs what Mira says, a title and a lesson');
        if (s.demo) { const d = s.sentences[s.demo.pull]; if (!d || d.role !== 'premise') fail(at(i) + ': the demonstration pulls a premise (the remark is left for the player)'); if (!s.demo.key || !s.demo.pullSay) fail(at(i) + ': the demonstration says what it is doing'); }
        else if (i === 0) fail(at(i) + ': the first arch demonstrates one move of each kind');
        if (s.guided && !s.sentences.some((x) => x.given && x.role === 'conclusion')) fail(at(i) + ': with help, the keystone is set for you');
      }
      if (s.kind === 'bridge') {
        // every outcome on the bridge is computed; the words written for it must say the same thing
        const fates = s.cases.map((c) => ACL.fate(s.claim, c.v));
        if (fates.filter((f) => f === 'counter').length !== 1) fail(at(i) + ': exactly one traveller brings the bridge down (found ' + fates.filter((f) => f === 'counter').length + ')');
        if (!fates.includes('fits')) fail(at(i) + ': needs a traveller that fits the claim'); if (!fates.includes('outside')) fail(at(i) + ': needs a traveller the claim is not about');
        if (new Set(s.cases.map((c) => c.id)).size !== s.cases.length) fail(at(i) + ': duplicate traveller ids');
        s.cases.forEach((c, j) => {
          if (!c.t || !c.why || !c.draw || !['sparrow', 'bat', 'penguin', 'num', 'shape', 'person'].includes(c.draw.kind)) fail(at(i) + ': traveller ' + c.id + ' needs a name, a why and a drawing');
          if (fates[j] === 'counter' && !/breaks|shows|wrong|false/i.test(c.why)) fail(at(i) + ': the counterexample’s feedback should say it breaks the claim: ' + c.t);
          if (fates[j] === 'fits' && !/fits/i.test(c.why)) fail(at(i) + ': a traveller that fits the claim should say so: ' + c.t);
          if (fates[j] === 'outside' && !/isn’t about|says nothing/i.test(c.why)) fail(at(i) + ': a traveller outside the condition should say the claim isn’t about it: ' + c.t);
          if (fates[j] !== 'outside' && /gate turns/i.test(c.why)) fail(at(i) + ': only a traveller the claim is not about is turned back at the gate: ' + c.t);
        });
        if (!s.claim.t || !s.claim.word || !s.claim.gate || !s.claim.about || !s.brag || !s.lesson || !(s.ask && s.ask.length === 2)) fail(at(i) + ': a bridge needs its claim, gate, two questions and a lesson');
        const qs = s.repairs.map((r) => r.q).sort().join(',');
        if (qs !== 'honest,opposite,same') fail(at(i) + ': the three ways to rebuild are the same claim, the opposite and the honest one (found ' + qs + ')');
        for (const r of s.repairs) {
          const stands = ACL.stands(s.claim, r.q, s.cases);
          if (stands !== (r.q === 'honest')) fail(at(i) + ': only the honest claim may stand: ' + r.t);
          if (!r.t || !r.word || !r.why) fail(at(i) + ': a rebuilt claim needs its text, its first word and a why');
        }
        const R = Object.fromEntries(s.repairs.map((r) => [r.q, r]));
        if (R.same && R.same.t !== s.claim.t) fail(at(i) + ': "the same claim" must be the claim, word for word');
        if (R.opposite && R.honest && (R.opposite.t === s.claim.t || R.honest.t === s.claim.t || R.honest.t === R.opposite.t)) fail(at(i) + ': the rebuilt claims must differ');
        if (R.same && fates[ACL.breaker(s.claim, 'same', s.cases)] !== 'counter') fail(at(i) + ': the same claim must fall to the counterexample');
        if (R.opposite && fates[ACL.breaker(s.claim, 'opposite', s.cases)] !== 'fits') fail(at(i) + ': the opposite claim must fall to a case that fitted the old one');
        if (R.opposite && !/too far/i.test(R.opposite.why)) fail(at(i) + ': the opposite claim’s feedback should say it goes too far');
        if (R.honest && !/^At least one /.test(R.honest.t)) fail(at(i) + ': the honest claim says only that at least one case goes against the old claim');
        if (s.demo) { const d = s.cases.find((c) => c.id === s.demo.send); if (!d || ACL.fate(s.claim, d.v) !== 'fits') fail(at(i) + ': the demonstrated traveller must be one that fits (the demonstration must not give the counterexample away)'); if (s.demo.repair !== 'same' || !s.demo.say || !s.demo.resay) fail(at(i) + ': the demonstration rebuilds on the same claim, and says what it is doing'); }
        else if (i === 0) fail(at(i) + ': the first bridge demonstrates one move of each kind');
      }
      if (s.kind === 'cistern') {
        // v0.8.2 the Cistern: every pour is computed (ACL.pour); every word written for a pour must say what it does
        if (!s.title || !s.say || !s.lesson || !s.t || !(s.ask && s.ask.length === 2)) fail(at(i) + ': a cistern needs a title, what Mira says, a task, two questions and a lesson');
        if (!(s.vessels && s.vessels.length)) { fail(at(i) + ': no vessels'); return; }
        const verdictOf = (why) => (/^Won’t pour: premise (\d) is false here\./.exec(why) || [])[1] ? 'nopour' : /^Holds: /.test(why) ? 'holds' : /^Leaks: /.test(why) ? 'leak' : null;
        s.vessels.forEach((v, vi) => {
          const av = at(i) + ' vessel ' + (vi + 1) + ' (' + v.conclusion + ')';
          if (v.premises.length !== v.f.p.length) fail(av + ': premises and formal premises differ in number');
          for (const t of v.terms) if (!v.badges || !v.badges[t]) fail(av + ': term ' + t + ' has no badge label');
          const consts = LOGIC.consts(v.f.p.concat([v.f.c])), sealed = ACL.sealed(v);
          const check = (sit, kind) => {
            const as = av + ' ' + kind + ' “' + sit.t + '”', r = ACL.pour(v, sit.people);
            for (const c of consts) if (!sit.people[c]) fail(as + ': ' + c + ' must be in every situation');
            for (const [, ts] of Object.entries(sit.people)) for (const t of ts) if (!v.terms.includes(t)) fail(as + ': unknown badge ' + t);
            const said = verdictOf(sit.why || '');
            if (!said) fail(as + ': feedback must start “Won’t pour: premise N is false here.”, “Holds:” or “Leaks:”');
            else if (said !== r.fate) fail(as + ': feedback says ' + said + ' but the pour ' + r.fate);
            else if (r.fate === 'nopour' && +/premise (\d)/.exec(sit.why)[1] !== r.premise + 1) fail(as + ': feedback names premise ' + /premise (\d)/.exec(sit.why)[1] + ' but the first false premise is ' + (r.premise + 1));
            if (r.fate === 'leak' && !/invalid\.$/.test(sit.why.trim())) fail(as + ': a leak’s feedback ends by saying the argument is invalid');
            // a pour that tests the argument must not lean on an empty group: every "all"/"no" premise has someone it is about
            if (r.fate !== 'nopour') for (const p of v.f.p) { const subj = (p.all || p.no || [])[0]; if (subj && !Object.values(sit.people).some((ts) => ts.includes(subj))) fail(as + ': “' + v.premises[v.f.p.indexOf(p)] + '” is true here only because there is no ' + subj); }
            return r;
          };
          const fates = v.tray.map((sit) => check(sit, 'situation').fate);
          if (new Set(v.tray.map((x) => x.id)).size !== v.tray.length) fail(av + ': duplicate situation ids');
          if (!fates.includes('holds') || !fates.includes('nopour')) fail(av + ': the tray needs a situation that holds and one that won’t pour');
          if (sealed) {
            if (fates.includes('leak')) fail(av + ': a valid argument has a leaking situation (the evaluator disagrees)');
            if (!(v.tries && v.tries.length >= 2)) fail(av + ': a sealed vessel needs Mira’s tries at making it leak');
            for (const tr of v.tries || []) { const r = check(tr, 'try'); if (r.fate !== 'nopour') fail(av + ' try “' + tr.t + '”: a try must break a premise'); if (LOGIC.holds(v.f.c, ACL.world(v.terms, tr.people), v.terms)) fail(av + ' try “' + tr.t + '”: a try must make the conclusion false'); }
            if (!v.seal || !/sealed\. Valid/.test(v.seal)) fail(av + ': the seal explanation says “sealed. Valid”');
            if (v.unsound && !/isn’t sound/.test(v.seal || '')) fail(av + ': an unsound vessel’s seal says it isn’t sound');
            if (v.sound && !/: sound\.$/.test(v.seal || '')) fail(av + ': a sound vessel’s seal ends “: sound.”');
          } else {
            if (fates.filter((f) => f === 'leak').length !== 1) fail(av + ': an invalid argument needs exactly one leaking situation in its tray (found ' + fates.filter((f) => f === 'leak').length + ')');
            if (v.tries || v.seal || v.sound || v.unsound) fail(av + ': an invalid argument can’t be sealed or sound');
          }
        });
        if (s.demo) {
          const v0 = s.vessels[0], f = s.demo.pour.map((id) => { const x = v0.tray.find((y) => y.id === id); return x ? ACL.pour(v0, x.people).fate : 'missing'; });
          if (!ACL.sealed(v0)) fail(at(i) + ': the demonstration is on a sealed vessel (it must not give a leak away)');
          if (f.join() !== 'nopour,holds') fail(at(i) + ': the demonstration pours one that won’t pour, then one that holds (found ' + f.join() + ')');
          if (!s.demo.say || !s.demo.resay || !s.demo.sealSay) fail(at(i) + ': the demonstration says what it is doing');
          if (s.vessels.every((v) => ACL.sealed(v))) fail(at(i) + ': after the demonstration, the player finds a leak');
        } else if (i === 0) fail(at(i) + ': the first cistern demonstrates one move of each kind');
      }
      if (s.kind === 'forge') {
        // v0.8.5 the Forge: every verdict computed by PROP/ACL; every word written about a row, a link or a chain must agree
        if (!s.title || !s.say || !s.lesson || !s.t || !s.ask) fail(at(i) + ': a forge step needs a title, what Petra says, a task, a question to ask and a lesson');
        if (!(s.tasks && s.tasks.length)) { fail(at(i) + ': no tasks'); return; }
        const verdict = (why) => (/^Holds: /.test(why) ? 'holds' : /^Snaps: /.test(why) ? 'snaps' : null);
        const lettersOf = (f, out = new Set()) => { if (f.v) out.add(f.v); if (f.not) lettersOf(f.not, out); if (f.if) f.if.forEach((x) => lettersOf(x, out)); return out; };
        const saysNot = (t) => /n’t\b|\bnot\b/.test(t);
        s.tasks.forEach((k, ti) => {
          const ak = at(i) + ' task ' + (ti + 1) + ' (' + k.do + ')', A = k.atoms || s.atoms, N = k.names || s.names;
          if (!A || !N || A.some((a) => !N[a])) { fail(ak + ': every letter needs its sentence'); return; }
          const sents = k.do === 'row' ? [s.link] : k.do === 'turn' ? k.options : k.do === 'same' ? [k.a, k.b] : k.do === 'chain' ? k.p.concat([k.c]) : [];
          for (const x of sents) {
            for (const l of lettersOf(x.f)) if (!A.includes(l)) fail(ak + ': “' + x.t + '” uses a letter (' + l + ') that isn’t listed');
            if (hasNot(x.f) !== saysNot(x.t)) fail(ak + ': “' + x.t + '” and its letters disagree about “not”');
          }
          if (k.do === 'row') {
            const v = PROP.val(s.link.f, k.e) ? 'holds' : 'snaps';
            if (verdict(k.why || '') !== v) fail(ak + ': feedback must start “' + (v === 'holds' ? 'Holds:' : 'Snaps:') + '” (the link ' + v + ' in this row)');
            if (k.demo && !new RegExp('I say it ' + v).test(k.say || '')) fail(ak + ': Petra says first what will happen, and is right');
            if (!PROP.val(s.link.f.if[0], k.e) && !/didn’t happen/.test(k.why)) fail(ak + ': a row with the IF dark says the IF didn’t happen');
          }
          if (k.do === 'turn') {
            const means = ACL.means(k.s), right = k.options.filter((o) => ACL.same(A, o.f, means));
            if (!/ only if /.test(k.s.t)) fail(ak + ': the turn is about an “only if” sentence');
            if (right.length !== 1) fail(ak + ': exactly one link says what the sign says (found ' + right.length + ')');
            if (!PROP.val(means, k.e)) fail(ak + ': the test row must be one the sign allows');
            if (k.options.some((o) => !ACL.same(A, o.f, means) && PROP.val(o.f, k.e))) fail(ak + ': the link turned the wrong way must snap in the test row');
            if (!k.row || !k.why) fail(ak + ': the test row is described and explained');
          }
          if (k.do === 'need') {
            const ans = ACL.need(A, ACL.means(k.s), k.of[0], k.of[1]), lead = { needed: /^Needed, not enough\./, enough: /^Enough, not needed\./, both: /^Both needed and enough\./ }[ans];
            if (!lead || !lead.test((k.whys || {})[ans] || '')) fail(ak + ': the right answer (' + ans + ') must be the one explained as right');
            for (const w of ['needed', 'enough', 'both']) if (!(k.whys || {})[w]) fail(ak + ': the answer “' + w + '” is never explained');
              else if (w !== ans && !new RegExp('\\b' + ans + '\\b', 'i').test(k.whys[w])) fail(ak + ': the wrong answer “' + w + '” must name the right one');
          }
          if (k.do === 'same') {
            if (ACL.same(A, k.a.f, k.b.f) !== /^The same rows/.test(k.why || '')) fail(ak + ': feedback must say whether the two links snap in the same rows');
            if ([k.a, k.b].some((x) => hasNot(x.f)) && !/¬/.test(k.say || '')) fail(ak + ': ¬ is explained where it first appears');
          }
          if (k.do === 'chain') {
            const holds = ACL.chainHolds(k), br = ACL.breakRows(k);
            if (verdict(k.why || '') !== (holds ? 'holds' : 'snaps')) fail(ak + ': feedback must start “' + (holds ? 'Holds:' : 'Snaps:') + '” (the chain ' + (holds ? 'holds' : 'snaps') + ')');
            if (holds !== !br.length) fail(ak + ': the rows and the evaluator disagree');
            if (!holds && br.length !== 1) fail(ak + ': a chain that snaps should break in exactly one row (found ' + br.length + ')');
            if (!k.name) fail(ak + ': the shape is named once the chain is settled');
            for (const x of k.p) if (/ only if /.test(x.t) !== !!x.only) fail(ak + ': “' + x.t + '”: an “only if” premise is marked, and only that');
            if (k.demo && !new RegExp('I say (this chain|it) ' + (holds ? 'holds' : 'snaps')).test(k.say || '')) fail(ak + ': Petra says first what will happen, and is right');
          }
        });
        // SHOW: Petra never tests the player's own row
        const demoRows = s.tasks.filter((k) => k.demo && k.do === 'row').map((k) => JSON.stringify(k.e));
        for (const k of s.tasks.filter((x) => !x.demo && x.do === 'row')) if (demoRows.includes(JSON.stringify(k.e))) fail(at(i) + ': the demonstration gives the player’s row away');
        if (i === 0 && !s.tasks.some((k) => !k.demo)) fail(at(i) + ': after the demonstration, the player tests a row');
        // the player's chains in a step include one that holds and one that snaps, so the answer is never always the same
        const mine = s.tasks.filter((k) => k.do === 'chain' && !k.demo);
        if (mine.length && new Set(mine.map((k) => ACL.chainHolds(k))).size < 2) fail(at(i) + ': the player’s chains need one that holds and one that snaps');
      }
      if (s.kind === 'valid') for (const it of s.items) {
        const v = LOGIC.valid(it.terms, it.f.p, it.f.c);
        const says = /\bInvalid\b/.test(it.why) ? false : /\bValid\b/.test(it.why) ? true : null;
        if (says === null) fail(at(i) + ': feedback must say Valid or Invalid: ' + it.conclusion);
        else if (says !== v) fail(at(i) + ': feedback says ' + (says ? 'Valid' : 'Invalid') + ' but the argument is ' + (v ? 'valid' : 'invalid') + ': ' + it.conclusion);
        if (it.premises.length !== it.f.p.length) fail(at(i) + ': premises and formal premises differ in number');
      }
      if (s.kind === 'world') {
        if (LOGIC.valid(s.terms, s.f.p, s.f.c)) fail(at(i) + ': the argument must be invalid');
        const right = s.options.filter((o) => ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people));
        if (right.length !== 1) fail(at(i) + ': exactly one situation shows it invalid (found ' + right.length + ')');
        for (const o of s.options) if (ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people) !== /invalid\.?$/i.test(o.why.trim()) && ACL.breaksArgument(s.terms, s.f.p, s.f.c, o.people)) fail(at(i) + ': the right situation’s feedback must end by saying the argument is invalid');
      }
      if (s.kind === 'demo' || s.kind === 'grid') {
        const pz = s.puzzle === 'same' ? lastPz : s.puzzle; if (!pz) { fail(at(i) + ': no puzzle'); return; } lastPz = pz;
        const n = ACL.solutions(pz).length; if (n !== 1) fail(at(i) + ': the puzzle must have exactly one solution (has ' + n + ')');
        for (const c of pz.clues) if (!c.t) fail(at(i) + ': clue without text');
        // in the puzzles the player solves, every clue is needed: dropping it allows more than one arrangement
        if (s.kind === 'grid') pz.clues.forEach((c, j) => { const rest = Object.assign({}, pz, { clues: pz.clues.filter((_, k) => k !== j) }); if (ACL.solutions(rest).length === 1) fail(at(i) + ': clue ' + (j + 1) + ' isn’t needed'); });
        if (s.kind === 'demo') {
          if (s.narration.length !== pz.clues.length) fail(at(i) + ': one narration line per clue');
          s.expect.forEach((ex, j) => { const poss = ACL.possible(pz, j + 1); for (const [p, seats] of Object.entries(ex)) if (JSON.stringify(poss[p]) !== JSON.stringify(seats)) fail(at(i) + ': after clue ' + (j + 1) + ' the grid for ' + p + ' is ' + poss[p] + ', the narration says ' + seats); });
        }
        if (s.kind === 'grid' && !s.solve) {
          const a = ACL.possible(pz, s.given), b = ACL.possible(pz, s.target);
          if (JSON.stringify(a) === JSON.stringify(b)) fail(at(i) + ': the step asks for nothing new');
        }
        if (s.kind === 'grid' && s.solve && s.given) {
          const a = ACL.possible(pz, s.given); if (pz.people.every((p) => a[p].length === 1)) fail(at(i) + ': already solved before the player starts');
        }
      }
    });
  }
  // ---------- the Strawman Theatre (v0.7.2) ----------
  const TH = ACADEMY.THEATRE;
  if (!TH) { fail('no Strawman Theatre'); return P; }
  const norm = (x) => String(x).toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const has = (hay, needle) => (' ' + norm(hay) + ' ').includes(' ' + norm(needle) + ' ');
  if (TH.scenes.map((x) => x.stage).join() !== 'show,guide,practice,apply') fail('theatre scenes must go show, guide, practice, apply');
  if (!ACADEMY.CARDS.some((c) => c.id === TH.card)) fail('theatre card missing');
  if (!ACADEMY.SKILLS[TH.skill]) fail('theatre skill missing');
  const acts = {};
  TH.scenes.forEach((sc, si) => {
    const at = 'theatre scene ' + (si + 1) + ' (' + sc.id + ')', A = acts[sc.stage] = new Set();
    if (!sc.claim || !TH.looks[sc.a] || !TH.looks[sc.b] || sc.a === sc.b) fail(at + ': needs a claim and two different actors');
    for (const k of ['big', 'real', 'bigText', 'realText']) if (!sc.prop || !sc.prop[k]) fail(at + ': prop needs ' + k);
    // the distortion: words the claimant never said; the fair words in it must be the claimant's own
    const strawLines = sc.lines ? sc.lines.filter((l) => l.straw) : [{ t: sc.straw.map((t) => t.w).join(' '), tokens: sc.straw }];
    const toks = strawLines.flatMap((l) => l.tokens || []);
    if (!toks.some((t) => t.bad)) fail(at + ': the strawman needs at least one twisted phrase');
    for (const t of toks) {
      if (t.bad && has(sc.claim, t.w)) fail(at + ': "' + t.w + '" is marked as never said, but the claim says it');
      if (t.fair && !has(sc.claim, t.w)) fail(at + ': "' + t.w + '" is marked as fair, but the claim never says it');
      if (t.bad && !sc.lines && !t.why) fail(at + ': twisted phrase without a why: ' + t.w);
    }
    if (!sc.lines) { A.add('spot'); if (toks.some((t) => t.fair) && !sc.fairWhy) fail(at + ': fair words need fairWhy'); }
    // the honest side: no twisted phrase in it
    const honestTexts = sc.lines ? sc.lines.filter((l) => !l.straw).map((l) => l.t) : [sc.honest];
    for (const h of honestTexts) for (const t of toks) if (t.bad && has(h, t.w)) fail(at + ': the honest objection repeats the distortion "' + t.w + '"');
    // the fair answer: the restatement's pieces are the claimant's own words; the last gap is an honest objection
    const R = sc.rebuild, slots = R.frame.filter((x) => typeof x === 'number'), last = Math.max(...slots);
    if (slots.slice().sort().join() !== slots.map((_, i) => i).join()) fail(at + ': gaps must be numbered 0..n-1 once each');
    for (const sI of slots) if (!R.pieces.some((p) => p.ok === sI)) fail(at + ': gap ' + sI + ' has no right piece');
    for (const p of R.pieces) {
      if (p.ok == null) { if (!p.why) fail(at + ': wrong piece without a why: ' + p.t); if (has(sc.claim, p.t)) fail(at + ': wrong piece "' + p.t + '" is actually in the claim'); continue; }
      if (p.ok < last && !has(sc.claim, p.t)) fail(at + ': restatement piece "' + p.t + '" is not in ' + sc.a + '\'s claim');
      if (p.ok === last && !honestTexts.some((h) => has(h, p.t))) fail(at + ': objection piece "' + p.t + '" does not come from an honest objection');
      if (p.ok === last && has(sc.claim, p.t)) fail(at + ': objection piece "' + p.t + '" just repeats the claim');
    }
    A.add('rebuild'); A.add('objection');
    // sorting honest disagreement from strawman
    const L = sc.lines || sc.sort || [];
    if (L.length) {
      A.add('sort');
      if (!L.some((l) => l.straw) || !L.some((l) => !l.straw)) fail(at + ': sorting needs both a strawman and an honest line');
      for (const l of L) {
        if (!l.why) fail(at + ': sort line without a why');
        const twisted = toks.some((t) => t.bad && has(l.t, t.w));
        if (l.straw && !twisted) fail(at + ': a strawman line must contain a twisted phrase: ' + l.t);
        if (!l.straw && twisted) fail(at + ': an honest line contains a twisted phrase: ' + l.t);
      }
    }
    if (sc.stage === 'show' && (!sc.demo || sc.demo.length !== 5)) fail(at + ': SHOW needs five demonstration captions');
    if ((sc.stage === 'guide' || sc.stage === 'practice') && !sc.hint) fail(at + ': needs a hint');
    if (sc.stage === 'guide' && (!R.slotHints || R.slotHints.length !== slots.length)) fail(at + ': GUIDE labels every gap');
  });
  // nothing first appears in the final scene: everything APPLY asks you to do was shown, and done with help
  for (const x of acts.apply || []) {
    if (!(acts.show || new Set()).has(x)) fail('theatre: "' + x + '" is in the final scene but not shown first');
    if (!(acts.guide || new Set()).has(x)) fail('theatre: "' + x + '" is never practised with help before the final scene');
  }
  return P;
}

const base = load(); const problems = check(base);
if (process.argv.includes('--mutate')) {
  if (problems.length) { console.log('base content already fails:\n' + problems.join('\n')); process.exit(1); }
  const W = (A) => A.ACADEMY.WORKSHOPS;
  const muts = [
    ['a bridge with no traveller that can bring it down', (A) => { W(A).argument.benches[1].steps[1].cases[3].v = 8; }],
    ['a traveller whose feedback says it fits when it breaks the claim', (A) => { const c = W(A).argument.benches[1].steps[2].cases; c[3].why = c[0].why; }],
    ['a rebuilt claim offered as honest that can still fall', (A) => { W(A).argument.benches[1].steps[3].repairs[2].q = 'opposite'; }],
    ['an "opposite" claim that is really the same claim', (A) => { const st = W(A).argument.benches[1].steps[0]; st.repairs[1].t = st.claim.t; }],
    ['a demonstration that gives the counterexample away', (A) => { W(A).argument.benches[1].steps[0].demo.send = 'penguin'; }],
    ['a traveller outside the claim that is let onto the bridge', (A) => { W(A).argument.benches[1].steps[3].cases[0].v = { docks: true, reads: true }; }],
    // v0.8.2: the validity bench became the Cistern; these two replace the worksheet's two mutations (same mistakes, new data)
    ['a pour whose feedback says it holds when it leaks', (A) => { const t = W(A).argument.benches[3].steps[1].vessels[1].tray; t[1].why = t[0].why; }],
    ['a valid argument offered as one that leaks', (A) => { W(A).argument.benches[3].steps[3].vessels[0].f.c = { some: ['dreamer', 'sailor'] }; }],
    ['a won’t-pour that names the wrong premise', (A) => { const x = W(A).argument.benches[3].steps[1].vessels[0].tray[2]; x.why = x.why.replace('premise 2', 'premise 1'); }],
    ['a leak that leans on an empty group (no poets at all)', (A) => { W(A).argument.benches[3].steps[3].vessels[0].tray[1].people = { Bo: ['dreamer', 'sailor'] }; }],
    ['a seal try that leaves the conclusion true', (A) => { W(A).argument.benches[3].steps[1].vessels[0].tries[1].people = { Ember: ['green'] }; }],
    ['a demonstration that pours only situations that hold', (A) => { W(A).argument.benches[3].steps[0].demo.pour = ['pretend', 'pretend']; }],
    ['a puzzle with a clue removed (two solutions)', (A) => { W(A).deduction.benches[0].steps[3].puzzle.clues.pop(); }],
    ['a demo narration that disagrees with the grid', (A) => { W(A).deduction.benches[0].steps[0].expect[1] = { Ana: [1] }; }],
    ['two rewarded strawman replies', (A) => { W(A).argument.benches[2].steps[1].options.forEach((o) => { o.ok = true; }); }],
    ['a bench that skips SHOW', (A) => { W(A).argument.benches[0].steps.shift(); }],
    ['two conclusions in one argument', (A) => { W(A).argument.benches[0].steps[2].sentences.forEach((x) => { x.role = 'conclusion'; }); }],
    ['Socrates talking for three lines before he asks anything', (A) => { A.NODES['ac.soc.0'].next = 'ac.soc.6'; }],
    ['a wrong first answer to Socrates that is let through', (A) => { A.NODES['ac.soc.1b'].next = 'ac.soc.6'; }],
    ['a broken dialogue link', (A) => { A.NODES['ac.soc.6'].next = 'ac.soc.missing'; }],
    ['a remark that first appears in the final step (the v0.7.0 gap)', (A) => { const st = W(A).argument.benches[0].steps; for (const j of [0, 1, 2]) { st[j].sentences = st[j].sentences.filter((x) => x.role !== 'neither'); } }],
    ['a remark shown but never practised with help', (A) => { const st = W(A).argument.benches[0].steps; st[1].sentences = st[1].sentences.filter((x) => x.role !== 'neither'); }],
    ['an arch demonstration that pulls the remark itself', (A) => { const st = W(A).argument.benches[0].steps[0]; st.demo.pull = st.sentences.findIndex((x) => x.role === 'neither'); }],
    ['a premise whose explanation calls it a remark', (A) => { const x = W(A).argument.benches[0].steps[2].sentences.find((y) => y.role === 'premise'); x.why = 'It looks like a reason, but it holds nothing up: a remark.'; }],
    ['an arch with only one premise', (A) => { const st = W(A).argument.benches[0].steps[3]; st.sentences = st.sentences.filter((x, j) => x.role !== 'premise' || j === 2); }],
    ['a clue type first used in the final puzzle', (A) => { W(A).deduction.benches[0].steps[0].puzzle.clues = W(A).deduction.benches[0].steps[0].puzzle.clues.filter((c) => !c.notNextTo); }],
    ['a second Socrates scene that rewards the redefinition', (A) => { A.NODES['ac.sf.5'].ch[1].why.tone = 'good'; }],
    ['a hidden find that blocks the path', (A) => { A.ACADEMY.ents.find((e) => e.id === 'heap').solid = true; }],
    ['a theatre restatement piece the claimant never said', (A) => { A.ACADEMY.THEATRE.scenes[1].rebuild.pieces[1].t = 'two hours later'; }],
    ['a theatre objection that is really the distortion', (A) => { const p = A.ACADEMY.THEATRE.scenes[2].rebuild.pieces.find((x) => x.ok === 3); p.t = 'buckets of water'; }],
    ['words the claimant did say, marked as never said', (A) => { A.ACADEMY.THEATRE.scenes[1].straw[1].bad = true; }],
    ['an honest line that repeats the strawman', (A) => { A.ACADEMY.THEATRE.scenes[3].lines[0].t += ' So you want us to quit school!'; }],
    ['a final scene with no honest disagreement', (A) => { A.ACADEMY.THEATRE.scenes[3].lines.forEach((l) => { l.straw = true; }); }],
    ['sorting never practised with help before the final scene', (A) => { delete A.ACADEMY.THEATRE.scenes[1].sort; }],
    ['a visible clue that names the lantern', (A) => { A.NODES['ac.cat'].t = 'Raise your lantern near the wall.'; }],
    // v0.8.5 the Symbolic Logic Forge
    ['a forge row whose feedback says it holds when the link snaps', (A) => { const t = W(A).forge.benches[0].steps[0].tasks; t[1].why = t[0].why; }],
    ['Petra’s demonstration testing the player’s own row', (A) => { W(A).forge.benches[0].steps[0].tasks[2].e = { P: false, F: false }; }],
    ['an “only if” turned the wrong way round', (A) => { W(A).forge.benches[0].steps[1].tasks[0].s.only = ['B', 'D']; }],
    ['needed-or-enough explained the wrong way', (A) => { const w = W(A).forge.benches[0].steps[1].tasks[1].whys; w.needed = w.enough; }],
    ['¬ used without being explained', (A) => { delete W(A).forge.benches[0].steps[1].tasks[2].say; }],
    ['a chain that snaps whose feedback says it holds', (A) => { const t = W(A).forge.benches[0].steps[2].tasks; t[2].why = t[3].why; }],
    ['a chain whose letters drop a “not” its words say', (A) => { W(A).forge.benches[0].steps[2].tasks[3].c.f = A.FV('C'); }],
    ['an “only if” premise that isn’t marked', (A) => { delete W(A).forge.benches[0].steps[3].tasks[0].p[0].only; }],
    ['a snapping chain never shown before the final step', (A) => { W(A).forge.benches[0].steps[2].tasks.splice(1, 1); }],
    ['a step whose chains all hold', (A) => { const t = W(A).forge.benches[0].steps[3].tasks; t[1] = t[0]; }],
  ];
  let caught = 0;
  for (const [name, m] of muts) { const A = load(); m(A); const p = check(A); console.log((p.length ? 'caught  ' : 'MISSED  ') + name + (p.length ? '  (' + p[0] + ')' : '')); if (p.length) caught++; }
  console.log(caught === muts.length ? 'ACADEMY MUTATIONS ALL CAUGHT | ' + caught : 'ACADEMY MUTATIONS MISSED ' + (muts.length - caught));
  process.exit(caught === muts.length ? 0 : 1);
}
if (problems.length) { console.log('ACADEMY CONTENT PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
const A = base.ACADEMY, steps = Object.values(A.WORKSHOPS).flatMap((W) => W.benches.flatMap((b) => b.steps));
console.log('ACADEMY CONTENT CHECKS OK | benches ' + Object.values(A.WORKSHOPS).reduce((n, W) => n + W.benches.length, 0) + ' | steps ' + steps.length + ' | cards ' + A.CARDS.length + ' | dialogue nodes ' + Object.keys(base.NODES).filter((k) => k.startsWith('ac.')).length);
