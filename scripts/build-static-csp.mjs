import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {themeBoot} from '../lib/theme-bootstrap.ts';
const routes=['/','/cryptocurrencies','/pricetracker','/cryptoanalyzer','/returnscalc','/news'];
const sha=text=>`sha256-${createHash('sha256').update(text,'utf8').digest('base64')}`;
const themeHash=sha(themeBoot);
const generated='generated-csp.json';
const empty={ready:false,themeHash:'',notFoundPolicy:'',policies:{}};
function write(value){writeFileSync(generated,JSON.stringify(value)+'\n');}
function nextBuild(){const r=spawnSync(process.execPath,['node_modules/next/dist/bin/next','build'],{stdio:'inherit'});if(r.error||r.status!==0)throw Error('Next build did not complete');}
function tags(html,tag){
 const start=new RegExp(`<${tag}(?=[\\s>])`,'gi'),end=new RegExp(`</${tag}\\s*>`,'gi'),values=[];let m;
 while((m=start.exec(html))){let i=start.lastIndex,quote='';for(;i<html.length;i++){const ch=html[i];if(quote){if(ch===quote)quote='';}else if(ch==='"'||ch==="'")quote=ch;else if(ch==='>')break;}
  if(i===html.length||quote)throw Error('Invalid generated '+tag+' start tag');const attributes=html.slice(start.lastIndex,i);end.lastIndex=i+1;const close=end.exec(html);if(!close)throw Error('Invalid generated '+tag+' ending');const text=html.slice(i+1,close.index);if(text.includes('\r'))throw Error('Unexpected CR in generated inline code');values.push({attributes,text});start.lastIndex=end.lastIndex;
 }
 return values;
}
function policy(html,requireTheme=true){
 const codes=tags(html,'script'),styles=tags(html,'style'),inline=new Set(),styleHashes=new Set();
 if(codes.length<4)throw Error('Missing expected Next inline/external scripts');
 for(const {attributes,text} of codes){const source=attributes.match(/(?:^|\s)src\s*=\s*(["'])([^"']+)\1/i);if(source){if(!source[2].startsWith('/_next/static/')||text.trim())throw Error('Unexpected external script or body in generated HTML');}else inline.add(sha(text));}
 if(requireTheme&&!inline.has(themeHash))throw Error('Theme bootstrap hash not present');
 for(const {text} of styles)styleHashes.add(sha(text));
 // Static documents must not contain inline style/event attributes. Scan all
 // non-raw tags in trusted generated HTML; app has CSS classes instead.
 const withoutRaw=html.replace(/<(script|style)(?=[\s>])[\s\S]*?<\/\1\s*>/gi,'');if(/<[^>]+\s(?:style|on[a-z]+)\s*=/i.test(withoutRaw))throw Error('Unexpected inline attribute in generated static HTML');
 const quote=set=>[...set].sort().map(x=>`'${x}'`).join(' ');
 return ["default-src 'self'",`script-src 'self' ${quote(inline)}`,"script-src-attr 'none'",`style-src 'self' ${quote(styleHashes)}`.trim(),"style-src-attr 'none'","img-src 'self' data:","font-src 'self' data:","media-src 'self'","connect-src 'self'","worker-src 'self'","manifest-src 'self'","object-src 'none'","frame-src 'none'","frame-ancestors 'none'","base-uri 'self'","form-action 'self'"].join('; ');
}
function extract(){const manifest=JSON.parse(readFileSync('.next/prerender-manifest.json','utf8'));let policies={};for(const route of routes){if(!Object.hasOwn(manifest.routes,route))throw Error('Expected static route is not prerendered: '+route);const file='.next/server/app/'+(route==='/'?'index':route.slice(1))+'.html';policies[route]=policy(readFileSync(file,'utf8'));}
 if(Object.keys(manifest.routes).some(p=>p.startsWith('/crypto/')))throw Error('Asset pages unexpectedly static');
 const notFoundPolicy=policy(readFileSync('.next/server/app/_not-found.html','utf8'));
 return {ready:true,themeHash,notFoundPolicy,policies};}
try{write(empty);console.log('CSP pass 1: trusted static artifact generation');nextBuild();const first=extract();write(first);console.log('CSP pass 2: inject generated exact route policies');nextBuild();const second=extract();if(JSON.stringify(first)!==JSON.stringify(second))throw Error('Static executable content changed after CSP configuration; refusing candidate build');
 // Ensure Next actually wrote every static policy to its runtime headers manifest.
 const manifest=JSON.parse(readFileSync('.next/routes-manifest.json','utf8'));for(const [route,expected] of Object.entries(second.policies)){const rule=manifest.headers.find(x=>x.source===route&&x.headers.some(h=>h.key==='Content-Security-Policy'&&h.value===expected));if(!rule)throw Error('Static policy not emitted: '+route);}
 console.log('Verified stable static script/style hashes across both builds for',routes.length,'routes plus 404. Dynamic account/coin use separate nonce.');
}catch(e){write(empty);console.error(e);process.exitCode=1;}
