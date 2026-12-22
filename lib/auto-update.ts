const BUILD=/^[a-f0-9]{16}$/;
export const AUTO_IDLE_MS=8000, AUTO_CHECK_MS=60000;
export type AutoAttempt={from:string;target:string};
export function publishedWorkerVersion(text:string):string|null{
 if(text.length>256000)return null;
 const markers=[...text.matchAll(/^const VERSION = "([a-f0-9]{16})";$/gm)];
 return markers.length===1?markers[0][1]:null;
}
export function verifiedUpdateTarget(current:string,published:string|null,active:string|null,waiting:string|null):string|null{
 if(!BUILD.test(current)||!BUILD.test(published??"")||published===current)return null;
 return published===waiting||published===active?published:null;
}
export function automaticReloadAllowed(v:{visible:boolean;online:boolean;dirty:boolean;editing:boolean;modal:boolean;audio:boolean;inspecting:boolean;idleMs:number}){
 return v.visible&&v.online&&!v.dirty&&!v.editing&&!v.modal&&!v.audio&&!v.inspecting&&v.idleMs>=AUTO_IDLE_MS;
}
export function autoAttemptRecord(previous:unknown,from:string,target:string):AutoAttempt|null{
 if(!BUILD.test(from)||!BUILD.test(target)||from===target)return null;
 if(previous!==null){
  if(typeof previous!=="object"||!("from" in previous)||!("target" in previous)||typeof previous.from!=="string"||typeof previous.target!=="string"||!BUILD.test(previous.from)||!BUILD.test(previous.target))return null;
  if(previous.from===from&&previous.target===target)return null;
 }
 return {from,target};
}
