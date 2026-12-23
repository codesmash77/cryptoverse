import test from 'node:test';import assert from 'node:assert/strict';import{tapeWheelTarget as target}from '../lib/tape-wheel.mjs';
const base={left:40,max:330,width:260,deltaX:0,deltaY:50};
test('wheel maps only genuine overflowing tape and handles positive/negative units',()=>{
 assert.equal(target(base),90);assert.equal(target({...base,deltaY:-300}),0);assert.equal(target({...base,deltaY:900}),330);
 assert.equal(target({...base,deltaMode:1,deltaY:2}),72);assert.equal(target({...base,deltaMode:2,deltaY:1}),300);
 assert.equal(target({...base,max:0}),null);
});
test('native horizontal, zoom/modifiers, nested controls, boundaries never hijacked',()=>{
 for(const update of [{deltaX:1},{modified:true},{nested:true},{deltaY:0},{left:330},{left:0,deltaY:-10},{deltaY:NaN},{max:NaN}])assert.equal(target({...base,...update}),null);
});
