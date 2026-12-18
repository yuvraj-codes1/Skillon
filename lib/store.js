const env=process.env
async function db(...args){
 const base=env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL, token=env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN
 if(!base?.startsWith('https://')||!token)throw Error('Configure Upstash Redis in Vercel.')
 const r=await fetch(base,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(12000),cache:'no-store'})
 const obj=await r.json()
 if(!r.ok||obj.error)throw Error('Storage unavailable')
 return obj.result
}
const safe=fn=>async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{await fn(req,res)}catch(e){console.error(e.name,e.message?.startsWith('Configure')?'missing configuration':'request failed');if(!res.headersSent){res.setHeader('Cache-Control','no-store');res.status(503).json({error:'Service temporarily unavailable.'})}}
}
module.exports={db,safe}
