// Detection only. Result is a hint: existing exact worker/route/schema/dirty
// proofs still decide installation and navigation. No storage, no worker API.
type Descriptor={build:string;previous:string;schema:number};
const ID=/^[a-f0-9]{16}$/;
const ETag=/^(?:W\/)?"[\x21\x23-\x7e]{1,120}"$/;
const MAX=512;
export function descriptorValue(value:unknown,schema:number):Descriptor|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 if(Object.keys(v).sort().join(',')!=='build,previous,schema'||typeof v.build!=='string'||typeof v.previous!=='string'||!ID.test(v.build)||!ID.test(v.previous)||v.build===v.previous||v.schema!==schema)return null;
 return {build:v.build,previous:v.previous,schema};
}
export function createReleaseDetector(path:string,schema:number,fetcher:typeof fetch=fetch,now:()=>number=Date.now,random:()=>number=Math.random){
 let nextAt=-Infinity,lastStart=-Infinity,failures=0,epoch=0,controller:AbortController|null=null;
 let remembered:{etag:string;descriptor:Descriptor}|null=null;
 const interval=(focus:boolean)=> (focus?1800:6000)+Math.floor(Math.max(0,Math.min(1,random()))*200);
 return {
   due(){return !controller&&now()>=nextAt;},
   delay(max=2500){return Math.min(max,Math.max(0,nextAt-now()));},
   wake(){if(!controller||nextAt===Infinity)nextAt=Math.min(nextAt,Math.max(now(),lastStart+250));},
   suspend(){epoch++;nextAt=Infinity;controller?.abort();},
   async check(focused:boolean):Promise<Descriptor|null>{
     if(controller||now()<nextAt)return null;
     const mine=new AbortController(),ticket=epoch;controller=mine;lastStart=now();
     const started=lastStart,timeout=setTimeout(()=>mine.abort(),6500);
     try{
       const headers:Record<string,string>={Accept:'application/json'};
       if(remembered)headers['If-None-Match']=remembered.etag;
       const response=await fetcher(path,{cache:'no-store',credentials:'omit',redirect:'error',headers,signal:mine.signal});
       if(ticket!==epoch)return null;if(mine.signal.aborted)throw Error("Descriptor request aborted");
       let descriptor:Descriptor|null=null;
       if(response.status===304){const etag=response.headers.get('etag');if(remembered&&(!etag||etag===remembered.etag))descriptor=remembered.descriptor;}
       else if(response.ok&&/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??'')&&Number(response.headers.get('content-length')??0)<=MAX&&response.body){
         const read=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,text='';
         try{while(true){const part=await read.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>MAX){await read.cancel();throw Error('Descriptor oversized');}text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();}finally{read.releaseLock();}
         descriptor=descriptorValue(JSON.parse(text),schema);
       }
       if(ticket!==epoch)return null;if(mine.signal.aborted)throw Error("Descriptor request aborted");
       if(!descriptor)throw Error('Invalid descriptor');
       const etag=response.headers.get('etag');if(response.status!==304)remembered=etag&&ETag.test(etag)?{etag,descriptor}:null;
       failures=0;nextAt=Math.max(started+interval(focused),now()+250);return descriptor;
     }catch{
       if(ticket===epoch){failures=Math.min(5,failures+1);nextAt=now()+Math.min(30000,2000*2**(failures-1))+Math.floor(Math.max(0,Math.min(1,random()))*200);}
       return null;
     }finally{clearTimeout(timeout);if(controller===mine)controller=null;}
   }
 };
}
