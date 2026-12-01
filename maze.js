'use strict';
(function(root){
 const MODES=Object.freeze({easy:{label:'びぎにゃー',floors:3,size:13,rooms:2},normal:{label:'ふつう',floors:5,size:15,rooms:3},hard:{label:'むずかしい',floors:10,size:17,rooms:4},demon:{label:'魔王',floors:30,size:19,rooms:5}});
 const DIRS=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,z)=>x+','+z;
 function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function seedFor(seed,level,attempt=0){return (seed^Math.imul(level,0x9E3779B9)^Math.imul(attempt,0x85EBCA6B))>>>0;}
 const open=(g,x,z)=>g[z]?.[x]==='.';
 function bfs(g,start){const q=[{x:start.x,z:start.z}],dist=new Map([[key(start.x,start.z),0]]);for(let i=0;i<q.length;i++){const {x,z}=q[i],d=dist.get(key(x,z));for(const [dx,dz] of DIRS){let a=x+dx,b=z+dz,k=key(a,b);if(open(g,a,b)&&!dist.has(k)){dist.set(k,d+1);q.push({x:a,z:b});}}}return {q,dist};}
 function orient(g,p){const dir=DIRS.findIndex(([dx,dz])=>open(g,p.x+dx,p.z+dz));return {...p,dir:Math.max(0,dir)};}
 function validate(f){const g=f.grid,n=g.length;if(!g.every((row,z)=>row.length===n&&[...row].every((c,x)=>((x===0||z===0||x===n-1||z===n-1)?c==='#':c==='#'||c==='.'))))return false;
 if(!open(g,f.entry.x,f.entry.z)||!open(g,f.exit.x,f.exit.z))return false;
 const reach=bfs(g,f.entry),count=g.reduce((s,row)=>s+[...row].filter(c=>c==='.').length,0);
 return reach.q.length===count&&reach.dist.get(key(f.exit.x,f.exit.z))>=8&&f.rooms.every(r=>reach.dist.has(key(r.x,r.z)));
 }
 function generate(seed,level,mode){const cfg=MODES[mode];if(!cfg||!Number.isInteger(level)||level<1||level>cfg.floors)throw Error('階層が不正です');
 for(let attempt=0;attempt<32;attempt++){const salt=seedFor(seed,level,attempt),r=rng(salt),n=cfg.size,grid=Array.from({length:n},()=>Array(n).fill('#')),stack=[[1,1]];
 grid[1][1]='.';while(stack.length){const [x,z]=stack[stack.length-1],options=DIRS.map(([dx,dz])=>[dx,dz]).filter(([dx,dz])=>{let a=x+2*dx,b=z+2*dz;return a>0&&b>0&&a<n-1&&b<n-1&&grid[b][a]==='#';});if(!options.length){stack.pop();continue;}const [dx,dz]=options[Math.floor(r()*options.length)];grid[z+dz][x+dx]='.';grid[z+2*dz][x+2*dx]='.';stack.push([x+2*dx,z+2*dz]);}
 // Add loops, but keep the outer boundary sealed.
 const links=[];for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++)if(grid[z][x]==='#'&&((open(grid,x-1,z)&&open(grid,x+1,z))||(open(grid,x,z-1)&&open(grid,x,z+1))))links.push([x,z]);
 for(let i=0;i<Math.min(cfg.rooms+2,links.length);i++){const j=Math.floor(r()*links.length),[x,z]=links.splice(j,1)[0];grid[z][x]='.';}
 // Reserve connected 3x3 rooms for future optional events. Odd centers are already connected by DFS.
 const rooms=[],centers=[];for(let z=3;z<n-3;z+=2)for(let x=3;x<n-3;x+=2)centers.push({x,z});
 while(rooms.length<cfg.rooms&&centers.length){const p=centers.splice(Math.floor(r()*centers.length),1)[0];if(rooms.some(q=>Math.max(Math.abs(p.x-q.x),Math.abs(p.z-q.z))<4))continue;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)grid[p.z+dz][p.x+dx]='.';rooms.push(p);}
 const degree=p=>DIRS.filter(([dx,dz])=>open(grid,p.x+dx,p.z+dz)).length;
 const startCandidates=[];for(let z=1;z<n-1;z++)for(let x=1;x<n-1;x++)if(open(grid,x,z)&&degree({x,z})===1)startCandidates.push({x,z});
 const start=startCandidates.length?startCandidates[Math.floor(r()*startCandidates.length)]:{x:1,z:1};
 const reach=bfs(grid,start);let end=reach.q[reach.q.length-1];
 const dead=reach.q.filter(p=>degree(p)===1&&reach.dist.get(key(p.x,p.z))>=8);if(dead.length)end=dead[dead.length-1];
 const f={grid:grid.map(row=>row.join('')),entry:orient(grid,start),exit:orient(grid,end),rooms:rooms.filter(p=>key(p.x,p.z)!==key(start.x,start.z)&&key(p.x,p.z)!==key(end.x,end.z)),level,salt};
 if(validate(f))return f;
 }throw Error('迷宮生成に失敗しました');
 }
 const api={MODES,DIRS,generate,validate,bfs,seedFor};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanMaze=api;
})(typeof globalThis!=='undefined'?globalThis:this);
