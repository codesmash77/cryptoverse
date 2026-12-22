"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PWA_BUILD } from "../lib/pwa-release";
import {AUTO_CHECK_MS,AUTO_IDLE_MS,automaticReloadAllowed,autoAttemptRecord,publishedWorkerVersion,verifiedUpdateTarget} from "../lib/auto-update";
const code = /^[a-f0-9]{16}$/;
const AUTO_KEY="cv-auto-refresh-v1";
function message(worker: ServiceWorker, data: object, ms=5000): Promise<Record<string,unknown>|null> {
  return new Promise(resolve=>{const channel=new MessageChannel();const finish=(v:Record<string,unknown>|null)=>{clearTimeout(timer);channel.port1.close();resolve(v);};const timer=window.setTimeout(()=>finish(null),ms);channel.port1.onmessage=e=>finish(e.data&&typeof e.data==="object"?e.data:null);try{worker.postMessage(data,[channel.port2]);}catch{finish(null);}});
}
async function version(worker: ServiceWorker|null): Promise<string|null> {if(!worker)return null;const v=(await message(worker,{type:"CV_UPDATE_VERSION"},1500))?.version;return typeof v==="string"&&code.test(v)?v:null;}
async function publishedVersion(){
  const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),5500);
  try{const r=await fetch("/sw.js",{cache:"no-store",credentials:"omit",redirect:"error",signal:abort.signal});if(!r.ok||!/(?:java|ecma)script/i.test(r.headers.get("Content-Type")??""))return null;return publishedWorkerVersion(await r.text());}
  catch{return null;}finally{clearTimeout(timer);}
}
function waitInstalling(reg:ServiceWorkerRegistration):Promise<void>{const w=reg.installing;if(!w)return Promise.resolve();return new Promise(resolve=>{const finish=()=>{clearTimeout(timer);w.removeEventListener("statechange",sync);resolve();};const sync=()=>{if(["installed","activated","redundant"].includes(w.state))finish();};const timer=window.setTimeout(finish,5000);w.addEventListener("statechange",sync);sync();});}
const updateBounded=(r:ServiceWorkerRegistration)=>Promise.race([r.update().catch(()=>{}),new Promise<void>(resolve=>window.setTimeout(resolve,6500))]);
const closeAdvice="The offline notice worker activates naturally when older CryptoVerse windows close. No browser data needs clearing.";
export function UpdateControls({registration,offline}:{registration:ServiceWorkerRegistration|null;offline:boolean}) {
  const pathname=usePathname();
  const [waiting,setWaiting]=useState<string|null>(null),[active,setActive]=useState<string|null>(null),[status,setStatus]=useState("CryptoVerse checks for updates while this tab is idle.");
  const [checking,setChecking]=useState(false),[available,setAvailable]=useState(false),[reloadReady,setReloadReady]=useState(false),[changed,setChanged]=useState(false);
  const dirty=useRef(false),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),busy=useRef(false),autoBusy=useRef(false),epoch=useRef(0),prepared=useRef<string|null>(null),targetRef=useRef<string|null>(null);
  const lastInteraction=useRef(Date.now()),lastCheck=useRef(0);
  useEffect(()=>{dirty.current=false;setChanged(false);lastInteraction.current=Date.now();},[pathname]);
  useEffect(()=>{
    const mark=(e:Event)=>{
      const t=e.target;
      if(!(t instanceof Element)||!t.closest("#main-content"))return;
      if(e.type==="click"&&(!t.closest("button")||t.closest("[data-cv-auto-safe=true]")))return;
      dirty.current=true;setChanged(true);
    };
    const protect=()=>{dirty.current=true;setChanged(true);};
    const activity=()=>{lastInteraction.current=Date.now();};
    for(const type of ["input","change","click"])document.addEventListener(type,mark,true);
    for(const type of ["pointerdown","keydown","input","scroll"])document.addEventListener(type,activity,{passive:true,capture:true});
    document.addEventListener("cv-update-protect-change",protect);
    return()=>{for(const type of ["input","change","click"])document.removeEventListener(type,mark,true);for(const type of ["pointerdown","keydown","input","scroll"])document.removeEventListener(type,activity,true);document.removeEventListener("cv-update-protect-change",protect);};
  },[]);
  const safe=useCallback(()=>automaticReloadAllowed({visible:!document.hidden,online:navigator.onLine,dirty:dirty.current,editing:!!document.activeElement?.matches("input,select,textarea,[contenteditable=true],svg.cv-chart-touch"),modal:!!document.querySelector("dialog[open],.cv-navigation[data-menu-open=true],.cv-guide details[open]"),audio:!!document.querySelector('.cv-preferences button[aria-label="Pause terminal soundtrack"][aria-pressed=true]'),inspecting:!!document.querySelector('.plot[data-chart-inspecting=true]'),idleMs:Date.now()-lastInteraction.current}),[]);
  const sync=useCallback(async()=>{
    if(!registration)return null;const ticket=++epoch.current,controller=navigator.serviceWorker.controller,candidate=registration.waiting;
    const [a,w]=await Promise.all([version(controller??registration.active),version(candidate)]);
    const published=(a&&a!==PWA_BUILD)||(w&&w!==PWA_BUILD)?await publishedVersion():null;
    if(ticket!==epoch.current)return null;
    const target=verifiedUpdateTarget(PWA_BUILD,published,a,w);
    targetRef.current=target;setActive(a);setWaiting(w);setAvailable(!!candidate&&w!==null&&w===target);
    if(target&&candidate&&w===target){
      setReloadReady(prepared.current===target);
      if(prepared.current===target)setStatus("The verified online app is ready. Select Reload or leave this tab idle.");
      else setStatus("A verified update is available. CryptoVerse refreshes automatically when your current work and audio are idle.");
    }else if(target&&a===target){
      setReloadReady(true);setStatus("The verified newer build is active. This tab refreshes when safe.");
    }else{
      setReloadReady(false);
      if(candidate&&w===PWA_BUILD)setStatus("This tab already has the latest downloaded app build. "+closeAdvice);
      else if(candidate)setStatus("A downloaded update is not yet verified as the published build. Your page stays unchanged.");
      else if(registration.installing)setStatus("A new update is downloading. Keep this page online.");
      else if(published===PWA_BUILD)setStatus("This page is on the latest published build. "+closeAdvice);
    }
    return target;
  },[registration]);
  useEffect(()=>{if(!registration)return;let observed:ServiceWorker|null=null;const state=()=>{void sync();};const watch=()=>{observed?.removeEventListener("statechange",state);observed=registration.installing;observed?.addEventListener("statechange",state);state();};registration.addEventListener("updatefound",watch);navigator.serviceWorker.addEventListener("controllerchange",state);watch();return()=>{observed?.removeEventListener("statechange",state);registration.removeEventListener("updatefound",watch);navigator.serviceWorker.removeEventListener("controllerchange",state);epoch.current++;};},[registration,sync]);
  async function check(){
    if(busy.current||autoBusy.current){setStatus("An update check is already running.");return;}
    if(!registration){setStatus("Browser update service is not ready. Try again shortly.");return;}
    if(offline||!navigator.onLine){setStatus("You’re offline. Nothing has been changed.");return;}
    busy.current=true;setChecking(true);setStatus("Checking for updates…");
    try{lastCheck.current=Date.now();await updateBounded(registration);await waitInstalling(registration);const target=await sync();if(!target&&!registration.waiting&&!registration.installing){const a=await version(navigator.serviceWorker.controller??registration.active);if(a===PWA_BUILD)setStatus("You’re on the latest checked build.");else if(!a)setStatus("An older offline worker may still be active. "+closeAdvice);}}
    catch{setStatus("Could not check for updates. Your current page is unchanged.");}
    finally{busy.current=false;setChecking(false);}
  }
  useEffect(()=>{
    if(!registration)return;
    let timer=0,disposed=false;
    const schedule=(delay=1000)=>{clearTimeout(timer);if(!disposed&&!document.hidden&&navigator.onLine)timer=window.setTimeout(()=>void tick(),delay);};
    async function tick(){
      if(disposed||document.hidden||offline||!navigator.onLine)return;
      if(busy.current||autoBusy.current){schedule(3000);return;}
      autoBusy.current=true;
      try{
        if(Date.now()-lastCheck.current>=AUTO_CHECK_MS){lastCheck.current=Date.now();await updateBounded(registration!);await waitInstalling(registration!);await sync();}
        const known=targetRef.current;if(!known||disposed||!safe())return;
        const [a,w,published]=await Promise.all([version(navigator.serviceWorker.controller??registration!.active),version(registration!.waiting),publishedVersion()]);
        const target=verifiedUpdateTarget(PWA_BUILD,published,a,w);
        if(target!==known||disposed||!safe())return;
        let record;
        try{record=autoAttemptRecord(JSON.parse(sessionStorage.getItem(AUTO_KEY)||"null"),PWA_BUILD,target!);if(!record){setStatus("Automatic refresh was already attempted or its tab guard is unavailable. Manual update remains available.");return;}sessionStorage.setItem(AUTO_KEY,JSON.stringify(record));}
        catch{setStatus("Automatic refresh is paused because this tab cannot store its safety guard. Manual update remains available.");return;}
        // No asynchronous gap between final idle check, guard mark, and reload.
        setStatus("Refreshing this idle tab to the verified published build…");
        window.location.reload();
      }catch{if(!disposed)setStatus("Automatic update could not be verified. Current work remains unchanged.");}
      finally{autoBusy.current=false;schedule(AUTO_IDLE_MS);}
    }
    const wake=()=>{if(Date.now()-lastCheck.current>=10000)lastCheck.current=0;lastInteraction.current=Date.now();schedule();};
    document.addEventListener("visibilitychange",wake);window.addEventListener("focus",wake);window.addEventListener("online",wake);
    schedule(AUTO_IDLE_MS);
    return()=>{disposed=true;clearTimeout(timer);document.removeEventListener("visibilitychange",wake);window.removeEventListener("focus",wake);window.removeEventListener("online",wake);};
  },[registration,offline,sync,safe,pathname]);
  function showInstall(){
    if(!registration?.waiting||!waiting||waiting!==targetRef.current||waiting===PWA_BUILD)return;
    if(dirty.current){setStatus("This tab contains changed inputs or tool selections. Finish or copy your current work before reloading, or open another tab for the new app.");return;}
    dialog.current?.showModal();
  }
  function install(){
    if(!registration?.waiting||!waiting||waiting!==targetRef.current||waiting===PWA_BUILD||dirty.current)return;
    prepared.current=waiting;setReloadReady(true);
    setStatus("The new online app is ready for this tab. Select Reload. Other windows stay open and the offline worker may still wait safely.");
    dialog.current?.close();trigger.current?.focus({preventScroll:true});
  }
  async function reload(){
    if(dirty.current){setStatus("Changed inputs or selections are still open. Reloading would discard them. Finish or copy your work first.");return;}
    if(offline||!navigator.onLine||!reloadReady||busy.current||autoBusy.current||!registration)return;
    busy.current=true;
    try{const [a,w,published]=await Promise.all([version(navigator.serviceWorker.controller??registration.active),version(registration.waiting),publishedVersion()]);if(!verifiedUpdateTarget(PWA_BUILD,published,a,w)||dirty.current){setStatus("The published build or current work changed. Check updates again.");return;}window.location.reload();}
    finally{busy.current=false;}
  }
  return <details className="cv-update"><summary>App updates</summary><section aria-label="CryptoVerse updates">
    <div className="cv-update-build"><span>App build <code data-app-build={PWA_BUILD}>{PWA_BUILD.slice(0,8)}</code></span><span>Offline worker <code data-worker-build={active??""}>{active?.slice(0,8)??"Not reported"}</code></span>{waiting&&<span>Pending <code>{waiting.slice(0,8)}</code></span>}</div>
    <p role="status">{offline?"You’re offline. Nothing has been cleared.":status}</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button" disabled={checking||offline} onClick={check}>Check for updates</button>{available&&waiting&&waiting!==PWA_BUILD&&<button ref={trigger} type="button" className="cv-pwa-button" disabled={checking||offline} onClick={showInstall}>Install update</button>}{reloadReady&&<button type="button" className="cv-pwa-button" disabled={offline||changed} onClick={()=>void reload()}>Reload</button>}</div>
    {changed&&<p>Current inputs stay open. Automatic refresh waits until you leave this work.</p>}
    <dialog ref={dialog} className="cv-update-confirm" aria-label="Install CryptoVerse update"><h2>Install CryptoVerse update?</h2><p>The new online app is available. Continue, then reload this tab only. Other windows and their calculations stay open. The offline notice worker can remain waiting; no account data or browser preferences will be cleared.</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button" onClick={install}>Continue</button><button type="button" className="cv-pwa-button" onClick={()=>dialog.current?.close()}>Not now</button></div></dialog>
  </section></details>;
}
