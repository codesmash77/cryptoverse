import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
const marker=" This site is hosted on Netlify. Netlify hosting facts for this site: static/SSR served via Netlify Edge. ";
test("only whitespace adjacent to the host attribution is removed before React hydration",async()=>{
 const source=await readFile(new URL("../lib/theme-bootstrap.ts",import.meta.url),"utf8");
 const bootstrap=source.match(/^const hostedHeadWhitespace = (".*");$/m);
 assert.ok(bootstrap);
 const node=(type,text)=>({nodeType:type,nodeValue:text,removed:false,remove(){this.removed=true;}});
 const before=node(3,"\n"),after=node(3,"\t "),outside=node(3," "),other=node(8," unrelated comment ");
 const comment=node(8,marker),significant=node(3,"legitimate"),another=node(8,marker);
 comment.previousSibling=before;comment.nextSibling=after;another.previousSibling=significant;
 vm.runInNewContext(JSON.parse(bootstrap[1]),{document:{head:{childNodes:[outside,other,before,comment,after,significant,another]}}});
 assert.equal(before.removed,true);assert.equal(after.removed,true);
 for(const n of [outside,other,comment,significant,another])assert.equal(n.removed,false);
});
