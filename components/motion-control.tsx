"use client";
import {useEffect,useState} from "react";
type Motion="gentle"|"full";
const KEY="cryptoverse-motion";
function selected():Motion{
 try{if(localStorage.getItem(KEY)==="full")return "full";}catch{}
 return matchMedia("(prefers-reduced-motion: reduce)").matches?"gentle":"full";
}
function apply(mode:Motion){
 document.documentElement.dataset.cvMotion=mode;
 document.dispatchEvent(new Event("cv-motion-change"));
}
export function MotionControl(){
 const [mode,setMode]=useState<Motion>("full"),[explicit,setExplicit]=useState(false);
 useEffect(()=>{
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>{const next=selected();apply(next);setMode(next);try{setExplicit(localStorage.getItem(KEY)==="full");}catch{}};
  const storage=(e:StorageEvent)=>{if(e.key===KEY||e.key===null)sync()};
  sync();media.addEventListener("change",sync);window.addEventListener("storage",storage);
  return()=>{media.removeEventListener("change",sync);window.removeEventListener("storage",storage)};
 },[]);
 function restart(){
  try{localStorage.setItem(KEY,"full");setExplicit(true);}catch{}
  apply("full");setMode("full");document.dispatchEvent(new Event("cv-motion-restart"));
  for(const anim of document.getAnimations()){
   if(!(anim instanceof CSSAnimation))continue;
   const effect=anim.effect as KeyframeEffect|null;const target=effect?.target;
   if(target instanceof Element&&(target===document.body||target.closest(".hero-art,.brand-mark,.cv-footer-circuit,.tape"))){
    try{anim.cancel();anim.play();}catch{}
   }
  }
 }
 function reset(){
  try{localStorage.removeItem(KEY);}catch{}
  const next=selected();apply(next);setMode(next);setExplicit(false);
 }
 return <div className="cv-motion-controls">
   <button type="button" data-cv-motion-restart aria-label="Restart full decorative motion" onClick={restart} title="Restart continuous decorative art; does not change chart data">Motion · {mode==="full"?"Full":"Gentle"}</button>
   {explicit&&<button type="button" onClick={reset} aria-label="Follow device motion preference">Use device setting</button>}
 </div>;
}
