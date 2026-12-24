const BUILD=/^[a-f0-9]{16}$/;
export const AUTO_IDLE_MS=8000,AUTO_CHECK_MS=60000,MAX_AUTO_ATTEMPTS=3;
const RETRY_DELAYS=[12000,30000,90000] as const;
export type AutoAttempt={from:string;target:string;attempts:number;at:number};
export function publishedWorkerVersion(text:string):string|null{
 if(text.length>256000)return null;
 const markers=[...text.matchAll(/^const VERSION = "([a-f0-9]{16})";$/gm)];
 return markers.length===1?markers[0][1]:null;
}
export function publishedPageVersion(text:string):string|null{
 if(text.length>1048576)return null;
 // Only one exact source-owned marker; do not parse/evaluate remote HTML.
 const markers=[...text.matchAll(/<meta\s+name=(["'])cv-build\1\s+content=(["'])([a-f0-9]{16})\2\s*\/?>/gi)];
 return markers.length===1?markers[0][3]:null;
}
const PUBLIC=new Set(["/","/cryptocurrencies","/pricetracker","/cryptoanalyzer","/returnscalc","/news"]);
export function publicUpdatePath(path:string):string|null{
 const clean=path.replace(/\/$/,"")||"/";
 return PUBLIC.has(clean)||/^\/crypto\/[a-z0-9][a-z0-9-]{0,74}$/.test(clean)?clean:null;
}
export function verifiedUpdateTarget(current:string,published:string|null,active:string|null,waiting:string|null):string|null{
 if(!BUILD.test(current)||!BUILD.test(published??"")||published===current)return null;
 return published===waiting||published===active?published:null;
}
export function automaticReloadAllowed(v:{visible:boolean;online:boolean;dirty:boolean;editing:boolean;modal:boolean;audio:boolean;inspecting:boolean;idleMs:number}){
 return v.visible&&v.online&&!v.dirty&&!v.editing&&!v.modal&&!v.audio&&!v.inspecting&&v.idleMs>=AUTO_IDLE_MS;
}
export function autoAttemptRecord(previous:unknown,from:string,target:string,now=Date.now()):AutoAttempt|null{
 if(!BUILD.test(from)||!BUILD.test(target)||from===target||!Number.isFinite(now)||now<0)return null;
 let attempts=0;
 if(previous!==null){
  if(!previous||typeof previous!=="object")return null;
  const p=previous as Record<string,unknown>;
  if(typeof p.from!=="string"||typeof p.target!=="string"||!BUILD.test(p.from)||!BUILD.test(p.target))return null;
  const legacy=p.at===undefined&&p.attempts===undefined;
  if(!legacy&&(!Number.isSafeInteger(p.attempts)||Number(p.attempts)<1||Number(p.attempts)>MAX_AUTO_ATTEMPTS||!Number.isFinite(p.at)||Number(p.at)<0||Number(p.at)>now+30000))return null;
  if(p.from===from&&p.target===target){
   attempts=legacy?1:Number(p.attempts);
   if(attempts>=MAX_AUTO_ATTEMPTS||!legacy&&now-Number(p.at)<RETRY_DELAYS[attempts-1])return null;
  }
 }
 return {from,target,attempts:attempts+1,at:now};
}
