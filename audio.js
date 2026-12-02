'use strict';
// Phase 3.7: local static audio, no Firebase, no dependency on game timing.
(function(root){
 const BGM=['title','explore','battle','boss','boss_berserk'],SE=['step','turn','chest','rare_chest','attack','hurt','guard','heal','trap','ambush','puzzle_clear','puzzle_wrong','stairs','victory','defeat','special','menu'],KEY='nyan-dungeon-audio-v1';
 const defaults={bgm:35,se:55,bgmMute:false,seMute:false,mute:false};
 const volume=x=>Number.isFinite(Number(x))?Math.max(0,Math.min(100,Number(x))):0;
 function create(env){
  const doc=env.document,clock=()=>env.performance.now(),buffers=new Map(),positions=new Map(),active=new Map(),pendingSE=new Map(),recent=new Map();
  let settings={...defaults};try{const raw=JSON.parse(env.localStorage.getItem(KEY));if(raw&&typeof raw==='object'){for(const k of ['bgm','se'])if(typeof raw[k]==='number'&&Number.isFinite(raw[k]))settings[k]=volume(raw[k]);for(const k of ['bgmMute','seMute','mute'])if(typeof raw[k]==='boolean')settings[k]=raw[k];}}catch{}
  let ctx=null,musicGain=null,seGain=null,desired='title',current=null,version=0,ready=false,resumeTask=null,hidden=!!doc.hidden;
  const probe=doc.createElement('audio'),formats=probe.canPlayType('audio/ogg; codecs="vorbis"')?['ogg','mp3']:['mp3','ogg'];
  const level=k=>settings.mute||settings[k+'Mute']?0:settings[k]/100;
  function gains(){if(!ctx)return;for(const [node,k] of [[musicGain,'bgm'],[seGain,'se']]){node.gain.cancelScheduledValues(ctx.currentTime);node.gain.setTargetAtTime(level(k),ctx.currentTime,.025);}}
  function set(patch){for(const k of ['bgm','se'])if(typeof patch[k]==='number'&&Number.isFinite(patch[k]))settings[k]=volume(patch[k]);for(const k of ['bgmMute','seMute','mute'])if(typeof patch[k]==='boolean')settings[k]=patch[k];try{env.localStorage.setItem(KEY,JSON.stringify(settings));}catch{}gains();return {...settings};}
  function load(name){if(!ctx||!BGM.includes(name)&&!SE.includes(name))return Promise.resolve(null);if(buffers.has(name))return buffers.get(name);
   const promise=(async()=>{for(const ext of formats){try{const r=await env.fetch('assets/audio/'+name+'.'+ext);if(!r.ok)continue;const data=await r.arrayBuffer();return await ctx.decodeAudioData(data);}catch{}}return null;})();
   buffers.set(name,promise);return promise;
  }
  function stopMusic(fade=.14){const c=current;if(!c)return;current=null;positions.set(c.name,(c.offset+Math.max(0,ctx.currentTime-c.started))%c.buffer.duration);const now=ctx.currentTime;try{c.gain.gain.cancelScheduledValues(now);c.gain.gain.setValueAtTime(c.gain.gain.value,now);c.gain.gain.linearRampToValueAtTime(0,now+fade);c.source.stop(now+fade);}catch{}return now+fade;}
  function stopEffects(){pendingSE.clear();for(const s of active.values())try{s.stop();}catch{}active.clear();}
  async function sync(){const token=++version,name=desired;if(!ready||hidden||!ctx||ctx.state!=='running')return;if(current?.name===name)return;
   if(!name){stopMusic();return;}const buffer=await load(name);if(token!==version||desired!==name||hidden||!ready||ctx.state!=='running'||!buffer)return;
   const when=stopMusic()??ctx.currentTime,source=ctx.createBufferSource(),gain=ctx.createGain(),offset=(positions.get(name)||0)%buffer.duration;
   source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(musicGain);gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(1,when+.14);source.start(when,offset);current={name,source,gain,buffer,offset,started:when};source.onended=()=>{try{source.disconnect();gain.disconnect();}catch{}};
  }
  function bgm(name,{restart=false}={}){if(name!==null&&!BGM.includes(name))return;if(desired===name&&!restart)return;desired=name;if(restart){positions.delete(name);if(current?.name===name){stopMusic(0);positions.delete(name);}}void sync().catch(()=>{});}
  async function unlock(){if(hidden)return false;if(resumeTask)return resumeTask;resumeTask=(async()=>{try{if(!ctx){const C=env.AudioContext||env.webkitAudioContext;if(!C)return false;ctx=new C();musicGain=ctx.createGain();seGain=ctx.createGain();musicGain.connect(ctx.destination);seGain.connect(ctx.destination);gains();}
   if(ctx.state!=='running')await ctx.resume();ready=ctx.state==='running';if(ready){void sync().catch(()=>{});for(const name of ['title','explore','battle',...SE.filter(x=>x!=='special')])void load(name);}return ready;}catch{return false;}})();try{return await resumeTask;}finally{resumeTask=null;}}
  async function se(name,{quiet=false}={}){if(!ready||hidden||!ctx||ctx.state!=='running'||!SE.includes(name)||!level('se'))return false;const now=clock(),min=name==='step'?110:90;if(now-(recent.get(name)??-Infinity)<min)return false;recent.set(name,now);const token={};pendingSE.set(name,token);const buffer=await load(name);if(pendingSE.get(name)!==token)return false;pendingSE.delete(name);
   if(!buffer||hidden||!ready||ctx.state!=='running'||clock()-now>400||!level('se'))return false;try{const previous=active.get(name);if(previous)try{previous.stop();}catch{}const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=quiet?.40:1;source.connect(gain);gain.connect(seGain);active.set(name,source);source.onended=()=>{if(active.get(name)===source)active.delete(name);try{source.disconnect();gain.disconnect();}catch{}};source.start();return true;}catch{return false;}}
  function end(){bgm(null);stopEffects();positions.clear();recent.clear();}
  function visibility(){hidden=!!doc.hidden;if(hidden){version++;stopEffects();if(ctx)void ctx.suspend().catch(()=>{});}else void unlock();}
  doc.addEventListener('visibilitychange',visibility);
  for(const event of ['pointerdown','touchend','keydown','click'])doc.addEventListener(event,()=>{if(!ready||ctx?.state!=='running')void unlock();},{capture:true,passive:true});
  env.addEventListener('pagehide',()=>{hidden=true;version++;stopEffects();if(ctx)void ctx.suspend().catch(()=>{});});
  env.addEventListener('pageshow',visibility);
  return {bgm,se,unlock,end,set,get settings(){return {...settings};},get state(){return {ready,desired,playing:current?.name||null,formatOrder:formats.slice(),cached:[...buffers.keys()],hidden};}};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={create,BGM,SE,KEY};return;}
 const A=create(root);root.NyanAudio=A;
 const $=id=>doc().getElementById(id),doc=()=>root.document;
 function update(){const s=A.settings;for(const k of ['bgm','se']){$('p37-'+k).value=s[k];$('p37-'+k+'Value').textContent=s[k]+'%';$('p37-'+k+'Mute').checked=s[k+'Mute'];}$('p37-mute').checked=s.mute;}
 function open(){update();const d=$('p37Audio');if(!d.open)d.showModal();}
 root.NyanAudioUI={open};$('p37TitleAudio').onclick=()=>{void A.unlock();void A.se('menu');open();};$('p37CloseAudio').onclick=()=>{$('p37Audio').close();void A.se('menu');};
 for(const k of ['bgm','se']){$('p37-'+k).oninput=e=>{A.set({[k]:+e.target.value});update();};$('p37-'+k+'Mute').onchange=e=>{A.set({[k+'Mute']:e.target.checked});update();};}
 $('p37-mute').onchange=e=>{A.set({mute:e.target.checked});update();};$('p37-test').onclick=()=>{void A.unlock().then(()=>A.se('menu'));};update();
})(typeof globalThis!=='undefined'?globalThis:this);
