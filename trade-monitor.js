(function (root) {
  'use strict';

  // TSL rule: activate after price reaches +1R; trail one initial-risk (1R)
  // behind the best favourable excursion. The stop can tighten, never widen.
  function update(trade, candles, livePrice, now = Date.now()) {
    if (!trade || trade.status !== 'RUNNING') return trade;
    const side = String(trade.side || '').toUpperCase();
    if (!Number.isFinite(Number(trade.lockedEntry))) trade.lockedEntry = Number(trade.entry);
    if (!Number.isFinite(Number(trade.lockedTarget))) trade.lockedTarget = Number(trade.target);
    if (!Number.isFinite(Number(trade.lockedSL))) trade.lockedSL = Number(trade.sl);
    if (!trade.planLockedAt) trade.planLockedAt = Number(trade.confirmedAt) || now;
    let entry = Number(trade.lockedEntry); const target = Number(trade.lockedTarget), initialSL = Number(trade.lockedSL);
    if (!Number.isFinite(entry) && Number.isFinite(target) && Number.isFinite(initialSL)) { entry = (target + initialSL) / 2; trade.lockedEntry = entry; }
    if (!['CALL', 'PUT'].includes(side) || !Number.isFinite(entry) || !Number.isFinite(target) || !Number.isFinite(initialSL)) return trade;
    const risk = Math.abs(entry - initialSL);
    if (!(risk > 0)) return trade;
    if (!Number.isFinite(Number(trade.trailingSL))) trade.trailingSL = initialSL;
    if (typeof trade.tslActive !== 'boolean') trade.tslActive = false;
    const dayKey = value => {
      const d = new Date(value);
      if (!Number.isFinite(d.getTime())) return '';
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    };
    const referenceNow = arguments.length < 4 && Array.isArray(candles) && candles.length ? (new Date(candles[candles.length - 1]?.t).getTime() + 300000) : now;
    const today = dayKey(referenceNow);
    const todayRows = (Array.isArray(candles) ? candles : []).map(row => ({ t: new Date(row?.t).getTime(), h: Number(row?.h), l: Number(row?.l) }))
      .filter(row => Number.isFinite(row.t) && dayKey(row.t) === today && Number.isFinite(row.h) && Number.isFinite(row.l) && row.h >= row.l)
      .sort((a, b) => a.t - b.t);
    if (todayRows.length) { trade.dayHigh = Math.max(...todayRows.map(r => r.h)); trade.dayLow = Math.min(...todayRows.map(r => r.l)); trade.dayRangeUpdatedAt = referenceNow; }
    trade.entry = entry; trade.target = target;
    const rows = (Array.isArray(candles) ? candles : []).map(row => ({ t: new Date(row?.t).getTime(), h: Number(row?.h), l: Number(row?.l) }))
      .filter(row => Number.isFinite(row.t) && dayKey(row.t) === today && row.t >= (Number(trade.confirmedAt) || 0) - 1000 && row.t > (Number(trade.tslProcessedThrough) || 0) && Number.isFinite(row.h) && Number.isFinite(row.l) && row.h >= row.l)
      .sort((a, b) => a.t - b.t);
    if (rows.length) {
      trade.highSinceEntry = Math.max(Number(trade.highSinceEntry) || -Infinity, ...rows.map(r => r.h));
      trade.lowSinceEntry = Math.min(Number(trade.lowSinceEntry) || Infinity, ...rows.map(r => r.l));
    }
    const applyTrail = (high, low) => {
      if (side === 'CALL') {
        if (high >= entry + risk) trade.tslActive = true;
        if (trade.tslActive) trade.trailingSL = Math.max(Number(trade.trailingSL), high - risk);
      } else {
        if (low <= entry - risk) trade.tslActive = true;
        if (trade.tslActive) trade.trailingSL = Math.min(Number(trade.trailingSL), low + risk);
      }
      trade.sl = trade.trailingSL;
    };
    for (const row of rows) {
      trade.tslProcessedThrough = row.t;
      const stop = Number(trade.trailingSL);
      const targetTouched = side === 'CALL' ? row.h >= target : row.l <= target;
      const stopTouched = side === 'CALL' ? row.l <= stop : row.h >= stop;
      if (targetTouched && stopTouched) {
        trade.status = 'REVIEW REQUIRED'; trade.completedAt = row.t + 300000;
        trade.hitSource = 'Target and active SL/TSL touched in the same 5-minute candle; sequence cannot be confirmed.'; return trade;
      }
      if (targetTouched) {
        trade.status = 'TARGET ACHIEVED'; trade.completedAt = row.t + 300000; trade.targetHitPrice = side === 'CALL' ? row.h : row.l; trade.hitSource = 'Completed 5-minute candle'; return trade;
      }
      if (stopTouched) {
        trade.status = 'SL HIT'; trade.completedAt = row.t + 300000; trade.stopHitPrice = side === 'CALL' ? row.l : row.h;
        trade.hitSource = trade.tslActive ? 'Trailing stop-loss hit' : 'Initial stop-loss hit'; return trade;
      }
      // Apply the new trailing level only after this completed candle is evaluated.
      applyTrail(row.h, row.l);
    }
    const price = Number(livePrice);
    if (Number.isFinite(price) && price > 0) {
      applyTrail(price, price);
      const stop = Number(trade.trailingSL);
      const targetTouched = side === 'CALL' ? price >= target : price <= target;
      const stopTouched = side === 'CALL' ? price <= stop : price >= stop;
      if (targetTouched && !stopTouched) { trade.status = 'TARGET ACHIEVED'; trade.completedAt = now; trade.targetHitPrice = price; trade.hitSource = 'Live underlying LTP'; }
      else if (stopTouched && !targetTouched) { trade.status = 'SL HIT'; trade.completedAt = now; trade.stopHitPrice = price; trade.hitSource = trade.tslActive ? 'Trailing stop-loss hit · live LTP' : 'Initial stop-loss hit · live LTP'; }
    }
    trade.sl = trade.trailingSL;
    return trade;
  }
  const api = { update };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.AJSTradeMonitor = api;
})(typeof window !== 'undefined' ? window : globalThis);
