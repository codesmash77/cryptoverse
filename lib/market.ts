export type Asset = {
  id: string; symbol: string; name: string; glyph: string; color: string;
  price: number; change: number|null; seven: number|null; cap: number|null; volume: number|null;
  category: string; description: string; legacy?: string;
  providerId?: string; rank?: number; circulatingSupply?: number|null; totalSupply?: number|null; maxSupply?: number|null; ath?: number|null; timestamp?: number|null;
};

export type SampleAsset=Asset&{change:number;seven:number;cap:number;volume:number};
export const assets: readonly SampleAsset[] = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", glyph: "₿", color: "#ffae59", price: 97428.36, change: 2.84, seven: 8.31, cap: 1.93e12, volume: 36.43e9, category: "Digital money", legacy: "Qwsogvtv82FCd", description: "Bitcoin is a peer-to-peer network for transferring value. Its proof-of-work consensus does not depend on a central issuer." },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", glyph: "◆", color: "#a899ff", price: 3248.72, change: 1.42, seven: 5.82, cap: 391.12e9, volume: 17.04e9, category: "Smart contracts", legacy: "razxDUgYGNAdQ", description: "Ethereum is a proof-of-stake blockchain that runs smart contracts. ETH is used to pay network fees and secure the network through staking." },
  { id: "tether", symbol: "USDT", name: "Tether", glyph: "₮", color: "#4fe7b4", price: 1.0001, change: 0.01, seven: 0.02, cap: 142.21e9, volume: 58.03e9, category: "Stablecoin", legacy: "HIVsRcGKkPFtW", description: "Tether issues USDT, a token designed to track the US dollar. Stablecoins have issuer, liquidity and depeg risks." },
  { id: "xrp", symbol: "XRP", name: "XRP", glyph: "✕", color: "#77d9f6", price: 2.39, change: -0.62, seven: 3.91, cap: 138.48e9, volume: 2.53e9, category: "Payments", legacy: "-l8Mn2pVlRs-p", description: "XRP is the native asset of the XRP Ledger, a distributed ledger designed for payments and asset exchange." },
  { id: "bnb", symbol: "BNB", name: "BNB", glyph: "◇", color: "#ffe678", price: 684.52, change: 0.96, seven: 2.43, cap: 98.58e9, volume: 1.86e9, category: "Smart contracts", legacy: "WcwrkfNI4FUAe", description: "BNB is used for transaction fees and other activity in the BNB Chain ecosystem." },
  { id: "solana", symbol: "SOL", name: "Solana", glyph: "≋", color: "#9bfcae", price: 187.36, change: 4.53, seven: 12.65, cap: 90.71e9, volume: 4.71e9, category: "Smart contracts", legacy: "zNZHO_Sjf", description: "Solana is a proof-of-stake blockchain designed for high-throughput transactions and applications." },
  { id: "usd-coin", symbol: "USDC", name: "USDC", glyph: "$", color: "#82b6ff", price: 0.9999, change: -0.01, seven: 0.01, cap: 58.81e9, volume: 5.25e9, category: "Stablecoin", legacy: "aKzUVe4Hh_CON", description: "USDC is a token designed to track the US dollar. Its liquidity and redemption conditions depend on the venue and issuer." },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin", glyph: "Ð", color: "#efbe74", price: 0.2642, change: -1.72, seven: -0.94, cap: 39.09e9, volume: 1.17e9, category: "Digital money", description: "Dogecoin began as a community-driven cryptocurrency and uses proof-of-work mining." },
  { id: "cardano", symbol: "ADA", name: "Cardano", glyph: "✺", color: "#6594ff", price: 0.8824, change: -0.34, seven: 4.28, cap: 31.54e9, volume: 0.92e9, category: "Smart contracts", description: "Cardano is a proof-of-stake platform for smart contracts and digital assets." },
  { id: "avalanche", symbol: "AVAX", name: "Avalanche", glyph: "▲", color: "#ff818d", price: 34.78, change: 3.16, seven: 9.27, cap: 14.33e9, volume: 0.56e9, category: "Smart contracts", description: "Avalanche is a smart contract platform with multiple networks and a native asset used for fees and staking." },
  { id: "chainlink", symbol: "LINK", name: "Chainlink", glyph: "⬡", color: "#7196ff", price: 20.84, change: -2.47, seven: -4.21, cap: 13.31e9, volume: 0.58e9, category: "Oracle networks", description: "Chainlink provides oracle services that connect smart contracts to data outside their blockchain." },
  { id: "litecoin", symbol: "LTC", name: "Litecoin", glyph: "Ł", color: "#a9bcdf", price: 104.91, change: 1.35, seven: 1.74, cap: 7.91e9, volume: 0.49e9, category: "Digital money", description: "Litecoin is a proof-of-work cryptocurrency designed for peer-to-peer transfers." }
];

export const ranges = ["3H", "24H", "7D", "30D", "90D", "1Y", "3Y", "5Y"] as const;
export type Range = (typeof ranges)[number];
const rangeData = { "3H": {points:19,minutes:10,drift:.55}, "1Y": {points:74,minutes:7200,drift:6}, "3Y": {points:74,minutes:21600,drift:6.7}, "5Y": {points:74,minutes:36000,drift:7.3}, "24H": { points: 31, minutes: 48, drift: 1 }, "7D": { points: 43, minutes: 240, drift: 2.1 }, "30D": { points: 61, minutes: 720, drift: 3.5 }, "90D": { points: 61, minutes: 2160, drift: 5.1 } };
export const sampleAsOf = Date.UTC(2025, 0, 15, 20);
export const compact = Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const currency = Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const smallCurrency = Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4, minimumFractionDigits: 2 });
// Never label a nonzero price or return as zero. Compact scientific USD
// explicitly displays sub-micro values without hundreds of leading zeros.
const microCurrency=Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:10});
const scientific=(value:number)=>value.toExponential(3).replace(/\.?0+e/,"e");
export const usd=(value:number)=>{
 if(!Number.isFinite(value))return "Unavailable";
 const magnitude=Math.abs(value);
 if(value!==0&&magnitude<1e-6)return (value<0?"-":"")+"$"+scientific(magnitude);
 return (value!==0&&magnitude<.0001?microCurrency:value!==0&&magnitude<3?smallCurrency:currency).format(value);
};
export const moneyCompact=(value:number)=>!Number.isFinite(value)?"Unavailable":Math.abs(value)<1?usd(value):(value<0?"-":"")+"$"+compact.format(Math.abs(value));
export const percent=(value:number)=>!Number.isFinite(value)?"Unavailable":(value>0?"+":"")+(value!==0&&Math.abs(value)<.005?scientific(value):value.toFixed(2))+"%";
export function priceDomain(values:readonly number[]){
 if(!values.length||values.some(v=>!Number.isFinite(v)||v<0))return null;
 const floor=Math.min(...values),ceiling=Math.max(...values),span=Math.max(ceiling-floor,ceiling*.0002,Number.MIN_VALUE);
 const min=Math.max(0,floor-span*.12),max=Math.min(Number.MAX_VALUE,ceiling+span*.08);
 return max>min?{min,max}:{min:Math.max(0,floor-span),max:ceiling===Number.MAX_VALUE?ceiling:Math.max(ceiling+span,Number.MIN_VALUE)};
}
export const findAsset = (id: string) => assets.find(a => a.id === id.toLowerCase() || a.symbol.toLowerCase() === id.toLowerCase() || a.legacy === id);

export type Point = { timestamp: number; price: number };
export function series(asset: Asset, range: Range): Point[] {
  const conf = rangeData[range];
  const seed = [...asset.symbol].reduce((n, c) => n + c.charCodeAt(0), 0);
  const drift = ((range === "24H" ? asset.change : asset.seven) ?? 0) / 100 * conf.drift;
  const swing = asset.category === "Stablecoin" ? .0003 : range === "24H" ? .010 : range === "7D" ? .022 : .045;
  return Array.from({ length: conf.points }, (_, i) => {
    const t = i / (conf.points - 1);
    const last = t === 1;
    const wave = (Math.sin(i * .55 + seed) * .38 + Math.sin(i * 1.77 + seed * .13) * .22 + Math.sin(t * Math.PI * 7 + seed * .03) * .63) * Math.sin(t * Math.PI);
    const knee = Math.max(0, (t - .48) * (.88 - t)) * 2.6;
    const startRatio = 1 / Math.max(.15, 1 + drift);
    const ratio = startRatio + (1 - startRatio) * t + swing * wave + swing * knee * ((asset.change ?? 0) < 0 ? -1 : 1);
    return { timestamp: sampleAsOf - (conf.points - 1 - i) * conf.minutes * 60 * 1000, price: last ? asset.price : asset.price * Math.max(.08, ratio) };
  });
}

export function searchAssets(query: string): Asset[] {
  const needle = query.trim().toLowerCase();
  return assets.filter(a => [a.id, a.name, a.symbol, a.category].some(str => str.toLowerCase().includes(needle)));
}

export function returns(amount: number, buy: number, sell: number) {
  if (![amount, buy, sell].every(Number.isFinite) || amount <= 0 || buy <= 0 || sell < 0) return null;
  const cost=amount*buy,value=amount*sell,difference=sell-buy,delta=amount*difference,roi=difference/buy*100;
  if(cost<=0||sell>0&&value<=0||sell!==buy&&delta===0)return null;
  return [cost,value,delta,roi].every(Number.isFinite)?{cost,value,delta,roi}:null;
}
