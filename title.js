'use strict';
// Title gate: do not initialize the existing Phase 1 engine until the user starts.
(async()=>{
 const screen=document.getElementById('titleScreen');
 const button=document.getElementById('startAdventure');
 const game=document.getElementById('game');
 const art=document.getElementById('titleArt');
 const gameSrc=document.currentScript.dataset.gameSrc;
 let started=false;let saves=window.NyanSaveStore;const status=document.getElementById('saveTitleStatus'),resume=document.getElementById('resumeAdventure');let cloudStore=null;
 if(new URLSearchParams(location.search).get('cloud-sync-preview')==='1'){
  button.disabled=resume.disabled=true;document.getElementById('p37TitleAudio').disabled=true;document.getElementById('p36Open').disabled=true;
  try{const [{openAdvancedPreview},{dungeonSlots}]=await Promise.all([import('./cloud-advanced-preview.mjs'),import('./cloud-save-slots.mjs')]);
   cloudStore=await openAdvancedPreview({game:'dungeon',slots:dungeonSlots(window.NyanSave,window.NyanProgress),localOnly:[window.NyanSave.FAULT],anchor:status});
   window.NyanCloudStorage=cloudStore;saves=window.NyanSaveStore=window.NyanSave.create(cloudStore);window.NyanProgressUI.useStorage(cloudStore);
   const audio=JSON.parse(cloudStore.getItem('nyan-dungeon-audio-v1')||'null');window.NyanAudio?.set(audio||{bgm:35,se:55,bgmMute:false,seMute:false,mute:false});
   button.disabled=resume.disabled=false;document.getElementById('p37TitleAudio').disabled=false;document.getElementById('p36Open').disabled=false;
  }catch(e){status.textContent='クラウド同期プレビューを開始できません。通常版の保存は変更していません。 '+e.message;return}
 }
 function refreshSave(){const r=saves.read(),d=r.data;resume.hidden=!(d&&['active','finished'].includes(d.status));if(!resume.hidden)resume.textContent=(d.status==='finished'?'討伐結果を確認':'冒険をつづける')+'（'+window.NyanMaze.MODES[d.mode].label+' B'+d.level+'F）';status.textContent=r.kind==='error'?'保存データを確認できません。新規冒険で破棄するか、ブラウザの保存領域を確認してください。':!resume.hidden?'端末内に冒険を保存済み。':d?.status==='dead'?'前回の冒険は全ロストしました。':'冒険は自動保存されます。';}
 refreshSave();addEventListener('storage',refreshSave);const portal=window.NyanPortalLink;let profilePromise;function refreshProfile(){profilePromise=portal?.identity().then(p=>{document.getElementById('portalTitlePlayer').textContent=p?'共通ID：'+p.nickname:'ゲスト（ランキング・観戦公開なし）';return p;});return profilePromise;}void refreshProfile();addEventListener('pageshow',()=>{if(!started)void refreshProfile();});addEventListener('focus',()=>{if(!started)void refreshProfile();});async function retryRank(){if(started)return;const p=await portal?.identity();if(started||!p)return;const d=saves.read().data;if(d?.status==='dead'&&d.portalUid===p.uid&&d.highestFloor)await portal.record(d.runId,d.mode,d.highestFloor,p.uid);else if(d?.run?.portalUid===p.uid&&d.run.highestFloor)await portal.record(d.run.runId,d.mode,d.run.highestFloor,p.uid);if(started)return;await portal.bind(p.uid);await portal.flush(true);}void retryRank();addEventListener('online',()=>void retryRank());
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
 async function begin(e,continuing){if(started)return;started=true;button.disabled=resume.disabled=true;window.NyanAudio?.unlock(e.isTrusted!==false);
 try{if(cloudStore){const p=await refreshProfile();if(p?.uid!==cloudStore.uid)throw Error('共通IDが変更または未確認です。タイトルを再読み込みしてください。')}if(!await saves.acquire(navigator.locks))throw Error('別のタブで冒険中です。そちらを閉じてから再試行してください。');window.nyanProgressStore.reload?.();window.NyanProgressUI.refresh();const r=saves.read(),d=r.data;if(d?.status==='finished'){window.NyanProgress.complete(window.nyanProgressStore,d.victory.snapshot);if(!window.nyanProgressStore.writable)throw Error('確定済みクリア記録を保存できません');window.NyanProgressUI.refresh();}
 const mode=continuing?d?.mode:document.querySelector('input[name="difficulty"]:checked')?.value||'easy';
 if(continuing&&(!d||!['active','finished'].includes(d.status)))throw Error('再開できる冒険がありません');
 if(!continuing&&!window.NyanProgress.unlocked(window.nyanProgressStore.data,mode))throw Error('難易度が未解放です');
 if(!continuing&&cloudStore&&d?.status==='finished'){await cloudStore.flushAll(true);if(!cloudStore.isConfirmed('records')||!cloudStore.isConfirmed('adventure'))throw Error('前回のクリア記録が同期されていません。同期後に新規冒険を開始してください。');}if(!continuing&&(r.kind==='error'||d&&['active','finished'].includes(d.status))){if(!confirm('保存済みの冒険を破棄して新しく始めますか？ メダル・称号・解放は維持されます。')){saves.release();started=false;button.disabled=resume.disabled=false;refreshSave();return;}if(d?.run?.portalUid&&d.run.highestFloor)await portal?.record(d.run.runId,d.mode,d.run.highestFloor,d.run.portalUid);saves.discard();}
 const p=await Promise.race([refreshProfile(),new Promise(r=>setTimeout(()=>r(null),2500))]);window.nyanPortalOwner=continuing?d.run.portalUid||null:cloudStore?.uid??p?.uid??null;window.nyanResume=continuing?d:null;window.nyanDifficulty=mode;window.NyanAudio?.se('menu');screen.querySelectorAll('input').forEach(input=>input.disabled=true);screen.classList.add('is-leaving');window.setTimeout(()=>enterGame(),matchMedia('(prefers-reduced-motion: reduce)').matches?0:300);
 }catch(err){saves.release();started=false;button.disabled=resume.disabled=false;status.textContent=err.message;}}
 button.addEventListener('click',e=>void begin(e,false));resume.addEventListener('click',e=>void begin(e,true));
 // One-shot restart after exploration death. Keep settings and all unrelated storage intact.
 try{const next=sessionStorage.getItem('nyan-dungeon-restart');sessionStorage.removeItem('nyan-dungeon-restart');if(['easy','normal','hard','demon'].includes(next)){const radio=screen.querySelector('input[value="'+next+'"]');if(radio&&!radio.disabled){radio.checked=true;button.click();}}}catch{}
})();
