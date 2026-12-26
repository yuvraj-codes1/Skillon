'use strict'
const fs=require('node:fs')
const endpoint='https://getskillon.vercel.app/api/community?action=candidates'
const receipt='studio-processed.json'
async function exchange(op,ids){
 const auth=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL)
 auth.searchParams.set('audience','skillon-candidates-'+op)
 const result=await fetch(auth,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN},signal:AbortSignal.timeout(10000),redirect:'error'})
 if(!result.ok)throw Error('Workflow identity unavailable')
 const {value}=await result.json()
 const response=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
  headers:{Authorization:'Bearer '+value,'Content-Type':'application/json'},body:JSON.stringify({op,ids})})
 if(!response.ok)throw Error('Queue unavailable')
 return response.json()
}
function validEntry(entry){
 if(typeof entry==='number')return Number.isSafeInteger(entry)&&entry>0
 return typeof entry==='string'&&/^[1-9]\d{0,15}:[0-9a-f]{40}$/.test(entry)&&Number.isSafeInteger(Number(entry.split(':')[0]))
}
async function drain(api,observe,request=exchange){
 const {ids}=await request('read')
 if(!Array.isArray(ids)||ids.length>48||!ids.every(validEntry))throw Error('Invalid candidates')
 const done=[],repos=new Map()
 for(const entry of new Set(ids)){
  const [raw,blob]=String(entry).split(':'),id=Number(raw)
  try{
   if(!repos.has(id))repos.set(id,await api('repositories/'+id))
   const r=repos.get(id)
   if(r===null||r?.id===id&&await observe(r,blob)!==false)done.push(entry)
  }catch(e){if(e.fatal)break}
 }
 return done
}
async function processQueue(api,observe){
 if(!process.env.ACTIONS_ID_TOKEN_REQUEST_URL)return
 try{
  const done=await drain(api,observe)
  fs.writeFileSync(receipt,JSON.stringify(done))
  console.log('Studio candidates checked:',done.length)
 }catch{console.warn('::warning::Studio queue unavailable. Scheduled discovery will continue.')}
}
async function ack(){
 if(!fs.existsSync(receipt))return
 const ids=JSON.parse(fs.readFileSync(receipt,'utf8'))
 if(ids.length)await exchange('ack',ids)
}
if(require.main===module)ack().catch(()=>console.warn('::warning::Studio queue acknowledgement deferred. Duplicate checks remain active.'))
module.exports={drain,processQueue}
