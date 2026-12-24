// Older saves and backups in the current line: real engine/content code from src/ in a Node VM with an in-memory
// localStorage. Not a browser or device test. Synthetic players only.
//  - tests/fixtures/old-saves/*.json were written by the REAL code of earlier versions (v0.6.0 .. v0.7.0) via
//    tests/make-old-save-fixtures.js: device storage (campaign, its backup slot, mission-entry snapshots, a replay, settings)
//    and, from v0.6.0 with backups onward, a downloaded backup file.
//  - Older shapes the git history doesn't hold are derived from those by removing what the older versions didn't write,
//    as recorded in the engine itself: v0.5.0 kept no mission-entry snapshots and no noteMis (tests/replay.py O); older
//    timing records lack shown / missed / ledgerMiss (the engine reads each as `|| 0`).
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const KEYS={GKEY:'lantern.save.v1',BKEY:'lantern.save.backup.v1',RKEY:'lantern.replay.v1',NKEY:'lantern.starts.v1',SKEY:'lantern.settings.v1'};
const HOOK='applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);';
const sep=read('index.html').includes('\r\n')?'\r\n':'\n';
const DATA=['content.js',...fs.readdirSync(path.join(root,'src')).filter(n=>/^mission\d+\.js$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]),'academy.js'].map(read).join(sep);
const ENGINE=read('engine.js');assert(ENGINE.includes(HOOK));
// Boot the current game against a given device storage (a Map), the way a player's browser would on page load.
function boot(store){
  const noop=()=>{},node={classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},setAttribute:noop,addEventListener:noop,getContext:()=>({}),getBoundingClientRect:()=>({width:640,height:480}),querySelector:()=>node,querySelectorAll:()=>[],appendChild:noop,focus:noop};
  const io={writes:0,blob:null};
  const ctx=vm.createContext({console,Blob,Date,Math,performance:{now:()=>0},navigator:{},matchMedia:()=>({matches:false,addEventListener:noop}),
    document:{querySelector:()=>node,querySelectorAll:()=>[],addEventListener:noop,documentElement:node,body:node,createElement:()=>({click:noop,remove:noop,getContext:()=>({})})},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{io.writes++;store.set(k,String(v));},removeItem:k=>{io.writes++;store.delete(k);}},
    URL:{createObjectURL:b=>{io.blob=b;return'blob:test';},revokeObjectURL:noop},setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,confirm:()=>true});
  ctx.window=ctx;
  vm.runInContext(DATA+'\n'+ENGINE.replace(HOOK,'globalThis.api={validateBackup,backupSnapshot,downloadBackup,restoreBackup,loadSave,loadReplay,resumeSaved,replayList,save,get S(){return S},set S(v){S=v}};enterWorld=()=>{};showTitle=()=>{};toast=()=>{};closeModal=()=>{};dropDialog=()=>{};'),ctx,{timeout:10000});
  return {a:ctx.api,io};
}
const J=x=>JSON.stringify(x),P=s=>JSON.parse(s),clone=x=>P(J(x));
const fixtures=fs.readdirSync(path.join(__dirname,'fixtures','old-saves')).filter(f=>f.endsWith('.json')).sort().map(f=>P(fs.readFileSync(path.join(__dirname,'fixtures','old-saves',f),'utf8')));
const results=[];
function test(name,fn){try{fn();results.push(['PASS',name]);}catch(e){results.push(['FAIL',name,e&&e.message?e.message.split('\n')[0]:String(e)]);}}
const PROGRESS=['name','mission','flags','clues','clueOrder','notes','noteOrder','picked','trust','bond','purse','history','ledger','tried','stats','refl','seed','started','noteMis'];
const sameProgress=(x,y,label)=>{for(const k of PROGRESS)assert.equal(J(x[k]),J(y[k]),label+': '+k);};
const storageOf=m=>new Map(Object.entries(m));
// A backup made now, restored into a fresh browser, must give back every stored slot exactly.
function roundTrip(store,label,expect=store){
  const {a,io}=boot(store),before=new Map(store);
  const b=a.backupSnapshot();
  assert.deepEqual(store,before,label+': making a backup changes nothing on the device');
  a.downloadBackup();assert(io.blob,label+': download offered');
  const fresh=new Map(),f=boot(fresh).a;f.restoreBackup(P(J(b)));
  for(const k of [KEYS.GKEY,KEYS.BKEY,KEYS.RKEY,KEYS.NKEY])assert.equal(fresh.get(k),expect.get(k),label+': '+k+' restored exactly');
  assert.equal(J(P(fresh.get(KEYS.SKEY))),J(Object.assign({text:'m',instant:false,reduced:false,left:false,sound:0.5,music:0.5},P(store.get(KEYS.SKEY)||'{}'))),label+': settings restored');
  return {b,fresh};
}

assert(fixtures.length>=5,'fixtures from at least five earlier versions');
for(const fx of fixtures){
  const tag='v'+fx.version+' ('+fx.commit+')',S0=fx.storage;
  test(tag+' save: Continue offers the same campaign, mission and replays',()=>{
    const store=storageOf(S0),{a}=boot(store),sv=a.loadSave();
    assert.equal(J(sv),S0[KEYS.GKEY]);assert.equal(sv.mission,5);
    assert.equal(J(a.replayList(sv).map(r=>[r.n,r.ok])),J([[1,true],[2,true],[3,true],[4,true]]));
    assert.equal(J(a.loadReplay()),S0[KEYS.RKEY]);
  });
  test(tag+' save: resuming and saving keeps all progress',()=>{
    const store=storageOf(S0),{a}=boot(store);a.resumeSaved(a.loadSave());a.save();
    sameProgress(P(store.get(KEYS.GKEY)),P(S0[KEYS.GKEY]),tag);assert.equal(store.get(KEYS.BKEY),S0[KEYS.GKEY],'previous save kept as the backup slot');
    assert.equal(store.get(KEYS.NKEY),S0[KEYS.NKEY]);assert.equal(store.get(KEYS.RKEY),S0[KEYS.RKEY]);
  });
  test(tag+' save: backup -> fresh-browser restore round-trips every slot',()=>roundTrip(storageOf(S0),tag));
  if(fx.backupWithoutReplay)test(tag+' backup file: restores in this build, over other progress, exactly',()=>{
    const store=storageOf({[KEYS.GKEY]:'{"other":true}'}),{a}=boot(store);a.restoreBackup(clone(fx.backupWithoutReplay));
    assert.equal(store.get(KEYS.GKEY),J(fx.backupWithoutReplay.campaign));assert.equal(store.get(KEYS.NKEY),J(fx.backupWithoutReplay.starts));
    assert.equal(store.has(KEYS.RKEY),false);sameProgress(a.loadSave(),fx.backupWithoutReplay.campaign,tag);
  });
}
test('a damaged main save never replaces the good backup copy, even when the new save fails',()=>{
  const S0=fixtures[0].storage,good=S0[KEYS.BKEY]||S0[KEYS.GKEY];
  for(const bad of ['{"v":1,"map":7}','{broken']){
    const store=storageOf(Object.assign({},S0,{[KEYS.GKEY]:bad,[KEYS.BKEY]:good})),{a}=boot(store),sv=a.loadSave();
    assert.equal(J(sv),good);a.resumeSaved(sv);
    const set=store.set;store.set=(k,v)=>{if(k===KEYS.GKEY)throw Error('quota');return set.call(store,k,v);};
    assert.equal(a.save(true),false);assert.equal(store.get(KEYS.BKEY),good,'backup copy kept after a failed save: '+bad);
    store.set=set;assert.equal(a.save(true),true);sameProgress(P(store.get(KEYS.GKEY)),P(good),bad);assert.equal(store.get(KEYS.BKEY),good,'backup copy kept: '+bad);
  }
});
const base=fixtures.find(f=>f.commit==='ec46c70');assert(base&&base.version==='0.6.0','v0.6.0 storage fixture');
const derive=(edit)=>{const st=clone(base.storage),c=P(st[KEYS.GKEY]),p=P(st[KEYS.BKEY]),r=P(st[KEYS.RKEY]),n=P(st[KEYS.NKEY]);edit({st,c,p,r,n});
  st[KEYS.GKEY]=J(c);st[KEYS.BKEY]=J(p);if(st[KEYS.RKEY]!==undefined)st[KEYS.RKEY]=J(r);if(st[KEYS.NKEY]!==undefined)st[KEYS.NKEY]=J(n);return st;};
// v0.5.0: no mission-entry snapshots, no replay slot, notes without noteMis.
const v050=derive(({st,c,p})=>{delete st[KEYS.NKEY];delete st[KEYS.RKEY];for(const s of [c,p])delete s.noteMis;});
test('v0.5.0-shape save: continues, finished missions listed as not replayable, backup round-trips',()=>{
  const store=storageOf(v050),{a}=boot(store),sv=a.loadSave();assert.equal(J(sv),v050[KEYS.GKEY]);
  assert.equal(J(a.replayList(sv).map(r=>[r.n,r.ok])),J([[1,false],[2,false],[3,false],[4,false]]));
  const {b}=roundTrip(store,'v0.5.0');assert.equal(b.starts,null);assert.equal(b.replay,null);
});
// Older timing records: shown / missed / ledgerMiss absent wherever a timing record is kept.
const OLD_TM=['shown','missed','ledgerMiss'];
const oldTiming=derive(({c,p,r,n})=>{const all=[c,p,r,...Object.values(n.snaps)];for(const s of all)for(const t of [s.tm,...Object.values(s.history).map(h=>h.tm)])for(const k of OLD_TM)delete t[k];});
test('older-timing save: plays on and keeps progress (engine reads missing counters as 0)',()=>{
  const store=storageOf(oldTiming),{a}=boot(store),sv=a.loadSave();assert.equal(J(sv),oldTiming[KEYS.GKEY]);a.resumeSaved(sv);a.save();sameProgress(P(store.get(KEYS.GKEY)),sv,'older timing');
});
test('older-timing save: backup can be made and restores every slot, missing counters as 0',()=>{
  const fill=s=>{const o=P(s);for(const st of o.snaps?Object.values(o.snaps):[o])for(const t of [st.tm,...Object.values(st.history).map(h=>h.tm)])for(const k of OLD_TM)if(!(k in t))t[k]=0;return J(o);};
  // Exact expectation: identical storage except the three counters, added as 0, the value the game already shows for them.
  const expect=new Map(Object.entries(oldTiming).map(([k,v])=>[k,k===KEYS.SKEY?v:fill(v)]));
  const store=storageOf(oldTiming),{fresh}=roundTrip(store,'older timing',expect);
  const noTm=s=>{const o=P(s);delete o.tm;for(const h of Object.values(o.history))delete h.tm;return o;};
  for(const k of [KEYS.GKEY,KEYS.BKEY,KEYS.RKEY])sameProgress(noTm(fresh.get(k)),noTm(oldTiming[k]),'older timing '+k);
});
test('older-timing backup FILE (made elsewhere) is still refused on import, nothing changes',()=>{
  // Completing missing counters happens only when this build makes a backup; an imported file must already be complete.
  const b=clone(fixtures.find(f=>f.backupWithoutReplay).backupWithoutReplay);delete b.campaign.tm.shown;
  const store=storageOf(base.storage),before=new Map(store),{a}=boot(store);assert.throws(()=>a.restoreBackup(b));assert.deepEqual(store,before);
});
// Shapes the game still continues but cannot back up yet: the refusal must leave every slot untouched (see open questions).
const noTiming=derive(({c,p})=>{for(const s of [c,p]){delete s.tm;for(const h of Object.values(s.history))delete h.tm;}});
const preCampaign=derive(({st,c,p})=>{delete st[KEYS.NKEY];delete st[KEYS.RKEY];for(const s of [c,p]){for(const k of ['mission','history','purse'])delete s[k];Object.assign(s,{map:'district',x:656,y:250,flags:{introDone:true},clues:{},clueOrder:[],tried:{},ledger:{}});}});
for(const [label,st,mission] of [['save with no timing record',noTiming,5],['pre-campaign Mission 1 save (no mission/history/purse)',preCampaign,1]])
  test(label+': continues; a refused backup changes nothing',()=>{
    const store=storageOf(st),{a,io}=boot(store),sv=a.loadSave();assert.equal(J(sv),st[KEYS.GKEY]);assert.equal(sv.mission||1,mission);
    const before=new Map(store),w=io.writes;assert.throws(()=>a.backupSnapshot());a.downloadBackup();assert.equal(io.blob,null);assert.equal(io.writes,w);assert.deepEqual(store,before);
  });

for(const r of results)console.log(r.join(' | '));
const failed=results.filter(r=>r[0]==='FAIL').length;
console.log('---\n'+(results.length-failed)+' passed, '+failed+' failed, '+results.length+' total');
if(failed)process.exitCode=1;
