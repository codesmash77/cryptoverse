import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {automaticReloadAllowed} from '../lib/auto-update.ts';
const read=p=>readFileSync(p,'utf8');
const rgb=s=>s.replace(/^#/,'').match(/../g).map(n=>parseInt(n,16)/255);
const lum=s=>rgb(s).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
function mix(a,b,k){return rgb(a).map((x,i)=>Math.round((x*k+rgb(b)[i]*(1-k))*255).toString(16).padStart(2,'0')).join('');}
test('mint color tokens are coherent from prepaint to controls, cards, chart and all finite coin labels',()=>{
 const css=read('app/preferences.css');
 const final=css.match(/:root\[data-cv-theme="light"\]\{--bg:#d8f3e5;--panel:#f4fff8;--panel2:#cfe9d9;--line:[^}]+\}/g).at(-1);
 assert.match(final,/--ink:#10594e;--muted:#36594d;--lime:#335c0b;--violet:#10594e/);
 assert.match(final,/--control-edge:#4e765f;--cv-control-surface:#f4fff8;--cv-control-edge:#4e765f/);
 for(const bg of ['d8f3e5','f4fff8','cfe9d9','d7edcc']){
  for(const fg of ['10594e','36594d','335c0b','a3253e'])assert(contrast(fg,bg)>=4.5,fg+' against '+bg);
  assert(contrast('4e765f',bg)>=3,'essential border '+bg);
 }
 assert(contrast('183015','c5f34a')>=4.5);
 assert(contrast('c5f34a','1a4b3b')>=4.5);
 assert(contrast('d3e7d9','1a4b3b')>=4.5);
 assert.match(css,/\.hero-art \[stroke="#c4fb43"\]\{stroke:#c5f34a\}/);
 assert.match(css,/\.hero-art \[fill="#c4fb43"\]\{fill:#c5f34a\}/);
 assert.match(css,/\.coin\{background:color-mix\(in srgb,var\(--coin\) 19%,#f4fff8\);[^}]+color:#10594e\}/);
 const coins=[...read('app/style.css').matchAll(/\.coin-[0-9a-f]{6}\{--coin:#([0-9a-f]{6})\}/g)].map(m=>m[1]);
 assert.equal(coins.length,17);
 for(const coin of coins)assert(contrast('10594e',mix(coin,'f4fff8',.19))>=4.5,coin);
 assert.match(read('components/preferences.tsx'),/next === "light" \? "#d8f3e5" : "#0c101a"/);
 assert.match(read('lib/theme-bootstrap.ts'),/t==='light'\?'#d8f3e5':'#0c101a'/);
 assert.doesNotMatch(css,/#f7f3e8|#fffdf6/);
});
test('only harmless Quick guide click is opted out of sticky work; open details remains guarded',()=>{
 const guide=read('components/first-use-guide.tsx'), guard=read('components/update-controls.tsx');
 assert.match(guide,/<button type="button" data-cv-auto-safe="true" onClick=\{openGuide\}>Quick guide<\/button>/);
 assert.match(guard,/t\.closest\("\[data-cv-auto-safe=true\]"\)\)return;sticky\.current=true/);
 assert.match(guard,/dialog\[open\],\.cv-navigation\[data-menu-open=true\],\.cv-guide details\[open\]/);
 assert.match(guard,/dirty:dirty\.current\|\|sticky\.current\|\|/);
 const safe={visible:true,online:true,dirty:false,editing:false,modal:false,audio:false,inspecting:false,idleMs:8000};
 assert.equal(automaticReloadAllowed({...safe,modal:true}),false);
 assert.equal(automaticReloadAllowed({...safe,dirty:true}),false);
 assert.equal(automaticReloadAllowed(safe),true);
});
