import { NextResponse } from "next/server";
import { readMarketQuery, snapshotEdgeCache } from "../../../lib/market-request";
import { demoResponse } from "../../../lib/sample-provider";
import { coinloreData, licensedMarketData } from "../../../lib/server/data-mode";
import { assetDetail, directory, type DirectoryType, directoryTypes, historicalAsset, marketNews, marketSnapshot, rangeHistory, returnsByDate } from "../../../lib/server/provider";
import { coinloreMarket } from "../../../lib/server/coinlore";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const privateHeaders={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request){
  const query=readMarketQuery(new URL(request.url).search);
  if(!query)return NextResponse.json({issue:"Invalid market request."},{status:400,headers:privateHeaders});
  const {kind,id,range,start,end}=query, coinlore=coinloreData();
  try{
    const result=coinlore?await coinloreMarket(kind,id,range,start,end):!licensedMarketData()?demoResponse(kind,id,range,start,end):kind==="snapshot"?await marketSnapshot():kind==="detail"?await assetDetail(id):kind==="news"?await marketNews():kind==="history"?await (range?rangeHistory(id,range):historicalAsset(id,start,end)):kind==="returns"?await returnsByDate(id,start,end):kind==="directory"&&directoryTypes.includes(id as DirectoryType)?await directory(id as DirectoryType):null;
    const edge=snapshotEdgeCache(coinlore,kind,result);
    return NextResponse.json(result??{issue:"Unknown market request."},{status:result?200:400,headers:edge?{...privateHeaders,"Netlify-CDN-Cache-Control":edge}:privateHeaders});
  }catch{return NextResponse.json({issue:"Market data is temporarily unavailable."},{status:503,headers:privateHeaders});}
}
export function HEAD(request:Request){
  return new Response(null,{status:readMarketQuery(new URL(request.url).search)?200:400,headers:privateHeaders});
}
