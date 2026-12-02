'use strict';
(function midModule(root){
 const TABLE={hard:{3:{key:'hard_slime',potions:{hp_small:3,hp_large:1}},6:{key:'hard_golem',potions:{hp_small:3,hp_large:2}}},demon:{7:{key:'demon_slime',potions:{hp_large:3}},14:{key:'demon_golem',potions:{hp_large:4}},21:{key:'demon_dragon',potions:{hp_large:5,full_heal:1}}}};
 const mid=(mode,n)=>TABLE[mode]?.[n]||null;
 const init=run=>{run.bosses={};run.checkpoint=0;return run;};
 const record=(run,n)=>run.bosses[n]||(run.bosses[n]={id:run.difficulty+':B'+n,defeats:0,cleared:false});
 const cleared=(run,n)=>!!run.bosses[n]?.cleared;
 const pending=(run,mode,n)=>!!mid(mode,n)&&!cleared(run,n);
 const bossKey=(run,mode,n,total)=>pending(run,mode,n)?mid(mode,n).key:n===total?mode:null;
 const remaining=(run,n,limit)=>Number.isFinite(limit)?Math.max(0,limit-(run.bosses[n]?.defeats||0)):Infinity;
 function validate(f,M){const grid=f.grid.map(r=>r.split(''));for(const d of f.gates)if(!d.unlocked)grid[d.z][d.x]='#';if(!M.bfs(grid,f.entry).dist.has(f.exit.x+','+f.exit.z))throw Error('中ボス入口に到達できません B'+f.level);return true;}
 function win(run,mode,n,player,I,V,seed){const entry=mid(mode,n);if(!entry||cleared(run,n))return null;
  const pool=Object.values(I.ITEMS).filter(i=>Object.hasOwn(I.SLOTS,i.type)&&i.rarity>=1);if(!pool.length)throw Error('中ボス装備報酬がありません');
  const item=pool[V.hash(seed,run.runId+':mid:'+n)%pool.length].id,rewards={[item]:1,...entry.potions};
  for(const [id,count] of Object.entries(rewards))player.inventory[id]=(player.inventory[id]||0)+count;
  record(run,n).cleared=true;run.checkpoint=Math.max(run.checkpoint,n);return rewards;
 }
 function lose(run,n,limit){run.bossDeaths++;const b=record(run,n);b.defeats++;const exhausted=b.defeats>=limit;return {remaining:remaining(run,n,limit),wipe:exhausted&&!run.checkpoint,checkpoint:exhausted&&run.checkpoint?run.checkpoint:0};}
 function resetAfter(run,planned,floors,floorSeeds,fresh,player,I){const cp=run.checkpoint;if(!cp||!cleared(run,cp))throw Error('チェックポイントがありません');
  for(const n of planned.base.keys())if(n>cp){if(!fresh.base.has(n))throw Error('再生成階がありません B'+n);}
  for(const n of planned.base.keys())if(n>cp){planned.base.set(n,fresh.base.get(n));planned.selected.delete(n);if(fresh.selected.has(n))planned.selected.set(n,fresh.selected.get(n));floorSeeds.set(n,fresh.seed);floors.delete(n);delete run.visited[n];delete run.bosses[n];}
  player.inventory.herb=Math.max(player.inventory.herb||0,3);player.dead=false;player.hp=I.stats(player).maxHp;return cp+1;
 }
 const api={TABLE,mid,init,record,cleared,pending,bossKey,remaining,validate,win,lose,resetAfter};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanMidBoss=api;
})(typeof globalThis!=='undefined'?globalThis:this);
