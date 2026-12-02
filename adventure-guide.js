'use strict';
(function(){
 const d=document.getElementById('adventureGuide'),body=document.getElementById('guide43Body'),sections=[
 ['冒険の保存','冒険は端末内に自動保存されるよ。タイトルから再開できるよ。ボス戦中のリロードではボスHPが全回復するけれど、自分のHP・消費済みアイテムはそのまま。',''],
 ['探索しよう！','ダンジョンは冒険するたびに変化するよ！ 地図を頼りに階段を探して最深階へ。矢印ボタン・WASD・矢印キーで移動、Eキーや画面のボタンで調べる。罠や突然現れるモンスターに注意！ HP50％未満の奇襲は致命的。','assets/runtime/map_frame.png'],
 ['謎を解こう！','謎解きや宝箱から武器・防具・回復薬を集めて、ボス戦に備えよう。怪しい壁には秘密があるかも？','assets/phase3/chest_normal_closed.png'],
 ['猫商人','余った装備を回復アイテムに交換できるよ。最深階付近、魔王では10・20・30階で利用しよう。','assets/phase3/herb.png'],
 ['ボス戦','ノーツをタイミングよくタップ！ PCでは D＝攻撃、F＝防御、J＝必殺、K＝回復。金の必殺技はゲージ100％で発動。',''],
 ['同時押し注意！','ノーツが重なったら一つだけ選ぼう。同時押しは無効だよ。',''],
 ['バーサーカー！','ボスの最後のHPゲージに入ると攻撃が激しくなるよ。むずかしい・魔王ではボスも通常攻撃を防御・回避するよ！',''],
 ['中ボスとチェックポイント','むずかしいは3・6階、魔王は7・14・21階に中ボスが登場！ 倒すと装備・回復薬を獲得し、次階とチェックポイントを解放するよ。',''],
 ['敗北したら？','探索中の敗北は最初から。ボス戦は使った薬が戻らず雑魚が復活するよ。むずかしい・魔王は各ボス3回まで。3敗すると最後の中ボスの次階から再生成して再開。装備・所持品を維持、薬草最低3個、HP全回復！ チェックポイントがない場合は全ロスト。','']];
 for(const [title,desc,src] of sections){const s=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=desc;s.append(h);if(src){const im=document.createElement('img');im.src=src;im.alt='';s.append(im);}s.append(p);if(title==='ボス戦'){const grid=document.createElement('div');grid.className='guide-notes';for(const [kind,label,txt] of [['attack','赤・攻撃','ボスにダメージ'],['guard','青・防御','攻撃を防ぐ。逃すとHPが減る'],['special','金・必殺技','絶対命中、防御・回避不能'],['item','緑・薬瓶','所持回復アイテムを選択'],['heal','緑・十字','アイテムなしで少し回復']]){const row=document.createElement('div'),im=document.createElement('img'),b=document.createElement('b'),p=document.createElement('span');im.src='assets/phase41/ui/note_'+kind+'.webp';im.alt='';b.textContent=label;p.textContent=txt;row.append(im,b,p);grid.append(row);}s.append(grid);}body.append(s);}
 function open(){if(d.open)return;d.showModal();body.scrollTop=0;}
 document.getElementById('guide43Close').onclick=()=>d.close();document.getElementById('guide43TitleButton').onclick=open;window.NyanAdventureGuide={open};
})();
