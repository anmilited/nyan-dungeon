'use strict';
(function(root){
 const MODES=['easy','normal','hard','demon'],LABELS=['びぎにゃー','ふつう','むずかしい','魔王'];
 const MEDALS=[
 ['gold','金の肉球','ボス死亡0回で正式クリア'],['silver','銀の肉球','ボス死亡1回以下で正式クリア'],['bronze','銅の肉球','ボス死亡2回以下で正式クリア'],
 ['explorer','探究者','全宝物部屋の封印を解除して正式クリア'],['survivor','不屈の冒険者','ボス勝利時のHPが最大HPの10%以下'],['saver','節約の達人','薬草を含む回復消耗品を使わず正式クリア'],
 ['bare','裸一貫にゃんこ','武器・盾・防具を一度も装備せず正式クリア'],['mimic','宝箱に愛されし者','同一冒険でミミック3体以上に遭遇して正式クリア'],['mapper','迷宮の支配者','全階層の到達可能マスを実際に100%訪問して正式クリア']
 ];
 const KEY='nyan-dungeon-progress-v1',TEST_KEY='nyan-dungeon-progress-test-v1',ids=MEDALS.map(m=>m[0]);
 const fresh=()=>({version:1,modes:Object.fromEntries(MODES.map(k=>[k,{clears:0,medals:[]}])) ,processed:[],title:null});
 const uint=x=>Number.isSafeInteger(x)&&x>=0;
 function normalizeBase(raw){const d=fresh();if(!raw||raw.version!==1||!raw.modes)return d;
  for(let i=0;i<MODES.length;i++){const k=MODES[i],x=raw.modes[k];if(!x||!uint(x.clears)||!x.clears||(i>0&&!d.modes[MODES[i-1]].clears))continue;d.modes[k]={clears:x.clears,medals:ids.filter(id=>Array.isArray(x.medals)&&x.medals.includes(id))};}
  d.processed=Array.isArray(raw.processed)?[...new Set(raw.processed.filter(x=>typeof x==='string'&&x.length<=128))]:[];
  d.title=MODES.every(k=>d.modes[k].medals.length===9)?'にゃんジョンの覇者':null;return d;
 }
 function normalize(raw){
  if(!raw?.ledger)return normalizeBase(raw);
  const base=normalizeBase(raw.ledger.base),d=normalizeBase(base),events={};
  for(const [id,e] of Object.entries(raw.ledger.events??{}).sort(([a],[b])=>a.localeCompare(b))){
   if(!/^[A-Za-z0-9_-]{8,128}$/.test(id)||!MODES.includes(e?.mode)||!Array.isArray(e.medals)||!e.medals.every(x=>ids.includes(x)))throw Error('INVALID_PROGRESS_EVENT');
   if(base.processed.includes(id))throw Error('LEGACY_EVENT_OVERLAP');
   events[id]={mode:e.mode,medals:ids.filter(x=>e.medals.includes(x))};
   const m=d.modes[e.mode];m.clears++;m.medals=ids.filter(x=>m.medals.includes(x)||e.medals.includes(x));d.processed.push(id);
  }
  const next=normalizeBase(d);return {...next,ledger:{base,events}};
 }
 function withLedger(raw){const d=normalize(raw);return d.ledger?d:{...d,ledger:{base:normalizeBase(d),events:{}}}}
 function mergeProgress(a,b){
  a=withLedger(a);b=withLedger(b);
  if(JSON.stringify(a.ledger.base)!==JSON.stringify(b.ledger.base))throw Error('LEGACY_BASE_CONFLICT');
  const events={...b.ledger.events};for(const [id,e] of Object.entries(a.ledger.events)){if(events[id]&&JSON.stringify(events[id])!==JSON.stringify(e))throw Error('RESULT_CONFLICT');events[id]=e}
  return normalize({...a,ledger:{base:a.ledger.base,events}});
 }
 function unlocked(d,mode){const i=MODES.indexOf(mode);return i===0||i>0&&d.modes[MODES[i-1]].clears>0;}
 function store(storage,test=false){const key=test?TEST_KEY:KEY;let data=fresh(),writable=true;try{data=normalize(JSON.parse(storage.getItem(key)));}catch{writable=false;}
  return {test,key,get data(){return data;},get writable(){return writable;},reload(){try{data=normalize(JSON.parse(storage.getItem(key)));writable=true;}catch{writable=false;}return data;},save(next){const candidate=normalize(next);try{storage.setItem(key,JSON.stringify(candidate));data=candidate;writable=true;}catch{writable=false;}return data;}};
 }
 function createRun(seed,mode,id){return {runId:id,difficulty:mode,seed,bossDeaths:0,visited:{},abandoned:false};}
 function visit(run,level,x,z){if(!run.abandoned){const a=run.visited[level]||(run.visited[level]=new Set());a.add(x+','+z);}}
 function snapshot(run,player,floors,totalFloors,maxHp,bossWon=false){let gates=0,opened=0,cells=0,visited=0;
  for(let n=1;n<=totalFloors;n++){const f=floors.get(n);if(!f)continue;gates+=f.gates.length;opened+=f.gates.filter(d=>d.unlocked).length;
   const q=[f.entry],seen=new Set([f.entry.x+','+f.entry.z]);for(let j=0;j<q.length;j++){const p=q[j];for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){const x=p.x+dx,z=p.z+dz,k=x+','+z;if(f.grid[z]?.[x]==='.'&&!seen.has(k)){seen.add(k);q.push({x,z});}}}
   cells+=seen.size;for(const k of run.visited[n]||[])if(seen.has(k))visited++;
  }
  const history=player.history||{};return {runId:run.runId,difficulty:run.difficulty,bossDeaths:run.bossDeaths,bossWon,abandoned:run.abandoned||player.dead,consumables:history.consumables||0,equipped:[...(history.equipped||[])],mimics:[...new Set(history.mimics||[])],unlockedIds:[...(history.unlocked||[])],gates,opened,cells,visited,allFloors:floors.size===totalFloors,hp:player.hp,maxHp};
 }
 function validWin(r){return !!(r&&r.bossWon===true&&!r.abandoned&&uint(r.bossDeaths)&&MODES.includes(r.difficulty)&&Number.isFinite(r.hp)&&Number.isFinite(r.maxHp)&&r.hp>0&&r.hp<=r.maxHp&&r.maxHp>0);}
 function qualify(r){if(!validWin(r))return [];
  return ids.filter(id=>({gold:r.bossDeaths===0,silver:r.bossDeaths<=1,bronze:r.bossDeaths<=2,explorer:r.allFloors&&uint(r.gates)&&r.opened===r.gates,survivor:r.hp*10<=r.maxHp,saver:r.consumables===0,bare:Array.isArray(r.equipped)&&r.equipped.length===0,mimic:Array.isArray(r.mimics)&&new Set(r.mimics).size>=3,mapper:r.allFloors&&r.cells>0&&r.visited===r.cells})[id]);
 }
 // No Phase 3.6 UI invokes this for production. Phase 4 must provide genuine victory.
 function complete(st,r){const earned=qualify(r),d=st.data;if(!validWin(r)||!r.runId||typeof r.runId!=='string'||r.runId.length>128||!unlocked(d,r.difficulty)||d.processed.includes(r.runId))return null;
  const next=JSON.parse(JSON.stringify(d)),m=next.modes[r.difficulty],added=earned.filter(x=>!m.medals.includes(x));m.medals=ids.filter(x=>m.medals.includes(x)||earned.includes(x));m.clears++;next.processed.push(r.runId);
  let candidate=next;
  if(root.NyanCloudStorage&&!st.test||d.ledger){const prior=withLedger(d);candidate=normalize({...prior,ledger:{base:prior.ledger.base,events:{...prior.ledger.events,[r.runId]:{mode:r.difficulty,medals:earned}}}})}
  const saved=st.save(candidate);return {added,mode:r.difficulty,complete:m.medals.length===9,title:saved.title,unlocked:MODES.filter(k=>unlocked(saved,k))};
 }
 const api={MODES,LABELS,MEDALS,KEY,TEST_KEY,fresh,normalize,mergeProgress,withLedger,unlocked,store,createRun,visit,snapshot,qualify,complete};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanProgress=api;
})(typeof globalThis!=='undefined'?globalThis:this);
