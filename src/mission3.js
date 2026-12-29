/* Lantern of Reason — Mission 3: Temple of Syllogism
   The Temple, the Academy's old logic hall above the Archive. The council's Inquiry into the fire sits here; Master Sallow
   names Ione the archivist. Four doors Eudora built for her students guard the Archive's records; each opens only for a sound
   conclusion. Core lessons: all / some / no, conversion, counterexamples, validity versus soundness, existence stated openly.
   The doors are graded by LOGIC (content.js), not by hand-written keys. */

Object.assign(SPEAKERS, {
  wyn: { n: 'Proctor Wyn', c: '#b8c8d8' },
  sallow: { n: 'Master Sallow', c: '#d8a0a0' },
  ione: { n: 'Ione', c: '#c0b0e8' },
  hesk: { n: 'Hesk', c: '#c8b890' },
  door: { n: 'The inscription', c: '#efe0b8' },
  register: { n: 'The Archive’s records', c: '#efe0b8' },
});

Object.assign(CLUES, {
  t_ione: { name: 'Ione’s account', short: 'In the Archive 6th–9th bell. Saw twelve oil jars stacked in the north stair at the 8th. Fire reported at the 10th.',
    text: 'Ione was in the Archive from the sixth bell to the ninth, cataloguing. Around the eighth bell she saw twelve jars of lamp oil stacked in the north stair, which the Archive rules forbid. She left at the ninth bell. The fire was reported at the tenth.',
    bears: [['Whether she was there', 'she says so herself'], ['Another way the fire could have started', 'oil stored in the stair']] },
  t_keys: { name: 'The Archive key register', short: 'Six keyholders: Masters Eudora, Sallow, Brannock, Ilse; Ione the archivist; Steward Mabry.',
    text: 'The Archive’s key register lists six keyholders: Masters Eudora, Sallow, Brannock and Ilse; Ione, the archivist; and Mabry, the Steward. Two of the six were not masters.',
    bears: [['"All keyholders were masters"', 'false: Ione and the Steward held keys']] },
  t_night: { name: 'The night register', short: 'Signed in the night of the fire: Ione (6th–9th bell), Sallow (7th–8th), Steward Mabry (8th, no time out), Eudora (9th, no time out).',
    text: 'Signed into the Archive the night of the fire: Ione, sixth bell to ninth; Master Sallow, seventh to eighth; Steward Mabry, eighth bell, no time out; Master Eudora, ninth bell, no time out.',
    bears: [['Who had the chance', 'four people, not one'], ['Who was still inside near the end', 'the Steward and Eudora signed no time out']] },
  t_order: { name: 'The Steward’s copy of the oil order', short: 'Twelve jars, "winter storage, north stair," under council economy order fourteen. Seal: Steward Mabry.',
    text: 'The Steward’s copy of the oil order: "Twelve jars lamp oil. Winter storage, north stair. Under council economy order fourteen: winter supplies to be stored on site." Sealed by Steward Mabry.',
    bears: [['Where the oil was', 'stored in the north stair, on purpose'], ['Who ordered it', 'the Steward’s office, under a council order']] },
  t_dust: { name: 'The Record Room threshold', short: 'Soot from the fire lay unbroken on the threshold until you opened the door: nobody had been in since.',
    text: 'Under the lantern, the soot that settled on the Record Room threshold after the fire lay unbroken until your own footprints. Nobody has been in since the fire.',
    bears: [['Anyone claiming to have read these records since the fire', 'they haven’t, here']] },
  t_hesk: { name: 'Hesk’s account', short: 'Hesk carried twelve jars up the north stair for the Steward that week: "council’s orders, to save on deliveries."',
    text: 'Hesk, the Temple keeper, was a porter then. He carried twelve jars of lamp oil up the Archive’s north stair for the Steward’s office the week of the fire: "Winter storage. Council’s orders, to save on deliveries."',
    bears: [['How the oil got to the north stair', 'carried there on the Steward’s instruction']] },
});
const T_ORDER = ['t_ione', 't_keys', 't_night', 't_order', 't_dust', 't_hesk'];

Object.assign(NOTES, {
  valid: { kind: 'Logic', title: 'Valid is not the same as true',
    body: 'An argument is valid when its premises, if true, would guarantee its conclusion. It is sound when it is valid and its premises really are true. A valid argument with a false premise can lead anywhere, so check both.' },
  counter: { kind: 'Move', title: 'Test a form with a counterexample',
    body: 'To show an argument’s form is invalid, find a case with the same shape where every premise is true and the conclusion is false. One clear counterexample is enough.' },
  exist: { kind: 'Logic', title: '"All" doesn’t say anything exists',
    body: '"All who entered were masters" is true even if nobody entered. To reach "some master entered," you need a premise that says someone did. State existence openly; don’t smuggle it in. (Older logic books read "all" as saying its subject exists. Most modern logic doesn’t, and Eudora’s doors say which rule they use.)' },
  convert: { kind: 'Logic', title: 'Which statements turn around',
    body: '"Some A are B" means the same as "some B are A," and "no A are B" the same as "no B are A." But "all A are B" does not turn around: all keyholders may be masters without all masters being keyholders.' },
});
notesFrom(3, 'valid', 'counter', 'exist', 'convert');

const th = (id) => G.has(id), tf = (k) => G.f(k);
const doorOpen = (n) => !!(G.S && G.S.lg && G.S.lg['door' + n]);

Object.assign(NODES, {
  /* arrival */
  'm3.intro.1': { sp: 'oren', t: 'The Temple. Eudora taught first-years in that hall for twenty years. ...It smells like smoke still, doesn’t it? Or I’m imagining it.', next: 'm3.intro.2' },
  'm3.intro.2': { sp: 'oren', t: 'Four doors on the north wall, one for each lesson. Hesk keeps them. Proctor Wyn runs the Inquiry at the long table, and Ione is on the bench by the west wall.', fx: () => G.set('introDone'), end: true },

  /* Proctor Wyn */
  'm3.wyn.1': { sp: 'wyn', t: 'You’re Ione’s student-advocate. Good; she should have one. I’m Wyn, a master of this Academy; the council made me its Proctor for this Inquiry. It asks one thing: is there good reason to hold Ione responsible for the Archive fire?', fx: () => G.set('metWyn'), next: 'm3.wyn.2' },
  'm3.wyn.2': { sp: 'wyn', t: 'I judge every argument on two questions. Does it hold together, so that if its premises were true its conclusion would have to be? And are its premises true? A clever argument can fail the second. An honest one can fail the first.', next: 'm3.wyn.hub' },
  'm3.wyn.hub': { sp: 'wyn', t: 'The Inquiry sits when you’re ready.',
    ch: [
      { id: 'records', if: () => !tf('askedRecords'), t: 'Where are the Archive’s records now?', go: 'm3.wyn.r' },
      { id: 'ready', if: () => tf('metIone'), t: 'I’m ready. Begin the Inquiry.', go: 'm3.wyn.confirm' },
      { id: 'leave', t: 'Not yet.', go: null },
    ] },
  'm3.wyn.r': { sp: 'wyn', t: 'Behind Eudora’s fourth door, in the Record Room. The doors open only for sound conclusions; the council hasn’t had the patience. Master Sallow tells me he has read them.', fx: () => G.set('askedRecords'), next: 'm3.wyn.hub' },
  'm3.wyn.confirm': { sp: 'narr', t: 'Once the Inquiry sits, there’s no going back to the doors. Your journal holds what you’ve found.',
    ch: [
      { id: 'go', t: 'Begin the Inquiry.', go: 'm3.c.0', fx: () => G.startCourt() },
      { id: 'no', t: 'Not yet.', go: null },
    ] },

  /* Ione */
  'm3.ione.1': { sp: 'ione', t: '{name}. Eudora’s student. She said you argue like someone who’d rather be right than win. I need that tonight.', fx: () => G.set('metIone'), next: 'm3.ione.hub' },
  'm3.ione.hub': { sp: 'ione', t: 'Ask what you need to.',
    ch: [
      { id: 'night', if: () => !th('t_ione'), t: 'Tell me about the night of the fire. All of it.', go: 'm3.ione.n' },
      { id: 'quarrel', if: () => !tf('ioneQuarrel'), t: 'Master Sallow says you quarreled with the masters.', go: 'm3.ione.q' },
      { id: 'leave', t: 'I’ll be back.', go: null },
    ] },
  'm3.ione.n': { sp: 'ione', t: 'I was cataloguing from the sixth bell to the ninth. Around the eighth I saw twelve jars of lamp oil stacked in the north stair. Against every rule we had. I meant to report it in the morning. I left at the ninth bell. The fire was called at the tenth.',
    fx: () => G.clue('t_ione'), next: 'm3.ione.n2' },
  'm3.ione.n2': { sp: 'ione', t: 'I was there. I’ll say so to anyone. Being there isn’t the same as setting it.', next: 'm3.ione.hub' },
  'm3.ione.q': { sp: 'ione', t: 'For months. I wanted the Archive open one evening a week to Lowmarket readers. Sallow said the Archive was for scholars. I’d call that a quarrel about books, not a reason to burn them.', fx: () => G.set('ioneQuarrel'), next: 'm3.ione.hub' },

  /* Master Sallow */
  'm3.sallow.1': { sp: 'sallow', t: 'The student advocate. I’ll save you the trouble: the argument against Ione is airtight. Everyone in the Archive that night had the chance. She was there. She had a grievance. I have read the Archive’s records myself.',
    fx: () => G.set('metSallow'), next: 'm3.sallow.hub' },
  'm3.sallow.hub': { sp: 'sallow', t: 'My case is airtight. Well?',
    lantern: { words: ['airtight'], note: '"Airtight" could mean the steps hold, so the conclusion follows if the premises are true. Or it could mean the premises are true. Those are different claims.' },
    ch: [
      { id: 'airtight', lan: true, t: 'Airtight meaning valid, or meaning true?', go: 'm3.sallow.a', if: () => !tf('sallowAir'),
        fx: () => G.note('valid', 'Master Sallow called his case "airtight." You asked whether he meant valid (the steps hold) or true (the premises are). They’re separate questions.'),
        why: { tone: 'good', t: 'That’s the question Wyn asks of every argument. A case can hold together and still rest on something false.' } },
      { id: 'records', t: 'When did you read the records?', go: 'm3.sallow.r', if: () => !tf('sallowRecords') },
      { id: 'leave', t: 'We’ll see at the Inquiry.', go: null },
    ] },
  'm3.sallow.a': { sp: 'sallow', t: 'Both, naturally. A well-made argument with sensible premises. Eudora taught you the difference, I hope.', fx: () => G.set('sallowAir'), next: 'm3.sallow.hub' },
  'm3.sallow.r': { sp: 'sallow', t: 'Since the fire. Recently. I hardly keep a diary of my reading.', fx: () => G.set('sallowRecords'), next: 'm3.sallow.hub' },

  /* Hesk, the keeper */
  'm3.hesk.1': { sp: 'hesk', t: 'Eudora built those doors to make first-years think. Now they keep the records, and nobody’s had the patience for them since the fire. Choose right and they open. Choose wrong and they wait for you.', fx: () => G.set('metHesk'), next: 'm3.hesk.hub' },
  'm3.hesk.hub': { sp: 'hesk', t: 'Something else?',
    ch: [
      { id: 'rules', t: 'How do the doors decide?', go: 'm3.hesk.r', if: () => !tf('heskRules') },
      { id: 'week', if: () => !th('t_hesk') && (th('t_ione') || th('t_order') || G.mh(2, 'oilLead') || G.m1('invoice')), t: 'Were you working here the week of the fire?', go: 'm3.hesk.w' },
      { id: 'leave', t: 'Thank you, Hesk.', go: null },
    ] },
  'm3.hesk.r': { sp: 'hesk', t: 'By the rules carved on them, and nothing else. Eudora said a door can’t be charmed. "All" means all. "Some" means at least one. And "all" never promises anyone’s there at all. She made me learn that one twice.', fx: () => G.set('heskRules'), next: 'm3.hesk.hub' },
  'm3.hesk.w': { sp: 'hesk', t: 'Portering, then. I carried twelve jars of lamp oil up the Archive’s north stair for the Steward’s office. Winter storage, he said. Council’s orders, to save on deliveries. I didn’t like it. Nobody asked me.',
    fx: () => { G.clue('t_hesk'); G.note('testimony', 'Hesk carried the twelve jars of oil up the Archive’s north stair himself. He was in a position to know where the oil was, and why he was told it went there.'); }, next: 'm3.hesk.hub' },

  /* the doors */
  'm3.door.locked': { sp: 'narr', t: 'This door’s inscription is half lost in soot. The door before it hasn’t been opened.', end: true },
  'm3.door1': { sp: 'door', t: '"The First Door: All and Some." Choose every conclusion that must follow.', fx: () => G.openLogic('door1'), end: true },
  'm3.door2': { sp: 'door', t: '"The Second Door: No, and None." Choose every conclusion that must follow.', fx: () => G.openLogic('door2'), end: true },
  'm3.door3': { sp: 'door', t: '"The Third Door: The Counterexample." Show that the argument’s form doesn’t guarantee its conclusion, by finding a case.', fx: () => G.openLogic('door3'), end: true },
  'm3.door4': { sp: 'door', t: '"The Fourth Door: What Exists." Say openly what the argument assumes.', fx: () => G.openLogic('door4'), end: true },
  'm3.page1': { sp: 'note', t: '"Some is not all, and all is not some. ‘All keyholders are masters’ tells you nothing about who holds keys until you read the register."', fx: () => G.set('tpage1'), end: true },
  'm3.page2': { sp: 'note', t: '"A valid argument is a promise: if the premises are true, so is the conclusion. It promises nothing about the premises. Check those yourself."', fx: () => G.set('tpage2'), end: true },
  'm3.page3': { sp: 'note', t: '"The Clamor’s people shouted at the Archive gate again tonight. If anything happens to the Archive, it will be them. I am sure of it."', fx: () => G.set('tpage3'), next: 'm3.page3b' },
  'm3.page3b': { sp: 'oren', t: '"I am sure of it." She wrote that about Hale’s people. ...Was she right?', end: true },

  /* the Record Room */
  'm3.dust': { sp: 'narr', t: 'Under the lantern, the soot that drifted in after the fire lies smooth on the threshold, broken only by your own footprints. Nobody has been in this room since the fire.', fx: () => G.clue('t_dust'), end: true },
  'm3.keys': { sp: 'register', t: 'THE ARCHIVE KEY REGISTER. Keyholders: Master Eudora. Master Sallow. Master Brannock. Master Ilse. Ione, archivist. Mabry, Steward.', fx: () => G.clue('t_keys'), next: 'm3.keys2' },
  'm3.keys2': { sp: 'oren', t: () => 'Ione had a key. So did the Steward, and he’s no master. ' + (G.m1('doorOpen') ? 'The door in the ruins said all keyholders were masters. It was wrong.' : 'People say all keyholders were masters. They weren’t.'), end: true },
  'm3.night': { sp: 'register', t: 'THE NIGHT REGISTER, the night of the fire. Ione: in at the sixth bell, out at the ninth. Master Sallow: in at the seventh, out at the eighth. Steward Mabry: in at the eighth. No time out. Master Eudora: in at the ninth. No time out.', fx: () => G.clue('t_night'), end: true },
  'm3.order': { sp: 'register', t: 'THE STEWARD’S COPY, OIL ORDER. "Twelve jars lamp oil. Winter storage, north stair. Under council economy order fourteen: winter supplies to be stored on site." Sealed, Mabry, Steward.', fx: () => G.clue('t_order'), next: 'm3.order2' },
  'm3.order2': { sp: 'oren', t: 'Economy order fourteen. The council told the Archive to store its oil inside, to save on deliveries. In a building full of paper.', end: true },
  'm3.exit': { sp: 'oren', t: 'Not while the Inquiry still has to sit.', end: true },

  /* ===== The Inquiry ===== */
  'm3.c.0': { ckpt: true, sp: 'narr', crowd: true, t: 'The evening bell. Lamps along the great hall. Proctor Wyn at the long table, Master Sallow at her right, Ione on the bench opposite. Behind them, Academy servants, Archive-quarter neighbors, and a few Civic Renewal rosettes.', next: 'm3.c.1' },
  'm3.c.1': { sp: 'wyn', crowd: true, t: 'This Inquiry asks whether there is good reason to hold Ione responsible for the Archive fire. Master Sallow.', next: 'm3.c.2' },
  'm3.c.2': { sp: 'sallow', crowd: true, t: 'Simple enough. Everyone in the Archive that night had the chance to set the fire. Ione was in the Archive that night. So Ione had the chance.',
    ch: [
      { id: 'concede', t: () => 'That holds, and it’s true. She was there; she had the chance.' + (th('t_night') ? ' So did everyone else who signed in that night.' : ''), go: 'm3.c.3', fx: () => { G.crowd(4); G.trust(1); G.note('concede', 'At the Inquiry you granted Master Sallow’s first argument: valid, with true premises. Ione was there and had the chance.'); G.note('valid', 'Master Sallow’s first argument (everyone in the Archive had the chance; Ione was in the Archive; so Ione had the chance) was valid and sound. You granted it.'); },
        why: { tone: 'good', t: 'Valid, and its premises are true: sound. Granting what’s true costs nothing and earns you the right to be believed when you don’t grant the next step.' } },
      { id: 'deny', t: 'She wasn’t there that late.', go: 'm3.c.3', fx: () => { G.crowd(-6); G.trust(-2); },
        why: { tone: 'bad', t: 'She was, by her own account. Denying a true premise to save your side turns a strong position into a lie.' } },
      { id: 'fallacy', t: 'That’s a fallacy.', go: 'm3.c.3', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'It isn’t one: if both premises are true, the conclusion has to be, and they are. Having the chance is all it claims.' } },
    ] },
  'm3.c.3': { sp: 'sallow', crowd: true, t: 'And whoever had both the chance and a motive set the fire. Ione had both: she quarreled with the masters for months over opening the Archive to Lowmarket readers. So Ione set the fire.',
    ch: [
      { id: 'show', present: true },
      { id: 'premise', t: 'If your first premise were true, that would follow. Is it? Having a chance and a motive doesn’t mean someone did it.', go: 'm3.c.4', fx: () => { G.crowd(3); G.note('valid', 'Sallow’s second argument was valid. Its first premise, "whoever had the chance and a motive set the fire," was the weak point.'); },
        why: { tone: 'ok', t: 'The right target: the form is fine, but nothing supports the first premise. Showing who else the rule would implicate would land harder.' } },
      { id: 'motive', t: 'Wanting Lowmarket to read books isn’t a motive for burning them.', go: 'm3.c.4', fx: () => G.crowd(5),
        why: { tone: 'ok', t: 'A fair point about her motive, and the hall liked it. But even a real motive wouldn’t close the gap: chance plus motive still doesn’t mean she did it.' } },
    ] },
  'm3.c.3n': { sp: 'you', crowd: true, t: () => 'The night register shows four people signed into the Archive that night: Ione, Steward Mabry, Master Eudora, and you, Master Sallow. And you were one of the masters she quarreled with for months. By your own rule you had the chance and a motive, so you set the fire too. I don’t say you did. I say nothing here shows your rule is true, it doesn’t point at Ione alone, and it leaves no room for an accident.', next: 'm3.c.3r' },
  'm3.c.3r': { sp: 'sallow', crowd: true, t: '...I set no fire. The rule was meant for the guilty, not for me.', next: 'm3.c.3w' },
  'm3.c.3w': { sp: 'wyn', crowd: true, t: 'Then the Inquiry needs a reason the rule applies to Ione and not to you, Master Sallow. It has been given none. Go on, student.', next: 'm3.c.4' },

  'm3.c.4': { sp: 'sallow', crowd: true, t: 'Consider too: all keyholders were masters. The old door in the ruins says so, and every student learns it. Ione was no master. So Ione held no key, and got into the Archive some other way.',
    ch: [
      { id: 'show', present: true },
      { id: 'ask', t: 'That follows, if all keyholders really were masters. Were they?', go: 'm3.c.5', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'Exactly the right question about a valid argument. The register would answer it.' } },
      { id: 'door', t: 'The door’s argument is valid. That settles it.', go: 'm3.c.5', fx: () => G.trust(-1),
        why: { tone: 'bad', t: 'Valid means the conclusion would follow if the premises were true. It says nothing about whether they are. That’s the whole difference between valid and sound.' } },
    ] },
  'm3.c.4k': { sp: 'you', crowd: true, t: 'The Archive’s own key register lists six keyholders. Two weren’t masters: Ione, the archivist, and Steward Mabry. The door in the ruins taught a valid argument with a false premise.', next: 'm3.c.4r' },
  'm3.c.4r': { sp: 'wyn', crowd: true, t: 'Valid, and unsound. The Inquiry notes it.', next: 'm3.c.5' },

  'm3.c.5': { sp: 'sallow', crowd: true, t: 'And I have read the Archive’s records myself. They show Ione’s guilt plainly.',
    ch: [
      { id: 'show', present: true },
      { id: 'which', t: 'Which records? And what exactly do they show?', go: 'm3.c.5w', fx: () => G.crowd(2),
        why: { tone: 'ok', t: 'Asking an authority what exactly he saw is the right first move. It works better with evidence of your own.' } },
      { id: 'defer', t: 'A master’s word is good enough for me.', go: 'm3.c.6', fx: () => G.crowd(-2),
        why: { tone: 'bad', t: 'A master’s word on rhetoric is worth something. On what records show, it’s worth exactly what the records show, and you haven’t checked.' } },
    ] },
  'm3.c.5w': { sp: 'sallow', crowd: true, t: 'The night register. It shows her there. What more is needed?', next: 'm3.c.6' },
  'm3.c.5d': { sp: 'you', crowd: true, t: 'Nobody has read those records since the fire. The soot on the Record Room threshold was unbroken until I opened the fourth door this afternoon.', next: 'm3.c.5r' },
  'm3.c.5r': { sp: 'wyn', crowd: true, t: 'Master Sallow?', next: 'm3.c.5s' },
  'm3.c.5s': { sp: 'sallow', crowd: true, t: '...I spoke loosely. I meant I knew what they must say.', fx: () => G.set('sallowCaught'), next: 'm3.c.6' },

  'm3.c.6': { key: true, sp: 'wyn', crowd: true, t: 'The Inquiry has heard Master Sallow. What does the student conclude?',
    ch: [
      { id: 'proportion', t: () => M3.conclusionLine(), go: 'm3.c.rule',
        fx: () => { G.set('concl', 'proportion'); G.crowd(6); G.trust(1); G.note('proportion', 'At the Inquiry you claimed only what the records supported: the case against Ione was not established' + (th('t_order') || th('t_hesk') || th('t_ione') ? ', and the oil stored in the north stair deserved the Inquiry’s attention.' : '.')); },
        why: { tone: 'good', t: 'You claimed what your evidence supports and no more: the case against her fails, and here is where to look next.' } },
      { id: 'innocent', t: () => M3.bits() + 'Every argument against Ione has failed. That proves it: Ione is innocent, and the Inquiry should say so.', go: 'm3.c.rule', fx: () => { G.set('concl', 'innocent'); G.crowd(4); },
        why: { tone: 'bad', t: 'You showed the case against her doesn’t hold. That isn’t the same as proving she did nothing. A failed argument doesn’t prove its opposite.' } },
      { id: 'sallow', if: () => tf('sallowCaught'), t: 'Master Sallow claimed to have read records nobody had touched since the fire. A man who lies about the records has something to hide. Master Sallow set the fire.', go: 'm3.c.rule', fx: () => { G.set('concl', 'sallow'); G.crowd(6); G.trust(-2); G.note('fallacyfallacy', 'At the Inquiry you accused Master Sallow of the fire because he had claimed records he never read. A false claim damages his word; it doesn’t make him an arsonist.'); },
        why: { tone: 'bad', t: 'He claimed records he never read: that damages his word. It doesn’t make him an arsonist. The hall cheered, and you traded one unsupported accusation for another.' } },
      { id: 'unknown', t: () => M3.bits() + 'But nobody saw the fire start, and nobody ever will. We can never know what happened that night.', go: 'm3.c.rule', fx: () => G.set('concl', 'unknown'),
        why: { tone: 'bad', t: 'You know a good deal: who was there, what was stored where, and who ordered it. "We can’t know" throws that away.' } },
    ] },
  'm3.c.rule': { sp: 'wyn', crowd: true, t: () => M3.rule(), next: 'm3.c.after' },
  'm3.c.after': { sp: () => M3.afterSpeaker(), crowd: true, t: () => M3.afterLine(), next: 'm3.epi' },
  'm3.epi': { ckpt: true, sp: 'narr', t: 'A week later.', next: 'm3.epi.1' },
  'm3.epi.1': { sp: 'narr', t: () => M3.weekLater(), next: 'm3.epi.oren' },
  'm3.epi.oren': { sp: 'oren', t: () => M3.orenClosing(), next: 'm3.epi.end' },
  'm3.epi.end': { sp: 'narr', t: 'End of Mission 3: Temple of Syllogism.', fx: () => G.finish(), end: true },
});

Object.assign(PRESENT, {
  'm3.c.3': {
    pool: T_ORDER, then: 'm3.c.4',
    claim: 'Master Sallow: whoever had both the chance and a motive set the fire; Ione had both; so Ione set it.',
    retort: { sp: 'sallow', t: 'And how does that touch my argument?' },
    ok: {
      t_night: { tier: 'strong', go: 'm3.c.3n', fx: () => { G.set('premiseBroken'); G.crowd(8); G.trust(1); G.note('valid', 'Sallow’s second argument was valid, but nothing supported its first premise (chance plus a motive means guilt). By that rule Sallow himself, signed in that night and quarreling with Ione, would be a perpetrator too. That doesn’t show him guilty or the rule false (more than one person could have set a fire); it shows the rule doesn’t single Ione out.'); },
        why: { tone: 'good', t: 'You attacked the premise, not the form. Sallow himself was signed in that night and had quarreled with her for months, so his rule implicates him as well. That doesn’t prove him guilty, and it doesn’t prove the rule false: nothing shows he is innocent, and more than one person could have set a fire. It shows the rule is unsupported and doesn’t single out Ione.' } },
      t_ione: { tier: 'partial', fx: () => G.crowd(3), say: 'Ione saw twelve jars of lamp oil stacked in the north stair that night, against the Archive’s rules. There are other ways a fire starts.',
        reply: { sp: 'sallow', t: 'Her word, about her own innocence. How convenient.' },
        why: { tone: 'ok', t: 'It raises another explanation, which matters, but it’s her own account and it leaves his rule standing. Showing who else the rule would implicate would land harder.' } },
      t_order: { tier: 'partial', fx: () => G.crowd(4), say: 'Twelve jars of lamp oil were stored in the north stair on a council economy order, under the Steward’s seal. A fire can start without anyone wanting one.',
        reply: { sp: 'sallow', t: 'Oil doesn’t light itself.' },
        why: { tone: 'ok', t: 'A real alternative explanation, on paper. It doesn’t yet show his chance-plus-motive rule is unsupported; the night register, with Sallow’s own quarrel, would.' } },
      t_keys: { tier: 'partial', fx: () => G.crowd(2), say: 'Six people held keys to the Archive, Master Sallow, you among them. Ione wasn’t the only one who could get in.',
        reply: { sp: 'sallow', t: 'A key isn’t a visit. She was there that night.' },
        why: { tone: 'ok', t: 'It widens who could get in, and it includes Sallow. But his rule is about who was there that night, and a key doesn’t show that. The night register does, and it implicates him too.' } },
      t_hesk: { tier: 'partial', fx: () => G.crowd(3), say: 'Hesk carried twelve jars of lamp oil up the north stair that week, on the Steward’s instructions. A fire can start without anyone wanting one.',
        reply: { sp: 'sallow', t: 'A porter’s memory. Oil doesn’t light itself.' },
        why: { tone: 'ok', t: 'An alternative explanation from someone in a position to know. It doesn’t yet show his rule is unsupported.' } },
    },
    miss: {
      t_dust: { t: 'The soot shows nobody has read the records since the fire. It doesn’t touch his rule about chance and motive.' },
    },
  },
  'm3.c.4': {
    pool: T_ORDER, then: 'm3.c.5',
    claim: 'Master Sallow: all keyholders were masters; Ione was no master; so Ione held no key.',
    retort: { sp: 'sallow', t: 'Irrelevant to who held keys.' },
    ok: {
      t_keys: { tier: 'strong', go: 'm3.c.4k', fx: () => { G.set('keysShown'); G.crowd(8); G.trust(1); G.note('valid', 'The old door’s argument (all keyholders were masters…) was valid but unsound: the key register listed Ione and the Steward, who were not masters.'); },
        why: { tone: 'good', t: 'You granted the form and broke the premise with the Archive’s own record. Valid, and unsound.' } },
      t_night: { tier: 'partial', fx: () => G.crowd(3), say: 'The night register shows the Steward signing in, and he was no master. People other than masters got into the Archive.',
        reply: { sp: 'sallow', t: 'Signing in isn’t holding a key.' },
        why: { tone: 'ok', t: 'It casts doubt on the premise, and Sallow’s right that signing in isn’t holding a key. The key register itself would settle it.' } },
    },
    miss: {
      t_ione: { t: 'Her account of the night doesn’t say who held keys.' },
      t_order: { t: 'The oil order doesn’t say who held keys.' },
      t_dust: { t: 'The soot says nothing about who held keys.' },
      t_hesk: { t: 'Hesk’s account doesn’t say who held keys.' },
    },
  },
  'm3.c.5': {
    pool: T_ORDER, then: 'm3.c.6',
    claim: 'Master Sallow: I have read the Archive’s records myself; they show Ione’s guilt.',
    retort: { sp: 'sallow', t: 'You doubt a master of this Academy on that?' },
    ok: {
      t_dust: { tier: 'strong', go: 'm3.c.5d', fx: () => { G.crowd(8); G.trust(1); G.note('testimony', 'Master Sallow said he had read the Archive’s records since the fire. The soot on the Record Room threshold showed nobody had been in.'); },
        why: { tone: 'good', t: 'A witness is only as good as his position to know. He couldn’t have read what nobody had touched.' } },
      t_night: { tier: 'partial', fx: () => G.crowd(3), say: 'I’ve read the night register. It shows four people in the Archive that night, not who started a fire.',
        reply: { sp: 'sallow', t: 'It shows her there. That’s what I said.' },
        why: { tone: 'ok', t: 'True: the records show presence, not guilt. You haven’t shown he never read them; the threshold would.' } },
      t_keys: { tier: 'partial', fx: () => G.crowd(2), say: 'I’ve read the key register. It lists Ione as a keyholder. If you’d read the records, you’d know that.',
        reply: { sp: 'sallow', t: 'A detail.' },
        why: { tone: 'ok', t: 'It suggests he didn’t read them carefully. The threshold shows he didn’t read them at all.' } },
    },
    miss: {
      t_ione: { t: 'Her account doesn’t say whether he read the records.' },
      t_order: { t: 'The oil order doesn’t say whether he read the records.' },
      t_hesk: { t: 'Hesk’s account doesn’t say whether Sallow read the records.' },
    },
  },
});
synthPresent();

/* ---------- the doors: graded by LOGIC from the forms below; texts are what the player sees ---------- */
const M3_LOGIC = {
  door1: { type: 'follows', title: 'The First Door: All and Some', terms: ['K', 'M', 'S'],
    intro: 'Take both premises as true. Choose every conclusion that must follow from them. Leave the rest.',
    premises: [{ t: 'All keyholders are masters.', f: { all: ['K', 'M'] } }, { t: 'Some who signed the night register are keyholders.', f: { some: ['S', 'K'] } }],
    statements: [
      { id: 'a', t: 'Some who signed the night register are masters.', f: { some: ['S', 'M'] }, why: 'Follows: those signers who are keyholders are masters, and there are some.' },
      { id: 'b', t: 'All who signed the night register are masters.', f: { all: ['S', 'M'] }, why: 'Doesn’t follow: the premises only say some signers held keys. Signers without keys may or may not be masters.' },
      { id: 'c', t: 'Some masters signed the night register.', f: { some: ['M', 'S'] }, why: 'Follows: it says the same as the first conclusion, turned around. "Some A are B" and "some B are A" mean the same.' },
      { id: 'd', t: 'Some who signed the night register are not masters.', f: { somenot: ['S', 'M'] }, why: 'Doesn’t follow: nothing rules out every signer being a master.' },
      { id: 'e', t: 'Every master is a keyholder.', f: { all: ['M', 'K'] }, why: 'Doesn’t follow: "all keyholders are masters" doesn’t turn around. There could be masters with no key.' },
    ],
    note: ['convert', 'The First Door: from "all keyholders are masters" and "some signers are keyholders," both "some signers are masters" and "some masters are signers" follow. None of the other choices does.'] },
  door2: { type: 'follows', title: 'The Second Door: No, and None', terms: ['A', 'S', 'F'],
    intro: 'Take both premises as true. Choose every conclusion that must follow. Remember: "all" never promises anyone is there.',
    premises: [{ t: 'All archivists study in this hall.', f: { all: ['A', 'S'] } }, { t: 'No one who studies in this hall carries fire past the second door.', f: { no: ['S', 'F'] } }],
    statements: [
      { id: 'a', t: 'No archivist carries fire past the second door.', f: { no: ['A', 'F'] }, why: 'Follows: every archivist studies here, and nobody who studies here carries fire past the door.' },
      { id: 'b', t: 'No one who carries fire past the second door is an archivist.', f: { no: ['F', 'A'] }, why: 'Follows: the same statement turned around. "No A are B" and "no B are A" mean the same.' },
      { id: 'c', t: 'Some archivists do not carry fire past the second door.', f: { somenot: ['A', 'F'] }, why: 'Doesn’t follow as it stands: it says there is at least one archivist, and neither premise says so. Add "there is at least one archivist" and it would.' },
      { id: 'd', t: 'Some who study in this hall are archivists.', f: { some: ['S', 'A'] }, why: 'Doesn’t follow: "all archivists study here" would be true even if there were no archivists at all.' },
    ],
    note: ['exist', 'The Second Door: "some archivists don’t carry fire past the door" didn’t follow, because no premise said any archivist exists. "All" carries no promise that anyone is there.'] },
  door3: { type: 'counter', title: 'The Third Door: The Counterexample', terms: ['M', 'R'], name: 'x',
    intro: 'Here is an argument with a familiar shape. Find someone who fits both premises but not the conclusion. If such a person exists, the form doesn’t guarantee its conclusion.',
    premises: [{ t: 'All masters can read Old Asteran.', f: { all: ['M', 'R'] } }, { t: 'This person can read Old Asteran.', f: { is: ['x', 'R'] } }],
    conclusion: { t: 'So this person is a master.', f: { is: ['x', 'M'] } },
    cards: [
      { id: 'sallow', t: 'Master Sallow', d: 'A master. Reads Old Asteran.', in: ['M', 'R'], why: 'He fits the premises, but the conclusion is true of him too. A counterexample needs the conclusion to be false.' },
      { id: 'ines', t: 'Ines Vale', d: 'A bookseller. Reads Old Asteran. Not a master.', in: ['R'], why: 'Yes: she reads Old Asteran and is no master. Both premises can be true while the conclusion is false, so the form is invalid, whoever it’s used on.' },
      { id: 'oren', t: 'Oren', d: 'A student. Can’t read Old Asteran yet. Not a master.', in: [], why: 'He doesn’t fit the second premise, so he can’t show anything about this argument.' },
      { id: 'brannock', t: 'Master Brannock', d: 'A master who never learned Old Asteran.', in: ['M'], why: 'He makes the first premise false, so he can’t test this form. A counterexample must keep every premise true.' },
    ],
    note: ['counter', 'The Third Door: "all masters read Old Asteran; this person reads it; so this person is a master." Ines Vale reads it and is no master, so the form doesn’t guarantee its conclusion.'] },
  door4: { type: 'missing', title: 'The Fourth Door: What Exists', terms: ['E', 'M'],
    intro: 'This argument doesn’t follow as written. Which premise, said openly, would make it follow, without simply assuming the conclusion?',
    premises: [{ t: 'All who have entered the Record Room since the fire are masters.', f: { all: ['E', 'M'] } }],
    conclusion: { t: 'So some master has entered the Record Room since the fire.', f: { some: ['M', 'E'] } },
    options: [
      { id: 'a', t: 'Someone has entered the Record Room since the fire.', f: { exists: ['E'] }, why: 'Yes. With that said openly, the argument follows. Without it, the first premise would be true even if nobody had entered at all.' },
      { id: 'b', t: 'All masters have entered the Record Room since the fire.', f: { all: ['M', 'E'] }, why: 'Still doesn’t follow: that would be true even if there were no masters, and it says nothing about anyone actually entering.' },
      { id: 'c', t: 'Some master has entered the Record Room since the fire.', f: { some: ['M', 'E'] }, circular: true, why: 'That’s the conclusion itself. Assuming it to prove it is arguing in a circle.' },
      { id: 'd', t: 'There are masters.', f: { exists: ['M'] }, why: 'Doesn’t do it: masters can exist without any of them having entered the room.' },
    ],
    note: ['exist', 'The Fourth Door: "all who entered since the fire are masters" doesn’t give you "some master entered" unless someone actually entered.'] },
};
for (const [id, P] of Object.entries(M3_LOGIC)) P.done = () => {
  const n = +id.slice(-1); G.S.lg = G.S.lg || {}; G.S.lg[id] = true; G.set('door' + n + 'Open'); G.note(P.note[0], P.note[1]);
};

const M3 = {
  n: 3, prefix: 'm3.', map: 'temple', start: { x: 11, y: 13, dir: 'u' }, daylight: false, purse: false,
  introLast: 'Climb to the Temple',
  get intro() { return [
    'Three weeks after the Charter Hearing, the council opens an Inquiry into the Academy fire.',
    'Master Sallow, the Academy’s master of rhetoric, has named his culprit: Ione the archivist, who was in the Archive that night.',
    (G.mh(2, 'm2letter') ? 'Eudora’s letter said the records are in the Temple,' : 'Ione says the Archive’s records were moved up to the Temple,') + ' the old logic hall above the Archive, behind doors that open only for sound conclusions.',
    'The Inquiry sits in the Temple’s great hall at the evening bell. Ione has asked for you.',
  ]; },
  court: { pos: [11, 11], oren: [10, 11], label: 'The Inquiry, at the evening bell', meter: 'The hall with you', lights: [[3, 8], [19, 8], [3, 13], [19, 13], [11, 7]] },
  crowdSpots: [[6, 13], [7, 13], [8, 14], [9, 13], [13, 13], [14, 14], [15, 13], [16, 13], [12, 14], [10, 14]],
  courtPos: { wyn: [11, 8], sallow: [9, 9], ione: [13, 9], hesk: [17, 11] },
  phaseToasts: ['', '', ''],
  playtestQ: 'In your own words: what is the difference between an argument that holds together and one that is true?',
  clueOrder: T_ORDER,
  logic: M3_LOGIC,
  workbench: {},
  looks: {
    wyn: { robe: '#46566a', trim: '#b8c8d8', skin: '#c99a73', hair: '#2a1d14', hat: '#2c3550' },
    sallow: { robe: '#6a2f3a', trim: '#d8a0a0', skin: '#e2bd9c', hair: '#c9c9c9', cape: '#4a1f28' },
    ione: { robe: '#4a3a6a', trim: '#c0b0e8', skin: '#a8714f', hair: '#1d1410' },
    hesk: { robe: '#6a5a3a', trim: '#c8b890', skin: '#b78763', hair: '#e0e0e0', apron: '#4a4030' },
  },
  buildMaps({ grid, fill, MAPS }) {
    const W = 22, H = 16, g = grid(W, H, 9);
    fill(g, 0, 0, 21, 0, 10); fill(g, 0, 0, 0, 15, 10); fill(g, 21, 0, 21, 15, 10); fill(g, 0, 15, 21, 15, 10); g[15][11] = 9;
    fill(g, 0, 6, 21, 6, 10); for (const x of [4, 9, 14, 18]) g[6][x] = 9;
    fill(g, 7, 1, 7, 5, 10); fill(g, 12, 1, 12, 5, 10); fill(g, 16, 1, 16, 5, 10);
    MAPS.temple = { id: 'temple', name: 'The Temple', W, H, g, B: [], dark: false };
  },
  ents: [
    { id: 'wyn', map: 'temple', x: 11, y: 8, kind: 'npc', name: 'Proctor Wyn', look: 'wyn', act: () => tf('metWyn') ? 'm3.wyn.hub' : 'm3.wyn.1' },
    { id: 'sallow', map: 'temple', x: 7, y: 9, kind: 'npc', name: 'Master Sallow', look: 'sallow', act: () => tf('metSallow') ? 'm3.sallow.hub' : 'm3.sallow.1' },
    { id: 'ione', map: 'temple', x: 2, y: 11, kind: 'npc', name: 'Ione', look: 'ione', act: () => tf('metIone') ? 'm3.ione.hub' : 'm3.ione.1' },
    { id: 'hesk', map: 'temple', x: 19, y: 13, kind: 'npc', name: 'Hesk', look: 'hesk', act: () => tf('metHesk') ? 'm3.hesk.hub' : 'm3.hesk.1' },
    { id: 'tdoor1', map: 'temple', x: 4, y: 6, kind: 'tdoor', name: 'The First Door', isOpen: () => doorOpen(1), solid: () => !doorOpen(1), act: () => doorOpen(1) ? null : 'm3.door1' },
    { id: 'tdoor2', map: 'temple', x: 9, y: 6, kind: 'tdoor', name: 'The Second Door', isOpen: () => doorOpen(2), solid: () => !doorOpen(2), act: () => doorOpen(2) ? null : doorOpen(1) ? 'm3.door2' : 'm3.door.locked' },
    { id: 'tdoor3', map: 'temple', x: 14, y: 6, kind: 'tdoor', name: 'The Third Door', isOpen: () => doorOpen(3), solid: () => !doorOpen(3), act: () => doorOpen(3) ? null : doorOpen(2) ? 'm3.door3' : 'm3.door.locked' },
    { id: 'tdoor4', map: 'temple', x: 18, y: 6, kind: 'tdoor', name: 'The Fourth Door', isOpen: () => doorOpen(4), solid: () => !doorOpen(4), act: () => doorOpen(4) ? null : doorOpen(3) ? 'm3.door4' : 'm3.door.locked' },
    { id: 'tpage1', map: 'temple', x: 3, y: 2, kind: 'desk', name: 'Lectern', act: () => 'm3.page1' },
    { id: 'tpage2', map: 'temple', x: 9, y: 2, kind: 'desk', name: 'Lectern', act: () => 'm3.page2' },
    { id: 'tpage3', map: 'temple', x: 14, y: 2, kind: 'desk', name: 'Lectern', act: () => 'm3.page3' },
    { id: 'tdust', map: 'temple', x: 18, y: 5, kind: 'dust', name: 'Threshold', hidden: true, solid: false, found: () => th('t_dust'), act: () => 'm3.dust' },
    { id: 'tkeys', map: 'temple', x: 17, y: 1, kind: 'roster', name: 'Key register', solid: false, act: () => 'm3.keys' },
    { id: 'tnight', map: 'temple', x: 19, y: 2, kind: 'desk', name: 'Night register', act: () => 'm3.night' },
    { id: 'torder', map: 'temple', x: 20, y: 4, kind: 'desk', name: 'The Steward’s papers', act: () => 'm3.order' },
    { id: 'texit', map: 'temple', x: 11, y: 15, kind: 'stairs', name: 'Way out', solid: false, act: () => 'm3.exit' },
    { id: 'tbench1', map: 'temple', x: 4, y: 12, kind: 'bench', nointer: true },
    { id: 'tbench2', map: 'temple', x: 17, y: 9, kind: 'bench', nointer: true },
  ],
  placeOf(id) {
    const P = [['m3.wyn', 'Proctor Wyn'], ['m3.ione', 'Ione'], ['m3.sallow', 'Master Sallow'], ['m3.hesk', 'Hesk'], ['m3.door', 'The doors'], ['m3.lg', 'The doors'], ['m3.c', 'The Inquiry'], ['m3.epi', 'A week later']];
    for (const [k, v] of P) if (id.startsWith(k)) return v;
    return 'The Temple';
  },
  startTrust() { const h = G.S.history; const t = h.m2 && h.m2.trust != null ? h.m2.trust : 3; return Math.max(1, Math.min(6, Math.round(3 + (t - 3) / 2))); },
  courtStart() { return 35 + (G.mh(2, 'thirdShown') ? 3 : 0) + (G.mh(2, 'm2letter') ? 3 : 0) + (G.S.trust >= 6 ? 3 : 0); },
  progress() { return 0; },
  zone() { return null; },
  trigger() {
    if (th('t_keys') && th('t_night') && th('t_order') && !tf('orenRecords')) return 'm3.oren.records';
    return null;
  },
  hint() {
    if (!tf('metWyn')) return pointTo('wyn', 'Proctor Wyn is at the long table in the middle of the hall. Find out how the Inquiry works.');
    if (!tf('metIone')) return pointTo('ione', 'Ione is on the bench by the west wall. She asked for you.');
    if (!th('t_ione')) return pointTo('ione', 'Ask Ione about the night of the fire. All of it.');
    if (!doorOpen(1)) return pointTo('tdoor1', 'The First Door is on the north wall, far left. Its inscription is a puzzle: choose every conclusion that must follow, and nothing more.');
    if (!doorOpen(2)) return pointTo('tdoor2', 'The Second Door, next along the north wall. Choose every conclusion that must follow, and only those.');
    if (!doorOpen(3)) return pointTo('tdoor3', 'The Third Door wants a counterexample: someone the premises fit, but the conclusion doesn’t.');
    if (!doorOpen(4)) return pointTo('tdoor4', 'The Fourth Door. What does the argument quietly assume exists?');
    if (!th('t_dust')) return pointTo('tdust', 'Before we read anything in there, hold the lantern to the Record Room’s threshold.');
    if (!(th('t_keys') && th('t_night') && th('t_order'))) return pointTo(!th('t_keys') ? 'tkeys' : !th('t_night') ? 'tnight' : 'torder', 'Read everything in the Record Room: the key register, the night register, the Steward’s papers.');
    if (!th('t_hesk')) return pointTo('hesk', 'Hesk has worked this hill forever. Ask him about the week of the fire.');
    return pointTo('wyn', 'I think we’re ready. Tell Proctor Wyn when you want the Inquiry to sit.');
  },
  tasks() {
    const L = [];
    L.push([tf('metWyn'), 'Find out how the Inquiry works.']);
    L.push([th('t_ione'), 'Hear Ione’s account of the night.']);
    L.push([doorOpen(4), 'Open Eudora’s four doors.']);
    if (doorOpen(4)) L.push([th('t_keys') && th('t_night') && th('t_order'), 'Read the Archive’s records.']);
    L.push([G.S.done, 'The Inquiry (tell Proctor Wyn when you’re ready).']);
    return L;
  },
  pages(fl = tf) {
    const out = [];
    if (fl('tpage1')) out.push({ lbl: 'Behind the First Door', t: 'Some is not all, and all is not some. "All keyholders are masters" tells you nothing about who holds keys until you read the register.' });
    if (fl('tpage2')) out.push({ lbl: 'Behind the Second Door', t: 'A valid argument is a promise: if the premises are true, so is the conclusion. It promises nothing about the premises. Check those yourself.' });
    if (fl('tpage3')) out.push({ lbl: 'Behind the Third Door', t: 'The Clamor’s people shouted at the Archive gate again tonight. If anything happens to the Archive, it will be them. I am sure of it.' });
    return out;
  },
  bits() {
    const b = [];
    if (th('t_night')) b.push('four people signed in that night');
    if (th('t_keys')) b.push('masters weren’t the only keyholders');
    if (th('t_order') || th('t_hesk') || th('t_ione')) b.push('oil was stored in the north stair');
    return b.length ? listJoin(b).replace(/^./, (c) => c.toUpperCase()) + '. ' : '';
  },
  conclusionLine() {
    return M3.bits() + 'That doesn’t establish the case against Ione. ' + ((th('t_order') || th('t_hesk') || th('t_ione')) ? 'The Inquiry should ask who stored that oil there, and why.' : 'The Inquiry should keep looking.');
  },
  /* the Inquiry's finding: it can go against Ione if the case against her was never answered */
  rule() { const v = M3.verdict(); G.set('finding', v.finding); return v.line; },
  verdict() {
    const exposed = (tf('premiseBroken') ? 1 : 0) + (tf('keysShown') ? 1 : 0) + (tf('sallowCaught') ? 1 : 0);
    const oil = th('t_order') || th('t_hesk');
    const c = tf('concl');
    let finding, line;
    if (exposed === 0) { finding = 'blamed'; line = 'Master Sallow’s arguments were questioned, but nothing was shown against them. The Inquiry finds good reason to hold Ione responsible for the fire, and dismisses her from the Archive.'; }
    else if (c === 'proportion' && oil && exposed >= 2) { finding = 'open'; line = 'The case against Ione is not established. The Inquiry finds that twelve jars of oil were stored in the Archive’s north stair ' + (th('t_order') ? 'under council economy order fourteen, and asks the Steward and the Treasury to answer for that order.' : 'on the Steward’s instructions, and asks the Steward to explain why.'); }
    else { finding = 'notest'; line = 'The case against Ione is not established, and she keeps her post. The Inquiry closes' + (c === 'sallow' ? ', and notes that accusations against Master Sallow are no better supported than the ones against her.' : c === 'innocent' ? '. It does not find her innocent; it finds the case unproven.' : '.'); }
    return { finding, line };
  },
  afterSpeaker() { return tf('finding') === 'blamed' ? 'oren' : 'ione'; },
  afterLine() {
    const f = tf('finding');
    if (f === 'blamed') return 'They believed him because he sounded certain. ...We should have answered him.';
    if (f === 'open') return (th('t_order') ? 'Economy order fourteen. Someone in the Treasury wrote that, and the Archive did as it was told.' : 'Oil in the stair, on the Steward’s say-so.') + ' Thank you, {name}. Not for saving me. For looking.';
    return 'Not established. I’ll take it. But the oil was in that stair, and nobody’s asking why.';
  },
  weekLater() {
    const f = tf('finding'), L = [];
    if (f === 'open') L.push(th('t_order') ? 'The Inquiry has written to the Treasury for council economy order fourteen. The Treasury replies that its old orders are in the vaults beneath the council hall, and that the vaults have their own locks.' : 'The Inquiry asked the Steward why the oil was in the stair. He says the council ordered it, and that the council’s old orders are in the Treasury vaults beneath the council hall, which have their own locks.');
    else if (f === 'notest') L.push('Ione is back at work, cataloguing what the fire left. The Inquiry is closed; nobody has asked about the oil in the north stair.');
    else L.push('Ione has left the Archive. The Civic Renewal pins a notice to the Temple door: "The Academy blamed its own servant." Hale is not entirely wrong.');
    if (tf('sallowCaught')) L.push('Master Sallow has given up his seat on the Inquiry. He tells anyone who asks that he "spoke loosely."');
    if (tf('tpage3')) L.push('Eudora’s note about the Clamor sits in your journal. She was sure. ' + (th('t_order') ? 'So far the records show oil stored in a stair on a council order, and nothing about the Clamor.' : th('t_night') ? 'So far the records show four people signed in that night, and nothing about the Clamor.' : 'Nothing you’ve found so far points to the Clamor.'));
    return L.join(' ');
  },
  orenClosing() {
    const f = tf('finding');
    let s = f === 'open' ? 'The vaults under the council hall, then. Whatever that order says, someone signed it.' : f === 'notest' ? 'Not established. It’s not nothing. But I keep thinking about those jars.' : 'We lost that one. Ione lost more. Let’s not lose the next.';
    if (tf('tpage3')) s += ' And Eudora. "I am sure of it." She taught us to check. That night she was too sure to.';
    return s;
  },
  ending() { return { open: 'open', notest: 'notest', blamed: 'blamed' }[tf('finding')] || 'notest'; },
  copyLine() { return 'Conclusion: ' + (tf('concl') || '—') + ' | Finding: ' + (tf('finding') || '—') + ' | Doors opened: ' + [1, 2, 3, 4].filter(doorOpen).length; },
  endInfo() {
    const E = { open: ['A Door Left Open', 'The case against Ione failed, and the Inquiry is asking about the oil.'],
      notest: ['Not Established', 'Ione keeps her post. The oil in the north stair is still nobody’s question.'],
      blamed: ['The Easy Answer', 'The Inquiry took the argument that sounded surest.'] }[M3.ending()];
    const L = [];
    L.push('The Inquiry’s finding: ' + M3.verdict().line);
    L.push('You concluded: ' + ({ proportion: 'the case against Ione wasn’t established' + (th('t_order') || th('t_hesk') || th('t_ione') ? ', and the oil deserved a look' : ''), innocent: 'Ione was proven innocent', sallow: 'Master Sallow set the fire', unknown: 'nobody could ever know' }[tf('concl')] || 'nothing') + '.');
    L.push(M3.weekLater());
    L.push([1, 2, 3, 4].filter(doorOpen).length === 4 ? 'All four of Eudora’s doors stand open for her students again.' : 'Some of Eudora’s doors are still shut.');
    L.push(tf('keysShown') ? 'The old door in the ruins is known now for what it was: a valid argument with a false premise.' : 'People still repeat "all keyholders were masters."');
    L.push(G.S.trust >= 7 ? 'The Academy’s servants nod to you in the street.' : G.S.trust >= 4 ? 'The hill is still deciding what to make of you.' : 'The hill doesn’t trust you yet.');
    const again = [];
    if (!tf('premiseBroken')) again.push('Sallow’s chance-and-motive rule would implicate more than one person. Someone signed in that night besides Ione.');
    if (!th('t_dust')) again.push('The lantern shows what’s there but unseen, even on a threshold.');
    if (!th('t_hesk')) again.push('Hesk carried more than keys that week.');
    return { title: E[0], sub: E[1], happened: L, again: again.slice(0, 3),
      next: MODS[4] ? 'Mission 4, the Truth Vaults: the council’s old orders are somewhere beneath the council hall.' : 'Mission 4, the Truth Vaults, comes next: the council’s old orders are somewhere beneath the council hall. It is not in this build yet. Your save keeps everything you have done.' };
  },
};
NODES['m3.oren.records'] = { sp: 'oren', fx: () => G.set('orenRecords'), t: 'Six keyholders, four signed in, and twelve jars of oil in the stair on a council order. That’s not the story Sallow is telling.', end: true };
MODS[3] = M3;
