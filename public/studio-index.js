'use strict'
// Invert normalized descriptions as local chunks arrive. A query only visits
// rows containing a task word. The archive already publishes checksums
// for its immutable pages and posting lists, so no second search service is needed.
const StudioIndex=(()=>{
 let postings=new Map()
 const buckets=new Map()
 function seed(rows,reset){
  if(reset)postings=new Map()
  for(const d of rows){
   const fields=d.t===1?[d.name,d.slug,d.summary||d.desc]:[d.name,d.repo,d.summary,d.desc,d.capabilities,...(d.topics||[])]
   const words=new Set(taskTokens(fields.join(' ')))
   taskCache.set(d,words)
   for(const word of words){
    if(!postings.has(word))postings.set(word,[])
    postings.get(word).push(d)
   }
  }
 }
 // A query-conditioned bigram model. Estimate next-word likelihoods on
 // matching public descriptions, discounting common terms across the corpus.
 function predict({anchors,blocked=[]}){
  const ignore=new Set([...anchors,...blocked])
  const rows=new Map()
  for(const word of anchors.slice(0,18)){
   const list=postings.get(word)||[]
   const stride=Math.max(1,Math.ceil(list.length/200))
   for(let i=0;i<list.length;i+=stride)rows.set(list[i],(rows.get(list[i])||0)+1)
  }
  const counts=new Map(),pairs=new Map(),contexts=new Map()
  for(const [d,weight] of [...rows].sort((a,b)=>b[1]-a[1]).slice(0,180)){
   const words=taskTokens([d.name,d.summary||d.desc].join(' ').slice(0,450))
   for(let i=1;i<words.length;i++){
    const a=words[i-1],b=words[i]
    if(!/^[a-z]{3,26}$/.test(b)||ignore.has(b)||/^(based|simple|system|platform|work|manage|create|modern|support|popular|library|using|more|application|project|web|tool|tools|code|developer|solution|designed|powerful|service|other|allow|including|automatically)$/.test(b))continue
    const key=a+' '+b
    pairs.set(key,(pairs.get(key)||0)+weight)
    contexts.set(a,(contexts.get(a)||0)+weight)
    counts.set(b,(counts.get(b)||0)+1)
   }
  }
  const scored=[]
  for(const [pair,n] of pairs){
   const [a,b]=pair.split(' ')
   if(!anchors.includes(a)||n<2||counts.get(b)<2)continue
   const likelihood=(n+.5)/(contexts.get(a)+.5*counts.size)
   const specificity=1/Math.log(3+(postings.get(b)?.length||0))
   scored.push({a,b,score:likelihood*specificity})
  }
  return scored.sort((a,b)=>b.score-a.score).slice(0,8)
 }
 function candidates(groups){
  const found=new Set()
  for(const word of new Set(groups.flat()))for(const row of postings.get(word)||[])found.add(row)
  return found
 }
 async function bucket(m,n){
  const sha=m.terms[n]
  if(!sha)return new Map()
  if(!/^[0-9a-f]{64}$/.test(sha))throw Error('Invalid term revision')
  if(buckets.has(sha))return buckets.get(sha)
  const job=(async()=>{
   const url=root+'terms-'+n+'.gz?v='+sha
   const store=await cache,hit=await store?.match(url).catch(()=>null)
   let data=hit&&await decode(hit,sha,false).catch(()=>null)
   if(!data){
    data=await verified(m,url.slice(root.length),sha,false)
    await store?.put(url,new Response(data.bytes)).catch(()=>{})
   }
   return new Map(data.records)
  })()
  if(buckets.size>=48)buckets.delete(buckets.keys().next().value)
  buckets.set(sha,job)
  try{return await job}catch(e){buckets.delete(sha);throw e}
 }
 function queries(groups,main,hints){
  // Round robin prevents a long opening clause crowding out later steps.
  const all=new Set(),facets=groups.map(g=>new Set(g))
  for(let i=0;i<40;i++)for(const g of groups)if(g[i])all.add(g[i])
  for(const word of main)all.add(word)
  const terms=new Map()
  const add=(word,root)=>{if(terms.size<28)terms.set(CatalogTerms.hash(word),root)}
  for(const hint of [...hints].filter(w=>w.includes('/')).slice(0,4))add('source:'+hint,'@'+hint)
  for(const word of all)add(word,word)
  for(const [alias,word] of taskWords)if(alias!==word&&all.has(word))add(alias,word)
  return {terms,facets}
 }
 async function shortlist(m,groups,main,hints,current){
  const {terms,facets}=queries(groups,main,hints)
  const pending=[...terms],hits=new Map()
  await Promise.all(Array.from({length:6},async()=>{
   while(pending.length&&current()){
    const [hash,word]=pending.shift(),list=(await bucket(m,parseInt(hash,36)%512)).get(hash)
    if(!list)continue
    for(const id of list){
     if(!Number.isInteger(id)||id<0||id>=m.count)throw Error('Invalid index row')
     if(!hits.has(id))hits.set(id,new Set())
     hits.get(id).add(word)
    }
   }
  }))
  if(!current())throw Error('Superseded')
  const pages=new Set(),best=Array.from({length:facets.length+1},()=>[])
  for(const [id,words] of hits){
   const pinned=[...words].some(w=>w.startsWith('@'))
   if(words.size===1&&!pinned&&groups.length&&groups.every(g=>g.length>1)&&!main.size)continue
   const item={id,score:words.size+(pinned?100:0)}
   best[0].push(item)
   facets.forEach((g,i)=>{
    let score=0
    for(const word of words)if(g.has(word))score++
    if(score>=Math.min(2,g.size))best[i+1].push({id,score})
   })
  }
  for(const list of best)list.sort((a,b)=>b.score-a.score||b.id-a.id)
  for(let i=0;pages.size<24&&i<best[0].length;i++)for(const list of best){
   if(list[i]&&pages.size<24)pages.add(list[i].id>>>8)
  }
  return [...pages]
 }
 async function search(m,groups,main,hints,visit,current){
  if(!m.terms||m.blocks.length<=32)return scan(m,visit,current)
  const ids=await shortlist(m,groups,main,hints,current)
  await Promise.all(Array.from({length:5},async()=>{
   while(ids.length&&current()){
    const id=ids.shift(),rows=await page(m,id)
    if(current())for(const d of rows)visit(d)
   }
  }))
 }
 return {predict,seed,candidates,search,queries,shortlist,bucket}
})()
