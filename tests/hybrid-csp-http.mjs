import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const base=process.env.CV_URL||'http://127.0.0.1:8875';
const sha=text=>`'sha256-${createHash('sha256').update(text,'utf8').digest('base64')}'`;
const inline=(html,tag)=>[...html.matchAll(new RegExp(`<${tag}(?=[\\s>])([^>]*)>([\\s\\S]*?)</${tag}\\s*>`,'gi'))];
const nonces=new Set();
for(const [path,kind] of [['/','static'],['/cryptocurrencies','static'],['/pricetracker','static'],['/cryptoanalyzer','static'],['/returnscalc','static'],['/news','static'],['/test-unknown-route','404'],['/account/subpath','404'],['/crypto','404'],['/crypto/bitcoin/extra','404'],['/api/unknown-synthetic','404'],['/crypto/unknown-synthetic-asset','dynamic404'],['/crypto/bitcoin','dynamic'],['/account','dynamic'],['/crypto/bitcoin','dynamic']]){
  const response=await fetch(base+path),html=await response.text(),csp=response.headers.get('content-security-policy');
  assert.equal(response.status,kind.endsWith('404')?404:200,path+' status');
  assert(csp&&csp.includes("default-src 'self'"),path+' missing CSP');
  assert(!csp.includes("'unsafe-inline'")&&!csp.includes("'unsafe-eval'"),path);
  const script=csp.split('; ').find(t=>t.startsWith('script-src ')),style=csp.split('; ').find(t=>t.startsWith('style-src '));
  const nonce=script.match(/'nonce-([^']+)'/)?.[1];
  if(kind.startsWith('dynamic')){assert(nonce);assert(!nonces.has(nonce));nonces.add(nonce);assert.match(response.headers.get('cache-control'),/no-store/);}
  else assert(!nonce,path);
  for(const [,attributes,body] of inline(html,'script')){
    if(attributes.match(/\bsrc\s*=/)){assert(!kind.startsWith('dynamic')||attributes.includes('nonce="'+nonce+'"'),path+' external script missing nonce');continue;}
    assert(script.includes(sha(body))||Boolean(nonce&&attributes.includes('nonce="'+nonce+'"')),path+' unsigned script');
  }
  for(const [,attributes,body] of inline(html,'style'))assert(style.includes(sha(body))||Boolean(nonce&&attributes.includes('nonce="'+nonce+'"')),path+' unsigned style');
  console.log('PASS',path,kind,'scripts',inline(html,'script').length,'cache',response.headers.get('cache-control'),'CSP bytes',csp.length);
}
