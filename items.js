'use strict';
(function(root){
const def=(id,name,type,rarity,stats={},specialSkillId=null,skillName=null,description='')=>({id,name,type,rarity,image:'assets/phase3/'+id+'.png',stats,specialSkillId,skillName,description:description||name+(type==='potion'?'。探索中に使用してHPを回復する。':'。探索で得られる装備品。')});
const list=[
 def('club','こんぼう','weapon',0,{attack:2},'club_smash','こんぼう強打'),
 def('herb','薬草','potion',0,{heal:15}),
 def('wood_sword','木の剣','weapon',0,{attack:4},'wood_strike','肉球剣撃'),
 def('iron_sword','鉄の剣','weapon',0,{attack:8},'iron_smash','強打'),
 def('knight_sword','騎士の剣','weapon',1,{attack:17},'knight_slash','騎士の一閃'),
 def('magic_sword','魔法の剣','weapon',1,{attack:21},'magic_dot','魔力の残響'),
 def('legend_sword','伝説の剣','weapon',2,{attack:38},'legend_burst','星光斬'),
 def('holy_staff','聖なる杖','weapon',2,{attack:24,maxHp:15},'holy_recover','聖光の祈り'),
 def('hunter_bow','狩人の弓','weapon',0,{attack:7},'bow_combo','連撃'),
 def('armor_leather','革の服','armor',0,{defense:2,maxHp:10}),
 def('armor_knight','騎士の鎧','armor',1,{defense:5,maxHp:20}),
 def('armor_holy','聖なる鎧','armor',2,{defense:9,maxHp:40}),
 def('shield_leather','木の盾','shield',0,{defense:2,trapReduction:2}),
 def('shield_knight','騎士の盾','shield',1,{defense:5,trapReduction:4}),
 def('shield_holy','聖獣の盾','shield',2,{defense:9,trapReduction:7}),
 def('ring_hp','肉球の指輪','accessory',0,{maxHp:15}),
 def('ring_attack','剛力の指輪','accessory',1,{attack:9}),
 def('amulet_guard','守護のお守り','accessory',2,{maxHp:20,trapReduction:6}),
 def('hp_small','HP回復薬（小）','potion',0,{heal:30}),
 def('hp_large','HP回復薬（大）','potion',1,{heal:60}),
 def('full_heal','全回復薬','potion',2,{heal:'full'})
];
const ITEMS=Object.fromEntries(list.map(d=>[d.id,d])),SLOTS={weapon:'武器',armor:'防具',shield:'盾',accessory:'アクセサリ'},RARITY=['通常','レア','伝説'];
const UNARMED={specialSkillId:'bare_paw',skillName:'肉球連打',attack:10};
function newPlayer(){return {hp:100,inventory:{herb:3,hp_small:1,club:1},equipment:{weapon:null,armor:null,shield:null,accessory:null},dead:false,history:{consumables:0,equipped:[],mimics:[],unlocked:[]}};}
function stats(p){const s={attack:10,defense:0,maxHp:100,trapReduction:0};for(const id of Object.values(p.equipment)){const item=ITEMS[id];if(!item)continue;for(const k of Object.keys(s))s[k]+=item.stats[k]||0;}return s;}
function equip(p,id){const item=ITEMS[id];if(!item||!SLOTS[item.type]||!p.inventory[id]||p.dead)return false;p.equipment[item.type]=id;if(['weapon','armor','shield'].includes(item.type)&&p.history&&!p.history.equipped.includes(id))p.history.equipped.push(id);p.hp=Math.min(p.hp,stats(p).maxHp);return true;}
function unequip(p,slot){if(!SLOTS[slot]||p.dead)return false;p.equipment[slot]=null;p.hp=Math.min(p.hp,stats(p).maxHp);return true;}
function heal(p,id){const item=ITEMS[id],max=stats(p).maxHp;if(!item||item.type!=='potion'||!p.inventory[id]||p.dead||p.hp>=max)return false;p.hp=Math.min(max,p.hp+(item.stats.heal==='full'?max:item.stats.heal));p.inventory[id]--;if(p.history)p.history.consumables++;if(!p.inventory[id])delete p.inventory[id];return true;}
function reward(d){const n=d.secret===true?2:d.rarity==='rare'||d.rarity==='legend'?1:0,pool=list.filter(i=>i.type!=='potion'&&i.id!=='club'&&i.rarity===n),x=(Math.imul(d.seed^0xA36E83D9,0x9e3779b1)>>>0);return [pool[x%pool.length].id,['hp_small','hp_large','full_heal'][d.secret===true||d.tier>=3||d.rarity==='legend'?2:n]];}
function openChest(p,d){if(p.dead||!d.unlocked||d.opened||d.mimic)return null;const ids=reward(d);d.opened=true;for(const id of ids)p.inventory[id]=(p.inventory[id]||0)+1;return ids;}
function hit(p,trap){if(p.dead||trap.triggered)return null;trap.triggered=true;trap.discovered=true;const damages={arrow:10,spikes:15,boulder:25,pit:10,teleport:0,back:0};const base=damages[trap.type];const s=stats(p),loss=base?Math.max(1,base-s.defense-s.trapReduction):0;p.hp=Math.max(0,p.hp-loss);if(!p.hp)p.dead=true;return loss;}
const api={ITEMS,SLOTS,RARITY,UNARMED,newPlayer,stats,equip,unequip,heal,reward,openChest,hit};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanItems=api;
})(typeof globalThis!=='undefined'?globalThis:this);
