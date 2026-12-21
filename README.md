# CryptoVerse / Market Terminal

**[Open CryptoVerse live](https://cryptoverse-terminal.netlify.app/)**

A Next.js market research app with a cyberpunk interface, market statistics, history-based returns, market analysis and a filtered reading room. The public default uses real USD market statistics, quotes and historical observations from [CoinLore](https://www.coinlore.com/). The dataset is for informational use, not real-time exchange execution. No transaction is placed.

## Run locally (Node 24)

    npm ci
    npm run dev
    npm test
    npm run typecheck
    npm run build
    npm start

## Data and hosting

Public routes require no account or market API key. The default `CRYPTO_DATA_MODE=coinlore` uses the 100 highest-ranked CoinLore assets, global metrics, and provider listings for sectors, exchanges and trading pairs. Quotes display the provider's last synchronization time. Chart coverage is 30-minute observations for the last day and up to 365 daily UTC closes. Historical returns use the close for each exact requested date and do not substitute nearby dates. CoinLore does not supply 3-year/5-year histories, blockchains/indexes directories, or current news through this integration. The News page links to clearly labeled evergreen primary resources and supports topic, asset and keyword filtering.

Set `CRYPTO_DATA_MODE=sample` for fully offline, visibly synthetic fixtures. Set `CRYPTO_DATA_MODE=licensed` only after securing the applicable provider/publisher permissions for the deployment to enable alternative CoinPaprika/CoinGecko and publisher endpoints.

See [.env.example](.env.example) for optional server-only authenticated provider access and the existing Cognito managed-login integration. Setup requires an HTTPS deployment origin, matching Cognito callback configuration and a separate AUTH_SECRET. None of these settings are included in the frontend bundle. Not configured is not equivalent to signed in.

[Feature parity and Netlify release checklist](docs/feature-parity.md). Review the release checklist before enabling any alternate external providers. The Netlify configuration uses its native Next.js adapter rather than a static export.

For same-origin migration, the retirement worker at /service-worker.js unregisters the old Create React App service worker and cleans only its scope-specific Workbox precache. The new app registers no service worker.

## Showcase

![CryptoVerse cyberpunk dashboard showing the market overview in synthetic sample mode](docs/cryptoverse-dashboard.webp)

[Mobile dashboard (light theme)](docs/cryptoverse-mobile.webp) · [Footer and site policies](docs/cryptoverse-footer.webp) · [Crypto Analyzer](docs/cryptoverse-analyzer.webp) · [Asset detail](docs/cryptoverse-asset.png)

Screenshots use labeled synthetic sample data; the public app defaults to CoinLore.
