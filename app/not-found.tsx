import Link from "next/link";
import { Heading } from "../components/ui";
export default function NotFound(){return <><Heading label="404 / No signal" title="Signal lost" detail="That page or asset is not in the current market registry."/><Link className="button primary" href="/cryptocurrencies">Open the asset registry ↗</Link></>;}
