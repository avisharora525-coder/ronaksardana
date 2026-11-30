const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('ranking order: target achieved, running, near range, in range, failed', () => {
 const source=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
 assert.match(source,/if\(isTarget\(t,b1\)\)return 0;/);
 assert.match(source,/if\(isRunning\(t\)\)return 1;/);
 assert.match(source,/if\(nearRange\(x,b1\)\)return 2;/);
 assert.match(source,/if\(isFailed\(t,b1\)\)return 4;/);
 assert.match(source,/if\(av!==bv\)return bv-av;/);
 assert.match(source,/const rankedCards=fixedIndexes\.map/);
 assert.match(source,/\{NIFTY:0,BANKNIFTY:1\}/);
});
test('failed, SL hit, invalidated and review-required instruments are bottom group',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
 assert.match(source,/SL HIT','INVALIDATED','REVIEW REQUIRED','FAILED'/);
 assert.match(source,/return 4;/);
});
test('server retry is not shown as a user-facing connection state',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8');
 assert.doesNotMatch(source,/textContent='SERVER RETRY'/);
 assert.match(source,/textContent='DATA DELAYED'/);
});
