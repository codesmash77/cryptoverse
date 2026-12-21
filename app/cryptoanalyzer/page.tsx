import { LiveComparison } from "../../components/compare-live";
import { MarketDirectories } from "../../components/market-client";
import { Heading } from "../../components/ui";
export const metadata={title:"Analyzer"};
export default function Compare(){return <><Heading label="Asset analyzer" title="Compare signals" detail="Compare price histories and explore market categories, exchanges, asset platforms, indexes, and trading pairs. The data mode is labeled."/><LiveComparison/><MarketDirectories/></>;}
