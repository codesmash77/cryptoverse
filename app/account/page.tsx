import { headers } from "next/headers";
import { Auth } from "@auth/core";
import { accountSetup } from "../../lib/server/account";
import { Heading } from "../../components/ui";
export const dynamic="force-dynamic";
export const metadata={title:"Account"};
export default async function Account(){
  const setup=accountSetup();
  if(!setup)return <><Heading label="Account" title="Account access" detail="Cognito is not connected for this deployment. Public market tools do not require an account."/><p className="footnote">A deployment administrator can enable the existing identity provider without changing public market access.</p></>;
  const req=await headers();
  const cookie=req.get("cookie")??"";
  const response=await Auth(new Request(setup.origin+"/api/auth/session",{headers:{"cookie":cookie}}),setup.config);
  const session=await response.json() as {user?:{name?:string;email?:string}}|null;
  return <><Heading label="Account" title="Account access" detail={session?.user?"You are signed into this CryptoVerse session.":"Sign in through the configured AWS Cognito identity provider."}/><section className="panel form-panel">{session?.user?<><p>{session.user.name??session.user.email??"Cognito account"}</p><a className="button secondary" href="/api/auth/signout">Sign out</a></>:<a className="button primary" href="/api/auth/signin">Sign in with Cognito ↗</a>}</section></>;
}
