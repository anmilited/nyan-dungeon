'use strict';
(function(root){
 const ENEMIES={slime:{name:'洞窟スライム',hp:45,attack:5},bat:{name:'洞窟コウモリ',hp:40,attack:5},golem:{name:'ミニゴーレム',hp:50,attack:6}};
 const TYPES=Object.keys(ENEMIES), MIMIC_RATE=.10, ENEMY_RATE=.02, ENEMY_CAP=3;
 function hash(seed,id){let n=(seed^2166136261)>>>0;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;}
 const roll=(seed,id)=>hash(seed,id)/4294967296;
 const key=p=>p.x+','+p.z;
 function populate(f,seed){
  for(const d of f.gates){d.mimic=roll(seed,d.chestId+':mimic')<MIMIC_RATE;d.mimicTriggered=false;}
  // f.safe is public reachable cells, excludes stairs, hints, gate/approach and traps.
  const cells=f.safe.filter(p=>roll(seed,'B'+f.level+':enemy:'+key(p))<ENEMY_RATE).sort((a,b)=>hash(seed,'priority:B'+f.level+':'+key(a))-hash(seed,'priority:B'+f.level+':'+key(b))).slice(0,ENEMY_CAP);
  f.enemies=cells.map(p=>{const id='B'+f.level+'-E-'+key(p);return {...p,id,type:TYPES[hash(seed,id+':type')%TYPES.length],discovered:false,defeated:false,resolved:false};});
  const occupied=new Set(f.enemies.map(key));f.safe=f.safe.filter(p=>!occupied.has(key(p)));f.eventVersion=2;return f;
 }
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
 const api={ENEMIES,TYPES,MIMIC_RATE,ENEMY_RATE,ENEMY_CAP,hash,roll,populate,openMimic,plan,encounter,wipe};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanSurvival=api;
})(typeof globalThis!=='undefined'?globalThis:this);
