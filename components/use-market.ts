"use client";
import {useEffect,useState} from "react";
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
    if(value&&typeof value==="object"&&Array.isArray((value as {assets?:unknown}).assets)&&
      ((value as {assets:unknown[]}).assets.length>0))snapshot={value,until:Date.now()+15_000};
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
