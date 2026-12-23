// Real content/engine functions in a deterministic VM; not a browser/device test.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const store=new Map();let failAt=0,writes=0,checks=0,blob,downloads=0;
const noop=()=>{},node={classList:{add:noop,remove:noop,toggle:noop},style:{},dataset:{},setAttribute:noop,addEventListener:noop,getContext:()=>({}),getBoundingClientRect:()=>({width:640,height:480}),querySelector:()=>node,querySelectorAll:()=>[],appendChild:noop,focus:noop};
const ctx=vm.createContext({console,Blob,Date,Math,performance:{now:()=>0},navigator:{},matchMedia:()=>({matches:false,addEventListener:noop}),
 document:{querySelector:()=>node,querySelectorAll:()=>[],addEventListener:noop,documentElement:node,body:node,createElement:()=>({click(){downloads++;},remove:noop,getContext:()=>({})})},
 localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(++writes===failAt)throw Error('quota');store.set(k,v);},removeItem:k=>store.delete(k)},
 URL:{createObjectURL:b=>{blob=b;return'blob:test';},revokeObjectURL:noop},setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,confirm:()=>true});ctx.window=ctx;
const data=['content.js',...fs.readdirSync(path.join(root,'src')).filter(n=>/^mission\d+\.js$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]),'steelman-gym.js','curriculum.js'].map(read).join(read('index.html').includes('\r\n')?'\r\n':'\n');
let engine=read('engine.js');assert(engine.includes('applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);'));
engine=engine.replace('applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);',`
globalThis.api={validateBackup,backupSnapshot,downloadBackup,restoreBackup,recoverInterruptedRestore,chooseBackup,newState,newTm,snapTake,save,openJournal,journalWindow,JOURNAL_PAGE_SIZE,fillName,speakerName,
get S(){return S},set S(v){S=v},keys:{GKEY,BKEY,RKEY,NKEY,SKEY,RESTORE_KEY},MAPS,NOTES,CLUES,NODES,ENDING_TITLES,MODS,pick,setD:v=>{D=v}};
enterWorld=()=>{};showTitle=()=>{};toast=()=>{};closeModal=()=>{};dropDialog=()=>{D=null};
`);
vm.runInContext(data+'\n'+engine,ctx,{timeout:10000});const a=ctx.api,clone=x=>JSON.parse(JSON.stringify(x));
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
 ['HTML tone',b=>b.campaign.refl[0].tone='good"><img src=x>'],['HTML coordinate',b=>b.campaign.x='<img>'],['bad setting',b=>b.settings.sound='0" autofocus'],
 ['prototype',b=>b.campaign.flags=JSON.parse('{"__proto__":true}')],['unknown field',b=>b.campaign.unexpected=true],['unknown map',b=>b.campaign.map='unknown'],
 ['invalid mission',b=>b.campaign.mission=9],['invalid checkpoint',b=>b.starts.snaps[1].mission=8],['replay crossing campaign',b=>b.campaign.replay=8],
 ['unknown clue',b=>b.campaign.clueOrder=['unknown']],['invalid end',b=>b.campaign.ending='unknown'],['huge coordinate',b=>b.campaign.x=1e12],
 ['array settings',b=>b.settings=[]],['oversized log',b=>b.campaign.refl=Array(20001).fill(b.campaign.refl[0])],['nested unknown object',b=>b.campaign.flags.a={nested:1}]
 ]){const b=clone(full);mutate(b);assert.throws(()=>a.validateBackup(b),label);checks++;}
 const before=new Map(store),writesBefore=writes;let readCount=0;await a.chooseBackup({size:16000001,text:async()=>{readCount++;return'';}});assert.equal(readCount,0);assert.equal(writes,writesBefore);checks++;
 await a.chooseBackup({size:8,text:async()=>'not JSON'});assert.deepEqual(store,before);checks++;
 // Failed replacement rolls every affected key back before reporting failure.
 failAt=writes+3;assert.throws(()=>a.restoreBackup(full));failAt=0;assert.deepEqual(store,before);checks++;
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
 // Trade-off choices (Mission 1 rebuild, Mission 2 recommendation) record tone 'trade' through the real pick():
 // the campaign must still back up and restore after one is made.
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
 const html=fs.readFileSync(path.join(root,'dist/lantern-of-reason/index.html'),'utf8');for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);checks++;
 assert.equal(html,read('index.html').replace('/*CSS*/',()=>read('style.css')).replace('/*JS*/',()=>data+(read('index.html').includes('\r\n')?'\r\n':'\n')+read('engine.js')),'bundle exactly matches source');checks++;
 console.log(JSON.stringify({status:'PASS',checks,missions:8,scope:'Typed backups, exact progress round trips, malformed input and interrupted/quota restore in Node VM; no browser/device tests'}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
