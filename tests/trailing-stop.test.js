const test = require('node:test');
const assert = require('node:assert/strict');
const monitor = require('../public/trade-monitor.js');
const day = new Date('2026-11-18T09:50:00+05:30').getTime();
function trade(side='CALL') { const sl=side==='CALL'?90:110, target=side==='CALL'?120:80; return { side, status:'RUNNING', entry:100, lockedEntry:100, sl, lockedSL:sl, target, lockedTarget:target, confirmedAt:day }; }
test('W monitor leaves initial stop unchanged before +1R and trails after +1R for CALL', () => {
  const t=trade('CALL'); monitor.update(t,[],109,day+1000); assert.equal(t.sl,90); assert.equal(t.tslActive,false);
  monitor.update(t,[],112,day+2000); assert.equal(t.tslActive,true); assert.equal(t.sl,102);
  monitor.update(t,[],115,day+3000); assert.equal(t.sl,105);
  monitor.update(t,[],111,day+4000); assert.equal(t.sl,105); assert.equal(t.status,'RUNNING');
});
test('TSL for PUT trails downward and never widens', () => {
  const t=trade('PUT'); monitor.update(t,[],91,day+1000); assert.equal(t.sl,110);
  monitor.update(t,[],88,day+2000); assert.equal(t.tslActive,true); assert.equal(t.sl,98);
  monitor.update(t,[],85,day+3000); assert.equal(t.sl,95);
  monitor.update(t,[],96,day+4000); assert.equal(t.status,'SL HIT');
});
test('TSL stop hit is identified as SL HIT', () => {
  const t=trade('CALL'); monitor.update(t,[],110,day+1000); monitor.update(t,[],99,day+2000); assert.equal(t.status,'SL HIT');
});
