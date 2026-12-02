'use strict';
const api=require('../boss-assets.js');
(async function tests(api){
 let checks=0;const check=(v,m)=>{if(!v)throw Error(m);checks++;};
 const requests=[],counts={};class FakeImage{set src(v){requests.push(v);const path=v.split(/[?&]asset_retry=/)[0],n=counts[path]=(counts[path]||0)+1;Promise.resolve().then(()=>{if(path==='hang')return;if(path==='missing'||(path==='transient?v=1'&&n===1)){this.onerror?.();return;}this.naturalWidth=512;this.onload?.();});}}
 const pending=new Map();let n=0;const l=api.create({ImageClass:FakeImage,timeout:5,attempts:3,delays:[0,0],jitter:()=>0,setTimer:f=>{const k=++n;pending.set(k,f);Promise.resolve().then(()=>Promise.resolve().then(()=>{if(pending.has(k)){pending.delete(k);f();}}));return k;},clearTimer:k=>pending.delete(k),clock:()=>100});
 check(await l.load('ok')===null,'normal');check(l.resolve('ok')==='ok','same original');check(await l.load('transient?v=1')===null,'retry succeeds');check(l.resolve('transient?v=1').includes('&asset_retry='),'retry cache bust');check(counts['transient?v=1']===2,'retry count');
 check(await l.load('missing')==='missing','permanent failure returns path');check(counts.missing===3&&l.failed.has('missing'),'bounded attempts');check(l.available(['missing','ok'])?.path==='ok','fallback existing image');check(l.available(['missing'])===null,'no asset fallback branch');
 check(await l.load('hang')==='hang'&&counts.hang===3,'timeout bounded');
 const g=await l.group(['ok','missing','missing']);check(g.length===1&&g[0]==='missing','group result dedup');check(counts.ok===1,'cached success');check(counts.missing===6,'manual retry');
 l.invalidate('ok');check(l.available(['ok'])===null,'runtime invalidation');check(await l.load('ok')===null&&!l.failed.has('ok'),'runtime recovery');
 const [x,y]=await Promise.all([l.load('same'),l.load('same')]);check(x===null&&y===null&&counts.same===1,'concurrent dedup');
 return {checks,requests:requests.length};
})(api).then(console.log,e=>{console.error(e);process.exitCode=1;});
