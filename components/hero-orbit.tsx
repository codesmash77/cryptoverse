"use client";
import { useEffect, useRef } from "react";
import styles from "./market-polish.module.css";

// A deterministic, original orbital sculpture. Ellipsoid sample points are
// geometry, not market data. Generate once in document coordinates, cap nodes.
const field=Array.from({length:216},(_,i)=>{
  const u=(i+.5)/216,phi=Math.acos(1-2*u),theta=i*2.399963229728653;
  const x=Math.sin(phi)*Math.cos(theta),y=Math.cos(phi),z=Math.sin(phi)*Math.sin(theta);
  const a=.30,yy=y*Math.cos(a)-z*Math.sin(a),zz=y*Math.sin(a)+z*Math.cos(a);
  const scale=1/(1-.16*zz);
  return {x:264+x*137*scale,y:143+yy*112*scale,r:zz>.4?1.9:zz>0?1.35:.8,front:zz>0};
});
// Decorative network sculpture: CSS and SVG animation starts with the HTML,
// independent of hydration, market data, network speed and audio settings.
export function HeroOrbit(){
  const container=useRef<HTMLDivElement>(null), svg=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    const visual=svg.current, target=container.current;
    if(!visual||!target)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView=true;
    const sync=()=>{
      const run=inView&&!document.hidden;
      const gentle=document.documentElement.dataset.cvMotion==="gentle";
      target.dataset.orbitActive=String(run);
      // SMIL translates relay nodes. Gentle mode uses separately drawn fixed
      // points pulsing in opacity; offscreen/hidden pauses both animation kinds.
      if(run&&!gentle)visual.unpauseAnimations?.();else visual.pauseAnimations?.();
      if(target.dataset.artReady==='true')visual.pauseAnimations?.();
    };
    const observer=typeof IntersectionObserver==="function"
      ?new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:0})
      :undefined;
    observer?.observe(target);
    const restart=()=>{visual.setCurrentTime?.(0);sync();};
    reduced.addEventListener("change",sync);
    document.addEventListener("cv-motion-change",sync);
    document.addEventListener("cv-motion-restart",restart);
    document.addEventListener("visibilitychange",sync);
    // An image can complete before React hydration attaches its load handler.
    // Reconcile the native image state rather than leaving the SVG fallback indefinitely.
    const img=target.querySelector("img");
    if(img?.complete&&img.naturalWidth>0){target.dataset.artReady="true";target.dataset.artFailed="false";}
    else if(img?.complete){target.dataset.artReady="false";target.dataset.artFailed="true";}
    sync();
    return ()=>{observer?.disconnect();reduced.removeEventListener("change",sync);document.removeEventListener("cv-motion-change",sync);document.removeEventListener("cv-motion-restart",restart);document.removeEventListener("visibilitychange",sync);};
  },[]);
  return <div className="hero-art" ref={container} data-orbit="network" aria-hidden="true">
    <div className="observatory-stage">
      <svg ref={svg} viewBox="0 0 500 290" fill="none" className="observatory-schematic">
      <defs>
        <radialGradient id="bloom"><stop className={styles.bloom} stopOpacity=".34"/><stop offset="1" className={styles.bloom} stopOpacity="0"/></radialGradient>
        <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" className={styles.grid}/></pattern>
        <clipPath id="sphere-bound"><circle cx="264" cy="143" r="91"/></clipPath>
      </defs>
      <rect width="500" height="290" fill="url(#grid)" className={styles.fieldGrid}/>
      <g className={styles.dotField} data-motion-part="field">
        {field.map((p,i)=><circle key={i} cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={p.r} className={p.front?styles.frontPoint:styles.backPoint}/>)}
      </g>
      <ellipse className={styles.halo} cx="264" cy="143" rx="210" ry="132" fill="url(#bloom)"/>
      <path d="M22 143h456M264 20v248" className={styles.axis} strokeDasharray="3 6"/>
      <g className={styles.outerDial} data-motion-part="dial">
        <circle cx="264" cy="143" r="123" className={styles.grid} strokeDasharray="2 9"/>
        <path d="M141 143a123 123 0 0 1 123-123M387 143a123 123 0 0 1-123 123" className={styles.dial} strokeWidth="1.5" strokeDasharray="40 6 12 8 25 12"/>
        <path d="M264 17v13m0 226v13M138 143h13m226 0h13" className={styles.dial}/>
      </g>
      <g className={styles.globe} data-motion-part="globe">
        <circle cx="264" cy="143" r="91" className={styles.dial} strokeWidth="1.4"/>
        <g className={styles.relayCore}>
          <path d="M264 69 329 106 329 178 264 217 199 178 199 106Z" className={styles.coreShell}/>
          <path d="M264 69 264 143 199 106Z" className={styles.coreLight}/>
          <path d="M329 106 264 143 264 69Z" className={styles.coreTop}/>
          <path d="M199 106 264 143 264 217 199 178Z" className={styles.coreFace}/>
          <path d="M329 106 264 143 264 217 329 178Z" className={styles.coreShade}/>
          <path d="M264 114 289 129 289 157 264 173 239 157 239 129Z" className={styles.coreMark}/>
          <path d="m264 132 12 12-12 12-12-12z" className={styles.coreGem}/>
        </g>
        <g clipPath="url(#sphere-bound)" className={styles.latitude}>
          <ellipse cx="264" cy="143" rx="91" ry="29"/>
          <ellipse cx="264" cy="143" rx="91" ry="64"/>
          <path d="M180 111h168M173 143h182M180 175h168"/>
        </g>
        <g className={styles.meridians} data-motion-part="meridians">
          <ellipse cx="264" cy="143" rx="87" ry="91"/>
          <ellipse cx="264" cy="143" rx="55" ry="91"/>
          <ellipse cx="264" cy="143" rx="17" ry="91"/>
        </g>
        <g className={styles.meridiansBack}>
          <ellipse cx="264" cy="143" rx="77" ry="91"/>
          <ellipse cx="264" cy="143" rx="35" ry="91"/>
        </g>
      </g>
      <g className={styles.relayRing}>
        <ellipse cx="264" cy="143" rx="165" ry="42" transform="rotate(-24 264 143)" className={styles.signal} strokeWidth="1.7"/>
        <ellipse cx="264" cy="143" rx="165" ry="42" transform="rotate(-24 264 143)" className={styles.orbitTrace} strokeWidth="2.3" strokeDasharray="10 30"/>
        <g transform="rotate(-24 264 143)" className={styles.satellites} data-motion-part="satellites">
          <circle r="6" className={styles.satellite}><animateMotion dur="5.4s" data-full-dur="5.4s" data-gentle-dur="10.8s" begin="0s" repeatCount="indefinite" path="M429 143a165 42 0 1 1 -330 0a165 42 0 1 1 330 0"/></circle>
          <circle r="4" className={styles.satellite}><animateMotion dur="5.4s" data-full-dur="5.4s" data-gentle-dur="10.8s" begin="-2.7s" repeatCount="indefinite" path="M429 143a165 42 0 1 1 -330 0a165 42 0 1 1 330 0"/></circle>
        </g>
        <g className={styles.gentleSatellites} data-motion-part="fixed-satellites" transform="rotate(-24 264 143)"><circle cx="429" cy="143" r="6" className={styles.satellite}/><circle cx="99" cy="143" r="4" className={styles.satellite}/></g>
        <ellipse cx="264" cy="143" rx="184" ry="58" transform="rotate(24 264 143)" className={styles.dial} strokeDasharray="7 10" strokeOpacity=".62"/>
        <g transform="rotate(24 264 143)" className={styles.satellites} data-motion-part="satellites">
          <rect x="-2.6" y="-2.6" width="5.2" height="5.2" className={styles.secondarySatellite}><animateMotion dur="7s" data-full-dur="7s" data-gentle-dur="14s" begin="-1.8s" repeatCount="indefinite" path="M80 143a184 58 0 1 0 368 0a184 58 0 1 0 -368 0"/></rect>
        </g>
      </g>
      <g className={styles.contact}>
        <circle cx="410" cy="76" r="6" className={styles.contactPulse} data-motion-part="contact"/>
        <circle cx="410" cy="76" r="3" className={styles.satellite}/>
        <circle cx="116" cy="204" r="3.5" className={styles.satellite}/><path d="M410 76h46V55M116 204H85v25" className={styles.signal}/>
      </g>
      <path d="M44 47v-13h13m387 0h13v13m-13 203h13v-13M57 250H44v-13" className={styles.dial}/>
      <text x="31" y="247" className={styles.label}>INDEX / 01</text><text x="384" y="43" className={styles.signalLabel} data-motion-part="label">ART / NODE</text>
    </svg>
      <picture className="observatory-material">
        <source media="(max-width: 620px)" srcSet="/art/crypto-480-25dd18a08def.webp"/>
        <img src="/art/crypto-960-2f5330f3c230.webp" alt="" width="960" height="640" decoding="async"
          onLoad={()=>{if(container.current){container.current.dataset.artReady="true";container.current.dataset.artFailed="false";}svg.current?.pauseAnimations?.();}}
          onError={()=>{if(container.current){container.current.dataset.artFailed="true";container.current.dataset.artReady="false";}document.dispatchEvent(new Event("cv-motion-change"));}}/>
      </picture>
      <div className="observatory-beam" aria-hidden="true"/>
    </div>
    <div className="art-meta"><span>FIG. 01 / OPTICAL RELAY</span><span>ORIGINAL ART / NO QUOTE DATA</span></div>
  </div>;
}
