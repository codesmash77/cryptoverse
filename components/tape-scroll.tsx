'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {tapeWheelTarget} from '../lib/tape-wheel.mjs';

export function TapeScroll({children}: {children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const tape=ref.current;if(!tape)return;
    const wheel=(event:WheelEvent)=>{
      if(event.defaultPrevented||!event.cancelable)return;
      let nested=false;
      for(const node of event.composedPath()){
        if(node===tape)break;
        if(!(node instanceof HTMLElement))continue;
        if(node.matches('input,textarea,select,button,[contenteditable="true"],[role="slider"],[role="combobox"]')){nested=true;break;}
        const s=getComputedStyle(node);
        if((/(auto|scroll)/.test(s.overflowX)&&node.scrollWidth>node.clientWidth+1)||(/(auto|scroll)/.test(s.overflowY)&&node.scrollHeight>node.clientHeight+1)){nested=true;break;}
      }
      const target=tapeWheelTarget({left:tape.scrollLeft,max:tape.scrollWidth-tape.clientWidth,width:tape.clientWidth,
        deltaX:event.deltaX,deltaY:event.deltaY,deltaMode:event.deltaMode,
        modified:event.ctrlKey||event.metaKey||event.shiftKey||event.altKey,nested});
      if(target===null)return;
      event.preventDefault();tape.scrollLeft=target;
    };
    tape.addEventListener('wheel',wheel,{passive:false});
    return()=>tape.removeEventListener('wheel',wheel);
  },[]);
  return <div ref={ref} className="market-tape-scroll" role="region" aria-label="Market tape, scroll horizontally for more quotes" tabIndex={0}>{children}</div>;
}
