import { safeHttps } from "./provider-model.ts";
export type Headline={title:string;link:string;published:string;source:string;categories:string[]};
function plain(xml:string){
  return xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")
    .replace(/<[^>]*>/g,"")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,s:string)=>{
      const m:Record<string,string>={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "};
      if(s[0]!=="#")return m[s.toLowerCase()]??"";
      const i=s[1].toLowerCase()==="x"?parseInt(s.slice(2),16):parseInt(s.slice(1),10);
      return Number.isFinite(i)&&i>31&&i<=0x10ffff?String.fromCodePoint(i):"";
    }).replace(/\s+/g," ").trim();
}
export function parseFeed(raw:string,source:string,hosts:string[]):Headline[]{
  if(!/<rss(?:\s|>)/i.test(raw)||/<!DOCTYPE|<!ENTITY/i.test(raw))return [];
  const out:Headline[]=[];
  for(const match of raw.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)){
    const s=match[1];
    const pick=(tag:string)=>plain(new RegExp("<"+tag+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+tag+">","i").exec(s)?.[1]??"");
    const title=pick("title").slice(0,155), url=safeHttps(pick("link")), stamp=Date.parse(pick("pubDate"));
    if(!title||!url||!hosts.includes(new URL(url).hostname.toLowerCase())||!Number.isFinite(stamp))continue;
    const categories=[...s.matchAll(/<category\b[^>]*>([\s\S]*?)<\/category>/gi)].map(x=>plain(x[1]).slice(0,65)).filter(Boolean).slice(0,12);
    out.push({title,link:url,published:new Date(stamp).toISOString(),source,categories});
    if(out.length===32)break;
  }
  return out;
}
export function filterNews(items:Headline[],category:string,query:string){
  const q=query.trim().toLowerCase(), c=category.trim().toLowerCase();
  return items.filter(i=>{
    const words=[i.title,...i.categories].join(" ").toLowerCase();
    return (!c||c==="cryptocurrency"||words.includes(c))&&(!q||[words,i.source.toLowerCase()].some(s=>s.includes(q)));
  });
}
