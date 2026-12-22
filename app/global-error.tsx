"use client";
import './style.css';
export default function GlobalError({reset}:{error:Error & {digest?:string};reset:()=>void}) {return <html lang="en"><body><main className="shell"><section className="panel form-panel"><h1>CryptoVerse could not open this page.</h1><p>Try again. Public market tools remain available from the dashboard.</p><button type="button" className="button primary" onClick={reset}>Retry</button><a className="button secondary" href="/">Dashboard</a></section></main></body></html>;}
