'use strict'
// Only sanitized, user-approved task keywords reach GitHub. Save after ranking.
const GitHubMatch=(()=>{
 const recent=new Map()
 const fillers=/^(?:how|can|there|any|solution|way|find|please|laptop|computer|phone|mobile|pc|repo|repos|github|tool|tools|help|suggest|recommend|looking|something|existing|connect|play|able|want|would|does|which|need|using|available|device|devices|like|working|solve|problem|use|for|file|files|free|open|source)$/i
 function queries(words){
  const valid=[...new Set(words.filter(w=>/^[\p{L}][\p{L}\p{N}]{1,29}$/u.test(w)&&!fillers.test(w)))]
  const platform=/^(windows|macos|mac|android|iphone|ios|linux|python|javascript|react)$/
  const focus=valid.filter(w=>!platform.test(w))
  const sorted=[...focus,...valid.filter(w=>platform.test(w))]
  const variants=[sorted.slice(0,3),sorted.slice(0,2),sorted.slice(1,3)]
  if(sorted.includes('compress')&&focus.length>1)variants.splice(1,0,[focus.find(w=>w!=='compress'),'optimizer'])
  if(sorted.length===2)variants.push(sorted.map(w=>taskTokens(w)[0]||w))
  return [...new Set(variants.filter(a=>a.length>=Math.min(2,sorted.length)&&a.length).map(a=>a.join(' ')))].slice(0,3)
 }
 async function fetchPage(q,fetchJSON){
  const cached=recent.get(q)
  if(cached&&Date.now()<cached.until)return cached.job
  const path='search/repositories?per_page=40&q='+encodeURIComponent(q+' in:name,description,topics archived:false fork:false stars:>=1')
  const job=fetchJSON(path,AbortSignal.timeout(8500)).then(r=>r.items.map(x=>Discovery.candidate(x)).filter(Boolean)).catch(e=>{recent.delete(q);throw e})
  recent.set(q,{job,until:Date.now()+300000})
  if(recent.size>48)recent.delete(recent.keys().next().value)
  return job
 }
 async function find({words,required,problem,skip,signal,fetchJSON}){
  const list=queries(words)
  if(required&&/^[a-z][a-z0-9]{1,29}$/.test(required))list.splice(1,2,required)
  if(!list.length)return
  const results=await Promise.allSettled(list.map(q=>fetchPage(q,fetchJSON)))
  signal.throwIfAborted()
  if(!results.some(x=>x.status==='fulfilled'))throw Error('GitHub unavailable')
  const add=Discovery.index([]),pool=[]
  for(const d of results.flatMap(x=>x.value||[])){
   if(skip.has(resourceId(d))||add(d))continue
   const text=[d.name,d.desc,...d.topics].join(' ').toLowerCase()
   if(/\b(awesome[- ]list|cracked|keygen|warez|free download crack|torrent|repack)\b/.test(text))continue
   if(required&&!tokens(text).includes(required))continue
   if(problem.control){
    if(problem.apple&&!/\b(ios|iphone|ipad)\b/.test(text))continue
    if(problem.android&&!/\bandroid\b/.test(text))continue
    if(!/keyboard/.test(text)||!/mouse/.test(text))continue
   }
   pool.push(d)
  }
  const ranked=solutionPlan({...problem,control:false},pool,'2')
  return ranked.need[0]
 }
 return {find,queries}
})()

