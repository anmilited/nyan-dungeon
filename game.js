'use strict';
// Phase 3: optional sealed treasure alcoves, puzzles, traps, inventory and equipment. No Firebase traffic.
(async()=>{
const $=id=>document.getElementById(id), canvas=$('scene'), gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});
const A37=window.NyanAudio;
const loading=$('loading');if(!gl){loading.textContent='WebGLを有効にしてください。';return;}
const maze=window.NyanMaze, mode=Object.hasOwn(maze.MODES,window.nyanDifficulty)?window.nyanDifficulty:'easy', config=maze.MODES[mode];
const restored=window.nyanResume,saves=window.NyanSaveStore;delete window.nyanResume;
const E=window.NyanEvents,P=window.NyanPuzzles,I=window.NyanItems,U=window.NyanPhase3UI,V=window.NyanSurvival,player=restored?.player||I.newPlayer();
const AD=window.NyanAdventure,H38=window.NyanSecrets,planned=restored?.planned||H38.prepare(crypto.getRandomValues(new Uint32Array(1))[0],mode,maze,E,V),seed=planned.seed,floors=restored?.floors||new Map(),roam=restored?.roam||V.newRoamState(),A=window.NyanProgress,run=restored?.run||A.createRun(seed,mode,Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join(''));
if(!A.unlocked(window.nyanProgressStore.data,mode)){loading.textContent='この難易度はまだ解放されていません。';return;}
let level=restored?.level||1;const portal=window.NyanPortalLink,Public=window.NyanPhase5Portal;run.portalUid=restored?run.portalUid||null:window.nyanPortalOwner||null;delete window.nyanPortalOwner;run.highestFloor=Math.max(run.highestFloor||0,level);
const MB=window.NyanMidBoss;if(!restored)MB.init(run);const floorSeeds=restored?.floorSeeds||new Map([...planned.base.keys()].map(n=>[n,seed]));
function floorAt(n){if(!floors.has(n)){const fs=floorSeeds.get(n),f=H38.attach(V.populate(planned.base.get(n),fs,mode),planned.selected.get(n),fs,V);AD.place(f,mode,config.floors,maze);if(MB.mid(mode,n))MB.validate(f,maze);floors.set(n,f);}return floors.get(n);}
function activeBoss(){return MB.bossKey(run,mode,level,config.floors);}
 let prediction=null;function prefetchBoss(){prediction?.event('floor');if(prediction&&!prediction.isEnabled()){const bk=activeBoss();if(bk)void window.NyanAssets.group([BC.art(bk,'idle'),window.NyanPredictive.art('hero','idle'),...window.NyanPredictive.kinds.map(k=>window.NyanPredictive.art('ui','note_'+k))],{priority:0,prefetch:true});}}
 function predictionSnapshot(){const events=[];for(const d of floor.gates){if(!d.discovered||d.opened)continue;events.push({kind:d.unlocked?'chest':'puzzle',x:d.unlocked?d.x:d.approach.x,z:d.unlocked?d.z:d.approach.z});}for(const h of floor.hints)if(found.has(h.x+','+h.z))events.push({kind:'puzzle',x:h.x,z:h.z});if(floor.merchant&&found.has(floor.merchant.x+','+floor.merchant.z))events.push({kind:'merchant',x:floor.merchant.x,z:floor.merchant.z});if(found.has(floor.exit.x+','+floor.exit.z))events.push({kind:'stairs',x:floor.exit.x,z:floor.exit.z});
 return {level,x:state.x,z:state.z,dir:state.dir,grid:GRID,known:[...found],blocked:floor.gates.filter(d=>!d.unlocked).map(d=>d.x+','+d.z),events,boss:window.NyanPredictive.nextBoss(mode,level,config.floors,MB.TABLE,run.bosses),paused:!!(bossSession||bossCompleted||battle||switching||player.dead),hidden:document.hidden,offline:navigator.onLine===false,slow:!!navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)};}
let floor=floorAt(level),GRID=floor.grid,spawn={...floor.entry};
const S=2.85,H=2.95,dirs=maze.DIRS;
const open=(x,z)=>GRID[z]?.[x]==='.';
const lockedAt=(x,z)=>floor.gates.find(d=>!d.unlocked&&d.x===x&&d.z===z);
const p3Texture=name=>textures['p3_'+name]?'p3_'+name:null;
const doorArt=d=>['door_locked','door_gate','door_magic','door_magic'][d.tier];
const trapArt=t=>t.type==='back'?'trap_teleport':'trap_'+t.type;
const chestArt=d=>'chest_'+d.rarity+'_'+(d.opened?'open':'closed');
const vsrc=`attribute vec3 pos;attribute vec2 uv;attribute vec3 norm;uniform mediump vec3 eye;uniform float yaw,pitch,aspect,tanfov;varying mediump vec2 vuv;varying mediump vec3 wp,wn;varying mediump float depth;void main(){vec3 q=pos-eye;float c=cos(yaw),s=sin(yaw);float f=q.x*s-q.z*c;float x=q.x*c+q.z*s;float y=q.y*cos(pitch)+f*sin(pitch);float d=f*cos(pitch)-q.y*sin(pitch);gl_Position=vec4(x/(tanfov*aspect),y/tanfov,1.00223*d-.10011,d);vuv=uv;wp=pos;wn=norm;depth=d;}`;
const fsrc=`precision mediump float;uniform sampler2D tex;uniform float sprite;uniform mediump vec3 eye;uniform vec4 lights[16];uniform vec3 colors[16];varying mediump vec2 vuv;varying mediump vec3 wp,wn;varying mediump float depth;void main(){vec4 t=texture2D(tex,vuv);if(t.a<.40)discard;vec3 base=vec3(.55,.55,.66);float shade=.90+.10*abs(wn.y);if(wn.y<-.5)shade=.73;vec3 light=base*shade;for(int i=0;i<16;i++){vec3 dv=lights[i].xyz-wp;float d2=dot(dv,dv);float att=.51*lights[i].w/(1.+d2*.85);float facing=.45+.55*max(0.,dot(normalize(dv+vec3(.001)),wn));light+=colors[i]*att*mix(facing,1.,sprite); }float local=1./(1.+dot(eye-wp,eye-wp)*.14);light+=vec3(.12,.10,.07)*local;light=min(light,vec3(1.13,1.05,1.04));vec3 rgb=t.rgb*mix(light,vec3(.78)+light*.25,sprite);float fog=clamp((depth-7.)/24.,0.,.76);rgb=mix(rgb,vec3(.20,.20,.30),fog);gl_FragColor=vec4(rgb,1.);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vsrc));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const loc={};for(const k of ['pos','uv','norm'])loc[k]=gl.getAttribLocation(program,k);for(const k of ['eye','yaw','pitch','aspect','tanfov','tex','sprite','lights[0]','colors[0]'])loc[k]=gl.getUniformLocation(program,k);
const batches=new Map(), lamps=[], objects=[]; const rand=(x,z,i=0)=>{let n=Math.sin(x*127.1+z*311.7+i*74.7+(floor.salt%65521)*.173)*43758.5453;return n-Math.floor(n);};
function quad(name,a,b,c,d,n,flip=false,sprite=false,flipV=false){let key=name+'|'+Number(sprite);if(!batches.has(key))batches.set(key,{name,sprite,data:[]});let o=batches.get(key).data;let uv=flip?[[1,1],[0,1],[0,0],[1,0]]:[[0,1],[1,1],[1,0],[0,0]];if(flipV)uv=uv.map(([u,v])=>[u,1-v]);let p=[a,b,c,d];for(let i of [0,1,2,0,2,3])o.push(...p[i],...uv[i],...n);}
function plane(name,x,y,z,w,h,angle,sprite=true){let r=[Math.cos(angle),0,Math.sin(angle)],n=[-Math.sin(angle),0,Math.cos(angle)];let a=[x-r[0]*w/2,y,z-r[2]*w/2],b=[x+r[0]*w/2,y,z+r[2]*w/2];quad(name,a,b,[b[0],y+h,b[2]],[a[0],y+h,a[2]],n,false,sprite);}
function billboard(name,x,y,z,w,h){objects.push({name,x,y,z,w,h});}
function light(x,y,z,intensity,col){lamps.push({x,y,z,intensity,col});}
const warm=[1.,.66,.32], blue=[.20,.62,1.];
function buildGeometry(){
 for(const b of batches.values())if(b.buffer)gl.deleteBuffer(b.buffer);
 batches.clear();lamps.length=0;objects.length=0;
 floor.doors=new Map();
 for(let z=1;z<GRID.length-1;z++)for(let x=1;x<GRID[z].length-1;x++)if(open(x,z)){
 let X=x*S,Z=z*S,lo=X-S/2,hi=X+S/2,fr=Z-S/2,ba=Z+S/2;
 // Flat, genuinely world-space stone planes. Mirrored UV on alternating sections softens seams.
 for(let a=0;a<2;a++)for(let b=0;b<2;b++){
 let x0=lo+a*S/2,x1=x0+S/2,z0=fr+b*S/2,z1=z0+S/2;let f=rand(x*2+a,z*2+b);let tile=f<.22?'floor_moss':f<.44?'floor_cracked':'floor_plain';
 quad(tile,[x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],[0,1,0],a%2===1,false,b%2===1);
 }
 const ns=dirs.map(([dx,dz])=>open(x+dx,z+dz)); const corridorZ=ns[0]&&ns[2]&&!ns[1]&&!ns[3],corridorX=ns[1]&&ns[3]&&!ns[0]&&!ns[2];
 // Rounded barrel vault mesh in straight corridors; flat ceiling in junctions.
 if(corridorZ||corridorX){const base=2.30,rise=.65;for(let i=0;i<8;i++){
 let u0=-S/2+i*S/8,u1=u0+S/8;let y0=base+rise*Math.sqrt(Math.max(0,1-(u0/(S/2))**2)),y1=base+rise*Math.sqrt(Math.max(0,1-(u1/(S/2))**2));
 let vs=corridorZ?[[X+u0,y0,ba],[X+u1,y1,ba],[X+u1,y1,fr],[X+u0,y0,fr]]:[[hi,y0,Z+u0],[hi,y1,Z+u1],[lo,y1,Z+u1],[lo,y0,Z+u0]];
 // Same texture spans entire vault: subdivided UVs explicitly assigned below.
 let k='wall_plain|0';if(!batches.has(k))batches.set(k,{name:'wall_plain',sprite:false,data:[]});let data=batches.get(k).data;let uv=[[i/8,1],[(i+1)/8,1],[(i+1)/8,0],[i/8,0]];for(let j of [0,1,2,0,2,3])data.push(...vs[j],...uv[j],0,-1,0);
 }
 // The vault meets the higher flat junction ceiling with textured stone spandrels.
 for(let sign of [-1,1]){const nx=x+(corridorX?sign:0),nz=z+(corridorZ?sign:0);const nn=dirs.map(([dx,dz])=>open(nx+dx,nz+dz));const same=corridorZ?(nn[0]&&nn[2]&&!nn[1]&&!nn[3]):(nn[1]&&nn[3]&&!nn[0]&&!nn[2]);if(same)continue;
 let edge=corridorZ?Z+sign*S/2:X+sign*S/2;for(let i=0;i<8;i++){let u0=-S/2+i*S/8,u1=u0+S/8,y0=base+rise*Math.sqrt(Math.max(0,1-(u0/(S/2))**2)),y1=base+rise*Math.sqrt(Math.max(0,1-(u1/(S/2))**2));if(corridorZ)quad('wall_plain',[X+u0,y0,edge],[X+u1,y1,edge],[X+u1,H,edge],[X+u0,H,edge],[0,0,sign]);else quad('wall_plain',[edge,y0,Z+u0],[edge,y1,Z+u1],[edge,H,Z+u1],[edge,H,Z+u0],[sign,0,0]);}}
 }else quad('wall_plain',[lo,H,fr],[hi,H,fr],[hi,H,ba],[lo,H,ba],[0,-1,0]);
 for(let d=0;d<4;d++)if(!ns[d]){
 const [dx,dz]=dirs[d], wx=X+dx*S/2,wz=Z+dz*S/2,rx=-dz,rz=dx, normal=[-dx,0,-dz];
 const wallTop=(corridorX||corridorZ)?2.31:H;
 for(let a=0;a<2;a++)for(let b=0;b<2;b++){
 let l=-S/2+a*S/2,r=l+S/2,y=b*wallTop/2,y2=(b+1)*wallTop/2;let n=rand(x,z,d+2);let t=n<.20?'wall_moss':n<.34?'wall_cracked':'wall_plain';quad(t,[wx+rx*l,y,wz+rz*l],[wx+rx*r,y,wz+rz*r],[wx+rx*r,y2,wz+rz*r],[wx+rx*l,y2,wz+rz*l],normal,a%2===1,false,b%2===1);
 }
 const angle=Math.atan2(rz,rx);let p=rand(x,z,d+10);let offset=rand(x,z,d+14)>.5?.65:-.65;
 if((p<.24) && lamps.length<80){let lx=wx-dx*.20+rx*offset,lz=wz-dz*.20+rz*offset;plane('lantern',lx,1.62,lz,.64,.82,angle,true);light(lx-dx*.28,1.98,lz-dz*.28,1.25,warm);}
 if(p>.64&&p<.82)plane('ivy',wx-dx*.045+rx*offset,1.80,wz-dz*.045+rz*offset,1.05,1.02,angle,true);
 if(p>.82){let px=wx-dx*.38+rx*offset,pz=wz-dz*.38+rz*offset;billboard('crystal_blue',px,.01,pz,.67,.73);light(px,.50,pz,.70,blue);}
 if(p>.37&&p<.57)billboard(p>.48?'mushroom_red':'mushroom_blue',wx-dx*.35+rx*offset,.01,wz-dz*.35+rz*offset,.56,.43);
 }
 // Arches have real mesh-backed side walls and an image-textured curved aperture.
 if(corridorZ && z%2===0){plane('arch_large',X,0,Z-S*.39,S*1.02,H,0,true);}
 if(corridorX && x%3===0){plane('arch_large',X-S*.39,0,Z,S*1.02,H,Math.PI/2,true);}
}
// Use the existing stone textures to model a small stair landing against a sealed wall.
// The traversable center stays flat; floor changes are explicit player actions.
 for(const [p,isExit] of [[floor.entry,false],[floor.exit,true]]){
  // B1 spawn has no usable entrance door or upward stairs; keep the ordinary stone wall.
  if(!isExit&&level===1)continue;
  const walls=dirs.map(([dx,dz])=>!open(p.x+dx,p.z+dz)),d=walls.indexOf(true);if(d<0)continue;
  const [dx,dz]=dirs[d],rx=-dz,rz=dx,X=p.x*S,Z=p.z*S;
  const point=(u,v,y)=>[X+rx*u+dx*v,y,Z+rz*u+dz*v];
  const boss=isExit&&!!activeBoss();
  if(boss){
   floor.doors.set(p.x+','+p.z,{x:p.x,z:p.z,dir:d,kind:'boss'});
   plane(p3Texture('door_boss')||'door_wood',X+dx*(S/2-.035),0,Z+dz*(S/2-.035),2.14,2.45,Math.atan2(dx,-dz),true);
  }else{
   for(let i=0;i<3;i++){const a=.50+i*.29,b=a+.29,y=.12*(i+1);
    quad('floor_plain',point(-.85,a,y),point(.85,a,y),point(.85,b,y),point(-.85,b,y),[0,1,0]);
    quad('wall_plain',point(-.85,a,y-.12),point(.85,a,y-.12),point(.85,a,y),point(-.85,a,y),[-dx,0,-dz]);
    for(const side of [-1,1])quad('wall_plain',point(side*.85,a,0),point(side*.85,b,0),point(side*.85,b,y),point(side*.85,a,y),[rx*side,0,rz*side]);
   }
   plane('arch_large',X+dx*(S/2-.03),0,Z+dz*(S/2-.03),S*.98,H,Math.atan2(dx,-dz),true);
  }
  light(X+dx*.85,1.65,Z+dz*.85,1.45,isExit?blue:warm);
 }
 // Real wall-aligned sealed doors. Opened alcoves contain a separately rendered chest.
 for(const d of floor.gates){const [dx,dz]=dirs[d.dir],X=d.x*S-dx*S*.5,Z=d.z*S-dz*S*.5;
  if(!d.unlocked)plane(p3Texture(doorArt(d))||'door_wood',X,0,Z,S*.97,H,Math.atan2(dx,-dz),true);
  else {plane('arch_large',X,0,Z,S*1.02,H,Math.atan2(dx,-dz),true);const a=p3Texture(chestArt(d));if(a)billboard(a,d.x*S+dx*.55,.02,d.z*S+dz*.55,1.10,.94);light(d.x*S,.7,d.z*S,.8,d.opened?warm:blue);}
 }
 for(const d of floor.hiddenRooms){if(!d.discovered)continue;const [dx,dz]=dirs[d.dir],X=d.x*S-dx*S*.5,Z=d.z*S-dz*S*.5;plane('arch_large',X,0,Z,S*1.02,H,Math.atan2(dx,-dz),true);const art=p3Texture(chestArt(d));if(art)billboard(art,d.x*S+dx*.55,.02,d.z*S+dz*.55,1.10,.94);light(d.x*S,.7,d.z*S,1.1,warm);}
 if(floor.merchant){const a=p3Texture('merchant'),p=floor.merchant,d=dirs.findIndex(([dx,dz])=>!open(p.x+dx,p.z+dz));if(a){const [dx,dz]=dirs[d<0?0:d];billboard(a,p.x*S+dx*.88,.02,p.z*S+dz*.88,1.34,1.55);}light(p.x*S,1.15,p.z*S,.85,warm);}
 for(const hint of floor.hints){const a=p3Texture('tablet');if(a)billboard(a,hint.x*S+.65,.02,hint.z*S+.45,.64,.64);}
 for(const trap of floor.traps){if(trap.triggered)continue;if(fallbackTextures.has('p3_'+trapArt(trap))&&!trap.discovered&&!['pit','spikes','teleport','back'].includes(trap.type))continue;const a=p3Texture(trapArt(trap));if(!a)continue;const X=trap.x*S,Z=trap.z*S;
  if(trap.type==='pit'||trap.type==='spikes'||trap.type==='teleport'||trap.type==='back')quad(a,[X-.65,.025,Z+.65],[X+.65,.025,Z+.65],[X+.65,.025,Z-.65],[X-.65,.025,Z-.65],[0,1,0],false,true);
  else {const dir=dirs.findIndex(([dx,dz])=>!open(trap.x+dx,trap.z+dz));if(dir>=0){const [dx,dz]=dirs[dir];plane(a,X+dx*(S/2-.05),.4,Z+dz*(S/2-.05),.9,1.05,Math.atan2(dx,-dz),true);}}
 }
}
const names=new Set(['floor_moss','floor_cracked','floor_plain','wall_plain','wall_moss','wall_cracked','lantern','ivy','crystal_blue','mushroom_red','mushroom_blue','arch_large','door_wood']);const textures={},artImages={},missingArt=[];let doorMapImage=null;
const optional=['merchant','door_locked','door_gate','door_magic','door_boss','chest_normal_closed','chest_normal_open','chest_rare_closed','chest_rare_open','chest_legend_closed','chest_legend_open','tablet','trap_arrow','trap_spikes','trap_boulder','trap_pit','trap_teleport'];
for(const name of optional)names.add('p3_'+name);
const assets=window.NyanAssets,assetPath=name=>name==='p3_merchant'?'assets/phase43/merchant.png':name.startsWith('p3_')?'assets/phase3/'+name.slice(3)+'.png':'assets/runtime/'+name+'.png';
 const fallbackTextures=new Set();
 function textureFallback(name,plainOnly=false){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');if(!x)throw Error('Canvas unavailable');
 if(/^(floor|wall)_/.test(name)){const group=name.split('_')[0];if(!plainOnly)for(const n of names)if(n.startsWith(group+'_')&&assets.image(assetPath(n)))return assets.image(assetPath(n));x.fillStyle=group==='floor'?'#8d8170':'#55516b';x.fillRect(0,0,128,128);x.strokeStyle=group==='floor'?'#51483f':'#aaa0a1';x.lineWidth=3;for(let y=0;y<128;y+=32)for(let i=-32;i<128;i+=64)x.strokeRect(i+(y%64?32:0),y,64,32);return c;}
 if(name==='arch_large'){x.strokeStyle='#ac9b87';x.lineWidth=13;x.beginPath();x.moveTo(7,128);x.lineTo(7,52);x.quadraticCurveTo(64,-25,121,52);x.lineTo(121,128);x.stroke();return c;}
 const labels={door_wood:'扉',p3_door_locked:'封',p3_door_gate:'封',p3_door_magic:'魔',p3_door_boss:'ボス',p3_merchant:'商店',p3_tablet:'石板',p3_trap_pit:'穴',p3_trap_spikes:'トゲ',p3_trap_teleport:'転移',p3_trap_arrow:'矢',p3_trap_boulder:'岩'};
 const label=labels[name]||(name.includes('chest')?(name.endsWith('_open')?'開封':'宝箱'):null);if(!label)return c;
 x.fillStyle=name.includes('trap')?'#754653':name.includes('door')?'#695142':'#8c6745';x.fillRect(8,8,112,112);x.strokeStyle='#ffe2a0';x.lineWidth=5;x.strokeRect(8,8,112,112);x.fillStyle='#fff4d4';x.font='bold '+(label.length>2?29:39)+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(label,64,64);return c;
 }
 function registerTexture(name,img){const t=gl.createTexture();if(!t)throw Error('WebGL texture allocation');try{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 if((w&(w-1))===0&&(h&(h-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL texture upload');
 if(textures[name])gl.deleteTexture(textures[name]);textures[name]=t;artImages[name]=img;if(name==='door_wood')doorMapImage=img;
 }catch(e){gl.deleteTexture(t);throw e;}}
 function installTexture(name,img=assets.image(assetPath(name))){if(img)try{registerTexture(name,img);fallbackTextures.delete(name);return;}catch(e){console.warn('[asset GPU]',name,e);}try{registerTexture(name,textureFallback(name));}catch{registerTexture(name,textureFallback(name,true));}fallbackTextures.add(name);}
 const acquired=new Map();let texturesInstalled=false;
 const requests=[...names].map(async n=>{await assets.load(assetPath(n),{priority:2});const img=assets.image(assetPath(n));if(!img)return;acquired.set(n,img);if(texturesInstalled){if(fallbackTextures.has(n))try{registerTexture(n,img);fallbackTextures.delete(n);refreshMissing();}catch(e){console.warn('[asset GPU]',n,e);}acquired.delete(n);}});
 let waitTimer;await Promise.race([Promise.all(requests),new Promise(r=>{waitTimer=setTimeout(r,25000);})]);clearTimeout(waitTimer);
 for(;;){try{for(const n of names)installTexture(n,acquired.get(n)||assets.image(assetPath(n)));break;}catch(e){console.warn('[asset GPU] initialization',e);await new Promise(resolve=>{loading.replaceChildren(document.createTextNode('描画素材を準備できませんでした。'));const retry=document.createElement('button');retry.type='button';retry.textContent='画面内で再試行';retry.onclick=()=>{retry.disabled=true;resolve();};const back=document.createElement('button');back.type='button';back.textContent='タイトルへ戻る（冒険開始前）';back.onclick=()=>location.reload();loading.append(retry,back);});}}
 texturesInstalled=true;acquired.clear();
 function refreshMissing(){missingArt.splice(0,missingArt.length,...fallbackTextures);}
 refreshMissing();
 let retryingTextures=false;async function retryTextures(){if(retryingTextures)return;retryingTextures=true;try{const targets=[...fallbackTextures];await assets.bounded(targets.map(assetPath),{priority:2},25000);for(const n of targets)if(assets.image(assetPath(n)))try{registerTexture(n,assets.image(assetPath(n)));fallbackTextures.delete(n);}catch(e){console.warn('[asset GPU]',n,e);}refreshMissing();if(!bossSession&&!player.dead&&!bossCompleted)rebuild();}finally{retryingTextures=false;}}
 addEventListener('online',()=>void retryTextures());
 
buildGeometry(); 
function uploadGeometry(){for(let b of batches.values()){b.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.data),gl.STATIC_DRAW);b.count=b.data.length/8;delete b.data;}}uploadGeometry();
const dynamic=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.clearColor(.20,.20,.30,1);gl.uniform1i(loc.tex,0);
function drawBuffer(buffer,count,name,sprite){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(let [k,size,offset] of [['pos',3,0],['uv',2,12],['norm',3,20]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,32,offset);}gl.bindTexture(gl.TEXTURE_2D,textures[name]);gl.uniform1f(loc.sprite,sprite?1:0);gl.drawArrays(gl.TRIANGLES,0,count);}
let state=restored?.state||{...spawn}, pose={x:state.x*S,z:state.z*S,yaw:state.dir*Math.PI/2},motion=null,bob=true,found=floor.found,held=null,holdTimeout=0,alertUntil=0, statusTimeout=0;
try{bob=(window.NyanCloudStorage||localStorage).getItem('nyan-dungeon-bob')!=='off';}catch{}
const key=(x,z)=>x+','+z, same=(a,b)=>a.x===b.x&&a.z===b.z;
let switching=false, mapLevel=level, mapZoom=1,mapX=0,mapY=0;
function updateFloorUI(){
 document.querySelector('.floor').textContent='B'+level+'F';
 document.querySelector('.version').textContent='PHASE 5 · B'+level+'F / '+config.floors;
 document.querySelector('.place small').textContent=config.label;
 const action=$('floorAction');
 const down=same(state,floor.exit),up=level>1&&same(state,floor.entry);
 const ev=nearEvent();action.hidden=player.dead||bossCompleted||!(down||up||ev&&ev.kind!=='merchant');const shop=$('merchantAction');shop.hidden=player.dead||bossCompleted||!AD.same(state,floor.merchant);
 action.textContent=down?(level===config.floors?'最深部の扉を調べる':MB.pending(run,mode,level)?'中ボスの扉を調べる':'階段を下りる'):up?'階段を上る':ev?.kind==='merchant'?'にゃんこ商店':ev?.kind==='gate'?'封印扉を調べる':ev?.kind==='chest'?(ev.data.opened?'開封済みの宝箱':'宝箱を開ける'):'石板を読む';
 updateHP();
}
function reveal(){
 A.visit(run,level,state.x,state.z);const secret=H38.at(floor,state);if(secret)secret.visited=true;
 found.add(key(state.x,state.z));const [dx,dz]=dirs[state.dir];
 for(let i=1;i<=2;i++){let x=state.x+dx*i,z=state.z+dz*i;if(!open(x,z))break;const d=lockedAt(x,z);if(d){d.discovered=true;break;}found.add(key(x,z));}
 for(const d of floor.gates)if(same(state,d.approach)||found.has(key(d.x,d.z)))d.discovered=true;
 for(const t of floor.traps)if(['pit','spikes','teleport','back'].includes(t.type)&&found.has(key(t.x,t.z)))t.discovered=true;
 updateFloorUI();drawMap($('map'));if($('largeMap'))drawMap($('largeMap'));prediction?.event('reveal');
}
function drawMap(c){
 const ctx=c.getContext('2d'),w=c.width,h=c.height,big=c.id==='largeMap',n=big?mapLevel:level,f=floors.get(n);if(!f)return;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#a18b69';ctx.fillRect(0,0,w,h);
 const g=f.grid,unit=Math.min((w-16)/g[0].length,(h-12)/g.length)*(big?mapZoom:1),ox=(w-g[0].length*unit)/2+(big?mapX:0),oy=(h-g.length*unit)/2+(big?mapY:0);
 ctx.strokeStyle='#887453';ctx.lineWidth=.6;
 for(let z=0;z<g.length;z++)for(let x=0;x<g[z].length;x++){
  ctx.strokeRect(ox+x*unit,oy+z*unit,unit,unit);
  if(f.found.has(key(x,z))){ctx.fillStyle='#d5d0c7';ctx.fillRect(ox+x*unit+.5,oy+z*unit+.5,unit-1,unit-1);}
 }
 for(const d of f.hiddenRooms||[]){if(!d.discovered)continue;for(const p of d.cells){ctx.strokeStyle='#f4ca68';ctx.lineWidth=Math.max(1,unit*.15);ctx.strokeRect(ox+p.x*unit+1,oy+p.z*unit+1,Math.max(1,unit-2),Math.max(1,unit-2));if(f.found.has(key(p.x,p.z))){ctx.fillStyle='#e6c478';ctx.fillRect(ox+p.x*unit+2,oy+p.z*unit+2,Math.max(1,unit-4),Math.max(1,unit-4));}}}
 // Draw the exact door locations used by the 3D renderer, but only after discovery.
 for(const door of f.doors.values()){
  if(!f.found.has(key(door.x,door.z)))continue;
  const [dx,dz]=dirs[door.dir],current=n===level&&same(state,door);
  const size=unit*(current?.80:.94),cx=ox+(door.x+.5+(current?dx*.26:0))*unit,cy=oy+(door.z+.5+(current?dz*.26:0))*unit;
  ctx.save();ctx.fillStyle=door.kind==='boss'?'#765099':door.kind==='entrance'?'#5c796a':'#533a30';
  ctx.fillRect(cx-size*.47,cy-size*.5,size*.94,size);
  ctx.strokeStyle=door.kind==='boss'?'#e8b4ff':door.kind==='entrance'?'#b3e1ad':'#ffe4a5';ctx.lineWidth=Math.max(.65,size*.075);
  ctx.strokeRect(cx-size*.44,cy-size*.47,size*.88,size*.94);
  const im=door.kind==='boss'?(artImages.p3_door_boss||doorMapImage):doorMapImage;if(im)ctx.drawImage(im,cx-size*.40,cy-size*.43,size*.80,size*.86);
  ctx.restore();
 }
 for(const [p,label] of [[f.entry,'↑'],[f.exit,'↓']]){
  if(n===1&&label==='↑')continue;
  if(!f.found.has(key(p.x,p.z))||f.doors.has(key(p.x,p.z)))continue;
  ctx.fillStyle='#725296';ctx.fillRect(ox+p.x*unit+1,oy+p.z*unit+1,Math.max(1,unit-2),Math.max(1,unit-2));
  ctx.fillStyle='#fff5d9';ctx.font='bold '+Math.max(7,Math.floor(unit*.78))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,ox+(p.x+.5)*unit,oy+(p.z+.5)*unit);
 }
 // Map glyphs preserve event status, and use the same approved art when installed.
 function mark(p,image,label,color){const cx=ox+(p.x+.5)*unit,cy=oy+(p.z+.5)*unit;ctx.save();ctx.fillStyle=color;ctx.fillRect(cx-unit*.46,cy-unit*.46,unit*.92,unit*.92);const im=artImages['p3_'+image];if(im){ctx.drawImage(im,cx-unit*.41,cy-unit*.41,unit*.82,unit*.82);if(['済','読','開','中'].includes(label)){ctx.fillStyle=color;ctx.fillRect(cx+unit*.06,cy+unit*.05,unit*.4,unit*.4);ctx.font='bold '+Math.max(5,Math.floor(unit*.40))+'px sans-serif';ctx.fillStyle='#fff5dc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,cx+unit*.26,cy+unit*.25);}}else{ctx.font='bold '+Math.max(6,Math.floor(unit*.74))+'px sans-serif';ctx.fillStyle='#fff5dc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,cx,cy);}ctx.restore();}
 for(const d of f.gates){if(!d.discovered)continue;if(d.unlocked&&f.found.has(key(d.x,d.z)))mark(d,chestArt(d),d.opened?'済':'宝',d.opened?'#738b68':'#b78a39');else mark(d,doorArt(d),d.unlocked?'開':'封',d.unlocked?'#738b68':'#9a526c');}
 for(const d of f.hiddenRooms||[])if(d.discovered&&f.found.has(key(d.x,d.z)))mark(d,chestArt(d),d.opened?'済':'宝',d.opened?'#a78a4a':'#e0b650');
 if(f.merchant&&f.found.has(key(f.merchant.x,f.merchant.z)))mark(f.merchant,'merchant','商','#856b42');
 if(MB.mid(mode,n)&&f.found.has(key(f.exit.x,f.exit.z)))mark(f.exit,'door_boss',MB.cleared(run,n)?'済':'中',MB.cleared(run,n)?'#738b68':'#9a526c');
 for(const h of f.hints)if(f.found.has(key(h.x,h.z)))mark(h,'tablet',h.discovered?'読':'碑',h.discovered?'#688a78':'#a28a50');
 for(const t of f.traps)if(t.discovered)mark(t,trapArt(t),t.triggered?'済':'罠',t.triggered?'#68736b':'#b4494e');
 if(n!==level)return;
 ctx.save();const hereDoor=f.doors.get(key(state.x,state.z)),away=hereDoor?dirs[hereDoor.dir]:[0,0];ctx.translate(ox+(state.x+.5-away[0]*.30)*unit,oy+(state.z+.5-away[1]*.30)*unit);if(hereDoor)ctx.scale(.62,.62);ctx.rotate(state.dir*Math.PI/2);ctx.beginPath();ctx.moveTo(0,-unit*.54);ctx.lineTo(unit*.43,unit*.37);ctx.lineTo(0,unit*.15);ctx.lineTo(-unit*.43,unit*.37);ctx.closePath();ctx.fillStyle='#ffd058';ctx.fill();ctx.strokeStyle='#a76a2b';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
}
// Three silent stair steps; swap geometry only after a fully black frame.
// Keep the existing movement, floor memory and destination rules.
let stairTravel=null;
const STAIR_BEAT=450, STAIR_RAMP=210, STAIR_BLACK_HOLD=220, STAIR_DARKNESS=[0,.33,.67,1];
function stairSample(elapsed){
 const beat=Math.max(0,Math.min(2,Math.floor(elapsed/STAIR_BEAT)));
 const within=Math.max(0,Math.min(STAIR_BEAT,elapsed-beat*STAIR_BEAT));
 const p=Math.min(1,within/STAIR_RAMP),ease=p*p*(3-2*p);
 return {opacity:STAIR_DARKNESS[beat]+(STAIR_DARKNESS[beat+1]-STAIR_DARKNESS[beat])*ease,step:beat+ease,bump:Math.sin(p*Math.PI)};
}
function changeFloor(n,fromAbove,landing=null){
 if(player.dead||switching||motion||n<1||n>config.floors)return false;
 if(n>level&&MB.pending(run,mode,level)){notify('中ボスを倒すまで下の階には進めないよ！');return false;}
 switching=true;prediction?.event('floor');stopHeld();A37?.se('stairs');$('floorAction').disabled=true;
 const curtain=$('floorFade');curtain.style.opacity='0';curtain.classList.add('active');
 stairTravel={n,fromAbove,landing,last:performance.now(),elapsed:0,blackElapsed:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,phase:'steps'};
 persist();return true;
}
function tickStairs(t){
 const s=stairTravel;if(!s)return {y:0,pitch:0,walk:0};
 const curtain=$('floorFade');
 // Cap the visual clock after dropped frames so the three beats cannot be skipped.
 const dt=Math.min(80,Math.max(0,t-s.last));s.last=t;
 if(s.phase==='steps'){
  s.elapsed+=dt;const q=stairSample(s.elapsed);
  if(s.elapsed>=STAIR_BEAT*2+STAIR_RAMP){curtain.style.opacity='1';s.phase='black';return {y:0,pitch:0,walk:0};}
  curtain.style.opacity=String(q.opacity);
  const sign=s.fromAbove?-1:1;
  return bob&&!s.reduced?{y:sign*(q.step*.036+q.bump*.012),pitch:sign*.035*q.bump,walk:q.bump*.65}:{y:0,pitch:0,walk:0};
 }
 if(s.phase==='black'){
  s.blackElapsed+=dt;if(s.blackElapsed<STAIR_BLACK_HOLD)return {y:0,pitch:0,walk:0};
  try{
   const next=floorAt(s.n);level=s.n;floor=next;GRID=next.grid;spawn={...next.entry};found=next.found;
   state={...(s.landing|| (s.fromAbove?next.entry:next.exit))};pose={x:state.x*S,z:state.z*S,yaw:state.dir*Math.PI/2};
   buildGeometry();uploadGeometry();mapLevel=level;mapZoom=1;mapX=mapY=0;reveal();prefetchBoss();
  }catch(err){console.error(err);$('loading').hidden=false;$('loading').textContent='階層の読み込みに失敗しました: '+err.message;s.failed=true;}
  // Let the renderer draw the destination for one full frame behind the curtain.
  s.phase='reveal';if(!s.failed)persist();return {y:0,pitch:0,walk:0};
 }
 curtain.classList.remove('active');curtain.style.opacity='0';stairTravel=null;switching=false;$('floorAction').disabled=false;prediction?.event('floor-ready');
 if(!s.failed)notify('地下'+level+'階に到着！');
 return {y:0,pitch:0,walk:0};
}
function useFloor(){if(saveFailed||bossSession||bossCompleted||$('adventureGuide').open)return;
 if(player.dead||battle||switching||motion||$('panel').open||($('p36Collection').open||$('p37Audio').open)||(collapse||performance.now()<fxUntil))return;
 if(same(state,floor.exit)){
  const guard=V.exitGuard(floor,state,roam);if(guard&&triggerEnemy(guard))return;
  if(activeBoss()){bossPreparation();return;}
  changeFloor(level+1,true);
 }else if(level>1&&same(state,floor.entry))changeFloor(level-1,false);else if(AD.same(state,floor.merchant))merchantPanel();else interact();
}
$('floorAction').addEventListener('click',useFloor);$('merchantAction').onclick=()=>merchantPanel();
function setupLargeMap(){
 const c=$('largeMap'),select=$('mapFloorSelect');
 mapLevel=level;mapZoom=1;mapX=mapY=0;
 for(const n of [...floors.keys()].sort((a,b)=>a-b)){const o=document.createElement('option');o.value=n;o.textContent='B'+n+'F'+(n===level?'（現在）':'');select.appendChild(o);}
 select.value=String(level);
 const update=()=>{mapZoom=Math.max(1,Math.min(5,mapZoom));const limit=c.width*(mapZoom-1)/2;mapX=Math.max(-limit,Math.min(limit,mapX));mapY=Math.max(-limit,Math.min(limit,mapY));drawMap(c);$('mapZoomValue').textContent=Math.round(mapZoom*100)+'%';};
 select.onchange=()=>{mapLevel=Number(select.value);mapZoom=1;mapX=mapY=0;update();};
 $('mapPlus').onclick=()=>{mapZoom*=1.35;update();};$('mapMinus').onclick=()=>{mapZoom/=1.35;update();};$('mapFit').onclick=()=>{mapZoom=1;mapX=mapY=0;update();};
 c.addEventListener('wheel',e=>{e.preventDefault();mapZoom*=e.deltaY<0?1.15:1/1.15;update();},{passive:false});
 const pointers=new Map(),xy=e=>{const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
 c.addEventListener('pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,xy(e));});
 c.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();const old=[...pointers.values()],p=xy(e);pointers.set(e.pointerId,p);const now=[...pointers.values()];
 if(now.length===1){mapX+=now[0].x-old[0].x;mapY+=now[0].y-old[0].y;}
 if(now.length===2){const dist=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),d=dist(old);if(d>1)mapZoom*=dist(now)/d;mapX+=(now[0].x+now[1].x-old[0].x-old[1].x)/2;mapY+=(now[0].y+now[1].y-old[0].y-old[1].y)/2;}update();});
 for(const e of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(e,ev=>pointers.delete(ev.pointerId));update();
}
function notify(s){$('status').textContent=s;$('status').classList.add('show');clearTimeout(statusTimeout);statusTimeout=setTimeout(()=>$('status').classList.remove('show'),1350);}
function move(action){if(saveFailed||bossSession||bossCompleted||$('adventureGuide').open)return;if(player.dead||battle||(collapse||performance.now()<fxUntil)||switching||motion||$('panel').open||($('p36Collection').open||$('p37Audio').open))return false;let t=performance.now(),to={...pose},next={...state};if(action==='left'||action==='right'){let sign=action==='left'?-1:1;next.dir=(state.dir+sign+4)%4;to.yaw+=sign*Math.PI/2;}else{let [dx,dz]=dirs[state.dir];let sign=action==='back'?-1:1;next.x+=dx*sign;next.z+=dz*sign;if(!open(next.x,next.z)){const hidden=H38.collision(floor,state,next);if(hidden){startCollapse(hidden,action);return false;}notify('石壁があるよ');alertUntil=t+420;return false;}const gate=lockedAt(next.x,next.z);if(gate){gate.discovered=true;stopHeld();reveal();persist();notify('封印扉だ。調べてみよう！');return false;}to.x=next.x*S;to.z=next.z*S;}motion={from:{...pose},to,next,start:t,duration:action==='left'||action==='right'?230:340,walk:action==='forward'||action==='back'};return true;}
function reset(){if(bossSession||bossCompleted||$('adventureGuide').open)return;if(player.dead||battle||switching||(collapse||performance.now()<fxUntil))return;stopHeld();state={...spawn};pose={x:spawn.x*S,z:spawn.z*S,yaw:spawn.dir*Math.PI/2};motion=null;reveal();persist();prediction?.event('reset');notify('この階の入口に戻ったよ');}
// Prevent native iOS Safari image callouts, text selection and dragging inside the game.
const gameRoot=$('game');
for(const event of ['contextmenu','selectstart','dragstart']){
 gameRoot.addEventListener(event,e=>e.preventDefault(),{capture:true});
}
function stopHeld(){held=null;clearTimeout(holdTimeout);document.querySelectorAll('.controls button').forEach(b=>b.classList.remove('active'));}
function beginHeld(action){if(bossSession||bossCompleted||$('adventureGuide').open)return;if(player.dead||battle||switching||(collapse||performance.now()<fxUntil)||held===action)return;stopHeld();held=action;move(action);if(held!==action)return;document.querySelector(`[data-move="${action}"]`)?.classList.add('active');const again=()=>{if(held!==action)return;move(action);holdTimeout=setTimeout(again,80);};holdTimeout=setTimeout(again,380);}
const keys={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};addEventListener('keydown',e=>{if(bossSession||bossCompleted||$('adventureGuide').open)return;let action=keys[e.key]||keys[e.key.toLowerCase()];if(e.key.toLowerCase()==='e'&&!$('panel').open){e.preventDefault();if(!e.repeat)useFloor();return;}if(!action||$('panel').open||($('p36Collection').open||$('p37Audio').open)||switching)return;e.preventDefault();if(!e.repeat)beginHeld(action);});addEventListener('keyup',e=>{let action=keys[e.key]||keys[e.key.toLowerCase()];if(held===action)stopHeld();});addEventListener('blur',stopHeld);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHeld();});
document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);beginHeld(b.dataset.move);});for(let event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,stopHeld);b.addEventListener('click',e=>{if(e.detail===0)move(b.dataset.move);});});
function showPanel(type){if(saveFailed||bossSession||bossCompleted||$('adventureGuide').open)return;if(player.dead||battle||motion||switching||($('p36Collection').open||$('p37Audio').open)||(collapse||performance.now()<fxUntil))return;stopHeld();A37?.se('menu');if(type==='bag'||type==='equip'){U.inventory(player,type,()=>{persist();updateHP();});return;}if(type==='journal'){U.journal(floors);return;}let dialog=$('panel'),body=$('panelBody');$('panelTitle').textContent={bag:'もちもの',equip:'そうび',menu:'メニュー',map:'探索地図',returnTitle:'タイトルへ戻る'}[type];if(type==='map'){body.innerHTML='<div class="map-tools"><label for="mapFloorSelect">階層</label><select id="mapFloorSelect"></select></div><canvas id="largeMap" width="300" height="300"></canvas><div class="map-tools map-zoom"><button id="mapMinus" type="button">−</button><span id="mapZoomValue">100%</span><button id="mapPlus" type="button">＋</button><button id="mapFit" type="button">全体</button></div><p>灰色：探索済み　紫の矢印：階段<br>扉：最深部　封：未解決　開：解決済<br>宝：宝箱　碑／読：石板　商：にゃんこ商店　赤：罠　済：解除・開封済<br>ドラッグ・ピンチで地図を操作</p>';setupLargeMap();}else if(type==='menu'){body.innerHTML='<label>視点・耳の揺れ <input type="checkbox" id="bobCheck"></label><button id="reset">この階の入口に戻る</button><button id="p37GameAudio" type="button">サウンド設定</button><button id="retryExploreAssets" type="button">素材を再読み込み</button><button id="p43GameGuide" type="button">遊び方</button><button id="p3Journal" type="button">探索手帳</button><button id="p36GameCollection" type="button">肉球メダル</button><button id="spectateToggle" type="button">観戦公開</button><p id="spectateHelp">登録済みプレイヤーのみ。初期OFF。</p><small>冒険は端末内に自動保存されています。</small><button id="returnTitle" type="button">タイトルへ戻る</button><p>探索 Phase 5 · OPEN BETA<br>HP50％未満の奇襲は致命的。<br>最深部でボス戦へ。</p>';$('bobCheck').checked=bob;$('bobCheck').onchange=e=>{bob=e.target.checked;try{(window.NyanCloudStorage||localStorage).setItem('nyan-dungeon-bob',bob?'on':'off');}catch{}};$('reset').onclick=()=>{dialog.close();reset();};$('p37GameAudio').onclick=()=>{dialog.close();window.NyanAudioUI.open();};$('retryExploreAssets').onclick=async()=>{const b=$('retryExploreAssets');b.disabled=true;b.textContent='素材を確認中…';await retryTextures();window.NyanRetryUIAssets?.();if(b.isConnected){b.disabled=false;b.textContent=fallbackTextures.size?'素材を再読み込み（代替表示 '+fallbackTextures.size+'件）':'素材の確認完了';}};$('p43GameGuide').onclick=()=>{stopHeld();window.NyanAdventureGuide.open();};$('p3Journal').onclick=()=>showPanel('journal');$('p36GameCollection').onclick=()=>{dialog.close();window.NyanProgressUI.open();};const pub=$('spectateToggle');pub.textContent=portal?.enabled?'観戦公開をOFF':'観戦公開をON';pub.disabled=!run.portalUid;pub.onclick=async()=>{pub.disabled=true;const ok=await portal.setPublic(!portal.enabled,publicExplore());if(pub.isConnected){pub.textContent=ok?'観戦公開をOFF':'観戦公開をON';pub.disabled=false;$('spectateHelp').textContent=ok?'公開中。いつでも停止できます。':'公開OFF（共通ID・通信状態を確認）';}};$('returnTitle').onclick=()=>showPanel('returnTitle');}else if(type==='returnTitle'){body.innerHTML='<p>タイトルへ戻りますか？</p><p class="return-title-warning">現在の冒険を保存して中断します。タイトルから再開できます。</p><div class="return-title-actions"><button id="cancelReturnTitle" type="button">キャンセル</button><button id="confirmReturnTitle" type="button">タイトルへ戻ります</button></div>';$('cancelReturnTitle').onclick=()=>showPanel('menu');$('confirmReturnTitle').onclick=()=>{const confirm=$('confirmReturnTitle');if(confirm.disabled)return;confirm.disabled=true;$('cancelReturnTitle').disabled=true;stopHeld();persist();void portal?.stop();prediction?.event('title');prediction?.dispose();A37?.end();window.location.reload();};}else body.innerHTML='<p>探索試作ではまだ獲得・装備機能はありません。Phase 3 で実装予定です。</p>';if(!dialog.open)dialog.showModal();if(type==='returnTitle')$('cancelReturnTitle').focus({preventScroll:true});}
$('closePanel').onclick=()=>{if(!bossCompleted)$('panel').close();};$('panel').addEventListener('cancel',e=>{if(bossCompleted)e.preventDefault();});$('panel').addEventListener('close',()=>{if(pendingBoss&&!bossSession&&!bossCompleted){pendingBoss=null;persist();}});$('mapButton').onclick=()=>showPanel('map');document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>showPanel(b.dataset.panel));
// Phase 3 event interaction. State is owned by the generated floor, never regenerated on UI reopen.
let fxUntil=0,shakeUntil=0,fxTimer=0,battle=null,collapse=null;

// Phase 4.2: a same-origin child shares the actual in-memory player, not a debug copy.
let bossSession=null,bossCompleted=false,bossFrame=null,victory=restored?.victory||null,pendingBoss=restored?.boss&&!restored.boss.terminal?restored.boss:null,saveReady=false,saveFailed=false,failedSnapshot=null;
 function retrySave(){if(!saveFailed||!failedSnapshot)return false;try{saves.write(failedSnapshot);location.reload();return true;}catch(e){return false;}}
 function saveWarning(err){saveFailed=true;stopHeld();$('loading').hidden=false;$('loading').replaceChildren(document.createTextNode('保存に失敗したため冒険を停止しました。保存領域を確認して再試行してください。 '+err.message));const retry=document.createElement('button');retry.type='button';retry.textContent='現在の冒険を再保存';retry.onclick=()=>{if(!retrySave())notify('再保存できません。保存領域をご確認ください。');};$('loading').append(retry);}
 function publicExplore(){return Public.publicExplore({mode,level,total:config.floors,state,found,floor,hp:player.hp,maxHp:I.stats(player).maxHp,encounter:battle});}
 function persist(){if(!saveReady)return true;if(saveFailed)throw Error('保存停止中');let candidate=null;try{if(run.abandoned){candidate={status:'dead',mode,runId:run.runId,portalUid:run.portalUid,highestFloor:run.highestFloor};saves.write(candidate);if(run.portalUid)void portal?.record(run.runId,mode,run.highestFloor,run.portalUid);void portal?.stop();return true;}const pendingBattle=battle?{type:battle.type,fatal:!!battle.fatal,enemyId:battle.enemy?.id||null}:null;const pendingStair=stairTravel&&stairTravel.phase!=='reveal'?{n:stairTravel.n,fromAbove:stairTravel.fromAbove,landing:stairTravel.landing}:null;const boss=bossSession?{mode:bossSession.mode,floor:bossSession.floor,mid:bossSession.mid,seed:bossSession.seed,started:bossSession.started,terminal:bossSession.terminal}:pendingBoss;run.highestFloor=Math.max(run.highestFloor,level);candidate={status:victory?'finished':'active',mode,level,player,run,planned,floors,floorSeeds,roam,state,pendingBattle,pendingStair,boss,victory};saves.write(candidate);if(run.portalUid)void portal?.record(run.runId,mode,run.highestFloor,run.portalUid);if(!victory&&!bossSession&&portal?.enabled)portal.push(publicExplore());return true;}catch(e){try{failedSnapshot=candidate?window.NyanSave.unpack(window.NyanSave.pack(candidate)):null;}catch{}saveWarning(e);throw e;}}
 function awardVictory(){const st=window.nyanProgressStore,before=A.MODES.filter(k=>A.unlocked(st.data,k));if(!victory)return null;let result=A.complete(st,victory.snapshot);if(!st.writable)throw Error('クリア記録を保存できません。');if(result)victory.result={outcome:'won',result,newUnlock:(result.unlocked||[]).filter(k=>!before.includes(k))};return victory.result||{outcome:'won',result:null,newUnlock:[]};}
const BC=window.NyanBossConfig;
function merchantPanel(){
 if(saveFailed||player.dead||bossSession||bossCompleted||battle||motion||switching||collapse||performance.now()<fxUntil||$('adventureGuide').open||!AD.same(state,floor.merchant))return;
 stopHeld();const dialog=$('panel'),body=$('panelBody');$('panelTitle').textContent='にゃんこ商店';body.replaceChildren();
 const top=document.createElement('div');top.className='merchant-intro';const img=document.createElement('img');img.alt='猫商人';assets.bind(img,'assets/phase43/merchant.png',{label:'商店'});const speech=document.createElement('div');speech.textContent='お疲れさまにゃ！ いらない装備、お薬と交換するにゃ？';top.append(img,speech);body.append(top);
 const info=document.createElement('p');info.textContent='通常 → 薬草1個　レア → HP回復薬（小）1個　伝説 → HP回復薬（大）2個。装備中の1個は交換できません。';body.append(info);
 const stock=document.createElement('p');stock.className='merchant-stock';stock.textContent=['herb','hp_small','hp_large','full_heal'].map(id=>I.ITEMS[id].name+' ×'+(player.inventory[id]||0)).join('　');body.append(stock);
 const list=document.createElement('div');list.className='merchant-list';let n=0;for(const [id,count] of Object.entries(player.inventory)){const d=I.ITEMS[id],r=d&&AD.RATE[d.rarity];if(!r||!Object.hasOwn(I.SLOTS,d.type)||count<1)continue;n++;const row=document.createElement('article');const art=document.createElement('img');art.src=d.image;art.alt='';const text=document.createElement('div');text.textContent=d.name+' ×'+count+' / '+I.RARITY[d.rarity]+' / 交換可能 '+AD.spare(player,id,I)+'個';const reward=document.createElement('small');reward.textContent='→ '+I.ITEMS[r.id].name+' ×'+r.count;text.append(reward);const btn=document.createElement('button');btn.type='button';btn.textContent='交換';btn.disabled=AD.spare(player,id,I)<1;btn.onclick=()=>{if(!dialog.open||btn.disabled||!body.contains(btn))return;const confirm=document.createElement('div');confirm.className='merchant-confirm';const q=document.createElement('p');q.textContent=d.name+' 1個を '+I.ITEMS[r.id].name+' '+r.count+'個に交換しますか？';const yes=document.createElement('button'),no=document.createElement('button');yes.textContent='交換する';no.textContent='やめる';yes.type=no.type='button';btn.disabled=true;yes.onclick=()=>{if(yes.disabled||!dialog.open||!body.contains(yes)||!AD.same(state,floor.merchant))return;yes.disabled=true;const result=AD.exchange(player,id,I);persist();merchantPanel();if(result){A37?.se('chest');notify(I.ITEMS[result.id].name+' ×'+result.count+' と交換したにゃ！');}};no.onclick=()=>merchantPanel();confirm.append(q,yes,no);list.replaceChildren(confirm);};row.append(art,text,btn);list.append(row);}
 if(!n){const empty=document.createElement('p');empty.textContent='交換できる装備を集めて、また来てにゃ！';list.append(empty);}body.append(list);const leave=document.createElement('button');leave.type='button';leave.textContent='探索に戻る';leave.onclick=()=>dialog.close();body.append(leave);if(!dialog.open)dialog.showModal();
}
let lootTimer=0;
function showLoot(id){const el=$('lootToast'),im=$('lootArt');im.src=I.ITEMS[id].image;$('lootText').textContent=I.ITEMS[id].name+' ×1 獲得！';el.hidden=false;clearTimeout(lootTimer);lootTimer=setTimeout(()=>{el.hidden=true;},1700);}
function showVictory(result){
 void portal?.stop();stopHeld();A37?.end();$('merchantAction').hidden=true;$('floorAction').hidden=true;const d=$('victory43'),medals=$('victoryMedals');$('victoryName').textContent=BC.get(mode).name+' 討伐成功！';$('victoryDifficulty').textContent=config.label+' クリア / ボス敗北 '+run.bossDeaths+'回';
 const added=result.result?.added||[];medals.replaceChildren();if(!added.length){const p=document.createElement('p');p.textContent='今回の新規メダルはありません。';medals.append(p);}for(const id of added){const m=A.MEDALS.find(x=>x[0]===id);if(!m)continue;const item=document.createElement('span');item.className='victory-medal';item.textContent=m[1];medals.append(item);}
 $('victoryUnlock').textContent=result.newUnlock?.length?result.newUnlock.map(k=>A.LABELS[A.MODES.indexOf(k)]).join('・')+' 解放！':'';
 $('victorySave').textContent=!window.nyanProgressStore.writable?'保存領域を利用できません。':result.result?'クリア記録を反映しました。':'実績の記録条件を確認してください。';
 $('victoryCollection').onclick=()=>window.NyanProgressUI.open(result.result);$('victoryTitle').onclick=async()=>{if($('victoryTitle').disabled)return;$('victoryTitle').disabled=true;try{persist();const cloud=window.NyanCloudStorage;if(cloud){await cloud.flushAll(true);if(!cloud.isConfirmed('records')||!cloud.isConfirmed('adventure')){ $('victorySave').textContent='クリア記録を端末に保持しました。クラウド確定後に冒険を終了できます。';$('victoryTitle').disabled=false;return;}}saves.discard();if(cloud)await cloud.flushAll(true);void portal?.stop();A37?.end();location.reload();}catch(e){$('victorySave').textContent='保存を確認できません。再試行してください。';$('victoryTitle').disabled=false;}};if(!d.open)d.showModal();
}
$('victory43').addEventListener('cancel',e=>e.preventDefault());

function bossPreparation(){
 if(player.dead||bossSession||bossCompleted||battle||switching||motion||!activeBoss()||!same(state,floor.exit))return;
 prediction?.event('boss-preparation');stopHeld();const bk=activeBoss(),b=BC.get(bk),dialog=$('panel'),body=$('panelBody'),s=I.stats(player),remaining=Number.isFinite(b.limit)?MB.remaining(run,level,b.limit):'無制限';
 $('panelTitle').textContent=MB.mid(mode,level)?'中ボス戦 準備':'ボス戦 最終準備';
 body.replaceChildren();
 const intro=document.createElement('section');intro.className='boss42-intro';const im=document.createElement('img');im.alt=b.name;assets.bind(im,BC.art(bk,'idle'),{label:b.name});const title=document.createElement('h3');title.textContent=b.name;const line=document.createElement('p');line.textContent=b.line;intro.append(im,title,line);body.append(intro);
 const stats=document.createElement('p');stats.className='boss42-stats';stats.textContent='HP '+player.hp+'/'+s.maxHp+'　攻撃 '+s.attack+'　防御 '+s.defense+'　残り挑戦 '+remaining;body.append(stats);
 const gear=document.createElement('section');gear.className='boss42-fields';for(const [slot,label] of Object.entries(I.SLOTS)){const l=document.createElement('label');l.textContent=label;const sel=document.createElement('select');const none=document.createElement('option');none.value='';none.textContent='なし';sel.append(none);for(const [id,count] of Object.entries(player.inventory)){if(count>0&&I.ITEMS[id]?.type===slot){const o=document.createElement('option');o.value=id;o.textContent=I.ITEMS[id].name;sel.append(o);}}sel.value=player.equipment[slot]||'';sel.onchange=()=>{if(sel.value)I.equip(player,sel.value);else I.unequip(player,slot);persist();updateHP();bossPreparation();};l.append(sel);gear.append(l);}body.append(gear);
 const items=document.createElement('section');items.className='boss42-potions';for(const id of ['herb','hp_small','hp_large','full_heal']){const d=I.ITEMS[id],count=player.inventory[id]||0,bt=document.createElement('button');bt.type='button';bt.disabled=!count||player.hp>=s.maxHp;const img=document.createElement('img');img.src=d.image;img.alt='';const label=document.createElement('span');label.textContent=d.name+' ×'+count;bt.append(img,label);bt.onclick=()=>{if(I.heal(player,id)){A37?.se('heal');persist();updateHP();bossPreparation();}};items.append(bt);}body.append(items);
 const help=document.createElement('p');help.textContent='赤：攻撃（D）／青：防御（F）／黄：必殺（J）／緑：回復（K）。スマホはタップ。必殺ゲージ100％で絶対命中。初回は現在HPで挑戦します。'+(b.guard?' このボスは通常攻撃を防御・回避します。':'');body.append(help);
 const start=document.createElement('button');start.type='button';start.className='boss42-start';start.textContent='ボス戦へ進む';start.disabled=remaining===0;start.onclick=launchBoss;const back=document.createElement('button');back.type='button';back.textContent='探索に戻る';back.onclick=()=>{pendingBoss=null;persist();dialog.close();};body.append(start,back);if(floor.merchant){const shop=document.createElement('button');shop.type='button';shop.textContent='にゃんこ商店へ（交換）';shop.onclick=()=>{dialog.close();if(AD.same(state,floor.merchant))merchantPanel();else notify('近くの商人マスへ移動してね！');};if(AD.same(state,floor.merchant))body.append(shop);}if(!dialog.open)dialog.showModal();
}
function launchBoss(){
 if(saveFailed||bossSession||bossCompleted||player.dead||!activeBoss()||!same(state,floor.exit)||MB.remaining(run,level,BC.get(activeBoss()).limit)===0)return;
 stopHeld();pendingBoss=null;if($('panel').open)$('panel').close();A37?.end();
 const token=Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');
 bossSession={token,mode:activeBoss(),floor:level,mid:!!MB.mid(mode,level),player,seed:(floorSeeds.get(level)^Math.imul(run.bossDeaths+1,0x9e3779b1))>>>0,claimed:false,ready:false,started:false,terminal:null,watchdog:null};const f=document.createElement('iframe');f.id='boss42Frame';f.title=BC.get(bossSession.mode).name+' 戦闘';f.allow='autoplay';f.src='boss-debug.html?v=5-4&integrated='+encodeURIComponent(token);bossFrame=f;persist();prediction?.event('boss-enter');document.body.append(f);f.focus();bossSession.watchdog=setTimeout(()=>{if(bossSession?.token===token&&!bossSession.ready){returnFromBoss();notify('戦闘画面の読み込みに失敗しました。もう一度お試しください。');}},20000);
}
function validBoss(w,t){return bossSession&&bossFrame&&bossFrame.contentWindow===w&&bossSession.token===t;}
function resolveBoss(outcome){
 const s=bossSession;if(!s||!s.started||s.terminal)return false;
 if(outcome==='won'){
  if(player.hp<=0)return false;
  if(s.mid){const rewards=MB.win(run,mode,s.floor,player,I,V,floorSeeds.get(s.floor));if(!rewards)return false;s.terminal={outcome,mid:true,rewards,checkpoint:run.checkpoint};}
  else{bossCompleted=true;MB.record(run,s.floor).cleared=true;victory={snapshot:victorySnapshot(true),result:null};s.terminal={outcome:'won'};persist();s.terminal=awardVictory();window.NyanProgressUI.refresh();}
 }else{const loss=MB.lose(run,s.floor,BC.get(s.mode).limit);s.terminal={outcome:'lost',...loss,revived:0};if(!loss.wipe&&!loss.checkpoint){s.terminal.revived=AD.reviveRun(floors,level,state,run);V.rest(floor,roam);}}
 persist();return true;
}
function restoreCheckpoint(){
 let fresh;do{fresh=H38.prepare(crypto.getRandomValues(new Uint32Array(1))[0],mode,maze,E,V);}while([...floorSeeds.values()].includes(fresh.seed));
 const n=MB.resetAfter(run,planned,floors,floorSeeds,fresh,player,I);
 level=n;floor=floorAt(n);GRID=floor.grid;spawn={...floor.entry};found=floor.found;state={...spawn};pose={x:state.x*S,z:state.z*S,yaw:state.dir*Math.PI/2};
 motion=null;stairTravel=null;switching=false;mapLevel=n;mapZoom=1;mapX=mapY=0;fxUntil=0;shakeUntil=0;alertUntil=0;collapse=null;
 clearTimeout(lootTimer);clearTimeout(fxTimer);$('lootToast').hidden=true;$('p3Fx').className='';$('p3Fx').innerHTML='';$('p38Collapse').className='p38-collapse';$('floorFade').classList.remove('active');$('floorFade').style.opacity='0';$('floorAction').disabled=false;
 const revived=AD.reviveRun(floors,level,state,run);V.rest(floor,roam);rebuild();prediction?.event('checkpoint');return revived;
 }
 function midVictory(result,bk){
 const dialog=$('panel'),body=$('panelBody');$('panelTitle').textContent='中ボス討伐成功！';body.replaceChildren();
 const banner=document.createElement('section');banner.className='boss42-intro';const im=document.createElement('img');im.src=BC.art(bk,'defeat');im.alt='';const h=document.createElement('h3');h.textContent=BC.get(bk).name+' 討伐成功！';banner.append(im,h);body.append(banner);
 const p=document.createElement('p');p.textContent='B'+result.checkpoint+'F チェックポイント確定！ 次の階層が解放されました。残りHP '+player.hp+' / '+I.stats(player).maxHp;body.append(p);
 const list=document.createElement('div');list.className='merchant-list';for(const [id,count] of Object.entries(result.rewards)){const d=I.ITEMS[id],row=document.createElement('article'),art=document.createElement('img'),label=document.createElement('b');art.src=d.image;art.alt='';label.textContent=d.name+' ×'+count;row.append(art,label);list.append(row);}body.append(list);
 const next=document.createElement('button');next.type='button';next.textContent='探索を続ける';next.onclick=()=>dialog.close();body.append(next);if(!dialog.open)dialog.showModal();
 }
 function returnFromBoss(){
 const s=bossSession;if(!s)return;const result=s.terminal;clearTimeout(s.watchdog);bossSession=null;pendingBoss=null;const f=bossFrame;bossFrame=null;if(f)f.remove();
 if(result?.wipe){death('ボス戦で3回敗北した。冒険の記録は失われた。');return;}
 if(result?.outcome==='lost'){player.dead=false;player.hp=I.stats(player).maxHp;if(result.checkpoint)result.revived=restoreCheckpoint();}
 if(result?.mid)rebuild();prediction?.event(result?.outcome||'boss-return');
 try{const a=JSON.parse((window.NyanCloudStorage||localStorage).getItem('nyan-dungeon-audio-v1'));if(a)A37?.set(a);}catch{}updateHP();reveal();persist();if(!result||result.outcome==='lost'||result.mid)A37?.bgm('explore');
 if(!result){bossPreparation();return;}
 if(result.outcome==='won'){if(result.mid)midVictory(result,s.mode);else{void portal?.stop();showVictory(result);}return;}
 const dialog=$('panel'),body=$('panelBody');$('panelTitle').textContent=result.checkpoint?'チェックポイントから再挑戦':'再挑戦できます';body.replaceChildren();const title=document.createElement('h3');title.textContent=BC.get(s.mode).name+' に敗北した…';body.append(title);
 const p=document.createElement('p');p.textContent=result.checkpoint?'B'+result.checkpoint+'F までの探索記録を保全。B'+level+'F 以降を再生成しました。装備・所持品は引き継がれます。薬草最低3個、HP全回復、未討伐ボスの挑戦権3回。全階層の雑魚が復活しました。累積敗北 '+run.bossDeaths+'回。':'死亡 '+run.bossDeaths+'回 / 残り挑戦 '+(Number.isFinite(result.remaining)?result.remaining:'無制限')+'。HPは全回復しました。消費した回復アイテムは戻りません。雑魚 '+result.revived+'体が全階層で復活しました！ 探索で物資を補充できます。';body.append(p);
 if(!result.checkpoint){const retry=document.createElement('button');retry.type='button';retry.textContent='再挑戦の準備';retry.onclick=bossPreparation;body.append(retry);}const back=document.createElement('button');back.type='button';back.textContent=result.checkpoint?'チェックポイントから探索を再開':'探索を続ける';back.onclick=()=>dialog.close();body.append(back);
 if(!dialog.open)dialog.showModal();
}
window.NyanBossHost={
 claim(w,t){if(!validBoss(w,t))return null;if(bossSession.terminal){setTimeout(()=>{if(validBoss(w,t))returnFromBoss();},0);return null;}if(bossSession.claimed&&bossSession.started){bossSession.started=false;bossSession.ready=false;persist();}bossSession.claimed=true;return {mode:bossSession.mode,player,seed:bossSession.seed,runId:run.runId,bossDeaths:run.bossDeaths};},
 ready(w,t){if(!validBoss(w,t))return false;bossSession.ready=true;clearTimeout(bossSession.watchdog);return true;},
 started(w,t){if(!validBoss(w,t)||!bossSession.ready||bossSession.started||bossSession.terminal)return false;bossSession.started=true;persist();return true;},
 sync(w,t,s){if(!validBoss(w,t)||!bossSession.started||bossSession.terminal||!s||s.hp!==player.hp)return false;if(player.hp>0&&s.bossHP>0){const k=JSON.stringify([player.hp,player.inventory,player.history]);if(bossSession.lastSaved!==k){persist();bossSession.lastSaved=k;}}return true;},
 retrySave(w,t){if(!validBoss(w,t))return false;if(saveFailed)return retrySave();if(victory){location.reload();return true;}return false;},
 frame(w,t,s){if(!validBoss(w,t)||!portal?.enabled||!s)return;portal.push(Public.publicBoss({mode,level,total:config.floors,boss:bossSession.mode,state:s}));},
 finish(w,t,kind,s){if(!validBoss(w,t)||!s||s.phase!==kind||!['won','lost'].includes(kind)||kind==='won'&&s.bossHP!==0||kind==='lost'&&s.hp!==0)return false;return resolveBoss(kind);},
 leave(w,t){if(!validBoss(w,t))return false;if(bossSession.started&&!bossSession.terminal)resolveBoss('lost');returnFromBoss();return true;}
};

let deathReason='';
function updateHP(){const s=I.stats(player),danger=!player.dead&&player.hp*2<s.maxHp;document.querySelector('.hp-label b').textContent=player.hp+' / '+s.maxHp;document.querySelector('.hp-track div').style.width=(100*player.hp/s.maxHp)+'%';$('game').classList.toggle('p35-danger',danger);$('p35Warning').hidden=!danger;}
function nearEvent(){
 if(AD.same(state,floor.merchant)&&!same(state,floor.exit))return {kind:'merchant',data:floor.merchant};
 const chest=floor.gates.find(d=>d.unlocked&&same(state,d))||H38.at(floor,state);if(chest)return {kind:'chest',data:chest};
 const d=floor.gates.find(d=>!d.unlocked&&same(state,d.approach)&&state.dir===d.dir);if(d)return {kind:'gate',data:d};
 const h=floor.hints.find(h=>same(state,h));if(h)return {kind:'hint',data:h};
 return null;
}
function rebuild(){buildGeometry();uploadGeometry();}
function effect(title,image,kind,duration=680){
 const f=$('p3Fx');clearTimeout(fxTimer);f.className=kind+' active';f.innerHTML='<div>'+(image?U.art(image):'')+'<strong>'+title+'</strong></div>';
 fxUntil=performance.now()+duration;fxTimer=setTimeout(()=>{f.className='';f.innerHTML='';},duration);
}
function startCollapse(d,action){if(collapse||d.discovered||player.dead)return;stopHeld();const now=performance.now();collapse={room:d,floor,start:now,duration:600};fxUntil=now+1600;shakeUntil=now+600;alertUntil=now+600;const el=$('p38Collapse');el.className='p38-collapse active'+(!bob?' steady':'')+(action==='back'?' rear':'');A37?.se('trap');}
function tickCollapse(t){if(!collapse||t-collapse.start<collapse.duration)return;const c=collapse;collapse=null;$('p38Collapse').className='p38-collapse';if(player.dead||c.floor!==floor)return;if(!H38.discover(floor,c.room))return;GRID=floor.grid;rebuild();reveal();persist();A37?.se('puzzle_clear');effect('隠し部屋を発見した！',null,'good',900);notify('隠し部屋を発見した！');}
function interact(){if(bossSession||bossCompleted)return;
 if(player.dead||battle||switching||motion)return;
 const ev=nearEvent();if(!ev)return;stopHeld();
 prediction?.event('interact-'+ev.kind);if(ev.kind==='merchant'){merchantPanel();return;}
 if(ev.kind==='gate'){
  const d=ev.data;d.discovered=true;U.puzzlePanel(floor,d,()=>{
   if(d.unlocked)return;d.unlocked=true;if(!player.history.unlocked.includes(d.id))player.history.unlocked.push(d.id);$('panel').close();rebuild();reveal();persist();
   prediction?.event('puzzle-resolved');A37?.se('puzzle_clear');effect('封印が解けた！',doorArt(d),'good',900);notify('宝物部屋が開いたよ！');
  },persist);return;
 }
 if(ev.kind==='hint'){ev.data.discovered=true;reveal();U.showHint(floor,ev.data);persist();return;}
 const d=ev.data;if(d.opened){notify('この宝箱はもう開けたよ。');return;}

 if(d.mimic){triggerMimic(d);return;}
 const ids=I.openChest(player,d);if(!ids)return;A37?.se(d.rarity==='normal'?'chest':'rare_chest');rebuild();reveal();persist();U.reward(d,ids);
}
function death(reason='罠によって体力を失った。'){
 if(!$('p3Dead').hidden)return;prediction?.event('death');prediction?.dispose();
 stopHeld();if($('panel').open)$('panel').close();
 A37?.end();A37?.se('defeat');deathReason=reason;run.abandoned=true;run.visited={};collapse=null;$('p38Collapse').className='p38-collapse';planned.base.clear();planned.selected.clear();player.history={consumables:0,equipped:[],mimics:[],unlocked:[]};V.wipe(player);for(const f of floors.values())f.found.clear();floors.clear();persist();
 // Terminal run: no further interaction, no persistence changes. Preserve backdrop until restart.
 $('p35Battle').hidden=true;$('merchantAction').hidden=true;$('lootToast').hidden=true;$('p3Fx').className='';$('p3Fx').innerHTML='';
 $('p35DeathReason').textContent=reason;$('p3Dead').hidden=false;$('floorAction').hidden=true;
 $('map').getContext('2d').clearRect(0,0,$('map').width,$('map').height);updateHP();
}
$('p3Restart').onclick=()=>{A37?.end();try{sessionStorage.setItem('nyan-dungeon-restart',mode);}catch{}window.location.reload();};
// Use the new approved art if installed. Until then display only real existing chest/gear art and FX.
const survivalArt=new Map(),survivalArtMissing=new Set();
for(const type of ['mimic','slime','bat','golem'])for(const frame of ['idle','attack','hurt','defeat']){
 const name=type+'_'+frame,path='assets/phase35/'+name+'.png';
 void assets.load(path,{priority:0,prefetch:true}).then(missing=>{if(missing)survivalArtMissing.add(name);else{survivalArt.set(name,assets.resolve(path));survivalArtMissing.delete(name);}});
}
function setEnemyArt(b,frame){
 const img=$('p35Enemy'),src=survivalArt.get(b.type+'_'+frame)||survivalArt.get(b.type+'_idle');
 const fallback=b.type==='mimic'?'assets/phase3/'+(frame==='idle'?'chest_'+b.rarity+'_closed':'chest_'+b.rarity+'_open')+'.png':null;
 img.hidden=false;const path='assets/phase35/'+b.type+'_'+frame+'.png';const idle='assets/phase35/'+b.type+'_idle.png';const hit=assets.available([path,idle,...(fallback?[fallback]:[])]);assets.bind(img,hit?.path||path,{label:b.name||b.type});
}
function renderBattle(b,phase,label,damage){
 const el=$('p35Battle');el.className='p35-battle '+phase+' '+b.type;
 $('p35BattleText').textContent=label;$('p35Damage').textContent=damage||'';
 setEnemyArt(b,phase==='strike'||phase==='recoil'?'hurt':phase==='finish'?'defeat':phase==='attack'||phase==='fatal'?'attack':'idle');
 const gear=$('p35Gear');const id=phase==='attack'&&b.guard?b.shield:phase==='strike'?b.weapon:null;
 gear.hidden=!id;gear.onerror=()=>{gear.hidden=true;};if(id)gear.src=I.ITEMS[id].image;
 // Re-trigger the short CSS beat even when successive phases are identical.
 el.style.setProperty('--beat',String(b.index));void el.offsetWidth;
 el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');
 if(phase==='attack'){shakeUntil=performance.now()+170;alertUntil=performance.now()+380;}
}
function beginBattle(b){
 stopHeld();A37?.bgm('battle',{restart:true});A37?.se('ambush');battle=b;prediction?.event('battle');b.last=performance.now();b.elapsed=0;b.index=0;b.phases=battlePhases(b);
 $('p35Battle').hidden=false;$('floorAction').disabled=true;
 persist();renderBattle(b,'ambush',b.type==='mimic'?'ミミックだ！！':b.name+'の奇襲！','');
 updateHP();
}
function triggerMimic(d){
 const result=V.openMimic(player,d,I);if(!result)return false;
 V.rest(floor,roam);
 rebuild();reveal();beginBattle({...result,type:'mimic',name:'ミミック',rarity:d.rarity,duration:1450,guard:false,weapon:null,shield:null,fatal:result.dead,strikes:0,retaliations:1});
 return true;
}
function triggerEnemy(e){
 const result=V.encounter(player,e,I,mode);if(!result)return false;
 if(floor.enemies.includes(e))V.recordEncounter(floor,roam);else V.rest(floor,roam);
 beginBattle({...result,enemy:e,type:e.type,name:V.ENEMIES[e.type].name});return true;
}
// Build the timeline once per encounter. A fatal ambush never uses the enemy defeat frame.
function battlePhases(b){
 const phases=[{at:0,phase:'ambush',label:b.type==='mimic'?'ミミックだ！！':b.name+'の奇襲！'}];
 if(b.type==='mimic'||b.fatal){
  phases.push({at:.25,phase:'attack',label:b.type==='mimic'?'宝箱が飛びかかってきた！':'体力不足で奇襲を防げない！',damage:'HP −'+b.loss});
  if(!b.fatal&&b.type==='mimic')phases.push({at:.53,phase:'recoil',label:'ミミックが後ずさりした！'});
 }else{
  // Pair attacks and counterattacks across the interval; preserve the existing damage and duration.
  for(let i=0;i<b.strikes;i++)phases.push({at:.18+.49*(i+.5)/b.strikes,phase:'strike',label:'反撃！'});
  for(let i=0;i<b.retaliations;i++){const loss=Math.min(b.perHit,Math.max(0,b.loss-i*b.perHit));phases.push({at:.10+.53*(i+.15)/b.retaliations,phase:'attack',label:b.guard?'ガード！':'被弾！',damage:loss?'HP −'+loss:'ダメージ 0'});}
 }
 phases.push({at:b.duration<=1000?.71:.80,phase:b.fatal?'fatal':'finish',label:b.fatal?'冒険失敗…':b.type==='mimic'?'ミミックは逃げ去った！':'撃破！',damage:b.fatal?'':b.loss?'合計 HP −'+b.loss:'ダメージ 0'});
 return phases.sort((a,c)=>a.at-c.at);
}
function tickBattle(t){
 const b=battle;if(!b)return;
 b.elapsed+=Math.min(65,Math.max(0,t-b.last));b.last=t;
 const p=Math.min(1,b.elapsed/b.duration),phases=b.phases;
 let index=0;for(let i=1;i<phases.length;i++)if(p>=phases[i].at)index=i;
 if(index!==b.index){for(let i=b.index+1;i<=index;i++){const q=phases[i];if(q.phase==='strike')A37?.se('attack');else if(q.phase==='attack')A37?.se(b.guard?'guard':'hurt');}b.index=index;const q=phases[index];renderBattle(b,q.phase,q.label,q.damage);}
 if(p<1)return;
 battle=null;$('p35Battle').hidden=true;$('floorAction').disabled=false;stopHeld();prediction?.event('battle-return');
 if(b.fatal){death(b.type==='mimic'?'ミミックの奇襲で力尽きた。':b.name+'の奇襲（遭遇前HP50％未満）で力尽きた。');return;}
 A37?.bgm('explore');if(b.type!=='mimic')A37?.se('victory',{quiet:true});updateHP();reveal();const loot=AD.drop(player,b.enemy,I,V,floorSeeds.get(level));persist();notify(b.type==='mimic'?'ミミックだった！ 報酬なし。':b.name+'を撃破！'+(loot?' '+I.ITEMS[loot].name+' ×1 獲得！':''));if(loot)showLoot(loot);
}

function landingFor(n,t){const f=floorAt(n),choices=V.safeLandings(f).filter(p=>n!==level||!same(p,state));const p=choices.length?choices[(Math.imul(floorSeeds.get(n)^t.x^Math.imul(t.z,73),0x9e3779b1)>>>0)%choices.length]:f.entry;
 const dir=dirs.findIndex(([dx,dz])=>f.grid[p.z+dz]?.[p.x+dx]==='.'&&!f.gates.some(d=>!d.unlocked&&d.x===p.x+dx&&d.z===p.z+dz));return {x:p.x,z:p.z,dir:dir<0?0:dir};}
function onEnter(){
 if(player.dead||battle)return;
 const e=V.advance(floor,floorSeeds.get(level),state,roam);
 const t=floor.traps.find(t=>!t.triggered&&same(state,t));if(!t){if(e)triggerEnemy(e);return;}
 const loss=I.hit(player,t);if(loss===null)return;A37?.se('trap');stopHeld();rebuild();reveal();alertUntil=performance.now()+800;
 const name=E.TRAPS[t.type].name;
 effect(name+'！'+(loss?' HP −'+loss:''),trapArt(t),loss?'hurt':'magic',720);if(loss)shakeUntil=performance.now()+300;
 if(player.dead){death(name+'の罠で力尽きた。');return;}
 const n=t.type==='pit'?level+1:t.type==='back'?level-1:t.type==='teleport'?level:null;
 if(n!==null&&n>=1&&n<=config.floors){if(n>level&&MB.pending(run,mode,level)){notify('中ボスの封印が落下を止めた！');return;}changeFloor(n,t.type==='pit',landingFor(n,t));}
}
function resize(){let scale=Math.min(devicePixelRatio||1,1.5,1500/Math.max(canvas.clientWidth,canvas.clientHeight));let w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}}
function frame(t){if(saveFailed)return;prediction?.frame(t);if(bossSession||bossCompleted){requestAnimationFrame(frame);return;}resize();tickCollapse(t);tickBattle(t);const stair=tickStairs(t);let walk=stair.walk,sway=0;if(motion){let p=Math.min(1,(t-motion.start)/motion.duration),smooth=p*p*(3-2*p);for(let k of ['x','z','yaw'])pose[k]=motion.from[k]+(motion.to[k]-motion.from[k])*smooth;if(motion.walk){walk=Math.sin(p*Math.PI*2)*Math.sin(p*Math.PI);sway=Math.sin(p*Math.PI)*Math.sin(p*Math.PI*2);}if(p===1){const walked=motion.walk;state=motion.next;pose.yaw=state.dir*Math.PI/2;motion=null;reveal();prediction?.event(walked?'move':'turn');A37?.se(walked?'step':'turn',{quiet:!walked});if(walked)onEnter();persist();if(same(state,floor.exit)||AD.same(state,floor.merchant)||(level>1&&same(state,floor.entry)))stopHeld();}}let idle=bob?Math.sin(t*.0018)*.003:0;let camY=1.26+(bob?walk*.022:0)+idle+stair.y+(bob&&t<shakeUntil?Math.sin(t*.12)*.035:0);
 $('ears').style.transform=`translate(-50%,${bob?Math.abs(walk)*9+Math.sin(t*.002)*1.1:0}px) rotate(${bob?sway*1.5:0}deg)`;$('ears').classList.toggle('alert',t<alertUntil);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(loc.eye,pose.x,camY,pose.z);gl.uniform1f(loc.yaw,pose.yaw);gl.uniform1f(loc.pitch,.085+(bob?walk*.004:0)+stair.pitch);let aspect=canvas.width/canvas.height;gl.uniform1f(loc.aspect,aspect);gl.uniform1f(loc.tanfov,Math.tan((aspect<1?72:65)*Math.PI/360));
 let nearest=lamps.slice().sort((a,b)=>(a.x-pose.x)**2+(a.z-pose.z)**2-((b.x-pose.x)**2+(b.z-pose.z)**2)).slice(0,16);let ls=new Float32Array(64),cs=new Float32Array(48);nearest.forEach((l,i)=>{ls.set([l.x,l.y,l.z,l.intensity],i*4);cs.set(l.col,i*3);});gl.uniform4fv(loc['lights[0]'],ls);gl.uniform3fv(loc['colors[0]'],cs);
 for(let b of batches.values())drawBuffer(b.buffer,b.count,b.name,b.sprite);
 let r=[Math.cos(pose.yaw),0,Math.sin(pose.yaw)],n=[Math.sin(pose.yaw),0,-Math.cos(pose.yaw)];for(let o of objects){if((o.x-pose.x)**2+(o.z-pose.z)**2>400)continue;let a=[o.x-r[0]*o.w/2,o.y,o.z-r[2]*o.w/2],b=[o.x+r[0]*o.w/2,o.y,o.z+r[2]*o.w/2],p=[a,b,[b[0],o.y+o.h,b[2]],[a[0],o.y+o.h,a[2]]],u=[[0,1],[1,1],[1,0],[0,0]],data=[];for(let i of [0,1,2,0,2,3])data.push(...p[i],...u[i],...n);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);drawBuffer(dynamic,6,o.name,true);}
 requestAnimationFrame(frame);}
// Phase 4: genuine boss victory awards the existing permanent medals.
function victorySnapshot(bossWon=false){for(let n=1;n<=config.floors;n++)floorAt(n);return A.snapshot(run,player,floors,config.floors,I.stats(player).maxHp,bossWon);}
// Small read-only debug surface for automated smoke tests.
if(['on','off'].includes(new URLSearchParams(location.search).get('prediction')))window.nyanDebug={assetPrediction:()=>prediction?.inspect(),setAssetPrediction:v=>prediction?.setEnabled(v),getState:()=>({...state,moving:!!motion,visited:found.size,bob,level,mode,totalFloors:config.floors,switching,hp:player.hp,maxHp:I.stats(player).maxHp,dead:player.dead,combat:!!battle||!!bossSession,bossDeaths:run.bossDeaths,checkpoint:run.checkpoint,bosses:JSON.parse(JSON.stringify(run.bosses)),bossCompleted,deathReason,roamSteps:roam.steps,floorSteps:floor.roamTurn,encounterCooldown:Math.max(0,roam.safeUntil-roam.steps),floorEncounters:floor.encounters,assetMissing:missingArt.slice(),survivalArtLoaded:survivalArt.size,survivalArtMissing:[...survivalArtMissing]}),get grid(){return GRID.slice();}};

prediction=window.NyanPredictive.create({assets,read:predictionSnapshot,manifest:window.NyanPredictive.manifest(BC),enabled:new URLSearchParams(location.search).get('prediction')!=='off'});document.addEventListener('visibilitychange',()=>prediction.event(document.hidden?'hidden':'visible'));addEventListener('offline',()=>prediction.event('offline'));addEventListener('online',()=>prediction.event('online'));addEventListener('pagehide',()=>prediction.event('hidden'));addEventListener('pageshow',()=>prediction.event('visible'));saveReady=true;void portal?.bind(run.portalUid).then(()=>portal.flush(true));const rankTimer=setInterval(()=>void portal?.flush(),30000);addEventListener('online',()=>void portal?.flush(true));addEventListener('pagehide',()=>{clearInterval(rankTimer);void portal?.stop();});addEventListener('focus',()=>{void portal?.bind(run.portalUid).then(()=>portal.flush());});
 if(restored?.pendingBattle){const p=restored.pendingBattle;if(p.fatal){death('奇襲で力尽きた。');}else{AD.drop(player,floor.enemies.find(e=>e.id===p.enemyId),I,V,floorSeeds.get(level));persist();}}
 if(!player.dead){A37?.bgm('explore');reveal();if(!restored?.boss&&!restored?.pendingStair&&!victory)persist();prefetchBoss();}void assets.group(['light_source','light_receiver','mirror_slash','mirror_backslash','light_rock','gear_start','gear_goal','gear_piece','gear_axle'].map(n=>'assets/phase36/puzzles/'+n+'.png'),{priority:0,prefetch:true});loading.hidden=true;if(!player.dead){if(victory){bossCompleted=true;const result=awardVictory();persist();window.NyanProgressUI.refresh();showVictory(result);}else if(restored?.boss?.terminal){bossSession={...restored.boss,watchdog:null};returnFromBoss();}else if(restored?.boss){persist();bossPreparation();}else if(restored?.pendingStair){const p=restored.pendingStair;changeFloor(p.n,p.fromAbove,p.landing);}else notify(restored?'冒険を再開しました！':'古のにゃんこ遺跡へようこそ！ '+config.label);}requestAnimationFrame(frame);
})().catch(err=>{console.error(err);document.getElementById('loading').textContent='探索画面を読み込めませんでした: '+err.message;});
