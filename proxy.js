import { createHmac, timingSafeEqual } from "node:crypto";
import { next } from "@vercel/functions";
function validSession(token,secret){
 if(!token||!secret)return false;const p=token.split(".");if(p.length!==2)return false;
 const [payload,signature]=p,expected=createHmac("sha256",secret).update(payload).digest("base64url"),a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return false;
 try{const d=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));return typeof d.sub==="string"&&d.exp>Date.now()}catch{return false}
}
export default function proxy(request){
 const cookie=request.headers.get("cookie")||"",token=cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith("nosso_tempo_session="))?.slice("nosso_tempo_session=".length);
 if(validSession(token,process.env.SESSION_SECRET))return next({headers:{'Cache-Control':'private, no-store, max-age=0'}});
 return Response.redirect(new URL("/login.html",request.url),307);
}
export const config={runtime:"nodejs",matcher:["/((?!login.html|api/auth/login|api/auth/logout|favicon.ico|manifest.json|.*\\.(?:css|js|mjs|woff2?|ttf|otf)$).*)"]};