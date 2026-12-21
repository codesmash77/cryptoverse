import "server-only";
import { Auth, type AuthConfig } from "@auth/core";
import Cognito from "@auth/core/providers/cognito";

function httpsOrigin(value: string|undefined): string|null {
  try{const u=new URL(value??"");return (u.protocol==="https:"||u.protocol==="http:"&&u.hostname==="localhost")&&u.pathname==="/"&&!u.search&&!u.hash&&!u.username&&!u.password?u.origin:null;}catch{return null;}
}
export function accountSetup():{origin:string;config:AuthConfig}|null{
  const secret=process.env.AUTH_SECRET?.trim(),issuer=process.env.AUTH_COGNITO_ISSUER?.trim(),id=process.env.AUTH_COGNITO_ID?.trim();
  const clientSecret=process.env.AUTH_COGNITO_SECRET?.trim(),origin=httpsOrigin(process.env.APP_ORIGIN);
  if(!secret||secret.length<32||!issuer||!/^https:\/\/cognito-idp\.[a-z0-9-]+\.amazonaws\.com\/[a-z0-9_-]+$/i.test(issuer)||!id||!origin)return null;
  return {origin,config:{secret,basePath:"/api/auth",trustHost:true,providers:[Cognito({clientId:id,issuer,checks:["pkce","state","nonce"],...(clientSecret?{clientSecret}:{client:{token_endpoint_auth_method:"none"}})})],session:{strategy:"jwt",maxAge:3600},useSecureCookies:origin.startsWith("https:")}};
}
export async function accountAction(request:Request){
  const setup=accountSetup();
  if(!setup)return new Response("Cognito sign-in is not configured for this deployment.",{status:503,headers:{"Cache-Control":"no-store"}});
  const url=new URL(request.url);
  // OAuth redirects are pinned to the configured deployment origin, never a forwarded host header.
  if(url.origin!==setup.origin)return new Response("This request does not match the configured authentication origin.",{status:400});
  return Auth(request,setup.config);
}
