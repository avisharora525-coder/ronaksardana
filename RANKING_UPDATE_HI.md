# AJS TRADING PRO — Ranking and Data Mode Rules

## Global dashboard ranking
All 13 instruments (NIFTY, BANK NIFTY and 11 stocks) are ranked together:
1. TARGET ACHIEVED — highest CALL/PUT score first.
2. RUNNING — highest CALL/PUT score first.
3. IN RANGE / NEAR RANGE / WAITING — highest CALL/PUT score first.
4. FAILED / SL HIT / INVALIDATED / REVIEW REQUIRED — always last, highest score first.

Score is a technical setup-strength ranking, not a statistically validated win probability or profit guarantee. The score is sorted descending within each status group.

## Market data without broker API credentials
The ranking and dashboard UI can load, but real-time prices, candles, option-chain data and live trade-status updates require a market-data source. Without a broker/data API token the app cannot create genuine live market data. It must show WAITING / unavailable rather than fabricate prices or scores. Previously received valid data may remain visible as a stale snapshot.
