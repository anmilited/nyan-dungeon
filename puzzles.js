'use strict';
(function(root){
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),D=[[0,-1],[1,0],[0,1],[-1,0]],SYM=['月','星','花','雫','太陽','肉球'],COL=['#7474bd','#ebaf50','#da83a7','#56b5d6','#da6e56','#80af7b'];
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const seq=n=>Array.from({length:n},(_,i)=>i),pos=(x,z,n)=>z*n+x;
function make(type,seed,tier){
 const r=rng(seed),n=Math.min(5,3+tier),rnd=m=>Math.floor(r()*m),p={type,tier,clues:[],initial:null};
 if(type==='emblem'||type==='statue'){
  const m=type==='emblem'?6:4,labels=type==='emblem'?SYM:['北','東','南','西'],solution=seq(n).map(()=>rnd(m)),order=shuffle(seq(n),r);
  p.n=n;p.labels=labels;p.solution=solution;p.initial=seq(n).map(()=>rnd(m));
  const first=order[0];p.clues.push((first+1)+'番は「'+labels[solution[first]]+'」を向く。');
  for(let i=1;i<n;i++){let a=order[i-1],b=order[i],d=(solution[b]-solution[a]+m)%m;p.clues.push((b+1)+'番は'+(a+1)+'番から時計回りに'+d+'目盛り。');}
 }else if(type==='crystal'){
  p.n=Math.min(6,3+tier);p.solution=shuffle(seq(p.n),r);p.initial=[];p.labels=SYM.slice(0,p.n);
  // Chain constraints shuffled: reconstruct order rather than memorize a sequence.
  for(let i=1;i<p.n;i++)p.clues.push(p.labels[p.solution[i-1]]+' は '+p.labels[p.solution[i]]+' より先に光る。');
  p.clues=shuffle(p.clues,r);
 }else if(type==='light'){
  // Generate a guaranteed zigzag optical path, then add decoy mirrors and rock cells.
  const size=5+tier%2,mirrors=[],used=new Set(),walls=[],path=[];p.size=size;
  let x=0,z=1,dir=1;const turns=2+2*Math.min(2,tier);let vertical=1,remaining=turns;
  p.source={x,z,dir};used.add(pos(x,z,size));
  while(true){
   const [dx,dz]=D[dir];x+=dx;z+=dz;if(x<0||z<0||x>=size||z>=size)break;
   const id=pos(x,z,size);used.add(id);path.push(id);
   // At interior columns alternate down/up one cell and east. Never cross an old cell.
   if(dir===1&&remaining>=2&&x<size-1&&x%1===0&&z+vertical>=0&&z+vertical<size){let next=vertical===1?2:0;mirrors.push({id,answer:[1,0,3,2][dir]===next?0:1});dir=next;remaining--;}
   else if(dir!==1){const next=1;mirrors.push({id,answer:[1,0,3,2][dir]===next?0:1});dir=next;vertical*=-1;remaining--;}
   if(x===size-1&&dir===1){p.target={x,z,dir:1};break;}
  }
  if(!p.target)throw Error('光路生成');
  for(const id of shuffle(seq(size*size).filter(i=>!used.has(i)),r).slice(0,Math.min(3+tier,size*size-used.size))){if(walls.length<1+tier)walls.push(id);else mirrors.push({id,answer:rnd(2)});}
  p.mirrors=mirrors;p.walls=walls;p.solution=mirrors.map(m=>m.answer);p.initial=mirrors.map(()=>rnd(2));const rotation=rnd(4),rotate=(x,z)=>{for(let k=0;k<rotation;k++)[x,z]=[size-1-z,x];return {x,z};},rotId=id=>{const q=rotate(id%size,Math.floor(id/size));return pos(q.x,q.z,size);};
  p.source={...rotate(p.source.x,p.source.z),dir:(p.source.dir+rotation)%4};
  p.target={...rotate(p.target.x,p.target.z),dir:(p.target.dir+rotation)%4};
  p.walls=p.walls.map(rotId);p.mirrors=p.mirrors.map(m=>({id:rotId(m.id),answer:m.answer^(rotation%2)}));
  if(rotation%2){p.solution=p.solution.map(x=>x^1);p.initial=p.initial.map(x=>x^1);}
  p.clues=['光を遮る岩を避けて、受光器へ'+['北','東','南','西'][p.target.dir]+'向きに光を届ける。'];
 }else if(type==='weight'){
  // A constructed Sokoban layout; reverse-pull each crate from goal along a clear lane.
  // Every solution has a replayable witness. Walls can create narrow lanes.
  const size=8+2*Math.floor(tier/2),count=2+Math.min(2,tier),boxes=[],targets=[],walls=[];p.size=size;
  for(let x=0;x<size;x++)for(let z=0;z<size;z++)if(x===0||z===0||x===size-1||z===size-1)walls.push(pos(x,z,size));
  const cols=shuffle(seq(size-2).map(x=>x+1),r).slice(0,count).sort((a,b)=>a-b);
  for(const x of cols){const targetZ=1+rnd(2),boxZ=targetZ+1+rnd(2);targets.push(pos(x,targetZ,size));boxes.push(pos(x,boxZ,size));}
  // Bottom corridor remains clear; boxes move upward in their own columns.
  p.targets=targets;p.walls=walls;p.initial={player:pos(1,size-2,size),boxes};p.solution=targets;
  const witness=weightWitness(p),visited=new Set([p.initial.player,...p.initial.boxes,...p.targets]);let s=clone(p.initial);
  if(witness)for(const d of witness){s=weightMove(p,s,d);visited.add(s.player);s.boxes.forEach(i=>visited.add(i));}
  const extra=shuffle(seq(size*size).filter(i=>!p.walls.includes(i)&&!visited.has(i)),r).slice(0,tier*2);
  p.walls.push(...extra);
  p.clues=['箱は押せるが引けない。すべての床スイッチを同時に押す。','下の通路から箱の後ろへ回り込める。'];
 }else if(type==='gear'){
  // Grid of axle positions; installed adjacent gears mesh and invert rotation.
  // A route is built before decoy axes are introduced. Gear count is limited.
  const size=5+tier%2;let x=0,z=1;const route=[pos(x,z,size)];
  while(x<size-1){if(x>0&&x<size-1&&r()<.65){let nz=z===1?2:1;z=nz;route.push(pos(x,z,size));}x++;route.push(pos(x,z,size));}
  p.size=size;p.start=route[0];p.target=route.at(-1);p.limit=route.length-2;p.direction=(route.length-1)%2;
  // Use path and isolated/nearby alternative axes. Target polarity is checked via graph.
  p.axes=shuffle([...route.slice(1,-1),...shuffle(seq(size*size).filter(i=>!route.includes(i)),r).slice(0,3+tier)],r).sort((a,b)=>a-b);
  p.solution=route.slice(1,-1);p.initial=[];p.clues=['歯車は隣接する軸だけに動力を伝える。隣の歯車は逆回転する。','終点は'+(p.direction?'反時計回り':'時計回り')+'。使える歯車は'+p.limit+'個。'];
 }else throw Error('謎の種類');
 if(type!=='weight'&&solved(p,p.initial)){if(type==='light')p.initial[0]^=1;else if(type==='emblem'||type==='statue')p.initial[0]=(p.initial[0]+1)%p.labels.length;}
 return p;
}
function trace(p,state){
 let {x,z,dir}=p.source,seen=new Set(),cells=[pos(x,z,p.size)];for(let i=0;i<p.size*p.size*4;i++){
  const [dx,dz]=D[dir];x+=dx;z+=dz;if(x<0||z<0||x>=p.size||z>=p.size)return {ok:false,cells};
  const id=pos(x,z,p.size),k=id+','+dir;if(seen.has(k))return {ok:false,cells};seen.add(k);cells.push(id);
  if(p.walls.includes(id))return {ok:false,cells};
  if(x===p.target.x&&z===p.target.z)return {ok:dir===p.target.dir,cells};
  const j=p.mirrors.findIndex(m=>m.id===id);if(j>=0)dir=(state[j]===0?[1,0,3,2]:[3,2,1,0])[dir];
 }return {ok:false,cells};
}
function weightMove(p,s,d){const [dx,dz]=D[d],step=(id)=>{const x=id%p.size+dx,z=Math.floor(id/p.size)+dz;return x>=0&&z>=0&&x<p.size&&z<p.size?pos(x,z,p.size):-1;};let next=step(s.player);if(next<0||p.walls.includes(next))return s;
 const boxes=s.boxes.slice(),i=boxes.indexOf(next);if(i>=0){const beyond=step(next);if(beyond<0||p.walls.includes(beyond)||boxes.includes(beyond))return s;boxes[i]=beyond;}return {player:next,boxes};}
function gears(p,s){const occupied=new Set([p.start,p.target,...s]),q=[p.start],rot=new Map([[p.start,0]]);let consistent=true;for(let i=0;i<q.length;i++){const id=q[i],x=id%p.size,z=Math.floor(id/p.size);for(const [dx,dz] of D){const xx=x+dx,zz=z+dz,n=pos(xx,zz,p.size);if(xx<0||zz<0||xx>=p.size||zz>=p.size||!occupied.has(n))continue;const v=1-rot.get(id);if(rot.has(n)){if(rot.get(n)!==v)consistent=false;}else{rot.set(n,v);q.push(n);}}}return {ok:consistent&&s.length<=p.limit&&rot.get(p.target)===p.direction,rot};}
function solved(p,s){if(p.type==='light')return trace(p,s).ok;if(p.type==='weight')return p.targets.every(x=>s.boxes.includes(x));if(p.type==='gear')return gears(p,s).ok;return eq(p.solution,s);}
function weightWitness(p){let s=clone(p.initial);const path=[];for(let i=0;i<p.initial.boxes.length;i++){const x=p.initial.boxes[i]%p.size,boxZ=Math.floor(s.boxes[i]/p.size),targetZ=Math.floor(p.targets[i]/p.size);
 const bottom=p.size-2;while(Math.floor(s.player/p.size)<bottom){const a=weightMove(p,s,2);if(a===s)return null;s=a;path.push(2);}
 while(s.player%p.size!==x){const d=s.player%p.size<x?1:3,a=weightMove(p,s,d);if(a===s)return null;s=a;path.push(d);}
 for(let z=bottom;z>targetZ+1;z--){const a=weightMove(p,s,0);if(a===s)return null;s=a;path.push(0);}
 }return solved(p,s)?path:null;}
function validate(p){if(p.type==='weight')return !!weightWitness(p);if(p.type==='light'||p.type==='gear')return solved(p,p.solution);return solved(p,p.solution)&&!solved(p,p.initial);}
const api={make,solved,trace,gears,weightMove,weightWitness,validate,clone,SYM,COL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanPuzzles=api;
})(typeof globalThis!=='undefined'?globalThis:this);
