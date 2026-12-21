"use client";
import {useEffect,useState} from "react";
type Outcome<T>={data:T|null;loading:boolean;error:boolean};
export function useMarketRequest<T>(kind:string,params:Record<string,string>={},enabled=true):Outcome<T>{
  const url="/api/market?"+new URLSearchParams({kind,...params}).toString();
  const [result,set]=useState<{url:string;value:T|null;error:boolean}|null>(null);
  useEffect(()=>{if(!enabled)return;const c=new AbortController();fetch(url,{signal:c.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<T>;}).then(value=>{if(!c.signal.aborted)set({url,value,error:false});}).catch(()=>{if(!c.signal.aborted)set({url,value:null,error:true});});return()=>c.abort();},[enabled,url]);
  if(!enabled)return {data:null,loading:false,error:false};
  return result?.url===url?{data:result.value,loading:false,error:result.error}:{data:null,loading:true,error:false};
}
