import { createHmac, timingSafeEqual } from "node:crypto";
export default function handler(req,res){
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("nosso_tempo_session="))?.slice("nosso_tempo_session=".length),secret=process.env.SESSION_SECRET;
 if(!token||!secret)return res.status(401).json({authenticated:false});
 const [payload,signature]=token.split(".");if(!payload||!signature)return res.status(401).json({authenticated:false});
 const expected=createHmac("sha256",secret).update(payload).digest("base64url"),a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return res.status(401).json({authenticated:false});
 try{const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));if(!data.sub||data.exp<=Date.now())return res.status(401).json({authenticated:false});return res.status(200).json({authenticated:true,user:{id:data.sub,name:data.name}})}catch{return res.status(401).json({authenticated:false})}
}