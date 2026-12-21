import { NextResponse } from "next/server";
import { demoResponse } from "../../../lib/sample-provider";
import { coinloreData, licensedMarketData } from "../../../lib/server/data-mode";
import { assetDetail, directory, type DirectoryType, directoryTypes, historicalAsset, marketNews, marketSnapshot, rangeHistory, returnsByDate } from "../../../lib/server/provider";
import { coinloreMarket } from "../../../lib/server/coinlore";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
  const q=new URL(request.url).searchParams;
  const kind=q.get("kind")??"snapshot", id=(q.get("asset")??"").slice(0,90), range=(q.get("range")??"").slice(0,8);
  const start=(q.get("start")??"").slice(0,20),end=(q.get("end")??"").slice(0,20);
  try{
    const result=coinloreData()?await coinloreMarket(kind,id,range,start,end):!licensedMarketData()?demoResponse(kind,id,range,start,end):kind==="snapshot"?await marketSnapshot():kind==="detail"?await assetDetail(id):kind==="news"?await marketNews():kind==="history"?await (range?rangeHistory(id,range):historicalAsset(id,start,end)):kind==="returns"?await returnsByDate(id,start,end):kind==="directory"&&directoryTypes.includes(id as DirectoryType)?await directory(id as DirectoryType):null;
    return NextResponse.json(result??{issue:"Unknown market request."},{status:result?200:400,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }catch{return NextResponse.json({issue:"Market data is temporarily unavailable."},{status:503,headers:{"Cache-Control":"no-store"}});}
}
