// Match the actual route boundary, not an arbitrary prefix. Generic static
// 404s render a neutral menu and dashboard parent before hydration.
export function isCoinDetailPath(pathname:string):boolean {
  return /^\/crypto\/[^/]+$/.test(pathname);
}
export function quickParentPath(pathname:string):string|null {
  return pathname==="/" ? null : isCoinDetailPath(pathname) ? "/cryptocurrencies" : "/";
}
