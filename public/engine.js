'use strict'
// Project query terms into the precomputed BGE space using matching catalog examples.
let vectorTask,modelTask
function loadVectors(){
 const fetchAsset=async(path,format)=>{
  const r=await fetch(path,{signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error("Model unavailable")
  return r[format]()
 }
 return modelTask??=Promise.all([fetchAsset("/vectors.json","json"),fetchAsset("/vectors.bin","arrayBuffer")]).catch(e=>{modelTask=null;throw e})
}
async function buildSpace(){
 const [pairs,buf]=await loadVectors()
 const vec=new Int8Array(buf),lookup=new Map(pairs),index=new Map(),seen=new Set(),examples=[]
 for(const d of data){
 const id=lookup.get(d.key)
 if(id==null||seen.has(id))continue
 seen.add(id)
 examples.push(d)
 for(const word of tokens([d.name,...(d.topics||[])].join(' '))){
 if(!index.has(word))index.set(word,[])
 index.get(word).push(id)
 }
 }
 return {vec,index,lookup,examples}
}
async function semantic(idea){
 if(typeof window!=='undefined'&&!desktopModels&&typeof CatalogJobs!=='undefined'&&CatalogJobs.vectors)return CatalogJobs.vectors(idea)
 const {vec,index,lookup,examples}=await(vectorTask??=buildSpace().catch(e=>{vectorTask=null;throw e}))
 const matches=[]
 const input=interpret(idea)
 const parts=[idea,...new Set(idea.split(/[,;\n]|\s+(?:and|then|plus)\s+/i).filter(x=>x.length>5&&x!==idea).slice(0,5))]
 const native=desktopModels?await bridge({op:'encode',parts}).catch(()=>null):null
 for(const [i,part] of parts.entries()){
 const {main,expanded}=interpret(part)
 const q=new Float32Array(384)
 const add=(word,weight)=>{
 const ids=index.get(word)
 if(!ids||input.excluded.has(word))return
 const k=weight/ids.length/Math.sqrt(1+Math.log(ids.length))
 for(const id of ids)for(let j=0;j<384;j++)q[j]+=k*vec[id*384+j]
 }
 for(const w of main)add(w,1)
 for(const w of expanded.keys())add(w,.18)
 if(native?.vectors[i])q.set(native.vectors[i])
 const norm=Math.hypot(...q)
 const scores=[[],[],[]]
 if(norm)for(const d of examples){
 const id=lookup.get(d.key)
 if(id==null)continue
 let dot=0
 for(let j=0;j<384;j++)dot+=q[j]*vec[id*384+j]
 scores[d.t].push([d.key,Math.min(1,dot/(norm*500))])
 }
 matches.push(scores.flatMap(a=>a.sort((a,b)=>b[1]-a[1]).slice(0,36)))
 }
 return {matches,indexed:lookup.size}
}
async function browserPlan(idea){
 const {matches}=await semantic(idea)
 const lookup=new Map(data.map(d=>[d.key,d]))
 const queries=new Set()
 for(const hits of matches)for(const [k,score] of hits){
 const d=lookup.get(k)
 if(d&&score>.73&&d.t===1&&queries.size<5)queries.add(d.name)
 }
 return {queries:[...queries],browser:true}
}
