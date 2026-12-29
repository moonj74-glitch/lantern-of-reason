// Real content/engine functions in a deterministic VM; not a browser/device test.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const store=new Map();let failAt=0,writes=0,checks=0,blob,downloads=0;const toasts=[];
// injectable faults (v0.7.4): setFault(key,value) -> true throws; removeFault(key) -> true throws; readFault(key,value) -> replacement read
const F={set:null,remove:null,read:null};
const noop=()=>{},pen=new Proxy(()=>pen,{get:(o,k)=>k===Symbol.toPrimitive?()=>0:pen,set:()=>true}),node={classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},setAttribute:noop,addEventListener:noop,getContext:()=>pen,getBoundingClientRect:()=>({width:640,height:480}),querySelector:()=>node,querySelectorAll:()=>[],appendChild:noop,focus:noop};
const storage={getItem:k=>{const v=store.has(k)?store.get(k):null;return F.read?F.read(k,v):v;},setItem:(k,v)=>{v=String(v);if(++writes===failAt||F.set&&F.set(k,v))throw Error('quota');store.set(k,v);},removeItem:k=>{if(F.remove&&F.remove(k))throw Error('blocked');store.delete(k);}};
const env=()=>({console,Blob,Path2D:function(){return pen;},Date,Math,performance:{now:()=>0},navigator:{},matchMedia:()=>({matches:false,addEventListener:noop}),
 document:{querySelector:()=>node,querySelectorAll:()=>[],addEventListener:noop,documentElement:node,body:node,createElement:()=>({click(){downloads++;},remove:noop,getContext:()=>pen})},
 localStorage:storage,
 URL:{createObjectURL:b=>{blob=b;return'blob:test';},revokeObjectURL:noop},setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,confirm:()=>true});
const data=['content.js',...fs.readdirSync(path.join(root,'src')).filter(n=>/^mission\d+\.js$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]),'academy.js'].map(read).join('\n');
let engine=read('engine.js');assert(engine.includes('applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);'));
engine=engine.replace('applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);',`
globalThis.api={validateBackup,backupSnapshot,downloadBackup,restoreBackup,recoverInterruptedRestore,chooseBackup,newState,newTm,snapTake,save,openJournal,journalWindow,JOURNAL_PAGE_SIZE,fillName,speakerName,
get S(){return S},set S(v){S=v},keys:{GKEY,BKEY,RKEY,NKEY,SKEY,RESTORE_KEY,AKEY},MAPS,NOTES,CLUES,NODES,ENDING_TITLES,MODS,
pick,setD:v=>{D=v},ACADEMY,acNew,loadAcademy,academyOk,restorePlan,applySettings,get restoreBlocked(){return restoreBlocked},get D(){return D},T};
enterWorld=()=>{};showTitle=()=>{};toast=(t)=>{globalThis.toasts.push(t)};closeModal=()=>{};dropDialog=()=>{D=null};
`);
// boot(): a page load. The real engine runs from the top, including its startup recovery of an interrupted restore.
function boot(){const c=vm.createContext(env());c.window=c;c.toasts=toasts;vm.runInContext(data+'\n'+engine,c,{timeout:10000});return c;}
const ctx=boot(),a=ctx.api,clone=x=>JSON.parse(JSON.stringify(x));
async function main(){
 a.S=a.newState('Zoë 星');a.snapTake();a.save();
 for(let n=1;n<=8;n++){
   if(n>1)ctx.__LR.begin(n);
   const state=a.backupSnapshot();assert.equal(state.campaign.mission,n);assert.deepEqual(clone(a.validateBackup(clone(state))),clone(state));checks++;
   ctx.G.finish();const ended=a.backupSnapshot();assert(ended.campaign.ending);assert(a.validateBackup(ended));checks++;
 }
 const note=Object.keys(a.NOTES)[0],clue=Object.keys(a.CLUES)[0];a.S.notes[note]=['Quoted "text" & Unicode 星 preserved.'];a.S.noteOrder=[note];a.S.clues[clue]=true;a.S.clueOrder=[clue];a.S.refl=[{p:'The square',c:'A choice',tone:'good',t:'Reasoning & evidence'}];a.S.reflNew=true;a.save();
 const full=clone(a.backupSnapshot());assert.equal(Object.keys(full.starts.snaps).length,8);a.downloadBackup();assert.equal(downloads,1);assert.deepEqual(clone(a.validateBackup(JSON.parse(await blob.text()))),full);checks++;
 // Complete histories and mission-owned, phase-compatible continuations in every slot.
 const rejectUnchanged=(b,label)=>{const prior=new Map(store),count=writes;assert.throws(()=>a.restoreBackup(b),label);assert.equal(writes,count);assert.deepEqual(store,prior);checks++;};
 const historySlots=[b=>b.campaign,b=>b.previous,b=>{b.replay=clone(b.campaign);b.replay.replay=8;return b.replay;},b=>b.starts.snaps[8]];
 for(const select of historySlots)for(const field of [null,...Object.keys(full.campaign.history.m1)]){
   const b=clone(full),s=select(b);if(field===null)s.history.m1={};else delete s.history.m1[field];rejectUnchanged(b,'incomplete archived record '+field);
 }
 for(const select of historySlots)for(const change of [s=>delete s.history.m1,s=>s.history.m8=clone(s.history.m1),s=>s.map='district',s=>{s.done=false;s.resume='m2.c.7';},s=>{s.done=false;s.resume='m8.c.0';},s=>{s.done=false;s.hearing=true;s.scene='court';s.resume='m8.intro.1';}]){
   const b=clone(full);change(select(b));rejectUnchanged(b,'invalid campaign chronology or continuation');
 }
 for(let n=1;n<=8;n++){
   const base=clone(full.starts.snaps[n]);
   for(const suffix of ['intro.1','oren.hint','court','epilogue']){
     const s=clone(base);s.resume=suffix==='oren.hint'?suffix:n===1?(suffix==='court'?'hear.0':suffix==='epilogue'?'epi':suffix):'m'+n+'.'+(suffix==='court'?'c.0':suffix==='epilogue'?'epi':suffix);
     if(suffix==='court'||suffix==='epilogue'){s.hearing=true;s.scene=n===1?'hearing':'court';}
     const b=clone(full);b.campaign=s;b.starts=null;assert(a.validateBackup(b));
     a.S=s;const t=a.NODES[s.resume].t;assert.doesNotThrow(()=>typeof t==='function'?t():t);checks++;
   }
 }
 const reported=clone(full);reported.campaign=clone(full.starts.snaps[2]);reported.starts=null;reported.campaign.history.m1={};reported.campaign.resume='m2.c.7';rejectUnchanged(reported,'reported Mission 2 soft lock');
 const validM2=clone(full);validM2.campaign=clone(full.starts.snaps[2]);validM2.starts=null;Object.assign(validM2.campaign,{hearing:true,scene:'court',resume:'m2.c.7'});assert(a.validateBackup(validM2));a.S=validM2.campaign;assert.doesNotThrow(()=>a.NODES['m2.c.7'].t());checks++;
 a.S=clone(full.campaign);
 // Imported timing must be complete in every slot before any storage write.
 const slots=[
   ['campaign',b=>b.campaign],['previous',b=>b.previous],
   ['replay',b=>{b.replay=clone(b.campaign);b.replay.replay=b.replay.mission;return b.replay;}],
   ['history',b=>b.campaign.history.m1],['snapshot',b=>b.starts.snaps[1]]
 ];
 for(const [label,select] of slots){
   for(const field of [null,...Object.keys(a.newTm())]){
     const b=clone(full),record=select(b),prior=new Map(store),writeCount=writes;
     assert(record&&record.tm,label+' has a timing record');
     if(field===null)record.tm={};else delete record.tm[field];
     assert.throws(()=>a.restoreBackup(b),label+': missing '+(field||'all timing fields'));
     assert.equal(writes,writeCount,label+': no storage writes');
     assert.deepEqual(store,prior,label+': existing progress unchanged');checks++;
   }
 }
 for(const [label,mutate] of [
 ['HTML tone',b=>b.campaign.refl[0].tone='good"><img src=x>'],['HTML coordinate',b=>b.campaign.x='<img>'],['bad setting',b=>b.settings.sound='0" autofocus'],['music too loud',b=>b.settings.music=2],['music as text',b=>b.settings.music='0.5'],
 ['prototype',b=>b.campaign.flags=JSON.parse('{"__proto__":true}')],['unknown field',b=>b.campaign.unexpected=true],['unknown map',b=>b.campaign.map='unknown'],
 ['invalid mission',b=>b.campaign.mission=9],['invalid checkpoint',b=>b.starts.snaps[1].mission=8],['replay crossing campaign',b=>b.campaign.replay=8],
 ['unknown clue',b=>b.campaign.clueOrder=['unknown']],['invalid end',b=>b.campaign.ending='unknown'],['huge coordinate',b=>b.campaign.x=1e12],
 ['array settings',b=>b.settings=[]],['oversized log',b=>b.campaign.refl=Array(20001).fill(b.campaign.refl[0])],['nested unknown object',b=>b.campaign.flags.a={nested:1}]
 ]){const b=clone(full);mutate(b);assert.throws(()=>a.validateBackup(b),label);checks++;}
 // v0.8.6: Music is an optional setting: a backup with it validates and one without it still does
 {const b=clone(full);b.settings.music=0.3;assert.equal(a.validateBackup(b).settings.music,0.3);const c=clone(full);delete c.settings.music;a.validateBackup(c);checks+=2;}
 const before=new Map(store),writesBefore=writes;let readCount=0;await a.chooseBackup({size:16000001,text:async()=>{readCount++;return'';}});assert.equal(readCount,0);assert.equal(writes,writesBefore);checks++;
 await a.chooseBackup({size:8,text:async()=>'not JSON'});assert.deepEqual(store,before);checks++;
 // Failed replacement rolls every affected key back before reporting failure.
 // v0.8.8: a restore skips slots already holding the same bytes, so the file must differ for the third write to be reached
 {const diff=clone(full);diff.campaign.name='Rollback';diff.settings.text=full.settings.text==='l'?'m':'l';failAt=writes+3;assert.throws(()=>a.restoreBackup(diff));failAt=0;assert.deepEqual(store,before);checks++;}
 // Fresh-browser recovery: file contains all eight mission-entry checkpoints.
 store.clear();a.restoreBackup(full);assert.deepEqual(JSON.parse(store.get(a.keys.GKEY)),full.campaign);assert.deepEqual(JSON.parse(store.get(a.keys.NKEY)),full.starts);assert(!store.has(a.keys.RESTORE_KEY));checks++;
 // Simulate a crash after one replacement and recover on the next startup.
 const keys=[a.keys.GKEY,a.keys.BKEY,a.keys.RKEY,a.keys.NKEY,a.keys.SKEY],prior=keys.map(k=>[k,store.get(k)||null]);store.set(a.keys.RESTORE_KEY,JSON.stringify(prior));store.set(a.keys.GKEY,'partial');a.recoverInterruptedRestore();assert.equal(store.get(a.keys.GKEY),prior[0][1]);assert(!store.has(a.keys.RESTORE_KEY));checks++;
 // Imported names are literal text, never replacement-string instructions.
 for(const name of ['$`',"$'",'$&','$$',"$`$'".repeat(20)]){
   a.S=clone(full.campaign);a.S.name=name;
   const input='{name}'.repeat(600);
   assert.equal(a.fillName(input),name.repeat(600));assert.equal(a.speakerName('you'),name);checks++;
 }
 a.S=clone(full.campaign);
 // Exercise the real journal renderer at the maximum accepted collection sizes.
 const large=clone(full),ids=Object.keys(a.NOTES);
 large.campaign.notes=Object.fromEntries(ids.map((id,n)=>[id,Array.from({length:1000},(_,i)=>'NOTE_'+n+'_'+i)]));
 large.campaign.noteOrder=ids;
 large.campaign.refl=Array.from({length:20000},(_,i)=>({p:'Place '+(i%2),c:'REF_'+i,tone:'good',t:'Reflection '+i}));
 assert(a.validateBackup(large));checks++;
 a.S=clone(large.campaign);
 const noteBefore=JSON.stringify(a.S.notes),reflBefore=JSON.stringify(a.S.refl);
 for(const [tab,total,pattern] of [['notes',ids.length*1000,/NOTE_\d+_\d+/g],['back',20000,/REF_\d+/g]]){
   const seen=new Set(),pages=Math.ceil(total/a.JOURNAL_PAGE_SIZE);
   for(let page=0;page<pages;page++){
     a.openJournal(tab,page);
     const matches=node.innerHTML.match(pattern)||[];
     assert.equal(matches.length,Math.min(a.JOURNAL_PAGE_SIZE,total-page*a.JOURNAL_PAGE_SIZE));
     assert(matches.length<=12,'bounded imported records per render');
     assert((node.innerHTML.match(/<(?:p|div|h[23]|button|nav|span|b)\b/g)||[]).length<220,'bounded DOM elements');
     for(const value of matches){assert(!seen.has(value),'record appears once');seen.add(value);}
   }
   assert.equal(seen.size,total,'all journal records reachable');checks++;
 }
 assert.equal(JSON.stringify(a.S.notes),noteBefore);assert.equal(JSON.stringify(a.S.refl),reflBefore);checks++;
 a.S=clone(full.campaign);a.S.notes[note]=['<img src=x onerror=alert(1)> {name}'];
 a.S.refl=[{p:'<p>',c:'<script>',tone:'good',t:'<img> {name}'}];
 for(const tab of ['notes','back']){a.openJournal(tab);assert(!/<(?:img|script)[ >]/.test(node.innerHTML));assert(node.innerHTML.includes('&lt;'));checks++;}
 assert.deepEqual(clone(a.journalWindow(13,999)),{page:1,pages:2,start:12,end:13});
 assert.deepEqual(clone(a.journalWindow(0,-1)),{page:0,pages:1,start:0,end:0});checks++;
 a.S=clone(full.campaign);
 const html=fs.readFileSync(path.join(root,'dist/lantern-of-reason/index.html'),'utf8');for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);checks++;
 assert.equal(html,read('index.html').replace('/*CSS*/',()=>read('style.css')).replace('/*JS*/',()=>data+'\n'+read('engine.js')),'bundle exactly matches source');checks++;
 // Trade-off choices (Mission 1 rebuild, Mission 2 recommendation) record tone 'trade' through the real pick():
 // the campaign must still back up and restore after one is made. (Claude Duet, ff72b22; brought to this line in v0.8.11)
 for(const [nodeId,mission] of [['rebuild',1],['m2.c.rec',2]]){
   a.S=clone(full.starts.snaps[mission]);delete a.S.resume;const n=a.NODES[nodeId],c=n.ch.find(x=>x.why&&x.why.tone==='trade');assert(c,nodeId+' has a trade-off choice');
   a.setD({id:nodeId,node:Object.assign({},n,{key:false})}); // key:false skips the verdict card (DOM only); stats and refl are recorded first either way
   try{a.pick(c);}finally{a.setD(null);}
   assert.equal(a.S.stats.trade,1);assert.equal(a.S.refl[a.S.refl.length-1].tone,'trade');
   const b=a.backupSnapshot();assert.deepEqual(clone(a.validateBackup(clone(b))),clone(b));assert.equal(b.campaign.stats.trade,1);checks++;
 }
 a.S=clone(full.campaign);
 for(const bad of [-1,1.5,'1'])assert.throws(()=>{const b=clone(full);b.campaign.stats.trade=bad;a.validateBackup(b);});
 assert.throws(()=>{const b=clone(full);b.campaign.refl[0].tone='other';a.validateBackup(b);});checks++;
 await academyBackups(full);
 console.log(JSON.stringify({status:'PASS',checks,missions:8,scope:'Typed backups (formats 1 and 2, Lantern Academy included), exact progress round trips, malformed input and interrupted/quota restore in Node VM; no browser/device tests'}));
}

/* ---------- v0.7.4: Lantern Academy progress in backups (format 2) ---------- */
// LABELLED FIXTURES: legal Academy states built from the Academy's own data (ACADEMY.SKILLS, CARDS, WORKSHOPS, THEATRE), the way
// startAcademy() creates one. They stand in for long play; genuine played states are checked in the browser tests.
function academyFixture(name,level){
 const A=a.ACADEMY,st=a.newState(name),[sx,sy]=A.start;
 Object.assign(st,{academy:true,mission:9,map:'academy',x:sx*a.T+16,y:sy*a.T+26,dir:'u',flags:{introDone:true},ac:a.acNew()});
 const ac=st.ac;ac.started=true;
 if(level==='old'){delete ac.done;ac.skills.counterexample={show:true};ac.cards.socrates=1762000000000;ac.cardOrder=['socrates'];return st;}  // v0.7.0 shape: acNew() had no done
 if(level==='some'){ac.skills.argument={show:true,guide:true};ac.cards.socrates=1762000000000;ac.cards.liar=1762000100000;ac.cardOrder=['socrates','liar'];ac.benches.argument=2;ac.benches.theatre=1;st.picked['ac.soc.3#a']=true;return st;}
 let t=1762000000000;
 for(const [k,v] of Object.entries(A.SKILLS))if(!v.later)ac.skills[k]={show:true,guide:true,practice:true,apply:true};
 for(const c of A.CARDS.slice().reverse()){ac.cards[c.id]=t+=60000;ac.cardOrder.push(c.id);}
 for(const W of Object.values(A.WORKSHOPS))for(const b of W.benches)ac.benches[b.id]=b.steps.length;
 ac.benches.theatre=A.THEATRE.scenes.length;ac.done={socfriend:true};
 st.picked['ac.soc.3#a']=true;st.refl=[{p:'Socrates’ Square',c:'A courageous retreat',tone:'good',t:'One case breaks an “always” claim. “Quoted” & 星'}];st.reflNew=true;
 return st;
}
const snapshotOf=()=>new Map(store);
async function academyBackups(full){
 const K=a.keys,ALL=[K.GKEY,K.BKEY,K.RKEY,K.NKEY,K.SKEY,K.AKEY],raw=()=>Object.fromEntries(ALL.map(k=>[k,store.has(k)?store.get(k):null]));
 const ok=(cond,label)=>{assert(cond,label);checks++;};
 const rejectUnchanged=(b,label)=>{const prior=snapshotOf(),count=writes;assert.throws(()=>a.restoreBackup(b),label);assert.equal(writes,count,label+': no writes');assert.deepEqual(store,prior,label+': nothing changed');checks++;};
 // Every named milestone G.acSet is called with in academy.js is one the validator accepts.
 const used=[...read('academy.js').matchAll(/acSet\('([^']+)'\)/g)].map(m=>m[1]),listed=JSON.parse(read('engine.js').match(/const AC_MILESTONES = (\[[^\]]*\])/)[1].replace(/'/g,'"'));
 ok(used.length>0&&used.every(id=>listed.includes(id)),'every G.acSet milestone is listed');
 // A. an Academy-only player: the download holds the Academy, and no campaign
 store.clear();a.S=academyFixture('Mira-only 星','full');a.save();
 const onlyStored=JSON.parse(store.get(K.AKEY));
 let b=a.backupSnapshot();ok(b.format===2&&b.campaign===null&&b.replay===null&&b.starts===null,'Academy-only backup is format 2 with no campaign');
 assert.deepEqual(clone(b.academy),onlyStored);checks++;
 const dl0=downloads,before=snapshotOf();a.downloadBackup();ok(downloads===dl0+1,'Academy-only download is made');
 const fileA=JSON.parse(await blob.text());assert.deepEqual(fileA.academy,onlyStored);assert(JSON.parse(store.get('lantern.backupnote.v1')).lastBackupAt>0,'the date of the last backup is noted');store.delete('lantern.backupnote.v1');assert.deepEqual(store,before,'download changes no other storage');checks++;
 assert.deepEqual(clone(a.S),onlyStored,'download changes no live state');checks++;
 // the stored Academy is exported when another slot (a campaign) is the active game
 a.S=clone(full.campaign);b=a.backupSnapshot();assert.deepEqual(clone(b.academy),onlyStored);assert.deepEqual(clone(b.campaign),clone(full.campaign));checks++;
 // an Academy dialogue in progress: the export uses the encounter's checkpoint, exactly as save() does
 a.S=academyFixture('Checkpoint','some');ctx.__LR.say('ac.liar');ok(a.D&&a.D.ck&&a.D.ck.node==='ac.liar','dialogue checkpoint open');
 a.save();const ckSaved=JSON.parse(store.get(K.AKEY));b=a.backupSnapshot();ok(b.academy.resume==='ac.liar','checkpoint node exported');assert.deepEqual(clone(b.academy),ckSaved);checks++;
 a.S=null;
 // B. restore that Academy-only file into a fresh profile
 store.clear();a.restoreBackup(fileA);
 ok(store.get(K.AKEY)===JSON.stringify(fileA.academy)&&!store.has(K.GKEY)&&!store.has(K.BKEY)&&!store.has(K.RKEY)&&!store.has(K.NKEY)&&!store.has(K.RESTORE_KEY),'Academy-only restore into a fresh profile');
 ok(a.S===null,'restore leaves no live game (stale state dropped)');
 const loaded=a.loadAcademy();assert.deepEqual(clone(loaded),fileA.academy);ok(loaded.ac.cardOrder.length===a.ACADEMY.CARDS.length,'ordinary Academy load returns every card, once');
 // older Academy state (no ac.done) and a part-way state both validate and round-trip exactly
 for(const level of ['old','some']){store.clear();a.S=academyFixture('Lvl '+level,level);a.save();const st=JSON.parse(store.get(K.AKEY));a.S=null;const bb=clone(a.backupSnapshot());assert.deepEqual(bb.academy,st);store.clear();a.restoreBackup(bb);ok(store.get(K.AKEY)===JSON.stringify(st),level+' Academy state round-trips');}
 // C. everything at once: campaign, its backup copy, replay, mission starts, settings and the Academy
 store.clear();
 const acad=academyFixture('Both','full'),camp=clone(full.campaign),prev=clone(full.starts.snaps[7]),rep=clone(full.starts.snaps[6]);rep.replay=6;
 store.set(K.GKEY,JSON.stringify(camp));store.set(K.BKEY,JSON.stringify(prev));store.set(K.RKEY,JSON.stringify(rep));store.set(K.NKEY,JSON.stringify(full.starts));store.set(K.AKEY,JSON.stringify(acad));
 a.S=null;const combined=clone(a.backupSnapshot());
 ok(combined.campaign&&combined.previous&&combined.replay&&combined.starts&&combined.academy&&Object.keys(combined.starts.snaps).length===8,'combined backup has all six parts');
 const expectRaw={[K.GKEY]:JSON.stringify(combined.campaign),[K.BKEY]:JSON.stringify(combined.previous),[K.RKEY]:JSON.stringify(combined.replay),[K.NKEY]:JSON.stringify(combined.starts),[K.SKEY]:JSON.stringify(combined.settings),[K.AKEY]:JSON.stringify(combined.academy)};
 store.clear();a.restoreBackup(combined);assert.deepEqual(raw(),expectRaw,'combined restore: every slot exactly as in the file');checks++;
 // legal states for all eight missions in every campaign slot; mission 9 / Academy states are refused there
 for(let n=1;n<=8;n++){const bb=clone(combined);bb.campaign=clone(full.starts.snaps[n]);bb.starts=null;bb.previous=clone(full.starts.snaps[n]);bb.replay=clone(full.starts.snaps[n]);bb.replay.replay=n;assert(a.validateBackup(bb));checks++;}
 for(const slot of ['campaign','previous','replay'])rejectUnchanged(Object.assign(clone(combined),{[slot]:clone(acad)}),'an Academy state in the '+slot+' slot');
 {const bb=clone(combined);bb.campaign.mission=9;rejectUnchanged(bb,'campaign mission 9');}
 {const bb=clone(combined);bb.starts.snaps[1]=clone(acad);rejectUnchanged(bb,'Academy state as a mission start');}
 // D. format 1 (every file made before v0.7.4): its original contract, and the Academy slot is never touched
 const f1=clone(full);delete f1.academy;f1.format=1;
 const acadBytes=JSON.stringify(academyFixture('Kept','some'));
 store.clear();store.set(K.AKEY,acadBytes);
 let plan=a.restorePlan(a.validateBackup(f1));ok(plan.find(p=>p.part==='academy').act==='kept','format 1 preview: Academy kept');
 a.restoreBackup(f1);ok(store.get(K.AKEY)===acadBytes&&store.get(K.GKEY)===JSON.stringify(f1.campaign),'format 1 restore leaves the Academy bytes identical');
 store.clear();a.restoreBackup(f1);ok(!store.has(K.AKEY),'format 1 restore into a fresh profile adds no Academy');
 {const bb=clone(f1);bb.academy=null;rejectUnchanged(bb,'format 1 with an academy field');}
 {const bb=clone(f1);bb.campaign=null;bb.replay=null;bb.starts=null;rejectUnchanged(bb,'format 1 still needs a campaign or replay');}
 // format 2 with academy:null removes the device's Academy, and says so in the preview
 const f2null=clone(combined);f2null.academy=null;store.clear();store.set(K.AKEY,acadBytes);
 plan=a.restorePlan(a.validateBackup(f2null));ok(plan.find(p=>p.part==='academy').act==='remove','format 2 preview: Academy will be removed');
 a.restoreBackup(f2null);ok(!store.has(K.AKEY),'format 2 with academy null removes the Academy');
 // E. refused before any change
 store.clear();for(const [k,v] of Object.entries(expectRaw))store.set(k,v);
 const bad=[['missing academy',x=>{delete x.academy;}],['format 3',x=>{x.format=3;}],['format as text',x=>{x.format='2';}],['wrong app',x=>{x.app='other';}],['nothing in it',x=>{x.campaign=x.previous=x.replay=x.starts=x.academy=null;}],
  ['academy not an object',x=>{x.academy=[];}],['academy:false',x=>{x.academy.academy=false;}],['academy mission 8',x=>{x.academy.mission=8;}],['academy map',x=>{x.academy.map='district';}],
  ['x negative',x=>{x.academy.x=-1;}],['x off the map',x=>{x.academy.x=a.MAPS.academy.W*a.T;}],['y off the map',x=>{x.academy.y=a.MAPS.academy.H*a.T;}],['x text',x=>{x.academy.x='4';}],['x huge',x=>{x.academy.x=1e300;}],
  ['unknown card',x=>{x.academy.ac.cards.dragon=1;x.academy.ac.cardOrder.push('dragon');}],['card missing from order',x=>{x.academy.ac.cardOrder.pop();}],['order without card',x=>{delete x.academy.ac.cards[x.academy.ac.cardOrder[0]];}],
  ['duplicate in order',x=>{x.academy.ac.cardOrder[1]=x.academy.ac.cardOrder[0];}],['card time 0',x=>{x.academy.ac.cards.socrates=0;}],['card time negative',x=>{x.academy.ac.cards.socrates=-5;}],['card time text',x=>{x.academy.ac.cards.socrates='now';}],['card time far future',x=>{x.academy.ac.cards.socrates=1e15;}],
  ['unknown skill',x=>{x.academy.ac.skills.alchemy={show:true};}],['unknown stage',x=>{x.academy.ac.skills.argument.master=true;}],['stage false',x=>{x.academy.ac.skills.argument.show=false;}],
  ['unknown bench',x=>{x.academy.ac.benches.forge=1;}],['bench past its steps',x=>{x.academy.ac.benches.argument=5;}],['Forge bench past its steps',x=>{x.academy.ac.benches.conditionals=5;}],['bench negative',x=>{x.academy.ac.benches.argument=-1;}],['bench fraction',x=>{x.academy.ac.benches.argument=1.5;}],['theatre past its scenes',x=>{x.academy.ac.benches.theatre=5;}],
  ['unknown milestone',x=>{x.academy.ac.done.secret=true;}],['milestone false',x=>{x.academy.ac.done.socfriend=false;}],['ac extra field',x=>{x.academy.ac.extra=1;}],['ac prototype key',x=>{x.academy.ac.cards=JSON.parse('{"__proto__":1}');}],
  ['ac missing',x=>{delete x.academy.ac;}],['ac.started text',x=>{x.academy.ac.started='yes';}],['history in the Academy',x=>{x.academy.history=clone(full.campaign.history);}],['replay field',x=>{x.academy.replay=1;}],
  ['campaign resume node',x=>{x.academy.resume='m2.c.7';}],['unknown resume node',x=>{x.academy.resume='ac.nothing';}],['in a hearing',x=>{x.academy.hearing=true;}],['note from a mission',x=>{x.academy.noteMis={[Object.keys(a.NOTES)[0]]:3};}],
  ['name too long',x=>{x.academy.name='x'.repeat(101);}],['unknown field',x=>{x.academy.secret=1;}],['missing timing',x=>{delete x.academy.tm;}]];
 for(const [label,mutate] of bad){const bb=clone(combined);mutate(bb);rejectUnchanged(bb,label);}
 const prior=snapshotOf();let reads=0;
 await a.chooseBackup({size:16000001,text:async()=>{reads++;return'';}});ok(reads===0&&store.size===prior.size,'oversize file never read');
 for(const t of ['{not json',JSON.stringify(Object.assign(clone(combined),{format:3})),JSON.stringify((()=>{const x=clone(combined);delete x.academy;return x;})())]){toasts.length=0;await a.chooseBackup({size:t.length,text:async()=>t});assert.deepEqual(store,prior);ok(toasts.some(m=>/not a valid Lantern of Reason backup/.test(m)),'invalid file refused with a message');}
 // an unreadable Academy on this device: no file, an honest message, nothing changed (never a "complete" file without it)
 for(const [label,bytes] of [['not JSON','{oops'],['unknown card',JSON.stringify(Object.assign(academyFixture('U','some'),{}),(k,v)=>k==='cardOrder'?v.concat(['dragon']):v)]]){
  store.set(K.AKEY,bytes);const p=snapshotOf(),dl=downloads;toasts.length=0;a.S=clone(full.campaign);a.downloadBackup();
  ok(downloads===dl&&toasts.some(m=>/Academy progress on this device could not be read/.test(m)),'unreadable Academy ('+label+'): no download, honest message');assert.deepEqual(store,p);checks++;
 }
 a.S=null;
 // F. faults during restore: every slot comes back with its exact old bytes and existence
 const seed=()=>{store.clear();store.set(K.GKEY,JSON.stringify(full.starts.snaps[3]));store.set(K.SKEY,JSON.stringify(full.settings));store.set(K.AKEY,acadBytes);store.set('lantern.playtest.v1','{"m1":{"fun":"yes"}}');store.set('lantern.playtest.replay.v1','{}');};
 const faults=[
  ['rollback record write',()=>{F.set=k=>k===K.RESTORE_KEY;}],
  ['Academy replacement',()=>{F.set=k=>k===K.AKEY;}],
  ['a later replacement after earlier writes',()=>{F.set=k=>k===K.NKEY;}],
  ['deleting a slot the backup lacks',()=>{F.remove=k=>k===K.AKEY;},true],
  // v0.8.8: the read after the Academy slot is written (a restore now also reads each slot before writing it)
  ['read-back check',()=>{let w=false;F.set=k=>{if(k===K.AKEY)w=true;return false;};F.read=(k,v)=>k===K.AKEY&&w?'tampered':v;}],
 ];
 for(const [label,arm,useNull] of faults){
  seed();const p=snapshotOf();arm();const file=useNull?f2null:combined;
  assert.throws(()=>a.restoreBackup(file),label);F.set=F.remove=F.read=null;
  assert.deepEqual(store,p,label+': exact rollback');ok(!a.restoreBlocked,label+': not blocked after a successful rollback');
 }
 // an interruption part-way (6-slot record) recovers on the next page load
 seed();const p6=snapshotOf(),rows6=ALL.map(k=>[k,store.has(k)?store.get(k):null]);
 store.set(K.RESTORE_KEY,JSON.stringify(rows6));store.set(K.GKEY,'partial');store.set(K.AKEY,'partial');store.delete(K.SKEY);
 let page=boot();ok(!page.api.restoreBlocked,'6-slot interruption recovered at startup');assert.deepEqual(store,p6);checks++;
 // the old 5-slot record (from v0.6.x-v0.7.3) still recovers and leaves the Academy alone
 seed();const p5=snapshotOf(),rows5=ALL.slice(0,5).map(k=>[k,store.has(k)?store.get(k):null]);
 store.set(K.RESTORE_KEY,JSON.stringify(rows5));store.set(K.GKEY,'partial');page=boot();ok(!page.api.restoreBlocked,'5-slot interruption recovered at startup');assert.deepEqual(store,p5);checks++;
 // v0.8.8: the 4-slot record of a new campaign (campaign, backup copy, replay, mission starts) recovers and leaves settings and the Academy alone
 seed();const p4=snapshotOf(),rows4=ALL.slice(0,4).map(k=>[k,store.has(k)?store.get(k):null]);
 store.set(K.RESTORE_KEY,JSON.stringify(rows4));store.set(K.GKEY,'partial');store.set(K.NKEY,'partial');page=boot();ok(!page.api.restoreBlocked,'4-slot new-campaign interruption recovered at startup');assert.deepEqual(store,p4);checks++;
 // malformed records are refused and kept, and nothing is written while they wait
 for(const [label,rows] of [['unordered',[rows6[1],rows6[0],...rows6.slice(2)]],['unrelated target',rows6.slice(0,5).concat([['lantern.playtest.v1',null]])],['seven rows',rows6.concat([rows6[0]])],['four rows, not the campaign four',rows6.slice(1,5)],['number value',rows6.map((r,i)=>i?r:[r[0],5])],['not rows',{a:1}]]){
  seed();store.set(K.RESTORE_KEY,JSON.stringify(rows));const p=snapshotOf();page=boot();ok(page.api.restoreBlocked,'malformed record ('+label+') blocks');
  page.api.S=academyFixture('Blocked','some');ok(page.api.save(true)===false,label+': an Academy save is refused');page.api.S=clone(full.campaign);ok(page.api.save(true)===false,label+': a campaign save is refused');
  assert.deepEqual(store,p,label+': record and every slot kept');checks++;
 }
 // recovery itself fails (storage still full): Academy and campaign writes stay blocked; once storage works, the next load recovers
 seed();const pr=snapshotOf();store.set(K.RESTORE_KEY,JSON.stringify(rows6));store.set(K.AKEY,'partial');const pFull=snapshotOf();
 F.set=()=>true;page=boot();F.set=null;ok(page.api.restoreBlocked,'recovery failing at startup blocks');
 page.api.S=academyFixture('Blocked','some');ok(page.api.save(true)===false,'blocked: Academy save refused');page.api.S=clone(full.campaign);ok(page.api.save(true)===false,'blocked: campaign save refused');
 page.api.S=null;page.api.applySettings();ok(page.api.restoreBlocked,'still blocked after a settings change (no proof of recovery)');assert.deepEqual(store,pFull);checks++;
 page=boot();ok(!page.api.restoreBlocked,'with storage working again, the next load recovers');assert.deepEqual(store,pr);checks++;
 // a restore whose rollback also fails: blocked for every slot, Academy included, until a later load recovers
 seed();const pb=snapshotOf();
 let n=0;F.set=k=>{if(k===K.RESTORE_KEY)return false;n++;return n>=3;};
 assert.throws(()=>a.restoreBackup(combined));F.set=null;ok(a.restoreBlocked,'rollback failure blocks');
 a.S=academyFixture('Late','some');ok(a.save(true)===false,'rollback failure: Academy save refused');a.S=null;
 page=boot();ok(!page.api.restoreBlocked,'next load recovers');assert.deepEqual(store,pb);checks++;
 ok(store.get('lantern.playtest.v1')==='{"m1":{"fun":"yes"}}'&&store.get('lantern.playtest.replay.v1')==='{}','playtest answers never touched');
 // v0.8.15 (Codex, Round 6 rerun): a main save that reads but cannot be loaded is not copied over the good backup
 {store.clear();page=boot();const b=page.api,G=b.keys.GKEY,B=b.keys.BKEY;b.S=b.newState('Tester');b.save(true);b.S.flags.one=1;b.save(true);const good=store.get(B);assert(JSON.parse(good).name==='Tester');
  for(const spoil of [s=>{s.flags=[];},s=>{s.x='left';},s=>{s.v=9;},s=>{s.replay=3;}]){
   store.set(B,good);const bad=JSON.parse(good);spoil(bad);store.set(G,JSON.stringify(bad));page=boot();const c=page.api;c.S=JSON.parse(good);c.S.flags.two=1;
   F.set=k=>k===G;ok(c.save(true)===false,'the save itself is refused');ok(store.get(B)===good,'the good backup is still the good one: '+spoil);F.set=null;
   ok(c.save(true)===true&&JSON.parse(store.get(G)).flags.two===1&&store.get(B)===good,'the next save works, the good backup stays');
   ok(c.save(true)===true&&store.get(B)===good,'an unchanged explicit save keeps the distinct rollback point');
   c.S.flags.three=1;
   ok(c.save(true)===true&&JSON.parse(store.get(B)).flags.two===1&&!JSON.parse(store.get(B)).flags.three,'the next real change rotates the recovered primary');}
  // no good backup to protect: what is there is kept, as before
  store.clear();const odd=JSON.parse(good);odd.v=9;store.set(G,JSON.stringify(odd));page=boot();page.api.S=page.api.newState('New');ok(page.api.save(true)===true&&JSON.parse(store.get(B)).v===9,'a save this version cannot load is still kept when there is no better backup');}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
