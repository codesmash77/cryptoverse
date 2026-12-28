"use client";
import {RecoveryPanel} from "../components/recovery-panel";
export default function ErrorBoundary({reset}:{error:Error & {digest?:string};reset:()=>void}){return <RecoveryPanel kind="error" retry={reset}/>;}
