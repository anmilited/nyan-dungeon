'use strict';
(function(){
 const P=window.NyanProgress,$=id=>document.getElementById(id),debug=['phase35','phase36'].includes(new URLSearchParams(location.search).get('debug'));
 let storage;try{storage=localStorage;}catch{storage={getItem:()=>null,setItem(){throw Error('storage blocked');}};}
 const st=P.store(storage,debug);window.nyanProgressStore=st;window.nyanProgressDebugMode=debug;
 const paw=()=>document.querySelector('.title-paw').outerHTML;
 function refresh(){for(const input of document.querySelectorAll('input[name="difficulty"]')){const i=P.MODES.indexOf(input.value),m=st.data.modes[input.value],open=P.unlocked(st.data,input.value),label=input.parentElement;input.disabled=!open&&!debug;label.classList.toggle('p36-locked',!open&&!debug);let info=label.querySelector('.p36-info');if(!info){info=document.createElement('small');info.className='p36-info';label.querySelector('span').appendChild(info);}info.textContent=open||debug?m.medals.length+'/9':'鍵 '+m.medals.length+'/9';let rule=label.querySelector('.p36-rule');if(!rule){rule=document.createElement('small');rule.className='p36-rule';label.querySelector('span').appendChild(rule);}rule.textContent=!open&&!debug?P.LABELS[i-1]+'クリアで解放':'';rule.hidden=open||debug;label.title=open?'解放済み':P.LABELS[i-1]+'の正式クリアで解放';}
  $('p36Title').textContent=(debug?'開発用・実績は本番と分離　':'')+(st.data.title||'肉球メダル '+P.MODES.reduce((n,k)=>n+st.data.modes[k].medals.length,0)+'/36');
 }
 function render(result=null){const d=st.data,body=$('p36CollectionBody');
  body.innerHTML=(debug?'<p class="p36-note">開発用テスト実績。本番には反映されません。</p>':'')+'<p class="p36-note">ボス正式クリアで獲得。Phase 4実装後に収集可能になります。端末内保存・同期なし。</p>'+(!st.writable?'<p class="p36-note">保存を利用できません。</p>':'')+(d.title?'<h3 class="p36-complete">称号：'+d.title+'</h3>':'');
  if(result&&result.added.length)body.innerHTML+='<div class="p36-earned">メダル獲得！ '+P.MEDALS.filter(m=>result.added.includes(m[0])).map(m=>m[1]).join('・')+'</div>';
  for(let i=0;i<P.MODES.length;i++){const k=P.MODES[i],m=d.modes[k],all=m.medals.length===9;body.innerHTML+='<section class="p36-group '+(all?'p36-complete':'')+'"><h3>'+P.LABELS[i]+'　'+m.medals.length+'/9'+(all?'　♛ COMPLETE':'')+'</h3><p>'+ (P.unlocked(d,k)?'解放済み':P.LABELS[i-1]+'の正式クリアで解放')+'　クリア '+m.clears+'回</p><div class="p36-medals">'+P.MEDALS.map(([id,name,condition],j)=>{const got=m.medals.includes(id),secret=j>=6&&!got;return (j%3===0?'<h4 class="p36-category">'+['基本','条件','シークレット'][Math.floor(j/3)]+'</h4>':'')+'<article class="p36-medal '+(got?'got ':'')+id+'"><div class="p36-badge">'+(secret?'？':'<img class="p36-medal-art" src="assets/phase36/medal_'+id+'.png" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="p36-paw-fallback" hidden>'+paw()+'</span>')+'</div><strong>'+(secret?'？？？':name)+'</strong><small>'+(secret?'条件は秘密':condition)+'</small></article>';}).join('')+'</div></section>';}
 }
 function open(result){render(result);const dialog=$('p36Collection');if(!dialog.open)dialog.showModal();}
 $('p36Open').onclick=()=>open();$('p36Close').onclick=()=>$('p36Collection').close();
 if(debug){$('p36Mock').hidden=false;$('p36Mock').onclick=()=>{const mode=P.MODES.find(k=>P.unlocked(st.data,k)&&!st.data.modes[k].clears)||'demon';const result=P.complete(st,{runId:'mock-'+Date.now()+'-'+Math.random(),difficulty:mode,bossWon:true,bossDeaths:0,hp:10,maxHp:100,consumables:0,equipped:[],mimics:['a','b','c'],gates:1,opened:1,allFloors:true,cells:5,visited:5});refresh();open(result);};}
 window.NyanProgressUI={refresh,open};refresh();
})();
