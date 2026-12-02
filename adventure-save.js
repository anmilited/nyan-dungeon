'use strict';
(function saveModule(root){
 const KEY='nyan-dungeon-adventure-v1',LOCK='nyan-dungeon-adventure-writer-v1',FAULT='nyan-dungeon-adventure-fault-v1',LIMIT=3500000,MODES={easy:3,normal:5,hard:10,demon:30};
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const pack=(v)=>JSON.stringify(v,(_,x)=>x instanceof Set?{$set:[...x]}:x instanceof Map?{$map:[...x]}:x);
 const unpack=s=>JSON.parse(s,(k,v)=>v&&typeof v==='object'&&Object.keys(v).length===1&&Array.isArray(v.$set)?new Set(v.$set):v&&typeof v==='object'&&Object.keys(v).length===1&&Array.isArray(v.$map)?new Map(v.$map):v);
 function validate(d){if(!d||d.version!==1||!integer(d.generation,1,Number.MAX_SAFE_INTEGER)||!['active','dead','finished','discarded'].includes(d.status))throw Error('保存形式が不正です');
 if(d.status==='dead'||d.status==='discarded')return d;
 const n=MODES[d.mode],p=d.player,r=d.run,f=d.floors,plan=d.planned;
 if(!n||!integer(d.level,1,n)||!r||typeof r.runId!=='string'||r.difficulty!==d.mode||!integer(r.bossDeaths,0,1e9)||!integer(r.checkpoint,0,n)||!r.bosses||!r.visited||!p||!integer(p.hp,0,1e6)||!p.inventory||!p.equipment||!p.history||!(f instanceof Map)||!(d.floorSeeds instanceof Map)||!(plan?.base instanceof Map)||!(plan.selected instanceof Map)||plan.base.size!==n||d.floorSeeds.size!==n||!f.has(d.level)||!d.roam)throw Error('冒険データが不正です');
 for(const [k,v] of Object.entries(p.inventory))if(!k||!integer(v,1,1e9)||root.NyanItems&&!root.NyanItems.ITEMS[k])throw Error('所持品が不正です');for(const [slot,id] of Object.entries(p.equipment))if(id!==null&&(!p.inventory[id]||root.NyanItems&&root.NyanItems.ITEMS[id]?.type!==slot))throw Error('装備が不正です');if(root.NyanItems&&p.hp>root.NyanItems.stats(p).maxHp)throw Error('HPが不正です');if(!integer(r.seed,0,4294967295)||!integer(d.roam.steps,0,1e9)||!integer(d.roam.safeUntil,-1,1e9))throw Error('生成状態が不正です');
 for(const [k,v] of f){if(!integer(k,1,n)||v.level!==k||!Array.isArray(v.grid)||!v.grid.every(s=>typeof s==='string'&&/^[#.]+$/.test(s))||!(v.found instanceof Set)||!Array.isArray(v.gates)||!Array.isArray(v.hints)||!Array.isArray(v.traps)||!Array.isArray(v.enemies)||!Array.isArray(v.hiddenRooms))throw Error('階層データが不正です');}
 if(!d.state||!integer(d.state.dir,0,3)||!integer(d.state.x,0,100)||!integer(d.state.z,0,100)||f.get(d.level).grid[d.state.z]?.[d.state.x]!=='.')throw Error('位置が不正です');
 if(d.status==='active'&&p.hp===0&&!d.pendingBattle?.fatal&&d.boss?.terminal?.outcome!=='lost')throw Error('未確定の死亡状態');
 if(d.pendingStair&&(!integer(d.pendingStair.n,1,n)||typeof d.pendingStair.fromAbove!=='boolean'))throw Error('階層移動状態が不正です');if(d.boss&&(!integer(d.boss.floor,1,n)||d.boss.floor!==d.level||typeof d.boss.mode!=='string'||!integer(d.boss.seed,0,4294967295)||d.boss.terminal&&!['won','lost'].includes(d.boss.terminal.outcome)))throw Error('戦闘状態が不正です');
 if(d.status==='finished'&&!d.victory)throw Error('勝利記録が不正です');
 return d;}
 function create(storage){let held=false,raw=null,gen=0,release=null;
 function read(){try{const s=storage.getItem(KEY),fault=storage.getItem(FAULT);if(s===null){if(fault)throw Error('前回の保存更新が失敗しました。古い状態への復帰はできません。');return {kind:'empty'};}if(s.length>LIMIT)throw Error('保存容量が不正です');const data=validate(unpack(s));if(fault&&JSON.parse(fault).generation===data.generation)throw Error('前回の保存更新が失敗しました。古い状態への復帰はできません。');return {kind:'ok',data,raw:s};}catch(e){return {kind:'error',error:String(e.message||e)};}}
 async function acquire(locks){if(held)return true;if(!locks?.request)throw Error('このブラウザは冒険の排他保存に対応していません');
 return new Promise((resolve,reject)=>{locks.request(LOCK,{ifAvailable:true},async lock=>{if(!lock){resolve(false);return;}held=true;try{const current=read();raw=storage.getItem(KEY);gen=current.kind==='ok'?current.data.generation:0;if(current.kind==='error'&&raw)try{const n=unpack(raw)?.generation;if(integer(n,1,Number.MAX_SAFE_INTEGER-1))gen=n;}catch{}resolve(true);await new Promise(r=>release=r);}finally{held=false;release=null;}}).catch(reject);});}
 function write(data){if(!held)throw Error('冒険の保存権限がありません');if(storage.getItem(KEY)!==raw)throw Error('別のタブが保存を変更しました');const d={...data,version:1,generation:gen+1};let next;try{validate(d);next=pack(d);if(next.length>LIMIT)throw Error('冒険の保存容量を超えました');storage.setItem(KEY,next);}catch(err){try{storage.setItem(FAULT,JSON.stringify({generation:gen}));}catch{}throw err;}raw=next;gen=d.generation;try{storage.removeItem?.(FAULT);}catch{}return gen;}
 return {read,acquire,write,discard:()=>write({status:'discarded'}),release(){release?.();},get held(){return held;}};}
 const api={KEY,LOCK,FAULT,MODES,pack,unpack,validate,create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.NyanSave=api;try{root.NyanSaveStore=create(root.localStorage);}catch{root.NyanSaveStore=create({getItem(){throw Error('保存領域を利用できません');},setItem(){throw Error('保存領域を利用できません');}});}}
})(typeof globalThis!=='undefined'?globalThis:this);
