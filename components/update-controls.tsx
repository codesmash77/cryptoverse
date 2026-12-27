"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PWA_BUILD } from "../lib/pwa-release";
import { updatePresentation } from "../lib/update-presentation";
import { createReleaseDetector } from "../lib/fast-release";
import {AUTO_IDLE_MS,automaticReloadAllowed,autoAttemptRecord,publishedWorkerVersion,publishedPageVersion,publicUpdatePath,verifiedUpdateTarget} from "../lib/auto-update";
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
async function publishedRouteVersion(pathname:string){
 const safePath=publicUpdatePath(pathname);if(!safePath)return null;
 const abort=new AbortController(),timer=window.setTimeout(()=>abort.abort(),6500);
 try{
  const r=await fetch(safePath,{headers:{Accept:"text/html"},cache:"no-store",credentials:"omit",redirect:"error",signal:abort.signal});
  if(!r.ok||!/^text\/html(?:;|$)/i.test(r.headers.get("Content-Type")??"")||!r.body)return null;
  const reader=r.body.getReader(),decoder=new TextDecoder();let n=0,text="";
  try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>1048576){await reader.cancel();return null;}text+=decoder.decode(x.value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}
  return publishedPageVersion(text);
 }catch{return null;}finally{clearTimeout(timer);}
}
function controlValue(node:Element){
 if(node instanceof HTMLInputElement){if(["password","file","hidden"].includes(node.type))return null;return node.type==="checkbox"||node.type==="radio"?String(node.checked):node.value;}
 if(node instanceof HTMLTextAreaElement)return node.value;
 if(node instanceof HTMLSelectElement)return JSON.stringify(Array.from(node.selectedOptions,o=>o.value));
 return null;
}
function waitInstalling(reg:ServiceWorkerRegistration):Promise<void>{const w=reg.installing;if(!w)return Promise.resolve();return new Promise(resolve=>{const finish=()=>{clearTimeout(timer);w.removeEventListener("statechange",sync);resolve();};const sync=()=>{if(["installed","activated","redundant"].includes(w.state))finish();};const timer=window.setTimeout(finish,5000);w.addEventListener("statechange",sync);sync();});}
const updateBounded=(r:ServiceWorkerRegistration)=>Promise.race([r.update().catch(()=>{}),new Promise<void>(resolve=>window.setTimeout(resolve,6500))]);
const closeAdvice="The offline notice worker activates naturally when older CryptoVerse windows close. No browser data needs clearing.";
export function UpdateControls({registration,offline}:{registration:ServiceWorkerRegistration|null;offline:boolean}) {
  const pathname=usePathname();
  const [waiting,setWaiting]=useState<string|null>(null),[active,setActive]=useState<string|null>(null),[status,setStatus]=useState("CryptoVerse checks for updates while this tab is idle.");
  const [checking,setChecking]=useState(false),[available,setAvailable]=useState(false),[reloadReady,setReloadReady]=useState(false),[changed,setChanged]=useState(false);
  const dirty=useRef(false),sticky=useRef(false),baselines=useRef(new Map<Element,string>()),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),busy=useRef(false),autoBusy=useRef(false),epoch=useRef(0),prepared=useRef<string|null>(null),targetRef=useRef<string|null>(null);
  const lastInteraction=useRef(Date.now()),lastCheck=useRef(0);
  useEffect(()=>{dirty.current=false;sticky.current=false;baselines.current.clear();setChanged(false);lastInteraction.current=Date.now();},[pathname]);
  useEffect(()=>{
    const refreshDirty=()=>{
      dirty.current=sticky.current||[...baselines.current].some(([n,v])=>n.isConnected&&controlValue(n)!==v);
      setChanged(dirty.current);
    };
    const remember=(e:Event)=>{
      const t=e.target;if(!(t instanceof Element)||!t.closest("#main-content"))return;
      const v=controlValue(t);if(v!==null&&!baselines.current.has(t))baselines.current.set(t,v);
    };
    const mark=(e:Event)=>{
      const t=e.target;if(!(t instanceof Element)||!t.closest("#main-content"))return;
      if(e.type==="click"){if(!t.closest("button")||t.closest("[data-cv-auto-safe=true]"))return;sticky.current=true;}
      else if(!baselines.current.has(t))sticky.current=true;
      refreshDirty();
    };
    const protect=()=>{sticky.current=true;refreshDirty();};
    const activity=()=>{lastInteraction.current=Date.now();};
    for(const type of ["focusin","pointerdown","keydown","beforeinput"])document.addEventListener(type,remember,true);
    for(const type of ["input","change","click"])document.addEventListener(type,mark,true);
    for(const type of ["pointerdown","keydown","input","scroll"])document.addEventListener(type,activity,{passive:true,capture:true});
    document.addEventListener("cv-update-protect-change",protect);
    return()=>{for(const type of ["focusin","pointerdown","keydown","beforeinput"])document.removeEventListener(type,remember,true);for(const type of ["input","change","click"])document.removeEventListener(type,mark,true);for(const type of ["pointerdown","keydown","input","scroll"])document.removeEventListener(type,activity,true);document.removeEventListener("cv-update-protect-change",protect);};
  },[]);
  const safe=useCallback((manual=false)=>automaticReloadAllowed({visible:!document.hidden&&(manual||document.hasFocus()),online:navigator.onLine,dirty:dirty.current||sticky.current||[...baselines.current].some(([n,v])=>n.isConnected&&controlValue(n)!==v),editing:!!document.activeElement?.matches("input,select,textarea,[contenteditable=true],svg.cv-chart-touch"),modal:!!document.querySelector("dialog[open],.cv-navigation[data-menu-open=true],.cv-guide details[open]"),audio:!!document.querySelector('.cv-preferences button[aria-label="Pause terminal soundtrack"][aria-pressed=true]'),inspecting:!!document.querySelector('.plot[data-chart-inspecting=true]'),idleMs:manual?AUTO_IDLE_MS:Date.now()-lastInteraction.current}),[]);
  const sync=useCallback(async()=>{
    if(!registration||document.hidden||!navigator.onLine)return null;const ticket=++epoch.current,controller=navigator.serviceWorker.controller,candidate=registration.waiting;
    const [a,w]=await Promise.all([version(controller??registration.active),version(candidate)]);
    if(document.hidden||!navigator.onLine)return null;
    const published=(a&&a!==PWA_BUILD)||(w&&w!==PWA_BUILD)?await publishedVersion():null;
    if(ticket!==epoch.current)return null;
    const target=verifiedUpdateTarget(PWA_BUILD,published,a,w);
    targetRef.current=target;setActive(a);setWaiting(w);setAvailable(!!candidate&&w!==null&&w===target);
    if(target&&candidate&&w===target){
      setReloadReady(prepared.current===target);
      if(prepared.current===target)setStatus("The newer worker is verified. Reload will check the published page build before refreshing.");
      else setStatus("New worker verified. CryptoVerse checks the matching public page and refreshes when your work and audio are idle.");
    }else if(target&&a===target){
      setReloadReady(true);setStatus("A newer worker is active. The matching published page will be verified before safe refresh.");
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
    let timer=0,due=Infinity,disposed=false;
    const detector=createReleaseDetector("/release.json",1);
    let attemptedHint:string|null=null;
    const schedule=(delay=1000)=>{if(disposed||document.hidden||!navigator.onLine){clearTimeout(timer);timer=0;due=Infinity;return;}const next=Date.now()+delay;if(timer&&due<=next)return;clearTimeout(timer);due=next;timer=window.setTimeout(()=>{timer=0;due=Infinity;void tick()},delay);};
    async function tick(){
      if(disposed||document.hidden||offline||!navigator.onLine)return;
      if(busy.current||autoBusy.current){schedule(3000);return;}
      autoBusy.current=true;
      try{
        if(detector.due()){
          const descriptor=await detector.check(document.hasFocus());
          if(disposed||document.hidden||!navigator.onLine)return;
          const hint=descriptor?.build;
          // An unchanged hint is cheap: never re-download the worker for the
          // same page build, and retry an unverified changed target only after
          // bounded cooldown. Missing/invalid hint retains slow legacy discovery.
          const changed=hint&&hint!==PWA_BUILD;
          const attempt=changed&&targetRef.current!==hint&&(attemptedHint!==hint||Date.now()-lastCheck.current>=15000);
          const fallback=!descriptor&&Date.now()-lastCheck.current>=30000;
          if(attempt||fallback){
            attemptedHint=hint??null;lastCheck.current=Date.now();
            await updateBounded(registration!);if(disposed||document.hidden||!navigator.onLine)return;await waitInstalling(registration!);if(disposed||document.hidden||!navigator.onLine)return;await sync();
          }
        }
        if(disposed||document.hidden||!navigator.onLine)return;
        const known=targetRef.current;if(!known||disposed||!safe())return;
        // Do not repeatedly download an entire public route during cooldown or
        // after the bounded retry budget is exhausted. A periodic worker check
        // still discovers genuinely new releases. Recheck and store only at reload.
        try{if(!autoAttemptRecord(JSON.parse(sessionStorage.getItem(AUTO_KEY)||"null"),PWA_BUILD,known)){setStatus("Automatic update retry is cooling down or the bounded retry limit was reached. Manual update remains available.");return;}}
        catch{setStatus("Automatic refresh is paused because this tab cannot store its safety guard. Manual update remains available.");return;}
        const [a,w,published]=await Promise.all([version(navigator.serviceWorker.controller??registration!.active),version(registration!.waiting),publishedVersion()]);
        const target=verifiedUpdateTarget(PWA_BUILD,published,a,w);
        if(target!==known||disposed||!safe())return;
        // Network-only worker never activates by force. Automatic page refresh
        // is allowed solely for an exact compatible, currently owned public tab.
        const current=navigator.serviceWorker.controller,successor=registration!.waiting??registration!.active;
        if(!current||!successor)return;
        const compatible=await message(successor,{type:"CV_UPDATE_COMPAT"},2000),owner=await message(current,{type:"CV_UPDATE_WINDOWS"},2000);
        if(compatible?.version!==target||compatible.previous!==PWA_BUILD||compatible.schema!==1||owner?.version!==PWA_BUILD||owner.schema!==1||owner.own!==true||!safe()){setStatus("Verified update available. Finish work and close other CryptoVerse windows or reopen safely.");return;}
        if(!publicUpdatePath(pathname)){setStatus("Finish this account or private view, then open a public market workspace to apply the verified update.");return;}
        if(await publishedRouteVersion(pathname)!==target){setStatus("New worker verified; this page is still publishing. CryptoVerse will retry automatically.");return;}
        const final=await message(current,{type:"CV_UPDATE_WINDOWS"},2000);
        if(final?.own!==true||final.version!==PWA_BUILD||final.schema!==1||navigator.serviceWorker.controller!==current||(registration!.waiting??registration!.active)!==successor||disposed||!safe()||location.pathname.replace(/\/$/,"")!==pathname.replace(/\/$/,""))return;
        let record;
        try{record=autoAttemptRecord(JSON.parse(sessionStorage.getItem(AUTO_KEY)||"null"),PWA_BUILD,target!);if(!record){setStatus("Automatic update retry is cooling down or the bounded retry limit was reached. Manual update remains available.");return;}sessionStorage.setItem(AUTO_KEY,JSON.stringify(record));}
        catch{setStatus("Automatic refresh is paused because this tab cannot store its safety guard. Manual update remains available.");return;}
        // No asynchronous gap between final idle check, guard mark, and reload.
        setStatus("Refreshing the verified public page. The offline notice worker still activates naturally.");
        window.location.reload();
      }catch{if(!disposed)setStatus("Automatic update could not be verified. Current work remains unchanged.");}
      finally{autoBusy.current=false;schedule(detector.delay(2500));}
    }
    const wake=()=>{lastInteraction.current=Date.now();if(document.hidden||!navigator.onLine)detector.suspend();else detector.wake();schedule(0);};
    document.addEventListener("visibilitychange",wake);window.addEventListener("focus",wake);window.addEventListener("online",wake);window.addEventListener("offline",wake);window.addEventListener("pageshow",wake);
    schedule(0);
    return()=>{disposed=true;detector.suspend();clearTimeout(timer);document.removeEventListener("visibilitychange",wake);window.removeEventListener("focus",wake);window.removeEventListener("online",wake);window.removeEventListener("offline",wake);window.removeEventListener("pageshow",wake);};
  },[registration,offline,sync,safe,pathname]);
  function showInstall(){
    if(!registration?.waiting||!waiting||waiting!==targetRef.current||waiting===PWA_BUILD)return;
    if(dirty.current){setStatus("This tab contains changed inputs or tool selections. Finish or copy your current work before reloading, or open another tab for the new app.");return;}
    dialog.current?.showModal();
  }
  function install(){
    if(!registration?.waiting||!waiting||waiting!==targetRef.current||waiting===PWA_BUILD||dirty.current)return;
    prepared.current=waiting;setReloadReady(true);
    setStatus("The new worker is ready for this tab. Select Reload to verify the matching page. Other windows stay open.");
    dialog.current?.close();trigger.current?.focus({preventScroll:true});
  }
  async function reload(){
    if(dirty.current){setStatus("Changed inputs or selections are still open. Reloading would discard them. Finish or copy your work first.");return;}
    if(offline||!navigator.onLine||!reloadReady||busy.current||autoBusy.current||!registration)return;
    busy.current=true;
    try{const [a,w,published]=await Promise.all([version(navigator.serviceWorker.controller??registration.active),version(registration.waiting),publishedVersion()]),target=verifiedUpdateTarget(PWA_BUILD,published,a,w);
      if(!target||!safe(true)||await publishedRouteVersion(pathname)!==target||!safe(true)||location.pathname.replace(/\/$/,"")!==pathname.replace(/\/$/,"")){setStatus("The published page or current work is not ready for safe refresh. Check again.");return;}window.location.reload();}
    finally{busy.current=false;}
  }
  const indicator=updatePresentation({offline,checking,available,reloadReady,changed,status});
  return <details className="cv-update" onKeyDown={event=>{if(event.key!=="Escape"||dialog.current?.open||!event.currentTarget.open)return;event.preventDefault();event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector("summary")?.focus({preventScroll:true});}}><summary aria-label={"App updates: "+indicator.label} title={offline?"Offline. Nothing has been cleared.":status}><span>App updates</span><span className="cv-update-indicator" data-tone={indicator.tone} aria-live="polite">{indicator.label}</span></summary><section aria-label="CryptoVerse updates">
    <div className="cv-update-build"><span>App build <code data-app-build={PWA_BUILD}>{PWA_BUILD.slice(0,8)}</code></span><span>Offline worker <code data-worker-build={active??""}>{active?.slice(0,8)??"Not reported"}</code></span>{waiting&&<span>Pending <code>{waiting.slice(0,8)}</code></span>}</div>
    <p role="status">{offline?"You’re offline. Nothing has been cleared.":status}</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button" disabled={checking||offline} onClick={check}>Check for updates</button>{available&&waiting&&waiting!==PWA_BUILD&&<button ref={trigger} type="button" className="cv-pwa-button" disabled={checking||offline} onClick={showInstall}>Install update</button>}{reloadReady&&<button type="button" className="cv-pwa-button" disabled={offline||changed} onClick={()=>void reload()}>Reload</button>}</div>
    {changed&&<div><p>Current inputs stay open. Automatic refresh waits until you leave this work, restore its original values, or explicitly finish.</p><button type="button" className="cv-pwa-button" onClick={()=>{if(!window.confirm("Finished with the current inputs and selections? A later verified refresh will discard them. Copy anything you want to keep first."))return;baselines.current.clear();sticky.current=false;dirty.current=false;setChanged(false);lastInteraction.current=Date.now();setStatus("Current work marked finished. Automatic refresh will resume when idle.");}}>Finish current work</button></div>}
    <dialog ref={dialog} className="cv-update-confirm" aria-label="Install CryptoVerse update"><h2>Install CryptoVerse update?</h2><p>The new online app is available. Continue, then reload this tab only. Other windows and their calculations stay open. The offline notice worker can remain waiting; no account data or browser preferences will be cleared.</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button" onClick={install}>Continue</button><button type="button" className="cv-pwa-button" onClick={()=>dialog.current?.close()}>Not now</button></div></dialog>
  </section></details>;
}
