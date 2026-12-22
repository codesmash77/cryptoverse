"use client";
import {useEffect,useState} from "react";
// Store only an expressly chosen UI setting for this tab; never market data.
export function useTabChoice(key:string):[boolean,(value:boolean)=>void]{
 const [entry,setEntry]=useState({key,value:false});
 useEffect(()=>{let value=false;try{value=sessionStorage.getItem(key)==="1";}catch{}setEntry({key,value});},[key]);
 function choose(value:boolean){try{sessionStorage.setItem(key,value?"1":"0");}catch{document.dispatchEvent(new Event("cv-update-protect-change"));}setEntry({key,value});}
 return [entry.key===key?entry.value:false,choose];
}
