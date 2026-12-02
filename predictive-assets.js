'use strict';
(function predictive(root){
 const base='assets/phase41/',kinds=['attack','guard','special','item','heal'],pads=['attack','guard','special','heal'],hero=['idle','attack','guard','hurt','heal','special','victory','defeat'],fx=['slash','impact','paw','guard','hurt','heal','fire','ice','lightning','holy','dark','boss_paw','circle','berserk','defeat'];
 const art=(d,n)=>base+d+'/'+n+'.webp?v=41-refine2';
 const manifest=BC=>({core:m=>[BC.art(m,'idle'),art('hero','idle'),...kinds.map(k=>art('ui','note_'+k)),...pads.map(k=>art('ui','pad_'+k))],full:m=>[...BC.poses(m).map(p=>BC.art(m,p)),base+'arena.webp',base+'arena_portrait.webp?v=41-refine2',...['paw','impact','guard','heal','berserk','boss_paw','circle'].map(n=>art('vfx',n)),...hero.map(n=>art('hero',n)),...fx.map(n=>art('vfx',n))],puzzle:['light_source','light_receiver','mirror_slash','mirror_backslash','light_rock','gear_start','gear_goal','gear_piece','gear_axle'].map(n=>'assets/phase36/puzzles/'+n+'.png'),merchant:['assets/phase43/merchant.png',...['herb','hp_small','hp_large','full_heal'].map(n=>'assets/phase3/'+n+'.png')],chest:['assets/phase3/chest_normal_closed.png','assets/phase3/chest_rare_closed.png','assets/phase3/chest_legend_closed.png'],stairs:['floor_plain','wall_plain','arch_large','door_wood'].map(n=>'assets/runtime/'+n+'.png')});
 const key=(x,z)=>x+','+z;
 function nextBoss(mode,level,total,table,cleared){for(let n=level;n<=total;n++){const m=table[mode]?.[n];if(m&&!cleared[n]?.cleared)return {floor:n,key:m.key};if(n===total&&!cleared[n]?.cleared)return {floor:n,key:mode};}return null;}
 function distances(s,radius){const map=new Map([[key(s.x,s.z),0]]),q=[{x:s.x,z:s.z}],known=new Set(s.known),blocked=new Set(s.blocked);for(let i=0;i<q.length;i++){const p=q[i],d=map.get(key(p.x,p.z));if(d>=radius)continue;for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){const x=p.x+dx,z=p.z+dz,k=key(x,z);if(map.has(k)||!known.has(k)||blocked.has(k)||s.grid[z]?.[x]!=='.')continue;map.set(k,d+1);q.push({x,z});}}return map;}
 function plan(s,m,metrics={}){if(!s||s.paused||s.hidden||s.offline)return [];const slow=metrics.slow||metrics.frameMs>28||metrics.fetchMs>1800||metrics.queueMs>600||metrics.failureRate>.3;const radius=slow?3:8,cap=slow?12:32,dist=distances(s,radius),items=new Map();let order=0;
 const add=(paths,priority,reason,boost=0)=>{for(const path of paths){const score=priority*100+boost-order++*.001,prev=items.get(path);if(!prev||score>prev.score)items.set(path,{path,priority,reason,score});}};
 if(s.boss&&s.boss.floor-s.level<=1){const here=s.boss.floor===s.level;add(m.core(s.boss.key),here?2:1,'boss-core',30);if(here)add(m.full(s.boss.key),2,'boss-stage',10);}
 const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][s.dir]||[0,0];for(const ev of s.events){const d=dist.get(key(ev.x,ev.z));if(d===undefined||d>radius)continue;const a=m[ev.kind];if(a)add(a,d<=3?2:1,ev.kind,15-d+((ev.x-s.x)*dx+(ev.z-s.z)*dz>0?3:0));}
 return [...items.values()].filter(v=>!metrics.cached?.has(v.path)&&!metrics.cooling?.has(v.path)).sort((a,b)=>b.score-a.score).slice(0,cap);}
 function create({assets,read,manifest:mf,enabled=true,clock=()=>Date.now(),schedule=setTimeout,unschedule=clearTimeout}){
 let on=enabled,generation=0,timer=null,active=null,latest=null,lastFrame=0,frameMs=16,stopped=false;const log=[],history=[],attempted=new Map();let candidates=[];
 const ring=(a,v,n=128)=>{a.push(v);if(a.length>n)a.shift();};
 function stop(){generation++;if(timer!==null)unschedule(timer);timer=null;if(active)assets.cancelPrediction(active.path);candidates=[];}
 function tick(){timer=null;if(!on||stopped)return;const s=read();if(!s||s.paused||s.hidden||s.offline){stop();return;}latest=s;const st=assets.stats(),p=st.prediction||{},all=plan(s,mf,{frameMs,fetchMs:p.fetchMs,queueMs:p.queueMs,failureRate:p.failed/Math.max(1,p.failed+p.predicted),slow:s.slow});
 candidates=all.map(v=>({...v,...assets.predictionState(v.path)}));if(active)return;const candidate=candidates.find(v=>!v.cached&&!v.inflight&&!v.cooldown&&(attempted.get(v.path)||0)<=clock());if(!candidate)return;
 const g=generation;active={path:candidate.path,g};attempted.set(candidate.path,clock()+30000);while(attempted.size>256)attempted.delete(attempted.keys().next().value);
 void assets.predict(candidate.path,candidate.score).then(result=>{if(g===generation)ring(history,{path:candidate.path,result:result?'failed-or-skipped':'ready',at:clock()});},()=>{}).finally(()=>{active=null;if(on&&!stopped)queue(350);});}
 function queue(ms=350){if(timer===null&&on&&!stopped)timer=schedule(tick,ms);}
 function event(type){const s=read();if(!s)return;ring(log,{type,at:clock(),level:s.level,x:s.x,z:s.z,dir:s.dir,boss:s.boss?.key||null,screen:s.paused?'battle-or-transition':'explore'});if(latest&&(s.level!==latest.level||s.dir!==latest.dir)||['boss-enter','checkpoint','floor','death','title','hidden','offline','battle'].includes(type))stop();latest=s;if(!s.paused&&!s.hidden&&!s.offline)queue();}
 function frame(t){if(lastFrame&&t-lastFrame<250)frameMs=frameMs*.94+(t-lastFrame)*.06;lastFrame=t;}
 return {event,frame,setEnabled(v){on=!!v;if(!on)stop();else queue(0);return on;},dispose(){stopped=true;stop();},inspect:()=>({enabled:on,generation,frameMs,active:active?.path||null,candidates:candidates.map(x=>({...x})),log:log.slice(),history:history.slice(),loader:assets.stats()})};
 }
 const api={manifest,nextBoss,distances,plan,create,kinds,pads,hero,fx,art};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanPredictive=api;
})(typeof globalThis!=='undefined'?globalThis:this);
