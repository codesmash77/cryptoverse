import {test} from 'node:test';import assert from 'node:assert/strict';
import {publishedWorkerVersion,publishedPageVersion,publicUpdatePath,verifiedUpdateTarget,automaticReloadAllowed,autoAttemptRecord} from '../lib/auto-update.ts';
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
test('verified public HTML marker must match exactly, and private/account routes are never probed',()=>{
 assert.equal(publishedPageVersion('<meta name="cv-build" content="'+b+'"/>'),b);
 assert.equal(publishedPageVersion('<meta name="cv-build" content="'+a+'"><meta name="cv-build" content="'+b+'">'),null);
 assert.equal(publicUpdatePath('/account'),null);assert.equal(publicUpdatePath('/crypto/bitcoin'),'/crypto/bitcoin');assert.equal(publicUpdatePath('/returnscalc'),'/returnscalc');
});
test('per-tab guard permits bounded cooled retries after a stale HTML reload and fails closed on corruption',()=>{
 const now=100000,r=autoAttemptRecord(null,a,b,now);assert.deepEqual(r,{from:a,target:b,attempts:1,at:now});
 assert.equal(autoAttemptRecord(r,a,b,now+1000),null);
 const retry=autoAttemptRecord(r,a,b,now+12000);assert.equal(retry.attempts,2);assert.equal(autoAttemptRecord(retry,a,b,retry.at+29000),null);
 const last=autoAttemptRecord(retry,a,b,retry.at+30000);assert.equal(last.attempts,3);assert.equal(autoAttemptRecord(last,a,b,last.at+90000),null);
 assert.deepEqual(autoAttemptRecord(r,b,c,now+1),{from:b,target:c,attempts:1,at:now+1});assert.equal(autoAttemptRecord({from:'bad',target:b},a,b,now),null);
 assert.equal(autoAttemptRecord(r,a,a,now),null);assert.equal(autoAttemptRecord({from:a,target:b},a,b,now).attempts,2);
});
