'use strict';
(function(root){
 const BASIC=['idle','windup','slam','magic','hurt','berserk','defeat'];
 const BOSSES={
 easy:{id:'slime_king',name:'ぷるぷる大王',line:'ぷるぷる！ ここは通さないぷる！',bars:3,barHP:100,enemy:12,rain:2,speed:2400,density:.5,conflict:.05,guard:0,dodge:0,limit:Infinity},
 normal:{id:'golem',name:'古代の守護ゴーレム',line:'遺跡を守る者。力を示せ。',bars:4,barHP:120,enemy:16,rain:2.3,speed:2182,density:.625,conflict:.25,guard:0,dodge:0,limit:Infinity},
 hard:{id:'crystal_dragon',name:'星晶竜',line:'星晶の輝きを越えてみよ。',bars:5,barHP:150,enemy:21,rain:2.6,speed:1920,density:.75,conflict:.50,guard:.10,dodge:.15,limit:3},
 demon:{id:'demon_king',name:'深淵のにゃん魔王',line:'ここまで来たか、冒険にゃんこ！',bars:7,barHP:180,enemy:28,rain:3,speed:1600,density:1,conflict:.75,guard:.20,dodge:.20,limit:3}};
 const get=m=>BOSSES[m]||BOSSES.easy;
 const poses=m=>get(m).guard?[...BASIC,'guard','dodge']:BASIC.slice();
 const art=(m,p)=>m==='demon'&&BASIC.includes(p)?'assets/phase41/boss/'+p+'.webp?v=41-refine2':'assets/phase42/'+get(m).id+'/'+p+'.webp?v=42-1';
 const options=m=>{const b=get(m);return {mode:m,bossMax:b.bars*b.barHP,speed:b.speed,density:b.density,conflict:b.conflict,berserkThreshold:.5,rain:b.rain,rainSpeed:1.25,rainConflict:.35,perfect:80,good:150};};
 const api={BOSSES,get,poses,art,options};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossConfig=api;
})(typeof globalThis!=='undefined'?globalThis:this);
