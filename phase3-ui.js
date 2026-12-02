'use strict';
(function(root){
const P=root.NyanPuzzles,I=root.NyanItems,E=root.NyanEvents,$=id=>document.getElementById(id);
const art=(name,cls='p3-art')=>'<img draggable="false" class="'+cls+'" src="assets/phase3/'+name+'.png" alt="" onerror="this.hidden=true">';
// Visual-only Phase 3.7 polish. Directions use the existing N/E/S/W indices.
// The supplied source/receiver graphics point east at rest.
const arrows=['↑','→','↓','←'],dirsJP=['北','東','南','西'];
const puzzleArt=(name,dir=null,spin=null)=>'<img draggable="false" class="p3-cell-art p36-puzzle-art'+(spin===null?'':spin?' spin-ccw':' spin-cw')+'" src="assets/phase36/puzzles/'+name+'.png" alt=""'+(dir===null?'':' style="--puzzle-angle:'+((dir-1)*90)+'deg"')+' onload="this.parentElement.classList.add(\'p36-art-ready\')" onerror="this.hidden=true;this.parentElement.classList.remove(\'p36-art-ready\')">';
const rotBadge=(rot,required=false)=>'<span class="p36-rot '+(required?'required':'actual')+'" title="'+(required?'必要な回転：':'現在の回転：')+(rot?'反時計回り':'時計回り')+'" aria-hidden="true"><svg viewBox="0 0 24 24"><g '+(rot?'transform="translate(24 0) scale(-1 1)"':'')+' fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 10a7 7 0 1 0-2 7"/><path d="M19 4v6h-6"/></g></svg></span>';
const tier=['木の封印','鉄の封印','魔法の封印','古代の封印'],rarity=['通常','レア','伝説'];
const names={attack:'攻撃',defense:'防御',maxHp:'最大HP',trapReduction:'罠軽減',heal:'回復'};
const statText=d=>Object.entries(d.stats).map(([k,v])=>names[k]+(k==='heal'?' ':' +')+(v==='full'?'全回復':v)).join(' / ');
function itemCard(id,count,buttons=''){const d=I.ITEMS[id];return '<article class="p3-item rarity-'+d.rarity+'">'+art(id)+'<div><small>'+rarity[d.rarity]+'</small><strong>'+d.name+(count>1?' ×'+count:'')+'</strong><span>'+statText(d)+'</span>'+(d.skillName?'<span>固有技：'+d.skillName+'（戦闘実装予定）</span>':'')+buttons+'</div></article>';}
function panel(title,html){$('panelTitle').textContent=title;$('panelBody').innerHTML=html;const d=$('panel');if(!d.open)d.showModal();}
function puzzleFor(d){if(!d.puzzle)d.puzzle=P.make(d.type,d.puzzleSeed??d.seed,d.tier);if(d.puzzleState===null)d.puzzleState=P.clone(d.puzzle.initial);return d.puzzle;}
function cluesFor(f,d){const p=puzzleFor(d),h=f.hints.filter(x=>x.doorId===d.id);return h.flatMap((x,i)=>x.discovered?p.clues.filter((_,j)=>j%h.length===i):[]);}
function hintText(f,h){const d=f.gates.find(x=>x.id===h.doorId),p=puzzleFor(d),all=f.hints.filter(x=>x.doorId===d.id),i=all.indexOf(h);return {d,clues:p.clues.filter((_,j)=>j%all.length===i)};}
function clueHTML(c){return c.length?'<ul class="p3-clues">'+c.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p class="p3-muted">まだ石板を読んでいないよ。同じ階層を探そう。</p>';}
function puzzlePanel(f,d,unlock,save=()=>{}){const p=puzzleFor(d);
 let message='';
 function render(){
 save();const s=d.puzzleState,t=d.type;
 let html='<div class="p3-banner">'+art(t==='statue'?'statue':t==='crystal'?'crystal_blue':t==='weight'?'crate':t==='gear'?'gear':'tablet')+'<div><strong>'+tier[d.tier]+'・'+E.NAMES[t]+'</strong><small>'+d.id+' / ヒント '+f.hints.filter(x=>x.doorId===d.id&&x.discovered).length+' / '+f.hints.filter(x=>x.doorId===d.id).length+'</small></div></div>';
 html+='<details class="p3-hints" open><summary>発見したヒント</summary>'+clueHTML(cluesFor(f,d))+'</details>';
 if(t==='emblem'||t==='statue'){
 html+='<p>装置を押すと時計回りに1目盛り回転。ヒントは初期位置からの操作回数ではなく、最終向きの関係だよ。</p><div class="p3-dials">'+s.map((v,i)=>'<button class="p3-dial" data-dial="'+i+'"><span>'+ (i+1)+'番</span><div class="p3-disc" style="--angle:'+v*360/p.labels.length+'deg">'+art(t==='statue'?'statue':'tablet')+'<i></i></div><b>'+p.labels[v]+'</b></button>').join('')+'</div><small>時計回りの順：'+p.labels.join(' → ')+'</small>';
 }else if(t==='crystal'){
 html+='<p>条件から起動順を推理しよう。</p><div class="p3-dials">'+p.labels.map((v,i)=>'<button class="p3-crystal" style="--gem:'+P.COL[i]+'" data-crystal="'+i+'" '+(s.includes(i)?'disabled':'')+'>'+art(['crystal_red','crystal_blue','crystal_green'][i%3])+'<b>'+v+'</b><small>'+(s.includes(i)?(s.indexOf(i)+1)+'番':'未起動')+'</small></button>').join('')+'</div><p>起動順：'+(s.map(i=>p.labels[i]).join(' → ')||'まだなし')+'</p>';
 }else{
 const size=p.size,trace=t==='light'?P.trace(p,s):null,mesh=t==='gear'?P.gears(p,s):null;
 html+='<p>'+(t==='light'?'鏡を回して光源と受光器をつなぐ。':t==='weight'?'隣のマスを押すか、方向ボタンで移動。箱をすべて床スイッチへ。':'軸を押して歯車を付け外し。残り '+(p.limit-s.length)+' 個。')+'</p>';
 html+='<div class="p3-board '+(t==='light'||t==='gear'?'p36-illustrated':'')+'" style="--cols:'+size+'">';
 for(let i=0;i<size*size;i++){
 let label='',cls='',img='',enabled=false,badges='',description='';
 if(t==='light'){
 const m=p.mirrors.findIndex(a=>a.id===i),a=p.source.z*size+p.source.x,b=p.target.z*size+p.target.x;
 if(i===a){label='光'+arrows[p.source.dir];description='光源・'+dirsJP[p.source.dir]+'向きに出射';cls='source';img=puzzleArt('light_source',p.source.dir);}
 else if(i===b){label='受'+arrows[p.target.dir];description='受光器・'+dirsJP[p.target.dir]+'向きの光を受ける';cls='target';img=puzzleArt('light_receiver',p.target.dir);}
 else if(p.walls.includes(i)){cls='wall';label='岩';description='光を遮る岩';img=puzzleArt('light_rock');}
 else if(m>=0){enabled=true;cls='mirror';label=s[m]===0?'/':'\\';description=s[m]===0?'右上がりの鏡':'右下がりの鏡';img=puzzleArt(s[m]===0?'mirror_slash':'mirror_backslash');}
 if(trace.cells.includes(i))cls+=' lit';
 }else if(t==='weight'){
 if(p.walls.includes(i)){cls='wall';}else{enabled=true;if(p.targets.includes(i)){cls='target';img=art('switch','p3-cell-art');}if(s.boxes.includes(i)){cls+=' crate';img=art('crate','p3-cell-art');label='箱';}if(i===s.player){img='<img draggable="false" src="assets/runtime/portrait.png" class="p3-cell-art" alt="">';label='自';}}
 }else{
 const rot=mesh.rot.has(i)?mesh.rot.get(i):null;
 if(i===p.start){label='始';description='動力の始点';cls='source';img=puzzleArt('gear_start');}
 else if(i===p.target){label='終';description='終点・必要な回転は'+(p.direction?'反時計回り':'時計回り');cls='target';img=puzzleArt('gear_goal');badges+=rotBadge(p.direction,true);}
 else if(p.axes.includes(i)){enabled=true;const placed=s.includes(i);label=placed?'歯':'軸';description=placed?'設置済み歯車':'空の軸';cls=placed?'geared':'axle';img=puzzleArt(placed?'gear_piece':'gear_axle',null,placed?rot:null);}
 if(rot!==null){cls+=' lit';label+=rot?' ↶':' ↷';description+='・'+(rot?'反時計回り':'時計回り');badges+=rotBadge(rot);}
 }
 html+='<button type="button" class="p3-cell '+cls+'" data-cell="'+i+'" '+(enabled?'':'disabled')+' aria-label="マス '+(i+1)+' '+(description||label)+'">'+img+'<span class="p36-cell-label">'+label+'</span>'+badges+'</button>';
 }
 html+='</div>';
 if(t==='gear')html+='<div class="p36-gear-legend"><span><i class="p36-legend-actual"></i>現在の回転</span><span><i class="p36-legend-required"></i>終点に必要な回転</span></div>';
 if(t==='weight')html+='<div class="p3-move">'+['上','右','下','左'].map((x,i)=>'<button data-push="'+i+'">'+x+'</button>').join('')+'</div>';
 }
 html+='<p class="p3-result" aria-live="polite">'+message+'</p><div class="p3-actions"><button id="p3Reset">最初から</button><button id="p3Check">封印を解く</button></div>';
 panel(E.NAMES[t],html);
 document.querySelectorAll('[data-dial]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dial;s[i]=(s[i]+1)%p.labels.length;message='';render();});
 document.querySelectorAll('[data-crystal]').forEach(b=>b.onclick=()=>{s.push(+b.dataset.crystal);message='';render();});
 document.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{let i=+b.dataset.cell;if(t==='light'){const j=p.mirrors.findIndex(x=>x.id===i);if(j>=0)s[j]^=1;}else if(t==='gear'){let j=s.indexOf(i);if(j>=0)s.splice(j,1);else if(s.length<p.limit)s.push(i);else message='歯車が足りないよ。外してみよう。';}else if(t==='weight'){let dx=i%p.size-s.player%p.size,dz=Math.floor(i/p.size)-Math.floor(s.player/p.size),j=[[0,-1],[1,0],[0,1],[-1,0]].findIndex(a=>a[0]===dx&&a[1]===dz);if(j>=0)d.puzzleState=P.weightMove(p,s,j);}render();});
 document.querySelectorAll('[data-push]').forEach(b=>b.onclick=()=>{d.puzzleState=P.weightMove(p,d.puzzleState,+b.dataset.push);render();});
 $('p3Reset').onclick=()=>{d.puzzleState=P.clone(p.initial);message='装置を初期状態に戻したよ。';render();};
 $('p3Check').onclick=()=>{if(!P.solved(p,d.puzzleState)){window.NyanAudio?.se('puzzle_wrong');message='まだ封印は解けないみたい。ヒントと配置を見直そう！';render();return;}unlock(d);};
 }
 render();
}
function showHint(f,h){const {d,clues}=hintText(f,h);panel('古い石板','<div class="p3-banner">'+art('tablet')+'<div><strong>'+d.id+'・'+E.NAMES[d.type]+'</strong><small>手帳へ記録したよ</small></div></div>'+clueHTML(clues));}
function journal(floors){let html='';for(const [level,f] of floors)for(const d of f.gates){let c=cluesFor(f,d);if(c.length)html+='<details class="p3-hints"><summary>'+d.id+'・'+E.NAMES[d.type]+(d.unlocked?'（解決済）':'')+'</summary>'+clueHTML(c)+'</details>';}panel('探索手帳',html||'<p>まだ石板を発見していないよ。</p>');}
function inventory(player,type,refresh){
 const stats=I.stats(player);let html='<div class="p3-stats">HP '+player.hp+'/'+stats.maxHp+'　攻撃 '+stats.attack+'　防御 '+stats.defense+'　罠軽減 '+stats.trapReduction+'</div>';
 if(type==='equip')for(const [slot,name] of Object.entries(I.SLOTS)){let id=player.equipment[slot];html+='<section class="p3-slot"><strong>'+name+'</strong>'+(id?itemCard(id,1,'<button data-unequip="'+slot+'">外す</button>'):'<p>未装備'+(slot==='weapon'?'・固有技：'+I.UNARMED.skillName:'')+'</p>')+'</section>';}
 html+='<h3>'+(type==='equip'?'装備できるアイテム':'所持アイテム')+'</h3>';
 let count=0;for(const [id,n] of Object.entries(player.inventory)){const d=I.ITEMS[id];if(!d||!n||type==='equip'&&d.type==='potion')continue;count++;let current=player.equipment[d.type],button=d.type==='potion'?'<button data-heal="'+id+'" '+(player.hp>=stats.maxHp?'disabled':'')+'>使う</button>':current===id?'<span>装備中</span>':'<button data-equip="'+id+'">装備する</button>';
 if(current&&current!==id&&d.type!=='potion')button+='<small>現在：'+I.ITEMS[current].name+' / '+statText(I.ITEMS[current])+'</small>';
 html+=itemCard(id,n,button);}
 if(!count)html+='<p>アイテムはまだないよ。宝箱を探そう！</p>';
 panel(type==='equip'?'そうび':'もちもの',html);
 document.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{if(I.equip(player,b.dataset.equip))window.NyanAudio?.se('menu');refresh();inventory(player,type,refresh);});
 document.querySelectorAll('[data-unequip]').forEach(b=>b.onclick=()=>{if(I.unequip(player,b.dataset.unequip))window.NyanAudio?.se('menu');refresh();inventory(player,type,refresh);});
 document.querySelectorAll('[data-heal]').forEach(b=>b.onclick=()=>{if(I.heal(player,b.dataset.heal))window.NyanAudio?.se('heal');refresh();inventory(player,type,refresh);});
}
function reward(d,ids){panel(d.secret?'伝説の財宝！':'宝箱を発見！','<div class="p3-reward'+(d.secret?' p38-legend':'')+'">'+art('chest_'+d.rarity+'_open')+'<strong>'+(d.secret?'伝説級装備を獲得！':'宝箱が開いた！')+'</strong></div>'+ids.map(id=>itemCard(id,1)).join('')+'<button id="p3RewardClose">冒険を続ける</button>');$('p3RewardClose').onclick=()=>$('panel').close();}
root.NyanPhase3UI={puzzleFor,puzzlePanel,showHint,journal,inventory,reward,art,panel,cluesFor};
})(window);
