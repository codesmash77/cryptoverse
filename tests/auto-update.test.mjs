import {test} from 'node:test';import assert from 'node:assert/strict';
import {publishedWorkerVersion,verifiedUpdateTarget,automaticReloadAllowed,autoAttemptRecord} from '../lib/auto-update.ts';
const a='a'.repeat(16),b='b'.repeat(16),c='c'.repeat(16);
test('published build must match exact waiting or active candidate, never mistake old worker for new',()=>{
 assert.equal(publishedWorkerVersion('const VERSION = "'+b+'";\n'),b);
 assert.equal(publishedWorkerVersion('const VERSION = "'+b+'";\nconst VERSION = "'+a+'";'),null);
 assert.equal(publishedWorkerVersion('malformed'),null);
 assert.equal(verifiedUpdateTarget(a,b,a,b),b);
 assert.equal(verifiedUpdateTarget(b,b,a,null),null);
 assert.equal(verifiedUpdateTarget(a,c,b,null),null);
 assert.equal(verifiedUpdateTarget(a,b,b,null),b);
});
test('automatic refresh only when online visible and no active work, chart, input, dialog or audio',()=>{
 const safe={visible:true,online:true,dirty:false,editing:false,modal:false,audio:false,inspecting:false,idleMs:8000};
 assert.equal(automaticReloadAllowed(safe),true);
 for(const delta of [{visible:false},{online:false},{dirty:true},{editing:true},{modal:true},{audio:true},{inspecting:true},{idleMs:7999}])assert.equal(automaticReloadAllowed({...safe,...delta}),false);
});
test('per-tab auto refresh guard prevents a stale shell loop and fails closed on corruption',()=>{
 const r=autoAttemptRecord(null,a,b);assert.deepEqual(r,{from:a,target:b});
 assert.equal(autoAttemptRecord(r,a,b),null);
 assert.deepEqual(autoAttemptRecord(r,b,c),{from:b,target:c});
 assert.equal(autoAttemptRecord({from:'bad',target:b},a,b),null);
 assert.equal(autoAttemptRecord(r,a,a),null);
});
