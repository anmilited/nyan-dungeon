'use strict';
// Phase 1: fixed test floor, no Firebase traffic, no gameplay beyond exploration.
(async()=>{
const $=id=>document.getElementById(id), canvas=$('scene'), gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});
const loading=$('loading');if(!gl){loading.textContent='WebGLを有効にしてください。';return;}
const GRID=[
'#############',
'#...#...#...#',
'#.#.#.#.#.#.#',
'#.#...#...#.#',
'#.###.#.###.#',
'#.....#.....#',
'###.#.#.#.###',
'#...#...#...#',
'#.###.#.###.#',
'#.....#.....#',
'#.###...###.#',
'#...........#',
'#############'];
const S=2.85,H=2.95, spawn={x:5,z:10,dir:0},dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const open=(x,z)=>GRID[z]?.[x]==='.';
const vsrc=`attribute vec3 pos;attribute vec2 uv;attribute vec3 norm;uniform mediump vec3 eye;uniform float yaw,pitch,aspect,tanfov;varying mediump vec2 vuv;varying mediump vec3 wp,wn;varying mediump float depth;void main(){vec3 q=pos-eye;float c=cos(yaw),s=sin(yaw);float f=q.x*s-q.z*c;float x=q.x*c+q.z*s;float y=q.y*cos(pitch)+f*sin(pitch);float d=f*cos(pitch)-q.y*sin(pitch);gl_Position=vec4(x/(tanfov*aspect),y/tanfov,1.00223*d-.10011,d);vuv=uv;wp=pos;wn=norm;depth=d;}`;
const fsrc=`precision mediump float;uniform sampler2D tex;uniform float sprite;uniform mediump vec3 eye;uniform vec4 lights[16];uniform vec3 colors[16];varying mediump vec2 vuv;varying mediump vec3 wp,wn;varying mediump float depth;void main(){vec4 t=texture2D(tex,vuv);if(t.a<.40)discard;vec3 base=vec3(.55,.55,.66);float shade=.90+.10*abs(wn.y);if(wn.y<-.5)shade=.73;vec3 light=base*shade;for(int i=0;i<16;i++){vec3 dv=lights[i].xyz-wp;float d2=dot(dv,dv);float att=.51*lights[i].w/(1.+d2*.85);float facing=.45+.55*max(0.,dot(normalize(dv+vec3(.001)),wn));light+=colors[i]*att*mix(facing,1.,sprite); }float local=1./(1.+dot(eye-wp,eye-wp)*.14);light+=vec3(.12,.10,.07)*local;light=min(light,vec3(1.13,1.05,1.04));vec3 rgb=t.rgb*mix(light,vec3(.78)+light*.25,sprite);float fog=clamp((depth-7.)/24.,0.,.76);rgb=mix(rgb,vec3(.20,.20,.30),fog);gl_FragColor=vec4(rgb,1.);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vsrc));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const loc={};for(const k of ['pos','uv','norm'])loc[k]=gl.getAttribLocation(program,k);for(const k of ['eye','yaw','pitch','aspect','tanfov','tex','sprite','lights[0]','colors[0]'])loc[k]=gl.getUniformLocation(program,k);
const batches=new Map(), lamps=[], objects=[]; const rand=(x,z,i=0)=>{let n=Math.sin(x*127.1+z*311.7+i*74.7)*43758.5453;return n-Math.floor(n);};
function quad(name,a,b,c,d,n,flip=false,sprite=false,flipV=false){let key=name+'|'+Number(sprite);if(!batches.has(key))batches.set(key,{name,sprite,data:[]});let o=batches.get(key).data;let uv=flip?[[1,1],[0,1],[0,0],[1,0]]:[[0,1],[1,1],[1,0],[0,0]];if(flipV)uv=uv.map(([u,v])=>[u,1-v]);let p=[a,b,c,d];for(let i of [0,1,2,0,2,3])o.push(...p[i],...uv[i],...n);}
function plane(name,x,y,z,w,h,angle,sprite=true){let r=[Math.cos(angle),0,Math.sin(angle)],n=[-Math.sin(angle),0,Math.cos(angle)];let a=[x-r[0]*w/2,y,z-r[2]*w/2],b=[x+r[0]*w/2,y,z+r[2]*w/2];quad(name,a,b,[b[0],y+h,b[2]],[a[0],y+h,a[2]],n,false,sprite);}
function billboard(name,x,y,z,w,h){objects.push({name,x,y,z,w,h});}
function light(x,y,z,intensity,col){lamps.push({x,y,z,intensity,col});}
const warm=[1.,.66,.32], blue=[.20,.62,1.];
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
 if((p<.24||((x===5)&&(z===9||z===7||z===3))) && lamps.length<80){let lx=wx-dx*.20+rx*offset,lz=wz-dz*.20+rz*offset;plane('lantern',lx,1.62,lz,.64,.82,angle,true);light(lx-dx*.28,1.98,lz-dz*.28,1.25,warm);}
 if(p>.64&&p<.82)plane('ivy',wx-dx*.045+rx*offset,1.80,wz-dz*.045+rz*offset,1.05,1.02,angle,true);
 if(p>.82|| (x===5&&z===9&&d===3)){let px=wx-dx*.38+rx*offset,pz=wz-dz*.38+rz*offset;billboard('crystal_blue',px,.01,pz,.67,.73);light(px,.50,pz,.70,blue);}
 if(p>.37&&p<.57)billboard(p>.48?'mushroom_red':'mushroom_blue',wx-dx*.35+rx*offset,.01,wz-dz*.35+rz*offset,.56,.43);
 }
 // Arches have real mesh-backed side walls and an image-textured curved aperture.
 if(corridorZ && z%2===0 && z<6){plane('arch_large',X,0,Z-S*.39,S*1.02,H,0,true);}
 if(corridorX && x%3===0){plane('arch_large',X-S*.39,0,Z,S*1.02,H,Math.PI/2,true);}
 if(ns.filter(Boolean).length===1){let d=ns.findIndex(Boolean);let [dx,dz]=dirs[(d+2)%4];plane('door_wood',X+dx*(S/2-.025),0,Z+dz*(S/2-.025),2.14,2.45,Math.atan2(dx,-dz),true);}
}
// A deliberate composition at the entrance based on the approved exploration mockup.
plane('door_wood',5*S,0,.5*S+.035,2.45,2.65,0,true);light(5*S-1,1.6,.65*S,.8,warm);light(5*S+1,1.6,.65*S,.8,warm);
plane('arch_large',5*S,0,8.55*S,S*1.02,H,0,true);plane('arch_large',5*S,0,6.55*S,S*1.02,H,0,true);
for(const [x,z] of [[5,9],[5,7]]){billboard('mushroom_red',x*S+1.03,.01,z*S-.55,.59,.44);billboard('crystal_blue',x*S-1.02,.01,z*S+.18,.85,.93);light(x*S-1.05,.65,z*S+.18,.88,blue);}
const names=new Set([...batches.values()].map(b=>b.name));objects.forEach(o=>names.add(o.name));const textures={};
await Promise.all([...names].map(name=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);if((img.width&(img.width-1))===0&&(img.height&(img.height-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const ext=gl.getExtension("EXT_texture_filter_anisotropic");if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);textures[name]=t;resolve();};img.onerror=()=>reject(Error('素材の読込失敗: '+name));img.src='assets/runtime/'+name+'.png';}))); 
for(let b of batches.values()){b.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b.data),gl.STATIC_DRAW);b.count=b.data.length/8;delete b.data;}
const dynamic=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.clearColor(.20,.20,.30,1);gl.uniform1i(loc.tex,0);
function drawBuffer(buffer,count,name,sprite){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(let [k,size,offset] of [['pos',3,0],['uv',2,12],['norm',3,20]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],size,gl.FLOAT,false,32,offset);}gl.bindTexture(gl.TEXTURE_2D,textures[name]);gl.uniform1f(loc.sprite,sprite?1:0);gl.drawArrays(gl.TRIANGLES,0,count);}
let state={...spawn}, pose={x:spawn.x*S,z:spawn.z*S,yaw:0},motion=null,bob=true,found=new Set(),held=null,holdTimeout=0,alertUntil=0, statusTimeout=0;
try{bob=localStorage.getItem('nyan-dungeon-bob')!=='off';}catch{}
const key=(x,z)=>x+','+z;function reveal(){found.add(key(state.x,state.z));const [dx,dz]=dirs[state.dir];for(let i=1;i<=2;i++){let x=state.x+dx*i,z=state.z+dz*i;if(!open(x,z))break;found.add(key(x,z));}drawMap($('map'));if($('largeMap'))drawMap($('largeMap'));}
function drawMap(c){const ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.fillStyle='#a18b69';ctx.fillRect(0,0,w,h);let unit=Math.min((w-16)/GRID[0].length,(h-12)/GRID.length),ox=(w-GRID[0].length*unit)/2,oy=(h-GRID.length*unit)/2;ctx.strokeStyle='#887453';ctx.lineWidth=.6;for(let z=0;z<GRID.length;z++)for(let x=0;x<GRID[z].length;x++){ctx.strokeRect(ox+x*unit,oy+z*unit,unit,unit);if(found.has(key(x,z))){ctx.fillStyle='#e9d9b5';ctx.fillRect(ox+x*unit+.5,oy+z*unit+.5,unit-1,unit-1);}}ctx.save();ctx.translate(ox+(state.x+.5)*unit,oy+(state.z+.5)*unit);ctx.rotate(state.dir*Math.PI/2);ctx.beginPath();ctx.moveTo(0,-unit*.54);ctx.lineTo(unit*.43,unit*.37);ctx.lineTo(0,unit*.15);ctx.lineTo(-unit*.43,unit*.37);ctx.closePath();ctx.fillStyle='#ffd058';ctx.fill();ctx.strokeStyle='#a76a2b';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();}
function notify(s){$('status').textContent=s;$('status').classList.add('show');clearTimeout(statusTimeout);statusTimeout=setTimeout(()=>$('status').classList.remove('show'),1350);}
function move(action){if(motion||$('panel').open)return false;let t=performance.now(),to={...pose},next={...state};if(action==='left'||action==='right'){let sign=action==='left'?-1:1;next.dir=(state.dir+sign+4)%4;to.yaw+=sign*Math.PI/2;}else{let [dx,dz]=dirs[state.dir];let sign=action==='back'?-1:1;next.x+=dx*sign;next.z+=dz*sign;if(!open(next.x,next.z)){notify('石壁があるよ');alertUntil=t+420;return false;}to.x=next.x*S;to.z=next.z*S;}motion={from:{...pose},to,next,start:t,duration:action==='left'||action==='right'?230:340,walk:action==='forward'||action==='back'};return true;}
function reset(){state={...spawn};pose={x:spawn.x*S,z:spawn.z*S,yaw:0};motion=null;found.clear();reveal();notify('入口に戻ったよ');}
// Prevent native iOS Safari image callouts, text selection and dragging inside the game.
const gameRoot=$('game');
for(const event of ['contextmenu','selectstart','dragstart']){
 gameRoot.addEventListener(event,e=>e.preventDefault(),{capture:true});
}
function stopHeld(){held=null;clearTimeout(holdTimeout);document.querySelectorAll('.controls button').forEach(b=>b.classList.remove('active'));}
function beginHeld(action){if(held===action)return;stopHeld();held=action;move(action);document.querySelector(`[data-move="${action}"]`)?.classList.add('active');const again=()=>{if(held!==action)return;move(action);holdTimeout=setTimeout(again,80);};holdTimeout=setTimeout(again,380);}
const keys={ArrowUp:'forward',w:'forward',ArrowDown:'back',s:'back',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};addEventListener('keydown',e=>{let action=keys[e.key]||keys[e.key.toLowerCase()];if(!action||$('panel').open)return;e.preventDefault();if(!e.repeat)beginHeld(action);});addEventListener('keyup',e=>{let action=keys[e.key]||keys[e.key.toLowerCase()];if(held===action)stopHeld();});addEventListener('blur',stopHeld);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHeld();});
document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);beginHeld(b.dataset.move);});for(let event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,stopHeld);b.addEventListener('click',e=>{if(e.detail===0)move(b.dataset.move);});});
function showPanel(type){stopHeld();let dialog=$('panel'),body=$('panelBody');$('panelTitle').textContent={bag:'もちもの',equip:'そうび',menu:'メニュー',map:'B1F 地図'}[type];if(type==='map'){body.innerHTML='<canvas id="largeMap" width="300" height="300"></canvas><p>歩いた場所と目の前の通路を記録しています。</p>';drawMap($('largeMap'));}else if(type==='menu'){body.innerHTML='<label>視点・耳の揺れ <input type="checkbox" id="bobCheck"></label><button id="reset">入口に戻る</button><p>探索試作 Phase 1<br>宝箱・戦闘・ランキングは次工程です。</p>';$('bobCheck').checked=bob;$('bobCheck').onchange=e=>{bob=e.target.checked;try{localStorage.setItem('nyan-dungeon-bob',bob?'on':'off');}catch{}};$('reset').onclick=()=>{dialog.close();reset();};}else body.innerHTML='<p>探索試作ではまだ獲得・装備機能はありません。Phase 3 で実装予定です。</p>';dialog.showModal();}
$('closePanel').onclick=()=>$('panel').close();$('mapButton').onclick=()=>showPanel('map');document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>showPanel(b.dataset.panel));
function resize(){let scale=Math.min(devicePixelRatio||1,1.5,1500/Math.max(canvas.clientWidth,canvas.clientHeight));let w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}}
function frame(t){resize();let walk=0,sway=0;if(motion){let p=Math.min(1,(t-motion.start)/motion.duration),smooth=p*p*(3-2*p);for(let k of ['x','z','yaw'])pose[k]=motion.from[k]+(motion.to[k]-motion.from[k])*smooth;if(motion.walk){walk=Math.sin(p*Math.PI*2)*Math.sin(p*Math.PI);sway=Math.sin(p*Math.PI)*Math.sin(p*Math.PI*2);}if(p===1){state=motion.next;pose.yaw=state.dir*Math.PI/2;motion=null;reveal();}}let idle=bob?Math.sin(t*.0018)*.003:0;let camY=1.26+(bob?walk*.022:0)+idle;
 $('ears').style.transform=`translate(-50%,${bob?Math.abs(walk)*9+Math.sin(t*.002)*1.1:0}px) rotate(${bob?sway*1.5:0}deg)`;$('ears').classList.toggle('alert',t<alertUntil);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(loc.eye,pose.x,camY,pose.z);gl.uniform1f(loc.yaw,pose.yaw);gl.uniform1f(loc.pitch,.085+(bob?walk*.004:0));let aspect=canvas.width/canvas.height;gl.uniform1f(loc.aspect,aspect);gl.uniform1f(loc.tanfov,Math.tan((aspect<1?72:65)*Math.PI/360));
 let nearest=lamps.slice().sort((a,b)=>(a.x-pose.x)**2+(a.z-pose.z)**2-((b.x-pose.x)**2+(b.z-pose.z)**2)).slice(0,16);let ls=new Float32Array(64),cs=new Float32Array(48);nearest.forEach((l,i)=>{ls.set([l.x,l.y,l.z,l.intensity],i*4);cs.set(l.col,i*3);});gl.uniform4fv(loc['lights[0]'],ls);gl.uniform3fv(loc['colors[0]'],cs);
 for(let b of batches.values())drawBuffer(b.buffer,b.count,b.name,b.sprite);
 let r=[Math.cos(pose.yaw),0,Math.sin(pose.yaw)],n=[Math.sin(pose.yaw),0,-Math.cos(pose.yaw)];for(let o of objects){if((o.x-pose.x)**2+(o.z-pose.z)**2>400)continue;let a=[o.x-r[0]*o.w/2,o.y,o.z-r[2]*o.w/2],b=[o.x+r[0]*o.w/2,o.y,o.z+r[2]*o.w/2],p=[a,b,[b[0],o.y+o.h,b[2]],[a[0],o.y+o.h,a[2]]],u=[[0,1],[1,1],[1,0],[0,0]],data=[];for(let i of [0,1,2,0,2,3])data.push(...p[i],...u[i],...n);gl.bindBuffer(gl.ARRAY_BUFFER,dynamic);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);drawBuffer(dynamic,6,o.name,true);}
 requestAnimationFrame(frame);}
// Small read-only debug surface for automated smoke tests.
window.nyanDebug={getState:()=>({...state,moving:!!motion,visited:found.size,bob}),move,reset,grid:GRID.slice()};reveal();loading.hidden=true;notify('古のにゃんこ遺跡へようこそ');requestAnimationFrame(frame);
})().catch(err=>{console.error(err);document.getElementById('loading').textContent='探索画面を読み込めませんでした: '+err.message;});
