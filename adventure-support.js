'use strict';
(function(root){
 const RATE=Object.freeze({0:Object.freeze({id:'herb',count:1}),1:Object.freeze({id:'hp_small',count:1}),2:Object.freeze({id:'hp_large',count:2})});
 const DROP=Object.freeze({herb:.5,weapon:.25,armor:.25});
 const key=p=>p.x+','+p.z;
 const same=(a,b)=>!!a&&!!b&&key(a)===key(b);
 const merchantFloor=(mode,n,total)=>mode==='demon'?[10,20,30].includes(n):n===total;
 function place(f,mode,total,M){
  if(!merchantFloor(mode,f.level,total))return null;
  const grid=f.grid.map(r=>r.split(''));for(const d of f.gates)if(!d.unlocked)grid[d.z][d.x]='#';
  const from=M.bfs(grid,f.entry),to=M.bfs(grid,f.exit),distance=from.dist.get(key(f.exit)),occupied=new Set(f.enemies.filter(e=>!e.defeated&&!e.resolved).map(key)),reserved=new Set([f.entry,f.exit,...f.gates,...f.gates.map(d=>d.approach),...f.hints,...f.traps,...(f.hiddenRooms||[]).flatMap(r=>[r,r.approach])].map(key));
  const candidates=f.safe.filter(p=>from.dist.has(key(p))&&to.dist.has(key(p))&&!reserved.has(key(p))&&!occupied.has(key(p)));
  candidates.sort((a,b)=>{const score=p=>to.dist.get(key(p))+(from.dist.get(key(p))+to.dist.get(key(p))===distance?0:10000);return score(a)-score(b)||a.z-b.z||a.x-b.x;});
  // The exit remains usable even if an unusually constrained floor needs a shared service point.
  f.merchant={...(candidates[0]||f.exit),id:'B'+f.level+'-merchant',sharedExit:!candidates.length};
  f.roamCells=f.roamCells.filter(p=>!same(p,f.merchant));return f.merchant;
 }
 function spare(p,id,I){const item=I.ITEMS[id];if(!item||!Object.hasOwn(I.SLOTS,item.type)||!RATE[item.rarity])return 0;return Math.max(0,(p.inventory[id]||0)-(p.equipment[item.type]===id?1:0));}
 function exchange(p,id,I){if(p.dead||spare(p,id,I)<1)return null;const r=RATE[I.ITEMS[id].rarity];if(!I.ITEMS[r.id])return null;if(--p.inventory[id]===0)delete p.inventory[id];p.inventory[r.id]=(p.inventory[r.id]||0)+r.count;return {...r};}
 function drop(p,e,I,V,seed){if(p.dead||!e||!V.TYPES.includes(e.type)||!e.defeated||!e.resolved||e.rewardedCycle===(e.life||0))return null;
  const tag=e.id+':drop:'+(e.life||0),r=V.roll(seed,tag),type=r<DROP.herb?'herb':r<DROP.herb+DROP.weapon?'weapon':'armor';
  const pool=Object.values(I.ITEMS).filter(i=>i.rarity===0&&(type==='weapon'?i.type==='weapon':i.type==='armor'||i.type==='shield'));
  const id=type==='herb'||!pool.length?'herb':pool[V.hash(seed,tag+':item')%pool.length].id;
  e.rewardedCycle=e.life||0;p.inventory[id]=(p.inventory[id]||0)+1;return id;
 }
 function revive(f,player){const alive=f.enemies.filter(e=>!e.resolved&&!e.defeated),used=new Set(alive.map(key));if(player)used.add(key(player));if(f.merchant)used.add(key(f.merchant));let count=0;
  for(const e of f.enemies){if(!e.defeated||!e.resolved)continue;const home=e.home||{x:e.x,z:e.z},p=f.roamCells.filter(q=>!used.has(key(q))).sort((a,b)=>(Math.abs(a.x-home.x)+Math.abs(a.z-home.z))-(Math.abs(b.x-home.x)+Math.abs(b.z-home.z)))[0];if(!p)continue;
   e.x=p.x;e.z=p.z;e.defeated=e.resolved=e.discovered=false;e.life=(e.life||0)+1;used.add(key(p));count++;
  }return count;
 }
 function reviveRun(floors,level,player,run){if(run.abandoned||run.bossDeaths<=0||run.lastRevival===run.bossDeaths)return 0;run.lastRevival=run.bossDeaths;let n=0;for(const [l,f] of floors)n+=revive(f,l===level?player:null);return n;}
 const api={RATE,DROP,merchantFloor,place,same,spare,exchange,drop,revive,reviveRun};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanAdventure=api;
})(typeof globalThis!=='undefined'?globalThis:this);
