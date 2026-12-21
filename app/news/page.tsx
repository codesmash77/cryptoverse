import { Heading } from "../../components/ui";
import { NewsFeed } from "../../components/market-client";
export const metadata={title:"Dispatches"};
export default function News(){return <><Heading label="Market news" title="Market dispatches" detail="Filter by topic or cryptocurrency. Sample mode shows evergreen reading; a licensed setup can display current publisher feeds."/><NewsFeed/></>;}
