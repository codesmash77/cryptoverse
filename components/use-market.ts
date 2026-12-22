"use client";
import {useEffect,useState} from "react";
import {MARKET_CLOCK_MS, MARKET_REFRESH_MS, MARKET_RETURN_THROTTLE_MS, preferSnapshot, snapshotCanDisplay} from "../lib/quote-state";
type Outcome<T>={data:T|null;loading:boolean;error:boolean};
const SNAPSHOT="/api/market?kind=snapshot";
let snapshot:{value:unknown;until:number}|null=null;
let snapshotPending:Promise<unknown>|null=null;
const readMarket=async (url:string, parent?:AbortSignal, timeout=20_000)=>{
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(parent?.aborted)abort();else parent?.addEventListener("abort",abort,{once:true});
  const timer=setTimeout(abort,timeout);
  try{
    const response=await fetch(url,{signal:controller.signal,cache:"no-store"});
    if(!response.ok)throw Error();
    return await response.json() as unknown;
  }finally{
    clearTimeout(timer);
    parent?.removeEventListener("abort",abort);
  }
};
function sharedSnapshot(){
  if(snapshot&&snapshot.until>Date.now())return Promise.resolve(snapshot.value);
  if(snapshotPending)return snapshotPending;
  snapshotPending=readMarket(SNAPSHOT,undefined,16_000).then(value=>{
    if(snapshotCanDisplay(value)&&preferSnapshot(value,snapshot?.value))snapshot={value,until:Date.now()+15_000};
    return value;
  }).finally(()=>{snapshotPending=null;});
  return snapshotPending;
}
export function useMarketRequest<T>(kind:string,params:Record<string,string>={},enabled=true):Outcome<T>{
  const url="/api/market?"+new URLSearchParams({kind,...params}).toString();
  const [result,set]=useState<{url:string;value:T|null;error:boolean}|null>(null);
  useEffect(()=>{
    if(!enabled)return;
    const controller=new AbortController();
    const task=url===SNAPSHOT?sharedSnapshot():readMarket(url,controller.signal);
    task.then(value=>{if(!controller.signal.aborted)set({url,value:value as T,error:false});},
      ()=>{if(!controller.signal.aborted)set({url,value:null,error:true});});
    return()=>controller.abort();
  },[enabled,url]);
  if(!enabled)return {data:null,loading:false,error:false};
  return result?.url===url?{data:result.value,loading:false,error:result.error}:{data:null,loading:true,error:false};
}

// Display-time clock ticks independently of provider reads so a mounted tab
// cannot retain a "Live" label indefinitely. No storage writes or background
// polling. Other market views still use the original bounded one-shot hook.
export function useMarketClock(){
  const [now,setNow]=useState<number|null>(null);
  useEffect(()=>{
    const tick=()=>setNow(Date.now());
    tick();
    const timer=setInterval(tick,MARKET_CLOCK_MS);
    document.addEventListener("visibilitychange",tick);
    return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
  },[]);
  return now;
}
export function useMarketSnapshot<T>(){
  const [state,setState]=useState<Outcome<T>>({data:null,loading:true,error:false});
  const [attempt,refresh]=useState(0);
  useEffect(()=>{
    let live=true,pending=false,last=0;
    const run=(force=false)=>{
      if(document.hidden||pending||(!force&&Date.now()-last<MARKET_RETURN_THROTTLE_MS))return;
      if(!navigator.onLine){setState(s=>({...s,loading:false,error:true}));return;}
      pending=true;last=Date.now();
      void sharedSnapshot().then(next=>{
        if(!live)return;
        setState(s=>preferSnapshot(next,s.data)?{data:next as T,loading:false,error:false}:{...s,loading:false,error:true});
      },()=>{if(live)setState(s=>({...s,loading:false,error:true}));}).finally(()=>{pending=false;});
    };
    const wake=()=>run();
    const down=()=>setState(s=>({...s,loading:false,error:true}));
    const timer=setInterval(wake,MARKET_REFRESH_MS);
    document.addEventListener("visibilitychange",wake);
    window.addEventListener("online",wake);
    window.addEventListener("offline",down);
    run(true);
    return()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake);window.removeEventListener("offline",down);};
  },[attempt]);
  return {...state,retry:()=>refresh(a=>a+1)};
}
