'use strict';
(function(root){
 const LANES={attack:0,guard:1,special:2,heal:3,item:3};
 const MODES=root.NyanBossConfig.BOSSES;
 const POTIONS=['herb','hp_small','hp_large','full_heal'];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),num=(n,d,a,b)=>Number.isFinite(Number(n))?clamp(Number(n),a,b):d;
 function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function create(I,options={}){
  const mode=MODES[options.mode]||root.NyanBossConfig.MID_BOSSES[options.mode]?options.mode:'easy',m=root.NyanBossConfig.get(mode),p=options.player||I.newPlayer();
  if(!options.player){
  for(const slot of Object.keys(I.SLOTS)){const id=options.equipment?.[slot];if(I.ITEMS[id]?.type===slot){p.inventory[id]=1;I.equip(p,id);}}
  for(const id of POTIONS)p.inventory[id]=Math.floor(num(options.items?.[id]??p.inventory[id]??0,0,0,99));
  }
  const stats=I.stats(p),maxBoss=Math.round(num(options.bossMax??m.bars*m.barHP,m.bars*m.barHP,m.bars,999999)),perfect=num(options.perfect??80,80,10,150),good=Math.max(perfect,num(options.good??150,150,perfect,300));
  const cfg={mode,bars:m.bars,maxBoss,perfect,good,chord:50,speed:num(options.speed??m.speed,m.speed,600,3500),density:num(options.density??m.density,m.density,.25,3),conflict:num(options.conflict??m.conflict,m.conflict,0,1),berserkThreshold:num(options.berserkThreshold??1,1,0,1),rain:num(options.rain??m.rain,m.rain,1,4),rainSpeed:num(options.rainSpeed??1.25,1.25,1,2),rainConflict:num(options.rainConflict??.35,.35,0,1),seed:Number(options.seed??1)>>>0};
  p.hp=Math.round(num(options.player?p.hp:options.hp??stats.maxHp,stats.maxHp,1,stats.maxHp));
  const random=rng(cfg.seed),defenseRandom=typeof options.reactionRandom==='function'?options.reactionRandom:rng(cfg.seed^0x7b21a9d3),notes=[],log=[],held=new Map(),pending=[];let serial=0,next=cfg.speed+500,time=0,anchor=0,phase='ready',bossHP=Math.round(num(options.bossHP??maxBoss,maxBoss,1,maxBoss)),gauge=num(options.gauge??0,0,0,100),combo=0,forced=false,raging=false,guardGap=0,healGap=0,choiceToken=0;
  let listener=()=>{};
  const emit=(type,extra={})=>{const e={time:Math.round(time),type,hp:p.hp,bossHP,gauge,combo,...extra};log.push(e);if(log.length>300)log.shift();listener(e);};
  const available=()=>POTIONS.filter(id=>p.inventory[id]>0).map(id=>({id,name:I.ITEMS[id].name,heal:I.ITEMS[id].stats.heal,count:p.inventory[id],image:I.ITEMS[id].image}));
  const lead=()=>raging?Math.max(400,cfg.speed/cfg.rainSpeed):cfg.speed;
  function spawn(kind,at){if(!Object.hasOwn(LANES,kind))return null;if(kind==='item'&&!available().length)kind='heal';const n={id:++serial,kind,lane:LANES[kind],at,lead:lead(),status:'open'};notes.push(n);return n;}
  function generate(){while(next<=time+lead()+300){const r=random();let kind=r<.44?'attack':r<.74?'guard':r<.86?'special':r<.94?'heal':'item';if(raging){if(guardGap>=4)kind='guard';else if(healGap>=7)kind=available().length?'item':'heal';}guardGap=kind==='guard'?0:guardGap+1;healGap=['item','heal'].includes(kind)?0:healGap+1;spawn(kind,next);if(random()<(raging?cfg.rainConflict:cfg.conflict)){const other=raging?(kind==='attack'?'special':'attack'):(kind==='guard'?'attack':'guard');spawn(other,next);}next+=Math.max(raging?120:360,Math.round((720+random()*330)/cfg.density/(raging?cfg.rain:1)));}}
  function clearInput(){held.clear();pending.length=0;}
  function stopPhase(kind){phase=kind;clearInput();}
  function checkRage(){if(raging||phase!=='running'||bossHP<=0||p.hp<=0||!(forced||bossHP<=maxBoss/cfg.bars*cfg.berserkThreshold))return false;raging=true;stopPhase('intro');emit('berserk');return true;}
  function finish(){if(bossHP<=0||p.hp<=0){stopPhase(bossHP<=0&&p.hp>0?'won':'lost');emit(phase);return true;}return checkRage();}
  function details(n){return {note:n.id,kind:n.kind,lane:n.lane,at:n.at,lead:n.lead};}
  function damage(n,grade){const raw=Math.max(1,m.enemy-stats.defense),d=grade==='perfect'?Math.max(1,Math.floor(raw*.15)):grade==='good'?Math.ceil(raw*.4):raw,loss=Math.min(p.hp,d);p.hp-=loss;emit('enemy',{...details(n),grade,damage:loss});}
  function resolve(n,grade){if(n.status!=='open'||phase!=='running')return;n.status=grade;if(grade==='miss'){combo=0;if(n.kind==='guard')damage(n,'miss');emit('judgment',{...details(n),grade});finish();return;}
   combo++;let delta=0,healed=0,reaction='hit',specialFired=false;const power=grade==='perfect'?1:.7;
   if(n.kind==='attack'){const raw=Math.max(1,Math.round(stats.attack*power)),r=defenseRandom();reaction=r<m.guard?'guard':r<m.guard+m.dodge?'dodge':'hit';delta=Math.min(bossHP,reaction==='dodge'?0:reaction==='guard'?Math.round(raw*.3):raw);bossHP-=delta;}else if(n.kind==='guard')damage(n,grade);else if(n.kind==='heal'){healed=Math.min(stats.maxHp-p.hp,Math.max(1,Math.round(stats.maxHp*(grade==='perfect'?.1:.07))));p.hp+=healed;}
   if(n.kind==='special'&&gauge>=100){specialFired=true;gauge=0;delta=Math.min(bossHP,Math.max(1,Math.round(stats.attack*3)));bossHP-=delta;}else gauge=Math.min(100,gauge+(grade==='perfect'?12:8));
   emit('judgment',{...details(n),grade,damage:delta,healed,reaction,specialFired,preview:false,skillId:I.ITEMS[p.equipment.weapon]?.specialSkillId||I.UNARMED.specialSkillId,skillName:I.ITEMS[p.equipment.weapon]?.skillName||I.UNARMED.skillName});
   if(n.kind==='item'&&available().length){stopPhase('item');choiceToken++;emit('item',{token:choiceToken,items:available()});return;}finish();}
  function settle(){for(let k=0;k<pending.length;){const q=pending[k];if(time-q.t<=cfg.chord){k++;continue;}pending.splice(k,1);if(q.invalid){combo=0;emit('invalid',{lane:q.lane,grade:'chord'});continue;}if(q.note?.status==='open')resolve(q.note,q.grade);else{combo=0;emit('empty',{lane:q.lane,grade:'miss'});}if(phase!=='running')return;}
   for(const n of notes)if(n.status==='open'&&time>n.at+cfg.good+cfg.chord&&!pending.some(q=>q.note===n&&!q.invalid)){resolve(n,'miss');if(phase!=='running')break;}}
  function tick(now){if(phase!=='running')return;time=Math.max(time,now-anchor);generate();settle();for(let k=notes.length-1;k>=0;k--)if(notes[k].status!=='open'&&time-notes[k].at>800)notes.splice(k,1);}
  function down(lane,key,now){if(phase!=='running'||!Number.isInteger(lane)||lane<0||lane>3||held.has(key))return false;tick(now);if(phase!=='running')return false;
   const other=[...held.values()].some(v=>v!==lane);held.set(key,lane);const conflicts=pending.filter(q=>q.lane!==lane&&(Math.abs(time-q.t)<=cfg.chord||other));for(const q of conflicts)q.invalid=true;
   const n=notes.filter(n=>n.status==='open'&&n.lane===lane&&Math.abs(n.at-time)<=cfg.good&&!pending.some(q=>q.note===n&&!q.invalid)).sort((a,b)=>Math.abs(a.at-time)-Math.abs(b.at-time))[0];pending.push({lane,t:time,note:n,grade:n?(Math.abs(n.at-time)<=cfg.perfect?'perfect':'good'):'miss',invalid:other||conflicts.length>0});emit('tap',{lane});return true;}
  function up(key){held.delete(key);}
  function start(now){if(phase!=='ready')return;anchor=now;phase='running';generate();emit('start');checkRage();}
  function prepareStart(){if(phase!=='ready')return false;phase='countdown';return true;}
  function pause(now){if(phase!=='running')return;tick(now);if(phase!=='running')return;stopPhase('paused');emit('pause');}
  function resume(now){if(phase!=='paused')return false;anchor=now-time;phase='running';emit('resume');checkRage();return true;}
  function continuePhase(now){if(phase!=='intro'&&phase!=='countdown')return false;anchor=now-time;phase='running';emit('resume');checkRage();return true;}
  function chooseItem(id,token=choiceToken){if(phase!=='item'||token!==choiceToken)return false;if(id!==null&&!available().some(x=>x.id===id))return false;stopPhase('countdown');let healed=0;if(id!==null){const old=p.hp;if(p.hp<stats.maxHp){if(!I.heal(p,id)){phase='item';return false;}}else{p.inventory[id]--;if(!p.inventory[id])delete p.inventory[id];p.history.consumables++;}healed=p.hp-old;if(!available().length)for(const n of notes)if(n.status==='open'&&n.kind==='item')n.kind='heal';emit('heal',{id,healed});}emit('countdown',{cancelled:id===null});return true;}
  function setHP(h,b){if(phase==='won'||phase==='lost'||phase==='item'||phase==='countdown'||phase==='intro')return;p.hp=Math.round(num(h,p.hp,1,stats.maxHp));bossHP=Math.round(num(b,bossHP,1,maxBoss));emit('debug');checkRage();}
  function maxGauge(){gauge=100;emit('debug');}function force(){forced=true;checkRage();emit('debug');}
  function inject(kind){return spawn(kind,time+lead());}
  function state(){return {phase,time,bossHP,maxBoss,hp:p.hp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,gauge,combo,berserk:raging,bars:cfg.bars,barHP:maxBoss/cfg.bars,items:{...p.inventory},notes:notes.map(n=>({...n})),held:[...held.values()],log:log.slice(),choiceToken};}
  return {cfg,state,start,prepareStart,pause,resume,continuePhase,chooseItem,available,tick,down,up,clearInput,setHP,maxGauge,force,inject,on(fn){listener=fn;},spawn};
 }
 const api={create,MODES,LANES,POTIONS};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
