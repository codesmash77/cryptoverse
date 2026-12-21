import {LiveFeed} from "../../components/market-client";
import { Heading } from "../../components/ui";
export const metadata={title:"Price tracker"};
export default function Tracker(){return <><Heading label="Price tracker" title="Track the tape" detail="Explore provider quotes and price history, and open any asset for its full profile."/><LiveFeed view="tracker"/></>;}
