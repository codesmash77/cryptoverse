# CryptoVerse: legacy route parity and deployment checks

The public default uses the free CoinLore provider with a visible backlink. No market-data account or key is required. Optional Cognito is disabled unless configured. Synthetic sample mode uses no upstream sources.

| Original surface | Current route and behavior | Public data limits |
| --- | --- | --- |
| Dashboard | `/`: global market cap, market volume, BTC dominance, asset/exchange/pair counts, movers and chart | CoinLore aggregates and last quote sync timestamp. Any fallback is labeled synthetic. |
| Cryptocurrencies | `/cryptocurrencies`: searchable sortable ranked asset registry | Top 100 CoinLore assets, not the entire global universe. |
| PriceTracker | `/pricetracker`: quote table and interactive price history | Last 24h at 30-minute resolution or up to one year of daily closes. |
| Crypto Analyzer | `/cryptoanalyzer`: rebased two-asset chart, sectors, exchanges and trading pairs | Exact UTC timestamp intersection; platform/index directories and multi-year history not provided in CoinLore mode. |
| Returns Calculator | `/returnscalc`: exact UTC entry/exit closes and P/L by quantity, plus manual-price simulator | At most 365 completed UTC days. No closest-date substitution and no actual trades. |
| News | `/news`: topic/asset filters, search and publisher/resource links | Evergreen reading, not current publisher headlines in the public default. |
| Asset detail | `/crypto/:coinId`: quote, provider-supplied supply/market data, history and pairs | Known legacy asset identifiers supported. Unreported fields, such as ATH, are unavailable. |
| Login and sign-out | `/account`: optional, real Cognito OAuth via Auth.js | Hosted user pool and callback configuration required; the public default has no account gate. |

## Netlify deployment checklist

- Set Node 24, let Netlify install its current supported Next.js adapter and keep the server routes. Do not choose a static export.
- Use `CRYPTO_DATA_MODE=coinlore` or leave it unset. Ensure no stale host environment override sets sample mode. A licensed alternative is available only after obtaining the necessary rights for all enabled market and news sources.
- Use the app name for the Netlify subdomain where available. If it is taken, choose a short, meaningful variant. Disable the Netlify badge and verify it is absent from the published site. Keep the verified primary URL in the README and repository About section.
- Smoke test every page, the dynamic market endpoint and at least one exact-date return on the assigned public host before announcing it.
- If enabling account access, configure the exact HTTPS origin and Cognito callback `/api/auth/callback/cognito`. First test with an authorized non-production Cognito account.
- Treat a provider outage and a successful synthetic preview as different states; check the source and quote timestamp during smoke tests.
