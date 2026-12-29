/* Lantern of Reason — Mission 6: The Academy Fire
   The burned Archive and its courtyard. Eudora is alive and hiding, sure the Clamor set the fire. Steward Mabry's log says the oil
   was moved to the cellar days before and blames Ione's lamp. The Inquiry reopens. Core lessons: weigh a source (when written, by whom,
   with what stake, can it be checked), independent corroboration, list every explanation that fits, look hardest for evidence against
   the account you favor, and correct someone you admire with evidence rather than scorn.
   The two boards are graded by exact rules in content.js (LOGIC.right: 'sources' and 'fits'). */

Object.assign(SPEAKERS, {
  mabry: { n: 'Steward Mabry', c: '#c8b0a0' },
  eudora: { n: 'Master Eudora', c: '#f3dfa8' },
  warden: { n: 'Warden Brede', c: '#e09070' },
  tull: { n: 'Tull, of the Night Watch', c: '#a0b0c0' },
});

Object.assign(CLUES, {
  f_ink: { name: 'The ink in the Steward’s log', short: 'The fire week’s entries ("oil moved to the cellar") are written over a scorch mark. They went on after the fire.',
    text: 'The Steward’s log says the oil was moved from the north stair to the cellar three days before the fire, and that every lamp was out at the ninth bell. Under the lantern, the ink of that week’s entries runs over a scorch mark at the page’s edge. Ink that crosses a scorch went on after the scorch. That dates the writing, not the thing it describes.',
    bears: [['The Steward’s log', 'written after the fire, not at the time'], ['"The oil was moved"', 'only the log says so']] },
  f_warden2: { name: 'The Fire Warden’s report', short: 'Deepest charring at the foot of the north stair; the stair drew the fire up like a chimney. The stair window’s glass lay on the street outside; none lay inside the stair.',
    text: 'Warden Brede’s report on the Archive fire: the deepest charring is at the foot of the north stair, where the fire began; the stair drew it upward like a chimney. The glass of the stair window lay on the street outside. She found none inside the stair.',
    bears: [['Where the fire began', 'the foot of the north stair'], ['A torch thrown in through the window', 'no glass lay inside the stair; it was on the street']] },
  f_lantern: { name: 'The Steward’s lantern', short: 'Found at the foot of the north stair: a lantern, glass cracked, with the Steward’s office mark on its base.',
    text: 'Warden Brede found a lantern at the foot of the north stair, its glass cracked, the Steward’s office mark stamped on its base. She kept it.',
    bears: [['Who was at the foot of the stair', 'the Steward’s lantern was'], ['How the fire could have started', 'a lantern among the oil']] },
  f_watch: { name: 'The Night Watch log', short: 'Tull: the Clamor crowd left the Archive gate by the eighth bell. Gate quiet after. Smoke from the north stair at the tenth.',
    text: 'Tull’s Night Watch log: "Clamor crowd at the Archive gate from dusk. Dispersed by the eighth bell. Gate quiet. Clear night. Smoke from the north stair, tenth bell; bell rung."',
    bears: [['"The Clamor burned it"', 'the Watch log has them gone from the gate two bells before the smoke'], ['A source with no stake in the Clamor', 'Tull has no love for them']] },
  f_roll: { name: 'The Civic Renewal roll', short: 'Hale’s hall roll: forty names, present from the eighth bell to the eleventh, the night of the fire.',
    text: 'The Civic Renewal’s attendance roll for the night of the fire: forty names, present at the hall from the eighth bell to the eleventh. Kept by Hale’s own hall-keeper.',
    bears: [['"The Clamor burned it"', 'they say they were at their hall'], ['How far to trust it', 'it is their own record']] },
  f_eudora: { name: 'Eudora’s account', short: 'Eudora signed in at the ninth bell to move the oil herself; all twelve jars were still in the stair. Near the tenth, smoke on the stair; the window burst; she ran.',
    text: 'Eudora signed into the Archive at the ninth bell to move the oil herself, because the Steward never had; all twelve jars were still in the north stair. She went up to her study first. When she came down, near the tenth bell, there was smoke on the stair. The window over it burst, and she ran. She was sure a Clamor torch had come through it.',
    bears: [['"The oil was moved to the cellar"', 'it was still in the stair at the ninth bell'], ['"The Clamor threw a torch"', 'her belief, not something she saw']] },
  f_register: { name: 'The night register (Ione’s catalogue copy)', short: 'Ione out at the ninth bell. Steward Mabry: in at the eighth, no time out. Eudora: in at the ninth, no time out.',
    text: 'Ione’s catalogue copy of the Archive’s night register, made after the Temple doors opened: Ione, in at the sixth bell, out at the ninth. Master Sallow, seventh to eighth. Steward Mabry, in at the eighth, no time out. Master Eudora, in at the ninth, no time out.',
    bears: [['"The archivist was last to leave"', 'the Steward and Eudora were in after her'], ['Who was inside near the end', 'the Steward signed no time out']] },
});
const F_ORDER = ['f_ink', 'f_warden2', 'f_lantern', 'f_watch', 'f_roll', 'f_eudora', 'f_register'];

Object.assign(NOTES, {
  reliable: { kind: 'Move', title: 'Weigh a source',
    body: 'When was it written, by whom, with what at stake, and can it be checked against something else? A record written after the fact, by someone with a reason to tidy it, counts for less than it looks.' },
  independent: { kind: 'Move', title: 'Two sources, or one?',
    body: 'Two sources that got their story from the same place are one source said twice. Corroboration counts when the sources are independent: each learned it for themselves, by different routes. A shared interest is a different matter. It can make sources less reliable, so weigh it, but people who each saw something for themselves are still two sources.' },
  alternatives: { kind: 'Move', title: 'List what else fits',
    body: 'Before settling on an explanation, list every account that fits what you know. If two accounts both fit, the evidence can’t choose between them yet. Look for something one predicts and the other doesn’t.' },
  against: { kind: 'Move', title: 'Look hardest at what you want to be true',
    body: 'Ask what would show you were wrong, and go and look for it. The account you favor needs that check most. Changing your mind in public is not losing; it is the point.' },
});
notesFrom(6, 'reliable', 'independent', 'alternatives', 'against');

const fh = (id) => G.has(id), ff = (k) => G.f(k);
const LOG_LANTERN = { words: ['neat and even'], note: 'Under the lantern, the ink of this week’s entries runs over a scorch mark at the page’s edge. Ink that crosses a scorch went on after it.' };

Object.assign(NODES, {
  /* arrival */
  'm6.intro.1': { sp: 'oren', t: 'The Archive. I haven’t been inside since. ...Eudora wrote that note after the fire, {name}. She’s somewhere close.', next: 'm6.intro.2' },
  'm6.intro.2': { sp: 'oren', t: 'Proctor Wyn is reopening the Inquiry in the courtyard tonight. The Steward’s office is in the ruins, east side. The Fire Warden’s post is west, Vale Books east. Tull of the Watch is at the gate.', fx: () => G.set('introDone'), end: true },

  /* Proctor Wyn */
  'm6.wyn.1': { sp: 'wyn', t: 'You again, and glad of it. The Inquiry reopens tonight with one question: how did the Archive fire start, and who is answerable? The Steward will speak from his log. Master Sallow insists on speaking too.', fx: () => G.set('metWyn6'), next: 'm6.wyn.hub' },
  'm6.wyn.hub': { sp: 'wyn', t: 'The Inquiry sits when you’re ready.',
    ch: [
      { id: 'ready', t: 'I’m ready. Open the Inquiry.', go: 'm6.wyn.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm6.wyn.confirm': { sp: 'narr', t: () => 'Once the Inquiry sits, there’s no more looking around.' + (ff('foundEudora') && !ff('eudoraTestifies') ? ' Eudora won’t be there unless she agrees to come.' : '') + ' Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Open the Inquiry.', go: 'm6.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  /* Steward Mabry and his log */
  'm6.mabry.1': { sp: 'mabry', t: 'Steward Mabry. My log is in my office, if you care to read it. Everything in order. The oil went to the cellar days before. The archivist left a lamp burning; that is the beginning and end of it.', fx: () => G.set('metMabry'), next: 'm6.mabry.hub' },
  'm6.mabry.hub': { sp: 'mabry', t: 'Well?',
    ch: [
      { id: 'when', if: () => !ff('askedWhen'), t: 'When did you write that week’s entries?', go: 'm6.mabry.w' },
      { id: 'leave', t: 'I’ll read it.', go: null },
    ] },
  'm6.mabry.w': { sp: 'mabry', t: 'Each day, as is proper. What a question.', fx: () => G.set('askedWhen'), next: 'm6.mabry.hub' },
  'm6.log': { sp: 'register', t: 'THE STEWARD’S LOG, the week of the fire. "Third day before: twelve jars of oil moved from the north stair to the cellar. Night of the fire, ninth bell: round made; every lamp out." Five entries, neat and even.',
    lantern: LOG_LANTERN,
    ch: [
      { id: 'ink', lan: true, if: () => !fh('f_ink'), t: 'The ink runs over the scorch.', go: 'm6.log.ink' },
      { id: 'leave', t: 'Close the log.', go: null },
    ] },
  'm6.log.ink': { sp: 'oren', t: 'Written over the burn. So he wrote it after the fire. "Each day, as is proper."', fx: () => { G.clue('f_ink'); G.note('reliable', 'Steward Mabry’s log said the oil was moved days before the fire. Its ink ran over a scorch mark: the entries were written after the fire, so the log is not a record made at the time. That dates the writing, not the event it describes.'); }, end: true },
  'm6.office': { sp: 'narr', t: 'The Steward’s office survived the worst of it. Soot on every shelf.', end: true },

  /* the north stair */
  'm6.stair': { sp: 'narr', t: 'The north stair, or what’s left of it: charred black at the foot, the char thinning as it climbs. The window above is an empty frame.', next: 'm6.stair2' },
  'm6.stair2': { sp: 'oren', t: 'The jars stood right here. Ione saw them at the eighth bell.', end: true },

  /* Warden Brede */
  'm6.warden.1': { sp: 'warden', t: 'Asha Brede, Fire Warden. I warned the Treasury about oil in paper buildings, and in stairs above all. Nobody listened. Now everyone wants my report.', fx: () => G.set('metWarden'), next: 'm6.warden.hub' },
  'm6.warden.hub': { sp: 'warden', t: 'What do you need?',
    ch: [
      { id: 'report', if: () => !fh('f_warden2'), t: 'Where did the fire start?', go: 'm6.warden.r' },
      { id: 'found', if: () => fh('f_warden2') && !fh('f_lantern'), t: 'Did you find anything at the foot of the stair?', go: 'm6.warden.l' },
      { id: 'board', if: () => fh('f_warden2') && fh('f_lantern') && !ff('fitsDone'), t: 'Which explanations fit what you found?', go: 'm6.warden.b' },
      { id: 'leave', t: 'Thank you, Warden.', go: null },
    ] },
  'm6.warden.r': { sp: 'warden', t: 'Foot of the north stair. Deepest char there, thinning as it climbs: the stair drew it up like a chimney. And the stair window’s glass was on the street, outside. None of it inside the stair.', fx: () => G.clue('f_warden2'), next: 'm6.warden.hub' },
  'm6.warden.l': { sp: 'warden', t: 'A lantern, glass cracked, lying among what was left of the jars. The Steward’s office mark is on its base. I kept it.', fx: () => G.clue('f_lantern'), next: 'm6.warden.hub' },
  'm6.warden.b': { sp: 'warden', t: 'I chalk every account on my board, and cross out the ones the evidence rules out. Try it.', fx: () => G.openLogic('fits'), end: true },

  /* Tull, the Night Watch */
  'm6.tull.1': { sp: 'tull', t: 'Tull, Night Watch. The Clamor lot were at the Archive gate from dusk, shouting. Gone by the eighth bell, every one. Gate quiet after, clear night. I saw smoke from the north stair at the tenth and rang the bell. It’s all in my log. And no, I don’t love the Clamor.', fx: () => G.clue('f_watch'), end: true },

  /* Councilor Hale */
  'm6.hale.1': { sp: 'hale', t: 'Student. They’re saying it was us again. We were at our hall from the eighth bell to the eleventh. Forty names on the roll. Read it.', fx: () => { G.set('metHale6'); G.clue('f_roll'); },
    ch: [
      { id: 'check', t: 'It’s your own roll. Can anyone without a stake confirm it?', go: 'm6.hale.c',
        why: { tone: 'good', t: 'Not an accusation: a roll kept by Hale’s own people needs a check from someone who doesn’t share his stake.' } },
      { id: 'trust', t: 'I believe you.', go: 'm6.hale.t',
        why: { tone: 'ok', t: 'He may well be telling the truth. But his own roll is his own word; a source without a stake would make it count.' } },
    ] },
  'm6.hale.c': { sp: 'hale', t: 'Ask the Watch. Tull doesn’t love us. If he says we were gone, we were gone.', end: true },
  'm6.hale.t': { sp: 'hale', t: 'Kind of you. The Academy won’t.', end: true },
  'm6.hale.idle': { sp: 'hale', t: 'Forty names. Check them if you like.', end: true },

  /* Ione and the sources board */
  'm6.ione.1': { sp: 'ione', t: '{name}. Here: my catalogue copy of the night register, made once the Temple doors were open. In the Archive we never took one source for anything. Two, and independent, or it went in the catalogue as "uncertain."', fx: () => { G.set('metIone6'); G.clue('f_register'); }, next: 'm6.ione.hub' },
  'm6.ione.hub': { sp: 'ione', t: 'Anything else?',
    ch: [
      { id: 'sources', if: () => !ff('sourcesDone'), t: 'What makes two sources independent?', go: 'm6.ione.s' },
      { id: 'leave', t: 'Thank you, Ione.', go: null },
    ] },
  'm6.ione.s': { sp: 'ione', t: 'Here’s the question the Inquiry will ask: did a Clamor torch come through that window? Sort the pairs for me.', fx: () => G.openLogic('sources'), end: true },

  /* Ines Vale, and finding Eudora */
  'm6.ines.1': { sp: 'ines', t: 'Ines Vale. You want Eudora. I had a note from her, and I won’t say where she is to just anyone.', fx: () => G.set('metInes6'), next: 'm6.ines.q' },
  'm6.ines.q': { sp: 'ines', t: 'Answer as she taught you, then. Does "all who entered were masters" tell you that anyone entered?',
    ch: [
      { id: 'none', t: 'No. "All" doesn’t promise that anyone is there.', go: 'm6.ines.f', fx: () => G.set('foundEudora') },
      { id: 'yes', t: 'Yes. "All" means everyone who entered.', go: 'm6.ines.wrong' },
      { id: 'some', t: 'Only that some masters entered.', go: 'm6.ines.wrong' },
    ] },
  'm6.ines.wrong': { sp: 'ines', t: 'That isn’t what she taught. Come back when you’ve thought about what "all" does and doesn’t promise.', end: true },
  'm6.ines.f': { sp: 'ines', t: 'She’s in my back room. Go gently. She hasn’t slept in weeks.', end: true },
  'm6.ines.found': { sp: 'ines', t: 'She’s through there. Go gently.', end: true },

  /* Eudora */
  'm6.eudora.1': { sp: 'eudora', t: '{name}. You found me. Of course you did. ...Sit. I have a great deal to say, and most of it is "I was afraid."', fx: () => G.set('metEudora'), next: 'm6.eudora.2' },
  'm6.eudora.2': { sp: 'eudora', t: 'I signed in at the ninth bell to move the oil myself; the Steward never had. The jars were still there, all twelve; I could smell the oil. I went up to my study first. When I came down, near the tenth, there was smoke on the stair. The window burst, and I ran. The Clamor had been at the gate all evening. A torch through that window. I am sure of it.', fx: () => G.clue('f_eudora'), next: 'm6.eudora.hub' },
  'm6.eudora.hub': { sp: 'eudora', t: () => ff('eudoraRevised') ? 'Ask me anything. I’m listening better than I was.' : 'Ask me what you like. But I am sure of it.',
    lantern: { words: ['I am sure of it'], note: 'Being sure is a feeling. What did she actually see: smoke, a burst window, her own fear?' },
    ch: [
      { id: 'change', if: () => !ff('askedChange') && !ff('eudoraRevised'), t: 'What would change your mind?', go: 'm6.eudora.c',
        fx: () => G.note('against', 'You asked Eudora what would show she was wrong about the Clamor. She told you exactly what to look for.'),
        why: { tone: 'good', t: 'The question she taught you to ask of everyone else. She answered it honestly.' } },
      { id: 'evidence', if: () => !ff('eudoraRevised') && (fh('f_warden2') || fh('f_watch')), t: 'Master, the evidence doesn’t fit a torch.', go: () => fh('f_warden2') && fh('f_watch') ? 'm6.eudora.ev' : 'm6.eudora.half' },
      { id: 'lan', lan: true, if: () => !ff('eudoraRevised') && !ff('eudoraSeen'), t: 'What did you actually see, Master? Not what you think happened.', go: 'm6.eudora.s',
        why: { tone: 'good', t: 'You separated what she saw from what she concluded. Smoke and a burst window are what she saw; the torch was her conclusion.' } },
      { id: 'defer', if: () => !ff('eudoraRevised') && !G.picked('m6.eudora.hub', 'defer'), t: 'You were there, Master. If you’re sure, you must be right.', go: 'm6.eudora.hub', fx: () => G.bond(-1),
        why: { tone: 'bad', t: 'She was there for smoke, a burst window and her own fear. Being there doesn’t make her a witness to a torch, and she taught you that.' } },
      { id: 'blunt', if: () => !ff('eudoraRevised') && !ff('bluntSaid'), t: 'You blamed the Clamor because you were afraid of them.', go: 'm6.eudora.b', fx: () => G.set('bluntSaid'),
        why: { tone: 'ok', t: 'Maybe true. But it’s about her, not about the evidence. Show her the glass and the Watch log, and she can check for herself.' } },
      { id: 'testify', if: () => ff('eudoraRevised') && !ff('eudoraTestifies'), t: 'Will you tell the Inquiry what you’ve told me?', go: 'm6.eudora.t' },
      { id: 'leave', t: 'Rest, Master. I’ll be back.', go: null },
    ] },
  'm6.eudora.c': { sp: 'eudora', t: 'If the stair window’s glass lay inside, on the stair, I would say something came through it. If it lay outside, on the street... and if the crowd had gone before the smoke... then I had no ground to be sure.', fx: () => G.set('askedChange'), next: 'm6.eudora.hub' },
  'm6.eudora.s': { sp: 'eudora', t: 'Smoke on the stair. The window bursting. Shouting at the gate earlier, hours earlier. ...I didn’t see a torch. I saw a window break and I knew who to blame.', fx: () => G.set('eudoraSeen'), next: 'm6.eudora.hub' },
  'm6.eudora.half': { sp: 'eudora', t: () => (fh('f_warden2') ? 'The glass lay outside. That counts against a torch coming in, though it doesn’t settle every way a window can break.' : 'The crowd was gone by the eighth bell, Tull says. They could have come back.') + ' Show me the rest, and I’ll listen.', next: 'm6.eudora.hub' },
  'm6.eudora.ev': { sp: 'eudora', t: 'None inside; all of it on the street. And the Watch log has the crowd gone two bells before the smoke... I wrote "I am sure of it." I had nothing that made me sure. I was afraid of them, and I let being afraid do my reasoning. That doesn’t clear them, and it doesn’t convict anyone else; it means I had no right to be certain. Write that down, {name}. Under my name.',
    fx: () => { G.set('eudoraRevised'); G.bond(1); G.note('against', 'Eudora was sure a Clamor torch came through the stair window. No glass lay inside the stair, and the Watch log had the crowd gone two bells before the smoke. Shown that, she withdrew her certainty. That doesn’t show the Clamor innocent; it shows she had no ground to be sure.'); G.note('revise', 'Master Eudora, shown the Warden’s report and the Watch log, revised her own certainty about the Clamor, and asked you to record it under her name.'); },
    next: 'm6.eudora.hub' },
  'm6.eudora.b': { sp: 'eudora', t: 'Perhaps. Is that an argument, {name}, or an accusation? I’d rather see the evidence.', next: 'm6.eudora.hub' },
  'm6.eudora.t': { sp: 'eudora', t: 'Yes. I’ve hidden long enough. I owe it to Ione, and to the people I blamed.', fx: () => G.set('eudoraTestifies'), next: 'm6.eudora.hub' },

  'm6.sallow.1': { sp: 'sallow', t: 'Back again. The Clamor were at the gate that night, student. Everyone knows it.', end: true },
  'm6.exit': { sp: 'oren', t: 'Not until the Inquiry has sat.', end: true },

  /* ===== The Inquiry, reopened ===== */
  'm6.c.0': { ckpt: true, sp: 'narr', crowd: true, t: () => 'Evening in the Archive courtyard. Proctor Wyn at a table set among the ash. Steward Mabry with his log, Master Sallow beside him, Ione on a bench. Hale and his people by the gate, the Warden, the Watch, half the Archive quarter.' + (ff('eudoraTestifies') ? ' And, at the back, a grey head under a hood.' : ''), next: 'm6.c.1' },
  'm6.c.1': { sp: 'wyn', crowd: true, t: 'The Inquiry reopens. How did the Archive fire start, and who is answerable? Steward.', next: 'm6.c.2' },
  'm6.c.2': { sp: 'mabry', crowd: true, t: 'My log shows the oil was moved to the cellar three days before the fire, and every lamp was out on my ninth-bell round. The archivist left a lamp burning. It is all written down.',
    ch: [
      { id: 'show', present: true },
      { id: 'when', t: 'When was it written down?', go: 'm6.c.2q', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'The right question about any record. Showing the answer would land harder than asking.' } },
      { id: 'written', t: 'It’s in the log, then. That settles where the oil was.', go: 'm6.c.3', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Written down isn’t the same as true. A record is only as good as when, how and by whom it was written.' } },
    ] },
  'm6.c.2q': { sp: 'mabry', crowd: true, t: 'As the days happened. Naturally.', next: 'm6.c.3' },
  'm6.c.2i': { sp: 'you', crowd: true, t: 'Hold the page to a lamp, Proctor. The ink of that week’s entries runs over the scorch at the page’s edge. They were written after the fire.', next: 'm6.c.2r' },
  'm6.c.2r': { sp: 'wyn', crowd: true, t: '...So they were. Steward?', next: 'm6.c.2m' },
  'm6.c.2m': { sp: 'mabry', crowd: true, t: 'I... rewrote them. Fair copies. The originals were damaged.', fx: () => G.set('logShown'), next: 'm6.c.3' },
  'm6.c.2e': { sp: 'you', crowd: true, t: 'Master Eudora is here, and alive. She signed in at the ninth bell to move the oil herself, and all twelve jars were still in the stair. It wasn’t moved three days before.', next: 'm6.c.2f' },
  'm6.c.2f': { sp: 'wyn', crowd: true, t: 'Master Eudora? ...Then the log and a master’s account disagree. The Inquiry notes it, and will hear her.', fx: () => G.set('logShown'), next: 'm6.c.3' },

  'm6.c.3': { sp: 'sallow', crowd: true, t: 'Whatever the Steward wrote, we all know who hated the Academy. The Clamor were at that gate the very night of the fire, shouting. They burned it.',
    ch: [
      /* v0.8.8: test Master Sallow's argument in the Cistern, as in Mission 1. "It leaks" -> whenT (the old 'when' choice's effects,
         explained as found), a first "sealed" -> agree. */
      { id: 'test', toy: { label: 'Test Master Sallow’s argument', title: 'Master Sallow’s argument', who: 'You', map: { leaky: 'whenT', sealed: 'agree' }, react: { leaky: 'm6.c.3tL', sealed: 'm6.c.3tS' },
        step: { kind: 'cistern', title: 'Sealed or leaky?', ask: ['Is every premise true here?', 'If so, is the conclusion false here?'],
          t: 'Imagine situations. One leaks if every premise is true there and the conclusion false. Pour, then call it: sealed, or it leaks.',
          say: 'Each situation is one imagined night. A situation leaks if every premise is true in it and the conclusion false.',
          lesson: 'Hating the Academy and being at the gate earlier don’t put a torch in anyone’s hand.',
          vessels: [{ premises: ['The Clamor hated the Academy.', 'The Clamor were at the gate the night of the fire.'], conclusion: 'So the Clamor burned it.', terms: ['hated', 'gate', 'burned'], badges: { hated: 'hated the Academy', gate: 'at the gate', burned: 'burned it' },
            f: { p: [{ is: ['Clamor', 'hated'] }, { is: ['Clamor', 'gate'] }], c: { is: ['Clamor', 'burned'] } },
            tray: [
              { id: 'did', t: 'They shouted, then set it', people: { Clamor: ['hated', 'gate', 'burned'] }, why: 'Holds: the Clamor hated the Academy, were at the gate and burned it. Every premise and the conclusion are true here.' },
              { id: 'went', t: 'They shouted, then went home', people: { Clamor: ['hated', 'gate'] }, why: 'Leaks: the Clamor hated the Academy and were at the gate, so both premises are true. But they went home and someone else’s fire started later, so the conclusion is false. Invalid.' },
              { id: 'away', t: 'They never came to the gate', people: { Clamor: ['hated'] }, why: 'Won’t pour: premise 2 is false here. The Clamor were never at the gate, so this can’t test his argument.' }] }] } } },
      { id: 'show', present: true },
      { id: 'when', t: 'At the gate when? The fire was seen at the tenth bell.', go: 'm6.c.3e', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'The right question: being nearby earlier isn’t setting a fire later. A record of when they left would settle it.' } },
      { id: 'agree', t: 'They did hate the Academy. It’s possible.', go: 'm6.c.3e', fx: () => G.crowd(3),
        why: { tone: 'bad', t: 'Possible isn’t supported. Hating the Academy and being at the gate earlier don’t put a torch in anyone’s hand.' } },
      { id: 'whenT', if: () => false, t: 'At the gate when? The fire was seen at the tenth bell.', go: 'm6.c.3e', fx: () => G.crowd(2),
        why: { tone: 'good', t: 'You found the leak: hating the Academy and being nearby earlier isn’t setting a fire later. A record of when they left would settle it.' } },
    ] },
  'm6.c.3tL': { sp: 'sallow', crowd: true, t: '...They were at the gate. That night.', next: 'm6.c.3e' },
  'm6.c.3tS': { sp: 'sallow', crowd: true, t: 'You see? We all know who hated the Academy.', next: 'm6.c.3e' },
  'm6.c.3w': { sp: 'you', crowd: true, t: 'The Night Watch log: the Clamor crowd left the gate by the eighth bell. The gate was quiet. The smoke came at the tenth. Tull keeps that log, and he has no love for the Clamor.', next: 'm6.c.3r' },
  'm6.c.3r': { sp: 'wyn', crowd: true, t: 'Two bells before the smoke, by a witness with no reason to cover for them. Noted.', fx: () => G.set('clamorShown'), next: 'm6.c.3e' },
  'm6.c.3e': { sp: () => ff('eudoraTestifies') ? 'eudora' : 'narr', crowd: true, t: () => ff('eudoraTestifies')
    ? (ff('eudoraNamed') ? 'Yes, Proctor. I am Eudora. ' : 'Proctor. I am Eudora, and I am not dead. ') + 'I believed what Master Sallow says. I wrote it down: "I am sure of it." I was not entitled to be sure. No glass lay inside the stair, and the Watch log has the crowd gone two bells before the smoke. I let fear do my reasoning. That does not clear the Clamor, and I should not have accused them. I am sorry, to Ione and to them.'
    : 'A murmur goes round the courtyard. Hale doesn’t move.',
    fx: () => { if (ff('eudoraTestifies')) { G.set('eudoraPublic'); G.crowd(10); } }, next: 'm6.c.4' },

  'm6.c.4': { sp: 'mabry', crowd: true, t: 'Even if the oil was in the stair, someone’s lamp set it alight. The archivist’s. Mine were all out on my round.',
    ch: [
      { id: 'show', present: true },
      { id: 'last', t: 'Whose lamp, Steward? She signed out at the ninth bell. You never signed out at all.', go: 'm6.c.5', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'A fair question. What was found at the foot of the stair would answer it.' } },
      { id: 'ione', t: 'If it was her lamp, then she is responsible, whatever else went wrong.', go: 'm6.c.5', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Nothing shows it was her lamp. That’s the Steward’s claim, and his office’s lantern was the one found among the jars.' } },
    ] },
  'm6.c.4l': { sp: 'you', crowd: true, t: 'The Warden found a lantern at the foot of the north stair, among the jars, its glass cracked. The Steward’s office mark is on its base.', next: 'm6.c.4r' },
  'm6.c.4r': { sp: 'mabry', crowd: true, t: '...Lanterns get carried about. Anyone could—', next: 'm6.c.4q' },
  'm6.c.4q': { sp: 'wyn', crowd: true, t: 'Anyone could. It was your office’s. Noted.', fx: () => G.set('lanternShown'), next: 'm6.c.5' },

  'm6.c.5': { key: true, sp: 'wyn', crowd: true, t: 'The Inquiry has heard enough. What does the student conclude?',
    ch: [
      { id: 'proportion', t: () => M6.conclusionLine(), go: 'm6.c.rule',
        fx: () => { G.set('concl', 'proportion'); G.crowd(6); G.trust(1); G.note('proportion', 'At the reopened Inquiry you said where the fire most likely began and what the evidence ruled out, and left open what it couldn’t settle: accident or deliberate.'); },
        why: { tone: 'good', t: 'You said what the evidence supports, what it rules out, and what it can’t yet settle.' } },
      { id: 'arson', t: () => M6.bits() + (fh('f_ink') ? ' He rewrote his log to hide what he did.' : ' His log doesn’t hold.') + ' Steward Mabry set the fire on purpose, and lied to cover it.', go: 'm6.c.rule', fx: () => { G.set('concl', 'arson'); G.crowd(6); G.trust(-1); },
        why: () => ({ tone: 'bad', t: (fh('f_ink') || fh('f_lantern') ? 'What you found points to carelessness' + (fh('f_ink') ? ' and a cover-up' : '') + '. ' : '') + 'Setting it on purpose needs evidence you don’t have.' }) },
      { id: 'clamor', t: 'The Clamor were at the gate that night, shouting, and they hated the Academy. Whatever the glass did, the Clamor burned it.', go: 'm6.c.rule', fx: () => { G.set('concl', 'clamor'); G.crowd(4); G.trust(-2); },
        why: { tone: 'bad', t: 'The Watch log has the crowd gone two bells before the smoke, and no glass lay inside the stair. That doesn’t prove no Clamor member was involved, but nothing you found supports it.' } },
      { id: 'accident', t: () => M6.bits() + (fh('f_lantern') ? ' A lantern fell among the oil.' : ' Something caught the oil.') + ' It was an accident, and nobody is to blame for an accident.', go: 'm6.c.rule', fx: () => G.set('concl', 'accident'),
        why: () => ({ tone: 'bad', t: 'Even if the spark was an accident, oil was stored in that stair against a warning' + (fh('f_ink') ? ', and a log was rewritten afterwards' : '') + '. That is someone’s doing.' }) },
      { id: 'unknown', t: 'The fire destroyed most of the evidence, the Steward rewrote what was left, and nobody saw it start. We’ll never know what happened.', go: 'm6.c.rule', fx: () => G.set('concl', 'unknown'),
        why: { tone: 'bad', t: 'You know a great deal: where it began, what was there, whose lantern, and which record can’t be trusted.' } },
    ] },
  'm6.c.rule': { sp: 'wyn', crowd: true, t: () => M6.rule(), next: 'm6.c.after' },
  'm6.c.after': { sp: () => M6.afterSpeaker(), crowd: true, t: () => M6.afterLine(), next: 'm6.epi' },
  'm6.epi': { ckpt: true, sp: 'narr', t: 'A week later.', next: 'm6.epi.1' },
  'm6.epi.1': { sp: 'narr', t: () => M6.weekLater(), next: 'm6.epi.oren' },
  'm6.epi.oren': { sp: 'oren', t: () => M6.orenClosing(), next: 'm6.epi.end' },
  'm6.epi.end': { sp: 'narr', t: 'End of Mission 6: The Academy Fire.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm6.c.2': {
    pool: F_ORDER, then: 'm6.c.3',
    claim: 'Steward Mabry: my log shows the oil was moved to the cellar days before, and every lamp was out at the ninth bell.',
    retort: { sp: 'mabry', t: 'That has nothing to do with my log.' },
    ok: {
      f_ink: { tier: 'strong', go: 'm6.c.2i', fx: () => { G.set('inkShown'); G.crowd(8); G.trust(1); G.note('reliable', 'At the Inquiry, the Steward’s log was shown to have been written after the fire: the ink ran over the scorch.'); },
        why: { tone: 'good', t: 'You didn’t argue with what the log says. You showed when it was written: after the fire, so it is not a record made at the time. That doesn’t by itself show the oil wasn’t moved; it takes away the log’s power to prove it.' } },
      f_eudora: { tier: 'strong', go: 'm6.c.2e', fx: () => { G.crowd(6); G.trust(1); G.set('eudoraNamed'); },
        why: { tone: 'good', t: 'A witness who came to move the oil herself, because it was still there, contradicts the log’s date directly, and she is here to be questioned.' },
        /* if she hasn't agreed to speak, you are relaying a missing woman's word: it can't be questioned, so it only chips at the log */
        alt: { when: () => !ff('eudoraTestifies'), tier: 'partial', fx: () => { G.crowd(3); G.set('eudoraNamed'); G.set('logDoubted'); },
          say: 'Master Eudora is alive. She told me she signed in at the ninth bell to move the oil herself, and all twelve jars were still in the stair.',
          reply: { sp: 'mabry', t: 'A missing woman’s word, carried by her student.' },
          why: { tone: 'ok', t: 'It contradicts the log, but she isn’t here to be questioned, so the Inquiry can only note it. When the log was written would settle it.' } } },
      f_warden2: { tier: 'partial', fx: () => G.crowd(3), say: 'The Warden’s report says the fire began at the foot of the north stair, where the oil had been.',
        reply: { sp: 'mabry', t: 'Then the archivist’s lamp was in the stair.' },
        why: { tone: 'ok', t: 'It fits the oil being there, but it doesn’t touch the log’s claim directly. When the log was written, or a witness who saw the oil, would.' } },
      f_register: { tier: 'partial', fx: () => G.crowd(3), say: 'You signed in at the eighth bell and never signed out. Your round is in your log, but not in the register.',
        reply: { sp: 'mabry', t: 'I forgot to sign out. Hardly a crime.' },
        why: { tone: 'ok', t: 'It puts him inside late, which is worth knowing. It doesn’t show the log is wrong.' } },
      f_lantern: { tier: 'partial', fx: () => G.crowd(3), say: 'Your lantern was found at the foot of the stair, among the jars.',
        reply: { sp: 'mabry', t: 'A few jars I hadn’t got to yet, perhaps.' },
        why: { tone: 'ok', t: 'It puts his lantern among jars his log says were gone, and he backs off a little. When the log was written would settle it.' } },
    },
    miss: {
      f_watch: { t: 'The Watch log is about the gate, not the Steward’s log.' },
      f_roll: { t: 'The Civic Renewal roll doesn’t touch the Steward’s log.' },
    },
  },
  'm6.c.3': {
    pool: F_ORDER, then: 'm6.c.3e',
    claim: 'Master Sallow: the Clamor were at the gate that night, shouting; so they burned it.',
    retort: { sp: 'sallow', t: 'And what has that to do with the Clamor?' },
    ok: {
      f_watch: { tier: 'strong', go: 'm6.c.3w', fx: () => { G.crowd(8); G.trust(1); G.note('independent', 'Hale’s roll said the Clamor were at their hall; the Night Watch log, kept by a man with no love for them, separately recorded them gone from the gate by the eighth bell.'); },
        why: { tone: 'good', t: 'A record of when they left, from a source without their stake.' } },
      f_warden2: { tier: 'partial', fx: () => G.crowd(4), say: 'The stair window’s glass lay on the street outside. None lay inside the stair.',
        reply: { sp: 'sallow', t: 'Then they used the door.' },
        why: { tone: 'ok', t: 'It goes against a torch thrown in through that window, and Sallow shifts to the door. It doesn’t say who was or wasn’t there. When they left the gate would answer that.' } },
      f_roll: { tier: 'partial', fx: () => G.crowd(5), say: 'Forty of them signed the Civic Renewal roll at their hall, from the eighth bell to the eleventh.',
        reply: { sp: 'sallow', t: 'Hale’s own list. How convenient.' },
        why: { tone: 'ok', t: 'The hall cheered, but Sallow has a point: it’s their own record. A source without their stake would make it count.' } },
    },
    miss: {
      f_ink: { t: 'The log’s ink is about the Steward, not the Clamor.' },
      f_lantern: { t: 'The lantern is about who was in the stair, not where the Clamor were.' },
      f_eudora: { t: 'Eudora’s account includes her certainty that it was the Clamor. Her fear isn’t evidence either way.', crowd: 0 },
      f_register: { t: 'The night register lists who signed into the Archive, not where the Clamor were.' },
    },
  },
  'm6.c.4': {
    pool: F_ORDER, then: 'm6.c.5',
    claim: 'Steward Mabry: the archivist’s lamp set it alight; his were all out on his round.',
    retort: { sp: 'mabry', t: 'Irrelevant.' },
    ok: {
      f_lantern: { tier: 'strong', go: 'm6.c.4l', fx: () => { G.crowd(8); G.trust(1); G.note('alternatives', 'The Steward said someone set the fire and blamed the archivist. His own lantern was at the foot of the stair, among the jars: another account that fits.'); },
        why: { tone: 'good', t: 'You put another account on the table that fits everything: his office’s lantern, among the oil.' } },
      f_register: { tier: 'partial', fx: () => G.crowd(4), say: 'She signed out at the ninth bell. You signed in at the eighth with no time out, and Master Eudora came in at the ninth.',
        reply: { sp: 'mabry', t: 'Being inside isn’t starting a fire.' },
        why: { tone: 'ok', t: 'It shows she wasn’t the last one in, and he’s right that being inside isn’t starting it. What was found at the stair’s foot would say more.' } },
      f_eudora: { tier: 'partial', fx: () => { G.crowd(3); G.set('eudoraNamed'); }, say: () => (ff('eudoraTestifies') || ff('eudoraNamed') ? 'Master Eudora' : 'Master Eudora is alive, and she') + ' came in at the ninth bell, after Ione had gone, and found smoke on the stair near the tenth.',
        reply: { sp: 'mabry', t: 'Smoke from the archivist’s lamp, smouldering.' },
        why: { tone: 'ok', t: 'It shows Ione wasn’t the last one in. It doesn’t show what started it.' } },
    },
    miss: {
      f_ink: { t: 'The log’s ink shows when it was written, not whose lamp it was.' },
      f_warden2: { t: 'The report says where the fire began, not whose lamp it was.' },
      f_watch: { t: 'The Watch log is about the gate, not the stair.' },
      f_roll: { t: 'The roll is about the Clamor, not the stair.' },
    },
  },
});
synthPresent();

/* ---------- Ione's sources board and the Warden's board: graded by LOGIC.right ('sources', 'fits') ---------- */
const M6_LOGIC = {
  sources: { type: 'sources', title: 'Two sources, or one?',
    intro: 'The Inquiry will ask whether a Clamor torch came through the stair window. Choose every pair that gives two independent reasons to doubt it: sources that didn’t get their story from the same place.',
    statements: [
      { id: 'a', t: 'Hale’s word, and Hale’s own attendance roll.', origins: ['hale', 'hale'], why: 'Not independent: both come from Hale. One source, said twice.' },
      { id: 'b', t: 'Hale’s attendance roll, and the Night Watch log.', origins: ['hale', 'watch'], why: 'Independent: Hale’s people and the Watch kept their records separately. Tull has no love for the Clamor, which makes his log harder for them to dismiss, but independence is about where each record came from.' },
      { id: 'c', t: 'Two Clamor members who each say Hale told them everyone went home.', origins: ['hale', 'hale'], why: 'Not independent: both heard it from Hale. Two voices, one source.' },
      { id: 'd', t: 'The Night Watch log, and the Warden’s report that the glass fell outward.', origins: ['watch', 'warden'], why: 'Independent: different people, and different kinds of evidence, a record of the gate and the glass on the street.' },
      { id: 'f', t: 'Two Clamor members who each say they were already home by the eighth bell, each speaking of their own evening.', origins: ['clamor1', 'clamor2'], why: 'Independent: each is speaking from their own evening. They share a stake, so weigh what they say with care, but a shared interest is not a shared source.' },
      { id: 'e', t: 'Eudora’s note, "I am sure of it," and the porter who heard her say so.', origins: ['eudora', 'eudora'], why: 'Not independent, and not a reason to doubt the torch either: both are Eudora’s belief.' },
    ],
    yes: 'Independent', no: 'Not independent', checkLabel: 'Sort them', solvedLine: 'Exactly the independent pairs.', tooFew: 'Every pair you chose is independent. Another one is too.',
    opened: 'Ione nods. "Two, and independent. Write it in the catalogue."', goLabel: 'Back to the courtyard',
    done() { lgDone('sources'); G.set('sourcesDone'); G.note('independent', 'Ione’s board: Hale’s roll with Hale’s word is one source; Hale’s roll with the Night Watch log is two. So is the Watch log with the Warden’s glass.'); } },
  fits: { type: 'fits', title: 'The Warden’s board',
    intro: 'What you know, as the Warden and the Watch recorded it: the fire began at the foot of the north stair; no glass lay inside the stair, it was on the street; the Watch log has the Clamor gone from the gate by the eighth bell; the Steward’s lantern lay among the jars, and the jars were in the stair. Choose every account on the board that fits all of it.',
    observations: { stair: 'began at the foot of the north stair', glass: 'no glass inside the stair', gate: 'Watch log: Clamor gone by the eighth bell', lantern: 'the Steward’s lantern among the jars', jars: 'the jars were in the stair' },
    statements: [
      { id: 'a', t: 'The crowd still at the gate threw a torch in through the stair window at the tenth bell, breaking the glass inward.', contradicts: ['glass', 'gate'], why: 'Doesn’t fit: no glass lay inside the stair, and the Watch log has no Clamor at the gate after the eighth bell. It doesn’t rule out every Clamor member, only this account.' },
      { id: 'b', t: 'A lamp left burning in the catalogue room.', contradicts: ['stair'], why: 'Doesn’t fit: the fire began at the foot of the north stair, not in the catalogue room.' },
      { id: 'c', t: 'The Steward’s lantern, knocked over among the oil at the foot of the stair.', contradicts: [], why: 'Fits: it explains where the fire began and why his lantern was there.' },
      { id: 'd', t: 'Someone set the oil alight on purpose, at the foot of the stair.', contradicts: [], why: 'Fits too: nothing here rules it out. These clues can’t tell an accident from a deliberate fire.' },
      { id: 'e', t: 'The oil caught in the cellar, where the Steward’s log says it was moved, and the fire climbed from there.', contradicts: ['stair', 'jars'], why: 'Doesn’t fit: the fire began at the foot of the north stair, and the jars were found there.' },
    ],
    yes: 'Fits', no: 'Doesn’t fit', checkLabel: 'Cross out the rest', solvedLine: 'Exactly the accounts on this board that fit. Two of them.', tooFew: 'Everything you chose fits. Something else does too.',
    opened: 'The Warden taps the two accounts left standing. "Accident, or on purpose. The board can’t choose between them, and these may not be the only accounts that fit. Tell the Inquiry that much, and no more."', goLabel: 'Back to the courtyard',
    done() { lgDone('fits'); G.set('fitsDone'); G.note('alternatives', 'The Warden’s board: an accident with the Steward’s lantern and a deliberate fire both fit everything you knew. The evidence couldn’t choose between them.'); } },
};

const M6 = {
  n: 6, prefix: 'm6.', map: 'archive', start: { x: 14, y: 17, dir: 'u' }, daylight: true, purse: false,
  introLast: 'Go to the Archive',
  get intro() {
    return [
      'A note under the door of Vale Books, in Eudora’s hand, dated after the fire: "Ines: I am safe. Tell no one where I am until the Steward has answered for the oil."',
      'Eudora is alive. ' + (G.mh(3, 'finding') === 'blamed' ? 'Ione was dismissed from the Archive after the first Inquiry.' : 'Ione kept her post, but the first Inquiry only found the case against her unproven.') + ' Master Sallow has a new theory: the Clamor.',
      'Proctor Wyn is reopening the Inquiry in the Archive’s courtyard tonight, among the ash.',
    ];
  },
  court: { pos: [14, 13], oren: [13, 13], label: 'The Inquiry, reopened', meter: 'The courtyard with you', lights: [[9, 10], [19, 10], [9, 15], [19, 15], [14, 9]] },
  crowdSpots: [[9, 16], [10, 16], [11, 17], [12, 16], [16, 16], [17, 17], [18, 16], [19, 16], [15, 17], [13, 17]],
  courtPos: { wyn6: [14, 10], mabry: [11, 11], sallow6: [17, 11], ione6: [12, 12], eudora: [16, 12], hale6: [19, 14], warden: [9, 13], tull: [10, 14], ines6: [18, 13] },
  phaseToasts: ['', 'The afternoon is wearing on. The Inquiry sits at dusk.', 'Dusk over the Archive. Clerks are setting a table among the ash.'],
  playtestQ: 'In your own words: how did you show Eudora she was wrong, and why did it work (or not)?',
  clueOrder: F_ORDER,
  logic: M6_LOGIC,
  workbench: {},
  looks: {
    mabry: { robe: '#5a4a40', trim: '#c8b0a0', skin: '#e2bd9c', hair: '#3a2a1c', hat: '#3a3028' },
    eudora: { robe: '#2f4a5a', trim: '#f3dfa8', skin: '#c99a73', hair: '#d0d0d0', cape: '#243844' },
    warden: { robe: '#7a3a2a', trim: '#e09070', skin: '#8d5b3e', hair: '#1d1410', hat: '#4a2418' },
    tull: { robe: '#3a4a5a', trim: '#a0b0c0', skin: '#d6a882', hair: '#5c5c5c', hat: '#283440' },
  },
  buildMaps({ grid, fill, MAPS }) {
    const W = 28, H = 20, g = grid(W, H, 0);
    fill(g, 0, 0, 27, 0, 4); fill(g, 0, 0, 0, 19, 4); fill(g, 27, 0, 27, 19, 4); fill(g, 0, 19, 27, 19, 4); g[19][13] = 7; g[19][14] = 7;
    fill(g, 6, 1, 21, 7, 10); fill(g, 7, 2, 20, 6, 9); g[7][13] = 9; g[7][14] = 9;
    fill(g, 16, 2, 16, 6, 10); g[5][16] = 9;
    fill(g, 8, 9, 19, 15, 7);
    const B = [
      { x: 1, y: 10, w: 5, h: 4, kind: 'station', label: 'WARDEN' },
      { x: 22, y: 10, w: 5, h: 4, kind: 'books', label: 'VALE BOOKS' },
    ];
    MAPS.archive = { id: 'archive', name: 'The Archive', W, H, g, B, dark: false };
  },
  ents: [
    { id: 'wyn6', map: 'archive', x: 14, y: 10, kind: 'npc', name: 'Proctor Wyn', look: 'wyn', act: () => ff('metWyn6') ? 'm6.wyn.hub' : 'm6.wyn.1' },
    { id: 'mabry', map: 'archive', x: 10, y: 11, kind: 'npc', name: 'Steward Mabry', look: 'mabry', act: () => ff('metMabry') ? 'm6.mabry.hub' : 'm6.mabry.1' },
    { id: 'sallow6', map: 'archive', x: 17, y: 11, kind: 'npc', name: 'Master Sallow', look: 'sallow', act: () => 'm6.sallow.1' },
    { id: 'ione6', map: 'archive', x: 11, y: 14, kind: 'npc', name: 'Ione', look: 'ione', act: () => ff('metIone6') ? 'm6.ione.hub' : 'm6.ione.1' },
    { id: 'warden', map: 'archive', x: 4, y: 15, kind: 'npc', name: 'Warden Brede', look: 'warden', act: () => ff('metWarden') ? 'm6.warden.hub' : 'm6.warden.1' },
    { id: 'tull', map: 'archive', x: 12, y: 18, kind: 'npc', name: 'Tull', look: 'tull', act: () => 'm6.tull.1' },
    { id: 'hale6', map: 'archive', x: 21, y: 17, kind: 'npc', name: 'Councilor Hale', look: 'hale', act: () => ff('metHale6') ? 'm6.hale.idle' : 'm6.hale.1' },
    { id: 'crstall', map: 'archive', x: 20, y: 16, kind: 'stall', c: 0, goods: 'jars', nointer: true },
    { id: 'ines6', map: 'archive', x: 24, y: 15, kind: 'npc', name: 'Ines Vale', look: 'ines', act: () => !ff('metInes6') ? 'm6.ines.1' : ff('foundEudora') ? 'm6.ines.found' : 'm6.ines.q' },
    { id: 'eudora', map: 'archive', x: 25, y: 16, kind: 'npc', name: 'Master Eudora', look: 'eudora', exists: () => ff('foundEudora') && (!G.S.hearing || ff('eudoraTestifies')), act: () => ff('metEudora') ? 'm6.eudora.hub' : 'm6.eudora.1' },
    { id: 'mlog', map: 'archive', x: 19, y: 3, kind: 'desk', name: 'The Steward’s log', act: () => 'm6.log' },
    { id: 'moffice', map: 'archive', x: 18, y: 2, kind: 'roster', name: 'Shelves', solid: false, act: () => 'm6.office' },
    { id: 'nstair', map: 'archive', x: 9, y: 3, kind: 'stairs', name: 'The north stair', solid: false, act: () => 'm6.stair' },
    { id: 'agate', map: 'archive', x: 13, y: 19, kind: 'exit', name: 'The gate', solid: false, act: () => 'm6.exit' },
  ],
  placeOf(id) {
    const P = [['m6.wyn', 'Proctor Wyn'], ['m6.mabry', 'Steward Mabry'], ['m6.log', 'The Steward’s log'], ['m6.warden', 'Warden Brede'], ['m6.hale', 'Councilor Hale'], ['m6.ione', 'Ione'], ['m6.ines', 'Vale Books'], ['m6.eudora', 'Master Eudora'], ['m6.lg', 'The boards'], ['m6.c', 'The Inquiry, reopened'], ['m6.epi', 'A week later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Archive';
  },
  startTrust() { const h = G.S.history; const t = h.m5 && h.m5.trust != null ? h.m5.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 35 + (G.mh(3, 'finding') === 'open' ? 3 : 0) + (G.mh(5, 'finding') === 'sound' ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return (G.S.clueOrder.length + (ff('foundEudora') ? 1 : 0)) / 8; },
  zone() { return null; },
  trigger() { return null; },
  hint() {
    if (!ff('metWyn6')) return pointTo('wyn6', 'Proctor Wyn is in the courtyard. Find out what the Inquiry will ask.');
    if (!ff('metMabry')) return pointTo('mabry', 'Steward Mabry is in the courtyard, with a great deal to say about his log.');
    if (!fh('f_ink')) return pointTo('mlog', 'The Steward’s log is on his desk in the ruins, east side. Read it with the lantern up.');
    if (!fh('f_warden2')) return pointTo('warden', 'Warden Brede’s post is to the west. Ask her where the fire began.');
    if (!fh('f_watch')) return pointTo('tull', 'Tull of the Night Watch is at the gate. What did he see that night?');
    if (!ff('foundEudora')) return pointTo('ines6', 'Ines Vale at the bookshop had Eudora’s note. She’ll want proof you were Eudora’s student.');
    if (!ff('eudoraRevised')) return pointTo('eudora', 'Eudora is sure it was a Clamor torch. What would change her mind? Ask her, then show her.');
    if (!fh('f_lantern')) return pointTo('warden', 'Ask the Warden whether she found anything at the foot of the stair.');
    if (!ff('fitsDone')) return pointTo('warden', 'The Warden keeps a board of every account. Which ones fit everything you know?');
    if (!ff('sourcesDone')) return pointTo('ione6', 'Ione catalogued sources for a living. Ask her what makes two of them independent.');
    if (!ff('eudoraTestifies')) return pointTo('eudora', 'Will Eudora tell the Inquiry what she told you?');
    return pointTo('wyn6', 'I think we’re ready. Tell Proctor Wyn when you want the Inquiry to sit.');
  },
  tasks() {
    return [
      [ff('metWyn6'), 'Find out what the Inquiry will ask.'],
      [fh('f_ink'), 'Read the Steward’s log closely.'],
      [ff('foundEudora'), 'Find Eudora.'],
      [ff('eudoraRevised'), 'Show Eudora the evidence.'],
      [ff('fitsDone') && ff('sourcesDone'), 'Weigh the sources and the accounts.'],
      [G.S.done, 'The Inquiry (tell Proctor Wyn when you’re ready).'],
    ];
  },
  pages(fl = ff) {
    const out = [];
    if (fl('eudoraRevised')) out.push({ lbl: 'Under her own name, in your hand', t: 'I wrote "I am sure of it" about the Clamor. No glass lay inside the stair and the Watch log has the crowd gone two bells before the smoke. I had no ground to be sure. I was afraid, and I let fear do my reasoning. — Eudora' });
    return out;
  },
  bits() {
    const L = [];
    if (fh('f_warden2')) L.push('The fire began at the foot of the north stair, where the oil was.');
    if (fh('f_lantern')) L.push('The Steward’s lantern lay among the jars.');
    return L.join(' ') || 'The Steward’s story doesn’t hold.';
  },
  conclusionLine() {
    return M6.bits() + (fh('f_ink') ? ' His log was rewritten after the fire.' : '') + ' Accident or deliberate, the evidence can’t yet say. The Steward should answer for the oil' + (fh('f_ink') ? ' and the log.' : '.');
  },
  verdict() {
    const exposed = ['logShown', 'clamorShown', 'lanternShown'].filter(ff).length, c = ff('concl');
    if (c === 'clamor' || (!ff('clamorShown') && exposed === 0 && !ff('logDoubted'))) return { finding: 'clamor', line: 'The Inquiry finds the fire "most probably set by persons of the Civic Renewal." Steward Mabry’s log is accepted as written.' };
    if (c === 'proportion' && exposed >= 2) return { finding: 'answered', line: 'The Inquiry finds that the fire began at the foot of the north stair, among oil stored there under economy order fourteen after a warden’s warning.' + (ff('lanternShown') ? ' The Steward’s lantern was found there.' : '') + (ff('inkShown') ? ' His log was rewritten after the fire.' : ' His log does not agree with the evidence.') + ' Steward Mabry is dismissed, and will answer to the council' + (ff('inkShown') ? ' for the log' : '') + '. The Inquiry makes no finding of arson against anyone. It finds no evidence against Ione' + (G.mh(3, 'finding') === 'blamed' ? ', and restores her to her post.' : '.') + (ff('eudoraPublic') ? ' Master Eudora’s statement is entered in the record.' : '') };
    return { finding: 'unresolved', line: c === 'arson' ? 'The Inquiry will not find arson without evidence of it. The Steward is suspended while the council looks at his log. The fire’s cause is left open.' : c === 'accident' ? 'The Inquiry records an accident, and leaves the question of the log to the council.' : 'The Inquiry closes without a finding. The Steward keeps his post for now.' };
  },
  rule() { const v = M6.verdict(); G.set('finding', v.finding); return v.line; },
  afterSpeaker() { const f = ff('finding'); return f === 'clamor' ? 'hale' : ff('eudoraPublic') ? 'eudora' : 'ione'; },
  afterLine() {
    const f = ff('finding');
    if (f === 'clamor') return 'There it is. The Academy blames Lowmarket. Again. Remember this, student, when the council asks us for anything.';
    if (ff('eudoraPublic')) return f === 'answered' ? 'You did that well, {name}. Better than I did. Better than I taught it.' : 'Not all of it, but the truth is closer than it was. Thank you.';
    if (G.mh(3, 'finding') === 'blamed') return f === 'answered' ? 'No evidence against me. Last time they dismissed me; this time they found nothing at all. Thank you, {name}.' : 'Still no finding. Last time they dismissed me. This time they only look at me sideways.';
    return f === 'answered' ? 'No evidence against me. Not "unproven" this time: nothing at all. Thank you, {name}.' : 'Still "unproven." I’m getting used to it.';
  },
  weekLater() {
    const f = ff('finding'), L = [];
    if (f === 'answered') L.push('Mabry is gone. Ione is back at the Archive, cataloguing what the fire spared.' + (ff('eudoraPublic') ? ' Eudora has begun teaching again, in the Temple, and opened every lecture so far by reading her own mistake aloud.' : ff('foundEudora') ? ' Eudora has come out of hiding, quietly.' : ''));
    else if (f === 'unresolved') L.push('The fire’s cause is still officially open. ' + (G.mh(3, 'finding') === 'blamed' ? 'Ione still has no post' : 'Ione works') + '; people still look at her sideways.' + (ff('foundEudora') ? ' Eudora is back, but won’t teach yet.' : ''));
    else L.push('Civic Renewal pins the Inquiry’s finding to the Archive gate with a single word written under it: "Liars." Hale has stopped coming to the council.');
    if (ff('eudoraPublic') && f === 'answered') L.push('Hale came to Eudora’s first lecture, and stood at the back, and said nothing.');
    L.push('The council has called a Common House: for the first time, the Common Purse will be published and divided in the open. It won’t cover everything, and everyone wants something different from it.');
    return L.join(' ');
  },
  orenClosing() {
    const f = ff('finding');
    let s = f === 'answered' ? 'We found out what happened. As far as it can be found.' : f === 'unresolved' ? 'Most of it. Not all.' : 'They blamed the Clamor anyway. After all that.';
    if (ff('eudoraPublic')) s += ' And Eudora stood up in front of everyone and said "I was wrong." I didn’t know teachers could do that.';
    else if (ff('eudoraRevised')) s += ' Eudora changed her mind, in that back room. I wish everyone had heard it.';
    return s + ' ...The Common House next. Everyone wants the money. Including me: the library.';
  },
  ending() { return { answered: 'answered', unresolved: 'unresolved', clamor: 'clamor' }[ff('finding')] || 'unresolved'; },
  copyLine() { return 'Conclusion: ' + (ff('concl') || '—') + ' | Finding: ' + (ff('finding') || '—') + ' | Eudora: ' + (ff('eudoraPublic') ? 'testified' : ff('eudoraRevised') ? 'revised in private' : ff('foundEudora') ? 'found' : 'not found'); },
  endInfo() {
    const E = { answered: ['As Far As It Goes', 'The Inquiry says where the fire began, rules out what it can, and leaves open what it can’t.'],
      unresolved: ['Smoke', 'Some of it is answered. The rest is still smoke.'],
      clamor: ['The Old Suspicion', 'The Inquiry blamed the people it already suspected.'] }[M6.ending()];
    const L = [];
    L.push('The Inquiry’s finding: ' + M6.verdict().line);
    L.push(M6.weekLater());
    L.push(G.S.trust >= 7 ? 'The Archive quarter knows your name, and says it kindly.' : G.S.trust >= 4 ? 'The Archive quarter is still deciding what to make of you.' : 'The Archive quarter doesn’t trust you yet.');
    const again = [];
    if (!ff('logShown')) again.push('A record is only as good as when it was written. Hold the Steward’s log up to the lantern.');
    if (!ff('eudoraRevised')) again.push(ff('foundEudora') ? 'Eudora told you exactly what would change her mind. Did you go and find it?' : 'Ines Vale knows where Eudora is. Think about what "all" does and doesn’t promise.');
    if (!ff('clamorShown')) again.push('Hale’s roll is his own word. Someone with no love for the Clamor kept a record of the gate.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: MODS[7] ? 'Mission 7, the Common House: not enough money for everything.' : 'Mission 7, the Common House, comes next. It is not in this build yet. Your save keeps everything you have done.' };
  },
};
MODS[6] = M6;
