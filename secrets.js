'use strict';
(function(root){
 const BUDGET=Object.freeze({easy:[1,1],normal:[1,2],hard:[2,3],demon:[3,5]});
 const key=p=>p.x+','+p.z,eq=(a,b)=>a.x===b.x&&a.z===b.z;
 function candidates(f,M){
  const g=f.grid,open=p=>g[p.z]?.[p.x]==='.',reserved=new Set([f.entry,f.exit,...f.gates,...f.gates.map(d=>d.approach),...f.hints,...f.traps].map(key));
  const out=[];
  for(let z=1;z<g.length-1;z++)for(let x=1;x<g[z].length-1;x++){
   const p={x,z};if(open(p)||reserved.has(key(p)))continue;
   const ns=M.DIRS.map(([dx,dz],dir)=>({x:x+dx,z:z+dz,dir})).filter(open);
   if(ns.length!==1||reserved.has(key(ns[0])))continue;
   const a=ns[0];let sides=0,ring=0;
   for(const [dx,dz] of M.DIRS){const q={x:x+dx*2,z:z+dz*2};if(open(q))sides++;}
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx&&dz&&open({x:x+dx,z:z+dz}))ring++;
   out.push({...p,approach:{x:a.x,z:a.z},dir:(a.dir+2)%4,score:sides*2+ring});
  }
  return out;
 }
 // Select all secret placements without altering the public maze or its RNG.
 // Only if no eligible alcove exists in an entire run, retry with a new deterministic seed.
 function prepare(requested,mode,M,E,V){
  for(let attempt=0;attempt<64;attempt++){
   const seed=attempt===0?requested>>>0:V.hash(requested,'phase38-retry:'+attempt),base=new Map(),choices=[];
   for(let n=1;n<=M.MODES[mode].floors;n++){
    const f=E.populate(M.generate(seed,n,mode),seed,mode,M);base.set(n,f);
    const c=candidates(f,M).sort((a,b)=>(b.score+V.roll(seed,'secret-site:'+n+':'+key(b))*3)-(a.score+V.roll(seed,'secret-site:'+n+':'+key(a))*3));
    if(c.length)choices.push({n,site:c[0],candidateCount:c.length});
   }
   if(!choices.length)continue;
   const [min,max]=BUDGET[mode],count=Math.min(choices.length,min+Math.floor(V.roll(seed,'secret-budget')*(max-min+1)));
   choices.sort((a,b)=>V.roll(seed,'secret-floor:'+a.n)-V.roll(seed,'secret-floor:'+b.n));
   const selected=new Map(choices.slice(0,count).map(c=>[c.n,c.site]));
   return {seed,base,selected,attempt,candidateFloors:choices.length,candidateCount:choices.reduce((n,c)=>n+c.candidateCount,0)};
  }
  throw Error('隠し部屋を含む迷宮の生成に失敗しました');
 }
 function attach(f,site,seed,V){
  f.hiddenRooms=[];if(!site)return f;
  const {x,z,approach,dir}=site,id='B'+f.level+'-SECRET-0',chestId=id+'-C';
  f.hiddenRooms.push({id,level:f.level,x,z,entry:{x,z},approach:{...approach},dir,cells:[{x,z}],secret:true,rarity:'legend',tier:3,seed:V.hash(seed,id+':loot'),chestId,discovered:false,unlocked:false,opened:false,mimic:V.roll(seed,chestId+':mimic')<V.MIMIC_RATE,mimicTriggered:false,visited:false});return f;
 }
 function collision(f,from,to){return (f.hiddenRooms||[]).find(r=>!r.discovered&&eq(r.approach,from)&&eq(r.entry,to))||null;}
 function discover(f,r){if(!f.hiddenRooms.includes(r)||r.discovered||f.grid[r.z]?.[r.x]!=='#')return false;
  const grid=f.grid.slice();for(const p of r.cells){const row=grid[p.z];grid[p.z]=row.slice(0,p.x)+'.'+row.slice(p.x+1);}f.grid=grid;r.discovered=true;r.unlocked=true;return true;
 }
 function at(f,p){return (f.hiddenRooms||[]).find(r=>r.discovered&&eq(r,p))||null;}
 const api={BUDGET,candidates,prepare,attach,collision,discover,at};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanSecrets=api;
})(typeof globalThis!=='undefined'?globalThis:this);
