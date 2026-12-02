'use strict';
(function assetLoader(root){
 function create({ImageClass=root.Image,timeout=4500,attempts=3,clock=()=>Date.now(),setTimer=setTimeout,clearTimer=clearTimeout}={}){
  const urls=new Map(),failed=new Set(),inflight=new Map();let serial=0;
  function attempt(url){return new Promise(resolve=>{let im,t,done=false;const finish=ok=>{if(done)return;done=true;if(t!==undefined)clearTimer(t);if(im){im.onload=im.onerror=null;}resolve(ok);};try{im=new ImageClass();im.onload=()=>finish(im.naturalWidth>0);im.onerror=()=>finish(false);t=setTimer(()=>finish(false),timeout);im.src=url;}catch{finish(false);}});}
  async function load(path){if(urls.has(path))return null;if(inflight.has(path))return inflight.get(path);
   const job=(async()=>{for(let n=0;n<attempts;n++){const url=n===0?path:path+(path.includes('?')?'&':'?')+'asset_retry='+clock()+'-'+(++serial);if(await attempt(url)){urls.set(path,url);failed.delete(path);return null;}}failed.add(path);return path;})();
   inflight.set(path,job);try{return await job;}finally{inflight.delete(path);}
  }
  async function group(paths){return (await Promise.all([...new Set(paths)].map(load))).filter(Boolean);}
  function invalidate(path){urls.delete(path);failed.add(path);}
  function available(paths){for(const p of paths)if(urls.has(p))return {path:p,url:urls.get(p)};return null;}
  return {load,group,invalidate,available,failed,resolve:path=>urls.get(path)||path};
 }
 const api={create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NyanBossAssets=api;
})(typeof globalThis!=='undefined'?globalThis:this);
