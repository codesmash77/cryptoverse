import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url))), hash=createHash('sha256');
const worker='public/sw.js',release='lib/pwa-release.ts',descriptor='public/release.json';
const workerMarker=/^const VERSION = "[a-z0-9]+";$/m,releaseMarker=/^export const PWA_BUILD = "[a-z0-9]+";$/m;
async function list(path){const files=[];for(const entry of await readdir(join(root,path),{withFileTypes:true})){const child=join(path,entry.name);if(entry.isDirectory())files.push(...await list(child));else if(entry.isFile())files.push(child);}return files;}
const offline=await readFile(join(root,'public/offline.html'));
if(offline.length>131072||!offline.length)throw Error('Invalid offline payload length');
const offlineSHA=createHash('sha256').update(offline).digest('hex');
const offlineMarker=/^const OFFLINE_SHA256 = "[a-f0-9]{64}";$/m;
const workerSource=await readFile(join(root,worker),'utf8');
if(!offlineMarker.test(workerSource))throw Error('Offline payload fingerprint marker missing');
await writeFile(join(root,'public/offline-recovery.txt'),offline);
await writeFile(join(root,worker),workerSource.replace(offlineMarker,`const OFFLINE_SHA256 = "${offlineSHA}";`));
const files=(await Promise.all(['app','components','lib','public','scripts'].map(list))).flat().filter(f=>f!==descriptor).concat(['package.json','package-lock.json','next.config.ts','netlify.toml','proxy.ts']).sort();
for(const f of files){let data=await readFile(join(root,f));if(f===worker){if(!workerMarker.test(data.toString()))throw Error('Worker version marker missing');data=Buffer.from(data.toString().replace(workerMarker,'const VERSION = "source";'));}if(f===release){if(!releaseMarker.test(data.toString()))throw Error('Page version marker missing');data=Buffer.from(data.toString().replace(releaseMarker,'export const PWA_BUILD = "source";'));}hash.update(f+'\0');hash.update(data);hash.update('\0');}
const version=hash.digest('hex').slice(0,16);
await writeFile(join(root,worker),(await readFile(join(root,worker),'utf8')).replace(workerMarker,`const VERSION = "${version}";`));
await writeFile(join(root,release),`// Generated deterministically by scripts/generate-pwa.mjs before production build.\nexport const PWA_BUILD = "${version}";\n`);
const exact=await readFile(join(root,worker),'utf8');
const predecessor=exact.match(/^const PREVIOUS = "([a-f0-9]{16})", UPDATE_SCHEMA\s*=\s*(\d+);$/m);
if(!predecessor||Number(predecessor[2])!==1||predecessor[1]===version)throw Error('Invalid exact predecessor for descriptor');
await writeFile(join(root,descriptor),JSON.stringify({build:version,previous:predecessor[1],schema:1})+'\n');
console.log('CryptoVerse build / worker revision:',version);
