// Preserve original Map/Set representation, generations, and validators.
export function dungeonSlots(S,P){
 const a=S.KEY,p=P.KEY,audio='nyan-dungeon-audio-v1',bob='nyan-dungeon-bob';
 function adventure(d,uid){if(!Object.hasOwn(d,a))return null;const raw=d[a];if(raw.length>3500000)throw Error('ADVENTURE_LIMIT');const v=S.validate(S.unpack(raw));const owner=v.run?.portalUid??v.portalUid??null;if(owner!==null&&owner!==uid)throw Error('ADVENTURE_OWNER');return v}
 const parse=(d,k)=>Object.hasOwn(d,k)?JSON.parse(d[k]):null;
 return {
  adventure:{keys:[a],validate:adventure,encode:d=>d[a]??'null',decode:s=>s==='null'?{}:{[a]:s},terminal:d=>{const raw=d[a];return !raw||['dead','discarded'].includes(S.unpack(raw).status)},critical:d=>{const raw=d[a];return !!raw&&S.unpack(raw).status==='finished'}},
  records:{keys:[p],validate:d=>{if(!Object.hasOwn(d,p))return;const v=parse(d,p);if(!v||v.version!==1||!v.modes||!Array.isArray(v.processed))throw Error('INVALID_PROGRESS');for(const k of P.MODES){const m=v.modes[k];if(!m||!Number.isSafeInteger(m.clears)||m.clears<0||!Array.isArray(m.medals)||!m.medals.every(x=>P.MEDALS.some(y=>y[0]===x)))throw Error('INVALID_MEDALS')}if(!v.processed.every(x=>typeof x==='string'&&x.length<=128))throw Error('INVALID_RUN_IDS');P.normalize(v);},merge:(a,b)=>({[p]:JSON.stringify(P.mergeProgress(JSON.parse(a[p]??'null'),JSON.parse(b[p]??'null')))}),critical:()=>true},
  settings:{keys:[audio,bob],validate:d=>{if(Object.hasOwn(d,bob)&&!['on','off'].includes(d[bob]))throw Error('INVALID_BOB');if(Object.hasOwn(d,audio)){const v=parse(d,audio);if(!v||typeof v!=='object')throw Error('INVALID_AUDIO');for(const k of ['bgm','se'])if(typeof v[k]!=='number'||!Number.isFinite(v[k])||v[k]<0||v[k]>100)throw Error('INVALID_VOLUME');for(const k of ['bgmMute','seMute','mute'])if(typeof v[k]!=='boolean')throw Error('INVALID_AUDIO')}}}
 };
}
