"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState,useRef} from "react";
import "../app/quick-nav.css";
import {quickParentPath} from "../lib/market-route";

export function QuickNav(){
  const path=usePathname(), [visiblePath,setVisiblePath]=useState<string|null>(null), [busy,setBusy]=useState(false);
  const chartPointer=useRef<number|null>(null);
  const back=quickParentPath(path);
  useEffect(()=>{
    let frame=0;
    const update=()=>{
      frame=0;
      const focus=document.activeElement;
      const editing=Boolean(focus?.matches("input,select,textarea,[contenteditable=true]"));
      const small=window.visualViewport;
      const keyboard=Boolean(small&&window.innerHeight-small.height>100);
      setVisiblePath(window.scrollY>Math.min(360,window.innerHeight*.55)?path:null);
      setBusy(editing||keyboard||chartPointer.current!==null);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
    const pointerDown=(event:PointerEvent)=>{
      if(event.target instanceof Element&&event.target.closest(".plot, .chart-panel .segments")){chartPointer.current=event.pointerId;schedule();}
    };
    const pointerUp=(event:PointerEvent)=>{if(chartPointer.current===event.pointerId){chartPointer.current=null;schedule();}};
    const clearPointer=()=>{chartPointer.current=null;schedule();};
    chartPointer.current=null;
    schedule();
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule,{passive:true});
    window.visualViewport?.addEventListener("resize",schedule,{passive:true});
    document.addEventListener("focusin",schedule);
    document.addEventListener("focusout",schedule);
    document.addEventListener("pointerdown",pointerDown,{passive:true});
    window.addEventListener("pointerup",pointerUp,{passive:true});
    window.addEventListener("pointercancel",pointerUp,{passive:true});
    window.addEventListener("blur",clearPointer);
    return()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      window.visualViewport?.removeEventListener("resize",schedule);
      document.removeEventListener("focusin",schedule);
      document.removeEventListener("focusout",schedule);
      document.removeEventListener("pointerdown",pointerDown);
      window.removeEventListener("pointerup",pointerUp);
      window.removeEventListener("pointercancel",pointerUp);
      window.removeEventListener("blur",clearPointer);
    };
  },[path]);
  const top=()=>{
    document.querySelector<HTMLElement>(".nav .brand")?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  return <nav className="cv-quick-nav" aria-label="Quick page navigation" hidden={visiblePath!==path||busy}>
    {back&&<Link href={back} prefetch={false} aria-label={back==="/cryptocurrencies"?"Back to asset registry":"Back to dashboard"} title={back==="/cryptocurrencies"?"Back to asset registry":"Back to dashboard"}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13 4 7 10l6 6M7 10h10"/></svg><span>Back</span></Link>}
    <button type="button" aria-label="Back to page top" title="Back to page top" onClick={top}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 12 6-6 6 6M10 6v10M4 3h12"/></svg><span>Top</span></button>
  </nav>;
}
