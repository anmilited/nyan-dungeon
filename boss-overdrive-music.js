'use strict';
(function(root){
 const paths=[1,2,3].map(n=>'assets/audio/overdrive/overdrive_0'+n+'.mp3?v=od1');
 const corrections=[1,10**(-.9/20),10**(-1.7/20)],HEADROOM=.75,FADE=4,SWITCH=.5,LOOK=12;
 const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
 function plan(durations,fade=FADE){const starts=[0];for(let i=1;i<durations.length;i++)starts.push(starts[i-1]+durations[i-1]-fade);const cycle=durations.reduce((a,b)=>a+b,0)-fade*durations.length;return {starts,cycle,durations,fade};}
 function entry(p,seq){const index=seq%p.durations.length,start=Math.floor(seq/p.durations.length)*p.cycle+p.starts[index];return {seq,index,start,end:start+p.durations[index]};}
 function envelope(e,t,p){if(t<e.start||t>=e.end)return 0;const f=p.fade;return Math.min(e.seq===0?1:Math.sin(cap((t-e.start)/f,0,1)*Math.PI/2),Math.cos(cap((t-(e.end-f))/f,0,1)*Math.PI/2));}
 function create(env=root){
  let ctx=null,master=null,mixOutput=null,crossfade=FADE,buffers=[],rageBuffer=null,fallbackBuffer=null,p=null,ready=false,loadTask=null,error='',level=.35,mode='normal',position=0,anchor=0,playing=false,wanted=false,epoch=0,live=new Map(),retiring=[],next=0,timer=null,unlockTask=null,media=null,mediaMode=null,fadeInUntil=0;
  const C=env.AudioContext||env.webkitAudioContext;
  const setTimer=fn=>env.setInterval(fn,250),clearTimer=id=>env.clearInterval(id);
  const oldPaths=name=>['assets/audio/'+name+'.ogg?v=413-1','assets/audio/'+name+'.mp3?v=413-1'];
  const clock=()=>ctx?.currentTime||0;
  function makeContext(){if(ctx)return true;if(!C)return false;try{ctx=new C();master=ctx.createGain();master.gain.value=level*HEADROOM;mixOutput=ctx.destination;if(typeof ctx.createDynamicsCompressor==='function'){const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-2;limiter.knee.value=0;limiter.ratio.value=20;limiter.attack.value=.003;limiter.release.value=.10;limiter.connect(ctx.destination);mixOutput=limiter;}master.connect(mixOutput);return true;}catch{ctx=null;return false;}}
  async function decode(path){if(env.NyanAssets)return env.NyanAssets.audio(ctx,path,env,{timeout:18000});const controller=typeof env.AbortController==='function'?new env.AbortController():null;const id=controller&&env.setTimeout(()=>controller.abort(),18000);try{const r=await env.fetch(path,controller?{signal:controller.signal}:{});if(!r.ok)throw Error('HTTP '+r.status);const b=await ctx.decodeAudioData(await r.arrayBuffer());if(!b||!Number.isFinite(b.duration)||b.duration<.1)throw Error('invalid audio');return b;}finally{if(id)env.clearTimeout(id);}}
  async function old(name){for(const path of oldPaths(name))try{return await decode(path);}catch{}return null;}
  function prepare(){if(loadTask)return loadTask;if(ready&&p&&rageBuffer)return Promise.resolve(status());loadTask=(async()=>{if(!makeContext()){error='Web Audio未対応：従来音源を使用';ready=true;return status();}
   const rage=old('boss_berserk');const tracks=await Promise.allSettled(paths.map(decode));if(tracks.every(x=>x.status==='fulfilled'&&x.value.duration>FADE*2)){const wasPlaying=playing&&wanted&&!p;if(wasPlaying){position=transport();clearNodes();clearMedia();playing=false;}buffers=tracks.map(x=>x.value);p=plan(buffers.map(x=>x.duration),crossfade);error='';}else{error='新BGMの読込失敗：従来音源を使用';fallbackBuffer=await old('boss');}
   rageBuffer=await rage;ready=true;if(wanted)activate(epoch);return status();})().catch(()=>{ready=true;error='音源の準備失敗：従来音源を使用';if(wanted)activate(epoch);return status();}).finally(()=>{loadTask=null;});return loadTask;}
  function status(){return {ready,error,playlist:!!p,mode,playing,wanted,crossfade,position:transport(),active:[...live.values()].map(v=>({seq:v.e?.seq??null,index:v.e?.index??null,start:v.e?.start??0,end:v.e?.end??Infinity})),durations:p?.durations||[],cycle:p?.cycle||0,context:ctx?.state||'unavailable'};}
  function setVolume(v){level=cap(Number(v)||0,0,1);if(master){const t=clock();master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level*HEADROOM,t,.015);}if(media)media.volume=level;}
  function transport(){if(media&&playing)return Number(media.currentTime)||0;return playing?Math.max(position,clock()-anchor):position;}
  function dispose(v){try{v.source.stop();}catch{}try{v.source.disconnect();v.gain.disconnect();}catch{}}
  function clearNodes(){for(const v of live.values())dispose(v);for(const v of retiring)dispose(v);live.clear();retiring=[];if(timer!==null){clearTimer(timer);timer=null;}}
  function clearMedia(){if(media){media.pause();media=null;mediaMode=null;}}
  function pause(){position=transport();wanted=false;epoch++;playing=false;clearNodes();clearMedia();}
  function stop(){pause();position=0;mode='normal';fadeInUntil=0;}
  function setCrossfade(seconds){if(wanted||playing||position>0)return false;crossfade=cap(Number.isFinite(+seconds)?+seconds:FADE,1,8);if(buffers.length===3)p=plan(buffers.map(x=>x.duration),crossfade);return true;}
  function chooseBuffer(){return mode==='rage'?rageBuffer:fallbackBuffer;}
  function useMedia(){clearMedia();const token=epoch,name=mode==='rage'?'boss_berserk':'boss';let a;try{a=new env.Audio();}catch{return;}media=a;mediaMode=mode;a.loop=true;a.volume=level;const ogg=!!a.canPlayType?.('audio/ogg; codecs="vorbis"');a.src=oldPaths(name)[ogg?0:1];a.addEventListener?.('error',()=>{if(media!==a||epoch!==token||!wanted)return;if(ogg&&!a.src.endsWith('.mp3?v=413-1')){a.src=oldPaths(name)[1];void a.play().catch(()=>{if(media===a)playing=false;});}else{playing=false;error='音源を読み込めませんでした（無音で続行）';}});const offset=position;const seek=()=>{if(media===a&&epoch===token&&offset>0)try{a.currentTime=Number.isFinite(a.duration)?offset%a.duration:offset;}catch{}};seek();a.addEventListener?.('loadedmetadata',seek,{once:true});playing=true;void a.play().catch(()=>{if(media===a){playing=false;error='音声の再生には画面操作が必要です';}});}
  function unlock(){if(!makeContext()||ctx.state==='running')return Promise.resolve(!!ctx);if(unlockTask)return unlockTask;let task;try{task=Promise.resolve(ctx.resume());}catch{return Promise.resolve(false);}unlockTask=task.then(()=>ctx.state==='running',()=>false).finally(()=>{unlockTask=null;if(wanted&&ctx.state==='running')activate(epoch);});return unlockTask;}
  function connect(buffer){const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.connect(gain);gain.connect(master);return {source,gain};}
  function ramp(param,from,to,at,duration){param.setValueAtTime(from,at);param.linearRampToValueAtTime(to,at+duration);}
  function schedule(e,t){if(live.has(e.seq)||e.end<=t)return;const v=connect(buffers[e.index]),begin=Math.max(t,e.start),when=anchor+begin,off=begin-e.start,trim=corrections[e.index],g=v.gain.gain;v.e=e;v.trim=trim;
   // Schedule a partial equal-power curve even when resuming mid-crossfade.
   g.setValueAtTime(envelope(e,begin,p)*trim,when);
   for(const [a,b] of [[e.start,e.start+p.fade],[e.end-p.fade,e.end]]){const from=Math.max(begin,a);if(from>=b||a===e.start&&e.seq===0)continue;g.setValueAtTime(envelope(e,from,p)*trim,anchor+from);const steps=Math.ceil((b-from)/p.fade*64);for(let j=1;j<=steps;j++){const q=from+(b-from)*j/steps;g.linearRampToValueAtTime(envelope(e,q,p)*trim,anchor+q);}}
   v.source.start(when,off);v.source.stop(anchor+e.end);v.source.onended=()=>{if(live.get(e.seq)===v)live.delete(e.seq);try{v.source.disconnect();v.gain.disconnect();}catch{}};live.set(e.seq,v);
  }
  function pump(){if(!wanted||!playing||!ctx||ctx.state!=='running')return;const now=clock();retiring=retiring.filter(v=>{if(v.retireAt<=now){dispose(v);return false;}return true;});if(mode!=='normal'||!p)return;const t=transport();for(const [k,v] of live)if(v.e.end<=t){dispose(v);live.delete(k);}if(entry(p,next).end<=t)next=Math.max(0,(Math.floor(t/p.cycle)-1)*3);while(entry(p,next).start<=t+LOOK){const e=entry(p,next++);schedule(e,Math.max(t,0));}}
  function activate(token){if(token!==epoch||!wanted||!ready||playing)return;if(!ctx||mode==='normal'&&!p&&!fallbackBuffer||mode==='rage'&&!rageBuffer){useMedia();return;}if(ctx.state!=='running'){void unlock();return;}const at=clock()+.04;anchor=at-position;playing=true;if(mode==='normal'&&p){next=Math.max(0,(Math.floor(position/p.cycle)-1)*3);pump();}else{const buffer=chooseBuffer(),v=connect(buffer);v.source.loop=true;const duration=mode==='rage'&&fadeInUntil>position?fadeInUntil-position:.04,from=mode==='rage'&&fadeInUntil>position?cap(position/fadeInUntil,0,1):0;v.gain.gain.setValueAtTime(from,at);v.gain.gain.linearRampToValueAtTime(1,at+duration);v.source.start(at,position%buffer.duration);live.set('loop',v);}if(timer===null)timer=setTimer(pump);}
  function play(rage=false){const target=rage?'rage':'normal';if(mode!==target){if(rage){switchRage();return;}stop();}wanted=true;if(!ready){prepare();void unlock();return;}if(playing){if(ctx&&ctx.state!=='running'&&!media)void unlock();return;}activate(epoch);}
  function switchRage(){if(mode==='rage'){play(true);return;}const t=transport(),now=clock(),token=++epoch;wanted=true;position=0;mode='rage';fadeInUntil=SWITCH;
   if(media){clearMedia();}
   for(const [key,v] of live){if(v.e&&v.e.start>t){dispose(v);continue;}const g=v.gain.gain,from=v.e?envelope(v.e,t,p)*v.trim:1;try{g.cancelScheduledValues(now);ramp(g,from,0,now,SWITCH);v.source.stop(now+SWITCH);v.retireAt=now+SWITCH;retiring.push(v);}catch{dispose(v);}}
   live.clear();if(timer!==null){clearTimer(timer);timer=null;}playing=false;activate(token);
  }
  function gesture(){if(wanted){if(media){if(media.paused){const a=media,token=epoch;void a.play().then(()=>{if(media===a&&epoch===token&&wanted)playing=true;else a.pause();}).catch(()=>{});}}else if(ctx&&ctx.state!=='running'){void unlock();}else activate(epoch);}else if(ctx&&ctx.state!=='running')void unlock();}
  function beatAudio(){if(!playing||!wanted)return {paused:true,currentTime:position};if(media)return media;if(!ctx||ctx.state!=='running')return {paused:true,currentTime:position};const t=transport();if(mode==='normal'&&p){const active=[...live.values()].filter(v=>v.e&&v.e.start<=t&&t<v.e.end).sort((a,b)=>envelope(b.e,t,p)*b.trim-envelope(a.e,t,p)*a.trim);return {paused:!active.length,currentTime:active.length?t-active[0].e.start:0};}const b=chooseBuffer();return {paused:!b,currentTime:b?t%b.duration:0};}
  return {prepare,play,pause,stop,switchRage,gesture,setVolume,setCrossfade,status,beatAudio,pump,audioContext:()=>makeContext()?ctx:null,audioOutput:()=>mixOutput,unlock};
 }
 const api={create,plan,entry,envelope,corrections,HEADROOM};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanOverdriveMusic=api;
})(typeof globalThis!=='undefined'?globalThis:this);
