import {assets,findAsset,ranges,sampleAsOf,series,type Asset,type Point,type Range} from "./market.ts";
import {dayKey,providerIds,toProviderId,validISODate,type DirectoryRow,type MarketPair} from "./provider-model.ts";

/** No network or external data. All numbers in this module are deliberately synthetic. */
export const SAMPLE_SOURCE="CryptoVerse simulation";
export function sampleAsset(id:string){const pid=toProviderId(id);return findAsset(id)??assets.find(a=>providerIds[a.id]===pid);}
const source={source:SAMPLE_SOURCE,sample:true};
const indexes={
 tags:[["Digital money","Assets tagged",22,"Illustrative asset class"],["Smart contracts","Assets tagged",34,"Illustrative asset class"],["Stablecoins","Assets tagged",14,"Illustrative asset class"],["Oracle networks","Assets tagged",9,"Illustrative asset class"]],
 exchanges:[["Atlas Demo Exchange","24h volume (USD)",23400000,"Simulated spot"],["Nightline Demo Exchange","24h volume (USD)",14400000,"Simulated spot"],["Orbit Demo Exchange","24h volume (USD)",9100000,"Simulated derivatives"]],
 platforms:[["Atlas Demo Chain","Chain identifier",14601,"Simulated network"],["Orbit Demo Chain","Chain identifier",14602,"Simulated network"],["Nightline Demo Chain","Chain identifier",14603,"Simulated network"]],
 indexes:[["Sample broad-market index","Index value",107.32,"Illustrative rebased basket"],["Sample payments index","Index value",94.27,"Illustrative rebased basket"],["Sample network index","Index value",112.69,"Illustrative rebased basket"]],
} satisfies Record<string,Array<[string,string,number,string]>>;
type Directory=keyof typeof indexes;
function directory(kind:string){const rows:DirectoryRow[]=(indexes[kind as Directory]??[]).map(([name,metric,value,detail],i)=>({name,metric,value,detail,rank:i+1}));return {rows,count:rows.length,issue:rows.length?null:"Unknown sample directory.",...source};}
function samplePairs(asset:Asset):MarketPair[]{return [0,1,2,3,4].map((i)=>({pair:asset.symbol+"/"+["USD","USDT","USDC","USD","USDT"][i],exchange:["Atlas Demo Exchange","Nightline Demo Exchange","Orbit Demo Exchange","Morrow Demo Exchange","Lantern Demo Exchange"][i],price:asset.price*(.996+i/450),volume:asset.volume===null?null:asset.volume/(i+3),url:null,category:i<4?"Sample spot":"Sample derivatives"}));}
function demoPrice(asset:Asset,date:string){const index=Math.round((Date.parse(date+"T00:00:00Z")-sampleAsOf)/86400000);const salt=[...asset.id].reduce((n,c)=>n+c.charCodeAt(0),0);const factor=1+.14*Math.sin(index/33+salt)+.07*Math.cos(index/9+salt/37)+.18*Math.sin(index/195+salt);
 return Math.max(.001,asset.price*factor);}
const items=[
 {title:"Bitcoin: how peer-to-peer transactions are recorded",link:"https://bitcoin.org/bitcoin.pdf",categories:["Bitcoin","Protocols"],source:"CryptoVerse learning shelf"},
 {title:"Ethereum: an introduction to accounts and smart contracts",link:"https://ethereum.org/en/developers/docs/",categories:["Ethereum","Smart contracts"],source:"CryptoVerse learning shelf"},
 {title:"Stablecoins: what supports a price peg",link:"https://ethereum.org/en/stablecoins/",categories:["Stablecoins","USDC","Tether"],source:"CryptoVerse learning shelf"},
 {title:"Solana: learn the fundamentals of its network",link:"https://solana.com/docs",categories:["Solana","Smart contracts"],source:"CryptoVerse learning shelf"},
].map(i=>({...i,published:new Date(sampleAsOf).toISOString()}));
export function demoResponse(kind:string,id:string,range:string,start:string,end:string){
 const asset=sampleAsset(id);
 if(kind==="snapshot"){
   const queries=assets.map((a,i)=>({...a,rank:i+1,ath:a.price*1.37,totalSupply:Math.round(a.cap/a.price*1.07),circulatingSupply:Math.round(a.cap/a.price)}));
   const cap=queries.reduce((n,a)=>n+a.cap,0);
   return {assets:queries,mode:"Sample",stamp:null,global:{cap,volume:queries.reduce((n,a)=>n+a.volume,0),dominance:queries[0].cap/cap*100,cryptocurrencies:queries.length,exchanges:5,marketPairs:queries.length*5,timestamp:null},...source};
 }
 if(kind==="news")return {items,sources:[SAMPLE_SOURCE],...source};
 if(kind==="detail")return {asset:asset?{...asset,rank:assets.indexOf(asset)+1,ath:asset.price*1.37,totalSupply:Math.round(asset.cap/asset.price*1.07),circulatingSupply:Math.round(asset.cap/asset.price)}:null,detail:asset?{description:asset.description,tags:[asset.category],references:[],type:"Sample asset",active:null}:null,pairs:asset?samplePairs(asset):[],issue:asset?null:"This asset is not in the demo universe.",...source};
 if(kind==="directory")return directory(id);
 if(kind!=="returns"&&kind!=="history")return null;
 if(!asset)return {entry:null,exit:null,points:[],issue:"Select an asset in the demo universe.",...source};
 if(kind==="history"&&ranges.includes(range as Range))return {points:series(asset,range as Range),issue:null,...source};
 const valid=validISODate(start)&&validISODate(end)&&start<=end&&end<=dayKey(Date.now());
 const span=valid?Math.round((Date.parse(end)-Date.parse(start))/86400000):0;
 if(!valid||span>1825)return {entry:null,exit:null,points:[],issue:"Use valid UTC dates in order, without future dates or a span over five years.",...source};
 if(kind==="returns")return {entry:demoPrice(asset,start),exit:demoPrice(asset,end),issue:null,...source};
 const points:Point[]=Array.from({length:span+1},(_,i)=>{const timestamp=Date.parse(start)+i*86400000;return {timestamp,price:demoPrice(asset,dayKey(timestamp))};});
 return {points,issue:null,...source};
}
