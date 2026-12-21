import "server-only";
export function licensedMarketData(){return process.env.CRYPTO_DATA_MODE?.trim()==="licensed";}
export function coinloreData(){return (process.env.CRYPTO_DATA_MODE??"coinlore").trim()==="coinlore";}
