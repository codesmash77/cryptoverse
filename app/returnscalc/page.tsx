import { Calculator } from "../../components/calculator";
import {DateReturns} from "../../components/date-returns";
import { Heading } from "../../components/ui";
export const metadata={title:"Returns calculator"};
export default function Returns(){return <><Heading label="Returns simulator" title="Run the numbers" detail="Look up exact UTC dates from the market provider, or test a hypothetical entry and exit price below."/><DateReturns/><Calculator/></>;}
