'use strict';
// Title gate: do not initialize the existing Phase 1 engine until the user starts.
(()=>{
 const screen=document.getElementById('titleScreen');
 const button=document.getElementById('startAdventure');
 const game=document.getElementById('game');
 const art=document.getElementById('titleArt');
 const gameSrc=document.currentScript.dataset.gameSrc;
 let started=false;
 const assets=window.NyanAssets;void assets.group(['floor_plain','floor_moss','floor_cracked','wall_plain','wall_moss','wall_cracked','arch_large','door_wood'].map(n=>'assets/runtime/'+n+'.png'),{priority:0,prefetch:true});
 for(const event of ['contextmenu','selectstart','dragstart'])screen.addEventListener(event,e=>e.preventDefault(),{capture:true});
 const updateArt=()=>{art.hidden=art.complete&&!art.naturalWidth;};
 art.addEventListener('error',updateArt);
 art.addEventListener('load',updateArt);
 updateArt();
 const logo=document.getElementById('titleLogo'),logoImage=document.getElementById('titleLogoImage'),fallback=logo.querySelector('.title-logo-fallback');
 function updateLogo(){const ok=logoImage.complete&&logoImage.naturalWidth>0;logoImage.hidden=!ok;fallback.hidden=ok;logo.classList.toggle('has-logo',ok);}
 logoImage.addEventListener('load',updateLogo);logoImage.addEventListener('error',updateLogo);updateLogo();
 function enterGame(retryEntry=false){
  screen.hidden=true;
  game.removeAttribute('inert');
  game.focus({preventScroll:true});
  const script=document.createElement('script');
  script.src=gameSrc+(retryEntry?(gameSrc.includes('?')?'&':'?')+'entry_retry='+Date.now():'');
  script.onerror=()=>{script.remove();const load=document.getElementById('loading');load.replaceChildren(document.createTextNode('探索プログラムを読み込めませんでした。'));const retry=document.createElement('button');retry.type='button';retry.textContent='再試行';retry.onclick=()=>{retry.disabled=true;enterGame(true);};load.append(retry);};
  document.body.appendChild(script);
 }
 button.addEventListener('click',e=>{
  if(started)return;
  const mode=document.querySelector('input[name="difficulty"]:checked')?.value||'easy';
  if(!window.nyanProgressDebugMode&&!window.NyanProgress.unlocked(window.nyanProgressStore.data,mode))return;
  started=true;window.nyanDifficulty=mode;window.NyanAudio?.unlock(e.isTrusted!==false);window.NyanAudio?.se('menu');
  screen.querySelectorAll('input').forEach(input=>input.disabled=true);
  button.disabled=true;
  screen.classList.add('is-leaving');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.setTimeout(enterGame,reduced?0:300);
 });
 // One-shot restart after exploration death. Keep settings and all unrelated storage intact.
 try{const next=sessionStorage.getItem('nyan-dungeon-restart');sessionStorage.removeItem('nyan-dungeon-restart');if(['easy','normal','hard','demon'].includes(next)){const radio=screen.querySelector('input[value="'+next+'"]');if(radio&&!radio.disabled){radio.checked=true;button.click();}}}catch{}
})();
