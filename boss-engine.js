'use strict';
(function(root){
 const LANES={attack:0,guard:1,special:2,heal:3,item:3};
 const MODES={easy:{bars:3,barHP:100,enemy:12},normal:{bars:4,barHP:120,enemy:16},hard:{bars:5,barHP:150,enemy:21},demon:{bars:7,barHP:180,enemy:28}};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const num=(n,d,a,b)=>Number.isFinite(Number(n))?clamp(Number(n),a,b):d;
 function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function create(I,options={}){
  const mode=MODES[options.mode]?options.mode:'easy',m=MODES[mode],p=I.newPlayer();
  for(const slot of Object.keys(I.SLOTS)){const id=options.equipment?.[slot];if(I.ITEMS[id]?.type===slot){p.inventory[id]=1;I.equip(p,id);}}
  for(const id of ['herb','hp_small','hp_large','full_heal'])p.inventory[id]=Math.floor(num(options.items?.[id]??p.inventory[id]??0,0,0,99));
  const stats=I.stats(p), maxBoss=Math.round(num(options.bossMax??m.bars*m.barHP,m.bars*m.barHP,m.bars,999999)),perfect=num(options.perfect??80,80,10,150),good=Math.max(perfect,num(options.good??150,150,perfect,300));
  const cfg={mode,bars:m.bars,maxBoss,perfect,good,chord:50,speed:num(options.speed??1600,1600,600,3500),density:num(options.density??1,1,.25,3),conflict:num(options.conflict??.2,.2,0,1),berserkThreshold:num(options.berserkThreshold??.5,.5,0,1),seed:Number(options.seed??1)>>>0};
  p.hp=Math.round(num(options.hp??stats.maxHp,stats.maxHp,1,stats.maxHp));
  const random=rng(cfg.seed),notes=[],log=[],held=new Map(),pending=[];let serial=0,next=cfg.speed+500, time=0, anchor=0, phase='ready',bossHP=Math.round(num(options.bossHP??maxBoss,maxBoss,1,maxBoss)),gauge=num(options.gauge??0,0,0,100),combo=0,forceBerserk=false;
  let listener=()=>{};
  const emit=(type,extra={})=>{const e={time:Math.round(time),type,hp:p.hp,bossHP,gauge,combo,...extra};log.push(e);if(log.length>300)log.shift();listener(e);};
  const berserk=()=>forceBerserk||bossHP<=maxBoss/cfg.bars*cfg.berserkThreshold;
  function spawn(kind,at){if(!Object.hasOwn(LANES,kind))return null;const n={id:++serial,kind,lane:LANES[kind],at,status:'open'};notes.push(n);return n;}
  function generate(){while(next<=time+cfg.speed+300){const r=random(),kind=r<.44?'attack':r<.74?'guard':r<.86?'special':r<.94?'heal':'item';spawn(kind,next);if(random()<cfg.conflict){const other=kind==='guard'?'attack':'guard';spawn(other,next);}next+=Math.max(360,Math.round((720+random()*330)/cfg.density));}}
  function finish(){if(bossHP<=0||p.hp<=0){phase=bossHP<=0&&p.hp>0?'won':'lost';pending.length=0;held.clear();emit(phase);}}
  function damage(n,grade){const raw=Math.max(1,m.enemy-stats.defense);const d=grade==='perfect'?Math.floor(raw*.15):grade==='good'?Math.ceil(raw*.4):raw;p.hp=Math.max(0,p.hp-d);emit('enemy',{note:n.id,kind:n.kind,grade,damage:d});}
  function resolve(n,grade){if(n.status!=='open'||phase!=='running')return;n.status=grade;if(grade==='miss'){combo=0;if(n.kind==='guard')damage(n,'miss');emit('judgment',{note:n.id,kind:n.kind,grade});finish();return;}
   combo++;let delta=0;if(n.kind==='attack'){delta=Math.max(1,Math.round(stats.attack*(grade==='perfect'?1:0.7)));bossHP=Math.max(0,bossHP-delta);}else if(n.kind==='guard'){damage(n,grade);}else if(n.kind==='special'){/* Phase 4.2: actual weapon skill / charge consumption intentionally deferred. */}else if(n.kind==='heal'||n.kind==='item'){/* Phase 4.2: healing and item selection intentionally deferred. */}
   emit('judgment',{note:n.id,kind:n.kind,grade,damage:delta,preview:['special','heal','item'].includes(n.kind)});finish();}
  function settle(){for(let k=0;k<pending.length;){const q=pending[k];if(time-q.t<=cfg.chord){k++;continue;}pending.splice(k,1);if(q.invalid){combo=0;emit('invalid',{lane:q.lane,grade:'chord'});continue;}if(q.note?.status==='open')resolve(q.note,q.grade);else{combo=0;emit('empty',{lane:q.lane,grade:'miss'});}if(phase!=='running')return;}
   for(const n of notes)if(n.status==='open'&&time>n.at+cfg.good+cfg.chord&&!pending.some(q=>q.note===n&&!q.invalid)){resolve(n,'miss');if(phase!=='running')break;}}
  function tick(now){if(phase!=='running')return;time=Math.max(time,now-anchor);generate();settle();for(let k=notes.length-1;k>=0;k--)if(notes[k].status!=='open'&&time-notes[k].at>800)notes.splice(k,1);}
  function down(lane,key,now){if(phase!=='running'||!Number.isInteger(lane)||lane<0||lane>3||held.has(key))return false;tick(now);if(phase!=='running')return false;
   const other=[...held.values()].some(v=>v!==lane);held.set(key,lane);const conflict=pending.filter(q=>q.lane!==lane&&Math.abs(time-q.t)<=cfg.chord);for(const q of conflict)q.invalid=true;
   const n=notes.filter(n=>n.status==='open'&&n.lane===lane&&Math.abs(n.at-time)<=cfg.good&&!pending.some(q=>q.note===n&&!q.invalid)).sort((a,b)=>Math.abs(a.at-time)-Math.abs(b.at-time))[0];pending.push({lane,t:time,note:n,grade:n?(Math.abs(n.at-time)<=cfg.perfect?'perfect':'good'):'miss',invalid:other||conflict.length>0});return true;}
  function up(key){held.delete(key);}
  function clearInput(){held.clear();pending.length=0;}
  function start(now){if(phase!=='ready')return;anchor=now;phase='running';generate();emit('start');}
  function pause(now){if(phase!=='running')return;tick(now);if(phase!=='running')return;phase='paused';held.clear();emit('pause');}
  function resume(now){if(phase!=='paused')return;anchor=now-time;phase='running';emit('resume');}
  function setHP(h,b){if(phase==='won'||phase==='lost')return;p.hp=Math.round(num(h,p.hp,1,stats.maxHp));bossHP=Math.round(num(b,bossHP,1,maxBoss));emit('debug');}
  function maxGauge(){gauge=100;emit('debug');}function force(){forceBerserk=true;emit('debug');}
  function inject(kind){return spawn(kind,time+cfg.speed);}
  function state(){return {phase,time,bossHP,maxBoss,hp:p.hp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,gauge,combo,berserk:berserk(),bars:cfg.bars,barHP:maxBoss/cfg.bars,items:{...p.inventory},notes:notes.map(n=>({...n})),held:[...held.values()],log:log.slice()};}
  return {cfg,state,start,pause,resume,tick,down,up,clearInput,setHP,maxGauge,force,inject,on(fn){listener=fn;},spawn};
 }
 const api={create,MODES,LANES};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
