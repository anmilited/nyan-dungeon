'use strict';
const assert=require('node:assert/strict'),M=require('./maze.js');let count=0;
for(const mode of Object.keys(M.MODES))for(let seed=0;seed<80;seed++)for(let n=1;n<=M.MODES[mode].floors;n++){const f=M.generate(seed,n,mode);assert.ok(M.validate(f));assert.deepEqual(f,M.generate(seed,n,mode));count++;}
assert.equal(new Set(Array.from({length:80},(_,s)=>M.generate(s,1,'normal').grid.join('\n'))).size,80);
console.log(count+' validated floors');
