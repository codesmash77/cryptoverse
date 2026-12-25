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

CryptoVerse checks for published releases quietly while visible and online. It refreshes only an idle tab after verifying the exact new worker and network-published revision, preserving the route, expressly selected sample view, supported chart range, theme and other stored preferences. Active calculator/analyzer inputs, chart inspection, open dialogs and soundtrack playback defer automatic refresh. A per-tab safety guard prevents repeated reload attempts for an identical update if the server still serves the old page. Manual **App updates → Check for updates → Install update → Continue → Reload** remains available. Other open tabs stay unchanged; the offline-notice worker activates naturally, never by forced activation, and no browser data is cleared. The build derives a deterministic source revision for the app and offline worker. Existing installations need to open this release once before automatic refresh is available.

To test locally, use `npm run build` then `npm start` on localhost. Service-worker registration is intentionally disabled in the development server.

## Soundtrack

**Neon Meridian** is an original 16-bar procedural synth score. Use the music-note button to play or stop it. The app synthesizes the sound locally and never autoplays.

## Showcase

![CryptoVerse cyberpunk dashboard showing the market overview in synthetic sample mode](docs/cryptoverse-dashboard.webp)

[Mobile dashboard (light theme)](docs/cryptoverse-mobile.webp) · [Footer and site policies](docs/cryptoverse-footer.webp) · [Crypto Analyzer](docs/cryptoverse-analyzer.webp) · [Asset detail](docs/cryptoverse-asset.png)

Screenshots use labeled synthetic sample data; the public app defaults to CoinLore.

On a phone or tablet, tap or swipe horizontally on a price/comparison chart to inspect observations. Vertical drags still scroll the page and pinch zoom remains available. Trading-pair and directory tables use native horizontal scrolling, with keyboard focus support.

Self-hosted OFL Oxanium, Barlow, and JetBrains Mono define the market terminal typography. No third-party font requests; the self-contained offline fallback embeds its local typefaces. Light mode uses cool olive instrument paper rather than white/lavender.

### Living network instrument

The decorative network now moves independently of market data or page hydration: a precessing wireframe sphere, shifting meridians, rotating calibration dial, orbiting satellite signals, and breathing field. The logo and atmospheric backdrop also move in both dark and light palettes. Animation is ornamental only; charts and financial figures remain stable until an actual data or user interaction changes them. The SVG pauses outside the viewport or when the document is hidden. Reduced-motion system settings disable decorative loops without obscuring content.

The Chromium motion regression (`tests/motion-browser.cjs`) verifies the no-JavaScript initial render, advancing animation in both themes at 320/390/768/1440 pixels, offscreen pause/resume, OS reduced-motion changes and no unsolicited third-party requests.

### Security candidate: cached static document hashes + request-time nonces

Six main public pages are prerendered. The production build deterministically derives exact SHA-256 hashes from their trusted generated inline scripts/styles and emits a restrictive route-specific CSP. A second build verifies executable content is byte-stable and every policy appears in the Next routes manifest. A mismatch fails the build. No unsigned inline script or unsafe-eval is allowed; styles use validated CSS classes. The exact account route and single-segment coin-detail route are request-time only, with unique cryptographic nonces and no-store responses. Unmatched nested paths continue to use the static 404 hashes, while a genuinely dynamic unknown asset gets a nonced 404. This trades sample coin-detail caching for safe handling of unknown provider IDs. Public market API caching is unchanged. The self-contained offline notice pins its exact static stylesheet hash; the worker has a separate restrictive policy. Optional legacy authentication configuration, rate limits and private account behavior remain untouched.

Production serves the verified hybrid policy; regression tests require exact served scripts, cached static routes, request-unique dynamic nonces, successful navigation, hydration and offline behavior. Netlify's optional preview toolbar is not whitelisted. Run `CRYPTO_DATA_MODE=sample npm run start -- --hostname 127.0.0.1 --port 8875` after the build, then `node tests/hybrid-csp-http.mjs` and the browser regression in `tests/hybrid-csp-browser.cjs` using the project's local test Chromium. No provider credentials needed. The build never learns CSP hashes from remote pages or request data. Generated document policies apply to the production build; the local development server retains HMR support without borrowing stale production hashes.

The isolated synthetic Chromium gate passed in CI before opening this held deploy preview. Hosted response headers and transformation remain separate release gates.

### Quick navigation

After scrolling, a compact Back control returns coin detail to the asset registry, and other sections to the dashboard. Top returns to the page's start. Both respect mobile safe areas, keyboard focus, reduced-motion scroll preference, and stay hidden while the compact menu, an editing input, policy dialog, or direct chart gesture is active.

Deploy-preview validation checks the immutable hosted worker revision before testing. A ready deploy's metadata alone is not sufficient if the checkout has not caught up with the Git ref.

Market tape and native scrollbars: theme-matched dark/light scrollbars, with vertical mouse-wheel input translated only when the quote strip actually overflows horizontally. Touch, keyboard, native horizontal trackpad movement, zoom gestures, and page scrolling at tape boundaries remain native.

Jade mint light palette and continuous decorative art: the network sculpture, ticker status accent, brand and footer traces remain alive by default; reduced-motion devices use gentler geometry rather than a frozen image. The footer Motion control restores/restarts full art, or returns to the device preference. Financial numbers, plots and quotations are never animated to suggest fictitious market movement.
