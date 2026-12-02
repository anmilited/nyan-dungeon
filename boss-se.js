'use strict';
(function(root){
 const GAIN={attack:.85,perfect:1,guard:.95,hurt:.95,heal:.85,special:1,miss:.65,berserk:1};
 const PRIORITY={miss:0,attack:1,perfect:2,guard:2,heal:2,hurt:3,special:4,berserk:5};
 const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
 // Single authoritative event routing. Guard MISS emits enemy before judgment.
 function eventSound(e){
  if(e.type==='enemy')return e.grade==='miss'?(e.damage>0?'hurt':'miss'):'guard';
  if(e.type==='empty')return 'miss';
  if(e.type==='heal')return 'heal';
  if(e.type==='berserk')return 'berserk';
  if(e.type!=='judgment')return null;
  if(e.grade==='miss')return e.kind==='guard'?null:'miss';
  if(!['perfect','good'].includes(e.grade))return null;
  if(e.kind==='attack')return e.reaction==='guard'?'guard':e.reaction==='dodge'?null:e.grade==='perfect'?'perfect':'attack';
  if(e.kind==='special')return e.specialFired||e.preview?'special':null;
  if(e.kind==='heal')return 'heal';
  return null;
 }
 function create({context,output,unlock,env=root}){
  let ctx=null,bus=null,compressor=null,ready=false,task=null,level=.55,pitch=false,allowed=false,ragePlayed=false,epoch=0,pendingUnlock=null;
  const buffers=new Map(),voices=new Set(),retiring=new Set(),errors={},metrics={played:0,dropped:0,stolen:0,peak:0,locked:0};
  function init(){if(bus)return true;ctx=context();if(!ctx)return false;try{bus=ctx.createGain();bus.gain.value=level*.8;compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.knee.value=12;compressor.ratio.value=4;compressor.attack.value=.003;compressor.release.value=.10;bus.connect(compressor);compressor.connect(output()||ctx.destination);return true;}catch(e){errors.engine=String(e);bus=null;return false;}}
  function prepare(){if(task)return task;if(ready&&buffers.size===Object.keys(GAIN).length)return Promise.resolve(status());task=(async()=>{if(!init()){errors.engine='Web Audio unavailable';ready=true;return status();}await Promise.all(Object.keys(GAIN).map(async n=>{if(buffers.has(n))return;let timer,controller;try{if(env.NyanAssets){const b=await env.NyanAssets.audio(ctx,'assets/audio/boss_se/'+n+'.wav?v=415-1',env);buffers.set(n,b);delete errors[n];return;}if(env.AbortController){controller=new env.AbortController();timer=env.setTimeout(()=>controller.abort(),15000);}const res=await env.fetch('assets/audio/boss_se/'+n+'.wav?v=415-1',controller?{signal:controller.signal}:{});if(!res.ok)throw Error('HTTP '+res.status);const b=await ctx.decodeAudioData(await res.arrayBuffer());if(!b||!Number.isFinite(b.duration)||b.duration<=0)throw Error('invalid buffer');buffers.set(n,b);}catch(e){errors[n]=String(e);env.console?.warn?.('[SOUND IMPACT]',n,e);}finally{if(timer)env.clearTimeout(timer);}}));ready=true;return status();})().finally(()=>{task=null;});return task;}
  function setVolume(v){level=cap(Number(v)||0,0,1);if(bus){const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(level*.8,t);}}
  function cleanup(v){voices.delete(v);retiring.delete(v);try{v.source.disconnect();v.gain.disconnect();}catch{}}
  function retire(v,ms=18){if(!voices.delete(v))return;retiring.add(v);const t=ctx.currentTime;try{v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(v.volume,t);v.gain.gain.linearRampToValueAtTime(0,t+ms/1000);v.source.stop(t+ms/1000);}catch{cleanup(v);}if(retiring.size>16){const old=retiring.values().next().value;try{old.source.stop();}catch{}cleanup(old);}}
  function stopAll(){for(const v of [...voices])retire(v);}
  function setAllowed(v){allowed=!!v;if(!allowed){epoch++;stopAll();}}
  function reset(){epoch++;stopAll();allowed=false;ragePlayed=false;}
  function gesture(){if(!init()||ctx.state==='running'||pendingUnlock)return;const p=Promise.resolve(unlock()).catch(()=>false);pendingUnlock=p;p.finally(()=>{if(pendingUnlock===p)pendingUnlock=null;});}
  function play(n,{force=false,retry=true}={}){
   if(!Object.hasOwn(GAIN,n)||(!allowed&&!force))return false;
   if(!level)return false;
   if(!bus||ctx.state!=='running'){metrics.locked++;if(retry&&pendingUnlock){const token=epoch,at=Date.now();pendingUnlock.then(()=>{if(token===epoch&&Date.now()-at<=120&&ctx?.state==='running')play(n,{force,retry:false});});}return false;}
   const b=buffers.get(n);if(!b){metrics.dropped++;return false;}
   const same=[...voices].filter(v=>v.name===n),limit=n==='special'||n==='berserk'?2:6;
   if(same.length>=limit){retire(same[0]);metrics.stolen++;}
   if(voices.size>=16){const victim=[...voices].sort((a,b)=>PRIORITY[a.name]-PRIORITY[b.name]||a.at-b.at)[0];if(PRIORITY[victim.name]>PRIORITY[n]){metrics.dropped++;return false;}retire(victim);metrics.stolen++;}
   try{const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime,volume=GAIN[n];source.buffer=b;gain.gain.value=volume;if(pitch&&(n==='attack'||n==='guard'))source.playbackRate.value=.97+Math.random()*.06;source.connect(gain);gain.connect(bus);const v={name:n,source,gain,at:t,volume};source.onended=()=>cleanup(v);voices.add(v);try{source.start(t);}catch(e){cleanup(v);throw e;}metrics.played++;metrics.peak=Math.max(metrics.peak,voices.size);return true;}catch(e){errors.play=String(e);return false;}
  }
  function dispatch(e){const n=eventSound(e);if(!n)return false;if(n==='berserk'){if(ragePlayed)return false;ragePlayed=true;}return play(n,{force:e.type==='heal'||e.type==='berserk'});}
  function status(){return {ready,loaded:buffers.size,errors:{...errors},active:voices.size,retiring:retiring.size,level,pitch,allowed,context:ctx?.state||'unavailable',...metrics};}
  return {prepare,gesture,play,dispatch,setVolume,setAllowed,reset,stopAll,status,setPitch(v){pitch=!!v;}};
 }
 const api={create,eventSound,GAIN,PRIORITY};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossSE=api;
})(typeof globalThis!=='undefined'?globalThis:this);
