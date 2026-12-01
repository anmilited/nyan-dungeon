'use strict';
(function(root){
 const ENEMIES={slime:{name:'洞窟スライム',hp:45,attack:5},bat:{name:'洞窟コウモリ',hp:40,attack:5},golem:{name:'ミニゴーレム',hp:50,attack:6}};
 const TYPES=Object.keys(ENEMIES), MIMIC_RATE=.10, ENEMY_RATE=.05, ENEMY_CAP=5;
 function hash(seed,id){let n=(seed^2166136261)>>>0;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;}
 const roll=(seed,id)=>hash(seed,id)/4294967296;
 const key=p=>p.x+','+p.z;
 const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
 function populate(f,seed){
  for(const d of f.gates){d.mimic=roll(seed,d.chestId+':mimic')<MIMIC_RATE;d.mimicTriggered=false;}
  // Keep the original eligible cells for roaming, independent of safe teleport landings.
  f.roamCells=f.safe.map(p=>({x:p.x,z:p.z}));
  const pool=f.roamCells.slice().sort((a,b)=>hash(seed,'priority:B'+f.level+':'+key(a))-hash(seed,'priority:B'+f.level+':'+key(b)));
  const cells=pool.filter(p=>roll(seed,'B'+f.level+':enemy:'+key(p))<ENEMY_RATE).slice(0,ENEMY_CAP);
  const min=Math.min(2,pool.length);
  for(const p of pool){if(cells.length>=min)break;if(!cells.some(q=>key(q)===key(p)))cells.push(p);}
  f.enemies=cells.map(p=>{const id='B'+f.level+'-E-'+key(p);return {...p,id,type:TYPES[hash(seed,id+':type')%TYPES.length],discovered:false,defeated:false,resolved:false};});
  f.roamTurn=0;f.encounters=0;f.eventVersion=3;return f;
 }
 function active(f){return f.enemies.filter(e=>!e.resolved&&!e.defeated);}
 function distances(cells,start){const dist=new Map();if(!cells.has(key(start)))return dist;const q=[start];dist.set(key(start),0);
  for(let i=0;i<q.length;i++){const p=q[i],d=dist.get(key(p));for(const [dx,dz] of DIRS){const n={x:p.x+dx,z:p.z+dz},k=key(n);if(cells.has(k)&&!dist.has(k)){dist.set(k,d+1);q.push(n);}}}return dist;
 }
 // A completed player step is one turn, not a frame/timer. Move 1–3 connected
 // cells, favoring the player within six path-steps, otherwise wander.
 function advance(f,seed,player){
  f.roamTurn++;const alive=active(f),target=key(player),cells=new Set(f.roamCells.map(key));
  const standing=alive.find(e=>key(e)===target);if(standing)return standing;
  const dist=distances(cells,player),occupied=new Set(alive.map(key));
  let hit=null;
  for(const e of alive){
   occupied.delete(key(e));let previous=null;
   const count=1+hash(seed,e.id+':stride:'+f.roamTurn)%3;
   for(let step=0;step<count;step++){
    const at=key(e),d=dist.get(at),chase=d!==undefined&&d<=6;
    let options=DIRS.map(([dx,dz])=>({x:e.x+dx,z:e.z+dz})).filter(p=>cells.has(key(p))&&!occupied.has(key(p))&&(!hit||key(p)!==target));
    if(!options.length)break;
    if(chase){const closer=options.filter(p=>(dist.get(key(p))??Infinity)<d);if(closer.length)options=closer;}
    if(options.length>1&&previous){const forward=options.filter(p=>key(p)!==previous);if(forward.length)options=forward;}
    options.sort((a,b)=>hash(seed,e.id+':'+f.roamTurn+':'+step+':'+key(a))-hash(seed,e.id+':'+f.roamTurn+':'+step+':'+key(b)));
    const p=options[0];previous=at;e.x=p.x;e.z=p.z;
    if(key(e)===target){hit=e;break;}
   }
   occupied.add(key(e));if(hit)break;
  }
  return hit;
 }
 // Guarantee at least one encounter before descending / inspecting the final door.
 // This is an encounter guard, not a new spawn or a monster placed on stairs.
 function exitGuard(f,player){if(f.encounters||key(player)!==key(f.exit))return null;return active(f).sort((a,b)=>(Math.abs(a.x-player.x)+Math.abs(a.z-player.z))-(Math.abs(b.x-player.x)+Math.abs(b.z-player.z)))[0]||null;}
 function safeLandings(f){const occupied=new Set(active(f).map(key));return f.safe.filter(p=>!occupied.has(key(p)));}
 function openMimic(p,d,I){
  if(p.dead||!d.unlocked||d.opened||!d.mimic)return null;
  const s=I.stats(p),loss=Math.min(p.hp,Math.max(1,Math.round(s.maxHp*.30)-s.defense-s.trapReduction));
  d.opened=true;d.mimicTriggered=true;p.hp=Math.max(0,p.hp-loss);p.dead=p.hp===0;
  return {loss,dead:p.dead};
 }
 function plan(p,e,I){
  const s=I.stats(p),enemy=ENEMIES[e.type];if(!enemy)throw Error('unknown enemy');
  const strikes=Math.max(1,Math.ceil(enemy.hp/s.attack)),duration=Math.max(800,Math.min(5000,Math.round(5000*(enemy.hp/45)*Math.pow(10/s.attack,1.7))));
  const retaliations=Math.max(1,Math.ceil(duration/1050)),perHit=Math.max(0,enemy.attack-s.defense),fatal=p.hp*2<s.maxHp;
  const loss=fatal?p.hp:Math.min(Math.max(0,p.hp-1),retaliations*perHit);
  return {fatal,loss,duration:fatal?1250:duration,strikes:fatal?0:strikes,retaliations:fatal?1:retaliations,perHit,guard:!!p.equipment.shield,weapon:p.equipment.weapon,shield:p.equipment.shield,hpBefore:p.hp,maxHp:s.maxHp};
 }
 function encounter(p,e,I){
  if(p.dead||e.resolved||e.defeated)return null;
  const result=plan(p,e,I);e.discovered=true;e.resolved=true;e.defeated=!result.fatal;p.hp=Math.max(0,p.hp-result.loss);p.dead=result.fatal;return result;
 }
 function wipe(p){p.hp=0;p.dead=true;for(const id of Object.keys(p.inventory))delete p.inventory[id];for(const slot of Object.keys(p.equipment))p.equipment[slot]=null;}
 const api={ENEMIES,TYPES,MIMIC_RATE,ENEMY_RATE,ENEMY_CAP,hash,roll,populate,advance,exitGuard,safeLandings,openMimic,plan,encounter,wipe};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanSurvival=api;
})(typeof globalThis!=='undefined'?globalThis:this);
