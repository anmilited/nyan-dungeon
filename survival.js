'use strict';
(function(root){
 const ENEMIES={slime:{name:'洞窟スライム',hp:45,attack:5},bat:{name:'洞窟コウモリ',hp:40,attack:5},golem:{name:'ミニゴーレム',hp:50,attack:6}};
 const TYPES=Object.keys(ENEMIES), MIMIC_RATE=.10;
 const BALANCE=Object.freeze({
  easy:Object.freeze({rate:.03,min:1,cap:2,stride:2,grace:15,cooldown:25}),
  normal:Object.freeze({rate:.04,min:2,cap:3,stride:2,grace:10,cooldown:20}),
  hard:Object.freeze({rate:.05,min:3,cap:4,stride:3,grace:5,cooldown:15}),
  demon:Object.freeze({rate:.06,min:4,cap:5,stride:3,grace:0,cooldown:10})
 });
 const balance=mode=>BALANCE[mode]||BALANCE.normal;
 function newRoamState(){return {steps:0,safeUntil:-1};}
 function protectedNow(f,run){return (balance(f.roamMode).grace>0&&f.roamTurn<=balance(f.roamMode).grace)||run.steps<=run.safeUntil;}
 function rest(f,run){run.safeUntil=Math.max(run.safeUntil,run.steps+balance(f.roamMode).cooldown);}
 function recordEncounter(f,run){f.encounters++;rest(f,run);}
 function hash(seed,id){let n=(seed^2166136261)>>>0;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;}
 const roll=(seed,id)=>hash(seed,id)/4294967296;
 const key=p=>p.x+','+p.z;
 const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
 function populate(f,seed,mode='normal'){
  const cfg=balance(mode);f.roamMode=mode;
  for(const d of f.gates){d.mimic=roll(seed,d.chestId+':mimic')<MIMIC_RATE;d.mimicTriggered=false;}
  // Keep the original eligible cells for roaming, independent of safe teleport landings.
  f.roamCells=f.safe.map(p=>({x:p.x,z:p.z}));
  const pool=f.roamCells.slice().sort((a,b)=>hash(seed,'priority:B'+f.level+':'+key(a))-hash(seed,'priority:B'+f.level+':'+key(b)));
  const cells=pool.filter(p=>roll(seed,'B'+f.level+':enemy:'+key(p))<cfg.rate).slice(0,cfg.cap);
  const min=Math.min(cfg.min,pool.length);
  for(const p of pool){if(cells.length>=min)break;if(!cells.some(q=>key(q)===key(p)))cells.push(p);}
  f.enemies=cells.map(p=>{const id='B'+f.level+'-E-'+key(p);return {...p,home:{x:p.x,z:p.z},life:0,id,type:TYPES[hash(seed,id+':type')%TYPES.length],discovered:false,defeated:false,resolved:false};});
  f.roamTurn=0;f.encounters=0;f.eventVersion=4;return f;
 }
 function active(f){return f.enemies.filter(e=>!e.resolved&&!e.defeated);}
 function distances(cells,start){const dist=new Map();if(!cells.has(key(start)))return dist;const q=[start];dist.set(key(start),0);
  for(let i=0;i<q.length;i++){const p=q[i],d=dist.get(key(p));for(const [dx,dz] of DIRS){const n={x:p.x+dx,z:p.z+dz},k=key(n);if(cells.has(k)&&!dist.has(k)){dist.set(k,d+1);q.push(n);}}}return dist;
 }
 // A completed player step advances both the floor-local grace and run-wide cooldown.
 // Enemies still wander during protection but cannot attack or move onto the player.
 function advance(f,seed,player,run){
  f.roamTurn++;run.steps++;const cfg=balance(f.roamMode),protectedStep=protectedNow(f,run)||!!f.merchant&&key(player)===key(f.merchant);
  const alive=active(f),target=key(player),cells=new Set(f.roamCells.map(key));
  const standing=alive.find(e=>key(e)===target);if(standing&&!protectedStep)return standing;
  const dist=protectedStep?new Map():distances(cells,player),occupied=new Set(alive.map(key));
  let hit=null;
  for(const e of alive){
   occupied.delete(key(e));let previous=null;
   const count=1+hash(seed,e.id+':stride:'+f.roamTurn)%cfg.stride;
   for(let step=0;step<count;step++){
    const at=key(e),d=dist.get(at),chase=d!==undefined&&d<=6;
    let options=DIRS.map(([dx,dz])=>({x:e.x+dx,z:e.z+dz})).filter(p=>cells.has(key(p))&&!occupied.has(key(p))&&(!(hit||protectedStep)||key(p)!==target));
    if(!options.length)break;
    if(chase){const closer=options.filter(p=>(dist.get(key(p))??Infinity)<d);if(closer.length)options=closer;}
    if(options.length>1&&previous){const forward=options.filter(p=>key(p)!==previous);if(forward.length)options=forward;}
    options.sort((a,b)=>hash(seed,e.id+':'+f.roamTurn+':'+step+':'+key(a))-hash(seed,e.id+':'+f.roamTurn+':'+step+':'+key(b)));
    const p=options[0];previous=at;e.x=p.x;e.z=p.z;
    if(!protectedStep&&key(e)===target){hit=e;break;}
   }
   occupied.add(key(e));if(hit)break;
  }
  return hit;
 }
 // Encourage at least one encounter, but never bypass the agreed grace/cooldown.
 function exitGuard(f,player,run){if(protectedNow(f,run)||f.merchant&&key(player)===key(f.merchant)||f.encounters||key(player)!==key(f.exit))return null;return active(f).sort((a,b)=>(Math.abs(a.x-player.x)+Math.abs(a.z-player.z))-(Math.abs(b.x-player.x)+Math.abs(b.z-player.z)))[0]||null;}
 function safeLandings(f){const occupied=new Set(active(f).map(key));return f.safe.filter(p=>!occupied.has(key(p)));}
 function openMimic(p,d,I){
  if(p.dead||!d.unlocked||d.opened||!d.mimic)return null;
  const s=I.stats(p),loss=Math.min(p.hp,Math.max(1,Math.round(s.maxHp*.30)-s.defense-s.trapReduction));
  d.opened=true;d.mimicTriggered=true;if(p.history&&d.chestId&&!p.history.mimics.includes(d.chestId))p.history.mimics.push(d.chestId);p.hp=Math.max(0,p.hp-loss);p.dead=p.hp===0;
  return {loss,dead:p.dead};
 }
 function plan(p,e,I,mode='normal'){
  const s=I.stats(p),enemy=ENEMIES[e.type];if(!enemy)throw Error('unknown enemy');
  const strikes=Math.max(1,Math.ceil(enemy.hp/s.attack)),duration=Math.max(800,Math.min(5000,Math.round(5000*(enemy.hp/45)*Math.pow(10/s.attack,1.7))));
  const retaliations=Math.max(1,Math.ceil(duration/1050)),perHit=Math.max(0,(mode==='easy'?Math.ceil(enemy.attack*.5):enemy.attack)-s.defense),fatal=p.hp*2<s.maxHp;
  const loss=fatal?p.hp:Math.min(Math.max(0,p.hp-1),retaliations*perHit);
  return {fatal,loss,duration:fatal?1250:duration,strikes:fatal?0:strikes,retaliations:fatal?1:retaliations,perHit,guard:!!p.equipment.shield,weapon:p.equipment.weapon,shield:p.equipment.shield,hpBefore:p.hp,maxHp:s.maxHp};
 }
 function encounter(p,e,I,mode='normal'){
  if(p.dead||e.resolved||e.defeated)return null;
  const result=plan(p,e,I,mode);e.discovered=true;e.resolved=true;e.defeated=!result.fatal;p.hp=Math.max(0,p.hp-result.loss);p.dead=result.fatal;return result;
 }
 function wipe(p){p.hp=0;p.dead=true;for(const id of Object.keys(p.inventory))delete p.inventory[id];for(const slot of Object.keys(p.equipment))p.equipment[slot]=null;}
 const api={ENEMIES,TYPES,MIMIC_RATE,BALANCE,hash,roll,populate,newRoamState,protectedNow,rest,recordEncounter,advance,exitGuard,safeLandings,openMimic,plan,encounter,wipe};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanSurvival=api;
})(typeof globalThis!=='undefined'?globalThis:this);
