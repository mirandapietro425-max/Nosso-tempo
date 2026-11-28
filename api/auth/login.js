import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
const COOKIE = "nosso_tempo_session";
function equal(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}
function verify(password,stored){const [kind,salt,hash]=String(stored||"").split("$");if(kind!=="scrypt"||!salt||!hash)return false;return equal(scryptSync(password,salt,64).toString("hex"),hash)}
function verifyUserPassword(password,user){
  if(typeof user.passwordHash==="string"&&verify(password,user.passwordHash))return true;
  return typeof user.password==="string"&&equal(password,user.password);
}
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Método não permitido."});
 if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:"Origem inválida."});
 let body=req.body;if(typeof body==="string"){if(Buffer.byteLength(body)>4096)return res.status(413).json({error:"Requisição muito grande."});try{body=JSON.parse(body)}catch{return res.status(400).json({error:"Dados inválidos."})}}
 const username=String(body?.username||"").trim().toLowerCase(),password=String(body?.password||"");
 if(!username||!password||password.length>256)return res.status(400).json({error:"Informe usuário e senha."});
 let users=[];try{users=JSON.parse(process.env.SITE_USERS_JSON||"[]")}catch{}
 const user=Array.isArray(users)?users.find(x=>String(x.username||"").toLowerCase()===username&&x.enabled!==false):null;
 if(!user||!verifyUserPassword(password,user))return res.status(401).json({error:"Usuário ou senha incorretos."});
 const secret=process.env.SESSION_SECRET;if(!secret||secret.length<32)return res.status(503).json({error:"Autenticação ainda não configurada."});
 const payload=Buffer.from(JSON.stringify({sub:username,name:String(user.displayName||username),exp:Date.now()+604800000,nonce:randomBytes(12).toString("hex")})).toString("base64url");
 const signature=createHmac("sha256",secret).update(payload).digest("base64url");
 res.setHeader("Set-Cookie",`${COOKIE}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`);
 return res.status(200).json({ok:true,user:{id:username,name:String(user.displayName||username)}});
}
