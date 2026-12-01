'use strict';
(function(root){
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),D=[[0,-1],[1,0],[0,1],[-1,0]],SYM=['月','星','花','雫','太陽','肉球'],COL=['#7474bd','#ebaf50','#da83a7','#56b5d6','#da6e56','#80af7b'];
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const seq=n=>Array.from({length:n},(_,i)=>i),pos=(x,z,n)=>z*n+x;
function candidate(type,seed,tier){
 const r=rng(seed),n=Math.min(5,3+tier),rnd=m=>Math.floor(r()*m),p={type,tier,clues:[],initial:null};
 if(type==='emblem'||type==='statue'){
  const m=type==='emblem'?6:4,labels=type==='emblem'?SYM:['北','東','南','西'],solution=seq(n).map(()=>rnd(m)),order=shuffle(seq(n),r);
  p.n=n;p.labels=labels;p.solution=solution;p.initial=seq(n).map(()=>rnd(m));
  const first=order[0];p.constraints=[{a:first,value:solution[first]}];
  for(let i=1;i<n;i++){const a=order[i-1],b=order[i],sign=rnd(2)?1:-1,d=((solution[b]-solution[a])*sign+m)%m;p.constraints.push({a,b,sign,d});}
  p.constraints=shuffle(p.constraints,r);p.clues=p.constraints.map(c=>c.b===undefined?(c.a+1)+'番は「'+labels[c.value]+'」を向く。':(c.b+1)+'番の向きは'+(c.a+1)+'番の現在の向きから'+(c.sign===1?'時計回り':'反時計回り')+'に'+c.d+'目盛りの位置（絶対方角／最終向きの関係）。');
 }else if(type==='crystal'){
  p.n=Math.min(6,3+tier);p.solution=shuffle(seq(p.n),r);p.initial=[];p.labels=shuffle(SYM,r).slice(0,p.n);
  p.constraints=[];for(let i=1;i<p.n;i++){const a=p.solution[i-1],b=p.solution[i],kind=rnd(3);p.constraints.push({a,b,kind});}
  p.constraints=shuffle(p.constraints,r);p.clues=p.constraints.map(c=>c.kind===0?p.labels[c.a]+' は '+p.labels[c.b]+' より先に光る。':c.kind===1?p.labels[c.b]+' は '+p.labels[c.a]+' の直後に光る。':p.labels[c.a]+' は '+p.labels[c.b]+' の直前に光る。');
 }else if(type==='light'){
  const size=5+tier%2,mirrors=[],used=new Set(),walls=[];p.size=size;
  // Random non-self-intersecting eastbound optical path with variable columns and vertical run lengths.
  let x=0,z=rnd(size),dir=1;p.source={x,z,dir};used.add(pos(x,z,size));
  const cols=shuffle(seq(size-2).map(i=>i+1),r).slice(0,Math.min(size-2,1+tier)).sort((a,b)=>a-b);
  function turn(next){mirrors.push({id:pos(x,z,size),answer:[1,0,3,2][dir]===next?0:1});dir=next;}
  for(let col=1;col<size;col++){x=col;used.add(pos(x,z,size));if(!cols.includes(col))continue;
   const choices=seq(size).filter(i=>i!==z),nz=choices[rnd(choices.length)],step=nz>z?1:-1;turn(step>0?2:0);
   while(z!==nz){z+=step;used.add(pos(x,z,size));}turn(1);
  }
  p.target={x,z,dir:1};
  const extras=shuffle(seq(size*size).filter(i=>!used.has(i)),r).slice(0,Math.min(3+tier,size*size-used.size));
  for(const id of extras){if(walls.length<1+tier)walls.push(id);else mirrors.push({id,answer:rnd(2)});}
  const rotation=rnd(4),rot=(x,z)=>{for(let k=0;k<rotation;k++)[x,z]=[size-1-z,x];return {x,z};},rid=id=>{const q=rot(id%size,Math.floor(id/size));return pos(q.x,q.z,size);};
  p.source={...rot(p.source.x,p.source.z),dir:(p.source.dir+rotation)%4};p.target={...rot(p.target.x,p.target.z),dir:(p.target.dir+rotation)%4};
  p.walls=walls.map(rid);p.mirrors=mirrors.map(m=>({id:rid(m.id),answer:m.answer^(rotation%2)}));p.solution=p.mirrors.map(m=>m.answer);p.initial=p.mirrors.map(()=>rnd(2));
  p.clues=['光を遮る岩を避けて、受光器へ'+['北','東','南','西'][p.target.dir]+'向きに光を届ける。','光源の矢印から光を追い、鏡で90度曲げる。'];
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
  // Rotate the entire verified board and the exact legal push witness, not just the art.
  const rotation=rnd(4),rot=id=>{let x=id%size,z=Math.floor(id/size);for(let j=0;j<rotation;j++)[x,z]=[size-1-z,x];return pos(x,z,size);};
  p.initial={player:rot(p.initial.player),boxes:p.initial.boxes.map(rot)};p.targets=p.targets.map(rot);p.solution=p.targets.slice();p.walls=p.walls.map(rot);
  p.witness=witness&&witness.map(d=>(d+rotation)%4);
  p.clues=['箱は押せるが引けない。すべての床スイッチを同時に押す。',['下','左','上','右'][rotation]+'の通路から箱の後ろへ回り込める。'];
 }else if(type==='gear'){
  const size=5+tier%2;let x=0,z=rnd(size);const route=[pos(x,z,size)];
  for(let col=1;col<size;col++){x=col;route.push(pos(x,z,size));if(col<size-1&&r()<.55){const nz=rnd(size),step=nz>z?1:-1;while(z!==nz){z+=step;route.push(pos(x,z,size));}}}
  const rotation=rnd(4),rot=id=>{let x=id%size,z=Math.floor(id/size);for(let j=0;j<rotation;j++)[x,z]=[size-1-z,x];return pos(x,z,size);};
  const path=route.map(rot);p.size=size;p.start=path[0];p.target=path.at(-1);p.limit=path.length-2;p.direction=(path.length-1)%2;
  p.axes=shuffle([...path.slice(1,-1),...shuffle(seq(size*size).filter(i=>!path.includes(i)),r).slice(0,3+tier)],r).sort((a,b)=>a-b);
  p.solution=path.slice(1,-1);p.initial=[];p.clues=['歯車は隣接する軸だけに動力を伝える。隣の歯車は逆回転する。','始点は時計回り、終点は'+(p.direction?'反時計回り':'時計回り')+'。使える歯車は'+p.limit+'個。'];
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
function weightWitness(p){if(p.witness){let s=clone(p.initial);for(const d of p.witness){const next=weightMove(p,s,d);if(next===s)return null;s=next;}return solved(p,s)?p.witness.slice():null;}let s=clone(p.initial);const path=[];for(let i=0;i<p.initial.boxes.length;i++){const x=p.initial.boxes[i]%p.size,boxZ=Math.floor(s.boxes[i]/p.size),targetZ=Math.floor(p.targets[i]/p.size);
 const bottom=p.size-2;while(Math.floor(s.player/p.size)<bottom){const a=weightMove(p,s,2);if(a===s)return null;s=a;path.push(2);}
 while(s.player%p.size!==x){const d=s.player%p.size<x?1:3,a=weightMove(p,s,d);if(a===s)return null;s=a;path.push(d);}
 for(let z=bottom;z>targetZ+1;z--){const a=weightMove(p,s,0);if(a===s)return null;s=a;path.push(0);}
 }return solved(p,s)?path:null;}
function clueMatch(p,s){if(p.type==='crystal')return p.constraints.every(c=>{const a=s.indexOf(c.a),b=s.indexOf(c.b);return a>=0&&b>=0&&(c.kind===0?a<b:b===a+1);});const m=p.labels.length;return p.constraints.every(c=>c.b===undefined?s[c.a]===c.value:((s[c.b]-s[c.a])*c.sign+m)%m===c.d);}
function unique(p){let count=0;const n=p.n,m=p.labels.length,s=[];function go(){if(count>1)return;if(s.length===n){if(clueMatch(p,s))count++;return;}for(let i=0;i<m;i++){if(p.type==='crystal'&&s.includes(i))continue;s.push(i);go();s.pop();}}go();return count===1&&clueMatch(p,p.solution);}
function validate(p){if(solved(p,p.initial))return false;if(p.type==='weight')return !!weightWitness(p);if(p.type==='light')return solved(p,p.solution);if(p.type==='gear')return p.solution.every(i=>p.axes.includes(i))&&solved(p,p.solution);return solved(p,p.solution)&&unique(p);}
function make(type,seed,tier){for(let a=0;a<12;a++){const p=candidate(type,(seed^Math.imul(a,0x9e3779b1))>>>0,tier);if(validate(p)){p.generationAttempts=a+1;p.fallback=false;return p;}}for(let a=0;a<32;a++){const p=candidate(type,a,tier);if(validate(p)){p.generationAttempts=12;p.fallback=true;return p;}}throw Error('検証済み謎解きの生成失敗: '+type);}
const api={make,solved,trace,gears,weightMove,weightWitness,validate,clueMatch,clone,SYM,COL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanPuzzles=api;
})(typeof globalThis!=='undefined'?globalThis:this);
