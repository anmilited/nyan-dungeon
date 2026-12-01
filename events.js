'use strict';
(function(root){
const key=(p)=>p.x+','+p.z,eq=(a,b)=>a.x===b.x&&a.z===b.z;
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const TYPES=['emblem','crystal','statue','light','weight','gear'];
const NAMES={emblem:'紋章盤',crystal:'水晶柱',statue:'守護にゃんこ',light:'光の反射',weight:'重量の封印',gear:'歯車装置'};
const TRAPS={arrow:{name:'矢',damage:10},spikes:{name:'トゲ床',damage:15},boulder:{name:'岩',damage:25},pit:{name:'落とし穴',damage:10},teleport:{name:'転移床',damage:0},back:{name:'逆戻り',damage:0}};
function populate(base,seed,mode,maze){
 const level=base.level,cfg=maze.MODES[mode],rank=Object.keys(maze.MODES).indexOf(mode),r=rng(maze.seedFor(seed,level,701)),grid=base.grid.map(s=>s.split(''));
 const open=(x,z)=>grid[z]?.[x]==='.',near=p=>maze.DIRS.map(([dx,dz],dir)=>({x:p.x+dx,z:p.z+dz,dir})).filter(q=>open(q.x,q.z));
 const reserved=new Set([key(base.entry),key(base.exit)]),gates=[],hints=[],traps=[];
 const candidates=()=>{let out=[];for(let z=1;z<grid.length-1;z++)for(let x=1;x<grid.length-1;x++){
  const p={x,z},ns=near(p);if(ns.length!==1||reserved.has(key(p))||reserved.has(key(ns[0])))continue;
  if(open(x,z)||grid[z][x]==='#')out.push({...p,approach:{x:ns[0].x,z:ns[0].z},dir:(ns[0].dir+2)%4,carved:!open(x,z)});
 }return out;};
 const count=rank<2?2:3,offset=seed%6;
 for(let i=0;i<count;i++){let opts=shuffle(candidates(),r).sort((a,b)=>Number(a.carved)-Number(b.carved));let p=opts[0];if(!p)break;grid[p.z][p.x]='.';reserved.add(key(p));reserved.add(key(p.approach));
  let tier=Math.min(3,rank+(i===count-1&&rank>0?1:0));let type=TYPES[(offset+(level-1)*count+i)%6],id='B'+level+'-D'+i;
  gates.push({...p,id,type,tier,seed:maze.seedFor(seed,level,900+i),puzzleSeed:maze.seedFor(seed,level,900+i+TYPES.indexOf(type)*131),unlocked:false,discovered:false,opened:false,chestId:id+'-C',rarity:tier>=3?'legend':tier>=1?'rare':'normal',puzzleState:null});
 }
 const publicGrid=grid.map(row=>row.slice());for(const d of gates)publicGrid[d.z][d.x]='#';
 const reach=maze.bfs(publicGrid,base.entry);if(!reach.dist.has(key(base.exit)))throw Error('必須経路が封鎖された');
 const free=()=>shuffle(reach.q.filter(p=>!reserved.has(key(p))),r);
 for(const d of gates){let pool=free(),p=rank===0?d.approach:pool[0]||d.approach;
  if(rank===0&&pool.length){p=pool.sort((a,b)=>Math.abs(a.x-d.approach.x)+Math.abs(a.z-d.approach.z)-Math.abs(b.x-d.approach.x)-Math.abs(b.z-d.approach.z))[0];}
  reserved.add(key(p));hints.push({...p,id:d.id+'-H',doorId:d.id,discovered:false});
  if(rank>=1&&free().length){const q=free()[0];reserved.add(key(q));hints.push({...q,id:d.id+'-H2',doorId:d.id,discovered:false});}
 }
 const types=Object.keys(TRAPS).filter(t=>(t!=='pit'||level<cfg.floors)&&(t!=='back'||level>1));
 // Low density; don't put traps on gates, hints, stairs or the safe landing.
 for(let i=0;i<rank+2;i++){const pool=free().filter(p=>reach.dist.get(key(p))>2);if(!pool.length)break;const p=pool[0],type=types[Math.floor(r()*types.length)];reserved.add(key(p));traps.push({...p,id:'B'+level+'-T'+i,type,discovered:false,triggered:false});}
 return {...base,grid:grid.map(row=>row.join('')),gates,hints,traps,found:new Set(),safe:reach.q.filter(p=>!reserved.has(key(p))),eventVersion:1};
}
function validate(f,maze){const g=f.grid.map(s=>s.split(''));for(const d of f.gates)g[d.z][d.x]='#';const b=maze.bfs(g,f.entry);return b.dist.has(key(f.exit))&&f.gates.every(d=>b.dist.has(key(d.approach)))&&f.hints.every(h=>b.dist.has(key(h)))&&f.traps.every(t=>b.dist.has(key(t)))&&f.safe.every(p=>b.dist.has(key(p)));}
const api={key,eq,rng,shuffle,TYPES,NAMES,TRAPS,populate,validate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanEvents=api;
})(typeof globalThis!=='undefined'?globalThis:this);
