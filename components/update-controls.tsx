"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PWA_BUILD } from "../lib/pwa-release";
const code = /^[a-f0-9]{16}$/;
function message(worker: ServiceWorker, data: object, ms=5000): Promise<Record<string,unknown>|null> {
  return new Promise(resolve=>{const channel=new MessageChannel();const finish=(v:Record<string,unknown>|null)=>{clearTimeout(timer);channel.port1.close();resolve(v);};const timer=window.setTimeout(()=>finish(null),ms);channel.port1.onmessage=e=>finish(e.data&&typeof e.data==="object"?e.data:null);try{worker.postMessage(data,[channel.port2]);}catch{finish(null);}});
}
async function version(worker: ServiceWorker|null): Promise<string|null> {if(!worker)return null;const v=(await message(worker,{type:"CV_UPDATE_VERSION"},1500))?.version;return typeof v==="string"&&code.test(v)?v:null;}
function waitInstalling(reg:ServiceWorkerRegistration):Promise<void>{const w=reg.installing;if(!w)return Promise.resolve();return new Promise(resolve=>{const finish=()=>{clearTimeout(timer);w.removeEventListener("statechange",sync);resolve();};const sync=()=>{if(["installed","activated","redundant"].includes(w.state))finish();};const timer=window.setTimeout(finish,5000);w.addEventListener("statechange",sync);sync();});}
const closeAdvice="The offline notice worker activates naturally later, when older CryptoVerse windows close. No browser data needs clearing.";
export function UpdateControls({registration,offline}:{registration:ServiceWorkerRegistration|null;offline:boolean}) {
  const [waiting,setWaiting]=useState<string|null>(null),[active,setActive]=useState<string|null>(null),[status,setStatus]=useState("Check the installed browser update.");
  const [checking,setChecking]=useState(false),[available,setAvailable]=useState(false),[reloadReady,setReloadReady]=useState(false),[changed,setChanged]=useState(false);
  const dirty=useRef(false),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),busy=useRef(false),epoch=useRef(0),prepared=useRef<string|null>(null);
  useEffect(()=>{
    // Protect any changed calculator or filter inputs; a conservative main
    // content button interaction is also treated as potentially unsaved work.
    const mark=(e:Event)=>{const t=e.target;if(t instanceof Element&&t.closest("#main-content")&&(e.type!=="click"||t.closest("button"))){dirty.current=true;setChanged(true);}};
    document.addEventListener("input",mark,true);document.addEventListener("change",mark,true);document.addEventListener("click",mark,true);
    return()=>{document.removeEventListener("input",mark,true);document.removeEventListener("change",mark,true);document.removeEventListener("click",mark,true);};
  },[]);
  const sync=useCallback(async()=>{
    if(!registration)return;const ticket=++epoch.current,controller=navigator.serviceWorker.controller,candidate=registration.waiting;
    const [a,w]=await Promise.all([version(controller??registration.active),version(candidate)]);if(ticket!==epoch.current)return;
    setActive(a);setWaiting(w);setAvailable(!!candidate);
    if(candidate){
      const newer=w!==null&&w!==PWA_BUILD;
      setReloadReady(newer&&prepared.current===w);
      if(w===PWA_BUILD)setStatus("This tab already has the latest downloaded app build. "+closeAdvice);
      else if(newer&&prepared.current===w)setStatus("The new online app is ready for this tab. Select Reload. Other windows will not be closed.");
      else if(newer)setStatus("New app build available. Install update prepares this tab to reload the online app; other windows stay open.");
      else setStatus("An update may be available. Check again to verify its build.");
    }
    else if(a&&controller?.state==="activated"&&a!==PWA_BUILD){setReloadReady(true);setStatus("A newer offline worker is active. Reload this tab when you are ready.");}
    else if(registration.installing)setStatus("A new update is downloading. Keep this page online.");
  },[registration]);
  useEffect(()=>{if(!registration)return;let observed:ServiceWorker|null=null;const state=()=>{void sync();};const watch=()=>{observed?.removeEventListener("statechange",state);observed=registration.installing;observed?.addEventListener("statechange",state);state();};registration.addEventListener("updatefound",watch);navigator.serviceWorker.addEventListener("controllerchange",state);watch();return()=>{observed?.removeEventListener("statechange",state);registration.removeEventListener("updatefound",watch);navigator.serviceWorker.removeEventListener("controllerchange",state);epoch.current++;};},[registration,sync]);
  async function check(){if(busy.current)return;if(!registration){setStatus("Browser update service is not ready. Try again shortly.");return;}if(offline||!navigator.onLine){setStatus("You’re offline. Nothing has been changed.");return;}busy.current=true;setChecking(true);setStatus("Checking for updates…");try{await registration.update();await waitInstalling(registration);await sync();if(!registration.waiting&&!registration.installing){const a=await version(navigator.serviceWorker.controller??registration.active);if(a===PWA_BUILD)setStatus("You’re on the latest checked build.");else if(!a)setStatus("An older offline worker may still be active. "+closeAdvice);}}catch{setStatus("Could not check for updates. Your current page is unchanged.");}finally{busy.current=false;setChecking(false);}}
  function showInstall(){
    if(!registration?.waiting||!waiting||waiting===PWA_BUILD)return;
    if(dirty.current){setStatus("This tab contains changed inputs or tool selections. Finish or copy your current work before reloading, or open another tab for the new app.");return;}
    dialog.current?.showModal();
  }
  function install(){
    if(!registration?.waiting||!waiting||waiting===PWA_BUILD||dirty.current)return;
    prepared.current=waiting;setReloadReady(true);
    setStatus("The new online app is ready for this tab. Select Reload. Other windows stay open and the offline worker may still wait safely.");
    dialog.current?.close();trigger.current?.focus({preventScroll:true});
  }
  function reload(){
    if(dirty.current){setStatus("Changed inputs or selections are still open. Reloading would discard them. Finish or copy your work first.");return;}
    if(!offline&&navigator.onLine&&reloadReady)window.location.reload();
  }
  return <details className="cv-update"><summary>App updates</summary><section aria-label="CryptoVerse updates">
    <div className="cv-update-build"><span>App build <code data-app-build={PWA_BUILD}>{PWA_BUILD.slice(0,8)}</code></span><span>Offline worker <code data-worker-build={active??""}>{active?.slice(0,8)??"Not reported"}</code></span>{waiting&&<span>Pending <code>{waiting.slice(0,8)}</code></span>}</div>
    <p role="status">{offline?"You’re offline. Nothing has been cleared.":status}</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button" disabled={checking||offline} onClick={check}>Check for updates</button>{available&&waiting&&waiting!==PWA_BUILD&&<button ref={trigger} type="button" className="cv-pwa-button" disabled={checking||offline} onClick={showInstall}>Install update</button>}{reloadReady&&<button type="button" className="cv-pwa-button" disabled={offline||changed} onClick={reload}>Reload</button>}</div>
    {changed&&<p>Finish your current inputs before closing or reloading this page.</p>}
    <dialog ref={dialog} className="cv-update-confirm" aria-label="Install CryptoVerse update"><h2>Install CryptoVerse update?</h2><p>The new online app is available. Continue, then reload this tab only. Other windows and their calculations stay open. The offline notice worker can remain waiting; no account data or browser preferences will be cleared.</p><div className="cv-update-actions"><button type="button" className="cv-pwa-button"  onClick={install}>Continue</button><button type="button" className="cv-pwa-button"  onClick={()=>dialog.current?.close()}>Not now</button></div></dialog>
  </section></details>;
}
