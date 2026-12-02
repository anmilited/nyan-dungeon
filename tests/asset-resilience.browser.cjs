'use strict';
// Run with: npx playwright install chromium; node tests/asset-resilience.browser.cjs
// Requires playwright available to Node; serves the current checkout, not production.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(file,(err,b)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});let paw=0;
 await page.route('**/assets/**',route=>{const u=new URL(route.request().url());if(u.pathname.endsWith('/paw.webp')&&++paw===1)return route.abort();return route.continue();});
 await page.goto(url+'/boss-debug.html');await page.waitForFunction(()=>window.nyanBossDebug?.state()?.phase==='ready');
 await page.waitForFunction(()=>window.NyanAssets.stats().states.some(v=>v.url.includes('/paw.webp')&&v.status==='ready'),{},{timeout:60000});assert(paw>=2);
 console.log('PASS transient paw failure and retry');
 await page.close();
 for(const viewport of [{width:1280,height:720},{width:390,height:844},{width:844,height:390}]){
  const p=await browser.newPage({viewport});await p.route('**/assets/**',r=>r.abort());
  await p.goto(url+'/boss-debug.html');await p.waitForFunction(()=>window.nyanBossDebug?.state()?.phase==='ready');
  const ready=await p.locator('#start').isEnabled();assert(ready);
  for(const mode of ['easy','normal','hard','demon','hard_slime','hard_golem','demon_slime','demon_golem','demon_dragon']){
   await p.evaluate(m=>{const sel=document.getElementById('mode');if(![...sel.options].some(o=>o.value===m))sel.add(new Option(m,m));sel.value=m;sel.dispatchEvent(new Event('change'));},mode);
   await p.waitForFunction(()=>document.querySelector('#boss').getAttribute('src')?.startsWith('data:image/svg+xml'));
   assert(await p.locator('#start').isEnabled());
  }
  await p.locator('#start').click();await p.waitForFunction(()=>window.nyanBossDebug?.state()?.phase==='running');
  await p.waitForFunction(()=>[...document.querySelectorAll('.note')].some(el=>el.src.startsWith('data:image/svg+xml')&&el.complete&&el.naturalWidth>0),{},{timeout:15000});
  assert(await p.locator('#pads button').count()===4);
  console.log('PASS image/audio blocked, nine boss configurations, fallback notes and battle start',viewport);
  await p.close();
 }
 const p=await browser.newPage({viewport:{width:390,height:844}});await p.route('**/assets/**',r=>r.abort());await p.goto(url+'/index.html');await p.locator('#startAdventure').click();await p.waitForFunction(()=>!!window.nyanDebug&&document.getElementById('loading').hidden,{},{timeout:65000});
 const before=await p.evaluate(()=>window.nyanDebug.getState());assert(before.assetMissing.length>0);assert(before.hp>0&&!before.dead);
 await p.keyboard.press('d');await p.waitForTimeout(450);const after=await p.evaluate(()=>window.nyanDebug.getState());assert.notEqual(after.dir,before.dir);assert.equal(after.hp,before.hp);assert.equal(after.level,before.level);
 console.log('PASS exploration without images, rotation and state preservation');await p.close();
 // Test integrated start, not only the standalone debug mode.
 const battlePage=await browser.newPage({viewport:{width:1280,height:720}});
 await battlePage.goto(url+'/index.html');
 for(const mode of ['easy','normal','hard','demon','hard_slime','hard_golem','demon_slime','demon_golem','demon_dragon']){
  await battlePage.evaluate(m=>{document.querySelector('#qaBoss')?.remove();window.qaStarts=0;window.qaReady=false;const player=window.NyanItems.newPlayer();window.NyanBossHost={claim:()=>({mode:m,player,seed:123,runId:'qa',bossDeaths:0}),ready:()=>{window.qaReady=true;return true;},started:()=>{window.qaStarts++;return window.qaStarts===1;},finish:()=>true,leave:()=>true};const f=document.createElement('iframe');f.id='qaBoss';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:999999';f.src='boss-debug.html?integrated=qa';document.body.append(f);},mode);
  await battlePage.waitForFunction(()=>window.qaReady);
  const frame=battlePage.frameLocator('#qaBoss');
  await frame.locator('#speed').evaluate(el=>{el.step='50';el.value='2182';});
  assert.equal(await frame.locator('#form').evaluate(el=>el.checkValidity()),false);
  await frame.locator('#start').click();await battlePage.waitForFunction(()=>window.qaStarts===1);
  await frame.locator('#config').waitFor({state:'hidden'});await frame.locator('#pads button:not([disabled])').first().waitFor({state:'visible',timeout:15000});
  console.log('PASS integrated start despite hidden stepMismatch',mode);
 }
 await battlePage.close();
 const comparison=[];for(const viewport of [{width:1280,height:720},{width:390,height:844},{width:844,height:390}])for(const prediction of ['off','on']){const q=await browser.newPage({viewport});await q.addInitScript(()=>{let seed=123456;Object.defineProperty(crypto,'getRandomValues',{value:a=>{for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed;}return a;}});});await q.route('**/assets/**',async route=>{await new Promise(r=>setTimeout(r,80));return route.continue();});await q.goto(url+'/index.html?prediction='+prediction);await q.locator('#startAdventure').click();await q.waitForFunction(()=>!!window.nyanDebug&&document.getElementById('loading').hidden,{},{timeout:65000});for(const key of ['d','a','d','a']){await q.keyboard.press(key);await q.waitForTimeout(420);}const data=await q.evaluate(()=>({game:window.nyanDebug.getState(),grid:window.nyanDebug.grid,pred:window.nyanDebug.assetPrediction(),transfer:performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)}));comparison.push({viewport,prediction,...data});await q.close();}for(let i=0;i<comparison.length;i+=2){const a=comparison[i],b=comparison[i+1];for(const k of ['x','z','dir','level','hp','bossDeaths','checkpoint','visited','roamSteps'])assert.equal(a.game[k],b.game[k],k);assert.deepEqual(a.grid,b.grid);assert.equal(a.pred.enabled,false);assert.equal(b.pred.enabled,true);}console.log('PREDICTION ON/OFF',JSON.stringify(comparison));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
