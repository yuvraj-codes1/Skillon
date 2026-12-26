'use strict'
// Only sanitized, task keywords when enabled reach GitHub. Save after ranking.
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
  const path='search/repositories?per_page=40&q='+encodeURIComponent(q+(q.includes(' in:readme')?'':' in:name,description,topics')+' archived:false fork:false stars:>=1')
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
 // Search public repositories for actual SKILL.md files. Repo descriptions alone
 // are not evidence that a particular skill solves the task.
 const trees=new Map()
 async function findSkill({words,required,problem,skip,signal,fetchJSON}){
  const terms=[...new Set(words.filter(w=>!fillers.test(w)&&/^[\p{L}][\p{L}\p{N}]{1,29}$/u.test(w)))]
  if(!terms.length)return
  const focus=terms.slice(0,2).join(' ')
  const searches=[(required||focus)+' skill','"SKILL.md" '+(required||focus)+' in:readme']
  const limit=AbortSignal.any([signal,AbortSignal.timeout(15000)])
  const responses=await Promise.allSettled(searches.map(q=>fetchPage(q,fetchJSON)))
  signal.throwIfAborted()
  if(!responses.some(r=>r.status==='fulfilled'))throw Error('GitHub unavailable')
  const repos=new Map()
  for(const r of responses)for(const d of r.value||[])repos.set(d.githubId,d)
  const topic=new Set(taskTokens(terms.join(' ')))
  const other=new Set(['skill','skills','agent','agents','claude','codex','ai','app','development','project','web','code','plugin','plugins','build'])
  const specific=[...topic].filter(t=>!other.has(t))
  if(!specific.length)return
  const overlap=s=>{const set=new Set(taskTokens(s));return specific.filter(t=>set.has(t))}
  const candidates=[...repos.values()].map(d=>({d,score:overlap(d.name).length*8+overlap(d.repo+' '+d.desc+' '+d.topics.join(' ')).length*4+Number(/skill/i.test(d.repo))*3+Discovery.quality(d)*.025}))
  candidates.sort((a,b)=>b.score-a.score)
  const matches=[]
  const scans=await Promise.allSettled(candidates.slice(0,4).map(async({d})=>{
   const key=d.githubId+':'+d.pushedAt
   const snap=trees.get(key)||await fetchJSON('repos/'+d.repo+'/git/trees/HEAD?recursive=1',limit)
   if(snap.truncated)return
   if(trees.size>=8)trees.delete(trees.keys().next().value)
   if(snap.tree?.length<5000)trees.set(key,snap)
   for(const skill of Discovery.skills(d,snap)){
    if(skip.has(resourceId(skill)))continue
    const hits=overlap(skill.name)
    if(!hits.length&&skill.prefix)continue
    matches.push({skill,hits,score:5*hits.length+Discovery.quality(d)*.01})
   }
  }))
  if(scans.length&&scans.every(s=>s.status==='rejected'))throw Error('GitHub trees unavailable')
  matches.sort((a,b)=>b.score-a.score||a.skill.key.localeCompare(b.skill.key))
  const best=[]
  const checks=await Promise.allSettled(matches.slice(0,3).map(async({skill,hits,score})=>{
   const raw=await fetchJSON('repos/'+skill.repo+'/git/blobs/'+skill.blob,limit)
   if(raw.encoding!=='base64'||raw.size>500000)return
   const body=new TextDecoder().decode(Uint8Array.from(atob(raw.content),c=>c.charCodeAt(0)))
   const description=Discovery.skillDescription(body)
   if(!description)return
   const text=skill.name+' '+description
   const evidence=new Set(tokens(text)),direct=overlap(text)
   if(problem.control&&(!/keyboard/i.test(text)||!/mouse/i.test(text)||problem.apple&&!/ios|iphone/i.test(text)||problem.android&&!/android/i.test(text)))return
   if(required&&!evidence.has(required)||[...problem.excluded].some(w=>evidence.has(w)))return
   if(direct.length<Math.min(2,specific.length)&&!(required&&hits.includes(required)))return
   if(!problem.reference&&specific.length<=4&&specific.some(w=>!direct.includes(w)&&!/^(file|document|format|size|multiple)$/.test(w)))return
   if(!hits.length&&direct.length<2&&!required)return
   if(specific.some(w=>/^(duplicate|background|lossless|password|noise|pdf|png|svg|mp4|csv|xlsx|android|ios|windows|linux)$/.test(w)&&!direct.includes(w)))return
   best.push({skill:{...skill,desc:description,summary:description},score:score+direct.length*4+Number(skill.slug===focus.replaceAll(' ','-'))*5})
  }))
  limit.throwIfAborted()
  if(checks.length&&checks.every(x=>x.status==='rejected'))throw Error('Skill metadata unavailable')
  const d=best.sort((a,b)=>b.score-a.score||a.skill.key.localeCompare(b.skill.key))[0]?.skill
  if(d)return {items:[d],label:d.name,why:d.desc,how:'Read SKILL.md and review any included scripts and permissions before installing. Try it with a small sample first.'}
 }


 return {find,findSkill,queries}
})()

