# AJS TRADING PRO — Render पर चलाने की पूरी प्रक्रिया

## ZIP में क्या है
- `server.js`, `package.json`, `package-lock.json`
- `public/` में वेबसाइट की `index.html`, `app.js`, `style.css`, `disclaimer.html`, `trade-monitor.js`
- `tests/` में automated regression tests
- `.env.example` में केवल खाली/safe configuration placeholders
- कोई broker access token या वास्तविक `.env` शामिल नहीं है

## GitHub पर upload
1. ZIP को Extract करें।
2. Extract किए गए `stock-ranking--main` folder के अंदर की सभी files/folders GitHub repository के root में upload करें।
3. GitHub root में `server.js`, `package.json` और `public/` folder सीधे दिखना चाहिए।
4. `public/` के अंदर `index.html`, `app.js`, `style.css`, `disclaimer.html`, `trade-monitor.js` होने चाहिए।
5. `.env` कभी GitHub पर upload न करें।

## Render settings
- Root Directory: खाली छोड़ें (यदि GitHub repository root में `package.json` है)
- Build Command: `npm install`
- Start Command: `npm start`

Render → Environment में ये variables manually add करें:
- `NODE_ENV` = `production`
- `AJS_API_KEY` = कम से कम 32 characters का नया random secret
- `PAPER_TRADING_DEFAULT` = `true`
- `AJS_TRADING_MODE` = `paper`
- `REAL_TRADING_ENABLED` = `false`
- `UPSTOX_ACCESS_TOKEN` = आपका valid Upstox access token (केवल Render Environment में)

यदि AI stock Q&A चाहिए तो `OPENAI_API_KEY` अलग से configure करें। यह optional है।

Deploy के बाद वेबसाइट खोलें। API access key prompt आने पर Render में set किया गया वही `AJS_API_KEY` डालें। यह key केवल current browser tab session में रखी जाती है।

## Safety
- इस package में Paper Trading default ON है।
- Real broker orders और automatic orders OFF / fail-closed रखे गए हैं।
- Live market data तभी आएगा जब valid Upstox token, सही permissions और सही instrument data उपलब्ध हों।
- इस package की local automated tests live Upstox/Render account integration या profitable trading की गारंटी नहीं हैं।
- Real orders enable न करें; इस build में live order execution और complete broker-side SL/target lifecycle validated नहीं है।

## Local Windows 11
1. Node.js 18 या नया install करें।
2. `.env.example` की copy बनाकर उसका नाम `.env` रखें और local values भरें।
3. Project folder में Command Prompt खोलें।
4. `npm install` चलाएं।
5. `npm start` चलाएं।
6. Browser में `http://localhost:3000` खोलें।

## Checks
- `npm run check` — JavaScript syntax check
- `npm test` / `npm run test:all` — automated tests
