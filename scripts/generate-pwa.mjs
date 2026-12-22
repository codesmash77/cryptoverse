import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url))), hash=createHash('sha256');
const worker='public/sw.js',release='lib/pwa-release.ts';
const workerMarker=/^const VERSION = "[a-z0-9]+";$/m,releaseMarker=/^export const PWA_BUILD = "[a-z0-9]+";$/m;
async function list(path){const files=[];for(const entry of await readdir(join(root,path),{withFileTypes:true})){const child=join(path,entry.name);if(entry.isDirectory())files.push(...await list(child));else if(entry.isFile())files.push(child);}return files;}
const files=(await Promise.all(['app','components','lib','public','scripts'].map(list))).flat().concat(['package.json','package-lock.json','next.config.ts','netlify.toml','proxy.ts']).sort();
for(const f of files){let data=await readFile(join(root,f));if(f===worker){if(!workerMarker.test(data.toString()))throw Error('Worker version marker missing');data=Buffer.from(data.toString().replace(workerMarker,'const VERSION = "source";'));}if(f===release){if(!releaseMarker.test(data.toString()))throw Error('Page version marker missing');data=Buffer.from(data.toString().replace(releaseMarker,'export const PWA_BUILD = "source";'));}hash.update(f+'\0');hash.update(data);hash.update('\0');}
const version=hash.digest('hex').slice(0,16);
await writeFile(join(root,worker),(await readFile(join(root,worker),'utf8')).replace(workerMarker,`const VERSION = "${version}";`));
await writeFile(join(root,release),`// Generated deterministically by scripts/generate-pwa.mjs before production build.\nexport const PWA_BUILD = "${version}";\n`);
console.log('CryptoVerse build / worker revision:',version);
