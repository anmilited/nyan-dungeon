'use strict';
const api=require('../boss-assets.js');
(async function resilience(api){
 let checks=0;const check=(ok,m)=>{if(!ok)throw Error(m);checks++;};const counts={},attemptURLs=[],waits=[];let active=0,peak=0;
 class FakeImage{set src(v){const k=v.split(/[?&]asset_retry=/)[0];counts[k]=(counts[k]||0)+1;attemptURLs.push(v);active++;peak=Math.max(peak,active);Promise.resolve().then(()=>{active--;if(k==='wall'||k==='paw?v=1'&&counts[k]===1){this.onerror?.();return;}this.naturalWidth=128;this.naturalHeight=128;this.onload?.();});}}
 const timers=new Map();let seq=0;const timer=(f,ms)=>{let n=++seq;timers.set(n,f);if(ms<4500){waits.push(ms);Promise.resolve().then(()=>{if(timers.delete(n))f();});}return n;};
 const l=api.create({ImageClass:FakeImage,normalize:p=>p,jitter:()=>0,setTimer:timer,clearTimer:n=>timers.delete(n),clock:()=>100,maxBytes:2*128*128*4});
 check(await l.load('paw?v=1')===null,'transient paw');check(counts['paw?v=1']===2&&l.resolve('paw?v=1').includes('v=1&asset_retry='),'cache bust preserves version');check(l.image('paw?v=1') instanceof FakeImage,'image retained');
 check(await l.load('wall')==='wall'&&counts.wall===4,'permanent wall bounded');check([500,1000,2000].every(ms=>waits.includes(ms)),'backoff');
 await l.group(Array.from({length:12},(_,i)=>'asset'+i));check(peak<=6&&l.stats().images.peak<=6,'image concurrency');check(l.stats().count<=2,'LRU cap');
 const [a,b]=await Promise.all([l.load('shared'),l.load('shared')]);check(a===null&&b===null&&counts.shared===1,'dedupe');
 check(l.graphic('盾','guard').startsWith('data:image/svg+xml'),'procedural fallback');
 let calls=0,decodes=0;const ctx={decodeAudioData:async()=>{decodes++;if(decodes===1)throw Error('decode');return {duration:1};}},env={fetch:async()=>{calls++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};}};
 const audio=await l.audio(ctx,'se',env);check(audio.duration===1&&calls===2,'audio decode retry');check(await l.audio(ctx,'se',env)===audio&&calls===2,'context cache');const ctx2={decodeAudioData:async()=>({duration:2})};check((await l.audio(ctx2,'se',env)).duration===2&&calls===3,'context separation');check(l.stats().audio.peak<=2,'audio concurrency');return {checks,peak,requests:attemptURLs.length};
})(api).then(console.log,e=>{console.error(e);process.exitCode=1;});
