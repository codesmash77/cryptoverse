import { notFound } from "next/navigation";
import { AssetProfile } from "../../../components/market-client";
import { sampleAsset } from "../../../lib/sample-provider";
import { coinloreData, licensedMarketData } from "../../../lib/server/data-mode";
import { verifyAsset } from "../../../lib/server/provider";
import { toProviderId } from "../../../lib/provider-model";
type Params={params:Promise<{coinId:string}>};
export const dynamic="force-dynamic";
export default async function Asset({params}:Params){const {coinId}=await params;const sample=sampleAsset(coinId);if(!sample&&coinloreData()&&!/^[a-z0-9][a-z0-9-]{0,74}$/.test(coinId))notFound();if(!sample&&!coinloreData()&&(!licensedMarketData()||!toProviderId(coinId)||!coinId.includes("-")||await verifyAsset(coinId)==="missing"))notFound();return <AssetProfile id={sample?.id??coinId} sample={sample}/>;}
