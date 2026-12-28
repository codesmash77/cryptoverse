"use client";
import './style.css';
import {RecoveryPanel} from "../components/recovery-panel";
export default function GlobalError({reset}:{error:Error & {digest?:string};reset:()=>void}) {return <html lang="en"><body><main className="shell"><RecoveryPanel kind="error" retry={reset}/></main></body></html>;}
