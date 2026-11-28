import { createCipheriv,createDecipheriv,createHash,randomBytes,createHmac,timingSafeEqual } from "node:crypto";
const API="https://api.github.com",LIMIT=524288;
function getSession(req){const t=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("nosso_tempo_session="))?.slice("nosso_tempo_session=".length),s=process.env.SESSION_SECRET;if(!t||!s)return null;const [p,h]=t.split(".");if(!p||!h)return null;const e=createHmac("sha256",s).update(p).digest("base64url"),a=Buffer.from(h),b=Buffer.from(e);if(a.length!==b.length||!timingSafeEqual(a,b))return null;try{const d=JSON.parse(Buffer.from(p,"base64url").toString());return d.exp>Date.now()&&["pietro","emilly"].includes(d.sub)?d:null}catch{return null}}
function key(){if(!process.env.MEMORY_ENCRYPTION_KEY)throw Error("MEMORY_ENCRYPTION_KEY ausente");return createHash("sha256").update(process.env.MEMORY_ENCRYPTION_KEY).digest()}
function encrypt(value){const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key(),iv),data=Buffer.concat([c.update(JSON.stringify(value),"utf8"),c.final()]);return{v:1,iv:iv.toString("base64"),tag:c.getAuthTag().toString("base64"),data:data.toString("base64")}}
function decrypt(v){const d=createDecipheriv("aes-256-gcm",key(),Buffer.from(v.iv,"base64"));d.setAuthTag(Buffer.from(v.tag,"base64"));return JSON.parse(Buffer.concat([d.update(Buffer.from(v.data,"base64")),d.final()]).toString("utf8"))}
function settings(){const repo=process.env.GITHUB_DATA_REPO||"",token=process.env.GITHUB_DATA_TOKEN||"",branch=process.env.GITHUB_DATA_BRANCH||"main";if(!/^[\\w.-]+\\/[\\w.-]+$/.test(repo)||!token)throw Error("GITHUB_DATA_REPO/TOKEN ausentes");return{repo,token,branch}}
async function getFile(path){const c=settings(),r=await fetch(`${API}/repos/${c.repo}/contents/${path}?ref=${encodeURIComponent(c.branch)}`,{headers:{Accept:"application/vnd.github+json",Authorization:`Bearer ${c.token}`,"X-GitHub-Api-Version":"2022-11-28"}});if(r.status===404)return null;const d=await r.json();if(!r.ok)throw Error(d.message||"Erro GitHub");return d}
export default async function handler(req,res){
 const user=getSession(req);if(!user)return res.status(401).json({error:"Sessão inválida."});
 if(req.method!=="GET"&&req.method!=="PUT")return res.status(405).json({error:"Método não permitido."});
 const path=`data/pestinha-memory/${user.sub}.json`;
 try{
  if(req.method==="GET"){const f=await getFile(path);if(!f)return res.status(200).json({memory:{},updated:false});const env=JSON.parse(Buffer.from(f.content.replace(/\\n/g,""),"base64").toString("utf8"));return res.status(200).json({memory:decrypt(env),updated:true})}
  if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:"Origem inválida."});
  let memory=req.body;if(typeof memory==="string"){if(Buffer.byteLength(memory)>LIMIT)return res.status(413).json({error:"Memória excede 64 KB."});try{memory=JSON.parse(memory)}catch{return res.status(400).json({error:"JSON inválido."})}}
  if(!memory||typeof memory!=="object"||Array.isArray(memory)||Buffer.byteLength(JSON.stringify(memory))>LIMIT)return res.status(400).json({error:"Formato inválido ou memória acima de 64 KB."});
  const old=await getFile(path),c=settings(),payload=Buffer.from(JSON.stringify(encrypt(memory))).toString("base64");
  const r=await fetch(`${API}/repos/${c.repo}/contents/${path}`,{method:"PUT",headers:{Accept:"application/vnd.github+json",Authorization:`Bearer ${c.token}`,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:JSON.stringify({message:`Atualiza memória privada (${user.sub})`,content:payload,branch:c.branch,...(old?.sha?{sha:old.sha}:{})})});
  const result=await r.json().catch(()=>({}));if(r.status===409||r.status===422)return res.status(409).json({error:"Conflito de gravação. Recarregue a memória antes de tentar novamente."});if(!r.ok)return res.status(502).json({error:"GitHub recusou a gravação.",detail:result.message||"Erro externo."});
  return res.status(200).json({saved:true});
 }catch(e){return res.status(503).json({error:"Armazenamento indisponível ou não configurado.",detail:e.message})}
}