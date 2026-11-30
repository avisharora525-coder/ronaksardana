"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"..","public","app.js"),"utf8");
const start=source.indexOf("function stockRangeB1(x){"),end=source.indexOf("const b1TradeMemory=",start);
assert.ok(start>=0&&end>start);
const fn=source.slice(start,end);
const stockRangeB1=vm.runInNewContext(`const istDateFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});const istTimeFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});${fn};stockRangeB1;`,{Date,Intl,Math,Number});
function makeData(after){const date=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());const base=Date.parse(`${date}T03:45:00Z`);const opening=Array.from({length:6},(_,i)=>({t:base+i*300000,o:100,h:110,l:90,c:100,v:1000}));const rows=[...opening,...after.map((r,i)=>({t:base+6*300000+i*300000,o:r.o??r.c,h:r.h??r.c,l:r.l??r.c,c:r.c,v:1500}))];return{five:{ready:true,rows,atr:1}};}
function makeIndexData(after,id="NIFTY"){return{...makeData(after),item:{kind:"index",id,name:id}};}

test("stock B1 CALL confirms; B2 and B3 remain waiting",()=>{const r=stockRangeB1(makeData([{c:112},{c:113}]));assert.equal(r.status,"B1 CONFIRMED");assert.equal(r.side,"CALL");assert.equal(r.stages[1].state,"WAIT");assert.equal(r.stages[2].state,"WAIT");});
test("stock B1 PUT confirms; B2 and B3 remain waiting",()=>{const r=stockRangeB1(makeData([{c:88},{c:87}]));assert.equal(r.status,"B1 CONFIRMED");assert.equal(r.side,"PUT");assert.equal(r.stages[1].state,"WAIT");assert.equal(r.stages[2].state,"WAIT");});
test("stock B1 failure arms B2 for a fresh breakout",()=>{const r=stockRangeB1(makeData([{c:112},{c:105}]));assert.equal(r.status,"B2 WAIT BREAKOUT");assert.equal(r.stages[1].state,"ARMED");assert.equal(r.stages[2].state,"WAIT");});
test("stock B1 stop-loss arms B2 for the next attempt",()=>{const r=stockRangeB1(makeData([{c:112},{c:113},{c:105}]));assert.equal(r.status,"B2 WAIT BREAKOUT");assert.equal(r.stages[0].state,"SL HIT");assert.equal(r.stages[1].state,"ARMED");assert.equal(r.stages[2].state,"WAIT");});
test("stock B1 waits for the next completed candle",()=>{const r=stockRangeB1(makeData([{c:112}]));assert.equal(r.status,"B1 WAIT CONFIRM");assert.equal(r.stages[0].state,"PENDING");});
test("index B1 failure arms B2 for a fresh breakout in either direction",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105}]));assert.equal(r.status,"B2 WAIT BREAKOUT");assert.equal(r.stages[1].state,"ARMED");assert.equal(r.stages[1].side,null);});
test("index B2 confirms after fresh breakout and next candle",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:88},{c:87}]));assert.equal(r.status,"B2 CONFIRMED");assert.equal(r.sequence,2);assert.equal(r.side,"PUT");assert.equal(r.stages[1].state,"CONFIRMED");});
test("index B2 failure arms B3 for a fresh breakout in either direction",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:88},{c:95}]));assert.equal(r.status,"B3 WAIT BREAKOUT");assert.equal(r.stages[2].state,"ARMED");assert.equal(r.stages[2].side,null);});
test("index B3 confirms after its fresh breakout and next candle",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:88},{c:95},{c:112},{c:113}]));assert.equal(r.status,"B3 CONFIRMED");assert.equal(r.sequence,3);assert.equal(r.side,"CALL");});
test("index cannot create a fourth attempt",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:88},{c:95},{c:112},{c:110}]));assert.match(r.status,/B3 FAILED/);assert.equal(r.stages[2].state,"FAILED");});
test("opening range is not ready without six opening candles",()=>{const r=stockRangeB1({five:{ready:true,rows:[]}});assert.equal(r.status,"WAIT");});

test("index B1 stop-loss arms opposite B2 after locked levels are hit",()=>{
 const r=stockRangeB1(makeIndexData([{c:112},{c:113},{h:113,l:111,c:111}]));
 assert.equal(r.status,"B2 WAIT BREAKOUT");
 assert.equal(r.stages[0].state,"SL HIT");
 assert.equal(r.stages[1].state,"ARMED");
 assert.equal(r.stages[1].side,null);
});
test("index B2 stop-loss arms B3 in original B1 direction",()=>{
 const r=stockRangeB1(makeIndexData([{c:112},{c:113},{h:113,l:111,c:111},{c:88},{c:87},{h:89,l:86,c:89}]));
 assert.equal(r.status,"B3 WAIT BREAKOUT");
 assert.equal(r.stages[1].state,"SL HIT");
 assert.equal(r.stages[2].state,"ARMED");
 assert.equal(r.stages[2].side,null);
});
test("index target achievement ends the sequence without activating B2",()=>{
 const r=stockRangeB1(makeIndexData([{c:112},{c:113},{h:116,l:113,c:116}]));
 assert.equal(r.status,"B1 TARGET ACHIEVED");
 assert.equal(r.stages[0].state,"TARGET ACHIEVED");
 assert.equal(r.stages[1].state,"WAIT");
});
test("same 5m candle touching both SL and target requires review and does not arm B2",()=>{
 const r=stockRangeB1(makeIndexData([{c:112},{c:113},{h:116,l:111,c:113}]));
 assert.equal(r.status,"B1 REVIEW REQUIRED");
 assert.equal(r.stages[0].state,"REVIEW REQUIRED");
 assert.equal(r.stages[1].state,"WAIT");
});
test("stock B1 stop-loss activates B2 and keeps B3 waiting",()=>{
 const r=stockRangeB1(makeData([{c:112},{c:113},{h:113,l:111,c:111}]));
 assert.equal(r.status,"B2 WAIT BREAKOUT");
 assert.equal(r.stages[0].state,"SL HIT");
 assert.equal(r.stages[1].state,"ARMED");
 assert.equal(r.stages[2].state,"WAIT");
});

test("index B2 can confirm CALL after fresh breakout and next candle",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:112},{c:113}]));assert.equal(r.status,"B2 CONFIRMED");assert.equal(r.side,"CALL");assert.equal(r.sequence,2);});
test("index B3 can confirm PUT after fresh breakdown and next candle",()=>{const r=stockRangeB1(makeIndexData([{c:112},{c:105},{c:88},{c:95},{c:88},{c:87}]));assert.equal(r.status,"B3 CONFIRMED");assert.equal(r.side,"PUT");assert.equal(r.sequence,3);});


test("stock B2 confirms after fresh PUT breakdown and next candle",()=>{const r=stockRangeB1(makeData([{c:112},{c:105},{c:88},{c:87}]));assert.equal(r.status,"B2 CONFIRMED");assert.equal(r.sequence,2);assert.equal(r.side,"PUT");});
test("stock B3 confirms after fresh CALL breakout and next candle",()=>{const r=stockRangeB1(makeData([{c:112},{c:105},{c:88},{c:95},{c:112},{c:113}]));assert.equal(r.status,"B3 CONFIRMED");assert.equal(r.sequence,3);assert.equal(r.side,"CALL");});
test("stock cannot create a fourth attempt",()=>{const r=stockRangeB1(makeData([{c:112},{c:105},{c:88},{c:95},{c:112},{c:110}]));assert.match(r.status,/B3 FAILED/);assert.equal(r.stages[2].state,"FAILED");});
