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

Public routes require no account or market API key. The default `CRYPTO_DATA_MODE=coinlore` uses the 100 highest-ranked CoinLore assets, global metrics, and provider listings for sectors, exchanges and trading pairs. Quotes display the provider's last synchronization time in UTC. Visible market tabs check at most every two minutes and refresh when revisited after a pause; hidden tabs don't poll. A mounted quote ages from Live to Delayed, even if no new response arrives. If a refresh fails, the tab retains the last verified provider snapshot in memory and marks it as such. If there has been no provider quote, it shows an unavailable state. Select **View sample market** or **View sample asset** to intentionally see labeled synthetic illustrations. Sample data never replaces failed provider quotes automatically. Unreported metrics are displayed as unavailable, not zero. Chart coverage is 30-minute observations for the last day and up to 365 daily UTC closes. Historical returns use the close for each exact requested date and do not substitute nearby dates. CoinLore does not supply 3-year/5-year histories, blockchains/indexes directories, or current news through this integration. The News page links to clearly labeled evergreen primary resources and supports topic, asset and keyword filtering.

Set `CRYPTO_DATA_MODE=sample` for self-contained, visibly synthetic local fixtures. Set `CRYPTO_DATA_MODE=licensed` only after securing the applicable provider/publisher permissions for the deployment to enable alternative CoinPaprika/CoinGecko and publisher endpoints.

See [.env.example](.env.example) for optional server-only authenticated provider access and the existing Cognito managed-login integration. Setup requires an HTTPS deployment origin, matching Cognito callback configuration and a separate AUTH_SECRET. None of these settings are included in the frontend bundle. Not configured is not equivalent to signed in.

[Feature parity and Netlify release checklist](docs/feature-parity.md). Review the release checklist before enabling any alternate external providers. The Netlify configuration uses its native Next.js adapter rather than a static export.

## Install and offline use

On the HTTPS site, select **Install CryptoVerse** near the footer or use your browser’s install option. On iPhone or iPad, use Safari’s **Share → Add to Home Screen**. Installation is optional and never prompted automatically by CryptoVerse.

Market data requires a connection. The installed app shows an offline notice rather than cached quotes. The service worker stores only `/offline.html`; it does not cache API calls, account/authentication pages, Next.js data requests or third-party responses. The dedicated legacy `/service-worker.js` remains available for retiring old Create React App installs.

Use **App updates → Check for updates** near the footer, including in the installed app. Select **Install update**, Continue, then **Reload** to fetch the new online app in this tab only. Other tabs stay open with their current inputs. A tab with changed inputs is not automatically reloaded; finish or copy your work first. CryptoVerse’s worker never caches app pages or scripts, so online navigation can use the new app while the older offline-notice worker waits. App and worker builds are shown separately; the app never forces worker activation. Nothing clears stored preferences or account data. The build derives a deterministic source revision for the app and offline worker.

To test locally, use `npm run build` then `npm start` on localhost. Service-worker registration is intentionally disabled in the development server.

## Soundtrack

**Neon Meridian** is an original 16-bar procedural synth score. Use the music-note button to play or stop it. The app synthesizes the sound locally and never autoplays.

## Showcase

![CryptoVerse cyberpunk dashboard showing the market overview in synthetic sample mode](docs/cryptoverse-dashboard.webp)

[Mobile dashboard (light theme)](docs/cryptoverse-mobile.webp) · [Footer and site policies](docs/cryptoverse-footer.webp) · [Crypto Analyzer](docs/cryptoverse-analyzer.webp) · [Asset detail](docs/cryptoverse-asset.png)

Screenshots use labeled synthetic sample data; the public app defaults to CoinLore.

On a phone or tablet, tap or swipe horizontally on a price/comparison chart to inspect observations. Vertical drags still scroll the page and pinch zoom remains available. Trading-pair and directory tables use native horizontal scrolling, with keyboard focus support.

Self-hosted OFL Oxanium, Barlow, and JetBrains Mono define the market terminal typography. No third-party font requests; the self-contained offline fallback embeds its local typefaces. Light mode uses cool olive instrument paper rather than white/lavender.

### Security candidate: nonce-scoped documents

This candidate generates a fresh cryptographic CSP nonce for each server-rendered document. Next receives the policy before rendering and marks the framework scripts; the pre-paint theme bootstrap receives the same nonce. Production does not allow unsigned inline scripts, eval, or inline style attributes. Coin colors come from a finite validated CSS palette rather than HTML styles. The offline-only notice remains self-contained via the exact SHA-256 of its static stylesheet. The public API and worker policies are separate; provider caching is unchanged. Authentication configuration, secrets, rate limits, and account data are unchanged. The optional legacy authentication handler retains its existing policy until separately configured and verified.

This is a candidate, not a production approval: per-document nonces require server rendering, so deploy-preview cache headers, latency, CSP and browser hydration must be checked before promotion. `tests/strict-csp-browser.cjs` exercises direct documents and nonces, theme persistence, audio, valid/invalid market API, rejected unsigned scripts, and the offline notice. Use `CRYPTO_DATA_MODE=sample` for deterministic local testing. No provider credentials are needed. The generated version includes `proxy.ts`.

Preview safety: branch and deploy-preview contexts use sample data and leave APP_ORIGIN empty; do not promote this branch automatically. Validate the hosted CSP and cache policy on the preview URL first.
