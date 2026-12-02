'use strict';
const root={};
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../maze.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../events.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../secrets.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../survival.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../items.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../adventure-support.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../progress.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../boss-config.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../boss-engine-42.js'),'utf8'))(root,undefined);
new Function('globalThis','module',require('node:fs').readFileSync(require('node:path').join(__dirname,'../mid-boss.js'),'utf8'))(root,undefined);
console.log((function tests(root){
 const {NyanMaze:M,NyanEvents:E,NyanSecrets:H,NyanSurvival:V,NyanItems:I,NyanAdventure:AD,NyanProgress:A,NyanBossConfig:BC,NyanBossEngine:BE,NyanMidBoss:MB}=root;
 let assertions=0;const check=(cond,msg)=>{if(!cond)throw Error(msg);assertions++;};
 let cases=0;
 for(const mode of ['easy','normal','hard','demon']){
  const total=M.MODES[mode].floors,ns=Object.keys(MB.TABLE[mode]||{}).map(Number);
  for(const n of ns.concat(total)){
   const oldPlan=H.prepare(8172+n,mode,M,E,V),fresh=H.prepare(9284+n,mode,M,E,V);
   const floors=new Map(),seeds=new Map(),run=MB.init(A.createRun(oldPlan.seed,mode,'qa')),p=I.newPlayer();
   for(const [l,base] of oldPlan.base){const f=H.attach(V.populate(base,oldPlan.seed,mode),oldPlan.selected.get(l),oldPlan.seed,V);AD.place(f,mode,total,M);floors.set(l,f);seeds.set(l,oldPlan.seed);if(MB.mid(mode,l))check(MB.validate(f,M),'entrance');}
   for(const l of ns.filter(x=>x<n)){p.hp=43;const r=MB.win(run,mode,l,p,I,V,seeds.get(l));check(!!r&&MB.cleared(run,l)&&p.hp===43,'mid reward');check(MB.win(run,mode,l,p,I,V,seeds.get(l))===null,'double reward');check(!MB.pending(run,mode,l),'unlock');}
   check(MB.bossKey(run,mode,n,total)===(MB.mid(mode,n)?.key||mode),'boss selection');
   const b=BC.get(MB.bossKey(run,mode,n,total));p.hp=12;const inv={...p.inventory,herb:1};p.inventory={...inv};p.equipment.weapon='club';p.history.consumables=7;
   for(const f of floors.values()){if(f.enemies.length){f.enemies[0].defeated=f.enemies[0].resolved=true;}run.visited[f.level]=new Set(['old']);}
   const cp=run.checkpoint,oldRef=cp?floors.get(cp):null;if(oldRef&&oldRef.gates.length){oldRef.gates[0].opened=true;oldRef.gates[0].unlocked=true;}
   for(let k=1;k<=3;k++){const r=MB.lose(run,n,b.limit);check(run.bossDeaths===k,'cumulative');if(k<3||!Number.isFinite(b.limit)){check(!r.wipe&&!r.checkpoint,'retry');check(r.remaining===(Number.isFinite(b.limit)?3-k:Infinity),'remaining');AD.reviveRun(floors,n,floors.get(n).exit,run);for(const f of floors.values())check(f.enemies.every(e=>!e.defeated),'revive');}
    else if(!cp)check(r.wipe&&!r.checkpoint,'first boss wipe');
    else{check(r.checkpoint===cp&&!r.wipe,'checkpoint branch');const next=MB.resetAfter(run,oldPlan,floors,seeds,fresh,p,I);check(next===cp+1&&floors.get(cp)===oldRef&&run.visited[cp].has('old'),'preserve prefix');check(!oldRef.gates.length||oldRef.gates[0].opened,'chest preserved');check(MB.cleared(run,cp)&&MB.remaining(run,n,3)===3,'flags and attempts');for(let l=cp+1;l<=total;l++)check(!floors.has(l)&&!run.visited[l]&&seeds.get(l)===fresh.seed&&oldPlan.base.get(l)===fresh.base.get(l),'suffix');check(p.inventory.herb===3&&p.hp===I.stats(p).maxHp&&p.equipment.weapon==='club'&&p.history.consumables===7,'inventory health');for(const [id,c] of Object.entries(inv))if(id!=='herb')check(p.inventory[id]===c,'inventory count');check(run.bossDeaths===3,'cumulative retained');}
   }
   cases++;
  }
 }
 for(const k of [...Object.keys(BC.BOSSES),...Object.keys(BC.MID_BOSSES)]){const b=BC.get(k),e=BE.create(I,BC.options(k));check(e.state().maxBoss===b.bars*b.barHP&&e.state().bars===b.bars,'engine config');e.start(0);e.setHP(100,b.barHP+1);check(!e.state().berserk,'rage before bar');e.setHP(100,b.barHP);check(e.state().berserk&&e.state().phase==='intro','rage final bar');e.continuePhase(10);check(e.state().berserk,'rage persists');}
 return {assertions,cases,configCount:9};
})(root));

console.log((function extra(root){
 const {NyanMaze:M,NyanEvents:E,NyanSecrets:H,NyanSurvival:V,NyanItems:I,NyanAdventure:AD,NyanProgress:A,NyanBossConfig:BC,NyanBossEngine:BE,NyanMidBoss:MB}=root;
 let assertions=0;const check=(cond,msg)=>{if(!cond)throw Error(msg);assertions++;};
 for(const [key,b] of Object.entries(BC.MID_BOSSES)){
  for(const [r,want] of [[0,"guard"],[b.guard+b.dodge/2,"dodge"],[.99,"hit"]]){
   const e=BE.create(I,{...BC.options(key),reactionRandom:()=>r,seed:22});let events=[];e.on(x=>events.push(x));e.start(0);e.spawn("attack",100);e.down(0,"a",100);e.up("a");e.tick(151);const j=events.find(x=>x.type==="judgment"&&x.kind==="attack");check(j?.reaction===want,key+" "+want);check(want!=="dodge"||j.damage===0,"dodge damage");}
  const e=BE.create(I,{...BC.options(key),reactionRandom:()=>0,seed:22,gauge:100});let events=[];e.on(x=>events.push(x));e.start(0);e.spawn("special",100);e.down(2,"a",100);e.up("a");e.tick(151);const j=events.find(x=>x.type==="judgment"&&x.kind==="special");check(j?.specialFired&&j.damage>0&&j.reaction==="hit",key+" special");
 }
 for(const [mode,table] of Object.entries(MB.TABLE))for(const [n,entry] of Object.entries(table)){
  const run=MB.init(A.createRun(1,mode,"extra")),p=I.newPlayer(),floor=Number(n),before={...p.inventory};p.hp=31;
  const reward=MB.win(run,mode,floor,p,I,V,1);const gear=Object.keys(reward).filter(id=>Object.hasOwn(I.SLOTS,I.ITEMS[id].type));check(gear.length===1&&I.ITEMS[gear[0]].rarity>=1,"high rarity");for(const [id,c] of Object.entries(entry.potions))check(reward[id]===c&&p.inventory[id]===(before[id]||0)+c,"exact potion");check(p.hp===31&&run.bossDeaths===0,"no automatic recovery");check(MB.record(run,floor).id===mode+":B"+floor,"stable boss ID");
 }
 // Actual rebuilt suffix and respawn state with a retained, opened chest on B7.
 const mode="demon",p=I.newPlayer(),plan=H.prepare(21991,mode,M,E,V),fresh=H.prepare(83032,mode,M,E,V),run=MB.init(A.createRun(plan.seed,mode,"checkpoint-qa")),floors=new Map(),seeds=new Map();
 function load(n){const f=H.attach(V.populate(plan.base.get(n),seeds.get(n),mode),plan.selected.get(n),seeds.get(n),V);AD.place(f,mode,30,M);floors.set(n,f);return f;}
 for(let n=1;n<=30;n++)seeds.set(n,plan.seed);for(let n=1;n<=14;n++)load(n);
 const keep=floors.get(7),discard=floors.get(8);keep.gates[0].unlocked=keep.gates[0].opened=true;MB.win(run,mode,7,p,I,V,plan.seed);
 for(let k=0;k<2;k++){const e=keep.enemies[0];e.defeated=e.resolved=true;const lost=MB.lose(run,14,3);check(lost.remaining===2-k,"retry count");check(AD.reviveRun(floors,14,floors.get(14).exit,run)>0&&!e.defeated,"repeat revival");}
 keep.enemies[0].defeated=keep.enemies[0].resolved=true;p.inventory.herb=7;const last=MB.lose(run,14,3);check(last.checkpoint===7,"checkpoint target");const next=MB.resetAfter(run,plan,floors,seeds,fresh,p,I);const newFloor=load(next);AD.reviveRun(floors,next,newFloor.entry,run);
 check(next===8&&newFloor!==discard&&newFloor.enemies.every(e=>!e.defeated),"new floor alive");check(keep.gates[0].opened&&keep.enemies.every(e=>!e.defeated)&&MB.cleared(run,7),"prefix chest and mob");check(p.inventory.herb===7,"herb above minimum retained");check(MB.remaining(run,14,3)===3&&run.bossDeaths===3,"reset only individual");check(newFloor.entry&&newFloor.grid[newFloor.entry.z][newFloor.entry.x]==="."&&!newFloor.enemies.some(e=>e.x===newFloor.entry.x&&e.z===newFloor.entry.z),"safe entry");
 return {additionalAssertions:assertions};
})(root));
