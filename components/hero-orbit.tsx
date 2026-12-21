"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./market-polish.module.css";

export function HeroOrbit(){
  const container=useRef<HTMLDivElement>(null), svg=useRef<SVGSVGElement>(null);
  const [active,setActive]=useState(false);
  useEffect(()=>{
    const visual=svg.current, target=container.current;
    if(!visual||!target)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView=false;
    const sync=()=>{
      const run=inView&&!document.hidden&&!reduced.matches;
      if(run)visual.unpauseAnimations?.();else visual.pauseAnimations?.();
      setActive(run);
    };
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:.15});
    observer.observe(target);
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    sync();
    return ()=>{observer.disconnect();reduced.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);};
  },[]);
  return <div className="hero-art" ref={container} data-orbit-active={active?"true":"false"} aria-hidden="true">
        <svg ref={svg} viewBox="0 0 500 290" fill="none">
          <defs><radialGradient id="bloom"><stop stopColor="#8470e7" stopOpacity=".4"/><stop offset="1" stopColor="#8470e7" stopOpacity="0"/></radialGradient><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="#7462ab" strokeOpacity=".23"/></pattern></defs>
          <rect width="500" height="290" fill="url(#grid)"/><ellipse cx="265" cy="137" rx="234" ry="135" fill="url(#bloom)"/>
          <path d="M22 141h460M264 20v248" stroke="#716397" strokeDasharray="3 5" strokeOpacity=".7"/>
          <g className={styles.globe} stroke="#a38cf5" strokeOpacity=".72"><circle cx="264" cy="143" r="102"/><ellipse cx="264" cy="143" rx="84" ry="102"/><ellipse cx="264" cy="143" rx="48" ry="102"/><ellipse cx="264" cy="143" rx="12" ry="102"/><ellipse cx="264" cy="143" rx="100" ry="35"/><ellipse cx="264" cy="143" rx="100" ry="69"/><path d="M170 106h188M161 143h205M169 181h190"/></g>
          <ellipse cx="264" cy="143" rx="165" ry="40" transform="rotate(-21 264 143)" stroke="#c4fb43" strokeWidth="1.3" strokeOpacity=".8"/>
          <g transform="rotate(-21 264 143)">
            <circle r="4" fill="#e4ff92" className={styles.pulse}><animateMotion dur="8s" begin="0s" repeatCount="indefinite" path="M429 143a165 40 0 1 1 -330 0a165 40 0 1 1 330 0"/></circle>
            <circle r="2.5" fill="#c4fb43" opacity=".85" className={styles.pulse}><animateMotion dur="8s" begin="-2.6s" repeatCount="indefinite" path="M429 143a165 40 0 1 1 -330 0a165 40 0 1 1 330 0"/></circle>
            <circle r="2" fill="#c4fb43" opacity=".7" className={styles.pulse}><animateMotion dur="8s" begin="-5.2s" repeatCount="indefinite" path="M429 143a165 40 0 1 1 -330 0a165 40 0 1 1 330 0"/></circle>
          </g>
          <ellipse cx="264" cy="143" rx="189" ry="63" transform="rotate(21 264 143)" stroke="#9b88ec" strokeDasharray="5 8" strokeOpacity=".55"/>
          <circle cx="388" cy="79" r="5" fill="#c4fb43"/><circle cx="169" cy="190" r="3.5" fill="#c4fb43"/><path d="M388 79h57v-24M169 190H85v25" stroke="#c4fb43" strokeOpacity=".75"/>
          <path d="M44 47v-13h13m387 0h13v13m-13 203h13v-13M57 250H44v-13" stroke="#a38cf5" strokeOpacity=".7"/>
          <text x="31" y="235" fill="#a89bbc">INDEX / 01</text><text x="384" y="43" fill="#c4fb43">DEMO NODE</text>
        </svg>
        <div className="art-meta"><span>FIG. 01 &nbsp;/&nbsp; THE NETWORK</span><span>SECTOR 01 · DIGITAL ASSETS</span></div>
      </div>;
}
