import {LiveFeed} from "../../components/market-client";
import { Heading } from "../../components/ui";
export const metadata={title:"Assets"};
export default function Assets(){return <><Heading label="Asset registry" title="Asset registry" detail="Search and sort market assets, then inspect a specific coin’s provider history and statistics."/><LiveFeed view="directory"/></>;}
