'use strict';
(function(root){
 const BASIC=['idle','windup','slam','magic','hurt','berserk','defeat'];
 const BOSSES={
 easy:{id:'slime_king',name:'ぷるぷる大王',line:'ぷるぷる！ ここは通さないぷる！',bars:3,barHP:100,enemy:12,rain:2,speed:2400,density:.5,conflict:.05,guard:0,dodge:0,limit:Infinity},
 normal:{id:'golem',name:'古代の守護ゴーレム',line:'遺跡を守る者。力を示せ。',bars:4,barHP:120,enemy:16,rain:2.3,speed:2182,density:.625,conflict:.25,guard:0,dodge:0,limit:Infinity},
 hard:{id:'crystal_dragon',name:'星晶竜',line:'星晶の輝きを越えてみよ。',bars:5,barHP:150,enemy:21,rain:2.6,speed:1920,density:.75,conflict:.50,guard:.10,dodge:.15,limit:3},
 demon:{id:'demon_king',name:'深淵のにゃん魔王',line:'ここまで来たか、冒険にゃんこ！',bars:7,barHP:180,enemy:28,rain:3,speed:1600,density:1,conflict:.75,guard:.20,dodge:.20,limit:3}};
 const MID_BOSSES={
 hard_slime:{...BOSSES.easy,base:'easy',name:'ぷるぷる大王・強化版',bars:4,barHP:105,enemy:15,rain:2.15,speed:2250,density:.58,conflict:.16,guard:.05,dodge:.08,limit:3},
 hard_golem:{...BOSSES.normal,base:'normal',name:'古代の守護ゴーレム・強化版',bars:4,barHP:145,enemy:18,rain:2.45,speed:2050,density:.69,conflict:.37,guard:.08,dodge:.12,limit:3},
 demon_slime:{...BOSSES.easy,base:'easy',name:'ぷるぷる大王・魔王級',bars:5,barHP:122,enemy:20,rain:2.5,speed:1990,density:.72,conflict:.43,guard:.10,dodge:.14,limit:3},
 demon_golem:{...BOSSES.normal,base:'normal',name:'古代の守護ゴーレム・魔王級',bars:5,barHP:150,enemy:22,rain:2.7,speed:1840,density:.81,conflict:.55,guard:.14,dodge:.16,limit:3},
 demon_dragon:{...BOSSES.hard,base:'hard',name:'星晶竜・魔王級',bars:6,barHP:150,enemy:25,rain:2.85,speed:1730,density:.90,conflict:.65,guard:.17,dodge:.18,limit:3}};
 const get=m=>BOSSES[m]||MID_BOSSES[m]||BOSSES.easy;
 const poses=m=>get(m).guard?[...BASIC,'guard','dodge']:BASIC.slice();
 const art=(m,p)=>{const b=get(m),base=b.base||m;if((base==='easy'||base==='normal')&&!BASIC.includes(p))p=p==='guard'?'windup':'idle';return base==='demon'&&BASIC.includes(p)?'assets/phase41/boss/'+p+'.webp?v=41-refine2':'assets/phase42/'+b.id+'/'+p+'.webp?v=42-1';};
 const options=m=>{const b=get(m);return {mode:m,bossMax:b.bars*b.barHP,speed:b.speed,density:b.density,conflict:b.conflict,berserkThreshold:1,rain:b.rain,rainSpeed:1.25,rainConflict:.35,perfect:80,good:150};};
 const api={BOSSES,MID_BOSSES,get,poses,art,options};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossConfig=api;
})(typeof globalThis!=='undefined'?globalThis:this);
