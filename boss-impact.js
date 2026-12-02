'use strict';
(function(root){
 const groups=['camera','all','lane','boss','hero'],cap=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
 const defaults=()=>({rage:1.5,delay:55,mode:'full',quality:'full',groups:Object.fromEntries(groups.map(k=>[k,{amp:1,decay:1,hz:1,shape:1}]))});
 // x/y are fractions of the short side (lanes/camera), or actor width/height.
 // sx/sy are deviations from unit scale; rotations are degrees.
 const P={
 tap:[0,.008,.045,-.035,0,160,8],
 good:[0,-.013,.055,-.045,0,230,9],
 perfect:[0,-.023,.09,-.075,0,310,10],
 guard:[.022,.004,.065,-.05,0,280,15],
 miss:[.027,.006,-.045,.035,0,330,12],
 heal:[0,-.011,.06,.045,0,380,5],
 special:[0,-.038,.10,-.09,0,480,9],
 bossGood:[.035,-.012,.05,-.05,1.8,300,15],
 bossPerfect:[.065,-.026,.105,-.085,3,430,17],
 bossSpecial:[.11,-.05,.13,-.11,5,650,14],
 bossSlam:[.018,.025,.075,.08,1.2,330,10],
 bossGuard:[.035,-.02,.06,-.05,2,350,14],
 bossRage:[.075,-.025,.12,.16,3.5,610,16],
 bossWin:[.105,-.02,.12,-.10,5,620,15],
 heroAttack:[.025,-.055,.07,.09,1.5,270,9],
 heroGuard:[.035,.012,.085,-.10,2.1,300,13],
 heroHurt:[.07,.023,.10,-.085,4,390,15],
 heroHeal:[0,-.022,.07,.065,0,390,5],
 heroSpecial:[.04,-.07,.12,.10,3,490,10],
 heroLose:[.08,.02,.09,-.1,4,500,12]};
 const zero=()=>({x:0,y:0,sx:0,sy:0,r:0});
 function create(){
  let cfg=defaults(),time=0,last=null,serial=0;
  const channels={camera:[],all:[],boss:[],hero:[],lanes:Array.from({length:4},()=>[])};
  const grp=k=>typeof k==='number'?'lane':k,queue=k=>typeof k==='number'?channels.lanes[k]:channels[k];
  function settings(opt={}){const d=defaults();d.mode=['off','reduced','full'].includes(opt.mode)?opt.mode:'full';d.quality=opt.quality==='low'?'low':'full';d.rage=cap(Number.isFinite(+opt.rage)?+opt.rage:1.5,1,1.6);d.delay=cap(Number.isFinite(+opt.delay)?+opt.delay:55,40,70);for(const k of groups)for(const [p,min,max] of [['amp',0,2],['decay',.5,1.6],['hz',.5,1.5],['shape',0,1.5]]){const v=opt.groups?.[k]?.[p];d.groups[k][p]=cap(Number.isFinite(+v)?+v:1,min,max);}cfg=d;if(d.mode==='off')clear();return cfg;}
  function advance(t,enabled=true){if(last!==null&&t<last)return time;if(last!==null&&enabled)time+=t-last;last=t;return time;}
  function add(k,profile,rage=false,factor=1,delay=0){const a=queue(k),g=cfg.groups[grp(k)],scale=cfg.mode==='off'?0:cfg.mode==='reduced'?.28:1;if(!a||!g||!scale||!g.amp)return;
   const [x,y,sx,sy,r,ms,hz]=Array.isArray(profile)?profile:P[profile];const m=g.amp*factor*(rage?cfg.rage:1)*scale*(cfg.quality==='low'?.8:1),shape=g.shape;const start=time+delay,duration=ms*g.decay;
   for(let i=a.length-1;i>=0;i--)if(a[i].start+a[i].duration<=time)a.splice(i,1);if(a.length>=16)a.shift();
   a.push({start,duration,hz:hz*g.hz,x:x*m,y:y*m,sx:sx*m*shape,sy:sy*m*shape,r:r*m*shape,phase:(serial++%2)*Math.PI});
  }
  function tap(lane,rage){add(lane,'tap',rage);}
  function judge(lane,kind,grade,rage){if(!Number.isInteger(lane)||lane<0||lane>3)return;if(grade==='miss'){add(lane,'miss',rage);return;}if(!['perfect','good'].includes(grade))return;
   if(kind==='special'){add('all','special',rage);add(lane,'perfect',rage,.45);return;}
   const name=kind==='guard'?'guard':kind==='heal'||kind==='item'?'heal':grade==='perfect'?'perfect':'good';add(lane,name,rage,grade==='good'&&kind!=='attack'?.7:1);
   if(grade==='perfect'&&(kind==='attack'||kind==='guard'))for(const j of [lane-1,lane+1])if(j>=0&&j<4)add(j,name,rage,.35,cfg.delay);
  }
  function sample(k){const a=queue(k),out=zero();if(!a||cfg.mode==='off')return out;
   for(let i=a.length-1;i>=0;i--){const v=a[i],dt=time-v.start;if(dt<0)continue;if(dt>=v.duration){a.splice(i,1);continue;}const q=dt/v.duration,env=(1-q)**1.65,osc=Math.cos(TAU*v.hz*dt/1000),swing=Math.cos(TAU*v.hz*dt/1000+v.phase),elastic=Math.cos(TAU*v.hz*.55*dt/1000);
    out.x+=v.x*swing*env;out.y+=v.y*osc*env;out.sx+=v.sx*elastic*env;out.sy+=v.sy*elastic*env;out.r+=v.r*swing*env;
   }
   const actor=k==='boss'||k==='hero',camera=k==='camera';out.x=cap(out.x,actor?-.145:camera?-.10:-.038,actor?.145:camera?.10:.038);out.y=cap(out.y,actor?-.075:camera?-.10:-.042,actor?.075:camera?.10:.042);out.sx=cap(out.sx,actor?-.20:-.10,actor?.23:.14);out.sy=cap(out.sy,actor?-.18:-.11,actor?.20:.14);out.r=cap(out.r,-7,7);return out;
  }
  function clear(){for(const k of ['camera','all','boss','hero',0,1,2,3])queue(k).length=0;}
  function count(){return Object.fromEntries(['camera','all','boss','hero',0,1,2,3].map(k=>[k,queue(k).filter(v=>v.start+v.duration>time).length]));}
  return {settings,advance,add,tap,judge,sample,clear,count,config:()=>cfg,time:()=>time};
 }
 // All lane art uses the same affine map. The logical highway and pads never move.
 function matrix(local,all,track,battle,lane){
  const S=Math.min(battle.width,battle.height),pivotX=track.x+track.width*(lane+.5)/4,pivotY=track.y+track.height;
  const sx=cap(1+local.sx+all.sx,.88,1.14),sy=cap(1+local.sy+all.sy,.87,1.14);
  let dx=cap((local.x+all.x)*S,-.045*S,.045*S),dy=cap((local.y+all.y)*S,-.048*S,.048*S);
  const lo=track.x+track.width*lane/4,hi=lo+track.width/4;
  dx=cap(dx,-(pivotX+(lo-pivotX)*sx)+2,battle.width-2-(pivotX+(hi-pivotX)*sx));
  return {a:sx,d:sy,e:pivotX*(1-sx)+dx,f:pivotY*(1-sy)+dy,dx,dy};
 }
 const map=(m,p)=>({x:m.a*p.x+m.e,y:m.d*p.y+m.f});
 const api={create,matrix,map,defaults,profiles:P};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossImpact=api;
})(typeof globalThis!=='undefined'?globalThis:this);
