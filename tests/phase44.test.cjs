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
