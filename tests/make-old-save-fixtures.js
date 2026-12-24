// Writes tests/fixtures/old-saves/*.json: browser storage and backup files produced by the REAL code of earlier
// committed versions of this game (read with `git show`), run in a Node VM with a fixed clock and a seeded Math.random.
// Synthetic players only. Needs the git history; tests/old-saves-node.js reads the committed JSON and needs no git.
//   node tests/make-old-save-fixtures.js          write the fixtures
//   node tests/make-old-save-fixtures.js --check  confirm the committed fixtures reproduce byte-for-byte
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),outDir=path.join(__dirname,'fixtures','old-saves');
// Commits that changed save or backup code, with the VERSION each one shipped.
const VERSIONS=[['ec46c70','0.6.0'],['56d25c7','0.6.0'],['7830b9b','0.6.1'],['a54a4ee','0.6.4'],['dc3043a','0.7.0']];
const HOOK='applySettings(); resize(); wire(); showTitle(); requestAnimationFrame(loop);';
function sources(commit){
  const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',maxBuffer:1<<26});
  const names=git('ls-tree','--name-only',commit,'src/').trim().split('\n').map(s=>s.replace(/^src\//,''));
  const missions=names.filter(n=>/^mission\d+\.js$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]);
  const read=f=>git('show',commit+':src/'+f);
  return {data:['content.js',...missions,...['steelman-gym.js','curriculum.js'].filter(f=>names.includes(f))].map(read).join('\n'),engine:read('engine.js')};
}
function boot(commit,store){
  const noop=()=>{},node={classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},setAttribute:noop,addEventListener:noop,getContext:()=>({}),getBoundingClientRect:()=>({width:640,height:480}),querySelector:()=>node,querySelectorAll:()=>[],appendChild:noop,focus:noop};
  const now=1790000000000;let seed=12345;const M=Object.create(Math);M.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const FixedDate=class extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}};
  const ctx=vm.createContext({console,Blob,Date:FixedDate,Math:M,performance:{now:()=>0},navigator:{},matchMedia:()=>({matches:false,addEventListener:noop}),
    document:{querySelector:()=>node,querySelectorAll:()=>[],addEventListener:noop,documentElement:node,body:node,createElement:()=>({click:noop,remove:noop,getContext:()=>({})})},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    URL:{createObjectURL:()=>'blob:x',revokeObjectURL:noop},setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,confirm:()=>true});
  ctx.window=ctx;
  const {data,engine}=sources(commit);if(!engine.includes(HOOK))throw new Error('no start-up line in '+commit);
  const backup=/function backupSnapshot\b/.test(engine)?'backupSnapshot,':'';
  vm.runInContext(data+'\n'+engine.replace(HOOK,`globalThis.api={newState,snapTake,save,${backup}get S(){return S},set S(v){S=v},VERSION,CLUES,NOTES,MODS,CLUE_ORDER};enterWorld=()=>{};showTitle=()=>{};toast=()=>{};`),ctx,{timeout:20000});
  return ctx;
}
// One synthetic campaign: Missions 1-4 finished (each archived with notes, clues and a reflection where the version has them),
// Mission 5 in progress, then a replay of Mission 2 in its own slot.
function play(commit){
  const store=new Map([['lantern.settings.v1',JSON.stringify({text:'l',instant:true,reduced:true,left:true,sound:0.25})]]);
  const ctx=boot(commit,store),a=ctx.api,G=ctx.G;
  a.S=a.newState('Old Tester');a.snapTake();a.save();
  for(let n=1;n<=4;n++){
    if(n>1)ctx.__LR.begin(n);
    const clue=(n===1?a.CLUE_ORDER:a.MODS[n].clueOrder)[0];
    a.S.clues[clue]=true;a.S.clueOrder.push(clue);a.S.flags['oldFlag'+n]=true;a.S.trust=Math.min(10,3+n);
    const note=Object.keys(a.NOTES)[n];a.S.notes[note]=['Mission '+n+' example by {name}'];a.S.noteOrder.push(note);
    a.S.refl=(a.S.refl||[]).concat([{p:'Place '+n,c:'Choice '+n,tone:'good',t:'Why '+n}]);
    a.S.tm.hints=n;a.S.tm.shown=n;a.S.tm.tabs.notes=n;
    G.finish();a.save();
  }
  ctx.__LR.begin(5);a.S.flags.midway=true;a.S.purse=4;a.save();a.save();
  const campaign=JSON.parse(JSON.stringify(a.S)),backup=a.backupSnapshot?a.backupSnapshot():null;
  a.S=JSON.parse(store.get('lantern.starts.v1')).snaps[2];a.S.replay=2;a.S.flags.inReplay=true;a.save();a.S=campaign;
  return {version:a.VERSION,storage:Object.fromEntries([...store].sort()),backupWithoutReplay:backup?JSON.parse(JSON.stringify(backup)):null};
}
const check=process.argv.includes('--check');let bad=0;
fs.mkdirSync(outDir,{recursive:true});
for(const [commit,version] of VERSIONS){
  const r=play(commit);if(r.version!==version)throw new Error(commit+' reports '+r.version);
  const file=path.join(outDir,'v'+version+'-'+commit+'.json');
  const json=JSON.stringify({commit,version,note:'Produced by this commit\'s own code in a Node VM; synthetic player.',...r})+'\n';
  if(check){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==json){console.log('DIFFERS',file);bad++;}else console.log('same',path.basename(file));}
  else{fs.writeFileSync(file,json);console.log('wrote',path.basename(file),json.length,'bytes');}
}
if(bad)process.exitCode=1;
